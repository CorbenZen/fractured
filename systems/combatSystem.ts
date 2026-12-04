import type {
  EliteModifier,
  EnemyKind,
  MemoryFragmentId,
  Personality,
  WeaponId,
} from '../types';

export type CreatureRole =
  | 'ROAMING'
  | 'OBJECTIVE'
  | 'RARE'
  | 'ELITE'
  | 'GUARDIAN'
  | 'SUMMONED';

export type CreatureAiState =
  | 'RESTING'
  | 'ROAMING'
  | 'OBSERVING'
  | 'ALERT'
  | 'ENGAGING'
  | 'RECOVERING'
  | 'RETURNING';

export interface AttackSourceContext {
  personality: Personality;
  weapon: WeaponId;
  attackExecId: number;
  isCounter?: boolean;
  fromEcho?: boolean;
  isFinisher?: boolean;
  isDashStrike?: boolean;
  isHeavy?: boolean;
}

export interface EnemyLogic {
  id: string;
  kind: EnemyKind;
  role: CreatureRole;
  encounterId?: string;
  habitatId?: string;
  aiState: CreatureAiState;
  stateTimer: number;
  eliteModifier: EliteModifier;
  isRare?: boolean;
  isTraining?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  speed: number;
  radius: number;
  damage: number;
  xp: number;
  score: number;
  alive: boolean;
  defeatTimer: number;
  hitFlash: number;
  hitDirX?: number;
  hitDirZ?: number;
  armorBreakAnim?: number;
  stunTimer: number;
  recoveryTimer: number; // Post-attack open vulnerability window!
  retreatTimer: number;
  disguised: boolean; // Mimic starts disguised as environment crystal/crate
  supportBuffLeft: number; // Strengthened by nearby Lament support Echo
  marked: boolean;
  attackCd: number;
  telegraphType: 'none' | 'ring' | 'charge' | 'summon' | 'buff' | 'cross';
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphRadius: number;
  chargeDirX: number;
  chargeDirZ: number;
  chargeLeft: number;
  moving: boolean;
  attackAnim: number;
  targetShelter: boolean;
  bossPhase: number;
  bossPatternIdx: number;
  flankSign: number;
  spawnTimer: number;
  homeX?: number;
  homeZ?: number;
  roamRadius?: number;
  roamTargetX?: number;
  roamTargetZ?: number;
  roamWaitTimer?: number;
  roaming?: boolean;
  alerted?: boolean;
}

export interface DamageCalculationInput {
  rawDamage: number;
  armorMult: number;
  fromBack: boolean;
  isCounter: boolean;
  comboCount: number;
  enemy: EnemyLogic;
  equippedFragments: [MemoryFragmentId | null, MemoryFragmentId | null];
  personality: Personality;
  resonanceBoost: number;
  emotionalBalance?: number; // -100..+100
  mourningFlameActive?: boolean;
  sameExecFollowup?: boolean; // Diminishes repeated hits from the exact same attack execution (e.g. 5-arrow fan or dual Convergence wave)
}

export interface DamageCalculationResult {
  hpDamage: number;
  armorBrokenNow: boolean;
  weakPointHit: boolean;
  airJuggleHit: boolean;
  shieldBlocked: boolean;
  exposedBonusHit: boolean;
  comboMult: number;
  resonanceGain: number;
}

export function getComboMultiplier(comboCount: number): number {
  return Math.min(1.25, 1 + Math.floor(comboCount / 4) * 0.05);
}

export function hasFragment(
  fragments: [MemoryFragmentId | null, MemoryFragmentId | null],
  id: MemoryFragmentId,
): boolean {
  return fragments[0] === id || fragments[1] === id;
}

