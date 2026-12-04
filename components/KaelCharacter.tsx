import {useFrame} from '@react-three/fiber';
import React, {forwardRef, useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {evaluateCinematicPose} from '../systems/cinematics';
import {
  createResolvedPresentationState,
  type PresentationResolverInput,
  resolveCharacterPresentation,
} from '../systems/characterPresentation';
import {perfMonitor} from '../systems/perfTelemetry';
import {
  applyExpressionPreset,
  createDefaultFacialState,
  dampFacialState,
  snapIncompatibleFacialResiduals,
} from '../systems/facialExpressions';
import {
  type AbilityVfxStyle,
  computeTargetPose,
  createNeutralPose,
  dampPose,
  type KaelAnimInputs,
  resetIncompatiblePoseOnSwitch,
  resetPoseToNeutral,
  resolveKaelAnimState,
} from '../systems/kaelAnimation';
import type {
  AbilityId,
  CinematicSceneId,
  Personality,
  QualityTier,
  WeaponId,
} from '../types';
import {
  applyAnimeRimLight,
  createAnimeHairTexture,
  createAnimeIrisTexture,
  createVanguardClothTexture,
  getToonRamp3,
  getToonRampSkin,
} from '../utils/toonMaterials';
import {getKaelGeometries} from './KaelGeometries';

export interface KaelRigRefState {
  moving: boolean;
  sprinting: boolean;
  speedRatio: number;
  actualSpeed?: number;
  accelDot: number;
  turnRate: number;
  velY: number;
  airborne: boolean;
  landTimer: number;
  brakeTimer: number;
  inCombat: boolean;
  attackTimer: number;
  attackTotal: number;
  attackPhase?: number;
  attackWindupRatio?: number;
  attackActiveEndRatio?: number;
  attackTrailTilt?: number;
  attackTrailReach?: number;
  attackCombo: number;
  isDashStrike?: boolean;
  activeAbilityId?: AbilityId | null;
  abilityPhase?: number;
  abilityWindupRatio?: number;
  abilityActiveEndRatio?: number;
  abilityTrailTilt?: number;
  abilityTrailReach?: number;
  abilityPersonality?: Personality;
  abilityVfxStyle?: AbilityVfxStyle;
  abilityReleased?: boolean;
  heavyCharging?: boolean;
  heavyChargeRatio?: number;
  heavyMaxFlashTimer?: number;
  sanctuaryLeft?: number;
  frenzyLeft?: number;
  counterReady?: boolean;
  quality?: QualityTier;
  hitStopActive?: boolean;
  heavyTimer: number;
  dashTimer: number;
  slamTimer: number;
  ultBurstTimer: number;
  transformTimer: number;
  hitReactTimer: number;
  staggerTimer: number;
  lowHp: boolean;
  interacting: boolean;
  lookOffsetX: number; // -1..1 real-time eye tracking offset
  personality: Personality;
  weapon: WeaponId;
  weaponMasteryRank?: number;
  outfitAccent: 'CLASSIC' | 'WARDEN_GOLD' | 'ECLIPSE' | 'CRIMSON_SOVEREIGN';
  frenzyActive: boolean;
  sanctuaryActive: boolean;
  convergenceActive: boolean;
  activeCinematicId: CinematicSceneId | null;
  cinematicTime: number;
  cinematicWeaponVisible?: boolean;
  victoryPose: boolean;
  defeatPose: boolean;
  menuPreview: boolean;
  menuElapsed?: number;
  inHq?: boolean;
  peacefulSpotActive?: boolean;
  idleSec?: number;
  prayerElapsed?: number;
  dialogueSpeaker?:
    | 'RAGE'
    | 'SORROW'
    | 'CONVERGENCE'
    | 'CIVILIAN'
    | 'WARDEN'
    | 'BOSS'
    | null;
  dialogueMood?: string;
  paused: boolean;
}

export interface KaelCharacterProps {
  rigStateRef: React.MutableRefObject<KaelRigRefState>;
}

const COL_RAGE = new THREE.Color('#D63A49');
const COL_RAGE_BRIGHT = new THREE.Color('#F27B52');
const COL_SORROW = new THREE.Color('#5BAFD0');
const COL_SORROW_BRIGHT = new THREE.Color('#8EDAF0');
const COL_GOLD = new THREE.Color('#D9B468');
const COL_VIOLET = new THREE.Color('#7C6DA8');
const COL_TEMP = new THREE.Color();
const HAIR_BASE = new THREE.Color('#DDE4F2');
const HAIR_RAGE_FLAME = new THREE.Color('#F0D4DA');
const HAIR_SORROW_TIDE = new THREE.Color('#D4E2F5');

// Manifestation palette anchors (same person, unmistakable obsidian+crimson vs midnight+silver vs balanced gold!)
const COAT_RAGE = new THREE.Color('#14131B');
const COAT_SORROW = new THREE.Color('#14233C');
const COAT_CONV = new THREE.Color('#1F2133');
const COAT_WARDEN = new THREE.Color('#26243E');
const COAT_ECLIPSE = new THREE.Color('#12121B');
const COAT_SOVEREIGN = new THREE.Color('#3B0E1D');

const LAPEL_RAGE = new THREE.Color('#421622'); // Deep crimson lining contrast for Rage!
const LAPEL_SORROW = new THREE.Color('#264066');
const LAPEL_CONV = new THREE.Color('#DCD4C6');

const SCARF_RAGE = new THREE.Color('#A62336');
const SCARF_SORROW = new THREE.Color('#2A5D87');
const SCARF_CONV = new THREE.Color('#4B3F72');
const SCARF_DEEP_RAGE = new THREE.Color('#6E1624');
const SCARF_DEEP_SORROW = new THREE.Color('#193A57');
const SCARF_DEEP_CONV = new THREE.Color('#312852');

const METAL_RAGE = new THREE.Color('#3C404E');
const METAL_SORROW = new THREE.Color('#7B8FA8');
const METAL_CONV = new THREE.Color('#645B54');

const TRIM_RAGE = new THREE.Color('#9F6A56');
const TRIM_SORROW = new THREE.Color('#C8D6E5');
const TRIM_CONV = new THREE.Color('#D4AF6A');

export const KaelCharacter = React.memo(forwardRef<THREE.Group, KaelCharacterProps>(
  function KaelCharacter({rigStateRef}, ref) {
    const geos = useMemo(() => getKaelGeometries(), []);
    const toon3 = useMemo(() => getToonRamp3(), []);
    const skinRamp = useMemo(() => getToonRampSkin(), []);

    const hairTex = useMemo(() => createAnimeHairTexture(), []);
    const clothTex = useMemo(() => createVanguardClothTexture(), []);
    const irisRageTex = useMemo(
      () => createAnimeIrisTexture('#C9263E', '#FF8F7A'),
      [],
    );
    const irisSorrowTex = useMemo(
      () => createAnimeIrisTexture('#1D78B4', '#8CE0F5'),
      [],
    );

    // Distinct stylized material classes:
    // 1. Natural warm skin (zero emissive, soft rim)
    const skinMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            color: '#ECC3A8',
            gradientMap: skinRamp,
          }),
          '#FFE0C8',
          4.0,
          0.05,
        ),
      [skinRamp],
    );

    // 2. Silky layered black anime hair
    const hairMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: hairTex,
            color: '#DDE4F2',
            gradientMap: toon3,
          }),
          '#7C93C4',
          3.2,
          0.16,
        ),
      [hairTex, toon3],
    );

    // 3. Woven dark-fantasy combat coat cloth (FRACTURED VANGUARD)
    const coatMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: clothTex,
            color: '#171620',
            gradientMap: toon3,
            side: THREE.DoubleSide,
          }),
          '#7F9AC2',
          2.8,
          0.16,
        ),
      [clothTex, toon3],
    );

    // 4. Tailored coat lapels / lining cloth
    const lapelMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: clothTex,
            color: '#272230',
            gradientMap: toon3,
            side: THREE.DoubleSide,
          }),
          '#9FB2CE',
          2.8,
          0.14,
        ),
      [clothTex, toon3],
    );

    // 5. Fitted dark inner tactical cloth
    const innerClothMat = useMemo(
      () =>
        new (THREE as any).MeshToonMaterial({
          color: '#111521',
          gradientMap: toon3,
        }),
      [toon3],
    );

    // 6. Supple dark leather (gloves, belts, boot shafts)
    const leatherMat = useMemo(
      () =>
        new THREE.MeshStandardMaterial({
          color: '#181A24',
          roughness: 0.56,
          metalness: 0.14,
        }),
      [],
    );

    // 7. Fitted tailored combat trousers
    const pantsMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            color: '#1A2030',
            gradientMap: toon3,
          }),
          '#64748B',
          3.2,
          0.12,
        ),
      [toon3],
    );

    // 8. Forged burnished armor metal (pauldrons, gauntlet plates, knee guards)
    const armorMetalMat = useMemo(
      () =>
        new THREE.MeshStandardMaterial({
          color: '#3C404E',
          metalness: 0.72,
          roughness: 0.32,
        }),
      [],
    );

    // 9. Metallic fasteners, clasps & celestial ornamentation
    const metalTrimMat = useMemo(
      () =>
        new THREE.MeshStandardMaterial({
          color: '#C8B088',
          metalness: 0.84,
          roughness: 0.24,
        }),
      [],
    );

    // 10. Flowing scarf woven fabric
    const scarfMat = useMemo(
      () =>
        applyAnimeRimLight(
          new (THREE as any).MeshToonMaterial({
            map: clothTex,
            color: '#A62336',
            gradientMap: toon3,
            side: THREE.DoubleSide,
          }),
          '#F3CE80',
          3.0,
          0.14,
        ),
      [clothTex, toon3],
    );

    // 11. Scarf underside / deeper fold shade
    const scarfDeepMat = useMemo(
      () =>
        new (THREE as any).MeshToonMaterial({
          color: '#731826',
          gradientMap: toon3,
          side: THREE.DoubleSide,
        }),
      [toon3],
    );

    const curPoseLazyRef = useRef<ReturnType<typeof createNeutralPose> | null>(null);
    if (!curPoseLazyRef.current) curPoseLazyRef.current = createNeutralPose();
    const curPoseRef = useRef(curPoseLazyRef.current);

    const targetPoseLazyRef = useRef<ReturnType<typeof createNeutralPose> | null>(null);
    if (!targetPoseLazyRef.current) targetPoseLazyRef.current = createNeutralPose();
    const targetPoseRef = useRef(targetPoseLazyRef.current);

    const curFaceLazyRef = useRef<ReturnType<typeof createDefaultFacialState> | null>(null);
    if (!curFaceLazyRef.current) curFaceLazyRef.current = createDefaultFacialState();
    const curFaceRef = useRef(curFaceLazyRef.current);

    const targetFaceLazyRef = useRef<ReturnType<typeof createDefaultFacialState> | null>(null);
    if (!targetFaceLazyRef.current) targetFaceLazyRef.current = createDefaultFacialState();
    const targetFaceRef = useRef(targetFaceLazyRef.current);

    const presLazyRef = useRef<ReturnType<typeof createResolvedPresentationState> | null>(null);
    if (!presLazyRef.current) presLazyRef.current = createResolvedPresentationState();
    const presentationRef = useRef(presLazyRef.current);
    const presInputRef = useRef<PresentationResolverInput | null>(null);
    if (!presInputRef.current) {
      presInputRef.current = {
        t: 0,
        personality: 'RAGE',
        weapon: 'GAUNTLETS',
        menuPreview: false,
        menuElapsed: 0,
        inHq: false,
        peacefulSpotActive: false,
        idleSec: 0,
        prayerElapsed: 0,
        moving: false,
        inCombat: false,
        lowHp: false,
        attackTimer: 0,
        heavyTimer: 0,
        slamTimer: 0,
        heavyCharging: false,
        frenzyActive: false,
        hitReactTimer: 0,
        staggerTimer: 0,
        activeAbilityId: null,
        abilityPhase: 0,
        abilityWindupRatio: 0.28,
        abilityPersonality: undefined,
        activeCinematicId: null,
        activeCinematicWeaponVisible: false,
        victoryPose: false,
        defeatPose: false,
        lookOffsetX: 0,
        dialogueSpeaker: null,
        dialogueMood: '',
      };
    }
    const animInputsRef = useRef<KaelAnimInputs | null>(null);
    if (!animInputsRef.current) {
      animInputsRef.current = {
        dt: 0.016,
        t: 0,
        personality: 'RAGE',
        weapon: 'GAUNTLETS',
        moving: false,
        sprinting: false,
        speedRatio: 0,
        actualSpeed: 0,
        stridePhase: 0,
        accelDot: 0,
        turnRate: 0,
        velY: 0,
        airborne: false,
        landTimer: 0,
        brakeTimer: 0,
        inCombat: false,
        attackTimer: 0,
        attackTotal: 0.27,
        attackPhase: 0,
        attackWindupRatio: 0.27,
        attackActiveEndRatio: 0.56,
        attackCombo: 0,
        isDashStrike: false,
        activeAbilityId: null,
        abilityPhase: 0,
        abilityWindupRatio: 0.28,
        abilityActiveEndRatio: 0.58,
        abilityPersonality: undefined,
        heavyCharging: false,
        heavyChargeRatio: 0,
        heavyTimer: 0,
        dashTimer: 0,
        slamTimer: 0,
        ultBurstTimer: 0,
        transformTimer: 0,
        hitReactTimer: 0,
        staggerTimer: 0,
        lowHp: false,
        interacting: false,
        frenzyActive: false,
        convergenceActive: false,
        signatureActive: false,
        signatureTime: 0,
        victoryPose: false,
        defeatPose: false,
        menuPreview: false,
        menuElapsed: 0,
        inHq: false,
        peacefulSpotActive: false,
        idleSec: 0,
        prayerElapsed: 0,
        presentationAnimId: 'GAMEPLAY_STANDARD',
        presentationElapsed: 0,
        presentationPhase: 0,
      };
    }
    const prevPrayerHandsRef = useRef<boolean | null>(null);
    const prevMatStateRef = useRef({
      sorrowBlend: -1,
      isConv: false,
      frenzy: false,
      accent: '',
    });
    const prevPersonalityRef = useRef<Personality>(
      rigStateRef.current.personality,
    );
    const nextBlinkAtRef = useRef(2.8);
    const blinkTimerRef = useRef(0);
    const stridePhaseRef = useRef(0);
    const prevTwistRef = useRef(0);

    // Core skeletal rig refs (100% preserved compatibility with kaelAnimation.ts)
    const bodyPivot = useRef<THREE.Group>(null);
    const hipsRef = useRef<THREE.Group>(null);
    const torsoRef = useRef<THREE.Group>(null);
    const chestRef = useRef<THREE.Group>(null);
    const headRef = useRef<THREE.Group>(null);
    const leftArmRef = useRef<THREE.Group>(null);
    const rightArmRef = useRef<THREE.Group>(null);
    const leftForearmRef = useRef<THREE.Group>(null);
    const rightForearmRef = useRef<THREE.Group>(null);
    const leftWristRef = useRef<THREE.Group>(null);
    const rightWristRef = useRef<THREE.Group>(null);
    const leftPalmRef = useRef<THREE.Mesh>(null);
    const rightPalmRef = useRef<THREE.Mesh>(null);
    const leftThumbRef = useRef<THREE.Mesh>(null);
    const rightThumbRef = useRef<THREE.Mesh>(null);
    const leftFingersRef = useRef<THREE.Group>(null);
    const rightFingersRef = useRef<THREE.Group>(null);
    const leftFingerMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
    const rightFingerMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
    const leftLegRef = useRef<THREE.Group>(null);
    const rightLegRef = useRef<THREE.Group>(null);
    const leftKneeRef = useRef<THREE.Group>(null);
    const rightKneeRef = useRef<THREE.Group>(null);
    const leftFootRef = useRef<THREE.Group>(null);
    const rightFootRef = useRef<THREE.Group>(null);

    // Cloth & hair secondary motion refs
    const coatTailLeftRef = useRef<THREE.Group>(null);
    const coatTailRightRef = useRef<THREE.Group>(null);
    const coatTailBackRef = useRef<THREE.Group>(null);
    const waistSashRef = useRef<THREE.Group>(null);
    const scarfSeg1 = useRef<THREE.Group>(null);
    const scarfSeg2 = useRef<THREE.Group>(null);
    const scarfSeg3 = useRef<THREE.Group>(null);
    const hairCrownRef = useRef<THREE.Group>(null);
    const hairBackRef = useRef<THREE.Group>(null);
    const mysteryBangRef = useRef<THREE.Mesh>(null);
    const leftPauldronRef = useRef<THREE.Group>(null);
    const menuAccentLightRef = useRef<THREE.PointLight>(null);

    // Facial rig refs
    const browLeftRef = useRef<THREE.Group>(null);
    const browRightRef = useRef<THREE.Group>(null);
    const browShadowLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const browShadowRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const eyeApertureLeftRef = useRef<THREE.Group>(null);
    const eyeApertureRightRef = useRef<THREE.Group>(null);
    const eyelidTopLeftRef = useRef<THREE.Mesh>(null);
    const eyelidTopRightRef = useRef<THREE.Mesh>(null);
    const eyelidBotLeftRef = useRef<THREE.Mesh>(null);
    const eyelidBotRightRef = useRef<THREE.Mesh>(null);
    const irisLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const irisRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const pupilLeftRef = useRef<THREE.Mesh>(null);
    const pupilRightRef = useRef<THREE.Mesh>(null);
    const eyeGroupLeftRef = useRef<THREE.Group>(null);
    const eyeGroupRightRef = useRef<THREE.Group>(null);
    const mouthCalmRef = useRef<THREE.Mesh>(null);
    const mouthFrownRef = useRef<THREE.Mesh>(null);
    const mouthSmirkRef = useRef<THREE.Mesh>(null);
    const mouthGrinRef = useRef<THREE.Group>(null);
    const mouthLaughRef = useRef<THREE.Group>(null);
    const mouthGentleSmileRef = useRef<THREE.Mesh>(null);
    const mouthShockRef = useRef<THREE.Mesh>(null);
    const mouthSadRef = useRef<THREE.Mesh>(null);

    const tearPoolLeftRef = useRef<THREE.Mesh>(null);
    const tearPoolRightRef = useRef<THREE.Mesh>(null);
    const tearPoolLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearPoolRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearTrailLeftRef = useRef<THREE.Mesh>(null);
    const tearTrailRightRef = useRef<THREE.Mesh>(null);
    const tearTrailLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearTrailRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearDropLeftRef = useRef<THREE.Mesh>(null);
    const tearDropRightRef = useRef<THREE.Mesh>(null);
    const tearDropLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearDropRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const tearFallDropRef = useRef<THREE.Mesh>(null);
    const tearFallDropMat = useRef<THREE.MeshBasicMaterial>(null);

    // Emblem, gauntlet & weapon refs
    const emblemLeftMat = useRef<THREE.MeshStandardMaterial>(null);
    const emblemRightMat = useRef<THREE.MeshStandardMaterial>(null);
    const gauntletCoreMat = useRef<THREE.MeshStandardMaterial>(null);
    const gauntletKnucklesRef = useRef<THREE.Group>(null);
    const groundAuraMat = useRef<THREE.MeshBasicMaterial>(null);
    const katanaGroupRef = useRef<THREE.Group>(null);
    const katanaWrathRef = useRef<THREE.Group>(null);
    const katanaMercyRef = useRef<THREE.Group>(null);
    const katanaHarmonyRef = useRef<THREE.Group>(null);
    const katanaSheathRef = useRef<THREE.Group>(null);
    const katanaSheathedHiltRef = useRef<THREE.Group>(null);
    const katanaWrathRank2Ref = useRef<THREE.Mesh>(null);
    const katanaWrathRank3Ref = useRef<THREE.Group>(null);
    const katanaWrathRank5Ref = useRef<THREE.Mesh>(null);
    const katanaMercyRank2Ref = useRef<THREE.Mesh>(null);
    const katanaMercyRank3Ref = useRef<THREE.Group>(null);
    const katanaMercyRank5Ref = useRef<THREE.Mesh>(null);
    const katanaEdgeMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaWrathCoreMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaMercyEdgeMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaMercyCoreMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaHarmonyCoreMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaHarmonyCrimsonMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaHarmonyCyanMat = useRef<THREE.MeshStandardMaterial>(null);
    const katanaTransformRef = useRef<{
      prevForm: 'RAGE' | 'SORROW' | 'CONVERGENCE';
      fromForm: 'RAGE' | 'SORROW' | 'CONVERGENCE';
      toForm: 'RAGE' | 'SORROW' | 'CONVERGENCE';
      timer: number;
    }>({
      prevForm: 'RAGE',
      fromForm: 'RAGE',
      toForm: 'RAGE',
      timer: 0,
    });
    const twinLeftGroupRef = useRef<THREE.Group>(null);
    const twinRightGroupRef = useRef<THREE.Group>(null);
    const twinLeftMat = useRef<THREE.MeshStandardMaterial>(null);
    const twinRightMat = useRef<THREE.MeshStandardMaterial>(null);
    const scytheGroupRef = useRef<THREE.Group>(null);
    const scytheEdgeMat = useRef<THREE.MeshStandardMaterial>(null);
    const hammerGroupRef = useRef<THREE.Group>(null);
    const hammerCoreMat = useRef<THREE.MeshStandardMaterial>(null);
    const hammerCoreRingRef = useRef<THREE.Mesh>(null);
    const bowGroupRef = useRef<THREE.Group>(null);
    const bowLimbGlowMat = useRef<THREE.MeshStandardMaterial>(null);
    const bowStringTopRef = useRef<THREE.Mesh>(null);
    const bowStringBotRef = useRef<THREE.Mesh>(null);
    const bowArrowRef = useRef<THREE.Group>(null);
    const bowArrowMat = useRef<THREE.MeshBasicMaterial>(null);
    const bowMuzzleRef = useRef<THREE.Mesh>(null);
    const bowMuzzleMat = useRef<THREE.MeshBasicMaterial>(null);
    const bowStreakRef = useRef<THREE.Mesh>(null);
    const bowStreakMat = useRef<THREE.MeshBasicMaterial>(null);
    const slashGroupRef = useRef<THREE.Group>(null);
    const slashTrailRef = useRef<THREE.Mesh>(null);
    const slashTrailMat = useRef<THREE.MeshBasicMaterial>(null);
    const slashGroup2Ref = useRef<THREE.Group>(null);
    const slashTrail2Ref = useRef<THREE.Mesh>(null);
    const slashTrail2Mat = useRef<THREE.MeshBasicMaterial>(null);
    const heavyChargeRightRef = useRef<THREE.Mesh>(null);
    const heavyChargeRightMat = useRef<THREE.MeshBasicMaterial>(null);
    const heavyChargeLeftRef = useRef<THREE.Mesh>(null);
    const heavyChargeLeftMat = useRef<THREE.MeshBasicMaterial>(null);
    const frenzyAuraGroupRef = useRef<THREE.Group>(null);
    const sanctuaryDomeRef = useRef<THREE.Group>(null);
    const sanctuaryDomeMat = useRef<THREE.MeshBasicMaterial>(null);
    const sanctuarySealMat = useRef<THREE.MeshBasicMaterial>(null);
    const sanctuaryRibbon1Ref = useRef<THREE.Mesh>(null);
    const sanctuaryRibbon2Ref = useRef<THREE.Mesh>(null);
    const sanctuaryRibbon1Mat = useRef<THREE.MeshBasicMaterial>(null);
    const sanctuaryRibbon2Mat = useRef<THREE.MeshBasicMaterial>(null);
    const convergenceOrbitRef = useRef<THREE.Group>(null);
    const convCastGroupRef = useRef<THREE.Group>(null);
    const convRageAppRef = useRef<THREE.Group>(null);
    const convSorrowAppRef = useRef<THREE.Group>(null);
    const convEmblemRef = useRef<THREE.Mesh>(null);
    const convRageMat = useRef<THREE.MeshBasicMaterial>(null);
    const convSorrowMat = useRef<THREE.MeshBasicMaterial>(null);
    const convEmblemMat = useRef<THREE.MeshBasicMaterial>(null);
    // Sorrow contemplative prayer hand light & gentle rising cyan petals
    const prayerLightGroupRef = useRef<THREE.Group>(null);
    const prayerCoreMat = useRef<THREE.MeshBasicMaterial>(null);
    const prayerHaloMat = useRef<THREE.MeshBasicMaterial>(null);
    const prayerPetalRefs = useRef<Array<THREE.Mesh | null>>([]);
    const prayerPetalMats = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

    // Clean disposal of per-instance materials on unmount (shared geometries & cached textures live at module scope)
    useEffect(() => {
      return () => {
        skinMat.dispose();
        hairMat.dispose();
        coatMat.dispose();
        lapelMat.dispose();
        innerClothMat.dispose();
        leatherMat.dispose();
        pantsMat.dispose();
        armorMetalMat.dispose();
        metalTrimMat.dispose();
        scarfMat.dispose();
        scarfDeepMat.dispose();
      };
    }, [
      armorMetalMat,
      coatMat,
      hairMat,
      innerClothMat,
      lapelMat,
      leatherMat,
      metalTrimMat,
      pantsMat,
      scarfDeepMat,
      scarfMat,
      skinMat,
    ]);

    useFrame(({clock}, delta) => {
      const s = rigStateRef.current;
      if (s.paused || s.hitStopActive) return;
      const detailed = perfMonitor.isDetailedEnabled();
      const animStartMs = detailed ? performance.now() : 0;
      const dt = Math.min(delta, 0.05);
      const t = clock.getElapsedTime();

      const body = bodyPivot.current;
      const torso = torsoRef.current;
      const chest = chestRef.current;
      const head = headRef.current;
      const lArm = leftArmRef.current;
      const rArm = rightArmRef.current;
      const lFore = leftForearmRef.current;
      const rFore = rightForearmRef.current;
      const lLeg = leftLegRef.current;
      const rLeg = rightLegRef.current;
      const lKnee = leftKneeRef.current;
      const rKnee = rightKneeRef.current;
      if (
        !body ||
        !torso ||
        !chest ||
        !head ||
        !lArm ||
        !rArm ||
        !lFore ||
        !rFore ||
        !lLeg ||
        !rLeg ||
        !lKnee ||
        !rKnee
      ) {
        return;
      }

      // On ordinary manifestation switch: immediately purge incompatible facial residuals AND reset
      // incompatible arm/wrist/finger/head poses through the incoming manifestation's clean neutral stance!
      if (prevPersonalityRef.current !== s.personality) {
        prevPersonalityRef.current = s.personality;
        if (slashTrailRef.current) slashTrailRef.current.visible = false;
        if (slashTrail2Ref.current) slashTrail2Ref.current.visible = false;
        if (!s.activeCinematicId) {
          snapIncompatibleFacialResiduals(curFaceRef.current, s.personality);
          resetIncompatiblePoseOnSwitch(curPoseRef.current, s.personality);
        }
      }

      // SINGLE AUTHORITATIVE PRESENTATION RESOLVER — drives face, body, hands, weapons & VFX on ONE clock!
      const pIn = presInputRef.current!;
      pIn.t = t;
      pIn.personality = s.personality;
      pIn.weapon = s.weapon;
      pIn.menuPreview = s.menuPreview;
      pIn.menuElapsed = s.menuElapsed ?? 0;
      pIn.inHq = Boolean(s.inHq);
      pIn.peacefulSpotActive = Boolean(s.peacefulSpotActive);
      pIn.idleSec = s.idleSec ?? 0;
      pIn.prayerElapsed = s.prayerElapsed ?? 0;
      pIn.moving = s.moving;
      pIn.inCombat = s.inCombat;
      pIn.lowHp = s.lowHp;
      pIn.attackTimer = s.attackTimer;
      pIn.heavyTimer = s.heavyTimer;
      pIn.slamTimer = s.slamTimer;
      pIn.heavyCharging = Boolean(s.heavyCharging);
      pIn.frenzyActive = s.frenzyActive;
      pIn.hitReactTimer = s.hitReactTimer;
      pIn.staggerTimer = s.staggerTimer;
      pIn.activeAbilityId = s.activeAbilityId ?? null;
      pIn.abilityPhase = s.abilityPhase ?? 0;
      pIn.abilityWindupRatio = s.abilityWindupRatio ?? 0.28;
      pIn.abilityPersonality = s.abilityPersonality;
      pIn.activeCinematicId = s.activeCinematicId;
      pIn.activeCinematicWeaponVisible = Boolean(s.cinematicWeaponVisible);
      pIn.victoryPose = s.victoryPose;
      pIn.defeatPose = s.defeatPose;
      pIn.lookOffsetX = s.lookOffsetX;
      pIn.dialogueSpeaker = s.dialogueSpeaker ?? null;
      pIn.dialogueMood = s.dialogueMood ?? '';

      const pres = resolveCharacterPresentation(pIn, presentationRef.current);

      const inCine = pres.animId === 'CINEMATIC_OVERRIDE';
      const tf = targetFaceRef.current;
      const prayerLightLevel = pres.prayerLightIntensity;

      if (inCine && s.activeCinematicId) {
        resetPoseToNeutral(targetPoseRef.current);
        evaluateCinematicPose(
          s.activeCinematicId,
          s.cinematicTime,
          targetPoseRef.current,
          tf,
          s.personality,
        );
      } else {
        applyExpressionPreset(pres.expression, pres.manifestation, tf);
        tf.lookX = pres.lookX;
        tf.lookY = pres.lookY;
        if (pres.laughJawWave > 0 && pres.manifestation === 'RAGE') {
          tf.mouthOpenY = 1.0 + pres.laughJawWave;
        }
        if (pres.prayerTearOpacity > 0 && pres.manifestation === 'SORROW') {
          tf.tearPoolOpacity = Math.max(
            tf.tearPoolOpacity,
            pres.prayerTearOpacity,
          );
        }
        if (pres.tearFlowStrength > 0 && pres.manifestation === 'SORROW') {
          tf.tearFlowStrength = Math.max(
            tf.tearFlowStrength,
            pres.tearFlowStrength,
          );
        }
      }

      dampFacialState(curFaceRef.current, tf, inCine ? 14 : 13, dt);
      const cf = curFaceRef.current;

      const sorrowBlend = cf.sorrowBlend;
      const isConv =
        s.personality === 'CONVERGENCE' ||
        s.convergenceActive ||
        cf.convergenceBlend > 0.35;

      COL_TEMP.copy(COL_RAGE).lerp(COL_SORROW, sorrowBlend);

      // Expressive Iris Textures & Subtle Intensity Modulation (never washed out!)
      if (irisLeftMat.current && irisRightMat.current) {
        const wantLeftSorrow = !isConv && sorrowBlend >= 0.5;
        const wantRightSorrow = isConv || sorrowBlend >= 0.5;
        const targetLeftTex = wantLeftSorrow ? irisSorrowTex : irisRageTex;
        const targetRightTex = wantRightSorrow ? irisSorrowTex : irisRageTex;
        if (irisLeftMat.current.map !== targetLeftTex) {
          irisLeftMat.current.map = targetLeftTex;
          irisLeftMat.current.needsUpdate = true;
        }
        if (irisRightMat.current.map !== targetRightTex) {
          irisRightMat.current.map = targetRightTex;
          irisRightMat.current.needsUpdate = true;
        }
        const tint = 0.78 + Math.min(0.28, cf.eyeGlow * 0.12);
        irisLeftMat.current.color.setRGB(tint, tint, tint);
        irisRightMat.current.color.setRGB(tint, tint, tint);
      }

      // Divided-Soul Chest Emblem (Left Half = Rage/Active, Right Half = Sorrow/Active, Convergence = Split Duality!)
      if (emblemLeftMat.current && emblemRightMat.current) {
        const pulse = 1.15 + Math.sin(t * (s.frenzyActive ? 9 : 3.4)) * 0.22;
        if (isConv) {
          emblemLeftMat.current.color.copy(COL_RAGE);
          emblemLeftMat.current.emissive.copy(COL_RAGE);
          emblemLeftMat.current.emissiveIntensity = pulse + 0.25;
          emblemRightMat.current.color.copy(COL_SORROW_BRIGHT);
          emblemRightMat.current.emissive.copy(COL_SORROW);
          emblemRightMat.current.emissiveIntensity = pulse + 0.25;
        } else {
          emblemLeftMat.current.color.copy(COL_TEMP);
          emblemLeftMat.current.emissive.copy(COL_TEMP);
          emblemLeftMat.current.emissiveIntensity = pulse;
          emblemRightMat.current.color.copy(COL_TEMP);
          emblemRightMat.current.emissive.copy(COL_TEMP);
          emblemRightMat.current.emissiveIntensity = pulse * 0.72;
        }
      }

      // Fracture Gauntlet Supernatural Core
      if (gauntletCoreMat.current) {
        const gCol = isConv ? COL_GOLD : COL_TEMP;
        gauntletCoreMat.current.color.copy(gCol);
        gauntletCoreMat.current.emissive.copy(gCol);
        const chargeBoost = s.heavyCharging
          ? (s.heavyChargeRatio ?? 0) * 1.1
          : 0;
        gauntletCoreMat.current.emissiveIntensity =
          s.attackTimer > 0 || s.heavyTimer > 0 || s.activeAbilityId
            ? 2.1
            : s.frenzyActive
              ? 1.85
              : 1.2 + chargeBoost;
      }
      // Temporarily stow bulky gauntlet knuckle crest during Sorrow's open-hand palm-to-palm prayer;
      // restores full equipment presentation immediately when exiting prayer or switching to Rage/combat!
      if (gauntletKnucklesRef.current) {
        gauntletKnucklesRef.current.visible =
          s.weapon === 'GAUNTLETS' && !pres.openHandPrayerMode;
      }

      const ms = prevMatStateRef.current;
      if (
        Math.abs(ms.sorrowBlend - sorrowBlend) > 0.004 ||
        ms.isConv !== isConv ||
        ms.frenzy !== s.frenzyActive ||
        ms.accent !== s.outfitAccent
      ) {
        ms.sorrowBlend = sorrowBlend;
        ms.isConv = isConv;
        ms.frenzy = s.frenzyActive;
        ms.accent = s.outfitAccent;

        // Subtle manifestation hair sheen shift (subtle crimson warmth on Rage Frenzy/combat, cool midnight on Sorrow)
        if (isConv) {
          hairMat.color.copy(HAIR_BASE);
        } else if (s.frenzyActive && sorrowBlend < 0.4) {
          hairMat.color.copy(HAIR_RAGE_FLAME);
        } else {
          hairMat.color.copy(HAIR_BASE).lerp(HAIR_SORROW_TIDE, sorrowBlend * 0.8);
        }

        // Manifestation Material Variants (FRACTURED VANGUARD Coat, Lapels, Scarf, Burnished Metal, Trim)
        if (s.outfitAccent === 'WARDEN_GOLD') {
          coatMat.color.copy(COAT_WARDEN);
        } else if (s.outfitAccent === 'ECLIPSE') {
          coatMat.color.copy(COAT_ECLIPSE);
        } else if (s.outfitAccent === 'CRIMSON_SOVEREIGN') {
          coatMat.color.copy(COAT_SOVEREIGN);
        } else if (isConv) {
          coatMat.color.copy(COAT_CONV);
        } else {
          coatMat.color.copy(COAT_RAGE).lerp(COAT_SORROW, sorrowBlend);
        }

        if (isConv) {
          lapelMat.color.copy(LAPEL_CONV);
          scarfMat.color.copy(SCARF_CONV);
          scarfDeepMat.color.copy(SCARF_DEEP_CONV);
          armorMetalMat.color.copy(METAL_CONV);
        } else {
          lapelMat.color.copy(LAPEL_RAGE).lerp(LAPEL_SORROW, sorrowBlend);
          scarfMat.color.copy(SCARF_RAGE).lerp(SCARF_SORROW, sorrowBlend);
          scarfDeepMat.color
            .copy(SCARF_DEEP_RAGE)
            .lerp(SCARF_DEEP_SORROW, sorrowBlend);
          armorMetalMat.color.copy(METAL_RAGE).lerp(METAL_SORROW, sorrowBlend);
        }

        if (s.outfitAccent === 'WARDEN_GOLD') {
          metalTrimMat.color.set('#E2C176');
        } else if (s.outfitAccent === 'ECLIPSE') {
          metalTrimMat.color.set('#9F8AD6');
        } else if (s.outfitAccent === 'CRIMSON_SOVEREIGN') {
          metalTrimMat.color.set('#E07A82');
        } else if (isConv) {
          metalTrimMat.color.copy(TRIM_CONV);
        } else {
          metalTrimMat.color.copy(TRIM_RAGE).lerp(TRIM_SORROW, sorrowBlend);
        }
      }

      if (groundAuraMat.current) {
        groundAuraMat.current.color.copy(
          s.counterReady || isConv ? COL_GOLD : COL_TEMP,
        );
        groundAuraMat.current.opacity = s.counterReady
          ? 0.46 + Math.sin(t * 14) * 0.12
          : s.frenzyActive
            ? 0.38
            : 0.22;
      }

      // Authoritative weapon visibility override comes directly from the single presentation resolver!
      const hideHeldWeaponsForGesture = pres.hideHeldWeapons;

      // Weapon Material & Visibility Synchronization (All 6 Weapons!)
      const chargeProg = s.heavyCharging
        ? THREE.MathUtils.clamp(s.heavyChargeRatio ?? 0, 0, 1)
        : 0;
      const activeWeaponGlow =
        s.attackTimer > 0 || s.heavyTimer > 0 || s.activeAbilityId
          ? 2.25
          : s.counterReady
            ? 2.15 + Math.sin(t * 12) * 0.22
            : s.frenzyActive
              ? 1.9
              : 1.45 + chargeProg * 1.1;
      const wCol =
        s.counterReady || (s.heavyCharging && chargeProg >= 0.96) || isConv
          ? COL_GOLD
          : COL_TEMP;

      const activeSwordForm: 'RAGE' | 'SORROW' | 'CONVERGENCE' = isConv
        ? 'CONVERGENCE'
        : sorrowBlend >= 0.5
          ? 'SORROW'
          : 'RAGE';
      const kt = katanaTransformRef.current;
      if (kt.prevForm !== activeSwordForm) {
        kt.fromForm = kt.prevForm;
        kt.toForm = activeSwordForm;
        kt.prevForm = activeSwordForm;
        kt.timer = s.weapon === 'KATANA' ? 0.42 : 0;
      } else if (kt.timer > 0) {
        kt.timer = Math.max(0, kt.timer - dt);
      }

      const wMasteryRank = Math.max(1, s.weaponMasteryRank ?? 1);

      // Hip Sheath (Silent Mercy Saya) — visible in Sorrow/Convergence when Echo Katana is equipped!
      if (katanaSheathRef.current && katanaSheathedHiltRef.current) {
        const showSheath =
          s.weapon === 'KATANA' && activeSwordForm !== 'RAGE';
        katanaSheathRef.current.visible = showSheath;
        katanaSheathRef.current.matrixAutoUpdate = showSheath;
        if (showSheath) {
          // Hilt sits visibly inside the sheath ONLY when the sword is stowed/sheathed (never duplicated!)
          katanaSheathedHiltRef.current.visible = hideHeldWeaponsForGesture;
          katanaSheathedHiltRef.current.matrixAutoUpdate = hideHeldWeaponsForGesture;
        }
      }

      if (katanaGroupRef.current) {
        const showKatana = !hideHeldWeaponsForGesture && s.weapon === 'KATANA';
        katanaGroupRef.current.visible = showKatana;
        katanaGroupRef.current.matrixAutoUpdate = showKatana;
        if (showKatana) {
          const transDur = 0.42;
          const transProg = kt.timer > 0 ? 1 - kt.timer / transDur : 1;
          const pulseFlash = kt.timer > 0 ? Math.sin(transProg * Math.PI) * 1.35 : 0;

          const showWrath =
            activeSwordForm === 'RAGE' ||
            (kt.timer > 0 && kt.fromForm === 'RAGE' && transProg < 0.48);
          const showMercy =
            activeSwordForm === 'SORROW' ||
            (kt.timer > 0 && kt.fromForm === 'SORROW' && transProg < 0.48);
          const showHarmony =
            activeSwordForm === 'CONVERGENCE' ||
            (kt.timer > 0 && kt.fromForm === 'CONVERGENCE' && transProg < 0.48);

          if (katanaWrathRef.current) {
            katanaWrathRef.current.visible = showWrath;
            katanaWrathRef.current.matrixAutoUpdate = showWrath;
            if (showWrath) {
              const sc =
                kt.timer > 0
                  ? activeSwordForm === 'RAGE'
                    ? THREE.MathUtils.lerp(0.58, 1.0, transProg)
                    : THREE.MathUtils.lerp(1.0, 0.46, Math.min(1, transProg * 2.1))
                  : 1.0;
              katanaWrathRef.current.scale.set(sc, sc, sc);
            }
          }
          if (katanaMercyRef.current) {
            katanaMercyRef.current.visible = showMercy;
            katanaMercyRef.current.matrixAutoUpdate = showMercy;
            if (showMercy) {
              const sc =
                kt.timer > 0
                  ? activeSwordForm === 'SORROW'
                    ? THREE.MathUtils.lerp(0.62, 1.0, transProg)
                    : THREE.MathUtils.lerp(1.0, 0.52, Math.min(1, transProg * 2.1))
                  : 1.0;
              katanaMercyRef.current.scale.set(sc, sc, sc);
            }
          }
          if (katanaHarmonyRef.current) {
            katanaHarmonyRef.current.visible = showHarmony;
            katanaHarmonyRef.current.matrixAutoUpdate = showHarmony;
            if (showHarmony) {
              const sc =
                kt.timer > 0
                  ? activeSwordForm === 'CONVERGENCE'
                    ? THREE.MathUtils.lerp(0.65, 1.0, transProg)
                    : THREE.MathUtils.lerp(1.0, 0.55, Math.min(1, transProg * 2.1))
                  : 1.0;
              katanaHarmonyRef.current.scale.set(sc, sc, sc);
            }
          }

          // Strictly gate ornament animations & material updates ONLY for actually visible sword forms!
          if (showWrath) {
            if (katanaWrathRank2Ref.current) {
              katanaWrathRank2Ref.current.visible = wMasteryRank >= 2;
            }
            if (katanaWrathRank3Ref.current) {
              katanaWrathRank3Ref.current.visible = wMasteryRank >= 3;
              if (wMasteryRank >= 3) {
                katanaWrathRank3Ref.current.rotation.y = t * 2.4;
              }
            }
            if (katanaWrathRank5Ref.current) {
              katanaWrathRank5Ref.current.visible = wMasteryRank >= 5;
            }
            if (katanaEdgeMat.current) {
              katanaEdgeMat.current.color.copy(
                s.counterReady ? COL_GOLD : COL_RAGE,
              );
              katanaEdgeMat.current.emissive.copy(
                s.counterReady ? COL_GOLD : COL_RAGE,
              );
              katanaEdgeMat.current.emissiveIntensity =
                activeWeaponGlow + pulseFlash;
            }
            if (katanaWrathCoreMat.current) {
              katanaWrathCoreMat.current.emissiveIntensity =
                activeWeaponGlow + 0.4 + pulseFlash;
            }
          }

          if (showMercy) {
            if (katanaMercyRank2Ref.current) {
              katanaMercyRank2Ref.current.visible = wMasteryRank >= 2;
            }
            if (katanaMercyRank3Ref.current) {
              katanaMercyRank3Ref.current.visible = wMasteryRank >= 3;
              if (wMasteryRank >= 3) {
                katanaMercyRank3Ref.current.rotation.y = -t * 2.0;
              }
            }
            if (katanaMercyRank5Ref.current) {
              katanaMercyRank5Ref.current.visible = wMasteryRank >= 5;
            }
            if (katanaMercyEdgeMat.current) {
              katanaMercyEdgeMat.current.color.copy(
                s.counterReady ? COL_GOLD : COL_SORROW_BRIGHT,
              );
              katanaMercyEdgeMat.current.emissive.copy(
                s.counterReady ? COL_GOLD : COL_SORROW,
              );
              katanaMercyEdgeMat.current.emissiveIntensity =
                activeWeaponGlow * 0.9 + pulseFlash;
            }
            if (katanaMercyCoreMat.current) {
              katanaMercyCoreMat.current.emissiveIntensity =
                activeWeaponGlow + 0.3 + pulseFlash;
            }
          }

          if (showHarmony) {
            if (katanaHarmonyCoreMat.current) {
              katanaHarmonyCoreMat.current.emissiveIntensity =
                activeWeaponGlow + 0.55 + pulseFlash;
            }
            if (katanaHarmonyCrimsonMat.current) {
              katanaHarmonyCrimsonMat.current.emissiveIntensity =
                activeWeaponGlow + pulseFlash;
            }
            if (katanaHarmonyCyanMat.current) {
              katanaHarmonyCyanMat.current.emissiveIntensity =
                activeWeaponGlow + pulseFlash;
            }
          }
        }
      }

      if (
        twinLeftGroupRef.current &&
        twinRightGroupRef.current &&
        twinLeftMat.current &&
        twinRightMat.current
      ) {
        const showTwins =
          !hideHeldWeaponsForGesture && s.weapon === 'TWIN_BLADES';
        twinLeftGroupRef.current.visible = showTwins;
        twinLeftGroupRef.current.matrixAutoUpdate = showTwins;
        twinRightGroupRef.current.visible = showTwins;
        twinRightGroupRef.current.matrixAutoUpdate = showTwins;
        if (showTwins) {
          const leftCol = isConv ? COL_RAGE_BRIGHT : wCol;
          const rightCol = isConv ? COL_SORROW_BRIGHT : wCol;
          twinLeftMat.current.color.copy(leftCol);
          twinLeftMat.current.emissive.copy(leftCol);
          twinLeftMat.current.emissiveIntensity = activeWeaponGlow;
          twinRightMat.current.color.copy(rightCol);
          twinRightMat.current.emissive.copy(rightCol);
          twinRightMat.current.emissiveIntensity = activeWeaponGlow;
        }
      }

      if (scytheGroupRef.current && scytheEdgeMat.current) {
        const showScythe = !hideHeldWeaponsForGesture && s.weapon === 'SCYTHE';
        scytheGroupRef.current.visible = showScythe;
        scytheGroupRef.current.matrixAutoUpdate = showScythe;
        if (showScythe) {
          scytheEdgeMat.current.color.copy(wCol);
          scytheEdgeMat.current.emissive.copy(wCol);
          scytheEdgeMat.current.emissiveIntensity = activeWeaponGlow;
        }
      }

      if (hammerGroupRef.current && hammerCoreMat.current) {
        const showHammer =
          !hideHeldWeaponsForGesture && s.weapon === 'GRAVITY_HAMMER';
        hammerGroupRef.current.visible = showHammer;
        hammerGroupRef.current.matrixAutoUpdate = showHammer;
        if (showHammer) {
          const hCol = isConv
            ? COL_GOLD
            : sorrowBlend > 0.5
              ? COL_SORROW_BRIGHT
              : COL_RAGE_BRIGHT;
          hammerCoreMat.current.color.copy(hCol);
          hammerCoreMat.current.emissive.copy(hCol);
          hammerCoreMat.current.emissiveIntensity = activeWeaponGlow + 0.2;
          if (hammerCoreRingRef.current) {
            hammerCoreRingRef.current.rotation.y = t * 3.6;
            hammerCoreRingRef.current.rotation.x = t * 2.2;
          }
        }
      }

      if (bowGroupRef.current) {
        const showBow =
          !hideHeldWeaponsForGesture && s.weapon === 'SPIRIT_BOW';
        bowGroupRef.current.visible = showBow;
        bowGroupRef.current.matrixAutoUpdate = showBow;
        if (showBow) {
          let drawPull = 0.04;
          let showArrow = false;
          let releaseFlash = 0;

          if (s.heavyCharging) {
            const cr = THREE.MathUtils.clamp(s.heavyChargeRatio ?? 0, 0, 1);
            drawPull = 0.08 + cr * 0.34;
            showArrow = true;
          } else if (s.activeAbilityId === 'HEAVY') {
            const ap = s.abilityPhase ?? 0;
            const aw = s.abilityWindupRatio ?? 0.32;
            const aa = s.abilityActiveEndRatio ?? 0.56;
            if (ap < aw) {
              drawPull = 0.42;
              showArrow = true;
            } else {
              const post = (ap - aw) / Math.max(0.01, 1 - aw);
              drawPull =
                0.04 + Math.sin(post * Math.PI * 5) * 0.03 * (1 - post);
              showArrow = false;
              releaseFlash =
                ap <= aa ? 1 - (ap - aw) / Math.max(0.01, aa - aw) : 0;
            }
          } else if (s.attackTimer > 0.01) {
            const dur = Math.max(0.16, s.attackTotal || 0.28);
            const ap = THREE.MathUtils.clamp(
              s.attackPhase ?? 1 - Math.min(1, s.attackTimer / dur),
              0,
              1,
            );
            const wEnd = s.attackWindupRatio ?? 0.42;
            const aEnd = s.attackActiveEndRatio ?? 0.62;
            if (ap < wEnd) {
              drawPull = 0.06 + (ap / Math.max(0.01, wEnd)) * 0.3;
              showArrow = true;
            } else {
              const post = (ap - wEnd) / Math.max(0.01, 1 - wEnd);
              drawPull =
                0.04 + Math.sin(post * Math.PI * 4) * 0.025 * (1 - post);
              showArrow = false;
              releaseFlash =
                ap <= aEnd ? 1 - (ap - wEnd) / Math.max(0.01, aEnd - wEnd) : 0;
            }
          } else if (s.inCombat || s.menuPreview) {
            drawPull = 0.05;
            showArrow = true;
          }

          const halfSpan = 0.58;
          const segLen = Math.hypot(halfSpan, drawPull);
          const bendAng = Math.atan2(drawPull, halfSpan);
          if (bowStringTopRef.current && bowStringBotRef.current) {
            bowStringTopRef.current.position.set(
              0,
              0.12 + drawPull * 0.5,
              -halfSpan * 0.5,
            );
            bowStringTopRef.current.rotation.set(bendAng, 0, 0);
            bowStringTopRef.current.scale.set(1, 1, segLen);

            bowStringBotRef.current.position.set(
              0,
              0.12 + drawPull * 0.5,
              halfSpan * 0.5,
            );
            bowStringBotRef.current.rotation.set(-bendAng, 0, 0);
            bowStringBotRef.current.scale.set(1, 1, segLen);
          }

          if (bowLimbGlowMat.current) {
            const bCol = isConv
              ? COL_GOLD
              : sorrowBlend > 0.5
                ? COL_SORROW_BRIGHT
                : COL_RAGE_BRIGHT;
            bowLimbGlowMat.current.color.copy(bCol);
            bowLimbGlowMat.current.emissive.copy(bCol);
            bowLimbGlowMat.current.emissiveIntensity =
              activeWeaponGlow + (s.heavyCharging ? 0.6 : 0);
          }

          if (bowArrowRef.current && bowArrowMat.current) {
            bowArrowRef.current.visible = showArrow;
            if (showArrow) {
              bowArrowRef.current.position.set(0, -0.24 + drawPull, 0);
              const arrowCol =
                s.heavyCharging && (s.heavyChargeRatio ?? 0) >= 0.96
                  ? COL_GOLD
                  : isConv
                    ? COL_GOLD
                    : sorrowBlend > 0.5
                      ? COL_SORROW_BRIGHT
                      : COL_RAGE_BRIGHT;
              bowArrowMat.current.color.copy(arrowCol);
            }
          }

          if (bowMuzzleRef.current && bowMuzzleMat.current) {
            bowMuzzleRef.current.visible = releaseFlash > 0.05;
            if (releaseFlash > 0.05) {
              const sc = 0.55 + (1 - releaseFlash) * 1.15;
              bowMuzzleRef.current.scale.setScalar(sc);
              bowMuzzleMat.current.color.copy(
                isConv
                  ? COL_GOLD
                  : sorrowBlend > 0.5
                    ? COL_SORROW_BRIGHT
                    : COL_RAGE_BRIGHT,
              );
              bowMuzzleMat.current.opacity = releaseFlash * 0.85;
            }
          }
          if (bowStreakRef.current && bowStreakMat.current) {
            bowStreakRef.current.visible = releaseFlash > 0.05;
            if (releaseFlash > 0.05) {
              const stretch = 0.65 + (1 - releaseFlash) * 1.45;
              bowStreakRef.current.scale.set(
                0.85 + releaseFlash * 0.35,
                stretch,
                1,
              );
              bowStreakRef.current.position.set(
                0,
                -0.36 - (1 - releaseFlash) * 0.75,
                0,
              );
              bowStreakMat.current.color.copy(
                isConv
                  ? COL_GOLD
                  : sorrowBlend > 0.5
                    ? COL_SORROW_BRIGHT
                    : COL_RAGE_BRIGHT,
              );
              bowStreakMat.current.opacity = releaseFlash * 0.8;
            }
          }
        }
      }

      // Natural irregular blinking (clamps cleanly after long pause)
      if (t > nextBlinkAtRef.current + 1.0) {
        nextBlinkAtRef.current = t + 1.8;
      } else if (t >= nextBlinkAtRef.current) {
        blinkTimerRef.current = 0.14;
        const quickDouble = Math.sin(t * 17.3) > 0.72;
        nextBlinkAtRef.current =
          t + (quickDouble ? 0.34 : 2.7 + (Math.sin(t * 7.1) + 1) * 1.15);
      }
      if (blinkTimerRef.current > 0) {
        blinkTimerRef.current = Math.max(0, blinkTimerRef.current - dt);
      }
      // Allow subtle natural blinking even during quiet contemplative cinematic beats (never while closed-eye praying!)
      const isBlinking = blinkTimerRef.current > 0.02 && !cf.suppressBlink;

      if (eyelidTopLeftRef.current && eyelidTopRightRef.current) {
        eyelidTopLeftRef.current.scale.y = isBlinking ? 1.0 : cf.leftLidTop;
        eyelidTopRightRef.current.scale.y = isBlinking ? 1.0 : cf.rightLidTop;
      }
      if (eyelidBotLeftRef.current && eyelidBotRightRef.current) {
        const botLift = cf.cheekLift * 0.1;
        eyelidBotLeftRef.current.scale.y = isBlinking
          ? 0.16
          : Math.min(0.45, cf.leftLidBottom + botLift);
        eyelidBotRightRef.current.scale.y = isBlinking
          ? 0.16
          : Math.min(0.45, cf.rightLidBottom + botLift);
      }

      // Gently part asymmetrical framing strand during cinematics/shock so both eyes read cleanly
      if (mysteryBangRef.current) {
        const partOut =
          inCine || cf.pupilScale < 0.78 || cf.tearFlowStrength > 0.2
            ? 0.14
            : 0;
        mysteryBangRef.current.rotation.z =
          0.16 + partOut - sorrowBlend * 0.04;
      }

      if (pupilLeftRef.current && pupilRightRef.current) {
        pupilLeftRef.current.scale.set(cf.pupilScale, cf.pupilScale, 1);
        pupilRightRef.current.scale.set(cf.pupilScale, cf.pupilScale, 1);
      }

      if (eyeGroupLeftRef.current && eyeGroupRightRef.current) {
        const shiftX = cf.lookX * 0.008;
        const shiftY = cf.lookY * 0.004;
        eyeGroupLeftRef.current.position.set(shiftX, shiftY, 0);
        eyeGroupRightRef.current.position.set(shiftX, shiftY, 0);
      }

      // Eye aperture scaling (narrower sharper eyes on Rage, softer open contour on Sorrow)
      if (eyeApertureLeftRef.current && eyeApertureRightRef.current) {
        eyeApertureLeftRef.current.scale.set(1, cf.eyeOpenScale, 1);
        eyeApertureRightRef.current.scale.set(1, cf.eyeOpenScale, 1);
      }

      // VERIFIED EYEBROW ORIENTATION (Front-Facing -Z Camera):
      //  - browLeftRef (x = -0.049, unscaled, inner end at +x): rotZ < 0 slopes inner end DOWN (ANGRY/RAGE), rotZ > 0 raises inner end UP (SAD/SORROW)!
      //  - browRightRef (x = +0.049, scale.x = -1, inner end at scaled -x): rotZ > 0 slopes inner end DOWN (ANGRY/RAGE), rotZ < 0 raises inner end UP (SAD/SORROW)!
      if (browLeftRef.current && browRightRef.current) {
        browLeftRef.current.rotation.z = cf.leftBrowAngle;
        browRightRef.current.rotation.z = -cf.rightBrowAngle;
        browLeftRef.current.position.y = cf.leftBrowY;
        browRightRef.current.position.y = cf.rightBrowY;
      }
      if (browShadowLeftMat.current && browShadowRightMat.current) {
        browShadowLeftMat.current.opacity = cf.browShadowOpacity;
        browShadowRightMat.current.opacity = cf.browShadowOpacity;
      }

      if (
        mouthCalmRef.current &&
        mouthFrownRef.current &&
        mouthSmirkRef.current &&
        mouthGrinRef.current &&
        mouthLaughRef.current &&
        mouthGentleSmileRef.current &&
        mouthShockRef.current &&
        mouthSadRef.current
      ) {
        mouthCalmRef.current.visible = cf.mouthMode === 'CALM';
        mouthFrownRef.current.visible = cf.mouthMode === 'FROWN';
        mouthSmirkRef.current.visible = cf.mouthMode === 'SMIRK';
        mouthGrinRef.current.visible = cf.mouthMode === 'GRIN';
        mouthLaughRef.current.visible = cf.mouthMode === 'LAUGH';
        mouthGentleSmileRef.current.visible = cf.mouthMode === 'GENTLE_SMILE';
        mouthShockRef.current.visible = cf.mouthMode === 'SHOCK';
        mouthSadRef.current.visible = cf.mouthMode === 'SAD';

        if (mouthFrownRef.current.visible) {
          mouthFrownRef.current.scale.set(cf.mouthWidthX, cf.mouthOpenY, 1);
          mouthFrownRef.current.rotation.z = cf.mouthTilt;
        }
        if (mouthSmirkRef.current.visible) {
          mouthSmirkRef.current.scale.set(cf.mouthWidthX, 1, 1);
          mouthSmirkRef.current.rotation.z = cf.mouthTilt;
        }
        if (mouthGrinRef.current.visible) {
          mouthGrinRef.current.scale.set(cf.mouthWidthX, cf.mouthOpenY, 1);
          mouthGrinRef.current.rotation.z = cf.mouthTilt;
        }
        if (mouthLaughRef.current.visible) {
          mouthLaughRef.current.scale.set(cf.mouthWidthX, cf.mouthOpenY, 1);
          mouthLaughRef.current.rotation.z = cf.mouthTilt;
        }
        if (mouthGentleSmileRef.current.visible) {
          mouthGentleSmileRef.current.scale.set(
            cf.mouthWidthX,
            cf.mouthOpenY,
            1,
          );
          mouthGentleSmileRef.current.rotation.z = cf.mouthTilt;
        }
        if (mouthShockRef.current.visible) {
          mouthShockRef.current.scale.set(cf.mouthWidthX, cf.mouthOpenY, 1);
        }
        if (mouthSadRef.current.visible) {
          mouthSadRef.current.scale.set(cf.mouthWidthX, cf.mouthOpenY, 1);
          mouthSadRef.current.rotation.z = cf.mouthTilt;
        }
      }

      // Stylized Curved Anime Tears (Aligned precisely to refined eyes & cheekbones)
      const showPool = cf.tearPoolOpacity > 0.04;
      const showFlow = cf.tearFlowStrength > 0.08;
      if (
        tearPoolLeftRef.current &&
        tearPoolRightRef.current &&
        tearPoolLeftMat.current &&
        tearPoolRightMat.current
      ) {
        tearPoolLeftRef.current.visible = showPool;
        tearPoolRightRef.current.visible = showPool;
        tearPoolLeftMat.current.opacity = cf.tearPoolOpacity * 0.85;
        tearPoolRightMat.current.opacity = cf.tearPoolOpacity * 0.85;
      }
      if (
        tearTrailLeftRef.current &&
        tearTrailRightRef.current &&
        tearTrailLeftMat.current &&
        tearTrailRightMat.current
      ) {
        tearTrailLeftRef.current.visible = showFlow;
        tearTrailRightRef.current.visible = showFlow;
        tearTrailLeftMat.current.opacity = cf.tearFlowStrength * 0.44;
        tearTrailRightMat.current.opacity = cf.tearFlowStrength * 0.44;
      }
      if (
        tearDropLeftRef.current &&
        tearDropRightRef.current &&
        tearDropLeftMat.current &&
        tearDropRightMat.current &&
        tearFallDropRef.current &&
        tearFallDropMat.current
      ) {
        tearDropLeftRef.current.visible = showFlow;
        tearDropRightRef.current.visible = showFlow;
        if (showFlow) {
          const dropL = (t * 0.36) % 1;
          const dropR = (t * 0.36 + 0.45) % 1;
          const alphaL = Math.sin(dropL * Math.PI) * cf.tearFlowStrength * 0.9;
          const alphaR = Math.sin(dropR * Math.PI) * cf.tearFlowStrength * 0.9;
          tearDropLeftMat.current.opacity = alphaL;
          tearDropRightMat.current.opacity = alphaR;
          tearDropLeftRef.current.position.set(
            -0.052 - dropL * 0.004,
            -0.022 - dropL * 0.046,
            -0.132 + dropL * 0.007,
          );
          tearDropRightRef.current.position.set(
            0.052 + dropR * 0.004,
            -0.022 - dropR * 0.046,
            -0.132 + dropR * 0.007,
          );

          const fallCycle = (t * 0.24) % 1;
          const fallOn = fallCycle > 0.6;
          tearFallDropRef.current.visible = fallOn;
          if (fallOn) {
            const fu = (fallCycle - 0.6) / 0.4;
            tearFallDropMat.current.opacity =
              (1 - fu) * cf.tearFlowStrength * 0.8;
            tearFallDropRef.current.position.set(
              -0.056,
              -0.072 - fu * 0.06,
              -0.125 - fu * 0.006,
            );
          }
        } else {
          tearFallDropRef.current.visible = false;
        }
      }

      // Velocity-synchronized distance-integrated stride phase (eliminates foot sliding!)
      const horizSpeed = s.actualSpeed ?? (s.moving ? s.speedRatio * 7.2 : 0);
      if (s.moving && !s.airborne && s.dashTimer <= 0) {
        const strideRadPerMeter =
          s.personality === 'RAGE'
            ? 1.72
            : s.personality === 'SORROW'
              ? 1.5
              : 1.62;
        stridePhaseRef.current =
          (stridePhaseRef.current +
            Math.max(0.4, horizSpeed) * dt * strideRadPerMeter) %
          (Math.PI * 200);
      }

      let blendRate = 20;
      if (!inCine) {
        const animInputs = animInputsRef.current!;
        animInputs.dt = dt;
        animInputs.t = t;
        animInputs.personality = s.personality;
        animInputs.weapon = s.weapon;
        animInputs.moving = s.moving;
        animInputs.sprinting = s.sprinting;
        animInputs.speedRatio = s.speedRatio;
        animInputs.actualSpeed = horizSpeed;
        animInputs.stridePhase = stridePhaseRef.current;
        animInputs.accelDot = s.accelDot;
        animInputs.turnRate = s.turnRate;
        animInputs.velY = s.velY;
        animInputs.airborne = s.airborne;
        animInputs.landTimer = s.landTimer;
        animInputs.brakeTimer = s.brakeTimer;
        animInputs.inCombat = s.inCombat;
        animInputs.attackTimer = s.attackTimer;
        animInputs.attackTotal = s.attackTotal;
        animInputs.attackPhase = s.attackPhase;
        animInputs.attackWindupRatio = s.attackWindupRatio;
        animInputs.attackActiveEndRatio = s.attackActiveEndRatio;
        animInputs.attackCombo = s.attackCombo;
        animInputs.isDashStrike = Boolean(s.isDashStrike);
        animInputs.activeAbilityId = s.activeAbilityId;
        animInputs.abilityPhase = s.abilityPhase;
        animInputs.abilityWindupRatio = s.abilityWindupRatio;
        animInputs.abilityActiveEndRatio = s.abilityActiveEndRatio;
        animInputs.abilityPersonality = s.abilityPersonality;
        animInputs.heavyCharging = s.heavyCharging;
        animInputs.heavyChargeRatio = s.heavyChargeRatio;
        animInputs.heavyTimer = s.heavyTimer;
        animInputs.dashTimer = s.dashTimer;
        animInputs.slamTimer = s.slamTimer;
        animInputs.ultBurstTimer = s.ultBurstTimer;
        animInputs.transformTimer = s.transformTimer;
        animInputs.hitReactTimer = s.hitReactTimer;
        animInputs.staggerTimer = s.staggerTimer;
        animInputs.lowHp = s.lowHp;
        animInputs.interacting = s.interacting;
        animInputs.frenzyActive = s.frenzyActive;
        animInputs.convergenceActive = s.convergenceActive;
        animInputs.signatureActive = false;
        animInputs.signatureTime = 0;
        animInputs.victoryPose = s.victoryPose;
        animInputs.defeatPose = s.defeatPose;
        animInputs.menuPreview = s.menuPreview;
        animInputs.menuElapsed = s.menuElapsed;
        animInputs.inHq = s.inHq;
        animInputs.peacefulSpotActive = s.peacefulSpotActive;
        animInputs.idleSec = s.idleSec;
        animInputs.prayerElapsed = s.prayerElapsed;
        animInputs.presentationAnimId = pres.animId;
        animInputs.presentationElapsed = pres.elapsed;
        animInputs.presentationPhase = pres.localPhase;
        const animState = resolveKaelAnimState(animInputs);
        blendRate = computeTargetPose(
          animState,
          animInputs,
          targetPoseRef.current,
        ).blendRate;
      }

      dampPose(curPoseRef.current, targetPoseRef.current, blendRate, dt);
      const p = curPoseRef.current;

      body.position.y = p.bodyY;
      body.scale.set(p.squashX, p.squashY, p.squashZ);
      if (hipsRef.current) {
        hipsRef.current.rotation.set(0, p.hipsY, p.hipsZ);
      }
      torso.rotation.set(p.torsoX, p.torsoY, p.torsoZ);
      chest.position.y = p.chestY;
      chest.rotation.z = p.chestZ;
      const exprTiltScale = !inCine && !s.moving && !s.inCombat ? 0.45 : 0;
      head.rotation.set(
        p.headX + cf.headTiltPitch * exprTiltScale,
        p.headY,
        p.headZ + cf.headTiltRoll * exprTiltScale,
      );

      // Sorrow Contemplative Prayer Cyan Light & Gentle Rising Spirit Petals
      if (prayerLightGroupRef.current) {
        const showPrayerFx = prayerLightLevel > 0.02;
        prayerLightGroupRef.current.visible = showPrayerFx;
        prayerLightGroupRef.current.matrixAutoUpdate = showPrayerFx;
        if (showPrayerFx) {
          const pulse = 0.88 + Math.sin(t * 4.2) * 0.12;
          if (prayerCoreMat.current) {
            prayerCoreMat.current.opacity = 0.72 * prayerLightLevel * pulse;
          }
          if (prayerHaloMat.current) {
            prayerHaloMat.current.opacity = 0.42 * prayerLightLevel;
          }
          prayerLightGroupRef.current.scale.setScalar(
            0.65 + prayerLightLevel * 0.45,
          );
          for (let pi = 0; pi < 5; pi++) {
            const pm = prayerPetalRefs.current[pi];
            const pMat = prayerPetalMats.current[pi];
            if (!pm || !pMat) continue;
            const cycle = (t * 0.48 + pi * 0.21) % 1;
            const ang = pi * 1.28 + t * 1.1;
            const rad = 0.07 + cycle * 0.16;
            pm.position.set(
              Math.cos(ang) * rad,
              -0.04 + cycle * 0.36,
              Math.sin(ang) * rad * 0.7,
            );
            pm.rotation.set(t * 1.4 + pi, t * 1.1, pi * 0.8);
            pMat.opacity =
              Math.sin(cycle * Math.PI) * 0.78 * prayerLightLevel;
          }
        }
      }

      lArm.rotation.set(p.lArmX, p.lArmY, p.lArmZ);
      lFore.rotation.set(p.lForeX, 0, 0);
      if (leftWristRef.current) {
        leftWristRef.current.rotation.set(p.lWristX, p.lWristY, p.lWristZ);
      }
      rArm.rotation.set(p.rArmX, p.rArmY, p.rArmZ);
      rFore.rotation.set(p.rForeX, 0, 0);
      if (rightWristRef.current) {
        rightWristRef.current.rotation.set(p.rWristX, p.rWristY, p.rWristZ);
      }

      lLeg.rotation.set(p.lLegX, 0, p.lLegZ);
      lKnee.rotation.set(p.lKneeX, 0, 0);
      if (leftFootRef.current) {
        leftFootRef.current.rotation.x = p.lFootX;
      }
      rLeg.rotation.set(p.rLegX, 0, p.rLegZ);
      rKnee.rotation.set(p.rKneeX, 0, 0);
      if (rightFootRef.current) {
        rightFootRef.current.rotation.x = p.rFootX;
      }

      // Articulated Hand & Finger Posing: distinguishes palm-to-palm prayer, relaxed open palms, and clenched fists!
      const isPrayerHands =
        pres.openHandPrayerMode && pres.manifestation === 'SORROW';
      if (leftPalmRef.current && rightPalmRef.current) {
        leftPalmRef.current.scale.set(
          isPrayerHands ? 0.86 : 0.88,
          1.0,
          isPrayerHands ? 0.44 : 0.68,
        );
        rightPalmRef.current.scale.set(
          isPrayerHands ? 0.86 : 0.92,
          1.0,
          isPrayerHands ? 0.44 : 0.72,
        );
      }
      if (leftThumbRef.current && rightThumbRef.current) {
        // Prayer: thumbs align naturally upward along inner palm edge near chest; Fist: folded cleanly over knuckles
        const fistL = THREE.MathUtils.clamp(p.fingerGripL / 1.25, 0, 1);
        const fistR = THREE.MathUtils.clamp(p.fingerGripR / 1.25, 0, 1);
        leftThumbRef.current.position.set(
          isPrayerHands ? 0.032 : 0.036 - fistL * 0.008,
          isPrayerHands ? -0.022 : -0.008,
          isPrayerHands ? 0.004 : -0.018 + fistL * 0.012,
        );
        leftThumbRef.current.rotation.set(
          isPrayerHands ? 0.06 : fistL * 0.65,
          0,
          isPrayerHands ? 0.14 : -0.18 - fistL * 0.45,
        );
        rightThumbRef.current.position.set(
          isPrayerHands ? -0.032 : -0.04 + fistR * 0.008,
          isPrayerHands ? -0.022 : -0.008,
          isPrayerHands ? 0.004 : -0.018 + fistR * 0.012,
        );
        rightThumbRef.current.rotation.set(
          isPrayerHands ? 0.06 : fistR * 0.65,
          0,
          isPrayerHands ? -0.14 : 0.18 + fistR * 0.45,
        );
      }
      if (leftFingersRef.current && rightFingersRef.current) {
        leftFingersRef.current.rotation.x = isPrayerHands ? 0 : p.fingerGripL;
        rightFingersRef.current.rotation.x = isPrayerHands ? 0 : p.fingerGripR;
        if (prevPrayerHandsRef.current !== isPrayerHands) {
          prevPrayerHandsRef.current = isPrayerHands;
          const spreadL = isPrayerHands ? 0.0145 : 0.021;
          const spreadR = isPrayerHands ? 0.0145 : 0.024;
          const fingerLenScale = isPrayerHands ? 1.22 : 1.0;
          const fingerOffsets = [-1.5, -0.5, 0.5, 1.5];
          for (let fi = 0; fi < 4; fi++) {
            const lf = leftFingerMeshRefs.current[fi];
            const rf = rightFingerMeshRefs.current[fi];
            const extraMid = fi === 1 || fi === 2 ? 0.004 : 0;
            if (lf) {
              lf.position.set(
                fingerOffsets[fi] * (spreadL * 0.66),
                -0.026 - extraMid,
                0,
              );
              lf.scale.set(
                isPrayerHands ? 0.92 : 1.0,
                fingerLenScale,
                isPrayerHands ? 0.85 : 1.0,
              );
            }
            if (rf) {
              rf.position.set(
                fingerOffsets[fi] * (spreadR * 0.66),
                -0.026 - extraMid,
                0,
              );
              rf.scale.set(
                isPrayerHands ? 0.88 : 1.0,
                fingerLenScale,
                isPrayerHands ? 0.82 : 1.0,
              );
            }
          }
        }
      }

      // Secondary Left Shoulder Pauldron Articulation (prevents arm-to-armor clipping on high swings & guards!)
      if (leftPauldronRef.current) {
        const armLift = Math.max(0, p.lArmX - 0.35) * 0.28 + Math.max(0, -p.lArmZ - 0.22) * 0.34;
        leftPauldronRef.current.rotation.z = 0.22 - Math.min(0.42, armLift);
        leftPauldronRef.current.rotation.x = THREE.MathUtils.clamp(p.lArmX * 0.14, -0.14, 0.22);
      }

      // Main Menu Showcase Subtle Manifestation Rim Illumination (active ONLY on Title Screen!)
      if (menuAccentLightRef.current) {
        menuAccentLightRef.current.visible = Boolean(s.menuPreview);
        if (s.menuPreview) {
          menuAccentLightRef.current.color.copy(
            isConv ? COL_GOLD : sorrowBlend > 0.5 ? COL_SORROW_BRIGHT : COL_RAGE_BRIGHT,
          );
          menuAccentLightRef.current.intensity = isConv
            ? 2.2
            : sorrowBlend > 0.5
              ? 1.9
              : 2.35;
        }
      }

      // Heavy Charge Weapon Aura + Max-Charge Flash
      if (heavyChargeRightRef.current && heavyChargeRightMat.current) {
        const flashT = s.heavyMaxFlashTimer ?? 0;
        const showCharge = Boolean(s.heavyCharging) || flashT > 0;
        heavyChargeRightRef.current.visible = showCharge;
        if (showCharge) {
          const ratio = s.heavyCharging ? (s.heavyChargeRatio ?? 0.2) : 1;
          const sc = (0.35 + ratio * 0.85) * (flashT > 0 ? 1.35 : 1);
          heavyChargeRightRef.current.scale.setScalar(sc);
          heavyChargeRightRef.current.rotation.y = t * 5.5;
          heavyChargeRightRef.current.rotation.z = t * 4.2;
          heavyChargeRightMat.current.color.copy(
            flashT > 0 || ratio >= 0.98
              ? COL_GOLD
              : isConv
                ? COL_GOLD
                : COL_TEMP,
          );
          heavyChargeRightMat.current.opacity =
            flashT > 0 ? Math.min(0.95, flashT * 4.5) : 0.38 + ratio * 0.48;
        }
      }
      if (heavyChargeLeftRef.current && heavyChargeLeftMat.current) {
        const flashT = s.heavyMaxFlashTimer ?? 0;
        const showLeftCharge =
          (Boolean(s.heavyCharging) || flashT > 0) &&
          (s.weapon === 'TWIN_BLADES' ||
            s.weapon === 'SPIRIT_BOW' ||
            (s.weapon === 'GAUNTLETS' && s.personality === 'SORROW'));
        heavyChargeLeftRef.current.visible = showLeftCharge;
        if (showLeftCharge) {
          const ratio = s.heavyCharging ? (s.heavyChargeRatio ?? 0.2) : 1;
          heavyChargeLeftRef.current.scale.setScalar(0.32 + ratio * 0.78);
          heavyChargeLeftRef.current.rotation.y = -t * 5.5;
          heavyChargeLeftMat.current.color.copy(
            flashT > 0 || ratio >= 0.98 ? COL_GOLD : COL_TEMP,
          );
          heavyChargeLeftMat.current.opacity =
            flashT > 0 ? Math.min(0.9, flashT * 4.2) : 0.35 + ratio * 0.45;
        }
      }

      // Primary & Secondary Tapered Weapon Slash Trails
      if (
        slashGroupRef.current &&
        slashTrailRef.current &&
        slashTrailMat.current &&
        slashGroup2Ref.current &&
        slashTrail2Ref.current &&
        slashTrail2Mat.current
      ) {
        const abId = s.activeAbilityId;
        const abPhase = s.abilityPhase ?? 0;
        const abW = s.abilityWindupRatio ?? 0.28;
        const abA = s.abilityActiveEndRatio ?? 0.6;

        const heavyAbilityActive =
          abId === 'HEAVY' &&
          abPhase >= abW * 0.85 &&
          abPhase <= abA + (1 - abA) * 0.55;
        const convUltSlashActive =
          abId === 'CONVERGENCE_ULTIMATE' &&
          abPhase >= abW * 0.9 &&
          abPhase <= abA + 0.16;

        const dur = Math.max(0.16, s.attackTotal || 0.27);
        const swingProg = THREE.MathUtils.clamp(
          s.attackPhase ?? 1 - Math.min(1, s.attackTimer / dur),
          0,
          1,
        );
        const wEnd = s.attackWindupRatio ?? 0.27;
        const aEnd = s.attackActiveEndRatio ?? 0.56;
        const basicActiveSwing =
          s.attackTimer > 0.01 &&
          swingProg >= wEnd * 0.85 &&
          swingProg <= aEnd + (1 - aEnd) * 0.5;

        const isBowWeapon = s.weapon === 'SPIRIT_BOW';
        const showPrimary =
          !inCine &&
          !s.menuPreview &&
          !isBowWeapon &&
          (heavyAbilityActive ||
            convUltSlashActive ||
            basicActiveSwing ||
            s.heavyTimer > 0.03);
        slashTrailRef.current.visible = showPrimary;

        if (showPrimary) {
          const desiredGeo =
            s.weapon === 'GAUNTLETS'
              ? geos.gauntletPressureGeo
              : s.weapon === 'KATANA'
                ? geos.katanaTrailGeo
                : s.weapon === 'TWIN_BLADES'
                  ? geos.twinTrailGeo
                  : s.weapon === 'SCYTHE'
                    ? geos.scytheTrailGeo
                    : geos.hammerTrailGeo;
          if (slashTrailRef.current.geometry !== desiredGeo) {
            slashTrailRef.current.geometry = desiredGeo;
          }
          const isGauntletThrust = s.weapon === 'GAUNTLETS';

          const abPers = s.activeAbilityId
            ? (s.abilityPersonality ?? s.personality)
            : s.personality;
          const baseSlashCol =
            abPers === 'CONVERGENCE' || isConv
              ? COL_GOLD
              : abPers === 'SORROW'
                ? COL_SORROW_BRIGHT
                : s.frenzyActive
                  ? COL_RAGE_BRIGHT
                  : COL_RAGE;
          slashTrailMat.current.color.copy(
            convUltSlashActive ? COL_RAGE_BRIGHT : baseSlashCol,
          );

          if (heavyAbilityActive) {
            const strikeSpan = Math.max(0.1, abA - abW * 0.85);
            const strikeLocal = THREE.MathUtils.clamp(
              (abPhase - abW * 0.85) / strikeSpan,
              0,
              1,
            );
            const fadeOut =
              abPhase > abA
                ? Math.max(
                    0,
                    1 - (abPhase - abA) / Math.max(0.05, (1 - abA) * 0.55),
                  )
                : 1;
            const style = s.abilityVfxStyle;
            const reachScale = s.abilityTrailReach ?? 1.85;
            if (isGauntletThrust) {
              slashGroupRef.current.position.set(
                0,
                0.28,
                -0.42 - strikeLocal * 0.95,
              );
              slashGroupRef.current.rotation.set(0, 0, 0);
              slashGroupRef.current.scale.set(
                reachScale * 0.72,
                1,
                reachScale * (0.68 + strikeLocal * 0.45),
              );
              slashTrailRef.current.rotation.z = 0;
            } else {
              slashGroupRef.current.position.set(0, 0.24, -0.35);
              const tiltZ =
                style === 'X_CROSS'
                  ? 0.68
                  : style === 'CRESCENT'
                    ? 0.52
                    : style === 'GRAVITY_SLAM'
                      ? 1.48
                      : style === 'REAP_ARC'
                        ? 0.04
                        : 0.08;
              slashGroupRef.current.rotation.set(0, 0, tiltZ);
              slashGroupRef.current.scale.set(
                reachScale * 0.95,
                reachScale * 0.95,
                style === 'REAP_ARC' ? reachScale * 1.12 : reachScale * 0.95,
              );
              slashTrailRef.current.rotation.z = strikeLocal * 2.1 - 1.05;
            }
            slashTrailMat.current.opacity = Math.min(0.9, fadeOut * 0.9);
          } else if (convUltSlashActive) {
            const local = THREE.MathUtils.clamp(
              (abPhase - abW * 0.9) / 0.35,
              0,
              1,
            );
            slashGroupRef.current.position.set(0, 0.24, -0.35);
            slashGroupRef.current.rotation.set(0, 0, 0.42);
            slashGroupRef.current.scale.setScalar(1.85);
            slashTrailRef.current.rotation.z = local * 2.2 - 1.1;
            slashTrailMat.current.opacity = 0.84 * (1 - local * 0.4);
          } else {
            const strikeSpan = Math.max(0.12, aEnd - wEnd * 0.85);
            const strikeLocal = THREE.MathUtils.clamp(
              (swingProg - wEnd * 0.85) / strikeSpan,
              0,
              1,
            );
            const fadeOut =
              s.heavyTimer > 0
                ? Math.min(1, (s.heavyTimer / 0.35) * 1.3)
                : swingProg > aEnd
                  ? Math.max(
                      0,
                      1 - (swingProg - aEnd) / Math.max(0.05, (1 - aEnd) * 0.5),
                    )
                  : 1;
            const reachScale =
              s.heavyTimer > 0
                ? 1.78
                : (s.attackTrailReach ?? 1.35) * (s.frenzyActive ? 1.1 : 1.0);
            const sweepProg =
              s.heavyTimer > 0 ? 1 - s.heavyTimer / 0.35 : strikeLocal;
            if (isGauntletThrust) {
              const sideOffset = s.attackCombo === 1 ? -0.18 : 0.18;
              const upperPitch =
                s.attackCombo === 2 && abPers !== 'SORROW' ? -0.65 : 0;
              slashGroupRef.current.position.set(
                sideOffset,
                0.28 + (s.attackCombo === 2 ? sweepProg * 0.42 : 0),
                -0.38 - sweepProg * 0.72,
              );
              slashGroupRef.current.rotation.set(upperPitch, 0, 0);
              slashGroupRef.current.scale.set(
                reachScale * 0.58,
                1,
                reachScale * (0.55 + sweepProg * 0.42),
              );
              slashTrailRef.current.rotation.z = 0;
            } else {
              slashGroupRef.current.position.set(0, 0.24, -0.35);
              const tiltZ =
                s.heavyTimer > 0 ? 0.05 : (s.attackTrailTilt ?? -0.34);
              slashGroupRef.current.rotation.set(0, 0, tiltZ);
              slashGroupRef.current.scale.setScalar(reachScale * 0.92);
              slashTrailRef.current.rotation.z =
                s.attackCombo % 2 === 0
                  ? sweepProg * 1.8 - 0.9
                  : -sweepProg * 1.8 + 0.9;
            }
            slashTrailMat.current.opacity = Math.min(0.88, fadeOut * 0.88);
          }
        }
        if (slashTrail2Ref.current.geometry !== geos.twinTrailGeo) {
          slashTrail2Ref.current.geometry = geos.twinTrailGeo;
        }

        const twinBasicDual =
          !isBowWeapon &&
          basicActiveSwing &&
          (s.weapon === 'TWIN_BLADES' || isConv);
        const showSecondary =
          !inCine &&
          !s.menuPreview &&
          !isBowWeapon &&
          ((heavyAbilityActive &&
            (s.abilityVfxStyle === 'X_CROSS' || isConv)) ||
            convUltSlashActive ||
            twinBasicDual);
        slashTrail2Ref.current.visible = showSecondary;
        if (showSecondary) {
          const useBasic =
            twinBasicDual && !heavyAbilityActive && !convUltSlashActive;
          const strikeSpan = useBasic
            ? Math.max(0.12, aEnd - wEnd * 0.85)
            : Math.max(0.1, abA - abW * 0.85);
          const strikeLocal = THREE.MathUtils.clamp(
            ((useBasic ? swingProg : abPhase) -
              (useBasic ? wEnd : abW) * 0.85) /
              strikeSpan,
            0,
            1,
          );
          const fadeOut = useBasic
            ? swingProg > aEnd
              ? Math.max(
                  0,
                  1 - (swingProg - aEnd) / Math.max(0.05, (1 - aEnd) * 0.5),
                )
              : 1
            : abPhase > abA
              ? Math.max(
                  0,
                  1 - (abPhase - abA) / Math.max(0.05, (1 - abA) * 0.55),
                )
              : 1;
          slashGroup2Ref.current.rotation.set(
            0,
            0,
            convUltSlashActive
              ? -0.42
              : useBasic
                ? -(s.attackTrailTilt ?? 0.36)
                : -0.68,
          );
          slashGroup2Ref.current.scale.setScalar(
            convUltSlashActive
              ? 1.95
              : useBasic
                ? (s.attackTrailReach ?? 1.32) * 0.94
                : (s.abilityTrailReach ?? 1.65),
          );
          slashTrail2Ref.current.rotation.z = -strikeLocal * 2.1 + 1.05;
          slashTrail2Mat.current.color.copy(
            convUltSlashActive || isConv
              ? COL_SORROW_BRIGHT
              : (s.activeAbilityId
                  ? (s.abilityPersonality ?? s.personality)
                  : s.personality) === 'SORROW'
                ? COL_SORROW_BRIGHT
                : COL_RAGE_BRIGHT,
          );
          slashTrail2Mat.current.opacity = Math.min(0.86, fadeOut * 0.86);
        }
      }

      // Frenzy Empowered Stance Aura
      if (frenzyAuraGroupRef.current) {
        const showFrenzy = s.frenzyActive || s.activeAbilityId === 'FRENZY';
        frenzyAuraGroupRef.current.visible = showFrenzy;
        frenzyAuraGroupRef.current.matrixAutoUpdate = showFrenzy;
        if (showFrenzy) {
          const fRem = s.frenzyLeft ?? 3.0;
          const fFade =
            s.activeAbilityId === 'FRENZY'
              ? Math.min(1, (s.abilityPhase ?? 0.5) * 1.6)
              : Math.min(1, Math.max(0.28, fRem / 0.9));
          frenzyAuraGroupRef.current.rotation.y = -t * (3.2 + fFade * 1.2);
          const pulse =
            (0.86 + fFade * 0.16) * (1 + Math.sin(t * 11) * 0.045);
          frenzyAuraGroupRef.current.scale.set(
            pulse,
            0.85 + fFade * 0.15,
            pulse,
          );
        }
      }

      // Layered Curved Sanctuary Field
      if (sanctuaryDomeRef.current) {
        const showSanc = s.sanctuaryActive || isConv;
        sanctuaryDomeRef.current.visible = showSanc;
        sanctuaryDomeRef.current.matrixAutoUpdate = showSanc;
        if (showSanc) {
          const rem = s.sanctuaryLeft ?? 2.0;
          const expiryBlink =
            !isConv && rem < 0.85 ? 0.65 + Math.sin(t * 18) * 0.25 : 1.0;
          const expiryFade =
            Math.min(1, Math.max(0.22, rem / 0.55)) * expiryBlink;
          const castOpen =
            s.activeAbilityId === 'SANCTUARY' ||
            s.activeAbilityId === 'CONVERGENCE_SPECIAL'
              ? THREE.MathUtils.clamp((s.abilityPhase ?? 1) * 2.2, 0.35, 1)
              : 1;
          const sancScale =
            (0.78 + castOpen * 0.22) * (0.9 + Math.min(1, rem / 0.55) * 0.1);
          sanctuaryDomeRef.current.scale.setScalar(sancScale);
          const switchedToRage = s.personality === 'RAGE' && !isConv;
          if (sanctuaryDomeMat.current) {
            sanctuaryDomeMat.current.color.copy(
              isConv ? COL_GOLD : switchedToRage ? COL_VIOLET : COL_SORROW,
            );
            sanctuaryDomeMat.current.opacity = 0.11 * expiryFade;
          }
          if (sanctuarySealMat.current) {
            sanctuarySealMat.current.color.copy(
              isConv ? COL_GOLD : COL_SORROW_BRIGHT,
            );
            sanctuarySealMat.current.opacity = 0.56 * expiryFade;
          }
          if (sanctuaryRibbon1Mat.current && sanctuaryRibbon2Mat.current) {
            sanctuaryRibbon1Mat.current.color.copy(
              isConv ? COL_GOLD : COL_SORROW_BRIGHT,
            );
            sanctuaryRibbon2Mat.current.color.copy(
              switchedToRage ? COL_SORROW_BRIGHT : COL_SORROW,
            );
            sanctuaryRibbon1Mat.current.opacity = 0.55 * expiryFade;
            sanctuaryRibbon2Mat.current.opacity = 0.48 * expiryFade;
          }
          if (sanctuaryRibbon1Ref.current) {
            sanctuaryRibbon1Ref.current.rotation.y = t * 1.65;
          }
          if (sanctuaryRibbon2Ref.current) {
            sanctuaryRibbon2Ref.current.rotation.y = -t * 1.15;
          }
        }
      }

      if (convergenceOrbitRef.current) {
        convergenceOrbitRef.current.visible = isConv;
        convergenceOrbitRef.current.matrixAutoUpdate = isConv;
        if (isConv) {
          convergenceOrbitRef.current.rotation.y = t * 3.1;
        }
      }

      // Convergence Activation Dual-Soul Apparitions
      if (
        convCastGroupRef.current &&
        convRageAppRef.current &&
        convSorrowAppRef.current &&
        convEmblemRef.current
      ) {
        const showConvCast =
          (s.activeAbilityId === 'CONVERGENCE' ||
            s.activeAbilityId === 'CONVERGENCE_ULTIMATE') &&
          s.quality !== 'LOW';
        convCastGroupRef.current.visible = showConvCast;
        convCastGroupRef.current.matrixAutoUpdate = showConvCast;
        if (showConvCast) {
          const ap = s.abilityPhase ?? 0;
          const sep =
            ap < 0.25
              ? (ap / 0.25) * 0.92
              : ap < 0.65
                ? 0.92 + Math.sin(((ap - 0.25) / 0.4) * Math.PI) * 0.25
                : Math.max(0, 0.92 * (1 - (ap - 0.65) / 0.35));
          const fade =
            ap < 0.2
              ? ap / 0.2
              : ap > 0.72
                ? Math.max(0, (1 - ap) / 0.28)
                : 1;
          convRageAppRef.current.position.set(sep, 0.06, 0.16);
          convRageAppRef.current.rotation.y = -0.35 + ap * 0.8;
          convSorrowAppRef.current.position.set(-sep, 0.06, 0.16);
          convSorrowAppRef.current.rotation.y = 0.35 - ap * 0.8;
          if (convRageMat.current) convRageMat.current.opacity = 0.56 * fade;
          if (convSorrowMat.current)
            convSorrowMat.current.opacity = 0.56 * fade;
          const embVis = ap >= 0.34 && ap <= 0.85;
          convEmblemRef.current.visible = embVis;
          if (embVis) {
            const embT = (ap - 0.34) / 0.51;
            convEmblemRef.current.scale.setScalar(
              0.6 + Math.sin(embT * Math.PI) * 0.75,
            );
            convEmblemRef.current.rotation.y = t * 4.5;
            if (convEmblemMat.current) {
              convEmblemMat.current.opacity = Math.sin(embT * Math.PI) * 0.9;
            }
          }
        }
      }

      // Secondary Cloth & Hair Dynamics (Coat Tails, Waist Sash, Scarf, Subtle Manifestation Hair Flair)
      const abId = s.activeAbilityId;
      const abPhase = s.abilityPhase ?? 0;
      let abilityClothLift = 0;
      let abilityClothFlutter = 0;
      if (abId === 'RUPTURE' || abId === 'CONVERGENCE_SPECIAL') {
        abilityClothLift =
          abPhase < 0.35 ? 0.48 : abPhase < 0.62 ? -0.16 : 0.12;
        abilityClothFlutter = 0.12;
      } else if (abId === 'SANCTUARY' || abId === 'LAMENT') {
        abilityClothLift = Math.sin(abPhase * Math.PI) * 0.24;
        abilityClothFlutter = 0.06;
      } else if (
        abId === 'FRENZY' ||
        abId === 'CONVERGENCE' ||
        abId === 'CONVERGENCE_ULTIMATE'
      ) {
        abilityClothLift = Math.sin(abPhase * Math.PI) * 0.38;
        abilityClothFlutter = 0.13;
      } else if (s.heavyCharging) {
        abilityClothLift = (s.heavyChargeRatio ?? 0) * 0.2;
      } else if (s.frenzyActive) {
        abilityClothLift = 0.12;
      }

      const totalTwist = p.hipsY + p.torsoY;
      const twistVel = (totalTwist - prevTwistRef.current) / Math.max(0.004, dt);
      prevTwistRef.current = totalTwist;
      const swingClothLift =
        s.attackTimer > 0 || s.heavyTimer > 0
          ? Math.min(0.42, Math.abs(twistVel) * 0.038 + 0.15)
          : 0;
      const swingWhipSway = THREE.MathUtils.clamp(
        -twistVel * 0.04,
        -0.42,
        0.42,
      );

      const wind =
        (s.moving || s.menuPreview ? 0.45 + s.speedRatio * 0.55 : 0.14) +
        abilityClothLift +
        swingClothLift;
      const wFreq = s.moving ? 13 : s.frenzyActive ? 9.2 : 3.8;
      const airDrag = THREE.MathUtils.clamp(-s.velY * 0.055, -0.32, 0.32);
      const turnSway = THREE.MathUtils.clamp(
        s.turnRate * 0.042 + swingWhipSway,
        -0.44,
        0.44,
      );

      // Negative X rotation on downward (-Y) panels billows them cleanly BACKWARD (+Z) behind Kael!
      if (
        coatTailLeftRef.current &&
        coatTailRightRef.current &&
        coatTailBackRef.current
      ) {
        coatTailLeftRef.current.rotation.x =
          -(0.1 + wind * 0.28 + airDrag) +
          Math.sin(t * wFreq) * (0.06 + abilityClothFlutter);
        coatTailLeftRef.current.rotation.z =
          -0.08 + turnSway - abilityClothLift * 0.14;
        coatTailRightRef.current.rotation.x =
          -(0.1 + wind * 0.28 + airDrag) +
          Math.cos(t * wFreq) * (0.06 + abilityClothFlutter);
        coatTailRightRef.current.rotation.z =
          0.08 + turnSway + abilityClothLift * 0.14;
        coatTailBackRef.current.rotation.x =
          -(0.14 + wind * 0.34 + airDrag) +
          Math.sin(t * wFreq + 0.6) * (0.05 + abilityClothFlutter);
      }
      if (waistSashRef.current) {
        waistSashRef.current.rotation.x =
          -(0.08 + wind * 0.24) + Math.sin(t * wFreq + 0.4) * 0.05;
        waistSashRef.current.rotation.z = -0.14 + turnSway * 0.7;
      }
      if (scarfSeg1.current && scarfSeg2.current && scarfSeg3.current) {
        scarfSeg1.current.rotation.x =
          -(0.28 + wind * 0.42 + airDrag) +
          Math.sin(t * wFreq) * (0.09 + abilityClothFlutter);
        scarfSeg1.current.rotation.z = turnSway;
        scarfSeg2.current.rotation.x =
          -(0.22 + wind * 0.32) +
          Math.sin(t * wFreq - 0.8) * (0.12 + abilityClothFlutter);
        scarfSeg3.current.rotation.x =
          -(0.16 + wind * 0.26) +
          Math.sin(t * wFreq - 1.6) * (0.16 + abilityClothFlutter);
      }
      // Subtle manifestation hair styling: Rage sharpens crown flair slightly, Sorrow settles calmer
      const rageFlair = (1 - sorrowBlend) * 0.06;
      if (hairCrownRef.current) {
        hairCrownRef.current.rotation.x =
          -rageFlair + Math.sin(t * wFreq * 0.65) * 0.018;
        const flareScale = 1 + rageFlair * 0.3;
        hairCrownRef.current.scale.set(flareScale, flareScale, 1);
      }
      if (hairBackRef.current) {
        hairBackRef.current.rotation.x =
          -(0.05 + rageFlair * 0.55 + wind * 0.14 + airDrag * 0.35) +
          Math.sin(t * wFreq * 0.75) * 0.03;
      }
      if (detailed) perfMonitor.addCharAnimMs(performance.now() - animStartMs);
    });

    return (
      <group ref={ref}>
        {/* Ground-level soul aura ring (cleanly above plazas, pathways & contact shadows) */}
        <mesh
          position={[0, 0.052, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          renderOrder={2}>
          <ringGeometry args={[0.52, 0.68, 24]} />
          <meshBasicMaterial
            ref={groundAuraMat}
            color="#D63A49"
            transparent
            opacity={0.22}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-2}
          />
        </mesh>

        <group ref={bodyPivot}>
          {/* ARTICULATED HIPS / PELVIS PIVOT */}
          <group ref={hipsRef}>
            {/* Echo Katana Matching Scabbard / Sheath (Saya) worn at Left Hip in Sorrow & Convergence */}
            <group
              ref={katanaSheathRef}
              position={[-0.165, 0.04, 0.045]}
              rotation={[Math.PI * 0.64, 0.14, -0.2]}
              visible={false}>
              {/* Midnight-blue lacquered sheath */}
              <mesh geometry={geos.mercySheathGeo} castShadow>
                <meshStandardMaterial
                  color="#1B2F4A"
                  metalness={0.58}
                  roughness={0.34}
                />
              </mesh>
              {/* Silver-gold collar & tip fittings */}
              <mesh position={[0, 0.03, 0]}>
                <cylinderGeometry args={[0.032, 0.032, 0.06, 10]} />
                <meshStandardMaterial
                  color="#D6E2EE"
                  metalness={0.86}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0.02, 0.52, 0]}>
                <torusGeometry args={[0.032, 0.007, 6, 12]} />
                <meshStandardMaterial
                  color="#F0C574"
                  metalness={0.86}
                  roughness={0.22}
                />
              </mesh>
              {/* Cyan spirit engraving on sheath */}
              <mesh
                geometry={geos.mercyEngravingGeo}
                position={[0, 0.02, 0]}
                scale={[0.85, 0.92, 1.45]}>
                <meshStandardMaterial
                  color="#62CADF"
                  emissive="#62CADF"
                  emissiveIntensity={1.15}
                  toneMapped={false}
                />
              </mesh>
              {/* Visible wrapped hilt when sword is safely sheathed (e.g. during Sorrow prayer / calm idle) */}
              <group ref={katanaSheathedHiltRef} position={[0, -0.01, 0]}>
                <mesh
                  geometry={geos.mercyTsubaGeo}
                  position={[0, 0, 0]}
                  material={metalTrimMat}
                />
                <mesh position={[0, -0.17, 0]}>
                  <cylinderGeometry args={[0.02, 0.018, 0.34, 8]} />
                  <meshStandardMaterial
                    color="#1E3552"
                    roughness={0.62}
                    metalness={0.18}
                  />
                </mesh>
                <mesh position={[0, -0.17, 0]}>
                  <cylinderGeometry args={[0.022, 0.02, 0.24, 6]} />
                  <meshToonMaterial color="#E6DFD1" gradientMap={toon3} />
                </mesh>
                <mesh position={[0, -0.35, 0]}>
                  <octahedronGeometry args={[0.026, 0]} />
                  <meshStandardMaterial
                    color="#62CADF"
                    emissive="#62CADF"
                    emissiveIntensity={1.4}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            </group>
            {/* ============================================================= */}
            {/* AGILE PROPORTIONED LEGS & SCULPTED COMBAT BOOTS (Sole at y=0) */}
            {/* ============================================================= */}
            <group ref={leftLegRef} position={[-0.106, 0.74, 0]}>
              {/* Sculpted fitted trouser thigh */}
              <mesh position={[0, -0.175, 0]} material={pantsMat} castShadow>
                <capsuleGeometry args={[0.068, 0.22, 6, 12]} />
              </mesh>
              {/* Subtle thigh strap */}
              <mesh
                position={[0, -0.15, 0]}
                rotation={[0.08, 0, -0.06]}
                material={leatherMat}>
                <torusGeometry args={[0.072, 0.009, 6, 14]} />
              </mesh>
              <group ref={leftKneeRef} position={[0, -0.35, 0]}>
                {/* Sculpted curved knee armor guard */}
                <mesh
                  geometry={geos.kneeGuardGeo}
                  position={[0, 0.005, -0.068]}
                  material={armorMetalMat}
                  castShadow
                />
                {/* Sculpted tapered leather combat boot shaft */}
                <mesh
                  geometry={geos.bootShaftGeo}
                  material={leatherMat}
                  castShadow
                />
                {/* Consolidated boot cuff metallic fasteners & ankle strap */}
                <mesh
                  geometry={geos.bootTrimMergedGeo}
                  material={metalTrimMat}
                />
                {/* Ankle-articulated sculpted combat boot foot (sole rests at y=-0.08 => world y=0.0) */}
                <group ref={leftFootRef} position={[0, -0.31, 0]}>
                  <mesh
                    geometry={geos.bootFootGeo}
                    material={leatherMat}
                    castShadow
                  />
                  {/* Armored metallic toe-cap accent */}
                  <mesh
                    position={[0, -0.046, -0.145]}
                    scale={[1.0, 0.52, 0.72]}
                    material={armorMetalMat}>
                    <sphereGeometry args={[0.044, 10, 8]} />
                  </mesh>
                </group>
              </group>
            </group>

            <group ref={rightLegRef} position={[0.106, 0.74, 0]}>
              <mesh position={[0, -0.175, 0]} material={pantsMat} castShadow>
                <capsuleGeometry args={[0.068, 0.22, 6, 12]} />
              </mesh>
              <group ref={rightKneeRef} position={[0, -0.35, 0]}>
                <mesh
                  geometry={geos.kneeGuardGeo}
                  position={[0, 0.005, -0.068]}
                  material={armorMetalMat}
                  castShadow
                />
                <mesh
                  geometry={geos.bootShaftGeo}
                  material={leatherMat}
                  castShadow
                />
                <mesh
                  geometry={geos.bootTrimMergedGeo}
                  scale={[-1, 1, 1]}
                  material={metalTrimMat}
                />
                <group ref={rightFootRef} position={[0, -0.31, 0]}>
                  <mesh
                    geometry={geos.bootFootGeo}
                    material={leatherMat}
                    castShadow
                  />
                  <mesh
                    position={[0, -0.046, -0.145]}
                    scale={[1.0, 0.52, 0.72]}
                    material={armorMetalMat}>
                    <sphereGeometry args={[0.044, 10, 8]} />
                  </mesh>
                </group>
              </group>
            </group>

            {/* ============================================================= */}
            {/* TORSO & FRACTURED VANGUARD COMBAT COAT                        */}
            {/* ============================================================= */}
            <group ref={torsoRef} position={[0, 0.74, 0]}>
              <group ref={chestRef}>
                {/* Fitted inner athletic dark tactical shirt */}
                <mesh
                  geometry={geos.innerTorsoGeo}
                  material={innerClothMat}
                  castShadow
                />

                {/* Consolidated Coat Shell + Flared Standing High Collar + Single Outline */}
                <mesh
                  geometry={geos.coatBodyMergedGeo}
                  material={coatMat}
                  castShadow
                />
                <mesh
                  geometry={geos.coatShellGeo}
                  scale={[1.028, 1.01, 1.028]}>
                  <meshBasicMaterial color="#090A10" side={THREE.BackSide} />
                </mesh>

                {/* Consolidated Tailored Coat Lapels & Inner Collar */}
                <mesh
                  geometry={geos.lapelMergedGeo}
                  material={lapelMat}
                />

                {/* Consolidated Dual-Layered Leather Waist Belts & Right Shoulder Harness */}
                <mesh
                  geometry={geos.torsoLeatherMergedGeo}
                  material={leatherMat}
                />

                {/* Draped Asymmetrical Waist Sash (Left Hip) */}
                <group
                  ref={waistSashRef}
                  position={[-0.14, 0.03, -0.02]}
                  rotation={[0.08, 0.45, -0.14]}>
                  <mesh
                    geometry={geos.waistSashGeo}
                    material={scarfMat}
                  />
                </group>

                {/* Sculpted Swallowtail Coat-Tail Panels (Left, Right & Split Back) */}
                <group
                  ref={coatTailLeftRef}
                  position={[-0.125, 0.02, 0.06]}
                  rotation={[0.12, -0.35, -0.08]}>
                  <mesh
                    geometry={geos.coatTailSideGeo}
                    material={coatMat}
                  />
                </group>
                <group
                  ref={coatTailRightRef}
                  position={[0.125, 0.02, 0.06]}
                  rotation={[0.12, 0.35, 0.08]}>
                  <mesh
                    geometry={geos.coatTailSideGeo}
                    material={coatMat}
                  />
                </group>
                <group
                  ref={coatTailBackRef}
                  position={[0, 0.02, 0.115]}
                  rotation={[0.16, 0, 0]}>
                  <mesh
                    geometry={geos.coatTailBackGeo}
                    material={coatMat}
                    castShadow
                  />
                </group>

                {/* Refined Asymmetric Layered Left Shoulder Armor (Articulated Curved Plates) */}
                <group
                  ref={leftPauldronRef}
                  position={[-0.205, 0.435, 0.005]}
                  rotation={[0, 0, 0.22]}>
                  <mesh
                    geometry={geos.pauldronArmorMergedGeo}
                    material={armorMetalMat}
                    castShadow
                  />
                  <mesh
                    position={[0.022, 0.016, -0.048]}
                    rotation={[0.2, 0, 0.32]}
                    material={metalTrimMat}>
                    <octahedronGeometry args={[0.018, 0]} />
                  </mesh>
                </group>

                {/* Narrative Repaired Seam Stitches */}
                <mesh
                  position={[-0.14, 0.24, -0.085]}
                  rotation={[0, 0.4, 0.42]}>
                  <boxGeometry args={[0.042, 0.009, 0.008]} />
                  <meshToonMaterial color="#D5B6A6" gradientMap={toon3} />
                </mesh>

                {/* Sorrow Contemplative Prayer Light & Gentle Spirit Petals (centered directly between joined palms!) */}
                <group
                  ref={prayerLightGroupRef}
                  position={[0, 0.36, -0.245]}
                  visible={false}>
                  <mesh rotation={[0, 0, Math.PI / 4]}>
                    <octahedronGeometry args={[0.042, 0]} />
                    <meshBasicMaterial
                      ref={prayerCoreMat}
                      color="#A5F3FC"
                      transparent
                      opacity={0.7}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                  <mesh>
                    <ringGeometry args={[0.062, 0.088, 20]} />
                    <meshBasicMaterial
                      ref={prayerHaloMat}
                      color="#72C6DE"
                      transparent
                      opacity={0.42}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                      toneMapped={false}
                    />
                  </mesh>
                  {[0, 1, 2, 3, 4].map((pi) => (
                    <mesh
                      key={`pp-${pi}`}
                      ref={(el) => {
                        prayerPetalRefs.current[pi] = el;
                      }}>
                      <octahedronGeometry args={[0.014, 0]} />
                      <meshBasicMaterial
                        ref={(el) => {
                          prayerPetalMats.current[pi] = el;
                        }}
                        color={pi % 2 === 0 ? '#E0F2FE' : '#72C6DE'}
                        transparent
                        opacity={0.7}
                        depthWrite={false}
                        toneMapped={false}
                      />
                    </mesh>
                  ))}
                </group>

                {/* Consolidated Metallic Clasps, Belt Buckle, Stud, Kindness Pendant & Emblem Frame */}
                <mesh
                  geometry={geos.torsoMetalTrimMergedGeo}
                  material={metalTrimMat}
                />

                {/* ORIGINAL DIVIDED-SOUL / FRACTURED-HEART CHEST EMBLEM */}
                <group position={[0, 0.305, -0.138]}>
                  {/* Left Crimson / Active Half */}
                  <mesh
                    geometry={geos.chestEmblemHalfGeo}
                    position={[-0.002, 0, -0.002]}>
                    <meshStandardMaterial
                      ref={emblemLeftMat}
                      color="#D63A49"
                      emissive="#D63A49"
                      emissiveIntensity={1.2}
                      roughness={0.22}
                      metalness={0.3}
                      toneMapped={false}
                    />
                  </mesh>
                  {/* Right Azure / Harmonic Half */}
                  <mesh
                    geometry={geos.chestEmblemHalfGeo}
                    position={[0.002, 0, -0.002]}
                    scale={[-1, 1, 1]}>
                    <meshStandardMaterial
                      ref={emblemRightMat}
                      color="#5BAFD0"
                      emissive="#5BAFD0"
                      emissiveIntensity={1.0}
                      roughness={0.22}
                      metalness={0.3}
                      toneMapped={false}
                    />
                  </mesh>
                </group>

                {/* Distinctive Layered Flowing Scarf (Cowl + 3 Sculpted Cloth Ribbons) */}
                <mesh
                  position={[0, 0.445, 0.004]}
                  rotation={[0.14, 0, 0]}
                  material={scarfMat}
                  castShadow>
                  <torusGeometry args={[0.108, 0.036, 10, 20]} />
                </mesh>
                <group position={[0.068, 0.43, 0.1]}>
                  <group ref={scarfSeg1}>
                    <mesh
                      geometry={geos.scarfRibbonGeo}
                      position={[0, 0, 0.012]}
                      material={scarfMat}
                      castShadow
                    />
                    <group ref={scarfSeg2} position={[0.006, -0.23, 0.022]}>
                      <mesh
                        geometry={geos.scarfRibbonGeo}
                        scale={[0.88, 0.92, 0.9]}
                        material={scarfDeepMat}
                        castShadow
                      />
                      <group ref={scarfSeg3} position={[0, -0.21, 0.018]}>
                        <mesh
                          geometry={geos.scarfTipGeo}
                          material={scarfMat}
                          castShadow
                        />
                      </group>
                    </group>
                  </group>
                </group>
              </group>

              {/* Proportional Slender Neck */}
              <mesh position={[0, 0.485, -0.004]} material={skinMat} castShadow>
                <cylinderGeometry args={[0.046, 0.056, 0.115, 14]} />
              </mesh>

              {/* ============================================================= */}
              {/* COMPLETELY REDESIGNED MATURE ANIME HEAD, FACE & LAYERED HAIR  */}
              {/* ============================================================= */}
              <group ref={headRef} position={[0, 0.615, -0.008]}>
                {/* Consolidated Head + Tucked Ears + Sculpted Nose */}
                <mesh geometry={geos.headCompositeGeo} material={skinMat} castShadow />
                <mesh
                  geometry={geos.headGeo}
                  scale={[1.022, 1.02, 1.016]}
                  position={[0, 0, 0.008]}>
                  <meshBasicMaterial color="#0A0B12" side={THREE.BackSide} />
                </mesh>

                {/* ========================================================= */}
                {/* CONSOLIDATED LAYERED BLACK ANIME HAIRSTYLE                */}
                {/* ========================================================= */}
                <group position={[0, 0.016, 0.004]}>
                  <mesh geometry={geos.hairFrameMergedGeo} material={hairMat} />
                  <mesh
                    ref={mysteryBangRef}
                    geometry={geos.strandAsymFrame}
                    material={hairMat}
                    position={[-0.084, 0.124, -0.106]}
                    rotation={[-0.04, 0.34, 0.16]}
                  />
                  <group ref={hairCrownRef}>
                    <mesh
                      geometry={geos.hairCrownMergedGeo}
                      material={hairMat}
                      castShadow
                    />
                  </group>
                  <group ref={hairBackRef}>
                    <mesh
                      geometry={geos.hairBackMergedGeo}
                      material={hairMat}
                      castShadow
                    />
                  </group>
                </group>

                {/* ========================================================= */}
                {/* EXPRESSIVE MATURE ANIME EYES (Flush on Face Plane z=-0.13)*/}
                {/* ========================================================= */}
                {/* LEFT EYE */}
                <group
                  ref={eyeApertureLeftRef}
                  position={[-0.049, -0.006, -0.13]}
                  rotation={[0, 0.15, 0]}>
                  <mesh geometry={geos.eyeScleraGeo}>
                    <meshBasicMaterial color="#F5F7FB" side={THREE.DoubleSide} />
                  </mesh>
                  <group ref={eyeGroupLeftRef}>
                    <mesh
                      position={[0.002, -0.001, -0.0018]}
                      rotation={[0, Math.PI, 0]}>
                      <circleGeometry args={[0.0195, 18]} />
                      <meshBasicMaterial
                        ref={irisLeftMat}
                        map={irisRageTex}
                        transparent
                      />
                    </mesh>
                    <mesh
                      ref={pupilLeftRef}
                      position={[0.002, -0.001, -0.0026]}
                      rotation={[0, Math.PI, 0]}>
                      <circleGeometry args={[0.0074, 14]} />
                      <meshBasicMaterial color="#090A12" />
                    </mesh>
                    <mesh geometry={geos.eyeCatchlightsLeftGeo}>
                      <meshBasicMaterial color="#FFFFFF" />
                    </mesh>
                  </group>
                  <mesh
                    geometry={geos.upperLashGeo}
                    position={[0, 0.002, -0.004]}>
                    <meshBasicMaterial color="#090B13" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.lowerLashGeo}
                    position={[0, 0, -0.004]}>
                    <meshBasicMaterial color="#3A2830" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.eyelidCreaseGeo}
                    position={[0, 0.004, -0.0035]}>
                    <meshBasicMaterial
                      color="#9E6E5D"
                      transparent
                      opacity={0.55}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh
                    ref={eyelidTopLeftRef}
                    geometry={geos.eyelidTopGeo}
                    position={[0, 0.023, -0.0048]}
                    scale={[1, 0.08, 1]}>
                    <meshBasicMaterial color="#DFAF92" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    ref={eyelidBotLeftRef}
                    geometry={geos.eyelidBotGeo}
                    position={[0, -0.019, -0.0046]}
                    scale={[1, 0.05, 1]}>
                    <meshBasicMaterial color="#DFAF92" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    ref={tearPoolLeftRef}
                    geometry={geos.tearPoolGeo}
                    position={[0, -0.014, -0.0052]}
                    visible={false}>
                    <meshBasicMaterial
                      ref={tearPoolLeftMat}
                      color="#E0F2FE"
                      transparent
                      opacity={0.75}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                    />
                  </mesh>
                </group>

                {/* RIGHT EYE */}
                <group
                  ref={eyeApertureRightRef}
                  position={[0.049, -0.006, -0.13]}
                  rotation={[0, -0.15, 0]}>
                  <mesh geometry={geos.eyeScleraGeo} scale={[-1, 1, 1]}>
                    <meshBasicMaterial color="#F5F7FB" side={THREE.DoubleSide} />
                  </mesh>
                  <group ref={eyeGroupRightRef}>
                    <mesh
                      position={[-0.002, -0.001, -0.0018]}
                      rotation={[0, Math.PI, 0]}>
                      <circleGeometry args={[0.0195, 18]} />
                      <meshBasicMaterial
                        ref={irisRightMat}
                        map={irisRageTex}
                        transparent
                      />
                    </mesh>
                    <mesh
                      ref={pupilRightRef}
                      position={[-0.002, -0.001, -0.0026]}
                      rotation={[0, Math.PI, 0]}>
                      <circleGeometry args={[0.0074, 14]} />
                      <meshBasicMaterial color="#090A12" />
                    </mesh>
                    <mesh geometry={geos.eyeCatchlightsRightGeo}>
                      <meshBasicMaterial color="#FFFFFF" />
                    </mesh>
                  </group>
                  <mesh
                    geometry={geos.upperLashGeo}
                    position={[0, 0.002, -0.004]}
                    scale={[-1, 1, 1]}>
                    <meshBasicMaterial color="#090B13" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.lowerLashGeo}
                    position={[0, 0, -0.004]}
                    scale={[-1, 1, 1]}>
                    <meshBasicMaterial color="#3A2830" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.eyelidCreaseGeo}
                    position={[0, 0.004, -0.0035]}
                    scale={[-1, 1, 1]}>
                    <meshBasicMaterial
                      color="#9E6E5D"
                      transparent
                      opacity={0.55}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  <mesh
                    ref={eyelidTopRightRef}
                    geometry={geos.eyelidTopGeo}
                    position={[0, 0.023, -0.0048]}
                    scale={[1, 0.08, 1]}>
                    <meshBasicMaterial color="#DFAF92" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    ref={eyelidBotRightRef}
                    geometry={geos.eyelidBotGeo}
                    position={[0, -0.019, -0.0046]}
                    scale={[1, 0.05, 1]}>
                    <meshBasicMaterial color="#DFAF92" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    ref={tearPoolRightRef}
                    geometry={geos.tearPoolGeo}
                    position={[0, -0.014, -0.0052]}
                    visible={false}>
                    <meshBasicMaterial
                      ref={tearPoolRightMat}
                      color="#E0F2FE"
                      transparent
                      opacity={0.75}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                    />
                  </mesh>
                </group>

                {/* Refined Independent Eyebrows + Subtle Dramatic Under-Brow Shadow (Verified Orientation!) */}
                <group
                  ref={browLeftRef}
                  position={[-0.049, 0.034, -0.134]}
                  rotation={[0, 0.14, -0.34]}>
                  <mesh geometry={geos.browGeo}>
                    <meshBasicMaterial color="#0B0E18" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.browShadowGeo}
                    position={[0, -0.004, 0.0012]}>
                    <meshBasicMaterial
                      ref={browShadowLeftMat}
                      color="#24141D"
                      transparent
                      opacity={0.42}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                    />
                  </mesh>
                </group>
                <group
                  ref={browRightRef}
                  position={[0.049, 0.034, -0.134]}
                  rotation={[0, -0.14, 0.34]}
                  scale={[-1, 1, 1]}>
                  <mesh geometry={geos.browGeo}>
                    <meshBasicMaterial color="#0B0E18" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.browShadowGeo}
                    position={[0, -0.004, 0.0012]}>
                    <meshBasicMaterial
                      ref={browShadowRightMat}
                      color="#24141D"
                      transparent
                      opacity={0.42}
                      side={THREE.DoubleSide}
                      depthWrite={false}
                    />
                  </mesh>
                </group>

                {/* Cheek-Hugging Translucent Tear Trails & Subtle Droplets */}
                <mesh
                  ref={tearTrailLeftRef}
                  geometry={geos.tearTrailGeo}
                  position={[-0.052, -0.02, -0.131]}
                  rotation={[-0.16, 0.14, 0.05]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={tearTrailLeftMat}
                    color="#BAE6FD"
                    transparent
                    opacity={0.42}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                <mesh
                  ref={tearTrailRightRef}
                  geometry={geos.tearTrailGeo}
                  position={[0.052, -0.02, -0.131]}
                  rotation={[-0.16, -0.14, -0.05]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={tearTrailRightMat}
                    color="#BAE6FD"
                    transparent
                    opacity={0.42}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                <mesh
                  ref={tearDropLeftRef}
                  geometry={geos.tearDropGeo}
                  position={[-0.052, -0.024, -0.132]}
                  rotation={[-0.14, 0.14, 0]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={tearDropLeftMat}
                    color="#E0F2FE"
                    transparent
                    opacity={0.88}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                <mesh
                  ref={tearDropRightRef}
                  geometry={geos.tearDropGeo}
                  position={[0.052, -0.024, -0.132]}
                  rotation={[-0.14, -0.14, 0]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={tearDropRightMat}
                    color="#E0F2FE"
                    transparent
                    opacity={0.88}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>
                <mesh
                  ref={tearFallDropRef}
                  geometry={geos.tearDropGeo}
                  position={[-0.056, -0.072, -0.125]}
                  scale={0.85}
                  visible={false}>
                  <meshBasicMaterial
                    ref={tearFallDropMat}
                    color="#E0F2FE"
                    transparent
                    opacity={0.8}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                  />
                </mesh>

                {/* 8 Expressive Mouth Geometries (Strict Rage vs. Sorrow Separation!) */}
                <mesh
                  ref={mouthCalmRef}
                  geometry={geos.mouthCalmGeo}
                  position={[0, -0.074, -0.129]}
                  visible={false}>
                  <meshBasicMaterial color="#592E2B" side={THREE.DoubleSide} />
                </mesh>
                <mesh
                  ref={mouthFrownRef}
                  geometry={geos.mouthFrownGeo}
                  position={[0, -0.075, -0.129]}
                  visible={true}>
                  <meshBasicMaterial color="#4D2423" side={THREE.DoubleSide} />
                </mesh>
                <mesh
                  ref={mouthSmirkRef}
                  geometry={geos.mouthSmirkGeo}
                  position={[0, -0.074, -0.129]}
                  visible={false}>
                  <meshBasicMaterial color="#592E2B" side={THREE.DoubleSide} />
                </mesh>
                <group
                  ref={mouthGrinRef}
                  position={[0, -0.074, -0.129]}
                  visible={false}>
                  <mesh geometry={geos.mouthGrinGeo}>
                    <meshBasicMaterial color="#2E0E17" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.mouthGrinTeethGeo}
                    position={[0, 0, -0.0009]}>
                    <meshBasicMaterial color="#F8FAFC" side={THREE.DoubleSide} />
                  </mesh>
                </group>
                <group
                  ref={mouthLaughRef}
                  position={[0, -0.073, -0.129]}
                  visible={false}>
                  <mesh geometry={geos.mouthLaughGeo}>
                    <meshBasicMaterial color="#2A0C16" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh geometry={geos.mouthTeethGeo} position={[0, 0, -0.0009]}>
                    <meshBasicMaterial color="#F8FAFC" side={THREE.DoubleSide} />
                  </mesh>
                  <mesh
                    geometry={geos.mouthLowerTeethGeo}
                    position={[0, 0, -0.0009]}>
                    <meshBasicMaterial color="#F1F5F9" side={THREE.DoubleSide} />
                  </mesh>
                </group>
                <mesh
                  ref={mouthGentleSmileRef}
                  geometry={geos.mouthGentleSmileGeo}
                  position={[0, -0.074, -0.129]}
                  visible={false}>
                  <meshBasicMaterial color="#613632" side={THREE.DoubleSide} />
                </mesh>
                <mesh
                  ref={mouthShockRef}
                  geometry={geos.mouthShockGeo}
                  position={[0, -0.074, -0.129]}
                  visible={false}>
                  <meshBasicMaterial color="#2E0E17" side={THREE.DoubleSide} />
                </mesh>
                <mesh
                  ref={mouthSadRef}
                  geometry={geos.mouthSadGeo}
                  position={[0, -0.077, -0.129]}
                  visible={false}>
                  <meshBasicMaterial color="#592E2B" side={THREE.DoubleSide} />
                </mesh>
              </group>

              {/* ============================================================= */}
              {/* LEFT ARM & LAYERED COMBAT GLOVE (Twin Blade & Spirit Bow Rig) */}
              {/* ============================================================= */}
              <group ref={leftArmRef} position={[-0.205, 0.415, 0]}>
                <mesh position={[0, -0.105, 0]} material={coatMat} castShadow>
                  <capsuleGeometry args={[0.049, 0.145, 6, 10]} />
                </mesh>
                <group ref={leftForearmRef} position={[0, -0.21, 0]}>
                  <mesh position={[0, -0.1, 0]} material={coatMat} castShadow>
                    <capsuleGeometry args={[0.042, 0.135, 6, 10]} />
                  </mesh>
                  {/* Layered leather bracer & silver cuff ornament */}
                  <mesh position={[0, -0.155, 0]} material={leatherMat} castShadow>
                    <cylinderGeometry args={[0.047, 0.043, 0.1, 10]} />
                  </mesh>
                  <mesh geometry={geos.bracerTrimMergedGeo} material={metalTrimMat} />

                  {/* Left Wrist Pivot */}
                  <group ref={leftWristRef} position={[0, -0.225, -0.006]}>
                    {/* Sculpted armored leather combat glove */}
                    <mesh
                      ref={leftPalmRef}
                      scale={[0.88, 1.0, 0.68]}
                      material={leatherMat}
                      castShadow>
                      <boxGeometry args={[0.074, 0.072, 0.072]} />
                    </mesh>
                    <mesh
                      geometry={geos.gauntletKnuckleGeo}
                      position={[0, -0.005, -0.028]}
                      scale={0.68}
                      material={armorMetalMat}
                    />
                    <mesh
                      ref={leftThumbRef}
                      position={[0.036, -0.008, -0.018]}
                      material={leatherMat}>
                      <capsuleGeometry args={[0.011, 0.03, 4, 6]} />
                    </mesh>
                    <group ref={leftFingersRef} position={[0, -0.032, 0]}>
                      {[-0.021, -0.007, 0.007, 0.021].map((fx, i) => (
                        <mesh
                          key={i}
                          ref={(el) => {
                            leftFingerMeshRefs.current[i] = el;
                          }}
                          position={[fx, -0.024, 0]}
                          material={leatherMat}>
                          <capsuleGeometry args={[0.009, 0.034, 4, 6]} />
                        </mesh>
                      ))}
                    </group>

                    {/* Left-Hand Heavy Charge Focus Orb */}
                    <mesh
                      ref={heavyChargeLeftRef}
                      position={[0, -0.04, -0.09]}
                      visible={false}>
                      <octahedronGeometry args={[0.11, 0]} />
                      <meshBasicMaterial
                        ref={heavyChargeLeftMat}
                        color="#8EDAF0"
                        transparent
                        opacity={0.75}
                        toneMapped={false}
                      />
                    </mesh>

                    {/* Twin Phantom Blade (Left) */}
                    <group
                      ref={twinLeftGroupRef}
                      position={[0, -0.04, -0.03]}
                      rotation={[-Math.PI * 0.48, 0, 0]}
                      visible={false}>
                      <mesh position={[0, -0.1, 0]}>
                        <cylinderGeometry args={[0.018, 0.016, 0.22, 8]} />
                        <meshToonMaterial color="#111827" gradientMap={toon3} />
                      </mesh>
                      <mesh geometry={geos.twinGoldMergedGeo}>
                        <meshStandardMaterial
                          color="#D9B468"
                          metalness={0.85}
                          roughness={0.22}
                        />
                      </mesh>
                      <mesh position={[0, 0.36, 0]} scale={[1.1, 1, 0.5]}>
                        <coneGeometry args={[0.05, 0.72, 4]} />
                        <meshStandardMaterial
                          ref={twinLeftMat}
                          color="#F27B52"
                          emissive="#F27B52"
                          emissiveIntensity={1.65}
                          toneMapped={false}
                        />
                      </mesh>
                    </group>

                    {/* Ornamental 3D Spirit Bow (Left Hand) */}
                    <group
                      ref={bowGroupRef}
                      position={[0, -0.04, -0.01]}
                      visible={false}>
                      <mesh
                        geometry={geos.bowLimbGeo}
                        rotation={[Math.PI / 2, 0, Math.PI / 2]}
                        castShadow>
                        <meshStandardMaterial
                          color="#253248"
                          metalness={0.62}
                          roughness={0.32}
                        />
                      </mesh>
                      <mesh
                        geometry={geos.bowLimbGeo}
                        position={[0, -0.012, 0]}
                        rotation={[Math.PI / 2, 0, Math.PI / 2]}
                        scale={[0.88, 0.94, 0.62]}>
                        <meshStandardMaterial
                          ref={bowLimbGlowMat}
                          color="#8EDAF0"
                          emissive="#8EDAF0"
                          emissiveIntensity={1.6}
                          toneMapped={false}
                        />
                      </mesh>
                      <mesh geometry={geos.bowGoldMergedGeo}>
                        <meshStandardMaterial
                          color="#D9B468"
                          metalness={0.86}
                          roughness={0.2}
                        />
                      </mesh>

                      <mesh
                        ref={bowStringTopRef}
                        position={[0, 0.14, -0.29]}>
                        <boxGeometry args={[0.011, 0.011, 1]} />
                        <meshBasicMaterial
                          color="#E3EFE9"
                          transparent
                          opacity={0.92}
                          toneMapped={false}
                        />
                      </mesh>
                      <mesh
                        ref={bowStringBotRef}
                        position={[0, 0.14, 0.29]}>
                        <boxGeometry args={[0.011, 0.011, 1]} />
                        <meshBasicMaterial
                          color="#E3EFE9"
                          transparent
                          opacity={0.92}
                          toneMapped={false}
                        />
                      </mesh>

                      <group
                        ref={bowArrowRef}
                        position={[0, -0.2, 0]}
                        visible={false}>
                        <mesh>
                          <cylinderGeometry args={[0.012, 0.012, 0.78, 6]} />
                          <meshBasicMaterial
                            ref={bowArrowMat}
                            color="#8EDAF0"
                            toneMapped={false}
                          />
                        </mesh>
                        <mesh
                          position={[0, -0.44, 0]}
                          rotation={[Math.PI, 0, 0]}>
                          <coneGeometry args={[0.044, 0.16, 4]} />
                          <meshBasicMaterial color="#FFF0D5" toneMapped={false} />
                        </mesh>
                        <mesh position={[0, 0.34, 0]}>
                          <boxGeometry args={[0.088, 0.11, 0.012]} />
                          <meshBasicMaterial color="#D9B468" toneMapped={false} />
                        </mesh>
                      </group>

                      <mesh
                        ref={bowMuzzleRef}
                        position={[0, -0.32, 0]}
                        rotation={[Math.PI / 2, 0, 0]}
                        visible={false}>
                        <ringGeometry args={[0.14, 0.22, 6]} />
                        <meshBasicMaterial
                          ref={bowMuzzleMat}
                          color="#8EDAF0"
                          transparent
                          opacity={0.85}
                          side={THREE.DoubleSide}
                          depthWrite={false}
                          toneMapped={false}
                        />
                      </mesh>
                      <mesh
                        ref={bowStreakRef}
                        geometry={geos.bowStreakGeo}
                        position={[0, -0.4, 0]}
                        rotation={[0, 0, Math.PI]}
                        visible={false}>
                        <meshBasicMaterial
                          ref={bowStreakMat}
                          color="#8EDAF0"
                          transparent
                          opacity={0.82}
                          side={THREE.DoubleSide}
                          depthWrite={false}
                          toneMapped={false}
                        />
                      </mesh>
                    </group>
                  </group>
                </group>
              </group>

              {/* ============================================================= */}
              {/* RIGHT ARM & REDESIGNED SCULPTED FRACTURE GAUNTLET             */}
              {/* ============================================================= */}
              <group ref={rightArmRef} position={[0.205, 0.415, 0]}>
                <mesh position={[0, -0.105, 0]} material={coatMat} castShadow>
                  <capsuleGeometry args={[0.05, 0.145, 6, 10]} />
                </mesh>
                <group ref={rightForearmRef} position={[0, -0.21, 0]}>
                  {/* Consolidated Sculpted Fracture Vambrace + Dorsal Armor Plate */}
                  <mesh
                    geometry={geos.gauntletArmorMergedGeo}
                    material={armorMetalMat}
                    castShadow
                  />
                  {/* Consolidated Metallic Elbow, Wrist Collar & Core Bezel Rings */}
                  <mesh
                    geometry={geos.gauntletTrimMergedGeo}
                    material={metalTrimMat}
                  />
                  {/* Inlaid Supernatural Core Crystal */}
                  <mesh
                    position={[0.022, -0.115, -0.068]}
                    rotation={[0.04, -0.28, Math.PI / 4]}>
                    <octahedronGeometry args={[0.026, 0]} />
                    <meshStandardMaterial
                      ref={gauntletCoreMat}
                      color="#D63A49"
                      emissive="#D63A49"
                      emissiveIntensity={1.45}
                      toneMapped={false}
                    />
                  </mesh>

                  {/* Right Wrist Pivot (Gauntlet Hand + All Melee Weapon Attachments!) */}
                  <group ref={rightWristRef} position={[0, -0.228, -0.006]}>
                    {/* Sleek fitted armored palm */}
                    <mesh
                      ref={rightPalmRef}
                      scale={[0.92, 1.0, 0.72]}
                      material={leatherMat}
                      castShadow>
                      <boxGeometry args={[0.082, 0.074, 0.078]} />
                    </mesh>
                    {/* Layered Fracture Gauntlet Dorsal Plate & Consolidated Knuckle Crest (stowed cleanly during Sorrow prayer!) */}
                    <group ref={gauntletKnucklesRef}>
                      <mesh
                        geometry={geos.gauntletKnuckleGeo}
                        position={[0, -0.008, -0.036]}
                        material={armorMetalMat}
                        castShadow
                      />
                      <mesh
                        geometry={geos.knuckleTrimMergedGeo}
                        material={metalTrimMat}
                      />
                    </group>
                    {/* Articulated Armored Thumb & 4 Segmented Fingers */}
                    <mesh
                      ref={rightThumbRef}
                      position={[-0.04, -0.008, -0.018]}
                      material={armorMetalMat}>
                      <capsuleGeometry args={[0.011, 0.03, 4, 6]} />
                    </mesh>
                    <group ref={rightFingersRef} position={[0, -0.034, 0]}>
                      {[-0.024, -0.008, 0.008, 0.024].map((fx, i) => (
                        <mesh
                          key={i}
                          ref={(el) => {
                            rightFingerMeshRefs.current[i] = el;
                          }}
                          position={[fx, -0.024, 0]}
                          material={armorMetalMat}>
                          <capsuleGeometry args={[0.0095, 0.034, 4, 6]} />
                        </mesh>
                      ))}
                    </group>

                    {/* Weapon Heavy Charge Energy Core */}
                    <mesh
                      ref={heavyChargeRightRef}
                      position={[0.02, 0, -0.12]}
                      visible={false}>
                      <octahedronGeometry args={[0.125, 0]} />
                      <meshBasicMaterial
                        ref={heavyChargeRightMat}
                        color="#F27B52"
                        transparent
                        opacity={0.78}
                        toneMapped={false}
                      />
                    </mesh>

                    {/* Echo Katana — Dual-Manifestation & Harmony Signature Blade */}
                    <group
                      ref={katanaGroupRef}
                      position={[0.015, -0.02, -0.036]}
                      rotation={[-Math.PI * 0.46, 0, 0.06]}
                      visible={false}>
                      {/* FORM 1: CRIMSON WRATH (Rage Supernatural Obsidian Greatsword) */}
                      <group ref={katanaWrathRef}>
                        {/* Dark wrapped greatsword grip */}
                        <mesh position={[0, -0.19, 0]}>
                          <cylinderGeometry args={[0.025, 0.022, 0.42, 8]} />
                          <meshToonMaterial color="#12141E" gradientMap={toon3} />
                        </mesh>
                        {/* Consolidated antique-gold grip rings, pommel spike & crossguard */}
                        <mesh geometry={geos.wrathGoldMergedGeo} castShadow>
                          <meshStandardMaterial
                            color="#F0C574"
                            metalness={0.88}
                            roughness={0.22}
                          />
                        </mesh>
                        {/* Crimson supernatural core near hilt */}
                        <mesh
                          position={[0, 0.045, 0]}
                          rotation={[0, 0, Math.PI / 4]}>
                          <octahedronGeometry args={[0.044, 0]} />
                          <meshStandardMaterial
                            ref={katanaWrathCoreMat}
                            color="#FF8186"
                            emissive="#ED535F"
                            emissiveIntensity={2.0}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Broad beveled obsidian blade + fuller spine */}
                        <mesh
                          geometry={geos.wrathBladeGeo}
                          position={[0, 0.02, 0]}
                          castShadow>
                          <meshStandardMaterial
                            color="#1A1D29"
                            metalness={0.84}
                            roughness={0.26}
                          />
                        </mesh>
                        <mesh
                          geometry={geos.wrathSpineGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            color="#2D3346"
                            metalness={0.88}
                            roughness={0.2}
                          />
                        </mesh>
                        {/* Glowing crimson fracture core inlay (Mastery Rank 1 base glow -> Rank 2+ extended fracture pattern!) */}
                        <mesh
                          geometry={geos.wrathFractureGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            ref={katanaEdgeMat}
                            color="#ED535F"
                            emissive="#ED535F"
                            emissiveIntensity={1.85}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Mastery Rank 2+ Crimson Edge Bevel Flare */}
                        <mesh
                          ref={katanaWrathRank2Ref}
                          geometry={geos.wrathBladeGeo}
                          position={[0, 0.02, 0]}
                          scale={[1.05, 1.005, 0.45]}
                          visible={false}>
                          <meshStandardMaterial
                            color="#FF8186"
                            emissive="#ED535F"
                            emissiveIntensity={1.4}
                            transparent
                            opacity={0.42}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Consolidated Mastery Rank 3+ Orbiting Crimson Fracture Shards */}
                        <group
                          ref={katanaWrathRank3Ref}
                          position={[0, 0.36, 0]}
                          visible={false}>
                          <mesh geometry={geos.wrathRank3ShardsGeo}>
                            <meshBasicMaterial color="#FF8186" toneMapped={false} />
                          </mesh>
                        </group>
                        {/* Mastery Rank 5 Definitive Signature Crest Halo */}
                        <mesh
                          ref={katanaWrathRank5Ref}
                          position={[0, 0.05, 0]}
                          visible={false}>
                          <torusGeometry args={[0.14, 0.009, 6, 20]} />
                          <meshBasicMaterial color="#FFE7B0" toneMapped={false} />
                        </mesh>
                      </group>

                      {/* FORM 2: SILENT MERCY (Sorrow Curved Silver & Midnight-Blue Katana) */}
                      <group ref={katanaMercyRef} visible={false}>
                        {/* Ivory & dark-blue wrapped katana hilt */}
                        <mesh position={[0, -0.16, 0]}>
                          <cylinderGeometry args={[0.02, 0.018, 0.34, 8]} />
                          <meshStandardMaterial
                            color="#1B2F4A"
                            roughness={0.56}
                            metalness={0.2}
                          />
                        </mesh>
                        <mesh position={[0, -0.16, 0]}>
                          <cylinderGeometry args={[0.0215, 0.0195, 0.24, 6]} />
                          <meshToonMaterial color="#E6DFD1" gradientMap={toon3} />
                        </mesh>
                        {/* Subtle cyan core & spirit tassel ornament at pommel */}
                        <mesh position={[0, -0.34, 0]}>
                          <octahedronGeometry args={[0.026, 0]} />
                          <meshStandardMaterial
                            ref={katanaMercyCoreMat}
                            color="#A2E4EC"
                            emissive="#62CADF"
                            emissiveIntensity={1.7}
                            toneMapped={false}
                          />
                        </mesh>
                        <mesh position={[0, -0.4, 0]}>
                          <coneGeometry args={[0.014, 0.1, 6]} />
                          <meshBasicMaterial
                            color="#62CADF"
                            transparent
                            opacity={0.78}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Celestial circular tsuba guard */}
                        <mesh
                          geometry={geos.mercyTsubaGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            color="#DCE7F5"
                            metalness={0.86}
                            roughness={0.2}
                          />
                        </mesh>
                        <mesh position={[0, 0.02, 0]}>
                          <torusGeometry args={[0.074, 0.006, 6, 20]} />
                          <meshStandardMaterial
                            color="#F0C574"
                            metalness={0.88}
                            roughness={0.22}
                          />
                        </mesh>
                        {/* Gracefully curved polished silver & midnight-blue blade */}
                        <mesh
                          geometry={geos.mercyBladeGeo}
                          position={[0, 0.02, 0]}
                          castShadow>
                          <meshStandardMaterial
                            color="#DCE7F5"
                            metalness={0.88}
                            roughness={0.18}
                          />
                        </mesh>
                        <mesh
                          geometry={geos.mercyBladeGeo}
                          position={[-0.008, 0.02, 0]}
                          scale={[0.55, 0.99, 1.15]}>
                          <meshStandardMaterial
                            color="#1B2F4A"
                            metalness={0.76}
                            roughness={0.26}
                          />
                        </mesh>
                        {/* Flowing cyan resonance engraving */}
                        <mesh
                          geometry={geos.mercyEngravingGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            ref={katanaMercyEdgeMat}
                            color="#A2E4EC"
                            emissive="#62CADF"
                            emissiveIntensity={1.65}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Mastery Rank 2+ Luminous Cyan Mist Edge */}
                        <mesh
                          ref={katanaMercyRank2Ref}
                          geometry={geos.mercyBladeGeo}
                          position={[0.005, 0.02, 0]}
                          scale={[1.06, 1.004, 0.5]}
                          visible={false}>
                          <meshStandardMaterial
                            color="#A2E4EC"
                            emissive="#62CADF"
                            emissiveIntensity={1.35}
                            transparent
                            opacity={0.36}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Consolidated Mastery Rank 3+ Delicate Orbiting Celestial Spirit Motes */}
                        <group
                          ref={katanaMercyRank3Ref}
                          position={[0, 0.24, 0]}
                          visible={false}>
                          <mesh geometry={geos.mercyRank3MotesGeo}>
                            <meshBasicMaterial color="#A2E4EC" toneMapped={false} />
                          </mesh>
                        </group>
                        {/* Mastery Rank 5 Signature Celestial Lotus Guard Halo */}
                        <mesh
                          ref={katanaMercyRank5Ref}
                          position={[0, 0.02, 0]}
                          rotation={[Math.PI / 2, 0, 0]}
                          visible={false}>
                          <torusGeometry args={[0.125, 0.008, 6, 24]} />
                          <meshBasicMaterial color="#A2E4EC" toneMapped={false} />
                        </mesh>
                      </group>

                      {/* FORM 3: HARMONY — THE UNBROKEN SOUL (Convergence Ultimate Form) */}
                      <group ref={katanaHarmonyRef} visible={false}>
                        <mesh position={[0, -0.18, 0]}>
                          <cylinderGeometry args={[0.023, 0.02, 0.38, 8]} />
                          <meshStandardMaterial
                            color="#27233F"
                            roughness={0.45}
                            metalness={0.32}
                          />
                        </mesh>
                        <mesh position={[0, -0.38, 0]}>
                          <octahedronGeometry args={[0.036, 0]} />
                          <meshStandardMaterial
                            color="#F0C574"
                            metalness={0.88}
                            roughness={0.18}
                          />
                        </mesh>
                        <mesh
                          geometry={geos.harmonyCrossguardGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            color="#F0C574"
                            metalness={0.88}
                            roughness={0.18}
                          />
                        </mesh>
                        {/* Luminous antique-gold central core */}
                        <mesh
                          position={[0, 0.035, 0]}
                          rotation={[0, 0, Math.PI / 4]}>
                          <octahedronGeometry args={[0.048, 0]} />
                          <meshStandardMaterial
                            ref={katanaHarmonyCoreMat}
                            color="#FFE7B0"
                            emissive="#F0C574"
                            emissiveIntensity={2.2}
                            toneMapped={false}
                          />
                        </mesh>
                        {/* Symmetrical Obsidian & Silver composite blade */}
                        <mesh
                          geometry={geos.harmonyBladeGeo}
                          position={[0, 0.02, 0]}
                          castShadow>
                          <meshStandardMaterial
                            color="#1F2433"
                            metalness={0.86}
                            roughness={0.22}
                          />
                        </mesh>
                        <mesh
                          geometry={geos.harmonyBladeGeo}
                          position={[0, 0.02, 0]}
                          scale={[0.52, 0.96, 1.3]}>
                          <meshStandardMaterial
                            color="#DCE7F5"
                            metalness={0.9}
                            roughness={0.16}
                          />
                        </mesh>
                        {/* Twin Crimson & Cyan harmonious veins */}
                        <mesh
                          geometry={geos.harmonyVeinLeftGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            ref={katanaHarmonyCrimsonMat}
                            color="#FF8186"
                            emissive="#ED535F"
                            emissiveIntensity={1.85}
                            toneMapped={false}
                          />
                        </mesh>
                        <mesh
                          geometry={geos.harmonyVeinRightGeo}
                          position={[0, 0.02, 0]}>
                          <meshStandardMaterial
                            ref={katanaHarmonyCyanMat}
                            color="#A2E4EC"
                            emissive="#62CADF"
                            emissiveIntensity={1.85}
                            toneMapped={false}
                          />
                        </mesh>
                      </group>
                    </group>

                    {/* Twin Phantom Blade (Right) */}
                    <group
                      ref={twinRightGroupRef}
                      position={[0.015, -0.01, -0.03]}
                      rotation={[-Math.PI * 0.48, 0, 0]}
                      visible={false}>
                      <mesh position={[0, -0.1, 0]}>
                        <cylinderGeometry args={[0.018, 0.016, 0.22, 8]} />
                        <meshToonMaterial color="#111827" gradientMap={toon3} />
                      </mesh>
                      <mesh geometry={geos.twinGoldMergedGeo}>
                        <meshStandardMaterial
                          color="#D9B468"
                          metalness={0.85}
                          roughness={0.22}
                        />
                      </mesh>
                      <mesh position={[0, 0.36, 0]} scale={[1.1, 1, 0.5]}>
                        <coneGeometry args={[0.05, 0.72, 4]} />
                        <meshStandardMaterial
                          ref={twinRightMat}
                          color="#F27B52"
                          emissive="#F27B52"
                          emissiveIntensity={1.65}
                          toneMapped={false}
                        />
                      </mesh>
                    </group>

                    {/* Resonance Scythe */}
                    <group
                      ref={scytheGroupRef}
                      position={[0.015, -0.02, -0.045]}
                      rotation={[-Math.PI * 0.46, 0, 0.08]}
                      visible={false}>
                      <mesh position={[0, 0.34, 0]}>
                        <cylinderGeometry args={[0.026, 0.022, 1.92, 10]} />
                        <meshStandardMaterial
                          color="#1e293b"
                          metalness={0.65}
                          roughness={0.32}
                        />
                      </mesh>
                      <mesh geometry={geos.scytheGoldMergedGeo}>
                        <meshStandardMaterial
                          color="#D9B468"
                          metalness={0.86}
                          roughness={0.22}
                        />
                      </mesh>
                      <mesh
                        position={[0, 1.25, -0.055]}
                        rotation={[0, 0, Math.PI / 4]}>
                        <octahedronGeometry args={[0.05, 0]} />
                        <meshBasicMaterial color="#FFF0D5" toneMapped={false} />
                      </mesh>
                      <mesh
                        geometry={geos.scytheBladeGeo}
                        position={[0, 1.28, -0.012]}
                        rotation={[0, Math.PI / 2, 0]}>
                        <meshStandardMaterial
                          ref={scytheEdgeMat}
                          color="#F27B52"
                          emissive="#F27B52"
                          emissiveIntensity={1.85}
                          toneMapped={false}
                        />
                      </mesh>
                    </group>

                    {/* Celestial Gravity Hammer */}
                    <group
                      ref={hammerGroupRef}
                      position={[0.015, -0.02, -0.045]}
                      rotation={[-Math.PI * 0.46, 0, 0.06]}
                      visible={false}>
                      <mesh position={[0, 0.28, 0]}>
                        <cylinderGeometry args={[0.03, 0.024, 1.56, 10]} />
                        <meshStandardMaterial
                          color="#1e293b"
                          metalness={0.72}
                          roughness={0.28}
                        />
                      </mesh>
                      <mesh geometry={geos.hammerGoldMergedGeo}>
                        <meshStandardMaterial
                          color="#D9B468"
                          metalness={0.88}
                          roughness={0.2}
                        />
                      </mesh>
                      <group position={[0, 1.08, 0]}>
                        <mesh geometry={geos.hammerHeadMergedGeo} castShadow>
                          <meshStandardMaterial
                            color="#253248"
                            metalness={0.74}
                            roughness={0.28}
                          />
                        </mesh>
                        <mesh rotation={[0, 0, Math.PI / 4]}>
                          <octahedronGeometry args={[0.11, 0]} />
                          <meshStandardMaterial
                            ref={hammerCoreMat}
                            color="#F27B52"
                            emissive="#F27B52"
                            emissiveIntensity={2.0}
                            toneMapped={false}
                          />
                        </mesh>
                        <mesh ref={hammerCoreRingRef}>
                          <torusGeometry args={[0.16, 0.015, 6, 20]} />
                          <meshBasicMaterial color="#D9B468" toneMapped={false} />
                        </mesh>
                      </group>
                    </group>
                  </group>
                </group>
              </group>

              {/* Primary & Secondary Weapon Slash Arc Trails */}
              <group ref={slashGroupRef} position={[0, 0.24, -0.35]}>
                <mesh
                  ref={slashTrailRef}
                  geometry={geos.katanaTrailGeo}
                  rotation={[-Math.PI / 2, 0, 0]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={slashTrailMat}
                    color="#D63A49"
                    vertexColors
                    transparent
                    opacity={0.88}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    toneMapped={false}
                  />
                </mesh>
              </group>
              <group ref={slashGroup2Ref} position={[0, 0.24, -0.35]}>
                <mesh
                  ref={slashTrail2Ref}
                  geometry={geos.twinTrailGeo}
                  rotation={[-Math.PI / 2, 0, 0]}
                  visible={false}>
                  <meshBasicMaterial
                    ref={slashTrail2Mat}
                    color="#F27B52"
                    vertexColors
                    transparent
                    opacity={0.88}
                    side={THREE.DoubleSide}
                    depthWrite={false}
                    toneMapped={false}
                  />
                </mesh>
              </group>
            </group>
          </group>

          {/* Frenzy Empowered Stance Aura */}
          <group ref={frenzyAuraGroupRef} visible={false}>
            <mesh position={[0, 0.045, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.82, 0.96, 6]} />
              <meshBasicMaterial
                color="#D63A49"
                transparent
                opacity={0.62}
                side={THREE.DoubleSide}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0.78, 0.62, 0]} rotation={[0.4, 0, 0.25]}>
              <octahedronGeometry args={[0.072, 0]} />
              <meshBasicMaterial color="#D9B468" toneMapped={false} />
            </mesh>
            <mesh position={[-0.78, 0.82, 0]} rotation={[-0.4, 0, -0.25]}>
              <octahedronGeometry args={[0.064, 0]} />
              <meshBasicMaterial color="#F27B52" toneMapped={false} />
            </mesh>
          </group>

          {/* Layered Translucent Sanctuary Field */}
          <group ref={sanctuaryDomeRef} visible={false}>
            <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[1.12, 1.34, 32]} />
              <meshBasicMaterial
                ref={sanctuarySealMat}
                color="#8EDAF0"
                transparent
                opacity={0.56}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh position={[0, 0.84, 0]}>
              <sphereGeometry
                args={[1.28, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56]}
              />
              <meshBasicMaterial
                ref={sanctuaryDomeMat}
                color="#5BAFD0"
                transparent
                opacity={0.11}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
            <mesh
              ref={sanctuaryRibbon1Ref}
              position={[0, 0.84, 0]}
              rotation={[0.35, 0, 0.25]}>
              <torusGeometry args={[1.26, 0.022, 6, 32]} />
              <meshBasicMaterial
                ref={sanctuaryRibbon1Mat}
                color="#E3EFE9"
                transparent
                opacity={0.55}
                depthWrite={false}
              />
            </mesh>
            <mesh
              ref={sanctuaryRibbon2Ref}
              position={[0, 0.84, 0]}
              rotation={[-0.35, 0, -0.28]}>
              <torusGeometry args={[1.26, 0.02, 6, 32]} />
              <meshBasicMaterial
                ref={sanctuaryRibbon2Mat}
                color="#5BAFD0"
                transparent
                opacity={0.48}
                depthWrite={false}
              />
            </mesh>
          </group>

          {/* Subtle Manifestation Accent Light (Main Menu Showcase Only) */}
          <pointLight
            ref={menuAccentLightRef}
            position={[-0.85, 1.55, -1.15]}
            color="#F27B52"
            intensity={2.2}
            distance={4.2}
            decay={2}
            visible={false}
          />

          {/* Convergence Activation Dual-Soul Apparitions (Sculpted Fractured Vanguard Silhouettes!) */}
          <group ref={convCastGroupRef} visible={false}>
            <group ref={convRageAppRef} position={[0.92, 0.06, 0.16]}>
              <mesh geometry={geos.coatShellGeo} position={[0, 0.74, 0]}>
                <meshBasicMaterial
                  ref={convRageMat}
                  color="#D63A49"
                  transparent
                  opacity={0.55}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                geometry={geos.pauldronUpperGeo}
                position={[-0.205, 1.17, 0]}
                rotation={[0, 0, 0.22]}>
                <meshBasicMaterial
                  color="#F27B52"
                  transparent
                  opacity={0.5}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh geometry={geos.headGeo} position={[0, 1.355, -0.008]}>
                <meshBasicMaterial
                  color="#F27B52"
                  transparent
                  opacity={0.56}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                geometry={geos.strandBackLayer}
                position={[0, 1.45, 0.12]}
                rotation={[-0.24, 0, 0]}>
                <meshBasicMaterial
                  color="#FFD29D"
                  transparent
                  opacity={0.42}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                position={[0, 0.92, -0.28]}
                rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.55, 1.05, 16, 1, -0.9, 1.8]} />
                <meshBasicMaterial
                  color="#F27B52"
                  transparent
                  opacity={0.62}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
            <group ref={convSorrowAppRef} position={[-0.92, 0.06, 0.16]}>
              <mesh geometry={geos.coatShellGeo} position={[0, 0.74, 0]}>
                <meshBasicMaterial
                  ref={convSorrowMat}
                  color="#8EDAF0"
                  transparent
                  opacity={0.55}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                geometry={geos.pauldronUpperGeo}
                position={[-0.205, 1.17, 0]}
                rotation={[0, 0, 0.22]}>
                <meshBasicMaterial
                  color="#E3EFE9"
                  transparent
                  opacity={0.48}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh geometry={geos.headGeo} position={[0, 1.355, -0.008]}>
                <meshBasicMaterial
                  color="#E3EFE9"
                  transparent
                  opacity={0.56}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                geometry={geos.strandBackLayer}
                position={[0, 1.45, 0.12]}
                rotation={[-0.24, 0, 0]}>
                <meshBasicMaterial
                  color="#8EDAF0"
                  transparent
                  opacity={0.42}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
              <mesh
                position={[0, 0.92, -0.28]}
                rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.55, 1.05, 16, 1, -0.9, 1.8]} />
                <meshBasicMaterial
                  color="#8EDAF0"
                  transparent
                  opacity={0.62}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            </group>
            <mesh
              ref={convEmblemRef}
              position={[0, 1.82, 0]}
              rotation={[0, 0, Math.PI / 4]}
              visible={false}>
              <octahedronGeometry args={[0.22, 0]} />
              <meshBasicMaterial
                ref={convEmblemMat}
                color="#D9B468"
                transparent
                opacity={0.88}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </group>

          {/* Convergence Dual-Soul Orbit */}
          <group
            ref={convergenceOrbitRef}
            position={[0, 0.1, 0]}
            visible={false}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.18, 0.036, 8, 28]} />
              <meshBasicMaterial color="#D9B468" toneMapped={false} />
            </mesh>
            <mesh position={[1.18, 0.68, 0]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshBasicMaterial color="#D63A49" toneMapped={false} />
            </mesh>
            <mesh position={[-1.18, 0.68, 0]}>
              <octahedronGeometry args={[0.12, 0]} />
              <meshBasicMaterial color="#5BAFD0" toneMapped={false} />
            </mesh>
          </group>
        </group>
      </group>
    );
  },
));
