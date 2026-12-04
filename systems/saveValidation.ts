import {DEFAULT_PROGRESSION, getConfig, LEGACY_CURRENCY_CONVERSION} from '../constants';
import {
  BOUNTY_CATALOG,
  type BountyDef,
  type BountyEventType,
  ECHO_IMPRINTS_DATA,
  ENEMY_ARCHETYPES,
  GRATITUDE_JOURNAL_ENTRIES,
  HQ_RECONSTRUCTION_PROJECTS,
  MEMORY_FRAGMENTS_DATA,
  OUTFITS,
  TECHNIQUES,
  WEAPON_ORDER,
  WEAPONS,
} from '../data/gameData';
import {migrateStoryCampaignState} from '../data/storyCampaign';
import {
  sanitizeAndReconstructWardenScore,
  WARDEN_SCORE_SCHEMA_VERSION,
} from './wardenScore';
import type {
  BountyProgress,
  DifficultyTier,
  EchoImprintId,
  EnemyKind,
  GameMode,
  HqUpgradeId,
  JournalEntryId,
  MaxFpsCap,
  MemoryFragmentId,
  PlayerProgression,
  QualityPreference,
  TargetFpsPreference,
  TechniqueId,
  WeaponId,
  WeaponProgress,
} from '../types';

export interface SavedUserSettings {
  musicVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  assistOn: boolean;
  cameraShakeOn: boolean;
  reducedFlashing: boolean;
  reducedMotion: boolean;
  stuckHintsEnabled: boolean;
  menuPanelCollapsed: boolean;
  sensitivity: number;
  quality: QualityPreference;
  targetFps: TargetFpsPreference;
  maxFps: MaxFpsCap;
}

const VALID_WEAPON_SET = new Set<string>(WEAPON_ORDER);
const VALID_FRAGMENT_SET = new Set<string>(
  MEMORY_FRAGMENTS_DATA.map((f) => f.id),
);
const VALID_IMPRINT_SET = new Set<string>(ECHO_IMPRINTS_DATA.map((i) => i.id));
const VALID_TECH_SET = new Set<string>(TECHNIQUES.map((t) => t.id));
const VALID_JOURNAL_SET = new Set<string>(
  GRATITUDE_JOURNAL_ENTRIES.map((j) => j.id),
);
const VALID_HQ_UPGRADE_SET = new Set<string>(
  HQ_RECONSTRUCTION_PROJECTS.map((h) => h.id),
);
const VALID_OUTFIT_SET = new Set<string>(OUTFITS.map((o) => o.id));
const VALID_ENEMY_SET = new Set<string>(Object.keys(ENEMY_ARCHETYPES));
const VALID_BOUNTY_MAP = new Map<string, BountyDef>(
  BOUNTY_CATALOG.map((b) => [b.id, b]),
);
const VALID_GAME_MODE_SET = new Set<string>([
  'FRACTURE_EXPEDITION',
  'DAILY_CHALLENGE',
  'STORY',
  'HQ',
  'TRAINING_ARENA',
  'ECHO_HUNT',
  'TITAN_RAID',
  'FRACTURE_CONTROL',
  'THE_ABYSS',
  'CORE_RUN',
  'ECHO_OUTBREAK',
  'RIFT_RUSH',
  'LAST_HOPE',
  'MIRROR_DUEL',
  'WARDEN_CLASH',
]);
const VALID_RANK_SET = new Set<string>(['S', 'A', 'B', 'C']);

function finiteInt(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, Math.round(raw)));
}

function finiteFloat(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, raw));
}

function validBool(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}

export function getDefaultSavedSettings(): SavedUserSettings {
  return {
    musicVolume: getConfig('defaultMusicVolume'),
    sfxVolume: getConfig('defaultSfxVolume'),
    ambienceVolume: 0.55,
    assistOn: false,
    cameraShakeOn: true,
    reducedFlashing: false,
    reducedMotion: false,
    stuckHintsEnabled: true,
    menuPanelCollapsed: false,
    sensitivity: 1.0,
    quality: 'AUTO',
    targetFps: 'AUTO',
    maxFps: 'UNLIMITED',
  };
}

/**
 * Validates and individually repairs malformed fields in saved user settings
 * without discarding other valid preferences.
 */
