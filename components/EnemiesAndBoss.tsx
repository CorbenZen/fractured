import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {perfMonitor} from '../systems/perfTelemetry';
import type {EnemyKind} from '../types';
import {useDiagnosticRender} from './EnvironmentKit';
import {applyAnimeRimLight, getToonRamp3} from '../utils/toonMaterials';
import {getCreatureGeometries, getCreatureTextures} from './CreatureGeometries';

export interface EnemyRenderItem {
  id: string;
  kind: EnemyKind;
  maxHp: number;
  maxArmor: number;
  eliteModifier?: import('../types').EliteModifier;
  isRare?: boolean;
}

export interface EnemyRuntimeTransform {
  x: number;
  y: number;
  z: number;
  rotY: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  hitFlash: number;
  hitDirX?: number;
  hitDirZ?: number;
  armorBreakAnim?: number;
  stunTimer: number;
  marked: boolean;
  disguised: boolean;
  supportBuffed: boolean;
  recoveryActive: boolean;
  telegraphType: 'none' | 'ring' | 'charge' | 'summon' | 'buff' | 'cross';
  telegraphProgress: number;
  telegraphRadius: number;
  moving: boolean;
  roaming?: boolean;
  spawnProgress?: number;
  attackAnim: number;
  bossPhase: number;
  defeatProgress: number;
  alive: boolean;
}

interface EnemyActorProps {
  item: EnemyRenderItem;
  runtimeMapRef: React.MutableRefObject<Map<string, EnemyRuntimeTransform>>;
  paused: boolean;
  cinematicActive?: boolean;
  memoryRealmVisible?: boolean;
  castShadows?: boolean;
}

const _ndcProj = new THREE.Vector3();

let _sharedShadowMat: THREE.MeshBasicMaterial | null = null;
let _sharedBarBackMat: THREE.MeshBasicMaterial | null = null;
let _sharedArmorFillMat: THREE.MeshBasicMaterial | null = null;
let _sharedTelegraphDarkMat: THREE.MeshBasicMaterial | null = null;
let _sharedTelegraphTickMat: THREE.MeshBasicMaterial | null = null;
let _sharedHitBurstMat: THREE.MeshBasicMaterial | null = null;
let _sharedVulnRingMat: THREE.MeshBasicMaterial | null = null;
let _sharedArmorRingMat: THREE.MeshBasicMaterial | null = null;
let _sharedTelegraphFillMat: THREE.MeshBasicMaterial | null = null;
let _sharedLaneRailMat: THREE.MeshBasicMaterial | null = null;
let _sharedLaneFillMat: THREE.MeshBasicMaterial | null = null;
let _sharedCrossFillMat: THREE.MeshBasicMaterial | null = null;
let _sharedCrossRailMat: THREE.MeshBasicMaterial | null = null;
let _sharedMarkRingMat: THREE.MeshBasicMaterial | null = null;
let _sharedStunHaloMat: THREE.MeshBasicMaterial | null = null;
let _sharedMemoryWeakMat: THREE.MeshBasicMaterial | null = null;

function getSharedEnemyUiMaterials() {
  if (!_sharedShadowMat) {
    _sharedShadowMat = new THREE.MeshBasicMaterial({
      color: '#090c14',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    _sharedBarBackMat = new THREE.MeshBasicMaterial({color: '#09090b'});
    _sharedArmorFillMat = new THREE.MeshBasicMaterial({color: '#E6C98B'});
    _sharedTelegraphDarkMat = new THREE.MeshBasicMaterial({
      color: '#0B0F1A',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    _sharedTelegraphTickMat = new THREE.MeshBasicMaterial({
      color: '#FFF0D5',
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      toneMapped: false,
    });
    _sharedHitBurstMat = new THREE.MeshBasicMaterial({
      color: '#FFF0D7',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      toneMapped: false,
    });
    _sharedVulnRingMat = new THREE.MeshBasicMaterial({
      color: '#F3CE80',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      toneMapped: false,
    });
    _sharedArmorRingMat = new THREE.MeshBasicMaterial({
      color: '#E6C98B',
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      toneMapped: false,
    });
    _sharedTelegraphFillMat = new THREE.MeshBasicMaterial({
      color: '#C64C45',
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    _sharedLaneRailMat = new THREE.MeshBasicMaterial({
      color: '#F3CE80',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      toneMapped: false,
    });
    _sharedLaneFillMat = new THREE.MeshBasicMaterial({
      color: '#F27B52',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    _sharedCrossFillMat = new THREE.MeshBasicMaterial({
      color: '#8274A7',
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    _sharedCrossRailMat = new THREE.MeshBasicMaterial({
      color: '#F3CE80',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      toneMapped: false,
    });
    _sharedMarkRingMat = new THREE.MeshBasicMaterial({
      color: '#F1C57D',
      depthWrite: false,
      toneMapped: false,
    });
    _sharedStunHaloMat = new THREE.MeshBasicMaterial({color: '#83CBD3'});
    _sharedMemoryWeakMat = new THREE.MeshBasicMaterial({
      color: '#83CBD3',
      side: THREE.DoubleSide,
      toneMapped: false,
    });
  }
  return {
    shadow: _sharedShadowMat!,
    barBack: _sharedBarBackMat!,
    armorFill: _sharedArmorFillMat!,
    telegraphDark: _sharedTelegraphDarkMat!,
    telegraphTick: _sharedTelegraphTickMat!,
    hitBurst: _sharedHitBurstMat!,
    vulnRing: _sharedVulnRingMat!,
    armorRing: _sharedArmorRingMat!,
    telegraphFill: _sharedTelegraphFillMat!,
    laneRail: _sharedLaneRailMat!,
    laneFill: _sharedLaneFillMat!,
    crossFill: _sharedCrossFillMat!,
    crossRail: _sharedCrossRailMat!,
    markRing: _sharedMarkRingMat!,
    stunHalo: _sharedStunHaloMat!,
    memoryWeak: _sharedMemoryWeakMat!,
  };
}

const _speciesToonCache = new Map<string, THREE.Material>();
const _speciesStdCache = new Map<string, THREE.Material>();
const _speciesBasicCache = new Map<string, THREE.MeshBasicMaterial>();

function getSharedCreatureToon(
  color: string,
  toon3: THREE.DataTexture,
  map?: THREE.Texture | null,
  mapKey = '',
  doubleSided = false,
): THREE.Material {
  const key = `${color}|${mapKey}|${doubleSided ? 1 : 0}`;
  let m = _speciesToonCache.get(key);
  if (!m) {
    m = new (THREE as any).MeshToonMaterial({
      color,
      gradientMap: toon3,
      ...(map ? {map} : {}),
      ...(doubleSided ? {side: THREE.DoubleSide} : {}),
    }) as THREE.Material;
    _speciesToonCache.set(key, m);
  }
  return m;
}

function getSharedCreatureStd(
  color: string,
  emissive = '#000000',
  emissiveIntensity = 0,
  metalness = 0,
  roughness = 0.5,
  transparent = false,
  opacity = 1,
  doubleSided = false,
  toneMapped = true,
): THREE.Material {
  const key = `${color}|${emissive}|${emissiveIntensity}|${metalness}|${roughness}|${transparent ? 1 : 0}|${opacity}|${doubleSided ? 1 : 0}|${toneMapped ? 1 : 0}`;
  let m = _speciesStdCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity,
      metalness,
      roughness,
      transparent,
      opacity,
      ...(doubleSided ? {side: THREE.DoubleSide} : {}),
      toneMapped,
    });
    _speciesStdCache.set(key, m);
  }
  return m;
}

function getSharedCreatureBasic(
  color: string,
  transparent = false,
  opacity = 1,
  side: THREE.Side = THREE.FrontSide,
  depthWrite = true,
  toneMapped = true,
): THREE.MeshBasicMaterial {
  const key = `${color}|${transparent ? 1 : 0}|${opacity}|${side}|${depthWrite ? 1 : 0}|${toneMapped ? 1 : 0}`;
  let m = _speciesBasicCache.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color,
      transparent,
      opacity,
      side,
      depthWrite,
      toneMapped,
    });
    _speciesBasicCache.set(key, m);
  }
  return m;
}

let _sharedEnemyUiGeos: {
  unitBox: THREE.BoxGeometry;
  entryBoxSentinel: THREE.BoxGeometry;
  entryOcta02: THREE.BufferGeometry;
  entryDodeca016: THREE.BufferGeometry;
  unitPlane: THREE.PlaneGeometry;
  unitOcta: THREE.BufferGeometry;
  unitDodeca: THREE.BufferGeometry;
  unitSphere8: THREE.SphereGeometry;
  unitCyl7: THREE.CylinderGeometry;
  unitCone4: THREE.ConeGeometry;
  unitCone5: THREE.ConeGeometry;
  unitCone3: THREE.ConeGeometry;
  circle20: THREE.CircleGeometry;
  circle28: THREE.CircleGeometry;
  circle10: THREE.CircleGeometry;
  ringOuter20: THREE.RingGeometry;
  ringOuter28: THREE.RingGeometry;
  ringInner28: THREE.RingGeometry;
  ringHexNarrow: THREE.RingGeometry;
  ringHexHit: THREE.RingGeometry;
  ringEntrance: THREE.RingGeometry;
  ringArmor18: THREE.RingGeometry;
  ringOuterSeraph: THREE.RingGeometry;
  torusStun: THREE.TorusGeometry;
  torusThin24: THREE.TorusGeometry;
  torusThin16: THREE.TorusGeometry;
  torusMed14: THREE.TorusGeometry;
  torusMed22Half: THREE.TorusGeometry;
  torusHaloSeraph: THREE.TorusGeometry;
  torusDreamOuter: THREE.TorusGeometry;
  torusDreamInner: THREE.TorusGeometry;
  torusRibbon1: THREE.TorusGeometry;
  torusRibbon2: THREE.TorusGeometry;
  shieldCyl: THREE.CylinderGeometry;
  seraphCape: THREE.CylinderGeometry;
} | null = null;

function getSharedEnemyUiGeos() {
  if (!_sharedEnemyUiGeos) {
    _sharedEnemyUiGeos = {
      unitBox: new THREE.BoxGeometry(1, 1, 1),
      entryBoxSentinel: new THREE.BoxGeometry(0.26, 0.42, 0.22),
      entryOcta02: new THREE.OctahedronGeometry(0.2, 0),
      entryDodeca016: new THREE.DodecahedronGeometry(0.16, 0),
      unitPlane: new THREE.PlaneGeometry(1, 1),
      unitOcta: new THREE.OctahedronGeometry(1, 0),
      unitDodeca: new THREE.DodecahedronGeometry(1, 0),
      unitSphere8: new THREE.SphereGeometry(1, 8, 8),
      unitCyl7: new THREE.CylinderGeometry(1, 1, 1, 7),
      unitCone4: new THREE.ConeGeometry(1, 1, 4),
      unitCone5: new THREE.ConeGeometry(1, 1, 5),
      unitCone3: new THREE.ConeGeometry(1, 1, 3),
      circle20: new THREE.CircleGeometry(1, 20),
      circle28: new THREE.CircleGeometry(1, 28),
      circle10: new THREE.CircleGeometry(1, 10),
      ringOuter20: new THREE.RingGeometry(0.9, 1.03, 20),
      ringOuter28: new THREE.RingGeometry(0.9, 1.03, 28),
      ringInner28: new THREE.RingGeometry(0.93, 1.0, 28),
      ringHexNarrow: new THREE.RingGeometry(0.92, 1.12, 6),
      ringHexHit: new THREE.RingGeometry(0.45, 0.76, 6),
      ringEntrance: new THREE.RingGeometry(0.65, 1.05, 16),
      ringArmor18: new THREE.RingGeometry(0.96, 1.14, 18),
      ringOuterSeraph: new THREE.RingGeometry(1.08, 1.18, 6),
      torusStun: new THREE.TorusGeometry(0.42, 0.042, 6, 16),
      torusThin24: new THREE.TorusGeometry(1, 0.045, 6, 24),
      torusThin16: new THREE.TorusGeometry(1, 0.14, 6, 14),
      torusMed14: new THREE.TorusGeometry(1, 0.22, 6, 14),
      torusMed22Half: new THREE.TorusGeometry(0.64, 0.036, 6, 22, Math.PI),
      torusHaloSeraph: new THREE.TorusGeometry(0.88, 0.042, 6, 28),
      torusDreamOuter: new THREE.TorusGeometry(0.78, 0.028, 6, 28),
      torusDreamInner: new THREE.TorusGeometry(0.56, 0.022, 6, 20),
      torusRibbon1: new THREE.TorusGeometry(1.68, 0.038, 6, 36, Math.PI * 1.45),
      torusRibbon2: new THREE.TorusGeometry(1.92, 0.032, 6, 36, Math.PI * 1.35),
      shieldCyl: new THREE.CylinderGeometry(0.96, 0.96, 0.45, 16, 1, true),
      seraphCape: new THREE.CylinderGeometry(0.72, 1.32, 2.6, 12, 1, true, 2.1, 2.1),
    };
  }
  return _sharedEnemyUiGeos;
}

/** Prewarms shared creature geometries, textures, and core species materials during scene init. */
export function prewarmCreatureAssets(): void {
  const toon3 = getToonRamp3();
  getCreatureGeometries();
  getSharedEnemyUiGeos();
  const tex = getCreatureTextures();
  getSharedEnemyUiMaterials();
  getSharedHollowMaterials(toon3, tex.porcelainMask);
  getSharedSeraphMaterials(toon3, tex.seraphFiligree);
  getSharedCreatureToon('#FFFFFF', toon3, tex.dreamWeaverTex, 'dw', true);
  getSharedCreatureToon('#FFFFFF', toon3, tex.bloomPetalTex, 'bp');
  getSharedCreatureToon('#FFFFFF', toon3, tex.bloomFaceTex, 'bf');
  getSharedCreatureToon('#FFFFFF', toon3, tex.thornBarkTex, 'tb');
  getSharedCreatureToon('#FFFFFF', toon3, tex.wraithMaskTex, 'wm');
  getSharedCreatureToon('#FFFFFF', toon3, tex.sentinelRuneArmor, 'sent');
  getSharedCreatureToon('#FFFFFF', toon3, tex.mimicReliquaryTex, 'mim');
  getSharedCreatureToon('#FFFFFF', toon3, tex.emberFoxCoatTex, 'fox');
  getSharedCreatureToon('#FFFFFF', toon3, tex.scarabCarapaceTex, 'scar');
  getSharedCreatureToon('#FFFFFF', toon3, tex.astralScaleTex, 'ast');
  getSharedCreatureToon('#FFFFFF', toon3, tex.seraphMaskTex, 'smask');
  getSharedCreatureToon('#264463', toon3, null, '', true);
  getSharedCreatureBasic('#120E20', false, 1, THREE.BackSide);
  getSharedCreatureStd('#E6C98B', '#000000', 0, 0.6, 0.32);
}

/** Returns unique cached creature materials so SceneShaderPrewarmer compiles every creature shader variant during loading. */
export function getCreatureShaderPrewarmMaterials(): THREE.Material[] {
  prewarmCreatureAssets();
  const seen = new Set<THREE.Material>();
  const add = (m: THREE.Material) => {
    if (!seen.has(m)) seen.add(m);
  };
  const ui = getSharedEnemyUiMaterials();
  add(ui.shadow);
  add(ui.telegraphDark);
  add(ui.telegraphFill);
  add(ui.markRing);
  if (_cachedHollowMats) {
    add(_cachedHollowMats.normal.cloak);
    add(_cachedHollowMats.normal.mask);
  }
  if (_cachedSeraphMats) {
    add(_cachedSeraphMats.armor);
    add(_cachedSeraphMats.cape);
  }
  _speciesToonCache.forEach(add);
  _speciesStdCache.forEach(add);
  _speciesBasicCache.forEach(add);
  return Array.from(seen);
}

// Shared cached species materials so spawning/despawning creatures never recompiles shaders or leaks materials
let _cachedHollowMats: {
  normal: {cloak: THREE.Material; mask: THREE.Material};
  rare: {cloak: THREE.Material; mask: THREE.Material};
} | null = null;

function getSharedHollowMaterials(
  toon3: THREE.DataTexture,
  porcelainMask: THREE.Texture,
) {
  if (!_cachedHollowMats) {
    _cachedHollowMats = {
      normal: {
        cloak: applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            color: '#2E234A',
            gradientMap: toon3,
            side: THREE.DoubleSide,
          }),
          '#D78FA5',
          2.6,
          0.34,
        ),
        mask: applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: porcelainMask,
            color: '#F2EFEA',
            gradientMap: toon3,
          }),
          '#D78FA5',
          3.0,
          0.2,
        ),
      },
      rare: {
        cloak: applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            color: '#5E387A',
            gradientMap: toon3,
            side: THREE.DoubleSide,
          }),
          '#F1C57D',
          2.6,
          0.34,
        ),
        mask: applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: porcelainMask,
            color: '#FFF2D6',
            gradientMap: toon3,
          }),
          '#D78FA5',
          3.0,
          0.2,
        ),
      },
    };
  }
  return _cachedHollowMats;
}

let _cachedSeraphMats: {
  armor: THREE.Material;
  cape: THREE.Material;
} | null = null;

function getSharedSeraphMaterials(
  toon3: THREE.DataTexture,
  seraphFiligree: THREE.Texture,
) {
  if (!_cachedSeraphMats) {
    _cachedSeraphMats = {
      armor: applyAnimeRimLight(
        new (THREE as any).MeshToonMaterial({
          map: seraphFiligree,
          color: '#FFFFFF',
          gradientMap: toon3,
        }),
        '#E6C98B',
        2.4,
        0.38,
      ),
      cape: applyAnimeRimLight(
        new (THREE as any).MeshToonMaterial({
          color: '#3F2D6B',
          gradientMap: toon3,
          side: THREE.DoubleSide,
        }),
        '#83BCCB',
        2.5,
        0.35,
      ),
    };
  }
  return _cachedSeraphMats;
}

/** Shared articulated animation state ref passed from EnemyActor into each species rig */
interface CreatureAnimSignal {
  t: number;
  y: number;
  moving: boolean;
  roaming: boolean;
  telegraph: number;
  telegraphType: EnemyRuntimeTransform['telegraphType'];
  attack: number;
  recovery: boolean;
  stunned: boolean;
  hitFlash: number;
  hitDirX: number;
  hitDirZ: number;
  armorBreakAnim: number;
  armorRatio: number;
  bossPhase: number;
  spawnProgress: number;
  disguised: boolean;
  defeatProgress: number;
  paused: boolean;
  farLod: boolean;
  lodStep: boolean;
}

/**
 * Handcrafted Sculpted Anime Echoes & Flagship Guardian (The Shattered Seraph) — Overdrive Part 3.
 * Authored facing -Z with contact shadows resting cleanly at y = 0.
 * Zero prototype wireframe shields or plain primitive bodies; driven by authoritative simulation state.
 */
