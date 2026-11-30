import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyModuleUpgrade,
  buildUpgradeChoices,
  buildWavePlan,
  calculateKillScore,
  clampDt,
  computeCorruptionDelta,
  computeInitialShipStats,
  computeLaunchVelocities,
  findChainTargets,
  isShieldBlocked,
} from './math';
import { BASE_PLAYER_STATS, DEFAULT_SHIP_CONFIG, MAX_DELTA_TIME } from './constants';
import type { CorruptedNode, EquippedModules } from './types';

test('clampDt prevents large tab-switch time jumps and negative values', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(1.8), MAX_DELTA_TIME);
  assert.equal(clampDt(-0.2), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('calculateKillScore scales cleanly with combo and chain bonus', () => {
  assert.equal(calculateKillScore(100, 1, false), 100);
  assert.equal(calculateKillScore(100, 4, false), 400);
  assert.equal(calculateKillScore(100, 4, true), 540);
});

test('isShieldBlocked blocks frontal hits and allows flanking or rear hits', () => {
  assert.equal(isShieldBlocked(0, -100, 0), true);
  assert.equal(isShieldBlocked(0, 100, 0), false);
  assert.equal(isShieldBlocked(0, 0, 100), false);
});

test('computeInitialShipStats applies chassis and wing differences', () => {
  const dread = computeInitialShipStats({
    chassis: 'dreadnought',
    livery: 'cyber_cyan',
    wing: 'side_capacitor',
  });
  assert.equal(dread.maxHp, 4);
  assert.equal(dread.stats.maxTetherOrbs, 6);
  assert.ok(dread.stats.attractRadiusMult > 1.25);

  const phantom = computeInitialShipStats({
    chassis: 'phantom',
    livery: 'crimson_overdrive',
    wing: 'thruster_fin',
  });
  assert.equal(phantom.maxHp, 2);
  assert.ok(phantom.stats.moveSpeedMult > 1.2);
  assert.ok(phantom.stats.projectileSpeedMult > 1.45);
});

test('applyModuleUpgrade unlocks Level 3 Evolution on 3rd rank', () => {
  let stats = computeInitialShipStats(DEFAULT_SHIP_CONFIG).stats;
  let equipped: EquippedModules = {};

  const r1 = applyModuleUpgrade(stats, equipped, 'tesla_coil', 40);
  assert.equal(r1.equipped.tesla_coil, 1);
  assert.equal(r1.stats.evoMagneticStorm, false);

  const r2 = applyModuleUpgrade(r1.stats, r1.equipped, 'tesla_coil', 40);
  assert.equal(r2.equipped.tesla_coil, 2);
  assert.equal(r2.stats.evoMagneticStorm, false);

  const r3 = applyModuleUpgrade(r2.stats, r2.equipped, 'tesla_coil', 40);
  assert.equal(r3.equipped.tesla_coil, 3);
  assert.equal(r3.stats.evoMagneticStorm, true);
});

test('buildUpgradeChoices marks level 3 upgrades as prototype evolutions', () => {
  const choices = buildUpgradeChoices({ tesla_coil: 2, plasma_thrusters: 1 });
  assert.equal(choices.length, 3);
  const tesla = choices.find((c) => c.id === 'tesla_coil');
  if (tesla) {
    assert.equal(tesla.nextLevel, 3);
    assert.equal(tesla.isEvolution, true);
    assert.equal(tesla.rarity, 'prototype');
  }
});

test('buildWavePlan keeps safe distance from player', () => {
  const player = { x: 600, y: 360 };
  const wave1 = buildWavePlan(1, player, () => 0.5);
  assert.ok(wave1.length >= 5);
  assert.ok(
    wave1.every((n) => Math.hypot(n.x - player.x, n.y - player.y) >= 269),
    'Wave spawns stay clear of player center'
  );
});

test('computeCorruptionDelta scales with accumulator presence and ignores dying nodes', () => {
  const nodes: Pick<CorruptedNode, 'kind' | 'dying'>[] = [
    { kind: 'drifter', dying: false },
    { kind: 'accumulator', dying: false },
    { kind: 'accumulator', dying: true },
  ];
  const delta = computeCorruptionDelta(nodes, BASE_PLAYER_STATS, 1);
  assert.ok(Math.abs(delta - 2.52) < 0.001);
});

test('findChainTargets selects closest living nodes within range', () => {
  const dummyNodes: CorruptedNode[] = [
    {
      id: 1, kind: 'drifter', x: 100, y: 0, vx: 0, vy: 0, radius: 18, hp: 1, maxHp: 1,
      facingAngle: 0, stateTimer: 0, telegraphTimer: 0, telegraphMax: 0, hitFlash: 0,
      koTimer: 0, dying: false, spawnScale: 1, animPhase: 0,
    },
    {
      id: 2, kind: 'drifter', x: 50, y: 0, vx: 0, vy: 0, radius: 18, hp: 1, maxHp: 1,
      facingAngle: 0, stateTimer: 0, telegraphTimer: 0, telegraphMax: 0, hitFlash: 0,
      koTimer: 0, dying: true, spawnScale: 1, animPhase: 0,
    },
  ];
  const targets = findChainTargets(0, 0, dummyNodes, 3, 250);
  assert.deepEqual(targets.map((t) => t.id), [1]);
});

test('computeLaunchVelocities preserves launch speed across spread', () => {
  const vels = computeLaunchVelocities([{ x: 0, y: 0 }, { x: 10, y: 10 }], 0, 0, 0, 1000);
  assert.equal(vels.length, 2);
  for (const v of vels) {
    assert.ok(Math.abs(Math.hypot(v.x, v.y) - 1000) < 0.01);
  }
});
