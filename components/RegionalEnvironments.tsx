import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useCameraOcclusion} from '../systems/environmentOcclusion';
import {useFreezeStaticMatrix} from '../systems/sceneGraphOpt';
import type {ArenaThemeId} from '../types';
import {getEnvToonRamp} from '../utils/toonMaterials';
import {
  ContactShadow,
  FernCluster,
  FernClusterBatch,
  FloweringBush,
  FloweringBushBatch,
  getEnvTextures,
  HavenLantern,
  MossyBoulder,
  MossyBoulderBatch,
  StoneFoundation,
  StoneGardenLantern,
  StylizedTree,
  TiledRoof,
  TimberPillar,
  useDiagnosticRender,
  VillageBench,
} from './EnvironmentKit';

// ============================================================================
// 1. MOON GARDEN — Enchanted Moonlit Arches, Moss Statues & Luminous Flora
// ============================================================================
function MoonlitStoneArch({
  position,
  rotationY = 0,
  scale = 1,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('MOON_GARDEN'), []);
  const lintelRef = useRef<THREE.Group>(null);
  const archBaseRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(archBaseRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
    scale,
    lowQuality,
  ]);
  useCameraOcclusion(lintelRef, {
    enabled: true,
    category: 'ROOF',
    localBounds: {
      min: [-3.0, 2.6, -0.7],
      max: [3.0, 4.8, 0.7],
    },
    fadedOpacity: 0.24,
  });
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider
        args={[0.55 * scale, 2.1 * scale, 0.55 * scale]}
        position={[-2.2 * scale, 2.1 * scale, 0]}
      />
      <CuboidCollider
        args={[0.55 * scale, 2.1 * scale, 0.55 * scale]}
        position={[2.2 * scale, 2.1 * scale, 0]}
      />
      <group ref={archBaseRef} scale={scale}>
        {[-2.2, 2.2].map((px, i) => (
          <group key={i} position={[px, 0, 0]}>
            <mesh position={[0, 0.4, 0]} castShadow={!lowQuality} receiveShadow>
              <boxGeometry args={[1.05, 0.8, 1.05]} />
              <meshToonMaterial map={tex.stoneWall} color="#9BB5BC" gradientMap={envRamp} />
            </mesh>
            <mesh position={[0, 2.1, 0]} castShadow={!lowQuality}>
              <cylinderGeometry args={[0.34, 0.42, 2.8, 8]} />
              <meshToonMaterial map={tex.stoneWall} color="#7B98A4" gradientMap={envRamp} />
            </mesh>
          </group>
        ))}
        {/* Curved Crescent Stone Arch Lintel (Camera-Aware Occlusion!) */}
        <group ref={lintelRef}>
          <mesh position={[0, 3.7, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[5.8, 0.52, 0.92]} />
            <meshToonMaterial map={tex.stoneWall} color="#6B8B99" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0, 4.25, 0]}>
            <torusGeometry args={[0.68, 0.08, 6, 18, Math.PI]} />
            <meshStandardMaterial
              color="#A4C9C0"
              emissive="#6B9FA4"
              emissiveIntensity={0.85}
            />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}

function MoonlitGuardianStatue({
  position,
  rotationY = 0,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const staticRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(staticRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
    lowQuality,
  ]);
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[1.2, 2.0, 1.2]} position={[0, 2.0, 0]} />
      <group ref={staticRef}>
        <ContactShadow radius={1.4} opacity={0.55} />
        <StoneFoundation width={2.3} depth={2.3} height={0.45} region="MOON_GARDEN" />
        <mesh position={[0, 1.15, 0]} castShadow={!lowQuality}>
          <cylinderGeometry args={[0.42, 0.62, 1.4, 8]} />
          <meshToonMaterial color="#8EAAB2" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, 2.15, 0]} castShadow={!lowQuality}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshToonMaterial color="#A4C9C0" gradientMap={envRamp} />
        </mesh>
        {/* Luminous Crescent Offering Bowl */}
        <mesh position={[0, 1.45, 0.55]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color="#DCE8D1"
            emissive="#6B9FA4"
            emissiveIntensity={1.25}
          />
        </mesh>
        <StoneGardenLantern position={[-1.45, 0, 0.9]} lit scale={0.9} />
        <StoneGardenLantern position={[1.45, 0, 0.9]} lit scale={0.9} />
      </group>
    </RigidBody>
  );
}