export const EnemyActor = React.memo(function EnemyActor({
  item,
  runtimeMapRef,
  paused,
  cinematicActive = false,
  memoryRealmVisible = false,
  castShadows = true,
}: EnemyActorProps) {
  const toon3 = useMemo(() => getToonRamp3(), []);
  const diag = useDiagnosticRender();
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const uiMats = useMemo(() => getSharedEnemyUiMaterials(), []);

  const rootRef = useRef<THREE.Group>(null);
  const bodyAnimRef = useRef<THREE.Group>(null);
  const nearDetailRef = useRef<THREE.Group>(null);
  const farLodRef = useRef<THREE.Group>(null);
  const hpGroupRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);
  const armorFillRef = useRef<THREE.Mesh>(null);
  const armorBarGroupRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const hitBurstRef = useRef<THREE.Mesh>(null);
  const armorShieldRef = useRef<THREE.Group>(null);
  const markRingRef = useRef<THREE.Mesh>(null);
  const telegraphOuterRef = useRef<THREE.Group>(null);
  const telegraphOuterMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const telegraphRingRef = useRef<THREE.Mesh>(null);
  const telegraphLaneRef = useRef<THREE.Group>(null);
  const telegraphLaneFillRef = useRef<THREE.Mesh>(null);
  const telegraphCrossRef = useRef<THREE.Group>(null);
  const supportAuraRef = useRef<THREE.Mesh>(null);
  const disguiseCrystalRef = useRef<THREE.Group>(null);
  const stunHaloRef = useRef<THREE.Mesh>(null);
  const vulnRingRef = useRef<THREE.Mesh>(null);
  const genericArmorRingRef = useRef<THREE.Mesh>(null);
  const memoryWeakSpotRef = useRef<THREE.Mesh>(null);
  const entranceGroupRef = useRef<THREE.Group>(null);
  const entranceItemsRef = useRef<THREE.Group>(null);

  const frameCounterRef = useRef(0);
  const prevYRef = useRef(0);
  const landSquashRef = useRef(0);
  const farLodStateRef = useRef(false);

  const animSigRef = useRef<CreatureAnimSignal>({
    t: 0,
    y: 0,
    moving: false,
    roaming: false,
    telegraph: 0,
    telegraphType: 'none',
    attack: 0,
    recovery: false,
    stunned: false,
    hitFlash: 0,
    hitDirX: 0,
    hitDirZ: 0,
    armorBreakAnim: 0,
    armorRatio: 0,
    bossPhase: 1,
    spawnProgress: 1,
    disguised: false,
    defeatProgress: 0,
    paused: false,
    farLod: false,
    lodStep: true,
  });

  useFrame(({clock, camera}, delta) => {
    const root = rootRef.current;
    const data = runtimeMapRef.current.get(item.id);
    if (!root || !data) {
      if (root) root.visible = false;
      return;
    }

    const visibleNow =
      (data.alive ||
        (cinematicActive &&
          item.kind === 'MOURNING_KING' &&
          data.defeatProgress < 0.98)) &&
      (!cinematicActive || item.kind === 'MOURNING_KING');
    root.visible = visibleNow;
    if (!visibleNow) return;
    const detailed = perfMonitor.isDetailedEnabled();
    const animT0 = detailed ? performance.now() : 0;

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    const camDx = camera.position.x - data.x;
    const camDz = camera.position.z - data.z;
    const distSq = camDx * camDx + camDz * camDz;
    const medLod = distSq > 14 * 14 && distSq <= 26 * 26;
    // Combat-relevance override + distance hysteresis (27m enter, 23m exit) prevents popping & never simplifies attackers/rares/bosses
    const combatImportant =
      item.kind === 'MOURNING_KING' ||
      Boolean(item.isRare) ||
      data.telegraphType !== 'none' ||
      data.attackAnim > 0 ||
      data.hitFlash > 0 ||
      data.stunTimer > 0;
    if (combatImportant) {
      farLodStateRef.current = false;
    } else if (farLodStateRef.current) {
      if (distSq < 23 * 23) farLodStateRef.current = false;
    } else if (distSq > 27 * 27) {
      farLodStateRef.current = true;
    }
    const farLod = farLodStateRef.current;
    if (nearDetailRef.current && farLodRef.current) {
      nearDetailRef.current.visible = !farLod;
      nearDetailRef.current.matrixAutoUpdate = !farLod;
      farLodRef.current.visible = farLod;
      farLodRef.current.matrixAutoUpdate = farLod;
    }
    frameCounterRef.current = (frameCounterRef.current + 1) % 6;
    let offscreen = false;
    if (distSq > 12 * 12 && item.kind !== 'MOURNING_KING') {
      _ndcProj.set(data.x, 1.0, data.z).project(camera);
      if (
        Math.abs(_ndcProj.x) > 1.38 ||
        Math.abs(_ndcProj.y) > 1.38 ||
        _ndcProj.z > 1.05
      ) {
        offscreen = true;
      }
    }
    const lodStep =
      !farLod &&
      !offscreen &&
      (medLod ? frameCounterRef.current % 2 === 0 : true);

    // Detect landing impulse for natural weight-transfer squash
    if (prevYRef.current > 0.14 && data.y <= 0.05) {
      landSquashRef.current = 0.22;
    }
    prevYRef.current = data.y;
    if (!paused && landSquashRef.current > 0) {
      landSquashRef.current = Math.max(0, landSquashRef.current - dt);
    }

    const sp = data.spawnProgress ?? 1;
    const sig = animSigRef.current;
    sig.t = t;
    sig.y = data.y;
    sig.moving = data.moving;
    sig.roaming = Boolean(data.roaming);
    sig.telegraph = data.telegraphType !== 'none' ? data.telegraphProgress : 0;
    sig.telegraphType = data.telegraphType;
    sig.attack = data.attackAnim;
    sig.recovery = data.recoveryActive;
    sig.stunned = data.stunTimer > 0;
    sig.hitFlash = data.hitFlash;
    sig.hitDirX = data.hitDirX ?? 0;
    sig.hitDirZ = data.hitDirZ ?? 0;
    sig.armorBreakAnim = data.armorBreakAnim ?? 0;
    sig.armorRatio =
      data.maxArmor > 0 ? Math.max(0, data.armor / data.maxArmor) : 0;
    sig.bossPhase = data.bossPhase;
    sig.spawnProgress = sp;
    sig.disguised = data.disguised;
    sig.defeatProgress = data.defeatProgress;
    sig.paused = paused;
    sig.farLod = farLod;
    sig.lodStep = lodStep;

    root.position.set(data.x, 0, data.z);
    root.rotation.y = data.rotY;

    if (shadowRef.current) {
      const sh =
        data.defeatProgress > 0
          ? Math.max(0.01, 1 - data.defeatProgress)
          : Math.max(0.35, (1 - data.y * 0.16) * Math.min(1, sp * 1.3));
      shadowRef.current.scale.set(sh, sh, 1);
    }

    // Drive species emergence VFX in-place without an extra per-enemy useFrame hook
    if (entranceGroupRef.current) {
      const emerging = sp < 0.99 && data.defeatProgress <= 0;
      entranceGroupRef.current.visible = emerging;
      entranceGroupRef.current.matrixAutoUpdate = emerging;
      if (emerging) {
        const inv = 1 - sp;
        entranceGroupRef.current.rotation.y = t * 4.2;
        if (entranceItemsRef.current) {
          const sr =
            item.kind === 'MOURNING_KING'
              ? 2.1
              : item.kind === 'THORN_GUARDIAN' ||
                  item.kind === 'RAVAGER' ||
                  item.kind === 'SENTINEL'
                ? 1.22
                : item.kind === 'ASTRAL_SERPENT'
                  ? 1.08
                  : item.kind === 'CRYSTAL_SCARAB'
                    ? 0.94
                    : item.kind === 'SHARDHOUND' || item.kind === 'EMBER_FOX'
                      ? 0.84
                      : 0.74;
          const spread = 0.25 + inv * (sr * 1.45);
          const s = Math.max(0.01, Math.sin(sp * Math.PI) * 1.1);
          const chs = entranceItemsRef.current.children;
          for (let ei = 0; ei < chs.length; ei++) {
            const ch = chs[ei];
            const ang = (ei / 4) * Math.PI * 2;
            ch.position.set(
              Math.cos(ang) * spread,
              0.3 + inv * (item.kind === 'SENTINEL' ? 1.6 : 0.7) + (ei % 2) * 0.2,
              Math.sin(ang) * spread,
            );
            ch.scale.setScalar(s);
          }
        }
      }
    }

    if (hitBurstRef.current) {
      hitBurstRef.current.visible = data.hitFlash > 0 && data.hp > 0;
      if (hitBurstRef.current.visible) {
        const s = 1 + (0.14 - data.hitFlash) * 4.5;
        hitBurstRef.current.scale.set(s, s, s);
      }
    }

    if (!paused && bodyAnimRef.current) {
      const stunJitter = data.stunTimer > 0 ? Math.sin(t * 36) * 0.05 : 0;
      const windupLift =
        data.telegraphType !== 'none' ? data.telegraphProgress * 0.15 : 0;
      const emergeEase = sp < 1 ? 1 - Math.pow(1 - sp, 3) : 1;

      if (
        item.kind === 'WRAITH' ||
        item.kind === 'LAMENT' ||
        item.kind === 'DREAM_WEAVER' ||
        item.kind === 'ASTRAL_SERPENT'
      ) {
        const hoverY =
          item.kind === 'ASTRAL_SERPENT'
            ? 0.85
            : item.kind === 'DREAM_WEAVER'
              ? 0.72
              : item.kind === 'WRAITH'
                ? 0.65
                : 0.18;
        const bobAmp = item.kind === 'ASTRAL_SERPENT' ? 0.18 : 0.14;
        bodyAnimRef.current.position.y =
          data.y +
          hoverY +
          Math.sin(t * (item.kind === 'ASTRAL_SERPENT' ? 3.8 : 3.1)) * bobAmp +
          windupLift * 0.5 -
          (1 - emergeEase) * 0.65;
        bodyAnimRef.current.rotation.z =
          stunJitter + (data.moving ? Math.sin(t * 2.6) * 0.1 : 0);
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? -0.24
            : data.telegraphType !== 'none'
              ? -0.14 * data.telegraphProgress
              : data.moving
                ? 0.08
                : 0;
      } else if (item.kind === 'MOURNING_KING') {
        const hover = Math.sin(t * (data.bossPhase >= 3 ? 3.8 : 2.3)) * 0.09;
        bodyAnimRef.current.position.y =
          data.y + hover + windupLift - (1 - emergeEase) * 1.1;
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? -0.24
            : data.telegraphType !== 'none'
              ? -0.14 * data.telegraphProgress
              : data.recoveryActive
                ? 0.16
                : data.moving
                  ? 0.08
                  : 0;
        bodyAnimRef.current.rotation.z = stunJitter;
      } else if (item.kind === 'SHARDHOUND' || item.kind === 'EMBER_FOX') {
        const isFox = item.kind === 'EMBER_FOX';
        const gaitFreq = data.roaming ? (isFox ? 8.8 : 7.5) : (isFox ? 14.8 : 13.0);
        const bob = data.moving
          ? Math.abs(Math.sin(t * gaitFreq)) * (data.roaming ? 0.07 : 0.15)
          : Math.sin(t * 2.8) * 0.025;
        const crouch =
          data.telegraphType === 'charge' ? -0.18 * data.telegraphProgress : 0;
        const pounceHop = data.attackAnim > 0 ? Math.sin(data.attackAnim * Math.PI) * 0.26 : 0;
        bodyAnimRef.current.position.y =
          data.y + bob + crouch + pounceHop - (1 - emergeEase) * 0.4;
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? -0.16
            : data.telegraphType === 'charge'
              ? 0.24 * data.telegraphProgress
              : data.y > 0.2
                ? -0.32
                : 0;
        bodyAnimRef.current.rotation.z = stunJitter;
      } else if (item.kind === 'CRYSTAL_SCARAB') {
        const scuttle = data.moving ? Math.abs(Math.sin(t * 14.0)) * 0.045 : 0;
        const tuck =
          data.hitFlash > 0 && data.armor > 0 ? -0.08 : 0;
        bodyAnimRef.current.position.y =
          data.y + scuttle + tuck + windupLift * 0.35 - (1 - emergeEase) * 0.45;
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? 0.2
            : data.telegraphType === 'charge'
              ? 0.18 * data.telegraphProgress
              : 0;
        bodyAnimRef.current.rotation.z =
          stunJitter + (data.moving ? Math.sin(t * 14.0) * 0.05 : 0);
      } else if (item.kind === 'SENTINEL' || item.kind === 'THORN_GUARDIAN') {
        const stomp = data.moving ? Math.abs(Math.sin(t * 5.8)) * 0.08 : 0;
        bodyAnimRef.current.position.y =
          data.y + stomp + windupLift * 0.45 - (1 - emergeEase) * 0.85;
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? 0.26
            : data.telegraphType !== 'none'
              ? -0.18 * data.telegraphProgress
              : data.recoveryActive
                ? 0.16
                : 0;
        bodyAnimRef.current.rotation.z =
          stunJitter + (data.moving ? Math.sin(t * 5.8) * 0.052 : 0);
      } else {
        const bob = data.moving
          ? Math.abs(Math.sin(t * (data.roaming ? 6.5 : 10.5))) * 0.08
          : Math.sin(t * 2.5) * 0.03;
        bodyAnimRef.current.position.y =
          data.y + bob + windupLift * 0.45 - (1 - emergeEase) * 0.55;
        bodyAnimRef.current.rotation.x =
          data.attackAnim > 0
            ? 0.26
            : data.y > 0.2
              ? -0.35
              : data.telegraphType !== 'none'
                ? -0.16 * data.telegraphProgress
                : 0;
        bodyAnimRef.current.rotation.z = stunJitter;
      }

      // Directional hit recoil tilt in local actor space (lightweight & non-intrusive!)
      if (data.hitFlash > 0 && data.defeatProgress <= 0) {
        const hitU = Math.min(1, data.hitFlash / 0.14);
        const hdx = data.hitDirX ?? 0;
        const hdz = data.hitDirZ ?? 0;
        const cR = Math.cos(data.rotY);
        const sR = Math.sin(data.rotY);
        const localSide = hdx * cR - hdz * sR;
        const localFwd = hdx * sR + hdz * cR;
        const isHeavy =
          item.kind === 'SENTINEL' ||
          item.kind === 'RAVAGER' ||
          item.kind === 'THORN_GUARDIAN' ||
          item.kind === 'MOURNING_KING';
        const recoilScale = isHeavy ? 0.14 : 0.28;
        bodyAnimRef.current.rotation.z += localSide * hitU * recoilScale;
        bodyAnimRef.current.rotation.x += localFwd * hitU * recoilScale * 0.85;
      }

      if (data.defeatProgress > 0) {
        const dp = data.defeatProgress;
        bodyAnimRef.current.visible = true;
        bodyAnimRef.current.rotation.x = dp * 1.05;
        const shrink = Math.max(0.01, 1 - dp);
        bodyAnimRef.current.scale.set(shrink, shrink, shrink);
      } else {
        bodyAnimRef.current.visible = !data.disguised;
        const baseScale = emergeEase * (item.isRare ? 1.08 : 1.0);
        const landAmt = landSquashRef.current > 0 ? Math.sin((landSquashRef.current / 0.22) * Math.PI) * 0.14 : 0;
        const recoilStretch = (data.hitFlash > 0 ? 1.07 : 1.0) + landAmt;
        const recoilSquash = (data.hitFlash > 0 ? 0.94 : 1.0) - landAmt * 0.9;
        bodyAnimRef.current.scale.set(
          baseScale * recoilStretch,
          baseScale * recoilSquash,
          baseScale * recoilStretch,
        );
      }
    }

    if (disguiseCrystalRef.current) {
      disguiseCrystalRef.current.visible =
        data.disguised && data.defeatProgress <= 0;
    }

    if (supportAuraRef.current) {
      supportAuraRef.current.visible =
        data.hp > 0 &&
        (data.supportBuffed ||
          Boolean(item.isRare) ||
          Boolean(item.eliteModifier && item.eliteModifier !== 'NONE'));
      if (supportAuraRef.current.visible) {
        supportAuraRef.current.rotation.z = t * 1.8;
      }
    }

    if (hpGroupRef.current) {
      const showBar =
        !cinematicActive &&
        data.hp > 0 &&
        data.defeatProgress <= 0 &&
        (!data.roaming || data.hp < data.maxHp || Boolean(item.isRare));
      hpGroupRef.current.visible = showBar;
    }

    if (hpFillRef.current && data.hp > 0) {
      const ratio = Math.max(
        0,
        Math.min(1, data.hp / Math.max(1, data.maxHp)),
      );
      hpFillRef.current.scale.x = Math.max(0.001, ratio);
      hpFillRef.current.position.x = -(1 - ratio) * 0.6;
    }

    if (armorBarGroupRef.current && armorFillRef.current) {
      const hasArmor =
        !cinematicActive &&
        data.hp > 0 &&
        data.maxArmor > 0 &&
        data.armor > 0;
      armorBarGroupRef.current.visible = hasArmor;
      if (hasArmor) {
        const aRatio = Math.max(0, Math.min(1, data.armor / data.maxArmor));
        armorFillRef.current.scale.x = Math.max(0.001, aRatio);
        armorFillRef.current.position.x = -(1 - aRatio) * 0.6;
      }
    }

    if (armorShieldRef.current) {
      const breaking = (data.armorBreakAnim ?? 0) > 0;
      armorShieldRef.current.visible = data.hp > 0 && (data.armor > 0 || breaking);
      if (armorShieldRef.current.visible) {
        if (breaking) {
          const bp = 1 - Math.min(1, (data.armorBreakAnim ?? 0) / 0.34);
          const expand = 1 + bp * 0.72;
          armorShieldRef.current.scale.set(expand, Math.max(0.1, 1 - bp * 0.6), expand);
          armorShieldRef.current.rotation.y = t * 6.5;
        } else {
          const hitPulse = data.hitFlash > 0 ? 1.07 : 1.0;
          armorShieldRef.current.scale.setScalar(hitPulse);
          armorShieldRef.current.rotation.y = t * 1.25;
        }
      }
    }

    if (markRingRef.current) {
      markRingRef.current.visible = data.hp > 0 && data.marked;
      if (markRingRef.current.visible) {
        markRingRef.current.rotation.z = t * 3.5;
      }
    }

    if (stunHaloRef.current) {
      stunHaloRef.current.visible = data.hp > 0 && data.stunTimer > 0;
      if (stunHaloRef.current.visible) {
        stunHaloRef.current.rotation.z = t * 5;
      }
    }

    // Clear temporary vulnerability opening ring (staggered or boss post-attack recovery)
    if (vulnRingRef.current) {
      const showVuln =
        !cinematicActive &&
        data.hp > 0 &&
        (data.stunTimer > 0 || data.recoveryActive);
      vulnRingRef.current.visible = showVuln;
      if (showVuln) {
        vulnRingRef.current.rotation.z = -t * 3.0;
        const pulse = 1 + Math.sin(t * 10) * 0.06;
        vulnRingRef.current.scale.set(pulse, pulse, 1);
      }
    }

    // Visible golden protection ring for ARMOURED/SHIELDED non-boss elites lacking a dedicated shield mesh
    if (genericArmorRingRef.current) {
      const hasDedicatedShield =
        item.kind === 'SENTINEL' ||
        item.kind === 'RAVAGER' ||
        item.kind === 'CRYSTAL_SCARAB' ||
        item.kind === 'THORN_GUARDIAN' ||
        item.kind === 'ASTRAL_SERPENT' ||
        item.kind === 'MOURNING_KING';
      const breaking = (data.armorBreakAnim ?? 0) > 0;
      const showGenericArmor =
        !hasDedicatedShield && data.hp > 0 && (data.armor > 0 || breaking);
      genericArmorRingRef.current.visible = showGenericArmor;
      if (showGenericArmor) {
        if (breaking) {
          const bp = 1 - Math.min(1, (data.armorBreakAnim ?? 0) / 0.34);
          genericArmorRingRef.current.scale.setScalar(1 + bp * 0.68);
          genericArmorRingRef.current.rotation.z = t * 6.5;
        } else {
          genericArmorRingRef.current.scale.setScalar(data.hitFlash > 0 ? 1.08 : 1.0);
          genericArmorRingRef.current.rotation.z = t * 1.4;
        }
      }
    }

    if (memoryWeakSpotRef.current) {
      const hasMemoryWeakSpot =
        memoryRealmVisible &&
        data.hp > 0 &&
        (item.kind === 'SENTINEL' ||
          item.kind === 'RAVAGER' ||
          item.kind === 'THORN_GUARDIAN' ||
          item.kind === 'ASTRAL_SERPENT' ||
          (item.kind === 'MOURNING_KING' && data.bossPhase >= 2));
      memoryWeakSpotRef.current.visible = hasMemoryWeakSpot;
      if (hasMemoryWeakSpot) {
        memoryWeakSpotRef.current.rotation.z = -t * 3.2;
      }
    }

    if (telegraphOuterRef.current && telegraphRingRef.current) {
      const showRing =
        !cinematicActive &&
        data.hp > 0 &&
        (data.telegraphType === 'ring' ||
          data.telegraphType === 'summon' ||
          data.telegraphType === 'buff');
      telegraphOuterRef.current.visible = showRing;
      telegraphRingRef.current.visible = showRing;
      if (showRing) {
        const r = Math.max(1, data.telegraphRadius);
        const p = Math.max(0.18, data.telegraphProgress);
        telegraphOuterRef.current.scale.set(r, 1, r);
        telegraphOuterRef.current.rotation.y =
          data.telegraphType === 'buff' ? -t * 1.4 : t * 0.9;
        telegraphRingRef.current.scale.set(r * p, r * p, 1);
        if (telegraphOuterMatRef.current) {
          // Color-independent + high-contrast: gold-white rim pulse inside Perfect Dodge window (p >= 0.48), teal for support buff, coral-crimson for slam
          telegraphOuterMatRef.current.color.set(
            data.telegraphType === 'buff'
              ? '#83CBD3'
              : p >= 0.48
                ? '#F3CE80'
                : '#F27B52',
          );
        }
      }
    }

    if (telegraphCrossRef.current) {
      const showCross =
        !cinematicActive && data.hp > 0 && data.telegraphType === 'cross';
      telegraphCrossRef.current.visible = showCross;
      if (showCross) {
        const sc = Math.max(0.25, data.telegraphProgress);
        telegraphCrossRef.current.scale.set(sc, 1, sc);
      }
    }

    if (telegraphLaneRef.current) {
      const showLane =
        !cinematicActive && data.hp > 0 && data.telegraphType === 'charge';
      telegraphLaneRef.current.visible = showLane;
      if (showLane && telegraphLaneFillRef.current) {
        const prog = Math.max(0.16, data.telegraphProgress);
        telegraphLaneFillRef.current.scale.set(1, prog, 1);
        telegraphLaneFillRef.current.position.set(0, 0.08, -prog * 4.5);
      }
    }
    if (detailed) {
      perfMonitor.addCharAnimMs(performance.now() - animT0);
    }
  });

  const barY =
    item.kind === 'MOURNING_KING'
      ? 4.75
      : item.kind === 'THORN_GUARDIAN'
        ? 3.35
        : item.kind === 'RAVAGER' ||
            item.kind === 'SENTINEL' ||
            item.kind === 'ASTRAL_SERPENT'
          ? 2.95
          : item.kind === 'WRAITH' || item.kind === 'DREAM_WEAVER'
            ? 2.75
            : item.kind === 'CRYSTAL_SCARAB' || item.kind === 'EMBER_FOX'
              ? 2.05
              : 2.22;

  const shadowR =
    item.kind === 'MOURNING_KING'
      ? 2.1
      : item.kind === 'THORN_GUARDIAN' ||
          item.kind === 'RAVAGER' ||
          item.kind === 'SENTINEL'
        ? 1.22
        : item.kind === 'ASTRAL_SERPENT'
          ? 1.08
          : item.kind === 'CRYSTAL_SCARAB'
            ? 0.94
            : item.kind === 'SHARDHOUND' || item.kind === 'EMBER_FOX'
              ? 0.84
              : 0.74;

  if (diag.minimalWebglScene) {
    return (
      <group ref={rootRef} visible={false}>
        <mesh
          position={[0, 0.9, 0]}
          scale={[
            item.kind === 'MOURNING_KING' ? 1.8 : 0.9,
            item.kind === 'MOURNING_KING' ? 3.2 : 1.7,
            0.9,
          ]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic(
            item.kind === 'MOURNING_KING' ? '#F0C574' : item.isRare ? '#F1C57D' : '#ED535F',
          )}
        />
        <group ref={telegraphOuterRef} position={[0, 0.076, 0]} visible={false}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={3}
            geometry={uiGeos.ringOuter20}
            material={uiMats.telegraphDark}
          />
        </group>
        <mesh
          ref={telegraphRingRef}
          position={[0, 0.07, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.94, 0.94, 1]}
          renderOrder={3}
          visible={false}
          geometry={uiGeos.circle20}
          material={uiMats.telegraphFill}
        />
      </group>
    );
  }

  const supportAuraColor = item.isRare
    ? '#E6C98B'
    : item.eliteModifier === 'ELECTRIFIED'
      ? '#facc15'
      : item.eliteModifier === 'REGENERATING'
        ? '#34d399'
        : item.eliteModifier === 'FRACTURE_INFUSED'
          ? '#c084fc'
          : '#83BCCB';

  return (
    <group ref={rootRef} visible={false}>
      {!diag.hideContactShadows && (
        <mesh
          ref={shadowRef}
          position={[0, 0.042, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[shadowR, shadowR, 1]}
          renderOrder={1}
          geometry={uiGeos.circle20}
          material={uiMats.shadow}
        />
      )}

      {/* Distinctive Species-Specific Emergence Entrance VFX (zero extra useFrame!) */}
      <SpeciesEntranceEffect
        kind={item.kind}
        shadowR={shadowR}
        groupRef={entranceGroupRef}
        itemsRef={entranceItemsRef}
      />

      <mesh
        ref={hitBurstRef}
        position={[0, 1.0, 0]}
        visible={false}
        geometry={uiGeos.ringHexHit}
        material={uiMats.hitBurst}
      />

      <mesh
        ref={supportAuraRef}
        position={[0, 0.054, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowR, shadowR, 1]}
        renderOrder={2}
        visible={false}
        geometry={uiGeos.ringHexNarrow}
        material={getSharedCreatureBasic(supportAuraColor, false, 1, THREE.FrontSide, true, false)}
      />

      {/* Sculpted Treasure Reliquary Disguise for Mimic */}
      {item.kind === 'MIMIC' && (
        <group ref={disguiseCrystalRef} visible={false}>
          <mesh
            position={[0, 0.06, 0]}
            geometry={geos.mimicChestHalf}
            castShadow={castShadows}
            material={getSharedCreatureToon('#FFFFFF', toon3, tex.mimicReliquaryTex, 'mim')}
          />
          <mesh
            position={[0, 0.54, 0]}
            rotation={[Math.PI, 0, 0]}
            geometry={geos.mimicChestHalf}
            material={getSharedCreatureToon('#D8CEF0', toon3, tex.mimicReliquaryTex, 'mim')}
          />
          <mesh
            position={[0, 0.56, -0.46]}
            scale={0.14}
            geometry={uiGeos.unitOcta}
            material={getSharedCreatureStd('#E6C98B', '#E6C98B', 0.85)}
          />
        </group>
      )}

      <mesh
        ref={markRingRef}
        position={[0, 0.058, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowR * 1.18, shadowR * 1.18, 1]}
        renderOrder={2}
        visible={false}
        geometry={uiGeos.ringHexNarrow}
        material={uiMats.markRing}
      />

      {/* Readable Color-Independent Gameplay Combat Telegraphs (Render cleanly above all plazas, pathways, grass & water!) */}
      <group ref={telegraphOuterRef} position={[0, 0.076, 0]} visible={false}>
        {/* Dark Contrast Outline Backing */}
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={3}
          geometry={uiGeos.ringOuter28}
          material={uiMats.telegraphDark}
        />
        {/* Crisp Illuminated Boundary Ring (pulses golden in Perfect Dodge window) */}
        <mesh
          position={[0, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={3}
          geometry={uiGeos.ringInner28}>
          <meshBasicMaterial
            ref={telegraphOuterMatRef}
            color="#F27B52"
            transparent
            opacity={0.94}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-3}
            toneMapped={false}
          />
        </mesh>
        {/* 4 Cardinal Inward-Pointing Diamond Ticks (readable regardless of color vision) */}
        {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, ti) => (
          <mesh
            key={ti}
            position={[Math.cos(ang) * 0.89, 0.008, Math.sin(ang) * 0.89]}
            rotation={[-Math.PI / 2, 0, -ang + Math.PI / 2]}
            scale={[0.075, 0.14, 0.075]}
            renderOrder={3}
            geometry={uiGeos.unitCone3}
            material={uiMats.telegraphTick}
          />
        ))}
      </group>

      {/* Temporary Vulnerability / Exposed Opening Ring */}
      <mesh
        ref={vulnRingRef}
        position={[0, 0.064, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowR * 1.1, shadowR * 1.1, 1]}
        renderOrder={2}
        visible={false}
        geometry={uiGeos.ringHexNarrow}
        material={uiMats.vulnRing}
      />

      {/* Golden Protection Ring for Armored/Shielded Elites */}
      <mesh
        ref={genericArmorRingRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowR, shadowR, 1]}
        renderOrder={2}
        visible={false}
        geometry={uiGeos.ringArmor18}
        material={uiMats.armorRing}
      />
      <mesh
        ref={telegraphRingRef}
        position={[0, 0.07, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[0.94, 0.94, 1]}
        renderOrder={3}
        visible={false}
        geometry={uiGeos.circle28}
        material={uiMats.telegraphFill}
      />

      {/* Directional Charge Corridor with Side Rails, Advancing Fill & Forward Arrow Chevrons */}
      <group ref={telegraphLaneRef} visible={false}>
        <mesh
          position={[-1.0, 0.076, -4.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.12, 9.0, 1]}
          renderOrder={3}
          geometry={uiGeos.unitPlane}
          material={uiMats.laneRail}
        />
        <mesh
          position={[1.0, 0.076, -4.5]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[0.12, 9.0, 1]}
          renderOrder={3}
          geometry={uiGeos.unitPlane}
          material={uiMats.laneRail}
        />
        <mesh
          ref={telegraphLaneFillRef}
          position={[0, 0.08, -2.25]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[1.92, 9.0, 1]}
          renderOrder={3}
          geometry={uiGeos.unitPlane}
          material={uiMats.laneFill}
        />
        {[-2.2, -5.0, -7.8].map((cz, ci) => (
          <mesh
            key={ci}
            position={[0, 0.084, cz]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[0.52, 0.65, 0.52]}
            renderOrder={3}
            geometry={uiGeos.unitCone3}
            material={uiMats.telegraphTick}
          />
        ))}
      </group>

      {/* Cross Cleave Corridor with High-Contrast Ivory Border Outlines & Outward Arrow Tips */}
      <group ref={telegraphCrossRef} position={[0, 0.076, 0]} visible={false}>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[20, 2.5, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossFill}
        />
        <mesh
          position={[0, 0.004, 1.25]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[20, 0.14, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossRail}
        />
        <mesh
          position={[0, 0.004, -1.25]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[20, 0.14, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossRail}
        />
        <mesh
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={[20, 2.5, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossFill}
        />
        <mesh
          position={[1.25, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={[20, 0.14, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossRail}
        />
        <mesh
          position={[-1.25, 0.004, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI / 2]}
          scale={[20, 0.14, 1]}
          renderOrder={2}
          geometry={uiGeos.unitPlane}
          material={uiMats.crossRail}
        />
      </group>

      {item.kind !== 'MOURNING_KING' && (
        <group ref={hpGroupRef} position={[0, barY, 0]}>
          <mesh
            scale={[1.26, 0.13, 0.04]}
            geometry={uiGeos.unitBox}
            material={uiMats.barBack}
          />
          <mesh
            ref={hpFillRef}
            position={[0, 0, 0.025]}
            scale={[1.2, 0.085, 0.025]}
            geometry={uiGeos.unitBox}
            material={getSharedCreatureBasic(item.isRare ? '#F1C57D' : '#f43f5e')}
          />
          <group ref={armorBarGroupRef} position={[0, -0.13, 0]} visible={false}>
            <mesh
              scale={[1.26, 0.09, 0.04]}
              geometry={uiGeos.unitBox}
              material={uiMats.barBack}
            />
            <mesh
              ref={armorFillRef}
              position={[0, 0, 0.025]}
              scale={[1.2, 0.055, 0.025]}
              geometry={uiGeos.unitBox}
              material={uiMats.armorFill}
            />
          </group>
        </group>
      )}

      <mesh
        ref={stunHaloRef}
        position={[0, barY - 0.28, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        visible={false}
        geometry={uiGeos.torusStun}
        material={uiMats.stunHalo}
      />

      {/* Memory-Realm Exposed Supernatural Weak-Point Sigil */}
      <mesh
        ref={memoryWeakSpotRef}
        position={[0, item.kind === 'MOURNING_KING' ? 2.15 : 1.25, 0.58]}
        scale={0.4}
        visible={false}
        geometry={uiGeos.ringHexNarrow}
        material={uiMats.memoryWeak}
      />

      <group ref={bodyAnimRef}>
        {/* Genuine Distant Geometry LOD Proxy (2-mesh recognizable silhouette, zero shadows/outlines/ornaments!) */}
        {item.kind !== 'MOURNING_KING' && (
          <group ref={farLodRef} visible={false}>
            <mesh
              position={[
                0,
                item.kind === 'SHARDHOUND' ||
                item.kind === 'EMBER_FOX' ||
                item.kind === 'CRYSTAL_SCARAB' ||
                item.kind === 'ASTRAL_SERPENT'
                  ? 0.58
                  : 0.72,
                0,
              ]}
              scale={
                item.kind === 'SENTINEL' ||
                item.kind === 'RAVAGER' ||
                item.kind === 'THORN_GUARDIAN'
                  ? [1.55, 1.35, 1.45]
                  : [1.0, 1.0, 1.0]
              }
              geometry={
                item.kind === 'SHARDHOUND' ||
                item.kind === 'EMBER_FOX' ||
                item.kind === 'CRYSTAL_SCARAB' ||
                item.kind === 'ASTRAL_SERPENT'
                  ? geos.lodQuadBody
                  : item.kind === 'WRAITH' ||
                      item.kind === 'LAMENT' ||
                      item.kind === 'DREAM_WEAVER'
                    ? geos.lodFlierBody
                    : geos.lodHumanoidBody
              }
              material={getSharedCreatureToon(
                item.kind === 'SHARDHOUND'
                  ? '#5D2430'
                  : item.kind === 'EMBER_FOX'
                    ? '#D45A36'
                    : item.kind === 'BLOOM'
                      ? '#C9547D'
                      : item.kind === 'SENTINEL'
                        ? '#526074'
                        : item.kind === 'RAVAGER'
                          ? '#6E2235'
                          : item.kind === 'THORN_GUARDIAN'
                            ? '#3E6E4A'
                            : item.kind === 'CRYSTAL_SCARAB'
                              ? '#305B84'
                              : item.kind === 'WRAITH' || item.kind === 'DREAM_WEAVER'
                                ? '#4A3A7C'
                                : item.kind === 'LAMENT' || item.kind === 'ASTRAL_SERPENT'
                                  ? '#2E437A'
                                  : '#2E234A',
                toon3,
              )}
            />
            <mesh
              position={[
                0,
                item.kind === 'SHARDHOUND' ||
                item.kind === 'EMBER_FOX' ||
                item.kind === 'CRYSTAL_SCARAB' ||
                item.kind === 'ASTRAL_SERPENT'
                  ? 0.72
                  : item.kind === 'SENTINEL' ||
                      item.kind === 'RAVAGER' ||
                      item.kind === 'THORN_GUARDIAN'
                    ? 1.9
                    : 1.45,
                item.kind === 'SHARDHOUND' ||
                item.kind === 'EMBER_FOX' ||
                item.kind === 'CRYSTAL_SCARAB' ||
                item.kind === 'ASTRAL_SERPENT'
                  ? -0.52
                  : -0.05,
              ]}
              geometry={geos.lodHumanoidHead}
              material={getSharedCreatureToon(
                item.isRare
                  ? '#F1C57D'
                  : item.kind === 'HOLLOW' || item.kind === 'WRAITH' || item.kind === 'BLOOM'
                    ? '#EFECE6'
                    : item.kind === 'EMBER_FOX'
                      ? '#F7E7C8'
                      : '#83CBD3',
                toon3,
              )}
            />
          </group>
        )}

        <group ref={nearDetailRef}>
        {item.kind === 'HOLLOW' && (
          <HollowSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'SHARDHOUND' && (
          <ShardhoundSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'WRAITH' && (
          <WraithSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'SENTINEL' && (
          <SentinelSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'LAMENT' && (
          <LamentSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'BLOOM' && (
          <BloomSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'MIMIC' && (
          <MimicSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'RAVAGER' && (
          <RavagerSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'EMBER_FOX' && (
          <EmberFoxSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'CRYSTAL_SCARAB' && (
          <CrystalScarabSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'DREAM_WEAVER' && (
          <DreamWeaverSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'THORN_GUARDIAN' && (
          <ThornGuardianSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'ASTRAL_SERPENT' && (
          <AstralSerpentSculptedMesh
            toon3={toon3}
            isRare={Boolean(item.isRare)}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        {item.kind === 'MOURNING_KING' && (
          <ShatteredSeraphBossMesh
            toon3={toon3}
            armorShieldRef={armorShieldRef}
            animRef={animSigRef}
            castShadows={castShadows}
          />
        )}
        </group>
      </group>
    </group>
  );
});

/**
 * Species-Specific Emergence Entrance Presentation (zero per-frame allocation):
 * - Hollow: swirling vertical spectral fabric veils
 * - Shardhound: converging crimson crystal shards
 * - Sentinel: 4 carved stone monolith fragments assembling inward
 * - Wraith/Lament: spiraling cyan-violet ribbons
 * - Bloom: expanding botanical pollen ring (petals unfold directly on model)
 * - Mimic/Ravager/Seraph: fractured celestial assembly seal
 */
function SpeciesEntranceEffect({
  kind,
  shadowR,
  groupRef,
  itemsRef,
}: {
  kind: EnemyKind;
  shadowR: number;
  groupRef: React.RefObject<THREE.Group>;
  itemsRef: React.RefObject<THREE.Group>;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);

  const col =
    kind === 'BLOOM'
      ? '#EAB0C5'
      : kind === 'EMBER_FOX'
        ? '#F27B52'
        : kind === 'THORN_GUARDIAN'
          ? '#6E9B7D'
          : kind === 'SENTINEL' || kind === 'ASTRAL_SERPENT'
            ? '#DDBB79'
            : kind === 'WRAITH' ||
                kind === 'LAMENT' ||
                kind === 'CRYSTAL_SCARAB' ||
                kind === 'DREAM_WEAVER'
              ? '#72C6DE'
              : kind === 'SHARDHOUND'
                ? '#D95B6E'
                : '#8274A7';

  const ringMat = getSharedCreatureBasic(col, true, 0.72, THREE.FrontSide, false, false);
  const itemMat = getSharedCreatureBasic(col, true, 0.78, THREE.DoubleSide, false, false);
  const itemGeo =
    kind === 'HOLLOW' || kind === 'WRAITH' || kind === 'LAMENT'
      ? geos.spiritRibbon
      : kind === 'SENTINEL'
        ? uiGeos.entryBoxSentinel
        : kind === 'BLOOM'
          ? uiGeos.entryDodeca016
          : uiGeos.entryOcta02;

  return (
    <group ref={groupRef} visible={false}>
      <mesh
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[shadowR, shadowR, 1]}
        geometry={uiGeos.ringEntrance}
        material={ringMat}
      />
      <group ref={itemsRef}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={itemGeo} material={itemMat} />
        ))}
      </group>
    </group>
  );
}

/** Elegant Curved Translucent Rune Barrier Band (Zero debug wireframe!) */
function CurvedRuneBarrier({
  shieldRef,
  radius,
  y,
  color = '#E6C98B',
}: {
  shieldRef: React.RefObject<THREE.Group>;
  radius: number;
  y: number;
  color?: string;
}) {
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  return (
    <group ref={shieldRef} position={[0, y, 0]} visible={false}>
      <mesh
        rotation={[0.22, 0, 0.14]}
        scale={radius}
        geometry={uiGeos.torusThin24}
        material={getSharedCreatureBasic(color, true, 0.72, THREE.FrontSide, false, false)}
      />
      <mesh
        rotation={[-0.24, 0.5, -0.18]}
        scale={radius * 0.94}
        geometry={uiGeos.torusThin24}
        material={getSharedCreatureBasic('#FFF0D7', true, 0.5, THREE.FrontSide, false, false)}
      />
      <mesh
        scale={radius}
        geometry={uiGeos.shieldCyl}
        material={getSharedCreatureBasic(color, true, 0.14, THREE.DoubleSide, false)}
      />
    </group>
  );
}

// ============================================================================
// 1. PORCELAIN HOLLOW — Sculpted Noh Mask, Layered Robes & Spirit Ribbons
// ============================================================================
function HollowSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForeRef = useRef<THREE.Group>(null);
  const rightForeRef = useRef<THREE.Group>(null);
  const ribbonRef = useRef<THREE.Group>(null);
  const charmRef = useRef<THREE.Mesh>(null);

  const sharedMats = useMemo(
    () => getSharedHollowMaterials(toon3, tex.porcelainMask),
    [tex.porcelainMask, toon3],
  );
  const cloakMat = isRare ? sharedMats.rare.cloak : sharedMats.normal.cloak;
  const maskMat = isRare ? sharedMats.rare.mask : sharedMats.normal.mask;

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (headRef.current) {
      // Expressive Noh mask orientation: snaps back on hit, droops sideways when stunned/recovering, tilts curiously when roaming
      headRef.current.rotation.z =
        hitU > 0
          ? 0.34 * hitU
          : a.stunned
            ? 0.26 + Math.sin(t * 7.5) * 0.12
            : a.telegraph > 0
              ? 0
              : Math.sin(t * 1.9) * (a.roaming ? 0.2 : 0.11);
      headRef.current.rotation.x =
        hitU > 0
          ? -0.38 * hitU
          : a.stunned
            ? 0.36
            : a.attack > 0
              ? 0.28
              : a.recovery
                ? 0.32
                : 0.08;
    }
    if (leftArmRef.current && rightArmRef.current) {
      const stride = a.moving ? Math.sin(t * (a.roaming ? 5.5 : 9.5)) * 0.42 : Math.sin(t * 2.1) * 0.08;
      const windup = a.telegraph > 0 ? -1.18 * a.telegraph : 0;
      const slash = a.attack > 0 ? 0.96 : 0;
      const flinch = hitU * -0.52;
      leftArmRef.current.rotation.x = 0.32 + stride + windup + slash + flinch;
      rightArmRef.current.rotation.x = 0.32 - stride + windup + slash + flinch;
      leftArmRef.current.rotation.z = hitU * -0.34 + (a.stunned ? -0.22 : 0);
      rightArmRef.current.rotation.z = hitU * 0.34 + (a.stunned ? 0.22 : 0);
      if (leftForeRef.current && rightForeRef.current) {
        const elbow = a.attack > 0 ? -0.15 : a.telegraph > 0 ? -0.95 : -0.45;
        leftForeRef.current.rotation.x = elbow;
        rightForeRef.current.rotation.x = elbow;
      }
    }
    if (ribbonRef.current && !a.farLod) {
      ribbonRef.current.rotation.x =
        0.18 + hitU * 0.55 + (a.attack > 0 ? 0.35 : 0) + Math.sin(t * 4.2) * 0.16;
    }
    if (charmRef.current && !a.farLod) {
      charmRef.current.rotation.y = t * (hitU > 0 ? 9.5 : 2.4);
      charmRef.current.position.y = 1.42 + hitU * 0.18 + Math.sin(t * 3.1) * 0.08;
    }
  });

  return (
    <group>
      {/* Flared Sculpted Spirit Cloak Torso */}
      <mesh position={[0, 0.28, 0]} geometry={geos.hollowTorso} material={cloakMat} castShadow={castShadows} />
      <mesh
        position={[0, 0.28, 0]}
        geometry={geos.hollowTorso}
        scale={1.045}
        material={getSharedCreatureBasic('#120E20', false, 1, THREE.BackSide)}
      />
      {/* Layered Scalloped Outer Robe Skirt Panels */}
      {[0, Math.PI / 2, Math.PI, -Math.PI / 2].map((ang, i) => (
        <mesh
          key={`sk-${i}`}
          position={[Math.sin(ang) * 0.2, 0.78, Math.cos(ang) * 0.2]}
          rotation={[0, ang, 0]}
          geometry={geos.hollowSkirtPanel}
          material={getSharedCreatureToon(
            i % 2 === 0 ? (isRare ? '#7A4E99' : '#3E2F63') : (isRare ? '#E6C98B' : '#B97078'),
            toon3,
          )}
        />
      ))}
      {/* Layered Obi Sash */}
      <mesh
        position={[0, 0.78, 0]}
        scale={0.215}
        geometry={uiGeos.torusMed14}
        material={getSharedCreatureToon(isRare ? '#E6C98B' : '#B97078', toon3)}
      />
      {/* Flowing S-Curved Spirit Ribbons */}
      <group ref={ribbonRef} position={[0, 0.84, 0.22]}>
        <mesh
          position={[-0.12, 0, 0]}
          rotation={[0.15, 0, -0.14]}
          geometry={geos.spiritRibbon}
          material={getSharedCreatureToon(isRare ? '#E6C98B' : '#82759F', toon3)}
        />
        <mesh
          position={[0.12, 0, 0]}
          rotation={[0.15, 0, 0.14]}
          geometry={geos.spiritRibbon}
          material={getSharedCreatureToon(isRare ? '#E6C98B' : '#82759F', toon3)}
        />
      </group>
      {/* Floating Spirit Ornament Talisman */}
      <mesh
        ref={charmRef}
        position={[0.38, 1.42, 0.16]}
        scale={0.09}
        geometry={uiGeos.unitOcta}
        material={getSharedCreatureStd(
          isRare ? '#F1C57D' : '#D78FA5',
          isRare ? '#E6C98B' : '#B97078',
          1.25,
        )}
      />

      {/* Articulated Two-Joint Flowing Sleeves & Sculpted Spirit Claws */}
      <group ref={leftArmRef} position={[-0.27, 1.14, -0.02]}>
        <mesh position={[-0.03, -0.16, 0]} geometry={geos.armoredLimb} scale={[0.55, 0.42, 0.55]} material={cloakMat} />
        <group ref={leftForeRef} position={[-0.04, -0.32, -0.02]}>
          <mesh
            position={[0, -0.16, -0.04]}
            geometry={geos.curvedHorn}
            scale={[1.2, 1.3, 1.1]}
            rotation={[Math.PI, 0, -0.1]}
            material={getSharedCreatureToon('#18122B', toon3)}
          />
        </group>
      </group>
      <group ref={rightArmRef} position={[0.27, 1.14, -0.02]}>
        <mesh position={[0.03, -0.16, 0]} geometry={geos.armoredLimb} scale={[0.55, 0.42, 0.55]} material={cloakMat} />
        <group ref={rightForeRef} position={[0.04, -0.32, -0.02]}>
          <mesh
            position={[0, -0.16, -0.04]}
            geometry={geos.curvedHorn}
            scale={[1.2, 1.3, 1.1]}
            rotation={[Math.PI, 0, 0.1]}
            material={getSharedCreatureToon('#18122B', toon3)}
          />
        </group>
      </group>

      {/* Sculpted Porcelain Noh Mask + Curved Swept Horns + Rare Laurel Crown */}
      <group ref={headRef} position={[0, 1.48, -0.08]}>
        <mesh geometry={geos.hollowMask} material={maskMat} castShadow={castShadows} />
        <mesh
          geometry={geos.hollowMask}
          scale={1.045}
          material={getSharedCreatureBasic('#141022', false, 1, THREE.BackSide)}
        />
        <mesh position={[-0.11, 0.28, 0.02]} rotation={[-0.15, 0, 0.25]} geometry={geos.curvedHorn} material={maskMat} />
        <mesh position={[0.11, 0.28, 0.02]} rotation={[-0.15, Math.PI, -0.25]} geometry={geos.curvedHorn} material={maskMat} />
        {isRare && (
          <mesh
            position={[0, 0.36, 0]}
            rotation={[0.2, 0, 0]}
            scale={0.16}
            geometry={uiGeos.torusThin16}
            material={getSharedCreatureStd('#E6C98B', '#E6C98B', 0.65, 0.6, 0.3)}
          />
        )}
        <mesh
          position={[-0.07, 0.03, -0.155]}
          rotation={[0, 0, -0.22]}
          scale={[0.078, 0.028, 0.018]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic(isRare ? '#F1C57D' : '#F27B52', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.07, 0.03, -0.155]}
          rotation={[0, 0, 0.22]}
          scale={[0.078, 0.028, 0.018]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic(isRare ? '#F1C57D' : '#F27B52', false, 1, THREE.FrontSide, true, false)}
        />
      </group>
    </group>
  );
}

// ============================================================================
// 2. SHARDHOUND — Crystalline Wolf Quadruped with Shoulder Armor & 3-Seg Tail
// ============================================================================
function ShardhoundSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const headRef = useRef<THREE.Group>(null);
  const tail1Ref = useRef<THREE.Group>(null);
  const tail2Ref = useRef<THREE.Group>(null);
  const flRef = useRef<THREE.Group>(null);
  const frRef = useRef<THREE.Group>(null);
  const blRef = useRef<THREE.Group>(null);
  const brRef = useRef<THREE.Group>(null);
  const flLowRef = useRef<THREE.Group>(null);
  const frLowRef = useRef<THREE.Group>(null);
  const blLowRef = useRef<THREE.Group>(null);
  const brLowRef = useRef<THREE.Group>(null);

  const furCol = isRare ? '#4A3168' : '#5D2430';
  const darkCol = isRare ? '#231636' : '#2C131A';
  const crystalCol = isRare ? '#F1C57D' : '#D95B6E';

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const freq = a.roaming ? 7.2 : 12.8;
    const amp = a.moving ? (a.roaming ? 0.44 : 0.76) : 0.04;
    const ph = t * freq;

    if (flRef.current && frRef.current && blRef.current && brRef.current) {
      if (a.telegraphType === 'charge' && a.telegraph > 0) {
        // Deep predatory crouch coil before pounce
        flRef.current.rotation.x = -0.62 * a.telegraph;
        frRef.current.rotation.x = -0.62 * a.telegraph;
        blRef.current.rotation.x = 0.65 * a.telegraph;
        brRef.current.rotation.x = 0.65 * a.telegraph;
        if (flLowRef.current && frLowRef.current && blLowRef.current && brLowRef.current) {
          flLowRef.current.rotation.x = 0.72 * a.telegraph;
          frLowRef.current.rotation.x = 0.72 * a.telegraph;
          blLowRef.current.rotation.x = -0.72 * a.telegraph;
          brLowRef.current.rotation.x = -0.72 * a.telegraph;
        }
      } else if (a.attack > 0 || a.y > 0.16) {
        // Mid-pounce stretched front & rear legs
        flRef.current.rotation.x = -0.82;
        frRef.current.rotation.x = -0.82;
        blRef.current.rotation.x = 0.74;
        brRef.current.rotation.x = 0.74;
        if (flLowRef.current && frLowRef.current && blLowRef.current && brLowRef.current) {
          flLowRef.current.rotation.x = 0.2;
          frLowRef.current.rotation.x = 0.2;
          blLowRef.current.rotation.x = -0.2;
          brLowRef.current.rotation.x = -0.2;
        }
      } else {
        flRef.current.rotation.x = Math.sin(ph) * amp;
        brRef.current.rotation.x = Math.sin(ph + 0.35) * amp;
        frRef.current.rotation.x = Math.sin(ph + Math.PI) * amp;
        blRef.current.rotation.x = Math.sin(ph + Math.PI + 0.35) * amp;
        if (flLowRef.current && frLowRef.current && blLowRef.current && brLowRef.current) {
          flLowRef.current.rotation.x = Math.max(0, -Math.cos(ph) * amp * 0.85);
          frLowRef.current.rotation.x = Math.max(0, -Math.cos(ph + Math.PI) * amp * 0.85);
          blLowRef.current.rotation.x = -Math.max(0, Math.cos(ph + Math.PI) * amp * 0.75);
          brLowRef.current.rotation.x = -Math.max(0, Math.cos(ph) * amp * 0.75);
        }
      }
    }
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (hitU > 0 && flRef.current && frRef.current && blRef.current && brRef.current) {
      // Visceral quadruped recoil bracing forelegs & arching back on hit
      flRef.current.rotation.x = 0.45 * hitU;
      frRef.current.rotation.x = 0.45 * hitU;
      blRef.current.rotation.x = -0.35 * hitU;
      brRef.current.rotation.x = -0.35 * hitU;
    }
    if (headRef.current) {
      headRef.current.rotation.x =
        hitU > 0
          ? -0.44 * hitU
          : a.stunned
            ? 0.38
            : a.attack > 0
              ? 0.24
              : a.telegraph > 0
                ? -0.22 * a.telegraph
                : Math.sin(t * 2.4) * 0.05;
      headRef.current.rotation.y =
        hitU > 0 ? 0.32 * hitU : a.roaming ? Math.sin(t * 1.4) * 0.2 : 0;
    }
    if (tail1Ref.current && !a.farLod) {
      const wagFreq = hitU > 0 ? 18 : a.moving ? 9.5 : 3.4;
      tail1Ref.current.rotation.y = Math.sin(t * wagFreq) * (hitU > 0 ? 0.55 : 0.28);
      tail1Ref.current.rotation.x =
        0.32 + (a.stunned ? -0.45 : a.telegraph > 0 ? 0.34 : hitU * 0.42);
      if (tail2Ref.current) {
        tail2Ref.current.rotation.y = Math.sin(t * wagFreq - 0.8) * (hitU > 0 ? 0.62 : 0.36);
      }
    }
  });

  const legs: Array<{
    upperRef: React.RefObject<THREE.Group>;
    lowerRef: React.RefObject<THREE.Group>;
    pos: [number, number, number];
  }> = [
    {upperRef: flRef, lowerRef: flLowRef, pos: [-0.23, 0.58, -0.34]},
    {upperRef: frRef, lowerRef: frLowRef, pos: [0.23, 0.58, -0.34]},
    {upperRef: blRef, lowerRef: blLowRef, pos: [-0.22, 0.56, 0.36]},
    {upperRef: brRef, lowerRef: brLowRef, pos: [0.22, 0.56, 0.36]},
  ];

  return (
    <group>
      {/* Sculpted Tapered Wolf Ribcage & Haunches */}
      <mesh
        position={[0, 0.62, 0]}
        geometry={geos.houndTorso}
        castShadow={castShadows}
        material={getSharedCreatureToon(furCol, toon3)}
      />
      <mesh
        position={[0, 0.62, 0]}
        geometry={geos.houndTorso}
        scale={1.045}
        material={getSharedCreatureBasic('#120A0E', false, 1, THREE.BackSide)}
      />

      {/* Crystalline Shoulder Armor Plates Framing Front Shoulders */}
      {[-0.29, 0.29].map((sx, i) => (
        <mesh
          key={`hsh-${i}`}
          position={[sx, 0.68, -0.28]}
          rotation={[0.1, i === 0 ? -0.35 : 0.35, i === 0 ? 0.24 : -0.24]}
          geometry={geos.houndShoulderArmor}
          material={getSharedCreatureStd(crystalCol, crystalCol, 0.65)}
        />
      ))}

      {/* Layered Crystalline Dorsal Armor Ridge */}
      {[
        [0, 0.9, -0.22, 0.24, -0.35],
        [0, 0.88, 0.08, 0.2, -0.45],
        [0, 0.82, 0.34, 0.16, -0.52],
      ].map(([cx, cy, cz, sc, rx], i) => (
        <mesh
          key={i}
          position={[cx, cy, cz]}
          rotation={[rx, 0, 0]}
          scale={sc}
          geometry={uiGeos.unitOcta}
          material={getSharedCreatureStd(crystalCol, crystalCol, 1.1)}
        />
      ))}

      {/* Sculpted Wolf Neck, Snout, Angular Crystal Ears & Luminous Eyes */}
      <group ref={headRef} position={[0, 0.78, -0.56]}>
        <mesh
          geometry={geos.houndHead}
          castShadow={castShadows}
          material={getSharedCreatureToon(darkCol, toon3)}
        />
        <mesh
          geometry={geos.houndHead}
          scale={1.05}
          material={getSharedCreatureBasic('#0b080c', false, 1, THREE.BackSide)}
        />
        <mesh
          geometry={geos.houndEar}
          position={[-0.12, 0.14, 0.04]}
          rotation={[-0.25, 0.2, 0.28]}
          material={getSharedCreatureStd(crystalCol, crystalCol, 0.85)}
        />
        <mesh
          geometry={geos.houndEar}
          position={[0.12, 0.14, 0.04]}
          rotation={[-0.25, -0.2, -0.28]}
          material={getSharedCreatureStd(crystalCol, crystalCol, 0.85)}
        />
        <mesh
          position={[-0.085, 0.055, -0.18]}
          scale={0.036}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.085, 0.055, -0.18]}
          scale={0.036}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {/* Four Two-Joint Articulated Sculpted Quadruped Legs */}
      {legs.map((lg, i) => (
        <group key={i} ref={lg.upperRef} position={lg.pos}>
          <mesh
            position={[0, -0.3, 0]}
            geometry={geos.houndLimbSeg}
            material={getSharedCreatureToon(furCol, toon3)}
          />
          <group ref={lg.lowerRef} position={[0, -0.28, 0]}>
            <mesh
              position={[0, -0.28, -0.02]}
              geometry={geos.houndLimbSeg}
              scale={[0.78, 0.88, 0.78]}
              material={getSharedCreatureToon(darkCol, toon3)}
            />
            <mesh
              position={[0, -0.27, -0.07]}
              scale={[0.061, 0.034, 0.088]}
              geometry={uiGeos.unitDodeca}
              material={getSharedCreatureToon('#181218', toon3)}
            />
          </group>
        </group>
      ))}

      {/* Segmented Wave-Animated Crystal-Plume Tail */}
      <group ref={tail1Ref} position={[0, 0.66, 0.56]} rotation={[0.32, 0, 0]}>
        <mesh
          position={[0, 0.04, 0.14]}
          rotation={[1.25, 0, 0]}
          geometry={geos.houndLimbSeg}
          scale={[0.8, 0.9, 0.8]}
          material={getSharedCreatureToon(darkCol, toon3)}
        />
        <group ref={tail2Ref} position={[0, 0.12, 0.3]}>
          <mesh
            position={[0, 0.06, 0.14]}
            rotation={[1.05, 0, 0]}
            geometry={geos.houndLimbSeg}
            scale={[0.65, 0.85, 0.65]}
            material={getSharedCreatureToon(furCol, toon3)}
          />
          <mesh
            position={[0, 0.16, 0.32]}
            rotation={[0.6, 0, 0]}
            scale={0.11}
            geometry={uiGeos.unitOcta}
            material={getSharedCreatureStd(crystalCol, crystalCol, 1.15)}
          />
        </group>
      </group>
    </group>
  );
}

// ============================================================================
// 3. LANTERN WRAITH — Sculpted Mask, Flowing S-Ribbons & Casting Sleeves
// ============================================================================
function WraithSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const ribbonsRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const lanternRef = useRef<THREE.Group>(null);
  const lanternMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const leftCastRef = useRef<THREE.Group>(null);
  const rightCastRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (haloRef.current) {
      haloRef.current.rotation.z = t * (hitU > 0 ? 7.0 : a.telegraph > 0 ? 3.4 : 1.1);
      const hSc = 1 + hitU * 0.22 + a.telegraph * 0.14;
      haloRef.current.scale.setScalar(hSc);
    }
    if (ribbonsRef.current && !a.farLod) {
      ribbonsRef.current.rotation.x = 0.16 + hitU * 0.55 + Math.sin(t * 3.4) * 0.16;
      ribbonsRef.current.rotation.z = hitU * Math.sin(t * 26) * 0.25;
    }
    if (leftCastRef.current && rightCastRef.current) {
      const castRaise =
        hitU > 0
          ? -0.65 * hitU
          : a.stunned
            ? 0.35
            : a.telegraph > 0
              ? -1.15 * a.telegraph
              : a.attack > 0
                ? -0.8
                : 0;
      leftCastRef.current.rotation.x = 0.25 + castRaise + Math.sin(t * 2.6) * 0.1;
      rightCastRef.current.rotation.x = 0.25 + castRaise + Math.cos(t * 2.6) * 0.1;
    }
    if (lanternRef.current) {
      lanternRef.current.position.y = 0.72 + hitU * 0.16 + Math.sin(t * 3.8) * 0.08;
      lanternRef.current.position.z =
        a.attack > 0 ? -0.78 : a.telegraph > 0 ? -0.32 : -0.46;
    }
    if (lanternMatRef.current) {
      lanternMatRef.current.emissiveIntensity = 1.45 + hitU * 1.4 + a.telegraph * 0.9;
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.0, 0]}
        geometry={geos.wraithMantle}
        castShadow={castShadows}
        material={getSharedCreatureToon(isRare ? '#4A3A7C' : '#31325C', toon3, null, '', true)}
      />
      <mesh
        position={[0, 1.06, 0]}
        scale={0.26}
        geometry={uiGeos.torusMed14}
        material={getSharedCreatureToon(isRare ? '#E6C98B' : '#8274A7', toon3)}
      />

      {/* Flowing Sculpted Spellcasting Sleeves */}
      <group ref={leftCastRef} position={[-0.28, 1.02, -0.02]}>
        <mesh
          position={[-0.06, -0.22, -0.06]}
          geometry={geos.hollowSkirtPanel}
          scale={[0.72, 0.72, 0.72]}
          rotation={[0.2, 0, -0.35]}
          material={getSharedCreatureToon(isRare ? '#5D4899' : '#3E3F73', toon3)}
        />
      </group>
      <group ref={rightCastRef} position={[0.28, 1.02, -0.02]}>
        <mesh
          position={[0.06, -0.22, -0.06]}
          geometry={geos.hollowSkirtPanel}
          scale={[0.72, 0.72, 0.72]}
          rotation={[0.2, 0, 0.35]}
          material={getSharedCreatureToon(isRare ? '#5D4899' : '#3E3F73', toon3)}
        />
      </group>

      {/* Flowing S-Curved Spirit Ribbons */}
      <group ref={ribbonsRef} position={[0, 0.72, 0.24]}>
        {[-0.22, 0, 0.22].map((rx, i) => (
          <mesh
            key={i}
            position={[rx, 0, 0.05]}
            rotation={[0.22, 0, rx * 0.5]}
            geometry={geos.spiritRibbon}
            material={getSharedCreatureBasic(i === 1 ? '#83CBD3' : '#A996D6', true, 0.72, THREE.FrontSide, false)}
          />
        ))}
      </group>

      <group position={[0, 1.38, -0.06]}>
        <mesh
          geometry={geos.wraithMask}
          castShadow={castShadows}
          material={getSharedCreatureToon('#FFFFFF', toon3, tex.wraithMaskTex, 'wm')}
        />
        <mesh
          position={[-0.075, 0.02, -0.14]}
          scale={0.028}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic(isRare ? '#F1C57D' : '#83CBD3', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.075, 0.02, -0.14]}
          scale={0.028}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic(isRare ? '#F1C57D' : '#83CBD3', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      <mesh
        ref={haloRef}
        position={[0, 1.24, 0.22]}
        rotation={[0.35, 0, 0]}
        scale={0.56}
        geometry={uiGeos.torusThin24}
        material={getSharedCreatureStd(
          isRare ? '#E6C98B' : '#A996D6',
          isRare ? '#E6C98B' : '#8274A7',
          1.15,
        )}
      />

      <group ref={lanternRef} position={[0, 0.72, -0.46]}>
        <mesh scale={0.17} geometry={uiGeos.unitOcta}>
          <meshStandardMaterial
            ref={lanternMatRef}
            color="#E8D8FF"
            emissive={isRare ? '#F1C57D' : '#A855F7'}
            emissiveIntensity={1.5}
          />
        </mesh>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          scale={0.24}
          geometry={uiGeos.torusThin24}
          material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.55, 0.35)}
        />
      </group>
    </group>
  );
}

// ============================================================================
// 4. BLOOM ECHO — Dual-Ring Unfolding Botanical Petals & Expressive Face
// ============================================================================
function BloomSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const corollaRef = useRef<THREE.Group>(null);
  const outerPetalsRef = useRef<Array<THREE.Group | null>>([]);
  const innerPetalsRef = useRef<Array<THREE.Group | null>>([]);
  const vinesRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (corollaRef.current) {
      corollaRef.current.rotation.z =
        hitU * 0.28 + Math.sin(t * (a.stunned ? 4.5 : 2.1)) * (a.stunned ? 0.16 : 0.08);
      corollaRef.current.rotation.x = hitU * -0.26 + (a.stunned ? 0.28 : 0);
    }
    // Bud unfolds on emergence, snaps defensively shut on hitFlash, droops on stun, blooms wide on spore release
    const spawnClosed = a.spawnProgress < 1 ? (1 - a.spawnProgress) * 0.58 : 0;
    const outerTilt =
      hitU > 0
        ? Math.max(0.14, 0.68 - hitU * 0.44)
        : a.stunned
          ? 1.18
          : a.telegraph > 0
            ? 0.24 + (1 - a.telegraph) * 0.45
            : a.attack > 0
              ? 1.08
              : Math.max(0.15, 0.72 + Math.sin(t * 2.4) * 0.1 - spawnClosed);
    for (let i = 0; i < 6; i++) {
      const pg = outerPetalsRef.current[i];
      if (pg) pg.rotation.x = outerTilt;
    }
    for (let i = 0; i < 5; i++) {
      const pg = innerPetalsRef.current[i];
      if (pg) pg.rotation.x = Math.max(0.12, outerTilt * 0.68);
    }
    if (vinesRef.current && !a.farLod) {
      vinesRef.current.rotation.y = Math.sin(t * (hitU > 0 ? 12 : 2.6)) * (hitU > 0 ? 0.45 : 0.22);
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.0, 0]}
        geometry={geos.bloomStem}
        castShadow={castShadows}
        material={getSharedCreatureToon('#294B43', toon3)}
      />
      {[0, 1.55, 3.1, 4.7].map((ang, i) => (
        <mesh
          key={i}
          position={[Math.cos(ang) * 0.36, 0.1, Math.sin(ang) * 0.36]}
          rotation={[0.4, -ang, 1.1]}
          scale={[0.065, 0.52, 0.065]}
          geometry={uiGeos.unitCyl7}
          material={getSharedCreatureToon('#213D36', toon3)}
        />
      ))}
      <group ref={vinesRef} position={[0, 0.92, 0]}>
        {[-1, 1].map((side, i) => (
          <mesh
            key={i}
            position={[side * 0.26, -0.02, -0.06]}
            rotation={[0.32, side * 0.2, side * -1.05]}
            geometry={geos.bloomLeafLimb}
            material={getSharedCreatureToon('#628E59', toon3)}
          />
        ))}
      </group>

      <group ref={corollaRef} position={[0, 1.24, 0]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2;
          return (
            <group key={`op-${i}`} rotation={[0, ang, 0]}>
              <group
                ref={(el) => {
                  outerPetalsRef.current[i] = el;
                }}
                position={[0, 0, 0.18]}
                rotation={[0.72, 0, 0]}>
                <mesh
                  geometry={geos.bloomPetal}
                  material={getSharedCreatureToon(
                    isRare ? '#F6D8B5' : '#FFFFFF',
                    toon3,
                    tex.bloomPetalTex,
                    'bp',
                  )}
                />
              </group>
            </group>
          );
        })}
        {[0, 1, 2, 3, 4].map((i) => {
          const ang = (i / 5) * Math.PI * 2 + 0.32;
          return (
            <group key={`ip-${i}`} rotation={[0, ang, 0]}>
              <group
                ref={(el) => {
                  innerPetalsRef.current[i] = el;
                }}
                position={[0, 0.06, 0.13]}
                rotation={[0.48, 0, 0]}>
                <mesh
                  geometry={geos.bloomPetal}
                  scale={0.68}
                  material={getSharedCreatureToon(
                    isRare ? '#83CBD3' : '#F7EBD7',
                    toon3,
                    tex.bloomPetalTex,
                    'bp',
                  )}
                />
              </group>
            </group>
          );
        })}

        <mesh
          position={[0, 0.15, 0]}
          geometry={geos.hollowMask}
          scale={[1.15, 0.85, 1.15]}
          castShadow={castShadows}
          material={getSharedCreatureToon('#FFFFFF', toon3, tex.bloomFaceTex, 'bf')}
        />
        <mesh
          position={[-0.08, 0.17, -0.2]}
          scale={0.036}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic(isRare ? '#83CBD3' : '#C64C45', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.08, 0.17, -0.2]}
          scale={0.036}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic(isRare ? '#83CBD3' : '#C64C45', false, 1, THREE.FrontSide, true, false)}
        />
      </group>
    </group>
  );
}