export function sanitizeSavedSettings(rawInput: unknown): SavedUserSettings {
  const defaults = getDefaultSavedSettings();
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return defaults;
  }
  const p = rawInput as Record<string, unknown>;
  const quality: QualityPreference =
    p.quality === 'AUTO' ||
    p.quality === 'LOW' ||
    p.quality === 'MEDIUM' ||
    p.quality === 'HIGH'
      ? p.quality
      : defaults.quality;
  const targetFps: TargetFpsPreference =
    p.targetFps === 'AUTO' || p.targetFps === 30 || p.targetFps === 60
      ? p.targetFps
      : defaults.targetFps;
  const maxFps: MaxFpsCap =
    p.maxFps === 'UNLIMITED' || p.maxFps === 30 || p.maxFps === 60
      ? p.maxFps
      : defaults.maxFps;

  return {
    musicVolume: finiteFloat(p.musicVolume, defaults.musicVolume, 0, 1),
    sfxVolume: finiteFloat(p.sfxVolume, defaults.sfxVolume, 0, 1),
    ambienceVolume: finiteFloat(p.ambienceVolume, defaults.ambienceVolume, 0, 1),
    assistOn: validBool(p.assistOn, defaults.assistOn),
    cameraShakeOn: validBool(p.cameraShakeOn, defaults.cameraShakeOn),
    reducedFlashing: validBool(p.reducedFlashing, defaults.reducedFlashing),
    reducedMotion: validBool(p.reducedMotion, defaults.reducedMotion),
    stuckHintsEnabled: validBool(p.stuckHintsEnabled, defaults.stuckHintsEnabled),
    menuPanelCollapsed: validBool(
      p.menuPanelCollapsed,
      defaults.menuPanelCollapsed,
    ),
    sensitivity: finiteFloat(p.sensitivity, defaults.sensitivity, 0.5, 2.0),
    quality,
    targetFps,
    maxFps,
  };
}

export function sanitizeDifficulty(
  raw: unknown,
  fallback: DifficultyTier = 'NORMAL',
): DifficultyTier {
  return raw === 'NORMAL' || raw === 'HARD' || raw === 'NIGHTMARE'
    ? raw
    : fallback;
}

/**
 * Validates all progression fields against current game registries, clamps numeric ranges,
 * rejects non-finite values, repairs malformed fields individually without wiping valid saves,
 * and preserves idempotent legacy currency migration.
 */
