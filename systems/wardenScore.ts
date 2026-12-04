import {
  MEMORY_FRAGMENTS_DATA,
  REGION_ATLAS,
  WEAPON_ORDER,
  WEAPONS,
} from '../data/gameData';
import {STORY_CAMPAIGN_CHAPTERS} from '../data/storyCampaign';
import type {
  ArenaThemeId,
  DifficultyTier,
  MemoryFragmentId,
  PlayerProgression,
  StoryChapterId,
  WardenAchievementCategory,
  WardenAchievementRecord,
  WardenRankId,
  WardenScoreLedger,
  WeaponId,
} from '../types';

export const WARDEN_SCORE_SCHEMA_VERSION = 1;

/**
 * Centralized, deterministic scoring configuration for FRACTURED (Project Legacy Rank).
 * Every awarded point maps to a validated gameplay achievement or bounded PB improvement.
 * Echo Shards remain strictly separate spendable currency and cannot buy Warden Score.
 */
export const WARDEN_SCORE_RULES = {
  STORY_OBJECTIVE: 50,
  LANDMARK_DISCOVERED: 25,
  MEMORY_FRAGMENT_COLLECTED: 25,
  MINI_BOSS_FIRST_DEFEAT: 150,
  MAJOR_BOSS_FIRST_DEFEAT: 300,
  STORY_CHAPTER_FIRST_CLEAR: 500,
  DAILY_EXPEDITION_COMPLETE: 250,
  TITAN_RAID_FIRST_CLEAR: 750,
  TITAN_RAID_HARD_CLEAR: 300,
  TITAN_RAID_NIGHTMARE_CLEAR: 500,
  EXPEDITION_REGION_FIRST_CLEAR: 150,
  EXPEDITION_HARD_CLEAR: 200,
  EXPEDITION_NIGHTMARE_CLEAR: 350,
  WEAPON_UNLOCKED: 100,
  WEAPON_MASTERY_MILESTONE: 150,
  CAMPAIGN_FIRST_CLEAR: 2000,
  EXPEDITION_PB_MAX_POINTS: 600,
  EXPEDITION_PB_DIVISOR: 8,
  TITAN_RAID_PB_MAX_POINTS: 800,
  TITAN_RAID_PB_DIVISOR: 6,
} as const;

export interface WardenRankDef {
  id: WardenRankId;
  title: string;
  minScore: number;
  accent: string;
}

export const WARDEN_RANKS: readonly WardenRankDef[] = [
  {id: 'INITIATE', title: 'INITIATE', minScore: 0, accent: '#B4C0D2'},
  {id: 'PATHFINDER', title: 'PATHFINDER', minScore: 500, accent: '#6E9B7D'},
  {id: 'VANGUARD', title: 'VANGUARD', minScore: 1500, accent: '#62CADF'},
  {id: 'ASCENDANT', title: 'ASCENDANT', minScore: 3000, accent: '#B5A0F0'},
  {id: 'ELITE_WARDEN', title: 'ELITE WARDEN', minScore: 5000, accent: '#F27B52'},
  {
    id: 'CELESTIAL_WARDEN',
    title: 'CELESTIAL WARDEN',
    minScore: 8000,
    accent: '#F0C574',
  },
  {
    id: 'THE_UNBROKEN',
    title: 'THE UNBROKEN',
    minScore: 12000,
    accent: '#FFE7B0',
  },
];

export function getWardenRankInfo(wardenScore: number): {
  currentRank: WardenRankDef;
  nextRank: WardenRankDef | null;
  progressPct: number;
  pointsToNext: number;
} {
  const safe = Number.isFinite(wardenScore) ? Math.max(0, Math.floor(wardenScore)) : 0;
  let currentIdx = 0;
  for (let i = 0; i < WARDEN_RANKS.length; i++) {
    if (safe >= WARDEN_RANKS[i].minScore) {
      currentIdx = i;
    }
  }
  const currentRank = WARDEN_RANKS[currentIdx];
  const nextRank =
    currentIdx + 1 < WARDEN_RANKS.length ? WARDEN_RANKS[currentIdx + 1] : null;
  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      progressPct: 100,
      pointsToNext: 0,
    };
  }
  const span = Math.max(1, nextRank.minScore - currentRank.minScore);
  const gained = Math.max(0, safe - currentRank.minScore);
  return {
    currentRank,
    nextRank,
    progressPct: Math.min(100, Math.round((gained / span) * 100)),
    pointsToNext: Math.max(0, nextRank.minScore - safe),
  };
}

