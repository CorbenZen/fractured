import * as THREE from 'three';
import type {Personality, WeaponId} from '../types';

export const MAX_PARTICLES = 200;
export const MAX_PROJECTILES = 80;
export const HARD_CAP_PROJECTILES = 256; // Primary InstancedMesh capacity (prioritized nearest/dangerous)
export const OVERFLOW_CAP_PROJECTILES = 256; // Overflow InstancedMesh capacity (total visual = 512)
export const AUTHORITATIVE_PROJECTILE_CAP = 512; // Authoritative simulation capacity (never evicts active shots)
export const MAX_SHOCKWAVES = 14;
export const MAX_PICKUPS = 44;
export const HARD_CAP_PICKUPS = 96; // Primary InstancedMesh capacity (prioritized nearest to player)
export const OVERFLOW_CAP_PICKUPS = 416; // Overflow InstancedMesh capacity (total visual = 512)
export const AUTHORITATIVE_PICKUP_CAP = 512; // Authoritative simulation capacity (lossless)
export const MAX_AFTERIMAGES = 8;

export type ParticleStyle = 'SPARK' | 'MOTE' | 'SHARD';

export interface ParticleItem {
  active: boolean;
  style: ParticleStyle;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  r: number;
  g: number;
  b: number;
}

export interface ProjectileItem {
  active: boolean;
  fromPlayer: boolean;
  piercing: boolean;
  kind: 'BOLT' | 'ARROW' | 'WAVE';
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevZ: number;
  vx: number;
  vz: number;
  life: number;
  damage: number;
  radius: number;
  r: number;
  g: number;
  b: number;
  sourcePersonality: Personality;
  sourceWeapon: WeaponId;
  attackExecId: number;
  isCounter?: boolean;
  hitIds: Set<string>;
}

export interface ShockwaveItem {
  active: boolean;
  x: number;
  z: number;
  life: number;
  maxLife: number;
  maxRadius: number;
  r: number;
  g: number;
  b: number;
}

export interface PickupItem {
  active: boolean;
  kind: 'HP' | 'XP' | 'SHARD';
  x: number;
  z: number;
  value: number;
  life: number;
  // Lossless merged reward accumulators so merging never drops XP, Shards, HP, Score, or Resonance
  xpBonus: number;
  shardBonus: number;
  hpBonus: number;
  scoreBonus: number;
  resonanceBonus: number;
}

export interface AfterimageItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  life: number;
  maxLife: number;
  scaleMult: number;
  r: number;
  g: number;
  b: number;
}

const dummyObj = new THREE.Object3D();
const tempCol = new THREE.Color();

// Pre-allocated zero-GC priority sorting scratch buffers for visual projectile & pickup ordering
let _projActiveIndices = new Int32Array(AUTHORITATIVE_PROJECTILE_CAP);
let _projScores = new Float32Array(AUTHORITATIVE_PROJECTILE_CAP);
let _pickupActiveIndices = new Int32Array(AUTHORITATIVE_PICKUP_CAP);
let _pickupDistSq = new Float32Array(AUTHORITATIVE_PICKUP_CAP);

export interface InstancedMeshTracker {
  prevR: Float32Array;
  prevG: Float32Array;
  prevB: Float32Array;
  prevCount: number;
  colorUploads: number;
  matrixUploads: number;
  initialized: boolean;
}

const meshTrackers = new WeakMap<THREE.InstancedMesh, InstancedMeshTracker>();

function markAttributeDirty(
  attr: THREE.BufferAttribute | THREE.InstancedBufferAttribute,
  activeCount: number,
  itemSize: number,
): void {
  attr.needsUpdate = true;
  if (activeCount <= 0) return;
  const dyn = attr as unknown as {
    clearUpdateRanges?: () => void;
    addUpdateRange?: (start: number, count: number) => void;
    updateRange?: {offset: number; count: number};
  };
  if (
    typeof dyn.clearUpdateRanges === 'function' &&
    typeof dyn.addUpdateRange === 'function'
  ) {
    dyn.clearUpdateRanges();
    dyn.addUpdateRange(0, activeCount * itemSize);
  } else if (dyn.updateRange) {
    dyn.updateRange.offset = 0;
    dyn.updateRange.count = activeCount * itemSize;
  }
}

