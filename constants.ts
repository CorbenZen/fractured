import {DEFAULT_STORY_CAMPAIGN} from './data/storyCampaign';
import {
  createEmptyWardenScoreLedger,
  WARDEN_SCORE_SCHEMA_VERSION,
} from './systems/wardenScore';
import type {PlayerProgression} from './types';
import {MusicTrack} from './utils/helper';

/**
 * RETRO ANIME FANTASY Palette Direction (Project Renaissance):
 * Unified semantic colour tokens across Main Interface, Headquarters, Rage, Sorrow, and Convergence.
 */
export const SOULBOUND_PALETTES = {
  MAIN: ['#111827', '#253248', '#596780', '#D9C9AB', '#F5EDE0'] as const,
  HEADQUARTERS: ['#344E41', '#75906B', '#C2C69A', '#E8B878', '#FFF0D5'] as const,
  RAGE: ['#301E2B', '#713443', '#C64C45', '#F27B52', '#FFD29D'] as const,
  SORROW: ['#172B3A', '#365A73', '#6599B1', '#9BD8DD', '#E3EFE9'] as const,
  CONVERGENCE: ['#29263E', '#766C9D', '#C987A0', '#8AC9CE', '#F3CE80'] as const,
  GLOBAL: {
    deepInk: '#111827',
    midnightSlate: '#253248',
    raisedSurface: '#34435E',
    parchment: '#D9C9AB',
    primaryText: '#F5EDE0',
    secondaryText: '#C5CEDC',
    mutedBorder: '#596780',
    warmGold: '#E8B878',
  },
  FUNCTIONAL: {
    warningCoral: '#F27B52',
    safeTeal: '#8AC9CE',
    objectiveGold: '#F3CE80',
    interactiveCyan: '#9BD8DD',
    healthGreen: '#75906B',
    unavailableSlate: '#596780',
    criticalAmber: '#FFD29D',
  },
};

export const THEME = {
  // CELESTIAL MODERN Interface Surfaces & Text
  obsidian: '#111827', // Midnight
  deepViolet: '#27233F', // Deep Violet
  panelBg: '#1C2438',
  darkSlate: '#232D42',
  raisedSurface: '#354159', // Slate
  parchment: '#F0C574', // Antique Gold
  ivory: '#F7F0E4', // Ivory
  muted: '#B4C0D2',
  borderMuted: '#4A5772',

  // Emotional Identity Accents
  ragePrimary: '#ED535F', // Rage
  rageDeep: '#C23946',
  rageMid: '#6E2939',
  rageGlow: '#FFB4BC',
  rageDark: '#2E1A26',

  sorrowPrimary: '#62CADF', // Sorrow
  sorrowDeep: '#2C6A7D',
  sorrowGlow: '#62CADF',
  sorrowMist: '#E4F6FA',
  sorrowDark: '#162D3E',

  gratitudeOlive: '#6E9B7D',
  gratitudeForest: '#2D473B',
  gratitudeSage: '#B8CBA8',
  gratitudeGold: '#F0C574',

  memoryMauve: '#B5A0F0', // Convergence
  memoryPlum: '#27233F', // Deep Violet

  convergenceGold: '#F0C574', // Antique Gold
  convergenceViolet: '#B5A0F0', // Convergence
  convergenceTeal: '#62CADF', // Sorrow
  successGreen: '#6E9B7D',

  districtSky: '#27233F',
  hqWarm: '#F7F0E4',

  // Expressive Display + Clean Readable UI Body + Tabular Mono
  fontFamily:
    "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif",
  displayFont: "'Cinzel', Georgia, serif",
  monoFont: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace",

  // Shared CELESTIAL MODERN Motion & Elevation Tokens
  motionHover: '120ms',
  motionPress: '85ms',
  motionRelease: '150ms',
  motionPanel: '190ms',
  shadowElevated:
    'inset 0 1px 0 rgba(247, 240, 228, 0.1), 0 16px 36px rgba(9, 13, 24, 0.68)',
};

