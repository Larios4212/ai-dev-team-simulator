import { AIProvider, StreamOptions } from './types.js';

/**
 * OpenRouter AI provider — gateway to Claude, GPT-4, DeepSeek, Llama & more.
 * 
 * Uses OpenAI-compatible API. Some models are free (e.g. deepseek/deepseek-chat).
 * Sign up: https://openrouter.ai/keys — free credits on registration.
 *
 * Recommended models:
 *   - anthropic/claude-sonnet-4-5 (best quality, paid)
 *   - deepseek/deepseek-chat (excellent for code, very cheap / sometimes free)
 *   - google/gemini-2.0-flash-exp:free (free)
 *   - meta-llama/llama-3.3-70b-instruct (free)
 */
export class OpenRouterProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private baseUrl = 'https://openrouter.ai/api/v1/chat/completions';

  constructor() {
    this.apiKey = process.env.OPENROUTER_API_KEY ?? '';
    this.model = process.env.OPENROUTER_MODEL ?? 'deepseek/deepseek-chat';
  }

  async *streamMessage(options: StreamOptions): AsyncGenerator<string> {
    if (!this.apiKey) {
      throw new Error('OPENROUTER_API_KEY not set. Get a key at https://openrouter.ai/keys');
    }

    const messages = [
      { role: 'system' as const, content: options.system },
      ...options.messages,
      { role: 'user' as const, content: options.userMessage },
    ];

    const response = await this.fetchWithRetry(messages, options.maxTokens ?? 8192);

    if (!response.body) {
      throw new Error('No response body from OpenRouter');
    }

    yield* this.parseSSEStream(response.body);
  }

  private async fetchWithRetry(
    messages: Array<{ role: string; content: string }>,
    maxTokens: number,
    attempt = 0,
  ): Promise<Response> {
    const response = await fetch(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
        'HTTP-Referer': 'http://localhost:5173',
        'X-Title': 'AI Dev Team Simulator',
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.7,
        stream: true,
      }),
    });

    if (response.status === 429 && attempt < 3) {
      const retryAfter = response.headers.get('retry-after');
      const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : (attempt + 1) * 10_000;
      console.log(`[OpenRouter] Rate limited. Retrying in ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/3)...`);
      await new Promise((r) => setTimeout(r, waitMs));
      return this.fetchWithRetry(messages, maxTokens, attempt + 1);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenRouter API error ${response.status}: ${errorText}`);
    }

    return response;
  }

  private async *parseSSEStream(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr || jsonStr === '[DONE]') continue;

        try {
          const data = JSON.parse(jsonStr);
          const text = data?.choices?.[0]?.delta?.content;
          if (text) yield text;
        } catch {
          // skip malformed lines
        }
      }
    }
  }
}