export function getMeshTracker(
  mesh: THREE.InstancedMesh,
  capacity: number,
): InstancedMeshTracker {
  let tracker = meshTrackers.get(mesh);
  if (!tracker || tracker.prevR.length !== capacity) {
    tracker = {
      prevR: new Float32Array(capacity).fill(NaN),
      prevG: new Float32Array(capacity).fill(NaN),
      prevB: new Float32Array(capacity).fill(NaN),
      prevCount: 0,
      colorUploads: 0,
      matrixUploads: 0,
      initialized: false,
    };
    meshTrackers.set(mesh, tracker);
  }
  if (!tracker.initialized) {
    tracker.initialized = true;
    mesh.count = 0;
    if (mesh.instanceMatrix?.setUsage) {
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    }
    if (!mesh.instanceColor) {
      tempCol.setRGB(1, 1, 1);
      mesh.setColorAt(0, tempCol);
      tracker.prevR[0] = NaN;
      tracker.prevG[0] = NaN;
      tracker.prevB[0] = NaN;
    }
    if (mesh.instanceColor?.setUsage) {
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    }
  }
  return tracker;
}

export function initializeInstancedMeshPool(
  mesh: THREE.InstancedMesh | null,
  capacity: number,
): void {
  if (!mesh) return;
  getMeshTracker(mesh, capacity);
}

function createEmptyProjectile(): ProjectileItem {
  return {
    active: false,
    fromPlayer: true,
    piercing: false,
    kind: 'BOLT',
    x: 0,
    y: 1,
    z: 0,
    prevX: 0,
    prevZ: 0,
    vx: 0,
    vz: 0,
    life: 0,
    damage: 10,
    radius: 0.4,
    r: 0.2,
    g: 0.8,
    b: 1,
    sourcePersonality: 'SORROW',
    sourceWeapon: 'GAUNTLETS',
    attackExecId: 0,
    isCounter: false,
    hitIds: new Set<string>(),
  };
}

export function countAvailableProjectileSlots(
  projectiles: readonly ProjectileItem[],
): number {
  let free = Math.max(0, AUTHORITATIVE_PROJECTILE_CAP - projectiles.length);
  for (let i = 0; i < projectiles.length; i++) {
    if (!projectiles[i].active) free += 1;
  }
  return free;
}

/**
 * Authoritative atomic multishot projectile batch allocator.
 * Reserves `count` slots all-or-nothing without evicting any active projectile
 * and without creating partial volleys when capacity is exhausted.
 */
export function acquireProjectileBatch(
  projectiles: ProjectileItem[],
  count: number,
  outSlots: ProjectileItem[],
): boolean {
  outSlots.length = 0;
  if (count <= 0) return true;
  if (countAvailableProjectileSlots(projectiles) < count) {
    return false;
  }
  for (let i = 0; i < projectiles.length && outSlots.length < count; i++) {
    if (!projectiles[i].active) {
      projectiles[i].hitIds.clear();
      outSlots.push(projectiles[i]);
    }
  }
  while (
    outSlots.length < count &&
    projectiles.length < AUTHORITATIVE_PROJECTILE_CAP
  ) {
    const slot = createEmptyProjectile();
    projectiles.push(slot);
    outSlots.push(slot);
  }
  if (outSlots.length !== count) {
    outSlots.length = 0;
    return false;
  }
  return true;
}

/**
 * Authoritative projectile allocator.
 * NEVER evicts any valid active projectile. Reuses inactive slots first, then expands
 * backing storage cleanly up to AUTHORITATIVE_PROJECTILE_CAP (512).
 */
export function acquireProjectileSlot(
  projectiles: ProjectileItem[],
  _fromPlayer: boolean,
): {slot: ProjectileItem | null; evicted: boolean} {
  for (let i = 0; i < projectiles.length; i++) {
    if (!projectiles[i].active) {
      projectiles[i].hitIds.clear();
      return {slot: projectiles[i], evicted: false};
    }
  }

  if (projectiles.length < AUTHORITATIVE_PROJECTILE_CAP) {
    const slot = createEmptyProjectile();
    projectiles.push(slot);
    return {slot, evicted: false};
  }

  return {slot: null, evicted: false};
}

/**
 * Lossless pickup spawner:
 * 1. Uses an inactive slot if available.
 * 2. When active count >= MAX_PICKUPS (44), merges into nearby same-kind drop (<= 4.2m)
 *    preserving full XP, Shards, HP, Score, and Resonance without teleporting distant drops.
 * 3. Expands authoritative storage cleanly up to AUTHORITATIVE_PICKUP_CAP (512).
 * 4. Even at 512 active pickups, folds cross-kind rewards onto nearest active pickup.
 */
