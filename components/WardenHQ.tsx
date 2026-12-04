import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  HQ_DECOR_COLLIDERS,
  HQ_DUMMY_POS,
  HQ_NPCS,
  HQ_PEACEFUL_SPOTS,
  HQ_PLAZA_CENTER,
  HQ_PLAZA_COLLIDER,
  HQ_STATIONS,
  type HqNpcConfig,
  type HqPeacefulSpotConfig,
  type HqStationConfig,
} from '../data/hqLayout';
import {useEnvBatchAnimation} from '../systems/envAnimator';
import {useCameraOcclusion} from '../systems/environmentOcclusion';
import type {PlayerProgression, QualityTier} from '../types';
import {getEnvToonRamp, getToonRamp3} from '../utils/toonMaterials';
import {AnimeSupportingCharacter} from './AnimeSupportingCast';
import {
  ArchDoorway,
  DecorativeBanner,
  FernCluster,
  FernClusterBatch,
  FloweringBush,
  FloweringBushBatch,
  FlowerPlanter,
  FourWeaponDisplayRack,
  FramedWindow,
  getEnvTextures,
  HangingLantern,
  HavenLantern,
  MiniShrine,
  MossyBoulder,
  MossyBoulderBatch,
  ResidentialCottage,
  ShopAwning,
  SignpostPlaque,
  StoneFoundation,
  StoneGardenLantern,
  StonePathway,
  StylizedTree,
  TeaTableCorner,
  TiledRoof,
  TimberBridge,
  TimberPillar,
  TreeOfTomorrow,
  useAnimatedWaterTexture,
  useDiagnosticRender,
  VillageBench,
  WoodenFence,
} from './EnvironmentKit';
import {HQAtmosphere} from './HQAtmosphere';

export interface WardenHQProps {
  progression: PlayerProgression;
  nearStation: string | null;
  showWorldHtml: boolean;
  dummyHitFlashRef: React.MutableRefObject<number>;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  quality: QualityTier;
  paused: boolean;
}

// ============================================================================
// 1. CELESTIAL PASSAGE — FRACTURE GATE (North [0, 0, -10.8])
// ============================================================================
function FractureGateBuilding({
  reconstructedTier,
  paused,
}: {
  reconstructedTier: number;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('CELESTIAL_SANCTUARY'), []);
  const veilRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const shardOrbitRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    if (veilRef.current) {
      veilRef.current.rotation.z = t * 0.2;
      const sc = 1 + Math.sin(t * 1.8) * 0.028;
      veilRef.current.scale.set(sc, sc, 1);
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.32;
    }
    if (shardOrbitRef.current) {
      shardOrbitRef.current.rotation.y = t * 0.36;
      shardOrbitRef.current.position.y = 4.65 + Math.sin(t * 1.3) * 0.14;
    }
  });

  return (
    <group position={[0, 0, -10.8]}>
      {/* Ancient Carved Stone & Pale Marble Approach Steps with Flanking Cheek-Walls */}
      <mesh position={[0, 0.1, 1.42]} receiveShadow>
        <boxGeometry args={[5.8, 0.2, 1.65]} />
        <meshToonMaterial map={tex.stoneWall} color="#E0E3EB" gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 0.24, 0.35]} receiveShadow>
        <boxGeometry args={[6.6, 0.28, 2.2]} />
        <meshToonMaterial map={tex.stoneWall} color="#C8CEDB" gradientMap={toon2} />
      </mesh>
      {[-3.05, 3.05].map((cx, ci) => (
        <group key={`cheek-${ci}`} position={[cx, 0, 1.5]}>
          <mesh position={[0, 0.32, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.42, 0.64, 1.45]} />
            <meshToonMaterial map={tex.stoneWall} color="#A4B0C2" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <boxGeometry args={[0.48, 0.08, 1.54]} />
            <meshStandardMaterial color="#E6C98B" metalness={0.5} roughness={0.38} />
          </mesh>
        </group>
      ))}

      {/* Twin Tiered Celestial Stone Pillars with Moldings & Antique Gold Collars */}
      {[-2.65, 2.65].map((px, i) => (
        <group key={i} position={[px, 0.35, 0]}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.34, 0.9, 1.34]} />
            <meshToonMaterial map={tex.stoneWall} color="#B8BCC6" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[1.18, 0.12, 1.18]} />
            <meshToonMaterial color="#647486" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 2.25, 0]} castShadow>
            <boxGeometry args={[0.96, 2.75, 0.98]} />
            <meshToonMaterial map={tex.stoneWall} color="#A4B0C2" gradientMap={toon2} />
          </mesh>
          {/* Carved Warden Rune Tablet */}
          <mesh position={[0, 1.75, 0.5]}>
            <boxGeometry args={[0.42, 1.48, 0.04]} />
            <meshToonMaterial color="#B8BCC6" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 1.75, 0.52]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.24, 0.24, 0.04]} />
            <meshStandardMaterial
              color="#83BCCB"
              emissive="#8274A7"
              emissiveIntensity={0.65}
            />
          </mesh>
          {/* Antique Gold Collar Trim */}
          <mesh position={[0, 3.6, 0]}>
            <boxGeometry args={[1.18, 0.14, 1.18]} />
            <meshStandardMaterial color="#E6C98B" metalness={0.55} roughness={0.38} />
          </mesh>
          <mesh position={[0, 3.84, 0]} castShadow>
            <boxGeometry args={[1.4, 0.34, 1.38]} />
            <meshToonMaterial color="#647486" gradientMap={toon2} />
          </mesh>
        </group>
      ))}

      {/* Monumental Layered Stone Lintel, Antique Gold Molding & Crown Archway */}
      <mesh position={[0, 4.45, 0]} castShadow>
        <boxGeometry args={[6.9, 0.56, 1.32]} />
        <meshToonMaterial color="#46566E" gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 4.74, 0]}>
        <boxGeometry args={[7.25, 0.08, 1.42]} />
        <meshStandardMaterial color="#E6C98B" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, 4.94, 0]} castShadow>
        <boxGeometry args={[7.85, 0.34, 1.56]} />
        <meshToonMaterial
          color={reconstructedTier >= 2 ? '#765442' : '#58677C'}
          gradientMap={toon2}
        />
      </mesh>
      <mesh position={[0, 5.45, 0]} castShadow>
        <boxGeometry args={[4.4, 0.52, 1.0]} />
        <meshToonMaterial color="#384457" gradientMap={toon2} />
      </mesh>
      {[-3.82, 3.82].map((fx, fi) => (
        <mesh
          key={`lintel-fin-${fi}`}
          position={[fx, 5.14, 0]}
          rotation={[0, 0, fi === 0 ? 0.32 : -0.32]}>
          <boxGeometry args={[0.26, 0.24, 0.55]} />
          <meshStandardMaterial color="#E6C98B" metalness={0.55} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 4.78, 0.72]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.52, 0.52, 0.14]} />
        <meshStandardMaterial
          color="#E8C58E"
          emissive="#E8C58E"
          emissiveIntensity={0.32}
          metalness={0.55}
          roughness={0.35}
        />
      </mesh>

      {/* Controlled Portal Depth (Distinct Stone vs. Deep Twilight Supernatural Energy) */}
      <group position={[0, 2.38, -0.08]}>
        <mesh>
          <ringGeometry args={[1.66, 1.92, 32]} />
          <meshStandardMaterial
            color="#46566E"
            emissive="#5A7490"
            emissiveIntensity={0.55}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={veilRef} position={[0, 0, -0.04]}>
          <circleGeometry args={[1.68, 32]} />
          <meshBasicMaterial
            map={tex.portalSwirl}
            transparent
            opacity={0.84}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh ref={innerRingRef} position={[0, 0, 0.03]}>
          <ringGeometry args={[1.05, 1.15, 6]} />
          <meshBasicMaterial
            color="#E8C58E"
            transparent
            opacity={0.5}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* Sparse Floating Carved Architectural Fragments */}
      <group ref={shardOrbitRef} position={[0, 4.65, 0]}>
        {[0, 1, 2, 3].map((idx) => {
          const ang = (idx / 4) * Math.PI * 2 + 0.4;
          return (
            <mesh
              key={idx}
              position={[
                Math.cos(ang) * 3.1,
                idx % 2 === 0 ? 0.35 : -0.15,
                Math.sin(ang) * 1.15,
              ]}
              rotation={[idx * 0.7, idx * 0.5, 0.3]}>
              <dodecahedronGeometry args={[0.24, 0]} />
              <meshToonMaterial color="#8496AC" gradientMap={toon2} />
            </mesh>
          );
        })}
      </group>

      <MossyBoulder position={[-3.7, 0, 0.5]} scale={0.75} />
      <MossyBoulder position={[3.7, 0, 0.5]} scale={0.75} rotationY={1.4} />
      <HavenLantern position={[-3.6, 0, 1.65]} lit scale={0.95} sway paused={paused} />
      <HavenLantern position={[3.6, 0, 1.65]} lit scale={0.95} sway paused={paused} />

      <SignpostPlaque
        position={[0, 5.45, 0.62]}
        title="FRACTURE GATE"
        subtitle="CELESTIAL PASSAGE"
        accentHex="#8AC9CE"
        iconKind="portal"
        width={2.6}
        height={0.8}
      />
    </group>
  );
}

