import * as THREE from 'three';
import type {EnemyRuntimeTransform} from '../components/EnemiesAndBoss';
import type {ArenaThemeId, EnemyKind, GameMode} from '../types';
import type {EnemyLogic} from './combatSystem';
import {
  isInCanalWater,
  isInsideObstacle,
  resolveCreatureObstaclePush,
} from './expeditionDirector';

export interface EnemyAiCallbacks {
  onPlayerHit: (rawDmg: number, sourceLabel: string) => void;
  onShelterHit: (dmg: number) => void;
  onRingImpact: (x: number, z: number, radius: number, kind?: string) => void;
  onCrossImpact: (x: number, z: number, radius: number) => void;
  onSupportBuff: (x: number, z: number) => void;
  onMimicAmbush: (x: number, z: number) => void;
  onSpawnProjectile: (
    x: number,
    y: number,
    z: number,
    dx: number,
    dz: number,
    damage: number,
  ) => boolean | void;
  onSpawnHazardZone?: (x: number, z: number, radius: number) => void;
  onSummonAdds: (
    specs: Array<{kind: EnemyKind; x: number; z: number}>,
  ) => void;
  onBossPhaseChange: (phase: number) => void;
}

// ============================================================================\n// ZERO-GC UNIFORM SPATIAL HASH GRID (5m cells over [-30..30] => 12x12 = 144)\n// ============================================================================
const AI_GRID_MIN = -30;
const AI_GRID_CELL = 5.0;
const AI_GRID_DIM = 12;
const AI_GRID_CELLS = AI_GRID_DIM * AI_GRID_DIM;
const _aiHead = new Int32Array(AI_GRID_CELLS);
let _aiNext = new Int32Array(64);
let _aiTickParity = 0;

function cellCoord(v: number): number {
  const c = Math.floor((v - AI_GRID_MIN) / AI_GRID_CELL);
  return c < 0 ? 0 : c >= AI_GRID_DIM ? AI_GRID_DIM - 1 : c;
}

function ensureAiBackingCapacity(n: number): void {
  if (n <= _aiNext.length) return;
  _aiNext = new Int32Array(Math.max(64, n * 2));
}

/**
 * Encapsulated combat collision spatial hash grid.
 * Keeping each instance self-contained guarantees diagnostics/tests creating their own
 * grid via `createEnemySpatialGrid()` NEVER steal or corrupt live scene ownership!
 */
export class EnemySpatialGrid {
  private colHead = new Int32Array(AI_GRID_CELLS).fill(-1);
  private colNext = new Int32Array(64);
  private colCell = new Int32Array(64).fill(-1);
  private outOrderScratch = new Int32Array(64);
  private lastIndexedEnemies: readonly EnemyLogic[] | null = null;
  private lastIndexedCount = 0;
  private dirty = true;

  private ensureCapacity(n: number): void {
    if (n <= this.colNext.length && n <= this.outOrderScratch.length) return;
    const cap = Math.max(64, n * 2);
    if (this.colNext.length < n) {
      const nextColNext = new Int32Array(cap);
      const nextColCell = new Int32Array(cap).fill(-1);
      nextColNext.set(this.colNext);
      nextColCell.set(this.colCell);
      this.colNext = nextColNext;
      this.colCell = nextColCell;
    }
    if (this.outOrderScratch.length < n) {
      this.outOrderScratch = new Int32Array(cap);
    }
  }

  invalidate(): void {
    this.dirty = true;
  }

  ensure(enemies: readonly EnemyLogic[]): void {
    const n = enemies.length;
    this.ensureCapacity(n);
    this.colHead.fill(-1);
    for (let i = 0; i < n; i++) {
      const m = enemies[i];
      if (!m.alive) {
        this.colCell[i] = -1;
        continue;
      }
      const cell = cellCoord(m.z) * AI_GRID_DIM + cellCoord(m.x);
      this.colCell[i] = cell;
      this.colNext[i] = this.colHead[cell];
      this.colHead[cell] = i;
    }
    this.lastIndexedEnemies = enemies;
    this.lastIndexedCount = n;
    this.dirty = false;
  }

  updateMember(enemies: readonly EnemyLogic[], idx: number): void {
    if (
      this.dirty ||
      this.lastIndexedEnemies !== enemies ||
      this.lastIndexedCount !== enemies.length ||
      idx < 0 ||
      idx >= enemies.length
    ) {
      this.dirty = true;
      return;
    }
    const m = enemies[idx];
    const nextCell = m.alive
      ? cellCoord(m.z) * AI_GRID_DIM + cellCoord(m.x)
      : -1;
    const oldCell = this.colCell[idx];
    if (oldCell === nextCell) return;

    if (oldCell >= 0 && oldCell < AI_GRID_CELLS) {
      let prev = -1;
      let cur = this.colHead[oldCell];
      while (cur !== -1) {
        if (cur === idx) {
          if (prev === -1) this.colHead[oldCell] = this.colNext[cur];
          else this.colNext[prev] = this.colNext[cur];
          break;
        }
        prev = cur;
        cur = this.colNext[cur];
      }
    }
    this.colCell[idx] = nextCell;
    if (nextCell >= 0 && nextCell < AI_GRID_CELLS) {
      this.colNext[idx] = this.colHead[nextCell];
      this.colHead[nextCell] = idx;
    } else {
      this.colNext[idx] = -1;
    }
  }

