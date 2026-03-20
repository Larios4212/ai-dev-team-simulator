import React, { useState } from 'react';
import { socket } from '../../socket';
import { useGitHubStore } from '../../store/githubStore';
import { useProjectStore } from '../../store/projectStore';

const PURPLE = '#6B5BFF';
const GREEN = '#66cc44';

interface PushState {
  pushing: boolean;
  progress: string;
  current: number;
  total: number;
  done: boolean;
  prUrl?: string;
  repoUrl?: string;
  error?: string;
}

export const GitHubActionsBar: React.FC = () => {
  const ghConnected = useGitHubStore(s => s.isConnected);
  const ghUser = useGitHubStore(s => s.username);
  const selectedRepo = useGitHubStore(s => s.selectedRepo);
  const repos = useGitHubStore(s => s.repos);
  const artifacts = useProjectStore(s => s.artifacts);

  const [showCreateRepo, setShowCreateRepo] = useState(false);
  const [repoName, setRepoName] = useState('');
  const [repoDesc, setRepoDesc] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [creating, setCreating] = useState(false);

  const [pushState, setPushState] = useState<PushState>({
    pushing: false, progress: '', current: 0, total: 0, done: false,
  });

  const hasArtifacts = artifacts.length > 0;

  // Listen for push events
  React.useEffect(() => {
    const onProgress = (data: { message: string; current: number; total: number }) => {
      setPushState(s => ({ ...s, pushing: true, progress: data.message, current: data.current, total: data.total }));
    };
    const onComplete = (data: { repoUrl: string; branch: string; filesCommitted: number; prUrl?: string }) => {
      setPushState({ pushing: false, progress: '', current: 0, total: 0, done: true, prUrl: data.prUrl, repoUrl: data.repoUrl });
    };
    const onPrCreated = (data: { htmlUrl: string }) => {
      setPushState(s => ({ ...s, prUrl: data.htmlUrl }));
    };
    const onError = (data: { message: string }) => {
      setPushState(s => ({ ...s, pushing: false, error: data.message }));
    };
    const onRepoCreated = () => {
      setCreating(false);
      setShowCreateRepo(false);
      setRepoName('');
      setRepoDesc('');
    };

    socket.on('github:push_progress' as never, onProgress as never);
    socket.on('github:push_complete' as never, onComplete as never);
    socket.on('github:pr_created', onPrCreated as never);
    socket.on('github:repo_created', onRepoCreated as never);
    socket.on('github:error', onError as never);

    return () => {
      socket.off('github:push_progress' as never, onProgress as never);
      socket.off('github:push_complete' as never, onComplete as never);
      socket.off('github:pr_created', onPrCreated as never);
      socket.off('github:repo_created', onRepoCreated as never);
      socket.off('github:error', onError as never);
    };
  }, []);

  if (!ghConnected) return null;

  const handleCreateRepo = () => {
    if (!repoName.trim()) return;
    setCreating(true);
    socket.emit('github:create_repo', {
      name: repoName.trim().replace(/\s+/g, '-').toLowerCase(),
      description: repoDesc.trim(),
      isPrivate,
    });
  };

  const handlePush = () => {
    if (!selectedRepo) return;
    const [owner, repo] = selectedRepo.repo.fullName.split('/');
    setPushState({ pushing: true, progress: 'Iniciando push...', current: 0, total: 0, done: false });
    socket.emit('github:push_project', { owner, repo, createPR: true });
  };

  const handleSelectRepo = (fullName: string) => {
    const [owner, repo] = fullName.split('/');
    useGitHubStore.getState().setLoading(true);
    socket.emit('github:select_repo', { owner, repo });
  };

  const btnStyle = (active: boolean, color = PURPLE): React.CSSProperties => ({
    background: active ? color + '22' : '#1a1a2e',
    border: `1px solid ${active ? color + '66' : '#333'}`,
    borderRadius: '5px',
    color: active ? color : '#555',
    fontSize: '10px',
    fontWeight: 'bold',
    padding: '5px 10px',
    cursor: active ? 'pointer' : 'not-allowed',
    fontFamily: 'monospace',
    transition: 'all 0.2s',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    whiteSpace: 'nowrap' as const,
  });

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      padding: '6px 12px',
      background: '#0a0a16',
      borderTop: '1px solid #1a1a2e',
      flexShrink: 0,
    }}>
      {/* Main actions row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '12px' }}>🐙</span>
        <span style={{ color: GREEN, fontSize: '10px', fontWeight: 'bold' }}>{ghUser}</span>

        {selectedRepo && (
          <>
            <span style={{ color: '#333', fontSize: '10px' }}>/</span>
            <span style={{ color: '#aaa', fontSize: '10px' }}>{selectedRepo.repo.name}</span>
          </>
        )}

        <div style={{ flex: 1 }} />

        {/* Create Repo Button */}
        <button
          onClick={() => setShowCreateRepo(!showCreateRepo)}
          style={btnStyle(true)}
        >
          ➕ Crear Repo
        </button>

        {/* Select Repo (if no repo selected) */}
        {!selectedRepo && repos.length > 0 && (
          <select
            onChange={e => e.target.value && handleSelectRepo(e.target.value)}
            defaultValue=""
            style={{
              background: '#0a0a14',
              border: '1px solid #333',
              borderRadius: '5px',
              color: '#aaa',
              fontSize: '10px',
              padding: '5px 8px',
              fontFamily: 'monospace',
              outline: 'none',
              maxWidth: '180px',
            }}
          >
            <option value="" disabled>Seleccionar repo...</option>
            {repos.map(r => (
              <option key={r.id} value={r.fullName}>{r.name}</option>
            ))}
          </select>
        )}

        {/* Push Project Button */}
        <button
          onClick={handlePush}
          disabled={!selectedRepo || !hasArtifacts || pushState.pushing}
          style={btnStyle(!!(selectedRepo && hasArtifacts && !pushState.pushing), GREEN)}
        >
          {pushState.pushing ? '⏳' : '⬆️'} Push Proyecto
        </button>

        {/* Open in GitHub */}
        {selectedRepo && (
          <button
            onClick={() => window.open(selectedRepo.repo.htmlUrl, '_blank')}
            style={btnStyle(true)}
          >
            ↗ GitHub
          </button>
        )}

        {/* Open PR */}
        {pushState.prUrl && (
          <button
            onClick={() => window.open(pushState.prUrl, '_blank')}
            style={btnStyle(true, GREEN)}
          >
            🔀 Ver PR
          </button>
        )}

        {/* Download ZIP */}
        {hasArtifacts && (
          <button
            onClick={() => {
              const html = artifacts.find(a => a.type === 'HTML');
              if (html) {
                const blob = new Blob([html.content], { type: 'text/html' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'index.html';
                a.click();
                URL.revokeObjectURL(url);
              }
            }}
            style={btnStyle(true)}
          >
            💾 Descargar
          </button>
        )}
      </div>

      {/* Push progress */}
      {pushState.pushing && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '4px 0',
        }}>
          <div style={{
            flex: 1,
            height: '4px',
            background: '#1a1a2e',
            borderRadius: '2px',
            overflow: 'hidden',
          }}>
            <div style={{
              height: '100%',
              width: pushState.total > 0 ? `${(pushState.current / pushState.total) * 100}%` : '30%',
              background: `linear-gradient(90deg, ${PURPLE}, ${GREEN})`,
              borderRadius: '2px',
              transition: 'width 0.3s ease',
            }} />
          </div>
          <span style={{ color: '#888', fontSize: '9px', whiteSpace: 'nowrap' }}>
            {pushState.progress}
          </span>
        </div>
      )}

      {/* Push complete */}
      {pushState.done && !pushState.pushing && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '3px 0',
        }}>
          <span style={{ color: GREEN, fontSize: '10px' }}>
            ✅ Proyecto subido exitosamente
          </span>
          {pushState.repoUrl && (
            <button
              onClick={() => window.open(pushState.repoUrl, '_blank')}
              style={{
                background: 'transparent',
                border: `1px solid ${GREEN}33`,
                borderRadius: '3px',
                color: GREEN,
                fontSize: '9px',
                padding: '2px 6px',
                cursor: 'pointer',
                fontFamily: 'monospace',
              }}
            >
              ↗ Ver repo
            </button>
          )}
          <button
            onClick={() => setPushState({ pushing: false, progress: '', current: 0, total: 0, done: false })}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#555',
              fontSize: '10px',
              cursor: 'pointer',
              padding: '0 4px',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Push error */}
      {pushState.error && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '3px 0',
        }}>
          <span style={{ color: '#ff6666', fontSize: '10px' }}>
            ⚠ {pushState.error}
          </span>
          <button
            onClick={() => setPushState(s => ({ ...s, error: undefined }))}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#555',
              fontSize: '10px',
              cursor: 'pointer',
              padding: '0 4px',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Create Repo Form */}
      {showCreateRepo && (
        <div style={{
          display: 'flex',
          gap: '6px',
          alignItems: 'center',
          padding: '6px 0',
          borderTop: '1px solid #1a1a2e',
          flexWrap: 'wrap',
        }}>
          <input
            type="text"
            value={repoName}
            onChange={e => setRepoName(e.target.value)}
            placeholder="nombre-del-repo"
            style={{
              background: '#0a0a14',
              border: '1px solid #2a2a3a',
              borderRadius: '5px',
              color: '#e0e0ff',
              fontSize: '10px',
              padding: '5px 8px',
              fontFamily: 'monospace',
              outline: 'none',
              width: '140px',
            }}
          />
          <input
            type="text"
            value={repoDesc}
            onChange={e => setRepoDesc(e.target.value)}
            placeholder="Descripción..."
            style={{
              background: '#0a0a14',
              border: '1px solid #2a2a3a',
              borderRadius: '5px',
              color: '#e0e0ff',
              fontSize: '10px',
              padding: '5px 8px',
              fontFamily: 'monospace',
              outline: 'none',
              flex: 1,
              minWidth: '120px',
            }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#888', fontSize: '10px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={e => setIsPrivate(e.target.checked)}
              style={{ accentColor: PURPLE }}
            />
            Privado
          </label>
          <button
            onClick={handleCreateRepo}
            disabled={!repoName.trim() || creating}
            style={btnStyle(!!(repoName.trim() && !creating), GREEN)}
          >
            {creating ? '⏳' : '✓'} Crear
          </button>
          <button
            onClick={() => setShowCreateRepo(false)}
            style={{
              background: 'transparent',
              border: '1px solid #333',
              borderRadius: '3px',
              color: '#666',
              fontSize: '10px',
              padding: '4px 8px',
              cursor: 'pointer',
              fontFamily: 'monospace',
            }}
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};
