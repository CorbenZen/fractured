import {COMBAT_LESSONS, REGION_ATLAS} from '../data/gameData';
import {
  HQ_DECOR_COLLIDERS,
  HQ_NPCS,
  HQ_PEACEFUL_SPOTS,
  HQ_PLAZA_COLLIDER,
  HQ_STATIONS,
} from '../data/hqLayout';
import {
  getStoryChapterDef,
  getStoryChapterScript,
} from '../data/storyCampaign';
import type {
  ArenaThemeId,
  DifficultyTier,
  GameMode,
  HqNavTargetId,
  MissionStage,
  NavCustomTarget,
  NavigationGuidanceSnapshot,
  NavRouteStatus,
  Personality,
  StoryBeaconVisual,
  StoryChapterId,
  TutorialProgressFlags,
} from '../types';
import type {EnemyLogic} from './combatSystem';
import {
  countAliveForEncounter,
  type ExpeditionDirectorState,
  getRegionObstacles,
  isInsideObstacle,
  type ObstacleRect,
} from './expeditionDirector';

export const NAV_KAEL_RADIUS = 0.36;
export const NAV_DEFAULT_PAD = 0.68;

export interface HqNavDestinationDef {
  id: HqNavTargetId;
  label: string;
  subtitle: string;
  category: 'LANDMARK' | 'NPC';
  pos: [number, number];
}

export const HQ_NAV_DESTINATIONS: readonly HqNavDestinationDef[] = [
  {
    id: 'MISSIONS',
    label: 'Warden Hall',
    subtitle: 'Story, Expeditions & Titan Raid Board',
    category: 'LANDMARK',
    pos: [8.0, -2.0],
  },
  {
    id: 'WORKSHOP',
    label: 'Ember Workshop',
    subtitle: 'Weapons, Imprints & Memory Fragments',
    category: 'LANDMARK',
    pos: [-8.0, -2.0],
  },
  {
    id: 'TRAINING',
    label: 'Training Dojo',
    subtitle: 'Practice Weapons & 8 Combat Lessons',
    category: 'LANDMARK',
    pos: [8.4, 5.8],
  },
  {
    id: 'ARCHIVE',
    label: 'House of Memories',
    subtitle: 'Creature Field Guide & Archive Theater',
    category: 'LANDMARK',
    pos: [-7.6, 6.6],
  },
  {
    id: 'RESTORE',
    label: 'Garden of Tomorrow',
    subtitle: 'Village Restoration & Memorials',
    category: 'LANDMARK',
    pos: [0, 8.0],
  },
  {
    id: 'PORTAL',
    label: 'Celestial Passage',
    subtitle: 'Fracture Gate Deployment',
    category: 'LANDMARK',
    pos: [0, -8.4],
  },
  {
    id: 'TREE_OF_TOMORROW',
    label: 'Tree of Tomorrow',
    subtitle: 'Central Plaza Heartwood',
    category: 'LANDMARK',
    pos: [0, 1.85],
  },
  {
    id: 'NPC_NOVA',
    label: 'Warden Nova',
    subtitle: 'Master Forge Smith',
    category: 'NPC',
    pos: [
      HQ_NPCS.find((n) => n.id === 'NOVA')?.position[0] ?? -6.7,
      HQ_NPCS.find((n) => n.id === 'NOVA')?.position[2] ?? -4.1,
    ],
  },
  {
    id: 'NPC_REI',
    label: 'Warden Rei',
    subtitle: 'Vanguard Rival',
    category: 'NPC',
    pos: [
      HQ_NPCS.find((n) => n.id === 'REI')?.position[0] ?? 6.7,
      HQ_NPCS.find((n) => n.id === 'REI')?.position[2] ?? -4.1,
    ],
  },
  {
    id: 'NPC_MIRA',
    label: 'Warden Mira',
    subtitle: 'Chief Archivist',
    category: 'NPC',
    pos: [
      HQ_NPCS.find((n) => n.id === 'MIRA')?.position[0] ?? -6.6,
      HQ_NPCS.find((n) => n.id === 'MIRA')?.position[2] ?? 4.4,
    ],
  },
  {
    id: 'NPC_ASH',
    label: 'Veteran Ash',
    subtitle: 'Dojo Mentor',
    category: 'NPC',
    pos: [
      HQ_NPCS.find((n) => n.id === 'ASH')?.position[0] ?? 5.9,
      HQ_NPCS.find((n) => n.id === 'ASH')?.position[2] ?? 4.4,
    ],
  },
];

export function getHqNavDestination(
  id: HqNavTargetId,
): HqNavDestinationDef {
  return (
    HQ_NAV_DESTINATIONS.find((d) => d.id === id) ?? HQ_NAV_DESTINATIONS[0]
  );
}

// ============================================================================
// OBSTACLE-AWARE 2D A* PATHFINDER + EXACT SEGMENT VALIDATION (ZERO-GC POOL)
// ============================================================================
const NAV_MIN = -22.5;
const NAV_MAX = 22.5;
const NAV_CELL = 1.25;
const NAV_DIM = Math.round((NAV_MAX - NAV_MIN) / NAV_CELL) + 1; // 37
const NAV_NODES = NAV_DIM * NAV_DIM; // 1,369

// Pre-allocated typed scratch arrays so recalculating routes allocates minimal GC
const _gScore = new Float32Array(NAV_NODES);
const _fScore = new Float32Array(NAV_NODES);
const _parent = new Int32Array(NAV_NODES);
const _closed = new Uint8Array(NAV_NODES);
const _openPos = new Int32Array(NAV_NODES);
const _openHeap = new Int32Array(NAV_NODES);

interface CachedNavGrid {
  walk: Uint8Array;
  edgeMask: Uint8Array;
}

const _walkGridCache = new Map<string, CachedNavGrid>();

function getOrBuildWalkGrid(env: NavEnvironmentMask): CachedNavGrid {
  const key = `${env.mode}:${env.region}:${env.memoryRealmActive ? 1 : 0}:${env.alleyBarrierBlocked ? 1 : 0}`;
  let cached = _walkGridCache.get(key);
  if (!cached) {
    const walk = new Uint8Array(NAV_NODES);
    const edgeMask = new Uint8Array(NAV_NODES);
    for (let cz = 0; cz < NAV_DIM; cz++) {
      const wz = cellToWorld(cz);
      const row = cz * NAV_DIM;
      for (let cx = 0; cx < NAV_DIM; cx++) {
        const wx = cellToWorld(cx);
        walk[row + cx] = isPointNavigable(wx, wz, env, NAV_DEFAULT_PAD) ? 1 : 0;
      }
    }
    for (let cz = 0; cz < NAV_DIM; cz++) {
      const wz = cellToWorld(cz);
      const row = cz * NAV_DIM;
      for (let cx = 0; cx < NAV_DIM; cx++) {
        const idx = row + cx;
        if (walk[idx] === 0) continue;
        const wx = cellToWorld(cx);
        let mask = 0;
        for (let d = 0; d < DIRS_8.length; d++) {
          const dx = DIRS_8[d][0];
          const dz = DIRS_8[d][1];
          const nx = cx + dx;
          const nz = cz + dz;
          if (nx < 0 || nx >= NAV_DIM || nz < 0 || nz >= NAV_DIM) continue;
          const nIdx = nz * NAV_DIM + nx;
          if (walk[nIdx] === 0) continue;
          if (dx !== 0 && dz !== 0) {
            if (
              walk[cz * NAV_DIM + nx] === 0 ||
              walk[nz * NAV_DIM + cx] === 0
            ) {
              continue;
            }
          }
          if (
            isWalkableSegment(
              wx,
              wz,
              cellToWorld(nx),
              cellToWorld(nz),
              env,
              NAV_DEFAULT_PAD,
            )
          ) {
            mask |= 1 << d;
          }
        }
        edgeMask[idx] = mask;
      }
    }
    cached = {walk, edgeMask};
    _walkGridCache.set(key, cached);
  }
  return cached;
}

export function clearNavWalkGridCache(): void {
  _walkGridCache.clear();
}

const DIRS_8: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1.0],
  [-1, 0, 1.0],
  [0, 1, 1.0],
  [0, -1, 1.0],
  [1, 1, 1.4142],
  [1, -1, 1.4142],
  [-1, 1, 1.4142],
  [-1, -1, 1.4142],
];

export interface NavEnvironmentMask {
  mode: GameMode;
  region: ArenaThemeId;
  memoryRealmActive: boolean;
  alleyBarrierBlocked: boolean;
}

/**
 * Canal water check matching actual physical bridges:
 * - Center main bridge (x in [-2.25, 2.25]) always walkable
 * - West stepping stones (x in [-11.65, -9.35]) always walkable
 * - East Spectral Bridge (x in [9.15, 11.85]) ONLY walkable when Sorrow/Convergence active!
 */
export function isCanalImpassableForNav(
  x: number,
  z: number,
  memoryRealmActive: boolean,
): boolean {
  if (z < 5.05 || z > 8.95) return false;
  if (Math.abs(x) < 2.25) return false;
  if (Math.abs(x + 10.5) < 1.15) return false;
  if (memoryRealmActive && Math.abs(x - 10.5) < 1.35) return false;
  return true;
}

const CANAL_RECTS_WRATH: readonly ObstacleRect[] = [
  {minX: -25, maxX: -11.65, minZ: 5.05, maxZ: 8.95},
  {minX: -9.35, maxX: -2.25, minZ: 5.05, maxZ: 8.95},
  {minX: 2.25, maxX: 25, minZ: 5.05, maxZ: 8.95},
];
const CANAL_RECTS_MEMORY: readonly ObstacleRect[] = [
  {minX: -25, maxX: -11.65, minZ: 5.05, maxZ: 8.95},
  {minX: -9.35, maxX: -2.25, minZ: 5.05, maxZ: 8.95},
  {minX: 2.25, maxX: 9.15, minZ: 5.05, maxZ: 8.95},
  {minX: 11.85, maxX: 25, minZ: 5.05, maxZ: 8.95},
];
const ALLEY_BARRIER_RECT: ObstacleRect = {
  minX: 12.7,
  maxX: 16.3,
  minZ: 3.45,
  maxZ: 4.55,
};
const HQ_LOTUS_POND_RECTS: readonly ObstacleRect[] = [
  {minX: -4.2, maxX: -1.15, minZ: 8.15, maxZ: 10.15},
  {minX: 1.15, maxX: 4.2, minZ: 8.15, maxZ: 10.15},
];

