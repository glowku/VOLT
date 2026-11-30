import { createSpriteAtlas, getShipSprite, type SpriteAtlas } from './assets';
import { AudioEngine } from './audio';
import {
  ARENA_HEIGHT,
  ARENA_PADDING,
  ARENA_WIDTH,
  BASE_ATTRACT_RADIUS,
  BASE_ORB_TARGET_COUNT,
  BASE_PLAYER_SPEED,
  BASE_PLAYER_STATS,
  BASE_PROJECTILE_SPEED,
  DEFAULT_SHIP_CONFIG,
  HIGH_SCORE_STORAGE_KEY,
  LIVERY_PALETTES,
  PALETTE,
  SHIP_CONFIG_STORAGE_KEY,
} from './constants';
import { ElasticGrid } from './grid';
import { TRANSLATIONS } from './i18n';
import {
  applyModuleUpgrade,
  buildUpgradeChoices,
  buildWavePlan,
  calculateKillScore,
  clamp,
  clampDt,
  computeCorruptionDelta,
  computeInitialShipStats,
  computeLaunchVelocities,
  createArenaPylons,
  distSq,
  findChainTargets,
  getComboDuration,
  isShieldBlocked,
  normalizeAngle,
} from './math';
import { ParticleSystem } from './particles';
import type {
  ConductivePylon,
  CorruptedNode,
  EnergyOrb,
  EquippedModules,
  FireWakeNode,
  FloatingCallout,
  GameState,
  HostileWave,
  HudSnapshot,
  Language,
  ModuleChoiceItem,
  ModuleId,
  NodeKind,
  PlayerCore,
  PlayerStats,
  RunPhase,
  ShipConfig,
  SingularityZone,
} from './types';

type HudListener = (snapshot: HudSnapshot) => void;

interface Star {
  x: number;
  y: number;
  depth: number; // 0.25, 0.55, 0.9
  size: number;
  alpha: number;
}

