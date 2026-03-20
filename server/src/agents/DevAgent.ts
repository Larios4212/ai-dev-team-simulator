import { BaseAgent } from './BaseAgent.js';
import { Task } from '../models/index.js';
import { dev_system_prompt } from './prompts/dev.prompt.js';
import { parseFileMarkers, extractHTML } from './utils.js';

export class DevAgent extends BaseAgent {
  constructor() {
    super('DEV', 'Jordan (Dev)', { gridX: 4, gridY: 1 });
  }

  getSystemPrompt(): string {
    return dev_system_prompt;
  }

  async processTask(task: Task): Promise<void> {
    this.emit('agent:thought_bubble', {
      agentId: this.id,
      text: 'Analizando requerimientos...',
      durationMs: 2000,
    });

    const prompt = `Build this project: ${task.title}

Full requirements:
${task.description}

IMPORTANT: Output a SINGLE self-contained index.html with ALL CSS in <style> and ALL JS in <script>.
The <style> section must be COMPREHENSIVE — dark theme, modern design, shadows, transitions, hover effects.
Use ===FILE:index.html=== ... ===ENDFILE=== markers. No explanations outside the markers.`;

    const response = await this.streamThinking(prompt);

    // Parse multi-file output
    const files = parseFileMarkers(response);
    const artifacts: Array<{ type: string; name: string; content: string }> = [];

    if (files.length > 0) {
      for (const file of files) {
        const ext = file.name.split('.').pop()?.toLowerCase();
        let type = 'CODE';
        if (ext === 'html' || ext === 'htm') type = 'HTML';
        else if (ext === 'js') type = 'JS';
        else if (ext === 'css') type = 'CSS';
        artifacts.push({ type, name: file.name, content: file.content });
      }
    } else {
      // Fallback: try to extract HTML directly from response
      const html = extractHTML(response);
      if (html.includes('<html') || html.includes('<!DOCTYPE') || html.includes('<head') || html.includes('<body')) {
        artifacts.push({ type: 'HTML', name: 'index.html', content: html });
      } else {
        // Last resort: wrap entire response as HTML
        artifacts.push({ type: 'HTML', name: 'index.html', content: `<!DOCTYPE html>\n<html lang="es">\n<head><meta charset="UTF-8"><title>App</title></head>\n<body>\n${response}\n</body>\n</html>` });
      }
    }

    this.emit('agent:speech_bubble', {
      agentId: this.id,
      text: `Código listo! ${artifacts.length} archivos creados 🚀`,
      durationMs: 3000,
    });

    this.sendMessage('QA', `Código listo para review: ${task.title}`, task.id);

    this.completeTask(artifacts);
  }
}