export function computeDamageOutcome({
  rawDamage,
  armorMult,
  fromBack,
  isCounter,
  comboCount,
  enemy,
  equippedFragments,
  personality,
  resonanceBoost,
  emotionalBalance = 0,
  mourningFlameActive = false,
  sameExecFollowup = false,
}: DamageCalculationInput): DamageCalculationResult {
  const comboMult = getComboMultiplier(comboCount);
  const execScale = sameExecFollowup ? 0.35 : 1.0;
  let dmg = rawDamage * comboMult * execScale;
  let mult = armorMult;

  const equilibriumBonus = Math.abs(emotionalBalance) <= 30 ? 1.25 : 1.0;
  if (hasFragment(equippedFragments, 'UNBROKEN_WILL')) mult *= 1.22;

  // Tactical bonus pool uses additive stacking capped at 1.85x (prevents exponential 10x+ one-shots!)
  let tacticalBonus = 1.0;
  if (emotionalBalance <= -55 && personality === 'RAGE') {
    tacticalBonus += 0.1;
  }
  if (enemy.marked && !sameExecFollowup) {
    tacticalBonus += 0.14;
    if (
      mourningFlameActive &&
      (personality === 'SORROW' || personality === 'CONVERGENCE')
    ) {
      enemy.marked = false;
      dmg += 24;
    }
  }
  if (isCounter) {
    tacticalBonus += 0.32;
    mult *= 1.45;
  }

  // Staggered or post-attack recovery vulnerability bonus
  const exposedBonusHit =
    enemy.stunTimer > 0 ||
    (enemy.kind === 'MOURNING_KING' && enemy.recoveryTimer > 0);
  if (exposedBonusHit) {
    tacticalBonus += 0.2;
  }

  // Sentinel front Aegis Shield & Crystal Scarab armored carapace resist light frontal strikes unless heavy/armor-breaking
  const shieldBlocked =
    (enemy.kind === 'SENTINEL' || enemy.kind === 'CRYSTAL_SCARAB') &&
    !fromBack &&
    enemy.armor > 0 &&
    enemy.stunTimer <= 0 &&
    mult < 1.8;

  // Earned Weak-Point strikes:
  // 1. Flanking behind Sentinel / Crystal Scarab
  // 2. Sorrow / Convergence striking DURING an enemy windup or post-attack opening
  // 3. Striking the Guardian's exposed core while unarmored & recovering
  const memoryOpeningHit =
    (personality === 'SORROW' || personality === 'CONVERGENCE') &&
    (enemy.telegraphTimer > 0 || enemy.recoveryTimer > 0) &&
    (enemy.kind === 'SENTINEL' ||
      enemy.kind === 'RAVAGER' ||
      enemy.kind === 'THORN_GUARDIAN' ||
      enemy.kind === 'ASTRAL_SERPENT' ||
      (enemy.kind === 'MOURNING_KING' && enemy.bossPhase >= 2));
  const weakPointHit =
    ((enemy.kind === 'SENTINEL' || enemy.kind === 'CRYSTAL_SCARAB') &&
      fromBack) ||
    memoryOpeningHit ||
    (enemy.kind === 'MOURNING_KING' &&
      enemy.recoveryTimer > 0 &&
      enemy.armor <= 0);
  if (weakPointHit) {
    tacticalBonus += enemy.kind === 'SENTINEL' && fromBack ? 0.35 : 0.22;
    mult *= 1.35;
  }

  // Airborne juggle bonus for Sorrow / Convergence precision strikes
  const airJuggleHit =
    !sameExecFollowup &&
    enemy.y > 0.35 &&
    (personality === 'SORROW' || personality === 'CONVERGENCE');
  if (airJuggleHit) {
    tacticalBonus += 0.15;
  }

  dmg *= Math.min(1.85, tacticalBonus);

  if (shieldBlocked) {
    dmg *= 0.42;
  }

  let armorBrokenNow = false;
  let resonanceGain =
    (sameExecFollowup ? 1.2 : personality === 'RAGE' ? 4.2 : 4.0) *
    resonanceBoost *
    equilibriumBonus *
    (airJuggleHit ? 1.5 : 1.0) *
    (isCounter ? 1.75 : 1.0);

  if (enemy.armor > 0) {
    const rageBonus = personality === 'RAGE' ? 1.28 : 1.0;
    const armorDmg = dmg * mult * rageBonus;
    enemy.armor = Math.max(0, enemy.armor - armorDmg);
    dmg = dmg * 0.42;
    if (enemy.armor === 0) {
      armorBrokenNow = true;
      resonanceGain += enemy.marked ? 22 : 14;
    }
  }

  // Boss single-hit safety cap prevents any unintended spike from skipping phases in 1 hit
  let finalHpDamage = Math.max(1, Math.round(dmg));
  if (enemy.kind === 'MOURNING_KING' && enemy.maxHp > 0) {
    const maxSingleBossHit = Math.max(45, Math.round(enemy.maxHp * 0.09));
    if (finalHpDamage > maxSingleBossHit) {
      finalHpDamage = maxSingleBossHit;
    }
  }

  return {
    hpDamage: finalHpDamage,
    armorBrokenNow,
    weakPointHit,
    airJuggleHit,
    shieldBlocked,
    exposedBonusHit,
    comboMult,
    resonanceGain,
  };
}

export function computeIncomingPlayerDamage(
  rawDmg: number,
  personality: Personality,
  sanctuaryLeft: number,
  equippedFragments: [MemoryFragmentId | null, MemoryFragmentId | null],
  emotionalBalance = 0,
  soulEchoWardActive = false,
): number {
  const fragDef = hasFragment(equippedFragments, 'SILENT_RESOLVE') ? 0.82 : 1.0;
  const soulDef = personality === 'RAGE' ? 1.15 : 0.82;
  const shieldDef = sanctuaryLeft > 0 ? 0.38 : 1.0;
  const balanceDef =
    emotionalBalance <= -55 ? 1.1 : emotionalBalance >= 55 ? 0.86 : 1.0;
  const echoDef = soulEchoWardActive ? 0.78 : 1.0;
  return Math.max(
    1,
    Math.round(rawDmg * soulDef * shieldDef * fragDef * balanceDef * echoDef),
  );
}
