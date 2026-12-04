import type {Personality, QualityTier, WeaponId} from '../types';
import {gameAudio} from '../utils';
import {
  type ParticleItem,
  type ParticleStyle,
  spawnDirectionalParticlesFromPool,
} from './vfxPool';

export type CombatFeedbackEventKind =
  | 'ORDINARY'
  | 'COMBO_FINISHER'
  | 'DASH_STRIKE'
  | 'CRITICAL'
  | 'BLOCKED'
  | 'ARMOR_BREAK'
  | 'PERFECT_COUNTER'
  | 'HEAVY'
  | 'GUARDIAN_PHASE'
  | 'PERFECT_DODGE'
  | 'ECHO_CHAIN';

export interface CombatFeedbackPayload {
  kind: CombatFeedbackEventKind;
  weapon: WeaponId;
  personality: Personality;
  targetX: number;
  targetY: number;
  targetZ: number;
  dirX: number;
  dirZ: number;
  execId?: number;
  isOvercharged?: boolean;
  bossPhase?: number;
}

export interface CombatFeedbackDispatchDeps {
  particles: ParticleItem[];
  quality: QualityTier;
  reducedFlashing: boolean;
  cameraShakeOn: boolean;
  spawnShockwave: (
    x: number,
    z: number,
    maxRadius: number,
    r: number,
    g: number,
    b: number,
    duration?: number,
  ) => void;
  triggerImpactEmphasis: (durationSec: number, execId?: number) => void;
  triggerDirectionalKick: (dirX: number, dirZ: number, strength: number) => void;
  addCameraShake: (amount: number) => void;
  setImpactFlash: (kind: 'NONE' | 'PERFECT' | 'CONVERGENCE' | 'BREAK', dur: number) => void;
}

/**
 * Centralized, zero-GC Combat Impact Presentation Coordinator.
 * Separates visual/audio/camera emphasis cleanly from authoritative damage math.
 * Enforces per-execution voice & camera cooldowns so multi-target sweeps never stack freezes or shake.
 */
export class CombatFeedbackCoordinator {
  private lastExecCameraKickId = -1;
  private lastExecRingId = -1;

  reset() {
    this.lastExecCameraKickId = -1;
    this.lastExecRingId = -1;
  }

  dispatch(payload: CombatFeedbackPayload, deps: CombatFeedbackDispatchDeps): void {
    const {
      kind,
      weapon,
      personality,
      targetX,
      targetY,
      targetZ,
      dirX,
      dirZ,
      execId,
      isOvercharged,
    } = payload;
    const isLow = deps.quality === 'LOW';
    const isSorrow = personality === 'SORROW';
    const isConv = personality === 'CONVERGENCE';
    const style: ParticleStyle = isSorrow ? 'MOTE' : 'SPARK';

    // Palette separation: sharp crimson/amber for Rage, flowing cyan for Sorrow, crimson+cyan+gold for Convergence
    const r = isConv ? 0.96 : isSorrow ? 0.45 : 0.98;
    const g = isConv ? 0.82 : isSorrow ? 0.86 : 0.38;
    const b = isConv ? 0.46 : isSorrow ? 0.98 : 0.3;

    const len = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / len;
    const nz = dirZ / len;
    const pScale = isLow ? 0.45 : 1.0;

    if (kind === 'BLOCKED') {
      gameAudio.playShieldBlock();
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        -nx,
        -nz,
        1.5,
        Math.max(2, Math.round(7 * pScale)),
        0.78,
        0.88,
        0.98,
        5.2,
        0.13,
        0.26,
        'SHARD',
      );
      deps.spawnShockwave(targetX, targetZ, 2.0, 0.78, 0.88, 0.98, 0.22);
      return;
    }