export function spawnPickupFromPool(
  pickups: PickupItem[],
  kind: 'HP' | 'XP' | 'SHARD',
  x: number,
  z: number,
  value: number,
  rng: () => number = Math.random,
): boolean {
  const safeVal = Math.max(1, Math.round(value));
  const xpScorePerOrb = kind === 'XP' ? 25 : 0;
  const xpResPerOrb = kind === 'XP' ? 6 : 0;

  let activeCount = 0;
  for (let i = 0; i < pickups.length; i++) {
    if (pickups[i].active) activeCount += 1;
  }

  if (activeCount >= MAX_PICKUPS) {
    let nearestSameIdx = -1;
    let nearestSameDistSq = 4.2 * 4.2;
    for (let i = 0; i < pickups.length; i++) {
      const pk = pickups[i];
      if (!pk.active || pk.kind !== kind) continue;
      const dx = pk.x - x;
      const dz = pk.z - z;
      const dSq = dx * dx + dz * dz;
      if (dSq < nearestSameDistSq) {
        nearestSameDistSq = dSq;
        nearestSameIdx = i;
      }
    }
    if (nearestSameIdx !== -1) {
      const target = pickups[nearestSameIdx];
      target.value += safeVal;
      target.scoreBonus += xpScorePerOrb;
      target.resonanceBonus += xpResPerOrb;
      target.life = Math.max(target.life, 18);
      return true;
    }
  }

  for (let i = 0; i < pickups.length; i++) {
    const pk = pickups[i];
    if (!pk.active) {
      pk.active = true;
      pk.kind = kind;
      pk.x = x + (rng() - 0.5) * 0.8;
      pk.z = z + (rng() - 0.5) * 0.8;
      pk.value = safeVal;
      pk.life = 22;
      pk.xpBonus = 0;
      pk.shardBonus = 0;
      pk.hpBonus = 0;
      pk.scoreBonus = xpScorePerOrb;
      pk.resonanceBonus = xpResPerOrb;
      return true;
    }
  }

  if (pickups.length < AUTHORITATIVE_PICKUP_CAP) {
    pickups.push({
      active: true,
      kind,
      x: x + (rng() - 0.5) * 0.8,
      z: z + (rng() - 0.5) * 0.8,
      value: safeVal,
      life: 22,
      xpBonus: 0,
      shardBonus: 0,
      hpBonus: 0,
      scoreBonus: xpScorePerOrb,
      resonanceBonus: xpResPerOrb,
    });
    return true;
  }

  let fallbackIdx = -1;
  let nearestDistSq = Infinity;
  for (let i = 0; i < pickups.length; i++) {
    const pk = pickups[i];
    if (!pk.active) continue;
    const dx = pk.x - x;
    const dz = pk.z - z;
    const dSq = dx * dx + dz * dz;
    if (dSq < nearestDistSq) {
      nearestDistSq = dSq;
      fallbackIdx = i;
    }
  }
  if (fallbackIdx !== -1) {
    const target = pickups[fallbackIdx];
    if (target.kind === kind) {
      target.value += safeVal;
    } else if (kind === 'XP') {
      target.xpBonus += safeVal;
    } else if (kind === 'SHARD') {
      target.shardBonus += safeVal;
    } else {
      target.hpBonus += safeVal;
    }
    target.scoreBonus += xpScorePerOrb;
    target.resonanceBonus += xpResPerOrb;
    target.life = Math.max(target.life, 18);
    return true;
  }
  return false;
}

export function createVfxPools() {
  return {
    particles: Array.from({length: MAX_PARTICLES}, (): ParticleItem => ({
      active: false,
      style: 'SPARK',
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 0.15,
      r: 1,
      g: 1,
      b: 1,
    })),
    projectiles: Array.from(
      {length: MAX_PROJECTILES},
      createEmptyProjectile,
    ),
    shockwaves: Array.from({length: MAX_SHOCKWAVES}, (): ShockwaveItem => ({
      active: false,
      x: 0,
      z: 0,
      life: 0,
      maxLife: 0.5,
      maxRadius: 4,
      r: 1,
      g: 0.2,
      b: 0.2,
    })),
    pickups: Array.from({length: MAX_PICKUPS}, (): PickupItem => ({
      active: false,
      kind: 'XP',
      x: 0,
      z: 0,
      value: 15,
      life: 0,
      xpBonus: 0,
      shardBonus: 0,
      hpBonus: 0,
      scoreBonus: 0,
      resonanceBonus: 0,
    })),
    afterimages: Array.from({length: MAX_AFTERIMAGES}, (): AfterimageItem => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      rotY: 0,
      life: 0,
      maxLife: 0.28,
      scaleMult: 1,
      r: 1,
      g: 0.2,
      b: 0.3,
    })),
  };
}

