import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useEnvBatchAnimation} from '../systems/envAnimator';
import {useCameraOcclusion} from '../systems/environmentOcclusion';
import {useFreezeStaticMatrix} from '../systems/sceneGraphOpt';
import type {Personality} from '../types';
import {getEnvToonRamp} from '../utils/toonMaterials';
import {
  ArchDoorway,
  ContactShadow,
  DecorativeBanner,
  type EnvRegionId,
  FernCluster,
  FernClusterBatch,
  FloweringBush,
  FloweringBushBatch,
  FlowerPlanter,
  FramedWindow,
  getEnvTextures,
  HangingLantern,
  HavenLantern,
  MossyBoulder,
  MossyBoulderBatch,
  ShopAwning,
  type SignIconKind,
  SignpostPlaque,
  StoneFoundation,
  StoneGardenLantern,
  StylizedTree,
  TiledRoof,
  TimberPillar,
  useAnimatedWaterTexture,
  useDiagnosticRender,
  VillageBench,
} from './EnvironmentKit';

// ============================================================================
// 1. LAYERED TWILIGHT SUNSET SKY DOME & 3-DEPTH MOUNTAIN LANDSCAPE
// ============================================================================
export function LanternCrossingBackdrop({
  skyTop,
  skyBottom,
  personality,
  lowQuality,
  paused,
}: {
  skyTop: string;
  skyBottom: string;
  personality: Personality;
  lowQuality: boolean;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);

  const skyTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, skyTop);
    grad.addColorStop(0.42, '#4A3B5E');
    grad.addColorStop(0.72, '#C77A79');
    grad.addColorStop(0.9, skyBottom);
    grad.addColorStop(1.0, '#E7B38C');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
    // Subtle twilight stars in upper zenith
    ctx.fillStyle = 'rgba(245, 217, 155, 0.55)';
    for (let i = 0; i < 22; i++) {
      ctx.fillRect((i * 19) % 62, (i * 11) % 72, 1.5, 1.5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [skyTop, skyBottom]);

  useEffect(() => {
    return () => {
      skyTex.dispose();
    };
  }, [skyTex]);

  const cloudsRef = useRef<THREE.Group>(null);
  const fractureRef = useRef<THREE.Group>(null);
  const shardOrbitRef = useRef<THREE.Group>(null);
  const shardInstRef = useRef<THREE.InstancedMesh>(null);
  const mountainInstRef = useRef<THREE.InstancedMesh>(null);
  const houseBodyInstRef = useRef<THREE.InstancedMesh>(null);
  const houseRoofInstRef = useRef<THREE.InstancedMesh>(null);
  const houseWinInstRef = useRef<THREE.InstancedMesh>(null);
  const cloudMainInstRef = useRef<THREE.InstancedMesh>(null);
  const cloudSubInstRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    const bd = new THREE.Object3D();
    const col = new THREE.Color();

    if (cloudMainInstRef.current && cloudSubInstRef.current) {
      const clouds: Array<[number, number, number, number, string]> = [
        [-26, 20, -48, 2.6, '#E8B7BF'],
        [24, 22, -50, 3.0, '#F5D99B'],
        [-44, 18, 8, 2.4, '#C77A79'],
        [44, 19, 10, 2.5, '#E8B7BF'],
        [0, 23, -54, 2.8, '#E7B38C'],
      ];
      for (let i = 0; i < clouds.length; i++) {
        const [cx, cy, cz, sc, cHex] = clouds[i];
        bd.position.set(cx, cy, cz);
        bd.rotation.set(0, 0, 0);
        bd.scale.set(2.2 * sc, 0.55 * sc, 1.0 * sc);
        bd.updateMatrix();
        cloudMainInstRef.current.setMatrixAt(i, bd.matrix);
        col.set(cHex);
        cloudMainInstRef.current.setColorAt(i, col);

        bd.position.set(cx + 1.8 * sc, cy - 0.25 * sc, cz + 0.2 * sc);
        bd.scale.set(1.4 * sc, 0.48 * sc, 0.9 * sc);
        bd.updateMatrix();
        cloudSubInstRef.current.setMatrixAt(i, bd.matrix);
      }
      cloudMainInstRef.current.instanceMatrix.needsUpdate = true;
      if (cloudMainInstRef.current.instanceColor)
        cloudMainInstRef.current.instanceColor.needsUpdate = true;
      cloudSubInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (shardInstRef.current) {
      for (let idx = 0; idx < 6; idx++) {
        const ang = (idx / 6) * Math.PI * 2;
        bd.position.set(
          Math.cos(ang) * 7.8,
          Math.sin(idx * 1.5) * 1.9,
          Math.sin(ang) * 3.2,
        );
        bd.rotation.set(idx * 0.7, idx * 0.5, 0.3);
        bd.scale.set(0.56, 0.56, 0.56);
        bd.updateMatrix();
        shardInstRef.current.setMatrixAt(idx, bd.matrix);
        col.set(idx % 2 === 0 ? '#5C4F72' : '#7C6D8E');
        shardInstRef.current.setColorAt(idx, col);
      }
      shardInstRef.current.instanceMatrix.needsUpdate = true;
      if (shardInstRef.current.instanceColor)
        shardInstRef.current.instanceColor.needsUpdate = true;
    }

    if (mountainInstRef.current) {
      const mts: Array<[number, number, number, number, number, string, number]> = [
        [-54, -4, -56, 20, 1.35, '#3E3654', 0],
        [-24, -2, -62, 26, 1.5, '#4A3F5F', 0.9],
        [10, -2, -64, 27, 1.55, '#433A59', 1.8],
        [42, -4, -56, 22, 1.35, '#4D4161', 2.7],
        [-58, -5, -12, 18, 1.15, '#39324D', 3.6],
        [58, -5, -10, 18, 1.15, '#39324D', 4.5],
        [-48, -6, 36, 17, 1.1, '#342D46', 5.4],
        [48, -6, 36, 17, 1.1, '#342D46', 6.3],
        [-36, -6, -34, 11, 0.62, '#3D504A', 0],
        [-12, -7, -38, 12, 0.62, '#3A4B48', 0.7],
        [14, -7, -37, 12, 0.62, '#3D4F49', 1.4],
        [36, -6, -33, 11, 0.62, '#41524B', 2.1],
      ];
      for (let i = 0; i < mts.length; i++) {
        const [mx, my, mz, mr, sy, mCol, ry] = mts[i];
        bd.position.set(mx, my, mz);
        bd.rotation.set(i < 8 ? 0.08 : 0, ry, i < 8 ? 0.06 : 0);
        bd.scale.set((i < 8 ? 1.4 : 1.55) * mr, sy * mr, (i < 8 ? 0.92 : 1.0) * mr);
        bd.updateMatrix();
        mountainInstRef.current.setMatrixAt(i, bd.matrix);
        col.set(mCol);
        mountainInstRef.current.setColorAt(i, col);
      }
      mountainInstRef.current.instanceMatrix.needsUpdate = true;
      if (mountainInstRef.current.instanceColor)
        mountainInstRef.current.instanceColor.needsUpdate = true;
    }

    if (houseBodyInstRef.current && houseRoofInstRef.current && houseWinInstRef.current) {
      const houses: Array<[number, number, number, number, number]> = [
        [-32, -4.5, -24, 1.0, 0.45],
        [33, -4.5, -22, 1.05, -0.45],
        [-34, -4.5, 12, 0.95, 0.45],
        [34, -4.5, 14, 0.95, -0.45],
      ];
      for (let i = 0; i < houses.length; i++) {
        const [hx, hy, hz, sc, rotY] = houses[i];
        const cs = Math.cos(rotY);
        const sn = Math.sin(rotY);
        bd.position.set(hx, hy + 1.8 * sc, hz);
        bd.rotation.set(0, rotY, 0);
        bd.scale.set(4.2 * sc, 3.6 * sc, 3.2 * sc);
        bd.updateMatrix();
        houseBodyInstRef.current.setMatrixAt(i, bd.matrix);

        bd.position.set(hx, hy + 4.1 * sc, hz);
        bd.rotation.set(0, rotY + Math.PI / 4, 0);
        bd.scale.set(3.4 * sc, 1.6 * sc, 3.4 * sc);
        bd.updateMatrix();
        houseRoofInstRef.current.setMatrixAt(i, bd.matrix);

        for (let wi = 0; wi < 2; wi++) {
          const lx = wi === 0 ? -0.8 * sc : 0.8 * sc;
          const lz = 1.64 * sc;
          bd.position.set(
            hx + lx * cs + lz * sn,
            hy + 2.0 * sc,
            hz - lx * sn + lz * cs,
          );
          bd.rotation.set(0, rotY, 0);
          bd.scale.set(0.7 * sc, 0.65 * sc, 1);
          bd.updateMatrix();
          const wIdx = i * 2 + wi;
          houseWinInstRef.current.setMatrixAt(wIdx, bd.matrix);
          col.set(wi === 0 ? '#F5D99B' : '#E7B38C');
          houseWinInstRef.current.setColorAt(wIdx, col);
        }
      }
      houseBodyInstRef.current.instanceMatrix.needsUpdate = true;
      houseRoofInstRef.current.instanceMatrix.needsUpdate = true;
      houseWinInstRef.current.instanceMatrix.needsUpdate = true;
      if (houseWinInstRef.current.instanceColor)
        houseWinInstRef.current.instanceColor.needsUpdate = true;
    }
  }, [lowQuality]);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y = t * 0.008;
    }
    if (fractureRef.current) {
      fractureRef.current.rotation.z = Math.sin(t * 0.45) * 0.04;
    }
    if (shardOrbitRef.current) {
      shardOrbitRef.current.rotation.y = t * 0.28;
    }
  });

  const isMemoryOnly = personality === 'SORROW';

  return (
    <group>
      {/* Twilight Sunset Sky Cylinder */}
      <mesh position={[0, 15, 0]}>
        <cylinderGeometry args={[76, 76, 54, 32, 1, true]} />
        <meshBasicMaterial
          map={skyTex}
          side={THREE.BackSide}
          fog={false}
          depthWrite={false}
        />
      </mesh>

      {/* Instanced Soft Layered Twilight Clouds (10 meshes -> 2 Draw Calls!) */}
      {!lowQuality && (
        <group ref={cloudsRef}>
          <instancedMesh
            ref={cloudMainInstRef}
            args={[undefined, undefined, 5]}
            frustumCulled={false}>
            <dodecahedronGeometry args={[1.5, 1]} />
            <meshBasicMaterial
              transparent
              opacity={0.32}
              fog={false}
              depthWrite={false}
            />
          </instancedMesh>
          <instancedMesh
            ref={cloudSubInstRef}
            args={[undefined, undefined, 5]}
            frustumCulled={false}>
            <dodecahedronGeometry args={[1.2, 1]} />
            <meshBasicMaterial
              color="#F5D99B"
              transparent
              opacity={0.24}
              fog={false}
              depthWrite={false}
            />
          </instancedMesh>
        </group>
      )}

      {/* Restrained Celestial Sky Fracture (Architectural glass seam & floating stone shards) */}
      <group position={[0, 14.5, -46]}>
        <group ref={fractureRef}>
          <mesh rotation={[0, 0, 0.22]}>
            <planeGeometry args={[17.5, 0.55]} />
            <meshBasicMaterial
              color={isMemoryOnly ? '#8AC9CE' : '#C77A79'}
              transparent
              opacity={0.55}
              fog={false}
              depthWrite={false}
            />
          </mesh>
          <mesh rotation={[0, 0, 0.22]} position={[0, 0, 0.1]}>
            <planeGeometry args={[11.5, 0.18]} />
            <meshBasicMaterial
              color="#F5D99B"
              transparent
              opacity={0.72}
              fog={false}
              depthWrite={false}
            />
          </mesh>
        </group>
        {!lowQuality && (
          <group ref={shardOrbitRef}>
            <instancedMesh
              ref={shardInstRef}
              args={[undefined, undefined, 6]}
              frustumCulled={false}>
              <dodecahedronGeometry args={[1, 0]} />
              <meshToonMaterial gradientMap={toon2} />
            </instancedMesh>
          </group>
        )}
      </group>

      {/* INSTANCED DISTANT MOUNTAINS & FORESTED FOOTHILLS (12 meshes -> 1 Draw Call!) */}
      <instancedMesh
        ref={mountainInstRef}
        args={[undefined, undefined, 12]}
        frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial gradientMap={toon2} />
      </instancedMesh>

      {/* INSTANCED DISTANT HILLSIDE VILLAGES (16 meshes -> 3 Draw Calls!) */}
      <instancedMesh
        ref={houseBodyInstRef}
        args={[undefined, undefined, 4]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial color="#4A455E" gradientMap={toon2} />
      </instancedMesh>
      <instancedMesh
        ref={houseRoofInstRef}
        args={[undefined, undefined, 4]}
        frustumCulled={false}>
        <coneGeometry args={[1, 1, 4]} />
        <meshToonMaterial color="#332B46" gradientMap={toon2} />
      </instancedMesh>
      <instancedMesh
        ref={houseWinInstRef}
        args={[undefined, undefined, 8]}
        frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial />
      </instancedMesh>

      {/* Sculpted Floating Mountain Islands with Miniature Blossoms, Ruins & Distant Waterfall */}
      {[
        [-32, 6.2, -16, 3.3],
        [33, 6.8, -14, 3.5],
      ].map(([ix, iy, iz, ir], idx) => (
        <group key={`isle-${idx}`} position={[ix, iy, iz]}>
          <mesh scale={[1.15, 0.85, 1.0]} rotation={[0.1, idx * 0.8, 0]}>
            <dodecahedronGeometry args={[ir * 0.9, 0]} />
            <meshToonMaterial color="#4A4760" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, ir * 0.48, 0]}>
            <cylinderGeometry args={[ir * 0.85, ir * 0.95, 0.42, 7]} />
            <meshToonMaterial color="#628E59" gradientMap={toon2} />
          </mesh>
          <mesh position={[0.4, ir * 1.15, 0]} scale={[1.2, 0.6, 1.0]}>
            <dodecahedronGeometry args={[0.95, 0]} />
            <meshToonMaterial color="#E8B7BF" gradientMap={toon2} />
          </mesh>
          <mesh position={[-0.7, ir * 0.9, 0.2]}>
            <boxGeometry args={[0.35, 0.9, 0.35]} />
            <meshToonMaterial color="#C6C4B5" gradientMap={toon2} />
          </mesh>
          {/* Decorative Cascading Distant Waterfall Stream on West Floating Crag */}
          {idx === 0 && (
            <group position={[1.15, -5.2, 1.25]}>
              <mesh>
                <planeGeometry args={[1.15, 12.8]} />
                <meshBasicMaterial
                  color="#83CBD3"
                  transparent
                  opacity={0.42}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0.2, 0.08]}>
                <planeGeometry args={[0.45, 12.2]} />
                <meshBasicMaterial
                  color="#E3EFE9"
                  transparent
                  opacity={0.48}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

// ============================================================================
// 2. HANDCRAFTED VILLAGE STOREFRONTS WITH SMOOTH ROOF OCCLUSION
// ============================================================================
export type StorefrontVariant =
  | 'TEA_HOUSE'
  | 'FLORIST'
  | 'BOOKSHOP'
  | 'CRAFT_HALL'
  | 'CAFE'
  | 'RAMEN';

export function MarketStorefront({
  position,
  rotationY = 0,
  width,
  height,
  depth,
  variant,
  title,
  subtitle,
  roofColor,
  wallColor,
  awningColor,
  signIcon,
  region = 'LANTERN_CROSSING',
  occludePlayerRef,
  paused,
}: {
  position: [number, number, number];
  rotationY?: number;
  width: number;
  height: number;
  depth: number;
  variant: StorefrontVariant;
  title: string;
  subtitle: string;
  roofColor: string;
  wallColor: string;
  awningColor: string;
  signIcon: SignIconKind;
  region?: EnvRegionId;
  occludePlayerRef?: React.MutableRefObject<THREE.Vector3>;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  const wallFadeRef = useRef<THREE.Group>(null);
  const bodyWallHeight = Math.max(2.9, height - 1.55);
  const canOcclude = Boolean(occludePlayerRef);

  // Shared camera-aware occlusion for foreground wall shell (foundation, pillars, doorway & signs remain crisp)
  useCameraOcclusion(wallFadeRef, {
    enabled: canOcclude,
    category: 'WALL',
    localBounds: {
      min: [-(width * 0.5 + 0.12), 0.45, -(depth * 0.5 + 0.12)],
      max: [width * 0.5 + 0.12, 0.34 + bodyWallHeight, depth * 0.5 + 0.12],
    },
    fadedOpacity: 0.32,
    fadeRate: 9.5,
    fadeAllMeshes: true,
    depsKey: `${width}:${bodyWallHeight}:${depth}`,
  });

  const isTall = height >= 6.4;

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider
        args={[width / 2, height / 2, depth / 2]}
        position={[0, height / 2, 0]}
      />
      <group>
        {/* Dressed Stone Foundation Plinth */}
        <StoneFoundation
          width={width + 0.28}
          depth={depth + 0.28}
          height={0.34}
          region={region}
        />

        {/* Fadeable Plaster Building Wall Shell (preserves foundation, pillars, doorway & signage!) */}
        <group ref={wallFadeRef}>
          <mesh position={[0, 0.34 + bodyWallHeight * 0.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[width, bodyWallHeight, depth]} />
            <meshToonMaterial color={wallColor} gradientMap={toon2} />
          </mesh>
        </group>

        {/* Corner Structural Timber Pillars & Horizontal Crossbeam */}
        {[
          [-width * 0.48, depth * 0.48],
          [width * 0.48, depth * 0.48],
          [-width * 0.48, -depth * 0.48],
          [width * 0.48, -depth * 0.48],
        ].map(([px, pz], idx) => (
          <TimberPillar
            key={idx}
            position={[px, 0.32, pz]}
            height={bodyWallHeight}
            radius={0.14}
          />
        ))}
        <mesh position={[0, 2.85, depth * 0.5 + 0.04]}>
          <boxGeometry args={[width + 0.14, 0.18, 0.14]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>

        {/* Ground Floor Sliding Door & Warm Mullion Windows */}
        <ArchDoorway
          position={[-width * 0.22, 0.34, depth * 0.5]}
          width={Math.min(1.45, width * 0.32)}
          height={2.1}
        />
        <FramedWindow
          position={[width * 0.2, 1.55, depth * 0.5]}
          width={Math.min(1.5, width * 0.34)}
          height={1.15}
          lit
        />

        {/* Variant-Specific Architectural Character (Distinct Storefront Identities!) */}
        {variant === 'BOOKSHOP' && (
          <>
            <group position={[width * 0.2, 1.52, depth * 0.5 + 0.14]}>
              <mesh>
                <boxGeometry args={[1.6, 2.05, 0.18]} />
                <meshToonMaterial color="#49382F" gradientMap={toon2} />
              </mesh>
              <mesh position={[0, 0, 0.1]}>
                <planeGeometry args={[1.44, 1.88]} />
                <meshBasicMaterial map={tex.bookshelf} />
              </mesh>
            </group>
            {/* Exterior Scroll Barrel beside Bookshop Entrance */}
            <group position={[-width * 0.4, 0.34, depth * 0.5 + 0.44]}>
              <mesh position={[0, 0.34, 0]} castShadow>
                <cylinderGeometry args={[0.25, 0.22, 0.68, 8]} />
                <meshToonMaterial color="#765442" gradientMap={toon2} />
              </mesh>
              {[-0.07, 0.06].map((sx, si) => (
                <mesh
                  key={si}
                  position={[sx, 0.72, si === 0 ? 0.04 : -0.04]}
                  rotation={[0.18, si, si === 0 ? 0.16 : -0.14]}>
                  <cylinderGeometry args={[0.045, 0.045, 0.42, 6]} />
                  <meshToonMaterial color="#F5E8CB" gradientMap={toon2} />
                </mesh>
              ))}
            </group>
          </>
        )}

        {variant === 'FLORIST' && (
          <>
            {/* Tiered Wooden Flower Stand */}
            <group position={[width * 0.2, 0.34, depth * 0.5 + 0.52]}>
              <mesh position={[0, 0.24, 0]} castShadow>
                <boxGeometry args={[1.9, 0.48, 0.62]} />
                <meshToonMaterial color="#A97855" gradientMap={toon2} />
              </mesh>
              <mesh position={[0, 0.58, -0.14]} castShadow>
                <boxGeometry args={[1.72, 0.22, 0.34]} />
                <meshToonMaterial color="#89674E" gradientMap={toon2} />
              </mesh>
              <FloweringBush position={[-0.52, 0.48, 0.12]} scale={0.55} blossomColor="#D78FA5" />
              <FloweringBush position={[0.02, 0.68, -0.12]} scale={0.58} blossomColor="#F1C57D" />
              <FloweringBush position={[0.56, 0.48, 0.12]} scale={0.55} blossomColor="#E8B7BF" />
            </group>
            <FlowerPlanter
              position={[-width * 0.24, 2.95, depth * 0.5 + 0.25]}
              width={1.5}
              depth={0.4}
              blooming
              blossomColor="#F1C57D"
            />
          </>
        )}

        {variant === 'CRAFT_HALL' && (
          /* Exterior Paper Lantern Display Rack */
          <group position={[width * 0.22, 0.34, depth * 0.5 + 0.48]}>
            <mesh position={[-0.75, 0.9, 0]}>
              <boxGeometry args={[0.08, 1.8, 0.08]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.75, 0.9, 0]}>
              <boxGeometry args={[0.08, 1.8, 0.08]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.72, 0]}>
              <boxGeometry args={[1.65, 0.08, 0.08]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            {[-0.45, 0, 0.45].map((lx, li) => (
              <mesh key={li} position={[lx, 1.38, 0]}>
                <boxGeometry args={[0.24, 0.32, 0.24]} />
                <meshStandardMaterial
                  color="#FFF0D7"
                  emissive={li === 1 ? '#D78FA5' : '#F1C57D'}
                  emissiveIntensity={0.85}
                />
              </mesh>
            ))}
          </group>
        )}

        {variant === 'TEA_HOUSE' && (
          /* Exterior Timber Tea Porch Counter & Teapot */
          <group position={[width * 0.22, 0.34, depth * 0.5 + 0.48]}>
            <mesh position={[0, 0.46, 0]} castShadow>
              <boxGeometry args={[1.65, 0.1, 0.62]} />
              <meshToonMaterial color="#A97855" gradientMap={toon2} />
            </mesh>
            {[-0.7, 0.7].map((lx, li) => (
              <mesh key={li} position={[lx, 0.22, 0]}>
                <boxGeometry args={[0.1, 0.44, 0.52]} />
                <meshToonMaterial color="#49382F" gradientMap={toon2} />
              </mesh>
            ))}
            <mesh position={[-0.25, 0.6, 0]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshToonMaterial color="#294B43" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.18, 0.57, 0.08]}>
              <cylinderGeometry args={[0.06, 0.05, 0.1, 8]} />
              <meshToonMaterial color="#FFF0D7" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.42, 0.57, -0.06]}>
              <cylinderGeometry args={[0.06, 0.05, 0.1, 8]} />
              <meshToonMaterial color="#FFF0D7" gradientMap={toon2} />
            </mesh>
          </group>
        )}

        {variant === 'CAFE' && (
          /* Warden Cafe Window Sill Bistro Tray & Coffee Cups */
          <group position={[width * 0.2, 0.88, depth * 0.5 + 0.22]}>
            <mesh position={[0, 0, 0]}>
              <boxGeometry args={[1.38, 0.08, 0.36]} />
              <meshToonMaterial color="#A97855" gradientMap={toon2} />
            </mesh>
            <mesh position={[-0.32, 0.1, 0]}>
              <cylinderGeometry args={[0.07, 0.06, 0.14, 8]} />
              <meshToonMaterial color="#FFF0D7" gradientMap={toon2} />
            </mesh>
            <mesh position={[0.02, 0.1, 0.04]}>
              <cylinderGeometry args={[0.07, 0.06, 0.14, 8]} />
              <meshToonMaterial color="#83CBD3" gradientMap={toon2} />
            </mesh>
          </group>
        )}

        {variant === 'RAMEN' && (
          /* Noodle Bar Hanging Noren Curtain Slats & Steaming Counter Bowls */
          <>
            <group position={[0, 2.28, depth * 0.5 + 0.92]}>
              {[-0.95, -0.32, 0.32, 0.95].map((nx, ni) => (
                <mesh key={ni} position={[nx, -0.22, 0]}>
                  <boxGeometry args={[0.52, 0.44, 0.04]} />
                  <meshToonMaterial
                    color={ni % 2 === 0 ? '#B97078' : '#34364F'}
                    gradientMap={toon2}
                  />
                </mesh>
              ))}
            </group>
            <group position={[width * 0.2, 0.88, depth * 0.5 + 0.22]}>
              <mesh>
                <boxGeometry args={[1.38, 0.08, 0.38]} />
                <meshToonMaterial color="#89674E" gradientMap={toon2} />
              </mesh>
              <mesh position={[-0.28, 0.1, 0]}>
                <cylinderGeometry args={[0.13, 0.08, 0.12, 10]} />
                <meshToonMaterial color="#C64C45" gradientMap={toon2} />
              </mesh>
              <mesh position={[0.24, 0.1, 0]}>
                <cylinderGeometry args={[0.13, 0.08, 0.12, 10]} />
                <meshToonMaterial color="#34364F" gradientMap={toon2} />
              </mesh>
            </group>
          </>
        )}

        {isTall && (
          /* Second-Story Timber Balcony + Illuminated Upper Windows */
          <group position={[0, 3.02, 0]}>
            <mesh position={[0, 0, depth * 0.5 + 0.36]} castShadow>
              <boxGeometry args={[width * 0.88, 0.14, 0.72]} />
              <meshToonMaterial map={tex.woodBeam} color="#A47C5D" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 0.55, depth * 0.5 + 0.68]}>
              <boxGeometry args={[width * 0.86, 0.08, 0.08]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
            <FramedWindow
              position={[-width * 0.22, 1.25, depth * 0.5]}
              width={1.2}
              height={1.1}
              lit
            />
            <FramedWindow
              position={[width * 0.22, 1.25, depth * 0.5]}
              width={1.2}
              height={1.1}
              lit
            />
            {variant === 'TEA_HOUSE' && (
              <DecorativeBanner
                position={[width * 0.42, 0.4, depth * 0.5 + 0.52]}
                color="#527F91"
                accentColor="#F5D99B"
                height={1.35}
                paused={paused}
              />
            )}
            {variant === 'CRAFT_HALL' && (
              <DecorativeBanner
                position={[-width * 0.42, 0.4, depth * 0.5 + 0.52]}
                color="#C77A79"
                accentColor="#F5D99B"
                height={1.35}
                paused={paused}
              />
            )}
          </group>
        )}

        {/* Angled Striped Fabric Shop Awning (camera-aware cutaway fading) */}
        <ShopAwning
          position={[0, 2.62, depth * 0.5 + 0.05]}
          width={width * 0.84}
          depth={1.08}
          color={awningColor}
          stripeColor="#F5E8CB"
          enableOcclusion={canOcclude}
        />

        {/* Crisp Pixel-Art Mounted Shop Signboard */}
        <SignpostPlaque
          position={[0, 3.16, depth * 0.5 + 0.22]}
          title={title}
          subtitle={subtitle}
          accentHex="#F5D99B"
          iconKind={signIcon}
          width={Math.min(2.45, width * 0.54)}
          height={0.74}
        />

        {/* Swaying Paper Lanterns Flanking Entrance */}
        <HangingLantern
          position={[-width * 0.36, 2.48, depth * 0.5 + 0.78]}
          lit
          paused={paused}
          phase={position[0] * 0.3}
        />
        <HangingLantern
          position={[width * 0.36, 2.48, depth * 0.5 + 0.78]}
          lit
          paused={paused}
          phase={position[0] * 0.3 + 1.5}
        />

        {/* Layered Overlapping Ceramic Tiled Roof (Shared Camera-Aware Occlusion!) */}
        <TiledRoof
          width={width}
          depth={depth}
          height={isTall ? 1.8 : 1.35}
          position={[0, 0.34 + bodyWallHeight, 0]}
          roofColor={roofColor}
          trimColor="#E2DCCD"
          finialColor="#F5D99B"
          enableOcclusion={canOcclude}
        />
      </group>
    </RigidBody>
  );
}

