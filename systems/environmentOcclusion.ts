import {useFrame} from '@react-three/fiber';
import type React from 'react';
import {useEffect} from 'react';
import * as THREE from 'three';
import type {ArenaThemeId} from '../types';
import {getRegionObstacles} from './expeditionDirector';

export type OcclusionCategory =
  | 'ROOF'
  | 'WALL'
  | 'AWNING'
  | 'FOLIAGE'
  | 'ORNAMENT';

export interface LocalBoxBounds {
  min: readonly [number, number, number];
  max: readonly [number, number, number];
}

interface SavedMaterialState {
  mat: THREE.Material;
  origTransparent: boolean;
  origOpacity: number;
  origDepthWrite: boolean;
  origAlphaTest: number;
  origRenderOrder: number;
}

interface OccluderEntry {
  id: number;
  object: THREE.Object3D;
  category: OcclusionCategory;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  localCx: number;
  localCy: number;
  localCz: number;
  localRadius: number;
  worldCx: number;
  worldCy: number;
  worldCz: number;
  worldRadiusSq: number;
  fadedOpacity: number;
  fadeRate: number;
  currentOpacity: number;
  appliedOpacity: number;
  materials: SavedMaterialState[];
  dynamicTransform: boolean;
  invMatrix: THREE.Matrix4;
  matrixRefreshLeft: number;
}

const registry = new Map<number, OccluderEntry>();
let nextOccluderId = 1;

// Pre-allocated zero-GC scratch objects for per-frame segment-vs-OBB tests
const _camLocal = new THREE.Vector3();
const _targetWorld = new THREE.Vector3();
const _targetLocal = new THREE.Vector3();
const _segDir = new THREE.Vector3();
const _candCam = new THREE.Vector3();
const _bestCam = new THREE.Vector3();
const _midStep = new THREE.Vector3();

// Sample heights on Kael (hips, torso center, head) so partial visibility issues are reliably detected
const SAMPLE_OFFSETS_Y = [0.45, 0.92, 1.48] as const;

/** Immediately restores all registered occluder materials (e.g. on scene transitions). */
export function restoreAllRegisteredOccluders(): void {
  registry.forEach((entry) => {
    entry.currentOpacity = 1;
    entry.appliedOpacity = 1;
    restoreMaterials(entry);
  });
}

function isPointOrSegmentObstructedByStaticMap(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  region: ArenaThemeId,
  skipArrivalGate = false,
): boolean {
  const obstacles = getRegionObstacles(region);
  const pad = 0.72;
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;

  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    // Region obstacle boxes (buildings, pillars, carriages, pavilions, spires)
    const minX = o.minX - pad;
    const maxX = o.maxX + pad;
    const minZ = o.minZ - pad;
    const maxZ = o.maxZ + pad;
    const maxY = 8.8;
    if (
      ax >= minX &&
      ax <= maxX &&
      az >= minZ &&
      az <= maxZ &&
      ay <= maxY
    ) {
      return true;
    }
    if (
      segmentIntersectsLocalBox(
        ax,
        ay,
        az,
        dx,
        dy,
        dz,
        minX,
        0,
        minZ,
        maxX,
        maxY,
        maxZ,
      )
    ) {
      return true;
    }
  }

  // Lantern Crossing Arrival Gate overhead roof & beam volume [z ~ 21.8, y ~ 3.2..5.0]
  if (!skipArrivalGate && region === 'LANTERN_CROSSING') {
    const gMinX = -4.5;
    const gMaxX = 4.5;
    const gMinY = 3.2;
    const gMaxY = 5.1;
    const gMinZ = 20.4;
    const gMaxZ = 23.2;
    if (
      (ax >= gMinX && ax <= gMaxX && ay >= gMinY && ay <= gMaxY && az >= gMinZ && az <= gMaxZ) ||
      segmentIntersectsLocalBox(
        ax,
        ay,
        az,
        dx,
        dy,
        dz,
        gMinX,
        gMinY,
        gMinZ,
        gMaxX,
        gMaxY,
        gMaxZ,
      )
    ) {
      return true;
    }
  }

  // Check registered ROOF / WALL occluders whose world matrices are valid
  let occluderHit = false;
  registry.forEach((entry) => {
    if (occluderHit || !entry.object.visible) return;
    if (entry.category !== 'ROOF' && entry.category !== 'WALL') return;
    entry.object.updateWorldMatrix(true, false);
    entry.invMatrix.copy(entry.object.matrixWorld).invert();
    _camLocal.set(ax, ay, az).applyMatrix4(entry.invMatrix);
    _targetLocal.set(bx, by, bz).applyMatrix4(entry.invMatrix);
    _segDir.subVectors(_targetLocal, _camLocal);
    if (
      segmentIntersectsLocalBox(
        _camLocal.x,
        _camLocal.y,
        _camLocal.z,
        _segDir.x,
        _segDir.y,
        _segDir.z,
        entry.minX,
        entry.minY,
        entry.minZ,
        entry.maxX,
        entry.maxY,
        entry.maxZ,
      )
    ) {
      occluderHit = true;
    }
  });
  return occluderHit;
}

