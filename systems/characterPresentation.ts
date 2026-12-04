import * as THREE from 'three';
import type {AbilityId, CinematicSceneId, Personality, WeaponId} from '../types';
import {
  type ConvergenceSignatureAnimId,
  resolveConvergenceHqPresentation,
  resolveConvergenceLobbyPresentation,
} from './convergencePresentation';
import {
  enforceExpressionOwnership,
  type FacialExpressionPreset,
  resolveDialogueExpressionPreset,
} from './facialExpressions';
import {
  type RageSignatureAnimId,
  resolveRageHqPresentation,
  resolveRageLobbyPresentation,
} from './ragePresentation';
import {
  resolveSorrowHqPresentation,
  resolveSorrowLobbyPresentation,
  type SorrowSignatureAnimId,
} from './sorrowPresentation';

export type {
  ConvergenceSignatureAnimId,
  RageSignatureAnimId,
  SorrowSignatureAnimId,
};

export type SharedGameplayAnimId =
  | 'GAMEPLAY_STANDARD'
  | 'GAMEPLAY_ABILITY'
  | 'GAMEPLAY_VICTORY'
  | 'GAMEPLAY_DEFEAT'
  | 'CINEMATIC_OVERRIDE';

export type CharacterPresentationAnimId =
  | RageSignatureAnimId
  | SorrowSignatureAnimId
  | ConvergenceSignatureAnimId
  | SharedGameplayAnimId;

export type HandGestureMode =
  | 'WEAPON_GRIP'
  | 'FIST'
  | 'OPEN_PALM'
  | 'PRAYER'
  | 'HEART'
  | 'FACE_GESTURE'
  | 'BALANCED';

export type SignatureAudioCue =
  | 'NONE'
  | 'RAGE_LAUGH_PEAK'
  | 'SORROW_PRAYER_CHIME'
  | 'CONVERGENCE_BLOOM';

export type ManifestationOwner = Personality | 'SHARED';

export const ANIMATION_MANIFESTATION_OWNER: Record<
  CharacterPresentationAnimId,
  ManifestationOwner
> = {
  // RAGE ONLY (RAGE_ARMS_CROSSED permanently removed!)
  RAGE_DOMINANT_IDLE: 'RAGE',
  RAGE_INTIMIDATING_STARE: 'RAGE',
  RAGE_SINISTER_SMIRK: 'RAGE',
  RAGE_VILLAINOUS_LAUGHTER: 'RAGE',
  RAGE_HAND_OVER_FACE: 'RAGE',
  RAGE_SINGLE_FIST_CLENCH: 'RAGE',
  RAGE_DEFIANT_STANCE: 'RAGE',
  RAGE_PROTECTIVE_STANCE: 'RAGE',
  // SORROW ONLY
  SORROW_SOLEMN_IDLE: 'SORROW',
  SORROW_PRAYER: 'SORROW',
  SORROW_TEARFUL_REFLECTION: 'SORROW',
  SORROW_HAND_OVER_HEART: 'SORROW',
  SORROW_SKY_GAZE: 'SORROW',
  SORROW_OPEN_PALMS: 'SORROW',
  SORROW_GRATITUDE: 'SORROW',
  SORROW_QUIET_RESOLVE: 'SORROW',
  // CONVERGENCE ONLY
  CONVERGENCE_AWAKENING: 'CONVERGENCE',
  CONVERGENCE_DUAL_HARMONY: 'CONVERGENCE',
  CONVERGENCE_BALANCED_STANCE: 'CONVERGENCE',
  CONVERGENCE_CALM_CONFIDENCE: 'CONVERGENCE',
  // SHARED GAMEPLAY / AUTHORED CINEMATIC
  GAMEPLAY_STANDARD: 'SHARED',
  GAMEPLAY_ABILITY: 'SHARED',
  GAMEPLAY_VICTORY: 'SHARED',
  GAMEPLAY_DEFEAT: 'SHARED',
  CINEMATIC_OVERRIDE: 'SHARED',
};

export const HAND_GESTURE_OWNER: Record<HandGestureMode, ManifestationOwner> = {
  WEAPON_GRIP: 'SHARED',
  FIST: 'RAGE',
  FACE_GESTURE: 'RAGE',
  PRAYER: 'SORROW',
  HEART: 'SORROW',
  OPEN_PALM: 'SORROW',
  BALANCED: 'CONVERGENCE',
};

export const AUDIO_CUE_OWNER: Record<SignatureAudioCue, ManifestationOwner> = {
  NONE: 'SHARED',
  RAGE_LAUGH_PEAK: 'RAGE',
  SORROW_PRAYER_CHIME: 'SORROW',
  CONVERGENCE_BLOOM: 'CONVERGENCE',
};