// ============================================================================
// 3. ARTISAN MARKET STALL (Replaces Neon Vending Machines!)
// ============================================================================
export function ArtisanMarketStall({
  position,
  rotationY = 0,
  awningColor = '#527F91',
  highlightReady = false,
  region = 'LANTERN_CROSSING',
  paused,
}: {
  position: [number, number, number];
  rotationY?: number;
  awningColor?: string;
  highlightReady?: boolean;
  region?: EnvRegionId;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[0.82, 0.9, 0.48]} position={[0, 0.9, 0]} />
      <group>
      {/* Wooden Counter Base */}
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.96, 0.86]} />
        <meshToonMaterial map={tex.woodBeam} color="#A47C5D" gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 0.99, 0.04]} castShadow>
        <boxGeometry args={[1.68, 0.09, 0.98]} />
        <meshToonMaterial color="#D1B396" gradientMap={toon2} />
      </mesh>
      {/* 4 Canopy Posts */}
      {[
        [-0.72, -0.36],
        [0.72, -0.36],
        [-0.72, 0.36],
        [0.72, 0.36],
      ].map(([px, pz], i) => (
        <mesh key={i} position={[px, 1.55, pz]} castShadow>
          <boxGeometry args={[0.09, 1.25, 0.09]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
      ))}
      {/* Angled Cloth Canopy */}
      <mesh position={[0, 2.22, 0.06]} rotation={[0.18, 0, 0]} castShadow>
        <boxGeometry args={[1.82, 0.1, 1.24]} />
        <meshToonMaterial color={awningColor} gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 2.08, 0.65]}>
        <boxGeometry args={[1.82, 0.12, 0.05]} />
        <meshToonMaterial color="#F5E8CB" gradientMap={toon2} />
      </mesh>
      {/* Brass Espresso / Tea Kettle & Ceramic Cups on Counter */}
      <mesh position={[-0.3, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.2, 0.36, 10]} />
        <meshStandardMaterial
          color={highlightReady ? '#F5D99B' : '#A47C5D'}
          emissive={highlightReady ? '#527F91' : '#000000'}
          emissiveIntensity={highlightReady ? 0.45 : 0}
          metalness={0.6}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0.25, 1.09, 0.12]}>
        <cylinderGeometry args={[0.07, 0.06, 0.12, 8]} />
        <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
      </mesh>
      <mesh position={[0.45, 1.09, -0.08]}>
        <cylinderGeometry args={[0.07, 0.06, 0.12, 8]} />
        <meshToonMaterial color="#E2DCCD" gradientMap={toon2} />
      </mesh>
      <HangingLantern position={[0.68, 2.1, 0.56]} lit paused={paused} phase={1.1} />
      </group>
    </RigidBody>
  );
}