export function sanitizeSavedProgression(
  rawInput: unknown,
  options?: {hostAuthorizedLevel?: number},
): {
  progression: PlayerProgression;
  needsPersist: boolean;
} {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return {progression: DEFAULT_PROGRESSION, needsPersist: false};
  }
  const parsed = rawInput as Partial<PlayerProgression> & Record<string, unknown>;
  const alreadyMigrated = parsed.currencyMigrationV1 === true;

  const legacyCores = alreadyMigrated
    ? 0
    : finiteInt(parsed.fractureCores, 0, 0, 100000);
  const legacyEssence = alreadyMigrated
    ? 0
    : finiteInt(parsed.abyssalEssence, 0, 0, 100000);
  const convertedBonus =
    legacyCores * LEGACY_CURRENCY_CONVERSION.SHARDS_PER_CORE +
    legacyEssence * LEGACY_CURRENCY_CONVERSION.SHARDS_PER_ESSENCE;

  const baseShards = finiteInt(
    parsed.echoShards,
    DEFAULT_PROGRESSION.echoShards,
    0,
    999_999_999,
  );

  // Weapons registry validation
  const rawWeapons =
    parsed.weapons && typeof parsed.weapons === 'object' && !Array.isArray(parsed.weapons)
      ? (parsed.weapons as Record<string, unknown>)
      : {};
  const weapons = {} as Record<WeaponId, WeaponProgress>;
  for (const wId of WEAPON_ORDER) {
    const defW = DEFAULT_PROGRESSION.weapons[wId];
    const rw = rawWeapons[wId];
    if (rw && typeof rw === 'object' && !Array.isArray(rw)) {
      const rwObj = rw as Record<string, unknown>;
      const rank = finiteInt(rwObj.masteryRank, defW.masteryRank, 1, 5);
      weapons[wId] = {
        unlocked: wId === 'KATANA' ? true : validBool(rwObj.unlocked, defW.unlocked),
        level: finiteInt(rwObj.level, defW.level, 1, 10),
        masteryXp: finiteInt(rwObj.masteryXp, defW.masteryXp, 0, 5000),
        masteryRank: rank,
      };
    } else {
      weapons[wId] = {...defW};
    }
  }

  const candidateWeapon =
    typeof parsed.equippedWeapon === 'string' &&
    VALID_WEAPON_SET.has(parsed.equippedWeapon) &&
    weapons[parsed.equippedWeapon as WeaponId]?.unlocked
      ? (parsed.equippedWeapon as WeaponId)
      : 'KATANA';

  // Fragments
  const rawUnlockedFrags = Array.isArray(parsed.unlockedFragments)
    ? parsed.unlockedFragments.filter(
        (id): id is MemoryFragmentId =>
          typeof id === 'string' && VALID_FRAGMENT_SET.has(id),
      )
    : DEFAULT_PROGRESSION.unlockedFragments;
  const unlockedFragments = Array.from(
    new Set<MemoryFragmentId>(
      rawUnlockedFrags.length > 0
        ? rawUnlockedFrags
        : DEFAULT_PROGRESSION.unlockedFragments,
    ),
  );
  const rawEqFrags = Array.isArray(parsed.equippedFragments)
    ? parsed.equippedFragments
    : DEFAULT_PROGRESSION.equippedFragments;
  const fragSlot0 =
    typeof rawEqFrags[0] === 'string' &&
    VALID_FRAGMENT_SET.has(rawEqFrags[0]) &&
    unlockedFragments.includes(rawEqFrags[0] as MemoryFragmentId)
      ? (rawEqFrags[0] as MemoryFragmentId)
      : null;
  const fragSlot1 =
    typeof rawEqFrags[1] === 'string' &&
    VALID_FRAGMENT_SET.has(rawEqFrags[1]) &&
    unlockedFragments.includes(rawEqFrags[1] as MemoryFragmentId) &&
    rawEqFrags[1] !== fragSlot0
      ? (rawEqFrags[1] as MemoryFragmentId)
      : null;
  const equippedFragments: [MemoryFragmentId | null, MemoryFragmentId | null] = [
    fragSlot0,
    fragSlot1,
  ];

  // Imprints
  const unlockedImprints = Array.from(
    new Set<EchoImprintId>(
      Array.isArray(parsed.unlockedImprints)
        ? parsed.unlockedImprints.filter(
            (id): id is EchoImprintId =>
              typeof id === 'string' && VALID_IMPRINT_SET.has(id),
          )
        : DEFAULT_PROGRESSION.unlockedImprints,
    ),
  );
  const rawEqImps = Array.isArray(parsed.equippedImprints)
    ? parsed.equippedImprints
    : DEFAULT_PROGRESSION.equippedImprints;
  const impSlot0 =
    typeof rawEqImps[0] === 'string' &&
    VALID_IMPRINT_SET.has(rawEqImps[0]) &&
    unlockedImprints.includes(rawEqImps[0] as EchoImprintId)
      ? (rawEqImps[0] as EchoImprintId)
      : null;
  const impSlot1 =
    typeof rawEqImps[1] === 'string' &&
    VALID_IMPRINT_SET.has(rawEqImps[1]) &&
    unlockedImprints.includes(rawEqImps[1] as EchoImprintId) &&
    rawEqImps[1] !== impSlot0
      ? (rawEqImps[1] as EchoImprintId)
      : null;
  const equippedImprints: [EchoImprintId | null, EchoImprintId | null] = [
    impSlot0,
    impSlot1,
  ];

  // Techniques, Journal, HQ Upgrades, Outfits, Lessons
  const unlockedTechniques = Array.from(
    new Set<TechniqueId>(
      Array.isArray(parsed.unlockedTechniques)
        ? parsed.unlockedTechniques.filter(
            (id): id is TechniqueId =>
              typeof id === 'string' && VALID_TECH_SET.has(id),
          )
        : DEFAULT_PROGRESSION.unlockedTechniques,
    ),
  );

  const unlockedJournalEntries = Array.from(
    new Set<JournalEntryId>([
      'THE_FIRST_RAIN',
      ...(Array.isArray(parsed.unlockedJournalEntries)
        ? parsed.unlockedJournalEntries.filter(
            (id): id is JournalEntryId =>
              typeof id === 'string' && VALID_JOURNAL_SET.has(id),
          )
        : []),
    ]),
  );

  const hqUpgrades = Array.from(
    new Set<HqUpgradeId>(
      Array.isArray(parsed.hqUpgrades)
        ? parsed.hqUpgrades.filter(
            (id): id is HqUpgradeId =>
              typeof id === 'string' && VALID_HQ_UPGRADE_SET.has(id),
          )
        : DEFAULT_PROGRESSION.hqUpgrades,
    ),
  );

  const unlockedOutfits = Array.from(
    new Set<PlayerProgression['outfitAccent']>([
      'CLASSIC',
      ...(Array.isArray(parsed.unlockedOutfits)
        ? parsed.unlockedOutfits.filter(
            (id): id is PlayerProgression['outfitAccent'] =>
              typeof id === 'string' && VALID_OUTFIT_SET.has(id),
          )
        : []),
      ...(typeof parsed.outfitAccent === 'string' &&
      VALID_OUTFIT_SET.has(parsed.outfitAccent)
        ? [parsed.outfitAccent as PlayerProgression['outfitAccent']]
        : []),
    ]),
  );
  const outfitAccent: PlayerProgression['outfitAccent'] =
    typeof parsed.outfitAccent === 'string' &&
    VALID_OUTFIT_SET.has(parsed.outfitAccent) &&
    unlockedOutfits.includes(parsed.outfitAccent as PlayerProgression['outfitAccent'])
      ? (parsed.outfitAccent as PlayerProgression['outfitAccent'])
      : 'CLASSIC';

  const completedLessons = Array.from(
    new Set<number>(
      Array.isArray(parsed.completedLessons)
        ? parsed.completedLessons
            .filter(
              (n): n is number =>
                typeof n === 'number' && Number.isFinite(n) && n >= 1 && n <= 8,
            )
            .map((n) => Math.round(n))
        : [],
    ),
  );

  // Monster Kills
  const monsterKills: Partial<Record<EnemyKind, number>> = {};
  if (
    parsed.monsterKills &&
    typeof parsed.monsterKills === 'object' &&
    !Array.isArray(parsed.monsterKills)
  ) {
    for (const [k, v] of Object.entries(parsed.monsterKills)) {
      if (VALID_ENEMY_SET.has(k)) {
        const cleanVal = finiteInt(v, 0, 0, 999_999);
        if (cleanVal > 0) monsterKills[k as EnemyKind] = cleanVal;
      }
    }
  }

  // Active Bounties
  const seenBounties = new Set<string>();
  const activeBounties: BountyProgress[] = [];
  if (Array.isArray(parsed.activeBounties)) {
    for (const bp of parsed.activeBounties) {
      if (!bp || typeof bp !== 'object') continue;
      const bObj = bp as unknown as Record<string, unknown>;
      const id = bObj.id;
      if (typeof id !== 'string' || seenBounties.has(id)) continue;
      const def = VALID_BOUNTY_MAP.get(id);
      if (!def) continue;
      seenBounties.add(id);
      activeBounties.push({
        id,
        progress: finiteInt(bObj.progress, 0, 0, Math.max(0, def.target - 1)),
      });
    }
  }
  const finalBounties =
    activeBounties.length > 0
      ? activeBounties
      : DEFAULT_PROGRESSION.activeBounties.map((b) => ({...b}));

  // Mission Ranks
  const missionRanks: Partial<Record<GameMode, 'S' | 'A' | 'B' | 'C'>> = {};
  if (
    parsed.missionRanks &&
    typeof parsed.missionRanks === 'object' &&
    !Array.isArray(parsed.missionRanks)
  ) {
    for (const [mk, mv] of Object.entries(parsed.missionRanks)) {
      if (
        VALID_GAME_MODE_SET.has(mk) &&
        typeof mv === 'string' &&
        VALID_RANK_SET.has(mv)
      ) {
        missionRanks[mk as GameMode] = mv as 'S' | 'A' | 'B' | 'C';
      }
    }
  }

  const dailyBestTimeSec =
    typeof parsed.dailyBestTimeSec === 'number' &&
    Number.isFinite(parsed.dailyBestTimeSec) &&
    parsed.dailyBestTimeSec > 0
      ? Math.round(parsed.dailyBestTimeSec)
      : null;

  const accountLevel = finiteInt(
    parsed.accountLevel,
    DEFAULT_PROGRESSION.accountLevel,
    1,
    999,
  );
  const maxXpForLevel = accountLevel * 120 - 1;
  const accountXp = finiteInt(
    parsed.accountXp,
    DEFAULT_PROGRESSION.accountXp,
    0,
    Math.max(0, maxXpForLevel),
  );

  const sanitizedStory = migrateStoryCampaignState(
    parsed,
    options?.hostAuthorizedLevel ?? 1,
  );

  const baseProg: PlayerProgression = {
    wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
    wardenScore: 0,
    accountLevel,
    accountXp,
    echoShards: Math.min(999_999_999, baseShards + convertedBonus),
    fractureCores: 0,
    abyssalEssence: 0,
    currencyMigrationV1: true,
    weapons,
    equippedWeapon: candidateWeapon,
    equippedFragments,
    unlockedFragments,
    equippedImprints,
    unlockedImprints,
    monsterKills,
    hqUpgrades,
    unlockedJournalEntries,
    unlockedTechniques,
    activeBounties: finalBounties,
    bountiesCompleted: finiteInt(parsed.bountiesCompleted, 0, 0, 999_999),
    storyCleared:
      validBool(parsed.storyCleared, false) ||
      sanitizedStory.completedChapters.includes('CH1_WORLD_BROKE'),
    storyCampaign: sanitizedStory,
    mourningKingDefeated:
      validBool(parsed.mourningKingDefeated, false) ||
      sanitizedStory.completedChapters.includes('CH1_WORLD_BROKE') ||
      sanitizedStory.completedChapters.includes('CH6_CONVERGENCE'),
    bestScore: finiteInt(parsed.bestScore, 0, 0, 999_999_999),
    dailyBestScore: finiteInt(parsed.dailyBestScore, 0, 0, 999_999_999),
    dailyBestTimeSec,
    dailyLastDate:
      typeof parsed.dailyLastDate === 'string' ? parsed.dailyLastDate : '',
    missionsCompleted: finiteInt(parsed.missionsCompleted, 0, 0, 999_999),
    missionRanks,
    outfitAccent,
    unlockedOutfits,
    completedLessons,
  };

  // Reconstruct and validate versioned Warden Score exclusively from verifiable achievements
  // (never importing unvalidated legacy bestScore values!)
  const {wardenScore, wardenScoreLedger} = sanitizeAndReconstructWardenScore(
    baseProg,
    parsed.wardenScoreLedger,
  );
  const scoreSchemaChanged =
    parsed.wardenScoreSchemaVersion !== WARDEN_SCORE_SCHEMA_VERSION ||
    parsed.wardenScore !== wardenScore;

  let importedRecovery: PlayerProgression['importedRecovery'] | undefined;
  const rawImp = parsed.importedRecovery;
  if (rawImp && typeof rawImp === 'object' && !Array.isArray(rawImp)) {
    const rImp = rawImp as Record<string, unknown>;
    const baseline = finiteInt(
      rImp.unverifiedWardenScoreBaseline,
      0,
      0,
      wardenScore,
    );
    if (baseline > 0) {
      importedRecovery = {
        importedAtIso:
          typeof rImp.importedAtIso === 'string' &&
          rImp.importedAtIso.length >= 10
            ? rImp.importedAtIso
            : new Date().toISOString(),
        unverifiedWardenScoreBaseline: baseline,
      };
    }
  }

  const migrated: PlayerProgression = {
    ...baseProg,
    wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
    wardenScore,
    wardenScoreLedger,
    ...(importedRecovery ? {importedRecovery} : {}),
  };

  return {
    progression: migrated,
    needsPersist: !alreadyMigrated || scoreSchemaChanged,
  };
}