// ============================================================================
// 5. STONE SENTINEL — Curved Stone Armor, Central Core, Sculpted Helm & Aegis
// ============================================================================
function SentinelSculptedMesh({
  toon3,
  isRare,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const shieldArmRef = useRef<THREE.Group>(null);
  const weaponArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const stride = a.moving ? Math.sin(t * 6.2) * 0.36 : 0;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = stride;
      rightLegRef.current.rotation.x = -stride;
    }
    if (weaponArmRef.current) {
      weaponArmRef.current.rotation.x =
        a.stunned
          ? 0.68
          : a.telegraph > 0
            ? -1.65 * a.telegraph
            : a.attack > 0
              ? 0.96
              : a.recovery
                ? 0.58
                : -stride * 0.5 + hitU * -0.22;
    }
    if (shieldArmRef.current) {
      // Braces kite shield sharply forward when struck with armor intact; drops open when armor broken or stunned!
      shieldArmRef.current.rotation.y =
        a.stunned || a.armorRatio <= 0
          ? -0.58
          : hitU > 0
            ? 0.42 * hitU
            : a.telegraph > 0
              ? 0.38 * a.telegraph
              : 0;
      shieldArmRef.current.rotation.x = a.stunned ? 0.34 : 0;
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.72, 0]}
        geometry={geos.sentinelTorso}
        castShadow={castShadows}
        material={getSharedCreatureToon(
          isRare ? '#D5C7E8' : '#FFFFFF',
          toon3,
          tex.sentinelRuneArmor,
          'sent',
        )}
      />
      <mesh
        position={[0, 0.72, 0]}
        geometry={geos.sentinelTorso}
        scale={1.038}
        material={getSharedCreatureBasic('#111622', false, 1, THREE.BackSide)}
      />

      {/* Curved Sculpted Stone Shoulder Pauldrons (Zero rectangular boxes!) */}
      {[-0.68, 0.68].map((sx, i) => (
        <group key={i} position={[sx, 1.72, 0]} rotation={[0, 0, i === 0 ? 0.32 : -0.32]}>
          <mesh
            geometry={geos.curvedPauldron}
            material={getSharedCreatureToon('#D2D7E2', toon3, tex.sentinelRuneArmor, 'sent')}
          />
          <mesh
            position={[0, 0.21, 0]}
            scale={0.375}
            geometry={uiGeos.torusMed22Half}
            material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.58, 0.34)}
          />
        </group>
      ))}

      {/* Central Front Ceremonial Chest Core (-Z) */}
      <mesh
        position={[0, 1.38, -0.58]}
        rotation={[0, 0, Math.PI / 4]}
        scale={0.18}
        geometry={uiGeos.unitOcta}
        material={getSharedCreatureStd('#E6C98B', '#F1C57D', 1.35)}
      />

      {/* Glowing Exposed Rear Weak-Point Core (+Z back!) */}
      <mesh
        position={[0, 1.32, 0.56]}
        rotation={[0, 0, Math.PI / 4]}
        scale={0.24}
        geometry={uiGeos.unitOcta}
        material={getSharedCreatureStd('#83CBD3', '#38bdf8', 2.0, 0, 0.5, false, 1, false, false)}
      />

      {/* Sculpted Ceremonial Flared Stone Knight Helm */}
      <group position={[0, 1.9, -0.04]}>
        <mesh
          geometry={geos.sentinelHelm}
          castShadow={castShadows}
          material={getSharedCreatureToon('#3E495C', toon3)}
        />
        <mesh
          position={[0, 0.44, 0]}
          scale={0.22}
          geometry={uiGeos.torusThin16}
          material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.55, 0.35)}
        />
        <mesh
          position={[0, 0.22, -0.27]}
          scale={[0.3, 0.07, 0.04]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic(isRare ? '#F1C57D' : '#F27B52', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {/* Articulated Left Arm + Ornate Kite Aegis Shield (-Z Front) */}
      <group ref={shieldArmRef} position={[-0.64, 1.38, -0.16]}>
        <mesh
          position={[0, -0.55, -0.1]}
          geometry={geos.armoredLimb}
          scale={[0.85, 0.85, 0.85]}
          material={getSharedCreatureToon('#364152', toon3)}
        />
        <group position={[0.26, -0.22, -0.44]} rotation={[0, 0.14, 0]}>
          <mesh
            geometry={geos.sentinelShield}
            castShadow={castShadows}
            material={getSharedCreatureToon('#D8DCE6', toon3, tex.sentinelRuneArmor, 'sent')}
          />
          <mesh
            position={[0, 0.12, -0.1]}
            rotation={[0, 0, Math.PI / 4]}
            scale={[0.22, 0.22, 0.04]}
            geometry={uiGeos.unitBox}
            material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.6, 0.32)}
          />
        </group>
      </group>

      {/* Articulated Right Halberd-Maul Arm */}
      <group ref={weaponArmRef} position={[0.74, 1.5, -0.05]}>
        <mesh
          position={[0, -0.58, -0.06]}
          geometry={geos.armoredLimb}
          scale={[0.85, 0.88, 0.85]}
          material={getSharedCreatureToon('#364152', toon3)}
        />
        <mesh
          position={[0, -0.52, -0.48]}
          rotation={[1.2, 0, 0]}
          scale={[0.055, 1.55, 0.055]}
          geometry={uiGeos.unitCyl7}
          material={getSharedCreatureToon('#49382F', toon3)}
        />
        <mesh
          position={[0, -0.72, -1.06]}
          geometry={geos.curvedPauldron}
          scale={[0.85, 0.95, 0.68]}
          material={getSharedCreatureToon('#647486', toon3)}
        />
      </group>

      {/* Sculpted Tapered Stone Greave Legs */}
      <group ref={leftLegRef} position={[-0.28, 0.72, 0]}>
        <mesh
          position={[0, -0.72, 0]}
          geometry={geos.armoredLimb}
          scale={[1.02, 0.96, 1.02]}
          material={getSharedCreatureToon('#2C3546', toon3)}
        />
      </group>
      <group ref={rightLegRef} position={[0.28, 0.72, 0]}>
        <mesh
          position={[0, -0.72, 0]}
          geometry={geos.armoredLimb}
          scale={[1.02, 0.96, 1.02]}
          material={getSharedCreatureToon('#2C3546', toon3)}
        />
      </group>

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={1.26} y={1.32} />
    </group>
  );
}

