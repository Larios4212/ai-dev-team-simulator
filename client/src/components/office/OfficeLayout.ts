export const OFFICE_TILES = {
  floor: Array.from({ length: 10 }, (_, x) =>
    Array.from({ length: 8 }, (_, y) => ({ gridX: x, gridY: y }))
  ).flat(),

  desks: [
    { gridX: 1, gridY: 1, label: 'PM',       color: '#6B5BFF' },
    { gridX: 4, gridY: 1, label: 'DEV',      color: '#00C9A7' },
    { gridX: 7, gridY: 1, label: 'QA',       color: '#FF6B6B' },
    { gridX: 1, gridY: 5, label: 'DEVOPS',   color: '#FFB347' },
    { gridX: 7, gridY: 5, label: 'DESIGNER', color: '#FF69B4' },
  ],

  props: [
    { gridX: 4, gridY: 4, type: 'whiteboard' },
    { gridX: 8, gridY: 7, type: 'coffee' },
  ],
};

export const AGENT_COLORS: Record<string, string> = {
  PM:       '#6B5BFF',
  DEV:      '#00C9A7',
  QA:       '#FF6B6B',
  DEVOPS:   '#FFB347',
  DESIGNER: '#FF69B4',
};

export const AGENT_EMOJIS: Record<string, string> = {
  PM:       '📋',
  DEV:      '💻',
  QA:       '🔍',
  DEVOPS:   '🚀',
  DESIGNER: '🎨',
};

export const STATE_ANIMATIONS: Record<string, { label: string; fps: number }> = {
  IDLE:          { label: 'En reposo',    fps: 2 },
  ASSIGNED:      { label: 'Asignado',     fps: 2 },
  THINKING:      { label: 'Pensando...', fps: 4 },
  WORKING:       { label: 'Trabajando',   fps: 8 },
  STUCK:         { label: 'Bloqueado',    fps: 1 },
  COMMUNICATING: { label: 'Comunicando', fps: 4 },
  REVIEWING:     { label: 'Revisando',    fps: 4 },
  COMPLETED:     { label: 'Completado!', fps: 2 },
};