let cachedHqBoxRects: ObstacleRect[] | null = null;
function getHqColliderRects(): readonly ObstacleRect[] {
  if (!cachedHqBoxRects) {
    const out: ObstacleRect[] = [];
    const pushBox = (
      pos: readonly [number, number, number],
      half: readonly [number, number, number],
    ) => {
      out.push({
        minX: pos[0] - half[0],
        maxX: pos[0] + half[0],
        minZ: pos[2] - half[2],
        maxZ: pos[2] + half[2],
      });
    };
    pushBox(HQ_PLAZA_COLLIDER.pos, HQ_PLAZA_COLLIDER.halfExtents);
    for (let i = 0; i < HQ_DECOR_COLLIDERS.length; i++) {
      const c = HQ_DECOR_COLLIDERS[i];
      pushBox(c.pos, c.halfExtents);
    }
    for (let i = 0; i < HQ_STATIONS.length; i++) {
      const st = HQ_STATIONS[i];
      for (let j = 0; j < st.colliders.length; j++) {
        const c = st.colliders[j];
        pushBox(c.pos, c.halfExtents);
      }
    }
    cachedHqBoxRects = out;
  }
  return cachedHqBoxRects;
}

/**
 * Exact continuous 2D Liang-Barsky segment-vs-AABB intersection check over t in [0, 1].
 * Guarantees no route segment can ever clip rectangular building corners, walls, pillars, or canal edges.
 */
function segmentIntersectsRect2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  const dx = bx - ax;
  const dz = bz - az;
  let tMin = 0;
  let tMax = 1;

  if (Math.abs(dx) < 1e-9) {
    if (ax <= minX || ax >= maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ax) * inv;
    let t2 = (maxX - ax) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  if (Math.abs(dz) < 1e-9) {
    if (az <= minZ || az >= maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - az) * inv;
    let t2 = (maxZ - az) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  return tMax >= tMin;
}

/**
 * Analytical zero-cost supporting surface height query across all maps,
 * bridges, steps, boardwalks, and raised plazas so Resonance Trail markers
 * ride cleanly over Celestial Bridge (0.325m), HQ Lotus Bridge (0.26m),
 * Fracture Gate steps (0.38m), and raised daises without clipping or raycasts.
 */
export function getSupportingSurfaceHeight(
  x: number,
  z: number,
  mode: GameMode,
  region: ArenaThemeId,
  memoryRealmActive: boolean,
): number {
  if (mode === 'HQ') {
    // Arched Lotus Pond Timber Bridge (z in [8.05..10.25], |x| <= 1.25)
    if (Math.abs(x) <= 1.25 && z >= 8.05 && z <= 10.25) {
      const u = Math.max(-0.5, Math.min(0.5, (z - 9.15) / 1.91));
      return 0.08 + Math.cos(u * Math.PI) * 0.14 + 0.04;
    }
    // Fracture Gate stone steps
    if (Math.abs(x) <= 3.3 && z >= -11.6 && z < -10.2) {
      return 0.38;
    }
    if (Math.abs(x) <= 3.0 && z >= -10.2 && z <= -8.55) {
      return 0.2;
    }
    // Unbroken Dojo raised timber floor
    if (x >= 6.4 && x <= 12.8 && z >= 3.3 && z <= 9.5) {
      return 0.08;
    }
    // Garden of Tomorrow terrace
    if (Math.abs(x) <= 4.6 && z >= 7.4 && z <= 13.0) {
      return 0.06;
    }
    // Central Plaza stone disc
    if (Math.hypot(x, z + 0.5) <= 5.35) {
      return 0.03;
    }
    return 0;
  }

  // Combat / Story / Expedition Regions
  if (z >= 5.05 && z <= 8.95) {
    // Celestial Bridge arched plank deck (peaks at 0.325m!)
    if (Math.abs(x) <= 2.75) {
      const u = Math.max(-0.5, Math.min(0.5, (z - 7.0) / 3.7));
      return 0.08 + Math.cos(u * Math.PI) * 0.2 + 0.045;
    }
    // West Stepping Stones
    if (x >= -11.65 && x <= -9.35) {
      return 0.16;
    }
    // East Spectral Bridge (Memory Realm)
    if (memoryRealmActive && x >= 8.85 && x <= 12.15) {
      const pz = z - 7.0;
      return 0.12 + Math.max(0, 1 - Math.abs(pz) / 2.2) * 0.09 + 0.045;
    }
  }
  // Sanctuary South Step
  if (Math.abs(x) <= 2.95 && z >= 3.1 && z <= 4.2) {
    return 0.11;
  }
  // Timber canal boardwalks in Lantern Crossing
  if (
    region === 'LANTERN_CROSSING' &&
    Math.abs(x) >= 3.3 &&
    Math.abs(x) <= 9.5 &&
    ((z >= 8.65 && z <= 10.05) || (z >= 3.95 && z <= 5.35))
  ) {
    return 0.085;
  }
  // Celestial Sanctuary Courtyard Dais
  if (Math.hypot(x, z + 6.0) <= 9.8) {
    return 0.024;
  }
  // Memory Garden Courtyard
  if (Math.hypot(x + 13.0, z - 14.0) <= 4.7) {
    return 0.024;
  }
  // Evening Meadow Beds
  if (Math.abs(x) >= 12.1 && Math.abs(x) <= 20.3 && z >= 10.9 && z <= 18.3) {
    return 0.05;
  }
  return 0;
}

function isInsideHqBox(
  x: number,
  z: number,
  pos: readonly [number, number, number],
  half: readonly [number, number, number],
  pad: number,
): boolean {
  return (
    x > pos[0] - half[0] - pad &&
    x < pos[0] + half[0] + pad &&
    z > pos[2] - half[2] - pad &&
    z < pos[2] + half[2] + pad
  );
}

/** Authoritative walkability check for HQ vs Combat/Story Regions. */
export function isPointNavigable(
  x: number,
  z: number,
  env: NavEnvironmentMask,
  pad = NAV_DEFAULT_PAD,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;

  if (env.mode === 'HQ') {
    const hqLimit = 13.8 - Math.min(Math.max(0, pad), 0.72);
    if (Math.abs(x) > hqLimit || Math.abs(z) > hqLimit) return false;
    if (
      isInsideHqBox(
        x,
        z,
        HQ_PLAZA_COLLIDER.pos,
        HQ_PLAZA_COLLIDER.halfExtents,
        pad,
      )
    ) {
      return false;
    }
    for (let i = 0; i < HQ_DECOR_COLLIDERS.length; i++) {
      const c = HQ_DECOR_COLLIDERS[i];
      if (isInsideHqBox(x, z, c.pos, c.halfExtents, pad)) return false;
    }
    for (let i = 0; i < HQ_STATIONS.length; i++) {
      const st = HQ_STATIONS[i];
      for (let j = 0; j < st.colliders.length; j++) {
        const c = st.colliders[j];
        if (isInsideHqBox(x, z, c.pos, c.halfExtents, pad)) return false;
      }
    }
    // Lotus pond water flanking the arched bridge (bridge center [-1.15..1.15] stays open)
    if (z > 8.15 && z < 10.15 && Math.abs(x) > 1.15 && Math.abs(x) < 4.2) {
      return false;
    }
    return true;
  }

  if (Math.abs(x) > 22.3 || Math.abs(z) > 22.3) return false;
  if (isInsideObstacle(x, z, pad, env.region)) return false;
  if (isCanalImpassableForNav(x, z, env.memoryRealmActive)) return false;
  if (
    env.alleyBarrierBlocked &&
    x > ALLEY_BARRIER_RECT.minX - pad &&
    x < ALLEY_BARRIER_RECT.maxX + pad &&
    z > ALLEY_BARRIER_RECT.minZ - pad &&
    z < ALLEY_BARRIER_RECT.maxZ + pad
  ) {
    return false;
  }
  return true;
}

/**
 * Exact continuous line-of-sight validator between two points along walkable terrain.
 * Validates BOTH endpoints and performs continuous 2D segment-vs-box intersection against
 * every obstacle, dynamic barrier, and water strip so routes NEVER clip corners or pass through blockers.
 */
export function isWalkableSegment(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  env: NavEnvironmentMask,
  pad = NAV_DEFAULT_PAD,
): boolean {
  if (
    !isPointNavigable(ax, az, env, pad) ||
    !isPointNavigable(bx, bz, env, pad)
  ) {
    return false;
  }

  if (env.mode === 'HQ') {
    const hqRects = getHqColliderRects();
    for (let i = 0; i < hqRects.length; i++) {
      const r = hqRects[i];
      if (
        segmentIntersectsRect2D(
          ax,
          az,
          bx,
          bz,
          r.minX - pad,
          r.maxX + pad,
          r.minZ - pad,
          r.maxZ + pad,
        )
      ) {
        return false;
      }
    }
    for (let i = 0; i < HQ_LOTUS_POND_RECTS.length; i++) {
      const p = HQ_LOTUS_POND_RECTS[i];
      if (
        segmentIntersectsRect2D(
          ax,
          az,
          bx,
          bz,
          p.minX,
          p.maxX,
          p.minZ,
          p.maxZ,
        )
      ) {
        return false;
      }
    }
    return true;
  }

  const obstacles = getRegionObstacles(env.region);
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    if (
      segmentIntersectsRect2D(
        ax,
        az,
        bx,
        bz,
        o.minX - pad,
        o.maxX + pad,
        o.minZ - pad,
        o.maxZ + pad,
      )
    ) {
      return false;
    }
  }

  const canalRects = env.memoryRealmActive
    ? CANAL_RECTS_MEMORY
    : CANAL_RECTS_WRATH;
  for (let i = 0; i < canalRects.length; i++) {
    const c = canalRects[i];
    if (
      segmentIntersectsRect2D(
        ax,
        az,
        bx,
        bz,
        c.minX,
        c.maxX,
        c.minZ,
        c.maxZ,
      )
    ) {
      return false;
    }
  }

  if (
    env.alleyBarrierBlocked &&
    segmentIntersectsRect2D(
      ax,
      az,
      bx,
      bz,
      ALLEY_BARRIER_RECT.minX - pad,
      ALLEY_BARRIER_RECT.maxX + pad,
      ALLEY_BARRIER_RECT.minZ - pad,
      ALLEY_BARRIER_RECT.maxZ + pad,
    )
  ) {
    return false;
  }

  return true;
}

