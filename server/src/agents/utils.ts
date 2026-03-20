/**
 * Parses multi-file output from agents using ===FILE:path=== ... ===ENDFILE=== markers.
 * Handles: truncated output (missing ENDFILE), markdown wrapping, varied whitespace.
 */
export function parseFileMarkers(response: string): Array<{ name: string; content: string }> {
  const files: Array<{ name: string; content: string }> = [];

  // Strip outer markdown code blocks that some models add (```html ... ```)
  let cleaned = response.replace(/^```[\w]*\n?/gm, '').replace(/^```\s*$/gm, '');

  // Find all ===FILE:..=== markers
  const markerRegex = /===FILE:\s*(.+?)\s*===/g;
  const markers: Array<{ name: string; startIdx: number; contentStart: number }> = [];
  let m;
  while ((m = markerRegex.exec(cleaned)) !== null) {
    markers.push({
      name: m[1].trim(),
      startIdx: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  for (let i = 0; i < markers.length; i++) {
    const marker = markers[i];
    const contentAfter = cleaned.slice(marker.contentStart);

    // Find the end: either ===ENDFILE===, or the next ===FILE:=== marker, or end of text
    const endFileIdx = contentAfter.indexOf('===ENDFILE===');
    const nextFileIdx = i + 1 < markers.length
      ? markers[i + 1].startIdx - marker.contentStart
      : -1;

    let content: string;
    if (endFileIdx !== -1) {
      content = contentAfter.slice(0, endFileIdx);
    } else if (nextFileIdx !== -1) {
      content = contentAfter.slice(0, nextFileIdx);
    } else {
      // Truncated: take everything remaining
      content = contentAfter;
    }

    content = content.trim();
    if (marker.name && content) {
      files.push({ name: marker.name, content });
    }
  }

  return files;
}

/**
 * Extracts HTML from a response, handling markdown code blocks and raw HTML.
 * Robust against truncated output.
 */
export function extractHTML(response: string): string {
  let html = response;

  // Try markdown code block first
  const htmlMatch = response.match(/```html\n?([\s\S]*?)(?:\n?```|$)/);
  if (htmlMatch) html = htmlMatch[1];

  // Find DOCTYPE or <html start
  const doctypeIdx = html.indexOf('<!DOCTYPE');
  const htmlTagIdx = html.indexOf('<html');
  const startIdx = doctypeIdx >= 0 ? doctypeIdx : htmlTagIdx >= 0 ? htmlTagIdx : -1;
  if (startIdx > 0) html = html.slice(startIdx);

  // Trim to closing HTML tag if present (don't require it)
  const htmlEndIdx = html.lastIndexOf('</html>');
  if (htmlEndIdx > 0) {
    html = html.slice(0, htmlEndIdx + 7);
  } else {
    // Truncated — close missing tags so browser renders properly
    if (!html.includes('</body>')) html += '\n</body>';
    if (!html.includes('</html>')) html += '\n</html>';
  }

  return html;
}

/**
 * Extracts CSS from a response, handling <style> tags and markdown code blocks.
 */
export function extractCSS(response: string): string {
  // Try all <style> blocks
  const styleMatches = response.match(/<style[^>]*>([\s\S]*?)<\/style>/g);
  if (styleMatches) {
    return styleMatches
      .map(s => {
        const inner = s.match(/<style[^>]*>([\s\S]*?)<\/style>/);
        return inner ? inner[1].trim() : '';
      })
      .filter(Boolean)
      .join('\n\n');
  }

  // Try markdown CSS block
  const cssMatch = response.match(/```css\n?([\s\S]*?)(?:\n?```|$)/);
  if (cssMatch) return cssMatch[1].trim();

  // Take everything as CSS
  return response.trim();
}