// ============================================================================
// 2. THE EMBER WORKSHOP — WEAPON FORGE (West [-10.8, 0, -2.2])
// ============================================================================
function WeaponForgeBuilding({
  hasWeaponRack,
  paused,
}: {
  hasWeaponRack: boolean;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const emberMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const sparksRef = useRef<THREE.Group>(null);
  const wallFadeRef = useRef<THREE.Group>(null);

  useCameraOcclusion(wallFadeRef, {
    enabled: true,
    category: 'WALL',
    localBounds: {
      min: [-2.65, 0.4, -2.15],
      max: [2.65, 5.4, 1.9],
    },
    fadedOpacity: 0.3,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });

  useFrame(({clock}) => {
    if (!paused) {
      const t = clock.getElapsedTime();
      if (emberMatRef.current) {
        emberMatRef.current.emissiveIntensity = 1.25 + Math.sin(t * 7.2) * 0.22;
      }
      if (sparksRef.current) {
        const children = sparksRef.current.children;
        for (let idx = 0; idx < children.length; idx++) {
          const child = children[idx];
          const phase = (t * 0.85 + idx * 0.29) % 1;
          child.position.y = 0.8 + phase * 1.55;
          child.position.x = Math.sin(t * 4 + idx * 2.1) * 0.24;
          const sc = Math.sin(phase * Math.PI) * 0.85;
          child.scale.setScalar(Math.max(0.01, sc));
        }
      }
    }
  });

  return (
    <group position={[-10.8, 0, -2.2]} rotation={[0, Math.PI / 2, 0]}>
      <StoneFoundation width={5.4} depth={4.4} height={0.28} />
      <mesh position={[0, 0.04, 2.75]} receiveShadow>
        <boxGeometry args={[4.9, 0.08, 1.55]} />
        <meshToonMaterial map={tex.stoneWall} color="#BDBFB6" gradientMap={toon2} />
      </mesh>

      {/* Camera-Aware Fadeable Side/Rear Walls & Chimney */}
      <group ref={wallFadeRef}>
        <mesh position={[0, 1.68, -1.85]} castShadow receiveShadow>
          <boxGeometry args={[5.0, 2.8, 0.36]} />
          <meshToonMaterial map={tex.stoneWall} color="#B0B3AA" gradientMap={toon2} />
        </mesh>
        <mesh position={[-2.35, 1.3, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 2.05, 3.0]} />
          <meshToonMaterial map={tex.woodBeam} color="#B58E72" gradientMap={toon2} />
        </mesh>
        <mesh position={[2.35, 1.05, -0.75]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 1.55, 2.2]} />
          <meshToonMaterial map={tex.woodBeam} color="#B58E72" gradientMap={toon2} />
        </mesh>
        {/* Chimney with Copper Trim Band */}
        <mesh position={[-1.4, 4.2, -1.25]} castShadow>
          <boxGeometry args={[0.92, 2.1, 0.92]} />
          <meshToonMaterial map={tex.stoneWall} color="#9A9E96" gradientMap={toon2} />
        </mesh>
        <mesh position={[-1.4, 4.95, -1.25]}>
          <boxGeometry args={[1.02, 0.12, 1.02]} />
          <meshStandardMaterial color="#C87A52" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[-1.4, 5.28, -1.25]}>
          <boxGeometry args={[1.12, 0.18, 1.12]} />
          <meshToonMaterial color="#46566E" gradientMap={toon2} />
        </mesh>
      </group>

      {/* Structural Pillars + Diagonal Timber Eave Braces */}
      <TimberPillar position={[-2.28, 0.28, 1.75]} height={2.85} />
      <TimberPillar position={[2.28, 0.28, 1.75]} height={2.85} />
      <TimberPillar position={[-2.28, 0.28, -1.75]} height={2.85} />
      <TimberPillar position={[2.28, 0.28, -1.75]} height={2.85} />
      {[-1.88, 1.88].map((bx, bi) => (
        <mesh
          key={`brace-${bi}`}
          position={[bx, 2.74, 1.75]}
          rotation={[0, 0, bi === 0 ? -0.75 : 0.75]}>
          <boxGeometry args={[0.62, 0.1, 0.12]} />
          <meshToonMaterial color="#593F2E" gradientMap={toon2} />
        </mesh>
      ))}

      {/* Warm Copper-Terracotta Forge Roof with Shared Camera-Aware Occlusion */}
      <TiledRoof
        width={5.4}
        depth={4.6}
        height={1.45}
        position={[0, 3.08, 0]}
        roofColor="#9A5C48"
        trimColor="#FFF0D7"
        finialColor="#E6C98B"
        enableOcclusion
      />

      {/* Glowing Brick Hearth Furnace */}
      <group position={[-1.25, 0.28, -1.05]}>
        <mesh position={[0, 0.95, 0]} castShadow>
          <boxGeometry args={[1.65, 1.9, 1.15]} />
          <meshToonMaterial map={tex.stoneWall} color="#8D918A" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.72, 0.56]}>
          <boxGeometry args={[0.95, 0.72, 0.14]} />
          <meshStandardMaterial
            ref={emberMatRef}
            color="#FFF1D6"
            emissive="#DE7448"
            emissiveIntensity={1.25}
          />
        </mesh>
        <mesh position={[0, 1.35, 0.62]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[1.32, 0.36, 0.35]} />
          <meshStandardMaterial color="#A47C5D" metalness={0.55} roughness={0.38} />
        </mesh>
        <group ref={sparksRef} position={[0, 0, 0.68]}>
          {[0, 1, 2, 3, 4].map((si) => (
            <mesh key={si} position={[0, 0.9, 0]}>
              <octahedronGeometry args={[0.055, 0]} />
              <meshBasicMaterial color={si % 2 === 0 ? '#FFF1D6' : '#E8C58E'} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Heavy Iron Anvil on Timber Stump + Wooden Quench Barrel */}
      <group position={[0.15, 0.28, 0.75]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.42, 0.68, 8]} />
          <meshToonMaterial color="#765442" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.76, 0]} castShadow>
          <boxGeometry args={[0.78, 0.24, 0.38]} />
          <meshStandardMaterial color="#3E495A" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0.48, 0.8, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.13, 0.34, 6]} />
          <meshStandardMaterial color="#515D70" metalness={0.65} roughness={0.35} />
        </mesh>
        {/* Quench Water Barrel with Copper Bands */}
        <group position={[-0.92, 0, 0.28]}>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.25, 0.68, 10]} />
            <meshToonMaterial color="#8E674C" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.275, 0.275, 0.06, 10]} />
            <meshStandardMaterial color="#C87A52" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.52, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.06, 10]} />
            <meshStandardMaterial color="#C87A52" metalness={0.65} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.24, 10]} />
            <meshStandardMaterial color="#549AB0" roughness={0.2} />
          </mesh>
        </group>
      </group>

      {/* Wall-Mounted Blacksmith Tool Rack (Hammer & Tongs on Side Wall) */}
      <group position={[-2.14, 1.55, 0.45]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[0.92, 0.1, 0.06]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        {[-0.28, 0, 0.28].map((tx, ti) => (
          <group key={ti} position={[tx, -0.22, 0.04]}>
            <mesh>
              <cylinderGeometry args={[0.022, 0.022, 0.42, 6]} />
              <meshToonMaterial color="#8E674C" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.14, 0.08, 0.06]} />
              <meshStandardMaterial color="#586475" metalness={0.65} roughness={0.35} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Workbench with Weapon Blueprints & Copper Ingots */}
      <group position={[1.38, 0.28, -0.75]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[1.55, 0.14, 0.9]} />
          <meshToonMaterial map={tex.woodBeam} color="#B89378" gradientMap={toon2} />
        </mesh>
        {[-0.65, 0.65].map((lx, i) => (
          <mesh key={i} position={[lx, 0.35, 0]}>
            <boxGeometry args={[0.12, 0.7, 0.75]} />
            <meshToonMaterial color="#49382F" gradientMap={toon2} />
          </mesh>
        ))}
        <mesh position={[-0.32, 0.84, 0.05]}>
          <boxGeometry args={[0.34, 0.1, 0.18]} />
          <meshStandardMaterial color="#A47C5D" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0.25, 0.81, -0.05]} rotation={[0, 0.22, 0]}>
          <boxGeometry args={[0.48, 0.03, 0.34]} />
          <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
        </mesh>
      </group>

      {/* Crates & Metal Storage Box */}
      <group position={[-2.95, 0, 1.35]}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[0.76, 0.76, 0.76]} />
          <meshToonMaterial map={tex.woodBeam} color="#A47C5D" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.1, 1.0, -0.08]} rotation={[0, 0.35, 0]} castShadow>
          <boxGeometry args={[0.52, 0.52, 0.52]} />
          <meshStandardMaterial color="#586374" metalness={0.5} roughness={0.45} />
        </mesh>
      </group>

      <FourWeaponDisplayRack
        position={[1.05, 0.28, -1.52]}
        illuminated={hasWeaponRack}
      />
      {hasWeaponRack && (
        <FourWeaponDisplayRack
          position={[3.05, 0, 1.05]}
          rotationY={-0.38}
          illuminated
        />
      )}

      <SignpostPlaque
        position={[0, 3.35, 2.25]}
        title="EMBER WORKSHOP"
        subtitle="WEAPON FORGE"
        accentHex="#E8C58E"
        iconKind="forge"
        width={2.55}
        height={0.8}
      />
      <DecorativeBanner
        position={[-2.25, 1.95, 2.02]}
        color="#A95876"
        accentColor="#FFF1D6"
        height={1.35}
        paused={paused}
      />
      <HangingLantern position={[1.95, 3.0, 2.05]} lit paused={paused} phase={0.8} />
      <HavenLantern position={[2.65, 0, 2.45]} lit scale={0.88} sway paused={paused} />
    </group>
  );
}

