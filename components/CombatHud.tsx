import {Pause} from 'lucide-react';
import React from 'react';
import {THEME} from '../constants';
import type {
  ArenaThemeId,
  CombatNoticeItem,
  GameActionQueue,
  GameMode,
  HudSnapshot,
  MinimapEncounterPin,
  Personality,
  TouchState,
} from '../types';
import {gameAudio} from '../utils';
import {RegionalMapSvg} from './AdventureMapModal';
import {ArcadeIcon, type ArcadeIconName} from './ArcadeIcons';
import {CurrencyDisplay, SegmentedMeter} from './AtelierUI';
import {KaelAnimePortrait} from './KaelPortraits';
import {WardenCompass} from './WardenCompass';

function getMasteryRank(comboCount: number): {
  label: string;
  color: string;
} {
  if (comboCount >= 24)
    return {label: 'TRANSCENDENT', color: THEME.convergenceGold};
  if (comboCount >= 14) return {label: 'RESONANT', color: THEME.sorrowGlow};
  if (comboCount >= 7) return {label: 'UNBROKEN', color: THEME.ragePrimary};
  return {label: 'FOCUSED', color: THEME.muted};
}

export function getSoulAccent(personality: Personality): string {
  if (personality === 'SORROW') return THEME.sorrowPrimary;
  if (personality === 'CONVERGENCE') return THEME.convergenceViolet;
  return THEME.ragePrimary;
}

/**
 * Celestial Modern Action & Ability Tile:
 * Compact single-row design with circular SVG progress ring, clear keycap,
 * smooth state transitions (Ready / Charging / Full Charge / Active / Cooldown / Unavailable),
 * and zero heavy backdrop panels.
 */
