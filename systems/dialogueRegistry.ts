import type {Personality} from '../types';
import type {HandGestureMode} from './characterPresentation';
import {
  EXPRESSION_OWNER,
  type FacialExpressionPreset,
} from './facialExpressions';

export type DialogueContextId =
  | 'MENU_IDLE'
  | 'COMBAT_ENTER'
  | 'COUNTER'
  | 'LOW_HP'
  | 'VICTORY'
  | 'PROTECT_ALLY'
  | 'ACTIVATION'
  | 'COMBO_CHAIN'
  | 'NEAR_FLOWERS'
  | 'DURING_RAIN'
  | 'NEAR_TREE'
  | 'RETURN_HAVEN';

export interface DialogueLineEntry {
  id: string;
  manifestation: Personality;
  context: DialogueContextId;
  text: string;
  expression: FacialExpressionPreset;
  gesture: HandGestureMode;
  mood: string;
  cooldownSec: number;
}

/**
 * Centralized, strictly manifestation-owned Written Dialogue Registry.
 * All character dialogue is delivered as written text & subtitles synchronized
 * with independent facial expressions, gestures, and animations (no spoken TTS playback).
 */
export const KAEL_DIALOGUE_REGISTRY: readonly DialogueLineEntry[] = [
  // ===========================================================================
  // RAGE — MENU / IDLE QUOTATIONS (Signature + 15 Original Lines)
  // ===========================================================================
  {
    id: 'RAGE_MENU_01',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "Being afraid isn't a reason to run. Sometimes, it's why you stand.",
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Determined',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_02',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'HA! You expected me to surrender?',
    expression: 'VILLAINOUS_LAUGHTER',
    gesture: 'FACE_GESTURE',
    mood: 'Amused',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_03',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'Fear can follow me. It cannot lead me.',
    expression: 'INTENSE_NEUTRAL',
    gesture: 'FIST',
    mood: 'Intense',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_04',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "I don't need the world to believe in me.",
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FIST',
    mood: 'Smug',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_05',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'I can forgive you without letting you walk over me.',
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Defiant',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_06',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'A broken crown is still a crown.',
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FIST',
    mood: 'Smug',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_07',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'Let them underestimate me. I prefer the surprise.',
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FACE_GESTURE',
    mood: 'Sinister',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_08',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'I never promised to be gentle. I promised to protect.',
    expression: 'PROTECTIVE_RAGE',
    gesture: 'FIST',
    mood: 'Protective',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_09',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'Strength means nothing if you only use it against the weak.',
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Defiant',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_10',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "I've fallen before. The ground remembers.",
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Reflective',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_11',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'Even I know when enough is enough.',
    expression: 'INTENSE_NEUTRAL',
    gesture: 'FIST',
    mood: 'Guarded',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_12',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "Don't mistake my silence for surrender.",
    expression: 'INTENSE_NEUTRAL',
    gesture: 'FIST',
    mood: 'Intense',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_13',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'If courage were easy, everyone would have it.',
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FIST',
    mood: 'Smug',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_14',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'I refuse to become what hurt me.',
    expression: 'PROTECTIVE_RAGE',
    gesture: 'FIST',
    mood: 'Protective',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_15',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'Heh... perhaps kindness takes more courage than I thought.',
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Reflective',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_MENU_16',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "I'm not fearless. I simply refuse to obey my fear.",
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Defiant',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_BLADE_01',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "This blade doesn't hesitate. Neither do I.",
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Determined',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_BLADE_02',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: "Let them fear the sword. I'll decide what it protects.",
    expression: 'PROTECTIVE_RAGE',
    gesture: 'FIST',
    mood: 'Protective',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_BLADE_03',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'HA! Even steel understands my anger.',
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FIST',
    mood: 'Smug',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_BLADE_04',
    manifestation: 'RAGE',
    context: 'MENU_IDLE',
    text: 'A weapon means nothing without the courage to wield it.',
    expression: 'INTENSE_NEUTRAL',
    gesture: 'FIST',
    mood: 'Intense',
    cooldownSec: 12,
  },

  // ===========================================================================
  // SORROW — MENU / IDLE QUOTATIONS (Signature + 15 Original Lines)
  // ===========================================================================
  {
    id: 'SORROW_MENU_01',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'The flowers still grow here. After everything, they still grow.',
    expression: 'SORROW_GRATEFUL',
    gesture: 'OPEN_PALM',
    mood: 'Grateful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_02',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'May those who are suffering find a moment of peace.',
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_03',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'The world has given me reasons to be cruel. I choose otherwise.',
    expression: 'SORROW_QUIET_RESOLVE',
    gesture: 'OPEN_PALM',
    mood: 'Quiet Resolve',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_04',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'Even broken roots remember how to bloom.',
    expression: 'SORROW_COMPASSIONATE',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_05',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'These tears are not weakness. They remind me that I still care.',
    expression: 'SORROW_TEARFUL',
    gesture: 'HEART',
    mood: 'Tearful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_06',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'How fortunate we are to witness another sunrise.',
    expression: 'SORROW_GRATEFUL',
    gesture: 'HEART',
    mood: 'Grateful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_07',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'I cannot change yesterday, but I can be kinder today.',
    expression: 'SORROW_SOLEMN',
    gesture: 'OPEN_PALM',
    mood: 'Solemn',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_08',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'Not every wound needs to become a scar upon someone else.',
    expression: 'SORROW_DEEP_GRIEF',
    gesture: 'HEART',
    mood: 'Compassionate',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_09',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'Some victories are simply making it through another day.',
    expression: 'SORROW_SOLEMN',
    gesture: 'OPEN_PALM',
    mood: 'Gentle',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_10',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'Kindness is not surrender.',
    expression: 'SORROW_QUIET_RESOLVE',
    gesture: 'OPEN_PALM',
    mood: 'Determined',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_11',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'I pray that strength never makes me forget compassion.',
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_12',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'There is no shame in needing another hand.',
    expression: 'SORROW_COMPASSIONATE',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_13',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: "Even the smallest kindness can become someone's greatest memory.",
    expression: 'SORROW_GRATEFUL',
    gesture: 'HEART',
    mood: 'Grateful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_14',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'I have lost much. Yet I still have much to be grateful for.',
    expression: 'SORROW_TEARFUL',
    gesture: 'HEART',
    mood: 'Grateful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_15',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'May I never become too strong to understand the weak.',
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_MENU_16',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'I will stand beside you, even if I cannot carry your sorrow.',
    expression: 'SORROW_QUIET_RESOLVE',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_BLADE_01',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'May this blade never forget why it was drawn.',
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_BLADE_02',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'Even a sword can become an instrument of mercy.',
    expression: 'SORROW_COMPASSIONATE',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_BLADE_03',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: "I pray that my strength never becomes another person's sorrow.",
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_BLADE_04',
    manifestation: 'SORROW',
    context: 'MENU_IDLE',
    text: 'The blade has no hatred. Perhaps I should learn from it.',
    expression: 'SORROW_SOLEMN',
    gesture: 'OPEN_PALM',
    mood: 'Solemn',
    cooldownSec: 12,
  },

  // ===========================================================================
  // CONVERGENCE — MENU / IDLE QUOTATIONS (10 Original Lines)
  // ===========================================================================
  {
    id: 'CONV_MENU_01',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'I am not one half of a broken soul. I am whole.',
    expression: 'CONVERGENCE_CALM',
    gesture: 'BALANCED',
    mood: 'Calm',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_02',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'Let courage guide compassion, and compassion guide strength.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Determined',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_03',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'Neither anger nor sorrow shall decide who I become.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Focused',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_04',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'I no longer need to silence a part of myself.',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Gentle',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_05',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'We were never meant to stand against each other.',
    expression: 'CONVERGENCE_CALM',
    gesture: 'BALANCED',
    mood: 'Warm',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_06',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'I can be gentle without being powerless.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Determined',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_07',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'The world does not need perfection. It needs people who still care.',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Warm',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_08',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'Two voices. One purpose.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Focused',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_09',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'I have found peace without abandoning my strength.',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Calm',
    cooldownSec: 12,
  },
  {
    id: 'CONV_MENU_10',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'The world is fractured. That does not mean it cannot be beautiful.',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Warm',
    cooldownSec: 12,
  },
  {
    id: 'CONV_BLADE_01',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'The blade never chose between us. Why did we?',
    expression: 'CONVERGENCE_CALM',
    gesture: 'BALANCED',
    mood: 'Reflective',
    cooldownSec: 12,
  },
  {
    id: 'CONV_BLADE_02',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'One blade. Two wills. One purpose.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Focused',
    cooldownSec: 12,
  },
  {
    id: 'CONV_BLADE_03',
    manifestation: 'CONVERGENCE',
    context: 'MENU_IDLE',
    text: 'Strength guided by compassion. Compassion protected by strength.',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Harmony',
    cooldownSec: 12,
  },

  // ===========================================================================
  // CONTEXTUAL COMBAT DIALOGUE
  // ===========================================================================
  {
    id: 'RAGE_COMBAT_ENTER',
    manifestation: 'RAGE',
    context: 'COMBAT_ENTER',
    text: "This blade doesn't hesitate. Neither do I.",
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Determined',
    cooldownSec: 22,
  },
  {
    id: 'RAGE_COMBAT_ENTER_2',
    manifestation: 'RAGE',
    context: 'COMBAT_ENTER',
    text: 'HA! Even steel understands my anger.',
    expression: 'CONFIDENT_SMIRK',
    gesture: 'FIST',
    mood: 'Amused',
    cooldownSec: 22,
  },
  {
    id: 'RAGE_COUNTER',
    manifestation: 'RAGE',
    context: 'COUNTER',
    text: 'A weapon means nothing without the courage to wield it.',
    expression: 'DEFIANCE',
    gesture: 'FIST',
    mood: 'Defiant',
    cooldownSec: 10,
  },
  {
    id: 'RAGE_LOW_HP',
    manifestation: 'RAGE',
    context: 'LOW_HP',
    text: 'Still standing!',
    expression: 'ANGER',
    gesture: 'FIST',
    mood: 'Intense',
    cooldownSec: 16,
  },
  {
    id: 'RAGE_VICTORY',
    manifestation: 'RAGE',
    context: 'VICTORY',
    text: 'HA! And they thought that was enough.',
    expression: 'VILLAINOUS_LAUGHTER',
    gesture: 'FIST',
    mood: 'Triumphant',
    cooldownSec: 12,
  },
  {
    id: 'RAGE_PROTECT_ALLY',
    manifestation: 'RAGE',
    context: 'PROTECT_ALLY',
    text: "Let them fear the sword. I'll decide what it protects.",
    expression: 'PROTECTIVE_RAGE',
    gesture: 'FIST',
    mood: 'Protective',
    cooldownSec: 14,
  },

  {
    id: 'SORROW_COMBAT_ENTER',
    manifestation: 'SORROW',
    context: 'COMBAT_ENTER',
    text: 'May this blade never forget why it was drawn.',
    expression: 'SORROW_QUIET_RESOLVE',
    gesture: 'OPEN_PALM',
    mood: 'Determined',
    cooldownSec: 22,
  },
  {
    id: 'SORROW_COMBAT_ENTER_2',
    manifestation: 'SORROW',
    context: 'COMBAT_ENTER',
    text: 'Even a sword can become an instrument of mercy.',
    expression: 'SORROW_COMPASSIONATE',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 22,
  },
  {
    id: 'SORROW_COUNTER',
    manifestation: 'SORROW',
    context: 'COUNTER',
    text: 'The blade has no hatred. Perhaps I should learn from it.',
    expression: 'SORROW_SOLEMN',
    gesture: 'OPEN_PALM',
    mood: 'Determined',
    cooldownSec: 10,
  },
  {
    id: 'SORROW_LOW_HP',
    manifestation: 'SORROW',
    context: 'LOW_HP',
    text: 'I must not give up.',
    expression: 'SORROW_QUIET_RESOLVE',
    gesture: 'HEART',
    mood: 'Determined',
    cooldownSec: 16,
  },
  {
    id: 'SORROW_VICTORY',
    manifestation: 'SORROW',
    context: 'VICTORY',
    text: 'May you finally find rest.',
    expression: 'SORROW_PRAYERFUL',
    gesture: 'PRAYER',
    mood: 'Prayerful',
    cooldownSec: 12,
  },
  {
    id: 'SORROW_PROTECT_ALLY',
    manifestation: 'SORROW',
    context: 'PROTECT_ALLY',
    text: "I pray that my strength never becomes another person's sorrow.",
    expression: 'SORROW_PRAYERFUL',
    gesture: 'OPEN_PALM',
    mood: 'Compassionate',
    cooldownSec: 14,
  },

  {
    id: 'CONV_ACTIVATION',
    manifestation: 'CONVERGENCE',
    context: 'ACTIVATION',
    text: 'One blade. Two wills. One purpose.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Focused',
    cooldownSec: 10,
  },
  {
    id: 'CONV_COMBO_CHAIN',
    manifestation: 'CONVERGENCE',
    context: 'COMBO_CHAIN',
    text: 'Strength guided by compassion. Compassion protected by strength.',
    expression: 'CONVERGENCE_RESOLVE',
    gesture: 'BALANCED',
    mood: 'Determined',
    cooldownSec: 14,
  },
  {
    id: 'CONV_VICTORY',
    manifestation: 'CONVERGENCE',
    context: 'VICTORY',
    text: 'The blade never chose between us. Why did we?',
    expression: 'CONVERGENCE_SMILE',
    gesture: 'BALANCED',
    mood: 'Warm',
    cooldownSec: 12,
  },

  // ===========================================================================
  // PEACEFUL EXPLORATION DIALOGUE
  // ===========================================================================
  {
    id: 'SORROW_FLOWERS',
    manifestation: 'SORROW',
    context: 'NEAR_FLOWERS',
    text: 'They bloom without asking who will admire them.',
    expression: 'SORROW_GRATEFUL',
    gesture: 'OPEN_PALM',
    mood: 'Grateful',
    cooldownSec: 36,
  },
  {
    id: 'RAGE_FLOWERS',
    manifestation: 'RAGE',
    context: 'NEAR_FLOWERS',
    text: 'Stubborn little things. I respect that.',
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Reflective',
    cooldownSec: 36,
  },
  {
    id: 'SORROW_RAIN',
    manifestation: 'SORROW',
    context: 'DURING_RAIN',
    text: 'The earth must have been thirsty.',
    expression: 'SORROW_GRATEFUL',
    gesture: 'OPEN_PALM',
    mood: 'Grateful',
    cooldownSec: 45,
  },
  {
    id: 'RAGE_RAIN',
    manifestation: 'RAGE',
    context: 'DURING_RAIN',
    text: 'At least the dust is gone.',
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Quiet',
    cooldownSec: 45,
  },
  {
    id: 'SORROW_TREE',
    manifestation: 'SORROW',
    context: 'NEAR_TREE',
    text: 'Perhaps growing is the bravest thing we can do.',
    expression: 'SORROW_COMPASSIONATE',
    gesture: 'HEART',
    mood: 'Compassionate',
    cooldownSec: 36,
  },
  {
    id: 'RAGE_TREE',
    manifestation: 'RAGE',
    context: 'NEAR_TREE',
    text: 'Even after everything, it refuses to fall.',
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Reflective',
    cooldownSec: 36,
  },
  {
    id: 'SORROW_RETURN_HAVEN',
    manifestation: 'SORROW',
    context: 'RETURN_HAVEN',
    text: 'How blessed we are to have somewhere to return.',
    expression: 'SORROW_GRATEFUL',
    gesture: 'HEART',
    mood: 'Grateful',
    cooldownSec: 40,
  },
  {
    id: 'RAGE_RETURN_HAVEN',
    manifestation: 'RAGE',
    context: 'RETURN_HAVEN',
    text: "...It's good to be home.",
    expression: 'REFLECTIVE',
    gesture: 'FIST',
    mood: 'Quiet',
    cooldownSec: 40,
  },
];