export function spawnDirectionalParticlesFromPool(
  particles: ParticleItem[],
  x: number,
  y: number,
  z: number,
  dirX: number,
  dirZ: number,
  spreadRad: number,
  count: number,
  r: number,
  g: number,
  b: number,
  speed: number,
  size: number,
  life: number,
  style: ParticleStyle,
): void {
  const baseYaw = Math.atan2(dirZ, dirX);
  let spawned = 0;
  for (let i = 0; i < particles.length && spawned < count; i++) {
    const p = particles[i];
    if (p.active) continue;
    const ang = baseYaw + (Math.random() - 0.5) * spreadRad;
    const spd =
      style === 'MOTE'
        ? speed * (0.35 + Math.random() * 0.45)
        : speed * (0.65 + Math.random() * 0.75);
    p.active = true;
    p.style = style;
    p.x = x + (Math.random() - 0.5) * 0.22;
    p.y = y + (Math.random() - 0.5) * 0.24;
    p.z = z + (Math.random() - 0.5) * 0.22;
    p.vx = Math.cos(ang) * spd;
    p.vy =
      style === 'MOTE'
        ? 1.1 + Math.random() * 1.4
        : 1.4 + Math.random() * speed * 0.55;
    p.vz = Math.sin(ang) * spd;
    p.life =
      life * (style === 'MOTE' ? 1.15 : 1.0) * (0.76 + Math.random() * 0.42);
    p.maxLife = p.life;
    p.size = size * (0.78 + Math.random() * 0.48);
    p.r = r;
    p.g = g;
    p.b = b;
    spawned += 1;
  }
}

export function stepParticlesAndShockwaves(
  particles: ParticleItem[],
  shockwaves: ShockwaveItem[],
  pMesh: THREE.InstancedMesh | null,
  swMesh: THREE.InstancedMesh | null,
  dt: number,
): number {
  const pTracker = pMesh ? getMeshTracker(pMesh, MAX_PARTICLES) : null;
  let pActiveCount = 0;
  let pRenderCount = 0;
  let pMatrixDirty = false;
  let pColorDirty = false;

  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    pActiveCount += 1;
    p.x += p.vx * dt;
    p.z += p.vz * dt;
    if (p.style === 'MOTE') {
      p.y = Math.max(0.08, p.y + p.vy * dt);
      p.vy += (1.1 - p.vy) * Math.min(1, dt * 2.4);
      const drag = Math.exp(-2.8 * dt);
      p.vx *= drag;
      p.vz *= drag;
    } else if (p.style === 'SHARD') {
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.vy -= 13.5 * dt;
    } else {
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.vy -= 8.5 * dt;
      const drag = Math.exp(-3.4 * dt);
      p.vx *= drag;
      p.vz *= drag;
    }

    if (pMesh && pTracker) {
      const slot = pRenderCount++;
      const ratio = p.life / Math.max(0.01, p.maxLife);
      const s = p.size * ratio;
      dummyObj.position.set(p.x, p.y, p.z);
      if (p.style === 'MOTE') {
        dummyObj.rotation.set(0.4, p.life * 2.4 + i, Math.PI * 0.25);
        const pulse = s * (0.85 + Math.sin(p.life * 10 + i) * 0.2);
        dummyObj.scale.set(pulse * 0.9, pulse * 0.9, pulse * 0.9);
      } else if (p.style === 'SHARD') {
        dummyObj.rotation.set(p.life * 11 + i, p.life * 9, i * 1.3);
        dummyObj.scale.set(s * 1.15, s * 0.95, s * 0.42);
      } else {
        const yaw = Math.atan2(p.vx, p.vz);
        dummyObj.rotation.set(0, yaw, 0);
        dummyObj.rotateX(Math.PI * 0.38);
        dummyObj.scale.set(s * 0.45, s * 2.15, s * 0.35);
      }
      dummyObj.updateMatrix();
      pMesh.setMatrixAt(slot, dummyObj.matrix);
      pMatrixDirty = true;

      const fr = Math.fround(p.r);
      const fg = Math.fround(p.g);
      const fb = Math.fround(p.b);
      if (
        pTracker.prevR[slot] !== fr ||
        pTracker.prevG[slot] !== fg ||
        pTracker.prevB[slot] !== fb
      ) {
        pTracker.prevR[slot] = fr;
        pTracker.prevG[slot] = fg;
        pTracker.prevB[slot] = fb;
        tempCol.setRGB(fr, fg, fb);
        pMesh.setColorAt(slot, tempCol);
        pColorDirty = true;
      }
    }
  }
  if (pMesh && pTracker) {
    if (pMesh.count !== pRenderCount) pMesh.count = pRenderCount;
    if (pMatrixDirty) {
      markAttributeDirty(pMesh.instanceMatrix, pRenderCount, 16);
      pTracker.matrixUploads += 1;
    }
    if (pColorDirty && pMesh.instanceColor) {
      markAttributeDirty(pMesh.instanceColor, pRenderCount, 3);
      pTracker.colorUploads += 1;
    }
    pTracker.prevCount = pRenderCount;
  }

  const swTracker = swMesh ? getMeshTracker(swMesh, MAX_SHOCKWAVES) : null;
  let swRenderCount = 0;
  let swMatrixDirty = false;
  let swColorDirty = false;

  for (let i = 0; i < MAX_SHOCKWAVES; i++) {
    const sw = shockwaves[i];
    if (!sw.active) continue;
    sw.life -= dt;
    if (sw.life <= 0) {
      sw.active = false;
      continue;
    }
    const prog = 1 - sw.life / sw.maxLife;
    const rad = sw.maxRadius * prog;
    if (swMesh && swTracker) {
      const slot = swRenderCount++;
      dummyObj.position.set(sw.x, 0.12, sw.z);
      dummyObj.rotation.set(-Math.PI / 2, 0, 0);
      dummyObj.scale.set(rad, rad, 1);
      dummyObj.updateMatrix();
      swMesh.setMatrixAt(slot, dummyObj.matrix);
      swMatrixDirty = true;

      const fr = Math.fround(sw.r);
      const fg = Math.fround(sw.g);
      const fb = Math.fround(sw.b);
      if (
        swTracker.prevR[slot] !== fr ||
        swTracker.prevG[slot] !== fg ||
        swTracker.prevB[slot] !== fb
      ) {
        swTracker.prevR[slot] = fr;
        swTracker.prevG[slot] = fg;
        swTracker.prevB[slot] = fb;
        tempCol.setRGB(fr, fg, fb);
        swMesh.setColorAt(slot, tempCol);
        swColorDirty = true;
      }
    }
  }
  if (swMesh && swTracker) {
    if (swMesh.count !== swRenderCount) swMesh.count = swRenderCount;
    if (swMatrixDirty) {
      markAttributeDirty(swMesh.instanceMatrix, swRenderCount, 16);
      swTracker.matrixUploads += 1;
    }
    if (swColorDirty && swMesh.instanceColor) {
      markAttributeDirty(swMesh.instanceColor, swRenderCount, 3);
      swTracker.colorUploads += 1;
    }
    swTracker.prevCount = swRenderCount;
  }

  return pActiveCount;
}

