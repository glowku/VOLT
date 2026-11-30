import {
  ARENA_HEIGHT,
  ARENA_PADDING,
  ARENA_WIDTH,
  LIVERY_PALETTES,
  PALETTE,
} from './constants';
import type { ChassisId, LiveryId, LiveryPalette, ShipConfig, WingModuleId } from './types';

export interface SpriteAtlas {
  arenaFrame: HTMLCanvasElement;
  orbIdle: HTMLCanvasElement;
  orbCharged: HTMLCanvasElement;
  nodeDrifter: HTMLCanvasElement;
  nodeParasite: [HTMLCanvasElement, HTMLCanvasElement];
  nodeBastion: HTMLCanvasElement;
  nodeAccumulator: HTMLCanvasElement;
  obeliskPylon: HTMLCanvasElement;
  glowCyan: HTMLCanvasElement;
  glowAmber: HTMLCanvasElement;
  glowCoral: HTMLCanvasElement;
  glowViolet: HTMLCanvasElement;
  glowEmerald: HTMLCanvasElement;
  shipCache: Map<string, HTMLCanvasElement>;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sides: number,
  radius: number,
  rotation = 0
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i / sides) * Math.PI * 2;
    const px = cx + Math.cos(a) * radius;
    const py = cy + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function createGlowSprite(size: number, r: number, g: number, b: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(size, size);
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.8)`);
  grad.addColorStop(0.35, `rgba(${r}, ${g}, ${b}, 0.3)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function createArenaFrame(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(ARENA_WIDTH, ARENA_HEIGHT);

  // Outer space-station metallic bulkhead frame (interior stays transparent for stars + elastic grid)
  const p = ARENA_PADDING;
  ctx.save();

  // Dark metallic border band
  ctx.fillStyle = '#0D1422';
  ctx.beginPath();
  ctx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.rect(p, p, ARENA_WIDTH - p * 2, ARENA_HEIGHT - p * 2);
  ctx.fill('evenodd');

  // Beveled inner bulkhead rim
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(p, p, ARENA_WIDTH - p * 2, ARENA_HEIGHT - p * 2);

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(p + 3, p + 3, ARENA_WIDTH - (p + 3) * 2, ARENA_HEIGHT - (p + 3) * 2);

  // Segmented metal plating seams along top/bottom & left/right bulkheads
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1.5;
  for (let x = 100; x < ARENA_WIDTH - 60; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x, p - 2);
    ctx.moveTo(x, ARENA_HEIGHT - p + 2);
    ctx.lineTo(x, ARENA_HEIGHT - 4);
    ctx.stroke();
  }
  for (let y = 90; y < ARENA_HEIGHT - 60; y += 90) {
    ctx.beginPath();
    ctx.moveTo(4, y);
    ctx.lineTo(p - 2, y);
    ctx.moveTo(ARENA_WIDTH - p + 2, y);
    ctx.lineTo(ARENA_WIDTH - 4, y);
    ctx.stroke();
  }

  // Rivets & technical warning notches
  ctx.fillStyle = '#64748B';
  for (let x = 60; x < ARENA_WIDTH - 40; x += 100) {
    ctx.fillRect(x, 16, 4, 4);
    ctx.fillRect(x, ARENA_HEIGHT - 20, 4, 4);
  }

  // 4 Heavy corner armor plates
  const corners = [
    [0, 0],
    [ARENA_WIDTH - 56, 0],
    [0, ARENA_HEIGHT - 56],
    [ARENA_WIDTH - 56, ARENA_HEIGHT - 56],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cx + 6, cy + 6, 44, 44);
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx + 6, cy + 6, 44, 44);
  }

  // Outer crisp border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, ARENA_WIDTH - 2, ARENA_HEIGHT - 2);

  ctx.restore();
  return c;
}