/**
 * Validates and adjusts a cinematic camera position + trajectory against all regional
 * buildings, walls, pillars, and the Lantern Crossing Arrival Gate roof so neither
 * the camera destination nor its interpolated movement passes through or behind roofs/walls.
 */
export function resolveSafeCinematicCameraPosition(
  prevCam: {x: number; y: number; z: number},
  desiredCam: {x: number; y: number; z: number},
  subject: {x: number; y: number; z: number},
  region: ArenaThemeId,
  outCam: THREE.Vector3,
): THREE.Vector3 {
  const clampedX = Math.max(-22.8, Math.min(22.8, desiredCam.x));
  const clampedY = Math.max(0.75, desiredCam.y);
  const clampedZ = Math.max(-22.8, Math.min(23.5, desiredCam.z));

  const subjY = Math.max(0.85, subject.y);
  const desiredBlocked = isPointOrSegmentObstructedByStaticMap(
    clampedX,
    clampedY,
    clampedZ,
    subject.x,
    subjY,
    subject.z,
    region,
  );

  // Also check interpolated path midpoint from prevCam -> desiredCam so camera never tunnels through walls
  _midStep.set(
    (prevCam.x + clampedX) * 0.5,
    (prevCam.y + clampedY) * 0.5,
    (prevCam.z + clampedZ) * 0.5,
  );
  const pathBlocked = isPointOrSegmentObstructedByStaticMap(
    prevCam.x,
    prevCam.y,
    prevCam.z,
    clampedX,
    clampedY,
    clampedZ,
    region,
  );

  if (!desiredBlocked && !pathBlocked) {
    return outCam.set(clampedX, clampedY, clampedZ);
  }

  // Search nearby clean vantage points (closer pull-in, raised angle, slight yaw orbit)
  const dx = clampedX - subject.x;
  const dz = clampedZ - subject.z;
  const baseDist = Math.hypot(dx, dz) || 1.8;
  const baseYaw = Math.atan2(dx, dz);

  const yawOffsets = [0, 0.35, -0.35, 0.72, -0.72, 1.15, -1.15, Math.PI * 0.5, -Math.PI * 0.5];
  const distScales = [1.0, 0.76, 0.56, 1.18];
  const heightOffsets = [0, 1.35, 2.7, -0.35];

  let bestDistSq = Infinity;
  let found = false;

  for (let hi = 0; hi < heightOffsets.length; hi++) {
    for (let di = 0; di < distScales.length; di++) {
      for (let yi = 0; yi < yawOffsets.length; yi++) {
        const yAng = baseYaw + yawOffsets[yi];
        const r = Math.max(1.05, baseDist * distScales[di]);
        const cx = Math.max(-22.8, Math.min(22.8, subject.x + Math.sin(yAng) * r));
        const cz = Math.max(-22.8, Math.min(23.5, subject.z + Math.cos(yAng) * r));
        const cy = Math.max(0.85, clampedY + heightOffsets[hi]);

        if (
          isPointOrSegmentObstructedByStaticMap(
            cx,
            cy,
            cz,
            subject.x,
            subjY,
            subject.z,
            region,
          )
        ) {
          continue;
        }
        const costSq =
          (cx - clampedX) * (cx - clampedX) +
          (cy - clampedY) * (cy - clampedY) * 1.4 +
          (cz - clampedZ) * (cz - clampedZ);
        if (costSq < bestDistSq) {
          bestDistSq = costSq;
          _bestCam.set(cx, cy, cz);
          found = true;
        }
      }
    }
    if (found) break;
  }

  if (found) {
    return outCam.copy(_bestCam);
  }
  return outCam.set(clampedX, Math.max(clampedY, 5.4), clampedZ);
}

function collectFadeableMaterials(
  root: THREE.Object3D,
  fadeAllMeshes: boolean,
): SavedMaterialState[] {
  const seen = new Set<THREE.Material>();
  const out: SavedMaterialState[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) || !obj.material) return;
    if (!fadeAllMeshes && !obj.userData?.fadeable) return;
    const list = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of list) {
      if (seen.has(mat)) continue;
      seen.add(mat);
      out.push({
        mat,
        origTransparent: mat.transparent,
        origOpacity: mat.opacity,
        origDepthWrite: mat.depthWrite,
        origAlphaTest: mat.alphaTest,
        origRenderOrder: obj.renderOrder,
      });
    }
  });
  return out;
}

