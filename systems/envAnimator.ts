import {useFrame} from '@react-three/fiber';
import React, {createContext, useContext, useEffect, useRef} from 'react';
import * as THREE from 'three';
import {perfMonitor} from './perfTelemetry';

export type EnvAnimKind =
  | 'LANTERN_SWAY'
  | 'BANNER_SWAY'
  | 'TREE_CANOPY'
  | 'ASTROLABE'
  | 'BEACON_RING';

export interface EnvAnimEntry {
  id: number;
  enabled: boolean;
  dynamicParent: boolean;
  kind: EnvAnimKind;
  object: THREE.Object3D;
  phase: number;
  amp: number;
  speed: number;
  baseY: number;
  worldX: number;
  worldZ: number;
  worldPosResolved: boolean;
}

const _worldPosScratch = new THREE.Vector3();

function isWorldVisible(obj: THREE.Object3D): boolean {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

/**
 * Scene-scoped environmental animation registry with O(1) swap-and-pop removal,
 * rotating world-position refresh cursor, parent-visibility culling, and zero per-frame allocations.
 */
export class EnvAnimRegistry {
  public entries: EnvAnimEntry[] = [];
  private idToIndex = new Map<number, number>();
  private nextId = 1;
  private refreshCursor = 0;
  private tickParity = 0;

  register(
    object: THREE.Object3D,
    options: {
      enabled: boolean;
      dynamicParent?: boolean;
      kind: EnvAnimKind;
      phase?: number;
      amp?: number;
      speed?: number;
      baseY?: number;
      posX?: number;
      posZ?: number;
    },
  ): EnvAnimEntry {
    const id = this.nextId++;
    const entry: EnvAnimEntry = {
      id,
      enabled: options.enabled,
      dynamicParent: Boolean(options.dynamicParent),
      kind: options.kind,
      object,
      phase: options.phase ?? 0,
      amp: options.amp ?? 0.055,
      speed: options.speed ?? 1.8,
      baseY: options.baseY ?? 0,
      worldX: options.posX ?? 0,
      worldZ: options.posZ ?? 0,
      worldPosResolved: false,
    };
    this.idToIndex.set(id, this.entries.length);
    this.entries.push(entry);
    return entry;
  }

  unregister(id: number): void {
    const idx = this.idToIndex.get(id);
    if (idx === undefined) return;
    const lastIdx = this.entries.length - 1;
    if (idx !== lastIdx) {
      const moved = this.entries[lastIdx];
      this.entries[idx] = moved;
      this.idToIndex.set(moved.id, idx);
    }
    this.entries.pop();
    this.idToIndex.delete(id);
    if (this.entries.length === 0) {
      this.refreshCursor = 0;
    } else if (this.refreshCursor >= this.entries.length) {
      this.refreshCursor %= this.entries.length;
    }
  }

  clear(): void {
    this.entries.length = 0;
    this.idToIndex.clear();
    this.refreshCursor = 0;
  }

  step(t: number, camX: number, camZ: number): number {
    const len = this.entries.length;
    if (len === 0) return 0;

    this.tickParity = (this.tickParity + 1) & 1;
    // Rotating cursor refreshes up to 2 dynamic/moving entries cleanly per tick across ALL entries
    const refreshBudget = Math.min(len, 2);
    let refreshedThisTick = 0;

    let animatedCount = 0;
    for (let i = 0; i < len; i++) {
      const entry = this.entries[i];
      if (!entry.enabled) continue;
      const obj = entry.object;
      if (!isWorldVisible(obj)) continue;

      const isCursorSlot =
        entry.dynamicParent &&
        refreshedThisTick < refreshBudget &&
        i === this.refreshCursor;
      if (!entry.worldPosResolved || isCursorSlot) {
        obj.getWorldPosition(_worldPosScratch);
        entry.worldX = _worldPosScratch.x;
        entry.worldZ = _worldPosScratch.z;
        entry.worldPosResolved = true;
        if (isCursorSlot) {
          refreshedThisTick += 1;
          this.refreshCursor = (this.refreshCursor + 1) % len;
        }
      }

      const dx = camX - entry.worldX;
      const dz = camZ - entry.worldZ;
      const dSq = dx * dx + dz * dz;
      // Skip distant background oscillations (>36m) and stagger mid-far (>22m)
      if (dSq > 1296) continue;
      if (dSq > 484 && (i & 1) !== this.tickParity) continue;

      animatedCount += 1;
      switch (entry.kind) {
        case 'LANTERN_SWAY':
          obj.rotation.z = Math.sin(t * entry.speed + entry.phase) * entry.amp;
          break;
        case 'BANNER_SWAY':
          obj.rotation.x = Math.sin(t * entry.speed + entry.phase) * entry.amp;
          break;
        case 'TREE_CANOPY':
          obj.rotation.z = Math.sin(t * entry.speed + entry.phase) * entry.amp;
          obj.rotation.x =
            Math.cos(t * (entry.speed * 0.85) + entry.phase) *
            (entry.amp * 0.68);
          break;
        case 'ASTROLABE':
          obj.rotation.y = t * entry.speed;
          obj.position.y = entry.baseY + Math.sin(t * 2.1 + entry.phase) * 0.06;
          break;
        case 'BEACON_RING': {
          const pulse = 1 + Math.sin(t * entry.speed) * entry.amp;
          obj.scale.set(pulse, pulse, 1);
          break;
        }
      }
    }

    if (refreshedThisTick === 0 && len > 0) {
      this.refreshCursor = (this.refreshCursor + 1) % len;
    }
    return animatedCount;
  }
}

export function createEnvAnimRegistry(): EnvAnimRegistry {
  return new EnvAnimRegistry();
}

const defaultEnvRegistry = new EnvAnimRegistry();
const EnvAnimContext = createContext<EnvAnimRegistry>(defaultEnvRegistry);

function useEnvRegistry(): EnvAnimRegistry {
  return useContext(EnvAnimContext) as EnvAnimRegistry;
}

export function EnvAnimProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const registryRef = useRef<EnvAnimRegistry | null>(null);
  if (!registryRef.current) {
    registryRef.current = new EnvAnimRegistry();
  }
  useEffect(() => {
    const reg = registryRef.current!;
    return () => {
      reg.clear();
    };
  }, []);
  return React.createElement(
    EnvAnimContext.Provider,
    {value: registryRef.current},
    children,
  );
}

