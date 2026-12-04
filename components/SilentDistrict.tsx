import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {REGION_ATLAS} from '../data/gameData';
import type {
  ArenaThemeId,
  GameMode,
  MissionStage,
  Personality,
  StoryBeaconVisual,
} from '../types';
import {getEnvToonRamp} from '../utils/toonMaterials';
import {AnimeSupportingCharacter} from './AnimeSupportingCast';
import {
  type EnvRegionId,
  FernCluster,
  FloweringBush,
  getEnvTextures,
  HavenLantern,
  MeadowCircleBatch,
  MiniShrine,
  MossyBoulder,
  StoneGardenLantern,
  StonePathway,
  StylizedTree,
  TeaTableCorner,
  TreeOfTomorrow,
  type TreeVariant,
  useDiagnosticRender,
  VillageBench,
} from './EnvironmentKit';
import {
  ArrivalEntranceGate,
  ArtisanMarketStall,
  BlossomArchLandmark,
  CanalWaterwayAndBridges,
  CarvedMagicalInstrument,
  CelestialSanctuaryCourtyard,
  ForgottenBellLandmark,
  LanternCrossingAmbientLife,
  LanternCrossingBackdrop,
  LanternPerimeterWalls,
  MarketStorefront,
  MemoryShrineAlcove,
  SpiritPondLandmark,
  WildlandFloraInstanced,
  WoodenCanalWalkway,
} from './LanternCrossingArchitecture';
import {
  RegionalAmbientWeather,
  RegionalDistrictStructures,
} from './RegionalEnvironments';

export interface CivilianVisualState {
  id: string;
  name: string;
  position: [number, number, number];
  rescued: boolean;
  progress: number;
  coatColor: string;
  hairColor: string;
}

export interface DestructibleVisualState {
  id: string;
  kind: 'CRATE' | 'CRYSTAL' | 'NEST' | 'BARRIER';
  position: [number, number, number];
  broken: boolean;
}

export interface MechanismVisualState {
  id: string;
  name: string;
  position: [number, number, number];
  activated: boolean;
  cooldownLeft: number;
}

export interface HazardVentVisualState {
  id: string;
  position: [number, number, number];
  radius: number;
  charge: number;
}

export interface SilentDistrictProps {
  mode: GameMode;
  arenaTheme: ArenaThemeId;
  missionStage: MissionStage;
  personality: Personality;
  wrathBarrierBroken: boolean;
  memoryNoteCollected: boolean;
  memoryShrineCooldown: number;
  lastFlowerViewed: boolean;
  keepsakeReturned: boolean;
  civilians: CivilianVisualState[];
  destructibles: DestructibleVisualState[];
  mechanisms: MechanismVisualState[];
  hazardVentsRef: React.MutableRefObject<HazardVentVisualState[]>;
  fragmentPickupAvailable: boolean;
  fragmentPosition: [number, number, number];
  hiddenArtifactAvailable: boolean;
  hiddenArtifactPosition: [number, number, number];
  controlZonePos: [number, number, number];
  controlZoneProgress: number;
  coreRunPos: [number, number, number];
  carryingCore: boolean;
  riftGatePos: [number, number, number];
  riftGateIdx: number;
  nearInteractId: string | null;
  showWorldHtml: boolean;
  shelterHpRatio: number;
  bossActive: boolean;
  fractureStabilizeRatio: number;
  shrineRingActive?: boolean;
  cafeAvailable: boolean;
  storyBeacons?: StoryBeaconVisual[];
  isInvertedFracture?: boolean;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  paused: boolean;
  lowQuality: boolean;
}

const MAX_VISUAL_VENTS = 6;

let _ventOuterRingGeo: THREE.RingGeometry | null = null;
let _ventInnerCircleGeo: THREE.CircleGeometry | null = null;
let _sharedDistrictGroundGeo: THREE.PlaneGeometry | null = null;

function getSharedVentGeos() {
  if (!_ventOuterRingGeo) {
    _ventOuterRingGeo = new THREE.RingGeometry(0.92, 1.0, 28);
    _ventInnerCircleGeo = new THREE.CircleGeometry(0.94, 24);
  }
  return {outer: _ventOuterRingGeo!, inner: _ventInnerCircleGeo!};
}

function getSharedDistrictGroundGeo(): THREE.PlaneGeometry {
  if (!_sharedDistrictGroundGeo) {
    const geom = new THREE.PlaneGeometry(92, 92, 28, 28);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const dist = Math.hypot(pos.getX(i), pos.getY(i));
      if (dist > 31) {
        pos.setZ(i, -Math.pow((dist - 31) / 14, 2) * 3.8);
      }
    }
    geom.computeVertexNormals();
    _sharedDistrictGroundGeo = geom;
  }
  return _sharedDistrictGroundGeo;
}

/**
 * Ref-driven Hazard Vents renderer: animates vent charge circles in useFrame
 * with zero React re-renders of SilentDistrict.
 */