/**
 * Verifies that an animation ID is legally owned by the active manifestation.
 * Falls back cleanly to the manifestation's own separated neutral stance (RAGE_DOMINANT_IDLE for Rage).
 */
export function enforceManifestationOwnership(
  animId: CharacterPresentationAnimId,
  manifestation: Personality,
): CharacterPresentationAnimId {
  const owner = ANIMATION_MANIFESTATION_OWNER[animId];
  if (owner === 'SHARED' || owner === manifestation) {
    return animId;
  }
  if (manifestation === 'SORROW') return 'SORROW_SOLEMN_IDLE';
  if (manifestation === 'CONVERGENCE') return 'CONVERGENCE_BALANCED_STANCE';
  return 'RAGE_DOMINANT_IDLE';
}

export function enforceHandGestureOwnership(
  gesture: HandGestureMode,
  manifestation: Personality,
): HandGestureMode {
  const owner = HAND_GESTURE_OWNER[gesture];
  if (owner === 'SHARED' || owner === manifestation) return gesture;
  if (manifestation === 'SORROW') return 'OPEN_PALM';
  if (manifestation === 'CONVERGENCE') return 'BALANCED';
  return 'FIST';
}

export interface PresentationResolverInput {
  t: number;
  personality: Personality;
  weapon: WeaponId;
  menuPreview: boolean;
  menuElapsed: number;
  inHq: boolean;
  peacefulSpotActive: boolean;
  idleSec: number;
  prayerElapsed: number;
  moving: boolean;
  inCombat: boolean;
  lowHp: boolean;
  attackTimer: number;
  heavyTimer: number;
  slamTimer: number;
  heavyCharging: boolean;
  frenzyActive: boolean;
  hitReactTimer: number;
  staggerTimer: number;
  activeAbilityId: AbilityId | null;
  abilityPhase: number;
  abilityWindupRatio: number;
  abilityPersonality?: Personality;
  activeCinematicId: CinematicSceneId | null;
  activeCinematicWeaponVisible?: boolean;
  victoryPose: boolean;
  defeatPose: boolean;
  lookOffsetX: number;
  dialogueSpeaker:
    | 'RAGE'
    | 'SORROW'
    | 'CONVERGENCE'
    | 'CIVILIAN'
    | 'WARDEN'
    | 'BOSS'
    | null;
  dialogueMood: string;
}

export interface ResolvedPresentationState {
  manifestation: Personality;
  animId: CharacterPresentationAnimId;
  expression: FacialExpressionPreset;
  elapsed: number;
  localPhase: number; // 0..1 normalized progress within current bounded beat
  handGesture: HandGestureMode;
  openHandPrayerMode: boolean; // temporarily stows bulky gauntlet knuckle crest for clean palm-to-palm prayer (SORROW ONLY)
  lookX: number;
  lookY: number;
  hideHeldWeapons: boolean;
  prayerLightIntensity: number; // 0..1 cyan palm illumination (SORROW ONLY)
  prayerTearOpacity: number; // 0..0.75 subtle prayer moisture glisten (SORROW ONLY)
  tearFlowStrength: number; // 0..1 cheek-contour tear trail (SORROW ONLY)
  laughJawWave: number; // 0..0.75 animated laughter jaw wave (RAGE ONLY)
  emberBurstActive: boolean; // restrained crimson embers during Rage laugh peak (RAGE ONLY)
  audioCue: SignatureAudioCue;
  interruptible: boolean;
}

export function createResolvedPresentationState(): ResolvedPresentationState {
  return {
    manifestation: 'RAGE',
    animId: 'GAMEPLAY_STANDARD',
    expression: 'INTENSE_NEUTRAL',
    elapsed: 0,
    localPhase: 0,
    handGesture: 'WEAPON_GRIP',
    openHandPrayerMode: false,
    lookX: 0,
    lookY: 0,
    hideHeldWeapons: false,
    prayerLightIntensity: 0,
    prayerTearOpacity: 0,
    tearFlowStrength: 0,
    laughJawWave: 0,
    emberBurstActive: false,
    audioCue: 'NONE',
    interruptible: true,
  };
}

/**
 * Enforces complete cross-manifestation isolation across animId, expression, handGesture,
 * prayer/tear effects, laughter/ember effects, and signature audio cues.
 */
