import React from 'react';
import {THEME} from '../constants';
import {REGION_ATLAS} from '../data/gameData';
import {HQ_NPCS, HQ_STATIONS} from '../data/hqLayout';
import {getRegionLandmarks} from '../systems/expeditionDirector';
import {HQ_NAV_DESTINATIONS} from '../systems/questNavigation';
import type {
  ArenaThemeId,
  GameMode,
  HqNavTargetId,
  MinimapEncounterPin,
  NavCustomTarget,
  NavigationGuidanceSnapshot,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon} from './ArcadeIcons';
import {GameButton} from './AtelierUI';

export interface RegionalMapProps {
  mode?: GameMode;
  arenaTheme: ArenaThemeId;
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
  compact?: boolean;
}

export interface AdventureMapModalProps extends RegionalMapProps {
  mode: GameMode;
  storyChapterLabel?: string;
  navGuidance: NavigationGuidanceSnapshot;
  onNavigateMainObjective: () => void;
  onStopGuidance: () => void;
  onSelectCustomTarget: (target: NavCustomTarget) => void;
  onSelectHqTarget: (targetId: HqNavTargetId) => void;
  onClose: () => void;
}

/** Converts world coordinate [-24..24] (or HQ [-16..16]) to shared SVG coordinates [18..282] */
function toMapX(wx: number, isHq = false): number {
  const span = isHq ? 16 : 24;
  return 150 + (Math.max(-span, Math.min(span, wx)) / span) * 126;
}
function toMapY(wz: number, isHq = false): number {
  const span = isHq ? 16 : 24;
  return 130 + (Math.max(-span, Math.min(span, wz)) / span) * 108;
}

/**
 * Shared Miniature Regional Map Illustration used by both the compact Top-Right Minimap
 * and the expanded Adventure Map modal — ensuring 100% coordinate, landmark & Resonance Trail parity.
 */
