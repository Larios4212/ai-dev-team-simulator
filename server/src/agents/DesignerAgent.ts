import { BaseAgent } from './BaseAgent.js';
import { Task } from '../models/index.js';
import { designer_system_prompt } from './prompts/designer.prompt.js';
import { parseFileMarkers, extractCSS } from './utils.js';

export class DesignerAgent extends BaseAgent {
  constructor() {
    super('DESIGNER', 'Morgan (Designer)', { gridX: 7, gridY: 5 });
  }

  getSystemPrompt(): string {
    return designer_system_prompt;
  }

  async processTask(task: Task): Promise<void> {
    this.emit('agent:thought_bubble', {
      agentId: this.id,
      text: 'Diseñando el sistema visual...',
      durationMs: 2000,
    });

    const prompt = `Design this project: ${task.title}

Full requirements:
${task.description}

Remember: Output ONLY CSS files using ===FILE:css/styles.css=== ... ===ENDFILE=== markers. No explanations.`;

    const response = await this.streamThinking(prompt);

    // Parse multi-file output
    const files = parseFileMarkers(response);
    const artifacts: Array<{ type: string; name: string; content: string }> = [];

    if (files.length > 0) {
      for (const file of files) {
        artifacts.push({ type: 'CSS', name: file.name, content: file.content });
      }
    } else {
      // Fallback: extract CSS from response
      const css = extractCSS(response);
      artifacts.push({ type: 'CSS', name: 'css/styles.css', content: css });
    }

    this.emit('agent:speech_bubble', {
      agentId: this.id,
      text: 'Sistema de diseño listo! 🎨',
      durationMs: 3000,
    });

    this.sendMessage('DEV', `Diseño CSS listo para: ${task.title}`, task.id);

    this.completeTask(artifacts);
  }
}
