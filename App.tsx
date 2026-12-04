// tslint:disable
/* eslint-disable */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  ArcadeIcon,
  type ArcadeIconName,
  getWeaponIconName,
} from './components/ArcadeIcons';
import {
  CurrencyDisplay,
  FRACTURED_EMBLEM_DATA_URI,
  FracturedBrandLogo,
  FracturedEmblem,
  GameButton,
  IconButton,
  MAIN_MENU_TAGLINES,
  PixelPanel,
} from './components/AtelierUI';
import {AdventureMapModal} from './components/AdventureMapModal';
import {
  CombatHeaderScoped,
  CombatViewportHud,
  readLatestHud,
} from './components/CombatOverlayShell';
import {CombatGuideModal} from './components/CombatGuideModal';
import {
  EquipmentWorkshopModal,
  type WorkshopTabId,
} from './components/EquipmentWorkshopModal';
import {GratitudeJournalModal} from './components/GratitudeJournalModal';
import {KaelAnimePortrait} from './components/KaelPortraits';
import {MissionBoardModal} from './components/MissionBoardModal';
import {MissionResultsModal} from './components/MissionResultsModal';
import {StoryChronicleModal} from './components/StoryChronicleModal';
import {WardenArchivesModal} from './components/WardenArchivesModal';
import {WardensModal} from './components/WardensModal';
import {
  DEFAULT_PROGRESSION,
  getConfig,
  THEME,
} from './constants';
import {
  BOUNTY_CATALOG,
  type BountyEventType,
  CONTEXTUAL_BARKS,
  ECHO_IMPRINTS_DATA,
  getDailyChallengeSeed,
  getWeaponUpgradeCost,
  GRATITUDE_JOURNAL_ENTRIES,
  HQ_RECONSTRUCTION_PROJECTS,
  MEMORY_FRAGMENTS_DATA,
  type PrimaryExperienceMode,
  REGION_ATLAS,
  TECHNIQUES,
  WEAPON_ORDER,
  WEAPONS,
} from './data/gameData';
import {
  DEFAULT_STORY_CAMPAIGN,
  getCampaignProgressLevel,
  getCheckpointFromHostLevel,
  getContinueStoryTarget,
  getStoryChapterDef,
  getStoryChapterScript,
  getStoryCheckpointDef,
  isStoryChapterUnlocked,
  STORY_CAMPAIGN_CHAPTERS,
  TOTAL_CAMPAIGN_LEVELS,
} from './data/storyCampaign';
import {
  applyBountyEventPure,
  applyWeaponMasteryPure,
  flushProgressionSaveToStorage,
  getDefaultSavedSettings,
  getStorageDiagnosticsSnapshot,
  loadSavedProgressionWithDiagnostics,
  refreshPlayerIdentityStability,
  sanitizeSavedSettings,
  type SavedUserSettings,
  SETTINGS_STORAGE_KEY,
} from './systems/saveValidation';
import {
  awardPersonalBestImprovementPure,
  awardWardenAchievementPure,
  CAMPAIGN_COMPLETE_ACHIEVEMENT_ID,
  getDailyExpeditionAchievementId,
  getDifficultyClearedAchievementId,
  getExpeditionRegionAchievementId,
  getFragmentAchievementId,
  getLandmarkAchievementId,
  getStoryChapterClearAchievementId,
  getStoryObjectiveAchievementId,
  getSubmittableWardenScore,
  getWardenRankInfo,
  getWeaponMasteryAchievementId,
  getWeaponUnlockAchievementId,
  STARTER_MEMORY_FRAGMENTS,
  TITAN_RAID_CLEAR_ACHIEVEMENT_ID,
  UNLOCKABLE_WEAPON_IDS,
} from './systems/wardenScore';
import {Game, type NavImmediateCommand} from './Game';
import {getLobbyQuotes} from './systems/dialogueRegistry';
import {
  floatingFeedbackStore,
  MAX_FLOATING_POOL,
} from './systems/floatingFeedback';
import {
  hudStore,
  INITIAL_HUD_STATE,
  shallowEqualObject,
  useHudSelector,
} from './systems/hudStore';
import {
  detectInitialAutoQuality,
  perfMonitor,
} from './systems/perfTelemetry';
import {createInitialInputSnapshot, type InputSnapshot} from './input';
import {
  createTouchState,
  useTouchMode,
  useTouchReset,
} from './TouchControls';
import type {
  ArenaThemeId,
  CinematicSceneId,
  CombatNoticeItem,
  DifficultyTier,
  EchoImprintId,
  EnemyKind,
  GameActionQueue,
  GameMode,
  HqUpgradeId,
  HudSnapshot,
  JournalEntryId,
  MaxFpsCap,
  MemoryFragmentId,
  PlayerProgression,
  QualityPreference,
  QualityTier,
  StoryChapterId,
  StoryCheckpointId,
  TargetFpsPreference,
  TechniqueId,
  WardenRunAwardItem,
  WeaponId,
} from './types';
import {gameAudio} from './utils';
import BackgroundMusic from './utils/BackgroundMusic';
import {
  AuraPresence,
  type GameState,
  MenuOverlay,
  useIsMobile,
} from './utils/helper';
import {
  getPlaygroundBootState,
  usePlayground,
  usePlaygroundGameLifecycle,
  usePlaygroundResume,
  useRpc,
} from './utils/usePlayground';

interface CustomWindow extends Window {
  canHandleBackKey?: boolean;
}

function loadSavedSettings(): SavedUserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return getDefaultSavedSettings();
    return sanitizeSavedSettings(JSON.parse(raw));
  } catch {
    return getDefaultSavedSettings();
  }
}

const INITIAL_HUD: HudSnapshot = INITIAL_HUD_STATE;

const FloatingCombatDomLayer = React.memo(function FloatingCombatDomLayer() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none overflow-hidden">
      {Array.from({length: MAX_FLOATING_POOL}, (_, i) => (
        <div
          key={`fc-dom-${i}`}
          ref={(el) => floatingFeedbackStore.bindDiv(i, el)}
          style={{display: 'none'}}
        />
      ))}
    </div>
  );
});

class InterfaceErrorBoundary extends React.Component<
  {
    readonly label: string;
    readonly arenaTheme: ArenaThemeId;
    readonly activeMode: GameMode;
    readonly onClose: () => void;
    readonly children: React.ReactNode;
  },
  {readonly error: Error | null}
> {
  state: {readonly error: Error | null} = {error: null};

  static getDerivedStateFromError(error: Error) {
    return {error};
  }

  componentDidCatch(error: Error): void {
    perfMonitor.recordRenderError('RENDERING', error, {
      map: this.props.activeMode === 'HQ' ? 'WARDEN_HAVEN' : this.props.arenaTheme,
      gameMode: this.props.activeMode,
      cinematic: 'NONE',
      missionStage: `UI:${this.props.label}`,
    });
  }

  render(): React.ReactNode {
    if (this.state.error) {
      return (
        <MenuOverlay tone="neutral" size="compact" zIndex={70}>
          <div className="rpg-panel w-full p-5 text-center space-y-3 border-[#ED535F]/75">
            <h2
              style={{fontFamily: THEME.displayFont, color: THEME.ragePrimary}}
              className="text-lg font-black uppercase">
              {this.props.label} Unavailable
            </h2>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              An unexpected interface error was caught safely. Your mission and saved progress are intact.
            </p>
            <GameButton
              variant="primary"
              size="sm"
              onClick={() => {
                this.setState({error: null});
                this.props.onClose();
              }}
              className="w-full">
              <span>Close &amp; Return to Game</span>
            </GameButton>
          </div>
        </MenuOverlay>
      );
    }
    return this.props.children;
  }
}

function AdventureMapModalContainer({
  activeMode,
  activeStoryChapterId,
  arenaTheme,
  onNavCommand,
  onClose,
}: {
  activeMode: GameMode;
  activeStoryChapterId: StoryChapterId;
  arenaTheme: ArenaThemeId;
  onNavCommand: (cmd: NavImmediateCommand) => void;
  onClose: () => void;
}) {
  const m = useHudSelector(
    (h) => ({
      playerX: h.playerX,
      playerZ: h.playerZ,
      playerRotY: h.playerRotY,
      objectivePos: h.objectivePos,
      bossPos: h.bossPos,
      nearbyEncounters: h.nearbyEncounters,
      visitedLandmarks: h.visitedLandmarks,
      discoveredShrines: h.discoveredShrines,
      extractionActive: h.extractionActive,
      navGuidance: h.navGuidance,
    }),
    shallowEqualObject,
  );
  return (
    <AdventureMapModal
      mode={activeMode}
      storyChapterLabel={getStoryChapterDef(activeStoryChapterId).title}
      arenaTheme={arenaTheme}
      playerX={m.playerX}
      playerZ={m.playerZ}
      playerRotY={m.playerRotY}
      objectivePos={m.objectivePos}
      bossPos={m.bossPos}
      nearbyEncounters={m.nearbyEncounters}
      visitedLandmarks={m.visitedLandmarks}
      discoveredShrines={m.discoveredShrines}
      extractionActive={m.extractionActive}
      navGuidance={m.navGuidance}
      onNavigateMainObjective={() => {
        onNavCommand({type: 'SET_CUSTOM_TARGET', target: null});
        onNavCommand({type: 'SET_ACTIVE', active: true});
      }}
      onStopGuidance={() => {
        onNavCommand({type: 'SET_ACTIVE', active: false});
      }}
      onSelectCustomTarget={(target) => {
        onNavCommand({type: 'SET_CUSTOM_TARGET', target});
      }}
      onSelectHqTarget={(targetId) => {
        onNavCommand({type: 'SET_HQ_TARGET', targetId});
      }}
      onClose={onClose}
    />
  );
}

function CombatGuideModalContainer({
  isMobile,
  reducedMotion,
  inGameplay,
  activeMode,
  menuStorySummary,
  completedLessons,
  inDojo,
  onNavCommand,
  onPracticeLesson,
  onMarkLessonComplete,
  onClose,
}: {
  isMobile: boolean;
  reducedMotion: boolean;
  inGameplay: boolean;
  activeMode: GameMode;
  menuStorySummary?: {chapterTitle: string; objectiveSummary: string};
  completedLessons: number[];
  inDojo: boolean;
  onNavCommand: (cmd: NavImmediateCommand) => void;
  onPracticeLesson: (lessonId: number) => void;
  onMarkLessonComplete: (lessonId: number) => void;
  onClose: () => void;
}) {
  const tutorialFlags = useHudSelector((h) => h.tutorialFlags);
  const navGuidance = useHudSelector((h) => h.navGuidance);
  return (
    <CombatGuideModal
      isMobile={isMobile}
      reducedMotion={reducedMotion}
      inGameplay={inGameplay}
      activeMode={activeMode}
      navGuidance={navGuidance}
      menuStorySummary={menuStorySummary}
      completedLessons={completedLessons}
      liveFlags={tutorialFlags}
      inDojo={inDojo}
      onActivateGuidance={(hqTarget) => {
        if (hqTarget) {
          onNavCommand({type: 'SET_HQ_TARGET', targetId: hqTarget});
        } else {
          onNavCommand({type: 'SET_ACTIVE', active: true});
        }
      }}
      onStopGuidance={() => {
        onNavCommand({type: 'SET_ACTIVE', active: false});
      }}
      onReturnToMainObjective={() => {
        onNavCommand({type: 'SET_CUSTOM_TARGET', target: null});
        onNavCommand({type: 'SET_ACTIVE', active: true});
      }}
      onSelectHqTarget={(hqTarget) => {
        onNavCommand({type: 'SET_HQ_TARGET', targetId: hqTarget});
      }}
      onPracticeLesson={onPracticeLesson}
      onMarkLessonComplete={onMarkLessonComplete}
      onClose={onClose}
    />
  );
}

function buildShuffledTaglineDeck(excludeIdx?: number): number[] {
  const deck = MAIN_MENU_TAGLINES.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  if (excludeIdx !== undefined && deck.length > 1 && deck[0] === excludeIdx) {
    const swapIdx = 1 + Math.floor(Math.random() * (deck.length - 1));
    [deck[0], deck[swapIdx]] = [deck[swapIdx], deck[0]];
  }
  return deck;
}

function createEmptyActionQueue(): GameActionQueue {
  return {
    dash: 0,
    heavy: 0,
    switchSoul: 0,
    special: 0,
    ultimate: 0,
    convergence: 0,
    interact: 0,
    upgradeAttack: 0,
    upgradeAbility: 0,
    upgradeVitality: 0,
    skipIntro: 0,
    pickAbyssIdx: -1,
    acceptExpeditionRisk: 0,
    replayCinematicId: null,
    trainingSpawnWave: 0,
    trainingResetResonance: 0,
    trainingToggleWeapon: 0,
    advanceDialogue: 0,
    setGuidanceActive: -1,
    setHqNavTarget: null,
    dismissStuckHint: 0,
  };
}