function sanitizeResolvedPresentation(
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  if (out.animId === 'CINEMATIC_OVERRIDE') return out;
  const m = out.manifestation;
  out.animId = enforceManifestationOwnership(out.animId, m);
  out.expression = enforceExpressionOwnership(out.expression, m);
  out.handGesture = enforceHandGestureOwnership(out.handGesture, m);
  if (AUDIO_CUE_OWNER[out.audioCue] !== 'SHARED' && AUDIO_CUE_OWNER[out.audioCue] !== m) {
    out.audioCue = 'NONE';
  }
  if (m !== 'SORROW') {
    out.prayerLightIntensity = 0;
    out.prayerTearOpacity = 0;
    out.tearFlowStrength = 0;
    out.openHandPrayerMode = false;
  }
  if (m !== 'RAGE') {
    out.laughJawWave = 0;
    out.emberBurstActive = false;
  }
  return out;
}

/**
 * Central Authoritative Presentation Selector.
 * Delegates manifestation-exclusive showcase and HQ behaviors to the independent
 * ragePresentation, sorrowPresentation, and convergencePresentation controllers,
 * then enforces strict cross-manifestation ownership on every output field.
 */
export function resolveCharacterPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  const activeManifestation: Personality = inp.activeAbilityId
    ? (inp.abilityPersonality ?? inp.personality)
    : inp.personality;

  out.manifestation = activeManifestation;
  out.animId = 'GAMEPLAY_STANDARD';
  out.expression =
    activeManifestation === 'SORROW'
      ? 'SORROW_SOLEMN'
      : activeManifestation === 'CONVERGENCE'
        ? 'CONVERGENCE_CALM'
        : 'INTENSE_NEUTRAL';
  out.elapsed = 0;
  out.localPhase = 0;
  out.handGesture = 'WEAPON_GRIP';
  out.openHandPrayerMode = false;
  out.lookX = THREE.MathUtils.clamp(inp.lookOffsetX, -1, 1);
  out.lookY = 0;
  out.hideHeldWeapons = false;
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.audioCue = 'NONE';
  out.interruptible = true;

  // 1. Authored Cross-Manifestation Cinematics (explicit exception)
  if (inp.activeCinematicId) {
    out.animId = 'CINEMATIC_OVERRIDE';
    out.hideHeldWeapons =
      inp.activeCinematicWeaponVisible !== undefined
        ? !inp.activeCinematicWeaponVisible
        : inp.activeCinematicId === 'SIGNATURE_TRANSITION' ||
          inp.activeCinematicId === 'SORROW_RESOLVE' ||
          inp.activeCinematicId === 'SORROW_KNEEL';
    out.interruptible = false;
    return out;
  }

  // 2. Defeat & Victory
  if (inp.defeatPose) {
    out.animId = 'GAMEPLAY_DEFEAT';
    out.expression = 'EXHAUSTION';
    out.interruptible = false;
    return sanitizeResolvedPresentation(out);
  }
  if (inp.victoryPose) {
    out.animId = 'GAMEPLAY_VICTORY';
    out.expression =
      activeManifestation === 'CONVERGENCE'
        ? 'CONVERGENCE_SMILE'
        : activeManifestation === 'SORROW'
          ? 'SORROW_GRATEFUL'
          : 'CONFIDENT_SMIRK';
    out.handGesture =
      activeManifestation === 'CONVERGENCE'
        ? 'BALANCED'
        : activeManifestation === 'SORROW'
          ? 'HEART'
          : 'FIST';
    out.interruptible = false;
    return sanitizeResolvedPresentation(out);
  }

  // 3. Independent Main Menu Controllers (ONLY the selected manifestation's controller executes!)
  if (inp.menuPreview) {
    if (activeManifestation === 'RAGE') {
      return sanitizeResolvedPresentation(
        resolveRageLobbyPresentation(inp, out),
      );
    }
    if (activeManifestation === 'SORROW') {
      return sanitizeResolvedPresentation(
        resolveSorrowLobbyPresentation(inp, out),
      );
    }
    return sanitizeResolvedPresentation(
      resolveConvergenceLobbyPresentation(inp, out),
    );
  }

  // 4. Active Gameplay Combat & Ability Presentation
  if (inp.hitReactTimer > 0 || inp.staggerTimer > 0) {
    out.animId = 'GAMEPLAY_STANDARD';
    out.expression = 'SHOCK';
    return sanitizeResolvedPresentation(out);
  }

  if (inp.activeAbilityId) {
    out.animId = 'GAMEPLAY_ABILITY';
    const ap = inp.abilityPhase;
    if (inp.activeAbilityId === 'FRENZY') {
      out.expression = ap < 0.28 ? 'PROTECTIVE_RAGE' : 'ANGER';
    } else if (inp.activeAbilityId === 'SANCTUARY') {
      out.expression = ap < 0.36 ? 'SORROW_COMPASSIONATE' : 'SORROW_GRATEFUL';
    } else if (inp.activeAbilityId === 'LAMENT') {
      out.expression = ap < 0.48 ? 'SORROW_DEEP_GRIEF' : 'SORROW_QUIET_RESOLVE';
    } else if (
      inp.activeAbilityId === 'CONVERGENCE' ||
      inp.activeAbilityId === 'CONVERGENCE_ULTIMATE' ||
      inp.activeAbilityId === 'CONVERGENCE_SPECIAL'
    ) {
      out.expression = ap < 0.32 ? 'CONVERGENCE_CALM' : 'CONVERGENCE_RESOLVE';
    } else if (inp.activeAbilityId === 'RUPTURE') {
      out.expression = ap < 0.24 ? 'PROTECTIVE_RAGE' : 'ANGER';
    } else if (inp.activeAbilityId === 'HEAVY') {
      out.expression =
        activeManifestation === 'CONVERGENCE'
          ? 'CONVERGENCE_RESOLVE'
          : activeManifestation === 'SORROW'
            ? 'SORROW_QUIET_RESOLVE'
            : ap < inp.abilityWindupRatio
              ? 'PROTECTIVE_RAGE'
              : 'ANGER';
    } else {
      out.expression =
        activeManifestation === 'SORROW'
          ? 'SORROW_QUIET_RESOLVE'
          : activeManifestation === 'CONVERGENCE'
            ? 'CONVERGENCE_RESOLVE'
            : 'PROTECTIVE_RAGE';
    }
    return sanitizeResolvedPresentation(out);
  }

  if (inp.heavyCharging) {
    out.expression =
      activeManifestation === 'SORROW'
        ? 'SORROW_QUIET_RESOLVE'
        : activeManifestation === 'CONVERGENCE'
          ? 'CONVERGENCE_RESOLVE'
          : 'PROTECTIVE_RAGE';
    return sanitizeResolvedPresentation(out);
  }

  if (inp.attackTimer > 0 || inp.heavyTimer > 0 || inp.slamTimer > 0) {
    out.expression =
      activeManifestation === 'CONVERGENCE'
        ? 'CONVERGENCE_RESOLVE'
        : activeManifestation === 'SORROW'
          ? 'SORROW_QUIET_RESOLVE'
          : 'ANGER';
    return sanitizeResolvedPresentation(out);
  }

  if (inp.frenzyActive) {
    out.expression = inp.inCombat || inp.moving ? 'ANGER' : 'DEFIANCE';
    return sanitizeResolvedPresentation(out);
  }

  if (inp.lowHp) {
    out.expression = 'EXHAUSTION';
    return sanitizeResolvedPresentation(out);
  }

  // 5. Peaceful Warden Haven Behavior (Delegates to Independent Manifestation Controllers!)
  if (inp.inHq && !inp.moving && !inp.inCombat) {
    if (
      activeManifestation === 'SORROW' &&
      inp.prayerElapsed > 0 &&
      inp.prayerElapsed < 9.5
    ) {
      return sanitizeResolvedPresentation(
        resolveSorrowHqPresentation(inp, out),
      );
    }
    if (inp.peacefulSpotActive || inp.idleSec > 3.2) {
      if (activeManifestation === 'SORROW') {
        return sanitizeResolvedPresentation(
          resolveSorrowHqPresentation(inp, out),
        );
      }
      if (activeManifestation === 'CONVERGENCE') {
        return sanitizeResolvedPresentation(
          resolveConvergenceHqPresentation(inp, out),
        );
      }
      return sanitizeResolvedPresentation(resolveRageHqPresentation(inp, out));
    }
  }

  // 6. Contextual Live Dialogue Expression Matching
  if (
    inp.dialogueSpeaker === activeManifestation &&
    Boolean(inp.dialogueMood)
  ) {
    out.expression = resolveDialogueExpressionPreset(
      activeManifestation,
      inp.dialogueMood,
    );
    return sanitizeResolvedPresentation(out);
  }

  // 7. Standard Manifestation Gameplay Idle / Combat Expression
  if (activeManifestation === 'SORROW') {
    out.expression = inp.inCombat ? 'SORROW_QUIET_RESOLVE' : 'SORROW_SOLEMN';
  } else if (activeManifestation === 'CONVERGENCE') {
    out.expression = inp.inCombat ? 'CONVERGENCE_RESOLVE' : 'CONVERGENCE_CALM';
  } else {
    out.expression = inp.inCombat ? 'PROTECTIVE_RAGE' : 'INTENSE_NEUTRAL';
  }
  return sanitizeResolvedPresentation(out);
}
