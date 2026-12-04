import type {Personality} from '../types';

export type FacialExpressionPreset =
  // Legacy / shared presets (preserved for full compatibility)
  | 'NEUTRAL'
  | 'CALM'
  | 'SINISTER_SMILE'
  | 'MANIACAL_LAUGHTER'
  | 'ANGER'
  | 'DETERMINATION'
  | 'SURPRISE'
  | 'SADNESS'
  | 'CRYING'
  | 'SHOCK'
  | 'EXHAUSTION'
  | 'RELIEF'
  // Rage — The Unbroken Flame (exclusive)
  | 'INTENSE_NEUTRAL'
  | 'CONFIDENT_SMIRK'
  | 'VILLAINOUS_LAUGHTER'
  | 'DEFIANCE'
  | 'PROTECTIVE_RAGE'
  | 'REFLECTIVE'
  // Sorrow — The Silent Tide (exclusive — Project Persona: Dual Identity)
  | 'SORROW_SOLEMN'
  | 'SORROW_DEEP_GRIEF'
  | 'SORROW_PRAYERFUL'
  | 'SORROW_COMPASSIONATE'
  | 'SORROW_TEARFUL'
  | 'SORROW_GRATEFUL'
  | 'SORROW_QUIET_RESOLVE'
  // Sorrow legacy aliases (mapped to the exact same solemn profiles)
  | 'SOMBER_NEUTRAL'
  | 'DEEP_SORROW'
  | 'PRAYERFUL'
  | 'TEARFUL'
  | 'COMPASSIONATE'
  | 'GRATEFUL'
  | 'QUIET_RESOLVE'
  // Convergence — Harmony of Souls (exclusive)
  | 'CONVERGENCE_CALM'
  | 'CONVERGENCE_RESOLVE'
  | 'CONVERGENCE_SMILE';

/**
 * Manifestation-separated mouth modes:
 * - Rage exclusive: FROWN, SMIRK, GRIN, LAUGH
 * - Sorrow / Convergence: CALM, SAD, GENTLE_SMILE
 * - Shared: CALM, SHOCK
 */
export type MouthMode =
  | 'CALM'
  | 'FROWN'
  | 'SMIRK'
  | 'GRIN'
  | 'LAUGH'
  | 'GENTLE_SMILE'
  | 'SHOCK'
  | 'SAD';

export const EXPRESSION_OWNER: Record<
  FacialExpressionPreset,
  Personality | 'SHARED'
> = {
  NEUTRAL: 'SHARED',
  CALM: 'SHARED',
  DETERMINATION: 'SHARED',
  SURPRISE: 'SHARED',
  SHOCK: 'SHARED',
  EXHAUSTION: 'SHARED',
  RELIEF: 'SHARED',
  // RAGE EXCLUSIVE
  INTENSE_NEUTRAL: 'RAGE',
  CONFIDENT_SMIRK: 'RAGE',
  SINISTER_SMILE: 'RAGE',
  VILLAINOUS_LAUGHTER: 'RAGE',
  MANIACAL_LAUGHTER: 'RAGE',
  ANGER: 'RAGE',
  DEFIANCE: 'RAGE',
  PROTECTIVE_RAGE: 'RAGE',
  REFLECTIVE: 'RAGE',
  // SORROW EXCLUSIVE
  SORROW_SOLEMN: 'SORROW',
  SORROW_DEEP_GRIEF: 'SORROW',
  SORROW_PRAYERFUL: 'SORROW',
  SORROW_COMPASSIONATE: 'SORROW',
  SORROW_TEARFUL: 'SORROW',
  SORROW_GRATEFUL: 'SORROW',
  SORROW_QUIET_RESOLVE: 'SORROW',
  SOMBER_NEUTRAL: 'SORROW',
  DEEP_SORROW: 'SORROW',
  PRAYERFUL: 'SORROW',
  TEARFUL: 'SORROW',
  COMPASSIONATE: 'SORROW',
  GRATEFUL: 'SORROW',
  QUIET_RESOLVE: 'SORROW',
  SADNESS: 'SORROW',
  CRYING: 'SORROW',
  // CONVERGENCE EXCLUSIVE
  CONVERGENCE_CALM: 'CONVERGENCE',
  CONVERGENCE_RESOLVE: 'CONVERGENCE',
  CONVERGENCE_SMILE: 'CONVERGENCE',
};