const MENU_QUOTES_BY_MANIFESTATION: Record<Personality, DialogueLineEntry[]> = {
  RAGE: KAEL_DIALOGUE_REGISTRY.filter(
    (e) => e.manifestation === 'RAGE' && e.context === 'MENU_IDLE',
  ),
  SORROW: KAEL_DIALOGUE_REGISTRY.filter(
    (e) => e.manifestation === 'SORROW' && e.context === 'MENU_IDLE',
  ),
  CONVERGENCE: KAEL_DIALOGUE_REGISTRY.filter(
    (e) => e.manifestation === 'CONVERGENCE' && e.context === 'MENU_IDLE',
  ),
};

export function getLobbyQuotes(
  manifestation: Personality,
): readonly DialogueLineEntry[] {
  return MENU_QUOTES_BY_MANIFESTATION[manifestation];
}

export function getSignatureQuote(manifestation: Personality): DialogueLineEntry {
  return MENU_QUOTES_BY_MANIFESTATION[manifestation][0];
}

/**
 * Selects a strictly manifestation-owned line matching the requested context,
 * honoring per-line/context cooldowns so dialogue never overlaps or repeats excessively.
 */
export function selectContextualDialogue(
  manifestation: Personality,
  context: DialogueContextId,
  nowSec: number,
  lastPlayedMap: Map<string, number>,
): DialogueLineEntry | null {
  const candidates = KAEL_DIALOGUE_REGISTRY.filter(
    (e) => e.manifestation === manifestation && e.context === context,
  );
  if (candidates.length === 0) return null;

  const key = `${manifestation}:${context}`;
  const lastAt = lastPlayedMap.get(key) ?? -1e9;
  const cd = candidates[0].cooldownSec;
  if (nowSec - lastAt < cd) return null;

  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  lastPlayedMap.set(key, nowSec);
  return chosen;
}

