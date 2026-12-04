// tslint:disable
/* eslint-disable */
/** 3D Vector. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** 3D Position as a tuple. */
export type Position3D = [number, number, number];

/** Represents an object in the 3D scene. */
export interface Entity3D {
  id: string | number;
  type?: string;
  position: Vec3 | Position3D;
  rotation?: Vec3 | Position3D;
  scale?: Vec3 | Position3D;
  velocity?: Vec3;
  active?: boolean;
  [key: string]: any;
}

/** Represents a particle in a particle system. */
export interface Particle {
  id: string | number;
  position: Vec3 | Position3D;
  velocity?: Vec3 | Position3D;
  life: number;
  maxLife: number;
  color?: string;
  size?: number;
  [key: string]: any;
}

export type Personality = 'RAGE' | 'SORROW' | 'CONVERGENCE';

export type WeaponId =
  | 'GAUNTLETS'
  | 'KATANA'
  | 'TWIN_BLADES'
  | 'SCYTHE'
  | 'SPIRIT_BOW'
  | 'GRAVITY_HAMMER';

export type AbilityId =
  | 'HEAVY'
  | 'RUPTURE'
  | 'SANCTUARY'
  | 'FRENZY'
  | 'LAMENT'
  | 'CONVERGENCE'
  | 'CORE_DISCHARGE'
  | 'CONVERGENCE_SPECIAL'
  | 'CONVERGENCE_ULTIMATE';

export type MemoryFragmentId =
  | 'UNBROKEN_WILL'
  | 'LAST_PROMISE'
  | 'FADING_LAUGHTER'
  | 'SILENT_TEARS'
  | 'CRIMSON_REGRET'
  | 'SILENT_RESOLVE'
  | 'SHATTERED_HOPE';

export type TechniqueId =
  | 'RESONANT_MEND'
  | 'COUNTER_MASTERY'
  | 'CONVERGENCE_CONDUIT'
  | 'SERAPH_AEGIS'
  | 'TITAN_BREAKER_FLOW';

export interface MemoryFragmentDef {
  id: MemoryFragmentId;
  name: string;
  synergyTag: string;
  effect: string;
  lore: string;
  color: string;
}

export type DifficultyTier = 'NORMAL' | 'HARD' | 'NIGHTMARE';

export type EchoImprintId =
  | 'IMPRINT_SERAPH'
  | 'IMPRINT_HOLLOW'
  | 'IMPRINT_SHARDHOUND'
  | 'IMPRINT_SENTINEL'
  | 'IMPRINT_WRAITH'
  | 'IMPRINT_BLOOM';

export interface EchoImprintDef {
  id: EchoImprintId;
  enemyKind: EnemyKind;
  name: string;
  unlockTarget: number;
  effect: string;
  color: string;
}

export type HqUpgradeId =
  | 'GARDEN'
  | 'LANTERNS'
  | 'WEAPON_RACK'
  | 'STATUE';

export type JournalEntryId =
  | 'THE_FIRST_RAIN'
  | 'THE_LAST_FLOWER'
  | 'LOST_KEEPSAKE'
  | 'WARM_CUP'
  | 'RESTORED_LANTERN'
  | 'RELEASED_FROM_GRIEF'
  | 'MOON_LANTERNS'
  | 'ASHES_PROMISE'
  | 'CRACKED_MIRROR'
  | 'SHARED_BURDEN'
  | 'CONVERGENCE_DAWN';

export interface JournalEntryDef {
  id: JournalEntryId;
  title: string;
  icon: import('./components/ArcadeIcons').ArcadeIconName;
  paletteBg: string;
  paletteAccent: string;
  observation: string;
  sorrowLine: string;
  rageLine: string;
}

