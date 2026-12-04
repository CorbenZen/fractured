import React, {useState} from 'react';
import {THEME} from '../constants';
import {COMBAT_LESSONS} from '../data/gameData';
import {HQ_NAV_DESTINATIONS} from '../systems/questNavigation';
import type {
  GameMode,
  HqNavTargetId,
  NavigationGuidanceSnapshot,
  TutorialProgressFlags,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon} from './ArcadeIcons';
import {GameButton, SectionHeader} from './AtelierUI';

export interface CombatGuideModalProps {
  isMobile: boolean;
  reducedMotion?: boolean;
  inGameplay?: boolean;
  activeMode?: GameMode;
  navGuidance?: NavigationGuidanceSnapshot;
  menuStorySummary?: {
    chapterTitle: string;
    objectiveSummary: string;
  };
  completedLessons: number[];
  liveFlags: TutorialProgressFlags;
  inDojo: boolean;
  onActivateGuidance?: (hqTarget?: HqNavTargetId) => void;
  onStopGuidance?: () => void;
  onReturnToMainObjective?: () => void;
  onSelectHqTarget?: (targetId: HqNavTargetId) => void;
  onPracticeLesson: (lessonId: number) => void;
  onMarkLessonComplete: (lessonId: number) => void;
  onClose: () => void;
}

