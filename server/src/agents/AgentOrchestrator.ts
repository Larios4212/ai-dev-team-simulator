import { PMAgent } from './PMAgent.js';
import { DevAgent } from './DevAgent.js';
import { QAAgent } from './QAAgent.js';
import { DevOpsAgent } from './DevOpsAgent.js';
import { DesignerAgent } from './DesignerAgent.js';
import { BaseAgent } from './BaseAgent.js';
import { Task, AgentType, AgentSnapshot, Sprint, GitHubConnectedRepo, GitHubIssue } from '../models/index.js';
import { BacklogManager } from '../state/BacklogManager.js';
import { ProjectStateManager } from '../state/ProjectStateManager.js';
import { GitHubService } from '../github/GitHubService.js';
import { v4 as uuidv4 } from 'uuid';

type EventCallback = (eventName: string, data: unknown) => void;

export class AgentOrchestrator {
  private agents: Map<AgentType, BaseAgent>;
  private backlog: BacklogManager;
  private projectState: ProjectStateManager;
  private eventCallback: EventCallback;
  private paused = false;
  private github: GitHubService;
  private githubContext: GitHubConnectedRepo | null = null;
  private currentGitHubOwner = '';
  private currentGitHubRepo = '';

  // Project completion tracking
  private pendingSubtasks = new Set<string>();
  private projectArtifacts: Array<{ type: string; name: string; content: string }> = [];
  private projectDescription = '';

  constructor(eventCallback: EventCallback, github: GitHubService) {
    this.eventCallback = eventCallback;
    this.backlog = new BacklogManager();
    this.projectState = new ProjectStateManager();
    this.github = github;

    this.agents = new Map<AgentType, BaseAgent>([
      ['PM',       new PMAgent()],
      ['DEV',      new DevAgent()],
      ['QA',       new QAAgent()],
      ['DEVOPS',   new DevOpsAgent()],
      ['DESIGNER', new DesignerAgent()],
    ]);

    this.wireAgentEvents();
  }

  setGitHubContext(connected: GitHubConnectedRepo): void {
    this.githubContext = connected;
    this.currentGitHubOwner = connected.repo.fullName.split('/')[0];
    this.currentGitHubRepo = connected.repo.name;
  }

  getGitHubContextString(): string {
    if (!this.githubContext) return '';
    return this.github.buildRepoContext(this.githubContext);
  }

  private wireAgentEvents(): void {
    for (const [, agent] of this.agents) {
      agent.on('agent:state_changed',  (data) => this.eventCallback('agent:state_changed', data));
      agent.on('agent:thinking_chunk', (data) => this.eventCallback('agent:thinking_chunk', data));
      agent.on('agent:thinking_done',  (data) => this.eventCallback('agent:thinking_done', data));
      agent.on('agent:message',        (data) => this.eventCallback('agent:message', data));
      agent.on('agent:speech_bubble',  (data) => this.eventCallback('agent:speech_bubble', data));
      agent.on('agent:thought_bubble', (data) => this.eventCallback('agent:thought_bubble', data));
      agent.on('task:completed',       (data) => {
        this.eventCallback('task:completed', data);
        this.collectAndTrack(data);
      });
      agent.on('sprint:created',       (sprint: Sprint) => {
        this.projectState.addSprint(sprint);
        this.eventCallback('sprint:created', sprint);
      });
      agent.on('task:dispatch', (task: Task) => {
        void this.dispatchTask(task);
      });
    }
  }

  private collectAndTrack(data: { task: Task; artifacts?: Array<{ type: string; name: string; content: string }> }): void {
    // Collect artifacts from this task
    if (data.artifacts && data.artifacts.length > 0) {
      for (const art of data.artifacts) {
        // Avoid duplicate filenames — keep latest version
        const existingIdx = this.projectArtifacts.findIndex(a => a.name === art.name);
        if (existingIdx >= 0) {
          this.projectArtifacts[existingIdx] = art;
        } else {
          this.projectArtifacts.push(art);
        }
      }
      console.log(`[Orchestrator] Collected ${data.artifacts.length} artifacts from ${data.task.assignedTo}. Total: ${this.projectArtifacts.length} files`);
    }

    // Track subtask completion
    this.pendingSubtasks.delete(data.task.id);
    console.log(`[Orchestrator] Task completed: "${data.task.title}" — ${this.pendingSubtasks.size} tasks remaining`);

    // Check if all subtasks are done
    if (this.pendingSubtasks.size === 0 && this.projectArtifacts.length > 0) {
      console.log(`[Orchestrator] 🎉 All tasks complete! ${this.projectArtifacts.length} total files produced.`);
      this.handleProjectComplete().catch(console.error);
    }
  }