function worldToCell(v: number): number {
  const c = Math.round((v - NAV_MIN) / NAV_CELL);
  return c < 0 ? 0 : c >= NAV_DIM ? NAV_DIM - 1 : c;
}

function cellToWorld(c: number): number {
  return NAV_MIN + c * NAV_CELL;
}

function findNearestWalkableCell(
  walkGrid: Uint8Array,
  wx: number,
  wz: number,
  maxRing: number,
  env: NavEnvironmentMask,
  connectPad: number,
  requireLos: boolean,
): number {
  const cx = worldToCell(wx);
  const cz = worldToCell(wz);
  const startIdx = cz * NAV_DIM + cx;
  if (walkGrid[startIdx] === 1) {
    if (
      !requireLos ||
      isWalkableSegment(
        wx,
        wz,
        cellToWorld(cx),
        cellToWorld(cz),
        env,
        connectPad,
      )
    ) {
      return startIdx;
    }
  }

  let bestLosIdx = -1;
  let bestLosDistSq = Infinity;
  let bestAnyIdx = -1;
  let bestAnyDistSq = Infinity;

  for (let r = 1; r <= maxRing; r++) {
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nx >= NAV_DIM || nz < 0 || nz >= NAV_DIM) continue;
        const idx = nz * NAV_DIM + nx;
        if (walkGrid[idx] !== 1) continue;
        const nwx = cellToWorld(nx);
        const nwz = cellToWorld(nz);
        const dSq = (nwx - wx) * (nwx - wx) + (nwz - wz) * (nwz - wz);
        if (dSq < bestAnyDistSq) {
          bestAnyDistSq = dSq;
          bestAnyIdx = idx;
        }
        if (
          dSq < bestLosDistSq &&
          isWalkableSegment(wx, wz, nwx, nwz, env, connectPad)
        ) {
          bestLosDistSq = dSq;
          bestLosIdx = idx;
        }
      }
    }
    if (bestLosIdx !== -1) return bestLosIdx;
    if (!requireLos && bestAnyIdx !== -1) return bestAnyIdx;
  }
  return bestLosIdx !== -1 ? bestLosIdx : requireLos ? -1 : bestAnyIdx;
}

export interface ComputedRouteResult {
  points: Array<[number, number]>;
  status: NavRouteStatus;
  note: string;
}

/**
 * Computes a smoothed, obstacle-aware route from (fromX, fromZ) to (toX, toZ).
 * Handles unreachable out-of-bounds or solid-interior goals honestly and validates every
 * final segment continuously before publishing.
 */
export function computeObstacleAwareRoute(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  env: NavEnvironmentMask,
  interactionRadius = 0,
): ComputedRouteResult {
  if (
    !Number.isFinite(fromX) ||
    !Number.isFinite(fromZ) ||
    !Number.isFinite(toX) ||
    !Number.isFinite(toZ)
  ) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'Destination coordinates are invalid.',
    };
  }

  const outLimit = env.mode === 'HQ' ? 14.5 : 22.8;
  if (Math.abs(toX) > outLimit || Math.abs(toZ) > outLimit) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'Destination lies outside playable boundaries.',
    };
  }

  const startNavOk = isPointNavigable(fromX, fromZ, env, NAV_DEFAULT_PAD);
  const goalNavOk = isPointNavigable(toX, toZ, env, NAV_DEFAULT_PAD);
  const startBodyOk =
    startNavOk || isPointNavigable(fromX, fromZ, env, NAV_KAEL_RADIUS);
  const goalBodyOk =
    goalNavOk || isPointNavigable(toX, toZ, env, NAV_KAEL_RADIUS);
  const startPad = startNavOk ? NAV_DEFAULT_PAD : NAV_KAEL_RADIUS;
  const goalPad = goalNavOk ? NAV_DEFAULT_PAD : NAV_KAEL_RADIUS;
  const routePad =
    startNavOk && goalNavOk ? NAV_DEFAULT_PAD : NAV_KAEL_RADIUS;

  // Fast direct path ONLY when continuously obstacle-free end-to-end
  if (
    startBodyOk &&
    goalBodyOk &&
    isWalkableSegment(fromX, fromZ, toX, toZ, env, routePad)
  ) {
    return {
      points: [
        [fromX, fromZ],
        [toX, toZ],
      ],
      status: 'DIRECT',
      note: '',
    };
  }

  const gridData = getOrBuildWalkGrid(env);
  const walkGrid = gridData.walk;
  const edgeMask = gridData.edgeMask;

  // Snap start & goal to walkable cells with validated LoS connections when endpoints are navigable
  let startCell = findNearestWalkableCell(
    walkGrid,
    fromX,
    fromZ,
    5,
    env,
    startPad,
    startBodyOk,
  );
  if (startCell === -1) {
    startCell = findNearestWalkableCell(
      walkGrid,
      fromX,
      fromZ,
      5,
      env,
      NAV_DEFAULT_PAD,
      false,
    );
  }

  let goalCell = findNearestWalkableCell(
    walkGrid,
    toX,
    toZ,
    4,
    env,
    goalPad,
    goalBodyOk,
  );
  if (goalCell === -1) {
    goalCell = findNearestWalkableCell(
      walkGrid,
      toX,
      toZ,
      4,
      env,
      NAV_DEFAULT_PAD,
      false,
    );
  }

  if (startCell === -1 || goalCell === -1) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'Destination is inside an inaccessible structure or barrier.',
    };
  }

  const goalSnapDist = Math.hypot(
    cellToWorld(goalCell % NAV_DIM) - toX,
    cellToWorld(Math.floor(goalCell / NAV_DIM)) - toZ,
  );
  const goalInsideBlocked = !goalBodyOk;
  const maxBlockedSnap = Math.max(3.6, interactionRadius + 1.1);
  if (goalInsideBlocked && goalSnapDist > maxBlockedSnap) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'Destination sits inside blocked terrain and cannot be reached directly.',
    };
  }

  _gScore.fill(1e9);
  _fScore.fill(1e9);
  _parent.fill(-1);
  _closed.fill(0);
  _openPos.fill(-1);

  let heapLen = 0;
  const siftUp = (startI: number) => {
    let i = startI;
    const node = _openHeap[i];
    const fNode = _fScore[node];
    while (i > 0) {
      const p = (i - 1) >> 1;
      const pNode = _openHeap[p];
      if (_fScore[pNode] <= fNode) break;
      _openHeap[i] = pNode;
      _openPos[pNode] = i;
      i = p;
    }
    _openHeap[i] = node;
    _openPos[node] = i;
  };
  const pushOrDecreaseHeap = (node: number) => {
    const existing = _openPos[node];
    if (existing >= 0) {
      siftUp(existing);
      return;
    }
    if (heapLen >= NAV_NODES) return;
    const i = heapLen++;
    _openHeap[i] = node;
    _openPos[node] = i;
    siftUp(i);
  };
  const popHeap = (): number => {
    const top = _openHeap[0];
    _openPos[top] = -1;
    heapLen -= 1;
    if (heapLen > 0) {
      const moved = _openHeap[heapLen];
      _openHeap[0] = moved;
      _openPos[moved] = 0;
      let i = 0;
      while (true) {
        const l = (i << 1) + 1;
        const r = l + 1;
        let sm = i;
        if (l < heapLen && _fScore[_openHeap[l]] < _fScore[_openHeap[sm]]) sm = l;
        if (r < heapLen && _fScore[_openHeap[r]] < _fScore[_openHeap[sm]]) sm = r;
        if (sm === i) break;
        const a = _openHeap[i];
        const b = _openHeap[sm];
        _openHeap[i] = b;
        _openHeap[sm] = a;
        _openPos[b] = i;
        _openPos[a] = sm;
        i = sm;
      }
    }
    return top;
  };

  const goalCx = goalCell % NAV_DIM;
  const goalCz = Math.floor(goalCell / NAV_DIM);

  _gScore[startCell] = 0;
  _fScore[startCell] = Math.hypot(
    (startCell % NAV_DIM) - goalCx,
    Math.floor(startCell / NAV_DIM) - goalCz,
  );
  pushOrDecreaseHeap(startCell);

  let reachedGoal = false;
  let closestVisitedCell = startCell;
  let closestVisitedDist = _fScore[startCell];

  while (heapLen > 0) {
    const cur = popHeap();
    if (_closed[cur] === 1) continue;
    _closed[cur] = 1;

    if (cur === goalCell) {
      reachedGoal = true;
      break;
    }

    const cx = cur % NAV_DIM;
    const cz = Math.floor(cur / NAV_DIM);
    const hCur = Math.hypot(cx - goalCx, cz - goalCz);
    if (hCur < closestVisitedDist) {
      closestVisitedDist = hCur;
      closestVisitedCell = cur;
    }

    const curMask = edgeMask[cur];
    for (let d = 0; d < DIRS_8.length; d++) {
      if ((curMask & (1 << d)) === 0) continue;
      const nx = cx + DIRS_8[d][0];
      const nz = cz + DIRS_8[d][1];
      const nIdx = nz * NAV_DIM + nx;
      if (_closed[nIdx] === 1) continue;

      const nextG = _gScore[cur] + DIRS_8[d][2];
      if (nextG < _gScore[nIdx]) {
        _parent[nIdx] = cur;
        _gScore[nIdx] = nextG;
        _fScore[nIdx] = nextG + Math.hypot(nx - goalCx, nz - goalCz);
        pushOrDecreaseHeap(nIdx);
      }
    }
  }

  const endCell = reachedGoal ? goalCell : closestVisitedCell;
  if (endCell === startCell && !reachedGoal) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'No walkable path available from current position.',
    };
  }

  const rawPts: Array<[number, number]> = [];
  let trace = endCell;
  let guard = 0;
  while (trace !== -1 && guard < NAV_NODES) {
    rawPts.push([
      cellToWorld(trace % NAV_DIM),
      cellToWorld(Math.floor(trace / NAV_DIM)),
    ]);
    if (trace === startCell) break;
    trace = _parent[trace];
    guard += 1;
  }
  rawPts.reverse();
  if (rawPts.length === 0) {
    rawPts.push([
      cellToWorld(startCell % NAV_DIM),
      cellToWorld(Math.floor(startCell / NAV_DIM)),
    ]);
  }

  // Track exact clearance needed for start/end custom endpoints vs interior grid cells
  let hasCustomStart = false;
  if (
    startBodyOk &&
    Math.hypot(rawPts[0][0] - fromX, rawPts[0][1] - fromZ) > 0.12 &&
    isWalkableSegment(fromX, fromZ, rawPts[0][0], rawPts[0][1], env, startPad)
  ) {
    rawPts.unshift([fromX, fromZ]);
    hasCustomStart = true;
  }

  let hasCustomGoal = false;
  const lastRaw = rawPts[rawPts.length - 1];
  const canAppendExactGoal =
    reachedGoal &&
    goalBodyOk &&
    isWalkableSegment(lastRaw[0], lastRaw[1], toX, toZ, env, goalPad);
  if (canAppendExactGoal && Math.hypot(lastRaw[0] - toX, lastRaw[1] - toZ) > 0.12) {
    rawPts.push([toX, toZ]);
    hasCustomGoal = true;
  }

  const padForSegment = (iA: number, iB: number): number => {
    let p = NAV_DEFAULT_PAD;
    if (hasCustomStart && iA === 0) p = Math.min(p, startPad);
    if (hasCustomGoal && iB === rawPts.length - 1) p = Math.min(p, goalPad);
    return p;
  };

  // Line-of-sight string pulling: NEVER blindly accept anchor + 1 without validating the segment!
  const smoothed: Array<[number, number]> = [rawPts[0]];
  let anchor = 0;
  let smoothValid = true;
  while (anchor < rawPts.length - 1) {
    let furthest = -1;
    for (let probe = rawPts.length - 1; probe >= anchor + 1; probe--) {
      const segPad = padForSegment(anchor, probe);
      if (
        isWalkableSegment(
          rawPts[anchor][0],
          rawPts[anchor][1],
          rawPts[probe][0],
          rawPts[probe][1],
          env,
          segPad,
        )
      ) {
        furthest = probe;
        break;
      }
    }
    if (furthest === -1) {
      smoothValid = false;
      break;
    }
    smoothed.push(rawPts[furthest]);
    anchor = furthest;
  }

  if (!smoothValid) {
    return {
      points: [],
      status: 'UNREACHABLE',
      note: 'Unable to construct a continuous obstacle-free route.',
    };
  }

  // Final authoritative full-route validation gate before publishing ANY segment
  for (let i = 0; i < smoothed.length - 1; i++) {
    const a = smoothed[i];
    const b = smoothed[i + 1];
    let segPad = NAV_DEFAULT_PAD;
    if (hasCustomStart && i === 0) segPad = Math.min(segPad, startPad);
    if (hasCustomGoal && i + 1 === smoothed.length - 1) {
      segPad = Math.min(segPad, goalPad);
    }
    if (!isWalkableSegment(a[0], a[1], b[0], b[1], env, segPad)) {
      return {
        points: [],
        status: 'UNREACHABLE',
        note: 'Route validation rejected an obstructed segment.',
      };
    }
  }

  const endPt = smoothed[smoothed.length - 1];
  const distEndpointToRaw = Math.hypot(endPt[0] - toX, endPt[1] - toZ);
  const withinInteractionReach =
    interactionRadius > 0 && distEndpointToRaw <= interactionRadius + 0.35;

  if (!reachedGoal || (goalInsideBlocked && !withinInteractionReach)) {
    return {
      points: smoothed,
      status: 'NEAREST_WAYPOINT',
      note:
        env.mode !== 'HQ' && !env.memoryRealmActive && toX > 7 && toZ >= 5 && toZ <= 9
          ? 'Shift to Sorrow [Q] to cross the East Spectral Bridge, or take Celestial Bridge.'
          : 'Direct destination obstructed — guiding to closest accessible point.',
    };
  }
  return {
    points: smoothed,
    status: 'ROUTED',
    note: '',
  };
}