function drawWingAttachment(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  wing: WingModuleId,
  pal: LiveryPalette,
  spanY: number
) {
  ctx.save();
  ctx.fillStyle = pal.hullDark;
  ctx.strokeStyle = pal.primary;
  ctx.lineWidth = 1.5;

  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, cy + sign * spanY);
    ctx.scale(1, sign);

    if (wing === 'vector_stabilizer') {
      // Swept angular aero-stabilizer fin
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-10, 11);
      ctx.lineTo(-16, 8);
      ctx.lineTo(-6, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (wing === 'side_capacitor') {
      // Twin side magnetic coil pods
      ctx.beginPath();
      ctx.rect(-8, 1, 16, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.lightning;
      ctx.fillRect(2, 2.5, 5, 4);
      ctx.fillStyle = pal.hullDark;
    } else {
      // Afterburner fin with glowing rear port
      ctx.beginPath();
      ctx.moveTo(4, 0);
      ctx.lineTo(-15, 9);
      ctx.lineTo(-19, 3);
      ctx.lineTo(-8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pal.thruster;
      ctx.fillRect(-18, 3.5, 3, 4);
      ctx.fillStyle = pal.hullDark;
    }
    ctx.restore();
  }
  ctx.restore();
}

function createShipCanvas(chassis: ChassisId, livery: LiveryId, wing: WingModuleId): HTMLCanvasElement {
  const size = 104;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;
  const pal = LIVERY_PALETTES[livery];

  // Wing attachment underneath hull
  const wingSpan = chassis === 'dreadnought' ? 15 : chassis === 'phantom' ? 9 : 12;
  drawWingAttachment(ctx, cx, cy, wing, pal, wingSpan);

  ctx.save();
  ctx.translate(cx, cy);

  if (chassis === 'interceptor') {
    // Twin rear thruster cowls
    ctx.fillStyle = '#090D14';
    ctx.fillRect(-24, -12, 10, 8);
    ctx.fillRect(-24, 4, 10, 8);

    // Outer dark silhouette + delta wings
    ctx.beginPath();
    ctx.moveTo(27, 0);
    ctx.lineTo(6, -10);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-15, -6);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-15, 6);
    ctx.lineTo(-22, 16);
    ctx.lineTo(-16, 22);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fillStyle = '#05070C';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#05070C';
    ctx.stroke();

    // Metallic shaded armor hull
    const hullGrad = ctx.createLinearGradient(-18, -18, 22, 18);
    hullGrad.addColorStop(0, pal.hullLight);
    hullGrad.addColorStop(0.5, '#94A3B8');
    hullGrad.addColorStop(1, pal.hullDark);
    ctx.fillStyle = hullGrad;
    ctx.fill();

    // Livery wing racing stripes
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.moveTo(8, -7);
    ctx.lineTo(-12, -18);
    ctx.lineTo(-16, -14);
    ctx.lineTo(0, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(8, 7);
    ctx.lineTo(-12, 18);
    ctx.lineTo(-16, 14);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();

    // Nose bevel highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(4, -8);
    ctx.stroke();

    // Glowing cockpit canopy
    ctx.fillStyle = '#05070C';
    ctx.beginPath();
    ctx.ellipse(6, 0, 9, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const glass = ctx.createLinearGradient(0, -4, 12, 4);
    glass.addColorStop(0, '#FFFFFF');
    glass.addColorStop(0.4, pal.primary);
    glass.addColorStop(1, pal.secondary);
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.ellipse(6, 0, 7.2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (chassis === 'dreadnought') {
    // Heavy broad-shouldered armored cruiser
    ctx.beginPath();
    ctx.moveTo(25, -7);
    ctx.lineTo(25, 7);
    ctx.lineTo(14, 18);
    ctx.lineTo(-18, 24);
    ctx.lineTo(-24, 14);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-24, -14);
    ctx.lineTo(-18, -24);
    ctx.lineTo(14, -18);
    ctx.closePath();

    ctx.fillStyle = '#05070C';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#05070C';
    ctx.stroke();

    const hullGrad = ctx.createLinearGradient(-22, -22, 24, 22);
    hullGrad.addColorStop(0, pal.hullLight);
    hullGrad.addColorStop(0.55, '#64748B');
    hullGrad.addColorStop(1, pal.hullDark);
    ctx.fillStyle = hullGrad;
    ctx.fill();

    // Forward armored prow plates
    ctx.fillStyle = pal.hullDark;
    ctx.fillRect(6, -15, 13, 8);
    ctx.fillRect(6, 7, 13, 8);

    // Livery reactor bands
    ctx.fillStyle = pal.primary;
    ctx.fillRect(-14, -18, 16, 4);
    ctx.fillRect(-14, 14, 16, 4);
    ctx.fillRect(10, -4, 11, 8);

    // Center magnetic capacitor dome
    ctx.fillStyle = '#090D14';
    ctx.beginPath();
    ctx.arc(-2, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-3.5, -1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // PHANTOM DART: needle-nose stealth interceptor
    ctx.beginPath();
    ctx.moveTo(31, 0);
    ctx.lineTo(4, -6);
    ctx.lineTo(-21, -18);
    ctx.lineTo(-14, -4);
    ctx.lineTo(-22, 0);
    ctx.lineTo(-14, 4);
    ctx.lineTo(-21, 18);
    ctx.lineTo(4, 6);
    ctx.closePath();

    ctx.fillStyle = '#05070C';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#05070C';
    ctx.stroke();

    const hullGrad = ctx.createLinearGradient(-20, -14, 28, 14);
    hullGrad.addColorStop(0, pal.hullLight);
    hullGrad.addColorStop(0.5, '#64748B');
    hullGrad.addColorStop(1, pal.hullDark);
    ctx.fillStyle = hullGrad;
    ctx.fill();

    // Razor edge accents
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(-18, -15);
    ctx.moveTo(28, 0);
    ctx.lineTo(-18, 15);
    ctx.stroke();

    // Narrow glowing cockpit slit
    ctx.fillStyle = pal.thruster;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(2, -3);
    ctx.lineTo(-4, 0);
    ctx.lineTo(2, 3);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
  return c;
}

export function getShipSprite(atlas: SpriteAtlas, config: ShipConfig): HTMLCanvasElement {
  const key = `${config.chassis}:${config.livery}:${config.wing}`;
  let cached = atlas.shipCache.get(key);
  if (!cached) {
    cached = createShipCanvas(config.chassis, config.livery, config.wing);
    atlas.shipCache.set(key, cached);
  }
  return cached;
}

function createOrbSprite(charged: boolean): HTMLCanvasElement {
  const size = 60;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Outer aura
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 26);
  if (charged) {
    halo.addColorStop(0, 'rgba(253, 230, 138, 0.9)');
    halo.addColorStop(0.45, 'rgba(245, 158, 11, 0.42)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
  } else {
    halo.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
    halo.addColorStop(0.45, 'rgba(56, 189, 248, 0.24)');
    halo.addColorStop(1, 'rgba(56, 189, 248, 0)');
  }
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Outer segmented containment collar
  ctx.strokeStyle = charged ? '#FDE68A' : 'rgba(125, 211, 252, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0.3, Math.PI - 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 13, Math.PI + 0.3, Math.PI * 2 - 0.3);
  ctx.stroke();

  // Dark silhouette
  ctx.fillStyle = '#05070C';
  ctx.beginPath();
  ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
  ctx.fill();

  // Multi-layered plasma sphere
  const orbGrad = ctx.createRadialGradient(cx - 2.5, cy - 2.5, 1, cx, cy, 9.5);
  if (charged) {
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.38, '#FEF08A');
    orbGrad.addColorStop(0.78, PALETTE.amberCharge);
    orbGrad.addColorStop(1, '#B45309');
  } else {
    orbGrad.addColorStop(0, '#FFFFFF');
    orbGrad.addColorStop(0.4, '#67E8F9');
    orbGrad.addColorStop(0.8, '#0284C7');
    orbGrad.addColorStop(1, '#082F49');
  }
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createNodeDrifter(): HTMLCanvasElement {
  const size = 76;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Angular spiked sentinel
  drawPolygon(ctx, cx, cy, 6, 22, Math.PI / 6);
  ctx.fillStyle = '#05070C';
  ctx.fill();

  drawPolygon(ctx, cx, cy, 6, 19.5, Math.PI / 6);
  const g = ctx.createLinearGradient(cx - 16, cy - 16, cx + 16, cy + 16);
  g.addColorStop(0, '#FDA4AF');
  g.addColorStop(0.45, '#F43F5E');
  g.addColorStop(1, '#881337');
  ctx.fillStyle = g;
  ctx.fill();

  // Metallic side armor plates
  ctx.strokeStyle = '#FECDD3';
  ctx.lineWidth = 1.5;
  drawPolygon(ctx, cx, cy, 6, 15, 0);
  ctx.stroke();

  // Inner dark socket + hot eye
  drawPolygon(ctx, cx, cy, 6, 9.5, Math.PI / 6);
  ctx.fillStyle = '#180B14';
  ctx.fill();

  ctx.fillStyle = '#FFF1F2';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createNodeParasiteFrame(frame: 0 | 1): HTMLCanvasElement {
  const size = 76;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  const legSpread = frame === 0 ? 18 : 13;
  const legForward = frame === 0 ? 6 : -3;

  // Articulated mechanical insect legs
  ctx.strokeStyle = '#05070C';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + sign * 6);
    ctx.lineTo(cx + legForward, cy + sign * legSpread);
    ctx.lineTo(cx - 14, cy + sign * (legSpread + 4));
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 4, cy + sign * 5);
    ctx.lineTo(cx - 14, cy + sign * (legSpread - 2));
    ctx.stroke();
  }

  ctx.strokeStyle = '#FB7185';
  ctx.lineWidth = 2.4;
  for (const sign of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + sign * 6);
    ctx.lineTo(cx + legForward, cy + sign * legSpread);
    ctx.lineTo(cx - 14, cy + sign * (legSpread + 4));
    ctx.stroke();
  }

  // Forward mandibles
  ctx.fillStyle = '#F43F5E';
  ctx.strokeStyle = '#05070C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy - 5);
  ctx.lineTo(cx + 12, cy - 9);
  ctx.lineTo(cx + 14, cy - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx + 22, cy + 5);
  ctx.lineTo(cx + 12, cy + 9);
  ctx.lineTo(cx + 14, cy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Segmented thorax
  ctx.beginPath();
  ctx.moveTo(cx + 16, cy);
  ctx.lineTo(cx - 4, cy - 11);
  ctx.lineTo(cx - 17, cy);
  ctx.lineTo(cx - 4, cy + 11);
  ctx.closePath();
  ctx.fillStyle = '#05070C';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx + 14, cy);
  ctx.lineTo(cx - 4, cy - 9);
  ctx.lineTo(cx - 14, cy);
  ctx.lineTo(cx - 4, cy + 9);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - 14, cy - 9, cx + 14, cy + 9);
  g.addColorStop(0, '#FECDD3');
  g.addColorStop(0.5, '#F43F5E');
  g.addColorStop(1, '#881337');
  ctx.fillStyle = g;
  ctx.fill();

  // Glowing insect sensor eyes
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(cx + 6, cy - 3, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 6, cy + 3, 2.2, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createNodeBastion(): HTMLCanvasElement {
  const size = 90;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Heavy armored cruiser silhouette (facing right = 0 rad)
  ctx.beginPath();
  ctx.moveTo(cx + 22, cy - 12);
  ctx.lineTo(cx + 22, cy + 12);
  ctx.lineTo(cx + 4, cy + 24);
  ctx.lineTo(cx - 20, cy + 20);
  ctx.lineTo(cx - 25, cy + 8);
  ctx.lineTo(cx - 25, cy - 8);
  ctx.lineTo(cx - 20, cy - 20);
  ctx.lineTo(cx + 4, cy - 24);
  ctx.closePath();

  ctx.fillStyle = '#05070C';
  ctx.fill();

  // Shaded armored steel hull
  ctx.beginPath();
  ctx.moveTo(cx + 19, cy - 10);
  ctx.lineTo(cx + 19, cy + 10);
  ctx.lineTo(cx + 3, cy + 21);
  ctx.lineTo(cx - 18, cy + 17);
  ctx.lineTo(cx - 22, cy + 7);
  ctx.lineTo(cx - 22, cy - 7);
  ctx.lineTo(cx - 18, cy - 17);
  ctx.lineTo(cx + 3, cy - 21);
  ctx.closePath();
  const g = ctx.createLinearGradient(cx - 20, cy - 20, cx + 20, cy + 20);
  g.addColorStop(0, '#E2E8F0');
  g.addColorStop(0.5, '#64748B');
  g.addColorStop(1, '#1E293B');
  ctx.fillStyle = g;
  ctx.fill();

  // Rear vulnerable glowing reactor core (clearly visible target from behind!)
  ctx.fillStyle = '#05070C';
  ctx.fillRect(cx - 21, cy - 9, 12, 18);
  ctx.fillStyle = '#F43F5E';
  ctx.fillRect(cx - 19, cy - 6, 8, 12);
  ctx.fillStyle = '#FDE047';
  ctx.fillRect(cx - 18, cy - 3, 4, 6);

  // Armored deck plates
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(cx - 4, cy - 12, 16, 24);

  return c;
}

function createNodeAccumulator(): HTMLCanvasElement {
  const size = 92;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Outer unstable bio-reactor fins
  ctx.fillStyle = '#05070C';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.rotate(a);
    ctx.fillRect(-5, -5, 11, 10);
    ctx.restore();
  }

  ctx.fillStyle = '#05070C';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing magenta/violet reactor shell
  const g = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, 20);
  g.addColorStop(0, '#FDF4FF');
  g.addColorStop(0.35, '#E879F9');
  g.addColorStop(0.75, PALETTE.violetAcc);
  g.addColorStop(1, '#4C1D95');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 19, 0, Math.PI * 2);
  ctx.fill();

  // Hazard core containment ring
  ctx.strokeStyle = '#05070C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FCE7F3';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function createObeliskPylon(): HTMLCanvasElement {
  const size = 92;
  const [c, ctx] = makeCanvas(size, size);
  const cx = size / 2;
  const cy = size / 2;

  // Heavy chamfered octagon monolith base
  drawPolygon(ctx, cx, cy, 8, 27, Math.PI / 8);
  ctx.fillStyle = '#05070C';
  ctx.fill();

  drawPolygon(ctx, cx, cy, 8, 24, Math.PI / 8);
  const g = ctx.createLinearGradient(cx - 20, cy - 20, cx + 20, cy + 20);
  g.addColorStop(0, '#F1F5F9');
  g.addColorStop(0.5, '#64748B');
  g.addColorStop(1, '#1E293B');
  ctx.fillStyle = g;
  ctx.fill();

  // Glowing cyan rune notches along outer ring
  ctx.strokeStyle = PALETTE.cyanCore;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
    ctx.lineTo(cx + Math.cos(a) * 21, cy + Math.sin(a) * 21);
    ctx.stroke();
  }

  // Inner conductive diamond crystal
  drawPolygon(ctx, cx, cy, 4, 13, 0);
  ctx.fillStyle = '#082F49';
  ctx.fill();

  drawPolygon(ctx, cx, cy, 4, 9, Math.PI / 4);
  ctx.fillStyle = PALETTE.cyanCore;
  ctx.fill();

  ctx.fillStyle = '#ECFEFF';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

