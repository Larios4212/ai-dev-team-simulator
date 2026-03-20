import { AIProvider, StreamOptions } from './types.js';

/**
 * Google Gemini AI provider with rate-limit handling.
 * Uses the REST API directly — no SDK needed.
 *
 * Free tier: 15 requests/min, ~1M tokens/day
 * Get your free key at: https://aistudio.google.com/apikey
 *
 * Includes:
 * - Sequential request queue (prevents concurrent calls from 5 agents overwhelming the API)
 * - Automatic retry with backoff on 429 rate-limit errors
 */

// --------------- Request queue (shared across all instances) ---------------
type QueueItem<T> = {
  fn: () => Promise<T>;
  resolve: (v: T) => void;
  reject: (e: unknown) => void;
};

const queue: QueueItem<unknown>[] = [];
let running = false;
const MIN_DELAY_MS = 4500; // ~13 req/min — stays under the 15/min free-tier cap
let lastRequestTime = 0;

async function processQueue(): Promise<void> {
  if (running) return;
  running = true;
  while (queue.length > 0) {
    const item = queue.shift()!;
    // Enforce minimum gap between requests
    const elapsed = Date.now() - lastRequestTime;
    if (elapsed < MIN_DELAY_MS) {
      await sleep(MIN_DELAY_MS - elapsed);
    }
    lastRequestTime = Date.now();
    try {
      const result = await item.fn();
      item.resolve(result);
    } catch (err) {
      item.reject(err);
    }
  }
  running = false;
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queue.push({ fn, resolve, reject } as QueueItem<unknown>);
    processQueue();
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

// --------------- Provider ---------------

const MAX_RETRIES = 3;

export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private model: string;
  private baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY ?? '';
    this.model = process.env.GEMINI_MODEL ?? 'gemini-2.0-flash';
  }

  async *streamMessage(options: StreamOptions): AsyncGenerator<string> {
    if (!this.apiKey) {
      throw new Error('GEMINI_API_KEY not set. Get a free key at https://aistudio.google.com/apikey');
    }

    // Build Gemini conversation format
    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];
    for (const msg of options.messages) {
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.content }],
      });
    }
    contents.push({
      role: 'user',
      parts: [{ text: options.userMessage }],
    });

    const requestBody = JSON.stringify({
      contents,
      systemInstruction: { parts: [{ text: options.system }] },
      generationConfig: {
        maxOutputTokens: options.maxTokens ?? 8192,
        temperature: 0.7,
      },
    });

    // Use queue to serialize requests + retry on 429
    const response = await enqueue(() => this.fetchWithRetry(requestBody));

    if (!response.body) {
      throw new Error('No response body from Gemini');
    }

    yield* this.parseSSEStream(response.body);
  }

  /** Fetch with automatic retry on 429 rate-limit errors */
  private async fetchWithRetry(body: string, attempt = 0): Promise<Response> {
    const url = `${this.baseUrl}/models/${this.model}:streamGenerateContent?alt=sse&key=${this.apiKey}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });

    if (response.status === 429 && attempt < MAX_RETRIES) {
      // Parse retry delay from error body
      let waitMs = (attempt + 1) * 15_000; // default: 15s, 30s, 45s
      try {
        const errJson = await response.json() as { error?: { details?: Array<{ retryDelay?: string }> } };
        const retryDetail = errJson?.error?.details?.find(
          (d: Record<string, unknown>) => d['@type']?.toString().includes('RetryInfo')
        );
        if (retryDetail?.retryDelay) {
          const seconds = parseFloat(retryDetail.retryDelay.replace('s', ''));
          if (!isNaN(seconds)) waitMs = Math.ceil(seconds * 1000) + 1000; // add 1s buffer
        }
      } catch { /* use default wait */ }

      console.log(`[Gemini] Rate limited (429). Retrying in ${Math.round(waitMs / 1000)}s (attempt ${attempt + 1}/${MAX_RETRIES})...`);
      await sleep(waitMs);
      return this.fetchWithRetry(body, attempt + 1);
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${errorText}`);
    }

    return response;
  }

  /** Parse SSE stream from Gemini response body */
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
        const text = this.extractTextFromSSELine(line);
        if (text) yield text;
      }
    }

    // Process remaining buffer
    const text = this.extractTextFromSSELine(buffer);
    if (text) yield text;
  }

  private extractTextFromSSELine(line: string): string | null {
    if (!line.startsWith('data: ')) return null;
    const jsonStr = line.slice(6).trim();
    if (!jsonStr || jsonStr === '[DONE]') return null;
    try {
      const data = JSON.parse(jsonStr);
      return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
    } catch {
      return null;
    }
  }
}