export function distanceToPolyline(
  px: number,
  pz: number,
  pts: readonly (readonly [number, number])[],
): number {
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return Math.hypot(px - pts[0][0], pz - pts[0][1]);
  let bestSq = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const lenSq = dx * dx + dz * dz;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq))
        : 0;
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

/**
 * Finds the player's closest arc-length progress along a cached polyline and returns
 * the next forward waypoint coordinate so compass & Resonance Trail smoothly advance
 * along the route without recalculating A* as Kael walks on-path.
 */
export function projectProgressAlongPolyline(
  px: number,
  pz: number,
  pts: readonly (readonly [number, number])[],
  minLookaheadDist = 1.65,
): {progressDist: number; totalLen: number; nextWaypoint: readonly [number, number] | null} {
  if (pts.length === 0) {
    return {progressDist: 0, totalLen: 0, nextWaypoint: null};
  }
  if (pts.length === 1) {
    return {progressDist: 0, totalLen: 0, nextWaypoint: pts[0]};
  }
  let bestSq = Infinity;
  let bestProgress = 0;
  let accum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const segLen = Math.hypot(dx, dz);
    const lenSq = segLen * segLen;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq))
        : 0;
    const cx = ax + dx * t;
    const cz = az + dz * t;
    const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (dSq < bestSq) {
      bestSq = dSq;
      bestProgress = accum + t * segLen;
    }
    accum += segLen;
  }

  // Advance forward along the polyline so the compass/lookahead NEVER points backward
  // toward a waypoint Kael has already passed!
  const targetArc = Math.min(accum, bestProgress + minLookaheadDist);
  let walkAccum = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const segLen = Math.hypot(bx - ax, bz - az);
    if (walkAccum + segLen >= targetArc - 1e-4) {
      // Return the forward vertex if it is meaningfully ahead, otherwise interpolate cleanly ahead
      if (Math.hypot(bx - px, bz - pz) >= 1.25) {
        return {progressDist: bestProgress, totalLen: accum, nextWaypoint: pts[i + 1]};
      }
      if (i + 2 < pts.length) {
        return {progressDist: bestProgress, totalLen: accum, nextWaypoint: pts[i + 2]};
      }
      return {progressDist: bestProgress, totalLen: accum, nextWaypoint: pts[pts.length - 1]};
    }
    walkAccum += segLen;
  }
  return {
    progressDist: bestProgress,
    totalLen: accum,
    nextWaypoint: pts[pts.length - 1],
  };
}

/**
 * Resamples the remaining portion of the cached polyline ahead of Kael's current position
 * into evenly spaced, terrain-hugging ground trail nodes for lightweight InstancedMesh placement.
 */
export function buildResonanceTrailSamples(
  playerX: number,
  playerZ: number,
  pts: readonly (readonly [number, number])[],
  spacing = 1.35,
  maxMarkers = 42,
  out: Array<{x: number; y: number; z: number; yaw: number}>,
  surfaceCtx?: {
    mode: GameMode;
    region: ArenaThemeId;
    memoryRealmActive: boolean;
  },
): void {
  out.length = 0;
  if (pts.length < 2) return;

  const {progressDist, totalLen} = projectProgressAlongPolyline(
    playerX,
    playerZ,
    pts,
  );
  if (totalLen - progressDist < 1.2) return;

  let nextSampleDist = progressDist + 1.15;
  const maxSampleDist = Math.max(nextSampleDist, totalLen - 0.75);
  let accum = 0;

  for (let i = 0; i < pts.length - 1 && out.length < maxMarkers; i++) {
    const ax = pts[i][0];
    const az = pts[i][1];
    const bx = pts[i + 1][0];
    const bz = pts[i + 1][1];
    const dx = bx - ax;
    const dz = bz - az;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.05) continue;
    const yaw = Math.atan2(dx, dz);

    while (
      nextSampleDist <= accum + segLen &&
      nextSampleDist <= maxSampleDist &&
      out.length < maxMarkers
    ) {
      const localT = (nextSampleDist - accum) / segLen;
      const sx = ax + dx * localT;
      const sz = az + dz * localT;
      if (Math.hypot(sx - playerX, sz - playerZ) >= 0.9) {
        const sy = surfaceCtx
          ? getSupportingSurfaceHeight(
              sx,
              sz,
              surfaceCtx.mode,
              surfaceCtx.region,
              surfaceCtx.memoryRealmActive,
            ) + 0.068
          : 0.088;
        out.push({x: sx, y: sy, z: sz, yaw});
      }
      nextSampleDist += spacing;
    }
    accum += segLen;
  }
}

export class NavRouteCache {
  private cachedKey = '';
  private cachedGoalX = NaN;
  private cachedGoalZ = NaN;
  private cachedRegion: ArenaThemeId = 'LANTERN_CROSSING';
  private cachedMode: GameMode = 'STORY';
  private cachedMemory = false;
  private cachedBarrier = false;
  private cachedInteractRadius = 0;
  private lastCalcAtMs = -1e9;
  private lastUnreachableAtMs = -1e9;
  public routeVersion = 0;
  public route: ComputedRouteResult = {
    points: Object.freeze([]) as unknown as Array<[number, number]>,
    status: 'NO_DESTINATION',
    note: '',
  };

  clear(): void {
    this.cachedKey = '';
    this.cachedGoalX = NaN;
    this.cachedGoalZ = NaN;
    this.cachedInteractRadius = 0;
    this.lastCalcAtMs = -1e9;
    this.lastUnreachableAtMs = -1e9;
    this.route = {
      points: Object.freeze([]) as unknown as Array<[number, number]>,
      status: 'NO_DESTINATION',
      note: '',
    };
  }

