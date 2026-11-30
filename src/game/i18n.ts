import type {
  ChassisId,
  Language,
  LiveryId,
  ModuleId,
  UpgradeRarity,
  WingModuleId,
} from './types';

export const LANGUAGE_STORAGE_KEY = 'voltweave_lang_v1';

export interface TranslationPack {
  tagline: string;
  pressStart: string;
  hangarBtn: string;
  bestRecord: string;
  attractModeBadge: string;
  controlsHint: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  // HUD
  score: string;
  best: string;
  orbs: string;
  corruption: string;
  nodeSingular: string;
  nodePlural: string;
  wave: string;
  vitalityLabel: string;
  // Hangar
  hangarTitle: string;
  hangarSubtitle: string;
  chassisLabel: string;
  liveryLabel: string;
  wingLabel: string;
  closeHangar: string;
  launchFromHangar: string;
  statSpeed: string;
  statMagnet: string;
  statPower: string;
  statHull: string;
  // Evolution Terminal
  evoHeader: string;
  evoTitle: string;
  evoHint: string;
  evoInstall: string;
  evoBadgeMax: string;
  rarities: Record<UpgradeRarity, string>;
  // Modals
  pauseTitle: string;
  activeNodes: string;
  currentScore: string;
  resumeBtn: string;
  restartBtn: string;
  titleBtn: string;
  gameOverTitle: string;
  reasonVitality: string;
  reasonCorruption: string;
  newRecord: string;
  finalScore: string;
  bestScore: string;
  waveReached: string;
  maxCombo: string;
  playAgainBtn: string;
  // Callouts
  waveCallout: string;
  wavePurged: string;
  shieldCallout: string;
  arcCallout: string;
  overkillCallout: string;
  chainCallout: string;
  // Hangar items
  chassis: Record<ChassisId, { name: string; desc: string }>;
  liveries: Record<LiveryId, string>;
  wings: Record<WingModuleId, { name: string; bonus: string }>;
  // Modules
  modules: Record<
    ModuleId,
    {
      name: string;
      lv1: string;
      lv2: string;
      evoName: string;
      evoDesc: string;
    }
  >;
}

