import { EventEmitter } from 'events';
import { AgentType, AgentStateValue, Task, Message, IsometricPosition } from '../models/index.js';
import { AgentStateMachine } from '../state/AgentStateMachine.js';
import { AIProvider } from '../ai/types.js';
import { createAIProvider } from '../ai/index.js';
import { ConversationMemory } from '../claude/ConversationMemory.js';
import { v4 as uuidv4 } from 'uuid';

// Shared AI provider instance (all agents use the same one)
let sharedProvider: AIProvider | null = null;
function getProvider(): AIProvider {
  if (!sharedProvider) sharedProvider = createAIProvider();
  return sharedProvider;
}

export abstract class BaseAgent extends EventEmitter {
  readonly id: string;
  readonly type: AgentType;
  readonly name: string;
  readonly position: IsometricPosition;

  protected stateMachine: AgentStateMachine;
  protected memory: ConversationMemory;
  protected aiProvider: AIProvider;
  protected currentTask: Task | null = null;

  constructor(type: AgentType, name: string, position: IsometricPosition) {
    super();
    this.id = `${type}-${uuidv4().slice(0, 8)}`;
    this.type = type;
    this.name = name;
    this.position = position;
    this.stateMachine = new AgentStateMachine(this.id);
    this.memory = new ConversationMemory(type);
    this.aiProvider = getProvider();
  }

  abstract getSystemPrompt(): string;
  abstract processTask(task: Task): Promise<void>;

  async assignTask(task: Task): Promise<void> {
    this.currentTask = task;
    const prevState = this.stateMachine.current;
    this.stateMachine.transition('START_WORK');
    this.emitStateChange(prevState, this.stateMachine.current);

    try {
      await this.processTask(task);
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error(`[${this.type}] Error processing task:`, errMsg);
      this.emit('agent:error', { agentId: this.id, error: errMsg, taskId: task.id });
    }
  }

  protected async streamThinking(prompt: string): Promise<string> {
    const prevState = this.stateMachine.current;
    this.stateMachine.transition('START_THINKING');
    this.emitStateChange(prevState, 'THINKING');

    const historyBeforePrompt = this.memory.getHistory();
    this.memory.addUserMessage(prompt);

    let fullResponse = '';
    let isFirst = true;

    const stream = this.aiProvider.streamMessage({
      system: this.getSystemPrompt(),
      messages: historyBeforePrompt,
      userMessage: prompt,
    });

    for await (const chunk of stream) {
      fullResponse += chunk;
      this.emit('agent:thinking_chunk', {
        agentId: this.id,
        agentType: this.type,
        taskId: this.currentTask?.id ?? '',
        chunk,
        isFirst,
      });
      isFirst = false;
    }

    this.memory.addAssistantMessage(fullResponse);

    console.log(`[${this.type}] Response complete (${fullResponse.length} chars)`);

    this.emit('agent:thinking_done', {
      agentId: this.id,
      taskId: this.currentTask?.id ?? '',
      fullText: fullResponse,
    });

    const prevState2 = this.stateMachine.current;
    this.stateMachine.transition('FINISH_THINKING');
    this.emitStateChange(prevState2, this.stateMachine.current);

    return fullResponse;
  }

  protected sendMessage(to: AgentType | 'BROADCAST', content: string, taskId?: string): void {
    const message: Message = {
      id: uuidv4(),
      from: this.type,
      to,
      content,
      type: 'HANDOFF',
      timestamp: new Date(),
      taskId,
    };
    this.emit('agent:message', message);
  }

  protected emitStateChange(from: AgentStateValue, to: AgentStateValue): void {
    this.emit('agent:state_changed', {
      agentId: this.id,
      agentType: this.type,
      previousState: from,
      newState: to,
      timestamp: new Date().toISOString(),
    });
  }

  protected completeTask(artifacts?: Array<{ type: string; name: string; content: string }>): void {
    if (!this.currentTask) return;

    console.log(`[${this.type}] Task completed: ${this.currentTask.title}${artifacts ? ` (${artifacts.length} files)` : ''}`);

    const prevState = this.stateMachine.current;
    this.stateMachine.transition('COMPLETE_WORK');
    this.emitStateChange(prevState, this.stateMachine.current);

    this.emit('task:completed', {
      task: { ...this.currentTask, status: 'DONE', completedAt: new Date() },
      artifacts: artifacts?.map(a => ({ ...a, createdAt: new Date() })),
    });

    this.stateMachine.transition('APPROVE');
    this.stateMachine.transition('RESET');
    this.emitStateChange('COMPLETED', 'IDLE');

    this.currentTask = null;
  }

  getSnapshot() {
    return {
      id: this.id,
      type: this.type,
      name: this.name,
      state: this.stateMachine.current,
      currentTask: this.currentTask,
      position: this.position,
    };
  }
}
