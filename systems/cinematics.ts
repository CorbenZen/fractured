import * as THREE from 'three';
import type {CinematicSceneId, HudSnapshot, MissionStage, Personality} from '../types';
import {gameAudio} from '../utils';
import {
  applyExpressionPreset,
  type FacialExpressionPreset,
  type FacialRigState,
} from './facialExpressions';
import {
  applyConvergenceAwakeningPose,
  applyConvergenceBalancedPose,
  applyConvergenceDualHarmonyPose,
  applyRageDominantIdlePose,
  applyRageFistToChestPose,
  applyRageHandOverFaceLaughPose,
  applyRageHeadBackLaughPose,
  applyRageIntimidatingStarePose,
  applyRageProtectiveStancePose,
  applySorrowHandOverHeartPose,
  applySorrowOpenPalmsPose,
  applySorrowPrayerPose,
  applySorrowProtectiveOpenHandPose,
  applySorrowSkyGazePose,
  applySorrowTearfulReflectionPose,
  applySorrowTearWipePose,
  type KaelPose,
} from './kaelAnimation';

export interface CinematicMeta {
  id: CinematicSceneId;
  title: string;
  duration: number;
  duckMusic: boolean;
  resultPersonality: Personality;
  /** True for replayable story theater scenes shown in Warden Archives */
  inTheater: boolean;
  /** True when the scene represents a full story sequence with letterbox framing */
  useLetterbox: boolean;
}

export const CINEMATIC_CATALOG: Record<CinematicSceneId, CinematicMeta> = {
  SIGNATURE_TRANSITION: {
    id: 'SIGNATURE_TRANSITION',
    title: 'Scene I · The Crack in the Mask',
    duration: 11.8,
    duckMusic: true,
    resultPersonality: 'SORROW',
    inTheater: true,
    useLetterbox: true,
  },
  RAGE_TRIUMPH: {
    id: 'RAGE_TRIUMPH',
    title: 'Scene II · Predator’s Triumph',
    duration: 4.8,
    duckMusic: false,
    resultPersonality: 'RAGE',
    inTheater: true,
    useLetterbox: true,
  },
  SORROW_KNEEL: {
    id: 'SORROW_KNEEL',
    title: 'Scene III · Beside the Ruins',
    duration: 5.4,
    duckMusic: true,
    resultPersonality: 'SORROW',
    inTheater: true,
    useLetterbox: true,
  },
  INTERNAL_ARGUMENT: {
    id: 'INTERNAL_ARGUMENT',
    title: 'Scene IV · Two Voices, One Core',
    duration: 7.4,
    duckMusic: true,
    resultPersonality: 'RAGE',
    inTheater: true,
    useLetterbox: true,
  },
  RAGE_SILENCED: {
    id: 'RAGE_SILENCED',
    title: 'Scene V · Sudden Silence',
    duration: 5.2,
    duckMusic: true,
    resultPersonality: 'RAGE',
    inTheater: true,
    useLetterbox: true,
  },
  RAGE_PROTECTS: {
    id: 'RAGE_PROTECTS',
    title: 'Scene VI · Crimson Shield',
    duration: 5.4,
    duckMusic: false,
    resultPersonality: 'RAGE',
    inTheater: true,
    useLetterbox: true,
  },
  SORROW_RESOLVE: {
    id: 'SORROW_RESOLVE',
    title: 'Scene VII · Unyielding Wrath of Sorrow',
    duration: 5.6,
    duckMusic: true,
    resultPersonality: 'SORROW',
    inTheater: true,
    useLetterbox: true,
  },
  EMOTIONAL_HARMONY: {
    id: 'EMOTIONAL_HARMONY',
    title: 'Scene VIII · Convergence Harmony',
    duration: 7.0,
    duckMusic: true,
    resultPersonality: 'CONVERGENCE',
    inTheater: true,
    useLetterbox: true,
  },
  MOURNING_KING_DEFEAT: {
    id: 'MOURNING_KING_DEFEAT',
    title: 'Scene IX · Echo of a Fallen Friend',
    duration: 6.4,
    duckMusic: true,
    resultPersonality: 'SORROW',
    inTheater: true,
    useLetterbox: true,
  },
  SERAPH_INTRO: {
    id: 'SERAPH_INTRO',
    title: 'Guardian Reveal · The Shattered Seraph',
    duration: 5.4,
    duckMusic: true,
    resultPersonality: 'RAGE',
    inTheater: false,
    useLetterbox: true,
  },
  REFLECTION_INTRO: {
    id: 'REFLECTION_INTRO',
    title: 'Guardian Reveal · A Monster With My Face',
    duration: 4.4,
    duckMusic: true,
    resultPersonality: 'RAGE',
    inTheater: false,
    useLetterbox: true,
  },
  ARCHITECT_CONFRONTATION: {
    id: 'ARCHITECT_CONFRONTATION',
    title: 'Chapter VI · The Architect’s Verdict',
    duration: 9.2,
    duckMusic: true,
    resultPersonality: 'CONVERGENCE',
    inTheater: false,
    useLetterbox: true,
  },
  GUARDIAN_ARMOR_BREAK: {
    id: 'GUARDIAN_ARMOR_BREAK',
    title: 'Turning Point · Shattered Aegis',
    duration: 2.3,
    duckMusic: false,
    resultPersonality: 'RAGE',
    inTheater: false,
    useLetterbox: false,
  },
};

export interface AuthoritativeCinematicState {
  active: boolean;
  kind: 'CATALOG' | 'ROOFTOP_OVERLOOK' | 'EPILOGUE' | 'NONE';
  sceneId: CinematicSceneId | null;
  title: string;
  letterbox: boolean;
  progress: number;
  duration: number;
  duckMusic: boolean;
}

/**
 * Single authoritative cinematic-state resolver shared across camera, occlusion,
 * HUD presentation, navigation, Resonance Trail, and simulation timers.
 */
export function resolveAuthoritativeCinematicState(opts: {
  activeCinematicId: CinematicSceneId | null;
  missionStage: MissionStage;
  chapterTitle: string;
  cinematicTime: number;
  stageTimer: number;
  epilogueDuration: number;
  rooftopDuration?: number;
}): AuthoritativeCinematicState {
  const {
    activeCinematicId,
    missionStage,
    chapterTitle,
    cinematicTime,
    stageTimer,
    epilogueDuration,
    rooftopDuration = 2.2,
  } = opts;

  if (activeCinematicId) {
    const meta = CINEMATIC_CATALOG[activeCinematicId];
    return {
      active: true,
      kind: 'CATALOG',
      sceneId: activeCinematicId,
      title: meta.title,
      letterbox: meta.useLetterbox,
      progress: Math.max(0, Math.min(1, cinematicTime / Math.max(0.1, meta.duration))),
      duration: meta.duration,
      duckMusic: meta.duckMusic,
    };
  }

  if (missionStage === 'ROOFTOP_OVERLOOK') {
    return {
      active: true,
      kind: 'ROOFTOP_OVERLOOK',
      sceneId: null,
      title: chapterTitle,
      letterbox: true,
      progress: Math.max(0, Math.min(1, stageTimer / Math.max(0.1, rooftopDuration))),
      duration: rooftopDuration,
      duckMusic: false,
    };
  }

  if (missionStage === 'EPILOGUE') {
    return {
      active: true,
      kind: 'EPILOGUE',
      sceneId: null,
      title: `${chapterTitle} · Epilogue`,
      letterbox: true,
      progress: Math.max(0, Math.min(1, stageTimer / Math.max(0.1, epilogueDuration))),
      duration: epilogueDuration,
      duckMusic: true,
    };
  }

  return {
    active: false,
    kind: 'NONE',
    sceneId: null,
    title: '',
    letterbox: false,
    progress: 0,
    duration: 0,
    duckMusic: false,
  };
}

export interface CinematicEchoPartner {
  active: boolean;
  mode: 'RAGE' | 'SORROW';
  sideOffset: number;
  fwdOffset: number;
  rotOffset: number;
  strikePulse: number;
}