const FR: TranslationPack = {
  tagline: 'Attirez les orbes plasma, chargez le champ et pulvérisez l’essaim vectoriel.',
  pressStart: 'PRESS START · LANCER LA MISSION',
  hangarBtn: 'HANGAR VAISSEAU',
  bestRecord: 'HIGH SCORE',
  attractModeBadge: 'MODE DÉMO IA',
  controlsHint: 'Souris / ZQSD Piloter · Clic Gauche Attirer · Clic Droit / Espace Impulsion · P Pause · M Son',
  step1Title: '1. ATTIRER',
  step1Desc: 'Maintenir Clic Gauche',
  step2Title: '2. PROJETER',
  step2Desc: 'Clic Droit ou Espace',
  step3Title: '3. ÉVOLUER',
  step3Desc: 'Pylônes & Modules Niv. III',
  score: 'SCORE',
  best: 'RECORD',
  orbs: 'ORBES',
  corruption: 'CORRUPTION',
  nodeSingular: 'cible',
  nodePlural: 'cibles',
  wave: 'VAGUE',
  vitalityLabel: 'Boucliers',
  hangarTitle: 'HANGAR TACTIQUE',
  hangarSubtitle: 'CONFIGURATION CHÂSSIS & SYSTÈMES EMBARQUÉS',
  chassisLabel: 'CHÂSSIS',
  liveryLabel: 'LIVRÉE / PLASMA',
  wingLabel: 'MODULE D’AILE',
  closeHangar: 'RETOUR',
  launchFromHangar: 'LANCER LA MISSION',
  statSpeed: 'VITESSE',
  statMagnet: 'AIMANT',
  statPower: 'IMPULSION',
  statHull: 'COQUE',
  evoHeader: 'TERMINAL D’ÉVOLUTION ARCADE',
  evoTitle: 'CHOISISSEZ UNE AMÉLIORATION SYSTÈME',
  evoHint: 'TOUCHES 1 · 2 · 3',
  evoInstall: 'ÉQUIPER',
  evoBadgeMax: 'ÉVOLUTION NIV. III',
  rarities: {
    standard: 'STANDARD',
    overclock: 'OVERCLOCK',
    prototype: 'PROTOTYPE',
  },
  pauseTitle: 'SYSTÈME EN PAUSE',
  activeNodes: 'cibles actives',
  currentScore: 'SCORE ACTUEL',
  resumeBtn: 'REPRENDRE [P]',
  restartBtn: 'RELANCER [R]',
  titleBtn: 'ÉCRAN TITRE',
  gameOverTitle: 'GAME OVER',
  reasonVitality: 'COQUE VAISSEAU DÉTRUITE',
  reasonCorruption: 'SATURATION CRITIQUE DE L’ARÈNE',
  newRecord: 'NOUVEAU RECORD !',
  finalScore: 'SCORE FINAL',
  bestScore: 'MEILLEUR SCORE',
  waveReached: 'VAGUE ATTEINTE',
  maxCombo: 'COMBO MAX',
  playAgainBtn: 'REJOUER [R]',
  waveCallout: 'VAGUE',
  wavePurged: 'SECTEUR PURGÉ',
  shieldCallout: 'BLINDAGE',
  arcCallout: 'ARC',
  overkillCallout: 'OVERKILL!',
  chainCallout: 'CHAIN',
  chassis: {
    interceptor: {
      name: 'INTERCEPTOR MK-I',
      desc: 'Équilibré · Double réacteur · Ailes delta',
    },
    dreadnought: {
      name: 'HEAVY DREADNOUGHT',
      desc: 'Blindé (+1 HP) · Aimante +2 orbes · Plus lent',
    },
    phantom: {
      name: 'PHANTOM DART',
      desc: 'Ultra-rapide · Impulsion +30% · Coque légère (2 HP)',
    },
  },
  liveries: {
    cyber_cyan: 'Cyber-Cyan',
    crimson_overdrive: 'Crimson Overdrive',
    gold_prototype: 'Gold Prototype',
    toxic_matrix: 'Toxic Matrix',
  },
  wings: {
    vector_stabilizer: {
      name: 'Stabilisateur Vectoriel',
      bonus: '+12% vitesse de vol',
    },
    side_capacitor: {
      name: 'Condensateur Latéral',
      bonus: '+15% rayon d’attraction',
    },
    thruster_fin: {
      name: 'Aileron Réacteur',
      bonus: '+15% puissance d’impulsion & +0.6s combo',
    },
  },
  modules: {
    tesla_coil: {
      name: 'Bobine Tesla',
      lv1: '+1 cible par arc de pylône',
      lv2: '+2 cibles par arc de pylône',
      evoName: 'ORAGE MAGNÉTIQUE',
      evoDesc: 'Les orbes en orbite électrocutent les ennemis proches',
    },
    plasma_thrusters: {
      name: 'Propulseurs Plasma',
      lv1: '+15% vitesse & maniabilité',
      lv2: '+28% vitesse & esquive rapide',
      evoName: 'SILLAGE INCENDIAIRE',
      evoDesc: 'Laisse une traînée plasma brûlante derrière le vaisseau',
    },
    repulse_nova: {
      name: 'Impulsion Répulsive',
      lv1: '+22% vélocité des projectiles',
      lv2: '+40% vélocité & onde élargie',
      evoName: 'NOVA SINGULARITY',
      evoDesc: 'Crée un mini trou noir aspirant à l’impact des orbes',
    },
    ricochet_lens: {
      name: 'Lentille à Ricochet',
      lv1: '+1 rebond mural sur chaque orbe',
      lv2: '+2 rebonds muraux & perçage accru',
      evoName: 'PRISME PERPÉTUEL',
      evoDesc: '+3 rebonds & surtension à chaque ricochet',
    },
    hyper_magnet: {
      name: 'Aimant Hyper-Dense',
      lv1: '+1 orbe max & +12% portée',
      lv2: '+2 orbes max & +24% portée',
      evoName: 'PUITS GRAVITATIONNEL',
      evoDesc: '+4 orbes simultanés & capture quasi-instantanée',
    },
    purge_capacitor: {
      name: 'Condensateur de Purge',
      lv1: '-20% corruption & +0.8s combo',
      lv2: '-30% corruption & +1.4s combo',
      evoName: 'PURGE HARMONIQUE',
      evoDesc: 'Purge massive (-45%) et ralentissement de corruption',
    },
  },
};