export const MOUTH_MODE_OWNER: Record<MouthMode, Personality | 'SHARED'> = {
  CALM: 'SHARED',
  SHOCK: 'SHARED',
  FROWN: 'RAGE',
  SMIRK: 'RAGE',
  GRIN: 'RAGE',
  LAUGH: 'RAGE',
  GENTLE_SMILE: 'SHARED', // Allowed for Sorrow & Convergence; sanitized away from Rage below
  SAD: 'SORROW',
};

export function enforceExpressionOwnership(
  preset: FacialExpressionPreset,
  manifestation: Personality,
): FacialExpressionPreset {
  const owner = EXPRESSION_OWNER[preset];
  if (owner === 'SHARED' || owner === manifestation) {
    return preset;
  }
  return getPersonalityNeutralPreset(manifestation);
}

export function enforceMouthOwnership(
  mode: MouthMode,
  manifestation: Personality,
): MouthMode {
  if (manifestation === 'RAGE') {
    if (mode === 'SAD' || mode === 'GENTLE_SMILE') return 'FROWN';
    return mode;
  }
  if (manifestation === 'SORROW') {
    if (
      mode === 'LAUGH' ||
      mode === 'SMIRK' ||
      mode === 'GRIN' ||
      mode === 'FROWN'
    ) {
      return 'CALM';
    }
    return mode;
  }
  // CONVERGENCE
  if (mode === 'LAUGH' || mode === 'SMIRK' || mode === 'GRIN') {
    return 'CALM';
  }
  return mode;
}

export interface FacialRigState {
  sorrowBlend: number; // 0 = Rage crimson, 1 = Sorrow cyan
  convergenceBlend: number; // 0..1 balanced dual-soul heterochromia
  /**
   * Verified Front-Facing Eyebrow Coordinate Convention:
   *  - Negative (< 0): INNER eyebrow end slopes DOWN toward the nose bridge (fierce / angry / intimidating)
   *  - Positive (> 0): INNER eyebrow end rises UP toward the center forehead (solemn / grieving / compassionate)
   */
  leftBrowAngle: number;
  rightBrowAngle: number;
  leftBrowY: number;
  rightBrowY: number;
  browShadowOpacity: number;
  leftLidTop: number; // 0.03 wide open .. 0.98 closed
  rightLidTop: number;
  leftLidBottom: number; // 0.0 relaxed .. 0.44 lifted by tension/smile/squint/tears
  rightLidBottom: number;
  eyeOpenScale: number;
  lookX: number;
  lookY: number;
  pupilScale: number;
  eyeGlow: number;
  mouthMode: MouthMode;
  mouthOpenY: number;
  mouthWidthX: number;
  mouthTilt: number;
  cheekLift: number;
  jawOpen: number;
  headTiltPitch: number;
  headTiltRoll: number;
  suppressBlink: boolean;
  tearPoolOpacity: number;
  tearFlowStrength: number;
}

/** Personality-specific clean neutral facial defaults (prevents cross-manifestation residue). */
export function getPersonalityNeutralPreset(
  personality: Personality,
): FacialExpressionPreset {
  if (personality === 'SORROW') return 'SORROW_SOLEMN';
  if (personality === 'CONVERGENCE') return 'CONVERGENCE_CALM';
  return 'INTENSE_NEUTRAL';
}

export function createDefaultFacialState(
  personality: Personality = 'RAGE',
): FacialRigState {
  const state: FacialRigState = {
    sorrowBlend: 0,
    convergenceBlend: 0,
    leftBrowAngle: -0.38,
    rightBrowAngle: -0.38,
    leftBrowY: 0.032,
    rightBrowY: 0.032,
    browShadowOpacity: 0.5,
    leftLidTop: 0.32,
    rightLidTop: 0.32,
    leftLidBottom: 0.18,
    rightLidBottom: 0.18,
    eyeOpenScale: 0.87,
    lookX: 0,
    lookY: 0,
    pupilScale: 0.82,
    eyeGlow: 1.54,
    mouthMode: 'FROWN',
    mouthOpenY: 1.0,
    mouthWidthX: 0.96,
    mouthTilt: 0,
    cheekLift: 0.06,
    jawOpen: 0,
    headTiltPitch: 0,
    headTiltRoll: 0,
    suppressBlink: false,
    tearPoolOpacity: 0,
    tearFlowStrength: 0,
  };
  applyExpressionPreset(
    getPersonalityNeutralPreset(personality),
    personality,
    state,
  );
  return state;
}

/**
 * Maps a contextual dialogue speaker + mood string into a manifestation-appropriate expression preset.
 */