function HazardVentsLayer({
  ventsRef,
  enabled,
}: {
  ventsRef: React.MutableRefObject<HazardVentVisualState[]>;
  enabled: boolean;
}) {
  const groupRefs = useRef<Array<THREE.Group | null>>([]);
  const outerMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const fillRefs = useRef<Array<THREE.Mesh | null>>([]);
  const fillMatRefs = useRef<Array<THREE.MeshBasicMaterial | null>>([]);
  const outerRingRefs = useRef<Array<THREE.Mesh | null>>([]);
  const ventGeos = getSharedVentGeos();

  useFrame(() => {
    const list = enabled ? ventsRef.current : [];
    for (let i = 0; i < MAX_VISUAL_VENTS; i++) {
      const grp = groupRefs.current[i];
      if (!grp) continue;
      const hv = list[i];
      if (!hv) {
        grp.visible = false;
        continue;
      }
      grp.visible = true;
      grp.position.set(hv.position[0], 0, hv.position[2]);
      const rad = Math.max(0.5, hv.radius);
      const ch = Math.max(0.05, Math.min(1, hv.charge));
      const outerMesh = outerRingRefs.current[i];
      if (outerMesh) outerMesh.scale.set(rad, rad, 1);
      const outerMat = outerMatRefs.current[i];
      if (outerMat) {
        outerMat.color.set(
          hv.id.startsWith('spore')
            ? '#f43f5e'
            : ch > 0.75
              ? '#ff224a'
              : '#a855f7',
        );
      }
      const fillMesh = fillRefs.current[i];
      if (fillMesh) fillMesh.scale.set(rad * ch, rad * ch, 1);
      const fillMat = fillMatRefs.current[i];
      if (fillMat) fillMat.opacity = 0.22 + ch * 0.26;
    }
  });

  return (
    <group>
      {Array.from({length: MAX_VISUAL_VENTS}, (_, i) => (
        <group
          key={`hv-slot-${i}`}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
          visible={false}>
          <mesh
            ref={(el) => {
              outerRingRefs.current[i] = el;
            }}
            position={[0, 0.076, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={3}
            geometry={ventGeos.outer}>
            <meshBasicMaterial
              ref={(el) => {
                outerMatRefs.current[i] = el;
              }}
              color="#a855f7"
              transparent
              opacity={0.85}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-3}
            />
          </mesh>
          <mesh
            ref={(el) => {
              fillRefs.current[i] = el;
            }}
            position={[0, 0.07, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            renderOrder={3}
            geometry={ventGeos.inner}>
            <meshBasicMaterial
              ref={(el) => {
                fillMatRefs.current[i] = el;
              }}
              color="#f43f5e"
              transparent
              opacity={0.28}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-3}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * CELESTIAL MODERN MAIN MENU STAGE — Uncluttered Fantasy Sanctuary Terrace.
 * Reuses existing backdrop, trees, lanterns & drifting blossom atmosphere with ZERO
 * mission markers, destructibles, keepsakes, or gameplay clutter behind Kael.
 */
export const MainMenuStage = React.memo(function MainMenuStage({
  personality,
  lowQuality,
  paused,
}: {
  personality: Personality;
  lowQuality: boolean;
  paused: boolean;
}) {
  const diag = useDiagnosticRender();
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('CELESTIAL_SANCTUARY'), []);
  const lanternTex = useMemo(() => getEnvTextures('LANTERN_CROSSING'), []);

  const ringColor =
    personality === 'SORROW'
      ? '#62CADF'
      : personality === 'CONVERGENCE'
        ? '#F0C574'
        : '#ED535F';

  const fogColor =
    personality === 'SORROW'
      ? '#213148'
      : personality === 'CONVERGENCE'
        ? '#2E284B'
        : '#27233F';

  if (diag.minimalWebglScene) {
    return (
      <group>
        <RigidBody type="fixed" name="menu-floor" colliders={false} friction={1}>
          <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[48, 48]} />
            <meshBasicMaterial color="#272A3E" />
          </mesh>
        </RigidBody>
      </group>
    );
  }

  return (
    <group>
      <fog attach="fog" args={[fogColor, 26, 78]} />

      <LanternCrossingBackdrop
        skyTop="#181D33"
        skyBottom="#6E4A6D"
        personality={personality}
        lowQuality={lowQuality}
        paused={paused}
      />

      {/* Subtle Drifting Blossom Petals */}
      <LanternCrossingAmbientLife lowQuality={lowQuality} paused={paused} />

      {/* Solid Static Floor Physics + Dark Slate Sanctuary Stone Ground */}
      <RigidBody type="fixed" name="menu-floor" colliders={false} friction={1}>
        <CuboidCollider args={[36, 0.5, 36]} position={[0, -0.5, 0]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!lowQuality}>
          <circleGeometry args={[38, 40]} />
          <meshToonMaterial
            map={lanternTex.stonePaver}
            color="#8A8E9E"
            gradientMap={toon2}
          />
        </mesh>
      </RigidBody>

      {/* Hero Showcase Sanctuary Dais Beneath Kael ([0, 0, 14]) */}
      <group position={[0, 0, 14]}>
        <mesh position={[0, 0.015, 0]} receiveShadow={!lowQuality}>
          <cylinderGeometry args={[3.4, 3.7, 0.03, 36]} />
          <meshToonMaterial
            map={tex.plazaStone}
            color="#D9D7E3"
            gradientMap={toon2}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
        <mesh
          position={[0, 0.036, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}>
          <ringGeometry args={[2.95, 3.12, 48]} />
          <meshBasicMaterial
            color={ringColor}
            transparent
            opacity={0.72}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
        <mesh
          position={[0, 0.035, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}>
          <ringGeometry args={[2.1, 2.16, 48]} />
          <meshBasicMaterial
            color="#F0C574"
            transparent
            opacity={0.42}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      </group>

      {/* Framing Background Silhouette: Distant Sanctuary Arch & Blossom Trees (Uncluttered behind Kael!) */}
      <group position={[0.45, 0, 4.8]}>
        {[-3.4, 3.4].map((px, i) => (
          <group key={`menu-col-${i}`} position={[px, 0, 0]}>
            <mesh position={[0, 0.35, 0]} castShadow={!lowQuality}>
              <boxGeometry args={[0.92, 0.7, 0.92]} />
              <meshToonMaterial color="#4A526B" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 2.3, 0]} castShadow={!lowQuality}>
              <cylinderGeometry args={[0.24, 0.3, 3.3, 10]} />
              <meshToonMaterial color="#5A4B6C" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 3.9, 0]}>
              <cylinderGeometry args={[0.34, 0.34, 0.14, 10]} />
              <meshStandardMaterial
                color="#F0C574"
                metalness={0.5}
                roughness={0.35}
              />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 4.15, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[8.2, 0.34, 0.62]} />
          <meshToonMaterial color="#27233F" gradientMap={toon2} />
        </mesh>
      </group>

      {/* Flanking Cherry Blossom Trees & Warm Stone Lanterns Framing Depth */}
      <StylizedTree
        position={[-4.6, 0, 8.2]}
        scale={1.05}
        variant={personality === 'SORROW' ? 'MOONLIT' : 'BLOSSOM'}
        lowQuality={lowQuality}
        paused={paused}
      />
      <StylizedTree
        position={[5.2, 0, 7.6]}
        scale={1.12}
        variant={personality === 'SORROW' ? 'MOONLIT' : 'BLOSSOM'}
        lowQuality={lowQuality}
        paused={paused}
      />
      <StoneGardenLantern position={[-2.9, 0, 11.4]} lit scale={0.86} />
      <StoneGardenLantern position={[3.2, 0, 11.2]} lit scale={0.86} />
      <FloweringBush
        position={[-3.7, 0, 11.8]}
        scale={0.78}
        blossomColor={personality === 'SORROW' ? '#62CADF' : '#E8B7BF'}
      />
      <FloweringBush
        position={[3.9, 0, 11.6]}
        scale={0.82}
        blossomColor="#F0C574"
      />
    </group>
  );
});

/**
 * LANTERN CROSSING — Handcrafted Sunset Fantasy Diorama (~52x52).
 * Memoized to avoid expensive tree reconciliations during gameplay.
 */
export const SilentDistrict = React.memo(function SilentDistrict({
  mode,
  arenaTheme,
  missionStage,
  personality,
  wrathBarrierBroken,
  memoryNoteCollected,
  memoryShrineCooldown,
  lastFlowerViewed,
  keepsakeReturned,
  civilians,
  destructibles,
  mechanisms,
  hazardVentsRef,
  fragmentPickupAvailable,
  fragmentPosition,
  hiddenArtifactAvailable,
  hiddenArtifactPosition,
  controlZonePos,
  controlZoneProgress,
  coreRunPos,
  carryingCore,
  riftGatePos,
  riftGateIdx,
  nearInteractId,
  showWorldHtml,
  shelterHpRatio,
  bossActive,
  fractureStabilizeRatio,
  shrineRingActive = false,
  cafeAvailable,
  storyBeacons = [],
  isInvertedFracture = false,
  playerPosRef,
  paused,
  lowQuality,
}: SilentDistrictProps) {
  const diag = useDiagnosticRender();
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const regionId: EnvRegionId = arenaTheme;
  const tex = useMemo(() => getEnvTextures(regionId), [regionId]);
  const themeDef = useMemo(
    () => REGION_ATLAS.find((r) => r.id === arenaTheme) ?? REGION_ATLAS[0],
    [arenaTheme],
  );
  const meadowFringes = useMemo(
    () => [
      {pos: [-16.2 - 3.9, 0.04, 14.6 - 2.6] as const, radius: 1.55, rotZ: 0},
      {pos: [-16.2 + 3.9, 0.04, 14.6 - 2.4] as const, radius: 1.5, rotZ: 0.7},
      {pos: [-16.2 - 3.8, 0.04, 14.6 + 2.5] as const, radius: 1.6, rotZ: 1.4},
      {pos: [-16.2 + 3.8, 0.04, 14.6 + 2.6] as const, radius: 1.55, rotZ: 2.1},
      {pos: [16.2 - 3.9, 0.04, 14.6 - 2.6] as const, radius: 1.55, rotZ: 0.3},
      {pos: [16.2 + 3.9, 0.04, 14.6 - 2.4] as const, radius: 1.5, rotZ: 1.0},
      {pos: [16.2 - 3.8, 0.04, 14.6 + 2.5] as const, radius: 1.6, rotZ: 1.7},
      {pos: [16.2 + 3.8, 0.04, 14.6 + 2.6] as const, radius: 1.55, rotZ: 2.4},
    ],
    [],
  );
  const showWrathRealm =
    personality === 'RAGE' || personality === 'CONVERGENCE';
  const showMemoryRealm =
    personality === 'SORROW' || personality === 'CONVERGENCE';

  const realmFogColor =
    personality === 'CONVERGENCE'
      ? '#4A4164'
      : personality === 'SORROW'
        ? '#2C3F5E'
        : themeDef.fogColor;

  const regionTreeVariant: TreeVariant =
    arenaTheme === 'MOON_GARDEN' || arenaTheme === 'GLASS_SANCTUARY'
      ? 'MOONLIT'
      : arenaTheme === 'CRIMSON_SHRINE'
        ? 'MAPLE'
        : arenaTheme === 'FORGOTTEN_STATION'
          ? 'SPRING'
          : 'BLOSSOM';

  // Regional texture packs carry their own curated surface pigments, so neutral #FFFFFF avoids muddy double-tinting
  const groundTint = '#FFFFFF';

  // Cached module-level floating island diorama ground skirt (zero recreation across region/mode loads)
  const groundGeometry = useMemo(() => getSharedDistrictGroundGeo(), []);

  if (diag.minimalWebglScene) {
    return (
      <group>
        <RigidBody type="fixed" name="floor" colliders={false} friction={1}>
          <CuboidCollider args={[46, 0.5, 46]} position={[0, -0.5, 0]} />
          <CuboidCollider args={[28, 6, 1]} position={[0, 3, -25.5]} />
          <CuboidCollider args={[28, 6, 1]} position={[0, 3, 25.5]} />
          <CuboidCollider args={[1, 6, 28]} position={[-25.5, 3, 0]} />
          <CuboidCollider args={[1, 6, 28]} position={[25.5, 3, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[52, 52]} />
            <meshBasicMaterial color="#252C3D" />
          </mesh>
        </RigidBody>
      </group>
    );
  }

  return (
    <group>
      <fog attach="fog" args={[realmFogColor, 42, 108]} />

      {/* 3-DEPTH LAYERED TWILIGHT SUNSET SKY, DISTANT MOUNTAINS & HILLSIDE VILLAGES */}
      {!diag.simplifiedScene && (
        <LanternCrossingBackdrop
          skyTop={themeDef.skyTop}
          skyBottom={themeDef.skyBottom}
          personality={personality}
          lowQuality={lowQuality}
          paused={paused}
        />
      )}

      {/* LIVING AMBIENT DETAILS: Region-Specific Weather & Petals */}
      {!diag.simplifiedScene &&
        (arenaTheme === 'LANTERN_CROSSING' ? (
          <LanternCrossingAmbientLife lowQuality={lowQuality} paused={paused} />
        ) : (
          <RegionalAmbientWeather
            region={arenaTheme}
            lowQuality={lowQuality}
            paused={paused}
          />
        ))}

      {/* =================================================================== */}
      {/* PLAYABLE DIORAMA FLOOR & ARCHITECTURAL PERIMETER BOUNDARIES [-25..25]*/}
      {/* =================================================================== */}
      <RigidBody type="fixed" name="floor" colliders={false} friction={1}>
        <CuboidCollider args={[46, 0.5, 46]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[28, 6, 1]} position={[0, 3, -25.5]} />
        <CuboidCollider args={[28, 6, 1]} position={[0, 3, 25.5]} />
        <CuboidCollider args={[1, 6, 28]} position={[-25.5, 3, 0]} />
        <CuboidCollider args={[1, 6, 28]} position={[25.5, 3, 0]} />

        <mesh
          geometry={groundGeometry}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow={!lowQuality}>
          <meshToonMaterial
            map={tex.stonePaver}
            color={groundTint}
            gradientMap={toon2}
          />
        </mesh>
      </RigidBody>

      {!diag.simplifiedScene && (
        <LanternPerimeterWalls region={regionId} lowQuality={lowQuality} />
      )}

      {/* =================================================================== */}
      {/* CENTRAL PLAZA & CONTINUOUS INTERLOCKING FLAGSTONE PATHWAYS          */}
      {/* =================================================================== */}
      <mesh
        position={[0, 0.024, 1.4]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow={!lowQuality}>
        <circleGeometry args={[4.4, 32]} />
        <meshToonMaterial
          map={tex.plazaStone}
          color="#FFFFFF"
          gradientMap={toon2}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      <StonePathway region={regionId} from={[0, 20.5]} to={[0, 9.4]} width={2.45} />
      <StonePathway region={regionId} from={[0, 4.7]} to={[0, 1.8]} width={2.45} />
      <StonePathway region={regionId} from={[-17.2, 0.5]} to={[-4.4, 1.1]} width={2.15} />
      <StonePathway region={regionId} from={[4.4, 1.1]} to={[17.2, 0.5]} width={2.15} />
      <StonePathway region={regionId} from={[-8.5, 14.0]} to={[-2.0, 14.0]} width={1.9} />
      <StonePathway region={regionId} from={[2.0, 14.0]} to={[8.5, 14.0]} width={1.9} />

      {/* Natural Earth Woodland Trails Connecting Blossom Grove, Forgotten Bell, Crystal Clearing & Spirit Pond */}
      {arenaTheme === 'LANTERN_CROSSING' && (
        <>
          <StonePathway region={regionId} variant="earth" from={[-13.6, 20.0]} to={[-12.5, 14.6]} width={1.8} />
          <StonePathway region={regionId} variant="earth" from={[-10.5, 4.6]} to={[-13.8, -5.2]} width={1.65} />
          <StonePathway region={regionId} variant="earth" from={[-14.2, -7.8]} to={[-13.8, -11.2]} width={1.55} />
          <StonePathway region={regionId} variant="earth" from={[10.8, 4.6]} to={[13.6, -4.4]} width={1.65} />
          <StonePathway region={regionId} variant="earth" from={[13.8, -8.2]} to={[8.4, -10.4]} width={1.55} />
          {/* Warm Timber Canal-Side Boardwalks */}
          <WoodenCanalWalkway position={[-6.4, 0, 9.35]} length={6.2} width={1.35} lowQuality={lowQuality} />
          <WoodenCanalWalkway position={[6.4, 0, 9.35]} length={6.2} width={1.35} lowQuality={lowQuality} />
          <WoodenCanalWalkway position={[-6.4, 0, 4.65]} length={6.2} width={1.35} lowQuality={lowQuality} />
          <WoodenCanalWalkway position={[6.4, 0, 4.65]} length={6.2} width={1.35} lowQuality={lowQuality} />
        </>
      )}

      {/* =================================================================== */}
      {/* 1. ARRIVAL GATE (South Village Entrance [0, 0, 21.8])               */}
      {/* =================================================================== */}
      <ArrivalEntranceGate region={regionId} paused={paused} />

      {/* =================================================================== */}
      {/* 2. CANAL DISTRICT (Animated Waterway, Bridges & Spectral Bridge)    */}
      {/* =================================================================== */}
      <CanalWaterwayAndBridges
        region={regionId}
        showMemoryRealm={showMemoryRealm}
        lowQuality={lowQuality}
        paused={paused}
      />

      {/* =================================================================== */}
      {/* 3. CELESTIAL SANCTUARY COURTYARD ([0, 0, -6])                       */}
      {/* =================================================================== */}
      <CelestialSanctuaryCourtyard
        personality={personality}
        bossActive={bossActive}
        lowQuality={lowQuality}
        paused={paused}>
        {/* Stabilize Fracture Core (Carved Celestial Astrolabe Instrument!) */}
        {(shrineRingActive ||
          missionStage === 'FRACTURE_APPROACH' ||
          missionStage === 'STABILIZE_FRACTURE') && (
          <group position={[0, 0, 0]}>
            <CarvedMagicalInstrument
              position={[0, 0, 0]}
              colorHex={fractureStabilizeRatio > 0.6 ? '#8AC9CE' : '#C77A79'}
              active
              scale={1.35}
              ringRadius={4.5}
              ringColor="#8AC9CE"
              paused={paused}
            />
            {showWorldHtml && (
              <Html position={[0, 3.0, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 bg-[#182230]/95 border border-[#8AC9CE] text-[#F5EDE0] text-xs font-bold whitespace-nowrap">
                  CELESTIAL SANCTUARY · {Math.round(fractureStabilizeRatio * 100)}%
                </div>
              </Html>
            )}
          </group>
        )}
      </CelestialSanctuaryCourtyard>

      {/* Chapter 4 Inverted Fracture Dimension Overhead Mirror Obelisks */}
      {isInvertedFracture && (
        <group>
          {[
            [-13.5, 9.5, -10.5, 0.25],
            [13.5, 10.2, -10.5, -0.3],
            [-15.2, 8.8, 5.5, 0.45],
            [15.2, 9.0, 5.5, -0.45],
            [0, 12.2, -15.5, 0.12],
          ].map(([ix, iy, iz, rot], idx) => (
            <group
              key={`inv-obelisk-${idx}`}
              position={[ix as number, iy as number, iz as number]}
              rotation={[Math.PI, rot as number, 0.14 * (idx % 2 === 0 ? 1 : -1)]}>
              <mesh>
                <octahedronGeometry args={[1.35, 0]} />
                <meshStandardMaterial
                  color="#25213B"
                  emissive="#B69BE8"
                  emissiveIntensity={0.7}
                  roughness={0.22}
                  metalness={0.65}
                />
              </mesh>
              <mesh position={[0, -2.2, 0]}>
                <coneGeometry args={[0.75, 2.8, 4]} />
                <meshStandardMaterial
                  color="#383058"
                  emissive={idx % 2 === 0 ? '#E06464' : '#72C6DE'}
                  emissiveIntensity={0.45}
                  roughness={0.3}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Data-Driven Story Campaign Memory Beacons / Mirror Anchors / Prismatic Gateways */}
      {storyBeacons.map((b) => {
        const isNear = nearInteractId === b.id;
        return (
          <group key={b.id} position={[b.x, 0, b.z]}>
            <mesh
              position={[0, 0.056, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
              renderOrder={2}>
              <ringGeometry args={[1.05, 1.42, 24]} />
              <meshBasicMaterial
                color={b.activated ? '#6E9B7D' : b.color}
                transparent
                opacity={b.activated ? 0.42 : 0.85}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0.32, 0]}>
              <cylinderGeometry args={[0.42, 0.56, 0.64, 8]} />
              <meshToonMaterial color="#273449" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.35, 0]} rotation={[0.35, 0.6, 0.25]}>
              <octahedronGeometry args={[b.activated ? 0.32 : 0.46, 0]} />
              <meshStandardMaterial
                color={b.activated ? '#B8CBA8' : b.color}
                emissive={b.activated ? '#6E9B7D' : b.color}
                emissiveIntensity={b.activated ? 0.9 : 2.1}
                toneMapped={false}
              />
            </mesh>
            {!b.activated && (
              <mesh position={[0, 2.4, 0]}>
                <cylinderGeometry args={[0.05, 0.14, 3.6, 6]} />
                <meshBasicMaterial
                  color={b.color}
                  transparent
                  opacity={0.22}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            )}
            {showWorldHtml && isNear && !b.activated && (
              <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-1 bg-[#101624]/95 border-2 border-[#DDBB79] text-[#F4EEE3] text-[10px] font-black whitespace-nowrap shadow-xl">
                  [F] {b.label}
                </div>
              </Html>
            )}
          </group>
        );
      })}

      {/* =================================================================== */}
      {/* 4. MEMORY GARDEN & EVACUATION SHELTER COURTYARD ([-13, 0, 14])      */}
      {/* =================================================================== */}
      {/* Southwest & Southeast Evening Meadow Gardens with Batched Fringe Lobes */}
      {!diag.simplifiedScene && (
        <>
          {[
            [-16.2, 14.6],
            [16.2, 14.6],
          ].map(([gx, gz], idx) => (
            <mesh
              key={`garden-bed-${idx}`}
              position={[gx, 0.025, gz]}
              receiveShadow={!lowQuality}>
              <boxGeometry args={[8.2, 0.05, 7.4]} />
              <meshToonMaterial
                map={tex.grassPatch}
                color="#FFFFFF"
                gradientMap={toon2}
              />
            </mesh>
          ))}
          <MeadowCircleBatch
            items={meadowFringes}
            texture={tex.grassPatch}
            receiveShadow={!lowQuality}
          />
        </>
      )}

      {/* Peaceful Memory Garden Shelter Courtyard ([-13, 0, 14]) */}
      <group position={[-13, 0, 14]}>
        <mesh position={[0, 0.012, 0]} receiveShadow={!lowQuality}>
          <cylinderGeometry args={[4.6, 4.9, 0.024, 28]} />
          <meshToonMaterial
            map={tex.plazaStone}
            color="#FFFFFF"
            gradientMap={toon2}
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
        <mesh
          position={[0, 0.032, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={1}>
          <ringGeometry args={[4.05, 4.4, 32]} />
          <meshBasicMaterial
            color={shelterHpRatio > 0.4 ? '#8AC9CE' : '#F27B52'}
            transparent
            opacity={0.78}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
        {/* Decorative Garden Shrine, Bench & Flowering Shrubs framing West edge */}
        <MiniShrine position={[-3.4, 0.08, -2.1]} rotationY={0.75} lit />
        <VillageBench position={[-3.2, 0.08, 2.3]} rotationY={2.35} />
        <FloweringBush position={[-3.8, 0.08, 0.2]} scale={0.85} blossomColor="#E8B7BF" />
        <StoneGardenLantern position={[3.4, 0.08, 2.4]} lit scale={0.85} />
        {showWorldHtml && mode === 'LAST_HOPE' && (
          <Html position={[0, 3.2, 0]} center zIndexRange={[10, 0]}>
            <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
              MEMORY GARDEN SHELTER · {Math.round(shelterHpRatio * 100)}%
            </div>
          </Html>
        )}
      </group>

      {/* =================================================================== */}
      {/* 5. REGION-DISTINCT PHYSICAL ARCHITECTURE & LANDMARKS (REBIRTH F)    */}
      {/* =================================================================== */}
      {!diag.simplifiedScene && (arenaTheme === 'LANTERN_CROSSING' ? (
        <>
          <MarketStorefront
            position={[-20, 0, -17]}
            width={8.5}
            height={8.0}
            depth={7.5}
            variant="CRAFT_HALL"
            title="LANTERN CRAFT"
            subtitle="WORKSHOP HALL"
            roofColor="#4B4468"
            wallColor="#E8D8C4"
            awningColor="#B97078"
            signIcon="forge"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />
          <MarketStorefront
            position={[20, 0, -17]}
            width={8.5}
            height={8.6}
            depth={7.5}
            variant="TEA_HOUSE"
            title="TEA HOUSE"
            subtitle="TWILIGHT BREW"
            roofColor="#3B4964"
            wallColor="#EFE2CF"
            awningColor="#59687D"
            signIcon="garden"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />
          <MarketStorefront
            position={[-22, 0, 0]}
            rotationY={Math.PI / 2}
            width={8.5}
            height={7.2}
            depth={7.0}
            variant="BOOKSHOP"
            title="BOOKSHOP"
            subtitle="TALES & SCROLLS"
            roofColor="#514A75"
            wallColor="#E2D5C3"
            awningColor="#8274A7"
            signIcon="archive"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />
          <MarketStorefront
            position={[22, 0, 0]}
            rotationY={-Math.PI / 2}
            width={8.5}
            height={7.4}
            depth={7.0}
            variant="FLORIST"
            title="BLOSSOM SHOP"
            subtitle="GARDEN FLORIST"
            roofColor="#3F595E"
            wallColor="#EBE0CE"
            awningColor="#B97078"
            signIcon="garden"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />
          <MarketStorefront
            position={[-11, 0, 12.5]}
            width={4.6}
            height={4.4}
            depth={4.2}
            variant="CAFE"
            title="ROASTERY"
            subtitle="WARDEN CAFE"
            roofColor="#43536E"
            wallColor="#EDE1CE"
            awningColor="#59687D"
            signIcon="guild"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />
          <MarketStorefront
            position={[11.5, 0, 12.5]}
            width={4.6}
            height={4.4}
            depth={4.2}
            variant="RAMEN"
            title="NOODLE BAR"
            subtitle="WARM BROTH"
            roofColor="#6B4450"
            wallColor="#E8D9C5"
            awningColor="#B97078"
            signIcon="forge"
            region={regionId}
            occludePlayerRef={playerPosRef}
            paused={paused}
          />

          <ArtisanMarketStall
            position={[8.4, 0, 13.8]}
            rotationY={-Math.PI / 2}
            awningColor="#C77A79"
            paused={paused}
          />
          <TeaTableCorner position={[-6.4, 0, 16.0]} rotationY={0.25} />
          <TeaTableCorner position={[6.4, 0, 16.0]} rotationY={-0.25} />

          {/* Flagship Lantern Crossing Blossom Groves & Canal Lanterns */}
          <RigidBody type="fixed" position={[-15.5, 0, 16.8]} colliders={false}>
            <CuboidCollider args={[0.42, 1.4, 0.42]} position={[0, 1.4, 0]} />
            <TreeOfTomorrow
              scale={0.92}
              blooming
              lit
              occludePlayerRef={playerPosRef}
              paused={paused}
            />
          </RigidBody>
          <RigidBody type="fixed" position={[15.5, 0, 16.8]} colliders={false}>
            <CuboidCollider args={[0.42, 1.4, 0.42]} position={[0, 1.4, 0]} />
            <TreeOfTomorrow
              scale={0.94}
              blooming
              lit
              occludePlayerRef={playerPosRef}
              paused={paused}
            />
          </RigidBody>
          <RigidBody type="fixed" position={[-16.8, 0, -10.2]} colliders={false}>
            <CuboidCollider args={[0.4, 1.4, 0.4]} position={[0, 1.4, 0]} />
            <StylizedTree
              scale={1.08}
              variant={regionTreeVariant}
              occludePlayerRef={playerPosRef}
              lowQuality={lowQuality}
              paused={paused}
            />
          </RigidBody>
          <RigidBody type="fixed" position={[15.2, 0, -11.5]} colliders={false}>
            <CuboidCollider args={[0.4, 1.4, 0.4]} position={[0, 1.4, 0]} />
            <StylizedTree
              scale={1.08}
              variant="MAPLE"
              occludePlayerRef={playerPosRef}
              lowQuality={lowQuality}
              paused={paused}
            />
          </RigidBody>

          <HavenLantern position={[-4.2, 0, 9.4]} lit scale={0.94} sway paused={paused} />
          <HavenLantern position={[4.2, 0, 9.4]} lit scale={0.94} sway paused={paused} />
          <HavenLantern position={[-4.2, 0, 4.5]} lit scale={0.94} sway paused={paused} />
          <HavenLantern position={[4.2, 0, 4.5]} lit scale={0.94} sway paused={paused} />
          <FloweringBush position={[-5.2, 0, 4.5]} scale={0.75} blossomColor="#E8B7BF" />
          <FloweringBush position={[5.2, 0, 4.5]} scale={0.75} blossomColor="#F5D99B" />
          <MossyBoulder position={[14.2, 0, 13.8]} scale={0.8} />
          <FernCluster position={[13.6, 0, 14.5]} scale={1.0} />

          {/* CELESTIAL WILDLANDS HERO LANDMARKS (Blossom Arch, Forgotten Bell, Spirit Pond & Wildland Flora) */}
          <BlossomArchLandmark
            position={[-14.2, 0, 20.6]}
            rotationY={0.18}
            lowQuality={lowQuality}
            paused={paused}
          />
          <ForgottenBellLandmark
            position={[-16.2, 0, -6.4]}
            rotationY={0.42}
            lowQuality={lowQuality}
            paused={paused}
          />
          <SpiritPondLandmark
            position={[15.8, 0, -6.2]}
            lowQuality={lowQuality}
            paused={paused}
          />
          {/* Natural Mossy Woodland Clearing Pads for Forgotten Bell & Crystal Clearing Habitats */}
          {[
            [-14.5, -8.5, 4.2],
            [12.5, -10.2, 3.8],
          ].map(([mx, mz, mr], mi) => (
            <mesh
              key={`wild-pad-${mi}`}
              position={[mx, 0.022, mz]}
              rotation={[-Math.PI / 2, 0, mi * 0.8]}
              receiveShadow={!lowQuality}>
              <circleGeometry args={[mr, 16]} />
              <meshToonMaterial
                map={tex.grassPatch}
                color="#FFFFFF"
                gradientMap={toon2}
                polygonOffset
                polygonOffsetFactor={-1}
              />
            </mesh>
          ))}
          <WildlandFloraInstanced lowQuality={lowQuality} />
        </>
      ) : (
        <RegionalDistrictStructures
          region={arenaTheme}
          playerPosRef={playerPosRef}
          lowQuality={lowQuality}
          paused={paused}
        />
      ))}

      {/* Preserved Espresso / Tea Refreshment Station Across All Regions */}
      <group position={[-8.2, 0, 13.8]}>
        <ArtisanMarketStall
          position={[0, 0, 0]}
          rotationY={Math.PI / 2}
          awningColor={arenaTheme === 'CRIMSON_SHRINE' ? '#B66A4E' : '#527F91'}
          highlightReady={cafeAvailable}
          region={regionId}
          paused={paused}
        />
        {cafeAvailable && (
          <>
            <mesh position={[0.45, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.15, 1.38, 24]} />
              <meshBasicMaterial
                color="#8AC9CE"
                transparent
                opacity={0.72}
                depthWrite={false}
              />
            </mesh>
            {showWorldHtml && nearInteractId === 'CAFE_ESPRESSO' && (
              <Html position={[0, 2.5, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                  WARDEN ESPRESSO · PRESS F (+40 HP)
                </div>
              </Html>
            )}
          </>
        )}
      </group>

      {/* =================================================================== */}
      {/* SMALL KINDNESSES & STORY ENVIRONMENTAL MOMENTS (EXACT COORDS!)      */}
      {/* =================================================================== */}
      {/* THE LAST FLOWER sprouting through cracked stone pavement ([-5.6, 0, 11.4]) */}
      <group position={[-5.6, 0, 11.4]}>
        <mesh position={[0, 0.03, 0]} receiveShadow={!lowQuality}>
          <cylinderGeometry args={[0.46, 0.54, 0.06, 7]} />
          <meshToonMaterial color="#777B76" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.02, 0.028, 0.36, 6]} />
          <meshToonMaterial color="#788F68" gradientMap={toon2} />
        </mesh>
        <mesh position={[-0.08, 0.16, 0]} rotation={[0, 0, 0.65]}>
          <boxGeometry args={[0.14, 0.03, 0.06]} />
          <meshToonMaterial color="#A8B78A" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.08, 0.2, 0]} rotation={[0, 0, -0.6]}>
          <boxGeometry args={[0.14, 0.03, 0.06]} />
          <meshToonMaterial color="#A8B78A" gradientMap={toon2} />
        </mesh>
        {[0, 1, 2, 3, 4].map((pi) => {
          const ang = (pi / 5) * Math.PI * 2;
          return (
            <mesh
              key={pi}
              position={[Math.cos(ang) * 0.09, 0.4, Math.sin(ang) * 0.09]}
              rotation={[0.45, -ang, 0]}>
              <boxGeometry args={[0.08, 0.025, 0.12]} />
              <meshStandardMaterial
                color="#FFF1D6"
                emissive="#F5D99B"
                emissiveIntensity={lastFlowerViewed ? 1.1 : 0.65}
              />
            </mesh>
          );
        })}
        <mesh position={[0, 0.42, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial
            color="#F5D99B"
            emissive="#E7B38C"
            emissiveIntensity={1.0}
          />
        </mesh>
        {!lastFlowerViewed && (
          <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.92, 1.08, 24]} />
            <meshBasicMaterial color="#F5D99B" transparent opacity={0.62} />
          </mesh>
        )}
        {showWorldHtml && nearInteractId === 'THE_LAST_FLOWER' && (
          <Html position={[0, 1.25, 0]} center zIndexRange={[10, 0]}>
            <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#F5D99B] text-[#FFF1D6] text-xs font-bold whitespace-nowrap">
              PRESS F · OBSERVE THE LAST FLOWER
            </div>
          </Html>
        )}
      </group>

      {/* LOST BRASS KEEPSAKE ([6.2, 0, 11.2]) */}
      {!keepsakeReturned && (
        <group position={[6.2, 0, 11.2]}>
          <mesh position={[0, 0.14, 0]} rotation={[0.4, 0.6, 0]}>
            <torusGeometry args={[0.14, 0.035, 6, 14]} />
            <meshStandardMaterial
              color="#F5D99B"
              emissive="#E7B38C"
              emissiveIntensity={0.85}
              metalness={0.65}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.82, 0.98, 20]} />
            <meshBasicMaterial color="#E7B38C" transparent opacity={0.65} />
          </mesh>
          {showWorldHtml && nearInteractId === 'LOST_KEEPSAKE' && (
            <Html position={[0, 1.15, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#E7B38C] text-[#FFF1D6] text-xs font-bold whitespace-nowrap">
                PRESS F · RETURN LOST KEEPSAKE
              </div>
            </Html>
          )}
        </group>
      )}

      {/* =================================================================== */}
      {/* FRACTURED REALITY & CARVED MAGICAL INSTRUMENTS (EXACT COORDS!)      */}
      {/* =================================================================== */}
      {/* WRATH REALM DESTRUCTIBLE SEAL ([-14.5, 0, 1.5]) */}
      {!wrathBarrierBroken && (
        <group position={[-14.5, 0, 1.5]}>
          {showWrathRealm ? (
            <>
              <CarvedMagicalInstrument
                colorHex="#C64C45"
                active
                scale={1.1}
                ringRadius={1.7}
                ringColor="#C64C45"
                paused={paused}
              />
              {showWorldHtml && nearInteractId === 'WRATH_SEAL' && (
                <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
                  <div className="px-2.5 py-0.5 bg-[#2A1520]/95 border border-[#F27B52] text-[#FFD29D] text-xs font-bold whitespace-nowrap">
                    WRATH SEAL · ATTACK TO SHATTER (+SHARDS)
                  </div>
                </Html>
              )}
            </>
          ) : (
            <mesh position={[0, 0.9, 0]}>
              <octahedronGeometry args={[0.72, 0]} />
              <meshBasicMaterial
                color="#C77A79"
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* CHILD'S FESTIVAL MEMORY ([14.5, 0, 10.5]) */}
      {!memoryNoteCollected && (
        <group position={[14.5, 0, 10.5]}>
          {showMemoryRealm ? (
            <>
              <group position={[-0.65, 0, -0.35]}>
                <mesh position={[0, 0.55, 0]}>
                  <capsuleGeometry args={[0.16, 0.35, 4, 8]} />
                  <meshBasicMaterial
                    color="#8AC9CE"
                    transparent
                    opacity={0.42}
                    depthWrite={false}
                  />
                </mesh>
                <mesh position={[0, 1.02, 0]}>
                  <sphereGeometry args={[0.17, 10, 8]} />
                  <meshBasicMaterial
                    color="#E3EFE9"
                    transparent
                    opacity={0.5}
                  />
                </mesh>
              </group>
              <CarvedMagicalInstrument
                colorHex="#8AC9CE"
                active
                scale={0.85}
                ringRadius={1.55}
                ringColor="#8AC9CE"
                paused={paused}
              />
              {showWorldHtml && nearInteractId === 'MEMORY_ECHO' && (
                <Html position={[0, 2.1, 0]} center zIndexRange={[10, 0]}>
                  <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                    PRESS F · VIEW CHILD’S FESTIVAL MEMORY
                  </div>
                </Html>
              )}
            </>
          ) : (
            <mesh position={[0, 0.8, 0]}>
              <octahedronGeometry args={[0.28, 0]} />
              <meshBasicMaterial
                color="#8AC9CE"
                transparent
                opacity={0.22}
                depthWrite={false}
              />
            </mesh>
          )}
        </group>
      )}

      {/* MEMORY PROTECTIVE SHRINE ([-14.5, 0, -11.5]) — Framed by Peaceful Stone Alcove */}
      <MemoryShrineAlcove
        position={[-14.5, 0, -11.5]}
        region={regionId}
        lowQuality={lowQuality}
      />
      <group position={[-14.5, 0, -11.5]}>
        <CarvedMagicalInstrument
          colorHex="#628E59"
          active={showMemoryRealm && memoryShrineCooldown <= 0}
          ringRadius={showMemoryRealm ? 1.9 : undefined}
          ringColor={memoryShrineCooldown > 0 ? '#777B76' : '#83CBD3'}
          paused={paused}
        />
        {showMemoryRealm &&
          showWorldHtml &&
          nearInteractId === 'MEMORY_SHRINE' &&
          memoryShrineCooldown <= 0 && (
            <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#83A96E] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                PRESS F · MEMORY SHRINE (+45 HP &amp; WARD)
              </div>
            </Html>
          )}
      </group>

      {/* Ref-Driven Environmental Hazard Vents (Zero React Re-Renders!) */}
      <HazardVentsLayer
        ventsRef={hazardVentsRef}
        enabled={mode !== 'HQ' && mode !== 'TRAINING_ARENA'}
      />

      {/* Healing / Resonance Relay Mechanisms */}
      {mechanisms.map((mech) => (
        <group key={mech.id} position={mech.position}>
          <CarvedMagicalInstrument
            colorHex="#8AC9CE"
            active={mech.cooldownLeft <= 0}
            ringRadius={1.7}
            ringColor={mech.cooldownLeft > 0 ? '#777B76' : '#8AC9CE'}
            paused={paused}
          />
          {showWorldHtml && nearInteractId === mech.id && (
            <Html position={[0, 2.5, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                {mech.cooldownLeft > 0
                  ? `${mech.name} (${Math.ceil(mech.cooldownLeft)}s)`
                  : `PRESS F · ${mech.name.toUpperCase()}`}
              </div>
            </Html>
          )}
        </group>
      ))}

      {/* Control / Clash Zone */}
      {(mode === 'FRACTURE_CONTROL' || mode === 'WARDEN_CLASH') && (
        <group position={controlZonePos}>
          <CarvedMagicalInstrument
            colorHex={mode === 'WARDEN_CLASH' ? '#F5D99B' : '#8AC9CE'}
            active
            scale={1.15}
            ringRadius={4.9}
            ringColor={mode === 'WARDEN_CLASH' ? '#F5D99B' : '#8AC9CE'}
            paused={paused}
          />
          {showWorldHtml && (
            <Html position={[0, 2.75, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#F5EDE0] text-xs font-bold whitespace-nowrap">
                {mode === 'WARDEN_CLASH'
                  ? 'CRYSTAL ARENA ZONE (3v3 AI)'
                  : `FRACTURE ZONE · ${Math.round(controlZoneProgress * 100)}%`}
              </div>
            </Html>
          )}
        </group>
      )}

      {/* CORE RUN */}
      {mode === 'CORE_RUN' && (
        <>
          {!carryingCore && (
            <group position={coreRunPos}>
              <CarvedMagicalInstrument
                colorHex="#F5D99B"
                active
                ringRadius={1.9}
                ringColor="#F5D99B"
                paused={paused}
              />
              {showWorldHtml && nearInteractId === 'CORE_ARTIFACT' && (
                <Html position={[0, 2.35, 0]} center zIndexRange={[10, 0]}>
                  <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#F5D99B] text-[#FFF1D6] text-xs font-bold whitespace-nowrap">
                    SUPERNATURAL CORE · PRESS F TO CARRY
                  </div>
                </Html>
              )}
            </group>
          )}
          <group position={[0, 0, 17]}>
            <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[3.0, 3.45, 32]} />
              <meshBasicMaterial color="#83A96E" transparent opacity={0.82} />
            </mesh>
            {showWorldHtml && (
              <Html position={[0, 2.2, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#83A96E] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                  EXTRACTION ZONE
                </div>
              </Html>
            )}
          </group>
        </>
      )}

      {/* RIFT RUSH */}
      {mode === 'RIFT_RUSH' && (
        <group position={riftGatePos}>
          <CarvedMagicalInstrument
            colorHex="#8AC9CE"
            active
            scale={1.2}
            ringRadius={3.25}
            ringColor="#8AC9CE"
            paused={paused}
          />
          {showWorldHtml && (
            <Html position={[0, 3.0, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                RIFT GATE {riftGateIdx + 1}/3 · CLEAR GUARDIANS
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Main Story Memory Fragment */}
      {fragmentPickupAvailable && (
        <group position={fragmentPosition}>
          <CarvedMagicalInstrument
            colorHex="#F5D99B"
            active
            scale={0.9}
            ringRadius={1.65}
            ringColor="#F5D99B"
            paused={paused}
          />
          {showWorldHtml && nearInteractId === 'FRAGMENT' && (
            <Html position={[0, 2.2, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#F5D99B] text-[#FFF1D6] text-xs font-bold whitespace-nowrap">
                MEMORY FRAGMENT · PRESS F
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Hidden Secret Shrine Artifact */}
      {hiddenArtifactAvailable && (
        <group position={hiddenArtifactPosition}>
          <CarvedMagicalInstrument
            colorHex="#8AC9CE"
            active
            scale={0.92}
            ringRadius={1.6}
            ringColor="#8AC9CE"
            paused={paused}
          />
          {showWorldHtml && nearInteractId === 'HIDDEN_ARTIFACT' && (
            <Html position={[0, 2.2, 0]} center zIndexRange={[10, 0]}>
              <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap">
                HIDDEN ARTIFACT · PRESS F
              </div>
            </Html>
          )}
        </group>
      )}

      {/* Destructible Wooden Crates, Crystalline Arrangements, Nests & Timber Alley Barrier */}
      {destructibles.map((obj) =>
        obj.broken ? null : (
          <group key={obj.id} position={obj.position}>
            {obj.kind === 'CRATE' && (
              <>
                <mesh position={[0, 0.45, 0]} castShadow={!lowQuality}>
                  <boxGeometry args={[0.95, 0.9, 0.95]} />
                  <meshToonMaterial
                    map={tex.woodBeam}
                    color="#A47C5D"
                    gradientMap={toon2}
                  />
                </mesh>
                <mesh position={[0, 0.45, 0]}>
                  <boxGeometry args={[1.0, 0.14, 1.0]} />
                  <meshStandardMaterial
                    color="#E8C58E"
                    metalness={0.5}
                    roughness={0.38}
                  />
                </mesh>
              </>
            )}
            {obj.kind === 'BARRIER' && (
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider
                  args={[1.8, 1.2, 0.55]}
                  position={[0, 1.2, 0]}
                />
                <mesh position={[0, 0.85, 0]} castShadow={!lowQuality}>
                  <boxGeometry args={[3.4, 1.55, 0.72]} />
                  <meshToonMaterial
                    map={tex.woodBeam}
                    color="#89674E"
                    gradientMap={toon2}
                  />
                </mesh>
                <mesh position={[0, 1.1, 0]}>
                  <boxGeometry args={[3.5, 0.2, 0.8]} />
                  <meshStandardMaterial
                    color="#F5D99B"
                    emissive="#E7B38C"
                    emissiveIntensity={0.65}
                  />
                </mesh>
                {showWorldHtml && (
                  <Html position={[0, 2.1, 0]} center zIndexRange={[10, 0]}>
                    <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#F5D99B] text-[#FFF1D6] text-xs font-bold whitespace-nowrap">
                      FRAGILE SHORTCUT · ATTACK TO BREAK
                    </div>
                  </Html>
                )}
              </RigidBody>
            )}
            {obj.kind === 'CRYSTAL' && (
              <group>
                {/* Sculpted Stone Base + Faceted Cluster */}
                <mesh position={[0, 0.16, 0]}>
                  <cylinderGeometry args={[0.45, 0.55, 0.32, 7]} />
                  <meshToonMaterial color="#777B76" gradientMap={toon2} />
                </mesh>
                <mesh position={[0, 0.88, 0]} castShadow={!lowQuality}>
                  <octahedronGeometry args={[0.56, 0]} />
                  <meshStandardMaterial
                    color="#C987A0"
                    emissive="#8274A7"
                    emissiveIntensity={1.35}
                  />
                </mesh>
                <mesh
                  position={[0.32, 0.52, 0.15]}
                  rotation={[0.2, 0.4, -0.35]}>
                  <octahedronGeometry args={[0.28, 0]} />
                  <meshStandardMaterial
                    color="#8AC9CE"
                    emissive="#527F91"
                    emissiveIntensity={1.1}
                  />
                </mesh>
              </group>
            )}
            {obj.kind === 'NEST' && (
              <group>
                <mesh position={[0, 0.75, 0]} castShadow={!lowQuality}>
                  <dodecahedronGeometry args={[0.96, 0]} />
                  <meshToonMaterial color="#4A3656" gradientMap={toon2} />
                </mesh>
                <mesh position={[0, 1.62, 0]}>
                  <octahedronGeometry args={[0.38, 0]} />
                  <meshStandardMaterial
                    color="#C64C45"
                    emissive="#C64C45"
                    emissiveIntensity={1.65}
                  />
                </mesh>
              </group>
            )}
          </group>
        ),
      )}

      {/* Stylized Chibi Civilians */}
      {!diag.hideSupportingCast && civilians.map((civ, idx) => {
        const displayPos: [number, number, number] = civ.rescued
          ? [-14 + idx * 1.4, 0, 15 - (idx % 2) * 1.2]
          : civ.position;
        const isNear = nearInteractId === civ.id;
        return (
          <group key={civ.id} position={displayPos}>
            <AnimeSupportingCharacter
              coatColor={civ.coatColor}
              hairColor={civ.hairColor}
              eyeColor="#8AC9CE"
              accentColor="#F5D99B"
              pose={civ.rescued ? 'IDLE' : 'TRAPPED'}
              paused={paused}
            />
            {!civ.rescued && (
              <>
                <mesh position={[0.68, 0.28, -0.4]} castShadow>
                  <dodecahedronGeometry args={[0.52, 0]} />
                  <meshToonMaterial color="#777B76" gradientMap={toon2} />
                </mesh>
                <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[1.75, 2.02, 28]} />
                  <meshBasicMaterial
                    color={isNear ? '#8AC9CE' : '#F5D99B'}
                    transparent
                    opacity={0.82}
                  />
                </mesh>
              </>
            )}
            {showWorldHtml && !civ.rescued && isNear && (
              <Html position={[0, 2.1, 0]} center zIndexRange={[10, 0]}>
                <div className="px-2.5 py-0.5 bg-[#0f172a]/95 border border-[#8AC9CE] text-[#E3EFE9] text-xs font-bold whitespace-nowrap shadow">
                  {`PRESS F · RESCUE ${civ.name.toUpperCase()}`}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
});