// ============================================================================
// 2. CRIMSON SHRINE — Autumn Torii Pavilions & Bronze Ember Braziers
// ============================================================================
function CrimsonShrinePavilion({
  position,
  rotationY = 0,
  width = 6.8,
  depth = 5.4,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const wallRef = useRef<THREE.Group>(null);
  useCameraOcclusion(wallRef, {
    enabled: true,
    category: 'WALL',
    localBounds: {
      min: [-width * 0.5, 0.4, -depth * 0.5],
      max: [width * 0.5, 3.6, depth * 0.5],
    },
    fadedOpacity: 0.3,
  });

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[width * 0.5, 2.8, depth * 0.5]} position={[0, 2.8, 0]} />
      <group>
        <StoneFoundation width={width + 0.4} depth={depth + 0.4} height={0.44} region="CRIMSON_SHRINE" />
        {/* Vermilion Shrine Pillars */}
        {[
          [-width * 0.42, depth * 0.4],
          [width * 0.42, depth * 0.4],
          [-width * 0.42, -depth * 0.4],
          [width * 0.42, -depth * 0.4],
        ].map(([px, pz], i) => (
          <mesh key={i} position={[px, 2.0, pz]} castShadow={!lowQuality}>
            <cylinderGeometry args={[0.2, 0.24, 3.2, 8]} />
            <meshToonMaterial color="#8F3B3E" gradientMap={envRamp} />
          </mesh>
        ))}
        <group ref={wallRef}>
          <mesh position={[0, 1.95, -depth * 0.15]} castShadow={!lowQuality}>
            <boxGeometry args={[width * 0.72, 2.9, depth * 0.56]} />
            <meshToonMaterial color="#EED2A1" gradientMap={envRamp} />
          </mesh>
        </group>
        {/* Bronze Sacred Bell & Ornamental Gold Plaque */}
        <mesh position={[0, 2.55, depth * 0.36]}>
          <cylinderGeometry args={[0.26, 0.34, 0.52, 10]} />
          <meshStandardMaterial color="#DAA15D" metalness={0.65} roughness={0.32} />
        </mesh>
        <TiledRoof
          width={width + 0.4}
          depth={depth + 0.4}
          height={1.65}
          position={[0, 3.45, 0]}
          roofColor="#542830"
          trimColor="#EED2A1"
          finialColor="#DAA15D"
          castShadow={!lowQuality}
          enableOcclusion
        />
      </group>
    </RigidBody>
  );
}

function BronzeEmberBrazier({
  position,
  lowQuality,
}: {
  position: [number, number, number];
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const staticRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(staticRef, [
    position[0],
    position[1],
    position[2],
    lowQuality,
  ]);
  return (
    <group ref={staticRef} position={position}>
      <ContactShadow radius={0.7} opacity={0.5} />
      <mesh position={[0, 0.42, 0]} castShadow={!lowQuality}>
        <cylinderGeometry args={[0.22, 0.36, 0.84, 8]} />
        <meshToonMaterial color="#583738" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, 0.96, 0]} castShadow={!lowQuality}>
        <cylinderGeometry args={[0.52, 0.28, 0.32, 10]} />
        <meshStandardMaterial color="#B66A4E" metalness={0.55} roughness={0.38} />
      </mesh>
      <mesh position={[0, 1.18, 0]}>
        <dodecahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#EED2A1"
          emissive="#DAA15D"
          emissiveIntensity={1.45}
        />
      </mesh>
    </group>
  );
}