// ============================================================================
// AUTHORITATIVE LOCALSTORAGE IDENTITY, DIAGNOSTICS & SAFE RECOVERY
// ============================================================================

export const BASE_PROGRESSION_STORAGE_KEY = 'fractured_progression_v2';
export const SETTINGS_STORAGE_KEY = 'fractured_settings_v1';

export type SaveReadStatus =
  | 'NEW_PLAYER'
  | 'LOADED_VALID'
  | 'REPAIRED_PARTIAL'
  | 'CORRUPTED'
  | 'STORAGE_INACCESSIBLE';

export type UserSavePersistenceStatus =
  | 'PREVIOUS_SESSION_RECOVERED'
  | 'SAVED_IN_CURRENT_SESSION'
  | 'CROSS_SESSION_UNVERIFIED'
  | 'PERSISTENT_STORAGE_UNAVAILABLE';

export interface PlayerIdentitySnapshot {
  rawPresent: boolean;
  isDefaultHost: boolean;
  maskedId: string;
  storageKey: string;
}

export interface StoragePersistenceTelemetry {
  activeStorageKey: string;
  initialStorageKey: string;
  activeKeyExists: boolean;
  payloadSizeBytes: number;
  readStatus: SaveReadStatus;
  userSaveStatus: UserSavePersistenceStatus;
  userSaveStatusLabel: string;
  recoveredFromPreviousSession: boolean;
  savedInCurrentSession: boolean;
  sessionBootId: string;
  recoveredBootId: string | null;
  recoveredOrigin: string | null;
  recoveredAtIso: string | null;
  writeProtected: boolean;
  lastSuccessfulSaveIso: string | null;
  lastSaveError: string | null;
  lastLoadError: string | null;
  initialIdentity: PlayerIdentitySnapshot;
  currentIdentity: PlayerIdentitySnapshot;
  identityStable: boolean;
  legacyMigratedFromBase: boolean;
}