  private async handleProjectComplete(): Promise<void> {
    const fileList = this.projectArtifacts.map(a => a.name).join(', ');
    this.eventCallback('project:completed', {
      project: this.projectState.getProject(),
      summary: `Proyecto completado con ${this.projectArtifacts.length} archivos: ${fileList}`,
      totalFiles: this.projectArtifacts.length,
      files: this.projectArtifacts.map(a => ({ name: a.name, type: a.type })),
    });

    // Auto-push to GitHub if connected
    if (!this.github.isConnected || !this.githubContext) {
      console.log('[Orchestrator] No GitHub connection — skipping auto-push');
      return;
    }

    const branchName = `ai-team/project-${Date.now()}`;
    try {
      // Create branch
      await this.github.createBranch(
        this.currentGitHubOwner,
        this.currentGitHubRepo,
        branchName,
        this.githubContext.repo.defaultBranch
      );
      this.eventCallback('github:branch_created', { branch: branchName, sha: '' });
      console.log(`[GitHub] Created branch: ${branchName}`);

      // Commit all files
      for (const artifact of this.projectArtifacts) {
        try {
          const result = await this.github.commitFile(
            this.currentGitHubOwner,
            this.currentGitHubRepo,
            artifact.name,
            artifact.content,
            `feat: add ${artifact.name}\n\nGenerated by AI Dev Team Simulator`,
            branchName
          );
          this.eventCallback('github:committed', {
            path: artifact.name,
            sha: result.sha,
            htmlUrl: result.htmlUrl,
          });
          console.log(`[GitHub] Committed: ${artifact.name}`);
        } catch (err) {
          console.error(`[GitHub] Failed to commit ${artifact.name}:`, err);
        }
      }

      // Create Pull Request
      try {
        const prTitle = `🚀 AI Dev Team: ${this.projectDescription.slice(0, 60)}`;
        const prBody = [
          '## 🤖 Proyecto generado por AI Dev Team Simulator',
          '',
          `**Descripción:** ${this.projectDescription}`,
          '',
          '### 📁 Archivos generados',
          ...this.projectArtifacts.map(a => `- \`${a.name}\` (${a.type})`),
          '',
          '### 👥 Equipo',
          '- 📋 Alex (PM) — Planificación del proyecto',
          '- 🎨 Morgan (Designer) — Diseño UI/UX y CSS',
          '- 💻 Jordan (Dev) — Desarrollo HTML/CSS/JS',
          '- 🧪 Sam (QA) — Plan de pruebas y validación',
          '- 🔧 Riley (DevOps) — Infraestructura y documentación',
          '',
          '---',
          '*Generado automáticamente por AI Dev Team Simulator*',
        ].join('\n');

        const pr = await this.github.createPR(
          this.currentGitHubOwner,
          this.currentGitHubRepo,
          prTitle,
          prBody,
          branchName,
          this.githubContext.repo.defaultBranch
        );
        this.eventCallback('github:pr_created', {
          number: pr.number,
          htmlUrl: pr.htmlUrl,
          title: prTitle,
        });
        console.log(`[GitHub] PR created: #${pr.number}`);
      } catch (err) {
        console.error('[GitHub] Failed to create PR:', err);
      }
    } catch (err) {
      console.error('[GitHub] Auto-push failed:', err);
    }
  }

  async startProject(description: string): Promise<void> {
    // Reset tracking for new project
    this.pendingSubtasks.clear();
    this.projectArtifacts = [];
    this.projectDescription = description;

    const project = this.projectState.createProject(description);
    this.projectState.setProjectActive();

    this.eventCallback('project:started', {
      project,
      agents: this.getAgentSnapshots(),
    });

    // Include GitHub context in description if available
    const fullDescription = this.githubContext
      ? `${description}\n\n--- GITHUB REPOSITORY CONTEXT ---\n${this.getGitHubContextString()}`
      : description;

    const initialTask: Task = {
      id: uuidv4(),
      title: 'Project Kickoff',
      description: fullDescription,
      type: 'PLANNING',
      assignedTo: 'PM',
      createdBy: 'USER',
      status: 'IN_PROGRESS',
      priority: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.backlog.addTask(initialTask);
    this.eventCallback('task:created', initialTask);

    const pm = this.agents.get('PM')!;
    console.log('[Orchestrator] Assigning kickoff task to PM...');
    pm.assignTask(initialTask).catch(console.error);
  }

  async startFromGitHubIssue(owner: string, repo: string, issue: GitHubIssue): Promise<void> {
    const description = [
      `## GitHub Issue #${issue.number}: ${issue.title}`,
      `Repository: ${owner}/${repo}`,
      issue.labels.length ? `Labels: ${issue.labels.join(', ')}` : '',
      '',
      issue.body ?? 'No description provided.',
      '',
      'Analyze this issue and implement the necessary changes for this repository.',
    ].filter(Boolean).join('\n');

    await this.startProject(description);
  }

  async startFromGitHubTask(owner: string, repo: string, task: string): Promise<void> {
    const description = [
      `## Task for ${owner}/${repo}`,
      '',
      task,
      '',
      'Work on this task within the context of the connected GitHub repository.',
    ].join('\n');

    await this.startProject(description);
  }

  private async dispatchTask(task: Task): Promise<void> {
    if (this.paused) return;

    this.backlog.addTask(task);
    this.pendingSubtasks.add(task.id);
    this.eventCallback('task:created', task);

    const targetAgent = this.agents.get(task.assignedTo);
    if (targetAgent) {
      console.log(`[Orchestrator] Dispatching "${task.title}" to ${task.assignedTo}`);
      // Stagger task starts so UI feels more natural
      await new Promise(resolve => setTimeout(resolve, 1500));
      targetAgent.assignTask(task).catch(console.error);
    }
  }

  pause(): void { this.paused = true; }
  resume(): void { this.paused = false; }
  pauseAll(): void { this.paused = true; }

  getProjectArtifacts(): Array<{ type: string; name: string; content: string }> {
    return [...this.projectArtifacts];
  }

  getProjectDescription(): string {
    return this.projectDescription;
  }

  getAgentSnapshots(): AgentSnapshot[] {
    return Array.from(this.agents.values()).map(a => a.getSnapshot());
  }
}
