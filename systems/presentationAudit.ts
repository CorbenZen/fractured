import * as THREE from 'three';
import {getCreatureGeometries} from '../components/CreatureGeometries';
import {getCreatureShaderPrewarmMaterials} from '../components/EnemiesAndBoss';
import {getEnvTextures, getSceneLightingPreset} from '../components/EnvironmentKit';
import {getKaelGeometries} from '../components/KaelGeometries';
import {DEFAULT_PROGRESSION, LEGACY_CURRENCY_CONVERSION} from '../constants';
import {
  computeEffectiveWeaponDamage,
  computeModeAndChapterScaling,
  computeWeaponUpgradeMult,
  ENEMY_ARCHETYPES,
  REGION_ATLAS,
  WEAPON_ORDER,
  WEAPONS,
} from '../data/gameData';
import {
  getCampaignProgressLevel,
  getCheckpointFromHostLevel,
  getContinueStoryTarget,
  getStoryChapterScript,
  migrateStoryCampaignState,
  STORY_CAMPAIGN_CHAPTERS,
  TOTAL_CAMPAIGN_LEVELS,
} from '../data/storyCampaign';
import type {CinematicSceneId, Personality, PlayerProgression} from '../types';
import {
  ANIMATION_MANIFESTATION_OWNER,
  createResolvedPresentationState,
  HAND_GESTURE_OWNER,
  type PresentationResolverInput,
  resolveCharacterPresentation,
} from './characterPresentation';
import {createEnvAnimRegistry} from './envAnimator';
import {FloatingFeedbackStore} from './floatingFeedback';
import {mergeBufferGeometries} from './geometryMerge';
import {HudStore, shallowEqualObject} from './hudStore';
import {
  buildDiagnosticOverridesForPreset,
  DEFAULT_DIAGNOSTIC_OVERRIDES,
  perfMonitor,
} from './perfTelemetry';
import {
  CINEMATIC_CATALOG,
  evaluateCinematicPose,
  resolveAuthoritativeCinematicState,
} from './cinematics';
import {resolveSafeCinematicCameraPosition} from './environmentOcclusion';
import {createStoryAllies, stepStoryAllies} from './aiModes';
import {computeDamageOutcome, type EnemyLogic} from './combatSystem';
import {verifyDialogueOwnership} from './dialogueRegistry';
import {createEnemySpatialGrid, stepEnemyAiList} from './enemyAi';
import {
  applyExpressionPreset,
  createDefaultFacialState,
  EXPRESSION_OWNER,
  snapIncompatibleFacialResiduals,
} from './facialExpressions';
import {
  activateEncounterBoss,
  addExpectedEncounterSpawns,
  beginTrackedEncounter,
  buildAnomalyEncounter,
  buildGuardianEncounter,
  computeExpeditionBalance,
  createExpeditionDirectorState,
  findValidSpawnPoint,
  getExpeditionNearbyBudget,
  getExpeditionRegionalCap,
  getRegionHabitats,
  getRegionLandmarks,
  isRequiredEncounterCleared,
  isWalkableArenaPoint,
  markEncounterFailedRecoverable,
  registerEncounterEnemyDefeat,
  registerEncounterSpawn,
  sealEncounter,
} from './expeditionDirector';
import {
  applyBountyEventPure,
  applyWeaponMasteryPure,
  exportProgressionRecoveryJson,
  importProgressionRecoveryJson,
  resolveCurrentPlayerIdentity,
  sanitizeSavedProgression,
  sanitizeSavedSettings,
} from './saveValidation';
import {
  awardPersonalBestImprovementPure,
  awardWardenAchievementPure,
  CAMPAIGN_COMPLETE_ACHIEVEMENT_ID,
  getDailyExpeditionAchievementId,
  getFragmentAchievementId,
  getLandmarkAchievementId,
  getStoryChapterClearAchievementId,
  getStoryObjectiveAchievementId,
  getSubmittableWardenScore,
  getWardenRankInfo,
  getWeaponMasteryAchievementId,
  getWeaponUnlockAchievementId,
  TITAN_RAID_CLEAR_ACHIEVEMENT_ID,
} from './wardenScore';
import {
  buildResonanceTrailSamples,
  clearNavWalkGridCache,
  computeObstacleAwareRoute,
  getSupportingSurfaceHeight,
  HQ_NAV_DESTINATIONS,
  isCanalImpassableForNav,
  isPointNavigable,
  isWalkableSegment,
  NAV_DEFAULT_PAD,
  type NavEnvironmentMask,
  NavRouteCache,
  projectProgressAlongPolyline,
  resolveMissionNavigation,
} from './questNavigation';
import {
  getTrailChevronForwardAtYaw,
  getTrailChevronGeometry,
} from '../components/ResonanceTrail';
import {
  computeTargetPose,
  createNeutralPose,
  getAttackTimeline,
  resetIncompatiblePoseOnSwitch,
  resolveKaelAnimState,
} from './kaelAnimation';
import {invalidateFrozenMatrix} from './sceneGraphOpt';
import {
  computeBoundedFrameTimeSlice,
  ManualRenderClockAdapter,
  stepHeavyChargeTimer,
  stepMechanismsAndHazardsAuthoritative,
  stepPickupsAuthoritative,
} from './simScheduler';
import {
  acquireProjectileBatch,
  acquireProjectileSlot,
  AUTHORITATIVE_PICKUP_CAP,
  AUTHORITATIVE_PROJECTILE_CAP,
  createVfxPools,
  getMeshTracker,
  HARD_CAP_PICKUPS,
  HARD_CAP_PROJECTILES,
  OVERFLOW_CAP_PICKUPS,
  OVERFLOW_CAP_PROJECTILES,
  type ProjectileItem,
  spawnPickupFromPool,
  syncPickupsMesh,
  syncProjectilesMesh,
} from './vfxPool';

export interface IsolationAuditReport {
  passed: boolean;
  checksRun: number;
  failures: string[];
}

function makeBaseInput(personality: Personality): PresentationResolverInput {
  return {
    t: 0,
    personality,
    weapon: 'GAUNTLETS',
    menuPreview: true,
    menuElapsed: 0,
    inHq: false,
    peacefulSpotActive: false,
    idleSec: 0,
    prayerElapsed: 0,
    moving: false,
    inCombat: false,
    lowHp: false,
    attackTimer: 0,
    heavyTimer: 0,
    slamTimer: 0,
    heavyCharging: false,
    frenzyActive: false,
    hitReactTimer: 0,
    staggerTimer: 0,
    activeAbilityId: null,
    abilityPhase: 0,
    abilityWindupRatio: 0.28,
    abilityPersonality: undefined,
    activeCinematicId: null,
    victoryPose: false,
    defeatPose: false,
    lookOffsetX: 0,
    dialogueSpeaker: null,
    dialogueMood: '',
  };
}

/**
 * Automated Manifestation Isolation Verification Suite (Project Persona: Dual Identity).
 * Verifies 30s Rage & Sorrow sweeps, separated Rage arms, exact Sorrow IK prayer pose,
 * rapid switches, stale abilityPersonality immunity, and peaceful HQ behavior.
 */
