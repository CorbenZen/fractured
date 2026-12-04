import type {
  EnemyKind,
  HudSnapshot,
  JournalEntryId,
  MemoryFragmentId,
  PlayerProgression,
  StoryCampaignChapterDef,
  StoryCampaignState,
  StoryChapterDisplayStatus,
  StoryChapterId,
  StoryCheckpointDef,
  StoryCheckpointId,
} from '../types';

export const DEFAULT_STORY_CAMPAIGN: StoryCampaignState = {
  activeChapterId: 'CH1_WORLD_BROKE',
  activeCheckpointId: null,
  completedChapters: [],
  claimedFirstClearRewards: [],
};

export type StoryAllyId = 'REI' | 'NOVA' | 'MIRA' | 'ASH';

export interface StoryDialogueLine {
  speaker: NonNullable<HudSnapshot['dialogueSpeaker']>;
  mood: string;
  text: string;
}

export interface StoryBeaconScript {
  id: string;
  x: number;
  z: number;
  label: string;
  color: string;
  dialogue: StoryDialogueLine;
  guardWave?: Array<{kind: EnemyKind; x: number; z: number}>;
}

export interface StoryChapterScript {
  chapterId: StoryChapterId;
  allies: StoryAllyId[];
  firstClearJournal?: JournalEntryId;
  firstClearFragment?: MemoryFragmentId;
  firstClearOutfit?: PlayerProgression['outfitAccent'];
  openingLine: StoryDialogueLine;
  step1Objective: string;
  step1SubObjective: string;
  step1Wave: Array<{kind: EnemyKind; x: number; z: number}>;
  step2Kind: 'BEACONS' | 'RESCUE_CIVILIANS' | 'REACH_MIRA' | 'SHRINE_CONVERGENCE';
  step2Objective: string;
  step2SubObjective: string;
  step2Line: StoryDialogueLine;
  step2Wave: Array<{kind: EnemyKind; x: number; z: number}>;
  step2Beacons?: StoryBeaconScript[];
  step3Kind:
    | 'SHRINE_RESTORE'
    | 'ELITE_GUARD'
    | 'MIRROR_REFLECTION'
    | 'COORDINATED_GATEWAYS'
    | 'ARCHITECT_BOSS';
  step3Objective: string;
  step3SubObjective: string;
  step3Line: StoryDialogueLine;
  step3Wave: Array<{kind: EnemyKind; x: number; z: number}>;
  step3Beacons?: StoryBeaconScript[];
  epilogueLines: StoryDialogueLine[];
}

/**
 * Shared Data-Driven Six-Chapter Story Campaign Registry (Project Evolution Phase 2).
 * All six chapters are fully implemented with distinct playable environments,
 * objectives, checkpoints, allied Wardens, character growth dialogue, and endings.
 */
