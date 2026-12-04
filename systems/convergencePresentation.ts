import type {
  PresentationResolverInput,
  ResolvedPresentationState,
} from './characterPresentation';
import {resolveDialogueExpressionPreset} from './facialExpressions';

/**
 * PROJECT PERSONA: DUAL IDENTITY — Independent CONVERGENCE Presentation Controller ("Harmony of Souls")
 * Dedicated balanced dual-soul identity combining calm confidence, mature composure, and restrained antique gold.
 * Never borrows Rage's villainous laughter or Sorrow's prayer sequence.
 */
export type ConvergenceSignatureAnimId =
  | 'CONVERGENCE_AWAKENING'
  | 'CONVERGENCE_DUAL_HARMONY'
  | 'CONVERGENCE_BALANCED_STANCE'
  | 'CONVERGENCE_CALM_CONFIDENCE';

export function resolveConvergenceLobbyPresentation(
  inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  const mT = Math.max(0, inp.menuElapsed);
  out.manifestation = 'CONVERGENCE';
  out.elapsed = mT;
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.audioCue = 'NONE';
  out.lookX = Math.sin(inp.t * 0.55) * 0.14;

  if (mT < 2.2) {
    const u = mT / 2.2;
    out.animId = 'CONVERGENCE_AWAKENING';
    out.expression = 'CONVERGENCE_CALM';
    out.localPhase = u;
    out.handGesture = 'BALANCED';
    out.hideHeldWeapons = true;
    return out;
  }
  if (mT < 5.0) {
    const u = (mT - 2.2) / 2.8;
    out.animId = 'CONVERGENCE_DUAL_HARMONY';
    out.expression = 'CONVERGENCE_SMILE';
    out.localPhase = u;
    out.handGesture = 'BALANCED';
    out.hideHeldWeapons = u < 0.6;
    if (mT >= 2.25 && mT < 3.6) {
      out.audioCue = 'CONVERGENCE_BLOOM';
    }
    return out;
  }

  out.animId = 'CONVERGENCE_BALANCED_STANCE';
  if (inp.dialogueSpeaker === 'CONVERGENCE' && inp.dialogueMood) {
    out.expression = resolveDialogueExpressionPreset(
      'CONVERGENCE',
      inp.dialogueMood,
    );
  } else {
    out.expression =
      Math.sin((mT - 5.0) * 0.4) > 0.35
        ? 'CONVERGENCE_SMILE'
        : 'CONVERGENCE_CALM';
  }
  out.localPhase = 1;
  out.handGesture = 'BALANCED';
  return out;
}

export function resolveConvergenceHqPresentation(
  _inp: PresentationResolverInput,
  out: ResolvedPresentationState,
): ResolvedPresentationState {
  out.manifestation = 'CONVERGENCE';
  out.animId = 'CONVERGENCE_CALM_CONFIDENCE';
  out.expression = 'CONVERGENCE_SMILE';
  out.localPhase = 1;
  out.handGesture = 'BALANCED';
  out.prayerLightIntensity = 0;
  out.prayerTearOpacity = 0;
  out.tearFlowStrength = 0;
  out.openHandPrayerMode = false;
  out.laughJawWave = 0;
  out.emberBurstActive = false;
  out.audioCue = 'NONE';
  return out;
}