export type GameMode =
  | 'FRACTURE_EXPEDITION'
  | 'DAILY_CHALLENGE'
  | 'STORY'
  | 'HQ'
  | 'TRAINING_ARENA'
  | 'ECHO_HUNT'
  | 'TITAN_RAID'
  | 'FRACTURE_CONTROL'
  | 'THE_ABYSS'
  | 'CORE_RUN'
  | 'ECHO_OUTBREAK'
  | 'RIFT_RUSH'
  | 'LAST_HOPE'
  | 'MIRROR_DUEL'
  | 'WARDEN_CLASH';

export type CinematicSceneId =
  | 'SIGNATURE_TRANSITION'
  | 'RAGE_TRIUMPH'
  | 'SORROW_KNEEL'
  | 'INTERNAL_ARGUMENT'
  | 'RAGE_SILENCED'
  | 'RAGE_PROTECTS'
  | 'SORROW_RESOLVE'
  | 'EMOTIONAL_HARMONY'
  | 'MOURNING_KING_DEFEAT'
  | 'SERAPH_INTRO'
  | 'REFLECTION_INTRO'
  | 'ARCHITECT_CONFRONTATION'
  | 'GUARDIAN_ARMOR_BREAK';

export type StoryChapterId =
  | 'CH1_WORLD_BROKE'
  | 'CH2_ECHOES_YESTERDAY'
  | 'CH3_CITY_NEVER_WOKE'
  | 'CH4_MONSTER_MY_FACE'
  | 'CH5_LAST_PROMISE'
  | 'CH6_CONVERGENCE';

export type StoryChapterDisplayStatus =
  | 'LOCKED'
  | 'AVAILABLE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'UPCOMING';

export type StoryCheckpointId =
  | 'CH1_ARRIVAL'
  | 'CH1_AWAKENED'
  | 'CH1_SHRINE'
  | 'CH1_GUARDIAN'
  | 'CH2_ARRIVAL'
  | 'CH2_MEMORIES'
  | 'CH2_SHRINE'
  | 'CH3_ARRIVAL'
  | 'CH3_RESCUE'
  | 'CH3_ARCHITECT_SEAL'
  | 'CH4_ARRIVAL'
  | 'CH4_ANCHORS'
  | 'CH4_REFLECTION'
  | 'CH5_ARRIVAL'
  | 'CH5_REACH_MIRA'
  | 'CH5_GATEWAYS'
  | 'CH6_ARRIVAL'
  | 'CH6_HARMONY'
  | 'CH6_ARCHITECT';

export interface StoryBeaconVisual {
  id: string;
  x: number;
  z: number;
  label: string;
  activated: boolean;
  color: string;
}

export interface StoryCheckpointDef {
  id: StoryCheckpointId;
  order: number;
  label: string;
  stage: MissionStage;
  spawnPos: [number, number, number];
  switchUnlocked: boolean;
  startingPersonality: Personality;
  objectiveSummary: string;
}

export interface StoryCampaignChapterDef {
  id: StoryChapterId;
  number: number;
  shortTitle: string;
  title: string;
  regionId: RegionId;
  regionName: string;
  implemented: boolean;
  prerequisiteId: StoryChapterId | null;
  nextChapterId: StoryChapterId | null;
  centralTheme: string;
  spoilerFreeTeaser: string;
  summary: string;
  featuredCast: string;
  objectives: string[];
  checkpoints: StoryCheckpointDef[];
  firstClearShards: number;
  replayShards: number;
  firstClearRewardLabels: string[];
}

export interface StoryCampaignState {
  activeChapterId: StoryChapterId;
  activeCheckpointId: StoryCheckpointId | null;
  completedChapters: StoryChapterId[];
  claimedFirstClearRewards: StoryChapterId[];
}

export interface StoryChapterDef {
  number: number;
  title: string;
  region: string;
  status: 'PLAYABLE' | 'FOUNDATION';
  summary: string;
  keyMystery: string;
  featuredCast: string;
}

export interface WardenProfileDef {
  id: 'KAEL' | 'REI' | 'NOVA' | 'MIRA' | 'ASH';
  name: string;
  role: string;
  statusTag: string;
  coatColor: string;
  hairColor: string;
  eyeColor: string;
  accentColor: string;
  motivation: string;
  relationshipToKael: string;
  secret: string;
  sampleLine: string;
}