export interface CinematicFrameResult {
  speaker: HudSnapshot['dialogueSpeaker'];
  mood: string;
  subtitle: string;
  camDist: number;
  camHeight: number;
  camYawOffset: number;
  camLookY: number;
  camFov: number;
  camFocusMode: 'KAEL' | 'SKY' | 'BOSS' | 'MIRROR' | 'MIDPOINT';
  kaelStepForward: number;
  weaponVisible: boolean;
  beat: HudSnapshot['cinematicBeat'];
  preset: FacialExpressionPreset;
  echoPartner: CinematicEchoPartner;
}

const _echoPartner: CinematicEchoPartner = {
  active: false,
  mode: 'SORROW',
  sideOffset: 1.05,
  fwdOffset: 0.25,
  rotOffset: 0,
  strikePulse: 0,
};

const _cineResult: CinematicFrameResult = {
  speaker: 'RAGE',
  mood: 'Intense',
  subtitle: '',
  camDist: 1.8,
  camHeight: 1.4,
  camYawOffset: 0,
  camLookY: 1.32,
  camFov: 40,
  camFocusMode: 'KAEL',
  kaelStepForward: 0,
  weaponVisible: false,
  beat: 'NONE',
  preset: 'INTENSE_NEUTRAL',
  echoPartner: _echoPartner,
};

function setEcho(
  active: boolean,
  mode: 'RAGE' | 'SORROW' = 'SORROW',
  sideOffset = 1.05,
  fwdOffset = 0.25,
  rotOffset = 0,
  strikePulse = 0,
) {
  _echoPartner.active = active;
  _echoPartner.mode = mode;
  _echoPartner.sideOffset = sideOffset;
  _echoPartner.fwdOffset = fwdOffset;
  _echoPartner.rotOffset = rotOffset;
  _echoPartner.strikePulse = strikePulse;
}