export const STARTER_MEMORY_FRAGMENTS = new Set<MemoryFragmentId>([
  'UNBROKEN_WILL',
  'LAST_PROMISE',
  'CRIMSON_REGRET',
]);

export const COLLECTIBLE_FRAGMENT_IDS = new Set<string>(
  MEMORY_FRAGMENTS_DATA.map((f) => f.id).filter(
    (id) => !STARTER_MEMORY_FRAGMENTS.has(id),
  ),
);

export const UNLOCKABLE_WEAPON_IDS = new Set<WeaponId>(
  WEAPON_ORDER.filter((w) => w !== 'KATANA'),
);

const VALID_REGION_SET = new Set<string>(REGION_ATLAS.map((r) => r.id));
const VALID_STORY_OBJECTIVE_IDS = new Map<string, string>();
for (const ch of STORY_CAMPAIGN_CHAPTERS) {
  VALID_STORY_OBJECTIVE_IDS.set(
    `OBJ_${ch.id}_STEP1`,
    `${ch.shortTitle}: Vanguard Cleared`,
  );
  VALID_STORY_OBJECTIVE_IDS.set(
    `OBJ_${ch.id}_STEP2`,
    `${ch.shortTitle}: Memory Objective`,
  );
  VALID_STORY_OBJECTIVE_IDS.set(
    `OBJ_${ch.id}_STEP3`,
    `${ch.shortTitle}: Sanctuary Climax`,
  );
}

const VALID_LANDMARK_IDS = new Set<string>([
  'BLOSSOM_ARCH',
  'CANAL_BRIDGE',
  'FORGOTTEN_BELL',
  'SPIRIT_POND',
  'MEMORY_SHRINE',
  'HIDDEN_RELIC',
  'WRATH_SEAL',
  'SERAPH_SANCTUARY',
]);

const MINI_BOSS_LABELS: Record<string, string> = {
  BOSS_ASTRAL_SERPENT_FIRST_DEFEAT: 'First Defeat: Astral Serpent',
  BOSS_ADAPTIVE_REFLECTION_FIRST_DEFEAT: 'First Defeat: Adaptive Reflection',
};

const MAJOR_BOSS_LABELS: Record<string, string> = {
  BOSS_SHATTERED_SERAPH_FIRST_DEFEAT: 'First Defeat: The Shattered Seraph',
  BOSS_THE_ARCHITECT_FIRST_DEFEAT: 'First Defeat: The Architect',
};

export function getStoryObjectiveAchievementId(
  chapterId: StoryChapterId,
  stepKey: 'STEP1' | 'STEP2' | 'STEP3',
): string {
  return `OBJ_${chapterId}_${stepKey}`;
}

export function getStoryChapterClearAchievementId(
  chapterId: StoryChapterId,
): string {
  const num =
    STORY_CAMPAIGN_CHAPTERS.find((c) => c.id === chapterId)?.number ?? 1;
  return `STORY_CH${num}_FIRST_CLEAR`;
}

export function getLandmarkAchievementId(
  region: ArenaThemeId,
  landmarkId: string,
): string {
  return `LANDMARK_${region}_${landmarkId}_DISCOVERED`;
}

export function getFragmentAchievementId(fragId: MemoryFragmentId): string {
  return `FRAGMENT_${fragId}_COLLECTED`;
}

export function getWeaponUnlockAchievementId(weaponId: WeaponId): string {
  return `WEAPON_${weaponId}_UNLOCKED`;
}

export function getWeaponMasteryAchievementId(
  weaponId: WeaponId,
  milestoneRank: 3 | 5,
): string {
  return `WEAPON_${weaponId}_MASTERY_${milestoneRank}`;
}

export function getDailyExpeditionAchievementId(dateKey: string): string {
  const norm = dateKey.replace(/-/g, '_');
  return `DAILY_EXPEDITION_${norm}`;
}

export function getExpeditionRegionAchievementId(region: ArenaThemeId): string {
  return `EXPEDITION_${region}_FIRST_CLEAR`;
}

export const CAMPAIGN_COMPLETE_ACHIEVEMENT_ID =
  'STORY_CAMPAIGN_COMPLETE_FIRST_CLEAR';
