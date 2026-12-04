import {useRef, useSyncExternalStore} from 'react';
import {getConfig} from '../constants';
import type {HudSnapshot} from '../types';

export const INITIAL_HUD_STATE: HudSnapshot = {
  hp: getConfig('maxHealth'),
  maxHp: getConfig('maxHealth'),
  fury: 30,
  resolve: 25,
  resonance: 20,
  emotionalBalance: 0,
  personality: 'RAGE',
  weapon: 'KATANA',
  convergenceLeft: 0,
  frenzyLeft: 0,
  sanctuaryLeft: 0,
  soulEchoLeft: 0,
  soulEchoMode: null,
  soulEchoCd: 0,
  soulEchoMaxCd: 2.2,
  dashCd: 0,
  dashMaxCd: 2.1,
  heavyCd: 0,
  heavyMaxCd: 3.0,
  specialCd: 0,
  specialMaxCd: 4.6,
  ultCd: 0,
  ultMaxCd: 11.0,
  switchCd: 0,
  xp: 0,
  xpToNext: 100,
  charLevel: 1,
  upgradePoints: 0,
  attackTier: 1,
  abilityTier: 1,
  vitalityTier: 1,
  mode: 'STORY',
  missionStage: 'ROOFTOP_OVERLOOK',
  objectiveText: 'Survey Lantern Crossing',
  subObjectiveText: '',
  civiliansRescued: 0,
  civiliansTotal: 0,
  shelterHp: 320,
  shelterMaxHp: 320,
  modeTimer: 180,
  controlPlayerScore: 0,
  controlEnemyScore: 0,
  abyssRoom: 1,
  abyssTotalRooms: 4,
  abyssChoiceOpen: false,
  abyssChoices: [],
  activeAbyssUpgrades: [],
  expeditionRiskOffer: false,
  expeditionAnomalyLabel: '',
  activeRealm: 'WRATH',
  bossActive: false,
  bossName: 'THE SHATTERED SERAPH',
  bossHp: 0,
  bossMaxHp: 1450,
  bossArmor: 0,
  bossMaxArmor: 260,
  bossPhase: 1,
  bossVulnerable: false,
  carryingCore: false,
  mirrorPersonality: 'RAGE',
  outbreakWave: 1,
  riftGateIdx: 0,
  dialogueSpeaker: null,
  dialogueMood: '',
  dialogueText: '',
  cinematicActive: true,
  cinematicLetterbox: true,
  cinematicTitle: 'When The World Broke',
  cinematicProgress: 0,
  cinematicBeat: 'NONE',
  nearInteractLabel: null,
  nearInteractKind: null,
  enemiesRemaining: 0,
  comboCount: 0,
  comboMult: 1,
  resonanceChain: 0,
  perfectDodges: 0,
  counterReadyLeft: 0,
  heavyChargeRatio: 0,
  heavyMaxReady: false,
  activeAbilityId: null,
  activeAbilityPhase: 0,
  activeAbilityReleased: false,
  combatScore: 0,
  damageDealt: 0,
  combatHint: '',
  combatCallout: '',
  combatCalloutAccent: '#DDBB79',
  lastDefeatHint: '',
  impactFlashKind: 'NONE',
  objectiveAngleDeg: null,
  objectiveDistM: 0,
  objectiveLabel: '',
  objectiveIcon: 'mission',
  objectiveInstruction: '',
  optionalDiscoveryLabel: '',
  optionalDiscoveryDistM: 0,
  optionalDiscoveryIcon: 'fragment',
  playerX: 0,
  playerZ: 14,
  playerRotY: 0,
  objectivePos: null,
  bossPos: null,
  nearbyEncounters: [],
  visitedLandmarks: ['ARRIVAL_GATE'],
  discoveredShrines: [],
  currentLandmarkName: '',
  extractionActive: false,
  onboardingStep: 0,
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
  switchUnlocked: false,
  hqStationPrompt: null,
  hqZoneName: 'Central Plaza',
  hqInTrainingZone: false,
  navGuidance: {
    missionName: 'Chapter 1 · When The World Broke',
    objectiveTitle: 'Survey Lantern Crossing',
    progressLabel: null,
    nextAction: 'Follow your current objective.',
    objectiveType: 'WAIT',
    controlHint: 'W A S D / Stick to Move',
    destinationLabel: null,
    targetPos: null,
    routeEndpointPos: null,
    routePoints: Object.freeze([]),
    targetKey: 'init',
    distanceM: null,
    reachable: false,
    routeStatus: 'NO_DESTINATION',
    routeNote: '',
    canShowTrail: false,
    trailActive: false,
    isOptionalRoute: false,
    optionalTargetLabel: null,
    optionalTip: null,
    hqTargetId: 'MISSIONS',
  },
  stuckHintVisible: false,
};

