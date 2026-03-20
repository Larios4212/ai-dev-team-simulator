import { BaseAgent } from './BaseAgent.js';
import { Task } from '../models/index.js';
import { qa_system_prompt } from './prompts/qa.prompt.js';
import { parseFileMarkers } from './utils.js';

export class QAAgent extends BaseAgent {
  constructor() {
    super('QA', 'Sam (QA)', { gridX: 7, gridY: 1 });
  }

  getSystemPrompt(): string {
    return qa_system_prompt;
  }

  async processTask(task: Task): Promise<void> {
    this.emit('agent:thought_bubble', {
      agentId: this.id,
      text: 'Diseñando plan de pruebas...',
      durationMs: 2000,
    });

    const prompt = `QA task: ${task.title}

Full requirements to test:
${task.description}

Remember: Output ONLY the test plan using ===FILE:docs/test-plan.md=== ... ===ENDFILE=== markers. No explanations.`;

    const response = await this.streamThinking(prompt);

    // Parse multi-file output
    const files = parseFileMarkers(response);
    const artifacts: Array<{ type: string; name: string; content: string }> = [];

    if (files.length > 0) {
      for (const file of files) {
        artifacts.push({ type: 'TEST_REPORT', name: file.name, content: file.content });
      }
    } else {
      // Fallback: use entire response as test plan
      artifacts.push({
        type: 'TEST_REPORT',
        name: 'docs/test-plan.md',
        content: response,
      });
    }

    const hasFailures = response.toLowerCase().includes('❌ rechazado') ||
                        response.toLowerCase().includes('failed');

    this.emit('agent:speech_bubble', {
      agentId: this.id,
      text: hasFailures ? 'Encontré bugs. Notificando a Dev. 🐛' : 'QA aprobado! Listo para deploy ✅',
      durationMs: 3000,
    });

    if (hasFailures) {
      this.sendMessage('DEV', `Bugs encontrados en: ${task.title}`, task.id);
    } else {
      this.sendMessage('DEVOPS', `QA aprobado: ${task.title}`, task.id);
    }

    this.completeTask(artifacts);
  }
}
