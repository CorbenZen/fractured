import React, {useState} from 'react';
import {THEME} from '../constants';
import {REGION_ATLAS, WEAPONS} from '../data/gameData';
import {getStoryChapterDef} from '../data/storyCampaign';
import {getWardenRankInfo} from '../systems/wardenScore';
import type {
  ArenaThemeId,
  GameMode,
  Personality,
  PlayerProgression,
  StoryChapterId,
  StoryCheckpointId,
  WardenRunAwardItem,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon, type ArcadeIconName, getWeaponIconName} from './ArcadeIcons';
import {FracturedEmblem, GameButton} from './AtelierUI';
import {CreaturePortrait} from './CreaturePortraits';
import {KaelAnimePortrait} from './KaelPortraits';

export interface MissionResultsModalProps {
  activeMode: GameMode;
  activeStoryChapterId: StoryChapterId;
  isStoryReplayRun: boolean;
  arenaTheme: ArenaThemeId;
  dailyDateKey: string;
  score: number;
  damageDealt: number;
  perfectDodges: number;
  personality: Personality;
  progression: PlayerProgression;
  runEarned: {shards: number; kills: number; masteryXp: number};
  runWardenAwards: WardenRunAwardItem[];
  runAlreadyClaimed: string[];
  runRecords: {
    newBestScore: boolean;
    newBestRank: boolean;
    newBestDailyTime: boolean;
  };
  recentUnlocks: string[];
  recentMemories: string[];
  reducedMotion: boolean;
  reducedFlashing: boolean;
  onReturnHome: () => void;
  onReplayMission: () => void;
  onLaunchNextChapter: (
    chId: StoryChapterId,
    cpId: StoryCheckpointId,
  ) => void;
  onEnterEpilogue: () => void;
}