export const RegionalMapSvg = React.memo(function RegionalMapSvg({
  mode = 'STORY',
  arenaTheme,
  playerX,
  playerZ,
  playerRotY,
  objectivePos,
  routeEndpointPos,
  routePoints,
  trailActive = false,
  isOptionalRoute = false,
  bossPos,
  nearbyEncounters,
  visitedLandmarks,
  discoveredShrines,
  extractionActive,
  compact = false,
}: RegionalMapProps) {
  const isHq = mode === 'HQ';
  const visitedSet = new Set(visitedLandmarks);
  const shrineSet = new Set(discoveredShrines);
  const px = toMapX(playerX, isHq);
  const py = toMapY(playerZ, isHq);
  const playerDeg = Math.round((-playerRotY * 180) / Math.PI);

  const mapBg = isHq
    ? '#172234'
    : arenaTheme === 'MOON_GARDEN'
      ? '#142334'
      : arenaTheme === 'CRIMSON_SHRINE'
        ? '#281A23'
        : arenaTheme === 'FORGOTTEN_STATION'
          ? '#1A242A'
          : arenaTheme === 'GLASS_SANCTUARY'
            ? '#20213A'
            : '#141C2E';

  const waterCol =
    arenaTheme === 'CRIMSON_SHRINE'
      ? '#5C3A45'
      : arenaTheme === 'GLASS_SANCTUARY'
        ? '#557396'
        : '#326078';

  const foliageCol =
    arenaTheme === 'CRIMSON_SHRINE'
      ? '#B66A4E'
      : arenaTheme === 'MOON_GARDEN'
        ? '#5C8F8B'
        : arenaTheme === 'GLASS_SANCTUARY'
          ? '#8B98BC'
          : '#A86E82';

  const routePolyStr =
    routePoints && routePoints.length >= 2
      ? routePoints
          .map((pt) => `${toMapX(pt[0], isHq).toFixed(1)},${toMapY(pt[1], isHq).toFixed(1)}`)
          .join(' ')
      : '';

  const activeBeacon = routeEndpointPos ?? objectivePos;

  return (
    <svg
      viewBox="0 0 300 260"
      className="w-full h-full block"
      style={{backgroundColor: mapBg}}
      shapeRendering="geometricPrecision">
      {/* Ground Frame */}
      <rect x="14" y="14" width="272" height="232" fill="#111827" opacity="0.58" />
      <rect
        x="22"
        y="20"
        width="256"
        height="220"
        fill="none"
        stroke="#4A5772"
        strokeWidth="1.5"
      />

      {isHq ? (
        <>
          {/* WARDEN HAVEN ACCURATE VILLAGE GEOMETRY */}
          {/* Central Tree of Tomorrow Plaza */}
          <circle
            cx={toMapX(0, true)}
            cy={toMapY(-0.5, true)}
            r="42"
            fill="#4B5B6E"
            opacity="0.72"
            stroke="#F0C574"
            strokeWidth="1.2"
          />
          <circle
            cx={toMapX(0, true)}
            cy={toMapY(-0.5, true)}
            r="11"
            fill="#6E9B7D"
            opacity="0.9"
          />
          {/* Lotus Pond + Arched Bridge */}
          <ellipse
            cx={toMapX(0, true)}
            cy={toMapY(9.15, true)}
            rx="28"
            ry="10"
            fill="#326078"
            opacity="0.9"
          />
          <rect
            x={toMapX(-1.2, true)}
            y={toMapY(7.9, true)}
            width={toMapX(1.2, true) - toMapX(-1.2, true)}
            height={toMapY(10.4, true) - toMapY(7.9, true)}
            fill="#A47C5D"
            stroke="#F0C574"
            strokeWidth="1"
          />
          {/* Six Facilities */}
          {HQ_STATIONS.map((st) => {
            const sx = toMapX(st.buildingPos[0], true);
            const sy = toMapY(st.buildingPos[2], true);
            return (
              <g key={st.id}>
                <rect
                  x={sx - 14}
                  y={sy - 11}
                  width="28"
                  height="22"
                  rx="2"
                  fill="#2C384F"
                  stroke="#F0C574"
                  strokeWidth="1.2"
                />
                {!compact && (
                  <text
                    x={sx}
                    y={sy + 20}
                    textAnchor="middle"
                    fill="#F7F0E4"
                    fontSize="7.5"
                    fontWeight="bold">
                    {st.displayName}
                  </text>
                )}
              </g>
            );
          })}
          {/* Allied Wardens */}
          {HQ_NPCS.map((npc) => {
            const nx = toMapX(npc.position[0], true);
            const ny = toMapY(npc.position[2], true);
            return (
              <g key={npc.id}>
                <circle
                  cx={nx}
                  cy={ny}
                  r="4.5"
                  fill="#62CADF"
                  stroke="#111827"
                  strokeWidth="1.2"
                />
                {!compact && (
                  <text
                    x={nx}
                    y={ny + 11}
                    textAnchor="middle"
                    fill="#9BD8DD"
                    fontSize="7"
                    fontWeight="bold">
                    {npc.id}
                  </text>
                )}
              </g>
            );
          })}
        </>
      ) : (
        <>
          {/* North Sanctuary Marble Dais */}
          <circle
            cx={toMapX(0)}
            cy={toMapY(-6.0)}
            r="40"
            fill="#232D42"
            opacity="0.9"
            stroke="#F0C574"
            strokeWidth="1.4"
          />

          {/* Region-Specific Terrain & Architectural Footprints */}
          {arenaTheme === 'LANTERN_CROSSING' && (
            <>
              <ellipse
                cx={toMapX(-16.2)}
                cy={toMapY(14.6)}
                rx="30"
                ry="19"
                fill={foliageCol}
                opacity="0.34"
              />
              <ellipse
                cx={toMapX(16.2)}
                cy={toMapY(14.6)}
                rx="30"
                ry="19"
                fill={foliageCol}
                opacity="0.28"
              />
              <ellipse
                cx={toMapX(15.8)}
                cy={toMapY(-6.2)}
                rx="22"
                ry="14"
                fill={waterCol}
                opacity="0.78"
              />
              <rect
                x={toMapX(-23)}
                y={toMapY(-20)}
                width="36"
                height="26"
                fill="#4B4468"
                opacity="0.72"
              />
              <rect
                x={toMapX(16.5)}
                y={toMapY(-20)}
                width="36"
                height="26"
                fill="#3B4964"
                opacity="0.72"
              />
              <rect
                x={toMapX(-13.3)}
                y={toMapY(10.4)}
                width="22"
                height="18"
                fill="#43536E"
                opacity="0.78"
              />
              <rect
                x={toMapX(9.2)}
                y={toMapY(10.4)}
                width="22"
                height="18"
                fill="#6B4450"
                opacity="0.78"
              />
            </>
          )}
          {arenaTheme === 'MOON_GARDEN' && (
            <>
              <ellipse
                cx={toMapX(-16.5)}
                cy={toMapY(17.0)}
                rx="28"
                ry="18"
                fill={foliageCol}
                opacity="0.38"
              />
              <ellipse
                cx={toMapX(16.5)}
                cy={toMapY(17.0)}
                rx="28"
                ry="18"
                fill={foliageCol}
                opacity="0.38"
              />
              <circle
                cx={toMapX(-20.5)}
                cy={toMapY(0)}
                r="10"
                fill="#7B98A4"
                opacity="0.78"
              />
              <circle
                cx={toMapX(20.5)}
                cy={toMapY(0)}
                r="10"
                fill="#7B98A4"
                opacity="0.78"
              />
            </>
          )}
          {arenaTheme === 'FORGOTTEN_STATION' && (
            <g fill="#4A5772" opacity="0.82">
              <rect
                x={toMapX(-22.8)}
                y={toMapY(-4.2)}
                width="16"
                height={toMapY(4.6) - toMapY(-4.2)}
              />
              <rect
                x={toMapX(20.0)}
                y={toMapY(-4.2)}
                width="16"
                height={toMapY(4.6) - toMapY(-4.2)}
              />
              <rect
                x={toMapX(-14.6)}
                y={toMapY(11.0)}
                width="32"
                height="15"
                fill="#3D4C54"
              />
              <rect
                x={toMapX(7.8)}
                y={toMapY(11.0)}
                width="32"
                height="15"
                fill="#3D4C54"
              />
            </g>
          )}
          {arenaTheme === 'GLASS_SANCTUARY' && (
            <g fill="#62CADF" opacity="0.45" stroke="#B5A0F0" strokeWidth="1">
              <rect
                x={toMapX(-22.6)}
                y={toMapY(-3.6)}
                width="14"
                height={toMapY(3.6) - toMapY(-3.6)}
              />
              <rect
                x={toMapX(20.2)}
                y={toMapY(-3.6)}
                width="14"
                height={toMapY(3.6) - toMapY(-3.6)}
              />
              <polygon
                points={`${toMapX(-11.2)},${toMapY(11.2)} ${toMapX(-9.6)},${toMapY(12.6)} ${toMapX(-11.2)},${toMapY(14.0)} ${toMapX(-12.8)},${toMapY(12.6)}`}
                fill="#A7BDD5"
              />
              <polygon
                points={`${toMapX(11.2)},${toMapY(11.2)} ${toMapX(12.8)},${toMapY(12.6)} ${toMapX(11.2)},${toMapY(14.0)} ${toMapX(9.6)},${toMapY(12.6)}`}
                fill="#A7BDD5"
              />
            </g>
          )}
          {arenaTheme === 'CRIMSON_SHRINE' && (
            <g fill="#8C3034" opacity="0.68">
              <rect
                x={toMapX(-23.2)}
                y={toMapY(-3.0)}
                width="18"
                height={toMapY(3.4) - toMapY(-3.0)}
              />
              <rect
                x={toMapX(19.6)}
                y={toMapY(-3.0)}
                width="18"
                height={toMapY(3.4) - toMapY(-3.0)}
              />
              <rect
                x={toMapX(-22.5)}
                y={toMapY(-19.5)}
                width="34"
                height="24"
                fill="#6E2235"
              />
              <rect
                x={toMapX(16.0)}
                y={toMapY(-19.5)}
                width="34"
                height="24"
                fill="#6E2235"
              />
            </g>
          )}

          {/* Navigable Stone Pathways & Central Plaza */}
          <rect
            x={toMapX(-2.2)}
            y={toMapY(-12)}
            width="23"
            height={toMapY(20) - toMapY(-12)}
            fill="#4A5772"
            opacity="0.65"
          />
          <rect
            x={toMapX(-17)}
            y={toMapY(-0.5)}
            width={toMapX(17) - toMapX(-17)}
            height="14"
            fill="#4A5772"
            opacity="0.58"
          />
          <circle
            cx={toMapX(0)}
            cy={toMapY(1.4)}
            r="20"
            fill="#52627C"
            opacity="0.72"
          />

          {/* Canal Waterway + Three Valid Bridges */}
          <rect
            x="22"
            y={toMapY(5.3)}
            width="256"
            height={toMapY(8.7) - toMapY(5.3)}
            fill={waterCol}
            opacity="0.9"
          />
          <rect
            x={toMapX(-2.3)}
            y={toMapY(5.0)}
            width={toMapX(2.3) - toMapX(-2.3)}
            height={toMapY(9.0) - toMapY(5.0)}
            fill="#A47C5D"
            stroke="#F0C574"
            strokeWidth="1.2"
          />
          <rect
            x={toMapX(-11.4)}
            y={toMapY(5.4)}
            width="10"
            height={toMapY(8.6) - toMapY(5.4)}
            fill="#B4C0D2"
          />
          <rect
            x={toMapX(9.6)}
            y={toMapY(5.4)}
            width="10"
            height={toMapY(8.6) - toMapY(5.4)}
            fill="#62CADF"
            opacity="0.6"
            strokeDasharray="2 2"
            stroke="#F7F0E4"
          />

          {/* Landmarks, Shrines & Extraction Gate */}
          {getRegionLandmarks(arenaTheme).map((lm) => {
            const lx = toMapX(lm.x);
            const ly = toMapY(lm.z);
            const isShrine = lm.kind === 'SHRINE';
            const isExtraction = lm.kind === 'EXTRACTION';
            const isGuardian = lm.kind === 'GUARDIAN';
            const revealed =
              isExtraction ||
              (isGuardian && (Boolean(bossPos) || visitedSet.has(lm.id))) ||
              (isShrine ? shrineSet.has(lm.id) : visitedSet.has(lm.id));

            if (compact && !revealed && !isExtraction) return null;

            if (isShrine && !revealed) {
              return (
                <g key={lm.id} opacity="0.45">
                  <circle cx={lx} cy={ly} r="4" fill="#4A5772" />
                  <text
                    x={lx}
                    y={ly + 11}
                    textAnchor="middle"
                    fill="#B4C0D2"
                    fontSize="7"
                    fontWeight="bold">
                    ???
                  </text>
                </g>
              );
            }

            const dotCol = isExtraction
              ? extractionActive
                ? '#6E9B7D'
                : '#B8CBA8'
              : isGuardian
                ? '#ED535F'
                : isShrine
                  ? '#62CADF'
                  : '#F0C574';
            const r = compact ? 6.2 : 5;

            return (
              <g key={lm.id} opacity={revealed ? 1 : 0.48}>
                <polygon
                  points={`${lx},${ly - r} ${lx + r},${ly} ${lx},${ly + r} ${lx - r},${ly}`}
                  fill={revealed ? dotCol : '#4A5772'}
                  stroke="#111827"
                  strokeWidth="1.2"
                />
                {!compact && (
                  <text
                    x={lx}
                    y={ly + 12}
                    textAnchor="middle"
                    fill={revealed ? '#F7F0E4' : '#B4C0D2'}
                    fontSize="7.5"
                    fontWeight="bold">
                    {revealed ? lm.name : 'Uncharted'}
                  </text>
                )}
              </g>
            );
          })}

          {/* Nearby Relevant Encounters */}
          {nearbyEncounters &&
            nearbyEncounters.map((enc, idx) => {
              const ex = toMapX(enc.x);
              const ey = toMapY(enc.z);
              if (enc.tier === 'RARE') {
                return (
                  <polygon
                    key={`enc-${idx}`}
                    points={`${ex},${ey - 5} ${ex + 5},${ey} ${ex},${ey + 5} ${ex - 5},${ey}`}
                    fill="#B5A0F0"
                    stroke="#F0C574"
                    strokeWidth="1.2"
                  />
                );
              }
              return (
                <circle
                  key={`enc-${idx}`}
                  cx={ex}
                  cy={ey}
                  r={enc.tier === 'ELITE' ? (compact ? 4.8 : 4.2) : compact ? 3.5 : 3}
                  fill={enc.tier === 'ELITE' ? '#F0C574' : '#ED535F'}
                  stroke="#111827"
                  strokeWidth="1"
                />
              );
            })}
        </>
      )}

      {/* Golden / Cyan Resonance Trail Route Polyline (100% synced with 3D Trail & Compass!) */}
      {routePolyStr && (
        <polyline
          points={routePolyStr}
          fill="none"
          stroke={isOptionalRoute ? '#62CADF' : '#F0C574'}
          strokeWidth={compact ? (trailActive ? 2.4 : 1.4) : trailActive ? 2.8 : 1.8}
          strokeDasharray={trailActive ? undefined : '4 3'}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={trailActive ? 0.95 : 0.55}
        />
      )}

      {/* Current Objective / Reachable Route Endpoint Beacon */}
      {activeBeacon && (
        <g>
          <circle
            cx={toMapX(activeBeacon[0], isHq)}
            cy={toMapY(activeBeacon[1], isHq)}
            r={compact ? 12 : 9.5}
            fill="none"
            stroke={isOptionalRoute ? '#62CADF' : '#F0C574'}
            strokeWidth={compact ? 2.2 : 1.8}
            opacity="0.92"
          />
          <polygon
            points={`${toMapX(activeBeacon[0], isHq)},${toMapY(activeBeacon[1], isHq) - 5.5} ${toMapX(activeBeacon[0], isHq) + 5.5},${toMapY(activeBeacon[1], isHq)} ${toMapX(activeBeacon[0], isHq)},${toMapY(activeBeacon[1], isHq) + 5.5} ${toMapX(activeBeacon[0], isHq) - 5.5},${toMapY(activeBeacon[1], isHq)}`}
            fill={isOptionalRoute ? '#62CADF' : '#FFE7B0'}
            stroke="#111827"
            strokeWidth="1"
          />
        </g>
      )}

      {/* Active Guardian Marker */}
      {bossPos && !isHq && (
        <g>
          <circle
            cx={toMapX(bossPos[0])}
            cy={toMapY(bossPos[1])}
            r={compact ? 13 : 9}
            fill="#ED535F"
            opacity="0.35"
          />
          <polygon
            points={`${toMapX(bossPos[0])},${toMapY(bossPos[1]) - (compact ? 9 : 6)} ${toMapX(bossPos[0]) + (compact ? 9 : 6)},${toMapY(bossPos[1]) + (compact ? 6 : 4)} ${toMapX(bossPos[0]) - (compact ? 9 : 6)},${toMapY(bossPos[1]) + (compact ? 6 : 4)}`}
            fill="#ED535F"
            stroke="#F7F0E4"
            strokeWidth="1.4"
          />
        </g>
      )}

      {/* Live Kael Player Position & Facing Arrow */}
      <g transform={`translate(${px}, ${py}) rotate(${playerDeg})`}>
        <circle r={compact ? 11 : 8} fill="#62CADF" opacity="0.32" />
        <polygon
          points={compact ? '0,-10 7,7 0,3 -7,7' : '0,-7 5,5 0,2 -5,5'}
          fill="#F7F0E4"
          stroke="#111827"
          strokeWidth="1.5"
        />
      </g>

      {/* Compass Rose N */}
      <text
        x="274"
        y={compact ? 38 : 34}
        textAnchor="end"
        fill="#F0C574"
        fontSize={compact ? 14 : 10}
        fontWeight="bold">
        N
      </text>
    </svg>
  );
});

