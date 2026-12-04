import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import {useFreezeStaticMatrix} from '../systems/sceneGraphOpt';
import type {QualityTier} from '../types';
import {getEnvToonRamp} from '../utils/toonMaterials';

const MAX_PETALS = 48;
const MAX_BUTTERFLIES = 8;

const petalDummy = new THREE.Object3D();
const butterflyDummy = new THREE.Object3D();

interface PetalSeed {
  x0: number;
  y0: number;
  z0: number;
  speed: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  scale: number;
}

/**
 * Modular Warden Haven atmospheric layer:
 * - Pooled InstancedMesh falling blossom petals from The Tree of Tomorrow & corner trees
 * - Restored Garden of Tomorrow fluttering butterflies
 * - Slowly drifting golden-hour clouds
 * - Layered irregular mountain vista, forested valley, winding river, distant hamlets & sky fracture
 */
export function HQAtmosphere({
  hasGarden,
  quality,
  paused,
}: {
  hasGarden: boolean;
  quality: QualityTier;
  paused: boolean;
}) {
  const toon2 = useMemo(() => getEnvToonRamp(), []);
  const petalMeshRef = useRef<THREE.InstancedMesh>(null);
  const butterflyMeshRef = useRef<THREE.InstancedMesh>(null);
  const cloudsRef = useRef<THREE.Group>(null);
  const skyFractureRef = useRef<THREE.Group>(null);
  const staticVistaRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(staticVistaRef, [quality]);

  const petalCount =
    quality === 'LOW' ? 14 : quality === 'MEDIUM' ? 30 : MAX_PETALS;

  const petalSeeds = useMemo<PetalSeed[]>(() => {
    const origins: Array<[number, number]> = [
      [0, -0.5],
      [0, -0.5],
      [0, -0.5],
      [-12.1, -11.4],
      [12.1, -11.4],
      [0, 10.2],
    ];
    return Array.from({length: MAX_PETALS}, (_, i) => {
      const [ox, oz] = origins[i % origins.length];
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 0.6 + ((i * 37) % 100) * 0.032;
      return {
        x0: ox + Math.cos(ang) * rad,
        y0: 3.4 + (i % 5) * 0.45,
        z0: oz + Math.sin(ang) * rad,
        speed: 0.45 + (i % 4) * 0.14,
        swayFreq: 1.1 + (i % 3) * 0.45,
        swayAmp: 0.45 + (i % 4) * 0.16,
        phase: (i * 0.73) % (Math.PI * 2),
        scale: 0.065 + (i % 3) * 0.018,
      };
    });
  }, []);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();

    // 1. Falling Blossom Petals (InstancedMesh, zero allocations, compact count)
    const pm = petalMeshRef.current;
    if (pm) {
      pm.count = petalCount;
      for (let i = 0; i < petalCount; i++) {
        const s = petalSeeds[i];
        const cycle = (t * s.speed * 0.28 + s.phase) % 1;
        const y = s.y0 * (1 - cycle) + 0.08;
        const x = s.x0 + Math.sin(t * s.swayFreq + s.phase) * s.swayAmp + cycle * 0.9;
        const z = s.z0 + Math.cos(t * s.swayFreq * 0.8 + s.phase) * s.swayAmp;
        const fade = cycle < 0.1 ? cycle / 0.1 : cycle > 0.85 ? (1 - cycle) / 0.15 : 1;
        petalDummy.position.set(x, y, z);
        petalDummy.rotation.set(
          t * 1.4 + s.phase,
          t * 1.1 + s.phase,
          Math.sin(t * 2 + s.phase) * 0.8,
        );
        petalDummy.scale.set(
          s.scale * fade,
          s.scale * 0.32 * fade,
          s.scale * 1.35 * fade,
        );
        petalDummy.updateMatrix();
        pm.setMatrixAt(i, petalDummy.matrix);
      }
      pm.instanceMatrix.needsUpdate = true;
    }

    // 2. Restored Garden Butterflies (skip GPU upload completely when inactive!)
    const bm = butterflyMeshRef.current;
    if (bm) {
      const activeButterflies = hasGarden && quality !== 'LOW' ? MAX_BUTTERFLIES : 0;
      bm.count = activeButterflies;
      if (activeButterflies > 0) {
        for (let i = 0; i < activeButterflies; i++) {
          const ang = t * (0.45 + (i % 3) * 0.15) + i * 1.1;
          const rad = 1.6 + (i % 3) * 1.1;
          const bx = Math.cos(ang) * rad;
          const bz = 9.4 + Math.sin(ang * 1.3) * 1.7;
          const by = 0.85 + Math.sin(t * 3.8 + i * 1.7) * 0.35;
          const wingFlap = 0.4 + Math.abs(Math.sin(t * 15 + i * 2.1)) * 0.95;
          butterflyDummy.position.set(bx, by, bz);
          butterflyDummy.rotation.set(0, -ang + Math.PI / 2, 0);
          butterflyDummy.scale.set(0.11 * wingFlap, 0.04, 0.09);
          butterflyDummy.updateMatrix();
          bm.setMatrixAt(i, butterflyDummy.matrix);
        }
        bm.instanceMatrix.needsUpdate = true;
      }
    }

    // 3. Drifting Golden-Hour Clouds
    if (cloudsRef.current) {
      const clouds = cloudsRef.current.children;
      for (let idx = 0; idx < clouds.length; idx++) {
        const baseX = -56 + idx * 24;
        clouds[idx].position.x =
          ((baseX + t * (0.55 + (idx % 3) * 0.15) + 70) % 140) - 70;
      }
    }

    // 4. Quiet Distant Sky Fracture Horizon Presence
    if (skyFractureRef.current) {
      skyFractureRef.current.rotation.z = Math.sin(t * 0.35) * 0.03;
    }
  });

  return (
    <group>
      {/* Falling Blossom Petals */}
      <instancedMesh
        ref={petalMeshRef}
        args={[undefined, undefined, MAX_PETALS]}
        frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#F0B9C5" />
      </instancedMesh>

      {/* Restored Garden Butterflies */}
      <instancedMesh
        ref={butterflyMeshRef}
        args={[undefined, undefined, MAX_BUTTERFLIES]}
        frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFF1D6" />
      </instancedMesh>

      {/* =================================================================== */}
      {/* DISTANT VALLEY FLOOR, WINDING RIVER & RECONSTRUCTED SETTLEMENTS     */}
      {/* =================================================================== */}
      <group ref={staticVistaRef}>
      <group position={[0, -9.5, -24]}>
        {/* Deep Forest Valley Floor */}
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[170, 95]} />
          <meshToonMaterial color="#30463D" gradientMap={toon2} />
        </mesh>

        {/* Winding Silver-Blue Valley River Ribbon */}
        {[
          [-26, 4, 24, 0.28],
          [-6, -2, 22, -0.22],
          [14, -7, 24, 0.18],
          [34, -12, 24, -0.15],
        ].map(([rx, rz, len, rot], i) => (
          <mesh
            key={`river-${i}`}
            position={[rx, 0.15, rz]}
            rotation={[-Math.PI / 2, 0, rot]}>
            <planeGeometry args={[len, 3.6]} />
            <meshBasicMaterial color="#687E95" transparent opacity={0.78} />
          </mesh>
        ))}

        {/* Reconstructed Distant Valley Settlements with Warm Window Pinpoints */}
        {[
          [-24, 2, 1.0],
          [-19, -4, 0.85],
          [22, -2, 1.05],
          [28, 3, 0.9],
        ].map(([hx, hz, sc], i) => (
          <group key={`hamlet-${i}`} position={[hx, 0.2, hz]} scale={sc}>
            <mesh position={[0, 1.6, 0]}>
              <boxGeometry args={[3.4, 3.2, 2.8]} />
              <meshToonMaterial color="#4D5F70" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 3.8, 0]} rotation={[0, Math.PI / 4, 0]}>
              <coneGeometry args={[2.9, 1.5, 4]} />
              <meshToonMaterial color="#374354" gradientMap={toon2} />
            </mesh>
            <mesh position={[0, 1.8, 1.44]}>
              <planeGeometry args={[0.75, 0.65]} />
              <meshBasicMaterial color="#DDA66C" />
            </mesh>
          </group>
        ))}

        {/* Mid-Distance Forested Foothill Silhouettes */}
        {[
          [-38, -8, 13, '#3B5648'],
          [-14, -14, 15, '#354E43'],
          [16, -15, 14, '#385245'],
          [40, -10, 13, '#3D594B'],
        ].map(([fx, fz, fr, col], i) => (
          <mesh
            key={`hill-${i}`}
            position={[fx as number, 1.2, fz as number]}
            scale={[1.5, 0.68, 1.0]}
            rotation={[0, i * 0.9, 0]}>
            <dodecahedronGeometry args={[fr as number, 0]} />
            <meshToonMaterial color={col as string} gradientMap={toon2} />
          </mesh>
        ))}
      </group>

      {/* =================================================================== */}
      {/* LAYERED IRREGULAR MOUNTAIN RANGES (Cool Atmospheric Slate Blue)     */}
      {/* =================================================================== */}
      {[
        [-50, -52, 20, 1.25, '#46566E'],
        [-24, -60, 25, 1.45, '#586E87'],
        [4, -66, 28, 1.55, '#4E637C'],
        [32, -58, 24, 1.38, '#5E758E'],
        [56, -48, 21, 1.2, '#46566E'],
        [-52, -14, 18, 1.15, '#4A5D74'],
        [52, -14, 18, 1.15, '#4A5D74'],
      ].map(([mx, mz, rad, yScale, col], i) => (
        <mesh
          key={`mt-${i}`}
          position={[mx as number, -3.5, mz as number]}
          scale={[1.35, yScale as number, 0.95]}
          rotation={[0.12, i * 0.85, 0.08]}>
          <dodecahedronGeometry args={[rad as number, 0]} />
          <meshToonMaterial color={col as string} gradientMap={toon2} />
        </mesh>
      ))}
      </group>

      {/* =================================================================== */}
      {/* FLOATING SUPERNATURAL FRAGMENTS & DISTANT TWILIGHT SKY FRACTURE     */}
      {/* =================================================================== */}
      {quality !== 'LOW' && (
        <group position={[0, 11.5, -52]}>
          {[
            [-14, 2.2, 4, 1.1],
            [-6, 4.6, -2, 0.85],
            [8, 3.8, 3, 1.0],
            [16, 1.8, -4, 0.75],
          ].map(([sx, sy, sz, sc], i) => (
            <mesh
              key={`sky-shard-${i}`}
              position={[sx, sy, sz]}
              rotation={[i * 0.7, i * 0.5, 0.35]}
              scale={sc}>
              <octahedronGeometry args={[0.85, 0]} />
              <meshToonMaterial color="#8274A7" gradientMap={toon2} />
            </mesh>
          ))}
          {/* Subtle Restrained Twilight Sky Fracture Seam */}
          <group ref={skyFractureRef} position={[2, 7.5, -10]}>
            <mesh rotation={[0, 0, 0.24]}>
              <planeGeometry args={[18, 0.38]} />
              <meshBasicMaterial
                color="#8274A7"
                transparent
                opacity={0.42}
                depthWrite={false}
              />
            </mesh>
            <mesh rotation={[0, 0, 0.24]} position={[0, 0, 0.1]}>
              <planeGeometry args={[12, 0.14]} />
              <meshBasicMaterial
                color="#DDA66C"
                transparent
                opacity={0.5}
                depthWrite={false}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* =================================================================== */}
      {/* SLOWLY DRIFTING GOLDEN-HOUR CLOUDS                                  */}
      {/* =================================================================== */}
      {quality !== 'LOW' && (
        <group ref={cloudsRef}>
          {[0, 1, 2, 3, 4].map((ci) => (
            <group
              key={`cloud-${ci}`}
              position={[
                -56 + ci * 24,
                13.5 + (ci % 3) * 2.2,
                -38 - (ci % 2) * 14,
              ]}>
              <mesh scale={[2.4, 0.75, 1.1]}>
                <dodecahedronGeometry args={[2.1, 1]} />
                <meshBasicMaterial
                  color="#F5E8CB"
                  transparent
                  opacity={0.42}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[2.6, -0.35, 0.3]} scale={[1.6, 0.65, 1.0]}>
                <dodecahedronGeometry args={[1.6, 1]} />
                <meshBasicMaterial
                  color="#DDA66C"
                  transparent
                  opacity={0.32}
                  depthWrite={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}
