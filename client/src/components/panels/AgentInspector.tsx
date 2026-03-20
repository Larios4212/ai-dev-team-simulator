import React from 'react';
import { useAgentStore } from '../../store/agentStore';
import { useProjectStore } from '../../store/projectStore';
import { StreamingText } from './StreamingText';
import { AGENT_COLORS, AGENT_EMOJIS, STATE_ANIMATIONS } from '../office/OfficeLayout';

export const AgentInspector: React.FC = () => {
  const selectedAgentId = useAgentStore(s => s.selectedAgentId);
  const agents          = useAgentStore(s => s.agents);
  const thinkingBuffers = useAgentStore(s => s.thinkingBuffers);
  const tasks           = useProjectStore(s => s.tasks);

  if (!selectedAgentId) {
    return (
      <div style={{
        padding: '20px 16px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        color: '#444',
      }}>
        <div style={{ fontSize: '36px', marginBottom: '10px' }}>👆</div>
        <p style={{ fontSize: '11px', textAlign: 'center' }}>
          Haz clic en un agente en la oficina para inspeccionarlo
        </p>
      </div>
    );
  }

  const agent = agents.get(selectedAgentId);
  if (!agent) return null;

  const color     = AGENT_COLORS[agent.type] ?? '#888';
  const emoji     = AGENT_EMOJIS[agent.type] ?? '👤';
  const stateInfo = STATE_ANIMATIONS[agent.state];
  const thinking  = thinkingBuffers[selectedAgentId] ?? '';
  const isStreaming = agent.state === 'THINKING';
  const agentTasks  = tasks.filter(t => t.assignedTo === agent.type);

  const stateColors: Record<string, string> = {
    IDLE:          '#555',
    ASSIGNED:      '#888',
    THINKING:      '#aa44ff',
    WORKING:       '#00C9A7',
    STUCK:         '#ff4444',
    COMMUNICATING: '#ffaa00',
    REVIEWING:     '#4488ff',
    COMPLETED:     '#00cc66',
  };

  return (
    <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '48px',
          height: '48px',
          background: color + '22',
          border: `2px solid ${color}`,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '22px',
          flexShrink: 0,
        }}>
          {emoji}
        </div>
        <div>
          <div style={{ color: '#fff', fontWeight: 'bold', fontSize: '14px' }}>{agent.name}</div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            marginTop: '2px',
          }}>
            <div style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              background: stateColors[agent.state] ?? '#555',
            }} />
            <span style={{ color: stateColors[agent.state] ?? '#888', fontSize: '11px' }}>
              {stateInfo?.label ?? agent.state}
            </span>
          </div>
        </div>
      </div>

      {/* Current task */}
      {agent.currentTask && (
        <div style={{
          background: '#0d1420',
          border: `1px solid ${color}33`,
          borderRadius: '6px',
          padding: '8px',
        }}>
          <div style={{ color: '#555', fontSize: '9px', letterSpacing: '1px', marginBottom: '4px' }}>
            TAREA ACTUAL
          </div>
          <div style={{ color: '#ddd', fontSize: '12px', lineHeight: 1.3 }}>
            {agent.currentTask.title}
          </div>
        </div>
      )}

      {/* Live thinking output */}
      <div>
        <div style={{
          color: isStreaming ? '#aa44ff' : '#444',
          fontSize: '9px',
          letterSpacing: '1px',
          marginBottom: '5px',
          display: 'flex',
          alignItems: 'center',
          gap: '5px',
        }}>
          {isStreaming && <span className="blink">⚡</span>}
          {isStreaming ? 'PENSANDO EN VIVO' : 'ULTIMA RESPUESTA'}
        </div>
        <StreamingText text={thinking} isStreaming={isStreaming} />
      </div>

      {/* Task list */}
      {agentTasks.length > 0 && (
        <div>
          <div style={{ color: '#555', fontSize: '9px', letterSpacing: '1px', marginBottom: '6px' }}>
            TAREAS ({agentTasks.length})
          </div>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
            maxHeight: '120px',
            overflowY: 'auto',
          }}>
            {agentTasks.slice(0, 6).map(t => {
              const isDone = t.status === 'DONE';
              return (
                <div key={t.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  background: '#0a0a14',
                  borderRadius: '4px',
                  padding: '4px 8px',
                }}>
                  <span style={{
                    fontSize: '10px',
                    color: isDone ? '#00cc66' : color,
                  }}>
                    {isDone ? '✓' : '○'}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    color: isDone ? '#666' : '#bbb',
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    textDecoration: isDone ? 'line-through' : 'none',
                  }}>
                    {t.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
