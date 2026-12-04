import {useFrame} from '@react-three/fiber';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {Personality} from '../types';
import {
  AnimeSupportingCharacter,
  type SupportCharacterId,
} from './AnimeSupportingCast';
import {KaelCharacter, type KaelRigRefState} from './KaelCharacter';

export interface MirrorDuelRuntime {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  maxHp: number;
  personality: Personality;
  moving: boolean;
  attackTimer: number;
  attackCombo: number;
  heavyTimer: number;
  dashTimer: number;
  slamTimer: number;
  sanctuaryLeft: number;
  hitFlash: number;
  stunTimer: number;
  telegraphType: 'none' | 'ring' | 'charge';
  telegraphTimer: number;
  telegraphDuration: number;
  telegraphRadius: number;
  attackCd: number;
  chargeDirX: number;
  chargeDirZ: number;
  chargeLeft: number;
  playerBasicStreak: number;
  playerRangeStreak: number;
  adaptMessageTimer: number;
}

export interface MirrorActorProps {
  mirrorRef: React.MutableRefObject<MirrorDuelRuntime>;
  paused: boolean;
}

export const MirrorReflectionActor = React.memo(function MirrorReflectionActor({mirrorRef, paused}: MirrorActorProps) {
  const rootRef = useRef<THREE.Group>(null);
  const telegraphRingRef = useRef<THREE.Mesh>(null);
  const rigRef = useRef<KaelRigRefState>({
    moving: false,
    sprinting: false,
    speedRatio: 0,
    accelDot: 0,
    turnRate: 0,
    velY: 0,
    airborne: false,
    landTimer: 0,
    brakeTimer: 0,
    inCombat: true,
    attackTimer: 0,
    attackTotal: 0.27,
    attackPhase: 0,
    attackWindupRatio: 0.27,
    attackActiveEndRatio: 0.56,
    attackTrailTilt: -0.34,
    attackTrailReach: 1.48,
    attackCombo: 0,
    hitStopActive: false,
    heavyTimer: 0,
    dashTimer: 0,
    slamTimer: 0,
    ultBurstTimer: 0,
    transformTimer: 0,
    hitReactTimer: 0,
    staggerTimer: 0,
    lowHp: false,
    interacting: false,
    lookOffsetX: 0,
    personality: 'SORROW',
    weapon: 'KATANA',
    outfitAccent: 'ECLIPSE',
    frenzyActive: false,
    sanctuaryActive: false,
    convergenceActive: false,
    activeCinematicId: null,
    cinematicTime: 0,
    victoryPose: false,
    defeatPose: false,
    menuPreview: false,
    paused: false,
  });

  useFrame(() => {
    const m = mirrorRef.current;
    const root = rootRef.current;
    if (!root) return;
    root.visible = m.active && m.hp > 0;
    if (!root.visible) return;

    root.position.set(m.x, m.y, m.z);
    root.rotation.y = m.rotY;

    rigRef.current.paused = paused;
    rigRef.current.moving = m.moving;
    rigRef.current.sprinting = m.dashTimer > 0;
    rigRef.current.speedRatio = m.moving ? 0.95 : 0;
    rigRef.current.personality = m.personality;
    rigRef.current.attackTimer = m.attackTimer;
    rigRef.current.attackPhase =
      m.attackTimer > 0
        ? THREE.MathUtils.clamp(1 - m.attackTimer / 0.27, 0, 1)
        : 0;
    rigRef.current.attackCombo = m.attackCombo;
    rigRef.current.heavyTimer = m.heavyTimer;
    rigRef.current.dashTimer = m.dashTimer;
    rigRef.current.slamTimer = m.slamTimer;
    rigRef.current.sanctuaryActive = m.sanctuaryLeft > 0;
    rigRef.current.hitReactTimer = m.hitFlash;
    rigRef.current.staggerTimer = m.stunTimer > 0 ? 0.2 : 0;

    if (telegraphRingRef.current) {
      const show = m.telegraphType === 'ring';
      telegraphRingRef.current.visible = show;
      if (show && m.telegraphDuration > 0) {
        const p = Math.max(0.2, 1 - m.telegraphTimer / m.telegraphDuration);
        const r = m.telegraphRadius * p;
        telegraphRingRef.current.scale.set(r, r, 1);
      }
    }
  });

  return (
    <group ref={rootRef} visible={false}>
      <mesh
        position={[0, 0.052, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}>
        <ringGeometry args={[0.64, 0.82, 24]} />
        <meshBasicMaterial
          color="#B69BE8"
          transparent
          opacity={0.82}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          toneMapped={false}
        />
      </mesh>
      <mesh
        ref={telegraphRingRef}
        position={[0, 0.076, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={3}
        visible={false}>
        <ringGeometry args={[0.84, 1.0, 28]} />
        <meshBasicMaterial
          color="#E06464"
          transparent
          opacity={0.78}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-3}
          toneMapped={false}
        />
      </mesh>
      <KaelCharacter rigStateRef={rigRef} />
    </group>
  );
});

export interface AiTeamFighter {
  id: string;
  characterId?: SupportCharacterId;
  label: string;
  team: 'ALLY' | 'RIVAL';
  role: 'WARDEN_BLADE' | 'WARDEN_ORB' | 'ARCHIVIST';
  coatColor: string;
  hairColor: string;
  eyeColor: string;
  x: number;
  z: number;
  rotY: number;
  hp: number;
  maxHp: number;
  attackCd: number;
  respawnLeft: number;
  hitFlash: number;
  moving?: boolean;
  attackAnim?: number;
}

const cachedAllyBadgeMats = new Map<string, THREE.SpriteMaterial>();

function getAllyBadgeMaterial(
  label: string,
  team: 'ALLY' | 'RIVAL',
): THREE.SpriteMaterial {
  const key = `${team}|${label}`;
  let mat = cachedAllyBadgeMats.get(key);
  if (!mat) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 56;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = team === 'ALLY' ? 'rgba(16, 22, 36, 0.94)' : 'rgba(43, 27, 36, 0.94)';
    ctx.fillRect(4, 4, 248, 48);
    ctx.strokeStyle = team === 'ALLY' ? '#72C6DE' : '#E06464';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 48);
    ctx.fillStyle = '#F4EEE3';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 29);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    cachedAllyBadgeMats.set(key, mat);
  }
  return mat;
}