export function stepAfterimagesMesh(
  afterimages: AfterimageItem[],
  aiMesh: THREE.InstancedMesh | null,
  dt: number,
) {
  if (!aiMesh) return;
  const tracker = getMeshTracker(aiMesh, MAX_AFTERIMAGES);
  let renderCount = 0;
  let matrixDirty = false;
  let colorDirty = false;

  for (let i = 0; i < MAX_AFTERIMAGES; i++) {
    const a = afterimages[i];
    if (!a.active) continue;
    a.life -= dt;
    if (a.life <= 0) {
      a.active = false;
      continue;
    }
    const slot = renderCount++;
    const fade = a.life / Math.max(0.01, a.maxLife);
    const sc = a.scaleMult || 1;
    dummyObj.position.set(a.x, a.y + 0.72, a.z);
    dummyObj.rotation.set(0, a.rotY, 0);
    dummyObj.scale.set(0.42 * fade * sc, 0.95 * fade * sc, 0.34 * fade * sc);
    dummyObj.updateMatrix();
    aiMesh.setMatrixAt(slot, dummyObj.matrix);
    matrixDirty = true;

    const cr = Math.fround(a.r * fade);
    const cg = Math.fround(a.g * fade);
    const cb = Math.fround(a.b * fade);
    if (
      tracker.prevR[slot] !== cr ||
      tracker.prevG[slot] !== cg ||
      tracker.prevB[slot] !== cb
    ) {
      tracker.prevR[slot] = cr;
      tracker.prevG[slot] = cg;
      tracker.prevB[slot] = cb;
      tempCol.setRGB(cr, cg, cb);
      aiMesh.setColorAt(slot, tempCol);
      colorDirty = true;
    }
  }
  if (aiMesh.count !== renderCount) aiMesh.count = renderCount;
  if (matrixDirty) {
    markAttributeDirty(aiMesh.instanceMatrix, renderCount, 16);
    tracker.matrixUploads += 1;
  }
  if (colorDirty && aiMesh.instanceColor) {
    markAttributeDirty(aiMesh.instanceColor, renderCount, 3);
    tracker.colorUploads += 1;
  }
  tracker.prevCount = renderCount;
}