/**
 * Full-Size Illustrated Regional Adventure Map & Interactive Waypoint Selector ([M] or click compact minimap).
 */
export function AdventureMapModal({
  mode,
  storyChapterLabel,
  arenaTheme,
  playerX,
  playerZ,
  playerRotY,
  objectivePos,
  bossPos,
  nearbyEncounters,
  visitedLandmarks,
  discoveredShrines,
  extractionActive,
  navGuidance,
  onNavigateMainObjective,
  onStopGuidance,
  onSelectCustomTarget,
  onSelectHqTarget,
  onClose,
}: AdventureMapModalProps) {
  const isHq = mode === 'HQ';
  const region =
    REGION_ATLAS.find((r) => r.id === arenaTheme) ?? REGION_ATLAS[0];
  const visitedSet = new Set(visitedLandmarks);
  const shrineSet = new Set(discoveredShrines);
  const visitedCount = visitedSet.size;

  const selectableRegionalDestinations: NavCustomTarget[] = isHq
    ? []
    : getRegionLandmarks(arenaTheme)
        .filter((lm) => {
          if (lm.kind === 'EXTRACTION') return true;
          if (lm.kind === 'SHRINE') return shrineSet.has(lm.id);
          if (lm.kind === 'GUARDIAN') return Boolean(bossPos) || visitedSet.has(lm.id);
          return visitedSet.has(lm.id);
        })
        .map((lm) => ({
          key: lm.id,
          label: lm.name,
          kind:
            lm.kind === 'SHRINE'
              ? 'SHRINE'
              : lm.kind === 'EXTRACTION'
                ? 'EXTRACTION'
                : 'LANDMARK',
          pos: [lm.x, lm.z] as const,
        }));

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={55}>
      <div className="rpg-panel w-full max-w-3xl max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col p-4 sm:p-5 gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#4A5772]/45">
          <div className="flex items-center gap-2 min-w-0">
            <span style={{color: THEME.convergenceGold}}>
              <ArcadeIcon name="map" size={20} />
            </span>
            <div className="min-w-0">
              <h2
                style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                className="text-lg sm:text-xl font-black leading-none truncate">
                {isHq ? 'WARDEN HAVEN · VILLAGE MAP' : `${region.name.toUpperCase()} · MAP`}
              </h2>
              <p className="text-xs text-[#B4C0D2] mt-0.5 truncate">
                {isHq
                  ? 'Home Village · Click any facility or Warden below to navigate'
                  : mode === 'STORY'
                    ? storyChapterLabel || 'Story Campaign'
                    : mode === 'TITAN_RAID'
                      ? 'Titan Raid · Celestial Sanctuary'
                      : mode === 'DAILY_CHALLENGE'
                        ? 'Daily Seeded Expedition'
                        : 'Regional Expedition'}{' '}
                {!isHq && `· ${visitedCount} Landmarks Charted`}
              </p>
            </div>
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

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
          {/* Left: Expanded Illustrated Map + Legend */}
          <div className="md:col-span-7 space-y-2.5">
            <div
              style={{borderColor: 'rgba(180, 192, 210, 0.28)'}}
              className="relative w-full aspect-[300/260] rounded-md border overflow-hidden shadow-inner">
              <RegionalMapSvg
                mode={mode}
                arenaTheme={arenaTheme}
                playerX={playerX}
                playerZ={playerZ}
                playerRotY={playerRotY}
                objectivePos={objectivePos}
                routeEndpointPos={navGuidance.routeEndpointPos}
                routePoints={navGuidance.routePoints}
                trailActive={navGuidance.trailActive}
                isOptionalRoute={navGuidance.isOptionalRoute}
                bossPos={bossPos}
                nearbyEncounters={nearbyEncounters}
                visitedLandmarks={visitedLandmarks}
                discoveredShrines={discoveredShrines}
                extractionActive={extractionActive}
                compact={false}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-md text-[11px] font-bold text-[#F7F0E4] bg-[#1C2438] border border-[#4A5772]/45 p-2">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#F7F0E4] inline-block shrink-0" />
                <span>Kael (You)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#F0C574] inline-block shrink-0" />
                <span>Main Quest</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#62CADF] inline-block shrink-0" />
                <span>Optional / Shrine</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ED535F] inline-block shrink-0" />
                <span>Echoes / Boss</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#6E9B7D] inline-block shrink-0" />
                <span>Extraction Gate</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-[#A47C5D] inline-block shrink-0" />
                <span>Valid Bridges</span>
              </div>
            </div>
          </div>

          {/* Right: Interactive Map Waypoints & Resonance Trail Controls */}
          <div className="md:col-span-5 flex flex-col gap-2.5">
            {/* Active Quest / Navigation Status Card */}
            <div className="rounded-md bg-[#111827] border border-[#F0C574]/55 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#F0C574]">
                  {navGuidance.isOptionalRoute
                    ? 'OPTIONAL EXPLORATION PIN'
                    : 'REQUIRED QUEST OBJECTIVE'}
                </span>
                {navGuidance.distanceM !== null && (
                  <span
                    style={{fontFamily: THEME.monoFont}}
                    className="text-[11px] font-bold text-[#62CADF]">
                    {navGuidance.distanceM}m
                  </span>
                )}
              </div>
              <div className="text-xs font-black text-[#F7F0E4]">
                {navGuidance.objectiveTitle}
                {navGuidance.progressLabel ? ` · ${navGuidance.progressLabel}` : ''}
              </div>
              <div className="text-[11px] text-[#B4C0D2] leading-snug">
                {navGuidance.destinationLabel
                  ? `Target: ${navGuidance.destinationLabel}`
                  : navGuidance.nextAction}
              </div>
              {navGuidance.routeNote && (
                <div className="rounded bg-[#2B1F16] border border-[#F0C574]/60 px-2 py-1 text-[10px] text-[#FEF3C7]">
                  {navGuidance.routeNote}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {navGuidance.isOptionalRoute ? (
                  <GameButton
                    variant="primary"
                    size="sm"
                    icon="trail"
                    onClick={() => {
                      gameAudio.playPowerupChime();
                      onNavigateMainObjective();
                    }}
                    className="flex-1">
                    <span>Return to Main Objective</span>
                  </GameButton>
                ) : (
                  <GameButton
                    variant="primary"
                    size="sm"
                    icon="trail"
                    onClick={() => {
                      gameAudio.playPowerupChime();
                      onNavigateMainObjective();
                    }}
                    className="flex-1">
                    <span>
                      {navGuidance.trailActive ? 'Navigating' : 'Navigate'}
                    </span>
                  </GameButton>
                )}
                {navGuidance.trailActive && (
                  <GameButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onStopGuidance();
                    }}>
                    <span>Stop</span>
                  </GameButton>
                )}
              </div>
            </div>

            {/* Discovered Locations / Village Facilities Selector */}
            <div className="rounded-md bg-[#111827] border border-[#4A5772]/55 p-3 space-y-2">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#62CADF]">
                {isHq
                  ? 'Village Facilities & Wardens'
                  : 'Discovered Locations (Optional)'}
              </div>
              <div className="grid grid-cols-1 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                {isHq ? (
                  HQ_NAV_DESTINATIONS.map((dest) => {
                    const selected =
                      navGuidance.trailActive &&
                      navGuidance.hqTargetId === dest.id;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playPowerupChime();
                          onSelectHqTarget(dest.id);
                        }}
                        className={`aura-btn rounded px-2.5 py-1.5 border text-left flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-[#2A334A] border-[#F0C574]'
                            : 'bg-[#1C2438] hover:bg-[#27324A] border-[#4A5772]/50'
                        }`}>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F7F0E4] truncate">
                            {dest.label}
                          </div>
                          <div className="text-[10px] text-[#B4C0D2] truncate">
                            {dest.subtitle}
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-[#F0C574] shrink-0">
                          {selected ? 'Active' : 'Go'}
                        </span>
                      </button>
                    );
                  })
                ) : selectableRegionalDestinations.length === 0 ? (
                  <div className="text-[11px] text-[#B4C0D2] py-2">
                    Explore {region.name} to chart landmarks &amp; shrines.
                  </div>
                ) : (
                  selectableRegionalDestinations.map((dest) => {
                    const selected =
                      navGuidance.isOptionalRoute &&
                      navGuidance.targetKey === `opt:${dest.key}`;
                    return (
                      <button
                        key={dest.key}
                        type="button"
                        onClick={() => {
                          gameAudio.playPowerupChime();
                          onSelectCustomTarget(dest);
                        }}
                        className={`aura-btn rounded px-2.5 py-1.5 border text-left flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-[#173047] border-[#62CADF]'
                            : 'bg-[#1C2438] hover:bg-[#27324A] border-[#4A5772]/50'
                        }`}>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F7F0E4] truncate">
                            {dest.label}
                          </div>
                          <div className="text-[10px] text-[#9BD8DD]">
                            {dest.kind === 'EXTRACTION'
                              ? 'Extraction / Entry'
                              : dest.kind === 'SHRINE'
                                ? 'Discovered Shrine'
                                : 'Charted Landmark'}
                          </div>
                        </div>
                        <span className="text-[10px] font-black text-[#62CADF] shrink-0">
                          {selected ? 'Active' : 'Navigate'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