/**
 * Registers an environmental object with its owning scene's EnvAnimRegistry.
 * Pausing/resuming mutates `entry.enabled` in-place rather than churning registry entries.
 */
export function useEnvBatchAnimation(
  objectRef: React.RefObject<THREE.Object3D>,
  options: {
    enabled: boolean;
    dynamicParent?: boolean;
    kind: EnvAnimKind;
    phase?: number;
    amp?: number;
    speed?: number;
    baseY?: number;
    posX?: number;
    posZ?: number;
  },
) {
  const registry = useEnvRegistry();
  const {
    enabled,
    dynamicParent = false,
    kind,
    phase = 0,
    amp = 0.055,
    speed = 1.8,
    baseY = 0,
    posX = 0,
    posZ = 0,
  } = options;
  const entryRef = useRef<EnvAnimEntry | null>(null);

  useEffect(() => {
    const obj = objectRef.current;
    if (!obj) return;
    obj.userData.dynamicTransform = true;
    obj.matrixAutoUpdate = true;
    const entry = registry.register(obj, {
      enabled,
      dynamicParent,
      kind,
      phase,
      amp,
      speed,
      baseY,
      posX,
      posZ,
    });
    entryRef.current = entry;
    return () => {
      registry.unregister(entry.id);
      entryRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [registry, objectRef, kind]);

  if (entryRef.current) {
    entryRef.current.enabled = enabled;
    entryRef.current.dynamicParent = dynamicParent;
    entryRef.current.phase = phase;
    entryRef.current.amp = amp;
    entryRef.current.speed = speed;
    entryRef.current.baseY = baseY;
  }
}

/**
 * Scene-scoped centralized per-frame animator for lanterns, banners, tree canopies,
 * astrolabes, and beacons.
 */
export function EnvBatchAnimator({paused}: {paused: boolean}) {
  const registry = useEnvRegistry();

  useFrame(({clock, camera}) => {
    if (paused || registry.entries.length === 0) return;
    const detailed = perfMonitor.isDetailedEnabled();
    const t0 = detailed ? performance.now() : 0;
    registry.step(clock.getElapsedTime(), camera.position.x, camera.position.z);
    if (detailed) perfMonitor.addEnvAnimMs(performance.now() - t0);
  });

  return null;
}