export function resolveDialogueExpressionPreset(
  personality: Personality,
  moodText?: string,
): FacialExpressionPreset {
  const m = (moodText || '').toLowerCase();
  if (personality === 'CONVERGENCE') {
    if (
      m.includes('warm') ||
      m.includes('gentle') ||
      m.includes('relief') ||
      m.includes('smile')
    ) {
      return 'CONVERGENCE_SMILE';
    }
    if (
      m.includes('determin') ||
      m.includes('protect') ||
      m.includes('intense') ||
      m.includes('focus')
    ) {
      return 'CONVERGENCE_RESOLVE';
    }
    return 'CONVERGENCE_CALM';
  }
  if (personality === 'RAGE') {
    if (m.includes('maniacal') || m.includes('laugh')) {
      return 'VILLAINOUS_LAUGHTER';
    }
    if (m.includes('protect') || m.includes('tsundere')) {
      return 'PROTECTIVE_RAGE';
    }
    if (m.includes('reflect') || m.includes('guarded') || m.includes('quiet')) {
      return 'REFLECTIVE';
    }
    if (
      m.includes('defian') ||
      m.includes('mock') ||
      m.includes('arrogant') ||
      m.includes('challeng')
    ) {
      return 'DEFIANCE';
    }
    if (
      m.includes('sinister') ||
      m.includes('smug') ||
      m.includes('amused') ||
      m.includes('triumph')
    ) {
      return 'CONFIDENT_SMIRK';
    }
    if (m.includes('shock') || m.includes('surpris') || m.includes('silent')) {
      return 'SHOCK';
    }
    if (m.includes('angry') || m.includes('furious') || m.includes('intense')) {
      return 'ANGER';
    }
    return 'INTENSE_NEUTRAL';
  }
  // SORROW
  if (m.includes('pray') || m.includes('serene') || m.includes('meditat')) {
    return 'SORROW_PRAYERFUL';
  }
  if (
    m.includes('grate') ||
    m.includes('warm') ||
    m.includes('gentle') ||
    m.includes('relief')
  ) {
    return 'SORROW_GRATEFUL';
  }
  if (m.includes('compassion') || m.includes('reassur')) {
    return 'SORROW_COMPASSIONATE';
  }
  if (m.includes('griev') || m.includes('broken') || m.includes('heart')) {
    return 'SORROW_DEEP_GRIEF';
  }
  if (
    m.includes('sad') ||
    m.includes('tear') ||
    m.includes('cry') ||
    m.includes('shaken')
  ) {
    return 'SORROW_TEARFUL';
  }
  if (m.includes('shock') || m.includes('breathless')) {
    return 'SHOCK';
  }
  if (m.includes('determin') || m.includes('focus') || m.includes('resolve')) {
    return 'SORROW_QUIET_RESOLVE';
  }
  return 'SORROW_SOLEMN';
}