// ============================================================================
// 6. LAMENT SUPPORT — Robed Spirit Cantor, Golden Chime Arch & Orbiting Runes
// ============================================================================
function LamentSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const ringRef = useRef<THREE.Group>(null);
  const armsRef = useRef<THREE.Group>(null);
  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (ringRef.current) {
      ringRef.current.rotation.y = a.t * (hitU > 0 ? 7.5 : a.telegraph > 0 ? 4.4 : 1.7);
      ringRef.current.rotation.z = hitU * 0.35 + (a.stunned ? 0.25 : 0);
    }
    if (armsRef.current) {
      armsRef.current.rotation.x =
        hitU > 0
          ? -0.55 * hitU
          : a.stunned
            ? 0.42
            : a.telegraph > 0
              ? -0.95 * a.telegraph
              : Math.sin(a.t * 2.2) * 0.1;
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.14, 0]}
        geometry={geos.lamentRobe}
        castShadow={castShadows}
        material={getSharedCreatureToon(isRare ? '#3A586E' : '#264463', toon3, null, '', true)}
      />
      <mesh
        position={[0, 1.38, 0]}
        scale={0.26}
        geometry={uiGeos.torusMed14}
        material={getSharedCreatureToon('#83BCCB', toon3)}
      />
      <mesh
        position={[0, 1.48, 0.18]}
        rotation={[0.14, 0, 0]}
        geometry={uiGeos.torusMed22Half}
        material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.6, 0.32)}
      />
      <group ref={armsRef} position={[0, 1.3, -0.06]}>
        <mesh
          position={[-0.28, -0.08, -0.08]}
          geometry={geos.hollowSkirtPanel}
          scale={[0.68, 0.68, 0.68]}
          rotation={[0.3, 0, -0.35]}
          material={getSharedCreatureToon('#365A73', toon3)}
        />
        <mesh
          position={[0.28, -0.08, -0.08]}
          geometry={geos.hollowSkirtPanel}
          scale={[0.68, 0.68, 0.68]}
          rotation={[0.3, 0, 0.35]}
          material={getSharedCreatureToon('#365A73', toon3)}
        />
      </group>
      <group position={[0, 1.76, -0.05]}>
        <mesh
          geometry={geos.wraithMask}
          castShadow={castShadows}
          material={getSharedCreatureToon('#E6ECEF', toon3)}
        />
        <mesh
          position={[0, 0.26, 0]}
          scale={0.14}
          geometry={uiGeos.torusThin16}
          material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.55, 0.35)}
        />
        <mesh
          position={[0, 0.02, -0.15]}
          scale={0.065}
          geometry={uiGeos.circle10}
          material={getSharedCreatureBasic('#83CBD3', false, 1, THREE.FrontSide, true, false)}
        />
      </group>
      <group ref={ringRef} position={[0, 1.24, 0]}>
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.82, 0, Math.sin(a) * 0.82]}>
              <mesh
                scale={0.12}
                geometry={uiGeos.unitOcta}
                material={getSharedCreatureStd('#9BD8DD', '#6599B1', 1.6)}
              />
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                scale={0.18}
                geometry={uiGeos.torusThin16}
                material={getSharedCreatureBasic('#E6C98B')}
              />
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ============================================================================
// 7. MIMIC — Carved Treasure-Reliquary Creature with Hinged Unfolding Lid
// ============================================================================
function MimicSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const upperLidRef = useRef<THREE.Group>(null);
  const legsGroupRef = useRef<THREE.Group>(null);
  const revealAmtRef = useRef(1);

  useFrame((_, delta) => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    if (a.disguised) {
      revealAmtRef.current = 0;
    } else if (revealAmtRef.current < 1) {
      revealAmtRef.current = Math.min(1, revealAmtRef.current + Math.min(delta, 0.05) * 3.8);
    }

    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (upperLidRef.current) {
      const openBase = -0.34 * revealAmtRef.current;
      upperLidRef.current.rotation.x =
        hitU > 0
          ? -0.04 // Defensive lid snap-shut on hit!
          : a.stunned
            ? -0.64
            : a.attack > 0
              ? -0.82
              : openBase - Math.abs(Math.sin(a.t * 4.5)) * 0.18 * revealAmtRef.current;
    }
    if (legsGroupRef.current) {
      legsGroupRef.current.scale.setScalar(0.35 + revealAmtRef.current * 0.65);
      if (a.moving) {
        legsGroupRef.current.rotation.y = Math.sin(a.t * 14) * 0.14;
      }
    }
  });

  return (
    <group>
      {/* Carved Lower Reliquary Chest Basin */}
      <mesh
        position={[0, 0.36, 0]}
        geometry={geos.mimicChestHalf}
        castShadow={castShadows}
        material={getSharedCreatureToon(
          isRare ? '#F6D8B5' : '#FFFFFF',
          toon3,
          tex.mimicReliquaryTex,
          'mim',
        )}
      />

      {/* Articulated Hinged Upper Reliquary Lid with Jagged Crystal Teeth */}
      <group ref={upperLidRef} position={[0, 0.82, 0.32]}>
        <mesh
          position={[0, 0.44, -0.32]}
          rotation={[Math.PI, 0, 0]}
          geometry={geos.mimicChestHalf}
          material={getSharedCreatureToon(
            isRare ? '#E6C98B' : '#D8CEF0',
            toon3,
            tex.mimicReliquaryTex,
            'mim',
          )}
        />
        {[-0.24, -0.08, 0.08, 0.24].map((tx, i) => (
          <mesh
            key={i}
            position={[tx, -0.04, -0.68]}
            rotation={[Math.PI, 0, 0]}
            scale={[0.048, 0.16, 0.048]}
            geometry={uiGeos.unitCone4}
            material={getSharedCreatureStd('#83CBD3', '#6599B1', 0.95)}
          />
        ))}
      </group>

      {/* Glowing Ambush Eyes Inside Reliquary Maw */}
      <mesh
        position={[-0.15, 0.78, -0.44]}
        scale={0.055}
        geometry={uiGeos.unitSphere8}
        material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
      />
      <mesh
        position={[0.15, 0.78, -0.44]}
        scale={0.055}
        geometry={uiGeos.unitSphere8}
        material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
      />

      {/* 4 Sculpted Unfolding Crystalline Arachnid Legs */}
      <group ref={legsGroupRef}>
        {[
          [-0.46, -0.3],
          [0.46, -0.3],
          [-0.46, 0.3],
          [0.46, 0.3],
        ].map(([lx, lz], i) => (
          <mesh
            key={i}
            position={[lx, 0.14, lz]}
            rotation={[0.22 * (lz < 0 ? -1 : 1), 0, 0.4 * (lx < 0 ? 1 : -1)]}
            geometry={geos.houndLimbSeg}
            scale={[1.05, 1.45, 1.05]}
            material={getSharedCreatureToon('#8274A7', toon3)}
          />
        ))}
      </group>
    </group>
  );
}

