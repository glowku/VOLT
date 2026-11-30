import {
  ALL_MODULE_IDS,
  ARENA_HEIGHT,
  ARENA_PADDING,
  ARENA_WIDTH,
  BASE_COMBO_WINDOW,
  BASE_PLAYER_STATS,
  CHASSIS_DEFS,
  MAX_DELTA_TIME,
  WING_DEFS,
} from './constants';
import type {
  ConductivePylon,
  CorruptedNode,
  EquippedModules,
  ModuleChoiceItem,
  ModuleId,
  NodeKind,
  PlayerStats,
  ShipConfig,
  UpgradeRarity,
  Vec2,
} from './types';

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, MAX_DELTA_TIME);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a: number, b: number): number {
  return Math.abs(normalizeAngle(a - b));
}

export function isShieldBlocked(
  nodeFacingAngle: number,
  incomingVelX: number,
  incomingVelY: number,
  shieldHalfArcRad = (68 * Math.PI) / 180
): boolean {
  const speed = Math.hypot(incomingVelX, incomingVelY);
  if (speed < 1e-4) return false;
  const impactFromAngle = Math.atan2(-incomingVelY, -incomingVelX);
  return angleDiff(nodeFacingAngle, impactFromAngle) <= shieldHalfArcRad;
}

export function calculateKillScore(
  basePoints: number,
  combo: number,
  isChainReaction: boolean
): number {
  const mult = Math.max(1, combo);
  const chainBonus = isChainReaction ? 1.35 : 1;
  return Math.round(basePoints * mult * chainBonus);
}

export function getComboDuration(stats: PlayerStats): number {
  return Math.max(2.0, BASE_COMBO_WINDOW + stats.comboWindowBonus);
}

export function computeCorruptionDelta(
  activeNodes: Pick<CorruptedNode, 'kind' | 'dying'>[],
  stats: PlayerStats,
  dt: number
): number {
  let rate = 0;
  for (const node of activeNodes) {
    if (node.dying) continue;
    switch (node.kind) {
      case 'drifter':
        rate += 0.62;
        break;
      case 'skirmisher':
        rate += 0.84;
        break;
      case 'bastion':
        rate += 1.05;
        break;
      case 'accumulator':
        rate += 1.9;
        break;
    }
  }
  return rate * stats.corruptionRateMult * dt;
}

export function computeInitialShipStats(config: ShipConfig): {
  stats: PlayerStats;
  maxHp: number;
  radius: number;
} {
  const chassis = CHASSIS_DEFS[config.chassis] ?? CHASSIS_DEFS.interceptor;
  const wing = WING_DEFS[config.wing] ?? WING_DEFS.vector_stabilizer;

  const stats: PlayerStats = {
    ...BASE_PLAYER_STATS,
    moveSpeedMult: chassis.speedMult * (1 + wing.speedBonus),
    attractRadiusMult: chassis.attractMult * (1 + wing.attractBonus),
    maxTetherOrbs: BASE_PLAYER_STATS.maxTetherOrbs + chassis.maxOrbsBonus,
    projectileSpeedMult: chassis.repulseMult * (1 + wing.repulseBonus),
    comboWindowBonus: wing.comboBonusSec,
  };

  return {
    stats,
    maxHp: chassis.maxHp,
    radius: chassis.radius,
  };
}

export function getModuleRarity(id: ModuleId, nextLevel: number): UpgradeRarity {
  if (nextLevel >= 3) return 'prototype';
  if (id === 'repulse_nova' || id === 'tesla_coil' || id === 'plasma_thrusters') {
    return nextLevel === 2 ? 'overclock' : 'standard';
  }
  return nextLevel === 2 ? 'overclock' : 'standard';
}

export function buildUpgradeChoices(
  equipped: EquippedModules,
  rng: () => number = Math.random
): ModuleChoiceItem[] {
  const available = ALL_MODULE_IDS.filter((id) => (equipped[id] ?? 0) < 3);
  const pool = available.length > 0 ? available : [...ALL_MODULE_IDS];

  // Prioritize modules already started slightly so players can reach Lv.3 Evolutions!
  const weighted = [...pool].sort((a, b) => {
    const la = equipped[a] ?? 0;
    const lb = equipped[b] ?? 0;
    const biasA = la > 0 ? 0.25 : 0;
    const biasB = lb > 0 ? 0.25 : 0;
    return rng() - biasA - (rng() - biasB);
  });

  return weighted.slice(0, 3).map((id) => {
    const current = equipped[id] ?? 0;
    const nextLevel = Math.min(3, current + 1);
    return {
      id,
      rarity: getModuleRarity(id, nextLevel),
      nextLevel,
      isEvolution: nextLevel === 3 && current < 3,
    };
  });
}