  queryNear(
    enemies: readonly EnemyLogic[],
    x: number,
    z: number,
    radius: number,
    out: EnemyLogic[],
  ): void {
    out.length = 0;
    const n = enemies.length;
    if (n === 0) return;
    if (
      this.dirty ||
      this.lastIndexedEnemies !== enemies ||
      this.lastIndexedCount !== n
    ) {
      this.ensure(enemies);
    } else {
      this.ensureCapacity(n);
    }

    const padRadius = radius + 2.4;
    const minCx = cellCoord(x - padRadius);
    const maxCx = cellCoord(x + padRadius);
    const minCz = cellCoord(z - padRadius);
    const maxCz = cellCoord(z + padRadius);
    const radSq = padRadius * padRadius;
    for (let cz = minCz; cz <= maxCz; cz++) {
      const row = cz * AI_GRID_DIM;
      for (let cx = minCx; cx <= maxCx; cx++) {
        let idx = this.colHead[row + cx];
        while (idx !== -1) {
          const curIdx = idx;
          const e = enemies[curIdx];
          idx = this.colNext[curIdx];
          if (!e || !e.alive) continue;
          const dx = e.x - x;
          const dz = e.z - z;
          if (dx * dx + dz * dz <= radSq) {
            let insertPos = out.length;
            out.push(e);
            this.outOrderScratch[insertPos] = curIdx;
            while (
              insertPos > 0 &&
              this.outOrderScratch[insertPos - 1] >
                this.outOrderScratch[insertPos]
            ) {
              const tmpE = out[insertPos - 1];
              out[insertPos - 1] = out[insertPos];
              out[insertPos] = tmpE;
              const tmpI = this.outOrderScratch[insertPos - 1];
              this.outOrderScratch[insertPos - 1] =
                this.outOrderScratch[insertPos];
              this.outOrderScratch[insertPos] = tmpI;
              insertPos -= 1;
            }
          }
        }
      }
    }
  }
}

export function createEnemySpatialGrid(): EnemySpatialGrid {
  return new EnemySpatialGrid();
}

const liveEnemySpatialGrid = new EnemySpatialGrid();

export function invalidateEnemySpatialGrid(): void {
  liveEnemySpatialGrid.invalidate();
}

export function ensureEnemySpatialGrid(enemies: readonly EnemyLogic[]): void {
  liveEnemySpatialGrid.ensure(enemies);
}

export function updateEnemySpatialMember(
  enemies: readonly EnemyLogic[],
  idx: number,
): void {
  liveEnemySpatialGrid.updateMember(enemies, idx);
}

export function queryEnemiesNear(
  enemies: readonly EnemyLogic[],
  x: number,
  z: number,
  radius: number,
  out: EnemyLogic[],
): void {
  liveEnemySpatialGrid.queryNear(enemies, x, z, radius, out);
}