const SESSION_SAVE_BOOT_ID = `saveboot_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

function computeUserSaveStatus(t: {
  readStatus: SaveReadStatus;
  recoveredFromPreviousSession: boolean;
  savedInCurrentSession: boolean;
  lastSaveError: string | null;
}): {status: UserSavePersistenceStatus; label: string} {
  if (
    t.readStatus === 'STORAGE_INACCESSIBLE' ||
    t.readStatus === 'CORRUPTED' ||
    (t.lastSaveError !== null && !t.savedInCurrentSession && !t.recoveredFromPreviousSession)
  ) {
    return {
      status: 'PERSISTENT_STORAGE_UNAVAILABLE',
      label: 'Persistent storage unavailable',
    };
  }
  if (t.recoveredFromPreviousSession) {
    return {
      status: 'PREVIOUS_SESSION_RECOVERED',
      label: 'Previous session save recovered',
    };
  }
  if (t.savedInCurrentSession) {
    return {
      status: 'SAVED_IN_CURRENT_SESSION',
      label: 'Saved in current session (cross-session unverified)',
    };
  }
  return {
    status: 'CROSS_SESSION_UNVERIFIED',
    label: 'Cross-session persistence unverified',
  };
}

function maskPlayerId(raw: string | null): string {
  if (!raw) return '(anonymous/host)';
  if (raw === 'player-1') return 'player-1 (host)';
  if (raw.length <= 4) return `id#${raw.length}ch`;
  return `${raw.slice(0, 2)}***${raw.slice(-2)}`;
}

function sanitizeStorageSuffix(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
}

export function resolveCurrentPlayerIdentity(
  playerIdOverride?: string | null,
): PlayerIdentitySnapshot {
  let rawPid: string | null = null;
  if (typeof playerIdOverride === 'string' && playerIdOverride.trim()) {
    rawPid = playerIdOverride.trim();
  } else if (typeof window !== 'undefined') {
    const winPid = (window as unknown as {__PLAYER_ID__?: unknown}).__PLAYER_ID__;
    if (typeof winPid === 'string' && winPid.trim().length > 0) {
      rawPid = winPid.trim();
    }
  }
  const isDefaultHost = !rawPid || rawPid === 'player-1';
  const storageKey = isDefaultHost
    ? BASE_PROGRESSION_STORAGE_KEY
    : `${BASE_PROGRESSION_STORAGE_KEY}_${sanitizeStorageSuffix(rawPid!)}`;
  return {
    rawPresent: rawPid !== null,
    isDefaultHost,
    maskedId: maskPlayerId(rawPid),
    storageKey,
  };
}

