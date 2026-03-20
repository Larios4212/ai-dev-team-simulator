import React, { useEffect, useRef } from 'react';
import { useProjectStore } from '../../store/projectStore';
import { AGENT_COLORS, AGENT_EMOJIS } from '../office/OfficeLayout';

export const ActivityLog: React.FC = () => {
  const messages = useProjectStore(s => s.messages);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div style={{
      height: '100%',
      overflowY: 'auto',
      padding: '8px',
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
    }}>
      {messages.length === 0 && (
        <p style={{ color: '#444', fontSize: '11px', textAlign: 'center', marginTop: '16px' }}>
          Esperando actividad...
        </p>
      )}
      {messages.map((msg) => {
        const fromColor = AGENT_COLORS[msg.from as string] ?? '#666';
        const fromEmoji = AGENT_EMOJIS[msg.from as string] ?? '💬';
        return (
          <div key={msg.id} style={{
            background: '#12121e',
            border: `1px solid ${fromColor}33`,
            borderLeft: `3px solid ${fromColor}`,
            borderRadius: '5px',
            padding: '7px 8px',
            fontSize: '11px',
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
              marginBottom: '3px',
            }}>
              <span style={{ fontSize: '14px' }}>{fromEmoji}</span>
              <span style={{ color: fromColor, fontWeight: 'bold', fontSize: '11px' }}>{msg.from}</span>
              <span style={{ color: '#333' }}>→</span>
              <span style={{ color: '#888', fontSize: '10px' }}>{msg.to}</span>
            </div>
            <p style={{ color: '#bbb', margin: 0, lineHeight: 1.4, fontSize: '11px' }}>
              {msg.content}
            </p>
          </div>
        );
      })}
      <div ref={endRef} />
    </div>
  );
};
