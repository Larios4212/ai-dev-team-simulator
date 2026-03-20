import { AgentSnapshot, AgentStateValue, BubbleState } from '../../types/index';
import { AGENT_COLORS, AGENT_EMOJIS } from './OfficeLayout';

const TILE_W = 80;
const TILE_H = 40;

function gridToScreen(gridX: number, gridY: number, offsetX: number, offsetY: number): [number, number] {
  const sx = (gridX - gridY) * (TILE_W / 2) + offsetX;
  const sy = (gridX + gridY) * (TILE_H / 2) + offsetY;
  return [sx, sy];
}

// Each agent image shows the character on a small platform.
// We draw them large enough to look great on the canvas.
const SPRITE_W = 130;
const SPRITE_H = 130;

// Extra vertical offset so the character feet sit "on" the grid tile
const SPRITE_OFFSET_Y = -80;

type AgentSpriteKey = 'PM' | 'DEV' | 'QA' | 'DEVOPS' | 'DESIGNER';

const SPRITE_PATHS: Record<AgentSpriteKey, string> = {
  PM:       '/assets/agents/pm.jpg',
  DEV:      '/assets/agents/dev.jpg',
  QA:       '/assets/agents/qa.jpg',
  DEVOPS:   '/assets/agents/devops.jpg',
  DESIGNER: '/assets/agents/designer.jpg',
};

