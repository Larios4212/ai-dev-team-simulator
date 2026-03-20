/**
 * Common interface for all AI providers.
 * Both Claude and Gemini implement this same interface.
 */

export interface StreamOptions {
  system: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  userMessage: string;
  maxTokens?: number;
}

export interface AIProvider {
  streamMessage(options: StreamOptions): AsyncGenerator<string>;
}

export type ProviderType = 'claude' | 'gemini' | 'groq' | 'openrouter';