function writeProjectileInstance(
  pr: ProjectileItem,
  slot: number,
  prMesh: THREE.InstancedMesh,
  tracker: InstancedMeshTracker,
): boolean {
  dummyObj.position.set(pr.x, pr.y, pr.z);
  const yaw = Math.atan2(pr.vx, pr.vz);
  dummyObj.rotation.set(0, yaw, 0);
  dummyObj.rotateX(Math.PI / 2);
  let w = pr.fromPlayer ? pr.radius * 1.15 : pr.radius * 0.88;
  let len = pr.fromPlayer ? pr.radius * 1.95 : pr.radius * 1.4;
  let thickness = w * 0.45;
  if (pr.kind === 'ARROW') {
    w = pr.radius * 0.42;
    len = pr.radius * 4.2;
    thickness = w * 0.75;
  } else if (pr.kind === 'WAVE') {
    w = pr.radius * 1.65;
    len = pr.radius * 1.55;
    thickness = pr.radius * 0.26;
  }
  dummyObj.scale.set(w, len, thickness);
  dummyObj.updateMatrix();
  prMesh.setMatrixAt(slot, dummyObj.matrix);

  const fr = Math.fround(pr.r);
  const fg = Math.fround(pr.g);
  const fb = Math.fround(pr.b);
  if (
    tracker.prevR[slot] !== fr ||
    tracker.prevG[slot] !== fg ||
    tracker.prevB[slot] !== fb
  ) {
    tracker.prevR[slot] = fr;
    tracker.prevG[slot] = fg;
    tracker.prevB[slot] = fb;
    tempCol.setRGB(fr, fg, fb);
    prMesh.setColorAt(slot, tempCol);
    return true;
  }
  return false;
}

/**
 * Computes projectile visual priority score (lower = higher visual priority):
 * Enemy incoming/nearby shots > nearby enemy shots > player shots > distant shots.
 */
function scoreProjectilePriority(
  pr: ProjectileItem,
  playerX: number,
  playerZ: number,
): number {
  const dx = playerX - pr.x;
  const dz = playerZ - pr.z;
  const distSq = dx * dx + dz * dz;
  if (pr.fromPlayer) {
    return 100000 + distSq;
  }
  // Check whether enemy projectile is heading toward player
  const dot = dx * pr.vx + dz * pr.vz;
  const approaching = dot > 0 ? 0 : 800;
  return approaching + distSq;
}

/**
 * Zero-GC iterative Quickselect partition placing the K lowest-score indices into [0..k-1] in O(N) average time.
 */
function selectTopKIndices(
  indices: Int32Array,
  scores: Float32Array,
  count: number,
  k: number,
): void {
  if (k <= 0 || k >= count) return;
  let left = 0;
  let right = count - 1;
  while (left < right) {
    const mid = (left + right) >> 1;
    const pivotScore = scores[mid];
    let i = left;
    let j = right;
    while (i <= j) {
      while (scores[i] < pivotScore) i++;
      while (scores[j] > pivotScore) j--;
      if (i <= j) {
        const ti = indices[i];
        indices[i] = indices[j];
        indices[j] = ti;
        const ts = scores[i];
        scores[i] = scores[j];
        scores[j] = ts;
        i++;
        j--;
      }
    }
    if (j < k) left = i;
    if (k < i) right = j;
  }
}

/**
 * Prioritized & Overflow-Capable Projectile Instanced Sync (APEX-014):
 * - When active <= 256, renders all in 1 primary InstancedMesh draw call (overflow count = 0).
 * - When active > 256 (up to 512), selects top 256 nearest/incoming dangerous shots in O(N)
 *   into primary slots [0..255] and renders remaining shots in `overflowMesh` [0..255].
 */
