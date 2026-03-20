import React, { useState } from 'react';
import { useProjectStore } from '../../store/projectStore';
import { AGENT_COLORS, AGENT_EMOJIS } from '../office/OfficeLayout';
import type { AgentType } from '../../types/index';

const TYPE_ICONS: Record<string, string> = {
  HTML: '🌐',
  CSS: '🎨',
  JS: '⚡',
  CODE: '💻',
  DESIGN: '🎨',
  TEST_REPORT: '🧪',
  CONFIG: '⚙️',
  DOCUMENT: '📄',
};

const TYPE_LABELS: Record<string, string> = {
  HTML: 'Página Web',
  CSS: 'Estilos CSS',
  JS: 'JavaScript',
  CODE: 'Código',
  DESIGN: 'Diseño',
  TEST_REPORT: 'Plan de Pruebas',
  CONFIG: 'Configuración',
  DOCUMENT: 'Documento',
};

export const ArtifactsPanel: React.FC = () => {
  const artifacts = useProjectStore(s => s.artifacts);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  if (artifacts.length === 0) {
    return (
      <div style={{ padding: '16px', textAlign: 'center' }}>
        <div style={{ fontSize: '28px', marginBottom: '8px', opacity: 0.3 }}>📦</div>
        <p style={{ color: '#444', fontSize: '11px' }}>
          Los agentes aún no han generado artefactos
        </p>
      </div>
    );
  }

  const selected = selectedIdx !== null ? artifacts[selectedIdx] : null;

  const handleCopy = async () => {
    if (!selected) return;
    await navigator.clipboard.writeText(selected.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Artifact list */}
      {selected === null && (
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px' }}>
          {artifacts.map((art, idx) => {
            const agentColor = AGENT_COLORS[art.agentType] ?? '#888';
            const agentEmoji = AGENT_EMOJIS[art.agentType] ?? '👤';
            const typeIcon = TYPE_ICONS[art.type] ?? '📄';

            return (
              <div
                key={idx}
                onClick={() => setSelectedIdx(idx)}
                style={{
                  background: '#0d1420',
                  border: `1px solid ${agentColor}33`,
                  borderLeft: `3px solid ${agentColor}`,
                  borderRadius: '5px',
                  padding: '8px 10px',
                  marginBottom: '4px',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = `${agentColor}11`;
                  (e.currentTarget as HTMLDivElement).style.borderColor = `${agentColor}66`;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = '#0d1420';
                  (e.currentTarget as HTMLDivElement).style.borderColor = `${agentColor}33`;
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <span style={{ fontSize: '12px' }}>{typeIcon}</span>
                  <span style={{ color: '#ddd', fontSize: '11px', fontWeight: 'bold', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {art.name}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ fontSize: '10px' }}>{agentEmoji}</span>
                  <span style={{ color: agentColor, fontSize: '9px' }}>{art.agentType}</span>
                  <span style={{ color: '#333', fontSize: '9px' }}>·</span>
                  <span style={{ color: '#555', fontSize: '9px' }}>{TYPE_LABELS[art.type] ?? art.type}</span>
                  <span style={{ color: '#333', fontSize: '9px' }}>·</span>
                  <span style={{ color: '#555', fontSize: '9px' }}>{art.taskTitle}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Artifact detail view */}
      {selected !== null && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Header bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 10px',
            background: '#0a0a16',
            borderBottom: '1px solid #1a1a2e',
            flexShrink: 0,
          }}>
            <button
              onClick={() => setSelectedIdx(null)}
              style={{
                background: 'none',
                border: '1px solid #333',
                borderRadius: '3px',
                color: '#888',
                cursor: 'pointer',
                padding: '2px 6px',
                fontSize: '10px',
              }}
            >
              ← Volver
            </button>
            <span style={{ fontSize: '12px' }}>{TYPE_ICONS[selected.type] ?? '📄'}</span>
            <span style={{
              color: '#ddd',
              fontSize: '11px',
              fontWeight: 'bold',
              flex: 1,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}>
              {selected.name}
            </span>
            <button
              onClick={handleCopy}
              style={{
                background: copied ? '#1a3a1a' : '#1a1a2e',
                border: `1px solid ${copied ? '#2a5a2a' : '#333'}`,
                borderRadius: '3px',
                color: copied ? '#66cc44' : '#888',
                cursor: 'pointer',
                padding: '2px 8px',
                fontSize: '10px',
                transition: 'all 0.2s',
              }}
            >
              {copied ? '✓ Copiado' : '📋 Copiar'}
            </button>
          </div>

          {/* Info bar */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '4px 10px',
            background: '#080814',
            borderBottom: '1px solid #111',
            flexShrink: 0,
          }}>
            <span style={{ fontSize: '10px' }}>{AGENT_EMOJIS[selected.agentType] ?? '👤'}</span>
            <span style={{ color: AGENT_COLORS[selected.agentType] ?? '#888', fontSize: '10px' }}>
              {selected.agentType}
            </span>
            <span style={{ color: '#333' }}>·</span>
            <span style={{ color: '#555', fontSize: '10px' }}>{selected.taskTitle}</span>
          </div>

          {/* Code content */}
          <div style={{
            flex: 1,
            overflowY: 'auto',
            padding: '10px',
            background: '#0a0a14',
          }}>
            <pre style={{
              margin: 0,
              color: '#c8d6e5',
              fontSize: '11px',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: '"Cascadia Code", "Fira Code", "Courier New", monospace',
            }}>
              {selected.content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