export const STORY_CAMPAIGN_CHAPTERS: readonly StoryCampaignChapterDef[] = [
  {
    id: 'CH1_WORLD_BROKE',
    number: 1,
    shortTitle: 'When The World Broke',
    title: 'Chapter 1 · When The World Broke',
    regionId: 'LANTERN_CROSSING',
    regionName: 'Lantern Crossing',
    implemented: true,
    prerequisiteId: null,
    nextChapterId: 'CH2_ECHOES_YESTERDAY',
    centralTheme: 'Strength becomes meaningful when used to protect others.',
    spoilerFreeTeaser:
      'On a sunset overlook above Lantern Crossing, a fresh sky fracture tests Kael’s guarded resolve.',
    summary:
      'Investigate a sky fracture over Lantern Crossing, awaken Sorrow upon reaching frightened survivor Elena, stabilize the fractured shrine, and confront The Shattered Seraph.',
    featuredCast: 'Kael (Rage & Sorrow), Elena, The Shattered Seraph',
    objectives: [
      'Survey Lantern Crossing & clear the arrival Echoes',
      'Reach frightened survivor Elena & awaken Sorrow',
      'Break the Sentinel Guard with Manifestation Switching [Q]',
      'Stabilize the Fractured Shrine ring',
      'Defeat The Shattered Seraph & return to Warden Haven',
    ],
    checkpoints: [
      {
        id: 'CH1_ARRIVAL',
        order: 0,
        label: 'Sunset Overlook · Arrival',
        stage: 'ROOFTOP_OVERLOOK',
        spawnPos: [0, 0, 19],
        switchUnlocked: false,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Survey Lantern Crossing and clear the arrival Echoes',
      },
      {
        id: 'CH1_AWAKENED',
        order: 1,
        label: 'Awakened · Sentinel Guard',
        stage: 'FRACTURE_APPROACH',
        spawnPos: [0, 0, 10],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Break the Sentinel Guard beyond Celestial Bridge',
      },
      {
        id: 'CH1_SHRINE',
        order: 2,
        label: 'Fractured Shrine',
        stage: 'STABILIZE_FRACTURE',
        spawnPos: [0, 0, 1],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Stabilize the Fractured Shrine ring',
      },
      {
        id: 'CH1_GUARDIAN',
        order: 3,
        label: 'Sanctuary · The Shattered Seraph',
        stage: 'BOSS_ENCOUNTER',
        spawnPos: [0, 0, -2],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Defeat The Shattered Seraph',
      },
    ],
    firstClearShards: 160,
    replayShards: 95,
    firstClearRewardLabels: [
      '160 Echo Shards',
      'Warden Vanguard Outfit',
      'Memory Fragments: Silent Resolve & Shattered Hope',
      'Journal Entry: Beneath The Mask',
    ],
  },
  {
    id: 'CH2_ECHOES_YESTERDAY',
    number: 2,
    shortTitle: 'Echoes of Yesterday',
    title: 'Chapter 2 · Echoes of Yesterday',
    regionId: 'MOON_GARDEN',
    regionName: 'Moon Garden',
    implemented: true,
    prerequisiteId: 'CH1_WORLD_BROKE',
    nextChapterId: 'CH3_CITY_NEVER_WOKE',
    centralTheme:
      'Gratitude means recognizing what remains without denying what was lost.',
    spoilerFreeTeaser:
      'Unusual Resonance signals drift across the moonlit lantern woodland—calling Kael, Rei, and Nova to investigate.',
    summary:
      'Venture into Moon Garden alongside Rei and Nova, recover three ordinary memories trapped inside the grove, and restore the Moon Sanctuary Shrine.',
    featuredCast: 'Kael, Rei, Nova',
    objectives: [
      'Clear the Moonlit Gate Echoes with Rei and Nova',
      'Recover 3 Forgotten Memory Beacons across Moon Garden',
      'Stabilize the Moon Sanctuary Shrine against the Shrine Guard',
    ],
    checkpoints: [
      {
        id: 'CH2_ARRIVAL',
        order: 0,
        label: 'Moonlit Woodland Arrival',
        stage: 'STORY_STEP_1',
        spawnPos: [0, 0, 18],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Follow the Resonance signals with Rei and Nova',
      },
      {
        id: 'CH2_MEMORIES',
        order: 1,
        label: 'Grove of Forgotten Memories',
        stage: 'STORY_STEP_2',
        spawnPos: [0, 0, 9.5],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Recover 3 Forgotten Memory Beacons across Moon Garden',
      },
      {
        id: 'CH2_SHRINE',
        order: 2,
        label: 'Moon Sanctuary Shrine',
        stage: 'STORY_STEP_3',
        spawnPos: [0, 0, 1],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Restore the Moon Sanctuary Shrine and defeat its guardians',
      },
    ],
    firstClearShards: 210,
    replayShards: 115,
    firstClearRewardLabels: [
      '210 Echo Shards',
      'Memory Fragment: Fading Laughter',
      'Journal Entry: Moonlit Paper Lanterns',
      'Unlocks Chapter 3 · The City That Never Woke',
    ],
  },
  {
    id: 'CH3_CITY_NEVER_WOKE',
    number: 3,
    shortTitle: 'The City That Never Woke',
    title: 'Chapter 3 · The City That Never Woke',
    regionId: 'CRIMSON_SHRINE',
    regionName: 'Crimson Shrine',
    implemented: true,
    prerequisiteId: 'CH2_ECHOES_YESTERDAY',
    nextChapterId: 'CH4_MONSTER_MY_FACE',
    centralTheme: 'Courage means accepting responsibility.',
    spoilerFreeTeaser:
      'Veteran Warden Ash leads Kael into weathered red-stone streets suspended beneath autumn leaves.',
    summary:
      'Stand beside Veteran Warden Ash in Crimson Shrine, shield three endangered civilians from relentless Ravagers, and break the Architect’s Hexagonal Seal.',
    featuredCast: 'Kael, Ash, Trapped Civilians',
    objectives: [
      'Push past the Autumn Gate ambush alongside Ash',
      'Rescue 3 endangered civilians across Crimson Shrine',
      'Break the Architect’s Hexagonal Seal at the High Sanctuary',
    ],
    checkpoints: [
      {
        id: 'CH3_ARRIVAL',
        order: 0,
        label: 'Autumn City Gates',
        stage: 'STORY_STEP_1',
        spawnPos: [0, 0, 18],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Clear the Brazier Promenade ambush with Ash',
      },
      {
        id: 'CH3_RESCUE',
        order: 1,
        label: 'Evacuation Promenade',
        stage: 'STORY_STEP_2',
        spawnPos: [0, 0, 9.5],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Shield and evacuate 3 trapped civilians',
      },
      {
        id: 'CH3_ARCHITECT_SEAL',
        order: 2,
        label: 'The Architect’s Seal',
        stage: 'STORY_STEP_3',
        spawnPos: [0, 0, 0.5],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Defeat the Branded War-Wardens at the High Sanctuary',
      },
    ],
    firstClearShards: 240,
    replayShards: 125,
    firstClearRewardLabels: [
      '240 Echo Shards',
      'Memory Fragment: Crimson Regret',
      'Journal Entry: Ash’s Quiet Weight',
      'Unlocks Chapter 4 · A Monster With My Face',
    ],
  },
  {
    id: 'CH4_MONSTER_MY_FACE',
    number: 4,
    shortTitle: 'A Monster With My Face',
    title: 'Chapter 4 · A Monster With My Face',
    regionId: 'FORGOTTEN_STATION',
    regionName: 'Inverted Fracture',
    implemented: true,
    prerequisiteId: 'CH3_CITY_NEVER_WOKE',
    nextChapterId: 'CH5_LAST_PROMISE',
    centralTheme: 'Our weaknesses do not have to define us.',
    spoilerFreeTeaser:
      'Separated inside an inverted mirror fracture, Kael faces a reflection that knows every stance he uses.',
    summary:
      'Navigate the Inverted Fracture alone, awaken three Memory Anchors forcing Rage and Sorrow to confront their own flaws, and defeat Kael’s adaptive Reflection while The Architect speaks.',
    featuredCast: 'Kael, Adaptive Reflection, The Architect',
    objectives: [
      'Survive the Mirror Threshold ambush alone',
      'Activate 3 Inverted Memory Anchors & confront inner doubts',
      'Defeat the Adaptive Reflection in the Inverted Station',
    ],
    checkpoints: [
      {
        id: 'CH4_ARRIVAL',
        order: 0,
        label: 'Mirror Threshold',
        stage: 'STORY_STEP_1',
        spawnPos: [0, 0, 18],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Break through the Mirror Threshold distortion',
      },
      {
        id: 'CH4_ANCHORS',
        order: 1,
        label: 'Inverted Memory Anchors',
        stage: 'STORY_STEP_2',
        spawnPos: [0, 0, 9.5],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Activate 3 Memory Anchors to expose the Reflection',
      },
      {
        id: 'CH4_REFLECTION',
        order: 2,
        label: 'The Adaptive Reflection',
        stage: 'STORY_STEP_3',
        spawnPos: [0, 0, 3],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Defeat your Adaptive Reflection',
      },
    ],
    firstClearShards: 270,
    replayShards: 140,
    firstClearRewardLabels: [
      '270 Echo Shards',
      'Memory Fragment: Silent Tears',
      'Journal Entry: Two Halves in the Glass',
      'Unlocks Chapter 5 · The Last Promise',
    ],
  },
  {
    id: 'CH5_LAST_PROMISE',
    number: 5,
    shortTitle: 'The Last Promise',
    title: 'Chapter 5 · The Last Promise',
    regionId: 'GLASS_SANCTUARY',
    regionName: 'Glass Sanctuary',
    implemented: true,
    prerequisiteId: 'CH4_MONSTER_MY_FACE',
    nextChapterId: 'CH6_CONVERGENCE',
    centralTheme: 'Compassion does not require carrying every burden alone.',
    spoilerFreeTeaser:
      'Across a twilight crystalline waterfront, Mira’s route becomes isolated as Resonance begins to surge.',
    summary:
      'Advance across Glass Sanctuary with Rei and Nova, fight through the surge to reach isolated Mira, and coordinate all four Wardens to stabilize the Prismatic Gateways.',
    featuredCast: 'Kael, Mira, Nova, Rei',
    objectives: [
      'Break the Prismatic Forecourt surge with Rei and Nova',
      'Reach isolated Mira at the Sanctuary Colonnade',
      'Stabilize 3 Prismatic Gateways alongside Mira, Rei, and Nova',
    ],
    checkpoints: [
      {
        id: 'CH5_ARRIVAL',
        order: 0,
        label: 'Twilight Waterfront',
        stage: 'STORY_STEP_1',
        spawnPos: [0, 0, 18],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Fight through the waterfront surge with Rei and Nova',
      },
      {
        id: 'CH5_REACH_MIRA',
        order: 1,
        label: 'Isolated Colonnade',
        stage: 'STORY_STEP_2',
        spawnPos: [0, 0, 9],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Break through to Mira’s ward beacon before it collapses',
      },
      {
        id: 'CH5_GATEWAYS',
        order: 2,
        label: 'Coordinated Gateways',
        stage: 'STORY_STEP_3',
        spawnPos: [0, 0, 0],
        switchUnlocked: true,
        startingPersonality: 'SORROW',
        objectiveSummary: 'Stabilize 3 Prismatic Gateways with the squad',
      },
    ],
    firstClearShards: 300,
    replayShards: 150,
    firstClearRewardLabels: [
      '300 Echo Shards',
      'Memory Fragment: Last Promise',
      'Journal Entry: Hands That Held The Bridge',
      'Unlocks Chapter 6 · Convergence',
    ],
  },
  {
    id: 'CH6_CONVERGENCE',
    number: 6,
    shortTitle: 'Convergence',
    title: 'Chapter 6 · Convergence',
    regionId: 'GLASS_SANCTUARY',
    regionName: 'Celestial Domain',
    implemented: true,
    prerequisiteId: 'CH5_LAST_PROMISE',
    nextChapterId: null,
    centralTheme:
      'True strength combines courage, compassion and self-respect.',
    spoilerFreeTeaser:
      'At the heart of the celestial domain, Kael and the Wardens confront the Architect’s final mechanism.',
    summary:
      'March into the Celestial Domain with Rei, Nova, Mira, and Ash, unite Rage and Sorrow in voluntary Convergence, confront The Architect, and return to Warden Haven for a playable epilogue.',
    featuredCast: 'Kael, Rei, Nova, Mira, Ash, The Architect',
    objectives: [
      'Breach the Celestial Approach alongside all four Wardens',
      'Harmonize the Celestial Conduit in voluntary Convergence',
      'Defeat The Architect & unlock the Playable Warden Haven Epilogue',
    ],
    checkpoints: [
      {
        id: 'CH6_ARRIVAL',
        order: 0,
        label: 'Celestial Approach',
        stage: 'STORY_STEP_1',
        spawnPos: [0, 0, 18],
        switchUnlocked: true,
        startingPersonality: 'RAGE',
        objectiveSummary: 'Advance with all four Wardens through the Celestial Approach',
      },
      {
        id: 'CH6_HARMONY',
        order: 1,
        label: 'Voluntary Convergence',
        stage: 'STORY_STEP_2',
        spawnPos: [0, 0, 4],
        switchUnlocked: true,
        startingPersonality: 'CONVERGENCE',
        objectiveSummary: 'Stabilize the Celestial Conduit as Rage and Sorrow unite',
      },
      {
        id: 'CH6_ARCHITECT',
        order: 2,
        label: 'The Architect’s Throne',
        stage: 'STORY_STEP_3',
        spawnPos: [0, 0, 0],
        switchUnlocked: true,
        startingPersonality: 'CONVERGENCE',
        objectiveSummary: 'Confront and defeat The Architect',
      },
    ],
    firstClearShards: 360,
    replayShards: 175,
    firstClearRewardLabels: [
      '360 Echo Shards',
      'Crimson Sovereign Outfit',
      'Memory Fragment: Unbroken Will',
      'Journal Entry: Dawn Over Warden Haven + Playable Epilogue',
    ],
  },
];

