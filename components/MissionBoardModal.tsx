import React, {useState} from 'react';
import {THEME} from '../constants';
import {
  BOUNTY_CATALOG,
  DIFFICULTY_TIERS,
  getDailyChallengeSeed,
  MODE_CARDS,
  type PrimaryExperienceMode,
  REGION_ATLAS,
} from '../data/gameData';
import {
  DEFAULT_STORY_CAMPAIGN,
  getContinueStoryTarget,
  getStoryChapterDef,
  getStoryCheckpointDef,
} from '../data/storyCampaign';
import type {
  ArenaThemeId,
  DifficultyTier,
  GameMode,
  PlayerProgression,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon, type ArcadeIconName} from './ArcadeIcons';
import {GameButton, SectionHeader} from './AtelierUI';
import {CreaturePortrait} from './CreaturePortraits';

export interface MissionBoardModalProps {
  difficulty: DifficultyTier;
  arenaTheme: ArenaThemeId;
  progression: PlayerProgression;
  hostAuthorizedLevel?: number;
  initialMode?: PrimaryExperienceMode;
  onSelectDifficulty: (d: DifficultyTier) => void;
  onSelectArenaTheme: (t: ArenaThemeId) => void;
  onLaunchMode: (m: GameMode) => void;
  onOpenStoryChronicle?: () => void;
  onClose: () => void;
}

