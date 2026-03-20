import React, { useMemo } from 'react';
import { useProjectStore, StoredArtifact } from '../../store/projectStore';

/**
 * LivePreview renders the HTML artifact from DEV agent inside a sandboxed iframe.
 * If a CSS artifact from DESIGNER exists, it injects the CSS into the HTML.
 */
export const LivePreview: React.FC = () => {
  const artifacts = useProjectStore(s => s.artifacts);

  const previewHtml = useMemo(() => {
    // Find the latest HTML artifact (from DEV)
    const htmlArtifact = [...artifacts].reverse().find(a => a.type === 'HTML');
    if (!htmlArtifact) return null;

    // Find the latest CSS artifact (from DESIGNER)
    const cssArtifact = [...artifacts].reverse().find(a => a.type === 'CSS');

    // Find the latest JS artifact (from DEV)
    const jsArtifact = [...artifacts].reverse().find(a => a.type === 'JS');

    let html = htmlArtifact.content;

    // Ensure the HTML has basic structure
    if (!html.includes('<html')) {
      html = `<!DOCTYPE html>\n<html lang="es">\n<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Preview</title></head>\n<body>\n${html}\n</body>\n</html>`;
    }
    if (!html.includes('<head')) {
      html = html.replace('<html', '<html').replace(/<html[^>]*>/, '$&\n<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Preview</title></head>');
    }

    // Inject CSS from designer if available
    if (cssArtifact && cssArtifact.content.trim()) {
      const cssContent = cssArtifact.content.trim();
      if (html.includes('</head>')) {
        html = html.replace('</head>', `<style>\n/* === Designer CSS === */\n${cssContent}\n</style>\n</head>`);
      } else if (html.includes('<body')) {
        html = html.replace('<body', `<style>\n${cssContent}\n</style>\n<body`);
      } else {
        // Prepend CSS as style tag at the start
        html = `<style>\n${cssContent}\n</style>\n${html}`;
      }
    }

    // Inject external JS if the HTML doesn't already have inline scripts and we have a separate JS file
    if (jsArtifact && jsArtifact.content.trim() && !html.includes('<script>') && !html.includes('<script ')) {
      const jsContent = jsArtifact.content.trim();
      if (html.includes('</body>')) {
        html = html.replace('</body>', `<script>\n${jsContent}\n</script>\n</body>`);
      } else if (html.includes('</html>')) {
        html = html.replace('</html>', `<script>\n${jsContent}\n</script>\n</html>`);
      } else {
        html += `\n<script>\n${jsContent}\n</script>`;
      }
    }

    return html;
  }, [artifacts]);

  if (!previewHtml) {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#333',
        gap: '12px',
      }}>
        <div style={{ fontSize: '48px', opacity: 0.3 }}>🖥️</div>
        <p style={{ fontSize: '13px', textAlign: 'center', maxWidth: '300px', lineHeight: 1.5 }}>
          Envía un proyecto y los agentes crearán una página web funcional que podrás ver aquí en vivo.
        </p>
        <p style={{ fontSize: '10px', color: '#555' }}>
          El DEV genera el HTML y el DESIGNER los estilos CSS
        </p>
      </div>
    );
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Preview bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '4px 12px',
        background: '#0a0a16',
        borderBottom: '1px solid #1a1a2e',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: '10px' }}>🌐</span>
        <span style={{ color: '#666', fontSize: '10px', flex: 1 }}>
          Live Preview — generado por el equipo AI
        </span>
        <button
          onClick={() => {
            const win = window.open('', '_blank');
            if (win) {
              win.document.write(previewHtml);
              win.document.close();
            }
          }}
          style={{
            background: '#1a1a2e',
            border: '1px solid #333',
            borderRadius: '3px',
            color: '#888',
            cursor: 'pointer',
            padding: '2px 8px',
            fontSize: '10px',
          }}
        >
          ↗ Abrir en nueva pestaña
        </button>
      </div>

      {/* iframe */}
      <iframe
        srcDoc={previewHtml}
        sandbox="allow-scripts allow-modals"
        style={{
          flex: 1,
          width: '100%',
          border: 'none',
          background: '#fff',
          borderRadius: '0 0 4px 4px',
        }}
        title="Live Preview"
      />
    </div>
  );
};