Object.freeze(INITIAL_HUD_STATE.navGuidance.routePoints);
Object.freeze(INITIAL_HUD_STATE.navGuidance);
Object.freeze(INITIAL_HUD_STATE.tutorialFlags);
Object.freeze(INITIAL_HUD_STATE.visitedLandmarks);
Object.freeze(INITIAL_HUD_STATE.discoveredShrines);
Object.freeze(INITIAL_HUD_STATE.activeAbyssUpgrades);
Object.freeze(INITIAL_HUD_STATE.abyssChoices);
if (INITIAL_HUD_STATE.nearbyEncounters) {
  Object.freeze(INITIAL_HUD_STATE.nearbyEncounters);
}
Object.freeze(INITIAL_HUD_STATE);

type Listener = () => void;

export function shallowEqualObject<T extends Record<string, unknown>>(
  a: T,
  b: T,
): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (let i = 0; i < keysA.length; i++) {
    const k = keysA[i];
    if (!Object.prototype.hasOwnProperty.call(b, k)) return false;
    if (!Object.is(a[k], b[k])) return false;
  }
  return true;
}

function freezePublishedHud(snap: HudSnapshot): HudSnapshot {
  if (Object.isFrozen(snap)) return snap;
  if (snap.navGuidance && !Object.isFrozen(snap.navGuidance)) {
    if (snap.navGuidance.targetPos && !Object.isFrozen(snap.navGuidance.targetPos)) {
      Object.freeze(snap.navGuidance.targetPos);
    }
    if (
      snap.navGuidance.routeEndpointPos &&
      !Object.isFrozen(snap.navGuidance.routeEndpointPos)
    ) {
      Object.freeze(snap.navGuidance.routeEndpointPos);
    }
    if (snap.navGuidance.routePoints && !Object.isFrozen(snap.navGuidance.routePoints)) {
      Object.freeze(snap.navGuidance.routePoints);
    }
    Object.freeze(snap.navGuidance);
  }
  if (snap.objectivePos && !Object.isFrozen(snap.objectivePos)) {
    Object.freeze(snap.objectivePos);
  }
  if (snap.bossPos && !Object.isFrozen(snap.bossPos)) {
    Object.freeze(snap.bossPos);
  }
  if (snap.visitedLandmarks && !Object.isFrozen(snap.visitedLandmarks)) {
    Object.freeze(snap.visitedLandmarks);
  }
  if (snap.discoveredShrines && !Object.isFrozen(snap.discoveredShrines)) {
    Object.freeze(snap.discoveredShrines);
  }
  if (snap.nearbyEncounters && !Object.isFrozen(snap.nearbyEncounters)) {
    Object.freeze(snap.nearbyEncounters);
  }
  if (snap.tutorialFlags && !Object.isFrozen(snap.tutorialFlags)) {
    Object.freeze(snap.tutorialFlags);
  }
  return Object.freeze(snap);
}

export class HudStore {
  private snapshot: HudSnapshot = INITIAL_HUD_STATE;
  private listeners = new Set<Listener>();

  getSnapshot = (): HudSnapshot => this.snapshot;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  publish(next: HudSnapshot): void {
    if (Object.is(this.snapshot, next)) return;
    this.snapshot = freezePublishedHud(next);
    this.listeners.forEach((l) => l());
  }

  reset(): void {
    if (Object.is(this.snapshot, INITIAL_HUD_STATE)) return;
    this.snapshot = INITIAL_HUD_STATE;
    this.listeners.forEach((l) => l());
  }
}

export const hudStore = new HudStore();

/**
 * Subscribe cleanly to an arbitrary derived HUD slice without re-rendering parent trees.
 * Caches both source snapshot identity and derived value so repeated `getSnapshot` reads
 * during React rendering ALWAYS return a referentially stable snapshot (eliminating #185 loops).
 */
export function useHudSelector<T>(
  selector: (hud: HudSnapshot) => T,
  isEqual: (a: T, b: T) => boolean = Object.is,
): T {
  const cachedRef = useRef<{
    initialized: boolean;
    source: HudSnapshot | null;
    selectorFn: ((hud: HudSnapshot) => T) | null;
    value: T;
  }>({
    initialized: false,
    source: null,
    selectorFn: null,
    value: undefined as unknown as T,
  });

  const selectorRef = useRef(selector);
  selectorRef.current = selector;
  const isEqualRef = useRef(isEqual);
  isEqualRef.current = isEqual;

  const getDerivedSnapshot = useRef(() => {
    const source = hudStore.getSnapshot();
    const cur = cachedRef.current;
    if (cur.initialized && Object.is(cur.source, source) && cur.selectorFn === selectorRef.current) {
      return cur.value;
    }
    const nextVal = selectorRef.current(source);
    if (!cur.initialized) {
      cur.initialized = true;
      cur.source = source;
      cur.selectorFn = selectorRef.current;
      cur.value = nextVal;
      return nextVal;
    }
    cur.source = source;
    cur.selectorFn = selectorRef.current;
    if (isEqualRef.current(cur.value, nextVal)) {
      return cur.value;
    }
    cur.value = nextVal;
    return nextVal;
  }).current;

  return useSyncExternalStore(hudStore.subscribe, getDerivedSnapshot);
}
