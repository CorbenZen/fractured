import React, {useEffect, useRef, useState} from 'react';
import {getConfig, THEME} from '../constants';
import {COMBAT_LESSONS, getDailyChallengeSeed, WEAPONS} from '../data/gameData';
import type {NavImmediateCommand} from '../Game';
import {hudStore, useHudSelector} from '../systems/hudStore';
import {TouchCombatPad} from '../TouchControls';
import type {
  ArenaThemeId,
  CombatNoticeItem,
  GameActionQueue,
  GameMode,
  HudSnapshot,
  StoryChapterId,
  TouchState,
  WeaponId,
} from '../types';
import {gameAudio} from '../utils';
import {MenuOverlay} from '../utils/helper';
import {ArcadeIcon} from './ArcadeIcons';
import {DialoguePanel, FracturedEmblem, GameButton} from './AtelierUI';
import {
  CombatAbilityDock,
  CombatHeaderBar,
  CombatNotificationStack,
  CombatTopLeftBuffs,
  CombatTopRightNav,
} from './CombatHud';
import {CreaturePortrait} from './CreaturePortraits';
import {type WorkshopTabId} from './EquipmentWorkshopModal';
import {KaelAnimePortrait, WardenAllyPortrait} from './KaelPortraits';

const ScopedResonanceTrailHud = React.memo(function ScopedResonanceTrailHud({
  activeMode,
  stuckHintsEnabled,
  onNavCommand,
  onOpenGuide,
}: {
  activeMode: GameMode;
  stuckHintsEnabled: boolean;
  onNavCommand: (cmd: NavImmediateCommand) => void;
  onOpenGuide: () => void;
}) {
  const s = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      bossActive: h.bossActive,
      hasDialogue: Boolean(h.dialogueText),
      missionName: h.navGuidance.missionName,
      trailActive: h.navGuidance.trailActive,
      canShowTrail: h.navGuidance.canShowTrail,
      objectiveTitle: h.navGuidance.objectiveTitle,
      progressLabel: h.navGuidance.progressLabel,
      nextAction: h.navGuidance.nextAction,
      destinationLabel: h.navGuidance.destinationLabel,
      distanceM: h.navGuidance.distanceM,
      isOptionalRoute: h.navGuidance.isOptionalRoute,
      optionalTargetLabel: h.navGuidance.optionalTargetLabel,
      stuckHintVisible: h.stuckHintVisible,
    }),
    (a, b) =>
      a.cinematicActive === b.cinematicActive &&
      a.bossActive === b.bossActive &&
      a.hasDialogue === b.hasDialogue &&
      a.missionName === b.missionName &&
      a.trailActive === b.trailActive &&
      a.canShowTrail === b.canShowTrail &&
      a.objectiveTitle === b.objectiveTitle &&
      a.progressLabel === b.progressLabel &&
      a.nextAction === b.nextAction &&
      a.destinationLabel === b.destinationLabel &&
      a.distanceM === b.distanceM &&
      a.isOptionalRoute === b.isOptionalRoute &&
      a.optionalTargetLabel === b.optionalTargetLabel &&
      a.stuckHintVisible === b.stuckHintVisible,
  );

  if (s.cinematicActive) return null;

  const hideOnTightMobile = s.bossActive || s.hasDialogue;

  if (s.trailActive) {
    const destText = s.isOptionalRoute
      ? s.optionalTargetLabel || s.destinationLabel
      : s.destinationLabel;
    return (
      <div
        data-ui-interactive="true"
        className={`${
          hideOnTightMobile ? 'hidden sm:block' : 'block'
        } pointer-events-auto w-[198px] sm:w-[258px]`}>
        <div
          style={{
            backgroundColor: 'rgba(13, 19, 32, 0.92)',
            borderColor: s.isOptionalRoute
              ? 'rgba(98, 202, 223, 0.72)'
              : 'rgba(240, 197, 116, 0.72)',
            boxShadow: THEME.shadowElevated,
          }}
          className="aura-panel-reveal rounded-md border px-2.5 py-2 space-y-1">
          <div className="flex items-center justify-between gap-1.5">
            <span
              style={{
                fontFamily: THEME.monoFont,
                color: s.isOptionalRoute
                  ? THEME.sorrowGlow
                  : THEME.convergenceGold,
              }}
              className="text-[9px] font-black tracking-wider uppercase truncate">
              {s.missionName}
            </span>
            <span
              style={{fontFamily: THEME.monoFont}}
              className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                s.isOptionalRoute
                  ? 'bg-[#173047] text-[#9BD8DD]'
                  : 'bg-[#2D473B] text-[#D1FAE5]'
              }`}>
              {s.isOptionalRoute ? 'OPTIONAL' : 'NAV ACTIVE'}
            </span>
          </div>

          <div className="text-[11px] font-bold text-[#F7F0E4] leading-snug">
            {s.objectiveTitle}
            {s.progressLabel ? ` — ${s.progressLabel}` : ''}
          </div>
          {s.nextAction && (
            <div className="hidden sm:block text-[10px] text-[#CBD5E1] leading-snug line-clamp-2">
              {s.nextAction}
            </div>
          )}

          {(destText || s.distanceM !== null) && (
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold text-[#F0C574]">
              <span className="truncate">
                ◇ {destText || 'Destination'}
                {s.distanceM !== null ? ` · ${s.distanceM}m` : ''}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            <button
              type="button"
              data-ui-interactive="true"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                gameAudio.playCrispClick();
                onNavCommand({type: 'SET_ACTIVE', active: false});
              }}
              className="aura-btn rounded px-2 py-0.5 bg-[#1C2438] hover:bg-[#332713] border border-[#4A5772] hover:border-[#F0C574] text-[10px] font-bold text-[#F7F0E4]">
              Stop Guidance
            </button>
            {s.isOptionalRoute && (
              <button
                type="button"
                data-ui-interactive="true"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  gameAudio.playPowerupChime();
                  onNavCommand({type: 'SET_CUSTOM_TARGET', target: null});
                }}
                className="aura-btn rounded px-2 py-0.5 bg-[#27233F] hover:bg-[#352E54] border border-[#F0C574]/60 text-[10px] font-bold text-[#F0C574]">
                Main Quest
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (stuckHintsEnabled && s.stuckHintVisible) {
    return (
      <div
        data-ui-interactive="true"
        className="pointer-events-auto w-[212px] sm:w-[258px]">
        <div
          style={{
            backgroundColor: 'rgba(13, 19, 32, 0.92)',
            borderColor: 'rgba(98, 202, 223, 0.55)',
            boxShadow: THEME.shadowElevated,
          }}
          className="aura-panel-reveal rounded-md border px-2.5 py-1.5 flex items-center justify-between gap-1.5 text-[11px]">
          <span className="font-semibold text-[#F7F0E4] truncate">
            Need direction?
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {s.canShowTrail && (
              <button
                type="button"
                data-ui-interactive="true"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  gameAudio.playPowerupChime();
                  onNavCommand({type: 'SET_ACTIVE', active: true});
                }}
                className="aura-btn rounded px-2 py-0.5 bg-[#27233F] border border-[#F0C574]/70 text-[10px] font-black text-[#F0C574]">
                Navigate
              </button>
            )}
            <button
              type="button"
              data-ui-interactive="true"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onNavCommand({type: 'DISMISS_STUCK'});
                onOpenGuide();
              }}
              className="aura-btn rounded px-2 py-0.5 bg-[#1E3A5F] border border-[#62CADF] text-[10px] font-bold text-[#E4F6FA]">
              Guide
            </button>
            <button
              type="button"
              data-ui-interactive="true"
              aria-label="Dismiss direction hint"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                gameAudio.playCrispClick();
                onNavCommand({type: 'DISMISS_STUCK'});
              }}
              className="px-1 text-[11px] font-bold text-[#B4C0D2] hover:text-[#F7F0E4]">
              ×
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Compact unobtrusive Quest Tracker pill when Trail is off in Story/Expedition/HQ
  if (activeMode !== 'TRAINING_ARENA' && s.canShowTrail && !hideOnTightMobile) {
    return (
      <div
        data-ui-interactive="true"
        className="pointer-events-auto w-[198px] sm:w-[244px]">
        <div
          style={{
            backgroundColor: 'rgba(13, 19, 32, 0.84)',
            borderColor: 'rgba(74, 87, 114, 0.65)',
          }}
          className="rounded-md border px-2.5 py-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-[#F7F0E4] truncate">
              {s.objectiveTitle}
              {s.progressLabel ? ` (${s.progressLabel})` : ''}
            </div>
            {s.distanceM !== null && (
              <div className="text-[9px] text-[#B4C0D2] truncate">
                ◇ {s.destinationLabel || 'Objective'} · {s.distanceM}m
              </div>
            )}
          </div>
          <button
            type="button"
            data-ui-interactive="true"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              gameAudio.playPowerupChime();
              onNavCommand({type: 'SET_ACTIVE', active: true});
            }}
            className="aura-btn rounded px-2 py-0.5 bg-[#1C2438] hover:bg-[#27233F] border border-[#F0C574]/70 text-[10px] font-black text-[#F0C574] shrink-0">
            Navigate
          </button>
        </div>
      </div>
    );
  }

  return null;
});

function shallowArrEq<T>(a: readonly T[] | null | undefined, b: readonly T[] | null | undefined): boolean {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

const ScopedCombatHeader = React.memo(function ScopedCombatHeader({
  accountLevel,
  echoShards,
  activeMode,
  reducedMotion,
  onSwitchSoul,
  onOpenGuide,
  onOpenPause,
}: {
  accountLevel: number;
  echoShards: number;
  activeMode: GameMode;
  reducedMotion: boolean;
  onSwitchSoul: () => void;
  onOpenGuide: () => void;
  onOpenPause: () => void;
}) {
  const s = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      personality: h.personality,
      hp: h.hp,
      maxHp: h.maxHp,
      resonance: h.resonance,
      charLevel: h.charLevel,
      combatScore: h.combatScore,
      comboCount: h.comboCount,
      switchUnlocked: h.switchUnlocked,
      convergenceLeft: h.convergenceLeft,
      hqZoneName: h.hqZoneName,
      objectiveText: h.objectiveText,
      objectiveIcon: h.objectiveIcon,
      dialogueSpeaker: h.dialogueSpeaker,
      dialogueMood: h.dialogueMood,
      frenzyLeft: h.frenzyLeft,
      sanctuaryLeft: h.sanctuaryLeft,
      enemiesRemaining: h.enemiesRemaining,
    }),
    (a, b) =>
      a.cinematicActive === b.cinematicActive &&
      a.personality === b.personality &&
      a.hp === b.hp &&
      a.maxHp === b.maxHp &&
      a.resonance === b.resonance &&
      a.charLevel === b.charLevel &&
      a.combatScore === b.combatScore &&
      a.comboCount === b.comboCount &&
      a.switchUnlocked === b.switchUnlocked &&
      (a.convergenceLeft > 0) === (b.convergenceLeft > 0) &&
      a.hqZoneName === b.hqZoneName &&
      a.objectiveText === b.objectiveText &&
      a.objectiveIcon === b.objectiveIcon &&
      a.dialogueSpeaker === b.dialogueSpeaker &&
      a.dialogueMood === b.dialogueMood &&
      (a.frenzyLeft > 0) === (b.frenzyLeft > 0) &&
      (a.sanctuaryLeft > 0) === (b.sanctuaryLeft > 0) &&
      (a.enemiesRemaining > 0) === (b.enemiesRemaining > 0) &&
      (a.resonance >= 100) === (b.resonance >= 100) &&
      (a.hp / Math.max(1, a.maxHp) < 0.28) ===
        (b.hp / Math.max(1, b.maxHp) < 0.28),
  );

  const [soulShiftAnim, setSoulShiftAnim] = useState(false);
  const prevPersRef = useRef(s.personality);

  useEffect(() => {
    if (s.personality !== prevPersRef.current) {
      prevPersRef.current = s.personality;
      if (!reducedMotion) {
        setSoulShiftAnim(true);
        const id = window.setTimeout(() => setSoulShiftAnim(false), 240);
        return () => window.clearTimeout(id);
      }
    }
  }, [s.personality, reducedMotion]);

  if (s.cinematicActive) return null;

  const canConvergence =
    s.resonance >= 100 && s.convergenceLeft <= 0 && s.switchUnlocked;
  const liveMood =
    s.dialogueSpeaker === s.personality && s.dialogueMood
      ? s.dialogueMood
      : s.hp / Math.max(1, s.maxHp) < 0.28
        ? 'Exhausted'
        : s.frenzyLeft > 0
          ? 'Angry'
          : s.sanctuaryLeft > 0
            ? 'Compassionate'
            : s.convergenceLeft > 0
              ? s.enemiesRemaining > 0
                ? 'Focused'
                : 'Calm'
              : s.enemiesRemaining > 0
                ? s.personality === 'SORROW'
                  ? 'Determined'
                  : 'Protective'
                : 'Neutral';

  return (
    <CombatHeaderBar
      personality={s.personality}
      mood={liveMood}
      hp={s.hp}
      maxHp={s.maxHp}
      resonance={s.resonance}
      charLevel={s.charLevel}
      accountLevel={accountLevel}
      echoShards={echoShards}
      score={s.combatScore}
      comboCount={s.comboCount}
      switchUnlocked={s.switchUnlocked}
      canConvergence={canConvergence}
      activeMode={activeMode}
      hqZoneName={s.hqZoneName}
      objectiveText={s.objectiveText}
      objectiveIcon={s.objectiveIcon}
      soulShiftAnim={soulShiftAnim}
      reducedMotion={reducedMotion}
      onSwitchSoul={onSwitchSoul}
      onOpenGuide={onOpenGuide}
      onOpenPause={onOpenPause}
    />
  );
});

const ScopedBuffs = React.memo(function ScopedBuffs({
  activeMode,
  reducedMotion,
}: {
  activeMode: GameMode;
  reducedMotion: boolean;
}) {
  const b = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      counterReadyLeft: Number(h.counterReadyLeft.toFixed(1)),
      convergenceLeft: Number(h.convergenceLeft.toFixed(1)),
      frenzyLeft: Number(h.frenzyLeft.toFixed(1)),
      sanctuaryLeft: Number(h.sanctuaryLeft.toFixed(1)),
      soulEchoLeft: Number(h.soulEchoLeft.toFixed(1)),
      soulEchoMode: h.soulEchoMode,
      emotionalBalance: Math.round(h.emotionalBalance / 4) * 4,
    }),
    (x, y) =>
      x.cinematicActive === y.cinematicActive &&
      x.counterReadyLeft === y.counterReadyLeft &&
      (x.counterReadyLeft > 0) === (y.counterReadyLeft > 0) &&
      x.convergenceLeft === y.convergenceLeft &&
      (x.convergenceLeft > 0) === (y.convergenceLeft > 0) &&
      x.frenzyLeft === y.frenzyLeft &&
      (x.frenzyLeft > 0) === (y.frenzyLeft > 0) &&
      x.sanctuaryLeft === y.sanctuaryLeft &&
      (x.sanctuaryLeft > 0) === (y.sanctuaryLeft > 0) &&
      x.soulEchoLeft === y.soulEchoLeft &&
      (x.soulEchoLeft > 0) === (y.soulEchoLeft > 0) &&
      x.soulEchoMode === y.soulEchoMode &&
      x.emotionalBalance === y.emotionalBalance,
  );
  if (b.cinematicActive) return null;
  return (
    <CombatTopLeftBuffs
      counterReadyLeft={b.counterReadyLeft}
      convergenceLeft={b.convergenceLeft}
      frenzyLeft={b.frenzyLeft}
      sanctuaryLeft={b.sanctuaryLeft}
      soulEchoLeft={b.soulEchoLeft}
      soulEchoMode={b.soulEchoMode}
      emotionalBalance={b.emotionalBalance}
      activeMode={activeMode}
      reducedMotion={reducedMotion}
      embedded
    />
  );
});

const ScopedTopRightNav = React.memo(function ScopedTopRightNav({
  activeMode,
  arenaTheme,
  onOpenMap,
}: {
  activeMode: GameMode;
  arenaTheme: ArenaThemeId;
  onOpenMap: () => void;
}) {
  const n = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      bossActive: h.bossActive,
      playerX: h.playerX,
      playerZ: h.playerZ,
      playerRotY: h.playerRotY,
      objectivePos: h.objectivePos,
      routeEndpointPos: h.navGuidance.routeEndpointPos,
      routePoints: h.navGuidance.routePoints,
      trailActive: h.navGuidance.trailActive,
      isOptionalRoute: h.navGuidance.isOptionalRoute,
      bossPos: h.bossPos,
      nearbyEncounters: h.nearbyEncounters,
      visitedLandmarks: h.visitedLandmarks,
      discoveredShrines: h.discoveredShrines,
      extractionActive: h.extractionActive,
      objectiveLabel: h.objectiveLabel,
      objectiveText: h.objectiveText,
      objectiveAngleDeg: h.objectiveAngleDeg,
      objectiveDistM: h.objectiveDistM,
      objectiveIcon: h.objectiveIcon,
      objectiveInstruction: h.objectiveInstruction,
    }),
    (a, b) =>
      a.cinematicActive === b.cinematicActive &&
      a.bossActive === b.bossActive &&
      a.playerX === b.playerX &&
      a.playerZ === b.playerZ &&
      a.playerRotY === b.playerRotY &&
      shallowArrEq(a.objectivePos, b.objectivePos) &&
      shallowArrEq(a.routeEndpointPos, b.routeEndpointPos) &&
      a.routePoints === b.routePoints &&
      a.trailActive === b.trailActive &&
      a.isOptionalRoute === b.isOptionalRoute &&
      shallowArrEq(a.bossPos, b.bossPos) &&
      a.nearbyEncounters === b.nearbyEncounters &&
      a.visitedLandmarks === b.visitedLandmarks &&
      a.discoveredShrines === b.discoveredShrines &&
      a.extractionActive === b.extractionActive &&
      a.objectiveLabel === b.objectiveLabel &&
      a.objectiveText === b.objectiveText &&
      a.objectiveAngleDeg === b.objectiveAngleDeg &&
      a.objectiveDistM === b.objectiveDistM &&
      a.objectiveIcon === b.objectiveIcon &&
      a.objectiveInstruction === b.objectiveInstruction,
  );
  if (n.cinematicActive) return null;
  return (
    <CombatTopRightNav
      mode={activeMode}
      arenaTheme={arenaTheme}
      bossActive={n.bossActive}
      playerX={n.playerX}
      playerZ={n.playerZ}
      playerRotY={n.playerRotY}
      objectivePos={n.objectivePos}
      routeEndpointPos={n.routeEndpointPos}
      routePoints={n.routePoints}
      trailActive={n.trailActive}
      isOptionalRoute={n.isOptionalRoute}
      bossPos={n.bossPos}
      nearbyEncounters={n.nearbyEncounters}
      visitedLandmarks={n.visitedLandmarks}
      discoveredShrines={n.discoveredShrines}
      extractionActive={n.extractionActive}
      objectiveLabel={n.objectiveLabel}
      objectiveText={n.objectiveText}
      objectiveAngleDeg={n.objectiveAngleDeg}
      objectiveDistM={n.objectiveDistM}
      objectiveIcon={n.objectiveIcon}
      objectiveInstruction={n.objectiveInstruction}
      onOpenMap={onOpenMap}
    />
  );
});

const ScopedAbilityDockAndTouch = React.memo(function ScopedAbilityDockAndTouch({
  activeMode,
  showTouchControls,
  reducedMotion,
  touchRef,
  actionQueueRef,
}: {
  activeMode: GameMode;
  showTouchControls: boolean;
  reducedMotion: boolean;
  touchRef: React.MutableRefObject<TouchState>;
  actionQueueRef: React.MutableRefObject<GameActionQueue>;
}) {
  const hud = useHudSelector(
    (h) => h,
    (a: HudSnapshot, b: HudSnapshot) =>
      a.cinematicActive === b.cinematicActive &&
      a.hqInTrainingZone === b.hqInTrainingZone &&
      a.personality === b.personality &&
      a.weapon === b.weapon &&
      a.resonance === b.resonance &&
      (a.resonance >= 100) === (b.resonance >= 100) &&
      a.switchUnlocked === b.switchUnlocked &&
      a.carryingCore === b.carryingCore &&
      a.heavyMaxCd === b.heavyMaxCd &&
      a.dashMaxCd === b.dashMaxCd &&
      a.specialMaxCd === b.specialMaxCd &&
      a.ultMaxCd === b.ultMaxCd &&
      a.soulEchoMaxCd === b.soulEchoMaxCd &&
      // Exact readiness & buff-expiry boundaries (never suppressed by epsilon!)
      (a.heavyCd <= 0) === (b.heavyCd <= 0) &&
      (a.dashCd <= 0) === (b.dashCd <= 0) &&
      (a.specialCd <= 0) === (b.specialCd <= 0) &&
      (a.ultCd <= 0) === (b.ultCd <= 0) &&
      (a.switchCd <= 0) === (b.switchCd <= 0) &&
      (a.soulEchoCd <= 0) === (b.soulEchoCd <= 0) &&
      (a.convergenceLeft <= 0) === (b.convergenceLeft <= 0) &&
      (a.frenzyLeft <= 0) === (b.frenzyLeft <= 0) &&
      (a.sanctuaryLeft <= 0) === (b.sanctuaryLeft <= 0) &&
      (a.heavyChargeRatio > 0.04) === (b.heavyChargeRatio > 0.04) &&
      (a.heavyChargeRatio >= 0.5) === (b.heavyChargeRatio >= 0.5) &&
      // Visual progress quantization strictly inside active cooldown/buff windows
      Number(a.convergenceLeft.toFixed(1)) === Number(b.convergenceLeft.toFixed(1)) &&
      Number(a.frenzyLeft.toFixed(1)) === Number(b.frenzyLeft.toFixed(1)) &&
      Number(a.sanctuaryLeft.toFixed(1)) === Number(b.sanctuaryLeft.toFixed(1)) &&
      Number(a.heavyCd.toFixed(1)) === Number(b.heavyCd.toFixed(1)) &&
      Number(a.dashCd.toFixed(1)) === Number(b.dashCd.toFixed(1)) &&
      Number(a.specialCd.toFixed(1)) === Number(b.specialCd.toFixed(1)) &&
      Number(a.ultCd.toFixed(1)) === Number(b.ultCd.toFixed(1)) &&
      Number(a.switchCd.toFixed(1)) === Number(b.switchCd.toFixed(1)) &&
      Number(a.soulEchoCd.toFixed(1)) === Number(b.soulEchoCd.toFixed(1)) &&
      Math.round(a.heavyChargeRatio * 50) === Math.round(b.heavyChargeRatio * 50) &&
      a.heavyMaxReady === b.heavyMaxReady &&
      a.activeAbilityId === b.activeAbilityId &&
      Math.round(a.activeAbilityPhase * 20) === Math.round(b.activeAbilityPhase * 20) &&
      a.activeAbilityReleased === b.activeAbilityReleased &&
      a.nearInteractLabel === b.nearInteractLabel &&
      a.nearInteractKind === b.nearInteractKind &&
      a.abyssChoiceOpen === b.abyssChoiceOpen &&
      a.expeditionRiskOffer === b.expeditionRiskOffer,
  );

  if (hud.cinematicActive) return null;
  const canConvergence =
    hud.resonance >= 100 && hud.convergenceLeft <= 0 && hud.switchUnlocked;

  return (
    <>
      {!showTouchControls && hud.nearInteractLabel && (
        <button
          type="button"
          data-ui-interactive="true"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            actionQueueRef.current.interact += 1;
          }}
          style={{
            backgroundColor: THEME.convergenceGold,
            color: THEME.obsidian,
          }}
          className={`aura-btn rounded-md absolute bottom-4 left-4 z-20 px-4 py-2 font-black text-xs shadow-lg pointer-events-auto flex items-center gap-2 border border-[#F7F0E4]/60 ${
            reducedMotion ? '' : 'aura-panel-reveal'
          }`}>
          <span style={{fontFamily: THEME.monoFont}}>[F]</span>
          <span>{hud.nearInteractLabel}</span>
        </button>
      )}

      {!showTouchControls && (activeMode !== 'HQ' || hud.hqInTrainingZone) && (
        <CombatAbilityDock
          hud={hud}
          canConvergence={canConvergence}
          touchRef={touchRef}
          actionQueueRef={actionQueueRef}
        />
      )}

      {showTouchControls &&
        !hud.abyssChoiceOpen &&
        !hud.expeditionRiskOffer && (
          <TouchCombatPad
            touch={touchRef}
            personality={hud.personality}
            canConvergence={canConvergence}
            ultReady={hud.ultCd <= 0}
            specialReady={hud.specialCd <= 0}
            heavyReady={hud.heavyCd <= 0}
            carryingCore={hud.carryingCore}
            dashCd={hud.dashCd}
            switchCd={hud.switchCd}
            soulEchoReady={hud.soulEchoCd <= 0}
            nearInteract={Boolean(hud.nearInteractLabel)}
            switchUnlocked={hud.switchUnlocked}
            reducedMotion={reducedMotion}
            stickRadius={getConfig('stickRadiusPx')}
          />
        )}
    </>
  );
});

const ScopedBossBanner = React.memo(function ScopedBossBanner() {
  const b = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      bossActive: h.bossActive,
      bossName: h.bossName,
      bossHp: h.bossHp,
      bossMaxHp: h.bossMaxHp,
      bossArmor: h.bossArmor,
      bossMaxArmor: h.bossMaxArmor,
      bossPhase: h.bossPhase,
      bossVulnerable: h.bossVulnerable,
    }),
    (x, y) =>
      x.cinematicActive === y.cinematicActive &&
      x.bossActive === y.bossActive &&
      x.bossName === y.bossName &&
      x.bossHp === y.bossHp &&
      x.bossMaxHp === y.bossMaxHp &&
      x.bossArmor === y.bossArmor &&
      x.bossMaxArmor === y.bossMaxArmor &&
      x.bossPhase === y.bossPhase &&
      x.bossVulnerable === y.bossVulnerable,
  );
  if (b.cinematicActive || !b.bossActive) return null;
  return (
    <div className="absolute top-2.5 left-1/2 -translate-x-1/2 w-[90%] max-w-md pointer-events-none z-20">
      <div className="rpg-panel px-4 py-2 border-[#ED535F]/75">
        <div className="flex items-center justify-between text-xs font-bold text-[#F7F0E4] mb-1">
          <span className="tracking-wider uppercase flex items-center gap-1.5">
            <span style={{color: THEME.ragePrimary}}>
              <ArcadeIcon name="boss" size={14} />
            </span>
            <span>
              {b.bossName} · P{b.bossPhase}
            </span>
            {b.bossVulnerable && (
              <span
                style={{backgroundColor: THEME.convergenceGold}}
                className="px-1.5 py-0.5 rounded text-[#111827] font-black text-[11px]">
                EXPOSED!
              </span>
            )}
          </span>
          <span style={{fontFamily: THEME.monoFont}}>
            {b.bossHp}/{b.bossMaxHp}
          </span>
        </div>
        <div className="w-full h-2.5 rounded-sm bg-[#111827] border border-[#4A5772] overflow-hidden mb-1">
          <div
            className="h-full transition-[width] duration-150"
            style={{
              backgroundColor: THEME.ragePrimary,
              width: `${Math.max(0, (b.bossHp / Math.max(1, b.bossMaxHp)) * 100)}%`,
            }}
          />
        </div>
        {b.bossArmor > 0 && (
          <div className="w-full h-1.5 rounded-sm bg-[#111827] overflow-hidden">
            <div
              className="h-full transition-[width] duration-150"
              style={{
                backgroundColor: THEME.convergenceGold,
                width: `${Math.max(0, (b.bossArmor / Math.max(1, b.bossMaxArmor)) * 100)}%`,
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
});

const ScopedNarrativeAndModals = React.memo(function ScopedNarrativeAndModals({
  activeMode,
  activeStoryChapterId,
  missionsCompleted,
  showTouchControls,
  isMobile,
  reducedMotion,
  reducedFlashing,
  combatNotices,
  actionQueueRef,
}: {
  activeMode: GameMode;
  activeStoryChapterId: StoryChapterId;
  missionsCompleted: number;
  showTouchControls: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  reducedFlashing: boolean;
  combatNotices: CombatNoticeItem[];
  actionQueueRef: React.MutableRefObject<GameActionQueue>;
}) {
  const n = useHudSelector(
    (h) => ({
      cinematicActive: h.cinematicActive,
      cinematicLetterbox: h.cinematicLetterbox,
      cinematicTitle: h.cinematicTitle,
      cinematicProgress: h.cinematicProgress,
      cinematicBeat: h.cinematicBeat,
      dialogueSpeaker: h.dialogueSpeaker,
      dialogueMood: h.dialogueMood,
      dialogueText: h.dialogueText,
      bossActive: h.bossActive,
      upgradePoints: h.upgradePoints,
      impactFlashKind: h.impactFlashKind,
      onboardingStep: h.onboardingStep,
      combatHint: h.combatHint,
      currentLandmarkName: h.currentLandmarkName,
      trailActive: h.navGuidance.trailActive,
      stuckHintVisible: h.stuckHintVisible,
      expeditionRiskOffer: h.expeditionRiskOffer,
      abyssChoiceOpen: h.abyssChoiceOpen,
      abyssChoices: h.abyssChoices,
    }),
    (a, b) =>
      a.cinematicActive === b.cinematicActive &&
      a.cinematicLetterbox === b.cinematicLetterbox &&
      a.cinematicTitle === b.cinematicTitle &&
      Math.abs(a.cinematicProgress - b.cinematicProgress) < 0.015 &&
      a.cinematicBeat === b.cinematicBeat &&
      a.dialogueSpeaker === b.dialogueSpeaker &&
      a.dialogueMood === b.dialogueMood &&
      a.dialogueText === b.dialogueText &&
      a.bossActive === b.bossActive &&
      a.upgradePoints === b.upgradePoints &&
      a.impactFlashKind === b.impactFlashKind &&
      a.onboardingStep === b.onboardingStep &&
      a.combatHint === b.combatHint &&
      a.currentLandmarkName === b.currentLandmarkName &&
      a.trailActive === b.trailActive &&
      a.stuckHintVisible === b.stuckHintVisible &&
      a.expeditionRiskOffer === b.expeditionRiskOffer &&
      a.abyssChoiceOpen === b.abyssChoiceOpen &&
      a.abyssChoices === b.abyssChoices,
  );

  const [locationBanner, setLocationBanner] = useState<string | null>(null);
  const lastLandmarkRef = useRef('');

  useEffect(() => {
    if (n.cinematicActive || !n.currentLandmarkName) return;
    if (n.currentLandmarkName !== lastLandmarkRef.current) {
      lastLandmarkRef.current = n.currentLandmarkName;
      setLocationBanner(n.currentLandmarkName);
      const id = window.setTimeout(() => setLocationBanner(null), 2200);
      return () => window.clearTimeout(id);
    }
  }, [n.cinematicActive, n.currentLandmarkName]);

  const dailySeedInfo = getDailyChallengeSeed();

  return (
    <>
      {!n.cinematicActive &&
        !n.bossActive &&
        !n.trailActive &&
        !n.stuckHintVisible &&
        combatNotices.length === 0 &&
        activeMode !== 'HQ' &&
        activeMode !== 'TRAINING_ARENA' &&
        n.upgradePoints === 0 &&
        locationBanner && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <div
              style={{
                backgroundColor: 'rgba(17, 24, 39, 0.9)',
                borderColor: THEME.convergenceGold,
              }}
              className="aura-panel-reveal rounded-md px-4 py-1 border-y text-center shadow-lg">
              <div
                style={{fontFamily: THEME.displayFont, color: THEME.ivory}}
                className="text-xs sm:text-sm font-black tracking-[0.16em] uppercase">
                {locationBanner}
              </div>
            </div>
          </div>
        )}

      {!reducedFlashing && n.impactFlashKind !== 'NONE' && (
        <div
          className={`absolute inset-0 z-20 pointer-events-none border-8 transition-opacity duration-75 ${
            n.impactFlashKind === 'PERFECT'
              ? 'border-[#62CADF]/75 bg-[#62CADF]/10'
              : n.impactFlashKind === 'CONVERGENCE'
                ? 'border-[#F0C574]/80 bg-gradient-to-tr from-[#ED535F]/10 via-[#B5A0F0]/10 to-[#62CADF]/10'
                : 'border-[#ED535F]/75 bg-[#ED535F]/10'
          }`}
        />
      )}

      {!n.cinematicActive &&
        !n.bossActive &&
        !n.trailActive &&
        !n.stuckHintVisible &&
        !n.dialogueText &&
        combatNotices.length === 0 &&
        n.upgradePoints === 0 &&
        missionsCompleted === 0 &&
        (activeMode === 'STORY' || activeMode === 'FRACTURE_EXPEDITION') &&
        n.onboardingStep < 2 && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[90vw]">
            <div
              style={{
                backgroundColor: 'rgba(17, 24, 39, 0.94)',
                borderColor: THEME.convergenceGold,
              }}
              className="aura-panel-reveal rounded-md px-3.5 py-2 border shadow-xl flex items-center gap-2.5 text-xs font-bold text-[#F7F0E4]">
              <span style={{color: THEME.convergenceGold}}>
                <ArcadeIcon
                  name={n.onboardingStep === 0 ? 'dodge' : 'attack'}
                  size={16}
                />
              </span>
              <span>
                {n.onboardingStep === 0
                  ? showTouchControls || isMobile
                    ? 'You control KAEL · Drag the Left Stick toward the Echoes ahead'
                    : 'You control KAEL · Move with W A S D toward the Echoes ahead'
                  : showTouchControls || isMobile
                    ? 'Tap ATK to strike — chain 3 hits to clear the Echoes!'
                    : 'Press Left-Click to strike — chain 3 hits to clear the Echoes!'}
              </span>
            </div>
          </div>
        )}

      {!n.cinematicActive &&
        combatNotices.length === 0 &&
        !n.dialogueText &&
        n.combatHint && (
          <div
            className={`aura-panel-reveal rounded-md absolute left-1/2 -translate-x-1/2 z-20 px-3 py-1 bg-[#111827]/94 border border-[#ED535F] text-[#F7F0E4] text-xs font-bold whitespace-nowrap pointer-events-none shadow ${
              n.bossActive
                ? 'top-24'
                : activeMode === 'TRAINING_ARENA' || activeMode === 'HQ'
                  ? 'top-16'
                  : 'top-14'
            }`}>
            {n.combatHint}
          </div>
        )}

      {!n.cinematicActive && n.upgradePoints > 0 && (
        <div
          data-ui-interactive="true"
          className={`aura-panel-reveal rounded-md absolute left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-[#111827]/95 border border-[#F0C574] px-3 py-1.5 shadow-xl ${
            n.bossActive ? 'top-20' : 'top-2.5'
          }`}>
          <span
            style={{fontFamily: THEME.monoFont, color: THEME.convergenceGold}}
            className="text-xs font-bold whitespace-nowrap">
            UPG ({n.upgradePoints}):
          </span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              actionQueueRef.current.upgradeAttack += 1;
            }}
            className="aura-btn rounded px-2.5 py-0.5 bg-[#C23946] text-xs font-bold text-[#F7F0E4] pointer-events-auto">
            +ATK {!showTouchControls && '[1]'}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              actionQueueRef.current.upgradeAbility += 1;
            }}
            className="aura-btn rounded px-2.5 py-0.5 bg-[#62CADF] text-xs font-bold text-[#111827] pointer-events-auto">
            +SKL {!showTouchControls && '[2]'}
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              actionQueueRef.current.upgradeVitality += 1;
            }}
            className="aura-btn rounded px-2.5 py-0.5 bg-[#6E9B7D] text-xs font-bold text-[#111827] pointer-events-auto">
            +HP {!showTouchControls && '[3]'}
          </button>
        </div>
      )}

      {n.expeditionRiskOffer && (
        <MenuOverlay tone="neutral" size="compact" zIndex={39}>
          <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center p-5 gap-3">
            <h2
              style={{fontFamily: THEME.displayFont, color: THEME.convergenceGold}}
              className="text-xl sm:text-2xl font-black text-center">
              PORTAL GUARDIAN CLEARED
            </h2>
            <p className="text-xs sm:text-sm text-[#F4EEE3] text-center">
              Extract safely with your spoils, or challenge{' '}
              <strong style={{color: THEME.ragePrimary}}>
                Elite Fracture Ambush
              </strong>{' '}
              for{' '}
              <strong style={{color: THEME.convergenceGold}}>
                +140 Bonus Echo Shards
              </strong>
              ?
            </p>
            <div className="w-full grid grid-cols-1 gap-2">
              <GameButton
                variant="danger"
                onClick={() => {
                  actionQueueRef.current.acceptExpeditionRisk = 1;
                }}>
                <span>ACCEPT HIGH-RISK ENCOUNTER</span>
              </GameButton>
              <GameButton
                variant="primary"
                onClick={() => {
                  actionQueueRef.current.acceptExpeditionRisk = 2;
                }}>
                <span>EXTRACT SAFELY NOW</span>
              </GameButton>
            </div>
          </div>
        </MenuOverlay>
      )}

      {n.abyssChoiceOpen && (
        <MenuOverlay tone="neutral" size="compact" zIndex={38}>
          <div className="rpg-panel w-full max-h-[calc(100dvh-16px)] overflow-y-auto flex flex-col items-center p-5 gap-3">
            <div className="text-center space-y-0.5">
              <div className="text-[11px] font-black uppercase tracking-widest text-[#72C6DE]">
                {activeMode === 'DAILY_CHALLENGE'
                  ? `Daily Seeded Blessing · ${dailySeedInfo.dateKey}`
                  : 'Expedition Milestone Complete'}
              </div>
              <h2
                style={{fontFamily: THEME.displayFont, color: THEME.convergenceGold}}
                className="text-xl sm:text-2xl font-black">
                EXPEDITION BLESSINGS
              </h2>
              <p className="text-xs text-[#A7B2C4]">
                Choose 1 of 3 temporary blessings for the rest of this run.
              </p>
            </div>
            <div className="w-full space-y-2">
              {n.abyssChoices.map((upg, idx) => (
                <button
                  key={upg.id}
                  type="button"
                  onClick={() => {
                    actionQueueRef.current.pickAbyssIdx = idx;
                  }}
                  style={{borderColor: `${upg.accent}99`}}
                  className="rpg-stepped w-full text-left p-3 bg-[#1A2435] hover:bg-[#273449] border-2 hover:border-[#DDBB79] transition-colors flex items-center gap-3">
                  <div
                    style={{
                      borderColor: upg.accent,
                      color: upg.accent,
                    }}
                    className="w-10 h-10 bg-[#101624] border flex items-center justify-center shrink-0">
                    <ArcadeIcon name={upg.icon} size={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="font-black text-sm truncate"
                        style={{color: upg.accent}}>
                        {upg.name}
                      </span>
                      <span
                        style={{fontFamily: THEME.monoFont}}
                        className="text-[10px] font-bold px-1.5 py-0.5 bg-[#101624] border border-[#45546C] text-[#F4EEE3] shrink-0">
                        {upg.shortTag}
                      </span>
                    </div>
                    <div className="text-xs text-[#F4EEE3]/90 mt-0.5 leading-snug">
                      {upg.desc}
                    </div>
                  </div>
                </button>
              ))}
            </div>
            <div className="w-full text-center text-[11px] text-[#A7B2C4] pt-1 border-t border-[#45546C]">
              Echo Shards gathered here unlock weapons, upgrade gear, and restore Warden Haven.
            </div>
          </div>
        </MenuOverlay>
      )}

      {n.cinematicActive && (
        <>
          {!reducedFlashing && n.cinematicBeat === 'SPEED_LINES' && (
            <div className="absolute inset-0 z-10 pointer-events-none anime-speed-lines opacity-75" />
          )}
          {(n.cinematicBeat === 'BREATH_BREAK' ||
            n.cinematicBeat === 'TEARS') && (
            <div className="absolute inset-0 z-10 pointer-events-none bg-[#172B3A]/30 transition-colors duration-500" />
          )}
          {n.cinematicBeat === 'CUT_IN' &&
            n.dialogueSpeaker !== 'BOSS' &&
            n.dialogueSpeaker !== 'WARDEN' && (
              <div
                className={`rpg-panel absolute right-4 z-20 pointer-events-none hidden sm:flex items-center gap-2 px-3 py-1.5 ${
                  n.cinematicLetterbox ? 'top-12' : 'top-14'
                }`}>
                <KaelAnimePortrait
                  personality={
                    n.dialogueSpeaker === 'SORROW'
                      ? 'SORROW'
                      : n.dialogueSpeaker === 'CONVERGENCE'
                        ? 'CONVERGENCE'
                        : 'RAGE'
                  }
                  mood={n.dialogueMood}
                  size={36}
                />
                <span className="text-[11px] font-black tracking-widest uppercase text-[#F4EEE3]">
                  {n.dialogueSpeaker === 'SORROW'
                    ? 'SORROW'
                    : n.dialogueSpeaker === 'CONVERGENCE'
                      ? 'HARMONY'
                      : 'RAGE'}
                </span>
              </div>
            )}

          {n.cinematicLetterbox ? (
            <>
              <div className="absolute top-0 inset-x-0 h-9 sm:h-10 bg-[#090D18]/94 z-20 flex items-center justify-between px-3 border-b border-[#45546C]/70">
                <div className="flex items-center gap-2 min-w-0">
                  <FracturedEmblem size={18} reducedMotion={reducedMotion} />
                  <span
                    style={{fontFamily: THEME.displayFont}}
                    className="text-xs font-bold tracking-[0.16em] uppercase text-[#F4EEE3] truncate">
                    {n.cinematicTitle || 'Story Sequence'}
                  </span>
                </div>
                <button
                  type="button"
                  data-ui-interactive="true"
                  onClick={() => {
                    actionQueueRef.current.skipIntro += 1;
                  }}
                  className="aura-btn rounded px-2.5 py-0.5 bg-[#1A2435] hover:bg-[#273449] border border-[#DDBB79]/65 text-xs font-bold text-[#DDBB79] pointer-events-auto shrink-0">
                  {showTouchControls ? 'Skip Scene' : 'Skip [Enter]'}
                </button>
              </div>
              <div className="absolute bottom-0 inset-x-0 h-7 sm:h-9 bg-[#090D18]/94 z-20 border-t border-[#45546C]/70 flex items-center px-3">
                <div className="w-full h-1 rounded-full bg-[#1A2435] overflow-hidden">
                  <div
                    className="h-full transition-all duration-100"
                    style={{
                      background: `linear-gradient(90deg, ${THEME.ragePrimary}, ${THEME.convergenceGold}, ${THEME.sorrowGlow})`,
                      width: `${Math.round(n.cinematicProgress * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                data-ui-interactive="true"
                onClick={() => {
                  actionQueueRef.current.skipIntro += 1;
                }}
                className="aura-btn rounded-md px-3 py-1 bg-[#090D18]/85 border border-[#DDBB79]/65 text-xs font-bold text-[#DDBB79] pointer-events-auto shadow-lg">
                {showTouchControls ? 'Skip' : 'Skip [Enter]'}
              </button>
            </div>
          )}
        </>
      )}

      {n.dialogueText && n.dialogueSpeaker && (() => {
        const rawText = n.dialogueText;
        const allyMatch =
          n.dialogueSpeaker === 'WARDEN'
            ? rawText.match(/^(REI|NOVA|MIRA|ASH):\s*(.*)$/)
            : null;
        const architectMatch =
          n.dialogueSpeaker === 'BOSS'
            ? rawText.match(/^THE ARCHITECT:\s*(.*)$/)
            : null;
        const allyId = allyMatch
          ? (allyMatch[1] as 'REI' | 'NOVA' | 'MIRA' | 'ASH')
          : null;
        const displayText = allyMatch
          ? allyMatch[2]
          : architectMatch
            ? architectMatch[1]
            : rawText;

        const speakerLabel = allyId
          ? allyId
          : architectMatch
            ? 'THE ARCHITECT'
            : n.dialogueSpeaker === 'RAGE'
              ? 'KAEL · RAGE'
              : n.dialogueSpeaker === 'SORROW'
                ? 'KAEL · SORROW'
                : n.dialogueSpeaker === 'CONVERGENCE'
                  ? 'KAEL · CONVERGENCE'
                  : n.dialogueSpeaker === 'BOSS'
                    ? activeStoryChapterId === 'CH6_CONVERGENCE' &&
                      activeMode === 'STORY'
                      ? 'THE ARCHITECT'
                      : 'THE SHATTERED SERAPH'
                    : 'WARDEN HAVEN';

        const roleTag = allyId
          ? allyId === 'REI'
            ? 'Rival'
            : allyId === 'NOVA'
              ? 'Forge Smith'
              : allyId === 'MIRA'
                ? 'Archivist'
                : 'Veteran'
          : architectMatch
            ? 'Sovereign'
            : n.dialogueSpeaker === 'RAGE'
              ? n.dialogueMood || 'Unbroken Flame'
              : n.dialogueSpeaker === 'SORROW'
                ? n.dialogueMood || 'Silent Tide'
                : n.dialogueSpeaker === 'CONVERGENCE'
                  ? 'Harmony'
                  : n.dialogueSpeaker === 'BOSS'
                    ? 'Guardian'
                    : undefined;

        const accentColor = allyId
          ? allyId === 'REI'
            ? THEME.sorrowPrimary
            : allyId === 'NOVA'
              ? THEME.successGreen
              : allyId === 'MIRA'
                ? THEME.convergenceGold
                : THEME.ragePrimary
          : n.dialogueSpeaker === 'SORROW'
            ? THEME.sorrowPrimary
            : n.dialogueSpeaker === 'CONVERGENCE'
              ? THEME.convergenceViolet
              : n.dialogueSpeaker === 'BOSS'
                ? THEME.convergenceGold
                : n.dialogueSpeaker === 'WARDEN'
                  ? THEME.convergenceGold
                  : THEME.ragePrimary;

        const portraitNode = allyId ? (
          <WardenAllyPortrait id={allyId} size={46} />
        ) : n.dialogueSpeaker === 'BOSS' ? (
          <div className="border-2 border-[#DDBB79] bg-[#101624] shrink-0 overflow-hidden">
            <CreaturePortrait kind="MOURNING_KING" size={44} />
          </div>
        ) : n.dialogueSpeaker === 'WARDEN' ? (
          <div className="w-11 h-11 bg-[#101624] border-2 border-[#DDBB79] flex items-center justify-center shrink-0">
            <FracturedEmblem size={24} variant="color" />
          </div>
        ) : (
          <KaelAnimePortrait
            personality={
              n.dialogueSpeaker === 'SORROW'
                ? 'SORROW'
                : n.dialogueSpeaker === 'CONVERGENCE'
                  ? 'CONVERGENCE'
                  : 'RAGE'
            }
            mood={n.dialogueMood}
            size={46}
          />
        );

        return (
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none ${
              n.cinematicActive
                ? `w-[94%] max-w-2xl ${
                    n.cinematicLetterbox
                      ? 'bottom-10 sm:bottom-12'
                      : 'bottom-5 sm:bottom-7'
                  }`
                : `w-[92%] max-w-lg ${
                    showTouchControls
                      ? n.bossActive || combatNotices.length > 0
                        ? 'top-24'
                        : 'top-14'
                      : 'bottom-24'
                  }`
            }`}>
            {n.cinematicActive ? (
              displayText.trim() === '' ||
              displayText.trim() === '—' ? null : displayText.trim() ===
                '...' ? (
                <div className="flex justify-center pb-1">
                  <span
                    style={{
                      textShadow: '0 2px 10px rgba(0, 0, 0, 0.95)',
                      color: accentColor,
                    }}
                    className="text-base sm:text-lg font-bold tracking-[0.35em] opacity-80">
                    ...
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(9, 13, 24, 0.25) 0%, rgba(9, 13, 24, 0.88) 18%, rgba(9, 13, 24, 0.88) 82%, rgba(9, 13, 24, 0.25) 100%)',
                    borderColor: `${accentColor}55`,
                  }}
                  className="rounded-lg border-y px-4 py-2.5 sm:px-6 sm:py-3 text-center shadow-2xl backdrop-blur-[2px]">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{backgroundColor: accentColor}}
                    />
                    <span
                      style={{
                        color: accentColor,
                        fontFamily: THEME.displayFont,
                      }}
                      className="text-[11px] sm:text-xs font-black tracking-[0.16em] uppercase">
                      {speakerLabel}
                    </span>
                    {roleTag && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[#B4C0D2]/85">
                        · {roleTag}
                      </span>
                    )}
                  </div>
                  <p
                    style={{
                      textShadow: '0 2px 8px rgba(0, 0, 0, 0.96)',
                    }}
                    className="text-sm sm:text-base font-semibold leading-snug text-[#F7F0E4]">
                    {displayText}
                  </p>
                </div>
              )
            ) : (
              <DialoguePanel
                speakerLabel={speakerLabel}
                roleTag={roleTag}
                text={displayText}
                accentColor={accentColor}
                portrait={portraitNode}
                onAdvance={() => {
                  gameAudio.playCrispClick();
                  actionQueueRef.current.advanceDialogue += 1;
                }}
              />
            )}
          </div>
        );
      })()}
    </>
  );
});

const ScopedHudObservers = React.memo(function ScopedHudObservers({
  activeMode,
  activeLessonId,
  completedLessons,
  showToast,
  onMarkLessonComplete,
}: {
  activeMode: GameMode;
  activeLessonId: number | null;
  completedLessons: number[];
  showToast: (msg: string, dur?: number) => void;
  onMarkLessonComplete: (id: number) => void;
}) {
  const obs = useHudSelector(
    (h) => ({
      switchUnlocked: h.switchUnlocked,
      cinematicActive: h.cinematicActive,
      tutorialFlags: h.tutorialFlags,
    }),
    (a, b) =>
      a.switchUnlocked === b.switchUnlocked &&
      a.cinematicActive === b.cinematicActive &&
      a.tutorialFlags === b.tutorialFlags,
  );
  const prevSwitchRef = useRef(false);

  useEffect(() => {
    if (
      activeMode === 'STORY' &&
      obs.switchUnlocked &&
      !prevSwitchRef.current &&
      !obs.cinematicActive
    ) {
      showToast('NEW ABILITY · Press [Q] to Shift Between Rage & Sorrow', 3200);
      prevSwitchRef.current = true;
      return;
    }
    prevSwitchRef.current = obs.switchUnlocked;
  }, [activeMode, obs.switchUnlocked, obs.cinematicActive, showToast]);

  useEffect(() => {
    if (activeLessonId === null) return;
    const lesson = COMBAT_LESSONS.find((l) => l.id === activeLessonId);
    if (!lesson) return;
    if (obs.tutorialFlags[lesson.flagKey]) {
      if (!completedLessons.includes(lesson.id)) {
        onMarkLessonComplete(lesson.id);
        gameAudio.playPowerupChime();
        showToast(`LESSON ${lesson.id} COMPLETE: ${lesson.shortGoal}!`, 2600);
      }
    }
  }, [
    activeLessonId,
    obs.tutorialFlags,
    completedLessons,
    onMarkLessonComplete,
    showToast,
  ]);

  return null;
});

export function CombatHeaderScoped({
  accountLevel,
  echoShards,
  activeMode,
  reducedMotion,
  onSwitchSoul,
  onOpenGuide,
  onOpenPause,
}: {
  accountLevel: number;
  echoShards: number;
  activeMode: GameMode;
  reducedMotion: boolean;
  onSwitchSoul: () => void;
  onOpenGuide: () => void;
  onOpenPause: () => void;
}) {
  return (
    <ScopedCombatHeader
      accountLevel={accountLevel}
      echoShards={echoShards}
      activeMode={activeMode}
      reducedMotion={reducedMotion}
      onSwitchSoul={onSwitchSoul}
      onOpenGuide={onOpenGuide}
      onOpenPause={onOpenPause}
    />
  );
}

const EMPTY_COMPLETED_LESSONS: number[] = [];

export const CombatViewportHud = React.memo(function CombatViewportHud({
  activeMode,
  activeStoryChapterId,
  arenaTheme,
  equippedWeapon,
  completedLessons = EMPTY_COMPLETED_LESSONS,
  missionsCompleted,
  isPaused,
  showTouchControls,
  isMobile,
  reducedMotion,
  reducedFlashing,
  stuckHintsEnabled = true,
  combatNotices,
  isVillageMapOpen,
  setIsVillageMapOpen,
  activeLessonId,
  setActiveLessonId,
  touchRef,
  actionQueueRef,
  onNavCommand,
  onOpenMissions,
  onOpenGear,
  onOpenDojo,
  onOpenWardens,
  onOpenJournal,
  onOpenArchives,
  onOpenGuide,
  onOpenMap,
  onReturnHq,
  showToast,
  onMarkLessonComplete,
}: {
  activeMode: GameMode;
  activeStoryChapterId: StoryChapterId;
  arenaTheme: ArenaThemeId;
  equippedWeapon: WeaponId;
  completedLessons?: number[];
  missionsCompleted: number;
  isPaused: boolean;
  showTouchControls: boolean;
  isMobile: boolean;
  reducedMotion: boolean;
  reducedFlashing: boolean;
  stuckHintsEnabled?: boolean;
  combatNotices: CombatNoticeItem[];
  isVillageMapOpen: boolean;
  setIsVillageMapOpen: React.Dispatch<React.SetStateAction<boolean>>;
  activeLessonId: number | null;
  setActiveLessonId: React.Dispatch<React.SetStateAction<number | null>>;
  touchRef: React.MutableRefObject<TouchState>;
  actionQueueRef: React.MutableRefObject<GameActionQueue>;
  onNavCommand: (cmd: NavImmediateCommand) => void;
  onOpenMissions: () => void;
  onOpenGear: (tab: WorkshopTabId) => void;
  onOpenDojo: () => void;
  onOpenWardens: () => void;
  onOpenJournal: () => void;
  onOpenArchives: () => void;
  onOpenGuide: () => void;
  onOpenMap: () => void;
  onReturnHq: () => void;
  showToast: (msg: string, dur?: number) => void;
  onMarkLessonComplete: (id: number) => void;
}) {
  const cinematicActive = useHudSelector((h) => h.cinematicActive);
  const bossActive = useHudSelector((h) => h.bossActive);
  const tutorialFlags = useHudSelector((h) => h.tutorialFlags);

  return (
    <>
      <ScopedHudObservers
        activeMode={activeMode}
        activeLessonId={activeLessonId}
        completedLessons={completedLessons}
        showToast={showToast}
        onMarkLessonComplete={onMarkLessonComplete}
      />

      {!isPaused && (
        <>
          {/* Warden Haven Exploration Bar & Optional Compact Village Map */}
          {!cinematicActive && activeMode === 'HQ' && (
            <div
              data-ui-interactive="true"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[94vw]">
              <div
                style={{
                  backgroundColor: 'rgba(17, 24, 39, 0.92)',
                  borderColor: 'rgba(180, 192, 210, 0.24)',
                }}
                className="flex flex-wrap justify-center items-center gap-1.5 rounded-md border px-2.5 py-1.5 shadow-xl">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenMissions}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#F0C574]/70 text-xs font-bold text-[#F0C574] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Warden Hall
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => onOpenGear('WEAPONS')}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#F7F0E4] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Gear
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenDojo}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#62CADF] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Dojo
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenWardens}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#B5A0F0] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Characters
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenJournal}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#F7F0E4] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Journal
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenArchives}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772]/70 text-xs font-bold text-[#B4C0D2] pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574]">
                  Archives
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    gameAudio.playCrispClick();
                    setIsVillageMapOpen((v) => !v);
                  }}
                  className={`aura-btn rounded px-2.5 py-1 border text-xs font-bold pointer-events-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F0C574] ${
                    isVillageMapOpen
                      ? 'bg-[#F0C574] border-[#F7F0E4] text-[#111827]'
                      : 'bg-[#2D473B] border-[#6E9B7D] text-[#F7F0E4]'
                  }`}>
                  Village Map
                </button>
              </div>

              {isVillageMapOpen && (
                <div className="bg-[#1A2435]/96 border border-[#DDBB79] p-3 shadow-2xl w-[280px] sm:w-[320px] pointer-events-auto panel-reveal">
                  <div className="flex items-center justify-between text-xs font-bold text-[#DDBB79] mb-2">
                    <span>WARDEN HAVEN · VILLAGE MAP</span>
                    <button
                      type="button"
                      onClick={() => setIsVillageMapOpen(false)}
                      className="text-[#F4EEE3] hover:text-[#DDBB79]">
                      ✕
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px] font-bold">
                    <div className="col-span-3 flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setIsVillageMapOpen(false);
                          onOpenMissions();
                        }}
                        className="px-2.5 py-1 bg-[#101624] hover:bg-[#273449] border border-[#72C6DE] text-[#F4EEE3] flex items-center gap-1">
                        <ArcadeIcon name="resonance" size={13} />
                        <span>N · Fracture Gate</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVillageMapOpen(false);
                        onOpenGear('WEAPONS');
                      }}
                      className="px-2 py-1.5 bg-[#101624] hover:bg-[#273449] border border-[#45546C] text-[#F4EEE3] flex flex-col items-center gap-0.5">
                      <ArcadeIcon name="weapons" size={14} />
                      <span>W · Forge</span>
                    </button>
                    <div className="px-2 py-1.5 bg-[#2D473B]/80 border border-[#6E9B7D] text-[#F4EEE3] flex flex-col items-center justify-center text-center">
                      <span className="text-[#B8CBA8]">Center</span>
                      <span>Tree Plaza</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVillageMapOpen(false);
                        onOpenMissions();
                      }}
                      className="px-2 py-1.5 bg-[#101624] hover:bg-[#273449] border border-[#DDBB79]/70 text-[#F4EEE3] flex flex-col items-center gap-0.5">
                      <ArcadeIcon name="mission" size={14} />
                      <span>E · Guild</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVillageMapOpen(false);
                        onOpenArchives();
                      }}
                      className="px-2 py-1.5 bg-[#101624] hover:bg-[#273449] border border-[#B69BE8]/70 text-[#F4EEE3] flex flex-col items-center gap-0.5">
                      <ArcadeIcon name="archives" size={14} />
                      <span>SW · Archive</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVillageMapOpen(false);
                        onOpenGear('HAVEN');
                      }}
                      className="px-2 py-1.5 bg-[#101624] hover:bg-[#273449] border border-[#6E9B7D]/70 text-[#F4EEE3] flex flex-col items-center gap-0.5">
                      <ArcadeIcon name="hq" size={14} />
                      <span>S · Garden</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsVillageMapOpen(false);
                        onOpenDojo();
                      }}
                      className="px-2 py-1.5 bg-[#101624] hover:bg-[#273449] border border-[#72C6DE]/70 text-[#72C6DE] flex flex-col items-center gap-0.5">
                      <ArcadeIcon name="attack" size={14} />
                      <span>SE · Dojo</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Training Arena Sandbox Bar */}
          {!cinematicActive && activeMode === 'TRAINING_ARENA' && (
            <div
              data-ui-interactive="true"
              className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 max-w-[94vw]">
              <div className="flex flex-wrap justify-center gap-1.5 bg-[#111827]/94 rounded-md border border-[#4A5772]/60 px-3 py-1.5 shadow-xl">
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    actionQueueRef.current.trainingSpawnWave += 1;
                  }}
                  className="aura-btn rounded px-2.5 py-1 bg-[#C23946] text-xs font-bold text-[#F7F0E4] pointer-events-auto">
                  +Spawn Echoes
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    actionQueueRef.current.trainingResetResonance += 1;
                  }}
                  className="aura-btn rounded px-2.5 py-1 bg-[#F0C574] text-xs font-bold text-[#111827] pointer-events-auto">
                  Max Resonance
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    actionQueueRef.current.trainingToggleWeapon += 1;
                  }}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#62CADF]/75 text-xs font-bold text-[#62CADF] pointer-events-auto">
                  Swap: {WEAPONS[equippedWeapon].name}
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onOpenGuide}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#F0C574]/80 text-xs font-bold text-[#F0C574] pointer-events-auto">
                  Lessons
                </button>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={onReturnHq}
                  className="aura-btn rounded px-2.5 py-1 bg-[#1C2438] border border-[#4A5772] text-xs font-bold text-[#F7F0E4] pointer-events-auto">
                  Return Home
                </button>
              </div>

              {activeLessonId !== null && (() => {
                const lesson = COMBAT_LESSONS.find(
                  (l) => l.id === activeLessonId,
                );
                if (!lesson) return null;
                const done =
                  completedLessons.includes(lesson.id) ||
                  tutorialFlags[lesson.flagKey];
                return (
                  <div
                    style={{
                      backgroundColor: 'rgba(16, 22, 36, 0.96)',
                      borderColor: done ? '#6E9B7D' : lesson.accent,
                    }}
                    className="rpg-stepped px-3 py-2 border-2 flex flex-wrap items-center justify-between gap-2.5 shadow-xl max-w-lg pointer-events-auto">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          style={{color: done ? '#6E9B7D' : lesson.accent}}
                          className="text-xs font-black uppercase">
                          {lesson.title}
                        </span>
                        {done && (
                          <span className="px-1.5 py-0.5 bg-[#2D473B] text-[#F4EEE3] text-[10px] font-black">
                            DONE!
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#F4EEE3] mt-0.5">
                        {showTouchControls || isMobile
                          ? lesson.mobilePrompt
                          : lesson.desktopPrompt}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          gameAudio.playCrispClick();
                          const next = COMBAT_LESSONS.find(
                            (l) => l.id > lesson.id,
                          );
                          setActiveLessonId(next ? next.id : null);
                        }}
                        className="px-2.5 py-1 bg-[#1A2435] hover:bg-[#273449] border border-[#45546C] text-[11px] font-bold text-[#DDBB79]">
                        {lesson.id < COMBAT_LESSONS.length
                          ? done
                            ? 'Next →'
                            : 'Skip →'
                          : 'Done'}
                      </button>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setActiveLessonId(null)}
                        className="px-2 py-1 bg-[#101624] border border-[#45546C] text-[11px] font-bold text-[#A7B2C4]">
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="absolute top-2.5 left-2.5 z-20 flex flex-col items-start gap-1.5 pointer-events-none">
            <ScopedBuffs activeMode={activeMode} reducedMotion={reducedMotion} />
            <ScopedResonanceTrailHud
              activeMode={activeMode}
              stuckHintsEnabled={stuckHintsEnabled}
              onNavCommand={onNavCommand}
              onOpenGuide={onOpenGuide}
            />
          </div>

          {activeMode !== 'HQ' && activeMode !== 'TRAINING_ARENA' && (
            <ScopedTopRightNav
              activeMode={activeMode}
              arenaTheme={arenaTheme}
              onOpenMap={onOpenMap}
            />
          )}

          {!cinematicActive && (
            <CombatNotificationStack
              notices={combatNotices}
              topOffsetClass={
                activeMode === 'TRAINING_ARENA' && activeLessonId !== null
                  ? 'top-32'
                  : bossActive
                    ? 'top-24'
                    : activeMode === 'TRAINING_ARENA' || activeMode === 'HQ'
                      ? 'top-16'
                      : 'top-14'
              }
            />
          )}

          <ScopedBossBanner />

          <ScopedNarrativeAndModals
            activeMode={activeMode}
            activeStoryChapterId={activeStoryChapterId}
            missionsCompleted={missionsCompleted}
            showTouchControls={showTouchControls}
            isMobile={isMobile}
            reducedMotion={reducedMotion}
            reducedFlashing={reducedFlashing}
            combatNotices={combatNotices}
            actionQueueRef={actionQueueRef}
          />

          <ScopedAbilityDockAndTouch
            activeMode={activeMode}
            showTouchControls={showTouchControls}
            reducedMotion={reducedMotion}
            touchRef={touchRef}
            actionQueueRef={actionQueueRef}
          />
        </>
      )}
    </>
  );
});

export function readLatestHud(): HudSnapshot {
  return hudStore.getSnapshot();
}