/**
 * Data-driven playable scripts for Chapters 2–6 (Chapter 1 uses its dedicated signature sequence
 * with Rooftop Overlook, Elena rescue & Rage-to-Sorrow transition while sharing the same campaign state).
 */
export const STORY_CHAPTER_SCRIPTS: Partial<
  Record<StoryChapterId, StoryChapterScript>
> = {
  CH2_ECHOES_YESTERDAY: {
    chapterId: 'CH2_ECHOES_YESTERDAY',
    allies: ['REI', 'NOVA'],
    firstClearJournal: 'MOON_LANTERNS',
    firstClearFragment: 'FADING_LAUGHTER',
    openingLine: {
      speaker: 'WARDEN',
      mood: 'Curious',
      text: 'NOVA: "Moon Garden’s Resonance isn’t screaming—it’s humming right in tune with your Echo Katana! Clear the gate and let’s trace the echoes!"',
    },
    step1Objective: 'Clear the Moonlit Gate Echoes with Rei & Nova',
    step1SubObjective: 'Defeat the restless Blooms and Wraiths blocking the grove',
    step1Wave: [
      {kind: 'DREAM_WEAVER', x: -5.2, z: 12.2},
      {kind: 'BLOOM', x: 5.2, z: 12.2},
      {kind: 'HOLLOW', x: -2.4, z: 10.6},
      {kind: 'HOLLOW', x: 2.4, z: 10.6},
    ],
    step2Kind: 'BEACONS',
    step2Objective: 'Recover 3 Forgotten Memory Beacons across Moon Garden',
    step2SubObjective: 'Approach each luminous Moon Beacon and press [F] to listen',
    step2Line: {
      speaker: 'WARDEN',
      mood: 'Rival',
      text: 'REI: "Three harmonic pockets ahead—west statue walk, east lotus path, and the north clearing. Try keeping up, Dual-Soul."',
    },
    step2Wave: [
      {kind: 'DREAM_WEAVER', x: -11.5, z: -0.5},
      {kind: 'BLOOM', x: 11.5, z: -0.5},
      {kind: 'LAMENT', x: 0, z: -8.5},
      {kind: 'WRAITH', x: 4.5, z: -6.5},
    ],
    step2Beacons: [
      {
        id: 'ch2-b1',
        x: -12.6,
        z: 1.6,
        label: 'Listen · Unbroken Teacup',
        color: '#72C6DE',
        dialogue: {
          speaker: 'SORROW',
          mood: 'Grateful',
          text: '"Two teacups set on a stone bench—chipped at the rim, still warm with rain. Losing yesterday doesn’t erase what we kept."',
        },
        guardWave: [{kind: 'BLOOM', x: -10.5, z: -2.2}],
      },
      {
        id: 'ch2-b2',
        x: 12.6,
        z: 1.6,
        label: 'Listen · Forged Shard Inscription',
        color: '#DDBB79',
        dialogue: {
          speaker: 'WARDEN',
          mood: 'Curious',
          text: 'NOVA: "Wait—this ancient stone seal bears the exact crystal grain as your Echo Katana! Forged from a single fragment of the fractured world... answering both fury and grief!"',
        },
        guardWave: [{kind: 'WRAITH', x: 10.5, z: -2.2}],
      },
      {
        id: 'ch2-b3',
        x: 0,
        z: -10.6,
        label: 'Listen · Chalk Hopscotch',
        color: '#B69BE8',
        dialogue: {
          speaker: 'RAGE',
          mood: 'Reflective',
          text: '"...Kids drew this the morning the sky cracked. Fine—we don’t pretend it didn’t hurt. We make sure they get to draw again."',
        },
      },
    ],
    step3Kind: 'SHRINE_RESTORE',
    step3Objective: 'Restore the Moon Sanctuary Shrine',
    step3SubObjective: 'Stand inside the Shrine ring & defeat the Moonlit Guardians',
    step3Line: {
      speaker: 'WARDEN',
      mood: 'Rival',
      text: 'REI: "The central shrine is reacting! Hold the ring, Kael—Nova and I have your flanks!"',
    },
    step3Wave: [
      {kind: 'THORN_GUARDIAN', x: 0, z: -12.6},
      {kind: 'DREAM_WEAVER', x: -5.2, z: -9.8},
      {kind: 'BLOOM', x: 5.2, z: -9.8},
      {kind: 'LAMENT', x: 0, z: -15.8},
    ],
    epilogueLines: [
      {
        speaker: 'WARDEN',
        mood: 'Warm',
        text: 'NOVA: "The shrine settled! Whoever built the fractures missed one thing—ordinary memories refuse to go out."',
      },
      {
        speaker: 'SORROW',
        mood: 'Grateful',
        text: '"We didn’t have to deny what was lost to be grateful for Rei, Nova, and tonight’s lanterns."',
      },
      {
        speaker: 'RAGE',
        mood: 'Smug',
        text: '"Hmph. And Rei owes us ramen for beating her to the shrine. Let’s report back to Ash!"',
      },
    ],
  },

  CH3_CITY_NEVER_WOKE: {
    chapterId: 'CH3_CITY_NEVER_WOKE',
    allies: ['ASH'],
    firstClearJournal: 'ASHES_PROMISE',
    firstClearFragment: 'CRIMSON_REGRET',
    openingLine: {
      speaker: 'WARDEN',
      mood: 'Veteran',
      text: 'ASH: "Eyes sharp, kid. Ten years ago I fought beside The Architect in these red-stone streets. Move out!"',
    },
    step1Objective: 'Break the Autumn Gate Ambush with Ash',
    step1SubObjective: 'Defeat the Shardhound and Ravager raiders on the promenade',
    step1Wave: [
      {kind: 'EMBER_FOX', x: -5.4, z: 12.6},
      {kind: 'EMBER_FOX', x: 5.4, z: 12.6},
      {kind: 'SHARDHOUND', x: -2.0, z: 10.2},
      {kind: 'HOLLOW', x: 2.0, z: 10.2},
    ],
    step2Kind: 'RESCUE_CIVILIANS',
    step2Objective: 'Shield & Evacuate 3 Endangered Civilians',
    step2SubObjective: 'Reach each trapped civilian across Crimson Shrine and press [F]',
    step2Line: {
      speaker: 'RAGE',
      mood: 'Protective',
      text: '"Forget chasing glory—civilians are pinned on both flanks! Let them fear the sword. I’ll decide what it protects!"',
    },
    step2Wave: [
      {kind: 'RAVAGER', x: -8.6, z: 1.8},
      {kind: 'EMBER_FOX', x: 8.6, z: 1.8},
      {kind: 'THORN_GUARDIAN', x: 0, z: -6.5},
      {kind: 'SHARDHOUND', x: 5.4, z: -4.5},
    ],
    step3Kind: 'ELITE_GUARD',
    step3Objective: 'Shatter the Architect’s Branded Guard',
    step3SubObjective: 'Defeat the Hexagonal-Branded War-Wardens at the High Sanctuary',
    step3Line: {
      speaker: 'WARDEN',
      mood: 'Veteran',
      text: 'ASH: "That hexagonal brand on their armor—that’s The Architect’s signature. Bring them down so nobody else gets sealed in here!"',
    },
    step3Wave: [
      {kind: 'RAVAGER', x: -4.2, z: -11.4},
      {kind: 'SENTINEL', x: 4.2, z: -11.4},
      {kind: 'EMBER_FOX', x: -2.6, z: -14.8},
      {kind: 'WRAITH', x: 2.6, z: -14.8},
    ],
    epilogueLines: [
      {
        speaker: 'WARDEN',
        mood: 'Veteran',
        text: 'ASH: "You gave up an easy brawl to shield three strangers who’ll never even know your name. That’s real courage, Kael."',
      },
      {
        speaker: 'RAGE',
        mood: 'Determined',
        text: '"Glory doesn’t keep anyone breathing. If The Architect thinks separating our hearts makes people safe—they’re wrong."',
      },
      {
        speaker: 'SORROW',
        mood: 'Warm',
        text: '"Thank you for standing guard over them. Next time, we face The Architect together."',
      },
    ],
  },

  CH4_MONSTER_MY_FACE: {
    chapterId: 'CH4_MONSTER_MY_FACE',
    allies: [],
    firstClearJournal: 'CRACKED_MIRROR',
    firstClearFragment: 'SILENT_TEARS',
    openingLine: {
      speaker: 'BOSS',
      mood: 'Architect',
      text: 'THE ARCHITECT: "Welcome, Vessel Zero. Here, without allies or applause, let us see whether your pride or your grief breaks first."',
    },
    step1Objective: 'Survive the Mirror Threshold Alone',
    step1SubObjective: 'Clear the Mimic and Wraith distortions closing in',
    step1Wave: [
      {kind: 'CRYSTAL_SCARAB', x: -4.8, z: 12.2},
      {kind: 'MIMIC', x: 4.8, z: 12.2},
      {kind: 'HOLLOW', x: 0, z: 10.4},
    ],
    step2Kind: 'BEACONS',
    step2Objective: 'Activate 3 Inverted Memory Anchors',
    step2SubObjective: 'Press [F] at each Memory Anchor to break the illusion',
    step2Line: {
      speaker: 'SORROW',
      mood: 'Focused',
      text: '"Three anchors are pinning this mirrored station together. If we face what’s inside them honestly, the Reflection has to show itself."',
    },
    step2Wave: [
      {kind: 'CRYSTAL_SCARAB', x: -11.2, z: -1.8},
      {kind: 'SENTINEL', x: 11.2, z: -1.8},
    ],
    step2Beacons: [
      {
        id: 'ch4-b1',
        x: -12.4,
        z: 1.5,
        label: 'Anchor · Mirror of Pride',
        color: '#E06464',
        dialogue: {
          speaker: 'RAGE',
          mood: 'Reflective',
          text: '"...I acted loud so nobody would see how terrified I was of failing again. Pride kept me swinging—it didn’t make me invincible."',
        },
        guardWave: [{kind: 'HOLLOW', x: -9.5, z: 3.5}],
      },
      {
        id: 'ch4-b2',
        x: 12.4,
        z: 1.5,
        label: 'Anchor · Mirror of Isolation',
        color: '#72C6DE',
        dialogue: {
          speaker: 'SORROW',
          mood: 'Compassionate',
          text: '"I told myself carrying everyone’s pain silently was kindness. It wasn’t—it was being too afraid to ask Rei, Mira, or you for help."',
        },
        guardWave: [{kind: 'MIMIC', x: 9.5, z: 3.5}],
      },
      {
        id: 'ch4-b3',
        x: 0,
        z: -10.2,
        label: 'Anchor · The Fractured Core',
        color: '#B69BE8',
        dialogue: {
          speaker: 'BOSS',
          mood: 'Architect',
          text: 'THE ARCHITECT: "Admirable confession. Now prove you have outgrown your own shadow!"',
        },
      },
    ],
    step3Kind: 'MIRROR_REFLECTION',
    step3Objective: 'Defeat Your Adaptive Reflection',
    step3SubObjective: 'Switch stances [Q] & vary melee/ranged patterns to outsmart Mirror Kael',
    step3Line: {
      speaker: 'RAGE',
      mood: 'Intense',
      text: '"It copies every habit we fall back on! Mix up our swings and switch stances—let’s show it we’re more than our mistakes!"',
    },
    step3Wave: [],
    epilogueLines: [
      {
        speaker: 'SORROW',
        mood: 'Relieved',
        text: '"I wondered if the blade reflected a monster—or just my own fear of being seen. Neither has to be our cage."',
      },
      {
        speaker: 'RAGE',
        mood: 'Determined',
        text: '"Steel only shows what we choose to fight for. Look—the mirror’s cracking open toward Glass Sanctuary. Mira needs us!"',
      },
    ],
  },

  CH5_LAST_PROMISE: {
    chapterId: 'CH5_LAST_PROMISE',
    allies: ['REI', 'NOVA'],
    firstClearJournal: 'SHARED_BURDEN',
    firstClearFragment: 'LAST_PROMISE',
    openingLine: {
      speaker: 'WARDEN',
      mood: 'Focused',
      text: 'NOVA: "Mira’s Aegis ward is holding the north waterfront—barely! Push across the bridge before the surge cuts her off!"',
    },
    step1Objective: 'Breach the Twilight Waterfront with Rei & Nova',
    step1SubObjective: 'Clear the Crystal Forecourt vanguard blocking the bridge',
    step1Wave: [
      {kind: 'DREAM_WEAVER', x: -5.2, z: 12.4},
      {kind: 'CRYSTAL_SCARAB', x: -1.8, z: 10.6},
      {kind: 'CRYSTAL_SCARAB', x: 1.8, z: 10.6},
      {kind: 'WRAITH', x: 5.2, z: 12.4},
    ],
    step2Kind: 'REACH_MIRA',
    step2Objective: 'Reach Isolated Mira at the Sanctuary Colonnade',
    step2SubObjective: 'Defeat the flanking Echoes and press [F] at Mira’s Aegis Beacon',
    step2Line: {
      speaker: 'SORROW',
      mood: 'Quiet Resolve',
      text: '"May this blade never forget why it was drawn. Rei, cover the west spire—Nova, boost the conduit! Let’s reach Mira together!"',
    },
    step2Wave: [
      {kind: 'RAVAGER', x: -5.8, z: -4.2},
      {kind: 'LAMENT', x: 5.8, z: -4.2},
      {kind: 'DREAM_WEAVER', x: 0, z: -7.5},
      {kind: 'WRAITH', x: 4.5, z: -8.2},
    ],
    step2Beacons: [
      {
        id: 'ch5-mira',
        x: 0,
        z: -9.8,
        label: 'Reinforce Mira’s Aegis Ward',
        color: '#72C6DE',
        dialogue: {
          speaker: 'WARDEN',
          mood: 'Warm',
          text: 'MIRA: "Kael—you asked the whole squad to move with you! Stand beside me, everyone—three gateways left to stabilize!"',
        },
      },
    ],
    step3Kind: 'COORDINATED_GATEWAYS',
    step3Objective: 'Stabilize 3 Prismatic Gateways with Mira, Rei & Nova',
    step3SubObjective: 'Activate all 3 Gateway Nodes [F] while holding off the Sanctuary Guard',
    step3Line: {
      speaker: 'WARDEN',
      mood: 'Warm',
      text: 'MIRA: "I’m right beside you, Kael! Seal the west, east, and central gateways so we can open the road to The Architect!"',
    },
    step3Wave: [
      {kind: 'SENTINEL', x: -9.5, z: -7.5},
      {kind: 'RAVAGER', x: 9.5, z: -7.5},
      {kind: 'DREAM_WEAVER', x: -4.2, z: -12.6},
      {kind: 'CRYSTAL_SCARAB', x: 4.2, z: -12.6},
    ],
    step3Beacons: [
      {
        id: 'ch5-g1',
        x: -11.5,
        z: -8.8,
        label: 'Stabilize West Gateway',
        color: '#72C6DE',
        dialogue: {
          speaker: 'WARDEN',
          mood: 'Rival',
          text: 'REI: "West gateway locked! One down—keep moving!"',
        },
      },
      {
        id: 'ch5-g2',
        x: 11.5,
        z: -8.8,
        label: 'Stabilize East Gateway',
        color: '#DDBB79',
        dialogue: {
          speaker: 'WARDEN',
          mood: 'Curious',
          text: 'NOVA: "East harmonic lock confirmed! Only the central sanctuary prism remains!"',
        },
      },
      {
        id: 'ch5-g3',
        x: 0,
        z: -11.2,
        label: 'Stabilize Central Sanctuary Prism',
        color: '#B69BE8',
        dialogue: {
          speaker: 'SORROW',
          mood: 'Relieved',
          text: '"All three gateways harmonized! Compassion isn’t carrying every burden alone—it’s trusting the hands reaching back."',
        },
      },
    ],
    epilogueLines: [
      {
        speaker: 'WARDEN',
        mood: 'Warm',
        text: 'MIRA: "Look at the horizon, Kael. The Celestial Domain is open—and none of us had to stand alone to get here."',
      },
      {
        speaker: 'RAGE',
        mood: 'Determined',
        text: '"Ash is already waiting ahead. One last climb—let’s finish what The Architect started!"',
      },
    ],
  },

  CH6_CONVERGENCE: {
    chapterId: 'CH6_CONVERGENCE',
    allies: ['REI', 'NOVA', 'MIRA', 'ASH'],
    firstClearJournal: 'CONVERGENCE_DAWN',
    firstClearFragment: 'UNBROKEN_WILL',
    firstClearOutfit: 'CRIMSON_SOVEREIGN',
    openingLine: {
      speaker: 'WARDEN',
      mood: 'Veteran',
      text: 'ASH: "All four Wardens on your wing, Kael. Let’s break through the Celestial Approach and end the Fracture War!"',
    },
    step1Objective: 'Breach the Celestial Approach with All Wardens',
    step1SubObjective: 'Defeat the Architect’s Outer Resonance Vanguard',
    step1Wave: [
      {kind: 'CRYSTAL_SCARAB', x: -5.4, z: 11.4},
      {kind: 'EMBER_FOX', x: 5.4, z: 11.4},
      {kind: 'DREAM_WEAVER', x: -3.2, z: 4.0},
      {kind: 'THORN_GUARDIAN', x: 3.2, z: 4.0},
      {kind: 'WRAITH', x: 0, z: 2.2},
    ],
    step2Kind: 'SHRINE_CONVERGENCE',
    step2Objective: 'Harmonize the Celestial Conduit in Voluntary Convergence',
    step2SubObjective:
      'Hold the Sanctuary Conduit ring as Rage & Sorrow unite by choice',
    step2Line: {
      speaker: 'CONVERGENCE',
      mood: 'Focused',
      text: '"The blade never chose between us. Why did we? One blade. Two wills. One purpose!"',
    },
    step2Wave: [
      {kind: 'ASTRAL_SERPENT', x: 0, z: -13.6},
      {kind: 'RAVAGER', x: -5.8, z: -9.8},
      {kind: 'DREAM_WEAVER', x: 5.8, z: -9.8},
      {kind: 'CRYSTAL_SCARAB', x: 0, z: -8.6},
    ],
    step3Kind: 'ARCHITECT_BOSS',
    step3Objective: 'Confront and Defeat The Architect',
    step3SubObjective: 'Use Convergence [T], Emotional Counters [Q], and the Wardens’ support to break all 3 phases',
    step3Line: {
      speaker: 'BOSS',
      mood: 'Architect',
      text: 'THE ARCHITECT: "You refuse to erase pain, yet you refuse to let it make you cruel? Then test your Harmony against the Sovereign Seal!"',
    },
    step3Wave: [{kind: 'MOURNING_KING', x: 0, z: -12.0}],
    epilogueLines: [
      {
        speaker: 'BOSS',
        mood: 'Memory',
        text: 'THE ARCHITECT: "...Even with every scar left unsealed... you chose each other. Perhaps a healing sky does not need my cages."',
      },
      {
        speaker: 'CONVERGENCE',
        mood: 'Calm',
        text: '"True strength isn’t hardening your heart or losing yourself—it’s courage, compassion, and self-respect walking side by side."',
      },
      {
        speaker: 'WARDEN',
        mood: 'Warm',
        text: 'MIRA: "The fractures above Warden Haven are clearing! Come home, Kael—everyone is waiting beneath the Tree of Tomorrow."',
      },
    ],
  },
};