export function syncProjectilesMesh(
  projectiles: ProjectileItem[],
  prMesh: THREE.InstancedMesh | null,
  playerX = 0,
  playerZ = 0,
  overflowMesh: THREE.InstancedMesh | null = null,
): number {
  let totalActive = 0;
  if (_projActiveIndices.length < projectiles.length) {
    _projActiveIndices = new Int32Array(projectiles.length);
    _projScores = new Float32Array(projectiles.length);
  }
  for (let i = 0; i < projectiles.length; i++) {
    const pr = projectiles[i];
    if (!pr.active) continue;
    _projActiveIndices[totalActive] = i;
    _projScores[totalActive] = scoreProjectilePriority(pr, playerX, playerZ);
    totalActive += 1;
  }

  if (!prMesh) {
    if (overflowMesh) overflowMesh.count = 0;
    return totalActive;
  }

  const tracker = getMeshTracker(prMesh, HARD_CAP_PROJECTILES);
  let primaryCount = 0;
  let primaryColorDirty = false;
  let overflowCount = 0;
  let overflowColorDirty = false;

  if (totalActive <= HARD_CAP_PROJECTILES) {
    for (let k = 0; k < totalActive; k++) {
      const pr = projectiles[_projActiveIndices[k]];
      if (writeProjectileInstance(pr, primaryCount++, prMesh, tracker)) {
        primaryColorDirty = true;
      }
    }
    if (overflowMesh && overflowMesh.count !== 0) {
      overflowMesh.count = 0;
    }
  } else {
    // O(N) zero-GC top-K partition so dangerous nearby enemy shots ALWAYS occupy primary slots!
    selectTopKIndices(
      _projActiveIndices,
      _projScores,
      totalActive,
      HARD_CAP_PROJECTILES,
    );

    for (let k = 0; k < HARD_CAP_PROJECTILES && k < totalActive; k++) {
      const pr = projectiles[_projActiveIndices[k]];
      if (writeProjectileInstance(pr, primaryCount++, prMesh, tracker)) {
        primaryColorDirty = true;
      }
    }

    if (overflowMesh) {
      const oTracker = getMeshTracker(overflowMesh, OVERFLOW_CAP_PROJECTILES);
      for (
        let k = HARD_CAP_PROJECTILES;
        k < totalActive && overflowCount < OVERFLOW_CAP_PROJECTILES;
        k++
      ) {
        const pr = projectiles[_projActiveIndices[k]];
        if (
          writeProjectileInstance(pr, overflowCount++, overflowMesh, oTracker)
        ) {
          overflowColorDirty = true;
        }
      }
      if (overflowMesh.count !== overflowCount) {
        overflowMesh.count = overflowCount;
      }
      if (overflowCount > 0) {
        markAttributeDirty(overflowMesh.instanceMatrix, overflowCount, 16);
        oTracker.matrixUploads += 1;
      }
      if (overflowColorDirty && overflowMesh.instanceColor) {
        markAttributeDirty(overflowMesh.instanceColor, overflowCount, 3);
        oTracker.colorUploads += 1;
      }
      oTracker.prevCount = overflowCount;
    }
  }

  if (prMesh.count !== primaryCount) prMesh.count = primaryCount;
  if (primaryCount > 0) {
    markAttributeDirty(prMesh.instanceMatrix, primaryCount, 16);
    tracker.matrixUploads += 1;
  }
  if (primaryColorDirty && prMesh.instanceColor) {
    markAttributeDirty(prMesh.instanceColor, primaryCount, 3);
    tracker.colorUploads += 1;
  }
  tracker.prevCount = primaryCount;
  return totalActive;
}

export function distPointToSegmentSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq <= 0.000001) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + t * abx;
  const cz = az + t * abz;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

function writePickupInstance(
  pk: PickupItem,
  origIndex: number,
  slot: number,
  pkMesh: THREE.InstancedMesh,
  tracker: InstancedMeshTracker,
  tElapsed: number,
): boolean {
  dummyObj.position.set(
    pk.x,
    0.45 + Math.sin(tElapsed * 4 + origIndex) * 0.12,
    pk.z,
  );
  dummyObj.rotation.set(0.3, tElapsed * 2.4 + origIndex, 0.2);
  dummyObj.scale.set(0.28, 0.36, 0.28);
  dummyObj.updateMatrix();
  pkMesh.setMatrixAt(slot, dummyObj.matrix);

  const r = Math.fround(
    pk.kind === 'HP' ? 0.2 : pk.kind === 'SHARD' ? 0.75 : 1.0,
  );
  const g = Math.fround(
    pk.kind === 'HP' ? 0.95 : pk.kind === 'SHARD' ? 0.4 : 0.85,
  );
  const b = Math.fround(
    pk.kind === 'HP' ? 0.45 : pk.kind === 'SHARD' ? 1.0 : 0.2,
  );
  if (
    tracker.prevR[slot] !== r ||
    tracker.prevG[slot] !== g ||
    tracker.prevB[slot] !== b
  ) {
    tracker.prevR[slot] = r;
    tracker.prevG[slot] = g;
    tracker.prevB[slot] = b;
    tempCol.setRGB(r, g, b);
    pkMesh.setColorAt(slot, tempCol);
    return true;
  }
  return false;
}