const AbilityDockTile = React.memo(function AbilityDockTile({
  keyLabel,
  title,
  cd,
  maxCd,
  iconName,
  accentHex,
  readyHighlight,
  disabled,
  onClick,
  badge,
  chargeRatio = 0,
  isCharging,
  isFullCharge,
  isCasting,
  isReleased,
  activeBuffSec,
  activeBuffMaxSec = 7.0,
}: {
  keyLabel: string;
  title: string;
  cd: number;
  maxCd: number;
  iconName: ArcadeIconName;
  accentHex: string;
  readyHighlight?: boolean;
  disabled?: boolean;
  onClick: () => void;
  badge?: string;
  chargeRatio?: number;
  isCharging?: boolean;
  isFullCharge?: boolean;
  isCasting?: boolean;
  isReleased?: boolean;
  activeBuffSec?: number;
  activeBuffMaxSec?: number;
}) {
  const cdRatio = maxCd > 0 ? Math.min(1, Math.max(0, cd / maxCd)) : 0;
  const isCooling = cd > 0.05;
  const hasBuff = (activeBuffSec ?? 0) > 0.05;
  const buffRatio = hasBuff
    ? Math.min(
        1,
        Math.max(0, (activeBuffSec ?? 0) / Math.max(0.1, activeBuffMaxSec)),
      )
    : 0;
  const chargeNorm = isCharging
    ? Math.min(1, Math.max(0, chargeRatio))
    : 0;
  const chargePct = Math.round(chargeNorm * 100);

  const stateLabel = isFullCharge
    ? 'MAX'
    : isCharging
      ? `${chargePct}%`
      : isCasting
        ? isReleased
          ? 'ACT'
          : 'CAST'
        : hasBuff
          ? `${activeBuffSec!.toFixed(1)}s`
          : disabled
            ? badge ?? null
            : isCooling
              ? `${cd.toFixed(1)}s`
              : badge ?? null;

  const ringColor = isFullCharge || isCasting || hasBuff
    ? THEME.convergenceGold
    : isCharging
      ? THEME.ragePrimary
      : isCooling
        ? THEME.sorrowPrimary
        : accentHex;

  const ringProgress = isCharging
    ? chargeNorm
    : hasBuff
      ? buffRatio
      : isCooling
        ? 1 - cdRatio
        : 1;

  const R = 13;
  const CIRC = 2 * Math.PI * R;
  const dashOffset = CIRC * (1 - ringProgress);

  const borderCol = disabled
    ? 'rgba(74, 87, 114, 0.45)'
    : isFullCharge || isCasting || hasBuff
      ? THEME.convergenceGold
      : isCharging
        ? THEME.ragePrimary
        : isCooling
          ? 'rgba(180, 192, 210, 0.25)'
          : `${accentHex}AA`;

  return (
    <button
      type="button"
      data-ui-interactive="true"
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      style={{
        background: disabled
          ? 'rgba(17, 24, 39, 0.72)'
          : isFullCharge || readyHighlight
            ? 'linear-gradient(180deg, rgba(46, 38, 28, 0.94) 0%, rgba(17, 24, 39, 0.96) 100%)'
            : 'linear-gradient(180deg, rgba(39, 35, 63, 0.88) 0%, rgba(17, 24, 39, 0.95) 100%)',
        borderColor: borderCol,
        boxShadow:
          !disabled && (isFullCharge || isCasting || (!isCooling && readyHighlight))
            ? `0 0 12px ${THEME.convergenceGold}4D`
            : '0 6px 14px rgba(9, 13, 24, 0.48)',
      }}
      className={`aura-btn relative overflow-hidden w-[54px] sm:w-[66px] md:w-[72px] rounded-lg px-1.5 py-1.5 border flex flex-col items-center gap-1 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574] ${
        disabled ? 'opacity-45 cursor-not-allowed' : ''
      }`}>
      {/* Charging fill subtle backdrop */}
      {isCharging && !disabled && (
        <div
          className="absolute inset-x-0 bottom-0 pointer-events-none transition-[height] duration-75"
          style={{
            height: `${chargePct}%`,
            backgroundColor: isFullCharge
              ? 'rgba(240, 197, 116, 0.28)'
              : 'rgba(237, 83, 95, 0.22)',
          }}
        />
      )}

      {/* Top Keycap + State Label */}
      <div className="relative z-10 w-full flex items-center justify-between gap-0.5">
        <span
          style={{fontFamily: THEME.monoFont}}
          className="text-[9px] sm:text-[10px] font-bold px-1 rounded bg-[#111827]/95 border border-[#4A5772]/60 text-[#F7F0E4] leading-tight">
          {keyLabel}
        </span>
        {stateLabel && (
          <span
            style={{
              fontFamily: THEME.monoFont,
              color:
                isFullCharge || isCharging || isCasting || hasBuff
                  ? THEME.convergenceGold
                  : disabled
                    ? THEME.muted
                    : isCooling
                      ? THEME.ivory
                      : accentHex,
            }}
            className="text-[9px] sm:text-[10px] font-bold leading-tight truncate">
            {stateLabel}
          </span>
        )}
      </div>

      {/* Center Circular Progress Ring + Crisp Ability Icon */}
      <div className="relative z-10 w-8 h-8 flex items-center justify-center">
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          className="absolute inset-0 -rotate-90 pointer-events-none">
          <circle
            cx="16"
            cy="16"
            r={R}
            fill="none"
            stroke="rgba(74, 87, 114, 0.35)"
            strokeWidth="2.2"
          />
          {!disabled && (isCooling || isCharging || hasBuff || readyHighlight) && (
            <circle
              cx="16"
              cy="16"
              r={R}
              fill="none"
              stroke={ringColor}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-75"
            />
          )}
        </svg>
        <div
          style={{
            color: disabled
              ? '#64748B'
              : isCooling && !hasBuff
                ? THEME.muted
                : isFullCharge
                  ? THEME.convergenceGold
                  : accentHex,
          }}>
          <ArcadeIcon name={iconName} size={17} />
        </div>
      </div>

      {/* Action Label */}
      <span className="relative z-10 text-[10px] sm:text-[11px] font-bold tracking-tight text-[#F7F0E4] whitespace-nowrap leading-none truncate max-w-full">
        {title}
      </span>
    </button>
  );
});