export const TOTAL_CAMPAIGN_LEVELS = 19;

const CAMPAIGN_LEVEL_ENTRIES: Array<{
  level: number;
  chapterId: StoryChapterId;
  checkpointId: StoryCheckpointId;
}> = [];
{
  let seq = 1;
  for (const ch of STORY_CAMPAIGN_CHAPTERS) {
    for (const cp of ch.checkpoints) {
      CAMPAIGN_LEVEL_ENTRIES.push({
        level: seq++,
        chapterId: ch.id,
        checkpointId: cp.id,
      });
    }
  }
}

/**
 * Maps a permanent Story (chapterId, checkpointId) pair onto a monotonic 1..19
 * campaign progress index so Ch.2–Ch.6 checkpoints never collide with Ch.1 (1..4).
 */
export function getCampaignProgressLevel(
  chapterId: StoryChapterId,
  checkpointId?: StoryCheckpointId | null,
): number {
  const ch = getStoryChapterDef(chapterId);
  const cpId = checkpointId ?? ch.checkpoints[0].id;
  const hit = CAMPAIGN_LEVEL_ENTRIES.find(
    (e) => e.chapterId === ch.id && e.checkpointId === cpId,
  );
  if (hit) return hit.level;
  const firstOfCh = CAMPAIGN_LEVEL_ENTRIES.find((e) => e.chapterId === ch.id);
  return firstOfCh?.level ?? 1;
}