// ============================================================================
// 8. RAVAGER — Layered Armored Horned Predator with Twin Curved Cleaver Blades
// ============================================================================
function RavagerSculptedMesh({
  toon3,
  isRare,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const stride = a.moving ? Math.sin(t * 9.0) * 0.45 : 0;
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = stride;
      rightLegRef.current.rotation.x = -stride;
    }
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    if (leftArmRef.current && rightArmRef.current) {
      const wind = a.telegraph > 0 ? -1.4 * a.telegraph : 0;
      const strike = a.attack > 0 ? 0.98 : 0;
      leftArmRef.current.rotation.x = 0.25 - stride * 0.5 + wind + strike - hitU * 0.45;
      rightArmRef.current.rotation.x = 0.25 + stride * 0.5 + wind + strike - hitU * 0.45;
      leftArmRef.current.rotation.z = hitU * -0.38 + (a.stunned ? -0.34 : 0);
      rightArmRef.current.rotation.z = hitU * 0.38 + (a.stunned ? 0.34 : 0);
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.85, 0]}
        geometry={geos.sentinelTorso}
        scale={[0.92, 0.96, 0.88]}
        castShadow={castShadows}
        material={getSharedCreatureToon(isRare ? '#5E2758' : '#6E2235', toon3)}
      />
      <mesh
        position={[0, 0.85, 0]}
        geometry={geos.sentinelTorso}
        scale={[0.96, 1.0, 0.92]}
        material={getSharedCreatureBasic('#12090D', false, 1, THREE.BackSide)}
      />
      {/* Layered Curved Armored Shoulder Pauldrons */}
      {[-0.64, 0.64].map((sx, i) => (
        <mesh
          key={`rp-${i}`}
          position={[sx, 1.82, 0]}
          rotation={[0, 0, i === 0 ? 0.35 : -0.35]}
          geometry={geos.curvedPauldron}
          scale={[0.95, 0.95, 0.95]}
          material={getSharedCreatureToon('#3B1A26', toon3)}
        />
      ))}
      {[1.18, 1.55, 1.85].map((sy, i) => (
        <mesh
          key={i}
          position={[0, sy, 0.46]}
          rotation={[-0.6, 0, 0]}
          scale={[0.1, 0.4, 0.1]}
          geometry={uiGeos.unitCone5}
          material={getSharedCreatureStd(isRare ? '#F1C57D' : '#F27B52', '#C64C45', 1.15)}
        />
      ))}

      <group position={[0, 2.15, -0.12]}>
        <mesh
          geometry={geos.houndHead}
          scale={[1.2, 1.15, 1.05]}
          castShadow={castShadows}
          material={getSharedCreatureToon('#231822', toon3)}
        />
        <mesh
          position={[-0.24, 0.34, 0]}
          rotation={[0.2, 0, 0.42]}
          geometry={geos.curvedHorn}
          scale={[1.8, 1.9, 1.8]}
          material={getSharedCreatureStd(isRare ? '#F1C57D' : '#EAB0C5', '#C64C45', 1.0)}
        />
        <mesh
          position={[0.24, 0.34, 0]}
          rotation={[0.2, Math.PI, -0.42]}
          geometry={geos.curvedHorn}
          scale={[1.8, 1.9, 1.8]}
          material={getSharedCreatureStd(isRare ? '#F1C57D' : '#EAB0C5', '#C64C45', 1.0)}
        />
        <mesh
          position={[-0.1, 0.04, -0.28]}
          scale={0.045}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.1, 0.04, -0.28]}
          scale={0.045}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#F1C57D', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {/* Sculpted Armored Arms + Twin Cleaver Blades */}
      <group ref={leftArmRef} position={[-0.68, 1.54, -0.1]}>
        <mesh
          position={[0, -0.58, 0]}
          geometry={geos.armoredLimb}
          scale={[0.85, 0.85, 0.85]}
          material={getSharedCreatureToon('#2B1B26', toon3)}
        />
        <mesh
          geometry={geos.ravagerBlade}
          position={[-0.04, -0.42, -0.12]}
          rotation={[2.1, 0, 0.12]}
          material={getSharedCreatureStd('#E65A6E', '#C64C45', 0.85)}
        />
      </group>
      <group ref={rightArmRef} position={[0.68, 1.54, -0.1]}>
        <mesh
          position={[0, -0.58, 0]}
          geometry={geos.armoredLimb}
          scale={[0.85, 0.85, 0.85]}
          material={getSharedCreatureToon('#2B1B26', toon3)}
        />
        <mesh
          geometry={geos.ravagerBlade}
          position={[0.04, -0.42, -0.12]}
          rotation={[2.1, Math.PI, -0.12]}
          material={getSharedCreatureStd('#E65A6E', '#C64C45', 0.85)}
        />
      </group>

      {/* Sculpted Armored Legs */}
      <group ref={leftLegRef} position={[-0.28, 0.78, 0]}>
        <mesh
          position={[0, -0.74, 0]}
          geometry={geos.armoredLimb}
          scale={[0.96, 1.0, 0.96]}
          material={getSharedCreatureToon('#231822', toon3)}
        />
      </group>
      <group ref={rightLegRef} position={[0.28, 0.78, 0]}>
        <mesh
          position={[0, -0.74, 0]}
          geometry={geos.armoredLimb}
          scale={[0.96, 1.0, 0.96]}
          material={getSharedCreatureToon('#231822', toon3)}
        />
      </group>

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={1.34} y={1.38} color="#F27B52" />
    </group>
  );
}