export type QualityTier = 'LOW' | 'MEDIUM' | 'HIGH';
export type QualityPreference = 'AUTO' | QualityTier;
export type TargetFpsPreference = 'AUTO' | 30 | 60;
export type MaxFpsCap = 'UNLIMITED' | 30 | 60;
export type DprModePreference = 'ADAPTIVE' | 0.65 | 0.8 | 1.0;

export type DiagnosticIsolationPreset =
  | 'NORMAL'
  | 'NO_DECOR'
  | 'NO_CONTACT_SHADOWS'
  | 'NO_TRANSPARENT_VFX'
  | 'NO_SUPPORTING_CAST'
  | 'SIMPLIFIED_SCENE'
  | 'MINIMAL_WEBGL';

export interface DiagnosticRenderOverrides {
  preset: DiagnosticIsolationPreset;
  dprMode: DprModePreference;
  fixedCameraLock: boolean;
  hideDecor: boolean;
  hideContactShadows: boolean;
  hideTransparentVfx: boolean;
  hideSupportingCast: boolean;
  simplifiedScene: boolean;
  minimalWebglScene: boolean;
}

export type NavObjectiveType =
  | 'WALK'
  | 'INTERACT'
  | 'COMBAT'
  | 'ABILITY'
  | 'WAIT'
  | 'DEPLOY'
  | 'DOJO'
  | 'COMPLETE';

export type NavRouteStatus =
  | 'DIRECT'
  | 'ROUTED'
  | 'NEAREST_WAYPOINT'
  | 'UNREACHABLE'
  | 'NO_DESTINATION';

export type HqNavTargetId =
  | 'PORTAL'
  | 'WORKSHOP'
  | 'MISSIONS'
  | 'ARCHIVE'
  | 'TRAINING'
  | 'RESTORE'
  | 'TREE_OF_TOMORROW'
  | 'LOTUS_POND'
  | 'OBSERVATION_TERRACE'
  | 'NPC_REI'
  | 'NPC_NOVA'
  | 'NPC_MIRA'
  | 'NPC_ASH';

export interface NavCustomTarget {
  key: string;
  label: string;
  kind: 'LANDMARK' | 'SHRINE' | 'NPC' | 'FACILITY' | 'EXTRACTION';
  pos: readonly [number, number];
  hqTargetId?: HqNavTargetId;
}

export interface NavigationGuidanceSnapshot {
  missionName: string;
  objectiveTitle: string;
  progressLabel: string | null;
  nextAction: string;
  objectiveType: NavObjectiveType;
  controlHint: string;
  destinationLabel: string | null;
  targetPos: readonly [number, number] | null;
  routeEndpointPos: readonly [number, number] | null;
  routePoints: ReadonlyArray<readonly [number, number]>;
  targetKey: string;
  distanceM: number | null;
  reachable: boolean;
  routeStatus: NavRouteStatus;
  routeNote: string;
  canShowTrail: boolean;
  trailActive: boolean;
  isOptionalRoute: boolean;
  optionalTargetLabel: string | null;
  optionalTip: string | null;
  hqTargetId: HqNavTargetId;
}

export type RegionId =
  | 'LANTERN_CROSSING'
  | 'MOON_GARDEN'
  | 'CRIMSON_SHRINE'
  | 'FORGOTTEN_STATION'
  | 'GLASS_SANCTUARY';

export type ArenaThemeId = RegionId;

export interface RegionAtlasDef {
  id: RegionId;
  name: string;
  subtitle: string;
  palette: [string, string, string];
  atmosphere: string;
  inhabitants: string;
  playableNow: boolean;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  groundTint: string;
  lanternColor: string;
}

