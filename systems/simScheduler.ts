import type {PickupItem} from './vfxPool';

export const SUBSTEP_MAX_DT = 0.045;
export const CATCHUP_CAP_DT = 0.25;
export const TAB_SUSPENSION_THRESHOLD = 0.85;

export interface FrameTimeSlice {
  suspended: boolean;
  visDt: number;
  simDt: number;
  substeps: number;
  stepDt: number;
}

/**
 * Authoritative Frame-Clock Adapter for `<Canvas frameloop="never">`.
 * Converts millisecond rAF intervals into a monotonic seconds-based timestamp
 * compatible with React Three Fiber's seconds-based `advance(timestampSec)` clock.
 * Guarantees:
 * - Never feeds raw milliseconds (e.g. 16.67ms -> 16.67s) into R3F `advance()`.
 * - Never passes `0` on the first frame (which would fall back to wall `clock.getDelta()`).
 * - Never injects paused/loading/hidden-tab wall time into gameplay `delta`.
 */
export class ManualRenderClockAdapter {
  private clockSec = 0;
  private lastClockRef: {elapsedTime: number} | null = null;

  getElapsedSec(): number {
    return this.clockSec;
  }

  /**
   * Advances the R3F clock by converting an active millisecond frame interval
   * into a safe seconds delta synchronized with `r3fClock.elapsedTime`.
   * Automatically rebases when the rendering-clock object identity changes
   * (Canvas remount, renderer replacement) or when `r3fClock.elapsedTime` resets backward
   * (WebGL context restoration), while staying strictly monotonic during ordinary frames.
   */
  computeStepSeconds(
    r3fClock: {elapsedTime: number} | null | undefined,
    intervalMs: number,
    options?: {
      maxDeltaSec?: number;
      allowSuspensionDelta?: boolean;
    },
  ): {timestampSec: number; deltaSec: number} {
    const r3fElapsed =
      r3fClock && Number.isFinite(r3fClock.elapsedTime)
        ? Math.max(0, r3fClock.elapsedTime)
        : 0;
    if (r3fClock) {
      const clockIdentityChanged =
        this.lastClockRef !== null && this.lastClockRef !== r3fClock;
      const clockResetBackwards = r3fElapsed + 0.05 < this.clockSec;
      if (clockIdentityChanged || clockResetBackwards) {
        this.clockSec = r3fElapsed;
      }
      this.lastClockRef = r3fClock;
    }
    const base = Math.max(this.clockSec, r3fElapsed);
    const rawSec =
      Number.isFinite(intervalMs) && intervalMs > 0 ? intervalMs / 1000 : 1 / 60;
    const boundedSec = options?.allowSuspensionDelta
      ? rawSec
      : Math.min(rawSec, options?.maxDeltaSec ?? 0.5);
    const deltaSec = Math.max(0.001, boundedSec);
    const timestampSec = base + deltaSec;
    this.clockSec = timestampSec;
    return {timestampSec, deltaSec};
  }

  /**
   * Executes R3F `advance(timestampSec)` using an active millisecond interval.
   */
  advanceFromIntervalMs(
    advanceFn: (timestampSec: number) => void,
    r3fClock: {elapsedTime: number} | null | undefined,
    intervalMs: number,
    options?: {
      maxDeltaSec?: number;
      allowSuspensionDelta?: boolean;
    },
  ): {timestampSec: number; deltaSec: number} {
    const step = this.computeStepSeconds(r3fClock, intervalMs, options);
    advanceFn(step.timestampSec);
    return step;
  }

  /**
   * Executes a minimal discrete render tick (default 1ms = 0.001s) for prewarm,
   * pause redraws, or WebGL context restoration without advancing gameplay timers.
   */
  advanceDiscreteFrame(
    advanceFn: (timestampSec: number) => void,
    r3fClock: {elapsedTime: number} | null | undefined,
    stepSec = 0.001,
  ): {timestampSec: number; deltaSec: number} {
    const safeStep = Math.max(0.001, Math.min(0.05, stepSec));
    return this.advanceFromIntervalMs(advanceFn, r3fClock, safeStep * 1000, {
      maxDeltaSec: 0.05,
    });
  }

  reset(r3fClock?: {elapsedTime: number} | null): void {
    this.lastClockRef = r3fClock ?? null;
    this.clockSec =
      r3fClock && Number.isFinite(r3fClock.elapsedTime)
        ? Math.max(0, r3fClock.elapsedTime)
        : 0;
  }
}

/**
 * Separates browser suspension, visual interpolation delta, and bounded
 * authoritative simulation stepping so cooldowns/combat/timers stay accurate
 * across 15, 20, 30, 60, and 120 FPS without catch-up spirals of death.
 */