export function applyModuleUpgrade(
  stats: PlayerStats,
  equipped: EquippedModules,
  id: ModuleId,
  currentCorruption: number
): { stats: PlayerStats; equipped: EquippedModules; nextCorruption: number } {
  const nextStats: PlayerStats = { ...stats };
  const nextEquipped: EquippedModules = { ...equipped };
  const prevLevel = nextEquipped[id] ?? 0;
  const level = Math.min(3, prevLevel + 1);
  nextEquipped[id] = level;

  let nextCorruption = currentCorruption;

  switch (id) {
    case 'tesla_coil':
      nextStats.chainTargetsBonus += level === 3 ? 2 : 1;
      if (level === 3) nextStats.evoMagneticStorm = true;
      break;
    case 'plasma_thrusters':
      nextStats.moveSpeedMult *= level === 1 ? 1.15 : level === 2 ? 1.12 : 1.1;
      if (level === 3) nextStats.evoFireWake = true;
      break;
    case 'repulse_nova':
      nextStats.projectileSpeedMult *= level === 1 ? 1.22 : level === 2 ? 1.15 : 1.12;
      if (level === 3) nextStats.evoSingularity = true;
      break;
    case 'ricochet_lens':
      nextStats.orbBouncesBonus += 1;
      break;
    case 'hyper_magnet':
      nextStats.maxTetherOrbs += level === 3 ? 2 : 1;
      nextStats.attractRadiusMult *= level === 3 ? 1.18 : 1.12;
      break;
    case 'purge_capacitor':
      nextCorruption = clamp(nextCorruption - (level === 3 ? 45 : level === 2 ? 30 : 20), 0, 100);
      nextStats.comboWindowBonus += 0.8;
      if (level === 3) nextStats.corruptionRateMult *= 0.8;
      break;
  }

  return {
    stats: nextStats,
    equipped: nextEquipped,
    nextCorruption,
  };
}

export interface WaveSpawnItem {
  kind: NodeKind;
  x: number;
  y: number;
}

export function buildWavePlan(
  wave: number,
  playerPos: Vec2,
  rng: () => number = Math.random
): WaveSpawnItem[] {
  const totalCount = Math.min(22, 4 + Math.floor(wave * 2.1));
  const items: WaveSpawnItem[] = [];

  const minX = ARENA_PADDING + 54;
  const maxX = ARENA_WIDTH - ARENA_PADDING - 54;
  const minY = ARENA_PADDING + 54;
  const maxY = ARENA_HEIGHT - ARENA_PADDING - 54;

  for (let i = 0; i < totalCount; i++) {
    let kind: NodeKind = 'drifter';
    const roll = rng();

    if (wave === 1) {
      kind = i === totalCount - 1 ? 'skirmisher' : 'drifter';
    } else if (wave === 2) {
      if (roll > 0.72) kind = 'bastion';
      else if (roll > 0.42) kind = 'skirmisher';
    } else {
      const accChance = Math.min(0.28, 0.1 + (wave - 3) * 0.035);
      const bastionChance = Math.min(0.32, 0.2 + (wave - 2) * 0.025);
      const skirmisherChance = 0.28;
      if (roll < accChance) kind = 'accumulator';
      else if (roll < accChance + bastionChance) kind = 'bastion';
      else if (roll < accChance + bastionChance + skirmisherChance) kind = 'skirmisher';
    }

    let sx = minX + rng() * (maxX - minX);
    let sy = minY + rng() * (maxY - minY);
    for (let attempt = 0; attempt < 12; attempt++) {
      if (distSq(sx, sy, playerPos.x, playerPos.y) >= 270 * 270) break;
      sx = minX + rng() * (maxX - minX);
      sy = minY + rng() * (maxY - minY);
    }
    if (distSq(sx, sy, playerPos.x, playerPos.y) < 270 * 270) {
      const angle = (i / Math.max(1, totalCount)) * Math.PI * 2 + rng() * 0.5;
      sx = clamp(playerPos.x + Math.cos(angle) * 290, minX, maxX);
      sy = clamp(playerPos.y + Math.sin(angle) * 290, minY, maxY);
    }

    items.push({ kind, x: sx, y: sy });
  }

  return items;
}

export function findChainTargets(
  originX: number,
  originY: number,
  nodes: CorruptedNode[],
  maxTargets: number,
  range: number
): CorruptedNode[] {
  const maxDistSq = range * range;
  return nodes
    .filter((n) => !n.dying && distSq(originX, originY, n.x, n.y) <= maxDistSq)
    .sort((a, b) => distSq(originX, originY, a.x, a.y) - distSq(originX, originY, b.x, b.y))
    .slice(0, maxTargets);
}

export function createArenaPylons(): ConductivePylon[] {
  const cx = ARENA_WIDTH / 2;
  const cy = ARENA_HEIGHT / 2;
  const dx = 285;
  const dy = 165;
  return [
    { id: 1, x: cx - dx, y: cy - dy, radius: 24, cooldown: 0, pulseFlash: 0, rotation: 0 },
    { id: 2, x: cx + dx, y: cy - dy, radius: 24, cooldown: 0, pulseFlash: 0, rotation: Math.PI / 2 },
    { id: 3, x: cx - dx, y: cy + dy, radius: 24, cooldown: 0, pulseFlash: 0, rotation: Math.PI },
    { id: 4, x: cx + dx, y: cy + dy, radius: 24, cooldown: 0, pulseFlash: 0, rotation: -Math.PI / 2 },
  ];
}

export function computeLaunchVelocities(
  orbs: { x: number; y: number }[],
  _coreX: number,
  _coreY: number,
  aimAngle: number,
  speed: number
): Vec2[] {
  const count = orbs.length;
  if (count === 0) return [];
  const spreadTotal = Math.min(0.42, (count - 1) * 0.085);
  return orbs.map((_, idx) => {
    const t = count === 1 ? 0 : idx / (count - 1) - 0.5;
    const angle = aimAngle + t * spreadTotal;
    return {
      x: Math.cos(angle) * speed,
      y: Math.sin(angle) * speed,
    };
  });
}