// ============================================================================
// 9. THE SHATTERED SERAPH (MOURNING_KING) — Monumental 3-Phase Guardian
// ============================================================================
function ShatteredSeraphBossMesh({
  toon3,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);

  const sharedBossMats = useMemo(
    () => getSharedSeraphMaterials(toon3, tex.seraphFiligree),
    [tex.seraphFiligree, toon3],
  );
  const bossArmorMat = sharedBossMats.armor;
  const bossCapeMat = sharedBossMats.cape;

  const stoneOrbitRef = useRef<THREE.Group>(null);
  const ribbonsOrbitRef = useRef<THREE.Group>(null);
  const wingsRef = useRef<THREE.Group>(null);
  const wingBladeRefs = useRef<Array<THREE.Group | null>>([]);
  const haloRef = useRef<THREE.Mesh>(null);
  const outerHaloRef = useRef<THREE.Mesh>(null);
  const swordArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const swordMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const wingEdgeRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const ribbonMat1Ref = useRef<THREE.MeshBasicMaterial>(null);
  const ribbonMat2Ref = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused) return;
    const t = a.t;
    const phase = a.bossPhase;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;

    if (stoneOrbitRef.current) {
      stoneOrbitRef.current.rotation.y =
        t * (phase === 3 ? 1.85 : phase === 2 ? 1.22 : 0.7);
      stoneOrbitRef.current.rotation.z =
        phase === 3 ? 0.28 : phase === 2 ? 0.14 : 0;
      const orbitExpand = phase === 3 ? 1.26 : phase === 2 ? 1.12 : 1.0;
      stoneOrbitRef.current.scale.setScalar(orbitExpand);
    }
    if (ribbonsOrbitRef.current) {
      ribbonsOrbitRef.current.rotation.y = -t * (phase === 3 ? 2.25 : phase === 2 ? 1.4 : 0.95);
      ribbonsOrbitRef.current.rotation.x = phase === 3 ? Math.sin(t * 2.2) * 0.24 : 0;
      if (ribbonMat1Ref.current && ribbonMat2Ref.current) {
        ribbonMat1Ref.current.opacity = phase >= 3 ? 0.8 : phase === 2 ? 0.58 : 0.34;
        ribbonMat2Ref.current.opacity = phase >= 3 ? 0.74 : phase === 2 ? 0.52 : 0.28;
        ribbonMat1Ref.current.color.set(phase >= 3 ? '#F27B52' : '#83CBD3');
        ribbonMat2Ref.current.color.set(phase >= 3 ? '#E6C98B' : '#A996D6');
      }
    }
    if (wingsRef.current) {
      const wingExpand = phase === 3 ? 1.26 : phase === 2 ? 1.13 : 1.0;
      const wingBreath = Math.sin(t * (phase === 3 ? 3.8 : 2.1)) * (phase === 3 ? 0.12 : 0.08);
      wingsRef.current.scale.set(wingExpand, wingExpand, 1);
      wingsRef.current.rotation.x =
        wingBreath +
        (a.telegraph > 0 ? -0.26 * a.telegraph : a.recovery || a.stunned ? 0.22 : 0);
      // Distinct 3-phase wing fan configurations (Phase 1 poised cathedral -> Phase 2 swept -> Phase 3 wide tempest fan!)
      for (let i = 0; i < 6; i++) {
        const wg = wingBladeRefs.current[i];
        if (!wg) continue;
        const side = i < 3 ? -1 : 1;
        const tier = i % 3;
        const baseZ = side * (0.48 - tier * 0.38);
        const phaseSpread =
          phase === 3
            ? side * (0.36 - tier * 0.12) + Math.sin(t * 5.2 + tier) * 0.08
            : phase === 2
              ? side * (0.18 - tier * 0.06)
              : 0;
        wg.rotation.z = baseZ + phaseSpread + (a.recovery ? side * -0.2 : 0);
        wg.rotation.y =
          side * (-0.22 - (phase === 3 ? 0.22 : phase === 2 ? 0.12 : 0)) +
          (a.telegraph > 0 ? side * 0.26 * a.telegraph : 0);
      }
    }
    if (haloRef.current) {
      haloRef.current.rotation.z = t * (phase === 3 ? -2.0 : phase === 2 ? -1.15 : -0.62);
      haloRef.current.rotation.x = phase === 3 ? 0.28 : phase === 2 ? 0.14 : 0;
      const hScale = phase === 3 ? 1.22 : phase === 2 ? 1.1 : 1.0;
      haloRef.current.scale.setScalar(hScale);
    }
    if (outerHaloRef.current) {
      // Second counter-rotating celestial phase crown unlocks visibly in Phase 2 & flares in Phase 3!
      outerHaloRef.current.visible = phase >= 2;
      if (phase >= 2) {
        outerHaloRef.current.rotation.z = t * (phase === 3 ? 2.4 : 1.3);
        outerHaloRef.current.scale.setScalar(phase === 3 ? 1.28 : 1.04);
      }
    }
    if (swordArmRef.current) {
      swordArmRef.current.rotation.x =
        a.stunned
          ? 0.72
          : a.telegraph > 0
            ? -1.55 * a.telegraph
            : a.attack > 0
              ? 1.18
              : a.recovery
                ? 0.65
                : 0.35 + Math.sin(t * 2.0) * 0.08 - hitU * 0.16;
    }
    if (leftArmRef.current) {
      leftArmRef.current.rotation.x =
        a.stunned
          ? 0.45
          : a.telegraphType === 'summon' || a.telegraphType === 'cross'
            ? -1.35 * a.telegraph
            : a.recovery
              ? 0.32
              : Math.sin(t * 1.9 + 1) * 0.1;
    }
    if (swordMatRef.current) {
      swordMatRef.current.emissive.set(
        phase >= 3 ? '#F27B52' : phase === 2 ? '#A996D6' : '#83BCCB',
      );
      swordMatRef.current.emissiveIntensity =
        (phase >= 3 ? 1.75 : phase === 2 ? 1.35 : 0.95) + a.telegraph * 0.85;
    }
    if (coreMatRef.current) {
      if (phase >= 3) {
        coreMatRef.current.color.set('#F27B52');
        coreMatRef.current.emissive.set('#C64C45');
        coreMatRef.current.emissiveIntensity = 2.6 + Math.sin(t * 10) * 0.4;
      } else if (phase === 2) {
        coreMatRef.current.color.set('#A996D6');
        coreMatRef.current.emissive.set('#8274A7');
        coreMatRef.current.emissiveIntensity = 2.1;
      } else {
        coreMatRef.current.color.set('#83CBD3');
        coreMatRef.current.emissive.set('#6599B1');
        coreMatRef.current.emissiveIntensity = 1.75;
      }
    }
    for (let i = 0; i < wingEdgeRefs.current.length; i++) {
      const m = wingEdgeRefs.current[i];
      if (!m) continue;
      if (phase >= 3) {
        m.emissive.set(i % 2 === 0 ? '#E6C98B' : '#C64C45');
        m.emissiveIntensity = 2.2;
      } else if (phase === 2) {
        m.emissive.set(i % 2 === 0 ? '#83CBD3' : '#8274A7');
        m.emissiveIntensity = 1.75;
      } else {
        m.emissive.set(i % 2 === 0 ? '#83BCCB' : '#E6C98B');
        m.emissiveIntensity = 1.3;
      }
    }
  });

  return (
    <group>
      {/* Monumental Sculpted Cathedral Armor Torso */}
      <mesh position={[0, 1.15, 0]} geometry={geos.seraphTorso} material={bossArmorMat} castShadow={castShadows} />
      <mesh
        position={[0, 1.15, 0]}
        geometry={geos.seraphTorso}
        scale={1.035}
        material={getSharedCreatureBasic('#120F20', false, 1, THREE.BackSide)}
      />

      {/* Swept Sculpted Marble & Gold Celestial Wing-Pauldrons (Zero rectangular boxes!) */}
      {[-1.12, 1.12].map((sx, i) => (
        <group
          key={i}
          position={[sx, 2.75, 0]}
          scale={[i === 0 ? -1 : 1, 1, 1]}>
          <mesh
            geometry={geos.seraphPauldron}
            material={getSharedCreatureToon('#D5D8E2', toon3)}
          />
          <mesh
            position={[0.06, 0.2, 0]}
            geometry={geos.seraphPauldron}
            scale={[0.92, 0.35, 1.04]}
            material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.62, 0.32)}
          />
        </group>
      ))}

      {/* Flowing Draped Twilight Robe Mantle */}
      <mesh
        position={[0, 1.65, 0.72]}
        rotation={[0.24, 0, 0]}
        geometry={uiGeos.seraphCape}
        material={bossCapeMat}
        castShadow={castShadows}
      />

      {/* Six Multi-Segment Sculpted Celestial Wing Blades (Phase-Reactive!) */}
      <group ref={wingsRef} position={[0, 2.48, 0.62]}>
        {[-1, 1].map((side, sIdx) =>
          [0, 1, 2].map((tier) => {
            const matIdx = sIdx * 3 + tier;
            return (
              <group
                key={`wing-${side}-${tier}`}
                ref={(el) => {
                  wingBladeRefs.current[matIdx] = el;
                }}
                position={[
                  side * (0.62 + tier * 0.24),
                  0.68 - tier * 0.48,
                  0.08 * tier,
                ]}
                rotation={[
                  0.14,
                  side * -0.22,
                  side * (0.48 - tier * 0.38),
                ]}
                scale={[side, 1 - tier * 0.1, 1]}>
                <mesh
                  geometry={geos.seraphWingBlade}
                  castShadow={castShadows && tier === 0}
                  material={getSharedCreatureToon('#ECEAE4', toon3)}
                />
                <mesh position={[0.72, 0.04, -0.02]} geometry={geos.seraphWingBlade} scale={[0.68, 0.32, 1.2]}>
                  <meshStandardMaterial
                    ref={(el) => {
                      wingEdgeRefs.current[matIdx] = el;
                    }}
                    color="#E6C98B"
                    emissive="#83BCCB"
                    emissiveIntensity={1.4}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            );
          }),
        )}
      </group>

      {/* Curved Translucent Celestial Energy Ribbons Orbiting Seraph Silhouette */}
      <group ref={ribbonsOrbitRef} position={[0, 2.15, 0]}>
        <mesh rotation={[0.42, 0, 0.32]} geometry={uiGeos.torusRibbon1}>
          <meshBasicMaterial
            ref={ribbonMat1Ref}
            color="#83CBD3"
            transparent
            opacity={0.34}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[-0.44, 0.9, -0.35]} geometry={uiGeos.torusRibbon2}>
          <meshBasicMaterial
            ref={ribbonMat2Ref}
            color="#A996D6"
            transparent
            opacity={0.28}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Central Phase-Reactive Fractured Heart Core */}
      <mesh position={[0, 2.15, -0.78]} rotation={[0, 0, Math.PI / 4]} scale={0.38} geometry={uiGeos.unitOcta}>
        <meshStandardMaterial
          ref={coreMatRef}
          color="#83CBD3"
          emissive="#6599B1"
          emissiveIntensity={1.8}
          toneMapped={false}
        />
      </mesh>

      {/* Sculpted Porcelain-and-Gold Celestial Mask, Diadem Crown & Vertical Halo */}
      <group position={[0, 3.42, -0.12]}>
        <mesh
          geometry={geos.hollowMask}
          scale={[1.72, 1.62, 1.55]}
          castShadow={castShadows}
          material={getSharedCreatureToon('#FFFFFF', toon3, tex.seraphMaskTex, 'smask')}
        />
        <mesh
          position={[0, 0.52, -0.04]}
          geometry={geos.seraphCrown}
          material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.62, 0.32)}
        />
        <mesh
          ref={haloRef}
          position={[0, 0.12, 0.34]}
          geometry={uiGeos.torusHaloSeraph}
          material={getSharedCreatureStd('#E6C98B', '#E6C98B', 0.85, 0.6, 0.3)}
        />
        <mesh
          ref={outerHaloRef}
          position={[0, 0.12, 0.38]}
          visible={false}
          geometry={uiGeos.ringOuterSeraph}
          material={getSharedCreatureBasic('#F3CE80', true, 0.78, THREE.DoubleSide, false, false)}
        />
        <mesh
          position={[-0.14, 0.05, -0.28]}
          scale={0.055}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#83CBD3', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.14, 0.05, -0.28]}
          scale={0.055}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#F27B52', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {/* Articulated Sculpted Left Celestial Arm */}
      <group ref={leftArmRef} position={[-1.18, 2.28, -0.12]}>
        <mesh
          position={[0, -0.95, -0.12]}
          geometry={geos.armoredLimb}
          scale={[1.2, 1.35, 1.2]}
          material={getSharedCreatureToon('#2C2744', toon3)}
        />
        <mesh
          position={[0, -1.06, -0.22]}
          scale={0.16}
          geometry={uiGeos.unitOcta}
          material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.6, 0.35)}
        />
      </group>

      {/* Articulated Sculpted Right Greatsword Arm */}
      <group ref={swordArmRef} position={[1.22, 2.28, -0.14]} rotation={[0.4, 0, -0.08]}>
        <mesh
          position={[0, -0.95, -0.12]}
          geometry={geos.armoredLimb}
          scale={[1.2, 1.35, 1.2]}
          material={getSharedCreatureToon('#2C2744', toon3)}
        />
        <group position={[0, -1.05, -0.25]} rotation={[-1.08, 0, 0]}>
          <mesh
            position={[0, 0.02, 0]}
            scale={[0.62, 0.12, 0.14]}
            geometry={uiGeos.unitBox}
            material={getSharedCreatureStd('#E6C98B', '#000000', 0, 0.65, 0.3)}
          />
          <mesh position={[0, 0.1, 0]} geometry={geos.seraphGreatsword} castShadow={castShadows}>
            <meshStandardMaterial
              ref={swordMatRef}
              color="#ECEAE4"
              emissive="#83BCCB"
              emissiveIntensity={0.95}
              metalness={0.5}
              roughness={0.28}
            />
          </mesh>
        </group>
      </group>

      {/* Sculpted Tapered Armored Greaves */}
      <mesh
        position={[-0.44, 0.02, 0]}
        geometry={geos.armoredLimb}
        scale={[1.45, 1.52, 1.45]}
        material={getSharedCreatureToon('#231E38', toon3)}
      />
      <mesh
        position={[0.44, 0.02, 0]}
        geometry={geos.armoredLimb}
        scale={[1.45, 1.52, 1.45]}
        material={getSharedCreatureToon('#231E38', toon3)}
      />

      {/* Orbiting Architectural Celestial Fragments */}
      <group ref={stoneOrbitRef} position={[0, 2.4, 0]}>
        {[0, 1, 2, 3, 4].map((idx) => {
          const ang = (idx / 5) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[
                Math.cos(ang) * 2.15,
                Math.sin(idx * 1.4) * 0.42,
                Math.sin(ang) * 2.15,
              ]}
              rotation={[idx, idx * 0.7, 0]}
              scale={[0.3, 0.56, 0.22]}
              geometry={uiGeos.unitBox}
              material={getSharedCreatureToon('#8A96AC', toon3)}
            />
          );
        })}
      </group>

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={2.25} y={2.1} color="#E6C98B" />
    </group>
  );
}