// ============================================================================
// 3. THE WARDEN HALL — MISSION GUILD (East [10.8, 0, -2.2])
// ============================================================================
function MissionGuildBuilding({paused}: {paused: boolean}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const wallFadeRef = useRef<THREE.Group>(null);

  useCameraOcclusion(wallFadeRef, {
    enabled: true,
    category: 'WALL',
    localBounds: {
      min: [-2.6, 0.4, -2.15],
      max: [2.6, 3.45, 1.5],
    },
    fadedOpacity: 0.3,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });

  return (
    <group position={[10.8, 0, -2.2]} rotation={[0, -Math.PI / 2, 0]}>
      <StoneFoundation width={5.4} depth={4.4} height={0.32} />

      {/* Morning Cream Half-Timbered Guild Hall Shell (Shared Camera-Aware Fade) */}
      <group ref={wallFadeRef}>
        <mesh position={[0, 1.85, -0.35]} castShadow receiveShadow>
          <boxGeometry args={[4.95, 3.05, 3.45]} />
          <meshToonMaterial color="#FFF0D7" gradientMap={toon2} />
        </mesh>
      </group>
      {[-2.42, -1.1, 1.1, 2.42].map((tx, i) => (
        <mesh key={i} position={[tx, 1.85, 1.4]}>
          <boxGeometry args={[0.16, 3.08, 0.12]} />
          <meshToonMaterial color="#765442" gradientMap={toon2} />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 1.4]}>
        <boxGeometry args={[5.02, 0.16, 0.12]} />
        <meshToonMaterial color="#765442" gradientMap={toon2} />
      </mesh>
      {/* Diagonal Half-Timber Craft Braces */}
      <mesh position={[-1.75, 2.65, 1.42]} rotation={[0, 0, 0.58]}>
        <boxGeometry args={[1.15, 0.12, 0.1]} />
        <meshToonMaterial color="#593F2E" gradientMap={toon2} />
      </mesh>
      <mesh position={[1.75, 2.65, 1.42]} rotation={[0, 0, -0.58]}>
        <boxGeometry args={[1.15, 0.12, 0.1]} />
        <meshToonMaterial color="#593F2E" gradientMap={toon2} />
      </mesh>

      {/* Stepped Timber Porch Entry & Brass Handrail Posts */}
      <mesh position={[-0.95, 0.14, 1.88]} receiveShadow>
        <boxGeometry args={[1.72, 0.24, 0.78]} />
        <meshToonMaterial map={tex.woodBeam} color="#B89378" gradientMap={toon2} />
      </mesh>
      {[-1.72, -0.18].map((px, pi) => (
        <group key={`post-${pi}`} position={[px, 0.26, 2.18]}>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.11, 0.84, 0.11]} />
            <meshToonMaterial color="#593F2E" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.87, 0]}>
            <boxGeometry args={[0.15, 0.07, 0.15]} />
            <meshStandardMaterial color="#E6C98B" metalness={0.55} roughness={0.35} />
          </mesh>
        </group>
      ))}
      <ArchDoorway position={[-0.95, 0.32, 1.38]} width={1.3} height={2.15} />
      <FramedWindow position={[1.45, 1.78, 1.4]} width={1.15} height={1.05} lit />
      <FlowerPlanter
        position={[1.45, 0.74, 1.66]}
        width={1.25}
        depth={0.36}
        blooming
        blossomColor="#FFF0D7"
      />
      <FramedWindow
        position={[-2.52, 1.78, -0.25]}
        rotationY={-Math.PI / 2}
        width={1.1}
        height={1.0}
        lit
      />

      <ShopAwning
        position={[-0.95, 2.68, 1.42]}
        width={2.1}
        depth={1.0}
        color="#304D3D"
        stripeColor="#E8C58E"
        enableOcclusion
      />
      <TiledRoof
        width={5.4}
        depth={4.6}
        height={1.58}
        position={[0, 3.35, -0.2]}
        roofColor="#355C49"
        trimColor="#FFF0D7"
        finialColor="#E6C98B"
        enableOcclusion
      />

      <mesh position={[0, 4.18, 2.15]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.52, 0.52, 0.12]} />
        <meshStandardMaterial
          color="#E8C58E"
          emissive="#E8C58E"
          emissiveIntensity={0.32}
          metalness={0.55}
          roughness={0.35}
        />
      </mesh>

      {/* Roofed Mission Noticeboard with Maps & Scroll Crate */}
      <group position={[1.38, 0, 2.38]} rotation={[0, -0.22, 0]}>
        <mesh position={[-0.86, 1.05, 0]} castShadow>
          <boxGeometry args={[0.14, 2.1, 0.14]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.86, 1.05, 0]} castShadow>
          <boxGeometry args={[0.14, 2.1, 0.14]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 1.32, 0]} castShadow>
          <boxGeometry args={[1.68, 1.16, 0.12]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 1.32, 0.068]}>
          <planeGeometry args={[1.54, 1.02]} />
          <meshBasicMaterial map={tex.parchmentBoard} />
        </mesh>
        <mesh position={[0, 2.08, 0]} castShadow>
          <boxGeometry args={[2.05, 0.16, 0.56]} />
          <meshToonMaterial color="#304D3D" gradientMap={toon2} />
        </mesh>
        <mesh position={[1.18, 0.28, 0.05]} castShadow>
          <boxGeometry args={[0.54, 0.52, 0.48]} />
          <meshToonMaterial map={tex.woodBeam} color="#A47C5D" gradientMap={toon2} />
        </mesh>
        <mesh position={[1.15, 0.62, 0.05]} rotation={[0.2, 0.3, 0.1]}>
          <cylinderGeometry args={[0.06, 0.06, 0.42, 8]} />
          <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
        </mesh>
      </group>

      <DecorativeBanner
        position={[-2.25, 2.05, 1.62]}
        color="#304D3D"
        accentColor="#E8C58E"
        height={1.45}
        paused={paused}
      />
      <DecorativeBanner
        position={[2.25, 2.05, 1.62]}
        color="#304D3D"
        accentColor="#E8C58E"
        height={1.45}
        paused={paused}
      />
      <VillageBench position={[-1.95, 0, 2.5]} rotationY={0.18} />
      <HangingLantern position={[-0.95, 2.6, 2.25]} lit paused={paused} phase={1.4} />
      <HavenLantern position={[-2.95, 0, 2.35]} lit scale={0.9} sway paused={paused} />

      <SignpostPlaque
        position={[0, 3.35, 2.25]}
        title="WARDEN HALL"
        subtitle="MISSION GUILD"
        accentHex="#E8C58E"
        iconKind="guild"
        width={2.5}
        height={0.8}
      />
    </group>
  );
}