let _telemetry: StoragePersistenceTelemetry = (() => {
  const id = resolveCurrentPlayerIdentity();
  return {
    activeStorageKey: id.storageKey,
    initialStorageKey: id.storageKey,
    activeKeyExists: false,
    payloadSizeBytes: 0,
    readStatus: 'NEW_PLAYER',
    userSaveStatus: 'CROSS_SESSION_UNVERIFIED',
    userSaveStatusLabel: 'Cross-session persistence unverified',
    recoveredFromPreviousSession: false,
    savedInCurrentSession: false,
    sessionBootId: SESSION_SAVE_BOOT_ID,
    recoveredBootId: null,
    recoveredOrigin: null,
    recoveredAtIso: null,
    writeProtected: false,
    lastSuccessfulSaveIso: null,
    lastSaveError: null,
    lastLoadError: null,
    initialIdentity: id,
    currentIdentity: id,
    identityStable: true,
    legacyMigratedFromBase: false,
  };
})();

function refreshTelemetryStatusField(): void {
  const computed = computeUserSaveStatus(_telemetry);
  _telemetry.userSaveStatus = computed.status;
  _telemetry.userSaveStatusLabel = computed.label;
}

function getStorageSafe(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function utf8ByteLength(str: string): number {
  return str.length;
}

export function loadSavedProgressionWithDiagnostics(options?: {
  playerIdOverride?: string | null;
  resetSessionLock?: boolean;
  hostAuthorizedLevel?: number;
}): {
  progression: PlayerProgression;
  readStatus: SaveReadStatus;
  storageKey: string;
  needsPersist: boolean;
} {
  const id = resolveCurrentPlayerIdentity(options?.playerIdOverride);
  const storageKey =
    options?.resetSessionLock || !_telemetry.activeStorageKey
      ? id.storageKey
      : _telemetry.activeStorageKey;

  if (options?.resetSessionLock) {
    _telemetry.initialIdentity = id;
    _telemetry.initialStorageKey = id.storageKey;
    _telemetry.identityStable = true;
  }
  _telemetry.activeStorageKey = storageKey;
  _telemetry.currentIdentity = id;
  _telemetry.identityStable = _telemetry.initialStorageKey === id.storageKey;
  _telemetry.lastLoadError = null;
  _telemetry.legacyMigratedFromBase = false;

  _telemetry.recoveredFromPreviousSession = false;
  _telemetry.savedInCurrentSession = false;
  _telemetry.recoveredBootId = null;
  _telemetry.recoveredOrigin = null;
  _telemetry.recoveredAtIso = null;

  const ls = getStorageSafe();
  if (!ls) {
    _telemetry.readStatus = 'STORAGE_INACCESSIBLE';
    _telemetry.writeProtected = true;
    _telemetry.activeKeyExists = false;
    _telemetry.payloadSizeBytes = 0;
    _telemetry.lastLoadError = 'localStorage API is unavailable or blocked.';
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'STORAGE_INACCESSIBLE',
      storageKey,
      needsPersist: false,
    };
  }

  let raw: string | null = null;
  try {
    raw = ls.getItem(storageKey);
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    _telemetry.readStatus = 'STORAGE_INACCESSIBLE';
    _telemetry.writeProtected = true;
    _telemetry.activeKeyExists = false;
    _telemetry.payloadSizeBytes = 0;
    _telemetry.lastLoadError = msg;
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'STORAGE_INACCESSIBLE',
      storageKey,
      needsPersist: false,
    };
  }

  // Safe legacy migration: ONLY check base key when target key is missing AND
  // the session explicitly established ownership (default host player-1 or explicit owner tag matching id).
  if (raw === null && storageKey !== BASE_PROGRESSION_STORAGE_KEY && id.isDefaultHost) {
    try {
      const legacyRaw = ls.getItem(BASE_PROGRESSION_STORAGE_KEY);
      if (legacyRaw !== null) {
        raw = legacyRaw;
        _telemetry.legacyMigratedFromBase = true;
      }
    } catch {
      // ignore legacy read failure
    }
  }

  if (raw === null) {
    _telemetry.readStatus = 'NEW_PLAYER';
    _telemetry.writeProtected = false;
    _telemetry.activeKeyExists = false;
    _telemetry.payloadSizeBytes = 0;
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'NEW_PLAYER',
      storageKey,
      needsPersist: false,
    };
  }

  _telemetry.activeKeyExists = true;
  _telemetry.payloadSizeBytes = utf8ByteLength(raw);

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    _telemetry.readStatus = 'CORRUPTED';
    _telemetry.writeProtected = true;
    _telemetry.lastLoadError = `Corrupted save JSON (${msg}); auto-overwrite blocked to protect raw data.`;
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'CORRUPTED',
      storageKey,
      needsPersist: false,
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    _telemetry.readStatus = 'CORRUPTED';
    _telemetry.writeProtected = true;
    _telemetry.lastLoadError =
      'Corrupted save structure (expected JSON object); auto-overwrite blocked.';
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'CORRUPTED',
      storageKey,
      needsPersist: false,
    };
  }

  // Ownership check: never load or merge another player's explicitly tagged profile
  const rawRec = parsed as Record<string, unknown>;
  if (
    typeof rawRec._ownerStorageKey === 'string' &&
    rawRec._ownerStorageKey !== storageKey &&
    !_telemetry.legacyMigratedFromBase
  ) {
    _telemetry.readStatus = 'CORRUPTED';
    _telemetry.writeProtected = true;
    _telemetry.lastLoadError = `Profile ownership mismatch (${rawRec._ownerStorageKey} != ${storageKey}).`;
    refreshTelemetryStatusField();
    return {
      progression: DEFAULT_PROGRESSION,
      readStatus: 'CORRUPTED',
      storageKey,
      needsPersist: false,
    };
  }

  const {progression: migrated, needsPersist} = sanitizeSavedProgression(
    parsed,
    {hostAuthorizedLevel: options?.hostAuthorizedLevel},
  );
  const status: SaveReadStatus = needsPersist ? 'REPAIRED_PARTIAL' : 'LOADED_VALID';
  _telemetry.readStatus = status;
  _telemetry.writeProtected = false;
  _telemetry.recoveredBootId =
    typeof rawRec._savedBootId === 'string' ? rawRec._savedBootId : null;
  _telemetry.recoveredOrigin =
    typeof rawRec._savedOrigin === 'string' ? rawRec._savedOrigin : null;
  _telemetry.recoveredAtIso =
    typeof rawRec._savedAtIso === 'string' ? rawRec._savedAtIso : null;
  _telemetry.recoveredFromPreviousSession =
    _telemetry.recoveredBootId !== SESSION_SAVE_BOOT_ID;

  if (needsPersist) {
    try {
      const nowIso = new Date().toISOString();
      const curOrigin = typeof window !== 'undefined' ? window.location.origin : '';
      const payloadStr = JSON.stringify({
        ...migrated,
        _ownerStorageKey: storageKey,
        _savedBootId: SESSION_SAVE_BOOT_ID,
        _savedOrigin: curOrigin,
        _savedAtIso: nowIso,
      });
      ls.setItem(storageKey, payloadStr);
      _telemetry.activeKeyExists = true;
      _telemetry.payloadSizeBytes = utf8ByteLength(payloadStr);
      _telemetry.lastSuccessfulSaveIso = nowIso;
      _telemetry.savedInCurrentSession = true;
      _telemetry.lastSaveError = null;
    } catch (err) {
      _telemetry.lastSaveError =
        err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    }
  }

  refreshTelemetryStatusField();
  return {
    progression: migrated,
    readStatus: status,
    storageKey,
    needsPersist,
  };
}