export function stepEnemyAiList(
  enemies: EnemyLogic[],
  runtimeMap: Map<string, EnemyRuntimeTransform>,
  playerX: number,
  playerZ: number,
  playerSanctuaryActive: boolean,
  mode: GameMode,
  dt: number,
  cb: EnemyAiCallbacks,
  region: ArenaThemeId = 'LANTERN_CROSSING',
  rng: () => number = Math.random,
  maxSimultaneousAttackers = 3,
) {
  const n = enemies.length;
  ensureAiBackingCapacity(n);
  _aiHead.fill(-1);
  _aiTickParity = (_aiTickParity + 1) & 1;

  let aliveCount = 0;
  let activeAttackerSlots = 0;
  let injuredAlly: EnemyLogic | undefined;

  for (let i = 0; i < n; i++) {
    const m = enemies[i];
    if (!m.alive) continue;
    aliveCount += 1;
    if (
      m.kind !== 'MOURNING_KING' &&
      (m.telegraphTimer > 0 || m.chargeLeft > 0)
    ) {
      activeAttackerSlots += 1;
    }
    if (
      !injuredAlly &&
      m.kind !== 'SENTINEL' &&
      m.kind !== 'MOURNING_KING' &&
      m.hp < m.maxHp * 0.65
    ) {
      injuredAlly = m;
    }
    const cell = cellCoord(m.z) * AI_GRID_DIM + cellCoord(m.x);
    _aiNext[i] = _aiHead[cell];
    _aiHead[cell] = i;
  }
  const anyAllyTelegraphing = activeAttackerSlots > 0;

  for (let i = 0; i < n; i++) {
    const e = enemies[i];
    const rt = runtimeMap.get(e.id);

    // Smooth Defeat Dissolve Animation before disappearing
    if (!e.alive) {
      if (e.defeatTimer > 0) {
        e.defeatTimer = Math.max(0, e.defeatTimer - dt);
        if (rt) {
          rt.defeatProgress = 1 - e.defeatTimer / 0.55;
          rt.alive = true;
        }
      } else if (rt) {
        rt.alive = false;
      }
      continue;
    }

    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.armorBreakAnim && e.armorBreakAnim > 0) {
      e.armorBreakAnim = Math.max(0, e.armorBreakAnim - dt);
    }
    e.attackAnim = Math.max(0, e.attackAnim - dt);
    e.recoveryTimer = Math.max(0, e.recoveryTimer - dt);
    e.retreatTimer = Math.max(0, e.retreatTimer - dt);
    e.supportBuffLeft = Math.max(0, e.supportBuffLeft - dt);

    // Continuous authoritative Boss Phase Transition check (never skipped during cooldowns or stuns!)
    if (e.kind === 'MOURNING_KING' && e.maxHp > 0 && e.spawnTimer <= 0) {
      const hpRatio = e.hp / e.maxHp;
      const nextPhase = hpRatio < 0.35 ? 3 : hpRatio < 0.7 ? 2 : 1;
      if (nextPhase > e.bossPhase) {
        e.bossPhase = nextPhase;
        e.armor = Math.round(e.maxArmor * (nextPhase === 2 ? 0.45 : 0.35));
        e.stunTimer = 0;
        e.recoveryTimer = 0;
        e.chargeLeft = 0;
        e.telegraphType = 'ring';
        e.telegraphDuration = 0.58;
        e.telegraphTimer = 0.58;
        e.telegraphRadius = nextPhase === 3 ? 6.6 : 5.4;
        e.attackCd = 1.35;
        cb.onBossPhaseChange(nextPhase);
      }
    }

    // Entrance materialization window (gives players clear visual anticipation before the creature attacks)
    if (e.spawnTimer > 0) {
      e.spawnTimer = Math.max(0, e.spawnTimer - dt);
      e.moving = false;
      if (rt) {
        rt.x = e.x;
        rt.y = e.y;
        rt.z = e.z;
        rt.rotY = e.rotY;
        rt.hp = e.hp;
        rt.armor = e.armor;
        rt.spawnProgress = 1 - e.spawnTimer / 0.65;
        rt.roaming = false;
        rt.alive = true;
      }
      continue;
    }

    // Elite Modifier: REGENERATING
    if (e.eliteModifier === 'REGENERATING' && e.hp < e.maxHp && e.hitFlash <= 0) {
      e.hp = Math.min(e.maxHp, e.hp + dt * 10);
    }
    // Elite Modifier: FRACTURE_INFUSED periodic crackle aura
    if (
      e.eliteModifier === 'FRACTURE_INFUSED' &&
      Math.hypot(playerX - e.x, playerZ - e.z) < 2.1 &&
      rng() < dt * 0.7
    ) {
      cb.onPlayerHit(7, 'Fracture-Infused Aura — Keep spacing!');
    }

    // Airborne launch & juggle physics
    if (e.y > 0 || e.vy > 0) {
      e.y += e.vy * dt;
      e.vy -= 22 * dt;
      if (e.y <= 0) {
        e.y = 0;
        e.vy = 0;
      }
    }

    if (e.isTraining && e.hp < e.maxHp * 0.2) {
      e.hp = e.maxHp;
      e.armor = e.maxArmor;
    }

    // MIMIC Ambush Behaviour: stays disguised as an innocent crystal/crate until Kael nears or hits it
    if (e.kind === 'MIMIC' && e.disguised) {
      const distP = Math.hypot(playerX - e.x, playerZ - e.z);
      if (distP < 5.0 || e.hitFlash > 0) {
        e.disguised = false;
        e.telegraphType = 'ring';
        e.telegraphDuration = 0.45;
        e.telegraphTimer = 0.45;
        e.telegraphRadius = 3.1;
        cb.onMimicAmbush(e.x, e.z);
      }
      if (rt) {
        rt.x = e.x;
        rt.y = e.y;
        rt.z = e.z;
        rt.disguised = true;
        rt.hp = e.hp;
        rt.armor = e.armor;
        rt.alive = true;
      }
      continue;
    }

    if (e.stunTimer > 0 || e.y > 0.25) {
      e.stunTimer = Math.max(0, e.stunTimer - dt);
      e.telegraphType = 'none';
      e.telegraphTimer = 0;
      e.x += e.vx * dt;
      e.z += e.vz * dt;
      e.vx *= Math.exp(-6 * dt);
      e.vz *= Math.exp(-6 * dt);
      e.x = THREE.MathUtils.clamp(e.x, -23.5, 23.5);
      e.z = THREE.MathUtils.clamp(e.z, -23.5, 23.5);
      if (rt) {
        rt.x = e.x;
        rt.y = e.y;
        rt.z = e.z;
        rt.hp = e.hp;
        rt.armor = e.armor;
        rt.hitFlash = e.hitFlash;
        rt.hitDirX = e.hitDirX ?? 0;
        rt.hitDirZ = e.hitDirZ ?? 0;
        rt.armorBreakAnim = e.armorBreakAnim ?? 0;
        rt.stunTimer = e.stunTimer;
        rt.marked = e.marked;
        rt.disguised = false;
        rt.telegraphType = 'none';
        rt.recoveryActive = false;
      }
      continue;
    }

    e.x += e.vx * dt;
    e.z += e.vz * dt;
    e.vx *= Math.exp(-8 * dt);
    e.vz *= Math.exp(-8 * dt);
    e.x = THREE.MathUtils.clamp(e.x, -23.5, 23.5);
    e.z = THREE.MathUtils.clamp(e.z, -23.5, 23.5);

    const sentinelShieldSpotX =
      e.kind === 'SENTINEL' && injuredAlly
        ? THREE.MathUtils.lerp(injuredAlly.x, playerX, 0.42)
        : playerX;
    const sentinelShieldSpotZ =
      e.kind === 'SENTINEL' && injuredAlly
        ? THREE.MathUtils.lerp(injuredAlly.z, playerZ, 0.42)
        : playerZ;

    const targetX =
      mode === 'LAST_HOPE' && e.targetShelter
        ? THREE.MathUtils.lerp(-13, playerX, 0.32)
        : sentinelShieldSpotX;
    const targetZ =
      mode === 'LAST_HOPE' && e.targetShelter
        ? THREE.MathUtils.lerp(14, playerZ, 0.32)
        : sentinelShieldSpotZ;

    if (!Number.isFinite(e.x) || !Number.isFinite(e.z)) {
      e.x = 0;
      e.z = 0;
      e.vx = 0;
      e.vz = 0;
    }
    const pdx = playerX - e.x;
    const pdz = playerZ - e.z;
    const distToPlayerSq = pdx * pdx + pdz * pdz;
    const buffSpeedMult = e.supportBuffLeft > 0 ? 1.25 : 1.0;

    // Distant non-critical ambient AI staggering (>20m, unprovoked, non-boss, resting/roaming)
    const isDistantAmbient =
      distToPlayerSq > 400.0 &&
      e.kind !== 'MOURNING_KING' &&
      e.role !== 'GUARDIAN' &&
      e.hitFlash <= 0 &&
      e.hp >= e.maxHp &&
      e.telegraphType === 'none' &&
      e.chargeLeft <= 0 &&
      e.supportBuffLeft <= 0 &&
      (e.aiState === 'RESTING' || e.aiState === 'ROAMING');
    if (isDistantAmbient && (i & 1) !== _aiTickParity) {
      continue;
    }
    const dx = targetX - e.x;
    const dz = targetZ - e.z;
    const dist = Math.hypot(dx, dz) || 0.01;
    const distToPlayer = Math.sqrt(distToPlayerSq);
    const stepDt = isDistantAmbient ? dt * 2.0 : dt;

    // 7-State Living Habitat AI: RESTING -> ROAMING -> OBSERVING -> ALERT -> ENGAGING -> RECOVERING -> RETURNING
    // Powers natural habitat wandering in Expeditions AND optional ambient wildlife in Story chapters!
    const canHabitatRoam =
      (mode === 'FRACTURE_EXPEDITION' ||
        mode === 'DAILY_CHALLENGE' ||
        mode === 'STORY') &&
      !e.isTraining &&
      (e.role === 'ROAMING' || e.role === 'RARE' || e.role === 'ELITE') &&
      !e.encounterId &&
      e.kind !== 'MOURNING_KING' &&
      typeof e.homeX === 'number' &&
      typeof e.homeZ === 'number';

    if (canHabitatRoam) {
      const hx = e.homeX!;
      const hz = e.homeZ!;
      const distHome = Math.hypot(e.x - hx, e.z - hz);
      const provoked = e.hitFlash > 0 || e.hp < e.maxHp;

      if (e.aiState === 'ENGAGING' || e.aiState === 'RECOVERING') {
        if (
          e.chargeLeft <= 0 &&
          e.telegraphTimer <= 0 &&
          !provoked &&
          (distToPlayer > 18.5 || (distHome > 16.5 && distToPlayer > 11.5))
        ) {
          e.aiState = 'RETURNING';
          e.alerted = false;
        }
      } else if (e.aiState === 'RETURNING') {
        if (provoked || distToPlayer < 9.5) {
          e.aiState = 'ENGAGING';
          e.alerted = true;
        } else if (distHome < (e.roamRadius ?? 4.2) * 0.75) {
          e.aiState = 'RESTING';
          e.roamWaitTimer = 1.1 + rng() * 1.4;
        }
      } else if (e.aiState === 'ALERT') {
        e.stateTimer = Math.max(0, e.stateTimer - dt);
        if (provoked || e.stateTimer <= 0 || distToPlayer < 8.5) {
          e.aiState = 'ENGAGING';
          e.alerted = true;
          // Alert nearby pack-mates in the same habitat via spatial hash (5x5 = >= 10m)
          const ecx = cellCoord(e.x);
          const ecz = cellCoord(e.z);
          const minCz = ecz > 1 ? ecz - 2 : 0;
          const maxCz = ecz < AI_GRID_DIM - 2 ? ecz + 2 : AI_GRID_DIM - 1;
          const minCx = ecx > 1 ? ecx - 2 : 0;
          const maxCx = ecx < AI_GRID_DIM - 2 ? ecx + 2 : AI_GRID_DIM - 1;
          for (let cz = minCz; cz <= maxCz; cz++) {
            const row = cz * AI_GRID_DIM;
            for (let cx = minCx; cx <= maxCx; cx++) {
              let idx = _aiHead[row + cx];
              while (idx !== -1) {
                const ally = enemies[idx];
                idx = _aiNext[idx];
                if (
                  ally.id !== e.id &&
                  ally.habitatId === e.habitatId &&
                  (ally.aiState === 'RESTING' ||
                    ally.aiState === 'ROAMING' ||
                    ally.aiState === 'OBSERVING') &&
                  Math.hypot(ally.x - e.x, ally.z - e.z) < 6.4
                ) {
                  ally.aiState = 'ALERT';
                  ally.stateTimer = 0.28;
                }
              }
            }
          }
        }
      } else if (e.aiState === 'OBSERVING') {
        e.stateTimer = Math.max(0, e.stateTimer - dt);
        if (provoked || distToPlayer < 10.6) {
          e.aiState = 'ALERT';
          e.stateTimer = 0.32;
        } else if (distToPlayer > 15.8) {
          e.aiState = 'ROAMING';
        } else if (e.stateTimer <= 0) {
          e.aiState = 'ALERT';
          e.stateTimer = 0.28;
        }
      } else {
        // RESTING or ROAMING
        if (provoked || distToPlayer < 10.4) {
          e.aiState = 'ALERT';
          e.stateTimer = provoked ? 0.12 : 0.32;
        } else if (distToPlayer < 14.5) {
          e.aiState = 'OBSERVING';
          e.stateTimer = 0.55;
        }
      }
    } else if (e.aiState !== 'RECOVERING') {
      e.aiState = 'ENGAGING';
    }

    if (
      canHabitatRoam &&
      e.aiState !== 'ENGAGING' &&
      e.aiState !== 'RECOVERING' &&
      e.chargeLeft <= 0 &&
      e.telegraphTimer <= 0
    ) {
      const hx = e.homeX!;
      const hz = e.homeZ!;
      const rRad = e.roamRadius ?? 4.2;
      e.roaming = e.aiState !== 'ALERT';

      if (e.aiState === 'OBSERVING' || e.aiState === 'ALERT') {
        // Turn smoothly toward Kael to size him up / signal pack alert
        const desiredYaw = Math.atan2(playerX - e.x, playerZ - e.z) + Math.PI;
        const turnD =
          THREE.MathUtils.euclideanModulo(
            desiredYaw - e.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        e.rotY += THREE.MathUtils.clamp(turnD, -6.5 * dt, 6.5 * dt);
        e.moving = false;
      } else if (e.aiState === 'RETURNING') {
        const rdx = hx - e.x;
        const rdz = hz - e.z;
        const rDist = Math.hypot(rdx, rdz) || 1;
        const returnSpeed = e.speed * 0.65;
        e.x += (rdx / rDist) * returnSpeed * dt;
        e.z += (rdz / rDist) * returnSpeed * dt;
        const desiredYaw = Math.atan2(rdx, rdz) + Math.PI;
        const turnD =
          THREE.MathUtils.euclideanModulo(
            desiredYaw - e.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        e.rotY += THREE.MathUtils.clamp(turnD, -4.8 * dt, 4.8 * dt);
        e.moving = true;
      } else {
        // RESTING / ROAMING inside validated habitat area
        e.roamWaitTimer = Math.max(0, (e.roamWaitTimer ?? 0) - stepDt);
        if (e.roamWaitTimer > 0) {
          e.aiState = 'RESTING';
          e.moving = false;
        } else {
          e.aiState = 'ROAMING';
          if (
            typeof e.roamTargetX !== 'number' ||
            typeof e.roamTargetZ !== 'number' ||
            Math.hypot(e.roamTargetX - e.x, e.roamTargetZ - e.z) < 0.75
          ) {
            let pickedX = hx;
            let pickedZ = hz;
            for (let tries = 0; tries < 6; tries++) {
              const ang = rng() * Math.PI * 2;
              const r = (0.3 + rng() * 0.7) * rRad;
              const tx = THREE.MathUtils.clamp(hx + Math.cos(ang) * r, -21.5, 21.5);
              const tz = THREE.MathUtils.clamp(hz + Math.sin(ang) * r, -21.5, 21.5);
              if (
                !isInsideObstacle(tx, tz, 0.85, region) &&
                !isInCanalWater(tx, tz)
              ) {
                pickedX = tx;
                pickedZ = tz;
                break;
              }
            }
            e.roamTargetX = pickedX;
            e.roamTargetZ = pickedZ;
            e.roamWaitTimer = 1.1 + rng() * 2.0;
            e.aiState = 'RESTING';
            e.moving = false;
          } else {
            const rdx = e.roamTargetX - e.x;
            const rdz = e.roamTargetZ - e.z;
            const rDist = Math.hypot(rdx, rdz) || 1;
            const roamSpeed = e.speed * 0.44;
            e.x += (rdx / rDist) * roamSpeed * stepDt;
            e.z += (rdz / rDist) * roamSpeed * stepDt;
            const desiredYaw = Math.atan2(rdx, rdz) + Math.PI;
            const turnD =
              THREE.MathUtils.euclideanModulo(
                desiredYaw - e.rotY + Math.PI,
                Math.PI * 2,
              ) - Math.PI;
            e.rotY += THREE.MathUtils.clamp(turnD, -4.2 * stepDt, 4.2 * stepDt);
            e.moving = true;
          }
        }
      }

      resolveCreatureObstaclePush(e, region);

      if (rt) {
        rt.x = e.x;
        rt.y = e.y;
        rt.z = e.z;
        rt.rotY = e.rotY;
        rt.hp = e.hp;
        rt.armor = e.armor;
        rt.hitFlash = e.hitFlash;
        rt.hitDirX = e.hitDirX ?? 0;
        rt.hitDirZ = e.hitDirZ ?? 0;
        rt.armorBreakAnim = e.armorBreakAnim ?? 0;
        rt.stunTimer = 0;
        rt.marked = e.marked;
        rt.disguised = false;
        rt.supportBuffed = e.supportBuffLeft > 0;
        rt.recoveryActive = false;
        rt.telegraphType = 'none';
        rt.telegraphProgress = 0;
        rt.moving = Boolean(e.moving);
        rt.roaming = e.aiState !== 'ALERT';
        rt.spawnProgress = 1;
        rt.attackAnim = 0;
        rt.bossPhase = e.bossPhase;
        rt.defeatProgress = 0;
        rt.alive = e.alive;
      }
      continue;
    }
    e.roaming = false;
    e.aiState = e.recoveryTimer > 0 ? 'RECOVERING' : 'ENGAGING';

    if (e.chargeLeft > 0) {
      e.chargeLeft -= dt;
      const chargeSpeed =
        e.kind === 'EMBER_FOX' || e.kind === 'ASTRAL_SERPENT' ? 16.2 : 14.5;
      e.x += e.chargeDirX * chargeSpeed * dt;
      e.z += e.chargeDirZ * chargeSpeed * dt;
      e.moving = true;
      if (distToPlayer < e.radius + 0.9) {
        cb.onPlayerHit(
          e.damage,
          `${e.kind.replace('_', ' ')} Charge — Time Space to Perfect Dodge!`,
        );
      }
      if (e.chargeLeft <= 0) {
        if (e.kind === 'EMBER_FOX') {
          cb.onSpawnHazardZone?.(e.x, e.z, 2.0);
        }
        e.recoveryTimer =
          e.kind === 'MOURNING_KING'
            ? 1.4
            : e.kind === 'ASTRAL_SERPENT'
              ? 0.95
              : 0.75;
      }
    } else if (e.telegraphTimer > 0) {
      e.telegraphTimer -= dt;
      e.moving = false;
      if (e.telegraphTimer <= 0) {
        e.attackAnim = 0.32;
        if (e.telegraphType === 'charge') {
          e.chargeLeft = e.kind === 'MOURNING_KING' ? 0.65 : 0.45;
        } else if (e.telegraphType === 'ring') {
          cb.onRingImpact(e.x, e.z, e.telegraphRadius, e.kind);
          if (distToPlayer <= e.telegraphRadius) {
            cb.onPlayerHit(
              e.damage * 1.15,
              `${e.kind.replace(/_/g, ' ')} Slam — Step out of ring or Space to Perfect Dodge!`,
            );
          }
          e.recoveryTimer = e.kind === 'MOURNING_KING' ? 1.55 : 0.75;
          if (
            e.kind === 'HOLLOW' ||
            e.kind === 'SHARDHOUND' ||
            e.kind === 'EMBER_FOX'
          ) {
            e.retreatTimer = 0.85; // Brief tactical hop-back after strike!
          }
          if (e.kind === 'THORN_GUARDIAN') {
            cb.onSpawnHazardZone?.(playerX, playerZ, 2.4);
          }
        } else if (e.telegraphType === 'cross') {
          cb.onCrossImpact(e.x, e.z, e.telegraphRadius);
          if (
            Math.abs(playerX - e.x) < 1.9 ||
            Math.abs(playerZ - e.z) < 1.9
          ) {
            if (distToPlayer < e.telegraphRadius) {
              cb.onPlayerHit(
                e.damage * 1.25,
                e.kind === 'ASTRAL_SERPENT'
                  ? 'Astral Serpent Cross-Wave — Sidestep diagonally!'
                  : 'Shattered Seraph Cross Cleave — Sidestep diagonally!',
              );
            }
          }
          e.recoveryTimer = e.kind === 'MOURNING_KING' ? 1.65 : 1.15;
        } else if (e.telegraphType === 'buff') {
          // LAMENT Support Pulse: heals & shields nearby allies via spatial hash!
          cb.onSupportBuff(e.x, e.z);
          const ecx = cellCoord(e.x);
          const ecz = cellCoord(e.z);
          const minCz = ecz > 1 ? ecz - 2 : 0;
          const maxCz = ecz < AI_GRID_DIM - 2 ? ecz + 2 : AI_GRID_DIM - 1;
          const minCx = ecx > 1 ? ecx - 2 : 0;
          const maxCx = ecx < AI_GRID_DIM - 2 ? ecx + 2 : AI_GRID_DIM - 1;
          for (let cz = minCz; cz <= maxCz; cz++) {
            const row = cz * AI_GRID_DIM;
            for (let cx = minCx; cx <= maxCx; cx++) {
              let idx = _aiHead[row + cx];
              while (idx !== -1) {
                const ally = enemies[idx];
                idx = _aiNext[idx];
                if (
                  ally.id !== e.id &&
                  Math.hypot(ally.x - e.x, ally.z - e.z) < 9.5
                ) {
                  ally.hp = Math.min(ally.maxHp, ally.hp + 34);
                  ally.supportBuffLeft = 6.5;
                  if (ally.maxArmor > 0) {
                    ally.armor = Math.min(ally.maxArmor, ally.armor + 28);
                  }
                }
              }
            }
          }
          e.recoveryTimer = 0.9;
        } else if (e.telegraphType === 'summon') {
          cb.onSummonAdds([
            {kind: 'HOLLOW', x: e.x - 4.2, z: e.z + 3.0},
            {kind: 'LAMENT', x: e.x + 4.2, z: e.z + 3.0},
          ]);
          e.recoveryTimer = 1.2;
        }
        e.telegraphType = 'none';
      }
    } else if (e.recoveryTimer > 0) {
      // Explicit Post-Attack Recovery Window (vulnerable & catches breath)
      e.moving = false;
    } else {
      const desiredRotY = Math.atan2(dx, dz) + Math.PI;
      if (e.kind === 'SENTINEL') {
        const turnDelta =
          THREE.MathUtils.euclideanModulo(
            desiredRotY - e.rotY + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        e.rotY += THREE.MathUtils.clamp(turnDelta, -2.2 * dt, 2.2 * dt);
      } else {
        e.rotY = desiredRotY;
      }

      e.attackCd = Math.max(0, e.attackCd - dt);

      if (e.isTraining && e.kind === 'SENTINEL') {
        e.moving = false;
      } else if (e.retreatTimer > 0 || (playerSanctuaryActive && e.kind === 'HOLLOW' && dist < 4.5)) {
        // Reacts to Kael's Sanctuary / post-strike retreat
        e.x -= (dx / dist) * e.speed * 0.85 * buffSpeedMult * dt;
        e.z -= (dz / dist) * e.speed * 0.85 * buffSpeedMult * dt;
        e.moving = true;
      } else if (e.kind === 'WRAITH' || e.kind === 'DREAM_WEAVER') {
        if (dist > 10.5) {
          e.x += (dx / dist) * e.speed * buffSpeedMult * dt;
          e.z += (dz / dist) * e.speed * buffSpeedMult * dt;
          e.moving = true;
        } else if (dist < 6.0) {
          e.x -= (dx / dist) * e.speed * 0.85 * buffSpeedMult * dt;
          e.z -= (dz / dist) * e.speed * 0.85 * buffSpeedMult * dt;
          e.moving = true;
        } else {
          // Lateral kiting strafe
          const sx = (-dz / dist) * e.flankSign;
          const sz = (dx / dist) * e.flankSign;
          e.x += sx * e.speed * 0.55 * dt;
          e.z += sz * e.speed * 0.55 * dt;
          e.moving = true;
        }
      } else if (e.kind === 'LAMENT' || e.kind === 'BLOOM') {
        // Support / Flower Echo keeps mid-range distance
        if (dist < 6.5) {
          e.x -= (dx / dist) * e.speed * 0.9 * dt;
          e.z -= (dz / dist) * e.speed * 0.9 * dt;
          e.moving = true;
        } else if (dist > 11.0) {
          e.x += (dx / dist) * e.speed * 0.7 * dt;
          e.z += (dz / dist) * e.speed * 0.7 * dt;
          e.moving = true;
        } else {
          e.moving = false;
        }
      } else if (
        (e.kind === 'SHARDHOUND' ||
          e.kind === 'EMBER_FOX' ||
          e.kind === 'ASTRAL_SERPENT') &&
        dist < 8.5 &&
        dist > 2.8
      ) {
        const strafeX = (-dz / dist) * e.flankSign;
        const strafeZ = (dx / dist) * e.flankSign;
        e.x += ((dx / dist) * 0.52 + strafeX * 0.88) * e.speed * buffSpeedMult * dt;
        e.z += ((dz / dist) * 0.52 + strafeZ * 0.88) * e.speed * buffSpeedMult * dt;
        e.moving = true;
      } else {
        const hollowRushMult =
          e.kind === 'HOLLOW' && anyAllyTelegraphing ? 1.38 : 1.0;
        const pref = e.kind === 'MOURNING_KING' ? 3.4 : 1.7;
        if (dist > pref) {
          e.x += (dx / dist) * e.speed * buffSpeedMult * hollowRushMult * dt;
          e.z += (dz / dist) * e.speed * buffSpeedMult * hollowRushMult * dt;
          e.moving = true;
        } else {
          e.moving = false;
        }
      }

      const attackSlotOpen =
        e.kind === 'MOURNING_KING' ||
        activeAttackerSlots < maxSimultaneousAttackers;

      if (e.attackCd <= 0 && attackSlotOpen) {
        const hadTelegraph = e.telegraphType !== 'none' || e.attackAnim > 0;
        if ((e.kind === 'HOLLOW' || e.kind === 'MIMIC') && distToPlayer < 3.1) {
          e.attackCd = 1.12;
          e.telegraphType = 'ring';
          e.telegraphDuration = 0.5;
          e.telegraphTimer = 0.5;
          e.telegraphRadius = 2.55;
        } else if (
          (e.kind === 'SHARDHOUND' || e.kind === 'RAVAGER') &&
          distToPlayer < 10.2
        ) {
          if (e.kind === 'RAVAGER' && distToPlayer < 4.4 && rng() < 0.55) {
            e.attackCd = 1.85;
            e.telegraphType = 'ring';
            e.telegraphDuration = 0.68;
            e.telegraphTimer = 0.68;
            e.telegraphRadius = 4.4;
          } else {
            e.attackCd = e.isTraining ? 2.6 : 1.95;
            e.telegraphType = 'charge';
            e.telegraphDuration = 0.64;
            e.telegraphTimer = 0.64;
            e.chargeDirX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            e.chargeDirZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            e.rotY = Math.atan2(e.chargeDirX, e.chargeDirZ) + Math.PI;
          }
        } else if (e.kind === 'WRAITH' && distToPlayer < 17.0) {
          const fired =
            cb.onSpawnProjectile(
              e.x,
              1.3,
              e.z,
              playerX - e.x,
              playerZ - e.z,
              e.damage,
            ) !== false;
          if (fired) {
            e.attackCd = e.eliteModifier === 'SWIFT' ? 1.35 : 1.85;
            e.attackAnim = 0.28;
            e.recoveryTimer = 0.5;
          } else {
            e.attackCd = 0.2;
          }
        } else if (e.kind === 'LAMENT') {
          e.attackCd = 3.6;
          e.telegraphType = 'buff';
          e.telegraphDuration = 0.78;
          e.telegraphTimer = 0.78;
          e.telegraphRadius = 3.2;
        } else if (e.kind === 'BLOOM' && distToPlayer < 14.0) {
          if (distToPlayer < 4.0) {
            e.attackCd = 2.4;
            e.telegraphType = 'ring';
            e.telegraphDuration = 0.7;
            e.telegraphTimer = 0.7;
            e.telegraphRadius = 3.2;
          } else {
            const fired =
              cb.onSpawnProjectile(
                e.x,
                1.25,
                e.z,
                playerX - e.x,
                playerZ - e.z,
                e.damage,
              ) !== false;
            if (fired) {
              e.attackCd = 2.9;
              e.attackAnim = 0.28;
              cb.onSpawnHazardZone?.(playerX, playerZ, 2.2);
              e.recoveryTimer = 0.65;
            } else {
              e.attackCd = 0.2;
            }
          }
        } else if (e.kind === 'EMBER_FOX' && distToPlayer < 10.5) {
          if (distToPlayer < 3.6 && rng() < 0.42) {
            e.attackCd = 1.85;
            e.telegraphType = 'ring';
            e.telegraphDuration = 0.6;
            e.telegraphTimer = 0.6;
            e.telegraphRadius = 2.9;
          } else {
            e.attackCd = 2.15;
            e.telegraphType = 'charge';
            e.telegraphDuration = 0.66;
            e.telegraphTimer = 0.66;
            e.chargeDirX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            e.chargeDirZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            e.rotY = Math.atan2(e.chargeDirX, e.chargeDirZ) + Math.PI;
          }
        } else if (e.kind === 'CRYSTAL_SCARAB' && distToPlayer < 9.0) {
          if (distToPlayer < 3.8) {
            e.attackCd = 2.25;
            e.telegraphType = 'ring';
            e.telegraphDuration = 0.78;
            e.telegraphTimer = 0.78;
            e.telegraphRadius = 3.4;
          } else {
            e.attackCd = 2.6;
            e.telegraphType = 'charge';
            e.telegraphDuration = 0.76;
            e.telegraphTimer = 0.76;
            e.chargeDirX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            e.chargeDirZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            e.rotY = Math.atan2(e.chargeDirX, e.chargeDirZ) + Math.PI;
          }
        } else if (e.kind === 'DREAM_WEAVER' && distToPlayer < 16.0) {
          if (injuredAlly && rng() < 0.42) {
            e.attackCd = 4.2;
            e.telegraphType = 'buff';
            e.telegraphDuration = 0.85;
            e.telegraphTimer = 0.85;
            e.telegraphRadius = 3.4;
          } else {
            const fired =
              cb.onSpawnProjectile(
                e.x,
                1.4,
                e.z,
                playerX - e.x,
                playerZ - e.z,
                e.damage,
              ) !== false;
            if (fired) {
              e.attackCd = 2.45;
              e.attackAnim = 0.3;
              cb.onSpawnHazardZone?.(playerX, playerZ, 2.35);
              e.recoveryTimer = 0.6;
            } else {
              e.attackCd = 0.2;
            }
          }
        } else if (e.kind === 'THORN_GUARDIAN' && distToPlayer < 5.6 && !e.isTraining) {
          e.attackCd = 2.65;
          e.telegraphType = 'ring';
          e.telegraphDuration = 0.92;
          e.telegraphTimer = 0.92;
          e.telegraphRadius = 4.6;
        } else if (e.kind === 'ASTRAL_SERPENT' && distToPlayer < 15.0) {
          const pat = e.bossPatternIdx % 3;
          e.bossPatternIdx += 1;
          if (pat === 0) {
            const fired =
              cb.onSpawnProjectile(
                e.x,
                1.45,
                e.z,
                playerX - e.x,
                playerZ - e.z,
                e.damage,
              ) !== false;
            if (fired) {
              e.attackCd = 2.1;
              e.attackAnim = 0.3;
              e.recoveryTimer = 0.55;
            } else {
              e.attackCd = 0.2;
            }
          } else if (pat === 1) {
            e.attackCd = 2.55;
            e.telegraphType = 'charge';
            e.telegraphDuration = 0.72;
            e.telegraphTimer = 0.72;
            e.chargeDirX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            e.chargeDirZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            e.rotY = Math.atan2(e.chargeDirX, e.chargeDirZ) + Math.PI;
          } else {
            e.attackCd = 2.85;
            e.telegraphType = 'cross';
            e.telegraphDuration = 0.92;
            e.telegraphTimer = 0.92;
            e.telegraphRadius = 9.0;
          }
        } else if (e.kind === 'SENTINEL' && distToPlayer < 4.5 && !e.isTraining) {
          e.attackCd = 2.4;
          e.telegraphType = 'ring';
          e.telegraphDuration = 0.85;
          e.telegraphTimer = 0.85;
          e.telegraphRadius = 4.2;
        } else if (e.kind === 'MOURNING_KING') {
          e.attackCd = e.bossPhase === 3 ? 1.45 : e.bossPhase === 2 ? 1.75 : 2.05;
          const pat = e.bossPatternIdx % 5;
          e.bossPatternIdx += 1;
          if (pat === 0) {
            e.telegraphType = 'ring';
            e.telegraphDuration = e.bossPhase === 3 ? 0.72 : 0.9;
            e.telegraphTimer = e.telegraphDuration;
            e.telegraphRadius = e.bossPhase === 3 ? 6.8 : 5.6;
          } else if (pat === 1) {
            e.telegraphType = 'charge';
            e.telegraphDuration = e.bossPhase === 3 ? 0.68 : 0.76;
            e.telegraphTimer = e.telegraphDuration;
            e.chargeDirX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            e.chargeDirZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            e.rotY = Math.atan2(e.chargeDirX, e.chargeDirZ) + Math.PI;
          } else if (pat === 2) {
            const aimX = (playerX - e.x) / Math.max(0.1, distToPlayer);
            const aimZ = (playerZ - e.z) / Math.max(0.1, distToPlayer);
            const angles =
              e.bossPhase >= 2 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.22, 0, 0.22];
            for (let ai = 0; ai < angles.length; ai++) {
              const ang = angles[ai];
              const cs = Math.cos(ang);
              const sn = Math.sin(ang);
              cb.onSpawnProjectile(
                e.x,
                1.55,
                e.z,
                aimX * cs - aimZ * sn,
                aimX * sn + aimZ * cs,
                Math.round(e.damage * 0.72),
              );
            }
            e.attackAnim = 0.32;
            e.recoveryTimer = e.bossPhase === 3 ? 0.95 : 1.15;
          } else if (pat === 3 && e.bossPhase >= 2) {
            e.telegraphType = 'cross';
            e.telegraphDuration = e.bossPhase === 3 ? 0.85 : 0.95;
            e.telegraphTimer = e.telegraphDuration;
            e.telegraphRadius = 11.5;
            if (e.bossPhase === 3) {
              cb.onSpawnHazardZone?.(playerX, playerZ, 2.5);
            }
          } else if (e.bossPhase >= 2 && aliveCount < 4) {
            e.telegraphType = 'summon';
            e.telegraphDuration = 0.85;
            e.telegraphTimer = 0.85;
            e.telegraphRadius = 3.5;
          } else {
            e.telegraphType = 'ring';
            e.telegraphDuration = 0.82;
            e.telegraphTimer = 0.82;
            e.telegraphRadius = 5.6;
          }
        }
        if (
          !hadTelegraph &&
          e.kind !== 'MOURNING_KING' &&
          (e.telegraphType !== 'none' || e.attackAnim > 0)
        ) {
          activeAttackerSlots += 1;
        }
      }
    }

    // Soft inter-creature separation via O(N) spatial hash (3x3 neighboring cells)
    const ecx = cellCoord(e.x);
    const ecz = cellCoord(e.z);
    const minCz = ecz > 0 ? ecz - 1 : 0;
    const maxCz = ecz < AI_GRID_DIM - 1 ? ecz + 1 : AI_GRID_DIM - 1;
    const minCx = ecx > 0 ? ecx - 1 : 0;
    const maxCx = ecx < AI_GRID_DIM - 1 ? ecx + 1 : AI_GRID_DIM - 1;
    for (let cz = minCz; cz <= maxCz; cz++) {
      const row = cz * AI_GRID_DIM;
      for (let cx = minCx; cx <= maxCx; cx++) {
        let j = _aiHead[row + cx];
        while (j !== -1) {
          const other = enemies[j];
          j = _aiNext[j];
          if (other.id === e.id) continue;
          const sx = e.x - other.x;
          const sz = e.z - other.z;
          const minSep = e.radius + other.radius + 0.32;
          const dSq = sx * sx + sz * sz;
          if (dSq > 0.0001 && dSq < minSep * minSep) {
            const d = Math.sqrt(dSq);
            const push = (minSep - d) * 2.4 * dt;
            e.x += (sx / d) * push;
            e.z += (sz / d) * push;
          }
        }
      }
    }
    if (!e.isTraining) {
      resolveCreatureObstaclePush(e, region);
    }

    if (
      mode === 'LAST_HOPE' &&
      e.targetShelter &&
      Math.hypot(e.x - -13, e.z - 14) < 4.8
    ) {
      cb.onShelterHit(dt * (e.kind === 'RAVAGER' ? 16 : 9));
    }

    if (rt) {
      rt.x = e.x;
      rt.y = e.y;
      rt.z = e.z;
      rt.rotY = e.rotY;
      rt.hp = e.hp;
      rt.armor = e.armor;
      rt.hitFlash = e.hitFlash;
      rt.hitDirX = e.hitDirX ?? 0;
      rt.hitDirZ = e.hitDirZ ?? 0;
      rt.armorBreakAnim = e.armorBreakAnim ?? 0;
      rt.stunTimer = e.stunTimer;
      rt.marked = e.marked;
      rt.disguised = false;
      rt.supportBuffed = e.supportBuffLeft > 0;
      rt.recoveryActive = e.recoveryTimer > 0;
      rt.telegraphType = e.telegraphType;
      rt.telegraphProgress =
        e.telegraphDuration > 0
          ? 1 - e.telegraphTimer / e.telegraphDuration
          : 0;
      rt.telegraphRadius = e.telegraphRadius;
      rt.moving = Boolean(e.moving);
      rt.roaming = false;
      rt.spawnProgress = 1;
      rt.attackAnim = e.attackAnim;
      rt.bossPhase = e.bossPhase;
      rt.defeatProgress = 0;
      rt.alive = e.alive;
    }
  }

  // Refresh spatial index once after authoritative movement, separation, and obstacle pushes complete
  ensureEnemySpatialGrid(enemies);
}
