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
export type TaskType = 'PLANNING' | 'DESIGN' | 'DEVELOPMENT' | 'TESTING' | 'DEPLOYMENT';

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
  type: TaskType;
  assignedTo: AgentType;
  createdBy: AgentType | 'USER';
  status: TaskStatus;
  priority: 1 | 2 | 3 | 4 | 5;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
  parentTaskId?: string;
  artifacts?: TaskArtifact[];
}

export interface TaskArtifact {
  type: string;
  name: string;
  content: string;
  createdAt: Date;
}

export interface Message {
  id: string;
  from: AgentType | 'USER';
  to: AgentType | 'BROADCAST' | 'USER';
  content: string;
  type: 'HANDOFF' | 'STATUS_UPDATE' | 'QUESTION' | 'ANSWER' | 'NOTIFICATION';
  timestamp: Date;
  taskId?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'PLANNING' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  currentSprintId: string | null;
  createdAt: Date;
}

export interface Sprint {
  id: string;
  projectId: string;
  goal: string;
  tasks: string[];
  status: 'ACTIVE' | 'COMPLETED';
  startedAt: Date;
  completedAt?: Date;
}

export interface ServerToClientEvents {
  'connection:ready': (data: { sessionId: string; agents: AgentSnapshot[] }) => void;
  'project:started': (data: { project: Project; agents: AgentSnapshot[] }) => void;
  'project:completed': (data: { project: Project; summary: string }) => void;
  'agent:state_changed': (data: {
    agentId: string;
    agentType: AgentType;
    previousState: AgentStateValue;
    newState: AgentStateValue;
    timestamp: string;
  }) => void;
  'agent:thinking_chunk': (data: {
    agentId: string;
    agentType: AgentType;
    taskId: string;
    chunk: string;
    isFirst: boolean;
  }) => void;
  'agent:thinking_done': (data: { agentId: string; taskId: string; fullText: string }) => void;
  'agent:message': (data: Message) => void;
  'task:created': (data: Task) => void;
  'task:assigned': (data: { task: Task; agentId: string }) => void;
  'task:status_changed': (data: { taskId: string; status: TaskStatus; agentId: string }) => void;
  'task:completed': (data: { task: Task; artifacts?: TaskArtifact[] }) => void;
  'sprint:created': (data: Sprint) => void;
  'agent:speech_bubble': (data: { agentId: string; text: string; durationMs: number }) => void;
  'agent:thought_bubble': (data: { agentId: string; text: string; durationMs: number }) => void;
  'error': (data: { code: string; message: string }) => void;
  'github:connected': (data: { username: string; avatar: string }) => void;
  'github:disconnected': () => void;
  'github:repos': (data: { repos: GitHubRepo[] }) => void;
  'github:repo_selected': (data: GitHubConnectedRepo) => void;
  'github:issues': (data: { issues: GitHubIssue[] }) => void;
  'github:file_content': (data: { path: string; content: string }) => void;
  'github:branches': (data: { branches: GitHubBranch[] }) => void;
  'github:branch_created': (data: { branch: string; sha: string }) => void;
  'github:committed': (data: { path: string; sha: string; htmlUrl: string }) => void;
  'github:pr_created': (data: { number: number; htmlUrl: string; title: string }) => void;
  'github:issue_created': (data: { number: number; htmlUrl: string; title: string }) => void;
  'github:error': (data: { message: string }) => void;
  'github:repo_created': (data: { repo: GitHubRepo }) => void;
  'github:push_complete': (data: { repoUrl: string; branch: string; filesCommitted: number; prUrl?: string }) => void;
  'github:push_progress': (data: { message: string; current: number; total: number }) => void;
}

// ─── GitHub Integration Types ───────────────────────────────────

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

export interface ClientToServerEvents {
  'project:submit': (data: { description: string; name: string }) => void;
  'project:pause': () => void;
  'project:resume': () => void;
  'agent:inspect': (data: { agentId: string }) => void;
  'github:connect': (data: { token: string }) => void;
  'github:disconnect': () => void;
  'github:list_repos': () => void;
  'github:select_repo': (data: { owner: string; repo: string }) => void;
  'github:list_issues': (data: { owner: string; repo: string; state?: string }) => void;
  'github:get_file': (data: { owner: string; repo: string; path: string; ref?: string }) => void;
  'github:create_branch': (data: { owner: string; repo: string; branch: string; fromBranch?: string }) => void;
  'github:commit_file': (data: { owner: string; repo: string; path: string; content: string; message: string; branch: string }) => void;
  'github:create_pr': (data: { owner: string; repo: string; title: string; body: string; head: string; base: string }) => void;
  'github:create_issue': (data: { owner: string; repo: string; title: string; body: string; labels?: string[] }) => void;
  'github:start_from_issue': (data: { owner: string; repo: string; issue: GitHubIssue }) => void;
  'github:start_from_repo': (data: { owner: string; repo: string; task: string }) => void;
  'github:create_repo': (data: { name: string; description: string; isPrivate: boolean }) => void;
  'github:push_project': (data: { owner: string; repo: string; branch?: string; createPR?: boolean }) => void;
}
