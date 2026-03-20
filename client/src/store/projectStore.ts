import { create } from 'zustand';
import { Task, Message, Project, Sprint, AgentType } from '../types/index';

export interface StoredArtifact {
  type: string;
  name: string;
  content: string;
  agentType: AgentType;
  taskTitle: string;
  taskId: string;
  createdAt: Date;
}

interface ProjectStore {
  project: Project | null;
  sprint: Sprint | null;
  tasks: Task[];
  messages: Message[];
  artifacts: StoredArtifact[];
  isRunning: boolean;

  setProject: (project: Project) => void;
  setSprint: (sprint: Sprint) => void;
  addTask: (task: Task) => void;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  addMessage: (message: Message) => void;
  addArtifact: (artifact: StoredArtifact) => void;
  setRunning: (running: boolean) => void;
}

export const useProjectStore = create<ProjectStore>((set) => ({
  project: null,
  sprint: null,
  tasks: [],
  messages: [],
  artifacts: [],
  isRunning: false,

  setProject: (project) => set({ project, isRunning: true }),
  setSprint: (sprint) => set({ sprint }),
  addTask: (task) => set((s) => ({ tasks: [...s.tasks, task] })),
  updateTask: (taskId, updates) =>
    set((s) => ({
      tasks: s.tasks.map(t => t.id === taskId ? { ...t, ...updates } : t),
    })),
  addMessage: (message) =>
    set((s) => ({ messages: [message, ...s.messages].slice(0, 100) })),
  addArtifact: (artifact) =>
    set((s) => ({ artifacts: [...s.artifacts, artifact] })),
  setRunning: (running) => set({ isRunning: running }),
}));
