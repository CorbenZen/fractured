import * as THREE from 'three';
import type {AbilityId, Personality, WeaponId} from '../types';
import {
  type CharacterPresentationAnimId,
  enforceManifestationOwnership,
} from './characterPresentation';
import type {FacialExpressionPreset} from './facialExpressions';

export type KaelAnimState =
  | 'PRESENTATION_SIGNATURE'
  | 'MENU_PREVIEW'
  | 'SORROW_PRAYER'
  | 'SIGNATURE'
  | 'DEFEAT'
  | 'VICTORY'
  | 'STAGGER'
  | 'HIT'
  | 'TRANSFORM'
  | 'CONVERGENCE_CAST'
  | 'FRENZY_CAST'
  | 'LAMENT_CAST'
  | 'RUPTURE_CAST'
  | 'SANCTUARY_CAST'
  | 'CORE_DISCHARGE_CAST'
  | 'HEAVY_RELEASE'
  | 'HEAVY_CHARGE'
  | 'ULTIMATE'
  | 'SLAM'
  | 'HEAVY'
  | 'ATTACK_1'
  | 'ATTACK_2'
  | 'ATTACK_3'
  | 'DODGE'
  | 'JUMP'
  | 'LAND'
  | 'INTERACT'
  | 'BRAKE'
  | 'SPRINT'
  | 'RUN'
  | 'WALK'
  | 'EXHAUSTED'
  | 'COMBAT_IDLE'
  | 'IDLE';

export interface AttackTimelineDef {
  id: string;
  anticipation: number;
  strike: number;
  recovery: number;
  total: number;
  hitAt: number;
  comboContinueAt: number;
  cancelAt: number;
  cooldown: number;
  windupEndRatio: number;
  activeEndRatio: number;
  hitRatio: number;
  trailTilt: number;
  trailReach: number;
}

export type AbilityVfxStyle =
  | 'PISTON_WAVE'
  | 'CRESCENT'
  | 'X_CROSS'
  | 'REAP_ARC'
  | 'SPIRIT_ARROW'
  | 'GRAVITY_SLAM'
  | 'RUPTURE_SLAM'
  | 'SANCTUARY_BLOOM'
  | 'FRENZY_SURGE'
  | 'LAMENT_WAVE'
  | 'CONVERGENCE_HARMONY'
  | 'CORE_PULSE';

export type AbilityCameraFeedback =
  | 'NONE'
  | 'RUPTURE_DOWN'
  | 'SANCTUARY_SUBTLE'
  | 'FRENZY_SURGE'
  | 'LAMENT_GENTLE'
  | 'CONVERGENCE_PRESENT';

export interface AbilityTimelineDef {
  abilityId: AbilityId;
  weapon: WeaponId;
  personality: Personality;
  chargeMult: number;
  anticipation: number;
  releaseAt: number;
  active: number;
  recovery: number;
  total: number;
  windupEndRatio: number;
  activeEndRatio: number;
  releaseRatio: number;
  moveSpeedMult: number;
  canDodgeCancelAfter: number;
  vfxStyle: AbilityVfxStyle;
  trailTilt: number;
  trailReach: number;
  expressionAnt: FacialExpressionPreset;
  expressionRelease: FacialExpressionPreset;
  cameraFeedback: AbilityCameraFeedback;
}

/**
 * Authoritative Special Ability Timelines (Preserved & Synchronized with Gameplay Events).
 */
export function getAbilityTimeline(
  abilityId: AbilityId,
  personality: Personality,
  weapon: WeaponId,
  chargeMult = 1.0,
): AbilityTimelineDef {
  if (abilityId === 'HEAVY') {
    const timing =
      weapon === 'GRAVITY_HAMMER'
        ? {ant: 0.17, act: 0.12, rec: 0.24}
        : weapon === 'SPIRIT_BOW'
          ? {ant: 0.11, act: 0.08, rec: 0.16}
          : weapon === 'TWIN_BLADES'
            ? {ant: 0.08, act: 0.09, rec: 0.14}
            : weapon === 'KATANA'
              ? {ant: 0.09, act: 0.09, rec: 0.16}
              : weapon === 'SCYTHE'
                ? {ant: 0.13, act: 0.11, rec: 0.2}
                : {ant: 0.1, act: 0.09, rec: 0.16};
    const total = timing.ant + timing.act + timing.rec;
    const vfxStyle: AbilityVfxStyle =
      weapon === 'GRAVITY_HAMMER'
        ? 'GRAVITY_SLAM'
        : weapon === 'SPIRIT_BOW'
          ? 'SPIRIT_ARROW'
          : weapon === 'KATANA'
            ? 'CRESCENT'
            : weapon === 'TWIN_BLADES'
              ? 'X_CROSS'
              : weapon === 'SCYTHE'
                ? 'REAP_ARC'
                : 'PISTON_WAVE';
    return {
      abilityId,
      weapon,
      personality,
      chargeMult,
      anticipation: timing.ant,
      releaseAt: timing.ant,
      active: timing.act,
      recovery: timing.rec,
      total,
      windupEndRatio: timing.ant / total,
      activeEndRatio: (timing.ant + timing.act) / total,
      releaseRatio: timing.ant / total,
      moveSpeedMult:
        weapon === 'GRAVITY_HAMMER'
          ? 0.28
          : weapon === 'SPIRIT_BOW'
            ? 0.46
            : 0.38,
      canDodgeCancelAfter: 0,
      vfxStyle,
      trailTilt:
        weapon === 'GRAVITY_HAMMER'
          ? 1.48
          : weapon === 'KATANA'
            ? personality === 'SORROW'
              ? -0.34
              : 0.44
            : weapon === 'SCYTHE'
              ? 0.04
              : 0.12,
      trailReach:
        weapon === 'GRAVITY_HAMMER'
          ? 2.18
          : weapon === 'SCYTHE'
            ? 2.48
            : weapon === 'KATANA'
              ? 2.02
              : weapon === 'TWIN_BLADES'
                ? 1.68
                : weapon === 'SPIRIT_BOW'
                  ? 1.15
                  : 1.75,
      expressionAnt: 'DETERMINATION',
      expressionRelease: personality === 'SORROW' ? 'DETERMINATION' : 'ANGER',
      cameraFeedback: 'NONE',
    };
  }

  if (abilityId === 'RUPTURE') {
    const ant = 0.13;
    const act = 0.1;
    const rec = 0.15;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: ant,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: ant / total,
      moveSpeedMult: 0.22,
      canDodgeCancelAfter: 0,
      vfxStyle: 'RUPTURE_SLAM',
      trailTilt: 0,
      trailReach: 1.8,
      expressionAnt: 'DETERMINATION',
      expressionRelease: 'ANGER',
      cameraFeedback: 'RUPTURE_DOWN',
    };
  }

  if (abilityId === 'SANCTUARY') {
    const ant = 0.06;
    const act = 0.12;
    const rec = 0.12;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: 0,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: 0,
      moveSpeedMult: 0.65,
      canDodgeCancelAfter: 0,
      vfxStyle: 'SANCTUARY_BLOOM',
      trailTilt: 0,
      trailReach: 1.4,
      expressionAnt: 'CALM',
      expressionRelease: 'RELIEF',
      cameraFeedback: 'SANCTUARY_SUBTLE',
    };
  }

  if (abilityId === 'CONVERGENCE_SPECIAL') {
    const ant = 0.11;
    const act = 0.12;
    const rec = 0.16;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: ant,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: ant / total,
      moveSpeedMult: 0.35,
      canDodgeCancelAfter: 0,
      vfxStyle: 'RUPTURE_SLAM',
      trailTilt: 0,
      trailReach: 1.9,
      expressionAnt: 'DETERMINATION',
      expressionRelease: 'RELIEF',
      cameraFeedback: 'RUPTURE_DOWN',
    };
  }

  if (abilityId === 'CORE_DISCHARGE') {
    const ant = 0.09;
    const act = 0.12;
    const rec = 0.14;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: ant,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: ant / total,
      moveSpeedMult: 0.45,
      canDodgeCancelAfter: 0,
      vfxStyle: 'CORE_PULSE',
      trailTilt: 0,
      trailReach: 1.8,
      expressionAnt: 'DETERMINATION',
      expressionRelease: 'DETERMINATION',
      cameraFeedback: 'SANCTUARY_SUBTLE',
    };
  }

  if (abilityId === 'FRENZY') {
    const ant = 0.17;
    const act = 0.14;
    const rec = 0.15;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: ant,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: ant / total,
      moveSpeedMult: 0.35,
      canDodgeCancelAfter: 0,
      vfxStyle: 'FRENZY_SURGE',
      trailTilt: 0,
      trailReach: 1.85,
      expressionAnt: 'DETERMINATION',
      expressionRelease: 'ANGER',
      cameraFeedback: 'FRENZY_SURGE',
    };
  }

  if (abilityId === 'LAMENT') {
    const ant = 0.17;
    const act = 0.16;
    const rec = 0.17;
    const total = ant + act + rec;
    return {
      abilityId,
      weapon,
      personality,
      chargeMult: 1,
      anticipation: ant,
      releaseAt: ant,
      active: act,
      recovery: rec,
      total,
      windupEndRatio: ant / total,
      activeEndRatio: (ant + act) / total,
      releaseRatio: ant / total,
      moveSpeedMult: 0.4,
      canDodgeCancelAfter: 0,
      vfxStyle: 'LAMENT_WAVE',
      trailTilt: 0,
      trailReach: 1.7,
      expressionAnt: 'SADNESS',
      expressionRelease: 'DETERMINATION',
      cameraFeedback: 'LAMENT_GENTLE',
    };
  }

  const isConvUlt = abilityId === 'CONVERGENCE_ULTIMATE';
  const ant = isConvUlt ? 0.17 : 0.2;
  const act = isConvUlt ? 0.16 : 0.17;
  const rec = isConvUlt ? 0.17 : 0.18;
  const total = ant + act + rec;
  return {
    abilityId,
    weapon,
    personality,
    chargeMult: 1,
    anticipation: ant,
    releaseAt: ant,
    active: act,
    recovery: rec,
    total,
    windupEndRatio: ant / total,
    activeEndRatio: (ant + act) / total,
    releaseRatio: ant / total,
    moveSpeedMult: 0.35,
    canDodgeCancelAfter: 0,
    vfxStyle: 'CONVERGENCE_HARMONY',
    trailTilt: 0,
    trailReach: 1.9,
    expressionAnt: 'CALM',
    expressionRelease: 'RELIEF',
    cameraFeedback: 'CONVERGENCE_PRESENT',
  };
}

/**
 * Authoritative 3-Hit Weapon Combo Timelines.
 * Guarantees visible contact/release aligns cleanly with `hitAt` and Scythe's visual reach matches its 5.5m sweep.
 */
export function getAttackTimeline(
  personality: Personality,
  weapon: WeaponId,
  combo: number,
  frenzyActive: boolean,
): AttackTimelineDef {
  const spdMult = frenzyActive && personality !== 'SORROW' ? 0.78 : 1.0;
  const wSpd =
    weapon === 'TWIN_BLADES'
      ? 0.84
      : weapon === 'GRAVITY_HAMMER'
        ? 1.38
        : weapon === 'SCYTHE'
          ? 1.22
          : weapon === 'KATANA'
            ? 0.94
            : weapon === 'SPIRIT_BOW'
              ? personality === 'SORROW'
                ? 1.08
                : 0.92
              : 1.0;
  const m = spdMult * wSpd;

  if (weapon === 'SPIRIT_BOW') {
    const isSorrow = personality === 'SORROW';
    const base =
      combo === 2
        ? {
            ant: isSorrow ? 0.165 : 0.135,
            stk: 0.065,
            rec: isSorrow ? 0.17 : 0.15,
            hit: isSorrow ? 0.17 : 0.14,
            cd: isSorrow ? 0.36 : 0.31,
            tilt: 0,
          }
        : combo === 1
          ? {
              ant: isSorrow ? 0.135 : 0.105,
              stk: 0.055,
              rec: 0.12,
              hit: isSorrow ? 0.14 : 0.11,
              cd: isSorrow ? 0.31 : 0.25,
              tilt: 0,
            }
          : {
              ant: isSorrow ? 0.13 : 0.1,
              stk: 0.055,
              rec: 0.115,
              hit: isSorrow ? 0.135 : 0.105,
              cd: isSorrow ? 0.29 : 0.24,
              tilt: 0,
            };
    const ant = base.ant * m;
    const stk = base.stk * m;
    const rec = base.rec * m;
    const total = ant + stk + rec;
    const comboContinueAt = ant + stk + rec * 0.25;
    return {
      id: `BOW_${personality}_${combo + 1}`,
      anticipation: ant,
      strike: stk,
      recovery: rec,
      total,
      hitAt: base.hit * m,
      comboContinueAt,
      cancelAt: 0,
      cooldown: Math.max(base.cd * m, comboContinueAt),
      windupEndRatio: ant / total,
      activeEndRatio: (ant + stk) / total,
      hitRatio: (base.hit * m) / total,
      trailTilt: 0,
      trailReach: 1.0,
    };
  }

  if (personality === 'SORROW') {
    const base =
      weapon === 'KATANA'
        ? combo === 2
          ? {ant: 0.11, stk: 0.11, rec: 0.165, hit: 0.115, cd: 0.35, tilt: 0.08}
          : combo === 1
            ? {ant: 0.084, stk: 0.095, rec: 0.14, hit: 0.09, cd: 0.29, tilt: 0.42}
            : {ant: 0.072, stk: 0.08, rec: 0.12, hit: 0.075, cd: 0.25, tilt: -0.58}
        : combo === 2
          ? {ant: 0.095, stk: 0.11, rec: 0.16, hit: 0.1, cd: 0.34, tilt: 0.06}
          : combo === 1
            ? {ant: 0.075, stk: 0.095, rec: 0.13, hit: 0.08, cd: 0.28, tilt: 0.38}
            : {ant: 0.065, stk: 0.085, rec: 0.12, hit: 0.07, cd: 0.26, tilt: -0.52};
    const ant = base.ant * m;
    const stk = base.stk * m;
    const rec = base.rec * m;
    const total = ant + stk + rec;
    const comboContinueAt = ant + stk + rec * 0.22;
    return {
      id: `SORROW_${weapon}_${combo + 1}`,
      anticipation: ant,
      strike: stk,
      recovery: rec,
      total,
      hitAt: base.hit * m,
      comboContinueAt,
      cancelAt: 0,
      cooldown: Math.max(base.cd * m, comboContinueAt),
      windupEndRatio: ant / total,
      activeEndRatio: (ant + stk) / total,
      hitRatio: (base.hit * m) / total,
      trailTilt:
        weapon === 'KATANA'
          ? combo === 2
            ? 0.08
            : combo === 1
              ? 0.46
              : -0.68
          : weapon === 'SCYTHE'
            ? combo === 2
              ? 0.04
              : combo === 1
                ? 0.28
                : -0.22
            : base.tilt,
      trailReach:
        weapon === 'SCYTHE'
          ? 2.15
          : weapon === 'GRAVITY_HAMMER'
            ? 1.9
            : weapon === 'KATANA'
              ? 1.65
              : weapon === 'TWIN_BLADES'
                ? 1.32
                : 1.36,
    };
  }

  const base =
    weapon === 'KATANA'
      ? combo === 2
        ? {ant: 0.11, stk: 0.11, rec: 0.165, hit: 0.115, cd: 0.35, tilt: 0.56}
        : combo === 1
          ? {ant: 0.084, stk: 0.095, rec: 0.14, hit: 0.09, cd: 0.29, tilt: -0.44}
          : {ant: 0.072, stk: 0.08, rec: 0.12, hit: 0.075, cd: 0.25, tilt: 0.06}
      : combo === 2
        ? {ant: 0.125, stk: 0.105, rec: 0.175, hit: 0.13, cd: 0.36, tilt: 0.1}
        : combo === 1
          ? {ant: 0.09, stk: 0.095, rec: 0.145, hit: 0.095, cd: 0.3, tilt: 0.44}
          : {ant: 0.072, stk: 0.075, rec: 0.125, hit: 0.075, cd: 0.26, tilt: -0.4};
  const ant = base.ant * m;
  const stk = base.stk * m;
  const rec = base.rec * m;
  const total = ant + stk + rec;
  const comboContinueAt = ant + stk + rec * 0.22;
  return {
    id: `${personality === 'CONVERGENCE' ? 'CONV' : 'RAGE'}_${weapon}_${combo + 1}`,
    anticipation: ant,
    strike: stk,
    recovery: rec,
    total,
    hitAt: base.hit * m,
    comboContinueAt,
    cancelAt: 0,
    cooldown: Math.max(base.cd * m, comboContinueAt),
    windupEndRatio: ant / total,
    activeEndRatio: (ant + stk) / total,
    hitRatio: (base.hit * m) / total,
    trailTilt:
      weapon === 'GRAVITY_HAMMER'
        ? combo === 2
          ? 1.48
          : combo === 1
            ? 0.24
            : -0.22
        : weapon === 'GAUNTLETS'
          ? combo === 2
            ? 1.18
            : combo === 1
              ? 0.16
              : -0.14
          : weapon === 'KATANA'
            ? combo === 2
              ? 0.56
              : combo === 1
                ? -0.06
                : -0.48
            : weapon === 'SCYTHE'
              ? combo === 2
                ? 0.03
                : combo === 1
                  ? 0.3
                  : -0.24
              : base.tilt,
    trailReach:
      weapon === 'SCYTHE'
        ? 2.24
        : weapon === 'GRAVITY_HAMMER'
          ? 1.94
          : weapon === 'KATANA'
            ? 1.66
            : weapon === 'TWIN_BLADES'
              ? 1.35
              : 1.38,
  };
}

/**
 * Full-body articulated Kael pose.
 * Verified Three.js right-handed conventions (Kael faces -Z, +Y Up, +X Right):
 *  - hipsY > 0: pelvis twists right hip forward (-Z); hipsY < 0: right hip coils back (+Z)
 *  - torsoX < 0: lean forward (-Z); torsoX > 0: lean back (+Z)
 *  - torsoY > 0: right shoulder drives forward (-Z); torsoY < 0: right shoulder coils back (+Z)
 *  - headX > 0: look up; headX < 0: chin tucked / look down
 *  - armX > 0: raise arm forward (-Z); armX < 0: swing arm backward (+Z)
 *  - foreX > 0: anatomical elbow bend forward (-Z)
 *  - lArmZ < 0: left arm opens outward (-X); rArmZ > 0: right arm opens outward (+X)
 *  - legX > 0: thigh swings forward (-Z); kneeX < 0: anatomical knee bend backward (+Z)
 *  - footX > 0: ankle dorsiflex (toe up); footX < 0: plantarflex (toe push-off)
 */
export interface KaelPose {
  bodyY: number;
  squashX: number;
  squashY: number;
  squashZ: number;
  hipsY: number;
  hipsZ: number;
  torsoX: number;
  torsoY: number;
  torsoZ: number;
  chestY: number;
  chestZ: number;
  headX: number;
  headY: number;
  headZ: number;
  lArmX: number;
  lArmY: number;
  lArmZ: number;
  lForeX: number;
  lWristX: number;
  lWristY: number;
  lWristZ: number;
  rArmX: number;
  rArmY: number;
  rArmZ: number;
  rForeX: number;
  rWristX: number;
  rWristY: number;
  rWristZ: number;
  lLegX: number;
  lLegZ: number;
  lKneeX: number;
  lFootX: number;
  rLegX: number;
  rLegZ: number;
  rKneeX: number;
  rFootX: number;
  fingerGripL: number;
  fingerGripR: number;
}

export interface KaelAnimInputs {
  dt: number;
  t: number;
  personality: Personality;
  weapon?: WeaponId;
  moving: boolean;
  sprinting: boolean;
  speedRatio: number; // 0..1.4
  actualSpeed?: number; // true horizontal m/s
  stridePhase?: number; // distance-integrated radians for zero foot-sliding
  accelDot: number; // >0 accelerating, <0 braking
  turnRate: number; // signed rad/s for banking into turns
  velY: number;
  airborne: boolean;
  landTimer: number;
  brakeTimer: number;
  inCombat: boolean;
  attackTimer: number;
  attackTotal: number;
  attackPhase?: number;
  attackWindupRatio?: number;
  attackActiveEndRatio?: number;
  attackCombo: number; // 0, 1, 2
  isDashStrike?: boolean;
  activeAbilityId?: AbilityId | null;
  abilityPhase?: number;
  abilityWindupRatio?: number;
  abilityActiveEndRatio?: number;
  abilityPersonality?: Personality;
  heavyCharging?: boolean;
  heavyChargeRatio?: number;
  heavyTimer: number;
  dashTimer: number;
  slamTimer: number;
  ultBurstTimer: number;
  transformTimer: number;
  hitReactTimer: number;
  staggerTimer: number;
  lowHp: boolean;
  interacting: boolean;
  frenzyActive: boolean;
  convergenceActive: boolean;
  signatureActive: boolean;
  signatureTime: number;
  victoryPose: boolean;
  defeatPose: boolean;
  menuPreview: boolean;
  menuElapsed?: number;
  inHq?: boolean;
  peacefulSpotActive?: boolean;
  idleSec?: number;
  prayerElapsed?: number;
  presentationAnimId?: CharacterPresentationAnimId;
  presentationElapsed?: number;
  presentationPhase?: number;
}

// ============================================================================
// PRE-ALLOCATED SCRATCH MATH FOR EXACT 2-BONE ARM & PALM IK (ZERO GC ALLOCS)
// ============================================================================
const _ikS = new THREE.Vector3();
const _ikW = new THREE.Vector3();
const _ikP = new THREE.Vector3();
const _ikD = new THREE.Vector3();
const _ikDir = new THREE.Vector3();
const _ikBend = new THREE.Vector3();
const _ikE = new THREE.Vector3();
const _ikU1 = new THREE.Vector3();
const _ikU2 = new THREE.Vector3();
const _ikX = new THREE.Vector3();
const _ikY = new THREE.Vector3();
const _ikZ = new THREE.Vector3();
const _ikHX = new THREE.Vector3();
const _ikHY = new THREE.Vector3();
const _ikHZ = new THREE.Vector3();
const _ikMArm = new THREE.Matrix4();
const _ikMFore = new THREE.Matrix4();
const _ikMForeWorld = new THREE.Matrix4();
const _ikMDes = new THREE.Matrix4();
const _ikMWrist = new THREE.Matrix4();
const _ikEuler = new THREE.Euler(0, 0, 0, 'XYZ');

/**
 * Analytical 2-bone arm IK + exact palm orientation solver in Kael's torso local space.
 * Shoulder: (side * 0.205, 0.415, 0), L1 = 0.210, L2 = 0.225 (side = -1 left, +1 right).
 * Guarantees palms meet face-to-face with zero interpenetration, fingers pointing cleanly upward,
 * elbows relaxed outward, and anatomically believable wrists!
 */