/**
 * Verifies strict dialogue ownership across all entries in KAEL_DIALOGUE_REGISTRY.
 * Ensures Sorrow never owns Rage's laughter or fists, and Rage never owns Sorrow's prayer or tears.
 */
export function verifyDialogueOwnership(): {
  passed: boolean;
  checksRun: number;
  failures: string[];
} {
  const failures: string[] = [];
  let checksRun = 0;

  for (const entry of KAEL_DIALOGUE_REGISTRY) {
    checksRun += 1;
    const exprOwner = EXPRESSION_OWNER[entry.expression];
    if (exprOwner !== 'SHARED' && exprOwner !== entry.manifestation) {
      failures.push(
        `${entry.id}: expression ${entry.expression} owned by ${exprOwner}, not ${entry.manifestation}`,
      );
    }
    if (
      entry.manifestation === 'SORROW' &&
      (/AHAHAHA|\bHA!/i.test(entry.text) || entry.gesture === 'FACE_GESTURE')
    ) {
      failures.push(`${entry.id}: Sorrow entry leaked Rage laughter/gesture`);
    }
    if (
      entry.manifestation === 'RAGE' &&
      (entry.gesture === 'PRAYER' || entry.gesture === 'HEART')
    ) {
      failures.push(`${entry.id}: Rage entry leaked Sorrow prayer/heart gesture`);
    }
  }

  return {
    passed: failures.length === 0,
    checksRun,
    failures,
  };
}