function restoreMaterials(entry: OccluderEntry) {
  for (let i = 0; i < entry.materials.length; i++) {
    const s = entry.materials[i];
    const m = s.mat;
    let needsUpdate = false;
    if (m.transparent !== s.origTransparent) {
      m.transparent = s.origTransparent;
      needsUpdate = true;
    }
    if (m.depthWrite !== s.origDepthWrite) {
      m.depthWrite = s.origDepthWrite;
    }
    if (m.alphaTest !== s.origAlphaTest) {
      m.alphaTest = s.origAlphaTest;
      needsUpdate = true;
    }
    m.opacity = s.origOpacity;
    if (needsUpdate) m.needsUpdate = true;
  }
}

function applyOpacityToEntry(entry: OccluderEntry, op: number) {
  if (op >= 0.992) {
    restoreMaterials(entry);
    entry.appliedOpacity = 1;
    return;
  }

  for (let i = 0; i < entry.materials.length; i++) {
    const s = entry.materials[i];
    const m = s.mat;
    const nextOpacity = s.origOpacity * op;
    let needsUpdate = false;
    if (!m.transparent) {
      m.transparent = true;
      needsUpdate = true;
    }
    // Disable depthWrite while faded so Kael behind the cutaway renders cleanly without sorting holes
    if (m.depthWrite) {
      m.depthWrite = false;
    }
    // Preserve original alphaTest for foliage cards so card borders never become solid rectangles
    if (s.origAlphaTest > 0 && m.alphaTest !== s.origAlphaTest) {
      m.alphaTest = s.origAlphaTest;
      needsUpdate = true;
    }
    m.opacity = nextOpacity;
    if (needsUpdate) m.needsUpdate = true;
  }
  entry.appliedOpacity = op;
}

/**
 * Exact slab intersection test for segment P(t) = camLocal + t * segDir, t in [0.02, 0.96],
 * against the occluder's local axis-aligned bounding box (representing its world OBB).
 */