export function computeBoundedFrameTimeSlice(rawDelta: number): FrameTimeSlice {
  if (!Number.isFinite(rawDelta) || rawDelta <= 0) {
    return {suspended: false, visDt: 0, simDt: 0, substeps: 0, stepDt: 0};
  }
  if (rawDelta > TAB_SUSPENSION_THRESHOLD) {
    return {
      suspended: true,
      visDt: 0,
      simDt: 0,
      substeps: 0,
      stepDt: 0,
    };
  }
  const visDt = Math.min(rawDelta, 0.05);
  const simDt = Math.min(rawDelta, CATCHUP_CAP_DT);
  const substeps = Math.max(1, Math.ceil(simDt / SUBSTEP_MAX_DT));
  const stepDt = simDt / substeps;
  return {
    suspended: false,
    visDt,
    simDt,
    substeps,
    stepDt,
  };
}

/**
 * Authoritative heavy-attack charge advancement (uses simDt so charge rate is
 * identical at 15, 20, 30, 60, and 120 FPS).
 */
export function stepHeavyChargeTimer(
  currentChargeTime: number,
  simDt: number,
  maxChargeTime = 0.65,
): {chargeTime: number; reachedMaxNow: boolean} {
  const next = Math.min(maxChargeTime, currentChargeTime + Math.max(0, simDt));
  return {
    chargeTime: next,
    reachedMaxNow: currentChargeTime < maxChargeTime && next >= maxChargeTime,
  };
}

/**
 * Authoritative pickup attraction, collection, and expiration using simDt.
 * Deactivates `pk.active = false` immediately before invoking `onCollect` to prevent duplicates.
 */
export function stepPickupsAuthoritative(
  pickups: PickupItem[],
  playerX: number,
  playerZ: number,
  assistOn: boolean,
  simDt: number,
  onCollect: (
    hpAmt: number,
    shardAmt: number,
    xpAmt: number,
    scoreAmt: number,
    resAmt: number,
  ) => void,
): void {
  const attractRadius = assistOn ? 6.5 : 4.4;
  for (let i = 0; i < pickups.length; i++) {
    const pk = pickups[i];
    if (!pk.active) continue;
    pk.life -= simDt;
    if (pk.life <= 0) {
      pk.active = false;
      continue;
    }
    const pdx = playerX - pk.x;
    const pdz = playerZ - pk.z;
    const d = Math.hypot(pdx, pdz);
    if (d < attractRadius && d > 0.05) {
      const pullStep = Math.min(d, 10.5 * simDt);
      pk.x += (pdx / d) * pullStep;
      pk.z += (pdz / d) * pullStep;
    }
    const postDist = Math.hypot(playerX - pk.x, playerZ - pk.z);
    if (postDist < 1.15) {
      pk.active = false;
      const hpAmt = (pk.kind === 'HP' ? pk.value : 0) + (pk.hpBonus || 0);
      const shardAmt =
        (pk.kind === 'SHARD' ? pk.value : 0) + (pk.shardBonus || 0);
      const xpAmt = (pk.kind === 'XP' ? pk.value : 0) + (pk.xpBonus || 0);
      const scoreAmt = pk.scoreBonus || (pk.kind === 'XP' ? 25 : 0);
      const resAmt = pk.resonanceBonus || (pk.kind === 'XP' ? 6 : 0);
      pk.xpBonus = 0;
      pk.shardBonus = 0;
      pk.hpBonus = 0;
      pk.scoreBonus = 0;
      pk.resonanceBonus = 0;
      onCollect(hpAmt, shardAmt, xpAmt, scoreAmt, resAmt);
    }
  }
}

export interface MechanismTimerItem {
  cooldownLeft: number;
}

export interface HazardVentTimerItem {
  id: string;
  position: [number, number, number];
  radius: number;
  charge: number;
}

/**
 * Authoritative mechanism cooldown and environmental hazard vent progression using simDt.
 */
export function stepMechanismsAndHazardsAuthoritative(
  mechanisms: MechanismTimerItem[],
  hazardVents: HazardVentTimerItem[],
  simDt: number,
  onVentErupt: (vent: HazardVentTimerItem) => void,
): boolean {
  let mechChanged = false;
  for (let i = 0; i < mechanisms.length; i++) {
    const m = mechanisms[i];
    if (m.cooldownLeft > 0) {
      m.cooldownLeft = Math.max(0, m.cooldownLeft - simDt);
      mechChanged = true;
    }
  }
  for (let hIdx = hazardVents.length - 1; hIdx >= 0; hIdx--) {
    const hv = hazardVents[hIdx];
    const isSpore = hv.id.startsWith('spore-');
    hv.charge += simDt * (isSpore ? 0.65 : 0.24);
    if (hv.charge >= 1) {
      if (isSpore) {
        hazardVents.splice(hIdx, 1);
      } else {
        hv.charge = 0;
      }
      onVentErupt(hv);
    }
  }
  return mechChanged;
}
