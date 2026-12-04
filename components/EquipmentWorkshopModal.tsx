import React, {useState} from 'react';
import {THEME} from '../constants';
import {
  computeEffectiveWeaponDamage,
  CREATURE_BESTIARY,
  ECHO_IMPRINTS_DATA,
  getWeaponUpgradeCost,
  HQ_RECONSTRUCTION_PROJECTS,
  MEMORY_FRAGMENTS_DATA,
  OUTFITS,
  TECHNIQUES,
  WEAPON_ORDER,
  WEAPONS,
} from '../data/gameData';
import type {
  EchoImprintId,
  HqUpgradeId,
  MemoryFragmentId,
  PlayerProgression,
  TechniqueId,
  WeaponId,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {
  ArcadeIcon,
  getWeaponIconName,
  WeaponShowcaseArt,
} from './ArcadeIcons';
import {CurrencyDisplay, GameButton, SectionHeader} from './AtelierUI';
import {CreaturePortrait} from './CreaturePortraits';

export type WorkshopTabId =
  | 'WEAPONS'
  | 'FRAGMENTS'
  | 'IMPRINTS'
  | 'TECHNIQUES'
  | 'OUTFITS'
  | 'HAVEN';

export interface EquipmentWorkshopModalProps {
  progression: PlayerProgression;
  initialTab?: WorkshopTabId;
  onEquipWeapon: (w: WeaponId) => void;
  onCraftOrUpgradeWeapon: (w: WeaponId) => void;
  onEquipFragment: (slot: 0 | 1, frag: MemoryFragmentId) => void;
  onEquipImprint: (slot: 0 | 1, imp: EchoImprintId) => void;
  onUnlockTechnique: (tech: TechniqueId) => void;
  onSelectOrCraftOutfit: (
    outfit: PlayerProgression['outfitAccent'],
    cost?: number,
  ) => void;
  onUnlockHqUpgrade: (id: HqUpgradeId) => void;
  onPracticeWeaponInDojo?: (w: WeaponId) => void;
  onClose: () => void;
}

export function EquipmentWorkshopModal({
  progression,
  initialTab = 'WEAPONS',
  onEquipWeapon,
  onCraftOrUpgradeWeapon,
  onEquipFragment,
  onEquipImprint,
  onUnlockTechnique,
  onSelectOrCraftOutfit,
  onUnlockHqUpgrade,
  onPracticeWeaponInDojo,
  onClose,
}: EquipmentWorkshopModalProps) {
  const [tab, setTab] = useState<WorkshopTabId>(initialTab);
  const [activeSlot, setActiveSlot] = useState<0 | 1>(0);
  const [activeImprintSlot, setActiveImprintSlot] = useState<0 | 1>(0);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);
  const [previewStyle, setPreviewStyle] = useState<
    'RAGE' | 'SORROW' | 'CONVERGENCE'
  >('RAGE');

  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>(
    progression.equippedWeapon,
  );
  const [selectedFrag, setSelectedFrag] = useState<MemoryFragmentId>(
    progression.equippedFragments[0] ?? MEMORY_FRAGMENTS_DATA[0].id,
  );
  const [selectedImprint, setSelectedImprint] = useState<EchoImprintId>(
    progression.equippedImprints?.[0] ?? ECHO_IMPRINTS_DATA[0].id,
  );

  const eqWeaponDef = WEAPONS[progression.equippedWeapon];
  const eqWeaponProg = progression.weapons[progression.equippedWeapon];
  const eqDmg = computeEffectiveWeaponDamage(
    eqWeaponDef.baseDamage,
    eqWeaponProg?.level ?? 1,
    eqWeaponProg?.masteryRank ?? 1,
  );
  const eqSpd = Number((1 / eqWeaponDef.attackCdRage).toFixed(1));

  const selWDef = WEAPONS[selectedWeapon];
  const selWProg = progression.weapons[selectedWeapon];
  const selWUnlocked = selWProg?.unlocked ?? false;
  const selWEquipped = progression.equippedWeapon === selectedWeapon;
  const selWLvl = selWProg?.level ?? 1;
  const selWRank = selWProg?.masteryRank ?? 1;
  const selWDmg = computeEffectiveWeaponDamage(
    selWDef.baseDamage,
    selWLvl,
    selWRank,
  );
  const selWSpd = Number((1 / selWDef.attackCdRage).toFixed(1));
  const selWDmgDiff = selWDmg - eqDmg;
  const selWSpdDiff = Number((selWSpd - eqSpd).toFixed(1));
  const selWRngDiff = Number((selWDef.reach - eqWeaponDef.reach).toFixed(1));

  const weaponUnlockReq: string | null = !selWUnlocked
    ? selWDef.requiresBoss && !progression.mourningKingDefeated
      ? 'Defeat The Shattered Seraph to unlock'
      : selWDef.requiresStory && !progression.storyCleared
        ? 'Complete Story Chapter 1 to unlock'
        : selWDef.requiredWardenLevel &&
            progression.accountLevel < selWDef.requiredWardenLevel
          ? `Reach Warden Level ${selWDef.requiredWardenLevel} to unlock`
          : null
    : null;
  const selWMaxed = selWUnlocked && selWLvl >= 10;
  const weaponShardCost = selWUnlocked
    ? getWeaponUpgradeCost(selWLvl)
    : selWDef.craftShards;
  const canAffordWeapon =
    !weaponUnlockReq && !selWMaxed && progression.echoShards >= weaponShardCost;

  const selFragDef =
    MEMORY_FRAGMENTS_DATA.find((f) => f.id === selectedFrag) ??
    MEMORY_FRAGMENTS_DATA[0];
  const selFragUnlocked = progression.unlockedFragments.includes(selFragDef.id);

  const selImpDef =
    ECHO_IMPRINTS_DATA.find((im) => im.id === selectedImprint) ??
    ECHO_IMPRINTS_DATA[0];
  const selImpCreatureName =
    CREATURE_BESTIARY.find((b) => b.kind === selImpDef.enemyKind)?.name ??
    selImpDef.enemyKind.replace('_', ' ');
  const selImpKills = progression.monsterKills?.[selImpDef.enemyKind] ?? 0;
  const selImpUnlocked =
    progression.unlockedImprints?.includes(selImpDef.id) ?? false;

  const tabs: Array<{
    id: WorkshopTabId;
    label: string;
    icon: import('./ArcadeIcons').ArcadeIconName;
  }> = [
    {id: 'WEAPONS', label: 'Weapons', icon: 'weapons'},
    {id: 'FRAGMENTS', label: 'Fragments', icon: 'fragment'},
    {id: 'IMPRINTS', label: 'Imprints', icon: 'imprint'},
    {id: 'TECHNIQUES', label: 'Techniques', icon: 'technique'},
    {id: 'OUTFITS', label: 'Outfits', icon: 'convergence'},
    {id: 'HAVEN', label: 'Village Haven', icon: 'hq'},
  ];

  // Primary action for selected weapon: Equip if unlocked & not equipped, Unlock if locked, Upgrade if equipped
  const primaryWeaponAction = () => {
    if (!selWUnlocked) {
      onCraftOrUpgradeWeapon(selectedWeapon);
    } else if (!selWEquipped) {
      onEquipWeapon(selectedWeapon);
    } else if (!selWMaxed) {
      onCraftOrUpgradeWeapon(selectedWeapon);
    }
  };

  return (
    <MenuOverlay tone="neutral" size="wide" zIndex={50}>
      <div className="rpg-panel w-full max-h-[calc(100dvh-20px)] flex flex-col p-4 sm:p-5 gap-3.5 overflow-hidden">
        {/* Header Bar — Single Universal Echo Shards Balance */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#4A5772]/45 shrink-0">
          <SectionHeader
            title="EMBER FORGE · GEAR"
            subtitle="Weapons, Synergies, Warden Techniques, Outfits & Haven Restoration"
            icon="equipment"
            accentColor={THEME.convergenceGold}
          />
          <div className="flex items-center gap-2.5">
            <CurrencyDisplay shards={progression.echoShards} />
            <GameButton
              variant="primary"
              size="sm"
              onClick={() => {
                gameAudio.playCrispClick();
                onClose();
              }}>
              <span>Done</span>
            </GameButton>
          </div>
        </div>

        {/* Horizontal Celestial Modern Category Tabs */}
        <div
          role="tablist"
          aria-label="Workshop categories"
          className="flex items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  gameAudio.playCrispClick();
                  setTab(t.id);
                }}
                style={{
                  borderColor: active
                    ? THEME.convergenceGold
                    : 'rgba(180, 192, 210, 0.22)',
                  backgroundColor: active ? '#354159' : 'rgba(17, 24, 39, 0.85)',
                  color: active ? THEME.convergenceGold : THEME.muted,
                }}
                className="aura-btn rounded-md px-3.5 py-2 border text-xs sm:text-sm font-bold inline-flex items-center gap-2 shrink-0">
                <ArcadeIcon name={t.icon} size={16} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Content Area */}
        <div
          key={tab}
          className="aura-tab-content flex-1 min-h-0 overflow-y-auto pr-0.5">
          {/* ================================================================= */}
          {/* WEAPONS SHOWCASE TAB                                              */}
          {/* ================================================================= */}
          {tab === 'WEAPONS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* LEFT/TOP: Large Visual Weapon Showcase Pedestal */}
              <div className="lg:col-span-6 rounded-md bg-gradient-to-b from-[#27233F]/90 to-[#111827]/95 border border-[#4A5772]/45 p-4 sm:p-5 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {/* Large Showcase Illustration Pedestal */}
                  <div
                    style={{
                      borderColor: selWEquipped
                        ? THEME.successGreen
                        : selWUnlocked
                          ? THEME.convergenceGold
                          : 'rgba(180, 192, 210, 0.25)',
                    }}
                    className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-lg bg-[radial-gradient(circle_at_center,rgba(53,65,89,0.75),rgba(17,24,39,0.96))] border-2 flex items-center justify-center shrink-0 shadow-inner">
                    <WeaponShowcaseArt
                      weapon={selectedWeapon}
                      size={98}
                      locked={!selWUnlocked}
                      form={previewStyle}
                      masteryRank={selWRank}
                    />
                    {!selWUnlocked && (
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-[#111827]/92 border border-[#4A5772] text-[10px] font-bold text-[#F0C574] inline-flex items-center gap-1">
                        <ArcadeIcon name="lock" size={11} />
                        Locked
                      </span>
                    )}
                    {selWEquipped && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#2D473B] border border-[#6E9B7D] text-[10px] font-black text-[#F7F0E4]">
                        EQUIPPED
                      </span>
                    )}
                  </div>

                  {/* Identity, Playstyle, Level & Mastery Progress */}
                  <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                    <div>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h3
                          style={{
                            fontFamily: THEME.displayFont,
                            color: THEME.ivory,
                          }}
                          className="text-xl sm:text-2xl font-black leading-tight">
                          {selWDef.name}
                        </h3>
                        {selectedWeapon === 'KATANA' && (
                          <span className="px-2 py-0.5 rounded bg-[#27233F] border border-[#F0C574]/70 text-[10px] font-black tracking-wider text-[#F0C574]">
                            SIGNATURE WEAPON
                          </span>
                        )}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#62CADF] mt-0.5">
                        {selectedWeapon === 'KATANA'
                          ? previewStyle === 'RAGE'
                            ? 'CRIMSON WRATH · Rage Form'
                            : previewStyle === 'SORROW'
                              ? 'SILENT MERCY · Sorrow Form'
                              : 'HARMONY · Convergence Form'
                          : `${selWDef.playstyleLabel} · ${selWDef.archetype}`}
                      </div>
                    </div>

                    {selectedWeapon === 'KATANA' && (
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                        {(
                          [
                            {
                              id: 'RAGE',
                              label: 'Crimson Wrath (Rage)',
                              col: THEME.ragePrimary,
                              bg: THEME.rageDeep,
                            },
                            {
                              id: 'SORROW',
                              label: 'Silent Mercy (Sorrow)',
                              col: THEME.sorrowPrimary,
                              bg: THEME.sorrowDeep,
                            },
                            {
                              id: 'CONVERGENCE',
                              label: 'Harmony',
                              col: THEME.convergenceGold,
                              bg: '#4A3A72',
                            },
                          ] as const
                        ).map((f) => {
                          const active = previewStyle === f.id;
                          return (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => {
                                gameAudio.playCrispClick();
                                setPreviewStyle(f.id);
                              }}
                              style={{
                                backgroundColor: active
                                  ? f.bg
                                  : 'rgba(17, 24, 39, 0.9)',
                                borderColor: active
                                  ? f.col
                                  : 'rgba(180, 192, 210, 0.25)',
                                color: active ? THEME.ivory : THEME.muted,
                              }}
                              className="aura-btn px-2.5 py-1 rounded border text-[11px] font-bold">
                              {f.label}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <p className="text-xs sm:text-sm text-[#F7F0E4]/90 leading-relaxed">
                      {previewStyle === 'RAGE'
                        ? selWDef.rageStyle
                        : previewStyle === 'SORROW'
                          ? selWDef.sorrowStyle
                          : selWDef.convergenceStyle}
                    </p>

                    {selectedWeapon === 'KATANA' && selWDef.lore && (
                      <div className="rounded-md bg-[#111827]/88 border border-[#F0C574]/35 px-3 py-2 text-left space-y-1">
                        <div className="text-[10px] font-black tracking-widest uppercase text-[#F0C574]">
                          One weapon. Two manifestations. Shared power.
                        </div>
                        <p className="text-[11px] italic text-[#B4C0D2] leading-snug">
                          &ldquo;{selWDef.lore}&rdquo;
                        </p>
                      </div>
                    )}

                    {selWUnlocked ? (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="text-[#F0C574]">
                            LV.{selWLvl}/10
                          </span>
                          <span
                            style={{fontFamily: THEME.monoFont}}
                            className="text-[#B4C0D2]">
                            Mastery Rank {selWRank}/5 (
                            {selWRank >= 5
                              ? 'MAX'
                              : `${selWProg?.masteryXp ?? 0}/${selWRank * 100} XP`}
                            )
                          </span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#111827] border border-[#4A5772]/60 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#F0C574] to-[#62CADF] transition-[width] duration-200"
                            style={{
                              width: `${Math.min(
                                100,
                                selWRank >= 5
                                  ? 100
                                  : ((selWProg?.masteryXp ?? 0) /
                                      (selWRank * 100)) *
                                      100,
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="px-3 py-2 rounded-md bg-[#111827]/90 border border-[#ED535F]/50 text-xs font-bold text-[#FFB4BC]">
                        {weaponUnlockReq
                          ? weaponUnlockReq
                          : `Available to forge for ${weaponShardCost.toLocaleString()} Echo Shards`}
                      </div>
                    )}
                  </div>
                </div>

                {/* Primary Action Row (One Primary CTA + Secondary Upgrade/Practice) */}
                <div className="space-y-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {selWUnlocked ? (
                      <>
                        {!selWEquipped ? (
                          <GameButton
                            variant="primary"
                            size="md"
                            icon={getWeaponIconName(selectedWeapon)}
                            onClick={primaryWeaponAction}
                            className="flex-1">
                            <span>Equip {selWDef.name}</span>
                          </GameButton>
                        ) : (
                          <GameButton
                            variant="primary"
                            size="md"
                            disabled={selWMaxed || !canAffordWeapon}
                            onClick={primaryWeaponAction}
                            className="flex-1">
                            <span>
                              {selWMaxed
                                ? 'Max Level (LV.10)'
                                : `Upgrade · ${weaponShardCost} Shards`}
                            </span>
                          </GameButton>
                        )}
                        {!selWEquipped && !selWMaxed && (
                          <GameButton
                            variant="secondary"
                            size="md"
                            disabled={!canAffordWeapon}
                            onClick={() =>
                              onCraftOrUpgradeWeapon(selectedWeapon)
                            }>
                            <span>Upgrade · {weaponShardCost} Shards</span>
                          </GameButton>
                        )}
                      </>
                    ) : (
                      <GameButton
                        variant="primary"
                        size="md"
                        icon="shards"
                        disabled={Boolean(weaponUnlockReq) || !canAffordWeapon}
                        onClick={primaryWeaponAction}
                        className="w-full">
                        <span>
                          {weaponUnlockReq
                            ? weaponUnlockReq
                            : `Unlock · ${weaponShardCost} Echo Shards`}
                        </span>
                      </GameButton>
                    )}
                  </div>

                  {!weaponUnlockReq && !selWMaxed && !canAffordWeapon && (
                    <div className="text-xs font-bold text-[#ED535F] text-center">
                      Not enough Echo Shards ({weaponShardCost.toLocaleString()}{' '}
                      required)
                    </div>
                  )}

                  {selWUnlocked && onPracticeWeaponInDojo && (
                    <GameButton
                      variant="sorrow"
                      size="sm"
                      icon="attack"
                      onClick={() => {
                        gameAudio.playConfirmSelect();
                        onPracticeWeaponInDojo(selectedWeapon);
                      }}
                      className="w-full">
                      <span>Practice in Training Dojo</span>
                    </GameButton>
                  )}
                </div>

                {/* Expandable Detailed Statistics & Fighting Style Breakdown */}
                <div className="border-t border-[#4A5772]/40 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      gameAudio.playCrispClick();
                      setShowAdvancedStats((v) => !v);
                    }}
                    className="aura-btn w-full px-3 py-2 rounded-md bg-[#111827]/85 border border-[#4A5772]/50 text-xs font-bold text-[#62CADF] flex items-center justify-between">
                    <span>Detailed Stats &amp; Style Choreography</span>
                    <span>{showAdvancedStats ? '▲ Hide' : '▼ Details'}</span>
                  </button>

                  {showAdvancedStats && (
                    <div className="aura-tab-content mt-2.5 rounded-md bg-[#111827]/90 border border-[#4A5772]/50 p-3 space-y-2.5 text-xs">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div className="p-2 rounded bg-[#1C2438]">
                          <div className="text-[11px] text-[#B4C0D2]">ATK</div>
                          <strong style={{fontFamily: THEME.monoFont}}>
                            {selWDmg}
                          </strong>
                          {!selWEquipped && selWDmgDiff !== 0 && (
                            <span
                              className={
                                selWDmgDiff > 0
                                  ? ' text-[#6E9B7D]'
                                  : ' text-[#ED535F]'
                              }>
                              {' '}
                              ({selWDmgDiff > 0 ? `+${selWDmgDiff}` : selWDmgDiff}
                              )
                            </span>
                          )}
                        </div>
                        <div className="p-2 rounded bg-[#1C2438]">
                          <div className="text-[11px] text-[#B4C0D2]">SPD</div>
                          <strong style={{fontFamily: THEME.monoFont}}>
                            {selWSpd}
                          </strong>
                          {!selWEquipped && selWSpdDiff !== 0 && (
                            <span
                              className={
                                selWSpdDiff > 0
                                  ? ' text-[#6E9B7D]'
                                  : ' text-[#ED535F]'
                              }>
                              {' '}
                              ({selWSpdDiff > 0 ? `+${selWSpdDiff}` : selWSpdDiff}
                              )
                            </span>
                          )}
                        </div>
                        <div className="p-2 rounded bg-[#1C2438]">
                          <div className="text-[11px] text-[#B4C0D2]">RNG</div>
                          <strong style={{fontFamily: THEME.monoFont}}>
                            {selWDef.reach}m
                          </strong>
                          {!selWEquipped && selWRngDiff !== 0 && (
                            <span
                              className={
                                selWRngDiff > 0
                                  ? ' text-[#6E9B7D]'
                                  : ' text-[#ED535F]'
                              }>
                              {' '}
                              ({selWRngDiff > 0 ? `+${selWRngDiff}` : selWRngDiff}
                              )
                            </span>
                          )}
                        </div>
                        <div className="p-2 rounded bg-[#1C2438]">
                          <div className="text-[11px] text-[#B4C0D2]">BRK</div>
                          <strong
                            style={{fontFamily: THEME.monoFont}}
                            className="text-[#F0C574]">
                            {selWDef.armorBreakMult}x
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase text-[#B4C0D2]">
                          Style Preview
                        </span>
                        <div className="inline-flex rounded bg-[#1C2438] p-0.5 border border-[#4A5772]/60">
                          {(['RAGE', 'SORROW', 'CONVERGENCE'] as const).map(
                            (st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => {
                                  gameAudio.playCrispClick();
                                  setPreviewStyle(st);
                                }}
                                style={{
                                  backgroundColor:
                                    previewStyle === st
                                      ? st === 'RAGE'
                                        ? THEME.rageDeep
                                        : st === 'SORROW'
                                          ? THEME.sorrowDeep
                                          : '#4A3A72'
                                      : 'transparent',
                                  color:
                                    previewStyle === st
                                      ? THEME.ivory
                                      : THEME.muted,
                                }}
                                className="px-2 py-0.5 rounded text-[11px] font-bold">
                                {st === 'CONVERGENCE' ? 'Harmony' : st}
                              </button>
                            ),
                          )}
                        </div>
                      </div>

                      <div className="space-y-1 text-xs">
                        <div>
                          <strong style={{color: THEME.convergenceGold}}>
                            3-Hit Combo:{' '}
                          </strong>
                          <span className="text-[#F7F0E4]/90">
                            {previewStyle === 'RAGE'
                              ? selWDef.rageComboPreview
                              : previewStyle === 'SORROW'
                                ? selWDef.sorrowComboPreview
                                : `${selWDef.rageComboPreview.split('→')[0].trim()} → ${selWDef.sorrowComboPreview.split('→')[1]?.trim() ?? 'Flowing Redirect'} → Dual-Soul Finisher`}
                          </span>
                        </div>
                        <div>
                          <strong style={{color: THEME.sorrowPrimary}}>
                            Charged Heavy:{' '}
                          </strong>
                          <span className="text-[#B4C0D2]">
                            {selWDef.heavyPreview}
                          </span>
                        </div>
                        <div className="text-[#F0C574] italic pt-1 border-t border-[#4A5772]/40">
                          {selWDef.masteryPerk}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT/BOTTOM: Recognizable 6-Weapon Collection Grid */}
              <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                {WEAPON_ORDER.map((wId) => {
                  const def = WEAPONS[wId];
                  const prog = progression.weapons[wId];
                  const unlocked = prog?.unlocked ?? false;
                  const equipped = progression.equippedWeapon === wId;
                  const isSel = selectedWeapon === wId;
                  const reqBlocked =
                    !unlocked &&
                    ((def.requiresBoss && !progression.mourningKingDefeated) ||
                      (def.requiresStory && !progression.storyCleared) ||
                      (def.requiredWardenLevel
                        ? progression.accountLevel < def.requiredWardenLevel
                        : false));

                  return (
                    <button
                      key={wId}
                      type="button"
                      onClick={() => {
                        gameAudio.playCrispClick();
                        setSelectedWeapon(wId);
                      }}
                      style={{
                        borderColor: isSel
                          ? THEME.convergenceGold
                          : equipped
                            ? THEME.successGreen
                            : 'rgba(180, 192, 210, 0.24)',
                        backgroundColor: isSel
                          ? 'rgba(53, 65, 89, 0.92)'
                          : 'rgba(28, 36, 56, 0.86)',
                      }}
                      className="aura-btn rounded-md p-3 border text-left flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-14 h-14 rounded-md bg-[#111827] border border-[#4A5772]/60 flex items-center justify-center shrink-0">
                          <WeaponShowcaseArt
                            weapon={wId}
                            size={46}
                            locked={!unlocked}
                            form={wId === 'KATANA' ? previewStyle : 'RAGE'}
                            masteryRank={prog?.masteryRank ?? 1}
                          />
                        </div>
                        <span
                          style={{fontFamily: THEME.monoFont}}
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            equipped
                              ? 'bg-[#6E9B7D] text-[#111827]'
                              : unlocked
                                ? 'bg-[#111827] text-[#F0C574] border border-[#4A5772]'
                                : reqBlocked
                                  ? 'bg-[#111827] text-[#ED535F] border border-[#ED535F]/50'
                                  : 'bg-[#111827] text-[#F0C574] border border-[#F0C574]/50'
                          }`}>
                          {equipped
                            ? `LV.${prog?.level ?? 1} · ON`
                            : unlocked
                              ? `LV.${prog?.level ?? 1}`
                              : reqBlocked
                                ? 'LOCKED'
                                : `${def.craftShards} Shards`}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-bold text-sm text-[#F7F0E4] truncate">
                            {def.name}
                          </span>
                          {wId === 'KATANA' && (
                            <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-[#27233F] border border-[#F0C574]/60 text-[#F0C574] shrink-0">
                              SIG
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-medium text-[#62CADF] truncate">
                          {def.playstyleLabel}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* MEMORY FRAGMENTS TAB                                              */}
          {/* ================================================================= */}
          {tab === 'FRAGMENTS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {([0, 1] as const).map((slotIdx) => {
                    const fId = progression.equippedFragments[slotIdx];
                    const fDef = MEMORY_FRAGMENTS_DATA.find((f) => f.id === fId);
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setActiveSlot(slotIdx);
                        }}
                        className={`aura-btn rounded-md p-3 border text-left ${
                          activeSlot === slotIdx
                            ? 'bg-[#354159] border-[#62CADF]'
                            : 'bg-[#1C2438] border-[#4A5772]/60'
                        }`}>
                        <div className="text-[11px] font-bold uppercase text-[#B4C0D2]">
                          Slot {slotIdx + 1}{' '}
                          {activeSlot === slotIdx ? '· Active' : ''}
                        </div>
                        <div
                          className="font-bold text-sm truncate mt-0.5"
                          style={{color: fDef?.color ?? '#B4C0D2'}}>
                          {fDef?.name ?? 'Empty'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {MEMORY_FRAGMENTS_DATA.map((frag) => {
                    const unlocked = progression.unlockedFragments.includes(
                      frag.id,
                    );
                    const in1 = progression.equippedFragments[0] === frag.id;
                    const in2 = progression.equippedFragments[1] === frag.id;
                    const isSel = selectedFrag === frag.id;
                    return (
                      <button
                        key={frag.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSelectedFrag(frag.id);
                        }}
                        style={{
                          borderColor: isSel
                            ? THEME.convergenceGold
                            : in1 || in2
                              ? THEME.sorrowPrimary
                              : 'rgba(180, 192, 210, 0.24)',
                        }}
                        className={`aura-btn rounded-md p-3 border bg-[#1C2438] text-left flex items-center gap-3 ${
                          unlocked ? '' : 'opacity-55'
                        }`}>
                        <div className="w-10 h-10 rounded-md bg-[#111827] border border-[#4A5772]/60 flex items-center justify-center shrink-0">
                          <ArcadeIcon name="fragment" size={22} />
                        </div>
                        <div className="min-w-0">
                          <div
                            className="font-bold text-sm truncate"
                            style={{color: frag.color}}>
                            {frag.name}
                          </div>
                          <div className="text-xs text-[#B4C0D2] truncate">
                            {in1
                              ? 'Equipped · Slot 1'
                              : in2
                                ? 'Equipped · Slot 2'
                                : unlocked
                                  ? frag.synergyTag
                                  : 'Not yet discovered'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-md bg-[#1C2438] border border-[#4A5772]/50 p-4 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-md bg-[#111827] border border-[#62CADF]/60 flex items-center justify-center shrink-0">
                    <ArcadeIcon name="fragment" size={38} />
                  </div>
                  <div>
                    <h3
                      className="text-lg font-black"
                      style={{color: selFragDef.color}}>
                      {selFragDef.name}
                    </h3>
                    <div className="text-xs font-bold text-[#62CADF]">
                      {selFragDef.synergyTag}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-[#F7F0E4] leading-relaxed">
                  {selFragDef.effect}
                </p>
                <p className="text-xs text-[#B4C0D2] italic border-l-2 border-[#F0C574]/60 pl-3">
                  {selFragDef.lore}
                </p>
                <GameButton
                  variant="sorrow"
                  disabled={!selFragUnlocked}
                  onClick={() => onEquipFragment(activeSlot, selFragDef.id)}
                  className="w-full">
                  <span>
                    {selFragUnlocked
                      ? `Equip in Slot ${activeSlot + 1}`
                      : 'Discover in Story or Shrines to Unlock'}
                  </span>
                </GameButton>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* ECHO IMPRINTS TAB                                                 */}
          {/* ================================================================= */}
          {tab === 'IMPRINTS' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-7 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  {([0, 1] as const).map((slotIdx) => {
                    const iId = progression.equippedImprints?.[slotIdx] ?? null;
                    const iDef = ECHO_IMPRINTS_DATA.find((im) => im.id === iId);
                    return (
                      <button
                        key={slotIdx}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setActiveImprintSlot(slotIdx);
                        }}
                        className={`aura-btn rounded-md p-3 border text-left ${
                          activeImprintSlot === slotIdx
                            ? 'bg-[#354159] border-[#B5A0F0]'
                            : 'bg-[#1C2438] border-[#4A5772]/60'
                        }`}>
                        <div className="text-[11px] font-bold uppercase text-[#B4C0D2]">
                          Imprint Slot {slotIdx + 1}{' '}
                          {activeImprintSlot === slotIdx ? '· Active' : ''}
                        </div>
                        <div
                          className="font-bold text-sm truncate mt-0.5"
                          style={{color: iDef?.color ?? '#B4C0D2'}}>
                          {iDef?.name ?? 'Empty'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ECHO_IMPRINTS_DATA.map((imp) => {
                    const unlocked =
                      progression.unlockedImprints?.includes(imp.id) ?? false;
                    const in1 = progression.equippedImprints?.[0] === imp.id;
                    const in2 = progression.equippedImprints?.[1] === imp.id;
                    const isSel = selectedImprint === imp.id;
                    return (
                      <button
                        key={imp.id}
                        type="button"
                        onClick={() => {
                          gameAudio.playCrispClick();
                          setSelectedImprint(imp.id);
                        }}
                        style={{
                          borderColor: isSel
                            ? THEME.convergenceGold
                            : in1 || in2
                              ? THEME.convergenceViolet
                              : 'rgba(180, 192, 210, 0.24)',
                        }}
                        className={`aura-btn rounded-md p-3 border bg-[#1C2438] text-left flex items-center gap-3 ${
                          unlocked ? '' : 'opacity-65'
                        }`}>
                        <div className="rounded overflow-hidden border border-[#4A5772] shrink-0">
                          <CreaturePortrait kind={imp.enemyKind} size={42} />
                        </div>
                        <div className="min-w-0">
                          <div
                            className="font-bold text-sm truncate"
                            style={{color: imp.color}}>
                            {imp.name}
                          </div>
                          <div className="text-xs text-[#B4C0D2] truncate">
                            {in1
                              ? 'Equipped · Slot 1'
                              : in2
                                ? 'Equipped · Slot 2'
                                : unlocked
                                  ? 'Unlocked'
                                  : `${Math.min(progression.monsterKills?.[imp.enemyKind] ?? 0, imp.unlockTarget)}/${imp.unlockTarget} defeated`}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-md bg-[#1C2438] border border-[#4A5772]/50 p-4 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="rounded-md border-2 border-[#B5A0F0]/70 shrink-0 overflow-hidden">
                    <CreaturePortrait kind={selImpDef.enemyKind} size={64} />
                  </div>
                  <div className="min-w-0">
                    <h3
                      className="text-lg font-black truncate"
                      style={{color: selImpDef.color}}>
                      {selImpDef.name}
                    </h3>
                    <div
                      style={{fontFamily: THEME.monoFont}}
                      className="text-xs text-[#B4C0D2]">
                      {selImpCreatureName}:{' '}
                      {Math.min(selImpKills, selImpDef.unlockTarget)}/
                      {selImpDef.unlockTarget}
                    </div>
                  </div>
                </div>
                <p className="text-sm text-[#F7F0E4] leading-relaxed">
                  {selImpDef.effect}
                </p>
                <GameButton
                  variant="convergence"
                  disabled={!selImpUnlocked}
                  onClick={() =>
                    onEquipImprint(activeImprintSlot, selImpDef.id)
                  }
                  className="w-full">
                  <span>
                    {selImpUnlocked
                      ? `Equip in Imprint Slot ${activeImprintSlot + 1}`
                      : `Defeat ${selImpDef.unlockTarget} ${selImpCreatureName} to Unlock`}
                  </span>
                </GameButton>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* WARDEN & TITAN TECHNIQUES TAB                                     */}
          {/* ================================================================= */}
          {tab === 'TECHNIQUES' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {TECHNIQUES.map((tech) => {
                const unlocked = progression.unlockedTechniques.includes(
                  tech.id,
                );
                const reqText =
                  tech.requiresBoss && !progression.mourningKingDefeated
                    ? 'Defeat The Shattered Seraph to unlock'
                    : tech.requiredWardenLevel &&
                        progression.accountLevel < tech.requiredWardenLevel
                      ? `Reach Warden Level ${tech.requiredWardenLevel} to unlock`
                      : null;
                const canAfford =
                  !reqText && progression.echoShards >= tech.shardCost;
                return (
                  <div
                    key={tech.id}
                    className={`rounded-md p-4 bg-[#1C2438] border flex flex-col justify-between gap-3 ${
                      tech.requiresBoss
                        ? 'border-[#F0C574]/60'
                        : 'border-[#4A5772]/45'
                    }`}>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span style={{color: THEME.sorrowPrimary}}>
                            <ArcadeIcon name="technique" size={18} />
                          </span>
                          <span className="font-bold text-sm sm:text-base text-[#F7F0E4] truncate">
                            {tech.name}
                          </span>
                        </div>
                        {tech.tag && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#27233F] border border-[#F0C574]/70 text-[#F0C574] shrink-0">
                            {tech.tag}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-[#B4C0D2] leading-relaxed">
                        {tech.desc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#4A5772]/35 flex items-center justify-between gap-2">
                      {unlocked ? (
                        <span className="text-xs font-black text-[#6E9B7D]">
                          UNLOCKED
                        </span>
                      ) : reqText ? (
                        <span className="text-xs font-bold text-[#ED535F]">
                          {reqText}
                        </span>
                      ) : (
                        <>
                          {!canAfford ? (
                            <span className="text-xs font-bold text-[#ED535F]">
                              Not enough Echo Shards
                            </span>
                          ) : (
                            <span className="text-xs text-[#B4C0D2]">
                              Ready to learn
                            </span>
                          )}
                          <GameButton
                            variant="primary"
                            size="sm"
                            disabled={!canAfford}
                            onClick={() => onUnlockTechnique(tech.id)}>
                            <span>Unlock · {tech.shardCost} Shards</span>
                          </GameButton>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================================================================= */}
          {/* COAT STYLES / OUTFITS TAB (Separated cleanly!)                    */}
          {/* ================================================================= */}
          {tab === 'OUTFITS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {OUTFITS.map((out) => {
                const alreadyOwned =
                  Boolean(out.unlockedByDefault) ||
                  Boolean(progression.unlockedOutfits?.includes(out.id)) ||
                  progression.outfitAccent === out.id ||
                  (out.requiresStory && progression.storyCleared) ||
                  (out.requiresBoss && progression.mourningKingDefeated);
                const canBuy =
                  !alreadyOwned &&
                  Boolean(out.shardCost) &&
                  progression.echoShards >= (out.shardCost ?? 0);
                const equipped = progression.outfitAccent === out.id;
                const swatch =
                  out.id === 'WARDEN_GOLD'
                    ? THEME.convergenceGold
                    : out.id === 'ECLIPSE'
                      ? THEME.convergenceViolet
                      : out.id === 'CRIMSON_SOVEREIGN'
                        ? THEME.ragePrimary
                        : THEME.sorrowPrimary;

                return (
                  <div
                    key={out.id}
                    style={{
                      borderColor: equipped
                        ? THEME.convergenceGold
                        : 'rgba(180, 192, 210, 0.25)',
                    }}
                    className="rounded-md p-4 bg-[#1C2438] border flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        style={{
                          background: `linear-gradient(135deg, ${swatch}44, #111827)`,
                          borderColor: swatch,
                        }}
                        className="w-12 h-12 rounded-md border flex items-center justify-center shrink-0">
                        <ArcadeIcon name="convergence" size={24} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-base text-[#F7F0E4]">
                          {out.name}
                        </div>
                        <p className="text-xs text-[#B4C0D2] leading-relaxed mt-0.5">
                          {out.desc}
                        </p>
                      </div>
                    </div>

                    <GameButton
                      variant={equipped ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={equipped || (!alreadyOwned && !canBuy)}
                      onClick={() =>
                        onSelectOrCraftOutfit(
                          out.id,
                          alreadyOwned ? undefined : out.shardCost,
                        )
                      }
                      className="w-full">
                      <span>
                        {equipped
                          ? 'Equipped'
                          : alreadyOwned
                            ? 'Wear Outfit'
                            : out.shardCost
                              ? canBuy
                                ? `Unlock · ${out.shardCost} Shards`
                                : `${out.shardCost} Shards · Not enough`
                              : out.requiresStory && !progression.storyCleared
                                ? 'Complete Story Ch. 1'
                                : out.requiresBoss &&
                                    !progression.mourningKingDefeated
                                  ? 'Defeat The Shattered Seraph'
                                  : 'Select'}
                      </span>
                    </GameButton>
                  </div>
                );
              })}
            </div>
          )}

          {/* ================================================================= */}
          {/* WARDEN HAVEN VILLAGE RESTORATION TAB (Dedicated Section!)         */}
          {/* ================================================================= */}
          {tab === 'HAVEN' && (
            <div className="space-y-3">
              <div className="rounded-md bg-[#111827]/85 border border-[#F0C574]/35 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="font-bold text-[#F7F0E4]">
                  Warden Haven Restoration Progress
                </span>
                <span
                  style={{fontFamily: THEME.monoFont}}
                  className="font-bold text-[#F0C574]">
                  {progression.unlockedFragments.length}/7 Memory Fragments
                  Discovered
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {HQ_RECONSTRUCTION_PROJECTS.map((proj) => {
                  const done = progression.hqUpgrades?.includes(proj.id);
                  const enoughFrags =
                    progression.unlockedFragments.length >= proj.minFragments;
                  const canAfford =
                    enoughFrags && progression.echoShards >= proj.shardCost;
                  return (
                    <div
                      key={proj.id}
                      className="rounded-md p-4 bg-[#1C2438] border border-[#4A5772]/45 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm sm:text-base text-[#F7F0E4] flex items-center gap-2">
                            <ArcadeIcon name="hq" size={16} />
                            {proj.name}
                          </span>
                          {done && (
                            <span className="text-xs font-black text-[#6E9B7D] shrink-0">
                              RESTORED
                            </span>
                          )}
                        </div>
                        <p className="text-xs sm:text-sm text-[#B4C0D2] leading-relaxed">
                          {proj.desc}
                        </p>
                      </div>

                      {!done && (
                        <div className="pt-2 border-t border-[#4A5772]/35 flex items-center justify-between gap-2">
                          {!enoughFrags ? (
                            <span className="text-xs font-bold text-[#F0C574]">
                              Requires {proj.minFragments} Memory Fragments
                            </span>
                          ) : (
                            <>
                              {!canAfford ? (
                                <span className="text-xs font-bold text-[#ED535F]">
                                  Not enough Echo Shards
                                </span>
                              ) : (
                                <span className="text-xs text-[#6E9B7D] font-bold">
                                  Ready to restore
                                </span>
                              )}
                              <GameButton
                                variant="primary"
                                size="sm"
                                disabled={!canAfford}
                                onClick={() => onUnlockHqUpgrade(proj.id)}>
                                <span>Restore · {proj.shardCost} Shards</span>
                              </GameButton>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </MenuOverlay>
  );
}
