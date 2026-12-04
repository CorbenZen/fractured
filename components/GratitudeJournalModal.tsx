import React, {useState} from 'react';
import {THEME} from '../constants';
import {GRATITUDE_JOURNAL_ENTRIES} from '../data/gameData';
import type {JournalEntryId, PlayerProgression} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon} from './ArcadeIcons';
import {GameButton, SectionHeader} from './AtelierUI';
import {KaelAnimePortrait} from './KaelPortraits';

export interface GratitudeJournalModalProps {
  progression: PlayerProgression;
  onClose: () => void;
}

/** Original atmospheric pixel-art memory illustrations for every Gratitude Journal entry */
function JournalMemoryIllustration({id}: {id: JournalEntryId}) {
  if (id === 'THE_FIRST_RAIN') {
    return (
      <svg
        viewBox="0 0 260 120"
        className="w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="crispEdges">
        <defs>
          <linearGradient id="j-rain-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#162436" />
            <stop offset="100%" stopColor="#2B4257" />
          </linearGradient>
        </defs>
        <rect width="260" height="120" fill="url(#j-rain-sky)" />
        <polygon points="0,84 48,46 106,68 164,42 222,64 260,52 260,84" fill="#1D2E42" />
        <rect x="0" y="82" width="260" height="38" fill="#3B4558" />
        <rect x="0" y="82" width="260" height="3" fill="#65768C" />
        <rect x="14" y="24" width="66" height="58" fill="#252E42" />
        <rect x="24" y="34" width="42" height="34" fill="#F0C574" />
        <rect x="43" y="34" width="4" height="34" fill="#49382F" />
        <rect x="24" y="49" width="42" height="4" fill="#49382F" />
        <polygon points="24,82 78,82 118,120 12,120" fill="#F0C574" opacity="0.18" />
        <rect x="156" y="72" width="18" height="14" fill="#A97855" />
        <rect x="164" y="54" width="3" height="18" fill="#6E9B7D" />
        <rect x="156" y="60" width="8" height="4" fill="#6E9B7D" />
        <rect x="167" y="56" width="9" height="4" fill="#B8CBA8" />
        <rect x="162" y="48" width="7" height="6" fill="#EAB0C5" />
        {[34, 62, 94, 124, 148, 186, 212, 238, 108, 198].map((rx, i) => (
          <rect
            key={i}
            x={rx}
            y={10 + (i % 4) * 18}
            width="2"
            height="10"
            fill="#62CADF"
            opacity="0.65"
          />
        ))}
        <ellipse cx="128" cy="100" rx="14" ry="3" fill="none" stroke="#62CADF" strokeWidth="1.5" opacity="0.65" />
        <ellipse cx="204" cy="96" rx="10" ry="2.5" fill="none" stroke="#62CADF" strokeWidth="1.2" opacity="0.5" />
      </svg>
    );
  }

  if (id === 'THE_LAST_FLOWER') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#2A3A36" />
        <rect x="0" y="0" width="260" height="72" fill="#3B495C" />
        <rect x="0" y="42" width="260" height="30" fill="#8E676E" opacity="0.55" />
        <rect x="0" y="72" width="260" height="48" fill="#646C6E" />
        <path d="M126 72 L132 94 L122 120" stroke="#1C222B" strokeWidth="4" fill="none" />
        <path d="M132 94 L156 106" stroke="#1C222B" strokeWidth="2.5" fill="none" />
        <circle cx="130" cy="48" r="24" fill="#F0C574" opacity="0.18" />
        <rect x="128" y="54" width="4" height="38" fill="#6E9B7D" />
        <rect x="118" y="68" width="10" height="5" fill="#B8CBA8" />
        <rect x="132" y="62" width="10" height="5" fill="#6E9B7D" />
        <rect x="120" y="42" width="20" height="14" fill="#F7F0E4" />
        <rect x="126" y="46" width="8" height="6" fill="#F0C574" />
      </svg>
    );
  }

  if (id === 'LOST_KEEPSAKE') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#27233F" />
        <rect x="34" y="68" width="192" height="52" fill="#596475" />
        <rect x="30" y="64" width="200" height="8" fill="#8C95A3" />
        <circle cx="130" cy="54" r="18" fill="#F0C574" opacity="0.18" />
        <circle cx="130" cy="54" r="11" fill="none" stroke="#F0C574" strokeWidth="4" />
        <rect x="128" y="51" width="4" height="6" fill="#62CADF" />
        <path d="M139 58 L164 76 L156 80 L135 64" fill="#ED535F" />
        <rect x="182" y="48" width="10" height="16" fill="#F7F0E4" />
        <rect x="185" y="40" width="4" height="8" fill="#F0C574" />
      </svg>
    );
  }

  if (id === 'WARM_CUP') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#2E1A26" />
        <rect x="0" y="76" width="260" height="44" fill="#765442" />
        <rect x="0" y="74" width="260" height="5" fill="#B88967" />
        <rect x="196" y="12" width="18" height="24" fill="#F0C574" />
        <circle cx="205" cy="24" r="24" fill="#F0C574" opacity="0.16" />
        <rect x="108" y="50" width="38" height="26" fill="#F7F0E4" />
        <rect x="146" y="55" width="9" height="14" fill="none" stroke="#F7F0E4" strokeWidth="3.5" />
        <rect x="114" y="54" width="26" height="4" fill="#593B2A" />
        <rect x="118" y="34" width="3" height="12" fill="#F7F0E4" opacity="0.55" />
        <rect x="128" y="26" width="3" height="18" fill="#F7F0E4" opacity="0.7" />
        <rect x="138" y="36" width="3" height="10" fill="#F7F0E4" opacity="0.5" />
      </svg>
    );
  }

  if (id === 'RESTORED_LANTERN') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#1C2438" />
        <path d="M0 24 Q130 56 260 24" stroke="#49382F" strokeWidth="3" fill="none" />
        {[46, 100, 160, 214].map((lx, i) => {
          const ly = i === 1 || i === 2 ? 42 : 34;
          return (
            <g key={i}>
              <circle cx={lx} cy={ly + 14} r="22" fill="#F0C574" opacity="0.18" />
              <rect x={lx - 10} y={ly} width="20" height="26" fill="#F7F0E4" />
              <rect x={lx - 12} y={ly - 3} width="24" height="4" fill="#49382F" />
              <rect x={lx - 10} y={ly + 26} width="20" height="3" fill="#49382F" />
            </g>
          );
        })}
        <polygon points="0,120 0,94 64,82 128,98 192,84 260,96 260,120" fill="#111827" />
      </svg>
    );
  }

  if (id === 'MOON_LANTERNS') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#162D3E" />
        <circle cx="196" cy="28" r="16" fill="#F7F0E4" opacity="0.88" />
        <circle cx="196" cy="28" r="28" fill="#62CADF" opacity="0.16" />
        <path d="M68 92 Q130 22 192 92" fill="none" stroke="#6B9FA4" strokeWidth="7" opacity="0.72" />
        <rect x="86" y="54" width="12" height="18" fill="#F0C574" />
        <rect x="162" y="54" width="12" height="18" fill="#F0C574" />
        <rect x="0" y="90" width="260" height="30" fill="#234457" />
        <ellipse cx="130" cy="104" rx="46" ry="5" fill="#62CADF" opacity="0.35" />
      </svg>
    );
  }

  if (id === 'ASHES_PROMISE') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#2E1A26" />
        <rect x="0" y="42" width="260" height="44" fill="#6E2939" opacity="0.58" />
        <rect x="70" y="26" width="120" height="8" fill="#C23946" />
        <rect x="86" y="34" width="10" height="54" fill="#4E252A" />
        <rect x="164" y="34" width="10" height="54" fill="#4E252A" />
        <circle cx="42" cy="56" r="18" fill="#ED535F" opacity="0.75" />
        <circle cx="218" cy="52" r="20" fill="#F0C574" opacity="0.68" />
        <rect x="0" y="86" width="260" height="34" fill="#3A2830" />
      </svg>
    );
  }

  if (id === 'CRACKED_MIRROR') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#17162E" />
        <polygon points="130,12 162,60 130,108 98,60" fill="#27233F" stroke="#B5A0F0" strokeWidth="2.5" />
        <polygon points="130,18 130,102 106,60" fill="#ED535F" opacity="0.62" />
        <polygon points="130,18 154,60 130,102" fill="#62CADF" opacity="0.62" />
        <line x1="130" y1="12" x2="130" y2="108" stroke="#F0C574" strokeWidth="2" />
      </svg>
    );
  }

  if (id === 'SHARED_BURDEN') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <rect width="260" height="120" fill="#202542" />
        <polygon points="48,20 62,54 48,78 34,54" fill="#62CADF" opacity="0.82" />
        <polygon points="212,20 226,54 212,78 198,54" fill="#B5A0F0" opacity="0.82" />
        <circle cx="130" cy="48" r="24" fill="none" stroke="#F0C574" strokeWidth="2.4" opacity="0.82" />
        <circle cx="130" cy="48" r="14" fill="#62CADF" opacity="0.28" />
        <rect x="0" y="80" width="260" height="40" fill="#2D4A66" />
        <path d="M78 82 Q130 62 182 82 L182 90 L78 90 Z" fill="#B4C0D2" />
      </svg>
    );
  }

  if (id === 'CONVERGENCE_DAWN') {
    return (
      <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
        <defs>
          <linearGradient id="j-dawn-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#27233F" />
            <stop offset="55%" stopColor="#7A5B7B" />
            <stop offset="100%" stopColor="#F0C574" />
          </linearGradient>
        </defs>
        <rect width="260" height="120" fill="url(#j-dawn-sky)" />
        <circle cx="130" cy="64" r="30" fill="#F7F0E4" opacity="0.32" />
        <circle cx="130" cy="64" r="18" fill="#F0C574" opacity="0.85" />
        <rect x="124" y="64" width="12" height="32" fill="#49382F" />
        <circle cx="130" cy="52" r="22" fill="#E8B7BF" opacity="0.85" />
        <circle cx="110" cy="58" r="14" fill="#B8CBA8" opacity="0.72" />
        <circle cx="150" cy="58" r="14" fill="#E8B7BF" opacity="0.72" />
        <rect x="0" y="92" width="260" height="28" fill="#354159" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 260 120" className="w-full h-full" preserveAspectRatio="xMidYMid slice" shapeRendering="crispEdges">
      <rect width="260" height="120" fill="#232B42" />
      <circle cx="130" cy="54" r="34" fill="#62CADF" opacity="0.18" />
      <circle cx="130" cy="54" r="22" fill="none" stroke="#F0C574" strokeWidth="2" opacity="0.7" />
      <polygon points="118,46 142,46 139,68 130,74 121,68" fill="#F7F0E4" />
      <line x1="130" y1="46" x2="130" y2="74" stroke="#F0C574" strokeWidth="2" />
      <rect x="78" y="34" width="12" height="4" fill="#62CADF" opacity="0.75" />
      <rect x="172" y="42" width="12" height="4" fill="#EAB0C5" opacity="0.75" />
      <rect x="0" y="88" width="260" height="32" fill="#354159" />
    </svg>
  );
}

