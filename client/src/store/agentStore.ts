import { create } from 'zustand';
import { AgentSnapshot, AgentStateValue, AgentType, BubbleState } from '../types/index';

interface AgentStore {
  agents: Map<string, AgentSnapshot>;
  thinkingBuffers: Record<string, string>;
  selectedAgentId: string | null;
  bubbles: BubbleState[];

  setAgents: (agents: AgentSnapshot[]) => void;
  updateAgentState: (agentId: string, agentType: AgentType, state: AgentStateValue) => void;
  appendThinkingChunk: (agentId: string, chunk: string) => void;
  clearThinkingBuffer: (agentId: string) => void;
  selectAgent: (agentId: string | null) => void;
  addBubble: (bubble: BubbleState) => void;
  removeBubble: (bubbleId: string) => void;
}

export const useAgentStore = create<AgentStore>((set) => ({
  agents: new Map(),
  thinkingBuffers: {},
  selectedAgentId: null,
  bubbles: [],

  setAgents: (agents) =>
    set({ agents: new Map(agents.map(a => [a.id, a])) }),

  updateAgentState: (agentId, _agentType, state) =>
    set((s) => {
      const agent = s.agents.get(agentId);
      if (!agent) return s;
      const newAgents = new Map(s.agents);
      newAgents.set(agentId, { ...agent, state });
      return { agents: newAgents };
    }),

  appendThinkingChunk: (agentId, chunk) =>
    set((s) => ({
      thinkingBuffers: {
        ...s.thinkingBuffers,
        [agentId]: (s.thinkingBuffers[agentId] ?? '') + chunk,
      },
    })),

  clearThinkingBuffer: (agentId) =>
    set((s) => {
      const { [agentId]: _, ...rest } = s.thinkingBuffers;
      void _;
      return { thinkingBuffers: rest };
    }),

  selectAgent: (agentId) => set({ selectedAgentId: agentId }),

  addBubble: (bubble) =>
    set((s) => ({ bubbles: [...s.bubbles, bubble] })),

  removeBubble: (bubbleId) =>
    set((s) => ({ bubbles: s.bubbles.filter(b => b.id !== bubbleId) })),
}));
