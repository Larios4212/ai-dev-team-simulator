import React, { useState } from 'react';
import { socket } from '../../socket';
import { useProjectStore } from '../../store/projectStore';

const EXAMPLES = [
  'Crear una app de lista de tareas con autenticacion y sincronizacion',
  'Sistema de e-commerce con carrito de compras y pagos',
  'API REST para gestion de usuarios con JWT y roles',
  'Dashboard de analytics con graficas en tiempo real',
];

export const TaskSubmitter: React.FC = () => {
  const [input, setInput]       = useState('');
  const [isLoading, setLoading] = useState(false);
  const isRunning = useProjectStore(s => s.isRunning);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const desc = input.trim();
    if (!desc || isLoading) return;

    setLoading(true);
    socket.emit('project:submit', { description: desc, name: desc.slice(0, 40) });
    setInput('');
    setTimeout(() => setLoading(false), 2500);
  };

  return (
    <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div style={{ color: '#6B5BFF', fontSize: '12px', fontWeight: 'bold', letterSpacing: '1px' }}>
        NUEVO PROYECTO
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Describe tu proyecto al equipo..."
          disabled={isLoading}
          rows={3}
          style={{
            background: '#0a0a14',
            border: '1px solid #2a2a3a',
            borderRadius: '6px',
            color: '#e0e0ff',
            fontSize: '12px',
            padding: '8px',
            resize: 'none',
            fontFamily: 'monospace',
            outline: 'none',
            transition: 'border-color 0.2s',
          }}
          onFocus={e => e.target.style.borderColor = '#6B5BFF'}
          onBlur={e  => e.target.style.borderColor = '#2a2a3a'}
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          style={{
            background: input.trim() && !isLoading ? '#6B5BFF' : '#1a1a2e',
            border: '1px solid',
            borderColor: input.trim() && !isLoading ? '#6B5BFF' : '#333',
            borderRadius: '6px',
            color: input.trim() && !isLoading ? '#fff' : '#555',
            fontSize: '12px',
            fontWeight: 'bold',
            padding: '8px',
            cursor: input.trim() && !isLoading ? 'pointer' : 'not-allowed',
            transition: 'all 0.2s',
            fontFamily: 'monospace',
          }}
        >
          {isLoading ? '⏳ Enviando al equipo...' : '🚀 Iniciar Sprint'}
        </button>
      </form>

      <div>
        <div style={{ color: '#333', fontSize: '9px', letterSpacing: '1px', marginBottom: '6px' }}>
          EJEMPLOS RAPIDOS
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          {EXAMPLES.map(ex => (
            <button
              key={ex}
              onClick={() => setInput(ex)}
              style={{
                background: 'transparent',
                border: '1px solid #1a1a2e',
                borderRadius: '4px',
                color: '#555',
                fontSize: '10px',
                padding: '4px 7px',
                textAlign: 'left',
                cursor: 'pointer',
                fontFamily: 'monospace',
                lineHeight: 1.3,
                transition: 'all 0.15s',
              }}
              onMouseOver={e => {
                (e.target as HTMLButtonElement).style.borderColor = '#6B5BFF44';
                (e.target as HTMLButtonElement).style.color = '#888';
              }}
              onMouseOut={e => {
                (e.target as HTMLButtonElement).style.borderColor = '#1a1a2e';
                (e.target as HTMLButtonElement).style.color = '#555';
              }}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>

      {isRunning && (
        <div style={{
          background: '#0d1f0d',
          border: '1px solid #2a4a2a',
          borderRadius: '6px',
          padding: '8px',
          fontSize: '11px',
          color: '#66cc44',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}>
          <span className="blink">●</span>
          <span>Sprint activo — equipo trabajando</span>
        </div>
      )}
    </div>
  );
};
