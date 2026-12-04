import * as THREE from 'three';
import type {
  PresentationResolverInput,
  ResolvedPresentationState,
} from './characterPresentation';
import {resolveDialogueExpressionPreset} from './facialExpressions';

/**
 * PROJECT PERSONA: DUAL IDENTITY — Independent RAGE Presentation Controller ("The Unbroken Flame")
 * Exclusively owns Rage's signature animations, dominant separated-hand idle, sinister smirk,
 * villainous laughter, protective stance, and crimson ember presentation.
 * NEVER triggers Sorrow's prayer, hand-holding, or tearful gestures.
 */
export type RageSignatureAnimId =
  | 'RAGE_DOMINANT_IDLE'
  | 'RAGE_INTIMIDATING_STARE'
  | 'RAGE_SINISTER_SMIRK'
  | 'RAGE_VILLAINOUS_LAUGHTER'
  | 'RAGE_HAND_OVER_FACE'
  | 'RAGE_SINGLE_FIST_CLENCH'
  | 'RAGE_DEFIANT_STANCE'
  | 'RAGE_PROTECTIVE_STANCE';

export function resolveRageLobbyPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  const mT = Math.max(0, inp.menuElapsed);
  out.manifestation = 'RAGE';
  out.elapsed = mT;
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.audioCue = 'NONE';
  out.lookX = Math.sin(inp.t * 0.62) * 0.18;

  // DEFINITIVE RAGE LOBBY SEQUENCE (0-7s non-repeating -> permanent RAGE_DOMINANT_IDLE with hands separated!)
  if (mT < 1.5) {
    // 0-1.5s: Lowered head, sharp angry brows, slowly raising intimidating gaze toward viewer
    const u = mT / 1.5;
    out.animId = 'RAGE_INTIMIDATING_STARE';
    out.expression = 'INTENSE_NEUTRAL';
    out.localPhase = u;
    out.handGesture = 'FIST';
    out.lookX = THREE.MathUtils.lerp(-0.22, 0, u);
    out.lookY = THREE.MathUtils.lerp(0.18, 0.48, u);
    return out;
  }

  if (mT < 3.0) {
    // 1.5-3.0s: Develop asymmetric sinister grin + confident broad shoulder roll (hands stay separated!)
    const u = (mT - 1.5) / 1.5;
    out.animId = 'RAGE_SINISTER_SMIRK';
    out.expression = 'CONFIDENT_SMIRK';
    out.localPhase = u;
    out.handGesture = 'FIST';
    out.lookY = 0.16 * (1 - u);
    return out;
  }

  if (mT < 4.5) {
    // 3.0-4.5s: Raise one hand near face in intimidating gesture, begin villainous laugh
    const u = (mT - 3.0) / 1.5;
    out.animId = 'RAGE_HAND_OVER_FACE';
    out.expression = 'VILLAINOUS_LAUGHTER';
    out.localPhase = u;
    out.handGesture = 'FACE_GESTURE';
    out.hideHeldWeapons = true;
    out.laughJawWave = 0.24 + Math.abs(Math.sin(inp.t * 19)) * 0.36;
    out.lookX = 0.08;
    return out;
  }

  if (mT < 5.5) {
    // 4.5-5.5s: Head tilted slightly backward, animated jaw/shoulders + crimson embers
    const u = (mT - 4.5) / 1.0;
    out.animId = 'RAGE_VILLAINOUS_LAUGHTER';
    out.expression = 'VILLAINOUS_LAUGHTER';
    out.localPhase = u;
    out.handGesture = 'FIST';
    out.hideHeldWeapons = true;
    out.laughJawWave = 0.3 + Math.abs(Math.sin(inp.t * 22)) * 0.44;
    out.emberBurstActive = true;
    out.audioCue = 'RAGE_LAUGH_PEAK';
    out.lookX = 0;
    return out;
  }

  if (mT < 7.0) {
    // 5.5-7.0s: Lower hand naturally into defiant stance (hands clearly separated!)
    const u = (mT - 5.5) / 1.5;
    out.animId = 'RAGE_SINGLE_FIST_CLENCH';
    out.expression = 'DEFIANCE';
    out.localPhase = u;
    out.handGesture = 'FIST';
    out.lookY = 0.26 * (1 - u);
    return out;
  }

  // 7.0s+: RAGE_DOMINANT_IDLE — both hands cleanly separated beside body, broad shoulders,
  // head slightly lowered, dangerous confident gaze + smirk synced with active Rage quote (NEVER clasps hands!)
  out.animId = 'RAGE_DOMINANT_IDLE';
  if (inp.dialogueSpeaker === 'RAGE' && inp.dialogueMood) {
    out.expression = resolveDialogueExpressionPreset('RAGE', inp.dialogueMood);
  } else {
    out.expression =
      Math.sin((mT - 7.0) * 0.42) > 0.48
        ? 'CONFIDENT_SMIRK'
        : 'INTENSE_NEUTRAL';
  }
  out.localPhase = 1;
  out.handGesture = inp.weapon === 'GAUNTLETS' ? 'FIST' : 'WEAPON_GRIP';
  out.lookY = 0.22;
  return out;
}

export function resolveRageHqPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  out.manifestation = 'RAGE';
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.audioCue = 'NONE';

  // Peaceful HQ idle: RAGE_DOMINANT_IDLE (hands separated beside body, broad shoulders — NEVER prayer/clasped!)
  out.animId = 'RAGE_DOMINANT_IDLE';
  out.expression = inp.peacefulSpotActive ? 'REFLECTIVE' : 'INTENSE_NEUTRAL';
  out.localPhase = 1;
  out.handGesture = inp.weapon === 'GAUNTLETS' ? 'FIST' : 'WEAPON_GRIP';
  out.lookY = inp.peacefulSpotActive ? -0.18 : 0.16;
  return out;
}