export type EnemyKind =
  | 'HOLLOW'
  | 'SHARDHOUND'
  | 'WRAITH'
  | 'SENTINEL'
  | 'LAMENT'
  | 'BLOOM'
  | 'MIMIC'
  | 'RAVAGER'
  | 'EMBER_FOX'
  | 'CRYSTAL_SCARAB'
  | 'DREAM_WEAVER'
  | 'THORN_GUARDIAN'
  | 'ASTRAL_SERPENT'
  | 'MOURNING_KING';

export type EliteModifier =
  | 'NONE'
  | 'REGENERATING'
  | 'ARMOURED'
  | 'SWIFT'
  | 'ELECTRIFIED'
  | 'SHIELDED'
  | 'FRACTURE_INFUSED';

export type MissionStage =
  | 'ROOFTOP_OVERLOOK'
  | 'DISTRICT_SKIRMISH'
  | 'SIGNATURE_TRANSITION'
  | 'FRACTURE_APPROACH'
  | 'STABILIZE_FRACTURE'
  | 'BOSS_ENCOUNTER'
  | 'STORY_STEP_1'
  | 'STORY_STEP_2'
  | 'STORY_STEP_3'
  | 'EPILOGUE'
  | 'HQ_HUB'
  | 'EXPEDITION_HUNT'
  | 'EXPEDITION_ANOMALY'
  | 'EXPEDITION_BOSS'
  | 'EXPEDITION_BONUS_RISK'
  | 'HUNT_ACTIVE'
  | 'CONTROL_ACTIVE'
  | 'RAID_ACTIVE'
  | 'ABYSS_ROOM'
  | 'CORE_RUN_ACTIVE'
  | 'OUTBREAK_ACTIVE'
  | 'RIFT_RUSH_ACTIVE'
  | 'LAST_HOPE_ACTIVE'
  | 'MIRROR_DUEL_ACTIVE'
  | 'WARDEN_CLASH_ACTIVE'
  | 'TRAINING_ACTIVE';

export interface AbyssUpgradeDef {
  id: string;
  name: string;
  desc: string;
  shortTag: string;
  icon: import('./components/ArcadeIcons').ArcadeIconName;
  accent: string;
}

export interface WeaponProgress {
  unlocked: boolean;
  level: number;
  masteryXp: number;
  masteryRank: number;
}

export type WardenRankId =
  | 'INITIATE'
  | 'PATHFINDER'
  | 'VANGUARD'
  | 'ASCENDANT'
  | 'ELITE_WARDEN'
  | 'CELESTIAL_WARDEN'
  | 'THE_UNBROKEN';

export type WardenAchievementCategory =
  | 'OBJECTIVE'
  | 'LANDMARK'
  | 'FRAGMENT'
  | 'MINI_BOSS'
  | 'MAJOR_BOSS'
  | 'CHAPTER'
  | 'CAMPAIGN'
  | 'DAILY'
  | 'TITAN_RAID'
  | 'EXPEDITION'
  | 'WEAPON'
  | 'MASTERY'
  | 'PERSONAL_BEST';

export interface WardenAchievementRecord {
  id: string;
  label: string;
  category: WardenAchievementCategory;
  points: number;
  awardedAtIso: string;
}

export interface WardenScoreLedger {
  schemaVersion: number;
  achievements: Record<string, WardenAchievementRecord>;
  expeditionBestScorePb: number;
  expeditionBestPointsAwarded: number;
  titanRaidBestScorePb: number;
  titanRaidBestPointsAwarded: number;
}

export interface WardenRunAwardItem {
  id: string;
  label: string;
  category: WardenAchievementCategory;
  points: number;
}

export interface BountyProgress {
  id: string;
  progress: number;
}