/**
 * Resolves a Playground host `unlockedLevel` (1..19) back to the matching
 * Story chapter & checkpoint without manufacturing completed chapters or score.
 */
export function getCheckpointFromHostLevel(hostLevel: number): {
  level: number;
  chapterId: StoryChapterId;
  checkpointId: StoryCheckpointId;
  chapterNumber: number;
} {
  const safe = Number.isFinite(hostLevel)
    ? Math.max(1, Math.min(TOTAL_CAMPAIGN_LEVELS, Math.floor(hostLevel)))
    : 1;
  const hit =
    CAMPAIGN_LEVEL_ENTRIES.find((e) => e.level === safe) ??
    CAMPAIGN_LEVEL_ENTRIES[0];
  const ch = getStoryChapterDef(hit.chapterId);
  return {
    level: hit.level,
    chapterId: hit.chapterId,
    checkpointId: hit.checkpointId,
    chapterNumber: ch.number,
  };
}

const VALID_STORY_CHAPTER_MAP = new Map<string, StoryCampaignChapterDef>(
  STORY_CAMPAIGN_CHAPTERS.map((c) => [c.id, c]),
);

export function isValidStoryChapterId(id: unknown): id is StoryChapterId {
  return typeof id === 'string' && VALID_STORY_CHAPTER_MAP.has(id);
}

