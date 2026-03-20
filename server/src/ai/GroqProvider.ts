import { AIProvider, StreamOptions } from './types.js';

/**
 * Groq AI provider — free tier with generous limits.
 * Uses OpenAI-compatible REST API with streaming.
 *
 * Free tier: 30 req/min, 14,400 req/day
 * Get your free key at: https://console.groq.com/keys
 *
 * Default model: llama-3.3-70b-versatile (excellent for coding)
 */
export class GroqProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private baseUrl = 'https://api.groq.com/openai/v1/chat/completions';

  constructor() {
    this.apiKey = process.env.GROQ_API_KEY ?? '';
    this.model = process.env.GROQ_MODEL ?? 'llama-3.3-70b-versatile';
  }

  async *streamMessage(options: StreamOptions): AsyncGenerator<string> {
    if (!this.apiKey) {
      throw new Error('GROQ_API_KEY not set. Get a free key at https://console.groq.com/keys');
    }

    const messages = [
      { role: 'system' as const, content: options.system },
      ...options.messages,
      { role: 'user' as const, content: options.userMessage },
    ];

    const response = await this.fetchWithRetry(messages, options.maxTokens ?? 8192);

    if (!response.body) {
      throw new Error('No response body from Groq');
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
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.4,
        stream: true,
      }),
    });

    if (response.status === 429 && attempt < 3) {
      const retryAfter = response.headers.get('retry-after');
      const waitMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : (attempt + 1) * 10_000;
      console.log(`[Groq] Rate limited (429). Retrying in ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/3)...`);
      await new Promise((r) => setTimeout(r, waitMs));
      return this.fetchWithRetry(messages, maxTokens, attempt + 1);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq API error ${response.status}: ${errorText}`);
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
