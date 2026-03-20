import React, { useEffect } from 'react';
import { IsometricCanvas }  from './components/office/IsometricCanvas';
import { ActivityLog }      from './components/panels/ActivityLog';
import { AgentInspector }   from './components/panels/AgentInspector';
import { ArtifactsPanel }   from './components/panels/ArtifactsPanel';
import { LivePreview }      from './components/panels/LivePreview';
import { GitHubActionsBar } from './components/panels/GitHubActionsBar';
import { TaskSubmitter }    from './components/panels/TaskSubmitter';
import { BacklogPanel }     from './components/panels/BacklogPanel';
import { GitHubPanel }      from './components/panels/GitHubPanel';
import { useSocket }        from './hooks/useSocket';
import { useAgentStore }    from './store/agentStore';
import { useProjectStore }  from './store/projectStore';
import { useGitHubStore }   from './store/githubStore';
import { socket }           from './socket';
import { AGENT_COLORS, AGENT_EMOJIS, STATE_ANIMATIONS } from './components/office/OfficeLayout';

function StatusBar() {
  const agents = useAgentStore(s => s.agents);
  const ghConnected = useGitHubStore(s => s.isConnected);
  const ghUser = useGitHubStore(s => s.username);
  const ghRepo = useGitHubStore(s => s.selectedRepo);

  return (
    <div style={{
      display: 'flex',
      gap: '6px',
      padding: '6px 16px',
      background: '#080812',
      borderBottom: '1px solid #1a1a2e',
      alignItems: 'center',
      flexWrap: 'wrap',
    }}>
      <span style={{ color: '#333', fontSize: '10px', marginRight: '2px', letterSpacing: '1px' }}>
        EQUIPO:
      </span>
      {Array.from(agents.values()).map(agent => {
        const color     = AGENT_COLORS[agent.type] ?? '#555';
        const emoji     = AGENT_EMOJIS[agent.type] ?? '👤';
        const stateInfo = STATE_ANIMATIONS[agent.state];
        const isActive  = ['THINKING', 'WORKING', 'COMMUNICATING'].includes(agent.state);

        return (
          <div key={agent.id} style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: color + (isActive ? '18' : '0a'),
            border: `1px solid ${color}${isActive ? '66' : '22'}`,
            borderRadius: '4px',
            padding: '3px 7px',
            transition: 'all 0.3s',
          }}>
            <span style={{ fontSize: '11px' }}>{emoji}</span>
            <span style={{ color, fontSize: '10px', fontWeight: 'bold' }}>{agent.type}</span>
            {isActive && (
              <>
                <span style={{ color: '#222' }}>·</span>
                <span style={{ color: '#888', fontSize: '9px' }}>{stateInfo?.label ?? agent.state}</span>
              </>
            )}
          </div>
        );
      })}

      {/* GitHub status indicator */}
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px' }}>
        {ghConnected ? (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            background: '#0d1f0d',
            border: '1px solid #2a4a2a',
            borderRadius: '4px',
            padding: '3px 8px',
          }}>
            <span style={{ fontSize: '10px' }}>🐙</span>
            <span style={{ color: '#66cc44', fontSize: '10px', fontWeight: 'bold' }}>{ghUser}</span>
            {ghRepo && (
              <>
                <span style={{ color: '#333' }}>·</span>
                <span style={{ color: '#888', fontSize: '9px' }}>{ghRepo.repo.name}</span>
              </>
            )}
          </div>
        ) : (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            background: '#1a1a2e0a',
            border: '1px solid #1a1a2e',
            borderRadius: '4px',
            padding: '3px 8px',
          }}>
            <span style={{ fontSize: '10px' }}>🐙</span>
            <span style={{ color: '#444', fontSize: '9px' }}>GitHub desconectado</span>
          </div>
        )}
      </div>
    </div>
  );
}

type RightTab = 'inspector' | 'artifacts';