export function applyExpressionPreset(
  preset: FacialExpressionPreset,
  personality: Personality,
  out: FacialRigState,
  allowCrossManifestation = false,
): void {
  const safePreset = allowCrossManifestation
    ? preset
    : enforceExpressionOwnership(preset, personality);

  const isSorrow = personality === 'SORROW';
  const isConv = personality === 'CONVERGENCE';

  // Fully initialize EVERY field so zero leftover angles/tears/mouth scales survive
  out.sorrowBlend = isConv ? 0.5 : isSorrow ? 1 : 0;
  out.convergenceBlend = isConv ? 1 : 0;
  out.leftBrowAngle = isSorrow ? 0.2 : isConv ? -0.06 : -0.38;
  out.rightBrowAngle = isSorrow ? 0.2 : isConv ? -0.04 : -0.38;
  out.leftBrowY = isSorrow ? 0.043 : isConv ? 0.039 : 0.032;
  out.rightBrowY = isSorrow ? 0.043 : isConv ? 0.039 : 0.032;
  out.browShadowOpacity = isSorrow ? 0.06 : isConv ? 0.16 : 0.5;
  out.leftLidTop = isSorrow ? 0.24 : isConv ? 0.16 : 0.32;
  out.rightLidTop = isSorrow ? 0.24 : isConv ? 0.16 : 0.32;
  out.leftLidBottom = isSorrow ? 0.12 : isConv ? 0.1 : 0.18;
  out.rightLidBottom = isSorrow ? 0.12 : isConv ? 0.1 : 0.18;
  out.eyeOpenScale = isSorrow ? 1.02 : isConv ? 0.97 : 0.87;
  out.lookX = 0;
  out.lookY = 0;
  out.pupilScale = isSorrow ? 1.03 : isConv ? 0.96 : 0.82;
  out.eyeGlow = isConv ? 1.44 : isSorrow ? 1.28 : 1.56;
  out.mouthMode = isSorrow ? 'SAD' : isConv ? 'CALM' : 'FROWN';
  out.mouthOpenY = 1.0;
  out.mouthWidthX = 0.96;
  out.mouthTilt = 0;
  out.cheekLift = 0;
  out.jawOpen = 0;
  out.headTiltPitch = 0;
  out.headTiltRoll = 0;
  out.suppressBlink = false;
  out.tearPoolOpacity = 0;
  out.tearFlowStrength = 0;

  switch (safePreset) {
    // =======================================================================
    // RAGE — THE UNBROKEN FLAME (Unmistakably fierce, intense & charismatic!)
    // =======================================================================
    case 'INTENSE_NEUTRAL':
      out.leftBrowAngle = -0.38;
      out.rightBrowAngle = -0.38;
      out.leftBrowY = 0.032;
      out.rightBrowY = 0.032;
      out.browShadowOpacity = 0.52;
      out.leftLidTop = 0.32;
      out.rightLidTop = 0.32;
      out.leftLidBottom = 0.2;
      out.rightLidBottom = 0.2;
      out.eyeOpenScale = 0.86;
      out.pupilScale = 0.82;
      out.eyeGlow = 1.58;
      out.mouthMode = 'FROWN';
      out.mouthOpenY = 0.96;
      out.mouthWidthX = 0.95;
      out.mouthTilt = -0.02;
      out.headTiltPitch = -0.06;
      break;

    case 'CONFIDENT_SMIRK':
    case 'SINISTER_SMILE':
      out.leftBrowAngle = -0.42;
      out.rightBrowAngle = -0.14;
      out.leftBrowY = 0.031;
      out.rightBrowY = 0.042;
      out.browShadowOpacity = 0.54;
      out.leftLidTop = 0.36;
      out.rightLidTop = 0.26;
      out.leftLidBottom = 0.24;
      out.rightLidBottom = 0.2;
      out.eyeOpenScale = 0.86;
      out.pupilScale = 0.8;
      out.eyeGlow = 1.68;
      out.mouthMode = 'SMIRK';
      out.mouthOpenY = 1.02;
      out.mouthWidthX = 1.14;
      out.mouthTilt = 0.17;
      out.cheekLift = 0.34;
      out.headTiltRoll = 0.05;
      break;

    case 'VILLAINOUS_LAUGHTER':
    case 'MANIACAL_LAUGHTER':
      out.leftBrowAngle = -0.48;
      out.rightBrowAngle = -0.4;
      out.leftBrowY = 0.038;
      out.rightBrowY = 0.043;
      out.browShadowOpacity = 0.58;
      out.leftLidTop = 0.4;
      out.rightLidTop = 0.38;
      out.leftLidBottom = 0.4;
      out.rightLidBottom = 0.4;
      out.eyeOpenScale = 0.84;
      out.pupilScale = 0.7;
      out.eyeGlow = 1.86;
      out.mouthMode = 'LAUGH';
      out.mouthOpenY = 1.32;
      out.mouthWidthX = 1.2;
      out.mouthTilt = 0.06;
      out.cheekLift = 0.8;
      out.jawOpen = 0.88;
      out.headTiltPitch = 0.09;
      out.suppressBlink = true;
      break;

    case 'ANGER':
      out.leftBrowAngle = -0.48;
      out.rightBrowAngle = -0.48;
      out.leftBrowY = 0.03;
      out.rightBrowY = 0.03;
      out.browShadowOpacity = 0.64;
      out.leftLidTop = 0.3;
      out.rightLidTop = 0.3;
      out.leftLidBottom = 0.28;
      out.rightLidBottom = 0.28;
      out.eyeOpenScale = 0.86;
      out.pupilScale = 0.76;
      out.eyeGlow = 1.82;
      out.mouthMode = 'FROWN';
      out.mouthOpenY = 1.18;
      out.mouthWidthX = 1.06;
      out.mouthTilt = -0.04;
      out.cheekLift = 0.24;
      out.headTiltPitch = -0.08;
      break;

    case 'DEFIANCE':
      out.leftBrowAngle = -0.4;
      out.rightBrowAngle = -0.18;
      out.leftBrowY = 0.031;
      out.rightBrowY = 0.041;
      out.browShadowOpacity = 0.56;
      out.leftLidTop = 0.34;
      out.rightLidTop = 0.28;
      out.leftLidBottom = 0.24;
      out.rightLidBottom = 0.22;
      out.eyeOpenScale = 0.86;
      out.pupilScale = 0.8;
      out.eyeGlow = 1.68;
      out.mouthMode = 'GRIN';
      out.mouthOpenY = 1.04;
      out.mouthWidthX = 1.1;
      out.mouthTilt = 0.1;
      out.cheekLift = 0.36;
      out.jawOpen = 0.28;
      out.headTiltPitch = -0.09;
      out.lookY = 0.38;
      break;

    case 'PROTECTIVE_RAGE':
      out.leftBrowAngle = -0.44;
      out.rightBrowAngle = -0.44;
      out.leftBrowY = 0.031;
      out.rightBrowY = 0.031;
      out.browShadowOpacity = 0.56;
      out.leftLidTop = 0.24;
      out.rightLidTop = 0.24;
      out.leftLidBottom = 0.22;
      out.rightLidBottom = 0.22;
      out.eyeOpenScale = 0.9;
      out.pupilScale = 0.84;
      out.eyeGlow = 1.72;
      out.mouthMode = 'FROWN';
      out.mouthOpenY = 1.05;
      out.mouthWidthX = 0.98;
      out.mouthTilt = -0.02;
      out.headTiltPitch = -0.05;
      break;

    case 'REFLECTIVE':
      out.leftBrowAngle = -0.16;
      out.rightBrowAngle = -0.16;
      out.leftBrowY = 0.038;
      out.rightBrowY = 0.038;
      out.browShadowOpacity = 0.28;
      out.leftLidTop = 0.36;
      out.rightLidTop = 0.36;
      out.leftLidBottom = 0.14;
      out.rightLidBottom = 0.14;
      out.eyeOpenScale = 0.9;
      out.pupilScale = 0.92;
      out.eyeGlow = 1.28;
      out.lookY = -0.32;
      out.mouthMode = 'CALM';
      out.mouthOpenY = 0.94;
      out.mouthWidthX = 0.88;
      out.mouthTilt = -0.03;
      out.headTiltPitch = -0.08;
      break;

    // =======================================================================
    // SORROW — THE SILENT TIDE (Solemn, compassionate, prayerful warrior!)
    // =======================================================================
    case 'SORROW_SOLEMN':
    case 'SOMBER_NEUTRAL':
    case 'CALM':
      out.leftBrowAngle = 0.2;
      out.rightBrowAngle = 0.2;
      out.leftBrowY = 0.043;
      out.rightBrowY = 0.043;
      out.browShadowOpacity = 0.05;
      out.leftLidTop = 0.26;
      out.rightLidTop = 0.26;
      out.leftLidBottom = 0.12;
      out.rightLidBottom = 0.12;
      out.eyeOpenScale = 1.02;
      out.pupilScale = 1.03;
      out.eyeGlow = 1.28;
      out.lookY = -0.18;
      out.mouthMode = 'SAD';
      out.mouthOpenY = 0.84;
      out.mouthWidthX = 0.88;
      out.mouthTilt = 0;
      out.tearPoolOpacity = 0.18;
      out.headTiltPitch = -0.05;
      break;

    case 'SORROW_DEEP_GRIEF':
    case 'DEEP_SORROW':
    case 'SADNESS':
      out.leftBrowAngle = 0.34;
      out.rightBrowAngle = 0.34;
      out.leftBrowY = 0.047;
      out.rightBrowY = 0.047;
      out.browShadowOpacity = 0.07;
      out.leftLidTop = 0.28;
      out.rightLidTop = 0.28;
      out.leftLidBottom = 0.2;
      out.rightLidBottom = 0.2;
      out.eyeOpenScale = 1.03;
      out.pupilScale = 1.05;
      out.eyeGlow = 1.3;
      out.lookY = -0.26;
      out.mouthMode = 'SAD';
      out.mouthOpenY = 1.08;
      out.mouthWidthX = 0.94;
      out.mouthTilt = 0;
      out.cheekLift = 0.18;
      out.tearPoolOpacity = 0.64;
      out.tearFlowStrength = 0.22;
      out.headTiltPitch = -0.09;
      break;

    case 'SORROW_PRAYERFUL':
    case 'PRAYERFUL':
      out.leftBrowAngle = 0.22;
      out.rightBrowAngle = 0.22;
      out.leftBrowY = 0.044;
      out.rightBrowY = 0.044;
      out.browShadowOpacity = 0.04;
      out.leftLidTop = 0.97; // serene gently closed eyes in prayer
      out.rightLidTop = 0.97;
      out.leftLidBottom = 0.16;
      out.rightLidBottom = 0.16;
      out.eyeGlow = 1.18;
      out.mouthMode = 'CALM';
      out.mouthOpenY = 0.9;
      out.mouthWidthX = 0.82;
      out.mouthTilt = 0;
      out.headTiltPitch = -0.15;
      out.suppressBlink = true;
      break;

    case 'SORROW_TEARFUL':
    case 'TEARFUL':
    case 'CRYING':
      out.leftBrowAngle = 0.36;
      out.rightBrowAngle = 0.36;
      out.leftBrowY = 0.049;
      out.rightBrowY = 0.049;
      out.browShadowOpacity = 0.07;
      out.leftLidTop = 0.28;
      out.rightLidTop = 0.28;
      out.leftLidBottom = 0.26;
      out.rightLidBottom = 0.26;
      out.eyeOpenScale = 1.03;
      out.pupilScale = 1.06;
      out.eyeGlow = 1.36;
      out.mouthMode = 'SAD';
      out.mouthOpenY = 1.1;
      out.mouthWidthX = 0.98;
      out.mouthTilt = 0;
      out.cheekLift = 0.26;
      out.tearPoolOpacity = 0.88;
      out.tearFlowStrength = safePreset === 'CRYING' ? 0.94 : 0.62;
      out.headTiltPitch = -0.09;
      break;

    case 'SORROW_COMPASSIONATE':
    case 'COMPASSIONATE':
      out.leftBrowAngle = 0.24;
      out.rightBrowAngle = 0.24;
      out.leftBrowY = 0.046;
      out.rightBrowY = 0.046;
      out.browShadowOpacity = 0.04;
      out.leftLidTop = 0.17;
      out.rightLidTop = 0.17;
      out.leftLidBottom = 0.18;
      out.rightLidBottom = 0.18;
      out.eyeOpenScale = 1.05;
      out.pupilScale = 1.05;
      out.eyeGlow = 1.4;
      out.mouthMode = 'GENTLE_SMILE';
      out.mouthOpenY = 0.88;
      out.mouthWidthX = 0.86;
      out.mouthTilt = 0;
      out.cheekLift = 0.2;
      out.tearPoolOpacity = 0.32;
      break;

    case 'SORROW_GRATEFUL':
    case 'GRATEFUL':
    case 'RELIEF':
      out.leftBrowAngle = 0.16;
      out.rightBrowAngle = 0.16;
      out.leftBrowY = 0.045;
      out.rightBrowY = 0.045;
      out.browShadowOpacity = 0.04;
      out.leftLidTop = 0.22;
      out.rightLidTop = 0.22;
      out.leftLidBottom = 0.26;
      out.rightLidBottom = 0.26;
      out.eyeOpenScale = 1.02;
      out.pupilScale = 1.03;
      out.eyeGlow = 1.42;
      out.mouthMode = 'GENTLE_SMILE';
      out.mouthOpenY = 0.98;
      out.mouthWidthX = 0.92;
      out.mouthTilt = 0;
      out.cheekLift = 0.36;
      out.tearPoolOpacity = safePreset === 'RELIEF' ? 0.28 : 0.18;
      break;

    case 'SORROW_QUIET_RESOLVE':
    case 'QUIET_RESOLVE':
      out.leftBrowAngle = 0.08; // solemn inner warmth combined with focused quiet courage
      out.rightBrowAngle = 0.08;
      out.leftBrowY = 0.04;
      out.rightBrowY = 0.04;
      out.browShadowOpacity = 0.12;
      out.leftLidTop = 0.18;
      out.rightLidTop = 0.18;
      out.leftLidBottom = 0.14;
      out.rightLidBottom = 0.14;
      out.eyeOpenScale = 1.02;
      out.pupilScale = 1.0;
      out.eyeGlow = 1.44;
      out.mouthMode = 'CALM';
      out.mouthOpenY = 1.0;
      out.mouthWidthX = 0.9;
      out.mouthTilt = 0;
      out.tearPoolOpacity = 0.14;
      break;

    // =======================================================================
    // CONVERGENCE — HARMONY OF SOULS
    // =======================================================================
    case 'CONVERGENCE_CALM':
      out.leftBrowAngle = -0.1;
      out.rightBrowAngle = -0.06;
      out.leftBrowY = 0.039;
      out.rightBrowY = 0.04;
      out.browShadowOpacity = 0.16;
      out.leftLidTop = 0.18;
      out.rightLidTop = 0.18;
      out.leftLidBottom = 0.12;
      out.rightLidBottom = 0.12;
      out.eyeOpenScale = 0.98;
      out.pupilScale = 0.96;
      out.eyeGlow = 1.48;
      out.mouthMode = 'CALM';
      out.mouthOpenY = 1.0;
      out.mouthWidthX = 0.94;
      out.mouthTilt = 0.02;
      break;

    case 'CONVERGENCE_RESOLVE':
      out.leftBrowAngle = -0.24;
      out.rightBrowAngle = -0.2;
      out.leftBrowY = 0.036;
      out.rightBrowY = 0.037;
      out.browShadowOpacity = 0.28;
      out.leftLidTop = 0.2;
      out.rightLidTop = 0.2;
      out.leftLidBottom = 0.16;
      out.rightLidBottom = 0.16;
      out.eyeOpenScale = 0.95;
      out.pupilScale = 0.92;
      out.eyeGlow = 1.6;
      out.mouthMode = 'CALM';
      out.mouthOpenY = 1.0;
      out.mouthWidthX = 0.94;
      out.mouthTilt = 0;
      break;

    case 'CONVERGENCE_SMILE':
      out.leftBrowAngle = -0.06;
      out.rightBrowAngle = 0.02;
      out.leftBrowY = 0.041;
      out.rightBrowY = 0.042;
      out.browShadowOpacity = 0.12;
      out.leftLidTop = 0.2;
      out.rightLidTop = 0.2;
      out.leftLidBottom = 0.22;
      out.rightLidBottom = 0.22;
      out.eyeOpenScale = 0.98;
      out.pupilScale = 0.98;
      out.eyeGlow = 1.52;
      out.mouthMode = 'GENTLE_SMILE';
      out.mouthOpenY = 1.0;
      out.mouthWidthX = 1.0;
      out.mouthTilt = 0.04;
      out.cheekLift = 0.34;
      break;

    // =======================================================================
    // SHARED / GENERAL PRESETS
    // =======================================================================
    case 'NEUTRAL':
      applyExpressionPreset(
        getPersonalityNeutralPreset(personality),
        personality,
        out,
        allowCrossManifestation,
      );
      break;

    case 'DETERMINATION':
      applyExpressionPreset(
        isSorrow
          ? 'SORROW_QUIET_RESOLVE'
          : isConv
            ? 'CONVERGENCE_RESOLVE'
            : 'PROTECTIVE_RAGE',
        personality,
        out,
        allowCrossManifestation,
      );
      break;

    case 'SURPRISE':
      out.leftBrowAngle = 0.16;
      out.rightBrowAngle = 0.16;
      out.leftBrowY = 0.05;
      out.rightBrowY = 0.05;
      out.browShadowOpacity = 0.06;
      out.leftLidTop = 0.03;
      out.rightLidTop = 0.03;
      out.leftLidBottom = 0.0;
      out.rightLidBottom = 0.0;
      out.eyeOpenScale = 1.08;
      out.pupilScale = 0.72;
      out.mouthMode = 'SHOCK';
      out.mouthOpenY = 0.84;
      out.mouthWidthX = 0.82;
      out.jawOpen = 0.36;
      out.mouthTilt = 0;
      break;

    case 'SHOCK':
      out.leftBrowAngle = 0.14;
      out.rightBrowAngle = 0.14;
      out.leftBrowY = 0.05;
      out.rightBrowY = 0.05;
      out.browShadowOpacity = 0.08;
      out.leftLidTop = 0.02;
      out.rightLidTop = 0.02;
      out.leftLidBottom = 0.0;
      out.rightLidBottom = 0.0;
      out.eyeOpenScale = 1.1;
      out.pupilScale = 0.6;
      out.eyeGlow = 1.14;
      out.mouthMode = 'SHOCK';
      out.mouthOpenY = 0.96;
      out.mouthWidthX = 0.86;
      out.jawOpen = 0.5;
      out.mouthTilt = 0;
      out.tearPoolOpacity = isSorrow ? 0.36 : 0;
      break;

    case 'EXHAUSTION':
      out.leftBrowAngle = 0.18;
      out.rightBrowAngle = 0.18;
      out.leftBrowY = 0.042;
      out.rightBrowY = 0.042;
      out.browShadowOpacity = 0.14;
      out.leftLidTop = 0.44;
      out.rightLidTop = 0.44;
      out.leftLidBottom = 0.18;
      out.rightLidBottom = 0.18;
      out.eyeGlow = 1.06;
      out.mouthMode = isSorrow ? 'SAD' : 'FROWN';
      out.mouthOpenY = 0.9;
      out.mouthWidthX = 0.9;
      out.mouthTilt = 0;
      out.tearPoolOpacity = isSorrow ? 0.24 : 0;
      out.headTiltPitch = -0.1;
      break;
  }

  if (!allowCrossManifestation) {
    out.mouthMode = enforceMouthOwnership(out.mouthMode, personality);
    if (personality !== 'SORROW') {
      out.tearPoolOpacity = 0;
      out.tearFlowStrength = 0;
    }
  }
}