export const TITAN_RAID_CLEAR_ACHIEVEMENT_ID = 'TITAN_RAID_FIRST_CLEAR';

/**
 * Authoritative rule resolver: returns the canonical point value and category ONLY
 * for legitimate, recognized achievement identifiers. Unknown, malformed, or forged
 * IDs always resolve to null and contribute 0 Warden Score.
 */
export function resolveCanonicalAchievementSpec(id: string): {
  points: number;
  category: WardenAchievementCategory;
  defaultLabel: string;
} | null {
  if (typeof id !== 'string' || !id) return null;

  if (VALID_STORY_OBJECTIVE_IDS.has(id)) {
    return {
      points: WARDEN_SCORE_RULES.STORY_OBJECTIVE,
      category: 'OBJECTIVE',
      defaultLabel: VALID_STORY_OBJECTIVE_IDS.get(id)!,
    };
  }

  const chMatch = /^STORY_CH([1-6])_FIRST_CLEAR$/.exec(id);
  if (chMatch) {
    const chNum = Number(chMatch[1]);
    const chDef = STORY_CAMPAIGN_CHAPTERS.find((c) => c.number === chNum);
    return {
      points: WARDEN_SCORE_RULES.STORY_CHAPTER_FIRST_CLEAR,
      category: 'CHAPTER',
      defaultLabel: chDef
        ? `Chapter ${chNum} Cleared: ${chDef.shortTitle}`
        : `Chapter ${chNum} Cleared`,
    };
  }

  if (id === CAMPAIGN_COMPLETE_ACHIEVEMENT_ID) {
    return {
      points: WARDEN_SCORE_RULES.CAMPAIGN_FIRST_CLEAR,
      category: 'CAMPAIGN',
      defaultLabel: 'Campaign Complete: Fractured Storyline',
    };
  }

  if (id in MINI_BOSS_LABELS) {
    return {
      points: WARDEN_SCORE_RULES.MINI_BOSS_FIRST_DEFEAT,
      category: 'MINI_BOSS',
      defaultLabel: MINI_BOSS_LABELS[id],
    };
  }

  if (id in MAJOR_BOSS_LABELS) {
    return {
      points: WARDEN_SCORE_RULES.MAJOR_BOSS_FIRST_DEFEAT,
      category: 'MAJOR_BOSS',
      defaultLabel: MAJOR_BOSS_LABELS[id],
    };
  }

  if (id === TITAN_RAID_CLEAR_ACHIEVEMENT_ID) {
    return {
      points: WARDEN_SCORE_RULES.TITAN_RAID_FIRST_CLEAR,
      category: 'TITAN_RAID',
      defaultLabel: 'Titan Raid Cleared: The Shattered Seraph',
    };
  }
  if (id === 'TITAN_RAID_HARD_FIRST_CLEAR') {
    return {
      points: WARDEN_SCORE_RULES.TITAN_RAID_HARD_CLEAR,
      category: 'TITAN_RAID',
      defaultLabel: 'Titan Raid Cleared (Hard)',
    };
  }
  if (id === 'TITAN_RAID_NIGHTMARE_FIRST_CLEAR') {
    return {
      points: WARDEN_SCORE_RULES.TITAN_RAID_NIGHTMARE_CLEAR,
      category: 'TITAN_RAID',
      defaultLabel: 'Titan Raid Cleared (Nightmare)',
    };
  }

  if (/^DAILY_EXPEDITION_\d{4}_\d{2}_\d{2}$/.test(id)) {
    const datePart = id.replace('DAILY_EXPEDITION_', '').replace(/_/g, '-');
    return {
      points: WARDEN_SCORE_RULES.DAILY_EXPEDITION_COMPLETE,
      category: 'DAILY',
      defaultLabel: `Daily Expedition (${datePart})`,
    };
  }

  const expRegMatch = /^EXPEDITION_([A-Z_]+)_FIRST_CLEAR$/.exec(id);
  if (expRegMatch) {
    const token = expRegMatch[1];
    if (token === 'HARD') {
      return {
        points: WARDEN_SCORE_RULES.EXPEDITION_HARD_CLEAR,
        category: 'EXPEDITION',
        defaultLabel: 'Expedition Cleared (Hard)',
      };
    }
    if (token === 'NIGHTMARE') {
      return {
        points: WARDEN_SCORE_RULES.EXPEDITION_NIGHTMARE_CLEAR,
        category: 'EXPEDITION',
        defaultLabel: 'Expedition Cleared (Nightmare)',
      };
    }
    if (VALID_REGION_SET.has(token)) {
      const regName =
        REGION_ATLAS.find((r) => r.id === token)?.name ?? token;
      return {
        points: WARDEN_SCORE_RULES.EXPEDITION_REGION_FIRST_CLEAR,
        category: 'EXPEDITION',
        defaultLabel: `Expedition Cleared: ${regName}`,
      };
    }
  }

  const lmMatch = /^LANDMARK_([A-Z_]+)_DISCOVERED$/.exec(id);
  if (lmMatch) {
    const body = lmMatch[1];
    for (const reg of VALID_REGION_SET) {
      if (body.startsWith(`${reg}_`)) {
        const lmId = body.slice(reg.length + 1);
        if (VALID_LANDMARK_IDS.has(lmId)) {
          const regName =
            REGION_ATLAS.find((r) => r.id === reg)?.name ?? reg;
          return {
            points: WARDEN_SCORE_RULES.LANDMARK_DISCOVERED,
            category: 'LANDMARK',
            defaultLabel: `${regName}: ${lmId.replace(/_/g, ' ')}`,
          };
        }
      }
    }
  }

  const fragMatch = /^FRAGMENT_([A-Z_]+)_COLLECTED$/.exec(id);
  if (fragMatch && COLLECTIBLE_FRAGMENT_IDS.has(fragMatch[1])) {
    const def = MEMORY_FRAGMENTS_DATA.find((f) => f.id === fragMatch[1]);
    return {
      points: WARDEN_SCORE_RULES.MEMORY_FRAGMENT_COLLECTED,
      category: 'FRAGMENT',
      defaultLabel: `Fragment: ${def?.name ?? fragMatch[1]}`,
    };
  }

  const wUnlockMatch = /^WEAPON_([A-Z_]+)_UNLOCKED$/.exec(id);
  if (wUnlockMatch && UNLOCKABLE_WEAPON_IDS.has(wUnlockMatch[1] as WeaponId)) {
    const wDef = WEAPONS[wUnlockMatch[1] as WeaponId];
    return {
      points: WARDEN_SCORE_RULES.WEAPON_UNLOCKED,
      category: 'WEAPON',
      defaultLabel: `Weapon Unlocked: ${wDef.name}`,
    };
  }

  const wMastMatch = /^WEAPON_([A-Z_]+)_MASTERY_(3|5)$/.exec(id);
  if (
    wMastMatch &&
    WEAPON_ORDER.includes(wMastMatch[1] as WeaponId)
  ) {
    const wDef = WEAPONS[wMastMatch[1] as WeaponId];
    return {
      points: WARDEN_SCORE_RULES.WEAPON_MASTERY_MILESTONE,
      category: 'MASTERY',
      defaultLabel: `${wDef.name} Mastery Rank ${wMastMatch[2]}`,
    };
  }

  return null;
}