export const AiFighterActor = React.memo(function AiFighterActor({
  fighterId,
  characterId = 'CIVILIAN',
  fightersRef,
  showHtml,
  paused,
  castShadows = true,
  coatColor,
  hairColor,
  eyeColor,
  team,
  role,
  label,
}: {
  fighterId: string;
  characterId?: SupportCharacterId;
  fightersRef: React.MutableRefObject<AiTeamFighter[]>;
  showHtml: boolean;
  paused: boolean;
  castShadows?: boolean;
  coatColor: string;
  hairColor: string;
  eyeColor: string;
  team: 'ALLY' | 'RIVAL';
  role: 'WARDEN_BLADE' | 'WARDEN_ORB' | 'ARCHIVIST';
  label: string;
}) {
  const badgeMat = useMemo(() => getAllyBadgeMaterial(label, team), [label, team]);
  const rootRef = useRef<THREE.Group>(null);
  const hpFillRef = useRef<THREE.Mesh>(null);
  const motionRef = useRef({moving: false, attackAnim: 0});

  useFrame(() => {
    const root = rootRef.current;
    const list = fightersRef.current;
    let f: AiTeamFighter | undefined;
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === fighterId) {
        f = list[i];
        break;
      }
    }
    if (!root || !f) {
      if (root) root.visible = false;
      return;
    }
    root.visible = f.respawnLeft <= 0 && f.hp > 0;
    if (!root.visible) return;
    root.position.set(f.x, 0, f.z);
    root.rotation.y = f.rotY;
    motionRef.current.moving = Boolean(f.moving);
    motionRef.current.attackAnim = f.attackAnim ?? 0;

    if (hpFillRef.current) {
      const r = Math.max(0.001, f.hp / Math.max(1, f.maxHp));
      hpFillRef.current.scale.x = r;
      hpFillRef.current.position.x = -(1 - r) * 0.52;
    }
  });

  const ringCol = team === 'ALLY' ? '#72C6DE' : '#E06464';

  return (
    <group ref={rootRef} visible={false}>
      <mesh
        position={[0, 0.052, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={2}>
        <ringGeometry args={[0.52, 0.66, 20]} />
        <meshBasicMaterial
          color={ringCol}
          transparent
          opacity={0.76}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <group position={[0, 1.98, 0]}>
        <mesh>
          <boxGeometry args={[1.08, 0.1, 0.036]} />
          <meshBasicMaterial color="#101624" />
        </mesh>
        <mesh ref={hpFillRef} position={[0, 0, 0.022]}>
          <boxGeometry args={[1.04, 0.068, 0.02]} />
          <meshBasicMaterial color={ringCol} />
        </mesh>
      </group>
      <AnimeSupportingCharacter
        characterId={characterId}
        coatColor={coatColor}
        hairColor={hairColor}
        eyeColor={eyeColor}
        accentColor={ringCol}
        pose={role}
        paused={paused}
        castShadows={castShadows}
        motionRef={motionRef}
      />
      {showHtml && (
        <sprite position={[0, 2.26, 0]} scale={[1.28, 0.28, 1]} material={badgeMat} renderOrder={8} />
      )}
    </group>
  );
});