function solveArmAndPalmIK(
  side: -1 | 1,
  targetX: number,
  targetY: number,
  targetZ: number,
  poleX: number,
  poleY: number,
  poleZ: number,
  blend: number,
  out: KaelPose,
) {
  const L1 = 0.21;
  const L2 = side === -1 ? 0.225 : 0.228;
  _ikS.set(side * 0.205, 0.415, 0);
  _ikW.set(targetX, targetY, targetZ);
  _ikP.set(poleX, poleY, poleZ);

  _ikD.subVectors(_ikW, _ikS);
  const rawDist = Math.max(0.05, _ikD.length());
  const d = THREE.MathUtils.clamp(rawDist, Math.abs(L1 - L2) + 0.015, L1 + L2 - 0.015);
  _ikDir.copy(_ikD).multiplyScalar(1 / rawDist);

  const cosAlpha = THREE.MathUtils.clamp(
    (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d),
    -1,
    1,
  );
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  // Bend plane perpendicular toward relaxed downward/outward elbow pole
  _ikBend.subVectors(_ikP, _ikS);
  _ikBend.addScaledVector(_ikDir, -_ikBend.dot(_ikDir));
  if (_ikBend.lengthSq() < 1e-6) {
    _ikBend.set(side, -1, 0);
  }
  _ikBend.normalize();

  _ikE
    .copy(_ikS)
    .addScaledVector(_ikDir, L1 * cosAlpha)
    .addScaledVector(_ikBend, L1 * sinAlpha);

  _ikU1.subVectors(_ikE, _ikS).normalize();
  _ikU2.subVectors(_ikW, _ikE).normalize();

  // Construct right-handed upper-arm basis [X, Y, Z] where -Y = u1 and -Z points along elbow bend plane
  _ikY.copy(_ikU1).negate();
  _ikZ.copy(_ikU2).addScaledVector(_ikU1, -_ikU2.dot(_ikU1));
  if (_ikZ.lengthSq() < 1e-6) {
    _ikZ.set(0, 0, 1);
  } else {
    _ikZ.normalize().negate();
  }
  _ikX.crossVectors(_ikY, _ikZ).normalize();
  _ikZ.crossVectors(_ikX, _ikY).normalize();

  _ikMArm.makeBasis(_ikX, _ikY, _ikZ);
  const foreX = Math.acos(THREE.MathUtils.clamp(_ikU1.dot(_ikU2), -1, 1));
  _ikMFore.makeRotationX(foreX);
  _ikMForeWorld.multiplyMatrices(_ikMArm, _ikMFore);

  // Desired world-space prayer hand frame in torso space:
  //  - Fingers (-Y) point upward & gently forward (0, +0.955, -0.296) -> +Y = (0, -0.955, +0.296)
  //  - Inner Palm (+Z) faces the opposite hand: left -> (+1, 0, 0), right -> (-1, 0, 0)
  //  - Thumbs (+X on left, -X on right) both rest together pointing toward chest (+Z) & gently up (+Y)!
  _ikHY.set(0, -0.955, 0.296).normalize();
  _ikHZ.set(side === -1 ? 1 : -1, 0, 0);
  _ikHX.crossVectors(_ikHY, _ikHZ).normalize();
  _ikMDes.makeBasis(_ikHX, _ikHY, _ikHZ);

  // M_wrist = transpose(M_foreWorld) * M_des
  _ikMWrist.copy(_ikMForeWorld).transpose().multiply(_ikMDes);

  _ikEuler.setFromRotationMatrix(_ikMArm, 'XYZ');
  const aX = _ikEuler.x;
  const aY = _ikEuler.y;
  const aZ = _ikEuler.z;

  _ikEuler.setFromRotationMatrix(_ikMWrist, 'XYZ');
  const wX = _ikEuler.x;
  const wY = _ikEuler.y;
  const wZ = _ikEuler.z;

  if (side === -1) {
    out.lArmX = THREE.MathUtils.lerp(out.lArmX, aX, blend);
    out.lArmY = THREE.MathUtils.lerp(out.lArmY, aY, blend);
    out.lArmZ = THREE.MathUtils.lerp(out.lArmZ, aZ, blend);
    out.lForeX = THREE.MathUtils.lerp(out.lForeX, foreX, blend);
    out.lWristX = THREE.MathUtils.lerp(out.lWristX, wX, blend);
    out.lWristY = THREE.MathUtils.lerp(out.lWristY, wY, blend);
    out.lWristZ = THREE.MathUtils.lerp(out.lWristZ, wZ, blend);
  } else {
    out.rArmX = THREE.MathUtils.lerp(out.rArmX, aX, blend);
    out.rArmY = THREE.MathUtils.lerp(out.rArmY, aY, blend);
    out.rArmZ = THREE.MathUtils.lerp(out.rArmZ, aZ, blend);
    out.rForeX = THREE.MathUtils.lerp(out.rForeX, foreX, blend);
    out.rWristX = THREE.MathUtils.lerp(out.rWristX, wX, blend);
    out.rWristY = THREE.MathUtils.lerp(out.rWristY, wY, blend);
    out.rWristZ = THREE.MathUtils.lerp(out.rWristZ, wZ, blend);
  }
}

// ============================================================================
// REUSABLE SIGNATURE EMOTIONAL POSES (RAGE / SORROW / CONVERGENCE)
// Exported so both kaelAnimation.ts and cinematics.ts share exact joint alignment!
// ============================================================================

/**
 * RAGE_DOMINANT_IDLE (Permanently replaces RAGE_ARMS_CROSSED!).
 * Both hands remain clearly SEPARATED beside his body — zero inward clasping or hand-holding!
 * Broad confident shoulders, chest forward, chin slightly lowered with direct intimidating eyes,
 * natural weight shift onto the lead leg, one fist clenched.
 */
export function applyRageDominantIdlePose(
  out: KaelPose,
  t: number,
  weapon: WeaponId = 'GAUNTLETS',
) {
  const breath = Math.sin(t * 2.15);
  const subtleWeight = Math.sin(t * 0.9);
  out.bodyY = -0.032 + breath * 0.013;
  out.hipsY = -0.18;
  out.hipsZ = 0.03; // confident natural weight shift onto left hip/leg
  out.torsoX = -0.055 + breath * 0.01;
  out.torsoY = -0.08;
  out.torsoZ = -0.025;
  out.chestY = breath * 0.011;
  out.headX = -0.085; // chin slightly lowered -> dangerous upward eye contact
  out.headY = 0.24 + subtleWeight * 0.03;
  out.headZ = 0.038;
  // Asymmetric dominant leg stance (weight planted on left leg, right leg braced slightly out)
  out.lLegX = 0.14;
  out.lLegZ = -0.11;
  out.lKneeX = -0.2;
  out.rLegX = -0.14;
  out.rLegZ = 0.13;
  out.rKneeX = -0.14;

  // BOTH ARMS CLEARLY SEPARATED BESIDE THE BODY (negative lArmZ = outward left, positive rArmZ = outward right!)
  out.lArmX = 0.06 + breath * 0.018;
  out.lArmY = 0;
  out.lArmZ = -0.22;
  out.lForeX = 0.3;
  out.lWristX = 0;
  out.lWristY = 0;
  out.lWristZ = 0;
  out.fingerGripL = 1.24; // clenched left fist resting naturally at side

  if (weapon === 'KATANA') {
    // Relaxed greatsword-over-the-shoulder idle: broad confident shoulders, Crimson Wrath resting over right shoulder!
    out.rArmX = 0.66 - breath * 0.016;
    out.rArmY = -0.18;
    out.rArmZ = 0.34;
    out.rForeX = 1.46 + breath * 0.02;
    out.rWristX = -0.16;
    out.rWristZ = -0.2;
    out.fingerGripR = 1.28;
  } else if (weapon === 'SCYTHE' || weapon === 'GRAVITY_HAMMER') {
    out.rArmX = 0.14 - breath * 0.018;
    out.rArmY = -0.08;
    out.rArmZ = 0.3;
    out.rForeX = 0.42;
    out.rWristX = -0.22;
    out.fingerGripR = 1.26;
  } else if (weapon === 'SPIRIT_BOW') {
    out.lArmX = 0.36;
    out.lArmZ = -0.24;
    out.lForeX = 0.32;
    out.rArmX = 0.1;
    out.rArmZ = 0.24;
    out.rForeX = 0.3;
    out.fingerGripL = 1.15;
    out.fingerGripR = 1.05;
  } else {
    out.rArmX = 0.16 - breath * 0.02;
    out.rArmY = 0;
    out.rArmZ = 0.24;
    out.rForeX = 0.38;
    out.rWristX = 0;
    out.rWristY = 0;
    out.rWristZ = 0;
    out.fingerGripR = 1.08;
  }
}

/** Rage Signature Pose 2: Head lowered with intimidating upward stare */
export function applyRageIntimidatingStarePose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 2.4);
  out.bodyY = -0.045 + breath * 0.012;
  out.hipsY = -0.2;
  out.torsoX = -0.14;
  out.torsoY = -0.12;
  out.headX = -0.2; // chin lowered -> intimidating upward stare
  out.headY = 0.28;
  out.headZ = 0.05;
  out.lLegX = 0.18;
  out.lLegZ = -0.1;
  out.lKneeX = -0.24;
  out.rLegX = -0.14;
  out.rLegZ = 0.1;
  out.rKneeX = -0.18;
  out.lArmX = -0.06;
  out.lArmZ = -0.2;
  out.lForeX = 0.42;
  out.rArmX = 0.38;
  out.rArmZ = 0.22;
  out.rForeX = 0.72;
  out.fingerGripL = 1.18;
  out.fingerGripR = 1.26;
}

/**
 * Rage Signature Pose 3: Single clenched right fist held firmly out-front-right while left arm stays clearly separated at side.
 * Zero symmetry with Sorrow's two-handed prayer!
 */
export function applyRageFistToChestPose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 2.4);
  out.bodyY = -0.035 + breath * 0.012;
  out.hipsY = -0.18;
  out.torsoX = -0.07;
  out.torsoY = -0.12;
  out.headX = -0.04;
  out.headY = 0.24;
  out.headZ = 0.04;
  out.lLegX = 0.15;
  out.lLegZ = -0.1;
  out.lKneeX = -0.2;
  out.rLegX = -0.13;
  out.rLegZ = 0.11;
  out.rKneeX = -0.14;
  // Left arm stays relaxed & clearly separated down at side (-0.24 outward)
  out.lArmX = -0.04;
  out.lArmZ = -0.24;
  out.lForeX = 0.32;
  // Single right fist raised defiantly to right-front (rArmZ > 0 outward, NEVER inward!)
  out.rArmX = 0.72;
  out.rArmY = 0.08;
  out.rArmZ = 0.22;
  out.rForeX = 1.18;
  out.rWristY = -0.22;
  out.fingerGripL = 1.05;
  out.fingerGripR = 1.35;
}

/** Rage Signature Pose 4: One hand covering part of face while laughing */
export function applyRageHandOverFaceLaughPose(
  out: KaelPose,
  t: number,
  intensity = 1.0,
) {
  const shake = Math.sin(t * 22) * 0.045 * intensity;
  out.bodyY = -0.02 + Math.abs(shake) * 0.25;
  out.hipsY = -0.14;
  out.torsoX = 0.04 + shake * 0.35;
  out.torsoY = -0.1;
  out.chestY = Math.abs(shake) * 0.28;
  out.headX = 0.06 + shake * 0.35;
  out.headY = 0.16;
  out.headZ = 0.11;
  out.lLegX = 0.14;
  out.lLegZ = -0.08;
  out.lKneeX = -0.18;
  out.rLegX = -0.12;
  out.rLegZ = 0.08;
  out.rKneeX = -0.14;
  out.lArmX = -0.1 + shake;
  out.lArmZ = -0.22;
  out.lForeX = 0.45;
  // Right hand lifted smoothly near cheek/brow without clipping into face
  out.rArmX = 1.36 - shake * 0.5;
  out.rArmY = 0.34;
  out.rArmZ = -0.22;
  out.rForeX = 1.38;
  out.rWristX = -0.24;
  out.rWristY = -0.3;
  out.fingerGripL = 1.15;
  out.fingerGripR = 0.62;
}

/** Rage Signature Pose 5: Head tilted backward during a powerful laugh */
export function applyRageHeadBackLaughPose(
  out: KaelPose,
  t: number,
  intensity = 1.0,
) {
  const shake = Math.sin(t * 24) * 0.06 * intensity;
  out.bodyY = -0.01 + Math.abs(shake) * 0.22;
  out.hipsY = -0.12;
  out.torsoX = 0.14 + shake * 0.35;
  out.torsoY = -0.06;
  out.chestY = Math.abs(shake) * 0.32;
  out.headX = 0.24 + shake * 0.42;
  out.headY = 0.08;
  out.headZ = 0.13;
  out.lLegX = 0.16;
  out.lLegZ = -0.1;
  out.lKneeX = -0.2;
  out.rLegX = -0.14;
  out.rLegZ = 0.1;
  out.rKneeX = -0.16;
  out.lArmX = 0.26 + shake;
  out.lArmZ = -0.28;
  out.lForeX = 0.55;
  out.rArmX = 0.68 - shake;
  out.rArmZ = 0.3;
  out.rForeX = 0.72;
  out.fingerGripL = 1.24;
  out.fingerGripR = 1.28;
}

/** Rage Signature Pose 6: Confident shoulder roll */
export function applyRageShoulderRollPose(out: KaelPose, u: number) {
  const roll = Math.sin(u * Math.PI * 2);
  out.bodyY = -0.03;
  out.hipsY = -0.16;
  out.torsoX = -0.06;
  out.torsoY = -0.1 + roll * 0.1;
  out.torsoZ = roll * 0.05;
  out.chestZ = roll * 0.04;
  out.headX = -0.04 + u * 0.08;
  out.headY = 0.22;
  out.headZ = -roll * 0.05;
  out.lArmX = -0.06 - roll * 0.12;
  out.lArmZ = -0.2;
  out.lForeX = 0.36;
  out.rArmX = 0.24 + roll * 0.22;
  out.rArmZ = 0.26 + Math.max(0, roll) * 0.1;
  out.rForeX = 0.56;
  out.fingerGripL = 1.08;
  out.fingerGripR = 1.2;
}

/** Rage Signature Pose 7: Protective stance shielding someone behind him */
export function applyRageProtectiveStancePose(out: KaelPose, u: number) {
  out.bodyY = -0.06;
  out.hipsY = -0.22;
  out.torsoX = -0.16;
  out.torsoY = -0.14;
  out.headX = 0.04;
  out.headY = 0.28;
  out.lLegX = 0.22;
  out.lLegZ = -0.11;
  out.lKneeX = -0.32;
  out.rLegX = -0.18;
  out.rLegZ = 0.11;
  out.rKneeX = -0.24;
  // Left arm extends protectively sideways/back to guard ally; right fist holds firm forward
  out.lArmX = 0.42 * u;
  out.lArmZ = -0.68 * u;
  out.lForeX = 0.24;
  out.rArmX = 0.88;
  out.rArmZ = 0.22;
  out.rForeX = 0.88;
  out.fingerGripL = 0.35;
  out.fingerGripR = 1.32;
}

/**
 * Sorrow Signature Pose: Genuine Palm-to-Palm Contemplative Prayer powered by exact 2-bone IK!
 * - localPhase 0.0..0.5: Smoothly raises open hands from sides & joins palms gently at sternum.
 * - localPhase 0.5..1.0: Holds exact palm-to-palm alignment (x = ±0.027m, y = 0.345m, z = -0.235m)
 *   with straight upward-pointing fingers, thumbs aligned toward chest, relaxed outward elbows,
 *   gently bowed head, and calm breathing.
 */
export function applySorrowPrayerPose(
  out: KaelPose,
  localPhase: number,
  t: number,
) {
  const breath = Math.sin(t * 1.55);
  const joinU = THREE.MathUtils.clamp(localPhase / 0.5, 0, 1);
  const joinEase = joinU * joinU * (3 - 2 * joinU);
  const bowU = THREE.MathUtils.clamp((localPhase - 0.42) / 0.28, 0, 1);
  const bowEase = bowU * bowU * (3 - 2 * bowU);

  // Start from calm relaxed arms-down baseline so joinEase blends smoothly into exact IK
  out.bodyY = breath * 0.008;
  out.hipsY = -0.02;
  out.torsoX = -0.02 - bowEase * 0.03 + breath * 0.008;
  out.torsoY = 0;
  out.chestY = breath * 0.008;
  out.headX = -0.09 - bowEase * 0.14;
  out.headY = 0.02;
  out.headZ = -0.015;
  out.lLegX = 0.05;
  out.lLegZ = -0.05;
  out.lKneeX = -0.07;
  out.rLegX = -0.05;
  out.rLegZ = 0.05;
  out.rKneeX = -0.07;
  out.lArmX = 0.12;
  out.lArmZ = -0.15;
  out.lForeX = 0.26;
  out.rArmX = 0.12;
  out.rArmZ = 0.15;
  out.rForeX = 0.26;

  // Solve exact analytical 2-bone IK + face-to-face palm orientation (zero allocations!)
  const palmY = 0.345 + breath * 0.007;
  const palmZ = -0.235;
  const palmHalfSep = 0.027;
  solveArmAndPalmIK(
    -1,
    -palmHalfSep,
    palmY,
    palmZ,
    -0.55,
    -0.82,
    0.1,
    joinEase,
    out,
  );
  solveArmAndPalmIK(
    1,
    palmHalfSep,
    palmY,
    palmZ,
    0.55,
    -0.82,
    0.1,
    joinEase,
    out,
  );

  // Straight extended open fingers (0.0 = completely straight upward prayer fingers!)
  out.fingerGripL = THREE.MathUtils.lerp(0.14, 0.0, joinEase);
  out.fingerGripR = THREE.MathUtils.lerp(0.14, 0.0, joinEase);
}

/**
 * Resets incompatible upper-body/arm/wrist/finger/head pose channels on an ordinary manifestation switch
 * so Sorrow's joined prayer hands never linger on Rage, and Rage's laughter/raised-hand posture
 * never lingers on Sorrow! Smooth damping still blends cleanly into the incoming stance.
 */
const _switchNeutralScratch: KaelPose = {
  bodyY: 0,
  squashX: 1,
  squashY: 1,
  squashZ: 1,
  hipsY: 0,
  hipsZ: 0,
  torsoX: 0,
  torsoY: 0,
  torsoZ: 0,
  chestY: 0,
  chestZ: 0,
  headX: 0,
  headY: 0,
  headZ: 0,
  lArmX: 0.08,
  lArmY: 0,
  lArmZ: -0.14,
  lForeX: 0.22,
  lWristX: 0,
  lWristY: 0,
  lWristZ: 0,
  rArmX: 0.08,
  rArmY: 0,
  rArmZ: 0.14,
  rForeX: 0.22,
  rWristX: 0,
  rWristY: 0,
  rWristZ: 0,
  lLegX: 0,
  lLegZ: 0,
  lKneeX: -0.05,
  lFootX: 0,
  rLegX: 0,
  rLegZ: 0,
  rKneeX: -0.05,
  rFootX: 0,
  fingerGripL: 0.7,
  fingerGripR: 0.7,
};

export function resetPoseToNeutral(out: KaelPose): KaelPose {
  out.bodyY = 0;
  out.squashX = 1;
  out.squashY = 1;
  out.squashZ = 1;
  out.hipsY = 0;
  out.hipsZ = 0;
  out.torsoX = 0;
  out.torsoY = 0;
  out.torsoZ = 0;
  out.chestY = 0;
  out.chestZ = 0;
  out.headX = 0;
  out.headY = 0;
  out.headZ = 0;
  out.lArmX = 0.08;
  out.lArmY = 0;
  out.lArmZ = -0.14;
  out.lForeX = 0.22;
  out.lWristX = 0;
  out.lWristY = 0;
  out.lWristZ = 0;
  out.rArmX = 0.08;
  out.rArmY = 0;
  out.rArmZ = 0.14;
  out.rForeX = 0.22;
  out.rWristX = 0;
  out.rWristY = 0;
  out.rWristZ = 0;
  out.lLegX = 0;
  out.lLegZ = 0;
  out.lKneeX = -0.05;
  out.lFootX = 0;
  out.rLegX = 0;
  out.rLegZ = 0;
  out.rKneeX = -0.05;
  out.rFootX = 0;
  out.fingerGripL = 0.7;
  out.fingerGripR = 0.7;
  return out;
}

export function resetIncompatiblePoseOnSwitch(
  cur: KaelPose,
  incoming: Personality,
) {
  const base = resetPoseToNeutral(_switchNeutralScratch);
  if (incoming === 'RAGE') {
    applyRageDominantIdlePose(base, 0, 'GAUNTLETS');
  } else if (incoming === 'SORROW') {
    applySorrowTearfulReflectionPose(base, 0.25, 0);
  } else {
    applyConvergenceBalancedPose(base, 0);
  }
  // Snap arm, forearm, wrist, finger, and head tilt channels partway toward incoming neutral
  // so no outgoing gesture silhouette survives across the switch while avoiding harsh pops!
  const k = 0.72;
  cur.headX = THREE.MathUtils.lerp(cur.headX, base.headX, k);
  cur.headY = THREE.MathUtils.lerp(cur.headY, base.headY, k);
  cur.headZ = THREE.MathUtils.lerp(cur.headZ, base.headZ, k);
  cur.torsoX = THREE.MathUtils.lerp(cur.torsoX, base.torsoX, k);
  cur.lArmX = THREE.MathUtils.lerp(cur.lArmX, base.lArmX, k);
  cur.lArmY = THREE.MathUtils.lerp(cur.lArmY, base.lArmY, k);
  cur.lArmZ = THREE.MathUtils.lerp(cur.lArmZ, base.lArmZ, k);
  cur.lForeX = THREE.MathUtils.lerp(cur.lForeX, base.lForeX, k);
  cur.lWristX = THREE.MathUtils.lerp(cur.lWristX, base.lWristX, k);
  cur.lWristY = THREE.MathUtils.lerp(cur.lWristY, base.lWristY, k);
  cur.lWristZ = THREE.MathUtils.lerp(cur.lWristZ, base.lWristZ, k);
  cur.rArmX = THREE.MathUtils.lerp(cur.rArmX, base.rArmX, k);
  cur.rArmY = THREE.MathUtils.lerp(cur.rArmY, base.rArmY, k);
  cur.rArmZ = THREE.MathUtils.lerp(cur.rArmZ, base.rArmZ, k);
  cur.rForeX = THREE.MathUtils.lerp(cur.rForeX, base.rForeX, k);
  cur.rWristX = THREE.MathUtils.lerp(cur.rWristX, base.rWristX, k);
  cur.rWristY = THREE.MathUtils.lerp(cur.rWristY, base.rWristY, k);
  cur.rWristZ = THREE.MathUtils.lerp(cur.rWristZ, base.rWristZ, k);
  cur.fingerGripL = base.fingerGripL;
  cur.fingerGripR = base.fingerGripR;
}

/** Sorrow Signature Pose: Quiet tearful reflection (entry to prayer / quiet sorrow) */
export function applySorrowTearfulReflectionPose(
  out: KaelPose,
  u: number,
  t: number,
) {
  const breath = Math.sin(t * 1.6);
  out.bodyY = breath * 0.008;
  out.hipsY = -0.06;
  out.torsoX = -0.03 * u + breath * 0.008;
  out.torsoY = -0.04;
  out.headX = -0.1 * u;
  out.headY = 0.06;
  out.headZ = -0.025 * u;
  out.lLegX = 0.06;
  out.lLegZ = -0.05;
  out.lKneeX = -0.08;
  out.rLegX = -0.06;
  out.rLegZ = 0.05;
  out.rKneeX = -0.08;
  out.lArmX = 0.16;
  out.lArmZ = -0.14;
  out.lForeX = 0.34;
  out.rArmX = 0.18;
  out.rArmZ = 0.14;
  out.rForeX = 0.36;
  out.fingerGripL = 0.14;
  out.fingerGripR = 0.14;
}

/** Convergence Dedicated Awakening & Dual-Harmony Poses (neither Rage laugh nor Sorrow prayer!) */
export function applyConvergenceAwakeningPose(
  out: KaelPose,
  u: number,
  t: number,
) {
  const breath = Math.sin(t * 1.9);
  const s = u * u * (3 - 2 * u);
  out.bodyY = breath * 0.01;
  out.hipsY = -0.08;
  out.torsoX = -0.03;
  out.headX = THREE.MathUtils.lerp(-0.1, 0.02, s);
  out.headY = 0.1;
  out.lLegX = 0.1;
  out.lLegZ = -0.07;
  out.lKneeX = -0.12;
  out.rLegX = -0.1;
  out.rLegZ = 0.07;
  out.rKneeX = -0.12;
  out.lArmX = THREE.MathUtils.lerp(0.28, 0.66, s);
  out.lArmZ = THREE.MathUtils.lerp(-0.18, -0.34, s);
  out.lForeX = 0.62;
  out.lWristX = 0.38;
  out.rArmX = THREE.MathUtils.lerp(0.28, 0.66, s);
  out.rArmZ = THREE.MathUtils.lerp(0.18, 0.34, s);
  out.rForeX = 0.62;
  out.rWristX = 0.22;
  out.fingerGripL = 0.16; // left open palm (Sorrow grace)
  out.fingerGripR = 0.95; // right steady guard (Rage resolve)
}

