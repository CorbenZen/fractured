import React, {useState} from 'react';
import {THEME} from '../constants';
import {
  DEFAULT_STORY_CAMPAIGN,
  getChapterDisplayStatus,
  getContinueStoryTarget,
  getStoryChapterDef,
  getStoryCheckpointDef,
  STORY_CAMPAIGN_CHAPTERS,
} from '../data/storyCampaign';
import type {
  PlayerProgression,
  StoryCampaignChapterDef,
  StoryChapterDisplayStatus,
  StoryChapterId,
  StoryCheckpointId,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {FracturedEmblem, GameButton, SectionHeader} from './AtelierUI';

export interface StoryChronicleModalProps {
  progression: PlayerProgression;
  hostAuthorizedLevel?: number;
  onStartChapter: (
    chapterId: StoryChapterId,
    checkpointId: StoryCheckpointId,
  ) => void;
  onEnterEpilogue?: () => void;
  onClose: () => void;
}

/** Original atmospheric regional illustration for each of the 6 campaign chapters */
export function StoryChapterArtwork({
  chapterId,
  tall = false,
  veiled = false,
}: {
  chapterId: StoryChapterId;
  tall?: boolean;
  veiled?: boolean;
}) {
  const hCls = tall ? 'h-32 sm:h-36' : 'h-20 sm:h-24';

  const renderSvg = () => {
    switch (chapterId) {
      case 'CH1_WORLD_BROKE':
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <defs>
              <linearGradient id="ch1-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#27233F" />
                <stop offset="52%" stopColor="#85475E" />
                <stop offset="100%" stopColor="#E6B289" />
              </linearGradient>
            </defs>
            <rect width="220" height="96" fill="url(#ch1-sky)" />
            <polygon points="109,5 117,22 109,40 101,22" fill="#F0C574" opacity="0.92" />
            <line x1="88" y1="13" x2="132" y2="30" stroke="#62CADF" strokeWidth="1.5" opacity="0.72" />
            <polygon points="0,78 36,44 76,60 118,36 164,56 200,42 220,56 220,78" fill="#2A233D" opacity="0.82" />
            <rect x="0" y="70" width="220" height="26" fill="#1C2438" />
            <rect x="18" y="64" width="184" height="4" fill="#4A5772" />
            <rect x="104" y="45" width="10" height="24" fill="#111827" />
            <circle cx="109" cy="40" r="6" fill="#111827" />
            <polygon points="114,47 134,42 130,50" fill="#ED535F" />
            <polygon points="104,47 86,51 90,44" fill="#62CADF" />
            <rect x="42" y="53" width="6" height="10" fill="#F0C574" />
            <rect x="172" y="53" width="6" height="10" fill="#F0C574" />
          </svg>
        );

      case 'CH2_ECHOES_YESTERDAY':
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <rect width="220" height="96" fill="#162838" />
            <circle cx="164" cy="24" r="14" fill="#F7F0E4" opacity="0.84" />
            <circle cx="164" cy="24" r="22" fill="#62CADF" opacity="0.16" />
            <polygon points="0,72 40,42 82,56 126,38 176,58 220,44 220,72" fill="#223B4E" />
            <path d="M74 72 Q110 26 146 72" fill="none" stroke="#62CADF" strokeWidth="5" opacity="0.68" />
            <circle cx="44" cy="54" r="14" fill="#2C6A7D" />
            <circle cx="182" cy="52" r="15" fill="#2C6A7D" />
            <rect x="0" y="72" width="220" height="24" fill="#254A5C" />
            <rect x="64" y="54" width="5" height="9" fill="#F0C574" />
            <rect x="150" y="54" width="5" height="9" fill="#F0C574" />
            <ellipse cx="110" cy="84" rx="26" ry="4" fill="#62CADF" opacity="0.35" />
          </svg>
        );

      case 'CH3_CITY_NEVER_WOKE':
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <rect width="220" height="96" fill="#2E1A26" />
            <rect x="0" y="34" width="220" height="40" fill="#6E2939" opacity="0.6" />
            <rect x="62" y="24" width="96" height="7" fill="#C23946" />
            <rect x="70" y="34" width="80" height="4" fill="#8C3034" />
            <rect x="78" y="30" width="8" height="44" fill="#4E252A" />
            <rect x="134" y="30" width="8" height="44" fill="#4E252A" />
            <circle cx="34" cy="52" r="16" fill="#ED535F" opacity="0.72" />
            <circle cx="186" cy="50" r="17" fill="#F0C574" opacity="0.65" />
            <rect x="0" y="74" width="220" height="22" fill="#3A2830" />
            <rect x="92" y="74" width="36" height="22" fill="#523C44" />
          </svg>
        );

      case 'CH4_MONSTER_MY_FACE':
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <rect width="220" height="96" fill="#17162E" />
            <polygon points="110,10 132,46 110,82 88,46" fill="#27233F" stroke="#B5A0F0" strokeWidth="2" />
            <polygon points="110,16 110,76 94,46" fill="#ED535F" opacity="0.55" />
            <polygon points="110,16 126,46 110,76" fill="#62CADF" opacity="0.55" />
            <rect x="24" y="0" width="12" height="38" fill="#354159" />
            <rect x="184" y="0" width="12" height="44" fill="#354159" />
            <rect x="20" y="68" width="54" height="6" fill="#4A5772" />
            <rect x="146" y="68" width="54" height="6" fill="#4A5772" />
            <rect x="78" y="80" width="64" height="6" fill="#F0C574" opacity="0.7" />
          </svg>
        );

      case 'CH5_LAST_PROMISE':
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <rect width="220" height="96" fill="#202542" />
            <rect x="0" y="38" width="220" height="32" fill="#4D6A8A" opacity="0.55" />
            <polygon points="44,18 58,48 44,68 30,48" fill="#62CADF" opacity="0.78" />
            <polygon points="176,16 190,46 176,68 162,46" fill="#B5A0F0" opacity="0.78" />
            <circle cx="110" cy="36" r="16" fill="none" stroke="#F0C574" strokeWidth="1.8" opacity="0.72" />
            <rect x="0" y="68" width="220" height="28" fill="#2D4A66" />
            <path d="M74 70 Q110 54 146 70 L146 76 L74 76 Z" fill="#B4C0D2" />
            <line x1="20" y1="82" x2="200" y2="82" stroke="#F7F0E4" strokeWidth="1" opacity="0.3" />
          </svg>
        );

      default:
        return (
          <svg
            viewBox="0 0 220 96"
            className="w-full h-full"
            preserveAspectRatio="none"
            shapeRendering="crispEdges">
            <rect width="220" height="96" fill="#1A1A32" />
            <circle cx="110" cy="40" r="28" fill="none" stroke="#F0C574" strokeWidth="2" opacity="0.78" />
            <circle cx="110" cy="40" r="19" fill="none" stroke="#62CADF" strokeWidth="1.4" opacity="0.65" />
            <polygon points="110,18 124,40 110,62 96,40" fill="#F0C574" opacity="0.88" />
            <polygon points="110,23 110,57 100,40" fill="#ED535F" opacity="0.85" />
            <polygon points="110,23 120,40 110,57" fill="#62CADF" opacity="0.85" />
            <rect x="30" y="66" width="160" height="8" fill="#354159" />
            <rect x="64" y="76" width="92" height="5" fill="#F0C574" opacity="0.65" />
          </svg>
        );
    }
  };

  return (
    <div
      className={`relative w-full ${hCls} shrink-0 border-b border-[#4A5772]/45 overflow-hidden`}>
      <div
        className={
          veiled ? 'w-full h-full opacity-50 saturate-50' : 'w-full h-full'
        }>
        {renderSvg()}
      </div>
    </div>
  );
}