export const MissionResultsModal = React.memo(function MissionResultsModal({
  activeMode,
  activeStoryChapterId,
  isStoryReplayRun,
  arenaTheme,
  dailyDateKey,
  score,
  damageDealt,
  perfectDodges,
  personality,
  progression,
  runEarned,
  runWardenAwards,
  runAlreadyClaimed,
  runRecords,
  recentUnlocks,
  recentMemories,
  reducedMotion,
  reducedFlashing,
  onReturnHome,
  onReplayMission,
  onLaunchNextChapter,
  onEnterEpilogue,
}: MissionResultsModalProps) {
  const [skipReveal, setSkipReveal] = useState(false);
  const noMotion = skipReveal || reducedMotion || reducedFlashing;

  const grade: 'S' | 'A' | 'B' | 'C' =
    score >= 2800 ? 'S' : score >= 1600 ? 'A' : score >= 800 ? 'B' : 'C';
  const totalWardenEarned = runWardenAwards.reduce(
    (acc, it) => acc + it.points,
    0,
  );
  const rankInfo = getWardenRankInfo(progression.wardenScore);

  const wProg = progression.weapons[progression.equippedWeapon];
  const wRank = wProg?.masteryRank ?? 1;
  const wXp = wProg?.masteryXp ?? 0;
  const wTarget = wRank * 100;
  const hasNewRecord =
    runRecords.newBestScore ||
    runRecords.newBestRank ||
    runRecords.newBestDailyTime;

  const curStoryDef = getStoryChapterDef(activeStoryChapterId);
  const nextStoryDef =
    activeMode === 'STORY' && curStoryDef.nextChapterId
      ? getStoryChapterDef(curStoryDef.nextChapterId)
      : null;
  const isCh6Complete =
    activeMode === 'STORY' && activeStoryChapterId === 'CH6_CONVERGENCE';

  const subtitle =
    activeMode === 'STORY'
      ? `${curStoryDef.title} · ${isStoryReplayRun ? 'Replay Complete' : 'Chapter Cleared'}`
      : activeMode === 'TITAN_RAID'
        ? 'The Shattered Seraph Vanquished'
        : activeMode === 'DAILY_CHALLENGE'
          ? `Daily Expedition · ${dailyDateKey}`
          : `Expedition Complete · ${REGION_ATLAS.find((r) => r.id === arenaTheme)?.name ?? 'Lantern Crossing'}`;

  return (
    <MenuOverlay tone="victory" size="wide" zIndex={45}>
      <div
        onClick={() => setSkipReveal(true)}
        className="rpg-panel w-full max-w-2xl mx-auto max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col p-5 sm:p-6 [@media(max-height:450px)]:p-3 gap-4 [@media(max-height:450px)]:gap-2 border-[#F0C574]/70">
        {/* Header: Portrait + Completion Title + Original Rank Emblem */}
        <div className="w-full flex items-center justify-between gap-3 border-b border-[#4A5772]/45 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            {activeMode === 'TITAN_RAID' ? (
              <div className="rounded-md border-2 border-[#F0C574] shrink-0 overflow-hidden">
                <CreaturePortrait kind="MOURNING_KING" size={50} />
              </div>
            ) : (
              <KaelAnimePortrait
                personality={personality}
                mood={
                  personality === 'CONVERGENCE'
                    ? 'Calm'
                    : personality === 'SORROW'
                      ? 'Grateful'
                      : 'Smug'
                }
                size={50}
              />
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <FracturedEmblem size={15} reducedMotion={reducedMotion} />
                <span
                  style={{color: THEME.convergenceGold}}
                  className="text-xs font-bold uppercase tracking-widest truncate">
                  {subtitle}
                </span>
              </div>
              <h2
                style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                className="text-2xl sm:text-3xl [@media(max-height:450px)]:text-xl leading-tight font-black truncate">
                MISSION COMPLETE
              </h2>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1 shrink-0">
            <div className={noMotion ? '' : 'rank-stamp'}>
              <ArcadeIcon name={`rank_${grade}`} size={46} />
            </div>
            {hasNewRecord && (
              <span
                style={{
                  backgroundColor: THEME.convergenceGold,
                  color: THEME.obsidian,
                }}
                className="px-2 py-0.5 rounded text-[10px] font-black tracking-wider">
                NEW PERSONAL BEST
              </span>
            )}
          </div>
        </div>

        {/* Skip Reveal Button when animation is active */}
        {!skipReveal && !reducedMotion && (
          <div className="flex justify-end -my-2 [@media(max-height:450px)]:hidden">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                gameAudio.playCrispClick();
                setSkipReveal(true);
              }}
              className="text-[11px] font-bold text-[#B4C0D2] hover:text-[#F0C574] underline">
              Skip Reveal ▸
            </button>
          </div>
        )}

        {activeMode === 'STORY' && (
          <div className="w-full rounded-md px-3.5 py-2 bg-[#111827]/85 border-l-4 border-[#F0C574] text-xs sm:text-sm italic text-[#F0C574] [@media(max-height:450px)]:hidden">
            &ldquo;{curStoryDef.centralTheme}&rdquo;
          </div>
        )}

        {/* Completion Statistics */}
        <div className="w-full grid grid-cols-4 gap-2 rounded-md bg-[#1C2438] border border-[#4A5772]/45 p-3 text-center [@media(max-height:450px)]:hidden">
          <div>
            <div className="text-[11px] text-[#B4C0D2] uppercase font-bold">
              Combat Score {runRecords.newBestScore ? '★' : ''}
            </div>
            <div
              style={{fontFamily: THEME.monoFont, color: THEME.ivory}}
              className="text-base sm:text-lg font-black mt-0.5">
              {score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#B4C0D2] uppercase font-bold">
              Echoes
            </div>
            <div
              style={{
                fontFamily: THEME.monoFont,
                color: THEME.convergenceGold,
              }}
              className="text-base sm:text-lg font-black mt-0.5">
              {runEarned.kills}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#B4C0D2] uppercase font-bold">
              Damage
            </div>
            <div
              style={{
                fontFamily: THEME.monoFont,
                color: THEME.ragePrimary,
              }}
              className="text-base sm:text-lg font-black mt-0.5">
              {damageDealt.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#B4C0D2] uppercase font-bold">
              Dodges
            </div>
            <div
              style={{
                fontFamily: THEME.monoFont,
                color: THEME.sorrowPrimary,
              }}
              className="text-base sm:text-lg font-black mt-0.5">
              {perfectDodges}
            </div>
          </div>
        </div>

        {/* Staggered Earned Reward Cards (Clearly Separated from Total Balance!) */}
        <div className="w-full space-y-2 [@media(max-height:450px)]:hidden">
          <div className="flex items-center justify-between text-xs font-bold text-[#B4C0D2]">
            <span className="uppercase tracking-wider">Earned This Run</span>
            {runRecords.newBestDailyTime &&
              progression.dailyBestTimeSec !== null && (
                <span
                  style={{fontFamily: THEME.monoFont}}
                  className="text-[#6E9B7D]">
                  Best Daily Time: {progression.dailyBestTimeSec}s ★
                </span>
              )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {/* Echo Shards Earned Card */}
            <div
              style={{animationDelay: noMotion ? '0ms' : '70ms'}}
              className={`${noMotion ? '' : 'reward-card-pop'} rounded-md bg-[#1C2438] border border-[#F0C574]/70 px-3.5 py-2.5 flex items-center gap-3`}>
              <div className="w-10 h-10 rounded-md bg-[#111827] border border-[#F0C574]/60 flex items-center justify-center shrink-0">
                <ArcadeIcon name="shards" size={22} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-[#B4C0D2] uppercase">
                  Echo Shards Earned
                </div>
                <div
                  style={{
                    fontFamily: THEME.monoFont,
                    color: THEME.convergenceGold,
                  }}
                  className="text-lg font-black leading-tight">
                  +{runEarned.shards.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Weapon Mastery Card */}
            <div
              style={{animationDelay: noMotion ? '0ms' : '150ms'}}
              className={`${noMotion ? '' : 'reward-card-pop'} rounded-md bg-[#1C2438] border border-[#4A5772]/60 px-3.5 py-2.5 flex items-center gap-3`}>
              <div className="w-10 h-10 rounded-md bg-[#111827] border border-[#62CADF]/50 flex items-center justify-center shrink-0 text-[#62CADF]">
                <ArcadeIcon
                  name={getWeaponIconName(progression.equippedWeapon)}
                  size={22}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs font-bold gap-1">
                  <span className="text-[#F7F0E4] truncate">
                    {WEAPONS[progression.equippedWeapon].name} · Rk.{wRank}
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-[#62CADF] shrink-0">
                    +{runEarned.masteryXp} XP
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#111827] mt-1.5 overflow-hidden">
                  <div
                    className="h-full bg-[#62CADF]"
                    style={{
                      width: `${Math.min(100, Math.round((wXp / Math.max(1, wTarget)) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* New Equipment / Discoveries & Recovered Memories Cards */}
        {(recentUnlocks.length > 0 || recentMemories.length > 0) && (
          <div className="w-full space-y-1.5 [@media(max-height:450px)]:hidden">
            <div className="text-xs font-black uppercase tracking-wider text-[#F0C574]">
              New Discoveries &amp; Recovered Memories
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {recentUnlocks.map((uLabel, idx) => {
                const iconName: ArcadeIconName = uLabel.startsWith('Fragment')
                  ? 'fragment'
                  : uLabel.startsWith('Imprint')
                    ? 'soulEcho'
                    : uLabel.startsWith('Outfit')
                      ? 'convergence'
                      : 'weapons';
                return (
                  <div
                    key={`u-${idx}`}
                    style={{
                      animationDelay: noMotion
                        ? '0ms'
                        : `${220 + idx * 65}ms`,
                    }}
                    className={`${noMotion ? '' : 'reward-card-pop'} rounded-md bg-[#1C2438] border border-[#F0C574]/65 px-3 py-2 flex items-center gap-2.5 shadow`}>
                    <span style={{color: THEME.convergenceGold}}>
                      <ArcadeIcon name={iconName} size={18} />
                    </span>
                    <span className="text-xs font-bold text-[#F7F0E4] truncate">
                      {uLabel}
                    </span>
                  </div>
                );
              })}
              {recentMemories.map((mTitle, idx) => (
                <div
                  key={`m-${idx}`}
                  style={{
                    animationDelay: noMotion
                      ? '0ms'
                      : `${240 + (recentUnlocks.length + idx) * 65}ms`,
                  }}
                  className={`${noMotion ? '' : 'reward-card-pop'} rounded-md bg-[#1C2438] border border-[#62CADF]/65 px-3 py-2 flex items-center gap-2.5 shadow`}>
                  <span style={{color: THEME.sorrowPrimary}}>
                    <ArcadeIcon name="journal" size={18} />
                  </span>
                  <span className="text-xs font-bold text-[#F7F0E4] truncate">
                    Memory: {mTitle}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Warden Score Breakdown (Legitimate Persistent Achievements vs Previously Claimed) */}
        <div className="w-full rounded-md bg-[#111827]/92 border border-[#F0C574]/55 p-3.5 space-y-2 [@media(max-height:450px)]:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#4A5772]/40 pb-2">
            <div className="flex items-center gap-2">
              <span
                style={{color: rankInfo.currentRank.accent}}
                className="text-xs font-black uppercase tracking-wider">
                WARDEN SCORE · {rankInfo.currentRank.title}
              </span>
            </div>
            <div
              style={{fontFamily: THEME.monoFont}}
              className="text-xs font-black">
              <span
                className={
                  totalWardenEarned > 0 ? 'text-[#6E9B7D]' : 'text-[#B4C0D2]'
                }>
                +{totalWardenEarned.toLocaleString()} Earned
              </span>
              <span className="text-[#4A5772] mx-1.5">·</span>
              <span className="text-[#F0C574]">
                Lifetime: {progression.wardenScore.toLocaleString()}
              </span>
            </div>
          </div>

          {runWardenAwards.length > 0 ? (
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
              {runWardenAwards.map((aw) => (
                <div
                  key={aw.id}
                  className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#F7F0E4] font-semibold truncate">
                    • {aw.label}
                  </span>
                  <span
                    style={{fontFamily: THEME.monoFont, color: THEME.convergenceGold}}
                    className="font-bold shrink-0">
                    +{aw.points} Warden Score
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[#B4C0D2]">
              No new first-time or personal-best Warden Score milestones claimed on this run.
            </div>
          )}

          {runAlreadyClaimed.length > 0 && (
            <div className="pt-1.5 border-t border-[#4A5772]/35 text-[11px] text-[#94A3B8]">
              Previously claimed: {runAlreadyClaimed.join(' · ')}
            </div>
          )}
        </div>

        {/* Total Echo Shards Balance Footer (Distinguished from Run Earnings) */}
        <div
          style={{fontFamily: THEME.monoFont}}
          className="w-full rounded-md flex flex-wrap items-center justify-between gap-2 bg-[#111827] border border-[#4A5772]/55 px-3.5 py-2 text-xs text-[#B4C0D2] [@media(max-height:450px)]:hidden">
          <span>
            WARDEN LV.{progression.accountLevel} · {rankInfo.currentRank.title}
          </span>
          <span className="flex items-center gap-1.5">
            <ArcadeIcon name="shards" size={14} />
            <span>Total Balance:</span>
            <strong className="text-[#F0C574]">
              {progression.echoShards.toLocaleString()} Echo Shards
            </strong>
          </span>
        </div>

        {/* Prominent Actions: Next Chapter / Epilogue + Return Home + Play Again */}
        <div className="w-full space-y-2">
          {nextStoryDef && nextStoryDef.implemented && (
            <GameButton
              variant="primary"
              size="lg"
              icon="play"
              autoFocus
              onClick={() =>
                onLaunchNextChapter(
                  nextStoryDef.id,
                  nextStoryDef.checkpoints[0].id,
                )
              }
              className="w-full uppercase tracking-wider">
              <span>
                Next · Chapter {nextStoryDef.number}: {nextStoryDef.shortTitle}
              </span>
            </GameButton>
          )}
          {isCh6Complete && (
            <GameButton
              variant="primary"
              size="lg"
              icon="hq"
              autoFocus
              onClick={onEnterEpilogue}
              className="w-full uppercase tracking-wider">
              <span>Enter Warden Haven Epilogue</span>
            </GameButton>
          )}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <GameButton
              variant={nextStoryDef || isCh6Complete ? 'sorrow' : 'primary'}
              size="md"
              icon="hq"
              autoFocus={!nextStoryDef && !isCh6Complete}
              testId="start-button"
              onClick={onReturnHome}
              className="w-full uppercase tracking-wider">
              <span>Return Home</span>
            </GameButton>
            <GameButton
              variant="secondary"
              size="md"
              onClick={onReplayMission}
              className="w-full uppercase tracking-wider">
              <span>
                {activeMode === 'STORY'
                  ? `Replay Chapter ${curStoryDef.number}`
                  : activeMode === 'TITAN_RAID'
                    ? 'Play Again · Guardian'
                    : 'Play Again'}
              </span>
            </GameButton>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
});
