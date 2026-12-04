import {Html} from '@react-three/drei';
import {useFrame} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  buildResonanceTrailSamples,
  getSupportingSurfaceHeight,
} from '../systems/questNavigation';
import type {ArenaThemeId, GameMode} from '../types';

const MAX_TRAIL_MARKERS = 44;
const MAX_FLOW_MOTES = 28;

const _dummyPos = new THREE.Vector3();
const _dummyQuat = new THREE.Quaternion();
const _dummyEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _dummyScale = new THREE.Vector3();
const _dummyMat = new THREE.Matrix4();
const _dummyColor = new THREE.Color();

let cachedChevronGeo: THREE.BufferGeometry | null = null;
/**
 * Builds an XZ-planar chevron geometry with tip strictly pointing toward +Z (0, 0, +0.30).
 * Combined with yaw = Math.atan2(dx, dz), Euler(0, yaw, 0) maps +Z directly along (dx, dz).
 */
export function getTrailChevronGeometry(): THREE.BufferGeometry {
  if (!cachedChevronGeo) {
    const positions = new Float32Array([
      // Left wing triangle: tip(+Z), left-outer(-Z), inner-notch
      0, 0, 0.3,
      -0.22, 0, -0.08,
      0, 0, 0.08,
      // Right wing triangle: tip(+Z), inner-notch, right-outer(-Z)
      0, 0, 0.3,
      0, 0, 0.08,
      0.22, 0, -0.08,
      // Inner rear tail accents
      -0.22, 0, -0.08,
      -0.08, 0, -0.08,
      0, 0, 0.08,
      0.08, 0, -0.08,
      0.22, 0, -0.08,
      0, 0, 0.08,
    ]);
    const normals = new Float32Array(positions.length);
    for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.computeBoundingSphere();
    cachedChevronGeo = geo;
  }
  return cachedChevronGeo;
}

/** Verifies the exact forward XZ direction of `getTrailChevronGeometry()` for a given Y rotation. */
export function getTrailChevronForwardAtYaw(yaw: number): [number, number] {
  // Local tip sits on +Z -> rotated by Euler(0, yaw, 0): (sin(yaw), cos(yaw))
  return [Math.sin(yaw), Math.cos(yaw)];
}

let cachedRibbonGeo: THREE.BufferGeometry | null = null;
function getTrailRibbonGeometry(): THREE.BufferGeometry {
  if (!cachedRibbonGeo) {
    const geo = new THREE.PlaneGeometry(0.16, 1.0);
    geo.rotateX(-Math.PI / 2);
    cachedRibbonGeo = geo;
  }
  return cachedRibbonGeo;
}

let cachedMoteGeo: THREE.BufferGeometry | null = null;
function getTrailMoteGeometry(): THREE.BufferGeometry {
  if (!cachedMoteGeo) {
    cachedMoteGeo = new THREE.OctahedronGeometry(0.068, 0);
  }
  return cachedMoteGeo;
}

let cachedDestCoreGeo: THREE.BufferGeometry | null = null;
function getDestCoreGeometry(): THREE.BufferGeometry {
  if (!cachedDestCoreGeo) {
    cachedDestCoreGeo = new THREE.OctahedronGeometry(0.24, 0);
  }
  return cachedDestCoreGeo;
}