export function evaluateCinematicPose(
  id: CinematicSceneId,
  st: number,
  outPose: KaelPose,
  outFace: FacialRigState,
  activePersonality: Personality = 'RAGE',
): CinematicFrameResult {
  // Reset per-frame optional cinematography channels cleanly
  _cineResult.camFov = 39;
  _cineResult.camFocusMode = 'KAEL';
  _cineResult.kaelStepForward = 0;
  _cineResult.weaponVisible = false;
  setEcho(false);

  // =========================================================================
  // SCENE I — THE CRACK IN THE MASK (Signature Awakening Transformation)
  // =========================================================================
  if (id === 'SIGNATURE_TRANSITION') {
    // 0.0-1.8s: Wide establishing shot of fractured sky + Kael walking forward toward disturbance
    if (st < 1.8) {
      const u = st / 1.8;
      applyExpressionPreset('INTENSE_NEUTRAL', 'RAGE', outFace);
      outFace.lookY = THREE.MathUtils.lerp(0.32, 0.14, u);
      const stride = Math.sin(st * 5.2) * 0.32;
      applyRageDominantIdlePose(outPose, st);
      outPose.lLegX = stride;
      outPose.rLegX = -stride;
      outPose.lKneeX = -Math.max(0.1, Math.abs(stride) * 0.65);
      outPose.rKneeX = -Math.max(0.1, Math.abs(stride) * 0.65);
      outPose.torsoX = -0.1;
      outPose.headX = THREE.MathUtils.lerp(0.14, -0.14, u);

      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Intense';
      _cineResult.subtitle = '';
      _cineResult.camDist = THREE.MathUtils.lerp(4.4, 2.75, u);
      _cineResult.camHeight = THREE.MathUtils.lerp(1.15, 1.62, u);
      _cineResult.camYawOffset = THREE.MathUtils.lerp(0.55, 0.36, u);
      _cineResult.camLookY = THREE.MathUtils.lerp(2.25, 1.36, u);
      _cineResult.camFov = THREE.MathUtils.lerp(48, 38, u);
      _cineResult.camFocusMode = u < 0.55 ? 'SKY' : 'KAEL';
      _cineResult.kaelStepForward = u * 0.65;
      _cineResult.beat = 'NONE';
      _cineResult.preset = 'INTENSE_NEUTRAL';
      return _cineResult;
    }

    // 1.8-3.4s: Slow push toward Kael's face — lowers head, stares upward, sinister grin forms
    if (st < 3.4) {
      const u = (st - 1.8) / 1.6;
      const preset = u < 0.4 ? 'INTENSE_NEUTRAL' : 'CONFIDENT_SMIRK';
      applyExpressionPreset(preset, 'RAGE', outFace);
      outFace.lookX = THREE.MathUtils.lerp(-0.32, 0.04, u);
      outFace.lookY = THREE.MathUtils.lerp(0.36, 0.12, u);
      outFace.mouthWidthX = 0.88 + u * 0.24;
      outFace.mouthTilt = 0.02 + u * 0.14;
      outFace.eyeGlow = 1.48 + u * 0.36;

      applyRageIntimidatingStarePose(outPose, st);
      outPose.headX = THREE.MathUtils.lerp(-0.2, -0.06, u);
      outPose.headY = THREE.MathUtils.lerp(0.2, 0.12, u);
      outPose.headZ = 0.08 * u;

      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Sinister';
      _cineResult.subtitle = 'Hmm...';
      _cineResult.camDist = THREE.MathUtils.lerp(2.4, 1.46, u);
      _cineResult.camHeight = THREE.MathUtils.lerp(1.76, 1.44, u);
      _cineResult.camYawOffset = THREE.MathUtils.lerp(0.36, 0.2, u);
      _cineResult.camLookY = 1.33;
      _cineResult.camFov = 36;
      _cineResult.kaelStepForward = 0.65;
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'CONFIDENT_SMIRK';
      return _cineResult;
    }

    // 3.4-5.0s: Hand-over-face laugh rising into head-tilted-back villainous laughter
    if (st < 5.0) {
      const u = (st - 3.4) / 1.6;
      applyExpressionPreset('VILLAINOUS_LAUGHTER', 'RAGE', outFace);
      outFace.mouthOpenY = 0.94 + Math.abs(Math.sin(st * 20)) * 0.64;

      if (u < 0.5) {
        applyRageHandOverFaceLaughPose(outPose, st, 1.0);
      } else {
        applyRageHeadBackLaughPose(outPose, st, 1.0);
      }

      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Maniacal';
      _cineResult.subtitle = 'Hmm... HA! AHAHAHAHAHA!';
      _cineResult.camDist = 1.44;
      _cineResult.camHeight = 1.43;
      _cineResult.camYawOffset = THREE.MathUtils.lerp(0.2, -0.1, u);
      _cineResult.camLookY = 1.35;
      _cineResult.camFov = 37;
      _cineResult.kaelStepForward = 0.65;
      _cineResult.beat = 'SPEED_LINES';
      _cineResult.preset = 'VILLAINOUS_LAUGHTER';
      return _cineResult;
    }

    // 5.0-6.2s: Intimidating glare forward on "I SEE YOU—"
    if (st < 6.2) {
      const u = Math.min(1, (st - 5.0) / 0.45);
      applyExpressionPreset('VILLAINOUS_LAUGHTER', 'RAGE', outFace);
      outFace.leftLidTop = 0.14;
      outFace.rightLidTop = 0.14;
      outFace.pupilScale = 0.72;
      outFace.eyeGlow = 2.04;
      outFace.mouthOpenY = 1.12 + Math.abs(Math.sin(st * 14)) * 0.36;

      outPose.headX = THREE.MathUtils.lerp(0.22, -0.03, u);
      outPose.headZ = 0.08;
      outPose.torsoX = THREE.MathUtils.lerp(0.12, -0.12, u);
      outPose.lArmX = 0.6;
      outPose.lArmZ = -0.22;
      outPose.lForeX = 0.48;
      outPose.rArmX = 1.12;
      outPose.rArmY = -0.14;
      outPose.rArmZ = 0.18;
      outPose.rForeX = 0.42;
      outPose.fingerGripL = 1.26;
      outPose.fingerGripR = 1.28;

      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Intense';
      _cineResult.subtitle = 'Hmm... HA! AHAHAHAHAHA! I SEE YOU—';
      _cineResult.camDist = 1.32;
      _cineResult.camHeight = 1.42;
      _cineResult.camYawOffset = -0.06;
      _cineResult.camLookY = 1.35;
      _cineResult.camFov = 35;
      _cineResult.kaelStepForward = 0.65;
      _cineResult.beat = 'SPEED_LINES';
      _cineResult.preset = 'VILLAINOUS_LAUGHTER';
      return _cineResult;
    }

    // 6.2-7.2s: Notices Elena suffering — sound drops, hand trembles, grin collapses, eye reflection
    if (st < 7.2) {
      const u = (st - 6.2) / 1.0;
      const tremor = Math.sin(st * 48) * 0.034 * (1 - u * 0.35);
      const breathHeave = Math.sin(st * 13) * 0.02;
      applyExpressionPreset('SHOCK', 'RAGE', outFace, true);
      outFace.sorrowBlend = u * 0.35;
      outFace.lookX = -0.4 * (1 - u * 0.45);
      outFace.leftBrowAngle = THREE.MathUtils.lerp(-0.36, 0.1, u);
      outFace.rightBrowAngle = THREE.MathUtils.lerp(-0.36, 0.1, u);
      outFace.browShadowOpacity = THREE.MathUtils.lerp(0.45, 0.09, u);
      outFace.pupilScale = THREE.MathUtils.lerp(0.72, 0.64, u);
      outFace.eyeGlow = THREE.MathUtils.lerp(1.9, 1.5, u);
      outFace.mouthOpenY = THREE.MathUtils.lerp(0.95, 0.5, u);

      outPose.headX = THREE.MathUtils.lerp(-0.04, -0.1, u) + tremor * 0.3;
      outPose.headY = THREE.MathUtils.lerp(0, -0.14, Math.min(1, u * 1.5));
      outPose.torsoX = -0.11;
      outPose.torsoY = -0.07;
      outPose.chestY = breathHeave;
      outPose.lArmX = 0.36 + tremor;
      outPose.lForeX = 0.44;
      outPose.rArmX = 0.85 + tremor * 1.5;
      outPose.rArmZ = 0.16;
      outPose.rForeX = 0.56;
      outPose.fingerGripL = THREE.MathUtils.lerp(1.22, 0.78, u);
      outPose.fingerGripR =
        THREE.MathUtils.lerp(1.25, 0.82, u) + Math.sin(st * 44) * 0.08;

      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Shocked';
      _cineResult.subtitle = '—';
      _cineResult.camDist = 1.15;
      _cineResult.camHeight = 1.06;
      _cineResult.camYawOffset = 0.54;
      _cineResult.camLookY = 0.94;
      _cineResult.camFov = 34;
      _cineResult.kaelStepForward = 0.65;
      _cineResult.beat = 'HAND_TREMOR';
      _cineResult.preset = 'SHOCK';
      return _cineResult;
    }

    // 7.2-8.75s: Continuous transformation — brows soften, eyes shift crimson->cyan, hands open, silence
    if (st < 8.75) {
      const u = (st - 7.2) / 1.55;
      const s = u * u * (3 - 2 * u);
      const irregularBreath = Math.sin(st * 8.2) * 0.018;
      applyExpressionPreset('SORROW_DEEP_GRIEF', 'SORROW', outFace, true);
      outFace.sorrowBlend = 0.35 + s * 0.65;
      outFace.lookX = THREE.MathUtils.lerp(-0.22, 0, s);
      outFace.leftBrowAngle = THREE.MathUtils.lerp(0.1, 0.32, s);
      outFace.rightBrowAngle = THREE.MathUtils.lerp(0.1, 0.32, s);
      outFace.browShadowOpacity = 0.05;
      outFace.leftLidTop = THREE.MathUtils.lerp(0.08, 0.28, s);
      outFace.rightLidTop = THREE.MathUtils.lerp(0.08, 0.28, s);
      outFace.tearPoolOpacity = Math.min(0.86, s * 0.96);
      outFace.tearFlowStrength = s > 0.45 ? (s - 0.45) * 1.15 : 0;

      outPose.headX = THREE.MathUtils.lerp(-0.1, -0.2, s);
      outPose.headY = -0.1;
      outPose.headZ = THREE.MathUtils.lerp(0, -0.05, s);
      outPose.torsoX = THREE.MathUtils.lerp(-0.11, -0.05, s);
      outPose.torsoY = THREE.MathUtils.lerp(-0.07, -0.02, s);
      outPose.chestY = irregularBreath;
      outPose.lArmX = THREE.MathUtils.lerp(0.36, 0.16, s);
      outPose.lArmZ = -0.14;
      outPose.lForeX = 0.34;
      outPose.rArmX = THREE.MathUtils.lerp(0.85, 0.32, s);
      outPose.rArmZ = 0.12;
      outPose.rForeX = 0.34;
      outPose.fingerGripL = THREE.MathUtils.lerp(0.78, 0.16, s);
      outPose.fingerGripR = THREE.MathUtils.lerp(0.82, 0.16, s);

      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Breathless';
      _cineResult.subtitle = '...';
      _cineResult.camDist = 1.24;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = 0.12;
      _cineResult.camLookY = 1.33;
      _cineResult.camFov = 35;
      _cineResult.kaelStepForward = 0.65;
      _cineResult.beat = 'BREATH_BREAK';
      _cineResult.preset = 'DEEP_SORROW';
      return _cineResult;
    }

    // 8.75-11.8s: Sorrow lowers head, tear traces down cheek, gently extends open hand: "—I see your suffering..."
    const u = Math.min(1, (st - 8.75) / 2.2);
    const speakWave = st < 10.7 ? Math.abs(Math.sin(st * 11)) * 0.36 : 0;
    applyExpressionPreset('SORROW_TEARFUL', 'SORROW', outFace, true);
    outFace.leftBrowAngle = 0.32;
    outFace.rightBrowAngle = 0.32;
    outFace.mouthOpenY = 1.0 + speakWave;
    outFace.tearPoolOpacity = 0.88;
    outFace.tearFlowStrength = 0.94;

    outPose.headX = THREE.MathUtils.lerp(-0.2, -0.12, u);
    outPose.headY = -0.06;
    outPose.headZ = -0.05;
    outPose.torsoX = THREE.MathUtils.lerp(-0.05, -0.14, u);
    outPose.torsoY = -0.03;
    outPose.lArmX = 0.18;
    outPose.lArmZ = -0.14;
    outPose.lForeX = 0.34;
    outPose.rArmX = THREE.MathUtils.lerp(0.32, 1.2, u);
    outPose.rArmZ = 0.08;
    outPose.rForeX = THREE.MathUtils.lerp(0.34, 0.15, u);
    outPose.rWristX = 0.24 * u;
    outPose.fingerGripL = 0.16;
    outPose.fingerGripR = 0.14 + Math.sin(st * 16) * 0.025;

    _cineResult.speaker = 'SORROW';
    _cineResult.mood = 'Compassionate';
    _cineResult.subtitle = '—I see your suffering...';
    _cineResult.camDist = THREE.MathUtils.lerp(
      1.26,
      2.25,
      Math.max(0, (st - 10.1) / 1.7),
    );
    _cineResult.camHeight = THREE.MathUtils.lerp(1.4, 1.52, Math.max(0, (st - 10.1) / 1.7));
    _cineResult.camYawOffset = 0.18;
    _cineResult.camLookY = 1.33;
    _cineResult.camFov = 38;
    _cineResult.kaelStepForward = 0.65 + u * 0.25;
    _cineResult.beat = 'TEARS';
    _cineResult.preset = 'TEARFUL';
    return _cineResult;
  }

  // =========================================================================
  // SCENE II — PREDATOR'S TRIUMPH (Weapon Flourish + Confident Authority)
  // =========================================================================
  if (id === 'RAGE_TRIUMPH') {
    _cineResult.weaponVisible = true;
    const isEnd = st >= 3.2;
    applyExpressionPreset(
      st < 1.6 ? 'DEFIANCE' : st < 3.2 ? 'VILLAINOUS_LAUGHTER' : 'CONFIDENT_SMIRK',
      'RAGE',
      outFace,
    );
    if (st < 1.4) {
      applyRageFistToChestPose(outPose, st);
      outPose.rArmX = THREE.MathUtils.lerp(1.4, 0.45, st / 1.4);
      outPose.rArmZ = 0.34;
    } else if (st < 3.1) {
      applyRageHeadBackLaughPose(outPose, st, 0.95);
    } else {
      applyRageDominantIdlePose(outPose, st);
      outPose.headX = -0.14;
    }
    outFace.mouthOpenY =
      st >= 1.4 && st < 3.1 ? 1.0 + Math.abs(Math.sin(st * 18)) * 0.5 : 1.02;

    _cineResult.speaker = 'RAGE';
    _cineResult.mood = isEnd ? 'Smug' : 'Triumphant';
    _cineResult.subtitle =
      st < 1.5
        ? 'That armor shattered like glass.'
        : st < 3.2
          ? 'HA! Send ten more—I’m barely warmed up!'
          : 'Let them underestimate us. I prefer the surprise.';
    _cineResult.camDist = isEnd ? 2.0 : 1.7;
    _cineResult.camHeight = 1.38;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.42, 0.24, st / 4.8);
    _cineResult.camLookY = 1.3;
    _cineResult.beat = st >= 1.4 && st < 3.1 ? 'SPEED_LINES' : 'NONE';
    _cineResult.preset = isEnd ? 'CONFIDENT_SMIRK' : 'MANIACAL_LAUGHTER';
    return _cineResult;
  }

  // =========================================================================
  // SCENE III — BESIDE THE RUINS (Sorrow Kneels & Comforts Survivor)
  // =========================================================================
  if (id === 'SORROW_KNEEL') {
    const u = Math.min(1, st / 1.1);
    applyExpressionPreset(
      st < 3.0 ? 'SORROW_COMPASSIONATE' : 'SORROW_QUIET_RESOLVE',
      'SORROW',
      outFace,
    );
    outFace.tearPoolOpacity = st < 3.2 ? 0.62 : 0.34;
    outFace.tearFlowStrength = st < 3.0 ? 0.52 : 0.18;
    outFace.mouthOpenY = 1.0 + Math.abs(Math.sin(st * 9.5)) * 0.24;

    outPose.bodyY = -0.22 * u;
    outPose.lLegX = 0.82 * u;
    outPose.lKneeX = -1.58 * u;
    outPose.rLegX = 0.82 * u;
    outPose.rKneeX = -1.58 * u;
    outPose.torsoX = -0.24;
    outPose.headX = st < 3.0 ? -0.16 : -0.04;
    outPose.lArmX = 0.58;
    outPose.lArmZ = 0.26;
    outPose.lForeX = 1.02;
    outPose.rArmX = THREE.MathUtils.lerp(0.32, 1.08, u);
    outPose.rArmZ = 0.08;
    outPose.rForeX = 0.24;
    outPose.rWristX = 0.24;
    outPose.fingerGripL = 0.16;
    outPose.fingerGripR = 0.14;

    _cineResult.speaker = 'SORROW';
    _cineResult.mood = st < 3.0 ? 'Compassionate' : 'Quiet Resolve';
    _cineResult.subtitle =
      st < 3.0
        ? 'Hold on... you’re safe now. Nobody else is getting left behind.'
        : 'I will stand beside you, even if I cannot carry your sorrow.';
    _cineResult.camDist = THREE.MathUtils.lerp(2.4, 1.7, u);
    _cineResult.camHeight = 1.15;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(0.45, 0.22, st / 5.4);
    _cineResult.camLookY = 0.96;
    _cineResult.beat = 'TEARS';
    _cineResult.preset = st < 3.0 ? 'CRYING' : 'QUIET_RESOLVE';
    return _cineResult;
  }

  // =========================================================================
  // SCENE IV — TWO VOICES, ONE CORE (Coordinated Rage & Sorrow Exchange!)
  // =========================================================================
  if (id === 'INTERNAL_ARGUMENT') {
    // Beat 0 (0.0-2.4s): Rage challenges Sorrow standing opposite/beside him via SoulEchoActor
    // Beat 1 (2.4-4.6s): Sorrow answers calmly with open palms
    // Beat 2 (4.6-5.7s): Rage falls silent; expression softens into protective gravity
    // Beat 3 (5.7-7.4s): "...Then stand behind me." -> protective Rage stance!
    if (st < 2.4) {
      applyExpressionPreset('DEFIANCE', 'RAGE', outFace);
      applyRageIntimidatingStarePose(outPose, st);
      outPose.headY = 0.24;
      setEcho(true, 'SORROW', -1.12, -0.15, 0.55, 0);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Defiant';
      _cineResult.subtitle =
        'Why do you keep caring about a world that never cared about you?';
      _cineResult.camDist = 2.05;
      _cineResult.camHeight = 1.38;
      _cineResult.camYawOffset = -0.52;
      _cineResult.camLookY = 1.3;
      _cineResult.camFocusMode = 'MIDPOINT';
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'DEFIANCE';
      return _cineResult;
    }

    if (st < 4.6) {
      applyExpressionPreset('SORROW_COMPASSIONATE', 'SORROW', outFace);
      applySorrowOpenPalmsPose(outPose, st);
      outPose.headY = -0.22;
      setEcho(true, 'RAGE', 1.12, -0.15, -0.55, 0);
      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Compassionate';
      _cineResult.subtitle = 'Because I know what it feels like when nobody does.';
      _cineResult.camDist = 2.05;
      _cineResult.camHeight = 1.38;
      _cineResult.camYawOffset = 0.52;
      _cineResult.camLookY = 1.3;
      _cineResult.camFocusMode = 'MIDPOINT';
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'COMPASSIONATE';
      return _cineResult;
    }

    if (st < 5.75) {
      const u = (st - 4.6) / 1.15;
      applyExpressionPreset('REFLECTIVE', 'RAGE', outFace);
      applyRageDominantIdlePose(outPose, st);
      outPose.headX = THREE.MathUtils.lerp(-0.18, -0.06, u);
      outPose.headY = THREE.MathUtils.lerp(0.24, 0.08, u);
      setEcho(true, 'SORROW', -0.98, 0.12, 0.28, 0);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Quiet';
      _cineResult.subtitle = '...';
      _cineResult.camDist = 1.56;
      _cineResult.camHeight = 1.42;
      _cineResult.camYawOffset = 0.18;
      _cineResult.camLookY = 1.33;
      _cineResult.beat = 'BREATH_BREAK';
      _cineResult.preset = 'REFLECTIVE';
      return _cineResult;
    }

    const u = Math.min(1, (st - 5.75) / 0.85);
    applyExpressionPreset('PROTECTIVE_RAGE', 'RAGE', outFace);
    applyRageProtectiveStancePose(outPose, u);
    setEcho(true, 'SORROW', -0.55, 0.72, 0, 0);
    _cineResult.speaker = 'RAGE';
    _cineResult.mood = 'Protective';
    _cineResult.subtitle = '...Then stand behind me.';
    _cineResult.camDist = 1.95;
    _cineResult.camHeight = 1.38;
    _cineResult.camYawOffset = 0.34;
    _cineResult.camLookY = 1.28;
    _cineResult.beat = 'NONE';
    _cineResult.preset = 'PROTECTIVE_RAGE';
    return _cineResult;
  }

  // =========================================================================
  // SCENE V — SUDDEN SILENCE (Restrained Audio, Stillness & Realization)
  // =========================================================================
  if (id === 'RAGE_SILENCED') {
    const silent = st >= 1.65;
    const u = Math.min(1, Math.max(0, (st - 1.65) / 1.35));
    applyExpressionPreset(
      st < 1.65 ? 'ANGER' : st < 3.2 ? 'SHOCK' : 'REFLECTIVE',
      'RAGE',
      outFace,
    );
    outFace.sorrowBlend = u * 0.28;
    outPose.torsoX = THREE.MathUtils.lerp(-0.16, -0.1, u);
    outPose.headX = THREE.MathUtils.lerp(0.08, -0.22, u);
    outPose.lArmX = THREE.MathUtils.lerp(0.5, 0.08, u);
    outPose.lArmZ = -0.22;
    outPose.lForeX = 0.34;
    outPose.rArmX = THREE.MathUtils.lerp(0.9, 0.14, u);
    outPose.rArmZ = 0.22;
    outPose.rForeX = 0.38;
    outPose.fingerGripL = THREE.MathUtils.lerp(1.26, 0.55, u);
    outPose.fingerGripR = THREE.MathUtils.lerp(1.26, 0.55, u);

    _cineResult.speaker = 'RAGE';
    _cineResult.mood = silent ? 'Quiet' : 'Angry';
    _cineResult.subtitle =
      st < 1.65
        ? 'Get out of my way—!'
        : st < 3.2
          ? '...'
          : '...Why are civilians still trapped out here...?';
    _cineResult.camDist = THREE.MathUtils.lerp(1.9, 1.4, u);
    _cineResult.camHeight = 1.42;
    _cineResult.camYawOffset = 0.14;
    _cineResult.camLookY = 1.33;
    _cineResult.beat = silent ? 'BREATH_BREAK' : 'SPEED_LINES';
    _cineResult.preset = silent ? 'REFLECTIVE' : 'ANGER';
    return _cineResult;
  }

  // =========================================================================
  // SCENE VI — CRIMSON SHIELD (Rage Protects Through Decisive Action)
  // =========================================================================
  if (id === 'RAGE_PROTECTS') {
    _cineResult.weaponVisible = true;
    const u = Math.min(1, st / 0.85);
    const preset: FacialExpressionPreset =
      st < 2.8 ? 'PROTECTIVE_RAGE' : 'REFLECTIVE';
    applyExpressionPreset(preset, 'RAGE', outFace);
    if (st < 0.65) {
      // Decisive interception step + sweeping defensive blade arc
      const sweep = st / 0.65;
      applyRageProtectiveStancePose(outPose, sweep);
      outPose.torsoY = THREE.MathUtils.lerp(-0.45, 0.32, sweep);
      outPose.rArmX = THREE.MathUtils.lerp(0.4, 1.42, sweep);
      outPose.rArmY = THREE.MathUtils.lerp(-0.6, 0.48, sweep);
      outPose.rForeX = 0.28;
    } else {
      applyRageProtectiveStancePose(outPose, 1);
      if (st >= 2.8) {
        outPose.headY = 0.34;
        outPose.headX = -0.06;
      }
    }
    _cineResult.speaker = 'RAGE';
    _cineResult.mood = st < 2.8 ? 'Protective' : 'Reflective';
    _cineResult.subtitle =
      st < 2.8
        ? 'Behind me. Now.'
        : "Let them fear the sword. I'll decide what it protects.";
    _cineResult.kaelStepForward = u * 0.75;
    _cineResult.camDist = THREE.MathUtils.lerp(2.25, 1.68, u);
    _cineResult.camHeight = 1.38;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.18, 0.28, u);
    _cineResult.camLookY = 1.3;
    _cineResult.camFov = st < 1.8 ? 37 : 39;
    _cineResult.beat = st < 1.8 ? 'SPEED_LINES' : 'NONE';
    _cineResult.preset = preset;
    return _cineResult;
  }

  // =========================================================================
  // SCENE VII — UNYIELDING WRATH OF SORROW (Sorrow's Turning Point!)
  // =========================================================================
  if (id === 'SORROW_RESOLVE') {
    _cineResult.weaponVisible = st >= 3.2;
    // 0.0-2.0s: Lowers head, joins palms in prayer, tear moves down cheek
    if (st < 2.0) {
      const pPhase = Math.min(1, 0.35 + (st / 2.0) * 0.65);
      applyExpressionPreset('SORROW_TEARFUL', 'SORROW', outFace);
      outFace.tearPoolOpacity = 0.86;
      outFace.tearFlowStrength = 0.82;
      applySorrowPrayerPose(outPose, pPhase, st);

      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Tearful';
      _cineResult.subtitle =
        'How much pain must someone endure before the world finally listens?';
      _cineResult.camDist = 1.46;
      _cineResult.camHeight = 1.41;
      _cineResult.camYawOffset = -0.16;
      _cineResult.camLookY = 1.33;
      _cineResult.beat = 'TEARS';
      _cineResult.preset = 'TEARFUL';
      return _cineResult;
    }

    // 2.0-2.85s: Brief silence — prayer hands begin gently separating, eyes open
    if (st < 2.85) {
      const u = (st - 2.0) / 0.85;
      applyExpressionPreset('SORROW_SOLEMN', 'SORROW', outFace);
      outFace.tearPoolOpacity = 0.48 * (1 - u * 0.4);
      applySorrowTearfulReflectionPose(outPose, 1 - u * 0.5, st);
      outPose.headX = THREE.MathUtils.lerp(-0.18, -0.02, u);
      outPose.lArmX = THREE.MathUtils.lerp(0.65, 0.32, u);
      outPose.rArmX = THREE.MathUtils.lerp(0.65, 0.32, u);

      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Quiet Resolve';
      _cineResult.subtitle = '...';
      _cineResult.camDist = THREE.MathUtils.lerp(1.46, 1.62, u);
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = -0.1;
      _cineResult.camLookY = 1.33;
      _cineResult.beat = 'BREATH_BREAK';
      _cineResult.preset = 'SORROW_SOLEMN';
      return _cineResult;
    }

    // 2.85-5.6s: Head raises, determined expression, graceful powerful protective stance
    const u = Math.min(1, (st - 2.85) / 1.2);
    applyExpressionPreset('SORROW_QUIET_RESOLVE', 'SORROW', outFace);
    outFace.eyeGlow = 1.56;
    applySorrowProtectiveOpenHandPose(outPose, st);
    outPose.headX = THREE.MathUtils.lerp(-0.04, 0.05, u);

    _cineResult.speaker = 'SORROW';
    _cineResult.mood = 'Determined';
    _cineResult.subtitle =
      st < 4.2
        ? 'No. I will not turn away.'
        : 'May this blade never forget why it was drawn.';
    _cineResult.camDist = THREE.MathUtils.lerp(1.62, 2.08, u);
    _cineResult.camHeight = 1.38;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.1, 0.22, u);
    _cineResult.camLookY = 1.3;
    _cineResult.beat = 'CUT_IN';
    _cineResult.preset = 'QUIET_RESOLVE';
    return _cineResult;
  }

  // =========================================================================
  // SCENE VIII — CONVERGENCE HARMONY (Rage & Sorrow Reconcile Together)
  // =========================================================================
  if (id === 'EMOTIONAL_HARMONY') {
    // 0.0-1.5s: Rage & Sorrow side-by-side; Rage admits his flaw
    if (st < 1.5) {
      applyExpressionPreset('REFLECTIVE', 'RAGE', outFace);
      applyRageDominantIdlePose(outPose, st);
      outPose.headY = 0.06;
      setEcho(true, 'SORROW', -1.04, 0.08, 0.14, 0);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Reflective';
      _cineResult.subtitle = 'I thought strength meant never needing anyone.';
      _cineResult.camDist = 2.25;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = -0.34;
      _cineResult.camLookY = 1.32;
      _cineResult.camFocusMode = 'MIDPOINT';
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'REFLECTIVE';
      return _cineResult;
    }

    // 1.5-3.0s: Sorrow responds beside him
    if (st < 3.0) {
      applyExpressionPreset('SORROW_SOLEMN', 'SORROW', outFace);
      applySorrowOpenPalmsPose(outPose, st);
      setEcho(true, 'RAGE', 1.04, 0.08, -0.14, 0);
      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Solemn';
      _cineResult.subtitle =
        'And I thought kindness meant carrying everything alone.';
      _cineResult.camDist = 2.15;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = 0.34;
      _cineResult.camLookY = 1.32;
      _cineResult.camFocusMode = 'MIDPOINT';
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'SORROW_SOLEMN';
      return _cineResult;
    }

    // 3.0-4.0s: Rage acknowledges both
    if (st < 4.0) {
      applyExpressionPreset('DEFIANCE', 'RAGE', outFace);
      applyRageDominantIdlePose(outPose, st);
      setEcho(true, 'SORROW', -0.72, 0.04, 0.06, 0);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Determined';
      _cineResult.subtitle = 'We were both wrong.';
      _cineResult.camDist = 1.95;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = -0.12;
      _cineResult.camLookY = 1.32;
      _cineResult.beat = 'NONE';
      _cineResult.preset = 'DEFIANCE';
      return _cineResult;
    }

    // 4.0-5.15s: Sorrow joins alignment — crimson and cyan merge inward
    if (st < 5.15) {
      const u = (st - 4.0) / 1.15;
      applyExpressionPreset('SORROW_GRATEFUL', 'SORROW', outFace, true);
      outFace.sorrowBlend = THREE.MathUtils.lerp(0.8, 0.5, u);
      outFace.convergenceBlend = u * 0.85;
      applyConvergenceAwakeningPose(outPose, u, st);
      setEcho(true, 'RAGE', 0.72 * (1 - u), 0.04, 0, 0);
      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Grateful';
      _cineResult.subtitle = 'Then let us move forward together.';
      _cineResult.camDist = THREE.MathUtils.lerp(1.95, 1.62, u);
      _cineResult.camHeight = 1.42;
      _cineResult.camYawOffset = 0;
      _cineResult.camLookY = 1.32;
      _cineResult.beat = 'NONE';
      _cineResult.preset = 'SORROW_GRATEFUL';
      return _cineResult;
    }

    // 5.15-7.0s: Convergence full-body transformation — calm, confident, determined (reveals Harmony — The Unbroken Soul!)
    _cineResult.weaponVisible = true;
    const u = Math.min(1, (st - 5.15) / 1.85);
    applyExpressionPreset('CONVERGENCE_RESOLVE', 'CONVERGENCE', outFace);
    outFace.convergenceBlend = 1;
    applyConvergenceDualHarmonyPose(outPose, Math.min(1, u * 1.1), st);
    if (u > 0.6) {
      applyConvergenceBalancedPose(outPose, st);
    }

    _cineResult.speaker = 'CONVERGENCE';
    _cineResult.mood = 'Harmony';
    _cineResult.subtitle =
      st < 6.1
        ? 'The blade never chose between us. Why did we?'
        : 'Two voices. One blade. One purpose.';
    _cineResult.camDist = THREE.MathUtils.lerp(1.62, 2.38, u);
    _cineResult.camHeight = THREE.MathUtils.lerp(1.42, 1.56, u);
    _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.28, 0.35, u);
    _cineResult.camLookY = 1.32;
    _cineResult.beat = 'CUT_IN';
    _cineResult.preset = 'CONVERGENCE_RESOLVE';
    return _cineResult;
  }

  // =========================================================================
  // SCENE IX — ECHO OF A FALLEN FRIEND (Victory / Peaceful Aftermath)
  // =========================================================================
  if (id === 'MOURNING_KING_DEFEAT') {
    const u = Math.min(1, st / 2.2);
    applyExpressionPreset(
      st < 3.4 ? 'SORROW_TEARFUL' : 'SORROW_GRATEFUL',
      'SORROW',
      outFace,
    );
    outFace.tearFlowStrength = st < 3.4 ? 0.78 : 0.25;
    outPose.bodyY = -0.14 * u;
    outPose.lLegX = 0.48 * u;
    outPose.lKneeX = -0.92 * u;
    outPose.torsoX = -0.2;
    outPose.headX = st < 3.4 ? -0.18 : 0.04;
    if (st < 3.4) {
      outPose.lArmX = 0.45;
      outPose.lForeX = 0.8;
      outPose.rArmX = 0.9 * u;
      outPose.rForeX = 0.32;
      outPose.fingerGripL = 0.2;
      outPose.fingerGripR = 0.18;
    } else {
      applySorrowHandOverHeartPose(outPose, st);
    }

    _cineResult.speaker = st < 3.4 ? 'BOSS' : 'SORROW';
    _cineResult.mood = st < 3.4 ? 'Memory' : 'Grateful';
    _cineResult.subtitle =
      st < 3.4
        ? '...Kael... you remembered who we were before the fracture...'
        : '...Rest gently now. We will carry the morning forward for you.';
    if (st < 3.4) {
      _cineResult.camFocusMode = 'BOSS';
      _cineResult.camDist = THREE.MathUtils.lerp(4.9, 4.1, st / 3.4);
      _cineResult.camHeight = 1.62;
      _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.34, 0.28, st / 3.4);
      _cineResult.camLookY = 1.55;
      _cineResult.camFov = 42;
    } else {
      const ku = (st - 3.4) / 3.0;
      _cineResult.camFocusMode = 'KAEL';
      _cineResult.camDist = THREE.MathUtils.lerp(1.52, 2.25, ku);
      _cineResult.camHeight = THREE.MathUtils.lerp(1.34, 1.46, ku);
      _cineResult.camYawOffset = THREE.MathUtils.lerp(0.24, -0.18, ku);
      _cineResult.camLookY = 1.24;
      _cineResult.camFov = 37;
    }
    _cineResult.beat = 'TEARS';
    _cineResult.preset = st < 3.4 ? 'TEARFUL' : 'SORROW_GRATEFUL';
    return _cineResult;
  }

  // =========================================================================
  // GUARDIAN REVEAL — THE SHATTERED SERAPH (Low-Angle + Manifestation Reaction)
  // =========================================================================
  if (id === 'SERAPH_INTRO') {
    _cineResult.weaponVisible = true;
    const isRage = activePersonality === 'RAGE';
    if (st < 3.1) {
      // Low-angle monumental reveal sweeping up wings, crown & supernatural core
      const u = st / 3.1;
      applyExpressionPreset(
        isRage ? 'INTENSE_NEUTRAL' : 'SORROW_SOLEMN',
        activePersonality,
        outFace,
      );
      if (isRage) applyRageDominantIdlePose(outPose, st);
      else if (activePersonality === 'CONVERGENCE')
        applyConvergenceBalancedPose(outPose, st);
      else applySorrowTearfulReflectionPose(outPose, 0.35, st);

      _cineResult.speaker = 'BOSS';
      _cineResult.mood = 'Awakened';
      _cineResult.subtitle =
        st < 1.2
          ? '...'
          : '...Another Warden enters the quiet sanctuary...';
      _cineResult.camFocusMode = 'BOSS';
      _cineResult.camDist = THREE.MathUtils.lerp(6.4, 4.6, u);
      _cineResult.camHeight = THREE.MathUtils.lerp(0.85, 2.55, u);
      _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.48, 0.36, u);
      _cineResult.camLookY = THREE.MathUtils.lerp(1.2, 2.65, u);
      _cineResult.camFov = 46;
      _cineResult.beat = 'NONE';
      _cineResult.preset = isRage ? 'INTENSE_NEUTRAL' : 'SORROW_SOLEMN';
      return _cineResult;
    }

    // 3.1-5.4s: Kael reaction driven by active manifestation
    const u = (st - 3.1) / 2.3;
    if (isRage) {
      applyExpressionPreset('CONFIDENT_SMIRK', 'RAGE', outFace);
      applyRageFistToChestPose(outPose, st);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Amused';
      _cineResult.subtitle = "HA! So you're the one standing in our way.";
      _cineResult.preset = 'CONFIDENT_SMIRK';
    } else {
      applyExpressionPreset(
        activePersonality === 'CONVERGENCE'
          ? 'CONVERGENCE_RESOLVE'
          : 'SORROW_COMPASSIONATE',
        activePersonality,
        outFace,
      );
      if (activePersonality === 'CONVERGENCE') {
        applyConvergenceBalancedPose(outPose, st);
      } else {
        applySorrowProtectiveOpenHandPose(outPose, st);
      }
      _cineResult.speaker =
        activePersonality === 'CONVERGENCE' ? 'CONVERGENCE' : 'SORROW';
      _cineResult.mood = 'Compassionate';
      _cineResult.subtitle =
        'What sorrow could have created something like you?';
      _cineResult.preset =
        activePersonality === 'CONVERGENCE'
          ? 'CONVERGENCE_RESOLVE'
          : 'COMPASSIONATE';
    }
    _cineResult.camFocusMode = 'KAEL';
    _cineResult.camDist = THREE.MathUtils.lerp(1.62, 2.25, u);
    _cineResult.camHeight = 1.38;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(0.24, 0, u);
    _cineResult.camLookY = 1.3;
    _cineResult.camFov = 38;
    _cineResult.beat = 'CUT_IN';
    return _cineResult;
  }

  // =========================================================================
  // GUARDIAN REVEAL — ADAPTIVE REFLECTION (Chapter 4 / Mirror Duel)
  // =========================================================================
  if (id === 'REFLECTION_INTRO') {
    _cineResult.weaponVisible = true;
    if (st < 2.2) {
      const u = st / 2.2;
      applyExpressionPreset('INTENSE_NEUTRAL', activePersonality, outFace);
      applyRageDominantIdlePose(outPose, st);
    _cineResult.speaker = 'BOSS';
    _cineResult.mood = 'Adaptive';
    _cineResult.subtitle =
      '...Does that sword reflect who you really are, or only the storm you hide?';
      _cineResult.camFocusMode = 'MIRROR';
      _cineResult.camDist = THREE.MathUtils.lerp(3.2, 1.85, u);
      _cineResult.camHeight = 1.36;
      _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.4, 0.3, u);
      _cineResult.camLookY = 1.28;
      _cineResult.camFov = 38;
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'INTENSE_NEUTRAL';
      return _cineResult;
    }
    const u = (st - 2.2) / 2.2;
    applyExpressionPreset('DEFIANCE', activePersonality, outFace);
    applyRageProtectiveStancePose(outPose, Math.min(1, u + 0.4));
    _cineResult.speaker =
      activePersonality === 'SORROW' ? 'SORROW' : 'RAGE';
    _cineResult.mood = 'Determined';
    _cineResult.subtitle =
      'Our flaws do not decide who we become.';
    _cineResult.camFocusMode = 'KAEL';
    _cineResult.camDist = THREE.MathUtils.lerp(1.68, 2.35, u);
    _cineResult.camHeight = 1.42;
    _cineResult.camYawOffset = THREE.MathUtils.lerp(0.25, 0, u);
    _cineResult.camLookY = 1.3;
    _cineResult.beat = 'NONE';
    _cineResult.preset = 'DEFIANCE';
    return _cineResult;
  }

  // =========================================================================
  // CHAPTER 6 CLIMAX — THE ARCHITECT'S VERDICT
  // =========================================================================
  if (id === 'ARCHITECT_CONFRONTATION') {
    _cineResult.weaponVisible = true;
    // 0.0-2.6s: Calm, composed Architect statement (low-angle Boss framing)
    if (st < 2.6) {
      const u = st / 2.6;
      applyExpressionPreset('CONVERGENCE_CALM', 'CONVERGENCE', outFace);
      applyConvergenceBalancedPose(outPose, st);
      _cineResult.speaker = 'BOSS';
      _cineResult.mood = 'Architect';
      _cineResult.subtitle =
        'Look at what your emotions have done to this world.';
      _cineResult.camFocusMode = 'BOSS';
      _cineResult.camDist = THREE.MathUtils.lerp(5.8, 4.4, u);
      _cineResult.camHeight = THREE.MathUtils.lerp(1.4, 2.3, u);
      _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.35, 0.25, u);
      _cineResult.camLookY = 2.35;
      _cineResult.camFov = 42;
      _cineResult.beat = 'NONE';
      _cineResult.preset = 'CONVERGENCE_CALM';
      return _cineResult;
    }

    // 2.6-4.6s: Sorrow answers with empathy
    if (st < 4.6) {
      applyExpressionPreset('SORROW_COMPASSIONATE', 'SORROW', outFace, true);
      applySorrowOpenPalmsPose(outPose, st);
      setEcho(true, 'RAGE', 1.05, 0.08, -0.15, 0);
      _cineResult.speaker = 'SORROW';
      _cineResult.mood = 'Compassionate';
      _cineResult.subtitle = 'I see the suffering.';
      _cineResult.camFocusMode = 'KAEL';
      _cineResult.camDist = 1.56;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = 0.22;
      _cineResult.camLookY = 1.32;
      _cineResult.camFov = 36;
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'COMPASSIONATE';
      return _cineResult;
    }

    // 4.6-6.5s: Rage steps forward with conviction
    if (st < 6.5) {
      applyExpressionPreset('PROTECTIVE_RAGE', 'RAGE', outFace, true);
      applyRageFistToChestPose(outPose, st);
      setEcho(true, 'SORROW', -1.05, 0.08, 0.15, 0);
      _cineResult.speaker = 'RAGE';
      _cineResult.mood = 'Protective';
      _cineResult.subtitle = 'And I see what is worth protecting.';
      _cineResult.camFocusMode = 'KAEL';
      _cineResult.camDist = 1.56;
      _cineResult.camHeight = 1.4;
      _cineResult.camYawOffset = -0.22;
      _cineResult.camLookY = 1.32;
      _cineResult.camFov = 36;
      _cineResult.beat = 'CUT_IN';
      _cineResult.preset = 'PROTECTIVE_RAGE';
      return _cineResult;
    }

    // 6.5-9.2s: Kael united in Convergence
    const u = Math.min(1, (st - 6.5) / 2.7);
    applyExpressionPreset('CONVERGENCE_RESOLVE', 'CONVERGENCE', outFace);
    outFace.convergenceBlend = 1;
    applyConvergenceDualHarmonyPose(outPose, Math.min(1, u * 1.1), st);
    _cineResult.speaker = 'CONVERGENCE';
    _cineResult.mood = 'Harmony';
    _cineResult.subtitle =
      'We don’t need a world without feelings. We need the strength to choose what we become.';
    _cineResult.camFocusMode = 'KAEL';
    _cineResult.camDist = THREE.MathUtils.lerp(1.65, 2.35, u);
    _cineResult.camHeight = THREE.MathUtils.lerp(1.4, 1.56, u);
    _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.2, 0.2, u);
    _cineResult.camLookY = 1.32;
    _cineResult.camFov = 40;
    _cineResult.beat = 'CUT_IN';
    _cineResult.preset = 'CONVERGENCE_RESOLVE';
    return _cineResult;
  }

  // =========================================================================
  // BATTLE TURNING POINT — GUARDIAN ARMOR SHATTERED
  // =========================================================================
  _cineResult.weaponVisible = true;
  const u = Math.min(1, st / 2.3);
  applyExpressionPreset(
    activePersonality === 'SORROW'
      ? 'SORROW_QUIET_RESOLVE'
      : activePersonality === 'CONVERGENCE'
        ? 'CONVERGENCE_RESOLVE'
        : 'DEFIANCE',
    activePersonality,
    outFace,
  );
  if (st < 0.65) {
    // Follow-through weapon slash recoil on armor break
    const f = st / 0.65;
    applyRageProtectiveStancePose(outPose, 1);
    outPose.torsoY = THREE.MathUtils.lerp(-0.35, 0.42, f);
    outPose.rArmX = THREE.MathUtils.lerp(1.9, 1.05, f);
    outPose.rArmY = THREE.MathUtils.lerp(-0.35, 0.55, f);
    outPose.rForeX = 0.22;
  } else if (activePersonality === 'SORROW') {
    applySorrowProtectiveOpenHandPose(outPose, st);
  } else if (activePersonality === 'CONVERGENCE') {
    applyConvergenceBalancedPose(outPose, st);
  } else {
    applyRageFistToChestPose(outPose, st);
  }

  _cineResult.speaker =
    activePersonality === 'SORROW'
      ? 'SORROW'
      : activePersonality === 'CONVERGENCE'
        ? 'CONVERGENCE'
        : 'RAGE';
  _cineResult.mood = 'Determined';
  _cineResult.subtitle =
    activePersonality === 'RAGE'
      ? 'The shell is cracked—press the attack!'
      : 'Its shield has fallen. Strike cleanly now!';
  _cineResult.kaelStepForward = Math.min(0.45, st * 0.55);
  _cineResult.camFocusMode = u < 0.48 ? 'BOSS' : 'KAEL';
  _cineResult.camDist = u < 0.48 ? 4.6 : THREE.MathUtils.lerp(1.75, 2.25, (u - 0.48) / 0.52);
  _cineResult.camHeight = u < 0.48 ? 2.05 : 1.42;
  _cineResult.camYawOffset = THREE.MathUtils.lerp(-0.35, 0.25, u);
  _cineResult.camLookY = u < 0.48 ? 2.05 : 1.3;
  _cineResult.camFov = u < 0.48 ? 43 : 38;
  _cineResult.beat = u < 0.48 ? 'SPEED_LINES' : 'CUT_IN';
  _cineResult.preset = 'DETERMINATION';
  return _cineResult;
}