/** Distinct Regional Scenery Illustration for each of the 5 Playable Regions */
export function RegionArtwork({
  region,
  heightClass = 'h-24',
  badgeLabel,
}: {
  region: ArenaThemeId;
  heightClass?: string;
  badgeLabel?: string;
}) {
  const regStyle =
    region === 'MOON_GARDEN'
      ? {
          bg: 'linear-gradient(180deg, #162238 0%, #385C75 56%, #6B9FA4 100%)',
          badge: 'MOON GARDEN',
          water: '#2F556D',
          tree: '#A4C9C0',
          accent: '#DCE8D1',
        }
      : region === 'CRIMSON_SHRINE'
        ? {
            bg: 'linear-gradient(180deg, #2E1A26 0%, #743F42 56%, #DAA15D 100%)',
            badge: 'CRIMSON SHRINE',
            water: '#6E4A56',
            tree: '#DAA15D',
            accent: '#EED2A1',
          }
        : region === 'FORGOTTEN_STATION'
          ? {
              bg: 'linear-gradient(180deg, #1E2830 0%, #53636B 56%, #82958F 100%)',
              badge: 'FORGOTTEN STATION',
              water: '#3D4E56',
              tree: '#82958F',
              accent: '#D7C6AB',
            }
          : region === 'GLASS_SANCTUARY'
            ? {
                bg: 'linear-gradient(180deg, #27233F 0%, #6A72A2 56%, #A7BDD5 100%)',
                badge: 'GLASS SANCTUARY',
                water: '#5D7E9C',
                tree: '#D1CBDD',
                accent: '#F0E5CD',
              }
            : {
                bg: 'linear-gradient(180deg, #27233F 0%, #8E5B70 54%, #E7B38C 100%)',
                badge: 'LANTERN CROSSING',
                water: '#527F91',
                tree: '#E8B7BF',
                accent: '#F0C574',
              };

  return (
    <div
      className={`relative w-full ${heightClass} shrink-0 border-b border-[#4A5772]/45 overflow-hidden`}
      style={{background: regStyle.bg}}>
      <svg
        viewBox="0 0 220 96"
        className="w-full h-full"
        preserveAspectRatio="none"
        shapeRendering="crispEdges">
        <polygon
          points="0,74 32,38 72,52 114,28 156,48 192,34 220,48 220,74"
          fill="#22263A"
          opacity="0.72"
        />
        {region === 'MOON_GARDEN' ? (
          <>
            <circle cx="170" cy="24" r="14" fill="#F7F0E4" opacity="0.86" />
            <circle cx="170" cy="24" r="22" fill="#62CADF" opacity="0.18" />
            <path
              d="M72 74 Q110 24 148 74"
              fill="none"
              stroke="#A4C9C0"
              strokeWidth="6"
            />
            <circle cx="38" cy="54" r="14" fill="#385C75" />
            <circle cx="186" cy="56" r="13" fill="#2C6A7D" />
          </>
        ) : region === 'CRIMSON_SHRINE' ? (
          <>
            <rect x="64" y="26" width="92" height="7" fill="#C23946" />
            <rect x="72" y="36" width="76" height="4" fill="#8C3034" />
            <rect x="80" y="32" width="8" height="42" fill="#4E252A" />
            <rect x="132" y="32" width="8" height="42" fill="#4E252A" />
            <circle cx="34" cy="52" r="15" fill="#DAA15D" opacity="0.82" />
            <circle cx="186" cy="50" r="16" fill="#ED535F" opacity="0.72" />
          </>
        ) : region === 'FORGOTTEN_STATION' ? (
          <>
            <rect x="14" y="48" width="66" height="24" fill="#3B4B55" />
            <rect x="20" y="54" width="12" height="9" fill="#D7C6AB" />
            <rect x="38" y="54" width="12" height="9" fill="#D7C6AB" />
            <rect x="56" y="54" width="12" height="9" fill="#D7C6AB" />
            <circle
              cx="168"
              cy="46"
              r="10"
              fill="#FFF0D7"
              stroke="#29343D"
              strokeWidth="3"
            />
            <rect x="166" y="56" width="4" height="18" fill="#29343D" />
          </>
        ) : region === 'GLASS_SANCTUARY' ? (
          <>
            <polygon
              points="44,20 58,50 44,74 30,50"
              fill="#A7BDD5"
              opacity="0.9"
            />
            <polygon
              points="172,18 186,48 172,74 158,48"
              fill="#D1CBDD"
              opacity="0.9"
            />
            <circle
              cx="110"
              cy="42"
              r="17"
              fill="none"
              stroke="#F0E5CD"
              strokeWidth="2"
              opacity="0.78"
            />
          </>
        ) : (
          <>
            <rect x="14" y="52" width="38" height="22" fill="#89674E" />
            <polygon points="10,54 33,40 56,54" fill="#34364F" />
            <rect x="20" y="58" width="11" height="9" fill={regStyle.accent} />
            <circle cx="64" cy="52" r="11" fill={regStyle.tree} opacity="0.88" />
            <circle cx="76" cy="56" r="8" fill={regStyle.tree} opacity="0.72" />
            <rect x="148" y="34" width="46" height="5" fill="#8F4340" />
            <rect x="152" y="42" width="38" height="3" fill="#6D3432" />
            <rect x="156" y="38" width="5" height="36" fill="#49382F" />
            <rect x="181" y="38" width="5" height="36" fill="#49382F" />
          </>
        )}
        <rect x="0" y="74" width="220" height="22" fill={regStyle.water} />
        <path d="M78 76 Q110 61 142 76 L142 84 L78 84 Z" fill="#A97855" />
        <path
          d="M80 71 Q110 57 140 71"
          stroke={regStyle.accent}
          strokeWidth="2"
          fill="none"
        />
      </svg>
      <div className="absolute top-2 left-2.5 px-2 py-0.5 rounded bg-[#111827]/90 border border-[#62CADF]/70 text-[10px] font-black tracking-wider text-[#62CADF]">
        {badgeLabel ?? regStyle.badge}
      </div>
    </div>
  );
}