function getStatusBadgeStyle(status: StoryChapterDisplayStatus): {
  label: string;
  bg: string;
  text: string;
  border: string;
} {
  switch (status) {
    case 'COMPLETED':
      return {
        label: 'COMPLETED',
        bg: '#2D473B',
        text: '#F7F0E4',
        border: '#6E9B7D',
      };
    case 'IN_PROGRESS':
      return {
        label: 'IN PROGRESS',
        bg: '#3D3122',
        text: '#F0C574',
        border: '#F0C574',
      };
    case 'AVAILABLE':
      return {
        label: 'AVAILABLE',
        bg: '#162D3E',
        text: '#62CADF',
        border: '#62CADF',
      };
    case 'LOCKED':
      return {
        label: 'LOCKED',
        bg: '#111827',
        text: '#B4C0D2',
        border: '#4A5772',
      };
    default:
      return {
        label: 'UPCOMING',
        bg: '#111827',
        text: '#B4C0D2',
        border: '#4A5772',
      };
  }
}

/**
 * Illustrated 6-Chapter Story Campaign Timeline & Chapter Select.
 * Preserves checkpoint continuation, spoiler protection, and prerequisite gating.
 */
export function StoryChronicleModal({
  progression,
  hostAuthorizedLevel = 1,
  onStartChapter,
  onEnterEpilogue,
  onClose,
}: StoryChronicleModalProps) {
  const campaign = progression.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
  const continueTarget = getContinueStoryTarget(campaign, hostAuthorizedLevel);
  const [selectedId, setSelectedId] = useState<StoryChapterId>(
    continueTarget.chapterId,
  );

  const currentChapter = getStoryChapterDef(continueTarget.chapterId);
  const currentCheckpoint = getStoryCheckpointDef(
    continueTarget.chapterId,
    continueTarget.checkpointId,
  );

  const selected: StoryCampaignChapterDef =
    STORY_CAMPAIGN_CHAPTERS.find((c) => c.id === selectedId) ??
    STORY_CAMPAIGN_CHAPTERS[0];
  const selectedStatus = getChapterDisplayStatus(
    selected,
    campaign,
    hostAuthorizedLevel,
  );
  const selectedBadge = getStatusBadgeStyle(selectedStatus);
  const canPlay =
    selectedStatus === 'AVAILABLE' ||
    selectedStatus === 'IN_PROGRESS' ||
    selectedStatus === 'COMPLETED';
  const hasSavedCheckpoint =
    campaign.activeChapterId === selected.id &&
    campaign.activeCheckpointId !== null &&
    campaign.activeCheckpointId !== selected.checkpoints[0]?.id;
  const activeCheckpoint = hasSavedCheckpoint
    ? getStoryCheckpointDef(selected.id, campaign.activeCheckpointId)
    : null;
  const alreadyClaimedFirstClear = campaign.claimedFirstClearRewards.includes(
    selected.id,
  );

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={54}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-5 gap-3.5 overflow-hidden">
        {/* Header + Prominent Current Chapter Continuation Action */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <FracturedEmblem size={28} />
            <SectionHeader
              title="STORY CHRONICLE"
              subtitle="Six-Chapter Campaign Timeline & Saved Checkpoints"
              accentColor={THEME.convergenceGold}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              style={{fontFamily: THEME.monoFont, color: THEME.convergenceGold}}
              className="text-xs font-bold px-2.5 py-1.5 rounded-md bg-[#111827] border border-[#4A5772]/60">
              {campaign.completedChapters.length}/6 CLEARED
            </span>
            <GameButton
              variant="primary"
              size="sm"
              icon="play"
              onClick={() => {
                onStartChapter(currentChapter.id, currentCheckpoint.id);
              }}>
              <span>Continue Ch.{currentChapter.number}</span>
            </GameButton>
            <GameButton
              variant="secondary"
              size="sm"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}>
              <span>Close</span>
            </GameButton>
          </div>
        </div>

        {/* 2-Column Campaign Timeline | Chapter Folio */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-y-auto lg:overflow-hidden">
          {/* LEFT: 6-Chapter Illustrated Timeline */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 lg:overflow-y-auto pr-0.5 content-start">
            {STORY_CAMPAIGN_CHAPTERS.map((ch) => {
              const st = getChapterDisplayStatus(
                ch,
                campaign,
                hostAuthorizedLevel,
              );
              const badge = getStatusBadgeStyle(st);
              const isSel = ch.id === selected.id;
              const veiled = st === 'LOCKED' || st === 'UPCOMING';
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSelectedId(ch.id);
                  }}
                  style={{
                    borderColor: isSel
                      ? THEME.convergenceGold
                      : 'rgba(180, 192, 210, 0.24)',
                    backgroundColor: isSel ? '#354159' : '#1C2438',
                  }}
                  className="aura-btn rounded-md border text-left overflow-hidden flex flex-col">
                  <div className="relative w-full">
                    <StoryChapterArtwork chapterId={ch.id} veiled={veiled} />
                    <span
                      style={{
                        backgroundColor: badge.bg,
                        color: badge.text,
                        borderColor: badge.border,
                        fontFamily: THEME.monoFont,
                      }}
                      className="absolute top-2 right-2 px-2 py-0.5 rounded border text-[9px] font-black tracking-wider">
                      {badge.label}
                    </span>
                    <span
                      style={{fontFamily: THEME.monoFont}}
                      className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#111827]/90 border border-[#4A5772] text-[10px] font-black text-[#F0C574]">
                      CH.0{ch.number}
                    </span>
                  </div>
                  <div className="p-3 space-y-0.5">
                    <div
                      style={{fontFamily: THEME.displayFont}}
                      className="text-xs sm:text-sm font-black text-[#F7F0E4] truncate">
                      {ch.shortTitle}
                    </div>
                    <div className="text-xs text-[#B4C0D2] truncate">
                      {ch.regionName}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: Selected Chapter Folio (Spoiler-Protected for Locked/Upcoming) */}
          <div
            key={selected.id}
            className="aura-tab-content lg:col-span-5 rounded-md bg-[#1C2438] border border-[#4A5772]/45 p-4 flex flex-col justify-between gap-3.5 lg:overflow-y-auto">
            <div className="space-y-3">
              <div className="rounded-md border border-[#4A5772]/50 overflow-hidden bg-[#111827]">
                <StoryChapterArtwork
                  chapterId={selected.id}
                  tall
                  veiled={!canPlay}
                />
                <div className="p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{
                        backgroundColor: selectedBadge.bg,
                        color: selectedBadge.text,
                        borderColor: selectedBadge.border,
                        fontFamily: THEME.monoFont,
                      }}
                      className="px-2 py-0.5 rounded border text-[10px] font-black tracking-wider">
                      {selectedBadge.label}
                    </span>
                    <span className="text-xs font-bold text-[#62CADF]">
                      {selected.regionName}
                    </span>
                  </div>
                  <h3
                    style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                    className="text-base sm:text-lg font-black leading-tight">
                    {selected.title}
                  </h3>
                  <p className="text-xs text-[#F0C574] italic">
                    &ldquo;{selected.centralTheme}&rdquo;
                  </p>
                </div>
              </div>

              {canPlay ? (
                <>
                  <p className="text-xs sm:text-sm text-[#F7F0E4]/92 leading-relaxed">
                    {selected.summary}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#111827] border border-[#4A5772]/45 rounded-md px-3 py-2">
                    <span className="text-[#62CADF] font-bold truncate">
                      Cast: {selected.featuredCast}
                    </span>
                    <span
                      style={{fontFamily: THEME.monoFont}}
                      className="text-[#B4C0D2] shrink-0">
                      {selected.checkpoints.length} Checkpoints
                    </span>
                  </div>

                  {activeCheckpoint && (
                    <div className="rounded-md bg-[#111827] border border-[#F0C574]/65 p-3 text-xs space-y-0.5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-[#F0C574]">
                        Saved Checkpoint Ready
                      </div>
                      <div className="font-bold text-[#F7F0E4]">
                        {activeCheckpoint.label}
                      </div>
                      <div className="text-[#B4C0D2]">
                        {activeCheckpoint.objectiveSummary}
                      </div>
                    </div>
                  )}

                  <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 p-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-black uppercase text-[10px] tracking-wider text-[#B4C0D2]">
                        {alreadyClaimedFirstClear
                          ? 'Replay Rewards'
                          : 'First-Clear Rewards'}
                      </span>
                      <span
                        style={{fontFamily: THEME.monoFont}}
                        className="text-xs font-bold text-[#F0C574]">
                        {alreadyClaimedFirstClear
                          ? `${selected.replayShards} Echo Shards`
                          : `${selected.firstClearShards} Echo Shards`}
                      </span>
                    </div>
                    {alreadyClaimedFirstClear ? (
                      <p className="text-[#B4C0D2]">
                        First-clear collectibles claimed. Replaying grants Echo Shards and Weapon Mastery XP.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-[#F7F0E4]/90">
                        {selected.firstClearRewardLabels.map((lbl, idx) => (
                          <li key={idx}>• {lbl}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 p-4 space-y-2">
                  <div className="text-xs font-black uppercase tracking-wider text-[#B4C0D2]">
                    {selectedStatus === 'UPCOMING'
                      ? 'Upcoming Campaign Chapter'
                      : 'Chapter Locked'}
                  </div>
                  <p className="text-xs sm:text-sm text-[#F7F0E4]/90 leading-relaxed">
                    {selected.spoilerFreeTeaser}
                  </p>
                  <p className="text-xs text-[#B4C0D2]">
                    Complete earlier chapters to unlock this part of Kael&apos;s journey.
                  </p>
                </div>
              )}
            </div>

            {/* Chapter Launch Actions */}
            <div className="space-y-2">
              {canPlay ? (
                hasSavedCheckpoint && activeCheckpoint ? (
                  <>
                    <GameButton
                      variant="primary"
                      size="lg"
                      icon="play"
                      onClick={() => {
                        onStartChapter(selected.id, activeCheckpoint.id);
                      }}
                      className="w-full">
                      <span>Continue · {activeCheckpoint.label}</span>
                    </GameButton>
                    <GameButton
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        onStartChapter(selected.id, selected.checkpoints[0].id);
                      }}
                      className="w-full">
                      <span>
                        Restart Chapter {selected.number} From Beginning
                      </span>
                    </GameButton>
                  </>
                ) : (
                  <>
                    <GameButton
                      variant="primary"
                      size="lg"
                      icon="play"
                      onClick={() => {
                        onStartChapter(selected.id, selected.checkpoints[0].id);
                      }}
                      className="w-full">
                      <span>
                        {selectedStatus === 'COMPLETED'
                          ? `Replay Chapter ${selected.number}`
                          : `Start Chapter ${selected.number}`}
                      </span>
                    </GameButton>
                    {selected.id === 'CH6_CONVERGENCE' &&
                      selectedStatus === 'COMPLETED' &&
                      onEnterEpilogue && (
                        <GameButton
                          variant="sorrow"
                          size="sm"
                          icon="hq"
                          onClick={() => {
                            onEnterEpilogue();
                          }}
                          className="w-full">
                          <span>Play Warden Haven Epilogue</span>
                        </GameButton>
                      )}
                  </>
                )
              ) : (
                <div className="w-full min-h-[44px] rounded-md bg-[#111827] border border-[#4A5772]/45 flex items-center justify-center text-xs font-bold text-[#B4C0D2]">
                  {selectedStatus === 'UPCOMING'
                    ? 'Upcoming · Not Yet Playable'
                    : 'Complete Previous Chapter to Unlock'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
