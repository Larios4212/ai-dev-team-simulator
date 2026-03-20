import { AgentType } from '../models/index.js';

interface MemoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

export class ConversationMemory {
  private history: MemoryMessage[] = [];
  private agentType: AgentType;
  private maxMessages = 20;

  constructor(agentType: AgentType) {
    this.agentType = agentType;
  }

  addUserMessage(content: string): void {
    this.history.push({ role: 'user', content });
    this.trim();
  }

  addAssistantMessage(content: string): void {
    this.history.push({ role: 'assistant', content });
    this.trim();
  }

  getHistory(): MemoryMessage[] {
    return [...this.history];
  }

  clear(): void {
    this.history = [];
  }

  private trim(): void {
    if (this.history.length > this.maxMessages) {
      this.history = this.history.slice(this.history.length - this.maxMessages);
    }
  }
}
