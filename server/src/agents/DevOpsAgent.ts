import { BaseAgent } from './BaseAgent.js';
import { Task } from '../models/index.js';
import { devops_system_prompt } from './prompts/devops.prompt.js';
import { parseFileMarkers } from './utils.js';

export class DevOpsAgent extends BaseAgent {
  constructor() {
    super('DEVOPS', 'Riley (DevOps)', { gridX: 1, gridY: 5 });
  }

  getSystemPrompt(): string {
    return devops_system_prompt;
  }

  async processTask(task: Task): Promise<void> {
    this.emit('agent:thought_bubble', {
      agentId: this.id,
      text: 'Configurando infraestructura...',
      durationMs: 2000,
    });

    const prompt = `DevOps task: ${task.title}

Full requirements:
${task.description}

Remember: Output ALL files using ===FILE:filename=== ... ===ENDFILE=== markers.
Required: README.md, package.json, .gitignore, .github/workflows/deploy.yml
No explanations outside file markers.`;

    const response = await this.streamThinking(prompt);

    // Parse multi-file output
    const files = parseFileMarkers(response);
    const artifacts: Array<{ type: string; name: string; content: string }> = [];

    if (files.length > 0) {
      for (const file of files) {
        let type = 'CONFIG';
        const name = file.name.toLowerCase();
        if (name.endsWith('.md')) type = 'DOCUMENT';
        else if (name.endsWith('.json')) type = 'CONFIG';
        else if (name.endsWith('.yml') || name.endsWith('.yaml')) type = 'CONFIG';
        else if (name === '.gitignore') type = 'CONFIG';
        artifacts.push({ type, name: file.name, content: file.content });
      }
    } else {
      // Fallback: treat entire response as a deployment log
      artifacts.push({
        type: 'DOCUMENT',
        name: 'README.md',
        content: response,
      });
    }

    this.emit('agent:speech_bubble', {
      agentId: this.id,
      text: `Infraestructura lista! ${artifacts.length} archivos de config 🔧`,
      durationMs: 3000,
    });

    this.sendMessage('BROADCAST', `Proyecto listo para deploy: ${task.title}`, task.id);

    this.completeTask(artifacts);
  }
}