export function createEmptyWardenScoreLedger(): WardenScoreLedger {
  return {
    schemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
    achievements: {},
    expeditionBestScorePb: 0,
    expeditionBestPointsAwarded: 0,
    titanRaidBestScorePb: 0,
    titanRaidBestPointsAwarded: 0,
  };
}

export function computeExpeditionPbPoints(bestCombatScore: number): number {
  const safe = Number.isFinite(bestCombatScore) ? Math.max(0, Math.floor(bestCombatScore)) : 0;
  return Math.min(
    WARDEN_SCORE_RULES.EXPEDITION_PB_MAX_POINTS,
    Math.floor(safe / WARDEN_SCORE_RULES.EXPEDITION_PB_DIVISOR),
  );
}

export function computeTitanRaidPbPoints(bestCombatScore: number): number {
  const safe = Number.isFinite(bestCombatScore) ? Math.max(0, Math.floor(bestCombatScore)) : 0;
  return Math.min(
    WARDEN_SCORE_RULES.TITAN_RAID_PB_MAX_POINTS,
    Math.floor(safe / WARDEN_SCORE_RULES.TITAN_RAID_PB_DIVISOR),
  );
}

export function computeTotalWardenScore(ledger: WardenScoreLedger): number {
  let sum = 0;
  for (const key of Object.keys(ledger.achievements)) {
    const spec = resolveCanonicalAchievementSpec(key);
    if (spec) {
      sum += spec.points;
    }
  }
  sum += Math.max(
    0,
    Math.min(
      WARDEN_SCORE_RULES.EXPEDITION_PB_MAX_POINTS,
      Math.floor(ledger.expeditionBestPointsAwarded || 0),
    ),
  );
  sum += Math.max(
    0,
    Math.min(
      WARDEN_SCORE_RULES.TITAN_RAID_PB_MAX_POINTS,
      Math.floor(ledger.titanRaidBestPointsAwarded || 0),
    ),
  );
  return sum;
}

