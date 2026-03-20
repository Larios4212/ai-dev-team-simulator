import { useEffect } from 'react';
import { socket } from '../socket';
import { useAgentStore } from '../store/agentStore';
import { useProjectStore } from '../store/projectStore';
import { useGitHubStore } from '../store/githubStore';
import { BubbleState } from '../types/index';

export function useSocket() {
  const {
    setAgents,
    updateAgentState,
    appendThinkingChunk,
    clearThinkingBuffer,
    addBubble,
    removeBubble,
  } = useAgentStore();
  const { setProject, setSprint, addTask, updateTask, addMessage, addArtifact } = useProjectStore();
  const gh = useGitHubStore();

  useEffect(() => {
    socket.on('connection:ready', ({ agents: agentList }) => {
      setAgents(agentList);
    });

    socket.on('project:started', ({ project, agents: agentList }) => {
      setProject(project);
      setAgents(agentList);
    });

    socket.on('agent:state_changed', ({ agentId, agentType, newState }) => {
      updateAgentState(agentId, agentType, newState);
    });

    socket.on('agent:thinking_chunk', ({ agentId, chunk }) => {
      appendThinkingChunk(agentId, chunk);
    });

    socket.on('agent:thinking_done', ({ agentId, fullText }) => {
      // Keep the final response visible instead of clearing
      if (fullText) {
        // Replace buffer with the complete text so user can read it
        clearThinkingBuffer(agentId);
        appendThinkingChunk(agentId, fullText);
      }
      // If no fullText, just leave whatever was streamed in the buffer
    });

    socket.on('agent:message', (message) => {
      addMessage(message);
    });

    socket.on('task:created', (task) => {
      addTask(task);
    });

    socket.on('task:completed', ({ task, artifacts }) => {
      updateTask(task.id, { status: 'DONE' });
      if (artifacts && artifacts.length > 0) {
        for (const artifact of artifacts) {
          addArtifact({
            type: artifact.type,
            name: artifact.name,
            content: artifact.content,
            agentType: task.assignedTo,
            taskTitle: task.title,
            taskId: task.id,
            createdAt: new Date(),
          });
        }
      }
    });

    socket.on('sprint:created', (sprint) => {
      setSprint(sprint);
    });

    socket.on('agent:speech_bubble', ({ agentId, text, durationMs }) => {
      const agent = useAgentStore.getState().agents.get(agentId);
      if (!agent) return;
      const bubbleId = crypto.randomUUID();
      const bubble: BubbleState = {
        id: bubbleId,
        agentId,
        type: 'SPEECH',
        text,
        position: agent.position,
        durationMs,
        createdAt: Date.now(),
      };
      addBubble(bubble);
      setTimeout(() => removeBubble(bubbleId), durationMs + 500);
    });

    socket.on('agent:thought_bubble', ({ agentId, text, durationMs }) => {
      const agent = useAgentStore.getState().agents.get(agentId);
      if (!agent) return;
      const bubbleId = crypto.randomUUID();
      const bubble: BubbleState = {
        id: bubbleId,
        agentId,
        type: 'THOUGHT',
        text,
        position: agent.position,
        durationMs,
        createdAt: Date.now(),
      };
      addBubble(bubble);
      setTimeout(() => removeBubble(bubbleId), durationMs + 500);
    });

    // ─── GitHub Events ────────────────────────────────────
    socket.on('github:connected', ({ username, avatar }) => {
      const token = useGitHubStore.getState().token;
      gh.setConnected(username, avatar, token);
      // Persist token to localStorage on successful connection
      if (token) localStorage.setItem('github_token', token);
      socket.emit('github:list_repos');
      gh.setLoading(true);
    });

    socket.on('github:disconnected', () => {
      localStorage.removeItem('github_token');
      gh.setDisconnected();
    });

    socket.on('github:repos', ({ repos }) => {
      gh.setRepos(repos);
    });

    socket.on('github:repo_selected', (data) => {
      gh.setSelectedRepo(data);
    });

    socket.on('github:issues', ({ issues }) => {
      gh.setIssues(issues);
    });

    socket.on('github:branch_created', ({ branch, sha }) => {
      console.log(`[GitHub] Branch created: ${branch} (${sha})`);
    });

    socket.on('github:committed', (data) => {
      gh.addCommit(data);
    });

    socket.on('github:pr_created', (data) => {
      gh.addPR(data);
    });

    socket.on('github:issue_created', (data) => {
      console.log(`[GitHub] Issue created: #${data.number} ${data.title}`);
    });

    socket.on('github:error', ({ message }) => {
      gh.setError(message);
      // If auth fails, clear saved token so we don't keep retrying
      if (message.toLowerCase().includes('bad credentials') || message.toLowerCase().includes('401')) {
        localStorage.removeItem('github_token');
      }
    });

    return () => {
      socket.removeAllListeners();
    };
  }, []);
}