export const LEGACY_CURRENCY_CONVERSION = {
  SHARDS_PER_CORE: 45,
  SHARDS_PER_ESSENCE: 120,
} as const;

export const DEFAULT_PROGRESSION: PlayerProgression = {
  wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
  wardenScore: 0,
  wardenScoreLedger: createEmptyWardenScoreLedger(),
  accountLevel: 1,
  accountXp: 0,
  echoShards: 180,
  fractureCores: 0,
  abyssalEssence: 0,
  currencyMigrationV1: true,
  weapons: {
    KATANA: {unlocked: true, level: 1, masteryXp: 0, masteryRank: 1},
    GAUNTLETS: {unlocked: false, level: 1, masteryXp: 0, masteryRank: 1},
    TWIN_BLADES: {unlocked: false, level: 1, masteryXp: 0, masteryRank: 1},
    SCYTHE: {unlocked: false, level: 1, masteryXp: 0, masteryRank: 1},
    SPIRIT_BOW: {unlocked: false, level: 1, masteryXp: 0, masteryRank: 1},
    GRAVITY_HAMMER: {unlocked: false, level: 1, masteryXp: 0, masteryRank: 1},
  },
  equippedWeapon: 'KATANA',
  equippedFragments: ['UNBROKEN_WILL', 'LAST_PROMISE'],
  unlockedFragments: ['UNBROKEN_WILL', 'LAST_PROMISE', 'CRIMSON_REGRET'],
  equippedImprints: [null, null],
  unlockedImprints: [],
  monsterKills: {},
  hqUpgrades: [],
  unlockedJournalEntries: ['THE_FIRST_RAIN'],
  unlockedTechniques: [],
  activeBounties: [
    {id: 'PERFECT_DODGES', progress: 0},
    {id: 'SOUL_SWITCH_COMBOS', progress: 0},
    {id: 'ARMOR_BREAKS', progress: 0},
  ],
  bountiesCompleted: 0,
  storyCleared: false,
  storyCampaign: DEFAULT_STORY_CAMPAIGN,
  mourningKingDefeated: false,
  bestScore: 0,
  dailyBestScore: 0,
  dailyBestTimeSec: null,
  dailyLastDate: '',
  missionsCompleted: 0,
  missionRanks: {},
  outfitAccent: 'CLASSIC',
  unlockedOutfits: ['CLASSIC'],
  completedLessons: [],
};

