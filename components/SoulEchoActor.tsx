import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {WeaponId} from '../types';
import {getKaelGeometries} from './KaelGeometries';

export interface SoulEchoRuntime {
  active: boolean;
  mode: 'RAGE' | 'SORROW';
  weapon: WeaponId;
  x: number;
  z: number;
  rotY: number;
  life: number;
  maxLife: number;
  strikeTimer: number;
  strikePulse: number; // 1 -> 0 synchronized to each follow-up strike event
}

const COL_RAGE_HEX = new THREE.Color('#F27B52');
const COL_RAGE_DEEP = new THREE.Color('#C64C45');
const COL_SORROW_HEX = new THREE.Color('#6599B1');
const COL_SORROW_GLOW = new THREE.Color('#9BD8DD');
const COL_GOLD = new THREE.Color('#F3CE80');

/**
 * Refined translucent non-recursive Soul Echo apparition left behind on timed Soul Switches [Q].
 * Sculpted silhouette with articulated spectral arms that synchronize directly with Rage follow-up
 * strikes and Sorrow protective ward pulses — zero wireframe placeholders.
 */
export const SoulEchoActor = React.memo(function SoulEchoActor({
  echoRef,
  paused,
}: {
  echoRef: React.MutableRefObject<SoulEchoRuntime>;
  paused: boolean;
}) {
  const kaelGeos = useMemo(() => getKaelGeometries(), []);
  const rootRef = useRef<THREE.Group>(null);
  const slashRef = useRef<THREE.Mesh>(null);
  const slash2Ref = useRef<THREE.Mesh>(null);
  const bowHaloRef = useRef<THREE.Mesh>(null);
  const wardRef = useRef<THREE.Mesh>(null);
  const wardRibbonRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const scarfRef = useRef<THREE.Mesh>(null);

  const sealMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const coatMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const trimMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const headMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const armMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const slashMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const slash2MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const bowHaloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const wardMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const wardRibbonMatRef = useRef<THREE.MeshBasicMaterial>(null);

  useFrame(({clock}, delta) => {
    const e = echoRef.current;
    const root = rootRef.current;
    if (!root) return;
    root.visible = e.active && e.life > 0;
    if (!root.visible || paused) return;

    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();
    if (e.strikePulse > 0) {
      e.strikePulse = Math.max(0, e.strikePulse - dt * 2.8);
    }

    root.position.set(e.x, 0, e.z);
    root.rotation.y = e.rotY;

    const age = e.maxLife - e.life;
    const intro = Math.min(1, age / 0.14);
    const fade = Math.min(1, e.life / 0.45) * intro;
    const isRage = e.mode === 'RAGE';
    const pulse = e.strikePulse;
    const primaryCol = isRage ? COL_RAGE_HEX : COL_SORROW_GLOW;
    const bodyCol = isRage ? COL_RAGE_DEEP : COL_SORROW_HEX;

    if (sealMatRef.current) {
      sealMatRef.current.color.copy(primaryCol);
      sealMatRef.current.opacity = (0.68 + pulse * 0.24) * fade;
    }
    if (coatMatRef.current) {
      coatMatRef.current.color.copy(bodyCol);
      coatMatRef.current.opacity = 0.52 * fade;
    }
    if (trimMatRef.current) {
      trimMatRef.current.color.copy(isRage ? COL_RAGE_HEX : COL_GOLD);
      trimMatRef.current.opacity = (0.64 + pulse * 0.24) * fade;
    }
    if (headMatRef.current) {
      headMatRef.current.color.copy(primaryCol);
      headMatRef.current.opacity = 0.56 * fade;
    }
    if (armMatRef.current) {
      armMatRef.current.color.copy(primaryCol);
      armMatRef.current.opacity = (0.58 + pulse * 0.28) * fade;
    }
    if (slashMatRef.current) {
      slashMatRef.current.color.copy(COL_RAGE_HEX);
      slashMatRef.current.opacity = (0.35 + pulse * 0.55) * fade;
    }
    if (slash2MatRef.current) {
      slash2MatRef.current.color.copy(COL_GOLD);
      slash2MatRef.current.opacity = (0.3 + pulse * 0.52) * fade;
    }
    if (bowHaloMatRef.current) {
      bowHaloMatRef.current.color.copy(isRage ? COL_RAGE_HEX : COL_SORROW_GLOW);
      bowHaloMatRef.current.opacity = (0.45 + pulse * 0.45) * fade;
    }
    if (wardMatRef.current) {
      wardMatRef.current.opacity = (0.48 + Math.sin(t * 5.2) * 0.1) * fade;
    }
    if (wardRibbonMatRef.current) {
      wardRibbonMatRef.current.opacity = 0.52 * fade;
    }

    if (bodyRef.current) {
      const bob = Math.sin(t * (isRage ? 8.5 : 5.2)) * (isRage ? 0.03 : 0.045);
      // Distinct posture without relying on color: Rage lunges forward on each synchronized strike; Sorrow holds upright poise
      const lungeZ = isRage ? -pulse * 0.24 : 0;
      bodyRef.current.position.set(0, (isRage ? -0.05 : 0.02) + bob, lungeZ);
      bodyRef.current.rotation.x = isRage ? -0.18 - pulse * 0.16 : -0.03;
      bodyRef.current.rotation.y = isRage ? (0.5 - pulse) * 0.65 : 0;
      const sc = 0.88 + fade * 0.14;
      bodyRef.current.scale.set(sc, sc, sc);
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (isRage) {
        if (e.weapon === 'SPIRIT_BOW') {
          leftArmRef.current.rotation.set(1.42, 0.35, 0);
          rightArmRef.current.rotation.set(1.15 - pulse * 0.45, -0.35, 0.4);
        } else if (e.weapon === 'TWIN_BLADES') {
          leftArmRef.current.rotation.set(1.1 + pulse * 0.7, 0.4 - pulse * 0.9, -0.35);
          rightArmRef.current.rotation.set(1.1 + pulse * 0.7, -0.4 + pulse * 0.9, 0.35);
        } else {
          leftArmRef.current.rotation.set(0.35 - pulse * 0.5, 0, -0.3);
          rightArmRef.current.rotation.set(0.75 + pulse * 1.15, (0.5 - pulse) * 0.8, 0.25);
        }
      } else {
        // Sorrow open-palm protective poise
        const wave = Math.sin(t * 3.8) * 0.08;
        leftArmRef.current.rotation.set(0.95 + wave, 0.2, -0.58);
        rightArmRef.current.rotation.set(0.95 - wave, -0.2, 0.58);
      }
    }

    if (scarfRef.current) {
      scarfRef.current.rotation.x =
        -(0.45 + pulse * 0.35) + Math.sin(t * 11) * 0.14;
    }

    const isBow = e.weapon === 'SPIRIT_BOW';
    const isTwins = e.weapon === 'TWIN_BLADES';
    if (slashRef.current) {
      slashRef.current.visible = isRage && !isBow && pulse > 0.05;
      if (slashRef.current.visible) {
        slashRef.current.rotation.z = (1 - pulse) * 2.2 - 1.1;
        const scaleReach =
          e.weapon === 'SCYTHE' || e.weapon === 'GRAVITY_HAMMER' ? 1.28 : 1.02;
        slashRef.current.scale.setScalar(scaleReach);
      }
    }
    if (slash2Ref.current) {
      slash2Ref.current.visible = isRage && isTwins && pulse > 0.05;
      if (slash2Ref.current.visible) {
        slash2Ref.current.rotation.z = -(1 - pulse) * 2.2 + 1.1;
      }
    }
    if (bowHaloRef.current) {
      bowHaloRef.current.visible = isRage && isBow;
      if (bowHaloRef.current.visible) {
        const sc = 0.65 + (1 - pulse) * 0.55;
        bowHaloRef.current.scale.setScalar(sc);
        bowHaloRef.current.rotation.z = t * 4.2;
      }
    }

    if (wardRef.current) {
      wardRef.current.visible = !isRage;
      if (!isRage) {
        wardRef.current.rotation.z = -t * 1.8;
      }
    }
    if (wardRibbonRef.current) {
      wardRibbonRef.current.visible = !isRage;
      if (!isRage) {
        wardRibbonRef.current.rotation.y = t * 2.2;
      }
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      {/* Ground Soul Echo Hexagonal Seal */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.96, 6]} />
        <meshBasicMaterial
          ref={sealMatRef}
          color="#F27B52"
          transparent
          opacity={0.72}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Azure Sanctuary Ward Ring & Orbiting Ribbon (Matches actual 3.8m Echo Ward!) */}
      <mesh
        ref={wardRef}
        position={[0, 0.05, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        visible={false}>
        <ringGeometry args={[3.5, 3.85, 28]} />
        <meshBasicMaterial
          ref={wardMatRef}
          color="#9BD8DD"
          transparent
          opacity={0.54}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh
        ref={wardRibbonRef}
        position={[0, 0.78, 0]}
        rotation={[0.28, 0, 0.22]}
        visible={false}>
        <torusGeometry args={[1.35, 0.025, 6, 28]} />
        <meshBasicMaterial
          ref={wardRibbonMatRef}
          color="#E3EFE9"
          transparent
          opacity={0.52}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Sculpted Translucent FRACTURED VANGUARD Kael Apparition Silhouette */}
      <group ref={bodyRef}>
        {/* Flared Swallowtail Coat & Lower Legs */}
        <mesh
          geometry={kaelGeos.coatTailBackGeo}
          position={[0, 0.74, 0.1]}
          rotation={[-0.18, 0, 0]}>
          <meshBasicMaterial
            ref={coatMatRef}
            color="#C64C45"
            transparent
            opacity={0.52}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[-0.1, 0.36, 0]}>
          <capsuleGeometry args={[0.056, 0.56, 4, 8]} />
          <meshBasicMaterial
            color="#C64C45"
            transparent
            opacity={0.42}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0.1, 0.36, 0]}>
          <capsuleGeometry args={[0.056, 0.56, 4, 8]} />
          <meshBasicMaterial
            color="#C64C45"
            transparent
            opacity={0.42}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Upper Torso Coat Shell & High Collar */}
        <mesh geometry={kaelGeos.coatShellGeo} position={[0, 0.74, 0]}>
          <meshBasicMaterial
            ref={trimMatRef}
            color="#F27B52"
            transparent
            opacity={0.62}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh geometry={kaelGeos.highCollarGeo} position={[0, 1.14, 0.01]}>
          <meshBasicMaterial
            color="#F3CE80"
            transparent
            opacity={0.48}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Articulated Spectral Arms (Synchronized with Strikes & Wards) */}
        <mesh
          ref={leftArmRef}
          position={[-0.21, 1.12, 0]}
          rotation={[0.4, 0, -0.3]}>
          <capsuleGeometry args={[0.048, 0.38, 4, 8]} />
          <meshBasicMaterial
            ref={armMatRef}
            color="#F27B52"
            transparent
            opacity={0.62}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          ref={rightArmRef}
          position={[0.21, 1.12, 0]}
          rotation={[0.7, 0, 0.3]}>
          <capsuleGeometry args={[0.052, 0.38, 4, 8]} />
          <meshBasicMaterial
            color="#F3CE80"
            transparent
            opacity={0.6}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Sculpted Left Shoulder Pauldron Accent */}
        <mesh
          geometry={kaelGeos.pauldronUpperGeo}
          position={[-0.205, 1.17, 0]}
          rotation={[0, 0, 0.22]}>
          <meshBasicMaterial
            color="#F3CE80"
            transparent
            opacity={0.5}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Flowing Spectral Scarf Ribbon */}
        <mesh
          ref={scarfRef}
          geometry={kaelGeos.scarfRibbonGeo}
          position={[0.07, 1.15, 0.14]}
          rotation={[-0.45, 0, 0]}
          scale={[1.0, 1.9, 1.0]}>
          <meshBasicMaterial
            color="#F3CE80"
            transparent
            opacity={0.58}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Sculpted Mature Head Silhouette + Swept Hair Crown */}
        <mesh geometry={kaelGeos.headGeo} position={[0, 1.355, -0.008]}>
          <meshBasicMaterial
            ref={headMatRef}
            color="#F27B52"
            transparent
            opacity={0.58}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh
          geometry={kaelGeos.strandBackLayer}
          position={[0, 1.45, 0.12]}
          rotation={[-0.24, 0, 0]}>
          <meshBasicMaterial
            color="#F5EDE0"
            transparent
            opacity={0.44}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Glowing Divided-Soul Chest Core */}
        <mesh position={[0, 1.045, -0.14]} rotation={[0, 0, Math.PI / 4]}>
          <octahedronGeometry args={[0.068, 0]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>

        {/* Synchronized Rage Follow-Up Crescent Arc */}
        <mesh
          ref={slashRef}
          position={[0, 0.78, -0.45]}
          rotation={[-Math.PI / 2, 0, 0]}
          visible={false}>
          <ringGeometry args={[1.15, 2.45, 24, 1, -1.05, 2.1]} />
          <meshBasicMaterial
            ref={slashMatRef}
            color="#F27B52"
            transparent
            opacity={0.76}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Secondary Twin-Blade Cross Arc */}
        <mesh
          ref={slash2Ref}
          position={[0, 0.86, -0.45]}
          rotation={[-Math.PI / 2 + 0.35, 0, 0]}
          visible={false}>
          <ringGeometry args={[1.05, 2.1, 22, 1, -1.0, 2.0]} />
          <meshBasicMaterial
            ref={slash2MatRef}
            color="#F3CE80"
            transparent
            opacity={0.64}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        {/* Spirit Bow Echo Aiming Halo */}
        <mesh
          ref={bowHaloRef}
          position={[0, 0.96, -0.78]}
          visible={false}>
          <ringGeometry args={[0.38, 0.52, 6]} />
          <meshBasicMaterial
            ref={bowHaloMatRef}
            color="#F27B52"
            transparent
            opacity={0.72}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
});
