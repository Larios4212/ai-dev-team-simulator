import React from 'react';
import { useProjectStore } from '../../store/projectStore';
import { AGENT_COLORS } from '../office/OfficeLayout';

const STATUS_COLORS: Record<string, string> = {
  BACKLOG:     '#444',
  IN_PROGRESS: '#ffaa00',
  REVIEW:      '#aa44ff',
  DONE:        '#00cc66',
  BLOCKED:     '#ff4444',
};

const STATUS_LABELS: Record<string, string> = {
  BACKLOG:     'Backlog',
  IN_PROGRESS: 'En progreso',
  REVIEW:      'En revision',
  DONE:        'Completado',
  BLOCKED:     'Bloqueado',
};

export const BacklogPanel: React.FC = () => {
  const sprint = useProjectStore(s => s.sprint);
  const tasks  = useProjectStore(s => s.tasks);

  const doneTasks  = tasks.filter(t => t.status === 'DONE').length;
  const totalTasks = tasks.length;
  const progress   = totalTasks > 0 ? doneTasks / totalTasks : 0;

  return (
    <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {sprint && (
        <div style={{
          background: '#0a0a1e',
          border: '1px solid #6B5BFF33',
          borderRadius: '7px',
          padding: '8px',
        }}>
          <div style={{ color: '#6B5BFF', fontSize: '9px', letterSpacing: '1px', marginBottom: '5px' }}>
            SPRINT GOAL
          </div>
          <p style={{ color: '#ccc', fontSize: '11px', margin: 0, lineHeight: 1.4 }}>
            {sprint.goal}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '8px' }}>
            <div style={{
              flex: 1,
              height: '4px',
              background: '#1a1a2e',
              borderRadius: '2px',
              overflow: 'hidden',
            }}>
              <div style={{
                height: '100%',
                background: '#6B5BFF',
                width: `${progress * 100}%`,
                borderRadius: '2px',
                transition: 'width 0.5s ease',
              }} />
            </div>
            <span style={{ color: '#888', fontSize: '9px', flexShrink: 0 }}>
              {doneTasks}/{totalTasks}
            </span>
          </div>
        </div>
      )}

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '3px',
        maxHeight: '280px',
        overflowY: 'auto',
      }}>
        {tasks.length === 0 && (
          <p style={{ color: '#333', fontSize: '11px', textAlign: 'center', padding: '12px 0' }}>
            Sin tareas aun
          </p>
        )}
        {tasks.map(task => {
          const agentColor  = AGENT_COLORS[task.assignedTo] ?? '#555';
          const statusColor = STATUS_COLORS[task.status] ?? '#444';
          const isDone      = task.status === 'DONE';

          return (
            <div key={task.id} style={{
              background: '#0a0a16',
              border: `1px solid ${agentColor}22`,
              borderLeft: `3px solid ${statusColor}`,
              borderRadius: '4px',
              padding: '5px 8px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '7px',
              opacity: isDone ? 0.6 : 1,
              transition: 'opacity 0.3s',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: '11px',
                  color: isDone ? '#666' : '#ccc',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  textDecoration: isDone ? 'line-through' : 'none',
                }}>
                  {task.title}
                </div>
                <div style={{
                  display: 'flex',
                  gap: '6px',
                  marginTop: '2px',
                  alignItems: 'center',
                }}>
                  <span style={{ fontSize: '9px', color: agentColor }}>{task.assignedTo}</span>
                  <span style={{ color: '#222' }}>·</span>
                  <span style={{ fontSize: '9px', color: statusColor }}>
                    {STATUS_LABELS[task.status] ?? task.status}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