/**
 * Nearby-Prioritized & Overflow-Capable Pickup Visual Sync (APEX-015):
 * - Nearby pickups relative to (playerX, playerZ) ALWAYS occupy primary slots [0..95].
 * - Pickups beyond 96 up to 512 render cleanly in `overflowMesh` (count = 0 during normal play!).
 */
export function syncPickupsMesh(
  pickups: PickupItem[],
  pkMesh: THREE.InstancedMesh | null,
  tElapsed: number,
  playerX = 0,
  playerZ = 0,
  overflowMesh: THREE.InstancedMesh | null = null,
): number {
  let totalActive = 0;
  if (_pickupActiveIndices.length < pickups.length) {
    _pickupActiveIndices = new Int32Array(pickups.length);
    _pickupDistSq = new Float32Array(pickups.length);
  }
  for (let i = 0; i < pickups.length; i++) {
    const pk = pickups[i];
    if (!pk.active) continue;
    const dx = pk.x - playerX;
    const dz = pk.z - playerZ;
    _pickupActiveIndices[totalActive] = i;
    _pickupDistSq[totalActive] = dx * dx + dz * dz;
    totalActive += 1;
  }

  if (!pkMesh) {
    if (overflowMesh) overflowMesh.count = 0;
    return totalActive;
  }

  const tracker = getMeshTracker(pkMesh, HARD_CAP_PICKUPS);
  let primaryCount = 0;
  let colorDirty = false;
  let overflowCount = 0;
  let overflowColorDirty = false;

  if (totalActive <= HARD_CAP_PICKUPS) {
    for (let k = 0; k < totalActive; k++) {
      const idx = _pickupActiveIndices[k];
      if (
        writePickupInstance(
          pickups[idx],
          idx,
          primaryCount++,
          pkMesh,
          tracker,
          tElapsed,
        )
      ) {
        colorDirty = true;
      }
    }
    if (overflowMesh && overflowMesh.count !== 0) {
      overflowMesh.count = 0;
    }
  } else {
    // O(N) zero-GC top-K partition by proximity so nearby rewards ALWAYS occupy primary slots!
    selectTopKIndices(
      _pickupActiveIndices,
      _pickupDistSq,
      totalActive,
      HARD_CAP_PICKUPS,
    );

    for (let k = 0; k < HARD_CAP_PICKUPS && k < totalActive; k++) {
      const idx = _pickupActiveIndices[k];
      if (
        writePickupInstance(
          pickups[idx],
          idx,
          primaryCount++,
          pkMesh,
          tracker,
          tElapsed,
        )
      ) {
        colorDirty = true;
      }
    }

    if (overflowMesh) {
      const oTracker = getMeshTracker(overflowMesh, OVERFLOW_CAP_PICKUPS);
      for (
        let k = HARD_CAP_PICKUPS;
        k < totalActive && overflowCount < OVERFLOW_CAP_PICKUPS;
        k++
      ) {
        const idx = _pickupActiveIndices[k];
        if (
          writePickupInstance(
            pickups[idx],
            idx,
            overflowCount++,
            overflowMesh,
            oTracker,
            tElapsed,
          )
        ) {
          overflowColorDirty = true;
        }
      }
      if (overflowMesh.count !== overflowCount) {
        overflowMesh.count = overflowCount;
      }
      if (overflowCount > 0) {
        markAttributeDirty(overflowMesh.instanceMatrix, overflowCount, 16);
        oTracker.matrixUploads += 1;
      }
      if (overflowColorDirty && overflowMesh.instanceColor) {
        markAttributeDirty(overflowMesh.instanceColor, overflowCount, 3);
        oTracker.colorUploads += 1;
      }
      oTracker.prevCount = overflowCount;
    }
  }

  if (pkMesh.count !== primaryCount) pkMesh.count = primaryCount;
  if (primaryCount > 0) {
    markAttributeDirty(pkMesh.instanceMatrix, primaryCount, 16);
    tracker.matrixUploads += 1;
  }
  if (colorDirty && pkMesh.instanceColor) {
    markAttributeDirty(pkMesh.instanceColor, primaryCount, 3);
    tracker.colorUploads += 1;
  }
  tracker.prevCount = primaryCount;
  return totalActive;
}