export class IsometricEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animFrameId: number | null = null;
  private agents: AgentSnapshot[] = [];
  private bubbles: BubbleState[] = [];
  private onAgentClick: ((agent: AgentSnapshot | null) => void) | null = null;

  // Loaded images
  private spriteImages: Map<string, HTMLImageElement> = new Map();
  private bgImage: HTMLImageElement | null = null;
  private imagesReady = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
  }

  private loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload  = () => resolve(img);
      img.onerror = () => resolve(img); // resolve even on error so we don't stall
      img.src = src;
    });
  }

  private async loadAllImages(): Promise<void> {
    const promises: Promise<void>[] = [];

    // Load background
    promises.push(
      this.loadImage('/assets/agents/escenario.jpg').then(img => {
        this.bgImage = img;
      })
    );

    // Load agent sprites
    for (const [type, path] of Object.entries(SPRITE_PATHS)) {
      promises.push(
        this.loadImage(path).then(img => {
          this.spriteImages.set(type, img);
        })
      );
    }

    await Promise.all(promises);
    this.imagesReady = true;
  }

  start(clickHandler: (agent: AgentSnapshot | null) => void): void {
    this.onAgentClick = clickHandler;
    this.canvas.addEventListener('click', this.handleClick);

    // Load images then start loop
    this.loadAllImages().then(() => {
      const loop = (ts: number) => {
        this.render(ts);
        this.animFrameId = requestAnimationFrame(loop);
      };
      this.animFrameId = requestAnimationFrame(loop);
    });
  }

  stop(): void {
    if (this.animFrameId !== null) cancelAnimationFrame(this.animFrameId);
    this.canvas.removeEventListener('click', this.handleClick);
  }

  updateAgents(agents: AgentSnapshot[]): void {
    this.agents = agents;
  }

  updateBubbles(bubbles: BubbleState[]): void {
    this.bubbles = bubbles;
  }

  private get offsetX(): number { return this.canvas.width  / 2; }
  private get offsetY(): number { return 80; }

  private handleClick = (e: MouseEvent): void => {
    const rect   = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width  / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top)  * scaleY;
    this.onAgentClick?.(this.hitTestAgent(cx, cy));
  };

  private hitTestAgent(cx: number, cy: number): AgentSnapshot | null {
    const sorted = [...this.agents].sort(
      (a, b) => (b.position.gridX + b.position.gridY) - (a.position.gridX + a.position.gridY)
    );
    for (const agent of sorted) {
      const [sx, sy] = gridToScreen(agent.position.gridX, agent.position.gridY, this.offsetX, this.offsetY);
      const spriteX = sx - SPRITE_W / 2;
      const spriteY = sy + SPRITE_OFFSET_Y;
      if (cx >= spriteX && cx <= spriteX + SPRITE_W &&
          cy >= spriteY && cy <= spriteY + SPRITE_H) {
        return agent;
      }
    }
    return null;
  }

  // ─── Main render loop ──────────────────────────────────────────────────────

  private render(timestamp: number): void {
    const { width, height } = this.canvas;
    this.ctx.clearRect(0, 0, width, height);

    this.renderBackground(width, height);

    if (!this.imagesReady) {
      this.renderLoadingText(width, height);
      return;
    }

    // Render agents sorted back-to-front
    const sorted = [...this.agents].sort(
      (a, b) => (a.position.gridX + a.position.gridY) - (b.position.gridX + b.position.gridY)
    );
    for (const agent of sorted) {
      this.renderAgent(agent, timestamp);
    }

    // Bubbles always on top
    for (const bubble of this.bubbles) {
      this.renderBubble(bubble);
    }
  }

  // ─── Background ────────────────────────────────────────────────────────────

  private renderBackground(width: number, height: number): void {
    if (this.bgImage && this.bgImage.complete && this.bgImage.naturalWidth > 0) {
      // Draw the office scenario image scaled to fit, centered
      const imgAspect = this.bgImage.naturalWidth / this.bgImage.naturalHeight;
      const canvasAspect = width / height;

      let drawW: number, drawH: number, drawX: number, drawY: number;

      if (imgAspect > canvasAspect) {
        // Image is wider → fit height, crop sides
        drawH = height;
        drawW = height * imgAspect;
        drawX = (width - drawW) / 2;
        drawY = 0;
      } else {
        // Image is taller → fit width, crop top/bottom
        drawW = width;
        drawH = width / imgAspect;
        drawX = 0;
        drawY = (height - drawH) / 2;
      }

      // Slightly dim so agents stand out on top
      this.ctx.globalAlpha = 0.85;
      this.ctx.drawImage(this.bgImage, drawX, drawY, drawW, drawH);
      this.ctx.globalAlpha = 1.0;
    } else {
      // Fallback gradient while image loads
      const grad = this.ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#0a0a1a');
      grad.addColorStop(1, '#1a1a2e');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, width, height);
    }
  }

  private renderLoadingText(width: number, height: number): void {
    this.ctx.font = '14px monospace';
    this.ctx.fillStyle = '#4488ff';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Cargando assets...', width / 2, height / 2);
  }

  // ─── Agent sprite ──────────────────────────────────────────────────────────

  private renderAgent(agent: AgentSnapshot, timestamp: number): void {
    const [sx, sy] = gridToScreen(agent.position.gridX, agent.position.gridY, this.offsetX, this.offsetY);
    const color = AGENT_COLORS[agent.type] ?? '#ffffff';

    const isActive = ['THINKING', 'WORKING', 'COMMUNICATING'].includes(agent.state);
    const isThinking = agent.state === 'THINKING';
    const isWorking  = agent.state === 'WORKING';

    const bobSpeed = isActive ? 300 : 1000;
    const bobAmp   = isActive ? 5 : 2;
    const bobY = Math.sin(timestamp / bobSpeed) * bobAmp;

    const spriteX = sx - SPRITE_W / 2;
    const spriteY = sy + SPRITE_OFFSET_Y + bobY;

    const sprite = this.spriteImages.get(agent.type);

    // ── Glow halo behind sprite when active
    if (isActive) {
      const glowIntensity = (Math.sin(timestamp / 400) + 1) / 2;
      const glowRadius = SPRITE_W * 0.6;
      const glow = this.ctx.createRadialGradient(sx, sy - 20 + bobY, 0, sx, sy - 20 + bobY, glowRadius);
      glow.addColorStop(0, color + Math.round((0.35 + glowIntensity * 0.15) * 255).toString(16).padStart(2, '0'));
      glow.addColorStop(1, color + '00');
      this.ctx.fillStyle = glow;
      this.ctx.fillRect(sx - glowRadius, sy - 20 - glowRadius + bobY, glowRadius * 2, glowRadius * 2);
    }

    // ── Draw sprite image or fallback circle
    if (sprite && sprite.complete && sprite.naturalWidth > 0) {
      // Use 'lighten' blend to make the dark bg of the image blend with our dark bg
      this.ctx.save();

      // Clip to rounded rect so it looks polished
      this.roundedClip(spriteX, spriteY, SPRITE_W, SPRITE_H, 12);
      this.ctx.drawImage(sprite, spriteX, spriteY, SPRITE_W, SPRITE_H);
      this.ctx.restore();

      // Colored border ring
      this.ctx.beginPath();
      this.roundedPath(spriteX - 2, spriteY - 2, SPRITE_W + 4, SPRITE_H + 4, 13);
      this.ctx.strokeStyle = color + (isActive ? 'cc' : '55');
      this.ctx.lineWidth = isActive ? 3 : 1.5;
      this.ctx.stroke();

    } else {
      // Fallback: colored circle with emoji
      this.ctx.beginPath();
      this.ctx.arc(sx, sy - 20 + bobY, 30, 0, Math.PI * 2);
      this.ctx.fillStyle = color + '33';
      this.ctx.fill();
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      this.ctx.font = '24px serif';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(AGENT_EMOJIS[agent.type] ?? '👤', sx, sy - 10 + bobY);
    }

    // ── Thinking spinner overlay
    if (isThinking) {
      const angle = (timestamp / 600) * Math.PI * 2;
      this.ctx.beginPath();
      this.ctx.arc(spriteX + SPRITE_W - 14, spriteY + 14, 10, angle, angle + Math.PI * 1.5);
      this.ctx.strokeStyle = color;
      this.ctx.lineWidth = 3;
      this.ctx.lineCap = 'round';
      this.ctx.stroke();
      this.ctx.lineCap = 'butt';

      // Thinking dots above sprite
      for (let i = 0; i < 3; i++) {
        const dotPhase = ((timestamp / 350) + i * 0.33) % 1;
        const dotY = spriteY - 20 - Math.abs(Math.sin(dotPhase * Math.PI)) * 8;
        this.ctx.beginPath();
        this.ctx.arc(sx - 8 + i * 8, dotY, 3, 0, Math.PI * 2);
        this.ctx.fillStyle = color;
        this.ctx.fill();
      }
    }

    // ── Working: pulsing top border
    if (isWorking) {
      const pulse = (Math.sin(timestamp / 200) + 1) / 2;
      this.ctx.fillStyle = color + Math.round((80 + pulse * 80)).toString(16).padStart(2, '0');
      this.ctx.fillRect(spriteX, spriteY, SPRITE_W * pulse, 3);
    }

    // ── Completed checkmark badge
    if (agent.state === 'COMPLETED') {
      this.ctx.fillStyle = '#00cc66';
      this.ctx.beginPath();
      this.ctx.arc(spriteX + SPRITE_W - 12, spriteY + 12, 10, 0, Math.PI * 2);
      this.ctx.fill();
      this.ctx.font = 'bold 12px sans-serif';
      this.ctx.fillStyle = '#fff';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('✓', spriteX + SPRITE_W - 12, spriteY + 16);
    }

    // ── Name tag below sprite
    const tagW = 80;
    const tagH = 18;
    const tagX = sx - tagW / 2;
    const tagY = spriteY + SPRITE_H + 4;

    this.ctx.fillStyle = '#00000099';
    this.roundedRect(tagX, tagY, tagW, tagH, 4);

    this.ctx.font = 'bold 10px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillStyle = color;
    this.ctx.fillText(agent.name, sx, tagY + 12);

    this.ctx.textAlign = 'left';
  }

  // ─── Speech / Thought bubbles ──────────────────────────────────────────────

  private renderBubble(bubble: BubbleState): void {
    const age = Date.now() - bubble.createdAt;
    const fadeIn  = Math.min(1, age / 250);
    const fadeOut = Math.max(0, 1 - Math.max(0, (age - bubble.durationMs + 400) / 400));
    const alpha   = Math.min(fadeIn, fadeOut);
    if (alpha <= 0) return;

    const [sx, sy] = gridToScreen(bubble.position.gridX, bubble.position.gridY, this.offsetX, this.offsetY);
    const tailBaseY = sy + SPRITE_OFFSET_Y - 10;

    this.ctx.save();
    this.ctx.globalAlpha = alpha;
    this.ctx.font = '11px monospace';

    const words  = bubble.text.split(' ');
    const maxW   = 160;
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const test = cur ? `${cur} ${word}` : word;
      if (this.ctx.measureText(test).width > maxW) {
        if (cur) lines.push(cur);
        cur = word;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);

    const pad  = 9;
    const linH = 15;
    const bw   = Math.max(90, Math.max(...lines.map(l => this.ctx.measureText(l).width)) + pad * 2);
    const bh   = lines.length * linH + pad * 2;
    const bx   = sx - bw / 2;
    const by   = tailBaseY - bh - 18;

    // Shadow
    this.ctx.save();
    this.ctx.globalAlpha *= 0.3;
    this.ctx.shadowColor = '#000';
    this.ctx.shadowBlur  = 10;
    this.ctx.fillStyle   = '#000';
    this.roundedRect(bx + 3, by + 3, bw, bh, 10);
    this.ctx.restore();

    // Bubble background
    const bgColor = bubble.type === 'SPEECH' ? '#0d1b2e' : '#1e0d2e';
    const brColor = bubble.type === 'SPEECH' ? '#33aaff' : '#cc44ff';

    this.ctx.fillStyle = bgColor;
    this.roundedRect(bx, by, bw, bh, 10);
    this.ctx.strokeStyle = brColor;
    this.ctx.lineWidth   = 1.5;
    this.roundedStroke(bx, by, bw, bh, 10);

    // Tail
    this.ctx.beginPath();
    this.ctx.moveTo(sx - 6, by + bh);
    this.ctx.lineTo(sx,     tailBaseY);
    this.ctx.lineTo(sx + 6, by + bh);
    this.ctx.closePath();
    this.ctx.fillStyle = bgColor;
    this.ctx.fill();
    this.ctx.strokeStyle = brColor;
    this.ctx.stroke();

    // Text
    this.ctx.fillStyle = '#e8f0ff';
    lines.forEach((line, i) => {
      this.ctx.fillText(line, bx + pad, by + pad + 11 + i * linH);
    });

    // Type icon
    this.ctx.font = '12px serif';
    this.ctx.fillText(bubble.type === 'SPEECH' ? '💬' : '💭', bx + bw - pad - 5, by + pad + 12);

    this.ctx.restore();
  }

  // ─── Canvas drawing helpers ────────────────────────────────────────────────

  private roundedRect(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.arcTo(x + w, y, x + w, y + h, r);
    this.ctx.arcTo(x + w, y + h, x, y + h, r);
    this.ctx.arcTo(x, y + h, x, y, r);
    this.ctx.arcTo(x, y, x + w, y, r);
    this.ctx.closePath();
    this.ctx.fill();
  }

  private roundedStroke(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.ctx.moveTo(x + r, y);
    this.ctx.arcTo(x + w, y, x + w, y + h, r);
    this.ctx.arcTo(x + w, y + h, x, y + h, r);
    this.ctx.arcTo(x, y + h, x, y, r);
    this.ctx.arcTo(x, y, x + w, y, r);
    this.ctx.closePath();
    this.ctx.stroke();
  }

  private roundedClip(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.beginPath();
    this.roundedPath(x, y, w, h, r);
    this.ctx.clip();
  }

  private roundedPath(x: number, y: number, w: number, h: number, r: number): void {
    this.ctx.moveTo(x + r, y);
    this.ctx.arcTo(x + w, y, x + w, y + h, r);
    this.ctx.arcTo(x + w, y + h, x, y + h, r);
    this.ctx.arcTo(x, y + h, x, y, r);
    this.ctx.arcTo(x, y, x + w, y, r);
    this.ctx.closePath();
  }
}