export default function App() {
  const {sdk, isReady} = usePlayground();
  const [sdkLoadTimeoutExpired, setSdkLoadTimeoutExpired] = useState(false);
  useEffect(() => {
    if (isReady) return;
    const tid = window.setTimeout(() => setSdkLoadTimeoutExpired(true), 6000);
    return () => window.clearTimeout(tid);
  }, [isReady]);
  const isFakeSdk =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'test.com' ||
      (window as unknown as {__PLAYGROUND_PREVIEW__?: boolean})
        .__PLAYGROUND_PREVIEW__ === true ||
      (window as unknown as {PlaygroundSDK?: {name?: string}}).PlaygroundSDK
        ?.name === 'FakePlaygroundSDK');
  const sdkStatus: 'pending' | 'ready' | 'unavailable' = isReady
    ? 'ready'
    : sdkLoadTimeoutExpired
      ? 'unavailable'
      : 'pending';
  const [exitChat] = useRpc<Record<string, unknown>, void>('ExitChat');
  const isMobile = useIsMobile();
  const sharedInputRef = useRef<InputSnapshot>(createInitialInputSnapshot());
  const touchRef = useRef(createTouchState());
  const showTouchControls = useTouchMode(touchRef);
  const actionQueueRef = useRef<GameActionQueue>(createEmptyActionQueue());
  const navCommandRef = useRef<((cmd: NavImmediateCommand) => void) | null>(
    null,
  );
  const dispatchNavCommand = useCallback((cmd: NavImmediateCommand) => {
    if (navCommandRef.current) {
      navCommandRef.current(cmd);
      return;
    }
    if (cmd.type === 'SET_HQ_TARGET') {
      actionQueueRef.current.setHqNavTarget = cmd.targetId;
      actionQueueRef.current.setGuidanceActive = 1;
    } else if (cmd.type === 'SET_CUSTOM_TARGET') {
      actionQueueRef.current.setCustomNavTarget = cmd.target;
      if (cmd.target) actionQueueRef.current.setGuidanceActive = 1;
    } else if (cmd.type === 'SET_ACTIVE') {
      actionQueueRef.current.setGuidanceActive = cmd.active ? 1 : 0;
    } else if (cmd.type === 'DISMISS_STUCK') {
      actionQueueRef.current.dismissStuckHint += 1;
    }
  }, []);

  const [hostBootState] = useState(() => getPlaygroundBootState());
  const hostAuthorizedLevel = hostBootState.persistenceEnabled
    ? Math.min(TOTAL_CAMPAIGN_LEVELS, hostBootState.level)
    : 1;

  // Do not remove: Playground save/resume
  const {initialLevel, initialScore, persistenceEnabled, autoStartPending} =
    usePlaygroundResume({
      isReady,
      onAutoStart: () => {
        if (gameStateRef.current.status === 'START' && !isAnyModalOpenRef.current) {
          continueStory();
        }
      },
    });

  const initialSaveLoadRef = useRef<ReturnType<
    typeof loadSavedProgressionWithDiagnostics
  > | null>(null);
  if (!initialSaveLoadRef.current) {
    initialSaveLoadRef.current = loadSavedProgressionWithDiagnostics({
      resetSessionLock: true,
      hostAuthorizedLevel,
    });
  }
  const [progression, setProgression] = useState<PlayerProgression>(
    () => initialSaveLoadRef.current!.progression,
  );
  const [saveFailureMessage, setSaveFailureMessage] = useState<string | null>(
    () => {
      const rs = initialSaveLoadRef.current?.readStatus;
      if (rs === 'STORAGE_INACCESSIBLE') {
        return 'Progress cannot be saved in this browser. Your current session remains active.';
      }
      if (rs === 'CORRUPTED') {
        return 'Saved data could not be updated automatically in this browser session.';
      }
      return null;
    },
  );
  const saveFailureNotifiedRef = useRef(false);
  const onSaveFailureToastRef = useRef<((msg: string) => void) | null>(null);
  const replayCineTimerRef = useRef<number | null>(null);
  const isAnyModalOpenRef = useRef(false);

  const hasUserModifiedProgRef = useRef(false);
  const progressionRef = useRef(progression);
  progressionRef.current = progression;

  const dirtyProgressionRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const maxSaveTimerRef = useRef<number | null>(null);
  const saveRetryTimerRef = useRef<number | null>(null);
  const saveRetryCountRef = useRef(0);
  const hudRef = useRef<HudSnapshot>(INITIAL_HUD);
  const handleHudSync = useCallback((snap: HudSnapshot) => {
    hudStore.publish(snap);
  }, []);

  const clearSaveTimers = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (maxSaveTimerRef.current !== null) {
      window.clearTimeout(maxSaveTimerRef.current);
      maxSaveTimerRef.current = null;
    }
    if (saveRetryTimerRef.current !== null) {
      window.clearTimeout(saveRetryTimerRef.current);
      saveRetryTimerRef.current = null;
    }
  }, []);

  const reportSaveFailure = useCallback((msg: string) => {
    setSaveFailureMessage(msg);
    if (!saveFailureNotifiedRef.current) {
      saveFailureNotifiedRef.current = true;
      onSaveFailureToastRef.current?.(msg);
    }
  }, []);

  const flushProgressionSave = useCallback(() => {
    clearSaveTimers();
    if (!dirtyProgressionRef.current) return;
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const res = flushProgressionSaveToStorage(progressionRef.current);
    if (res.ok) {
      dirtyProgressionRef.current = false;
      saveRetryCountRef.current = 0;
      saveFailureNotifiedRef.current = false;
      setSaveFailureMessage((prev) => (prev === null ? prev : null));
      if (typeof performance !== 'undefined') {
        const ms = performance.now() - t0;
        if (ms >= 2.0) perfMonitor.markExpensiveOp('SAVE_SERIALIZE', ms);
      }
      return;
    }
    const diagSnap = getStorageDiagnosticsSnapshot();
    if (diagSnap.writeProtected) {
      reportSaveFailure(
        diagSnap.readStatus === 'CORRUPTED'
          ? 'Saved data could not be updated automatically in this browser session.'
          : 'Progress cannot be saved in this browser. Your current session remains active.',
      );
      return;
    }
    // Keep dirtyProgressionRef = true on transient write failure and schedule controlled retry
    if (saveRetryCountRef.current < 5 && saveRetryTimerRef.current === null) {
      const delay = 1200 * Math.pow(2, saveRetryCountRef.current);
      saveRetryCountRef.current += 1;
      saveRetryTimerRef.current = window.setTimeout(() => {
        saveRetryTimerRef.current = null;
        flushProgressionSave();
      }, delay);
    } else if (saveRetryCountRef.current >= 5) {
      reportSaveFailure(
        'Progress could not be saved in this browser. Your current session remains active.',
      );
    }
  }, [clearSaveTimers, reportSaveFailure]);

  const scheduleProgressionSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      flushProgressionSave();
    }, 750);
    // Bounded maximum save delay (2.5s) prevents continuous progression updates from starving saves
    if (maxSaveTimerRef.current === null) {
      maxSaveTimerRef.current = window.setTimeout(() => {
        maxSaveTimerRef.current = null;
        flushProgressionSave();
      }, 2500);
    }
  }, [flushProgressionSave]);

  const updateProgressionSync = useCallback(
    (updater: (prev: PlayerProgression) => PlayerProgression): boolean => {
      const prev = progressionRef.current;
      const next = updater(prev);
      if (next === prev) return false;
      hasUserModifiedProgRef.current = true;
      dirtyProgressionRef.current = true;
      saveRetryCountRef.current = 0;
      progressionRef.current = next;
      setProgression(next);
      const nextSubmittable = getSubmittableWardenScore(next);
      setGameState((gs) =>
        gs.score === nextSubmittable ? gs : {...gs, score: nextSubmittable},
      );
      scheduleProgressionSave();
      return true;
    },
    [scheduleProgressionSave],
  );

  const TOTAL_STAGES = TOTAL_CAMPAIGN_LEVELS;
  const startLevel = Math.min(initialLevel, TOTAL_STAGES);
  // Global leaderboard score is strictly the validated, trusted cumulative Warden Score
  // (never importing arbitrary/unverified host initialScore or adding it to local score).
  const startScore = getSubmittableWardenScore(progression);

  const levelStartScoreRef = useRef(startScore);
  const prevLevelRef = useRef(startLevel);
  const runWonRef = useRef(false);

  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    score: startScore,
    level: startLevel,
  });

  const gameStateRef = useRef(gameState);
  gameStateRef.current = gameState;

  const [gameKey, setGameKey] = useState(0);
  const [activeMode, setActiveMode] = useState<GameMode>('STORY');
  const [activeStoryChapterId, setActiveStoryChapterId] =
    useState<StoryChapterId>('CH1_WORLD_BROKE');
  const [activeStoryCheckpointId, setActiveStoryCheckpointId] =
    useState<StoryCheckpointId>('CH1_ARRIVAL');
  const [isStoryReplayRun, setIsStoryReplayRun] = useState(false);
  const [hqEpilogueActive, setHqEpilogueActive] = useState(false);
  const [arenaTheme, setArenaTheme] =
    useState<ArenaThemeId>('LANTERN_CROSSING');
  const [difficulty, setDifficulty] = useState<DifficultyTier>('NORMAL');

  // Monitor player identity availability after SDK init: never merge profiles!
  useEffect(() => {
    const check = refreshPlayerIdentityStability();
    if (check.changed) {
      if (!hasUserModifiedProgRef.current && !dirtyProgressionRef.current) {
        const reloaded = loadSavedProgressionWithDiagnostics({
          resetSessionLock: true,
          hostAuthorizedLevel,
        });
        progressionRef.current = reloaded.progression;
        setProgression(reloaded.progression);
        setGameState((gs) => ({
          ...gs,
          score: getSubmittableWardenScore(reloaded.progression),
        }));
        if (reloaded.readStatus === 'STORAGE_INACCESSIBLE') {
          reportSaveFailure(
            'Progress cannot be saved in this browser. Your current session remains active.',
          );
        } else if (reloaded.readStatus === 'CORRUPTED') {
          reportSaveFailure(
            'Saved data could not be updated automatically in this browser session.',
          );
        }
      }
    }
  }, [hostAuthorizedLevel, isReady, reportSaveFailure]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden) flushProgressionSave();
    };
    window.addEventListener('pagehide', flushProgressionSave);
    window.addEventListener('beforeunload', flushProgressionSave);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('pagehide', flushProgressionSave);
      window.removeEventListener('beforeunload', flushProgressionSave);
      document.removeEventListener('visibilitychange', onHide);
      flushProgressionSave();
      clearSaveTimers();
    };
  }, [flushProgressionSave, clearSaveTimers]);

  const [isGameMenuOpen, setIsGameMenuOpen] = useState(false);
  const [isHowToPlayOpen, setIsHowToPlayOpen] = useState(false);
  const [isWardensOpen, setIsWardensOpen] = useState(false);
  const [wardensModalTab, setWardensModalTab] = useState<'GALLERY' | 'LEGACY'>('GALLERY');
  const [leaderboardStatusNote, setLeaderboardStatusNote] = useState<string | null>(null);
  const [isLoadoutOpen, setIsLoadoutOpen] = useState(false);
  const [isMissionsOpen, setIsMissionsOpen] = useState(false);
  const [isChronicleOpen, setIsChronicleOpen] = useState(false);
  const [missionsInitialMode, setMissionsInitialMode] =
    useState<PrimaryExperienceMode>('FRACTURE_EXPEDITION');
  const [isArchivesOpen, setIsArchivesOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<
    'GRAPHICS' | 'AUDIO' | 'CONTROLS' | 'ACCESSIBILITY'
  >('GRAPHICS');
  const [confirmLeaveTarget, setConfirmLeaveTarget] = useState<
    'HQ' | 'MENU' | null
  >(null);
  const [isVillageMapOpen, setIsVillageMapOpen] = useState(false);
  const [isAdventureMapOpen, setIsAdventureMapOpen] = useState(false);
  const [activeLessonId, setActiveLessonId] = useState<number | null>(null);
  const [resultsSkipAnim, setResultsSkipAnim] = useState(false);
  const [workshopTab, setWorkshopTab] = useState<WorkshopTabId>('WEAPONS');
  const [menuSoulPreview, setMenuSoulPreview] = useState<
    'RAGE' | 'SORROW' | 'CONVERGENCE'
  >('RAGE');
  const [menuQuoteIdx, setMenuQuoteIdx] = useState(0);
  const [menuQuoteFading, setMenuQuoteFading] = useState(false);
  const taglineDeckRef = useRef<number[]>(buildShuffledTaglineDeck());
  const taglinePosRef = useRef<number>(0);
  const [menuTaglineIdx, setMenuTaglineIdx] = useState<number>(
    () => taglineDeckRef.current[0],
  );
  const menuTaglineIdxRef = useRef<number>(menuTaglineIdx);
  menuTaglineIdxRef.current = menuTaglineIdx;
  const [menuTaglineVisible, setMenuTaglineVisible] = useState(true);
  const [menuBrandRunKey, setMenuBrandRunKey] = useState(0);
  const prevMenuStatusRef = useRef<GameState['status']>(gameState.status);
  const taglineFadeTimerRef = useRef<number | null>(null);
  const [recentUnlocks, setRecentUnlocks] = useState<string[]>([]);
  const [recentMemories, setRecentMemories] = useState<string[]>([]);
  const [runRecords, setRunRecords] = useState({
    newBestScore: false,
    newBestRank: false,
    newBestDailyTime: false,
  });
  const [runEarned, setRunEarned] = useState({
    shards: 0,
    kills: 0,
    masteryXp: 0,
  });
  const [runWardenAwards, setRunWardenAwards] = useState<WardenRunAwardItem[]>([]);
  const [runAlreadyClaimed, setRunAlreadyClaimed] = useState<string[]>([]);
  const [combatNotices, setCombatNotices] = useState<CombatNoticeItem[]>([]);
  const noticeSeqRef = useRef(1);
  const noticeCooldownMapRef = useRef<Map<string, number>>(new Map());
  const noticeTimersRef = useRef<Set<number>>(new Set());
  const victoryProcessedKeyRef = useRef<number>(-1);
  const lastLaunchAtRef = useRef<number>(-1000);
  const processedRunTxRef = useRef<Set<string>>(new Set());
  const gameKeyRef = useRef(0);
  gameKeyRef.current = gameKey;
  const activeDailyDateKeyRef = useRef(getDailyChallengeSeed().dateKey);

  const pushCombatNotice = useCallback(
    (
      notice: {
        dedupeKey: string;
        title: string;
        detail?: string;
        accent: string;
        icon: ArcadeIconName;
      },
      durationMs = 1750,
    ) => {
      const now = performance.now();
      const prevAt = noticeCooldownMapRef.current.get(notice.dedupeKey) ?? -1e9;
      if (now - prevAt < 450) return;
      noticeCooldownMapRef.current.set(notice.dedupeKey, now);
      const id = noticeSeqRef.current++;
      const entry: CombatNoticeItem = {
        id,
        dedupeKey: notice.dedupeKey,
        title: notice.title,
        detail: notice.detail,
        accent: notice.accent,
        icon: notice.icon,
        expiresAt: now + durationMs,
      };
      setCombatNotices((prev) => [
        ...prev.filter((n) => n.dedupeKey !== notice.dedupeKey).slice(-1),
        entry,
      ]);
      const tid = window.setTimeout(() => {
        noticeTimersRef.current.delete(tid);
        setCombatNotices((prev) => prev.filter((n) => n.id !== id));
      }, durationMs);
      noticeTimersRef.current.add(tid);
    },
    [],
  );

  const showToast = useCallback(
    (msg: string, durationMs = 2600) => {
      pushCombatNotice(
        {
          dedupeKey: msg.slice(0, 24),
          title: msg,
          accent: THEME.convergenceGold,
          icon: 'shards',
        },
        durationMs,
      );
    },
    [pushCombatNotice],
  );
  onSaveFailureToastRef.current = (msg: string) => showToast(msg, 4200);

  const initialSettingsRef = useRef<SavedUserSettings | null>(null);
  if (!initialSettingsRef.current) {
    initialSettingsRef.current = loadSavedSettings();
  }
  const initialSettings = initialSettingsRef.current;
  const [isSfxMuted, setIsSfxMuted] = useState(false);
  const [isMusicMuted, setIsMusicMuted] = useState(false);
  const [musicVolume, setMusicVolume] = useState(initialSettings.musicVolume);
  const [sfxVolume, setSfxVolume] = useState(initialSettings.sfxVolume);
  const [ambienceVolume, setAmbienceVolume] = useState(
    initialSettings.ambienceVolume,
  );
  const [isMusicDucked, setIsMusicDucked] = useState(false);
  const [assistOn, setAssistOn] = useState(initialSettings.assistOn);
  const [cameraShakeOn, setCameraShakeOn] = useState(
    initialSettings.cameraShakeOn,
  );
  const [reducedFlashing, setReducedFlashing] = useState(
    initialSettings.reducedFlashing,
  );
  const [reducedMotion, setReducedMotion] = useState(
    initialSettings.reducedMotion,
  );
  const [stuckHintsEnabled, setStuckHintsEnabled] = useState(
    initialSettings.stuckHintsEnabled,
  );
  const [menuPanelCollapsed, setMenuPanelCollapsed] = useState(
    initialSettings.menuPanelCollapsed,
  );
  const [sensitivity, setSensitivity] = useState(initialSettings.sensitivity);
  const [qualityPref, setQualityPref] = useState<QualityPreference>(
    initialSettings.quality,
  );
  const [targetFpsPref, setTargetFpsPref] = useState<TargetFpsPreference>(
    initialSettings.targetFps,
  );
  const [maxFpsPref, setMaxFpsPref] = useState<MaxFpsCap>(
    initialSettings.maxFps,
  );
  const [isPreparingScene, setIsPreparingScene] = useState(false);
  const [prepProgress, setPrepProgress] = useState<{
    stage: 'ASSETS' | 'SHADERS' | 'READY';
    pct: number;
  }>({stage: 'ASSETS', pct: 0});
  const handlePreparingProgress = useCallback(
    (stage: 'ASSETS' | 'SHADERS' | 'READY', pct: number) => {
      setPrepProgress((prev) =>
        prev.stage === stage && prev.pct === pct ? prev : {stage, pct},
      );
    },
    [],
  );
  const autoProbeRef = useRef<{tier: QualityTier; hint: string} | null>(null);
  if (!autoProbeRef.current) {
    autoProbeRef.current = detectInitialAutoQuality();
    perfMonitor.setHardwareHint(autoProbeRef.current.hint);
  }
  const [autoQualityTier, setAutoQualityTier] = useState<QualityTier>(
    autoProbeRef.current.tier,
  );
  const resolvedQuality: QualityTier =
    qualityPref === 'AUTO' ? autoQualityTier : qualityPref;

  useEffect(() => {
    try {
      const payload: SavedUserSettings = {
        musicVolume,
        sfxVolume,
        ambienceVolume,
        assistOn,
        cameraShakeOn,
        reducedFlashing,
        reducedMotion,
        stuckHintsEnabled,
        menuPanelCollapsed,
        sensitivity,
        quality: qualityPref,
        targetFps: targetFpsPref,
        maxFps: maxFpsPref,
      };
      window.localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify(payload),
      );
    } catch {}
  }, [
    musicVolume,
    sfxVolume,
    ambienceVolume,
    assistOn,
    cameraShakeOn,
    reducedFlashing,
    reducedMotion,
    stuckHintsEnabled,
    menuPanelCollapsed,
    sensitivity,
    qualityPref,
    targetFpsPref,
    maxFpsPref,
  ]);

  const isAnyModalOpen =
    isGameMenuOpen ||
    isHowToPlayOpen ||
    isWardensOpen ||
    isLoadoutOpen ||
    isMissionsOpen ||
    isChronicleOpen ||
    isArchivesOpen ||
    isJournalOpen ||
    isSettingsOpen ||
    isAdventureMapOpen;
  isAnyModalOpenRef.current = isAnyModalOpen;
  const isPaused = isAnyModalOpen;
  useTouchReset(touchRef, gameState.status, showTouchControls, isAnyModalOpen);

  useEffect(() => {
    const id = 'fractured-fonts';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@700;900&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=JetBrains+Mono:wght@600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
      document.head.appendChild(link);
    }
    const existingIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (existingIcon) {
      existingIcon.type = 'image/svg+xml';
      existingIcon.href = FRACTURED_EMBLEM_DATA_URI;
    } else {
      const iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.type = 'image/svg+xml';
      iconLink.href = FRACTURED_EMBLEM_DATA_URI;
      document.head.appendChild(iconLink);
    }
    const styleId = 'fractured-renaissance-css';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @keyframes rankPop {
          0% { transform: scale(2.0) rotate(-12deg); opacity: 0; }
          70% { transform: scale(0.94) rotate(2deg); opacity: 1; }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes kaelBreath {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-0.9px); }
        }
        @keyframes kaelBlink {
          0%, 92%, 100% { transform: scaleY(1); }
          96% { transform: scaleY(0.12); }
        }
        @keyframes kaelTear {
          0% { transform: translateY(0px); opacity: 0.9; }
          100% { transform: translateY(3px); opacity: 0.25; }
        }
        .rank-stamp { animation: rankPop 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .kael-portrait-breath { animation: kaelBreath 3.2s ease-in-out infinite; }
        .kael-portrait-eyes { transform-origin: 32px 30px; animation: kaelBlink 4.2s infinite; }
        .kael-portrait-tears { animation: kaelTear 1.4s linear infinite; }
        .rpg-stepped {
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px));
        }
        @keyframes soulShiftPop {
          0% { transform: scale(0.94); opacity: 0.72; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes panelReveal {
          0% { opacity: 0; transform: translateY(8px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes overlayFade {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        @keyframes overlayExit {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes modalExit {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(6px); }
        }
        @keyframes rewardCardPop {
          0% { opacity: 0; transform: translateY(6px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        .soul-shift-pop { animation: soulShiftPop 0.19s cubic-bezier(0.22, 1, 0.36, 1); }
        .panel-reveal,
        .aura-panel-reveal,
        .aura-modal-enter {
          animation: panelReveal 190ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .aura-overlay-fade {
          animation: overlayFade 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .aura-overlay-exit {
          animation: overlayExit 160ms cubic-bezier(0.4, 0, 1, 1) both;
        }
        .aura-modal-exit {
          animation: modalExit 160ms cubic-bezier(0.4, 0, 1, 1) both;
        }
        .aura-tab-content {
          animation: panelReveal 170ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .reward-card-pop { animation: rewardCardPop 240ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .aura-btn {
          transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1),
                      filter 120ms ease-out,
                      border-color 120ms ease-out,
                      box-shadow 140ms ease-out,
                      background-color 120ms ease-out;
          will-change: transform;
        }
        @media (hover: hover) and (pointer: fine) {
          .aura-btn:not(:disabled):hover {
            transform: translateY(-1.5px);
            filter: brightness(1.08);
          }
        }
        .aura-btn:not(:disabled):active {
          transform: scale(0.97);
          transition-duration: 85ms;
        }
        .aura-surface {
          box-shadow: inset 0 1px 0 rgba(247, 240, 228, 0.09), 0 16px 36px rgba(9, 13, 24, 0.68);
        }
        .rpg-panel {
          background: linear-gradient(165deg, rgba(39, 35, 63, 0.94) 0%, rgba(17, 24, 39, 0.97) 100%);
          border: 1px solid rgba(180, 192, 210, 0.24);
          border-radius: 0.5rem;
          box-shadow: inset 0 1px 0 rgba(247, 240, 228, 0.1), 0 18px 42px rgba(9, 13, 24, 0.72);
        }
        .anime-speed-lines {
          background-image: repeating-conic-gradient(
            from 0deg at 50% 48%,
            rgba(237, 83, 95, 0.18) 0deg 2deg,
            transparent 2deg 9deg
          );
        }
        @keyframes fracFragmentLeft {
          0% { opacity: 0; transform: translateX(-14px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes fracFragmentRight {
          0% { opacity: 0; transform: translateX(14px); }
          100% { opacity: 1; transform: translateX(0); }
        }
        @keyframes fracCoreReveal {
          0% { opacity: 0.15; transform: scale(0.78); filter: brightness(0.85); }
          65% { opacity: 1; transform: scale(1.07); filter: brightness(1.22); }
          100% { opacity: 1; transform: scale(1); filter: brightness(1); }
        }
        @keyframes fracCorePulse {
          0%, 72%, 100% { opacity: 1; transform: scale(1); filter: brightness(1); }
          84% { opacity: 1; transform: scale(1.045); filter: brightness(1.18); }
        }
        @keyframes fracWordmarkFade {
          0% { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes fracLineExtend {
          0% { opacity: 0; transform: scaleX(0); }
          100% { opacity: 1; transform: scaleX(1); }
        }
        @keyframes fracDiamondGlint {
          0% { opacity: 0; transform: scale(0.5); }
          65% { opacity: 1; transform: scale(1.14); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes fracTaglineFade {
          0% { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .frac-emblem-left {
          animation: fracFragmentLeft 820ms cubic-bezier(0.22, 1, 0.36, 1) 40ms both;
        }
        .frac-emblem-right {
          animation: fracFragmentRight 820ms cubic-bezier(0.22, 1, 0.36, 1) 40ms both;
        }
        .frac-emblem-core {
          transform-origin: 32px 32px;
          animation:
            fracCoreReveal 880ms cubic-bezier(0.22, 1, 0.36, 1) 480ms both,
            fracCorePulse 7.5s ease-in-out 2.2s infinite;
        }
        .frac-wordmark-enter {
          animation: fracWordmarkFade 650ms cubic-bezier(0.22, 1, 0.36, 1) 620ms both;
        }
        .frac-line-left {
          transform-origin: 151px 6px;
          animation: fracLineExtend 560ms cubic-bezier(0.22, 1, 0.36, 1) 920ms both;
        }
        .frac-line-right {
          transform-origin: 169px 6px;
          animation: fracLineExtend 560ms cubic-bezier(0.22, 1, 0.36, 1) 920ms both;
        }
        .frac-line-diamond {
          transform-origin: 160px 6px;
          animation: fracDiamondGlint 520ms cubic-bezier(0.22, 1, 0.36, 1) 880ms both;
        }
        .frac-tagline-enter {
          animation: fracTaglineFade 560ms cubic-bezier(0.22, 1, 0.36, 1) 1240ms both;
        }
        @media (prefers-reduced-motion: reduce) {
          .kael-portrait-breath,
          .kael-portrait-eyes,
          .kael-portrait-tears,
          .rank-stamp,
          .soul-shift-pop,
          .panel-reveal,
          .aura-panel-reveal,
          .aura-modal-enter,
          .aura-modal-exit,
          .aura-overlay-fade,
          .aura-overlay-exit,
          .aura-tab-content,
          .reward-card-pop,
          .frac-emblem-left,
          .frac-emblem-right,
          .frac-emblem-core,
          .frac-wordmark-enter,
          .frac-line-left,
          .frac-line-right,
          .frac-line-diamond,
          .frac-tagline-enter {
            animation: none !important;
          }
          .aura-btn {
            transition: none !important;
          }
        }
        .reduced-motion .kael-portrait-breath,
        .reduced-motion .kael-portrait-eyes,
        .reduced-motion .kael-portrait-tears,
        .reduced-motion .rank-stamp,
        .reduced-motion .soul-shift-pop,
        .reduced-motion .panel-reveal,
        .reduced-motion .aura-panel-reveal,
        .reduced-motion .aura-modal-enter,
        .reduced-motion .aura-modal-exit,
        .reduced-motion .aura-overlay-fade,
        .reduced-motion .aura-overlay-exit,
        .reduced-motion .aura-tab-content,
        .reduced-motion .reward-card-pop,
        .reduced-motion .frac-emblem-left,
        .reduced-motion .frac-emblem-right,
        .reduced-motion .frac-emblem-core,
        .reduced-motion .frac-wordmark-enter,
        .reduced-motion .frac-line-left,
        .reduced-motion .frac-line-right,
        .reduced-motion .frac-line-diamond,
        .reduced-motion .frac-tagline-enter {
          animation: none !important;
        }
        .reduced-motion .aura-btn {
          transition: none !important;
        }
      `;
      document.head.appendChild(style);
    }
    gameAudio.setVolume(sfxVolume);
  }, []);

  useEffect(() => {
    gameAudio.setVolume(sfxVolume);
    gameAudio.setAmbienceVolume(ambienceVolume);
  }, [sfxVolume, ambienceVolume]);

  useEffect(() => {
    if (gameState.level !== prevLevelRef.current) {
      prevLevelRef.current = gameState.level;
      levelStartScoreRef.current = gameStateRef.current.score;
    }
  }, [gameState.level]);

  useEffect(() => {
    if (gameState.status === 'VICTORY' || gameState.status === 'GAME_OVER') {
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsSettingsOpen(false);
      setIsAdventureMapOpen(false);
      setIsVillageMapOpen(false);
      setConfirmLeaveTarget(null);
      setIsMusicDucked(false);
    }
    if (gameState.status === 'VICTORY') {
      if (activeMode === 'HQ' || activeMode === 'TRAINING_ARENA') return;
      // Guard against duplicate victory rewards on re-render
      if (victoryProcessedKeyRef.current === gameKey) return;
      victoryProcessedKeyRef.current = gameKey;
      runWonRef.current = true;
      gameAudio.playVictoryFanfare();
      const s = readLatestHud().combatScore;
      const g: 'S' | 'A' | 'B' | 'C' =
        s >= 2800 ? 'S' : s >= 1600 ? 'A' : s >= 800 ? 'B' : 'C';
      const rankOrder = {S: 4, A: 3, B: 2, C: 1};
      const rankKey: GameMode =
        activeMode === 'DAILY_CHALLENGE' ? 'FRACTURE_EXPEDITION' : activeMode;
      const curProg = progressionRef.current;
      const prevGrade = curProg.missionRanks[rankKey];
      const improvedRank = !prevGrade || rankOrder[g] > rankOrder[prevGrade];
      const improvedScore = s > curProg.bestScore;
      setRunRecords((rec) => ({
        ...rec,
        newBestScore: improvedScore,
        newBestRank: improvedRank,
      }));
      updateProgressionSync((prevProg) => {
        const pg = prevProg.missionRanks[rankKey];
        const bestGrade = !pg || rankOrder[g] > rankOrder[pg] ? g : pg;
        let nextXp = prevProg.accountXp + 70;
        let nextLevel = prevProg.accountLevel;
        while (nextXp >= nextLevel * 120) {
          nextXp -= nextLevel * 120;
          nextLevel += 1;
        }
        return {
          ...prevProg,
          missionsCompleted: prevProg.missionsCompleted + 1,
          bestScore: Math.max(prevProg.bestScore, s),
          accountXp: nextXp,
          accountLevel: nextLevel,
          missionRanks: {...prevProg.missionRanks, [rankKey]: bestGrade},
        };
      });
      handleBountyEvent('MODE_CLEAR');
      flushProgressionSave();
    } else if (gameState.status === 'GAME_OVER') {
      gameAudio.playDefeatMotif();
      flushProgressionSave();
    }
  }, [gameState.status, activeMode, gameKey, flushProgressionSave, updateProgressionSync]);

  useEffect(() => {
    const canHandleBackKey = ['PLAYING', 'PAUSED'].includes(gameState.status);
    (window as CustomWindow).canHandleBackKey = canHandleBackKey;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'PLAYGROUND_CAN_HANDLE_BACK_KEY',
          value: canHandleBackKey,
        },
        '*',
      );
    }
  }, [gameState.status]);

  useEffect(() => {
    if (gameState.status === 'PAUSED') {
      setConfirmLeaveTarget(null);
      setIsGameMenuOpen(true);
      setGameState((prev) => ({...prev, status: 'PLAYING'}));
    }
  }, [gameState.status]);

  const startRun = useCallback(
    (
      level: number,
      score: number,
      modeOverride?: GameMode,
      opts?: {bypassThrottle?: boolean},
    ) => {
      const now = performance.now();
      if (!opts?.bypassThrottle && now - lastLaunchAtRef.current < 260) return;
      lastLaunchAtRef.current = now;
      if (replayCineTimerRef.current !== null) {
        window.clearTimeout(replayCineTimerRef.current);
        replayCineTimerRef.current = null;
      }
      perfMonitor.markLoadingStart();
      const targetMode = modeOverride ?? activeMode;
      if (modeOverride) setActiveMode(modeOverride);
      levelStartScoreRef.current = score;
      prevLevelRef.current = level;
      runWonRef.current = false;
      setRecentUnlocks([]);
      setRecentMemories([]);
      setRunRecords({
        newBestScore: false,
        newBestRank: false,
        newBestDailyTime: false,
      });
      setRunEarned({shards: 0, kills: 0, masteryXp: 0});
      setRunWardenAwards([]);
      setRunAlreadyClaimed([]);
      noticeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      noticeTimersRef.current.clear();
      setCombatNotices([]);
      processedRunTxRef.current.clear();
      activeDailyDateKeyRef.current = getDailyChallengeSeed().dateKey;
      flushProgressionSave();
      if (targetMode !== 'TRAINING_ARENA') {
        setActiveLessonId(null);
      }
      if (targetMode !== 'HQ') {
        setHqEpilogueActive(false);
      }
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
      actionQueueRef.current = createEmptyActionQueue();
      floatingFeedbackStore.clearAll();
      perfMonitor.resetSamples();
      const resetSnap = {...INITIAL_HUD, mode: targetMode};
      hudRef.current = resetSnap;
      hudStore.publish(resetSnap);
      setIsGameMenuOpen(false);
      setIsHowToPlayOpen(false);
      setIsWardensOpen(false);
      setIsLoadoutOpen(false);
      setIsMissionsOpen(false);
      setIsChronicleOpen(false);
      setIsArchivesOpen(false);
      setIsJournalOpen(false);
      setIsSettingsOpen(false);
      setIsVillageMapOpen(false);
      setIsAdventureMapOpen(false);
      setIsMusicDucked(false);
      setGameState((prev) => ({
        ...prev,
        status: 'PLAYING',
        level: Math.max(prev.level, Math.min(TOTAL_STAGES, level)),
        score: getSubmittableWardenScore(progressionRef.current),
      }));
      setGameKey((prev) => prev + 1);
      gameAudio.playConfirmSelect();

      if (sdk && targetMode !== 'TRAINING_ARENA' && targetMode !== 'HQ') {
        sdk.startGame();
      }
    },
    [sdk, activeMode, TOTAL_STAGES, flushProgressionSave],
  );

  // Compute monotonic campaign level frontier across local progression & recoverable host boot level
  const getCampaignFrontierLevel = useCallback(() => {
    const camp =
      progressionRef.current.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
    const localLvl = getCampaignProgressLevel(
      camp.activeChapterId,
      camp.activeCheckpointId,
    );
    const hostLvl = hostBootState.persistenceEnabled
      ? Math.min(TOTAL_STAGES, hostBootState.level)
      : 1;
    return Math.max(localLvl, hostLvl, gameStateRef.current.level);
  }, [hostBootState.level, hostBootState.persistenceEnabled, TOTAL_STAGES]);

  // Launch a specific Story Chapter & Checkpoint (used by Start Story, Continue Story, Chapter Select & Try Again)
  const launchStoryChapter = useCallback(
    (
      chapterId: StoryChapterId,
      checkpointId: StoryCheckpointId,
      forceScore = 0,
    ) => {
      const now = performance.now();
      if (now - lastLaunchAtRef.current < 260) return;
      const chDef = getStoryChapterDef(chapterId);
      const campaign =
        progressionRef.current.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
      if (
        !chDef.implemented ||
        chDef.id !== chapterId ||
        !isStoryChapterUnlocked(
          chDef,
          campaign.completedChapters,
          hostAuthorizedLevel,
        )
      ) {
        gameAudio.playErrorBuzz();
        return;
      }
      const cpDef = getStoryCheckpointDef(chapterId, checkpointId);
      const isReplay =
        campaign.completedChapters.includes(chapterId) ||
        campaign.claimedFirstClearRewards.includes(chapterId);

      setActiveStoryChapterId(chapterId);
      setActiveStoryCheckpointId(cpDef.id);
      setIsStoryReplayRun(isReplay);
      setArenaTheme(chDef.regionId);

      const hostChapterNum =
        hostAuthorizedLevel > 1
          ? getCheckpointFromHostLevel(hostAuthorizedLevel).chapterNumber
          : 1;
      const isBelowHostFrontier = chDef.number < hostChapterNum;

      // Separate replay / earlier-chapter sessions from unfinished main-campaign resume state!
      // Replaying or visiting an earlier chapter MUST preserve an unfinished or host-authorized frontier checkpoint.
      if (!isReplay && !isBelowHostFrontier) {
        updateProgressionSync((prev) => {
          const prevCamp = prev.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
          if (
            prevCamp.activeChapterId === chapterId &&
            prevCamp.activeCheckpointId === cpDef.id
          ) {
            return prev;
          }
          return {
            ...prev,
            storyCampaign: {
              ...prevCamp,
              activeChapterId: chapterId,
              activeCheckpointId: cpDef.id,
            },
          };
        });
      }
      const targetCampaignLevel = isReplay
        ? getCampaignFrontierLevel()
        : getCampaignProgressLevel(chapterId, cpDef.id);
      startRun(targetCampaignLevel, forceScore, 'STORY', {
        bypassThrottle: true,
      });
    },
    [
      getCampaignFrontierLevel,
      hostAuthorizedLevel,
      startRun,
      updateProgressionSync,
    ],
  );

  // Explicit Story launch/resume: restores host-authorized checkpoint cleanly when
  // earlier local completed-chapter records are absent, without fabricating chapters or rewards.
  const continueStory = useCallback(() => {
    const prog = progressionRef.current;
    const campaign = prog.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
    const target = getContinueStoryTarget(campaign, hostAuthorizedLevel);
    launchStoryChapter(
      target.chapterId,
      target.checkpointId,
      persistenceEnabled && !runWonRef.current ? levelStartScoreRef.current : 0,
    );
  }, [hostAuthorizedLevel, launchStoryChapter, persistenceEnabled]);

  const initGame = useCallback(() => {
    if (activeMode === 'STORY') {
      if (gameStateRef.current.status !== 'START' && !runWonRef.current) {
        launchStoryChapter(
          activeStoryChapterId,
          activeStoryCheckpointId,
          persistenceEnabled ? levelStartScoreRef.current : 0,
        );
      } else {
        continueStory();
      }
      return;
    }
    if (persistenceEnabled && !runWonRef.current) {
      startRun(gameStateRef.current.level, levelStartScoreRef.current);
    } else {
      startRun(1, 0);
    }
  }, [
    activeMode,
    activeStoryChapterId,
    activeStoryCheckpointId,
    continueStory,
    launchStoryChapter,
    startRun,
    persistenceEnabled,
  ]);

  const resetGame = useCallback(() => {
    startRun(1, 0);
  }, [startRun]);

  const quitToMenu = useCallback(() => {
    if (replayCineTimerRef.current !== null) {
      window.clearTimeout(replayCineTimerRef.current);
      replayCineTimerRef.current = null;
    }
    setIsGameMenuOpen(false);
    setIsHowToPlayOpen(false);
    setIsWardensOpen(false);
    setIsLoadoutOpen(false);
    setIsMissionsOpen(false);
    setIsChronicleOpen(false);
    setIsArchivesOpen(false);
    setIsJournalOpen(false);
    setIsSettingsOpen(false);
    setIsVillageMapOpen(false);
    setIsAdventureMapOpen(false);
    setConfirmLeaveTarget(null);
    setIsPreparingScene(false);
    setPrepProgress({stage: 'ASSETS', pct: 0});
    noticeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
    noticeTimersRef.current.clear();
    setCombatNotices([]);
    flushProgressionSave();
    setActiveLessonId(null);
    setIsMusicDucked(false);
    setActiveMode('STORY');
    floatingFeedbackStore.clearAll();
    perfMonitor.resetSamples();
    hudRef.current = INITIAL_HUD;
    hudStore.reset();
    setGameState((prev) => ({...prev, status: 'START'}));
    setGameKey((prev) => prev + 1);
  }, [flushProgressionSave]);

  const suppressSdkSubmission =
    activeMode === 'TRAINING_ARENA' || activeMode === 'HQ';
  const sdkLifecycleState: GameState = suppressSdkSubmission
    ? {
        status: 'START',
        score: getSubmittableWardenScore(progression),
        level: gameState.level,
      }
    : {
        ...gameState,
        status:
          gameState.status === 'PLAYING' && isPaused
            ? 'PAUSED'
            : gameState.status,
      };
  usePlaygroundGameLifecycle(sdkLifecycleState, sdk);

  const hasAutoplayed = useRef(false);
  useEffect(() => {
    if (
      !hasAutoplayed.current &&
      new URLSearchParams(window.location.search).has('autoplay')
    ) {
      hasAutoplayed.current = true;
      continueStory();
    }
  }, [continueStory]);

  const awardWardenAchievement = useCallback(
    (
      achievementId: string,
      opts?: {
        customLabel?: string;
        toastTitle?: string;
        alreadyClaimedNote?: string;
      },
    ): boolean => {
      if (activeMode === 'TRAINING_ARENA') {
        return false;
      }
      const txId = `warden:${gameKeyRef.current}:${achievementId}`;
      if (processedRunTxRef.current.has(txId)) return false;

      let result: ReturnType<typeof awardWardenAchievementPure> | null = null;
      const changed = updateProgressionSync((prev) => {
        const res = awardWardenAchievementPure(
          prev,
          achievementId,
          opts?.customLabel,
        );
        result = res;
        return res.awarded ? res.nextProgression : prev;
      });
      const res = result as ReturnType<typeof awardWardenAchievementPure> | null;
      if (!changed || !res?.awarded || !res.record) {
        if (opts?.alreadyClaimedNote) {
          setRunAlreadyClaimed((cur) =>
            cur.includes(opts.alreadyClaimedNote!)
              ? cur
              : [...cur, opts.alreadyClaimedNote!],
          );
        }
        return false;
      }

      processedRunTxRef.current.add(txId);
      const rec = res.record;
      setRunWardenAwards((cur) =>
        cur.some((a) => a.id === rec.id)
          ? cur
          : [
              ...cur,
              {
                id: rec.id,
                label: rec.label,
                category: rec.category,
                points: rec.points,
              },
            ],
      );
      const toastBanner =
        opts?.toastTitle ??
        (rec.category === 'FRAGMENT'
          ? `MEMORY RECOVERED — +${rec.points}`
          : rec.category === 'LANDMARK'
            ? `LANDMARK DISCOVERED — +${rec.points}`
            : rec.category === 'CHAPTER'
              ? `CHAPTER COMPLETE — +${rec.points}`
              : `WARDEN ACHIEVEMENT — +${rec.points}`);
      pushCombatNotice(
        {
          dedupeKey: `ws_${rec.id}`,
          title: toastBanner,
          detail: rec.label,
          accent: THEME.convergenceGold,
          icon: 'shards',
        },
        2400,
      );
      if (res.rankAscendedTo) {
        gameAudio.playLevelUpStinger();
        pushCombatNotice(
          {
            dedupeKey: `rank_${res.rankAscendedTo.id}`,
            title: `RANK ASCENDED — ${res.rankAscendedTo.title}`,
            detail: `${res.nextProgression.wardenScore.toLocaleString()} Warden Score`,
            accent: res.rankAscendedTo.accent,
            icon: 'rank_S',
          },
          3400,
        );
      }
      return true;
    },
    [activeMode, pushCombatNotice, updateProgressionSync],
  );

  const handleDiscoverLandmark = useCallback(
    (region: ArenaThemeId, landmarkId: string, label: string) => {
      if (activeMode === 'TRAINING_ARENA' || activeMode === 'HQ') return;
      awardWardenAchievement(getLandmarkAchievementId(region, landmarkId), {
        customLabel: `Discovered: ${label}`,
        toastTitle: 'LANDMARK DISCOVERED — +25',
      });
    },
    [activeMode, awardWardenAchievement],
  );

  const handleStoryObjectiveCompleted = useCallback(
    (chapterId: StoryChapterId, stepKey: 'STEP1' | 'STEP2' | 'STEP3', label: string) => {
      awardWardenAchievement(getStoryObjectiveAchievementId(chapterId, stepKey), {
        customLabel: label,
        toastTitle: 'STORY OBJECTIVE — +50',
      });
    },
    [awardWardenAchievement],
  );

  const handleMiniBossDefeated = useCallback(
    (miniBossId: 'ASTRAL_SERPENT' | 'ADAPTIVE_REFLECTION') => {
      if (activeMode === 'TRAINING_ARENA') return;
      const achId =
        miniBossId === 'ADAPTIVE_REFLECTION'
          ? 'BOSS_ADAPTIVE_REFLECTION_FIRST_DEFEAT'
          : 'BOSS_ASTRAL_SERPENT_FIRST_DEFEAT';
      awardWardenAchievement(achId, {
        toastTitle: 'MINI-BOSS DEFEATED — +150',
      });
    },
    [activeMode, awardWardenAchievement],
  );

  const handleMissionVictory = useCallback(
    (
      clearedMode: GameMode,
      finalCombatScore: number,
      meta: {arenaTheme: ArenaThemeId; difficulty: DifficultyTier; isStoryReplay: boolean},
    ) => {
      if (clearedMode === 'TRAINING_ARENA' || clearedMode === 'HQ') {
        return;
      }
      const txId = `victoryWarden:${gameKeyRef.current}`;
      if (processedRunTxRef.current.has(txId)) return;
      processedRunTxRef.current.add(txId);

      if (clearedMode === 'TITAN_RAID') {
        awardWardenAchievement(TITAN_RAID_CLEAR_ACHIEVEMENT_ID, {
          toastTitle: 'TITAN RAID CLEARED — +750',
          alreadyClaimedNote: 'Titan Raid First-Clear (+750)',
        });
        const diffAch = getDifficultyClearedAchievementId('TITAN_RAID', meta.difficulty);
        if (diffAch) {
          awardWardenAchievement(diffAch, {
            toastTitle: `TITAN RAID (${meta.difficulty}) — +${meta.difficulty === 'NIGHTMARE' ? 500 : 300}`,
          });
        }
        let pbResult: ReturnType<typeof awardPersonalBestImprovementPure> | null = null;
        const pbChanged = updateProgressionSync((prev) => {
          const res = awardPersonalBestImprovementPure(
            prev,
            'TITAN_RAID',
            finalCombatScore,
          );
          pbResult = res;
          return res.pointsDelta > 0 || res.newBestScore !== prev.wardenScoreLedger?.titanRaidBestScorePb
            ? res.nextProgression
            : prev;
        });
        const r = pbResult as ReturnType<typeof awardPersonalBestImprovementPure> | null;
        if (pbChanged && r && r.pointsDelta > 0) {
          setRunWardenAwards((cur) => [
            ...cur,
            {
              id: `TITAN_PB_${gameKeyRef.current}`,
              label: `Titan Raid Personal Best (${r.newBestScore.toLocaleString()})`,
              category: 'PERSONAL_BEST',
              points: r.pointsDelta,
            },
          ]);
        }
      } else if (
        clearedMode === 'FRACTURE_EXPEDITION' ||
        clearedMode === 'DAILY_CHALLENGE'
      ) {
        awardWardenAchievement(getExpeditionRegionAchievementId(meta.arenaTheme), {
          toastTitle: 'EXPEDITION CLEARED — +150',
          alreadyClaimedNote: `${meta.arenaTheme.replace(/_/g, ' ')} Clear (+150)`,
        });
        const diffAch = getDifficultyClearedAchievementId('EXPEDITION', meta.difficulty);
        if (diffAch) {
          awardWardenAchievement(diffAch, {
            toastTitle: `EXPEDITION (${meta.difficulty}) — +${meta.difficulty === 'NIGHTMARE' ? 350 : 200}`,
          });
        }
        let pbResult: ReturnType<typeof awardPersonalBestImprovementPure> | null = null;
        const pbChanged = updateProgressionSync((prev) => {
          const res = awardPersonalBestImprovementPure(
            prev,
            'EXPEDITION',
            finalCombatScore,
          );
          pbResult = res;
          return res.pointsDelta > 0 || res.newBestScore !== prev.wardenScoreLedger?.expeditionBestScorePb
            ? res.nextProgression
            : prev;
        });
        const r = pbResult as ReturnType<typeof awardPersonalBestImprovementPure> | null;
        if (pbChanged && r && r.pointsDelta > 0) {
          setRunWardenAwards((cur) => [
            ...cur,
            {
              id: `EXP_PB_${gameKeyRef.current}`,
              label: `Expedition Personal Best (${r.newBestScore.toLocaleString()})`,
              category: 'PERSONAL_BEST',
              points: r.pointsDelta,
            },
          ]);
        }
      }
    },
    [awardWardenAchievement, updateProgressionSync],
  );

  const handleUnlockFragment = useCallback(
    (frag: MemoryFragmentId) => {
      const changed = updateProgressionSync((prev) =>
        prev.unlockedFragments.includes(frag)
          ? prev
          : {...prev, unlockedFragments: [...prev.unlockedFragments, frag]},
      );
      if (changed) {
        const fragName =
          MEMORY_FRAGMENTS_DATA.find((f) => f.id === frag)?.name ?? frag;
        setRecentUnlocks((u) =>
          u.includes(`Fragment: ${fragName}`) ? u : [...u, `Fragment: ${fragName}`],
        );
      }
      if (!STARTER_MEMORY_FRAGMENTS.has(frag)) {
        awardWardenAchievement(getFragmentAchievementId(frag), {
          toastTitle: 'MEMORY RECOVERED — +25',
        });
      }
    },
    [awardWardenAchievement, updateProgressionSync],
  );

  const handleUnlockJournal = useCallback(
    (entry: JournalEntryId) => {
      const changed = updateProgressionSync((prev) => {
        const cur = prev.unlockedJournalEntries ?? ['THE_FIRST_RAIN'];
        return cur.includes(entry)
          ? prev
          : {...prev, unlockedJournalEntries: [...cur, entry]};
      });
      if (!changed) return;
      const title =
        GRATITUDE_JOURNAL_ENTRIES.find((j) => j.id === entry)?.title ?? entry;
      setRecentMemories((m) => (m.includes(title) ? m : [...m, title]));
      showToast(`GRATITUDE JOURNAL: ${title}`, 3200);
    },
    [showToast, updateProgressionSync],
  );

  const handleMarkLessonComplete = useCallback(
    (lessonId: number) => {
      updateProgressionSync((prev) => {
        const cur = prev.completedLessons ?? [];
        if (cur.includes(lessonId)) return prev;
        return {...prev, completedLessons: [...cur, lessonId]};
      });
    },
    [updateProgressionSync],
  );

  const handleGrantShards = useCallback(
    (shards: number) => {
      const safeShards = Math.max(0, Math.round(shards));
      if (!Number.isFinite(safeShards) || safeShards <= 0) return;
      const committed = updateProgressionSync((prev) => ({
        ...prev,
        echoShards: prev.echoShards + safeShards,
      }));
      if (committed) {
        setRunEarned((cur) => ({
          ...cur,
          shards: cur.shards + safeShards,
        }));
      }
    },
    [updateProgressionSync],
  );

  const handleBountyEvent = useCallback(
    (event: BountyEventType) => {
      let txResult: ReturnType<typeof applyBountyEventPure> | null = null;
      const changed = updateProgressionSync((prev) => {
        const res = applyBountyEventPure(prev, event);
        txResult = res;
        return res.changed ? res.nextProgression : prev;
      });
      if (!changed || !txResult) return;
      const res: ReturnType<typeof applyBountyEventPure> = txResult;
      if (res.bonusShards > 0) {
        setRunEarned((r) => ({...r, shards: r.shards + res.bonusShards}));
      }
      if (res.completedBounties.length > 0) {
        gameAudio.playPowerupChime();
        for (const def of res.completedBounties) {
          showToast(
            `BOUNTY COMPLETE: ${def.title} (+${def.rewardShards} Echo Shards)`,
            3200,
          );
        }
      }
    },
    [showToast, updateProgressionSync],
  );

  const handleGrantWeaponMastery = useCallback(
    (wId: WeaponId, xp: number) => {
      if (activeMode === 'TRAINING_ARENA') {
        return;
      }
      let txRes: ReturnType<typeof applyWeaponMasteryPure> | null = null;
      const changed = updateProgressionSync((prev) => {
        const res = applyWeaponMasteryPure(prev, wId, xp);
        txRes = res;
        return res.safeXp > 0 ? res.nextProgression : prev;
      });
      if (!changed || !txRes) return;
      const res: ReturnType<typeof applyWeaponMasteryPure> = txRes;
      setRunEarned((cur) => ({...cur, masteryXp: cur.masteryXp + res.safeXp}));
      if (res.gainedRanks.length > 0) {
        setRecentUnlocks((u) => [
          ...u,
          ...res.gainedRanks.filter((lbl) => !u.includes(lbl)),
        ]);
      }
      const newRank = res.nextProgression.weapons[wId]?.masteryRank ?? 1;
      if (newRank >= 3) {
        awardWardenAchievement(getWeaponMasteryAchievementId(wId, 3), {
          toastTitle: 'WARDEN ACHIEVEMENT — +150',
        });
      }
      if (newRank >= 5) {
        awardWardenAchievement(getWeaponMasteryAchievementId(wId, 5), {
          toastTitle: 'WARDEN ACHIEVEMENT — +150',
        });
      }
    },
    [activeMode, awardWardenAchievement, updateProgressionSync],
  );

  const handleDailyCompleted = useCallback(
    (elapsedSec: number, runScore: number, dateKeyOverride?: string) => {
      const txId = `daily:${gameKeyRef.current}`;
      if (processedRunTxRef.current.has(txId)) return;
      processedRunTxRef.current.add(txId);

      const todayKey = dateKeyOverride ?? activeDailyDateKeyRef.current;
      activeDailyDateKeyRef.current = todayKey;
      let isNewBestTime = false;
      updateProgressionSync((cur) => {
        const sameDayCur = cur.dailyLastDate === todayKey;
        const prevBestCur = sameDayCur ? cur.dailyBestTimeSec : null;
        isNewBestTime = prevBestCur === null || elapsedSec < prevBestCur;
        const bestTime =
          prevBestCur === null ? elapsedSec : Math.min(prevBestCur, elapsedSec);
        const bestScore = sameDayCur
          ? Math.max(cur.dailyBestScore ?? 0, runScore)
          : runScore;
        return {
          ...cur,
          dailyLastDate: todayKey,
          dailyBestTimeSec: bestTime,
          dailyBestScore: bestScore,
        };
      });
      if (isNewBestTime) {
        setRunRecords((rec) => ({...rec, newBestDailyTime: true}));
      }
      awardWardenAchievement(getDailyExpeditionAchievementId(todayKey), {
        toastTitle: 'DAILY EXPEDITION — +250',
        alreadyClaimedNote: `Daily ${todayKey} (+250)`,
      });
    },
    [awardWardenAchievement, updateProgressionSync],
  );

  const handleBossDefeated = useCallback(
    (bossKind: 'SHATTERED_SERAPH' | 'ARCHITECT' = 'SHATTERED_SERAPH') => {
      const txId = `bossDefeat:${gameKeyRef.current}:${bossKind}`;
      if (processedRunTxRef.current.has(txId)) return;
      processedRunTxRef.current.add(txId);

      const wasAlreadyDefeated = progressionRef.current.mourningKingDefeated;
      updateProgressionSync((cur) => ({
        ...cur,
        mourningKingDefeated: true,
        unlockedFragments: Array.from(
          new Set([
            ...cur.unlockedFragments,
            'SHATTERED_HOPE' as MemoryFragmentId,
            'SILENT_RESOLVE' as MemoryFragmentId,
          ]),
        ),
      }));
      if (!wasAlreadyDefeated) {
        setRecentUnlocks((u) => {
          const additions = [
            'Outfit: Abyssal Eclipse',
            'Fragment: Shattered Hope',
          ].filter((lbl) => !u.includes(lbl));
          return [...u, ...additions];
        });
      }
      awardWardenAchievement(
        bossKind === 'ARCHITECT'
          ? 'BOSS_THE_ARCHITECT_FIRST_DEFEAT'
          : 'BOSS_SHATTERED_SERAPH_FIRST_DEFEAT',
        {
          toastTitle: 'BOSS DEFEATED — +300',
          alreadyClaimedNote:
            bossKind === 'ARCHITECT'
              ? 'The Architect First-Defeat (+300)'
              : 'Shattered Seraph First-Defeat (+300)',
        },
      );
      awardWardenAchievement(getFragmentAchievementId('SHATTERED_HOPE'), {
        toastTitle: 'MEMORY RECOVERED — +25',
      });
      awardWardenAchievement(getFragmentAchievementId('SILENT_RESOLVE'), {
        toastTitle: 'MEMORY RECOVERED — +25',
      });
    },
    [awardWardenAchievement, updateProgressionSync],
  );

  const handleStoryCheckpoint = useCallback(
    (
      chapterId: StoryChapterId,
      checkpointId: StoryCheckpointId,
      label: string,
    ) => {
      setActiveStoryChapterId(chapterId);
      setActiveStoryCheckpointId(checkpointId);
      const cur = progressionRef.current;
      const prevCamp = cur.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
      const hostChapterNum =
        hostAuthorizedLevel > 1
          ? getCheckpointFromHostLevel(hostAuthorizedLevel).chapterNumber
          : 1;
      // Preserve unfinished or host-authorized main-campaign resume state when playing an earlier chapter
      if (
        prevCamp.completedChapters.includes(chapterId) ||
        getStoryChapterDef(chapterId).number < hostChapterNum
      ) {
        showToast(`REPLAY CHECKPOINT · ${label}`, 2000);
        return;
      }
      if (
        prevCamp.activeChapterId !== chapterId ||
        prevCamp.activeCheckpointId !== checkpointId
      ) {
        updateProgressionSync((prev) => {
          const pc = prev.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
          return {
            ...prev,
            storyCampaign: {
              ...pc,
              activeChapterId: chapterId,
              activeCheckpointId: checkpointId,
            },
          };
        });
      }
      showToast(`CHECKPOINT SAVED · ${label}`, 2400);
    },
    [hostAuthorizedLevel, showToast, updateProgressionSync],
  );

  const handleStoryCleared = useCallback(
    (chapterId: StoryChapterId) => {
      const txId = `storyClear:${gameKeyRef.current}:${chapterId}`;
      if (processedRunTxRef.current.has(txId)) return;
      processedRunTxRef.current.add(txId);

      const prev = progressionRef.current;
      const prevCamp = prev.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
      const wasAlreadyCompleted =
        prevCamp.completedChapters.includes(chapterId);
      const firstClearNow =
        !prevCamp.claimedFirstClearRewards.includes(chapterId);
      const script = getStoryChapterScript(chapterId);

      if (firstClearNow) {
        const additions: string[] = [];
        if (chapterId === 'CH1_WORLD_BROKE') {
          additions.push(
            'Outfit: Warden Vanguard',
            'Fragment: Shattered Hope',
            'Fragment: Silent Resolve',
          );
        } else {
          if (script?.firstClearFragment) {
            const fragName =
              MEMORY_FRAGMENTS_DATA.find(
                (f) => f.id === script.firstClearFragment,
              )?.name ?? script.firstClearFragment;
            additions.push(`Fragment: ${fragName}`);
          }
          if (script?.firstClearOutfit === 'CRIMSON_SOVEREIGN') {
            additions.push('Outfit: Crimson Sovereign');
          }
        }
        if (additions.length > 0) {
          setRecentUnlocks((u) => [
            ...u,
            ...additions.filter((lbl) => !u.includes(lbl)),
          ]);
        }
      }

      const nextCompleted = wasAlreadyCompleted
        ? prevCamp.completedChapters
        : [...prevCamp.completedChapters, chapterId];
      const nextClaimed = !firstClearNow
        ? prevCamp.claimedFirstClearRewards
        : [...prevCamp.claimedFirstClearRewards, chapterId];

      // Only advance campaign resume pointer when clearing a non-replay chapter;
      // replaying Chapter 1 must NEVER overwrite an unfinished Chapter 5 checkpoint!
      let nextActiveChapter = prevCamp.activeChapterId;
      let nextActiveCheckpoint = prevCamp.activeCheckpointId;
      if (!wasAlreadyCompleted) {
        const chDef = getStoryChapterDef(chapterId);
        const nextChDef = chDef.nextChapterId
          ? getStoryChapterDef(chDef.nextChapterId)
          : null;
        if (nextChDef && nextChDef.implemented) {
          const curActiveNum =
            STORY_CAMPAIGN_CHAPTERS.find(
              (c) => c.id === prevCamp.activeChapterId,
            )?.number ?? 1;
          if (nextChDef.number >= curActiveNum) {
            nextActiveChapter = nextChDef.id;
            nextActiveCheckpoint = null;
          }
        } else {
          nextActiveChapter = chapterId;
          nextActiveCheckpoint = null;
        }
      }

      const extraFrags: MemoryFragmentId[] = [];
      if (firstClearNow && chapterId === 'CH1_WORLD_BROKE') {
        extraFrags.push('SILENT_RESOLVE', 'SHATTERED_HOPE');
      } else if (firstClearNow && script?.firstClearFragment) {
        extraFrags.push(script.firstClearFragment);
      }
      const unlockedFrags =
        extraFrags.length > 0
          ? Array.from(new Set([...prev.unlockedFragments, ...extraFrags]))
          : prev.unlockedFragments;

      const extraOutfits =
        firstClearNow && chapterId === 'CH1_WORLD_BROKE'
          ? (['WARDEN_GOLD'] as const)
          : firstClearNow && script?.firstClearOutfit
            ? ([script.firstClearOutfit] as const)
            : ([] as const);
      const unlockedOutfits =
        extraOutfits.length > 0
          ? (Array.from(
              new Set([
                ...(prev.unlockedOutfits ?? ['CLASSIC']),
                ...extraOutfits,
              ]),
            ) as PlayerProgression['unlockedOutfits'])
          : prev.unlockedOutfits;

      const unlockedJournalEntries =
        firstClearNow && script?.firstClearJournal
          ? Array.from(
              new Set([
                ...(prev.unlockedJournalEntries ?? ['THE_FIRST_RAIN']),
                script.firstClearJournal,
              ]),
            )
          : prev.unlockedJournalEntries;

      updateProgressionSync((prevState) => ({
        ...prevState,
        storyCleared: prevState.storyCleared || chapterId === 'CH1_WORLD_BROKE',
        mourningKingDefeated:
          prevState.mourningKingDefeated ||
          chapterId === 'CH1_WORLD_BROKE' ||
          chapterId === 'CH6_CONVERGENCE',
        unlockedFragments: unlockedFrags,
        unlockedOutfits,
        unlockedJournalEntries,
        storyCampaign: {
          ...prevCamp,
          activeChapterId: nextActiveChapter,
          activeCheckpointId: nextActiveCheckpoint,
          completedChapters: nextCompleted,
          claimedFirstClearRewards: nextClaimed,
        },
      }));
      const chClearId = getStoryChapterClearAchievementId(chapterId);
      const chDef = getStoryChapterDef(chapterId);
      awardWardenAchievement(chClearId, {
        toastTitle: 'CHAPTER COMPLETE — +500',
        alreadyClaimedNote: `Chapter ${chDef.number} First-Clear (+500)`,
      });
      if (firstClearNow && extraFrags.length > 0) {
        for (const fId of extraFrags) {
          if (!STARTER_MEMORY_FRAGMENTS.has(fId)) {
            awardWardenAchievement(getFragmentAchievementId(fId), {
              toastTitle: 'MEMORY RECOVERED — +25',
            });
          }
        }
      }
      const allSixCleared = STORY_CAMPAIGN_CHAPTERS.every((c) =>
        nextCompleted.includes(c.id),
      );
      if (allSixCleared) {
        awardWardenAchievement(CAMPAIGN_COMPLETE_ACHIEVEMENT_ID, {
          toastTitle: 'CAMPAIGN COMPLETE — +2,000',
        });
      }
      flushProgressionSave();
    },
    [awardWardenAchievement, flushProgressionSave, updateProgressionSync],
  );

  const handleMonsterKilled = useCallback(
    (kind: EnemyKind) => {
      setRunEarned((cur) => ({...cur, kills: cur.kills + 1}));
      const imprintDef = ECHO_IMPRINTS_DATA.find((im) => im.enemyKind === kind);
      let unlockedImprintNow = false;
      updateProgressionSync((prev) => {
        const nextKillsCount = (prev.monsterKills?.[kind] ?? 0) + 1;
        const nextKills = {...(prev.monsterKills ?? {}), [kind]: nextKillsCount};
        let nextUnlocked = prev.unlockedImprints ?? [];
        if (
          imprintDef &&
          nextKillsCount >= imprintDef.unlockTarget &&
          !nextUnlocked.includes(imprintDef.id)
        ) {
          nextUnlocked = [...nextUnlocked, imprintDef.id];
          unlockedImprintNow = true;
        }
        return {
          ...prev,
          monsterKills: nextKills,
          unlockedImprints: nextUnlocked,
        };
      });
      if (unlockedImprintNow && imprintDef) {
        setRecentUnlocks((u) =>
          u.includes(`Imprint: ${imprintDef.name}`)
            ? u
            : [...u, `Imprint: ${imprintDef.name}`],
        );
        showToast(`ECHO IMPRINT UNLOCKED: ${imprintDef.name}!`, 3200);
        gameAudio.playLevelUpStinger();
      }
    },
    [showToast, updateProgressionSync],
  );

  const handleEquipImprint = (slot: 0 | 1, imp: EchoImprintId) => {
    if (!(progressionRef.current.unlockedImprints ?? []).includes(imp)) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playConfirmSelect();
    updateProgressionSync((prev) => {
      const next: [EchoImprintId | null, EchoImprintId | null] = [
        ...(prev.equippedImprints ?? [null, null]),
      ] as [EchoImprintId | null, EchoImprintId | null];
      const other = slot === 0 ? 1 : 0;
      if (next[other] === imp) next[other] = next[slot];
      next[slot] = imp;
      return {...prev, equippedImprints: next};
    });
  };

  const handleUnlockHqUpgrade = (id: HqUpgradeId) => {
    const proj = HQ_RECONSTRUCTION_PROJECTS.find((p) => p.id === id);
    if (!proj) return;
    const committed = updateProgressionSync((prev) => {
      if (
        prev.hqUpgrades?.includes(id) ||
        prev.unlockedFragments.length < proj.minFragments ||
        prev.echoShards < proj.shardCost
      ) {
        return prev;
      }
      return {
        ...prev,
        echoShards: prev.echoShards - proj.shardCost,
        hqUpgrades: Array.from(new Set([...(prev.hqUpgrades ?? []), id])),
        unlockedJournalEntries:
          id === 'LANTERNS' &&
          !(prev.unlockedJournalEntries ?? []).includes('RESTORED_LANTERN')
            ? [
                ...(prev.unlockedJournalEntries ?? ['THE_FIRST_RAIN']),
                'RESTORED_LANTERN',
              ]
            : prev.unlockedJournalEntries,
      };
    });
    if (!committed) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playLevelUpStinger();
    flushProgressionSave();
  };

  const openDeploymentBoard = useCallback((tab: PrimaryExperienceMode) => {
    setMissionsInitialMode(tab);
    setIsMissionsOpen(true);
  }, []);

  const handleOpenHqStation = useCallback(
    (station: string) => {
      if (station === 'WORKSHOP') {
        setWorkshopTab('WEAPONS');
        setIsLoadoutOpen(true);
      } else if (station === 'RESTORE') {
        setWorkshopTab('HAVEN');
        setIsLoadoutOpen(true);
      } else if (station === 'MISSIONS' || station === 'PORTAL') {
        openDeploymentBoard('FRACTURE_EXPEDITION');
      } else if (station === 'ARCHIVE') setIsArchivesOpen(true);
      else if (station === 'TRAINING') startRun(1, 0, 'TRAINING_ARENA');
    },
    [startRun, openDeploymentBoard],
  );

  const handleToggleWeapon = useCallback(() => {
    updateProgressionSync((prev) => {
      const unlockedList = WEAPON_ORDER.filter((w) => prev.weapons[w]?.unlocked);
      if (unlockedList.length <= 1) return prev;
      const idx = unlockedList.indexOf(prev.equippedWeapon);
      const next = unlockedList[(idx + 1) % unlockedList.length];
      return {...prev, equippedWeapon: next};
    });
  }, [updateProgressionSync]);

  const handleCraftOrUpgradeWeapon = (w: WeaponId) => {
    const def = WEAPONS[w];
    const wasUnlocked = progressionRef.current.weapons[w]?.unlocked ?? false;
    const committed = updateProgressionSync((prev) => {
      const prevProg = prev.weapons[w];
      const prevUnlocked = prevProg?.unlocked ?? false;
      const prevLvl = prevProg?.level ?? 1;
      if (prevUnlocked && prevLvl >= 10) return prev;
      if (
        !prevUnlocked &&
        ((def.requiresBoss && !prev.mourningKingDefeated) ||
          (def.requiresStory && !prev.storyCleared) ||
          (def.requiredWardenLevel &&
            prev.accountLevel < def.requiredWardenLevel))
      ) {
        return prev;
      }
      const exactCost = prevUnlocked
        ? getWeaponUpgradeCost(prevLvl)
        : def.craftShards;
      if (prev.echoShards < exactCost) return prev;
      return {
        ...prev,
        echoShards: prev.echoShards - exactCost,
        equippedWeapon: prevUnlocked ? prev.equippedWeapon : w,
        weapons: {
          ...prev.weapons,
          [w]: {
            ...(prevProg ?? {
              unlocked: true,
              level: 1,
              masteryXp: 0,
              masteryRank: 1,
            }),
            unlocked: true,
            level: prevUnlocked ? prevLvl + 1 : 1,
          },
        },
      };
    });
    if (!committed) {
      gameAudio.playErrorBuzz();
      return;
    }
    if (!wasUnlocked && UNLOCKABLE_WEAPON_IDS.has(w)) {
      awardWardenAchievement(getWeaponUnlockAchievementId(w), {
        toastTitle: 'WEAPON UNLOCKED — +100',
      });
    }
    gameAudio.playPowerupChime();
    flushProgressionSave();
  };

  const handleEquipFragment = (slot: 0 | 1, frag: MemoryFragmentId) => {
    if (!progressionRef.current.unlockedFragments.includes(frag)) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playConfirmSelect();
    updateProgressionSync((prev) => {
      const next: [MemoryFragmentId | null, MemoryFragmentId | null] = [
        ...prev.equippedFragments,
      ] as [MemoryFragmentId | null, MemoryFragmentId | null];
      const otherSlot = slot === 0 ? 1 : 0;
      if (next[otherSlot] === frag) {
        next[otherSlot] = next[slot];
      }
      next[slot] = frag;
      return {...prev, equippedFragments: next};
    });
  };

  const handleUnlockTechnique = (techId: TechniqueId) => {
    const def = TECHNIQUES.find((t) => t.id === techId);
    if (!def) return;
    const committed = updateProgressionSync((prev) => {
      if (prev.unlockedTechniques.includes(techId)) return prev;
      if (def.requiresBoss && !prev.mourningKingDefeated) return prev;
      if (
        def.requiredWardenLevel &&
        prev.accountLevel < def.requiredWardenLevel
      ) {
        return prev;
      }
      if (prev.echoShards < def.shardCost) return prev;
      return {
        ...prev,
        echoShards: prev.echoShards - def.shardCost,
        unlockedTechniques: [...prev.unlockedTechniques, techId],
      };
    });
    if (!committed) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playPowerupChime();
    flushProgressionSave();
  };

  const handleSelectOrCraftOutfit = (
    outfit: PlayerProgression['outfitAccent'],
    shardCost?: number,
  ) => {
    const cur = progressionRef.current;
    const owned = Boolean(cur.unlockedOutfits?.includes(outfit));
    if (!owned && shardCost && shardCost > 0) {
      const committed = updateProgressionSync((prev) => {
        if (prev.unlockedOutfits?.includes(outfit)) {
          return {...prev, outfitAccent: outfit};
        }
        if (prev.echoShards < shardCost) return prev;
        return {
          ...prev,
          echoShards: prev.echoShards - shardCost,
          outfitAccent: outfit,
          unlockedOutfits: Array.from(
            new Set([...(prev.unlockedOutfits ?? ['CLASSIC']), outfit]),
          ),
        };
      });
      if (!committed) {
        gameAudio.playErrorBuzz();
        return;
      }
      gameAudio.playPowerupChime();
      flushProgressionSave();
      return;
    }
    if (!owned) {
      gameAudio.playErrorBuzz();
      return;
    }
    gameAudio.playConfirmSelect();
    updateProgressionSync((prev) => ({
      ...prev,
      outfitAccent: outfit,
      unlockedOutfits: Array.from(
        new Set([...(prev.unlockedOutfits ?? ['CLASSIC']), outfit]),
      ),
    }));
  };

  const handleTogglePause = useCallback(() => {
    if (isHowToPlayOpen) {
      setIsHowToPlayOpen(false);
      return;
    }
    if (isAdventureMapOpen) {
      setIsAdventureMapOpen(false);
      return;
    }
    if (isChronicleOpen) {
      setIsChronicleOpen(false);
      return;
    }
    if (confirmLeaveTarget) {
      setConfirmLeaveTarget(null);
      return;
    }
    if (isSettingsOpen) {
      setIsSettingsOpen(false);
      return;
    }
    if (isLoadoutOpen) {
      setIsLoadoutOpen(false);
      return;
    }
    if (isMissionsOpen) {
      setIsMissionsOpen(false);
      return;
    }
    if (isWardensOpen) {
      setIsWardensOpen(false);
      return;
    }
    if (isJournalOpen) {
      setIsJournalOpen(false);
      return;
    }
    if (isArchivesOpen) {
      setIsArchivesOpen(false);
      return;
    }
    if (isVillageMapOpen) {
      setIsVillageMapOpen(false);
      return;
    }
    if (gameStateRef.current.status === 'PLAYING') {
      setIsGameMenuOpen((open) => !open);
    }
  }, [
    isHowToPlayOpen,
    isAdventureMapOpen,
    isChronicleOpen,
    confirmLeaveTarget,
    isSettingsOpen,
    isLoadoutOpen,
    isMissionsOpen,
    isWardensOpen,
    isJournalOpen,
    isArchivesOpen,
    isVillageMapOpen,
  ]);

  const quoteFadeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
      }
      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
      }
      if (replayCineTimerRef.current !== null) {
        window.clearTimeout(replayCineTimerRef.current);
      }
      noticeTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      noticeTimersRef.current.clear();
    };
  }, []);

  // Randomize initial main-menu philosophical tagline & replay logo entrance whenever entering START
  useEffect(() => {
    const prev = prevMenuStatusRef.current;
    prevMenuStatusRef.current = gameState.status;
    if (gameState.status === 'START' && prev !== 'START') {
      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
        taglineFadeTimerRef.current = null;
      }
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      const nextDeck = buildShuffledTaglineDeck(menuTaglineIdxRef.current);
      taglineDeckRef.current = nextDeck;
      taglinePosRef.current = 0;
      setMenuTaglineIdx(nextDeck[0]);
      setMenuTaglineVisible(true);
      setMenuQuoteFading(false);
      setMenuBrandRunKey((k) => k + 1);
    } else if (gameState.status !== 'START') {
      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
        taglineFadeTimerRef.current = null;
      }
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      setMenuTaglineVisible(true);
      setMenuQuoteFading(false);
    }
  }, [gameState.status]);

  // Rotate all 5 philosophical taglines every 10s with smooth 400ms fade-out / fade-in & zero consecutive repeats
  useEffect(() => {
    if (gameState.status !== 'START' || isAnyModalOpen || autoStartPending) {
      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
        taglineFadeTimerRef.current = null;
      }
      setMenuTaglineVisible(true);
      return;
    }
    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      let nextPos = taglinePosRef.current + 1;
      if (nextPos >= taglineDeckRef.current.length) {
        const lastShown =
          taglineDeckRef.current[taglineDeckRef.current.length - 1];
        taglineDeckRef.current = buildShuffledTaglineDeck(lastShown);
        nextPos = 0;
      }
      taglinePosRef.current = nextPos;
      const nextIdx = taglineDeckRef.current[nextPos];

      const osReduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion || osReduced) {
        setMenuTaglineIdx(nextIdx);
        setMenuTaglineVisible(true);
        return;
      }

      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
      }
      setMenuTaglineVisible(false);
      taglineFadeTimerRef.current = window.setTimeout(() => {
        taglineFadeTimerRef.current = null;
        setMenuTaglineIdx(nextIdx);
        setMenuTaglineVisible(true);
      }, 400);
    }, 10000);

    return () => {
      window.clearInterval(intervalId);
      if (taglineFadeTimerRef.current !== null) {
        window.clearTimeout(taglineFadeTimerRef.current);
        taglineFadeTimerRef.current = null;
      }
      setMenuTaglineVisible(true);
    };
  }, [gameState.status, isAnyModalOpen, autoStartPending, reducedMotion]);

  // Clear held keyboard/pointer inputs whenever any modal opens
  useEffect(() => {
    if (isPaused) {
      Object.assign(sharedInputRef.current, createInitialInputSnapshot());
    }
  }, [isPaused]);

  // Reset quote index cleanly when switching Main Menu manifestations
  const handleSelectMenuSoul = useCallback(
    (nextSoul: 'RAGE' | 'SORROW' | 'CONVERGENCE') => {
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      gameAudio.playConfirmSelect();
      setMenuSoulPreview(nextSoul);
      setMenuQuoteIdx(0);
      setMenuQuoteFading(false);
    },
    [],
  );

  // Advance quotation cleanly without overlapping fade timers
  const advanceMenuQuote = useCallback(
    (fadeMs = 170) => {
      const len = getLobbyQuotes(menuSoulPreview).length;
      if (len <= 1) return;
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      if (reducedMotion) {
        setMenuQuoteIdx((i) => (i + 1) % len);
        setMenuQuoteFading(false);
        return;
      }
      setMenuQuoteFading(true);
      quoteFadeTimerRef.current = window.setTimeout(() => {
        quoteFadeTimerRef.current = null;
        setMenuQuoteIdx((i) => (i + 1) % len);
        setMenuQuoteFading(false);
      }, fadeMs);
    },
    [menuSoulPreview, reducedMotion],
  );

  // Smoothly rotate Main Menu personality quotations every 14s while idle & unobstructed
  useEffect(() => {
    if (gameState.status !== 'START' || isAnyModalOpen || autoStartPending) {
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      setMenuQuoteFading(false);
      return;
    }
    const intervalId = window.setInterval(() => {
      if (!document.hidden) advanceMenuQuote(190);
    }, 14000);
    return () => {
      window.clearInterval(intervalId);
      if (quoteFadeTimerRef.current !== null) {
        window.clearTimeout(quoteFadeTimerRef.current);
        quoteFadeTimerRef.current = null;
      }
      setMenuQuoteFading(false);
    };
  }, [gameState.status, isAnyModalOpen, autoStartPending, advanceMenuQuote, reducedMotion]);

  const handleHeaderSwitchSoul = useCallback(() => {
    actionQueueRef.current.switchSoul += 1;
  }, []);
  const handleHeaderOpenGuide = useCallback(() => {
    gameAudio.playCrispClick();
    setIsHowToPlayOpen(true);
  }, []);
  const handleHeaderOpenPause = useCallback(() => {
    gameAudio.playCrispClick();
    setIsGameMenuOpen(true);
  }, []);
  const handleOpenAdventureMap = useCallback(() => {
    gameAudio.playCrispClick();
    setIsAdventureMapOpen(true);
  }, []);
  const handleOpenMissions = useCallback(() => {
    gameAudio.playCrispClick();
    setIsMissionsOpen(true);
  }, []);
  const handleOpenGear = useCallback((tab: WorkshopTabId) => {
    gameAudio.playCrispClick();
    setWorkshopTab(tab);
    setIsLoadoutOpen(true);
  }, []);
  const handleOpenDojo = useCallback(() => {
    startRun(1, 0, 'TRAINING_ARENA');
  }, [startRun]);
  const handleOpenWardens = useCallback(() => {
    gameAudio.playCrispClick();
    setWardensModalTab('GALLERY');
    setIsWardensOpen(true);
  }, []);
  const handleOpenWardenProfile = useCallback(() => {
    gameAudio.playCrispClick();
    setWardensModalTab('LEGACY');
    setIsWardensOpen(true);
  }, []);
  const handleOpenPlatformLeaderboard = useCallback(() => {
    // Requirement 1.4 & 1.9: NEVER submit scoreUpdated just from opening the leaderboard,
    // and NEVER claim synchronization succeeded when SDK is unavailable or simulated!
    if (sdkStatus === 'unavailable' || !sdk) {
      setLeaderboardStatusNote(
        'Google Playground SDK unavailable — leaderboard cannot be synced right now. Your local Warden Score remains preserved.',
      );
      gameAudio.playErrorBuzz();
      return;
    }
    if (sdkStatus === 'pending') {
      setLeaderboardStatusNote(
        'Playground SDK is still initializing — please try again in a moment.',
      );
      return;
    }
    if (isFakeSdk) {
      setLeaderboardStatusNote(
        'Preview mode active — official Google Playground Global/Group Leaderboards are available when playing on Google Playground.',
      );
      return;
    }
    if (typeof sdk.showLeaderboard !== 'function') {
      setLeaderboardStatusNote(
        'Platform leaderboard API is not exposed in this environment; local Warden Score remains preserved.',
      );
      return;
    }
    try {
      sdk.showLeaderboard();
      setLeaderboardStatusNote(
        `Leaderboard opened — cumulative eligible Warden Score: ${getSubmittableWardenScore(progressionRef.current).toLocaleString()}.`,
      );
    } catch {
      setLeaderboardStatusNote(
        'Failed to open Google Playground leaderboard; local Warden Score remains intact.',
      );
    }
  }, [sdk, sdkStatus, isFakeSdk]);
  const handleOpenJournal = useCallback(() => {
    gameAudio.playCrispClick();
    setIsJournalOpen(true);
  }, []);
  const handleOpenArchives = useCallback(() => {
    gameAudio.playCrispClick();
    setIsArchivesOpen(true);
  }, []);
  const handleReturnHq = useCallback(() => {
    startRun(1, 0, 'HQ');
  }, [startRun]);

  // Authoritative DOM-level UI & Pause Input Handler (works at 0 FPS while rendering is suspended!)
  // Handles Escape (close top modal / pause / resume), Enter (skip active cinematic), and G/M navigation.
  useEffect(() => {
    const onNavShortcut = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.isContentEditable ||
        targetEl?.closest?.('input, textarea, select')
      ) {
        return;
      }

      if (e.key === 'Escape' && !e.repeat) {
        e.preventDefault();
        if (isSettingsOpen || isHowToPlayOpen || isAdventureMapOpen || isChronicleOpen || isLoadoutOpen || isMissionsOpen || isWardensOpen || isJournalOpen || isArchivesOpen || isVillageMapOpen || isGameMenuOpen || confirmLeaveTarget) {
          gameAudio.playCrispClick();
          handleTogglePause();
          return;
        }
        if (gameStateRef.current.status === 'PLAYING') {
          gameAudio.playCrispClick();
          handleTogglePause();
        }
        return;
      }

      if (
        e.key === 'Enter' &&
        !e.repeat &&
        gameStateRef.current.status === 'PLAYING' &&
        hudRef.current.cinematicActive &&
        !isAnyModalOpen
      ) {
        actionQueueRef.current.skipIntro += 1;
        return;
      }

      if (
        gameStateRef.current.status !== 'PLAYING' ||
        hudRef.current.cinematicActive ||
        isPreparingScene
      ) {
        return;
      }
      if (
        isGameMenuOpen ||
        isLoadoutOpen ||
        isMissionsOpen ||
        isChronicleOpen ||
        isArchivesOpen ||
        isJournalOpen ||
        isWardensOpen ||
        isSettingsOpen
      ) {
        return;
      }
      if (e.key === 'g' || e.key === 'G') {
        if (isAdventureMapOpen) return;
        gameAudio.playCrispClick();
        setIsHowToPlayOpen((open) => !open);
        return;
      }
      if (
        (e.key === 'm' || e.key === 'M') &&
        activeMode !== 'TRAINING_ARENA' &&
        !isHowToPlayOpen
      ) {
        gameAudio.playCrispClick();
        setIsAdventureMapOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onNavShortcut);
    return () => window.removeEventListener('keydown', onNavShortcut);
  }, [
    activeMode,
    confirmLeaveTarget,
    handleTogglePause,
    isAdventureMapOpen,
    isAnyModalOpen,
    isArchivesOpen,
    isChronicleOpen,
    isGameMenuOpen,
    isHowToPlayOpen,
    isJournalOpen,
    isLoadoutOpen,
    isMissionsOpen,
    isPreparingScene,
    isSettingsOpen,
    isVillageMapOpen,
    isWardensOpen,
  ]);

  const isMusicPlaying =
    ['PLAYING', 'PAUSED', 'LEVEL_COMPLETE'].includes(gameState.status) &&
    !isGameMenuOpen;

  const musicUrl =
    activeMode === 'HQ'
      ? 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/heroes_journey.mp3'
      : getConfig('backgroundMusicUrl');

  const effectiveMusicVolume = isMusicDucked ? musicVolume * 0.16 : musicVolume;

  const dailySeedInfo = getDailyChallengeSeed();

  const storyCampaign = progression.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
  const continueStoryTarget = getContinueStoryTarget(
    storyCampaign,
    hostAuthorizedLevel,
  );
  const hasStoryProgress =
    continueStoryTarget.isResume ||
    storyCampaign.completedChapters.length > 0 ||
    progression.storyCleared;
  const menuStoryChapterDef = getStoryChapterDef(continueStoryTarget.chapterId);
  const menuStoryCheckpointDef = getStoryCheckpointDef(
    continueStoryTarget.chapterId,
    continueStoryTarget.checkpointId,
  );
  const activeMenuQuotes = getLobbyQuotes(menuSoulPreview);
  const activeMenuQuote =
    activeMenuQuotes[menuQuoteIdx % activeMenuQuotes.length] ??
    activeMenuQuotes[0];

  return (
    <div
      style={{
        fontFamily: THEME.fontFamily,
        backgroundColor: THEME.obsidian,
        color: THEME.ivory,
      }}
      className={`fixed inset-0 overflow-hidden touch-none flex flex-col select-none ${
        reducedMotion ? 'reduced-motion' : ''
      }`}>
      <BackgroundMusic
        url={musicUrl}
        isPlaying={isMusicPlaying}
        isMuted={isMusicMuted}
        volume={effectiveMusicVolume}
      />

      {/* SCOPED CELESTIAL MODERN 4-ZONE COMBAT HEADER (Subscribes independently via hudStore!) */}
      {gameState.status === 'PLAYING' && (
        <CombatHeaderScoped
          accountLevel={activeMode === 'HQ' ? progression.accountLevel : 1}
          echoShards={activeMode === 'HQ' ? progression.echoShards : 0}
          activeMode={activeMode}
          reducedMotion={reducedMotion}
          onSwitchSoul={handleHeaderSwitchSoul}
          onOpenGuide={handleHeaderOpenGuide}
          onOpenPause={handleHeaderOpenPause}
        />
      )}

      {/* MAIN 3D VIEWPORT */}
      <div className="flex-1 w-full min-h-0 relative overflow-hidden">
        <Game
          runKey={gameKey}
          gameState={gameState}
          setGameState={setGameState}
          mode={activeMode}
          arenaTheme={arenaTheme}
          difficulty={difficulty}
          progression={progression}
          onUnlockFragment={handleUnlockFragment}
          onUnlockJournal={handleUnlockJournal}
          onMonsterKilled={handleMonsterKilled}
          onGrantShards={handleGrantShards}
          onGrantWeaponMastery={handleGrantWeaponMastery}
          onBountyEvent={handleBountyEvent}
          onDailyCompleted={handleDailyCompleted}
          onDiscoverLandmark={handleDiscoverLandmark}
          onStoryObjectiveCompleted={handleStoryObjectiveCompleted}
          onMiniBossDefeated={handleMiniBossDefeated}
          onMissionVictory={handleMissionVictory}
          storyChapterId={activeStoryChapterId}
          storyCheckpointId={activeStoryCheckpointId}
          isStoryReplay={isStoryReplayRun}
          hqEpilogueActive={hqEpilogueActive}
          onStoryCheckpoint={handleStoryCheckpoint}
          onBossDefeated={handleBossDefeated}
          onStoryCleared={handleStoryCleared}
          onOpenHqStation={handleOpenHqStation}
          onToggleWeapon={handleToggleWeapon}
          onTogglePause={handleTogglePause}
          exitChat={exitChat}
          gameStateRef={gameStateRef}
          externalInputRef={sharedInputRef}
          touchRef={touchRef}
          actionQueueRef={actionQueueRef}
          navCommandRef={navCommandRef}
          hudRef={hudRef}
          onHudSync={handleHudSync}
          onCombatNotice={pushCombatNotice}
          onDuckMusic={setIsMusicDucked}
          isPaused={isPaused}
          autoStartPending={autoStartPending}
          assistOn={assistOn}
          cameraShakeOn={cameraShakeOn}
          reducedFlashing={reducedFlashing}
          reducedMotion={reducedMotion}
          stuckHintsEnabled={stuckHintsEnabled}
          activeLessonId={activeLessonId}
          sensitivity={sensitivity}
          qualityPref={qualityPref}
          quality={resolvedQuality}
          targetFpsPref={targetFpsPref}
          maxFpsPref={maxFpsPref}
          onAutoQualityStep={setAutoQualityTier}
          onPreparingChange={setIsPreparingScene}
          onPreparingProgress={handlePreparingProgress}
          onRetryRun={initGame}
          onReturnToMenu={quitToMenu}
          menuSoulPreview={menuSoulPreview}
          menuQuoteMood={activeMenuQuote.mood}
        />

        {/* Centralized Pooled DOM Floating Combat Feedback Layer (Zero Html Portals) */}
        <FloatingCombatDomLayer />

        {/* SCOPED PLAYABLE HUD OVERLAYS (Zero App.tsx re-render overhead!) */}
        {gameState.status === 'PLAYING' && (
          <InterfaceErrorBoundary
            label="Combat HUD"
            arenaTheme={arenaTheme}
            activeMode={activeMode}
            onClose={() => setIsGameMenuOpen(true)}>
            <CombatViewportHud
              activeMode={activeMode}
              activeStoryChapterId={activeStoryChapterId}
              arenaTheme={arenaTheme}
              equippedWeapon={progression.equippedWeapon}
              completedLessons={progression.completedLessons}
              missionsCompleted={progression.missionsCompleted}
              isPaused={isPaused}
              showTouchControls={showTouchControls}
              isMobile={isMobile}
              reducedMotion={reducedMotion}
              reducedFlashing={reducedFlashing}
              stuckHintsEnabled={stuckHintsEnabled}
              combatNotices={combatNotices}
              isVillageMapOpen={isVillageMapOpen}
              setIsVillageMapOpen={setIsVillageMapOpen}
              activeLessonId={activeLessonId}
              setActiveLessonId={setActiveLessonId}
              touchRef={touchRef}
              actionQueueRef={actionQueueRef}
              onNavCommand={dispatchNavCommand}
              onOpenMissions={handleOpenMissions}
              onOpenGear={handleOpenGear}
              onOpenDojo={handleOpenDojo}
              onOpenWardens={handleOpenWardens}
              onOpenJournal={handleOpenJournal}
              onOpenArchives={handleOpenArchives}
              onOpenGuide={handleHeaderOpenGuide}
              onOpenMap={handleOpenAdventureMap}
              onReturnHq={handleReturnHq}
              showToast={showToast}
              onMarkLessonComplete={handleMarkLessonComplete}
            />
          </InterfaceErrorBoundary>
        )}

        {/* Branded Loading / Shader Preparation Screen */}
        {((gameState.status === 'START' && autoStartPending) ||
          (gameState.status === 'PLAYING' && isPreparingScene)) && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-[#111827]/94 pointer-events-none">
            <FracturedEmblem
              size={54}
              animateIntro
              reducedMotion={reducedMotion}
            />
            <span
              style={{
                fontFamily: THEME.displayFont,
                color: THEME.ivory,
              }}
              className="text-xs font-bold tracking-[0.26em] uppercase opacity-90">
              {gameState.status === 'PLAYING'
                ? prepProgress.stage === 'SHADERS'
                  ? 'Compiling Sanctuary Shaders...'
                  : 'Preparing Region Assets...'
                : 'Awakening...'}
            </span>
            {gameState.status === 'PLAYING' && (
              <div className="w-48 h-1.5 rounded-full bg-[#1C2438] border border-[#4A5772]/60 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.max(12, Math.min(100, prepProgress.pct))}%`,
                    background: `linear-gradient(90deg, ${THEME.ragePrimary}, ${THEME.convergenceGold}, ${THEME.sorrowGlow})`,
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* CELESTIAL MODERN CINEMATIC MAIN TITLE SCREEN */}
        {gameState.status === 'START' && !autoStartPending && (() => {
          const showcaseAccent =
            menuSoulPreview === 'RAGE'
              ? THEME.ragePrimary
              : menuSoulPreview === 'SORROW'
                ? THEME.sorrowPrimary
                : THEME.convergenceGold;
          const activeRegionName =
            REGION_ATLAS.find((r) => r.id === arenaTheme)?.name ??
            'Lantern Crossing';
          const equippedW = WEAPONS[progression.equippedWeapon];
          const equippedProg = progression.weapons[progression.equippedWeapon];
          const stanceButtons = ['RAGE', 'SORROW', 'CONVERGENCE'] as const;
          const graphicsShortcutLabel =
            qualityPref === 'AUTO'
              ? `AUTO · ${resolvedQuality}`
              : qualityPref;

          return (
            <div
              data-overlay-container=""
              data-playground-modal="true"
              role="dialog"
              aria-modal="true"
              className="aura-overlay-fade absolute inset-0 z-30 overflow-y-auto">
              {/* Seamless Directional Gradient Scrim behind Title & Action Column (no rectangular obstruction!) */}
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-0"
                style={{
                  background:
                    'linear-gradient(92deg, rgba(17,24,39,0.92) 0%, rgba(17,24,39,0.74) 34%, rgba(39,35,63,0.22) 60%, rgba(17,24,39,0.08) 100%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 bottom-0 h-32"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(17,24,39,0) 0%, rgba(17,24,39,0.88) 100%)',
                }}
              />

              <div className="relative min-h-full flex flex-col justify-between px-4 py-3 sm:px-7 sm:py-5 gap-4">
                {/* 1. TOP BAR: Compact Warden Level | Legacy Rank | Echo Shards + Settings */}
                <header className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    {(() => {
                      const rk = getWardenRankInfo(progression.wardenScore).currentRank;
                      return (
                        <button
                          type="button"
                          data-ui-interactive="true"
                          title="Open Warden Legacy Rank & Profile"
                          onClick={handleOpenWardenProfile}
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(39, 35, 63, 0.9) 0%, rgba(17, 24, 39, 0.94) 100%)',
                            borderColor: `${rk.accent}66`,
                          }}
                          className="aura-btn rounded-md border px-3 py-1.5 min-h-[40px] flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{backgroundColor: rk.accent}}
                          />
                          <span
                            style={{color: rk.accent}}
                            className="text-xs font-black tracking-wider uppercase">
                            {rk.title}
                          </span>
                          <span
                            style={{
                              fontFamily: THEME.monoFont,
                              color: THEME.convergenceGold,
                            }}
                            className="text-xs font-bold">
                            {progression.wardenScore.toLocaleString()} WS
                          </span>
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="hidden sm:inline text-[11px] font-bold text-[#B4C0D2]">
                            · LV.{progression.accountLevel}
                          </span>
                        </button>
                      );
                    })()}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <CurrencyDisplay shards={progression.echoShards} />
                    <button
                      type="button"
                      data-ui-interactive="true"
                      title="Graphics Quality Settings"
                      aria-label={`Graphics settings: ${graphicsShortcutLabel}`}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSettingsTab('GRAPHICS');
                        setIsSettingsOpen(true);
                      }}
                      style={{
                        backgroundColor: 'rgba(14, 23, 39, 0.94)',
                        borderColor:
                          isSettingsOpen && settingsTab === 'GRAPHICS'
                            ? THEME.convergenceGold
                            : 'rgba(98, 202, 223, 0.45)',
                      }}
                      className="aura-btn min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-md border inline-flex items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#62CADF] shrink-0">
                      <span className="text-[#62CADF] shrink-0">
                        <ArcadeIcon name="monitor" size={16} />
                      </span>
                      <span className="flex flex-col items-start text-left leading-none">
                        <span className="hidden sm:inline text-[9px] font-bold uppercase tracking-wider text-[#9BD8DD]">
                          Graphics
                        </span>
                        <span
                          style={{fontFamily: THEME.monoFont}}
                          className="text-[11px] font-bold text-[#F7F0E4] whitespace-nowrap">
                          {graphicsShortcutLabel}
                        </span>
                      </span>
                    </button>
                    <IconButton
                      icon="settings"
                      label="Settings"
                      showLabel
                      selected={isSettingsOpen}
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setIsSettingsOpen(true);
                      }}
                    />
                  </div>
                </header>

                {/* 2. CENTER COMPOSITION: Left Title & Primary Modes | Right Live KAEL Showcase */}
                <div className="flex-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 sm:gap-6 my-1">
                  {/* LEFT SIDE: Title, Tagline, Story CTA, Expedition & Titan Raid, Warden Haven */}
                  <div className="w-full sm:max-w-[400px] lg:max-w-[450px] flex flex-col gap-3.5 sm:gap-4 aura-panel-reveal">
                    <div className="relative flex flex-col items-center text-center pt-1">
                      <FracturedBrandLogo
                        key={menuBrandRunKey}
                        size="xl"
                        layout="stacked"
                        variant="color"
                        animateIntro
                        reducedMotion={reducedMotion}
                        tagline={MAIN_MENU_TAGLINES[menuTaglineIdx]}
                        taglineVisible={menuTaglineVisible}
                      />
                    </div>

                    {/* Primary Story CTA + Saved Checkpoint Banner */}
                    <div className="flex flex-col gap-2">
                      <GameButton
                        variant="primary"
                        size="lg"
                        icon="play"
                        autoFocus
                        testId="start-button"
                        onClick={continueStory}
                        className="w-full uppercase tracking-[0.14em]">
                        <span>
                          {continueStoryTarget.isResume || hasStoryProgress
                            ? 'CONTINUE STORY'
                            : 'START STORY'}
                        </span>
                      </GameButton>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        {continueStoryTarget.isResume ? (
                          <div className="text-xs font-semibold text-[#F0C574] px-3 py-1.5 rounded-md bg-[#111827]/88 border border-[#F0C574]/40 truncate flex-1">
                            Checkpoint:{' '}
                            {
                              getStoryCheckpointDef(
                                continueStoryTarget.chapterId,
                                continueStoryTarget.checkpointId,
                              ).label
                            }
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-[#B4C0D2]">
                            {storyCampaign.completedChapters.length}/6 Story Chapters Cleared
                          </span>
                        )}
                        <GameButton
                          variant="ghost"
                          size="sm"
                          icon="journal"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setIsChronicleOpen(true);
                          }}>
                          <span>Chapters</span>
                        </GameButton>
                      </div>
                    </div>

                    {/* Direct Mode Selections: Expedition & Titan Raid + Enter Warden Haven */}
                    <div className="flex flex-col gap-2.5 [@media(max-height:450px)]:hidden">
                      <div className="grid grid-cols-2 gap-2.5">
                        <GameButton
                          variant="sorrow"
                          icon="mission"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            openDeploymentBoard('FRACTURE_EXPEDITION');
                          }}
                          className="justify-start px-3.5 py-2.5">
                          <div className="flex flex-col items-start text-left min-w-0">
                            <span className="text-sm font-bold leading-tight">
                              Expedition
                            </span>
                            <span className="text-[11px] font-medium text-[#E4F6FA]/80 truncate max-w-full">
                              {activeRegionName}
                            </span>
                          </div>
                        </GameButton>

                        <GameButton
                          variant="rage"
                          icon="boss"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            openDeploymentBoard('TITAN_RAID');
                          }}
                          className="justify-start px-3.5 py-2.5">
                          <div className="flex flex-col items-start text-left min-w-0">
                            <span className="text-sm font-bold leading-tight">
                              Titan Raid
                            </span>
                            <span className="text-[11px] font-medium text-[#FFB4BC]/85 truncate max-w-full">
                              Shattered Seraph
                            </span>
                          </div>
                        </GameButton>
                      </div>

                      <GameButton
                        variant="secondary"
                        icon="hq"
                        onClick={() => startRun(1, 0, 'HQ')}
                        className="w-full justify-between px-4">
                        <span className="font-bold tracking-wide">
                          Enter Warden Haven
                        </span>
                        <span className="text-xs font-semibold text-[#F0C574]">
                          Home Village
                        </span>
                      </GameButton>
                    </div>
                  </div>

                  {/* RIGHT SIDE: Live 3D KAEL Collapsible Showcase Card (Anchored bottom-right above nav; collapses downward smoothly) */}
                  <div className="w-full sm:w-[324px] lg:w-[364px] flex flex-col justify-end sm:self-end pointer-events-none aura-panel-reveal">
                    <PixelPanel
                      borderColor={`${showcaseAccent}AA`}
                      bg="linear-gradient(165deg, rgba(22, 26, 44, 0.96) 0%, rgba(12, 17, 29, 0.98) 100%)"
                      className={`pointer-events-auto w-full ${
                        menuPanelCollapsed ? 'px-3.5 py-2.5' : 'p-4'
                      } transition-[border-color,padding] ${
                        reducedMotion ? 'duration-0' : 'duration-[220ms] ease-out'
                      }`}>
                      {/* 1. Complete Clickable Active Heading + Subtle Expand/Collapse Chevron */}
                      <button
                        type="button"
                        data-ui-interactive="true"
                        aria-expanded={!menuPanelCollapsed}
                        aria-controls="kael-showcase-panel-body"
                        title={
                          menuPanelCollapsed
                            ? 'Expand character details'
                            : 'Collapse character details'
                        }
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setMenuPanelCollapsed((c) => !c);
                        }}
                        className="w-full flex items-center justify-between gap-2.5 text-left rounded cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574] group">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span style={{color: showcaseAccent}} className="shrink-0">
                            <ArcadeIcon
                              name={
                                menuSoulPreview === 'RAGE'
                                  ? 'rage'
                                  : menuSoulPreview === 'SORROW'
                                    ? 'sorrow'
                                    : 'convergence'
                              }
                              size={20}
                            />
                          </span>
                          <h2
                            style={{fontFamily: THEME.displayFont}}
                            className="text-base sm:text-lg font-black tracking-[0.12em] text-[#F7F0E4] leading-tight">
                            KAEL ·{' '}
                            <span style={{color: showcaseAccent}}>
                              {menuSoulPreview === 'CONVERGENCE'
                                ? 'HARMONY'
                                : menuSoulPreview}
                            </span>
                          </h2>
                        </div>
                        <span
                          aria-hidden="true"
                          style={{
                            color: showcaseAccent,
                            borderColor: `${showcaseAccent}55`,
                          }}
                          className="w-7 h-7 rounded bg-[#0B101B]/85 border inline-flex items-center justify-center shrink-0 transition-colors duration-150 group-hover:bg-[#161F33]">
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            className={`transition-transform ${
                              reducedMotion ? 'duration-0' : 'duration-[220ms] ease-out'
                            } ${menuPanelCollapsed ? 'rotate-180' : 'rotate-0'}`}>
                            <path
                              d="M3.5 6L8 10.5L12.5 6"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </button>

                      {/* Collapsible Panel Body (Transitions downward smoothly in 220ms, zero click interception when collapsed) */}
                      <div
                        id="kael-showcase-panel-body"
                        aria-hidden={menuPanelCollapsed}
                        className={`grid transition-[grid-template-rows,opacity] ${
                          reducedMotion ? 'duration-0' : 'duration-[220ms] ease-out'
                        } ${
                          menuPanelCollapsed
                            ? 'grid-rows-[0fr] opacity-0 pointer-events-none'
                            : 'grid-rows-[1fr] opacity-100 pointer-events-auto'
                        }`}>
                        <div className="overflow-hidden">
                          <div className="pt-3 space-y-3">
                            {/* 2. Dedicated Full-Width Manifestation Selector Row */}
                            <div
                              className="grid grid-cols-3 gap-1.5 w-full rounded-md p-1 bg-[#0B101B] border border-[#4A5772]/75"
                              role="group"
                              aria-label="Kael manifestation showcase">
                              {stanceButtons.map((s) => {
                                const active = menuSoulPreview === s;
                                const sColor =
                                  s === 'RAGE'
                                    ? THEME.ragePrimary
                                    : s === 'SORROW'
                                      ? THEME.sorrowPrimary
                                      : THEME.convergenceGold;
                                return (
                                  <button
                                    key={s}
                                    type="button"
                                    tabIndex={menuPanelCollapsed ? -1 : undefined}
                                    data-ui-interactive="true"
                                    aria-pressed={active}
                                    onClick={() => handleSelectMenuSoul(s)}
                                    style={{
                                      backgroundColor: active
                                        ? s === 'RAGE'
                                          ? THEME.rageDeep
                                          : s === 'SORROW'
                                            ? THEME.sorrowDeep
                                            : '#3C3019'
                                        : 'transparent',
                                      color: active ? '#F7F0E4' : '#B4C0D2',
                                      borderColor: active ? sColor : 'transparent',
                                    }}
                                    className="aura-btn w-full py-1.5 px-2 rounded border text-xs font-bold text-center whitespace-nowrap">
                                    {s === 'CONVERGENCE'
                                      ? 'Harmony'
                                      : s === 'RAGE'
                                        ? 'Rage'
                                        : 'Sorrow'}
                                  </button>
                                );
                              })}
                            </div>

                            {/* 3. Equipped Weapon Row (Full Weapon Name, Form & Level — Never Truncated) */}
                            <div className="flex items-start justify-between gap-2.5 px-3 py-2.5 rounded-md bg-[#0D1322] border border-[#4A5772]/60">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span style={{color: THEME.convergenceGold}} className="mt-0.5 shrink-0">
                                  <ArcadeIcon
                                    name={getWeaponIconName(progression.equippedWeapon)}
                                    size={17}
                                  />
                                </span>
                                <div className="min-w-0 space-y-0.5">
                                  <div className="text-xs sm:text-sm font-bold text-[#F7F0E4] leading-snug break-words">
                                    {equippedW.name}
                                  </div>
                                  <div
                                    style={{color: showcaseAccent}}
                                    className="text-[11px] font-bold tracking-wider uppercase leading-snug break-words">
                                    {progression.equippedWeapon === 'KATANA'
                                      ? menuSoulPreview === 'SORROW'
                                        ? 'Silent Mercy'
                                        : menuSoulPreview === 'CONVERGENCE'
                                          ? 'Harmony — The Unbroken Soul'
                                          : 'Crimson Wrath'
                                      : menuSoulPreview === 'SORROW'
                                        ? 'Memory Manifestation'
                                        : menuSoulPreview === 'CONVERGENCE'
                                          ? 'Harmonized Form'
                                          : 'Wrath Manifestation'}
                                  </div>
                                </div>
                              </div>
                              <span
                                style={{
                                  fontFamily: THEME.monoFont,
                                  color: THEME.convergenceGold,
                                }}
                                className="text-xs font-bold px-2 py-0.5 rounded bg-[#161F33] border border-[#F0C574]/40 shrink-0">
                                LV.{equippedProg?.level ?? 1}
                              </span>
                            </div>

                            {/* 4. Personality-Specific Quotation Block (Consistent Dimensions + High Contrast + Natural Wrap) */}
                            <div
                              style={{borderColor: showcaseAccent}}
                              className="rounded-r-md bg-[#0B101B]/90 border-l-[3px] pl-3.5 pr-3 py-2.5 min-h-[118px] flex flex-col justify-between gap-2.5 [@media(max-height:450px)]:hidden">
                              <blockquote
                                style={{
                                  transition: reducedMotion
                                    ? 'none'
                                    : 'opacity 190ms ease-out, transform 190ms ease-out',
                                }}
                                className={`text-[13px] sm:text-[14px] font-semibold italic text-[#F7F0E4] leading-relaxed break-words ${
                                  menuQuoteFading
                                    ? 'opacity-0 translate-y-1'
                                    : 'opacity-100 translate-y-0'
                                }`}>
                                <span style={{color: showcaseAccent}}>&ldquo;</span>
                                {activeMenuQuote.text}
                                <span style={{color: showcaseAccent}}>&rdquo;</span>
                              </blockquote>

                              <div className="flex items-center justify-between gap-3 pt-1 border-t border-[#334155]/70">
                                <span
                                  style={{color: showcaseAccent}}
                                  className="text-[11px] font-bold tracking-wider uppercase">
                                  {activeMenuQuote.mood}
                                </span>
                                <button
                                  type="button"
                                  tabIndex={menuPanelCollapsed ? -1 : undefined}
                                  data-ui-interactive="true"
                                  title="Next quotation"
                                  aria-label="Next character quotation"
                                  onClick={() => {
                                    gameAudio.playCrispClick();
                                    advanceMenuQuote(150);
                                  }}
                                  className="aura-btn px-2.5 py-1 rounded bg-[#161F33] border border-[#4A5772]/85 text-[11px] font-bold text-[#CBD5E1] hover:text-[#F7F0E4] shrink-0">
                                  Next ▸
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </PixelPanel>
                  </div>
                </div>

                {/* 3. BOTTOM NAVIGATION: Gear · Characters · Journal · Archives · Guide */}
                <nav
                  aria-label="Primary menu navigation"
                  className="w-full grid grid-cols-3 sm:grid-cols-5 gap-2 pt-2">
                  <GameButton
                    variant="secondary"
                    icon="weapons"
                    selected={isLoadoutOpen}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setWorkshopTab('WEAPONS');
                      setIsLoadoutOpen(true);
                    }}
                    className="px-2.5">
                    <span className="truncate">Gear</span>
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    icon="convergence"
                    selected={isWardensOpen}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsWardensOpen(true);
                    }}
                    className="px-2.5">
                    <span className="truncate">Characters</span>
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    icon="journal"
                    selected={isJournalOpen}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsJournalOpen(true);
                    }}
                    className="px-2.5">
                    <span className="truncate">Journal</span>
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    icon="archives"
                    selected={isArchivesOpen}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsArchivesOpen(true);
                    }}
                    className="px-2.5">
                    <span className="truncate">Archives</span>
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    icon="guide"
                    selected={isHowToPlayOpen}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="px-2.5 col-span-2 sm:col-span-1">
                    <span className="truncate">Guide</span>
                  </GameButton>
                </nav>
              </div>
            </div>
          );
        })()}
      </div>

      {/* WARDEN SELECTION & PREVIEW MODAL */}
      <AuraPresence open={isWardensOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Wardens"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsWardensOpen(false)}>
          <WardensModal
            key={wardensModalTab}
            progression={progression}
            menuSoulPreview={menuSoulPreview}
            initialTab={wardensModalTab}
            hostBootScore={hostBootState.score}
            hostBootLevel={hostBootState.level}
            hostPersistenceEnabled={hostBootState.persistenceEnabled}
            leaderboardStatusNote={leaderboardStatusNote}
            onChangeSoulPreview={handleSelectMenuSoul}
            onOpenLoadout={() => setIsLoadoutOpen(true)}
            onOpenLeaderboard={handleOpenPlatformLeaderboard}
            onClose={() => setIsWardensOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* EQUIPMENT WORKSHOP & INVENTORY MODAL */}
      <AuraPresence open={isLoadoutOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Equipment Workshop"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsLoadoutOpen(false)}>
          <EquipmentWorkshopModal
            progression={progression}
            initialTab={workshopTab}
            onEquipWeapon={(w) => {
              if (!progressionRef.current.weapons[w]?.unlocked) {
                gameAudio.playErrorBuzz();
                return;
              }
              gameAudio.playConfirmSelect();
              updateProgressionSync((prev) => ({...prev, equippedWeapon: w}));
            }}
            onCraftOrUpgradeWeapon={handleCraftOrUpgradeWeapon}
            onEquipFragment={handleEquipFragment}
            onEquipImprint={handleEquipImprint}
            onUnlockTechnique={handleUnlockTechnique}
            onSelectOrCraftOutfit={handleSelectOrCraftOutfit}
            onUnlockHqUpgrade={handleUnlockHqUpgrade}
            onPracticeWeaponInDojo={(w) => {
              if (progressionRef.current.weapons[w]?.unlocked) {
                updateProgressionSync((prev) => ({...prev, equippedWeapon: w}));
              }
              setIsLoadoutOpen(false);
              startRun(1, 0, 'TRAINING_ARENA');
            }}
            onClose={() => setIsLoadoutOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* ILLUSTRATED ADVENTURE MAP MODAL */}
      <AuraPresence open={isAdventureMapOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Adventure Map"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsAdventureMapOpen(false)}>
          <AdventureMapModalContainer
            activeMode={activeMode}
            activeStoryChapterId={activeStoryChapterId}
            arenaTheme={arenaTheme}
            onNavCommand={dispatchNavCommand}
            onClose={() => setIsAdventureMapOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* GRATITUDE JOURNAL MODAL */}
      <AuraPresence open={isJournalOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Gratitude Journal"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsJournalOpen(false)}>
          <GratitudeJournalModal
            progression={progression}
            onClose={() => setIsJournalOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* THREE-MODE DEPLOYMENT BOARD (Story · Expedition · Titan Raid) */}
      <AuraPresence open={isMissionsOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Warden Hall"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsMissionsOpen(false)}>
          <MissionBoardModal
            difficulty={difficulty}
            arenaTheme={arenaTheme}
            progression={progression}
            hostAuthorizedLevel={hostAuthorizedLevel}
            initialMode={missionsInitialMode}
            onSelectDifficulty={(d) => setDifficulty(d)}
            onSelectArenaTheme={(t) => setArenaTheme(t)}
            onLaunchMode={(m) => {
              if (m === 'STORY') {
                continueStory();
              } else {
                startRun(1, 0, m);
              }
            }}
            onOpenStoryChronicle={() => {
              setIsMissionsOpen(false);
              setIsChronicleOpen(true);
            }}
            onClose={() => setIsMissionsOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* ILLUSTRATED SIX-CHAPTER STORY CHRONICLE & CHAPTER SELECT MODAL */}
      <AuraPresence open={isChronicleOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Story Chronicle"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsChronicleOpen(false)}>
          <StoryChronicleModal
            progression={progression}
            hostAuthorizedLevel={hostAuthorizedLevel}
            onStartChapter={(chId, cpId) => {
              setIsChronicleOpen(false);
              launchStoryChapter(chId, cpId, 0);
            }}
            onEnterEpilogue={() => {
              setIsChronicleOpen(false);
              setHqEpilogueActive(true);
              startRun(1, 0, 'HQ');
            }}
            onClose={() => setIsChronicleOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* ARCHIVES, CINEMATIC THEATER & REGION ATLAS MODAL */}
      <AuraPresence open={isArchivesOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Warden Archives"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsArchivesOpen(false)}>
          <WardenArchivesModal
            progression={progression}
            onOpenChapterSelect={() => setIsChronicleOpen(true)}
            onReplayCinematic={(cId) => {
              if (gameState.status === 'PLAYING') {
                actionQueueRef.current.replayCinematicId = cId;
              } else {
                startRun(1, 0, 'HQ');
                if (replayCineTimerRef.current !== null) {
                  window.clearTimeout(replayCineTimerRef.current);
                }
                replayCineTimerRef.current = window.setTimeout(() => {
                  replayCineTimerRef.current = null;
                  actionQueueRef.current.replayCinematicId = cId;
                }, 160);
              }
            }}
            onClose={() => setIsArchivesOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* ORGANIZED 4-CATEGORY SETTINGS MODAL (Graphics · Audio · Controls · Accessibility) */}
      <AuraPresence open={isSettingsOpen} reducedMotion={reducedMotion}>
        <MenuOverlay tone="neutral" size="compact" zIndex={50}>
          <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center p-5 [@media(max-height:450px)]:p-3 gap-3.5">
            <div className="w-full flex items-center justify-between border-b border-[#4A5772]/45 pb-2.5">
              <h2
                style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                className="text-xl sm:text-2xl font-black">
                SETTINGS
              </h2>
              <span
                className={`text-xs font-semibold ${
                  saveFailureMessage ? 'text-[#F0C574]' : 'text-[#B4C0D2]'
                }`}>
                {saveFailureMessage ? 'Save unavailable' : 'Saved automatically'}
              </span>
            </div>

            {saveFailureMessage && (
              <div
                role="status"
                className="w-full rounded-md bg-[#332713]/80 border border-[#F0C574]/60 px-3 py-2 text-xs text-[#FEF3C7]">
                {saveFailureMessage}
              </div>
            )}

            {/* 4 Setting Category Tabs */}
            <div className="w-full grid grid-cols-4 gap-1.5" role="tablist">
              {(
                [
                  {id: 'GRAPHICS', label: 'Graphics'},
                  {id: 'AUDIO', label: 'Audio'},
                  {id: 'CONTROLS', label: 'Controls'},
                  {id: 'ACCESSIBILITY', label: 'Access'},
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={settingsTab === t.id}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSettingsTab(t.id);
                  }}
                  className={`aura-btn py-2 px-1 rounded-md border text-xs font-bold ${
                    settingsTab === t.id
                      ? 'bg-[#354159] border-[#F0C574] text-[#F0C574]'
                      : 'bg-[#111827] border-[#4A5772]/70 text-[#B4C0D2] hover:text-[#F7F0E4]'
                  }`}>
                  {t.label}
                </button>
              ))}
            </div>

            <div
              key={settingsTab}
              className="aura-tab-content w-full space-y-2.5 text-xs sm:text-sm min-h-[176px]">
              {settingsTab === 'GRAPHICS' && (
                <>
                  <div className="flex items-center justify-between text-xs font-bold text-[#B4C0D2]">
                    <span>Graphics Quality Preset</span>
                    {qualityPref === 'AUTO' && (
                      <span className="text-[11px] text-[#62CADF]">
                        Active: {resolvedQuality}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['AUTO', 'LOW', 'MEDIUM', 'HIGH'] as QualityPreference[]).map((qt) => (
                      <GameButton
                        key={qt}
                        variant={qualityPref === qt ? 'sorrow' : 'ghost'}
                        selected={qualityPref === qt}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setQualityPref(qt);
                          if (qt === 'AUTO' && autoProbeRef.current) {
                            setAutoQualityTier(autoProbeRef.current.tier);
                          }
                        }}
                        className="w-full text-[11px] px-1">
                        <span>{qt}</span>
                      </GameButton>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#B4C0D2] pt-1">
                    <span>Adaptive Target Frame Rate</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['AUTO', 30, 60] as TargetFpsPreference[]).map((fpsOpt) => (
                        <button
                          key={String(fpsOpt)}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setTargetFpsPref(fpsOpt);
                          }}
                          className={`aura-btn px-2 py-1 rounded border text-[11px] font-bold ${
                            targetFpsPref === fpsOpt
                              ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                              : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                          }`}>
                          {fpsOpt === 'AUTO' ? 'Auto' : `${fpsOpt} FPS`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs font-bold text-[#B4C0D2] pt-1">
                    <span>Max Rendering FPS Cap</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(['UNLIMITED', 60, 30] as MaxFpsCap[]).map((capOpt) => (
                        <button
                          key={String(capOpt)}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            setMaxFpsPref(capOpt);
                          }}
                          className={`aura-btn px-2 py-1 rounded border text-[11px] font-bold ${
                            maxFpsPref === capOpt
                              ? 'bg-[#1E3A5F] border-[#62CADF] text-[#F7F0E4]'
                              : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                          }`}>
                          {capOpt === 'UNLIMITED' ? 'Uncapped' : `${capOpt} Cap`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="text-xs text-[#B4C0D2] rounded-md bg-[#111827] border border-[#4A5772]/50 p-3 space-y-1.5 leading-relaxed">
                    <div className="space-y-1 text-[11px]">
                      <div>
                        <strong className="text-[#62CADF]">AUTO</strong> — Automatically balances visual quality and performance{qualityPref === 'AUTO' ? ` (currently ${resolvedQuality})` : ''}.
                      </div>
                      <div>
                        <strong className="text-[#F7F0E4]">LOW</strong> — Prioritizes smooth gameplay on weaker hardware.
                      </div>
                      <div>
                        <strong className="text-[#F7F0E4]">MEDIUM</strong> — Balances graphical detail and performance.
                      </div>
                      <div>
                        <strong className="text-[#F7F0E4]">HIGH</strong> — Prioritizes enhanced visual detail.
                      </div>
                    </div>
                    <div className="pt-1.5 border-t border-[#334155]/70 text-[11px] text-[#9BD8DD]">
                      Graphics quality never alters enemy density, combat difficulty, progression, or available content.
                    </div>
                  </div>
                </>
              )}

              {settingsTab === 'AUDIO' && (
                <>
                  <div className="flex items-center justify-between rounded-md bg-[#111827] p-3 border border-[#4A5772]/50">
                    <span>Music ({Math.round(musicVolume * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(Number(e.target.value))}
                      className="w-28 accent-[#62CADF]"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-[#111827] p-3 border border-[#4A5772]/50">
                    <span>Sound Effects ({Math.round(sfxVolume * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sfxVolume}
                      onChange={(e) => setSfxVolume(Number(e.target.value))}
                      className="w-28 accent-[#ED535F]"
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-md bg-[#111827] p-3 border border-[#4A5772]/50">
                    <span>Ambience ({Math.round(ambienceVolume * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={ambienceVolume}
                      onChange={(e) =>
                        setAmbienceVolume(Number(e.target.value))
                      }
                      className="w-28 accent-[#6E9B7D]"
                    />
                  </div>
                </>
              )}

              {settingsTab === 'CONTROLS' && (
                <>
                  <div className="flex items-center justify-between rounded-md bg-[#111827] p-3 border border-[#4A5772]/50">
                    <span>Turn Sensitivity ({sensitivity.toFixed(1)}x)</span>
                    <input
                      type="range"
                      min={0.6}
                      max={1.6}
                      step={0.1}
                      value={sensitivity}
                      onChange={(e) => setSensitivity(Number(e.target.value))}
                      className="w-28 accent-[#F0C574]"
                    />
                  </div>
                  <button
                    type="button"
                    aria-pressed={assistOn}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setAssistOn((a) => !a);
                    }}
                    className={`aura-btn rounded-md w-full min-h-[44px] px-3.5 border font-bold text-xs flex items-center justify-between ${
                      assistOn
                        ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                        : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                    }`}>
                    <span>Auto-Target Assist</span>
                    <span className="px-2 py-0.5 rounded bg-[#111827]/70 text-[#F7F0E4]">
                      {assistOn ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <GameButton
                    variant="sorrow"
                    icon="guide"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="w-full text-xs">
                    <span>Open Interactive Combat Guide (8 Lessons)</span>
                  </GameButton>
                </>
              )}

              {settingsTab === 'ACCESSIBILITY' && (
                <div className="space-y-2">
                  <button
                    type="button"
                    aria-pressed={reducedMotion}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setReducedMotion((m) => !m);
                    }}
                    className={`aura-btn rounded-md w-full min-h-[44px] px-3.5 border font-bold text-xs flex items-center justify-between ${
                      reducedMotion
                        ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                        : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                    }`}>
                    <span>Reduced Interface Motion</span>
                    <span className="px-2 py-0.5 rounded bg-[#111827]/70 text-[#F7F0E4]">
                      {reducedMotion ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={reducedFlashing}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setReducedFlashing((r) => !r);
                    }}
                    className={`aura-btn rounded-md w-full min-h-[44px] px-3.5 border font-bold text-xs flex items-center justify-between ${
                      reducedFlashing
                        ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                        : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                    }`}>
                    <span>Reduced Screen Flashing &amp; Bloom</span>
                    <span className="px-2 py-0.5 rounded bg-[#111827]/70 text-[#F7F0E4]">
                      {reducedFlashing ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={cameraShakeOn}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setCameraShakeOn((c) => !c);
                    }}
                    className={`aura-btn rounded-md w-full min-h-[44px] px-3.5 border font-bold text-xs flex items-center justify-between ${
                      cameraShakeOn
                        ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                        : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                    }`}>
                    <span>Camera Shake &amp; Impact Kick</span>
                    <span className="px-2 py-0.5 rounded bg-[#111827]/70 text-[#F7F0E4]">
                      {cameraShakeOn ? 'ON' : 'OFF'}
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={stuckHintsEnabled}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setStuckHintsEnabled((s) => !s);
                    }}
                    className={`aura-btn rounded-md w-full min-h-[44px] px-3.5 border font-bold text-xs flex items-center justify-between ${
                      stuckHintsEnabled
                        ? 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                        : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
                    }`}>
                    <span>Objective Direction Hints (&ldquo;Open Guide&rdquo;)</span>
                    <span className="px-2 py-0.5 rounded bg-[#111827]/70 text-[#F7F0E4]">
                      {stuckHintsEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}
            </div>

            <GameButton
              variant="primary"
              onClick={() => {
                gameAudio.playCrispClick();
                setIsSettingsOpen(false);
              }}
              className="w-full min-h-[46px] text-sm">
              <span>Done</span>
            </GameButton>
          </div>
        </MenuOverlay>
      </AuraPresence>

      {/* CLEAN PAUSE MENU OVERLAY (With Active-Mission Leave Confirmation) */}
      <AuraPresence
        open={
          isGameMenuOpen &&
          !isHowToPlayOpen &&
          !isLoadoutOpen &&
          !isMissionsOpen &&
          !isChronicleOpen &&
          !isArchivesOpen &&
          !isJournalOpen &&
          !isWardensOpen &&
          !isSettingsOpen
        }
        reducedMotion={reducedMotion}>
          <MenuOverlay tone="neutral" size="compact" zIndex={40}>
            <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center p-5 [@media(max-height:450px)]:p-3 gap-3 [@media(max-height:450px)]:gap-1.5">
              <div className="flex flex-col items-center gap-1.5">
                <div className="[@media(max-height:450px)]:hidden">
                  <FracturedEmblem size={32} reducedMotion={reducedMotion} />
                </div>
                <h2
                  style={{fontFamily: THEME.displayFont, color: THEME.convergenceGold}}
                  className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-black">
                  PAUSED
                </h2>
              </div>

              <GameButton
                variant="primary"
                icon="play"
                autoFocus
                onClick={() => {
                  gameAudio.playCrispClick();
                  setConfirmLeaveTarget(null);
                  setIsGameMenuOpen(false);
                }}
                className="w-full min-h-[48px] text-base">
                <span>Resume</span>
              </GameButton>

              {confirmLeaveTarget ? (
                <div className="aura-tab-content w-full rounded-md bg-[#111827] border border-[#ED535F] p-3.5 space-y-2.5 text-center">
                  <p className="text-xs text-[#F7F0E4] font-semibold leading-relaxed">
                    Leave this active mission? Shards already collected stay saved, but clear bonuses are forfeited.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <GameButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfirmLeaveTarget(null)}>
                      <span>Stay</span>
                    </GameButton>
                    <GameButton
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        const target = confirmLeaveTarget;
                        setConfirmLeaveTarget(null);
                        if (target === 'HQ') startRun(1, 0, 'HQ');
                        else quitToMenu();
                      }}>
                      <span>Confirm Leave</span>
                    </GameButton>
                  </div>
                </div>
              ) : (
                <div className="w-full grid grid-cols-2 gap-2 [@media(max-height:450px)]:gap-1.5">
                  <GameButton
                    variant="sorrow"
                    icon="guide"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsHowToPlayOpen(true);
                    }}
                    className="text-xs sm:text-sm">
                    <span>Controls</span>
                  </GameButton>
                  <GameButton
                    variant="secondary"
                    icon="settings"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setIsSettingsOpen(true);
                    }}
                    className="text-xs sm:text-sm">
                    <span>Settings</span>
                  </GameButton>
                  {activeMode !== 'HQ' && (
                    <GameButton
                      variant="secondary"
                      onClick={() => {
                        setIsGameMenuOpen(false);
                        if (activeMode === 'STORY') {
                          launchStoryChapter(
                            activeStoryChapterId,
                            activeStoryCheckpointId,
                            levelStartScoreRef.current,
                          );
                        } else if (activeMode === 'TRAINING_ARENA') {
                          startRun(1, 0, 'TRAINING_ARENA');
                        } else {
                          startRun(
                            gameStateRef.current.level,
                            levelStartScoreRef.current,
                          );
                        }
                      }}
                      className="text-xs sm:text-sm">
                      <span>
                        {activeMode === 'STORY'
                          ? 'Restart Checkpoint'
                          : activeMode === 'TRAINING_ARENA'
                            ? 'Reset Dojo'
                            : 'Restart Mission'}
                      </span>
                    </GameButton>
                  )}
                  <GameButton
                    variant="secondary"
                    selected={assistOn}
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setAssistOn((a) => !a);
                    }}
                    className="text-xs sm:text-sm">
                    <span>Assist: {assistOn ? 'On' : 'Off'}</span>
                  </GameButton>
                  {activeMode !== 'HQ' && (
                    <GameButton
                      variant="secondary"
                      icon="hq"
                      onClick={() => {
                        if (activeMode === 'TRAINING_ARENA') {
                          startRun(1, 0, 'HQ');
                        } else {
                          setConfirmLeaveTarget('HQ');
                        }
                      }}
                      className="text-xs sm:text-sm">
                      <span>Warden Haven</span>
                    </GameButton>
                  )}
                  <GameButton
                    variant="rage"
                    onClick={() => {
                      if (
                        activeMode === 'HQ' ||
                        activeMode === 'TRAINING_ARENA'
                      ) {
                        quitToMenu();
                      } else {
                        setConfirmLeaveTarget('MENU');
                      }
                    }}
                    className="text-xs sm:text-sm">
                    <span>Title Screen</span>
                  </GameButton>
                </div>
              )}
            </div>
          </MenuOverlay>
      </AuraPresence>

      {/* INTERACTIVE 8-LESSON COMBAT GUIDE & QUEST NAVIGATION MODAL */}
      <AuraPresence open={isHowToPlayOpen} reducedMotion={reducedMotion}>
        <InterfaceErrorBoundary
          label="Warden Guide"
          arenaTheme={arenaTheme}
          activeMode={activeMode}
          onClose={() => setIsHowToPlayOpen(false)}>
          <CombatGuideModalContainer
            isMobile={isMobile || showTouchControls}
            reducedMotion={reducedMotion || reducedFlashing}
            inGameplay={gameState.status === 'PLAYING'}
            activeMode={activeMode}
            menuStorySummary={{
              chapterTitle: menuStoryChapterDef.title,
              objectiveSummary: menuStoryCheckpointDef.objectiveSummary,
            }}
            completedLessons={progression.completedLessons ?? []}
            inDojo={activeMode === 'TRAINING_ARENA' && gameState.status === 'PLAYING'}
            onNavCommand={dispatchNavCommand}
            onPracticeLesson={(lessonId) => {
              setIsHowToPlayOpen(false);
              setIsGameMenuOpen(false);
              setIsSettingsOpen(false);
              setActiveLessonId(lessonId);
              if (activeMode !== 'TRAINING_ARENA' || gameState.status !== 'PLAYING') {
                startRun(1, 0, 'TRAINING_ARENA');
              }
            }}
            onMarkLessonComplete={handleMarkLessonComplete}
            onClose={() => setIsHowToPlayOpen(false)}
          />
        </InterfaceErrorBoundary>
      </AuraPresence>

      {/* GAME OVER SCREEN (Celestial Modern) */}
      {gameState.status === 'GAME_OVER' && (() => {
        const endHud = readLatestHud();
        return (
          <MenuOverlay tone="danger" size="compact" zIndex={45}>
            <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center p-5 [@media(max-height:450px)]:p-3 gap-3.5 [@media(max-height:450px)]:gap-2 border-[#ED535F]/75">
              <h2
                style={{fontFamily: THEME.displayFont, color: THEME.ragePrimary}}
                className="text-3xl sm:text-4xl [@media(max-height:450px)]:text-2xl leading-tight font-black text-center">
                FRACTURE COLLAPSED
              </h2>
              <div className="w-full rounded-md bg-[#111827] border border-[#4A5772]/55 p-3.5 text-xs space-y-2 [@media(max-height:450px)]:hidden">
                <div className="flex items-start gap-3">
                  <KaelAnimePortrait
                    personality={endHud.personality === 'SORROW' ? 'SORROW' : 'RAGE'}
                    mood={endHud.personality === 'SORROW' ? 'Grieving' : 'Protective'}
                    size={40}
                  />
                  <div className="text-[#F7F0E4] italic leading-relaxed">
                    {endHud.personality === 'SORROW'
                      ? `"${CONTEXTUAL_BARKS.SORROW_DEFEAT[0]}"`
                      : `"${CONTEXTUAL_BARKS.RAGE_DEFEAT[0]}"`}
                  </div>
                </div>
                {endHud.lastDefeatHint && (
                  <div className="text-[#62CADF] text-xs pt-2 border-t border-[#4A5772]/40 leading-relaxed">
                    {endHud.lastDefeatHint}
                  </div>
                )}
              </div>
              <p className="text-[#B4C0D2] text-xs sm:text-sm text-center">
                Combat:{' '}
                <strong style={{fontFamily: THEME.monoFont, color: THEME.ivory}}>
                  {endHud.combatScore.toLocaleString()}
                </strong>{' '}
                · Warden Score:{' '}
                <strong
                  style={{
                    fontFamily: THEME.monoFont,
                    color: THEME.convergenceGold,
                  }}>
                  {progression.wardenScore.toLocaleString()}
                </strong>{' '}
                · Dodges:{' '}
                <strong
                  style={{
                    fontFamily: THEME.monoFont,
                    color: THEME.sorrowPrimary,
                  }}>
                  {endHud.perfectDodges}
                </strong>
              </p>
              <div className="w-full grid grid-cols-1 [@media(max-height:450px)]:grid-cols-2 gap-2.5">
                <GameButton
                  variant="danger"
                  size="lg"
                  icon="dodge"
                  autoFocus
                  testId="start-button"
                  onClick={initGame}
                  className="w-full uppercase tracking-wider">
                  <span>Try Again</span>
                </GameButton>
                <GameButton
                  variant="secondary"
                  size="md"
                  icon="hq"
                  onClick={() => startRun(1, 0, 'HQ')}
                  className="w-full">
                  <span>Return Home</span>
                </GameButton>
              </div>
            </div>
          </MenuOverlay>
        );
      })()}

      {/* VICTORY / MISSION RESULTS SCREEN */}
      {gameState.status === 'VICTORY' && (() => {
        const endHud = readLatestHud();
        return (
          <InterfaceErrorBoundary
            label="Mission Results"
            arenaTheme={arenaTheme}
            activeMode={activeMode}
            onClose={quitToMenu}>
            <MissionResultsModal
              activeMode={activeMode}
              activeStoryChapterId={activeStoryChapterId}
              isStoryReplayRun={isStoryReplayRun}
              arenaTheme={arenaTheme}
              dailyDateKey={activeDailyDateKeyRef.current}
              score={endHud.combatScore}
              damageDealt={endHud.damageDealt}
              perfectDodges={endHud.perfectDodges}
              personality={endHud.personality}
              progression={progression}
              runEarned={runEarned}
              runWardenAwards={runWardenAwards}
              runAlreadyClaimed={runAlreadyClaimed}
              runRecords={runRecords}
              recentUnlocks={recentUnlocks}
              recentMemories={recentMemories}
              reducedMotion={reducedMotion}
              reducedFlashing={reducedFlashing}
              onReturnHome={() => startRun(1, 0, 'HQ')}
              onReplayMission={() => {
                if (activeMode === 'STORY') {
                  const curStoryDef = getStoryChapterDef(activeStoryChapterId);
                  launchStoryChapter(
                    curStoryDef.id,
                    curStoryDef.checkpoints[0].id,
                    0,
                  );
                } else {
                  startRun(1, 0, activeMode);
                }
              }}
              onLaunchNextChapter={(chId, cpId) =>
                launchStoryChapter(chId, cpId, 0)
              }
              onEnterEpilogue={() => {
                setHqEpilogueActive(true);
                startRun(1, 0, 'HQ');
              }}
            />
          </InterfaceErrorBoundary>
        );
      })()}
    </div>
  );
}