// ============================================================================
// 4. HOUSE OF MEMORIES — ARCHIVE LIBRARY (SW [-10.4, 0, 6.8])
// ============================================================================
function ArchiveLibraryBuilding({
  progression,
  paused,
}: {
  progression: PlayerProgression;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const wallFadeRef = useRef<THREE.Group>(null);

  useCameraOcclusion(wallFadeRef, {
    enabled: true,
    category: 'WALL',
    localBounds: {
      min: [-2.4, 0.4, -2.05],
      max: [2.4, 3.3, 0.9],
    },
    fadedOpacity: 0.3,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });

  const unlockedCount = Math.min(6, progression.unlockedFragments.length);

  return (
    <group position={[-10.4, 0, 6.8]} rotation={[0, Math.PI / 2, 0]}>
      <StoneFoundation width={5.0} depth={4.2} height={0.3} />
      <mesh position={[0, 0.34, 1.2]} receiveShadow>
        <boxGeometry args={[4.7, 0.08, 1.7]} />
        <meshToonMaterial map={tex.woodBeam} color="#B89378" gradientMap={toon2} />
      </mesh>
      {/* Woven Reading Veranda Rug */}
      <mesh position={[0.1, 0.39, 1.48]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.55, 1.1]} />
        <meshToonMaterial color="#766C9D" gradientMap={toon2} />
      </mesh>
      {/* Stacked Decorative Leather-Bound Tomes on Reading Veranda */}
      <group position={[-1.85, 0.38, 1.62]}>
        <mesh position={[0, 0.06, 0]} rotation={[0, 0.2, 0]}>
          <boxGeometry args={[0.38, 0.12, 0.28]} />
          <meshToonMaterial color="#625C8A" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.02, 0.17, -0.02]} rotation={[0, -0.15, 0]}>
          <boxGeometry args={[0.34, 0.1, 0.25]} />
          <meshToonMaterial color="#A95876" gradientMap={toon2} />
        </mesh>
        <mesh position={[-0.02, 0.26, 0.01]} rotation={[0, 0.4, 0]}>
          <boxGeometry args={[0.3, 0.08, 0.22]} />
          <meshToonMaterial color="#355C49" gradientMap={toon2} />
        </mesh>
      </group>

      <group ref={wallFadeRef}>
        <mesh position={[0, 1.82, -0.6]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 3.0, 2.8]} />
          <meshToonMaterial map={tex.woodBeam} color="#C4A084" gradientMap={toon2} />
        </mesh>
      </group>

      <TimberPillar position={[-2.15, 0.3, 1.65]} height={2.75} />
      <TimberPillar position={[2.15, 0.3, 1.65]} height={2.75} />

      {[-1.35, 1.35].map((bx, i) => (
        <group key={i} position={[bx, 1.5, 0.84]}>
          <mesh castShadow>
            <boxGeometry args={[1.45, 2.1, 0.24]} />
            <meshToonMaterial color="#49382F" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[1.32, 1.94]} />
            <meshBasicMaterial map={tex.bookshelf} />
          </mesh>
        </group>
      ))}

      <FramedWindow position={[0, 1.92, 0.84]} width={1.05} height={1.18} lit />
      <FramedWindow
        position={[-2.34, 1.8, -0.55]}
        rotationY={-Math.PI / 2}
        width={1.15}
        height={1.05}
        lit
      />

      {/* Reading Desk with Open Book, Scroll & Candle */}
      <group position={[-0.78, 0.34, 1.45]}>
        <mesh position={[0, 0.68, 0]} castShadow>
          <boxGeometry args={[1.28, 0.1, 0.72]} />
          <meshToonMaterial map={tex.woodBeam} color="#A47C5D" gradientMap={toon2} />
        </mesh>
        {[-0.54, 0.54].map((lx, i) => (
          <mesh key={i} position={[lx, 0.33, 0]}>
            <boxGeometry args={[0.1, 0.66, 0.58]} />
            <meshToonMaterial color="#49382F" gradientMap={toon2} />
          </mesh>
        ))}
        <mesh position={[-0.12, 0.76, 0]} rotation={[0, 0.14, 0]}>
          <boxGeometry args={[0.44, 0.05, 0.32]} />
          <meshToonMaterial color="#FFF1D6" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.36, 0.78, -0.06]} rotation={[0, 0.4, Math.PI / 2]}>
          <cylinderGeometry args={[0.045, 0.045, 0.34, 8]} />
          <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.32, 0.84, 0.18]}>
          <cylinderGeometry args={[0.035, 0.04, 0.2, 8]} />
          <meshToonMaterial color="#FFF1D6" gradientMap={toon2} />
        </mesh>
        <mesh position={[0.32, 0.98, 0.18]}>
          <sphereGeometry args={[0.04, 6, 6]} />
          <meshStandardMaterial color="#FFF1D6" emissive="#E8C58E" emissiveIntensity={1.1} />
        </mesh>
      </group>

      {/* Memory Fragment Display Cabinet */}
      <group position={[1.05, 0.34, 1.38]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[1.05, 1.44, 0.42]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.76, 0.18]}>
          <boxGeometry args={[0.88, 1.12, 0.12]} />
          <meshToonMaterial color="#253042" gradientMap={toon2} />
        </mesh>
        {[0.48, 0.96].map((sy, si) => (
          <mesh key={si} position={[0, sy, 0.22]}>
            <boxGeometry args={[0.86, 0.05, 0.18]} />
            <meshToonMaterial color="#765442" gradientMap={toon2} />
          </mesh>
        ))}
        {Array.from({length: unlockedCount}, (_, idx) => {
          const row = Math.floor(idx / 3);
          const col = idx % 3;
          return (
            <mesh
              key={idx}
              position={[-0.26 + col * 0.26, 0.62 + row * 0.46, 0.24]}
              rotation={[0, 0.4, 0]}>
              <boxGeometry args={[0.14, 0.2, 0.08]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#E8C58E' : '#8496AC'}
                emissive={idx % 2 === 0 ? '#E8C58E' : '#8496AC'}
                emissiveIntensity={0.55}
              />
            </mesh>
          );
        })}
      </group>

      {/* Muted Celestial Lavender-Indigo Roof with Shared Camera-Aware Occlusion */}
      <TiledRoof
        width={5.0}
        depth={4.4}
        height={1.45}
        position={[0, 3.22, -0.15]}
        roofColor="#625C8A"
        trimColor="#FFF0D7"
        finialColor="#E6C98B"
        enableOcclusion
      />

      <VillageBench position={[1.85, 0, 2.48]} rotationY={-0.35} />
      <FlowerPlanter
        position={[-2.15, 0, 2.42]}
        width={1.35}
        blooming
        blossomColor="#D88DA4"
      />
      <HangingLantern position={[-1.55, 2.9, 1.9]} lit paused={paused} phase={2.2} />
      <HavenLantern position={[-2.95, 0, 1.9]} lit scale={0.86} sway paused={paused} />

      <SignpostPlaque
        position={[0, 3.25, 2.02]}
        title="HOUSE OF MEMORIES"
        subtitle="ARCHIVE & JOURNAL"
        accentHex="#D88DA4"
        iconKind="archive"
        width={2.65}
        height={0.8}
      />
    </group>
  );
}

// ============================================================================
// 5. UNBROKEN COURTYARD — TRAINING DOJO (SE [9.8, 0, 6.4])
// ============================================================================
function TrainingDojoCourtyard({
  dummyHitFlashRef,
  paused,
}: {
  dummyHitFlashRef: React.MutableRefObject<number>;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const toon3 = useMemo(() => getToonRamp3(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const dummyUpperRef = useRef<THREE.Group>(null);
  const dojoWallFadeRef = useRef<THREE.Group>(null);

  useCameraOcclusion(dojoWallFadeRef, {
    enabled: true,
    category: 'WALL',
    localBounds: {
      min: [-2.75, 0.2, -0.7],
      max: [2.75, 2.95, 0.1],
    },
    fadedOpacity: 0.3,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });

  useFrame((_, delta) => {
    if (paused) return;
    if (dummyHitFlashRef.current > 0) {
      dummyHitFlashRef.current = Math.max(0, dummyHitFlashRef.current - delta);
    }
    if (dummyUpperRef.current) {
      const f = dummyHitFlashRef.current;
      const recoil = f > 0 ? Math.sin((f / 0.22) * Math.PI) : 0;
      dummyUpperRef.current.rotation.z = -recoil * 0.28;
      const sc = 1 + recoil * 0.08;
      dummyUpperRef.current.scale.set(sc, 1 / Math.sqrt(sc), sc);
    }
  });

  return (
    <group>
      <group position={[9.6, 0, 6.4]}>
        <mesh position={[0, 0.04, 0]} receiveShadow>
          <boxGeometry args={[6.4, 0.08, 6.2]} />
          <meshToonMaterial map={tex.woodBeam} color="#B58E72" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.06, -3.14]}>
          <boxGeometry args={[6.6, 0.12, 0.18]} />
          <meshToonMaterial color="#777B76" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.06, 3.14]}>
          <boxGeometry args={[6.6, 0.12, 0.18]} />
          <meshToonMaterial color="#777B76" gradientMap={toon2} />
        </mesh>
        <mesh position={[-0.7, 0.09, -0.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.65, 1.78, 4]} />
          <meshBasicMaterial color="#E2DCCD" transparent opacity={0.4} />
        </mesh>

        <group position={[2.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <TimberPillar position={[-2.5, 0.08, 0]} height={2.9} />
          <TimberPillar position={[2.5, 0.08, 0]} height={2.9} />
          <group ref={dojoWallFadeRef}>
            <mesh position={[0, 1.38, -0.45]} castShadow>
              <boxGeometry args={[5.3, 2.6, 0.24]} />
              <meshToonMaterial map={tex.woodBeam} color="#946D55" gradientMap={toon2} />
            </mesh>
          </group>
          <TiledRoof
            width={5.6}
            depth={2.1}
            height={1.15}
            position={[0, 2.95, 0]}
            roofColor="#6B4D42"
            trimColor="#FFF0D7"
            finialColor="#E6C98B"
            enableOcclusion
          />
          <DecorativeBanner
            position={[-1.95, 1.85, -0.15]}
            color="#A95876"
            accentColor="#FFF1D6"
            height={1.45}
            paused={paused}
          />
          <DecorativeBanner
            position={[1.95, 1.85, -0.15]}
            color="#46566E"
            accentColor="#E8C58E"
            height={1.45}
            paused={paused}
          />
          <group position={[0, 0.08, 0.05]}>
            <mesh position={[-0.75, 0.65, 0]}>
              <boxGeometry args={[0.1, 1.3, 0.28]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.75, 0.65, 0]}>
              <boxGeometry args={[0.1, 1.3, 0.28]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            {[0.45, 0.85, 1.15].map((ry, idx) => (
              <mesh key={idx} position={[0, ry, 0.06]}>
                <boxGeometry args={[1.65, 0.06, 0.06]} />
                <meshToonMaterial
                  color={idx === 1 ? '#E2DCCD' : '#A47C5D'}
                  gradientMap={toon2}
                />
              </mesh>
            ))}
          </group>
          <SignpostPlaque
            position={[0, 2.95, 0.92]}
            title="UNBROKEN DOJO"
            subtitle="TRAINING YARD"
            accentHex="#E8C58E"
            iconKind="dojo"
            width={2.5}
            height={0.78}
          />
        </group>

        {[
          [0.95, -2.05],
          [0.95, 2.05],
        ].map(([dx, dz], i) => (
          <group key={i} position={[dx, 0.08, dz]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh position={[0, 0.06, 0]}>
              <boxGeometry args={[0.62, 0.12, 0.62]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.08, 1.32, 6]} />
              <meshToonMaterial color="#765442" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.15, 0]} castShadow>
              <cylinderGeometry args={[0.24, 0.24, 0.48, 10]} />
              <meshToonMaterial color="#C9C8B8" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.15, 0.24]}>
              <circleGeometry args={[0.16, 12]} />
              <meshBasicMaterial color="#A95876" />
            </mesh>
          </group>
        ))}

        {/* Sparring Water Bucket & Stool Beside Dojo Threshold (Clear of Training Square) */}
        <group position={[-2.45, 0.08, -2.35]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.17, 0.4, 8]} />
            <meshToonMaterial color="#8E674C" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.37, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.17, 8]} />
            <meshStandardMaterial color="#549AB0" roughness={0.2} />
          </mesh>
        </group>

        <WoodenFence position={[-0.6, 0, 3.05]} length={4.8} posts={4} />
        <HavenLantern position={[-2.95, 0, -2.9]} lit scale={0.85} sway paused={paused} />
      </group>

      {/* Primary Functional Training Dummy at Shared HQ_DUMMY_POS */}
      <group position={[HQ_DUMMY_POS[0], HQ_DUMMY_POS[1], HQ_DUMMY_POS[2]]}>
        <mesh position={[0, 0.09, 0]} receiveShadow>
          <boxGeometry args={[1.05, 0.12, 0.24]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 0.09, 0]} receiveShadow>
          <boxGeometry args={[0.24, 0.12, 1.05]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <group ref={dummyUpperRef} position={[0, 0.14, 0]}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.09, 0.11, 1.6, 8]} />
            <meshToonMaterial color="#765442" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 1.02, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.28, 0.78, 12]} />
            <meshToonMaterial color="#D1B396" gradientMap={toon3} />
          </mesh>
          {[0.74, 1.02, 1.3].map((ry, ri) => (
            <mesh key={ri} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.32, 0.025, 6, 16]} />
              <meshToonMaterial color="#765442" gradientMap={toon2} />
            </mesh>
          ))}
          <mesh position={[0, 1.02, 0]}>
            <cylinderGeometry args={[0.346, 0.32, 0.16, 12]} />
            <meshToonMaterial color="#A95876" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 1.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.065, 0.065, 1.18, 8]} />
            <meshToonMaterial color="#765442" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 1.62, 0]} castShadow>
            <sphereGeometry args={[0.21, 10, 8]} />
            <meshToonMaterial color="#E2DCCD" gradientMap={toon3} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// ============================================================================