/**
 * Sanitizes a raw saved WardenScoreLedger AND deterministically reconstructs
 * missing verifiable achievements from legitimate existing save fields
 * (without ever importing arbitrary legacy `bestScore` values!).
 */
export function sanitizeAndReconstructWardenScore(
  prog: PlayerProgression,
  rawLedgerInput: unknown,
): {
  wardenScore: number;
  wardenScoreLedger: WardenScoreLedger;
} {
  const ledger = createEmptyWardenScoreLedger();
  const nowIso = new Date().toISOString();

  if (
    rawLedgerInput &&
    typeof rawLedgerInput === 'object' &&
    !Array.isArray(rawLedgerInput)
  ) {
    const rawObj = rawLedgerInput as Record<string, unknown>;
    const rawAch = rawObj.achievements;
    if (rawAch && typeof rawAch === 'object' && !Array.isArray(rawAch)) {
      for (const [id, recVal] of Object.entries(rawAch)) {
        const spec = resolveCanonicalAchievementSpec(id);
        if (!spec) continue;
        const rObj =
          recVal && typeof recVal === 'object' && !Array.isArray(recVal)
            ? (recVal as Record<string, unknown>)
            : {};
        const awardedAtIso =
          typeof rObj.awardedAtIso === 'string' && rObj.awardedAtIso.length >= 10
            ? rObj.awardedAtIso
            : nowIso;
        const label =
          typeof rObj.label === 'string' && rObj.label.trim().length > 0
            ? rObj.label.trim().slice(0, 80)
            : spec.defaultLabel;
        ledger.achievements[id] = {
          id,
          label,
          category: spec.category,
          points: spec.points,
          awardedAtIso,
        };
      }
    }

    const rawExpPb =
      typeof rawObj.expeditionBestScorePb === 'number' &&
      Number.isFinite(rawObj.expeditionBestScorePb)
        ? Math.max(0, Math.min(250_000, Math.floor(rawObj.expeditionBestScorePb)))
        : 0;
    const rawRaidPb =
      typeof rawObj.titanRaidBestScorePb === 'number' &&
      Number.isFinite(rawObj.titanRaidBestScorePb)
        ? Math.max(0, Math.min(250_000, Math.floor(rawObj.titanRaidBestScorePb)))
        : 0;
    ledger.expeditionBestScorePb = rawExpPb;
    ledger.expeditionBestPointsAwarded = computeExpeditionPbPoints(rawExpPb);
    ledger.titanRaidBestScorePb = rawRaidPb;
    ledger.titanRaidBestPointsAwarded = computeTitanRaidPbPoints(rawRaidPb);
  }

  const ensureAch = (id: string, customLabel?: string) => {
    if (ledger.achievements[id]) return;
    const spec = resolveCanonicalAchievementSpec(id);
    if (!spec) return;
    ledger.achievements[id] = {
      id,
      label: customLabel ?? spec.defaultLabel,
      category: spec.category,
      points: spec.points,
      awardedAtIso: nowIso,
    };
  };

  // Reconstruct verifiable Story achievements from sanitized completedChapters
  const completed = prog.storyCampaign?.completedChapters ?? [];
  for (const chId of completed) {
    ensureAch(getStoryChapterClearAchievementId(chId));
    ensureAch(getStoryObjectiveAchievementId(chId, 'STEP1'));
    ensureAch(getStoryObjectiveAchievementId(chId, 'STEP2'));
    ensureAch(getStoryObjectiveAchievementId(chId, 'STEP3'));
    if (chId === 'CH1_WORLD_BROKE') {
      ensureAch('BOSS_SHATTERED_SERAPH_FIRST_DEFEAT');
    } else if (chId === 'CH4_MONSTER_MY_FACE') {
      ensureAch('BOSS_ADAPTIVE_REFLECTION_FIRST_DEFEAT');
    } else if (chId === 'CH6_CONVERGENCE') {
      ensureAch('BOSS_THE_ARCHITECT_FIRST_DEFEAT');
    }
  }
  if (
    STORY_CAMPAIGN_CHAPTERS.every((c) => completed.includes(c.id))
  ) {
    ensureAch(CAMPAIGN_COMPLETE_ACHIEVEMENT_ID);
  }

  if (prog.mourningKingDefeated) {
    ensureAch('BOSS_SHATTERED_SERAPH_FIRST_DEFEAT');
  }
  if ((prog.monsterKills?.ASTRAL_SERPENT ?? 0) > 0) {
    ensureAch('BOSS_ASTRAL_SERPENT_FIRST_DEFEAT');
  }

  // Reconstruct collectible non-starter fragments
  for (const fragId of prog.unlockedFragments) {
    if (!STARTER_MEMORY_FRAGMENTS.has(fragId)) {
      ensureAch(getFragmentAchievementId(fragId));
    }
  }

  // Reconstruct unlocked non-starter weapons & combat mastery milestones
  for (const wId of WEAPON_ORDER) {
    const wp = prog.weapons[wId];
    if (!wp) continue;
    if (wp.unlocked && UNLOCKABLE_WEAPON_IDS.has(wId)) {
      ensureAch(getWeaponUnlockAchievementId(wId));
    }
    if (wp.masteryRank >= 3) {
      ensureAch(getWeaponMasteryAchievementId(wId, 3));
    }
    if (wp.masteryRank >= 5) {
      ensureAch(getWeaponMasteryAchievementId(wId, 5));
    }
  }

  // Reconstruct Titan Raid clear if recorded rank exists
  if (prog.missionRanks?.TITAN_RAID) {
    ensureAch(TITAN_RAID_CLEAR_ACHIEVEMENT_ID);
  }

  // Reconstruct current recorded Daily Expedition date if present
  if (/^\d{4}-\d{2}-\d{2}$/.test(prog.dailyLastDate || '')) {
    ensureAch(getDailyExpeditionAchievementId(prog.dailyLastDate));
  }

  return {
    wardenScore: computeTotalWardenScore(ledger),
    wardenScoreLedger: ledger,
  };
}

