import * as THREE from 'three';
import type {
  PresentationResolverInput,
  ResolvedPresentationState,
} from './characterPresentation';
import {resolveDialogueExpressionPreset} from './facialExpressions';

/**
 * PROJECT PERSONA: DUAL IDENTITY — Independent SORROW Presentation Controller ("The Silent Tide")
 * Exclusively owns Sorrow's solemn contemplative warrior animations, true palm-to-palm prayer,
 * tearful reflection, hand-over-heart gratitude, sky gaze, and quiet determination.
 * NEVER triggers Rage's villainous laughter, sinister grins, or clenched-fist taunts.
 */
export type SorrowSignatureAnimId =
  | 'SORROW_SOLEMN_IDLE'
  | 'SORROW_PRAYER'
  | 'SORROW_TEARFUL_REFLECTION'
  | 'SORROW_HAND_OVER_HEART'
  | 'SORROW_SKY_GAZE'
  | 'SORROW_OPEN_PALMS'
  | 'SORROW_GRATITUDE'
  | 'SORROW_QUIET_RESOLVE';

export function resolveSorrowLobbyPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  const mT = Math.max(0, inp.menuElapsed);
  out.manifestation = 'SORROW';
  out.elapsed = mT;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.audioCue = 'NONE';
  out.lookX = Math.sin(inp.t * 0.48) * 0.12;

  // DEFINITIVE SORROW LOBBY SEQUENCE (0-9s+ solemn prayer warrior arc):
  // 0-2s: Quiet solemn standing with lowered eyes & raised inner brows (hands down & relaxed)
  if (mT < 2.0) {
    const u = mT / 2.0;
    out.animId = 'SORROW_SOLEMN_IDLE';
    out.expression = 'SORROW_SOLEMN';
    out.localPhase = u;
    out.handGesture = 'OPEN_PALM';
    out.lookX = 0;
    out.lookY = -0.38 * u;
    out.hideHeldWeapons = true;
    return out;
  }

  // 2-4s: Slowly raises open hands and brings palms gently together near chest
  if (mT < 4.0) {
    const u = (mT - 2.0) / 2.0;
    out.animId = 'SORROW_PRAYER';
    out.expression = u < 0.72 ? 'SORROW_DEEP_GRIEF' : 'SORROW_PRAYERFUL';
    out.localPhase = u * 0.5; // 0.0 -> 0.5 drives smooth palm-joining curve!
    out.handGesture = 'PRAYER';
    out.openHandPrayerMode = true;
    out.hideHeldWeapons = true;
    out.lookX = 0;
    out.lookY = -0.34;
    out.prayerTearOpacity = 0.25 + u * 0.28;
    return out;
  }

  // 4-7s: Bows head gently, closes eyes in prayerful reflection, subtle tear moves down cheek,
  // soft cyan light & delicate spirit petals gather between his joined palms
  if (mT < 7.0) {
    const u = (mT - 4.0) / 3.0;
    const glowEnv = Math.sin(u * Math.PI);
    out.animId = 'SORROW_PRAYER';
    out.expression = 'SORROW_PRAYERFUL';
    out.localPhase = 0.5 + u * 0.5; // 0.5 -> 1.0 holds full palm-to-palm prayer & gentle head bow!
    out.handGesture = 'PRAYER';
    out.openHandPrayerMode = true;
    out.hideHeldWeapons = true;
    out.lookX = 0;
    out.lookY = -0.25;
    out.prayerLightIntensity = glowEnv;
    out.prayerTearOpacity = 0.62;
    out.tearFlowStrength = 0.42 + glowEnv * 0.35;
    if (mT >= 4.4 && mT < 6.5) {
      out.audioCue = 'SORROW_PRAYER_CHIME';
    }
    return out;
  }

  // 7-9s: Slowly opens eyes with solemn quiet determination, maintaining dignified poise
  if (mT < 9.0) {
    const u = (mT - 7.0) / 2.0;
    out.animId = 'SORROW_QUIET_RESOLVE';
    out.expression = 'SORROW_QUIET_RESOLVE';
    out.localPhase = u;
    out.handGesture = u < 0.55 ? 'PRAYER' : 'OPEN_PALM';
    out.openHandPrayerMode = u < 0.65;
    out.hideHeldWeapons = u < 0.72;
    out.lookX = 0;
    out.lookY = THREE.MathUtils.lerp(-0.24, 0.04, u);
    out.prayerTearOpacity = 0.38 * (1 - u);
    out.tearFlowStrength = 0.28 * (1 - u);
    return out;
  }

  // 9s+: Dignified contemplative idle synchronized with active Sorrow quotation mood (never Rage poses or laughter!)
  if (inp.dialogueSpeaker === 'SORROW' && inp.dialogueMood) {
    const expr = resolveDialogueExpressionPreset('SORROW', inp.dialogueMood);
    out.expression = expr;
    if (expr === 'SORROW_PRAYERFUL') {
      out.animId = 'SORROW_PRAYER';
      out.handGesture = 'PRAYER';
      out.openHandPrayerMode = true;
      out.hideHeldWeapons = true;
      out.prayerLightIntensity = 0.55;
      out.prayerTearOpacity = 0.35;
      out.lookY = -0.22;
    } else if (expr === 'SORROW_TEARFUL' || expr === 'SORROW_DEEP_GRIEF') {
      out.animId = 'SORROW_TEARFUL_REFLECTION';
      out.handGesture = 'HEART';
      out.prayerTearOpacity = 0.55;
      out.tearFlowStrength = 0.38;
      out.lookY = -0.16;
    } else if (expr === 'SORROW_GRATEFUL') {
      out.animId = 'SORROW_HAND_OVER_HEART';
      out.handGesture = 'HEART';
      out.lookY = 0.02;
    } else if (expr === 'SORROW_COMPASSIONATE') {
      out.animId = 'SORROW_SKY_GAZE';
      out.handGesture = 'OPEN_PALM';
      out.lookY = 0.18;
    } else if (expr === 'SORROW_QUIET_RESOLVE') {
      out.animId = 'SORROW_QUIET_RESOLVE';
      out.handGesture = 'OPEN_PALM';
      out.lookY = 0;
    } else {
      out.animId = 'SORROW_SOLEMN_IDLE';
      out.handGesture = 'OPEN_PALM';
      out.lookY = -0.14;
    }
    out.localPhase = 1;
    return out;
  }

  const calmCycle = (mT - 9.0) % 18.0;
  if (calmCycle < 8.5) {
    out.animId = 'SORROW_SOLEMN_IDLE';
    out.expression = 'SORROW_SOLEMN';
    out.handGesture = 'OPEN_PALM';
    out.lookY = -0.14;
  } else if (calmCycle < 13.5) {
    out.animId = 'SORROW_HAND_OVER_HEART';
    out.expression = 'SORROW_GRATEFUL';
    out.handGesture = 'HEART';
    out.hideHeldWeapons = true;
    out.lookY = 0;
  } else {
    out.animId = 'SORROW_SKY_GAZE';
    out.expression = 'SORROW_COMPASSIONATE';
    out.handGesture = 'OPEN_PALM';
    out.lookY = 0.24;
  }
  out.localPhase = 1;
  return out;
}