export function applyConvergenceDualHarmonyPose(
  out: KaelPose,
  u: number,
  t: number,
) {
  const breath = Math.sin(t * 1.95);
  const swell = Math.sin(u * Math.PI);
  out.bodyY = 0.02 * swell + breath * 0.01;
  out.hipsY = -0.1;
  out.torsoX = -0.02 + 0.04 * swell;
  out.headX = 0.03;
  out.headY = 0.14;
  out.lLegX = 0.12;
  out.lLegZ = -0.08;
  out.lKneeX = -0.14;
  out.rLegX = -0.1;
  out.rLegZ = 0.08;
  out.rKneeX = -0.12;
  out.lArmX = 0.72 + 0.24 * swell;
  out.lArmZ = -0.26 - 0.32 * swell;
  out.lForeX = 0.56 - 0.22 * swell;
  out.lWristX = 0.42;
  out.rArmX = 0.56 + 0.24 * swell;
  out.rArmZ = 0.26 + 0.32 * swell;
  out.rForeX = 0.68 - 0.2 * swell;
  out.fingerGripL = 0.16;
  out.fingerGripR = 1.05;
}

/** Sorrow Signature Pose 2: One open hand placed sincerely over his heart */
export function applySorrowHandOverHeartPose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 1.8);
  out.bodyY = breath * 0.01;
  out.hipsY = -0.1;
  out.torsoX = -0.03;
  out.torsoY = -0.06;
  out.headX = -0.04 + breath * 0.012;
  out.headY = 0.14;
  out.headZ = -0.03;
  out.lLegX = 0.08;
  out.lLegZ = -0.06;
  out.lKneeX = -0.1;
  out.rLegX = -0.08;
  out.rLegZ = 0.06;
  out.rKneeX = -0.08;
  out.lArmX = 0.72;
  out.lArmY = -0.34;
  out.lArmZ = 0.36;
  out.lForeX = 1.44;
  out.lWristY = -0.25;
  out.rArmX = 0.24;
  out.rArmZ = 0.16;
  out.rForeX = 0.38;
  out.fingerGripL = 0.16;
  out.fingerGripR = 0.2;
}

/** Sorrow Signature Pose 3: Open palms expressing gentle compassion */
export function applySorrowOpenPalmsPose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 1.75);
  out.bodyY = breath * 0.01;
  out.torsoX = -0.04;
  out.headX = -0.02;
  out.headZ = -0.025;
  out.lArmX = 0.64;
  out.lArmZ = -0.28;
  out.lForeX = 0.56;
  out.lWristX = 0.42;
  out.rArmX = 0.64;
  out.rArmZ = 0.28;
  out.rForeX = 0.56;
  out.rWristX = 0.42;
  out.fingerGripL = 0.14;
  out.fingerGripR = 0.14;
}

/** Sorrow Signature Pose 4: Quietly looking toward the sky */
export function applySorrowSkyGazePose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 1.55);
  out.bodyY = breath * 0.01;
  out.torsoX = 0.04;
  out.headX = 0.22 + breath * 0.015;
  out.headY = 0.08;
  out.headZ = -0.04;
  out.lArmX = 0.14;
  out.lArmZ = -0.14;
  out.lForeX = 0.3;
  out.rArmX = 0.18;
  out.rArmZ = 0.14;
  out.rForeX = 0.34;
  out.fingerGripL = 0.18;
  out.fingerGripR = 0.18;
}

/** Sorrow Signature Pose 5: Gently wiping away a tear */
export function applySorrowTearWipePose(out: KaelPose) {
  out.torsoX = -0.09;
  out.headX = -0.16;
  out.headY = -0.08;
  out.headZ = -0.04;
  out.lArmX = 0.22;
  out.lArmZ = -0.14;
  out.lForeX = 0.42;
  out.rArmX = 1.24;
  out.rArmY = 0.34;
  out.rArmZ = -0.22;
  out.rForeX = 1.48;
  out.rWristX = -0.18;
  out.fingerGripL = 0.28;
  out.fingerGripR = 0.2;
}

/** Sorrow Signature Pose 6: Protective open-hand stance */
export function applySorrowProtectiveOpenHandPose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 1.9);
  out.bodyY = -0.02 + breath * 0.01;
  out.hipsY = -0.16;
  out.torsoX = -0.06;
  out.torsoY = -0.08;
  out.headY = 0.2;
  out.lLegX = 0.16;
  out.lLegZ = -0.08;
  out.lKneeX = -0.2;
  out.rLegX = -0.14;
  out.rLegZ = 0.08;
  out.rKneeX = -0.16;
  out.lArmX = 0.62;
  out.lArmZ = 0.26;
  out.lForeX = 0.92;
  out.rArmX = 1.18;
  out.rArmZ = 0.16;
  out.rForeX = 0.22;
  out.rWristX = 0.56;
  out.fingerGripL = 0.18;
  out.fingerGripR = 0.12;
}

/** Convergence Signature Pose: Balanced mature Harmony of Souls posture (recognizable without color) */
export function applyConvergenceBalancedPose(out: KaelPose, t: number) {
  const breath = Math.sin(t * 2.0);
  out.bodyY = -0.02 + breath * 0.011;
  out.hipsY = -0.12;
  out.torsoX = -0.04;
  out.torsoY = -0.06;
  out.chestY = breath * 0.009;
  out.headX = 0.02;
  out.headY = 0.16;
  out.lLegX = 0.12;
  out.lLegZ = -0.08;
  out.lKneeX = -0.15;
  out.rLegX = -0.1;
  out.rLegZ = 0.08;
  out.rKneeX = -0.13;
  // Left open palm poised calmly at waist/heart, right hand steady with grounded readiness
  out.lArmX = 0.58 + breath * 0.015;
  out.lArmZ = -0.18;
  out.lForeX = 0.72;
  out.lWristX = 0.36;
  out.rArmX = 0.44 - breath * 0.015;
  out.rArmZ = 0.24;
  out.rForeX = 0.78;
  out.fingerGripL = 0.18;
  out.fingerGripR = 1.12;
}

export function createNeutralPose(): KaelPose {
  return {
    bodyY: 0,
    squashX: 1,
    squashY: 1,
    squashZ: 1,
    hipsY: 0,
    hipsZ: 0,
    torsoX: 0,
    torsoY: 0,
    torsoZ: 0,
    chestY: 0,
    chestZ: 0,
    headX: 0,
    headY: 0,
    headZ: 0,
    lArmX: 0.08,
    lArmY: 0,
    lArmZ: -0.14,
    lForeX: 0.22,
    lWristX: 0,
    lWristY: 0,
    lWristZ: 0,
    rArmX: 0.08,
    rArmY: 0,
    rArmZ: 0.14,
    rForeX: 0.22,
    rWristX: 0,
    rWristY: 0,
    rWristZ: 0,
    lLegX: 0,
    lLegZ: 0,
    lKneeX: -0.05,
    lFootX: 0,
    rLegX: 0,
    rLegZ: 0,
    rKneeX: -0.05,
    rFootX: 0,
    fingerGripL: 0.7,
    fingerGripR: 0.7,
  };
}

export function resolveKaelAnimState(i: KaelAnimInputs): KaelAnimState {
  if (i.signatureActive) return 'SIGNATURE';
  if (i.defeatPose) return 'DEFEAT';
  if (i.victoryPose) return 'VICTORY';
  if (
    i.presentationAnimId &&
    i.presentationAnimId !== 'GAMEPLAY_STANDARD' &&
    i.presentationAnimId !== 'GAMEPLAY_ABILITY' &&
    i.presentationAnimId !== 'GAMEPLAY_VICTORY' &&
    i.presentationAnimId !== 'GAMEPLAY_DEFEAT' &&
    i.presentationAnimId !== 'CINEMATIC_OVERRIDE'
  ) {
    return 'PRESENTATION_SIGNATURE';
  }
  if (i.menuPreview) return 'MENU_PREVIEW';
  if (i.staggerTimer > 0) return 'STAGGER';
  if (i.hitReactTimer > 0) return 'HIT';
  if (i.dashTimer > 0) return 'DODGE';
  if (i.activeAbilityId) {
    switch (i.activeAbilityId) {
      case 'CONVERGENCE':
      case 'CONVERGENCE_ULTIMATE':
        return 'CONVERGENCE_CAST';
      case 'FRENZY':
        return 'FRENZY_CAST';
      case 'LAMENT':
        return 'LAMENT_CAST';
      case 'RUPTURE':
      case 'CONVERGENCE_SPECIAL':
        return 'RUPTURE_CAST';
      case 'SANCTUARY':
        return 'SANCTUARY_CAST';
      case 'CORE_DISCHARGE':
        return 'CORE_DISCHARGE_CAST';
      case 'HEAVY':
        return 'HEAVY_RELEASE';
    }
  }
  if (i.transformTimer > 0) return 'TRANSFORM';
  if (i.ultBurstTimer > 0) return 'ULTIMATE';
  if (i.slamTimer > 0) return 'SLAM';
  if (i.heavyTimer > 0) return 'HEAVY';
  if (i.attackTimer > 0) {
    if (i.isDashStrike) return 'ATTACK_1';
    if (i.attackCombo === 2) return 'ATTACK_3';
    if (i.attackCombo === 1) return 'ATTACK_2';
    return 'ATTACK_1';
  }
  if (i.heavyCharging) return 'HEAVY_CHARGE';
  if (i.airborne) return 'JUMP';
  if (i.landTimer > 0) return 'LAND';
  if (i.interacting) return 'INTERACT';
  if (i.brakeTimer > 0 && !i.moving) return 'BRAKE';
  if (i.moving) {
    if (i.sprinting || i.speedRatio > 1.08) return 'SPRINT';
    if (i.speedRatio > 0.42) return 'RUN';
    return 'WALK';
  }
  if (i.lowHp) return 'EXHAUSTED';
  if (i.inCombat) return 'COMBAT_IDLE';
  return 'IDLE';
}

/**
 * Helper to apply subtle weapon-specific ready carriage onto locomotion poses
 * so weapons never clip awkwardly into Kael's legs while running or turning.
 */
function applyLocomotionWeaponCarriage(
  out: KaelPose,
  weapon: WeaponId | undefined,
  isRage: boolean,
  isSorrow: boolean,
  sL: number,
  sR: number,
  strideAmp: number,
) {
  if (weapon === 'KATANA') {
    // Katana carried cleanly angled back-right; Sorrow holds higher & poised, Rage angled low-ready
    out.rArmX = isSorrow ? -0.22 + sL * strideAmp * 0.25 : -0.42 + sL * strideAmp * 0.3;
    out.rArmZ = isSorrow ? 0.28 : 0.36;
    out.rForeX = isSorrow ? 0.52 : 0.32;
    out.rWristX = -0.35;
    out.rWristZ = 0.14;
    out.fingerGripR = 1.2;
  } else if (weapon === 'TWIN_BLADES') {
    // Both daggers swept back aerodynamically with crisp opposite arm pumps
    out.lArmX = -0.45 + sR * strideAmp * 0.36;
    out.lArmZ = -0.34;
    out.lForeX = 0.48;
    out.lWristX = -0.28;
    out.rArmX = -0.45 + sL * strideAmp * 0.36;
    out.rArmZ = 0.34;
    out.rForeX = 0.48;
    out.rWristX = -0.28;
    out.fingerGripL = 1.22;
    out.fingerGripR = 1.22;
  } else if (weapon === 'SCYTHE') {
    // Heavy polearm carried diagonally behind right shoulder, left hand counter-balancing forward
    out.rArmX = -0.32 + sL * strideAmp * 0.18;
    out.rArmZ = 0.44;
    out.rForeX = 0.56;
    out.rWristX = -0.42;
    out.rWristZ = 0.24;
    out.lArmX = 0.42 + sR * strideAmp * 0.38;
    out.lForeX = 0.65;
    out.fingerGripR = 1.25;
  } else if (weapon === 'SPIRIT_BOW') {
    // Left bow arm held steady out-front/side while right arm pumps naturally
    out.lArmX = isSorrow ? 0.58 : 0.46;
    out.lArmY = 0.18;
    out.lArmZ = -0.22;
    out.lForeX = 0.32;
    out.lWristZ = -0.1;
    out.fingerGripL = 1.1;
  } else if (weapon === 'GRAVITY_HAMMER') {
    // Heavy celestial hammer slung steadily to the right-back with braced torso counterbalance
    out.rArmX = -0.24 + sL * strideAmp * 0.15;
    out.rArmZ = 0.46;
    out.rForeX = 0.46;
    out.rWristX = -0.38;
    out.rWristZ = 0.18;
    out.lArmX = 0.36 + sR * strideAmp * 0.36;
    out.lForeX = 0.62;
    out.fingerGripR = 1.3;
  } else if (isRage) {
    out.fingerGripL = 1.2;
    out.fingerGripR = 1.26;
  } else if (isSorrow) {
    out.fingerGripL = 0.24;
    out.fingerGripR = 0.24;
  }
}