/**
 * Pure achievement-granting transition:
 * - Validates achievement ID against centralized rules
 * - Prevents duplicates atomically
 * - Recomputes cumulative Warden Score and checks Rank Ascension
 */
export function awardWardenAchievementPure(
  prev: PlayerProgression,
  achievementId: string,
  customLabel?: string,
): {
  nextProgression: PlayerProgression;
  awarded: boolean;
  record: WardenAchievementRecord | null;
  rankAscendedTo: WardenRankDef | null;
} {
  const spec = resolveCanonicalAchievementSpec(achievementId);
  if (!spec) {
    return {
      nextProgression: prev,
      awarded: false,
      record: null,
      rankAscendedTo: null,
    };
  }

  const curLedger = prev.wardenScoreLedger ?? createEmptyWardenScoreLedger();
  if (curLedger.achievements[achievementId]) {
    return {
      nextProgression: prev,
      awarded: false,
      record: null,
      rankAscendedTo: null,
    };
  }

  const prevRank = getWardenRankInfo(prev.wardenScore).currentRank;
  const record: WardenAchievementRecord = {
    id: achievementId,
    label: customLabel ?? spec.defaultLabel,
    category: spec.category,
    points: spec.points,
    awardedAtIso: new Date().toISOString(),
  };

  const nextLedger: WardenScoreLedger = {
    ...curLedger,
    schemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
    achievements: {
      ...curLedger.achievements,
      [achievementId]: record,
    },
  };
  const nextScore = computeTotalWardenScore(nextLedger);
  const nextRank = getWardenRankInfo(nextScore).currentRank;

  return {
    nextProgression: {
      ...prev,
      wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
      wardenScore: nextScore,
      wardenScoreLedger: nextLedger,
    },
    awarded: true,
    record,
    rankAscendedTo: nextRank.id !== prevRank.id ? nextRank : null,
  };
}

/**
 * Pure bounded Personal-Best improvement transition for Expedition & Titan Raid:
 * Awards ONLY the positive point delta over the previously recorded eligible best!
 */