export function createSpriteAtlas(): SpriteAtlas {
  return {
    arenaFrame: createArenaFrame(),
    orbIdle: createOrbSprite(false),
    orbCharged: createOrbSprite(true),
    nodeDrifter: createNodeDrifter(),
    nodeParasite: [createNodeParasiteFrame(0), createNodeParasiteFrame(1)],
    nodeBastion: createNodeBastion(),
    nodeAccumulator: createNodeAccumulator(),
    obeliskPylon: createObeliskPylon(),
    glowCyan: createGlowSprite(96, 34, 211, 238),
    glowAmber: createGlowSprite(96, 245, 158, 11),
    glowCoral: createGlowSprite(96, 244, 63, 94),
    glowViolet: createGlowSprite(96, 168, 85, 247),
    glowEmerald: createGlowSprite(96, 16, 185, 129),
    shipCache: new Map<string, HTMLCanvasElement>(),
  };
}

const previewShipCache = new Map<string, HTMLCanvasElement>();

export function renderShipPreviewCanvas(
  canvas: HTMLCanvasElement,
  config: ShipConfig,
  timeSec: number
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const pal = LIVERY_PALETTES[config.livery];

  ctx.clearRect(0, 0, w, h);

  // Subtle hangar grid backdrop
  ctx.fillStyle = '#070B13';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 20; x < w; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 20; y < h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const key = `${config.chassis}:${config.livery}:${config.wing}`;
  let shipCanvas = previewShipCache.get(key);
  if (!shipCanvas) {
    shipCanvas = createShipCanvas(config.chassis, config.livery, config.wing);
    previewShipCache.set(key, shipCanvas);
  }
  const cx = w / 2;
  const cy = h / 2 + Math.sin(timeSec * 2.4) * 4;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1.65, 1.65);

  // Animated thruster flame behind ship
  const flameLen = 14 + Math.sin(timeSec * 24) * 4;
  ctx.fillStyle = pal.thruster;
  ctx.beginPath();
  ctx.moveTo(-18, -5);
  ctx.lineTo(-18 - flameLen, 0);
  ctx.lineTo(-18, 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-18, -2.5);
  ctx.lineTo(-18 - flameLen * 0.55, 0);
  ctx.lineTo(-18, 2.5);
  ctx.closePath();
  ctx.fill();

  // Slight subtle bank oscillation
  const bank = 1 - Math.abs(Math.sin(timeSec * 1.4)) * 0.14;
  ctx.scale(1, bank);
  ctx.drawImage(shipCanvas, -52, -52);
  ctx.restore();
}