const EN: TranslationPack = {
  tagline: 'Pull plasma orbs, charge the magnetic weave, and shatter the vector swarm.',
  pressStart: 'PRESS START · LAUNCH MISSION',
  hangarBtn: 'SHIP HANGAR',
  bestRecord: 'HIGH SCORE',
  attractModeBadge: 'AI ATTRACT MODE',
  controlsHint: 'Mouse / WASD Steer · Hold Left Click Attract · Right Click / Space Repulse · P Pause · M Audio',
  step1Title: '1. ATTRACT',
  step1Desc: 'Hold Left Click',
  step2Title: '2. REPULSE',
  step2Desc: 'Right Click or Space',
  step3Title: '3. EVOLVE',
  step3Desc: 'Obelisks & Lv. III Gear',
  score: 'SCORE',
  best: 'BEST',
  orbs: 'ORBS',
  corruption: 'CORRUPTION',
  nodeSingular: 'hostile',
  nodePlural: 'hostiles',
  wave: 'WAVE',
  vitalityLabel: 'Shields',
  hangarTitle: 'TACTICAL HANGAR',
  hangarSubtitle: 'CHASSIS CONFIGURATION & ONBOARD SYSTEMS',
  chassisLabel: 'CHASSIS',
  liveryLabel: 'LIVERY / PLASMA',
  wingLabel: 'WING MODULE',
  closeHangar: 'BACK',
  launchFromHangar: 'LAUNCH MISSION',
  statSpeed: 'SPEED',
  statMagnet: 'MAGNET',
  statPower: 'THRUST',
  statHull: 'ARMOR',
  evoHeader: 'ARCADE EVOLUTION TERMINAL',
  evoTitle: 'SELECT SYSTEM UPGRADE',
  evoHint: 'KEYS 1 · 2 · 3',
  evoInstall: 'EQUIP',
  evoBadgeMax: 'LV. III EVOLUTION',
  rarities: {
    standard: 'STANDARD',
    overclock: 'OVERCLOCK',
    prototype: 'PROTOTYPE',
  },
  pauseTitle: 'SYSTEM PAUSED',
  activeNodes: 'active hostiles',
  currentScore: 'CURRENT SCORE',
  resumeBtn: 'RESUME [P]',
  restartBtn: 'RESTART [R]',
  titleBtn: 'TITLE SCREEN',
  gameOverTitle: 'GAME OVER',
  reasonVitality: 'SHIP HULL DESTROYED',
  reasonCorruption: 'ARENA CORRUPTION SATURATED',
  newRecord: 'NEW HIGH SCORE!',
  finalScore: 'FINAL SCORE',
  bestScore: 'BEST SCORE',
  waveReached: 'WAVE REACHED',
  maxCombo: 'MAX COMBO',
  playAgainBtn: 'PLAY AGAIN [R]',
  waveCallout: 'WAVE',
  wavePurged: 'SECTOR CLEARED',
  shieldCallout: 'DEFLECTED',
  arcCallout: 'ARC',
  overkillCallout: 'OVERKILL!',
  chainCallout: 'CHAIN',
  chassis: {
    interceptor: {
      name: 'INTERCEPTOR MK-I',
      desc: 'Balanced · Twin thrusters · Delta wings',
    },
    dreadnought: {
      name: 'HEAVY DREADNOUGHT',
      desc: 'Armored (+1 HP) · +2 max orbs · Slower',
    },
    phantom: {
      name: 'PHANTOM DART',
      desc: 'Hyper-fast · +30% repulse speed · Light hull (2 HP)',
    },
  },
  liveries: {
    cyber_cyan: 'Cyber-Cyan',
    crimson_overdrive: 'Crimson Overdrive',
    gold_prototype: 'Gold Prototype',
    toxic_matrix: 'Toxic Matrix',
  },
  wings: {
    vector_stabilizer: {
      name: 'Vector Stabilizer',
      bonus: '+12% flight speed',
    },
    side_capacitor: {
      name: 'Lateral Capacitor',
      bonus: '+15% magnetic pull radius',
    },
    thruster_fin: {
      name: 'Afterburner Fin',
      bonus: '+15% projectile velocity & +0.6s combo',
    },
  },
  modules: {
    tesla_coil: {
      name: 'Tesla Coil',
      lv1: '+1 obelisk chain target',
      lv2: '+2 obelisk chain targets',
      evoName: 'MAGNETIC STORM',
      evoDesc: 'Orbiting tethered orbs zap nearby enemies on contact',
    },
    plasma_thrusters: {
      name: 'Plasma Thrusters',
      lv1: '+15% flight speed',
      lv2: '+28% flight speed',
      evoName: 'INCENDIARY WAKE',
      evoDesc: 'Leaves a burning plasma fire trail behind your ship',
    },
    repulse_nova: {
      name: 'Repulse Impulse',
      lv1: '+22% orb launch velocity',
      lv2: '+40% orb launch velocity',
      evoName: 'NOVA SINGULARITY',
      evoDesc: 'Orb impacts spawn a temporary gravity black hole',
    },
    ricochet_lens: {
      name: 'Ricochet Lens',
      lv1: '+1 wall bounce per orb',
      lv2: '+2 wall bounces per orb',
      evoName: 'PERPETUAL PRISM',
      evoDesc: '+3 wall bounces & overdrive energy retention',
    },
    hyper_magnet: {
      name: 'Hyper-Dense Magnet',
      lv1: '+1 max orb & +12% pull range',
      lv2: '+2 max orbs & +24% pull range',
      evoName: 'GRAVITY WELL',
      evoDesc: '+4 max orbs & rapid magnetic capture',
    },
    purge_capacitor: {
      name: 'Purge Capacitor',
      lv1: '-20% corruption & +0.8s combo',
      lv2: '-30% corruption & +1.4s combo',
      evoName: 'HARMONIC PURGE',
      evoDesc: 'Massive purge (-45%) & slower corruption buildup',
    },
  },
};