export function awardPersonalBestImprovementPure(
  prev: PlayerProgression,
  modeKind: 'EXPEDITION' | 'TITAN_RAID',
  runCombatScore: number,
): {
  nextProgression: PlayerProgression;
  pointsDelta: number;
  newBestScore: number;
  rankAscendedTo: WardenRankDef | null;
} {
  const safeScore = Number.isFinite(runCombatScore)
    ? Math.max(0, Math.min(250_000, Math.floor(runCombatScore)))
    : 0;
  const curLedger = prev.wardenScoreLedger ?? createEmptyWardenScoreLedger();
  const prevRank = getWardenRankInfo(prev.wardenScore).currentRank;

  if (modeKind === 'EXPEDITION') {
    if (safeScore <= curLedger.expeditionBestScorePb) {
      return {
        nextProgression: prev,
        pointsDelta: 0,
        newBestScore: curLedger.expeditionBestScorePb,
        rankAscendedTo: null,
      };
    }
    const nextPts = computeExpeditionPbPoints(safeScore);
    const delta = Math.max(0, nextPts - curLedger.expeditionBestPointsAwarded);
    const nextLedger: WardenScoreLedger = {
      ...curLedger,
      schemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
      expeditionBestScorePb: safeScore,
      expeditionBestPointsAwarded: Math.max(
        curLedger.expeditionBestPointsAwarded,
        nextPts,
      ),
    };
    const nextScore = computeTotalWardenScore(nextLedger);
    const nextRank = getWardenRankInfo(nextScore).currentRank;
    return {
      nextProgression: {
        ...prev,
        wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
        wardenScore: nextScore,
        wardenScoreLedger: nextLedger,
      },
      pointsDelta: delta,
      newBestScore: safeScore,
      rankAscendedTo:
        delta > 0 && nextRank.id !== prevRank.id ? nextRank : null,
    };
  }

  if (safeScore <= curLedger.titanRaidBestScorePb) {
    return {
      nextProgression: prev,
      pointsDelta: 0,
      newBestScore: curLedger.titanRaidBestScorePb,
      rankAscendedTo: null,
    };
  }
  const nextPts = computeTitanRaidPbPoints(safeScore);
  const delta = Math.max(0, nextPts - curLedger.titanRaidBestPointsAwarded);
  const nextLedger: WardenScoreLedger = {
    ...curLedger,
    schemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
    titanRaidBestScorePb: safeScore,
    titanRaidBestPointsAwarded: Math.max(
      curLedger.titanRaidBestPointsAwarded,
      nextPts,
    ),
  };
  const nextScore = computeTotalWardenScore(nextLedger);
  const nextRank = getWardenRankInfo(nextScore).currentRank;
  return {
    nextProgression: {
      ...prev,
      wardenScoreSchemaVersion: WARDEN_SCORE_SCHEMA_VERSION,
      wardenScore: nextScore,
      wardenScoreLedger: nextLedger,
    },
    pointsDelta: delta,
    newBestScore: safeScore,
    rankAscendedTo:
      delta > 0 && nextRank.id !== prevRank.id ? nextRank : null,
  };
}

/**
 * Returns the cumulative Warden Score eligible for Google Playground leaderboard
 * submission. Excludes any unverified baseline restored via manual user-editable
 * Save Import while still submitting legitimate milestones earned afterward.
 */
export function getSubmittableWardenScore(prog: PlayerProgression): number {
  const total = Number.isFinite(prog.wardenScore)
    ? Math.max(0, Math.floor(prog.wardenScore))
    : 0;
  const unverifiedBaseline =
    prog.importedRecovery &&
    Number.isFinite(prog.importedRecovery.unverifiedWardenScoreBaseline)
      ? Math.max(0, Math.floor(prog.importedRecovery.unverifiedWardenScoreBaseline))
      : 0;
  return Math.max(0, total - unverifiedBaseline);
}

export function getDifficultyClearedAchievementId(
  modeKind: 'EXPEDITION' | 'TITAN_RAID',
  difficulty: DifficultyTier,
): string | null {
  if (difficulty === 'NORMAL') return null;
  return modeKind === 'TITAN_RAID'
    ? `TITAN_RAID_${difficulty}_FIRST_CLEAR`
    : `EXPEDITION_${difficulty}_FIRST_CLEAR`;
}
