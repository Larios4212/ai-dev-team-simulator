export type AgentType = 'PM' | 'DEV' | 'QA' | 'DEVOPS' | 'DESIGNER';

export type AgentStateValue =
  | 'IDLE'
  | 'ASSIGNED'
  | 'THINKING'
  | 'WORKING'
  | 'STUCK'
  | 'COMMUNICATING'
  | 'REVIEWING'
  | 'COMPLETED';

export type TaskStatus = 'BACKLOG' | 'IN_PROGRESS' | 'REVIEW' | 'DONE' | 'BLOCKED';

export interface IsometricPosition {
  gridX: number;
  gridY: number;
}

export interface AgentSnapshot {
  id: string;
  type: AgentType;
  name: string;
  state: AgentStateValue;
  currentTask: Task | null;
  position: IsometricPosition;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  type: string;
  assignedTo: AgentType;
  createdBy: AgentType | 'USER';
  status: TaskStatus;
  priority: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  completedAt?: string | Date;
  parentTaskId?: string;
  artifacts?: TaskArtifact[];
}

export interface TaskArtifact {
  type: string;
  name: string;
  content: string;
  createdAt: string | Date;
}

export interface Message {
  id: string;
  from: AgentType | 'USER';
  to: AgentType | 'BROADCAST' | 'USER';
  content: string;
  type: string;
  timestamp: string | Date;
  taskId?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  currentSprintId: string | null;
  createdAt: string | Date;
}

export interface Sprint {
  id: string;
  projectId: string;
  goal: string;
  tasks: string[];
  status: string;
  startedAt: string | Date;
}

export interface BubbleState {
  id: string;
  agentId: string;
  type: 'SPEECH' | 'THOUGHT';
  text: string;
  position: IsometricPosition;
  durationMs: number;
  createdAt: number;
}

// ─── GitHub Types ───────────────────────────────────────────

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  defaultBranch: string;
  language: string | null;
  isPrivate: boolean;
  updatedAt: string;
}

export interface GitHubIssue {
  number: number;
  title: string;
  body: string | null;
  state: string;
  labels: string[];
  htmlUrl: string;
  createdAt: string;
}

export interface GitHubBranch {
  name: string;
  sha: string;
}

export interface GitHubFileTree {
  path: string;
  type: 'blob' | 'tree';
  size?: number;
}

export interface GitHubConnectedRepo {
  repo: GitHubRepo;
  issues: GitHubIssue[];
  branches: GitHubBranch[];
  tree: GitHubFileTree[];
  readme: string | null;
}

export interface GitHubCommit {
  path: string;
  sha: string;
  htmlUrl: string;
}

export interface GitHubPR {
  number: number;
  htmlUrl: string;
  title: string;
}
