import { BaseAgent } from './BaseAgent.js';
import { Task, AgentType } from '../models/index.js';
import { pm_system_prompt } from './prompts/pm.prompt.js';
import { v4 as uuidv4 } from 'uuid';

interface PlanTask {
  title: string;
  description: string;
  assignedTo: AgentType;
  priority: 1 | 2 | 3 | 4 | 5;
  type: 'PLANNING' | 'DESIGN' | 'DEVELOPMENT' | 'TESTING' | 'DEPLOYMENT';
}

interface Plan {
  reasoning: string;
  sprintGoal: string;
  tasks: PlanTask[];
}

export class PMAgent extends BaseAgent {
  constructor() {
    super('PM', 'Alex (PM)', { gridX: 1, gridY: 1 });
  }

  getSystemPrompt(): string {
    return pm_system_prompt;
  }

  async processTask(task: Task): Promise<void> {
    this.emit('agent:thought_bubble', {
      agentId: this.id,
      text: 'Analizando el proyecto...',
      durationMs: 3000,
    });

    const prompt = `You have received a new project request:
"${task.description}"

Break this down into specific subtasks for each team member. Remember to respond with ONLY valid JSON, no other text.`;

    const response = await this.streamThinking(prompt);
    const plan = this.parsePlan(response);

    const sprint = {
      id: uuidv4(),
      projectId: task.id,
      goal: plan.sprintGoal,
      tasks: [] as string[],
      status: 'ACTIVE' as const,
      startedAt: new Date(),
    };
    this.emit('sprint:created', sprint);

    this.emit('agent:speech_bubble', {
      agentId: this.id,
      text: `Sprint listo! ${plan.tasks.length} tareas asignadas`,
      durationMs: 4000,
    });

    for (const taskDef of plan.tasks) {
      const subtask: Task = {
        id: uuidv4(),
        title: taskDef.title,
        description: taskDef.description,
        type: taskDef.type,
        assignedTo: taskDef.assignedTo,
        createdBy: 'PM',
        status: 'BACKLOG',
        priority: taskDef.priority,
        createdAt: new Date(),
        updatedAt: new Date(),
        parentTaskId: task.id,
      };
      this.emit('task:dispatch', subtask);
    }

    this.sendMessage('BROADCAST', `Sprint iniciado: ${plan.sprintGoal}. ${plan.tasks.length} tareas asignadas.`, task.id);
    this.completeTask();
  }

  private parsePlan(response: string): Plan {
    try {
      const jsonMatch = response.match(/```json\n?([\s\S]*?)\n?```/) ||
                        response.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch?.[1] ?? jsonMatch?.[0] ?? '{}';
      return JSON.parse(jsonStr);
    } catch {
      return {
        reasoning: 'Fallback plan — could not parse AI response',
        sprintGoal: 'Completar el proyecto solicitado',
        tasks: [
          {
            title: 'Diseño del sistema visual',
            description: 'Create a complete CSS design system. Output using markers: ===FILE:css/styles.css=== your CSS ===ENDFILE=== Include responsive design, animations, modern color palette, and component styles.',
            assignedTo: 'DESIGNER',
            priority: 1,
            type: 'DESIGN',
          },
          {
            title: 'Desarrollo de la aplicación web',
            description: 'Build a complete, self-contained HTML page with inline CSS and JavaScript. Use file markers for output: ===FILE:index.html=== your HTML ===ENDFILE=== and ===FILE:js/app.js=== your JS ===ENDFILE=== Include navigation, search, interactive features, and sample data.',
            assignedTo: 'DEV',
            priority: 2,
            type: 'DEVELOPMENT',
          },
          {
            title: 'Plan de pruebas y validación',
            description: 'Create a comprehensive test plan. Output using markers: ===FILE:docs/test-plan.md=== your test plan ===ENDFILE=== Include functional tests, UI/UX tests, accessibility checks, and security validation.',
            assignedTo: 'QA',
            priority: 3,
            type: 'TESTING',
          },
          {
            title: 'Documentación y configuración de deploy',
            description: 'Create deployment and documentation files. Output each file with markers: ===FILE:README.md=== content ===ENDFILE=== ===FILE:package.json=== content ===ENDFILE=== ===FILE:.gitignore=== content ===ENDFILE=== ===FILE:.github/workflows/deploy.yml=== content ===ENDFILE===',
            assignedTo: 'DEVOPS',
            priority: 4,
            type: 'DEPLOYMENT',
          },
        ],
      };
    }
  }
}