// ============================================================================
// 4. ARRIVAL GATE (South Village Entrance [0, 0, 21.8])
// ============================================================================
export function ArrivalEntranceGate({
  region = 'LANTERN_CROSSING',
  paused,
}: {
  region?: EnvRegionId;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  const beamRef = useRef<THREE.Group>(null);
  useCameraOcclusion(beamRef, {
    enabled: true,
    category: 'ROOF',
    localBounds: {
      min: [-4.2, 2.8, -0.6],
      max: [4.2, 3.9, 0.6],
    },
    fadedOpacity: 0.22,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });
  return (
    <group position={[0, 0, 21.8]}>
      {/* Flanking Carved Stone Piers */}
      {[-3.6, 3.6].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 1.1, 1.1]} />
            <meshToonMaterial map={tex.stoneWall} color="#C4C6BE" gradientMap={toon2} />
          </mesh>
          <TimberPillar position={[0, 1.1, 0]} height={2.5} radius={0.18} />
        </group>
      ))}
      {/* Overhead Timber Crossbeam & Shingled Gate Roof (camera-aware cutaway occlusion) */}
      <group ref={beamRef}>
        <mesh position={[0, 3.55, 0]} castShadow>
          <boxGeometry args={[8.2, 0.34, 0.65]} />
          <meshToonMaterial color="#49382F" gradientMap={toon2} />
        </mesh>
        <HangingLantern position={[-2.2, 3.45, 0.45]} lit paused={paused} phase={0.4} />
        <HangingLantern position={[2.2, 3.45, 0.45]} lit paused={paused} phase={2.1} />
      </group>
      <TiledRoof
        width={8.0}
        depth={1.85}
        height={0.95}
        position={[0, 3.72, 0]}
        roofColor="#46566E"
        trimColor="#E2DCCD"
        finialColor="#F5D99B"
        enableOcclusion
      />
      <StoneGardenLantern position={[-4.8, 0, -0.6]} lit scale={0.9} />
      <StoneGardenLantern position={[4.8, 0, -0.6]} lit scale={0.9} />
      <FloweringBush position={[-5.4, 0, 0.6]} scale={0.95} blossomColor="#E8B7BF" />
      <FloweringBush position={[5.4, 0, 0.6]} scale={0.95} blossomColor="#F6D8B5" />
    </group>
  );
}