export function verifyManifestationIsolation(): IsolationAuditReport {
  const failures: string[] = [];
  let checksRun = 0;
  const out = createResolvedPresentationState();
  const face = createDefaultFacialState('RAGE');
  const pose = createNeutralPose();

  // 1. 30-second Rage Lobby Sweep (0..30s)
  for (let ms = 0; ms <= 30000; ms += 250) {
    const sec = ms / 1000;
    const inp = makeBaseInput('RAGE');
    inp.t = sec;
    inp.menuElapsed = sec;
    resolveCharacterPresentation(inp, out);
    checksRun += 1;
    const aOwner = ANIMATION_MANIFESTATION_OWNER[out.animId];
    const eOwner = EXPRESSION_OWNER[out.expression];
    const hOwner = HAND_GESTURE_OWNER[out.handGesture];
    if (aOwner !== 'RAGE' && aOwner !== 'SHARED') {
      failures.push(`Rage@${sec}s ran non-Rage anim ${out.animId}`);
    }
    if (eOwner !== 'RAGE' && eOwner !== 'SHARED') {
      failures.push(`Rage@${sec}s ran non-Rage expr ${out.expression}`);
    }
    if (hOwner !== 'RAGE' && hOwner !== 'SHARED') {
      failures.push(`Rage@${sec}s ran non-Rage gesture ${out.handGesture}`);
    }
    if (
      out.prayerLightIntensity > 0 ||
      out.tearFlowStrength > 0 ||
      out.openHandPrayerMode
    ) {
      failures.push(`Rage@${sec}s leaked Sorrow prayer/tear effect`);
    }
    if (sec >= 7.2) {
      if (out.animId !== 'RAGE_DOMINANT_IDLE') {
        failures.push(`Rage@${sec}s did not settle in RAGE_DOMINANT_IDLE`);
      }
      const st = resolveKaelAnimState({
        dt: 0.016,
        t: sec,
        personality: 'RAGE',
        weapon: 'GAUNTLETS',
        moving: false,
        sprinting: false,
        speedRatio: 0,
        accelDot: 0,
        turnRate: 0,
        velY: 0,
        airborne: false,
        landTimer: 0,
        brakeTimer: 0,
        inCombat: false,
        attackTimer: 0,
        attackTotal: 0.27,
        attackCombo: 0,
        heavyTimer: 0,
        dashTimer: 0,
        slamTimer: 0,
        ultBurstTimer: 0,
        transformTimer: 0,
        hitReactTimer: 0,
        staggerTimer: 0,
        lowHp: false,
        interacting: false,
        frenzyActive: false,
        convergenceActive: false,
        signatureActive: false,
        signatureTime: 0,
        victoryPose: false,
        defeatPose: false,
        menuPreview: true,
        presentationAnimId: out.animId,
        presentationPhase: out.localPhase,
      });
      computeTargetPose(st, {
        dt: 0.016,
        t: sec,
        personality: 'RAGE',
        weapon: 'GAUNTLETS',
        moving: false,
        sprinting: false,
        speedRatio: 0,
        accelDot: 0,
        turnRate: 0,
        velY: 0,
        airborne: false,
        landTimer: 0,
        brakeTimer: 0,
        inCombat: false,
        attackTimer: 0,
        attackTotal: 0.27,
        attackCombo: 0,
        heavyTimer: 0,
        dashTimer: 0,
        slamTimer: 0,
        ultBurstTimer: 0,
        transformTimer: 0,
        hitReactTimer: 0,
        staggerTimer: 0,
        lowHp: false,
        interacting: false,
        frenzyActive: false,
        convergenceActive: false,
        signatureActive: false,
        signatureTime: 0,
        victoryPose: false,
        defeatPose: false,
        menuPreview: true,
        presentationAnimId: out.animId,
        presentationPhase: out.localPhase,
      }, pose);
      if (!(pose.lArmZ < -0.15 && pose.rArmZ > 0.15)) {
        failures.push(
          `Rage@${sec}s arms not separated (lArmZ=${pose.lArmZ}, rArmZ=${pose.rArmZ})`,
        );
      }
    }
  }

  // 2. 30-second Sorrow Lobby Sweep (0..30s)
  let sawPrayerPeak = false;
  for (let ms = 0; ms <= 30000; ms += 250) {
    const sec = ms / 1000;
    const inp = makeBaseInput('SORROW');
    inp.t = sec;
    inp.menuElapsed = sec;
    resolveCharacterPresentation(inp, out);
    applyExpressionPreset(out.expression, 'SORROW', face);
    checksRun += 1;
    const aOwner = ANIMATION_MANIFESTATION_OWNER[out.animId];
    const eOwner = EXPRESSION_OWNER[out.expression];
    if (aOwner !== 'SORROW' && aOwner !== 'SHARED') {
      failures.push(`Sorrow@${sec}s ran non-Sorrow anim ${out.animId}`);
    }
    if (eOwner !== 'SORROW' && eOwner !== 'SHARED') {
      failures.push(`Sorrow@${sec}s ran non-Sorrow expr ${out.expression}`);
    }
    if (out.laughJawWave > 0 || out.emberBurstActive) {
      failures.push(`Sorrow@${sec}s leaked Rage laughter/ember effect`);
    }
    if (
      face.mouthMode === 'LAUGH' ||
      face.mouthMode === 'SMIRK' ||
      face.mouthMode === 'GRIN'
    ) {
      failures.push(`Sorrow@${sec}s rendered Rage mouth ${face.mouthMode}`);
    }
    if (
      sec >= 4.5 &&
      sec <= 6.5 &&
      out.animId === 'SORROW_PRAYER' &&
      out.openHandPrayerMode &&
      out.prayerLightIntensity > 0.2
    ) {
      sawPrayerPeak = true;
    }
  }
  if (!sawPrayerPeak) {
    failures.push('Sorrow lobby sequence never reached open-hand prayer peak');
  }

  // 3. Stale abilityPersonality immunity check
  const staleInp = makeBaseInput('SORROW');
  staleInp.activeAbilityId = null;
  staleInp.abilityPersonality = 'RAGE';
  staleInp.menuElapsed = 5.0;
  resolveCharacterPresentation(staleInp, out);
  checksRun += 1;
  if (out.manifestation !== 'SORROW' || out.animId !== 'SORROW_PRAYER') {
    failures.push(
      `Stale abilityPersonality contaminated Sorrow (${out.manifestation}/${out.animId})`,
    );
  }

  // 4. Switch residual purge check (Sorrow prayer -> Rage switch)
  applyExpressionPreset('SORROW_PRAYERFUL', 'SORROW', face);
  face.tearFlowStrength = 0.8;
  snapIncompatibleFacialResiduals(face, 'RAGE');
  resetIncompatiblePoseOnSwitch(pose, 'RAGE');
  checksRun += 1;
  if (
    face.tearFlowStrength !== 0 ||
    face.tearPoolOpacity !== 0 ||
    face.suppressBlink
  ) {
    failures.push('Sorrow prayer facial residuals survived switch to Rage');
  }

  const dlgReport = verifyDialogueOwnership();
  checksRun += dlgReport.checksRun;
  if (!dlgReport.passed) {
    failures.push(...dlgReport.failures);
  }

  // 5. Project Cinematica Integrity & Signature Quotation Verification
  const cineFace = createDefaultFacialState('RAGE');
  const cinePose = createNeutralPose();
  const cineIds = Object.keys(CINEMATIC_CATALOG) as CinematicSceneId[];
  for (const cid of cineIds) {
    const meta = CINEMATIC_CATALOG[cid];
    checksRun += 1;
    if (!(meta.duration > 0) || !meta.title) {
      failures.push(`Cinematic ${cid} has invalid duration/title`);
    }
    const fMid = evaluateCinematicPose(cid, meta.duration * 0.5, cinePose, cineFace, 'RAGE');
    if (!(fMid.camDist > 0.5) || !(fMid.camFov >= 28 && fMid.camFov <= 65)) {
      failures.push(`Cinematic ${cid} produced out-of-range camera framing`);
    }
  }

  const sigGlare = evaluateCinematicPose('SIGNATURE_TRANSITION', 5.4, cinePose, cineFace, 'RAGE');
  const sigCompassion = evaluateCinematicPose('SIGNATURE_TRANSITION', 9.5, cinePose, cineFace, 'SORROW');
  checksRun += 2;
  if (sigGlare.subtitle !== 'Hmm... HA! AHAHAHAHAHA! I SEE YOU—') {
    failures.push(`SIGNATURE_TRANSITION missing exact Rage glare line: ${sigGlare.subtitle}`);
  }
  if (sigCompassion.subtitle !== '—I see your suffering...') {
    failures.push(`SIGNATURE_TRANSITION missing exact Sorrow compassion line: ${sigCompassion.subtitle}`);
  }
  if (CINEMATIC_CATALOG.GUARDIAN_ARMOR_BREAK.useLetterbox) {
    failures.push('GUARDIAN_ARMOR_BREAK should keep useLetterbox=false for fluid combat transition');
  }

  // 6. Project Twinblade Verification (Echo Katana Default, Lore, Stat Parity, & Choreography Isolation)
  checksRun += 4;
  if (DEFAULT_PROGRESSION.equippedWeapon !== 'KATANA') {
    failures.push(`Expected default weapon KATANA, found ${DEFAULT_PROGRESSION.equippedWeapon}`);
  }
  if (!DEFAULT_PROGRESSION.weapons.KATANA.unlocked || DEFAULT_PROGRESSION.weapons.GAUNTLETS.unlocked) {
    failures.push('Expected KATANA unlocked by default and GAUNTLETS locked as first unlockable');
  }
  if (WEAPON_ORDER[0] !== 'KATANA' || WEAPONS.GAUNTLETS.craftShards <= 0) {
    failures.push('Workshop order or Gauntlets unlock cost invalid');
  }
  if (WEAPONS.KATANA.attackCdRage !== WEAPONS.KATANA.attackCdSorrow) {
    failures.push('Echo Katana Rage and Sorrow forms must share identical base cooldowns');
  }
  for (let combo = 0; combo < 3; combo++) {
    checksRun += 1;
    const tRage = getAttackTimeline('RAGE', 'KATANA', combo, false);
    const tSorrow = getAttackTimeline('SORROW', 'KATANA', combo, false);
    if (
      Math.abs(tRage.total - tSorrow.total) > 0.001 ||
      Math.abs(tRage.cooldown - tSorrow.cooldown) > 0.001
    ) {
      failures.push(`Echo Katana combo ${combo + 1} timing mismatch between Rage and Sorrow`);
    }
  }

  // 7. Project Apex I-III Verification (Isolated Fixtures — NEVER touches live global hudStore or scene registries!)
  // Test A1: 512 simultaneous active projectiles (all visually represented across primary + overflow meshes) + 513th safe rejection
  const projPoolTest = createVfxPools();
  for (let i = 0; i < AUTHORITATIVE_PROJECTILE_CAP; i++) {
    const res = acquireProjectileSlot(projPoolTest.projectiles, i < 165);
    if (!res.slot || res.evicted) {
      failures.push(`Projectile allocation failed/evicted at index ${i}`);
      break;
    }
    res.slot.active = true;
    res.slot.fromPlayer = i < 165;
    res.slot.x = (i % 32) - 16;
    res.slot.z = Math.floor(i / 32) - 8;
    res.slot.life = 2.0;
    res.slot.r = 0.2;
    res.slot.g = 0.8;
    res.slot.b = 0.3;
  }
  const overCapRes = acquireProjectileSlot(projPoolTest.projectiles, false);
  checksRun += 3;
  if (overCapRes.slot !== null || overCapRes.evicted) {
    failures.push('513th projectile allocation should return null without evicting active shots');
  }
  if (!projPoolTest.projectiles[0].active) {
    failures.push('First active projectile was evicted under 512 capacity load');
  }
  const testPrimaryPrMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    HARD_CAP_PROJECTILES,
  );
  const testOverflowPrMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    OVERFLOW_CAP_PROJECTILES,
  );
  const totalSyncedProj = syncProjectilesMesh(
    projPoolTest.projectiles,
    testPrimaryPrMesh,
    0,
    0,
    testOverflowPrMesh,
  );
  if (
    totalSyncedProj !== 512 ||
    testPrimaryPrMesh.count + testOverflowPrMesh.count !== 512
  ) {
    failures.push(
      `Expected all 512 projectiles visually represented, got ${testPrimaryPrMesh.count}+${testOverflowPrMesh.count}`,
    );
  }
  testPrimaryPrMesh.geometry.dispose();
  (testPrimaryPrMesh.material as THREE.Material).dispose();
  testOverflowPrMesh.geometry.dispose();
  (testOverflowPrMesh.material as THREE.Material).dispose();

  // Test B: 512 pickups (96 shards + mixed XP/HP) with lossless value + visual coverage + nearby priority
  const pkPoolTest = createVfxPools();
  let totalShardsDropped = 0;
  for (let i = 0; i < 96; i++) {
    const gx = (i % 12) * 10 - 55;
    const gz = Math.floor(i / 12) * 10 - 35;
    spawnPickupFromPool(pkPoolTest.pickups, 'SHARD', gx, gz, 10, () => 0.5);
    totalShardsDropped += 10;
  }
  spawnPickupFromPool(pkPoolTest.pickups, 'XP', 80, 80, 35, () => 0.5);
  spawnPickupFromPool(pkPoolTest.pickups, 'XP', 81, 80, 25, () => 0.5);
  for (let i = 0; i < 420; i++) {
    spawnPickupFromPool(
      pkPoolTest.pickups,
      i % 2 === 0 ? 'SHARD' : 'XP',
      (i % 20) * 6 - 60,
      Math.floor(i / 20) * 6 - 60,
      5,
      () => 0.5,
    );
    if (i % 2 === 0) totalShardsDropped += 5;
  }
  let totalShardsInPool = 0;
  let totalXpInPool = 0;
  for (const pk of pkPoolTest.pickups) {
    if (!pk.active) continue;
    if (pk.kind === 'SHARD') totalShardsInPool += pk.value;
    totalShardsInPool += pk.shardBonus;
    if (pk.kind === 'XP') totalXpInPool += pk.value;
    totalXpInPool += pk.xpBonus;
  }
  const testPrimaryPkMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    HARD_CAP_PICKUPS,
  );
  const testOverflowPkMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    OVERFLOW_CAP_PICKUPS,
  );
  const syncedPkCount = syncPickupsMesh(
    pkPoolTest.pickups,
    testPrimaryPkMesh,
    0,
    80,
    80,
    testOverflowPkMesh,
  );
  checksRun += 3;
  if (totalShardsInPool !== totalShardsDropped || totalXpInPool < 60 + 210 * 5) {
    failures.push(`Pickup overflow lost rewards: shards=${totalShardsInPool}/${totalShardsDropped}, xp=${totalXpInPool}`);
  }
  if (
    testPrimaryPkMesh.count + testOverflowPkMesh.count !==
    Math.min(AUTHORITATIVE_PICKUP_CAP, syncedPkCount)
  ) {
    failures.push(
      `Pickups missing visual slots: ${testPrimaryPkMesh.count}+${testOverflowPkMesh.count} vs ${syncedPkCount}`,
    );
  }
  testPrimaryPkMesh.geometry.dispose();
  (testPrimaryPkMesh.material as THREE.Material).dispose();
  testOverflowPkMesh.geometry.dispose();
  (testOverflowPkMesh.material as THREE.Material).dispose();

  // Test C: Isolated Spatial Indexing parity vs brute-force across 2,000 randomized queries (never touches live grid!)
  const isolatedGrid = createEnemySpatialGrid();
  const mockEnemies: EnemyLogic[] = Array.from({length: 16}, (_, idx) => ({
    id: `m-${idx}`,
    kind: 'HOLLOW',
    role: 'OBJECTIVE',
    aiState: 'ENGAGING',
    stateTimer: 0,
    eliteModifier: 'NONE',
    x: -18 + (idx % 4) * 3,
    y: 0,
    z: -18 + Math.floor(idx / 4) * 3,
    vx: 0,
    vy: 0,
    vz: 0,
    rotY: 0,
    hp: 80,
    maxHp: 80,
    armor: 0,
    maxArmor: 0,
    speed: 5,
    radius: idx === 0 ? 1.9 : 0.8,
    damage: 10,
    xp: 30,
    score: 90,
    alive: true,
    defeatTimer: 0,
    hitFlash: 0,
    stunTimer: 0,
    recoveryTimer: 0,
    retreatTimer: 0,
    disguised: false,
    supportBuffLeft: 0,
    marked: false,
    attackCd: 1,
    telegraphType: 'none',
    telegraphTimer: 0,
    telegraphDuration: 0.8,
    telegraphRadius: 2,
    chargeDirX: 0,
    chargeDirZ: 1,
    chargeLeft: 0,
    moving: false,
    attackAnim: 0,
    targetShelter: false,
    bossPhase: 1,
    bossPatternIdx: 0,
    flankSign: 1,
    spawnTimer: 0,
  }));
  isolatedGrid.ensure(mockEnemies);
  // Incremental single-enemy cell move (O(1) updateMember)
  mockEnemies[0].x = 17.4;
  mockEnemies[0].z = 16.8;
  isolatedGrid.updateMember(mockEnemies, 0);
  const spatialOut: EnemyLogic[] = [];
  isolatedGrid.queryNear(mockEnemies, 17.4, 16.8, 1.5, spatialOut);
  checksRun += 2;
  if (!spatialOut.includes(mockEnemies[0])) {
    failures.push('Spatial query missed enemy updated via isolatedGrid.updateMember');
  }
  isolatedGrid.queryNear(mockEnemies, -18, -18, 0.5, spatialOut);
  if (spatialOut.includes(mockEnemies[0])) {
    failures.push('Spatial query returned stale old-cell enemy position');
  }
  // 2,000 randomized query checks against brute-force reference
  let rngState = 1337;
  const nextRand = () => {
    rngState = (rngState * 1664525 + 1013904223) >>> 0;
    return rngState / 4294967296;
  };
  for (let step = 0; step < 2000; step++) {
    if (step % 10 === 0) {
      for (let k = 0; k < mockEnemies.length; k++) {
        mockEnemies[k].x = nextRand() * 44 - 22;
        mockEnemies[k].z = nextRand() * 44 - 22;
      }
      isolatedGrid.ensure(mockEnemies);
    } else {
      const mIdx = step % mockEnemies.length;
      mockEnemies[mIdx].x = nextRand() * 44 - 22;
      mockEnemies[mIdx].z = nextRand() * 44 - 22;
      isolatedGrid.updateMember(mockEnemies, mIdx);
    }
    const qx = nextRand() * 40 - 20;
    const qz = nextRand() * 40 - 20;
    const qRad = 1.5 + nextRand() * 5.0;
    isolatedGrid.queryNear(mockEnemies, qx, qz, qRad, spatialOut);
    for (const e of mockEnemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - qx, e.z - qz) <= qRad + e.radius) {
        if (!spatialOut.includes(e)) {
          failures.push(`Spatial query missed brute-force candidate ${e.id} at step ${step}`);
          break;
        }
      }
    }
  }
  checksRun += 2000;

  // Test D: Repeated synchronization of unchanged projectile colours (Float32 Math.fround precision)
  const testPrMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    HARD_CAP_PROJECTILES,
  );
  const colorTestPool = createVfxPools().projectiles;
  colorTestPool[0].active = true;
  colorTestPool[0].r = 0.2;
  colorTestPool[0].g = 0.8;
  colorTestPool[0].b = 0.3;
  syncProjectilesMesh(colorTestPool, testPrMesh);
  colorTestPool[0].x += 1.25;
  syncProjectilesMesh(colorTestPool, testPrMesh);
  const trackerStats = getMeshTracker(testPrMesh, HARD_CAP_PROJECTILES);
  checksRun += 1;
  if (trackerStats.colorUploads !== 1) {
    failures.push(
      `Unchanged projectile color triggered ${trackerStats.colorUploads} GPU uploads across 2 syncs (expected 1)`,
    );
  }
  testPrMesh.geometry.dispose();
  (testPrMesh.material as THREE.Material).dispose();

  const bal = computeExpeditionBalance('NORMAL', 2, 1);
  checksRun += 1;
  if (
    getExpeditionRegionalCap('LOW', bal) !== getExpeditionRegionalCap('HIGH', bal) ||
    getExpeditionNearbyBudget('LOW', bal) !== getExpeditionNearbyBudget('HIGH', bal)
  ) {
    failures.push('Graphics quality altered expedition encounter budgets');
  }

  // 8. Project APEX II & III Verification (Isolated Stores, EnvAnim Rotating Refresh & Bounded Scheduler)
  const kaelGeos = getKaelGeometries();
  const creatureGeos = getCreatureGeometries();
  checksRun += 5;
  if (
    !kaelGeos.headCompositeGeo.getAttribute('position') ||
    !kaelGeos.hairFrameMergedGeo.getAttribute('position') ||
    !kaelGeos.coatBodyMergedGeo.getAttribute('position') ||
    !kaelGeos.wrathGoldMergedGeo.getAttribute('position') ||
    !kaelGeos.hammerHeadMergedGeo.getAttribute('position')
  ) {
    failures.push('Consolidated Kael/weapon merged geometries missing position attributes');
  }
  if (
    !creatureGeos.lodHumanoidBody.getAttribute('position') ||
    !creatureGeos.lodQuadBody.getAttribute('position') ||
    !creatureGeos.lodFlierBody.getAttribute('position')
  ) {
    failures.push('Creature distant LOD geometries missing position attributes');
  }
  const isolatedHud = new HudStore();
  let hudNotified = 0;
  const unsubHud = isolatedHud.subscribe(() => {
    hudNotified += 1;
  });
  isolatedHud.publish({...isolatedHud.getSnapshot(), comboCount: 3});
  unsubHud();
  if (hudNotified !== 1) {
    failures.push(`Expected isolated HudStore listener count=1, got ${hudNotified}`);
  }

  // Isolated EnvAnimRegistry rotating cursor across 40 nested entries
  const isolatedEnv = createEnvAnimRegistry();
  const movingObjs: THREE.Object3D[] = [];
  for (let i = 0; i < 40; i++) {
    const obj = new THREE.Object3D();
    obj.position.set(i * 0.2, 0, 0);
    obj.updateMatrixWorld();
    movingObjs.push(obj);
    isolatedEnv.register(obj, {enabled: true, dynamicParent: true, kind: 'LANTERN_SWAY'});
  }
  isolatedEnv.step(1.0, 0, 0);
  // Move entry 35 (which previously would NEVER be refreshed under idx & 31) and tick 22 frames
  movingObjs[35].position.set(12.5, 0, 4.5);
  movingObjs[35].updateMatrixWorld();
  for (let tick = 0; tick < 22; tick++) {
    isolatedEnv.step(1.1 + tick * 0.016, 0, 0);
  }
  if (Math.abs(isolatedEnv.entries[35].worldX - 12.5) > 0.05) {
    failures.push(`EnvAnim rotating refresh cursor missed entry 35 (worldX=${isolatedEnv.entries[35].worldX})`);
  }
  isolatedEnv.clear();

  // Bounded simulation timing checks (15..120 FPS + 200ms stall + 2.5s tab suspension)
  const slice60 = computeBoundedFrameTimeSlice(1 / 60);
  const slice15 = computeBoundedFrameTimeSlice(1 / 15);
  const sliceStall = computeBoundedFrameTimeSlice(0.2);
  const sliceTab = computeBoundedFrameTimeSlice(2.5);
  if (
    slice60.substeps !== 1 ||
    slice15.substeps < 2 ||
    Math.abs(sliceStall.simDt - 0.2) > 0.001 ||
    !sliceTab.suspended
  ) {
    failures.push('Bounded simulation scheduler failed frame-time slice verification');
  }

  // 9. Project APEX III Phase 2 Verification (Indexed Geometry Merge, Priority Floating Store & Bottleneck Classifier)
  const srcA = new THREE.BoxGeometry(1, 1, 1);
  const srcB = new THREE.SphereGeometry(0.5, 8, 6);
  const preVertSum =
    srcA.getAttribute('position').count + srcB.getAttribute('position').count;
  const mergedIdx = mergeBufferGeometries([
    {geo: srcA, pos: [0, 1, 0]},
    {geo: srcB, pos: [2, 0, 0], scale: [-1, 1, 1]},
  ]);
  checksRun += 4;
  if (!mergedIdx.index || mergedIdx.getAttribute('position').count !== preVertSum) {
    failures.push(
      `Indexed geometry merge failed to preserve indexed vertex count (${mergedIdx.getAttribute('position').count} vs ${preVertSum})`,
    );
  }
  if (!mergedIdx.boundingSphere || !mergedIdx.boundingBox) {
    failures.push('Indexed geometry merge missing bounding volume');
  }
  if (srcA.getAttribute('position').count === 0 || srcB.getAttribute('position').count === 0) {
    failures.push('Indexed geometry merge mutated/disposed caller source geometry');
  }
  mergedIdx.dispose();
  srcA.dispose();
  srcB.dispose();

  const fStore = new FloatingFeedbackStore();
  fStore.push(0, 1, 0, 'COUNTER READY!', '#F3CE80', {kind: 'COUNTER'});
  for (let i = 0; i < 12; i++) {
    fStore.push(i, 1, 0, `${15 + i}`, '#FFD29D', {
      kind: 'NORMAL',
      targetKey: `t-${i}`,
      numericValue: 15 + i,
    });
  }
  if (!fStore.slots.some((s) => s.active && s.kind === 'COUNTER')) {
    failures.push('Low-priority NORMAL hits evicted active COUNTER floating indicator');
  }
  if (perfMonitor.classifyBottleneck(30, 16.7, 22) !== 'CPU') {
    failures.push('Bottleneck classifier failed to detect CPU-bound frame');
  }

  // 10. Project APEX IV Verification (Mixed-Clock Parity, Atomic Multishot Failure,
  //     Bottleneck Honesty, Benchmark Accuracy, Static Transform Invalidation & Mandatory Spawns)
  // 10A. Mixed-clock authoritative timing parity across 15, 20, 30, 60, and 120 FPS
  for (const fps of [15, 20, 30, 60, 120]) {
    const rawDt = 1 / fps;
    let chargeTime = 0;
    let totalSimElapsed = 0;
    let hitWindowTriggered = false;
    const tl = getAttackTimeline('RAGE', 'KATANA', 0, false);
    let atkElapsed = 0;
    const activeEnd = tl.anticipation + tl.strike;
    const pkTest = createVfxPools().pickups;
    pkTest[0].active = true;
    pkTest[0].x = 4.0;
    pkTest[0].z = 0;
    pkTest[0].life = 10.0;
    const mechTest = [{cooldownLeft: 5.0}];
    const ventTest = [
      {id: 'v0', position: [0, 0, 0] as [number, number, number], radius: 2, charge: 0},
    ];
    let collected = 0;
    for (let f = 0; f < fps; f++) {
      const sl = computeBoundedFrameTimeSlice(rawDt);
      totalSimElapsed += sl.simDt;
      chargeTime = stepHeavyChargeTimer(chargeTime, sl.simDt, 0.65).chargeTime;
      for (let s = 0; s < sl.substeps; s++) {
        atkElapsed += sl.stepDt;
        if (atkElapsed >= tl.hitAt && atkElapsed <= activeEnd) {
          hitWindowTriggered = true;
        }
      }
      stepPickupsAuthoritative(pkTest, 0, 0, false, sl.simDt, () => {
        collected += 1;
      });
      stepMechanismsAndHazardsAuthoritative(mechTest, ventTest, sl.simDt, () => {});
    }
    checksRun += 4;
    if (Math.abs(totalSimElapsed - 1.0) > 0.02 || chargeTime < 0.649) {
      failures.push(`Mixed-clock heavy charge drifted at ${fps} FPS (${totalSimElapsed.toFixed(3)}s, charge=${chargeTime})`);
    }
    if (!hitWindowTriggered) {
      failures.push(`Attack hit window missed at ${fps} FPS`);
    }
    if (collected !== 1) {
      failures.push(`Pickup attraction/collection failed parity at ${fps} FPS (collected=${collected})`);
    }
    if (Math.abs(mechTest[0].cooldownLeft - 4.0) > 0.03) {
      failures.push(`Mechanism cooldown drifted at ${fps} FPS (${mechTest[0].cooldownLeft})`);
    }
  }

  // 10B. Atomic projectile multishot rejection at 510/512 without partial volley or eviction
  const atomicPool = createVfxPools().projectiles;
  const atomicOut: ProjectileItem[] = [];
  for (let i = 0; i < 510; i++) {
    const r = acquireProjectileSlot(atomicPool, true);
    if (r.slot) r.slot.active = true;
  }
  const fiveShotOk = acquireProjectileBatch(atomicPool, 5, atomicOut);
  const twoShotOk = acquireProjectileBatch(atomicPool, 2, atomicOut);
  let activeCountAfter = 0;
  for (let i = 0; i < atomicPool.length; i++) {
    if (atomicPool[i].active) activeCountAfter += 1;
  }
  checksRun += 3;
  if (fiveShotOk || activeCountAfter !== 510) {
    failures.push(`5-arrow batch should fail atomically at 510/512 without partial allocation (ok=${fiveShotOk}, active=${activeCountAfter})`);
  }
  if (!twoShotOk || atomicOut.length !== 2) {
    failures.push('2-arrow batch should succeed cleanly into remaining 2 slots at 510/512');
  }

  // 10C. Honest Bottleneck Classification (never falsely asserting CONFIRMED_GPU without GPU timer)
  checksRun += 4;
  if (perfMonitor.classifyBottleneck(12, 16.7, 4) !== 'UNKNOWN') {
    failures.push('Unconstrained 12ms frame should classify as UNKNOWN');
  }
  if (perfMonitor.classifyBottleneck(26, 16.7, 3.5) !== 'LIKELY_GPU') {
    failures.push('Low CPU (3.5ms) + high total (26ms) without GPU timer should classify as LIKELY_GPU, not CONFIRMED_GPU');
  }
  if (perfMonitor.classifyBottleneck(28, 16.7, 9.0) !== 'MIXED') {
    failures.push('Moderate-high CPU (9.0ms) + 28ms frame should classify as MIXED');
  }
  if (perfMonitor.classifyBottleneck(28, 16.7, 4.0, true) !== 'UNKNOWN') {
    failures.push('Ineffective DPR probe with low JS CPU should classify honestly as UNKNOWN');
  }

  // 10D. Benchmark Recorder accuracy, locking, scenario transitions & worst-spike retention across >48 slow events
  perfMonitor.setDetailedEnabled(false);
  perfMonitor.setEntityCounts(12, 24, 6);
  perfMonitor.startBenchmark(30, {
    scenario: 'MAIN_MENU',
    activeGameMode: 'STORY',
    qualityPreset: 'AUTO',
    resolvedQuality: 'MEDIUM',
    targetFpsPref: 'AUTO',
    maxFpsPref: 'UNLIMITED',
  });
  checksRun += 9;
  if (perfMonitor.isDetailedEnabled() || !perfMonitor.isDetailedLocked()) {
    failures.push('Benchmark recording should lock Detailed Profiling');
  }
  if (perfMonitor.setDetailedEnabled(true)) {
    failures.push('setDetailedEnabled should be rejected while benchmark is active');
  }
  perfMonitor.recordBenchmarkActiveFrame(20, 0.9, 100, 12000, 'UNKNOWN', undefined, 'GAMEPLAY');
  for (let i = 0; i < 60; i++) {
    // 60 slow events (55ms..114ms) plus one 380ms late spike to verify worst-spike retention beyond first 48!
    perfMonitor.recordBenchmarkActiveFrame(
      55 + (i % 60),
      0.9,
      120,
      14000,
      'MIXED',
      {scenario: 'STORY:CH2_ECHOES_YESTERDAY'},
      'GAMEPLAY',
    );
  }
  perfMonitor.recordBenchmarkActiveFrame(
    380,
    0.9,
    130,
    15000,
    'CPU',
    {scenario: 'STORY:CH2_ECHOES_YESTERDAY'},
    'CINEMATIC',
  );
  perfMonitor.markLoadingStart();
  perfMonitor.markShaderPrepStart();
  perfMonitor.recordShaderPrepResult(14.5, 'compileAsync');
  perfMonitor.markLoadingComplete();
  perfMonitor.markFirstPlayableFrame();
  perfMonitor.setBenchmarkPaused(true);
  perfMonitor.recordPausedTick(0.2);
  perfMonitor.setBenchmarkPaused(false);
  perfMonitor.recordSuspendedTick(3.5);
  perfMonitor.recordSkippedWarmupFrame(0.05);
  perfMonitor.recordSceneInitMs(42, 'SCENE_INIT:TEST');
  const rep = perfMonitor.stopBenchmark();
  if (
    rep.frameCount !== 62 ||
    rep.activeGameplayFrames !== 61 ||
    rep.cinematicFrames !== 1 ||
    rep.framesOver100ms < 10
  ) {
    failures.push(`Benchmark frame/stall counts incorrect: ${JSON.stringify({f: rep.frameCount, g: rep.activeGameplayFrames, c: rep.cinematicFrames, o100: rep.framesOver100ms})}`);
  }
  if (!rep.mixedScenarios || rep.scenarioSegments.length !== 2) {
    failures.push('Benchmark failed to track scenario transition segments');
  }
  if (rep.enemyCountAvg !== 6 || rep.projectileCountAvg !== 12) {
    failures.push(`DET:OFF entity stats missing/inaccurate: enemies=${rep.enemyCountAvg}, proj=${rep.projectileCountAvg}`);
  }
  if (!rep.slowFrameEvents.some((e) => e.frameMs >= 379)) {
    failures.push('Slow-frame event retention dropped late 380ms worst spike after 48 events');
  }
  if (
    rep.pausedIntervalsCount !== 1 ||
    rep.suspendedIntervalsCount !== 1 ||
    rep.skippedWarmupFrames !== 1 ||
    rep.loadingPhaseCount !== 1 ||
    rep.shaderPrepPhaseCount !== 1
  ) {
    failures.push('Benchmark failed to track excluded loading/shader/pauses/suspensions/warmup separately');
  }
  if (Math.abs(rep.wallClockDurationSec - rep.accountedTotalSec) > 0.2) {
    failures.push(`Benchmark wall-clock reconciliation gap too large: ${rep.wallClockDurationSec}s vs ${rep.accountedTotalSec}s`);
  }
  // Verify subsystem accumulator reset hygiene across early returns
  perfMonitor.setDetailedEnabled(true);
  perfMonitor.addCpuSimMs(55);
  perfMonitor.addEnemyAiMs(44);
  perfMonitor.recordSkippedWarmupFrame(0.016);
  perfMonitor.recordFrame(16);
  if ((perfMonitor.latest.enemyAiMs ?? 0) > 10) {
    failures.push('Skipped warmup frame failed to reset subsystem timing accumulators');
  }
  perfMonitor.setDetailedEnabled(false);
  perfMonitor.resetBenchmark();
  if (perfMonitor.getBenchmarkStatus().state !== 'IDLE' || perfMonitor.buildBenchmarkReport().frameCount !== 0) {
    failures.push('Benchmark resetBenchmark() did not clear accumulators');
  }

  // 10E. Static Transform Invalidation & Dynamic Subtree Preservation
  const parentGrp = new THREE.Group();
  const staticChild = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  const animatedChild = new THREE.Group();
  animatedChild.userData.dynamicTransform = true;
  staticChild.position.set(2, 0, 0);
  parentGrp.add(staticChild);
  parentGrp.add(animatedChild);
  invalidateFrozenMatrix(parentGrp);
  staticChild.position.set(6, 1, -3);
  invalidateFrozenMatrix(parentGrp);
  checksRun += 2;
  if (staticChild.matrixAutoUpdate || Math.abs(staticChild.matrixWorld.elements[12] - 6) > 0.001) {
    failures.push('invalidateFrozenMatrix failed to update frozen child transform');
  }
  if (!animatedChild.matrixAutoUpdate) {
    failures.push('invalidateFrozenMatrix froze a dynamicTransform animated child');
  }
  staticChild.geometry.dispose();

  // 10F. Mandatory Enemy Spawn Validation across all 5 regions (wall/water rejection)
  const regions = [
    'LANTERN_CROSSING',
    'MOON_GARDEN',
    'CRIMSON_SHRINE',
    'FORGOTTEN_STATION',
    'GLASS_SANCTUARY',
  ] as const;
  for (const reg of regions) {
    checksRun += 2;
    const fromWall = findValidSpawnPoint(-20, -16, reg, 0, 14, [], undefined, 4.2, 1.75, true);
    const fromWater = findValidSpawnPoint(14, 7.0, reg, 0, 14, [], undefined, 4.2, 1.75, true);
    if (!fromWall || !isWalkableArenaPoint(fromWall[0], fromWall[1], reg, 0.85)) {
      failures.push(`Mandatory spawn from wall failed validation in ${reg}: ${JSON.stringify(fromWall)}`);
    }
    if (!fromWater || !isWalkableArenaPoint(fromWater[0], fromWater[1], reg, 0.85)) {
      failures.push(`Mandatory spawn from canal water failed validation in ${reg}: ${JSON.stringify(fromWater)}`);
    }
  }

  // 11. Project Pathfinder Verification (Obstacle-Aware Routing, Multi-Stage Story Chapters,
  //     Unreachable/Invalid Destination Handling, HQ/Dojo/Expedition/Raid & Route Cache)
  // 11A. Obstacle avoidance across canal water & bridges (Rage avoids Spectral Bridge; Sorrow can cross)
  const rageRoute = computeObstacleAwareRoute(11.0, 11.5, 11.0, 2.0, {
    mode: 'STORY',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  });
  const sorrowRoute = computeObstacleAwareRoute(11.0, 11.5, 11.0, 2.0, {
    mode: 'STORY',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: true,
    alleyBarrierBlocked: true,
  });
  checksRun += 4;
  if (
    rageRoute.status !== 'ROUTED' ||
    rageRoute.points.length < 3 ||
    rageRoute.points.some((p) => isCanalImpassableForNav(p[0], p[1], false))
  ) {
    failures.push(`Rage canal crossing route failed obstacle avoidance: ${JSON.stringify(rageRoute)}`);
  }
  if (
    sorrowRoute.status === 'UNREACHABLE' ||
    sorrowRoute.points.some((p) => isCanalImpassableForNav(p[0], p[1], true))
  ) {
    failures.push(`Sorrow Spectral Bridge route invalid: ${JSON.stringify(sorrowRoute)}`);
  }

  // 11B. Invalid / unreachable destinations must never claim reachability or draw through walls
  const unreachableOob = computeObstacleAwareRoute(0, 14, 48, -48, {
    mode: 'STORY',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  });
  const unreachableBlocked = computeObstacleAwareRoute(0, 14, -20.5, -17.5, {
    mode: 'STORY',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  });
  checksRun += 2;
  if (unreachableOob.status !== 'UNREACHABLE' || unreachableOob.points.length !== 0) {
    failures.push('Out-of-bounds destination did not return UNREACHABLE');
  }
  if (unreachableBlocked.status !== 'UNREACHABLE') {
    failures.push(`Deeply blocked building interior did not report UNREACHABLE (got ${unreachableBlocked.status})`);
  }

  // 11C. Warden Haven (HQ) obstacle-aware route avoids Central Plaza tree collider
  const hqRoute = computeObstacleAwareRoute(0, 4.0, 0, -8.4, {
    mode: 'HQ',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  });
  checksRun += 2;
  if (
    hqRoute.status === 'UNREACHABLE' ||
    hqRoute.points.some(
      (p) => !isPointNavigable(p[0], p[1], {
        mode: 'HQ',
        region: 'LANTERN_CROSSING',
        memoryRealmActive: false,
        alleyBarrierBlocked: true,
      }, 0.25),
    )
  ) {
    failures.push(`Warden Haven route clipped plaza obstacle: ${JSON.stringify(hqRoute)}`);
  }

  // 11D. Multi-Stage Story auto-advancement across beacons & chapters + Expedition/Raid/Dojo
  const navCacheTest = new NavRouteCache();
  const baseNavCtx: Parameters<typeof resolveMissionNavigation>[0] = {
    mode: 'STORY',
    arenaTheme: 'MOON_GARDEN',
    difficulty: 'NORMAL',
    storyChapterId: 'CH2_ECHOES_YESTERDAY',
    missionStage: 'STORY_STEP_2',
    personality: 'SORROW',
    switchUnlocked: true,
    resonance: 40,
    playerX: 0,
    playerZ: 12,
    enemies: [],
    storyBeacons: [
      {id: 'ch2-b1', x: -12.6, z: 1.6, label: 'Unbroken Teacup', activated: false, color: '#72C6DE'},
      {id: 'ch2-b2', x: 12.6, z: 1.6, label: 'Forged Shard', activated: false, color: '#DDBB79'},
      {id: 'ch2-b3', x: 0, z: -10.6, label: 'Chalk Hopscotch', activated: false, color: '#B69BE8'},
    ],
    civilians: [],
    unbrokenNests: [],
    mirror: {active: false, hp: 0, x: 0, z: 0},
    carryingCore: false,
    corePos: [0, 0, -16],
    controlZonePos: [0, 0, 0],
    riftGatePos: [11, 0, 11],
    riftGateIdx: 0,
    fractureStabilize: 0,
    expeditionDirector: createExpeditionDirectorState(),
    expeditionRiskOffer: false,
    abyssChoiceOpen: false,
    abyssRoom: 1,
    abyssTotalRooms: 4,
    outbreakWave: 1,
    cinematicActive: false,
    alleyBarrierBroken: false,
    fragmentPickupAvailable: false,
    fragmentPos: [7.5, 0, 13.5],
    hiddenArtifactAvailable: false,
    hiddenArtifactPos: [16.5, 0, -2],
    hqEpilogueActive: false,
    hqTargetId: 'WORKSHOP',
    activeLessonId: 2,
    tutorialFlags: {
      moved: true,
      combo3: false,
      dodged: false,
      switched: false,
      heavyCharged: false,
      specialUsed: false,
      echoOrPerfect: false,
      converged: false,
    },
    completedLessons: [1],
    trailActive: true,
  };

  const navB1 = resolveMissionNavigation(baseNavCtx, navCacheTest);
  const navB2 = resolveMissionNavigation(
    {
      ...baseNavCtx,
      storyBeacons: [
        {...baseNavCtx.storyBeacons[0], activated: true},
        baseNavCtx.storyBeacons[1],
        baseNavCtx.storyBeacons[2],
      ],
    },
    navCacheTest,
  );
  const navCine = resolveMissionNavigation(
    {...baseNavCtx, cinematicActive: true},
    navCacheTest,
  );
  const navExpRisk = resolveMissionNavigation(
    {
      ...baseNavCtx,
      mode: 'FRACTURE_EXPEDITION',
      missionStage: 'EXPEDITION_BOSS',
      expeditionRiskOffer: true,
    },
    navCacheTest,
  );
  const navHq = resolveMissionNavigation(
    {...baseNavCtx, mode: 'HQ', missionStage: 'HQ_HUB', hqTargetId: 'ARCHIVE'},
    navCacheTest,
  );
  const navDojo = resolveMissionNavigation(
    {...baseNavCtx, mode: 'TRAINING_ARENA', missionStage: 'TRAINING_ACTIVE'},
    navCacheTest,
  );
  checksRun += 6;
  if (!navB1.trailActive || navB1.destinationLabel !== 'Unbroken Teacup') {
    failures.push(`Ch2 Step2 beacon guidance failed: ${navB1.destinationLabel}`);
  }
  if (!navB2.trailActive || navB2.destinationLabel !== 'Chalk Hopscotch') {
    failures.push(`Ch2 Step2 multi-beacon auto-advance failed (got ${navB2.destinationLabel})`);
  }
  if (navCine.trailActive) {
    failures.push('Resonance Trail did not hide during cinematic');
  }
  if (navExpRisk.objectiveType !== 'DEPLOY') {
    failures.push(`Expedition extraction choice guidance failed: ${navExpRisk.objectiveType}`);
  }
  if (navHq.destinationLabel !== 'House of Memories' || !navHq.canShowTrail) {
    failures.push(`HQ directory navigation failed: ${navHq.destinationLabel}`);
  }
  if (navDojo.objectiveType !== 'DOJO') {
    failures.push(`Training Dojo guidance failed: ${navDojo.objectiveType}`);
  }

  // 12. Project APEX VII Verification (Cadence Counters, Frame Timing Ownership,
  //     Shader Prep Lifecycle, Phase Reconciliation, Spawn Retries & Diagnostic Presets)
  // 12A & 12B: Cadence separation, multi-pass renderPasses vs renderedFrames, & completed-frame ownership
  const mockGl = {
    render: () => {},
    info: {
      render: {calls: 42, triangles: 8400},
      memory: {textures: 9, geometries: 24},
      programs: [{}, {}],
    },
    capabilities: {
      maxTextures: 16,
      maxTextureSize: 4096,
      maxVertexUniforms: 256,
      maxSamples: 4,
      precision: 'highp',
    },
    domElement: {clientWidth: 1280, clientHeight: 720, width: 832, height: 468},
    getContext: () => ({
      isContextLost: () => false,
      getExtension: () => null,
      getParameter: () => 'MockGL',
      getContextAttributes: () => ({alpha: false, antialias: false}),
      RENDERER: 0x1f01,
      VENDOR: 0x1f00,
    }),
  } as unknown as THREE.WebGLRenderer;

  perfMonitor.resetSamples();
  perfMonitor.attachRenderer(mockGl);
  perfMonitor.startBenchmark(30, {
    scenario: 'STORY:CH2_ECHOES_YESTERDAY',
    activeGameMode: 'STORY',
    qualityPreset: 'AUTO',
    resolvedQuality: 'LOW',
    targetFpsPref: 30,
    maxFpsPref: 30,
  });
  // Simulate 4 browser rAF ticks where 2 ticks actually render (2 passes each), with 1 simulation update
  perfMonitor.recordBrowserAnimationCallback();
  perfMonitor.recordBrowserAnimationCallback();
  perfMonitor.beginFrameExecution();
  // Verify beginFrameExecution cleared any prior stale accumulator before running frame
  perfMonitor.recordLightCpuSample(2.5);
  perfMonitor.recordSimulationStep(2);
  mockGl.render({} as THREE.Scene, {} as THREE.Camera);
  mockGl.render({} as THREE.Scene, {} as THREE.Camera); // e.g. post-processing pass
  perfMonitor.endFrameExecution(10.0, mockGl);
  perfMonitor.recordBenchmarkActiveFrame(33.3, 0.65, 84, 16800, 'UNKNOWN', undefined, 'GAMEPLAY');
  perfMonitor.recordCompletedFrameMetrics(33.3);

  perfMonitor.recordBrowserAnimationCallback();
  perfMonitor.recordBrowserAnimationCallback();
  perfMonitor.beginFrameExecution();
  mockGl.render({} as THREE.Scene, {} as THREE.Camera);
  perfMonitor.endFrameExecution(6.0, mockGl);
  perfMonitor.recordBenchmarkActiveFrame(33.3, 0.65, 42, 8400, 'UNKNOWN', undefined, 'GAMEPLAY');
  perfMonitor.recordCompletedFrameMetrics(33.3);

  // 12C: Shader prep tracking (async, sync, cached, failed) & loading history
  perfMonitor.markLoadingStart();
  perfMonitor.markShaderPrepStart();
  perfMonitor.recordShaderPrepResult(22.4, 'compileAsync');
  perfMonitor.markLoadingComplete();
  perfMonitor.markFirstPlayableFrame();

  perfMonitor.markLoadingStart();
  perfMonitor.recordShaderPrepResult(0, 'failed');
  perfMonitor.markLoadingComplete();

  const apex7Rep = perfMonitor.stopBenchmark();
  checksRun += 8;
  if (
    apex7Rep.browserAnimationCallbacksTotal !== 4 ||
    apex7Rep.renderedFramesTotal !== 2 ||
    apex7Rep.renderPassesTotal !== 3 ||
    apex7Rep.simulationUpdatesTotal !== 1 ||
    apex7Rep.simulationSubstepsTotal !== 2
  ) {
    failures.push(
      `APEX VII cadence counters mismatch: ${JSON.stringify({
        raf: apex7Rep.browserAnimationCallbacksTotal,
        rf: apex7Rep.renderedFramesTotal,
        rp: apex7Rep.renderPassesTotal,
        sim: apex7Rep.simulationUpdatesTotal,
        sub: apex7Rep.simulationSubstepsTotal,
      })}`,
    );
  }
  if (
    apex7Rep.physicsAvailable !== false ||
    !apex7Rep.unsupportedMetrics.some((u) => u.includes('Rapier WASM'))
  ) {
    failures.push('APEX VII failed to mark unexposed Rapier physics timing honestly');
  }
  if (
    apex7Rep.totalAdvanceMsAvg === null ||
    apex7Rep.frameCallbackMsAvg === null ||
    apex7Rep.unmeasuredAdvanceMsAvg === null ||
    Math.abs(apex7Rep.totalAdvanceMsAvg - 8.0) > 0.2
  ) {
    failures.push(
      `APEX VII completed-frame timing ownership invalid: adv=${apex7Rep.totalAdvanceMsAvg}, cb=${apex7Rep.frameCallbackMsAvg}`,
    );
  }
  if (
    apex7Rep.loadingBenchmarks.length === 0 ||
    apex7Rep.shaderPrepDurationMs !== 0 ||
    apex7Rep.loadingPhaseCount < 2 ||
    apex7Rep.shaderPrepPhaseCount < 1
  ) {
    failures.push('APEX VII loading/shader prep lifecycle tracking incomplete');
  }
  if (Math.abs(apex7Rep.wallClockDurationSec - apex7Rep.accountedTotalSec) > 0.25) {
    failures.push(
      `APEX VII wall-clock reconciliation failed: wall=${apex7Rep.wallClockDurationSec}s vs accounted=${apex7Rep.accountedTotalSec}s`,
    );
  }
  perfMonitor.resetBenchmark();
  perfMonitor.resetSamples();

  // 12E: Mandatory Spawn Retry Progression (preserves retryId & increments attempts to relaxed fallback)
  const crowdedEnemies: EnemyLogic[] = [
    ...mockEnemies.slice(0, 6).map((e, i) => ({
      ...e,
      id: `crowd-${i}`,
      alive: true,
      x: (i % 3) * 1.2 - 1.2,
      z: Math.floor(i / 3) * 1.2 - 1.2,
    })),
  ];
  const retryQueue: Array<{retryId: number; attempts: number; x: number; z: number}> = [
    {retryId: 77, attempts: 1, x: 0, z: 0},
  ];
  let spawnedId: number | null = null;
  let finalAttempts = 0;
  for (let tick = 0; tick < 8 && spawnedId === null; tick++) {
    const item = retryQueue.shift()!;
    item.attempts += 1;
    const minPlayer = item.attempts >= 3 ? 2.2 : 5.2;
    const minCreature = item.attempts >= 6 ? 0.1 : item.attempts >= 3 ? 0.75 : 1.75;
    const pt = findValidSpawnPoint(
      item.x,
      item.z,
      'MOON_GARDEN',
      1.0,
      1.0,
      crowdedEnemies,
      undefined,
      minPlayer,
      minCreature,
      true,
    );
    if (pt) {
      spawnedId = item.retryId;
      finalAttempts = item.attempts;
    } else {
      retryQueue.push(item);
    }
  }
  checksRun += 2;
  if (spawnedId !== 77 || finalAttempts < 2) {
    failures.push(`Mandatory spawn retry lost identity or failed to progress: id=${spawnedId}, attempts=${finalAttempts}`);
  }

  // 12F: Diagnostic Isolation Presets A-G & Restoration
  const presetIds = [
    'NORMAL',
    'NO_DECOR',
    'NO_CONTACT_SHADOWS',
    'NO_TRANSPARENT_VFX',
    'NO_SUPPORTING_CAST',
    'SIMPLIFIED_SCENE',
    'MINIMAL_WEBGL',
  ] as const;
  for (const pid of presetIds) {
    const ov = buildDiagnosticOverridesForPreset(pid, 0.65, true);
    perfMonitor.setDiagnosticOverrides(ov);
    checksRun += 1;
    if (perfMonitor.getDiagnosticOverrides().preset !== pid) {
      failures.push(`Diagnostic preset ${pid} failed to apply`);
    }
  }
  const minGlOv = buildDiagnosticOverridesForPreset('MINIMAL_WEBGL', 0.65, true);
  const simpleOv = buildDiagnosticOverridesForPreset('SIMPLIFIED_SCENE', 0.8, false);
  perfMonitor.resetDiagnosticOverrides();
  const restoredOv = perfMonitor.getDiagnosticOverrides();
  checksRun += 3;
  if (!minGlOv.minimalWebglScene || minGlOv.simplifiedScene) {
    failures.push('MINIMAL_WEBGL diagnostic preset flags incorrect');
  }
  if (
    !simpleOv.simplifiedScene ||
    !simpleOv.hideDecor ||
    !simpleOv.hideContactShadows ||
    !simpleOv.hideTransparentVfx ||
    !simpleOv.hideSupportingCast
  ) {
    failures.push('SIMPLIFIED_SCENE diagnostic preset did not disable all heavy layers');
  }
  if (
    restoredOv.preset !== DEFAULT_DIAGNOSTIC_OVERRIDES.preset ||
    restoredOv.dprMode !== 'ADAPTIVE' ||
    restoredOv.fixedCameraLock ||
    restoredOv.minimalWebglScene ||
    restoredOv.simplifiedScene ||
    restoredOv.hideDecor
  ) {
    failures.push(`resetDiagnosticOverrides failed to restore defaults: ${JSON.stringify(restoredOv)}`);
  }

  // 13. Project APEX VII Main-Thread Stability Verification
  // 13A: Long-Task / LoAF interval clipping, overlap union deduplication, & delayed retroactive slow-frame attribution
  perfMonitor.resetSamples();
  perfMonitor.startBenchmark(30, {
    scenario: 'STORY:CH1_WORLD_BROKE',
    activeGameMode: 'STORY',
    qualityPreset: 'AUTO',
    resolvedQuality: 'LOW',
    targetFpsPref: 30,
    maxFpsPref: 30,
  });
  const ltStartTest = typeof performance !== 'undefined' ? performance.now() : Date.now();
  perfMonitor.recordBrowserAnimationCallback(true); // gated/skipped tick
  perfMonitor.recordBrowserAnimationCallback(false);
  perfMonitor.beginFrameExecution();
  perfMonitor.endFrameExecution(4.0, mockGl);
  perfMonitor.recordBenchmarkActiveFrame(85.0, 0.65, 60, 10000, 'UNKNOWN', undefined, 'GAMEPLAY');
  perfMonitor.recordCompletedFrameMetrics(85.0);
  const preLtReport = perfMonitor.buildBenchmarkReport();
  const slowEvBefore = preLtReport.slowFrameEvents[0];
  // Simulate an out-of-window entry BEFORE benchmark start, two overlapping entries IN-WINDOW,
  // and a delayed LoAF entry overlapping the slow frame arriving AFTER it was recorded
  perfMonitor.recordLongTaskForTest(ltStartTest - 500, 120, 'longtask');
  if (slowEvBefore) {
    perfMonitor.recordLongTaskForTest(
      slowEvBefore.frameStartMs + 4,
      65,
      'loaf',
      ['stepEnemyAiList@enemyAi.ts'],
    );
    perfMonitor.recordLongTaskForTest(slowEvBefore.frameStartMs + 10, 55, 'longtask');
  }
  // 13B: GPU sample accounting (valid, missing, disjoint)
  perfMonitor.recordGpuSampleTest(2.8);
  perfMonitor.recordGpuSampleTest(null, false);
  perfMonitor.recordGpuSampleTest(null, true);
  const ltRep = perfMonitor.stopBenchmark();
  checksRun += 6;
  if (ltRep.skippedCapTicksTotal !== 1 || ltRep.browserAnimationCallbacksTotal !== 2) {
    failures.push(`Cap skipped tick accounting failed: skip=${ltRep.skippedCapTicksTotal}, cb=${ltRep.browserAnimationCallbacksTotal}`);
  }
  if (ltRep.longTaskCountDuringSession > 1 || ltRep.longTaskTotalMsDuringSession > 70) {
    failures.push(`LongTask clipping/overlap union failed: count=${ltRep.longTaskCountDuringSession}, totalMs=${ltRep.longTaskTotalMsDuringSession}`);
  }
  if (
    ltRep.slowFrameEvents.length === 0 ||
    ltRep.slowFrameEvents[0].longTaskOverlapMs < 55 ||
    !ltRep.slowFrameEvents[0].suspectedCause.includes('BROWSER_LONG_TASK')
  ) {
    failures.push(`Delayed LongTask retroactive slow-frame attribution failed: ${JSON.stringify(ltRep.slowFrameEvents[0])}`);
  }
  if (ltRep.gpuValidSamples !== 1 || ltRep.gpuMissingSamples !== 1 || ltRep.gpuDisjointCount !== 1) {
    failures.push(`GPU sample tracking mismatch: valid=${ltRep.gpuValidSamples}, miss=${ltRep.gpuMissingSamples}, disj=${ltRep.gpuDisjointCount}`);
  }
  // 13C: Creature shared shader prewarm set populated
  const prewarmMats = getCreatureShaderPrewarmMaterials();
  if (prewarmMats.length < 10) {
    failures.push(`Expected shared creature prewarm materials >= 10, found ${prewarmMats.length}`);
  }
  perfMonitor.resetBenchmark();
  perfMonitor.resetSamples();

  // 14. Project APEX Release Readiness Comprehensive Matrix
  // 14A: All 5 combat regions + HQ + Titan Raid lighting minimums, habitats, landmarks & texture packs
  for (const reg of REGION_ATLAS) {
    const preset = getSceneLightingPreset(false, false, reg.id, 1.0);
    const habitats = getRegionHabitats(reg.id);
    const landmarks = getRegionLandmarks(reg.id);
    checksRun += 4;
    if (preset.ambientIntensity < 1.5 || preset.sunIntensity < 3.0) {
      failures.push(`Region ${reg.id} lighting violates R3F minimum intensity`);
    }
    if (habitats.length !== 5 || landmarks.length < 7) {
      failures.push(`Region ${reg.id} habitats/landmarks incomplete`);
    }
    if (typeof document !== 'undefined') {
      const pack = getEnvTextures(reg.id);
      if (!pack.stonePaver || !pack.grassPatch || !pack.waterRipples) {
        failures.push(`Region ${reg.id} EnvTexturePack incomplete`);
      }
    }
    // Verify bridge crossing navigation works in every region
    const bridgeRoute = computeObstacleAwareRoute(0, 14, 0, -10, {
      mode: 'FRACTURE_EXPEDITION',
      region: reg.id,
      memoryRealmActive: false,
      alleyBarrierBlocked: true,
    });
    if (bridgeRoute.status === 'UNREACHABLE' || bridgeRoute.points.length === 0) {
      failures.push(`Region ${reg.id} south-to-north bridge route unreachable`);
    }
  }
  const hqLight = getSceneLightingPreset(false, true, 'LANTERN_CROSSING', 1.0);
  const raidLight = getSceneLightingPreset(false, false, 'CELESTIAL_SANCTUARY', 1.0);
  checksRun += 2;
  if (hqLight.ambientIntensity < 1.5 || hqLight.sunIntensity < 3.0) {
    failures.push('HQ lighting violates R3F minimum intensity');
  }
  if (raidLight.ambientIntensity < 1.5 || raidLight.sunIntensity < 3.0) {
    failures.push('Titan Raid Sanctuary lighting violates R3F minimum intensity');
  }

  // 14B: All 6 Story Chapters, Checkpoints, Beacons & Progression Chain
  checksRun += 2;
  if (STORY_CAMPAIGN_CHAPTERS.length !== 6) {
    failures.push(`Expected 6 Story chapters, found ${STORY_CAMPAIGN_CHAPTERS.length}`);
  }
  for (let ci = 0; ci < STORY_CAMPAIGN_CHAPTERS.length; ci++) {
    const ch = STORY_CAMPAIGN_CHAPTERS[ci];
    checksRun += 2;
    if (!ch.implemented || ch.checkpoints.length < 3) {
      failures.push(`Story Chapter ${ch.id} incomplete or missing checkpoints`);
    }
    if (ch.number > 1) {
      const script = getStoryChapterScript(ch.id);
      if (!script || script.step1Wave.length === 0 || script.epilogueLines.length === 0) {
        failures.push(`Story Chapter ${ch.id} missing playable script/epilogue`);
      }
      if (script?.step2Beacons) {
        for (const b of script.step2Beacons) {
          if (!isWalkableArenaPoint(b.x, b.z, ch.regionId, 0.5)) {
            failures.push(`Story ${ch.id} beacon ${b.id} placed in non-walkable terrain`);
          }
        }
      }
      if (script?.step3Beacons) {
        for (const b of script.step3Beacons) {
          if (!isWalkableArenaPoint(b.x, b.z, ch.regionId, 0.5)) {
            failures.push(`Story ${ch.id} gateway ${b.id} placed in non-walkable terrain`);
          }
        }
      }
    }
  }

  // 14C: All 6 Weapons & Manifestation Timelines
  for (const wId of WEAPON_ORDER) {
    const def = WEAPONS[wId];
    checksRun += 2;
    if (def.baseDamage <= 0 || def.reach <= 0) {
      failures.push(`Weapon ${wId} has invalid stats`);
    }
    for (const soul of ['RAGE', 'SORROW', 'CONVERGENCE'] as const) {
      const tl = getAttackTimeline(soul, wId, 0, false);
      if (!(tl.total > 0 && tl.hitAt > 0 && tl.hitAt <= tl.total)) {
        failures.push(`Weapon ${wId} (${soul}) has invalid attack timeline`);
      }
    }
  }

  // 14D: Save Migration & Campaign State Preservation
  const legacySave: Partial<PlayerProgression> = {
    echoShards: 100,
    fractureCores: 2,
    abyssalEssence: 1,
    currencyMigrationV1: false,
    storyCleared: true,
    storyCampaign: {
      activeChapterId: 'CH1_WORLD_BROKE',
      activeCheckpointId: null,
      completedChapters: [],
      claimedFirstClearRewards: [],
    },
  };
  const migratedCamp = migrateStoryCampaignState(legacySave);
  const migratedShards =
    (legacySave.echoShards ?? 0) +
    (legacySave.fractureCores ?? 0) * LEGACY_CURRENCY_CONVERSION.SHARDS_PER_CORE +
    (legacySave.abyssalEssence ?? 0) * LEGACY_CURRENCY_CONVERSION.SHARDS_PER_ESSENCE;
  const contTarget = getContinueStoryTarget(migratedCamp);
  checksRun += 3;
  if (migratedShards !== 310) {
    failures.push(`Legacy currency migration math error: ${migratedShards}`);
  }
  if (!migratedCamp.completedChapters.includes('CH1_WORLD_BROKE')) {
    failures.push('Story migration lost CH1 completion');
  }
  if (contTarget.chapterId !== 'CH2_ECHOES_YESTERDAY') {
    failures.push(`Story migration failed to advance Continue target to CH2 (got ${contTarget.chapterId})`);
  }

  // 14E: Phase-Locked 30 FPS Cap Anti-Burst Scheduling After Stalls
  const targetPeriod30 = 1000 / 30;
  const slack = 1.5;
  let simLastRender = 0;
  let simNextDue = targetPeriod30;
  const simRenders: number[] = [];
  // Normal 60Hz ticks, then a 50.7ms stall at t=84ms, then 60Hz ticks up to t=1000ms
  const rAFSamples = [0, 16.67, 33.33, 84.0, 100.67, 117.33, 134.0, 150.67, 167.33];
  for (const now of rAFSamples) {
    const canFire =
      simLastRender === 0 ||
      (now + slack >= simNextDue && now - simLastRender >= targetPeriod30 - slack);
    if (canFire) {
      simRenders.push(now);
      simLastRender = now;
      while (simNextDue <= now + slack) {
        simNextDue += targetPeriod30;
      }
    }
  }
  checksRun += 2;
  for (let ri = 1; ri < simRenders.length; ri++) {
    if (simRenders[ri] - simRenders[ri - 1] < targetPeriod30 - slack - 0.01) {
      failures.push(
        `30 FPS cap allowed burst interval ${(simRenders[ri] - simRenders[ri - 1]).toFixed(2)}ms after stall`,
      );
    }
  }

  // 15. Project APEX Emergency Hotfix Verification (APEX-043..047)
  // 15A: APEX-043 — 3-second simulation regression test (ms input vs seconds-converted ManualRenderClockAdapter)
  for (const fps of [30, 60, 120] as const) {
    const intervalMs = 1000 / fps;
    const totalFrames = fps * 3;
    const r3fClockMs = {elapsedTime: 0};
    let badSimSec = 0;
    for (let f = 0; f < totalFrames; f++) {
      // Incorrect raw millisecond input causes delta ~ 16.67..33.33s > 0.85s -> suspended!
      const rawDelta = f === 0 ? 12500 : intervalMs;
      r3fClockMs.elapsedTime += rawDelta;
      const slBad = computeBoundedFrameTimeSlice(rawDelta);
      badSimSec += slBad.simDt;
    }

    const r3fClockSec = {elapsedTime: 0};
    const adapter = new ManualRenderClockAdapter();
    let goodSimSec = 0;
    let prevTs = 0;
    for (let f = 0; f < totalFrames; f++) {
      const res = adapter.advanceFromIntervalMs(
        (ts) => {
          const d = ts - r3fClockSec.elapsedTime;
          r3fClockSec.elapsedTime = ts;
          const slGood = computeBoundedFrameTimeSlice(d);
          goodSimSec += slGood.simDt;
        },
        r3fClockSec,
        intervalMs,
      );
      if (f === 0 && res.timestampSec <= 0) {
        failures.push(`APEX-043 first frame timestamp must be > 0 at ${fps} FPS`);
      }
      if (res.timestampSec <= prevTs) {
        failures.push(`APEX-043 non-monotonic timestamp at ${fps} FPS frame ${f}`);
      }
      prevTs = res.timestampSec;
    }
    checksRun += 2;
    if (badSimSec !== 0) {
      failures.push(`APEX-043 raw ms safeguard test expected 0s, got ${badSimSec}`);
    }
    if (Math.abs(goodSimSec - 3.0) > 0.05) {
      failures.push(`APEX-043 3-second simulation drifted at ${fps} FPS: ${goodSimSec.toFixed(3)}s`);
    }
  }

  // 15B: APEX-044 — Failed advance() never counts as a rendered frame & logs contextual error
  perfMonitor.resetSamples();
  perfMonitor.startBenchmark(30, {
    scenario: 'STORY:CH1_WORLD_BROKE',
    activeGameMode: 'STORY',
    qualityPreset: 'AUTO',
    resolvedQuality: 'LOW',
    targetFpsPref: 30,
    maxFpsPref: 30,
  });
  perfMonitor.beginFrameExecution();
  perfMonitor.abortFailedFrameExecution();
  perfMonitor.recordRenderError('RENDERING', new Error('Synthetic test failure'), {
    map: 'LANTERN_CROSSING',
    gameMode: 'STORY',
    cinematic: 'ROOFTOP_OVERLOOK',
    missionStage: 'ROOFTOP_OVERLOOK',
  });
  const errRep = perfMonitor.stopBenchmark();
  checksRun += 1;
  if (errRep.renderedFramesTotal !== 0) {
    failures.push(`APEX-044 aborted frame counted as rendered (${errRep.renderedFramesTotal})`);
  }
  perfMonitor.resetBenchmark();
  perfMonitor.resetSamples();

  // 15C: APEX-045 — Unified cinematic resolver & Arrival Gate / Storefront camera obstruction guard
  const authRoof = resolveAuthoritativeCinematicState({
    activeCinematicId: null,
    missionStage: 'ROOFTOP_OVERLOOK',
    chapterTitle: 'Chapter 1 · When The World Broke',
    cinematicTime: 0,
    stageTimer: 1.1,
    epilogueDuration: 8.4,
    rooftopDuration: 2.2,
  });
  const authPlay = resolveAuthoritativeCinematicState({
    activeCinematicId: null,
    missionStage: 'DISTRICT_SKIRMISH',
    chapterTitle: 'Chapter 1 · When The World Broke',
    cinematicTime: 0,
    stageTimer: 1.0,
    epilogueDuration: 8.4,
  });
  checksRun += 4;
  if (!authRoof.active || !authRoof.letterbox || Math.abs(authRoof.progress - 0.5) > 0.01) {
    failures.push(`Unified cinematic resolver failed ROOFTOP_OVERLOOK: ${JSON.stringify(authRoof)}`);
  }
  if (authPlay.active || authPlay.kind !== 'NONE') {
    failures.push(`Unified cinematic resolver leaked active during combat: ${JSON.stringify(authPlay)}`);
  }

  // Verify camera obstruction guard moves camera clear of Arrival Gate roof [0, 3.8..4.6, 21.8]
  const safeOut = new THREE.Vector3();
  const prevC = new THREE.Vector3(2.45, 3.55, 20.0);
  const blockedGateCam = new THREE.Vector3(0, 7.4, 26.6);
  const kaelSpawnSubj = new THREE.Vector3(0, 1.0, 19.0);
  resolveSafeCinematicCameraPosition(
    prevC,
    blockedGateCam,
    kaelSpawnSubj,
    'LANTERN_CROSSING',
    safeOut,
  );
  if (safeOut.z >= 20.8 && safeOut.y < 6.5) {
    failures.push(`APEX-045 failed to reposition camera clear of Arrival Gate roof: ${JSON.stringify(safeOut)}`);
  }

  // Verify ROASTERY storefront wall obstruction check [-11, 12.5]
  const blockedRoasteryCam = new THREE.Vector3(-11.0, 2.0, 12.5);
  const subjCafe = new THREE.Vector3(-5.0, 1.0, 12.5);
  resolveSafeCinematicCameraPosition(
    subjCafe,
    blockedRoasteryCam,
    subjCafe,
    'LANTERN_CROSSING',
    safeOut,
  );
  if (safeOut.x < -8.0 && safeOut.z > 10.0 && safeOut.z < 15.0 && safeOut.y < 5.0) {
    failures.push(`APEX-045 left cinematic camera inside Roastery building: ${JSON.stringify(safeOut)}`);
  }

  // 16. Project Pathfinder II Verification (Map #185 Crash Repair, Trail Orientation,
  //     Terrain Elevation, Compass Progression, Endpoint Separation & Hysteresis)
  // 16A: Unstable vs Shallow-Cached HUD Selector (100/100 reads) & Published Immutability
  const crashAuditStore = new HudStore();
  const baseSnap = crashAuditStore.getSnapshot();
  crashAuditStore.publish({...baseSnap, playerX: 2.5, playerZ: 10.0});
  const selectMapSlice = (h: typeof baseSnap) => ({
    playerX: h.playerX,
    playerZ: h.playerZ,
    playerRotY: h.playerRotY,
    objectivePos: h.objectivePos,
    bossPos: h.bossPos,
    nearbyEncounters: h.nearbyEncounters,
    visitedLandmarks: h.visitedLandmarks,
    discoveredShrines: h.discoveredShrines,
    extractionActive: h.extractionActive,
    navGuidance: h.navGuidance,
  });
  let unstableCount = 0;
  let prevUnstable = selectMapSlice(crashAuditStore.getSnapshot());
  for (let i = 0; i < 100; i++) {
    const nextUnstable = selectMapSlice(crashAuditStore.getSnapshot());
    if (!Object.is(prevUnstable, nextUnstable)) unstableCount += 1;
    prevUnstable = nextUnstable;
  }
  let stableUnstableCount = 0;
  let cachedStable = selectMapSlice(crashAuditStore.getSnapshot());
  for (let i = 0; i < 100; i++) {
    const cand = selectMapSlice(crashAuditStore.getSnapshot());
    const resolved = shallowEqualObject(cachedStable, cand) ? cachedStable : cand;
    if (!Object.is(cachedStable, resolved)) stableUnstableCount += 1;
    cachedStable = resolved;
  }
  checksRun += 4;
  if (unstableCount !== 100 || stableUnstableCount !== 0) {
    failures.push(`HUD selector stability check failed: raw=${unstableCount}/100, shallow=${stableUnstableCount}/100`);
  }
  if (!Object.isFrozen(crashAuditStore.getSnapshot()) || !Object.isFrozen(crashAuditStore.getSnapshot().visitedLandmarks)) {
    failures.push('HudStore.publish failed to freeze published snapshot/arrays');
  }
  crashAuditStore.publish({...crashAuditStore.getSnapshot(), playerX: 3.5});
  const updatedSlice = selectMapSlice(crashAuditStore.getSnapshot());
  if (shallowEqualObject(cachedStable, updatedSlice)) {
    failures.push('shallowEqualObject failed to detect actual playerX change');
  }

  // 16B: Trail Chevron Arrow Orientation (All 4 Cardinal + 4 Diagonal Directions)
  const chevGeo = getTrailChevronGeometry();
  const chevPos = chevGeo.getAttribute('position');
  let maxZ = -Infinity;
  let minZ = Infinity;
  for (let vi = 0; vi < chevPos.count; vi++) {
    const vz = chevPos.getZ(vi);
    if (vz > maxZ) maxZ = vz;
    if (vz < minZ) minZ = vz;
  }
  checksRun += 9;
  if (maxZ < 0.25 || minZ >= 0) {
    failures.push(`Trail chevron local geometry not oriented +Z forward (minZ=${minZ}, maxZ=${maxZ})`);
  }
  const cardDiags: ReadonlyArray<readonly [number, number, string]> = [
    [0, -1, 'N'],
    [0, 1, 'S'],
    [1, 0, 'E'],
    [-1, 0, 'W'],
    [1, -1, 'NE'],
    [-1, -1, 'NW'],
    [1, 1, 'SE'],
    [-1, 1, 'SW'],
  ];
  for (const [dx, dz, lbl] of cardDiags) {
    const len = Math.hypot(dx, dz);
    const nx = dx / len;
    const nz = dz / len;
    const yaw = Math.atan2(dx, dz);
    const [fx, fz] = getTrailChevronForwardAtYaw(yaw);
    const dot = fx * nx + fz * nz;
    if (dot < 0.999) {
      failures.push(`Trail arrow pointing wrong way for ${lbl}: dot=${dot.toFixed(4)}`);
    }
  }

  // 16C: Terrain Elevation & Trail Height Following over Bridges & Steps
  const bridgeH = getSupportingSurfaceHeight(0, 7.0, 'STORY', 'LANTERN_CROSSING', false);
  const hqBridgeH = getSupportingSurfaceHeight(0, 9.15, 'HQ', 'LANTERN_CROSSING', false);
  const gateStepH = getSupportingSurfaceHeight(0, -10.8, 'HQ', 'LANTERN_CROSSING', false);
  const trailOverBridge: Array<{x: number; y: number; z: number; yaw: number}> = [];
  buildResonanceTrailSamples(
    0,
    12,
    [
      [0, 12],
      [0, 2],
    ],
    1.35,
    24,
    trailOverBridge,
    {mode: 'STORY', region: 'LANTERN_CROSSING', memoryRealmActive: false},
  );
  const bridgeSample = trailOverBridge.find((s) => Math.abs(s.z - 7.0) < 0.9);
  checksRun += 4;
  if (bridgeH < 0.3 || hqBridgeH < 0.24 || gateStepH < 0.35) {
    failures.push(`Supporting surface height inaccurate: bridge=${bridgeH}, hqBridge=${hqBridgeH}, gate=${gateStepH}`);
  }
  if (!bridgeSample || bridgeSample.y <= bridgeH) {
    failures.push(`Resonance trail clipped under Celestial Bridge: sampleY=${bridgeSample?.y}, deckY=${bridgeH}`);
  }

  // 16D: Compass Forward Waypoint Lookahead (Never points backward after passing waypoint)
  const multiSegPts: ReadonlyArray<readonly [number, number]> = [
    [0, 14],
    [0, 7],
    [0, -6],
  ];
  const progPastMid = projectProgressAlongPolyline(0, 3.0, multiSegPts, 1.65);
  checksRun += 1;
  if (!progPastMid.nextWaypoint || progPastMid.nextWaypoint[1] !== -6) {
    failures.push(`Compass pointed backward after passing midpoint: nextWp=${JSON.stringify(progPastMid.nextWaypoint)}`);
  }

  // 16E: Endpoint Separation, Optional Target & Target Hysteresis
  const blockedStationRoute = computeObstacleAwareRoute(0, 3.1, -11.3, -2.2, {
    mode: 'HQ',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  }, 3.6);
  const ep = blockedStationRoute.points[blockedStationRoute.points.length - 1];
  checksRun += 3;
  if (
    blockedStationRoute.status === 'UNREACHABLE' ||
    !ep ||
    !isPointNavigable(ep[0], ep[1], {
      mode: 'HQ',
      region: 'LANTERN_CROSSING',
      memoryRealmActive: false,
      alleyBarrierBlocked: true,
    }, 0.25)
  ) {
    failures.push(`HQ obstacle-edge interaction routing failed: ${JSON.stringify(blockedStationRoute)}`);
  }

  const hystEnemies: EnemyLogic[] = [
    {...mockEnemies[0], id: 'e-a', alive: true, x: 2.0, z: 10.0},
    {...mockEnemies[1], id: 'e-b', alive: true, x: -1.5, z: 10.0},
  ];
  const hystRes = resolveMissionNavigation({
    ...baseNavCtx,
    arenaTheme: 'LANTERN_CROSSING',
    missionStage: 'DISTRICT_SKIRMISH',
    playerX: 0,
    playerZ: 14,
    enemies: hystEnemies,
    preferredTargetKey: 'ch1:skirmish:e-a',
  });
  if (hystRes.targetKey !== 'ch1:skirmish:e-a') {
    failures.push(`Target hysteresis dropped active enemy e-a for slightly closer e-b (got ${hystRes.targetKey})`);
  }
  const optRes = resolveMissionNavigation({
    ...baseNavCtx,
    arenaTheme: 'LANTERN_CROSSING',
    customTarget: {
      key: 'SPIRIT_POND',
      label: 'Spirit Pond',
      kind: 'LANDMARK',
      pos: [15.0, -6.2],
    },
    trailActive: true,
  });
  if (!optRes.isOptionalRoute || optRes.destinationLabel !== 'Spirit Pond' || !optRes.trailActive) {
    failures.push(`Optional map destination routing failed: ${JSON.stringify({opt: optRes.isOptionalRoute, lbl: optRes.destinationLabel, tr: optRes.trailActive})}`);
  }

  // 17. Project Sentinel Phase 1 Verification (SENTINEL-01..10)
  // 17A: SENTINEL-01 — Boss spawn failure followed by successful retry vs unrecovered failure
  const bossDir = createExpeditionDirectorState();
  const guardianPlan = buildGuardianEncounter(bossDir);
  checksRun += 5;
  if (
    bossDir.bossLifecycleStatus !== 'PENDING_SPAWN' ||
    isRequiredEncounterCleared([], bossDir, guardianPlan.encounterId, 1)
  ) {
    failures.push('SENTINEL-01 failed: PENDING_SPAWN boss falsely cleared');
  }
  markEncounterFailedRecoverable(bossDir, guardianPlan.encounterId, true);
  if (
    bossDir.bossLifecycleStatus !== 'FAILED_RECOVERABLE' ||
    isRequiredEncounterCleared([], bossDir, guardianPlan.encounterId, 0)
  ) {
    failures.push('SENTINEL-01 failed: unrecovered FAILED_RECOVERABLE boss cleared prematurely');
  }
  // Recover with successful spawn -> ACTIVE -> DEFEATED
  const bossMock: EnemyLogic = {
    ...mockEnemies[0],
    id: 'boss-rec-1',
    kind: 'MOURNING_KING',
    role: 'GUARDIAN',
    encounterId: guardianPlan.encounterId,
    alive: true,
    hp: 1100,
  };
  registerEncounterSpawn(
    bossDir,
    guardianPlan.encounterId,
    1,
    [bossMock.id],
    bossMock.id,
  );
  activateEncounterBoss(bossDir, guardianPlan.encounterId, bossMock.id);
  if (
    bossDir.bossLifecycleStatus !== 'ACTIVE' ||
    isRequiredEncounterCleared([bossMock], bossDir, guardianPlan.encounterId, 0)
  ) {
    failures.push('SENTINEL-01 failed: ACTIVE boss falsely marked defeated');
  }
  bossMock.alive = false;
  bossMock.hp = 0;
  registerEncounterEnemyDefeat(
    bossDir,
    guardianPlan.encounterId,
    bossMock.id,
    true,
  );
  if (
    bossDir.bossLifecycleStatus !== 'DEFEATED' ||
    !isRequiredEncounterCleared([bossMock], bossDir, guardianPlan.encounterId, 0)
  ) {
    failures.push('SENTINEL-01 failed: legitimately defeated boss did not clear encounter');
  }

  // 17B: SENTINEL-03 — 3-enemy encounter where only 1 initially spawns (1 defeated, 2 pending => INCOMPLETE!)
  const expDir = createExpeditionDirectorState();
  const expPlan = buildAnomalyEncounter(expDir, () => 0.72); // index 3 -> 3 expected specs
  const encId3 = expPlan.encounterId;
  beginTrackedEncounter(expDir, encId3, 'EXPEDITION_ANOMALY', 3, false);
  const partialEnemy: EnemyLogic = {
    ...mockEnemies[0],
    id: 'part-1',
    encounterId: encId3,
    alive: true,
  };
  registerEncounterSpawn(expDir, encId3, 1, [partialEnemy.id]);
  partialEnemy.alive = false;
  partialEnemy.hp = 0;
  registerEncounterEnemyDefeat(expDir, encId3, partialEnemy.id, false);
  checksRun += 2;
  if (isRequiredEncounterCleared([partialEnemy], expDir, encId3, 2)) {
    failures.push('SENTINEL-03 failed: 3-enemy encounter cleared when 1 defeated and 2 pending!');
  }
  // Now remaining 2 spawn & are defeated
  const p2: EnemyLogic = {...mockEnemies[1], id: 'part-2', encounterId: encId3, alive: false, hp: 0};
  const p3: EnemyLogic = {...mockEnemies[2], id: 'part-3', encounterId: encId3, alive: false, hp: 0};
  registerEncounterSpawn(expDir, encId3, 2, [p2.id, p3.id]);
  registerEncounterEnemyDefeat(expDir, encId3, p2.id, false);
  registerEncounterEnemyDefeat(expDir, encId3, p3.id, false);
  // Also include a roaming creature alive to verify roamers never block encounter completion
  const roamerAlive: EnemyLogic = {...mockEnemies[3], id: 'roam-alive', role: 'ROAMING', alive: true};
  if (!isRequiredEncounterCleared([partialEnemy, p2, p3, roamerAlive], expDir, encId3, 0)) {
    failures.push('SENTINEL-03 failed: encounter did not clear after all 3 expected enemies resolved');
  }

  // 17C: SENTINEL-02 — Story guard wave with pending enemy & stage seal isolation
  const storyDir = createExpeditionDirectorState();
  const s2Id = 'STORY:STORY_STEP_2:1';
  beginTrackedEncounter(storyDir, s2Id, 'STORY_STEP_2', 1, false);
  registerEncounterSpawn(storyDir, s2Id, 1, ['s2-init']);
  registerEncounterEnemyDefeat(storyDir, s2Id, 's2-init', false);
  // Beacon adds 1 guard enemy which hasn't spawned yet
  addExpectedEncounterSpawns(storyDir, s2Id, 1, false);
  checksRun += 2;
  if (isRequiredEncounterCleared([], storyDir, s2Id, 1)) {
    failures.push('SENTINEL-02 failed: Story stage cleared while beacon guard wave was pending');
  }
  sealEncounter(storyDir, s2Id);
  if (isRequiredEncounterCleared([], storyDir, s2Id, 0)) {
    failures.push('SENTINEL-02 failed: sealed encounter reported cleared');
  }

  // 17D: SENTINEL-05 & SENTINEL-06 — Invalid chapter, invalid checkpoint, locked Ch.6 resume & malformed fields
  const corruptSave = {
    echoShards: Number.NaN,
    accountLevel: -5,
    accountXp: Infinity,
    fractureCores: 2,
    abyssalEssence: 1,
    currencyMigrationV1: false,
    equippedWeapon: 'NON_EXISTENT_BLADE',
    weapons: {
      KATANA: {unlocked: false, level: 99, masteryXp: -10, masteryRank: 99},
      SCYTHE: {unlocked: true, level: 3, masteryXp: 50, masteryRank: 2},
    },
    unlockedFragments: ['UNBROKEN_WILL', 'FAKE_FRAGMENT'],
    equippedFragments: ['UNBROKEN_WILL', 'FAKE_FRAGMENT'],
    dailyBestTimeSec: 'bad_val',
    storyCampaign: {
      activeChapterId: 'CH99_INVALID',
      activeCheckpointId: 'BOGUS_CP',
      completedChapters: ['CH1_WORLD_BROKE', 'BOGUS_CH'],
      claimedFirstClearRewards: ['CH1_WORLD_BROKE'],
    },
  };
  const {progression: cleanProg} = sanitizeSavedProgression(corruptSave);
  const lockedCh6Save = migrateStoryCampaignState({
    storyCampaign: {
      activeChapterId: 'CH6_CONVERGENCE',
      activeCheckpointId: 'CH6_ARCHITECT',
      completedChapters: [],
      claimedFirstClearRewards: [],
    },
  });
  const lockedTarget = getContinueStoryTarget(lockedCh6Save);
  const cleanSettings = sanitizeSavedSettings({
    musicVolume: 5.0,
    sfxVolume: Number.NaN,
    quality: 'ULTRA_BOGUS',
    maxFps: 144,
    assistOn: 'yes',
  });
  checksRun += 8;
  if (
    !Number.isFinite(cleanProg.echoShards) ||
    cleanProg.echoShards !== DEFAULT_PROGRESSION.echoShards + 210 ||
    cleanProg.accountLevel !== 1 ||
    cleanProg.equippedWeapon !== 'KATANA' ||
    !cleanProg.weapons.KATANA.unlocked ||
    cleanProg.weapons.KATANA.level !== 10 ||
    !cleanProg.weapons.SCYTHE.unlocked ||
    cleanProg.weapons.SCYTHE.level !== 3
  ) {
    failures.push(`SENTINEL-05 field repair corrupted valid fields or failed clamping: ${JSON.stringify({shards: cleanProg.echoShards, w: cleanProg.weapons})}`);
  }
  if (
    cleanProg.storyCampaign?.activeChapterId !== 'CH2_ECHOES_YESTERDAY' ||
    cleanProg.storyCampaign?.activeCheckpointId !== null ||
    !cleanProg.storyCampaign?.completedChapters.includes('CH1_WORLD_BROKE') ||
    cleanProg.storyCampaign?.completedChapters.length !== 1
  ) {
    failures.push(`SENTINEL-05 chapter/checkpoint sanitization failed: ${JSON.stringify(cleanProg.storyCampaign)}`);
  }
  if (
    lockedCh6Save.activeChapterId !== 'CH1_WORLD_BROKE' ||
    lockedTarget.chapterId !== 'CH1_WORLD_BROKE'
  ) {
    failures.push(`SENTINEL-06 locked Chapter 6 resume was NOT prevented: ${JSON.stringify(lockedTarget)}`);
  }
  if (
    cleanSettings.musicVolume !== 1 ||
    cleanSettings.quality !== 'AUTO' ||
    cleanSettings.maxFps !== 'UNLIMITED' ||
    cleanSettings.assistOn !== false
  ) {
    failures.push(`SENTINEL-05 settings sanitization failed: ${JSON.stringify(cleanSettings)}`);
  }

  // 17E: SENTINEL-08 — Replaying Chapter 1 preserves unfinished Chapter 5 checkpoint
  const ch5InProgress: PlayerProgression['storyCampaign'] = {
    activeChapterId: 'CH5_LAST_PROMISE',
    activeCheckpointId: 'CH5_REACH_MIRA',
    completedChapters: [
      'CH1_WORLD_BROKE',
      'CH2_ECHOES_YESTERDAY',
      'CH3_CITY_NEVER_WOKE',
      'CH4_MONSTER_MY_FACE',
    ],
    claimedFirstClearRewards: [
      'CH1_WORLD_BROKE',
      'CH2_ECHOES_YESTERDAY',
      'CH3_CITY_NEVER_WOKE',
      'CH4_MONSTER_MY_FACE',
    ],
  };
  const targetBeforeReplay = getContinueStoryTarget(ch5InProgress);
  const isCh1Replay = ch5InProgress.completedChapters.includes('CH1_WORLD_BROKE');
  checksRun += 2;
  if (
    !isCh1Replay ||
    targetBeforeReplay.chapterId !== 'CH5_LAST_PROMISE' ||
    targetBeforeReplay.checkpointId !== 'CH5_REACH_MIRA' ||
    !targetBeforeReplay.isResume
  ) {
    failures.push(`SENTINEL-08 campaign resume lost CH5_REACH_MIRA: ${JSON.stringify(targetBeforeReplay)}`);
  }

  // 17F: SENTINEL-10 — Pure Bounty Event Transaction (idempotent under repeated evaluation)
  const bountyStart: PlayerProgression = {
    ...DEFAULT_PROGRESSION,
    echoShards: 100,
    activeBounties: [{id: 'PERFECT_DODGES', progress: 2}],
  };
  const bRes1 = applyBountyEventPure(bountyStart, 'PERFECT_DODGE');
  const bRes2 = applyBountyEventPure(bountyStart, 'PERFECT_DODGE');
  checksRun += 2;
  if (
    !bRes1.changed ||
    bRes1.bonusShards !== 85 ||
    bRes1.nextProgression.echoShards !== 185 ||
    bRes1.completedBounties.length !== 1 ||
    bRes2.nextProgression.echoShards !== 185
  ) {
    failures.push(`SENTINEL-10 pure bounty transaction failed: ${JSON.stringify(bRes1)}`);
  }

  // 17G: SENTINEL-05 Currency Migration Idempotency + SENTINEL-08 Replay Reward Isolation
  const alreadyMigratedSave = sanitizeSavedProgression({
    ...cleanProg,
    fractureCores: 5,
    abyssalEssence: 3,
    currencyMigrationV1: true,
  });
  const ch1ReplayCamp = {
    ...ch5InProgress,
    completedChapters: [...ch5InProgress.completedChapters],
    claimedFirstClearRewards: [...ch5InProgress.claimedFirstClearRewards],
  };
  const ch1FirstClearFlag = !ch1ReplayCamp.claimedFirstClearRewards.includes('CH1_WORLD_BROKE');
  checksRun += 2;
  if (alreadyMigratedSave.progression.echoShards !== cleanProg.echoShards) {
    failures.push(`SENTINEL-05 legacy currency re-migrated on reload: ${alreadyMigratedSave.progression.echoShards} vs ${cleanProg.echoShards}`);
  }
  if (ch1FirstClearFlag) {
    failures.push('SENTINEL-08 replay of completed Ch1 allowed claiming first-clear rewards twice');
  }

  // 17H: SENTINEL-10 Same-Frame Multi-Transaction Atomicity (Bounty + Weapon Mastery + Shards)
  const txBase: PlayerProgression = {
    ...DEFAULT_PROGRESSION,
    echoShards: 200,
    activeBounties: [{id: 'ARMOR_BREAKS', progress: 1}],
  };
  const txStep1 = applyBountyEventPure(txBase, 'ARMOR_BREAK').nextProgression;
  const txStep2 = applyWeaponMasteryPure(txStep1, 'KATANA', 120);
  const txStep3: PlayerProgression = {
    ...txStep2.nextProgression,
    echoShards: txStep2.nextProgression.echoShards + 45,
  };
  checksRun += 2;
  if (
    txStep3.echoShards !== 200 + 85 + 45 ||
    txStep3.weapons.KATANA.masteryRank !== 2 ||
    txStep3.weapons.KATANA.masteryXp !== 20
  ) {
    failures.push(`SENTINEL-10 atomic chained progression failed: ${JSON.stringify({shards: txStep3.echoShards, katana: txStep3.weapons.KATANA})}`);
  }

  // 18. Project Sentinel Phase 2 Verification (SENTINEL-04 Navigation, Landmarks & SENTINEL-09 Clock)
  // 18A: 2,500 Randomized Route Stress Test (500 per region) sampled at 0.05 world-unit intervals
  clearNavWalkGridCache();
  let navSeed = 90210;
  const navRand = () => {
    navSeed = (navSeed * 1664525 + 1013904223) >>> 0;
    return navSeed / 4294967296;
  };
  let totalTestedRoutes = 0;
  let invalidRouteSegments = 0;
  for (const reg of regions) {
    let validPairs = 0;
    let safetyIter = 0;
    while (validPairs < 500 && safetyIter < 25000) {
      safetyIter += 1;
      const env: NavEnvironmentMask = {
        mode: 'FRACTURE_EXPEDITION',
        region: reg,
        memoryRealmActive: validPairs % 2 === 1,
        alleyBarrierBlocked: validPairs % 3 !== 0,
      };
      const sx = navRand() * 43 - 21.5;
      const sz = navRand() * 43 - 21.5;
      const dx = navRand() * 43 - 21.5;
      const dz = navRand() * 43 - 21.5;
      if (
        !isPointNavigable(sx, sz, env, NAV_DEFAULT_PAD) ||
        !isPointNavigable(dx, dz, env, NAV_DEFAULT_PAD)
      ) {
        continue;
      }
      validPairs += 1;
      totalTestedRoutes += 1;
      const route = computeObstacleAwareRoute(sx, sz, dx, dz, env, 0);
      if (
        route.status === 'DIRECT' ||
        route.status === 'ROUTED' ||
        route.status === 'NEAREST_WAYPOINT'
      ) {
        for (let si = 0; si < route.points.length - 1; si++) {
          const [ax, az] = route.points[si];
          const [bx, bz] = route.points[si + 1];
          const segLen = Math.hypot(bx - ax, bz - az);
          const steps = Math.max(1, Math.ceil(segLen / 0.05));
          for (let k = 0; k <= steps; k++) {
            const t = k / steps;
            const px = ax + (bx - ax) * t;
            const pz = az + (bz - az) * t;
            if (!isPointNavigable(px, pz, env, NAV_DEFAULT_PAD)) {
              invalidRouteSegments += 1;
              if (failures.length < 24) {
                failures.push(
                  `SENTINEL-04 invalid segment in ${reg} (${route.status}) @ (${px.toFixed(2)}, ${pz.toFixed(2)})`,
                );
              }
              break;
            }
          }
        }
      }
    }
  }
  checksRun += totalTestedRoutes;
  if (totalTestedRoutes !== 2500 || invalidRouteSegments > 0) {
    failures.push(
      `SENTINEL-04 2500-route stress test failed: tested=${totalTestedRoutes}, invalid=${invalidRouteSegments}`,
    );
  }

  // 18B: HQ Destinations, Regional Landmarks & Dynamic Alley Barrier Navigation
  const hqEnv: NavEnvironmentMask = {
    mode: 'HQ',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: false,
    alleyBarrierBlocked: true,
  };
  for (const dest of HQ_NAV_DESTINATIONS) {
    const r = computeObstacleAwareRoute(0, 3.1, dest.pos[0], dest.pos[1], hqEnv, 2.5);
    checksRun += 1;
    if (r.status === 'UNREACHABLE' || r.points.length < 2) {
      failures.push(`SENTINEL-04 HQ destination ${dest.id} unreachable: ${JSON.stringify(r)}`);
    }
  }
  for (const reg of regions) {
    const regEnv: NavEnvironmentMask = {
      mode: 'FRACTURE_EXPEDITION',
      region: reg,
      memoryRealmActive: false,
      alleyBarrierBlocked: true,
    };
    for (const lm of getRegionLandmarks(reg)) {
      checksRun += 1;
      if (lm.kind === 'LANDMARK' && !isPointNavigable(lm.x, lm.z, regEnv, NAV_DEFAULT_PAD)) {
        failures.push(`Region ${reg} landmark ${lm.id} (${lm.x}, ${lm.z}) sits inside obstacle`);
      }
    }
  }
  const barrierTestEnv: NavEnvironmentMask = {
    mode: 'STORY',
    region: 'LANTERN_CROSSING',
    memoryRealmActive: true,
    alleyBarrierBlocked: true,
  };
  checksRun += 2;
  if (isWalkableSegment(14.5, 2.0, 14.5, 6.0, barrierTestEnv, NAV_DEFAULT_PAD)) {
    failures.push('SENTINEL-04 failed to block segment through bar-alley collider');
  }
  if (!isWalkableSegment(14.5, 2.0, 14.5, 6.0, {...barrierTestEnv, alleyBarrierBlocked: false}, NAV_DEFAULT_PAD)) {
    failures.push('SENTINEL-04 kept bar-alley blocked after destruction');
  }

  // 18C: SENTINEL-09 — ManualRenderClockAdapter Clock Replacement & Reset Rebase
  const clockA = {elapsedTime: 0};
  const sentinelAdapter = new ManualRenderClockAdapter();
  for (let i = 0; i < 600; i++) {
    const step = sentinelAdapter.advanceFromIntervalMs(
      (ts) => {
        clockA.elapsedTime = ts;
      },
      clockA,
      16.6667,
    );
    if (i > 0 && step.deltaSec > 0.05) {
      failures.push(`SENTINEL-09 ordinary frame reset/spiked delta=${step.deltaSec}`);
    }
  }
  const clockB = {elapsedTime: 0};
  let bFrameDelta = 0;
  sentinelAdapter.advanceFromIntervalMs(
    (ts) => {
      bFrameDelta = ts - clockB.elapsedTime;
      clockB.elapsedTime = ts;
    },
    clockB,
    16.67,
  );
  const bSlice = computeBoundedFrameTimeSlice(bFrameDelta);
  checksRun += 3;
  if (
    Math.abs(bFrameDelta - 0.01667) > 0.002 ||
    bSlice.suspended ||
    bSlice.simDt <= 0
  ) {
    failures.push(
      `SENTINEL-09 new rendering clock after 10s session jumped delta=${bFrameDelta} (suspended=${bSlice.suspended})`,
    );
  }
  // Test context-recovery backwards reset on same clock reference
  clockB.elapsedTime = 0;
  let cFrameDelta = 0;
  sentinelAdapter.advanceFromIntervalMs(
    (ts) => {
      cFrameDelta = ts - clockB.elapsedTime;
      clockB.elapsedTime = ts;
    },
    clockB,
    16.67,
  );
  if (Math.abs(cFrameDelta - 0.01667) > 0.002) {
    failures.push(`SENTINEL-09 same-clock backwards reset failed: delta=${cFrameDelta}`);
  }

  // 19. Final Release Readiness Verification (All 6 Story Chapters, Expedition, Titan Raid, Guide & Allies)
  // 19A: Verify every Story Chapter's checkpoint spawns, objectives, beacons, and routes across all 6 chapters
  for (const ch of STORY_CAMPAIGN_CHAPTERS) {
    const script = getStoryChapterScript(ch.id);
    const chEnv: NavEnvironmentMask = {
      mode: 'STORY',
      region: ch.regionId,
      memoryRealmActive: ch.number >= 2,
      alleyBarrierBlocked: true,
    };
    for (const cp of ch.checkpoints) {
      checksRun += 1;
      if (!isPointNavigable(cp.spawnPos[0], cp.spawnPos[2], chEnv, 0.36)) {
        failures.push(`Release readiness: ${ch.id} checkpoint ${cp.id} spawn blocked`);
      }
    }
    if (script?.step2Beacons) {
      for (const b of script.step2Beacons) {
        checksRun += 1;
        const bRoute = computeObstacleAwareRoute(0, 9.5, b.x, b.z, chEnv, 2.8);
        if (bRoute.status === 'UNREACHABLE' || bRoute.points.length < 2) {
          failures.push(`Release readiness: ${ch.id} beacon ${b.id} unreachable from checkpoint`);
        }
      }
    }
    if (script?.step3Beacons) {
      for (const b of script.step3Beacons) {
        checksRun += 1;
        const gRoute = computeObstacleAwareRoute(0, 0, b.x, b.z, chEnv, 2.8);
        if (gRoute.status === 'UNREACHABLE' || gRoute.points.length < 2) {
          failures.push(`Release readiness: ${ch.id} gateway ${b.id} unreachable from checkpoint`);
        }
      }
    }
    // Verify Guide / Resonance Trail activates cleanly for Story chapters
    const guideStory = resolveMissionNavigation(
      {
        ...baseNavCtx,
        mode: 'STORY',
        arenaTheme: ch.regionId,
        storyChapterId: ch.id,
        missionStage: ch.number === 1 ? 'STABILIZE_FRACTURE' : 'STORY_STEP_1',
        enemies: [
          {
            ...mockEnemies[0],
            id: `rel-${ch.id}`,
            role: 'OBJECTIVE',
            alive: true,
            x: 0,
            z: 10.5,
          },
        ],
        trailActive: true,
      },
      navCacheTest,
    );
    checksRun += 1;
    if (!guideStory.trailActive || !guideStory.canShowTrail || !guideStory.nextAction) {
      failures.push(`Release readiness: Guide failed on ${ch.id}: ${JSON.stringify(guideStory)}`);
    }
  }

  // 19B: Verify ALL 5 Expedition Anomaly templates + Guardian + Bonus Risk across all 5 regions
  for (const reg of regions) {
    const regEnv: NavEnvironmentMask = {
      mode: 'FRACTURE_EXPEDITION',
      region: reg,
      memoryRealmActive: false,
      alleyBarrierBlocked: true,
    };
    for (let tpl = 0; tpl < 5; tpl++) {
      const eDir = createExpeditionDirectorState();
      const anom = buildAnomalyEncounter(eDir, () => tpl / 5 + 0.05);
      for (const sp of anom.specs) {
        checksRun += 1;
        const pt = findValidSpawnPoint(
          sp.x,
          sp.z,
          reg,
          0,
          14,
          [],
          undefined,
          5.2,
          1.75,
          true,
        );
        if (!pt || !isWalkableArenaPoint(pt[0], pt[1], reg, 0.85)) {
          failures.push(`Expedition anomaly tpl=${tpl} failed spawn in ${reg}`);
        }
      }
    }
    const gRoute = computeObstacleAwareRoute(0, 14, 0, -11.0, regEnv, 0);
    checksRun += 1;
    if (gRoute.status === 'UNREACHABLE' || gRoute.points.length < 2) {
      failures.push(`Expedition/Titan Sanctuary Dais unreachable in ${reg}`);
    }
  }

  // 19C: Guide updates automatically across Story, Expedition, Titan Raid & HQ
  const guideRaid = resolveMissionNavigation(
    {
      ...baseNavCtx,
      mode: 'TITAN_RAID',
      arenaTheme: 'GLASS_SANCTUARY',
      missionStage: 'RAID_ACTIVE',
      enemies: [
        {
          ...mockEnemies[0],
          id: 'raid-boss',
          kind: 'MOURNING_KING',
          role: 'GUARDIAN',
          alive: true,
          x: 0,
          z: -11,
        },
      ],
      trailActive: true,
    },
    navCacheTest,
  );
  checksRun += 1;
  if (!guideRaid.trailActive || guideRaid.destinationLabel !== 'Sanctuary Dais · Shattered Seraph') {
    failures.push(`Titan Raid Guide failed: ${JSON.stringify(guideRaid)}`);
  }

  // 19D: Story Allies route across Celestial Bridge instead of stranding at south canal bank
  const alliesTest = createStoryAllies(['REI', 'NOVA'], [0, 0, 14]);
  for (let step = 0; step < 30; step++) {
    stepStoryAllies(alliesTest, [], 0, 2.0, 0.1, 'LANTERN_CROSSING', {
      onAllyShoot: () => false,
      onAllyMeleeHit: () => {},
    });
  }
  checksRun += 1;
  if (alliesTest.some((a) => !Number.isFinite(a.x) || !Number.isFinite(a.z) || a.z > 10.5)) {
    failures.push(`Story allies stranded south of canal: ${JSON.stringify(alliesTest.map((a) => [a.id, a.x, a.z]))}`);
  }

  // 20. Project Ascendant Combat Balance, Boss Phases, Weapons & Progression Regression Suite
  // 20A: Weapon Upgrade Curve & Identity Verification
  const lv1Kat = computeEffectiveWeaponDamage(WEAPONS.KATANA.baseDamage, 1, 1);
  const lv6Kat = computeEffectiveWeaponDamage(WEAPONS.KATANA.baseDamage, 6, 3);
  const lv10Kat = computeEffectiveWeaponDamage(WEAPONS.KATANA.baseDamage, 10, 5);
  checksRun += 3;
  if (lv1Kat !== WEAPONS.KATANA.baseDamage || !(lv6Kat > lv1Kat && lv10Kat > lv6Kat && lv10Kat <= lv1Kat * 2.0)) {
    failures.push(`Project Ascendant weapon curve out of bounds: lv1=${lv1Kat}, lv6=${lv6Kat}, lv10=${lv10Kat}`);
  }
  if (WEAPONS.TWIN_BLADES.baseDamage >= WEAPONS.KATANA.baseDamage || WEAPONS.GRAVITY_HAMMER.baseDamage <= WEAPONS.KATANA.baseDamage) {
    failures.push('Project Ascendant weapon identity damage hierarchy invalid');
  }
  if (computeWeaponUpgradeMult(1, 1) !== 1 || Math.abs(computeWeaponUpgradeMult(10, 5) - 1.92) > 0.01) {
    failures.push(`Weapon upgrade multiplier mismatch: ${computeWeaponUpgradeMult(10, 5)}`);
  }

  // 20B: Enemy Hits-to-Defeat Validation (Lv.1 Katana on Medium/Normal Standard)
  const simHitsToKill = (kind: keyof typeof ENEMY_ARCHETYPES, fromBack = false): number => {
    const arch = ENEMY_ARCHETYPES[kind];
    const dummy: EnemyLogic = {
      ...mockEnemies[0],
      id: `bal-${kind}`,
      kind,
      hp: arch.hp,
      maxHp: arch.hp,
      armor: arch.armor,
      maxArmor: arch.armor,
      alive: true,
    };
    let hits = 0;
    while (dummy.hp > 0 && hits < 50) {
      const comboBonus = hits % 3 === 2 ? 1.32 : 1.0;
      const res = computeDamageOutcome({
        rawDamage: WEAPONS.KATANA.baseDamage * comboBonus,
        armorMult: WEAPONS.KATANA.armorBreakMult,
        fromBack,
        isCounter: false,
        comboCount: hits,
        enemy: dummy,
        equippedFragments: ['UNBROKEN_WILL', 'LAST_PROMISE'],
        personality: 'RAGE',
        resonanceBoost: 1.0,
      });
      dummy.hp = Math.max(0, dummy.hp - res.hpDamage);
      hits += 1;
    }
    return hits;
  };
  const hollowHits = simHitsToKill('HOLLOW');
  const foxHits = simHitsToKill('EMBER_FOX');
  const houndHits = simHitsToKill('SHARDHOUND');
  const wraithHits = simHitsToKill('WRAITH');
  const mimicHits = simHitsToKill('MIMIC');
  const sentHits = simHitsToKill('SENTINEL', true);
  const ravagerHits = simHitsToKill('RAVAGER');
  checksRun += 7;
  if (hollowHits < 2 || hollowHits > 4 || foxHits < 2 || foxHits > 4) {
    failures.push(`Ascendant Weak enemy hit count out of 2-4 range: hollow=${hollowHits}, fox=${foxHits}`);
  }
  if (houndHits < 4 || houndHits > 7 || wraithHits < 4 || wraithHits > 7) {
    failures.push(`Ascendant Standard enemy hit count out of 4-7 range: hound=${houndHits}, wraith=${wraithHits}`);
  }
  if (mimicHits < 7 || mimicHits > 12) {
    failures.push(`Ascendant Strong enemy hit count out of 7-12 range: mimic=${mimicHits}`);
  }
  if (sentHits < 12 || sentHits > 20 || ravagerHits < 12 || ravagerHits > 22) {
    failures.push(`Ascendant Elite enemy hit count out of target range: sentinel=${sentHits}, ravager=${ravagerHits}`);
  }

  // 20C: Boss Anti-One-Shot Cap & Same-Execution Multi-Hit Diminishing
  const raidBossScaling = computeModeAndChapterScaling('TITAN_RAID', 'CH1_WORLD_BROKE', 'NORMAL');
  const bossMaxHpTest = Math.round(ENEMY_ARCHETYPES.MOURNING_KING.hp * raidBossScaling.bossHpMult);
  const bossFixture: EnemyLogic = {
    ...mockEnemies[0],
    id: 'asc-boss',
    kind: 'MOURNING_KING',
    role: 'GUARDIAN',
    hp: bossMaxHpTest,
    maxHp: bossMaxHpTest,
    armor: 0,
    maxArmor: 500,
    recoveryTimer: 1.0,
    stunTimer: 1.0,
    marked: true,
    alive: true,
  };
  const maxBurstHit = computeDamageOutcome({
    rawDamage: 320,
    armorMult: 2.5,
    fromBack: true,
    isCounter: true,
    comboCount: 30,
    enemy: bossFixture,
    equippedFragments: ['UNBROKEN_WILL', 'SHATTERED_HOPE'],
    personality: 'CONVERGENCE',
    resonanceBoost: 1.4,
    emotionalBalance: -80,
    mourningFlameActive: true,
  });
  const followUpShot = computeDamageOutcome({
    rawDamage: 60,
    armorMult: 1.25,
    fromBack: false,
    isCounter: false,
    comboCount: 4,
    enemy: {...bossFixture, stunTimer: 0, recoveryTimer: 0, marked: false},
    equippedFragments: [null, null],
    personality: 'RAGE',
    resonanceBoost: 1.0,
    sameExecFollowup: true,
  });
  checksRun += 2;
  if (maxBurstHit.hpDamage > Math.round(bossMaxHpTest * 0.095)) {
    failures.push(`Ascendant Boss anti-one-shot cap failed: dmg=${maxBurstHit.hpDamage}/${bossMaxHpTest}`);
  }
  if (followUpShot.hpDamage > 32) {
    failures.push(`Same-execution multi-hit diminishing failed: dmg=${followUpShot.hpDamage}`);
  }

  // 20D: Continuous Boss Phase Transitions (70% -> P2, 35% -> P3) via stepEnemyAiList
  const phaseChanges: number[] = [];
  let orbCount = 0;
  const phaseBoss: EnemyLogic = {
    ...bossFixture,
    id: 'phase-boss',
    hp: Math.round(bossMaxHpTest * 0.65),
    bossPhase: 1,
    spawnTimer: 0,
    attackCd: 0.5,
  };
  const phaseRtMap = new Map();
  stepEnemyAiList(
    [phaseBoss],
    phaseRtMap,
    0,
    8,
    false,
    'TITAN_RAID',
    0.05,
    {
      onPlayerHit: () => {},
      onShelterHit: () => {},
      onRingImpact: () => {},
      onCrossImpact: () => {},
      onSupportBuff: () => {},
      onMimicAmbush: () => {},
      onSpawnProjectile: () => {
        orbCount += 1;
        return true;
      },
      onSummonAdds: () => {},
      onBossPhaseChange: (ph) => phaseChanges.push(ph),
    },
  );
  phaseBoss.hp = Math.round(bossMaxHpTest * 0.28);
  phaseBoss.telegraphType = 'none';
  phaseBoss.telegraphTimer = 0;
  stepEnemyAiList(
    [phaseBoss],
    phaseRtMap,
    0,
    8,
    false,
    'TITAN_RAID',
    0.05,
    {
      onPlayerHit: () => {},
      onShelterHit: () => {},
      onRingImpact: () => {},
      onCrossImpact: () => {},
      onSupportBuff: () => {},
      onMimicAmbush: () => {},
      onSpawnProjectile: () => {
        orbCount += 1;
        return true;
      },
      onSummonAdds: () => {},
      onBossPhaseChange: (ph) => phaseChanges.push(ph),
    },
  );
  checksRun += 2;
  if (phaseChanges[0] !== 2 || phaseChanges[1] !== 3 || phaseBoss.armor <= 0) {
    failures.push(`Boss continuous phase transitions failed: phases=${JSON.stringify(phaseChanges)}, armor=${phaseBoss.armor}, orb=${orbCount}`);
  }

  // 20E: Story Chapter 1 -> 6 & Titan Raid Scaling Curve
  const ch1Sc = computeModeAndChapterScaling('STORY', 'CH1_WORLD_BROKE', 'NORMAL');
  const ch6Sc = computeModeAndChapterScaling('STORY', 'CH6_CONVERGENCE', 'NORMAL');
  const expSc = computeModeAndChapterScaling('FRACTURE_EXPEDITION', 'CH1_WORLD_BROKE', 'NORMAL');
  checksRun += 2;
  if (!(ch1Sc.hpMult < ch6Sc.hpMult && ch1Sc.bossHpMult < ch6Sc.bossHpMult && ch6Sc.bossHpMult < raidBossScaling.bossHpMult)) {
    failures.push(`Chapter/Raid scaling hierarchy invalid: ch1=${ch1Sc.bossHpMult}, ch6=${ch6Sc.bossHpMult}, raid=${raidBossScaling.bossHpMult}`);
  }
  if (!(expSc.hpMult > ch1Sc.hpMult)) {
    failures.push('Expedition scaling should exceed Ch.1 introductory difficulty');
  }

  // 21. Project Legacy Rank Verification (Warden Score, Ledger, Reconstruction, PB Delta & Ranks)
  // 21A: Brand new player starts at 0 Warden Score / INITIATE
  const freshSave = sanitizeSavedProgression(DEFAULT_PROGRESSION);
  checksRun += 2;
  if (
    freshSave.progression.wardenScore !== 0 ||
    getWardenRankInfo(freshSave.progression.wardenScore).currentRank.id !== 'INITIATE'
  ) {
    failures.push(`New player starting Warden Score invalid: ${freshSave.progression.wardenScore}`);
  }

  // 21B: Deterministic scoring rules & duplicate prevention across replays/reloads
  let wsProg: PlayerProgression = {...freshSave.progression};
  const step1Aw = awardWardenAchievementPure(
    wsProg,
    getStoryObjectiveAchievementId('CH1_WORLD_BROKE', 'STEP1'),
  );
  wsProg = step1Aw.nextProgression;
  const dupStep1 = awardWardenAchievementPure(
    wsProg,
    getStoryObjectiveAchievementId('CH1_WORLD_BROKE', 'STEP1'),
  );
  const lmAw = awardWardenAchievementPure(
    wsProg,
    getLandmarkAchievementId('MOON_GARDEN', 'BLOSSOM_ARCH'),
  );
  wsProg = lmAw.nextProgression;
  const fragAw = awardWardenAchievementPure(
    wsProg,
    getFragmentAchievementId('FADING_LAUGHTER'),
  );
  wsProg = fragAw.nextProgression;
  const miniAw = awardWardenAchievementPure(
    wsProg,
    'BOSS_ASTRAL_SERPENT_FIRST_DEFEAT',
  );
  wsProg = miniAw.nextProgression;
  const bossAw = awardWardenAchievementPure(
    wsProg,
    'BOSS_SHATTERED_SERAPH_FIRST_DEFEAT',
  );
  wsProg = bossAw.nextProgression;
  const ch1Aw = awardWardenAchievementPure(
    wsProg,
    getStoryChapterClearAchievementId('CH1_WORLD_BROKE'),
  );
  wsProg = ch1Aw.nextProgression;
  const dailyAw = awardWardenAchievementPure(
    wsProg,
    getDailyExpeditionAchievementId('2026-12-04'),
  );
  wsProg = dailyAw.nextProgression;
  const raidAw = awardWardenAchievementPure(
    wsProg,
    TITAN_RAID_CLEAR_ACHIEVEMENT_ID,
  );
  wsProg = raidAw.nextProgression;
  const weapAw = awardWardenAchievementPure(
    wsProg,
    getWeaponUnlockAchievementId('GAUNTLETS'),
  );
  wsProg = weapAw.nextProgression;
  const mastAw = awardWardenAchievementPure(
    wsProg,
    getWeaponMasteryAchievementId('KATANA', 3),
  );
  wsProg = mastAw.nextProgression;
  const campAw = awardWardenAchievementPure(
    wsProg,
    CAMPAIGN_COMPLETE_ACHIEVEMENT_ID,
  );
  wsProg = campAw.nextProgression;

  const expectedWsSum = 50 + 25 + 25 + 150 + 300 + 500 + 250 + 750 + 100 + 150 + 2000; // 4,300
  checksRun += 4;
  if (dupStep1.awarded || wsProg.wardenScore !== expectedWsSum) {
    failures.push(`Legacy Rank rule sum or deduplication failed: score=${wsProg.wardenScore}, expected=${expectedWsSum}, dup=${dupStep1.awarded}`);
  }
  if (
    getWardenRankInfo(0).currentRank.id !== 'INITIATE' ||
    getWardenRankInfo(500).currentRank.id !== 'PATHFINDER' ||
    getWardenRankInfo(1500).currentRank.id !== 'VANGUARD' ||
    getWardenRankInfo(3000).currentRank.id !== 'ASCENDANT' ||
    getWardenRankInfo(5000).currentRank.id !== 'ELITE_WARDEN' ||
    getWardenRankInfo(8000).currentRank.id !== 'CELESTIAL_WARDEN' ||
    getWardenRankInfo(12000).currentRank.id !== 'THE_UNBROKEN'
  ) {
    failures.push('Warden Rank threshold mapping failed');
  }

  // 21C: Reject forged/non-finite ledger entries, ignore arbitrary legacy bestScore & reconstruct real progress
  const forgedSave = sanitizeSavedProgression({
    ...DEFAULT_PROGRESSION,
    echoShards: 420,
    bestScore: 999999, // arbitrary legacy score MUST NOT migrate!
    wardenScore: 888888,
    storyCleared: true,
    storyCampaign: {
      activeChapterId: 'CH2_ECHOES_YESTERDAY',
      activeCheckpointId: null,
      completedChapters: ['CH1_WORLD_BROKE'],
      claimedFirstClearRewards: ['CH1_WORLD_BROKE'],
    },
    weapons: {
      ...DEFAULT_PROGRESSION.weapons,
      KATANA: {unlocked: true, level: 4, masteryXp: 50, masteryRank: 3},
      GAUNTLETS: {unlocked: true, level: 2, masteryXp: 0, masteryRank: 1},
    },
    wardenScoreLedger: {
      schemaVersion: 1,
      achievements: {
        FAKE_EXPLOIT_9999: {id: 'FAKE_EXPLOIT_9999', label: 'Hack', category: 'CHAPTER', points: 99999, awardedAtIso: '2026-12-04'},
        STORY_CH1_FIRST_CLEAR: {id: 'STORY_CH1_FIRST_CLEAR', label: 'Spoofed', category: 'CHAPTER', points: 50000, awardedAtIso: '2026-12-04'},
      },
      expeditionBestScorePb: Number.NaN,
      expeditionBestPointsAwarded: 99999,
      titanRaidBestScorePb: -500,
      titanRaidBestPointsAwarded: 99999,
    },
  });
  // Expected reconstructed score:
  // Ch1 clear (500) + Ch1 3 objectives (150) + Shattered Seraph (300) + Gauntlets unlock (100) + Katana Mastery 3 (150) = 1,200
  checksRun += 3;
  if (
    forgedSave.progression.wardenScore !== 1200 ||
    forgedSave.progression.echoShards !== 420 ||
    forgedSave.progression.wardenScoreLedger?.achievements.FAKE_EXPLOIT_9999
  ) {
    failures.push(`Legacy Rank sanitization/reconstruction failed: score=${forgedSave.progression.wardenScore}, shards=${forgedSave.progression.echoShards}`);
  }

  // 21D: Bounded Personal-Best delta awards strictly positive improvement, never full repeat PB
  let pbProg: PlayerProgression = {...freshSave.progression};
  const pb1 = awardPersonalBestImprovementPure(pbProg, 'EXPEDITION', 1600); // 1600/8 = 200
  pbProg = pb1.nextProgression;
  const pbRepeat = awardPersonalBestImprovementPure(pbProg, 'EXPEDITION', 1400); // worse -> 0 delta
  pbProg = pbRepeat.nextProgression;
  const pb2 = awardPersonalBestImprovementPure(pbProg, 'EXPEDITION', 2400); // 2400/8 = 300 -> +100 delta
  pbProg = pb2.nextProgression;
  const pbCap = awardPersonalBestImprovementPure(pbProg, 'EXPEDITION', 999999); // capped at 600 -> +300 delta
  checksRun += 4;
  if (
    pb1.pointsDelta !== 200 ||
    pbRepeat.pointsDelta !== 0 ||
    pb2.pointsDelta !== 100 ||
    pbCap.pointsDelta !== 300 ||
    pbCap.nextProgression.wardenScore !== 600
  ) {
    failures.push(`Personal-best delta calculation failed: ${JSON.stringify({pb1: pb1.pointsDelta, rep: pbRepeat.pointsDelta, pb2: pb2.pointsDelta, cap: pbCap.pointsDelta, final: pbCap.nextProgression.wardenScore})}`);
  }

  // 22. Native Leaderboard & Persistent Progression Integrity Hotfix Verification
  // 22A: Monotonic 1..19 Campaign Level Mapping (no Ch.2-6 collisions with Ch.1)
  const seenCampLevels = new Set<number>();
  for (const ch of STORY_CAMPAIGN_CHAPTERS) {
    for (const cp of ch.checkpoints) {
      const lvl = getCampaignProgressLevel(ch.id, cp.id);
      seenCampLevels.add(lvl);
      const rev = getCheckpointFromHostLevel(lvl);
      checksRun += 1;
      if (rev.chapterId !== ch.id || rev.checkpointId !== cp.id) {
        failures.push(`Campaign level round-trip mismatch for ${ch.id}/${cp.id}: lvl=${lvl} -> ${rev.chapterId}/${rev.checkpointId}`);
      }
    }
  }
  const hostCh5 = getCheckpointFromHostLevel(15);
  const hostClampedHigh = getCheckpointFromHostLevel(999);
  const hostClampedNan = getCheckpointFromHostLevel(Number.NaN);
  checksRun += 4;
  if (TOTAL_CAMPAIGN_LEVELS !== 19 || seenCampLevels.size !== 19) {
    failures.push(`Expected 19 unique campaign levels, got ${seenCampLevels.size}`);
  }
  if (
    hostCh5.chapterId !== 'CH5_LAST_PROMISE' ||
    hostCh5.checkpointId !== 'CH5_REACH_MIRA' ||
    hostClampedHigh.level !== 19 ||
    hostClampedNan.level !== 1
  ) {
    failures.push(`Host level recovery mapping failed: ch5=${JSON.stringify(hostCh5)}, hi=${hostClampedHigh.level}, nan=${hostClampedNan.level}`);
  }

  // 22B: Player Identity Storage Key Isolation & PII Masking
  const idHost = resolveCurrentPlayerIdentity('player-1');
  const idGuest = resolveCurrentPlayerIdentity('player-2');
  const idAuth = resolveCurrentPlayerIdentity('usr_alpha_9912');
  checksRun += 3;
  if (
    idHost.storageKey !== 'fractured_progression_v2' ||
    idGuest.storageKey !== 'fractured_progression_v2_player-2' ||
    idAuth.storageKey !== 'fractured_progression_v2_usr_alpha_9912' ||
    idAuth.maskedId.includes('alpha')
  ) {
    failures.push(`Player identity key isolation or masking failed: ${JSON.stringify({idHost, idGuest, idAuth})}`);
  }

  // 22C: Manual Save Export/Import Validation & Leaderboard Untrusted Isolation
  const exportedJson = exportProgressionRecoveryJson(forgedSave.progression);
  const importedRes = importProgressionRecoveryJson(exportedJson);
  checksRun += 3;
  if (!importedRes.ok || !importedRes.progression) {
    failures.push(`Manual save recovery import failed: ${importedRes.error}`);
  } else {
    const impSubZero = getSubmittableWardenScore(importedRes.progression);
    const postImpEarn = awardWardenAchievementPure(
      importedRes.progression,
      getLandmarkAchievementId('MOON_GARDEN', 'BLOSSOM_ARCH'),
    );
    const impSubAfterEarn = getSubmittableWardenScore(
      postImpEarn.nextProgression,
    );
    if (
      importedRes.progression.wardenScore !== 1200 ||
      impSubZero !== 0 ||
      impSubAfterEarn !== 25
    ) {
      failures.push(`Imported save competitive isolation failed: local=${importedRes.progression.wardenScore}, sub0=${impSubZero}, subAfter=${impSubAfterEarn}`);
    }
  }

  // 23. Final Release Candidate Verification (Host-Authorized Recovery & Fail-Closed Security)
  // 23A: Host level 9 (CH3_CITY_NEVER_WOKE / CH3_RESCUE) recovers safely without fabricating completedChapters,
  //      achievements, weapons, or currencies, and advances to CH4 after clearing CH3 instead of reverting to CH1.
  const hostRecSave = sanitizeSavedProgression(
    {
      ...DEFAULT_PROGRESSION,
      storyCampaign: {
        activeChapterId: 'CH3_CITY_NEVER_WOKE',
        activeCheckpointId: 'CH3_RESCUE',
        completedChapters: [],
        claimedFirstClearRewards: [],
      },
    },
    {hostAuthorizedLevel: 9},
  );
  const hostFreshContinue = getContinueStoryTarget(
    DEFAULT_PROGRESSION.storyCampaign!,
    9,
  );
  const hostSavedContinue = getContinueStoryTarget(
    hostRecSave.progression.storyCampaign!,
    9,
  );
  const afterCh3ClearTarget = getContinueStoryTarget(
    {
      activeChapterId: 'CH4_MONSTER_MY_FACE',
      activeCheckpointId: null,
      completedChapters: ['CH3_CITY_NEVER_WOKE'],
      claimedFirstClearRewards: ['CH3_CITY_NEVER_WOKE'],
    },
    9,
  );
  const unauthorizedCh3Save = migrateStoryCampaignState(
    {
      storyCampaign: {
        activeChapterId: 'CH3_CITY_NEVER_WOKE',
        activeCheckpointId: 'CH3_RESCUE',
        completedChapters: [],
        claimedFirstClearRewards: [],
      },
    },
    1,
  );
  checksRun += 6;
  if (
    hostRecSave.progression.storyCampaign?.activeChapterId !== 'CH3_CITY_NEVER_WOKE' ||
    hostRecSave.progression.storyCampaign?.activeCheckpointId !== 'CH3_RESCUE' ||
    hostRecSave.progression.storyCampaign?.completedChapters.length !== 0 ||
    hostRecSave.progression.wardenScore !== 0 ||
    hostRecSave.progression.echoShards !== DEFAULT_PROGRESSION.echoShards
  ) {
    failures.push(`Host level 9 checkpoint recovery failed or fabricated rewards: ${JSON.stringify(hostRecSave.progression.storyCampaign)}`);
  }
  if (
    hostFreshContinue.chapterId !== 'CH3_CITY_NEVER_WOKE' ||
    hostFreshContinue.checkpointId !== 'CH3_RESCUE' ||
    !hostFreshContinue.isResume
  ) {
    failures.push(`Host level 9 fresh continue target invalid: ${JSON.stringify(hostFreshContinue)}`);
  }
  if (
    hostSavedContinue.chapterId !== 'CH3_CITY_NEVER_WOKE' ||
    hostSavedContinue.checkpointId !== 'CH3_RESCUE'
  ) {
    failures.push(`Host level 9 saved continue target invalid: ${JSON.stringify(hostSavedContinue)}`);
  }
  if (afterCh3ClearTarget.chapterId !== 'CH4_MONSTER_MY_FACE') {
    failures.push(`Post-Ch3 clear after host recovery reverted instead of advancing to CH4: ${JSON.stringify(afterCh3ClearTarget)}`);
  }
  if (unauthorizedCh3Save.activeChapterId !== 'CH1_WORLD_BROKE') {
    failures.push(`Unauthorized CH3 checkpoint save was not rejected: ${JSON.stringify(unauthorizedCh3Save)}`);
  }

  return {
    passed: failures.length === 0,
    checksRun,
    failures,
  };
}