export function isStoryChapterUnlocked(
  chapter: StoryCampaignChapterDef,
  completedChapters: readonly StoryChapterId[],
  hostAuthorizedLevel = 1,
): boolean {
  if (!chapter.implemented) return false;
  if (chapter.prerequisiteId === null) return true;
  if (
    completedChapters.includes(chapter.prerequisiteId) ||
    completedChapters.includes(chapter.id)
  ) {
    return true;
  }
  if (Number.isFinite(hostAuthorizedLevel) && hostAuthorizedLevel > 1) {
    const hostInfo = getCheckpointFromHostLevel(hostAuthorizedLevel);
    if (chapter.number <= hostInfo.chapterNumber) {
      return true;
    }
  }
  return false;
}

export function getStoryChapterDef(
  id: StoryChapterId,
): StoryCampaignChapterDef {
  return (
    STORY_CAMPAIGN_CHAPTERS.find((c) => c.id === id) ??
    STORY_CAMPAIGN_CHAPTERS[0]
  );
}

export function getStoryChapterScript(
  id: StoryChapterId,
): StoryChapterScript | null {
  return STORY_CHAPTER_SCRIPTS[id] ?? null;
}

export function getStoryCheckpointDef(
  chapterId: StoryChapterId,
  checkpointId: StoryCheckpointId | null,
): StoryCheckpointDef {
  const ch = getStoryChapterDef(chapterId);
  if (!checkpointId) return ch.checkpoints[0];
  return (
    ch.checkpoints.find((cp) => cp.id === checkpointId) ?? ch.checkpoints[0]
  );
}