/** Illustrated visual demonstration diagram for each of the 8 interactive lessons */
function LessonDiagram({
  lessonId,
  reducedMotion,
}: {
  lessonId: number;
  reducedMotion?: boolean;
}) {
  const common = {
    viewBox: '0 0 180 80',
    className:
      'w-full h-32 rounded-md bg-[#111827] border border-[#4A5772]/60',
    shapeRendering: 'crispEdges' as const,
  };
  const pulseCls = reducedMotion ? '' : 'animate-pulse';

  switch (lessonId) {
    case 1:
      return (
        <svg {...common}>
          <rect x="78" y="16" width="24" height="18" fill="#354159" stroke="#62CADF" strokeWidth="1.5" />
          <text x="90" y="29" textAnchor="middle" fill="#F7F0E4" fontSize="11" fontWeight="bold">W</text>
          <rect x="50" y="40" width="24" height="18" fill="#354159" stroke="#62CADF" strokeWidth="1.5" />
          <text x="62" y="53" textAnchor="middle" fill="#F7F0E4" fontSize="11" fontWeight="bold">A</text>
          <rect x="78" y="40" width="24" height="18" fill="#354159" stroke="#62CADF" strokeWidth="1.5" />
          <text x="90" y="53" textAnchor="middle" fill="#F7F0E4" fontSize="11" fontWeight="bold">S</text>
          <rect x="106" y="40" width="24" height="18" fill="#354159" stroke="#62CADF" strokeWidth="1.5" />
          <text x="118" y="53" textAnchor="middle" fill="#F7F0E4" fontSize="11" fontWeight="bold">D</text>
          <polygon points="90,5 95,12 85,12" fill="#F0C574" className={pulseCls} />
          <polygon points="38,49 46,44 46,54" fill="#F0C574" />
          <polygon points="142,49 134,44 134,54" fill="#F0C574" />
        </svg>
      );
    case 2:
      return (
        <svg {...common}>
          <circle cx="42" cy="40" r="14" fill="#2E1A26" stroke="#ED535F" strokeWidth="2" />
          <text x="42" y="44" textAnchor="middle" fill="#F7F0E4" fontSize="12" fontWeight="bold">1</text>
          <polygon points="62,38 72,38 72,34 78,40 72,46 72,42 62,42" fill="#F0C574" />
          <circle cx="94" cy="40" r="15" fill="#6E2939" stroke="#ED535F" strokeWidth="2" />
          <text x="94" y="44" textAnchor="middle" fill="#F7F0E4" fontSize="12" fontWeight="bold">2</text>
          <polygon points="115,38 125,38 125,34 131,40 125,46 125,42 115,42" fill="#F0C574" />
          <circle cx="148" cy="38" r="18" fill="#ED535F" stroke="#F0C574" strokeWidth="2.5" className={pulseCls} />
          <text x="148" y="43" textAnchor="middle" fill="#F7F0E4" fontSize="13" fontWeight="bold">3!</text>
        </svg>
      );
    case 3:
      return (
        <svg {...common}>
          <ellipse cx="64" cy="52" rx="34" ry="14" fill="#ED535F" opacity="0.24" stroke="#F0C574" strokeWidth="2" />
          <ellipse cx="64" cy="52" rx="18" ry="7" fill="#ED535F" opacity="0.52" />
          <path d="M72 44 Q104 16 138 38" fill="none" stroke="#62CADF" strokeWidth="3" strokeDasharray="4 2" />
          <polygon points="144,41 134,33 136,44" fill="#62CADF" />
          <rect x="144" y="26" width="12" height="26" fill="#F7F0E4" />
          <circle cx="150" cy="20" r="6" fill="#F7F0E4" />
        </svg>
      );
    case 4:
      return (
        <svg {...common}>
          <rect x="24" y="20" width="46" height="40" fill="#2E1A26" stroke="#ED535F" strokeWidth="2" />
          <text x="47" y="44" textAnchor="middle" fill="#ED535F" fontSize="11" fontWeight="bold">RAGE</text>
          <rect x="110" y="20" width="46" height="40" fill="#162D3E" stroke="#62CADF" strokeWidth="2" />
          <text x="133" y="44" textAnchor="middle" fill="#62CADF" fontSize="10" fontWeight="bold">SORROW</text>
          <polygon points="78,31 102,31 102,27 107,33 102,39 102,35 78,35" fill="#F0C574" className={pulseCls} />
          <polygon points="102,45 78,45 78,41 73,47 78,53 78,49 102,49" fill="#F0C574" />
        </svg>
      );
    case 5:
      return (
        <svg {...common}>
          <rect x="22" y="30" width="106" height="18" fill="#1C2438" stroke="#4A5772" strokeWidth="2" />
          <rect x="25" y="33" width="98" height="12" fill="#F0C574" className={pulseCls} />
          <text x="74" y="24" textAnchor="middle" fill="#F0C574" fontSize="10" fontWeight="bold">HOLD → MAX</text>
          <polygon points="150,18 164,40 150,62 136,40" fill="#ED535F" stroke="#F7F0E4" strokeWidth="2" />
        </svg>
      );
    case 6:
      return (
        <svg {...common}>
          <rect x="24" y="20" width="58" height="40" fill="#1C2438" stroke="#ED535F" strokeWidth="2" />
          <text x="53" y="38" textAnchor="middle" fill="#F7F0E4" fontSize="10" fontWeight="bold">[E] SKILL</text>
          <text x="53" y="51" textAnchor="middle" fill="#B4C0D2" fontSize="8">Rupture / Ward</text>
          <rect x="98" y="20" width="58" height="40" fill="#27233F" stroke="#F0C574" strokeWidth="2" />
          <text x="127" y="38" textAnchor="middle" fill="#F0C574" fontSize="10" fontWeight="bold">[R] ULT</text>
          <text x="127" y="51" textAnchor="middle" fill="#B4C0D2" fontSize="8">Frenzy / Lament</text>
        </svg>
      );
    case 7:
      return (
        <svg {...common}>
          <rect x="34" y="24" width="16" height="32" fill="#ED535F" opacity="0.55" stroke="#ED535F" strokeWidth="1.5" />
          <circle cx="42" cy="17" r="6" fill="#ED535F" opacity="0.65" />
          <text x="42" y="68" textAnchor="middle" fill="#ED535F" fontSize="8" fontWeight="bold">ECHO</text>
          <path d="M58 38 L108 38" stroke="#F0C574" strokeWidth="2" strokeDasharray="4 3" />
          <rect x="116" y="24" width="16" height="32" fill="#62CADF" />
          <circle cx="124" cy="17" r="6" fill="#62CADF" />
          <text x="124" y="68" textAnchor="middle" fill="#62CADF" fontSize="8" fontWeight="bold">KAEL</text>
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <polygon points="90,8 122,38 90,68 58,38" fill="#27233F" stroke="#F0C574" strokeWidth="2.5" className={pulseCls} />
          <polygon points="90,14 90,62 66,38" fill="#ED535F" opacity="0.88" />
          <polygon points="90,14 114,38 90,62" fill="#62CADF" opacity="0.88" />
          <polygon points="90,28 100,38 90,48 80,38" fill="#F7F0E4" />
          <text x="90" y="76" textAnchor="middle" fill="#F0C574" fontSize="9" fontWeight="bold">100% RESONANCE → [T]</text>
        </svg>
      );
  }
}