const ES: TranslationPack = {
  tagline: 'Atrae orbes de plasma, carga el campo y destruye el enjambre vectorial.',
  pressStart: 'PRESS START · INICIAR MISIÓN',
  hangarBtn: 'HANGAR NAVE',
  bestRecord: 'RÉCORD',
  attractModeBadge: 'MODO DEMO IA',
  controlsHint: 'Ratón / WASD Pilotar · Clic Izq Atraer · Clic Der / Espacio Impulso · P Pausa · M Audio',
  step1Title: '1. ATRAER',
  step1Desc: 'Mantener Clic Izq.',
  step2Title: '2. PROYECTAR',
  step2Desc: 'Clic Der. o Espacio',
  step3Title: '3. EVOLUCIONAR',
  step3Desc: 'Obeliscos y Niv. III',
  score: 'PUNTOS',
  best: 'RÉCORD',
  orbs: 'ORBES',
  corruption: 'CORRUPCIÓN',
  nodeSingular: 'enemigo',
  nodePlural: 'enemigos',
  wave: 'OLEADA',
  vitalityLabel: 'Escudos',
  hangarTitle: 'HANGAR TÁCTICO',
  hangarSubtitle: 'CONFIGURACIÓN DE CHASIS Y SISTEMAS',
  chassisLabel: 'CHASIS',
  liveryLabel: 'PINTURA / PLASMA',
  wingLabel: 'MÓDULO DE ALA',
  closeHangar: 'VOLVER',
  launchFromHangar: 'INICIAR MISIÓN',
  statSpeed: 'VELOCIDAD',
  statMagnet: 'IMÁN',
  statPower: 'IMPULSO',
  statHull: 'BLINDAJE',
  evoHeader: 'TERMINAL DE EVOLUCIÓN ARCADE',
  evoTitle: 'ELIGE UNA MEJORA DEL SISTEMA',
  evoHint: 'TECLAS 1 · 2 · 3',
  evoInstall: 'EQUIPAR',
  evoBadgeMax: 'EVOLUCIÓN NIV. III',
  rarities: {
    standard: 'ESTÁNDAR',
    overclock: 'OVERCLOCK',
    prototype: 'PROTOTIPO',
  },
  pauseTitle: 'SISTEMA EN PAUSA',
  activeNodes: 'objetivos activos',
  currentScore: 'PUNTUACIÓN ACTUAL',
  resumeBtn: 'REANUDAR [P]',
  restartBtn: 'REINICIAR [R]',
  titleBtn: 'MENÚ PRINCIPAL',
  gameOverTitle: 'GAME OVER',
  reasonVitality: 'NAVE DESTRUIDA',
  reasonCorruption: 'SATURACIÓN CRÍTICA DE LA ARENA',
  newRecord: '¡NUEVO RÉCORD!',
  finalScore: 'PUNTUACIÓN FINAL',
  bestScore: 'MEJOR PUNTUACIÓN',
  waveReached: 'OLEADA ALCANZADA',
  maxCombo: 'COMBO MÁX.',
  playAgainBtn: 'JUGAR DE NUEVO [R]',
  waveCallout: 'OLEADA',
  wavePurged: 'SECTOR PURGADO',
  shieldCallout: 'ESCUDO',
  arcCallout: 'ARCO',
  overkillCallout: '¡OVERKILL!',
  chainCallout: 'CADENA',
  chassis: {
    interceptor: {
      name: 'INTERCEPTOR MK-I',
      desc: 'Equilibrado · Doble reactor · Alas delta',
    },
    dreadnought: {
      name: 'HEAVY DREADNOUGHT',
      desc: 'Blindado (+1 HP) · +2 orbes máx. · Más lento',
    },
    phantom: {
      name: 'PHANTOM DART',
      desc: 'Ultrarrápido · Impulso +30% · Casco ligero (2 HP)',
    },
  },
  liveries: {
    cyber_cyan: 'Cyber-Cyan',
    crimson_overdrive: 'Crimson Overdrive',
    gold_prototype: 'Gold Prototype',
    toxic_matrix: 'Toxic Matrix',
  },
  wings: {
    vector_stabilizer: {
      name: 'Estabilizador Vectorial',
      bonus: '+12% velocidad de vuelo',
    },
    side_capacitor: {
      name: 'Condensador Lateral',
      bonus: '+15% radio de atracción',
    },
    thruster_fin: {
      name: 'Aleta de Postcombustión',
      bonus: '+15% velocidad de disparo y +0.6s combo',
    },
  },
  modules: {
    tesla_coil: {
      name: 'Bobina Tesla',
      lv1: '+1 objetivo por arco de obelisco',
      lv2: '+2 objetivos por arco de obelisco',
      evoName: 'TORMENTA MAGNÉTICA',
      evoDesc: 'Los orbes en órbita electrocutan enemigos cercanos',
    },
    plasma_thrusters: {
      name: 'Propulsores Plasma',
      lv1: '+15% velocidad de vuelo',
      lv2: '+28% velocidad de vuelo',
      evoName: 'ESTELA INCENDIARIA',
      evoDesc: 'Deja una estela de plasma ardiente tras la nave',
    },
    repulse_nova: {
      name: 'Impulso Repulsivo',
      lv1: '+22% velocidad de proyectiles',
      lv2: '+40% velocidad de proyectiles',
      evoName: 'NOVA SINGULARIDAD',
      evoDesc: 'Los impactos crean un agujero negro temporal',
    },
    ricochet_lens: {
      name: 'Lente de Rebote',
      lv1: '+1 rebote en muro por orbe',
      lv2: '+2 rebotes en muro por orbe',
      evoName: 'PRISMA PERPETUO',
      evoDesc: '+3 rebotes y conservación de energía',
    },
    hyper_magnet: {
      name: 'Imán Hiperdenso',
      lv1: '+1 orbe máx. y +12% alcance',
      lv2: '+2 orbes máx. y +24% alcance',
      evoName: 'POZO GRAVITACIONAL',
      evoDesc: '+4 orbes simultáneos y captura instantánea',
    },
    purge_capacitor: {
      name: 'Condensador de Purga',
      lv1: '-20% corrupción y +0.8s combo',
      lv2: '-30% corrupción y +1.4s combo',
      evoName: 'PURGA ARMÓNICA',
      evoDesc: 'Purga masiva (-45%) y menor ritmo de corrupción',
    },
  },
};

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  fr: FR,
  en: EN,
  es: ES,
};

export function loadSavedLanguage(): Language {
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (raw === 'fr' || raw === 'en' || raw === 'es') return raw;
  } catch {
    // Ignore storage access errors
  }
  return 'fr';
}

export function saveLanguage(lang: Language): void {
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage access errors
  }
}