/** Original bespoke illustrated banner for each of the 3 primary FRACTURED experiences */
function PrimaryExperienceArt({
  mode,
  region = 'LANTERN_CROSSING',
  tall = false,
}: {
  mode: PrimaryExperienceMode;
  region?: ArenaThemeId;
  tall?: boolean;
}) {
  const heightCls = tall ? 'h-32 sm:h-36' : 'h-24';

  if (mode === 'STORY') {
    return (
      <div
        className={`relative w-full ${heightCls} shrink-0 border-b border-[#4A5772]/45 overflow-hidden`}
        style={{
          background:
            'linear-gradient(180deg, #27233F 0%, #7C445C 52%, #E7B38C 100%)',
        }}>
        <svg
          viewBox="0 0 220 96"
          className="w-full h-full"
          preserveAspectRatio="none"
          shapeRendering="crispEdges">
          <polygon points="108,6 116,24 108,42 100,24" fill="#F0C574" opacity="0.9" />
          <line x1="88" y1="14" x2="132" y2="30" stroke="#62CADF" strokeWidth="1.5" opacity="0.7" />
          <polygon points="0,82 36,44 76,60 118,36 164,56 200,42 220,56 220,82" fill="#2A233D" opacity="0.8" />
          <rect x="0" y="72" width="220" height="24" fill="#1C2438" />
          <rect x="16" y="64" width="188" height="4" fill="#4A5772" />
          <rect x="104" y="46" width="10" height="24" fill="#111827" />
          <circle cx="109" cy="41" r="6" fill="#111827" />
          <polygon points="114,48 134,42 130,51" fill="#ED535F" />
          <polygon points="104,48 86,52 90,45" fill="#62CADF" />
          <rect x="40" y="54" width="6" height="10" fill="#F0C574" />
          <rect x="174" y="54" width="6" height="10" fill="#F0C574" />
        </svg>
        <div className="absolute top-2 left-2.5 px-2 py-0.5 rounded bg-[#111827]/90 border border-[#F0C574] text-[10px] font-black tracking-wider text-[#F0C574]">
          CHAPTERS 1–6 · STORY
        </div>
      </div>
    );
  }

  if (mode === 'TITAN_RAID') {
    return (
      <div
        className={`relative w-full ${heightCls} shrink-0 border-b border-[#4A5772]/45 overflow-hidden`}
        style={{
          background:
            'linear-gradient(180deg, #1E1C34 0%, #4E345A 56%, #8F4340 100%)',
        }}>
        <svg
          viewBox="0 0 220 96"
          className="w-full h-full"
          preserveAspectRatio="none"
          shapeRendering="crispEdges">
          <circle cx="110" cy="40" r="26" fill="none" stroke="#F0C574" strokeWidth="1.8" opacity="0.7" />
          <circle cx="110" cy="40" r="18" fill="none" stroke="#62CADF" strokeWidth="1.2" opacity="0.6" />
          <rect x="26" y="42" width="10" height="54" fill="#354159" />
          <rect x="184" y="42" width="10" height="54" fill="#354159" />
          <polygon points="110,36 52,18 68,40" fill="#F0C574" opacity="0.85" />
          <polygon points="110,36 168,18 152,40" fill="#F0C574" opacity="0.85" />
          <polygon points="110,44 46,44 68,58" fill="#B5A0F0" opacity="0.88" />
          <polygon points="110,44 174,44 152,58" fill="#B5A0F0" opacity="0.88" />
          <polygon points="110,50 64,66 84,72" fill="#62CADF" opacity="0.85" />
          <polygon points="110,50 156,66 136,72" fill="#62CADF" opacity="0.85" />
          <polygon points="110,20 120,38 110,66 100,38" fill="#F7F0E4" />
          <polygon points="110,34 115,42 110,50 105,42" fill="#ED535F" />
          <rect x="0" y="78" width="220" height="18" fill="#354159" />
          <rect x="44" y="80" width="132" height="3" fill="#F0C574" opacity="0.7" />
        </svg>
        <div className="absolute top-2 left-2.5 px-2 py-0.5 rounded bg-[#111827]/90 border border-[#ED535F] text-[10px] font-black tracking-wider text-[#ED535F]">
          3-PHASE GUARDIAN
        </div>
      </div>
    );
  }

  return <RegionArtwork region={region} heightClass={heightCls} />;
}