export interface PlayerProgression {
  wardenScoreSchemaVersion?: number;
  wardenScore: number;
  wardenScoreLedger?: WardenScoreLedger;
  /** Tracks local-only manual recovery imports so user-edited data cannot inflate leaderboard submissions. */
  importedRecovery?: {
    importedAtIso: string;
    unverifiedWardenScoreBaseline: number;
  };
  accountLevel: number;
  accountXp: number;
  echoShards: number;
  /** @deprecated Legacy currency retained internally only for one-time migration into Echo Shards. */
  fractureCores?: number;
  /** @deprecated Legacy currency retained internally only for one-time migration into Echo Shards. */
  abyssalEssence?: number;
  /** One-time migration guard preventing duplicate conversion of legacy currencies. */
  currencyMigrationV1?: boolean;
  weapons: Record<WeaponId, WeaponProgress>;
  equippedWeapon: WeaponId;
  equippedFragments: [MemoryFragmentId | null, MemoryFragmentId | null];
  unlockedFragments: MemoryFragmentId[];
  equippedImprints: [EchoImprintId | null, EchoImprintId | null];
  unlockedImprints: EchoImprintId[];
  monsterKills: Partial<Record<EnemyKind, number>>;
  hqUpgrades: HqUpgradeId[];
  unlockedJournalEntries?: JournalEntryId[];
  unlockedTechniques: TechniqueId[];
  activeBounties: BountyProgress[];
  bountiesCompleted: number;
  storyCleared: boolean;
  storyCampaign?: StoryCampaignState;
  mourningKingDefeated: boolean;
  bestScore: number;
  dailyBestScore: number;
  dailyBestTimeSec: number | null;
  dailyLastDate: string;
  missionsCompleted: number;
  missionRanks: Partial<Record<GameMode, 'S' | 'A' | 'B' | 'C'>>;
  outfitAccent: 'CLASSIC' | 'WARDEN_GOLD' | 'ECLIPSE' | 'CRIMSON_SOVEREIGN';
  unlockedOutfits?: Array<'CLASSIC' | 'WARDEN_GOLD' | 'ECLIPSE' | 'CRIMSON_SOVEREIGN'>;
  completedLessons?: number[];
}

export interface TutorialProgressFlags {
  moved: boolean;
  combo3: boolean;
  dodged: boolean;
  switched: boolean;
  heavyCharged: boolean;
  specialUsed: boolean;
  echoOrPerfect: boolean;
  converged: boolean;
}

export interface MinimapEncounterPin {
  x: number;
  z: number;
  tier: 'RARE' | 'ELITE' | 'FOE';
}

