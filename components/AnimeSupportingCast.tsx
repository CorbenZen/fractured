import {useFrame} from '@react-three/fiber';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {
  applyAnimeRimLight,
  createVanguardClothTexture,
  getToonRamp3,
  getToonRampSkin,
} from '../utils/toonMaterials';
import {getKaelGeometries} from './KaelGeometries';

export type SupportCharacterId = 'REI' | 'NOVA' | 'MIRA' | 'ASH' | 'CIVILIAN';

export interface AnimeNPCProps {
  coatColor: string;
  hairColor: string;
  eyeColor?: string;
  accentColor?: string;
  pose?: 'IDLE' | 'TRAPPED' | 'WARDEN_BLADE' | 'WARDEN_ORB' | 'ARCHIVIST';
  characterId?: SupportCharacterId;
  paused?: boolean;
  castShadows?: boolean;
  /** Optional runtime motion state supplied by AiFighterActor for live walking/attack choreography */
  motionRef?: React.MutableRefObject<{moving: boolean; attackAnim: number}>;
}

const cachedNpcMatSets = new Map<
  string,
  {
    skinMat: THREE.Material;
    coatMat: THREE.Material;
    hairMat: THREE.Material;
    leatherMat: THREE.MeshStandardMaterial;
    metalMat: THREE.MeshStandardMaterial;
    trimMat: THREE.MeshStandardMaterial;
  }
>();
let cachedSharedTrimMat: THREE.MeshStandardMaterial | null = null;

function getSharedNpcMaterials(
  characterId: SupportCharacterId,
  coatColor: string,
  hairColor: string,
) {
  const key = `${characterId}|${coatColor}|${hairColor}`;
  let entry = cachedNpcMatSets.get(key);
  if (!entry) {
    const toon3 = getToonRamp3();
    const skinRamp = getToonRampSkin();
    const clothTex = createVanguardClothTexture();
    if (!cachedSharedTrimMat) {
      cachedSharedTrimMat = new THREE.MeshStandardMaterial({
        color: '#DDBB79',
        metalness: 0.84,
        roughness: 0.24,
      });
    }
    entry = {
      skinMat: applyAnimeRimLight(
        new (THREE as any).MeshToonMaterial({
          color: characterId === 'ASH' ? '#DEB499' : '#ECC3A8',
          gradientMap: skinRamp,
        }),
        '#FFE0C8',
        4.0,
        0.05,
      ),
      coatMat: applyAnimeRimLight(
        new (THREE as any).MeshToonMaterial({
          map: clothTex,
          color: coatColor,
          gradientMap: toon3,
          side: THREE.DoubleSide,
        }),
        '#9FB2CE',
        2.8,
        0.16,
      ),
      hairMat: applyAnimeRimLight(
        new (THREE as any).MeshToonMaterial({
          color: hairColor,
          gradientMap: toon3,
        }),
        '#CBD5E1',
        3.2,
        0.14,
      ),
      leatherMat: new THREE.MeshStandardMaterial({
        color: characterId === 'NOVA' ? '#49382F' : '#181A24',
        roughness: 0.56,
        metalness: 0.14,
      }),
      metalMat: new THREE.MeshStandardMaterial({
        color: characterId === 'ASH' ? '#46566E' : '#586882',
        metalness: 0.72,
        roughness: 0.32,
      }),
      trimMat: cachedSharedTrimMat,
    };
    cachedNpcMatSets.set(key, entry);
  }
  return entry;
}

/**
 * PROJECT PERSONA: ENSEMBLE — Mature Stylized Anime Supporting Cast Rig (~1:5.3 hero proportions,
 * ~1.54m tall matching redesigned Kael). Reuses module-cached sculpted geometries and materials
 * for zero duplicate geometry buffers or shader recompilations across Rei, Nova, Mira, Ash, and Civilians.
 */
let _npcSharedGeos: {
  shadowCircle: THREE.CircleGeometry;
  legCapsule: THREE.BufferGeometry;
  armCapsule: THREE.BufferGeometry;
  gloveCapsule: THREE.BufferGeometry;
  beltTorus: THREE.TorusGeometry;
  bootTorus: THREE.TorusGeometry;
  neckCyl: THREE.CylinderGeometry;
  eyeIris: THREE.CircleGeometry;
  eyePupil: THREE.CircleGeometry;
  eyeCatch: THREE.CircleGeometry;
  unitBox: THREE.BoxGeometry;
  unitOcta: THREE.BufferGeometry;
} | null = null;