/**
 * Intelligent Guide Assistant & Interactive 8-Lesson Combat Reference.
 * Opens directly on live Quest Navigation & Resonance Trail during gameplay,
 * while preserving the complete Combat Guide as a clean reference tab.
 */
export function CombatGuideModal({
  isMobile,
  reducedMotion,
  inGameplay = false,
  activeMode = 'STORY',
  navGuidance,
  menuStorySummary,
  completedLessons,
  liveFlags,
  inDojo,
  onActivateGuidance,
  onStopGuidance,
  onReturnToMainObjective,
  onSelectHqTarget,
  onPracticeLesson,
  onMarkLessonComplete,
  onClose,
}: CombatGuideModalProps) {
  const [activeTab, setActiveTab] = useState<'QUEST' | 'COMBAT'>(
    inGameplay ? 'QUEST' : 'COMBAT',
  );
  const [selectedId, setSelectedId] = useState<number>(
    COMBAT_LESSONS.find(
      (l) => !completedLessons.includes(l.id) && !liveFlags[l.flagKey],
    )?.id ?? 1,
  );

  const selected =
    COMBAT_LESSONS.find((l) => l.id === selectedId) ?? COMBAT_LESSONS[0];
  const completedCount = COMBAT_LESSONS.filter(
    (l) => completedLessons.includes(l.id) || liveFlags[l.flagKey],
  ).length;
  const isDone =
    completedLessons.includes(selected.id) || liveFlags[selected.flagKey];

  const objBadgeLabel =
    navGuidance?.objectiveType === 'INTERACT'
      ? 'INTERACTION'
      : navGuidance?.objectiveType === 'COMBAT'
        ? 'COMBAT'
        : navGuidance?.objectiveType === 'ABILITY'
          ? 'RESONANCE ABILITY'
          : navGuidance?.objectiveType === 'WAIT'
            ? 'STORY SEQUENCE'
            : navGuidance?.objectiveType === 'DEPLOY'
              ? 'EXTRACTION'
              : navGuidance?.objectiveType === 'DOJO'
                ? 'DOJO EXERCISE'
                : navGuidance?.objectiveType === 'COMPLETE'
                  ? 'COMPLETE'
                  : 'DESTINATION';

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={60}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] flex flex-col p-4 sm:p-5 gap-3.5 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <SectionHeader
            title={activeTab === 'QUEST' ? 'WARDEN GUIDE · RESONANCE TRAIL' : 'WARDEN COMBAT GUIDE'}
            subtitle={
              activeTab === 'QUEST'
                ? 'Live Objective Assistant & Obstacle-Aware Navigation'
                : 'Interactive Illustrated Lessons · Practice in the Training Dojo'
            }
            icon={activeTab === 'QUEST' ? 'trail' : 'guide'}
            accentColor={
              activeTab === 'QUEST'
                ? THEME.convergenceGold
                : THEME.sorrowPrimary
            }
          />
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md p-0.5 bg-[#111827] border border-[#4A5772]/70">
              {inGameplay && (
                <button
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setActiveTab('QUEST');
                  }}
                  className={`aura-btn px-3 py-1.5 rounded text-xs font-bold ${
                    activeTab === 'QUEST'
                      ? 'bg-[#354159] text-[#F0C574] border border-[#F0C574]/60'
                      : 'text-[#B4C0D2] hover:text-[#F7F0E4]'
                  }`}>
                  Current Quest
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  gameAudio.playCrispClick();
                  setActiveTab('COMBAT');
                }}
                className={`aura-btn px-3 py-1.5 rounded text-xs font-bold ${
                  activeTab === 'COMBAT'
                    ? 'bg-[#354159] text-[#62CADF] border border-[#62CADF]/60'
                    : 'text-[#B4C0D2] hover:text-[#F7F0E4]'
                }`}>
                Combat Lessons ({completedCount}/{COMBAT_LESSONS.length})
              </button>
            </div>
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

        {/* Main-Menu Story Summary strip when opened outside active gameplay */}
        {!inGameplay && menuStorySummary && (
          <div className="rounded-md bg-[#111827] border border-[#F0C574]/45 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="text-[11px] font-black uppercase tracking-wider text-[#F0C574]">
                Next Story Objective · {menuStorySummary.chapterTitle}
              </div>
              <div className="text-xs text-[#F7F0E4] mt-0.5">
                {menuStorySummary.objectiveSummary}
              </div>
            </div>
            <span className="text-[11px] font-semibold text-[#B4C0D2]">
              Press Continue Story to enter &amp; activate Resonance Trail
            </span>
          </div>
        )}

        {/* TAB 1: CURRENT QUEST & RESONANCE TRAIL TRACKER */}
        {activeTab === 'QUEST' && inGameplay && navGuidance && (
          <div className="flex-1 min-h-0 overflow-y-auto space-y-3.5 pr-0.5">
            {/* Primary Current Quest Card */}
            <div className="rounded-lg bg-[#111827] border border-[#F0C574]/55 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-[11px] font-black tracking-wider px-2.5 py-0.5 rounded bg-[#27233F] border border-[#F0C574]/60 text-[#F0C574]">
                    CURRENT QUEST · {objBadgeLabel}
                  </span>
                  <span className="text-xs font-bold text-[#B4C0D2]">
                    {navGuidance.missionName}
                  </span>
                </div>
                {navGuidance.trailActive && (
                  <span className="text-[11px] font-black tracking-wider px-2.5 py-0.5 rounded bg-[#2D473B] border border-[#6E9B7D] text-[#D1FAE5]">
                    {navGuidance.isOptionalRoute
                      ? 'OPTIONAL DETOUR ACTIVE'
                      : 'NAVIGATION ACTIVE'}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#B4C0D2]">
                    Required Objective
                  </div>
                  <h3
                    style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                    className="text-lg sm:text-xl font-black mt-0.5">
                    {navGuidance.objectiveTitle}
                  </h3>
                </div>
                {navGuidance.progressLabel && (
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-xs font-black px-2.5 py-1 rounded bg-[#1C2438] border border-[#F0C574]/60 text-[#F0C574]">
                    Progress: {navGuidance.progressLabel}
                  </span>
                )}
              </div>

              <div className="rounded-md bg-[#1C2438] border border-[#4A5772]/55 p-3 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#62CADF]">
                  Exact Next Action &amp; Controls
                </div>
                <p className="text-xs sm:text-sm text-[#F7F0E4] leading-relaxed">
                  {navGuidance.nextAction}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#111827] border border-[#4A5772]/70 text-[#F0C574]">
                    {navGuidance.controlHint}
                  </span>
                </div>
              </div>

              {/* Destination, Remaining Distance & Honest Reachability */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-md bg-[#1C2438]/90 border border-[#4A5772]/45 px-3 py-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#B4C0D2]">
                    Destination
                  </div>
                  <div className="text-sm font-bold text-[#F7F0E4] mt-0.5">
                    {navGuidance.destinationLabel ?? 'Immediate Area / Current Encounter'}
                  </div>
                </div>
                <div className="rounded-md bg-[#1C2438]/90 border border-[#4A5772]/45 px-3 py-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#B4C0D2]">
                    Distance &amp; Route
                  </div>
                  <div
                    style={{fontFamily: THEME.monoFont}}
                    className="text-sm font-bold text-[#F0C574] mt-0.5">
                    {navGuidance.distanceM !== null
                      ? navGuidance.reachable
                        ? `${navGuidance.distanceM}m · ${
                            navGuidance.routeStatus === 'NEAREST_WAYPOINT'
                              ? 'Nearest Waypoint'
                              : navGuidance.routeStatus === 'ROUTED'
                                ? 'Obstacle-Aware Path'
                                : 'Direct Path'
                          }`
                        : 'Destination Unreachable'
                      : 'On-Screen Action'}
                  </div>
                </div>
              </div>

              {navGuidance.routeNote && (
                <div className="rounded-md bg-[#2B1F16] border border-[#F0C574]/65 px-3 py-2 text-xs text-[#FEF3C7]">
                  {navGuidance.routeNote}
                </div>
              )}

              {navGuidance.optionalTip && (
                <div className="rounded-md bg-[#142235] border border-[#62CADF]/45 px-3 py-2 text-xs text-[#E4F6FA]">
                  {navGuidance.optionalTip}
                </div>
              )}

              {/* Primary NAVIGATE / Stop Guidance Action Row */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {navGuidance.canShowTrail && (
                  <GameButton
                    variant="primary"
                    size="md"
                    icon="trail"
                    autoFocus
                    onClick={() => {
                      gameAudio.playPowerupChime();
                      onActivateGuidance?.();
                      onClose();
                    }}
                    className="flex-1 min-w-[180px] uppercase tracking-wider">
                    <span>
                      {navGuidance.trailActive
                        ? 'NAVIGATE · RESUME TRAIL'
                        : 'NAVIGATE'}
                    </span>
                  </GameButton>
                )}
                {navGuidance.isOptionalRoute && onReturnToMainObjective && (
                  <GameButton
                    variant="sorrow"
                    size="md"
                    onClick={() => {
                      gameAudio.playPowerupChime();
                      onReturnToMainObjective();
                      onClose();
                    }}>
                    <span>Return to Main Objective</span>
                  </GameButton>
                )}
                {navGuidance.trailActive && (
                  <GameButton
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onStopGuidance?.();
                    }}>
                    <span>Stop Guidance</span>
                  </GameButton>
                )}
                <GameButton
                  variant="ghost"
                  size="md"
                  icon="guide"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setActiveTab('COMBAT');
                  }}>
                  <span>Combat Lessons</span>
                </GameButton>
              </div>
            </div>

            {/* Warden Haven Destination Selector (HQ Only) */}
            {activeMode === 'HQ' && (
              <div className="rounded-lg bg-[#111827] border border-[#4A5772]/55 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-[#F0C574]">
                      Warden Haven Directory
                    </div>
                    <p className="text-xs text-[#B4C0D2]">
                      Choose any village landmark or companion to guide Kael cleanly along plazas and bridges.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {HQ_NAV_DESTINATIONS.map((dest) => {
                    const selectedDest = navGuidance.hqTargetId === dest.id;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playPowerupChime();
                          onSelectHqTarget?.(dest.id);
                          onActivateGuidance?.(dest.id);
                          onClose();
                        }}
                        style={{
                          borderColor: selectedDest
                            ? THEME.convergenceGold
                            : 'rgba(180, 192, 210, 0.24)',
                        }}
                        className={`aura-btn rounded-md p-2.5 border text-left flex items-center justify-between gap-2 ${
                          selectedDest
                            ? 'bg-[#2A334A]'
                            : 'bg-[#1C2438] hover:bg-[#27324A]'
                        }`}>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F7F0E4]">
                            {dest.label}
                          </div>
                          <div className="text-[11px] text-[#B4C0D2]">
                            {dest.subtitle}
                          </div>
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#111827] border border-[#F0C574]/55 text-[#F0C574] shrink-0">
                          Guide Me
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: PRESERVED 8-LESSON INTERACTIVE COMBAT GUIDE */}
        {activeTab === 'COMBAT' && (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto md:overflow-hidden">
            <div className="md:col-span-5 grid grid-cols-2 md:grid-cols-1 gap-2 md:overflow-y-auto pr-0.5 content-start">
              {COMBAT_LESSONS.map((lesson) => {
                const done =
                  completedLessons.includes(lesson.id) ||
                  liveFlags[lesson.flagKey];
                const active = lesson.id === selected.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setSelectedId(lesson.id);
                    }}
                    style={{
                      borderColor: active
                        ? THEME.convergenceGold
                        : done
                          ? '#6E9B7D'
                          : 'rgba(180, 192, 210, 0.24)',
                    }}
                    className={`aura-btn rounded-md p-2.5 border text-left flex items-center justify-between gap-2 ${
                      active ? 'bg-[#354159]' : 'bg-[#1C2438]'
                    }`}>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#F7F0E4] truncate">
                        {lesson.title}
                      </div>
                      <div className="text-[11px] text-[#B4C0D2] truncate">
                        {lesson.shortGoal}
                      </div>
                    </div>
                    <span
                      style={{fontFamily: THEME.monoFont}}
                      className={`text-[10px] font-black px-2 py-0.5 rounded shrink-0 ${
                        done
                          ? 'bg-[#2D473B] text-[#B8CBA8] border border-[#6E9B7D]'
                          : 'bg-[#111827] text-[#B4C0D2] border border-[#4A5772]'
                      }`}>
                      {done ? 'DONE' : `0${lesson.id}`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              key={selected.id}
              className="aura-tab-content md:col-span-7 rounded-md bg-[#1C2438] border border-[#4A5772]/45 p-4 flex flex-col justify-between gap-3.5">
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3
                    style={{
                      fontFamily: THEME.displayFont,
                      color: THEME.convergenceGold,
                    }}
                    className="text-base sm:text-xl font-black">
                    {selected.title}
                  </h3>
                  {isDone && (
                    <span className="text-xs font-black px-2.5 py-0.5 rounded bg-[#2D473B] border border-[#6E9B7D] text-[#F7F0E4]">
                      MASTERED
                    </span>
                  )}
                </div>

                <LessonDiagram
                  lessonId={selected.id}
                  reducedMotion={reducedMotion}
                />

                <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 p-3.5 space-y-1.5">
                  <div className="text-xs font-black uppercase tracking-wider text-[#F0C574]">
                    {selected.shortGoal}
                  </div>
                  <p className="text-xs sm:text-sm text-[#F7F0E4] leading-relaxed">
                    {isMobile ? selected.mobilePrompt : selected.desktopPrompt}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <GameButton
                  variant="primary"
                  size="md"
                  icon="attack"
                  onClick={() => {
                    onPracticeLesson(selected.id);
                  }}>
                  <span>
                    {inDojo ? 'Practice This Lesson' : 'Practice in Dojo'}
                  </span>
                </GameButton>
                <GameButton
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    if (!isDone) onMarkLessonComplete(selected.id);
                    const next = COMBAT_LESSONS.find((l) => l.id > selected.id);
                    if (next) setSelectedId(next.id);
                    else onClose();
                  }}>
                  <span>
                    {selected.id < COMBAT_LESSONS.length
                      ? isDone
                        ? 'Next Lesson →'
                        : 'Skip Lesson →'
                      : 'Finish Guide'}
                  </span>
                </GameButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </MenuOverlay>
  );
}