let cachedShardWingGeo: THREE.BufferGeometry | null = null;
function getShardWingGeometry(): THREE.BufferGeometry {
  if (!cachedShardWingGeo) {
    const pos = new Float32Array([
      0, 0.26, 0,
      -0.14, 0, 0.05,
      -0.04, -0.22, 0,
      0, 0.26, 0,
      -0.04, -0.22, 0,
      -0.14, 0, -0.05,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    cachedShardWingGeo = geo;
  }
  return cachedShardWingGeo;
}

let cachedRingGeo: THREE.RingGeometry | null = null;
function getDestRingGeometry(): THREE.RingGeometry {
  if (!cachedRingGeo) {
    cachedRingGeo = new THREE.RingGeometry(0.7, 0.94, 24);
  }
  return cachedRingGeo;
}

let cachedInnerRingGeo: THREE.RingGeometry | null = null;
function getInnerRingGeometry(): THREE.RingGeometry {
  if (!cachedInnerRingGeo) {
    cachedInnerRingGeo = new THREE.RingGeometry(0.42, 0.5, 6);
  }
  return cachedInnerRingGeo;
}

export interface ResonanceTrailRuntime {
  active: boolean;
  routeVersion: number;
  activationSeq: number;
  routePoints: ReadonlyArray<readonly [number, number]>;
  beaconPos: readonly [number, number] | null;
  rawTargetPos: readonly [number, number] | null;
  destinationLabel: string | null;
  distanceM: number | null;
  isCombatTarget: boolean;
  isOptionalRoute: boolean;
  mode: GameMode;
  region: ArenaThemeId;
  memoryRealmActive: boolean;
}

/**
 * Genshin-inspired original FRACTURED Resonance Trail:
 * - Terrain-hugging forward golden chevrons & connecting golden light thread
 * - Flowing luminous Resonance fragment motes traveling toward the objective
 * - Subtle outward activation wave when navigation starts
 * - Fractured-diamond destination emblem placed cleanly at the reachable route endpoint
 * - Zero Bloom dependency (visible & crisp on LOW, MEDIUM, HIGH & AUTO)
 */
export const ResonanceTrail = React.memo(function ResonanceTrail({
  trailRef,
  playerPosRef,
  paused,
  cinematicActive,
  reducedMotion,
}: {
  trailRef: React.MutableRefObject<ResonanceTrailRuntime>;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  paused: boolean;
  cinematicActive: boolean;
  reducedMotion: boolean;
}) {
  const instRef = useRef<THREE.InstancedMesh>(null);
  const ribbonInstRef = useRef<THREE.InstancedMesh>(null);
  const moteInstRef = useRef<THREE.InstancedMesh>(null);
  const actRingRef = useRef<THREE.Mesh>(null);
  const destGroupRef = useRef<THREE.Group>(null);
  const destRingRef = useRef<THREE.Mesh>(null);
  const destEmblemRef = useRef<THREE.Group>(null);
  const altTargetRef = useRef<THREE.Mesh>(null);
  const labelBadgeRef = useRef<HTMLDivElement>(null);

  const samplePoolRef = useRef<
    Array<{x: number; y: number; z: number; yaw: number}>
  >([]);
  const lastSampleStateRef = useRef({
    px: NaN,
    pz: NaN,
    routeVersion: -1,
    memoryRealm: false,
    count: 0,
    staticUploaded: false,
    wasActive: false,
    lastActivationSeq: -1,
    activationAnimTimer: 0,
    lastIsOpt: false,
  });

  const chevronGeo = useMemo(() => getTrailChevronGeometry(), []);
  const ribbonGeo = useMemo(() => getTrailRibbonGeometry(), []);
  const moteGeo = useMemo(() => getTrailMoteGeometry(), []);
  const coreGeo = useMemo(() => getDestCoreGeometry(), []);
  const shardWingGeo = useMemo(() => getShardWingGeometry(), []);
  const ringGeo = useMemo(() => getDestRingGeometry(), []);
  const innerRingGeo = useMemo(() => getInnerRingGeometry(), []);

  useEffect(() => {
    for (const m of [instRef.current, ribbonInstRef.current, moteInstRef.current]) {
      if (!m) continue;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.count = 0;
      m.visible = false;
    }
  }, []);

  useFrame(({clock}, delta) => {
    const inst = instRef.current;
    const ribbon = ribbonInstRef.current;
    const motes = moteInstRef.current;
    const destGrp = destGroupRef.current;
    const altGrp = altTargetRef.current;
    const actRing = actRingRef.current;
    const rt = trailRef.current;
    const ls = lastSampleStateRef.current;

    const shouldRender =
      rt.active &&
      !paused &&
      !cinematicActive &&
      rt.beaconPos !== null;

    if (!shouldRender) {
      if (inst && inst.visible) {
        inst.count = 0;
        inst.visible = false;
      }
      if (ribbon && ribbon.visible) {
        ribbon.count = 0;
        ribbon.visible = false;
      }
      if (motes && motes.visible) {
        motes.count = 0;
        motes.visible = false;
      }
      if (destGrp && destGrp.visible) destGrp.visible = false;
      if (altGrp && altGrp.visible) altGrp.visible = false;
      if (actRing && actRing.visible) actRing.visible = false;
      ls.staticUploaded = false;
      ls.wasActive = rt.active;
      return;
    }

    if (
      (!ls.wasActive && rt.active) ||
      ls.lastActivationSeq !== rt.activationSeq
    ) {
      ls.wasActive = true;
      ls.lastActivationSeq = rt.activationSeq;
      ls.activationAnimTimer = reducedMotion ? 0 : 0.85;
      ls.staticUploaded = false;
    }
    if (ls.activationAnimTimer > 0) {
      ls.activationAnimTimer = Math.max(0, ls.activationAnimTimer - delta);
    }

    const t = clock.getElapsedTime();
    const px = playerPosRef.current.x;
    const pz = playerPosRef.current.z;
    const samples = samplePoolRef.current;

    const movedSinceResample =
      !Number.isFinite(ls.px) ||
      Math.hypot(px - ls.px, pz - ls.pz) >= 0.3 ||
      ls.routeVersion !== rt.routeVersion ||
      ls.memoryRealm !== rt.memoryRealmActive;

    if (movedSinceResample) {
      ls.px = px;
      ls.pz = pz;
      ls.routeVersion = rt.routeVersion;
      ls.memoryRealm = rt.memoryRealmActive;
      ls.staticUploaded = false;
      buildResonanceTrailSamples(
        px,
        pz,
        rt.routePoints,
        1.35,
        MAX_TRAIL_MARKERS,
        samples,
        {
          mode: rt.mode,
          region: rt.region,
          memoryRealmActive: rt.memoryRealmActive,
        },
      );
      ls.count = samples.length;
    }

    const count = ls.count;
    const actWaveProgress =
      ls.activationAnimTimer > 0 ? 1 - ls.activationAnimTimer / 0.85 : -1;

    // Subtle activation ring expanding around Kael when navigation begins
    if (actRing) {
      if (ls.activationAnimTimer > 0 && !reducedMotion) {
        actRing.visible = true;
        const p = 1 - ls.activationAnimTimer / 0.85;
        const py =
          getSupportingSurfaceHeight(
            px,
            pz,
            rt.mode,
            rt.region,
            rt.memoryRealmActive,
          ) + 0.085;
        actRing.position.set(px, py, pz);
        const sc = 0.7 + p * 2.1;
        actRing.scale.set(sc, sc, 1);
      } else {
        actRing.visible = false;
      }
    }

    if (ls.lastIsOpt !== rt.isOptionalRoute) {
      ls.lastIsOpt = rt.isOptionalRoute;
      if (ribbon && ribbon.material instanceof THREE.MeshBasicMaterial) {
        ribbon.material.color.set(rt.isOptionalRoute ? '#62CADF' : '#F0C574');
      }
      if (motes && motes.material instanceof THREE.MeshBasicMaterial) {
        motes.material.color.set(rt.isOptionalRoute ? '#A2E4EC' : '#FFE7B0');
      }
      if (destRingRef.current && destRingRef.current.material instanceof THREE.MeshBasicMaterial) {
        destRingRef.current.material.color.set(rt.isOptionalRoute ? '#62CADF' : '#F0C574');
      }
      ls.staticUploaded = false;
    }

    if (count === 0) {
      if (inst && inst.visible) {
        inst.count = 0;
        inst.visible = false;
      }
      if (ribbon && ribbon.visible) {
        ribbon.count = 0;
        ribbon.visible = false;
      }
      if (motes && motes.visible) {
        motes.count = 0;
        motes.visible = false;
      }
    } else if (!reducedMotion || !ls.staticUploaded) {
      const pulseFrontIdx =
        actWaveProgress >= 0 ? actWaveProgress * Math.max(8, count) : -99;

      // 1. Forward-facing golden chevrons along real terrain heights
      if (inst) {
        inst.visible = true;
        inst.count = count;
        for (let i = 0; i < count; i++) {
          const s = samples[i];
          const wave = reducedMotion
            ? 0.9
            : 0.72 + 0.28 * Math.sin(t * 3.8 - i * 0.65);
          const actBoost =
            actWaveProgress >= 0
              ? Math.max(0, 1 - Math.abs(i - pulseFrontIdx) * 0.35) * 0.38
              : 0;
          const sc = 0.86 + wave * 0.24 + actBoost;
          _dummyPos.set(s.x, s.y, s.z);
          _dummyEuler.set(0, s.yaw, 0);
          _dummyQuat.setFromEuler(_dummyEuler);
          _dummyScale.set(sc, 1, sc);
          _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
          inst.setMatrixAt(i, _dummyMat);

          if (rt.isOptionalRoute) {
            _dummyColor.setRGB(
              0.42 + wave * 0.14 + actBoost * 0.25,
              0.78 + wave * 0.14 + actBoost * 0.18,
              0.88 + wave * 0.12,
            );
          } else {
            _dummyColor.setRGB(
              0.94 + wave * 0.06,
              0.76 + wave * 0.15 + actBoost * 0.15,
              0.42 + wave * 0.22 + actBoost * 0.25,
            );
          }
          inst.setColorAt(i, _dummyColor);
        }
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      }

      // 2. Subtle connecting golden light thread segments between trail nodes
      if (ribbon) {
        const segCount = Math.max(0, count - 1);
        ribbon.visible = segCount > 0;
        ribbon.count = segCount;
        for (let i = 0; i < segCount; i++) {
          const a = samples[i];
          const b = samples[i + 1];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const len = Math.hypot(dx, dz);
          const yaw = Math.atan2(dx, dz);
          const midY = (a.y + b.y) * 0.5 - 0.014;
          const pitch = len > 0.05 ? -Math.atan2(b.y - a.y, len) : 0;
          _dummyPos.set((a.x + b.x) * 0.5, midY, (a.z + b.z) * 0.5);
          _dummyEuler.set(pitch, yaw, 0);
          _dummyQuat.setFromEuler(_dummyEuler);
          const wScale = reducedMotion
            ? 0.95
            : 0.78 + 0.24 * Math.sin(t * 3.2 - i * 0.6);
          _dummyScale.set(wScale, 1, Math.max(0.2, len * 0.92));
          _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
          ribbon.setMatrixAt(i, _dummyMat);
        }
        if (segCount > 0) {
          ribbon.instanceMatrix.needsUpdate = true;
        }
      }

      // 3. Softly flowing golden Resonance fragment motes gliding along the route
      if (motes) {
        const moteCount = Math.min(MAX_FLOW_MOTES, Math.max(1, count));
        motes.visible = true;
        motes.count = moteCount;
        for (let mi = 0; mi < moteCount; mi++) {
          const flowU = reducedMotion
            ? (mi + 0.5) / moteCount
            : ((mi / moteCount + t * 0.22) % 1);
          const fIdx = flowU * Math.max(0.01, count - 1);
          const i0 = Math.min(count - 1, Math.floor(fIdx));
          const i1 = Math.min(count - 1, i0 + 1);
          const frac = fIdx - i0;
          const sa = samples[i0];
          const sb = samples[i1];
          const mx = sa.x + (sb.x - sa.x) * frac;
          const mz = sa.z + (sb.z - sa.z) * frac;
          const myBase = sa.y + (sb.y - sa.y) * frac;
          const swaySide = reducedMotion ? 0 : Math.sin(t * 2.6 + mi * 1.4) * 0.14;
          const perpX = Math.cos(sa.yaw);
          const perpZ = -Math.sin(sa.yaw);
          const bobY = reducedMotion
            ? 0.34
            : 0.26 + 0.16 * Math.sin(t * 3.4 + mi * 1.9);
          _dummyPos.set(
            mx + perpX * swaySide,
            myBase + bobY,
            mz + perpZ * swaySide,
          );
          _dummyEuler.set(0, reducedMotion ? sa.yaw : t * 2.1 + mi, 0);
          _dummyQuat.setFromEuler(_dummyEuler);
          const fadeEnd = Math.min(1, Math.min(flowU * 6, (1 - flowU) * 6));
          const mScale = (0.72 + (mi % 3) * 0.18) * fadeEnd;
          _dummyScale.setScalar(mScale);
          _dummyMat.compose(_dummyPos, _dummyQuat, _dummyScale);
          motes.setMatrixAt(mi, _dummyMat);
        }
        motes.instanceMatrix.needsUpdate = true;
      }

      ls.staticUploaded = true;
    }

    // 4. Fractured-Diamond Destination Beacon at the REACHABLE endpoint
    if (destGrp && rt.beaconPos) {
      const [bx, bz] = rt.beaconPos;
      const distToBeacon = Math.hypot(bx - px, bz - pz);
      const hideCloseCombatBeacon = rt.isCombatTarget && distToBeacon < 3.4;
      if (hideCloseCombatBeacon) {
        destGrp.visible = false;
      } else {
        const by = getSupportingSurfaceHeight(
          bx,
          bz,
          rt.mode,
          rt.region,
          rt.memoryRealmActive,
        );
        destGrp.visible = true;
        destGrp.position.set(bx, by, bz);
      }

      if (destRingRef.current) {
        const ringPulse = reducedMotion ? 1.0 : 0.94 + Math.sin(t * 2.8) * 0.08;
        destRingRef.current.scale.set(ringPulse, ringPulse, 1);
      }
      if (destEmblemRef.current) {
        destEmblemRef.current.position.y = reducedMotion
          ? 1.5
          : 1.5 + Math.sin(t * 2.5) * 0.13;
        destEmblemRef.current.rotation.y = reducedMotion ? 0 : t * 1.15;
      }
      if (labelBadgeRef.current) {
        const distText =
          rt.distanceM !== null ? `${rt.distanceM}m` : '';
        const lbl = rt.destinationLabel || 'Objective';
        const nextTxt = distText ? `${lbl} · ${distText}` : lbl;
        if (labelBadgeRef.current.textContent !== nextTxt) {
          labelBadgeRef.current.textContent = nextTxt;
        }
      }
    }

    // 5. Separate High Objective Marker when NEAREST_WAYPOINT differs from raw obstructed target
    if (altGrp) {
      if (
        rt.rawTargetPos &&
        rt.beaconPos &&
        Math.hypot(
          rt.rawTargetPos[0] - rt.beaconPos[0],
          rt.rawTargetPos[1] - rt.beaconPos[1],
        ) > 1.75
      ) {
        altGrp.visible = true;
        altGrp.position.set(
          rt.rawTargetPos[0],
          reducedMotion ? 2.4 : 2.4 + Math.sin(t * 2.8) * 0.15,
          rt.rawTargetPos[1],
        );
        altGrp.rotation.y = reducedMotion ? 0 : -t * 1.4;
      } else {
        altGrp.visible = false;
      }
    }
  });

  const isOpt = trailRef.current.isOptionalRoute;

  return (
    <group>
      {/* Subtle Activation Wave Ring around Kael */}
      <mesh
        ref={actRingRef}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={4}
        visible={false}>
        <ringGeometry args={[0.85, 1.04, 28]} />
        <meshBasicMaterial
          color="#FFE7B0"
          transparent
          opacity={0.62}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Connecting Golden Resonance Light Thread */}
      <instancedMesh
        ref={ribbonInstRef}
        args={[ribbonGeo, undefined, MAX_TRAIL_MARKERS]}
        frustumCulled={false}
        renderOrder={3}
        visible={false}>
        <meshBasicMaterial
          color={isOpt ? '#62CADF' : '#F0C574'}
          transparent
          opacity={0.32}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-3}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Forward-Facing Golden Resonance Chevrons */}
      <instancedMesh
        ref={instRef}
        args={[chevronGeo, undefined, MAX_TRAIL_MARKERS]}
        frustumCulled={false}
        renderOrder={4}
        visible={false}>
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.86}
          side={THREE.DoubleSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-4}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Flowing Luminous Resonance Fragment Motes */}
      <instancedMesh
        ref={moteInstRef}
        args={[moteGeo, undefined, MAX_FLOW_MOTES]}
        frustumCulled={false}
        renderOrder={5}
        visible={false}>
        <meshBasicMaterial
          color={isOpt ? '#A2E4EC' : '#FFE7B0'}
          transparent
          opacity={0.88}
          depthWrite={false}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Fractured-Diamond Reachable Endpoint Beacon + Readable Distance Label */}
      <group ref={destGroupRef} visible={false}>
        <mesh
          ref={destRingRef}
          position={[0, 0.078, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={ringGeo}
          renderOrder={4}>
          <meshBasicMaterial
            color={isOpt ? '#62CADF' : '#F0C574'}
            transparent
            opacity={0.78}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-4}
            toneMapped={false}
          />
        </mesh>
        <mesh
          position={[0, 0.082, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={innerRingGeo}
          renderOrder={4}>
          <meshBasicMaterial
            color="#FFF4D6"
            transparent
            opacity={0.55}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-4}
            toneMapped={false}
          />
        </mesh>

        {/* Original FRACTURED Fractured-Diamond Emblem */}
        <group ref={destEmblemRef} position={[0, 1.5, 0]}>
          <mesh geometry={coreGeo} renderOrder={4}>
            <meshBasicMaterial
              color="#FFE7B0"
              transparent
              opacity={0.92}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            geometry={shardWingGeo}
            position={[-0.22, 0.04, 0]}
            renderOrder={4}>
            <meshBasicMaterial
              color="#ED535F"
              side={THREE.DoubleSide}
              transparent
              opacity={0.82}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
          <mesh
            geometry={shardWingGeo}
            position={[0.22, 0.04, 0]}
            scale={[-1, 1, 1]}
            renderOrder={4}>
            <meshBasicMaterial
              color="#62CADF"
              side={THREE.DoubleSide}
              transparent
              opacity={0.82}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </group>

        {!paused && !cinematicActive && (
          <Html position={[0, 2.25, 0]} center zIndexRange={[10, 0]}>
            <div
              ref={labelBadgeRef}
              className="pointer-events-none select-none px-2 py-0.5 rounded-full bg-[#0B101B]/90 border border-[#F0C574]/80 text-[#FFE7B0] text-[10px] font-black tracking-wide whitespace-nowrap shadow-lg">
              Objective
            </div>
          </Html>
        )}
      </group>

      {/* Secondary High-Elevation Indicator for Actual Obstructed Objective */}
      <mesh
        ref={altTargetRef}
        geometry={coreGeo}
        scale={0.85}
        visible={false}
        renderOrder={4}>
        <meshBasicMaterial
          color="#ED535F"
          transparent
          opacity={0.65}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
});