export function MissionBoardModal({
  difficulty,
  arenaTheme,
  progression,
  hostAuthorizedLevel = 1,
  initialMode = 'FRACTURE_EXPEDITION',
  onSelectDifficulty,
  onSelectArenaTheme,
  onLaunchMode,
  onOpenStoryChronicle,
  onClose,
}: MissionBoardModalProps) {
  const [selectedMode, setSelectedMode] =
    useState<PrimaryExperienceMode>(initialMode);
  const [useDailyVariation, setUseDailyVariation] = useState(false);

  const activeCard =
    MODE_CARDS.find((c) => c.mode === selectedMode) ?? MODE_CARDS[1];
  const selectedRegion =
    REGION_ATLAS.find((r) => r.id === arenaTheme) ?? REGION_ATLAS[0];
  const dailySeed = getDailyChallengeSeed();

  const campaign = progression.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
  const storyTarget = getContinueStoryTarget(campaign, hostAuthorizedLevel);
  const activeStoryCh = getStoryChapterDef(storyTarget.chapterId);
  const activeStoryCp = getStoryCheckpointDef(
    storyTarget.chapterId,
    storyTarget.checkpointId,
  );

  const cardMeta: Record<
    PrimaryExperienceMode,
    {
      icon: ArcadeIconName;
      duration: string;
      rewards: string;
      cta: string;
      accent: string;
    }
  > = {
    STORY: {
      icon: 'fragment',
      duration: storyTarget.isResume
        ? `Checkpoint · ${activeStoryCp.label}`
        : `${activeStoryCh.title}`,
      rewards: storyTarget.isReplay
        ? `${activeStoryCh.replayShards} Echo Shards · Weapon Mastery XP`
        : activeStoryCh.firstClearRewardLabels.slice(0, 3).join(' · '),
      cta: storyTarget.isResume
        ? `Continue Chapter ${activeStoryCh.number}`
        : storyTarget.isReplay
          ? `Replay Chapter ${activeStoryCh.number}`
          : `Start Chapter ${activeStoryCh.number}`,
      accent: THEME.convergenceGold,
    },
    FRACTURE_EXPEDITION: {
      icon: 'mission',
      duration: '5 Regions · Repeatable Adventure',
      rewards: '220+ Echo Shards · Echo Imprints · Regional Shrines',
      cta: useDailyVariation
        ? `Enter Daily · ${selectedRegion.name}`
        : `Enter ${selectedRegion.name}`,
      accent: THEME.sorrowPrimary,
    },
    TITAN_RAID: {
      icon: 'boss',
      duration: '3-Phase Celestial Guardian',
      rewards: '240+ Echo Shards · Seraph Imprint · Titan Techniques',
      cta: 'Challenge The Shattered Seraph',
      accent: THEME.ragePrimary,
    },
  };

  const activeMeta = cardMeta[selectedMode];
  const activeRank = progression.missionRanks[selectedMode];

  const handleLaunch = () => {
    if (selectedMode === 'FRACTURE_EXPEDITION' && useDailyVariation) {
      onLaunchMode('DAILY_CHALLENGE');
      return;
    }
    onLaunchMode(selectedMode);
  };

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={50}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-5 gap-3.5 overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <SectionHeader
            title="WARDEN HALL · DEPLOYMENT"
            subtitle="Story · Regional Expeditions · Titan Raid"
            icon="mission"
            accentColor={THEME.convergenceGold}
          />
          <div className="flex items-center gap-2">
            <span
              style={{fontFamily: THEME.monoFont}}
              className="text-xs font-bold px-2.5 py-1.5 rounded-md bg-[#111827] border border-[#4A5772]/60 text-[#F0C574]">
              LV.{progression.accountLevel} · CLEARED {progression.missionsCompleted}
            </span>
            <GameButton
              variant="secondary"
              size="sm"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}>
              <span>Back</span>
            </GameButton>
          </div>
        </div>

        {/* 2-Region Layout */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto lg:overflow-hidden">
          {/* LEFT: 3 Illustrated Primary Experiences */}
          <div className="lg:col-span-5 flex flex-col gap-3 lg:overflow-y-auto pr-0.5">
            {MODE_CARDS.map((card) => {
              const pMode = card.mode as PrimaryExperienceMode;
              const meta = cardMeta[pMode];
              const isSelected = selectedMode === pMode;
              const rank = progression.missionRanks[pMode];

              return (
                <button
                  key={card.mode}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSelectedMode(pMode);
                  }}
                  style={{
                    backgroundColor: isSelected
                      ? 'rgba(53, 65, 89, 0.94)'
                      : 'rgba(28, 36, 56, 0.9)',
                    borderColor: isSelected
                      ? meta.accent
                      : 'rgba(180, 192, 210, 0.24)',
                  }}
                  className="aura-btn rounded-md text-left border-2 overflow-hidden flex flex-col shrink-0">
                  <PrimaryExperienceArt mode={pMode} region={arenaTheme} />
                  <div className="p-3 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span style={{color: meta.accent}}>
                          <ArcadeIcon name={meta.icon} size={18} />
                        </span>
                        <span
                          style={{fontFamily: THEME.displayFont}}
                          className="text-base sm:text-lg font-black text-[#F7F0E4]">
                          {card.title}
                        </span>
                      </div>
                      {rank ? (
                        <ArcadeIcon name={`rank_${rank}`} size={22} />
                      ) : (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#111827] border border-[#4A5772] text-[#B4C0D2]">
                          READY
                        </span>
                      )}
                    </div>
                    <div
                      style={{color: meta.accent}}
                      className="text-xs font-bold tracking-wide">
                      {meta.duration}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Context-Specific Deployment Dossier */}
          <div
            key={selectedMode}
            className="aura-tab-content lg:col-span-7 rounded-md bg-[#1C2438]/92 border border-[#4A5772]/45 p-4 flex flex-col justify-between gap-4 lg:overflow-y-auto">
            <div className="space-y-4">
              <div className="rounded-md border border-[#4A5772]/50 overflow-hidden bg-[#111827]">
                <PrimaryExperienceArt
                  mode={selectedMode}
                  region={arenaTheme}
                  tall
                />
                <div className="p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3
                        style={{
                          fontFamily: THEME.displayFont,
                          color: THEME.ivory,
                        }}
                        className="text-xl sm:text-2xl font-black leading-tight">
                        {selectedMode === 'STORY'
                          ? activeStoryCh.title
                          : selectedMode === 'TITAN_RAID'
                            ? 'THE SHATTERED SERAPH'
                            : selectedRegion.name}
                      </h3>
                      <div
                        style={{color: activeMeta.accent}}
                        className="text-xs sm:text-sm font-bold mt-0.5">
                        {selectedMode === 'FRACTURE_EXPEDITION'
                          ? selectedRegion.subtitle
                          : activeCard.tag}
                      </div>
                    </div>
                    {activeRank && (
                      <ArcadeIcon name={`rank_${activeRank}`} size={30} />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#F7F0E4]/90 leading-relaxed">
                    {selectedMode === 'STORY'
                      ? activeStoryCh.summary
                      : selectedMode === 'FRACTURE_EXPEDITION'
                        ? selectedRegion.atmosphere
                        : activeCard.desc}
                  </p>
                  <div className="pt-2 border-t border-[#4A5772]/40 flex items-center gap-2 text-xs sm:text-sm font-bold text-[#F0C574]">
                    <ArcadeIcon name="shards" size={16} />
                    <span>{activeMeta.rewards}</span>
                  </div>
                </div>
              </div>

              {/* EXPEDITION REGION SELECTOR (Illustrated Cards with Unique Identities!) */}
              {selectedMode === 'FRACTURE_EXPEDITION' && (
                <div className="space-y-3">
                  <div className="text-xs font-black uppercase tracking-wider text-[#B4C0D2]">
                    Select Expedition Region
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {REGION_ATLAS.filter((r) => r.playableNow).map((reg) => {
                      const active = arenaTheme === reg.id;
                      return (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => {
                            gameAudio.playCrispClick();
                            onSelectArenaTheme(reg.id);
                          }}
                          style={{
                            borderColor: active
                              ? THEME.sorrowPrimary
                              : 'rgba(180, 192, 210, 0.24)',
                            backgroundColor: active ? '#354159' : '#111827',
                          }}
                          className="aura-btn rounded-md border overflow-hidden text-left flex flex-col">
                          <RegionArtwork
                            region={reg.id}
                            heightClass="h-14"
                            badgeLabel={active ? 'SELECTED' : ''}
                          />
                          <div className="p-2 min-w-0">
                            <div className="text-xs font-bold text-[#F7F0E4] truncate">
                              {reg.name}
                            </div>
                            <div className="text-[10px] text-[#B4C0D2] truncate">
                              {reg.subtitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Regional Echo Inhabitants */}
                  <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 p-2.5 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold text-[#62CADF]">
                      Native Echoes:
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(arenaTheme === 'MOON_GARDEN'
                        ? ([
                            'DREAM_WEAVER',
                            'THORN_GUARDIAN',
                            'BLOOM',
                            'LAMENT',
                            'ASTRAL_SERPENT',
                          ] as const)
                        : arenaTheme === 'CRIMSON_SHRINE'
                          ? ([
                              'EMBER_FOX',
                              'SHARDHOUND',
                              'THORN_GUARDIAN',
                              'RAVAGER',
                              'SENTINEL',
                            ] as const)
                          : arenaTheme === 'FORGOTTEN_STATION'
                            ? ([
                                'CRYSTAL_SCARAB',
                                'HOLLOW',
                                'MIMIC',
                                'SENTINEL',
                                'WRAITH',
                              ] as const)
                            : arenaTheme === 'GLASS_SANCTUARY'
                              ? ([
                                  'ASTRAL_SERPENT',
                                  'DREAM_WEAVER',
                                  'CRYSTAL_SCARAB',
                                  'WRAITH',
                                  'SENTINEL',
                                ] as const)
                              : ([
                                  'HOLLOW',
                                  'EMBER_FOX',
                                  'CRYSTAL_SCARAB',
                                  'DREAM_WEAVER',
                                  'THORN_GUARDIAN',
                                  'ASTRAL_SERPENT',
                                ] as const)
                      ).map((k) => (
                        <div
                          key={k}
                          title={k.replace('_', ' ')}
                          className="rounded border border-[#4A5772] overflow-hidden">
                          <CreaturePortrait kind={k} size={28} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Optional Daily Variation */}
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setUseDailyVariation((v) => !v);
                    }}
                    style={{
                      borderColor: useDailyVariation
                        ? THEME.sorrowPrimary
                        : 'rgba(180, 192, 210, 0.24)',
                      backgroundColor: useDailyVariation
                        ? 'rgba(22, 45, 62, 0.92)'
                        : 'rgba(17, 24, 39, 0.9)',
                    }}
                    className="aura-btn rounded-md w-full p-2.5 border text-left flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[#62CADF] uppercase flex items-center gap-2 flex-wrap">
                        <span>Daily Seeded Variation</span>
                        <span style={{fontFamily: THEME.monoFont}}>
                          ({dailySeed.dateKey})
                        </span>
                      </div>
                      <div className="text-xs text-[#F7F0E4] font-semibold mt-0.5 truncate">
                        {dailySeed.mod.title} — {dailySeed.mod.desc}
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded text-xs font-black shrink-0 border ${
                        useDailyVariation
                          ? 'bg-[#62CADF] text-[#111827] border-[#F7F0E4]'
                          : 'bg-[#1C2438] text-[#B4C0D2] border-[#4A5772]'
                      }`}>
                      {useDailyVariation ? 'ON' : 'OFF'}
                    </span>
                  </button>
                </div>
              )}

              {/* STORY SUMMARY & CHRONICLE */}
              {selectedMode === 'STORY' && (
                <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 p-3.5 text-xs sm:text-sm space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[#F0C574] font-bold">
                    <span>Region: {activeStoryCh.regionName}</span>
                    <span>
                      Completed: {campaign.completedChapters.length}/6 Chapters
                    </span>
                  </div>
                  {storyTarget.isResume && (
                    <div className="px-3 py-2 rounded bg-[#1C2438] border border-[#F0C574]/55 text-xs text-[#F7F0E4]">
                      <strong className="text-[#F0C574]">
                        Saved Checkpoint:{' '}
                      </strong>
                      {activeStoryCp.label} — {activeStoryCp.objectiveSummary}
                    </div>
                  )}
                  {onOpenStoryChronicle && (
                    <GameButton
                      variant="sorrow"
                      size="sm"
                      icon="journal"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onOpenStoryChronicle();
                      }}
                      className="w-full">
                      <span>Open Story Chronicle · Chapter Select</span>
                    </GameButton>
                  )}
                </div>
              )}

              {/* TITAN RAID GUARDIAN PROFILE */}
              {selectedMode === 'TITAN_RAID' && (
                <div className="rounded-md bg-[#111827] border border-[#ED535F]/55 p-3.5 text-xs sm:text-sm flex items-start gap-3">
                  <div className="rounded border-2 border-[#F0C574] shrink-0 overflow-hidden">
                    <CreaturePortrait kind="MOURNING_KING" size={60} />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                      <span className="text-[#ED535F]">
                        Arena: Celestial Sanctuary
                      </span>
                      <span className="text-[#F0C574]">
                        {progression.mourningKingDefeated
                          ? 'DEFEATED · REPEATABLE'
                          : 'ACTIVE GUARDIAN'}
                      </span>
                    </div>
                    <p className="text-[#F7F0E4]/88 leading-snug">
                      Six-winged celestial guardian with cathedral filigree armor, kintsugi porcelain mask, sweeping shockwave phases, and exposed Memory weak points in Sorrow.
                    </p>
                  </div>
                </div>
              )}

              {/* Active Bounties (Expedition) */}
              {selectedMode === 'FRACTURE_EXPEDITION' &&
                progression.activeBounties.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {progression.activeBounties.slice(0, 2).map((bp) => {
                      const def = BOUNTY_CATALOG.find((b) => b.id === bp.id);
                      if (!def) return null;
                      return (
                        <div
                          key={bp.id}
                          className="rounded-md bg-[#111827] border border-[#4A5772]/45 px-3 py-2 text-xs flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#F7F0E4] truncate">
                            {def.title}
                          </span>
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="text-[#F0C574] font-bold shrink-0">
                            {bp.progress}/{def.target}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

              {/* Difficulty Selector */}
              <div className="space-y-1.5">
                <div className="text-xs font-black uppercase tracking-wider text-[#B4C0D2]">
                  Threat Difficulty
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['NORMAL', 'HARD', 'NIGHTMARE'] as DifficultyTier[]).map(
                    (dtTier) => (
                      <button
                        key={dtTier}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          onSelectDifficulty(dtTier);
                        }}
                        className={`aura-btn rounded-md py-2.5 px-2 border text-xs sm:text-sm font-bold ${
                          difficulty === dtTier
                            ? DIFFICULTY_TIERS[dtTier].badgeClass
                            : 'bg-[#111827] border-[#4A5772]/60 text-[#B4C0D2] hover:text-[#F7F0E4]'
                        }`}>
                        {DIFFICULTY_TIERS[dtTier].label}
                      </button>
                    ),
                  )}
                </div>
              </div>
            </div>

            {/* Primary Launch CTA */}
            <GameButton
              variant="primary"
              size="lg"
              icon={activeMeta.icon}
              onClick={handleLaunch}
              className="w-full uppercase tracking-wider">
              <span>{activeMeta.cta}</span>
            </GameButton>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