export function triggerCinematicAudioCue(
  id: CinematicSceneId,
  st: number,
  cueStage: number,
  onDuckMusic: (duck: boolean) => void,
  spawnDust: (r: number, g: number, b: number, count: number) => void,
): number {
  if (id === 'SIGNATURE_TRANSITION') {
    if (st >= 0.15 && cueStage === 0) {
      gameAudio.playAmbientWindChime();
      return 1;
    }
    if (st >= 1.85 && cueStage === 1) {
      gameAudio.playRageVocalPulse(0.94, 0.2);
      return 2;
    }
    if (st >= 3.4 && cueStage === 2) {
      gameAudio.playRageVocalPulse(1.08, 0.15);
      return 3;
    }
    if (st >= 4.0 && cueStage === 3) {
      gameAudio.playRageVocalPulse(1.2, 0.16);
      return 4;
    }
    if (st >= 5.0 && cueStage === 4) {
      gameAudio.playRageVocalPulse(1.3, 0.32);
      spawnDust(1, 0.14, 0.22, 16);
      return 5;
    }
    if (st >= 6.2 && cueStage === 5) {
      onDuckMusic(true);
      gameAudio.playSharpBreath(false);
      gameAudio.playHeartbeatLubDub();
      return 6;
    }
    if (st >= 7.2 && cueStage === 6) {
      gameAudio.playHeartbeatLubDub();
      gameAudio.playSharpBreath(true);
      gameAudio.playTearChime();
      return 7;
    }
    if (st >= 8.75 && cueStage === 7) {
      gameAudio.playSorrowVocalWhisper(0.96, 0.4);
      spawnDust(0.25, 0.78, 1, 14);
      return 8;
    }
    return cueStage;
  }

  if (id === 'RAGE_TRIUMPH' && cueStage === 0) {
    gameAudio.playRageVocalPulse(1.22, 0.24);
    spawnDust(1, 0.18, 0.25, 14);
    return 1;
  }
  if (id === 'SORROW_KNEEL' && cueStage === 0) {
    onDuckMusic(true);
    gameAudio.playHeartbeatLubDub();
    gameAudio.playSorrowVocalWhisper(0.95, 0.38);
    gameAudio.playTearChime();
    spawnDust(0.25, 0.78, 1, 12);
    return 1;
  }
  if (id === 'INTERNAL_ARGUMENT') {
    if (st >= 0.2 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playRageVocalPulse(1.06, 0.18);
      return 1;
    }
    if (st >= 2.4 && cueStage === 1) {
      gameAudio.playSorrowVocalWhisper(0.98, 0.32);
      return 2;
    }
    if (st >= 4.6 && cueStage === 2) {
      gameAudio.playSharpBreath(false);
      gameAudio.playHeartbeatLubDub();
      return 3;
    }
    if (st >= 5.75 && cueStage === 3) {
      gameAudio.playRageVocalPulse(0.92, 0.22);
      spawnDust(1, 0.28, 0.28, 10);
      return 4;
    }
    return cueStage;
  }
  if (id === 'RAGE_PROTECTS' && cueStage === 0) {
    gameAudio.playSwordClash();
    gameAudio.playRageVocalPulse(1.1, 0.22);
    spawnDust(1, 0.25, 0.25, 16);
    return 1;
  }
  if (id === 'RAGE_SILENCED') {
    if (st >= 0.15 && cueStage === 0) {
      gameAudio.playRageVocalPulse(1.18, 0.18);
      return 1;
    }
    if (st >= 1.65 && cueStage === 1) {
      onDuckMusic(true);
      gameAudio.playSharpBreath(true);
      gameAudio.playHeartbeatLubDub();
      return 2;
    }
    return cueStage;
  }
  if (id === 'SORROW_RESOLVE') {
    if (st >= 0.2 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playTearChime();
      gameAudio.playSorrowVocalWhisper(0.96, 0.34);
      return 1;
    }
    if (st >= 2.0 && cueStage === 1) {
      gameAudio.playHeartbeatLubDub();
      return 2;
    }
    if (st >= 2.85 && cueStage === 2) {
      gameAudio.playPowerupChime();
      spawnDust(0.25, 0.82, 1, 16);
      return 3;
    }
    return cueStage;
  }
  if (id === 'EMOTIONAL_HARMONY') {
    if (st >= 0.2 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playHeartbeatLubDub();
      return 1;
    }
    if (st >= 4.0 && cueStage === 1) {
      gameAudio.playSanctuaryBloom();
      return 2;
    }
    if (st >= 5.15 && cueStage === 2) {
      gameAudio.playConvergenceHarmony();
      spawnDust(1, 0.84, 0.3, 22);
      return 3;
    }
    return cueStage;
  }
  if (id === 'MOURNING_KING_DEFEAT') {
    if (st >= 0.2 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playHeartbeatLubDub();
      gameAudio.playTearChime();
      spawnDust(0.3, 0.78, 1.0, 16);
      return 1;
    }
    if (st >= 3.4 && cueStage === 1) {
      gameAudio.playSorrowVocalWhisper(0.95, 0.42);
      return 2;
    }
    return cueStage;
  }
  if (id === 'SERAPH_INTRO') {
    if (st >= 0.15 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playAmbientWindChime();
      return 1;
    }
    if (st >= 1.2 && cueStage === 1) {
      gameAudio.playBossPhaseTransition(1);
      return 2;
    }
    if (st >= 3.1 && cueStage === 2) {
      gameAudio.playConfirmSelect();
      return 3;
    }
    return cueStage;
  }
  if (id === 'REFLECTION_INTRO' && cueStage === 0) {
    onDuckMusic(true);
    gameAudio.playRealmShift(true);
    return 1;
  }
  if (id === 'ARCHITECT_CONFRONTATION') {
    if (st >= 0.15 && cueStage === 0) {
      onDuckMusic(true);
      gameAudio.playBossPhaseTransition(2);
      return 1;
    }
    if (st >= 6.5 && cueStage === 1) {
      gameAudio.playConvergenceHarmony();
      spawnDust(1, 0.84, 0.3, 18);
      return 2;
    }
    return cueStage;
  }
  if (id === 'GUARDIAN_ARMOR_BREAK' && cueStage === 0) {
    gameAudio.playArmorBreak();
    spawnDust(0.96, 0.82, 0.44, 16);
    return 1;
  }
  return cueStage;
}