export interface CombatNoticeItem {
  id: number;
  dedupeKey: string;
  title: string;
  detail?: string;
  accent: string;
  icon: import('./components/ArcadeIcons').ArcadeIconName;
  expiresAt: number;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  fury: number;
  resolve: number;
  resonance: number;
  personality: Personality;
  emotionalBalance: number; // -100 (Deep Rage) .. 0 (Equilibrium) .. +100 (Deep Sorrow)
  weapon: WeaponId;
  convergenceLeft: number;
  frenzyLeft: number;
  sanctuaryLeft: number;
  soulEchoLeft: number;
  soulEchoMode: 'RAGE' | 'SORROW' | null;
  soulEchoCd: number;
  soulEchoMaxCd: number;
  dashCd: number;
  dashMaxCd: number;
  heavyCd: number;
  heavyMaxCd: number;
  specialCd: number;
  specialMaxCd: number;
  ultCd: number;
  ultMaxCd: number;
  switchCd: number;
  xp: number;
  xpToNext: number;
  charLevel: number;
  upgradePoints: number;
  attackTier: number;
  abilityTier: number;
  vitalityTier: number;
  mode: GameMode;
  missionStage: MissionStage;
  objectiveText: string;
  subObjectiveText: string;
  civiliansRescued: number;
  civiliansTotal: number;
  shelterHp: number;
  shelterMaxHp: number;
  modeTimer: number;
  controlPlayerScore: number;
  controlEnemyScore: number;
  abyssRoom: number;
  abyssTotalRooms: number;
  abyssChoiceOpen: boolean;
  abyssChoices: AbyssUpgradeDef[];
  activeAbyssUpgrades: string[];
  expeditionRiskOffer: boolean;
  expeditionAnomalyLabel: string;
  activeRealm: 'WRATH' | 'MEMORY' | 'HARMONY';
  bossActive: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossArmor: number;
  bossMaxArmor: number;
  bossPhase: number;
  bossVulnerable: boolean;
  carryingCore: boolean;
  mirrorPersonality: Personality;
  outbreakWave: number;
  riftGateIdx: number;
  dialogueSpeaker: 'RAGE' | 'SORROW' | 'CONVERGENCE' | 'CIVILIAN' | 'WARDEN' | 'BOSS' | null;
  dialogueMood: string;
  dialogueText: string;
  cinematicActive: boolean;
  cinematicLetterbox: boolean;
  cinematicTitle: string;
  cinematicProgress: number;
  cinematicBeat: 'NONE' | 'CUT_IN' | 'SPEED_LINES' | 'BREATH_BREAK' | 'HAND_TREMOR' | 'TEARS';
  nearInteractLabel: string | null;
  nearInteractKind: string | null;
  enemiesRemaining: number;
  comboCount: number;
  comboMult: number;
  resonanceChain: number;
  perfectDodges: number;
  counterReadyLeft: number;
  heavyChargeRatio: number;
  heavyMaxReady: boolean;
  activeAbilityId: AbilityId | null;
  activeAbilityPhase: number;
  activeAbilityReleased: boolean;
  combatScore: number;
  damageDealt: number;
  combatHint: string;
  combatCallout: string;
  combatCalloutAccent: string;
  lastDefeatHint: string;
  impactFlashKind: 'NONE' | 'PERFECT' | 'CONVERGENCE' | 'BREAK';
  objectiveAngleDeg: number | null;
  objectiveDistM: number;
  objectiveLabel: string;
  objectiveIcon: 'mission' | 'boss' | 'fragment' | 'hq' | 'soulEcho' | 'dodge';
  objectiveInstruction: string;
  optionalDiscoveryLabel: string;
  optionalDiscoveryDistM: number;
  optionalDiscoveryIcon: 'fragment' | 'boss' | 'flower' | 'lantern' | 'shards';
  playerX: number;
  playerZ: number;
  playerRotY: number;
  objectivePos: [number, number] | null;
  bossPos: [number, number] | null;
  nearbyEncounters?: MinimapEncounterPin[];
  visitedLandmarks: string[];
  discoveredShrines: string[];
  currentLandmarkName: string;
  extractionActive: boolean;
  onboardingStep: number;
  tutorialFlags: TutorialProgressFlags;
  switchUnlocked: boolean;
  hqStationPrompt: string | null;
  hqZoneName: string;
  hqInTrainingZone: boolean;
  navGuidance: NavigationGuidanceSnapshot;
  stuckHintVisible: boolean;
}

export interface GameActionQueue {
  dash: number;
  heavy: number;
  switchSoul: number;
  special: number;
  ultimate: number;
  convergence: number;
  interact: number;
  upgradeAttack: number;
  upgradeAbility: number;
  upgradeVitality: number;
  skipIntro: number;
  pickAbyssIdx: number; // -1 when empty
  acceptExpeditionRisk: number; // 1 = accept harder boss, 2 = extract now
  replayCinematicId: CinematicSceneId | null;
  trainingSpawnWave: number;
  trainingResetResonance: number;
  trainingToggleWeapon: number;
  advanceDialogue: number;
  setGuidanceActive: -1 | 0 | 1; // -1 none, 1 activate, 0 deactivate
  setHqNavTarget: HqNavTargetId | null;
  setCustomNavTarget?: NavCustomTarget | null; // undefined = no op, null = clear optional pin, object = select optional target
  dismissStuckHint: number;
}

export interface TouchState {
  stickX: number;
  stickY: number;
  stickActive: boolean;
  held: Record<string, boolean>;
  taps: Record<string, number>;
  usingTouch: boolean;
}