export function getChapterDisplayStatus(
  chapter: StoryCampaignChapterDef,
  campaign: StoryCampaignState,
  hostAuthorizedLevel = 1,
): StoryChapterDisplayStatus {
  if (!chapter.implemented) return 'UPCOMING';
  const unlocked = isStoryChapterUnlocked(
    chapter,
    campaign.completedChapters,
    hostAuthorizedLevel,
  );
  if (!unlocked) return 'LOCKED';
  if (campaign.completedChapters.includes(chapter.id)) return 'COMPLETED';
  if (
    campaign.activeChapterId === chapter.id &&
    campaign.activeCheckpointId !== null
  ) {
    return 'IN_PROGRESS';
  }
  return 'AVAILABLE';
}

/**
 * Safely migrates and validates saved profiles against current chapter, checkpoint,
 * and prerequisite registries without ever deleting legitimate completed chapters.
 */
export function migrateStoryCampaignState(
  parsed: Partial<PlayerProgression>,
  hostAuthorizedLevel = 1,
): StoryCampaignState {
  const existing = parsed.storyCampaign;
  const rawCompleted = Array.isArray(existing?.completedChapters)
    ? existing.completedChapters
    : [];
  const rawClaimed = Array.isArray(existing?.claimedFirstClearRewards)
    ? existing.claimedFirstClearRewards
    : [];

  const completed = new Set<StoryChapterId>();
  for (const cid of rawCompleted) {
    if (isValidStoryChapterId(cid)) completed.add(cid);
  }
  const claimed = new Set<StoryChapterId>();
  for (const cid of rawClaimed) {
    if (isValidStoryChapterId(cid)) claimed.add(cid);
  }

  if (parsed.storyCleared) {
    completed.add('CH1_WORLD_BROKE');
    claimed.add('CH1_WORLD_BROKE');
  }

  const completedArr = Array.from(completed);
  const rawActiveId = existing?.activeChapterId;
  const candidateDef = isValidStoryChapterId(rawActiveId)
    ? VALID_STORY_CHAPTER_MAP.get(rawActiveId)!
    : null;

  let activeChapterId: StoryChapterId;
  let activeCheckpointId: StoryCheckpointId | null = null;

  if (
    candidateDef &&
    isStoryChapterUnlocked(candidateDef, completedArr, hostAuthorizedLevel)
  ) {
    activeChapterId = candidateDef.id;
    const rawCp = existing?.activeCheckpointId;
    if (
      typeof rawCp === 'string' &&
      candidateDef.checkpoints.some((cp) => cp.id === rawCp)
    ) {
      activeCheckpointId = rawCp as StoryCheckpointId;
    }
  } else {
    // Repair invalid or prerequisite-locked activeChapterId to the most appropriate valid frontier chapter
    const nextUnlocked = STORY_CAMPAIGN_CHAPTERS.find(
      (ch) =>
        ch.implemented &&
        !completed.has(ch.id) &&
        isStoryChapterUnlocked(ch, completedArr, hostAuthorizedLevel),
    );
    if (nextUnlocked) {
      activeChapterId = nextUnlocked.id;
    } else {
      const latestCompleted = [...STORY_CAMPAIGN_CHAPTERS]
        .reverse()
        .find((ch) => ch.implemented && completed.has(ch.id));
      activeChapterId = latestCompleted?.id ?? 'CH1_WORLD_BROKE';
    }
    activeCheckpointId = null;
  }

  // Smoothly advance pre-Phase-2 saves that cleared CH1 without activeCheckpointId
  if (
    activeChapterId === 'CH1_WORLD_BROKE' &&
    completed.has('CH1_WORLD_BROKE') &&
    !completed.has('CH2_ECHOES_YESTERDAY') &&
    !activeCheckpointId
  ) {
    activeChapterId = 'CH2_ECHOES_YESTERDAY';
  }

  return {
    activeChapterId,
    activeCheckpointId,
    completedChapters: completedArr,
    claimedFirstClearRewards: Array.from(claimed),
  };
}