function RightSidebar() {
  const [topTab, setTopTab] = React.useState<RightTab>('inspector');
  const artifactCount = useProjectStore(s => s.artifacts.length);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    background: active ? '#12121e' : 'transparent',
    border: 'none',
    borderBottom: active ? '2px solid #6B5BFF' : '2px solid transparent',
    color: active ? '#ddd' : '#555',
    fontSize: '9px',
    letterSpacing: '1px',
    padding: '6px 12px',
    cursor: 'pointer',
    transition: 'all 0.15s',
  });

  return (
    <div style={{
      width: '270px',
      flexShrink: 0,
      borderLeft: '1px solid #1a1a2e',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
    }}>
      {/* Tab header for top panel */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid #111',
        flexShrink: 0,
        background: '#080812',
      }}>
        <button style={tabStyle(topTab === 'inspector')} onClick={() => setTopTab('inspector')}>
          INSPECTOR
        </button>
        <button style={tabStyle(topTab === 'artifacts')} onClick={() => setTopTab('artifacts')}>
          ARTEFACTOS {artifactCount > 0 && (
            <span style={{
              background: '#6B5BFF33',
              color: '#6B5BFF',
              borderRadius: '8px',
              padding: '1px 5px',
              fontSize: '9px',
              marginLeft: '4px',
            }}>
              {artifactCount}
            </span>
          )}
        </button>
      </div>

      {/* Top panel content */}
      <div style={{
        flex: '0 0 auto',
        maxHeight: '55%',
        overflow: 'hidden',
        borderBottom: '1px solid #1a1a2e',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {topTab === 'inspector' ? <AgentInspector /> : <ArtifactsPanel />}
        </div>
      </div>

      {/* Activity log */}
      <div style={{
        flex: 1,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}>
        <div style={{
          color: '#333',
          fontSize: '9px',
          letterSpacing: '1px',
          padding: '8px 12px 4px',
          borderBottom: '1px solid #111',
          flexShrink: 0,
        }}>
          ACTIVIDAD DEL EQUIPO
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          <ActivityLog />
        </div>
      </div>
    </div>
  );
}

type CenterView = 'office' | 'preview';

function CenterPanel() {
  const [view, setView] = React.useState<CenterView>('office');
  const hasHtml = useProjectStore(s => s.artifacts.some(a => a.type === 'HTML'));

  // Auto-switch to preview when first HTML artifact arrives
  React.useEffect(() => {
    if (hasHtml) setView('preview');
  }, [hasHtml]);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    background: active ? '#12121e' : 'transparent',
    border: 'none',
    borderBottom: active ? '2px solid #6B5BFF' : '2px solid transparent',
    color: active ? '#ddd' : '#555',
    fontSize: '10px',
    letterSpacing: '1px',
    padding: '6px 14px',
    cursor: 'pointer',
    transition: 'all 0.15s',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
  });

  return (
    <div style={{
      flex: 1,
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      background: '#080812',
    }}>
      {/* Tab bar */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid #1a1a2e',
        flexShrink: 0,
        background: '#080812',
      }}>
        <button style={tabStyle(view === 'office')} onClick={() => setView('office')}>
          <span style={{ fontSize: '12px' }}>🏢</span> OFICINA
        </button>
        <button style={tabStyle(view === 'preview')} onClick={() => setView('preview')}>
          <span style={{ fontSize: '12px' }}>🌐</span> PREVIEW
          {hasHtml && (
            <span style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: '#00cc66',
              display: 'inline-block',
            }} />
          )}
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative', display: 'flex', flexDirection: 'column' }}>
        {view === 'office' ? (
          <div style={{ flex: 1, position: 'relative' }}>
            <IsometricCanvas />
            <div style={{
              position: 'absolute',
              bottom: '12px',
              left: '50%',
              transform: 'translateX(-50%)',
              color: '#222',
              fontSize: '10px',
              pointerEvents: 'none',
            }}>
              Haz clic en un agente para inspeccionar
            </div>
          </div>
        ) : (
          <>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <LivePreview />
            </div>
            <GitHubActionsBar />
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  useSocket();

  // Handle GitHub OAuth callback & token persistence
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    // OAuth callback: GitHub redirected back with token
    const oauthToken = params.get('github_token');
    if (oauthToken) {
      localStorage.setItem('github_token', oauthToken);
      useGitHubStore.setState({ token: oauthToken });
      useGitHubStore.getState().setLoading(true);

      // Clean the URL (remove token from address bar)
      window.history.replaceState({}, '', window.location.pathname);

      // Wait for socket to connect, then authenticate
      const connectWithToken = () => {
        socket.emit('github:connect', { token: oauthToken });
      };
      if (socket.connected) {
        connectWithToken();
      } else {
        socket.once('connect', connectWithToken);
      }
      return;
    }

    // OAuth error
    const oauthError = params.get('github_error');
    if (oauthError) {
      useGitHubStore.getState().setError(decodeURIComponent(oauthError));
      window.history.replaceState({}, '', window.location.pathname);
      return;
    }

    // Auto-reconnect: restore saved token on page load
    const savedToken = localStorage.getItem('github_token');
    if (savedToken) {
      useGitHubStore.setState({ token: savedToken });
      useGitHubStore.getState().setLoading(true);

      const connectSaved = () => {
        socket.emit('github:connect', { token: savedToken });
      };
      if (socket.connected) {
        connectSaved();
      } else {
        socket.once('connect', connectSaved);
      }
    }
  }, []);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      height: '100vh',
      background: '#080812',
      color: '#fff',
      fontFamily: '"Courier New", monospace',
      overflow: 'hidden',
    }}>
      {/* Top bar */}
      <div style={{
        padding: '10px 16px',
        background: '#080812',
        borderBottom: '1px solid #1a1a2e',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <span style={{ fontSize: '20px' }}>🏢</span>
        <div>
          <h1 style={{
            margin: 0,
            fontSize: '15px',
            color: '#6B5BFF',
            fontWeight: 'bold',
            letterSpacing: '2px',
          }}>
            AI DEV TEAM SIMULATOR
          </h1>
          <div style={{ color: '#333', fontSize: '9px', letterSpacing: '1px' }}>
            POWERED BY CLAUDE · ESTILO HABBO/SIMS
          </div>
        </div>
      </div>

      <StatusBar />

      {/* Main content */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Left sidebar */}
        <div style={{
          width: '260px',
          flexShrink: 0,
          borderRight: '1px solid #1a1a2e',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}>
          <div style={{ borderBottom: '1px solid #1a1a2e' }}>
            <TaskSubmitter />
          </div>

          {/* GitHub Panel */}
          <div style={{
            borderBottom: '1px solid #1a1a2e',
            flex: '0 0 auto',
            maxHeight: '45%',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}>
            <div style={{
              color: '#333',
              fontSize: '9px',
              letterSpacing: '1px',
              padding: '8px 12px 4px',
              borderBottom: '1px solid #111',
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}>
              <span style={{ fontSize: '10px' }}>🐙</span>
              GITHUB
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <GitHubPanel />
            </div>
          </div>

          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{
              color: '#333',
              fontSize: '9px',
              letterSpacing: '1px',
              padding: '8px 12px 4px',
              borderBottom: '1px solid #111',
            }}>
              SPRINT BACKLOG
            </div>
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <BacklogPanel />
            </div>
          </div>
        </div>

        {/* Center area */}
        <CenterPanel />

        {/* Right sidebar */}
        <RightSidebar />
      </div>
    </div>
  );
}
