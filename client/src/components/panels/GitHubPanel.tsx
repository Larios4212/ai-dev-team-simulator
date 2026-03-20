import React, { useState, useEffect } from 'react';
import { socket } from '../../socket';
import { useGitHubStore } from '../../store/githubStore';
import type { GitHubIssue } from '../../types/index';

// ─── Styles ──────────────────────────────────────────────

const PURPLE = '#6B5BFF';
const GREEN = '#66cc44';
const YELLOW = '#ffc107';

const panelStyle: React.CSSProperties = {
  padding: '12px',
  display: 'flex',
  flexDirection: 'column',
  gap: '10px',
  height: '100%',
  overflow: 'hidden',
};

const inputStyle: React.CSSProperties = {
  background: '#0a0a14',
  border: '1px solid #2a2a3a',
  borderRadius: '6px',
  color: '#e0e0ff',
  fontSize: '11px',
  padding: '7px 8px',
  fontFamily: 'monospace',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box',
};

const btnStyle = (active = true): React.CSSProperties => ({
  background: active ? PURPLE : '#1a1a2e',
  border: `1px solid ${active ? PURPLE : '#333'}`,
  borderRadius: '6px',
  color: active ? '#fff' : '#555',
  fontSize: '11px',
  fontWeight: 'bold',
  padding: '7px 10px',
  cursor: active ? 'pointer' : 'not-allowed',
  fontFamily: 'monospace',
  transition: 'all 0.2s',
});

const smallBtn: React.CSSProperties = {
  background: '#1a1a2e',
  border: '1px solid #2a2a3a',
  borderRadius: '4px',
  color: '#aaa',
  fontSize: '10px',
  padding: '4px 8px',
  cursor: 'pointer',
  fontFamily: 'monospace',
};

// ─── Connect View ────────────────────────────────────────

const SERVER_URL = 'http://localhost:3001';