// ============================================================================
// 3. FORGOTTEN STATION — Railway Platforms, Clocks, Carriages & Luggage
// ============================================================================
function VintageRailwayCarriage({
  position,
  rotationY = 0,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const bodyRef = useRef<THREE.Group>(null);
  useCameraOcclusion(bodyRef, {
    enabled: true,
    category: 'ROOF',
    localBounds: {min: [-4.6, 1.4, -1.7], max: [4.6, 3.8, 1.7]},
    fadedOpacity: 0.28,
  });

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[4.5, 1.9, 1.65]} position={[0, 1.9, 0]} />
      <group>
        {/* Steel Track Rails & Timber Sleepers */}
        {[-1.1, 1.1].map((rz, i) => (
          <mesh key={i} position={[0, 0.08, rz]}>
            <boxGeometry args={[10.4, 0.12, 0.14]} />
            <meshStandardMaterial color="#53636B" metalness={0.65} roughness={0.4} />
          </mesh>
        ))}
        {/* Iron Wheel Bogies */}
        {[-3.0, -1.8, 1.8, 3.0].map((wx, i) => (
          <mesh key={i} position={[wx, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 2.55, 10]} />
            <meshToonMaterial color="#29343D" gradientMap={envRamp} />
          </mesh>
        ))}
        {/* Weathered Slate-Teal Carriage Cabin + Warm Lit Windows */}
        <mesh position={[0, 1.68, 0]} castShadow={!lowQuality} receiveShadow>
          <boxGeometry args={[8.8, 2.05, 2.95]} />
          <meshToonMaterial color="#4B5D66" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[8.9, 0.24, 3.02]} />
          <meshToonMaterial color="#D7C6AB" gradientMap={envRamp} />
        </mesh>
        {[-2.8, -1.0, 0.8, 2.6].map((wx, wi) => (
          <mesh key={wi} position={[wx, 1.92, 1.5]}>
            <planeGeometry args={[1.15, 0.92]} />
            <meshStandardMaterial
              color="#FFF0D7"
              emissive="#D7C6AB"
              emissiveIntensity={wi % 2 === 0 ? 0.8 : 0.3}
            />
          </mesh>
        ))}
        {/* Arched Clerestory Roof */}
        <group ref={bodyRef}>
          <mesh position={[0, 2.92, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[9.2, 0.44, 3.25]} />
            <meshToonMaterial color="#2E3B44" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0, 3.25, 0]}>
            <boxGeometry args={[7.4, 0.28, 1.85]} />
            <meshToonMaterial color="#3B4B55" gradientMap={envRamp} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}

function StationPlatformCanopy({
  position,
  rotationY = 0,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[3.4, 2.2, 1.8]} position={[0, 2.2, 0]} />
      <group>
        <StoneFoundation width={6.8} depth={3.4} height={0.38} region="FORGOTTEN_STATION" />
        <TimberPillar position={[-2.6, 0.38, 1.1]} height={2.9} woodColor="#53636B" />
        <TimberPillar position={[2.6, 0.38, 1.1]} height={2.9} woodColor="#53636B" />
        <TimberPillar position={[-2.6, 0.38, -1.1]} height={2.9} woodColor="#53636B" />
        <TimberPillar position={[2.6, 0.38, -1.1]} height={2.9} woodColor="#53636B" />
        <TiledRoof
          width={6.8}
          depth={3.6}
          height={1.1}
          position={[0, 3.2, 0]}
          roofColor="#3D4C54"
          trimColor="#D7C6AB"
          finialColor="#B9B3A0"
          castShadow={!lowQuality}
          enableOcclusion
        />
        {/* Hanging Vintage Station Clock */}
        <group position={[0, 2.72, 1.35]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.14, 16]} />
            <meshToonMaterial color="#29343D" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <circleGeometry args={[0.35, 16]} />
            <meshStandardMaterial color="#FFF0D7" emissive="#D7C6AB" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[0, 0.08, 0.095]}>
            <boxGeometry args={[0.04, 0.22, 0.02]} />
            <meshBasicMaterial color="#29343D" />
          </mesh>
          <mesh position={[0.09, 0, 0.095]}>
            <boxGeometry args={[0.18, 0.04, 0.02]} />
            <meshBasicMaterial color="#29343D" />
          </mesh>
        </group>
        {/* Weathered Platform Bench & Stacked Vintage Suitcases */}
        <VillageBench position={[-1.0, 0.38, 0.2]} />
        <group position={[1.45, 0.38, 0.2]}>
          <mesh position={[0, 0.22, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[0.85, 0.44, 0.52]} />
            <meshToonMaterial color="#765442" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0.08, 0.58, -0.04]} rotation={[0, 0.28, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[0.62, 0.28, 0.4]} />
            <meshToonMaterial color="#A47C5D" gradientMap={envRamp} />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}

