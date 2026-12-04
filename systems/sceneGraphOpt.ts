import type React from 'react';
import {useLayoutEffect} from 'react';
import type * as THREE from 'three';

/**
 * Recomputes local and world matrices across a static environmental prop subtree,
 * preserving `matrixAutoUpdate = true` for any animated descendants marked with
 * `userData.dynamicTransform = true` (such as useEnvBatchAnimation targets) while
 * freezing motionless subtrees (`matrixAutoUpdate = false`).
 */
export function invalidateFrozenMatrix(root: THREE.Object3D | null): void {
  if (!root) return;
  const freezeSubtree = (obj: THREE.Object3D, underDynamicParent: boolean) => {
    const isDynamic =
      underDynamicParent || Boolean(obj.userData?.dynamicTransform);
    if (isDynamic) {
      obj.matrixAutoUpdate = true;
      obj.updateMatrix();
    } else {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      freezeSubtree(children[i], isDynamic);
    }
  };
  freezeSubtree(root, false);
  root.updateMatrixWorld(true);
}

/**
 * Freezes local matrix auto-updates for static environmental prop hierarchies after layout,
 * re-validating transforms whenever any transform, upgrade, region, or quality dependency
 * changes, and cleanly restoring `matrixAutoUpdate = true` before reconciliation/unmount.
 */
export function useFreezeStaticMatrix(
  ref: React.RefObject<THREE.Object3D>,
  deps: readonly unknown[] = [],
): void {
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    invalidateFrozenMatrix(root);
    return () => {
      root.traverse((obj) => {
        obj.matrixAutoUpdate = true;
      });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps as unknown[]);
}
