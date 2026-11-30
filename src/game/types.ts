export type Language = 'fr' | 'en' | 'es';

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';
export type RunPhase = 'combat' | 'wave_clear_delay' | 'modifier_choice';

export type NodeKind = 'drifter' | 'skirmisher' | 'bastion' | 'accumulator';
export type OrbState = 'idle' | 'tethered' | 'projectile';

export type ChassisId = 'interceptor' | 'dreadnought' | 'phantom';
export type LiveryId = 'cyber_cyan' | 'crimson_overdrive' | 'gold_prototype' | 'toxic_matrix';
export type WingModuleId = 'vector_stabilizer' | 'side_capacitor' | 'thruster_fin';

export interface ShipConfig {
  chassis: ChassisId;
  livery: LiveryId;
  wing: WingModuleId;
}

export interface LiveryPalette {
  id: LiveryId;
  primary: string;
  secondary: string;
  thruster: string;
  lightning: string;
  hullLight: string;
  hullDark: string;
}

export interface ChassisDef {
  id: ChassisId;
  speedMult: number;
  maxOrbsBonus: number;
  repulseMult: number;
  attractMult: number;
  maxHp: number;
  radius: number;
}

export interface WingDef {
  id: WingModuleId;
  speedBonus: number;
  attractBonus: number;
  repulseBonus: number;
  comboBonusSec: number;
}

export type UpgradeRarity = 'standard' | 'overclock' | 'prototype';

export type ModuleId =
  | 'tesla_coil'
  | 'plasma_thrusters'
  | 'repulse_nova'
  | 'ricochet_lens'
  | 'hyper_magnet'
  | 'purge_capacitor';

export type EquippedModules = Partial<Record<ModuleId, number>>;

export interface ModuleChoiceItem {
  id: ModuleId;
  rarity: UpgradeRarity;
  nextLevel: number; // 1, 2, or 3 (Evolution!)
  isEvolution: boolean;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlayerStats {
  moveSpeedMult: number;
  attractRadiusMult: number;
  maxTetherOrbs: number;
  projectileSpeedMult: number;
  chainTargetsBonus: number;
  orbBouncesBonus: number;
  corruptionRateMult: number;
  comboWindowBonus: number;
  // Lv.3 Evolutions
  evoMagneticStorm: boolean;
  evoFireWake: boolean;
  evoSingularity: boolean;
}

export interface PlayerCore {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  repulseCooldown: number;
  repulseFlash: number;
  attractActive: boolean;
  aimAngle: number;
  shipAngle: number;
  bankAmount: number; // -1..1 for banking visual tilt
  ringRotation: number;
  shieldFlash: number;
}

export interface EnergyOrb {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  state: OrbState;
  charge: number;
  bouncesLeft: number;
  projectileTimer: number;
  orbitAngle: number;
  hitFlash: number;
  hitNodeIds: number[];
  zapCooldown: number;
}

export interface CorruptedNode {
  id: number;
  kind: NodeKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  facingAngle: number;
  stateTimer: number;
  telegraphTimer: number;
  telegraphMax: number;
  hitFlash: number;
  koTimer: number;
  dying: boolean;
  spawnScale: number;
  animPhase: number;
}

export interface ConductivePylon {
  id: number;
  x: number;
  y: number;
  radius: number;
  cooldown: number;
  pulseFlash: number;
  rotation: number;
}

export interface HostileWave {
  id: number;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  alpha: number;
  hitPlayer: boolean;
}

export interface SingularityZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  detonated: boolean;
}

export interface FireWakeNode {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface HudSnapshot {
  gameState: GameState;
  phase: RunPhase;
  score: number;
  bestScore: number;
  isNewRecord: boolean;
  combo: number;
  maxCombo: number;
  comboRatio: number;
  wave: number;
  nodesRemaining: number;
  hp: number;
  maxHp: number;
  corruption: number;
  tetheredCount: number;
  maxTetherOrbs: number;
  muted: boolean;
  ambientEnabled: boolean;
  upgradeChoices: ModuleChoiceItem[];
  equippedModules: EquippedModules;
  shipConfig: ShipConfig;
  defeatReason: 'vitality' | 'corruption' | null;
}
