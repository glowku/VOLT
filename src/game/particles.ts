import { ARENA_HEIGHT, ARENA_PADDING, ARENA_WIDTH } from './constants';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  glowKind: 'cyan' | 'amber' | 'coral' | 'violet' | 'emerald' | 'none';
}

export interface DebrisShard {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ShockwaveRing {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface ElectricArc {
  active: boolean;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  life: number;
  maxLife: number;
  color: string;
  seed: number;
}

const PARTICLE_CAP = 360;
const DEBRIS_CAP = 120;
const RING_CAP = 48;
const ARC_CAP = 56;

export class ParticleSystem {
  readonly particles: Particle[];
  readonly debris: DebrisShard[];
  readonly rings: ShockwaveRing[];
  readonly arcs: ElectricArc[];
  private pCursor = 0;
  private dCursor = 0;
  private rCursor = 0;
  private aCursor = 0;

  constructor() {
    this.particles = Array.from({ length: PARTICLE_CAP }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      drag: 0.94,
      size: 3,
      life: 0,
      maxLife: 0.4,
      color: '#22D3EE',
      glowKind: 'none',
    }));

    this.debris = Array.from({ length: DEBRIS_CAP }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      size: 6,
      life: 0,
      maxLife: 0.7,
      color: '#94A3B8',
    }));

    this.rings = Array.from({ length: RING_CAP }, () => ({
      active: false,
      x: 0,
      y: 0,
      radius: 10,
      maxRadius: 120,
      life: 0,
      maxLife: 0.35,
      color: '#22D3EE',
      lineWidth: 3,
    }));

    this.arcs = Array.from({ length: ARC_CAP }, () => ({
      active: false,
      ax: 0,
      ay: 0,
      bx: 0,
      by: 0,
      life: 0,
      maxLife: 0.22,
      color: '#22D3EE',
      seed: 0,
    }));
  }

  clear(): void {
    for (let i = 0; i < PARTICLE_CAP; i++) this.particles[i].active = false;
    for (let i = 0; i < DEBRIS_CAP; i++) this.debris[i].active = false;
    for (let i = 0; i < RING_CAP; i++) this.rings[i].active = false;
    for (let i = 0; i < ARC_CAP; i++) this.arcs[i].active = false;
  }

  spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    glowKind: Particle['glowKind'],
    minSpeed = 90,
    maxSpeed = 380,
    baseSize = 3.5,
    maxLife = 0.45
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.pCursor];
      this.pCursor = (this.pCursor + 1) % PARTICLE_CAP;

      const angle = Math.random() * Math.PI * 2;
      const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.drag = 0.91;
      p.size = baseSize * (0.7 + Math.random() * 0.7);
      p.maxLife = maxLife * (0.75 + Math.random() * 0.5);
      p.life = p.maxLife;
      p.color = color;
      p.glowKind = i % 3 === 0 ? glowKind : 'none';
    }
  }

  spawnDirectional(
    x: number,
    y: number,
    dirAngle: number,
    spread: number,
    count: number,
    color: string,
    glowKind: Particle['glowKind'],
    speedMin = 180,
    speedMax = 460
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.pCursor];
      this.pCursor = (this.pCursor + 1) % PARTICLE_CAP;
      const a = dirAngle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * spd;
      p.vy = Math.sin(a) * spd;
      p.drag = 0.9;
      p.size = 2.6 + Math.random() * 2.4;
      p.maxLife = 0.25 + Math.random() * 0.22;
      p.life = p.maxLife;
      p.color = color;
      p.glowKind = i % 2 === 0 ? glowKind : 'none';
    }
  }

  spawnDebris(x: number, y: number, count: number, color: string): void {
    for (let i = 0; i < count; i++) {
      const d = this.debris[this.dCursor];
      this.dCursor = (this.dCursor + 1) % DEBRIS_CAP;
      const a = Math.random() * Math.PI * 2;
      const spd = 120 + Math.random() * 340;
      d.active = true;
      d.x = x;
      d.y = y;
      d.vx = Math.cos(a) * spd;
      d.vy = Math.sin(a) * spd;
      d.angle = Math.random() * Math.PI * 2;
      d.angVel = (Math.random() - 0.5) * 18;
      d.size = 4.5 + Math.random() * 4.5;
      d.maxLife = 0.55 + Math.random() * 0.35;
      d.life = d.maxLife;
      d.color = color;
    }
  }

  spawnDoubleRing(x: number, y: number, maxRadius: number, color: string): void {
    this.spawnRing(x, y, maxRadius, color, 0.32, 3.5);
    this.spawnRing(x, y, maxRadius * 0.65, '#FFFFFF', 0.22, 2.0);
  }

  spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    maxLife = 0.32,
    lineWidth = 3.5
  ): void {
    const r = this.rings[this.rCursor];
    this.rCursor = (this.rCursor + 1) % RING_CAP;
    r.active = true;
    r.x = x;
    r.y = y;
    r.radius = 8;
    r.maxRadius = maxRadius;
    r.life = maxLife;
    r.maxLife = maxLife;
    r.color = color;
    r.lineWidth = lineWidth;
  }

  spawnArc(ax: number, ay: number, bx: number, by: number, color = '#22D3EE', maxLife = 0.22): void {
    const arc = this.arcs[this.aCursor];
    this.aCursor = (this.aCursor + 1) % ARC_CAP;
    arc.active = true;
    arc.ax = ax;
    arc.ay = ay;
    arc.bx = bx;
    arc.by = by;
    arc.life = maxLife;
    arc.maxLife = maxLife;
    arc.color = color;
    arc.seed = Math.random() * 1000;
  }

  update(dt: number): void {
    for (let i = 0; i < PARTICLE_CAP; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const frameDrag = Math.pow(p.drag, dt * 60);
      p.vx *= frameDrag;
      p.vy *= frameDrag;
    }

    const minX = ARENA_PADDING + 4;
    const maxX = ARENA_WIDTH - ARENA_PADDING - 4;
    const minY = ARENA_PADDING + 4;
    const maxY = ARENA_HEIGHT - ARENA_PADDING - 4;

    for (let i = 0; i < DEBRIS_CAP; i++) {
      const d = this.debris[i];
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += d.angVel * dt;
      const drag = Math.pow(0.94, dt * 60);
      d.vx *= drag;
      d.vy *= drag;
      d.angVel *= drag;

      if (d.x < minX) {
        d.x = minX;
        d.vx = Math.abs(d.vx) * 0.75;
      } else if (d.x > maxX) {
        d.x = maxX;
        d.vx = -Math.abs(d.vx) * 0.75;
      }
      if (d.y < minY) {
        d.y = minY;
        d.vy = Math.abs(d.vy) * 0.75;
      } else if (d.y > maxY) {
        d.y = maxY;
        d.vy = -Math.abs(d.vy) * 0.75;
      }
    }

    for (let i = 0; i < RING_CAP; i++) {
      const r = this.rings[i];
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      const easeOut = 1 - Math.pow(1 - progress, 3);
      r.radius = 8 + (r.maxRadius - 8) * easeOut;
    }

    for (let i = 0; i < ARC_CAP; i++) {
      const a = this.arcs[i];
      if (!a.active) continue;
      a.life -= dt;
      if (a.life <= 0) {
        a.active = false;
      }
    }
  }
}