export function dampFacialState(
  cur: FacialRigState,
  target: FacialRigState,
  rate: number,
  dt: number,
): void {
  const k = 1 - Math.exp(-rate * dt);
  cur.sorrowBlend += (target.sorrowBlend - cur.sorrowBlend) * k;
  cur.convergenceBlend += (target.convergenceBlend - cur.convergenceBlend) * k;
  cur.leftBrowAngle += (target.leftBrowAngle - cur.leftBrowAngle) * k;
  cur.rightBrowAngle += (target.rightBrowAngle - cur.rightBrowAngle) * k;
  cur.leftBrowY += (target.leftBrowY - cur.leftBrowY) * k;
  cur.rightBrowY += (target.rightBrowY - cur.rightBrowY) * k;
  cur.browShadowOpacity +=
    (target.browShadowOpacity - cur.browShadowOpacity) * k;
  cur.leftLidTop += (target.leftLidTop - cur.leftLidTop) * k;
  cur.rightLidTop += (target.rightLidTop - cur.rightLidTop) * k;
  cur.leftLidBottom += (target.leftLidBottom - cur.leftLidBottom) * k;
  cur.rightLidBottom += (target.rightLidBottom - cur.rightLidBottom) * k;
  cur.eyeOpenScale += (target.eyeOpenScale - cur.eyeOpenScale) * k;
  cur.lookX += (target.lookX - cur.lookX) * k;
  cur.lookY += (target.lookY - cur.lookY) * k;
  cur.pupilScale += (target.pupilScale - cur.pupilScale) * k;
  cur.eyeGlow += (target.eyeGlow - cur.eyeGlow) * k;
  cur.mouthMode = target.mouthMode;
  cur.mouthOpenY += (target.mouthOpenY - cur.mouthOpenY) * k;
  cur.mouthWidthX += (target.mouthWidthX - cur.mouthWidthX) * k;
  cur.mouthTilt += (target.mouthTilt - cur.mouthTilt) * k;
  cur.cheekLift += (target.cheekLift - cur.cheekLift) * k;
  cur.jawOpen += (target.jawOpen - cur.jawOpen) * k;
  cur.headTiltPitch += (target.headTiltPitch - cur.headTiltPitch) * k;
  cur.headTiltRoll += (target.headTiltRoll - cur.headTiltRoll) * k;
  cur.suppressBlink = target.suppressBlink;
  cur.tearPoolOpacity += (target.tearPoolOpacity - cur.tearPoolOpacity) * k;
  cur.tearFlowStrength += (target.tearFlowStrength - cur.tearFlowStrength) * k;
}