function segmentIntersectsLocalBox(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
): boolean {
  let tMin = 0.02;
  let tMax = 0.96;

  // X slab
  if (Math.abs(dx) < 1e-6) {
    if (ox < minX || ox > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - ox) * inv;
    let t2 = (maxX - ox) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  // Y slab
  if (Math.abs(dy) < 1e-6) {
    if (oy < minY || oy > maxY) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - oy) * inv;
    let t2 = (maxY - oy) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  // Z slab
  if (Math.abs(dz) < 1e-6) {
    if (oz < minZ || oz > maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (minZ - oz) * inv;
    let t2 = (maxZ - oz) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }

  return tMax >= tMin;
}

/**
 * Registers a Three.js Object3D subtree as a camera-aware visual occluder.
 * Captures each material's original transparency/depthWrite/alphaTest/opacity settings,
 * fades smoothly only when obstructing camera-to-Kael sightlines, and restores cleanly on unmount.
 */
export function useCameraOcclusion(
  objectRef: React.RefObject<THREE.Object3D>,
  options: {
    enabled: boolean;
    category: OcclusionCategory;
    localBounds: LocalBoxBounds;
    fadedOpacity?: number;
    fadeRate?: number;
    fadeAllMeshes?: boolean;
    dynamicTransform?: boolean;
    depsKey?: string | number;
  },
) {
  const {
    enabled,
    category,
    localBounds,
    fadedOpacity = category === 'WALL' ? 0.3 : 0.24,
    fadeRate = 9.5,
    fadeAllMeshes = true,
    dynamicTransform = false,
    depsKey = 0,
  } = options;

  const minX = localBounds.min[0];
  const minY = localBounds.min[1];
  const minZ = localBounds.min[2];
  const maxX = localBounds.max[0];
  const maxY = localBounds.max[1];
  const maxZ = localBounds.max[2];

  useEffect(() => {
    if (!enabled) return;
    const obj = objectRef.current;
    if (!obj) return;

    const materials = collectFadeableMaterials(obj, fadeAllMeshes);
    if (materials.length === 0) return;

    const id = nextOccluderId++;
    const localCx = (minX + maxX) * 0.5;
    const localCy = (minY + maxY) * 0.5;
    const localCz = (minZ + maxZ) * 0.5;
    const localRadius =
      Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5 + 0.65;
    const entry: OccluderEntry = {
      id,
      object: obj,
      category,
      minX,
      minY,
      minZ,
      maxX,
      maxY,
      maxZ,
      localCx,
      localCy,
      localCz,
      localRadius,
      worldCx: 0,
      worldCy: 0,
      worldCz: 0,
      worldRadiusSq: localRadius * localRadius,
      fadedOpacity,
      fadeRate,
      currentOpacity: 1,
      appliedOpacity: 1,
      materials,
      dynamicTransform,
      invMatrix: new THREE.Matrix4(),
      matrixRefreshLeft: 15,
    };

    registry.set(id, entry);
    return () => {
      restoreMaterials(entry);
      registry.delete(id);
    };
  }, [
    objectRef,
    enabled,
    category,
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    fadedOpacity,
    fadeRate,
    fadeAllMeshes,
    dynamicTransform,
    depsKey,
  ]);
}

/**
 * Single centralized per-frame occlusion evaluator mounted inside `<Scene>`.
 * Zero geometry/material/vector allocations per frame; supports arbitrary camera angles,
 * rotations, zoom levels, and aspect ratios.
 */
export function OcclusionManager({
  playerPosRef,
  enabled,
  paused,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  enabled: boolean;
  paused: boolean;
}) {
  useFrame(({camera}, delta) => {
    if (paused || registry.size === 0) return;
    const dt = Math.min(delta, 0.05);
    const camPos = camera.position;
    const pPos = playerPosRef.current;
    const segAx = camPos.x;
    const segAy = camPos.y;
    const segAz = camPos.z;
    const segDx = pPos.x - segAx;
    const segDy = pPos.y + 0.9 - segAy;
    const segDz = pPos.z - segAz;
    const segLenSq = segDx * segDx + segDy * segDy + segDz * segDz || 1;

    registry.forEach((entry) => {
      let obstructed = false;

      if (enabled && entry.object.visible) {
        if (entry.matrixRefreshLeft > 0 || entry.dynamicTransform) {
          entry.object.updateWorldMatrix(true, false);
          entry.invMatrix.copy(entry.object.matrixWorld).invert();
          _targetWorld
            .set(entry.localCx, entry.localCy, entry.localCz)
            .applyMatrix4(entry.object.matrixWorld);
          entry.worldCx = _targetWorld.x;
          entry.worldCy = _targetWorld.y;
          entry.worldCz = _targetWorld.z;
          const m = entry.object.matrixWorld.elements;
          const sx = Math.hypot(m[0], m[1], m[2]);
          const sy = Math.hypot(m[4], m[5], m[6]);
          const sz = Math.hypot(m[8], m[9], m[10]);
          const maxScale = Math.max(sx, sy, sz, 1);
          const wr = entry.localRadius * maxScale + 0.95;
          entry.worldRadiusSq = wr * wr;
          if (entry.matrixRefreshLeft > 0) entry.matrixRefreshLeft -= 1;
        }

        // Spatial candidate broad-phase filter: distance from occluder world sphere to camera->Kael segment
        const vx = entry.worldCx - segAx;
        const vy = entry.worldCy - segAy;
        const vz = entry.worldCz - segAz;
        const projT = Math.max(
          0,
          Math.min(1, (vx * segDx + vy * segDy + vz * segDz) / segLenSq),
        );
        const cx = segAx + segDx * projT - entry.worldCx;
        const cy = segAy + segDy * projT - entry.worldCy;
        const cz = segAz + segDz * projT - entry.worldCz;

        if (cx * cx + cy * cy + cz * cz <= entry.worldRadiusSq) {
          _camLocal.copy(camPos).applyMatrix4(entry.invMatrix);

          // Test camera rays to Kael's hips, torso, and head against the occluder's local OBB
          for (let s = 0; s < SAMPLE_OFFSETS_Y.length; s++) {
            _targetWorld.set(pPos.x, pPos.y + SAMPLE_OFFSETS_Y[s], pPos.z);
            _targetLocal.copy(_targetWorld).applyMatrix4(entry.invMatrix);
            _segDir.subVectors(_targetLocal, _camLocal);

            if (
              segmentIntersectsLocalBox(
                _camLocal.x,
                _camLocal.y,
                _camLocal.z,
                _segDir.x,
                _segDir.y,
                _segDir.z,
                entry.minX,
                entry.minY,
                entry.minZ,
                entry.maxX,
                entry.maxY,
                entry.maxZ,
              )
            ) {
              obstructed = true;
              break;
            }
          }
        }
      }

      if (!obstructed && entry.currentOpacity >= 0.999 && entry.appliedOpacity >= 0.999) {
        return;
      }

      const targetOp = obstructed ? entry.fadedOpacity : 1.0;
      const damp = 1 - Math.exp(-entry.fadeRate * dt);
      entry.currentOpacity += (targetOp - entry.currentOpacity) * damp;
      if (Math.abs(entry.currentOpacity - targetOp) < 0.004) {
        entry.currentOpacity = targetOp;
      }

      if (Math.abs(entry.currentOpacity - entry.appliedOpacity) >= 0.008) {
        applyOpacityToEntry(entry, entry.currentOpacity);
      }
    });
  });

  return null;
}