  getOrUpdate(
    playerX: number,
    playerZ: number,
    targetKey: string,
    targetPos: readonly [number, number] | null,
    env: NavEnvironmentMask,
    interactionRadius = 0,
  ): ComputedRouteResult {
    if (!targetPos) {
      if (this.route.points.length > 0 || this.route.status !== 'NO_DESTINATION') {
        this.clear();
        this.routeVersion += 1;
      }
      return this.route;
    }
    const [tx, tz] = targetPos;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const goalMovedDist = Number.isFinite(this.cachedGoalX)
      ? Math.hypot(tx - this.cachedGoalX, tz - this.cachedGoalZ)
      : Infinity;
    const targetOrEnvChanged =
      this.cachedKey !== targetKey ||
      this.cachedMode !== env.mode ||
      this.cachedRegion !== env.region ||
      this.cachedMemory !== env.memoryRealmActive ||
      this.cachedBarrier !== env.alleyBarrierBlocked ||
      this.cachedInteractRadius !== interactionRadius ||
      goalMovedDist > 1.45 ||
      (goalMovedDist > 0.95 && now - this.lastCalcAtMs > 280);

    if (!targetOrEnvChanged && this.route.status === 'UNREACHABLE') {
      // Bounded retry cooldown prevents spamming A* searches for unreachable targets
      if (now - this.lastUnreachableAtMs < 1400) {
        return this.route;
      }
    }

    const offRouteDist =
      this.route.points.length >= 2
        ? distanceToPolyline(playerX, playerZ, this.route.points)
        : Infinity;

    const needsRecalc = targetOrEnvChanged || offRouteDist > 2.4;

    if (needsRecalc) {
      this.cachedKey = targetKey;
      this.cachedGoalX = tx;
      this.cachedGoalZ = tz;
      this.cachedMode = env.mode;
      this.cachedRegion = env.region;
      this.cachedMemory = env.memoryRealmActive;
      this.cachedBarrier = env.alleyBarrierBlocked;
      this.cachedInteractRadius = interactionRadius;
      this.lastCalcAtMs = now;
      const computed = computeObstacleAwareRoute(
        playerX,
        playerZ,
        tx,
        tz,
        env,
        interactionRadius,
      );
      Object.freeze(computed.points);
      this.route = computed;
      this.routeVersion += 1;
      if (this.route.status === 'UNREACHABLE') {
        this.lastUnreachableAtMs = now;
      }
    }
    return this.route;
  }
}

// ============================================================================
// AUTHORITATIVE MISSION & STORY OBJECTIVE NAVIGATOR
// ============================================================================
export interface MissionNavContext {
  mode: GameMode;
  arenaTheme: ArenaThemeId;
  difficulty: DifficultyTier;
  storyChapterId: StoryChapterId;
  missionStage: MissionStage;
  personality: Personality;
  switchUnlocked: boolean;
  resonance: number;
  playerX: number;
  playerZ: number;
  enemies: readonly EnemyLogic[];
  storyBeacons: readonly StoryBeaconVisual[];
  civilians: ReadonlyArray<{
    id: string;
    name: string;
    position: [number, number, number];
    rescued: boolean;
  }>;
  unbrokenNests: ReadonlyArray<{
    id: string;
    position: [number, number, number];
  }>;
  mirror: {active: boolean; hp: number; x: number; z: number};
  carryingCore: boolean;
  corePos: readonly [number, number, number];
  controlZonePos: readonly [number, number, number];
  riftGatePos: readonly [number, number, number];
  riftGateIdx: number;
  fractureStabilize: number;
  expeditionDirector: ExpeditionDirectorState;
  expeditionRiskOffer: boolean;
  abyssChoiceOpen: boolean;
  abyssRoom: number;
  abyssTotalRooms: number;
  outbreakWave: number;
  cinematicActive: boolean;
  alleyBarrierBroken: boolean;
  fragmentPickupAvailable: boolean;
  fragmentPos: readonly [number, number, number];
  hiddenArtifactAvailable: boolean;
  hiddenArtifactPos: readonly [number, number, number];
  hqEpilogueActive: boolean;
  hqTargetId: HqNavTargetId;
  customTarget?: NavCustomTarget | null;
  preferredTargetKey?: string | null;
  activeLessonId: number | null;
  tutorialFlags: TutorialProgressFlags;
  completedLessons: readonly number[];
  trailActive: boolean;
}

function estimateCanalAwareCost(
  px: number,
  pz: number,
  tx: number,
  tz: number,
  env: NavEnvironmentMask,
): number {
  const straight = Math.hypot(tx - px, tz - pz);
  if (env.mode === 'HQ') return straight;
  const crossesCanal = (pz > 8.95 && tz < 5.05) || (pz < 5.05 && tz > 8.95);
  let penalty = crossesCanal ? 8.5 : 0;
  if (!isPointNavigable(tx, tz, env, 0.35)) penalty += 14.0;
  return straight + penalty;
}

function findBestEnemy(
  enemies: readonly EnemyLogic[],
  px: number,
  pz: number,
  env: NavEnvironmentMask,
  preferredTargetKey: string | null | undefined,
  filter: (e: EnemyLogic) => boolean,
): EnemyLogic | null {
  let best: EnemyLogic | null = null;
  let bestCost = Infinity;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive || !filter(e)) continue;
    let cost = estimateCanalAwareCost(px, pz, e.x, e.z, env);
    if (preferredTargetKey && preferredTargetKey.endsWith(`:${e.id}`)) {
      cost -= 3.2; // target hysteresis prevents flickery switching between moving enemies
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = e;
    }
  }
  return best;
}

function findBestPointItem<T>(
  items: readonly T[],
  getX: (item: T) => number,
  getZ: (item: T) => number,
  getId: (item: T) => string,
  px: number,
  pz: number,
  env: NavEnvironmentMask,
  preferredTargetKey: string | null | undefined,
): T | null {
  let best: T | null = null;
  let bestCost = Infinity;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    let cost = estimateCanalAwareCost(px, pz, getX(it), getZ(it), env);
    if (preferredTargetKey && preferredTargetKey.endsWith(`:${getId(it)}`)) {
      cost -= 3.0;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = it;
    }
  }
  return best;
}