function getSharedNpcGeos() {
  if (!_npcSharedGeos) {
    _npcSharedGeos = {
      shadowCircle: new THREE.CircleGeometry(0.46, 18),
      legCapsule: new THREE.CapsuleGeometry(0.064, 0.22, 5, 10),
      armCapsule: new THREE.CapsuleGeometry(0.044, 0.27, 5, 8),
      gloveCapsule: new THREE.CapsuleGeometry(0.036, 0.06, 4, 8),
      beltTorus: new THREE.TorusGeometry(0.142, 0.016, 6, 18),
      bootTorus: new THREE.TorusGeometry(0.074, 0.008, 6, 12),
      neckCyl: new THREE.CylinderGeometry(0.044, 0.054, 0.11, 12),
      eyeIris: new THREE.CircleGeometry(0.0185, 14),
      eyePupil: new THREE.CircleGeometry(0.0072, 10),
      eyeCatch: new THREE.CircleGeometry(0.0042, 8),
      unitBox: new THREE.BoxGeometry(1, 1, 1),
      unitOcta: new THREE.OctahedronGeometry(1, 0),
    };
  }
  return _npcSharedGeos;
}

let _npcSharedStaticMats: {
  shadow: THREE.MeshBasicMaterial;
  outline: THREE.MeshBasicMaterial;
  sclera: THREE.MeshBasicMaterial;
  pupil: THREE.MeshBasicMaterial;
  catchlight: THREE.MeshBasicMaterial;
  lash: THREE.MeshBasicMaterial;
  brow: THREE.MeshBasicMaterial;
  mouth: THREE.MeshBasicMaterial;
  trouser: THREE.Material;
  inner: THREE.Material;
} | null = null;

