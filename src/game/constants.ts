import type {
  ChassisDef,
  ChassisId,
  LiveryId,
  LiveryPalette,
  ModuleId,
  PlayerStats,
  ShipConfig,
  UpgradeRarity,
  WingDef,
  WingModuleId,
} from './types';

export const ARENA_WIDTH = 1200;
export const ARENA_HEIGHT = 720;
export const ARENA_PADDING = 38;

export const MAX_DELTA_TIME = 0.05;
export const HIGH_SCORE_STORAGE_KEY = 'voltweave_best_score_v1';
export const SHIP_CONFIG_STORAGE_KEY = 'voltweave_ship_config_v1';

export const PALETTE = {
  bgDeep: '#05070C',
  bgArena: '#090E18',
  bgSurface: '#121927',
  porcelain: '#F2F5FA',
  porcelainMuted: '#94A3B8',
  cyanCore: '#22D3EE',
  amberCharge: '#F59E0B',
  amberBright: '#FDE68A',
  coralDanger: '#F43F5E',
  violetAcc: '#A855F7',
  emeraldSafe: '#10B981',
  shieldCeramic: '#E2E8F0',
} as const;

export const CHASSIS_DEFS: Record<ChassisId, ChassisDef> = {
  interceptor: {
    id: 'interceptor',
    speedMult: 1.0,
    maxOrbsBonus: 0,
    repulseMult: 1.0,
    attractMult: 1.0,
    maxHp: 3,
    radius: 20,
  },
  dreadnought: {
    id: 'dreadnought',
    speedMult: 0.84,
    maxOrbsBonus: 2,
    repulseMult: 0.94,
    attractMult: 1.15,
    maxHp: 4,
    radius: 23,
  },
  phantom: {
    id: 'phantom',
    speedMult: 1.24,
    maxOrbsBonus: 0,
    repulseMult: 1.3,
    attractMult: 1.0,
    maxHp: 2,
    radius: 17,
  },
};

export const LIVERY_PALETTES: Record<LiveryId, LiveryPalette> = {
  cyber_cyan: {
    id: 'cyber_cyan',
    primary: '#22D3EE',
    secondary: '#38BDF8',
    thruster: '#00F0FF',
    lightning: '#67E8F9',
    hullLight: '#F1F5F9',
    hullDark: '#334155',
  },
  crimson_overdrive: {
    id: 'crimson_overdrive',
    primary: '#FB7185',
    secondary: '#F43F5E',
    thruster: '#FF4D6D',
    lightning: '#FDA4AF',
    hullLight: '#E2E8F0',
    hullDark: '#3F1D2B',
  },
  gold_prototype: {
    id: 'gold_prototype',
    primary: '#FBBF24',
    secondary: '#F59E0B',
    thruster: '#FDE047',
    lightning: '#FEF08A',
    hullLight: '#FEF3C7',
    hullDark: '#422006',
  },
  toxic_matrix: {
    id: 'toxic_matrix',
    primary: '#34D399',
    secondary: '#10B981',
    thruster: '#4ADE80',
    lightning: '#86EFAC',
    hullLight: '#ECFDF5',
    hullDark: '#143326',
  },
};

export const WING_DEFS: Record<WingModuleId, WingDef> = {
  vector_stabilizer: {
    id: 'vector_stabilizer',
    speedBonus: 0.12,
    attractBonus: 0,
    repulseBonus: 0,
    comboBonusSec: 0,
  },
  side_capacitor: {
    id: 'side_capacitor',
    speedBonus: 0,
    attractBonus: 0.15,
    repulseBonus: 0,
    comboBonusSec: 0,
  },
  thruster_fin: {
    id: 'thruster_fin',
    speedBonus: 0,
    attractBonus: 0,
    repulseBonus: 0.15,
    comboBonusSec: 0.6,
  },
};

export const DEFAULT_SHIP_CONFIG: ShipConfig = {
  chassis: 'interceptor',
  livery: 'cyber_cyan',
  wing: 'vector_stabilizer',
};

export const BASE_PLAYER_STATS: PlayerStats = {
  moveSpeedMult: 1,
  attractRadiusMult: 1,
  maxTetherOrbs: 4,
  projectileSpeedMult: 1,
  chainTargetsBonus: 0,
  orbBouncesBonus: 0,
  corruptionRateMult: 1,
  comboWindowBonus: 0,
  evoMagneticStorm: false,
  evoFireWake: false,
  evoSingularity: false,
};

export const BASE_PLAYER_SPEED = 430;
export const BASE_ATTRACT_RADIUS = 245;
export const BASE_PROJECTILE_SPEED = 1040;
export const BASE_COMBO_WINDOW = 4.2;
export const BASE_ORB_TARGET_COUNT = 12;

export const ALL_MODULE_IDS: ModuleId[] = [
  'tesla_coil',
  'plasma_thrusters',
  'repulse_nova',
  'ricochet_lens',
  'hyper_magnet',
  'purge_capacitor',
];

export const RARITY_COLORS: Record<UpgradeRarity, { border: string; badge: string; text: string }> = {
  standard: {
    border: '#38BDF8',
    badge: '#0C4A6E',
    text: '#7DD3FC',
  },
  overclock: {
    border: '#F59E0B',
    badge: '#78350F',
    text: '#FDE68A',
  },
  prototype: {
    border: '#F43F5E',
    badge: '#701A75',
    text: '#F9A8D4',
  },
};