export function resolveSorrowHqPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  out.manifestation = 'SORROW';
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.audioCue = 'NONE';

  // Active peaceful HQ prayer sequence (instantly cancelled by Game.tsx on any movement/action/switch!)
  if (inp.prayerElapsed > 0 && inp.prayerElapsed < 9.5) {
    const pT = inp.prayerElapsed;
    out.elapsed = pT;
    if (pT < 1.8) {
      out.animId = 'SORROW_SOLEMN_IDLE';
      out.expression = 'SORROW_SOLEMN';
      out.localPhase = pT / 1.8;
      out.handGesture = 'OPEN_PALM';
      out.lookY = -0.35 * (pT / 1.8);
      out.hideHeldWeapons = true;
      return out;
    }
    if (pT < 3.8) {
      const u = (pT - 1.8) / 2.0;
      out.animId = 'SORROW_PRAYER';
      out.expression = u < 0.7 ? 'SORROW_DEEP_GRIEF' : 'SORROW_PRAYERFUL';
      out.localPhase = u * 0.5;
      out.handGesture = 'PRAYER';
      out.openHandPrayerMode = true;
      out.hideHeldWeapons = true;
      out.lookX = 0;
      out.lookY = -0.32;
      return out;
    }
    if (pT < 7.0) {
      const u = (pT - 3.8) / 3.2;
      const glowEnv = Math.sin(u * Math.PI);
      out.animId = 'SORROW_PRAYER';
      out.expression = 'SORROW_PRAYERFUL';
      out.localPhase = 0.5 + u * 0.5;
      out.handGesture = 'PRAYER';
      out.openHandPrayerMode = true;
      out.hideHeldWeapons = true;
      out.lookX = 0;
      out.lookY = -0.24;
      out.prayerLightIntensity = glowEnv;
      out.prayerTearOpacity = 0.52;
      out.tearFlowStrength = 0.35 * glowEnv;
      if (pT >= 4.4 && pT < 6.4) {
        out.audioCue = 'SORROW_PRAYER_CHIME';
      }
      return out;
    }
    const u = (pT - 7.0) / 2.5;
    out.animId = 'SORROW_QUIET_RESOLVE';
    out.expression = 'SORROW_QUIET_RESOLVE';
    out.localPhase = u;
    out.handGesture = u < 0.45 ? 'PRAYER' : 'HEART';
    out.openHandPrayerMode = u < 0.5;
    out.hideHeldWeapons = u < 0.6;
    out.lookY = THREE.MathUtils.lerp(-0.2, 0.02, u);
    return out;
  }

  // Peaceful HQ sheathed-sword reflective idle (katana rests cleanly in its saya at his hip!)
  out.hideHeldWeapons = true;
  if (inp.peacefulSpotActive) {
    out.animId = 'SORROW_SKY_GAZE';
    out.expression = 'SORROW_GRATEFUL';
    out.handGesture = 'OPEN_PALM';
    out.lookY = 0.2;
  } else {
    out.animId = 'SORROW_HAND_OVER_HEART';
    out.expression = 'SORROW_SOLEMN';
    out.handGesture = 'HEART';
    out.lookY = -0.1;
  }
  out.localPhase = 1;
  return out;
}
