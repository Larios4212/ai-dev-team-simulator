import React, { useRef, useEffect } from 'react';
import { useAgentStore } from '../../store/agentStore';
import { useProjectStore } from '../../store/projectStore';
import { AgentType, AgentSnapshot } from '../../types/index';
import { AGENT_COLORS } from './OfficeLayout';

// Positions of each agent bubble as [left%, top%] over the escenario image.
// Calibrated to float above each labeled workstation in the new isometric office.
const AGENT_POSITIONS: Record<AgentType, [number, number]> = {
  DEVOPS:   [16, 32],   // DEV OPS station (top-left)
  QA:       [40, 18],   // QA station (top-center)
  PM:       [62, 22],   // PM station (center-right)
  DEV:      [83, 38],   // DEV station (right)
  DESIGNER: [50, 56],   // DESIGNER station (center-bottom table)
};

const AGENT_ROLES: Record<AgentType, string> = {
  PM:       'Project Manager',
  DEV:      'Developer',
  QA:       'QA Engineer',
  DEVOPS:   'DevOps Engineer',
  DESIGNER: 'UI/UX Designer',
};

const AGENT_EMOJIS: Record<AgentType, string> = {
  PM:       '📋',
  DEV:      '💻',
  QA:       '🔍',
  DEVOPS:   '🚀',
  DESIGNER: '🎨',
};

const STATE_LABELS: Record<string, string> = {
  IDLE:          'En reposo',
  ASSIGNED:      'Asignado',
  THINKING:      'Pensando...',
  WORKING:       'Trabajando',
  STUCK:         'Bloqueado',
  COMMUNICATING: 'Comunicando',
  REVIEWING:     'Revisando',
  COMPLETED:     '¡Completado!',
};

const STATE_COLORS: Record<string, string> = {
  IDLE:          '#444',
  ASSIGNED:      '#888',
  THINKING:      '#aa44ff',
  WORKING:       '#00C9A7',
  STUCK:         '#ff4444',
  COMMUNICATING: '#ffaa00',
  REVIEWING:     '#4488ff',
  COMPLETED:     '#00cc66',
};

interface AgentBubbleProps {
  agent: AgentSnapshot;
  thinkingText: string;
  isSelected: boolean;
  onClick: () => void;
}

