import React, {useState} from 'react';
import {THEME} from '../constants';
import {WARDEN_PROFILES, WEAPON_ORDER, WEAPONS} from '../data/gameData';
import {STORY_CAMPAIGN_CHAPTERS} from '../data/storyCampaign';
import {getSignatureQuote} from '../systems/dialogueRegistry';
import {
  getWardenRankInfo,
  WARDEN_RANKS,
} from '../systems/wardenScore';
import type {Personality, PlayerProgression} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {GameButton, SectionHeader} from './AtelierUI';
import {KaelAnimePortrait, WardenAllyPortrait} from './KaelPortraits';

export interface WardensModalProps {
  progression: PlayerProgression;
  menuSoulPreview: Personality;
  initialTab?: 'GALLERY' | 'LEGACY';
  hostBootScore?: number;
  hostBootLevel?: number;
  hostPersistenceEnabled?: boolean;
  leaderboardStatusNote?: string | null;
  onChangeSoulPreview: (soul: Personality) => void;
  onOpenLoadout: () => void;
  onOpenLeaderboard?: () => void;
  onClose: () => void;
}

type RosterId =
  | 'KAEL'
  | 'RAGE'
  | 'SORROW'
  | 'CONVERGENCE'
  | 'REI'
  | 'NOVA'
  | 'MIRA'
  | 'ASH';

const ALLY_IDS: Array<'REI' | 'NOVA' | 'MIRA' | 'ASH'> = [
  'REI',
  'NOVA',
  'MIRA',
  'ASH',
];

const MANIFESTATION_DOSSIERS: Record<
  'KAEL' | 'RAGE' | 'SORROW' | 'CONVERGENCE',
  {
    name: string;
    role: string;
    badge: string;
    accent: string;
    portraitSoul: Personality;
    mood: string;
    quote: string;
    summary: string;
    combatIdentity: string;
    emotionalTheme: string;
  }
> = {
  KAEL: {
    name: 'KAEL',
    role: 'Fractured Vanguard',
    badge: 'PLAYABLE PROTAGONIST',
    accent: THEME.convergenceGold,
    portraitSoul: 'RAGE',
    mood: 'Neutral',
    quote: '"The world is broken. That does not mean we stop caring."',
    summary:
      'Wearing the Fractured Vanguard coat and divided-soul emblem, Kael carries both Rage and Sorrow in one identity—shifting seamlessly in battle.',
    combatIdentity:
      'Adaptive 3-hit combos, Dash Strikes, charged heavy breaks, Soul Echo switching [Q], and Convergence [T].',
    emotionalTheme:
      'Remembers the names of everyone he has helped, and notices flowers growing through cracked stone.',
  },
  RAGE: {
    name: 'RAGE',
    role: 'The Unbroken Flame',
    badge: 'PLAYABLE MANIFESTATION',
    accent: THEME.ragePrimary,
    portraitSoul: 'RAGE',
    mood: 'Protective',
    quote: `"${getSignatureQuote('RAGE').text}"`,
    summary:
      'Born from fierce survival instinct and protective boundaries. Rage fights with a low center of gravity, explosive acceleration, and angular strikes.',
    combatIdentity:
      'Close-range impact combos, Armor Break pressure, Execution Marks, Bloodrush [Space], Rupture [E], and Frenzy [R].',
    emotionalTheme:
      'Represents courage, determination, self-respect, and learning restraint—never malice.',
  },
  SORROW: {
    name: 'SORROW',
    role: 'The Silent Tide',
    badge: 'PLAYABLE MANIFESTATION',
    accent: THEME.sorrowPrimary,
    portraitSoul: 'SORROW',
    mood: 'Grateful',
    quote: `"${getSignatureQuote('SORROW').text}"`,
    summary:
      'A poised manifestation of compassion and quiet strength. Sorrow fights with fluid circular footwork, spirit waves, and protective Sanctuary wards.',
    combatIdentity:
      'Ranged Spirit Pulses, piercing waves, Emotional Counters [Q], Silent Step [Space], Sanctuary [E], and Lament [R].',
    emotionalTheme:
      'Represents gratitude, empathy, prayerful resilience, and remembering what remains worth saving.',
  },
  CONVERGENCE: {
    name: 'CONVERGENCE',
    role: 'The Harmony of Souls',
    badge: 'PLAYABLE HARMONY [T]',
    accent: THEME.convergenceViolet,
    portraitSoul: 'CONVERGENCE',
    mood: 'Calm',
    quote: `"${getSignatureQuote('CONVERGENCE').text}"`,
    summary:
      'Awakened at 100% Resonance. Neither half erases the other—Rage’s decisive power and Sorrow’s flowing grace alternate in seamless cooperation.',
    combatIdentity:
      'Unites Wrath & Memory Realms, empowers melee and ranged strikes together, restores health, and amplifies every weapon.',
    emotionalTheme:
      'Represents cooperation, self-acceptance, and emotional balance.',
  },
};