function ConnectView() {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);
  const [oauthEnabled, setOauthEnabled] = useState<boolean | null>(null);
  const { loading } = useGitHubStore();

  // Check if OAuth is configured on server
  useEffect(() => {
    fetch(`${SERVER_URL}/auth/github/status`)
      .then(r => r.json())
      .then((data: { oauthEnabled: boolean }) => setOauthEnabled(data.oauthEnabled))
      .catch(() => setOauthEnabled(false));
  }, []);

  const handleOAuthLogin = () => {
    window.location.href = `${SERVER_URL}/auth/github`;
  };

  const handleTokenConnect = () => {
    if (!token.trim()) return;
    useGitHubStore.getState().setLoading(true);
    useGitHubStore.setState({ token: token.trim() });
    localStorage.setItem('github_token', token.trim());
    socket.emit('github:connect', { token: token.trim() });
  };

  return (
    <div style={panelStyle}>
      <div style={{ color: PURPLE, fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px' }}>
        🔗 CONECTAR GITHUB
      </div>

      <div style={{ color: '#666', fontSize: '10px', lineHeight: 1.5 }}>
        Inicia sesión con GitHub para trabajar con tus repositorios.
        Los agentes podrán analizar código, crear branches, commits y PRs.
      </div>

      {/* OAuth Login Button */}
      <button
        onClick={handleOAuthLogin}
        disabled={oauthEnabled === false}
        style={{
          background: '#24292e',
          border: '1px solid #444',
          borderRadius: '6px',
          color: '#fff',
          fontSize: '12px',
          fontWeight: 'bold',
          padding: '10px 12px',
          cursor: oauthEnabled === false ? 'not-allowed' : 'pointer',
          fontFamily: 'monospace',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          opacity: oauthEnabled === false ? 0.5 : 1,
        }}
        onMouseOver={e => {
          if (oauthEnabled !== false) (e.currentTarget as HTMLElement).style.background = '#2f363d';
        }}
        onMouseOut={e => {
          (e.currentTarget as HTMLElement).style.background = '#24292e';
        }}
      >
        <svg height="16" width="16" viewBox="0 0 16 16" fill="white">
          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
        </svg>
        {loading ? '⏳ Conectando...' : 'Iniciar sesión con GitHub'}
      </button>

      {oauthEnabled === false && (
        <div style={{
          color: '#666',
          fontSize: '9px',
          textAlign: 'center',
          lineHeight: 1.4,
        }}>
          OAuth no configurado en el servidor.
          <br />Usa un token personal como alternativa.
        </div>
      )}

      {/* Divider */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        margin: '2px 0',
      }}>
        <div style={{ flex: 1, height: '1px', background: '#1a1a2e' }} />
        <span style={{ color: '#444', fontSize: '9px' }}>o</span>
        <div style={{ flex: 1, height: '1px', background: '#1a1a2e' }} />
      </div>

      {/* Token fallback (collapsed by default) */}
      <button
        onClick={() => setShowToken(!showToken)}
        style={{
          background: 'transparent',
          border: '1px solid #1a1a2e',
          borderRadius: '4px',
          color: '#555',
          fontSize: '10px',
          padding: '5px 8px',
          cursor: 'pointer',
          fontFamily: 'monospace',
          textAlign: 'left',
          transition: 'all 0.15s',
        }}
        onMouseOver={e => {
          (e.currentTarget as HTMLElement).style.borderColor = PURPLE + '44';
          (e.currentTarget as HTMLElement).style.color = '#888';
        }}
        onMouseOut={e => {
          (e.currentTarget as HTMLElement).style.borderColor = '#1a1a2e';
          (e.currentTarget as HTMLElement).style.color = '#555';
        }}
      >
        🔑 {showToken ? 'Ocultar' : 'Usar'} Personal Access Token
      </button>

      {showToken && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{
            background: '#0d1a2d',
            border: '1px solid #1a3a5a',
            borderRadius: '6px',
            padding: '6px 8px',
            fontSize: '9px',
            color: '#4a9eff',
            lineHeight: 1.5,
          }}>
            Settings → Developer settings → Tokens → Generate new token.
            <br />
            Permisos: <code style={{ background: '#0a0f1a', padding: '1px 3px', borderRadius: '3px' }}>repo</code>, <code style={{ background: '#0a0f1a', padding: '1px 3px', borderRadius: '3px' }}>read:user</code>
          </div>

          <input
            type="password"
            value={token}
            onChange={e => setToken(e.target.value)}
            placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
            style={inputStyle}
            onKeyDown={e => e.key === 'Enter' && handleTokenConnect()}
          />

          <button
            onClick={handleTokenConnect}
            disabled={!token.trim() || loading}
            style={{
              ...btnStyle(!!token.trim() && !loading),
              fontSize: '10px',
              padding: '6px 8px',
            }}
          >
            {loading ? '⏳ Conectando...' : '🔑 Conectar'}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Repo List View ──────────────────────────────────────

function RepoListView() {
  const { repos, username, avatar, loading } = useGitHubStore();
  const [search, setSearch] = useState('');

  const filtered = repos.filter(r =>
    r.name.toLowerCase().includes(search.toLowerCase()) ||
    (r.description ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (fullName: string) => {
    const [owner, repo] = fullName.split('/');
    useGitHubStore.getState().setLoading(true);
    socket.emit('github:select_repo', { owner, repo });
  };

  const handleDisconnect = () => {
    socket.emit('github:disconnect');
  };

  return (
    <div style={panelStyle}>
      {/* User header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 0',
        borderBottom: '1px solid #1a1a2e',
      }}>
        <img
          src={avatar}
          alt={username}
          style={{ width: 24, height: 24, borderRadius: '50%', border: `1px solid ${GREEN}` }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ color: GREEN, fontSize: '11px', fontWeight: 'bold' }}>
            {username}
          </div>
          <div style={{ color: '#444', fontSize: '9px' }}>Conectado ✓</div>
        </div>
        <button onClick={handleDisconnect} style={smallBtn} title="Desconectar">
          ✕
        </button>
      </div>

      <div style={{ color: PURPLE, fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px' }}>
        REPOSITORIOS
      </div>

      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍 Buscar repo..."
        style={inputStyle}
      />

      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {loading ? (
          <div style={{ color: '#555', fontSize: '11px', textAlign: 'center', padding: '20px' }}>
            ⏳ Cargando repositorios...
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ color: '#444', fontSize: '11px', textAlign: 'center', padding: '20px' }}>
            No se encontraron repos
          </div>
        ) : (
          filtered.map(repo => (
            <button
              key={repo.id}
              onClick={() => handleSelect(repo.fullName)}
              style={{
                background: '#0a0a14',
                border: '1px solid #1a1a2e',
                borderRadius: '6px',
                padding: '8px',
                cursor: 'pointer',
                textAlign: 'left',
                fontFamily: 'monospace',
                transition: 'all 0.15s',
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
              onMouseOver={e => {
                (e.currentTarget as HTMLElement).style.borderColor = PURPLE + '66';
              }}
              onMouseOut={e => {
                (e.currentTarget as HTMLElement).style.borderColor = '#1a1a2e';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '10px' }}>{repo.isPrivate ? '🔒' : '📂'}</span>
                <span style={{ color: '#e0e0ff', fontSize: '11px', fontWeight: 'bold' }}>
                  {repo.name}
                </span>
                {repo.language && (
                  <span style={{
                    color: YELLOW,
                    fontSize: '9px',
                    background: YELLOW + '15',
                    padding: '1px 5px',
                    borderRadius: '3px',
                  }}>
                    {repo.language}
                  </span>
                )}
              </div>
              {repo.description && (
                <div style={{ color: '#555', fontSize: '9px', lineHeight: 1.3 }}>
                  {repo.description.slice(0, 80)}{repo.description.length > 80 ? '…' : ''}
                </div>
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}

// ─── Repo Detail View ────────────────────────────────────

function RepoDetailView() {
  const { selectedRepo, commits, pullRequests, username, avatar } = useGitHubStore();
  const [task, setTask] = useState('');
  const [activeTab, setActiveTab] = useState<'info' | 'issues' | 'files' | 'activity'>('info');

  if (!selectedRepo) return null;
  const { repo, issues, branches, tree } = selectedRepo;
  const [owner, repoName] = repo.fullName.split('/');

  const handleStartTask = () => {
    if (!task.trim()) return;
    socket.emit('github:start_from_repo', { owner, repo: repoName, task: task.trim() });
    setTask('');
  };

  const handleStartIssue = (issue: GitHubIssue) => {
    socket.emit('github:start_from_issue', { owner, repo: repoName, issue });
  };

  const handleBack = () => {
    useGitHubStore.getState().setView('repos');
  };

  const tabStyle = (active: boolean): React.CSSProperties => ({
    background: active ? PURPLE + '20' : 'transparent',
    border: `1px solid ${active ? PURPLE + '44' : 'transparent'}`,
    borderRadius: '4px',
    color: active ? PURPLE : '#555',
    fontSize: '9px',
    letterSpacing: '0.5px',
    padding: '4px 8px',
    cursor: 'pointer',
    fontFamily: 'monospace',
    fontWeight: active ? 'bold' : 'normal',
  });

  return (
    <div style={panelStyle}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button onClick={handleBack} style={{ ...smallBtn, padding: '3px 6px' }}>←</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1 }}>
          <img
            src={avatar}
            alt={username}
            style={{ width: 18, height: 18, borderRadius: '50%', border: `1px solid ${GREEN}` }}
          />
          <div>
            <div style={{ color: '#e0e0ff', fontSize: '11px', fontWeight: 'bold' }}>{repo.name}</div>
            <div style={{ color: '#444', fontSize: '9px' }}>
              {repo.language ?? 'N/A'} · {repo.defaultBranch} · {repo.isPrivate ? '🔒' : '🌐'}
            </div>
          </div>
        </div>
      </div>

      {/* Task input */}
      <div style={{ display: 'flex', gap: '4px' }}>
        <input
          type="text"
          value={task}
          onChange={e => setTask(e.target.value)}
          placeholder="Describe una tarea para este repo..."
          style={{ ...inputStyle, flex: 1 }}
          onKeyDown={e => e.key === 'Enter' && handleStartTask()}
        />
        <button
          onClick={handleStartTask}
          disabled={!task.trim()}
          style={{ ...btnStyle(!!task.trim()), whiteSpace: 'nowrap', fontSize: '10px' }}
        >
          🚀
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px' }}>
        <button onClick={() => setActiveTab('info')} style={tabStyle(activeTab === 'info')}>INFO</button>
        <button onClick={() => setActiveTab('issues')} style={tabStyle(activeTab === 'issues')}>
          ISSUES ({issues.length})
        </button>
        <button onClick={() => setActiveTab('files')} style={tabStyle(activeTab === 'files')}>
          ARCHIVOS
        </button>
        <button onClick={() => setActiveTab('activity')} style={tabStyle(activeTab === 'activity')}>
          ACTIVIDAD ({commits.length + pullRequests.length})
        </button>
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {activeTab === 'info' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {repo.description && (
              <div style={{ color: '#888', fontSize: '10px', lineHeight: 1.4 }}>
                {repo.description}
              </div>
            )}

            <div style={{
              background: '#0a0a14',
              borderRadius: '6px',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}>
              <InfoRow label="Branches" value={String(branches.length)} />
              <InfoRow label="Issues abiertas" value={String(issues.length)} />
              <InfoRow label="Archivos" value={String(tree.filter(t => t.type === 'blob').length)} />
              <InfoRow label="Default branch" value={repo.defaultBranch} />
            </div>

            {selectedRepo.readme && (
              <div style={{
                background: '#0a0a14',
                borderRadius: '6px',
                padding: '8px',
                maxHeight: '200px',
                overflowY: 'auto',
              }}>
                <div style={{ color: '#555', fontSize: '9px', letterSpacing: '1px', marginBottom: '6px' }}>
                  README
                </div>
                <pre style={{
                  color: '#888',
                  fontSize: '9px',
                  lineHeight: 1.4,
                  margin: 0,
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}>
                  {selectedRepo.readme.slice(0, 1500)}
                  {selectedRepo.readme.length > 1500 ? '\n...' : ''}
                </pre>
              </div>
            )}
          </div>
        )}

        {activeTab === 'issues' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {issues.length === 0 ? (
              <div style={{ color: '#444', fontSize: '11px', textAlign: 'center', padding: '20px' }}>
                No hay issues abiertas
              </div>
            ) : issues.map(issue => (
              <div
                key={issue.number}
                style={{
                  background: '#0a0a14',
                  border: '1px solid #1a1a2e',
                  borderRadius: '6px',
                  padding: '8px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ color: GREEN, fontSize: '9px' }}>#{issue.number}</span>
                  <span style={{ color: '#e0e0ff', fontSize: '10px', flex: 1 }}>
                    {issue.title}
                  </span>
                </div>
                {issue.labels.length > 0 && (
                  <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                    {issue.labels.map(l => (
                      <span key={l} style={{
                        background: PURPLE + '20',
                        color: PURPLE,
                        fontSize: '8px',
                        padding: '1px 5px',
                        borderRadius: '3px',
                      }}>{l}</span>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => handleStartIssue(issue)}
                  style={{
                    ...smallBtn,
                    color: GREEN,
                    borderColor: GREEN + '33',
                    fontSize: '9px',
                    alignSelf: 'flex-start',
                  }}
                >
                  ▶ Trabajar en esta issue
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'files' && (
          <div style={{
            background: '#0a0a14',
            borderRadius: '6px',
            padding: '6px',
            maxHeight: '100%',
            overflowY: 'auto',
          }}>
            {tree.filter(t => t.type === 'blob').slice(0, 100).map(f => (
              <div
                key={f.path}
                style={{
                  color: '#888',
                  fontSize: '9px',
                  padding: '2px 4px',
                  fontFamily: 'monospace',
                  borderBottom: '1px solid #111',
                }}
              >
                📄 {f.path}
              </div>
            ))}
          </div>
        )}

        {activeTab === 'activity' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {commits.length === 0 && pullRequests.length === 0 ? (
              <div style={{ color: '#444', fontSize: '11px', textAlign: 'center', padding: '20px' }}>
                Las acciones de los agentes aparecerán aquí
              </div>
            ) : (
              <>
                {pullRequests.map(pr => (
                  <div key={pr.number} style={{
                    background: '#0d1f0d',
                    border: '1px solid #2a4a2a',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '10px',
                  }}>
                    <span style={{ color: GREEN }}>🔀 PR #{pr.number}</span>
                    <span style={{ color: '#888', marginLeft: '6px' }}>{pr.title}</span>
                  </div>
                ))}
                {commits.map((c, i) => (
                  <div key={`${c.sha}-${i}`} style={{
                    background: '#0a0a14',
                    border: '1px solid #1a1a2e',
                    borderRadius: '6px',
                    padding: '6px 8px',
                    fontSize: '10px',
                  }}>
                    <span style={{ color: YELLOW }}>📝</span>
                    <span style={{ color: '#aaa', marginLeft: '6px' }}>{c.path}</span>
                    <span style={{ color: '#444', marginLeft: '6px', fontSize: '9px' }}>
                      {c.sha.slice(0, 7)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px' }}>
      <span style={{ color: '#555' }}>{label}</span>
      <span style={{ color: '#aaa' }}>{value}</span>
    </div>
  );
}

// ─── Main Panel ──────────────────────────────────────────

export const GitHubPanel: React.FC = () => {
  const { view, error } = useGitHubStore();

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {error && (
        <div style={{
          background: '#2d0a0a',
          border: '1px solid #4a1a1a',
          borderRadius: '6px',
          padding: '6px 8px',
          margin: '8px 12px 0',
          fontSize: '10px',
          color: '#ff6666',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>⚠ {error}</span>
          <button
            onClick={() => useGitHubStore.getState().setError(null)}
            style={{ ...smallBtn, color: '#ff6666', border: 'none', padding: '0 4px' }}
          >
            ✕
          </button>
        </div>
      )}

      <div style={{ flex: 1, overflow: 'hidden' }}>
        {view === 'connect' && <ConnectView />}
        {view === 'repos' && <RepoListView />}
        {view === 'repo-detail' && <RepoDetailView />}
      </div>
    </div>
  );
};