// 6. GARDEN OF TOMORROW — ORGANIC LOTUS POND & HEALING GARDEN (South [0, 0, 10.2])
// ============================================================================
const GARDEN_FRINGE_SPOTS: ReadonlyArray<readonly [number, number, number]> = [
  [-4.55, -1.65, 1.65],
  [-4.55, 1.35, 1.85],
  [4.55, -1.55, 1.7],
  [4.55, 1.45, 1.8],
  [-2.8, -2.85, 1.45],
  [2.8, -2.85, 1.45],
];

function GardenFringeAndShoreBatch({
  hasGarden,
  tex,
  toon2,
}: {
  hasGarden: boolean;
  tex: ReturnType<typeof getEnvTextures>;
  toon2: THREE.DataTexture;
}) {
  const fringeInstRef = useRef<THREE.InstancedMesh>(null);
  React.useEffect(() => {
    const fm = fringeInstRef.current;
    if (!fm) return;
    const dummy = new THREE.Object3D();
    for (let fi = 0; fi < GARDEN_FRINGE_SPOTS.length; fi++) {
      const [fx, fz, rad] = GARDEN_FRINGE_SPOTS[fi];
      dummy.position.set(fx, 0.024, fz);
      dummy.rotation.set(-Math.PI / 2, 0, fi * 0.7);
      dummy.scale.set(rad, rad, 1);
      dummy.updateMatrix();
      fm.setMatrixAt(fi, dummy.matrix);
    }
    fm.instanceMatrix.needsUpdate = true;
    fm.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh
      ref={fringeInstRef}
      args={[undefined, undefined, GARDEN_FRINGE_SPOTS.length]}
      receiveShadow>
      <circleGeometry args={[1, 14]} />
      <meshToonMaterial
        map={tex.grassPatch}
        color={hasGarden ? '#FFFFFF' : '#CBD6C4'}
        gradientMap={toon2}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </instancedMesh>
  );
}

function RestorationGardenArea({
  hasGarden,
  hasLanterns,
  hasStatue,
  bossDefeated,
  paused,
}: {
  hasGarden: boolean;
  hasLanterns: boolean;
  hasStatue: boolean;
  bossDefeated: boolean;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const pondWaterTex = useAnimatedWaterTexture('HQ', 2.4, 1.2);
  const trophyRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    if (trophyRef.current) {
      trophyRef.current.rotation.y = t * 0.85;
    }
    pondWaterTex.offset.x = t * 0.028;
    pondWaterTex.offset.y = Math.sin(t * 0.5) * 0.015;
  });

  return (
    <group position={[0, 0, 10.2]}>
      {/* Rich Spring Green & Forest Moss Garden Terrace with Softened Organic Borders */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[9.2, 0.06, 5.6]} />
        <meshToonMaterial
          map={tex.grassPatch}
          color={hasGarden ? '#FFFFFF' : '#CBD6C4'}
          gradientMap={toon2}
        />
      </mesh>
      <GardenFringeAndShoreBatch hasGarden={hasGarden} tex={tex} toon2={toon2} />
      {/* Garden Stepping Stones Leading Softly Onto the Arched Bridge */}
      <StonePathway
        region="HQ"
        variant="stepping"
        from={[0, -3.45]}
        to={[0, -2.05]}
        width={1.65}
      />
      <StonePathway
        region="HQ"
        variant="stepping"
        from={[0, -0.05]}
        to={[0, 0.85]}
        width={1.55}
      />

      {/* Organic Multi-Lobe Natural Lotus Pond with Independent Animated Water */}
      <group position={[0, 0.078, -1.05]}>
        {/* Dark Submerged Pebble Riverbed */}
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[3.4, 1.0, 1]}>
          <circleGeometry args={[1.02, 24]} />
          <meshBasicMaterial color="#244B58" />
        </mesh>
        {/* Overlapping Natural Water Lobes */}
        {[
          [0, 0, 3.25, 0.94],
          [-2.05, 0.12, 1.48, 0.92],
          [2.05, -0.08, 1.52, 0.96],
        ].map(([wx, wz, sx, sz], wi) => (
          <mesh
            key={`pond-${wi}`}
            position={[wx, 0.008 + wi * 0.002, wz]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[sx, sz, 1]}
            receiveShadow>
            <circleGeometry args={[1, 24]} />
            <meshStandardMaterial
              map={pondWaterTex}
              color={hasGarden ? '#FFFFFF' : '#BCD2D8'}
              transparent
              opacity={0.92}
              roughness={0.22}
              metalness={0.14}
            />
          </mesh>
        ))}

        {/* Submerged River Pebbles Visible Through Translucent Water */}
        {[
          [-2.2, 0.18],
          [-1.5, -0.32],
          [1.6, 0.25],
          [2.4, -0.22],
        ].map(([px, pz], pi) => (
          <mesh key={`peb-${pi}`} position={[px, -0.004, pz]} scale={[1.2, 0.3, 0.9]}>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshBasicMaterial color="#4A686E" />
          </mesh>
        ))}

        {/* Batched Irregular Mossy Shoreline Boulders & Reeds */}
        <MossyBoulderBatch
          items={useMemo(
            () => [
              {pos: [-3.25, 0.02, 0.45] as const, scale: 0.85, rotationY: 0},
              {pos: [-2.45, 0.02, -0.82] as const, scale: 0.72, rotationY: 1.1},
              {pos: [-1.65, 0.02, 0.84] as const, scale: 0.65, rotationY: 2.2},
              {pos: [1.75, 0.02, -0.84] as const, scale: 0.7, rotationY: 3.3},
              {pos: [2.55, 0.02, 0.8] as const, scale: 0.78, rotationY: 4.4},
              {pos: [3.35, 0.02, -0.35] as const, scale: 0.85, rotationY: 5.5},
            ],
            [],
          )}
        />

        {/* Notched Lily Pads & Multi-Petal Lotus Flowers */}
        {[
          [-2.5, 0.14, 0.3],
          [-1.72, -0.22, 0.24],
          [1.78, 0.28, 0.27],
          [2.55, -0.18, 0.31],
        ].map(([lx, lz, rad], i) => (
          <group key={`lotus-${i}`} position={[lx, 0.028, lz]}>
            <mesh rotation={[-Math.PI / 2, 0, i * 1.4]}>
              <circleGeometry args={[rad, 12, 0.32, Math.PI * 1.84]} />
              <meshToonMaterial
                color={hasGarden ? '#547A52' : '#3E5B45'}
                gradientMap={toon2}
              />
            </mesh>
            {(hasGarden || i === 1 || i === 2) && (
              <group position={[0, 0.05, 0]}>
                {[0, 1.25, 2.5, 3.75, 5.0].map((pa, pi) => (
                  <mesh
                    key={pi}
                    position={[Math.cos(pa) * 0.06, 0.02, Math.sin(pa) * 0.06]}
                    rotation={[0.45, -pa, 0]}>
                    <coneGeometry args={[0.05, 0.12, 4]} />
                    <meshToonMaterial
                      color={i % 2 === 0 ? '#F0B9C5' : '#F6D8B5'}
                      gradientMap={toon2}
                    />
                  </mesh>
                ))}
                <mesh position={[0, 0.04, 0]}>
                  <sphereGeometry args={[0.04, 6, 6]} />
                  <meshToonMaterial color="#E8C58E" gradientMap={toon2} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>

      {/* Arched Multi-Plank Weathered Wooden Bridge */}
      <TimberBridge position={[0, 0.04, -1.05]} width={2.25} length={2.15} />

      {/* Reconstructed Memorial Sanctuary & Boss Trophy Pedestal */}
      <group position={[0, 0.06, 1.2]}>
        <StoneFoundation width={3.2} depth={2.2} height={0.34} />
        <mesh position={[0, 0.8, 0]} castShadow>
          <boxGeometry args={[1.45, 0.92, 1.15]} />
          <meshToonMaterial map={tex.stoneWall} color="#C6C7BE" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 1.24, 0]}>
          <boxGeometry args={[1.62, 0.09, 1.3]} />
          <meshToonMaterial color="#D5D1BE" gradientMap={toon2} />
        </mesh>

        {hasStatue ? (
          <group position={[0, 1.26, 0]}>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[1.12, 0.2, 0.92]} />
              <meshStandardMaterial color="#E8C58E" metalness={0.45} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.78, 0]} castShadow>
              <cylinderGeometry args={[0.28, 0.44, 1.16, 10]} />
              <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.54, 0]} castShadow>
              <sphereGeometry args={[0.24, 12, 10]} />
              <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
            </mesh>
            <mesh position={[-0.36, 1.05, 0.14]} rotation={[0.1, 0.25, 0.35]}>
              <boxGeometry args={[0.42, 0.85, 0.08]} />
              <meshToonMaterial color="#C9C8B8" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.36, 1.05, 0.14]} rotation={[0.1, -0.25, -0.35]}>
              <boxGeometry args={[0.42, 0.85, 0.08]} />
              <meshToonMaterial color="#C9C8B8" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 0.98, -0.3]}>
              <octahedronGeometry args={[0.14, 0]} />
              <meshStandardMaterial
                color="#8AC9CE"
                emissive="#46566E"
                emissiveIntensity={0.85}
              />
            </mesh>
          </group>
        ) : (
          <group position={[0, 1.26, 0]}>
            <mesh position={[-0.18, 0.18, 0.06]} rotation={[0.12, 0.4, 0.22]}>
              <dodecahedronGeometry args={[0.26, 0]} />
              <meshToonMaterial color="#777B76" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.32, 0.12, -0.14]} rotation={[0.3, -0.3, -0.15]}>
              <boxGeometry args={[0.34, 0.22, 0.26]} />
              <meshToonMaterial color="#676C68" gradientMap={toon2} />
            </mesh>
          </group>
        )}

        {bossDefeated && (
          <group position={[1.72, 0.34, 0.1]}>
            <mesh position={[0, 0.38, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.32, 0.76, 8]} />
              <meshToonMaterial color="#777B76" gradientMap={toon2} />
            </mesh>
            <group ref={trophyRef} position={[0, 1.05, 0]}>
              <mesh>
                <octahedronGeometry args={[0.2, 0]} />
                <meshStandardMaterial
                  color="#E8C58E"
                  emissive="#E8C58E"
                  emissiveIntensity={0.85}
                  metalness={0.6}
                  roughness={0.3}
                />
              </mesh>
              <mesh position={[-0.24, 0.06, 0]} rotation={[0, 0, 0.45]}>
                <boxGeometry args={[0.28, 0.08, 0.04]} />
                <meshStandardMaterial color="#FFF1D6" metalness={0.5} roughness={0.35} />
              </mesh>
              <mesh position={[0.24, 0.06, 0]} rotation={[0, 0, -0.45]}>
                <boxGeometry args={[0.28, 0.08, 0.04]} />
                <meshStandardMaterial color="#FFF1D6" metalness={0.5} roughness={0.35} />
              </mesh>
            </group>
          </group>
        )}
      </group>

      {/* Garden Seating, Flowering Bushes, Ferns, Stone Lanterns (Toro) & Mini Shrine */}
      <VillageBench position={[-3.3, 0.05, 0.95]} rotationY={0.45} />
      <VillageBench position={[3.3, 0.05, 0.95]} rotationY={-0.45} />
      <FloweringBush position={[-3.8, 0.05, -2.2]} scale={0.95} blooming={hasGarden} blossomColor="#F0B9C5" />
      <FloweringBush position={[3.8, 0.05, -2.2]} scale={0.95} blooming={hasGarden} blossomColor="#D88DA4" />
      <FernCluster position={[-2.2, 0.05, 2.25]} scale={1.0} />
      <FernCluster position={[2.2, 0.05, 2.25]} scale={1.0} />
      <MiniShrine position={[-3.65, 0.05, 2.05]} rotationY={0.5} lit={hasLanterns} />
      <StoneGardenLantern position={[-2.05, 0.05, 1.25]} lit={hasLanterns} scale={0.92} />
      <StoneGardenLantern position={[2.05, 0.05, 1.25]} lit={hasLanterns} scale={0.92} />
      <SignpostPlaque
        position={[-2.4, 1.55, 2.45]}
        rotationY={Math.PI}
        title="GARDEN"
        subtitle="RESTORATION"
        accentHex="#83A96E"
        iconKind="garden"
        width={2.05}
        height={0.72}
      />
    </group>
  );
}