const AgentBubble: React.FC<AgentBubbleProps> = ({ agent, thinkingText, isSelected, onClick }) => {
  const color = AGENT_COLORS[agent.type] ?? '#888';
  const stateColor = STATE_COLORS[agent.state] ?? '#444';
  const [left, top] = AGENT_POSITIONS[agent.type];

  const isActive   = ['THINKING', 'WORKING', 'COMMUNICATING'].includes(agent.state);
  const isThinking = agent.state === 'THINKING';

  // Show last ~120 chars of thinking text in the bubble
  const preview = thinkingText.length > 120
    ? '...' + thinkingText.slice(-120)
    : thinkingText;

  return (
    <div
      onClick={onClick}
      style={{
        position: 'absolute',
        left: `${left}%`,
        top:  `${top}%`,
        transform: 'translateX(-50%)',
        width: '180px',
        cursor: 'pointer',
        zIndex: isSelected ? 20 : (isActive ? 10 : 5),
        transition: 'transform 0.2s, z-index 0s',
        filter: isSelected
          ? `drop-shadow(0 0 12px ${color})`
          : isActive
            ? `drop-shadow(0 0 8px ${color}88)`
            : 'none',
      }}
    >
      {/* Connector line from bubble to desk */}
      <div style={{
        position: 'absolute',
        bottom: '-28px',
        left: '50%',
        width: '2px',
        height: '30px',
        background: `linear-gradient(to bottom, ${color}88, transparent)`,
        transform: 'translateX(-50%)',
        pointerEvents: 'none',
      }} />

      {/* Dot at desk */}
      <div style={{
        position: 'absolute',
        bottom: '-36px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '8px',
        height: '8px',
        borderRadius: '50%',
        background: color,
        boxShadow: `0 0 8px ${color}`,
        pointerEvents: 'none',
        animation: isActive ? 'pulse-dot 1.5s ease-in-out infinite' : 'none',
      }} />

      {/* Main card */}
      <div style={{
        background: 'rgba(6, 6, 18, 0.88)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        border: `1px solid ${color}${isSelected ? 'ff' : isActive ? 'aa' : '44'}`,
        borderTop: `2px solid ${color}`,
        borderRadius: '10px',
        padding: '10px 11px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        transition: 'border-color 0.3s',
        position: 'relative',
        overflow: 'hidden',
      }}>

        {/* Active shimmer line */}
        {isActive && (
          <div style={{
            position: 'absolute',
            top: 0, left: '-100%',
            width: '60%',
            height: '1px',
            background: `linear-gradient(to right, transparent, ${color}, transparent)`,
            animation: 'shimmer 2s linear infinite',
          }} />
        )}

        {/* Header row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ fontSize: '16px', flexShrink: 0 }}>
            {AGENT_EMOJIS[agent.type]}
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              color: color,
              fontSize: '11px',
              fontWeight: 'bold',
              letterSpacing: '0.5px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {agent.name}
            </div>
            <div style={{ color: '#555', fontSize: '9px', letterSpacing: '0.5px' }}>
              {AGENT_ROLES[agent.type]}
            </div>
          </div>
          {/* State dot */}
          <div style={{
            width: '7px', height: '7px',
            borderRadius: '50%',
            background: stateColor,
            boxShadow: isActive ? `0 0 6px ${stateColor}` : 'none',
            flexShrink: 0,
            animation: isActive ? 'pulse-dot 1.5s ease-in-out infinite' : 'none',
          }} />
        </div>

        {/* State label */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
          borderTop: '1px solid #ffffff0a',
          paddingTop: '5px',
        }}>
          {isThinking && (
            <span style={{
              display: 'inline-flex',
              gap: '2px',
              alignItems: 'center',
            }}>
              {[0, 1, 2].map(i => (
                <span key={i} style={{
                  width: '4px', height: '4px',
                  borderRadius: '50%',
                  background: color,
                  animation: `thinking-dot 1.2s ${i * 0.2}s ease-in-out infinite`,
                  display: 'inline-block',
                }} />
              ))}
            </span>
          )}
          <span style={{
            color: stateColor,
            fontSize: '10px',
            fontWeight: isActive ? 'bold' : 'normal',
          }}>
            {STATE_LABELS[agent.state] ?? agent.state}
          </span>
        </div>

        {/* Current task */}
        {agent.currentTask && (
          <div style={{
            background: `${color}12`,
            border: `1px solid ${color}22`,
            borderRadius: '5px',
            padding: '4px 7px',
            fontSize: '10px',
            color: '#aaa',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {agent.currentTask.title}
          </div>
        )}

        {/* Streaming text preview */}
        {isActive && preview && (
          <div style={{
            background: '#00000066',
            borderRadius: '4px',
            padding: '5px 7px',
            fontSize: '9px',
            color: '#00e676cc',
            fontFamily: 'monospace',
            lineHeight: 1.4,
            maxHeight: '54px',
            overflow: 'hidden',
            position: 'relative',
          }}>
            {preview}
            {isThinking && (
              <span style={{
                color: '#00e676',
                animation: 'blink 1s step-end infinite',
              }}>▊</span>
            )}
            {/* Fade-out at bottom */}
            <div style={{
              position: 'absolute',
              bottom: 0, left: 0, right: 0,
              height: '20px',
              background: 'linear-gradient(transparent, #00000066)',
              pointerEvents: 'none',
            }} />
          </div>
        )}
      </div>
    </div>
  );
};

export const IsometricCanvas: React.FC = () => {
  const agents        = useAgentStore(s => s.agents);
  const thinkingBufs  = useAgentStore(s => s.thinkingBuffers);
  const selectedId    = useAgentStore(s => s.selectedAgentId);
  const selectAgent   = useAgentStore(s => s.selectAgent);

  const agentList = Array.from(agents.values());

  return (
    <div style={{
      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
    }}>
      {/* ── Escenario background ─────────────────────────────── */}
      <div style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: 'url(/assets/agents/escenario.png)',
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        filter: 'brightness(0.85)',
      }} />

      {/* Subtle vignette overlay */}
      <div style={{
        position: 'absolute',
        inset: 0,
        background: 'radial-gradient(ellipse at center, transparent 40%, rgba(4,4,16,0.6) 100%)',
        pointerEvents: 'none',
      }} />

      {/* ── Agent bubbles ─────────────────────────────────────── */}
      {agentList.map(agent => (
        <AgentBubble
          key={agent.id}
          agent={agent}
          thinkingText={thinkingBufs[agent.id] ?? ''}
          isSelected={agent.id === selectedId}
          onClick={() => selectAgent(agent.id === selectedId ? null : agent.id)}
        />
      ))}

      {/* Hint when no agents loaded */}
      {agentList.length === 0 && (
        <div style={{
          position: 'absolute',
          bottom: '16px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: '#33aaff88',
          fontSize: '11px',
          fontFamily: 'monospace',
          pointerEvents: 'none',
        }}>
          Conectando con el equipo...
        </div>
      )}

      {/* Hint text */}
      <div style={{
        position: 'absolute',
        bottom: '10px',
        right: '14px',
        color: '#ffffff18',
        fontSize: '9px',
        fontFamily: 'monospace',
        pointerEvents: 'none',
      }}>
        clic en burbuja para inspeccionar
      </div>

      {/* ── CSS Keyframes via style tag ──────────────────────── */}
      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1;   transform: scale(1);   }
          50%       { opacity: 0.5; transform: scale(1.4); }
        }
        @keyframes shimmer {
          0%   { left: -100%; }
          100% { left:  200%; }
        }
        @keyframes thinking-dot {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40%            { transform: scale(1.2); opacity: 1;   }
        }
      `}</style>
    </div>
  );
};