export function flushProgressionSaveToStorage(
  prog: PlayerProgression,
  options?: {forceOverwrite?: boolean},
): {ok: boolean; error: string | null; bytes: number} {
  if (_telemetry.writeProtected && !options?.forceOverwrite) {
    const err =
      _telemetry.lastLoadError ||
      'Save is write-protected due to prior read/corruption failure.';
    _telemetry.lastSaveError = err;
    refreshTelemetryStatusField();
    return {ok: false, error: err, bytes: 0};
  }

  const ls = getStorageSafe();
  if (!ls) {
    const err = 'localStorage API is unavailable or blocked.';
    _telemetry.lastSaveError = err;
    refreshTelemetryStatusField();
    return {ok: false, error: err, bytes: 0};
  }

  const key = _telemetry.activeStorageKey || BASE_PROGRESSION_STORAGE_KEY;
  try {
    const nowIso = new Date().toISOString();
    const curOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const serialized = JSON.stringify({
      ...prog,
      _ownerStorageKey: key,
      _savedBootId: SESSION_SAVE_BOOT_ID,
      _savedOrigin: curOrigin,
      _savedAtIso: nowIso,
    });
    ls.setItem(key, serialized);
    const bytes = utf8ByteLength(serialized);
    _telemetry.writeProtected = false;
    _telemetry.activeKeyExists = true;
    _telemetry.payloadSizeBytes = bytes;
    _telemetry.lastSuccessfulSaveIso = nowIso;
    _telemetry.savedInCurrentSession = true;
    _telemetry.lastSaveError = null;
    if (_telemetry.readStatus === 'CORRUPTED') {
      _telemetry.readStatus = 'LOADED_VALID';
    }
    refreshTelemetryStatusField();
    return {ok: true, error: null, bytes};
  } catch (err) {
    const msg = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    _telemetry.lastSaveError = msg;
    refreshTelemetryStatusField();
    return {ok: false, error: msg, bytes: 0};
  }
}

export function clearCorruptWriteProtection(): void {
  _telemetry.writeProtected = false;
  _telemetry.lastLoadError = null;
  _telemetry.lastSaveError = null;
}

export function refreshPlayerIdentityStability(): {
  changed: boolean;
  identity: PlayerIdentitySnapshot;
  telemetry: StoragePersistenceTelemetry;
} {
  const cur = resolveCurrentPlayerIdentity();
  const changed = cur.storageKey !== _telemetry.activeStorageKey;
  _telemetry.currentIdentity = cur;
  _telemetry.identityStable = _telemetry.initialStorageKey === cur.storageKey;
  return {
    changed,
    identity: cur,
    telemetry: getStorageDiagnosticsSnapshot(),
  };
}

