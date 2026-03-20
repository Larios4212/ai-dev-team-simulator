import Anthropic from '@anthropic-ai/sdk';
import { AIProvider, StreamOptions } from './types.js';

export class ClaudeProvider implements AIProvider {
  private client: Anthropic;
  private model: string;

  constructor() {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    this.model = process.env.CLAUDE_MODEL ?? 'claude-sonnet-4-5';
  }

  async *streamMessage(options: StreamOptions): AsyncGenerator<string> {
    const messages = [
      ...options.messages,
      { role: 'user' as const, content: options.userMessage },
    ];

    const stream = this.client.messages.stream({
      model: this.model,
      max_tokens: options.maxTokens ?? 8192,
      system: options.system,
      messages,
    });

    for await (const event of stream) {
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta'
      ) {
        yield event.delta.text;
      }
    }
  }
}
