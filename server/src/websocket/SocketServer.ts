import { Server, Socket } from 'socket.io';
import type { Server as HttpServer } from 'http';
import { ServerToClientEvents, ClientToServerEvents } from '../models/index.js';
import { AgentOrchestrator } from '../agents/AgentOrchestrator.js';
import { GitHubService } from '../github/GitHubService.js';

type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents>;

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL ?? 'http://localhost:5173',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket: AppSocket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    const github = new GitHubService();
    const orchestrator = new AgentOrchestrator((eventName, data) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      socket.emit(eventName as keyof ServerToClientEvents, data as any);
    }, github);

    socket.emit('connection:ready', {
      sessionId: socket.id,
      agents: orchestrator.getAgentSnapshots(),
    });

    socket.on('project:submit', ({ description }) => {
      console.log(`[Socket] Project submitted: "${description.slice(0, 60)}..."`);
      orchestrator.startProject(description).catch(console.error);
    });

    socket.on('project:pause',  () => orchestrator.pause());
    socket.on('project:resume', () => orchestrator.resume());

    // ─── GitHub Events ────────────────────────────────────────

    socket.on('github:connect', async ({ token }) => {
      try {
        const { username, avatar } = await github.connect(token);
        console.log(`[GitHub] Connected as ${username}`);
        socket.emit('github:connected', { username, avatar });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Connection failed' });
      }
    });

    socket.on('github:disconnect', () => {
      github.disconnect();
      socket.emit('github:disconnected');
    });

    socket.on('github:list_repos', async () => {
      try {
        const repos = await github.listRepos();
        socket.emit('github:repos', { repos });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to list repos' });
      }
    });

    socket.on('github:select_repo', async ({ owner, repo }) => {
      try {
        const connected = await github.getRepoDetails(owner, repo);
        orchestrator.setGitHubContext(connected);
        socket.emit('github:repo_selected', connected);
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to select repo' });
      }
    });

    socket.on('github:list_issues', async ({ owner, repo, state }) => {
      try {
        const issues = await github.listIssues(owner, repo, (state as 'open' | 'closed' | 'all') ?? 'open');
        socket.emit('github:issues', { issues });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to list issues' });
      }
    });

    socket.on('github:get_file', async ({ owner, repo, path, ref }) => {
      try {
        const content = await github.getFileContent(owner, repo, path, ref);
        socket.emit('github:file_content', { path, content });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to read file' });
      }
    });

    socket.on('github:create_branch', async ({ owner, repo, branch, fromBranch }) => {
      try {
        const { sha } = await github.createBranch(owner, repo, branch, fromBranch);
        socket.emit('github:branch_created', { branch, sha });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to create branch' });
      }
    });

    socket.on('github:commit_file', async ({ owner, repo, path, content, message, branch }) => {
      try {
        const result = await github.commitFile(owner, repo, path, content, message, branch);
        socket.emit('github:committed', { path, sha: result.sha, htmlUrl: result.htmlUrl });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to commit' });
      }
    });

    socket.on('github:create_pr', async ({ owner, repo, title, body, head, base }) => {
      try {
        const result = await github.createPR(owner, repo, title, body, head, base);
        socket.emit('github:pr_created', { number: result.number, htmlUrl: result.htmlUrl, title });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to create PR' });
      }
    });

    socket.on('github:create_issue', async ({ owner, repo, title, body, labels }) => {
      try {
        const result = await github.createIssue(owner, repo, title, body, labels);
        socket.emit('github:issue_created', { number: result.number, htmlUrl: result.htmlUrl, title });
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to create issue' });
      }
    });

    socket.on('github:start_from_issue', ({ owner, repo, issue }) => {
      console.log(`[GitHub] Starting from issue #${issue.number}: ${issue.title}`);
      orchestrator.startFromGitHubIssue(owner, repo, issue).catch(console.error);
    });

    socket.on('github:start_from_repo', ({ owner, repo, task }) => {
      console.log(`[GitHub] Starting task on ${owner}/${repo}: "${task.slice(0, 60)}..."`);
      orchestrator.startFromGitHubTask(owner, repo, task).catch(console.error);
    });

    // ─── New GitHub Ops: Create Repo & Push Project ────────

    socket.on('github:create_repo', async ({ name, description, isPrivate }) => {
      try {
        const repo = await github.createRepo(name, description, isPrivate);
        console.log(`[GitHub] Created repo: ${repo.fullName}`);
        socket.emit('github:repo_created', { repo });
        // Auto-select the new repo
        const connected = await github.getRepoDetails(repo.fullName.split('/')[0], repo.name);
        orchestrator.setGitHubContext(connected);
        socket.emit('github:repo_selected', connected);
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to create repo' });
      }
    });

    socket.on('github:push_project', async ({ owner, repo, branch, createPR }) => {
      try {
        const artifacts = orchestrator.getProjectArtifacts();
        if (artifacts.length === 0) {
          socket.emit('github:error', { message: 'No hay archivos para subir. Genera un proyecto primero.' });
          return;
        }

        const targetBranch = branch ?? `ai-team/project-${Date.now()}`;
        const defaultBranch = 'main';

        // Try to get the actual default branch
        try {
          const repoDetails = await github.getRepoDetails(owner, repo);
          // Use the actual default branch
          const actualDefault = repoDetails.repo.defaultBranch;

          socket.emit('github:push_progress', { message: 'Creando branch...', current: 0, total: artifacts.length + 2 });

          try {
            await github.createBranch(owner, repo, targetBranch, actualDefault);
          } catch {
            // Branch may already exist
          }
          socket.emit('github:branch_created', { branch: targetBranch, sha: '' });

          // Commit each file
          for (let i = 0; i < artifacts.length; i++) {
            const art = artifacts[i];
            socket.emit('github:push_progress', {
              message: `Subiendo ${art.name}...`,
              current: i + 1,
              total: artifacts.length + 2,
            });
            const result = await github.commitFile(
              owner, repo, art.name, art.content,
              `feat: add ${art.name}\n\nGenerated by AI Dev Team Simulator`,
              targetBranch
            );
            socket.emit('github:committed', { path: art.name, sha: result.sha, htmlUrl: result.htmlUrl });
          }

          // Create PR if requested
          let prUrl: string | undefined;
          if (createPR !== false) {
            socket.emit('github:push_progress', {
              message: 'Creando Pull Request...',
              current: artifacts.length + 1,
              total: artifacts.length + 2,
            });
            const desc = orchestrator.getProjectDescription();
            const prTitle = `🚀 AI Dev Team: ${desc.slice(0, 60)}`;
            const prBody = [
              '## 🤖 Proyecto generado por AI Dev Team Simulator',
              '',
              `**Descripción:** ${desc}`,
              '',
              '### 📁 Archivos',
              ...artifacts.map(a => `- \`${a.name}\` (${a.type})`),
              '',
              '*Generado automáticamente por AI Dev Team Simulator*',
            ].join('\n');

            try {
              const pr = await github.createPR(owner, repo, prTitle, prBody, targetBranch, actualDefault);
              socket.emit('github:pr_created', { number: pr.number, htmlUrl: pr.htmlUrl, title: prTitle });
              prUrl = pr.htmlUrl;
            } catch (prErr) {
              console.error('[GitHub] PR creation failed:', prErr);
            }
          }

          socket.emit('github:push_complete', {
            repoUrl: `https://github.com/${owner}/${repo}`,
            branch: targetBranch,
            filesCommitted: artifacts.length,
            prUrl,
          });
          console.log(`[GitHub] Push complete: ${artifacts.length} files to ${owner}/${repo}/${targetBranch}`);
        } catch (detailErr) {
          throw detailErr;
        }
      } catch (err) {
        socket.emit('github:error', { message: err instanceof Error ? err.message : 'Failed to push project' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
      orchestrator.pauseAll();
    });
  });

  return io;
}