// ============================================================================
// 5. CANAL DISTRICT: STONE RETAINING WALLS, LOTUSES, LANTERN BOATS & BRIDGES
// ============================================================================
export function CanalWaterwayAndBridges({
  region = 'LANTERN_CROSSING',
  showMemoryRealm,
  lowQuality,
  paused,
}: {
  region?: EnvRegionId;
  showMemoryRealm: boolean;
  lowQuality: boolean;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  const canalWaterTex = useAnimatedWaterTexture(region, 12, 1.2);
  const boatsRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    canalWaterTex.offset.x = t * 0.055;
    canalWaterTex.offset.y = Math.sin(t * 0.45) * 0.02;
    if (boatsRef.current) {
      const boats = boatsRef.current.children;
      for (let i = 0; i < boats.length; i++) {
        const boat = boats[i];
        boat.position.y = 0.075 + Math.sin(t * 2.0 + i * 1.4) * 0.02;
        boat.rotation.y = Math.sin(t * 0.8 + i) * 0.14;
      }
    }
  });

  const diag = useDiagnosticRender();
  const bridgePlanks = 8;
  const plankInstRef = useRef<THREE.InstancedMesh>(null);
  const bollardInstRef = useRef<THREE.InstancedMesh>(null);
  const shoreReedInstRef = useRef<THREE.InstancedMesh>(null);
  const lotusPadInstRef = useRef<THREE.InstancedMesh>(null);
  const lotusBudInstRef = useRef<THREE.InstancedMesh>(null);
  const westStepInstRef = useRef<THREE.InstancedMesh>(null);

  const canalShoreBoulders = useMemo(
    () =>
      [-15.5, -11.8, -6.2, 6.0, 14.8, 18.2].map((sx, i) => ({
        pos: [sx, 0.04, i % 2 === 0 ? -1.42 : 1.42] as const,
        scale: 0.62,
        rotationY: i * 1.1,
      })),
    [],
  );

  useEffect(() => {
    const pm = plankInstRef.current;
    const col = new THREE.Color();
    if (pm) {
      for (let i = 0; i < bridgePlanks; i++) {
        const u = i / (bridgePlanks - 1) - 0.5;
        const archY = 0.08 + Math.cos(u * Math.PI) * 0.2;
        const pz = u * 3.7;
        const tilt = Math.sin(u * Math.PI) * 0.14;
        wallDummy.position.set(0, archY, pz);
        wallDummy.rotation.set(tilt, 0, 0);
        wallDummy.scale.set(5.4, 0.09, 0.46);
        wallDummy.updateMatrix();
        pm.setMatrixAt(i, wallDummy.matrix);
        col.set(i % 2 === 0 ? '#A97855' : '#8E6448');
        pm.setColorAt(i, col);
      }
      pm.instanceMatrix.needsUpdate = true;
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
      pm.computeBoundingSphere();
    }

    const bm = bollardInstRef.current;
    if (bm) {
      const bollards = [-14.2, -6.8, 6.8, 15.2];
      for (let i = 0; i < bollards.length; i++) {
        wallDummy.position.set(bollards[i], 0.28, i % 2 === 0 ? -1.68 : 1.68);
        wallDummy.rotation.set(0, 0, 0);
        wallDummy.scale.set(1, 1, 1);
        wallDummy.updateMatrix();
        bm.setMatrixAt(i, wallDummy.matrix);
      }
      bm.instanceMatrix.needsUpdate = true;
      bm.computeBoundingSphere();
    }

    const rm = shoreReedInstRef.current;
    if (rm) {
      const shores = [-15.5, -11.8, -6.2, 6.0, 14.8, 18.2];
      for (let i = 0; i < shores.length; i++) {
        const sz = i % 2 === 0 ? -1.42 : 1.42;
        wallDummy.position.set(shores[i] + 0.16, 0.28, sz);
        wallDummy.rotation.set(0.1, 0, 0.12);
        wallDummy.scale.set(1, 1, 1);
        wallDummy.updateMatrix();
        rm.setMatrixAt(i, wallDummy.matrix);
      }
      rm.instanceMatrix.needsUpdate = true;
      rm.computeBoundingSphere();
    }

    const lp = lotusPadInstRef.current;
    const lb = lotusBudInstRef.current;
    if (lp && lb) {
      const lotuses = [-13.5, -7.8, 4.4, 7.6, 16.5];
      for (let i = 0; i < lotuses.length; i++) {
        const lz = i % 2 === 0 ? 0.55 : -0.58;
        wallDummy.position.set(lotuses[i], 0.055, lz);
        wallDummy.rotation.set(-Math.PI / 2, 0, i * 1.2);
        wallDummy.scale.set(1, 1, 1);
        wallDummy.updateMatrix();
        lp.setMatrixAt(i, wallDummy.matrix);

        wallDummy.position.set(lotuses[i], 0.105, lz);
        wallDummy.rotation.set(0, 0, 0);
        wallDummy.scale.set(1, 1, 1);
        wallDummy.updateMatrix();
        lb.setMatrixAt(i, wallDummy.matrix);
        col.set(i % 2 === 0 ? '#E8B7BF' : '#FFF1D6');
        lb.setColorAt(i, col);
      }
      lp.instanceMatrix.needsUpdate = true;
      lp.computeBoundingSphere();
      lb.instanceMatrix.needsUpdate = true;
      if (lb.instanceColor) lb.instanceColor.needsUpdate = true;
      lb.computeBoundingSphere();
    }

    const ws = westStepInstRef.current;
    if (ws) {
      const steps = [-1.1, 0, 1.1];
      for (let i = 0; i < steps.length; i++) {
        wallDummy.position.set(
          -10.5 + (i % 2 === 0 ? -0.15 : 0.15),
          0.08,
          steps[i],
        );
        wallDummy.rotation.set(0, i * 0.6, 0);
        wallDummy.scale.set(1, 1, 1);
        wallDummy.updateMatrix();
        ws.setMatrixAt(i, wallDummy.matrix);
      }
      ws.instanceMatrix.needsUpdate = true;
      ws.computeBoundingSphere();
    }
  }, []);

  return (
    <group position={[0, 0, 7]}>
      {/* Physical Canal Water Barriers (keeps Kael & physics bodies on valid bridges & stepping stones!) */}
      <RigidBody type="fixed" colliders={false}>
        {/* Far West Water [-24.5 .. -12.0] */}
        <CuboidCollider args={[6.25, 1.2, 1.55]} position={[-18.25, 1.0, 0]} />
        {/* West-Central Water [-9.0 .. -2.7] */}
        <CuboidCollider args={[3.15, 1.2, 1.55]} position={[-5.85, 1.0, 0]} />
        {/* East-Central Water [2.7 .. 8.8] */}
        <CuboidCollider args={[3.05, 1.2, 1.55]} position={[5.75, 1.0, 0]} />
        {/* Far East Water [12.2 .. 24.5] */}
        <CuboidCollider args={[6.15, 1.2, 1.55]} position={[18.35, 1.0, 0]} />
      </RigidBody>

      {/* Recessed Deep Twilight Water Bed */}
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[46, 3.3]} />
        <meshBasicMaterial color="#233E4E" />
      </mesh>
      {/* Independent Animated Twilight Canal Water Surface */}
      <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[46, 3.2]} />
        <meshStandardMaterial
          map={canalWaterTex}
          color="#FFFFFF"
          transparent
          opacity={0.92}
          roughness={0.22}
          metalness={0.14}
        />
      </mesh>
      {/* Shallow Turquoise Shoreline Highlight Bands & Timber Mooring Posts */}
      {[-1.42, 1.42].map((sz, si) => (
        <mesh
          key={`shallow-${si}`}
          position={[0, 0.04, sz]}
          rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[46, 0.34]} />
          <meshBasicMaterial
            color="#83CBD3"
            transparent
            opacity={0.22}
            depthWrite={false}
          />
        </mesh>
      ))}
      <instancedMesh
        ref={bollardInstRef}
        args={[undefined, undefined, 4]}
        castShadow={!lowQuality}>
        <cylinderGeometry args={[0.09, 0.11, 0.56, 7]} />
        <meshToonMaterial color="#593F2E" gradientMap={toon2} />
      </instancedMesh>

      {/* Dressed Stone Canal Retaining Walls & Coping Curbs */}
      {[-1.72, 1.72].map((cz, i) => (
        <group key={`wall-${i}`} position={[0, 0, cz]}>
          <mesh position={[0, 0.08, 0]} receiveShadow={!lowQuality}>
            <boxGeometry args={[46, 0.18, 0.36]} />
            <meshToonMaterial map={tex.stoneWall} color="#BDBFB6" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[46, 0.05, 0.42]} />
            <meshToonMaterial color="#C9C8B8" gradientMap={toon2} />
          </mesh>
        </group>
      ))}

      {/* Instanced Shoreline Mossy Boulders, Reeds & Blooming Lotus Pads (27 meshes -> 5 draw calls!) */}
      <MossyBoulderBatch items={canalShoreBoulders} />
      {!diag.hideDecor && (
        <>
          <instancedMesh ref={shoreReedInstRef} args={[undefined, undefined, 6]}>
            <cylinderGeometry args={[0.02, 0.03, 0.62, 5]} />
            <meshToonMaterial color="#547A52" gradientMap={toon2} />
          </instancedMesh>
          <instancedMesh ref={lotusPadInstRef} args={[undefined, undefined, 5]}>
            <circleGeometry args={[0.3, 12, 0.3, Math.PI * 1.85]} />
            <meshToonMaterial color="#547A52" gradientMap={toon2} />
          </instancedMesh>
          <instancedMesh ref={lotusBudInstRef} args={[undefined, undefined, 5]}>
            <dodecahedronGeometry args={[0.1, 0]} />
            <meshToonMaterial gradientMap={toon2} />
          </instancedMesh>
        </>
      )}

      {/* Authentic Floating Paper Boat Lanterns (Wooden raft + framed warm paper lantern) */}
      <group ref={boatsRef}>
        {[-12.2, -5.8, 5.2, 13.8].map((lx, i) => (
          <group key={i} position={[lx, 0.075, i % 2 === 0 ? 0.42 : -0.42]}>
            <mesh>
              <boxGeometry args={[0.42, 0.06, 0.34]} />
              <meshToonMaterial color="#765442" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 0.15, 0]}>
              <boxGeometry args={[0.24, 0.22, 0.24]} />
              <meshStandardMaterial
                color="#FFF1D6"
                emissive="#F5D99B"
                emissiveIntensity={0.95}
              />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.28, 0.04, 0.28]} />
              <meshToonMaterial color="#49382F" gradientMap={toon2} />
            </mesh>
          </group>
        ))}
      </group>

      {/* CELESTIAL BRIDGE — Iconic Carved Stone Abutments, Arched Timber Deck, Gilded Lantern Arches & Canal Shimmer */}
      <group position={[0, 0, 0]}>
        {/* Carved Stone Bridge Abutments */}
        {[-1.98, 1.98].map((az, ai) => (
          <mesh key={`abut-${ai}`} position={[0, 0.07, az]} receiveShadow={!lowQuality}>
            <boxGeometry args={[6.1, 0.14, 0.55]} />
            <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={toon2} />
          </mesh>
        ))}
        {/* Soft Warm Golden Lantern Reflection Bands Shimmering on Water Under Bridge */}
        {[-2.8, 2.8].map((rx, ri) => (
          <mesh key={`bref-${ri}`} position={[rx, 0.042, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.1, 2.5]} />
            <meshBasicMaterial
              color="#F1C57D"
              transparent
              opacity={0.22}
              depthWrite={false}
            />
          </mesh>
        ))}
        <instancedMesh
          ref={plankInstRef}
          args={[undefined, undefined, bridgePlanks]}
          receiveShadow={!lowQuality}>
          <boxGeometry args={[1, 1, 1]} />
          <meshToonMaterial gradientMap={toon2} />
        </instancedMesh>
        {/* Carved Vermilion-Timber Railings, Ancient Crest Ornaments & Swaying Bridge Lantern Posts */}
        {[-2.58, 2.58].map((rx, i) => (
          <group key={i} position={[rx, 0.54, 0]}>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.15, 0.11, 4.1]} />
              <meshToonMaterial color="#9C4946" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, -0.14, 0]}>
              <boxGeometry args={[0.1, 0.08, 3.95]} />
              <meshToonMaterial color="#765442" gradientMap={toon2} />
            </mesh>
            {/* Central Celestial Diamond Ornament on Bridge Railing */}
            <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 4, 0, 0]}>
              <boxGeometry args={[0.17, 0.22, 0.22]} />
              <meshStandardMaterial color="#F1C57D" metalness={0.55} roughness={0.32} />
            </mesh>
            {[-1.88, 0, 1.88].map((rz, j) => (
              <group key={j} position={[0, -0.1, rz]}>
                <mesh castShadow={!lowQuality}>
                  <boxGeometry args={[0.17, j === 1 ? 1.15 : 0.72, 0.17]} />
                  <meshToonMaterial color="#7D3B38" gradientMap={toon2} />
                </mesh>
                <mesh position={[0, j === 1 ? 0.6 : 0.39, 0]}>
                  <boxGeometry args={[0.22, 0.08, 0.22]} />
                  <meshStandardMaterial color="#F1C57D" metalness={0.6} roughness={0.32} />
                </mesh>
                {/* Twin Mid-Bridge Hanging Warm Lanterns */}
                {j === 1 && (
                  <group position={[i === 0 ? -0.26 : 0.26, 0.56, 0]}>
                    <mesh position={[i === 0 ? 0.12 : -0.12, 0, 0]}>
                      <boxGeometry args={[0.32, 0.06, 0.06]} />
                      <meshToonMaterial color="#49382F" gradientMap={toon2} />
                    </mesh>
                    <HangingLantern
                      position={[0, 0, 0]}
                      lit
                      paused={paused}
                      phase={i * 1.4 + 0.5}
                    />
                  </group>
                )}
              </group>
            ))}
          </group>
        ))}
      </group>

      {/* WEST STEPPING-STONE CANAL CROSSING (x = -10.5, 3 meshes -> 1 InstancedMesh) */}
      <instancedMesh
        ref={westStepInstRef}
        args={[undefined, undefined, 3]}
        receiveShadow={!lowQuality}>
        <cylinderGeometry args={[0.68, 0.78, 0.16, 7]} />
        <meshToonMaterial color="#A4A79D" gradientMap={toon2} />
      </instancedMesh>

      {/* FRACTURED REALITY: MEMORY REALM SPECTRAL BRIDGE (x = +10.5, preserves exact location!) */}
      <group position={[10.5, 0, 0]}>
        {showMemoryRealm ? (
          <>
            {[-1.4, -0.7, 0, 0.7, 1.4].map((pz, i) => (
              <mesh key={i} position={[0, 0.12 + (1 - Math.abs(pz) / 2.2) * 0.09, pz]}>
                <boxGeometry args={[3.4, 0.09, 0.56]} />
                <meshStandardMaterial
                  color="#9BD8DD"
                  emissive="#527F91"
                  emissiveIntensity={0.95}
                  transparent
                  opacity={0.82}
                />
              </mesh>
            ))}
            {[-1.62, 1.62].map((rx, i) => (
              <mesh key={i} position={[rx, 0.48, 0]}>
                <boxGeometry args={[0.1, 0.1, 3.8]} />
                <meshStandardMaterial
                  color="#E3EFE9"
                  emissive="#8AC9CE"
                  emissiveIntensity={0.8}
                  transparent
                  opacity={0.78}
                />
              </mesh>
            ))}
          </>
        ) : (
          <group>
            {[-1.2, 0, 1.2].map((pz, i) => (
              <mesh
                key={`ghost-plank-${i}`}
                position={[0, 0.08, pz]}
                rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.8, 0.42]} />
                <meshBasicMaterial
                  color="#72C6DE"
                  transparent
                  opacity={0.18}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

// ============================================================================
// 6. MONUMENTAL CELESTIAL SANCTUARY COURTYARD ([0, 0, -6])
// ============================================================================
export function CelestialSanctuaryCourtyard({
  personality,
  bossActive,
  lowQuality,
  paused,
  children,
}: {
  personality: Personality;
  bossActive: boolean;
  lowQuality: boolean;
  paused: boolean;
  children?: React.ReactNode;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('CELESTIAL_SANCTUARY'), []);
  const shardRef = useRef<THREE.Group>(null);

  useFrame(({clock}) => {
    if (paused || !shardRef.current) return;
    const t = clock.getElapsedTime();
    shardRef.current.rotation.y = t * 0.35;
    shardRef.current.position.y = 4.9 + Math.sin(t * 1.4) * 0.12;
  });

  const ringColor = bossActive
    ? '#C64C45'
    : personality === 'SORROW'
      ? '#83BCCB'
      : personality === 'CONVERGENCE'
        ? '#E6C98B'
        : '#8274A7';

  return (
    <group position={[0, 0, -6]}>
      {/* Monumental Pale Marble & Ancient Slate Celestial Sanctuary Dais (top at y=0.024 so shadows & telegraphs stay crisp above!) */}
      <mesh position={[0, 0.012, 0]} receiveShadow={!lowQuality}>
        <cylinderGeometry args={[9.6, 10.0, 0.024, 36]} />
        <meshToonMaterial
          map={tex.plazaStone}
          color="#FFFFFF"
          gradientMap={toon2}
          polygonOffset
          polygonOffsetFactor={1}
          polygonOffsetUnits={1}
        />
      </mesh>
      {/* Restrained Celestial Inlay Ring */}
      <mesh
        position={[0, 0.032, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}>
        <ringGeometry args={[8.55, 8.95, 36]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={0.68}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>

      {/* MONUMENTAL CELESTIAL SHRINE GATEWAY (North edge z = -7.2, preserves ±3.2 colliders!) */}
      <group position={[0, 0, -7.2]}>
        {[-3.2, 3.2].map((px, i) => (
          <RigidBody key={i} type="fixed" position={[px, 0, 0]} colliders={false}>
            <CuboidCollider args={[0.45, 2.2, 0.45]} position={[0, 2.2, 0]} />
            {/* Carved Stone Base Plinth */}
            <mesh position={[0, 0.42, 0]} castShadow={!lowQuality} receiveShadow>
              <boxGeometry args={[1.05, 0.84, 1.05]} />
              <meshToonMaterial map={tex.stoneWall} color="#A4A79D" gradientMap={toon2} />
            </mesh>
            {/* Vermilion Timber Pillar */}
            <mesh position={[0, 2.35, 0]} castShadow={!lowQuality}>
              <cylinderGeometry args={[0.26, 0.32, 3.4, 10]} />
              <meshToonMaterial color="#8F4340" gradientMap={toon2} />
            </mesh>
            {/* Gold Collar Ring */}
            <mesh position={[0, 3.72, 0]}>
              <cylinderGeometry args={[0.35, 0.35, 0.16, 10]} />
              <meshStandardMaterial color="#F5D99B" metalness={0.55} roughness={0.35} />
            </mesh>
          </RigidBody>
        ))}

        {/* Layered Double-Tiered Shrine Arch & Tiled Crest */}
        <mesh position={[0, 3.65, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[7.4, 0.28, 0.46]} />
          <meshToonMaterial color="#6D3432" gradientMap={toon2} />
        </mesh>
        <mesh position={[0, 4.32, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[8.6, 0.36, 0.72]} />
          <meshToonMaterial color="#8F4340" gradientMap={toon2} />
        </mesh>
        <TiledRoof
          width={8.4}
          depth={1.45}
          height={0.78}
          position={[0, 4.5, 0]}
          roofColor="#332B46"
          trimColor="#E2DCCD"
          finialColor="#F5D99B"
          castShadow={!lowQuality}
        />
        {/* Golden Sanctuary Crest Plaque */}
        <mesh position={[0, 4.02, 0.32]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.42, 0.42, 0.12]} />
          <meshStandardMaterial color="#F5D99B" metalness={0.6} roughness={0.32} />
        </mesh>

        {/* Subtle Orbiting Carved Stone Fragments */}
        {!lowQuality && (
          <group ref={shardRef} position={[0, 4.9, 0]}>
            {[0, 1, 2, 3].map((si) => {
              const a = (si / 4) * Math.PI * 2 + 0.5;
              return (
                <mesh
                  key={si}
                  position={[Math.cos(a) * 3.8, si % 2 === 0 ? 0.3 : -0.1, Math.sin(a) * 1.1]}
                  rotation={[si, si * 0.5, 0.3]}>
                  <dodecahedronGeometry args={[0.22, 0]} />
                  <meshToonMaterial color="#A4A79D" gradientMap={toon2} />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* Four Corner Carved Sanctuary Lantern Pillars (Exact existing collider locations!) */}
      {[
        [-8.2, -5.2],
        [8.2, -5.2],
        [-8.5, 4.8],
        [8.5, 4.8],
      ].map(([px, pz], idx) => (
        <RigidBody
          key={`sp-${idx}`}
          type="fixed"
          position={[px, 0, pz]}
          colliders={false}>
          <CuboidCollider args={[0.5, 1.4, 0.5]} position={[0, 1.4, 0]} />
          <HavenLantern position={[0, 0, 0]} lit scale={1.02} sway paused={paused} />
        </RigidBody>
      ))}

      {/* Decorative Ancient Celestial Obelisks & Curved Marble Balustrade Arcs Framing Seraph Courtyard */}
      {[
        [-10.2, -1.2],
        [10.2, -1.2],
      ].map(([ox, oz], oi) => (
        <group key={`obelisk-${oi}`} position={[ox, 0, oz]}>
          <ContactShadow radius={0.95} opacity={0.48} />
          <mesh position={[0, 0.25, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[0.92, 0.5, 0.92]} />
            <meshToonMaterial color="#647486" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 1.35, 0]} castShadow={!lowQuality}>
            <cylinderGeometry args={[0.24, 0.36, 1.75, 4]} />
            <meshToonMaterial color="#B8BCC6" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 2.26, 0]}>
            <boxGeometry args={[0.42, 0.1, 0.42]} />
            <meshStandardMaterial color="#E6C98B" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.66, 0]}>
            <octahedronGeometry args={[0.2, 0]} />
            <meshStandardMaterial
              color="#83CBD3"
              emissive="#82759F"
              emissiveIntensity={0.9}
            />
          </mesh>
        </group>
      ))}
      {/* Twin Ancient Gold-Trimmed Sanctuary Steps & Low Balustrade Curbs */}
      <mesh position={[0, 0.055, 9.65]} receiveShadow={!lowQuality}>
        <boxGeometry args={[5.8, 0.11, 0.95]} />
        <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={toon2} />
      </mesh>
      {[-5.6, 5.6].map((bx, bi) => (
        <group
          key={`bal-${bi}`}
          position={[bx, 0, -6.95]}
          rotation={[0, bi === 0 ? 0.24 : -0.24, 0]}>
          <mesh position={[0, 0.32, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[3.4, 0.64, 0.32]} />
            <meshToonMaterial map={tex.stoneWall} color="#B8BCC6" gradientMap={toon2} />
          </mesh>
          <mesh position={[0, 0.66, 0]}>
            <boxGeometry args={[3.52, 0.08, 0.4]} />
            <meshStandardMaterial color="#E6C98B" metalness={0.5} roughness={0.38} />
          </mesh>
        </group>
      ))}

      {children}
    </group>
  );
}

// ============================================================================
// 6B. CELESTIAL WILDLANDS HERO LANDMARKS (OVERDRIVE PART 2)
// ============================================================================

/** 1. BLOSSOM ARCH — Natural Flowering Timber & Stone Arch Framing Blossom Grove */
export function BlossomArchLandmark({
  position = [-14.2, 0, 20.6],
  rotationY = 0.18,
  lowQuality,
  paused,
}: {
  position?: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
  paused: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('LANTERN_CROSSING'), []);
  const crownRef = useRef<THREE.Group>(null);
  useCameraOcclusion(crownRef, {
    enabled: true,
    category: 'FOLIAGE',
    localBounds: {
      min: [-2.8, 2.2, -1.0],
      max: [2.8, 4.5, 1.0],
    },
    fadedOpacity: 0.24,
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {[-2.35, 2.35].map((px, i) => (
        <group key={i} position={[px, 0, 0]}>
          <ContactShadow radius={0.85} opacity={0.48} />
          <mesh position={[0, 0.36, 0]} castShadow={!lowQuality}>
            <cylinderGeometry args={[0.42, 0.56, 0.72, 7]} />
            <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={envRamp} />
          </mesh>
          {/* Gently Curved Organic Timber Arch Trunk */}
          <mesh
            position={[i === 0 ? 0.18 : -0.18, 1.85, 0]}
            rotation={[0, 0, i === 0 ? -0.18 : 0.18]}
            castShadow={!lowQuality}>
            <cylinderGeometry args={[0.16, 0.26, 2.55, 7]} />
            <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
          </mesh>
          <FloweringBush
            position={[i === 0 ? -0.68 : 0.68, 0, 0.42]}
            scale={0.88}
            blossomColor="#D78FA5"
          />
          <FernCluster position={[i === 0 ? 0.52 : -0.52, 0, 0.45]} scale={0.95} />
        </group>
      ))}
      {/* Overhead Woven Blossom Arch Crown (Camera-Aware Cutaway Occlusion!) */}
      <group ref={crownRef}>
        <mesh position={[0, 3.12, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[4.85, 0.24, 0.34]} />
          <meshToonMaterial color="#594236" gradientMap={envRamp} />
        </mesh>
        {[
          [-1.85, 3.45, 0.15, 0.75, '#D78FA5'],
          [-0.7, 3.72, -0.08, 0.92, '#E8B7BF'],
          [0.55, 3.75, 0.1, 0.88, '#F7EBD7'],
          [1.75, 3.48, -0.12, 0.78, '#D78FA5'],
          [0, 3.42, 0.26, 0.68, '#628E59'],
        ].map(([bx, by, bz, sc, col], bi) => (
          <mesh
            key={`ba-${bi}`}
            position={[bx as number, by as number, bz as number]}
            scale={[1.25, 0.62, 0.92]}
            rotation={[0, bi * 0.7, 0]}
            castShadow={!lowQuality}>
            <icosahedronGeometry args={[sc as number, 1]} />
            <meshToonMaterial color={col as string} gradientMap={envRamp} />
          </mesh>
        ))}
      </group>
      <HangingLantern position={[-1.25, 3.05, 0.22]} lit paused={paused} phase={0.4} />
      <HangingLantern position={[1.25, 3.05, 0.22]} lit paused={paused} phase={2.0} />
    </group>
  );
}

/** 2. FORGOTTEN BELL — Ancient Moss & Flower-Draped Belfry Pavilion ([-16.2, 0, -6.4]) */
export function ForgottenBellLandmark({
  position = [-16.2, 0, -6.4],
  rotationY = 0.42,
  lowQuality,
  paused,
}: {
  position?: [number, number, number];
  rotationY?: number;
  lowQuality: boolean;
  paused: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const bellRef = useRef<THREE.Group>(null);
  useEnvBatchAnimation(bellRef, {
    enabled: !paused,
    kind: 'LANTERN_SWAY',
    phase: 0,
    amp: 0.065,
    speed: 1.15,
    posX: position[0],
    posZ: position[2],
  });

  return (
    <RigidBody
      type="fixed"
      position={position}
      rotation={[0, rotationY, 0]}
      colliders={false}>
      <CuboidCollider args={[1.65, 2.2, 1.65]} position={[0, 2.2, 0]} />
      <group>
        <ContactShadow radius={2.15} opacity={0.5} />
        <StoneFoundation width={3.2} depth={3.2} height={0.42} region="LANTERN_CROSSING" />
        {/* Four Weathered Timber Belfry Pillars */}
        {[
          [-1.22, -1.22],
          [1.22, -1.22],
          [-1.22, 1.22],
          [1.22, 1.22],
        ].map(([px, pz], i) => (
          <TimberPillar
            key={i}
            position={[px, 0.42, pz]}
            height={2.85}
            radius={0.13}
            woodColor="#765442"
          />
        ))}
        {/* Swaying Ancient Verdigris-Bronze Temple Bell */}
        <group ref={bellRef} position={[0, 3.05, 0]}>
          <mesh position={[0, -0.35, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.72, 6]} />
            <meshToonMaterial color="#49382F" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0, -1.08, 0]} castShadow={!lowQuality}>
            <cylinderGeometry args={[0.36, 0.56, 1.05, 12]} />
            <meshStandardMaterial color="#4B6E62" metalness={0.52} roughness={0.44} />
          </mesh>
          <mesh position={[0, -1.52, 0]}>
            <torusGeometry args={[0.56, 0.055, 6, 16]} />
            <meshStandardMaterial color="#F1C57D" metalness={0.62} roughness={0.35} />
          </mesh>
          <mesh position={[0, -0.96, 0]}>
            <torusGeometry args={[0.42, 0.035, 6, 16]} />
            <meshStandardMaterial color="#F1C57D" metalness={0.6} roughness={0.35} />
          </mesh>
        </group>

        {/* Moss-Trimmed Tiled Belfry Roof (Camera-Aware Cutaway Occlusion) */}
        <TiledRoof
          width={3.5}
          depth={3.5}
          height={1.35}
          position={[0, 3.22, 0]}
          roofColor="#3D524A"
          trimColor="#F7EBD7"
          finialColor="#F1C57D"
          castShadow={!lowQuality}
          enableOcclusion
        />
        {/* Mossy Stones, Ferns & Blooming Rose Shrubs Creeping Over the Plinth */}
        <MossyBoulder position={[-1.72, 0, 1.35]} scale={0.78} />
        <FloweringBush position={[1.68, 0, 1.25]} scale={0.82} blossomColor="#D78FA5" />
        <FernCluster position={[-1.45, 0, -1.55]} scale={1.1} />
        <StoneGardenLantern position={[1.95, 0, -1.15]} lit scale={0.85} />
      </group>
    </RigidBody>
  );
}

/** 3. SPIRIT POND — Natural Multi-Lobe Pool with Lotuses & Shimmering Reflections ([15.8, 0, -6.2]) */
export function SpiritPondLandmark({
  position = [15.8, 0, -6.2],
  lowQuality,
  paused,
}: {
  position?: [number, number, number];
  lowQuality: boolean;
  paused: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const pondTex = useAnimatedWaterTexture('LANTERN_CROSSING', 2.2, 2.2);
  const shimmerRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    pondTex.offset.x = t * 0.025;
    pondTex.offset.y = Math.sin(t * 0.42) * 0.02;
    if (shimmerRef.current) {
      shimmerRef.current.rotation.z = t * 0.25;
    }
  });

  return (
    <RigidBody type="fixed" position={position} colliders={false}>
      <CuboidCollider args={[2.35, 1.1, 1.75]} position={[0, 1.0, 0]} />
      <group>
      {/* Soft Grassy & Mossy Bank Apron */}
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.22, 0.94, 1]}>
        <circleGeometry args={[3.2, 20]} />
        <meshToonMaterial color="#4B744F" gradientMap={envRamp} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* Deep Blue-Green Basin + Shallow Turquoise Shoreline Ring */}
      <mesh position={[0, 0.036, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.15, 0.88, 1]}>
        <circleGeometry args={[2.55, 22]} />
        <meshBasicMaterial color="#83CBD3" transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.044, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.12, 0.84, 1]} receiveShadow={!lowQuality}>
        <circleGeometry args={[2.32, 24]} />
        <meshStandardMaterial
          map={pondTex}
          color="#FFFFFF"
          transparent
          opacity={0.92}
          roughness={0.2}
          metalness={0.18}
        />
      </mesh>
      {/* Restrained Celestial Reflection Halo in Pool Center */}
      <mesh ref={shimmerRef} position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.75, 0.95, 12]} />
        <meshBasicMaterial color="#83CBD3" transparent opacity={0.34} depthWrite={false} />
      </mesh>

      {/* Mossy Shoreline Stones, Reeds & Wildflowers */}
      {[
        [-2.35, -0.95, 0.82],
        [-1.8, 1.55, 0.72],
        [2.25, -1.1, 0.85],
        [1.9, 1.48, 0.75],
        [0.15, -2.0, 0.78],
      ].map(([sx, sz, sc], i) => (
        <group key={`sp-r-${i}`} position={[sx, 0.02, sz]}>
          <MossyBoulder scale={sc} rotationY={i * 1.2} />
          {i % 2 === 0 && (
            <mesh position={[0.18, 0.28, 0.05]} rotation={[0.1, 0, 0.14]}>
              <cylinderGeometry args={[0.02, 0.03, 0.68, 5]} />
              <meshToonMaterial color="#628E59" gradientMap={envRamp} />
            </mesh>
          )}
        </group>
      ))}

      {/* Multi-Petal Luminous Lotus Flowers & Lily Pads */}
      {[
        [-0.95, -0.45, 0.34],
        [0.85, 0.52, 0.32],
        [-0.25, 0.88, 0.28],
        [1.15, -0.62, 0.3],
      ].map(([lx, lz, r], i) => (
        <group key={`sp-l-${i}`} position={[lx, 0.06, lz]}>
          <mesh rotation={[-Math.PI / 2, 0, i * 1.5]}>
            <circleGeometry args={[r, 12, 0.3, Math.PI * 1.85]} />
            <meshToonMaterial color="#628E59" gradientMap={envRamp} />
          </mesh>
          {i < 3 && (
            <group position={[0, 0.05, 0]}>
              {[0, 1.25, 2.5, 3.75, 5.0].map((pa, pi) => (
                <mesh
                  key={pi}
                  position={[Math.cos(pa) * 0.06, 0.02, Math.sin(pa) * 0.06]}
                  rotation={[0.45, -pa, 0]}>
                  <coneGeometry args={[0.055, 0.13, 4]} />
                  <meshToonMaterial
                    color={i === 1 ? '#83CBD3' : '#F7EBD7'}
                    gradientMap={envRamp}
                  />
                </mesh>
              ))}
              <mesh position={[0, 0.045, 0]}>
                <sphereGeometry args={[0.042, 6, 6]} />
                <meshStandardMaterial color="#F1C57D" emissive="#F1C57D" emissiveIntensity={0.85} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Stone Toro Lantern, Quiet Bench & Flowering Shrubs */}
      <StoneGardenLantern position={[-2.55, 0, 0.85]} lit scale={0.92} />
      <VillageBench position={[0.1, 0, 2.48]} rotationY={Math.PI} />
      <FloweringBush position={[2.55, 0, 0.72]} scale={0.9} blossomColor="#D78FA5" />
      <FernCluster position={[-1.95, 0, -1.75]} scale={1.15} />
      </group>
    </RigidBody>
  );
}

/** 4. MEMORY SHRINE ALCOVE — Peaceful Stone Frame for Existing Optional Discovery ([-14.5, 0, -11.5]) */
export function MemoryShrineAlcove({
  position = [-14.5, 0, -11.5],
  region = 'LANTERN_CROSSING',
  lowQuality,
}: {
  position?: [number, number, number];
  region?: EnvRegionId;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    region,
    lowQuality,
  ]);
  return (
    <group ref={grpRef} position={position}>
      {/* Low Curved Moss-Edged Sanctuary Paving Pad */}
      <mesh position={[0, 0.028, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow={!lowQuality}>
        <circleGeometry args={[2.35, 18]} />
        <meshToonMaterial
          map={tex.plazaStone}
          color="#FFFFFF"
          gradientMap={envRamp}
          polygonOffset
          polygonOffsetFactor={-1}
        />
      </mesh>
      {/* Carved Rear Stone Arch Screen (keeps front wide open for [F] interaction!) */}
      <group position={[-0.95, 0, -1.45]} rotation={[0, 0.42, 0]}>
        <mesh position={[-0.85, 0.95, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[0.38, 1.9, 0.38]} />
          <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0.85, 0.95, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[0.38, 1.9, 0.38]} />
          <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, 1.96, 0]} castShadow={!lowQuality}>
          <boxGeometry args={[2.35, 0.28, 0.48]} />
          <meshToonMaterial color="#485D76" gradientMap={envRamp} />
        </mesh>
      </group>
      <StoneGardenLantern position={[1.45, 0, -1.25]} lit scale={0.78} />
      <FloweringBush position={[-1.65, 0, -0.35]} scale={0.76} blossomColor="#83CBD3" />
      <MossyBoulder position={[1.55, 0, -0.3]} scale={0.6} />
    </group>
  );
}

/** 5. WOODEN CANAL BOARDWALK — Warm Timber Walkway Segments Along Canal Banks */
export function WoodenCanalWalkway({
  position,
  length = 7.5,
  width = 1.45,
  lowQuality,
}: {
  position: [number, number, number];
  length?: number;
  width?: number;
  lowQuality: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('LANTERN_CROSSING'), []);
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    length,
    width,
    lowQuality,
  ]);
  return (
    <group ref={grpRef} position={position}>
      <mesh position={[0, 0.045, 0]} receiveShadow={!lowQuality}>
        <boxGeometry args={[length, 0.08, width]} />
        <meshToonMaterial map={tex.woodBeam} color="#A97855" gradientMap={envRamp} />
      </mesh>
      {[-length * 0.44, 0, length * 0.44].map((px, i) => (
        <mesh key={i} position={[px, 0.06, -width * 0.48]}>
          <boxGeometry args={[0.14, 0.14, 0.14]} />
          <meshToonMaterial color="#593F2E" gradientMap={envRamp} />
        </mesh>
      ))}
    </group>
  );
}

/** 6. SPATIALLY PARTITIONED INSTANCED WILDLAND FLORA (West & East Frustum-Culled Batches!) */
const WILD_GRASS_HALF = 42;
const WILD_FLOWER_HALF = 21;
const floraDummy = new THREE.Object3D();

export function WildlandFloraInstanced({lowQuality}: {lowQuality: boolean}) {
  const diag = useDiagnosticRender();
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const grassWestRef = useRef<THREE.InstancedMesh>(null);
  const grassEastRef = useRef<THREE.InstancedMesh>(null);
  const flowerWestRef = useRef<THREE.InstancedMesh>(null);
  const flowerEastRef = useRef<THREE.InstancedMesh>(null);

  const westAnchors = useMemo<ReadonlyArray<readonly [number, number, number]>>(
    () => [
      [-16.2, 16.2, 3.6],
      [-15.2, -7.8, 2.8],
      [-12.8, -12.6, 2.4],
      [-18.0, 10.2, 2.2],
    ],
    [],
  );
  const eastAnchors = useMemo<ReadonlyArray<readonly [number, number, number]>>(
    () => [
      [15.8, 16.0, 3.4],
      [15.5, -6.2, 3.1],
      [11.8, -12.2, 2.6],
      [18.0, 10.2, 2.2],
    ],
    [],
  );

  useEffect(() => {
    const activeGrassHalf = lowQuality ? 14 : WILD_GRASS_HALF;
    const activeFlowersHalf = lowQuality ? 7 : WILD_FLOWER_HALF;

    const populateGrass = (
      mesh: THREE.InstancedMesh | null,
      anchors: ReadonlyArray<readonly [number, number, number]>,
      seedOffset: number,
    ) => {
      if (!mesh) return;
      mesh.count = activeGrassHalf;
      for (let i = 0; i < activeGrassHalf; i++) {
        const idx = i * 2 + seedOffset;
        const [ax, az, rad] = anchors[i % anchors.length];
        const ang = idx * 2.39996;
        const r = ((idx * 37) % 100) * 0.01 * rad;
        const x = ax + Math.cos(ang) * r;
        const z = az + Math.sin(ang) * r;
        const h = 0.28 + (idx % 4) * 0.07;
        floraDummy.position.set(x, h * 0.5, z);
        floraDummy.rotation.set(
          ((idx % 5) - 2) * 0.08,
          ang,
          ((idx % 3) - 1) * 0.1,
        );
        floraDummy.scale.set(0.11, h, 0.04);
        floraDummy.updateMatrix();
        mesh.setMatrixAt(i, floraDummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    const populateFlowers = (
      mesh: THREE.InstancedMesh | null,
      anchors: ReadonlyArray<readonly [number, number, number]>,
      seedOffset: number,
    ) => {
      if (!mesh) return;
      mesh.count = activeFlowersHalf;
      for (let i = 0; i < activeFlowersHalf; i++) {
        const idx = i * 2 + seedOffset;
        const [ax, az, rad] = anchors[i % anchors.length];
        const ang = idx * 2.39996 + 0.5;
        const r = ((idx * 53) % 100) * 0.01 * rad;
        const x = ax + Math.cos(ang) * r;
        const z = az + Math.sin(ang) * r;
        floraDummy.position.set(x, 0.22 + (idx % 3) * 0.05, z);
        floraDummy.rotation.set(0.2, ang, 0.15);
        const s = 0.085 + (idx % 3) * 0.022;
        floraDummy.scale.set(s, s * 0.7, s);
        floraDummy.updateMatrix();
        mesh.setMatrixAt(i, floraDummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    populateGrass(grassWestRef.current, westAnchors, 0);
    populateGrass(grassEastRef.current, eastAnchors, 1);
    populateFlowers(flowerWestRef.current, westAnchors, 0);
    populateFlowers(flowerEastRef.current, eastAnchors, 1);
  }, [westAnchors, eastAnchors, lowQuality]);

  if (diag.hideDecor) return null;
  return (
    <group>
      <instancedMesh
        ref={grassWestRef}
        args={[undefined, undefined, WILD_GRASS_HALF]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial color="#628E59" gradientMap={envRamp} />
      </instancedMesh>
      <instancedMesh
        ref={grassEastRef}
        args={[undefined, undefined, WILD_GRASS_HALF]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial color="#628E59" gradientMap={envRamp} />
      </instancedMesh>
      <instancedMesh
        ref={flowerWestRef}
        args={[undefined, undefined, WILD_FLOWER_HALF]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial color="#D78FA5" gradientMap={envRamp} />
      </instancedMesh>
      <instancedMesh
        ref={flowerEastRef}
        args={[undefined, undefined, WILD_FLOWER_HALF]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial color="#D78FA5" gradientMap={envRamp} />
      </instancedMesh>
    </group>
  );
}

// ============================================================================
// 7. CARVED MAGICAL INSTRUMENTS (Replaces Generic Glowing Cubes / Octahedrons!)
// ============================================================================
export function CarvedMagicalInstrument({
  position = [0, 0, 0],
  colorHex,
  active = true,
  scale = 1,
  ringRadius,
  ringColor,
  paused,
}: {
  position?: [number, number, number];
  colorHex: string;
  active?: boolean;
  scale?: number;
  ringRadius?: number;
  ringColor?: string;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const astroRef = useRef<THREE.Group>(null);
  useEnvBatchAnimation(astroRef, {
    enabled: !paused,
    kind: 'ASTROLABE',
    phase: position[0] * 0.4,
    speed: active ? 0.9 : 0.2,
    baseY: 1.45,
    posX: position[0],
    posZ: position[2],
  });

  return (
    <group position={position} scale={scale}>
      {/* Carved Octagonal Stone Pedestal */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.48, 0.62, 0.48, 8]} />
        <meshToonMaterial color="#777B76" gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.42, 0.56, 8]} />
        <meshToonMaterial color="#A4A79D" gradientMap={toon2} />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <cylinderGeometry args={[0.44, 0.34, 0.1, 8]} />
        <meshStandardMaterial color="#E8C58E" metalness={0.5} roughness={0.38} />
      </mesh>

      {/* Celestial Brass Astrolabe Rings + Recessed Crystal Core */}
      <group ref={astroRef} position={[0, 1.45, 0]}>
        <mesh rotation={[0.4, 0, 0.3]}>
          <torusGeometry args={[0.38, 0.025, 6, 20]} />
          <meshStandardMaterial color="#E8C58E" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh rotation={[-0.4, 0.6, -0.3]}>
          <torusGeometry args={[0.28, 0.02, 6, 16]} />
          <meshStandardMaterial color="#C9C8B8" metalness={0.55} roughness={0.38} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial
            color={active ? colorHex : '#586370'}
            emissive={active ? colorHex : '#1e293b'}
            emissiveIntensity={active ? 1.15 : 0.15}
          />
        </mesh>
      </group>

      {ringRadius && (
        <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[ringRadius - 0.18, ringRadius, 24]} />
          <meshBasicMaterial
            color={ringColor ?? colorHex}
            transparent
            opacity={active ? 0.65 : 0.28}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

// ============================================================================
// 8. ARCHITECTURAL PERIMETER BOUNDARIES (Stone Courtyard Walls & Garden Fences)
// ============================================================================
const wallDummy = new THREE.Object3D();

const WALL_SEGMENTS: ReadonlyArray<{
  pos: readonly [number, number, number];
  size: readonly [number, number, number];
}> = [
  {pos: [-12, 0.75, -24.5], size: [18, 1.5, 0.6]},
  {pos: [12, 0.75, -24.5], size: [18, 1.5, 0.6]},
  {pos: [-14.5, 0.62, 23.6], size: [16, 1.24, 0.55]},
  {pos: [14.5, 0.62, 23.6], size: [16, 1.24, 0.55]},
  {pos: [-24.4, 0.68, -9.2], size: [0.55, 1.36, 10.2]},
  {pos: [-24.4, 0.68, 13.8], size: [0.55, 1.36, 16.5]},
  {pos: [24.4, 0.68, -9.2], size: [0.55, 1.36, 10.2]},
  {pos: [24.4, 0.68, 13.8], size: [0.55, 1.36, 16.5]},
];

const PERIMETER_CLIFFS: ReadonlyArray<
  readonly [number, number, number, number, number, string]
> = [
  [-27.5, -1.0, -18.5, 5.2, 3.2, '#4E5368'],
  [27.5, -1.0, -18.5, 5.4, 3.4, '#4E5368'],
  [-28.2, -1.2, 16.5, 5.8, 2.8, '#555C6E'],
  [28.2, -1.2, 16.5, 5.6, 2.9, '#555C6E'],
  [-14.0, -1.4, -27.2, 6.5, 3.4, '#485064'],
  [14.0, -1.4, -27.2, 6.5, 3.4, '#485064'],
];

export function LanternPerimeterWalls({
  region = 'LANTERN_CROSSING',
  lowQuality,
}: {
  region?: EnvRegionId;
  lowQuality: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures(region), [region]);
  const wallsInstRef = useRef<THREE.InstancedMesh>(null);
  const capsInstRef = useRef<THREE.InstancedMesh>(null);
  const cliffInstRef = useRef<THREE.InstancedMesh>(null);
  const mossCapInstRef = useRef<THREE.InstancedMesh>(null);
  const staticWallsRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(staticWallsRef, [region, lowQuality]);

  const perimeterFerns = useMemo(
    () => [
      {pos: [-15.7, 0, -21.55] as const, scale: 1.1},
      {pos: [15.9, 0, -21.55] as const, scale: 1.1},
      {pos: [-22.2, 0, 10.5] as const, scale: 1.1},
      {pos: [22.2, 0, 10.5] as const, scale: 1.1},
    ],
    [],
  );
  const perimeterBushes = useMemo(
    () => [
      {pos: [-17.35, 0, -21.65] as const, scale: 0.78, blossomColor: '#D78FA5'},
      {pos: [14.25, 0, -21.65] as const, scale: 0.78, blossomColor: '#D78FA5'},
      {pos: [-10.5, 0, -23.0] as const, scale: 0.95, blossomColor: '#E8B7BF'},
      {pos: [10.5, 0, -23.0] as const, scale: 0.95, blossomColor: '#F1C57D'},
    ],
    [],
  );
  const perimeterBoulders = useMemo(
    () => [
      {pos: [-14.15, 0, -21.75] as const, scale: 0.72},
      {pos: [17.45, 0, -21.75] as const, scale: 0.72},
    ],
    [],
  );

  useEffect(() => {
    const wm = wallsInstRef.current;
    const cm = capsInstRef.current;
    if (wm) {
      for (let i = 0; i < WALL_SEGMENTS.length; i++) {
        const seg = WALL_SEGMENTS[i];
        wallDummy.position.set(seg.pos[0], seg.pos[1], seg.pos[2]);
        wallDummy.rotation.set(0, 0, 0);
        wallDummy.scale.set(seg.size[0], seg.size[1], seg.size[2]);
        wallDummy.updateMatrix();
        wm.setMatrixAt(i, wallDummy.matrix);
      }
      wm.instanceMatrix.needsUpdate = true;
    }
    if (cm) {
      for (let i = 0; i < WALL_SEGMENTS.length; i++) {
        const seg = WALL_SEGMENTS[i];
        wallDummy.position.set(
          seg.pos[0],
          seg.pos[1] + seg.size[1] * 0.5 + 0.08,
          seg.pos[2],
        );
        wallDummy.rotation.set(0, 0, 0);
        wallDummy.scale.set(
          seg.size[0] + 0.16,
          0.16,
          seg.size[2] + 0.22,
        );
        wallDummy.updateMatrix();
        cm.setMatrixAt(i, wallDummy.matrix);
      }
      cm.instanceMatrix.needsUpdate = true;
    }
    const cf = cliffInstRef.current;
    const mc = mossCapInstRef.current;
    const col = new THREE.Color();
    if (cf && mc) {
      for (let ci = 0; ci < PERIMETER_CLIFFS.length; ci++) {
        const [cx, cy, cz, cr, ch, cHex] = PERIMETER_CLIFFS[ci];
        wallDummy.position.set(cx, cy, cz);
        wallDummy.rotation.set(0.08, ci * 0.9, 0);
        wallDummy.scale.set(1.25 * cr, (ch / 3.2) * cr, 1.0 * cr);
        wallDummy.updateMatrix();
        cf.setMatrixAt(ci, wallDummy.matrix);
        col.set(cHex);
        cf.setColorAt(ci, col);

        wallDummy.position.set(cx, cy + ch * 0.65, cz);
        wallDummy.rotation.set(0, 0, 0);
        wallDummy.scale.set(1.1 * cr, 0.25 * 0.7, 0.95 * cr);
        wallDummy.updateMatrix();
        mc.setMatrixAt(ci, wallDummy.matrix);
      }
      cf.instanceMatrix.needsUpdate = true;
      if (cf.instanceColor) cf.instanceColor.needsUpdate = true;
      mc.instanceMatrix.needsUpdate = true;
    }
  }, []);

  return (
    <group>
      <group ref={staticWallsRef}>
      <instancedMesh
        ref={wallsInstRef}
        args={[undefined, undefined, WALL_SEGMENTS.length]}
        castShadow={!lowQuality}
        receiveShadow={!lowQuality}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial map={tex.stoneWall} color="#BDBFB6" gradientMap={toon2} />
      </instancedMesh>
      <instancedMesh
        ref={capsInstRef}
        args={[undefined, undefined, WALL_SEGMENTS.length]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshToonMaterial color="#46566E" gradientMap={toon2} />
      </instancedMesh>
      {/* Instanced Perimeter Rock Cliffs & Moss Caps (12 meshes -> 2 Draw Calls!) */}
      <instancedMesh
        ref={cliffInstRef}
        args={[undefined, undefined, PERIMETER_CLIFFS.length]}
        frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshToonMaterial gradientMap={toon2} />
      </instancedMesh>
      <instancedMesh
        ref={mossCapInstRef}
        args={[undefined, undefined, PERIMETER_CLIFFS.length]}
        frustumCulled={false}>
        <cylinderGeometry args={[0.72, 0.85, 1, 7]} />
        <meshToonMaterial color="#4D6E52" gradientMap={toon2} />
      </instancedMesh>

      {/* Overgrown Ancient Stone Ruin Arch Framing the Enchanted Northwest & Northeast Forest Groves */}
      {[
        [-15.8, -22.2, 0.25],
        [15.8, -22.2, -0.25],
      ].map(([rx, rz, rot], ri) => (
        <group key={`ruin-${ri}`} position={[rx, 0, rz]} rotation={[0, rot, 0]}>
          <mesh position={[-1.4, 1.25, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[0.58, 2.5, 0.58]} />
            <meshToonMaterial map={tex.stoneWall} color="#BDBFB6" gradientMap={toon2} />
          </mesh>
          <mesh position={[1.4, 1.05, 0]} castShadow={!lowQuality}>
            <boxGeometry args={[0.58, 2.1, 0.58]} />
            <meshToonMaterial map={tex.stoneWall} color="#A4A79D" gradientMap={toon2} />
          </mesh>
          <mesh position={[-0.2, 2.48, 0]} rotation={[0, 0, -0.09]} castShadow={!lowQuality}>
            <boxGeometry args={[3.4, 0.42, 0.68]} />
            <meshToonMaterial map={tex.stoneWall} color="#C6C4B5" gradientMap={toon2} />
          </mesh>
        </group>
      ))}
      <FernClusterBatch items={perimeterFerns} />
      <FloweringBushBatch items={perimeterBushes} />
      <MossyBoulderBatch items={perimeterBoulders} />
      </group>
      {/* Keep animated StylizedTrees outside staticWallsRef so canopy sway never freezes */}
      <StylizedTree
        position={[-22.5, 0, 21.2]}
        scale={1.0}
        variant="BLOSSOM"
        lowQuality={lowQuality}
        enableOcclusion
      />
      <StylizedTree
        position={[22.5, 0, 21.2]}
        scale={1.0}
        variant="SPRING"
        lowQuality={lowQuality}
        enableOcclusion
      />
      <StylizedTree
        position={[-20.8, 0, -22.4]}
        scale={1.12}
        variant="BLOSSOM"
        lowQuality={lowQuality}
      />
      <StylizedTree
        position={[20.8, 0, -22.4]}
        scale={1.12}
        variant="MAPLE"
        lowQuality={lowQuality}
      />
    </group>
  );
}

// ============================================================================
// 9. LIVING AMBIENT DETAILS (Cherry Blossom Petals & Memory Garden Butterflies)
// ============================================================================
const LC_PETAL_COUNT = 42;
const LC_MOTE_COUNT = 16;
const lcDummy = new THREE.Object3D();

export function LanternCrossingAmbientLife({
  lowQuality,
  paused,
}: {
  lowQuality: boolean;
  paused: boolean;
}) {
  const diag = useDiagnosticRender();
  const petalRef = useRef<THREE.InstancedMesh>(null);
  const moteRef = useRef<THREE.InstancedMesh>(null);
  const activePetals = lowQuality ? 14 : LC_PETAL_COUNT;

  const petalSeeds = useMemo(
    () =>
      Array.from({length: LC_PETAL_COUNT}, (_, i) => ({
        bx: ((i * 7.7) % 38) - 19,
        bz: ((i * 6.3) % 38) - 19,
        phase: i * 0.82,
        spd: 0.34 + (i % 5) * 0.09,
        sc: 0.075 + (i % 3) * 0.018,
      })),
    [],
  );

  useFrame(({clock}) => {
    if (paused || diag.hideDecor) return;
    const t = clock.getElapsedTime();

    if (petalRef.current) {
      petalRef.current.count = activePetals;
      for (let i = 0; i < activePetals; i++) {
        const s = petalSeeds[i];
        const cycle = (t * s.spd * 0.25 + s.phase) % 1;
        const y = (1 - cycle) * 4.2 + 0.08;
        const x = s.bx + Math.sin(t * 1.1 + s.phase) * 1.2;
        const z = s.bz + Math.cos(t * 0.9 + s.phase) * 1.1;
        const fade = cycle < 0.1 ? cycle / 0.1 : cycle > 0.85 ? (1 - cycle) / 0.15 : 1;
        lcDummy.position.set(x, y, z);
        lcDummy.rotation.set(t * 1.2 + s.phase, t * 1.5, s.phase);
        lcDummy.scale.set(s.sc * fade, s.sc * 0.35 * fade, s.sc * 1.3 * fade);
        lcDummy.updateMatrix();
        petalRef.current.setMatrixAt(i, lcDummy.matrix);
      }
      petalRef.current.instanceMatrix.needsUpdate = true;
    }

    if (moteRef.current) {
      const count = lowQuality ? 0 : LC_MOTE_COUNT;
      moteRef.current.count = count;
      if (count > 0) {
        for (let i = 0; i < count; i++) {
          const isGarden = i < 8;
          const ang = t * (0.45 + (i % 3) * 0.14) + i * 1.15;
          const cx = isGarden ? -13.5 : 0;
          const cz = isGarden ? 14 : -6;
          const rad = isGarden ? 2.4 + (i % 3) * 0.9 : 5.5 + (i % 4) * 1.1;
          lcDummy.position.set(
            cx + Math.cos(ang) * rad,
            1.1 + Math.sin(t * 2.4 + i * 1.3) * 0.5,
            cz + Math.sin(ang) * rad,
          );
          const s = 0.055 + Math.abs(Math.sin(t * 3 + i)) * 0.04;
          lcDummy.rotation.set(0, ang, 0);
          lcDummy.scale.set(s, s, s);
          lcDummy.updateMatrix();
          moteRef.current.setMatrixAt(i, lcDummy.matrix);
        }
        moteRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  if (diag.hideDecor) return null;
  return (
    <group>
      <instancedMesh
        ref={petalRef}
        args={[undefined, undefined, LC_PETAL_COUNT]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#E8B7BF" />
      </instancedMesh>
      <instancedMesh
        ref={moteRef}
        args={[undefined, undefined, LC_MOTE_COUNT]}
        frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#F5D99B" />
      </instancedMesh>
    </group>
  );
}