export function WardensModal({
  progression,
  menuSoulPreview,
  initialTab = 'GALLERY',
  hostBootScore = 0,
  hostBootLevel = 1,
  hostPersistenceEnabled = false,
  leaderboardStatusNote = null,
  onChangeSoulPreview,
  onOpenLoadout,
  onOpenLeaderboard,
  onClose,
}: WardensModalProps) {
  const [activeTab, setActiveTab] = useState<'GALLERY' | 'LEGACY'>(initialTab);
  const [selectedId, setSelectedId] = useState<RosterId>('KAEL');
  const [showFullDetails, setShowFullDetails] = useState(false);

  const rankInfo = getWardenRankInfo(progression.wardenScore);
  const ledger = progression.wardenScoreLedger;
  const achList = ledger
    ? Object.values(ledger.achievements).sort((a, b) =>
        b.awardedAtIso.localeCompare(a.awardedAtIso),
      )
    : [];
  const completedChapters = progression.storyCampaign?.completedChapters ?? [];
  const bossKillsList = [
    {
      id: 'BOSS_SHATTERED_SERAPH_FIRST_DEFEAT',
      name: 'The Shattered Seraph',
      defeated:
        Boolean(ledger?.achievements?.BOSS_SHATTERED_SERAPH_FIRST_DEFEAT) ||
        progression.mourningKingDefeated,
    },
    {
      id: 'BOSS_ADAPTIVE_REFLECTION_FIRST_DEFEAT',
      name: 'Adaptive Reflection',
      defeated: Boolean(
        ledger?.achievements?.BOSS_ADAPTIVE_REFLECTION_FIRST_DEFEAT,
      ),
    },
    {
      id: 'BOSS_ASTRAL_SERPENT_FIRST_DEFEAT',
      name: 'Astral Serpent (Apex)',
      defeated:
        Boolean(ledger?.achievements?.BOSS_ASTRAL_SERPENT_FIRST_DEFEAT) ||
        (progression.monsterKills?.ASTRAL_SERPENT ?? 0) > 0,
    },
    {
      id: 'BOSS_THE_ARCHITECT_FIRST_DEFEAT',
      name: 'The Architect',
      defeated: Boolean(
        ledger?.achievements?.BOSS_THE_ARCHITECT_FIRST_DEFEAT,
      ),
    },
  ];
  const masteryRecords = WEAPON_ORDER.map((wId) => ({
    id: wId,
    name: WEAPONS[wId].name,
    unlocked: progression.weapons[wId]?.unlocked ?? false,
    rank: progression.weapons[wId]?.masteryRank ?? 1,
    rank3Awarded: Boolean(
      ledger?.achievements?.[`WEAPON_${wId}_MASTERY_3`],
    ),
    rank5Awarded: Boolean(
      ledger?.achievements?.[`WEAPON_${wId}_MASTERY_5`],
    ),
  }));

  const wDef = WEAPONS[progression.equippedWeapon];
  const wProg = progression.weapons[progression.equippedWeapon];
  const isPlayableSel =
    selectedId === 'KAEL' ||
    selectedId === 'RAGE' ||
    selectedId === 'SORROW' ||
    selectedId === 'CONVERGENCE';
  const manifestData = isPlayableSel
    ? MANIFESTATION_DOSSIERS[
        selectedId as 'KAEL' | 'RAGE' | 'SORROW' | 'CONVERGENCE'
      ]
    : null;
  const allyProfile = !isPlayableSel
    ? WARDEN_PROFILES.find((w) => w.id === selectedId) ?? WARDEN_PROFILES[1]
    : null;

  const convergenceAvailable =
    progression.storyCleared ||
    (progression.storyCampaign?.completedChapters.length ?? 0) > 0;

  const handleSelect = (id: RosterId) => {
    gameAudio.playCrispClick();
    setSelectedId(id);
    if (
      id === 'RAGE' ||
      id === 'SORROW' ||
      (id === 'CONVERGENCE' && convergenceAvailable)
    ) {
      onChangeSoulPreview(id);
    }
  };

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={50}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-5 gap-4 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <SectionHeader
            title="CHARACTER GALLERY"
            subtitle="Central Protagonist Manifestations & Supporting Wardens"
            icon="convergence"
            accentColor={THEME.convergenceGold}
          />
          <div className="flex items-center gap-2.5">
            <span
              style={{fontFamily: THEME.monoFont, color: THEME.convergenceGold}}
              className="text-xs font-bold px-3 py-1.5 rounded-md bg-[#111827] border border-[#4A5772]/60">
              LV.{progression.accountLevel} · {rankInfo.currentRank.title}
            </span>
            <GameButton
              variant="primary"
              size="sm"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}>
              <span>Close</span>
            </GameButton>
          </div>
        </div>

        {/* View Switcher: Cast Gallery | Legacy Rank & Profile */}
        <div className="grid grid-cols-2 gap-2 shrink-0" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'GALLERY'}
            onClick={() => {
              gameAudio.playCrispClick();
              setActiveTab('GALLERY');
            }}
            className={`aura-btn py-2 px-3 rounded-md border text-xs font-black uppercase tracking-wider ${
              activeTab === 'GALLERY'
                ? 'bg-[#354159] border-[#F0C574] text-[#F0C574]'
                : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
            }`}>
            Manifestations &amp; Wardens
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'LEGACY'}
            onClick={() => {
              gameAudio.playCrispClick();
              setActiveTab('LEGACY');
            }}
            className={`aura-btn py-2 px-3 rounded-md border text-xs font-black uppercase tracking-wider ${
              activeTab === 'LEGACY'
                ? 'bg-[#354159] border-[#F0C574] text-[#F0C574]'
                : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2]'
            }`}>
            Warden Profile · {progression.wardenScore.toLocaleString()} WS
          </button>
        </div>

        {activeTab === 'LEGACY' ? (
          <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-4">
            {/* Hero Legacy Rank Banner */}
            <div
              style={{borderColor: `${rankInfo.currentRank.accent}88`}}
              className="rounded-md bg-gradient-to-br from-[#27233F]/92 to-[#111827]/98 border p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-black uppercase tracking-[0.2em] text-[#B4C0D2]">
                    Permanent Achievement Standing
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      style={{
                        fontFamily: THEME.displayFont,
                        color: rankInfo.currentRank.accent,
                      }}
                      className="text-2xl sm:text-3xl font-black tracking-wide">
                      {rankInfo.currentRank.title}
                    </span>
                    <span
                      style={{fontFamily: THEME.monoFont}}
                      className="text-xs font-bold px-2.5 py-1 rounded bg-[#111827] border border-[#4A5772]/70 text-[#F7F0E4]">
                      Account LV.{progression.accountLevel}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#B4C0D2]">
                    Lifetime Warden Score (Official Leaderboard)
                  </div>
                  <div
                    style={{
                      fontFamily: THEME.monoFont,
                      color: THEME.convergenceGold,
                    }}
                    className="text-2xl sm:text-3xl font-black">
                    {progression.wardenScore.toLocaleString()}
                  </div>
                  {hostPersistenceEnabled && hostBootScore > progression.wardenScore && (
                    <div
                      style={{fontFamily: THEME.monoFont}}
                      className="text-[10px] text-[#9BD8DD] mt-0.5">
                      Playground Recorded High: {hostBootScore.toLocaleString()}
                    </div>
                  )}
                </div>
              </div>

              {/* Next Rank Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[#CBD5E1]">
                    {rankInfo.nextRank
                      ? `Progress to ${rankInfo.nextRank.title}`
                      : 'Highest Warden Rank Achieved'}
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-[#F0C574]">
                    {rankInfo.nextRank
                      ? `${rankInfo.pointsToNext.toLocaleString()} pts remaining (${rankInfo.progressPct}%)`
                      : '100% · MAX RANK'}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-[#111827] border border-[#4A5772]/60 overflow-hidden">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{
                      width: `${rankInfo.progressPct}%`,
                      background: `linear-gradient(90deg, ${rankInfo.currentRank.accent}, ${THEME.convergenceGold})`,
                    }}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {WARDEN_RANKS.map((rk) => {
                    const reached = progression.wardenScore >= rk.minScore;
                    return (
                      <span
                        key={rk.id}
                        style={{
                          fontFamily: THEME.monoFont,
                          borderColor: reached ? rk.accent : '#334155',
                          color: reached ? rk.accent : '#64748B',
                        }}
                        className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#111827] border">
                        {rk.title} ({rk.minScore.toLocaleString()})
                      </span>
                    );
                  })}
                </div>
              </div>

              {onOpenLeaderboard && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#4A5772]/40">
                  <span className="text-xs text-[#B4C0D2]">
                    {leaderboardStatusNote ||
                      'Official Google Playground Leaderboard tracks your cumulative Warden Score.'}
                  </span>
                  <GameButton
                    variant="sorrow"
                    size="sm"
                    icon="mission"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onOpenLeaderboard();
                    }}>
                    <span>Platform Leaderboard</span>
                  </GameButton>
                </div>
              )}
            </div>

            {/* 3-Column Achievement Summary: Story Chapters | Bosses | Weapon Mastery */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Story Chapters */}
              <div className="rounded-md bg-[#1C2438] border border-[#4A5772]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#F0C574]">
                    Story Chapters
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-xs font-bold text-[#F7F0E4]">
                    {completedChapters.length}/6
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  {STORY_CAMPAIGN_CHAPTERS.map((ch) => {
                    const cleared = completedChapters.includes(ch.id);
                    return (
                      <div
                        key={ch.id}
                        className="flex items-center justify-between gap-2">
                        <span
                          className={`truncate ${
                            cleared ? 'text-[#F7F0E4] font-semibold' : 'text-[#64748B]'
                          }`}>
                          Ch.{ch.number} · {ch.shortTitle}
                        </span>
                        <span
                          className={`text-[10px] font-black shrink-0 ${
                            cleared ? 'text-[#6E9B7D]' : 'text-[#64748B]'
                          }`}>
                          {cleared ? 'CLEARED' : '—'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bosses Defeated */}
              <div className="rounded-md bg-[#1C2438] border border-[#4A5772]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#ED535F]">
                    Bosses Vanquished
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-xs font-bold text-[#F7F0E4]">
                    {bossKillsList.filter((b) => b.defeated).length}/4
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  {bossKillsList.map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate ${
                          b.defeated ? 'text-[#F7F0E4] font-semibold' : 'text-[#64748B]'
                        }`}>
                        {b.name}
                      </span>
                      <span
                        className={`text-[10px] font-black shrink-0 ${
                          b.defeated ? 'text-[#F0C574]' : 'text-[#64748B]'
                        }`}>
                        {b.defeated ? 'DEFEATED' : '—'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[#4A5772]/40 text-[11px] text-[#B4C0D2] space-y-0.5">
                  <div>
                    Expedition PB:{' '}
                    <strong className="text-[#62CADF]">
                      {(ledger?.expeditionBestScorePb ?? 0).toLocaleString()}
                    </strong>{' '}
                    (+{ledger?.expeditionBestPointsAwarded ?? 0} WS)
                  </div>
                  <div>
                    Titan Raid PB:{' '}
                    <strong className="text-[#ED535F]">
                      {(ledger?.titanRaidBestScorePb ?? 0).toLocaleString()}
                    </strong>{' '}
                    (+{ledger?.titanRaidBestPointsAwarded ?? 0} WS)
                  </div>
                </div>
              </div>

              {/* Weapon Mastery Milestones */}
              <div className="rounded-md bg-[#1C2438] border border-[#4A5772]/50 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-[#62CADF]">
                    Weapon Mastery
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-xs font-bold text-[#F7F0E4]">
                    {masteryRecords.filter((w) => w.rank3Awarded).length}/6 Rk.3
                  </span>
                </div>
                <div className="space-y-1 text-xs">
                  {masteryRecords.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2">
                      <span
                        className={`truncate ${
                          w.unlocked ? 'text-[#F7F0E4] font-semibold' : 'text-[#64748B]'
                        }`}>
                        {w.name}
                      </span>
                      <span
                        style={{fontFamily: THEME.monoFont}}
                        className="text-[10px] font-bold text-[#62CADF] shrink-0">
                        {w.unlocked
                          ? `Rk.${w.rank}${w.rank5Awarded ? ' ★' : ''}`
                          : 'Locked'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Ledger Achievements */}
            <div className="rounded-md bg-[#111827] border border-[#4A5772]/50 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-[#F0C574]">
                  Recent Warden Score Gains ({achList.length} Milestones Recorded)
                </span>
              </div>
              {achList.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {achList.slice(0, 14).map((a) => (
                    <div
                      key={a.id}
                      className="rounded bg-[#1C2438] border border-[#4A5772]/40 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#F7F0E4] truncate">{a.label}</span>
                      <span
                        style={{
                          fontFamily: THEME.monoFont,
                          color: THEME.convergenceGold,
                        }}
                        className="font-bold shrink-0">
                        +{a.points}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#B4C0D2]">
                  Complete story objectives, discover landmarks, master weapons, and defeat bosses to earn permanent Warden Score.
                </p>
              )}
            </div>
          </div>
        ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-4">
          {/* 1. CENTRAL KAEL & MANIFESTATION HERO SHOWCASE */}
          <div
            style={{
              borderColor: manifestData
                ? `${manifestData.accent}88`
                : 'rgba(180, 192, 210, 0.25)',
            }}
            className="rounded-md bg-gradient-to-b from-[#27233F]/90 to-[#111827]/96 border p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row items-center gap-4">
              {/* Large Portrait Showcase */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                {manifestData ? (
                  <KaelAnimePortrait
                    personality={
                      selectedId === 'KAEL'
                        ? menuSoulPreview
                        : manifestData.portraitSoul
                    }
                    mood={manifestData.mood}
                    size={104}
                  />
                ) : allyProfile ? (
                  <WardenAllyPortrait
                    id={allyProfile.id as 'REI' | 'NOVA' | 'MIRA' | 'ASH'}
                    size={104}
                  />
                ) : null}
              </div>

              {/* Core Identity + Quick Manifestation Switcher */}
              <div className="flex-1 min-w-0 text-center md:text-left space-y-2">
                {manifestData ? (
                  <>
                    <div className="flex flex-wrap items-center justify-center md:justify-between gap-2">
                      <div>
                        <h3
                          style={{
                            fontFamily: THEME.displayFont,
                            color: THEME.ivory,
                          }}
                          className="text-2xl font-black leading-none">
                          {manifestData.name}
                        </h3>
                        <div
                          style={{color: manifestData.accent}}
                          className="text-xs font-bold uppercase tracking-wider mt-1">
                          {manifestData.role}
                        </div>
                      </div>
                      <span
                        style={{
                          borderColor: manifestData.accent,
                          color: manifestData.accent,
                        }}
                        className="px-2.5 py-1 rounded bg-[#111827] border text-[11px] font-black tracking-wider">
                        {manifestData.badge}
                      </span>
                    </div>

                    <p
                      style={{borderColor: manifestData.accent}}
                      className="text-xs sm:text-sm text-[#F7F0E4] italic border-l-2 pl-3 text-left">
                      {manifestData.quote}
                    </p>

                    {/* Manifestation Pills (Playable Halves of Kael) */}
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
                      {(
                        [
                          {id: 'KAEL', label: 'Kael (Center)', accent: THEME.convergenceGold},
                          {id: 'RAGE', label: 'Rage', accent: THEME.ragePrimary},
                          {id: 'SORROW', label: 'Sorrow', accent: THEME.sorrowPrimary},
                          {
                            id: 'CONVERGENCE',
                            label: 'Convergence',
                            accent: THEME.convergenceViolet,
                          },
                        ] as const
                      ).map((m) => {
                        const active = selectedId === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSelect(m.id)}
                            style={{
                              borderColor: active
                                ? m.accent
                                : 'rgba(180, 192, 210, 0.28)',
                              backgroundColor: active ? '#354159' : '#111827',
                              color: active ? m.accent : THEME.ivory,
                            }}
                            className="aura-btn rounded-md px-3 py-1.5 border text-xs font-bold">
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : allyProfile ? (
                  <>
                    <div className="flex flex-wrap items-center justify-center md:justify-between gap-2">
                      <div>
                        <h3
                          style={{
                            fontFamily: THEME.displayFont,
                            color: THEME.ivory,
                          }}
                          className="text-2xl font-black leading-none">
                          {allyProfile.name}
                        </h3>
                        <div
                          style={{color: THEME.convergenceGold}}
                          className="text-xs font-bold uppercase tracking-wider mt-1">
                          {allyProfile.role}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-[#232D42] border border-[#4A5772] text-[11px] font-black tracking-wider text-[#B4C0D2]">
                        SUPPORTING ALLY · NON-PLAYABLE
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F7F0E4] italic border-l-2 border-[#F0C574] pl-3 text-left">
                      {allyProfile.sampleLine}
                    </p>
                    <p className="text-xs sm:text-sm text-[#B4C0D2] text-left">
                      {allyProfile.motivation}
                    </p>
                  </>
                ) : null}
              </div>
            </div>

            {/* Expandable Detailed Lore & Combat Identity (keeps card clean by default!) */}
            <div className="pt-2 border-t border-[#4A5772]/40">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setShowFullDetails((v) => !v);
                  }}
                  className="aura-btn px-3 py-1.5 rounded-md bg-[#111827] border border-[#4A5772]/60 text-xs font-bold text-[#62CADF] inline-flex items-center gap-2">
                  <span>
                    {showFullDetails
                      ? 'Hide Character Details ▲'
                      : 'Show Lore & Combat Details ▼'}
                  </span>
                </button>

                {manifestData && (
                  <div className="flex items-center gap-2 text-xs text-[#B4C0D2]">
                    <span>
                      Weapon:{' '}
                      <strong className="text-[#F7F0E4]">{wDef.name}</strong>{' '}
                      (LV.{wProg?.level ?? 1})
                    </span>
                    <GameButton
                      variant="secondary"
                      size="sm"
                      icon="weapons"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onClose();
                        onOpenLoadout();
                      }}>
                      <span>Gear</span>
                    </GameButton>
                  </div>
                )}
              </div>

              {showFullDetails && (
                <div className="aura-tab-content mt-3 rounded-md bg-[#111827]/90 border border-[#4A5772]/45 p-3.5 text-xs sm:text-sm space-y-2.5">
                  {manifestData ? (
                    <>
                      <p className="text-[#F7F0E4]/92 leading-relaxed">
                        {manifestData.summary}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded bg-[#1C2438]">
                          <div className="font-black text-[#F0C574] uppercase text-[11px] mb-1">
                            Combat Identity
                          </div>
                          <p className="text-xs text-[#B4C0D2] leading-snug">
                            {manifestData.combatIdentity}
                          </p>
                        </div>
                        <div className="p-2.5 rounded bg-[#1C2438]">
                          <div className="font-black text-[#62CADF] uppercase text-[11px] mb-1">
                            Heart &amp; Meaning
                          </div>
                          <p className="text-xs text-[#B4C0D2] leading-snug">
                            {manifestData.emotionalTheme}
                          </p>
                        </div>
                      </div>
                    </>
                  ) : allyProfile ? (
                    <div className="space-y-2">
                      <div>
                        <strong className="text-[#F7F0E4]">
                          Bond with Kael:{' '}
                        </strong>
                        <span className="text-[#B4C0D2]">
                          {allyProfile.relationshipToKael}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-[#4A5772]/40">
                        <strong className="text-[#F0C574]">
                          Quiet Truth:{' '}
                        </strong>
                        <span className="text-[#F7F0E4]/90">
                          {allyProfile.secret}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>

          {/* 2. SUPPORTING WARDENS GALLERY CARDS */}
          <div className="space-y-2">
            <div className="text-xs font-black uppercase tracking-wider text-[#B4C0D2]">
              Supporting Characters · Warden Haven Allies
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ALLY_IDS.map((id) => {
                const prof =
                  WARDEN_PROFILES.find((w) => w.id === id) ??
                  WARDEN_PROFILES[1];
                const active = selectedId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelect(id)}
                    style={{
                      borderColor: active
                        ? THEME.convergenceGold
                        : 'rgba(180, 192, 210, 0.24)',
                      backgroundColor: active ? '#354159' : '#1C2438',
                    }}
                    className="aura-btn rounded-md p-3 border text-left flex flex-col items-center text-center gap-2">
                    <WardenAllyPortrait id={id} size={58} />
                    <div className="min-w-0 w-full">
                      <div className="font-bold text-sm text-[#F7F0E4] truncate">
                        {prof.name}
                      </div>
                      <div className="text-[11px] font-semibold text-[#B4C0D2] truncate">
                        {prof.role}
                      </div>
                      <div className="text-[10px] font-bold text-[#F0C574] mt-0.5">
                        Supporting Ally
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        )}
      </div>
    </MenuOverlay>
  );
}