// ============================================================================
// 10. EMBER FOX — Agile Magical Fox with Pointed Ears & Triple Flame-Brush Tail
// ============================================================================
function EmberFoxSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const headRef = useRef<THREE.Group>(null);
  const tailFanRef = useRef<THREE.Group>(null);
  const tailPlumesRef = useRef<Array<THREE.Group | null>>([]);
  const flRef = useRef<THREE.Group>(null);
  const frRef = useRef<THREE.Group>(null);
  const blRef = useRef<THREE.Group>(null);
  const brRef = useRef<THREE.Group>(null);
  const emberHaloRef = useRef<THREE.Group>(null);

  const coatColor = isRare ? '#F3B45A' : '#FFFFFF';
  const flameColor = isRare ? '#72C6DE' : '#FF8C42';

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const freq = a.roaming ? 8.6 : 14.5;
    const amp = a.moving ? (a.roaming ? 0.5 : 0.85) : 0.05;
    const ph = t * freq;

    if (flRef.current && frRef.current && blRef.current && brRef.current) {
      if (a.telegraphType === 'charge' && a.telegraph > 0) {
        flRef.current.rotation.x = -0.68 * a.telegraph;
        frRef.current.rotation.x = -0.68 * a.telegraph;
        blRef.current.rotation.x = 0.72 * a.telegraph;
        brRef.current.rotation.x = 0.72 * a.telegraph;
      } else if (a.attack > 0) {
        flRef.current.rotation.x = -0.88;
        frRef.current.rotation.x = -0.88;
        blRef.current.rotation.x = 0.78;
        brRef.current.rotation.x = 0.78;
      } else {
        flRef.current.rotation.x = Math.sin(ph) * amp;
        brRef.current.rotation.x = Math.sin(ph + 0.3) * amp;
        frRef.current.rotation.x = Math.sin(ph + Math.PI) * amp;
        blRef.current.rotation.x = Math.sin(ph + Math.PI + 0.3) * amp;
      }
    }

    if (headRef.current) {
      headRef.current.rotation.x =
        hitU > 0
          ? -0.4 * hitU
          : a.stunned
            ? 0.34
            : a.telegraph > 0
              ? -0.2 * a.telegraph
              : Math.sin(t * 2.8) * 0.06;
      headRef.current.rotation.y =
        a.roaming ? Math.sin(t * 1.9) * 0.28 : hitU * 0.25;
    }

    if (tailFanRef.current) {
      tailFanRef.current.rotation.y = Math.sin(t * (a.moving ? 9.5 : 3.6)) * 0.32;
      tailFanRef.current.rotation.x = 0.32 + (a.telegraph > 0 ? 0.38 : 0) + hitU * 0.35;
      for (let i = 0; i < 3; i++) {
        const p = tailPlumesRef.current[i];
        if (!p) continue;
        p.rotation.z = (i - 1) * (0.34 + a.telegraph * 0.14) + Math.sin(t * 6.5 + i * 1.1) * 0.14;
      }
    }
    if (emberHaloRef.current && !a.farLod) {
      emberHaloRef.current.rotation.y = t * (a.telegraph > 0 ? 5.2 : 2.1);
    }
  });

  const legs: Array<{ref: React.RefObject<THREE.Group>; pos: [number, number, number]}> = [
    {ref: flRef, pos: [-0.18, 0.56, -0.32]},
    {ref: frRef, pos: [0.18, 0.56, -0.32]},
    {ref: blRef, pos: [-0.18, 0.54, 0.32]},
    {ref: brRef, pos: [0.18, 0.54, 0.32]},
  ];

  return (
    <group>
      {/* Sleek Sculpted Vulpine Torso & Cream Ruff Collar */}
      <mesh
        position={[0, 0.62, 0]}
        geometry={geos.foxTorso}
        castShadow={castShadows}
        material={getSharedCreatureToon(coatColor, toon3, tex.emberFoxCoatTex, 'fox')}
      />
      <mesh
        position={[0, 0.62, 0]}
        geometry={geos.foxTorso}
        scale={1.045}
        material={getSharedCreatureBasic('#1A0C0E', false, 1, THREE.BackSide)}
      />
      <mesh
        position={[0, 0.72, -0.38]}
        rotation={[0.55, 0, 0]}
        scale={0.19}
        geometry={uiGeos.torusMed14}
        material={getSharedCreatureToon('#F7E7C8', toon3)}
      />

      {/* Pointed Vulpine Head, Cheek Ruffs, Tall Swept Ears & Glowing Eyes */}
      <group ref={headRef} position={[0, 0.82, -0.54]}>
        <mesh
          geometry={geos.foxHead}
          castShadow={castShadows}
          material={getSharedCreatureToon(coatColor, toon3, tex.emberFoxCoatTex, 'fox')}
        />
        <mesh
          geometry={geos.foxEar}
          position={[-0.12, 0.12, 0.02]}
          rotation={[-0.15, 0.18, 0.24]}
          material={getSharedCreatureToon('#B53827', toon3)}
        />
        <mesh
          geometry={geos.foxEar}
          position={[0.12, 0.12, 0.02]}
          rotation={[-0.15, -0.18, -0.24]}
          material={getSharedCreatureToon('#B53827', toon3)}
        />
        <mesh
          position={[0, 0.05, -0.17]}
          rotation={[0, 0, Math.PI / 4]}
          scale={0.042}
          geometry={uiGeos.unitOcta}
          material={getSharedCreatureBasic('#FFD37A', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[-0.08, 0.04, -0.17]}
          scale={0.032}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#FFD37A', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.08, 0.04, -0.17]}
          scale={0.032}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#FFD37A', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {/* Four Sleek Articulated Fox Legs */}
      {legs.map((lg, i) => (
        <group key={i} ref={lg.ref} position={lg.pos}>
          <mesh
            position={[0, -0.52, 0]}
            geometry={geos.houndLimbSeg}
            scale={[0.74, 1.68, 0.74]}
            material={getSharedCreatureToon('#2D161A', toon3)}
          />
        </group>
      ))}

      {/* Flowing Triple Flame-Brush Tail Fan */}
      <group ref={tailFanRef} position={[0, 0.66, 0.5]} rotation={[0.4, 0, 0]}>
        {[0, 1, 2].map((ti) => (
          <group
            key={ti}
            ref={(el) => {
              tailPlumesRef.current[ti] = el;
            }}
            rotation={[0.45, (ti - 1) * 0.22, (ti - 1) * 0.34]}>
            <mesh
              geometry={geos.foxTailPlume}
              scale={ti === 1 ? [1.05, 1.12, 1.05] : [0.82, 0.9, 0.82]}
              material={getSharedCreatureStd(
                ti === 1 ? '#F27B52' : '#E47B3D',
                flameColor,
                ti === 1 ? 1.15 : 0.75,
              )}
            />
          </group>
        ))}
      </group>

      {/* Warm Orbiting Ember Wisps */}
      <group ref={emberHaloRef} position={[0, 0.76, 0]}>
        {[0, 1, 2].map((wi) => {
          const ang = (wi / 3) * Math.PI * 2;
          return (
            <mesh
              key={wi}
              position={[Math.cos(ang) * 0.68, Math.sin(wi * 1.6) * 0.14, Math.sin(ang) * 0.68]}
              scale={0.068}
              geometry={uiGeos.unitOcta}
              material={getSharedCreatureBasic(wi % 2 === 0 ? '#FFD37A' : flameColor, false, 1, THREE.FrontSide, true, false)}
            />
          );
        })}
      </group>
    </group>
  );
}

