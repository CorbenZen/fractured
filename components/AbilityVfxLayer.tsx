import {useFrame} from '@react-three/fiber';
import React, {useRef} from 'react';
import * as THREE from 'three';
import type {QualityTier} from '../types';

export type AbilityWorldVfxKind =
  | 'RUPTURE_CRACK'
  | 'SANCTUARY_SEAL'
  | 'LAMENT_RIBBONS'
  | 'FRENZY_SIGIL'
  | 'CONVERGENCE_SEAL'
  | 'CORE_PULSE'
  | 'HEAVY_RING';

export interface AbilityWorldVfxSlot {
  active: boolean;
  kind: AbilityWorldVfxKind;
  x: number;
  z: number;
  rotY: number;
  radius: number;
  life: number;
  maxLife: number;
  colorHex: string;
  secondaryHex: string;
}

export const MAX_ABILITY_WORLD_VFX = 6;

export function createAbilityWorldVfxPool(): AbilityWorldVfxSlot[] {
  return Array.from(
    {length: MAX_ABILITY_WORLD_VFX},
    (): AbilityWorldVfxSlot => ({
      active: false,
      kind: 'RUPTURE_CRACK',
      x: 0,
      z: 0,
      rotY: 0,
      radius: 5.4,
      life: 0,
      maxLife: 0.75,
      colorHex: '#C64C45',
      secondaryHex: '#F27B52',
    }),
  );
}

const CRACK_ANGLES = [0, 1.05, 2.15, 3.22, 4.3, 5.32] as const;

let _vfxSlotGeos: {
  ruptureOuter: THREE.RingGeometry;
  ruptureCrack: THREE.RingGeometry;
  ruptureSpoke: THREE.PlaneGeometry;
  ribbon1: THREE.TorusGeometry;
  ribbon2: THREE.TorusGeometry;
  ribbon3: THREE.TorusGeometry;
  sealHex: THREE.RingGeometry;
  sealInner: THREE.RingGeometry;
  heavyRing: THREE.RingGeometry;
} | null = null;

function getSharedVfxSlotGeos() {
  if (!_vfxSlotGeos) {
    _vfxSlotGeos = {
      ruptureOuter: new THREE.RingGeometry(0.94, 1.0, 12),
      ruptureCrack: new THREE.RingGeometry(0.14, 0.34, 6),
      ruptureSpoke: new THREE.PlaneGeometry(0.72, 0.045),
      ribbon1: new THREE.TorusGeometry(0.96, 0.018, 6, 32),
      ribbon2: new THREE.TorusGeometry(0.82, 0.016, 6, 32),
      ribbon3: new THREE.TorusGeometry(0.64, 0.014, 6, 28),
      sealHex: new THREE.RingGeometry(0.93, 1.0, 6),
      sealInner: new THREE.RingGeometry(0.46, 0.54, 4),
      heavyRing: new THREE.RingGeometry(0.93, 1.0, 28),
    };
  }
  return _vfxSlotGeos;
}

