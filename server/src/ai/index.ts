import { AIProvider, ProviderType } from './types.js';
import { ClaudeProvider } from './ClaudeProvider.js';
import { GeminiProvider } from './GeminiProvider.js';
import { GroqProvider } from './GroqProvider.js';
import { OpenRouterProvider } from './OpenRouterProvider.js';

/**
 * Creates the AI provider based on AI_PROVIDER env var.
 * Priority: explicit setting > auto-detect by key > default to Groq.
 */
export function createAIProvider(): AIProvider {
  const explicit = (process.env.AI_PROVIDER ?? '').toLowerCase() as ProviderType;

  if (explicit === 'claude') {
    console.log('[AI] Using Claude (Anthropic)');
    return new ClaudeProvider();
  }

  if (explicit === 'gemini') {
    console.log('[AI] Using Gemini (Google) — Free tier');
    return new GeminiProvider();
  }

  if (explicit === 'groq') {
    console.log('[AI] Using Groq (Llama) — Free tier');
    return new GroqProvider();
  }

  if (explicit === 'openrouter') {
    console.log(`[AI] Using OpenRouter — model: ${process.env.OPENROUTER_MODEL ?? 'deepseek/deepseek-chat'}`);
    return new OpenRouterProvider();
  }

  // Auto-detect by available keys
  if (process.env.OPENROUTER_API_KEY) {
    console.log(`[AI] Auto-detected OpenRouter — model: ${process.env.OPENROUTER_MODEL ?? 'deepseek/deepseek-chat'}`);
    return new OpenRouterProvider();
  }

  if (process.env.GROQ_API_KEY) {
    console.log('[AI] Auto-detected Groq API key — Using Groq (Free tier)');
    return new GroqProvider();
  }

  if (process.env.GEMINI_API_KEY) {
    console.log('[AI] Auto-detected Gemini API key — Using Gemini (Free tier)');
    return new GeminiProvider();
  }

  if (process.env.ANTHROPIC_API_KEY) {
    console.log('[AI] Auto-detected Anthropic API key — Using Claude');
    return new ClaudeProvider();
  }

  // Default to Groq (most generous free tier)
  console.log('[AI] No AI_PROVIDER set — Defaulting to Groq. Get free key at https://console.groq.com/keys');
  return new GroqProvider();
}