// ============================================================================
// 11. CRYSTAL SCARAB — Armored Crystalline Beetle with Articulated Wing-Cases
// ============================================================================
function CrystalScarabSculptedMesh({
  toon3,
  isRare,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const leftElytraRef = useRef<THREE.Group>(null);
  const rightElytraRef = useRef<THREE.Group>(null);
  const legsRef = useRef<Array<THREE.Group | null>>([]);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const armorBroken = a.armorRatio <= 0;
    const flare =
      a.stunned
        ? 0.54
        : armorBroken
          ? 0.36 + hitU * 0.16
          : a.telegraph > 0
            ? 0.28 * a.telegraph
            : a.attack > 0
              ? 0.42
              : 0.03 + hitU * 0.12;

    if (leftElytraRef.current && rightElytraRef.current) {
      leftElytraRef.current.rotation.z = flare;
      leftElytraRef.current.rotation.y = -flare * 0.65;
      rightElytraRef.current.rotation.z = -flare;
      rightElytraRef.current.rotation.y = flare * 0.65;
    }

    const scuttleAmp = a.moving ? 0.35 : 0.04;
    for (let i = 0; i < 6; i++) {
      const lg = legsRef.current[i];
      if (!lg) continue;
      const side = i < 3 ? -1 : 1;
      const tripodPhase = i % 2 === 0 ? 0 : Math.PI;
      lg.rotation.y = Math.sin(t * 14.5 + tripodPhase) * scuttleAmp * side;
      lg.rotation.z = Math.abs(Math.cos(t * 14.5 + tripodPhase)) * 0.14 * side;
    }

    if (coreMatRef.current) {
      coreMatRef.current.emissiveIntensity =
        (armorBroken ? 2.4 : 1.15) + a.telegraph * 1.1 + Math.sin(t * 5) * 0.2;
    }
  });

  const legOffsets: Array<{pos: [number, number, number]; side: number; rotY: number}> = [
    {pos: [-0.4, 0.36, -0.34], side: -1, rotY: -0.35},
    {pos: [-0.46, 0.36, 0.04], side: -1, rotY: 0},
    {pos: [-0.4, 0.36, 0.4], side: -1, rotY: 0.35},
    {pos: [0.4, 0.36, -0.34], side: 1, rotY: 0.35},
    {pos: [0.46, 0.36, 0.04], side: 1, rotY: 0},
    {pos: [0.4, 0.36, 0.4], side: 1, rotY: -0.35},
  ];

  return (
    <group>
      {/* Armored Pronotum Thorax & Glowing Prismatic Core */}
      <mesh
        position={[0, 0.28, -0.46]}
        geometry={geos.scarabThorax}
        castShadow={castShadows}
        material={getSharedCreatureToon(
          isRare ? '#E8D5FF' : '#FFFFFF',
          toon3,
          tex.scarabCarapaceTex,
          'scar',
        )}
      />
      <mesh position={[0, 0.54, 0.12]} rotation={[0, Math.PI / 4, 0]} scale={0.26} geometry={uiGeos.unitOcta}>
        <meshStandardMaterial
          ref={coreMatRef}
          color={isRare ? '#DDBB79' : '#72C6DE'}
          emissive={isRare ? '#DDBB79' : '#38bdf8'}
          emissiveIntensity={1.4}
          toneMapped={false}
        />
      </mesh>

      {/* Articulated Twin Faceted Elytra Wing-Cases */}
      <group ref={leftElytraRef} position={[-0.02, 0.56, 0.04]}>
        <mesh
          geometry={geos.scarabShell}
          scale={[-1, 1, 1]}
          castShadow={castShadows}
          material={getSharedCreatureToon(
            isRare ? '#E6C98B' : '#FFFFFF',
            toon3,
            tex.scarabCarapaceTex,
            'scar',
          )}
        />
      </group>
      <group ref={rightElytraRef} position={[0.02, 0.56, 0.04]}>
        <mesh
          geometry={geos.scarabShell}
          castShadow={castShadows}
          material={getSharedCreatureToon(
            isRare ? '#E6C98B' : '#FFFFFF',
            toon3,
            tex.scarabCarapaceTex,
            'scar',
          )}
        />
      </group>

      {/* Curved Twin Mandible Horns & Luminous Beetle Eyes (-Z Front) */}
      <mesh
        position={[-0.22, 0.36, -0.82]}
        rotation={[1.3, 0.22, -0.35]}
        geometry={geos.curvedHorn}
        scale={[1.45, 1.65, 1.35]}
        material={getSharedCreatureStd('#DDBB79', '#000000', 0, 0.62, 0.3)}
      />
      <mesh
        position={[0.22, 0.36, -0.82]}
        rotation={[1.3, Math.PI - 0.22, 0.35]}
        geometry={geos.curvedHorn}
        scale={[1.45, 1.65, 1.35]}
        material={getSharedCreatureStd('#DDBB79', '#000000', 0, 0.62, 0.3)}
      />
      <mesh
        position={[-0.18, 0.44, -0.78]}
        scale={0.044}
        geometry={uiGeos.unitSphere8}
        material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
      />
      <mesh
        position={[0.18, 0.44, -0.78]}
        scale={0.044}
        geometry={uiGeos.unitSphere8}
        material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
      />

      {/* Six Articulated Bent Crystalline Chitin Legs */}
      {legOffsets.map((lg, i) => (
        <group
          key={i}
          ref={(el) => {
            legsRef.current[i] = el;
          }}
          position={lg.pos}
          rotation={[0, lg.rotY, 0]}>
          <mesh
            geometry={geos.scarabLeg}
            scale={[lg.side, 1, 1]}
            material={getSharedCreatureToon('#1E2D45', toon3)}
          />
        </group>
      ))}

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={1.06} y={0.58} color="#72C6DE" />
    </group>
  );
}

// ============================================================================
// 12. DREAM WEAVER — Floating Starry Bell Canopy, Flowing Tendrils & Dream Halo
// ============================================================================
function DreamWeaverSculptedMesh({
  toon3,
  isRare,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const bellRef = useRef<THREE.Mesh>(null);
  const tendrilRefs = useRef<Array<THREE.Group | null>>([]);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const pulse = 1 + Math.sin(t * (a.telegraph > 0 ? 7.5 : 2.8)) * (a.telegraph > 0 ? 0.12 : 0.06);

    if (bellRef.current) {
      bellRef.current.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    }
    for (let i = 0; i < 4; i++) {
      const tg = tendrilRefs.current[i];
      if (!tg) continue;
      tg.rotation.x = 0.16 + Math.sin(t * 3.4 + i * 1.4) * 0.24 + hitU * 0.4;
      tg.rotation.z = Math.cos(t * 2.8 + i * 1.2) * 0.18;
    }
    if (outerRingRef.current && innerRingRef.current) {
      const spd = a.telegraph > 0 ? 3.8 : 1.1;
      outerRingRef.current.rotation.z = t * spd;
      innerRingRef.current.rotation.z = -t * spd * 1.45;
    }
  });

  return (
    <group>
      <mesh
        ref={bellRef}
        position={[0, 0.92, 0]}
        geometry={geos.weaverBell}
        castShadow={castShadows}
        material={getSharedCreatureToon(
          isRare ? '#F3D7FF' : '#FFFFFF',
          toon3,
          tex.dreamWeaverTex,
          'dw',
          true,
        )}
      />

      <group position={[0, 0.86, -0.14]}>
        <mesh
          geometry={geos.wraithMask}
          scale={[0.92, 0.95, 0.92]}
          material={getSharedCreatureToon('#EFECE6', toon3)}
        />
        <mesh
          position={[-0.065, 0.02, -0.13]}
          scale={0.028}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.065, 0.02, -0.13]}
          scale={0.028}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      {[0, 1, 2, 3].map((i) => {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        return (
          <group
            key={i}
            ref={(el) => {
              tendrilRefs.current[i] = el;
            }}
            position={[Math.cos(ang) * 0.34, 0.94, Math.sin(ang) * 0.34]}
            rotation={[0, -ang, 0]}>
            <mesh
              geometry={geos.weaverTendril}
              material={getSharedCreatureStd(
                i % 2 === 0 ? '#B69BE8' : '#72C6DE',
                i % 2 === 0 ? '#7C5CC4' : '#3B82A0',
                0.85,
                0,
                0.5,
                true,
                0.86,
                true,
              )}
            />
          </group>
        );
      })}

      <mesh
        ref={outerRingRef}
        position={[0, 1.1, 0.16]}
        rotation={[0.22, 0, 0]}
        geometry={uiGeos.torusDreamOuter}
        material={getSharedCreatureStd(
          isRare ? '#DDBB79' : '#B69BE8',
          isRare ? '#DDBB79' : '#B69BE8',
          1.1,
        )}
      />
      <mesh
        ref={innerRingRef}
        position={[0, 1.1, 0.16]}
        rotation={[-0.28, 0.4, 0]}
        geometry={uiGeos.torusDreamInner}
        material={getSharedCreatureBasic('#72C6DE', true, 0.82, THREE.FrontSide, true, false)}
      />
    </group>
  );
}

// ============================================================================
// 13. THORN GUARDIAN — Botanical Juggernaut with Articulated Root Arms & Foliage
// ============================================================================
function ThornGuardianSculptedMesh({
  toon3,
  isRare,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const canopyRef = useRef<THREE.Group>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const stride = a.moving ? Math.sin(t * 5.8) * 0.34 : 0;

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = stride;
      rightLegRef.current.rotation.x = -stride;
    }
    if (leftArmRef.current && rightArmRef.current) {
      const wind = a.telegraph > 0 ? -1.72 * a.telegraph : 0;
      const slam = a.attack > 0 ? 1.08 : 0;
      const rec = a.recovery || a.stunned ? 0.56 : 0;
      leftArmRef.current.rotation.x = 0.22 - stride * 0.4 + wind + slam + rec - hitU * 0.35;
      rightArmRef.current.rotation.x = 0.22 + stride * 0.4 + wind + slam + rec - hitU * 0.35;
    }
    if (canopyRef.current) {
      canopyRef.current.rotation.z =
        Math.sin(t * 2.1) * 0.05 +
        hitU * 0.16 +
        (a.stunned ? Math.sin(t * 14) * 0.12 : 0);
      canopyRef.current.rotation.x = a.stunned ? 0.22 : -hitU * 0.12;
    }
  });

  return (
    <group>
      <mesh
        position={[0, 0.8, 0]}
        geometry={geos.thornTorso}
        castShadow={castShadows}
        material={getSharedCreatureToon(
          isRare ? '#D9C89A' : '#FFFFFF',
          toon3,
          tex.thornBarkTex,
          'tb',
        )}
      />
      <mesh
        position={[0, 0.8, 0]}
        geometry={geos.thornTorso}
        scale={1.036}
        material={getSharedCreatureBasic('#101812', false, 1, THREE.BackSide)}
      />

      <mesh
        position={[0, 1.56, -0.66]}
        rotation={[0, 0, Math.PI / 4]}
        scale={0.22}
        geometry={uiGeos.unitOcta}
        material={getSharedCreatureStd(
          '#B8CBA8',
          isRare ? '#DDBB79' : '#6E9B7D',
          1.6,
          0,
          0.5,
          false,
          1,
          false,
          false,
        )}
      />

      <group ref={canopyRef}>
        {[-0.78, 0.78].map((sx, i) => (
          <group key={i} position={[sx, 2.16, 0]} rotation={[0, 0, i === 0 ? 0.28 : -0.28]}>
            <mesh
              geometry={geos.curvedPauldron}
              scale={[1.1, 1.05, 1.1]}
              material={getSharedCreatureToon('#7A654A', toon3, tex.thornBarkTex, 'tb')}
            />
            <mesh
              position={[0, 0.3, 0]}
              geometry={geos.thornCanopy}
              scale={[1.12, 1.0, 1.1]}
              material={getSharedCreatureToon(isRare ? '#DDBB79' : '#4E8259', toon3)}
            />
          </group>
        ))}
        <mesh
          position={[0, 2.72, 0.12]}
          geometry={geos.thornCanopy}
          scale={[1.45, 1.15, 1.35]}
          castShadow={castShadows}
          material={getSharedCreatureToon(isRare ? '#C9A25B' : '#3E6E4A', toon3)}
        />
      </group>

      <group position={[0, 2.42, -0.12]}>
        <mesh
          geometry={geos.hollowMask}
          scale={[1.38, 1.18, 1.25]}
          material={getSharedCreatureToon('#8D7559', toon3, tex.thornBarkTex, 'tb')}
        />
        <mesh
          position={[-0.24, 0.34, 0]}
          rotation={[0.15, 0, 0.45]}
          geometry={geos.curvedHorn}
          scale={[1.8, 2.1, 1.6]}
          material={getSharedCreatureToon('#4A3828', toon3)}
        />
        <mesh
          position={[0.24, 0.34, 0]}
          rotation={[0.15, Math.PI, -0.45]}
          geometry={geos.curvedHorn}
          scale={[1.8, 2.1, 1.6]}
          material={getSharedCreatureToon('#4A3828', toon3)}
        />
        <mesh
          position={[-0.1, 0.04, -0.26]}
          scale={[0.1, 0.045, 0.03]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic('#B8CBA8', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.1, 0.04, -0.26]}
          scale={[0.1, 0.045, 0.03]}
          geometry={uiGeos.unitBox}
          material={getSharedCreatureBasic('#B8CBA8', false, 1, THREE.FrontSide, true, false)}
        />
      </group>

      <group ref={leftArmRef} position={[-0.86, 1.88, -0.06]}>
        <mesh
          position={[0, -0.96, 0]}
          geometry={geos.thornLimb}
          scale={[1.08, 1.05, 1.08]}
          material={getSharedCreatureToon('#FFFFFF', toon3, tex.thornBarkTex, 'tb')}
        />
        <mesh
          position={[-0.14, -0.82, -0.14]}
          rotation={[0.6, 0, 0.4]}
          geometry={geos.bloomLeafLimb}
          scale={0.7}
          material={getSharedCreatureToon('#6E9B7D', toon3)}
        />
      </group>
      <group ref={rightArmRef} position={[0.86, 1.88, -0.06]}>
        <mesh
          position={[0, -0.96, 0]}
          geometry={geos.thornLimb}
          scale={[1.08, 1.05, 1.08]}
          material={getSharedCreatureToon('#FFFFFF', toon3, tex.thornBarkTex, 'tb')}
        />
        <mesh
          position={[0.14, -0.82, -0.14]}
          rotation={[0.6, 0, -0.4]}
          geometry={geos.bloomLeafLimb}
          scale={0.7}
          material={getSharedCreatureToon('#6E9B7D', toon3)}
        />
      </group>

      <group ref={leftLegRef} position={[-0.34, 0.82, 0]}>
        <mesh
          position={[0, -0.82, 0]}
          geometry={geos.armoredLimb}
          scale={[1.18, 1.08, 1.18]}
          material={getSharedCreatureToon('#C2B29C', toon3, tex.thornBarkTex, 'tb')}
        />
      </group>
      <group ref={rightLegRef} position={[0.34, 0.82, 0]}>
        <mesh
          position={[0, -0.82, 0]}
          geometry={geos.armoredLimb}
          scale={[1.18, 1.08, 1.18]}
          material={getSharedCreatureToon('#C2B29C', toon3, tex.thornBarkTex, 'tb')}
        />
      </group>

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={1.4} y={1.45} color="#6E9B7D" />
    </group>
  );
}

// ============================================================================
// 14. ASTRAL SERPENT — Rare Celestial Serpent with 7 Fluid Articulated Segments
// ============================================================================
function AstralSerpentSculptedMesh({
  toon3,
  isRare,
  armorShieldRef,
  animRef,
  castShadows,
}: {
  toon3: THREE.DataTexture;
  isRare: boolean;
  armorShieldRef: React.RefObject<THREE.Group>;
  animRef: React.MutableRefObject<CreatureAnimSignal>;
  castShadows: boolean;
}) {
  const geos = useMemo(() => getCreatureGeometries(), []);
  const uiGeos = useMemo(() => getSharedEnemyUiGeos(), []);
  const tex = useMemo(() => getCreatureTextures(), []);
  const headRef = useRef<THREE.Group>(null);
  const segRefs = useRef<Array<THREE.Group | null>>([]);
  const haloRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const a = animRef.current;
    if (a.paused || !a.lodStep) return;
    const t = a.t;
    const hitU = a.hitFlash > 0 ? Math.min(1, a.hitFlash / 0.14) : 0;
    const coil = a.telegraph > 0 ? a.telegraph : 0;
    const waveSpeed = a.moving ? 6.2 : 3.4;

    if (headRef.current) {
      headRef.current.position.y = 1.08 + coil * 0.42 + Math.sin(t * waveSpeed) * 0.08;
      headRef.current.position.z = -0.62 - (a.attack > 0 ? 0.36 : 0) + coil * 0.25;
      headRef.current.rotation.x =
        hitU > 0 ? -0.35 * hitU : coil > 0 ? -0.28 * coil : a.attack > 0 ? 0.22 : 0;
    }

    for (let i = 0; i < 7; i++) {
      const sg = segRefs.current[i];
      if (!sg) continue;
      const phase = t * waveSpeed - i * 0.72;
      const lateralAmp = (0.16 + i * 0.055) * (1 - coil * 0.35) + hitU * 0.18;
      const sx = Math.sin(phase) * lateralAmp;
      const sy = 1.0 - i * 0.075 + Math.cos(phase * 0.85) * 0.12 - coil * i * 0.04;
      const sz = -0.18 + i * 0.44 * (1 - coil * 0.24);
      sg.position.set(sx, sy, sz);
      sg.rotation.y = Math.cos(phase) * 0.34;
      sg.rotation.x = -Math.sin(phase * 0.85) * 0.18;
    }

    if (haloRef.current) {
      haloRef.current.rotation.z = t * (coil > 0 ? 4.2 : 1.5);
    }
  });

  return (
    <group>
      {/* Crested Celestial Serpent Head + Swept Gilded Whisker Fins (-Z Front) */}
      <group ref={headRef} position={[0, 1.08, -0.62]}>
        <mesh
          geometry={geos.serpentHead}
          castShadow={castShadows}
          material={getSharedCreatureToon(
            isRare ? '#FFF2D6' : '#FFFFFF',
            toon3,
            tex.astralScaleTex,
            'ast',
          )}
        />
        <mesh
          position={[-0.22, 0.12, 0.14]}
          rotation={[0.1, 0.55, 0.25]}
          scale={[-1, 1, 1]}
          geometry={geos.serpentFin}
          material={getSharedCreatureStd('#DDBB79', '#DDBB79', 0.85, 0.55, 0.3)}
        />
        <mesh
          position={[0.22, 0.12, 0.14]}
          rotation={[0.1, -0.55, -0.25]}
          geometry={geos.serpentFin}
          material={getSharedCreatureStd('#DDBB79', '#DDBB79', 0.85, 0.55, 0.3)}
        />
        <mesh
          position={[0, 0.16, -0.12]}
          rotation={[0, 0, Math.PI / 4]}
          scale={0.075}
          geometry={uiGeos.unitOcta}
          material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[-0.12, 0.04, -0.28]}
          scale={0.042}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          position={[0.12, 0.04, -0.28]}
          scale={0.042}
          geometry={uiGeos.unitSphere8}
          material={getSharedCreatureBasic('#72C6DE', false, 1, THREE.FrontSide, true, false)}
        />
        <mesh
          ref={haloRef}
          position={[0, 0.1, 0.22]}
          scale={0.54}
          geometry={uiGeos.torusThin24}
          material={getSharedCreatureStd('#DDBB79', '#72C6DE', 1.1)}
        />
      </group>

      {/* Seven Tapered Fluidly Animated Celestial Body Segments + Tail Fan */}
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const taper = Math.max(0.38, 1.0 - i * 0.095);
        return (
          <group
            key={i}
            ref={(el) => {
              segRefs.current[i] = el;
            }}
            position={[0, 1.0 - i * 0.075, -0.18 + i * 0.44]}>
            <mesh
              geometry={geos.serpentSeg}
              scale={[taper, taper, taper]}
              castShadow={castShadows && i < 2}
              material={getSharedCreatureToon('#FFFFFF', toon3, tex.astralScaleTex, 'ast')}
            />
            {i % 2 === 0 && (
              <mesh
                position={[0, 0.24 * taper, 0]}
                rotation={[0.4, 0, Math.PI / 2]}
                scale={taper * 0.65}
                geometry={geos.serpentFin}
                material={getSharedCreatureStd('#72C6DE', '#72C6DE', 1.1)}
              />
            )}
            {i === 6 && (
              <mesh
                position={[0, 0, 0.28]}
                rotation={[0, Math.PI / 2, 0]}
                scale={[1.15, 0.9, 1.0]}
                geometry={geos.serpentFin}
                material={getSharedCreatureStd('#DDBB79', '#DDBB79', 1.0)}
              />
            )}
          </group>
        );
      })}

      <CurvedRuneBarrier shieldRef={armorShieldRef} radius={1.18} y={1.1} color="#DDBB79" />
    </group>
  );
}