/**
 * Resolves the exact valid chapter & checkpoint to launch when clicking START STORY / CONTINUE STORY.
 * Strictly enforces chapter existence, checkpoint ownership, and prerequisite completion!
 */
export function getContinueStoryTarget(
  campaign: StoryCampaignState,
  hostAuthorizedLevel = 1,
): {
  chapterId: StoryChapterId;
  checkpointId: StoryCheckpointId;
  isResume: boolean;
  isReplay: boolean;
} {
  const activeDef = isValidStoryChapterId(campaign.activeChapterId)
    ? VALID_STORY_CHAPTER_MAP.get(campaign.activeChapterId) ?? null
    : null;
  if (
    activeDef &&
    isStoryChapterUnlocked(
      activeDef,
      campaign.completedChapters,
      hostAuthorizedLevel,
    ) &&
    campaign.activeCheckpointId &&
    activeDef.checkpoints.some((cp) => cp.id === campaign.activeCheckpointId)
  ) {
    return {
      chapterId: activeDef.id,
      checkpointId: campaign.activeCheckpointId,
      isResume: true,
      isReplay:
        campaign.completedChapters.includes(activeDef.id) ||
        campaign.claimedFirstClearRewards.includes(activeDef.id),
    };
  }

  if (
    Number.isFinite(hostAuthorizedLevel) &&
    hostAuthorizedLevel > 1 &&
    campaign.completedChapters.length === 0 &&
    !campaign.activeCheckpointId &&
    campaign.activeChapterId === 'CH1_WORLD_BROKE'
  ) {
    const hostTarget = getCheckpointFromHostLevel(hostAuthorizedLevel);
    return {
      chapterId: hostTarget.chapterId,
      checkpointId: hostTarget.checkpointId,
      isResume: true,
      isReplay: false,
    };
  }

  if (
    activeDef &&
    activeDef.implemented &&
    !campaign.completedChapters.includes(activeDef.id) &&
    isStoryChapterUnlocked(
      activeDef,
      campaign.completedChapters,
      hostAuthorizedLevel,
    )
  ) {
    return {
      chapterId: activeDef.id,
      checkpointId: activeDef.checkpoints[0].id,
      isResume: false,
      isReplay: campaign.claimedFirstClearRewards.includes(activeDef.id),
    };
  }

  const nextPlayable = STORY_CAMPAIGN_CHAPTERS.find(
    (ch) =>
      ch.implemented &&
      !campaign.completedChapters.includes(ch.id) &&
      isStoryChapterUnlocked(
        ch,
        campaign.completedChapters,
        hostAuthorizedLevel,
      ),
  );
  if (nextPlayable) {
    return {
      chapterId: nextPlayable.id,
      checkpointId: nextPlayable.checkpoints[0].id,
      isResume: false,
      isReplay: campaign.claimedFirstClearRewards.includes(nextPlayable.id),
    };
  }

  const latestCompleted =
    [...STORY_CAMPAIGN_CHAPTERS]
      .reverse()
      .find(
        (c) =>
          c.implemented &&
          isStoryChapterUnlocked(
            c,
            campaign.completedChapters,
            hostAuthorizedLevel,
          ) &&
          campaign.completedChapters.includes(c.id),
      ) ?? STORY_CAMPAIGN_CHAPTERS[0];
  return {
    chapterId: latestCompleted.id,
    checkpointId: latestCompleted.checkpoints[0].id,
    isResume: false,
    isReplay:
      campaign.completedChapters.includes(latestCompleted.id) ||
      campaign.claimedFirstClearRewards.includes(latestCompleted.id),
  };
}
