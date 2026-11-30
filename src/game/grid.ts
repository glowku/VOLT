import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';

const COLS = 39;
const ROWS = 23;

export class ElasticGrid {
  private restX: Float32Array;
  private restY: Float32Array;
  private posX: Float32Array;
  private posY: Float32Array;
  private velX: Float32Array;
  private velY: Float32Array;
  private count: number;

  constructor() {
    this.count = COLS * ROWS;
    this.restX = new Float32Array(this.count);
    this.restY = new Float32Array(this.count);
    this.posX = new Float32Array(this.count);
    this.posY = new Float32Array(this.count);
    this.velX = new Float32Array(this.count);
    this.velY = new Float32Array(this.count);

    const stepX = ARENA_WIDTH / (COLS - 1);
    const stepY = ARENA_HEIGHT / (ROWS - 1);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const idx = r * COLS + c;
        const x = c * stepX;
        const y = r * stepY;
        this.restX[idx] = x;
        this.restY[idx] = y;
        this.posX[idx] = x;
        this.posY[idx] = y;
      }
    }
  }

  reset(): void {
    for (let i = 0; i < this.count; i++) {
      this.posX[i] = this.restX[i];
      this.posY[i] = this.restY[i];
      this.velX[i] = 0;
      this.velY[i] = 0;
    }
  }

  applyImpulse(cx: number, cy: number, strength: number, radius: number): void {
    const rSq = radius * radius;
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        const idx = r * COLS + c;
        const dx = this.posX[idx] - cx;
        const dy = this.posY[idx] - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < rSq && d2 > 4) {
          const d = Math.sqrt(d2);
          const falloff = 1 - d / radius;
          const force = strength * falloff * falloff;
          this.velX[idx] += (dx / d) * force;
          this.velY[idx] += (dy / d) * force;
        }
      }
    }
  }

  update(dt: number): void {
    const stiffness = 62;
    const damping = Math.pow(0.015, dt);

    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        const idx = r * COLS + c;
        const dx = this.restX[idx] - this.posX[idx];
        const dy = this.restY[idx] - this.posY[idx];

        this.velX[idx] = (this.velX[idx] + dx * stiffness * dt) * damping;
        this.velY[idx] = (this.velY[idx] + dy * stiffness * dt) * damping;

        this.posX[idx] += this.velX[idx] * dt;
        this.posY[idx] += this.velY[idx] * dt;
      }
    }
  }

  render(ctx: CanvasRenderingContext2D, accentColor: string): void {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';

    ctx.beginPath();
    // Horizontal lines
    for (let r = 0; r < ROWS; r++) {
      const base = r * COLS;
      ctx.moveTo(this.posX[base], this.posY[base]);
      for (let c = 1; c < COLS; c++) {
        ctx.lineTo(this.posX[base + c], this.posY[base + c]);
      }
    }
    // Vertical lines
    for (let c = 0; c < COLS; c++) {
      ctx.moveTo(this.posX[c], this.posY[c]);
      for (let r = 1; r < ROWS; r++) {
        const idx = r * COLS + c;
        ctx.lineTo(this.posX[idx], this.posY[idx]);
      }
    }
    ctx.stroke();

    // Brighten major every-4th grid intersection lines subtly
    ctx.strokeStyle = accentColor;
    ctx.globalAlpha = 0.08;
    ctx.beginPath();
    for (let r = 0; r < ROWS; r += 4) {
      const base = r * COLS;
      ctx.moveTo(this.posX[base], this.posY[base]);
      for (let c = 1; c < COLS; c++) {
        ctx.lineTo(this.posX[base + c], this.posY[base + c]);
      }
    }
    for (let c = 0; c < COLS; c += 4) {
      ctx.moveTo(this.posX[c], this.posY[c]);
      for (let r = 1; r < ROWS; r++) {
        const idx = r * COLS + c;
        ctx.lineTo(this.posX[idx], this.posY[idx]);
      }
    }
    ctx.stroke();
    ctx.restore();
  }
}
