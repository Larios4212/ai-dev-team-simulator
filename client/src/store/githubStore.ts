import { create } from 'zustand';
import {
  GitHubRepo,
  GitHubIssue,
  GitHubBranch,
  GitHubFileTree,
  GitHubConnectedRepo,
  GitHubCommit,
  GitHubPR,
} from '../types/index';

type GitHubView = 'connect' | 'repos' | 'repo-detail' | 'issues';

interface GitHubStore {
  // Connection
  isConnected: boolean;
  username: string;
  avatar: string;
  token: string;
  loading: boolean;
  error: string | null;

  // Navigation
  view: GitHubView;

  // Data
  repos: GitHubRepo[];
  selectedRepo: GitHubConnectedRepo | null;
  issues: GitHubIssue[];
  branches: GitHubBranch[];
  tree: GitHubFileTree[];

  // Activity
  commits: GitHubCommit[];
  pullRequests: GitHubPR[];

  // Actions
  setConnected: (username: string, avatar: string, token: string) => void;
  setDisconnected: () => void;
  setRepos: (repos: GitHubRepo[]) => void;
  setSelectedRepo: (data: GitHubConnectedRepo) => void;
  setIssues: (issues: GitHubIssue[]) => void;
  addCommit: (commit: GitHubCommit) => void;
  addPR: (pr: GitHubPR) => void;
  setView: (view: GitHubView) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useGitHubStore = create<GitHubStore>((set) => ({
  isConnected: false,
  username: '',
  avatar: '',
  token: '',
  loading: false,
  error: null,
  view: 'connect',
  repos: [],
  selectedRepo: null,
  issues: [],
  branches: [],
  tree: [],
  commits: [],
  pullRequests: [],

  setConnected: (username, avatar, token) =>
    set({ isConnected: true, username, avatar, token, error: null, view: 'repos' }),

  setDisconnected: () =>
    set({
      isConnected: false,
      username: '',
      avatar: '',
      token: '',
      repos: [],
      selectedRepo: null,
      issues: [],
      branches: [],
      tree: [],
      commits: [],
      pullRequests: [],
      view: 'connect',
    }),

  setRepos: (repos) => set({ repos, loading: false, view: 'repos' }),

  setSelectedRepo: (data) =>
    set({
      selectedRepo: data,
      issues: data.issues,
      branches: data.branches,
      tree: data.tree,
      loading: false,
      view: 'repo-detail',
    }),

  setIssues: (issues) => set({ issues, loading: false }),
  addCommit: (commit) => set((s) => ({ commits: [commit, ...s.commits].slice(0, 50) })),
  addPR: (pr) => set((s) => ({ pullRequests: [pr, ...s.pullRequests].slice(0, 20) })),
  setView: (view) => set({ view }),
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error, loading: false }),
}));
