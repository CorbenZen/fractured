import React, {useState} from 'react';
import {THEME} from '../constants';
import {
  ARCHITECT_DOSSIER,
  CREATURE_BESTIARY,
  MEMORY_FRAGMENTS_DATA,
  REGION_ATLAS,
} from '../data/gameData';
import {
  DEFAULT_STORY_CAMPAIGN,
  STORY_CAMPAIGN_CHAPTERS,
} from '../data/storyCampaign';
import {CINEMATIC_CATALOG} from '../systems/cinematics';
import type {CinematicSceneId, PlayerProgression} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon, type ArcadeIconName} from './ArcadeIcons';
import {GameButton, SectionHeader} from './AtelierUI';
import {CreaturePortrait} from './CreaturePortraits';
import {RegionArtwork} from './MissionBoardModal';
import {StoryChapterArtwork} from './StoryChronicleModal';

export type ArchiveCategoryId =
  | 'CHRONICLE'
  | 'CINEMATICS'
  | 'REGIONS'
  | 'BESTIARY'
  | 'MEMORIES';

export interface WardenArchivesModalProps {
  progression: PlayerProgression;
  onOpenChapterSelect: () => void;
  onReplayCinematic: (id: CinematicSceneId) => void;
  onClose: () => void;
}

export function WardenArchivesModal({
  progression,
  onOpenChapterSelect,
  onReplayCinematic,
  onClose,
}: WardenArchivesModalProps) {
  const [category, setCategory] = useState<ArchiveCategoryId>('CHRONICLE');
  const [expandedKey, setExpandedKey] = useState<string | null>(null);

  const storyCampaign = progression.storyCampaign ?? DEFAULT_STORY_CAMPAIGN;
  const discoveredFragments = MEMORY_FRAGMENTS_DATA.filter((f) =>
    progression.unlockedFragments.includes(f.id),
  );

  const categories: Array<{
    id: ArchiveCategoryId;
    label: string;
    icon: ArcadeIconName;
  }> = [
    {id: 'CHRONICLE', label: 'Story Chronicle', icon: 'journal'},
    {id: 'CINEMATICS', label: 'Cinematic Theater', icon: 'play'},
    {id: 'REGIONS', label: 'Region Atlas', icon: 'map'},
    {id: 'BESTIARY', label: 'Echo Bestiary', icon: 'boss'},
    {id: 'MEMORIES', label: 'Recovered Memories', icon: 'fragment'},
  ];

  const toggleExpand = (key: string) => {
    gameAudio.playCrispClick();
    setExpandedKey((cur) => (cur === key ? null : key));
  };

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={50}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-5 gap-3.5 overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <SectionHeader
            title="WARDEN ARCHIVES"
            subtitle="Records of the Fractured World, Regions, Echoes & Recovered Memories"
            icon="archives"
            accentColor={THEME.convergenceGold}
          />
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

        {/* Category Tabs */}
        <div
          role="tablist"
          aria-label="Archive categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          {categories.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setCategory(cat.id);
                  setExpandedKey(null);
                }}
                style={{
                  borderColor: active
                    ? THEME.convergenceGold
                    : 'rgba(180, 192, 210, 0.22)',
                  backgroundColor: active ? '#354159' : 'rgba(17, 24, 39, 0.85)',
                  color: active ? THEME.convergenceGold : THEME.muted,
                }}
                className="aura-btn rounded-md px-3.5 py-2 border text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0">
                <ArcadeIcon name={cat.icon} size={15} />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Category Content */}
        <div
          key={category}
          className="aura-tab-content flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-3">
          {/* 1. STORY CHRONICLE */}
          {category === 'CHRONICLE' && (
            <div className="space-y-3">
              <div className="rounded-md bg-[#1C2438] border border-[#ED535F]/45 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black uppercase tracking-wider text-[#ED535F]">
                      Dossier · {ARCHITECT_DOSSIER.codename}
                    </div>
                    <div className="text-sm font-bold text-[#F7F0E4]">
                      {ARCHITECT_DOSSIER.title}
                    </div>
                  </div>
                  <GameButton
                    variant="secondary"
                    size="sm"
                    icon="journal"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      onClose();
                      onOpenChapterSelect();
                    }}>
                    <span>Open Chapter Select</span>
                  </GameButton>
                </div>
                <button
                  type="button"
                  onClick={() => toggleExpand('architect')}
                  className="text-xs font-bold text-[#62CADF] hover:underline">
                  {expandedKey === 'architect'
                    ? 'Hide Known Facts ▲'
                    : 'Read Known Facts ▼'}
                </button>
                {expandedKey === 'architect' && (
                  <ul className="aura-tab-content list-disc pl-4 text-xs text-[#F7F0E4]/90 space-y-1 pt-1">
                    {ARCHITECT_DOSSIER.knownFacts.map((fact, idx) => (
                      <li key={idx}>{fact}</li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {STORY_CAMPAIGN_CHAPTERS.map((ch) => {
                  const done = storyCampaign.completedChapters.includes(ch.id);
                  const isExp = expandedKey === ch.id;
                  return (
                    <div
                      key={ch.id}
                      className="rounded-md bg-[#1C2438] border border-[#4A5772]/45 overflow-hidden flex flex-col">
                      <StoryChapterArtwork
                        chapterId={ch.id}
                        veiled={!ch.implemented}
                      />
                      <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              style={{fontFamily: THEME.monoFont}}
                              className="text-[11px] font-bold text-[#F0C574]">
                              CH.0{ch.number}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                done
                                  ? 'bg-[#2D473B] text-[#F7F0E4] border border-[#6E9B7D]'
                                  : ch.implemented
                                    ? 'bg-[#162D3E] text-[#62CADF] border border-[#62CADF]'
                                    : 'bg-[#111827] text-[#B4C0D2] border border-[#4A5772]'
                              }`}>
                              {done
                                ? 'COMPLETED'
                                : ch.implemented
                                  ? 'AVAILABLE'
                                  : 'UPCOMING'}
                            </span>
                          </div>
                          <div className="font-bold text-sm text-[#F7F0E4]">
                            {ch.shortTitle}
                          </div>
                          <p className="text-xs text-[#B4C0D2] line-clamp-2">
                            {ch.implemented
                              ? ch.centralTheme
                              : ch.spoilerFreeTeaser}
                          </p>
                        </div>

                        {ch.implemented && (
                          <div>
                            <button
                              type="button"
                              onClick={() => toggleExpand(ch.id)}
                              className="text-xs font-bold text-[#62CADF]">
                              {isExp ? 'Hide Summary ▲' : 'Read Summary ▼'}
                            </button>
                            {isExp && (
                              <p className="aura-tab-content text-xs text-[#F7F0E4]/90 mt-1.5 pt-1.5 border-t border-[#4A5772]/40 leading-relaxed">
                                {ch.summary}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. CINEMATIC THEATER (Never auto-plays on browse!) */}
          {category === 'CINEMATICS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(CINEMATIC_CATALOG) as CinematicSceneId[])
                .filter((cId) => CINEMATIC_CATALOG[cId].inTheater)
                .map((cId) => {
                  const meta = CINEMATIC_CATALOG[cId];
                  const featured = cId === 'SIGNATURE_TRANSITION';
                  return (
                    <div
                      key={cId}
                      style={{
                        borderColor: featured
                          ? THEME.convergenceGold
                          : 'rgba(180, 192, 210, 0.24)',
                      }}
                      className="rounded-md bg-[#1C2438] border p-4 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#62CADF] uppercase">
                            In-Engine 3D Scene
                          </span>
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="text-xs font-bold text-[#F0C574]">
                            {meta.duration.toFixed(1)}s
                          </span>
                        </div>
                        <div
                          style={{fontFamily: THEME.displayFont}}
                          className="text-base font-black text-[#F7F0E4]">
                          {meta.title}
                        </div>
                      </div>
                      <GameButton
                        variant={featured ? 'primary' : 'secondary'}
                        size="sm"
                        icon="play"
                        onClick={() => {
                          gameAudio.playConfirmSelect();
                          onClose();
                          onReplayCinematic(cId);
                        }}
                        className="w-full">
                        <span>Play Scene</span>
                      </GameButton>
                    </div>
                  );
                },
              )}
            </div>
          )}

          {/* 3. REGION ATLAS */}
          {category === 'REGIONS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {REGION_ATLAS.map((reg) => {
                const isExp = expandedKey === reg.id;
                return (
                  <div
                    key={reg.id}
                    className="rounded-md bg-[#1C2438] border border-[#4A5772]/45 overflow-hidden flex flex-col">
                    <RegionArtwork region={reg.id} heightClass="h-24" />
                    <div className="p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-base text-[#F7F0E4]">
                            {reg.name}
                          </div>
                          <div className="text-[11px] font-semibold text-[#62CADF]">
                            {reg.subtitle}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          {reg.palette.map((hex, i) => (
                            <span
                              key={i}
                              className="w-3 h-3 rounded-sm border border-white/30"
                              style={{backgroundColor: hex}}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-[#B4C0D2] leading-relaxed">
                        {reg.atmosphere}
                      </p>
                      <button
                        type="button"
                        onClick={() => toggleExpand(reg.id)}
                        className="text-xs font-bold text-[#F0C574]">
                        {isExp ? 'Hide Native Echoes ▲' : 'Native Echoes ▼'}
                      </button>
                      {isExp && (
                        <div className="aura-tab-content text-xs text-[#F7F0E4]/90 pt-1 border-t border-[#4A5772]/40">
                          {reg.inhabitants}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. ECHO BESTIARY (All 14 Species) */}
          {category === 'BESTIARY' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {CREATURE_BESTIARY.map((entry) => {
                const kills = progression.monsterKills?.[entry.kind] ?? 0;
                const isExp = expandedKey === entry.kind;
                return (
                  <button
                    key={entry.kind}
                    type="button"
                    onClick={() => toggleExpand(entry.kind)}
                    style={{
                      borderColor: entry.isRare
                        ? 'rgba(240, 197, 116, 0.7)'
                        : 'rgba(180, 192, 210, 0.24)',
                    }}
                    className="aura-btn rounded-md p-3 bg-[#1C2438] border text-left flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                      <div className="rounded border border-[#4A5772] shrink-0 overflow-hidden">
                        <CreaturePortrait kind={entry.kind} size={46} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`font-bold text-sm truncate ${
                              entry.isRare
                                ? 'text-[#F0C574]'
                                : 'text-[#F7F0E4]'
                            }`}>
                            {entry.name}
                          </span>
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="text-xs font-bold text-[#62CADF] shrink-0">
                            ×{kills}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#B4C0D2] truncate">
                          {entry.roleTag}
                        </div>
                        <div className="text-[10px] text-[#B4C0D2]/80 truncate">
                          {entry.habitat}
                        </div>
                      </div>
                    </div>
                    {isExp ? (
                      <p className="aura-tab-content text-xs text-[#F7F0E4]/90 leading-relaxed pt-1.5 border-t border-[#4A5772]/40">
                        {entry.behavior}
                      </p>
                    ) : (
                      <div className="text-[11px] text-[#62CADF] font-semibold">
                        Tap for tactical notes
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* 5. RECOVERED MEMORIES */}
          {category === 'MEMORIES' && (
            <div className="space-y-3">
              <div className="rounded-md bg-[#111827] border border-[#4A5772]/45 px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm">
                <span className="font-bold text-[#F7F0E4]">
                  Discovered Memory Fragments
                </span>
                <span
                  style={{fontFamily: THEME.monoFont}}
                  className="font-bold text-[#62CADF]">
                  {discoveredFragments.length}/{MEMORY_FRAGMENTS_DATA.length}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {discoveredFragments.map((frag) => (
                  <div
                    key={frag.id}
                    className="rounded-md p-4 bg-[#1C2438] border border-[#4A5772]/45 space-y-2">
                    <div className="flex items-center gap-2.5">
                      <ArcadeIcon name="fragment" size={20} />
                      <div className="font-bold text-base" style={{color: frag.color}}>
                        {frag.name}
                      </div>
                    </div>
                    <p className="text-xs sm:text-sm text-[#F7F0E4]/90 italic leading-relaxed">
                      {frag.lore}
                    </p>
                    <div className="text-xs text-[#B4C0D2] pt-1 border-t border-[#4A5772]/35">
                      {frag.effect}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </MenuOverlay>
  );
}