function SingleAbilityVfxSlot({
  slotIdx,
  poolRef,
  quality,
  paused,
}: {
  slotIdx: number;
  poolRef: React.MutableRefObject<AbilityWorldVfxSlot[]>;
  quality: QualityTier;
  paused: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);

  // RUPTURE: Grounded angular fissure spokes + crisp boundary ring
  const ruptureGroupRef = useRef<THREE.Group>(null);
  const ruptureOuterMat = useRef<THREE.MeshBasicMaterial>(null);
  const ruptureCrackMat = useRef<THREE.MeshBasicMaterial>(null);
  const ruptureSpokeMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  // LAMENT & SANCTUARY: Distinct flowing ascending curved energy ribbons
  const ribbonGroupRef = useRef<THREE.Group>(null);
  const ribbonRing1Ref = useRef<THREE.Mesh>(null);
  const ribbonRing2Ref = useRef<THREE.Mesh>(null);
  const ribbonRing3Ref = useRef<THREE.Mesh>(null);
  const ribbonMat1 = useRef<THREE.MeshBasicMaterial>(null);
  const ribbonMat2 = useRef<THREE.MeshBasicMaterial>(null);
  const ribbonMat3 = useRef<THREE.MeshBasicMaterial>(null);

  // CONVERGENCE / CORE_PULSE / FRENZY: Restrained geometric celestial seal
  const sealGroupRef = useRef<THREE.Group>(null);
  const sealHexRef = useRef<THREE.Mesh>(null);
  const sealInnerRef = useRef<THREE.Mesh>(null);
  const sealMat1 = useRef<THREE.MeshBasicMaterial>(null);
  const sealMat2 = useRef<THREE.MeshBasicMaterial>(null);

  // HEAVY_RING: Clean circular weapon boundary ring
  const ringOnlyRef = useRef<THREE.Mesh>(null);
  const ringOnlyMat = useRef<THREE.MeshBasicMaterial>(null);
  const vfxGeos = getSharedVfxSlotGeos();

  useFrame((_, delta) => {
    const slot = poolRef.current[slotIdx];
    const root = rootRef.current;
    if (!root) return;
    if (!slot || !slot.active || slot.life <= 0) {
      root.visible = false;
      if (slot) slot.active = false;
      return;
    }
    if (!paused) {
      slot.life -= Math.min(delta, 0.05);
      if (slot.life <= 0) {
        slot.active = false;
        root.visible = false;
        return;
      }
    }

    root.visible = true;
    // Positioned at y=0.062 cleanly above plazas (0.024) & shadows (0.042), below danger telegraphs (0.076)
    root.position.set(slot.x, 0.062, slot.z);
    root.rotation.y = slot.rotY;

    const p = 1 - slot.life / Math.max(0.01, slot.maxLife); // 0 -> 1
    const fadeOut = Math.min(1, slot.life / Math.max(0.18, slot.maxLife * 0.45));
    const isLow = quality === 'LOW';

    const showRupture = slot.kind === 'RUPTURE_CRACK';
    const showRibbons =
      slot.kind === 'LAMENT_RIBBONS' ||
      slot.kind === 'SANCTUARY_SEAL' ||
      slot.kind === 'CONVERGENCE_SEAL';
    const showSeal =
      slot.kind === 'CONVERGENCE_SEAL' ||
      slot.kind === 'CORE_PULSE' ||
      slot.kind === 'FRENZY_SIGIL';
    const showRingOnly = slot.kind === 'HEAVY_RING';

    if (ruptureGroupRef.current) {
      ruptureGroupRef.current.visible = showRupture;
      if (showRupture) {
        const expand = Math.min(1, p * 3.6);
        const rad = slot.radius * (0.32 + expand * 0.68);
        ruptureGroupRef.current.scale.set(rad, 1, rad);
        if (ruptureOuterMat.current) {
          ruptureOuterMat.current.color.set(slot.colorHex);
          ruptureOuterMat.current.opacity = 0.72 * fadeOut;
        }
        if (ruptureCrackMat.current) {
          ruptureCrackMat.current.color.set(slot.secondaryHex);
          ruptureCrackMat.current.opacity = (isLow ? 0.45 : 0.85) * fadeOut;
        }
        const spokeOp = (isLow ? 0.4 : 0.78) * fadeOut;
        for (let si = 0; si < CRACK_ANGLES.length; si++) {
          const sm = ruptureSpokeMats.current[si];
          if (sm) sm.opacity = spokeOp;
        }
      }
    }

    if (ribbonGroupRef.current) {
      ribbonGroupRef.current.visible =
        showRibbons && (!isLow || slot.kind === 'LAMENT_RIBBONS');
      if (ribbonGroupRef.current.visible) {
        const isLament = slot.kind === 'LAMENT_RIBBONS';
        const isSanctuary = slot.kind === 'SANCTUARY_SEAL';
        const wave = isSanctuary
          ? 0.45 + Math.min(1, p * 1.9) * 0.55
          : 0.24 + Math.min(1, p * 1.38) * 0.76;
        const rad = slot.radius * wave;
        const heightScale = isLament ? 0.9 + p * 1.15 : 0.55 + p * 0.48;
        ribbonGroupRef.current.scale.set(rad, heightScale, rad);
        if (ribbonRing1Ref.current) {
          ribbonRing1Ref.current.rotation.z = p * (isLament ? 3.8 : 2.6);
        }
        if (ribbonRing2Ref.current) {
          ribbonRing2Ref.current.rotation.z = -p * (isLament ? 3.1 : 2.2);
        }
        if (ribbonRing3Ref.current) {
          ribbonRing3Ref.current.visible = isLament || slot.kind === 'CONVERGENCE_SEAL';
          ribbonRing3Ref.current.rotation.z = p * 2.1;
        }
        if (ribbonMat1.current) {
          ribbonMat1.current.color.set(slot.colorHex);
          ribbonMat1.current.opacity = (isSanctuary ? 0.58 : 0.68) * fadeOut;
        }
        if (ribbonMat2.current) {
          ribbonMat2.current.color.set(slot.secondaryHex);
          ribbonMat2.current.opacity = (isSanctuary ? 0.46 : 0.56) * fadeOut;
        }
        if (ribbonMat3.current) {
          ribbonMat3.current.color.set(
            slot.kind === 'CONVERGENCE_SEAL' ? '#F27B52' : '#E3EFE9',
          );
          ribbonMat3.current.opacity = 0.44 * fadeOut;
        }
      }
    }

    if (sealGroupRef.current) {
      sealGroupRef.current.visible = showSeal;
      if (showSeal) {
        const isCore = slot.kind === 'CORE_PULSE';
        const isFrenzy = slot.kind === 'FRENZY_SIGIL';
        const rad =
          slot.radius *
          (isFrenzy
            ? 0.28 + Math.min(1, p * 2.2) * 0.46
            : isCore
              ? 0.3 + Math.min(1, p * 2.0) * 0.65
              : 0.34 + Math.min(1, p * 1.8) * 0.66);
        sealGroupRef.current.scale.set(rad, 1, rad);
        if (sealHexRef.current) {
          sealHexRef.current.rotation.z = p * (isCore ? 3.6 : isFrenzy ? 2.8 : 1.9);
        }
        if (sealInnerRef.current) {
          sealInnerRef.current.rotation.z = -p * (isCore ? 4.2 : 2.4);
        }
        if (sealMat1.current) {
          sealMat1.current.color.set(slot.colorHex);
          sealMat1.current.opacity = (isCore ? 0.62 : 0.7) * fadeOut;
        }
        if (sealMat2.current) {
          sealMat2.current.color.set(slot.secondaryHex);
          sealMat2.current.opacity = (isCore ? 0.52 : 0.56) * fadeOut;
        }
      }
    }

    if (ringOnlyRef.current && ringOnlyMat.current) {
      ringOnlyRef.current.visible = showRingOnly;
      if (showRingOnly) {
        const rad = slot.radius * (0.45 + Math.min(1, p * 2.4) * 0.55);
        ringOnlyRef.current.scale.set(rad, rad, 1);
        ringOnlyMat.current.color.set(slot.colorHex);
        ringOnlyMat.current.opacity = 0.66 * fadeOut;
      }
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* RUPTURE: Radial angular cracks + outer gameplay boundary */}
      <group ref={ruptureGroupRef} visible={false}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} geometry={vfxGeos.ruptureOuter}>
          <meshBasicMaterial
            ref={ruptureOuterMat}
            color="#C64C45"
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2} geometry={vfxGeos.ruptureCrack}>
          <meshBasicMaterial
            ref={ruptureCrackMat}
            color="#FFD29D"
            transparent
            opacity={0.85}
            side={THREE.DoubleSide}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            toneMapped={false}
          />
        </mesh>
        {CRACK_ANGLES.map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.52, 0.01, Math.sin(ang) * 0.52]}
            rotation={[-Math.PI / 2, 0, -ang]}
            renderOrder={2}
            geometry={vfxGeos.ruptureSpoke}>
            <meshBasicMaterial
              ref={(el) => {
                ruptureSpokeMats.current[i] = el;
              }}
              color={i % 2 === 0 ? '#F27B52' : '#FFD29D'}
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* LAMENT / SANCTUARY / CONVERGENCE: Ascending flowing energy ribbons (clearly distinct from Rupture) */}
      <group ref={ribbonGroupRef} visible={false}>
        <mesh
          ref={ribbonRing1Ref}
          position={[0, 0.24, 0]}
          rotation={[-Math.PI / 2 + 0.16, 0, 0]}
          geometry={vfxGeos.ribbon1}>
          <meshBasicMaterial
            ref={ribbonMat1}
            color="#9BD8DD"
            transparent
            opacity={0.66}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={ribbonRing2Ref}
          position={[0, 0.48, 0]}
          rotation={[-Math.PI / 2 - 0.16, 0, 0]}
          geometry={vfxGeos.ribbon2}>
          <meshBasicMaterial
            ref={ribbonMat2}
            color="#E3EFE9"
            transparent
            opacity={0.54}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={ribbonRing3Ref}
          position={[0, 0.72, 0]}
          rotation={[-Math.PI / 2 + 0.1, 0, 0]}
          visible={false}
          geometry={vfxGeos.ribbon3}>
          <meshBasicMaterial
            ref={ribbonMat3}
            color="#E3EFE9"
            transparent
            opacity={0.44}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* CONVERGENCE / CORE DISCHARGE / FRENZY: Restrained Geometric Seal (never obscures arena) */}
      <group ref={sealGroupRef} visible={false}>
        <mesh
          ref={sealHexRef}
          position={[0, 0.008, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
          geometry={vfxGeos.sealHex}>
          <meshBasicMaterial
            ref={sealMat1}
            color="#DDBB79"
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={sealInnerRef}
          position={[0, 0.012, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}
          geometry={vfxGeos.sealInner}>
          <meshBasicMaterial
            ref={sealMat2}
            color="#72C6DE"
            transparent
            opacity={0.58}
            side={THREE.DoubleSide}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* HEAVY ATTACK: Accurate circular area boundary ring */}
      <mesh
        ref={ringOnlyRef}
        position={[0, 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}
        visible={false}
        geometry={vfxGeos.heavyRing}>
        <meshBasicMaterial
          ref={ringOnlyMat}
          color="#E06464"
          transparent
          opacity={0.7}
          side={THREE.DoubleSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export const AbilityVfxLayer = React.memo(function AbilityVfxLayer({
  poolRef,
  quality,
  paused,
}: {
  poolRef: React.MutableRefObject<AbilityWorldVfxSlot[]>;
  quality: QualityTier;
  paused: boolean;
}) {
  return (
    <group>
      {Array.from({length: MAX_ABILITY_WORLD_VFX}, (_, i) => (
        <SingleAbilityVfxSlot
          key={i}
          slotIdx={i}
          poolRef={poolRef}
          quality={quality}
          paused={paused}
        />
      ))}
    </group>
  );
});