export const CombatHeaderBar = React.memo(function CombatHeaderBar({
  personality,
  mood,
  hp,
  maxHp,
  resonance,
  charLevel,
  accountLevel,
  echoShards,
  score,
  comboCount,
  switchUnlocked,
  canConvergence,
  activeMode,
  hqZoneName,
  objectiveText,
  objectiveIcon,
  soulShiftAnim,
  reducedMotion,
  onSwitchSoul,
  onOpenGuide,
  onOpenPause,
}: {
  personality: Personality;
  mood: string;
  hp: number;
  maxHp: number;
  resonance: number;
  charLevel: number;
  accountLevel: number;
  echoShards: number;
  score: number;
  comboCount: number;
  switchUnlocked: boolean;
  canConvergence: boolean;
  activeMode: GameMode;
  hqZoneName: string;
  objectiveText: string;
  objectiveIcon: ArcadeIconName;
  soulShiftAnim: boolean;
  reducedMotion: boolean;
  onSwitchSoul: () => void;
  onOpenGuide: () => void;
  onOpenPause: () => void;
}) {
  const soulColor = getSoulAccent(personality);
  const inactiveManifestation: 'RAGE' | 'SORROW' =
    personality === 'SORROW' ? 'RAGE' : 'SORROW';
  const masteryInfo = getMasteryRank(comboCount);

  return (
    <header
      style={{
        backgroundColor: 'rgba(17, 24, 39, 0.94)',
        borderColor: `${soulColor}45`,
      }}
      className="w-full max-w-full overflow-x-hidden flex flex-wrap items-center justify-between gap-2 px-2.5 sm:px-4 py-1.5 border-b shrink-0 z-10 transition-[border-color] duration-200">
      {/* TOP LEFT: Character Portrait, Health, Active Manifestation & Resonance */}
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`relative shrink-0 ${soulShiftAnim ? 'soul-shift-pop' : ''}`}>
            <KaelAnimePortrait
              personality={personality}
              mood={mood}
              lowHp={hp / Math.max(1, maxHp) < 0.28}
              size={40}
            />
            {switchUnlocked && personality !== 'CONVERGENCE' && (
              <button
                type="button"
                data-ui-interactive="true"
                title={`Shift to ${inactiveManifestation} [Q]`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={onSwitchSoul}
                className="aura-btn hidden sm:block absolute -bottom-1 -right-2 rounded overflow-hidden border border-[#4A5772] opacity-90 hover:opacity-100 pointer-events-auto shadow">
                <KaelAnimePortrait
                  personality={inactiveManifestation}
                  mood="Neutral"
                  size={19}
                />
              </button>
            )}
          </div>

          <div className="flex flex-col leading-tight sm:pl-1">
            <div className="flex items-center gap-1.5">
              <span
                style={{color: soulColor}}
                className="transition-colors duration-200">
                <ArcadeIcon
                  name={
                    personality === 'SORROW'
                      ? 'sorrow'
                      : personality === 'CONVERGENCE'
                        ? 'convergence'
                        : 'rage'
                  }
                  size={14}
                />
              </span>
              <span
                style={{color: soulColor}}
                className="text-xs font-black tracking-wider transition-colors duration-200">
                {personality === 'CONVERGENCE' ? 'HARMONY' : personality}
              </span>
              <span
                style={{fontFamily: THEME.monoFont}}
                className="text-[11px] px-1.5 rounded bg-[#1C2438] border border-[#4A5772]/70 text-[#F7F0E4]">
                LV.{charLevel}
              </span>
              {canConvergence && (
                <span
                  style={{
                    backgroundColor: THEME.convergenceGold,
                    color: THEME.obsidian,
                  }}
                  className={`hidden sm:inline-block px-1.5 rounded text-[10px] font-black tracking-wide ${
                    reducedMotion ? '' : 'ring-1 ring-[#B5A0F0]'
                  }`}>
                  CONVERGE [T]
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1">
              <SegmentedMeter
                value={hp}
                max={maxHp}
                segments={8}
                fillColor={THEME.successGreen}
                icon="health"
                widthClass="w-16 sm:w-24"
              />
              <SegmentedMeter
                value={resonance}
                max={100}
                segments={5}
                fillColor={
                  canConvergence || personality === 'CONVERGENCE'
                    ? THEME.convergenceViolet
                    : THEME.convergenceGold
                }
                icon="resonance"
                showNumeric={false}
                widthClass="w-12 sm:w-16"
              />
            </div>
          </div>
        </div>
      </div>

      {/* TOP CENTRE: Current Objective & Progress */}
      <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-md bg-[#1C2438]/95 border border-[#4A5772]/55 max-w-[360px] min-w-0">
        <span
          style={{
            color:
              activeMode === 'HQ'
                ? THEME.gratitudeSage
                : THEME.convergenceGold,
          }}>
          <ArcadeIcon
            name={activeMode === 'HQ' ? 'hq' : objectiveIcon}
            size={14}
          />
        </span>
        <span className="text-xs font-bold text-[#F7F0E4] truncate">
          {activeMode === 'HQ' ? hqZoneName || 'Warden Haven' : objectiveText}
        </span>
      </div>

      {/* TOP RIGHT: Score / Currency + Guide & Pause Access */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0 min-w-0">
        {activeMode === 'HQ' ? (
          <div className="flex items-center gap-1.5">
            <span
              style={{
                fontFamily: THEME.monoFont,
                color: THEME.convergenceGold,
              }}
              className="hidden sm:inline-block px-2 py-1 rounded bg-[#1C2438] border border-[#4A5772]/60 text-xs font-bold">
              LV.{accountLevel}
            </span>
            <CurrencyDisplay shards={echoShards} />
          </div>
        ) : (
          <>
            {comboCount > 0 && (
              <div
                style={{borderColor: masteryInfo.color}}
                className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#1C2438] border text-xs">
                <span
                  style={{
                    fontFamily: THEME.monoFont,
                    color: masteryInfo.color,
                  }}
                  className="font-bold">
                  {comboCount}x
                </span>
                <span
                  style={{color: masteryInfo.color}}
                  className="text-[11px] font-bold tracking-wider">
                  {masteryInfo.label}
                </span>
              </div>
            )}

            <div className="px-2.5 py-0.5 rounded bg-[#1C2438] border border-[#4A5772]/60 flex items-center gap-1.5">
              <span className="text-[10px] font-bold text-[#B4C0D2] uppercase">
                PTS
              </span>
              <span
                style={{
                  fontFamily: THEME.monoFont,
                  color: THEME.convergenceGold,
                }}
                className="text-xs font-bold">
                {score}
              </span>
            </div>
          </>
        )}

        <button
          type="button"
          data-ui-interactive="true"
          title="Open Combat Guide"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onOpenGuide}
          className="aura-btn px-2.5 py-1 rounded bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#62CADF] flex items-center gap-1 pointer-events-auto shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
          <ArcadeIcon name="guide" size={14} />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <button
          type="button"
          data-ui-interactive="true"
          onMouseDown={(e) => e.preventDefault()}
          onClick={onOpenPause}
          className="aura-btn px-2.5 py-1 rounded bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#F7F0E4] flex items-center gap-1 pointer-events-auto shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
          <Pause size={14} />
          <span>Menu</span>
        </button>
      </div>
    </header>
  );
});

export const CombatTopLeftBuffs = React.memo(function CombatTopLeftBuffs({
  counterReadyLeft,
  convergenceLeft,
  frenzyLeft,
  sanctuaryLeft,
  soulEchoLeft,
  soulEchoMode,
  emotionalBalance,
  activeMode,
  reducedMotion,
  embedded = false,
}: {
  counterReadyLeft: number;
  convergenceLeft: number;
  frenzyLeft: number;
  sanctuaryLeft: number;
  soulEchoLeft: number;
  soulEchoMode: 'RAGE' | 'SORROW' | null;
  emotionalBalance: number;
  activeMode: GameMode;
  reducedMotion: boolean;
  embedded?: boolean;
}) {
  const balancePct = Math.round(((emotionalBalance + 100) / 200) * 100);
  const anyVisible =
    counterReadyLeft > 0 ||
    convergenceLeft > 0 ||
    frenzyLeft > 0 ||
    (sanctuaryLeft > 0 && convergenceLeft <= 0) ||
    soulEchoLeft > 0 ||
    (Math.abs(emotionalBalance) >= 18 && activeMode !== 'HQ');
  if (!anyVisible) return null;

  return (
    <div
      className={`${
        embedded ? '' : 'absolute top-2.5 left-2.5 z-20'
      } flex flex-col items-start gap-1.5 pointer-events-none max-w-[220px]`}>
      {counterReadyLeft > 0 && (
        <div
          style={{
            backgroundColor: THEME.convergenceGold,
            color: THEME.obsidian,
            fontFamily: THEME.monoFont,
          }}
          className={`px-2.5 py-0.5 rounded font-black text-xs shadow-lg flex items-center gap-1.5 ${
            reducedMotion ? '' : 'ring-1 ring-[#F7F0E4]'
          }`}>
          <ArcadeIcon name="dodge" size={13} />
          <span>COUNTER {counterReadyLeft.toFixed(1)}s</span>
        </div>
      )}
      {convergenceLeft > 0 && (
        <div
          style={{
            borderColor: THEME.convergenceViolet,
            fontFamily: THEME.monoFont,
          }}
          className="px-2.5 py-0.5 rounded bg-[#1C2438]/92 border text-xs font-black text-[#B5A0F0] flex items-center gap-1.5 shadow">
          <ArcadeIcon name="convergence" size={13} />
          <span>HARMONY {convergenceLeft.toFixed(1)}s</span>
        </div>
      )}
      {frenzyLeft > 0 && (
        <div
          style={{
            borderColor: THEME.ragePrimary,
            fontFamily: THEME.monoFont,
          }}
          className="px-2.5 py-0.5 rounded bg-[#1C2438]/92 border text-xs font-bold text-[#ED535F] flex items-center gap-1.5 shadow">
          <ArcadeIcon name="frenzy" size={13} />
          <span>FRENZY {frenzyLeft.toFixed(1)}s</span>
        </div>
      )}
      {sanctuaryLeft > 0 && convergenceLeft <= 0 && (
        <div
          style={{
            borderColor: THEME.sorrowGlow,
            fontFamily: THEME.monoFont,
          }}
          className="px-2.5 py-0.5 rounded bg-[#1C2438]/92 border text-xs font-bold text-[#62CADF] flex items-center gap-1.5 shadow">
          <ArcadeIcon name="sanctuary" size={13} />
          <span>SANCTUARY {sanctuaryLeft.toFixed(1)}s</span>
        </div>
      )}
      {soulEchoLeft > 0 && (
        <div
          style={{
            borderColor:
              soulEchoMode === 'RAGE'
                ? THEME.ragePrimary
                : THEME.sorrowPrimary,
            fontFamily: THEME.monoFont,
          }}
          className="px-2.5 py-0.5 rounded bg-[#111827]/92 border text-xs font-bold text-[#F7F0E4] flex items-center gap-1.5 shadow">
          <ArcadeIcon name="soulEcho" size={13} />
          <span>ECHO {soulEchoLeft.toFixed(1)}s</span>
        </div>
      )}
      {Math.abs(emotionalBalance) >= 18 && activeMode !== 'HQ' && (
        <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#111827]/88 border border-[#4A5772]/60 text-[10px] font-bold">
          <span style={{color: THEME.ragePrimary}}>R</span>
          <div className="relative w-14 h-1.5 rounded-full bg-gradient-to-r from-[#ED535F]/80 via-[#4A5772] to-[#62CADF]/80">
            <div
              className="absolute top-1/2 -translate-y-1/2 w-1.5 h-2.5 rounded-sm bg-[#F7F0E4]"
              style={{left: `calc(${balancePct}% - 3px)`}}
            />
          </div>
          <span style={{color: THEME.sorrowGlow}}>S</span>
        </div>
      )}
    </div>
  );
});

export const CombatTopRightNav = React.memo(function CombatTopRightNav({
  mode = 'STORY',
  arenaTheme,
  bossActive,
  playerX,
  playerZ,
  playerRotY,
  objectivePos,
  routeEndpointPos,
  routePoints,
  trailActive,
  isOptionalRoute,
  bossPos,
  nearbyEncounters,
  visitedLandmarks,
  discoveredShrines,
  extractionActive,
  objectiveLabel,
  objectiveText,
  objectiveAngleDeg,
  objectiveDistM,
  objectiveIcon,
  objectiveInstruction,
  onOpenMap,
}: {
  mode?: GameMode;
  arenaTheme: ArenaThemeId;
  bossActive: boolean;
  playerX: number;
  playerZ: number;
  playerRotY: number;
  objectivePos: readonly [number, number] | null;
  routeEndpointPos?: readonly [number, number] | null;
  routePoints?: ReadonlyArray<readonly [number, number]>;
  trailActive?: boolean;
  isOptionalRoute?: boolean;
  bossPos: readonly [number, number] | null;
  nearbyEncounters?: readonly MinimapEncounterPin[];
  visitedLandmarks: readonly string[];
  discoveredShrines: readonly string[];
  extractionActive: boolean;
  objectiveLabel: string;
  objectiveText: string;
  objectiveAngleDeg: number | null;
  objectiveDistM: number;
  objectiveIcon: ArcadeIconName;
  objectiveInstruction: string;
  onOpenMap: () => void;
}) {
  return (
    <div
      data-ui-interactive="true"
      className={`absolute top-2.5 right-2.5 z-20 flex-col items-end gap-1.5 ${
        bossActive ? 'hidden md:flex' : 'flex'
      }`}>
      <button
        type="button"
        data-ui-interactive="true"
        title="Open Regional Map [M]"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onOpenMap}
        style={{
          backgroundColor: '#111827',
          borderColor: 'rgba(180, 192, 210, 0.35)',
        }}
        className="aura-btn group relative hidden sm:block w-[118px] h-[100px] rounded-md border hover:border-[#F0C574] overflow-hidden shadow-xl pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
        <RegionalMapSvg
          mode={mode}
          arenaTheme={arenaTheme}
          playerX={playerX}
          playerZ={playerZ}
          playerRotY={playerRotY}
          objectivePos={objectivePos}
          routeEndpointPos={routeEndpointPos}
          routePoints={routePoints}
          trailActive={trailActive}
          isOptionalRoute={isOptionalRoute}
          bossPos={bossPos}
          nearbyEncounters={nearbyEncounters}
          visitedLandmarks={visitedLandmarks}
          discoveredShrines={discoveredShrines}
          extractionActive={extractionActive}
          compact
        />
        <span
          style={{fontFamily: THEME.monoFont}}
          className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-[#111827]/90 border border-[#4A5772]/70 text-[9px] font-bold text-[#F0C574] group-hover:border-[#F0C574]">
          MAP [M]
        </span>
      </button>

      <button
        type="button"
        data-ui-interactive="true"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onOpenMap}
        className="aura-btn sm:hidden px-2.5 py-1 rounded-md bg-[#1C2438]/95 border border-[#4A5772]/70 text-[11px] font-bold text-[#62CADF] flex items-center gap-1 pointer-events-auto shadow">
        <ArcadeIcon name="map" size={13} />
        <span>MAP</span>
      </button>

      <WardenCompass
        objectiveLabel={objectiveLabel || objectiveText}
        objectiveAngleDeg={objectiveAngleDeg}
        objectiveDistM={objectiveDistM}
        objectiveIcon={objectiveIcon}
        instruction={objectiveInstruction}
        alignRight
      />
    </div>
  );
});

export const CombatAbilityDock = React.memo(function CombatAbilityDock({
  hud,
  canConvergence,
  touchRef,
  actionQueueRef,
}: {
  hud: HudSnapshot;
  canConvergence: boolean;
  touchRef: React.MutableRefObject<TouchState>;
  actionQueueRef: React.MutableRefObject<GameActionQueue>;
}) {
  const soulColor = getSoulAccent(hud.personality);

  return (
    <div
      data-ui-interactive="true"
      className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[98vw] pointer-events-none">
      {/* Compact Heavy Charge Bar — ONLY shown while actively charging */}
      {hud.heavyChargeRatio > 0.04 && (
        <div
          style={{
            backgroundColor: 'rgba(17, 24, 39, 0.94)',
            borderColor: hud.heavyMaxReady
              ? THEME.convergenceGold
              : THEME.ragePrimary,
          }}
          className="w-44 rounded-md border px-2.5 py-1 shadow-lg">
          <div className="flex items-center justify-between text-[10px] font-bold mb-0.5">
            <span className="text-[#F7F0E4]">
              {hud.heavyMaxReady
                ? 'FULL CHARGE · RELEASE'
                : hud.heavyChargeRatio >= 0.5
                  ? 'CHARGED'
                  : 'CHARGING'}
            </span>
            <span
              style={{
                fontFamily: THEME.monoFont,
                color: hud.heavyMaxReady
                  ? THEME.convergenceGold
                  : THEME.ragePrimary,
              }}>
              {Math.round(hud.heavyChargeRatio * 100)}%
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[#232D42] overflow-hidden">
            <div
              className="h-full transition-[width] duration-75"
              style={{
                backgroundColor: hud.heavyMaxReady
                  ? THEME.convergenceGold
                  : THEME.ragePrimary,
                width: `${Math.round(hud.heavyChargeRatio * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Single-Row Responsive Action Dock (No oversized dark outer box!) */}
      <div className="flex flex-nowrap justify-center items-end gap-1 sm:gap-1.5 pointer-events-auto">
        <AbilityDockTile
          keyLabel="LMB"
          title="Attack"
          cd={0}
          maxCd={1}
          iconName="attack"
          accentHex={soulColor}
          onClick={() => {
            touchRef.current.taps.attack =
              (touchRef.current.taps.attack ?? 0) + 1;
          }}
        />
        <AbilityDockTile
          keyLabel="RMB"
          title="Heavy"
          cd={hud.heavyCd}
          maxCd={hud.heavyMaxCd}
          iconName="heavy"
          accentHex={THEME.convergenceGold}
          chargeRatio={hud.heavyChargeRatio}
          isCharging={hud.heavyChargeRatio > 0.04}
          isFullCharge={hud.heavyMaxReady}
          isCasting={hud.activeAbilityId === 'HEAVY'}
          isReleased={hud.activeAbilityReleased}
          onClick={() => {
            actionQueueRef.current.heavy += 1;
          }}
        />
        <AbilityDockTile
          keyLabel="SPC"
          title={hud.personality === 'SORROW' ? 'Step' : 'Dodge'}
          cd={hud.dashCd}
          maxCd={hud.dashMaxCd}
          iconName="dodge"
          accentHex={THEME.ivory}
          onClick={() => {
            actionQueueRef.current.dash += 1;
          }}
        />
        <AbilityDockTile
          keyLabel="Q"
          title={
            !hud.switchUnlocked
              ? 'Locked'
              : hud.personality === 'RAGE'
                ? 'Sorrow'
                : 'Rage'
          }
          badge={
            !hud.switchUnlocked
              ? undefined
              : hud.soulEchoCd <= 0
                ? 'ECHO'
                : undefined
          }
          cd={hud.switchCd}
          maxCd={0.65}
          disabled={!hud.switchUnlocked || hud.convergenceLeft > 0}
          iconName="soulEcho"
          accentHex={
            hud.personality === 'RAGE' ? THEME.sorrowGlow : THEME.ragePrimary
          }
          onClick={() => {
            actionQueueRef.current.switchSoul += 1;
          }}
        />
        <AbilityDockTile
          keyLabel="E"
          title={
            hud.carryingCore
              ? 'Pulse'
              : hud.personality === 'CONVERGENCE'
                ? 'Harmony'
                : hud.personality === 'SORROW'
                  ? 'Sanctuary'
                  : 'Rupture'
          }
          cd={hud.specialCd}
          maxCd={hud.specialMaxCd}
          iconName={
            hud.carryingCore
              ? 'corePulse'
              : hud.personality === 'SORROW'
                ? 'sanctuary'
                : 'rupture'
          }
          accentHex={
            hud.carryingCore
              ? THEME.convergenceGold
              : hud.personality === 'CONVERGENCE'
                ? THEME.convergenceViolet
                : hud.personality === 'SORROW'
                  ? THEME.sorrowGlow
                  : THEME.ragePrimary
          }
          isCasting={
            hud.activeAbilityId === 'RUPTURE' ||
            hud.activeAbilityId === 'SANCTUARY' ||
            hud.activeAbilityId === 'CONVERGENCE_SPECIAL' ||
            hud.activeAbilityId === 'CORE_DISCHARGE'
          }
          isReleased={hud.activeAbilityReleased}
          activeBuffSec={
            hud.personality === 'SORROW' || hud.personality === 'CONVERGENCE'
              ? hud.sanctuaryLeft
              : undefined
          }
          activeBuffMaxSec={5.2}
          onClick={() => {
            actionQueueRef.current.special += 1;
          }}
        />
        <AbilityDockTile
          keyLabel="R"
          title={
            hud.personality === 'CONVERGENCE'
              ? 'Dual Ult'
              : hud.personality === 'SORROW'
                ? 'Lament'
                : 'Frenzy'
          }
          cd={hud.ultCd}
          maxCd={hud.ultMaxCd}
          iconName={hud.personality === 'SORROW' ? 'lament' : 'frenzy'}
          accentHex={THEME.convergenceGold}
          isCasting={
            hud.activeAbilityId === 'FRENZY' ||
            hud.activeAbilityId === 'LAMENT' ||
            hud.activeAbilityId === 'CONVERGENCE_ULTIMATE'
          }
          isReleased={hud.activeAbilityReleased}
          activeBuffSec={
            hud.personality === 'RAGE'
              ? hud.frenzyLeft
              : hud.personality === 'CONVERGENCE'
                ? Math.max(hud.frenzyLeft, hud.sanctuaryLeft)
                : hud.sanctuaryLeft
          }
          activeBuffMaxSec={7.0}
          onClick={() => {
            actionQueueRef.current.ultimate += 1;
          }}
        />
        <AbilityDockTile
          keyLabel="T"
          title="Converge"
          cd={0}
          maxCd={1}
          iconName="convergence"
          disabled={
            !canConvergence &&
            hud.convergenceLeft <= 0 &&
            hud.activeAbilityId !== 'CONVERGENCE'
          }
          badge={
            !canConvergence && hud.convergenceLeft <= 0
              ? `${hud.resonance}%`
              : 'RDY'
          }
          readyHighlight={canConvergence}
          isCasting={hud.activeAbilityId === 'CONVERGENCE'}
          isReleased={hud.activeAbilityReleased}
          activeBuffSec={hud.convergenceLeft}
          activeBuffMaxSec={14.0}
          accentHex={THEME.convergenceViolet}
          onClick={() => {
            actionQueueRef.current.convergence += 1;
          }}
        />
      </div>
    </div>
  );
});

export const CombatNotificationStack = React.memo(
  function CombatNotificationStack({
    notices,
    topOffsetClass,
  }: {
    notices: CombatNoticeItem[];
    topOffsetClass: string;
  }) {
    if (notices.length === 0) return null;
    return (
      <div
        className={`absolute left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none max-w-[90vw] ${topOffsetClass}`}>
        {notices.map((n) => (
          <div
            key={n.id}
            style={{
              backgroundColor: 'rgba(17, 24, 39, 0.94)',
              borderColor: n.accent,
              boxShadow: THEME.shadowElevated,
            }}
            className="aura-panel-reveal rounded-md px-3.5 py-1.5 border flex items-center gap-2 whitespace-nowrap">
            <span style={{color: n.accent}}>
              <ArcadeIcon name={n.icon} size={14} />
            </span>
            <span
              style={{color: n.accent}}
              className="text-xs font-black tracking-wider uppercase">
              {n.title}
            </span>
            {n.detail && (
              <span className="text-xs font-semibold text-[#F7F0E4]">
                · {n.detail}
              </span>
            )}
          </div>
        ))}
      </div>
    );
  },
);