/**
 * Immediately purges incompatible manifestation facial residue on switch so
 * Rage's laughing mouth never survives into Sorrow, and Sorrow's tears/closed prayer eyes
 * never survive into Rage!
 */
export function snapIncompatibleFacialResiduals(
  cur: FacialRigState,
  incoming: Personality,
): void {
  cur.suppressBlink = false;
  cur.mouthMode = enforceMouthOwnership(cur.mouthMode, incoming);
  if (incoming === 'RAGE') {
    cur.tearPoolOpacity = 0;
    cur.tearFlowStrength = 0;
    cur.leftLidTop = Math.min(cur.leftLidTop, 0.34);
    cur.rightLidTop = Math.min(cur.rightLidTop, 0.34);
    if (cur.leftBrowAngle > 0) cur.leftBrowAngle = -0.26;
    if (cur.rightBrowAngle > 0) cur.rightBrowAngle = -0.26;
  } else if (incoming === 'SORROW') {
    cur.jawOpen = 0;
    cur.mouthOpenY = 1.0;
    cur.mouthTilt = 0;
    cur.browShadowOpacity = 0.06;
    if (cur.leftBrowAngle < -0.15) cur.leftBrowAngle = 0.16;
    if (cur.rightBrowAngle < -0.15) cur.rightBrowAngle = 0.16;
  } else {
    cur.tearPoolOpacity = 0;
    cur.tearFlowStrength = 0;
    cur.jawOpen = 0;
    cur.mouthOpenY = 1.0;
    cur.leftLidTop = Math.min(cur.leftLidTop, 0.24);
    cur.rightLidTop = Math.min(cur.rightLidTop, 0.24);
  }
}