export function computeTargetPose(
  state: KaelAnimState,
  i: KaelAnimInputs,
  out: KaelPose,
): {blendRate: number} {
  resetPoseToNeutral(out);
  const t = i.t;
  // ROOT-CAUSE FIX: abilityPersonality applies ONLY while an active ability is genuinely executing!
  // For lobby previews, idles, locomotion, victory, and peaceful poses, i.personality is authoritative.
  const effPersonality: Personality = i.activeAbilityId
    ? (i.abilityPersonality ?? i.personality)
    : i.personality;
  const isRage = effPersonality === 'RAGE';
  const isSorrow = effPersonality === 'SORROW';
  const isConv = effPersonality === 'CONVERGENCE';
  const weapon = i.weapon ?? 'GAUNTLETS';
  // Banking leans torso gently into turns (negative turnRate = turning right -> tilt right -Z)
  const bankZ = THREE.MathUtils.clamp(i.turnRate * 0.036, -0.2, 0.2);

  switch (state) {
    case 'DEFEAT': {
      out.bodyY = -0.24;
      out.torsoX = -0.52;
      out.headX = -0.32;
      out.lLegX = 0.88;
      out.lKneeX = -1.68;
      out.rLegX = 0.88;
      out.rKneeX = -1.68;
      out.lArmX = 0.42;
      out.lArmZ = -0.2;
      out.rArmX = 0.42;
      out.rArmZ = 0.2;
      return {blendRate: 10};
    }

    case 'VICTORY': {
      if (isConv) {
        applyConvergenceBalancedPose(out, t);
        if (weapon === 'KATANA') {
          out.rArmX = 0.56;
          out.rArmZ = 0.28;
          out.rForeX = 0.68;
          out.rWristX = -0.18;
        }
        out.headX = 0.06;
      } else if (isSorrow) {
        // Respectful victory stance (hand over heart, Silent Mercy poised calmly downward-right)
        applySorrowHandOverHeartPose(out, t);
        if (weapon === 'KATANA') {
          out.rArmX = 0.14;
          out.rArmZ = 0.28;
          out.rForeX = 0.28;
          out.rWristX = 0.26;
          out.fingerGripR = 1.15;
        }
        out.headX = 0.04;
      } else {
        // Confident Rage victory stance (greatsword over shoulder or fist salute)
        if (weapon === 'KATANA') {
          applyRageDominantIdlePose(out, t, 'KATANA');
          out.headX = 0.08;
          out.headY = 0.16;
        } else {
          applyRageFistToChestPose(out, t);
          out.headX = 0.06;
        }
      }
      return {blendRate: 10};
    }

    case 'PRESENTATION_SIGNATURE': {
      // Strictly enforces manifestation ownership so Rage NEVER runs Sorrow poses and Sorrow NEVER runs Rage poses!
      const safeId = enforceManifestationOwnership(
        i.presentationAnimId ?? 'GAMEPLAY_STANDARD',
        effPersonality,
      );
      const phase = i.presentationPhase ?? 0;

      switch (safeId) {
        // ---------------- RAGE EXCLUSIVE (ALL HANDS SEPARATED!) ----------------
        case 'RAGE_DOMINANT_IDLE':
          applyRageDominantIdlePose(out, t, weapon);
          return {blendRate: 8.5};
        case 'RAGE_INTIMIDATING_STARE':
          applyRageIntimidatingStarePose(out, t);
          out.headX = THREE.MathUtils.lerp(-0.24, -0.1, phase);
          return {blendRate: 9.5};
        case 'RAGE_SINISTER_SMIRK':
          applyRageShoulderRollPose(out, phase);
          return {blendRate: 9.5};
        case 'RAGE_HAND_OVER_FACE':
          applyRageHandOverFaceLaughPose(out, t, 1.0);
          return {blendRate: 11};
        case 'RAGE_VILLAINOUS_LAUGHTER':
          applyRageHeadBackLaughPose(out, t, 1.0);
          return {blendRate: 12};
        case 'RAGE_SINGLE_FIST_CLENCH':
        case 'RAGE_DEFIANT_STANCE':
          applyRageFistToChestPose(out, t);
          return {blendRate: 9.5};
        case 'RAGE_PROTECTIVE_STANCE':
          applyRageProtectiveStancePose(out, Math.min(1, phase + 0.4));
          return {blendRate: 10};

        // ---------------- SORROW EXCLUSIVE ----------------
        case 'SORROW_SOLEMN_IDLE':
          applySorrowTearfulReflectionPose(out, Math.min(1, phase * 0.6 + 0.25), t);
          return {blendRate: 7.5};
        case 'SORROW_TEARFUL_REFLECTION':
          applySorrowTearfulReflectionPose(out, phase, t);
          return {blendRate: 8};
        case 'SORROW_PRAYER':
          applySorrowPrayerPose(out, phase, t);
          return {blendRate: 9.5};
        case 'SORROW_QUIET_RESOLVE': {
          // Smoothly unwinds from exact IK prayer into dignified open-handed solemn composure
          const unwind = THREE.MathUtils.clamp(phase, 0, 1);
          const prayerBlend = Math.max(0, 1 - unwind * 1.45);
          applySorrowTearfulReflectionPose(out, 0.3, t);
          out.headX = THREE.MathUtils.lerp(-0.22, 0.01, unwind);
          out.headY = THREE.MathUtils.lerp(0.02, 0.1, unwind);
          if (prayerBlend > 0.01) {
            solveArmAndPalmIK(
              -1,
              -0.027,
              0.345,
              -0.235,
              -0.55,
              -0.82,
              0.1,
              prayerBlend,
              out,
            );
            solveArmAndPalmIK(
              1,
              0.027,
              0.345,
              -0.235,
              0.55,
              -0.82,
              0.1,
              prayerBlend,
              out,
            );
          }
          out.fingerGripL = THREE.MathUtils.lerp(0.0, 0.18, unwind);
          out.fingerGripR = THREE.MathUtils.lerp(0.0, 0.18, unwind);
          return {blendRate: 9.0};
        }
        case 'SORROW_HAND_OVER_HEART':
        case 'SORROW_GRATITUDE':
          applySorrowHandOverHeartPose(out, t);
          return {blendRate: 7.5};
        case 'SORROW_SKY_GAZE':
          applySorrowSkyGazePose(out, t);
          return {blendRate: 6.8};
        case 'SORROW_OPEN_PALMS':
          applySorrowOpenPalmsPose(out, t);
          return {blendRate: 7.5};

        // ---------------- CONVERGENCE EXCLUSIVE ----------------
        case 'CONVERGENCE_AWAKENING':
          applyConvergenceAwakeningPose(out, phase, t);
          return {blendRate: 8.5};
        case 'CONVERGENCE_DUAL_HARMONY':
          applyConvergenceDualHarmonyPose(out, phase, t);
          return {blendRate: 8.5};
        case 'CONVERGENCE_BALANCED_STANCE':
        case 'CONVERGENCE_CALM_CONFIDENCE':
          applyConvergenceBalancedPose(out, t);
          return {blendRate: 8.0};

        default:
          if (isSorrow) applySorrowTearfulReflectionPose(out, 0.35, t);
          else if (isConv) applyConvergenceBalancedPose(out, t);
          else applyRageDominantIdlePose(out, t, weapon);
          return {blendRate: 8.5};
      }
    }

    case 'SORROW_PRAYER': {
      applySorrowPrayerPose(out, 0.7, t);
      return {blendRate: 9.0};
    }

    case 'MENU_PREVIEW': {
      if (isSorrow) applySorrowTearfulReflectionPose(out, 0.35, t);
      else if (isConv) applyConvergenceBalancedPose(out, t);
      else applyRageDominantIdlePose(out, t, weapon);
      return {blendRate: 8.5};
    }

    case 'STAGGER': {
      const wob = Math.sin(t * 24) * 0.1;
      out.bodyY = -0.08;
      out.squashY = 0.92;
      out.squashX = 1.07;
      out.squashZ = 1.07;
      out.torsoX = 0.32;
      out.torsoZ = wob;
      out.headX = 0.22;
      out.headZ = -wob;
      out.lArmX = 0.55;
      out.lArmZ = -0.48;
      out.lForeX = 0.45;
      out.rArmX = 0.48;
      out.rArmZ = 0.48;
      out.rForeX = 0.45;
      out.lLegX = 0.2;
      out.lKneeX = -0.38;
      out.rLegX = -0.18;
      out.rKneeX = -0.26;
      return {blendRate: 24};
    }

    case 'HIT': {
      out.bodyY = -0.05;
      out.squashY = 0.94;
      out.squashX = 1.06;
      out.squashZ = 1.06;
      out.torsoX = 0.26;
      out.headX = 0.18;
      out.lArmX = -0.28;
      out.lArmZ = -0.34;
      out.rArmX = -0.28;
      out.rArmZ = 0.34;
      out.lKneeX = -0.24;
      out.rKneeX = -0.24;
      return {blendRate: 30};
    }

    case 'TRANSFORM': {
      const p = Math.min(1, i.transformTimer / 0.42);
      const pop = Math.sin(p * Math.PI);
      const drawProg = 1 - p;
      out.bodyY = isRage ? -0.06 * pop : 0.08 * pop;
      out.squashY = 1 + (isRage ? -0.04 : 0.07) * pop;
      if (weapon === 'KATANA') {
        if (isRage) {
          // Dramatic Crimson Wrath draw sweep from low coil into commanding ready stance
          out.hipsY = THREE.MathUtils.lerp(-0.34, 0.16, drawProg);
          out.torsoX = -0.18 * pop;
          out.torsoY = THREE.MathUtils.lerp(-0.42, 0.18, drawProg);
          out.headX = 0.08 * pop;
          out.lArmX = 0.55;
          out.lArmZ = -0.38;
          out.lForeX = 0.68;
          out.rArmX = THREE.MathUtils.lerp(0.15, 1.32, drawProg);
          out.rArmY = THREE.MathUtils.lerp(-0.48, 0.38, drawProg);
          out.rArmZ = 0.38;
          out.rForeX = THREE.MathUtils.lerp(0.75, 0.26, drawProg);
          out.rWristX = -0.2;
          out.lLegX = 0.24 * pop;
          out.lKneeX = -0.36 * pop;
          out.rLegX = -0.2 * pop;
          out.fingerGripL = 1.24;
          out.fingerGripR = 1.32;
        } else {
          // Graceful Silent Mercy sword draw arc from left hip sheath
          out.hipsY = THREE.MathUtils.lerp(0.24, -0.14, drawProg);
          out.torsoX = -0.04;
          out.torsoY = THREE.MathUtils.lerp(0.28, -0.12, drawProg);
          out.headX = -0.04 * pop;
          out.lArmX = 0.44;
          out.lArmZ = 0.24;
          out.lForeX = 0.72;
          out.rArmX = THREE.MathUtils.lerp(0.54, 0.92, drawProg);
          out.rArmY = THREE.MathUtils.lerp(0.46, -0.16, drawProg);
          out.rArmZ = THREE.MathUtils.lerp(-0.18, 0.34, drawProg);
          out.rForeX = THREE.MathUtils.lerp(0.92, 0.42, drawProg);
          out.rWristX = -0.18;
          out.fingerGripL = 0.22;
          out.fingerGripR = 1.2;
        }
      } else if (isRage) {
        // Rage snaps down into wide explosive readiness
        out.hipsY = -0.22 * pop;
        out.torsoX = -0.18 * pop;
        out.headX = 0.12 * pop;
        out.lArmX = 0.72 * pop;
        out.lArmZ = -0.42 * pop;
        out.lForeX = 0.88 * pop;
        out.rArmX = 0.62 * pop;
        out.rArmZ = 0.42 * pop;
        out.rForeX = 0.96 * pop;
        out.lLegX = 0.24 * pop;
        out.lKneeX = -0.38 * pop;
        out.rLegX = -0.2 * pop;
        out.rKneeX = -0.3 * pop;
        out.fingerGripL = 1.26;
        out.fingerGripR = 1.3;
      } else {
        // Sorrow rises gracefully into centered open-palm poise
        out.torsoX = 0.06 * pop;
        out.headX = -0.04 * pop;
        out.lArmX = 0.92 * pop;
        out.lArmZ = -0.58 * pop;
        out.lForeX = 0.34 * pop;
        out.rArmX = 0.92 * pop;
        out.rArmZ = 0.58 * pop;
        out.rForeX = 0.34 * pop;
        out.fingerGripL = 0.2;
        out.fingerGripR = 0.2;
      }
      return {blendRate: 24};
    }

    // -----------------------------------------------------------------------
    // WEAPON-SPECIFIC HEAVY CHARGE (Full-Body Anticipation & Coiling)
    // -----------------------------------------------------------------------
    case 'HEAVY_CHARGE': {
      const c = THREE.MathUtils.clamp(i.heavyChargeRatio ?? 0.2, 0.05, 1);
      const pulse = c > 0.96 ? Math.sin(t * 28) * 0.014 : 0;
      out.bodyY = (isSorrow ? -0.05 : -0.1) * c;
      out.squashY = 1 - 0.05 * c;
      out.squashX = 1 + 0.04 * c;
      out.squashZ = 1 + 0.04 * c;
      out.lLegX = 0.3 * c;
      out.lLegZ = -0.1 * c;
      out.lKneeX = -0.44 * c;
      out.lFootX = 0.14 * c;
      out.rLegX = -0.26 * c;
      out.rLegZ = 0.1 * c;
      out.rKneeX = -0.36 * c;
      out.rFootX = -0.18 * c;

      if (weapon === 'SPIRIT_BOW') {
        out.bodyY = (isSorrow ? -0.04 : -0.1) * c;
        out.hipsY = -0.45 * c;
        out.torsoX = (isSorrow ? -0.02 : -0.1) * c;
        out.torsoY = -0.44 * c;
        out.headY = 0.86 * c;
        out.lArmX = 1.52 * c;
        out.lArmY = 0.84 * c;
        out.lArmZ = isSorrow ? 0.04 : 0.14;
        out.lForeX = 0.05;
        out.rArmX = 1.12 + 0.28 * c + pulse;
        out.rArmY = -0.28 * c;
        out.rArmZ = 0.56 * c;
        out.rForeX = 0.72 + 0.64 * c + pulse;
        out.fingerGripL = 1.12;
        out.fingerGripR = 0.84;
      } else if (weapon === 'KATANA') {
        if (isSorrow) {
          // High graceful jodan-to-side crescent draw
          out.hipsY = -0.24 * c;
          out.torsoX = -0.06 * c;
          out.torsoY = -0.36 * c;
          out.headY = 0.54 * c;
          out.rArmX = 1.98 * c + pulse;
          out.rArmY = -0.32 * c;
          out.rArmZ = 0.44 * c;
          out.rForeX = 0.78 * c;
          out.rWristX = -0.25 * c;
          out.lArmX = 0.92 * c;
          out.lArmZ = 0.32 * c;
          out.lForeX = 0.86 * c;
          out.fingerGripL = 0.35;
          out.fingerGripR = 1.2;
        } else {
          // Charged Crimson Wrath greatsword coil: pulled low-right ready for heavy cleave
          out.hipsY = -0.38 * c;
          out.torsoX = -0.24 * c;
          out.torsoY = -0.58 * c;
          out.headY = 0.78 * c;
          out.rArmX = -0.24 * c + pulse;
          out.rArmY = -0.52 * c;
          out.rArmZ = 0.54 * c;
          out.rForeX = 0.72 * c;
          out.rWristX = -0.32 * c;
          out.lArmX = 0.82 * c;
          out.lArmZ = 0.32 * c;
          out.lForeX = 0.74 * c;
          out.fingerGripL = 1.18;
          out.fingerGripR = 1.34;
        }
      } else if (weapon === 'TWIN_BLADES') {
        out.torsoX = (isSorrow ? -0.1 : -0.24) * c;
        out.lArmX = 1.14 * c + pulse;
        out.lArmZ = 0.52 * c;
        out.lForeX = 0.94 * c;
        out.lWristZ = -0.25 * c;
        out.rArmX = 1.14 * c - pulse;
        out.rArmZ = -0.52 * c;
        out.rForeX = 0.94 * c;
        out.rWristZ = 0.25 * c;
        out.fingerGripL = 1.26;
        out.fingerGripR = 1.26;
      } else if (weapon === 'GRAVITY_HAMMER') {
        out.bodyY = -0.15 * c;
        out.squashY = 1 - 0.08 * c;
        out.hipsY = -0.2 * c;
        out.torsoX = 0.22 * c;
        out.torsoY = -0.24 * c;
        out.headX = -0.1 * c;
        out.lLegX = 0.38 * c;
        out.lKneeX = -0.6 * c;
        out.rLegX = -0.34 * c;
        out.rKneeX = -0.48 * c;
        out.rArmX = 2.66 * c + pulse;
        out.rArmZ = 0.18 * c;
        out.rForeX = 0.58 * c;
        out.rWristX = -0.25 * c;
        out.lArmX = 2.46 * c - pulse;
        out.lArmZ = 0.32 * c;
        out.lForeX = 0.55 * c;
        out.fingerGripL = 1.32;
        out.fingerGripR = 1.35;
      } else if (weapon === 'SCYTHE') {
        out.hipsY = -0.42 * c;
        out.torsoX = (isSorrow ? -0.08 : -0.2) * c;
        out.torsoY = -0.64 * c;
        out.headY = 0.88 * c;
        out.lLegX = 0.38 * c;
        out.lKneeX = -0.5 * c;
        out.rLegX = -0.34 * c;
        out.rKneeX = -0.42 * c;
        out.rArmX = -0.34 * c + pulse;
        out.rArmZ = 0.6 * c;
        out.rForeX = 0.62 * c;
        out.rWristX = -0.24 * c;
        out.lArmX = 0.72 * c;
        out.lArmZ = 0.48 * c;
        out.lForeX = 0.72 * c;
        out.fingerGripL = 1.28;
        out.fingerGripR = 1.3;
      } else if (isSorrow) {
        // Sorrow Gauntlets: poised center-gather open palms
        out.bodyY = -0.04 * c;
        out.torsoX = -0.06 * c;
        out.lArmX = 0.96 * c + pulse;
        out.lArmZ = 0.3 * c;
        out.lForeX = 1.12 * c;
        out.lWristX = 0.55 * c;
        out.rArmX = 0.96 * c - pulse;
        out.rArmZ = -0.3 * c;
        out.rForeX = 1.12 * c;
        out.rWristX = 0.55 * c;
        out.fingerGripL = 0.16;
        out.fingerGripR = 0.16;
      } else {
        // Rage / Convergence Gauntlets: deep coiled Titan Breaker straight punch
        out.hipsY = -0.34 * c;
        out.torsoX = -0.2 * c;
        out.torsoY = -0.42 * c;
        out.headY = 0.66 * c;
        out.rArmX = -0.74 * c + pulse;
        out.rArmZ = 0.36 * c;
        out.rForeX = 1.22 * c;
        out.rWristY = 0.25 * c;
        out.lArmX = 0.98 * c;
        out.lArmZ = -0.18 * c;
        out.lForeX = 0.46 * c;
        out.fingerGripL = isConv ? 0.32 : 1.22;
        out.fingerGripR = 1.34;
      }
      return {blendRate: 19};
    }

    // -----------------------------------------------------------------------
    // WEAPON-SPECIFIC HEAVY RELEASE (Anticipation -> Transfer -> Impact -> Follow-Through -> Recovery)
    // -----------------------------------------------------------------------
    case 'HEAVY_RELEASE':
    case 'HEAVY': {
      const p = THREE.MathUtils.clamp(
        i.abilityPhase ?? 1 - Math.min(1, i.heavyTimer / 0.35),
        0,
        1,
      );
      const wEnd = i.abilityWindupRatio ?? 0.28;
      const aEnd = i.abilityActiveEndRatio ?? 0.56;
      const strikeT = THREE.MathUtils.clamp(
        (p - wEnd) / Math.max(0.01, aEnd - wEnd),
        0,
        1,
      );
      const recT = THREE.MathUtils.clamp(
        (p - aEnd) / Math.max(0.01, 1 - aEnd),
        0,
        1,
      );
      const easeOut = 1 - Math.pow(1 - strikeT, 2.3);

      if (weapon === 'SPIRIT_BOW') {
        if (p < wEnd) {
          out.bodyY = isSorrow ? -0.04 : -0.1;
          out.hipsY = -0.44;
          out.torsoX = isSorrow ? -0.02 : -0.1;
          out.torsoY = -0.44;
          out.headY = 0.84;
          out.lLegX = 0.34;
          out.lKneeX = -0.36;
          out.rLegX = -0.32;
          out.rKneeX = -0.3;
          out.lArmX = 1.52;
          out.lArmY = 0.84;
          out.lForeX = 0.04;
          out.rArmX = 1.4;
          out.rArmY = -0.28;
          out.rArmZ = 0.58;
          out.rForeX = 1.36;
        } else if (p < aEnd) {
          out.bodyY = -0.02;
          out.squashY = 1.05;
          out.hipsY = -0.36;
          out.torsoX = THREE.MathUtils.lerp(-0.06, 0.14, easeOut);
          out.torsoY = THREE.MathUtils.lerp(-0.48, -0.24, easeOut);
          out.headY = -(out.hipsY + out.torsoY) * 0.92;
          out.lLegX = 0.3;
          out.lKneeX = -0.28;
          out.rLegX = -0.32;
          out.lArmX = THREE.MathUtils.lerp(1.52, 1.66, easeOut);
          out.lArmY = 0.6;
          out.lArmZ = -0.08;
          out.rArmX = THREE.MathUtils.lerp(1.4, 0.64, easeOut);
          out.rArmY = THREE.MathUtils.lerp(-0.28, -0.96, easeOut);
          out.rArmZ = 0.72;
          out.rForeX = THREE.MathUtils.lerp(1.36, 0.24, easeOut);
          out.fingerGripR = 0.22;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.36, -0.16, recT);
          out.torsoX = THREE.MathUtils.lerp(0.14, -0.04, recT);
          out.torsoY = THREE.MathUtils.lerp(-0.24, -0.12, recT);
          out.headY = THREE.MathUtils.lerp(0.54, 0.22, recT);
          out.lArmX = THREE.MathUtils.lerp(1.66, 0.85, recT);
          out.lArmY = THREE.MathUtils.lerp(0.6, 0.25, recT);
          out.rArmX = THREE.MathUtils.lerp(0.64, 0.28, recT);
          out.rArmY = THREE.MathUtils.lerp(-0.96, 0, recT);
          out.rArmZ = THREE.MathUtils.lerp(0.72, 0.2, recT);
        }
      } else if (weapon === 'KATANA') {
        if (isSorrow) {
          // Sorrow Heavy: Poised high-guard draw -> flowing sweeping crescent release -> serene zanshin
          if (p < wEnd) {
            out.bodyY = -0.04;
            out.hipsY = -0.26;
            out.torsoX = -0.06;
            out.torsoY = -0.38;
            out.headY = 0.56;
            out.rArmX = 2.04;
            out.rArmY = -0.32;
            out.rArmZ = 0.44;
            out.rForeX = 0.76;
            out.rWristX = -0.28;
            out.lArmX = 0.94;
            out.lArmZ = 0.34;
            out.lForeX = 0.86;
          } else if (p < aEnd) {
            out.bodyY = 0.04 * Math.sin(strikeT * Math.PI);
            out.hipsY = THREE.MathUtils.lerp(-0.26, 0.42, easeOut);
            out.torsoX = -0.12;
            out.torsoY = THREE.MathUtils.lerp(-0.38, 0.62, easeOut);
            out.headY = -(out.hipsY + out.torsoY) * 0.56;
            out.rArmX = THREE.MathUtils.lerp(2.04, 1.32, easeOut);
            out.rArmY = THREE.MathUtils.lerp(-0.32, 0.94, easeOut);
            out.rArmZ = 0.38;
            out.rForeX = 0.16;
            out.rWristX = 0.34;
            out.rWristZ = -0.32;
            out.lArmX = -0.32;
            out.lArmZ = -0.58;
            out.lForeX = 0.28;
            out.lLegX = 0.32;
            out.lKneeX = -0.36;
            out.rLegX = -0.26;
            out.fingerGripL = 0.18;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.42, 0.08, recT);
            out.torsoY = THREE.MathUtils.lerp(0.62, 0.1, recT);
            out.rArmX = THREE.MathUtils.lerp(1.32, 0.78, recT);
            out.rArmY = THREE.MathUtils.lerp(0.94, 0.12, recT);
            out.rWristX = THREE.MathUtils.lerp(0.34, 0, recT);
            out.lArmX = THREE.MathUtils.lerp(-0.32, 0.22, recT);
            out.lArmZ = THREE.MathUtils.lerp(-0.58, -0.2, recT);
          }
        } else {
          // Rage / Convergence Heavy: Low iaido coil -> explosive full-body Crescent Severance
          if (p < wEnd) {
            out.bodyY = -0.11;
            out.hipsY = -0.34;
            out.torsoX = -0.26;
            out.torsoY = -0.54;
            out.headY = 0.72;
            out.lLegX = 0.36;
            out.lKneeX = -0.48;
            out.rLegX = -0.28;
            out.rArmX = -0.36;
            out.rArmY = -0.38;
            out.rArmZ = 0.44;
            out.rForeX = 0.76;
            out.rWristX = -0.32;
            out.lArmX = 0.68;
            out.lArmZ = 0.26;
          } else if (p < aEnd) {
            out.bodyY = -0.05;
            out.squashX = 1.08;
            out.squashY = 0.93;
            out.hipsY = THREE.MathUtils.lerp(-0.34, 0.44, easeOut);
            out.torsoX = -0.34;
            out.torsoY = THREE.MathUtils.lerp(-0.54, 0.62, easeOut);
            out.headY = -(out.hipsY + out.torsoY) * 0.52;
            out.rArmX = THREE.MathUtils.lerp(-0.36, 1.98, easeOut);
            out.rArmY = THREE.MathUtils.lerp(-0.38, 0.92, easeOut);
            out.rArmZ = 0.3;
            out.rForeX = 0.14;
            out.rWristX = 0.42;
            out.rWristZ = -0.22;
            out.lArmX = -0.48;
            out.lArmZ = -0.36;
            out.lLegX = 0.42;
            out.lKneeX = -0.54;
            out.lFootX = 0.16;
            out.rLegX = -0.3;
            out.rFootX = -0.22;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.44, 0.08, recT);
            out.torsoX = THREE.MathUtils.lerp(-0.34, -0.08, recT);
            out.torsoY = THREE.MathUtils.lerp(0.62, 0.08, recT);
            out.rArmX = THREE.MathUtils.lerp(1.98, 0.58, recT);
            out.rArmY = THREE.MathUtils.lerp(0.92, 0, recT);
            out.rWristX = THREE.MathUtils.lerp(0.42, 0, recT);
            out.lArmX = THREE.MathUtils.lerp(-0.48, 0.1, recT);
            out.lLegX = THREE.MathUtils.lerp(0.42, 0.1, recT);
          }
        }
      } else if (weapon === 'TWIN_BLADES') {
        if (p < wEnd) {
          out.bodyY = isSorrow ? -0.05 : -0.1;
          out.torsoX = isSorrow ? -0.12 : -0.26;
          out.lArmX = 1.14;
          out.lArmZ = 0.54;
          out.lForeX = 0.94;
          out.rArmX = 1.14;
          out.rArmZ = -0.54;
          out.rForeX = 0.94;
          out.lLegX = 0.28;
          out.lKneeX = -0.44;
        } else if (p < aEnd) {
          out.bodyY = (isSorrow ? 0.12 : 0.08) * Math.sin(strikeT * Math.PI);
          out.squashX = 1.08;
          out.squashY = 0.94;
          out.torsoX = isSorrow ? -0.14 : -0.32;
          out.lArmX = 1.68;
          out.lArmY = THREE.MathUtils.lerp(0.56, -0.82, easeOut);
          out.lArmZ = THREE.MathUtils.lerp(0.46, -0.72, easeOut);
          out.lForeX = 0.12;
          out.lWristX = 0.36;
          out.lWristZ = -0.24;
          out.rArmX = 1.68;
          out.rArmY = THREE.MathUtils.lerp(-0.56, 0.82, easeOut);
          out.rArmZ = THREE.MathUtils.lerp(-0.46, 0.72, easeOut);
          out.rForeX = 0.12;
          out.rWristX = 0.36;
          out.rWristZ = 0.24;
          out.lLegX = 0.34;
          out.lKneeX = -0.46;
          out.rLegX = -0.28;
        } else {
          out.torsoX = THREE.MathUtils.lerp(-0.28, -0.08, recT);
          out.lArmX = THREE.MathUtils.lerp(1.68, 0.36, recT);
          out.lArmZ = THREE.MathUtils.lerp(-0.72, -0.22, recT);
          out.rArmX = THREE.MathUtils.lerp(1.68, 0.36, recT);
          out.rArmZ = THREE.MathUtils.lerp(0.72, 0.22, recT);
        }
      } else if (weapon === 'GRAVITY_HAMMER') {
        if (p < wEnd) {
          out.bodyY = 0.16;
          out.squashY = 1.09;
          out.squashX = 0.94;
          out.torsoX = 0.24;
          out.rArmX = 2.74;
          out.rForeX = 0.52;
          out.rWristX = -0.25;
          out.lArmX = 2.54;
          out.lArmZ = 0.28;
          out.lForeX = 0.5;
          out.lKneeX = -0.56;
          out.rKneeX = -0.52;
        } else if (p < aEnd) {
          out.bodyY = -0.22;
          out.squashY = 0.84;
          out.squashX = 1.15;
          out.squashZ = 1.15;
          out.torsoX = THREE.MathUtils.lerp(0.1, -0.62, easeOut);
          out.headX = 0.22;
          out.rArmX = THREE.MathUtils.lerp(2.74, 0.72, easeOut);
          out.rForeX = 0.1;
          out.rWristX = 0.48;
          out.lArmX = THREE.MathUtils.lerp(2.54, 0.74, easeOut);
          out.lArmZ = 0.22;
          out.lForeX = 0.1;
          out.lLegX = 0.44;
          out.lKneeX = -0.82;
          out.rLegX = -0.34;
          out.rKneeX = -0.64;
        } else {
          out.bodyY = THREE.MathUtils.lerp(-0.22, -0.04, recT);
          out.squashY = THREE.MathUtils.lerp(0.86, 1.0, recT);
          out.squashX = THREE.MathUtils.lerp(1.12, 1.0, recT);
          out.torsoX = THREE.MathUtils.lerp(-0.62, -0.1, recT);
          out.rArmX = THREE.MathUtils.lerp(0.72, 0.45, recT);
          out.rWristX = THREE.MathUtils.lerp(0.48, 0, recT);
          out.lArmX = THREE.MathUtils.lerp(0.74, 0.28, recT);
          out.lKneeX = THREE.MathUtils.lerp(-0.82, -0.22, recT);
        }
      } else if (weapon === 'SCYTHE') {
        if (p < wEnd) {
          out.bodyY = isSorrow ? -0.06 : -0.12;
          out.hipsY = -0.44;
          out.torsoX = isSorrow ? -0.08 : -0.2;
          out.torsoY = -0.68;
          out.headY = 0.88;
          out.rArmX = -0.34;
          out.rArmZ = 0.58;
          out.rForeX = 0.54;
          out.rWristX = -0.26;
          out.lArmX = 0.68;
          out.lArmZ = 0.46;
          out.lLegX = 0.36;
          out.lKneeX = -0.48;
        } else if (p < aEnd) {
          out.bodyY = isSorrow ? -0.02 : -0.06;
          out.squashX = 1.09;
          out.squashY = 0.92;
          out.hipsY = THREE.MathUtils.lerp(-0.44, 0.56, easeOut);
          out.torsoX = isSorrow ? -0.14 : -0.3;
          out.torsoY = THREE.MathUtils.lerp(-0.68, 0.72, easeOut);
          out.headY = -(out.hipsY + out.torsoY) * 0.48;
          out.rArmX = 1.5;
          out.rArmY = THREE.MathUtils.lerp(-0.76, 1.2, easeOut);
          out.rArmZ = 0.5;
          out.rForeX = 0.16;
          out.rWristX = 0.36;
          out.rWristZ = -0.28;
          out.lArmX = 1.24;
          out.lArmY = THREE.MathUtils.lerp(-0.3, 0.62, easeOut);
          out.lArmZ = 0.26;
          out.lLegX = 0.38;
          out.lKneeX = -0.5;
          out.rLegX = -0.3;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.56, 0.12, recT);
          out.torsoX = THREE.MathUtils.lerp(-0.26, -0.1, recT);
          out.torsoY = THREE.MathUtils.lerp(0.72, 0.14, recT);
          out.rArmX = THREE.MathUtils.lerp(1.5, 0.52, recT);
          out.rArmY = THREE.MathUtils.lerp(1.2, 0.14, recT);
          out.rWristX = THREE.MathUtils.lerp(0.36, 0, recT);
          out.lArmX = THREE.MathUtils.lerp(1.24, 0.34, recT);
        }
      } else if (isSorrow) {
        // Sorrow Gauntlets Heavy: Poised heart-gather -> flowing twin open-palm release -> elegant recovery
        if (p < wEnd) {
          out.bodyY = -0.05;
          out.torsoX = -0.08;
          out.lArmX = 0.98;
          out.lArmZ = 0.3;
          out.lForeX = 1.12;
          out.lWristX = 0.52;
          out.rArmX = 0.98;
          out.rArmZ = -0.3;
          out.rForeX = 1.12;
          out.rWristX = 0.52;
          out.fingerGripL = 0.18;
          out.fingerGripR = 0.18;
        } else if (p < aEnd) {
          out.bodyY = 0.02;
          out.torsoX = -0.14;
          out.lArmX = 1.56;
          out.lArmZ = -0.16;
          out.lForeX = 0.08;
          out.lWristX = 0.72;
          out.rArmX = 1.56;
          out.rArmZ = 0.16;
          out.rForeX = 0.08;
          out.rWristX = 0.72;
          out.fingerGripL = 0.1;
          out.fingerGripR = 0.1;
          out.lLegX = 0.3;
          out.lKneeX = -0.34;
          out.rLegX = -0.24;
        } else {
          out.torsoX = THREE.MathUtils.lerp(-0.14, -0.04, recT);
          out.lArmX = THREE.MathUtils.lerp(1.56, 0.34, recT);
          out.lWristX = THREE.MathUtils.lerp(0.72, 0.15, recT);
          out.rArmX = THREE.MathUtils.lerp(1.56, 0.34, recT);
          out.rWristX = THREE.MathUtils.lerp(0.72, 0.15, recT);
          out.fingerGripL = 0.24;
          out.fingerGripR = 0.24;
        }
      } else {
        // Rage / Convergence Gauntlets Heavy — Titan Breaker grounded step-in straight punch
        if (p < wEnd) {
          out.bodyY = -0.11;
          out.hipsY = -0.36;
          out.torsoX = -0.2;
          out.torsoY = -0.44;
          out.headY = 0.68;
          out.rArmX = -0.74;
          out.rArmZ = 0.36;
          out.rForeX = 1.22;
          out.lArmX = 0.96;
          out.lArmZ = -0.16;
          out.lLegX = 0.3;
          out.lKneeX = -0.48;
          out.rLegX = -0.28;
          out.rKneeX = -0.4;
          out.fingerGripR = 1.34;
        } else if (p < aEnd) {
          out.bodyY = -0.07;
          out.squashX = 1.1;
          out.squashY = 0.91;
          out.squashZ = 1.09;
          out.hipsY = THREE.MathUtils.lerp(-0.36, 0.44, easeOut);
          out.torsoX = -0.4;
          out.torsoY = THREE.MathUtils.lerp(-0.44, 0.54, easeOut);
          out.headY = -(out.hipsY + out.torsoY) * 0.54;
          out.rArmX = 1.66;
          out.rArmY = THREE.MathUtils.lerp(0.24, -0.28, easeOut);
          out.rArmZ = 0.06;
          out.rForeX = 0.06;
          out.rWristY = -0.35;
          out.lArmX = -0.74;
          out.lArmZ = -0.38;
          out.lLegX = 0.42;
          out.lKneeX = -0.6;
          out.lFootX = 0.16;
          out.rLegX = -0.32;
          out.rFootX = -0.24;
          out.fingerGripR = 1.35;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.44, 0.06, recT);
          out.torsoX = THREE.MathUtils.lerp(-0.4, -0.1, recT);
          out.torsoY = THREE.MathUtils.lerp(0.54, 0, recT);
          out.rArmX = THREE.MathUtils.lerp(1.66, 0.48, recT);
          out.lArmX = THREE.MathUtils.lerp(-0.74, 0.16, recT);
        }
      }
      return {blendRate: 34};
    }

    // -----------------------------------------------------------------------
    // SPECIAL & ULTIMATE CASTS (Anatomically Verified Signs!)
    // -----------------------------------------------------------------------
    case 'RUPTURE_CAST': {
      const isConvSpec = i.activeAbilityId === 'CONVERGENCE_SPECIAL';
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      const wEnd = i.abilityWindupRatio ?? 0.34;
      const aEnd = i.abilityActiveEndRatio ?? 0.6;

      if (p < wEnd * 0.48) {
        const u = p / Math.max(0.01, wEnd * 0.48);
        out.bodyY = -0.1 * u;
        out.torsoX = -0.16 * u;
        out.headX = -0.12 * u;
        out.lArmX = 0.4 * u;
        out.lArmZ = -0.52 * u;
        out.rArmX = 1.25 * u;
        out.rForeX = 0.45;
        out.lLegX = 0.24 * u;
        out.lKneeX = -0.52 * u;
        out.rLegX = -0.18 * u;
        out.rKneeX = -0.46 * u;
        out.fingerGripR = 1.32;
      } else if (p < wEnd) {
        const u = (p - wEnd * 0.48) / Math.max(0.01, wEnd * 0.52);
        out.bodyY = THREE.MathUtils.lerp(-0.1, 0.18, u);
        out.squashY = 1.09;
        out.squashX = 0.94;
        out.squashZ = 0.94;
        out.torsoX = 0.24 * u;
        out.torsoY = -0.34 * u;
        out.headX = 0.12;
        out.rArmX = THREE.MathUtils.lerp(1.25, 2.72, u);
        out.rArmZ = 0.2;
        out.rForeX = 0.42;
        out.lArmX = 0.56;
        out.lArmZ = -0.64;
        out.lKneeX = -0.56;
        out.rKneeX = -0.54;
        out.fingerGripR = 1.35;
      } else if (p < aEnd) {
        const impactU = (p - wEnd) / Math.max(0.01, aEnd - wEnd);
        const snap = 1 - Math.pow(1 - impactU, 2.4);
        out.bodyY = -0.22;
        out.squashY = 0.84;
        out.squashX = 1.14;
        out.squashZ = 1.14;
        out.torsoX = THREE.MathUtils.lerp(-0.1, -0.64, snap);
        out.torsoY = THREE.MathUtils.lerp(-0.2, 0.26, snap);
        out.headX = 0.24;
        out.rArmX = THREE.MathUtils.lerp(2.3, 0.84, snap);
        out.rArmZ = 0.08;
        out.rForeX = 0.14;
        out.lArmX = -0.68;
        out.lArmZ = -0.56;
        out.lLegX = 0.42;
        out.lKneeX = -0.88;
        out.rLegX = -0.28;
        out.rKneeX = -0.72;
        out.fingerGripR = 1.35;
      } else {
        const recU = (p - aEnd) / Math.max(0.01, 1 - aEnd);
        if (isConvSpec) {
          out.bodyY = THREE.MathUtils.lerp(-0.2, 0.02, recU);
          out.torsoX = THREE.MathUtils.lerp(-0.6, -0.06, recU);
          out.headX = THREE.MathUtils.lerp(0.22, 0.04, recU);
          out.lArmX = THREE.MathUtils.lerp(-0.6, 1.05, recU);
          out.lArmZ = THREE.MathUtils.lerp(-0.5, -0.78, recU);
          out.rArmX = THREE.MathUtils.lerp(0.84, 1.05, recU);
          out.rArmZ = THREE.MathUtils.lerp(0.08, 0.78, recU);
          out.lKneeX = THREE.MathUtils.lerp(-0.84, -0.14, recU);
          out.rKneeX = THREE.MathUtils.lerp(-0.7, -0.14, recU);
          out.fingerGripL = THREE.MathUtils.lerp(0.9, 0.22, recU);
          out.fingerGripR = THREE.MathUtils.lerp(1.2, 0.22, recU);
        } else {
          out.bodyY = THREE.MathUtils.lerp(-0.2, -0.04, recU);
          out.squashY = THREE.MathUtils.lerp(0.88, 1.0, recU);
          out.squashX = THREE.MathUtils.lerp(1.1, 1.0, recU);
          out.squashZ = THREE.MathUtils.lerp(1.1, 1.0, recU);
          out.torsoX = THREE.MathUtils.lerp(-0.6, -0.14, recU);
          out.headX = THREE.MathUtils.lerp(0.22, 0.02, recU);
          out.rArmX = THREE.MathUtils.lerp(0.84, 0.44, recU);
          out.lArmX = THREE.MathUtils.lerp(-0.64, 0.16, recU);
          out.lLegX = THREE.MathUtils.lerp(0.4, 0.12, recU);
          out.lKneeX = THREE.MathUtils.lerp(-0.84, -0.2, recU);
          out.rKneeX = THREE.MathUtils.lerp(-0.7, -0.2, recU);
        }
      }
      return {blendRate: 32};
    }

    case 'SANCTUARY_CAST': {
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      if (p < 0.24) {
        const u = p / 0.24;
        out.bodyY = -0.03 * u;
        out.torsoX = -0.06 * u;
        out.headX = -0.12 * u;
        out.lArmX = THREE.MathUtils.lerp(0.2, 0.96, u);
        out.lArmZ = THREE.MathUtils.lerp(-0.14, 0.36, u);
        out.lForeX = 1.08 * u;
        out.rArmX = THREE.MathUtils.lerp(0.2, 0.96, u);
        out.rArmZ = THREE.MathUtils.lerp(0.14, -0.36, u);
        out.rForeX = 1.08 * u;
        out.fingerGripL = 0.16;
        out.fingerGripR = 0.16;
      } else if (p < 0.72) {
        const u = (p - 0.24) / 0.48;
        const s = 1 - Math.pow(1 - u, 2);
        out.bodyY = 0.04 * Math.sin(u * Math.PI);
        out.torsoX = THREE.MathUtils.lerp(-0.06, 0.05, s);
        out.headX = THREE.MathUtils.lerp(-0.12, 0.06, s);
        out.lArmX = THREE.MathUtils.lerp(0.96, 1.16, s);
        out.lArmZ = THREE.MathUtils.lerp(0.36, -0.96, s);
        out.lForeX = THREE.MathUtils.lerp(1.08, 0.18, s);
        out.lWristX = 0.55 * s;
        out.rArmX = THREE.MathUtils.lerp(0.96, 1.16, s);
        out.rArmZ = THREE.MathUtils.lerp(-0.36, 0.96, s);
        out.rForeX = THREE.MathUtils.lerp(1.08, 0.18, s);
        out.rWristX = 0.55 * s;
        out.fingerGripL = 0.12;
        out.fingerGripR = 0.12;
      } else {
        const u = (p - 0.72) / 0.28;
        out.torsoX = THREE.MathUtils.lerp(0.05, -0.03, u);
        out.lArmX = THREE.MathUtils.lerp(1.16, 0.28, u);
        out.lArmZ = THREE.MathUtils.lerp(-0.96, -0.2, u);
        out.rArmX = THREE.MathUtils.lerp(1.16, 0.28, u);
        out.rArmZ = THREE.MathUtils.lerp(0.96, 0.2, u);
        out.fingerGripL = 0.22;
        out.fingerGripR = 0.22;
      }
      return {blendRate: 28};
    }

    case 'FRENZY_CAST': {
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      if (p < 0.24) {
        // Controlled fierce coil — low planted stance, clenched fists
        const u = p / 0.24;
        out.bodyY = -0.09 * u;
        out.torsoX = -0.18 * u;
        out.headX = -0.18 * u;
        out.lArmX = 0.72 * u;
        out.lArmZ = 0.24 * u;
        out.lForeX = 1.05 * u;
        out.rArmX = 0.72 * u;
        out.rArmZ = -0.24 * u;
        out.rForeX = 1.05 * u;
        out.lLegX = 0.26 * u;
        out.lKneeX = -0.44 * u;
        out.rLegX = -0.24 * u;
        out.rKneeX = -0.36 * u;
        out.fingerGripL = 1.32;
        out.fingerGripR = 1.35;
      } else if (p < 0.76) {
        // Explosive protective power surge — open chest, driving elbows back, lifted gaze
        const u = (p - 0.24) / 0.52;
        const wave = Math.sin(u * Math.PI);
        out.bodyY = -0.04 + 0.14 * wave;
        out.squashY = 1 + 0.08 * wave;
        out.torsoX = 0.22 * wave;
        out.headX = 0.22 * wave;
        out.lArmX = -0.42 + 0.35 * wave;
        out.lArmZ = -0.78;
        out.lForeX = 0.65;
        out.rArmX = -0.42 + 0.35 * wave;
        out.rArmZ = 0.78;
        out.rForeX = 0.65;
        out.lLegX = 0.28;
        out.lKneeX = -0.36;
        out.rLegX = -0.24;
        out.rKneeX = -0.32;
        out.fingerGripL = 1.32;
        out.fingerGripR = 1.35;
      } else {
        const u = (p - 0.76) / 0.24;
        out.torsoX = THREE.MathUtils.lerp(0.12, -0.16, u);
        out.lArmX = THREE.MathUtils.lerp(-0.2, 0.62, u);
        out.lArmZ = THREE.MathUtils.lerp(-0.78, -0.22, u);
        out.rArmX = THREE.MathUtils.lerp(-0.2, 0.74, u);
        out.rArmZ = THREE.MathUtils.lerp(0.78, 0.24, u);
      }
      return {blendRate: 28};
    }

    case 'LAMENT_CAST': {
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      if (p < 0.25) {
        const u = p / 0.25;
        out.torsoX = -0.04 * u;
        out.headX = -0.16 * u;
        out.lArmX = 0.22 * u;
        out.lArmZ = -0.18;
        out.rArmX = 0.22 * u;
        out.rArmZ = 0.18;
        out.fingerGripL = 0.18;
        out.fingerGripR = 0.18;
      } else if (p < 0.52) {
        const u = (p - 0.25) / 0.27;
        out.bodyY = 0.04 * u;
        out.torsoX = THREE.MathUtils.lerp(-0.04, 0.02, u);
        out.headX = THREE.MathUtils.lerp(-0.16, 0.05, u);
        out.lArmX = THREE.MathUtils.lerp(0.22, 0.98, u);
        out.lArmZ = THREE.MathUtils.lerp(-0.18, 0.32, u);
        out.lForeX = 1.06 * u;
        out.rArmX = THREE.MathUtils.lerp(0.22, 0.98, u);
        out.rArmZ = THREE.MathUtils.lerp(0.18, -0.32, u);
        out.rForeX = 1.06 * u;
        out.fingerGripL = 0.15;
        out.fingerGripR = 0.15;
      } else if (p < 0.82) {
        const u = (p - 0.52) / 0.3;
        const s = 1 - Math.pow(1 - u, 2);
        out.bodyY = 0.08 * Math.sin(u * Math.PI);
        out.hipsY = 0.18 * s;
        out.torsoX = 0.04;
        out.torsoY = 0.28 * s;
        out.headY = -0.34 * s;
        out.lArmX = 0.84;
        out.lArmZ = 0.34;
        out.lForeX = 1.18;
        out.rArmX = THREE.MathUtils.lerp(0.98, 1.52, s);
        out.rArmZ = THREE.MathUtils.lerp(-0.32, 0.45, s);
        out.rForeX = THREE.MathUtils.lerp(1.06, 0.14, s);
        out.rWristX = 0.62 * s;
        out.fingerGripL = 0.15;
        out.fingerGripR = 0.12;
      } else {
        const u = (p - 0.82) / 0.18;
        out.hipsY = THREE.MathUtils.lerp(0.18, 0, u);
        out.torsoY = THREE.MathUtils.lerp(0.28, 0, u);
        out.lArmX = THREE.MathUtils.lerp(0.84, 0.26, u);
        out.lArmZ = THREE.MathUtils.lerp(0.34, -0.16, u);
        out.rArmX = THREE.MathUtils.lerp(1.52, 0.28, u);
        out.rArmZ = THREE.MathUtils.lerp(0.45, 0.18, u);
      }
      return {blendRate: 26};
    }

    case 'CONVERGENCE_CAST': {
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      if (p < 0.25) {
        const u = p / 0.25;
        out.headX = -0.16 * u;
        out.torsoX = -0.06 * u;
        out.lArmX = 0.42 * u;
        out.lArmZ = 0.24 * u;
        out.lForeX = 0.85 * u;
        out.rArmX = 0.42 * u;
        out.rArmZ = -0.24 * u;
        out.rForeX = 0.85 * u;
        out.fingerGripL = THREE.MathUtils.lerp(1.25, 0.35, u);
        out.fingerGripR = THREE.MathUtils.lerp(1.25, 0.85, u);
      } else if (p < 0.62) {
        const u = (p - 0.25) / 0.37;
        const arc = Math.sin(u * Math.PI);
        out.bodyY = 0.14 * arc;
        out.squashY = 1 + 0.08 * arc;
        out.headX = THREE.MathUtils.lerp(-0.16, 0.08, u);
        out.torsoX = THREE.MathUtils.lerp(-0.06, 0.06, u);
        out.lArmX = THREE.MathUtils.lerp(0.75, 1.44, u);
        out.lArmZ = THREE.MathUtils.lerp(0.28, -0.92, u);
        out.lForeX = 0.22;
        out.rArmX = THREE.MathUtils.lerp(0.75, 1.44, u);
        out.rArmZ = THREE.MathUtils.lerp(-0.28, 0.92, u);
        out.rForeX = 0.22;
        out.fingerGripL = 0.3;
        out.fingerGripR = 0.65;
      } else {
        const u = (p - 0.62) / 0.38;
        out.torsoX = THREE.MathUtils.lerp(0.06, -0.08, u);
        out.headX = 0.02;
        out.lArmX = THREE.MathUtils.lerp(1.44, 0.44, u);
        out.lArmZ = THREE.MathUtils.lerp(-0.92, -0.22, u);
        out.rArmX = THREE.MathUtils.lerp(1.44, 0.56, u);
        out.rArmZ = THREE.MathUtils.lerp(0.92, 0.22, u);
        out.fingerGripL = 0.35;
        out.fingerGripR = 0.9;
      }
      return {blendRate: 26};
    }

    case 'CORE_DISCHARGE_CAST': {
      const p = THREE.MathUtils.clamp(i.abilityPhase ?? 0, 0, 1);
      const wave = Math.sin(p * Math.PI);
      out.bodyY = -0.05 + wave * 0.1;
      out.torsoX = -0.12 + wave * 0.16;
      out.headX = 0.1 * wave;
      out.lArmX = 1.25 * wave + 0.2;
      out.lArmZ = -0.58 * wave - 0.15;
      out.rArmX = 1.25 * wave + 0.2;
      out.rArmZ = 0.58 * wave + 0.15;
      out.lKneeX = -0.24;
      out.rKneeX = -0.24;
      return {blendRate: 28};
    }

    case 'ULTIMATE': {
      const p = Math.min(1, i.ultBurstTimer / 0.5);
      const wave = Math.sin(p * Math.PI);
      out.bodyY = wave * 0.2;
      out.squashY = 1 + wave * 0.1;
      out.torsoX = 0.22 * wave;
      out.headX = 0.24 * wave;
      out.lArmX = 1.85 * wave;
      out.lArmZ = -0.55;
      out.rArmX = 1.85 * wave;
      out.rArmZ = 0.55;
      return {blendRate: 24};
    }

    case 'SLAM': {
      const p = Math.min(1, i.slamTimer / 0.35);
      if (p > 0.55) {
        const up = (p - 0.55) / 0.45;
        out.bodyY = 0.22 * up;
        out.squashY = 1.1;
        out.torsoX = 0.18;
        out.lArmX = 2.35;
        out.rArmX = 2.35;
        out.lKneeX = -0.55;
        out.rKneeX = -0.55;
      } else {
        out.bodyY = -0.14;
        out.squashY = 0.86;
        out.squashX = 1.12;
        out.squashZ = 1.12;
        out.torsoX = -0.55;
        out.lArmX = 0.95;
        out.rArmX = 0.95;
        out.lLegX = 0.35;
        out.lKneeX = -0.75;
        out.rLegX = -0.25;
        out.rKneeX = -0.65;
      }
      return {blendRate: 28};
    }

    // -----------------------------------------------------------------------
    // FULL-BODY 3-HIT WEAPON CHOREOGRAPHY (RAGE vs. SORROW vs. CONVERGENCE)
    // Anticipation -> Weight Transfer -> Active Movement -> Contact/Release -> Follow-Through -> Recovery
    // -----------------------------------------------------------------------
    case 'ATTACK_1': {
      const dur = Math.max(0.16, i.attackTotal || 0.27);
      const p = THREE.MathUtils.clamp(
        i.attackPhase ?? 1 - Math.min(1, i.attackTimer / dur),
        0,
        1,
      );
      const wEnd = i.attackWindupRatio ?? 0.27;
      const aEnd = i.attackActiveEndRatio ?? 0.56;
      const windU = THREE.MathUtils.clamp(p / Math.max(0.01, wEnd), 0, 1);
      const strikeU = THREE.MathUtils.clamp(
        (p - wEnd) / Math.max(0.01, aEnd - wEnd),
        0,
        1,
      );
      const recU = THREE.MathUtils.clamp(
        (p - aEnd) / Math.max(0.01, 1 - aEnd),
        0,
        1,
      );
      const easeStk = 1 - Math.pow(1 - strikeU, 2.3);
      // Convergence Hit 1 channels Rage's decisive power with balanced posture
      const useSorrowStyle = isSorrow;
      const lungeLean = i.isDashStrike ? -0.14 : 0;

      if (weapon === 'SPIRIT_BOW') {
        out.bodyY = useSorrowStyle ? -0.03 : -0.09;
        out.lLegX = 0.3;
        out.lKneeX = useSorrowStyle ? -0.2 : -0.36;
        out.rLegX = -0.26;
        out.rKneeX = useSorrowStyle ? -0.18 : -0.28;
        if (p < wEnd) {
          out.hipsY = -0.38 * windU;
          out.torsoX = useSorrowStyle ? -0.02 : -0.1;
          out.torsoY = -0.44 * windU;
          out.headY = 0.78 * windU;
          out.lArmX = THREE.MathUtils.lerp(0.85, 1.5, windU);
          out.lArmY = 0.76 * windU;
          out.lForeX = 0.05;
          out.rArmX = THREE.MathUtils.lerp(0.75, 1.34, windU);
          out.rArmY = -0.24 * windU;
          out.rArmZ = 0.52 * windU;
          out.rForeX = THREE.MathUtils.lerp(0.45, 1.26, windU);
        } else if (p < aEnd) {
          out.hipsY = -0.32;
          out.torsoX = 0.08 * easeStk;
          out.torsoY = THREE.MathUtils.lerp(-0.44, -0.24, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.9;
          out.lArmX = 1.56;
          out.lArmY = 0.6;
          out.rArmX = THREE.MathUtils.lerp(1.34, 0.72, easeStk);
          out.rArmY = THREE.MathUtils.lerp(-0.24, -0.84, easeStk);
          out.rArmZ = 0.64;
          out.rForeX = THREE.MathUtils.lerp(1.26, 0.32, easeStk);
          out.fingerGripR = 0.24;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.32, -0.2, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.24, -0.16, recU);
          out.headY = THREE.MathUtils.lerp(0.5, 0.34, recU);
          out.lArmX = THREE.MathUtils.lerp(1.56, 1.12, recU);
          out.lArmY = THREE.MathUtils.lerp(0.6, 0.4, recU);
          out.rArmX = THREE.MathUtils.lerp(0.72, 0.68, recU);
          out.rArmY = THREE.MathUtils.lerp(-0.84, -0.18, recU);
          out.rForeX = THREE.MathUtils.lerp(0.32, 0.66, recU);
        }
      } else if (weapon === 'TWIN_BLADES') {
        if (useSorrowStyle) {
          // Sorrow Twin Blades Hit 1: Agile upright right ribbon slice while left blade sweeps gracefully back
          out.bodyY = -0.02;
          out.torsoX = -0.07;
          out.lLegX = 0.24;
          out.lKneeX = -0.22;
          out.rLegX = -0.22;
          out.rKneeX = -0.18;
          if (p < wEnd) {
            out.hipsY = -0.22 * windU;
            out.torsoY = -0.3 * windU;
            out.headY = 0.44 * windU;
            out.rArmX = 0.88;
            out.rArmY = -0.62 * windU;
            out.rArmZ = 0.5;
            out.rForeX = 0.62;
            out.rWristX = -0.25;
            out.lArmX = -0.24;
            out.lArmZ = -0.44;
            out.lForeX = 0.48;
          } else if (p < aEnd) {
            out.hipsY = THREE.MathUtils.lerp(-0.22, 0.32, easeStk);
            out.torsoY = THREE.MathUtils.lerp(-0.3, 0.48, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.56;
            out.rArmX = THREE.MathUtils.lerp(0.88, 1.72, easeStk);
            out.rArmY = THREE.MathUtils.lerp(-0.62, 0.84, easeStk);
            out.rArmZ = 0.24;
            out.rForeX = 0.16;
            out.rWristX = 0.38;
            out.rWristZ = -0.24;
            out.lArmX = 0.55;
            out.lArmZ = -0.58;
            out.lForeX = 0.42;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.32, 0.1, recU);
            out.torsoY = THREE.MathUtils.lerp(0.48, 0.14, recU);
            out.rArmX = THREE.MathUtils.lerp(1.72, 0.82, recU);
            out.lArmX = THREE.MathUtils.lerp(0.55, 0.72, recU);
          }
        } else {
          // Rage / Convergence Twin Blades Hit 1: Low explosive right downward rip, left dagger coiled at hip!
          out.bodyY = -0.09;
          out.torsoX = -0.26;
          out.lLegX = 0.34;
          out.lLegZ = -0.1;
          out.lKneeX = -0.48;
          out.lFootX = 0.14;
          out.rLegX = -0.26;
          out.rKneeX = -0.32;
          out.rFootX = -0.18;
          if (p < wEnd) {
            out.hipsY = -0.28 * windU;
            out.torsoY = -0.36 * windU;
            out.headY = 0.5 * windU;
            out.rArmX = 1.92 * windU;
            out.rArmY = -0.48 * windU;
            out.rArmZ = 0.46;
            out.rForeX = 0.68;
            out.rWristX = -0.25;
            out.lArmX = -0.32;
            out.lArmZ = -0.24;
            out.lForeX = 0.92;
            out.lWristZ = -0.3;
          } else if (p < aEnd) {
            out.squashX = 1.06;
            out.squashY = 0.95;
            out.hipsY = THREE.MathUtils.lerp(-0.28, 0.36, easeStk);
            out.torsoY = THREE.MathUtils.lerp(-0.36, 0.52, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.54;
            out.rArmX = THREE.MathUtils.lerp(1.92, 0.86, easeStk);
            out.rArmY = THREE.MathUtils.lerp(-0.48, 0.82, easeStk);
            out.rArmZ = 0.22;
            out.rForeX = 0.16;
            out.rWristX = 0.44;
            out.lArmX = 0.72;
            out.lArmZ = -0.4;
            out.lForeX = 0.78;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.36, 0.14, recU);
            out.torsoY = THREE.MathUtils.lerp(0.52, 0.18, recU);
            out.rArmX = THREE.MathUtils.lerp(0.86, 0.62, recU);
            out.lArmX = THREE.MathUtils.lerp(0.72, 0.82, recU);
          }
        }
      } else if (weapon === 'KATANA') {
        if (useSorrowStyle) {
          // Sorrow Katana Hit 1: Controlled rising crescent cut from low-right upward with upright spine!
          out.bodyY = -0.02;
          out.torsoX = -0.05;
          out.lLegX = 0.24;
          out.lKneeX = -0.22;
          out.rLegX = -0.22;
          out.rKneeX = -0.18;
          if (p < wEnd) {
            out.hipsY = -0.24 * windU;
            out.torsoY = -0.32 * windU;
            out.headY = 0.48 * windU;
            out.rArmX = 0.32;
            out.rArmY = -0.36 * windU;
            out.rArmZ = 0.42;
            out.rForeX = 0.46;
            out.rWristX = 0.36;
            out.lArmX = 0.48;
            out.lArmZ = 0.24;
            out.lForeX = 0.64;
          } else if (p < aEnd) {
            out.bodyY = 0.04 * Math.sin(strikeU * Math.PI);
            out.hipsY = THREE.MathUtils.lerp(-0.24, 0.3, easeStk);
            out.torsoY = THREE.MathUtils.lerp(-0.32, 0.46, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.55;
            out.rArmX = THREE.MathUtils.lerp(0.32, 2.24, easeStk);
            out.rArmY = THREE.MathUtils.lerp(-0.36, 0.56, easeStk);
            out.rArmZ = 0.24;
            out.rForeX = 0.16;
            out.rWristX = -0.34;
            out.rWristZ = -0.22;
            out.lArmX = -0.22;
            out.lArmZ = -0.48;
            out.lForeX = 0.34;
            out.fingerGripL = 0.2;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.3, 0.1, recU);
            out.torsoY = THREE.MathUtils.lerp(0.46, 0.14, recU);
            out.rArmX = THREE.MathUtils.lerp(2.24, 1.38, recU);
            out.rArmY = THREE.MathUtils.lerp(0.56, 0.16, recU);
            out.rWristX = THREE.MathUtils.lerp(-0.34, 0, recU);
          }
        } else {
          // Rage / Convergence Crimson Wrath Hit 1: Powerful wide horizontal greatsword sweep
          out.bodyY = -0.09;
          out.torsoX = -0.24;
          out.lLegX = 0.38;
          out.lLegZ = -0.1;
          out.lKneeX = -0.5;
          out.lFootX = 0.15;
          out.rLegX = -0.28;
          out.rKneeX = -0.34;
          out.rFootX = -0.2;
          if (p < wEnd) {
            out.hipsY = -0.38 * windU;
            out.torsoY = -0.56 * windU;
            out.headY = 0.78 * windU;
            out.rArmX = 1.24;
            out.rArmY = -0.78 * windU;
            out.rArmZ = 0.54;
            out.rForeX = 0.42;
            out.rWristX = -0.26;
            out.lArmX = 0.72;
            out.lArmZ = 0.34;
            out.lForeX = 0.68;
          } else if (p < aEnd) {
            out.squashX = 1.07;
            out.squashY = 0.94;
            out.hipsY = THREE.MathUtils.lerp(-0.38, 0.44, easeStk);
            out.torsoY = THREE.MathUtils.lerp(-0.56, 0.62, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.5;
            out.rArmX = 1.48;
            out.rArmY = THREE.MathUtils.lerp(-0.78, 1.04, easeStk);
            out.rArmZ = 0.36;
            out.rForeX = 0.14;
            out.rWristX = 0.34;
            out.rWristZ = -0.3;
            out.lArmX = -0.38;
            out.lArmZ = -0.44;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.44, 0.16, recU);
            out.torsoY = THREE.MathUtils.lerp(0.62, 0.2, recU);
            out.rArmX = THREE.MathUtils.lerp(1.48, 0.86, recU);
            out.rArmY = THREE.MathUtils.lerp(1.04, 0.22, recU);
            out.rWristX = THREE.MathUtils.lerp(0.34, 0, recU);
          }
        }
      } else if (weapon === 'GRAVITY_HAMMER') {
        out.bodyY = useSorrowStyle ? -0.06 : -0.12;
        out.torsoX = useSorrowStyle ? -0.1 : -0.24;
        out.lLegX = 0.38;
        out.lLegZ = -0.12;
        out.lKneeX = -0.54;
        out.rLegX = -0.32;
        out.rKneeX = -0.42;
        if (p < wEnd) {
          out.hipsY = -0.42 * windU;
          out.torsoY = -0.62 * windU;
          out.headY = 0.82 * windU;
          out.rArmX = 0.36;
          out.rArmY = -0.72 * windU;
          out.rArmZ = 0.64;
          out.rWristX = -0.28;
          out.lArmX = 0.84;
          out.lArmZ = 0.48;
        } else if (p < aEnd) {
          out.squashX = 1.09;
          out.squashY = 0.92;
          out.hipsY = THREE.MathUtils.lerp(-0.42, 0.5, easeStk);
          out.torsoY = THREE.MathUtils.lerp(-0.62, 0.64, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.48;
          out.rArmX = 1.48;
          out.rArmY = THREE.MathUtils.lerp(-0.72, 1.08, easeStk);
          out.rArmZ = 0.46;
          out.rWristX = 0.32;
          out.lArmX = 1.26;
          out.lArmZ = 0.26;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.5, 0.18, recU);
          out.torsoY = THREE.MathUtils.lerp(0.64, 0.22, recU);
          out.rArmX = THREE.MathUtils.lerp(1.48, 0.72, recU);
          out.lArmX = THREE.MathUtils.lerp(1.26, 0.46, recU);
        }
      } else if (weapon === 'SCYTHE') {
        // Two-handed wide weighted horizontal sweep (Sorrow taller & flowing, Rage low & anchored)
        out.bodyY = useSorrowStyle ? -0.04 : -0.11;
        out.torsoX = useSorrowStyle ? -0.08 : -0.24;
        out.lLegX = 0.36;
        out.lLegZ = -0.1;
        out.lKneeX = useSorrowStyle ? -0.32 : -0.5;
        out.rLegX = -0.3;
        out.rKneeX = useSorrowStyle ? -0.26 : -0.38;
        if (p < wEnd) {
          out.hipsY = -0.4 * windU;
          out.torsoY = -0.56 * windU;
          out.headY = 0.78 * windU;
          out.rArmX = 0.24;
          out.rArmY = -0.68 * windU;
          out.rArmZ = 0.58;
          out.rForeX = 0.46;
          out.rWristX = -0.26;
          out.lArmX = 0.78;
          out.lArmZ = 0.44;
          out.lForeX = 0.68;
        } else if (p < aEnd) {
          out.hipsY = THREE.MathUtils.lerp(-0.4, 0.46, easeStk);
          out.torsoY = THREE.MathUtils.lerp(-0.56, 0.6, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.48;
          out.rArmX = 1.44;
          out.rArmY = THREE.MathUtils.lerp(-0.68, 1.04, easeStk);
          out.rArmZ = 0.52;
          out.rForeX = 0.16;
          out.rWristX = 0.34;
          out.rWristZ = -0.26;
          out.lArmX = 1.18;
          out.lArmY = THREE.MathUtils.lerp(-0.24, 0.52, easeStk);
          out.lArmZ = 0.2;
          out.lForeX = 0.34;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.46, 0.16, recU);
          out.torsoY = THREE.MathUtils.lerp(0.6, 0.2, recU);
          out.rArmX = THREE.MathUtils.lerp(1.44, 0.76, recU);
          out.rArmY = THREE.MathUtils.lerp(1.04, 0.24, recU);
          out.rWristX = THREE.MathUtils.lerp(0.34, 0, recU);
        }
      } else if (useSorrowStyle) {
        // Sorrow Gauntlets Hit 1: Controlled upright right open-palm Ward Strike with centered left guard
        out.bodyY = -0.02;
        out.torsoX = -0.06;
        out.lLegX = 0.22;
        out.lKneeX = -0.22;
        out.rLegX = -0.2;
        out.rKneeX = -0.18;
        if (p < wEnd) {
          out.hipsY = -0.18 * windU;
          out.torsoY = -0.28 * windU;
          out.headY = 0.38 * windU;
          out.rArmX = 0.58;
          out.rForeX = 0.96;
          out.rWristX = 0.58;
          out.lArmX = 0.62;
          out.lArmZ = 0.28;
          out.lForeX = 0.92;
          out.fingerGripL = 0.2;
          out.fingerGripR = 0.18;
        } else if (p < aEnd) {
          out.hipsY = THREE.MathUtils.lerp(-0.18, 0.22, easeStk);
          out.torsoY = THREE.MathUtils.lerp(-0.28, 0.34, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.6;
          out.rArmX = THREE.MathUtils.lerp(0.58, 1.56, easeStk);
          out.rArmY = -0.12;
          out.rForeX = 0.08;
          out.rWristX = 0.72;
          out.lArmX = 0.44;
          out.lArmZ = 0.32;
          out.lForeX = 1.05;
          out.lWristX = 0.42;
          out.fingerGripL = 0.16;
          out.fingerGripR = 0.12;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.22, 0.05, recU);
          out.torsoY = THREE.MathUtils.lerp(0.34, 0.08, recU);
          out.rArmX = THREE.MathUtils.lerp(1.56, 0.52, recU);
          out.rWristX = THREE.MathUtils.lerp(0.72, 0.2, recU);
          out.fingerGripL = 0.22;
          out.fingerGripR = 0.22;
        }
      } else {
        // Rage / Convergence Gauntlets Hit 1: Snappy low-stance lead right jab with left guard high by cheek
        out.bodyY = -0.09;
        out.torsoX = -0.24;
        out.lLegX = 0.34;
        out.lLegZ = -0.1;
        out.lKneeX = -0.46;
        out.lFootX = 0.14;
        out.rLegX = -0.26;
        out.rKneeX = -0.32;
        out.rFootX = -0.2;
        out.fingerGripL = isConv ? 0.3 : 1.26;
        out.fingerGripR = 1.34;
        if (p < wEnd) {
          out.hipsY = -0.26 * windU;
          out.torsoY = -0.36 * windU;
          out.headY = 0.54 * windU;
          out.rArmX = -0.22 * windU;
          out.rArmZ = 0.32;
          out.rForeX = 1.12;
          out.lArmX = 0.96;
          out.lArmZ = 0.16;
          out.lForeX = 1.05;
        } else if (p < aEnd) {
          out.hipsY = THREE.MathUtils.lerp(-0.26, 0.34, easeStk);
          out.torsoY = THREE.MathUtils.lerp(-0.36, 0.46, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.58;
          out.rArmX = THREE.MathUtils.lerp(-0.22, 1.66, easeStk);
          out.rArmY = -0.16;
          out.rArmZ = 0.1;
          out.rForeX = 0.08;
          out.rWristY = -0.28;
          out.lArmX = 0.74;
          out.lArmZ = 0.22;
          out.lForeX = 1.18;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.34, 0.1, recU);
          out.torsoY = THREE.MathUtils.lerp(0.46, 0.14, recU);
          out.rArmX = THREE.MathUtils.lerp(1.66, 0.64, recU);
        }
      }
      if (i.isDashStrike) {
        out.torsoX += lungeLean;
        out.bodyY -= 0.04;
        out.lLegX += 0.14;
        out.rLegX -= 0.14;
      }
      return {blendRate: i.isDashStrike ? 38 : 34};
    }

    case 'ATTACK_2': {
      const dur = Math.max(0.18, i.attackTotal || 0.31);
      const p = THREE.MathUtils.clamp(
        i.attackPhase ?? 1 - Math.min(1, i.attackTimer / dur),
        0,
        1,
      );
      const wEnd = i.attackWindupRatio ?? 0.27;
      const aEnd = i.attackActiveEndRatio ?? 0.56;
      const windU = THREE.MathUtils.clamp(p / Math.max(0.01, wEnd), 0, 1);
      const strikeU = THREE.MathUtils.clamp(
        (p - wEnd) / Math.max(0.01, aEnd - wEnd),
        0,
        1,
      );
      const recU = THREE.MathUtils.clamp(
        (p - aEnd) / Math.max(0.01, 1 - aEnd),
        0,
        1,
      );
      const easeStk = 1 - Math.pow(1 - strikeU, 2.3);
      // Convergence Hit 2 shifts seamlessly into Sorrow's flowing circular redirect!
      const useSorrowStyle = isSorrow || isConv;

      if (weapon === 'SPIRIT_BOW') {
        out.bodyY = useSorrowStyle ? -0.03 : -0.11;
        out.lLegX = 0.34;
        out.lKneeX = useSorrowStyle ? -0.24 : -0.42;
        out.rLegX = -0.28;
        out.rKneeX = -0.3;
        if (p < wEnd) {
          out.hipsY = -0.4;
          out.torsoX = useSorrowStyle ? -0.02 : -0.12;
          out.torsoY = -0.44;
          out.torsoZ = useSorrowStyle ? 0 : -0.12;
          out.headY = 0.8;
          out.lArmX = 1.52;
          out.lArmY = 0.8;
          out.lArmZ = useSorrowStyle ? 0.04 : 0.22;
          out.rArmX = 1.38;
          out.rArmY = -0.26;
          out.rArmZ = 0.56;
          out.rForeX = THREE.MathUtils.lerp(0.65, 1.34, windU);
        } else if (p < aEnd) {
          out.hipsY = -0.32;
          out.torsoX = 0.08 * easeStk;
          out.torsoY = THREE.MathUtils.lerp(-0.44, -0.22, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.92;
          out.lArmX = 1.58;
          out.lArmY = 0.58;
          out.rArmX = THREE.MathUtils.lerp(1.38, 0.7, easeStk);
          out.rArmY = THREE.MathUtils.lerp(-0.26, -0.88, easeStk);
          out.rArmZ = 0.66;
          out.rForeX = THREE.MathUtils.lerp(1.34, 0.28, easeStk);
          out.fingerGripR = 0.24;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.32, -0.18, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.22, -0.14, recU);
          out.headY = THREE.MathUtils.lerp(0.48, 0.32, recU);
          out.lArmX = THREE.MathUtils.lerp(1.58, 1.18, recU);
          out.rArmX = THREE.MathUtils.lerp(0.7, 0.72, recU);
        }
      } else if (weapon === 'TWIN_BLADES') {
        if (useSorrowStyle) {
          // Sorrow / Convergence Hit 2: Flowing left-hand pirouette ribbon cut while right blade trails high
          out.bodyY = -0.02;
          out.torsoX = -0.06;
          out.rLegX = 0.26;
          out.rKneeX = -0.22;
          out.lLegX = -0.22;
          out.lKneeX = -0.18;
          if (p < wEnd) {
            out.hipsY = 0.26 * windU;
            out.torsoY = 0.36 * windU;
            out.headY = -0.48 * windU;
            out.lArmX = 0.84;
            out.lArmY = 0.64 * windU;
            out.lArmZ = -0.48;
            out.lForeX = 0.62;
            out.rArmX = 1.48;
            out.rArmZ = 0.44;
            out.rForeX = 0.36;
          } else if (p < aEnd) {
            out.bodyY = 0.04 * Math.sin(strikeU * Math.PI);
            out.hipsY = THREE.MathUtils.lerp(0.26, -0.38, easeStk);
            out.torsoY = THREE.MathUtils.lerp(0.36, -0.52, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.55;
            out.lArmX = THREE.MathUtils.lerp(0.84, 1.78, easeStk);
            out.lArmY = THREE.MathUtils.lerp(0.64, -0.84, easeStk);
            out.lArmZ = -0.32;
            out.lForeX = 0.14;
            out.lWristX = 0.38;
            out.lWristZ = 0.24;
            out.rArmX = 0.92;
            out.rArmZ = 0.62;
            out.rForeX = 0.42;
          } else {
            out.hipsY = THREE.MathUtils.lerp(-0.38, -0.12, recU);
            out.torsoY = THREE.MathUtils.lerp(-0.52, -0.14, recU);
            out.lArmX = THREE.MathUtils.lerp(1.78, 0.78, recU);
            out.rArmX = THREE.MathUtils.lerp(0.92, 0.68, recU);
          }
        } else {
          // Rage Twin Blades Hit 2: Explosive alternating left cross-rip + angled right follow-through
          out.bodyY = -0.09;
          out.torsoX = -0.26;
          out.rLegX = 0.34;
          out.rLegZ = 0.1;
          out.rKneeX = -0.46;
          out.rFootX = 0.14;
          out.lLegX = -0.26;
          out.lKneeX = -0.32;
          if (p < wEnd) {
            out.hipsY = 0.3 * windU;
            out.torsoY = 0.4 * windU;
            out.headY = -0.52 * windU;
            out.lArmX = 0.62;
            out.lArmY = 0.68 * windU;
            out.lArmZ = -0.5;
            out.lForeX = 0.62;
            out.rArmX = 0.92;
            out.rArmZ = -0.28;
          } else if (p < aEnd) {
            out.hipsY = THREE.MathUtils.lerp(0.3, -0.42, easeStk);
            out.torsoY = THREE.MathUtils.lerp(0.4, -0.56, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.52;
            out.lArmX = THREE.MathUtils.lerp(0.62, 1.84, easeStk);
            out.lArmY = THREE.MathUtils.lerp(0.68, -0.84, easeStk);
            out.lArmZ = -0.32;
            out.lForeX = 0.14;
            out.lWristX = 0.44;
            out.rArmX = 1.42;
            out.rArmZ = 0.56;
            out.rWristX = 0.25;
          } else {
            out.hipsY = THREE.MathUtils.lerp(-0.42, -0.12, recU);
            out.torsoY = THREE.MathUtils.lerp(-0.56, -0.16, recU);
            out.lArmX = THREE.MathUtils.lerp(1.84, 0.74, recU);
            out.rArmX = THREE.MathUtils.lerp(1.42, 0.64, recU);
          }
        }
      } else if (weapon === 'KATANA') {
        if (useSorrowStyle) {
          // Sorrow / Convergence Katana Hit 2: Precise diagonal downward release from lifted blade with smooth hip glide
          out.bodyY = -0.03;
          out.torsoX = -0.07;
          out.rLegX = 0.26;
          out.rKneeX = -0.26;
          out.lLegX = -0.22;
          out.lKneeX = -0.2;
          if (p < wEnd) {
            out.hipsY = 0.28 * windU;
            out.torsoY = 0.36 * windU;
            out.headY = -0.52 * windU;
            out.rArmX = 2.18;
            out.rArmY = 0.56;
            out.rArmZ = -0.24;
            out.rForeX = 0.42;
            out.rWristX = -0.22;
            out.lArmX = 0.62;
            out.lArmZ = -0.32;
          } else if (p < aEnd) {
            out.hipsY = THREE.MathUtils.lerp(0.28, -0.36, easeStk);
            out.torsoY = THREE.MathUtils.lerp(0.36, -0.48, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.56;
            out.rArmX = THREE.MathUtils.lerp(2.18, 0.94, easeStk);
            out.rArmY = THREE.MathUtils.lerp(0.56, -0.82, easeStk);
            out.rArmZ = 0.46;
            out.rForeX = 0.14;
            out.rWristX = 0.42;
            out.rWristZ = 0.26;
            out.lArmX = -0.34;
            out.lArmZ = -0.52;
            out.fingerGripL = 0.18;
          } else {
            out.hipsY = THREE.MathUtils.lerp(-0.36, -0.1, recU);
            out.torsoY = THREE.MathUtils.lerp(-0.48, -0.14, recU);
            out.rArmX = THREE.MathUtils.lerp(0.94, 0.72, recU);
            out.rArmY = THREE.MathUtils.lerp(-0.82, -0.12, recU);
            out.rWristX = THREE.MathUtils.lerp(0.42, 0, recU);
          }
        } else {
          // Rage Crimson Wrath Hit 2: Full-body diagonal greatsword cleave (high-left -> low-right)
          out.bodyY = -0.09;
          out.torsoX = -0.26;
          out.rLegX = 0.38;
          out.rLegZ = 0.1;
          out.rKneeX = -0.5;
          out.rFootX = 0.14;
          out.lLegX = -0.28;
          out.lKneeX = -0.34;
          if (p < wEnd) {
            out.hipsY = 0.38 * windU;
            out.torsoY = 0.52 * windU;
            out.headY = -0.68 * windU;
            out.rArmX = 2.18;
            out.rArmY = 0.76;
            out.rArmZ = -0.22;
            out.rForeX = 0.44;
            out.rWristX = -0.24;
            out.lArmX = 0.84;
          } else if (p < aEnd) {
            out.squashX = 1.07;
            out.squashY = 0.94;
            out.hipsY = THREE.MathUtils.lerp(0.38, -0.46, easeStk);
            out.torsoY = THREE.MathUtils.lerp(0.52, -0.6, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.52;
            out.rArmX = THREE.MathUtils.lerp(2.18, 0.78, easeStk);
            out.rArmY = THREE.MathUtils.lerp(0.76, -0.94, easeStk);
            out.rArmZ = 0.46;
            out.rForeX = 0.14;
            out.rWristX = 0.4;
            out.rWristZ = 0.28;
            out.lArmX = -0.42;
            out.lArmZ = -0.36;
          } else {
            out.hipsY = THREE.MathUtils.lerp(-0.46, -0.12, recU);
            out.torsoY = THREE.MathUtils.lerp(-0.6, -0.16, recU);
            out.rArmX = THREE.MathUtils.lerp(0.78, 0.74, recU);
            out.rArmY = THREE.MathUtils.lerp(-0.94, -0.15, recU);
            out.rWristX = THREE.MathUtils.lerp(0.4, 0, recU);
          }
        }
      } else if (weapon === 'GRAVITY_HAMMER') {
        out.bodyY = useSorrowStyle ? -0.05 : -0.11;
        out.torsoX = useSorrowStyle ? -0.1 : -0.24;
        out.rLegX = 0.38;
        out.rKneeX = -0.5;
        out.lLegX = -0.3;
        if (p < wEnd) {
          out.hipsY = 0.42 * windU;
          out.torsoY = 0.56 * windU;
          out.headY = -0.76 * windU;
          out.rArmX = 1.18;
          out.rArmY = 0.94;
          out.lArmX = 1.06;
        } else if (p < aEnd) {
          out.squashX = 1.08;
          out.squashY = 0.93;
          out.hipsY = THREE.MathUtils.lerp(0.42, -0.46, easeStk);
          out.torsoY = THREE.MathUtils.lerp(0.56, -0.62, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.48;
          out.rArmX = THREE.MathUtils.lerp(1.18, 2.02, easeStk);
          out.rArmY = THREE.MathUtils.lerp(0.94, -0.9, easeStk);
          out.rArmZ = 0.42;
          out.rWristX = 0.28;
          out.lArmX = 1.44;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.46, -0.14, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.62, -0.18, recU);
          out.rArmX = THREE.MathUtils.lerp(2.02, 0.85, recU);
        }
      } else if (weapon === 'SCYTHE') {
        // Opposing rising diagonal reap back across centerline
        out.bodyY = useSorrowStyle ? -0.03 : -0.08;
        out.torsoX = useSorrowStyle ? -0.07 : -0.22;
        out.rLegX = 0.34;
        out.rKneeX = useSorrowStyle ? -0.28 : -0.44;
        out.lLegX = -0.28;
        if (p < wEnd) {
          out.hipsY = 0.38 * windU;
          out.torsoY = 0.52 * windU;
          out.headY = -0.72 * windU;
          out.rArmX = 1.14;
          out.rArmY = 0.88;
          out.rArmZ = -0.26;
          out.rWristX = -0.22;
          out.lArmX = 0.96;
        } else if (p < aEnd) {
          out.hipsY = THREE.MathUtils.lerp(0.38, -0.44, easeStk);
          out.torsoY = THREE.MathUtils.lerp(0.52, -0.58, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.5;
          out.rArmX = THREE.MathUtils.lerp(1.14, 2.06, easeStk);
          out.rArmY = THREE.MathUtils.lerp(0.88, -0.84, easeStk);
          out.rArmZ = 0.44;
          out.rWristX = 0.32;
          out.lArmX = 1.32;
          out.lArmY = -0.32;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.44, -0.12, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.58, -0.16, recU);
          out.rArmX = THREE.MathUtils.lerp(2.06, 0.86, recU);
        }
      } else if (useSorrowStyle) {
        // Sorrow / Convergence Gauntlets Hit 2: Turning defensive circular left palm sweep & counter pulse
        out.bodyY = -0.02;
        out.torsoX = -0.06;
        out.rLegX = 0.24;
        out.rKneeX = -0.24;
        out.lLegX = -0.2;
        out.lKneeX = -0.18;
        if (p < wEnd) {
          out.hipsY = 0.22 * windU;
          out.torsoY = 0.3 * windU;
          out.headY = -0.4 * windU;
          out.lArmX = 0.62;
          out.lArmZ = 0.34;
          out.lForeX = 0.94;
          out.lWristX = 0.54;
          out.rArmX = 0.52;
          out.rArmZ = -0.24;
          out.rForeX = 0.88;
          out.fingerGripL = 0.16;
          out.fingerGripR = isConv ? 0.9 : 0.2;
        } else if (p < aEnd) {
          out.hipsY = THREE.MathUtils.lerp(0.22, -0.28, easeStk);
          out.torsoY = THREE.MathUtils.lerp(0.3, -0.38, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.58;
          out.lArmX = THREE.MathUtils.lerp(0.62, 1.58, easeStk);
          out.lArmY = THREE.MathUtils.lerp(0.36, -0.38, easeStk);
          out.lArmZ = -0.22;
          out.lForeX = 0.1;
          out.lWristX = 0.72;
          out.rArmX = 0.34;
          out.rArmZ = 0.32;
          out.rForeX = 0.94;
          out.fingerGripL = 0.12;
          out.fingerGripR = isConv ? 0.95 : 0.18;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.28, -0.06, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.38, -0.08, recU);
          out.lArmX = THREE.MathUtils.lerp(1.58, 0.48, recU);
          out.lWristX = THREE.MathUtils.lerp(0.72, 0.18, recU);
        }
      } else {
        // Rage Gauntlets Hit 2: Rotating left power cross with full hip-to-shoulder whip!
        out.bodyY = -0.09;
        out.torsoX = -0.28;
        out.rLegX = 0.36;
        out.rLegZ = 0.1;
        out.rKneeX = -0.48;
        out.rFootX = 0.15;
        out.lLegX = -0.28;
        out.lKneeX = -0.34;
        out.lFootX = -0.2;
        out.fingerGripL = 1.34;
        out.fingerGripR = 1.26;
        if (p < wEnd) {
          out.hipsY = 0.32 * windU;
          out.torsoY = 0.42 * windU;
          out.headY = -0.58 * windU;
          out.lArmX = -0.36 * windU;
          out.lArmZ = -0.34;
          out.lForeX = 1.08;
          out.rArmX = 0.92;
          out.rArmZ = -0.14;
          out.rForeX = 0.96;
        } else if (p < aEnd) {
          out.squashX = 1.07;
          out.squashY = 0.94;
          out.hipsY = THREE.MathUtils.lerp(0.32, -0.38, easeStk);
          out.torsoY = THREE.MathUtils.lerp(0.42, -0.5, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.56;
          out.lArmX = THREE.MathUtils.lerp(-0.36, 1.72, easeStk);
          out.lArmY = 0.24;
          out.lArmZ = -0.14;
          out.lForeX = 0.08;
          out.lWristY = 0.3;
          out.rArmX = -0.36;
          out.rArmZ = 0.32;
          out.rForeX = 0.92;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.38, -0.1, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.5, -0.14, recU);
          out.lArmX = THREE.MathUtils.lerp(1.72, 0.56, recU);
        }
      }
      return {blendRate: 34};
    }

    case 'ATTACK_3': {
      const dur = Math.max(0.22, i.attackTotal || 0.38);
      const p = THREE.MathUtils.clamp(
        i.attackPhase ?? 1 - Math.min(1, i.attackTimer / dur),
        0,
        1,
      );
      const wEnd = i.attackWindupRatio ?? 0.31;
      const aEnd = i.attackActiveEndRatio ?? 0.58;
      const windU = THREE.MathUtils.clamp(p / Math.max(0.01, wEnd), 0, 1);
      const strikeU = THREE.MathUtils.clamp(
        (p - wEnd) / Math.max(0.01, aEnd - wEnd),
        0,
        1,
      );
      const recU = THREE.MathUtils.clamp(
        (p - aEnd) / Math.max(0.01, 1 - aEnd),
        0,
        1,
      );
      const easeStk = 1 - Math.pow(1 - strikeU, 2.3);

      if (weapon === 'SPIRIT_BOW') {
        if (p < wEnd) {
          out.bodyY = isSorrow ? -0.04 : 0.08 * windU;
          out.hipsY = -0.46;
          out.torsoX = isSorrow ? -0.02 : -0.1;
          out.torsoY = -0.46;
          out.torsoZ = isSorrow ? 0 : -0.18 * windU;
          out.headY = 0.88;
          out.lLegX = 0.36;
          out.lKneeX = -0.42;
          out.rLegX = -0.32;
          out.rKneeX = -0.34;
          out.lArmX = 1.56;
          out.lArmY = 0.86;
          out.lArmZ = isSorrow ? 0.04 : 0.34;
          out.rArmX = 1.44;
          out.rArmY = -0.28;
          out.rArmZ = 0.6;
          out.rForeX = THREE.MathUtils.lerp(0.76, 1.38, windU);
        } else if (p < aEnd) {
          out.bodyY = isSorrow ? 0.0 : 0.14 * Math.sin(strikeU * Math.PI);
          out.squashY = 1.06;
          out.hipsY = -0.34;
          out.torsoX = 0.14 * easeStk;
          out.torsoY = THREE.MathUtils.lerp(-0.46, -0.22, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.92;
          out.lArmX = 1.66;
          out.lArmY = 0.56;
          out.lArmZ = isSorrow ? -0.04 : 0.24;
          out.rArmX = THREE.MathUtils.lerp(1.44, 0.56, easeStk);
          out.rArmY = THREE.MathUtils.lerp(-0.28, -0.98, easeStk);
          out.rArmZ = 0.76;
          out.rForeX = THREE.MathUtils.lerp(1.38, 0.2, easeStk);
          out.fingerGripR = 0.18;
        } else {
          out.hipsY = THREE.MathUtils.lerp(-0.34, -0.16, recU);
          out.torsoX = THREE.MathUtils.lerp(0.14, -0.04, recU);
          out.torsoY = THREE.MathUtils.lerp(-0.22, -0.12, recU);
          out.headY = THREE.MathUtils.lerp(0.46, 0.22, recU);
          out.lArmX = THREE.MathUtils.lerp(1.66, 0.76, recU);
          out.rArmX = THREE.MathUtils.lerp(0.56, 0.26, recU);
          out.rArmY = THREE.MathUtils.lerp(-0.98, 0, recU);
        }
      } else if (weapon === 'TWIN_BLADES') {
        if (isSorrow) {
          // Sorrow Twin Blades Finisher 3: Light graceful dancer spin-flourish + soft composed landing
          if (p < wEnd) {
            out.bodyY = -0.05 * windU;
            out.hipsY = -0.35 * windU;
            out.torsoX = -0.08;
            out.torsoY = -0.45 * windU;
            out.lArmX = 1.05;
            out.lArmZ = 0.48;
            out.lForeX = 0.82;
            out.rArmX = 1.05;
            out.rArmZ = -0.48;
            out.rForeX = 0.82;
            out.lKneeX = -0.34;
            out.rKneeX = -0.34;
          } else if (p < aEnd) {
            out.bodyY = 0.18 * Math.sin(strikeU * Math.PI);
            out.squashY = 1.07;
            out.hipsY = THREE.MathUtils.lerp(-0.35, 0.65, easeStk);
            out.torsoX = -0.1;
            out.torsoY = THREE.MathUtils.lerp(-0.45, 0.82, easeStk);
            out.lArmX = 1.62;
            out.lArmY = -0.78;
            out.lArmZ = -0.74;
            out.lForeX = 0.12;
            out.lWristX = 0.32;
            out.rArmX = 1.62;
            out.rArmY = 0.78;
            out.rArmZ = 0.74;
            out.rForeX = 0.12;
            out.rWristX = 0.32;
            out.lKneeX = -0.42;
            out.rKneeX = -0.26;
          } else {
            out.bodyY = THREE.MathUtils.lerp(0.04, 0, recU);
            out.hipsY = THREE.MathUtils.lerp(0.65, 0.08, recU);
            out.torsoY = THREE.MathUtils.lerp(0.82, 0.08, recU);
            out.lArmX = THREE.MathUtils.lerp(1.62, 0.56, recU);
            out.rArmX = THREE.MathUtils.lerp(1.62, 0.56, recU);
          }
        } else {
          // Rage / Convergence Twin Blades Finisher 3: Explosive airborne scissor-spin whirlwind!
          if (p < wEnd) {
            out.bodyY = -0.12 * windU;
            out.hipsY = -0.38 * windU;
            out.torsoX = -0.26;
            out.torsoY = -0.48 * windU;
            out.lArmX = 1.1;
            out.lArmZ = 0.54;
            out.lForeX = 0.94;
            out.rArmX = 1.1;
            out.rArmZ = -0.54;
            out.rForeX = 0.94;
            out.lKneeX = -0.54;
            out.rKneeX = -0.54;
          } else if (p < aEnd) {
            out.bodyY = 0.24 * Math.sin(strikeU * Math.PI);
            out.squashY = 1.1;
            out.hipsY = THREE.MathUtils.lerp(-0.38, 0.62, easeStk);
            out.torsoX = -0.28;
            out.torsoY = THREE.MathUtils.lerp(-0.48, 0.76, easeStk);
            out.lArmX = 1.74;
            out.lArmY = -0.72;
            out.lArmZ = -0.68;
            out.lForeX = 0.12;
            out.lWristX = 0.4;
            out.rArmX = 1.74;
            out.rArmY = 0.72;
            out.rArmZ = 0.68;
            out.rForeX = 0.12;
            out.rWristX = 0.4;
            out.lKneeX = -0.58;
            out.rKneeX = -0.58;
          } else {
            out.bodyY = THREE.MathUtils.lerp(0.06, -0.04, recU);
            out.hipsY = THREE.MathUtils.lerp(0.62, 0, recU);
            out.torsoY = THREE.MathUtils.lerp(0.76, 0, recU);
            out.lArmX = THREE.MathUtils.lerp(1.74, 0.44, recU);
            out.rArmX = THREE.MathUtils.lerp(1.74, 0.44, recU);
          }
        }
      } else if (weapon === 'KATANA') {
        if (isSorrow) {
          // Sorrow Katana Finisher 3: Flowing circular horizon sweep with upright pivot & poised zanshin
          if (p < wEnd) {
            out.bodyY = -0.04;
            out.hipsY = -0.44 * windU;
            out.torsoX = -0.06;
            out.torsoY = -0.52 * windU;
            out.headY = 0.78 * windU;
            out.rArmX = 1.44;
            out.rArmY = -0.76 * windU;
            out.rArmZ = 0.48;
            out.rForeX = 0.34;
            out.lArmX = 0.78;
            out.lArmZ = 0.34;
          } else if (p < aEnd) {
            out.bodyY = 0.04 * Math.sin(strikeU * Math.PI);
            out.hipsY = THREE.MathUtils.lerp(-0.44, 0.56, easeStk);
            out.torsoX = -0.1;
            out.torsoY = THREE.MathUtils.lerp(-0.52, 0.72, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.52;
            out.rArmX = 1.56;
            out.rArmY = THREE.MathUtils.lerp(-0.76, 1.08, easeStk);
            out.rArmZ = 0.36;
            out.rForeX = 0.12;
            out.rWristX = 0.44;
            out.rWristZ = -0.34;
            out.lArmX = -0.26;
            out.lArmZ = -0.58;
            out.lLegX = 0.34;
            out.lKneeX = -0.32;
            out.rLegX = -0.28;
            out.fingerGripL = 0.16;
          } else {
            out.hipsY = THREE.MathUtils.lerp(0.56, 0.1, recU);
            out.torsoY = THREE.MathUtils.lerp(0.72, 0.12, recU);
            out.rArmX = THREE.MathUtils.lerp(1.56, 0.88, recU);
            out.rArmY = THREE.MathUtils.lerp(1.08, 0.16, recU);
            out.rWristX = THREE.MathUtils.lerp(0.44, 0, recU);
          }
        } else {
          // Rage / Convergence Crimson Wrath Finisher 3: Monumental rotating finishing cleave
          if (p < wEnd) {
            out.bodyY = 0.08 * windU;
            out.hipsY = -0.44 * windU;
            out.torsoX = 0.12 * windU;
            out.torsoY = -0.58 * windU;
            out.rArmX = 2.66 * windU;
            out.rArmZ = 0.22;
            out.rForeX = 0.52;
            out.rWristX = -0.28;
            out.lArmX = 2.15 * windU;
            out.lArmZ = 0.34;
            out.lForeX = 0.54;
          } else if (p < aEnd) {
            out.bodyY = -0.14;
            out.squashY = 0.88;
            out.squashX = 1.1;
            out.hipsY = THREE.MathUtils.lerp(-0.44, 0.52, easeStk);
            out.torsoX = -0.44;
            out.torsoY = THREE.MathUtils.lerp(-0.58, 0.68, easeStk);
            out.headY = -(out.hipsY + out.torsoY) * 0.52;
            out.rArmX = THREE.MathUtils.lerp(2.66, 0.68, easeStk);
            out.rArmY = THREE.MathUtils.lerp(-0.24, 0.92, easeStk);
            out.rForeX = 0.12;
            out.rWristX = 0.48;
            out.lArmX = -0.42;
            out.lArmZ = -0.46;
            out.lLegX = 0.46;
            out.lKneeX = -0.6;
            out.lFootX = 0.16;
            out.rLegX = -0.34;
            out.rFootX = -0.24;
          } else {
            out.bodyY = THREE.MathUtils.lerp(-0.14, -0.04, recU);
            out.hipsY = THREE.MathUtils.lerp(0.52, 0.1, recU);
            out.torsoX = THREE.MathUtils.lerp(-0.44, -0.08, recU);
            out.torsoY = THREE.MathUtils.lerp(0.68, 0.1, recU);
            out.rArmX = THREE.MathUtils.lerp(0.68, 0.54, recU);
            out.rWristX = THREE.MathUtils.lerp(0.48, 0, recU);
            out.lLegX = THREE.MathUtils.lerp(0.46, 0.1, recU);
          }
        }
      } else if (weapon === 'GRAVITY_HAMMER') {
        if (p < wEnd) {
          out.bodyY = 0.14 * windU;
          out.squashY = 1 + 0.08 * windU;
          out.torsoX = 0.22 * windU;
          out.rArmX = 2.68 * windU;
          out.rForeX = 0.5;
          out.rWristX = -0.24;
          out.lArmX = 2.48 * windU;
          out.lArmZ = 0.28;
          out.lKneeX = -0.52;
          out.rKneeX = -0.48;
        } else if (p < aEnd) {
          out.bodyY = -0.2;
          out.squashY = 0.85;
          out.squashX = 1.14;
          out.squashZ = 1.14;
          out.torsoX = THREE.MathUtils.lerp(0.1, -0.58, easeStk);
          out.headX = 0.22;
          out.rArmX = THREE.MathUtils.lerp(2.68, 0.72, easeStk);
          out.rForeX = 0.1;
          out.rWristX = 0.46;
          out.lArmX = THREE.MathUtils.lerp(2.48, 0.74, easeStk);
          out.lArmZ = 0.22;
          out.lLegX = 0.42;
          out.lKneeX = -0.78;
          out.rLegX = -0.32;
        } else {
          out.bodyY = THREE.MathUtils.lerp(-0.2, -0.04, recU);
          out.squashY = THREE.MathUtils.lerp(0.87, 1.0, recU);
          out.torsoX = THREE.MathUtils.lerp(-0.58, -0.08, recU);
          out.rArmX = THREE.MathUtils.lerp(0.72, 0.46, recU);
          out.rWristX = THREE.MathUtils.lerp(0.46, 0, recU);
          out.lArmX = THREE.MathUtils.lerp(0.74, 0.26, recU);
        }
      } else if (weapon === 'SCYTHE') {
        // Controlled full-body circular harvest finisher with heavy weighted deceleration
        if (p < wEnd) {
          out.bodyY = isSorrow ? -0.05 : -0.11;
          out.hipsY = -0.48 * windU;
          out.torsoX = isSorrow ? -0.08 : -0.22;
          out.torsoY = -0.64 * windU;
          out.rArmX = 0.42;
          out.rArmZ = 0.64;
          out.rWristX = -0.26;
          out.lArmX = 0.82;
          out.lKneeX = -0.48;
        } else if (p < aEnd) {
          out.bodyY = (isSorrow ? 0.08 : 0.14) * Math.sin(strikeU * Math.PI);
          out.squashY = strikeU > 0.55 ? 0.92 : 1.08;
          out.hipsY = THREE.MathUtils.lerp(-0.48, 0.62, easeStk);
          out.torsoX = isSorrow ? -0.14 : -0.34;
          out.torsoY = THREE.MathUtils.lerp(-0.64, 0.8, easeStk);
          out.headY = -(out.hipsY + out.torsoY) * 0.48;
          out.rArmX = 1.62;
          out.rArmY = THREE.MathUtils.lerp(-0.78, 1.18, easeStk);
          out.rArmZ = 0.64;
          out.rWristX = 0.36;
          out.rWristZ = -0.28;
          out.lArmX = 1.34;
          out.lArmY = 0.44;
          out.lLegX = 0.4;
          out.lKneeX = -0.52;
        } else {
          out.hipsY = THREE.MathUtils.lerp(0.62, 0.12, recU);
          out.torsoX = THREE.MathUtils.lerp(-0.3, -0.1, recU);
          out.torsoY = THREE.MathUtils.lerp(0.8, 0.14, recU);
          out.rArmX = THREE.MathUtils.lerp(1.62, 0.58, recU);
          out.rWristX = THREE.MathUtils.lerp(0.36, 0, recU);
          out.lArmX = THREE.MathUtils.lerp(1.34, 0.38, recU);
        }
      } else if (isSorrow) {
        // Sorrow Gauntlets Finisher 3: Flowing centered Spirit Release — graceful twin open-palm wave!
        if (p < wEnd) {
          out.bodyY = -0.04;
          out.torsoX = -0.06;
          out.lArmX = 0.94;
          out.lArmZ = 0.3;
          out.lForeX = 1.06;
          out.lWristX = 0.52;
          out.rArmX = 0.94;
          out.rArmZ = -0.3;
          out.rForeX = 1.06;
          out.rWristX = 0.52;
          out.fingerGripL = 0.18;
          out.fingerGripR = 0.18;
        } else if (p < aEnd) {
          out.bodyY = 0.08 * Math.sin(strikeU * Math.PI);
          out.torsoX = -0.12;
          out.lArmX = 1.56;
          out.lArmZ = -0.24;
          out.lForeX = 0.08;
          out.lWristX = 0.74;
          out.rArmX = 1.56;
          out.rArmZ = 0.24;
          out.rForeX = 0.08;
          out.rWristX = 0.74;
          out.lLegX = 0.28;
          out.lKneeX = -0.28;
          out.rLegX = -0.24;
          out.fingerGripL = 0.1;
          out.fingerGripR = 0.1;
        } else {
          out.torsoX = THREE.MathUtils.lerp(-0.12, -0.04, recU);
          out.lArmX = THREE.MathUtils.lerp(1.56, 0.36, recU);
          out.lWristX = THREE.MathUtils.lerp(0.74, 0.16, recU);
          out.rArmX = THREE.MathUtils.lerp(1.56, 0.36, recU);
          out.rWristX = THREE.MathUtils.lerp(0.74, 0.16, recU);
        }
      } else {
        // Rage / Convergence Gauntlets Finisher 3: Deep dip -> explosive rising dragon uppercut!
        out.fingerGripR = 1.35;
        out.fingerGripL = isConv ? 0.22 : 1.24;
        if (p < wEnd) {
          out.bodyY = -0.15 * windU;
          out.squashY = 0.9;
          out.squashX = 1.08;
          out.hipsY = -0.32 * windU;
          out.torsoX = -0.34;
          out.torsoY = -0.36 * windU;
          out.rArmX = -0.45 * windU;
          out.rArmZ = 0.32;
          out.rForeX = 1.18;
          out.lLegX = 0.34;
          out.lKneeX = -0.6;
          out.rLegX = -0.28;
          out.rKneeX = -0.52;
        } else if (p < aEnd) {
          out.bodyY = 0.28 * Math.sin(strikeU * Math.PI * 0.85);
          out.squashY = 1.12;
          out.squashX = 0.94;
          out.squashZ = 0.94;
          out.hipsY = THREE.MathUtils.lerp(-0.32, 0.32, easeStk);
          out.torsoX = 0.18 * easeStk;
          out.torsoY = THREE.MathUtils.lerp(-0.36, 0.34, easeStk);
          out.headX = 0.16;
          out.rArmX = THREE.MathUtils.lerp(-0.45, 2.55, easeStk);
          out.rArmZ = 0.2;
          out.rForeX = 0.32;
          out.rWristY = 0.45;
          // In Convergence, left open palm arcs smoothly downward in graceful counter-harmony
          out.lArmX = isConv ? 0.82 : -0.48;
          out.lArmZ = isConv ? -0.68 : -0.34;
          out.lWristX = isConv ? 0.58 : 0;
          out.lLegX = 0.44;
          out.lKneeX = -0.72;
          out.lFootX = -0.26;
          out.rLegX = -0.2;
          out.rFootX = -0.22;
        } else {
          out.bodyY = THREE.MathUtils.lerp(0.12, -0.04, recU);
          out.hipsY = THREE.MathUtils.lerp(0.32, 0, recU);
          out.torsoX = THREE.MathUtils.lerp(0.18, -0.08, recU);
          out.torsoY = THREE.MathUtils.lerp(0.34, 0, recU);
          out.rArmX = THREE.MathUtils.lerp(2.55, 0.54, recU);
        }
      }
      return {blendRate: 34};
    }

    // -----------------------------------------------------------------------
    // DODGE, JUMP, LAND, INTERACT, BRAKE (Anatomically Verified Signs!)
    // -----------------------------------------------------------------------
    case 'DODGE': {
      if (isSorrow) {
        // Silent Tide: sleek gliding side-slip pirouette with sweeping arms
        out.bodyY = -0.05;
        out.hipsY = 0.46;
        out.torsoX = -0.2;
        out.torsoY = 0.32;
        out.torsoZ = bankZ;
        out.headY = -0.64;
        out.lArmX = -0.45;
        out.lArmZ = -0.44;
        out.lForeX = 0.26;
        out.rArmX = 0.62;
        out.rArmZ = 0.36;
        out.rForeX = 0.44;
        out.lLegX = 0.44;
        out.lKneeX = -0.46;
        out.rLegX = -0.42;
        out.rKneeX = -0.28;
        out.fingerGripL = 0.18;
        out.fingerGripR = 0.18;
      } else {
        // Bloodrush: explosive low forward-driving burst
        out.bodyY = -0.16;
        out.squashY = 0.9;
        out.squashZ = 1.1;
        out.torsoX = -0.5;
        out.torsoZ = bankZ;
        out.headX = 0.34;
        out.lArmX = -0.66;
        out.lArmZ = -0.28;
        out.lForeX = 0.42;
        out.rArmX = 0.82;
        out.rArmZ = 0.2;
        out.rForeX = 0.68;
        out.lLegX = 0.52;
        out.lKneeX = -0.76;
        out.rLegX = -0.54;
        out.rKneeX = -0.36;
        out.fingerGripL = 1.25;
        out.fingerGripR = 1.28;
      }
      return {blendRate: 30};
    }

    case 'JUMP': {
      const rising = i.velY > 0;
      out.squashY = rising ? 1.09 : 0.96;
      out.squashX = rising ? 0.94 : 1.03;
      out.squashZ = rising ? 0.94 : 1.03;
      out.torsoX = rising ? 0.08 : -0.16;
      out.lArmX = rising ? 1.1 : 0.62;
      out.lArmZ = -0.38;
      out.lForeX = 0.45;
      out.rArmX = rising ? 0.95 : 0.52;
      out.rArmZ = 0.38;
      out.rForeX = 0.45;
      out.lLegX = 0.48;
      out.lKneeX = -0.92;
      out.lFootX = -0.26;
      out.rLegX = -0.18;
      out.rKneeX = -0.54;
      out.rFootX = -0.22;
      return {blendRate: 20};
    }

    case 'LAND': {
      const p = Math.min(1, i.landTimer / 0.18);
      out.bodyY = -0.15 * p;
      out.squashY = 1 - 0.12 * p;
      out.squashX = 1 + 0.08 * p;
      out.squashZ = 1 + 0.08 * p;
      out.torsoX = -0.26 * p;
      out.headX = 0.16 * p;
      out.lLegX = 0.3 * p;
      out.lKneeX = -0.66 * p;
      out.lFootX = 0.2 * p;
      out.rLegX = 0.26 * p;
      out.rKneeX = -0.62 * p;
      out.rFootX = 0.2 * p;
      out.lArmX = -0.32 * p;
      out.lArmZ = -0.34;
      out.rArmX = -0.32 * p;
      out.rArmZ = 0.34;
      return {blendRate: 28};
    }

    case 'INTERACT': {
      if (isSorrow) {
        // Compassionate open-palm lean toward survivor, shrine, or flower
        applySorrowOpenPalmsPose(out, t);
        out.bodyY = -0.07;
        out.torsoX = -0.22;
        out.headX = -0.12;
        out.lLegX = 0.22;
        out.lKneeX = -0.36;
        out.rLegX = -0.16;
        out.rKneeX = -0.24;
      } else if (isConv) {
        applyConvergenceBalancedPose(out, t);
        out.bodyY = -0.06;
        out.torsoX = -0.18;
        out.rArmX = 0.96;
        out.rForeX = 0.36;
        out.fingerGripR = 0.25;
      } else {
        // Decisive grounded vanguard reach
        out.bodyY = -0.1;
        out.torsoX = -0.3;
        out.headX = -0.12;
        out.lArmX = 0.36;
        out.lArmZ = -0.18;
        out.lForeX = 0.56;
        out.rArmX = 1.06;
        out.rArmZ = 0.08;
        out.rForeX = 0.34;
        out.lLegX = 0.28;
        out.lKneeX = -0.48;
        out.rLegX = -0.18;
        out.rKneeX = -0.32;
        out.fingerGripL = 0.9;
        out.fingerGripR = 0.35;
      }
      return {blendRate: 14};
    }

    case 'BRAKE': {
      // Crisp foot-planted deceleration leaning slightly back against forward momentum
      out.bodyY = -0.08;
      out.hipsY = isSorrow ? 0.22 : -0.18;
      out.torsoX = 0.15;
      out.torsoZ = bankZ;
      out.headX = -0.08;
      out.lLegX = 0.36;
      out.lKneeX = -0.42;
      out.lFootX = 0.24;
      out.rLegX = -0.28;
      out.rKneeX = -0.34;
      out.rFootX = -0.18;
      out.lArmX = -0.32;
      out.lArmZ = -0.38;
      out.lForeX = 0.42;
      out.rArmX = 0.34;
      out.rArmZ = 0.36;
      out.rForeX = 0.56;
      return {blendRate: 22};
    }

    // -----------------------------------------------------------------------
    // VELOCITY-SYNCHRONIZED LOCOMOTION (Zero Foot-Sliding + Manifestation Style)
    // -----------------------------------------------------------------------
    case 'WALK':
    case 'RUN':
    case 'SPRINT': {
      const isSprint = state === 'SPRINT';
      const isWalk = state === 'WALK';
      const spdClamped = THREE.MathUtils.clamp(i.speedRatio, 0.15, 1.38);
      // Distance-integrated phase synchronized directly with actual ground velocity
      const phase =
        i.stridePhase !== undefined
          ? i.stridePhase
          : t * (isSprint ? 15.5 : isWalk ? 7.8 : 11.2);
      const stride = isSprint
        ? 0.84
        : isWalk
          ? 0.42 * Math.max(0.55, spdClamped)
          : 0.68 * Math.min(1.08, Math.max(0.45, spdClamped));

      const sL = Math.sin(phase);
      const sR = Math.sin(phase + Math.PI);
      const cL = Math.cos(phase);
      const cR = Math.cos(phase + Math.PI);

      // Anatomically accurate leg swing & backward knee bend (kneeX <= -0.06) + ankle roll
      out.lLegX = sL * stride;
      out.rLegX = sR * stride;
      // Knee bends deeply during swing-through (when foot lifts behind -> swings forward)
      out.lKneeX = -Math.max(0.08, (-cL * 0.55 + 0.45) * stride * 1.18);
      out.rKneeX = -Math.max(0.08, (-cR * 0.55 + 0.45) * stride * 1.18);
      // Toe lifts on heel-strike (sL > 0) and pushes off behind (sL < 0)
      out.lFootX = sL * stride * 0.34;
      out.rFootX = sR * stride * 0.34;

      // Ground-contact vertical bounce: lowest at mid-stride, lifted smoothly on push-off
      const strideDrop = (1 - Math.cos(stride * 0.65)) * 0.32;
      const styleCenterDrop = isRage ? -0.055 : isSorrow ? 0.0 : -0.025;
      out.bodyY =
        Math.abs(sL) * (isSprint ? 0.068 : isSorrow ? 0.036 : 0.05) -
        strideDrop +
        styleCenterDrop;

      // Forward body lean (negative torsoX) reacting naturally to acceleration & manifestation
      const accelLean = THREE.MathUtils.clamp(-i.accelDot * 0.085, -0.14, 0.08);
      const baseLean = isSprint
        ? isSorrow
          ? -0.18
          : isConv
            ? -0.26
            : -0.36
        : isWalk
          ? isSorrow
            ? -0.025
            : isConv
              ? -0.055
              : -0.1
          : isRage
            ? -0.24
            : isSorrow
              ? -0.06
              : -0.14;
      out.torsoX = baseLean + accelLean;
      out.hipsY = -cL * (isRage ? 0.17 : isSorrow ? 0.09 : 0.13);
      out.torsoY = cL * (isRage ? 0.24 : isSorrow ? 0.11 : 0.17);
      out.torsoZ = bankZ;
      out.hipsZ = bankZ * 0.35;
      out.headX = -out.torsoX * 0.58;
      out.headZ = -bankZ * 0.42;

      const armAmp = stride * (isSprint ? 1.02 : isSorrow ? 0.72 : 0.9);
      out.lArmX = sR * armAmp + (isRage ? 0.22 : 0.06);
      out.lArmZ = isRage ? -0.22 : -0.15;
      out.lForeX = isSprint ? 0.92 : isRage ? 0.68 : 0.38;
      out.rArmX = sL * armAmp + (isRage ? 0.22 : 0.06);
      out.rArmZ = isRage ? 0.22 : 0.15;
      out.rForeX = isSprint ? 0.92 : isRage ? 0.72 : 0.38;

      applyLocomotionWeaponCarriage(out, weapon, isRage, isSorrow, sL, sR, armAmp);
      return {blendRate: 22};
    }

    case 'EXHAUSTED': {
      const pant = Math.sin(t * 5.2);
      out.bodyY = -0.07 + pant * 0.014;
      out.torsoX = -0.24 + pant * 0.025;
      out.headX = -0.14 - pant * 0.03;
      out.chestY = pant * 0.015;
      out.lArmX = 0.42;
      out.lArmZ = 0.16;
      out.lForeX = 0.85;
      out.rArmX = 0.18;
      out.rArmZ = 0.18;
      out.rForeX = 0.42;
      out.lLegX = 0.16;
      out.lKneeX = -0.34;
      out.rLegX = -0.14;
      out.rKneeX = -0.28;
      out.fingerGripL = 0.55;
      out.fingerGripR = 0.35;
      return {blendRate: 10};
    }

    // -----------------------------------------------------------------------
    // DISTINCTIVE PER-(MANIFESTATION x WEAPON) IDLE & COMBAT READY STANCES
    // Visually distinguishable immediately even without color effects!
    // -----------------------------------------------------------------------
    case 'COMBAT_IDLE':
    case 'IDLE':
    default: {
      const combatReady = state === 'COMBAT_IDLE';
      const breath = Math.sin(t * (isSorrow ? 1.85 : isRage ? 2.45 : 2.1));
      const subtleShift = Math.sin(t * 1.15);

      if (isSorrow) {
        // SORROW — The Silent Tide: Tall, calm, graceful upright readiness (never weak or trembling!)
        out.bodyY = breath * 0.012;
        out.hipsY = combatReady ? -0.18 : -0.08;
        out.torsoX = (combatReady ? -0.04 : -0.02) + breath * 0.01;
        out.torsoY = combatReady ? -0.1 : -0.04;
        out.chestY = breath * 0.009;
        out.headX = combatReady ? 0.02 : -0.02 + breath * 0.014;
        out.headY = combatReady ? 0.24 : subtleShift * 0.07;
        out.headZ = -0.025;
        out.lLegX = combatReady ? 0.12 : 0.06;
        out.lLegZ = -0.05;
        out.lKneeX = combatReady ? -0.14 : -0.08;
        out.rLegX = combatReady ? -0.12 : -0.05;
        out.rLegZ = 0.05;
        out.rKneeX = combatReady ? -0.12 : -0.08;

        if (weapon === 'KATANA') {
          // Calm sword-ready stance (Silent Mercy held gracefully forward-poised)
          out.rArmX = (combatReady ? 0.64 : 0.34) + breath * 0.02;
          out.rArmY = combatReady ? 0.18 : 0.06;
          out.rArmZ = 0.24;
          out.rForeX = combatReady ? 0.72 : 0.46;
          out.rWristX = combatReady ? -0.18 : 0.08;
          out.lArmX = combatReady ? 0.44 : 0.22;
          out.lArmZ = combatReady ? 0.18 : -0.14;
          out.lForeX = combatReady ? 0.68 : 0.38;
          out.fingerGripL = 0.22;
          out.fingerGripR = 1.18;
        } else if (weapon === 'TWIN_BLADES') {
          // Poised dual-dancer guard: right blade poised forward-high, left blade balanced low-back
          out.rArmX = 0.76 + breath * 0.025;
          out.rArmZ = 0.26;
          out.rForeX = 0.68;
          out.rWristX = -0.16;
          out.lArmX = -0.16 - breath * 0.02;
          out.lArmZ = -0.34;
          out.lForeX = 0.56;
          out.fingerGripL = 1.16;
          out.fingerGripR = 1.16;
        } else if (weapon === 'SCYTHE') {
          // Ceremonial tall upright polearm balance
          out.rArmX = 0.52 + breath * 0.02;
          out.rArmZ = 0.28;
          out.rForeX = 0.66;
          out.rWristX = -0.24;
          out.lArmX = 0.68;
          out.lArmZ = 0.3;
          out.lForeX = 0.78;
          out.fingerGripL = 1.15;
          out.fingerGripR = 1.18;
        } else if (weapon === 'SPIRIT_BOW') {
          // Calm kyudo-inspired archer readiness
          out.hipsY = -0.26;
          out.torsoY = -0.18;
          out.headY = 0.4;
          out.lArmX = (combatReady ? 0.92 : 0.46) + breath * 0.02;
          out.lArmY = combatReady ? 0.42 : 0.18;
          out.lArmZ = -0.12;
          out.lForeX = 0.22;
          out.rArmX = combatReady ? 0.56 : 0.22;
          out.rArmZ = 0.24;
          out.rForeX = combatReady ? 0.68 : 0.36;
          out.fingerGripL = 1.1;
          out.fingerGripR = 0.26;
        } else if (weapon === 'GRAVITY_HAMMER') {
          // Composed grounded celestial hammer poise
          out.rArmX = 0.44 + breath * 0.02;
          out.rArmZ = 0.3;
          out.rForeX = 0.46;
          out.rWristX = -0.22;
          out.lArmX = 0.58;
          out.lArmZ = 0.26;
          out.lForeX = 0.66;
          out.fingerGripL = 1.2;
          out.fingerGripR = 1.25;
        } else {
          // Sorrow Gauntlets: Open-palm martial serenity (right palm forward, left hand calm by heart)
          out.rArmX = (combatReady ? 0.72 : 0.28) + breath * 0.02;
          out.rArmZ = 0.18;
          out.rForeX = combatReady ? 0.64 : 0.42;
          out.rWristX = combatReady ? 0.52 : 0.2;
          out.lArmX = combatReady ? 0.56 : 0.22;
          out.lArmZ = combatReady ? 0.28 : -0.14;
          out.lForeX = combatReady ? 0.92 : 0.36;
          out.lWristX = combatReady ? 0.38 : 0.14;
          out.fingerGripL = 0.2;
          out.fingerGripR = 0.18;
        }
      } else if (isConv) {
        // CONVERGENCE — The Harmony of Souls: Centered, balanced, composed readiness
        out.bodyY = -0.025 + breath * 0.014;
        out.hipsY = combatReady ? -0.16 : -0.06;
        out.torsoX = (combatReady ? -0.09 : -0.05) + breath * 0.01;
        out.torsoY = combatReady ? -0.08 : -0.03;
        out.chestY = breath * 0.01;
        out.headY = combatReady ? 0.2 : subtleShift * 0.05;
        out.lLegX = combatReady ? 0.16 : 0.08;
        out.lLegZ = -0.08;
        out.lKneeX = combatReady ? -0.22 : -0.12;
        out.rLegX = combatReady ? -0.14 : -0.08;
        out.rLegZ = 0.08;
        out.rKneeX = combatReady ? -0.18 : -0.12;

        if (weapon === 'KATANA') {
          out.rArmX = 0.64 + breath * 0.02;
          out.rArmZ = 0.28;
          out.rForeX = 0.62;
          out.rWristX = -0.16;
          out.lArmX = 0.52;
          out.lArmZ = -0.16;
          out.lForeX = 0.68;
          out.lWristX = 0.34;
          out.fingerGripL = 0.24;
          out.fingerGripR = 1.24;
        } else if (weapon === 'TWIN_BLADES') {
          out.lArmX = 0.68 + breath * 0.025;
          out.lArmZ = -0.28;
          out.lForeX = 0.68;
          out.rArmX = 0.68 - breath * 0.025;
          out.rArmZ = 0.28;
          out.rForeX = 0.68;
          out.fingerGripL = 1.22;
          out.fingerGripR = 1.22;
        } else if (weapon === 'SCYTHE') {
          out.rArmX = 0.48 + breath * 0.02;
          out.rArmZ = 0.36;
          out.rForeX = 0.58;
          out.lArmX = 0.66;
          out.lArmZ = 0.28;
          out.lForeX = 0.72;
          out.fingerGripL = 1.22;
          out.fingerGripR = 1.24;
        } else if (weapon === 'SPIRIT_BOW') {
          out.hipsY = -0.32;
          out.torsoY = -0.2;
          out.headY = 0.48;
          out.lArmX = 1.02 + breath * 0.02;
          out.lArmY = 0.48;
          out.lForeX = 0.18;
          out.rArmX = 0.62;
          out.rArmZ = 0.28;
          out.rForeX = 0.72;
          out.fingerGripL = 1.12;
          out.fingerGripR = 0.45;
        } else if (weapon === 'GRAVITY_HAMMER') {
          out.rArmX = 0.5 + breath * 0.02;
          out.rArmZ = 0.34;
          out.rForeX = 0.5;
          out.lArmX = 0.66;
          out.lArmZ = 0.24;
          out.lForeX = 0.58;
          out.fingerGripL = 1.25;
          out.fingerGripR = 1.28;
        } else {
          // Balanced dual stance: right fist steady, left palm open in harmony
          out.rArmX = 0.72 + breath * 0.025;
          out.rArmZ = 0.22;
          out.rForeX = 0.88;
          out.lArmX = 0.62 - breath * 0.02;
          out.lArmZ = -0.18;
          out.lForeX = 0.64;
          out.lWristX = 0.42;
          out.fingerGripL = 0.24;
          out.fingerGripR = 1.22;
        }
      } else {
        // RAGE — The Unbroken Flame: Low center of gravity, wide athletic stance, controlled fierce readiness!
        out.bodyY = (combatReady ? -0.075 : -0.04) + breath * 0.015;
        out.hipsY = combatReady ? -0.26 : -0.16;
        out.torsoX = (combatReady ? -0.16 : -0.1) + breath * 0.012;
        out.torsoY = combatReady ? -0.14 : -0.08;
        out.chestY = breath * 0.012;
        out.headX = combatReady ? 0.08 : 0.03;
        out.headY = combatReady ? 0.36 : 0.2;
        out.headZ = 0.04;
        out.lLegX = combatReady ? 0.24 : 0.16;
        out.lLegZ = -0.12;
        out.lKneeX = combatReady ? -0.34 : -0.22;
        out.lFootX = combatReady ? 0.1 : 0.04;
        out.rLegX = combatReady ? -0.2 : -0.12;
        out.rLegZ = 0.12;
        out.rKneeX = combatReady ? -0.26 : -0.18;
        out.rFootX = combatReady ? -0.08 : 0;

        if (weapon === 'KATANA') {
          if (combatReady) {
            // Dominant sword-ready stance: Crimson Wrath poised aggressively forward-right
            out.rArmX = 0.42 + breath * 0.025;
            out.rArmY = -0.2;
            out.rArmZ = 0.38;
            out.rForeX = 0.54;
            out.rWristX = -0.22;
            out.lArmX = 0.68;
            out.lArmZ = 0.2;
            out.lForeX = 0.66;
          } else {
            // Relaxed greatsword-over-the-shoulder idle
            out.rArmX = 0.66 - breath * 0.018;
            out.rArmY = -0.18;
            out.rArmZ = 0.34;
            out.rForeX = 1.46;
            out.rWristX = -0.16;
            out.rWristZ = -0.2;
            out.lArmX = 0.1;
            out.lArmZ = -0.22;
            out.lForeX = 0.32;
          }
          out.fingerGripL = 1.18;
          out.fingerGripR = 1.3;
        } else if (weapon === 'TWIN_BLADES') {
          // Low crouched twin-dagger predator stance
          out.bodyY -= 0.02;
          out.lArmX = 0.78 + breath * 0.03;
          out.lArmZ = -0.38;
          out.lForeX = 0.76;
          out.lWristX = -0.14;
          out.rArmX = 0.78 - breath * 0.03;
          out.rArmZ = 0.38;
          out.rForeX = 0.76;
          out.rWristX = -0.14;
          out.fingerGripL = 1.28;
          out.fingerGripR = 1.28;
        } else if (weapon === 'SCYTHE') {
          // Grounded wide-base low reaping guard
          out.hipsY = -0.32;
          out.rArmX = 0.28 + breath * 0.02;
          out.rArmZ = 0.48;
          out.rForeX = 0.56;
          out.rWristX = -0.26;
          out.lArmX = 0.72;
          out.lArmZ = 0.36;
          out.lForeX = 0.74;
          out.fingerGripL = 1.26;
          out.fingerGripR = 1.3;
        } else if (weapon === 'SPIRIT_BOW') {
          // Low agile hunter stance
          out.hipsY = -0.38;
          out.torsoY = -0.22;
          out.headY = 0.54;
          out.lArmX = (combatReady ? 1.06 : 0.54) + breath * 0.025;
          out.lArmY = combatReady ? 0.52 : 0.22;
          out.lArmZ = 0.08;
          out.lForeX = 0.2;
          out.rArmX = combatReady ? 0.64 : 0.26;
          out.rArmZ = 0.32;
          out.rForeX = combatReady ? 0.76 : 0.42;
          out.fingerGripL = 1.15;
          out.fingerGripR = 0.88;
        } else if (weapon === 'GRAVITY_HAMMER') {
          // Grounded low braced cradle stance carrying hammer mass
          out.bodyY -= 0.02;
          out.rArmX = 0.42 + breath * 0.02;
          out.rArmZ = 0.38;
          out.rForeX = 0.52;
          out.rWristX = -0.28;
          out.lArmX = 0.68;
          out.lArmZ = 0.24;
          out.lForeX = 0.58;
          out.fingerGripL = 1.28;
          out.fingerGripR = 1.34;
        } else {
          // Rage Gauntlets: Classic grounded martial boxer's guard (right fist poised high, lead left active)
          out.lArmX = (combatReady ? 0.94 : 0.34) + breath * 0.03;
          out.lArmZ = combatReady ? 0.08 : -0.2;
          out.lForeX = combatReady ? 0.98 : 0.48;
          out.rArmX = (combatReady ? 0.78 : 0.48) - breath * 0.03;
          out.rArmZ = 0.24;
          out.rForeX = combatReady ? 1.16 : 0.72;
          out.fingerGripL = 1.24;
          out.fingerGripR = 1.32;
        }
      }
      return {blendRate: 11};
    }
  }
}

export function dampPose(
  cur: KaelPose,
  target: KaelPose,
  rate: number,
  dt: number,
) {
  const k = 1 - Math.exp(-rate * dt);
  cur.bodyY += (target.bodyY - cur.bodyY) * k;
  cur.squashX += (target.squashX - cur.squashX) * k;
  cur.squashY += (target.squashY - cur.squashY) * k;
  cur.squashZ += (target.squashZ - cur.squashZ) * k;
  cur.hipsY += (target.hipsY - cur.hipsY) * k;
  cur.hipsZ += (target.hipsZ - cur.hipsZ) * k;
  cur.torsoX += (target.torsoX - cur.torsoX) * k;
  cur.torsoY += (target.torsoY - cur.torsoY) * k;
  cur.torsoZ += (target.torsoZ - cur.torsoZ) * k;
  cur.chestY += (target.chestY - cur.chestY) * k;
  cur.chestZ += (target.chestZ - cur.chestZ) * k;
  cur.headX += (target.headX - cur.headX) * k;
  cur.headY += (target.headY - cur.headY) * k;
  cur.headZ += (target.headZ - cur.headZ) * k;
  cur.lArmX += (target.lArmX - cur.lArmX) * k;
  cur.lArmY += (target.lArmY - cur.lArmY) * k;
  cur.lArmZ += (target.lArmZ - cur.lArmZ) * k;
  cur.lForeX += (target.lForeX - cur.lForeX) * k;
  cur.lWristX += (target.lWristX - cur.lWristX) * k;
  cur.lWristY += (target.lWristY - cur.lWristY) * k;
  cur.lWristZ += (target.lWristZ - cur.lWristZ) * k;
  cur.rArmX += (target.rArmX - cur.rArmX) * k;
  cur.rArmY += (target.rArmY - cur.rArmY) * k;
  cur.rArmZ += (target.rArmZ - cur.rArmZ) * k;
  cur.rForeX += (target.rForeX - cur.rForeX) * k;
  cur.rWristX += (target.rWristX - cur.rWristX) * k;
  cur.rWristY += (target.rWristY - cur.rWristY) * k;
  cur.rWristZ += (target.rWristZ - cur.rWristZ) * k;
  cur.lLegX += (target.lLegX - cur.lLegX) * k;
  cur.lLegZ += (target.lLegZ - cur.lLegZ) * k;
  cur.lKneeX += (target.lKneeX - cur.lKneeX) * k;
  cur.lFootX += (target.lFootX - cur.lFootX) * k;
  cur.rLegX += (target.rLegX - cur.rLegX) * k;
  cur.rLegZ += (target.rLegZ - cur.rLegZ) * k;
  cur.rKneeX += (target.rKneeX - cur.rKneeX) * k;
  cur.rFootX += (target.rFootX - cur.rFootX) * k;
  cur.fingerGripL += (target.fingerGripL - cur.fingerGripL) * k;
  cur.fingerGripR += (target.fingerGripR - cur.fingerGripR) * k;
}