// ============================================================================
// 4. GLASS SANCTUARY — Celestial Marble Colonnades & Prismatic Spires
// ============================================================================
function CrystalColonnade({
  position,
  rotationY = 0,
  lowQuality,
}: {
  position: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const topRef = useRef<THREE.Group>(null);
  useCameraOcclusion(topRef, {
    enabled: true,
    category: 'ROOF',
    localBounds: {
      min: [-3.8, 2.6, -1.2],
      max: [3.8, 5.4, 1.2],
    },
    fadedOpacity: 0.26,
  });
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[3.6, 2.8, 1.4]} position={[0, 2.8, 0]} />
      <group>
        <StoneFoundation width={7.2} depth={2.8} height={0.44} region="GLASS_SANCTUARY" />
        {[-2.6, 0, 2.6].map((px, i) => (
          <group key={i} position={[px, 0.44, 0]}>
            <mesh position={[0, 2.1, 0]} castShadow={!lowQuality}>
              <cylinderGeometry args={[0.3, 0.38, 4.2, 8]} />
              <meshToonMaterial color="#D1CBDD" gradientMap={envRamp} />
            </mesh>
            <mesh position={[0, 4.28, 0]}>
              <boxGeometry args={[0.92, 0.22, 0.92]} />
              <meshStandardMaterial color="#F0E5CD" metalness={0.5} roughness={0.32} />
            </mesh>
          </group>
        ))}
        {/* Prismatic Translucent Crystal Entablature & Floating Prism Spires (Camera-Aware Occlusion!) */}
        <group ref={topRef}>
          <mesh position={[0, 4.92, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[7.4, 0.42, 1.25]} />
            <meshToonMaterial color="#7779A7" gradientMap={envRamp} />
          </mesh>
        </group>
        {[-1.3, 1.3].map((cx, ci) => (
          <mesh key={ci} position={[cx, 2.65, 0]} rotation={[0.15, ci * 0.8, 0.1]}>
            <octahedronGeometry args={[0.56, 0]} />
            <meshStandardMaterial
              color="#A7BDD5"
              emissive="#7779A7"
              emissiveIntensity={1.1}
              transparent={!lowQuality}
              opacity={lowQuality ? 1 : 0.82}
            />
          </mesh>
        ))}
      </group>
    </RigidBody>
  );
}

// ============================================================================
// REGIONAL AMBIENT WEATHER & ATMOSPHERE (Butterflies, Maple Leaves, Rain, Motes)
// ============================================================================
const REG_PARTICLE_COUNT = 44;
const regDummy = new THREE.Object3D();