    if (kind === 'ARMOR_BREAK') {
      gameAudio.playArmorBreak();
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        Math.PI * 1.4,
        Math.max(5, Math.round(14 * pScale)),
        0.96,
        0.82,
        0.44,
        6.8,
        0.21,
        0.58,
        'SHARD',
      );
      if (!isLow) {
        spawnDirectionalParticlesFromPool(
          deps.particles,
          targetX,
          targetY - 0.15,
          targetZ,
          -nx,
          -nz,
          Math.PI,
          6,
          0.42,
          0.48,
          0.58,
          5.2,
          0.16,
          0.48,
          'SHARD',
        );
      }
      deps.triggerImpactEmphasis(deps.reducedFlashing ? 0.032 : 0.048);
      deps.setImpactFlash('BREAK', 0.15);
      deps.triggerDirectionalKick(nx, nz, 0.3);
      deps.addCameraShake(0.26);
      return;
    }

    if (kind === 'PERFECT_COUNTER') {
      gameAudio.playWeaponContact(weapon, {
        counter: true,
        crit: true,
        isSorrow,
        isConvergence: isConv,
      });
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        1.25,
        Math.max(4, Math.round(11 * pScale)),
        0.98,
        0.84,
        0.48,
        6.4,
        0.17,
        0.4,
        isSorrow ? 'MOTE' : 'SPARK',
      );
      if (execId === undefined || execId !== this.lastExecRingId) {
        if (execId !== undefined) this.lastExecRingId = execId;
        deps.spawnShockwave(targetX, targetZ, 3.8, 0.98, 0.84, 0.48, 0.34);
      }
      deps.triggerImpactEmphasis(deps.reducedFlashing ? 0.025 : 0.038, execId);
      if (execId === undefined || execId !== this.lastExecCameraKickId) {
        if (execId !== undefined) this.lastExecCameraKickId = execId;
        deps.triggerDirectionalKick(nx, nz, 0.24);
        deps.addCameraShake(0.18);
      }
      return;
    }

    if (kind === 'HEAVY') {
      gameAudio.playWeaponContact(weapon, {
        heavy: true,
        crit: Boolean(isOvercharged),
        isSorrow,
        isConvergence: isConv,
      });
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        1.4,
        Math.max(4, Math.round((isOvercharged ? 12 : 8) * pScale)),
        r,
        g,
        b,
        isOvercharged ? 6.2 : 5.0,
        isOvercharged ? 0.17 : 0.14,
        isSorrow ? 0.44 : 0.34,
        style,
      );
      if (isConv && !isLow) {
        // Coordinated crimson + cyan accent for Convergence hits
        spawnDirectionalParticlesFromPool(
          deps.particles,
          targetX,
          targetY,
          targetZ,
          nx,
          nz,
          1.2,
          4,
          0.95,
          0.32,
          0.32,
          5.6,
          0.14,
          0.3,
          'SPARK',
        );
        spawnDirectionalParticlesFromPool(
          deps.particles,
          targetX,
          targetY,
          targetZ,
          nx,
          nz,
          1.2,
          4,
          0.45,
          0.86,
          0.98,
          3.4,
          0.13,
          0.42,
          'MOTE',
        );
      }
      if (isOvercharged) {
        deps.triggerImpactEmphasis(0.032, execId);
        if (execId === undefined || execId !== this.lastExecCameraKickId) {
          if (execId !== undefined) this.lastExecCameraKickId = execId;
          deps.triggerDirectionalKick(nx, nz, 0.26);
          deps.addCameraShake(0.2);
        }
      }
      return;
    }

    if (kind === 'COMBO_FINISHER') {
      gameAudio.playWeaponContact(weapon, {
        finisher: true,
        isSorrow,
        isConvergence: isConv,
      });
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        1.25,
        Math.max(4, Math.round(10 * pScale)),
        r,
        g,
        b,
        5.6,
        0.16,
        isSorrow ? 0.44 : 0.32,
        style,
      );
      if (isConv && !isLow) {
        spawnDirectionalParticlesFromPool(
          deps.particles,
          targetX,
          targetY,
          targetZ,
          nx,
          nz,
          1.2,
          3,
          0.45,
          0.86,
          0.98,
          3.2,
          0.12,
          0.38,
          'MOTE',
        );
      }
      const isHammerFin = weapon === 'GRAVITY_HAMMER';
      deps.triggerImpactEmphasis(isHammerFin ? 0.03 : 0.022, execId);
      if (execId === undefined || execId !== this.lastExecCameraKickId) {
        if (execId !== undefined) this.lastExecCameraKickId = execId;
        deps.triggerDirectionalKick(nx, nz, isHammerFin ? 0.3 : 0.18);
        deps.addCameraShake(isHammerFin ? 0.22 : 0.12);
      }
      return;
    }

    if (kind === 'DASH_STRIKE') {
      gameAudio.playWeaponContact(weapon, {
        finisher: true,
        isSorrow,
        isConvergence: isConv,
      });
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        0.85,
        Math.max(4, Math.round(9 * pScale)),
        r,
        g,
        b,
        6.2,
        0.15,
        isSorrow ? 0.42 : 0.28,
        style,
      );
      if (execId === undefined || execId !== this.lastExecCameraKickId) {
        if (execId !== undefined) this.lastExecCameraKickId = execId;
        deps.triggerDirectionalKick(nx, nz, 0.16);
      }
      return;
    }

    if (kind === 'CRITICAL') {
      gameAudio.playWeaponContact(weapon, {
        crit: true,
        isSorrow,
        isConvergence: isConv,
      });
      spawnDirectionalParticlesFromPool(
        deps.particles,
        targetX,
        targetY,
        targetZ,
        nx,
        nz,
        1.1,
        Math.max(3, Math.round(7 * pScale)),
        r,
        g,
        b,
        5.0,
        0.15,
        isSorrow ? 0.42 : 0.28,
        style,
      );
      return;
    }

    // ORDINARY CONTACT: restrained, crisp, zero camera shake, zero global hit-stop!
    gameAudio.playWeaponContact(weapon, {
      isSorrow,
      isConvergence: isConv,
    });
    spawnDirectionalParticlesFromPool(
      deps.particles,
      targetX,
      targetY,
      targetZ,
      nx,
      nz,
      1.05,
      Math.max(2, Math.round(4 * pScale)),
      r,
      g,
      b,
      3.9,
      0.12,
      isSorrow ? 0.38 : 0.24,
      style,
    );
  }
}