export class VoltweaveEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: SpriteAtlas;
  private grid = new ElasticGrid();
  private particles = new ParticleSystem();
  readonly audio = new AudioEngine();

  private onHudChange: HudListener;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp = 0;

  private stars: Star[] = [];

  // Viewport transform cache
  private viewWidth = 1280;
  private viewHeight = 720;
  private dpr = 1;
  private scale = 1;
  private offsetX = 0;
  private offsetY = 0;

  // Game state & customization
  private gameState: GameState = 'title';
  private phase: RunPhase = 'combat';
  private phaseTimer = 0;
  private language: Language = 'fr';
  private shipConfig: ShipConfig = { ...DEFAULT_SHIP_CONFIG };
  private equippedModules: EquippedModules = {};

  private score = 0;
  private bestScore = 0;
  private isNewRecord = false;
  private combo = 0;
  private maxCombo = 0;
  private comboTimer = 0;
  private wave = 1;
  private corruption = 0;
  private defeatReason: 'vitality' | 'corruption' | null = null;

  private stats: PlayerStats = { ...BASE_PLAYER_STATS };
  private upgradeChoices: ModuleChoiceItem[] = [];

  // Juice & Timing
  private hitstopTimer = 0;
  private trauma = 0;
  private shakeDirX = 0;
  private shakeDirY = 0;
  private chromaFlash = 0;
  private worldTime = 0;
  private fireWakeSpawnTimer = 0;

  // Attract Mode AI timer
  private attractAiTimer = 0;
  private attractAiHold = false;
  private attractAiTargetX = ARENA_WIDTH / 2;
  private attractAiTargetY = ARENA_HEIGHT / 2;

  // Entities
  private nextEntityId = 1;
  private player: PlayerCore;
  private orbs: EnergyOrb[] = [];
  private nodes: CorruptedNode[] = [];
  private pylons: ConductivePylon[] = [];
  private hostileWaves: HostileWave[] = [];
  private singularities: SingularityZone[] = [];
  private fireWake: FireWakeNode[] = [];
  private callouts: FloatingCallout[] = [];

  // Input state
  private keysPressed = new Set<string>();
  private pointerWorldX = ARENA_WIDTH / 2 + 120;
  private pointerWorldY = ARENA_HEIGHT / 2;
  private pointerActive = false;
  private leftMouseDown = false;
  private hudSyncCounter = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudChange: HudListener,
    initialLanguage: Language,
    autostart = false
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D context unavailable');
    this.ctx = context;
    this.onHudChange = onHudChange;
    this.language = initialLanguage;
    this.atlas = createSpriteAtlas();
    this.bestScore = this.loadBestScore();
    this.shipConfig = this.loadShipConfig();

    this.initStars();
    this.player = this.createInitialPlayer();
    this.pylons = createArenaPylons();
    this.seedAttractDemo();

    this.bindEvents();
    this.updateCanvasSize();

    if (autostart) {
      this.startNewRun();
    } else {
      this.syncBodyDataset();
      this.emitHudSnapshot();
    }

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private initStars(): void {
    const depths = [0.22, 0.5, 0.85];
    this.stars = Array.from({ length: 84 }, (_, idx) => {
      const depth = depths[idx % depths.length];
      return {
        x: Math.random() * ARENA_WIDTH,
        y: Math.random() * ARENA_HEIGHT,
        depth,
        size: depth > 0.7 ? 2.2 : depth > 0.4 ? 1.6 : 1.1,
        alpha: 0.2 + depth * 0.55,
      };
    });
  }

  private loadBestScore(): number {
    try {
      const raw = window.localStorage.getItem(HIGH_SCORE_STORAGE_KEY);
      const parsed = raw ? Number.parseInt(raw, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  }

  private saveBestScore(val: number): void {
    try {
      window.localStorage.setItem(HIGH_SCORE_STORAGE_KEY, String(Math.round(val)));
    } catch {
      // Ignore storage errors
    }
  }

  private loadShipConfig(): ShipConfig {
    try {
      const raw = window.localStorage.getItem(SHIP_CONFIG_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SHIP_CONFIG };
      const parsed = JSON.parse(raw) as Partial<ShipConfig>;
      return {
        chassis:
          parsed.chassis === 'dreadnought' || parsed.chassis === 'phantom'
            ? parsed.chassis
            : 'interceptor',
        livery:
          parsed.livery === 'crimson_overdrive' ||
          parsed.livery === 'gold_prototype' ||
          parsed.livery === 'toxic_matrix'
            ? parsed.livery
            : 'cyber_cyan',
        wing:
          parsed.wing === 'side_capacitor' || parsed.wing === 'thruster_fin'
            ? parsed.wing
            : 'vector_stabilizer',
      };
    } catch {
      return { ...DEFAULT_SHIP_CONFIG };
    }
  }

  private saveShipConfig(config: ShipConfig): void {
    try {
      window.localStorage.setItem(SHIP_CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage errors
    }
  }

  setLanguage(lang: Language): void {
    this.language = lang;
  }

  setShipConfig(config: ShipConfig): void {
    this.shipConfig = { ...config };
    this.saveShipConfig(this.shipConfig);
    if (this.gameState === 'title') {
      const init = computeInitialShipStats(this.shipConfig);
      this.stats = init.stats;
      this.player.radius = init.radius;
      this.player.maxHp = init.maxHp;
      this.player.hp = init.maxHp;
    }
    this.emitHudSnapshot();
  }

  private createInitialPlayer(): PlayerCore {
    const init = computeInitialShipStats(this.shipConfig);
    return {
      x: ARENA_WIDTH / 2,
      y: ARENA_HEIGHT / 2,
      vx: 0,
      vy: 0,
      radius: init.radius,
      hp: init.maxHp,
      maxHp: init.maxHp,
      invulnTimer: 0,
      repulseCooldown: 0,
      repulseFlash: 0,
      attractActive: false,
      aimAngle: 0,
      shipAngle: 0,
      bankAmount: 0,
      ringRotation: 0,
      shieldFlash: 0,
    };
  }

  private seedAttractDemo(): void {
    this.orbs = [];
    this.nodes = [];
    this.hostileWaves = [];
    this.singularities = [];
    this.fireWake = [];
    this.callouts = [];
    this.particles.clear();
    this.grid.reset();

    const init = computeInitialShipStats(this.shipConfig);
    this.stats = init.stats;
    this.player = this.createInitialPlayer();
    this.player.x = ARENA_WIDTH / 2;
    this.player.y = 210;
    this.pylons = createArenaPylons();

    for (let i = 0; i < 10; i++) {
      this.spawnOneOrb(i);
    }
    this.spawnAttractTargets();
  }

  private spawnAttractTargets(): void {
    const kinds: NodeKind[] = ['drifter', 'skirmisher', 'drifter', 'bastion', 'accumulator'];
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      const x = clamp(ARENA_WIDTH / 2 + Math.cos(angle) * 340, 90, ARENA_WIDTH - 90);
      const y = clamp(240 + Math.sin(angle) * 155, 85, ARENA_HEIGHT - 160);
      this.nodes.push(this.createNode(kinds[i], x, y));
    }
  }

  private syncBodyDataset(): void {
    document.body.dataset.state = this.gameState;
    document.body.dataset.phase = this.phase;
  }

  private emitHudSnapshot(): void {
    const tetheredCount = this.orbs.filter((o) => o.state === 'tethered').length;
    const livingNodes = this.nodes.filter((n) => !n.dying).length;
    const comboWindow = getComboDuration(this.stats);
    this.onHudChange({
      gameState: this.gameState,
      phase: this.phase,
      score: Math.round(this.score),
      bestScore: Math.round(this.bestScore),
      isNewRecord: this.isNewRecord,
      combo: this.combo,
      maxCombo: this.maxCombo,
      comboRatio: this.combo > 0 ? clamp(this.comboTimer / comboWindow, 0, 1) : 0,
      wave: this.wave,
      nodesRemaining: livingNodes,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      corruption: Math.round(this.corruption),
      tetheredCount,
      maxTetherOrbs: this.stats.maxTetherOrbs,
      muted: this.audio.muted,
      ambientEnabled: this.audio.ambientEnabled,
      upgradeChoices: this.upgradeChoices,
      equippedModules: { ...this.equippedModules },
      shipConfig: { ...this.shipConfig },
      defeatReason: this.defeatReason,
    });
  }

  startNewRun(): void {
    this.audio.unlock();
    this.gameState = 'playing';
    this.phase = 'combat';
    this.phaseTimer = 0;
    this.score = 0;
    this.isNewRecord = false;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboTimer = 0;
    this.wave = 1;
    this.corruption = 0;
    this.defeatReason = null;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.chromaFlash = 0;

    const init = computeInitialShipStats(this.shipConfig);
    this.stats = init.stats;
    this.equippedModules = {};
    this.upgradeChoices = [];

    this.keysPressed.clear();
    this.leftMouseDown = false;

    this.player = this.createInitialPlayer();
    this.pylons = createArenaPylons();
    this.hostileWaves = [];
    this.singularities = [];
    this.fireWake = [];
    this.callouts = [];
    this.particles.clear();
    this.grid.reset();
    this.spawnInitialOrbs();
    this.spawnWave(1);

    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  togglePause(): void {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
      this.keysPressed.clear();
      this.leftMouseDown = false;
      this.audio.silenceLoops();
      this.syncBodyDataset();
      this.emitHudSnapshot();
      this.render();
    } else if (this.gameState === 'paused') {
      this.gameState = 'playing';
      this.lastTimestamp = performance.now();
      this.syncBodyDataset();
      this.emitHudSnapshot();
    }
  }

  returnToTitle(): void {
    this.gameState = 'title';
    this.phase = 'combat';
    this.keysPressed.clear();
    this.leftMouseDown = false;
    this.audio.silenceLoops();
    this.seedAttractDemo();
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  toggleMute(): void {
    this.audio.unlock();
    this.audio.setMuted(!this.audio.muted);
    this.emitHudSnapshot();
  }

  toggleAmbient(): void {
    this.audio.unlock();
    this.audio.setAmbient(!this.audio.ambientEnabled);
    this.emitHudSnapshot();
  }

  selectUpgrade(id: ModuleId): void {
    if (this.gameState !== 'playing' || this.phase !== 'modifier_choice') return;
    this.audio.unlock();
    const res = applyModuleUpgrade(this.stats, this.equippedModules, id, this.corruption);
    this.stats = res.stats;
    this.equippedModules = res.equipped;
    this.corruption = res.nextCorruption;
    this.upgradeChoices = [];

    this.wave += 1;
    this.phase = 'combat';
    this.spawnWave(this.wave);
    this.audio.playWaveClear();
    this.grid.applyImpulse(this.player.x, this.player.y, 420, 260);
    this.particles.spawnDoubleRing(this.player.x, this.player.y, 190, PALETTE.cyanCore);

    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  private spawnInitialOrbs(): void {
    this.orbs = [];
    for (let i = 0; i < BASE_ORB_TARGET_COUNT; i++) {
      this.spawnOneOrb(i);
    }
  }

  private spawnOneOrb(indexHint = 0): void {
    const pad = ARENA_PADDING + 52;
    const angle = (indexHint / BASE_ORB_TARGET_COUNT) * Math.PI * 2 + Math.random() * 0.4;
    const rx = ARENA_WIDTH / 2 + Math.cos(angle) * (160 + Math.random() * 340);
    const ry = ARENA_HEIGHT / 2 + Math.sin(angle) * (120 + Math.random() * 190);
    const x = clamp(rx, pad, ARENA_WIDTH - pad);
    const y = clamp(ry, pad, ARENA_HEIGHT - pad);
    const driftA = Math.random() * Math.PI * 2;
    this.orbs.push({
      id: this.nextEntityId++,
      x,
      y,
      vx: Math.cos(driftA) * 32,
      vy: Math.sin(driftA) * 32,
      radius: 10,
      state: 'idle',
      charge: 0,
      bouncesLeft: 1 + this.stats.orbBouncesBonus,
      projectileTimer: 0,
      orbitAngle: Math.random() * Math.PI * 2,
      hitFlash: 0,
      hitNodeIds: [],
      zapCooldown: 0,
    });
  }

  private spawnWave(waveNum: number): void {
    const plan = buildWavePlan(waveNum, { x: this.player.x, y: this.player.y });
    this.nodes = plan.map((item) => this.createNode(item.kind, item.x, item.y));
    this.hostileWaves = [];
    this.singularities = [];

    while (this.orbs.length < BASE_ORB_TARGET_COUNT) {
      this.spawnOneOrb(this.orbs.length);
    }

    const t = TRANSLATIONS[this.language];
    this.spawnCallout(
      ARENA_WIDTH / 2,
      ARENA_HEIGHT / 2 - 76,
      `${t.waveCallout} ${waveNum}`,
      PALETTE.porcelain,
      1.35
    );
  }

  private createNode(kind: NodeKind, x: number, y: number): CorruptedNode {
    const isHeavy = kind === 'bastion' || kind === 'accumulator';
    const radius = kind === 'skirmisher' ? 16 : kind === 'drifter' ? 18 : 22;
    const maxHp = isHeavy ? 2 : 1;
    const facingAngle = Math.atan2(this.player.y - y, this.player.x - x);

    return {
      id: this.nextEntityId++,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius,
      hp: maxHp,
      maxHp,
      facingAngle,
      stateTimer: 1.2 + Math.random() * 1.8,
      telegraphTimer: 0,
      telegraphMax: kind === 'accumulator' ? 0.72 : 0.38,
      hitFlash: 0,
      koTimer: 0,
      dying: false,
      spawnScale: 0.15,
      animPhase: Math.random() * 10,
    };
  }

  private spawnCallout(x: number, y: number, text: string, color: string, scale = 1): void {
    this.callouts.push({
      id: this.nextEntityId++,
      x,
      y,
      vy: -48,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      scale,
    });
  }

  // Input & Resize
  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);

    this.resizeObserver = new ResizeObserver(() => this.updateCanvasSize());
    if (this.canvas.parentElement) {
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      this.resizeObserver.observe(this.canvas);
    }
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);

    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);

    this.resizeObserver?.disconnect();
    this.audio.silenceLoops();
  }

  private updateCanvasSize(): void {
    const parent = this.canvas.parentElement;
    const cssW = Math.max(320, parent ? parent.clientWidth : window.innerWidth);
    const cssH = Math.max(240, parent ? parent.clientHeight : window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.viewWidth = cssW;
    this.viewHeight = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);

    const padMargin = 18;
    const availW = Math.max(200, cssW - padMargin * 2);
    const availH = Math.max(200, cssH - padMargin * 2);
    this.scale = Math.min(availW / ARENA_WIDTH, availH / ARENA_HEIGHT);
    this.offsetX = (cssW - ARENA_WIDTH * this.scale) / 2;
    this.offsetY = (cssH - ARENA_HEIGHT * this.scale) / 2;
    if (this.gameState === 'paused' || this.gameState === 'gameover') {
      this.render();
    }
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: clamp((sx - this.offsetX) / this.scale, 0, ARENA_WIDTH),
      y: clamp((sy - this.offsetY) / this.scale, 0, ARENA_HEIGHT),
    };
  }

  private handleContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private handleMouseMove = (e: MouseEvent): void => {
    const world = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = world.x;
    this.pointerWorldY = world.y;
    this.pointerActive = true;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    this.audio.unlock();
    const world = this.screenToWorld(e.clientX, e.clientY);
    this.pointerWorldX = world.x;
    this.pointerWorldY = world.y;
    this.pointerActive = true;

    if (this.gameState !== 'playing' || this.phase === 'modifier_choice') return;

    if (e.button === 0) {
      this.leftMouseDown = true;
    } else if (e.button === 2) {
      this.triggerRepulse(false);
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) {
      this.leftMouseDown = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;

    if (this.gameState === 'title') {
      // Allow starting only if no Hangar dialog is intercepting or on Space/Enter when title focused
      if (document.body.dataset.hangar === 'open') return;
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.startNewRun();
      } else if (code === 'KeyM') {
        this.toggleMute();
      }
      return;
    }

    if (this.gameState === 'gameover') {
      if (code === 'KeyR' || code === 'Space' || code === 'Enter') {
        e.preventDefault();
        this.startNewRun();
      } else if (code === 'KeyM') {
        this.toggleMute();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (!e.repeat && (this.gameState === 'playing' || this.gameState === 'paused')) {
        e.preventDefault();
        this.togglePause();
      }
      return;
    }

    if (code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if (code === 'KeyR' && !e.repeat && (this.gameState === 'playing' || this.gameState === 'paused')) {
      e.preventDefault();
      this.startNewRun();
      return;
    }

    if (this.gameState !== 'playing') return;

    if (this.phase === 'modifier_choice' && !e.repeat) {
      if (code === 'Digit1' && this.upgradeChoices[0]) {
        this.selectUpgrade(this.upgradeChoices[0].id);
      } else if (code === 'Digit2' && this.upgradeChoices[1]) {
        this.selectUpgrade(this.upgradeChoices[1].id);
      } else if (code === 'Digit3' && this.upgradeChoices[2]) {
        this.selectUpgrade(this.upgradeChoices[2].id);
      }
      return;
    }

    if (code === 'Space' && !e.repeat) {
      e.preventDefault();
      this.audio.unlock();
      this.triggerRepulse(false);
      return;
    }

    this.keysPressed.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysPressed.delete(e.code);
  };

  private handleWindowBlur = (): void => {
    this.keysPressed.clear();
    this.leftMouseDown = false;
    this.audio.updateAttractHum(false, 0);
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.keysPressed.clear();
      this.leftMouseDown = false;
      this.audio.updateAttractHum(false, 0);
    }
  };

  // Main Loop
  private loop = (timestamp: number): void => {
    const rawDt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;
    const dt = clampDt(rawDt);

    if (this.gameState === 'title') {
      if (document.body.dataset.hangar !== 'open') {
        this.worldTime += dt;
        this.updateAttractDemo(dt);
        this.render();
      }
    } else if (this.gameState === 'playing') {
      this.worldTime += dt;
      this.updatePlaying(dt);
      this.render();
    }

    this.rafId = requestAnimationFrame(this.loop);
  };

  // Real Autonomous AI Attract Mode behind Title Screen!
  private updateAttractDemo(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 2.4);
    this.chromaFlash = Math.max(0, this.chromaFlash - dt * 4);
    this.player.repulseFlash = Math.max(0, this.player.repulseFlash - dt * 4);
    this.player.invulnTimer = 10; // Invulnerable in Attract Mode

    // Respawn attract targets so action never dries up
    const alive = this.nodes.filter((n) => !n.dying).length;
    if (alive < 3) {
      this.spawnAttractTargets();
    }
    while (this.orbs.length < 10) {
      this.spawnOneOrb(this.orbs.length);
    }

    // AI pilot decisions
    this.attractAiTimer -= dt;
    const tethered = this.orbs.filter((o) => o.state === 'tethered');
    const nearestNode = this.nodes.find((n) => !n.dying);
    const nearestOrb = this.orbs.find((o) => o.state === 'idle');

    if (this.attractAiTimer <= 0) {
      if (tethered.length >= 2 && nearestNode) {
        // Aim at enemy and fire!
        this.player.aimAngle = Math.atan2(nearestNode.y - this.player.y, nearestNode.x - this.player.x);
        this.triggerRepulse(true);
        this.attractAiHold = false;
        this.attractAiTimer = 0.55;
      } else {
        this.attractAiHold = true;
        if (nearestOrb) {
          this.attractAiTargetX = clamp(nearestOrb.x, 140, ARENA_WIDTH - 140);
          this.attractAiTargetY = clamp(nearestOrb.y, 90, 320);
        } else {
          this.attractAiTargetX = ARENA_WIDTH / 2 + Math.cos(this.worldTime) * 180;
          this.attractAiTargetY = 200 + Math.sin(this.worldTime * 1.3) * 80;
        }
        this.attractAiTimer = 0.45;
      }
    }

    // Steer AI ship smoothly in upper-mid arena
    const dx = this.attractAiTargetX - this.player.x;
    const dy = this.attractAiTargetY - this.player.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = dist > 16 ? Math.min(340, dist * 4.5) : 0;
    const targetVx = (dx / dist) * speed;
    const targetVy = (dy / dist) * speed;
    this.player.vx += (targetVx - this.player.vx) * Math.min(1, dt * 8);
    this.player.vy += (targetVy - this.player.vy) * Math.min(1, dt * 8);
    this.player.x = clamp(this.player.x + this.player.vx * dt, 90, ARENA_WIDTH - 90);
    this.player.y = clamp(this.player.y + this.player.vy * dt, 80, 330);

    const desiredAngle = nearestNode
      ? Math.atan2(nearestNode.y - this.player.y, nearestNode.x - this.player.x)
      : Math.atan2(this.player.vy, this.player.vx);
    const angleDelta = normalizeAngle(desiredAngle - this.player.shipAngle);
    this.player.shipAngle = normalizeAngle(this.player.shipAngle + angleDelta * Math.min(1, dt * 8));
    this.player.bankAmount += (clamp(angleDelta * 1.8, -1, 1) - this.player.bankAmount) * Math.min(1, dt * 10);
    this.player.aimAngle = this.player.shipAngle;
    this.player.attractActive = this.attractAiHold;
    this.leftMouseDown = this.attractAiHold;

    this.updateOrbs(dt, true);
    this.updatePylons(dt);
    this.updateNodes(dt, true);
    this.updateCallouts(dt);
    this.particles.update(dt);
    this.grid.update(dt);
  }

  private updatePlaying(dt: number): void {
    this.trauma = Math.max(0, this.trauma - dt * 2.3);
    this.chromaFlash = Math.max(0, this.chromaFlash - dt * 5.5);
    this.player.repulseFlash = Math.max(0, this.player.repulseFlash - dt * 4);
    this.player.shieldFlash = Math.max(0, this.player.shieldFlash - dt * 3);

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.particles.update(dt * 0.35);
      this.grid.update(dt * 0.45);
      return;
    }

    if (this.phase === 'modifier_choice') {
      this.audio.updateAttractHum(false, 0);
      this.particles.update(dt);
      this.grid.update(dt);
      return;
    }

    if (this.phase === 'wave_clear_delay') {
      this.phaseTimer -= dt;
      this.particles.update(dt);
      this.grid.update(dt);
      this.updateCallouts(dt);
      if (this.phaseTimer <= 0) {
        this.openModifierChoice();
      }
      return;
    }

    this.updatePlayer(dt);
    this.updateOrbs(dt, false);
    this.updatePylons(dt);
    this.updateNodes(dt, false);
    this.updateHostileWaves(dt);
    this.updateSingularities(dt);
    this.updateFireWake(dt);
    this.updateCallouts(dt);
    this.particles.update(dt);
    this.grid.update(dt);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }

    const corrDelta = computeCorruptionDelta(this.nodes, this.stats, dt);
    this.corruption = clamp(this.corruption + corrDelta, 0, 100);
    if (this.corruption >= 100) {
      this.triggerGameOver('corruption');
      return;
    }

    const livingNodes = this.nodes.filter((n) => !n.dying).length;
    if (livingNodes === 0 && this.nodes.every((n) => n.koTimer <= 0)) {
      this.phase = 'wave_clear_delay';
      this.phaseTimer = 0.48;
      this.audio.updateAttractHum(false, 0);
      this.audio.playWaveClear();
      this.corruption = clamp(this.corruption - 12, 0, 100);
      const t = TRANSLATIONS[this.language];
      this.spawnCallout(
        ARENA_WIDTH / 2,
        ARENA_HEIGHT / 2 - 42,
        `${t.waveCallout} ${this.wave} · ${t.wavePurged}`,
        PALETTE.emeraldSafe,
        1.25
      );
      this.syncBodyDataset();
      this.emitHudSnapshot();
      return;
    }

    this.hudSyncCounter++;
    if (this.hudSyncCounter >= 8) {
      this.hudSyncCounter = 0;
      this.emitHudSnapshot();
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    const pal = LIVERY_PALETTES[this.shipConfig.livery];
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.repulseCooldown = Math.max(0, p.repulseCooldown - dt);
    p.ringRotation += dt * (this.leftMouseDown ? 4.2 : 1.6);

    let kx = 0;
    let ky = 0;
    if (this.keysPressed.has('KeyA') || this.keysPressed.has('KeyQ') || this.keysPressed.has('ArrowLeft')) kx -= 1;
    if (this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight')) kx += 1;
    if (this.keysPressed.has('KeyW') || this.keysPressed.has('KeyZ') || this.keysPressed.has('ArrowUp')) ky -= 1;
    if (this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown')) ky += 1;

    const maxSpeed = BASE_PLAYER_SPEED * this.stats.moveSpeedMult;

    if (kx !== 0 || ky !== 0) {
      const len = Math.hypot(kx, ky);
      const targetVx = (kx / len) * maxSpeed;
      const targetVy = (ky / len) * maxSpeed;
      const accel = Math.min(1, dt * 16);
      p.vx += (targetVx - p.vx) * accel;
      p.vy += (targetVy - p.vy) * accel;
    } else if (this.pointerActive) {
      const dx = this.pointerWorldX - p.x;
      const dy = this.pointerWorldY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 10) {
        const desiredSpeed = Math.min(maxSpeed, dist * 7.5);
        const targetVx = (dx / dist) * desiredSpeed;
        const targetVy = (dy / dist) * desiredSpeed;
        const accel = Math.min(1, dt * 13);
        p.vx += (targetVx - p.vx) * accel;
        p.vy += (targetVy - p.vy) * accel;
      } else {
        p.vx *= Math.pow(0.001, dt);
        p.vy *= Math.pow(0.001, dt);
      }
    } else {
      p.vx *= Math.pow(0.001, dt);
      p.vy *= Math.pow(0.001, dt);
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const pad = ARENA_PADDING + p.radius + 2;
    p.x = clamp(p.x, pad, ARENA_WIDTH - pad);
    p.y = clamp(p.y, pad, ARENA_HEIGHT - pad);

    // Aim & smooth ship banking rotation
    const aimDx = this.pointerWorldX - p.x;
    const aimDy = this.pointerWorldY - p.y;
    const speed = Math.hypot(p.vx, p.vy);
    if (aimDx * aimDx + aimDy * aimDy > 18 * 18) {
      p.aimAngle = Math.atan2(aimDy, aimDx);
    } else if (speed > 40) {
      p.aimAngle = Math.atan2(p.vy, p.vx);
    }

    const angleDelta = normalizeAngle(p.aimAngle - p.shipAngle);
    p.shipAngle = normalizeAngle(p.shipAngle + angleDelta * Math.min(1, dt * 15));
    const targetBank = clamp(angleDelta * 2.2, -1, 1);
    p.bankAmount += (targetBank - p.bankAmount) * Math.min(1, dt * 12);

    // Exhaust particles proportional to speed
    if (speed > 75 && Math.random() < Math.min(0.85, speed / 380)) {
      const backX = p.x - Math.cos(p.shipAngle) * 20;
      const backY = p.y - Math.sin(p.shipAngle) * 20;
      this.particles.spawnDirectional(
        backX,
        backY,
        p.shipAngle + Math.PI,
        0.45,
        1,
        pal.thruster,
        'cyan',
        60,
        140
      );
    }

    // Lv.3 Evolution: Sillage Incendiaire (Fire Wake)
    if (this.stats.evoFireWake && speed > 130) {
      this.fireWakeSpawnTimer -= dt;
      if (this.fireWakeSpawnTimer <= 0) {
        this.fireWakeSpawnTimer = 0.07;
        this.fireWake.push({
          x: p.x - Math.cos(p.shipAngle) * 18,
          y: p.y - Math.sin(p.shipAngle) * 18,
          life: 1.15,
          maxLife: 1.15,
          radius: 22,
        });
      }
    }

    p.attractActive = this.leftMouseDown;
  }

  private triggerRepulse(isAttractDemo: boolean): void {
    const p = this.player;
    if (p.repulseCooldown > 0) return;
    p.repulseCooldown = 0.16;
    p.repulseFlash = 1;

    const pal = LIVERY_PALETTES[this.shipConfig.livery];
    const tethered = this.orbs.filter((o) => o.state === 'tethered');
    const launchSpeed = BASE_PROJECTILE_SPEED * this.stats.projectileSpeedMult;

    if (tethered.length > 0) {
      const velocities = computeLaunchVelocities(tethered, p.x, p.y, p.aimAngle, launchSpeed);
      tethered.forEach((orb, idx) => {
        orb.state = 'projectile';
        orb.vx = velocities[idx].x;
        orb.vy = velocities[idx].y;
        orb.charge = 1;
        orb.bouncesLeft = 1 + this.stats.orbBouncesBonus;
        orb.projectileTimer = 1.15;
        orb.hitNodeIds = [];
      });

      this.particles.spawnDirectional(
        p.x + Math.cos(p.aimAngle) * 24,
        p.y + Math.sin(p.aimAngle) * 24,
        p.aimAngle,
        0.75,
        16 + tethered.length * 3,
        PALETTE.amberCharge,
        'amber',
        260,
        640
      );
      this.addTrauma(0.18 + tethered.length * 0.03, Math.cos(p.aimAngle), Math.sin(p.aimAngle));
    }

    // Elastic grid crater impulse on repulse
    this.grid.applyImpulse(p.x, p.y, tethered.length > 0 ? 520 : 280, 220);

    const pulseRadius = 165;
    for (const orb of this.orbs) {
      if (orb.state !== 'idle') continue;
      const d2 = distSq(p.x, p.y, orb.x, orb.y);
      if (d2 < pulseRadius * pulseRadius && d2 > 1) {
        const d = Math.sqrt(d2);
        const push = 440 * (1 - d / pulseRadius);
        orb.vx += ((orb.x - p.x) / d) * push;
        orb.vy += ((orb.y - p.y) / d) * push;
      }
    }

    this.particles.spawnDoubleRing(p.x, p.y, 138, tethered.length > 0 ? PALETTE.amberCharge : pal.primary);
    if (!isAttractDemo) {
      this.audio.playRepulse(tethered.length);
    }
  }

  private addTrauma(amount: number, dirX = 0, dirY = 0): void {
    this.trauma = Math.min(1, this.trauma + amount);
    this.shakeDirX = dirX;
    this.shakeDirY = dirY;
  }

  private updateOrbs(dt: number, isAttractDemo: boolean): void {
    const p = this.player;
    const pal = LIVERY_PALETTES[this.shipConfig.livery];
    const attractRadius = BASE_ATTRACT_RADIUS * this.stats.attractRadiusMult;
    const attractRadiusSq = attractRadius * attractRadius;

    let tetheredCount = 0;
    for (const o of this.orbs) {
      if (o.state === 'tethered') tetheredCount++;
    }

    if (this.leftMouseDown && tetheredCount < this.stats.maxTetherOrbs) {
      const candidates = this.orbs
        .filter((o) => o.state === 'idle' && distSq(p.x, p.y, o.x, o.y) <= attractRadiusSq)
        .sort((a, b) => distSq(p.x, p.y, a.x, a.y) - distSq(p.x, p.y, b.x, b.y));

      for (const orb of candidates) {
        if (tetheredCount >= this.stats.maxTetherOrbs) break;
        orb.state = 'tethered';
        orb.orbitAngle = Math.atan2(orb.y - p.y, orb.x - p.x);
        orb.charge = 0.25;
        tetheredCount++;
        if (!isAttractDemo) this.audio.playOrbLatch(tetheredCount);
        this.particles.spawnBurst(orb.x, orb.y, 5, pal.lightning, 'cyan', 60, 180, 2.5, 0.25);
      }
    }

    if (!this.leftMouseDown) {
      for (const orb of this.orbs) {
        if (orb.state === 'tethered') {
          orb.state = 'idle';
          orb.charge = 0;
        }
      }
      tetheredCount = 0;
    }

    if (!isAttractDemo) {
      this.audio.updateAttractHum(this.leftMouseDown && tetheredCount > 0, tetheredCount);
    }

    let tetherIdx = 0;
    for (const orb of this.orbs) {
      orb.hitFlash = Math.max(0, orb.hitFlash - dt * 5);
      orb.zapCooldown = Math.max(0, orb.zapCooldown - dt);

      if (orb.state === 'tethered') {
        orb.charge = Math.min(1, orb.charge + dt * 4.5);
        orb.orbitAngle += dt * 3.5;
        const targetAngle = orb.orbitAngle + (tetherIdx * Math.PI * 2) / Math.max(1, tetheredCount);
        const orbitDist = 54 + (tetherIdx % 2) * 14;
        const tx = p.x + Math.cos(targetAngle) * orbitDist;
        const ty = p.y + Math.sin(targetAngle) * orbitDist;
        const spring = 14;
        orb.vx = (tx - orb.x) * spring;
        orb.vy = (ty - orb.y) * spring;
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        tetherIdx++;

        // Lv.3 Evolution: Orage Magnétique (orbiting orbs zap nearby enemies!)
        if (!isAttractDemo && this.stats.evoMagneticStorm && orb.zapCooldown <= 0) {
          const targets = findChainTargets(orb.x, orb.y, this.nodes, 1, 135);
          if (targets.length > 0) {
            orb.zapCooldown = 0.45;
            const target = targets[0];
            this.particles.spawnArc(orb.x, orb.y, target.x, target.y, pal.lightning, 0.2);
            this.audio.playChainArc(1);
            this.damageNode(target, 1, target.x - orb.x, target.y - orb.y, true, false);
          }
        }
      } else if (orb.state === 'projectile') {
        orb.projectileTimer -= dt;
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;

        if (Math.random() < 0.7) {
          this.particles.spawnBurst(orb.x, orb.y, 1, PALETTE.amberBright, 'amber', 15, 65, 2.4, 0.18);
        }

        const bounced = this.bounceOrbWalls(orb, ARENA_PADDING + orb.radius);
        if (bounced) {
          if (orb.bouncesLeft > 0) {
            orb.bouncesLeft -= 1;
            orb.hitNodeIds = [];
            this.particles.spawnBurst(orb.x, orb.y, 6, PALETTE.amberCharge, 'amber', 80, 220, 2.5, 0.22);
            this.grid.applyImpulse(orb.x, orb.y, 200, 120);
          } else {
            orb.state = 'idle';
            orb.charge = 0;
            orb.vx *= 0.25;
            orb.vy *= 0.25;
          }
        }

        if (orb.projectileTimer <= 0) {
          orb.state = 'idle';
          orb.charge = 0;
          orb.vx *= 0.25;
          orb.vy *= 0.25;
        }
      } else {
        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;
        const damp = Math.pow(0.45, dt);
        orb.vx *= damp;
        orb.vy *= damp;
        const spd = Math.hypot(orb.vx, orb.vy);
        if (spd < 20) {
          const a = Math.atan2(orb.vy, orb.vx) + (Math.random() - 0.5) * 0.2;
          orb.vx += Math.cos(a) * 14 * dt;
          orb.vy += Math.sin(a) * 14 * dt;
        }
        this.bounceOrbWalls(orb, ARENA_PADDING + orb.radius);
      }
    }

    // Projectile collisions
    for (const orb of this.orbs) {
      if (orb.state !== 'projectile') continue;

      for (const pylon of this.pylons) {
        if (pylon.cooldown > 0) continue;
        const rSum = orb.radius + pylon.radius;
        if (distSq(orb.x, orb.y, pylon.x, pylon.y) <= rSum * rSum) {
          this.triggerPylonRelay(pylon, isAttractDemo);
          break;
        }
      }

      for (const node of this.nodes) {
        if (node.dying || orb.hitNodeIds.includes(node.id)) continue;
        const rSum = orb.radius + node.radius;
        if (distSq(orb.x, orb.y, node.x, node.y) <= rSum * rSum) {
          orb.hitNodeIds.push(node.id);

          if (node.kind === 'bastion' && isShieldBlocked(node.facingAngle, orb.vx, orb.vy)) {
            const nx = Math.cos(node.facingAngle);
            const ny = Math.sin(node.facingAngle);
            const dot = orb.vx * nx + orb.vy * ny;
            orb.vx = (orb.vx - 2 * dot * nx) * 0.85;
            orb.vy = (orb.vy - 2 * dot * ny) * 0.85;
            orb.hitFlash = 1;
            node.hitFlash = 0.6;
            this.particles.spawnBurst(orb.x, orb.y, 10, PALETTE.shieldCeramic, 'none', 120, 320, 2.8, 0.26);
            if (!isAttractDemo) {
              this.audio.playShieldDeflect();
              this.spawnCallout(node.x, node.y - 24, TRANSLATIONS[this.language].shieldCallout, PALETTE.shieldCeramic, 0.8);
            }
          } else {
            this.damageNode(node, 1, orb.vx, orb.vy, false, isAttractDemo);

            // Lv.3 Evolution: Nova Singularity
            if (!isAttractDemo && this.stats.evoSingularity && this.singularities.length < 3) {
              this.singularities.push({
                id: this.nextEntityId++,
                x: orb.x,
                y: orb.y,
                radius: 155,
                life: 1.05,
                maxLife: 1.05,
                detonated: false,
              });
            }

            orb.vx *= 0.86;
            orb.vy *= 0.86;
          }
        }
      }
    }
  }

  private bounceOrbWalls(orb: EnergyOrb, minMargin: number): boolean {
    let hit = false;
    const maxX = ARENA_WIDTH - minMargin;
    const maxY = ARENA_HEIGHT - minMargin;
    if (orb.x < minMargin) {
      orb.x = minMargin;
      orb.vx = Math.abs(orb.vx);
      hit = true;
    } else if (orb.x > maxX) {
      orb.x = maxX;
      orb.vx = -Math.abs(orb.vx);
      hit = true;
    }
    if (orb.y < minMargin) {
      orb.y = minMargin;
      orb.vy = Math.abs(orb.vy);
      hit = true;
    } else if (orb.y > maxY) {
      orb.y = maxY;
      orb.vy = -Math.abs(orb.vy);
      hit = true;
    }
    return hit;
  }

  private triggerPylonRelay(pylon: ConductivePylon, isAttractDemo: boolean): void {
    pylon.cooldown = 1.05;
    pylon.pulseFlash = 1;
    const maxTargets = 3 + this.stats.chainTargetsBonus;
    const targets = findChainTargets(pylon.x, pylon.y, this.nodes, maxTargets, 370);
    const pal = LIVERY_PALETTES[this.shipConfig.livery];

    this.grid.applyImpulse(pylon.x, pylon.y, 460, 240);
    this.particles.spawnDoubleRing(pylon.x, pylon.y, 105, pal.lightning);
    this.particles.spawnBurst(pylon.x, pylon.y, 14, pal.lightning, 'cyan', 120, 340, 3, 0.3);

    if (targets.length > 0) {
      if (!isAttractDemo) this.audio.playChainArc(targets.length);
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.addTrauma(0.26, 0, 0);

      for (const target of targets) {
        this.particles.spawnArc(pylon.x, pylon.y, target.x, target.y, pal.lightning, 0.28);
        const dx = target.x - pylon.x;
        const dy = target.y - pylon.y;
        this.damageNode(target, 1, dx * 3, dy * 3, true, isAttractDemo);
      }

      if (!isAttractDemo && targets.length >= 2) {
        this.spawnCallout(
          pylon.x,
          pylon.y - 30,
          `${TRANSLATIONS[this.language].arcCallout} x${targets.length}`,
          pal.lightning,
          1.15
        );
      }
    } else if (!isAttractDemo) {
      this.audio.playChainArc(1);
    }
  }

  private damageNode(
    node: CorruptedNode,
    amount: number,
    impX: number,
    impY: number,
    isChain: boolean,
    isAttractDemo: boolean
  ): void {
    node.hp -= amount;
    node.hitFlash = 1;

    const impLen = Math.hypot(impX, impY) || 1;
    const kx = (impX / impLen) * 260;
    const ky = (impY / impLen) * 260;
    node.vx += kx;
    node.vy += ky;

    if (node.hp <= 0) {
      node.dying = true;
      node.koTimer = 0.26;

      const color = node.kind === 'accumulator' ? PALETTE.violetAcc : PALETTE.coralDanger;
      const glow = node.kind === 'accumulator' ? 'violet' : 'coral';

      // Elastic grid explosion crater + spinning metallic debris + double shockwave
      this.grid.applyImpulse(node.x, node.y, node.kind === 'accumulator' ? 680 : 440, 210);
      this.particles.spawnBurst(node.x, node.y, 18, color, glow, 140, 480, 3.6, 0.44);
      this.particles.spawnDebris(node.x, node.y, 7, node.kind === 'bastion' ? '#94A3B8' : color);
      this.particles.spawnDoubleRing(node.x, node.y, 88, color);

      if (!isAttractDemo) {
        this.combo += 1;
        if (this.combo > this.maxCombo) this.maxCombo = this.combo;
        this.comboTimer = getComboDuration(this.stats);

        const basePts =
          node.kind === 'accumulator' ? 200 : node.kind === 'bastion' ? 160 : node.kind === 'skirmisher' ? 130 : 100;
        const gained = calculateKillScore(basePts, this.combo, isChain);
        this.score += gained;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          this.isNewRecord = true;
          this.saveBestScore(this.bestScore);
        }

        const purgeAmt = node.kind === 'accumulator' ? 9 : 4.5;
        this.corruption = clamp(this.corruption - purgeAmt, 0, 100);

        this.hitstopTimer = Math.max(this.hitstopTimer, isChain || this.combo >= 4 ? 0.048 : 0.034);
        this.addTrauma(node.kind === 'accumulator' ? 0.36 : 0.22, impX / impLen, impY / impLen);
        if (this.combo >= 4 || node.kind === 'accumulator') {
          this.chromaFlash = 1;
        }
        this.audio.playKill(this.combo);

        const t = TRANSLATIONS[this.language];
        const label =
          this.combo >= 6
            ? `${t.overkillCallout} +${gained}`
            : this.combo >= 3
              ? `${t.chainCallout} x${this.combo}! +${gained}`
              : `+${gained}`;
        this.spawnCallout(node.x, node.y - 18, label, this.combo >= 4 ? PALETTE.amberBright : PALETTE.porcelain, 1);
      }

      if (node.kind === 'accumulator') {
        const neighbors = findChainTargets(node.x, node.y, this.nodes, 2, 190);
        for (const nb of neighbors) {
          this.particles.spawnArc(node.x, node.y, nb.x, nb.y, PALETTE.violetAcc, 0.24);
          this.damageNode(nb, 1, nb.x - node.x, nb.y - node.y, true, isAttractDemo);
        }
      }
    } else {
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.024);
      this.addTrauma(0.12, impX / impLen, impY / impLen);
      this.particles.spawnBurst(node.x, node.y, 8, PALETTE.porcelain, 'none', 100, 260, 2.8, 0.24);
      if (!isAttractDemo) this.audio.playShieldDeflect();
    }
  }

  private updatePylons(dt: number): void {
    for (const pylon of this.pylons) {
      pylon.cooldown = Math.max(0, pylon.cooldown - dt);
      pylon.pulseFlash = Math.max(0, pylon.pulseFlash - dt * 3);
      pylon.rotation += dt * (pylon.cooldown > 0 ? 2.4 : 0.65);
    }
  }

  private updateNodes(dt: number, isAttractDemo: boolean): void {
    const p = this.player;

    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      n.hitFlash = Math.max(0, n.hitFlash - dt * 6);
      n.spawnScale = Math.min(1, n.spawnScale + dt * 4.5);
      n.animPhase += dt * 9;

      if (n.dying) {
        n.koTimer -= dt;
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.vx *= Math.pow(0.04, dt);
        n.vy *= Math.pow(0.04, dt);
        if (n.koTimer <= 0) {
          this.nodes.splice(i, 1);
        }
        continue;
      }

      const dx = p.x - n.x;
      const dy = p.y - n.y;
      const dist = Math.hypot(dx, dy) || 1;
      const dirX = dx / dist;
      const dirY = dy / dist;

      if (n.kind === 'drifter') {
        const speed = (isAttractDemo ? 40 : 72 + this.wave * 4);
        const perpX = -dirY;
        const perpY = dirX;
        const weave = Math.sin(this.worldTime * 2.2 + n.id) * 32;
        n.vx += (dirX * speed + perpX * weave - n.vx) * Math.min(1, dt * 4);
        n.vy += (dirY * speed + perpY * weave - n.vy) * Math.min(1, dt * 4);
        n.facingAngle = Math.atan2(n.vy, n.vx);
      } else if (n.kind === 'skirmisher') {
        if (n.telegraphTimer > 0) {
          n.telegraphTimer -= dt;
          n.vx *= Math.pow(0.02, dt);
          n.vy *= Math.pow(0.02, dt);
          n.facingAngle = Math.atan2(dy, dx);
          if (n.telegraphTimer <= 0) {
            n.vx = Math.cos(n.facingAngle) * 430;
            n.vy = Math.sin(n.facingAngle) * 430;
            n.stateTimer = 2.4 + Math.random() * 1.1;
            this.particles.spawnDirectional(n.x, n.y, n.facingAngle + Math.PI, 0.5, 8, PALETTE.coralDanger, 'coral', 90, 220);
          }
        } else {
          n.stateTimer -= dt;
          if (!isAttractDemo && n.stateTimer <= 0 && dist < 440) {
            n.telegraphTimer = n.telegraphMax;
            this.audio.playTelegraph();
          } else {
            const orbitSign = n.id % 2 === 0 ? 1 : -1;
            const perpX = -dirY * orbitSign;
            const perpY = dirX * orbitSign;
            const radialPush = dist > 260 ? 85 : dist < 170 ? -60 : 15;
            const tx = dirX * radialPush + perpX * 145;
            const ty = dirY * radialPush + perpY * 145;
            n.vx += (tx - n.vx) * Math.min(1, dt * 4.5);
            n.vy += (ty - n.vy) * Math.min(1, dt * 4.5);
            n.facingAngle = Math.atan2(n.vy, n.vx);
          }
        }
      } else if (n.kind === 'bastion') {
        const targetAngle = Math.atan2(dy, dx);
        const diff = normalizeAngle(targetAngle - n.facingAngle);
        n.facingAngle = normalizeAngle(n.facingAngle + clamp(diff, -dt * 1.45, dt * 1.45));
        const speed = (isAttractDemo ? 28 : 52 + this.wave * 2.5);
        n.vx += (Math.cos(n.facingAngle) * speed - n.vx) * Math.min(1, dt * 3);
        n.vy += (Math.sin(n.facingAngle) * speed - n.vy) * Math.min(1, dt * 3);
      } else if (n.kind === 'accumulator') {
        const cx = ARENA_WIDTH / 2;
        const cy = ARENA_HEIGHT / 2;
        const toCenterX = cx - n.x;
        const toCenterY = cy - n.y;
        const cDist = Math.hypot(toCenterX, toCenterY) || 1;
        if (cDist > 260) {
          n.vx += ((toCenterX / cDist) * 50 - n.vx) * Math.min(1, dt * 2.5);
          n.vy += ((toCenterY / cDist) * 50 - n.vy) * Math.min(1, dt * 2.5);
        } else {
          n.vx *= Math.pow(0.15, dt);
          n.vy *= Math.pow(0.15, dt);
        }

        if (!isAttractDemo) {
          if (n.telegraphTimer > 0) {
            n.telegraphTimer -= dt;
            if (n.telegraphTimer <= 0) {
              this.hostileWaves.push({
                id: this.nextEntityId++,
                x: n.x,
                y: n.y,
                radius: 24,
                maxRadius: 245,
                speed: 270,
                alpha: 1,
                hitPlayer: false,
              });
              this.grid.applyImpulse(n.x, n.y, 400, 220);
              this.particles.spawnBurst(n.x, n.y, 12, PALETTE.violetAcc, 'violet', 120, 300, 3, 0.35);
              n.stateTimer = Math.max(2.6, 3.8 - this.wave * 0.08);
            }
          } else {
            n.stateTimer -= dt;
            if (n.stateTimer <= 0) {
              n.telegraphTimer = n.telegraphMax;
              this.audio.playTelegraph();
            }
          }
        }
      }

      n.x += n.vx * dt;
      n.y += n.vy * dt;

      const margin = ARENA_PADDING + n.radius;
      if (n.x < margin) {
        n.x = margin;
        n.vx = Math.abs(n.vx);
      } else if (n.x > ARENA_WIDTH - margin) {
        n.x = ARENA_WIDTH - margin;
        n.vx = -Math.abs(n.vx);
      }
      if (n.y < margin) {
        n.y = margin;
        n.vy = Math.abs(n.vy);
      } else if (n.y > ARENA_HEIGHT - margin) {
        n.y = ARENA_HEIGHT - margin;
        n.vy = -Math.abs(n.vy);
      }

      if (!isAttractDemo && p.invulnTimer <= 0) {
        const hitR = p.radius + n.radius - 3;
        if (distSq(p.x, p.y, n.x, n.y) <= hitR * hitR) {
          this.damagePlayer(n.x, n.y);
          n.vx -= dirX * 260;
          n.vy -= dirY * 260;
        }
      }
    }
  }

  private updateHostileWaves(dt: number): void {
    const p = this.player;
    for (let i = this.hostileWaves.length - 1; i >= 0; i--) {
      const hw = this.hostileWaves[i];
      hw.radius += hw.speed * dt;
      hw.alpha = clamp(1 - hw.radius / hw.maxRadius, 0, 1);

      if (!hw.hitPlayer && p.invulnTimer <= 0) {
        const d = Math.hypot(p.x - hw.x, p.y - hw.y);
        if (Math.abs(d - hw.radius) <= p.radius + 6) {
          hw.hitPlayer = true;
          this.damagePlayer(hw.x, hw.y);
        }
      }

      if (hw.radius >= hw.maxRadius) {
        this.hostileWaves.splice(i, 1);
      }
    }
  }

  private updateSingularities(dt: number): void {
    for (let i = this.singularities.length - 1; i >= 0; i--) {
      const s = this.singularities[i];
      s.life -= dt;
      this.grid.applyImpulse(s.x, s.y, -110 * dt * 60, s.radius);

      // Pull enemies inward
      for (const n of this.nodes) {
        if (n.dying) continue;
        const dx = s.x - n.x;
        const dy = s.y - n.y;
        const d = Math.hypot(dx, dy);
        if (d < s.radius && d > 8) {
          n.vx += (dx / d) * 620 * dt;
          n.vy += (dy / d) * 620 * dt;
        }
      }

      if (s.life <= 0) {
        // Detonate singularity
        this.grid.applyImpulse(s.x, s.y, 700, 260);
        this.particles.spawnDoubleRing(s.x, s.y, s.radius, PALETTE.violetAcc);
        this.particles.spawnBurst(s.x, s.y, 20, PALETTE.violetAcc, 'violet', 140, 420, 3.6, 0.45);
        const targets = findChainTargets(s.x, s.y, this.nodes, 4, s.radius);
        for (const t of targets) {
          this.damageNode(t, 1, t.x - s.x, t.y - s.y, true, false);
        }
        this.singularities.splice(i, 1);
      }
    }
  }

  private updateFireWake(dt: number): void {
    for (let i = this.fireWake.length - 1; i >= 0; i--) {
      const fw = this.fireWake[i];
      fw.life -= dt;
      if (fw.life <= 0) {
        this.fireWake.splice(i, 1);
        continue;
      }

      for (const n of this.nodes) {
        if (n.dying || n.hitFlash > 0.2) continue;
        const rSum = fw.radius + n.radius;
        if (distSq(fw.x, fw.y, n.x, n.y) <= rSum * rSum) {
          this.damageNode(n, 1, n.x - fw.x, n.y - fw.y, true, false);
          fw.life = 0;
          break;
        }
      }
    }
  }

  private damagePlayer(sourceX: number, sourceY: number): void {
    const p = this.player;
    p.hp = Math.max(0, p.hp - 1);
    p.invulnTimer = 1.2;
    p.shieldFlash = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.hitstopTimer = 0.065;
    this.chromaFlash = 1;

    const dx = p.x - sourceX;
    const dy = p.y - sourceY;
    const len = Math.hypot(dx, dy) || 1;
    this.addTrauma(0.75, dx / len, dy / len);
    p.vx += (dx / len) * 380;
    p.vy += (dy / len) * 380;

    this.grid.applyImpulse(p.x, p.y, 580, 260);
    this.particles.spawnBurst(p.x, p.y, 24, PALETTE.coralDanger, 'coral', 140, 480, 4, 0.48);
    this.particles.spawnDoubleRing(p.x, p.y, 140, PALETTE.coralDanger);
    this.audio.playPlayerHit();
    this.emitHudSnapshot();

    if (p.hp <= 0) {
      this.triggerGameOver('vitality');
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y += c.vy * dt;
      c.vy *= Math.pow(0.15, dt);
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  private openModifierChoice(): void {
    this.phase = 'modifier_choice';
    this.leftMouseDown = false;
    this.keysPressed.clear();
    this.upgradeChoices = buildUpgradeChoices(this.equippedModules);
    this.syncBodyDataset();
    this.emitHudSnapshot();
  }

  private triggerGameOver(reason: 'vitality' | 'corruption'): void {
    this.gameState = 'gameover';
    this.defeatReason = reason;
    this.keysPressed.clear();
    this.leftMouseDown = false;
    this.audio.silenceLoops();
    this.audio.playGameOver();
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.isNewRecord = true;
      this.saveBestScore(this.bestScore);
    }
    this.syncBodyDataset();
    this.emitHudSnapshot();
    this.render();
  }

  // Rendering
  private render(): void {
    const ctx = this.ctx;
    const pal = LIVERY_PALETTES[this.shipConfig.livery];
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    ctx.fillStyle = PALETTE.bgDeep;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Directional + trauma² screen shake
    const shakeMag = this.trauma * this.trauma * 15;
    const shakeX =
      shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag * 0.7 + this.shakeDirX * shakeMag * 0.5 : 0;
    const shakeY =
      shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag * 0.7 + this.shakeDirY * shakeMag * 0.5 : 0;

    ctx.translate(this.offsetX + shakeX, this.offsetY + shakeY);
    ctx.scale(this.scale, this.scale);

    // Arena interior clip
    ctx.save();
    ctx.beginPath();
    ctx.rect(ARENA_PADDING, ARENA_PADDING, ARENA_WIDTH - ARENA_PADDING * 2, ARENA_HEIGHT - ARENA_PADDING * 2);
    ctx.clip();

    ctx.fillStyle = PALETTE.bgArena;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    // 3-depth parallax starfield
    this.renderParallaxStars(ctx);

    // Elastic spring-mass gravity grid
    this.grid.render(ctx, pal.primary);

    // Fire wake (Lv.3 Plasma Thrusters)
    this.renderFireWake(ctx);

    // Magnetic attraction field & aim line
    if (this.gameState !== 'title') {
      this.renderMagneticField(ctx, pal.primary);
    }

    // Singularities (Lv.3 Repulse Nova)
    this.renderSingularities(ctx);

    // Obelisk Pylons
    this.renderPylons(ctx, pal.lightning);

    // Hostile Shockwaves
    this.renderHostileWaves(ctx);

    // Jagged Lightning Tethers
    this.renderLightningTethers(ctx, pal.lightning);

    // Energy Orbs
    this.renderOrbs(ctx);

    // Corrupted Enemies
    this.renderNodes(ctx);

    // Detailed Banking Player Ship
    this.renderPlayerShip(ctx, pal.thruster, pal.primary);

    // Pooled Debris, Shockwaves, Lightning Bolts, Particles
    this.renderParticlesAndFx(ctx);

    // Pixel Score Popups
    this.renderCallouts(ctx);

    // Chromatic aberration edge flash on heavy impacts
    if (this.chromaFlash > 0.05) {
      ctx.strokeStyle = `rgba(244, 63, 94, ${(this.chromaFlash * 0.45).toFixed(3)})`;
      ctx.lineWidth = 10;
      ctx.strokeRect(ARENA_PADDING + 4, ARENA_PADDING + 4, ARENA_WIDTH - ARENA_PADDING * 2 - 8, ARENA_HEIGHT - ARENA_PADDING * 2 - 8);
      ctx.strokeStyle = `rgba(34, 211, 238, ${(this.chromaFlash * 0.45).toFixed(3)})`;
      ctx.strokeRect(ARENA_PADDING + 8, ARENA_PADDING + 8, ARENA_WIDTH - ARENA_PADDING * 2 - 16, ARENA_HEIGHT - ARENA_PADDING * 2 - 16);
    }

    // Corruption danger edge warning
    if (this.gameState === 'playing' && this.corruption > 55) {
      const intensity = ((this.corruption - 55) / 45) * 0.34;
      ctx.strokeStyle = `rgba(244, 63, 94, ${intensity.toFixed(3)})`;
      ctx.lineWidth = 18;
      ctx.strokeRect(ARENA_PADDING + 9, ARENA_PADDING + 9, ARENA_WIDTH - ARENA_PADDING * 2 - 18, ARENA_HEIGHT - ARENA_PADDING * 2 - 18);
    }

    ctx.restore();

    // Space Station Metallic Bulkhead Frame + Corner Blinking Beacons
    ctx.drawImage(this.atlas.arenaFrame, 0, 0);
    this.renderCornerBeacons(ctx, pal.primary);

    ctx.restore();
  }

  private renderParallaxStars(ctx: CanvasRenderingContext2D): void {
    const px = this.player.x - ARENA_WIDTH / 2;
    const py = this.player.y - ARENA_HEIGHT / 2;
    ctx.save();
    for (const s of this.stars) {
      const sx = ((s.x - px * s.depth * 0.09) % ARENA_WIDTH + ARENA_WIDTH) % ARENA_WIDTH;
      const sy = ((s.y - py * s.depth * 0.09) % ARENA_HEIGHT + ARENA_HEIGHT) % ARENA_HEIGHT;
      ctx.globalAlpha = s.alpha;
      ctx.fillStyle = s.depth > 0.7 ? '#BAE6FD' : '#94A3B8';
      ctx.fillRect(sx, sy, s.size, s.size);
    }
    ctx.restore();
  }

  private renderCornerBeacons(ctx: CanvasRenderingContext2D, accent: string): void {
    const blink = Math.floor(this.worldTime * 3) % 2 === 0;
    const beaconColor = this.corruption > 65 ? PALETTE.coralDanger : blink ? accent : '#475569';
    const positions = [
      [28, 28],
      [ARENA_WIDTH - 28, 28],
      [28, ARENA_HEIGHT - 28],
      [ARENA_WIDTH - 28, ARENA_HEIGHT - 28],
    ];
    ctx.save();
    ctx.fillStyle = beaconColor;
    for (const [bx, by] of positions) {
      ctx.fillRect(bx - 4, by - 4, 8, 8);
    }
    ctx.restore();
  }

  private renderFireWake(ctx: CanvasRenderingContext2D): void {
    if (this.fireWake.length === 0) return;
    ctx.save();
    for (const fw of this.fireWake) {
      const alpha = clamp(fw.life / fw.maxLife, 0, 1);
      ctx.globalAlpha = alpha * 0.7;
      ctx.drawImage(this.atlas.glowAmber, fw.x - fw.radius * 1.4, fw.y - fw.radius * 1.4, fw.radius * 2.8, fw.radius * 2.8);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(fw.x, fw.y, fw.radius * 0.45 * alpha, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private renderSingularities(ctx: CanvasRenderingContext2D): void {
    if (this.singularities.length === 0) return;
    ctx.save();
    for (const s of this.singularities) {
      const t = clamp(s.life / s.maxLife, 0, 1);
      ctx.translate(s.x, s.y);
      ctx.drawImage(this.atlas.glowViolet, -s.radius * 0.65, -s.radius * 0.65, s.radius * 1.3, s.radius * 1.3);
      ctx.strokeStyle = PALETTE.violetAcc;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * (0.3 + 0.5 * t), this.worldTime * 8, this.worldTime * 8 + Math.PI * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#05070C';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);
    }
    ctx.restore();
  }

  private renderMagneticField(ctx: CanvasRenderingContext2D, accent: string): void {
    const p = this.player;
    const radius = BASE_ATTRACT_RADIUS * this.stats.attractRadiusMult;

    ctx.save();
    ctx.strokeStyle = this.leftMouseDown ? accent : 'rgba(148, 163, 184, 0.14)';
    ctx.globalAlpha = this.leftMouseDown ? 0.55 : 1;
    ctx.lineWidth = this.leftMouseDown ? 2 : 1;
    ctx.setLineDash([8, 10]);
    ctx.lineDashOffset = -this.worldTime * (this.leftMouseDown ? 55 : 14);
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const hasTethered = this.orbs.some((o) => o.state === 'tethered');
    if (hasTethered) {
      const aimLen = 200;
      const ax = p.x + Math.cos(p.aimAngle) * 32;
      const ay = p.y + Math.sin(p.aimAngle) * 32;
      const bx = p.x + Math.cos(p.aimAngle) * aimLen;
      const by = p.y + Math.sin(p.aimAngle) * aimLen;

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PALETTE.amberBright;
      ctx.fillRect(bx - 3, by - 3, 6, 6);
    }
    ctx.restore();
  }

  private drawJaggedBolt(
    ctx: CanvasRenderingContext2D,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    seed: number,
    color: string
  ): void {
    const segs = 6;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const jitter = Math.sin(seed + i * 17 + this.worldTime * 48) * 9;
      const perpX = -(by - ay) * 0.08;
      const perpY = (bx - ax) * 0.08;
      const norm = Math.hypot(perpX, perpY) || 1;
      ctx.lineTo(
        ax + (bx - ax) * t + (perpX / norm) * jitter,
        ay + (by - ay) * t + (perpY / norm) * jitter
      );
    }
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private renderLightningTethers(ctx: CanvasRenderingContext2D, boltColor: string): void {
    const tethered = this.orbs.filter((o) => o.state === 'tethered');
    if (tethered.length === 0) return;

    const p = this.player;
    ctx.save();
    for (let i = 0; i < tethered.length; i++) {
      const orb = tethered[i];
      this.drawJaggedBolt(ctx, p.x, p.y, orb.x, orb.y, orb.id * 11, boltColor);
    }
    if (tethered.length >= 2) {
      for (let i = 0; i < tethered.length; i++) {
        const a = tethered[i];
        const b = tethered[(i + 1) % tethered.length];
        this.drawJaggedBolt(ctx, a.x, a.y, b.x, b.y, a.id * 7, PALETTE.amberBright);
      }
    }
    ctx.restore();
  }

  private renderPylons(ctx: CanvasRenderingContext2D, boltColor: string): void {
    for (const pylon of this.pylons) {
      const ready = pylon.cooldown <= 0;
      ctx.save();
      ctx.translate(pylon.x, pylon.y);

      if (ready) {
        ctx.globalAlpha = 0.4 + Math.sin(this.worldTime * 3 + pylon.id) * 0.14;
        ctx.drawImage(this.atlas.glowCyan, -46, -46, 92, 92);
        ctx.globalAlpha = 1;
      }

      ctx.rotate(pylon.rotation);
      ctx.drawImage(this.atlas.obeliskPylon, -46, -46, 92, 92);

      if (!ready) {
        ctx.rotate(-pylon.rotation);
        const ratio = 1 - pylon.cooldown / 1.05;
        ctx.strokeStyle = boltColor;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 31, -Math.PI / 2, -Math.PI / 2 + ratio * Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private renderOrbs(ctx: CanvasRenderingContext2D): void {
    for (const orb of this.orbs) {
      const charged = orb.state === 'tethered' || orb.state === 'projectile';
      const sprite = charged ? this.atlas.orbCharged : this.atlas.orbIdle;

      ctx.save();
      ctx.translate(orb.x, orb.y);
      if (orb.state === 'projectile') {
        const speed = Math.hypot(orb.vx, orb.vy);
        if (speed > 100) {
          ctx.rotate(Math.atan2(orb.vy, orb.vx));
          ctx.scale(1.26, 0.82);
        }
      } else {
        ctx.rotate(this.worldTime * (charged ? 4.5 : 1.8) + orb.id);
      }
      ctx.drawImage(sprite, -30, -30, 60, 60);
      ctx.restore();
    }
  }

  private renderNodes(ctx: CanvasRenderingContext2D): void {
    for (const n of this.nodes) {
      ctx.save();
      ctx.translate(n.x, n.y);

      if (n.dying) {
        const t = clamp(n.koTimer / 0.26, 0, 1);
        ctx.globalAlpha = t;
        ctx.scale(1 + (1 - t) * 0.55, 1 + (1 - t) * 0.55);
      } else {
        ctx.scale(n.spawnScale, n.spawnScale);
      }

      if (!n.dying && n.telegraphTimer > 0) {
        const prog = 1 - n.telegraphTimer / n.telegraphMax;
        if (n.kind === 'accumulator') {
          const swell = 1 + prog * 0.26;
          ctx.scale(swell, swell);
          ctx.strokeStyle = `rgba(168, 85, 247, ${0.4 + prog * 0.6})`;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.arc(0, 0, 26 + prog * 38, 0, Math.PI * 2);
          ctx.stroke();
        } else if (n.kind === 'skirmisher') {
          ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + prog * 0.5})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(n.facingAngle) * 145, Math.sin(n.facingAngle) * 145);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      if (n.kind === 'skirmisher') {
        const frame = Math.floor(n.animPhase) % 2;
        ctx.rotate(n.facingAngle);
        ctx.drawImage(this.atlas.nodeParasite[frame], -38, -38, 76, 76);
      } else if (n.kind === 'bastion') {
        ctx.save();
        ctx.rotate(n.facingAngle);
        ctx.drawImage(this.atlas.nodeBastion, -45, -45, 90, 90);
        ctx.restore();
      } else if (n.kind === 'accumulator') {
        ctx.rotate(this.worldTime * 1.4);
        ctx.drawImage(this.atlas.nodeAccumulator, -46, -46, 92, 92);
      } else {
        ctx.rotate(Math.sin(this.worldTime * 2 + n.id) * 0.2);
        ctx.drawImage(this.atlas.nodeDrifter, -38, -38, 76, 76);
      }

      if (n.kind === 'bastion' && !n.dying) {
        ctx.strokeStyle = PALETTE.shieldCeramic;
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, n.radius + 8, n.facingAngle - 1.18, n.facingAngle + 1.18);
        ctx.stroke();

        ctx.strokeStyle = PALETTE.cyanCore;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, n.radius + 8, n.facingAngle - 1.0, n.facingAngle + 1.0);
        ctx.stroke();
      }

      if (n.hitFlash > 0) {
        ctx.globalAlpha = n.hitFlash * 0.88;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!n.dying && n.maxHp > 1 && n.hp < n.maxHp) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = PALETTE.amberBright;
        ctx.fillRect(-3.5, -n.radius - 10, 7, 7);
      }

      ctx.restore();
    }
  }

  private renderHostileWaves(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const hw of this.hostileWaves) {
      ctx.strokeStyle = `rgba(168, 85, 247, ${(hw.alpha * 0.9).toFixed(3)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, hw.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(244, 63, 94, ${(hw.alpha * 0.8).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, Math.max(4, hw.radius - 4), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderPlayerShip(ctx: CanvasRenderingContext2D, thrusterColor: string, primaryColor: string): void {
    const p = this.player;
    const shipSprite = getShipSprite(this.atlas, this.shipConfig);
    const speed = Math.hypot(p.vx, p.vy);

    ctx.save();
    ctx.translate(p.x, p.y);

    if (p.invulnTimer > 0 && this.gameState === 'playing' && Math.floor(p.invulnTimer * 18) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }

    ctx.drawImage(p.repulseFlash > 0.2 ? this.atlas.glowAmber : this.atlas.glowCyan, -48, -48, 96, 96);

    ctx.save();
    ctx.rotate(p.shipAngle);
    // Banking squash along local Y axis when turning sharply
    const bankScaleY = 1 - Math.abs(p.bankAmount) * 0.22;
    ctx.scale(1, bankScaleY);

    // Thruster flame cone proportional to speed
    const flameLen = 10 + Math.min(24, (speed / 430) * 20) + Math.sin(this.worldTime * 35) * 3;
    ctx.fillStyle = thrusterColor;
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

    ctx.drawImage(shipSprite, -52, -52, 104, 104);
    ctx.restore();

    // Visible hexagonal shield flash on hit / invuln
    if (p.shieldFlash > 0.05 || (p.invulnTimer > 0 && this.gameState === 'playing')) {
      const alpha = Math.max(p.shieldFlash, 0.45);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.shieldFlash > 0.3 ? PALETTE.coralDanger : primaryColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + this.worldTime * 2;
        const rx = Math.cos(a) * (p.radius + 11);
        const ry = Math.sin(a) * (p.radius + 11);
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
  }

  private renderParticlesAndFx(ctx: CanvasRenderingContext2D): void {
    ctx.save();

    for (const r of this.particles.rings) {
      if (!r.active) continue;
      const alpha = clamp(r.life / r.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * alpha;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Spinning metallic debris shards
    for (const d of this.particles.debris) {
      if (!d.active) continue;
      const alpha = clamp(d.life / d.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.fillStyle = d.color;
      ctx.strokeStyle = '#05070C';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(d.size, 0);
      ctx.lineTo(-d.size * 0.7, -d.size * 0.6);
      ctx.lineTo(-d.size * 0.4, d.size * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Jagged electric lightning arcs
    for (const a of this.particles.arcs) {
      if (!a.active) continue;
      const alpha = clamp(a.life / a.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      this.drawJaggedBolt(ctx, a.ax, a.ay, a.bx, a.by, a.seed, a.color);
    }

    for (const p of this.particles.particles) {
      if (!p.active) continue;
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      if (p.glowKind !== 'none') {
        const g =
          p.glowKind === 'amber'
            ? this.atlas.glowAmber
            : p.glowKind === 'coral'
              ? this.atlas.glowCoral
              : p.glowKind === 'violet'
                ? this.atlas.glowViolet
                : p.glowKind === 'emerald'
                  ? this.atlas.glowEmerald
                  : this.atlas.glowCyan;
        const s = p.size * 5;
        ctx.drawImage(g, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }

    ctx.restore();
  }

  private renderCallouts(ctx: CanvasRenderingContext2D): void {
    if (this.callouts.length === 0) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const c of this.callouts) {
      const alpha = clamp(c.life / c.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      const fontSize = Math.round(13 * c.scale);
      ctx.font = `700 ${fontSize}px Silkscreen, monospace`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#05070C';
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
    }

    ctx.restore();
  }
}
