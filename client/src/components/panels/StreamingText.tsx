import React, { useEffect, useRef } from 'react';

interface StreamingTextProps {
  text: string;
  isStreaming: boolean;
}

export const StreamingText: React.FC<StreamingTextProps> = ({ text, isStreaming }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [text]);

  return (
    <div style={{
      background: '#060610',
      border: '1px solid #1a2a1a',
      borderRadius: '6px',
      padding: '10px',
      maxHeight: '220px',
      overflowY: 'auto',
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#00e676',
      lineHeight: 1.6,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
    }}>
      {text || <span style={{ color: '#333' }}>Sin actividad reciente...</span>}
      {isStreaming && (
        <span className="blink" style={{ color: '#00e676', marginLeft: '2px' }}>▊</span>
      )}
      <div ref={endRef} />
    </div>
  );
};