function getSharedNpcStaticMats(toon3: THREE.DataTexture) {
  if (!_npcSharedStaticMats) {
    _npcSharedStaticMats = {
      shadow: new THREE.MeshBasicMaterial({
        color: '#090c14',
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      outline: new THREE.MeshBasicMaterial({color: '#0A0B12', side: THREE.BackSide}),
      sclera: new THREE.MeshBasicMaterial({color: '#F5F7FB', side: THREE.DoubleSide}),
      pupil: new THREE.MeshBasicMaterial({color: '#090A12'}),
      catchlight: new THREE.MeshBasicMaterial({color: '#FFFFFF'}),
      lash: new THREE.MeshBasicMaterial({color: '#090B13', side: THREE.DoubleSide}),
      brow: new THREE.MeshBasicMaterial({color: '#141824', side: THREE.DoubleSide}),
      mouth: new THREE.MeshBasicMaterial({color: '#592E2B', side: THREE.DoubleSide}),
      trouser: new (THREE as any).MeshToonMaterial({color: '#1D2434', gradientMap: toon3}),
      inner: new (THREE as any).MeshToonMaterial({color: '#131826', gradientMap: toon3}),
    };
  }
  return _npcSharedStaticMats;
}

export const AnimeSupportingCharacter = React.memo(function AnimeSupportingCharacter({
  coatColor,
  hairColor,
  eyeColor = '#38bdf8',
  accentColor = '#DDBB79',
  pose = 'IDLE',
  characterId = 'CIVILIAN',
  paused = false,
  castShadows = true,
  motionRef,
}: AnimeNPCProps) {
  const geos = useMemo(() => getKaelGeometries(), []);
  const npcGeos = useMemo(() => getSharedNpcGeos(), []);
  const toon3 = useMemo(() => getToonRamp3(), []);
  const npcStaticMats = useMemo(() => getSharedNpcStaticMats(toon3), [toon3]);
  const {skinMat, coatMat, hairMat, leatherMat, metalMat, trimMat} = useMemo(
    () => getSharedNpcMaterials(characterId, coatColor, hairColor),
    [characterId, coatColor, hairColor],
  );

  const rootMotionRef = useRef<THREE.Group>(null);
  const upperRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftEyeRef = useRef<THREE.Group>(null);
  const rightEyeRef = useRef<THREE.Group>(null);
  const capeOrScarfRef = useRef<THREE.Group>(null);

  const blinkPhase = useMemo(
    () =>
      characterId === 'NOVA'
        ? 0.6
        : characterId === 'REI'
          ? 1.9
          : characterId === 'MIRA'
            ? 3.1
            : characterId === 'ASH'
              ? 4.4
              : 0.2,
    [characterId],
  );

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    const liveMoving = Boolean(motionRef?.current.moving);
    const liveAtk = motionRef?.current.attackAnim ?? 0;

    // Subtle local ambient stance shift in Warden Haven (disabled while AI-controlled in combat!)
    if (
      rootMotionRef.current &&
      !motionRef &&
      pose !== 'TRAPPED' &&
      characterId !== 'CIVILIAN'
    ) {
      if (characterId === 'NOVA') {
        rootMotionRef.current.position.x = Math.sin(t * 0.45) * 0.14;
        rootMotionRef.current.rotation.y = Math.sin(t * 0.45) * 0.2;
      } else if (characterId === 'REI') {
        rootMotionRef.current.position.z = Math.sin(t * 0.35 + 1.2) * 0.16;
        rootMotionRef.current.rotation.y = Math.sin(t * 0.42) * 0.24;
      } else if (characterId === 'MIRA') {
        rootMotionRef.current.rotation.y = Math.sin(t * 0.32) * 0.16;
      } else if (characterId === 'ASH') {
        rootMotionRef.current.position.x = Math.sin(t * 0.3 + 2.0) * 0.16;
        rootMotionRef.current.rotation.y = Math.sin(t * 0.3) * 0.14;
      }
    }

    // Natural periodic eye blink (~every 4.3s)
    const blinkCycle = (t + blinkPhase) % 4.3;
    const eyeScaleY =
      blinkCycle > 4.14
        ? Math.max(
            0.08,
            Math.abs(Math.cos(((blinkCycle - 4.14) / 0.16) * Math.PI)),
          )
        : 1;
    if (leftEyeRef.current && rightEyeRef.current) {
      leftEyeRef.current.scale.y = eyeScaleY;
      rightEyeRef.current.scale.y = eyeScaleY;
    }

    // Animated leg stride when AI allies run beside Kael in Story chapters!
    const stride = liveMoving ? Math.sin(t * 10.5) * 0.52 : 0;
    if (leftLegRef.current && rightLegRef.current) {
      if (pose === 'TRAPPED') {
        leftLegRef.current.rotation.x = 1.05;
        rightLegRef.current.rotation.x = 1.05;
      } else {
        leftLegRef.current.rotation.x = stride;
        rightLegRef.current.rotation.x = -stride;
      }
    }

    if (upperRef.current) {
      if (pose === 'TRAPPED') {
        upperRef.current.position.y =
          0.5 + Math.abs(Math.sin(t * 7)) * 0.014;
        upperRef.current.rotation.x = 0.24 + Math.sin(t * 14) * 0.02;
      } else if (liveMoving) {
        upperRef.current.position.y = 0.72 + Math.abs(Math.sin(t * 10.5)) * 0.032;
        upperRef.current.rotation.x = -0.1;
      } else {
        upperRef.current.position.y = 0.74 + Math.sin(t * 2.1) * 0.011;
        upperRef.current.rotation.x = characterId === 'MIRA' ? -0.04 : -0.02;
      }
    }

    if (headRef.current) {
      if (pose === 'TRAPPED') {
        headRef.current.rotation.set(-0.22, Math.sin(t * 2.5) * 0.18, 0);
      } else if (liveMoving) {
        headRef.current.rotation.set(0.06, Math.sin(t * 5.2) * 0.05, 0);
      } else if (characterId === 'MIRA') {
        headRef.current.rotation.set(
          -0.12 + Math.sin(t * 1.05) * 0.06,
          Math.sin(t * 0.65) * 0.12,
          0,
        );
      } else if (characterId === 'NOVA') {
        headRef.current.rotation.set(
          -0.05 + Math.sin(t * 2.0) * 0.05,
          Math.sin(t * 1.2) * 0.2,
          0.035 * Math.sin(t * 1.4),
        );
      } else if (characterId === 'REI') {
        headRef.current.rotation.set(
          0.02 + Math.sin(t * 0.9) * 0.025,
          Math.sin(t * 0.85) * 0.2,
          0.025,
        );
      } else if (characterId === 'ASH') {
        headRef.current.rotation.set(
          -0.03 + Math.sin(t * 0.8) * 0.03,
          Math.sin(t * 0.6) * 0.22,
          0,
        );
      } else {
        headRef.current.rotation.set(
          Math.sin(t * 1.4) * 0.04,
          Math.sin(t * 0.9) * 0.12,
          0,
        );
      }
    }

    if (rightArmRef.current && pose !== 'TRAPPED') {
      if (liveAtk > 0) {
        rightArmRef.current.rotation.x = 1.45 * Math.sin(liveAtk * Math.PI);
      } else if (liveMoving) {
        rightArmRef.current.rotation.x = stride * 0.72 + 0.15;
      } else if (characterId === 'NOVA') {
        const tapCycle = t % 3.6;
        const hammering = tapCycle < 1.2;
        rightArmRef.current.rotation.x = hammering
          ? 0.76 + Math.sin(tapCycle * 10) * 0.24
          : 0.44 + Math.sin(t * 1.8) * 0.05;
      } else if (characterId === 'MIRA') {
        rightArmRef.current.rotation.x = 0.72 + Math.sin(t * 1.5) * 0.04;
      } else if (characterId === 'REI') {
        const prac = t % 5.2;
        rightArmRef.current.rotation.x =
          prac < 0.9
            ? 0.82 + Math.sin(prac * 7) * 0.34
            : 0.28 + Math.sin(t * 1.8) * 0.05;
      } else if (characterId === 'ASH') {
        rightArmRef.current.rotation.x = 0.34 + Math.sin(t * 1.3) * 0.05;
      }
    }
    if (leftArmRef.current && pose !== 'TRAPPED') {
      if (liveMoving) {
        leftArmRef.current.rotation.x = -stride * 0.72 + 0.12;
      } else if (characterId === 'MIRA') {
        leftArmRef.current.rotation.x = 0.68 + Math.sin(t * 1.5 + 0.4) * 0.04;
      } else if (characterId === 'ASH') {
        leftArmRef.current.rotation.x = 0.28;
      } else if (characterId === 'NOVA') {
        leftArmRef.current.rotation.x = 0.26 + Math.sin(t * 1.8) * 0.04;
      }
    }
    if (capeOrScarfRef.current) {
      const sway = liveMoving ? 0.32 : 0.12;
      capeOrScarfRef.current.rotation.x =
        -(0.16 + sway) + Math.sin(t * (liveMoving ? 10 : 3.2)) * 0.06;
    }
  });

  const isTrapped = pose === 'TRAPPED';
  const charScale =
    characterId === 'ASH'
      ? 1.05
      : characterId === 'NOVA'
        ? 0.95
        : characterId === 'MIRA'
          ? 0.97
          : 0.99;

  // Verified Front-Facing Eyebrow Convention (matches KaelCharacter.tsx):
  //  - Negative (< 0) slopes inner brow DOWN (focused/intense: REI, ASH)
  //  - Positive (> 0) raises inner brow UP (gentle/concerned: MIRA, TRAPPED)
  const browAngle = isTrapped
    ? 0.26
    : characterId === 'REI' || characterId === 'ASH'
      ? -0.22
      : characterId === 'MIRA'
        ? 0.12
        : 0.02;

  return (
    <group ref={rootMotionRef} scale={charScale}>
      {/* Ground Contact Shadow (matches Kael's non-clipping y=0.042 layer) */}
      <mesh
        position={[0, 0.042, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={1}
        geometry={npcGeos.shadowCircle}
        material={npcStaticMats.shadow}
      />

      {/* Mature Agile Legs & Sculpted Combat Boots (soles cleanly at y = 0.0) */}
      {([-0.102, 0.102] as const).map((lx, idx) => (
        <group
          key={idx}
          ref={idx === 0 ? leftLegRef : rightLegRef}
          position={[lx, isTrapped ? 0.36 : 0.74, 0]}>
          <mesh
            position={[0, -0.175, 0]}
            castShadow={castShadows}
            geometry={npcGeos.legCapsule}
            material={npcStaticMats.trouser}
          />
          <group position={[0, -0.35, 0]}>
            {(characterId === 'REI' || characterId === 'ASH') && (
              <mesh
                geometry={geos.kneeGuardGeo}
                position={[0, 0.005, -0.066]}
                material={metalMat}
                castShadow={castShadows}
              />
            )}
            <mesh
              geometry={geos.bootShaftGeo}
              material={leatherMat}
              castShadow={castShadows}
            />
            <mesh
              position={[0, -0.045, 0]}
              geometry={npcGeos.bootTorus}
              material={trimMat}
            />
            <group position={[0, -0.31, 0]}>
              <mesh
                geometry={geos.bootFootGeo}
                material={leatherMat}
                castShadow={castShadows}
              />
            </group>
          </group>
        </group>
      ))}

      {/* Mature Upper Body & Character-Specific Wardrobe */}
      <group ref={upperRef} position={[0, isTrapped ? 0.5 : 0.74, 0]}>
        <mesh
          geometry={geos.innerTorsoGeo}
          castShadow={castShadows}
          material={npcStaticMats.inner}
        />
        <mesh geometry={geos.coatShellGeo} material={coatMat} castShadow={castShadows} />
        <mesh
          geometry={geos.coatShellGeo}
          scale={[1.026, 1.01, 1.026]}
          material={npcStaticMats.outline}
        />
        <mesh
          geometry={geos.highCollarGeo}
          position={[0, 0.4, 0.012]}
          material={coatMat}
          castShadow={castShadows}
        />
        <mesh
          position={[0, 0.045, 0]}
          scale={[1.14, 1, 0.84]}
          geometry={npcGeos.beltTorus}
          material={leatherMat}
        />
        <mesh
          position={[0, 0.042, -0.132]}
          scale={[0.042, 0.032, 0.016]}
          geometry={npcGeos.unitBox}
          material={trimMat}
        />

        {/* Flowing Back Coat Tail / Cape (billows cleanly backward +Z) */}
        <group
          ref={capeOrScarfRef}
          position={[0, 0.03, 0.115]}
          rotation={[-0.18, 0, 0]}>
          <mesh
            geometry={geos.coatTailBackGeo}
            scale={characterId === 'ASH' ? [1.28, 1.15, 1] : [1, 0.96, 1]}
            material={coatMat}
            castShadow
          />
        </group>

        {/* NOVA — Leather Smith Apron, Brass Clasp & Forge Hammer */}
        {characterId === 'NOVA' && (
          <group>
            <mesh position={[0, 0.04, -0.125]} castShadow>
              <boxGeometry args={[0.21, 0.38, 0.022]} />
              <meshToonMaterial color="#6B4A38" gradientMap={toon3} />
            </mesh>
            <mesh position={[0, 0.24, -0.138]} material={trimMat}>
              <octahedronGeometry args={[0.022, 0]} />
            </mesh>
          </group>
        )}

        {/* REI — Sculpted Shoulder Lame & Flowing Teal Scarf */}
        {characterId === 'REI' && (
          <group>
            <mesh
              position={[0, 0.44, 0.005]}
              rotation={[0.14, 0, 0]}
              castShadow>
              <torusGeometry args={[0.106, 0.034, 8, 18]} />
              <meshToonMaterial color="#72C6DE" gradientMap={toon3} />
            </mesh>
            <mesh
              geometry={geos.scarfRibbonGeo}
              position={[0.068, 0.42, 0.11]}
              rotation={[-0.35, 0, 0]}
              scale={[0.92, 1.2, 1]}>
              <meshToonMaterial
                color="#72C6DE"
                gradientMap={toon3}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh
              geometry={geos.pauldronUpperGeo}
              position={[-0.2, 0.43, 0.005]}
              rotation={[0, 0, 0.22]}
              material={metalMat}
              castShadow
            />
          </group>
        )}

        {/* MIRA — Royal Archivist Capelet & Gilded Diamond Brooch */}
        {characterId === 'MIRA' && (
          <group>
            <mesh position={[0, 0.39, 0]} castShadow>
              <cylinderGeometry args={[0.14, 0.24, 0.16, 14]} />
              <meshToonMaterial color="#253D69" gradientMap={toon3} />
            </mesh>
            <mesh position={[0, 0.36, -0.158]} material={trimMat}>
              <octahedronGeometry args={[0.032, 0]} />
            </mesh>
          </group>
        )}

        {/* ASH — Veteran Dual Sculpted Shoulder Pauldrons & Crimson Mantle */}
        {characterId === 'ASH' && (
          <group>
            <mesh
              geometry={geos.pauldronUpperGeo}
              position={[-0.21, 0.435, 0.005]}
              rotation={[0, 0, 0.22]}
              material={metalMat}
              castShadow
            />
            <mesh
              geometry={geos.pauldronUpperGeo}
              position={[0.21, 0.435, 0.005]}
              rotation={[0, Math.PI, -0.22]}
              material={metalMat}
              castShadow
            />
            <mesh
              geometry={geos.coatTailBackGeo}
              position={[0, 0.42, 0.13]}
              rotation={[-0.18, 0, 0]}
              scale={[1.4, 1.55, 1]}>
              <meshToonMaterial
                color="#562229"
                gradientMap={toon3}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        )}

        {/* CIVILIAN — Simple Woven Mantle Brooch */}
        {characterId === 'CIVILIAN' && (
          <mesh position={[0, 0.31, -0.138]}>
            <octahedronGeometry args={[0.028, 0]} />
            <meshStandardMaterial
              color={accentColor}
              metalness={0.35}
              roughness={0.4}
            />
          </mesh>
        )}

        {/* Back-Slung Blade for Rei & Ash */}
        {(pose === 'WARDEN_BLADE' ||
          characterId === 'REI' ||
          characterId === 'ASH') && (
          <group position={[0.04, 0.34, 0.18]} rotation={[0.1, 0, -0.58]}>
            <mesh castShadow>
              <cylinderGeometry args={[0.022, 0.018, 1.18, 8]} />
              <meshToonMaterial
                color={characterId === 'ASH' ? '#49382F' : '#1E293B'}
                gradientMap={toon3}
              />
            </mesh>
            <mesh position={[0, 0.46, 0]} material={trimMat}>
              <boxGeometry args={[0.12, 0.026, 0.05]} />
            </mesh>
          </group>
        )}

        {/* Articulated Arms & Character Props */}
        <group
          ref={leftArmRef}
          position={[-0.198, 0.41, 0]}
          rotation={[isTrapped ? 0.65 : 0.12, 0, -0.12]}>
          <mesh
            position={[0, -0.17, 0]}
            geometry={npcGeos.armCapsule}
            material={coatMat}
            castShadow={castShadows}
          />
          <mesh
            position={[0, -0.35, 0]}
            geometry={npcGeos.gloveCapsule}
            material={leatherMat}
          />
        </group>

        <group
          ref={rightArmRef}
          position={[0.198, 0.41, 0]}
          rotation={[isTrapped ? 0.85 : 0.22, 0, 0.12]}>
          <mesh
            position={[0, -0.17, 0]}
            geometry={npcGeos.armCapsule}
            material={coatMat}
            castShadow={castShadows}
          />
          <mesh
            position={[0, -0.35, 0]}
            geometry={npcGeos.gloveCapsule}
            material={leatherMat}
          />
          {(pose === 'ARCHIVIST' || characterId === 'MIRA') && (
            <group position={[-0.08, -0.34, -0.13]} rotation={[0.45, 0.2, 0]}>
              <mesh>
                <boxGeometry args={[0.19, 0.24, 0.036]} />
                <meshToonMaterial color="#5C3B28" gradientMap={toon3} />
              </mesh>
              <mesh position={[0, 0, -0.02]}>
                <boxGeometry args={[0.16, 0.2, 0.016]} />
                <meshToonMaterial color="#F4EEE3" gradientMap={toon3} />
              </mesh>
            </group>
          )}
          {characterId === 'NOVA' && (
            <group position={[0, -0.34, -0.14]} rotation={[0.9, 0, 0]}>
              <mesh>
                <cylinderGeometry args={[0.018, 0.018, 0.4, 6]} />
                <meshToonMaterial color="#765442" gradientMap={toon3} />
              </mesh>
              <mesh position={[0, 0.19, 0]} material={metalMat}>
                <boxGeometry args={[0.13, 0.085, 0.085]} />
              </mesh>
            </group>
          )}
        </group>

        {/* Proportional Slender Neck */}
        <mesh
          position={[0, 0.485, -0.004]}
          geometry={npcGeos.neckCyl}
          material={skinMat}
          castShadow
        />

        {/* Mature Stylized Anime Head (Shares KaelGeometries Sculpted Anatomy!) */}
        <group ref={headRef} position={[0, 0.612, -0.008]}>
          <mesh geometry={geos.headGeo} material={skinMat} castShadow={castShadows} />
          <mesh
            geometry={geos.headGeo}
            scale={[1.022, 1.02, 1.016]}
            position={[0, 0, 0.008]}
            material={npcStaticMats.outline}
          />
          <mesh
            geometry={geos.earGeo}
            position={[-0.124, -0.012, 0.004]}
            rotation={[0, -0.35, -0.08]}
            scale={[-1, 1, 1]}
            material={skinMat}
          />
          <mesh
            geometry={geos.earGeo}
            position={[0.124, -0.012, 0.004]}
            rotation={[0, 0.35, 0.08]}
            material={skinMat}
          />
          <mesh
            geometry={geos.noseGeo}
            position={[0, -0.032, -0.129]}
            material={skinMat}
          />

          {/* Ash's Subtle Veteran Cheek Scar */}
          {characterId === 'ASH' && (
            <mesh position={[0.048, -0.034, -0.129]} rotation={[0, -0.16, -0.58]}>
              <planeGeometry args={[0.034, 0.0045]} />
              <meshBasicMaterial color="#9B4A4A" side={THREE.DoubleSide} />
            </mesh>
          )}

          {/* Sculpted Tapered Layered Anime Hair Per Character */}
          <group position={[0, 0.016, 0.004]}>
            <mesh
              geometry={geos.hairScalpGeo}
              position={[0, 0.018, 0.008]}
              material={hairMat}
            />
            <mesh
              geometry={geos.strandFrontSweep}
              material={hairMat}
              position={[-0.044, 0.135, -0.118]}
              rotation={[-0.08, 0.18, 0.22]}
              castShadow
            />
            <mesh
              geometry={geos.strandFrontSweep}
              material={hairMat}
              position={[0.044, 0.135, -0.118]}
              rotation={[-0.08, -0.2, -0.24]}
              scale={[-1, 1, 1]}
              castShadow
            />
            <mesh
              geometry={geos.strandSideLock}
              material={hairMat}
              position={[-0.112, 0.09, -0.036]}
              rotation={[0.04, 1.05, 0.1]}
              scale={characterId === 'MIRA' ? [1.05, 1.35, 1] : [0.95, 0.95, 0.95]}
              castShadow
            />
            <mesh
              geometry={geos.strandSideLock}
              material={hairMat}
              position={[0.112, 0.09, -0.036]}
              rotation={[0.04, -1.05, -0.1]}
              scale={characterId === 'MIRA' ? [-1.05, 1.35, 1] : [-0.95, 0.95, 0.95]}
              castShadow
            />
            <mesh
              geometry={geos.strandBackLayer}
              material={hairMat}
              position={[0, 0.104, 0.122]}
              rotation={[-0.22, 0, 0]}
              scale={
                characterId === 'MIRA' || characterId === 'REI'
                  ? [1.12, 1.45, 1]
                  : [1, 1, 1]
              }
              castShadow
            />
            <mesh
              geometry={geos.strandBackLayer}
              material={hairMat}
              position={[-0.064, 0.096, 0.11]}
              rotation={[-0.24, -0.32, 0.12]}
              scale={characterId === 'MIRA' ? [1, 1.4, 1] : [0.9, 0.95, 0.9]}
              castShadow
            />
            <mesh
              geometry={geos.strandBackLayer}
              material={hairMat}
              position={[0.064, 0.096, 0.11]}
              rotation={[-0.24, 0.32, -0.12]}
              scale={characterId === 'MIRA' ? [-1, 1.4, 1] : [-0.9, 0.95, 0.9]}
              castShadow
            />

            {/* Character-Specific Hair Accessories */}
            {characterId === 'NOVA' && (
              <group>
                {/* Sculpted High Ponytail */}
                <mesh
                  geometry={geos.strandBackLayer}
                  material={hairMat}
                  position={[0, 0.11, 0.14]}
                  rotation={[-0.62, 0, 0]}
                  scale={[0.85, 1.25, 0.9]}
                  castShadow
                />
                {/* Forge Goggles resting on brow */}
                {[-0.052, 0.052].map((gx, gi) => (
                  <group key={gi} position={[gx, 0.088, -0.132]}>
                    <mesh material={trimMat}>
                      <torusGeometry args={[0.032, 0.008, 6, 14]} />
                    </mesh>
                    <mesh rotation={[0, Math.PI, 0]}>
                      <circleGeometry args={[0.028, 12]} />
                      <meshBasicMaterial color="#72C6DE" />
                    </mesh>
                  </group>
                ))}
              </group>
            )}

            {characterId === 'MIRA' && (
              <mesh
                position={[0.096, 0.072, -0.104]}
                rotation={[0, -0.45, -0.38]}
                material={trimMat}>
                <boxGeometry args={[0.055, 0.015, 0.012]} />
              </mesh>
            )}

            {characterId === 'REI' && (
              <mesh
                geometry={geos.strandCrownSwept}
                material={hairMat}
                position={[-0.02, 0.154, 0.01]}
                rotation={[-1.28, 0.18, 0.14]}
                castShadow
              />
            )}

            {characterId === 'ASH' && (
              <mesh position={[0, 0.078, 0]} scale={[0.92, 1, 0.98]}>
                <torusGeometry args={[0.138, 0.014, 6, 18]} />
                <meshToonMaterial color="#8F3939" gradientMap={toon3} />
              </mesh>
            )}
          </group>

          {/* Verified Expressive Eyebrows */}
          <mesh
            geometry={geos.browGeo}
            position={[-0.048, 0.038, -0.134]}
            rotation={[0, 0.14, browAngle]}
            material={npcStaticMats.brow}
          />
          <mesh
            geometry={geos.browGeo}
            position={[0.048, 0.038, -0.134]}
            rotation={[0, -0.14, -browAngle]}
            scale={[-1, 1, 1]}
            material={npcStaticMats.brow}
          />

          {/* Expressive Blinking Mature Almond Eyes */}
          <group
            ref={leftEyeRef}
            position={[-0.048, -0.006, -0.13]}
            rotation={[0, 0.15, 0]}>
            <mesh geometry={geos.eyeScleraGeo} material={npcStaticMats.sclera} />
            <mesh
              position={[0.002, -0.001, -0.0018]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyeIris}>
              <meshBasicMaterial color={eyeColor} />
            </mesh>
            <mesh
              position={[0.002, -0.001, -0.0025]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyePupil}
              material={npcStaticMats.pupil}
            />
            <mesh
              position={[0.007, 0.006, -0.003]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyeCatch}
              material={npcStaticMats.catchlight}
            />
            <mesh
              geometry={geos.upperLashGeo}
              position={[0, 0.002, -0.0038]}
              material={npcStaticMats.lash}
            />
          </group>
          <group
            ref={rightEyeRef}
            position={[0.048, -0.006, -0.13]}
            rotation={[0, -0.15, 0]}>
            <mesh
              geometry={geos.eyeScleraGeo}
              scale={[-1, 1, 1]}
              material={npcStaticMats.sclera}
            />
            <mesh
              position={[-0.002, -0.001, -0.0018]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyeIris}>
              <meshBasicMaterial color={eyeColor} />
            </mesh>
            <mesh
              position={[-0.002, -0.001, -0.0025]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyePupil}
              material={npcStaticMats.pupil}
            />
            <mesh
              position={[0.004, 0.006, -0.003]}
              rotation={[0, Math.PI, 0]}
              geometry={npcGeos.eyeCatch}
              material={npcStaticMats.catchlight}
            />
            <mesh
              geometry={geos.upperLashGeo}
              position={[0, 0.002, -0.0038]}
              scale={[-1, 1, 1]}
              material={npcStaticMats.lash}
            />
          </group>

          {/* Character-Matched Mouth */}
          <mesh
            geometry={
              isTrapped
                ? geos.mouthSadGeo
                : characterId === 'NOVA' || characterId === 'MIRA'
                  ? geos.mouthGentleSmileGeo
                  : geos.mouthCalmGeo
            }
            position={[0, -0.074, -0.129]}
            material={npcStaticMats.mouth}
          />
        </group>
      </group>
    </group>
  );
});