/**
 * Illustrated Parchment-Inspired Storybook — Kael's Gratitude Journal.
 */
export function GratitudeJournalModal({
  progression,
  onClose,
}: GratitudeJournalModalProps) {
  const unlockedSet = new Set<JournalEntryId>(
    progression.unlockedJournalEntries ?? ['THE_FIRST_RAIN'],
  );
  const [selectedId, setSelectedId] = useState<JournalEntryId>(
    GRATITUDE_JOURNAL_ENTRIES.find((e) => unlockedSet.has(e.id))?.id ??
      'THE_FIRST_RAIN',
  );

  const selected =
    GRATITUDE_JOURNAL_ENTRIES.find((e) => e.id === selectedId) ??
    GRATITUDE_JOURNAL_ENTRIES[0];
  const isUnlocked = unlockedSet.has(selected.id);
  const pageIdx =
    GRATITUDE_JOURNAL_ENTRIES.findIndex((e) => e.id === selected.id) + 1;

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={52}>
      <div
        style={{
          borderColor: 'rgba(240, 197, 116, 0.65)',
          background:
            'linear-gradient(165deg, rgba(46, 39, 44, 0.96) 0%, rgba(24, 24, 38, 0.98) 100%)',
        }}
        className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-6 gap-3.5 overflow-hidden">
        {/* Storybook Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0C574]/35 shrink-0">
          <SectionHeader
            title="KAEL’S GRATITUDE JOURNAL"
            subtitle="“When the world gives you every reason to become cruel, can you still choose to be kind?”"
            icon="journal"
            accentColor={THEME.convergenceGold}
          />
          <div className="flex items-center gap-2">
            <span
              style={{
                fontFamily: THEME.monoFont,
                color: THEME.convergenceGold,
              }}
              className="text-xs font-bold px-3 py-1.5 rounded-md bg-[#111827]/90 border border-[#F0C574]/45">
              {unlockedSet.size}/{GRATITUDE_JOURNAL_ENTRIES.length} Kept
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

        {/* Two-Page Storybook Spread */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto md:overflow-hidden">
          {/* Left Page: Parchment Spine & Entry List */}
          <div className="md:col-span-5 rounded-md bg-[#1A1A28]/80 border border-[#F0C574]/25 p-2.5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2 md:overflow-y-auto content-start">
            {GRATITUDE_JOURNAL_ENTRIES.map((entry, idx) => {
              const unlocked = unlockedSet.has(entry.id);
              const isSel = selected.id === entry.id;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setSelectedId(entry.id);
                  }}
                  style={{
                    borderColor: isSel
                      ? THEME.convergenceGold
                      : 'rgba(240, 197, 116, 0.2)',
                    backgroundColor: isSel
                      ? 'rgba(66, 52, 50, 0.92)'
                      : 'rgba(30, 28, 38, 0.88)',
                  }}
                  className={`aura-btn rounded-md p-2.5 border text-left flex items-center gap-3 ${
                    unlocked ? '' : 'opacity-60'
                  }`}>
                  <div
                    style={{
                      backgroundColor: unlocked
                        ? entry.paletteBg
                        : THEME.obsidian,
                      borderColor: unlocked ? THEME.convergenceGold : '#4A5772',
                    }}
                    className="w-11 h-11 rounded border flex items-center justify-center shrink-0">
                    <ArcadeIcon name={entry.icon} size={24} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-sm text-[#F7F0E4] truncate">
                        {unlocked ? entry.title : 'Unwritten Page'}
                      </span>
                      <span
                        style={{fontFamily: THEME.monoFont}}
                        className="text-[11px] text-[#F0C574]/85 shrink-0">
                        p.{idx + 1}
                      </span>
                    </div>
                    <div className="text-xs text-[#B4C0D2] truncate">
                      {unlocked
                        ? entry.observation
                        : 'Notice quiet moments across Lantern Crossing & Warden Haven.'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Page: Warm Parchment Folio */}
          <div
            key={selected.id}
            style={{
              background:
                'linear-gradient(180deg, #F5E9D3 0%, #EBDCBE 100%)',
              borderColor: '#C8A464',
              color: '#2A211C',
            }}
            className="aura-tab-content md:col-span-7 rounded-md border-2 p-4 sm:p-5 flex flex-col justify-between gap-3.5 md:overflow-y-auto shadow-xl">
            {isUnlocked ? (
              <>
                <div className="space-y-3.5">
                  <div
                    style={{
                      backgroundColor: selected.paletteBg,
                      borderColor: '#9C7B45',
                    }}
                    className="w-full h-40 sm:h-44 rounded border-2 relative overflow-hidden shadow-md">
                    <JournalMemoryIllustration id={selected.id} />
                    <div className="absolute bottom-2 left-2.5 px-2.5 py-0.5 rounded bg-[#111827]/90 border border-[#F0C574]/60 text-xs font-black tracking-wider uppercase text-[#F0C574]">
                      Page {pageIdx} · {selected.title}
                    </div>
                  </div>

                  {/* Ink Observation on Warm Parchment */}
                  <div className="border-l-4 border-[#9C7B45] pl-3.5 py-1">
                    <p
                      style={{fontFamily: THEME.displayFont, color: '#241B16'}}
                      className="text-sm sm:text-base leading-relaxed font-bold">
                      {selected.observation}
                    </p>
                  </div>

                  {/* Distinct Sorrow & Rage Dialogue Cards */}
                  <div className="space-y-2.5">
                    <div
                      style={{borderColor: THEME.sorrowPrimary}}
                      className="rounded-md p-3 bg-[#162D3E] border-l-4 flex items-start gap-3 text-xs sm:text-sm text-[#F7F0E4] shadow">
                      <KaelAnimePortrait
                        personality="SORROW"
                        mood={
                          selected.id === 'RELEASED_FROM_GRIEF' ||
                          selected.id === 'CRACKED_MIRROR'
                            ? 'Compassionate'
                            : 'Grateful'
                        }
                        size={44}
                      />
                      <div className="min-w-0">
                        <div
                          style={{color: THEME.sorrowPrimary}}
                          className="text-xs font-black uppercase tracking-wider mb-0.5">
                          KAEL · SORROW
                        </div>
                        <p className="italic leading-relaxed">
                          {selected.sorrowLine}
                        </p>
                      </div>
                    </div>

                    <div
                      style={{borderColor: THEME.ragePrimary}}
                      className="rounded-md p-3 bg-[#2E1A26] border-l-4 flex items-start gap-3 text-xs sm:text-sm text-[#F7F0E4] shadow">
                      <KaelAnimePortrait
                        personality="RAGE"
                        mood={
                          selected.id === 'ASHES_PROMISE' ||
                          selected.id === 'THE_LAST_FLOWER'
                            ? 'Protective'
                            : 'Reflective'
                        }
                        size={44}
                      />
                      <div className="min-w-0">
                        <div
                          style={{color: THEME.ragePrimary}}
                          className="text-xs font-black uppercase tracking-wider mb-0.5">
                          KAEL · RAGE
                        </div>
                        <p className="italic leading-relaxed">
                          {selected.rageLine}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#9C7B45]/35 flex items-center justify-between text-xs text-[#59463A] italic font-medium">
                  <span>Kept for quiet days—no rush, no score.</span>
                  <span style={{fontFamily: THEME.displayFont}} className="font-bold">
                    — Kael
                  </span>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 gap-3">
                <span style={{color: '#7A5B32'}}>
                  <ArcadeIcon name="journal" size={48} />
                </span>
                <div
                  style={{fontFamily: THEME.displayFont, color: '#241B16'}}
                  className="text-lg font-black">
                  AN UNWRITTEN PAGE
                </div>
                <p className="text-xs sm:text-sm text-[#59463A] max-w-sm leading-relaxed font-medium">
                  Pause between battles to notice quiet moments across Lantern Crossing and Warden Haven—a pale flower growing through broken stone, a returned keepsake, or warm paper lanterns at dusk.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </MenuOverlay>
  );
}