/** Game configuration schema. */
export const CONFIG = {
  // --- Game ---
  title: {
    value: 'Fractured',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1280,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 720,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // --- Camera (Anime diorama 3/4 isometric framing ~12-14% character height) ---
  fov: {
    value: 36,
    type: 'number',
    label: 'Field of View',
    group: 'Camera',
    min: 30,
    max: 65,
    step: 2,
  },
  cameraX: {
    value: 0,
    type: 'number',
    label: 'Camera Offset X',
    group: 'Camera',
  },
  cameraY: {
    value: 7.4,
    type: 'number',
    label: 'Camera Height',
    group: 'Camera',
    min: 5.5,
    max: 14,
    step: 0.4,
  },
  cameraZ: {
    value: 7.6,
    type: 'number',
    label: 'Camera Distance',
    group: 'Camera',
    min: 5.5,
    max: 14,
    step: 0.4,
  },

  // --- Visuals / Theme ---
  backgroundColor: {
    value: '#242e47',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#e11d48',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Rajdhani', 'Inter', system-ui, sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },
  ambientColor: {
    value: '#6d7b9e',
    type: 'color',
    label: 'Ambient Light Color',
    group: 'Visuals',
  },
  ambientIntensity: {
    value: 1.5,
    type: 'number',
    label: 'Ambient Intensity',
    group: 'Visuals',
    min: 1.5,
    max: 3.5,
    step: 0.1,
  },
  sunColor: {
    value: '#ffe0bd',
    type: 'color',
    label: 'Sun Color',
    group: 'Visuals',
  },
  sunIntensity: {
    value: 3.0,
    type: 'number',
    label: 'Sun Intensity',
    group: 'Visuals',
    min: 3.0,
    max: 6.0,
    step: 0.2,
  },
  hemiSkyColor: {
    value: '#8ea8de',
    type: 'color',
    label: 'Hemisphere Sky Color',
    group: 'Visuals',
  },
  hemiGroundColor: {
    value: '#534556',
    type: 'color',
    label: 'Hemisphere Ground Color',
    group: 'Visuals',
  },
  hemiIntensity: {
    value: 0.75,
    type: 'number',
    label: 'Hemisphere Intensity',
    group: 'Visuals',
    min: 0.4,
    max: 2.0,
    step: 0.05,
  },

  // --- Rules & Combat ---
  maxHealth: {
    value: 180,
    type: 'number',
    label: 'Kael Max Health',
    group: 'Rules',
    min: 100,
    max: 320,
    step: 10,
  },
  playerSpeed: {
    value: 7.8,
    type: 'number',
    label: 'Movement Speed',
    group: 'Rules',
    min: 4.0,
    max: 12.0,
    step: 0.2,
  },
  rageDamageMult: {
    value: 1.15,
    type: 'number',
    label: 'Rage Damage Multiplier',
    group: 'Rules',
    min: 1.0,
    max: 2.5,
    step: 0.05,
  },
  bossMaxHealth: {
    value: 1650,
    type: 'number',
    label: 'Shattered Seraph Boss Health',
    group: 'Rules',
    min: 800,
    max: 5000,
    step: 50,
  },
  startingLives: {
    value: 3,
    type: 'number',
    label: 'Shelter Civilians',
    group: 'Rules',
    min: 1,
    max: 5,
    step: 1,
  },

  // --- Physics ---
  gravity: {
    value: -20,
    type: 'number',
    label: 'Gravity',
    group: 'Physics',
    min: -30,
    max: -5,
    step: 1,
  },

  // --- Controls ---
  touchDeadZone: {
    value: 0.14,
    type: 'number',
    label: 'Touch Dead Zone',
    group: 'CONTROLS',
    min: 0.05,
    max: 0.3,
    step: 0.01,
  },
  touchSteerExpo: {
    value: 1.45,
    type: 'number',
    label: 'Touch Stick Curve',
    group: 'CONTROLS',
    min: 1.0,
    max: 2.2,
    step: 0.1,
  },
  steerRate: {
    value: 16,
    type: 'number',
    label: 'Move Acceleration',
    group: 'CONTROLS',
    min: 6,
    max: 25,
    step: 1,
  },
  steerReturnRate: {
    value: 20,
    type: 'number',
    label: 'Move Deceleration',
    group: 'CONTROLS',
    min: 8,
    max: 30,
    step: 1,
  },
  stickRadiusPx: {
    value: 58,
    type: 'number',
    label: 'Touch Stick Radius',
    group: 'CONTROLS',
    min: 44,
    max: 72,
    step: 2,
  },
  aimAssistDegrees: {
    value: 32,
    type: 'number',
    label: 'Aim Assist Cone (Deg)',
    group: 'CONTROLS',
    min: 8,
    max: 45,
    step: 2,
  },

  // --- System ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // --- Audio ---
  defaultMusicVolume: {
    value: 0.18,
    type: 'number',
    label: 'Default Music Volume',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
    min: 0,
    max: 1,
    step: 0.05,
  },
  backgroundMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/titan_clash.mp3',
    type: 'string',
    label: 'Background Music URL',
    group: 'Audio',
  },
};

const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

export type ConfigKey = keyof typeof CONFIG;

export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export const AVAILABLE_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    name: 'titan_clash',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/titan_clash.mp3',
    description:
      'High-intensity orchestral battle music for Fractured combat and Titan Raids.',
  },
  {
    name: 'heroes_journey',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/heroes_journey.mp3',
    description:
      'Warm hopeful orchestral theme for Warden Headquarters and exploration.',
  },
  {
    name: 'haunted_hollow',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/haunted_hollow.mp3',
    description:
      'Atmospheric supernatural drones for corrupted dimensions and The Abyss.',
  },
];