// ============================================================================
// COMPACT CONTEXT-SENSITIVE INTERACTION INDICATOR
// ============================================================================
function ProximityBeacon({
  position,
  label,
  showHtml,
  paused,
}: {
  position: readonly [number, number, number];
  label: string;
  showHtml: boolean;
  paused: boolean;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  useEnvBatchAnimation(ringRef, {
    enabled: !paused,
    kind: 'BEACON_RING',
    amp: 0.06,
    speed: 4.2,
    posX: position[0],
    posZ: position[2],
  });

  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh
        ref={ringRef}
        position={[0, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 1.04, 24]} />
        <meshBasicMaterial
          color="#E8C58E"
          transparent
          opacity={0.78}
          depthWrite={false}
        />
      </mesh>
      {showHtml && (
        <Html position={[0, 2.2, 0]} center zIndexRange={[10, 0]}>
          <div className="px-3 py-1 bg-[#101624]/96 border-2 border-[#DDBB79] text-[#F4EEE3] text-xs font-bold whitespace-nowrap shadow-xl tracking-wide">
            [F] {label}
          </div>
        </Html>
      )}
    </group>
  );
}

// ============================================================================
// WARDEN HAVEN 2.0 — ART-DIRECTED STYLIZED FANTASY VILLAGE
// ============================================================================
export const WardenHQ = React.memo(function WardenHQ({
  progression,
  nearStation,
  showWorldHtml,
  dummyHitFlashRef,
  playerPosRef,
  quality,
  paused,
}: WardenHQProps) {
  const diag = useDiagnosticRender();
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const basinWaterTex = useAnimatedWaterTexture('HQ', 1.2, 1.2);

  const hasGarden = Boolean(progression.hqUpgrades?.includes('GARDEN'));
  const hasLanterns = Boolean(progression.hqUpgrades?.includes('LANTERNS'));
  const hasWeaponRack = Boolean(progression.hqUpgrades?.includes('WEAPON_RACK'));
  const hasStatue = Boolean(progression.hqUpgrades?.includes('STATUE'));
  const reconstructedTier =
    (progression.hqUpgrades?.length ?? 0) + (progression.storyCleared ? 1 : 0);

  const keystoneInstRef = useRef<THREE.InstancedMesh>(null);
  const parapetCurbInstRef = useRef<THREE.InstancedMesh>(null);
  const parapetRailInstRef = useRef<THREE.InstancedMesh>(null);
  const lawnInstRef = useRef<THREE.InstancedMesh>(null);

  React.useEffect(() => {
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    if (keystoneInstRef.current) {
      for (let ki = 0; ki < 9; ki++) {
        const ka = (ki / 9) * Math.PI * 2;
        dummy.position.set(
          Math.cos(ka) * 1.54,
          0.51,
          Math.sin(ka) * 1.54,
        );
        dummy.rotation.set(0, -ka, 0);
        dummy.scale.set(0.24, 0.1, 0.42);
        dummy.updateMatrix();
        keystoneInstRef.current.setMatrixAt(ki, dummy.matrix);
        col.set(ki % 2 === 0 ? '#E4DFCE' : '#C8C4B2');
        keystoneInstRef.current.setColorAt(ki, col);
      }
      keystoneInstRef.current.instanceMatrix.needsUpdate = true;
      if (keystoneInstRef.current.instanceColor)
        keystoneInstRef.current.instanceColor.needsUpdate = true;
    }

    const parapets: Array<[number, number, number, number]> = [
      [0, -14.3, 29.2, 0.45],
      [0, 14.3, 29.2, 0.45],
      [-14.3, 0, 0.45, 29.2],
      [14.3, 0, 0.45, 29.2],
    ];
    if (parapetCurbInstRef.current && parapetRailInstRef.current) {
      for (let i = 0; i < parapets.length; i++) {
        const [rx, rz, rw, rd] = parapets[i];
        dummy.position.set(rx, 0.24, rz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(rw, 0.48, rd);
        dummy.updateMatrix();
        parapetCurbInstRef.current.setMatrixAt(i, dummy.matrix);

        dummy.position.set(rx, 0.92, rz);
        dummy.scale.set(rw > 1 ? rw : 0.12, 0.08, rd > 1 ? rd : 0.12);
        dummy.updateMatrix();
        parapetRailInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      parapetCurbInstRef.current.instanceMatrix.needsUpdate = true;
      parapetRailInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lawnInstRef.current) {
      const lawns: Array<[number, number, number, number]> = [
        [-11.2, -10.8, 6.4, 5.6],
        [11.2, -10.8, 6.4, 5.6],
        [-11.2, 11.4, 6.2, 4.6],
        [11.2, 11.4, 6.2, 4.6],
      ];
      for (let i = 0; i < lawns.length; i++) {
        const [gx, gz, gw, gd] = lawns[i];
        dummy.position.set(gx, 0.022, gz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(gw, 0.044, gd);
        dummy.updateMatrix();
        lawnInstRef.current.setMatrixAt(i, dummy.matrix);
      }
      lawnInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, []);

  const activeStation = useMemo<HqStationConfig | null>(
    () => HQ_STATIONS.find((s) => s.id === nearStation) ?? null,
    [nearStation],
  );
  const activePeacefulSpot = useMemo<HqPeacefulSpotConfig | null>(
    () => HQ_PEACEFUL_SPOTS.find((p) => p.id === nearStation) ?? null,
    [nearStation],
  );
  const treeBoulderItems = useMemo(
    () => [
      {pos: [-1.55, 0, 0.85] as const, scale: 0.58, rotationY: 0.4},
      {pos: [1.55, 0, -0.75] as const, scale: 0.55, rotationY: 2.1},
    ],
    [],
  );
  const treeFernItems = useMemo(
    () => [
      {pos: [-1.35, 0, -1.15] as const, scale: 0.95},
      {pos: [1.38, 0, 1.15] as const, scale: 0.95},
    ],
    [],
  );
  const treeBushItems = useMemo(
    () => [
      {pos: [-0.82, 0.46, 0.62] as const, scale: 0.45, blossomColor: '#F0B9C5'},
      {pos: [0.78, 0.46, 0.56] as const, scale: 0.45, blossomColor: '#F6D8B5'},
    ],
    [],
  );

  useFrame(({clock}) => {
    if (paused || diag.minimalWebglScene) return;
    const t = clock.getElapsedTime();
    basinWaterTex.offset.y = t * 0.032;
    basinWaterTex.offset.x = Math.cos(t * 0.4) * 0.02;
  });

  if (diag.minimalWebglScene) {
    return (
      <group>
        <RigidBody type="fixed" name="floor" colliders={false}>
          <CuboidCollider args={[22, 0.5, 22]} position={[0, -0.5, 0]} />
          <CuboidCollider args={[16, 5, 1]} position={[0, 2.5, -14.8]} />
          <CuboidCollider args={[16, 5, 1]} position={[0, 2.5, 14.8]} />
          <CuboidCollider args={[1, 5, 16]} position={[-14.8, 2.5, 0]} />
          <CuboidCollider args={[1, 5, 16]} position={[14.8, 2.5, 0]} />
          <CuboidCollider
            args={HQ_PLAZA_COLLIDER.halfExtents}
            position={HQ_PLAZA_COLLIDER.pos}
          />
          {HQ_STATIONS.flatMap((st) =>
            st.colliders.map((col, idx) => (
              <CuboidCollider
                key={`${st.id}-col-${idx}`}
                args={col.halfExtents}
                position={col.pos}
              />
            )),
          )}
          {HQ_DECOR_COLLIDERS.map((col, idx) => (
            <CuboidCollider
              key={`decor-col-${idx}`}
              args={col.halfExtents}
              position={col.pos}
            />
          ))}
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[30, 30]} />
            <meshBasicMaterial color="#303846" />
          </mesh>
        </RigidBody>
        <mesh position={[HQ_DUMMY_POS[0], 1.0, HQ_DUMMY_POS[2]]}>
          <boxGeometry args={[0.7, 1.8, 0.7]} />
          <meshBasicMaterial color="#D1B396" />
        </mesh>
        {activeStation && (
          <ProximityBeacon
            position={activeStation.entrancePos}
            label={activeStation.displayName}
            showHtml={showWorldHtml}
            paused={paused}
          />
        )}
        {!activeStation && activePeacefulSpot && (
          <ProximityBeacon
            position={activePeacefulSpot.position}
            label={activePeacefulSpot.displayName}
            showHtml={showWorldHtml}
            paused={paused}
          />
        )}
      </group>
    );
  }

  return (
    <group>
      {/* Crisp Cool-Slate Mountain Atmospheric Perspective Fog (zero yellow haze!) */}
      <fog attach="fog" args={['#7A8FA6', 44, 114]} />

      {/* =================================================================== */}
      {/* PHYSICS FLOOR, PERIMETER WALLS & SHARED VILLAGE COLLIDERS           */}
      {/* =================================================================== */}
      <RigidBody type="fixed" name="floor" colliders={false}>
        <CuboidCollider args={[22, 0.5, 22]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[16, 5, 1]} position={[0, 2.5, -14.8]} />
        <CuboidCollider args={[16, 5, 1]} position={[0, 2.5, 14.8]} />
        <CuboidCollider args={[1, 5, 16]} position={[-14.8, 2.5, 0]} />
        <CuboidCollider args={[1, 5, 16]} position={[14.8, 2.5, 0]} />

        <CuboidCollider
          args={HQ_PLAZA_COLLIDER.halfExtents}
          position={HQ_PLAZA_COLLIDER.pos}
        />

        {HQ_STATIONS.flatMap((st) =>
          st.colliders.map((col, idx) => (
            <CuboidCollider
              key={`${st.id}-col-${idx}`}
              args={col.halfExtents}
              position={col.pos}
            />
          )),
        )}

        {HQ_DECOR_COLLIDERS.map((col, idx) => (
          <CuboidCollider
            key={`decor-col-${idx}`}
            args={col.halfExtents}
            position={col.pos}
          />
        ))}

        {/* Sunlit Interlocking Natural Stone Flagstone Village Floor (HQ Spring Palette) */}
        <mesh position={[0, -0.25, 0]} receiveShadow={quality !== 'LOW'}>
          <boxGeometry args={[30, 0.5, 30]} />
          <meshToonMaterial map={tex.stonePaver} color="#FFFFFF" gradientMap={toon2} />
        </mesh>
      </RigidBody>

      {/* =================================================================== */}
      {/* LUSH SPRING VEGETATION LAWNS (4 meshes -> 1 InstancedMesh!)         */}
      {/* =================================================================== */}
      <instancedMesh
        ref={lawnInstRef}
        args={[undefined, undefined, 4]}
        receiveShadow={quality !== 'LOW'}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial
          map={tex.grassPatch}
          color={hasGarden ? '#FFFFFF' : '#CBD6C4'}
          gradientMap={toon2}
        />
      </instancedMesh>

      {/* Handcrafted Sunlit Natural Stone Central Plaza (polygonOffset eliminates ground flicker) */}
      <mesh
        position={[HQ_PLAZA_CENTER[0], 0.03, HQ_PLAZA_CENTER[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <circleGeometry args={[5.35, 36]} />
        <meshToonMaterial
          map={tex.plazaStone}
          color="#FFFFFF"
          gradientMap={toon2}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Continuous Interlocking Flagstone Pathways (HQ Spring Stone) */}
      <StonePathway region="HQ" from={[0, -5.1]} to={[0, -8.7]} width={2.25} />
      <StonePathway region="HQ" from={[-5.0, -1.2]} to={[-8.2, -2.0]} width={2.0} />
      <StonePathway region="HQ" from={[5.0, -1.2]} to={[8.2, -2.0]} width={2.0} />
      <StonePathway region="HQ" from={[-4.3, 3.0]} to={[-7.6, 6.2]} width={1.85} />
      <StonePathway region="HQ" from={[4.3, 3.0]} to={[7.2, 5.4]} width={1.85} />
      <StonePathway region="HQ" from={[0, 4.7]} to={[0, 7.6]} width={2.15} />

      {/* =================================================================== */}
      {/* CENTRAL PLAZA — THE TREE OF TOMORROW                                */}
      {/* =================================================================== */}
      <group position={[HQ_PLAZA_CENTER[0], 0, HQ_PLAZA_CENTER[2]]}>
        {/* Natural Stepped Polygonal Stone Planter with Carved Keystone Corner Blocks */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[1.48, 1.66, 0.48, 9]} />
          <meshToonMaterial map={tex.stoneWall} color="#D5D1BE" gradientMap={toon2} />
        </mesh>
        <instancedMesh
          ref={keystoneInstRef}
          args={[undefined, undefined, 9]}
          frustumCulled={false}>
          <boxGeometry args={[1, 1, 1]} />
          <meshToonMaterial gradientMap={toon2} />
        </instancedMesh>
        {/* Planted Moss & Rich Soil Mound Embracing the Exposed Roots */}
        <mesh position={[0, 0.46, 0]}>
          <cylinderGeometry args={[1.34, 1.34, 0.06, 9]} />
          <meshToonMaterial
            map={tex.grassPatch}
            color={hasGarden ? '#FFFFFF' : '#CBD6C4'}
            gradientMap={toon2}
          />
        </mesh>
        <mesh position={[0, 0.5, -0.04]} scale={[1.05, 0.32, 0.96]}>
          <dodecahedronGeometry args={[0.78, 1]} />
          <meshToonMaterial color="#594336" gradientMap={toon2} />
        </mesh>
        {/* Subtle Carved Warden Crest Plaque */}
        <mesh position={[0, 0.28, 1.56]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.24, 0.24, 0.06]} />
          <meshStandardMaterial color="#E8C58E" metalness={0.55} roughness={0.35} />
        </mesh>

        {/* Redesigned Hero Tree of Tomorrow (Smooth Canopy Occlusion When Kael Walks Behind!) */}
        <TreeOfTomorrow
          position={[0, 0.45, -0.05]}
          scale={1.14}
          blooming
          lit={hasLanterns || reconstructedTier > 0}
          occludePlayerRef={playerPosRef}
          paused={paused}
        />

      {/* Batched Mossy Stones, Ferns & Wildflowers Around Tree Roots */}
      <MossyBoulderBatch items={treeBoulderItems} />
      <FernClusterBatch items={treeFernItems} />
      <FloweringBushBatch items={treeBushItems} />

        {/* Quiet Plaza Stone Water Basin (Independent Animated Water Texture) */}
        <group position={[0, 0.04, 1.78]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.54, 0.62, 0.44, 10]} />
            <meshToonMaterial color="#D5D1BE" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.44, 12]} />
            <meshStandardMaterial
              map={basinWaterTex}
              color="#FFFFFF"
              roughness={0.22}
            />
          </mesh>
        </group>

        {/* Inviting Gathering Benches, Flower Beds & Stone Garden Lanterns */}
        <VillageBench position={[-3.45, 0, -2.55]} rotationY={0.78} />
        <VillageBench position={[3.45, 0, -2.55]} rotationY={-0.78} />
        <FlowerPlanter
          position={[-3.4, 0, 2.75]}
          rotationY={-0.65}
          width={1.55}
          blooming={hasGarden || reconstructedTier > 0}
          blossomColor="#F0B9C5"
        />
        <FlowerPlanter
          position={[3.4, 0, 2.75]}
          rotationY={0.65}
          width={1.55}
          blooming={hasGarden || reconstructedTier > 0}
          blossomColor="#D88DA4"
        />
        <StoneGardenLantern position={[-4.4, 0, 0.6]} lit={hasLanterns || reconstructedTier > 0} scale={0.82} />
        <StoneGardenLantern position={[4.4, 0, 0.6]} lit={hasLanterns || reconstructedTier > 0} scale={0.82} />
      </group>

      {/* =================================================================== */}
      {/* SIX ARCHITECTURAL FACILITIES OF WARDEN HAVEN                        */}
      {/* =================================================================== */}
      <FractureGateBuilding
        reconstructedTier={reconstructedTier}
        paused={paused}
      />
      <WeaponForgeBuilding hasWeaponRack={hasWeaponRack} paused={paused} />
      <MissionGuildBuilding paused={paused} />
      <ArchiveLibraryBuilding progression={progression} paused={paused} />
      <TrainingDojoCourtyard
        dummyHitFlashRef={dummyHitFlashRef}
        paused={paused}
      />
      <RestorationGardenArea
        hasGarden={hasGarden}
        hasLanterns={hasLanterns}
        hasStatue={hasStatue}
        bossDefeated={Boolean(progression.mourningKingDefeated)}
        paused={paused}
      />

      {/* =================================================================== */}
      {/* RESIDENTIAL COTTAGES, TEA CORNER, OBSERVATION TERRACE & LANDSCAPING */}
      {/* =================================================================== */}
      {!diag.simplifiedScene && (
        <>
          <ResidentialCottage
            position={[-11.6, 0, -10.8]}
            rotationY={0.48}
            roofColor="#8F5D68"
            wallColor="#FFF0D7"
            paused={paused}
          />
          <ResidentialCottage
            position={[11.6, 0, -10.8]}
            rotationY={-0.48}
            roofColor="#4A6E62"
            wallColor="#F5EBD6"
            paused={paused}
          />
          <TeaTableCorner position={[-6.2, 0, 10.6]} rotationY={0.35} />
          <FloweringBush position={[-8.4, 0, -7.8]} scale={0.9} blossomColor="#D88DA4" />
          <FloweringBush position={[8.4, 0, -7.8]} scale={0.9} blossomColor="#F0B9C5" />
          <FernCluster position={[-5.2, 0, 11.4]} scale={1.1} />

          {/* Observation Terrace Seating Overlooking the Distant Valley */}
          <VillageBench position={[-5.4, 0, -13.1]} rotationY={Math.PI} />
          <VillageBench position={[5.4, 0, -13.1]} rotationY={Math.PI} />
          <HavenLantern position={[-6.9, 0, -13.3]} lit scale={0.85} sway paused={paused} />
          <HavenLantern position={[6.9, 0, -13.3]} lit scale={0.85} sway paused={paused} />

          {/* Instanced Perimeter Stone Parapet Curbs & Guardrails (8 meshes -> 2 Draw Calls!) */}
          <instancedMesh
            ref={parapetCurbInstRef}
            args={[undefined, undefined, 4]}
            castShadow={quality !== 'LOW'}
            frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshToonMaterial map={tex.stoneWall} color="#A6AAA2" gradientMap={toon2} />
          </instancedMesh>
          <instancedMesh
            ref={parapetRailInstRef}
            args={[undefined, undefined, 4]}
            frustumCulled={false}>
            <boxGeometry args={[1, 1, 1]} />
            <meshToonMaterial color="#765442" gradientMap={toon2} />
          </instancedMesh>

          {/* Corner Maple & Spring Trees */}
          <StylizedTree
            position={[-12.4, 0, 12.0]}
            scale={0.94}
            variant="MAPLE"
            occludePlayerRef={playerPosRef}
            lowQuality={quality === 'LOW'}
            paused={paused}
          />
          <StylizedTree
            position={[12.4, 0, 12.0]}
            scale={0.94}
            variant="SPRING"
            occludePlayerRef={playerPosRef}
            lowQuality={quality === 'LOW'}
            paused={paused}
          />

          {/* Pathway Lanterns & Restored Festive Garland */}
          {[
            [-5.2, -7.8],
            [5.2, -7.8],
            [-5.5, 4.2],
            [5.5, 4.2],
          ].map(([lx, lz], i) => (
            <HavenLantern
              key={`plaza-lamp-${i}`}
              position={[lx, 0, lz]}
              lit={hasLanterns || reconstructedTier > 0}
              scale={0.92}
              sway
              paused={paused}
            />
          ))}
          {hasLanterns && (
            <group position={[0, 3.15, -7.8]}>
              <mesh position={[0, 0.15, 0]}>
                <boxGeometry args={[10.4, 0.04, 0.04]} />
                <meshToonMaterial color="#49382F" gradientMap={toon2} />
              </mesh>
              {[-3.2, -1.6, 0, 1.6, 3.2].map((hx, idx) => (
                <HangingLantern
                  key={idx}
                  position={[hx, 0.14 - Math.cos((hx / 4) * 1.1) * 0.14, 0]}
                  lit
                  paused={paused}
                  phase={idx * 0.9}
                />
              ))}
            </group>
          )}

          {/* =================================================================== */}
          {/* ATMOSPHERE, PETALS, BUTTERFLIES, VALLEY & DISTANT MOUNTAINS         */}
          {/* =================================================================== */}
          <HQAtmosphere hasGarden={hasGarden} quality={quality} paused={paused} />
        </>
      )}

      {/* =================================================================== */}
      {/* COMPACT PROXIMITY INDICATORS (STATIONS & PEACEFUL MOMENTS)          */}
      {/* =================================================================== */}
      {activeStation && (
        <ProximityBeacon
          position={activeStation.entrancePos}
          label={activeStation.displayName}
          showHtml={showWorldHtml}
          paused={paused}
        />
      )}
      {!activeStation && activePeacefulSpot && (
        <ProximityBeacon
          position={activePeacefulSpot.position}
          label={activePeacefulSpot.displayName}
          showHtml={showWorldHtml}
          paused={paused}
        />
      )}

      {/* =================================================================== */}
      {/* FELLOW WARDENS (REFINED MODELS & LIVING AMBIENT GESTURES)           */}
      {/* =================================================================== */}
      {!diag.hideSupportingCast && HQ_NPCS.map((npc: HqNpcConfig) => {
        const isNearNpc = nearStation === npc.id;
        return (
          <group
            key={npc.id}
            position={npc.position}
            rotation={[0, npc.rotationY, 0]}>
            <AnimeSupportingCharacter
              coatColor={npc.coatColor}
              hairColor={npc.hairColor}
              eyeColor={npc.eyeColor}
              accentColor={npc.accentColor}
              pose={npc.pose}
              characterId={npc.characterId}
              paused={paused}
            />
            {showWorldHtml && isNearNpc && (
              <Html position={[0, 2.05, 0]} center zIndexRange={[10, 0]}>
                <div className="px-3 py-1 bg-[#101624]/96 border-2 border-[#DDBB79] text-[#F4EEE3] text-xs font-bold whitespace-nowrap shadow-xl">
                  [F] {npc.name} · {npc.role}
                </div>
              </Html>
            )}
          </group>
        );
      })}
    </group>
  );
});