export function getStorageDiagnosticsSnapshot(): StoragePersistenceTelemetry {
  const ls = getStorageSafe();
  let exists = _telemetry.activeKeyExists;
  let bytes = _telemetry.payloadSizeBytes;
  if (ls) {
    try {
      const raw = ls.getItem(_telemetry.activeStorageKey);
      exists = raw !== null;
      bytes = raw !== null ? utf8ByteLength(raw) : 0;
    } catch {
      // keep last known
    }
  }
  refreshTelemetryStatusField();
  return {
    ..._telemetry,
    activeKeyExists: exists,
    payloadSizeBytes: bytes,
    currentIdentity: resolveCurrentPlayerIdentity(),
  };
}

/**
 * Exports a portable manual backup JSON for local recovery when browser storage
 * does not persist across hosted sessions.
 */
export function exportProgressionRecoveryJson(prog: PlayerProgression): string {
  return JSON.stringify(
    {
      format: 'FRACTURED_RECOVERY_V1',
      exportedAtIso: new Date().toISOString(),
      progression: prog,
    },
    null,
    2,
  );
}

/**
 * Validates and imports a user-provided manual Save Export JSON.
 * Marks restored Warden Score as unverified local-recovery baseline so user-editable
 * data never inflates competitive Google Playground leaderboard submissions.
 */
export function importProgressionRecoveryJson(rawText: string): {
  ok: boolean;
  progression?: PlayerProgression;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {ok: false, error: 'Recovery payload must be a JSON object.'};
    }
    const inner =
      parsed.format === 'FRACTURED_RECOVERY_V1' &&
      parsed.progression &&
      typeof parsed.progression === 'object'
        ? parsed.progression
        : parsed;
    const {progression} = sanitizeSavedProgression(inner);
    const tagged: PlayerProgression = {
      ...progression,
      importedRecovery: {
        importedAtIso: new Date().toISOString(),
        unverifiedWardenScoreBaseline: progression.wardenScore,
      },
    };
    return {ok: true, progression: tagged};
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Invalid JSON format.',
    };
  }
}

/**
 * Pure Bounty Event Transaction — computes updated bounties, earned Echo Shards,
 * and completion metadata with ZERO React state-updater side effects!
 */
export function applyBountyEventPure(
  prev: PlayerProgression,
  event: BountyEventType,
): {
  nextProgression: PlayerProgression;
  changed: boolean;
  bonusShards: number;
  completedBounties: BountyDef[];
} {
  let changed = false;
  let bonusShards = 0;
  let completedNow = 0;
  const completedBounties: BountyDef[] = [];
  const usedIds = new Set(prev.activeBounties.map((b) => b.id));

  const updated = prev.activeBounties.map((bp) => {
    const def = VALID_BOUNTY_MAP.get(bp.id);
    if (!def || def.event !== event) return bp;
    changed = true;
    const nextProg = bp.progress + 1;
    if (nextProg >= def.target) {
      bonusShards += def.rewardShards;
      completedNow += 1;
      completedBounties.push(def);
      const replacement =
        BOUNTY_CATALOG.find((c) => !usedIds.has(c.id)) ??
        BOUNTY_CATALOG[
          (BOUNTY_CATALOG.indexOf(def) + 1) % BOUNTY_CATALOG.length
        ];
      usedIds.add(replacement.id);
      return {id: replacement.id, progress: 0};
    }
    return {...bp, progress: nextProg};
  });

  if (!changed) {
    return {
      nextProgression: prev,
      changed: false,
      bonusShards: 0,
      completedBounties: [],
    };
  }

  return {
    nextProgression: {
      ...prev,
      activeBounties: updated,
      echoShards: prev.echoShards + bonusShards,
      bountiesCompleted: prev.bountiesCompleted + completedNow,
    },
    changed: true,
    bonusShards,
    completedBounties,
  };
}

/**
 * Pure Weapon Mastery Transaction — computes mastery rank ups cleanly without
 * reading stale React refs inside updaters.
 */
export function applyWeaponMasteryPure(
  prev: PlayerProgression,
  wId: WeaponId,
  xp: number,
): {
  nextProgression: PlayerProgression;
  safeXp: number;
  gainedRanks: string[];
} {
  const safeXp = finiteInt(xp, 0, 0, 5000);
  const cur = prev.weapons[wId];
  if (!cur || safeXp <= 0) {
    return {nextProgression: prev, safeXp: 0, gainedRanks: []};
  }
  let nextXp = cur.masteryXp + safeXp;
  let nextRank = cur.masteryRank;
  const gainedRanks: string[] = [];
  while (nextRank < 5 && nextXp >= nextRank * 100) {
    nextXp -= nextRank * 100;
    nextRank += 1;
    gainedRanks.push(`${WEAPONS[wId].name} Mastery Rank ${nextRank}`);
  }
  if (nextRank >= 5) {
    nextRank = 5;
    nextXp = Math.min(nextXp, 500);
  }
  return {
    nextProgression: {
      ...prev,
      weapons: {
        ...prev.weapons,
        [wId]: {...cur, masteryXp: nextXp, masteryRank: nextRank},
      },
    },
    safeXp,
    gainedRanks,
  };
}