export function resolveMissionNavigation(
  ctx: MissionNavContext,
  routeCache?: NavRouteCache,
): NavigationGuidanceSnapshot {
  const memoryActive =
    ctx.personality === 'SORROW' || ctx.personality === 'CONVERGENCE';
  const env: NavEnvironmentMask = {
    mode: ctx.mode,
    region: ctx.arenaTheme,
    memoryRealmActive: memoryActive,
    alleyBarrierBlocked: !ctx.alleyBarrierBroken,
  };

  const regionDisplayName =
    REGION_ATLAS.find((r) => r.id === ctx.arenaTheme)?.name ??
    'Lantern Crossing';
  let missionName =
    ctx.mode === 'STORY'
      ? getStoryChapterDef(ctx.storyChapterId).title
      : ctx.mode === 'HQ'
        ? 'Warden Haven'
        : ctx.mode === 'TRAINING_ARENA'
          ? 'Training Dojo'
          : ctx.mode === 'TITAN_RAID'
            ? `Titan Raid · ${ctx.difficulty}`
            : ctx.mode === 'DAILY_CHALLENGE'
              ? `Daily Expedition · ${regionDisplayName}`
              : `Expedition · ${regionDisplayName}`;
  let objectiveTitle = 'Continue Your Journey';
  let progressLabel: string | null = null;
  let nextAction = 'Follow your current objective.';
  let objectiveType: NavigationGuidanceSnapshot['objectiveType'] = 'WALK';
  let controlHint = 'W A S D / Stick to Move';
  let destinationLabel: string | null = null;
  let targetPos: readonly [number, number] | null = null;
  let targetKey = `${ctx.mode}:${ctx.missionStage}`;
  let interactionRadius = 0;
  let optionalTip: string | null = null;

  if (ctx.fragmentPickupAvailable && ctx.mode === 'STORY') {
    const fragDist = Math.round(
      Math.hypot(ctx.fragmentPos[0] - ctx.playerX, ctx.fragmentPos[2] - ctx.playerZ),
    );
    optionalTip = `Optional Memory Fragment nearby (${fragDist}m SE) — press [F] to collect.`;
  } else if (ctx.hiddenArtifactAvailable && ctx.mode !== 'HQ' && ctx.mode !== 'TRAINING_ARENA') {
    const relDist = Math.round(
      Math.hypot(
        ctx.hiddenArtifactPos[0] - ctx.playerX,
        ctx.hiddenArtifactPos[2] - ctx.playerZ,
      ),
    );
    optionalTip = `Optional Shrine Relic (${relDist}m East Shrine) — press [F] to claim.`;
  }

  // 1. Cinematics or Active Choice Modals
  if (ctx.cinematicActive) {
    objectiveType = 'WAIT';
    objectiveTitle =
      ctx.missionStage === 'EPILOGUE'
        ? 'Chapter Epilogue'
        : 'Story Event in Progress';
    nextAction =
      'Watch the scene unfold, or press Skip if you wish to advance immediately.';
    controlHint = 'Enter / Skip Button';
  } else if (ctx.abyssChoiceOpen) {
    objectiveType = 'INTERACT';
    objectiveTitle = 'Choose an Expedition Blessing';
    nextAction =
      'Select 1 of the 3 Resonance blessings on screen to advance to the next stage.';
    controlHint = 'Click / Tap a Blessing Card';
  } else if (ctx.expeditionRiskOffer) {
    objectiveType = 'DEPLOY';
    objectiveTitle = 'Portal Guardian Cleared';
    nextAction =
      'Choose Extract Safely Now to complete the Expedition, or Accept High-Risk Encounter for bonus Echo Shards.';
    controlHint = 'Choose on Screen';
  } else if (ctx.mode === 'HQ') {
    const dest = getHqNavDestination(ctx.hqTargetId);
    destinationLabel = dest.label;
    targetPos = [dest.pos[0], dest.pos[1]];
    targetKey = `hq:${dest.id}`;
    interactionRadius = 2.6;
    if (ctx.hqEpilogueActive) {
      objectiveTitle = 'Warden Haven Epilogue';
      nextAction = `Explore Warden Haven and speak with ${dest.category === 'NPC' ? dest.label : 'Rei, Nova, Mira, and Ash'} [F], or launch your next mission at ${dest.label}.`;
    } else {
      objectiveTitle = `Warden Haven · Guide to ${dest.label}`;
      nextAction =
        dest.category === 'NPC'
          ? `Follow the Resonance Trail to ${dest.label} and press [F] to speak.`
          : `Follow the Resonance Trail to ${dest.label} (${dest.subtitle}) and press [F] to open.`;
    }
    objectiveType = 'INTERACT';
    controlHint = '[F] Interact at Destination';
    optionalTip =
      'You can pick any building or ally in Guide to re-route inside Warden Haven.';
  } else if (ctx.mode === 'TRAINING_ARENA') {
    const activeLesson =
      (ctx.activeLessonId !== null
        ? COMBAT_LESSONS.find((l) => l.id === ctx.activeLessonId)
        : undefined) ??
      COMBAT_LESSONS.find(
        (l) => !ctx.completedLessons.includes(l.id) && !ctx.tutorialFlags[l.flagKey],
      ) ??
      COMBAT_LESSONS[0];
    const done =
      ctx.completedLessons.includes(activeLesson.id) ||
      ctx.tutorialFlags[activeLesson.flagKey];
    objectiveType = done ? 'COMPLETE' : 'DOJO';
    objectiveTitle = `Training Dojo · ${activeLesson.title}`;
    nextAction = done
      ? `${activeLesson.shortGoal} completed! Open Combat Guide to practice the next lesson or spawn more Echoes.`
      : `${activeLesson.shortGoal}: ${activeLesson.desktopPrompt}`;
    controlHint = activeLesson.shortGoal;
    destinationLabel = 'Dojo Sparring Mat';
    targetPos = [0, -11.5];
    targetKey = `dojo:${activeLesson.id}`;
  } else if (ctx.mode === 'STORY') {
    const chDef = getStoryChapterDef(ctx.storyChapterId);
    const script = getStoryChapterScript(ctx.storyChapterId);
    const aliveBoss = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      (e) => e.kind === 'MOURNING_KING',
    );
    const nextObjectiveEnemy = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      (e) => e.role !== 'ROAMING' && e.role !== 'RARE',
    );

    if (ctx.missionStage === 'ROOFTOP_OVERLOOK') {
      objectiveType = 'WAIT';
      objectiveTitle = `${chDef.title} · Arrival`;
      nextAction = 'Kael is advancing toward Lantern Crossing. Prepare for combat.';
      controlHint = 'Wait or [Enter] Skip';
    } else if (ctx.missionStage === 'DISTRICT_SKIRMISH') {
      const rem = ctx.enemies.filter(
        (e) => e.alive && e.role !== 'ROAMING' && e.role !== 'RARE',
      ).length;
      objectiveType = 'COMBAT';
      objectiveTitle = `Clear the Arrival Echoes`;
      progressLabel = `${Math.max(0, 3 - rem)}/3 Defeated`;
      nextAction = nextObjectiveEnemy
        ? 'Defeat the Echoes blocking the southern path forward.'
        : 'All arrival Echoes cleared — advancing story objective.';
      controlHint = 'Left-Click / ATK to Combo';
      if (nextObjectiveEnemy) {
        destinationLabel = 'Arrival Echoes';
        targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
        targetKey = `ch1:skirmish:${nextObjectiveEnemy.id}`;
      }
    } else if (ctx.missionStage === 'SIGNATURE_TRANSITION') {
      objectiveType = 'WAIT';
      objectiveTitle = 'Awaken Sorrow';
      nextAction = 'Sorrow awakens as Elena cries out nearby.';
      controlHint = 'Watch or [Enter]';
    } else if (ctx.missionStage === 'FRACTURE_APPROACH') {
      const rem = ctx.enemies.filter(
        (e) => e.alive && e.role !== 'ROAMING' && e.role !== 'RARE',
      ).length;
      objectiveType = 'COMBAT';
      objectiveTitle = `Break the Sentinel Guard`;
      progressLabel = `${rem} Remaining`;
      nextAction =
        'Cross Celestial Bridge north and defeat the Sentinel Guard. Press [Q] to shift between Rage and Sorrow!';
      controlHint = '[Q] Shift Soul · [RMB] Heavy Armor Break';
      if (nextObjectiveEnemy) {
        destinationLabel = 'Sentinel Guard';
        targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
        targetKey = `ch1:guard:${nextObjectiveEnemy.id}`;
      } else {
        destinationLabel = 'North Sanctuary Bridge';
        targetPos = [0, -8.0];
        targetKey = 'ch1:guard:staging';
      }
    } else if (ctx.missionStage === 'STABILIZE_FRACTURE') {
      objectiveType = 'WALK';
      objectiveTitle = `Stabilize the Fractured Shrine`;
      progressLabel = `${Math.round(ctx.fractureStabilize * 100)}%`;
      nextAction =
        'Walk into the glowing Sanctuary Courtyard ring and hold your ground until stabilization reaches 100%.';
      controlHint = 'Stand Inside Shrine Ring';
      destinationLabel = 'Fractured Shrine Ring';
      targetPos = [0, -6.0];
      targetKey = 'ch1:shrine';
    } else if (ctx.missionStage === 'BOSS_ENCOUNTER') {
      objectiveType = 'COMBAT';
      objectiveTitle = 'Defeat The Shattered Seraph';
      if (aliveBoss) {
        nextAction =
          aliveBoss.armor > 0
            ? 'Strike in Rage and use Heavy [RMB] to shatter golden armor, then Dodge [Space] telegraphed rings!'
            : 'Armor shattered! Switch to Sorrow [Q] during windups for Emotional Counters or unleash Convergence [T]!';
        destinationLabel = 'The Shattered Seraph';
        targetPos = [aliveBoss.x, aliveBoss.z];
        targetKey = `boss:${aliveBoss.id}`;
      } else {
        nextAction = 'Proceed to the Sanctuary Dais to face The Shattered Seraph.';
        destinationLabel = 'Sanctuary Dais';
        targetPos = [0, -11.0];
        targetKey = 'boss:staging';
      }
      controlHint = '[Space] Perfect Dodge · [Q] Counter';
    } else if (ctx.missionStage === 'STORY_STEP_1') {
      const rem = ctx.enemies.filter(
        (e) => e.alive && e.role !== 'ROAMING' && e.role !== 'RARE',
      ).length;
      objectiveType = 'COMBAT';
      objectiveTitle = script?.step1Objective ?? `Clear Vanguard`;
      progressLabel = `${rem} Remaining`;
      nextAction = nextObjectiveEnemy
        ? `${script?.step1SubObjective ?? 'Defeat the required Echoes.'} (${rem} left)`
        : 'Vanguard cleared — advancing to next chapter stage.';
      controlHint = 'Left-Click / ATK · [E] Special';
      if (nextObjectiveEnemy) {
        destinationLabel = `${chDef.regionName} Vanguard`;
        targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
        targetKey = `${ctx.storyChapterId}:s1:${nextObjectiveEnemy.id}`;
      } else {
        destinationLabel = `${chDef.regionName} Approach`;
        targetPos = [0, 10.5];
        targetKey = `${ctx.storyChapterId}:s1:staging`;
      }
    } else if (ctx.missionStage === 'STORY_STEP_2' && script) {
      if (script.step2Kind === 'BEACONS' || script.step2Kind === 'REACH_MIRA') {
        const remainingBeacons = ctx.storyBeacons.filter((b) => !b.activated);
        const doneCount = ctx.storyBeacons.length - remainingBeacons.length;
        progressLabel = `${doneCount}/${ctx.storyBeacons.length}`;
        if (remainingBeacons.length > 0) {
          const nearestB = findBestPointItem(
            remainingBeacons,
            (b) => b.x,
            (b) => b.z,
            (b) => b.id,
            ctx.playerX,
            ctx.playerZ,
            env,
            ctx.preferredTargetKey,
          )!;
          objectiveType = 'INTERACT';
          objectiveTitle = script.step2Objective;
          nextAction = `Approach "${nearestB.label}" and press [F] to harmonize it.`;
          controlHint = '[F] Harmonize / Reinforce';
          destinationLabel = nearestB.label;
          targetPos = [nearestB.x, nearestB.z];
          targetKey = `${ctx.storyChapterId}:s2:beacon:${nearestB.id}`;
          interactionRadius = 2.8;
        } else if (nextObjectiveEnemy) {
          objectiveType = 'COMBAT';
          objectiveTitle = 'Defeat Remaining Beacon Guards';
          nextAction = 'All beacons activated! Clear the remaining guarding Echoes to proceed.';
          controlHint = 'Defeat Remaining Guards';
          destinationLabel = 'Remaining Guard';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s2:guard:${nextObjectiveEnemy.id}`;
        }
      } else if (script.step2Kind === 'RESCUE_CIVILIANS') {
        const unrescued = ctx.civilians.filter((c) => !c.rescued);
        const doneCount = ctx.civilians.length - unrescued.length;
        progressLabel = `${doneCount}/${ctx.civilians.length} Rescued`;
        if (unrescued.length > 0) {
          const nearestC = findBestPointItem(
            unrescued,
            (c) => c.position[0],
            (c) => c.position[2],
            (c) => c.id,
            ctx.playerX,
            ctx.playerZ,
            env,
            ctx.preferredTargetKey,
          )!;
          objectiveType = 'INTERACT';
          objectiveTitle = script.step2Objective;
          nextAction = `Reach trapped survivor ${nearestC.name} and press [F] to evacuate them safely.`;
          controlHint = '[F] Rescue Survivor';
          destinationLabel = `Survivor · ${nearestC.name}`;
          targetPos = [nearestC.position[0], nearestC.position[2]];
          targetKey = `${ctx.storyChapterId}:s2:civ:${nearestC.id}`;
          interactionRadius = 2.8;
        } else if (nextObjectiveEnemy) {
          objectiveType = 'COMBAT';
          objectiveTitle = 'Clear Remaining Pursuers';
          nextAction = 'All civilians rescued! Defeat the remaining Ravagers & Echoes.';
          controlHint = 'Defeat Remaining Guards';
          destinationLabel = 'Remaining Pursuer';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s2:guard:${nextObjectiveEnemy.id}`;
        }
      } else {
        // SHRINE_CONVERGENCE (Chapter 6 Step 2)
        if (ctx.fractureStabilize < 1) {
          objectiveType = ctx.resonance >= 100 ? 'ABILITY' : 'WALK';
          objectiveTitle = script.step2Objective;
          progressLabel = `${Math.round(ctx.fractureStabilize * 100)}%`;
          nextAction =
            ctx.resonance >= 100 && ctx.personality !== 'CONVERGENCE'
              ? 'Enter the Celestial Conduit ring [0, -6] and press [T] for Voluntary Convergence!'
              : 'Stand inside the Celestial Conduit ring [0, -6] while holding off the Vanguard.';
          controlHint =
            ctx.resonance >= 100 ? '[T] Convergence + Hold Ring' : 'Stand Inside Conduit Ring';
          destinationLabel = 'Celestial Conduit Ring';
          targetPos = [0, -6.0];
          targetKey = `${ctx.storyChapterId}:s2:conduit`;
        } else if (nextObjectiveEnemy) {
          objectiveType = 'COMBAT';
          objectiveTitle = 'Defeat Conduit Guardians';
          nextAction = 'Conduit stabilized! Clear the remaining vanguard to confront The Architect.';
          controlHint = 'Defeat Remaining Guardians';
          destinationLabel = 'Conduit Guardian';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s2:guard:${nextObjectiveEnemy.id}`;
        }
      }
    } else if (ctx.missionStage === 'STORY_STEP_3' && script) {
      if (script.step3Kind === 'SHRINE_RESTORE') {
        if (ctx.fractureStabilize < 1) {
          objectiveType = 'WALK';
          objectiveTitle = script.step3Objective;
          progressLabel = `${Math.round(ctx.fractureStabilize * 100)}%`;
          nextAction =
            'Enter the Moon Sanctuary Shrine ring at the north courtyard and hold it to 100%.';
          controlHint = 'Stand Inside Shrine Ring';
          destinationLabel = 'Moon Sanctuary Shrine';
          targetPos = [0, -6.0];
          targetKey = `${ctx.storyChapterId}:s3:shrine`;
        } else if (nextObjectiveEnemy) {
          objectiveType = 'COMBAT';
          objectiveTitle = 'Defeat the Moon Sanctuary Guardians';
          nextAction = 'Shrine stabilized! Defeat the remaining Shrine Guardians to finish Chapter 2.';
          controlHint = 'Defeat Guardians';
          destinationLabel = 'Shrine Guardian';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s3:guard:${nextObjectiveEnemy.id}`;
        }
      } else if (script.step3Kind === 'MIRROR_REFLECTION') {
        objectiveType = 'COMBAT';
        objectiveTitle = script.step3Objective;
        nextAction =
          'Vary melee combos and Sorrow ranged casts! Switch stances [Q] whenever Mirror Kael adapts to your current form.';
        controlHint = '[Q] Switch Stances · Vary Attacks';
        if (ctx.mirror.active && ctx.mirror.hp > 0) {
          destinationLabel = 'Adaptive Reflection';
          targetPos = [ctx.mirror.x, ctx.mirror.z];
          targetKey = `${ctx.storyChapterId}:s3:mirror`;
        }
      } else if (script.step3Kind === 'COORDINATED_GATEWAYS') {
        const remainingGateways = ctx.storyBeacons.filter((b) => !b.activated);
        const doneCount = ctx.storyBeacons.length - remainingGateways.length;
        progressLabel = `${doneCount}/${ctx.storyBeacons.length}`;
        if (remainingGateways.length > 0) {
          const nearestG = findBestPointItem(
            remainingGateways,
            (g) => g.x,
            (g) => g.z,
            (g) => g.id,
            ctx.playerX,
            ctx.playerZ,
            env,
            ctx.preferredTargetKey,
          )!;
          objectiveType = 'INTERACT';
          objectiveTitle = script.step3Objective;
          nextAction = `Move to "${nearestG.label}" and press [F] to lock the gateway.`;
          controlHint = '[F] Stabilize Gateway';
          destinationLabel = nearestG.label;
          targetPos = [nearestG.x, nearestG.z];
          targetKey = `${ctx.storyChapterId}:s3:gw:${nearestG.id}`;
          interactionRadius = 2.8;
        } else if (nextObjectiveEnemy) {
          objectiveType = 'COMBAT';
          objectiveTitle = 'Clear Sanctuary Gate Guards';
          nextAction = 'All 3 gateways stabilized! Defeat the remaining Sanctuary Guards.';
          controlHint = 'Defeat Remaining Guards';
          destinationLabel = 'Sanctuary Guard';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s3:guard:${nextObjectiveEnemy.id}`;
        }
      } else if (script.step3Kind === 'ARCHITECT_BOSS') {
        objectiveType = 'COMBAT';
        objectiveTitle = 'Confront and Defeat The Architect';
        nextAction =
          'Use Convergence [T] when Resonance hits 100%, counter windups with [Q], and break golden armor with Heavy [RMB].';
        controlHint = '[T] Convergence · [Q] Counter · [Space] Dodge';
        if (aliveBoss) {
          destinationLabel = 'The Architect';
          targetPos = [aliveBoss.x, aliveBoss.z];
          targetKey = `${ctx.storyChapterId}:s3:architect`;
        }
      } else {
        // ELITE_GUARD (Chapter 3)
        objectiveType = 'COMBAT';
        objectiveTitle = script.step3Objective;
        nextAction = script.step3SubObjective;
        controlHint = 'Heavy [RMB] Armor Break · [E] Skill';
        if (nextObjectiveEnemy) {
          destinationLabel = 'Branded War-Wardens';
          targetPos = [nextObjectiveEnemy.x, nextObjectiveEnemy.z];
          targetKey = `${ctx.storyChapterId}:s3:elite:${nextObjectiveEnemy.id}`;
        }
      }
    } else if (ctx.missionStage === 'EPILOGUE') {
      objectiveType = 'COMPLETE';
      objectiveTitle = `${chDef.shortTitle} · Complete`;
      nextAction =
        'Chapter objective complete! Enjoy the epilogue or continue to the next chapter / Warden Haven.';
      controlHint = 'Enter / Complete';
    }
  } else if (
    ctx.mode === 'FRACTURE_EXPEDITION' ||
    ctx.mode === 'DAILY_CHALLENGE'
  ) {
    const regionName =
      REGION_ATLAS.find((r) => r.id === ctx.arenaTheme)?.name ??
      'Lantern Crossing';
    const dir = ctx.expeditionDirector;
    if (ctx.missionStage === 'EXPEDITION_HUNT') {
      const rem = Math.max(0, dir.huntTarget - dir.huntKills);
      const nearest = findBestEnemy(
        ctx.enemies,
        ctx.playerX,
        ctx.playerZ,
        env,
        ctx.preferredTargetKey,
        () => true,
      );
      objectiveType = 'COMBAT';
      objectiveTitle = `Hunt Echoes across ${regionName}`;
      progressLabel = `${Math.min(dir.huntKills, dir.huntTarget)}/${dir.huntTarget}`;
      nextAction = `Defeat ${rem} more Echoes across the habitats to trigger the Regional Anomaly.`;
      controlHint = 'Hunt Habitat Packs';
      if (nearest) {
        destinationLabel = nearest.isRare ? 'Rare Echo' : 'Nearest Habitat Pack';
        targetPos = [nearest.x, nearest.z];
        targetKey = `exp:hunt:${nearest.id}`;
      }
    } else if (
      ctx.missionStage === 'EXPEDITION_ANOMALY' ||
      ctx.missionStage === 'EXPEDITION_BONUS_RISK'
    ) {
      const encLeft = countAliveForEncounter(ctx.enemies, dir.activeEncounterId);
      const nearestEnc = findBestEnemy(
        ctx.enemies,
        ctx.playerX,
        ctx.playerZ,
        env,
        ctx.preferredTargetKey,
        (e) => e.encounterId === dir.activeEncounterId,
      );
      objectiveType = 'COMBAT';
      objectiveTitle =
        ctx.missionStage === 'EXPEDITION_BONUS_RISK'
          ? `High-Risk Ambush`
          : `${dir.anomalyLabel || 'Regional Anomaly'}`;
      progressLabel = `${encLeft} Left`;
      nextAction =
        ctx.missionStage === 'EXPEDITION_BONUS_RISK'
          ? 'Defeat the Elite Fracture Ambush to complete extraction with +140 bonus Echo Shards.'
          : 'Clear the marked Anomaly targets near the Sanctuary to awaken The Shattered Seraph.';
      controlHint = 'Defeat Marked Anomaly Targets';
      if (nearestEnc) {
        destinationLabel =
          ctx.missionStage === 'EXPEDITION_BONUS_RISK'
            ? 'Elite Ambush'
            : dir.anomalyLabel || 'Spirit Anomaly';
        targetPos = [nearestEnc.x, nearestEnc.z];
        targetKey = `exp:enc:${nearestEnc.id}`;
      } else {
        destinationLabel = 'Sanctuary Anomaly Site';
        targetPos = [0, -11.0];
        targetKey = `exp:enc:staging:${ctx.missionStage}`;
      }
    } else if (ctx.missionStage === 'EXPEDITION_BOSS') {
      const boss = findBestEnemy(
        ctx.enemies,
        ctx.playerX,
        ctx.playerZ,
        env,
        ctx.preferredTargetKey,
        (e) => e.kind === 'MOURNING_KING',
      );
      objectiveType = 'COMBAT';
      objectiveTitle = 'Defeat The Shattered Seraph';
      nextAction =
        'Break the Guardian’s armor in Rage, counter windups with [Q], and clear the fight to unlock Extraction.';
      controlHint = '[Space] Dodge · [Q] Counter · [T] Converge';
      if (boss) {
        destinationLabel = 'The Shattered Seraph';
        targetPos = [boss.x, boss.z];
        targetKey = `exp:boss:${boss.id}`;
      } else {
        destinationLabel = 'Sanctuary Dais';
        targetPos = [0, -11.8];
        targetKey = 'exp:boss:staging';
      }
    }
  } else if (ctx.mode === 'TITAN_RAID') {
    const boss = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      (e) => e.kind === 'MOURNING_KING',
    );
    objectiveType = 'COMBAT';
    objectiveTitle = `Titan Raid (${ctx.difficulty}) · The Shattered Seraph`;
    nextAction = boss
      ? boss.armor > 0
        ? 'Phase 1: Shatter ceremonial armor with Rage combos & Heavy [RMB].'
        : `Phase ${boss.bossPhase}: Watch golden/violet telegraphs, Perfect Dodge [Space], and strike Sorrow weak points.`
      : 'Enter the Sanctuary courtyard to face The Shattered Seraph.';
    controlHint = '[Space] Perfect Dodge · [Q] Counter';
    destinationLabel = 'Sanctuary Dais · Shattered Seraph';
    targetPos = boss ? [boss.x, boss.z] : [0, -11.0];
    targetKey = boss ? `raid:${boss.id}` : 'raid:entrance';
  } else if (ctx.mode === 'CORE_RUN') {
    if (ctx.carryingCore) {
      objectiveType = 'WALK';
      objectiveTitle = 'Extract the Fracture Core';
      nextAction = 'Carry the Fracture Core south through Celestial Bridge to the South Extraction Gate.';
      controlHint = 'Reach Extraction Gate';
      destinationLabel = 'South Extraction Gate';
      targetPos = [0, 17.0];
      targetKey = 'corerun:extract';
    } else {
      objectiveType = 'INTERACT';
      objectiveTitle = 'Recover the Fracture Core';
      nextAction = 'Move to the Fracture Core and press [F] to pick it up.';
      controlHint = '[F] Pick Up Core';
      destinationLabel = 'Fracture Core';
      targetPos = [ctx.corePos[0], ctx.corePos[2]];
      targetKey = 'corerun:pickup';
    }
  } else if (ctx.mode === 'RIFT_RUSH') {
    const nearest = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      () => true,
    );
    objectiveType = nearest ? 'COMBAT' : 'WALK';
    objectiveTitle = `Rift Rush`;
    progressLabel = `Gate ${ctx.riftGateIdx + 1}/3`;
    nextAction = nearest
      ? 'Defeat the gate guardians, then step inside the glowing Rift Gate.'
      : 'Step inside the active Rift Gate ring to open the next rift!';
    controlHint = nearest ? 'Clear Gate Guardians' : 'Enter Rift Gate';
    destinationLabel = `Rift Gate ${ctx.riftGateIdx + 1}`;
    targetPos = nearest
      ? [nearest.x, nearest.z]
      : [ctx.riftGatePos[0], ctx.riftGatePos[2]];
    targetKey = nearest
      ? `rift:${ctx.riftGateIdx}:e:${nearest.id}`
      : `rift:${ctx.riftGateIdx}:gate`;
  } else if (ctx.mode === 'FRACTURE_CONTROL' || ctx.mode === 'WARDEN_CLASH') {
    objectiveType = 'WALK';
    objectiveTitle =
      ctx.mode === 'WARDEN_CLASH'
        ? 'Warden Clash 3v3 · Hold the Crystal Ring'
        : 'Fracture Control · Hold the Shrine Zone';
    nextAction =
      'Stay inside the glowing control ring while clearing rival threats until your score reaches 100.';
    controlHint = 'Hold Inside Ring';
    destinationLabel = 'Shrine Control Ring';
    targetPos = [ctx.controlZonePos[0], ctx.controlZonePos[2]];
    targetKey = `ctrl:${ctx.controlZonePos[0]},${ctx.controlZonePos[2]}`;
  } else if (ctx.mode === 'LAST_HOPE') {
    const unrescued = ctx.civilians.filter((c) => !c.rescued);
    if (unrescued.length > 0) {
      const c = unrescued[0];
      objectiveType = 'INTERACT';
      objectiveTitle = `Evacuate Survivors (${3 - unrescued.length}/3)`;
      nextAction = `Reach ${c.name} and press [F] to rescue before the Shelter falls.`;
      controlHint = '[F] Rescue Survivor';
      destinationLabel = c.name;
      targetPos = [c.position[0], c.position[2]];
      targetKey = `lasthope:civ:${c.id}`;
    } else {
      const foe = findBestEnemy(
        ctx.enemies,
        ctx.playerX,
        ctx.playerZ,
        env,
        ctx.preferredTargetKey,
        () => true,
      );
      objectiveType = 'COMBAT';
      objectiveTitle = 'Defend the Shelter';
      nextAction = 'All survivors evacuated! Defeat the remaining attacking Echoes.';
      controlHint = 'Clear Attackers';
      if (foe) {
        destinationLabel = 'Shelter Attacker';
        targetPos = [foe.x, foe.z];
        targetKey = `lasthope:foe:${foe.id}`;
      }
    }
  } else if (ctx.mode === 'MIRROR_DUEL') {
    objectiveType = 'COMBAT';
    objectiveTitle = 'Defeat Your Adaptive Reflection';
    nextAction =
      'Mix melee combos with Sorrow ranged casts and switch stances [Q] when the Reflection adapts.';
    controlHint = '[Q] Switch Stances';
    if (ctx.mirror.active && ctx.mirror.hp > 0) {
      destinationLabel = 'Adaptive Reflection';
      targetPos = [ctx.mirror.x, ctx.mirror.z];
      targetKey = 'mirror:duel';
    }
  } else if (ctx.mode === 'ECHO_HUNT') {
    const nearestNest = ctx.unbrokenNests[0];
    const nearest = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      () => true,
    );
    objectiveType = 'COMBAT';
    objectiveTitle = `Echo Hunt (${ctx.enemies.filter((e) => e.alive).length} Echoes · ${ctx.unbrokenNests.length} Nests)`;
    if (nearestNest && (!nearest || ctx.unbrokenNests.length > 0)) {
      const nestD = Math.hypot(
        nearestNest.position[0] - ctx.playerX,
        nearestNest.position[2] - ctx.playerZ,
      );
      const foeD = nearest
        ? Math.hypot(nearest.x - ctx.playerX, nearest.z - ctx.playerZ)
        : Infinity;
      if (nestD <= foeD || !nearest) {
        nextAction = 'Destroy all Echo Nests with attacks or skills, and defeat remaining Echoes before time expires.';
        destinationLabel = 'Fracture Nest';
        targetPos = [nearestNest.position[0], nearestNest.position[2]];
        targetKey = `hunt:nest:${nearestNest.id}`;
      } else {
        nextAction = 'Defeat remaining Echoes and Fracture Nests before the timer expires.';
        destinationLabel = 'Hunting Target';
        targetPos = [nearest.x, nearest.z];
        targetKey = `hunt:foe:${nearest.id}`;
      }
    } else if (nearest) {
      nextAction = 'Defeat all remaining Echoes before the hunt timer expires.';
      destinationLabel = 'Hunting Target';
      targetPos = [nearest.x, nearest.z];
      targetKey = `hunt:foe:${nearest.id}`;
    }
    controlHint = 'Attack Nests & Echoes';
  } else {
    // THE_ABYSS / ECHO_OUTBREAK fallback
    const nearest = findBestEnemy(
      ctx.enemies,
      ctx.playerX,
      ctx.playerZ,
      env,
      ctx.preferredTargetKey,
      () => true,
    );
    objectiveType = 'COMBAT';
    objectiveTitle =
      ctx.mode === 'THE_ABYSS'
        ? `The Abyss · Chamber ${ctx.abyssRoom}/${ctx.abyssTotalRooms}`
        : `Echo Outbreak · Wave ${ctx.outbreakWave}/4`;
    nextAction = nearest
      ? 'Defeat all remaining chamber enemies to unlock your next Resonance blessing.'
      : 'Chamber cleared — prepare for the next encounter.';
    controlHint = 'Clear All Enemies';
    if (nearest) {
      destinationLabel = 'Chamber Threat';
      targetPos = [nearest.x, nearest.z];
      targetKey = `${ctx.mode}:${nearest.id}`;
    }
  }

  // Optional Exploration Map Selection (never alters authoritative mission progression!)
  let isOptionalRoute = false;
  let optionalTargetLabel: string | null = null;
  if (
    ctx.customTarget &&
    !ctx.cinematicActive &&
    !ctx.abyssChoiceOpen &&
    !ctx.expeditionRiskOffer
  ) {
    isOptionalRoute = true;
    optionalTargetLabel = ctx.customTarget.label;
    destinationLabel = ctx.customTarget.label;
    targetPos = [ctx.customTarget.pos[0], ctx.customTarget.pos[1]];
    targetKey = `opt:${ctx.customTarget.key}`;
    interactionRadius =
      ctx.customTarget.kind === 'NPC' ||
      ctx.customTarget.kind === 'FACILITY' ||
      ctx.customTarget.kind === 'SHRINE'
        ? 2.8
        : 0;
  }

  let distanceM: number | null = null;
  let reachable = false;
  let routeStatus: NavRouteStatus = 'NO_DESTINATION';
  let routeNote = '';
  let routeEndpointPos: readonly [number, number] | null = null;
  let routePoints: ReadonlyArray<readonly [number, number]> =
    Object.freeze([]);

  if (targetPos && !ctx.cinematicActive) {
    const route = routeCache
      ? routeCache.getOrUpdate(
          ctx.playerX,
          ctx.playerZ,
          targetKey,
          targetPos,
          env,
          interactionRadius,
        )
      : computeObstacleAwareRoute(
          ctx.playerX,
          ctx.playerZ,
          targetPos[0],
          targetPos[1],
          env,
          interactionRadius,
        );
    routeStatus = route.status;
    routeNote = route.note;
    routePoints = route.points;
    reachable =
      route.status === 'DIRECT' ||
      route.status === 'ROUTED' ||
      route.status === 'NEAREST_WAYPOINT';
    if (route.points.length > 0) {
      const ep = route.points[route.points.length - 1];
      routeEndpointPos = Object.freeze([ep[0], ep[1]] as const);
      distanceM = Math.round(
        Math.hypot(ep[0] - ctx.playerX, ep[1] - ctx.playerZ),
      );
    } else {
      distanceM = Math.round(
        Math.hypot(targetPos[0] - ctx.playerX, targetPos[1] - ctx.playerZ),
      );
    }
  } else if (routeCache) {
    routeCache.clear();
  }

  const canShowTrail = Boolean(targetPos && reachable && routeEndpointPos);
  return {
    missionName,
    objectiveTitle,
    progressLabel,
    nextAction,
    objectiveType,
    controlHint,
    destinationLabel,
    targetPos,
    routeEndpointPos,
    routePoints,
    targetKey,
    distanceM,
    reachable,
    routeStatus,
    routeNote,
    canShowTrail,
    trailActive: Boolean(ctx.trailActive && canShowTrail && !ctx.cinematicActive),
    isOptionalRoute,
    optionalTargetLabel,
    optionalTip,
    hqTargetId: ctx.hqTargetId,
  };
}
