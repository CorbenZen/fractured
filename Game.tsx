import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Bloom, EffectComposer} from '@react-three/postprocessing';
import {
  CapsuleCollider,
  Physics,
  type RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import type {MutableRefObject} from 'react';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {
  AiFighterActor,
  type AiTeamFighter,
  MirrorReflectionActor,
} from './components/AiCombatants';
import {revalidateCachedCreatureTextures} from './components/CreatureGeometries';
import {
  EnemyActor,
  type EnemyRenderItem,
  type EnemyRuntimeTransform,
  getCreatureShaderPrewarmMaterials,
  prewarmCreatureAssets,
} from './components/EnemiesAndBoss';
import {
  KaelCharacter,
  type KaelRigRefState,
} from './components/KaelCharacter';
import {
  type CivilianVisualState,
  type DestructibleVisualState,
  type HazardVentVisualState,
  MainMenuStage,
  type MechanismVisualState,
  SilentDistrict,
} from './components/SilentDistrict';
import {
  AbilityVfxLayer,
  type AbilityWorldVfxKind,
  createAbilityWorldVfxPool,
} from './components/AbilityVfxLayer';
import {
  DiagnosticRenderProvider,
  getEnvTextures,
  getSceneLightingPreset,
  revalidateCachedEnvTextures,
  scheduleIdleEnvironmentPrewarm,
  useDiagnosticRender,
} from './components/EnvironmentKit';
import {
  ResonanceTrail,
  type ResonanceTrailRuntime,
} from './components/ResonanceTrail';
import {SoulEchoActor, type SoulEchoRuntime} from './components/SoulEchoActor';
import {WardenHQ} from './components/WardenHQ';
import {getConfig} from './constants';
import {
  ABYSS_UPGRADE_POOL,
  type BountyEventType,
  computeModeAndChapterScaling,
  computeWeaponUpgradeMult,
  createSeededRng,
  DIFFICULTY_TIERS,
  ELITE_MODIFIERS,
  ENEMY_ARCHETYPES,
  getDailyChallengeSeed,
  HQ_EPILOGUE_BANTER,
  HQ_NPC_BANTER,
  INTERNAL_COMBAT_BANTER,
  REGION_ATLAS,
  shuffleWithRng,
  WEAPONS,
} from './data/gameData';
import {
  getCampaignProgressLevel,
  getStoryChapterDef,
  getStoryChapterScript,
  getStoryCheckpointDef,
} from './data/storyCampaign';
import {
  getHqZoneName,
  HQ_DUMMY_POS,
  HQ_NPCS,
  HQ_PEACEFUL_SPOTS,
  HQ_SPAWN_POS,
  HQ_STATIONS,
  isInHqTrainingZone,
  isOnHqWoodenFloor,
} from './data/hqLayout';
import {clearInputJustPressed, type InputSnapshot, useInput} from './input';
import {
  createAiClashRoster,
  createInitialMirrorRuntime,
  createSingleStoryAlly,
  createStoryAllies,
  stepAiTeamFighters,
  stepMirrorReflection,
  stepStoryAllies,
} from './systems/aiModes';
import {
  CINEMATIC_CATALOG,
  evaluateCinematicPose,
  resolveAuthoritativeCinematicState,
  triggerCinematicAudioCue,
} from './systems/cinematics';
import {CombatFeedbackCoordinator} from './systems/combatFeedback';
import {
  type DialogueContextId,
  selectContextualDialogue,
} from './systems/dialogueRegistry';
import {
  type AttackSourceContext,
  computeDamageOutcome,
  computeIncomingPlayerDamage,
  type CreatureRole,
  type EnemyLogic,
  getComboMultiplier,
  hasFragment,
} from './systems/combatSystem';
import {EnvAnimProvider, EnvBatchAnimator} from './systems/envAnimator';
import {
  invalidateEnemySpatialGrid,
  queryEnemiesNear,
  stepEnemyAiList,
  updateEnemySpatialMember,
} from './systems/enemyAi';
import {
  OcclusionManager,
  resolveSafeCinematicCameraPosition,
  restoreAllRegisteredOccluders,
} from './systems/environmentOcclusion';
import {DEFAULT_DIAGNOSTIC_OVERRIDES, perfMonitor} from './systems/perfTelemetry';
import {
  computeBoundedFrameTimeSlice,
  ManualRenderClockAdapter,
  stepHeavyChargeTimer,
  stepMechanismsAndHazardsAuthoritative,
  stepPickupsAuthoritative,
} from './systems/simScheduler';
import {
  activateEncounterBoss,
  addExpectedEncounterSpawns,
  beginTrackedEncounter,
  buildAnomalyEncounter,
  buildBonusRiskEncounter,
  buildGuardianEncounter,
  buildInitialExpeditionPopulation,
  buildStoryAmbientPopulation,
  clampCinematicCameraPosition,
  computeExpeditionBalance,
  computeValidRouteWaypoint,
  countAliveForEncounter,
  createExpeditionDirectorState,
  findValidSpawnPoint,
  getExpeditionOptionalDiscovery,
  getRegionLandmarks,
  type HabitatId,
  isRequiredEncounterCleared,
  isWalkableArenaPoint,
  markEncounterFailedRecoverable,
  registerEncounterEnemyDefeat,
  registerEncounterSpawn,
  resetExpeditionDirector,
  sealEncounter,
  stepExpeditionDirector,
} from './systems/expeditionDirector';
import {
  NavRouteCache,
  projectProgressAlongPolyline,
  resolveMissionNavigation,
} from './systems/questNavigation';
import {getKaelGeometries} from './components/KaelGeometries';
import {
  type FloatingNumKind,
  type FloatingNumPushOpts,
  floatingFeedbackStore,
} from './systems/floatingFeedback';
import {createDefaultFacialState} from './systems/facialExpressions';
import {
  type AbilityTimelineDef,
  type AttackTimelineDef,
  createNeutralPose,
  getAbilityTimeline,
  getAttackTimeline,
} from './systems/kaelAnimation';
import {
  acquireProjectileBatch,
  acquireProjectileSlot,
  createVfxPools,
  distPointToSegmentSq,
  HARD_CAP_PICKUPS,
  HARD_CAP_PROJECTILES,
  initializeInstancedMeshPool,
  MAX_AFTERIMAGES,
  MAX_PARTICLES,
  MAX_SHOCKWAVES,
  OVERFLOW_CAP_PICKUPS,
  OVERFLOW_CAP_PROJECTILES,
  type ParticleStyle,
  type ProjectileItem,
  spawnDirectionalParticlesFromPool,
  spawnPickupFromPool,
  stepAfterimagesMesh,
  stepParticlesAndShockwaves,
  syncPickupsMesh,
  syncProjectilesMesh,
} from './systems/vfxPool';
import {approach, shapeStick} from './TouchControls';
import type {
  AbilityId,
  AbyssUpgradeDef,
  ArenaThemeId,
  CinematicSceneId,
  DiagnosticRenderOverrides,
  DifficultyTier,
  EliteModifier,
  EnemyKind,
  GameActionQueue,
  GameMode,
  HqNavTargetId,
  HudSnapshot,
  JournalEntryId,
  NavCustomTarget,
  MaxFpsCap,
  MemoryFragmentId,
  MissionStage,
  Personality,
  PlayerProgression,
  QualityPreference,
  QualityTier,
  StoryBeaconVisual,
  StoryChapterId,
  StoryCheckpointId,
  TargetFpsPreference,
  TouchState,
  WeaponId,
} from './types';
import {gameAudio, isBodyAlive, toVec3} from './utils';
import type {GameState} from './utils/helper';
import {revalidateCachedToonTextures} from './utils/toonMaterials';

const moveDir = new THREE.Vector3();
const aimVec = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const camLookAt = new THREE.Vector3();
const camSafeDesired = new THREE.Vector3();
const camSafeNext = new THREE.Vector3();
const rayOrigin = new THREE.Vector3();
const rayDir = new THREE.Vector3();
const sunFocus = new THREE.Vector3();
const sunForward = new THREE.Vector3();
const tempCinePose = createNeutralPose();
const tempCineFace = createDefaultFacialState();
const _aliveEnemiesScratch: EnemyLogic[] = [];
const _aliveObjScratch: EnemyLogic[] = [];
const _broadphaseScratch: EnemyLogic[] = [];
const _projBatchScratch: ProjectileItem[] = [];
const _unbrokenNestsScratch: DestructibleVisualState[] = [];
const _floatNdcScratch = new THREE.Vector3();
const _nearbyPinPool: Array<{x: number; z: number; tier: 'RARE' | 'ELITE' | 'FOE'}> =
  Array.from({length: 8}, () => ({x: 0, z: 0, tier: 'FOE'}));

let _kaelShadowGeo: THREE.CircleGeometry | null = null;
let _kaelShadowMat: THREE.MeshBasicMaterial | null = null;
let _kaelCoreGeo: THREE.BufferGeometry | null = null;
function getKaelSharedExtras() {
  if (!_kaelShadowGeo) {
    _kaelShadowGeo = new THREE.CircleGeometry(0.56, 18);
    _kaelShadowMat = new THREE.MeshBasicMaterial({
      color: '#090c14',
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    _kaelCoreGeo = new THREE.OctahedronGeometry(0.34, 0);
  }
  return {
    shadowGeo: _kaelShadowGeo!,
    shadowMat: _kaelShadowMat!,
    coreGeo: _kaelCoreGeo!,
  };
}

const SUN_FOCUS_DISTANCE = 10;
const SUN_OFFSET: readonly [number, number, number] = [12, 20, 12];
const SUN_SHADOW_EXTENT = 22;
const INITIAL_CANVAS_CAMERA = {
  fov: getConfig('fov'),
  near: 0.1,
  far: 180,
  position: [0, getConfig('cameraY'), 19 + getConfig('cameraZ')] as [
    number,
    number,
    number,
  ],
};

let hqIntroPanPlayedThisSession = false;

type PushFloatingNumFn = (
  x: number,
  y: number,
  z: number,
  text: string,
  color: string,
  opts?: FloatingNumPushOpts,
) => void;

/**
 * Centralized single-pass world-to-screen projector driving the DOM sibling
 * FloatingCombatDomLayer directly via `translate3d` — zero `@react-three/drei <Html>` portals!
 */
const FloatingNumbersProjector = React.memo(function FloatingNumbersProjector({
  showWorldHtml,
}: {
  showWorldHtml: boolean;
}): null {
  useEffect(() => {
    return () => {
      floatingFeedbackStore.clearAll();
    };
  }, []);

  useFrame(({camera, size}, delta) => {
    floatingFeedbackStore.projectAndSync(
      camera,
      size.width,
      size.height,
      showWorldHtml,
      Math.min(delta, 0.05),
      _floatNdcScratch,
    );
  });

  return null;
});

function hasHudSnapshotChanged(prev: HudSnapshot, next: HudSnapshot): boolean {
  return (
    prev.hp !== next.hp ||
    prev.maxHp !== next.maxHp ||
    prev.fury !== next.fury ||
    prev.resolve !== next.resolve ||
    prev.resonance !== next.resonance ||
    prev.emotionalBalance !== next.emotionalBalance ||
    prev.personality !== next.personality ||
    prev.weapon !== next.weapon ||
    Math.abs(prev.convergenceLeft - next.convergenceLeft) >= 0.05 ||
    Math.abs(prev.frenzyLeft - next.frenzyLeft) >= 0.05 ||
    Math.abs(prev.sanctuaryLeft - next.sanctuaryLeft) >= 0.05 ||
    Math.abs(prev.soulEchoLeft - next.soulEchoLeft) >= 0.05 ||
    prev.soulEchoMode !== next.soulEchoMode ||
    Math.abs(prev.soulEchoCd - next.soulEchoCd) >= 0.05 ||
    prev.soulEchoMaxCd !== next.soulEchoMaxCd ||
    Math.abs(prev.dashCd - next.dashCd) >= 0.05 ||
    prev.dashMaxCd !== next.dashMaxCd ||
    Math.abs(prev.heavyCd - next.heavyCd) >= 0.05 ||
    prev.heavyMaxCd !== next.heavyMaxCd ||
    Math.abs(prev.specialCd - next.specialCd) >= 0.05 ||
    prev.specialMaxCd !== next.specialMaxCd ||
    Math.abs(prev.ultCd - next.ultCd) >= 0.05 ||
    prev.ultMaxCd !== next.ultMaxCd ||
    Math.abs(prev.switchCd - next.switchCd) >= 0.05 ||
    prev.xp !== next.xp ||
    prev.xpToNext !== next.xpToNext ||
    prev.charLevel !== next.charLevel ||
    prev.upgradePoints !== next.upgradePoints ||
    prev.attackTier !== next.attackTier ||
    prev.abilityTier !== next.abilityTier ||
    prev.vitalityTier !== next.vitalityTier ||
    prev.mode !== next.mode ||
    prev.missionStage !== next.missionStage ||
    prev.objectiveText !== next.objectiveText ||
    prev.subObjectiveText !== next.subObjectiveText ||
    prev.civiliansRescued !== next.civiliansRescued ||
    prev.civiliansTotal !== next.civiliansTotal ||
    prev.shelterHp !== next.shelterHp ||
    prev.shelterMaxHp !== next.shelterMaxHp ||
    prev.modeTimer !== next.modeTimer ||
    prev.controlPlayerScore !== next.controlPlayerScore ||
    prev.controlEnemyScore !== next.controlEnemyScore ||
    prev.abyssRoom !== next.abyssRoom ||
    prev.abyssTotalRooms !== next.abyssTotalRooms ||
    prev.abyssChoiceOpen !== next.abyssChoiceOpen ||
    prev.abyssChoices !== next.abyssChoices ||
    prev.activeAbyssUpgrades !== next.activeAbyssUpgrades ||
    prev.expeditionRiskOffer !== next.expeditionRiskOffer ||
    prev.expeditionAnomalyLabel !== next.expeditionAnomalyLabel ||
    prev.activeRealm !== next.activeRealm ||
    prev.bossActive !== next.bossActive ||
    prev.bossName !== next.bossName ||
    prev.bossHp !== next.bossHp ||
    prev.bossMaxHp !== next.bossMaxHp ||
    prev.bossArmor !== next.bossArmor ||
    prev.bossMaxArmor !== next.bossMaxArmor ||
    prev.bossPhase !== next.bossPhase ||
    prev.bossVulnerable !== next.bossVulnerable ||
    prev.carryingCore !== next.carryingCore ||
    prev.mirrorPersonality !== next.mirrorPersonality ||
    prev.outbreakWave !== next.outbreakWave ||
    prev.riftGateIdx !== next.riftGateIdx ||
    prev.dialogueSpeaker !== next.dialogueSpeaker ||
    prev.dialogueMood !== next.dialogueMood ||
    prev.dialogueText !== next.dialogueText ||
    prev.cinematicActive !== next.cinematicActive ||
    prev.cinematicLetterbox !== next.cinematicLetterbox ||
    prev.cinematicTitle !== next.cinematicTitle ||
    Math.abs(prev.cinematicProgress - next.cinematicProgress) >= 0.015 ||
    prev.cinematicBeat !== next.cinematicBeat ||
    prev.nearInteractKind !== next.nearInteractKind ||
    prev.nearInteractLabel !== next.nearInteractLabel ||
    prev.enemiesRemaining !== next.enemiesRemaining ||
    prev.comboCount !== next.comboCount ||
    prev.comboMult !== next.comboMult ||
    prev.resonanceChain !== next.resonanceChain ||
    prev.perfectDodges !== next.perfectDodges ||
    Math.abs(prev.counterReadyLeft - next.counterReadyLeft) >= 0.05 ||
    Math.abs(prev.heavyChargeRatio - next.heavyChargeRatio) >= 0.02 ||
    prev.heavyMaxReady !== next.heavyMaxReady ||
    prev.activeAbilityId !== next.activeAbilityId ||
    Math.abs(prev.activeAbilityPhase - next.activeAbilityPhase) >= 0.03 ||
    prev.activeAbilityReleased !== next.activeAbilityReleased ||
    prev.combatScore !== next.combatScore ||
    prev.damageDealt !== next.damageDealt ||
    prev.combatHint !== next.combatHint ||
    prev.combatCallout !== next.combatCallout ||
    prev.combatCalloutAccent !== next.combatCalloutAccent ||
    prev.lastDefeatHint !== next.lastDefeatHint ||
    prev.impactFlashKind !== next.impactFlashKind ||
    prev.objectiveAngleDeg !== next.objectiveAngleDeg ||
    prev.objectiveDistM !== next.objectiveDistM ||
    prev.objectiveLabel !== next.objectiveLabel ||
    prev.objectiveIcon !== next.objectiveIcon ||
    prev.objectiveInstruction !== next.objectiveInstruction ||
    prev.optionalDiscoveryLabel !== next.optionalDiscoveryLabel ||
    prev.optionalDiscoveryDistM !== next.optionalDiscoveryDistM ||
    prev.optionalDiscoveryIcon !== next.optionalDiscoveryIcon ||
    prev.playerX !== next.playerX ||
    prev.playerZ !== next.playerZ ||
    prev.playerRotY !== next.playerRotY ||
    prev.objectivePos !== next.objectivePos ||
    prev.bossPos !== next.bossPos ||
    prev.nearbyEncounters !== next.nearbyEncounters ||
    prev.visitedLandmarks !== next.visitedLandmarks ||
    prev.discoveredShrines !== next.discoveredShrines ||
    prev.currentLandmarkName !== next.currentLandmarkName ||
    prev.extractionActive !== next.extractionActive ||
    prev.onboardingStep !== next.onboardingStep ||
    prev.tutorialFlags !== next.tutorialFlags ||
    prev.switchUnlocked !== next.switchUnlocked ||
    prev.hqStationPrompt !== next.hqStationPrompt ||
    prev.hqZoneName !== next.hqZoneName ||
    prev.hqInTrainingZone !== next.hqInTrainingZone ||
    prev.stuckHintVisible !== next.stuckHintVisible ||
    prev.navGuidance.trailActive !== next.navGuidance.trailActive ||
    prev.navGuidance.targetKey !== next.navGuidance.targetKey ||
    prev.navGuidance.objectiveTitle !== next.navGuidance.objectiveTitle ||
    prev.navGuidance.nextAction !== next.navGuidance.nextAction ||
    prev.navGuidance.distanceM !== next.navGuidance.distanceM ||
    prev.navGuidance.routeStatus !== next.navGuidance.routeStatus ||
    prev.navGuidance.hqTargetId !== next.navGuidance.hqTargetId
  );
}

interface SceneProps {
  gameStatus: GameState['status'];
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  mode: GameMode;
  arenaTheme: ArenaThemeId;
  difficulty: DifficultyTier;
  progression: PlayerProgression;
  onUnlockFragment: (frag: MemoryFragmentId) => void;
  onUnlockJournal: (entry: JournalEntryId) => void;
  onMonsterKilled: (kind: EnemyKind) => void;
  onGrantShards: (shards: number) => void;
  onGrantWeaponMastery: (weapon: import('./types').WeaponId, xp: number) => void;
  onBountyEvent: (event: BountyEventType) => void;
  onDailyCompleted: (elapsedSec: number, score: number, dateKey?: string) => void;
  onDiscoverLandmark?: (region: ArenaThemeId, landmarkId: string, label: string) => void;
  onStoryObjectiveCompleted?: (
    chapterId: StoryChapterId,
    stepKey: 'STEP1' | 'STEP2' | 'STEP3',
    label: string,
  ) => void;
  onMiniBossDefeated?: (miniBossId: 'ASTRAL_SERPENT' | 'ADAPTIVE_REFLECTION') => void;
  onMissionVictory?: (
    mode: GameMode,
    combatScore: number,
    meta: {arenaTheme: ArenaThemeId; difficulty: DifficultyTier; isStoryReplay: boolean},
  ) => void;
  storyChapterId: StoryChapterId;
  storyCheckpointId: StoryCheckpointId;
  isStoryReplay: boolean;
  hqEpilogueActive: boolean;
  onStoryCheckpoint: (
    chapterId: StoryChapterId,
    checkpointId: StoryCheckpointId,
    label: string,
  ) => void;
  onBossDefeated: (bossKind?: 'SHATTERED_SERAPH' | 'ARCHITECT') => void;
  onStoryCleared: (chapterId: StoryChapterId) => void;
  onOpenHqStation: (station: string) => void;
  onToggleWeapon: () => void;
  onTogglePause: () => void;
  inputRef: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  actionQueueRef: MutableRefObject<GameActionQueue>;
  navCommandRef?: MutableRefObject<((cmd: NavImmediateCommand) => void) | null>;
  hudRef: MutableRefObject<HudSnapshot>;
  onHudSync: (snap: HudSnapshot) => void;
  onCombatNotice?: (notice: {
    dedupeKey: string;
    title: string;
    detail?: string;
    accent: string;
    icon: import('./components/ArcadeIcons').ArcadeIconName;
  }) => void;
  onDuckMusic: (duck: boolean) => void;
  isPaused: boolean;
  assistOn: boolean;
  cameraShakeOn: boolean;
  reducedFlashing: boolean;
  reducedMotion: boolean;
  stuckHintsEnabled: boolean;
  activeLessonId: number | null;
  preparingScene: boolean;
  sensitivity: number;
  quality: QualityTier;
  menuSoulPreview: Personality;
  menuQuoteMood?: string;
  hqZoomRef: MutableRefObject<number>;
  exitChat: (payload: Record<string, unknown>) => Promise<void>;
  gameStateRef: MutableRefObject<GameState>;
}

const INITIAL_CIVILIANS: CivilianVisualState[] = [
  {
    id: 'civ-1',
    name: 'Elena',
    position: [6.4, 0, 12.6],
    rescued: false,
    progress: 0,
    coatColor: '#0ea5e9',
    hairColor: '#451a03',
  },
  {
    id: 'civ-2',
    name: 'Tomas',
    position: [-11, 0, -1],
    rescued: false,
    progress: 0,
    coatColor: '#f59e0b',
    hairColor: '#1e293b',
  },
  {
    id: 'civ-3',
    name: 'Lina',
    position: [11, 0, -9],
    rescued: false,
    progress: 0,
    coatColor: '#10b981',
    hairColor: '#7c2d12',
  },
];

function createDestructiblesForMode(mode: GameMode): DestructibleVisualState[] {
  if (mode === 'HQ' || mode === 'TRAINING_ARENA') return [];
  const list: DestructibleVisualState[] = [
    {id: 'cr-1', kind: 'CRATE', position: [3.8, 0, 11], broken: false},
    {id: 'cr-2', kind: 'CRATE', position: [-3.8, 0, 9.2], broken: false},
    {id: 'cr-3', kind: 'CRYSTAL', position: [9.5, 0, 9.2], broken: false},
    {id: 'cr-4', kind: 'CRYSTAL', position: [-9.5, 0, 1.5], broken: false},
    {id: 'cr-5', kind: 'CRATE', position: [9.5, 0, -3.5], broken: false},
    {id: 'cr-6', kind: 'CRYSTAL', position: [-7, 0, -11.5], broken: false},
    {id: 'cr-7', kind: 'CRYSTAL', position: [7, 0, -11.5], broken: false},
    {id: 'bar-alley', kind: 'BARRIER', position: [14.5, 0, 4], broken: false},
  ];
  if (mode === 'ECHO_HUNT') {
    list.push(
      {id: 'nest-1', kind: 'NEST', position: [-13, 0, -9], broken: false},
      {id: 'nest-2', kind: 'NEST', position: [13, 0, 9], broken: false},
      {id: 'nest-3', kind: 'NEST', position: [0, 0, -15], broken: false},
    );
  }
  return list;
}

const INITIAL_MECHANISMS: MechanismVisualState[] = [
  {
    id: 'mech-1',
    name: 'West Shrine Relay',
    position: [-13, 0, 2],
    activated: false,
    cooldownLeft: 0,
  },
  {
    id: 'mech-2',
    name: 'East Shrine Relay',
    position: [13, 0, -11],
    activated: false,
    cooldownLeft: 0,
  },
];

const INITIAL_VENTS: HazardVentVisualState[] = [
  {id: 'vent-1', position: [-8.5, 0, -9.5], radius: 2.3, charge: 0.2},
  {id: 'vent-2', position: [8.5, 0, -9.5], radius: 2.3, charge: 0.65},
];

export type NavImmediateCommand =
  | {type: 'SET_ACTIVE'; active: boolean}
  | {type: 'SET_HQ_TARGET'; targetId: HqNavTargetId}
  | {type: 'SET_CUSTOM_TARGET'; target: NavCustomTarget | null}
  | {type: 'DISMISS_STUCK'};

const Scene = React.memo(function Scene({
  gameStatus,
  setGameState,
  mode,
  arenaTheme,
  difficulty,
  progression,
  onUnlockFragment,
  onUnlockJournal,
  onMonsterKilled,
  onGrantShards,
  onGrantWeaponMastery,
  onBountyEvent,
  onDailyCompleted,
  onDiscoverLandmark,
  onStoryObjectiveCompleted,
  onMiniBossDefeated,
  onMissionVictory,
  storyChapterId,
  storyCheckpointId,
  isStoryReplay,
  hqEpilogueActive,
  onStoryCheckpoint,
  onBossDefeated,
  onStoryCleared,
  onOpenHqStation,
  onToggleWeapon,
  onTogglePause,
  inputRef,
  touchRef,
  actionQueueRef,
  navCommandRef,
  hudRef,
  onHudSync,
  onCombatNotice,
  onDuckMusic,
  isPaused,
  assistOn,
  cameraShakeOn,
  reducedFlashing,
  reducedMotion,
  stuckHintsEnabled,
  activeLessonId,
  preparingScene,
  sensitivity,
  quality,
  menuSoulPreview,
  menuQuoteMood = '',
  hqZoomRef,
  gameStateRef,
}: SceneProps) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const diag = useDiagnosticRender();
  const storyChapterDef = useMemo(
    () => getStoryChapterDef(storyChapterId),
    [storyChapterId],
  );
  const storyCheckpointDef = useMemo(
    () => getStoryCheckpointDef(storyChapterId, storyCheckpointId),
    [storyChapterId, storyCheckpointId],
  );
  const storyScript = useMemo(
    () => (mode === 'STORY' ? getStoryChapterScript(storyChapterId) : null),
    [mode, storyChapterId],
  );
  const spawnPos: [number, number, number] = useMemo(() => {
    if (mode === 'HQ')
      return [HQ_SPAWN_POS[0], HQ_SPAWN_POS[1], HQ_SPAWN_POS[2]];
    if (mode === 'TRAINING_ARENA') return [0, 0, -3];
    if (mode === 'STORY') return storyCheckpointDef.spawnPos;
    if (
      mode === 'TITAN_RAID' ||
      mode === 'MIRROR_DUEL' ||
      mode === 'ECHO_OUTBREAK'
    )
      return [0, 0, 1];
    if (mode === 'THE_ABYSS') return [0, 0, -2];
    return [0, 0, 14];
  }, [mode, storyCheckpointDef]);

  const playerBodyRef = useRef<RapierRigidBody>(null);
  const kaelGroupRef = useRef<THREE.Group>(null);
  const playerPosRef = useRef<THREE.Vector3>(
    new THREE.Vector3(spawnPos[0], 0, spawnPos[2]),
  );
  const cineFocusPosRef = useRef<THREE.Vector3>(
    new THREE.Vector3(spawnPos[0], 1.1, spawnPos[2]),
  );

  const shadowCircleRef = useRef<THREE.Mesh>(null);

  const kaelRigStateRef = useRef<KaelRigRefState>({
    moving: false,
    sprinting: false,
    speedRatio: 0,
    accelDot: 0,
    turnRate: 0,
    velY: 0,
    airborne: false,
    landTimer: 0,
    brakeTimer: 0,
    inCombat: false,
    attackTimer: 0,
    attackTotal: 0.27,
    attackPhase: 0,
    attackWindupRatio: 0.27,
    attackActiveEndRatio: 0.56,
    attackTrailTilt: -0.34,
    attackTrailReach: 1.35,
    attackCombo: 0,
    isDashStrike: false,
    activeAbilityId: null,
    abilityPhase: 0,
    abilityWindupRatio: 0.28,
    abilityActiveEndRatio: 0.58,
    abilityTrailTilt: 0,
    abilityTrailReach: 1.85,
    abilityPersonality: undefined,
    abilityVfxStyle: 'PISTON_WAVE',
    abilityReleased: false,
    heavyCharging: false,
    heavyChargeRatio: 0,
    heavyMaxFlashTimer: 0,
    sanctuaryLeft: 0,
    frenzyLeft: 0,
    counterReady: false,
    quality,
    hitStopActive: false,
    heavyTimer: 0,
    dashTimer: 0,
    slamTimer: 0,
    ultBurstTimer: 0,
    transformTimer: 0,
    hitReactTimer: 0,
    staggerTimer: 0,
    lowHp: false,
    interacting: false,
    lookOffsetX: 0,
    personality: 'RAGE',
    weapon: progression.equippedWeapon,
    weaponMasteryRank:
      progression.weapons[progression.equippedWeapon]?.masteryRank ?? 1,
    outfitAccent: progression.outfitAccent,
    frenzyActive: false,
    sanctuaryActive: false,
    convergenceActive: false,
    activeCinematicId: null,
    cinematicTime: 0,
    cinematicWeaponVisible: false,
    victoryPose: false,
    defeatPose: false,
    menuPreview: gameStatus === 'START',
    menuElapsed: 0,
    inHq: mode === 'HQ',
    peacefulSpotActive: false,
    idleSec: 0,
    prayerElapsed: 0,
    dialogueSpeaker: null,
    dialogueMood: '',
    paused: false,
  });

  const soulEchoRef = useRef<SoulEchoRuntime>({
    active: false,
    mode: 'RAGE',
    weapon: progression.equippedWeapon,
    x: 0,
    z: 0,
    rotY: 0,
    life: 0,
    maxLife: 1.8,
    strikeTimer: 0,
    strikePulse: 0,
  });

  const particleMeshRef = useRef<THREE.InstancedMesh>(null);
  const projectileMeshRef = useRef<THREE.InstancedMesh>(null);
  const projectileOverflowMeshRef = useRef<THREE.InstancedMesh>(null);
  const shockwaveMeshRef = useRef<THREE.InstancedMesh>(null);
  const pickupMeshRef = useRef<THREE.InstancedMesh>(null);
  const pickupOverflowMeshRef = useRef<THREE.InstancedMesh>(null);
  const afterimageMeshRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    initializeInstancedMeshPool(particleMeshRef.current, MAX_PARTICLES);
    initializeInstancedMeshPool(projectileMeshRef.current, HARD_CAP_PROJECTILES);
    initializeInstancedMeshPool(
      projectileOverflowMeshRef.current,
      OVERFLOW_CAP_PROJECTILES,
    );
    initializeInstancedMeshPool(shockwaveMeshRef.current, MAX_SHOCKWAVES);
    initializeInstancedMeshPool(pickupMeshRef.current, HARD_CAP_PICKUPS);
    initializeInstancedMeshPool(
      pickupOverflowMeshRef.current,
      OVERFLOW_CAP_PICKUPS,
    );
    initializeInstancedMeshPool(afterimageMeshRef.current, MAX_AFTERIMAGES);
  }, []);

  const poolsInitRef = useRef<ReturnType<typeof createVfxPools> | null>(null);
  if (!poolsInitRef.current) {
    poolsInitRef.current = createVfxPools();
  }
  const poolsRef = useRef(poolsInitRef.current);
  const abilityVfxInitRef = useRef<ReturnType<
    typeof createAbilityWorldVfxPool
  > | null>(null);
  if (!abilityVfxInitRef.current) {
    abilityVfxInitRef.current = createAbilityWorldVfxPool();
  }
  const abilityWorldVfxRef = useRef(abilityVfxInitRef.current);
  const feedbackCoordinatorInitRef = useRef<CombatFeedbackCoordinator | null>(
    null,
  );
  if (!feedbackCoordinatorInitRef.current) {
    feedbackCoordinatorInitRef.current = new CombatFeedbackCoordinator();
  }
  const feedbackCoordinatorRef = useRef(feedbackCoordinatorInitRef.current);

  const enemiesLogicRef = useRef<EnemyLogic[]>([]);
  const enemyRuntimeMapRef = useRef<Map<string, EnemyRuntimeTransform>>(
    new Map(),
  );
  const [enemyRenderList, setEnemyRenderList] = useState<EnemyRenderItem[]>([]);

  const [civilians, setCivilians] = useState<CivilianVisualState[]>(() =>
    mode === 'LAST_HOPE'
      ? INITIAL_CIVILIANS.map((c) => ({...c}))
      : mode === 'STORY' && storyChapterId === 'CH1_WORLD_BROKE'
        ? [
            {
              ...INITIAL_CIVILIANS[0],
              position: [4.5, 0, 10.5],
              rescued: storyCheckpointDef.order >= 1,
            },
          ]
        : mode === 'STORY' && storyChapterId === 'CH3_CITY_NEVER_WOKE'
          ? [
              {
                ...INITIAL_CIVILIANS[0],
                id: 'ch3-civ-1',
                name: 'Sora',
                position: [-12.0, 0, 1.5],
                rescued: storyCheckpointDef.order >= 2,
              },
              {
                ...INITIAL_CIVILIANS[1],
                id: 'ch3-civ-2',
                name: 'Kenji',
                position: [12.0, 0, 1.5],
                rescued: storyCheckpointDef.order >= 2,
              },
              {
                ...INITIAL_CIVILIANS[2],
                id: 'ch3-civ-3',
                name: 'Hana',
                position: [-11.5, 0, -10.5],
                rescued: storyCheckpointDef.order >= 2,
              },
            ]
          : [],
  );
  const civiliansRef = useRef<CivilianVisualState[]>(civilians);
  const [storyBeacons, setStoryBeacons] = useState<StoryBeaconVisual[]>([]);
  const storyBeaconsRef = useRef<StoryBeaconVisual[]>([]);
  const [destructibles, setDestructibles] = useState<DestructibleVisualState[]>(
    () => createDestructiblesForMode(mode),
  );
  const destructiblesRef = useRef<DestructibleVisualState[]>(destructibles);
  const [mechanisms, setMechanisms] = useState<MechanismVisualState[]>(() =>
    INITIAL_MECHANISMS.map((m) => ({...m})),
  );
  const mechanismsRef = useRef<MechanismVisualState[]>(mechanisms);
  const hazardVentsRef = useRef<HazardVentVisualState[]>(
    INITIAL_VENTS.map((v) => ({...v})),
  );
  const ventSyncTimerRef = useRef(0);

  const [fragmentAvailable, setFragmentAvailable] = useState(mode === 'STORY');
  const fragmentPos: [number, number, number] = [7.5, 0, 13.5];
  const [hiddenArtifactAvailable, setHiddenArtifactAvailable] = useState(
    mode !== 'HQ' && mode !== 'TRAINING_ARENA',
  );
  const hiddenArtifactPos: [number, number, number] = [16.5, 0, -2];
  const [wrathBarrierBroken, setWrathBarrierBroken] = useState(false);
  const wrathBarrierBrokenRef = useRef(false);
  const [memoryNoteCollected, setMemoryNoteCollected] = useState(false);
  const memoryNoteCollectedRef = useRef(false);
  const [memoryShrineCooldown, setMemoryShrineCooldown] = useState(0);
  const memoryShrineCdRef = useRef(0);
  const [lastFlowerViewed, setLastFlowerViewed] = useState(false);
  const lastFlowerRef = useRef(false);
  const [keepsakeReturned, setKeepsakeReturned] = useState(false);
  const keepsakeRef = useRef(false);
  const [cafeAvailable, setCafeAvailable] = useState(
    mode !== 'HQ' && mode !== 'TRAINING_ARENA',
  );
  const cafePos: [number, number, number] = [-8.2, 0, 13.8];
  const [controlZonePos, setControlZonePos] = useState<[number, number, number]>(
    mode === 'WARDEN_CLASH' ? [0, 0, -6] : [0, 0, 0],
  );
  const [coreRunPos, setCoreRunPos] = useState<[number, number, number]>([
    0, 0, -16,
  ]);
  const [carryingCoreState, setCarryingCoreState] = useState(false);
  const [riftGateIdxState, setRiftGateIdxState] = useState(0);
  const RIFT_GATES: [number, number, number][] = useMemo(
    () => [
      [6.2, 0, 11.4],
      [-12, 0, -3],
      [0, 0, -15],
    ],
    [],
  );

  const dailySeed = useMemo(() => getDailyChallengeSeed(), []);
  // Deterministic gameplay RNG for Daily Expeditions; separated from decorative randomness
  const gameplayRngRef = useRef<() => number>(
    mode === 'DAILY_CHALLENGE'
      ? createSeededRng(`${dailySeed.dateKey}_${arenaTheme}_v5`)
      : Math.random,
  );
  const diffConf = DIFFICULTY_TIERS[difficulty];
  const encScaling = useMemo(
    () => computeModeAndChapterScaling(mode, storyChapterId, difficulty),
    [mode, storyChapterId, difficulty],
  );
  const expeditionBalance = useMemo(
    () =>
      computeExpeditionBalance(
        difficulty,
        progression.accountLevel,
        progression.missionsCompleted,
      ),
    [difficulty, progression.accountLevel, progression.missionsCompleted],
  );
  const mirrorRef = useRef({
    ...createInitialMirrorRuntime(encScaling.bossHpMult),
    active: mode === 'MIRROR_DUEL',
  });
  const [aiRosterList, setAiRosterList] = useState<AiTeamFighter[]>(() => {
    if (mode === 'STORY' && storyScript) {
      const baseAllies = createStoryAllies(storyScript.allies, spawnPos);
      if (
        storyChapterId === 'CH5_LAST_PROMISE' &&
        storyCheckpointDef.order >= 2
      ) {
        baseAllies.push(createSingleStoryAlly('MIRA', 0, -3.5));
      }
      return baseAllies;
    }
    return createAiClashRoster(mode);
  });
  const aiRosterRef = useRef<AiTeamFighter[]>(aiRosterList);
  const modeInitializedRef = useRef(false);
  const [nearInteractId, setNearInteractId] = useState<string | null>(null);
  const [nearInteractLabel, setNearInteractLabel] = useState<string | null>(
    null,
  );
  const dummyHitFlashRef = useRef(0);
  const [activePersonalityState, setActivePersonalityState] =
    useState<Personality>(
      mode === 'STORY' ? storyCheckpointDef.startingPersonality : 'RAGE',
    );
  const [missionStageState, setMissionStageState] = useState<MissionStage>(
    mode === 'HQ'
      ? 'HQ_HUB'
      : mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE'
        ? 'EXPEDITION_HUNT'
        : mode === 'TRAINING_ARENA'
          ? 'TRAINING_ACTIVE'
          : mode === 'ECHO_HUNT'
            ? 'HUNT_ACTIVE'
            : mode === 'FRACTURE_CONTROL'
              ? 'CONTROL_ACTIVE'
              : mode === 'TITAN_RAID'
                ? 'RAID_ACTIVE'
                : mode === 'THE_ABYSS'
                  ? 'ABYSS_ROOM'
                  : mode === 'CORE_RUN'
                    ? 'CORE_RUN_ACTIVE'
                    : mode === 'ECHO_OUTBREAK'
                      ? 'OUTBREAK_ACTIVE'
                      : mode === 'RIFT_RUSH'
                        ? 'RIFT_RUSH_ACTIVE'
                        : mode === 'MIRROR_DUEL'
                          ? 'MIRROR_DUEL_ACTIVE'
                          : mode === 'WARDEN_CLASH'
                            ? 'WARDEN_CLASH_ACTIVE'
                            : mode === 'LAST_HOPE'
                              ? 'LAST_HOPE_ACTIVE'
                              : storyCheckpointDef.stage,
  );
  const [stabilizeStepState, setStabilizeStepState] = useState(0);
  const [cinematicActiveState, setCinematicActiveState] = useState(false);
  const syncedVisualRef = useRef({
    personality: (mode === 'STORY'
      ? storyCheckpointDef.startingPersonality
      : 'RAGE') as Personality,
    stage: missionStageState,
    stabilizeStep: 0,
    cinematicActive: false,
  });

  const bonusHp = hasFragment(progression.equippedFragments, 'UNBROKEN_WILL')
    ? 20
    : 0;
  const initStage: MissionStage =
    mode === 'HQ'
      ? 'HQ_HUB'
      : mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE'
        ? 'EXPEDITION_HUNT'
        : mode === 'TRAINING_ARENA'
          ? 'TRAINING_ACTIVE'
          : mode === 'ECHO_HUNT'
            ? 'HUNT_ACTIVE'
          : mode === 'FRACTURE_CONTROL'
            ? 'CONTROL_ACTIVE'
            : mode === 'TITAN_RAID'
              ? 'RAID_ACTIVE'
              : mode === 'THE_ABYSS'
                ? 'ABYSS_ROOM'
                : mode === 'CORE_RUN'
                  ? 'CORE_RUN_ACTIVE'
                  : mode === 'ECHO_OUTBREAK'
                    ? 'OUTBREAK_ACTIVE'
                    : mode === 'RIFT_RUSH'
                      ? 'RIFT_RUSH_ACTIVE'
                      : mode === 'MIRROR_DUEL'
                        ? 'MIRROR_DUEL_ACTIVE'
                        : mode === 'WARDEN_CLASH'
                          ? 'WARDEN_CLASH_ACTIVE'
                          : mode === 'LAST_HOPE'
                            ? 'LAST_HOPE_ACTIVE'
                            : storyCheckpointDef.stage;

  const simInitRef = useRef<{
    pos: THREE.Vector3;
    bufferedInput:
      | 'ATTACK'
      | 'HEAVY'
      | 'DASH'
      | 'SWITCH'
      | 'SPECIAL'
      | 'ULTIMATE'
      | 'CONVERGENCE'
      | null;
    bufferedTimer: number;
    bufferedHeavyChargeMult: number;
    afterimageTimer: number;
    sporeSeq: number;
    attackSeq: number;
    abilitySeq: number;
    nextAttackCombo: number;
    comboSeqResetTimer: number;
    heavyMaxNotified: boolean;
    heavyMaxFlashTimer: number;
    pendingConvergenceCommit: boolean;
    activeAbility: {
      execId: number;
      abilityId: AbilityId;
      elapsed: number;
      timeline: AbilityTimelineDef;
      personalitySnapshot: Personality;
      weaponSnapshot: WeaponId;
      chargeMult: number;
      isOvercharged: boolean;
      counterActive: boolean;
      carryingCoreSnapshot: boolean;
      fx: number;
      fz: number;
      weaponLvlBonus: number;
      fragSkillMult: number;
      released: boolean;
      impactFired: boolean;
      canceled: boolean;
    } | null;
    activeAttack: {
      execId: number;
      elapsed: number;
      hitFired: boolean;
      timeline: AttackTimelineDef;
      personalitySnapshot: Personality;
      weaponSnapshot: WeaponId;
      combo: number;
      dmg: number;
      boltDmg: number;
      reach: number;
      fx: number;
      fz: number;
      wRank: number;
      atkBase: number;
      counterActive: boolean;
      armorBreakMult: number;
      projectileSpeed: number;
      projectileRadius: number;
      isDashStrike?: boolean;
      hitEnemyIds: Set<string>;
    } | null;
    velX: number;
    velZ: number;
    rotY: number;
    hp: number;
    maxHp: number;
    fury: number;
    resolve: number;
    resonance: number;
    emotionalBalance: number;
    soulEchoCd: number;
    personality: Personality;
    prevPersonalityBeforeConv: 'RAGE' | 'SORROW';
    convergenceLeft: number;
    frenzyLeft: number;
    sanctuaryLeft: number;
    attackCd: number;
    attackCombo: number;
    heavyCd: number;
    dashCd: number;
    dashActive: number;
    dashDirX: number;
    dashDirZ: number;
    dashStrikeWindowLeft: number;
    dashStrikeUsedInDash: boolean;
    specialCd: number;
    ultCd: number;
    switchCd: number;
    invulnTimer: number;
    hitEmphasisTimer: number;
    lastEmphasisExecId: number;
    lastArmorBreakEmphasisAt: number;
    shake: number;
    footstepTimer: number;
    combatClock: number;
    lastHitDealtAt: number;
    lastDodgeAt: number;
    lastDamagedAt: number;
    lastPromiseEmpower: boolean;
    crimsonRegretCharges: number;
    resonanceChain: number;
    xp: number;
    xpToNext: number;
    charLevel: number;
    upgradePoints: number;
    attackTier: number;
    abilityTier: number;
    vitalityTier: number;
    missionStage: MissionStage;
    switchUnlocked: boolean;
    stageTimer: number;
    modeTimer: number;
    carryingCore: boolean;
    corePos: [number, number, number];
    corePursuerTimer: number;
    outbreakWave: number;
    riftGateIdx: number;
    fractureStabilize: number;
    controlZoneIdx: number;
    controlZoneProg: number;
    controlPlayerScore: number;
    controlEnemyScore: number;
    controlWaveTimer: number;
    abyssRoom: number;
    abyssTotalRooms: number;
    abyssChoiceOpen: boolean;
    abyssChoices: AbyssUpgradeDef[];
    activeAbyssUpgrades: string[];
    expeditionRiskOffer: boolean;
    expeditionAnomalyLabel: string;
    expeditionDirector: ReturnType<typeof createExpeditionDirectorState>;
    imprintSpeedBuffLeft: number;
    ambienceTimer: number;
    runElapsedSec: number;
    shelterHp: number;
    shelterMaxHp: number;
    lastHopeWave: number;
    dialogueSpeaker: HudSnapshot['dialogueSpeaker'];
    dialogueMood: string;
    dialogueText: string;
    dialogueTimer: number;
    dialogueQueue: Array<{
      speaker: HudSnapshot['dialogueSpeaker'];
      mood: string;
      text: string;
      duration: number;
    }>;
    peacefulMomentTimer: number;
    activeCinematicId: CinematicSceneId | null;
    cinematicTime: number;
    cinematicCueStage: number;
    cinematicTitle: string;
    cinematicBeat: HudSnapshot['cinematicBeat'];
    playedCines: Set<CinematicSceneId>;
    cineEchoActive: boolean;
    cineBaseX: number;
    cineBaseZ: number;
    cinePrevStep: number;
    rooftopCompleted: boolean;
    sigAudioCueStage: number;
    epilogueCueStage: number;
    npcTalkIdx: Record<string, number>;
    hqArrivalPanLeft: number;
    hqZoomSmooth: number;
    adaptiveZoomTarget: number;
    adaptiveZoomSmooth: number;
    camLookX: number;
    camLookY: number;
    camLookZ: number;
    camKickX: number;
    camKickZ: number;
    banterTimer: number;
    banterIdx: number;
    comboCount: number;
    comboTimer: number;
    perfectDodges: number;
    counterReadyLeft: number;
    heavyChargeTime: number;
    heavyCharging: boolean;
    combatHint: string;
    combatHintTimer: number;
    combatCallout: string;
    combatCalloutAccent: string;
    combatCalloutTimer: number;
    lastDefeatHint: string;
    lowHpBarked: boolean;
    lastContextualBarkAt: number;
    impactFlashKind: HudSnapshot['impactFlashKind'];
    impactFlashTimer: number;
    combatScore: number;
    damageDealt: number;
    enemySeq: number;
    ambientEmberTimer: number;
    hudSyncTimer: number;
    shardsEarnedRun: number;
    prevSpeed: number;
    wasMoving: boolean;
    wasAirborne: boolean;
    jumpCd: number;
    lastCancelPressed: boolean;
    prevDashKey: boolean;
    prevJumpKey: boolean;
    prevHeavyKey: boolean;
    prevSwitchKey: boolean;
    prevSpecialKey: boolean;
    prevUltKey: boolean;
    prevConvKey: boolean;
    prevInteractKey: boolean;
    prevAttackKey: boolean;
    prevUpg1: boolean;
    prevUpg2: boolean;
    prevUpg3: boolean;
    prevMenuSoul: Personality;
    menuElapsed: number;
    menuCuePlayed: boolean;
    hqIdleSec: number;
    hqPrayerPlayedOnce: boolean;
    hqPrayerCuePlayed: boolean;
    prayerElapsed: number;
    runEnded: boolean;
    moveDistAccum: number;
    onboardingStep: number;
    visitedLandmarks: Set<string>;
    discoveredShrines: Set<string>;
    tutorialFlags: {
      moved: boolean;
      combo3: boolean;
      dodged: boolean;
      switched: boolean;
      heavyCharged: boolean;
      specialUsed: boolean;
      echoOrPerfect: boolean;
      converged: boolean;
    };
  } | null>(null);
  if (!simInitRef.current) {
    simInitRef.current = {
    pos: playerPosRef.current,
    bufferedInput: null as
      | 'ATTACK'
      | 'HEAVY'
      | 'DASH'
      | 'SWITCH'
      | 'SPECIAL'
      | 'ULTIMATE'
      | 'CONVERGENCE'
      | null,
    bufferedTimer: 0,
    bufferedHeavyChargeMult: 1.0,
    afterimageTimer: 0,
    sporeSeq: 1,
    attackSeq: 1,
    abilitySeq: 1,
    nextAttackCombo: 0,
    comboSeqResetTimer: 0,
    heavyMaxNotified: false,
    heavyMaxFlashTimer: 0,
    pendingConvergenceCommit: false,
    activeAbility: null as {
      execId: number;
      abilityId: AbilityId;
      elapsed: number;
      timeline: AbilityTimelineDef;
      personalitySnapshot: Personality;
      weaponSnapshot: WeaponId;
      chargeMult: number;
      isOvercharged: boolean;
      counterActive: boolean;
      carryingCoreSnapshot: boolean;
      fx: number;
      fz: number;
      weaponLvlBonus: number;
      fragSkillMult: number;
      released: boolean;
      impactFired: boolean;
      canceled: boolean;
    } | null,
    activeAttack: null as {
      execId: number;
      elapsed: number;
      hitFired: boolean;
      timeline: AttackTimelineDef;
      personalitySnapshot: Personality;
      weaponSnapshot: WeaponId;
      combo: number;
      dmg: number;
      boltDmg: number;
      reach: number;
      fx: number;
      fz: number;
      wRank: number;
      atkBase: number;
      counterActive: boolean;
      armorBreakMult: number;
      projectileSpeed: number;
      projectileRadius: number;
      isDashStrike?: boolean;
      hitEnemyIds: Set<string>;
    } | null,
    velX: 0,
    velZ: 0,
    rotY: 0,
    hp: getConfig('maxHealth') + bonusHp,
    maxHp: getConfig('maxHealth') + bonusHp,
    fury: 30,
    resolve: 25,
    resonance: 20,
    emotionalBalance: 0, // -100 Rage .. 0 Equilibrium .. +100 Sorrow
    soulEchoCd: 0,
    personality: (mode === 'STORY'
      ? storyCheckpointDef.startingPersonality
      : 'RAGE') as Personality,
    prevPersonalityBeforeConv: 'RAGE' as 'RAGE' | 'SORROW',
    convergenceLeft: 0,
    frenzyLeft: 0,
    sanctuaryLeft: 0,
    attackCd: 0,
    attackCombo: 0,
    heavyCd: 0,
    dashCd: 0,
    dashActive: 0,
    dashDirX: 0,
    dashDirZ: -1,
    dashStrikeWindowLeft: 0,
    dashStrikeUsedInDash: false,
    specialCd: 0,
    ultCd: 0,
    switchCd: 0,
    invulnTimer: 0,
    hitEmphasisTimer: 0,
    lastEmphasisExecId: -1,
    lastArmorBreakEmphasisAt: -10,
    shake: 0,
    footstepTimer: 0,
    combatClock: 0, // Authoritative unpaused simulation clock (never drifts during pause or cinematics!)
    lastHitDealtAt: -10,
    lastDodgeAt: -10,
    lastDamagedAt: -10,
    lastPromiseEmpower: false,
    crimsonRegretCharges: 0,
    resonanceChain: 0,
    xp: 0,
    xpToNext: 100,
    charLevel: 1,
    upgradePoints: 0,
    attackTier: 1,
    abilityTier: 1,
    vitalityTier: 1,
    missionStage: initStage as MissionStage,
    switchUnlocked:
      mode !== 'STORY' ||
      progression.storyCleared ||
      storyCheckpointDef.switchUnlocked,
    stageTimer: 0,
    modeTimer: mode === 'ECHO_HUNT' ? 180 : mode === 'RIFT_RUSH' ? 95 : 25,
    carryingCore: false,
    corePos: [0, 0, -16] as [number, number, number],
    corePursuerTimer: 5,
    outbreakWave: 1,
    riftGateIdx: 0,
    fractureStabilize: 0,
    controlZoneIdx: 0,
    controlZoneProg: 0,
    controlPlayerScore: 0,
    controlEnemyScore: 0,
    controlWaveTimer: 3,
    abyssRoom: 1,
    abyssTotalRooms: 4,
    abyssChoiceOpen: false,
    abyssChoices: [] as AbyssUpgradeDef[],
    activeAbyssUpgrades: [] as string[],
    expeditionRiskOffer: false,
    expeditionAnomalyLabel: '',
    expeditionDirector: createExpeditionDirectorState(expeditionBalance),
    imprintSpeedBuffLeft: 0,
    ambienceTimer: 4.5,
    runElapsedSec: 0,
    shelterHp: 320,
    shelterMaxHp: 320,
    lastHopeWave: 1,
    dialogueSpeaker: null as HudSnapshot['dialogueSpeaker'],
    dialogueMood: '',
    dialogueText: '',
    dialogueTimer: 0,
    dialogueQueue: [] as Array<{
      speaker: HudSnapshot['dialogueSpeaker'];
      mood: string;
      text: string;
      duration: number;
    }>,
    peacefulMomentTimer: 0,
    activeCinematicId: null as CinematicSceneId | null,
    cinematicTime: 0,
    cinematicCueStage: 0,
    cinematicTitle: '',
    cinematicBeat: 'NONE' as HudSnapshot['cinematicBeat'],
    playedCines: new Set<CinematicSceneId>(
      mode === 'STORY' && storyCheckpointDef.order >= 2
        ? ['SIGNATURE_TRANSITION', 'INTERNAL_ARGUMENT']
        : mode === 'STORY' && storyCheckpointDef.order >= 1
          ? ['SIGNATURE_TRANSITION']
          : [],
    ),
    cineEchoActive: false,
    cineBaseX: spawnPos[0],
    cineBaseZ: spawnPos[2],
    cinePrevStep: 0,
    rooftopCompleted: false,
    sigAudioCueStage: 0,
    epilogueCueStage: 0,
    npcTalkIdx: {
      REI: 0,
      NOVA: 0,
      MIRA: 0,
      ASH: 0,
      TREE_OF_TOMORROW: 0,
      LOTUS_POND: 0,
      OBSERVATION_TERRACE: 0,
    } as Record<string, number>,
    hqArrivalPanLeft: mode === 'HQ' && !hqIntroPanPlayedThisSession ? 2.6 : 0,
    hqZoomSmooth: 1.0,
    adaptiveZoomTarget: 1.0,
    adaptiveZoomSmooth: 1.0,
    camLookX: spawnPos[0],
    camLookY: mode === 'HQ' ? 1.15 : 0.95,
    camLookZ: spawnPos[2],
    camKickX: 0,
    camKickZ: 0,
    banterTimer: 14,
    banterIdx: 0,
    comboCount: 0,
    comboTimer: 0,
    perfectDodges: 0,
    counterReadyLeft: 0,
    heavyChargeTime: 0,
    heavyCharging: false,
    combatHint: '',
    combatHintTimer: 0,
    combatCallout: '',
    combatCalloutAccent: '#DDBB79',
    combatCalloutTimer: 0,
    lastDefeatHint: '',
    lowHpBarked: false,
    lastContextualBarkAt: -20,
    impactFlashKind: 'NONE' as HudSnapshot['impactFlashKind'],
    impactFlashTimer: 0,
    combatScore: 0,
    damageDealt: 0,
    enemySeq: 1,
    ambientEmberTimer: 0,
    hudSyncTimer: 0,
    shardsEarnedRun: 0,
    prevSpeed: 0,
    wasMoving: false,
    wasAirborne: false,
    jumpCd: 0,
    lastCancelPressed: false,
    prevDashKey: false,
    prevJumpKey: false,
    prevHeavyKey: false,
    prevSwitchKey: false,
    prevSpecialKey: false,
    prevUltKey: false,
    prevConvKey: false,
    prevInteractKey: false,
    prevAttackKey: false,
    prevUpg1: false,
    prevUpg2: false,
    prevUpg3: false,
    prevMenuSoul: menuSoulPreview,
    menuElapsed: 0,
    menuCuePlayed: false,
    hqIdleSec: 0,
    hqPrayerPlayedOnce: false,
    hqPrayerCuePlayed: false,
    prayerElapsed: 0,
    runEnded: false,
    moveDistAccum: 0,
    onboardingStep:
      (mode === 'STORY' && storyCheckpointDef.order === 0) ||
      mode === 'FRACTURE_EXPEDITION'
        ? 0
        : 2,
    visitedLandmarks: new Set<string>(['ARRIVAL_GATE']),
    discoveredShrines: new Set<string>(),
    tutorialFlags: {
      moved: false,
      combo3: false,
      dodged: false,
      switched: false,
      heavyCharged: false,
      specialUsed: false,
      echoOrPerfect: false,
      converged: false,
    },
  };
  }
  const simRef = useRef(simInitRef.current);

  const visitedLandmarksCacheRef = useRef<string[]>(['ARRIVAL_GATE']);
  const discoveredShrinesCacheRef = useRef<string[]>([]);
  const activeAbyssCacheRef = useRef<string[]>([]);
  const tutorialFlagsCacheRef = useRef({...simRef.current.tutorialFlags});
  const objectivePosCacheRef = useRef<[number, number] | null>(null);
  const bossPosCacheRef = useRef<[number, number] | null>(null);
  const nearbyEncountersCacheRef = useRef<
    Array<{x: number; z: number; tier: 'RARE' | 'ELITE' | 'FOE'}>
  >([]);
  const dialogueCooldownMapRef = useRef<Map<string, number>>(new Map());
  const combatEnteredRef = useRef(false);
  const explorationCooldownRef = useRef({
    flowers: -100,
    rain: -100,
    tree: -100,
    haven: -100,
  });

  // Project Pathfinder: cached obstacle-aware route, pooled 3D Resonance Trail runtime, and stuck-player tracker
  const navRouteCacheRef = useRef<NavRouteCache | null>(null);
  if (!navRouteCacheRef.current) {
    navRouteCacheRef.current = new NavRouteCache();
  }
  const trailRuntimeRef = useRef<ResonanceTrailRuntime>({
    active: false,
    routeVersion: 0,
    activationSeq: 0,
    routePoints: [],
    beaconPos: null,
    rawTargetPos: null,
    destinationLabel: null,
    distanceM: null,
    isCombatTarget: false,
    isOptionalRoute: false,
    mode,
    region: arenaTheme,
    memoryRealmActive: false,
  });
  const defaultGuidanceOn = mode !== 'TRAINING_ARENA';
  const navControlRef = useRef<{
    guidanceActive: boolean;
    hqTargetId: HqNavTargetId;
    customTarget: NavCustomTarget | null;
    preferredTargetKey: string | null;
    activationSeq: number;
    lastProgressClock: number;
    lastTrackedKey: string;
    lastTrackedStage: MissionStage;
    lastTrackedDist: number;
    lastTrackedKills: number;
    lastTrackedHitAt: number;
    stuckHintVisible: boolean;
    stuckCooldownUntil: number;
  }>({
    guidanceActive: defaultGuidanceOn,
    hqTargetId: hqEpilogueActive ? 'TREE_OF_TOMORROW' : 'MISSIONS',
    customTarget: null,
    preferredTargetKey: null,
    activationSeq: defaultGuidanceOn ? 1 : 0,
    lastProgressClock: 0,
    lastTrackedKey: '',
    lastTrackedStage: initStage,
    lastTrackedDist: Infinity,
    lastTrackedKills: 0,
    lastTrackedHitAt: -10,
    stuckHintVisible: false,
    stuckCooldownUntil: 0,
  });

  const startCinematic = useCallback(
    (cineId: CinematicSceneId) => {
      const sim = simRef.current;
      // Clear lingering mid-air projectiles so shots never freeze visibly during cutscenes
      const prPool = poolsRef.current.projectiles;
      for (let i = 0; i < prPool.length; i++) {
        if (prPool[i].active) {
          prPool[i].active = false;
          prPool[i].hitIds.clear();
        }
      }
      if (projectileMeshRef.current) projectileMeshRef.current.count = 0;
      if (projectileOverflowMeshRef.current) projectileOverflowMeshRef.current.count = 0;
      sim.activeCinematicId = cineId;
      sim.cinematicTime = 0;
      sim.cinematicCueStage = 0;
      sim.cineEchoActive = false;
      sim.cineBaseX = sim.pos.x;
      sim.cineBaseZ = sim.pos.z;
      sim.cinePrevStep = 0;
      sim.hudSyncTimer = 0;
    },
    [],
  );

  const triggerImpactEmphasis = useCallback(
    (durationSec: number, execId?: number) => {
      const sim = simRef.current;
      if (execId !== undefined) {
        if (execId === sim.lastEmphasisExecId) return;
        sim.lastEmphasisExecId = execId;
      }
      const maxDur = reducedFlashing ? 0.038 : 0.058;
      const dur = Math.min(maxDur, Math.max(0, durationSec));
      if (dur > sim.hitEmphasisTimer) {
        sim.hitEmphasisTimer = dur;
      }
    },
    [reducedFlashing],
  );

  const triggerDirectionalKick = useCallback(
    (dirX: number, dirZ: number, strength: number) => {
      if (!cameraShakeOn) return;
      const scale = reducedFlashing ? 0.4 : 1.0;
      const len = Math.hypot(dirX, dirZ) || 1;
      const maxKick = 0.42 * scale;
      simRef.current.camKickX = THREE.MathUtils.clamp(
        simRef.current.camKickX + (dirX / len) * strength * scale,
        -maxKick,
        maxKick,
      );
      simRef.current.camKickZ = THREE.MathUtils.clamp(
        simRef.current.camKickZ + (dirZ / len) * strength * scale,
        -maxKick,
        maxKick,
      );
    },
    [cameraShakeOn, reducedFlashing],
  );

  const spawnFloatingNum = useCallback<PushFloatingNumFn>(
    (x, y, z, text, color, opts) => {
      floatingFeedbackStore.push(x, y, z, text, color, opts);
    },
    [],
  );

  const pushCombatCallout = useCallback(
    (
      text: string,
      accent = '#F0C574',
      duration = 1.25,
      opts?: {
        dedupeKey?: string;
        detail?: string;
        icon?: import('./components/ArcadeIcons').ArcadeIconName;
      },
    ) => {
      const sim = simRef.current;
      sim.combatCallout = text;
      sim.combatCalloutAccent = accent;
      sim.combatCalloutTimer = duration;
      onCombatNotice?.({
        dedupeKey: opts?.dedupeKey ?? text,
        title: text,
        detail: opts?.detail,
        accent,
        icon: opts?.icon ?? 'resonance',
      });
    },
    [onCombatNotice],
  );

  const spawnAfterimage = useCallback(
    (
      x: number,
      y: number,
      z: number,
      rotY: number,
      personality: Personality,
      scaleMult = 1.0,
      life = 0.28,
    ) => {
      if (quality === 'LOW') return;
      const pool = poolsRef.current.afterimages;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) {
          pool[i].active = true;
          pool[i].x = x;
          pool[i].y = y;
          pool[i].z = z;
          pool[i].rotY = rotY;
          pool[i].life = life;
          pool[i].maxLife = life;
          pool[i].scaleMult = scaleMult;
          if (personality === 'SORROW') {
            pool[i].r = 0.38;
            pool[i].g = 0.84;
            pool[i].b = 0.96;
          } else if (personality === 'CONVERGENCE') {
            pool[i].r = 0.96;
            pool[i].g = 0.81;
            pool[i].b = 0.45;
          } else {
            pool[i].r = 0.95;
            pool[i].g = 0.36;
            pool[i].b = 0.32;
          }
          break;
        }
      }
    },
    [quality],
  );

  const spawnParticles = useCallback(
    (
      x: number,
      y: number,
      z: number,
      count: number,
      r: number,
      g: number,
      b: number,
      speed = 4.5,
      size = 0.15,
      life = 0.55,
      style?: ParticleStyle,
    ) => {
      const actualCount =
        quality === 'LOW' ? Math.max(1, Math.floor(count * 0.45)) : count;
      // Automatically derive magical language when style is omitted:
      // Cool cyan/ivory -> buoyant Sorrow MOTE; warm amber/crimson -> crisp angular Rage SPARK
      const resolvedStyle: ParticleStyle =
        style ?? (b > r + 0.18 ? 'MOTE' : 'SPARK');
      const pool = poolsRef.current.particles;
      let spawned = 0;
      for (let i = 0; i < pool.length && spawned < actualCount; i++) {
        if (!pool[i].active) {
          const ang = Math.random() * Math.PI * 2;
          const spd =
            resolvedStyle === 'MOTE'
              ? speed * (0.25 + Math.random() * 0.45)
              : speed * (0.45 + Math.random() * 0.85);
          pool[i].active = true;
          pool[i].style = resolvedStyle;
          pool[i].x = x + (Math.random() - 0.5) * 0.4;
          pool[i].y = y + Math.random() * 0.4;
          pool[i].z = z + (Math.random() - 0.5) * 0.4;
          pool[i].vx = Math.cos(ang) * spd;
          pool[i].vy =
            resolvedStyle === 'MOTE'
              ? 0.9 + Math.random() * 1.4
              : 1.5 + Math.random() * speed * 0.72;
          pool[i].vz = Math.sin(ang) * spd;
          pool[i].life =
            life *
            (resolvedStyle === 'MOTE' ? 1.15 : 1.0) *
            (0.72 + Math.random() * 0.46);
          pool[i].maxLife = pool[i].life;
          pool[i].size = size * (0.72 + Math.random() * 0.56);
          pool[i].r = r;
          pool[i].g = g;
          pool[i].b = b;
          spawned++;
        }
      }
    },
    [quality],
  );

  const spawnShockwave = useCallback(
    (
      x: number,
      z: number,
      maxRadius: number,
      r: number,
      g: number,
      b: number,
      duration = 0.45,
    ) => {
      const pool = poolsRef.current.shockwaves;
      for (let i = 0; i < pool.length; i++) {
        if (!pool[i].active) {
          pool[i].active = true;
          pool[i].x = x;
          pool[i].z = z;
          pool[i].life = duration;
          pool[i].maxLife = duration;
          pool[i].maxRadius = maxRadius;
          pool[i].r = r;
          pool[i].g = g;
          pool[i].b = b;
          break;
        }
      }
    },
    [],
  );

  const spawnAbilityWorldVfx = useCallback(
    (
      kind: AbilityWorldVfxKind,
      x: number,
      z: number,
      rotY: number,
      radius: number,
      duration: number,
      colorHex: string,
      secondaryHex: string,
    ) => {
      const pool = abilityWorldVfxRef.current;
      let targetIdx = pool.findIndex((s) => !s.active);
      if (targetIdx === -1) {
        let minLife = Infinity;
        for (let i = 0; i < pool.length; i++) {
          if (pool[i].life < minLife) {
            minLife = pool[i].life;
            targetIdx = i;
          }
        }
      }
      if (targetIdx < 0) targetIdx = 0;
      const slot = pool[targetIdx];
      slot.active = true;
      slot.kind = kind;
      slot.x = x;
      slot.z = z;
      slot.rotY = rotY;
      slot.radius = radius;
      slot.life = duration;
      slot.maxLife = duration;
      slot.colorHex = colorHex;
      slot.secondaryHex = secondaryHex;
    },
    [],
  );

  const spawnProjectile = useCallback(
    (
      fromPlayer: boolean,
      x: number,
      y: number,
      z: number,
      dx: number,
      dz: number,
      speed: number,
      damage: number,
      r: number,
      g: number,
      b: number,
      radius = 0.42,
      piercing = false,
      source?: AttackSourceContext,
      kind: 'BOLT' | 'ARROW' | 'WAVE' = 'BOLT',
    ): boolean => {
      const len = Math.hypot(dx, dz) || 1;
      const pool = poolsRef.current.projectiles;
      const sim = simRef.current;
      const {slot} = acquireProjectileSlot(pool, fromPlayer);
      if (!slot) return false;
      slot.active = true;
      slot.fromPlayer = fromPlayer;
      slot.piercing = piercing;
      slot.kind = kind;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.prevX = x;
      slot.prevZ = z;
      slot.vx = (dx / len) * speed;
      slot.vz = (dz / len) * speed;
      slot.life = kind === 'ARROW' ? 1.85 : 1.65;
      slot.damage = damage;
      slot.radius = radius;
      slot.r = r;
      slot.g = g;
      slot.b = b;
      slot.sourcePersonality = source?.personality ?? sim.personality;
      slot.sourceWeapon = source?.weapon ?? progression.equippedWeapon;
      slot.attackExecId = source?.attackExecId ?? 0;
      slot.isCounter = Boolean(source?.isCounter);
      return true;
    },
    [progression.equippedWeapon],
  );

  const spawnProjectileBatch = useCallback(
    (
      specs: ReadonlyArray<{
        fromPlayer: boolean;
        x: number;
        y: number;
        z: number;
        dx: number;
        dz: number;
        speed: number;
        damage: number;
        r: number;
        g: number;
        b: number;
        radius?: number;
        piercing?: boolean;
        source?: AttackSourceContext;
        kind?: 'BOLT' | 'ARROW' | 'WAVE';
      }>,
    ): boolean => {
      if (specs.length === 0) return true;
      const pool = poolsRef.current.projectiles;
      const sim = simRef.current;
      if (!acquireProjectileBatch(pool, specs.length, _projBatchScratch)) {
        return false;
      }
      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        const slot = _projBatchScratch[i];
        const len = Math.hypot(sp.dx, sp.dz) || 1;
        const kind = sp.kind ?? 'BOLT';
        slot.active = true;
        slot.fromPlayer = sp.fromPlayer;
        slot.piercing = Boolean(sp.piercing);
        slot.kind = kind;
        slot.x = sp.x;
        slot.y = sp.y;
        slot.z = sp.z;
        slot.prevX = sp.x;
        slot.prevZ = sp.z;
        slot.vx = (sp.dx / len) * sp.speed;
        slot.vz = (sp.dz / len) * sp.speed;
        slot.life = kind === 'ARROW' ? 1.85 : 1.65;
        slot.damage = sp.damage;
        slot.radius = sp.radius ?? 0.42;
        slot.r = sp.r;
        slot.g = sp.g;
        slot.b = sp.b;
        slot.sourcePersonality = sp.source?.personality ?? sim.personality;
        slot.sourceWeapon = sp.source?.weapon ?? progression.equippedWeapon;
        slot.attackExecId = sp.source?.attackExecId ?? 0;
        slot.isCounter = Boolean(sp.source?.isCounter);
      }
      _projBatchScratch.length = 0;
      return true;
    },
    [progression.equippedWeapon],
  );

  type SpawnSpecInput = {
    kind: EnemyKind;
    x: number;
    z: number;
    role?: CreatureRole;
    encounterId?: string;
    stageTag?: string;
    retryId?: number;
    prevalidated?: boolean;
    habitatId?: HabitatId;
    targetShelter?: boolean;
    isRare?: boolean;
    isTraining?: boolean;
    eliteModifier?: EliteModifier;
    homeX?: number;
    homeZ?: number;
    roamRadius?: number;
  };
  const pendingMandatorySpawnsRef = useRef<
    Array<{
      retryId: number;
      stageTag: string;
      spec: SpawnSpecInput;
      attempts: number;
    }>
  >([]);
  const spawnedRetryIdsRef = useRef<Set<number>>(new Set());
  const mandatoryRetrySeqRef = useRef(1);
  const mandatoryRetryCooldownRef = useRef(0);
  const bossRecoveryCountRef = useRef(0);
  const execHitEnemiesRef = useRef<Map<number, Set<string>>>(new Map());

  const countPendingForEncounter = useCallback((encId: string | null | undefined) => {
    if (!encId) return 0;
    const q = pendingMandatorySpawnsRef.current;
    let c = 0;
    for (let i = 0; i < q.length; i++) {
      if (q[i].spec.encounterId === encId) c += 1;
    }
    return c;
  }, []);

  const pruneObsoletePendingSpawns = useCallback(
    (activeStage: string, activeEncounterId?: string | null) => {
      const q = pendingMandatorySpawnsRef.current;
      if (q.length === 0) return;
      const dir = simRef.current.expeditionDirector;
      pendingMandatorySpawnsRef.current = q.filter((item) => {
        if (item.stageTag && item.stageTag !== activeStage) return false;
        const eId = item.spec.encounterId;
        if (eId) {
          const rec = dir.encounterLedger.get(eId);
          if (rec?.sealed) return false;
          if (activeEncounterId && eId !== activeEncounterId) return false;
        }
        return true;
      });
    },
    [],
  );

  const dissolveEnemies = useCallback((predicate: (e: EnemyLogic) => boolean) => {
    let anyChanged = false;
    const arr = enemiesLogicRef.current;
    for (let i = 0; i < arr.length; i++) {
      const e = arr[i];
      if (e.alive && predicate(e)) {
        e.alive = false;
        e.defeatTimer = 0.45;
        anyChanged = true;
      }
    }
    if (anyChanged) {
      invalidateEnemySpatialGrid();
    }
  }, []);

  const spawnPickup = useCallback(
    (kind: 'HP' | 'XP' | 'SHARD', x: number, z: number, value: number) => {
      spawnPickupFromPool(
        poolsRef.current.pickups,
        kind,
        x,
        z,
        value,
        gameplayRngRef.current,
      );
    },
    [],
  );

  const spawnEnemiesBatch = useCallback(
    (specs: SpawnSpecInput[]) => {
      const spawnOpT0 =
        typeof performance !== 'undefined' ? performance.now() : 0;
      const sim = simRef.current;
      const newItems: EnemyRenderItem[] = [];
      const assistSlow = assistOn ? 0.88 : 1.0;
      const batchPositions: Array<readonly [number, number]> = [];
      const encounterSpawnIds = new Map<string, string[]>();
      const encounterBossId = new Map<string, string>();

      for (const spec of specs) {
        // Cancel obsolete spawns whose encounter was sealed or stage already changed
        if (spec.stageTag && spec.stageTag !== sim.missionStage) {
          continue;
        }
        if (spec.encounterId) {
          const rec = sim.expeditionDirector.encounterLedger.get(
            spec.encounterId,
          );
          if (rec?.sealed) continue;
        }
        // Prevent duplicate spawns for an already fulfilled retryId
        if (
          spec.retryId !== undefined &&
          spawnedRetryIdsRef.current.has(spec.retryId)
        ) {
          continue;
        }

        let sx = THREE.MathUtils.clamp(spec.x, -21.6, 21.6);
        let sz = THREE.MathUtils.clamp(spec.z, -21.6, 21.6);
        const isMandatory = Boolean(
          spec.encounterId ||
            spec.role === 'OBJECTIVE' ||
            spec.role === 'GUARDIAN' ||
            spec.kind === 'MOURNING_KING',
        );
        if (!spec.isTraining) {
          const prevalidSafe =
            Boolean(spec.prevalidated) &&
            isWalkableArenaPoint(sx, sz, arenaTheme, 0.85);
          if (!prevalidSafe) {
            const minPlayerDist = spec.kind === 'MOURNING_KING' ? 3.8 : 5.2;
            const validated = findValidSpawnPoint(
              sx,
              sz,
              arenaTheme,
              sim.pos.x,
              sim.pos.z,
              enemiesLogicRef.current,
              batchPositions,
              minPlayerDist,
              1.75,
              isMandatory,
            );
            if (!validated) {
              if (isMandatory) {
                const rid = spec.retryId ?? mandatoryRetrySeqRef.current++;
                const alreadyQueued = pendingMandatorySpawnsRef.current.some(
                  (p) => p.retryId === rid,
                );
                if (!alreadyQueued) {
                  pendingMandatorySpawnsRef.current.push({
                    retryId: rid,
                    stageTag: spec.stageTag ?? sim.missionStage,
                    spec: {...spec, retryId: rid, prevalidated: false},
                    attempts: 1,
                  });
                }
              }
              continue;
            }
            sx = validated[0];
            sz = validated[1];
          }
        }
        if (spec.retryId !== undefined) {
          spawnedRetryIdsRef.current.add(spec.retryId);
        }
        batchPositions.push([sx, sz]);

        const rng = gameplayRngRef.current;
        const mod: EliteModifier =
          spec.eliteModifier ??
          (spec.isRare || (spec.kind === 'RAVAGER' && !spec.isTraining)
            ? ELITE_MODIFIERS[
                Math.floor(rng() * ELITE_MODIFIERS.length)
              ].id
            : 'NONE');

        const id = `en-${sim.enemySeq++}`;
        const rareMult = spec.isRare ? 1.65 : 1.0;
        const base = ENEMY_ARCHETYPES[spec.kind];
        const diffHp = spec.isTraining ? 1.0 : encScaling.hpMult;
        const diffArmor = spec.isTraining ? 1.0 : encScaling.armorMult;
        const diffDmg = spec.isTraining ? 0.85 : encScaling.dmgMult;
        const dailySpd =
          mode === 'DAILY_CHALLENGE' ? dailySeed.mod.enemySpeedMult : 1.0;
        const hp =
          spec.kind === 'MOURNING_KING'
            ? Math.round(getConfig('bossMaxHealth') * encScaling.bossHpMult)
            : Math.round(
                base.hp * rareMult * diffHp * (spec.isTraining ? 2.5 : 1.0),
              );
        let armor =
          spec.kind === 'HOLLOW' && spec.isRare
            ? Math.round(55 * diffArmor)
            : Math.round(
                base.armor *
                  (spec.isRare ? 1.35 : 1.0) *
                  (spec.kind === 'MOURNING_KING'
                    ? encScaling.bossArmorMult
                    : diffArmor),
              );
        if (mod === 'ARMOURED' || mod === 'SHIELDED') {
          armor = Math.max(armor + 65, 105);
        }
        const speedMult = mod === 'SWIFT' ? 1.3 : 1.0;

        const resolvedRole: CreatureRole =
          spec.role ??
          (spec.kind === 'MOURNING_KING'
            ? 'GUARDIAN'
            : spec.isRare
              ? 'RARE'
              : spec.kind === 'RAVAGER'
                ? 'ELITE'
                : typeof spec.homeX === 'number'
                  ? 'ROAMING'
                  : 'OBJECTIVE');
        const startsRoaming =
          (resolvedRole === 'ROAMING' || resolvedRole === 'RARE') &&
          typeof spec.homeX === 'number';

        const enemy: EnemyLogic = {
          id,
          kind: spec.kind,
          role: resolvedRole,
          encounterId: spec.encounterId,
          habitatId: spec.habitatId,
          aiState: startsRoaming ? 'ROAMING' : 'ENGAGING',
          stateTimer: 0,
          eliteModifier: mod,
          isRare: spec.isRare || resolvedRole === 'RARE',
          isTraining: spec.isTraining,
          x: sx,
          y: 0,
          z: sz,
          vx: 0,
          vy: 0,
          vz: 0,
          rotY: 0,
          hp,
          maxHp: hp,
          armor,
          maxArmor: armor,
          speed: base.speed * assistSlow * speedMult * dailySpd,
          radius: base.radius,
          damage: Math.round(base.damage * diffDmg),
          xp: base.xp,
          score: spec.isRare ? base.score * 2 : base.score,
          alive: true,
          defeatTimer: 0,
          hitFlash: 0,
          stunTimer: 0,
          recoveryTimer: 0,
          retreatTimer: 0,
          disguised: spec.kind === 'MIMIC',
          supportBuffLeft: 0,
          marked: false,
          attackCd: 0.72 + rng() * 0.52,
          telegraphType: 'none',
          telegraphTimer: 0,
          telegraphDuration: 0.8,
          telegraphRadius: 2.5,
          chargeDirX: 0,
          chargeDirZ: 1,
          chargeLeft: 0,
          moving: false,
          attackAnim: 0,
          targetShelter: Boolean(spec.targetShelter),
          bossPhase: 1,
          bossPatternIdx: 0,
          flankSign: rng() < 0.5 ? 1 : -1,
          spawnTimer: spec.isTraining ? 0 : 0.5,
          homeX: spec.homeX,
          homeZ: spec.homeZ,
          roamRadius: spec.roamRadius,
          roamWaitTimer: rng() * 1.6,
          roaming: startsRoaming,
          alerted: !startsRoaming,
        };
        enemiesLogicRef.current.push(enemy);
        enemyRuntimeMapRef.current.set(id, {
          x: enemy.x,
          y: 0,
          z: enemy.z,
          rotY: 0,
          hp: enemy.hp,
          maxHp: enemy.maxHp,
          armor: enemy.armor,
          maxArmor: enemy.maxArmor,
          hitFlash: 0,
          stunTimer: 0,
          marked: false,
          disguised: enemy.disguised,
          supportBuffed: false,
          recoveryActive: false,
          telegraphType: 'none',
          telegraphProgress: 0,
          telegraphRadius: 2,
          moving: false,
          roaming: typeof spec.homeX === 'number',
          spawnProgress: spec.isTraining ? 1 : 0,
          attackAnim: 0,
          bossPhase: 1,
          defeatProgress: 0,
          alive: true,
        });
        newItems.push({
          id,
          kind: spec.kind,
          maxHp: hp,
          maxArmor: armor,
          eliteModifier: mod,
          isRare: spec.isRare,
        });
        if (spec.encounterId) {
          let idArr = encounterSpawnIds.get(spec.encounterId);
          if (!idArr) {
            idArr = [];
            encounterSpawnIds.set(spec.encounterId, idArr);
          }
          idArr.push(id);
          if (spec.kind === 'MOURNING_KING') {
            encounterBossId.set(spec.encounterId, id);
          }
        }
        spawnParticles(sx, 0.8, sz, 10, 0.85, 0.25, 0.5, 3.5, 0.18, 0.5);
      }
      encounterSpawnIds.forEach((ids, encId) => {
        registerEncounterSpawn(
          sim.expeditionDirector,
          encId,
          ids.length,
          ids,
          encounterBossId.get(encId) ?? null,
        );
      });
      if (newItems.length > 0) {
        invalidateEnemySpatialGrid();
        setEnemyRenderList((prev) => [...prev, ...newItems]);
      }
      if (typeof performance !== 'undefined' && specs.length > 0) {
        perfMonitor.markExpensiveOp(
          'SPAWN_ENEMIES',
          performance.now() - spawnOpT0,
          `${newItems.length}/${specs.length}`,
        );
      }
    },
    [
      arenaTheme,
      assistOn,
      dailySeed.mod.enemySpeedMult,
      encScaling.armorMult,
      encScaling.bossArmorMult,
      encScaling.bossHpMult,
      encScaling.dmgMult,
      encScaling.hpMult,
      mode,
      spawnParticles,
    ],
  );

  const launchTrackedEncounter = useCallback(
    (
      stageTag: string,
      specs: SpawnSpecInput[],
      opts?: {appendToActive?: boolean},
    ): string => {
      const sim = simRef.current;
      const hasBoss = specs.some((s) => s.kind === 'MOURNING_KING');
      if (opts?.appendToActive && sim.expeditionDirector.activeEncounterId) {
        const activeId = sim.expeditionDirector.activeEncounterId;
        addExpectedEncounterSpawns(
          sim.expeditionDirector,
          activeId,
          specs.length,
          hasBoss,
        );
        spawnEnemiesBatch(
          specs.map((s) => ({
            ...s,
            encounterId: activeId,
            stageTag,
          })),
        );
        return activeId;
      }

      const encId = `${mode}:${stageTag}:${sim.expeditionDirector.encounterSeq++}`;
      bossRecoveryCountRef.current = 0;
      beginTrackedEncounter(
        sim.expeditionDirector,
        encId,
        stageTag,
        specs.length,
        hasBoss,
      );
      pruneObsoletePendingSpawns(stageTag, encId);
      spawnEnemiesBatch(
        specs.map((s) => ({
          ...s,
          encounterId: encId,
          stageTag,
        })),
      );
      return encId;
    },
    [mode, pruneObsoletePendingSpawns, spawnEnemiesBatch],
  );

  const setDialogue = useCallback(
    (
      speaker: HudSnapshot['dialogueSpeaker'],
      mood: string,
      text: string,
      duration = 3.2,
    ) => {
      simRef.current.dialogueQueue = [];
      simRef.current.dialogueSpeaker = speaker;
      simRef.current.dialogueMood = mood;
      simRef.current.dialogueText = text;
      simRef.current.dialogueTimer = duration;
    },
    [],
  );

  const enqueueDialogueSequence = useCallback(
    (
      beats: Array<{
        speaker: HudSnapshot['dialogueSpeaker'];
        mood: string;
        text: string;
        duration: number;
      }>,
    ) => {
      if (beats.length === 0) return;
      const [first, ...rest] = beats;
      simRef.current.dialogueSpeaker = first.speaker;
      simRef.current.dialogueMood = first.mood;
      simRef.current.dialogueText = first.text;
      simRef.current.dialogueTimer = first.duration;
      simRef.current.dialogueQueue = rest;
    },
    [],
  );

  const triggerKaelContextualDialogue = useCallback(
    (
      manifestation: Personality,
      context: DialogueContextId,
      duration = 3.2,
    ): boolean => {
      const sim = simRef.current;
      if (sim.activeCinematicId) return false;
      const entry = selectContextualDialogue(
        manifestation,
        context,
        sim.combatClock,
        dialogueCooldownMapRef.current,
      );
      if (!entry) return false;
      setDialogue(entry.manifestation, entry.mood, entry.text, duration);
      return true;
    },
    [setDialogue],
  );

  useEffect(() => {
    if (gameStatus !== 'PLAYING') {
      camera.position.set(
        spawnPos[0] + getConfig('cameraX'),
        getConfig('cameraY'),
        spawnPos[2] + getConfig('cameraZ'),
      );
      camera.lookAt(spawnPos[0], 0.95, spawnPos[2]);
      return;
    }
    if (modeInitializedRef.current) return;
    modeInitializedRef.current = true;
    const initSceneT0 =
      typeof performance !== 'undefined' ? performance.now() : 0;

    camera.position.set(
      spawnPos[0] + getConfig('cameraX'),
      getConfig('cameraY'),
      spawnPos[2] + getConfig('cameraZ'),
    );
    camera.lookAt(spawnPos[0], 0.95, spawnPos[2]);

    if (mode === 'HQ') {
      hqIntroPanPlayedThisSession = true;
      if (hqEpilogueActive) {
        enqueueDialogueSequence([
          {
            speaker: 'CONVERGENCE',
            mood: 'Harmony',
            text: 'The sky above Warden Haven is clear at last. Neither Rage nor Sorrow had to vanish for us to come home.',
            duration: 4.0,
          },
          {
            speaker: 'WARDEN',
            mood: 'Warm',
            text: 'MIRA: "Welcome home, Kael. Walk through the village and speak with Rei, Nova, Ash, and me beneath the Tree of Tomorrow."',
            duration: 4.5,
          },
        ]);
      } else {
        const welcome = selectContextualDialogue(
          simRef.current.personality,
          'RETURN_HAVEN',
          0,
          dialogueCooldownMapRef.current,
        );
        if (welcome) {
          setDialogue(
            welcome.manifestation,
            welcome.mood,
            welcome.text,
            4.2,
          );
        } else {
          setDialogue(
            'WARDEN',
            'Calm',
            'Welcome home to Warden Haven, Kael. Explore the village, visit fellow Wardens, or step toward the Fracture Gate [F].',
            4.5,
          );
        }
      }
    } else if (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') {
      gameplayRngRef.current =
        mode === 'DAILY_CHALLENGE'
          ? createSeededRng(`${dailySeed.dateKey}_${arenaTheme}_v5`)
          : Math.random;
      resetExpeditionDirector(
        simRef.current.expeditionDirector,
        expeditionBalance,
      );
      const initialPop = buildInitialExpeditionPopulation(
        spawnPos[0],
        spawnPos[2],
        gameplayRngRef.current,
        arenaTheme,
        expeditionBalance,
      );
      spawnEnemiesBatch(initialPop);
      if (mode === 'DAILY_CHALLENGE') {
        setDialogue(
          'WARDEN',
          'Focused',
          `Daily Seeded Expedition (${dailySeed.dateKey}): ${dailySeed.mod.title}`,
          4.6,
        );
      } else {
        setDialogue(
          'RAGE',
          'Determined',
          'Expedition underway! Follow the Warden Compass, hunt roaming Echoes, and uncover hidden shrines.',
          4.2,
        );
      }
    } else if (mode === 'TRAINING_ARENA') {
      spawnEnemiesBatch([
        {kind: 'HOLLOW', x: -4.2, z: -11, isTraining: true},
        {kind: 'SHARDHOUND', x: 4.2, z: -11, isTraining: true},
        {kind: 'SENTINEL', x: 0, z: -15, isTraining: true},
      ]);
      setDialogue(
        'WARDEN',
        'Focused',
        'Training Dojo: Strike with Echo Katana, press [Q] to shift sword forms & spawn a Soul Echo, or Perfect Dodge [Space]!',
        5.2,
      );
    } else if (mode === 'ECHO_HUNT') {
      launchTrackedEncounter('HUNT_ACTIVE', [
        {kind: 'HOLLOW', x: -9, z: 6, role: 'OBJECTIVE'},
        {kind: 'SHARDHOUND', x: -11, z: 8, role: 'OBJECTIVE'},
        {kind: 'BLOOM', x: 10, z: 5, role: 'OBJECTIVE'},
        {kind: 'LAMENT', x: 12, z: -8, role: 'OBJECTIVE'},
        {kind: 'MIMIC', x: -6, z: -3, role: 'OBJECTIVE'},
        {kind: 'HOLLOW', x: -4, z: -12, isRare: true, role: 'OBJECTIVE'},
        {kind: 'RAVAGER', x: 0, z: -15, role: 'OBJECTIVE'},
      ]);
      setDialogue(
        'RAGE',
        'Amused',
        'Echo Hunt in Lantern Crossing! Watch for Bloom spores, Mimics, and the Elite Ravager!',
        4.0,
      );
    } else if (mode === 'FRACTURE_CONTROL') {
      spawnEnemiesBatch([
        {kind: 'HOLLOW', x: -5, z: -6},
        {kind: 'SHARDHOUND', x: 5, z: -6},
        {kind: 'WRAITH', x: 0, z: -11},
      ]);
      setDialogue(
        'SORROW',
        'Determined',
        'Hold inside the glowing Fracture ring to stabilize it before the Echoes overwhelm us!',
        3.8,
      );
    } else if (mode === 'TITAN_RAID') {
      launchTrackedEncounter('RAID_ACTIVE', [
        {kind: 'MOURNING_KING', x: 0, z: -11, role: 'GUARDIAN'},
      ]);
      if (!simRef.current.playedCines.has('SERAPH_INTRO')) {
        simRef.current.playedCines.add('SERAPH_INTRO');
        startCinematic('SERAPH_INTRO');
      } else {
        setDialogue(
          'BOSS',
          'Grief',
          '...Another Warden steps into the ash... Show me what remains of your heart.',
          4.2,
        );
      }
    } else if (mode === 'THE_ABYSS') {
      launchTrackedEncounter('ABYSS_ROOM', [
        {kind: 'HOLLOW', x: -4, z: -12, role: 'OBJECTIVE'},
        {kind: 'SHARDHOUND', x: 4, z: -12, role: 'OBJECTIVE'},
        {kind: 'BLOOM', x: 0, z: -15, role: 'OBJECTIVE'},
      ]);
      setDialogue(
        'RAGE',
        'Arrogant',
        'Abyss Room 1/4! Clear the chamber and claim your Resonance boon!',
        3.2,
      );
    } else if (mode === 'LAST_HOPE') {
      launchTrackedEncounter('LAST_HOPE_ACTIVE', [
        {kind: 'HOLLOW', x: 8, z: 10, role: 'OBJECTIVE'},
        {kind: 'SHARDHOUND', x: -9, z: 0, role: 'OBJECTIVE'},
        {kind: 'WRAITH', x: 9, z: -7, role: 'OBJECTIVE'},
      ]);
      setDialogue(
        'SORROW',
        'Sad',
        'Survivors are pinned in Lantern Crossing! Rescue them and protect the Shelter.',
        4.0,
      );
    } else if (mode === 'CORE_RUN') {
      spawnEnemiesBatch([
        {kind: 'SENTINEL', x: -3, z: -12},
        {kind: 'SHARDHOUND', x: 4, z: -12},
        {kind: 'WRAITH', x: 0, z: -8},
      ]);
      setDialogue(
        'RAGE',
        'Focused',
        'Recover the Fracture Core at the north shrine [F] and carry it to South Extraction!',
        4.6,
      );
    } else if (mode === 'ECHO_OUTBREAK') {
      launchTrackedEncounter('OUTBREAK_ACTIVE', [
        {kind: 'HOLLOW', x: -5, z: -12, role: 'OBJECTIVE'},
        {kind: 'SHARDHOUND', x: 5, z: -12, role: 'OBJECTIVE'},
        {kind: 'BLOOM', x: 0, z: -16, role: 'OBJECTIVE'},
      ]);
      setDialogue(
        'RAGE',
        'Amused',
        'Echo Outbreak Wave 1/4! Survive the escalating horde!',
        3.6,
      );
    } else if (mode === 'RIFT_RUSH') {
      launchTrackedEncounter('RIFT_RUSH_ACTIVE', [
        {kind: 'HOLLOW', x: 4.5, z: 10.5, role: 'OBJECTIVE'},
        {kind: 'SHARDHOUND', x: 7.8, z: 12.2, role: 'OBJECTIVE'},
      ]);
      setDialogue(
        'RAGE',
        'Intense',
        'Rift Rush! Clear all 3 Rift Gates before the 95s dimension collapse!',
        4.2,
      );
    } else if (mode === 'MIRROR_DUEL') {
      mirrorRef.current.active = true;
      if (!simRef.current.playedCines.has('REFLECTION_INTRO')) {
        simRef.current.playedCines.add('REFLECTION_INTRO');
        startCinematic('REFLECTION_INTRO');
      }
    } else if (mode === 'WARDEN_CLASH') {
      setDialogue(
        'WARDEN',
        'Tactical',
        'Warden Clash 3v3 (AI)! Fight alongside AI Rei & AI Nova to hold the Shrine Crystal to 100 pts!',
        4.4,
      );
    } else if (mode === 'STORY' && storyChapterId === 'CH1_WORLD_BROKE') {
      if (storyCheckpointId === 'CH1_AWAKENED') {
        simRef.current.switchUnlocked = true;
        simRef.current.personality = 'SORROW';
        launchTrackedEncounter('FRACTURE_APPROACH', [
          {kind: 'SENTINEL', x: 0, z: -8, role: 'OBJECTIVE'},
          {kind: 'LAMENT', x: -4.5, z: -11, role: 'OBJECTIVE'},
          {kind: 'MIMIC', x: 4.5, z: -10, role: 'OBJECTIVE'},
        ]);
        const ch1Ambient = buildStoryAmbientPopulation(
          storyChapterId,
          arenaTheme,
          spawnPos[0],
          spawnPos[2],
          enemiesLogicRef.current,
          difficulty,
          gameplayRngRef.current,
        );
        if (ch1Ambient.length > 0) spawnEnemiesBatch(ch1Ambient);
        setDialogue(
          'SORROW',
          'Determined',
          'Checkpoint restored — Elena is safe. Break the Sentinel Guard beyond Celestial Bridge!',
          4.0,
        );
      } else if (storyCheckpointId === 'CH1_SHRINE') {
        simRef.current.switchUnlocked = true;
        simRef.current.personality = 'SORROW';
        launchTrackedEncounter('STABILIZE_FRACTURE', [
          {kind: 'HOLLOW', x: -6, z: -11, role: 'OBJECTIVE'},
          {kind: 'SHARDHOUND', x: 6, z: -11, role: 'OBJECTIVE'},
          {kind: 'BLOOM', x: 0, z: -15, role: 'OBJECTIVE'},
        ]);
        setDialogue(
          'SORROW',
          'Focused',
          'Checkpoint restored — Stand inside the Fractured Shrine ring to stabilize it!',
          3.8,
        );
      } else if (storyCheckpointId === 'CH1_GUARDIAN') {
        simRef.current.switchUnlocked = true;
        simRef.current.fractureStabilize = 1;
        launchTrackedEncounter('BOSS_ENCOUNTER', [
          {kind: 'MOURNING_KING', x: 0, z: -11, role: 'GUARDIAN'},
        ]);
        if (!simRef.current.playedCines.has('SERAPH_INTRO')) {
          simRef.current.playedCines.add('SERAPH_INTRO');
          startCinematic('SERAPH_INTRO');
        }
      }
    } else if (mode === 'STORY' && storyScript) {
      const sim = simRef.current;
      sim.switchUnlocked = true;
      sim.personality = storyCheckpointDef.startingPersonality;
      if (storyCheckpointDef.startingPersonality === 'CONVERGENCE') {
        sim.resonance = 100;
        sim.convergenceLeft = 18.0;
      }
      if (storyCheckpointDef.stage === 'STORY_STEP_1') {
        launchTrackedEncounter(
          'STORY_STEP_1',
          storyScript.step1Wave.map((w) => ({
            ...w,
            role: 'OBJECTIVE' as CreatureRole,
          })),
        );
        const ambientStory = buildStoryAmbientPopulation(
          storyChapterId,
          arenaTheme,
          spawnPos[0],
          spawnPos[2],
          enemiesLogicRef.current,
          difficulty,
          gameplayRngRef.current,
        );
        if (ambientStory.length > 0) spawnEnemiesBatch(ambientStory);
        setDialogue(
          storyScript.openingLine.speaker,
          storyScript.openingLine.mood,
          storyScript.openingLine.text,
          4.8,
        );
      } else if (storyCheckpointDef.stage === 'STORY_STEP_2') {
        launchTrackedEncounter(
          'STORY_STEP_2',
          storyScript.step2Wave.map((w) => ({
            ...w,
            role: 'OBJECTIVE' as CreatureRole,
          })),
        );
        const ambientStory = buildStoryAmbientPopulation(
          storyChapterId,
          arenaTheme,
          spawnPos[0],
          spawnPos[2],
          enemiesLogicRef.current,
          difficulty,
          gameplayRngRef.current,
        );
        if (ambientStory.length > 0) spawnEnemiesBatch(ambientStory);
        if (storyScript.step2Beacons && storyScript.step2Beacons.length > 0) {
          const visuals: StoryBeaconVisual[] = storyScript.step2Beacons.map(
            (b) => ({
              id: b.id,
              x: b.x,
              z: b.z,
              label: b.label,
              activated: false,
              color: b.color,
            }),
          );
          storyBeaconsRef.current = visuals;
          setStoryBeacons(visuals);
        }
        setDialogue(
          storyScript.step2Line.speaker,
          storyScript.step2Line.mood,
          storyScript.step2Line.text,
          4.6,
        );
      } else if (storyCheckpointDef.stage === 'STORY_STEP_3') {
        if (storyScript.step3Kind === 'MIRROR_REFLECTION') {
          mirrorRef.current = {
            ...createInitialMirrorRuntime(encScaling.bossHpMult),
            active: true,
            x: 0,
            z: -12,
          };
          if (!sim.playedCines.has('REFLECTION_INTRO')) {
            sim.playedCines.add('REFLECTION_INTRO');
            startCinematic('REFLECTION_INTRO');
          }
        } else {
          launchTrackedEncounter(
            'STORY_STEP_3',
            storyScript.step3Wave.map((w) => ({
              ...w,
              role:
                w.kind === 'MOURNING_KING'
                  ? ('GUARDIAN' as CreatureRole)
                  : ('OBJECTIVE' as CreatureRole),
            })),
          );
          if (storyScript.step3Beacons && storyScript.step3Beacons.length > 0) {
            const visuals: StoryBeaconVisual[] = storyScript.step3Beacons.map(
              (b) => ({
                id: b.id,
                x: b.x,
                z: b.z,
                label: b.label,
                activated: false,
                color: b.color,
              }),
            );
            storyBeaconsRef.current = visuals;
            setStoryBeacons(visuals);
          }
          if (
            storyChapterId === 'CH6_CONVERGENCE' &&
            !sim.playedCines.has('ARCHITECT_CONFRONTATION')
          ) {
            sim.playedCines.add('ARCHITECT_CONFRONTATION');
            startCinematic('ARCHITECT_CONFRONTATION');
          } else {
            setDialogue(
              storyScript.step3Line.speaker,
              storyScript.step3Line.mood,
              storyScript.step3Line.text,
              4.6,
            );
          }
        }
      }
    }
    if (typeof performance !== 'undefined') {
      perfMonitor.recordSceneInitMs(
        performance.now() - initSceneT0,
        `SCENE_INIT:${mode}`,
      );
    }
  }, [
    mode,
    hqEpilogueActive,
    storyChapterId,
    storyCheckpointId,
    storyCheckpointDef,
    storyScript,
    arenaTheme,
    difficulty,
    expeditionBalance,
    encScaling.bossHpMult,
    gameStatus,
    camera,
    spawnPos,
    spawnEnemiesBatch,
    launchTrackedEncounter,
    setDialogue,
    enqueueDialogueSequence,
    startCinematic,
  ]);

  // Clean up creatures, runtime maps, and pooled VFX when unmounting or switching modes
  useEffect(() => {
    return () => {
      restoreAllRegisteredOccluders();
      onDuckMusic(false);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = getConfig('fov');
        camera.updateProjectionMatrix();
      }
      resetExpeditionDirector(simRef.current.expeditionDirector);
      feedbackCoordinatorRef.current.reset();
      enemiesLogicRef.current.length = 0;
      enemyRuntimeMapRef.current.clear();
      const pools = poolsRef.current;
      for (const p of pools.particles) p.active = false;
      for (const pr of pools.projectiles) {
        pr.active = false;
        pr.hitIds.clear();
      }
      for (const sw of pools.shockwaves) sw.active = false;
      for (const pk of pools.pickups) {
        pk.active = false;
        pk.xpBonus = 0;
        pk.shardBonus = 0;
        pk.hpBonus = 0;
        pk.scoreBonus = 0;
        pk.resonanceBonus = 0;
      }
      for (const ai of pools.afterimages) ai.active = false;
      for (const v of abilityWorldVfxRef.current) {
        v.active = false;
        v.life = 0;
      }
      soulEchoRef.current.active = false;
      soulEchoRef.current.life = 0;
      navRouteCacheRef.current?.clear();
      trailRuntimeRef.current.active = false;
      trailRuntimeRef.current.routePoints = [];
      trailRuntimeRef.current.beaconPos = null;
      trailRuntimeRef.current.rawTargetPos = null;
      navControlRef.current.guidanceActive = false;
      navControlRef.current.customTarget = null;
      navControlRef.current.preferredTargetKey = null;
      navControlRef.current.stuckHintVisible = false;
      pendingMandatorySpawnsRef.current.length = 0;
      spawnedRetryIdsRef.current.clear();
      execHitEnemiesRef.current.clear();
    };
  }, [mode, camera, onDuckMusic]);

  const grantXp = useCallback(
    (amount: number) => {
      const sim = simRef.current;
      sim.xp += amount;
      while (sim.xp >= sim.xpToNext) {
        sim.xp -= sim.xpToNext;
        sim.charLevel += 1;
        sim.upgradePoints += 1;
        sim.xpToNext = Math.round(sim.xpToNext * 1.32);
        sim.maxHp += 15;
        sim.hp = Math.min(sim.maxHp, sim.hp + 40);
        gameAudio.playLevelUpStinger();
        spawnParticles(sim.pos.x, 1.0, sim.pos.z, 20, 1, 0.85, 0.2, 5, 0.2, 0.65);
        pushCombatCallout(`NEW LEVEL · LV.${sim.charLevel}`, '#F0C574', 1.8, {
          dedupeKey: `LVL_${sim.charLevel}`,
          detail: '+1 Upgrade Point',
          icon: 'shards',
        });
        spawnFloatingNum(
          sim.pos.x,
          2.2,
          sim.pos.z,
          `LEVEL ${sim.charLevel}!`,
          '#fbbf24',
        );
      }
    },
    [pushCombatCallout, spawnFloatingNum, spawnParticles],
  );

  const damageEnemy = useCallback(
    (
      enemy: EnemyLogic,
      rawDamage: number,
      armorMult = 1,
      knockback = 3.5,
      fromBack = false,
      launchVy = 0,
      isCounter = false,
      fromEcho = false,
      source?: AttackSourceContext,
    ) => {
      if (!enemy.alive || enemy.hp <= 0) return;
      const sim = simRef.current;
      const effEcho = source?.fromEcho ?? fromEcho;
      const effPersonality =
        source?.personality ?? (effEcho ? 'RAGE' : sim.personality);
      const effWeapon = source?.weapon ?? progression.equippedWeapon;
      const effCounter = source?.isCounter ?? isCounter;

      if (!effEcho) {
        sim.lastHitDealtAt = sim.combatClock;
        if (sim.onboardingStep < 2) sim.onboardingStep = 2;
      }

      let sameExecFollowup = false;
      const execId = source?.attackExecId ?? 0;
      if (execId > 0) {
        let hitSet = execHitEnemiesRef.current.get(execId);
        if (!hitSet) {
          if (execHitEnemiesRef.current.size > 40) {
            const oldestKey = execHitEnemiesRef.current.keys().next().value;
            if (oldestKey !== undefined) {
              execHitEnemiesRef.current.delete(oldestKey);
            }
          }
          hitSet = new Set<string>();
          execHitEnemiesRef.current.set(execId, hitSet);
        }
        if (hitSet.has(enemy.id)) {
          sameExecFollowup = true;
        } else {
          hitSet.add(enemy.id);
        }
      }

      const frags = progression.equippedFragments;
      let boostedRaw = rawDamage;
      let extraRes = 0;
      if (!effEcho && !sameExecFollowup && sim.lastPromiseEmpower) {
        sim.lastPromiseEmpower = false;
        boostedRaw *= 1.25;
        extraRes += 16;
        spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'LAST PROMISE!', '#38bdf8');
      }
      if (
        !effEcho &&
        !sameExecFollowup &&
        sim.crimsonRegretCharges > 0 &&
        (effPersonality === 'RAGE' || effPersonality === 'CONVERGENCE')
      ) {
        sim.crimsonRegretCharges -= 1;
        boostedRaw *= 1.22;
        spawnShockwave(enemy.x, enemy.z, 3.0, 1, 0.18, 0.28, 0.3);
      }

      const conduitMult = progression.unlockedTechniques.includes(
        'CONVERGENCE_CONDUIT',
      )
        ? 1.2
        : 1.0;
      const resBoost =
        (hasFragment(frags, 'LAST_PROMISE') ||
        sim.activeAbyssUpgrades.includes('TWIN_RESONANCE')
          ? 1.48
          : 1.0) * conduitMult;

      const dx = enemy.x - sim.pos.x;
      const dz = enemy.z - sim.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      const hitDirX = dx / dist;
      const hitDirZ = dz / dist;
      enemy.hitDirX = hitDirX;
      enemy.hitDirZ = hitDirZ;

      const outcome = computeDamageOutcome({
        rawDamage: boostedRaw,
        armorMult,
        fromBack,
        isCounter: effCounter,
        comboCount: sim.comboCount,
        enemy,
        equippedFragments: frags,
        personality: effPersonality,
        resonanceBoost: resBoost,
        emotionalBalance: sim.emotionalBalance,
        mourningFlameActive:
          sim.activeAbyssUpgrades.includes('MOURNING_FLAME'),
        sameExecFollowup,
      });

      const feedbackDeps = feedbackDepsRef.current!;

      if (outcome.shieldBlocked) {
        feedbackCoordinatorRef.current.dispatch(
          {
            kind: 'BLOCKED',
            weapon: effWeapon,
            personality: effPersonality,
            targetX: enemy.x,
            targetY: 1.35 + enemy.y,
            targetZ: enemy.z,
            dirX: hitDirX,
            dirZ: hitDirZ,
            execId: source?.attackExecId,
          },
          feedbackDeps,
        );
        spawnFloatingNum(
          enemy.x,
          2.3 + enemy.y,
          enemy.z,
          'BLOCKED · FLANK / HEAVY',
          '#CBD5E1',
          {kind: 'BLOCKED'},
        );
      }
      if (outcome.weakPointHit) {
        spawnFloatingNum(enemy.x, 2.5 + enemy.y, enemy.z, 'WEAK POINT', '#9BD8DD', {kind: 'CRIT'});
      }
      if (outcome.exposedBonusHit && enemy.kind === 'MOURNING_KING') {
        spawnFloatingNum(enemy.x, 3.8, enemy.z, 'EXPOSED CORE', '#F3CE80', {kind: 'CRIT'});
      }
      if (outcome.airJuggleHit) {
        enemy.vy = Math.max(enemy.vy, 3.6);
        spawnFloatingNum(enemy.x, 2.8 + enemy.y, enemy.z, 'AIR JUGGLE', '#9BD8DD', {kind: 'INFO'});
      }
      // Keep authoritative spatial hash synchronized on knockback or death
      const eIdxInList = enemiesLogicRef.current.indexOf(enemy);
      if (outcome.armorBrokenNow) {
        enemy.stunTimer = Math.max(enemy.stunTimer, 2.1);
        enemy.armorBreakAnim = 0.34;
        if (mode !== 'TRAINING_ARENA' && !enemy.isTraining) {
          onBountyEvent('ARMOR_BREAK');
        }
        pushCombatCallout('ARMOUR BREAK', '#F0C574', 1.4, {
          dedupeKey: 'ARMOR_BREAK',
          detail: 'Target Stunned',
          icon: 'heavy',
        });
        spawnShockwave(enemy.x, enemy.z, enemy.radius + 3.2, 0.96, 0.81, 0.5, 0.46);
        spawnAbilityWorldVfx(
          'HEAVY_RING',
          enemy.x,
          enemy.z,
          0,
          enemy.radius + 2.4,
          0.44,
          '#F3CE80',
          '#FFD29D',
        );
        spawnFloatingNum(
          enemy.x,
          2.85,
          enemy.z,
          'ARMOUR BREAK!',
          '#F3CE80',
          {kind: 'ARMOR'},
        );
        feedbackCoordinatorRef.current.dispatch(
          {
            kind: 'ARMOR_BREAK',
            weapon: effWeapon,
            personality: effPersonality,
            targetX: enemy.x,
            targetY: 1.4 + enemy.y,
            targetZ: enemy.z,
            dirX: hitDirX,
            dirZ: hitDirZ,
            execId: source?.attackExecId,
          },
          feedbackDeps,
        );

        const wRank =
          progression.weapons[effWeapon]?.masteryRank ?? 1;
        if (
          (effWeapon === 'GAUNTLETS' && wRank >= 2) ||
          hasFragment(frags, 'SHATTERED_HOPE') ||
          sim.activeAbyssUpgrades.includes('CHAIN_FRACTURE')
        ) {
          spawnShockwave(enemy.x, enemy.z, 5.8, 1, 0.82, 0.35, 0.45);
          extraRes += 16;
        }
        if (progression.unlockedTechniques.includes('SERAPH_AEGIS')) {
          sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 3.2);
          extraRes += 12;
          spawnFloatingNum(sim.pos.x, 2.5, sim.pos.z, 'SERAPHIC AEGIS!', '#F3CE80');
        }
        if (progression.equippedImprints?.includes('IMPRINT_SENTINEL')) {
          sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 2.5);
          spawnFloatingNum(sim.pos.x, 2.3, sim.pos.z, 'SENTINEL AEGIS!', '#fbbf24');
        }
        if (
          enemy.kind === 'MOURNING_KING' &&
          (mode === 'STORY' || mode === 'TITAN_RAID') &&
          !sim.playedCines.has('GUARDIAN_ARMOR_BREAK') &&
          !sim.activeCinematicId
        ) {
          sim.playedCines.add('GUARDIAN_ARMOR_BREAK');
          startCinematic('GUARDIAN_ARMOR_BREAK');
        }
      }

      if (
        enemy.marked &&
        !sameExecFollowup &&
        enemy.kind !== 'MOURNING_KING' &&
        enemy.hp - outcome.hpDamage <= enemy.maxHp * 0.25
      ) {
        enemy.marked = false;
        outcome.hpDamage += Math.min(44, Math.max(18, Math.round(enemy.maxHp * 0.16)));
        extraRes += 14;
        sim.hp = Math.min(sim.maxHp, sim.hp + 15);
        if (mode !== 'TRAINING_ARENA' && !enemy.isTraining) {
          onBountyEvent('EXECUTION');
        }
        spawnShockwave(enemy.x, enemy.z, 4.2, 1, 0.22, 0.32, 0.36);
        spawnFloatingNum(enemy.x, 3.0 + enemy.y, enemy.z, 'EXECUTION SEVER!', '#facc15');
      }

      if (launchVy > 0 && enemy.kind !== 'MOURNING_KING') {
        enemy.vy = Math.max(enemy.vy, launchVy);
        enemy.y = Math.max(enemy.y, 0.15);
      }

      enemy.hp = Math.max(0, enemy.hp - outcome.hpDamage);
      enemy.hitFlash = 0.14;
      sim.damageDealt += outcome.hpDamage;
      sim.comboCount += 1;
      sim.comboTimer = 3.2;
      sim.resonance = Math.min(
        100,
        sim.resonance + outcome.resonanceGain + extraRes,
      );
      if (effPersonality === 'RAGE') {
        sim.fury = Math.min(100, sim.fury + 7);
        sim.emotionalBalance = Math.max(-100, sim.emotionalBalance - 6);
      } else if (effPersonality === 'SORROW') {
        sim.resolve = Math.min(100, sim.resolve + 5);
        sim.emotionalBalance = Math.min(100, sim.emotionalBalance + 6);
      } else {
        sim.emotionalBalance *= 0.88;
      }

      const kb = enemy.kind === 'MOURNING_KING' ? knockback * 0.12 : knockback;
      enemy.vx += hitDirX * kb;
      enemy.vz += hitDirZ * kb;
      if (eIdxInList !== -1) {
        updateEnemySpatialMember(enemiesLogicRef.current, eIdxInList);
      } else {
        invalidateEnemySpatialGrid();
      }

      const isCritHit =
        effCounter || outcome.weakPointHit || outcome.exposedBonusHit || outcome.hpDamage >= 55;
      const numKind: FloatingNumKind = outcome.shieldBlocked
        ? 'BLOCKED'
        : effCounter
          ? 'COUNTER'
          : isCritHit
            ? 'CRIT'
            : 'NORMAL';
      spawnFloatingNum(
        enemy.x,
        (enemy.kind === 'MOURNING_KING' ? 3.5 : 1.9) + enemy.y,
        enemy.z,
        `${outcome.hpDamage}${effCounter ? ' COUNTER!' : isCritHit ? '!' : ''}`,
        outcome.shieldBlocked
          ? '#94A3B8'
          : effCounter
            ? '#F3CE80'
            : effEcho
              ? '#F27B52'
              : effPersonality === 'SORROW'
                ? '#9BD8DD'
                : effPersonality === 'CONVERGENCE'
                  ? '#F3CE80'
                  : '#FFD29D',
        {
          kind: numKind,
          targetKey: enemy.id,
          numericValue: outcome.hpDamage,
        },
      );
      if (!outcome.shieldBlocked && !outcome.armorBrokenNow) {
        const fbKind = effCounter
          ? 'PERFECT_COUNTER'
          : source?.isHeavy
            ? 'HEAVY'
            : source?.isFinisher
              ? 'COMBO_FINISHER'
              : source?.isDashStrike
                ? 'DASH_STRIKE'
                : isCritHit
                  ? 'CRITICAL'
                  : 'ORDINARY';
        feedbackCoordinatorRef.current.dispatch(
          {
            kind: fbKind,
            weapon: effWeapon,
            personality: effPersonality,
            targetX: enemy.x,
            targetY: 1.0 + enemy.y,
            targetZ: enemy.z,
            dirX: hitDirX,
            dirZ: hitDirZ,
            execId: source?.attackExecId,
          },
          feedbackDeps,
        );
      }

      if (enemy.hp <= 0) {
        enemy.alive = false;
        enemy.defeatTimer = 0.55;
        registerEncounterEnemyDefeat(
          sim.expeditionDirector,
          enemy.encounterId,
          enemy.id,
          enemy.kind === 'MOURNING_KING',
        );
        if (eIdxInList !== -1) {
          updateEnemySpatialMember(enemiesLogicRef.current, eIdxInList);
        } else {
          invalidateEnemySpatialGrid();
        }
        gameAudio.playChiptuneExplosion();
        spawnParticles(enemy.x, 1.0, enemy.z, 24, 0.95, 0.35, 0.25, 6, 0.22, 0.65);
        const isTrainingSession =
          mode === 'TRAINING_ARENA' || Boolean(enemy.isTraining);
        spawnPickup('XP', enemy.x, enemy.z, enemy.xp);
        if (!isTrainingSession) {
          const dropVal =
            enemy.isRare || enemy.kind === 'ASTRAL_SERPENT'
              ? 35
              : enemy.kind === 'THORN_GUARDIAN' ||
                  enemy.kind === 'RAVAGER' ||
                  enemy.kind === 'SENTINEL'
                ? 18
                : enemy.kind === 'CRYSTAL_SCARAB' ||
                    enemy.kind === 'DREAM_WEAVER'
                  ? 14
                  : 10;
          spawnPickup('SHARD', enemy.x - 0.5, enemy.z + 0.3, dropVal);
        }
        if (
          gameplayRngRef.current() < 0.45 ||
          enemy.kind === 'SENTINEL' ||
          enemy.kind === 'RAVAGER' ||
          enemy.kind === 'THORN_GUARDIAN' ||
          enemy.kind === 'ASTRAL_SERPENT'
        ) {
          spawnPickup('HP', enemy.x + 0.5, enemy.z - 0.3, 30);
        }
        if (!isTrainingSession) {
          onMonsterKilled(enemy.kind);
          if (
            (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') &&
            sim.missionStage === 'EXPEDITION_HUNT'
          ) {
            sim.expeditionDirector.huntKills += 1;
          }
          const masteryGain =
            enemy.kind === 'MOURNING_KING'
              ? 85
              : enemy.kind === 'ASTRAL_SERPENT'
                ? 45
                : enemy.kind === 'RAVAGER' ||
                    enemy.kind === 'SENTINEL' ||
                    enemy.kind === 'THORN_GUARDIAN'
                  ? 35
                  : enemy.kind === 'CRYSTAL_SCARAB' ||
                      enemy.kind === 'DREAM_WEAVER'
                    ? 24
                    : 18;
          onGrantWeaponMastery(progression.equippedWeapon, masteryGain);
          if (enemy.kind === 'ASTRAL_SERPENT') {
            onGrantShards(65);
          } else if (
            enemy.kind === 'SENTINEL' ||
            enemy.kind === 'RAVAGER' ||
            enemy.kind === 'THORN_GUARDIAN'
          ) {
            onGrantShards(45);
          } else if (enemy.kind === 'MOURNING_KING') {
            onGrantShards(160);
          }
        }
        sim.resolve = Math.min(100, sim.resolve + 10);
        sim.resonance = Math.min(100, sim.resonance + 8 * resBoost);
        grantXp(enemy.xp);
        if (!isTrainingSession) {
          sim.combatScore += enemy.score;
          if (enemy.kind === 'ASTRAL_SERPENT') {
            onMiniBossDefeated?.('ASTRAL_SERPENT');
          }
        }

        if (
          (enemy.kind === 'RAVAGER' || enemy.kind === 'SENTINEL') &&
          sim.personality === 'RAGE' &&
          !sim.playedCines.has('RAGE_TRIUMPH') &&
          !sim.activeCinematicId &&
          mode !== 'STORY'
        ) {
          sim.playedCines.add('RAGE_TRIUMPH');
          startCinematic('RAGE_TRIUMPH');
        }
      }
    },
    [
      cameraShakeOn,
      grantXp,
      mode,
      onBountyEvent,
      onMiniBossDefeated,
      onMonsterKilled,
      onGrantShards,
      onGrantWeaponMastery,
      progression.equippedFragments,
      progression.equippedImprints,
      progression.equippedWeapon,
      progression.unlockedTechniques,
      progression.weapons,
      pushCombatCallout,
      quality,
      reducedFlashing,
      spawnAbilityWorldVfx,
      spawnFloatingNum,
      spawnParticles,
      spawnPickup,
      spawnShockwave,
      startCinematic,
      triggerDirectionalKick,
      triggerImpactEmphasis,
    ],
  );

  const feedbackDepsRef = useRef<{
    particles: typeof poolsRef.current.particles;
    quality: QualityTier;
    reducedFlashing: boolean;
    cameraShakeOn: boolean;
    spawnShockwave: typeof spawnShockwave;
    triggerImpactEmphasis: typeof triggerImpactEmphasis;
    triggerDirectionalKick: typeof triggerDirectionalKick;
    addCameraShake: (amt: number) => void;
    setImpactFlash: (
      kind: 'NONE' | 'PERFECT' | 'CONVERGENCE' | 'BREAK',
      dur: number,
    ) => void;
  } | null>(null);
  if (!feedbackDepsRef.current) {
    feedbackDepsRef.current = {
      particles: poolsRef.current.particles,
      quality,
      reducedFlashing,
      cameraShakeOn,
      spawnShockwave,
      triggerImpactEmphasis,
      triggerDirectionalKick,
      addCameraShake: (amt: number) => {
        if (feedbackDepsRef.current?.cameraShakeOn) {
          simRef.current.shake = Math.max(simRef.current.shake, amt);
        }
      },
      setImpactFlash: (
        kind: 'NONE' | 'PERFECT' | 'CONVERGENCE' | 'BREAK',
        dur: number,
      ) => {
        simRef.current.impactFlashKind = kind;
        simRef.current.impactFlashTimer = Math.max(
          simRef.current.impactFlashTimer,
          dur,
        );
      },
    };
  }
  feedbackDepsRef.current.particles = poolsRef.current.particles;
  feedbackDepsRef.current.quality = quality;
  feedbackDepsRef.current.reducedFlashing = reducedFlashing;
  feedbackDepsRef.current.cameraShakeOn = cameraShakeOn;
  feedbackDepsRef.current.spawnShockwave = spawnShockwave;
  feedbackDepsRef.current.triggerImpactEmphasis = triggerImpactEmphasis;
  feedbackDepsRef.current.triggerDirectionalKick = triggerDirectionalKick;

  const triggerWrathBarrierBreak = useCallback(() => {
    if (mode === 'TRAINING_ARENA' || wrathBarrierBrokenRef.current) return;
    const sim = simRef.current;
    wrathBarrierBrokenRef.current = true;
    setWrathBarrierBroken(true);
    onGrantShards(40);
    sim.resonance = Math.min(100, sim.resonance + 35);
    gameAudio.playArmorBreak();
    spawnShockwave(-14.5, 1.5, 5.2, 1, 0.25, 0.3, 0.45);
    spawnFloatingNum(
      -14.5,
      2.2,
      1.5,
      'WRATH SEAL · +40 ECHO SHARDS',
      '#DDBB79',
    );
  }, [mode, onGrantShards, spawnFloatingNum, spawnShockwave]);

  const triggerDestructibleBreak = useCallback(
    (dObj: DestructibleVisualState, ctx: AttackSourceContext) => {
      if (mode === 'TRAINING_ARENA' || dObj.broken) return;
      const sim = simRef.current;
      dObj.broken = true;
      gameAudio.playChiptuneExplosion();
      spawnParticles(
        dObj.position[0],
        0.7,
        dObj.position[2],
        14,
        0.9,
        0.5,
        0.9,
        4.5,
        0.18,
        0.5,
      );
      spawnPickup('HP', dObj.position[0], dObj.position[2], 32);
      spawnPickup('SHARD', dObj.position[0] + 0.4, dObj.position[2], 12);
      if (dObj.kind === 'CRYSTAL') {
        const chainRad = sim.activeAbyssUpgrades.includes('CHAIN_FRACTURE')
          ? 7.2
          : 5.0;
        spawnShockwave(
          dObj.position[0],
          dObj.position[2],
          chainRad,
          0.75,
          0.35,
          1,
          0.45,
        );
        for (const e of enemiesLogicRef.current) {
          if (
            e.alive &&
            Math.hypot(e.x - dObj.position[0], e.z - dObj.position[2]) <
              chainRad
          ) {
            damageEnemy(
              e,
              chainRad > 5 ? 64 : 42,
              1.5,
              5,
              false,
              0,
              false,
              false,
              ctx,
            );
          }
        }
      } else if (dObj.kind === 'BARRIER') {
        spawnFloatingNum(
          dObj.position[0],
          2.1,
          dObj.position[2],
          'ALLEY SHORTCUT OPENED!',
          '#fbbf24',
        );
      } else if (dObj.kind === 'NEST') {
        sim.combatScore += 200;
        spawnFloatingNum(
          dObj.position[0],
          2.1,
          dObj.position[2],
          'NEST DESTROYED!',
          '#c084fc',
        );
      }
      setDestructibles(destructiblesRef.current.map((d) => ({...d})));
    },
    [
      damageEnemy,
      mode,
      spawnFloatingNum,
      spawnParticles,
      spawnPickup,
      spawnShockwave,
    ],
  );

  const damageSpecialTargets = useCallback(
    (
      cx: number,
      cz: number,
      radius: number,
      rawDmg: number,
      isBlue = false,
      stunDur = 0,
    ) => {
      const sim = simRef.current;
      if (
        (mode === 'MIRROR_DUEL' ||
          (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
        mirrorRef.current.active &&
        mirrorRef.current.hp > 0
      ) {
        const m = mirrorRef.current;
        const d = Math.hypot(m.x - cx, m.z - cz);
        if (d <= radius + 0.9) {
          const mDmg = Math.round(
            rawDmg * (m.sanctuaryLeft > 0 ? 0.45 : 1.0),
          );
          m.hp = Math.max(0, m.hp - mDmg);
          m.hitFlash = 0.18;
          if (stunDur > 0) m.stunTimer = Math.max(m.stunTimer, stunDur * 0.7);
          sim.comboCount += 1;
          sim.comboTimer = 3.2;
          sim.resonance = Math.min(100, sim.resonance + 7);
          spawnFloatingNum(
            m.x,
            2.1,
            m.z,
            `${mDmg}`,
            isBlue ? '#7dd3fc' : '#fbbf24',
          );
        }
      }
      if (mode === 'WARDEN_CLASH') {
        for (const rf of aiRosterRef.current) {
          if (rf.team !== 'RIVAL' || rf.respawnLeft > 0 || rf.hp <= 0) continue;
          if (Math.hypot(rf.x - cx, rf.z - cz) <= radius + 0.85) {
            const rDmg = Math.round(rawDmg);
            rf.hp = Math.max(0, rf.hp - rDmg);
            rf.hitFlash = 0.15;
            spawnFloatingNum(
              rf.x,
              2.0,
              rf.z,
              `${rDmg}`,
              isBlue ? '#7dd3fc' : '#fbbf24',
            );
            if (rf.hp <= 0) {
              rf.respawnLeft = 5.0;
              sim.controlPlayerScore = Math.min(
                100,
                sim.controlPlayerScore + 8,
              );
              sim.combatScore += 150;
            }
          }
        }
      }
    },
    [mode, storyChapterId, spawnFloatingNum],
  );

  const applyConvergenceActivation = useCallback(
    (source: AttackSourceContext, fragSkillMult: number) => {
      const sim = simRef.current;
      sim.tutorialFlags.converged = true;
      sim.prevPersonalityBeforeConv =
        sim.personality === 'SORROW' ? 'SORROW' : 'RAGE';
      sim.personality = 'CONVERGENCE';
      sim.emotionalBalance = 0;
      sim.convergenceLeft = progression.unlockedTechniques.includes(
        'CONVERGENCE_CONDUIT',
      )
        ? 14.0
        : 10.5;
      sim.impactFlashKind = 'CONVERGENCE';
      sim.impactFlashTimer = 0.22;
      const prevHp = sim.hp;
      sim.hp = Math.min(sim.maxHp, sim.hp + 50);
      const actualHeal = Math.round(sim.hp - prevHp);
      sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 10.5);
      if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.42);
      gameAudio.playConvergenceHarmony();
      spawnAbilityWorldVfx(
        'CONVERGENCE_SEAL',
        sim.pos.x,
        sim.pos.z,
        sim.rotY,
        7.5,
        0.85,
        '#F3CE80',
        '#8AC9CE',
      );
      spawnShockwave(sim.pos.x, sim.pos.z, 7.5, 0.95, 0.81, 0.5, 0.65);
      spawnParticles(sim.pos.x, 1.1, sim.pos.z, 30, 0.95, 0.81, 0.5, 6, 0.2, 0.78);
      if (actualHeal > 0) {
        spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, `+${actualHeal} HP`, '#F3CE80');
      }
      if (!sim.activeCinematicId) {
        if (
          !triggerKaelContextualDialogue('CONVERGENCE', 'ACTIVATION', 3.8)
        ) {
          setDialogue(
            'CONVERGENCE',
            'Harmony',
            'No more division. We stand together.',
            3.8,
          );
        }
      }
      const wProg = progression.weapons[source.weapon];
      const wMult = computeWeaponUpgradeMult(
        wProg?.level ?? 1,
        wProg?.masteryRank ?? 1,
      );
      const tierScale = 1 + (sim.abilityTier - 1) * 0.08;
      const convDmg = 62 * wMult * tierScale * fragSkillMult;
      for (const e of enemiesLogicRef.current) {
        if (!e.alive) continue;
        if (Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 7.5) {
          damageEnemy(e, convDmg, 2.2, 6, false, 0, false, false, source);
        }
      }
      damageSpecialTargets(sim.pos.x, sim.pos.z, 7.5, convDmg, false, 1.4);
      if (
        mode === 'HQ' &&
        Math.hypot(sim.pos.x - HQ_DUMMY_POS[0], sim.pos.z - HQ_DUMMY_POS[2]) < 7.8
      ) {
        dummyHitFlashRef.current = 0.24;
        spawnFloatingNum(
          HQ_DUMMY_POS[0],
          2.0,
          HQ_DUMMY_POS[2],
          `${Math.round(convDmg)}`,
          '#F3CE80',
        );
      }
    },
    [
      cameraShakeOn,
      damageEnemy,
      damageSpecialTargets,
      mode,
      progression.unlockedTechniques,
      setDialogue,
      spawnAbilityWorldVfx,
      spawnFloatingNum,
      spawnParticles,
      spawnShockwave,
      triggerKaelContextualDialogue,
    ],
  );

  const executeAbilityRelease = useCallback(
    (ab: NonNullable<typeof simRef.current.activeAbility>) => {
      const sim = simRef.current;
      ab.released = true;
      ab.impactFired = true;

      const abCtx: AttackSourceContext = {
        personality: ab.personalitySnapshot,
        weapon: ab.weaponSnapshot,
        attackExecId: ab.execId,
        isCounter: ab.counterActive,
        isHeavy: ab.abilityId === 'HEAVY',
        fromEcho: false,
      };
      const weaponDef = WEAPONS[ab.weaponSnapshot];

      if (ab.abilityId === 'HEAVY') {
        sim.heavyCd = 3.0;
        if (
          ab.chargeMult > 1.05 ||
          touchRef.current.usingTouch ||
          mode === 'TRAINING_ARENA'
        ) {
          sim.tutorialFlags.heavyCharged = true;
        }
        const finisherMult = sim.activeAbyssUpgrades.includes('SHATTERED_EDGE')
          ? 1.24
          : 1.0;
        const titanBreakerOn =
          ab.isOvercharged &&
          progression.unlockedTechniques.includes('TITAN_BREAKER_FLOW');
        const shatteredBrk =
          (sim.activeAbyssUpgrades.includes('SHATTERED_EDGE') ? 1.3 : 1.0) *
          (titanBreakerOn ? 1.35 : 1.0);
        const isHammer = ab.weaponSnapshot === 'GRAVITY_HAMMER';
        const areaRadius =
          (isHammer
            ? ab.isOvercharged
              ? 6.2
              : 5.4
            : ab.isOvercharged
              ? 5.0
              : 4.4) + (titanBreakerOn ? 1.1 : 0);
        const tierMult = 1 + (sim.attackTier - 1) * 0.06;
        const heavyDmg =
          44 *
          ab.weaponLvlBonus *
          tierMult *
          ab.fragSkillMult *
          finisherMult *
          ab.chargeMult;
        const projDmg =
          46 *
          ab.weaponLvlBonus *
          tierMult *
          ab.fragSkillMult *
          finisherMult *
          ab.chargeMult;
        const isSorrow = ab.personalitySnapshot === 'SORROW';
        const isConv = ab.personalitySnapshot === 'CONVERGENCE';
        const wRank = progression.weapons[ab.weaponSnapshot]?.masteryRank ?? 1;
        const ringColor = isConv
          ? '#F3CE80'
          : isSorrow
            ? '#9BD8DD'
            : '#F27B52';

        // Dedicated SPIRIT_BOW Heavy Release: atomic multishot slot reservation prevents partial volleys!
        if (ab.weaponSnapshot === 'SPIRIT_BOW') {
          const bowSpecs: Array<Parameters<typeof spawnProjectileBatch>[0][number]> = [];
          if (ab.personalitySnapshot === 'RAGE') {
            const angles = ab.isOvercharged
              ? [-0.34, -0.17, 0, 0.17, 0.34]
              : [-0.22, 0, 0.22];
            for (const ang of angles) {
              const cs = Math.cos(ang);
              const sn = Math.sin(ang);
              const ax = ab.fx * cs - ab.fz * sn;
              const az = ab.fx * sn + ab.fz * cs;
              bowSpecs.push({
                fromPlayer: true,
                x: sim.pos.x + ax * 0.9,
                y: 1.05,
                z: sim.pos.z + az * 0.9,
                dx: ax,
                dz: az,
                speed: 38,
                damage: projDmg * (ab.isOvercharged ? 0.72 : 0.66),
                r: 0.98,
                g: 0.38,
                b: 0.28,
                radius: ab.isOvercharged ? 0.56 : 0.46,
                piercing: ab.isOvercharged || wRank >= 2,
                source: abCtx,
                kind: 'ARROW',
              });
            }
          } else if (isSorrow) {
            bowSpecs.push({
              fromPlayer: true,
              x: sim.pos.x + ab.fx * 0.95,
              y: 1.05,
              z: sim.pos.z + ab.fz * 0.95,
              dx: ab.fx,
              dz: ab.fz,
              speed: 44,
              damage: projDmg * 1.28,
              r: 0.52,
              g: 0.88,
              b: 0.96,
              radius: ab.isOvercharged ? 0.78 : 0.62,
              piercing: true,
              source: abCtx,
              kind: 'ARROW',
            });
          } else {
            bowSpecs.push({
              fromPlayer: true,
              x: sim.pos.x + ab.fx * 0.95,
              y: 1.05,
              z: sim.pos.z + ab.fz * 0.95,
              dx: ab.fx,
              dz: ab.fz,
              speed: 44,
              damage: projDmg * 1.18,
              r: 0.96,
              g: 0.82,
              b: 0.48,
              radius: 0.76,
              piercing: true,
              source: abCtx,
              kind: 'ARROW',
            });
            for (const wing of [-0.14, 0.14]) {
              const cs = Math.cos(wing);
              const sn = Math.sin(wing);
              const ax = ab.fx * cs - ab.fz * sn;
              const az = ab.fx * sn + ab.fz * cs;
              bowSpecs.push({
                fromPlayer: true,
                x: sim.pos.x + ax * 0.9,
                y: 1.05,
                z: sim.pos.z + az * 0.9,
                dx: ax,
                dz: az,
                speed: 40,
                damage: projDmg * 0.62,
                r: wing < 0 ? 0.96 : 0.45,
                g: wing < 0 ? 0.42 : 0.85,
                b: wing < 0 ? 0.34 : 0.96,
                radius: 0.5,
                piercing: true,
                source: abCtx,
                kind: 'ARROW',
              });
            }
          }
          if (!spawnProjectileBatch(bowSpecs)) {
            sim.heavyCd = 0.12;
            pushCombatCallout('PROJECTILE POOL FULL', '#F0C574', 0.9, {
              dedupeKey: 'PROJ_CAP',
              icon: 'attack',
            });
            return;
          }
          gameAudio.playBowRelease(ab.isOvercharged, isSorrow);
          if (ab.isOvercharged) {
            triggerImpactEmphasis(0.032, ab.execId);
            if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.24);
            if (wRank >= 2) {
              sim.resonance = Math.min(100, sim.resonance + 12);
              spawnFloatingNum(
                sim.pos.x,
                2.3,
                sim.pos.z,
                'SPIRIT DRAW +12 RES!',
                '#F3CE80',
              );
            }
          }
          spawnParticles(
            sim.pos.x + ab.fx * 1.1,
            1.05,
            sim.pos.z + ab.fz * 1.1,
            ab.isOvercharged ? 14 : 8,
            isConv ? 0.96 : isSorrow ? 0.55 : 0.96,
            isConv ? 0.82 : isSorrow ? 0.86 : 0.42,
            isConv ? 0.48 : isSorrow ? 0.94 : 0.3,
            5.2,
            0.14,
            0.34,
          );
          if (titanBreakerOn) {
            spawnAbilityWorldVfx(
              'HEAVY_RING',
              sim.pos.x,
              sim.pos.z,
              sim.rotY,
              5.4,
              0.42,
              '#F3CE80',
              '#8AC9CE',
            );
            spawnShockwave(sim.pos.x, sim.pos.z, 5.4, 0.96, 0.82, 0.48, 0.42);
            spawnFloatingNum(sim.pos.x, 2.55, sim.pos.z, 'TITAN BREAKER FLOW!', '#F3CE80');
            for (const e of enemiesLogicRef.current) {
              if (e.alive && Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 5.4) {
                e.stunTimer = Math.max(e.stunTimer, 0.9);
                damageEnemy(e, heavyDmg * 0.55, 2.0, 5.5, false, 0, false, false, abCtx);
              }
            }
          }
          return;
        }

        if (isHammer) {
          gameAudio.playHammerImpact(true);
          if (cameraShakeOn) sim.shake = Math.max(sim.shake, ab.isOvercharged ? 0.38 : 0.26);
          triggerImpactEmphasis(ab.isOvercharged ? 0.042 : 0.028, ab.execId);
          // Controlled Gravity Well pull inward before seismic crush impact!
          const slamX = sim.pos.x + ab.fx * 1.35;
          const slamZ = sim.pos.z + ab.fz * 1.35;
          spawnAbilityWorldVfx(
            isSorrow || isConv ? 'CONVERGENCE_SEAL' : 'RUPTURE_CRACK',
            slamX,
            slamZ,
            sim.rotY,
            areaRadius,
            0.68,
            isConv ? '#F3CE80' : isSorrow ? '#9BD8DD' : '#C64C45',
            '#F3CE80',
          );
          if (wRank >= 2) {
            sim.resonance = Math.min(100, sim.resonance + 10);
          }
          for (const e of enemiesLogicRef.current) {
            if (!e.alive || e.kind === 'MOURNING_KING') continue;
            const pdx = slamX - e.x;
            const pdz = slamZ - e.z;
            const pdist = Math.hypot(pdx, pdz);
            if (pdist > 0.6 && pdist < areaRadius + 1.8) {
              const pullStrength = Math.min(2.6, pdist * 0.48);
              e.vx += (pdx / pdist) * pullStrength * 3.2;
              e.vz += (pdz / pdist) * pullStrength * 3.2;
              e.stunTimer = Math.max(e.stunTimer, 0.75);
            }
          }
          if (isSorrow || isConv) {
            spawnProjectile(
              true,
              sim.pos.x + ab.fx * 0.95,
              0.95,
              sim.pos.z + ab.fz * 0.95,
              ab.fx,
              ab.fz,
              weaponDef.projectileSpeed * 1.15,
              projDmg * 0.82,
              isConv ? 0.96 : 0.56,
              isConv ? 0.82 : 0.78,
              isConv ? 0.5 : 0.98,
              ab.isOvercharged ? 1.05 : 0.88,
              true,
              abCtx,
              'WAVE',
            );
          }
        } else if (
          ab.weaponSnapshot === 'KATANA' ||
          ab.weaponSnapshot === 'SCYTHE' ||
          isSorrow
        ) {
          const spawnedWave = spawnProjectile(
            true,
            sim.pos.x + ab.fx * 0.9,
            1.0,
            sim.pos.z + ab.fz * 0.9,
            ab.fx,
            ab.fz,
            weaponDef.projectileSpeed * 1.15,
            projDmg,
            isConv ? 0.95 : isSorrow ? 0.42 : 0.92,
            isConv ? 0.81 : isSorrow ? 0.82 : 0.34,
            isConv ? 0.5 : isSorrow ? 0.88 : 0.32,
            ab.isOvercharged ? 0.92 : 0.74,
            true,
            abCtx,
            ab.weaponSnapshot === 'KATANA' || ab.weaponSnapshot === 'SCYTHE'
              ? 'WAVE'
              : 'BOLT',
          );
          if (!spawnedWave && isSorrow) {
            sim.heavyCd = 0.12;
            pushCombatCallout('PROJECTILE POOL FULL', '#F0C574', 0.9, {
              dedupeKey: 'PROJ_CAP',
              icon: 'attack',
            });
            return;
          }
          gameAudio.playWeaponSwing(ab.weaponSnapshot, true, isSorrow, false);
        } else if (ab.weaponSnapshot === 'TWIN_BLADES') {
          gameAudio.playWeaponSwing('TWIN_BLADES', true, isSorrow, false);
        } else {
          gameAudio.playWeaponSwing('GAUNTLETS', true, isSorrow, false);
        }

        spawnAbilityWorldVfx(
          'HEAVY_RING',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          areaRadius,
          0.38,
          titanBreakerOn ? '#F3CE80' : ringColor,
          '#FFD29D',
        );
        spawnShockwave(
          sim.pos.x + ab.fx * 0.95,
          sim.pos.z + ab.fz * 0.95,
          areaRadius,
          isConv || titanBreakerOn ? 0.95 : isSorrow ? 0.61 : 0.95,
          isConv || titanBreakerOn ? 0.81 : isSorrow ? 0.85 : 0.48,
          isConv || titanBreakerOn ? 0.5 : isSorrow ? 0.87 : 0.32,
          0.38,
        );
        if (titanBreakerOn) {
          spawnShockwave(sim.pos.x, sim.pos.z, areaRadius + 1.4, 0.96, 0.82, 0.48, 0.48);
          spawnFloatingNum(sim.pos.x, 2.55, sim.pos.z, 'TITAN BREAKER FLOW!', '#F3CE80');
        }
        spawnParticles(
          sim.pos.x + ab.fx * 1.4,
          1.0,
          sim.pos.z + ab.fz * 1.4,
          ab.isOvercharged ? 16 : 10,
          isConv ? 0.95 : isSorrow ? 0.61 : 0.95,
          isConv ? 0.81 : isSorrow ? 0.85 : 0.42,
          isConv ? 0.5 : isSorrow ? 0.87 : 0.28,
          5.2,
          0.16,
          0.36,
        );

        if (ab.isOvercharged) {
          triggerImpactEmphasis(0.032, ab.execId);
          triggerDirectionalKick(ab.fx, ab.fz, 0.28);
          if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.22);
        }
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          const dx = e.x - sim.pos.x;
          const dz = e.z - sim.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < areaRadius) {
            if (ab.personalitySnapshot === 'RAGE') {
              e.marked = true;
            }
            if (titanBreakerOn) {
              e.stunTimer = Math.max(e.stunTimer, 0.8);
            }
            const enemyFwdX = -Math.sin(e.rotY);
            const enemyFwdZ = -Math.cos(e.rotY);
            const fromBack =
              (dx * enemyFwdX + dz * enemyFwdZ) / Math.max(0.1, dist) > 0.25;
            const launch =
              ab.personalitySnapshot === 'RAGE' ||
              ab.personalitySnapshot === 'CONVERGENCE'
                ? ab.isOvercharged
                  ? 9.2
                  : 7.4
                : 0;
            damageEnemy(
              e,
              heavyDmg,
              weaponDef.armorBreakMult * 1.45 * shatteredBrk,
              6.5,
              fromBack,
              launch,
              ab.counterActive,
              false,
              abCtx,
            );
          }
        }
        damageSpecialTargets(
          sim.pos.x,
          sim.pos.z,
          areaRadius,
          heavyDmg,
          isSorrow,
          0.5,
        );
        if (
          mode === 'HQ' &&
          Math.hypot(sim.pos.x - HQ_DUMMY_POS[0], sim.pos.z - HQ_DUMMY_POS[2]) <
            areaRadius + 0.8
        ) {
          dummyHitFlashRef.current = 0.22;
          sim.lastHitDealtAt = sim.combatClock;
          sim.resonance = Math.min(100, sim.resonance + 18);
          spawnFloatingNum(
            HQ_DUMMY_POS[0],
            2.1,
            HQ_DUMMY_POS[2],
            `${Math.round(heavyDmg)}${ab.isOvercharged ? ' MAX!' : ''}`,
            ringColor,
          );
          spawnParticles(
            HQ_DUMMY_POS[0],
            1.1,
            HQ_DUMMY_POS[2],
            12,
            1,
            0.7,
            0.3,
            4.5,
            0.16,
            0.4,
          );
        }
        return;
      }

      // Dedicated Single-Release CORE DISCHARGE (never double-fires with Rupture or Sanctuary!)
      if (ab.abilityId === 'CORE_DISCHARGE') {
        sim.specialCd = 4.6;
        sim.tutorialFlags.specialUsed = true;
        gameAudio.playCoreDischarge();
        if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.28);
        triggerImpactEmphasis(0.032, ab.execId);
        spawnAbilityWorldVfx(
          'CORE_PULSE',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          7.0,
          0.62,
          '#F3CE80',
          '#FFF0D5',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 7.0, 0.95, 0.81, 0.5, 0.52);
        spawnParticles(sim.pos.x, 1.3, sim.pos.z, 16, 0.95, 0.85, 0.45, 5.8, 0.15, 0.46);
        for (const e of enemiesLogicRef.current) {
          if (e.alive && Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) <= 7.0) {
            e.stunTimer = Math.max(e.stunTimer, 1.5);
            damageEnemy(e, 68, 2.2, 8, false, 6.5, false, false, abCtx);
          }
        }
        damageSpecialTargets(sim.pos.x, sim.pos.z, 7.0, 68, false, 1.5);
        return;
      }

      if (ab.abilityId === 'RUPTURE' || ab.abilityId === 'CONVERGENCE_SPECIAL') {
        if (ab.abilityId === 'RUPTURE') {
          sim.specialCd = 4.6;
        }
        sim.tutorialFlags.specialUsed = true;
        gameAudio.playRuptureImpact();
        if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.36);
        triggerImpactEmphasis(0.032, ab.execId);
        spawnAbilityWorldVfx(
          'RUPTURE_CRACK',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          5.4,
          0.82,
          '#C64C45',
          '#F27B52',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 5.4, 0.78, 0.3, 0.27, 0.45);
        spawnParticles(sim.pos.x, 0.55, sim.pos.z, 20, 0.95, 0.48, 0.32, 6.2, 0.18, 0.52);
        spawnParticles(sim.pos.x, 0.4, sim.pos.z, 8, 0.36, 0.38, 0.46, 5.0, 0.14, 0.46);
        const rageMult =
          ab.personalitySnapshot === 'RAGE'
            ? getConfig('rageDamageMult')
            : 1 + (getConfig('rageDamageMult') - 1) * 0.5;
        const dmg =
          48 *
          ab.weaponLvlBonus *
          (1 + (sim.abilityTier - 1) * 0.08) *
          rageMult *
          (sim.frenzyLeft > 0 ? 1.18 : 1) *
          (sim.convergenceLeft > 0 ? 1.16 : 1);
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) <= 5.4) {
            damageEnemy(e, dmg, 2.4, 7.5, false, 7.8, false, false, abCtx);
          }
        }
        damageSpecialTargets(sim.pos.x, sim.pos.z, 5.4, dmg, false, 0.8);
        if (
          mode === 'HQ' &&
          Math.hypot(sim.pos.x - HQ_DUMMY_POS[0], sim.pos.z - HQ_DUMMY_POS[2]) < 6.0
        ) {
          dummyHitFlashRef.current = 0.24;
          sim.lastHitDealtAt = sim.combatClock;
          spawnFloatingNum(
            HQ_DUMMY_POS[0],
            2.2,
            HQ_DUMMY_POS[2],
            `${Math.round(dmg)}`,
            '#F27B52',
          );
        }
        return;
      }

      if (ab.abilityId === 'SANCTUARY') {
        sim.specialCd = 4.6;
        sim.tutorialFlags.specialUsed = true;
        const healBonus =
          (hasFragment(progression.equippedFragments, 'LAST_PROMISE')
            ? 1.2
            : 1.0) * (sim.emotionalBalance >= 55 ? 1.2 : 1.0);
        const healAmt = Math.round((46 + sim.abilityTier * 12) * healBonus);
        const prevHp = sim.hp;
        sim.hp = Math.min(sim.maxHp, sim.hp + healAmt);
        const actualHeal = Math.round(sim.hp - prevHp);
        sim.sanctuaryLeft = hasFragment(
          progression.equippedFragments,
          'SILENT_RESOLVE',
        )
          ? 5.2
          : ab.weaponSnapshot === 'GAUNTLETS'
            ? 4.4
            : 3.6;
        if (hasFragment(progression.equippedFragments, 'LAST_PROMISE')) {
          sim.lastPromiseEmpower = true;
        }
        sim.resolve = Math.min(100, sim.resolve + 22);
        sim.emotionalBalance = Math.min(100, sim.emotionalBalance + 12);
        sim.resonance = Math.min(100, sim.resonance + 14);
        if (mode === 'LAST_HOPE') {
          sim.shelterHp = Math.min(sim.shelterMaxHp, sim.shelterHp + 55);
        }
        gameAudio.playSanctuaryBloom();
        spawnAbilityWorldVfx(
          'SANCTUARY_SEAL',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          4.8,
          0.62,
          '#9BD8DD',
          '#E3EFE9',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 4.8, 0.4, 0.65, 0.72, 0.55);
        spawnParticles(sim.pos.x, 0.9, sim.pos.z, 12, 0.61, 0.85, 0.87, 3.0, 0.13, 0.68);
        spawnFloatingNum(
          sim.pos.x,
          2.2,
          sim.pos.z,
          actualHeal > 0 ? `+${actualHeal} HP` : 'SANCTUARY!',
          '#9BD8DD',
        );
        const protectingAlly =
          civiliansRef.current.some(
            (c) =>
              !c.rescued &&
              Math.hypot(c.position[0] - sim.pos.x, c.position[2] - sim.pos.z) <
                7.2,
          ) ||
          aiRosterRef.current.some(
            (a) =>
              a.team === 'ALLY' &&
              a.hp < a.maxHp * 0.8 &&
              Math.hypot(a.x - sim.pos.x, a.z - sim.pos.z) < 7.2,
          );
        if (protectingAlly) {
          triggerKaelContextualDialogue('SORROW', 'PROTECT_ALLY', 2.8);
        }
        return;
      }

      if (ab.abilityId === 'FRENZY') {
        sim.ultCd = 11.0;
        sim.tutorialFlags.specialUsed = true;
        sim.frenzyLeft = 7.0;
        if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.32);
        gameAudio.playFrenzyAwaken();
        spawnAbilityWorldVfx(
          'FRENZY_SIGIL',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          5.8,
          0.65,
          '#C64C45',
          '#E8B878',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 5.8, 0.78, 0.3, 0.27, 0.5);
        spawnParticles(sim.pos.x, 1.0, sim.pos.z, 22, 0.95, 0.48, 0.32, 5.4, 0.16, 0.55);
        const frenzyLines = [
          'HA! We’re not finished yet!',
          'Strength means nothing if we have nobody left to protect!',
          'Stand your ground. I’ll handle the rest.',
        ];
        setDialogue('RAGE', 'Intense', frenzyLines[ab.execId % frenzyLines.length], 2.5);
        return;
      }

      if (ab.abilityId === 'LAMENT') {
        sim.ultCd = 11.0;
        sim.tutorialFlags.specialUsed = true;
        sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 5.2);
        const prevHp = sim.hp;
        sim.hp = Math.min(sim.maxHp, sim.hp + 60);
        const actualHeal = Math.round(sim.hp - prevHp);
        sim.resolve = Math.min(100, sim.resolve + 25);
        sim.resonance = Math.min(100, sim.resonance + 16);
        gameAudio.playLamentRelease();
        spawnAbilityWorldVfx(
          'LAMENT_RIBBONS',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          7.8,
          0.85,
          '#9BD8DD',
          '#E3EFE9',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 7.8, 0.61, 0.85, 0.87, 0.72);
        spawnParticles(sim.pos.x, 1.0, sim.pos.z, 18, 0.89, 0.94, 0.91, 4.2, 0.14, 0.75);
        if (actualHeal > 0) {
          spawnFloatingNum(sim.pos.x, 2.3, sim.pos.z, `+${actualHeal} HP`, '#9BD8DD');
        }
        const lamentLines = [
          'Let this strength protect what remains.',
          'We have lost enough.',
          'I will not abandon them.',
        ];
        setDialogue('SORROW', 'Determined', lamentLines[ab.execId % lamentLines.length], 2.6);
        const lamentDmg =
          40 *
          ab.weaponLvlBonus *
          (1 + (sim.abilityTier - 1) * 0.07) *
          ab.fragSkillMult;
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) <= 7.8) {
            const isHeavyElite =
              e.kind === 'RAVAGER' || e.kind === 'THORN_GUARDIAN';
            e.stunTimer =
              e.kind === 'MOURNING_KING' ? 1.1 : isHeavyElite ? 1.4 : 2.3;
            damageEnemy(e, lamentDmg, 1.3, 4.5, false, 0, false, false, abCtx);
          }
        }
        damageSpecialTargets(sim.pos.x, sim.pos.z, 7.8, lamentDmg, true, 2.4);
        if (
          mode === 'HQ' &&
          Math.hypot(sim.pos.x - HQ_DUMMY_POS[0], sim.pos.z - HQ_DUMMY_POS[2]) < 8.2
        ) {
          dummyHitFlashRef.current = 0.24;
          spawnFloatingNum(
            HQ_DUMMY_POS[0],
            2.1,
            HQ_DUMMY_POS[2],
            `${Math.round(lamentDmg)}`,
            '#9BD8DD',
          );
        }
        return;
      }

      if (ab.abilityId === 'CONVERGENCE_ULTIMATE') {
        sim.ultCd = 11.0;
        sim.tutorialFlags.specialUsed = true;
        sim.frenzyLeft = 7.0;
        sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 5.2);
        const prevHp = sim.hp;
        sim.hp = Math.min(sim.maxHp, sim.hp + 60);
        const actualHeal = Math.round(sim.hp - prevHp);
        sim.resolve = Math.min(100, sim.resolve + 25);
        sim.resonance = Math.min(100, sim.resonance + 16);
        if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.34);
        gameAudio.playConvergenceHarmony();
        spawnAbilityWorldVfx(
          'CONVERGENCE_SEAL',
          sim.pos.x,
          sim.pos.z,
          sim.rotY,
          7.8,
          0.85,
          '#F3CE80',
          '#8AC9CE',
        );
        spawnShockwave(sim.pos.x, sim.pos.z, 7.8, 0.95, 0.81, 0.5, 0.72);
        spawnParticles(sim.pos.x, 1.1, sim.pos.z, 26, 0.95, 0.81, 0.5, 5.6, 0.17, 0.72);
        if (actualHeal > 0) {
          spawnFloatingNum(sim.pos.x, 2.3, sim.pos.z, `+${actualHeal} HP`, '#F3CE80');
        }
        setDialogue(
          'CONVERGENCE',
          'Harmony',
          'Courage and kindness together — we shield everything left!',
          2.6,
        );
        const convUltDmg =
          42 *
          ab.weaponLvlBonus *
          (1 + (sim.abilityTier - 1) * 0.07) *
          ab.fragSkillMult;
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          if (Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) <= 7.8) {
            const isHeavyElite =
              e.kind === 'RAVAGER' || e.kind === 'THORN_GUARDIAN';
            e.stunTimer =
              e.kind === 'MOURNING_KING' ? 1.15 : isHeavyElite ? 1.4 : 2.3;
            damageEnemy(e, convUltDmg, 1.3, 4.5, false, 0, false, false, abCtx);
          }
        }
        damageSpecialTargets(sim.pos.x, sim.pos.z, 7.8, convUltDmg, false, 2.4);
        if (
          mode === 'HQ' &&
          Math.hypot(sim.pos.x - HQ_DUMMY_POS[0], sim.pos.z - HQ_DUMMY_POS[2]) < 8.2
        ) {
          dummyHitFlashRef.current = 0.24;
          spawnFloatingNum(
            HQ_DUMMY_POS[0],
            2.1,
            HQ_DUMMY_POS[2],
            `${Math.round(convUltDmg)}`,
            '#F3CE80',
          );
        }
        return;
      }

      if (ab.abilityId === 'CONVERGENCE') {
        applyConvergenceActivation(abCtx, ab.fragSkillMult);
      }
    },
    [
      applyConvergenceActivation,
      cameraShakeOn,
      damageEnemy,
      damageSpecialTargets,
      mode,
      progression.equippedFragments,
      progression.unlockedTechniques,
      progression.weapons,
      pushCombatCallout,
      setDialogue,
      spawnAbilityWorldVfx,
      spawnFloatingNum,
      spawnParticles,
      spawnProjectile,
      spawnProjectileBatch,
      spawnShockwave,
      triggerDirectionalKick,
      triggerImpactEmphasis,
      triggerKaelContextualDialogue,
    ],
  );

  const publishHudSnapshot = useCallback(
    (nextSnap: HudSnapshot, force = false) => {
      if (force || hasHudSnapshotChanged(hudRef.current, nextSnap)) {
        hudRef.current = nextSnap;
        onHudSync(nextSnap);
      }
    },
    [hudRef, onHudSync],
  );

  // Dedicated Paused-Safe Immediate Navigation Command Handler (never steps combat or physics)
  useEffect(() => {
    if (!navCommandRef) return;
    const applyImmediate = (cmd: NavImmediateCommand) => {
      if (gameStateRef.current.status !== 'PLAYING') return;
      const sim = simRef.current;
      const navCtrl = navControlRef.current;
      if (cmd.type === 'SET_HQ_TARGET') {
        navCtrl.hqTargetId = cmd.targetId;
        navCtrl.customTarget = null;
        navCtrl.guidanceActive = true;
        navCtrl.activationSeq += 1;
        navRouteCacheRef.current?.clear();
      } else if (cmd.type === 'SET_CUSTOM_TARGET') {
        navCtrl.customTarget = cmd.target;
        if (cmd.target) {
          navCtrl.guidanceActive = true;
          navCtrl.activationSeq += 1;
        }
        navRouteCacheRef.current?.clear();
      } else if (cmd.type === 'SET_ACTIVE') {
        if (cmd.active && !navCtrl.guidanceActive) {
          navCtrl.activationSeq += 1;
        }
        navCtrl.guidanceActive = cmd.active;
        if (cmd.active) {
          navCtrl.stuckHintVisible = false;
          navCtrl.lastProgressClock = sim.combatClock;
        }
      } else if (cmd.type === 'DISMISS_STUCK') {
        navCtrl.stuckHintVisible = false;
        navCtrl.stuckCooldownUntil = sim.combatClock + 75;
      }

      _unbrokenNestsScratch.length = 0;
      for (let di = 0; di < destructiblesRef.current.length; di++) {
        const dItem = destructiblesRef.current[di];
        if (dItem.kind === 'NEST' && !dItem.broken) {
          _unbrokenNestsScratch.push(dItem);
        }
      }
      const isCineNow =
        Boolean(sim.activeCinematicId) ||
        sim.missionStage === 'ROOFTOP_OVERLOOK' ||
        sim.missionStage === 'EPILOGUE';
      const navGuidance = resolveMissionNavigation(
        {
          mode,
          arenaTheme,
          difficulty,
          storyChapterId,
          missionStage: sim.missionStage,
          personality: sim.personality,
          switchUnlocked: sim.switchUnlocked,
          resonance: sim.resonance,
          playerX: sim.pos.x,
          playerZ: sim.pos.z,
          enemies: enemiesLogicRef.current,
          storyBeacons: storyBeaconsRef.current,
          civilians: civiliansRef.current,
          unbrokenNests: _unbrokenNestsScratch,
          mirror: mirrorRef.current,
          carryingCore: sim.carryingCore,
          corePos: sim.corePos,
          controlZonePos,
          riftGatePos: RIFT_GATES[sim.riftGateIdx] ?? [0, 0, 0],
          riftGateIdx: sim.riftGateIdx,
          fractureStabilize: sim.fractureStabilize,
          expeditionDirector: sim.expeditionDirector,
          expeditionRiskOffer: sim.expeditionRiskOffer,
          abyssChoiceOpen: sim.abyssChoiceOpen,
          abyssRoom: sim.abyssRoom,
          abyssTotalRooms: sim.abyssTotalRooms,
          outbreakWave: sim.outbreakWave,
          cinematicActive: isCineNow,
          alleyBarrierBroken: destructiblesRef.current.some(
            (d) => d.id === 'bar-alley' && d.broken,
          ),
          fragmentPickupAvailable: fragmentAvailable,
          fragmentPos,
          hiddenArtifactAvailable,
          hiddenArtifactPos,
          hqEpilogueActive,
          hqTargetId: navCtrl.hqTargetId,
          customTarget: navCtrl.customTarget,
          preferredTargetKey: navCtrl.preferredTargetKey,
          activeLessonId,
          tutorialFlags: sim.tutorialFlags,
          completedLessons: progression.completedLessons ?? [],
          trailActive: navCtrl.guidanceActive,
        },
        navRouteCacheRef.current ?? undefined,
      );

      if (navGuidance.targetPos) {
        navCtrl.preferredTargetKey = navGuidance.targetKey;
      }

      const cachedRoute = navRouteCacheRef.current?.route;
      trailRuntimeRef.current.active = navGuidance.trailActive;
      trailRuntimeRef.current.routeVersion =
        navRouteCacheRef.current?.routeVersion ?? 0;
      trailRuntimeRef.current.activationSeq = navCtrl.activationSeq;
      trailRuntimeRef.current.beaconPos = navGuidance.routeEndpointPos;
      trailRuntimeRef.current.rawTargetPos = navGuidance.targetPos;
      trailRuntimeRef.current.destinationLabel = navGuidance.destinationLabel;
      trailRuntimeRef.current.distanceM = navGuidance.distanceM;
      trailRuntimeRef.current.isCombatTarget =
        !navGuidance.isOptionalRoute && navGuidance.objectiveType === 'COMBAT';
      trailRuntimeRef.current.isOptionalRoute = navGuidance.isOptionalRoute;
      trailRuntimeRef.current.mode = mode;
      trailRuntimeRef.current.region = arenaTheme;
      trailRuntimeRef.current.memoryRealmActive =
        sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE';
      trailRuntimeRef.current.routePoints = cachedRoute?.points ?? [];

      let nextAngle = hudRef.current.objectiveAngleDeg;
      let nextInstr = hudRef.current.objectiveInstruction;
      if (navGuidance.routeStatus === 'UNREACHABLE') {
        nextAngle = null;
        nextInstr = navGuidance.routeNote || 'Destination unreachable';
      } else if (cachedRoute && cachedRoute.points.length >= 2) {
        const prog = projectProgressAlongPolyline(
          sim.pos.x,
          sim.pos.z,
          cachedRoute.points,
          1.65,
        );
        const nextWp =
          prog.nextWaypoint ??
          cachedRoute.points[cachedRoute.points.length - 1];
        const wdx = nextWp[0] - sim.pos.x;
        const wdz = nextWp[1] - sim.pos.z;
        if (Math.hypot(wdx, wdz) > 1.2) {
          nextAngle = Math.round((Math.atan2(wdx, -wdz) * 180) / Math.PI);
        }
        if (cachedRoute.note) nextInstr = cachedRoute.note;
        else if (navGuidance.isOptionalRoute) {
          nextInstr = navGuidance.destinationLabel || 'Optional Pin';
        }
      }

      publishHudSnapshot(
        {
          ...hudRef.current,
          objectivePos: navGuidance.targetPos
            ? ([navGuidance.targetPos[0], navGuidance.targetPos[1]] as [
                number,
                number,
              ])
            : null,
          objectiveDistM: navGuidance.distanceM ?? hudRef.current.objectiveDistM,
          objectiveAngleDeg: nextAngle,
          objectiveLabel:
            navGuidance.destinationLabel ?? hudRef.current.objectiveLabel,
          objectiveInstruction: nextInstr,
          navGuidance,
          stuckHintVisible: navCtrl.stuckHintVisible,
        },
        true,
      );
      sim.hudSyncTimer = 0.08;
    };

    navCommandRef.current = applyImmediate;
    return () => {
      if (navCommandRef.current === applyImmediate) {
        navCommandRef.current = null;
      }
    };
  }, [
    navCommandRef,
    mode,
    arenaTheme,
    difficulty,
    storyChapterId,
    controlZonePos,
    RIFT_GATES,
    fragmentAvailable,
    hiddenArtifactAvailable,
    hqEpilogueActive,
    activeLessonId,
    progression.completedLessons,
    gameStateRef,
    hudRef,
    publishHudSnapshot,
  ]);

  const echoStrikeCtxRef = useRef<AttackSourceContext>({
    personality: 'RAGE',
    weapon: progression.equippedWeapon,
    attackExecId: 0,
    fromEcho: true,
  });

  // Main per-frame loop
  useFrame(({clock}, delta) => {
    if (preparingScene) {
      if (inputRef.current) clearInputJustPressed(inputRef.current);
      const tTaps = touchRef.current.taps;
      tTaps.attack = 0;
      tTaps.switchSoul = 0;
      tTaps.smartSkill = 0;
      const aq = actionQueueRef.current;
      aq.dash = 0;
      aq.heavy = 0;
      aq.switchSoul = 0;
      aq.special = 0;
      aq.ultimate = 0;
      aq.convergence = 0;
      aq.interact = 0;
      aq.skipIntro = 0;
      perfMonitor.resetCurrentFrameAccumulators();
      return;
    }
    const timeSlice = computeBoundedFrameTimeSlice(delta);
    if (timeSlice.suspended || timeSlice.simDt <= 0) return;
    const lightSimStartMs =
      typeof performance !== 'undefined' ? performance.now() : 0;
    const detailedPerf = perfMonitor.isDetailedEnabled();
    const frameSimStartMs = detailedPerf ? lightSimStartMs : 0;
    if (detailedPerf) perfMonitor.markMeasureStart('fractured:sceneUseFrame');
    const dt = timeSlice.visDt;
    const simStepDt = timeSlice.stepDt;
    const sim = simRef.current;
    const input = inputRef.current;
    const jp = input?.justPressed;
    const touch = touchRef.current;
    const q = actionQueueRef.current;

    // 1. Clean Dedicated Main Menu Presentation Context (Completely isolated from prior mission/combat/ability state!)
    if (gameStateRef.current.status === 'START') {
      if (input) {
        const cancelPressed = input.actions.cancel || Boolean(jp?.cancel);
        if (cancelPressed && !sim.lastCancelPressed) {
          onTogglePause();
        }
        sim.lastCancelPressed = input.actions.cancel;
        clearInputJustPressed(input);
      }
      const kaelGroup = kaelGroupRef.current;
      const t = clock.getElapsedTime();
      const rig = kaelRigStateRef.current;

      // Pause nonessential background animation & particle stepping when covered by a modal
      if (isPaused) {
        rig.paused = true;
        perfMonitor.resetCurrentFrameAccumulators();
        return;
      }

      // Clear any leftover combat/ability/victory/defeat/cinematic/prayer presentation state on entering START
      if (!rig.menuPreview || sim.prevMenuSoul !== menuSoulPreview) {
        sim.prevMenuSoul = menuSoulPreview;
        sim.menuElapsed = 0;
        sim.menuCuePlayed = false;
        sim.prayerElapsed = 0;
        sim.hqIdleSec = 0;
        sim.peacefulMomentTimer = 0;
        sim.activeAbility = null;
        sim.activeAttack = null;
        sim.activeCinematicId = null;
        rig.transformTimer = 0.34;
        rig.activeAbilityId = null;
        rig.abilityPersonality = undefined;
        rig.abilityPhase = 0;
        rig.abilityReleased = false;
        rig.attackTimer = 0;
        rig.attackPhase = 0;
        rig.heavyTimer = 0;
        rig.heavyCharging = false;
        rig.heavyChargeRatio = 0;
        rig.dashTimer = 0;
        rig.slamTimer = 0;
        rig.ultBurstTimer = 0;
        rig.hitReactTimer = 0;
        rig.staggerTimer = 0;
        rig.victoryPose = false;
        rig.defeatPose = false;
        rig.moving = false;
        rig.sprinting = false;
        rig.speedRatio = 0;
        rig.inCombat = false;
        rig.lowHp = false;
        rig.interacting = false;
        rig.inHq = false;
        rig.peacefulSpotActive = false;
        rig.idleSec = 0;
        rig.prayerElapsed = 0;
        rig.dialogueSpeaker = null;
        rig.dialogueMood = '';
      } else {
        sim.menuElapsed += dt;
      }
      rig.transformTimer = Math.max(0, rig.transformTimer - dt);

      // Subtle one-shot signature audio accent synced to the single Dual Identity sequence clock
      if (!sim.menuCuePlayed) {
        if (menuSoulPreview === 'RAGE' && sim.menuElapsed >= 4.5) {
          sim.menuCuePlayed = true;
          gameAudio.playRageVocalPulse(1.06, 0.14);
        } else if (menuSoulPreview === 'SORROW' && sim.menuElapsed >= 4.4) {
          sim.menuCuePlayed = true;
          gameAudio.playTearChime();
        } else if (
          menuSoulPreview === 'CONVERGENCE' &&
          sim.menuElapsed >= 2.25
        ) {
          sim.menuCuePlayed = true;
          gameAudio.playSanctuaryBloom();
        }
      }

      if (kaelGroup) {
        kaelGroup.rotation.y =
          (menuSoulPreview === 'RAGE'
            ? Math.PI * 0.91
            : menuSoulPreview === 'CONVERGENCE'
              ? Math.PI * 0.94
              : Math.PI * 0.96) +
          Math.sin(t * 0.28) * 0.025;
      }

      rig.menuPreview = true;
      rig.menuElapsed = sim.menuElapsed;
      rig.paused = false;
      rig.personality = menuSoulPreview;
      rig.weapon = progression.equippedWeapon;
      rig.weaponMasteryRank =
        progression.weapons[progression.equippedWeapon]?.masteryRank ?? 1;
      rig.outfitAccent = progression.outfitAccent;
      rig.convergenceActive = menuSoulPreview === 'CONVERGENCE';
      rig.frenzyActive = false;
      rig.sanctuaryActive = false;
      rig.dialogueSpeaker = menuSoulPreview;
      rig.dialogueMood = menuQuoteMood;
      rig.activeCinematicId = null;
      rig.activeAbilityId = null;
      rig.abilityPersonality = undefined;

      // Subtle manifestation-specific atmospheric particles (crimson ember swell during Rage laugh 4.5-5.5s, soft cyan motes for Sorrow)
      sim.ambientEmberTimer -= dt;
      const rageLaughEmbers =
        menuSoulPreview === 'RAGE' &&
        sim.menuElapsed >= 4.4 &&
        sim.menuElapsed <= 5.6;
      const sorrowPrayerMotes =
        menuSoulPreview === 'SORROW' &&
        sim.menuElapsed >= 4.0 &&
        sim.menuElapsed <= 7.0;
      if (sim.ambientEmberTimer <= 0) {
        sim.ambientEmberTimer =
          rageLaughEmbers || sorrowPrayerMotes
            ? quality === 'LOW'
              ? 0.25
              : 0.12
            : quality === 'LOW'
              ? 0.72
              : 0.36;
        const isSorrowPrev = menuSoulPreview === 'SORROW';
        const isConvPrev = menuSoulPreview === 'CONVERGENCE';
        spawnParticles(
          spawnPos[0] + (Math.random() - 0.5) * (rageLaughEmbers ? 1.2 : 1.8),
          (rageLaughEmbers ? 0.85 : 0.45) + Math.random() * 0.75,
          spawnPos[2] + (Math.random() - 0.5) * 1.2,
          rageLaughEmbers ? 2 : 1,
          isConvPrev ? 0.88 : isSorrowPrev ? 0.45 : 0.95,
          isConvPrev ? 0.74 : isSorrowPrev ? 0.86 : 0.28,
          isConvPrev ? 0.48 : isSorrowPrev ? 0.98 : 0.26,
          rageLaughEmbers ? 1.2 : 0.55,
          rageLaughEmbers ? 0.085 : 0.07,
          1.35,
          isSorrowPrev || isConvPrev ? 'MOTE' : 'SPARK',
        );
      }
      const activeP = stepParticlesAndShockwaves(
        poolsRef.current.particles,
        poolsRef.current.shockwaves,
        particleMeshRef.current,
        shockwaveMeshRef.current,
        dt,
      );
      perfMonitor.setEntityCounts(0, activeP, 0);

      // Refined Main Menu Showcase Framing: comfortably frames full Kael (boots to crown + Echo Katana)
      // on the right side above the bottom nav & collapsed character bar without colliding with the left column.
      const aspect = size.width / Math.max(1, size.height);
      const xShift = aspect < 1 ? 0.0 : -0.66;
      const camDist = aspect < 1 ? 3.95 : 3.46;
      camera.position.set(
        xShift + Math.sin(t * 0.16) * 0.045,
        1.02 + Math.cos(t * 0.22) * 0.018,
        spawnPos[2] + camDist,
      );
      camera.lookAt(xShift * 0.56, 0.84, spawnPos[2] - 2.3);
      const menuCpuEnd =
        typeof performance !== 'undefined' ? performance.now() : 0;
      perfMonitor.recordLightCpuSample(Math.max(0, menuCpuEnd - lightSimStartMs));
      if (detailedPerf) {
        perfMonitor.addCpuSimMs(menuCpuEnd - frameSimStartMs);
      }
      return;
    }

    kaelRigStateRef.current.menuPreview = false;
    kaelRigStateRef.current.weapon = progression.equippedWeapon;
    kaelRigStateRef.current.weaponMasteryRank =
      progression.weapons[progression.equippedWeapon]?.masteryRank ?? 1;
    kaelRigStateRef.current.outfitAccent = progression.outfitAccent;

    // Sync unified authoritative cinematic state for camera, occlusion, HUD & trails
    const epilogueDurNow =
      mode === 'STORY' && storyScript
        ? storyScript.epilogueLines.length * 2.7 + 0.4
        : mode === 'STORY'
          ? 8.4
          : 5.0;
    const authCine = resolveAuthoritativeCinematicState({
      activeCinematicId: sim.activeCinematicId,
      missionStage: sim.missionStage,
      chapterTitle: storyChapterDef.title,
      cinematicTime: sim.cinematicTime,
      stageTimer: sim.stageTimer,
      epilogueDuration: epilogueDurNow,
      rooftopDuration: 2.2,
    });
    if (syncedVisualRef.current.cinematicActive !== authCine.active) {
      syncedVisualRef.current.cinematicActive = authCine.active;
      setCinematicActiveState(authCine.active);
    }

    kaelRigStateRef.current.paused =
      isPaused || gameStateRef.current.status !== 'PLAYING';
    if (gameStateRef.current.status !== 'PLAYING' || isPaused) {
      if (sim.heavyCharging || sim.bufferedInput) {
        sim.heavyCharging = false;
        sim.heavyChargeTime = 0;
        sim.heavyMaxNotified = false;
        sim.bufferedInput = null;
        sim.bufferedTimer = 0;
        kaelRigStateRef.current.heavyCharging = false;
        kaelRigStateRef.current.heavyChargeRatio = 0;
      }
      sim.prevHeavyKey = false;
      sim.prevAttackKey = false;
      if (input) clearInputJustPressed(input);
      perfMonitor.resetCurrentFrameAccumulators();
      return;
    }
    if (sim.runEnded) {
      if (input) clearInputJustPressed(input);
      perfMonitor.resetCurrentFrameAccumulators();
      return;
    }

    const body = playerBodyRef.current;
    const kaelGroup = kaelGroupRef.current;
    if (!body || !kaelGroup || !isBodyAlive(body)) return;

    // Localized bounded impact emphasis: keeps physics, camera, input, enemy AI & VFX running smoothly
    if (sim.hitEmphasisTimer > 0) {
      sim.hitEmphasisTimer = Math.max(0, sim.hitEmphasisTimer - dt);
      kaelRigStateRef.current.hitStopActive = sim.hitEmphasisTimer > 0;
    } else {
      kaelRigStateRef.current.hitStopActive = false;
    }

    if (q.replayCinematicId) {
      const cineToPlay = q.replayCinematicId;
      q.replayCinematicId = null;
      startCinematic(cineToPlay);
    }

    if (sim.abyssChoiceOpen && q.pickAbyssIdx >= 0 && q.pickAbyssIdx < 3) {
      const picked = sim.abyssChoices[q.pickAbyssIdx];
      q.pickAbyssIdx = -1;
      if (picked) {
        sim.activeAbyssUpgrades.push(picked.id);
        sim.abyssChoiceOpen = false;
        sim.hudSyncTimer = 0;
        gameAudio.playPowerupChime();
        spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, picked.name, picked.accent);

        if (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') {
          sim.hp = Math.min(sim.maxHp, sim.hp + 45);
          if (sim.missionStage === 'EXPEDITION_HUNT') {
            sim.missionStage = 'EXPEDITION_ANOMALY';
            const anomaly = buildAnomalyEncounter(
              sim.expeditionDirector,
              gameplayRngRef.current,
            );
            sim.expeditionAnomalyLabel = anomaly.label;
            pruneObsoletePendingSpawns('EXPEDITION_ANOMALY', anomaly.encounterId);
            spawnEnemiesBatch(
              anomaly.specs.map((sp) => ({
                ...sp,
                stageTag: 'EXPEDITION_ANOMALY',
              })),
            );
            setDialogue(
              'SORROW',
              'Determined',
              `Regional Anomaly: ${anomaly.label}! Defeat the anomaly guardians near the Sanctuary to awaken The Shattered Seraph.`,
              4.0,
            );
          } else if (sim.missionStage === 'EXPEDITION_ANOMALY') {
            sim.missionStage = 'EXPEDITION_BOSS';
            // Calmly clear distant ambient roamers so the Guardian clash is focused & readable
            dissolveEnemies((e) => e.role !== 'GUARDIAN');
            const guardian = buildGuardianEncounter(sim.expeditionDirector);
            bossRecoveryCountRef.current = 0;
            pruneObsoletePendingSpawns('EXPEDITION_BOSS', guardian.encounterId);
            spawnEnemiesBatch(
              guardian.specs.map((sp) => ({
                ...sp,
                stageTag: 'EXPEDITION_BOSS',
              })),
            );
            if (!sim.playedCines.has('SERAPH_INTRO')) {
              sim.playedCines.add('SERAPH_INTRO');
              startCinematic('SERAPH_INTRO');
            } else {
              setDialogue(
                'BOSS',
                'Grief',
                'Guardian Awakened — The Shattered Seraph descends upon the Celestial Sanctuary!',
                4.2,
              );
            }
          }
        } else if (mode === 'ECHO_OUTBREAK') {
          sim.outbreakWave += 1;
          sim.hp = Math.min(sim.maxHp, sim.hp + 45);
          if (sim.outbreakWave === 2) {
            launchTrackedEncounter('OUTBREAK_ACTIVE', [
              {kind: 'SHARDHOUND', x: -6, z: -12, role: 'OBJECTIVE'},
              {kind: 'WRAITH', x: 6, z: -12, role: 'OBJECTIVE'},
              {kind: 'LAMENT', x: 0, z: -16, role: 'OBJECTIVE'},
            ]);
            setDialogue('RAGE', 'Intense', 'Echo Outbreak Wave 2/4!', 2.8);
          } else if (sim.outbreakWave === 3) {
            launchTrackedEncounter('OUTBREAK_ACTIVE', [
              {kind: 'SENTINEL', x: -5, z: -12, role: 'OBJECTIVE'},
              {kind: 'RAVAGER', x: 5, z: -14, role: 'OBJECTIVE'},
              {kind: 'BLOOM', x: 0, z: -10, role: 'OBJECTIVE'},
            ]);
            setDialogue('RAGE', 'Furious', 'Echo Outbreak Wave 3/4 — Elite Ravager!', 3.0);
          } else {
            launchTrackedEncounter('OUTBREAK_ACTIVE', [
              {kind: 'RAVAGER', x: -5, z: -14, role: 'OBJECTIVE'},
              {kind: 'RAVAGER', x: 5, z: -14, role: 'OBJECTIVE'},
              {kind: 'LAMENT', x: 0, z: -17, role: 'OBJECTIVE'},
              {kind: 'BLOOM', x: -7, z: -9, role: 'OBJECTIVE'},
            ]);
            setDialogue('SORROW', 'Determined', 'Final Wave 4/4 — Hold nothing back!', 3.2);
          }
        } else {
          sim.abyssRoom += 1;
          if (sim.abyssRoom === 2) {
            launchTrackedEncounter('ABYSS_ROOM', [
              {kind: 'RAVAGER', x: 0, z: -13, role: 'OBJECTIVE'},
              {kind: 'SHARDHOUND', x: -5, z: -10, role: 'OBJECTIVE'},
              {kind: 'BLOOM', x: 5, z: -14, role: 'OBJECTIVE'},
            ]);
            setDialogue('RAGE', 'Angry', 'Abyss Room 2/4 — Elite Ravager ahead!', 3.0);
          } else if (sim.abyssRoom === 3) {
            sim.hp = Math.min(sim.maxHp, sim.hp + 55);
            launchTrackedEncounter('ABYSS_ROOM', [
              {kind: 'SENTINEL', x: -4, z: -12, role: 'OBJECTIVE'},
              {kind: 'SENTINEL', x: 4, z: -12, role: 'OBJECTIVE'},
              {kind: 'WRAITH', x: 0, z: -16, role: 'OBJECTIVE'},
            ]);
            setDialogue('SORROW', 'Calm', 'Abyss Room 3/4 — Twin Sentinels guarding the shrine.', 3.2);
          } else if (sim.abyssRoom >= 4) {
            launchTrackedEncounter('ABYSS_ROOM', [
              {kind: 'MOURNING_KING', x: 0, z: -13, role: 'GUARDIAN'},
            ]);
            setDialogue('BOSS', 'Grief', 'Final Abyss Chamber — Face the Mourning Echo!', 3.6);
          }
        }
      }
    }

    const u1 =
      (Boolean(input?.actions.upgrade1) && !sim.prevUpg1) || Boolean(jp?.upgrade1);
    const u2 =
      (Boolean(input?.actions.upgrade2) && !sim.prevUpg2) || Boolean(jp?.upgrade2);
    const u3 =
      (Boolean(input?.actions.upgrade3) && !sim.prevUpg3) || Boolean(jp?.upgrade3);
    sim.prevUpg1 = Boolean(input?.actions.upgrade1);
    sim.prevUpg2 = Boolean(input?.actions.upgrade2);
    sim.prevUpg3 = Boolean(input?.actions.upgrade3);

    if ((q.upgradeAttack > 0 || u1) && sim.upgradePoints > 0) {
      q.upgradeAttack = 0;
      sim.upgradePoints -= 1;
      sim.attackTier += 1;
      gameAudio.playPowerupChime();
      spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'ATK UP!', '#fb7185');
    } else q.upgradeAttack = 0;

    if ((q.upgradeAbility > 0 || u2) && sim.upgradePoints > 0) {
      q.upgradeAbility = 0;
      sim.upgradePoints -= 1;
      sim.abilityTier += 1;
      gameAudio.playPowerupChime();
      spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'SKILL UP!', '#38bdf8');
    } else q.upgradeAbility = 0;

    if ((q.upgradeVitality > 0 || u3) && sim.upgradePoints > 0) {
      q.upgradeVitality = 0;
      sim.upgradePoints -= 1;
      sim.vitalityTier += 1;
      sim.maxHp += 30;
      sim.hp = Math.min(sim.maxHp, sim.hp + 50);
      gameAudio.playPotionGulp();
      spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'HP UP!', '#34d399');
    } else q.upgradeVitality = 0;

    const simTimersActive =
      !sim.activeCinematicId && !sim.abyssChoiceOpen && !sim.expeditionRiskOffer;

    // Handle Guide / Resonance Trail commands immediately even before periodic HUD sync
    const navCtrl = navControlRef.current;
    if (q.setHqNavTarget !== null) {
      navCtrl.hqTargetId = q.setHqNavTarget;
      navCtrl.customTarget = null;
      q.setHqNavTarget = null;
      navRouteCacheRef.current?.clear();
      sim.hudSyncTimer = 0;
    }
    if (q.setCustomNavTarget !== undefined) {
      navCtrl.customTarget = q.setCustomNavTarget;
      if (q.setCustomNavTarget) {
        navCtrl.guidanceActive = true;
        navCtrl.activationSeq += 1;
      }
      q.setCustomNavTarget = undefined;
      navRouteCacheRef.current?.clear();
      sim.hudSyncTimer = 0;
    }
    if (q.setGuidanceActive !== -1) {
      const nextAct = q.setGuidanceActive === 1;
      if (nextAct && !navCtrl.guidanceActive) navCtrl.activationSeq += 1;
      navCtrl.guidanceActive = nextAct;
      q.setGuidanceActive = -1;
      navCtrl.stuckHintVisible = false;
      navCtrl.lastProgressClock = sim.combatClock;
      sim.hudSyncTimer = 0;
    }
    if (q.dismissStuckHint > 0) {
      q.dismissStuckHint = 0;
      navCtrl.stuckHintVisible = false;
      navCtrl.stuckCooldownUntil = sim.combatClock + 75;
      sim.hudSyncTimer = 0;
    }
    if (
      navCtrl.customTarget &&
      Math.hypot(
        sim.pos.x - navCtrl.customTarget.pos[0],
        sim.pos.z - navCtrl.customTarget.pos[1],
      ) < 2.3
    ) {
      const arrivedLabel = navCtrl.customTarget.label;
      navCtrl.customTarget = null;
      navRouteCacheRef.current?.clear();
      pushCombatCallout(`ARRIVED · ${arrivedLabel.toUpperCase()}`, '#62CADF', 1.4, {
        dedupeKey: 'NAV_ARRIVED',
        icon: 'trail',
      });
      sim.hudSyncTimer = 0;
    }

    const simTotalDt = timeSlice.simDt;
    if (simTimersActive && pendingMandatorySpawnsRef.current.length > 0) {
      pruneObsoletePendingSpawns(
        sim.missionStage,
        sim.expeditionDirector.activeEncounterId,
      );
      mandatoryRetryCooldownRef.current -= simTotalDt;
      if (
        mandatoryRetryCooldownRef.current <= 0 &&
        pendingMandatorySpawnsRef.current.length > 0
      ) {
        mandatoryRetryCooldownRef.current = 0.22;
        const budget = Math.min(2, pendingMandatorySpawnsRef.current.length);
        const readySpecs: SpawnSpecInput[] = [];
        const batchPendingPts: Array<readonly [number, number]> = [];
        for (let bi = 0; bi < budget; bi++) {
          const item = pendingMandatorySpawnsRef.current.shift();
          if (!item) break;
          item.attempts += 1;
          const minPlayer =
            item.attempts >= 6
              ? 1.5
              : item.attempts >= 3
                ? 2.2
                : item.spec.kind === 'MOURNING_KING'
                  ? 3.8
                  : 5.2;
          const minCreature =
            item.attempts >= 6 ? 0.1 : item.attempts >= 3 ? 0.75 : 1.75;
          const validatedPt = findValidSpawnPoint(
            item.spec.x,
            item.spec.z,
            arenaTheme,
            sim.pos.x,
            sim.pos.z,
            enemiesLogicRef.current,
            batchPendingPts,
            minPlayer,
            minCreature,
            true,
          );
          if (validatedPt) {
            batchPendingPts.push(validatedPt);
            readySpecs.push({
              ...item.spec,
              retryId: item.retryId,
              stageTag: item.stageTag,
              prevalidated: true,
              x: validatedPt[0],
              z: validatedPt[1],
            });
          } else if (item.attempts >= 12) {
            // Escalate safely to FAILED_RECOVERABLE without silently losing or clearing the encounter
            markEncounterFailedRecoverable(
              sim.expeditionDirector,
              item.spec.encounterId,
              item.spec.kind === 'MOURNING_KING',
            );
            pushCombatCallout('ENCOUNTER RECOVERY ACTIVE', '#F0C574', 2.0, {
              dedupeKey: 'SPAWN_RECOVER',
              icon: 'boss',
            });
          } else {
            // Preserve exact original retryId & accumulated attempt counter across re-queues
            pendingMandatorySpawnsRef.current.push(item);
          }
        }
        if (readySpecs.length > 0) {
          spawnEnemiesBatch(readySpecs);
        }
      }
    }
    if (simTimersActive) {
      perfMonitor.recordSimulationStep(timeSlice.substeps);
      sim.combatClock += simTotalDt;
      sim.runElapsedSec += simTotalDt;
      sim.attackCd = Math.max(0, sim.attackCd - simTotalDt);
      sim.heavyCd = Math.max(0, sim.heavyCd - simTotalDt);
      if (sim.comboSeqResetTimer > 0) {
        sim.comboSeqResetTimer = Math.max(0, sim.comboSeqResetTimer - simTotalDt);
        if (sim.comboSeqResetTimer <= 0) {
          sim.nextAttackCombo = 0;
        }
      }
      if (sim.bufferedTimer > 0) {
        sim.bufferedTimer = Math.max(0, sim.bufferedTimer - simTotalDt);
        if (sim.bufferedTimer <= 0) sim.bufferedInput = null;
      }
      sim.dashCd = Math.max(0, sim.dashCd - simTotalDt);
      sim.dashActive = Math.max(0, sim.dashActive - simTotalDt);
      sim.dashStrikeWindowLeft = Math.max(0, sim.dashStrikeWindowLeft - simTotalDt);
      sim.specialCd = Math.max(0, sim.specialCd - simTotalDt);
      sim.ultCd = Math.max(0, sim.ultCd - simTotalDt);
      sim.switchCd = Math.max(0, sim.switchCd - simTotalDt);
      sim.soulEchoCd = Math.max(0, sim.soulEchoCd - simTotalDt);
      sim.invulnTimer = Math.max(0, sim.invulnTimer - simTotalDt);
      sim.frenzyLeft = Math.max(0, sim.frenzyLeft - simTotalDt);
      sim.sanctuaryLeft = Math.max(0, sim.sanctuaryLeft - simTotalDt);
      sim.imprintSpeedBuffLeft = Math.max(0, sim.imprintSpeedBuffLeft - simTotalDt);
      if (memoryShrineCdRef.current > 0) {
        memoryShrineCdRef.current = Math.max(0, memoryShrineCdRef.current - simTotalDt);
        if (memoryShrineCdRef.current <= 0) {
          setMemoryShrineCooldown(0);
        }
      }
      sim.jumpCd = Math.max(0, sim.jumpCd - simTotalDt);
      sim.counterReadyLeft = Math.max(0, sim.counterReadyLeft - simTotalDt);
    } else if (sim.heavyCharging || sim.bufferedInput) {
      sim.heavyCharging = false;
      sim.heavyChargeTime = 0;
      sim.heavyMaxNotified = false;
      sim.bufferedInput = null;
      sim.bufferedTimer = 0;
      kaelRigStateRef.current.heavyCharging = false;
      kaelRigStateRef.current.heavyChargeRatio = 0;
    }

    sim.shake = Math.max(0, sim.shake - dt * 2.0);
    sim.ambienceTimer -= dt;
    if (sim.ambienceTimer <= 0) {
      if (mode === 'HQ') {
        sim.ambienceTimer = 4.8 + Math.random() * 4.2;
        if (sim.pos.x < -5.8 && sim.pos.z < 2.2) {
          gameAudio.playForgeCrackle();
        } else if (sim.pos.z > 6.4 && Math.abs(sim.pos.x) <= 5.5) {
          gameAudio.playGentleWaterLap();
        } else if (sim.pos.z < -7.0 && Math.abs(sim.pos.x) < 4.8) {
          gameAudio.playPortalHum();
        } else if (Math.random() < 0.62) {
          gameAudio.playVillageBirdChirp();
        } else {
          gameAudio.playAmbientWindChime();
        }
      } else {
        sim.ambienceTimer = 7.5 + Math.random() * 5;
        let anyAliveAmb = false;
        for (let ai = 0; ai < enemiesLogicRef.current.length; ai++) {
          if (enemiesLogicRef.current[ai].alive) {
            anyAliveAmb = true;
            break;
          }
        }
        if (!anyAliveAmb) {
          gameAudio.playAmbientWindChime();
        }
      }
    }
    if (sim.combatHintTimer > 0) {
      sim.combatHintTimer = Math.max(0, sim.combatHintTimer - dt);
      if (sim.combatHintTimer <= 0) sim.combatHint = '';
    }
    if (sim.combatCalloutTimer > 0) {
      sim.combatCalloutTimer = Math.max(0, sim.combatCalloutTimer - dt);
      if (sim.combatCalloutTimer <= 0) sim.combatCallout = '';
    }
    if (sim.impactFlashTimer > 0) {
      sim.impactFlashTimer = Math.max(0, sim.impactFlashTimer - dt);
      if (sim.impactFlashTimer <= 0) sim.impactFlashKind = 'NONE';
    }

    // Step active non-recursive Soul Echo apparition (paused cleanly during cinematics & blessing modals!)
    const echo = soulEchoRef.current;
    if (echo.active && simTimersActive) {
      echo.life -= simTotalDt;
      if (echo.life <= 0) {
        echo.active = false;
      } else if (echo.mode === 'RAGE') {
        echo.strikeTimer -= simTotalDt;
        if (echo.strikeTimer <= 0) {
          const afterimageOn =
            sim.activeAbyssUpgrades.includes('CRIMSON_AFTERIMAGE');
          const dailyEchoMult =
            mode === 'DAILY_CHALLENGE' ? dailySeed.mod.echoMult : 1.0;
          echo.strikeTimer = afterimageOn ? 0.52 : 0.68;
          echo.strikePulse = 1.0;
          const echoWeapon = echo.weapon ?? progression.equippedWeapon;
          const echoWProg = progression.weapons[echoWeapon];
          const echoWMult = computeWeaponUpgradeMult(
            echoWProg?.level ?? 1,
            echoWProg?.masteryRank ?? 1,
          );
          const echoDmg =
            WEAPONS[echoWeapon].baseDamage *
            0.48 *
            echoWMult *
            (1 + (sim.attackTier - 1) * 0.05) *
            (afterimageOn ? 1.35 : 1.0) *
            dailyEchoMult;
          const echoCtx = echoStrikeCtxRef.current;
          echoCtx.weapon = echoWeapon;
          if (echoWeapon === 'SPIRIT_BOW') {
            let aimX = -Math.sin(echo.rotY);
            let aimZ = -Math.cos(echo.rotY);
            let bestDist = 16;
            for (const e of enemiesLogicRef.current) {
              if (!e.alive) continue;
              const d = Math.hypot(e.x - echo.x, e.z - echo.z);
              if (d < bestDist) {
                bestDist = d;
                aimX = (e.x - echo.x) / Math.max(0.01, d);
                aimZ = (e.z - echo.z) / Math.max(0.01, d);
              }
            }
            if (
              spawnProjectile(
                true,
                echo.x + aimX * 0.7,
                1.05,
                echo.z + aimZ * 0.7,
                aimX,
                aimZ,
                32,
                echoDmg,
                0.96,
                0.42,
                0.32,
                0.42,
                false,
                echoCtx,
                'ARROW',
              )
            ) {
              gameAudio.playBowRelease(false, false);
              spawnParticles(echo.x + aimX * 0.7, 1.05, echo.z + aimZ * 0.7, 5, 0.96, 0.45, 0.34, 3.6, 0.12, 0.28);
            } else {
              echo.strikeTimer = 0.16;
            }
          } else {
            if (echoWeapon === 'GRAVITY_HAMMER') gameAudio.playHammerImpact(false);
            else if (echoWeapon === 'TWIN_BLADES') gameAudio.playTwinSlash(false);
            else if (echoWeapon === 'SCYTHE') gameAudio.playScytheWhoosh(false);
            else if (echoWeapon === 'KATANA') gameAudio.playKatanaSlash(false, false);
            else gameAudio.playGauntletImpact(false);
            const echoRad =
              echoWeapon === 'GRAVITY_HAMMER' || echoWeapon === 'SCYTHE'
                ? 4.4
                : 3.8;
            spawnShockwave(echo.x, echo.z, echoRad, 0.95, 0.38, 0.3, 0.32);
            for (const e of enemiesLogicRef.current) {
              if (!e.alive) continue;
              if (Math.hypot(e.x - echo.x, e.z - echo.z) < echoRad) {
                damageEnemy(
                  e,
                  echoDmg,
                  echoWeapon === 'GRAVITY_HAMMER' ? 1.65 : 1.15,
                  echoWeapon === 'GRAVITY_HAMMER' ? -1.8 : 2.5,
                  false,
                  0,
                  false,
                  true,
                  echoCtx,
                );
              }
            }
            damageSpecialTargets(echo.x, echo.z, echoRad, echoDmg, false, 0);
          }
        }
      } else {
        // Sorrow Azure Ward Echo gently slows/staggers encroaching foes
        for (const e of enemiesLogicRef.current) {
          if (e.alive && Math.hypot(e.x - echo.x, e.z - echo.z) < 3.8) {
            e.stunTimer = Math.max(e.stunTimer, 0.2);
          }
        }
      }
    }

    // Training Arena Sandbox Action Queue (cycles new Phase 3 creatures & classic Echoes)
    if (q.trainingSpawnWave > 0) {
      q.trainingSpawnWave = 0;
      const dojoWaveIdx = Math.floor(sim.enemySeq / 2) % 3;
      if (dojoWaveIdx === 0) {
        spawnEnemiesBatch([
          {kind: 'EMBER_FOX', x: sim.pos.x - 3.6, z: sim.pos.z - 5, isTraining: true},
          {kind: 'CRYSTAL_SCARAB', x: sim.pos.x + 3.6, z: sim.pos.z - 5, isTraining: true},
          {kind: 'DREAM_WEAVER', x: sim.pos.x, z: sim.pos.z - 8.2, isTraining: true},
        ]);
      } else if (dojoWaveIdx === 1) {
        spawnEnemiesBatch([
          {kind: 'THORN_GUARDIAN', x: sim.pos.x - 3.4, z: sim.pos.z - 6, isTraining: true},
          {kind: 'ASTRAL_SERPENT', x: sim.pos.x + 3.4, z: sim.pos.z - 6.5, isTraining: true},
        ]);
      } else {
        spawnEnemiesBatch([
          {kind: 'HOLLOW', x: sim.pos.x - 3.5, z: sim.pos.z - 5, isTraining: true},
          {kind: 'SHARDHOUND', x: sim.pos.x + 3.5, z: sim.pos.z - 5, isTraining: true},
          {kind: 'BLOOM', x: sim.pos.x, z: sim.pos.z - 8, isTraining: true},
        ]);
      }
      gameAudio.playConfirmSelect();
    }
    if (q.trainingResetResonance > 0) {
      q.trainingResetResonance = 0;
      sim.resonance = 100;
      sim.fury = 100;
      sim.resolve = 100;
      sim.dashCd = 0;
      sim.heavyCd = 0;
      sim.specialCd = 0;
      sim.ultCd = 0;
      sim.soulEchoCd = 0;
      gameAudio.playPowerupChime();
      spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'RESONANCE 100%!', '#fbbf24');
    }
    if (q.trainingToggleWeapon > 0) {
      q.trainingToggleWeapon = 0;
      onToggleWeapon();
      gameAudio.playCrispClick();
    }

    if (simTimersActive && sim.comboTimer > 0) {
      sim.comboTimer -= simTotalDt;
      if (sim.comboTimer <= 0) {
        sim.comboCount = 0;
        sim.resonanceChain = 0;
      }
    }
    if (q.advanceDialogue > 0) {
      q.advanceDialogue = 0;
      if (!sim.activeCinematicId && sim.dialogueText) {
        sim.dialogueTimer = 0.001;
      }
    }
    if (sim.dialogueTimer > 0) {
      sim.dialogueTimer -= dt;
      if (sim.dialogueTimer <= 0) {
        if (sim.dialogueQueue.length > 0) {
          const nextBeat = sim.dialogueQueue.shift()!;
          sim.dialogueSpeaker = nextBeat.speaker;
          sim.dialogueMood = nextBeat.mood;
          sim.dialogueText = nextBeat.text;
          sim.dialogueTimer = nextBeat.duration;
          sim.hudSyncTimer = 0;
        } else {
          sim.dialogueSpeaker = null;
          sim.dialogueText = '';
          sim.hudSyncTimer = 0;
        }
      }
    }

    if (simTimersActive && sim.convergenceLeft > 0) {
      sim.convergenceLeft = Math.max(0, sim.convergenceLeft - simTotalDt);
      if (sim.convergenceLeft === 0) {
        sim.personality = sim.prevPersonalityBeforeConv;
        sim.resonance = 15;
        sim.prayerElapsed = 0;
        sim.hqIdleSec = 0;
        sim.peacefulMomentTimer = 0;
        kaelRigStateRef.current.prayerElapsed = 0;
        kaelRigStateRef.current.transformTimer = 0.36;
        spawnParticles(
          sim.pos.x,
          1.1,
          sim.pos.z,
          12,
          0.86,
          0.74,
          0.48,
          3.0,
          0.12,
          0.44,
          'MOTE',
        );
        setDialogue(
          sim.personality,
          sim.personality === 'RAGE' ? 'Protective' : 'Quiet Resolve',
          sim.personality === 'RAGE'
            ? 'Back to tearing through their ranks!'
            : 'Keep breathing. Stay steady.',
          2.2,
        );
      }
    }

    kaelRigStateRef.current.attackTimer = Math.max(
      0,
      kaelRigStateRef.current.attackTimer - dt,
    );
    kaelRigStateRef.current.heavyTimer = Math.max(
      0,
      kaelRigStateRef.current.heavyTimer - dt,
    );
    kaelRigStateRef.current.hitReactTimer = Math.max(
      0,
      kaelRigStateRef.current.hitReactTimer - dt,
    );
    kaelRigStateRef.current.staggerTimer = Math.max(
      0,
      kaelRigStateRef.current.staggerTimer - dt,
    );
    kaelRigStateRef.current.ultBurstTimer = Math.max(
      0,
      kaelRigStateRef.current.ultBurstTimer - dt,
    );
    kaelRigStateRef.current.transformTimer = Math.max(
      0,
      kaelRigStateRef.current.transformTimer - dt,
    );
    kaelRigStateRef.current.landTimer = Math.max(
      0,
      kaelRigStateRef.current.landTimer - dt,
    );
    kaelRigStateRef.current.brakeTimer = Math.max(
      0,
      kaelRigStateRef.current.brakeTimer - dt,
    );
    kaelRigStateRef.current.dashTimer = sim.dashActive;
    kaelRigStateRef.current.slamTimer = Math.max(
      0,
      kaelRigStateRef.current.slamTimer - dt,
    );
    kaelRigStateRef.current.personality = sim.personality;
    sim.heavyMaxFlashTimer = Math.max(0, sim.heavyMaxFlashTimer - dt);
    kaelRigStateRef.current.frenzyActive = sim.frenzyLeft > 0;
    kaelRigStateRef.current.frenzyLeft = sim.frenzyLeft;
    kaelRigStateRef.current.sanctuaryActive = sim.sanctuaryLeft > 0;
    kaelRigStateRef.current.sanctuaryLeft = sim.sanctuaryLeft;
    kaelRigStateRef.current.convergenceActive = sim.convergenceLeft > 0;
    kaelRigStateRef.current.counterReady = sim.counterReadyLeft > 0;
    kaelRigStateRef.current.heavyMaxFlashTimer = sim.heavyMaxFlashTimer;
    kaelRigStateRef.current.quality = quality;
    kaelRigStateRef.current.lowHp = sim.hp / sim.maxHp < 0.28;
    kaelRigStateRef.current.inHq = mode === 'HQ';
    kaelRigStateRef.current.peacefulSpotActive = sim.peacefulMomentTimer > 0;
    kaelRigStateRef.current.dialogueSpeaker = sim.dialogueSpeaker;
    kaelRigStateRef.current.dialogueMood = sim.dialogueMood;

    sim.ambientEmberTimer -= dt;
    if (sim.ambientEmberTimer <= 0) {
      sim.ambientEmberTimer = quality === 'LOW' ? 0.55 : 0.24;
      spawnParticles(
        sim.pos.x + (Math.random() - 0.5) * 14,
        0.4,
        sim.pos.z + (Math.random() - 0.5) * 14,
        1,
        sim.personality === 'SORROW' ? 0.3 : 1.0,
        sim.personality === 'SORROW' ? 0.72 : 0.35,
        sim.personality === 'SORROW' ? 1.0 : 0.35,
        0.65,
        0.08,
        1.5,
      );
    }

    // Prune fully dissolved dead enemies in-place & populate zero-GC scratch lists
    const enemyArr = enemiesLogicRef.current;
    let needsPrune = false;
    for (let ei = 0; ei < enemyArr.length; ei++) {
      if (!enemyArr[ei].alive && enemyArr[ei].defeatTimer <= 0) {
        needsPrune = true;
        break;
      }
    }
    if (needsPrune) {
      const removedIds = new Set<string>();
      let writeIdx = 0;
      for (let ei = 0; ei < enemyArr.length; ei++) {
        const e = enemyArr[ei];
        if (!e.alive && e.defeatTimer <= 0) {
          removedIds.add(e.id);
          enemyRuntimeMapRef.current.delete(e.id);
        } else {
          enemyArr[writeIdx++] = e;
        }
      }
      enemyArr.length = writeIdx;
      invalidateEnemySpatialGrid();
      if (removedIds.size > 0) {
        setEnemyRenderList((prev) =>
          prev.filter((item) => !removedIds.has(item.id)),
        );
      }
    }

    _aliveEnemiesScratch.length = 0;
    _aliveObjScratch.length = 0;
    let activeBossRef: EnemyLogic | null = null;
    let rareEnemyRef: EnemyLogic | null = null;
    for (let ei = 0; ei < enemyArr.length; ei++) {
      const e = enemyArr[ei];
      if (!e.alive) continue;
      _aliveEnemiesScratch.push(e);
      if (e.role !== 'ROAMING' && e.role !== 'RARE') {
        _aliveObjScratch.push(e);
      }
      if (e.kind === 'MOURNING_KING' && !activeBossRef) {
        activeBossRef = e;
      }
      if ((e.role === 'RARE' || e.isRare) && !rareEnemyRef) {
        rareEnemyRef = e;
      }
    }
    const aliveEnemies = _aliveEnemiesScratch;
    const aliveObjectiveEnemies = _aliveObjScratch;
    if (activeBossRef && activeBossRef.encounterId) {
      activateEncounterBoss(
        sim.expeditionDirector,
        activeBossRef.encounterId,
        activeBossRef.id,
      );
    }
    if (!sim.activeCinematicId) {
      sim.stageTimer += simTimersActive ? simTotalDt : dt;
    }

    // -----------------------------------------------------------------------
    // UNIFIED IN-ENGINE CINEMATIC DIRECTOR
    // -----------------------------------------------------------------------
    if (sim.activeCinematicId) {
      sim.heavyCharging = false;
      sim.heavyChargeTime = 0;
      sim.heavyMaxNotified = false;
      sim.dashActive = 0;
      sim.velX = 0;
      sim.velZ = 0;
      sim.bufferedInput = null;
      sim.bufferedTimer = 0;
      if (sim.activeAttack) {
        sim.activeAttack = null;
        kaelRigStateRef.current.attackTimer = 0;
        kaelRigStateRef.current.attackPhase = 0;
      }
      if (sim.activeAbility) {
        sim.activeAbility.canceled = true;
        sim.activeAbility = null;
        kaelRigStateRef.current.activeAbilityId = null;
        kaelRigStateRef.current.abilityPersonality = undefined;
      }
      if (!syncedVisualRef.current.cinematicActive) {
        syncedVisualRef.current.cinematicActive = true;
        setCinematicActiveState(true);
      }
      const cineId = sim.activeCinematicId;
      const meta = CINEMATIC_CATALOG[cineId];
      sim.cinematicTime += dt;
      const st = sim.cinematicTime;

      const frame = evaluateCinematicPose(
        cineId,
        st,
        tempCinePose,
        tempCineFace,
        sim.personality,
      );

      // Drive intentional forward approach movement during cinematics when authored
      const stepDelta = frame.kaelStepForward - sim.cinePrevStep;
      sim.cinePrevStep = frame.kaelStepForward;
      const fwdVel = dt > 0.001 && Math.abs(stepDelta) > 0.0001 ? stepDelta / dt : 0;
      const moveVx = -Math.sin(sim.rotY) * fwdVel;
      const moveVz = -Math.cos(sim.rotY) * fwdVel;
      body.setLinvel(toVec3({x: moveVx, y: body.linvel().y, z: moveVz}), true);
      const tPos = body.translation();
      sim.pos.set(tPos.x, tPos.y, tPos.z);

      kaelRigStateRef.current.activeCinematicId = cineId;
      kaelRigStateRef.current.cinematicTime = st;
      kaelRigStateRef.current.cinematicWeaponVisible = frame.weaponVisible;
      kaelRigStateRef.current.moving = Math.abs(fwdVel) > 0.25;

      const cineBoss = enemiesLogicRef.current.find(
        (e) =>
          e.kind === 'MOURNING_KING' &&
          (e.alive || cineId === 'MOURNING_KING_DEFEAT'),
      );
      if (cineBoss) {
        cineBoss.rotY =
          Math.atan2(sim.pos.x - cineBoss.x, sim.pos.z - cineBoss.z) + Math.PI;
        const bossRt = enemyRuntimeMapRef.current.get(cineBoss.id);
        if (bossRt) {
          bossRt.x = cineBoss.x;
          bossRt.y = cineBoss.y;
          bossRt.z = cineBoss.z;
          bossRt.rotY = cineBoss.rotY;
          bossRt.spawnProgress = 1;
          bossRt.telegraphType = 'none';
          bossRt.telegraphProgress = 0;
          bossRt.hitFlash = Math.max(0, bossRt.hitFlash - dt);
          bossRt.armorBreakAnim =
            cineId === 'GUARDIAN_ARMOR_BREAK'
              ? Math.max(0, 0.34 - st * 0.42)
              : 0;
          if (cineId === 'MOURNING_KING_DEFEAT') {
            bossRt.alive = true;
            bossRt.defeatProgress =
              st < 4.4
                ? THREE.MathUtils.clamp(st / 1.8, 0.08, 0.3)
                : THREE.MathUtils.clamp(0.3 + ((st - 4.4) / 2.0) * 0.68, 0.3, 0.99);
          }
        }
      }

      if (cineId === 'SIGNATURE_TRANSITION') {
        const toSurvivorRot =
          mode === 'HQ'
            ? Math.PI * 1.02
            : Math.atan2(4.5 - sim.pos.x, 10.5 - sim.pos.z) + Math.PI;
        const targetRot = st < 6.2 ? Math.PI * 0.85 : toSurvivorRot;
        sim.rotY = approach(sim.rotY, targetRot, 4.5, dt);
        kaelGroup.rotation.y = sim.rotY;
      } else if (
        cineId === 'SERAPH_INTRO' ||
        cineId === 'ARCHITECT_CONFRONTATION' ||
        cineId === 'GUARDIAN_ARMOR_BREAK' ||
        cineId === 'MOURNING_KING_DEFEAT'
      ) {
        if (cineBoss) {
          const toBossRot =
            Math.atan2(cineBoss.x - sim.pos.x, cineBoss.z - sim.pos.z) + Math.PI;
          sim.rotY = approach(sim.rotY, toBossRot, 6.0, dt);
          kaelGroup.rotation.y = sim.rotY;
        }
      } else if (cineId === 'REFLECTION_INTRO' && mirrorRef.current.active) {
        const m = mirrorRef.current;
        m.rotY = Math.atan2(sim.pos.x - m.x, sim.pos.z - m.z) + Math.PI;
        const toMirRot = Math.atan2(m.x - sim.pos.x, m.z - sim.pos.z) + Math.PI;
        sim.rotY = approach(sim.rotY, toMirRot, 6.0, dt);
        kaelGroup.rotation.y = sim.rotY;
      }

      // Drive coordinated SoulEchoActor staging during manifestation exchanges & Convergence!
      const echoSlot = soulEchoRef.current;
      if (frame.echoPartner.active) {
        sim.cineEchoActive = true;
        const rightX = Math.cos(sim.rotY);
        const rightZ = -Math.sin(sim.rotY);
        const fwdX = -Math.sin(sim.rotY);
        const fwdZ = -Math.cos(sim.rotY);
        echoSlot.active = true;
        echoSlot.mode = frame.echoPartner.mode;
        echoSlot.weapon = progression.equippedWeapon;
        echoSlot.x =
          sim.pos.x +
          rightX * frame.echoPartner.sideOffset +
          fwdX * frame.echoPartner.fwdOffset;
        echoSlot.z =
          sim.pos.z +
          rightZ * frame.echoPartner.sideOffset +
          fwdZ * frame.echoPartner.fwdOffset;
        echoSlot.rotY = sim.rotY + frame.echoPartner.rotOffset;
        echoSlot.life = 1.2;
        echoSlot.maxLife = 1.6;
        echoSlot.strikePulse = frame.echoPartner.strikePulse;
      } else if (sim.cineEchoActive) {
        sim.cineEchoActive = false;
        echoSlot.active = false;
        echoSlot.life = 0;
      }

      sim.cinematicCueStage = triggerCinematicAudioCue(
        cineId,
        st,
        sim.cinematicCueStage,
        onDuckMusic,
        (r, g, b, count) =>
          spawnParticles(sim.pos.x, 1.15, sim.pos.z, count, r, g, b, 2.5, 0.14, 1.0),
      );

      sim.dialogueSpeaker = frame.speaker;
      sim.dialogueMood = frame.mood;
      sim.dialogueText = frame.subtitle;
      sim.dialogueTimer = frame.subtitle ? 0.35 : 0;
      sim.cinematicTitle = meta.title;
      sim.cinematicBeat = frame.beat;

      // Resolve camera focus target cleanly (SKY / BOSS / MIRROR / MIDPOINT / KAEL)
      let focusX = sim.pos.x;
      let focusZ = sim.pos.z;
      let focusYaw = sim.rotY + frame.camYawOffset;
      if (frame.camFocusMode === 'SKY') {
        focusX = sim.pos.x - Math.sin(sim.rotY) * 2.4;
        focusZ = sim.pos.z - Math.cos(sim.rotY) * 2.4;
      } else if (frame.camFocusMode === 'BOSS') {
        if (cineBoss) {
          focusX = cineBoss.x;
          focusZ = cineBoss.z;
          focusYaw = cineBoss.rotY + frame.camYawOffset;
        }
      } else if (frame.camFocusMode === 'MIRROR' && mirrorRef.current.active) {
        focusX = mirrorRef.current.x;
        focusZ = mirrorRef.current.z;
        focusYaw = mirrorRef.current.rotY + frame.camYawOffset;
      } else if (frame.camFocusMode === 'MIDPOINT' && echoSlot.active) {
        focusX = (sim.pos.x + echoSlot.x) * 0.5;
        focusZ = (sim.pos.z + echoSlot.z) * 0.5;
      }

      const zoomIn = Math.min(1, st / 0.72);
      const zoomOut =
        st > meta.duration - 0.85
          ? Math.max(0, (meta.duration - st) / 0.85)
          : 1;
      const blend = zoomIn * zoomOut;
      const closeX = focusX - Math.sin(focusYaw) * frame.camDist;
      const closeZ = focusZ - Math.cos(focusYaw) * frame.camDist;
      const isoX = sim.pos.x + getConfig('cameraX');
      const isoY = getConfig('cameraY');
      const isoZ = sim.pos.z + getConfig('cameraZ');

      camLookAt.set(
        THREE.MathUtils.lerp(sim.pos.x, focusX, blend),
        THREE.MathUtils.lerp(0.95, frame.camLookY, blend),
        THREE.MathUtils.lerp(sim.pos.z, focusZ, blend),
      );
      cineFocusPosRef.current.copy(camLookAt);

      camDesired.set(
        THREE.MathUtils.lerp(isoX, closeX, blend),
        THREE.MathUtils.lerp(isoY, frame.camHeight, blend),
        THREE.MathUtils.lerp(isoZ, closeZ, blend),
      );
      clampCinematicCameraPosition(camDesired, arenaTheme);
      resolveSafeCinematicCameraPosition(
        camera.position,
        camDesired,
        camLookAt,
        arenaTheme,
        camSafeDesired,
      );
      camSafeNext.copy(camera.position).lerp(camSafeDesired, Math.min(1, 7.0 * dt));
      resolveSafeCinematicCameraPosition(
        camera.position,
        camSafeNext,
        camLookAt,
        arenaTheme,
        camera.position,
      );
      camera.lookAt(camLookAt);

      if (camera instanceof THREE.PerspectiveCamera) {
        const baseFov = getConfig('fov');
        const nextFov = THREE.MathUtils.lerp(baseFov, frame.camFov, blend);
        if (Math.abs(camera.fov - nextFov) > 0.15) {
          camera.fov = nextFov;
          camera.updateProjectionMatrix();
        }
      }

      const skipNow =
        (q.skipIntro > 0 && st > 0.15) ||
        (st > 0.35 && Boolean(jp?.confirm));
      q.skipIntro = 0;

      if (
        cineId === 'EMOTIONAL_HARMONY' &&
        sim.pendingConvergenceCommit &&
        (st >= 5.15 || skipNow || st >= meta.duration)
      ) {
        sim.pendingConvergenceCommit = false;
        const fragSkillMult = hasFragment(
          progression.equippedFragments,
          'SHATTERED_HOPE',
        )
          ? 1.24
          : 1.0;
        applyConvergenceActivation(
          {
            personality: 'CONVERGENCE',
            weapon: progression.equippedWeapon,
            attackExecId: sim.abilitySeq++,
          },
          fragSkillMult,
        );
      }

      if (st >= meta.duration || skipNow) {
        restoreAllRegisteredOccluders();
        onDuckMusic(false);
        if (cineId === 'MOURNING_KING_DEFEAT' && cineBoss) {
          cineBoss.defeatTimer = 0.05;
          const bossRt = enemyRuntimeMapRef.current.get(cineBoss.id);
          if (bossRt) {
            bossRt.defeatProgress = 1;
            bossRt.alive = false;
          }
        }
        kaelRigStateRef.current.activeCinematicId = null;
        kaelRigStateRef.current.cinematicWeaponVisible = false;
        sim.activeCinematicId = null;
        if (sim.cineEchoActive) {
          sim.cineEchoActive = false;
          soulEchoRef.current.active = false;
          soulEchoRef.current.life = 0;
        }
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = getConfig('fov');
          camera.updateProjectionMatrix();
        }
        if (syncedVisualRef.current.cinematicActive) {
          syncedVisualRef.current.cinematicActive = false;
          setCinematicActiveState(false);
        }
        sim.cinematicTime = 0;
        sim.cinematicTitle = '';
        sim.cinematicBeat = 'NONE';
        sim.dialogueSpeaker = null;
        sim.dialogueMood = '';
        sim.dialogueText = '';
        sim.dialogueTimer = 0;
        if (
          cineId !== 'SERAPH_INTRO' &&
          cineId !== 'REFLECTION_INTRO' &&
          cineId !== 'GUARDIAN_ARMOR_BREAK' &&
          (sim.convergenceLeft <= 0 || meta.resultPersonality === 'CONVERGENCE')
        ) {
          sim.personality = meta.resultPersonality;
          if (syncedVisualRef.current.personality !== meta.resultPersonality) {
            syncedVisualRef.current.personality = meta.resultPersonality;
            setActivePersonalityState(meta.resultPersonality);
          }
        }
        sim.switchUnlocked = true;
        gameAudio.playConfirmSelect();

        if (mode === 'STORY' && sim.missionStage === 'SIGNATURE_TRANSITION') {
          sim.missionStage = 'FRACTURE_APPROACH';
          sim.stageTimer = 0;
          if (!isStoryReplay) {
            const nxtLvl = getCampaignProgressLevel(
              storyChapterId,
              'CH1_AWAKENED',
            );
            setGameState((prev) => ({
              ...prev,
              level: Math.max(prev.level, nxtLvl),
            }));
          }
          onStoryCheckpoint(
            storyChapterId,
            'CH1_AWAKENED',
            'Awakened · Sentinel Guard',
          );
          if (civiliansRef.current[0]) {
            civiliansRef.current[0].rescued = true;
            setCivilians(civiliansRef.current.map((c) => ({...c})));
          }
          launchTrackedEncounter('FRACTURE_APPROACH', [
            {kind: 'SENTINEL', x: 0, z: -8, role: 'OBJECTIVE'},
            {kind: 'LAMENT', x: -4.5, z: -11, role: 'OBJECTIVE'},
            {kind: 'MIMIC', x: 4.5, z: -10, role: 'OBJECTIVE'},
          ]);
          const ch1Ambient = buildStoryAmbientPopulation(
            storyChapterId,
            arenaTheme,
            sim.pos.x,
            sim.pos.z,
            enemiesLogicRef.current,
            difficulty,
            gameplayRngRef.current,
          );
          if (ch1Ambient.length > 0) spawnEnemiesBatch(ch1Ambient);
          setDialogue(
            'SORROW',
            'Determined',
            'Echo Katana answers your shift [Q]—from Crimson Wrath to Silent Mercy! Strike then press [Q] for a Soul Echo.',
            4.6,
          );
        } else if (
          mode === 'STORY' &&
          cineId === 'INTERNAL_ARGUMENT' &&
          sim.missionStage === 'FRACTURE_APPROACH'
        ) {
          sim.missionStage = 'STABILIZE_FRACTURE';
          sim.stageTimer = 0;
          if (!isStoryReplay) {
            const nxtLvl = getCampaignProgressLevel(storyChapterId, 'CH1_SHRINE');
            setGameState((prev) => ({
              ...prev,
              level: Math.max(prev.level, nxtLvl),
            }));
          }
          onStoryCheckpoint(storyChapterId, 'CH1_SHRINE', 'Fractured Shrine');
          launchTrackedEncounter('STABILIZE_FRACTURE', [
            {kind: 'HOLLOW', x: -6, z: -11, role: 'OBJECTIVE'},
            {kind: 'SHARDHOUND', x: 6, z: -11, role: 'OBJECTIVE'},
            {kind: 'BLOOM', x: 0, z: -15, role: 'OBJECTIVE'},
          ]);
          setDialogue(
            'SORROW',
            'Focused',
            'Stand inside the Fractured Shrine ring to stabilize it while holding back the Echoes!',
            3.8,
          );
        } else if (
          mode === 'STORY' &&
          cineId === 'ARCHITECT_CONFRONTATION' &&
          storyScript
        ) {
          setDialogue(
            storyScript.step3Line.speaker,
            storyScript.step3Line.mood,
            storyScript.step3Line.text,
            4.4,
          );
        }
      }

      sim.hudSyncTimer -= dt;
      if (sim.hudSyncTimer <= 0 || !sim.activeCinematicId) {
        sim.hudSyncTimer = 0.06;
        const stillCine = Boolean(sim.activeCinematicId);
        publishHudSnapshot(
          {
            ...hudRef.current,
            personality: sim.personality,
            dialogueSpeaker: sim.dialogueSpeaker,
            dialogueMood: sim.dialogueMood,
            dialogueText: sim.dialogueText,
            cinematicActive: stillCine,
            cinematicLetterbox: stillCine ? meta.useLetterbox : false,
            cinematicTitle: stillCine ? meta.title : '',
            cinematicProgress: stillCine ? Math.min(1, st / meta.duration) : 0,
            cinematicBeat: stillCine ? sim.cinematicBeat : 'NONE',
          },
          !stillCine,
        );
      }
      stepParticlesAndShockwaves(
        poolsRef.current.particles,
        poolsRef.current.shockwaves,
        particleMeshRef.current,
        shockwaveMeshRef.current,
        dt,
      );
      return;
    }

    sim.cinematicBeat = 'NONE';

    if (sim.missionStage === 'ROOFTOP_OVERLOOK') {
      const rooftopDuration = 2.2;
      body.setLinvel(toVec3({x: 0, y: body.linvel().y, z: -1.8}), true);
      const tPos = body.translation();
      sim.pos.set(tPos.x, tPos.y, tPos.z);
      sim.rotY = 0;
      kaelGroup.rotation.y = 0;
      kaelRigStateRef.current.moving = true;
      kaelRigStateRef.current.speedRatio = 0.4;

      if (sim.stageTimer > 0.35 && sim.sigAudioCueStage === 0) {
        sim.sigAudioCueStage = 1;
        setDialogue(
          'RAGE',
          'Amused',
          'Another fracture tearing the sky over Lantern Crossing... Time to see what this blade can cut.',
          3.4,
        );
      }

      // Unobstructed opening overlook trajectory INSIDE the central avenue (north of Arrival Gate z=20.4),
      // starting at a heroic elevated 3/4 view over Lantern Crossing and smoothly lifting clear above the gate.
      const uRoof = Math.min(1, sim.stageTimer / rooftopDuration);
      const sRoof = uRoof * uRoof * (3 - 2 * uRoof);
      const startCamX = 2.45;
      const startCamY = 3.55;
      const startCamZ = 20.0;
      const endCamX = sim.pos.x + getConfig('cameraX');
      const endCamY = getConfig('cameraY');
      const endCamZ = Math.min(20.3, sim.pos.z + getConfig('cameraZ'));
      camLookAt.set(
        sim.pos.x,
        THREE.MathUtils.lerp(1.22, 0.98, sRoof),
        THREE.MathUtils.lerp(sim.pos.z - 0.9, sim.pos.z, sRoof),
      );
      cineFocusPosRef.current.copy(camLookAt);

      camDesired.set(
        THREE.MathUtils.lerp(startCamX, endCamX, sRoof),
        THREE.MathUtils.lerp(startCamY, endCamY, sRoof),
        THREE.MathUtils.lerp(startCamZ, endCamZ, sRoof),
      );
      resolveSafeCinematicCameraPosition(
        camera.position,
        camDesired,
        camLookAt,
        arenaTheme,
        camSafeDesired,
      );
      if (sim.stageTimer <= dt * 1.5) {
        camera.position.copy(camSafeDesired);
      } else {
        camSafeNext.copy(camera.position).lerp(camSafeDesired, Math.min(1, 6.5 * dt));
        resolveSafeCinematicCameraPosition(
          camera.position,
          camSafeNext,
          camLookAt,
          arenaTheme,
          camera.position,
        );
      }
      camera.lookAt(camLookAt);

      const skipRequested =
        q.skipIntro > 0 ||
        (sim.stageTimer > 0.25 &&
          (Boolean(input?.actions.confirm) ||
            Boolean(jp?.confirm) ||
            (touch.taps.attack ?? 0) > 0));
      q.skipIntro = 0;

      if (!sim.rooftopCompleted && (sim.stageTimer >= rooftopDuration || skipRequested)) {
        sim.rooftopCompleted = true;
        restoreAllRegisteredOccluders();
        sim.missionStage = 'DISTRICT_SKIRMISH';
        sim.stageTimer = 0;
        sim.sigAudioCueStage = 0;
        syncedVisualRef.current.cinematicActive = false;
        setCinematicActiveState(false);
        if (!isStoryReplay) {
          const lvl1 = getCampaignProgressLevel(storyChapterId, 'CH1_ARRIVAL');
          setGameState((prev) => ({
            ...prev,
            level: Math.max(prev.level, lvl1),
          }));
        }
        launchTrackedEncounter('DISTRICT_SKIRMISH', [
          {kind: 'HOLLOW', x: -3.2, z: 10.5, role: 'OBJECTIVE'},
          {kind: 'HOLLOW', x: 3.2, z: 10.5, role: 'OBJECTIVE'},
          {kind: 'SHARDHOUND', x: 0, z: 8.5, role: 'OBJECTIVE'},
        ]);
        sim.hudSyncTimer = 0;
      }
    } else if (sim.missionStage === 'EPILOGUE') {
      body.setLinvel(toVec3({x: 0, y: body.linvel().y, z: 0}), true);
      const tPos = body.translation();
      sim.pos.set(tPos.x, tPos.y, tPos.z);
      kaelRigStateRef.current.moving = false;
      kaelRigStateRef.current.victoryPose = true;

      const orbitAng = sim.stageTimer * 0.24;
      camLookAt.set(sim.pos.x, 1.18, sim.pos.z);
      cineFocusPosRef.current.copy(camLookAt);
      camDesired.set(
        sim.pos.x + Math.sin(orbitAng) * 5.8,
        3.5,
        sim.pos.z + Math.cos(orbitAng) * 5.8,
      );
      resolveSafeCinematicCameraPosition(
        camera.position,
        camDesired,
        camLookAt,
        arenaTheme,
        camSafeDesired,
      );
      camSafeNext.copy(camera.position).lerp(camSafeDesired, Math.min(1, 3.6 * dt));
      resolveSafeCinematicCameraPosition(
        camera.position,
        camSafeNext,
        camLookAt,
        arenaTheme,
        camera.position,
      );
      camera.lookAt(camLookAt);

      if (mode === 'STORY' && storyScript) {
        const lines = storyScript.epilogueLines;
        const stepSec = 2.7;
        const targetIdx = Math.min(
          lines.length - 1,
          Math.floor(sim.stageTimer / stepSec),
        );
        if (sim.epilogueCueStage <= targetIdx && lines[targetIdx]) {
          sim.epilogueCueStage = targetIdx + 1;
          const beat = lines[targetIdx];
          if (
            beat.speaker === 'RAGE' ||
            beat.speaker === 'SORROW' ||
            beat.speaker === 'CONVERGENCE'
          ) {
            sim.personality = beat.speaker;
          }
          setDialogue(beat.speaker, beat.mood, beat.text, stepSec + 0.3);
        }
      } else if (mode === 'STORY') {
        if (sim.epilogueCueStage === 0) {
          sim.epilogueCueStage = 1;
          setDialogue(
            'BOSS',
            'Memory',
            '...Kael... the Architect’s seal... don’t let them rewrite the sky...',
            2.4,
          );
        } else if (sim.stageTimer > 2.4 && sim.epilogueCueStage === 1) {
          sim.epilogueCueStage = 2;
          sim.personality = 'RAGE';
          setDialogue(
            'RAGE',
            'Guarded',
            'We could have gone straight through.',
            2.0,
          );
        } else if (sim.stageTimer > 4.4 && sim.epilogueCueStage === 2) {
          sim.epilogueCueStage = 3;
          sim.personality = 'SORROW';
          setDialogue('SORROW', 'Gentle', 'And left someone behind?', 1.9);
        } else if (sim.stageTimer > 6.3 && sim.epilogueCueStage === 3) {
          sim.epilogueCueStage = 4;
          sim.personality = 'RAGE';
          setDialogue('RAGE', 'Protective', "...I didn't say we should.", 2.2);
        }
      } else {
        if (sim.epilogueCueStage === 0) {
          sim.epilogueCueStage = 1;
          setDialogue(
            'BOSS',
            'Memory',
            '...The fracture grows quiet... Carry what remains back to Warden Haven.',
            2.8,
          );
        } else if (sim.stageTimer > 2.8 && sim.epilogueCueStage === 1) {
          sim.epilogueCueStage = 2;
          triggerKaelContextualDialogue(sim.personality, 'VICTORY', 2.6);
        }
      }

      const epilogueDur =
        mode === 'STORY' && storyScript
          ? storyScript.epilogueLines.length * 2.7 + 0.4
          : mode === 'STORY'
            ? 8.4
            : 5.0;
      const skipEpilogue =
        (q.skipIntro > 0 && sim.stageTimer > 0.15) ||
        (sim.stageTimer > 0.45 && Boolean(jp?.confirm));
      q.skipIntro = 0;

      if (sim.stageTimer >= epilogueDur || skipEpilogue) {
        sim.runEnded = true;
        if (mode === 'STORY' && storyScript?.firstClearJournal) {
          if (!isStoryReplay) onUnlockJournal(storyScript.firstClearJournal);
        } else {
          onUnlockJournal('RELEASED_FROM_GRIEF');
        }
        if (mode === 'STORY') {
          onStoryObjectiveCompleted?.(
            storyChapterId,
            'STEP3',
            `${storyChapterDef.shortTitle}: Sanctuary Climax`,
          );
          if (storyChapterId === 'CH6_CONVERGENCE') {
            onBossDefeated('ARCHITECT');
          } else if (storyChapterId === 'CH1_WORLD_BROKE') {
            onBossDefeated('SHATTERED_SERAPH');
          }
          onStoryCleared(storyChapterId);
        }
        if (mode === 'TITAN_RAID' || mode === 'THE_ABYSS') {
          onBossDefeated('SHATTERED_SERAPH');
        }
        const storyRewardBase = isStoryReplay
          ? storyChapterDef.replayShards
          : storyChapterDef.firstClearShards;
        onGrantShards(
          Math.round(
            (mode === 'TITAN_RAID' ? 240 : storyRewardBase) *
              diffConf.rewardMult,
          ),
        );
        sim.combatScore += Math.round(1200 * diffConf.rewardMult);
        publishHudSnapshot(
          {...hudRef.current, combatScore: sim.combatScore},
          true,
        );
        onMissionVictory?.(mode, sim.combatScore, {
          arenaTheme,
          difficulty,
          isStoryReplay,
        });
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
        }));
        return;
      }
    } else {
      kaelRigStateRef.current.activeCinematicId = null;
      kaelRigStateRef.current.victoryPose = false;

      const activeEncId = sim.expeditionDirector.activeEncounterId;
      const activeEncPending = countPendingForEncounter(activeEncId);
      const activeEncCleared = isRequiredEncounterCleared(
        enemiesLogicRef.current,
        sim.expeditionDirector,
        activeEncId,
        activeEncPending,
      );

      // Recoverable boss/encounter safety net: if a mandatory encounter entered FAILED_RECOVERABLE
      // OR its boss vanished while ACTIVE without DEFEATED, cleanly respawn at a validated Sanctuary point
      // (NEVER treat a missing/failed boss spawn as DEFEATED or award premature victory!).
      const activeRec = activeEncId
        ? sim.expeditionDirector.encounterLedger.get(activeEncId)
        : undefined;
      if (
        activeRec &&
        !activeRec.sealed &&
        activeRec.hasBoss &&
        activeRec.bossStatus !== 'DEFEATED' &&
        (activeRec.bossStatus === 'FAILED_RECOVERABLE' ||
          ((activeRec.bossStatus === 'SPAWNED' || activeRec.bossStatus === 'ACTIVE') &&
            !activeBossRef &&
            activeEncPending === 0))
      ) {
        if (bossRecoveryCountRef.current < 3) {
          bossRecoveryCountRef.current += 1;
          markEncounterFailedRecoverable(
            sim.expeditionDirector,
            activeRec.encounterId,
            true,
          );
          const safeBossPt = findValidSpawnPoint(
            0,
            -11,
            arenaTheme,
            sim.pos.x,
            sim.pos.z,
            enemiesLogicRef.current,
            undefined,
            1.6,
            0.1,
            true,
          );
          if (safeBossPt) {
            spawnEnemiesBatch([
              {
                kind: 'MOURNING_KING',
                x: safeBossPt[0],
                z: safeBossPt[1],
                role: 'GUARDIAN',
                encounterId: activeRec.encounterId,
                stageTag: sim.missionStage,
                prevalidated: true,
              },
            ]);
          }
        }
      }

      if (
        mode === 'STORY' &&
        sim.missionStage === 'DISTRICT_SKIRMISH' &&
        activeEncCleared
      ) {
        onStoryObjectiveCompleted?.(
          storyChapterId,
          'STEP1',
          `${storyChapterDef.shortTitle}: District Skirmish`,
        );
        sealEncounter(sim.expeditionDirector, activeEncId);
        pruneObsoletePendingSpawns('SIGNATURE_TRANSITION', null);
        sim.missionStage = 'SIGNATURE_TRANSITION';
        sim.activeCinematicId = 'SIGNATURE_TRANSITION';
        sim.cinematicTime = 0;
        sim.cinematicCueStage = 0;
        return;
      }

      if (
        mode === 'STORY' &&
        sim.missionStage === 'FRACTURE_APPROACH' &&
        activeEncCleared
      ) {
        onStoryObjectiveCompleted?.(
          storyChapterId,
          'STEP2',
          `${storyChapterDef.shortTitle}: Sentinel Guard`,
        );
        sealEncounter(sim.expeditionDirector, activeEncId);
        pruneObsoletePendingSpawns('STABILIZE_FRACTURE', null);
        sim.activeCinematicId = 'INTERNAL_ARGUMENT';
        sim.cinematicTime = 0;
        sim.cinematicCueStage = 0;
        return;
      }

      if (mode === 'STORY' && sim.missionStage === 'STABILIZE_FRACTURE') {
        const distToFracture = Math.hypot(sim.pos.x - 0, sim.pos.z - -6);
        if (distToFracture < 5.2) {
          sim.fractureStabilize = Math.min(1, sim.fractureStabilize + simTotalDt * 0.16);
        }
        if (sim.fractureStabilize >= 1) {
          // Dissolve distant ambient roamers cleanly so the Sanctuary boss fight stays focused
          dissolveEnemies((e) => e.role === 'ROAMING' || e.role === 'RARE');
          sim.missionStage = 'BOSS_ENCOUNTER';
          sim.stageTimer = 0;
          if (!isStoryReplay) {
            const nxtLvl = getCampaignProgressLevel(
              storyChapterId,
              'CH1_GUARDIAN',
            );
            setGameState((prev) => ({
              ...prev,
              level: Math.max(prev.level, nxtLvl),
            }));
          }
          onStoryCheckpoint(
            storyChapterId,
            'CH1_GUARDIAN',
            'Sanctuary · The Shattered Seraph',
          );
          launchTrackedEncounter('BOSS_ENCOUNTER', [
            {kind: 'MOURNING_KING', x: 0, z: -11, role: 'GUARDIAN'},
          ]);
          gameAudio.playChiptuneExplosion();
          if (cameraShakeOn) sim.shake = 0.45;
          if (!sim.playedCines.has('SERAPH_INTRO')) {
            sim.playedCines.add('SERAPH_INTRO');
            startCinematic('SERAPH_INTRO');
          } else {
            setDialogue(
              'BOSS',
              'Awakened',
              '...You came back, Kael... Let The Shattered Seraph weigh your sorrow!',
              4.2,
            );
          }
        }
      }

      // Shared Data-Driven Campaign State Machine for Chapters 2–6 (STORY_STEP_1 -> STORY_STEP_2 -> STORY_STEP_3 -> EPILOGUE)
      // Uses authoritative EncounterLedger so pending mandatory spawns & ambient wildlife are strictly handled!
      if (mode === 'STORY' && storyScript) {
        if (
          sim.missionStage === 'STORY_STEP_1' &&
          activeEncCleared
        ) {
          onStoryObjectiveCompleted?.(
            storyChapterId,
            'STEP1',
            `${storyChapterDef.shortTitle}: Vanguard Cleared`,
          );
          sealEncounter(sim.expeditionDirector, activeEncId);
          sim.missionStage = 'STORY_STEP_2';
          sim.stageTimer = 0;
          sim.fractureStabilize = 0;
          sim.hp = Math.min(sim.maxHp, sim.hp + 45);
          const cp2 = storyChapterDef.checkpoints[1];
          if (cp2) {
            if (!isStoryReplay) {
              const nxtLvl = getCampaignProgressLevel(storyChapterId, cp2.id);
              setGameState((prev) => ({
                ...prev,
                level: Math.max(prev.level, nxtLvl),
              }));
            }
            onStoryCheckpoint(storyChapterId, cp2.id, cp2.label);
          }
          launchTrackedEncounter(
            'STORY_STEP_2',
            storyScript.step2Wave.map((w) => ({
              ...w,
              role: 'OBJECTIVE' as CreatureRole,
            })),
          );
          if (storyScript.step2Beacons && storyScript.step2Beacons.length > 0) {
            const visuals: StoryBeaconVisual[] = storyScript.step2Beacons.map(
              (b) => ({
                id: b.id,
                x: b.x,
                z: b.z,
                label: b.label,
                activated: false,
                color: b.color,
              }),
            );
            storyBeaconsRef.current = visuals;
            setStoryBeacons(visuals);
          }
          if (
            storyChapterId === 'CH3_CITY_NEVER_WOKE' &&
            !sim.playedCines.has('RAGE_PROTECTS')
          ) {
            sim.playedCines.add('RAGE_PROTECTS');
            startCinematic('RAGE_PROTECTS');
            return;
          }
          if (
            storyChapterId === 'CH5_LAST_PROMISE' &&
            !sim.playedCines.has('SORROW_RESOLVE')
          ) {
            sim.playedCines.add('SORROW_RESOLVE');
            startCinematic('SORROW_RESOLVE');
            return;
          }
          if (storyChapterId === 'CH6_CONVERGENCE') {
            sim.resonance = 100;
            if (!sim.playedCines.has('EMOTIONAL_HARMONY')) {
              sim.playedCines.add('EMOTIONAL_HARMONY');
              sim.pendingConvergenceCommit = true;
              startCinematic('EMOTIONAL_HARMONY');
              return;
            }
          }
          setDialogue(
            storyScript.step2Line.speaker,
            storyScript.step2Line.mood,
            storyScript.step2Line.text,
            4.5,
          );
        } else if (sim.missionStage === 'STORY_STEP_2') {
          let step2Done = false;
          if (storyScript.step2Kind === 'BEACONS') {
            const allLit =
              storyBeaconsRef.current.length > 0 &&
              storyBeaconsRef.current.every((b) => b.activated);
            step2Done = allLit && activeEncCleared;
          } else if (storyScript.step2Kind === 'RESCUE_CIVILIANS') {
            const allSaved =
              civiliansRef.current.length > 0 &&
              civiliansRef.current.every((c) => c.rescued);
            step2Done = allSaved && activeEncCleared;
          } else if (storyScript.step2Kind === 'REACH_MIRA') {
            const miraReached =
              storyBeaconsRef.current.length > 0 &&
              storyBeaconsRef.current.every((b) => b.activated);
            step2Done = miraReached && activeEncCleared;
          } else if (storyScript.step2Kind === 'SHRINE_CONVERGENCE') {
            if (Math.hypot(sim.pos.x - 0, sim.pos.z - -6) < 5.4) {
              sim.fractureStabilize = Math.min(
                1,
                sim.fractureStabilize + simTotalDt * 0.2,
              );
            }
            step2Done = sim.fractureStabilize >= 1 && activeEncCleared;
          }

          if (step2Done) {
            onStoryObjectiveCompleted?.(
              storyChapterId,
              'STEP2',
              `${storyChapterDef.shortTitle}: Memory Objective`,
            );
            sealEncounter(sim.expeditionDirector, activeEncId);
            sim.missionStage = 'STORY_STEP_3';
            sim.stageTimer = 0;
            sim.fractureStabilize = 0;
            sim.hp = Math.min(sim.maxHp, sim.hp + 55);
            storyBeaconsRef.current = [];
            setStoryBeacons([]);
            if (
              storyScript.step3Kind === 'MIRROR_REFLECTION' ||
              storyScript.step3Kind === 'ARCHITECT_BOSS'
            ) {
              // Dissolve ambient roamers before climactic Reflection / Architect boss duels
              dissolveEnemies((e) => e.role === 'ROAMING' || e.role === 'RARE');
            }
            const cp3 = storyChapterDef.checkpoints[2];
            if (cp3) {
              if (!isStoryReplay) {
                const nxtLvl = getCampaignProgressLevel(storyChapterId, cp3.id);
                setGameState((prev) => ({
                  ...prev,
                  level: Math.max(prev.level, nxtLvl),
                }));
              }
              onStoryCheckpoint(storyChapterId, cp3.id, cp3.label);
            }
            if (storyChapterId === 'CH5_LAST_PROMISE') {
              if (!aiRosterRef.current.some((f) => f.id === 'story-ally-mira')) {
                const miraAlly = createSingleStoryAlly('MIRA', 0, -9.5);
                aiRosterRef.current = [...aiRosterRef.current, miraAlly];
                setAiRosterList([...aiRosterRef.current]);
              }
            }
        if (storyScript.step3Kind === 'MIRROR_REFLECTION') {
          pruneObsoletePendingSpawns('STORY_STEP_3', null);
          mirrorRef.current = {
            ...createInitialMirrorRuntime(encScaling.bossHpMult),
            active: true,
            x: 0,
            z: -12,
          };
              if (!sim.playedCines.has('REFLECTION_INTRO')) {
                sim.playedCines.add('REFLECTION_INTRO');
                startCinematic('REFLECTION_INTRO');
              }
            } else {
              launchTrackedEncounter(
                'STORY_STEP_3',
                storyScript.step3Wave.map((w) => ({
                  ...w,
                  role:
                    w.kind === 'MOURNING_KING'
                      ? ('GUARDIAN' as CreatureRole)
                      : ('OBJECTIVE' as CreatureRole),
                })),
              );
              if (
                storyScript.step3Beacons &&
                storyScript.step3Beacons.length > 0
              ) {
                const visuals: StoryBeaconVisual[] =
                  storyScript.step3Beacons.map((b) => ({
                    id: b.id,
                    x: b.x,
                    z: b.z,
                    label: b.label,
                    activated: false,
                    color: b.color,
                  }));
                storyBeaconsRef.current = visuals;
                setStoryBeacons(visuals);
              }
            }
            if (storyChapterId === 'CH6_CONVERGENCE') {
              sim.resonance = 100;
              sim.convergenceLeft = Math.max(sim.convergenceLeft, 18.0);
              sim.personality = 'CONVERGENCE';
              if (!sim.playedCines.has('ARCHITECT_CONFRONTATION')) {
                sim.playedCines.add('ARCHITECT_CONFRONTATION');
                startCinematic('ARCHITECT_CONFRONTATION');
              }
            }
            gameAudio.playPowerupChime();
            if (!sim.activeCinematicId) {
              setDialogue(
                storyScript.step3Line.speaker,
                storyScript.step3Line.mood,
                storyScript.step3Line.text,
                4.6,
              );
            }
          }
        } else if (sim.missionStage === 'STORY_STEP_3') {
          let step3Done = false;
          if (storyScript.step3Kind === 'SHRINE_RESTORE') {
            if (Math.hypot(sim.pos.x - 0, sim.pos.z - -6) < 5.4) {
              sim.fractureStabilize = Math.min(
                1,
                sim.fractureStabilize + simTotalDt * 0.2,
              );
            }
            step3Done = sim.fractureStabilize >= 1 && activeEncCleared;
          } else if (storyScript.step3Kind === 'ELITE_GUARD') {
            step3Done = activeEncCleared;
          } else if (storyScript.step3Kind === 'MIRROR_REFLECTION') {
            if (mirrorRef.current.active && mirrorRef.current.hp <= 0) {
              mirrorRef.current.active = false;
              onMiniBossDefeated?.('ADAPTIVE_REFLECTION');
              step3Done = true;
            }
          } else if (storyScript.step3Kind === 'COORDINATED_GATEWAYS') {
            const allGateways =
              storyBeaconsRef.current.length > 0 &&
              storyBeaconsRef.current.every((b) => b.activated);
            step3Done = allGateways && activeEncCleared;
          } else if (storyScript.step3Kind === 'ARCHITECT_BOSS') {
            step3Done =
              activeEncCleared &&
              sim.expeditionDirector.bossLifecycleStatus === 'DEFEATED';
          }

          if (step3Done) {
            sealEncounter(sim.expeditionDirector, activeEncId);
            pruneObsoletePendingSpawns('EPILOGUE', null);
            dissolveEnemies(() => true);
            storyBeaconsRef.current = [];
            setStoryBeacons([]);
            sim.missionStage = 'EPILOGUE';
            sim.stageTimer = 0;
            sim.epilogueCueStage = 0;
            gameAudio.playLevelUpStinger();
          }
        }
      }

      if (
        ((mode === 'STORY' && sim.missionStage === 'BOSS_ENCOUNTER') ||
          (mode === 'TITAN_RAID' && sim.missionStage === 'RAID_ACTIVE')) &&
        activeEncCleared &&
        sim.expeditionDirector.bossLifecycleStatus === 'DEFEATED'
      ) {
        sealEncounter(sim.expeditionDirector, activeEncId);
        pruneObsoletePendingSpawns('EPILOGUE', null);
        dissolveEnemies(() => true);
        if (!sim.playedCines.has('MOURNING_KING_DEFEAT')) {
          const defeatedSeraph = enemiesLogicRef.current.find(
            (e) => e.kind === 'MOURNING_KING',
          );
          if (defeatedSeraph) {
            defeatedSeraph.defeatTimer = 6.5;
          }
          sim.playedCines.add('MOURNING_KING_DEFEAT');
          startCinematic('MOURNING_KING_DEFEAT');
        }
        sim.missionStage = 'EPILOGUE';
        sim.stageTimer = 0;
        sim.epilogueCueStage = 0;
      }

      if (mode === 'ECHO_HUNT') {
        sim.modeTimer = Math.max(0, sim.modeTimer - simTotalDt);
        let nestsLeft = 0;
        const dList = destructiblesRef.current;
        for (let di = 0; di < dList.length; di++) {
          if (dList[di].kind === 'NEST' && !dList[di].broken) nestsLeft += 1;
        }
        if (activeEncCleared && nestsLeft === 0) {
          sealEncounter(sim.expeditionDirector, activeEncId);
          pruneObsoletePendingSpawns('VICTORY', null);
          sim.runEnded = true;
          onGrantShards(Math.round(170 * diffConf.rewardMult));
          sim.combatScore += Math.round(1100 * diffConf.rewardMult);
          publishHudSnapshot(
            {...hudRef.current, combatScore: sim.combatScore},
            true,
          );
          onMissionVictory?.(mode, sim.combatScore, {
            arenaTheme,
            difficulty,
            isStoryReplay,
          });
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
          }));
          return;
        }
        if (sim.modeTimer <= 0) {
          sim.runEnded = true;
          setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
          return;
        }
      }

      if (mode === 'CORE_RUN') {
        if (sim.carryingCore) {
          sim.corePos = [sim.pos.x, 0, sim.pos.z];
          sim.corePursuerTimer -= simTotalDt;
          if (sim.corePursuerTimer <= 0 && aliveEnemies.length < 6) {
            sim.corePursuerTimer = 5.5;
            spawnEnemiesBatch([
              {kind: 'HOLLOW', x: sim.pos.x - 6, z: sim.pos.z - 5},
              {kind: 'SHARDHOUND', x: sim.pos.x + 6, z: sim.pos.z - 5},
            ]);
          }
          if (Math.hypot(sim.pos.x - 0, sim.pos.z - 17) < 3.4) {
            sim.runEnded = true;
            onGrantShards(Math.round(185 * diffConf.rewardMult));
            sim.combatScore += Math.round(1300 * diffConf.rewardMult);
            publishHudSnapshot(
              {...hudRef.current, combatScore: sim.combatScore},
              true,
            );
            onMissionVictory?.(mode, sim.combatScore, {
              arenaTheme,
              difficulty,
              isStoryReplay,
            });
            setGameState((prev) => ({
              ...prev,
              status: 'VICTORY',
            }));
            return;
          }
        }
      }

      if (sim.expeditionRiskOffer && q.acceptExpeditionRisk > 0) {
        const choice = q.acceptExpeditionRisk;
        q.acceptExpeditionRisk = 0;
        sim.expeditionRiskOffer = false;
        if (choice === 1) {
          sim.missionStage = 'EXPEDITION_BONUS_RISK';
          sim.hp = Math.min(sim.maxHp, sim.hp + 55);
          const bonus = buildBonusRiskEncounter(sim.expeditionDirector);
          pruneObsoletePendingSpawns('EXPEDITION_BONUS_RISK', bonus.encounterId);
          spawnEnemiesBatch(
            bonus.specs.map((sp) => ({
              ...sp,
              stageTag: 'EXPEDITION_BONUS_RISK',
            })),
          );
          setDialogue(
            'RAGE',
            'Intense',
            'HIGH-RISK ENCOUNTER! Defeat the Elite Fracture Ambush for +140 Bonus Echo Shards!',
            4.0,
          );
        } else {
          sim.runEnded = true;
          const clearSec = Math.max(1, Math.round(sim.runElapsedSec));
          const bonusScore = Math.round(1450 * diffConf.rewardMult);
          sim.combatScore += bonusScore;
          const finalScore = sim.combatScore;
          if (mode === 'DAILY_CHALLENGE') {
            onDailyCompleted(clearSec, finalScore, dailySeed.dateKey);
          }
          onGrantShards(Math.round(220 * diffConf.rewardMult));
          publishHudSnapshot(
            {...hudRef.current, combatScore: sim.combatScore},
            true,
          );
          onMissionVictory?.(mode, sim.combatScore, {
            arenaTheme,
            difficulty,
            isStoryReplay,
          });
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
          }));
          return;
        }
      }

      // Centralized Living Expedition Director (also powers seeded Daily Expeditions with deterministic RNG!)
      // Strictly never spawns in HQ, during pause, cinematics, blessings, extraction choices, or ended runs!
      if (
        (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') &&
        !sim.activeCinematicId &&
        !sim.abyssChoiceOpen &&
        !sim.expeditionRiskOffer &&
        !sim.runEnded
      ) {
        const dirResult = stepExpeditionDirector(
          sim.expeditionDirector,
          enemiesLogicRef.current,
          sim.missionStage,
          sim.pos.x,
          sim.pos.z,
          quality,
          simTotalDt,
          gameplayRngRef.current,
          arenaTheme,
          expeditionBalance,
        );
        if (dirResult && dirResult.specs.length > 0) {
          spawnEnemiesBatch(dirResult.specs);
          if (dirResult.rareAnnouncement) {
            gameAudio.playRareDiscoveryChime();
            pushCombatCallout('RARE ECHO NEARBY', '#B5A0F0', 2.2, {
              dedupeKey: 'RARE_ECHO',
              detail: 'Check Minimap',
              icon: 'boss',
            });
            setDialogue('SORROW', 'Focused', dirResult.rareAnnouncement, 3.8);
          }
        }

        // Strict Role & Encounter-ID Owned Stage Completion:
        // Invalid/missing encounter IDs can NEVER complete objectives, and roaming creatures NEVER block them!
        const dir = sim.expeditionDirector;
        const pendingForEnc = countPendingForEncounter(dir.activeEncounterId);
        const huntCleared =
          sim.missionStage === 'EXPEDITION_HUNT' &&
          dir.huntKills >= dir.huntTarget;
        const anomalyCleared =
          sim.missionStage === 'EXPEDITION_ANOMALY' &&
          isRequiredEncounterCleared(
            enemiesLogicRef.current,
            dir,
            dir.activeEncounterId,
            pendingForEnc,
          );
        const guardianCleared =
          sim.missionStage === 'EXPEDITION_BOSS' &&
          dir.bossLifecycleStatus === 'DEFEATED' &&
          isRequiredEncounterCleared(
            enemiesLogicRef.current,
            dir,
            dir.activeEncounterId,
            pendingForEnc,
          );
        const bonusCleared =
          sim.missionStage === 'EXPEDITION_BONUS_RISK' &&
          isRequiredEncounterCleared(
            enemiesLogicRef.current,
            dir,
            dir.activeEncounterId,
            pendingForEnc,
          );

        if (huntCleared || anomalyCleared) {
          if (anomalyCleared) {
            sealEncounter(dir, dir.activeEncounterId);
          }
          const shuffled = shuffleWithRng(
            ABYSS_UPGRADE_POOL,
            gameplayRngRef.current,
          );
          sim.abyssChoices = shuffled.slice(0, 3);
          sim.abyssChoiceOpen = true;
          sim.hudSyncTimer = 0;
        } else if (guardianCleared) {
          sealEncounter(dir, dir.activeEncounterId);
          // Dissolve any summoned adds cleanly once The Shattered Seraph falls
          dissolveEnemies(() => true);
          triggerKaelContextualDialogue(sim.personality, 'VICTORY', 3.0);
          onBossDefeated('SHATTERED_SERAPH');
          sim.expeditionRiskOffer = true;
          sim.hudSyncTimer = 0;
        } else if (bonusCleared) {
          sealEncounter(dir, dir.activeEncounterId);
          sim.runEnded = true;
          dissolveEnemies(() => true);
          const clearSec = Math.max(1, Math.round(sim.runElapsedSec));
          sim.combatScore += Math.round(2150 * diffConf.rewardMult);
          const finalScore = sim.combatScore;
          if (mode === 'DAILY_CHALLENGE') {
            onDailyCompleted(clearSec, finalScore, dailySeed.dateKey);
          }
          onGrantShards(Math.round(360 * diffConf.rewardMult));
          publishHudSnapshot(
            {...hudRef.current, combatScore: sim.combatScore},
            true,
          );
          onMissionVictory?.(mode, sim.combatScore, {
            arenaTheme,
            difficulty,
            isStoryReplay,
          });
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
          }));
          return;
        }
      }

      if (mode === 'ECHO_OUTBREAK' && !sim.abyssChoiceOpen && activeEncCleared) {
        sealEncounter(sim.expeditionDirector, activeEncId);
        if (sim.outbreakWave >= 4) {
          pruneObsoletePendingSpawns('VICTORY', null);
          sim.runEnded = true;
          onGrantShards(Math.round(220 * diffConf.rewardMult));
          sim.combatScore += Math.round(1450 * diffConf.rewardMult);
          publishHudSnapshot(
            {...hudRef.current, combatScore: sim.combatScore},
            true,
          );
          onMissionVictory?.(mode, sim.combatScore, {
            arenaTheme,
            difficulty,
            isStoryReplay,
          });
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
          }));
          return;
        } else {
          const shuffled = shuffleWithRng(
            ABYSS_UPGRADE_POOL,
            gameplayRngRef.current,
          );
          sim.abyssChoices = shuffled.slice(0, 3);
          sim.abyssChoiceOpen = true;
          sim.hudSyncTimer = 0;
        }
      }

      if (mode === 'RIFT_RUSH') {
        sim.modeTimer = Math.max(0, sim.modeTimer - simTotalDt);
        if (sim.modeTimer <= 0) {
          sim.runEnded = true;
          setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
          return;
        }
        const gate = RIFT_GATES[sim.riftGateIdx];
        if (
          gate &&
          activeEncCleared &&
          Math.hypot(sim.pos.x - gate[0], sim.pos.z - gate[2]) < 4.2
        ) {
          if (sim.riftGateIdx >= 2) {
            sealEncounter(sim.expeditionDirector, activeEncId);
            sim.runEnded = true;
            const timeBonus = Math.round(sim.modeTimer * 12);
            onGrantShards(Math.round(180 * diffConf.rewardMult));
            sim.combatScore += Math.round((1000 + timeBonus) * diffConf.rewardMult);
            publishHudSnapshot(
              {...hudRef.current, combatScore: sim.combatScore},
              true,
            );
            onMissionVictory?.(mode, sim.combatScore, {
              arenaTheme,
              difficulty,
              isStoryReplay,
            });
            setGameState((prev) => ({
              ...prev,
              status: 'VICTORY',
            }));
            return;
          } else {
            sim.riftGateIdx += 1;
            setRiftGateIdxState(sim.riftGateIdx);
            const nextG = RIFT_GATES[sim.riftGateIdx];
            gameAudio.playPowerupChime();
            spawnFloatingNum(sim.pos.x, 2.2, sim.pos.z, 'GATE CLEARED!', '#22d3ee');
            if (sim.riftGateIdx === 1) {
              launchTrackedEncounter('RIFT_RUSH_ACTIVE', [
                {kind: 'SENTINEL', x: nextG[0] - 2, z: nextG[2], role: 'OBJECTIVE'},
                {kind: 'BLOOM', x: nextG[0] + 3, z: nextG[2] - 2, role: 'OBJECTIVE'},
              ]);
            } else {
              launchTrackedEncounter('RIFT_RUSH_ACTIVE', [
                {kind: 'RAVAGER', x: nextG[0], z: nextG[2] - 2, role: 'OBJECTIVE'},
                {kind: 'LAMENT', x: nextG[0] - 3.5, z: nextG[2], role: 'OBJECTIVE'},
              ]);
            }
          }
        }
      }

      if (mode === 'MIRROR_DUEL' && mirrorRef.current.hp <= 0) {
        mirrorRef.current.active = false;
        sim.runEnded = true;
        onMiniBossDefeated?.('ADAPTIVE_REFLECTION');
        onUnlockFragment('SILENT_TEARS');
        onGrantShards(Math.round(240 * diffConf.rewardMult));
        sim.combatScore += Math.round(1600 * diffConf.rewardMult);
        publishHudSnapshot(
          {...hudRef.current, combatScore: sim.combatScore},
          true,
        );
        onMissionVictory?.(mode, sim.combatScore, {
          arenaTheme,
          difficulty,
          isStoryReplay,
        });
        setGameState((prev) => ({
          ...prev,
          status: 'VICTORY',
        }));
        return;
      }

      if (mode === 'FRACTURE_CONTROL' || mode === 'WARDEN_CLASH') {
        if (mode === 'FRACTURE_CONTROL') {
          const zonePoints: [number, number, number][] = [
            [0, 0, 0],
            [-10, 0, -10],
            [10, 0, -10],
          ];
          const curZone = zonePoints[sim.controlZoneIdx % zonePoints.length];
          const distZ = Math.hypot(
            sim.pos.x - curZone[0],
            sim.pos.z - curZone[2],
          );
          let enemiesInZone = 0;
          for (let ei = 0; ei < aliveEnemies.length; ei++) {
            const ae = aliveEnemies[ei];
            const zdx = ae.x - curZone[0];
            const zdz = ae.z - curZone[2];
            if (zdx * zdx + zdz * zdz < 25.0) enemiesInZone += 1;
          }
          if (distZ < 5.0 && enemiesInZone === 0) {
            sim.controlZoneProg += simTotalDt * 0.25;
            sim.controlPlayerScore = Math.min(
              100,
              sim.controlPlayerScore + simTotalDt * 9.5,
            );
            if (sim.controlZoneProg >= 1) {
              sim.controlZoneProg = 0;
              sim.controlZoneIdx += 1;
              const nextZ = zonePoints[sim.controlZoneIdx % zonePoints.length];
              setControlZonePos(nextZ);
              sim.combatScore += 200;
              gameAudio.playPowerupChime();
            }
          } else if (enemiesInZone > 0) {
            sim.controlEnemyScore = Math.min(
              100,
              sim.controlEnemyScore + simTotalDt * 3.5,
            );
          }
          sim.controlWaveTimer -= simTotalDt;
          if (sim.controlWaveTimer <= 0 && aliveEnemies.length < 5) {
            sim.controlWaveTimer = 6.5;
            spawnEnemiesBatch([
              {kind: 'HOLLOW', x: curZone[0] - 6, z: curZone[2] - 5},
              {kind: 'SHARDHOUND', x: curZone[0] + 6, z: curZone[2] - 5},
            ]);
          }
        }
        if (sim.controlPlayerScore >= 100) {
          sim.runEnded = true;
          onGrantShards(Math.round(150 * diffConf.rewardMult));
          sim.combatScore += Math.round(1150 * diffConf.rewardMult);
          publishHudSnapshot(
            {...hudRef.current, combatScore: sim.combatScore},
            true,
          );
          onMissionVictory?.(mode, sim.combatScore, {
            arenaTheme,
            difficulty,
            isStoryReplay,
          });
          setGameState((prev) => ({
            ...prev,
            status: 'VICTORY',
          }));
          return;
        }
        if (sim.controlEnemyScore >= 100) {
          sim.runEnded = true;
          setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
          return;
        }
      }

      if (mode === 'THE_ABYSS' && !sim.abyssChoiceOpen && activeEncCleared) {
          if (sim.abyssRoom >= sim.abyssTotalRooms) {
            if (sim.expeditionDirector.bossLifecycleStatus === 'DEFEATED') {
              sealEncounter(sim.expeditionDirector, activeEncId);
              pruneObsoletePendingSpawns('VICTORY', null);
              dissolveEnemies(() => true);
              sim.runEnded = true;
              onBossDefeated('SHATTERED_SERAPH');
            onGrantShards(Math.round(240 * diffConf.rewardMult));
            sim.combatScore += Math.round(1500 * diffConf.rewardMult);
            publishHudSnapshot(
              {...hudRef.current, combatScore: sim.combatScore},
              true,
            );
            onMissionVictory?.(mode, sim.combatScore, {
              arenaTheme,
              difficulty,
              isStoryReplay,
            });
            setGameState((prev) => ({
              ...prev,
              status: 'VICTORY',
            }));
            return;
          }
        } else {
          sealEncounter(sim.expeditionDirector, activeEncId);
          const shuffled = shuffleWithRng(
            ABYSS_UPGRADE_POOL,
            gameplayRngRef.current,
          );
          sim.abyssChoices = shuffled.slice(0, 3);
          sim.abyssChoiceOpen = true;
          sim.hudSyncTimer = 0;
        }
      }

      if (mode === 'LAST_HOPE') {
        if (sim.shelterHp <= 0) {
          sim.runEnded = true;
          setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
          return;
        }
        let rescued = 0;
        for (let ci = 0; ci < civiliansRef.current.length; ci++) {
          if (civiliansRef.current[ci].rescued) rescued += 1;
        }
        if (rescued >= 3 && activeEncCleared) {
          if (sim.lastHopeWave === 1) {
            sim.lastHopeWave = 2;
            launchTrackedEncounter('LAST_HOPE_ACTIVE', [
              {kind: 'RAVAGER', x: -6, z: 10, targetShelter: true, role: 'OBJECTIVE'},
              {kind: 'SHARDHOUND', x: -12, z: 3, targetShelter: true, role: 'OBJECTIVE'},
              {kind: 'BLOOM', x: -7, z: 4, targetShelter: true, role: 'OBJECTIVE'},
            ]);
            setDialogue(
              'RAGE',
              'Intense',
              'All civilians evacuated! Crush the Ravager assaulting the Shelter!',
              3.6,
            );
          } else {
            sealEncounter(sim.expeditionDirector, activeEncId);
            pruneObsoletePendingSpawns('VICTORY', null);
            sim.runEnded = true;
            onGrantShards(Math.round(175 * diffConf.rewardMult));
            sim.combatScore += Math.round(1200 * diffConf.rewardMult);
            publishHudSnapshot(
              {...hudRef.current, combatScore: sim.combatScore},
              true,
            );
            onMissionVictory?.(mode, sim.combatScore, {
              arenaTheme,
              difficulty,
              isStoryReplay,
            });
            setGameState((prev) => ({
              ...prev,
              status: 'VICTORY',
            }));
            return;
          }
        }
      }

      if (sim.abyssChoiceOpen || sim.expeditionRiskOffer) {
        sim.velX = 0;
        sim.velZ = 0;
        body.setLinvel(toVec3({x: 0, y: Math.min(0, body.linvel().y), z: 0}), true);
      }

      if (!sim.abyssChoiceOpen && !sim.expeditionRiskOffer) {
        const actions = input?.actions;
        moveDir.set(0, 0, 0);
        if (actions) {
          if (actions.left) moveDir.x -= 1;
          if (actions.right) moveDir.x += 1;
          if (actions.up) moveDir.z -= 1;
          if (actions.down) moveDir.z += 1;
        }
        if (touch.stickActive) {
          const shaped = shapeStick(
            touch.stickX,
            touch.stickY,
            getConfig('touchDeadZone'),
            getConfig('touchSteerExpo'),
          );
          moveDir.x += shaped.x;
          moveDir.z += shaped.y;
        }
        if (moveDir.lengthSq() > 1) moveDir.normalize();

        const isMoving = moveDir.lengthSq() > 0.01;
        if (isMoving && sim.peacefulMomentTimer > 0) {
          sim.peacefulMomentTimer = 0;
        } else if (sim.peacefulMomentTimer > 0) {
          sim.peacefulMomentTimer = Math.max(0, sim.peacefulMomentTimer - dt);
        }
        const hqInTrainingNow =
          mode !== 'HQ' || isInHqTrainingZone(sim.pos.x, sim.pos.z);
        const anyCombatInput =
          isMoving ||
          Boolean(actions?.dash || actions?.jump || actions?.special || actions?.ultimate || actions?.switchSoul) ||
          Boolean(input?.pointer.down || input?.pointer.rightDown || touch.held.attack) ||
          Boolean(sim.activeAttack || sim.activeAbility || sim.heavyCharging);

        // Contemplative Sorrow prayer in peaceful Warden Haven areas ONLY (cancels instantaneously on any input!)
        if (mode === 'HQ' && !hqInTrainingNow && !anyCombatInput) {
          sim.hqIdleSec += simTotalDt;
          if (sim.personality === 'SORROW') {
            if (
              sim.prayerElapsed === 0 &&
              (sim.peacefulMomentTimer > 0 ||
                (!sim.hqPrayerPlayedOnce && sim.hqIdleSec > 5.5))
            ) {
              sim.prayerElapsed = 0.01;
              sim.hqPrayerPlayedOnce = true;
              sim.hqPrayerCuePlayed = false;
            } else if (sim.prayerElapsed > 0 && sim.prayerElapsed < 9.5) {
              sim.prayerElapsed += simTotalDt;
              if (!sim.hqPrayerCuePlayed && sim.prayerElapsed >= 4.4) {
                sim.hqPrayerCuePlayed = true;
                gameAudio.playTearChime();
              }
            }
          } else {
            sim.prayerElapsed = 0;
          }
        } else {
          sim.hqIdleSec = 0;
          sim.prayerElapsed = 0;
        }
        kaelRigStateRef.current.idleSec = sim.hqIdleSec;
        kaelRigStateRef.current.prayerElapsed = sim.prayerElapsed;
        const hqVillageJog =
          mode === 'HQ' && !hqInTrainingNow && Boolean(actions?.heavy)
            ? 1.24
            : 1.0;
        const baseSpeed = getConfig('playerSpeed');
        const speedMult =
          (sim.frenzyLeft > 0 ? 1.32 : 1.0) *
          (sim.convergenceLeft > 0 ? 1.25 : 1.0) *
          (sim.personality === 'RAGE' ? 1.08 : 1.0) *
          (1 +
            (hasFragment(progression.equippedFragments, 'FADING_LAUGHTER')
              ? Math.min(0.35, sim.comboCount * 0.05)
              : 0) +
            (sim.imprintSpeedBuffLeft > 0 ? 0.28 : 0)) *
          (sim.carryingCore ? 0.82 : 1.0) *
          (sim.activeAbility ? sim.activeAbility.timeline.moveSpeedMult : 1.0) *
          (sim.heavyCharging ? 0.55 : 1.0) *
          hqVillageJog;

        if (sim.dashActive > 0) {
          const dashBoost = sim.activeAbyssUpgrades.includes('PHANTOM_STEP')
            ? 3.1
            : 2.55;
          sim.velX = sim.dashDirX * baseSpeed * dashBoost;
          sim.velZ = sim.dashDirZ * baseSpeed * dashBoost;
          sim.afterimageTimer -= dt;
          if (sim.afterimageTimer <= 0) {
            sim.afterimageTimer = 0.055;
            spawnAfterimage(
              sim.pos.x,
              sim.pos.y,
              sim.pos.z,
              sim.rotY,
              sim.personality,
            );
          }
        } else {
          const targetVx = isMoving ? moveDir.x * baseSpeed * speedMult : 0;
          const targetVz = isMoving ? moveDir.z * baseSpeed * speedMult : 0;
          const rate = isMoving
            ? getConfig('steerRate')
            : getConfig('steerReturnRate');
          sim.velX = approach(sim.velX, targetVx, rate, simTotalDt);
          sim.velZ = approach(sim.velZ, targetVz, rate, simTotalDt);
        }

        const jumpKey = Boolean(actions?.jump);
        const wantJump = (jumpKey && !sim.prevJumpKey) || Boolean(jp?.jump);
        sim.prevJumpKey = jumpKey;

        const curLinvel = body.linvel();
        const tPosNow = body.translation();
        const isGrounded = tPosNow.y <= 0.16 && Math.abs(curLinvel.y) < 1.2;
        let nextVy = curLinvel.y;
        if (wantJump && isGrounded && sim.jumpCd <= 0) {
          nextVy = 7.4;
          sim.jumpCd = 0.55;
          gameAudio.playRetroJump();
        }

        body.setLinvel(toVec3({x: sim.velX, y: nextVy, z: sim.velZ}), true);
        const tPos = body.translation();
        if (
          Number.isFinite(tPos.x) &&
          Number.isFinite(tPos.y) &&
          Number.isFinite(tPos.z)
        ) {
          sim.pos.set(tPos.x, tPos.y, tPos.z);
        }

        const airborneNow = tPos.y > 0.22;
        if (sim.wasAirborne && !airborneNow) {
          kaelRigStateRef.current.landTimer = 0.18;
          gameAudio.playFootstepStone();
        }
        sim.wasAirborne = airborneNow;
        kaelRigStateRef.current.airborne = airborneNow;
        kaelRigStateRef.current.velY = nextVy;
        if (shadowCircleRef.current) {
          const hScale = Math.max(0.45, 1 - tPos.y * 0.22);
          shadowCircleRef.current.scale.set(hScale, hScale, 1);
          shadowCircleRef.current.position.y = -tPos.y + 0.042;
        }

        if (isMoving && sim.dashActive <= 0 && !airborneNow) {
          sim.footstepTimer -= dt;
          if (sim.footstepTimer <= 0) {
            sim.footstepTimer = sim.personality === 'RAGE' ? 0.27 : 0.33;
            const onDistrictBridge =
              mode !== 'HQ' &&
              Math.abs(sim.pos.x) < 2.8 &&
              Math.abs(sim.pos.z - 7) < 2.1;
            if (
              (mode === 'HQ' && isOnHqWoodenFloor(sim.pos.x, sim.pos.z)) ||
              onDistrictBridge
            ) {
              gameAudio.playFootstepWood();
            } else {
              gameAudio.playFootstepStone();
            }
          }
        }

        let hasAim = false;
        aimVec.set(-Math.sin(sim.rotY), 0, -Math.cos(sim.rotY));
        let nearestEnemy: EnemyLogic | null = null;
        let nearestDist = 17;
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          const d = Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestEnemy = e;
          }
        }

        const usingTouchAim = touch.usingTouch || assistOn;
        if (!touch.usingTouch && input?.pointer) {
          camera.updateMatrixWorld();
          rayOrigin.set(input.pointer.nx, input.pointer.ny, 0.5).unproject(camera);
          rayDir.copy(rayOrigin).sub(camera.position).normalize();
          if (Math.abs(rayDir.y) > 0.01) {
            const hitT = (0.7 - camera.position.y) / rayDir.y;
            if (hitT > 0) {
              const gx = camera.position.x + rayDir.x * hitT;
              const gz = camera.position.z + rayDir.z * hitT;
              const adx = gx - sim.pos.x;
              const adz = gz - sim.pos.z;
              if (Math.hypot(adx, adz) > 0.4) {
                aimVec.set(adx, 0, adz).normalize();
                hasAim = true;
              }
            }
          }
        }

        if ((usingTouchAim || !hasAim) && nearestEnemy) {
          const edx = nearestEnemy.x - sim.pos.x;
          const edz = nearestEnemy.z - sim.pos.z;
          if (usingTouchAim || input?.pointer.down || input?.pointer.rightDown) {
            aimVec.set(edx, 0, edz).normalize();
            hasAim = true;
          }
        }

        const wantFaceMove =
          isMoving &&
          !(input?.pointer.down || input?.pointer.rightDown || touch.held.attack);
        const faceX = wantFaceMove ? moveDir.x : aimVec.x;
        const faceZ = wantFaceMove ? moveDir.z : aimVec.z;
        let appliedTurnRate = 0;
        if (Math.hypot(faceX, faceZ) > 0.05) {
          const targetRotY = Math.atan2(faceX, faceZ) + Math.PI;
          const turn =
            THREE.MathUtils.euclideanModulo(
              targetRotY - sim.rotY + Math.PI,
              Math.PI * 2,
            ) - Math.PI;
          const maxTurn = 15 * sensitivity * simTotalDt;
          const stepTurn = THREE.MathUtils.clamp(turn, -maxTurn, maxTurn);
          sim.rotY += stepTurn;
          appliedTurnRate = stepTurn / Math.max(0.001, simTotalDt);
        }
        kaelGroup.rotation.y = sim.rotY;

        const curSpd = Math.hypot(sim.velX, sim.velZ);
        if (curSpd > 0.6) {
          sim.moveDistAccum += curSpd * simTotalDt;
          if (sim.moveDistAccum >= 2.6) {
            sim.tutorialFlags.moved = true;
            if (sim.onboardingStep === 0) sim.onboardingStep = 1;
          }
        }
        const curRatio = curSpd / baseSpeed;
        const accelDot =
          (curSpd - sim.prevSpeed) / Math.max(0.001, dt * baseSpeed);
        if (sim.wasMoving && !isMoving && sim.prevSpeed > baseSpeed * 0.55) {
          kaelRigStateRef.current.brakeTimer = 0.2;
        }
        sim.prevSpeed = curSpd;
        sim.wasMoving = isMoving;

        if (nearestEnemy) {
          const rightX = Math.cos(sim.rotY);
          const rightZ = -Math.sin(sim.rotY);
          const toEx = nearestEnemy.x - sim.pos.x;
          const toEz = nearestEnemy.z - sim.pos.z;
          const eLen = Math.hypot(toEx, toEz) || 1;
          kaelRigStateRef.current.lookOffsetX =
            (toEx * rightX + toEz * rightZ) / eLen;
        } else {
          kaelRigStateRef.current.lookOffsetX = THREE.MathUtils.clamp(
            appliedTurnRate * 0.1,
            -0.8,
            0.8,
          );
        }

        kaelRigStateRef.current.moving = isMoving;
        kaelRigStateRef.current.sprinting = speedMult > 1.15 || curRatio > 1.08;
        kaelRigStateRef.current.speedRatio = Math.min(1.35, curRatio);
        kaelRigStateRef.current.actualSpeed = curSpd;
        kaelRigStateRef.current.accelDot = accelDot;
        kaelRigStateRef.current.turnRate = appliedTurnRate;
        kaelRigStateRef.current.inCombat =
          Boolean(nearestEnemy && nearestDist < 12) || sim.comboCount > 0;

        // Contextual Encounter Entry & Peaceful Exploration Observations (never interrupts cinematics/NPCs)
        if (
          mode !== 'HQ' &&
          mode !== 'TRAINING_ARENA' &&
          nearestEnemy &&
          nearestDist < 10.5 &&
          !combatEnteredRef.current
        ) {
          combatEnteredRef.current = true;
          if (!sim.dialogueText && sim.personality !== 'CONVERGENCE') {
            triggerKaelContextualDialogue(
              sim.personality,
              'COMBAT_ENTER',
              2.8,
            );
          }
        } else if (!nearestEnemy || nearestDist > 14.5) {
          combatEnteredRef.current = false;
        }

        // Peaceful Exploration Dialogue (near flowers, during rain, near Tree of Tomorrow)
        if (
          !sim.activeCinematicId &&
          !sim.dialogueText &&
          sim.dialogueQueue.length === 0 &&
          (!nearestEnemy || nearestDist > 11.5) &&
          sim.combatClock > 3.5
        ) {
          const expCd = explorationCooldownRef.current;
          const activeSoul = sim.personality;
          if (
            mode === 'HQ' &&
            Math.hypot(sim.pos.x - 0, sim.pos.z - 1.35) < 3.4 &&
            sim.combatClock - expCd.tree > 36
          ) {
            expCd.tree = sim.combatClock;
            triggerKaelContextualDialogue(
              activeSoul === 'CONVERGENCE' ? 'SORROW' : activeSoul,
              'NEAR_TREE',
              3.4,
            );
          } else if (
            ((mode === 'HQ' && sim.pos.z > 7.4 && Math.abs(sim.pos.x) < 4.8) ||
              (mode !== 'HQ' &&
                Math.hypot(sim.pos.x - -5.6, sim.pos.z - 11.4) < 3.2)) &&
            sim.combatClock - expCd.flowers > 36
          ) {
            expCd.flowers = sim.combatClock;
            triggerKaelContextualDialogue(
              activeSoul === 'CONVERGENCE' ? 'SORROW' : activeSoul,
              'NEAR_FLOWERS',
              3.4,
            );
          } else if (
            mode !== 'HQ' &&
            arenaTheme === 'FORGOTTEN_STATION' &&
            sim.combatClock > 6.5 &&
            sim.combatClock - expCd.rain > 45
          ) {
            expCd.rain = sim.combatClock;
            triggerKaelContextualDialogue(
              activeSoul === 'CONVERGENCE' ? 'SORROW' : activeSoul,
              'DURING_RAIN',
              3.4,
            );
          }
        }

        let nearId: string | null = null;
        let nearLabel: string | null = null;
        let nearKind: string | null = null;

        if (mode === 'HQ') {
          let bestDist = Infinity;
          for (const st of HQ_STATIONS) {
            const d = Math.hypot(
              sim.pos.x - st.entrancePos[0],
              sim.pos.z - st.entrancePos[2],
            );
            if (d < st.interactRadius && d < bestDist) {
              bestDist = d;
              nearId = st.id;
              nearLabel = st.actionLabel;
              nearKind = 'HQ_STATION';
            }
          }
          for (const npc of HQ_NPCS) {
            const d = Math.hypot(
              sim.pos.x - npc.position[0],
              sim.pos.z - npc.position[2],
            );
            if (d < npc.interactRadius && d < bestDist) {
              bestDist = d;
              nearId = npc.id;
              nearLabel = npc.actionLabel;
              nearKind = 'HQ_NPC';
            }
          }
          for (const spot of HQ_PEACEFUL_SPOTS) {
            const d = Math.hypot(
              sim.pos.x - spot.position[0],
              sim.pos.z - spot.position[2],
            );
            if (d < spot.interactRadius && d < bestDist) {
              bestDist = d;
              nearId = spot.id;
              nearLabel = spot.actionLabel;
              nearKind = 'HQ_PEACEFUL';
            }
          }
        } else if (mode !== 'TRAINING_ARENA') {
          if (
            mode === 'CORE_RUN' &&
            (sim.carryingCore ||
              Math.hypot(
                sim.pos.x - sim.corePos[0],
                sim.pos.z - sim.corePos[2],
              ) < 2.8)
          ) {
            nearId = 'CORE_ARTIFACT';
            nearLabel = sim.carryingCore
              ? 'Drop Fracture Core'
              : 'Pick Up Fracture Core';
            nearKind = 'CORE_ARTIFACT';
          }
          if (
            !nearId &&
            fragmentAvailable &&
            Math.hypot(sim.pos.x - fragmentPos[0], sim.pos.z - fragmentPos[2]) < 2.8
          ) {
            nearId = 'FRAGMENT';
            nearLabel = 'Collect Memory Fragment';
            nearKind = 'FRAGMENT';
          }
          if (
            !nearId &&
            !lastFlowerRef.current &&
            Math.hypot(sim.pos.x - -5.6, sim.pos.z - 11.4) < 2.4
          ) {
            nearId = 'THE_LAST_FLOWER';
            nearLabel = 'Observe The Last Flower';
            nearKind = 'THE_LAST_FLOWER';
          }
          if (
            !nearId &&
            !keepsakeRef.current &&
            Math.hypot(sim.pos.x - 6.2, sim.pos.z - 11.2) < 2.4
          ) {
            nearId = 'LOST_KEEPSAKE';
            nearLabel = 'Return Lost Keepsake';
            nearKind = 'LOST_KEEPSAKE';
          }
          if (
            !nearId &&
            cafeAvailable &&
            Math.hypot(sim.pos.x - cafePos[0], sim.pos.z - cafePos[2]) < 2.6
          ) {
            nearId = 'CAFE_ESPRESSO';
            nearLabel = 'Drink Warden Espresso (+40 HP)';
            nearKind = 'CAFE_ESPRESSO';
          }
          if (
            !nearId &&
            (sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE') &&
            !memoryNoteCollectedRef.current &&
            Math.hypot(sim.pos.x - 14.5, sim.pos.z - 10.5) < 2.8
          ) {
            nearId = 'MEMORY_ECHO';
            nearLabel = 'View Festival Drawing Memory';
            nearKind = 'MEMORY_ECHO';
          }
          if (
            !nearId &&
            (sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE') &&
            memoryShrineCdRef.current <= 0 &&
            Math.hypot(sim.pos.x - -14.5, sim.pos.z - -11.5) < 2.8
          ) {
            nearId = 'MEMORY_SHRINE';
            nearLabel = 'Activate Memory Shrine (+45 HP)';
            nearKind = 'MEMORY_SHRINE';
          }
          if (
            !nearId &&
            hiddenArtifactAvailable &&
            Math.hypot(
              sim.pos.x - hiddenArtifactPos[0],
              sim.pos.z - hiddenArtifactPos[2],
            ) < 2.8
          ) {
            nearId = 'HIDDEN_ARTIFACT';
            nearLabel = 'Claim Hidden Shrine Artifact';
            nearKind = 'HIDDEN_ARTIFACT';
          }
          if (!nearId) {
            for (const sb of storyBeaconsRef.current) {
              if (sb.activated) continue;
              if (Math.hypot(sb.x - sim.pos.x, sb.z - sim.pos.z) < 3.1) {
                nearId = sb.id;
                nearLabel = sb.label;
                nearKind = 'STORY_BEACON';
                break;
              }
            }
          }
          if (!nearId) {
            for (const mech of mechanismsRef.current) {
              if (
                mech.cooldownLeft <= 0 &&
                Math.hypot(
                  mech.position[0] - sim.pos.x,
                  mech.position[2] - sim.pos.z,
                ) < 2.8
              ) {
                nearId = mech.id;
                nearLabel = `Activate ${mech.name}`;
                nearKind = 'MECHANISM';
                break;
              }
            }
          }
          if (!nearId && !(mode === 'STORY' && storyChapterId === 'CH1_WORLD_BROKE')) {
            for (const civ of civiliansRef.current) {
              if (civ.rescued) continue;
              if (
                Math.hypot(
                  civ.position[0] - sim.pos.x,
                  civ.position[2] - sim.pos.z,
                ) < 3.0
              ) {
                nearId = civ.id;
                nearLabel = `Rescue ${civ.name}`;
                nearKind = 'CIVILIAN';
                break;
              }
            }
          }
        }

        if (nearId !== nearInteractId) {
          setNearInteractId(nearId);
          setNearInteractLabel(nearLabel);
        }

        const interactKey = Boolean(actions?.interact);
        kaelRigStateRef.current.interacting =
          Boolean(interactKey && nearId) || sim.peacefulMomentTimer > 0;
        const interactTap =
          (interactKey && !sim.prevInteractKey) ||
          Boolean(jp?.interact) ||
          q.interact > 0;
        sim.prevInteractKey = interactKey;
        q.interact = 0;

        let consumedTouchInteract = false;
        if (
          nearId &&
          (interactTap || (touch.usingTouch && (touch.taps.attack ?? 0) > 0))
        ) {
          if (touch.usingTouch && (touch.taps.attack ?? 0) > 0) {
            touch.taps.attack = 0;
            consumedTouchInteract = true;
          }
          if (nearKind === 'HQ_STATION') {
            gameAudio.playConfirmSelect();
            onOpenHqStation(nearId);
          } else if (nearKind === 'HQ_NPC') {
            const npcId = nearId as 'REI' | 'NOVA' | 'MIRA' | 'ASH';
            const ch6Done = Boolean(
              progression.storyCampaign?.completedChapters.includes(
                'CH6_CONVERGENCE',
              ),
            );
            const lines = ch6Done
              ? HQ_EPILOGUE_BANTER[npcId]
              : HQ_NPC_BANTER[npcId];
            const idx = (sim.npcTalkIdx[npcId] ?? 0) % lines.length;
            sim.npcTalkIdx[npcId] = idx + 1;
            const entry = lines[idx];
            gameAudio.playConfirmSelect();
            setDialogue(entry.speaker, entry.mood, entry.line, 4.6);
          } else if (nearKind === 'STORY_BEACON') {
            const targetBeacon = storyBeaconsRef.current.find(
              (b) => b.id === nearId,
            );
            if (targetBeacon && !targetBeacon.activated) {
              targetBeacon.activated = true;
              setStoryBeacons(storyBeaconsRef.current.map((b) => ({...b})));
              sim.resonance = Math.min(100, sim.resonance + 22);
              sim.hp = Math.min(sim.maxHp, sim.hp + 25);
              grantXp(65);
              sim.combatScore += 180;
              gameAudio.playPowerupChime();
              spawnShockwave(
                targetBeacon.x,
                targetBeacon.z,
                5.4,
                0.45,
                0.85,
                0.96,
                0.55,
              );
              spawnParticles(
                targetBeacon.x,
                1.2,
                targetBeacon.z,
                18,
                0.86,
                0.76,
                0.48,
                4.2,
                0.15,
                0.65,
                'MOTE',
              );
              spawnFloatingNum(
                targetBeacon.x,
                2.2,
                targetBeacon.z,
                'MEMORY HARMONIZED · +180',
                '#DDBB79',
              );
              const allScripts = [
                ...(storyScript?.step2Beacons ?? []),
                ...(storyScript?.step3Beacons ?? []),
              ];
              const bDef = allScripts.find((s) => s.id === targetBeacon.id);
              if (bDef) {
                setDialogue(
                  bDef.dialogue.speaker,
                  bDef.dialogue.mood,
                  bDef.dialogue.text,
                  4.8,
                );
                if (bDef.guardWave && bDef.guardWave.length > 0) {
                  launchTrackedEncounter(
                    sim.missionStage,
                    bDef.guardWave.map((gw) => ({
                      ...gw,
                      role: 'OBJECTIVE' as CreatureRole,
                    })),
                    {appendToActive: true},
                  );
                }
              }
              if (
                storyChapterId === 'CH4_MONSTER_MY_FACE' &&
                storyBeaconsRef.current.filter((b) => b.activated).length ===
                  2 &&
                !sim.playedCines.has('INTERNAL_ARGUMENT')
              ) {
                sim.playedCines.add('INTERNAL_ARGUMENT');
                startCinematic('INTERNAL_ARGUMENT');
              }
            }
          } else if (nearKind === 'HQ_PEACEFUL') {
            const spot = HQ_PEACEFUL_SPOTS.find((p) => p.id === nearId);
            if (spot) {
              const idx =
                (sim.npcTalkIdx[spot.id] ?? 0) % spot.conversations.length;
              sim.npcTalkIdx[spot.id] = idx + 1;
              const convo = spot.conversations[idx];
              gameAudio.playAmbientWindChime();
              sim.peacefulMomentTimer = convo.reduce(
                (acc, b) => acc + b.duration,
                0,
              );
              enqueueDialogueSequence(
                convo.map((b) => ({
                  speaker: b.speaker,
                  mood: b.mood,
                  text: b.line,
                  duration: b.duration,
                })),
              );
            }
          } else if (nearKind === 'CORE_ARTIFACT') {
            sim.carryingCore = !sim.carryingCore;
            setCarryingCoreState(sim.carryingCore);
            if (!sim.carryingCore) {
              sim.corePos = [sim.pos.x, 0, sim.pos.z];
              setCoreRunPos([sim.pos.x, 0, sim.pos.z]);
            }
            gameAudio.playConfirmSelect();
            spawnFloatingNum(
              sim.pos.x,
              2.2,
              sim.pos.z,
              sim.carryingCore ? 'CARRYING CORE!' : 'CORE DROPPED!',
              '#fbbf24',
            );
          } else if (nearKind === 'FRAGMENT') {
            setFragmentAvailable(false);
            onUnlockFragment('FADING_LAUGHTER');
            gameAudio.playLevelUpStinger();
            spawnParticles(fragmentPos[0], 1.1, fragmentPos[2], 24, 1, 0.85, 0.2, 5, 0.2, 0.7);
            spawnFloatingNum(
              fragmentPos[0],
              2.1,
              fragmentPos[2],
              'MEMORY FRAGMENT UNLOCKED!',
              '#fbbf24',
            );
            setDialogue(
              'SORROW',
              'Reflective',
              'A Memory Fragment: "Fading Laughter"... Children used to play near the canal bridge.',
              3.8,
            );
          } else if (nearKind === 'MEMORY_ECHO') {
            memoryNoteCollectedRef.current = true;
            setMemoryNoteCollected(true);
            onGrantShards(35);
            sim.resonance = Math.min(100, sim.resonance + 25);
            gameAudio.playTearChime();
            spawnParticles(14.5, 1.0, 10.5, 18, 0.3, 0.85, 1, 4.5, 0.16, 0.6);
            spawnFloatingNum(14.5, 2.1, 10.5, '+35 ECHO SHARDS · MEMORY', '#DDBB79');
            setDialogue(
              'SORROW',
              'Warm',
              'A child’s paper lantern drawing... "Meet me by the canal bridge when the fireworks start."',
              4.2,
            );
          } else if (nearKind === 'MEMORY_SHRINE') {
            memoryShrineCdRef.current = 18;
            setMemoryShrineCooldown(18);
            sim.hp = Math.min(sim.maxHp, sim.hp + 45);
            sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 3.8);
            gameAudio.playPowerupChime();
            spawnShockwave(-14.5, -11.5, 5.2, 0.25, 0.9, 0.65, 0.5);
            spawnFloatingNum(-14.5, 2.1, -11.5, '+45 HP · SHRINE WARD!', '#34d399');
          } else if (nearKind === 'THE_LAST_FLOWER') {
            lastFlowerRef.current = true;
            setLastFlowerViewed(true);
            onUnlockJournal('THE_LAST_FLOWER');
            sim.resolve = Math.min(100, sim.resolve + 15);
            gameAudio.playAmbientWindChime();
            spawnParticles(-5.6, 0.5, 11.4, 14, 0.9, 0.85, 0.55, 2.2, 0.12, 0.9);
            spawnFloatingNum(-5.6, 1.3, 11.4, 'JOURNAL: THE LAST FLOWER', '#E6C98F');
            enqueueDialogueSequence([
              {
                speaker: 'RAGE',
                mood: 'Reflective',
                text: 'You’re crying over a flower now? The world is falling apart.',
                duration: 3.1,
              },
              {
                speaker: 'SORROW',
                mood: 'Warm',
                text: 'Exactly. And yet, something still chooses to grow. Today, that’s enough.',
                duration: 3.6,
              },
            ]);
          } else if (nearKind === 'LOST_KEEPSAKE') {
            keepsakeRef.current = true;
            setKeepsakeReturned(true);
            onUnlockJournal('LOST_KEEPSAKE');
            gameAudio.playConfirmSelect();
            spawnParticles(6.2, 0.6, 11.2, 12, 0.95, 0.82, 0.52, 2.6, 0.12, 0.7);
            spawnFloatingNum(6.2, 1.3, 11.2, 'KINDNESS · KEEPSAKE RETURNED', '#D5B6A6');
            setDialogue(
              sim.personality === 'RAGE' ? 'RAGE' : 'SORROW',
              sim.personality === 'RAGE' ? 'Tsundere' : 'Warm',
              sim.personality === 'RAGE'
                ? '"Don’t get the wrong idea. I just hate seeing people lose what’s important to them."'
                : '"Left safely by the shrine lantern. Maybe whoever dropped this will smile tonight."',
              4.6,
            );
          } else if (nearKind === 'CAFE_ESPRESSO') {
            setCafeAvailable(false);
            onUnlockJournal('WARM_CUP');
            sim.hp = Math.min(sim.maxHp, sim.hp + 40);
            sim.resonance = Math.min(100, sim.resonance + 20);
            gameAudio.playPotionGulp();
            spawnFloatingNum(cafePos[0], 2.1, cafePos[2], '+40 HP · ESPRESSO!', '#38bdf8');
            setDialogue(
              sim.personality === 'RAGE' ? 'RAGE' : 'SORROW',
              sim.personality === 'RAGE' ? 'Amused' : 'Warm',
              sim.personality === 'RAGE'
                ? 'Still warm?! Whoever left this espresso kettle warm is a hero. Let’s go!'
                : 'Somewhere, someone is praying for the ordinary day you wish would end. Let’s keep moving.',
              4.0,
            );
          } else if (nearKind === 'HIDDEN_ARTIFACT') {
            setHiddenArtifactAvailable(false);
            onUnlockFragment('SILENT_RESOLVE');
            onGrantShards(85);
            grantXp(95);
            sim.resonance = Math.min(100, sim.resonance + 40);
            gameAudio.playLevelUpStinger();
            spawnParticles(
              hiddenArtifactPos[0],
              1.1,
              hiddenArtifactPos[2],
              24,
              0.25,
              0.85,
              1,
              5,
              0.2,
              0.7,
            );
            spawnFloatingNum(
              hiddenArtifactPos[0],
              2.2,
              hiddenArtifactPos[2],
              'SHRINE TREASURE · +85 SHARDS',
              '#DDBB79',
            );
            setDialogue(
              'SORROW',
              'Reflective',
              'Recovered "Silent Resolve" beside the Lantern Crossing shrine.',
              3.4,
            );
          } else if (nearKind === 'MECHANISM') {
            const mech = mechanismsRef.current.find((m) => m.id === nearId);
            if (mech && mech.cooldownLeft <= 0) {
              mech.activated = true;
              mech.cooldownLeft = 18;
              sim.hp = Math.min(sim.maxHp, sim.hp + 45);
              sim.resonance = Math.min(100, sim.resonance + 35);
              gameAudio.playPowerupChime();
              spawnShockwave(mech.position[0], mech.position[2], 6.5, 0.25, 0.85, 1, 0.55);
              spawnFloatingNum(
                mech.position[0],
                2.2,
                mech.position[2],
                'RELAY PULSE +45 HP!',
                '#38bdf8',
              );
              for (const e of enemiesLogicRef.current) {
                if (
                  e.alive &&
                  Math.hypot(e.x - mech.position[0], e.z - mech.position[2]) < 7.0
                ) {
                  e.stunTimer = Math.max(e.stunTimer, 2.2);
                  damageEnemy(e, 38, 1.5, 5);
                }
              }
              setMechanisms(mechanismsRef.current.map((m) => ({...m})));
            }
          } else if (nearKind === 'CIVILIAN') {
            const civ = civiliansRef.current.find((c) => c.id === nearId);
            if (civ && !civ.rescued) {
              civ.rescued = true;
              civ.progress = 1;
              sim.resolve = Math.min(100, sim.resolve + 35);
              sim.resonance = Math.min(100, sim.resonance + 22);
              sim.hp = Math.min(sim.maxHp, sim.hp + 25);
              if (hasFragment(progression.equippedFragments, 'LAST_PROMISE')) {
                sim.lastPromiseEmpower = true;
              }
              gameAudio.playLevelUpStinger();
              grantXp(80);
              sim.combatScore += 250;
              spawnFloatingNum(
                civ.position[0],
                2.2,
                civ.position[2],
                'RESCUED! +250',
                '#38bdf8',
              );
              setCivilians(civiliansRef.current.map((c) => ({...c})));
              if (!sim.playedCines.has('SORROW_KNEEL')) {
                sim.playedCines.add('SORROW_KNEEL');
                startCinematic('SORROW_KNEEL');
              } else {
                triggerKaelContextualDialogue(
                  sim.personality === 'CONVERGENCE' ? 'SORROW' : sim.personality,
                  'PROTECT_ALLY',
                  2.8,
                );
              }
            }
          }
        }

        const switchKey = Boolean(actions?.switchSoul);
        const dashKey = Boolean(actions?.dash);
        // Outside the HQ Training Courtyard, Shift acts as a peaceful village jog rather than charging Heavy attacks!
        const allowHeavyInput =
          mode !== 'HQ' || isInHqTrainingZone(sim.pos.x, sim.pos.z);
        const heavyKey = allowHeavyInput
          ? Boolean(actions?.heavy || input?.pointer.rightDown)
          : false;
        const specialKey = Boolean(actions?.special);
        const ultKey = Boolean(actions?.ultimate);
        const convKey = Boolean(actions?.convergence);

        let wantSwitch =
          (switchKey && !sim.prevSwitchKey) ||
          Boolean(jp?.switchSoul) ||
          q.switchSoul > 0;
        let wantDash =
          (dashKey && !sim.prevDashKey) || Boolean(jp?.dash) || q.dash > 0;
        let wantHeavy = q.heavy > 0;
        let heavyChargeMult = 1.0;
        const heavyTapWithoutHold = Boolean(jp?.heavy) && !heavyKey;
        if (!allowHeavyInput) {
          sim.heavyCharging = false;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
        } else if (heavyTapWithoutHold && sim.heavyCd <= 0 && !sim.activeAbility && sim.dashActive <= 0) {
          wantHeavy = true;
        } else if (
          heavyKey &&
          sim.heavyCd <= 0 &&
          !sim.activeAbility &&
          sim.dashActive <= 0
        ) {
          if (!sim.heavyCharging) {
            sim.heavyCharging = true;
            sim.heavyMaxNotified = false;
            // Smoothly transition from basic attack recovery into weapon charge preparation
            if (sim.activeAttack?.hitFired) {
              sim.activeAttack = null;
              kaelRigStateRef.current.attackTimer = 0;
              kaelRigStateRef.current.attackPhase = 0;
            }
            if (progression.equippedWeapon === 'SPIRIT_BOW') {
              gameAudio.playBowDraw();
            } else {
              gameAudio.playHeavyChargeTick();
            }
          }
          const hc = stepHeavyChargeTimer(sim.heavyChargeTime, simTotalDt, 0.65);
          sim.heavyChargeTime = hc.chargeTime;
          if (hc.reachedMaxNow && !sim.heavyMaxNotified) {
            sim.heavyMaxNotified = true;
            sim.heavyMaxFlashTimer = 0.24;
            gameAudio.playHeavyMaxReady();
            spawnParticles(sim.pos.x, 1.05, sim.pos.z, 10, 0.96, 0.82, 0.45, 3.8, 0.14, 0.35);
          }
        } else if (sim.heavyCharging && !heavyKey) {
          sim.heavyCharging = false;
          wantHeavy = true;
          heavyChargeMult = 1.0 + (sim.heavyChargeTime / 0.65) * 0.45;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
        } else if (!heavyKey) {
          sim.heavyCharging = false;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
        }

        let wantSpecial =
          (specialKey && !sim.prevSpecialKey) ||
          Boolean(jp?.special) ||
          q.special > 0;
        let wantUlt =
          (ultKey && !sim.prevUltKey) || Boolean(jp?.ultimate) || q.ultimate > 0;
        let wantConv =
          (convKey && !sim.prevConvKey) ||
          Boolean(jp?.convergence) ||
          q.convergence > 0;

        if ((touch.taps.switchSoul ?? 0) > 0) {
          touch.taps.switchSoul = 0;
          wantSwitch = true;
        }
        if ((touch.taps.smartSkill ?? 0) > 0) {
          touch.taps.smartSkill = 0;
          if (sim.resonance >= 100 && sim.convergenceLeft <= 0 && sim.switchUnlocked)
            wantConv = true;
          else if (sim.ultCd <= 0) wantUlt = true;
          else if (sim.specialCd <= 0) wantSpecial = true;
          else if (sim.heavyCd <= 0) wantHeavy = true;
          else wantDash = true;
        }

        // Responsive Input Buffering (preserves charged heavy multiplier & prevents dropped casts during brief abilities/cooldowns)
        if (wantDash && sim.dashCd > 0) {
          sim.bufferedInput = 'DASH';
          sim.bufferedTimer = 0.22;
        } else if (wantSwitch && sim.switchCd > 0) {
          sim.bufferedInput = 'SWITCH';
          sim.bufferedTimer = 0.22;
        } else if (wantConv && sim.activeAbility) {
          sim.bufferedInput = 'CONVERGENCE';
          sim.bufferedTimer = 0.26;
        } else if (wantUlt && (sim.ultCd > 0 || sim.activeAbility)) {
          sim.bufferedInput = 'ULTIMATE';
          sim.bufferedTimer = 0.24;
        } else if (wantSpecial && (sim.specialCd > 0 || sim.activeAbility)) {
          sim.bufferedInput = 'SPECIAL';
          sim.bufferedTimer = 0.24;
        } else if (wantHeavy && (sim.heavyCd > 0 || sim.activeAbility)) {
          sim.bufferedInput = 'HEAVY';
          sim.bufferedHeavyChargeMult = heavyChargeMult;
          sim.bufferedTimer = 0.24;
        }

        if (sim.bufferedInput && sim.bufferedTimer > 0) {
          if (sim.bufferedInput === 'DASH' && sim.dashCd <= 0) {
            wantDash = true;
            sim.bufferedInput = null;
          } else if (sim.bufferedInput === 'SWITCH' && sim.switchCd <= 0) {
            wantSwitch = true;
            sim.bufferedInput = null;
          } else if (sim.bufferedInput === 'CONVERGENCE' && !sim.activeAbility) {
            wantConv = true;
            sim.bufferedInput = null;
          } else if (sim.bufferedInput === 'ULTIMATE' && sim.ultCd <= 0 && !sim.activeAbility) {
            wantUlt = true;
            sim.bufferedInput = null;
          } else if (sim.bufferedInput === 'SPECIAL' && sim.specialCd <= 0 && !sim.activeAbility) {
            wantSpecial = true;
            sim.bufferedInput = null;
          } else if (sim.bufferedInput === 'HEAVY' && sim.heavyCd <= 0 && !sim.activeAbility) {
            wantHeavy = true;
            heavyChargeMult = Math.max(heavyChargeMult, sim.bufferedHeavyChargeMult);
            sim.bufferedHeavyChargeMult = 1.0;
            sim.bufferedInput = null;
          }
        }

        q.switchSoul = 0;
        q.dash = 0;
        q.heavy = 0;
        q.special = 0;
        q.ultimate = 0;
        q.convergence = 0;

        sim.prevSwitchKey = switchKey;
        sim.prevDashKey = dashKey;
        sim.prevHeavyKey = heavyKey;
        sim.prevSpecialKey = specialKey;
        sim.prevUltKey = ultKey;
        sim.prevConvKey = convKey;

        kaelRigStateRef.current.heavyCharging = sim.heavyCharging;
        kaelRigStateRef.current.heavyChargeRatio = sim.heavyCharging
          ? sim.heavyChargeTime / 0.65
          : 0;

        const nowSec = sim.combatClock;
        const weaponDef = WEAPONS[progression.equippedWeapon];
        const weaponProg = progression.weapons[progression.equippedWeapon];
        const weaponLvlBonus = computeWeaponUpgradeMult(
          weaponProg?.level ?? 1,
          weaponProg?.masteryRank ?? 1,
        );
        const fragSkillMult = hasFragment(
          progression.equippedFragments,
          'SHATTERED_HOPE',
        )
          ? 1.18
          : 1.0;

        // Enforce single non-overlapping ability cast per input priority:
        // Dodge cancels any active ability immediately; otherwise Conv > Ult > Special > Heavy when idle.
        if (wantConv && !sim.activeAbility && !wantDash) {
          if (
            sim.switchUnlocked &&
            sim.resonance >= 100 &&
            sim.convergenceLeft <= 0
          ) {
            sim.activeAttack = null;
            kaelRigStateRef.current.attackTimer = 0;
            kaelRigStateRef.current.attackPhase = 0;
            sim.attackCd = 0;
            sim.heavyCharging = false;
            sim.heavyChargeTime = 0;
            sim.heavyMaxNotified = false;
            kaelRigStateRef.current.heavyCharging = false;
            kaelRigStateRef.current.heavyChargeRatio = 0;

            if (!sim.playedCines.has('EMOTIONAL_HARMONY')) {
              sim.playedCines.add('EMOTIONAL_HARMONY');
              sim.pendingConvergenceCommit = true;
              startCinematic('EMOTIONAL_HARMONY');
              return;
            } else {
              const timeline = getAbilityTimeline(
                'CONVERGENCE',
                sim.personality,
                progression.equippedWeapon,
              );
              const fx = -Math.sin(sim.rotY);
              const fz = -Math.cos(sim.rotY);
              sim.activeAbility = {
                execId: sim.abilitySeq++,
                abilityId: 'CONVERGENCE',
                elapsed: 0,
                timeline,
                personalitySnapshot: 'CONVERGENCE',
                weaponSnapshot: progression.equippedWeapon,
                chargeMult: 1,
                isOvercharged: false,
                counterActive: false,
                carryingCoreSnapshot: sim.carryingCore,
                fx,
                fz,
                weaponLvlBonus,
                fragSkillMult,
                released: false,
                impactFired: false,
                canceled: false,
              };
              gameAudio.playLamentGather();
            }
          } else {
            gameAudio.playErrorBuzz();
          }
        }

        if (wantSwitch && sim.convergenceLeft <= 0) {
          if (!sim.switchUnlocked) {
            gameAudio.playErrorBuzz();
          } else if (sim.switchCd <= 0) {
            sim.switchCd = 0.65;
            sim.attackCd = 0;
            sim.heavyCd = Math.min(sim.heavyCd, 0.35);
            wantHeavy = false;
            if (sim.bufferedInput === 'HEAVY') {
              sim.bufferedInput = null;
              sim.bufferedHeavyChargeMult = 1.0;
            }
            if (sim.heavyCharging) {
              sim.heavyCharging = false;
              sim.heavyChargeTime = 0;
              sim.heavyMaxNotified = false;
              kaelRigStateRef.current.heavyCharging = false;
              kaelRigStateRef.current.heavyChargeRatio = 0;
            }
            if (sim.activeAttack) {
              sim.activeAttack = null;
              kaelRigStateRef.current.attackTimer = 0;
              kaelRigStateRef.current.attackPhase = 0;
            }

            sim.tutorialFlags.switched = true;
            const prevSoul = sim.personality;
            sim.personality = prevSoul === 'RAGE' ? 'SORROW' : 'RAGE';
            // Immediately cancel outgoing manifestation signature animations, prayer light, timers & stale facial overrides
            sim.prayerElapsed = 0;
            sim.hqIdleSec = 0;
            sim.peacefulMomentTimer = 0;
            kaelRigStateRef.current.prayerElapsed = 0;
            kaelRigStateRef.current.idleSec = 0;
            kaelRigStateRef.current.peacefulSpotActive = false;
            if (!sim.activeAbility) {
              kaelRigStateRef.current.abilityPersonality = undefined;
            }
            if (
              sim.dialogueSpeaker === prevSoul ||
              sim.dialogueSpeaker === 'RAGE' ||
              sim.dialogueSpeaker === 'SORROW'
            ) {
              sim.dialogueSpeaker = null;
              sim.dialogueMood = '';
              sim.dialogueText = '';
              sim.dialogueTimer = 0;
              sim.dialogueQueue = [];
            }
            kaelRigStateRef.current.transformTimer = 0.34;
            gameAudio.playRealmShift(sim.personality === 'SORROW');
            if (progression.equippedWeapon === 'KATANA') {
              const bFx = -Math.sin(sim.rotY);
              const bFz = -Math.cos(sim.rotY);
              const bx = sim.pos.x + bFx * 0.72;
              const bz = sim.pos.z + bFz * 0.72;
              if (sim.personality === 'SORROW') {
                // Rage -> Sorrow: crimson fragments separate outward while cyan Resonance sweeps the blade
                spawnParticles(bx, 1.05, bz, 8, 0.96, 0.34, 0.38, 4.6, 0.12, 0.36, 'SHARD');
                spawnParticles(bx, 1.05, bz, 9, 0.38, 0.82, 0.94, 2.2, 0.11, 0.48, 'MOTE');
              } else {
                // Sorrow -> Rage: cyan motes scatter while crimson fragments ignite into Crimson Wrath
                spawnParticles(bx, 1.05, bz, 7, 0.42, 0.82, 0.94, 4.2, 0.11, 0.34, 'MOTE');
                spawnParticles(bx, 1.05, bz, 10, 0.96, 0.32, 0.36, 3.8, 0.13, 0.4, 'SPARK');
              }
            }

            // Twin Fang Roguelike Boon: atomic 2-fang reservation
            if (sim.activeAbyssUpgrades.includes('TWIN_FANG')) {
              const tFx = -Math.sin(sim.rotY);
              const tFz = -Math.cos(sim.rotY);
              const fangSpecs: Array<Parameters<typeof spawnProjectileBatch>[0][number]> =
                [-0.18, 0.18].map((fangAng) => {
                  const cs = Math.cos(fangAng);
                  const sn = Math.sin(fangAng);
                  return {
                    fromPlayer: true,
                    x: sim.pos.x + tFx * 0.7,
                    y: 1.0,
                    z: sim.pos.z + tFz * 0.7,
                    dx: tFx * cs - tFz * sn,
                    dz: tFx * sn + tFz * cs,
                    speed: 23,
                    damage: 20 * weaponLvlBonus,
                    r: sim.personality === 'SORROW' ? 0.3 : 1.0,
                    g: sim.personality === 'SORROW' ? 0.85 : 0.25,
                    b: sim.personality === 'SORROW' ? 1.0 : 0.4,
                    radius: 0.45,
                    piercing: true,
                  };
                });
              spawnProjectileBatch(fangSpecs);
            }

            // Emotional Counter System: RAGE -> SORROW during nearby enemy windup interrupts & staggers!
            let interruptedWindup = false;
            if (prevSoul === 'RAGE' && sim.personality === 'SORROW') {
              for (const e of enemiesLogicRef.current) {
                if (!e.alive || e.telegraphType === 'none') continue;
                const d = Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z);
                const prog =
                  e.telegraphDuration > 0
                    ? 1 - e.telegraphTimer / e.telegraphDuration
                    : 0;
                if (d < 7.5 && prog >= 0.2) {
                  e.telegraphType = 'none';
                  e.telegraphTimer = 0;
                  e.stunTimer = Math.max(
                    e.stunTimer,
                    e.kind === 'MOURNING_KING' ? 1.15 : 1.7,
                  );
                  damageEnemy(e, 30 * weaponLvlBonus, 1.8, 5.5, false, 0, true);
                  interruptedWindup = true;
                }
              }
              if (interruptedWindup) {
                sim.invulnTimer = Math.max(sim.invulnTimer, 0.75);
                sim.resonance = Math.min(100, sim.resonance + 24);
                sim.impactFlashKind = 'PERFECT';
                sim.impactFlashTimer = 0.15;
                if (progression.equippedImprints?.includes('IMPRINT_SERAPH')) {
                  sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 3.0);
                }
                gameAudio.playPowerupChime();
                spawnShockwave(sim.pos.x, sim.pos.z, 6.2, 0.25, 0.85, 1, 0.48);
                spawnFloatingNum(
                  sim.pos.x,
                  2.7,
                  sim.pos.z,
                  'EMOTIONAL COUNTER!',
                  '#7dd3fc',
                );
                if (nowSec - sim.lastContextualBarkAt > 12) {
                  sim.lastContextualBarkAt = nowSec;
                  triggerKaelContextualDialogue('SORROW', 'COUNTER', 3.0);
                }
              }
            }

            // Signature Mechanic: ECHO CHAIN / SOUL ECHO (non-recursive 1.9s weapon-aware apparition on timed switch!)
            const recentCombatWindow =
              nowSec - sim.lastHitDealtAt < 2.2 ||
              nowSec - sim.lastDodgeAt < 2.2 ||
              sim.sanctuaryLeft > 0;
            if (sim.soulEchoCd <= 0 && recentCombatWindow) {
              sim.tutorialFlags.echoOrPerfect = true;
              sim.soulEchoCd = 2.2;
              const isRageEcho = prevSoul === 'RAGE';
              soulEchoRef.current.active = true;
              soulEchoRef.current.mode = isRageEcho ? 'RAGE' : 'SORROW';
              soulEchoRef.current.weapon = progression.equippedWeapon;
              soulEchoRef.current.x = sim.pos.x;
              soulEchoRef.current.z = sim.pos.z;
              soulEchoRef.current.rotY = sim.rotY;
              soulEchoRef.current.life = 1.9;
              soulEchoRef.current.maxLife = 1.9;
              soulEchoRef.current.strikeTimer = 0.1;
              soulEchoRef.current.strikePulse = 0.65;
              gameAudio.playEchoChain(isRageEcho);
              pushCombatCallout(
                'ECHO CHAIN',
                isRageEcho ? '#ED535F' : '#62CADF',
                1.4,
                {
                  dedupeKey: 'ECHO_CHAIN',
                  detail: isRageEcho ? 'Rage Apparition' : 'Sorrow Ward',
                  icon: 'soulEcho',
                },
              );
              spawnShockwave(
                sim.pos.x,
                sim.pos.z,
                3.4,
                isRageEcho ? 0.96 : 0.45,
                isRageEcho ? 0.46 : 0.84,
                isRageEcho ? 0.34 : 0.94,
                0.35,
              );
              if (quality !== 'LOW') {
                spawnShockwave(
                  sim.pos.x,
                  sim.pos.z,
                  2.4,
                  isRageEcho ? 0.45 : 0.96,
                  isRageEcho ? 0.84 : 0.46,
                  isRageEcho ? 0.94 : 0.34,
                  0.28,
                );
              }
              spawnFloatingNum(
                sim.pos.x,
                2.55,
                sim.pos.z,
                isRageEcho ? 'ECHO CHAIN!' : 'ECHO WARD!',
                isRageEcho ? '#F27B52' : '#9BD8DD',
              );
              if (progression.unlockedTechniques.includes('SERAPH_AEGIS')) {
                sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 3.2);
                sim.resonance = Math.min(100, sim.resonance + 12);
                spawnFloatingNum(
                  sim.pos.x,
                  2.9,
                  sim.pos.z,
                  'SERAPHIC AEGIS!',
                  '#F3CE80',
                );
              }
            }

            const resonanceMult = sim.activeAbyssUpgrades.includes('TWIN_RESONANCE')
              ? 1.5
              : 1.0;
            if (sim.activeAbyssUpgrades.includes('SILENT_RAIN')) {
              sim.hp = Math.min(sim.maxHp, sim.hp + 14);
              spawnFloatingNum(sim.pos.x, 2.6, sim.pos.z, 'SILENT RAIN +14 HP', '#38bdf8');
            }
            if (progression.equippedImprints?.includes('IMPRINT_WRAITH')) {
              const wFx = -Math.sin(sim.rotY);
              const wFz = -Math.cos(sim.rotY);
              spawnProjectile(
                true,
                sim.pos.x + wFx * 0.8,
                1.0,
                sim.pos.z + wFz * 0.8,
                wFx,
                wFz,
                22,
                24 * weaponLvlBonus,
                0.76,
                0.5,
                1.0,
                0.45,
                false,
              );
            }

            if (prevSoul === 'RAGE' && sim.personality === 'SORROW') {
              spawnParticles(sim.pos.x, 1.0, sim.pos.z, 14, 0.2, 0.78, 1, 4.5, 0.18, 0.55);
              if (
                hasFragment(progression.equippedFragments, 'SILENT_TEARS') &&
                nowSec - sim.lastDamagedAt < 4.0
              ) {
                sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 3.5);
                sim.hp = Math.min(sim.maxHp, sim.hp + 18);
                spawnShockwave(sim.pos.x, sim.pos.z, 4.4, 0.3, 0.85, 1, 0.45);
                spawnFloatingNum(
                  sim.pos.x,
                  2.4,
                  sim.pos.z,
                  'SILENT TEARS +18 HP!',
                  '#67e8f9',
                );
              }
              if (nowSec - sim.lastHitDealtAt < 2.6) {
                sim.resonanceChain += 1;
                if (mode !== 'TRAINING_ARENA') onBountyEvent('SOUL_COMBO');
                sim.resonance = Math.min(100, sim.resonance + 22);
                sim.sanctuaryLeft = Math.max(sim.sanctuaryLeft, 2.8);
                if (progression.unlockedTechniques.includes('RESONANT_MEND')) {
                  sim.hp = Math.min(sim.maxHp, sim.hp + 18);
                }
                spawnShockwave(sim.pos.x, sim.pos.z, 5.2, 0.22, 0.82, 1, 0.5);
                spawnFloatingNum(
                  sim.pos.x,
                  2.4,
                  sim.pos.z,
                  `RESONANCE SLASH x${sim.resonanceChain}!`,
                  '#38bdf8',
                );
                const fx = -Math.sin(sim.rotY);
                const fz = -Math.cos(sim.rotY);
                spawnProjectile(
                  true,
                  sim.pos.x + fx * 0.9,
                  1.0,
                  sim.pos.z + fz * 0.9,
                  fx,
                  fz,
                  24,
                  28 * weaponLvlBonus * resonanceMult,
                  0.25,
                  0.86,
                  1.0,
                  0.64,
                  true,
                );
                for (const e of enemiesLogicRef.current) {
                  if (
                    e.alive &&
                    Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 5.2
                  ) {
                    e.stunTimer = Math.max(
                      e.stunTimer,
                      e.kind === 'MOURNING_KING' ? 0.85 : 1.4,
                    );
                    damageEnemy(
                      e,
                      24 * weaponLvlBonus * resonanceMult,
                      1.2,
                      5.5,
                      false,
                      0,
                      true,
                    );
                  }
                }
                damageSpecialTargets(
                  sim.pos.x,
                  sim.pos.z,
                  5.2,
                  24 * weaponLvlBonus * resonanceMult,
                  true,
                  1.4,
                );
              } else {
                triggerKaelContextualDialogue(
                  'SORROW',
                  'COMBAT_ENTER',
                  2.4,
                );
              }
            } else {
              spawnParticles(sim.pos.x, 1.0, sim.pos.z, 14, 1, 0.15, 0.25, 4.5, 0.18, 0.55);
              if (
                nowSec - sim.lastDodgeAt < 2.6 ||
                sim.counterReadyLeft > 0
              ) {
                sim.resonanceChain += 1;
                if (mode !== 'TRAINING_ARENA') onBountyEvent('SOUL_COMBO');
                sim.counterReadyLeft = 0;
                sim.resonance = Math.min(100, sim.resonance + 26);
                triggerImpactEmphasis(0.032);
                kaelRigStateRef.current.heavyTimer = 0.35;
                if (
                  hasFragment(progression.equippedFragments, 'CRIMSON_REGRET')
                ) {
                  sim.crimsonRegretCharges = 3;
                }
                if (progression.equippedImprints?.includes('IMPRINT_BLOOM')) {
                  sim.hp = Math.min(sim.maxHp, sim.hp + 16);
                  spawnShockwave(sim.pos.x, sim.pos.z, 3.6, 0.25, 0.9, 0.55, 0.38);
                }
                const counterTechMult = progression.unlockedTechniques.includes(
                  'COUNTER_MASTERY',
                )
                  ? 1.22
                  : 1.0;
                gameAudio.playSwordClash();
                spawnShockwave(sim.pos.x, sim.pos.z, 5.0, 1, 0.18, 0.3, 0.45);
                spawnFloatingNum(
                  sim.pos.x,
                  2.4,
                  sim.pos.z,
                  `CRIMSON COUNTER x${sim.resonanceChain}!`,
                  '#fb7185',
                );
                for (const e of enemiesLogicRef.current) {
                  if (
                    e.alive &&
                    Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 5.2
                  ) {
                    damageEnemy(
                      e,
                      38 * weaponLvlBonus * resonanceMult * counterTechMult,
                      1.85,
                      6.5,
                      false,
                      6.5,
                      true,
                    );
                  }
                }
                damageSpecialTargets(
                  sim.pos.x,
                  sim.pos.z,
                  5.2,
                  38 * weaponLvlBonus * resonanceMult * counterTechMult,
                  false,
                  0.8,
                );
                if (nowSec - sim.lastContextualBarkAt > 10) {
                  sim.lastContextualBarkAt = nowSec;
                  triggerKaelContextualDialogue('RAGE', 'COUNTER', 2.8);
                }
              } else {
                triggerKaelContextualDialogue(
                  'RAGE',
                  'COMBAT_ENTER',
                  2.4,
                );
              }
            }
          } else {
            gameAudio.playErrorBuzz();
          }
        }

        
        if (wantDash && sim.dashCd <= 0) {
          sim.tutorialFlags.dodged = true;
          sim.attackCd = 0;
          sim.activeAttack = null;
          kaelRigStateRef.current.attackTimer = 0;
          kaelRigStateRef.current.attackPhase = 0;
          if (sim.activeAbility) {
            sim.activeAbility.canceled = true;
            sim.activeAbility = null;
            kaelRigStateRef.current.activeAbilityId = null;
            kaelRigStateRef.current.abilityPersonality = undefined;
            kaelRigStateRef.current.abilityPhase = 0;
          }
          sim.heavyCharging = false;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
          kaelRigStateRef.current.heavyCharging = false;
          kaelRigStateRef.current.heavyChargeRatio = 0;
          sim.afterimageTimer = 0;

          let isPerfectDodge = false;
          for (const e of enemiesLogicRef.current) {
            if (!e.alive) continue;
            const d = Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z);
            const prog =
              e.telegraphDuration > 0
                ? 1 - e.telegraphTimer / e.telegraphDuration
                : 0;
            if (
              (e.telegraphType !== 'none' &&
                prog >= 0.48 &&
                d < e.telegraphRadius + 2.4) ||
              (e.chargeLeft > 0 && d < e.radius + 3.0)
            ) {
              isPerfectDodge = true;
              break;
            }
          }
          if (!isPerfectDodge) {
            for (const pr of poolsRef.current.projectiles) {
              if (
                pr.active &&
                !pr.fromPlayer &&
                Math.hypot(pr.x - sim.pos.x, pr.z - sim.pos.z) < 3.2
              ) {
                isPerfectDodge = true;
                break;
              }
            }
          }

          const fastDash =
            hasFragment(progression.equippedFragments, 'FADING_LAUGHTER') ||
            (progression.equippedWeapon === 'TWIN_BLADES' &&
              sim.personality === 'SORROW') ||
            sim.activeAbyssUpgrades.includes('PHANTOM_STEP');
          sim.dashCd = isPerfectDodge ? 0.95 : fastDash ? 1.5 : 2.0;
          sim.dashActive = 0.24;
          sim.dashStrikeWindowLeft = 0.3;
          sim.dashStrikeUsedInDash = false;
          sim.invulnTimer = isPerfectDodge ? 0.95 : 0.45;
          sim.lastDodgeAt = nowSec;
          if (progression.equippedImprints?.includes('IMPRINT_SHARDHOUND')) {
            sim.imprintSpeedBuffLeft = 2.5;
          }
          const dX = isMoving ? moveDir.x : aimVec.x;
          const dZ = isMoving ? moveDir.z : aimVec.z;
          const dLen = Math.hypot(dX, dZ) || 1;
          sim.dashDirX = dX / dLen;
          sim.dashDirZ = dZ / dLen;

          if (isPerfectDodge) {
            sim.tutorialFlags.echoOrPerfect = true;
            sim.perfectDodges += 1;
            sim.impactFlashKind = 'PERFECT';
            sim.impactFlashTimer = 0.16;
            if (mode !== 'TRAINING_ARENA') onBountyEvent('PERFECT_DODGE');
            sim.counterReadyLeft = progression.unlockedTechniques.includes(
              'COUNTER_MASTERY',
            )
              ? 4.2
              : 2.8;
            const unbrokenRes = hasFragment(
              progression.equippedFragments,
              'UNBROKEN_WILL',
            )
              ? 25
              : 0;
            if (hasFragment(progression.equippedFragments, 'LAST_PROMISE')) {
              sim.lastPromiseEmpower = true;
            }
            sim.resonance = Math.min(100, sim.resonance + 28 + unbrokenRes);
            sim.resolve = Math.min(100, sim.resolve + 22);
            // Restrained time-emphasis pulse + crisp directional afterimages (respects reducedFlashing!)
            triggerImpactEmphasis(reducedFlashing ? 0.024 : 0.04);
            gameAudio.playPerfectDodge();
            pushCombatCallout('PERFECT DODGE', '#F0C574', 1.6, {
              dedupeKey: 'PERFECT_DODGE',
              detail: 'Counter Ready',
              icon: 'dodge',
            });
            spawnShockwave(sim.pos.x, sim.pos.z, 4.8, 0.96, 0.84, 0.48, 0.46);
            if (!reducedFlashing) {
              spawnDirectionalParticlesFromPool(
                poolsRef.current.particles,
                sim.pos.x,
                1.0,
                sim.pos.z,
                -sim.dashDirX,
                -sim.dashDirZ,
                1.1,
                8,
                0.96,
                0.84,
                0.48,
                5.4,
                0.14,
                0.36,
                'MOTE',
              );
            }
            const aiCount = reducedFlashing ? 1 : 3;
            for (let aiIdx = 0; aiIdx < aiCount; aiIdx++) {
              const backStep = aiIdx * 0.46;
              spawnAfterimage(
                sim.pos.x - sim.dashDirX * backStep,
                sim.pos.y,
                sim.pos.z - sim.dashDirZ * backStep,
                sim.rotY,
                aiIdx === 0 ? 'CONVERGENCE' : 'SORROW',
                1.14 - aiIdx * 0.1,
                0.36 - aiIdx * 0.05,
              );
            }
            if (!reducedFlashing) {
              spawnParticles(sim.pos.x, 1.0, sim.pos.z, 12, 0.62, 0.88, 0.96, 4.6, 0.14, 0.4);
            }
            if (sim.activeAbyssUpgrades.includes('PHANTOM_STEP')) {
              for (const e of enemiesLogicRef.current) {
                if (e.alive && Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 4.5) {
                  damageEnemy(e, 34, 1.4, 4);
                }
              }
            }
            spawnFloatingNum(
              sim.pos.x,
              2.4,
              sim.pos.z,
              'PERFECT DODGE · COUNTER READY!',
              '#F3CE80',
            );
          } else {
            gameAudio.playRetroJump();
          }

          if (sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE') {
            sim.resolve = Math.min(100, sim.resolve + 16);
            sim.resonance = Math.min(100, sim.resonance + 8);
            spawnParticles(sim.pos.x, 0.9, sim.pos.z, 12, 0.2, 0.78, 1, 3.2, 0.2, 0.5);
          } else {
            spawnParticles(sim.pos.x, 0.8, sim.pos.z, 12, 1, 0.18, 0.25, 5, 0.18, 0.45);
          }
        }

        if (wantUlt && sim.ultCd <= 0 && !sim.activeAbility && !wantDash) {
          sim.activeAttack = null;
          kaelRigStateRef.current.attackTimer = 0;
          kaelRigStateRef.current.attackPhase = 0;
          sim.attackCd = 0;
          sim.heavyCharging = false;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
          kaelRigStateRef.current.heavyCharging = false;
          kaelRigStateRef.current.heavyChargeRatio = 0;
          const ultId: AbilityId =
            sim.personality === 'CONVERGENCE'
              ? 'CONVERGENCE_ULTIMATE'
              : sim.personality === 'SORROW'
                ? 'LAMENT'
                : 'FRENZY';
          const timeline = getAbilityTimeline(
            ultId,
            sim.personality,
            progression.equippedWeapon,
          );
          const fx = -Math.sin(sim.rotY);
          const fz = -Math.cos(sim.rotY);
          sim.activeAbility = {
            execId: sim.abilitySeq++,
            abilityId: ultId,
            elapsed: 0,
            timeline,
            personalitySnapshot: sim.personality,
            weaponSnapshot: progression.equippedWeapon,
            chargeMult: 1,
            isOvercharged: false,
            counterActive: false,
            carryingCoreSnapshot: sim.carryingCore,
            fx,
            fz,
            weaponLvlBonus,
            fragSkillMult,
            released: false,
            impactFired: false,
            canceled: false,
          };
          if (ultId === 'LAMENT' || ultId === 'CONVERGENCE_ULTIMATE') {
            gameAudio.playLamentGather();
          } else {
            gameAudio.playRageVocalPulse(0.95, 0.14);
          }
        } else if (wantSpecial && sim.specialCd <= 0 && !sim.activeAbility && !wantDash) {
          sim.activeAttack = null;
          kaelRigStateRef.current.attackTimer = 0;
          kaelRigStateRef.current.attackPhase = 0;
          sim.attackCd = 0;
          sim.heavyCharging = false;
          sim.heavyChargeTime = 0;
          sim.heavyMaxNotified = false;
          kaelRigStateRef.current.heavyCharging = false;
          kaelRigStateRef.current.heavyChargeRatio = 0;
          const specId: AbilityId = sim.carryingCore
            ? 'CORE_DISCHARGE'
            : sim.personality === 'CONVERGENCE'
              ? 'CONVERGENCE_SPECIAL'
              : sim.personality === 'SORROW'
                ? 'SANCTUARY'
                : 'RUPTURE';
          const timeline = getAbilityTimeline(
            specId,
            sim.personality,
            progression.equippedWeapon,
          );
          const fx = -Math.sin(sim.rotY);
          const fz = -Math.cos(sim.rotY);
          const abExec = {
            execId: sim.abilitySeq++,
            abilityId: specId,
            elapsed: 0,
            timeline,
            personalitySnapshot: sim.personality,
            weaponSnapshot: progression.equippedWeapon,
            chargeMult: 1,
            isOvercharged: false,
            counterActive: false,
            carryingCoreSnapshot: sim.carryingCore,
            fx,
            fz,
            weaponLvlBonus,
            fragSkillMult,
            released: false,
            impactFired: false,
            canceled: false,
          };
          sim.activeAbility = abExec;

          if (specId === 'CORE_DISCHARGE') {
            gameAudio.playHeavyChargeTick();
          } else if (specId === 'RUPTURE') {
            gameAudio.playRuptureCharge();
          } else if (specId === 'CONVERGENCE_SPECIAL') {
            // Immediate Sanctuary protection + single specialCd, followed by Rupture slam at releaseAt!
            sim.specialCd = 4.6;
            const healBonus =
              (hasFragment(progression.equippedFragments, 'LAST_PROMISE')
                ? 1.2
                : 1.0) * (sim.emotionalBalance >= 55 ? 1.2 : 1.0);
            const healAmt = Math.round((46 + sim.abilityTier * 12) * healBonus);
            const prevHp = sim.hp;
            sim.hp = Math.min(sim.maxHp, sim.hp + healAmt);
            const actualHeal = Math.round(sim.hp - prevHp);
            sim.sanctuaryLeft = hasFragment(
              progression.equippedFragments,
              'SILENT_RESOLVE',
            )
              ? 5.2
              : progression.equippedWeapon === 'GAUNTLETS'
                ? 4.4
                : 3.6;
            if (hasFragment(progression.equippedFragments, 'LAST_PROMISE')) {
              sim.lastPromiseEmpower = true;
            }
            sim.resolve = Math.min(100, sim.resolve + 22);
            sim.resonance = Math.min(100, sim.resonance + 14);
            if (mode === 'LAST_HOPE') {
              sim.shelterHp = Math.min(sim.shelterMaxHp, sim.shelterHp + 55);
            }
            gameAudio.playSanctuaryBloom();
            spawnAbilityWorldVfx(
              'SANCTUARY_SEAL',
              sim.pos.x,
              sim.pos.z,
              sim.rotY,
              4.8,
              0.62,
              '#8AC9CE',
              '#F3CE80',
            );
            spawnFloatingNum(
              sim.pos.x,
              2.2,
              sim.pos.z,
              actualHeal > 0 ? `+${actualHeal} HP` : 'HARMONY WARD!',
              '#8AC9CE',
            );
          } else {
            // SANCTUARY fires immediately at t=0 for emergency defensive reliability
            executeAbilityRelease(abExec);
          }
        } else if (wantHeavy && sim.heavyCd <= 0 && !sim.activeAbility && !wantDash) {
          sim.activeAttack = null;
          kaelRigStateRef.current.attackTimer = 0;
          kaelRigStateRef.current.attackPhase = 0;
          sim.attackCd = 0;
          const isOvercharged = heavyChargeMult > 1.35;
          const counterActive = sim.counterReadyLeft > 0;
          if (counterActive) sim.counterReadyLeft = 0;
          const timeline = getAbilityTimeline(
            'HEAVY',
            sim.personality,
            progression.equippedWeapon,
            heavyChargeMult,
          );
          const fx = -Math.sin(sim.rotY);
          const fz = -Math.cos(sim.rotY);
          sim.activeAbility = {
            execId: sim.abilitySeq++,
            abilityId: 'HEAVY',
            elapsed: 0,
            timeline,
            personalitySnapshot: sim.personality,
            weaponSnapshot: progression.equippedWeapon,
            chargeMult: heavyChargeMult,
            isOvercharged,
            counterActive,
            carryingCoreSnapshot: sim.carryingCore,
            fx,
            fz,
            weaponLvlBonus,
            fragSkillMult,
            released: false,
            impactFired: false,
            canceled: false,
          };
        }

        const atkEdge =
          (Boolean(input?.pointer.down || touch.held.attack) &&
            !sim.prevAttackKey) ||
          (!consumedTouchInteract && Boolean(jp?.tap));
        sim.prevAttackKey = Boolean(input?.pointer.down || touch.held.attack);
        const wantsAttack =
          !consumedTouchInteract &&
          Boolean(
            input?.pointer.down ||
              jp?.tap ||
              touch.held.attack ||
              (touch.taps.attack ?? 0) > 0,
          );
        if ((touch.taps.attack ?? 0) > 0) touch.taps.attack = 0;

        const dashStrikeEligible =
          sim.dashStrikeWindowLeft > 0 &&
          !sim.dashStrikeUsedInDash &&
          sim.dashActive <= 0.19 &&
          !sim.activeAbility;
        const attackBlockedNow =
          sim.attackCd > 0 ||
          Boolean(sim.activeAbility) ||
          (sim.dashActive > 0 && !dashStrikeEligible) ||
          Boolean(
            sim.activeAttack &&
              sim.activeAttack.elapsed <
                sim.activeAttack.timeline.comboContinueAt,
          );
        if (atkEdge && attackBlockedNow) {
          sim.bufferedInput = 'ATTACK';
          sim.bufferedTimer = 0.25;
        }
        const canChainComboNow =
          !sim.activeAbility &&
          (sim.dashActive <= 0 || dashStrikeEligible) &&
          (!sim.activeAttack ||
            sim.activeAttack.elapsed >=
              sim.activeAttack.timeline.comboContinueAt);
        const bufferedAttackReady =
          sim.bufferedInput === 'ATTACK' &&
          sim.bufferedTimer > 0 &&
          sim.attackCd <= 0 &&
          canChainComboNow;
        if (bufferedAttackReady) {
          sim.bufferedInput = null;
          sim.bufferedTimer = 0;
        }

        if (
          (wantsAttack || bufferedAttackReady) &&
          sim.attackCd <= 0 &&
          canChainComboNow
        ) {
          const wId = progression.equippedWeapon;
          const wRank = weaponProg?.masteryRank ?? 1;
          const isRageOrConv =
            sim.personality === 'RAGE' || sim.personality === 'CONVERGENCE';
          const deepRageAtkSpeed =
            sim.emotionalBalance <= -55 && sim.personality === 'RAGE'
              ? 0.85
              : 1.0;

          const triggeredDashStrike = dashStrikeEligible;
          if (triggeredDashStrike) {
            sim.dashActive = 0;
            sim.dashStrikeWindowLeft = 0;
            sim.dashStrikeUsedInDash = true;
          }

          const comboIdx = triggeredDashStrike
            ? 0
            : sim.comboSeqResetTimer > 0
              ? sim.nextAttackCombo
              : 0;
          sim.attackCombo = comboIdx;
          sim.nextAttackCombo = triggeredDashStrike ? 1 : (comboIdx + 1) % 3;

          const timeline = getAttackTimeline(
            sim.personality,
            wId,
            comboIdx,
            sim.frenzyLeft > 0,
          );
          sim.comboSeqResetTimer = timeline.total + 0.65;
          sim.attackCd =
            Math.max(
              timeline.cooldown,
              isRageOrConv
                ? sim.frenzyLeft > 0
                  ? weaponDef.attackCdRage * 0.72
                  : weaponDef.attackCdRage
                : weaponDef.attackCdSorrow,
            ) * deepRageAtkSpeed;

          kaelRigStateRef.current.attackTimer = timeline.total;
          kaelRigStateRef.current.attackTotal = timeline.total;
          kaelRigStateRef.current.attackPhase = 0;
          kaelRigStateRef.current.attackWindupRatio = timeline.windupEndRatio;
          kaelRigStateRef.current.attackActiveEndRatio = timeline.activeEndRatio;
          kaelRigStateRef.current.attackTrailTilt = triggeredDashStrike
            ? 0.08
            : timeline.trailTilt;
          kaelRigStateRef.current.attackTrailReach = triggeredDashStrike
            ? timeline.trailReach * 1.12
            : timeline.trailReach;
          kaelRigStateRef.current.attackCombo = comboIdx;
          kaelRigStateRef.current.isDashStrike = triggeredDashStrike;

          const runTierScale =
            1 + (sim.attackTier - 1) * 0.06 + (sim.charLevel - 1) * 0.03;
          const atkBase = weaponDef.baseDamage * weaponLvlBonus * runTierScale;
          const fragComboMult = hasFragment(
            progression.equippedFragments,
            'FADING_LAUGHTER',
          )
            ? 1.12
            : 1.0;
          const finisherBonus =
            comboIdx === 2
              ? 1.32 * fragComboMult
              : triggeredDashStrike
                ? wId === 'GRAVITY_HAMMER'
                  ? 1.22
                  : 1.15
                : 1.0;
          const rageConfigMult = getConfig('rageDamageMult');
          const stanceDmgMult =
            sim.personality === 'RAGE'
              ? rageConfigMult
              : sim.personality === 'CONVERGENCE'
                ? 1 + (rageConfigMult - 1) * 0.5
                : 1.0;

          const fx = -Math.sin(sim.rotY);
          const fz = -Math.cos(sim.rotY);
          if (triggeredDashStrike) {
            const lungeMult = wId === 'SPIRIT_BOW' ? 0.95 : 1.48;
            sim.velX = fx * baseSpeed * lungeMult;
            sim.velZ = fz * baseSpeed * lungeMult;
            spawnAfterimage(
              sim.pos.x,
              sim.pos.y,
              sim.pos.z,
              sim.rotY,
              sim.personality,
              1.02,
              0.22,
            );
          }
          const counterActive = sim.counterReadyLeft > 0;
          if (counterActive) sim.counterReadyLeft = 0;

          sim.activeAttack = {
            execId: sim.attackSeq++,
            elapsed: 0,
            hitFired: false,
            timeline,
            personalitySnapshot: sim.personality,
            weaponSnapshot: wId,
            combo: comboIdx,
            dmg:
              atkBase *
              stanceDmgMult *
              finisherBonus *
              (sim.frenzyLeft > 0 ? 1.18 : 1.0) *
              (sim.convergenceLeft > 0 ? 1.15 : 1.0),
            boltDmg:
              atkBase *
              (sim.personality === 'CONVERGENCE' ? 0.56 : 0.92) *
              finisherBonus *
              (sim.convergenceLeft > 0 ? 1.14 : 1.0),
            reach: triggeredDashStrike
              ? weaponDef.reach * (wId === 'KATANA' ? 1.2 : 1.12)
              : weaponDef.reach,
            fx,
            fz,
            wRank,
            atkBase,
            counterActive,
            armorBreakMult: triggeredDashStrike
              ? weaponDef.armorBreakMult * (wId === 'GRAVITY_HAMMER' ? 1.45 : 1.2)
              : weaponDef.armorBreakMult,
            projectileSpeed: triggeredDashStrike
              ? weaponDef.projectileSpeed * 1.12
              : weaponDef.projectileSpeed,
            projectileRadius: weaponDef.projectileRadius,
            isDashStrike: triggeredDashStrike,
            hitEnemyIds: new Set<string>(),
          };
        }
      }
      if (input) {
        clearInputJustPressed(input);
      }

      const echoWardNear =
        soulEchoRef.current.active &&
        soulEchoRef.current.mode === 'SORROW' &&
        Math.hypot(
          sim.pos.x - soulEchoRef.current.x,
          sim.pos.z - soulEchoRef.current.z,
        ) < 3.9;

      if (
        mode !== 'HQ' &&
        mode !== 'TRAINING_ARENA' &&
        sim.dialogueTimer <= 0 &&
        sim.switchUnlocked
      ) {
        sim.banterTimer -= dt;
        if (sim.banterTimer <= 0) {
          sim.banterTimer = 18;
          const pack =
            INTERNAL_COMBAT_BANTER[
              sim.banterIdx % INTERNAL_COMBAT_BANTER.length
            ];
          sim.banterIdx += 1;
          enqueueDialogueSequence(
            pack.lines.map((l) => ({
              speaker: l.speaker,
              mood: l.mood,
              text: l.text,
              duration: 2.9,
            })),
          );
        }
      }

      const canStepCombatSubsteps =
        !sim.abyssChoiceOpen && !sim.expeditionRiskOffer;
      const aiCallbacks: import('./systems/enemyAi').EnemyAiCallbacks = {
        onPlayerHit: (rawDmg, sourceLabel) => {
          if (sim.invulnTimer > 0) return;
          const hitDmg = computeIncomingPlayerDamage(
            rawDmg,
            sim.personality,
            sim.sanctuaryLeft,
            progression.equippedFragments,
            sim.emotionalBalance,
            echoWardNear,
          );
          sim.lastDamagedAt = sim.combatClock;
          sim.hp =
            mode === 'TRAINING_ARENA'
              ? Math.max(15, sim.hp - hitDmg)
              : Math.max(0, sim.hp - hitDmg);
          sim.invulnTimer = 0.65;
          sim.fury = Math.min(100, sim.fury + 12);
          sim.combatHint = `Hit by ${sourceLabel}`;
          sim.combatHintTimer = 3.2;
          sim.lastDefeatHint = `Defeated by ${sourceLabel}. Watch the ground telegraph, press Space to Perfect Dodge, or switch RAGE -> SORROW [Q] during windups for an Emotional Counter.`;
          if (
            sim.hp > 0 &&
            sim.hp < sim.maxHp * 0.28 &&
            !sim.lowHpBarked &&
            sim.combatClock - sim.lastContextualBarkAt > 12
          ) {
            sim.lowHpBarked = true;
            sim.lastContextualBarkAt = sim.combatClock;
            triggerKaelContextualDialogue(
              sim.personality === 'SORROW' ? 'SORROW' : 'RAGE',
              'LOW_HP',
              3.0,
            );
          }
          if (rawDmg >= 22) {
            kaelRigStateRef.current.staggerTimer = 0.34;
            if (sim.heavyCharging) {
              sim.heavyCharging = false;
              sim.heavyChargeTime = 0;
              sim.heavyMaxNotified = false;
              kaelRigStateRef.current.heavyCharging = false;
              kaelRigStateRef.current.heavyChargeRatio = 0;
            }
          } else {
            kaelRigStateRef.current.hitReactTimer = 0.22;
          }
          if (cameraShakeOn) sim.shake = 0.26;
          gameAudio.playShieldBlock();
          spawnFloatingNum(
            sim.pos.x,
            2.0,
            sim.pos.z,
            `-${hitDmg}`,
            '#f43f5e',
          );
        },
        onShelterHit: (dmg) => {
          sim.shelterHp = Math.max(
            0,
            sim.shelterHp - dmg * (sim.sanctuaryLeft > 0 ? 0.35 : 1),
          );
          if (
            sim.shelterHp < sim.shelterMaxHp * 0.72 &&
            sim.personality === 'RAGE' &&
            !sim.playedCines.has('RAGE_PROTECTS')
          ) {
            sim.playedCines.add('RAGE_PROTECTS');
            startCinematic('RAGE_PROTECTS');
          } else if (
            sim.shelterHp < sim.shelterMaxHp * 0.5 &&
            sim.personality === 'RAGE' &&
            !sim.playedCines.has('RAGE_SILENCED')
          ) {
            sim.playedCines.add('RAGE_SILENCED');
            startCinematic('RAGE_SILENCED');
          } else if (sim.combatClock - sim.lastContextualBarkAt > 14) {
            sim.lastContextualBarkAt = sim.combatClock;
            triggerKaelContextualDialogue(
              sim.personality === 'SORROW' ? 'SORROW' : 'RAGE',
              'PROTECT_ALLY',
              2.8,
            );
          }
        },
        onRingImpact: (rx, rz, rRad) => {
          gameAudio.playChiptuneExplosion();
          spawnShockwave(rx, rz, rRad, 1, 0.2, 0.25, 0.45);
        },
        onCrossImpact: (cx, cz, cRad) => {
          gameAudio.playChiptuneExplosion();
          spawnShockwave(cx, cz, cRad * 0.8, 0.75, 0.25, 1.0, 0.55);
          if (cameraShakeOn) sim.shake = Math.max(sim.shake, 0.35);
        },
        onSupportBuff: (bx, bz) => {
          gameAudio.playPowerupChime();
          spawnShockwave(bx, bz, 7.5, 0.25, 0.85, 1.0, 0.5);
        },
        onMimicAmbush: (mx, mz) => {
          gameAudio.playErrorBuzz();
          spawnParticles(mx, 1.0, mz, 14, 0.85, 0.2, 1.0, 4.5, 0.18, 0.5);
          spawnFloatingNum(mx, 2.0, mz, 'MIMIC AMBUSH!', '#c084fc');
        },
        onSpawnProjectile: (px, py, pz, dx, dz, dmg) => {
          const ok = spawnProjectile(
            false,
            px,
            py,
            pz,
            dx,
            dz,
            11.5,
            dmg,
            0.78,
            0.25,
            1,
            0.4,
          );
          if (ok) gameAudio.playArcadeLaser();
          return ok;
        },
        onSpawnHazardZone: (hx, hz, hRad) => {
          let sporeCount = 0;
          for (let hi = 0; hi < hazardVentsRef.current.length; hi++) {
            if (hazardVentsRef.current[hi].id.startsWith('spore-')) {
              sporeCount += 1;
            }
          }
          if (sporeCount < 3) {
            hazardVentsRef.current.push({
              id: `spore-${sim.sporeSeq++}`,
              position: [
                THREE.MathUtils.clamp(hx, -20, 20),
                0,
                THREE.MathUtils.clamp(hz, -20, 20),
              ],
              radius: hRad,
              charge: 0.05,
            });
          }
        },
        onSummonAdds: (specs) =>
          spawnEnemiesBatch(
            specs.map((sp) => ({...sp, role: 'SUMMONED' as CreatureRole})),
          ),
        onBossPhaseChange: (phase) => {
          gameAudio.playBossPhaseTransition(phase);
          pushCombatCallout(`GUARDIAN · PHASE ${phase}`, '#F0C574', 1.8, {
            dedupeKey: `BOSS_PHASE_${phase}`,
            icon: 'boss',
          });
          triggerImpactEmphasis(reducedFlashing ? 0.032 : 0.048);
          const seraph = enemiesLogicRef.current.find(
            (e) => e.kind === 'MOURNING_KING' && e.alive,
          );
          if (seraph) {
            spawnAbilityWorldVfx(
              phase >= 3 ? 'CONVERGENCE_SEAL' : 'LAMENT_RIBBONS',
              seraph.x,
              seraph.z,
              seraph.rotY,
              phase >= 3 ? 8.2 : 6.8,
              0.9,
              phase >= 3 ? '#F27B52' : '#A996D6',
              '#F3CE80',
            );
            spawnParticles(
              seraph.x,
              2.2,
              seraph.z,
              20,
              phase >= 3 ? 0.96 : 0.66,
              phase >= 3 ? 0.55 : 0.58,
              phase >= 3 ? 0.34 : 0.92,
              6.2,
              0.18,
              0.72,
              phase >= 3 ? 'SHARD' : 'MOTE',
            );
            triggerDirectionalKick(
              sim.pos.x - seraph.x,
              sim.pos.z - seraph.z,
              0.26,
            );
          }
          const isArchitect =
            mode === 'STORY' && storyChapterId === 'CH6_CONVERGENCE';
          if (phase === 2) {
            if (!isArchitect && !sim.playedCines.has('SORROW_RESOLVE')) {
              sim.playedCines.add('SORROW_RESOLVE');
              startCinematic('SORROW_RESOLVE');
            } else {
              setDialogue(
                'BOSS',
                isArchitect ? 'Architect' : 'Furious',
                isArchitect
                  ? 'THE ARCHITECT: "Phase 2 — Harmony is fragile! Watch it crack when old wounds reopen!"'
                  : 'Phase 2 — My ceremonial armor breaks, yet the grief remains!',
                3.8,
              );
            }
          } else if (phase === 3) {
            setDialogue(
              'BOSS',
              isArchitect ? 'Architect' : 'Grief',
              isArchitect
                ? 'THE ARCHITECT: "Phase 3 — If you truly choose courage AND compassion, then shatter the Sovereign Seal!"'
                : 'Phase 3 — Look upon the memories you abandoned, Kael!',
              4.0,
            );
          }
        },
      };

      const prPool = poolsRef.current.projectiles;
      let stepAiAccMs = 0;
      let stepProjAccMs = 0;

      // Interleaved Authoritative Substep Loop:
      // Steps ability/attack hit windows, dash collisions, Mirror/Allies, Enemy AI, AND projectiles
      // at synchronized simStepDt slices so slow frames (15-20 FPS) never skip hit windows or cause
      // temporal collision mismatch between moving enemies and fast projectiles!
      for (let stepI = 0; stepI < timeSlice.substeps; stepI++) {
        if (canStepCombatSubsteps) {
          // 1. Authoritative Ability Execution Window
          if (sim.activeAbility) {
            const ab = sim.activeAbility;
            ab.elapsed += simStepDt;
            const abPhase = Math.min(1, ab.elapsed / Math.max(0.01, ab.timeline.total));
            kaelRigStateRef.current.activeAbilityId = ab.abilityId;
            kaelRigStateRef.current.abilityPhase = abPhase;
            kaelRigStateRef.current.abilityWindupRatio = ab.timeline.windupEndRatio;
            kaelRigStateRef.current.abilityActiveEndRatio = ab.timeline.activeEndRatio;
            kaelRigStateRef.current.abilityTrailTilt = ab.timeline.trailTilt;
            kaelRigStateRef.current.abilityTrailReach = ab.timeline.trailReach;
            kaelRigStateRef.current.abilityPersonality = ab.personalitySnapshot;
            kaelRigStateRef.current.abilityVfxStyle = ab.timeline.vfxStyle;
            kaelRigStateRef.current.abilityReleased = ab.released;

            if (!ab.released && ab.elapsed >= ab.timeline.releaseAt) {
              executeAbilityRelease(ab);
              kaelRigStateRef.current.abilityReleased = true;
            }
            if (ab.elapsed >= ab.timeline.total) {
              sim.activeAbility = null;
              kaelRigStateRef.current.activeAbilityId = null;
              kaelRigStateRef.current.abilityPersonality = undefined;
              kaelRigStateRef.current.abilityPhase = 0;
              kaelRigStateRef.current.abilityReleased = false;
            }
          } else {
            kaelRigStateRef.current.activeAbilityId = null;
            kaelRigStateRef.current.abilityPersonality = undefined;
            kaelRigStateRef.current.abilityPhase = 0;
            kaelRigStateRef.current.abilityReleased = false;
          }

          // 2. Authoritative Basic Attack & Combo Hit Window
          if (sim.activeAttack) {
            const aa = sim.activeAttack;
            aa.elapsed += simStepDt;
            kaelRigStateRef.current.attackPhase = Math.min(
              1,
              aa.elapsed / Math.max(0.01, aa.timeline.total),
            );
            kaelRigStateRef.current.attackTimer = Math.max(
              0,
              aa.timeline.total - aa.elapsed,
            );
            const activeEnd = aa.timeline.anticipation + aa.timeline.strike;
            const attackCtx: AttackSourceContext = {
              personality: aa.personalitySnapshot,
              weapon: aa.weaponSnapshot,
              attackExecId: aa.execId,
              isCounter: aa.counterActive,
              isFinisher: aa.combo === 2,
              isDashStrike: Boolean(aa.isDashStrike),
              fromEcho: false,
            };

            if (!aa.hitFired && aa.elapsed >= aa.timeline.hitAt) {
              aa.hitFired = true;
              const snapSoul = aa.personalitySnapshot;
              const wId = aa.weaponSnapshot;
              const isBow = wId === 'SPIRIT_BOW';

              if (isBow) {
                const isSorrow = snapSoul === 'SORROW';
                const isConv = snapSoul === 'CONVERGENCE';
                const bowSpecs: Array<Parameters<typeof spawnProjectileBatch>[0][number]> = [];
                if (snapSoul === 'RAGE') {
                  const angles =
                    aa.combo === 2
                      ? [-0.18, 0, 0.18]
                      : aa.combo === 1 && (sim.frenzyLeft > 0 || aa.wRank >= 2)
                        ? [-0.07, 0.07]
                        : [0];
                  const arrowDmg =
                    aa.combo === 2
                      ? aa.dmg * 0.58
                      : angles.length > 1
                        ? aa.dmg * 0.62
                        : aa.dmg * 0.95;
                  for (const ang of angles) {
                    const cs = Math.cos(ang);
                    const sn = Math.sin(ang);
                    const ax = aa.fx * cs - aa.fz * sn;
                    const az = aa.fx * sn + aa.fz * cs;
                    bowSpecs.push({
                      fromPlayer: true,
                      x: sim.pos.x + ax * 0.95,
                      y: 1.05,
                      z: sim.pos.z + az * 0.95,
                      dx: ax,
                      dz: az,
                      speed: aa.projectileSpeed,
                      damage: arrowDmg,
                      r: 0.98,
                      g: 0.38,
                      b: 0.28,
                      radius: aa.combo === 2 ? 0.44 : 0.38,
                      piercing: false,
                      source: attackCtx,
                      kind: 'ARROW',
                    });
                  }
                } else if (isSorrow) {
                  const extraTwin = sim.activeAbyssUpgrades.includes('TWIN_FANG');
                  const angles = extraTwin ? [-0.12, 0, 0.12] : [0];
                  for (const ang of angles) {
                    const cs = Math.cos(ang);
                    const sn = Math.sin(ang);
                    const ax = aa.fx * cs - aa.fz * sn;
                    const az = aa.fx * sn + aa.fz * cs;
                    bowSpecs.push({
                      fromPlayer: true,
                      x: sim.pos.x + ax * 0.95,
                      y: 1.05,
                      z: sim.pos.z + az * 0.95,
                      dx: ax,
                      dz: az,
                      speed: aa.projectileSpeed + 4,
                      damage: aa.boltDmg * (aa.combo === 2 ? 1.24 : 1.12),
                      r: 0.48,
                      g: 0.86,
                      b: 0.96,
                      radius: aa.combo === 2 ? 0.5 : 0.4,
                      piercing: true,
                      source: attackCtx,
                      kind: 'ARROW',
                    });
                  }
                } else {
                  const angles = aa.combo === 2 ? [-0.15, 0, 0.15] : [-0.06, 0.06];
                  for (let idx = 0; idx < angles.length; idx++) {
                    const ang = angles[idx];
                    const cs = Math.cos(ang);
                    const sn = Math.sin(ang);
                    const ax = aa.fx * cs - aa.fz * sn;
                    const az = aa.fx * sn + aa.fz * cs;
                    const isGold = angles.length === 3 && idx === 1;
                    const isLeft = idx === 0;
                    bowSpecs.push({
                      fromPlayer: true,
                      x: sim.pos.x + ax * 0.95,
                      y: 1.05,
                      z: sim.pos.z + az * 0.95,
                      dx: ax,
                      dz: az,
                      speed: aa.projectileSpeed + 4,
                      damage: aa.dmg * (aa.combo === 2 ? 0.62 : 0.68),
                      r: isGold ? 0.96 : isLeft ? 0.98 : 0.48,
                      g: isGold ? 0.82 : isLeft ? 0.42 : 0.86,
                      b: isGold ? 0.48 : isLeft ? 0.34 : 0.96,
                      radius: isGold ? 0.5 : 0.4,
                      piercing: true,
                      source: attackCtx,
                      kind: 'ARROW',
                    });
                  }
                }

                if (spawnProjectileBatch(bowSpecs)) {
                  if (aa.combo === 2) sim.tutorialFlags.combo3 = true;
                  if (isSorrow) {
                    sim.resolve = Math.min(100, sim.resolve + 5);
                    sim.emotionalBalance = Math.min(100, sim.emotionalBalance + 4);
                  }
                  gameAudio.playBowRelease(
                    aa.combo === 2 || Boolean(aa.isDashStrike),
                    isSorrow,
                  );
                  spawnDirectionalParticlesFromPool(
                    poolsRef.current.particles,
                    sim.pos.x + aa.fx * 0.95,
                    1.05,
                    sim.pos.z + aa.fz * 0.95,
                    aa.fx,
                    aa.fz,
                    0.7,
                    aa.combo === 2 ? 7 : 4,
                    isConv ? 0.96 : isSorrow ? 0.52 : 0.98,
                    isConv ? 0.82 : isSorrow ? 0.86 : 0.42,
                    isConv ? 0.48 : isSorrow ? 0.96 : 0.3,
                    4.8,
                    0.12,
                    0.26,
                    isSorrow ? 'MOTE' : 'SPARK',
                  );
                } else {
                  sim.attackCd = 0.12;
                  sim.nextAttackCombo = aa.combo;
                  pushCombatCallout('PROJECTILE POOL FULL', '#F0C574', 0.9, {
                    dedupeKey: 'PROJ_CAP',
                    icon: 'attack',
                  });
                }
              }

              if (
                !isBow &&
                mode === 'HQ' &&
                Math.hypot(
                  sim.pos.x - HQ_DUMMY_POS[0],
                  sim.pos.z - HQ_DUMMY_POS[2],
                ) < 4.2
              ) {
                dummyHitFlashRef.current = 0.18;
                sim.lastHitDealtAt = sim.combatClock;
                sim.fury = Math.min(100, sim.fury + 12);
                sim.resolve = Math.min(100, sim.resolve + 12);
                sim.resonance = Math.min(100, sim.resonance + 15);
                spawnFloatingNum(
                  HQ_DUMMY_POS[0],
                  2.0,
                  HQ_DUMMY_POS[2],
                  `${Math.round(aa.atkBase)}`,
                  '#fbbf24',
                );
                spawnParticles(
                  HQ_DUMMY_POS[0],
                  1.1,
                  HQ_DUMMY_POS[2],
                  10,
                  1,
                  0.6,
                  0.2,
                  4,
                  0.16,
                  0.35,
                );
              }

              if (!isBow && (snapSoul === 'RAGE' || snapSoul === 'CONVERGENCE')) {
                if (aa.combo === 2) sim.tutorialFlags.combo3 = true;
                const isFin = aa.combo === 2;
                gameAudio.playWeaponSwing(wId, isFin, false, Boolean(aa.isDashStrike));

                if (wId === 'GAUNTLETS' && aa.combo === 2) {
                  spawnShockwave(
                    sim.pos.x + aa.fx * 1.3,
                    sim.pos.z + aa.fz * 1.3,
                    2.8,
                    1,
                    0.25,
                    0.3,
                    0.28,
                  );
                }
                if (wId === 'GRAVITY_HAMMER' && (aa.combo === 2 || aa.isDashStrike)) {
                  const gX = sim.pos.x + aa.fx * 1.6;
                  const gZ = sim.pos.z + aa.fz * 1.6;
                  spawnShockwave(
                    gX,
                    gZ,
                    aa.combo === 2 ? 4.8 : 3.4,
                    snapSoul === 'CONVERGENCE' ? 0.96 : 0.95,
                    snapSoul === 'CONVERGENCE' ? 0.82 : 0.42,
                    snapSoul === 'CONVERGENCE' ? 0.48 : 0.3,
                    0.4,
                  );
                  if (aa.combo === 2) {
                    spawnAbilityWorldVfx(
                      'RUPTURE_CRACK',
                      gX,
                      gZ,
                      sim.rotY,
                      4.6,
                      0.52,
                      snapSoul === 'CONVERGENCE' ? '#F3CE80' : '#C64C45',
                      '#F3CE80',
                    );
                  }
                  if (aa.combo === 2 && aa.wRank >= 2) {
                    sim.resonance = Math.min(100, sim.resonance + 10);
                    for (const e of enemiesLogicRef.current) {
                      if (!e.alive || e.kind === 'MOURNING_KING') continue;
                      const pdx = gX - e.x;
                      const pdz = gZ - e.z;
                      const pd = Math.hypot(pdx, pdz);
                      if (pd > 0.6 && pd < 5.6) {
                        e.vx += (pdx / pd) * 5.2;
                        e.vz += (pdz / pd) * 5.2;
                      }
                    }
                  }
                }
                if (
                  (wId === 'KATANA' && aa.combo === 2 && aa.wRank >= 2) ||
                  (aa.combo === 2 &&
                    progression.equippedImprints?.includes('IMPRINT_HOLLOW'))
                ) {
                  spawnProjectile(
                    true,
                    sim.pos.x + aa.fx * 0.9,
                    0.95,
                    sim.pos.z + aa.fz * 0.9,
                    aa.fx,
                    aa.fz,
                    22,
                    aa.atkBase * 0.52,
                    1.0,
                    0.2,
                    0.3,
                    0.52,
                    true,
                    attackCtx,
                    'WAVE',
                  );
                }
                if (wId === 'TWIN_BLADES' && aa.combo === 2 && aa.wRank >= 2) {
                  sim.resonance = Math.min(100, sim.resonance + 8);
                }

                if (
                  mode !== 'TRAINING_ARENA' &&
                  !wrathBarrierBrokenRef.current &&
                  Math.hypot(
                    -14.5 - (sim.pos.x + aa.fx * 1.3),
                    1.5 - (sim.pos.z + aa.fz * 1.3),
                  ) < 2.6
                ) {
                  triggerWrathBarrierBreak();
                }

                if (mode !== 'TRAINING_ARENA') {
                  for (const dObj of destructiblesRef.current) {
                    if (
                      !dObj.broken &&
                      Math.hypot(
                        dObj.position[0] - (sim.pos.x + aa.fx * 1.3),
                        dObj.position[2] - (sim.pos.z + aa.fz * 1.3),
                      ) < (dObj.kind === 'BARRIER' ? 3.0 : 2.3)
                    ) {
                      triggerDestructibleBreak(dObj, attackCtx);
                    }
                  }
                }
              }

              if (!isBow && (snapSoul === 'SORROW' || snapSoul === 'CONVERGENCE')) {
                const baseCount = wId === 'TWIN_BLADES' ? 2 : 1;
                const spreadCount = sim.activeAbyssUpgrades.includes('TWIN_FANG')
                  ? Math.max(3, baseCount)
                  : baseCount;
                const projKind =
                  wId === 'KATANA' ||
                  wId === 'SCYTHE' ||
                  wId === 'GRAVITY_HAMMER'
                    ? 'WAVE'
                    : wId === 'TWIN_BLADES'
                      ? 'ARROW'
                      : 'BOLT';
                const sSpecs: Array<Parameters<typeof spawnProjectileBatch>[0][number]> = [];
                for (let sIdx = 0; sIdx < spreadCount; sIdx++) {
                  const angOffset =
                    spreadCount === 1
                      ? 0
                      : spreadCount === 2
                        ? (sIdx === 0 ? -0.14 : 0.14)
                        : (sIdx - 1) * 0.24;
                  const c = Math.cos(angOffset);
                  const sn = Math.sin(angOffset);
                  const sx = aa.fx * c - aa.fz * sn;
                  const sz = aa.fx * sn + aa.fz * c;
                  sSpecs.push({
                    fromPlayer: true,
                    x: sim.pos.x + sx * 0.85,
                    y: 0.95,
                    z: sim.pos.z + sz * 0.85,
                    dx: sx,
                    dz: sz,
                    speed: aa.projectileSpeed,
                    damage: aa.boltDmg,
                    r: snapSoul === 'CONVERGENCE' ? 0.96 : 0.35,
                    g: snapSoul === 'CONVERGENCE' ? 0.82 : 0.84,
                    b: snapSoul === 'CONVERGENCE' ? 0.5 : 0.98,
                    radius: aa.projectileRadius,
                    piercing:
                      wId === 'GRAVITY_HAMMER' ||
                      ((wId === 'KATANA' || wId === 'SCYTHE') && aa.combo === 2),
                    source: attackCtx,
                    kind: projKind,
                  });
                }
                const spawnedSorrow = spawnProjectileBatch(sSpecs);
                if (snapSoul === 'SORROW' && !spawnedSorrow) {
                  sim.attackCd = 0.12;
                  sim.nextAttackCombo = aa.combo;
                  pushCombatCallout('PROJECTILE POOL FULL', '#F0C574', 0.9, {
                    dedupeKey: 'PROJ_CAP',
                    icon: 'attack',
                  });
                } else {
                  if (aa.combo === 2) sim.tutorialFlags.combo3 = true;
                  if (snapSoul === 'SORROW') {
                    gameAudio.playWeaponSwing(wId, aa.combo === 2, true, Boolean(aa.isDashStrike));
                  }
                  if (wId === 'SCYTHE') {
                    for (const e of enemiesLogicRef.current) {
                      if (
                        e.alive &&
                        Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < 5.2
                      ) {
                        e.stunTimer = Math.max(e.stunTimer, 0.55);
                        if (aa.wRank >= 2)
                          sim.resonance = Math.min(100, sim.resonance + 4);
                      }
                    }
                  }
                  if (wId === 'GRAVITY_HAMMER') {
                    const pullX = sim.pos.x + aa.fx * 3.4;
                    const pullZ = sim.pos.z + aa.fz * 3.4;
                    spawnShockwave(pullX, pullZ, 4.4, 0.54, 0.78, 0.98, 0.42);
                    for (const e of enemiesLogicRef.current) {
                      if (!e.alive) continue;
                      const pdx = pullX - e.x;
                      const pdz = pullZ - e.z;
                      const pd = Math.hypot(pdx, pdz);
                      if (pd < 5.6) {
                        e.stunTimer = Math.max(e.stunTimer, 0.65);
                        if (e.kind !== 'MOURNING_KING' && pd > 0.5) {
                          e.vx += (pdx / pd) * 4.5;
                          e.vz += (pdz / pd) * 4.5;
                        }
                      }
                    }
                  }
                  sim.resolve = Math.min(100, sim.resolve + 4);
                  sim.emotionalBalance = Math.min(100, sim.emotionalBalance + 4);
                }
              }
            }

            if (
              aa.weaponSnapshot !== 'SPIRIT_BOW' &&
              (aa.personalitySnapshot === 'RAGE' ||
                aa.personalitySnapshot === 'CONVERGENCE') &&
              aa.elapsed >= aa.timeline.hitAt &&
              aa.elapsed <= activeEnd
            ) {
              const wId = aa.weaponSnapshot;
              const minDot =
                wId === 'SCYTHE'
                  ? -0.55
                  : wId === 'GRAVITY_HAMMER'
                    ? -0.35
                    : wId === 'KATANA' || wId === 'TWIN_BLADES'
                      ? -0.15
                      : 0.15;
              let hitAny = false;

              if (
                !aa.hitEnemyIds.has('MIRROR_BOSS') &&
                (mode === 'MIRROR_DUEL' ||
                  (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
                mirrorRef.current.active &&
                mirrorRef.current.hp > 0
              ) {
                const m = mirrorRef.current;
                const mdx = m.x - sim.pos.x;
                const mdz = m.z - sim.pos.z;
                const mdist = Math.hypot(mdx, mdz);
                if (mdist <= aa.reach + 0.85) {
                  const mdot =
                    (mdx * aa.fx + mdz * aa.fz) / Math.max(0.01, mdist);
                  if (mdot > minDot || mdist < 1.9) {
                    aa.hitEnemyIds.add('MIRROR_BOSS');
                    const mDmg = Math.round(
                      aa.dmg * (m.sanctuaryLeft > 0 ? 0.45 : 1.0),
                    );
                    m.hp = Math.max(0, m.hp - mDmg);
                    m.hitFlash = 0.18;
                    m.playerBasicStreak += 1;
                    m.vx += (mdx / Math.max(0.1, mdist)) * 4;
                    m.vz += (mdz / Math.max(0.1, mdist)) * 4;
                    sim.comboCount += 1;
                    sim.comboTimer = 3.2;
                    sim.resonance = Math.min(100, sim.resonance + 6);
                    spawnFloatingNum(m.x, 2.0, m.z, `${mDmg}`, '#fb7185');
                    hitAny = true;
                  }
                }
              }

              if (mode === 'WARDEN_CLASH') {
                for (const rf of aiRosterRef.current) {
                  if (
                    aa.hitEnemyIds.has(rf.id) ||
                    rf.team !== 'RIVAL' ||
                    rf.respawnLeft > 0 ||
                    rf.hp <= 0
                  )
                    continue;
                  const rdist = Math.hypot(rf.x - sim.pos.x, rf.z - sim.pos.z);
                  if (rdist <= aa.reach + 0.8) {
                    aa.hitEnemyIds.add(rf.id);
                    rf.hp = Math.max(0, rf.hp - Math.round(aa.dmg));
                    rf.hitFlash = 0.15;
                    spawnFloatingNum(
                      rf.x,
                      2.0,
                      rf.z,
                      `${Math.round(aa.dmg)}`,
                      '#fb7185',
                    );
                    if (rf.hp <= 0) {
                      rf.respawnLeft = 5.0;
                      sim.controlPlayerScore = Math.min(
                        100,
                        sim.controlPlayerScore + 8,
                      );
                      sim.combatScore += 150;
                    }
                    hitAny = true;
                  }
                }
              }

              for (const e of enemiesLogicRef.current) {
                if (!e.alive || e.hp <= 0 || aa.hitEnemyIds.has(e.id)) continue;
                const dx = e.x - sim.pos.x;
                const dz = e.z - sim.pos.z;
                const dist = Math.hypot(dx, dz);
                if (dist <= aa.reach + e.radius) {
                  const dot = (dx * aa.fx + dz * aa.fz) / Math.max(0.01, dist);
                  if (dot > minDot || dist < 1.9) {
                    aa.hitEnemyIds.add(e.id);
                    const enemyFwdX = -Math.sin(e.rotY);
                    const enemyFwdZ = -Math.cos(e.rotY);
                    const fromBack =
                      (dx * enemyFwdX + dz * enemyFwdZ) / Math.max(0.1, dist) >
                      0.25;
                    damageEnemy(
                      e,
                      aa.dmg,
                      aa.armorBreakMult,
                      wId === 'SCYTHE'
                        ? -2.2
                        : aa.combo === 2
                          ? 6.5
                          : 3.8,
                      fromBack,
                      aa.combo === 2 ? 7.6 : 0,
                      aa.counterActive,
                      false,
                      attackCtx,
                    );
                    if (wId === 'SCYTHE' && aa.combo === 2) {
                      const siphon = aa.wRank >= 2 ? 10 : 6;
                      sim.hp = Math.min(sim.maxHp, sim.hp + siphon);
                    }
                    hitAny = true;
                  }
                }
              }
              if (hitAny) {
                if (aa.isDashStrike) {
                  pushCombatCallout('DASH STRIKE', '#62CADF', 1.1, {
                    dedupeKey: `DASH_STRIKE_${aa.execId}`,
                    icon: 'dodge',
                  });
                } else if (aa.combo === 2) {
                  pushCombatCallout('COMBO FINISHER', '#ED535F', 1.1, {
                    dedupeKey: `FINISHER_${aa.execId}`,
                    icon: 'attack',
                  });
                  if (aa.personalitySnapshot === 'CONVERGENCE') {
                    triggerKaelContextualDialogue(
                      'CONVERGENCE',
                      'COMBO_CHAIN',
                      2.6,
                    );
                  }
                }
                if (
                  aa.counterActive &&
                  sim.combatClock - sim.lastContextualBarkAt > 10
                ) {
                  sim.lastContextualBarkAt = sim.combatClock;
                  triggerKaelContextualDialogue(
                    aa.personalitySnapshot,
                    aa.personalitySnapshot === 'CONVERGENCE'
                      ? 'COMBO_CHAIN'
                      : 'COUNTER',
                    2.8,
                  );
                }
              }
            }

            if (aa.elapsed >= aa.timeline.total) {
              sim.activeAttack = null;
              kaelRigStateRef.current.attackTimer = 0;
              kaelRigStateRef.current.attackPhase = 0;
              kaelRigStateRef.current.isDashStrike = false;
            }
          }

          // 3. Rage / Convergence Dash Collision (per substep for frame-rate parity)
          if (
            sim.dashActive > 0 &&
            (sim.personality === 'RAGE' || sim.personality === 'CONVERGENCE')
          ) {
            for (const e of enemiesLogicRef.current) {
              if (!e.alive || e.hitFlash > 0) continue;
              if (Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z) < e.radius + 1.35) {
                damageEnemy(
                  e,
                  (18 + (sim.abilityTier - 1) * 4) *
                    (sim.convergenceLeft > 0 ? 1.2 : 1),
                  1.25,
                  5,
                );
              }
            }
          }

          // 4. Mirror Reflection, Story Allies, AI Team Clash (temporally aligned at simStepDt)
          if (
            (mode === 'MIRROR_DUEL' ||
              (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
            mirrorRef.current.active
          ) {
            stepMirrorReflection(
              mirrorRef.current,
              sim.pos.x,
              sim.pos.z,
              sim.personality,
              encScaling.dmgMult,
              simStepDt,
              {
                onAdaptNotice: (msg) => {
                  setDialogue('BOSS', 'Adaptive', msg, 2.6);
                },
                onMirrorShot: (mx, my, mz, dx, dz, dmg, isBlue) => {
                  const ok = spawnProjectile(
                    false,
                    mx,
                    my,
                    mz,
                    dx,
                    dz,
                    15,
                    dmg,
                    isBlue ? 0.25 : 1.0,
                    isBlue ? 0.8 : 0.22,
                    isBlue ? 1.0 : 0.35,
                    0.48,
                  );
                  if (ok) gameAudio.playArcadeLaser();
                  return ok;
                },
                onMirrorRing: (rx, rz, rad, dmg) => {
                  gameAudio.playChiptuneExplosion();
                  spawnShockwave(rx, rz, rad, 1, 0.2, 0.3, 0.45);
                  if (
                    Math.hypot(sim.pos.x - rx, sim.pos.z - rz) <= rad &&
                    sim.invulnTimer <= 0
                  ) {
                    const hit = computeIncomingPlayerDamage(
                      dmg,
                      sim.personality,
                      sim.sanctuaryLeft,
                      progression.equippedFragments,
                      sim.emotionalBalance,
                      echoWardNear,
                    );
                    sim.lastDamagedAt = sim.combatClock;
                    sim.hp = Math.max(0, sim.hp - hit);
                    sim.invulnTimer = 0.6;
                    sim.combatHint = 'Mirror Rupture — Space to Perfect Dodge!';
                    sim.combatHintTimer = 2.8;
                    spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `-${hit}`, '#f43f5e');
                  }
                },
                onMirrorSlashHit: (dmg) => {
                  if (sim.invulnTimer > 0) return;
                  const hit = computeIncomingPlayerDamage(
                    dmg,
                    sim.personality,
                    sim.sanctuaryLeft,
                    progression.equippedFragments,
                    sim.emotionalBalance,
                    echoWardNear,
                  );
                  sim.lastDamagedAt = sim.combatClock;
                  sim.hp = Math.max(0, sim.hp - hit);
                  sim.invulnTimer = 0.55;
                  gameAudio.playMeleePunch();
                  spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `-${hit}`, '#f43f5e');
                },
              },
              arenaTheme,
            );
          }

          if (mode === 'STORY' && aiRosterRef.current.length > 0) {
            stepStoryAllies(
              aiRosterRef.current,
              enemiesLogicRef.current,
              sim.pos.x,
              sim.pos.z,
              simStepDt,
              arenaTheme,
              {
                onAllyShoot: (ax, ay, az, dx, dz, dmg) =>
                  spawnProjectile(
                    true,
                    ax,
                    ay,
                    az,
                    dx,
                    dz,
                    20,
                    dmg,
                    0.45,
                    0.86,
                    0.96,
                    0.38,
                    false,
                    {
                      personality: 'SORROW',
                      weapon: 'KATANA',
                      attackExecId: 0,
                      fromEcho: true,
                    },
                  ),
                onAllyMeleeHit: (targetEnemy, dmg) => {
                  damageEnemy(
                    targetEnemy,
                    dmg,
                    1.1,
                    2.0,
                    false,
                    0,
                    false,
                    true,
                  );
                },
              },
            );
          }

          if (mode === 'WARDEN_CLASH' || mode === 'FRACTURE_CONTROL') {
            stepAiTeamFighters(
              aiRosterRef.current,
              controlZonePos,
              sim.pos.x,
              sim.pos.z,
              diffConf.dmgMult,
              simStepDt,
              {
                onShoot: (fromAlly, fx, fy, fz, dx, dz, dmg) =>
                  spawnProjectile(
                    fromAlly,
                    fx,
                    fy,
                    fz,
                    dx,
                    dz,
                    14,
                    dmg,
                    fromAlly ? 0.25 : 1.0,
                    fromAlly ? 0.8 : 0.22,
                    fromAlly ? 1.0 : 0.35,
                    0.36,
                  ),
                onHitPlayer: (dmg, label) => {
                  if (sim.invulnTimer > 0) return;
                  const hit = computeIncomingPlayerDamage(
                    dmg,
                    sim.personality,
                    sim.sanctuaryLeft,
                    progression.equippedFragments,
                    sim.emotionalBalance,
                    echoWardNear,
                  );
                  sim.lastDamagedAt = sim.combatClock;
                  sim.hp = Math.max(0, sim.hp - hit);
                  sim.invulnTimer = 0.55;
                  sim.combatHint = label;
                  sim.combatHintTimer = 2.5;
                  spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `-${hit}`, '#f43f5e');
                },
                onZoneTick: (allyCount, rivalCount) => {
                  if (mode !== 'WARDEN_CLASH') return;
                  const playerInZone =
                    Math.hypot(
                      sim.pos.x - controlZonePos[0],
                      sim.pos.z - controlZonePos[2],
                    ) < 5.0
                      ? 1
                      : 0;
                  const totAlly = allyCount + playerInZone;
                  if (totAlly > rivalCount) {
                    sim.controlPlayerScore = Math.min(
                      100,
                      sim.controlPlayerScore + simStepDt * 7.5,
                    );
                  } else if (rivalCount > totAlly) {
                    sim.controlEnemyScore = Math.min(
                      100,
                      sim.controlEnemyScore + simStepDt * 6.5,
                    );
                  }
                },
              },
            );
          }

          // 5. Enemy AI & Movement (updates authoritative spatial index at end of substep)
          const aiT0 = detailedPerf ? performance.now() : 0;
          stepEnemyAiList(
            enemiesLogicRef.current,
            enemyRuntimeMapRef.current,
            sim.pos.x,
            sim.pos.z,
            sim.sanctuaryLeft > 0,
            mode,
            simStepDt,
            aiCallbacks,
            arenaTheme,
            gameplayRngRef.current,
            expeditionBalance.maxSimultaneousAttackers,
          );
          if (detailedPerf) stepAiAccMs += performance.now() - aiT0;
        }

        // 6. Projectiles Stepped in Same Substep as Enemy AI (eliminates temporal collision mismatch!)
        const projT0 = detailedPerf ? performance.now() : 0;
        for (let i = 0; i < prPool.length; i++) {
          const pr = prPool[i];
          if (!pr.active) continue;
          pr.life -= simStepDt;
          pr.prevX = pr.x;
          pr.prevZ = pr.z;
          pr.x += pr.vx * simStepDt;
          pr.z += pr.vz * simStepDt;
          if (
            pr.life <= 0 ||
            !Number.isFinite(pr.x) ||
            !Number.isFinite(pr.z) ||
            Math.abs(pr.x) > 26 ||
            Math.abs(pr.z) > 26
          ) {
            pr.active = false;
            pr.hitIds.clear();
            continue;
          }
          if (pr.fromPlayer) {
            const projCtx: AttackSourceContext = {
              personality: pr.sourcePersonality,
              weapon: pr.sourceWeapon,
              attackExecId: pr.attackExecId,
              isCounter: Boolean(pr.isCounter),
            };
            const segMidX = (pr.prevX + pr.x) * 0.5;
            const segMidZ = (pr.prevZ + pr.z) * 0.5;
            const segHalf = Math.hypot(pr.x - pr.prevX, pr.z - pr.prevZ) * 0.5;
            queryEnemiesNear(
              enemiesLogicRef.current,
              segMidX,
              segMidZ,
              segHalf + pr.radius + 0.5,
              _broadphaseScratch,
            );
            for (let bi = 0; bi < _broadphaseScratch.length; bi++) {
              const e = _broadphaseScratch[bi];
              if (!e.alive || e.hp <= 0 || pr.hitIds.has(e.id)) continue;
              const hitRad = e.radius + pr.radius;
              if (
                distPointToSegmentSq(e.x, e.z, pr.prevX, pr.prevZ, pr.x, pr.z) <=
                hitRad * hitRad
              ) {
                pr.hitIds.add(e.id);
                const dealtDmg = pr.damage;
                if (!pr.piercing) pr.active = false;
                else pr.damage *= 0.82;
                const projArmorMult =
                  pr.sourceWeapon === 'SPIRIT_BOW'
                    ? WEAPONS.SPIRIT_BOW.armorBreakMult
                    : 1.0;
                damageEnemy(
                  e,
                  dealtDmg,
                  projArmorMult,
                  2.2,
                  false,
                  0,
                  false,
                  false,
                  projCtx,
                );
                if (!pr.active) break;
              }
            }
            if (
              pr.active &&
              mode === 'HQ' &&
              !pr.hitIds.has('HQ_DUMMY') &&
              distPointToSegmentSq(
                HQ_DUMMY_POS[0],
                HQ_DUMMY_POS[2],
                pr.prevX,
                pr.prevZ,
                pr.x,
                pr.z,
              ) <=
                (0.95 + pr.radius) * (0.95 + pr.radius)
            ) {
              pr.hitIds.add('HQ_DUMMY');
              if (!pr.piercing) pr.active = false;
              dummyHitFlashRef.current = 0.18;
              sim.lastHitDealtAt = sim.combatClock;
              sim.fury = Math.min(100, sim.fury + 10);
              sim.resolve = Math.min(100, sim.resolve + 10);
              sim.resonance = Math.min(100, sim.resonance + 12);
              spawnFloatingNum(
                HQ_DUMMY_POS[0],
                2.0,
                HQ_DUMMY_POS[2],
                `${Math.round(pr.damage)}`,
                pr.sourcePersonality === 'SORROW' ? '#9BD8DD' : '#F3CE80',
              );
              spawnParticles(
                HQ_DUMMY_POS[0],
                1.1,
                HQ_DUMMY_POS[2],
                8,
                pr.r,
                pr.g,
                pr.b,
                4.2,
                0.14,
                0.32,
              );
            }
            if (
              pr.active &&
              !wrathBarrierBrokenRef.current &&
              (pr.sourcePersonality === 'RAGE' ||
                pr.sourcePersonality === 'CONVERGENCE') &&
              distPointToSegmentSq(-14.5, 1.5, pr.prevX, pr.prevZ, pr.x, pr.z) <=
                (1.5 + pr.radius) * (1.5 + pr.radius)
            ) {
              pr.active = false;
              triggerWrathBarrierBreak();
            }
            if (pr.active) {
              for (const dObj of destructiblesRef.current) {
                if (dObj.broken) continue;
                const dRad = (dObj.kind === 'BARRIER' ? 1.55 : 1.15) + pr.radius;
                if (
                  distPointToSegmentSq(
                    dObj.position[0],
                    dObj.position[2],
                    pr.prevX,
                    pr.prevZ,
                    pr.x,
                    pr.z,
                  ) <=
                  dRad * dRad
                ) {
                  if (!pr.piercing) pr.active = false;
                  triggerDestructibleBreak(dObj, projCtx);
                  if (!pr.active) break;
                }
              }
            }
            if (
              pr.active &&
              !pr.hitIds.has('MIRROR_BOSS') &&
              (mode === 'MIRROR_DUEL' ||
                (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
              mirrorRef.current.active &&
              mirrorRef.current.hp > 0
            ) {
              const m = mirrorRef.current;
              const hitRad = 0.95 + pr.radius;
              if (
                distPointToSegmentSq(m.x, m.z, pr.prevX, pr.prevZ, pr.x, pr.z) <=
                hitRad * hitRad
              ) {
                pr.hitIds.add('MIRROR_BOSS');
                const dealtDmg = pr.damage;
                if (!pr.piercing) pr.active = false;
                else pr.damage *= 0.78;
                const mDmg = Math.round(
                  dealtDmg * (m.sanctuaryLeft > 0 ? 0.45 : 1.0),
                );
                m.hp = Math.max(0, m.hp - mDmg);
                m.hitFlash = 0.16;
                m.playerRangeStreak += 1;
                sim.comboCount += 1;
                sim.comboTimer = 3.2;
                sim.resonance = Math.min(100, sim.resonance + 5);
                spawnFloatingNum(
                  m.x,
                  2.0,
                  m.z,
                  `${mDmg}`,
                  projCtx.personality === 'SORROW'
                    ? '#7dd3fc'
                    : projCtx.personality === 'CONVERGENCE'
                      ? '#fbbf24'
                      : '#fb7185',
                );
              }
            }
            if (pr.active && mode === 'WARDEN_CLASH') {
              for (const rf of aiRosterRef.current) {
                if (
                  pr.hitIds.has(rf.id) ||
                  rf.team !== 'RIVAL' ||
                  rf.respawnLeft > 0 ||
                  rf.hp <= 0
                )
                  continue;
                const hitRad = 0.9 + pr.radius;
                if (
                  distPointToSegmentSq(rf.x, rf.z, pr.prevX, pr.prevZ, pr.x, pr.z) <=
                  hitRad * hitRad
                ) {
                  pr.hitIds.add(rf.id);
                  const dealtDmg = pr.damage;
                  if (!pr.piercing) pr.active = false;
                  else pr.damage *= 0.78;
                  rf.hp = Math.max(0, rf.hp - Math.round(dealtDmg));
                  rf.hitFlash = 0.14;
                  spawnFloatingNum(
                    rf.x,
                    2.0,
                    rf.z,
                    `${Math.round(dealtDmg)}`,
                    projCtx.personality === 'SORROW'
                      ? '#7dd3fc'
                      : projCtx.personality === 'CONVERGENCE'
                        ? '#fbbf24'
                        : '#fb7185',
                  );
                  if (rf.hp <= 0) {
                    rf.respawnLeft = 5.0;
                    sim.controlPlayerScore = Math.min(
                      100,
                      sim.controlPlayerScore + 8,
                    );
                  }
                  if (!pr.active) break;
                }
              }
            }
          } else if (
            distPointToSegmentSq(
              sim.pos.x,
              sim.pos.z,
              pr.prevX,
              pr.prevZ,
              pr.x,
              pr.z,
            ) <=
              0.85 * 0.85 &&
            sim.invulnTimer <= 0
          ) {
            pr.active = false;
            const hitDmg = computeIncomingPlayerDamage(
              pr.damage,
              sim.personality,
              sim.sanctuaryLeft,
              progression.equippedFragments,
              sim.emotionalBalance,
              echoWardNear,
            );
            sim.lastDamagedAt = sim.combatClock;
            sim.hp =
              mode === 'TRAINING_ARENA'
                ? Math.max(15, sim.hp - hitDmg)
                : Math.max(0, sim.hp - hitDmg);
            sim.invulnTimer = 0.45;
            sim.fury = Math.min(100, sim.fury + 10);
            sim.combatHint =
              'Hit by Echo Bolt — Strafe, Sanctuary [E], or Space to Perfect Dodge!';
            sim.combatHintTimer = 3.0;
            gameAudio.playShieldBlock();
            spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `-${hitDmg}`, '#f43f5e');
          }
        }
        if (detailedPerf) stepProjAccMs += performance.now() - projT0;
      }

      if (detailedPerf) {
        perfMonitor.addEnemyAiMs(stepAiAccMs);
        perfMonitor.addProjectileMs(stepProjAccMs);
      }

      if (mode !== 'HQ' && mode !== 'TRAINING_ARENA' && simTimersActive) {
        ventSyncTimerRef.current -= dt;
        const mechChanged = stepMechanismsAndHazardsAuthoritative(
          mechanismsRef.current,
          hazardVentsRef.current,
          simTotalDt,
          (hv) => {
            spawnShockwave(hv.position[0], hv.position[2], hv.radius, 1, 0.2, 0.35, 0.4);
            if (
              Math.hypot(sim.pos.x - hv.position[0], sim.pos.z - hv.position[2]) <
                hv.radius &&
              sim.invulnTimer <= 0
            ) {
              const hitDmg = computeIncomingPlayerDamage(
                14,
                sim.personality,
                sim.sanctuaryLeft,
                progression.equippedFragments,
                sim.emotionalBalance,
                echoWardNear,
              );
              sim.lastDamagedAt = sim.combatClock;
              sim.hp = Math.max(0, sim.hp - hitDmg);
              sim.invulnTimer = 0.5;
              sim.combatHint = 'Fracture Vent Eruption — Watch the pulsing purple ring!';
              sim.combatHintTimer = 2.8;
              spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `-${hitDmg}`, '#f43f5e');
            }
            for (const e of enemiesLogicRef.current) {
              if (
                e.alive &&
                Math.hypot(e.x - hv.position[0], e.z - hv.position[2]) < hv.radius
              ) {
                damageEnemy(e, 26, 1.2, 4);
              }
            }
          },
        );
        if (ventSyncTimerRef.current <= 0) {
          ventSyncTimerRef.current = 0.25;
          if (mechChanged) setMechanisms(mechanismsRef.current.map((m) => ({...m})));
        }
      }

      if (sim.hp <= 0) {
        sim.runEnded = true;
        sim.heavyCharging = false;
        sim.heavyChargeTime = 0;
        sim.heavyMaxNotified = false;
        sim.activeAbility = null;
        kaelRigStateRef.current.activeAbilityId = null;
        kaelRigStateRef.current.abilityPersonality = undefined;
        kaelRigStateRef.current.heavyCharging = false;
        kaelRigStateRef.current.defeatPose = true;
        setGameState((prev) => ({...prev, status: 'GAME_OVER'}));
        return;
      }

      // Elevated 3/4 Miniature Diorama Camera with Smooth HQ Zoom, Adaptive Boss Framing & Ability Emphasis
      const aspect = size.width / Math.max(1, size.height);
      const baseFov = getConfig('fov');
      const targetFov =
        aspect < 1
          ? Math.min(64, baseFov / Math.pow(Math.max(aspect, 0.52), 0.4))
          : aspect > 2.0
            ? Math.max(32, baseFov - 2)
            : baseFov;
      if (
        camera instanceof THREE.PerspectiveCamera &&
        Math.abs(camera.fov - targetFov) > 0.2
      ) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
      const distPull =
        aspect < 1 ? Math.min(1.42, 1 / Math.sqrt(Math.max(aspect, 0.48))) : 1;

      // Adaptive Large-Character Encounter Framing (uses single-pass activeBossRef!)
      const activeBoss = activeBossRef;
      const activeMirror =
        (mode === 'MIRROR_DUEL' ||
          (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
        mirrorRef.current.active &&
        mirrorRef.current.hp > 0
          ? mirrorRef.current
          : null;
      const isBossFight = Boolean(activeBoss);

      const baseCamY = getConfig('cameraY');
      const baseCamZ = getConfig('cameraZ');
      const baseDist = Math.hypot(baseCamY, baseCamZ);

      // Align camera tracking with Rapier's interpolated visual transform to eliminate sub-step judder
      const visParent = kaelGroup.parent;
      const focusSrc =
        visParent && Number.isFinite(visParent.position.x)
          ? visParent.position
          : sim.pos;
      let desiredFocusX = focusSrc.x;
      let desiredFocusY = mode === 'HQ' ? 1.18 : 0.98;
      let desiredFocusZ = focusSrc.z;
      let rawAdaptiveMult = 1.0;

      if (activeBoss) {
        const dx = activeBoss.x - sim.pos.x;
        const dz = activeBoss.z - sim.pos.z;
        const sep = Math.hypot(dx, dz);
        // Keep Kael primary (64%) while pulling The Shattered Seraph cleanly into frame (36%, clamped radius)
        const clampedPull = Math.min(sep, 14) / Math.max(0.01, sep);
        desiredFocusX = sim.pos.x + dx * clampedPull * 0.36;
        desiredFocusZ = sim.pos.z + dz * clampedPull * 0.36;
        desiredFocusY = 1.48; // account for The Shattered Seraph's 4.6m wingspan/crown beneath top HUD

        const vFovRad = THREE.MathUtils.degToRad(
          camera instanceof THREE.PerspectiveCamera ? camera.fov : baseFov,
        );
        const tanHalfV = Math.tan(vFovRad * 0.5);
        const tanHalfH = tanHalfV * Math.max(0.55, aspect);

        // Include Seraph visual bounds (height 4.6m, wing radius 2.4m) + safe viewport margins (64% vertical, 76% horizontal)
        const spanH = Math.abs(dx) * clampedPull * 0.58 + 3.4;
        const spanV = Math.abs(dz) * clampedPull * 0.42 + 3.8;
        const reqDistH = spanH / Math.max(0.18, tanHalfH * 0.76);
        const reqDistV = spanV / Math.max(0.18, tanHalfV * 0.64);
        const reqDist = Math.max(reqDistH, reqDistV);
        rawAdaptiveMult = THREE.MathUtils.clamp(
          reqDist / Math.max(1, baseDist),
          1.12,
          1.58,
        );
      } else if (activeMirror) {
        const dx = activeMirror.x - sim.pos.x;
        const dz = activeMirror.z - sim.pos.z;
        const sep = Math.hypot(dx, dz);
        const clampedPull = Math.min(sep, 12) / Math.max(0.01, sep);
        desiredFocusX = sim.pos.x + dx * clampedPull * 0.3;
        desiredFocusZ = sim.pos.z + dz * clampedPull * 0.3;
        desiredFocusY = 1.05;
        rawAdaptiveMult = THREE.MathUtils.clamp(1.0 + sep * 0.025, 1.04, 1.32);
      }

      // Hysteresis so small steps don't pump camera distance continuously
      if (Math.abs(rawAdaptiveMult - sim.adaptiveZoomTarget) > 0.035 || rawAdaptiveMult === 1.0) {
        sim.adaptiveZoomTarget = rawAdaptiveMult;
      }
      const zoomDamp = 1 - Math.exp(-(isBossFight ? 3.8 : 5.2) * dt);
      sim.adaptiveZoomSmooth +=
        (sim.adaptiveZoomTarget - sim.adaptiveZoomSmooth) * zoomDamp;

      // Secondary ability-specific camera feedback (never overrides visibility or crops boss)
      let abilityZoom = 1.0;
      let abilityHeightMult = 1.0;
      const curAb = sim.activeAbility;
      if (curAb) {
        const fb = curAb.timeline.cameraFeedback;
        const abP = curAb.elapsed / Math.max(0.01, curAb.timeline.total);
        const env = Math.sin(Math.min(1, abP) * Math.PI);
        const bossDamp = isBossFight ? 0.35 : 1.0;
        const motionDamp = reducedFlashing ? 0.45 : 1.0;
        const m = env * bossDamp * motionDamp;
        if (fb === 'RUPTURE_DOWN') {
          abilityZoom = 1 - 0.038 * m;
          abilityHeightMult = 1 - 0.05 * m;
        } else if (fb === 'SANCTUARY_SUBTLE') {
          abilityZoom = 1 - 0.014 * m;
        } else if (fb === 'FRENZY_SURGE') {
          abilityZoom = 1 - 0.05 * m;
        } else if (fb === 'LAMENT_GENTLE') {
          abilityZoom = 1 - 0.026 * m;
        } else if (fb === 'CONVERGENCE_PRESENT') {
          abilityZoom = 1 - 0.068 * m;
        }
      }

      const kickDecay = Math.exp(-11.5 * dt);
      sim.camKickX *= kickDecay;
      sim.camKickZ *= kickDecay;
      const shakeAmp = reducedFlashing ? 0.35 : 0.72;
      const shakeX =
        sim.camKickX +
        (cameraShakeOn && sim.shake > 0
          ? (Math.random() - 0.5) * sim.shake * shakeAmp
          : 0);
      const shakeZ =
        sim.camKickZ +
        (cameraShakeOn && sim.shake > 0
          ? (Math.random() - 0.5) * sim.shake * shakeAmp
          : 0);

      const leadScale = isBossFight ? 0.35 : 0.72;
      const leadX =
        (sim.velX / Math.max(1, getConfig('playerSpeed'))) * leadScale;
      const leadZ =
        (sim.velZ / Math.max(1, getConfig('playerSpeed'))) * leadScale;

      // Smooth damped HQ zoom (0.78 .. 1.32)
      const hqZoomDamp = 1 - Math.exp(-8.5 * dt);
      sim.hqZoomSmooth += (hqZoomRef.current - sim.hqZoomSmooth) * hqZoomDamp;

      // Dedicated Warden Haven Camera + Smooth One-Time Village Arrival Pan (locked cleanly when diag.fixedCameraLock is active)
      if (!diag.fixedCameraLock && mode === 'HQ' && sim.hqArrivalPanLeft > 0) {
        const playerMoved =
          Math.abs(sim.velX) > 0.25 ||
          Math.abs(sim.velZ) > 0.25 ||
          Boolean(input?.actions.confirm) ||
          Boolean(input?.pointer.down);
        if (playerMoved) {
          sim.hqArrivalPanLeft = 0;
        } else {
          sim.hqArrivalPanLeft = Math.max(0, sim.hqArrivalPanLeft - dt);
          const u = 1 - sim.hqArrivalPanLeft / 2.6;
          const ease = u * u * (3 - 2 * u);
          const endY = baseCamY * 1.15 * sim.hqZoomSmooth * distPull;
          const endZ = sim.pos.z + baseCamZ * 1.16 * sim.hqZoomSmooth * distPull;
          camDesired.set(
            THREE.MathUtils.lerp(0.8, sim.pos.x + getConfig('cameraX'), ease),
            THREE.MathUtils.lerp(baseCamY * 1.34, endY, ease),
            THREE.MathUtils.lerp(-1.2, endZ, ease),
          );
          camera.position.lerp(camDesired, 1 - Math.exp(-5.4 * dt));
          sim.camLookX = THREE.MathUtils.lerp(0, sim.pos.x, ease);
          sim.camLookY = THREE.MathUtils.lerp(2.2, 1.18, ease);
          sim.camLookZ = THREE.MathUtils.lerp(-7.2, sim.pos.z, ease);
          camLookAt.set(sim.camLookX, sim.camLookY, sim.camLookZ);
          camera.lookAt(camLookAt);
          camera.updateMatrixWorld();
        }
      }

      if (!diag.fixedCameraLock && (mode !== 'HQ' || sim.hqArrivalPanLeft <= 0)) {
        const hqZoom = mode === 'HQ' ? sim.hqZoomSmooth : 1.0;
        const peacefulPull =
          mode === 'HQ' && sim.peacefulMomentTimer > 0 ? 0.85 : 1.0;
        const hqCamY = mode === 'HQ' ? 1.15 * hqZoom * peacefulPull : 1.0;
        const hqCamZ = mode === 'HQ' ? 1.16 * hqZoom * peacefulPull : 1.0;

        const posDamp = 1 - Math.exp(-7.2 * dt);
        const lookDamp = 1 - Math.exp(-6.8 * dt);
        sim.camLookX += (desiredFocusX + leadX * 0.5 - sim.camLookX) * lookDamp;
        sim.camLookY += (desiredFocusY - sim.camLookY) * lookDamp;
        sim.camLookZ += (desiredFocusZ + leadZ * 0.5 - sim.camLookZ) * lookDamp;

        camDesired.set(
          desiredFocusX + getConfig('cameraX') + leadX + shakeX,
          baseCamY *
            hqCamY *
            distPull *
            sim.adaptiveZoomSmooth *
            abilityZoom *
            abilityHeightMult,
          desiredFocusZ +
            baseCamZ *
              hqCamZ *
              distPull *
              sim.adaptiveZoomSmooth *
              abilityZoom +
            leadZ +
            shakeZ,
        );
        camera.position.lerp(camDesired, posDamp);
        camLookAt.set(sim.camLookX, sim.camLookY, sim.camLookZ);
        camera.lookAt(camLookAt);
        camera.updateMatrixWorld();
      }
    }

    const activeParticlesCount = stepParticlesAndShockwaves(
      poolsRef.current.particles,
      poolsRef.current.shockwaves,
      particleMeshRef.current,
      shockwaveMeshRef.current,
      dt,
    );
    stepAfterimagesMesh(
      poolsRef.current.afterimages,
      afterimageMeshRef.current,
      dt,
    );

    const projSyncStartMs = detailedPerf ? performance.now() : 0;
    const activeProjCount = syncProjectilesMesh(
      poolsRef.current.projectiles,
      projectileMeshRef.current,
      sim.pos.x,
      sim.pos.z,
      projectileOverflowMeshRef.current,
    );
    perfMonitor.setEntityCounts(
      activeProjCount,
      activeParticlesCount,
      aliveEnemies.length,
    );
    if (detailedPerf) {
      perfMonitor.addProjectileMs(performance.now() - projSyncStartMs);
    }

    const pkPool = poolsRef.current.pickups;
    if (simTimersActive) {
      stepPickupsAuthoritative(
        pkPool,
        sim.pos.x,
        sim.pos.z,
        assistOn,
        simTotalDt,
        (hpAmt, shardAmt, xpAmt, scoreAmt, resAmt) => {
          if (hpAmt > 0) {
            sim.hp = Math.min(sim.maxHp, sim.hp + hpAmt);
            gameAudio.playPotionGulp();
            spawnFloatingNum(sim.pos.x, 2.0, sim.pos.z, `+${hpAmt} HP`, '#34d399');
          }
          if (shardAmt > 0 && mode !== 'TRAINING_ARENA') {
            sim.shardsEarnedRun += shardAmt;
            onGrantShards(shardAmt);
            gameAudio.playConfirmSelect();
            spawnFloatingNum(
              sim.pos.x,
              2.15,
              sim.pos.z,
              `+${shardAmt} Echo Shards`,
              '#DDBB79',
            );
          }
          if (xpAmt > 0) {
            grantXp(xpAmt);
            if (resAmt > 0) {
              sim.resonance = Math.min(100, sim.resonance + resAmt);
            }
            if (scoreAmt > 0 && mode !== 'TRAINING_ARENA') {
              sim.combatScore += scoreAmt;
            }
            gameAudio.playConfirmSelect();
          }
        },
      );
    }
    syncPickupsMesh(
      pkPool,
      pickupMeshRef.current,
      clock.getElapsedTime(),
      sim.pos.x,
      sim.pos.z,
      pickupOverflowMeshRef.current,
    );

    sim.hudSyncTimer -= dt;
    if (sim.hudSyncTimer <= 0) {
      sim.hudSyncTimer =
        mode === 'HQ' && sim.comboCount === 0 && !sim.heavyCharging
          ? 0.11
          : 0.08;
      const boss = activeBossRef;
      let rescuedCount = 0;
      for (let ci = 0; ci < civiliansRef.current.length; ci++) {
        if (civiliansRef.current[ci].rescued) rescuedCount += 1;
      }
      const aliveCount = aliveEnemies.length;
      const aliveObjCount = aliveObjectiveEnemies.length;
      let nestsLeft = 0;
      const dAll = destructiblesRef.current;
      for (let di = 0; di < dAll.length; di++) {
        if (dAll[di].kind === 'NEST' && !dAll[di].broken) nestsLeft += 1;
      }

      const expDir = sim.expeditionDirector;
      const encounterLeft = countAliveForEncounter(
        enemiesLogicRef.current,
        expDir.activeEncounterId,
      );

      const regionName =
        REGION_ATLAS.find((r) => r.id === arenaTheme)?.name ?? 'Lantern Crossing';
      let litBeacons = 0;
      for (let bi = 0; bi < storyBeaconsRef.current.length; bi++) {
        if (storyBeaconsRef.current[bi].activated) litBeacons += 1;
      }
      const totalBeacons = storyBeaconsRef.current.length;
      const storyStep1Text = storyScript
        ? `${storyScript.step1Objective} (${aliveObjCount} left)`
        : `Clear the Echoes (${aliveObjCount} remaining)`;
      const storyStep2Text = storyScript
        ? storyScript.step2Kind === 'BEACONS' ||
          storyScript.step2Kind === 'REACH_MIRA'
          ? `${storyScript.step2Objective} (${litBeacons}/${Math.max(1, totalBeacons)})`
          : storyScript.step2Kind === 'RESCUE_CIVILIANS'
            ? `${storyScript.step2Objective} (${rescuedCount}/${Math.max(1, civiliansRef.current.length)})`
            : `${storyScript.step2Objective} (${Math.round(sim.fractureStabilize * 100)}%)`
        : '';
      const storyStep3Text = storyScript
        ? storyScript.step3Kind === 'SHRINE_RESTORE'
          ? `${storyScript.step3Objective} (${Math.round(sim.fractureStabilize * 100)}% · ${aliveObjCount} left)`
          : storyScript.step3Kind === 'COORDINATED_GATEWAYS'
            ? `${storyScript.step3Objective} (${litBeacons}/${Math.max(1, totalBeacons)})`
            : storyScript.step3Objective
        : '';

      const objectiveMap: Record<MissionStage, string> = {
        ROOFTOP_OVERLOOK: 'Survey Lantern Crossing',
        DISTRICT_SKIRMISH: `Clear the Echoes (${aliveObjCount} remaining)`,
        SIGNATURE_TRANSITION: 'Awaken Sorrow',
        FRACTURE_APPROACH: `Break the Sentinel Guard (${aliveObjCount} remaining)`,
        STABILIZE_FRACTURE: `Stabilize the Shrine (${Math.round(sim.fractureStabilize * 100)}%)`,
        BOSS_ENCOUNTER: 'Defeat The Shattered Seraph',
        STORY_STEP_1: storyStep1Text,
        STORY_STEP_2: storyStep2Text,
        STORY_STEP_3: storyStep3Text,
        EPILOGUE:
          storyChapterId === 'CH6_CONVERGENCE'
            ? 'Convergence · Return to Warden Haven'
            : 'Chapter Epilogue',
        HQ_HUB: hqEpilogueActive
          ? 'Warden Haven Epilogue · Speak With Your Friends'
          : 'Warden Haven · Home Village',
        EXPEDITION_HUNT: `Explore ${regionName} (${Math.min(expDir.huntKills, expDir.huntTarget)}/${expDir.huntTarget} Echoes)`,
        EXPEDITION_ANOMALY: `Clear ${expDir.anomalyLabel || 'Spirit Anomaly'} (${encounterLeft} left)`,
        EXPEDITION_BOSS: 'Confront The Shattered Seraph',
        EXPEDITION_BONUS_RISK: `Defeat Elite Ambush (${encounterLeft} left)`,
        TRAINING_ACTIVE: 'Training Dojo · Practice Weapons & Lessons',
        HUNT_ACTIVE:
          mode === 'DAILY_CHALLENGE'
            ? `Daily Expedition · ${Math.round(sim.runElapsedSec)}s (${aliveCount} left)`
            : `Clear Echoes & Nests (${aliveCount} Echoes · ${nestsLeft} Nests)`,
        CONTROL_ACTIVE: `Hold the Shrine (${Math.round(sim.controlPlayerScore)} - ${Math.round(sim.controlEnemyScore)})`,
        RAID_ACTIVE: `Defeat The Shattered Seraph (${difficulty})`,
        ABYSS_ROOM: `Clear Chamber ${sim.abyssRoom}/${sim.abyssTotalRooms} (${aliveCount} left)`,
        CORE_RUN_ACTIVE: sim.carryingCore
          ? 'Carry the Core to the South Gate'
          : 'Recover the Fracture Core [F]',
        OUTBREAK_ACTIVE: `Survive Wave ${sim.outbreakWave}/4 (${aliveCount} left)`,
        RIFT_RUSH_ACTIVE: `Clear Gate ${sim.riftGateIdx + 1}/3 (${Math.ceil(sim.modeTimer)}s)`,
        MIRROR_DUEL_ACTIVE: 'Confront Your Reflection',
        WARDEN_CLASH_ACTIVE: `Hold the Shrine (${Math.round(sim.controlPlayerScore)} - ${Math.round(sim.controlEnemyScore)})`,
        LAST_HOPE_ACTIVE: `Rescue Survivors (${rescuedCount}/3) · Shelter ${Math.round((sim.shelterHp / sim.shelterMaxHp) * 100)}%`,
      };

      // Sync lightweight realm/stage state strictly once per transition for immediate Fractured Reality & 3D sanctuary updates
      if (sim.personality !== syncedVisualRef.current.personality) {
        syncedVisualRef.current.personality = sim.personality;
        setActivePersonalityState(sim.personality);
      }
      if (sim.missionStage !== syncedVisualRef.current.stage) {
        syncedVisualRef.current.stage = sim.missionStage;
        setMissionStageState(sim.missionStage);
      }
      const nextStabStep = Math.round(sim.fractureStabilize * 10) * 2;
      if (nextStabStep !== syncedVisualRef.current.stabilizeStep) {
        syncedVisualRef.current.stabilizeStep = nextStabStep;
        setStabilizeStepState(nextStabStep);
      }

      // Track visited landmarks, discovered shrines & active district name for location title banner
      let currentLandmarkName = mode === 'HQ' ? getHqZoneName(sim.pos.x, sim.pos.z) : '';
      if (mode !== 'HQ' && mode !== 'TRAINING_ARENA') {
        let bestLmDist = Infinity;
        for (const lm of getRegionLandmarks(arenaTheme)) {
          const d = Math.hypot(sim.pos.x - lm.x, sim.pos.z - lm.z);
          if (d <= lm.discoverRadius) {
            const wasNew =
              lm.kind === 'SHRINE'
                ? !sim.discoveredShrines.has(lm.id)
                : !sim.visitedLandmarks.has(lm.id);
            if (lm.kind === 'SHRINE') sim.discoveredShrines.add(lm.id);
            else sim.visitedLandmarks.add(lm.id);
            if (wasNew && lm.id !== 'ARRIVAL_GATE') {
              onDiscoverLandmark?.(arenaTheme, lm.id, lm.name);
            }
            if (d < bestLmDist) {
              bestLmDist = d;
              currentLandmarkName = lm.name;
            }
          }
        }
        if (wrathBarrierBrokenRef.current && !sim.discoveredShrines.has('WRATH_SEAL')) {
          sim.discoveredShrines.add('WRATH_SEAL');
          onDiscoverLandmark?.(arenaTheme, 'WRATH_SEAL', 'Wrath Seal');
        }
        if (!hiddenArtifactAvailable && !sim.discoveredShrines.has('HIDDEN_RELIC')) {
          sim.discoveredShrines.add('HIDDEN_RELIC');
          onDiscoverLandmark?.(arenaTheme, 'HIDDEN_RELIC', 'Hidden Shrine Relic');
        }
        if (memoryShrineCdRef.current > 0 && !sim.discoveredShrines.has('MEMORY_SHRINE')) {
          sim.discoveredShrines.add('MEMORY_SHRINE');
          onDiscoverLandmark?.(arenaTheme, 'MEMORY_SHRINE', 'Memory Shrine');
        }
      }

      let compassTarget: [number, number] | null = null;
      let compassLabel = '';
      let objectiveIcon: HudSnapshot['objectiveIcon'] = 'mission';
      let objectiveInstruction = '';
      const rareEnemyPos: [number, number] | null = rareEnemyRef
        ? [rareEnemyRef.x, rareEnemyRef.z]
        : null;

      if (mode === 'CORE_RUN') {
        if (sim.carryingCore) {
          compassTarget = [0, 17];
          compassLabel = 'EXTRACTION';
          objectiveIcon = 'hq';
          objectiveInstruction = 'Carry Core south to extract';
        } else {
          compassTarget = [sim.corePos[0], sim.corePos[2]];
          compassLabel = 'CORE';
          objectiveIcon = 'fragment';
          objectiveInstruction = 'Recover the Core [F]';
        }
      } else if (mode === 'RIFT_RUSH') {
        const g = RIFT_GATES[sim.riftGateIdx];
        if (g) {
          compassTarget = [g[0], g[2]];
          compassLabel = `GATE ${sim.riftGateIdx + 1}`;
          objectiveIcon = 'mission';
          objectiveInstruction = 'Clear gate guardians';
        }
      } else if (mode === 'FRACTURE_CONTROL' || mode === 'WARDEN_CLASH') {
        compassTarget = [controlZonePos[0], controlZonePos[2]];
        compassLabel = 'SHRINE ZONE';
        objectiveIcon = 'mission';
        objectiveInstruction = 'Hold the crystal ring';
      } else if (
        (mode === 'MIRROR_DUEL' ||
          (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
        mirrorRef.current.active &&
        mirrorRef.current.hp > 0
      ) {
        compassTarget = [mirrorRef.current.x, mirrorRef.current.z];
        compassLabel = 'REFLECTION';
        objectiveIcon = 'soulEcho';
        objectiveInstruction = 'Vary stances [Q] & attacks';
      } else if (boss) {
        compassTarget = [boss.x, boss.z];
        compassLabel =
          mode === 'STORY' && storyChapterId === 'CH6_CONVERGENCE'
            ? 'THE ARCHITECT'
            : 'SHATTERED SERAPH';
        objectiveIcon = 'boss';
        objectiveInstruction =
          boss.armor > 0
            ? 'Break golden armor in Rage'
            : boss.bossPhase >= 2
              ? 'Strike Memory weak point in Sorrow'
              : 'Dodge rings & punish openings';
      } else if (
        mode === 'STORY' &&
        storyBeaconsRef.current.some((b) => !b.activated)
      ) {
        const nextB = storyBeaconsRef.current.find((b) => !b.activated)!;
        compassTarget = [nextB.x, nextB.z];
        compassLabel = nextB.label.toUpperCase();
        objectiveIcon = 'fragment';
        objectiveInstruction = 'Approach & press [F]';
      } else if (
        mode === 'LAST_HOPE' ||
        (mode === 'STORY' &&
          storyChapterId === 'CH3_CITY_NEVER_WOKE' &&
          sim.missionStage === 'STORY_STEP_2')
      ) {
        const unrescued = civiliansRef.current.find((c) => !c.rescued);
        if (unrescued) {
          compassTarget = [unrescued.position[0], unrescued.position[2]];
          compassLabel = unrescued.name.toUpperCase();
          objectiveIcon = 'hq';
          objectiveInstruction = 'Rescue civilian [F]';
        }
      } else if (
        sim.missionStage === 'STABILIZE_FRACTURE' ||
        (mode === 'STORY' &&
          ((storyChapterId === 'CH2_ECHOES_YESTERDAY' &&
            sim.missionStage === 'STORY_STEP_3') ||
            (storyChapterId === 'CH6_CONVERGENCE' &&
              sim.missionStage === 'STORY_STEP_2')) &&
          sim.fractureStabilize < 1)
      ) {
        compassTarget = [0, -6];
        compassLabel = 'SANCTUARY RING';
        objectiveIcon = 'fragment';
        objectiveInstruction = `Stand inside ring (${Math.round(sim.fractureStabilize * 100)}%)`;
      } else if (
        (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') &&
        (sim.missionStage === 'EXPEDITION_ANOMALY' ||
          sim.missionStage === 'EXPEDITION_BONUS_RISK') &&
        expDir.activeEncounterId
      ) {
        let bestObj: EnemyLogic | null = null;
        let bestD = Infinity;
        for (const e of enemiesLogicRef.current) {
          if (!e.alive || e.encounterId !== expDir.activeEncounterId) continue;
          const d = Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z);
          if (d < bestD) {
            bestD = d;
            bestObj = e;
          }
        }
        if (bestObj) {
          compassTarget = [bestObj.x, bestObj.z];
          compassLabel =
            sim.missionStage === 'EXPEDITION_BONUS_RISK'
              ? 'ELITE AMBUSH'
              : expDir.anomalyLabel || 'ANOMALY';
          objectiveIcon = 'boss';
          objectiveInstruction = `Defeat ${encounterLeft} target${encounterLeft === 1 ? '' : 's'}`;
        }
      } else if (aliveCount > 0) {
        let best: EnemyLogic | null = null;
        let bestD = Infinity;
        const preferObjectiveOnly =
          mode === 'STORY' && aliveObjCount > 0;
        for (const e of enemiesLogicRef.current) {
          if (!e.alive) continue;
          if (
            preferObjectiveOnly &&
            (e.role === 'ROAMING' || e.role === 'RARE')
          ) {
            continue;
          }
          const d = Math.hypot(e.x - sim.pos.x, e.z - sim.pos.z);
          const scoreDist = e.role === 'RARE' ? d * 0.65 : d;
          if (scoreDist < bestD) {
            bestD = scoreDist;
            best = e;
          }
        }
        if (best) {
          compassTarget = [best.x, best.z];
          compassLabel =
            best.isRare || best.role === 'RARE'
              ? 'RARE ECHO'
              : mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE'
                ? `HUNT (${Math.min(expDir.huntKills, expDir.huntTarget)}/${expDir.huntTarget})`
                : `ECHOES (${aliveCount})`;
          objectiveIcon = best.isRare || best.role === 'RARE' ? 'boss' : 'mission';
          objectiveInstruction =
            mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE'
              ? `Defeat ${Math.max(0, expDir.huntTarget - expDir.huntKills)} more Echoes`
              : 'Clear nearby Echoes';
        }
      }

      let objectiveAngleDeg: number | null = null;
      let objectiveDistM = 0;
      if (compassTarget) {
        const memActive =
          sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE';
        const routed =
          mode !== 'HQ' && mode !== 'TRAINING_ARENA'
            ? computeValidRouteWaypoint(
                sim.pos.x,
                sim.pos.z,
                compassTarget[0],
                compassTarget[1],
                memActive,
                arenaTheme,
              )
            : {x: compassTarget[0], z: compassTarget[1], routeHint: ''};
        const cdx = routed.x - sim.pos.x;
        const cdz = routed.z - sim.pos.z;
        objectiveDistM = Math.round(
          Math.hypot(compassTarget[0] - sim.pos.x, compassTarget[1] - sim.pos.z),
        );
        if (routed.routeHint) {
          objectiveInstruction = routed.routeHint;
        }
        if (Math.hypot(cdx, cdz) > 2.4) {
          objectiveAngleDeg = Math.round(
            (Math.atan2(cdx, -cdz) * 180) / Math.PI,
          );
        }
      }

      const optDiscovery =
        (mode === 'FRACTURE_EXPEDITION' || mode === 'DAILY_CHALLENGE') &&
        (sim.missionStage === 'EXPEDITION_HUNT' ||
          sim.missionStage === 'EXPEDITION_ANOMALY')
          ? getExpeditionOptionalDiscovery({
              playerX: sim.pos.x,
              playerZ: sim.pos.z,
              activeRareHabitat: expDir.activeRareHabitat,
              rarePos: rareEnemyPos,
              wrathBarrierBroken: wrathBarrierBrokenRef.current,
              hiddenArtifactAvailable,
              memoryNoteCollected: memoryNoteCollectedRef.current,
              memoryShrineReady: memoryShrineCdRef.current <= 0,
              lastFlowerViewed: lastFlowerRef.current,
            })
          : {text: '', distM: 0, icon: 'fragment' as const};

      if (visitedLandmarksCacheRef.current.length !== sim.visitedLandmarks.size) {
        visitedLandmarksCacheRef.current = Array.from(sim.visitedLandmarks);
      }
      if (discoveredShrinesCacheRef.current.length !== sim.discoveredShrines.size) {
        discoveredShrinesCacheRef.current = Array.from(sim.discoveredShrines);
      }
      if (activeAbyssCacheRef.current.length !== sim.activeAbyssUpgrades.length) {
        activeAbyssCacheRef.current = [...sim.activeAbyssUpgrades];
      }
      const tfCache = tutorialFlagsCacheRef.current;
      const tfNow = sim.tutorialFlags;
      if (
        tfCache.moved !== tfNow.moved ||
        tfCache.combo3 !== tfNow.combo3 ||
        tfCache.dodged !== tfNow.dodged ||
        tfCache.switched !== tfNow.switched ||
        tfCache.heavyCharged !== tfNow.heavyCharged ||
        tfCache.specialUsed !== tfNow.specialUsed ||
        tfCache.echoOrPerfect !== tfNow.echoOrPerfect ||
        tfCache.converged !== tfNow.converged
      ) {
        tutorialFlagsCacheRef.current = {...tfNow};
      }
      if (compassTarget) {
        const curObj = objectivePosCacheRef.current;
        if (
          !curObj ||
          Math.abs(curObj[0] - compassTarget[0]) >= 0.25 ||
          Math.abs(curObj[1] - compassTarget[1]) >= 0.25
        ) {
          objectivePosCacheRef.current = [compassTarget[0], compassTarget[1]];
        }
      } else if (objectivePosCacheRef.current !== null) {
        objectivePosCacheRef.current = null;
      }
      if (boss) {
        const curBoss = bossPosCacheRef.current;
        if (
          !curBoss ||
          Math.abs(curBoss[0] - boss.x) >= 0.25 ||
          Math.abs(curBoss[1] - boss.z) >= 0.25
        ) {
          bossPosCacheRef.current = [boss.x, boss.z];
        }
      } else if (bossPosCacheRef.current !== null) {
        bossPosCacheRef.current = null;
      }

      // Collect up to 8 nearby active encounters into pre-allocated pool (zero GC!)
      if (mode !== 'HQ' && mode !== 'TRAINING_ARENA') {
        let pinCount = 0;
        let pinsChanged =
          nearbyEncountersCacheRef.current.length > 8;
        for (
          let ei = 0;
          ei < aliveEnemies.length && pinCount < _nearbyPinPool.length;
          ei++
        ) {
          const en = aliveEnemies[ei];
          if (en.kind === 'MOURNING_KING') continue;
          const qx = Math.round(en.x * 2) / 2;
          const qz = Math.round(en.z * 2) / 2;
          const tier: 'RARE' | 'ELITE' | 'FOE' =
            en.isRare || en.role === 'RARE'
              ? 'RARE'
              : en.role === 'ELITE' || en.eliteModifier !== 'NONE'
                ? 'ELITE'
                : 'FOE';
          const slot = _nearbyPinPool[pinCount];
          slot.x = qx;
          slot.z = qz;
          slot.tier = tier;
          const prev = nearbyEncountersCacheRef.current[pinCount];
          if (
            !prev ||
            prev.x !== qx ||
            prev.z !== qz ||
            prev.tier !== tier
          ) {
            pinsChanged = true;
          }
          pinCount += 1;
        }
        if (pinCount !== nearbyEncountersCacheRef.current.length) {
          pinsChanged = true;
        }
        if (pinsChanged) {
          nearbyEncountersCacheRef.current = Array.from(
            {length: pinCount},
            (_, k) => ({..._nearbyPinPool[k]}),
          );
        }
      } else if (nearbyEncountersCacheRef.current.length > 0) {
        nearbyEncountersCacheRef.current = [];
      }

      // Project Pathfinder: Resolve authoritative guidance + cached obstacle-aware route (zero-GC)
      _unbrokenNestsScratch.length = 0;
      const dRefs = destructiblesRef.current;
      for (let di = 0; di < dRefs.length; di++) {
        const dItem = dRefs[di];
        if (dItem.kind === 'NEST' && !dItem.broken) {
          _unbrokenNestsScratch.push(dItem);
        }
      }
      const unbrokenNests = _unbrokenNestsScratch;
      const isCineNow =
        Boolean(sim.activeCinematicId) ||
        sim.missionStage === 'ROOFTOP_OVERLOOK' ||
        sim.missionStage === 'EPILOGUE';
      const navGuidance = resolveMissionNavigation(
        {
          mode,
          arenaTheme,
          difficulty,
          storyChapterId,
          missionStage: sim.missionStage,
          personality: sim.personality,
          switchUnlocked: sim.switchUnlocked,
          resonance: sim.resonance,
          playerX: sim.pos.x,
          playerZ: sim.pos.z,
          enemies: enemiesLogicRef.current,
          storyBeacons: storyBeaconsRef.current,
          civilians: civiliansRef.current,
          unbrokenNests,
          mirror: mirrorRef.current,
          carryingCore: sim.carryingCore,
          corePos: sim.corePos,
          controlZonePos,
          riftGatePos: RIFT_GATES[sim.riftGateIdx] ?? [0, 0, 0],
          riftGateIdx: sim.riftGateIdx,
          fractureStabilize: sim.fractureStabilize,
          expeditionDirector: sim.expeditionDirector,
          expeditionRiskOffer: sim.expeditionRiskOffer,
          abyssChoiceOpen: sim.abyssChoiceOpen,
          abyssRoom: sim.abyssRoom,
          abyssTotalRooms: sim.abyssTotalRooms,
          outbreakWave: sim.outbreakWave,
          cinematicActive: isCineNow,
          alleyBarrierBroken: destructiblesRef.current.some(
            (d) => d.id === 'bar-alley' && d.broken,
          ),
          fragmentPickupAvailable: fragmentAvailable,
          fragmentPos,
          hiddenArtifactAvailable,
          hiddenArtifactPos,
          hqEpilogueActive,
          hqTargetId: navCtrl.hqTargetId,
          customTarget: navCtrl.customTarget,
          preferredTargetKey: navCtrl.preferredTargetKey,
          activeLessonId,
          tutorialFlags: sim.tutorialFlags,
          completedLessons: progression.completedLessons ?? [],
          trailActive: navCtrl.guidanceActive,
        },
        navRouteCacheRef.current ?? undefined,
      );

      if (navGuidance.targetPos) {
        navCtrl.preferredTargetKey = navGuidance.targetKey;
      }

      const cachedRoute = navRouteCacheRef.current?.route;
      trailRuntimeRef.current.active = navGuidance.trailActive;
      trailRuntimeRef.current.routeVersion =
        navRouteCacheRef.current?.routeVersion ?? 0;
      trailRuntimeRef.current.activationSeq = navCtrl.activationSeq;
      trailRuntimeRef.current.beaconPos = navGuidance.routeEndpointPos;
      trailRuntimeRef.current.rawTargetPos = navGuidance.targetPos;
      trailRuntimeRef.current.destinationLabel = navGuidance.destinationLabel;
      trailRuntimeRef.current.distanceM = navGuidance.distanceM;
      trailRuntimeRef.current.isCombatTarget =
        !navGuidance.isOptionalRoute && navGuidance.objectiveType === 'COMBAT';
      trailRuntimeRef.current.isOptionalRoute = navGuidance.isOptionalRoute;
      trailRuntimeRef.current.mode = mode;
      trailRuntimeRef.current.region = arenaTheme;
      trailRuntimeRef.current.memoryRealmActive =
        sim.personality === 'SORROW' || sim.personality === 'CONVERGENCE';
      trailRuntimeRef.current.routePoints = cachedRoute?.points ?? [];

      // Update compass direction & objective coordinates from the SAME validated route!
      if (navGuidance.isOptionalRoute && navGuidance.targetPos) {
        objectivePosCacheRef.current = [
          navGuidance.targetPos[0],
          navGuidance.targetPos[1],
        ];
        compassLabel = navGuidance.destinationLabel || compassLabel;
        objectiveIcon = 'fragment';
        objectiveDistM = navGuidance.distanceM ?? objectiveDistM;
        objectiveInstruction = navGuidance.destinationLabel || 'Optional Pin';
      }
      if (navGuidance.routeStatus === 'UNREACHABLE') {
        objectiveAngleDeg = null;
        objectiveInstruction = navGuidance.routeNote || 'Destination unreachable';
      } else if (cachedRoute && cachedRoute.points.length >= 2) {
        const prog = projectProgressAlongPolyline(
          sim.pos.x,
          sim.pos.z,
          cachedRoute.points,
          1.65,
        );
        const nextWp =
          prog.nextWaypoint ??
          cachedRoute.points[cachedRoute.points.length - 1];
        const wdx = nextWp[0] - sim.pos.x;
        const wdz = nextWp[1] - sim.pos.z;
        if (Math.hypot(wdx, wdz) > 1.2) {
          objectiveAngleDeg = Math.round(
            (Math.atan2(wdx, -wdz) * 180) / Math.PI,
          );
        }
        if (cachedRoute.note) {
          objectiveInstruction = cachedRoute.note;
        }
      }

      // Intelligent Stuck-Player Assistance (only when no guidance active, non-HQ/non-cinematic, and no progress for 22s)
      if (
        mode === 'HQ' ||
        mode === 'TRAINING_ARENA' ||
        navGuidance.trailActive ||
        isCineNow ||
        sim.abyssChoiceOpen ||
        sim.expeditionRiskOffer ||
        !stuckHintsEnabled
      ) {
        navCtrl.stuckHintVisible = false;
        navCtrl.lastProgressClock = sim.combatClock;
      } else {
        const curKills = expDir.huntKills;
        const curDist = navGuidance.distanceM ?? Infinity;
        const madeProgress =
          sim.missionStage !== navCtrl.lastTrackedStage ||
          navGuidance.targetKey !== navCtrl.lastTrackedKey ||
          curKills !== navCtrl.lastTrackedKills ||
          sim.lastHitDealtAt > navCtrl.lastTrackedHitAt ||
          curDist < navCtrl.lastTrackedDist - 3.5;

        if (madeProgress) {
          navCtrl.lastProgressClock = sim.combatClock;
          navCtrl.lastTrackedStage = sim.missionStage;
          navCtrl.lastTrackedKey = navGuidance.targetKey;
          navCtrl.lastTrackedDist = curDist;
          navCtrl.lastTrackedKills = curKills;
          navCtrl.lastTrackedHitAt = sim.lastHitDealtAt;
          if (navCtrl.stuckHintVisible) {
            navCtrl.stuckHintVisible = false;
          }
        } else if (
          !navCtrl.stuckHintVisible &&
          sim.combatClock >= navCtrl.stuckCooldownUntil &&
          sim.combatClock - navCtrl.lastProgressClock >= 22.0
        ) {
          navCtrl.stuckHintVisible = true;
        }
      }

      const snap: HudSnapshot = {
        hp: Math.ceil(sim.hp),
        maxHp: sim.maxHp,
        fury: Math.round(sim.fury),
        resolve: Math.round(sim.resolve),
        resonance: Math.round(sim.resonance),
        emotionalBalance: Math.round(sim.emotionalBalance),
        personality: sim.personality,
        weapon: progression.equippedWeapon,
        convergenceLeft: sim.convergenceLeft,
        frenzyLeft: sim.frenzyLeft,
        sanctuaryLeft: sim.sanctuaryLeft,
        soulEchoLeft: soulEchoRef.current.active ? soulEchoRef.current.life : 0,
        soulEchoMode: soulEchoRef.current.active ? soulEchoRef.current.mode : null,
        soulEchoCd: sim.soulEchoCd,
        soulEchoMaxCd: 2.2,
        dashCd: sim.dashCd,
        dashMaxCd: 2.1,
        heavyCd: sim.heavyCd,
        heavyMaxCd: 3.0,
        specialCd: sim.specialCd,
        specialMaxCd: 4.6,
        ultCd: sim.ultCd,
        ultMaxCd: 11.0,
        switchCd: sim.switchCd,
        xp: sim.xp,
        xpToNext: sim.xpToNext,
        charLevel: sim.charLevel,
        upgradePoints: sim.upgradePoints,
        attackTier: sim.attackTier,
        abilityTier: sim.abilityTier,
        vitalityTier: sim.vitalityTier,
        mode,
        missionStage: sim.missionStage,
        objectiveText:
          mode === 'DAILY_CHALLENGE' && sim.missionStage === 'EXPEDITION_HUNT'
            ? `Daily Expedition · Hunt Echoes (${Math.min(expDir.huntKills, expDir.huntTarget)}/${expDir.huntTarget})`
            : objectiveMap[sim.missionStage],
        subObjectiveText: optDiscovery.text,
        civiliansRescued: rescuedCount,
        civiliansTotal: civiliansRef.current.length,
        shelterHp: Math.round(sim.shelterHp),
        shelterMaxHp: sim.shelterMaxHp,
        modeTimer: Math.ceil(sim.modeTimer),
        controlPlayerScore: Math.round(sim.controlPlayerScore),
        controlEnemyScore: Math.round(sim.controlEnemyScore),
        abyssRoom: sim.abyssRoom,
        abyssTotalRooms: sim.abyssTotalRooms,
        abyssChoiceOpen: sim.abyssChoiceOpen,
        abyssChoices: sim.abyssChoices,
        activeAbyssUpgrades: activeAbyssCacheRef.current,
        expeditionRiskOffer: sim.expeditionRiskOffer,
        expeditionAnomalyLabel: sim.expeditionAnomalyLabel,
        activeRealm:
          sim.personality === 'CONVERGENCE'
            ? 'HARMONY'
            : sim.personality === 'SORROW'
              ? 'MEMORY'
              : 'WRATH',
        bossActive:
          Boolean(boss) ||
          ((mode === 'MIRROR_DUEL' ||
            (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
            mirrorRef.current.active &&
            mirrorRef.current.hp > 0),
        bossName:
          (mode === 'MIRROR_DUEL' ||
            (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
          mirrorRef.current.active
            ? `ADAPTIVE REFLECTION (${mirrorRef.current.personality})`
            : mode === 'STORY' && storyChapterId === 'CH6_CONVERGENCE'
              ? 'THE ARCHITECT · SOVEREIGN'
              : 'THE SHATTERED SERAPH',
        bossHp:
          (mode === 'MIRROR_DUEL' ||
            (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
          mirrorRef.current.active
            ? Math.ceil(mirrorRef.current.hp)
            : boss
              ? Math.ceil(boss.hp)
              : 0,
        bossMaxHp:
          (mode === 'MIRROR_DUEL' ||
            (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) &&
          mirrorRef.current.active
            ? mirrorRef.current.maxHp
            : boss
              ? boss.maxHp
              : getConfig('bossMaxHealth'),
        bossArmor: boss ? Math.ceil(boss.armor) : 0,
        bossMaxArmor: boss ? boss.maxArmor : 260,
        bossPhase: boss ? boss.bossPhase : 1,
        bossVulnerable: Boolean(
          boss && (boss.recoveryTimer > 0 || boss.stunTimer > 0),
        ),
        carryingCore: sim.carryingCore,
        mirrorPersonality: mirrorRef.current.personality,
        outbreakWave: sim.outbreakWave,
        riftGateIdx: sim.riftGateIdx,
        dialogueSpeaker: sim.dialogueSpeaker,
        dialogueMood: sim.dialogueMood,
        dialogueText: sim.dialogueText,
        cinematicActive: authCine.active,
        cinematicLetterbox: authCine.letterbox,
        cinematicTitle: authCine.title || 'Story Sequence',
        cinematicProgress: authCine.progress,
        cinematicBeat: sim.cinematicBeat,
        nearInteractLabel,
        nearInteractKind: nearInteractId,
        enemiesRemaining: aliveCount,
        comboCount: sim.comboCount,
        comboMult: Number(getComboMultiplier(sim.comboCount).toFixed(2)),
        resonanceChain: sim.resonanceChain,
        perfectDodges: sim.perfectDodges,
        counterReadyLeft: sim.counterReadyLeft,
        heavyChargeRatio: sim.heavyCharging ? sim.heavyChargeTime / 0.65 : 0,
        heavyMaxReady: sim.heavyCharging && sim.heavyChargeTime >= 0.64,
        activeAbilityId: sim.activeAbility?.abilityId ?? null,
        activeAbilityPhase: sim.activeAbility
          ? Math.min(
              1,
              sim.activeAbility.elapsed /
                Math.max(0.01, sim.activeAbility.timeline.total),
            )
          : 0,
        activeAbilityReleased: sim.activeAbility?.released ?? false,
        combatScore: sim.combatScore,
        damageDealt: sim.damageDealt,
        combatHint: sim.combatHint,
        combatCallout: sim.combatCallout,
        combatCalloutAccent: sim.combatCalloutAccent,
        lastDefeatHint: sim.lastDefeatHint,
        impactFlashKind: reducedFlashing ? 'NONE' : sim.impactFlashKind,
        objectiveAngleDeg,
        objectiveDistM,
        objectiveLabel: compassLabel,
        objectiveIcon,
        objectiveInstruction,
        optionalDiscoveryLabel: optDiscovery.text,
        optionalDiscoveryDistM: optDiscovery.distM,
        optionalDiscoveryIcon: optDiscovery.icon,
        playerX: Math.round(sim.pos.x * 10) / 10,
        playerZ: Math.round(sim.pos.z * 10) / 10,
        playerRotY: Math.round(sim.rotY * 20) / 20,
        objectivePos: objectivePosCacheRef.current,
        bossPos: bossPosCacheRef.current,
        nearbyEncounters: nearbyEncountersCacheRef.current,
        visitedLandmarks: visitedLandmarksCacheRef.current,
        discoveredShrines: discoveredShrinesCacheRef.current,
        currentLandmarkName,
        extractionActive:
          sim.expeditionRiskOffer ||
          sim.missionStage === 'EXPEDITION_BONUS_RISK' ||
          sim.carryingCore,
        onboardingStep: sim.onboardingStep,
        tutorialFlags: tutorialFlagsCacheRef.current,
        switchUnlocked: sim.switchUnlocked,
        hqStationPrompt: mode === 'HQ' ? nearInteractLabel : null,
        hqZoneName:
          mode === 'HQ' ? getHqZoneName(sim.pos.x, sim.pos.z) : '',
        hqInTrainingZone:
          mode === 'HQ'
            ? isInHqTrainingZone(sim.pos.x, sim.pos.z) ||
              sim.comboCount > 0 ||
              Boolean(sim.activeAbility) ||
              sim.heavyCharging
            : true,
        navGuidance,
        stuckHintVisible: navCtrl.stuckHintVisible,
      };
      publishHudSnapshot(snap);
    }
    const lightSimEndMs =
      typeof performance !== 'undefined' ? performance.now() : 0;
    perfMonitor.recordLightCpuSample(Math.max(0, lightSimEndMs - lightSimStartMs));
    if (detailedPerf) {
      perfMonitor.addCpuSimMs(lightSimEndMs - frameSimStartMs);
      perfMonitor.markMeasureEnd('fractured:sceneUseFrame');
    }
  });

  const inStoryCinematic = cinematicActiveState;
  const isTitleScreen = gameStatus === 'START';
  const showWorldHtml =
    gameStatus === 'PLAYING' && !isPaused && !inStoryCinematic;
  const shelterRatio = simRef.current.shelterHp / simRef.current.shelterMaxHp;
  const kaelExtras = getKaelSharedExtras();

  return (
    <group>
      {isTitleScreen ? (
        <MainMenuStage
          personality={menuSoulPreview}
          lowQuality={quality === 'LOW'}
          paused={isPaused}
        />
      ) : mode === 'HQ' ? (
        <WardenHQ
          progression={progression}
          nearStation={nearInteractId}
          showWorldHtml={showWorldHtml}
          dummyHitFlashRef={dummyHitFlashRef}
          playerPosRef={playerPosRef}
          quality={quality}
          paused={isPaused}
        />
      ) : (
        <SilentDistrict
          mode={mode}
          arenaTheme={arenaTheme}
          missionStage={missionStageState}
          personality={activePersonalityState}
          wrathBarrierBroken={
            mode === 'TRAINING_ARENA' ? true : wrathBarrierBroken
          }
          memoryNoteCollected={
            mode === 'TRAINING_ARENA' ? true : memoryNoteCollected
          }
          memoryShrineCooldown={memoryShrineCooldown}
          lastFlowerViewed={mode === 'TRAINING_ARENA' ? true : lastFlowerViewed}
          keepsakeReturned={mode === 'TRAINING_ARENA' ? true : keepsakeReturned}
          civilians={isTitleScreen ? [] : civilians}
          destructibles={
            isTitleScreen || mode === 'TRAINING_ARENA' ? [] : destructibles
          }
          mechanisms={
            isTitleScreen || mode === 'TRAINING_ARENA' ? [] : mechanisms
          }
          hazardVentsRef={hazardVentsRef}
          fragmentPickupAvailable={
            !isTitleScreen && mode !== 'TRAINING_ARENA' && fragmentAvailable
          }
          fragmentPosition={fragmentPos}
          hiddenArtifactAvailable={
            !isTitleScreen &&
            mode !== 'TRAINING_ARENA' &&
            hiddenArtifactAvailable
          }
          hiddenArtifactPosition={hiddenArtifactPos}
          controlZonePos={controlZonePos}
          controlZoneProgress={simRef.current.controlZoneProg}
          coreRunPos={coreRunPos}
          carryingCore={carryingCoreState}
          riftGatePos={RIFT_GATES[riftGateIdxState]}
          riftGateIdx={riftGateIdxState}
          nearInteractId={isTitleScreen ? null : nearInteractId}
          showWorldHtml={showWorldHtml}
          shelterHpRatio={shelterRatio}
          bossActive={
            !isTitleScreen &&
            (missionStageState === 'BOSS_ENCOUNTER' ||
              missionStageState === 'EXPEDITION_BOSS' ||
              (mode === 'STORY' &&
                storyChapterId === 'CH6_CONVERGENCE' &&
                missionStageState === 'STORY_STEP_3') ||
              mode === 'TITAN_RAID')
          }
          fractureStabilizeRatio={stabilizeStepState / 20}
          shrineRingActive={
            !isTitleScreen &&
            mode === 'STORY' &&
            (missionStageState === 'FRACTURE_APPROACH' ||
              missionStageState === 'STABILIZE_FRACTURE' ||
              (storyChapterId === 'CH2_ECHOES_YESTERDAY' &&
                missionStageState === 'STORY_STEP_3') ||
              (storyChapterId === 'CH6_CONVERGENCE' &&
                missionStageState === 'STORY_STEP_2'))
          }
          cafeAvailable={
            !isTitleScreen && mode !== 'TRAINING_ARENA' && cafeAvailable
          }
          storyBeacons={isTitleScreen ? [] : storyBeacons}
          isInvertedFracture={
            !isTitleScreen &&
            mode === 'STORY' &&
            storyChapterId === 'CH4_MONSTER_MY_FACE'
          }
          playerPosRef={playerPosRef}
          paused={isPaused}
          lowQuality={quality === 'LOW'}
        />
      )}

      <RigidBody
        ref={playerBodyRef}
        colliders={false}
        mass={1}
        type="dynamic"
        position={spawnPos}
        linearDamping={0}
        lockRotations>
        <CapsuleCollider
          args={[0.42, 0.36]}
          position={[0, 0.78, 0]}
          friction={0}
        />
        {!diag.hideContactShadows && (
          <mesh
            ref={shadowCircleRef}
            geometry={kaelExtras.shadowGeo}
            material={kaelExtras.shadowMat}
            position={[0, 0.042, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={1}
          />
        )}
        <group ref={kaelGroupRef}>
          {diag.minimalWebglScene ? (
            <mesh position={[0, 0.9, 0]}>
              <boxGeometry args={[0.68, 1.75, 0.68]} />
              <meshBasicMaterial color="#F0C574" />
            </mesh>
          ) : (
            <KaelCharacter rigStateRef={kaelRigStateRef} />
          )}
        </group>
        {carryingCoreState && (
          <mesh position={[0, 2.05, 0]} geometry={kaelExtras.coreGeo}>
            <meshStandardMaterial
              color="#fbbf24"
              emissive="#f59e0b"
              emissiveIntensity={2.5}
              toneMapped={false}
            />
          </mesh>
        )}
      </RigidBody>

      {/* Shared Camera-Aware Occlusion Evaluator (Roofs, Walls, Awnings & Foliage) */}
      <OcclusionManager
        playerPosRef={playerPosRef}
        focusPosRef={cineFocusPosRef}
        cinematicActive={inStoryCinematic}
        enabled={gameStatus === 'PLAYING'}
        paused={isPaused}
      />

      {/* Non-Recursive Soul Echo Apparition */}
      <SoulEchoActor echoRef={soulEchoRef} paused={isPaused} />

      {/* Project Pathfinder: Pooled Golden Resonance Trail */}
      {!isTitleScreen && (
        <ResonanceTrail
          trailRef={trailRuntimeRef}
          playerPosRef={playerPosRef}
          paused={isPaused}
          cinematicActive={inStoryCinematic}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Pooled World-Anchored Special Ability Ground Decals & Ribbons */}
      {!diag.hideTransparentVfx && (
        <AbilityVfxLayer
          poolRef={abilityWorldVfxRef}
          quality={quality}
          paused={isPaused}
        />
      )}

      {/* Consolidated Environmental Batch Animator (Replaces 25+ individual component useFrames!) */}
      <EnvBatchAnimator paused={isPaused} />

      {(mode === 'MIRROR_DUEL' ||
        (mode === 'STORY' && storyChapterId === 'CH4_MONSTER_MY_FACE')) && (
        <MirrorReflectionActor mirrorRef={mirrorRef} paused={isPaused} />
      )}

      {!diag.hideSupportingCast &&
        aiRosterList.map((f) => (
          <AiFighterActor
            key={f.id}
            fighterId={f.id}
            characterId={f.characterId}
            fightersRef={aiRosterRef}
            showHtml={showWorldHtml}
            paused={isPaused}
            castShadows={quality !== 'LOW'}
            coatColor={f.coatColor}
            hairColor={f.hairColor}
            eyeColor={f.eyeColor}
            team={f.team}
            role={f.role}
            label={f.label}
          />
        ))}

      {enemyRenderList.map((item) => (
        <EnemyActor
          key={item.id}
          item={item}
          runtimeMapRef={enemyRuntimeMapRef}
          paused={isPaused}
          cinematicActive={inStoryCinematic}
          castShadows={quality !== 'LOW'}
          memoryRealmVisible={
            activePersonalityState === 'SORROW' ||
            activePersonalityState === 'CONVERGENCE'
          }
        />
      ))}

      <instancedMesh
        ref={particleMeshRef}
        args={[undefined, undefined, MAX_PARTICLES]}
        visible={!diag.hideTransparentVfx}
        frustumCulled={false}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={projectileMeshRef}
        args={[undefined, undefined, HARD_CAP_PROJECTILES]}
        frustumCulled={false}>
        <coneGeometry args={[0.52, 2.0, 4]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={projectileOverflowMeshRef}
        args={[undefined, undefined, OVERFLOW_CAP_PROJECTILES]}
        frustumCulled={false}>
        <coneGeometry args={[0.52, 2.0, 4]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={shockwaveMeshRef}
        args={[undefined, undefined, MAX_SHOCKWAVES]}
        visible={!diag.hideTransparentVfx}
        frustumCulled={false}
        renderOrder={1}>
        <ringGeometry args={[0.78, 1.0, 28]} />
        <meshBasicMaterial
          side={THREE.DoubleSide}
          transparent
          opacity={0.85}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
          toneMapped={false}
        />
      </instancedMesh>

      <instancedMesh
        ref={pickupMeshRef}
        args={[undefined, undefined, HARD_CAP_PICKUPS]}
        frustumCulled={false}>
        <cylinderGeometry args={[0.38, 0.38, 0.95, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={pickupOverflowMeshRef}
        args={[undefined, undefined, OVERFLOW_CAP_PICKUPS]}
        frustumCulled={false}>
        <cylinderGeometry args={[0.38, 0.38, 0.95, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={afterimageMeshRef}
        args={[undefined, undefined, MAX_AFTERIMAGES]}
        visible={!diag.hideTransparentVfx}
        frustumCulled={false}>
        <capsuleGeometry args={[0.38, 0.72, 4, 8]} />
        <meshBasicMaterial transparent opacity={0.46} toneMapped={false} />
      </instancedMesh>

      <FloatingNumbersProjector showWorldHtml={showWorldHtml} />
    </group>
  );
});

const _preparedShadersByRenderer = new WeakMap<THREE.WebGLRenderer, Set<string>>();

/** Clears per-renderer prepared shader tracking on WebGL context loss/replacement. */
export function clearPreparedShadersForRenderer(gl: THREE.WebGLRenderer): void {
  _preparedShadersByRenderer.delete(gl);
}

/**
 * Prepares scene shaders inside the explicit loading lifecycle (`preparingScene === true`)
 * using non-blocking `compileAsync` (KHR_parallel_shader_compile) when supported, or controlled
 * loading-phase `gl.compile` fallback. Marks a resource signature prepared ONLY AFTER
 * compilation genuinely succeeds (never on failure or cancellation!).
 */
function SceneShaderPrewarmer({
  resourceKey,
  sessionKey,
  mode,
  arenaTheme,
  active,
  clockAdapterRef,
  onProgress,
  onReady,
  onReportError,
  onEssentialFailure,
}: {
  resourceKey: string;
  sessionKey: string;
  mode: GameMode;
  arenaTheme: ArenaThemeId;
  active: boolean;
  clockAdapterRef: React.MutableRefObject<ManualRenderClockAdapter>;
  onProgress?: (stage: 'ASSETS' | 'SHADERS' | 'READY', pct: number) => void;
  onReady: (sessionKey: string) => void;
  onReportError: (phase: 'INITIALIZATION' | 'RENDERING', err: unknown) => void;
  onEssentialFailure: (phase: 'INITIALIZATION', message: string) => void;
}): null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const clock = useThree((s) => s.clock);
  const advance = useThree((s) => s.advance);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let essentialReady = false;
    let shaderSafetyTimer = 0;
    let prepRafId = 0;

    const runPrep = async () => {
      try {
        onProgress?.('ASSETS', 25);
        // Step 1 (ESSENTIAL): Verify region textures, creature shared assets & Kael geometries
        getKaelGeometries();
        if (mode === 'HQ') {
          getEnvTextures('HQ');
          getEnvTextures('CELESTIAL_SANCTUARY');
        } else {
          prewarmCreatureAssets();
          getEnvTextures(arenaTheme);
        }

        // Wait 1 rAF so React/R3F commits the newly mounted scene graph
        await new Promise<void>((resolve) => {
          prepRafId = window.requestAnimationFrame(() => {
            prepRafId = 0;
            resolve();
          });
        });
        if (cancelled) return;
        onProgress?.('ASSETS', 55);

        // Evaluate 1 initial discrete non-gameplay frame via the single seconds-based clock adapter
        perfMonitor.resetCurrentFrameAccumulators();
        try {
          clockAdapterRef.current.advanceDiscreteFrame(advance, clock, 0.001);
        } catch (err) {
          perfMonitor.abortFailedFrameExecution();
          onReportError('INITIALIZATION', err);
          if (!cancelled) {
            onEssentialFailure(
              'INITIALIZATION',
              err instanceof Error ? err.message : 'Initial scene render failed.',
            );
          }
          return;
        }
        perfMonitor.resetCurrentFrameAccumulators();
        if (cancelled) return;

        // Essential terrain, collision & scene graph are now genuinely verified ready
        essentialReady = true;
      } catch (err) {
        onReportError('INITIALIZATION', err);
        if (!cancelled) {
          onEssentialFailure(
            'INITIALIZATION',
            err instanceof Error ? err.message : 'Map asset initialization failed.',
          );
        }
        return;
      }

      const prepared = _preparedShadersByRenderer.get(gl);
      if (prepared && prepared.has(resourceKey)) {
        perfMonitor.recordShaderPrepResult(0, 'cached');
        perfMonitor.markLoadingComplete();
        onProgress?.('READY', 100);
        onReady(sessionKey);
        return;
      }

      // Step 2 (OPTIONAL SHADER PREWARMING): Non-blocking; timeout/failure falls back cleanly
      // ONLY after essential readiness succeeded, never trapping the player on loading.
      shaderSafetyTimer = window.setTimeout(() => {
        if (cancelled || !essentialReady) return;
        cancelled = true;
        perfMonitor.recordShaderPrepResult(0, 'failed');
        perfMonitor.markLoadingComplete();
        onProgress?.('READY', 100);
        onReady(sessionKey);
      }, 4000);

      onProgress?.('SHADERS', 75);
      perfMonitor.markShaderPrepStart();
      const t0 = typeof performance !== 'undefined' ? performance.now() : 0;

      const tempPrewarmGroup = new THREE.Group();
      tempPrewarmGroup.name = '__creature_shader_prewarm__';
      const tempGeo = new THREE.BoxGeometry(0.001, 0.001, 0.001);
      if (mode !== 'HQ') {
        const creatureMats = getCreatureShaderPrewarmMaterials();
        for (let i = 0; i < creatureMats.length; i++) {
          const m = new THREE.Mesh(tempGeo, creatureMats[i]);
          m.frustumCulled = false;
          tempPrewarmGroup.add(m);
        }
        scene.add(tempPrewarmGroup);
      }

      const glWithAsync = gl as THREE.WebGLRenderer & {
        compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void>;
      };
      let method: 'compileAsync' | 'compileSync' | 'failed' = 'compileSync';
      let succeeded = false;
      try {
        const ctx = gl.getContext();
        if (ctx?.isContextLost?.()) {
          throw new Error('WebGL context lost during shader preparation');
        }
        const hasParallelCompile =
          typeof ctx?.getExtension === 'function' &&
          Boolean(ctx.getExtension('KHR_parallel_shader_compile'));
        if (
          typeof glWithAsync.compileAsync === 'function' &&
          hasParallelCompile
        ) {
          method = 'compileAsync';
          let compileTimeoutId = 0;
          await Promise.race([
            glWithAsync.compileAsync(scene, camera),
            new Promise<void>((_, reject) => {
              compileTimeoutId = window.setTimeout(
                () => reject(new Error('compileAsync timeout')),
                3200,
              );
            }),
          ]).finally(() => {
            if (compileTimeoutId) window.clearTimeout(compileTimeoutId);
          });
          if (!cancelled) succeeded = true;
        } else {
          method = 'compileSync';
          gl.compile(scene, camera);
          if (!cancelled) succeeded = true;
        }
      } catch (asyncErr) {
        try {
          if (!cancelled && !gl.getContext()?.isContextLost?.()) {
            method = 'compileSync';
            gl.compile(scene, camera);
            succeeded = true;
          } else {
            method = 'failed';
            succeeded = false;
          }
        } catch (syncErr) {
          onReportError('INITIALIZATION', syncErr ?? asyncErr);
          method = 'failed';
          succeeded = false;
        }
      } finally {
        tempPrewarmGroup.clear();
        if (tempPrewarmGroup.parent) scene.remove(tempPrewarmGroup);
        tempGeo.dispose();
      }

      if (cancelled) return;
      if (shaderSafetyTimer) window.clearTimeout(shaderSafetyTimer);

      if (succeeded) {
        let nextSet = _preparedShadersByRenderer.get(gl);
        if (!nextSet) {
          nextSet = new Set<string>();
          _preparedShadersByRenderer.set(gl, nextSet);
        }
        nextSet.add(resourceKey);
      }
      const dur =
        typeof performance !== 'undefined' ? performance.now() - t0 : 0;
      perfMonitor.recordShaderPrepResult(dur, method);
      perfMonitor.markLoadingComplete();
      onProgress?.('READY', 100);
      onReady(sessionKey);
    };
    void runPrep();

    return () => {
      cancelled = true;
      if (prepRafId) window.cancelAnimationFrame(prepRafId);
      if (shaderSafetyTimer) window.clearTimeout(shaderSafetyTimer);
    };
  }, [
    resourceKey,
    sessionKey,
    mode,
    arenaTheme,
    active,
    gl,
    scene,
    camera,
    clock,
    advance,
    clockAdapterRef,
    onProgress,
    onReady,
    onReportError,
    onEssentialFailure,
  ]);

  return null;
}

/**
 * Single authoritative rendering scheduler + completed-frame telemetry/adaptive DPR controller.
 * Owns R3F `advance(now)` under `<Canvas frameloop="never">`, guaranteeing:
 * - Zero unscheduled `invalidate()` renders bypassing 30/60 FPS caps.
 * - Exact completed-frame ownership (measurements collected AFTER `advance(now)` completes).
 * - Separate counters for browser rAF callbacks, simulation updates, rendered frames & render passes.
 */
function MasterRenderPipeline({
  qualityPref,
  resolvedQuality,
  targetFpsPref,
  maxFpsPref,
  diagnosticOverrides,
  scenarioLabel,
  activeMode,
  paused,
  preparingScene,
  tabHidden,
  isMainMenu,
  bloomAutoDisabled,
  invalidateKey,
  clockAdapterRef,
  onAutoQualityStep,
  onBloomAutoDisable,
  onContextRestoredInvalidate,
  onReportError,
  onFatalError,
}: {
  qualityPref: QualityPreference;
  resolvedQuality: QualityTier;
  targetFpsPref: TargetFpsPreference;
  maxFpsPref: MaxFpsCap;
  diagnosticOverrides: DiagnosticRenderOverrides;
  scenarioLabel: string;
  activeMode: GameMode;
  paused: boolean;
  preparingScene: boolean;
  tabHidden: boolean;
  isMainMenu: boolean;
  bloomAutoDisabled: boolean;
  invalidateKey: string;
  clockAdapterRef: React.MutableRefObject<ManualRenderClockAdapter>;
  onAutoQualityStep: (nextTier: QualityTier) => void;
  onBloomAutoDisable: (disabled: boolean) => void;
  onContextRestoredInvalidate: () => void;
  onReportError: (phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING', err: unknown) => void;
  onFatalError: (phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING', message: string) => void;
}): null {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const clock = useThree((s) => s.clock);
  const setDpr = useThree((s) => s.setDpr);
  const advance = useThree((s) => s.advance);
  const prevPrefRef = useRef<QualityPreference | null>(null);
  const prevPausedRef = useRef(paused);
  const prevModeRef = useRef(activeMode);
  const prevDprModeRef = useRef(diagnosticOverrides.dprMode);
  const wasRecentlyHiddenRef = useRef(tabHidden);
  const contextLostRef = useRef(false);
  const stateRef = useRef({
    emaMs: 16.7,
    dpr: 0.9,
    overBudgetSec: 0,
    underBudgetSec: 0,
    cooldownSec: 1.5,
    telemetryAccum: 0,
    skipFrames: 2,
    lastBottleneck: 'UNKNOWN' as import('./systems/perfTelemetry').BottleneckClassification,
    lastConfidence: 'LOW' as import('./systems/perfTelemetry').BottleneckConfidence,
    lastReason: '',
    probeActive: false,
    probeDprBefore: 0.9,
    probeEmaBefore: 16.7,
    probeSettleSec: 0,
    dprIneffective: false,
    dprConfirmedEffective: false,
  });

  useEffect(() => {
    perfMonitor.attachRenderer(gl);
    clockAdapterRef.current.reset(clock);
    contextLostRef.current = Boolean(gl.getContext()?.isContextLost?.());
  }, [gl, clock, clockAdapterRef]);

  useEffect(() => {
    perfMonitor.updateBenchmarkMeta({
      scenario: scenarioLabel,
      activeGameMode: activeMode,
      qualityPreset: qualityPref,
      resolvedQuality,
      targetFpsPref,
      maxFpsPref,
      diagnosticOverrides,
    });
  }, [
    scenarioLabel,
    activeMode,
    qualityPref,
    resolvedQuality,
    targetFpsPref,
    maxFpsPref,
    diagnosticOverrides,
  ]);

  const bounds = useMemo(() => {
    if (diagnosticOverrides.dprMode !== 'ADAPTIVE') {
      const fixed = diagnosticOverrides.dprMode;
      return {
        min: fixed,
        max: fixed,
        init: fixed,
        downMs: 35.5,
        upMs: 16.0,
      };
    }
    const hwDpr =
      typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const effectiveTarget = maxFpsPref === 30 ? 30 : targetFpsPref;
    const target30 = effectiveTarget === 30;
    const target60 = effectiveTarget === 60;

    if (qualityPref === 'AUTO') {
      const maxDpr = Math.min(1.0, Math.max(0.85, hwDpr));
      return {
        min: 0.65,
        max: maxDpr,
        init: resolvedQuality === 'LOW' ? 0.8 : Math.min(0.92, maxDpr),
        downMs: target30 ? 35.5 : target60 ? 20.5 : 28,
        upMs: target30 ? 25.0 : 15.8,
      };
    }
    if (resolvedQuality === 'LOW') {
      return {
        min: 0.65,
        max: 0.85,
        init: 0.8,
        downMs: target30 ? 36.5 : target60 ? 22.0 : 34,
        upMs: target30 ? 25.0 : 18.5,
      };
    }
    if (resolvedQuality === 'MEDIUM') {
      const maxDpr = Math.min(1.0, Math.max(0.85, hwDpr));
      return {
        min: 0.78,
        max: maxDpr,
        init: Math.min(0.95, maxDpr),
        downMs: target30 ? 35.5 : target60 ? 20.5 : 28,
        upMs: target30 ? 25.0 : 17.0,
      };
    }
    const maxDpr = Math.min(1.3, Math.max(1.0, hwDpr));
    return {
      min: 0.88,
      max: maxDpr,
      init: maxDpr,
      downMs: target30 ? 34.5 : target60 ? 19.5 : 25,
      upMs: target30 ? 24.0 : 16.0,
    };
  }, [
    qualityPref,
    resolvedQuality,
    targetFpsPref,
    maxFpsPref,
    diagnosticOverrides.dprMode,
  ]);

  useEffect(() => {
    const st = stateRef.current;
    if (
      prevPrefRef.current !== qualityPref ||
      prevModeRef.current !== activeMode ||
      prevDprModeRef.current !== diagnosticOverrides.dprMode
    ) {
      prevPrefRef.current = qualityPref;
      prevModeRef.current = activeMode;
      prevDprModeRef.current = diagnosticOverrides.dprMode;
      const oldDpr = st.dpr;
      st.dpr = bounds.init;
      st.emaMs = 16.7;
      st.overBudgetSec = 0;
      st.underBudgetSec = 0;
      st.cooldownSec = 1.6;
      st.probeActive = false;
      st.dprIneffective = false;
      st.dprConfirmedEffective = false;
      perfMonitor.markDprChanged(oldDpr, bounds.init);
      setDpr(bounds.init);
    } else {
      const clamped = Math.max(bounds.min, Math.min(bounds.max, st.dpr));
      if (Math.abs(clamped - st.dpr) >= 0.02) {
        const oldDpr = st.dpr;
        st.dpr = clamped;
        perfMonitor.markDprChanged(oldDpr, clamped);
        setDpr(clamped);
      }
      st.overBudgetSec = 0;
      st.underBudgetSec = 0;
      st.probeActive = false;
      st.dprIneffective = false;
    }
  }, [
    qualityPref,
    activeMode,
    diagnosticOverrides.dprMode,
    bounds.min,
    bounds.max,
    bounds.init,
    setDpr,
  ]);

  useEffect(() => {
    perfMonitor.setBenchmarkPaused(paused && !tabHidden);
    if (prevPausedRef.current && !paused) {
      stateRef.current.skipFrames = 2;
      stateRef.current.cooldownSec = Math.max(stateRef.current.cooldownSec, 1.2);
    }
    prevPausedRef.current = paused;
  }, [paused, tabHidden]);

  useEffect(() => {
    if (tabHidden) {
      wasRecentlyHiddenRef.current = true;
    }
    perfMonitor.setBenchmarkSuspended(tabHidden);
    const onVis = () => {
      if (document.hidden) {
        wasRecentlyHiddenRef.current = true;
      }
      perfMonitor.setBenchmarkSuspended(document.hidden);
      if (!document.hidden) {
        stateRef.current.skipFrames = 2;
        stateRef.current.cooldownSec = Math.max(stateRef.current.cooldownSec, 1.4);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [tabHidden]);

  // Discrete single-frame render ONLY when paused (SceneShaderPrewarmer owns loading-phase ticks)
  useEffect(() => {
    if (paused && !preparingScene) {
      const id = window.requestAnimationFrame(() => {
        if (contextLostRef.current || gl.getContext()?.isContextLost?.()) return;
        perfMonitor.resetCurrentFrameAccumulators();
        try {
          clockAdapterRef.current.advanceDiscreteFrame(advance, clock, 0.001);
        } catch (err) {
          perfMonitor.abortFailedFrameExecution();
          onReportError('RENDERING', err);
        }
        perfMonitor.resetCurrentFrameAccumulators();
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [
    paused,
    preparingScene,
    invalidateKey,
    diagnosticOverrides,
    gl,
    advance,
    clock,
    clockAdapterRef,
    onReportError,
  ]);

  // WebGL Context Lost / Restored Lifecycle (revalidates textures, clock & shader ownership!)
  useEffect(() => {
    const canvas = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      contextLostRef.current = true;
      clearPreparedShadersForRenderer(gl);
      perfMonitor.onWebGLContextLost();
    };
    const onRestored = () => {
      contextLostRef.current = false;
      clearPreparedShadersForRenderer(gl);
      revalidateCachedEnvTextures();
      revalidateCachedCreatureTextures();
      revalidateCachedToonTextures();
      clockAdapterRef.current.reset(clock);
      onContextRestoredInvalidate();
      try {
        clockAdapterRef.current.advanceDiscreteFrame(advance, clock, 0.001);
      } catch (err) {
        perfMonitor.abortFailedFrameExecution();
        onReportError('RENDERING', err);
      }
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
    };
  }, [
    gl,
    clock,
    advance,
    clockAdapterRef,
    onContextRestoredInvalidate,
    onReportError,
  ]);

  // Single Authoritative Frame Scheduler Loop (drives 30 FPS, 60 FPS & Unlimited!)
  const latestCfgRef = useRef({
    qualityPref,
    resolvedQuality,
    targetFpsPref,
    maxFpsPref,
    bounds,
    diagnosticOverrides,
    scenarioLabel,
    activeMode,
    tabHidden,
    isMainMenu,
    bloomAutoDisabled,
    onAutoQualityStep,
    onBloomAutoDisable,
  });
  latestCfgRef.current = {
    qualityPref,
    resolvedQuality,
    targetFpsPref,
    maxFpsPref,
    bounds,
    diagnosticOverrides,
    scenarioLabel,
    activeMode,
    tabHidden,
    isMainMenu,
    bloomAutoDisabled,
    onAutoQualityStep,
    onBloomAutoDisable,
  };

  useEffect(() => {
    if (paused || preparingScene) return;

    let rafId = 0;
    let lastRenderNowMs = 0;
    let nextRenderDueMs = 0;
    let consecutiveAdvanceErrors = 0;
    let fatalTripped = false;

    const processCompletedFrame = (frameMs: number) => {
      const cfg = latestCfgRef.current;
      const st = stateRef.current;
      if (frameMs <= 0) return;

      if (frameMs > 850 && (cfg.tabHidden || wasRecentlyHiddenRef.current)) {
        wasRecentlyHiddenRef.current = false;
        perfMonitor.recordSuspendedTick(frameMs / 1000);
        st.skipFrames = Math.max(st.skipFrames, 2);
        return;
      }
      wasRecentlyHiddenRef.current = false;

      if (st.skipFrames > 0) {
        st.skipFrames -= 1;
        perfMonitor.recordSkippedWarmupFrame(frameMs / 1000);
        return;
      }

      if (!cfg.isMainMenu) {
        perfMonitor.markFirstPlayableFrame();
      }

      const delta = Math.min(frameMs / 1000, 0.5);
      const curBounds = cfg.bounds;
      const effectiveTarget =
        cfg.maxFpsPref === 30 ? 30 : cfg.targetFpsPref;
      const budgetMs = effectiveTarget === 30 ? 33.3 : 16.7;
      const bDiag = perfMonitor.classifyBottleneckDetailed(
        st.emaMs,
        budgetMs,
        undefined,
        st.dprIneffective,
        st.dprConfirmedEffective,
      );
      st.lastBottleneck = bDiag.classification;
      st.lastConfidence = bDiag.confidence;
      st.lastReason = bDiag.reason;

      if (perfMonitor.isBenchmarkActive()) {
        const drawStats = perfMonitor.getLastFrameDrawStats(gl);
        perfMonitor.recordBenchmarkActiveFrame(
          frameMs,
          st.dpr,
          drawStats.drawCalls,
          drawStats.triangles,
          bDiag.classification,
          {
            scenario: cfg.scenarioLabel,
            activeGameMode: cfg.activeMode,
            qualityPreset: cfg.qualityPref,
            resolvedQuality: cfg.resolvedQuality,
            targetFpsPref: cfg.targetFpsPref,
            maxFpsPref: cfg.maxFpsPref,
            diagnosticOverrides: cfg.diagnosticOverrides,
          },
        );
      }

      // Clamp extreme single-frame browser stalls when updating the AUTO quality controller EMA
      // so one random OS/long-task hitch does not falsely trigger DPR/quality thrashing.
      const clampedEmaSample = Math.min(frameMs, 65);
      st.emaMs = st.emaMs * 0.92 + clampedEmaSample * 0.08;
      perfMonitor.recordCompletedFrameMetrics(frameMs);
      st.cooldownSec = Math.max(0, st.cooldownSec - delta);

      if (cfg.diagnosticOverrides.dprMode === 'ADAPTIVE') {
        if (st.probeActive) {
          st.probeSettleSec += delta;
          if (st.probeSettleSec >= 1.8) {
            st.probeActive = false;
            const improvedMs = st.probeEmaBefore - st.emaMs;
            if (improvedMs < 1.5) {
              st.dprIneffective = true;
              st.dprConfirmedEffective = false;
              const oldDpr = st.dpr;
              st.dpr = st.probeDprBefore;
              perfMonitor.markDprChanged(oldDpr, st.probeDprBefore);
              setDpr(st.probeDprBefore);
              st.cooldownSec = 10.0;
            } else {
              st.dprConfirmedEffective = true;
            }
          }
        }

        if (st.cooldownSec <= 0) {
          const effectiveDownMs =
            cfg.resolvedQuality === 'LOW' &&
            st.dpr <= curBounds.min + 0.04 &&
            effectiveTarget !== 60
              ? 35.5
              : curBounds.downMs;

          if (st.emaMs > effectiveDownMs) {
            st.overBudgetSec += delta;
            st.underBudgetSec = 0;
            if (st.overBudgetSec >= 1.5) {
              if (cfg.resolvedQuality === 'HIGH' && !cfg.bloomAutoDisabled) {
                cfg.onBloomAutoDisable(true);
                st.overBudgetSec = 0;
                st.cooldownSec = 2.6;
              } else if (
                bDiag.classification !== 'CPU' &&
                !st.dprIneffective &&
                st.dpr > curBounds.min + 0.02
              ) {
                const nextDpr = Math.max(
                  curBounds.min,
                  Math.round((st.dpr - 0.08) * 100) / 100,
                );
                if (Math.abs(nextDpr - st.dpr) >= 0.02) {
                  st.probeActive = true;
                  st.probeDprBefore = st.dpr;
                  st.probeEmaBefore = st.emaMs;
                  st.probeSettleSec = 0;
                  const oldDpr = st.dpr;
                  st.dpr = nextDpr;
                  perfMonitor.markDprChanged(oldDpr, nextDpr);
                  setDpr(nextDpr);
                }
                st.overBudgetSec = 0;
                st.cooldownSec = 3.2;
              } else if (
                cfg.qualityPref === 'AUTO' &&
                cfg.resolvedQuality !== 'LOW'
              ) {
                cfg.onAutoQualityStep(
                  cfg.resolvedQuality === 'HIGH' ? 'MEDIUM' : 'LOW',
                );
                st.overBudgetSec = 0;
                st.cooldownSec = 4.5;
              }
            }
          } else if (st.emaMs < curBounds.upMs) {
            st.underBudgetSec += delta;
            st.overBudgetSec = 0;
            if (st.underBudgetSec >= 8.0) {
              if (st.dpr < curBounds.max - 0.02 && !st.dprIneffective) {
                const nextDpr = Math.min(
                  curBounds.max,
                  Math.round((st.dpr + 0.04) * 100) / 100,
                );
                if (Math.abs(nextDpr - st.dpr) >= 0.02) {
                  const oldDpr = st.dpr;
                  st.dpr = nextDpr;
                  perfMonitor.markDprChanged(oldDpr, nextDpr);
                  setDpr(nextDpr);
                }
                st.underBudgetSec = 0;
                st.cooldownSec = 6.0;
              } else if (
                !cfg.isMainMenu &&
                cfg.qualityPref === 'AUTO' &&
                cfg.resolvedQuality === 'LOW' &&
                st.underBudgetSec >= 9.0 &&
                st.emaMs < (effectiveTarget === 30 ? 22.0 : 14.5)
              ) {
                cfg.onAutoQualityStep('MEDIUM');
                st.underBudgetSec = 0;
                st.cooldownSec = 8.0;
              }
            }
          } else {
            st.overBudgetSec = Math.max(0, st.overBudgetSec - delta * 0.5);
            st.underBudgetSec = Math.max(0, st.underBudgetSec - delta * 0.5);
          }
        }
      }

      st.telemetryAccum += delta;
      if (
        st.telemetryAccum >= 0.45 &&
        typeof window !== 'undefined' &&
        perfMonitor.hasTelemetryConsumer()
      ) {
        st.telemetryAccum = 0;
        perfMonitor.publish(
          gl,
          scene,
          cfg.qualityPref,
          cfg.resolvedQuality,
          st.dpr,
          st.emaMs,
          cfg.targetFpsPref,
          cfg.maxFpsPref,
          st.lastBottleneck,
          st.lastConfidence,
          st.lastReason,
        );
      }
    };

    const tick = (now: number) => {
      if (contextLostRef.current || gl.getContext()?.isContextLost?.()) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const cap = latestCfgRef.current.maxFpsPref;
      const targetPeriodMs = cap === 'UNLIMITED' ? 0 : 1000 / cap;
      // Dual-guard phase-locked deadline + minimum inter-frame separation:
      // keeps 30 FPS Cap locked <= 30.0 FPS (60 FPS Cap <= 60.0 FPS) with zero 16ms bursts after stalls!
      const jitterSlackMs = cap === 'UNLIMITED' ? 0 : 1.5;
      const shouldRender =
        lastRenderNowMs === 0 ||
        cap === 'UNLIMITED' ||
        (now + jitterSlackMs >= nextRenderDueMs &&
          now - lastRenderNowMs >= targetPeriodMs - jitterSlackMs);

      perfMonitor.recordBrowserAnimationCallback(!shouldRender);

      if (shouldRender) {
        const frameIntervalMs =
          lastRenderNowMs > 0
            ? Math.max(0.5, now - lastRenderNowMs)
            : cap === 30
              ? 33.33
              : 16.67;
        lastRenderNowMs = now;
        if (cap !== 'UNLIMITED') {
          if (nextRenderDueMs === 0) {
            nextRenderDueMs = now + targetPeriodMs;
          } else {
            while (nextRenderDueMs <= now + jitterSlackMs) {
              nextRenderDueMs += targetPeriodMs;
            }
          }
        } else {
          nextRenderDueMs = 0;
        }

        perfMonitor.beginFrameExecution();
        perfMonitor.markMeasureStart('fractured:r3fAdvance');
        const advT0 =
          typeof performance !== 'undefined' ? performance.now() : now;
        let advanceSucceeded = false;
        let advanceErr: unknown = null;
        try {
          clockAdapterRef.current.advanceFromIntervalMs(
            advance,
            clock,
            frameIntervalMs,
            {
              allowSuspensionDelta:
                latestCfgRef.current.tabHidden || wasRecentlyHiddenRef.current,
            },
          );
          advanceSucceeded = true;
        } catch (err) {
          advanceErr = err;
        }
        const totalAdvanceMs = Math.max(
          0,
          (typeof performance !== 'undefined' ? performance.now() : now) - advT0,
        );
        perfMonitor.markMeasureEnd('fractured:r3fAdvance');

        if (!advanceSucceeded) {
          perfMonitor.abortFailedFrameExecution();
          consecutiveAdvanceErrors += 1;
          onReportError('RENDERING', advanceErr);
          const cfgNow = latestCfgRef.current;
          if (cfgNow.resolvedQuality === 'HIGH' && !cfgNow.bloomAutoDisabled) {
            // Gracefully fall back from HIGH Bloom post-processing if GPU FBO/shader fails
            cfgNow.onBloomAutoDisable(true);
            consecutiveAdvanceErrors = 0;
          } else if (consecutiveAdvanceErrors >= 5) {
            fatalTripped = true;
            const errMsg =
              advanceErr instanceof Error
                ? advanceErr.message
                : 'Repeated rendering pipeline failure.';
            onFatalError('RENDERING', errMsg);
            return;
          }
        } else {
          consecutiveAdvanceErrors = 0;
          perfMonitor.endFrameExecution(totalAdvanceMs, gl);
          processCompletedFrame(frameIntervalMs);
        }
      }

      if (!fatalTripped) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    paused,
    preparingScene,
    gl,
    scene,
    clock,
    advance,
    setDpr,
    clockAdapterRef,
    onReportError,
    onFatalError,
  ]);

  return null;
}

const CameraSetup = React.memo(function CameraSetup(): null {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = getConfig('fov');
      camera.updateProjectionMatrix();
    }
  }, [camera]);
  return null;
});

const SunLight = React.memo(function SunLight({
  castShadows,
  shadowMapRes,
  shadowExtent,
  sunColor,
  sunIntensity,
}: {
  castShadows: boolean;
  shadowMapRes: number;
  shadowExtent: number;
  sunColor: string;
  sunIntensity: number;
}) {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const lastQuantRef = useRef({x: NaN, z: NaN});
  const shadowMapSize = useMemo<[number, number]>(
    () => [shadowMapRes, shadowMapRes],
    [shadowMapRes],
  );

  useEffect(() => {
    const light = lightRef.current;
    if (light?.shadow) {
      if (light.shadow.map) {
        light.shadow.map.dispose();
        light.shadow.map = null as unknown as THREE.WebGLRenderTarget;
      }
      light.shadow.camera.updateProjectionMatrix();
    }
    lastQuantRef.current.x = NaN;
    lastQuantRef.current.z = NaN;
    return () => {
      if (light?.shadow?.map) {
        light.shadow.map.dispose();
        light.shadow.map = null as unknown as THREE.WebGLRenderTarget;
      }
    };
  }, [shadowMapRes, shadowExtent]);

  useEffect(() => {
    gl.shadowMap.enabled = castShadows;
    gl.shadowMap.needsUpdate = true;
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) {
          for (let i = 0; i < m.length; i++) m[i].needsUpdate = true;
        } else if (m) {
          m.needsUpdate = true;
        }
      }
    });
  }, [castShadows, gl, scene]);

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    camera.getWorldDirection(sunForward);
    sunFocus
      .copy(camera.position)
      .addScaledVector(sunForward, SUN_FOCUS_DISTANCE);

    // Quantize shadow-camera movement to shadow-texel grid to eliminate shadow shimmer & idle updates
    const texelWorld = (shadowExtent * 2) / Math.max(256, shadowMapRes);
    const qx = Math.round(sunFocus.x / texelWorld) * texelWorld;
    const qz = Math.round(sunFocus.z / texelWorld) * texelWorld;
    if (qx === lastQuantRef.current.x && qz === lastQuantRef.current.z) {
      return;
    }
    lastQuantRef.current.x = qx;
    lastQuantRef.current.z = qz;

    light.position.set(
      qx + SUN_OFFSET[0],
      SUN_OFFSET[1],
      qz + SUN_OFFSET[2],
    );
    light.target.position.set(qx, 0, qz);
    light.target.updateMatrixWorld();
  });

  return (
    <directionalLight
      ref={lightRef}
      intensity={sunIntensity}
      color={sunColor}
      castShadow={castShadows}
      shadow-mapSize={shadowMapSize}
      shadow-camera-near={1}
      shadow-camera-far={58}
      shadow-camera-left={-shadowExtent}
      shadow-camera-right={shadowExtent}
      shadow-camera-top={shadowExtent}
      shadow-camera-bottom={-shadowExtent}
      shadow-bias={-0.0007}
      shadow-normalBias={0.03}
    />
  );
});

function canCreateWebGLContext(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

function WebGlUnavailableFallback({
  title = '3D Graphics Unavailable',
  detail = 'WebGL2 rendering could not be initialized on this device or browser tab.',
  onRetry,
  onReturnToMenu,
}: {
  title?: string;
  detail?: string;
  onRetry?: () => void;
  onReturnToMenu?: () => void;
}) {
  return (
    <div
      role="alert"
      data-ui-interactive="true"
      className="w-full h-full flex items-center justify-center bg-[#0B101B] text-[#F7F0E4] p-6">
      <div className="max-w-md w-full rounded-lg border-2 border-[#ED535F]/75 bg-[#111827] p-5 text-center space-y-3 shadow-2xl">
        <div className="text-base font-black tracking-wider uppercase text-[#ED535F]">
          {title}
        </div>
        <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed break-words">
          {detail}
        </p>
        {(onRetry || onReturnToMenu) && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {onRetry && (
              <button
                type="button"
                data-ui-interactive="true"
                onClick={onRetry}
                className="px-4 py-2 rounded bg-[#C23946] hover:bg-[#ED535F] text-xs font-bold text-[#F7F0E4]">
                Retry
              </button>
            )}
            {onReturnToMenu && (
              <button
                type="button"
                data-ui-interactive="true"
                onClick={onReturnToMenu}
                className="px-4 py-2 rounded bg-[#1C2438] hover:bg-[#2A3652] border border-[#4A5772] text-xs font-bold text-[#F7F0E4]">
                Return to Main Menu
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

class CanvasErrorBoundary extends Component<
  {
    readonly children: React.ReactNode;
    readonly onRetry?: () => void;
    readonly onReturnToMenu?: () => void;
    readonly onReportError?: (err: Error) => void;
  },
  {readonly error: Error | null}
> {
  state: {readonly error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error): void {
    this.props.onReportError?.(error);
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <WebGlUnavailableFallback
          title="Rendering Interrupted"
          detail={
            this.state.error.message ||
            'An unexpected rendering error occurred. Your saved progress is safe.'
          }
          onRetry={() => {
            this.setState({error: null});
            this.props.onRetry?.();
          }}
          onReturnToMenu={() => {
            this.setState({error: null});
            this.props.onReturnToMenu?.();
          }}
        />
      );
    }
    return this.props.children;
  }
}

export const Game = React.memo(function Game({
  runKey = 0,
  gameState,
  setGameState,
  mode,
  arenaTheme,
  difficulty,
  progression,
  onUnlockFragment,
  onUnlockJournal,
  onMonsterKilled,
  onGrantShards,
  onGrantWeaponMastery,
  onBountyEvent,
  onDailyCompleted,
  onDiscoverLandmark,
  onStoryObjectiveCompleted,
  onMiniBossDefeated,
  onMissionVictory,
  storyChapterId,
  storyCheckpointId,
  isStoryReplay,
  hqEpilogueActive,
  onStoryCheckpoint,
  onBossDefeated,
  onStoryCleared,
  onOpenHqStation,
  onToggleWeapon,
  onTogglePause,
  exitChat,
  gameStateRef,
  externalInputRef,
  touchRef,
  actionQueueRef,
  navCommandRef,
  hudRef,
  onHudSync,
  onCombatNotice,
  onDuckMusic,
  isPaused,
  autoStartPending = false,
  assistOn,
  cameraShakeOn,
  reducedFlashing,
  reducedMotion = false,
  stuckHintsEnabled = true,
  activeLessonId = null,
  sensitivity,
  qualityPref,
  quality,
  targetFpsPref = 'AUTO',
  maxFpsPref = 'UNLIMITED',
  diagnosticOverrides = DEFAULT_DIAGNOSTIC_OVERRIDES,
  onAutoQualityStep,
  onPreparingChange,
  onPreparingProgress,
  onRetryRun,
  onReturnToMenu,
  menuSoulPreview,
  menuQuoteMood = '',
}: {
  runKey?: number;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  mode: GameMode;
  arenaTheme: ArenaThemeId;
  difficulty: DifficultyTier;
  progression: PlayerProgression;
  onUnlockFragment: (frag: MemoryFragmentId) => void;
  onUnlockJournal: (entry: JournalEntryId) => void;
  onMonsterKilled: (kind: EnemyKind) => void;
  onGrantShards: (shards: number) => void;
  onGrantWeaponMastery: (weapon: import('./types').WeaponId, xp: number) => void;
  onBountyEvent: (event: BountyEventType) => void;
  onDailyCompleted: (elapsedSec: number, score: number, dateKey?: string) => void;
  onDiscoverLandmark?: (region: ArenaThemeId, landmarkId: string, label: string) => void;
  onStoryObjectiveCompleted?: (
    chapterId: StoryChapterId,
    stepKey: 'STEP1' | 'STEP2' | 'STEP3',
    label: string,
  ) => void;
  onMiniBossDefeated?: (miniBossId: 'ASTRAL_SERPENT' | 'ADAPTIVE_REFLECTION') => void;
  onMissionVictory?: (
    mode: GameMode,
    combatScore: number,
    meta: {arenaTheme: ArenaThemeId; difficulty: DifficultyTier; isStoryReplay: boolean},
  ) => void;
  storyChapterId: StoryChapterId;
  storyCheckpointId: StoryCheckpointId;
  isStoryReplay: boolean;
  hqEpilogueActive: boolean;
  onStoryCheckpoint: (
    chapterId: StoryChapterId,
    checkpointId: StoryCheckpointId,
    label: string,
  ) => void;
  onBossDefeated: (bossKind?: 'SHATTERED_SERAPH' | 'ARCHITECT') => void;
  onStoryCleared: (chapterId: StoryChapterId) => void;
  onOpenHqStation: (station: string) => void;
  onToggleWeapon: () => void;
  onTogglePause: () => void;
  exitChat: (payload: Record<string, unknown>) => Promise<void>;
  gameStateRef: MutableRefObject<GameState>;
  externalInputRef?: MutableRefObject<InputSnapshot>;
  touchRef: MutableRefObject<TouchState>;
  actionQueueRef: MutableRefObject<GameActionQueue>;
  navCommandRef?: MutableRefObject<((cmd: NavImmediateCommand) => void) | null>;
  hudRef: MutableRefObject<HudSnapshot>;
  onHudSync: (snap: HudSnapshot) => void;
  onCombatNotice?: (notice: {
    dedupeKey: string;
    title: string;
    detail?: string;
    accent: string;
    icon: import('./components/ArcadeIcons').ArcadeIconName;
  }) => void;
  onDuckMusic: (duck: boolean) => void;
  isPaused: boolean;
  autoStartPending?: boolean;
  assistOn: boolean;
  cameraShakeOn: boolean;
  reducedFlashing: boolean;
  reducedMotion?: boolean;
  stuckHintsEnabled?: boolean;
  activeLessonId?: number | null;
  sensitivity: number;
  qualityPref: QualityPreference;
  quality: QualityTier;
  targetFpsPref?: TargetFpsPreference;
  maxFpsPref?: MaxFpsCap;
  diagnosticOverrides?: DiagnosticRenderOverrides;
  onAutoQualityStep?: (nextTier: QualityTier) => void;
  onPreparingChange?: (preparing: boolean) => void;
  onPreparingProgress?: (stage: 'ASSETS' | 'SHADERS' | 'READY', pct: number) => void;
  onRetryRun?: () => void;
  onReturnToMenu?: () => void;
  menuSoulPreview: Personality;
  menuQuoteMood?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useInput(containerRef, {enabled: true, externalInputRef});
  const clockAdapterLazyRef = useRef<ManualRenderClockAdapter | null>(null);
  if (!clockAdapterLazyRef.current) {
    clockAdapterLazyRef.current = new ManualRenderClockAdapter();
  }
  const clockAdapterRef = useRef<ManualRenderClockAdapter>(
    clockAdapterLazyRef.current,
  );
  const hqZoomRef = useRef(1.0);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);
  const [bloomAutoDisabled, setBloomAutoDisabled] = useState(false);
  const [contextRestoreSeq, setContextRestoreSeq] = useState(0);
  const [fatalRenderErr, setFatalRenderErr] = useState<{
    phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING';
    message: string;
  } | null>(null);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== 'undefined' ? document.hidden : false,
  );
  const shaderResourceKey = `${gameState.status === 'START' ? 'MENU' : mode}:${arenaTheme}:${quality === 'HIGH' && !bloomAutoDisabled ? 'BLOOM' : 'STD'}`;
  const prepSessionKey = `${runKey}:${contextRestoreSeq}:${shaderResourceKey}`;
  const [preparedSessionKey, setPreparedSessionKey] = useState<string | null>(
    null,
  );
  const preparingScene =
    gameState.status === 'PLAYING' &&
    !fatalRenderErr &&
    preparedSessionKey !== prepSessionKey;
  const prevPreparingRef = useRef(false);

  useEffect(() => {
    setFatalRenderErr((prev) => (prev === null ? prev : null));
  }, [runKey, mode, arenaTheme, gameState.status]);

  useEffect(() => {
    if (gameState.status !== 'PLAYING') {
      setPreparedSessionKey((prev) => (prev === null ? prev : null));
      onPreparingProgress?.('ASSETS', 0);
    }
  }, [gameState.status, onPreparingProgress]);

  useEffect(() => {
    if (prevPreparingRef.current !== preparingScene) {
      prevPreparingRef.current = preparingScene;
      onPreparingChange?.(preparingScene);
    }
  }, [preparingScene, onPreparingChange]);

  const handleShaderPrepReady = useCallback((readyKey: string) => {
    setPreparedSessionKey(readyKey);
  }, []);

  const handleContextRestoredInvalidate = useCallback(() => {
    revalidateCachedEnvTextures();
    revalidateCachedCreatureTextures();
    revalidateCachedToonTextures();
    setContextRestoreSeq((s) => s + 1);
    setPreparedSessionKey(null);
  }, []);

  const reportRenderContextError = useCallback(
    (phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING', err: unknown) => {
      const snap = hudRef.current;
      perfMonitor.recordRenderError(phase, err, {
        map: mode === 'HQ' ? 'WARDEN_HAVEN' : arenaTheme,
        gameMode: mode,
        cinematic: snap.cinematicActive ? snap.cinematicTitle || 'ACTIVE' : 'NONE',
        missionStage: snap.missionStage,
      });
    },
    [hudRef, mode, arenaTheme],
  );

  const handleFatalRenderFailure = useCallback(
    (phase: 'INITIALIZATION' | 'SIMULATION' | 'RENDERING', message: string) => {
      setFatalRenderErr({phase, message});
    },
    [],
  );

  // Staged cache initialization: Kael only on startup; creature assets lazily when entering combat regions
  // while pre-generating primary region textures incrementally during Main Menu idle slices.
  useEffect(() => {
    getKaelGeometries();
    scheduleIdleEnvironmentPrewarm();
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    if (qualityPref === 'HIGH') setBloomAutoDisabled(false);
  }, [qualityPref]);

  // Optional smooth mouse-wheel zoom in Warden Haven (ignored while paused, in menu, or scrolling UI modals)
  useEffect(() => {
    hqZoomRef.current = 1.0;
    const el = containerRef.current;
    if (!el || mode !== 'HQ') return;
    const onWheel = (e: WheelEvent) => {
      if (isPausedRef.current || gameStateRef.current.status !== 'PLAYING') {
        return;
      }
      if (
        e.target instanceof HTMLElement &&
        e.target.closest('[data-ui-scroll], .overflow-y-auto, [role="dialog"]')
      ) {
        return;
      }
      const step = Math.sign(e.deltaY) * 0.06;
      hqZoomRef.current = THREE.MathUtils.clamp(
        hqZoomRef.current + step,
        0.78,
        1.32,
      );
    };
    el.addEventListener('wheel', onWheel, {passive: true});
    return () => el.removeEventListener('wheel', onWheel);
  }, [mode, gameStateRef]);

  const configuredSunScale = getConfig('sunIntensity') / 3.0;
  const lightingPreset = useMemo(
    () =>
      getSceneLightingPreset(
        gameState.status === 'START',
        mode === 'HQ',
        mode === 'TITAN_RAID' ? 'CELESTIAL_SANCTUARY' : arenaTheme,
        configuredSunScale,
      ),
    [gameState.status, mode, arenaTheme, configuredSunScale],
  );

  const sceneBg = useMemo(
    () => ({
      background: new THREE.Color(lightingPreset.bgColor),
    }),
    [lightingPreset.bgColor],
  );

  const createGlRenderer = useCallback(
    (defaultProps: Record<string, unknown>) => {
      try {
        const context =
          !defaultProps.context &&
          defaultProps.canvas instanceof HTMLCanvasElement
            ? (defaultProps.canvas.getContext('webgl2', {
                alpha: false,
                antialias: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }) ?? undefined)
            : undefined;
        const renderer = new THREE.WebGLRenderer({
          ...defaultProps,
          ...(context ? {context} : {}),
          alpha: false,
          antialias: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.76;
        return renderer;
      } catch (err) {
        console.error(err);
        setWebGlAvailable(false);
        return new Promise<never>(() => {});
      }
    },
    [],
  );

  const renderSuspended =
    isPaused ||
    autoStartPending ||
    tabHidden ||
    gameState.status === 'VICTORY' ||
    gameState.status === 'GAME_OVER';
  const scenarioLabel =
    gameState.status === 'START'
      ? 'MAIN_MENU'
      : mode === 'STORY'
        ? `${mode}:${storyChapterId}`
        : `${mode}:${arenaTheme}`;
  const effectiveDiagnosticOverrides = perfMonitor.isDevelopmentBuild()
    ? diagnosticOverrides
    : DEFAULT_DIAGNOSTIC_OVERRIDES;
  const shadowMapRes = quality === 'HIGH' ? 1024 : 512;
  const shadowExtent = quality === 'HIGH' ? SUN_SHADOW_EXTENT : 15;
  const invalidateKey = `${runKey}|${gameState.status}|${quality}|${bloomAutoDisabled}|${menuSoulPreview}|${progression.equippedWeapon}|${progression.outfitAccent}|${mode}|${preparingScene ? 1 : 0}`;

  return (
    <div ref={containerRef} className="w-full h-full canvas-wrapper">
      {fatalRenderErr ? (
        <WebGlUnavailableFallback
          title={`${fatalRenderErr.phase} Error`}
          detail={`${fatalRenderErr.message} (${mode} · ${arenaTheme})`}
          onRetry={() => {
            setFatalRenderErr(null);
            onRetryRun?.();
          }}
          onReturnToMenu={() => {
            setFatalRenderErr(null);
            onReturnToMenu?.();
          }}
        />
      ) : webGlAvailable ? (
        <CanvasErrorBoundary
          onReportError={(err) => reportRenderContextError('RENDERING', err)}
          onRetry={onRetryRun}
          onReturnToMenu={onReturnToMenu}>
          <Canvas
            frameloop="never"
            shadows={
              effectiveDiagnosticOverrides.minimalWebglScene || quality === 'LOW'
                ? false
                : quality === 'MEDIUM'
                  ? true
                  : 'soft'
            }
            dpr={1}
            camera={INITIAL_CANVAS_CAMERA}
            gl={createGlRenderer}
            scene={sceneBg}>
            <Suspense fallback={null}>
              <CameraSetup />
              <SceneShaderPrewarmer
                resourceKey={shaderResourceKey}
                sessionKey={prepSessionKey}
                mode={mode}
                arenaTheme={arenaTheme}
                active={preparingScene}
                clockAdapterRef={clockAdapterRef}
                onProgress={onPreparingProgress}
                onReady={handleShaderPrepReady}
                onReportError={reportRenderContextError}
                onEssentialFailure={handleFatalRenderFailure}
              />
              <MasterRenderPipeline
                qualityPref={qualityPref}
                resolvedQuality={quality}
                targetFpsPref={targetFpsPref}
                maxFpsPref={maxFpsPref}
                diagnosticOverrides={effectiveDiagnosticOverrides}
                scenarioLabel={scenarioLabel}
                activeMode={mode}
                paused={renderSuspended}
                preparingScene={preparingScene}
                tabHidden={tabHidden}
                isMainMenu={gameState.status === 'START'}
                bloomAutoDisabled={bloomAutoDisabled}
                invalidateKey={invalidateKey}
                clockAdapterRef={clockAdapterRef}
                onAutoQualityStep={onAutoQualityStep ?? (() => {})}
                onBloomAutoDisable={setBloomAutoDisabled}
                onContextRestoredInvalidate={handleContextRestoredInvalidate}
                onReportError={reportRenderContextError}
                onFatalError={handleFatalRenderFailure}
              />

              <ambientLight
                color={lightingPreset.ambientColor}
                intensity={lightingPreset.ambientIntensity}
              />
              <SunLight
                castShadows={quality !== 'LOW'}
                shadowMapRes={shadowMapRes}
                shadowExtent={shadowExtent}
                sunColor={lightingPreset.sunColor}
                sunIntensity={lightingPreset.sunIntensity}
              />
              <hemisphereLight
                color={lightingPreset.hemiSkyColor}
                groundColor={lightingPreset.hemiGroundColor}
                intensity={lightingPreset.hemiIntensity}
              />

              <Physics
                key={`phys-${runKey}`}
                gravity={[0, getConfig('gravity'), 0]}
                timeStep={1 / 60}
                interpolate={true}
                paused={isPaused || preparingScene || gameState.status !== 'PLAYING'}>
              <DiagnosticRenderProvider value={effectiveDiagnosticOverrides}>
              <EnvAnimProvider>
                <Scene
                  key={`scene-${runKey}`}
                  gameStatus={gameState.status}
                  setGameState={setGameState}
                  mode={mode}
                  arenaTheme={arenaTheme}
                  difficulty={difficulty}
                  progression={progression}
                  onUnlockFragment={onUnlockFragment}
                  onUnlockJournal={onUnlockJournal}
                  onMonsterKilled={onMonsterKilled}
                  onGrantShards={onGrantShards}
                  onGrantWeaponMastery={onGrantWeaponMastery}
                  onBountyEvent={onBountyEvent}
                  onDailyCompleted={onDailyCompleted}
                  onDiscoverLandmark={onDiscoverLandmark}
                  onStoryObjectiveCompleted={onStoryObjectiveCompleted}
                  onMiniBossDefeated={onMiniBossDefeated}
                  onMissionVictory={onMissionVictory}
                  storyChapterId={storyChapterId}
                  storyCheckpointId={storyCheckpointId}
                  isStoryReplay={isStoryReplay}
                  hqEpilogueActive={hqEpilogueActive}
                  onStoryCheckpoint={onStoryCheckpoint}
                  onBossDefeated={onBossDefeated}
                  onStoryCleared={onStoryCleared}
                  onOpenHqStation={onOpenHqStation}
                  onToggleWeapon={onToggleWeapon}
                  onTogglePause={onTogglePause}
                  inputRef={inputRef}
                  touchRef={touchRef}
                  actionQueueRef={actionQueueRef}
                  navCommandRef={navCommandRef}
                  hudRef={hudRef}
                  onHudSync={onHudSync}
                  onCombatNotice={onCombatNotice}
                  onDuckMusic={onDuckMusic}
                  isPaused={isPaused || autoStartPending}
                  assistOn={assistOn}
                  cameraShakeOn={cameraShakeOn}
                  reducedFlashing={reducedFlashing}
                  reducedMotion={reducedMotion}
                  stuckHintsEnabled={stuckHintsEnabled}
                  activeLessonId={activeLessonId}
                  preparingScene={preparingScene}
                  sensitivity={sensitivity}
                  quality={quality}
                  menuSoulPreview={menuSoulPreview}
                  menuQuoteMood={menuQuoteMood}
                  hqZoomRef={hqZoomRef}
                  exitChat={exitChat}
                  gameStateRef={gameStateRef}
                />
              </EnvAnimProvider>
              </DiagnosticRenderProvider>
              </Physics>

              {quality === 'HIGH' &&
                !bloomAutoDisabled &&
                !reducedFlashing &&
                !effectiveDiagnosticOverrides.hideTransparentVfx && (
                  <EffectComposer multisampling={0}>
                    <Bloom
                      luminanceThreshold={1.85}
                      luminanceSmoothing={0.45}
                      intensity={0.22}
                      mipmapBlur
                    />
                  </EffectComposer>
                )}
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback
          onRetry={() => {
            setWebGlAvailable(canCreateWebGLContext());
            onRetryRun?.();
          }}
          onReturnToMenu={() => {
            setWebGlAvailable(canCreateWebGLContext());
            onReturnToMenu?.();
          }}
        />
      )}
    </div>
  );
}, (prev, next) => {
  const pW = prev.progression.equippedWeapon;
  const nW = next.progression.equippedWeapon;
  return (
    prev.runKey === next.runKey &&
    prev.gameState.status === next.gameState.status &&
    prev.mode === next.mode &&
    prev.arenaTheme === next.arenaTheme &&
    prev.difficulty === next.difficulty &&
    prev.storyChapterId === next.storyChapterId &&
    prev.storyCheckpointId === next.storyCheckpointId &&
    prev.isStoryReplay === next.isStoryReplay &&
    prev.hqEpilogueActive === next.hqEpilogueActive &&
    prev.isPaused === next.isPaused &&
    prev.autoStartPending === next.autoStartPending &&
    prev.assistOn === next.assistOn &&
    prev.cameraShakeOn === next.cameraShakeOn &&
    prev.reducedFlashing === next.reducedFlashing &&
    prev.reducedMotion === next.reducedMotion &&
    prev.stuckHintsEnabled === next.stuckHintsEnabled &&
    prev.activeLessonId === next.activeLessonId &&
    prev.sensitivity === next.sensitivity &&
    prev.qualityPref === next.qualityPref &&
    prev.quality === next.quality &&
    prev.targetFpsPref === next.targetFpsPref &&
    prev.maxFpsPref === next.maxFpsPref &&
    prev.diagnosticOverrides === next.diagnosticOverrides &&
    prev.menuSoulPreview === next.menuSoulPreview &&
    prev.menuQuoteMood === next.menuQuoteMood &&
    pW === nW &&
    prev.progression.weapons[pW]?.level === next.progression.weapons[nW]?.level &&
    prev.progression.weapons[pW]?.masteryRank === next.progression.weapons[nW]?.masteryRank &&
    prev.progression.outfitAccent === next.progression.outfitAccent &&
    prev.progression.equippedFragments === next.progression.equippedFragments &&
    prev.progression.equippedImprints === next.progression.equippedImprints &&
    prev.progression.unlockedTechniques === next.progression.unlockedTechniques &&
    prev.progression.hqUpgrades === next.progression.hqUpgrades &&
    prev.progression.completedLessons === next.progression.completedLessons &&
    prev.progression.accountLevel === next.progression.accountLevel &&
    prev.progression.missionsCompleted === next.progression.missionsCompleted &&
    prev.progression.storyCleared === next.progression.storyCleared &&
    prev.progression.storyCampaign?.completedChapters === next.progression.storyCampaign?.completedChapters
  );
});