export function RegionalAmbientWeather({
  region,
  lowQuality,
  paused,
}: {
  region: ArenaThemeId;
  lowQuality: boolean;
  paused: boolean;
}) {
  const diag = useDiagnosticRender();
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const activeCount = lowQuality ? 16 : REG_PARTICLE_COUNT;

  const seeds = useMemo(
    () =>
      Array.from({length: REG_PARTICLE_COUNT}, (_, i) => ({
        x: ((i * 8.3) % 40) - 20,
        z: ((i * 6.9) % 40) - 20,
        phase: i * 0.77,
        spd: 0.4 + (i % 5) * 0.14,
      })),
    [],
  );

  const isRain = region === 'FORGOTTEN_STATION';
  const isRising = region === 'GLASS_SANCTUARY';
  const particleColor =
    region === 'MOON_GARDEN'
      ? '#A4C9C0'
      : region === 'CRIMSON_SHRINE'
        ? '#DAA15D'
        : region === 'FORGOTTEN_STATION'
          ? '#B9C9D2'
          : '#D1CBDD';

  useFrame(({clock}) => {
    if (paused || diag.hideDecor || !meshRef.current) return;
    const t = clock.getElapsedTime();
    meshRef.current.count = activeCount;
    for (let i = 0; i < activeCount; i++) {
      const s = seeds[i];
      if (isRain) {
        const cyc = (t * (1.8 + s.spd) + s.phase) % 1;
        const y = (1 - cyc) * 10.5;
        regDummy.position.set(s.x - cyc * 1.4, y, s.z);
        regDummy.rotation.set(0, 0, 0.14);
        regDummy.scale.set(0.025, 0.58, 0.025);
      } else if (isRising) {
        const cyc = (t * s.spd * 0.28 + s.phase) % 1;
        const y = 0.4 + cyc * 6.5;
        const fade = Math.sin(cyc * Math.PI);
        regDummy.position.set(
          s.x + Math.sin(t + s.phase) * 0.7,
          y,
          s.z + Math.cos(t * 0.8 + s.phase) * 0.7,
        );
        regDummy.rotation.set(t, t * 1.2, 0);
        regDummy.scale.setScalar(0.09 * fade);
      } else {
        // Moonlit butterflies or swirling autumn maple leaves
        const cyc = (t * s.spd * 0.25 + s.phase) % 1;
        const y =
          region === 'MOON_GARDEN'
            ? 1.0 + Math.sin(t * 2.2 + s.phase) * 0.9
            : (1 - cyc) * 5.2 + 0.1;
        const fade = region === 'MOON_GARDEN' ? 1 : Math.sin(cyc * Math.PI);
        regDummy.position.set(
          s.x + Math.sin(t * 1.3 + s.phase) * 1.6,
          y,
          s.z + Math.cos(t * 1.1 + s.phase) * 1.5,
        );
        regDummy.rotation.set(t * 1.5 + s.phase, t * 1.2, s.phase);
        regDummy.scale.set(0.11 * fade, 0.035 * fade, 0.13 * fade);
      }
      regDummy.updateMatrix();
      meshRef.current.setMatrixAt(i, regDummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  if (diag.hideDecor) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, REG_PARTICLE_COUNT]}
      frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial
        color={particleColor}
        transparent
        opacity={isRain ? 0.42 : 0.85}
        depthWrite={false}
      />
    </instancedMesh>
  );
}

// ============================================================================
// DISTINCT PHYSICAL PERIMETER STRUCTURES FOR ALL 4 ADDITIONAL REGIONS
// ============================================================================
export function RegionalDistrictStructures({
  region,
  playerPosRef,
  lowQuality,
  paused,
}: {
  region: Exclude<ArenaThemeId, 'LANTERN_CROSSING'>;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  lowQuality: boolean;
  paused: boolean;
}) {
  const moonArchSpecs = useMemo(
    () => [
      {pos: [-18.5, 0, -15.5] as const, rot: 0.45, sc: 1.1},
      {pos: [18.5, 0, -15.5] as const, rot: -0.45, sc: 1.1},
      {pos: [-11.2, 0, 12.6] as const, rot: 0.2, sc: 0.78},
      {pos: [11.2, 0, 12.6] as const, rot: -0.2, sc: 0.78},
    ],
    [],
  );
  const moonBushes = useMemo(() => {
    const out: Array<{
      pos: readonly [number, number, number];
      scale?: number;
      blossomColor?: string;
    }> = [
      {pos: [-6.8, 0, 15.6] as const, scale: 1.0, blossomColor: '#A4C9C0'},
      {pos: [6.8, 0, 15.6] as const, scale: 1.0, blossomColor: '#DCE8D1'},
    ];
    for (const a of moonArchSpecs) {
      const cs = Math.cos(a.rot);
      const sn = Math.sin(a.rot);
      for (const [lx, lz, col] of [
        [-2.9 * a.sc, 0.7 * a.sc, '#A4C9C0'] as const,
        [2.9 * a.sc, 0.7 * a.sc, '#DCE8D1'] as const,
      ]) {
        out.push({
          pos: [a.pos[0] + lx * cs + lz * sn, 0, a.pos[2] - lx * sn + lz * cs] as const,
          scale: 0.9 * a.sc,
          blossomColor: col,
        });
      }
    }
    return out;
  }, [moonArchSpecs]);
  const moonBoulders = useMemo(() => {
    const out: Array<{pos: readonly [number, number, number]; scale?: number}> = [];
    for (const a of moonArchSpecs) {
      const cs = Math.cos(a.rot);
      const sn = Math.sin(a.rot);
      for (const lx of [-2.7 * a.sc, 2.7 * a.sc]) {
        const lz = 0.45 * a.sc;
        out.push({
          pos: [a.pos[0] + lx * cs + lz * sn, 0, a.pos[2] - lx * sn + lz * cs] as const,
          scale: 0.72 * a.sc,
        });
      }
    }
    return out;
  }, [moonArchSpecs]);
  const moonFerns = useMemo(
    () => [
      {pos: [-5.4, 0, 4.5] as const, scale: 1.25},
      {pos: [5.4, 0, 4.5] as const, scale: 1.25},
    ],
    [],
  );

  if (region === 'MOON_GARDEN') {
    return (
      <group>
        <MoonlitStoneArch position={[-18.5, 0, -15.5]} rotationY={0.45} scale={1.1} lowQuality={lowQuality} />
        <MoonlitStoneArch position={[18.5, 0, -15.5]} rotationY={-0.45} scale={1.1} lowQuality={lowQuality} />
        <MoonlitGuardianStatue position={[-20.5, 0, 0]} rotationY={Math.PI / 2} lowQuality={lowQuality} />
        <MoonlitGuardianStatue position={[20.5, 0, 0]} rotationY={-Math.PI / 2} lowQuality={lowQuality} />
        <MoonlitStoneArch position={[-11.2, 0, 12.6]} rotationY={0.2} scale={0.78} lowQuality={lowQuality} />
        <MoonlitStoneArch position={[11.2, 0, 12.6]} rotationY={-0.2} scale={0.78} lowQuality={lowQuality} />
        {/* Luminous Moonlit Forest Grove */}
        <StylizedTree position={[-16.5, 0, 17.0]} scale={1.12} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[16.5, 0, 17.0]} scale={1.12} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[-16.8, 0, -9.8]} scale={1.15} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[16.2, 0, -10.5]} scale={1.15} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <FloweringBushBatch items={moonBushes} />
        <MossyBoulderBatch items={moonBoulders} />
        <FernClusterBatch items={moonFerns} />
      </group>
    );
  }

  if (region === 'CRIMSON_SHRINE') {
    return (
      <group>
        <CrimsonShrinePavilion position={[-19.5, 0, -16.5]} rotationY={0.35} lowQuality={lowQuality} />
        <CrimsonShrinePavilion position={[19.5, 0, -16.5]} rotationY={-0.35} lowQuality={lowQuality} />
        <CrimsonShrinePavilion position={[-21.2, 0, 0.2]} rotationY={Math.PI / 2} width={6.2} depth={4.8} lowQuality={lowQuality} />
        <CrimsonShrinePavilion position={[21.2, 0, 0.2]} rotationY={-Math.PI / 2} width={6.2} depth={4.8} lowQuality={lowQuality} />
        {/* Warm Bronze Ember Braziers Lining the Sanctuary & Bridge */}
        <BronzeEmberBrazier position={[-4.6, 0, 10.2]} lowQuality={lowQuality} />
        <BronzeEmberBrazier position={[4.6, 0, 10.2]} lowQuality={lowQuality} />
        <BronzeEmberBrazier position={[-4.6, 0, 3.8]} lowQuality={lowQuality} />
        <BronzeEmberBrazier position={[4.6, 0, 3.8]} lowQuality={lowQuality} />
        <BronzeEmberBrazier position={[-11.0, 0, 12.6]} lowQuality={lowQuality} />
        <BronzeEmberBrazier position={[11.0, 0, 12.6]} lowQuality={lowQuality} />
        {/* Autumn Maple Groves */}
        <StylizedTree position={[-16.2, 0, 16.8]} scale={1.15} variant="MAPLE" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[16.2, 0, 16.8]} scale={1.15} variant="MAPLE" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[-16.8, 0, -10.0]} scale={1.12} variant="MAPLE" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[15.8, 0, -10.8]} scale={1.12} variant="MAPLE" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
      </group>
    );
  }

  if (region === 'FORGOTTEN_STATION') {
    return (
      <group>
        {/* Vintage Parked Railway Carriages on East & West Perimeter Tracks */}
        <VintageRailwayCarriage position={[-21.4, 0, 0.2]} rotationY={Math.PI / 2} lowQuality={lowQuality} />
        <VintageRailwayCarriage position={[21.4, 0, 0.2]} rotationY={-Math.PI / 2} lowQuality={lowQuality} />
        {/* Covered Station Platforms with Vintage Clocks, Benches & Luggage */}
        <StationPlatformCanopy position={[-18.8, 0, -16.8]} rotationY={0.28} lowQuality={lowQuality} />
        <StationPlatformCanopy position={[18.8, 0, -16.8]} rotationY={-0.28} lowQuality={lowQuality} />
        <StationPlatformCanopy position={[-11.2, 0, 12.8]} rotationY={0} lowQuality={lowQuality} />
        <StationPlatformCanopy position={[11.2, 0, 12.8]} rotationY={0} lowQuality={lowQuality} />
        {/* Stylized Rain Puddle Shimmers Across the Station Plaza */}
        {[
          [-5.2, 11.2, 1.45],
          [5.6, 13.4, 1.25],
          [-6.4, 1.8, 1.35],
          [6.8, -1.6, 1.4],
        ].map(([px, pz, rad], i) => (
          <mesh key={`pud-${i}`} position={[px, 0.036, pz]} rotation={[-Math.PI / 2, 0, i * 0.6]}>
            <circleGeometry args={[rad, 16]} />
            <meshBasicMaterial color="#82958F" transparent opacity={0.34} depthWrite={false} />
          </mesh>
        ))}
        {/* Overgrown Platform Greenery & Amber Station Lamps */}
        <HavenLantern position={[-4.2, 0, 9.4]} lit scale={0.95} sway paused={paused} />
        <HavenLantern position={[4.2, 0, 9.4]} lit scale={0.95} sway paused={paused} />
        <StylizedTree position={[-16.4, 0, 17.2]} scale={1.0} variant="SPRING" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <StylizedTree position={[16.4, 0, 17.2]} scale={1.0} variant="SPRING" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
        <FernCluster position={[-15.2, 0, 11.8]} scale={1.3} />
        <FernCluster position={[15.2, 0, 11.8]} scale={1.3} />
      </group>
    );
  }

  // GLASS_SANCTUARY — Pale Marble & Prismatic Crystal Colonnades
  return (
    <group>
      <CrystalColonnade position={[-19.2, 0, -16.5]} rotationY={0.42} lowQuality={lowQuality} />
      <CrystalColonnade position={[19.2, 0, -16.5]} rotationY={-0.42} lowQuality={lowQuality} />
      <CrystalColonnade position={[-21.2, 0, 0]} rotationY={Math.PI / 2} lowQuality={lowQuality} />
      <CrystalColonnade position={[21.2, 0, 0]} rotationY={-Math.PI / 2} lowQuality={lowQuality} />
      {/* Sculpted Prismatic Crystal Spires Framing South Approach */}
      {[
        [-11.2, 12.6, 1.15],
        [11.2, 12.6, 1.15],
        [-15.5, 16.6, 0.95],
        [15.5, 16.6, 0.95],
      ].map(([cx, cz, sc], i) => (
        <RigidBody key={`spire-${i}`} type="fixed" position={[cx, 0, cz]} colliders={false}>
          <CuboidCollider args={[0.9 * sc, 2.2 * sc, 0.9 * sc]} position={[0, 2.2 * sc, 0]} />
          <group scale={sc}>
            <ContactShadow radius={1.25} opacity={0.45} />
            <mesh position={[0, 0.3, 0]} castShadow={!lowQuality}>
              <cylinderGeometry args={[0.68, 0.84, 0.6, 6]} />
              <meshStandardMaterial color="#D1CBDD" metalness={0.3} roughness={0.4} />
            </mesh>
            <mesh position={[0, 2.2, 0]} castShadow={!lowQuality}>
              <octahedronGeometry args={[0.85, 0]} />
              <meshStandardMaterial
                color="#A7BDD5"
                emissive="#7779A7"
                emissiveIntensity={0.95}
                transparent={!lowQuality}
                opacity={lowQuality ? 1 : 0.86}
              />
            </mesh>
            <mesh position={[0, 2.2, 0]} rotation={[0.45, 0.3, 0]}>
              <torusGeometry args={[1.18, 0.04, 6, 24]} />
              <meshStandardMaterial color="#F0E5CD" metalness={0.6} roughness={0.3} />
            </mesh>
          </group>
        </RigidBody>
      ))}
      <StylizedTree position={[-16.8, 0, -10.0]} scale={1.04} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
      <StylizedTree position={[16.2, 0, -10.8]} scale={1.04} variant="MOONLIT" occludePlayerRef={playerPosRef} lowQuality={lowQuality} paused={paused} />
    </group>
  );
}
