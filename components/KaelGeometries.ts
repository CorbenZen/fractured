import * as THREE from 'three';
import {mergeBufferGeometries} from '../systems/geometryMerge';

/**
 * PROJECT PERSONA PHASE 1 — Custom Sculpted Geometry Pack for KAEL ("Fractured Vanguard")
 * Cached at module scope so Kael and Mirror Reflection share all BufferGeometry buffers cleanly
 * with zero per-frame allocations and zero blocky primitive placeholders.
 */
export interface KaelGeometryPack {
  // Refined mature stylized anime head & facial features
  headGeo: THREE.BufferGeometry;
  headCompositeGeo: THREE.BufferGeometry;
  noseGeo: THREE.BufferGeometry;
  earGeo: THREE.BufferGeometry;
  eyeScleraGeo: THREE.BufferGeometry;
  eyeCatchlightsLeftGeo: THREE.BufferGeometry;
  eyeCatchlightsRightGeo: THREE.BufferGeometry;
  eyelidTopGeo: THREE.BufferGeometry;
  eyelidBotGeo: THREE.BufferGeometry;
  eyelidCreaseGeo: THREE.BufferGeometry;
  upperLashGeo: THREE.BufferGeometry;
  lowerLashGeo: THREE.BufferGeometry;
  browGeo: THREE.BufferGeometry;
  browShadowGeo: THREE.BufferGeometry;
  mouthCalmGeo: THREE.BufferGeometry;
  mouthFrownGeo: THREE.BufferGeometry;
  mouthSmirkGeo: THREE.BufferGeometry;
  mouthGrinGeo: THREE.BufferGeometry;
  mouthGrinTeethGeo: THREE.BufferGeometry;
  mouthLaughGeo: THREE.BufferGeometry;
  mouthTeethGeo: THREE.BufferGeometry;
  mouthLowerTeethGeo: THREE.BufferGeometry;
  mouthGentleSmileGeo: THREE.BufferGeometry;
  mouthShockGeo: THREE.BufferGeometry;
  mouthSadGeo: THREE.BufferGeometry;
  tearPoolGeo: THREE.BufferGeometry;
  tearDropGeo: THREE.BufferGeometry;
  tearTrailGeo: THREE.BufferGeometry;

  // Layered sculpted black anime hair strands (V-ridged tapered locks, no blocky cones!)
  hairScalpGeo: THREE.BufferGeometry;
  hairFrameMergedGeo: THREE.BufferGeometry;
  hairCrownMergedGeo: THREE.BufferGeometry;
  hairBackMergedGeo: THREE.BufferGeometry;
  strandFrontSweep: THREE.BufferGeometry;
  strandFrontFine: THREE.BufferGeometry;
  strandAsymFrame: THREE.BufferGeometry;
  strandSideLock: THREE.BufferGeometry;
  strandCrownSwept: THREE.BufferGeometry;
  strandBackLayer: THREE.BufferGeometry;
  strandNapeFeather: THREE.BufferGeometry;

  // Agile anime body & FRACTURED VANGUARD outfit pieces
  innerTorsoGeo: THREE.BufferGeometry;
  coatShellGeo: THREE.BufferGeometry;
  coatBodyMergedGeo: THREE.BufferGeometry;
  coatLapelGeo: THREE.BufferGeometry;
  lapelMergedGeo: THREE.BufferGeometry;
  torsoLeatherMergedGeo: THREE.BufferGeometry;
  torsoMetalTrimMergedGeo: THREE.BufferGeometry;
  highCollarGeo: THREE.BufferGeometry;
  coatTailSideGeo: THREE.BufferGeometry;
  coatTailBackGeo: THREE.BufferGeometry;
  waistSashGeo: THREE.BufferGeometry;
  scarfRibbonGeo: THREE.BufferGeometry;
  scarfTipGeo: THREE.BufferGeometry;
  pauldronUpperGeo: THREE.BufferGeometry;
  pauldronLowerGeo: THREE.BufferGeometry;
  pauldronArmorMergedGeo: THREE.BufferGeometry;
  chestEmblemHalfGeo: THREE.BufferGeometry;
  chestEmblemFrameGeo: THREE.BufferGeometry;

  // Sculpted boots, knee guards & Fracture Gauntlets
  bootShaftGeo: THREE.BufferGeometry;
  bootTrimMergedGeo: THREE.BufferGeometry;
  bootFootGeo: THREE.BufferGeometry;
  kneeGuardGeo: THREE.BufferGeometry;
  bracerTrimMergedGeo: THREE.BufferGeometry;
  gauntletVambraceGeo: THREE.BufferGeometry;
  gauntletPlateGeo: THREE.BufferGeometry;
  gauntletArmorMergedGeo: THREE.BufferGeometry;
  gauntletTrimMergedGeo: THREE.BufferGeometry;
  gauntletKnuckleGeo: THREE.BufferGeometry;
  knuckleTrimMergedGeo: THREE.BufferGeometry;

  // Weapon blades & consolidated weapon hardware
  katanaBladeGeo: THREE.BufferGeometry;
  wrathBladeGeo: THREE.BufferGeometry;
  wrathSpineGeo: THREE.BufferGeometry;
  wrathFractureGeo: THREE.BufferGeometry;
  wrathCrossguardGeo: THREE.BufferGeometry;
  wrathGoldMergedGeo: THREE.BufferGeometry;
  wrathRank3ShardsGeo: THREE.BufferGeometry;
  mercyBladeGeo: THREE.BufferGeometry;
  mercyEngravingGeo: THREE.BufferGeometry;
  mercyTsubaGeo: THREE.BufferGeometry;
  mercySheathGeo: THREE.BufferGeometry;
  mercyRank3MotesGeo: THREE.BufferGeometry;
  harmonyBladeGeo: THREE.BufferGeometry;
  harmonyVeinLeftGeo: THREE.BufferGeometry;
  harmonyVeinRightGeo: THREE.BufferGeometry;
  harmonyCrossguardGeo: THREE.BufferGeometry;
  twinGoldMergedGeo: THREE.BufferGeometry;
  scytheBladeGeo: THREE.BufferGeometry;
  scytheGoldMergedGeo: THREE.BufferGeometry;
  hammerHeadMergedGeo: THREE.BufferGeometry;
  hammerGoldMergedGeo: THREE.BufferGeometry;
  bowLimbGeo: THREE.BufferGeometry;
  bowGoldMergedGeo: THREE.BufferGeometry;
  katanaTrailGeo: THREE.BufferGeometry;
  twinTrailGeo: THREE.BufferGeometry;
  scytheTrailGeo: THREE.BufferGeometry;
  hammerTrailGeo: THREE.BufferGeometry;
  gauntletPressureGeo: THREE.BufferGeometry;
  bowStreakGeo: THREE.BufferGeometry;
}

let cachedPack: KaelGeometryPack | null = null;

function createLatheGeo(
  points: ReadonlyArray<readonly [number, number]>,
  segments = 16,
  phiStart = 0,
  phiLength = Math.PI * 2,
): THREE.BufferGeometry {
  const pts = points.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, segments, phiStart, phiLength);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpted mature anime head (youthful-mature 1:5.3 hero proportion, NOT chibi ball!).
 * - Refined brow, soft cheekbones, gentle jaw angle, naturally rounded chin (not triangular point).
 * - Smooth front face contour at z = -0.128..-0.118 so detailed anime eyes, lashes, eyelids,
 *   brows, and mouth sit flush with clean depth testing and zero clipping from any camera angle.
 */
function createRefinedAnimeHeadGeo(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.148, 36, 28);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 0.855; // sleek mature anime cranium width (±0.126 — zero round baby-face!)
    let y = pos.getY(i) * 1.055; // graceful mature vertical face proportion
    let z = pos.getZ(i) * 0.96;

    // Restrained forehead & sculpted back cranium
    if (y > 0.03) {
      const topT = Math.min(1, (y - 0.03) / 0.13);
      x *= 1 - topT * 0.06;
      if (z < 0) {
        z *= 1 - topT * 0.09;
      } else {
        z *= 1 + Math.sin(topT * Math.PI) * 0.07;
      }
    }

    // Crisp mature anime cheekbone -> sculpted jaw angle -> refined chin
    if (y < 0.015) {
      const t = Math.min(1, (0.015 - y) / 0.17);
      // Subtle sculpted cheekbone plane around t=0.18, clean athletic jaw taper below t=0.38
      const cheekPlane = Math.sin(Math.min(1, t * 2.4) * Math.PI) * 0.028;
      const jawTaper = Math.pow(t, 1.48) * 0.6;
      x *= 1 + cheekPlane - jawTaper;

      if (z < 0) {
        z *= 1 - t * 0.12;
        z -= Math.pow(t, 2.0) * 0.011; // subtle mature chin definition
      } else {
        z *= 1 - Math.pow(t, 1.25) * 0.44;
      }
      y -= Math.pow(t, 1.55) * 0.026;
    }

    // Smooth, gently curved facial plane (-Z) so eyes, brows, mouth & cheek tears sit flush with zero floating!
    if (z < -0.085 && y > -0.12 && y < 0.085 && Math.abs(x) < 0.112) {
      const xNorm = Math.abs(x) / 0.112;
      const targetZ = -0.129 + xNorm * xNorm * 0.025;
      const yFade =
        y > 0.055
          ? 1 - (y - 0.055) / 0.03
          : y < -0.085
            ? 1 - (-0.085 - y) / 0.035
            : 1;
      const blend = THREE.MathUtils.clamp(yFade, 0, 1);
      if (z < targetZ) {
        z = THREE.MathUtils.lerp(z, targetZ, blend * 0.88);
      }
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Delicate sculpted anime nose bridge & subtle tip (replaces pointy cone) */
function createAnimeNoseGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.018);
  s.quadraticCurveTo(0.004, 0.004, 0.007, -0.008);
  s.quadraticCurveTo(0, -0.013, -0.007, -0.008);
  s.quadraticCurveTo(-0.004, 0.004, 0, 0.018);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -0.006);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const py = p.getY(i);
    if (p.getZ(i) < 0) {
      const tipT = THREE.MathUtils.clamp((0.018 - py) / 0.028, 0, 1);
      p.setZ(i, p.getZ(i) - tipT * 0.009);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Refined proportional anime ear (tucked cleanly beside temples) */
function createAnimeEarGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.022);
  s.quadraticCurveTo(0.017, 0.024, 0.018, 0.004);
  s.quadraticCurveTo(0.016, -0.018, 0.004, -0.024);
  s.quadraticCurveTo(-0.005, -0.018, -0.004, 0.004);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.004);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Individually sculpted tapered anime hair strand with curved 3D diamond/ribbon volume,
 * organic S-curve flow, and fine needle-tapered tip (zero cones, zero blocky boxes!).
 */
function createSculptedHairStrandGeo(
  length: number,
  width: number,
  depth: number,
  curveZ: number,
  curveX = 0,
  segments = 10,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0 = root -> 1 = fine tapered tip
    const y = -t * length;
    // Full volume near upper third, sleek gradual taper to crisp anime point
    const wProfile =
      t < 0.2
        ? 0.72 + (t / 0.2) * 0.28
        : Math.pow(Math.max(0.01, 1 - (t - 0.2) / 0.8), 0.92);
    const dProfile = Math.pow(Math.max(0.02, 1 - t), 0.78);
    const halfW = width * 0.5 * wProfile;
    const halfD = depth * 0.5 * dProfile;

    // Smooth curved flow in Z and X
    const offZ = Math.sin(t * Math.PI * 0.82) * curveZ * 0.55 + t * t * curveZ * 0.55;
    const offX = t * t * curveX;

    // 4-point diamond cross-section (left, outer ridge, right, inner ridge) -> crisp cel-shaded strand facet!
    const ring: Array<[number, number, number, number]> = [
      [offX - halfW, y, offZ, 0],
      [offX, y, offZ - halfD, 0.35],
      [offX + halfW, y, offZ, 0.7],
      [offX, y, offZ + halfD * 0.65, 1.0],
    ];
    for (let r = 0; r < 4; r++) {
      positions.push(ring[r][0], ring[r][1], ring[r][2]);
      uvs.push(ring[r][3], t);
    }

    if (i < segments) {
      const rowA = i * 4;
      const rowB = (i + 1) * 4;
      for (let r = 0; r < 4; r++) {
        const rn = (r + 1) % 4;
        indices.push(rowA + r, rowB + r, rowB + rn);
        indices.push(rowA + r, rowB + rn, rowA + rn);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Refined sharp almond anime eye geometry (mature outer corner lift, clean sclera silhouette) */
function createAlmondEyeGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.52, 0.002); // crisp outer eye corner
  s.quadraticCurveTo(-w * 0.12, h * 0.62, w * 0.48, -h * 0.02); // inner tear-duct corner
  s.quadraticCurveTo(w * 0.1, -h * 0.48, -w * 0.52, 0.002);
  return new (THREE as any).ShapeGeometry(s, 16);
}

function createTopPivotedLidGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.55, 0.002);
  s.quadraticCurveTo(0, h * 0.22, w * 0.55, 0.002);
  s.quadraticCurveTo(0, -h * 1.15, -w * 0.55, 0.002);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 14);
}

function createBottomPivotedLidGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.52, -0.002);
  s.quadraticCurveTo(0, -h * 0.16, w * 0.52, -0.002);
  s.quadraticCurveTo(0, h * 0.9, -w * 0.52, -0.002);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 12);
}

function createUpperLashGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  // Outer corner (-x for left eye) gets a sharp angular anime lash wing; inner corner (+x) tapers cleanly
  s.moveTo(-w * 0.58, h * 0.14);
  s.quadraticCurveTo(-w * 0.14, h * 0.78, w * 0.5, h * 0.02);
  s.quadraticCurveTo(w * 0.42, -h * 0.06, w * 0.32, -h * 0.01);
  s.quadraticCurveTo(-w * 0.1, h * 0.46, -w * 0.5, -h * 0.04);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 16);
}

function createLowerLashGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.34, -h * 0.26);
  s.quadraticCurveTo(0.002, -h * 0.42, w * 0.36, -h * 0.2);
  s.quadraticCurveTo(0.002, -h * 0.34, -w * 0.34, -h * 0.26);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 10);
}

function createEyelidCreaseGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.4, h * 0.46);
  s.quadraticCurveTo(0, h * 0.78, w * 0.44, h * 0.52);
  s.quadraticCurveTo(0, h * 0.7, -w * 0.4, h * 0.46);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 12);
}

/**
 * Neutral-baseline sculpted anime eyebrow (inner end at +x, outer end at -x, both level at y=0).
 * Ensures rotation.z maps 1:1 to fierce downward inner slope (negative angle) or sad upturned inner brow (positive angle)!
 */
function createBrowGeo(w: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.54, 0.0); // crisp outer tail
  s.quadraticCurveTo(-w * 0.14, 0.0095, w * 0.5, 0.0045); // thick expressive inner head
  s.lineTo(w * 0.53, -0.0045);
  s.quadraticCurveTo(-w * 0.1, 0.0015, -w * 0.54, -0.003);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 10);
}

/** Soft under-brow shadow wedge enhancing Rage's intimidating upper-face contrast */
function createBrowShadowGeo(w: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-w * 0.42, 0.0);
  s.lineTo(w * 0.5, 0.002);
  s.quadraticCurveTo(w * 0.2, -0.016, -w * 0.42, -0.008);
  s.closePath();
  return new (THREE as any).ShapeGeometry(s, 8);
}

function createMouthGeometries() {
  const SG = (THREE as any).ShapeGeometry;

  // 1. Calm composed neutral mouth
  const calmShape = new THREE.Shape();
  calmShape.moveTo(-0.021, 0.0);
  calmShape.quadraticCurveTo(0, -0.0025, 0.021, 0.0);
  calmShape.quadraticCurveTo(0, -0.0055, -0.021, -0.0025);
  calmShape.closePath();

  // 2. Restrained angry frown / intense scowl (Rage Anger & Protective Rage)
  const frownShape = new THREE.Shape();
  frownShape.moveTo(-0.025, -0.006);
  frownShape.quadraticCurveTo(0, 0.0045, 0.025, -0.006);
  frownShape.quadraticCurveTo(0, -0.0005, -0.025, -0.01);
  frownShape.closePath();

  // 3. Asymmetric villain-like confident smirk (Rage ONLY!)
  const smirkShape = new THREE.Shape();
  smirkShape.moveTo(-0.023, -0.0035);
  smirkShape.quadraticCurveTo(0.008, -0.005, 0.032, 0.01);
  smirkShape.quadraticCurveTo(0.007, 0.0005, -0.023, 0.001);
  smirkShape.closePath();

  // 4. Confident tooth-bearing predatory grin (Rage Defiance / Sinister peak)
  const grinShape = new THREE.Shape();
  grinShape.moveTo(-0.027, -0.001);
  grinShape.quadraticCurveTo(0.004, -0.003, 0.033, 0.009);
  grinShape.quadraticCurveTo(0.014, -0.013, -0.006, -0.011);
  grinShape.quadraticCurveTo(-0.02, -0.009, -0.027, -0.001);
  grinShape.closePath();

  const grinTeethShape = new THREE.Shape();
  grinTeethShape.moveTo(-0.022, -0.0015);
  grinTeethShape.quadraticCurveTo(0.004, -0.0025, 0.027, 0.0065);
  grinTeethShape.quadraticCurveTo(0.011, -0.0085, -0.005, -0.0075);
  grinTeethShape.quadraticCurveTo(-0.016, -0.0065, -0.022, -0.0015);
  grinTeethShape.closePath();

  // 5. Dramatic villainous anime laughter (angled open corners + upper & lower teeth — NOT an oval!)
  const laughShape = new THREE.Shape();
  laughShape.moveTo(-0.035, 0.005);
  laughShape.quadraticCurveTo(0, 0.011, 0.036, 0.009);
  laughShape.quadraticCurveTo(0.03, -0.011, 0.015, -0.022);
  laughShape.quadraticCurveTo(0, -0.026, -0.016, -0.021);
  laughShape.quadraticCurveTo(-0.03, -0.01, -0.035, 0.005);
  laughShape.closePath();

  const teethShape = new THREE.Shape();
  teethShape.moveTo(-0.03, 0.0045);
  teethShape.quadraticCurveTo(0, 0.0085, 0.031, 0.007);
  teethShape.lineTo(0.024, -0.0025);
  teethShape.quadraticCurveTo(0, 0.0005, -0.024, -0.003);
  teethShape.closePath();

  const lowerTeethShape = new THREE.Shape();
  lowerTeethShape.moveTo(-0.017, -0.015);
  lowerTeethShape.quadraticCurveTo(0, -0.013, 0.017, -0.015);
  lowerTeethShape.lineTo(0.012, -0.021);
  lowerTeethShape.quadraticCurveTo(0, -0.0225, -0.012, -0.021);
  lowerTeethShape.closePath();

  // 6. Small sincere compassionate/grateful smile (Sorrow & Convergence ONLY!)
  const gentleSmileShape = new THREE.Shape();
  gentleSmileShape.moveTo(-0.02, 0.003);
  gentleSmileShape.quadraticCurveTo(0, -0.005, 0.02, 0.003);
  gentleSmileShape.quadraticCurveTo(0, -0.0015, -0.02, 0.0005);
  gentleSmileShape.closePath();

  // 7. Shocked gasp
  const shockShape = new THREE.Shape();
  shockShape.absellipse(0, -0.004, 0.01, 0.014, 0, Math.PI * 2, false, 0);

  // 8. Restrained sorrowful downturn
  const sadShape = new THREE.Shape();
  sadShape.moveTo(-0.022, -0.0045);
  sadShape.quadraticCurveTo(0, 0.0045, 0.022, -0.0045);
  sadShape.quadraticCurveTo(0, 0.0005, -0.022, -0.008);
  sadShape.closePath();

  return {
    mouthCalmGeo: new SG(calmShape, 8) as THREE.BufferGeometry,
    mouthFrownGeo: new SG(frownShape, 10) as THREE.BufferGeometry,
    mouthSmirkGeo: new SG(smirkShape, 10) as THREE.BufferGeometry,
    mouthGrinGeo: new SG(grinShape, 12) as THREE.BufferGeometry,
    mouthGrinTeethGeo: new SG(grinTeethShape, 10) as THREE.BufferGeometry,
    mouthLaughGeo: new SG(laughShape, 14) as THREE.BufferGeometry,
    mouthTeethGeo: new SG(teethShape, 10) as THREE.BufferGeometry,
    mouthLowerTeethGeo: new SG(lowerTeethShape, 8) as THREE.BufferGeometry,
    mouthGentleSmileGeo: new SG(gentleSmileShape, 10) as THREE.BufferGeometry,
    mouthShockGeo: new SG(shockShape, 12) as THREE.BufferGeometry,
    mouthSadGeo: new SG(sadShape, 10) as THREE.BufferGeometry,
  };
}

/**
 * Sculpted curved layered shoulder pauldron plate (replaces oversized boxy brick!).
 * Centered symmetrically front-to-back along Z, sweeping cleanly outward over the left shoulder (-X).
 */
function createCurvedPauldronGeo(
  spanX: number,
  spanZ: number,
  archHeight: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(spanX * 0.42, -spanZ * 0.42);
  s.quadraticCurveTo(0, -spanZ * 0.56, -spanX * 0.46, -spanZ * 0.34);
  s.lineTo(-spanX * 0.56, 0);
  s.lineTo(-spanX * 0.46, spanZ * 0.34);
  s.quadraticCurveTo(0, spanZ * 0.56, spanX * 0.42, spanZ * 0.42);
  s.quadraticCurveTo(spanX * 0.52, 0, spanX * 0.42, -spanZ * 0.42);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const nx = x / Math.max(0.01, spanX * 0.55);
    const nz = z / Math.max(0.01, spanZ * 0.55);
    // Curve smoothly downward over the outer deltoid (-X) and wrap softly front-to-back (Z)
    const outerDrop = x < 0 ? Math.pow(-nx, 1.65) * archHeight : nx * nx * archHeight * 0.35;
    const fbWrap = nz * nz * archHeight * 0.55;
    p.setY(i, p.getY(i) - outerDrop - fbWrap);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered swallowtail combat coat panel (replaces hollow open cylinders) */
function createCoatTailPanelGeo(
  topW: number,
  botW: number,
  len: number,
  curveOut: number,
  notched = false,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-topW * 0.5, 0);
  s.quadraticCurveTo(-botW * 0.48, -len * 0.55, -botW * 0.5, -len);
  if (notched) {
    s.lineTo(-botW * 0.12, -len * 0.82);
    s.lineTo(0, -len * 0.92);
    s.lineTo(botW * 0.12, -len * 0.82);
  } else {
    s.lineTo(0, -len * 1.06);
  }
  s.lineTo(botW * 0.5, -len);
  s.quadraticCurveTo(botW * 0.48, -len * 0.55, topW * 0.5, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
    curveSegments: 6,
  });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const x = p.getX(i);
    const t = Math.min(1, Math.max(0, -y / len));
    const bow = (x * x) / Math.max(0.01, botW * 0.5) * 0.22;
    p.setZ(i, p.getZ(i) + t * t * curveOut - bow);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Flowing contoured scarf ribbon segment (replaces rectangular boxes) */
function createScarfRibbonGeo(
  topW: number,
  botW: number,
  len: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-topW * 0.5, 0);
  s.quadraticCurveTo(-botW * 0.54, -len * 0.5, -botW * 0.5, -len);
  s.lineTo(botW * 0.5, -len);
  s.quadraticCurveTo(botW * 0.54, -len * 0.5, topW * 0.5, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 1,
    curveSegments: 6,
  });
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, Math.max(0, -p.getY(i) / len));
    p.setZ(i, p.getZ(i) + Math.sin(t * Math.PI) * 0.018);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Split-tail scarf tip (replaces 4-sided cones) */
function createScarfTipGeo(width: number, len: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, 0);
  s.quadraticCurveTo(-width * 0.45, -len * 0.55, -width * 0.28, -len);
  s.lineTo(0, -len * 0.56);
  s.lineTo(width * 0.28, -len * 0.92);
  s.quadraticCurveTo(width * 0.45, -len * 0.48, width * 0.5, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.0025,
    bevelSize: 0.0025,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted Divided-Soul / Fractured-Heart chest emblem half */
function createDividedSoulHalfGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.003, 0.036);
  s.quadraticCurveTo(-0.028, 0.044, -0.038, 0.018);
  s.quadraticCurveTo(-0.042, -0.01, -0.004, -0.044);
  s.lineTo(-0.009, -0.012);
  s.lineTo(-0.002, 0.008);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.0035,
    bevelSize: 0.0025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.006);
  geo.computeVertexNormals();
  return geo;
}

/** Sculpted tapered anime combat boot foot (sole sits cleanly at local y = -0.08) */
function createBootFootGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.056, 0.072); // heel back (+Z after rotation)
  s.quadraticCurveTo(-0.064, -0.02, -0.052, -0.148);
  s.quadraticCurveTo(0, -0.188, 0.052, -0.148);
  s.quadraticCurveTo(0.064, -0.02, 0.056, 0.072);
  s.quadraticCurveTo(0, 0.088, -0.056, 0.072);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.068,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(Math.PI / 2);
  // Normalize so bottom of sole is at exactly y = -0.080
  geo.computeBoundingBox();
  const minY = geo.boundingBox ? geo.boundingBox.min.y : -0.08;
  geo.translate(0, -0.08 - minY, 0);
  // Taper toe height smoothly forward (-Z)
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const py = p.getY(i);
    const pz = p.getZ(i);
    if (py > -0.052 && pz < -0.04) {
      const toeT = THREE.MathUtils.clamp((-0.04 - pz) / 0.15, 0, 1);
      p.setY(i, THREE.MathUtils.lerp(py, -0.046, toeT * 0.62));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Curved metallic dorsal gauntlet armor plate */
function createGauntletPlateGeo(w: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, h * 0.56);
  s.lineTo(w * 0.5, h * 0.24);
  s.lineTo(w * 0.42, -h * 0.48);
  s.lineTo(0, -h * 0.58);
  s.lineTo(-w * 0.42, -h * 0.48);
  s.lineTo(-w * 0.5, h * 0.24);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.007);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) + (x * x) * 2.2);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Reusable Tapered Curved Crescent Ribbon with vertex-color gradient (bright cutting edge -> tapered tail) */
function createTaperedArcGeo(
  innerR: number,
  outerR: number,
  arcSpan: number,
  segments = 24,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const half = arcSpan * 0.5;
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const ang = Math.PI * 0.5 - half + u * arcSpan;
    const widthProfile =
      Math.pow(Math.sin(u * Math.PI), 0.68) * (0.35 + 0.65 * u);
    const midR = (innerR + outerR) * 0.5;
    const halfW = (outerR - innerR) * 0.5 * widthProfile;
    const rIn = Math.max(0.15, midR - halfW);
    const rOut = midR + halfW;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    // Gradient along arc (bright leading tip -> soft trailing tail) & brighter outer cutting edge
    const tailFade = 0.28 + 0.72 * Math.pow(u, 0.75);
    positions.push(ca * rIn, sa * rIn, 0);
    uvs.push(u, 0);
    colors.push(0.55 * tailFade, 0.55 * tailFade, 0.55 * tailFade);
    positions.push(ca * rOut, sa * rOut, 0);
    uvs.push(u, 1);
    colors.push(1.0 * tailFade, 1.0 * tailFade, 1.0 * tailFade);
    if (i < segments) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPressureChevronGeo(
  width: number,
  length: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, length);
  s.quadraticCurveTo(width * 0.52, length * 0.42, width * 0.55, 0);
  s.quadraticCurveTo(0, length * 0.28, -width * 0.55, 0);
  s.quadraticCurveTo(-width * 0.52, length * 0.42, 0, length);
  s.closePath();
  const geo = new (THREE as any).ShapeGeometry(s, 10) as THREE.BufferGeometry;
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const ny = Math.max(0, Math.min(1, pos.getY(i) / Math.max(0.01, length)));
    const g = 0.45 + 0.55 * ny;
    cols[i * 3] = g;
    cols[i * 3 + 1] = g;
    cols[i * 3 + 2] = g;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

export function getKaelGeometries(): KaelGeometryPack {
  if (cachedPack) return cachedPack;

  const mouths = createMouthGeometries();

  // Tear shapes calibrated cleanly to Kael's refined mature eye & cheek coordinates
  const tearPoolShape = new THREE.Shape();
  tearPoolShape.moveTo(-0.025, 0.004);
  tearPoolShape.quadraticCurveTo(0, -0.009, 0.025, 0.003);
  tearPoolShape.quadraticCurveTo(0, -0.003, -0.025, 0.004);
  tearPoolShape.closePath();
  const tearPoolGeo = new (THREE as any).ShapeGeometry(
    tearPoolShape,
    10,
  ) as THREE.BufferGeometry;

  // Delicate cheek-hugging tear sheen & fine teardrop (zero oversized floating blobs!)
  const tearDropShape = new THREE.Shape();
  tearDropShape.moveTo(0, 0.0055);
  tearDropShape.quadraticCurveTo(0.003, 0, 0.0028, -0.0028);
  tearDropShape.quadraticCurveTo(0, -0.0052, -0.0028, -0.0028);
  tearDropShape.quadraticCurveTo(-0.003, 0, 0, 0.0055);
  tearDropShape.closePath();
  const tearDropGeo = new (THREE as any).ShapeGeometry(
    tearDropShape,
    10,
  ) as THREE.BufferGeometry;

  const tearTrailShape = new THREE.Shape();
  tearTrailShape.moveTo(-0.0016, 0);
  tearTrailShape.quadraticCurveTo(-0.0024, -0.024, -0.001, -0.048);
  tearTrailShape.lineTo(0.001, -0.048);
  tearTrailShape.quadraticCurveTo(0.0024, -0.024, 0.0016, 0);
  tearTrailShape.closePath();
  const tearTrailGeo = new (THREE as any).ShapeGeometry(
    tearTrailShape,
    8,
  ) as THREE.BufferGeometry;

  // Sculpted fitted inner torso (athletic waist -> broad chest -> trim shoulders)
  const innerTorsoGeo = createLatheGeo(
    [
      [0.118, 0.0],
      [0.106, 0.11],
      [0.132, 0.24],
      [0.156, 0.36],
      [0.144, 0.435],
      [0.062, 0.465],
    ],
    18,
  );
  innerTorsoGeo.scale(1.14, 1.0, 0.78);

  // Sculpted open-front FRACTURED VANGUARD combat coat shell (wraps around sides & back, clean V-opening in front)
  const coatShellGeo = createLatheGeo(
    [
      [0.148, -0.02],
      [0.128, 0.11],
      [0.154, 0.24],
      [0.178, 0.37],
      [0.168, 0.44],
      [0.122, 0.465],
    ],
    18,
    -Math.PI * 0.78,
    Math.PI * 1.56,
  );
  coatShellGeo.scale(1.16, 1.0, 0.84);

  // Tailored notched coat lapel
  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(0, 0);
  lapelShape.lineTo(0.052, 0.02);
  lapelShape.lineTo(0.068, 0.25);
  lapelShape.lineTo(0.018, 0.31);
  lapelShape.lineTo(-0.012, 0.18);
  lapelShape.closePath();
  const coatLapelGeo = new THREE.ExtrudeGeometry(lapelShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });

  // Elegant flared standing high collar (open front V so chin & jaw stay unobstructed!)
  const highCollarGeo = createLatheGeo(
    [
      [0.112, 0.0],
      [0.122, 0.06],
      [0.142, 0.135],
      [0.148, 0.16],
    ],
    18,
    -Math.PI * 0.74,
    Math.PI * 1.48,
  );
  highCollarGeo.scale(1.06, 1.0, 0.96);

  // Sculpted hip sash drape
  const waistSashGeo = createCoatTailPanelGeo(0.11, 0.15, 0.34, 0.04, true);

  // Sculpted tapered boot shaft (ankle cuff -> muscular calf flare -> knee lip)
  const bootShaftGeo = createLatheGeo(
    [
      [0.058, -0.31],
      [0.054, -0.24],
      [0.068, -0.11],
      [0.074, -0.02],
      [0.078, 0.01],
    ],
    14,
  );

  // Sculpted curved knee armor guard
  const kneeGuardGeo = createGauntletPlateGeo(0.098, 0.094);

  // Sculpted curved Fracture Gauntlet vambrace (sleek tapered armored forearm shell)
  const gauntletVambraceGeo = createLatheGeo(
    [
      [0.052, -0.225],
      [0.062, -0.17],
      [0.072, -0.08],
      [0.064, -0.01],
    ],
    12,
  );
  gauntletVambraceGeo.scale(1.04, 1.0, 0.94);

  // Sculpted Fracture Gauntlet knuckle crest
  const gauntletKnuckleGeo = createGauntletPlateGeo(0.094, 0.058);

  // Hair base cap hugging the mature cranium
  const hairScalpGeo = new THREE.SphereGeometry(
    0.152,
    24,
    16,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.46,
  );
  hairScalpGeo.scale(0.91, 1.02, 0.98);

  // Weapons — Echo Katana Dual-Form & Convergence Signature Sculpted Geometries
  // Anchor: y = 0 sits directly above the guard/tsuba so grip alignment is rock-solid across all forms!
  const katanaShape = new THREE.Shape();
  katanaShape.moveTo(0, 0);
  katanaShape.lineTo(0.052, 0);
  katanaShape.quadraticCurveTo(0.072, 0.72, 0.016, 1.32);
  katanaShape.lineTo(0, 1.4);
  katanaShape.quadraticCurveTo(0.024, 0.7, 0, 0);
  const katanaBladeGeo = new THREE.ExtrudeGeometry(katanaShape, {
    depth: 0.02,
    bevelEnabled: false,
  });
  katanaBladeGeo.center();

  // 1. CRIMSON WRATH (Rage Form — Broad Beveled Obsidian Supernatural Greatsword)
  const wrathShape = new THREE.Shape();
  wrathShape.moveTo(-0.044, 0);
  wrathShape.lineTo(0.044, 0);
  wrathShape.lineTo(0.064, 0.16);
  wrathShape.lineTo(0.056, 0.24);
  wrathShape.lineTo(0.088, 0.42);
  wrathShape.lineTo(0.082, 1.06);
  wrathShape.lineTo(0.054, 1.34);
  wrathShape.lineTo(0.0, 1.58);
  wrathShape.lineTo(-0.054, 1.34);
  wrathShape.lineTo(-0.076, 1.06);
  wrathShape.lineTo(-0.082, 0.42);
  wrathShape.lineTo(-0.052, 0.24);
  wrathShape.lineTo(-0.06, 0.16);
  wrathShape.closePath();
  const wrathBladeGeo = new THREE.ExtrudeGeometry(wrathShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  wrathBladeGeo.translate(0, 0, -0.011);
  wrathBladeGeo.computeVertexNormals();

  // Layered dark obsidian spine ridge along Crimson Wrath
  const wrathSpineShape = new THREE.Shape();
  wrathSpineShape.moveTo(-0.022, 0.03);
  wrathSpineShape.lineTo(0.022, 0.03);
  wrathSpineShape.lineTo(0.036, 0.46);
  wrathSpineShape.lineTo(0.024, 1.24);
  wrathSpineShape.lineTo(0, 1.44);
  wrathSpineShape.lineTo(-0.024, 1.24);
  wrathSpineShape.lineTo(-0.036, 0.46);
  wrathSpineShape.closePath();
  const wrathSpineGeo = new THREE.ExtrudeGeometry(wrathSpineShape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 1,
  });
  wrathSpineGeo.translate(0, 0, -0.017);
  wrathSpineGeo.computeVertexNormals();

  // Glowing crimson fracture pattern channel inlaid along Crimson Wrath
  const wrathFracShape = new THREE.Shape();
  wrathFracShape.moveTo(-0.009, 0.09);
  wrathFracShape.lineTo(0.009, 0.09);
  wrathFracShape.lineTo(0.022, 0.44);
  wrathFracShape.lineTo(0.008, 0.72);
  wrathFracShape.lineTo(0.022, 0.98);
  wrathFracShape.lineTo(0.006, 1.38);
  wrathFracShape.lineTo(-0.006, 1.38);
  wrathFracShape.lineTo(-0.022, 0.98);
  wrathFracShape.lineTo(-0.008, 0.72);
  wrathFracShape.lineTo(-0.022, 0.44);
  wrathFracShape.closePath();
  const wrathFractureGeo = new THREE.ExtrudeGeometry(wrathFracShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  wrathFractureGeo.translate(0, 0, -0.02);

  // Ornamental antique-gold swept crossguard for Crimson Wrath
  const wrathGuardShape = new THREE.Shape();
  wrathGuardShape.moveTo(-0.19, 0.048);
  wrathGuardShape.quadraticCurveTo(-0.11, 0.01, -0.045, 0.03);
  wrathGuardShape.lineTo(0, 0.058);
  wrathGuardShape.lineTo(0.045, 0.03);
  wrathGuardShape.quadraticCurveTo(0.11, 0.01, 0.19, 0.048);
  wrathGuardShape.lineTo(0.15, -0.022);
  wrathGuardShape.quadraticCurveTo(0.075, -0.032, 0, -0.038);
  wrathGuardShape.quadraticCurveTo(-0.075, -0.032, -0.15, -0.022);
  wrathGuardShape.closePath();
  const wrathCrossguardGeo = new THREE.ExtrudeGeometry(wrathGuardShape, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  wrathCrossguardGeo.translate(0, 0, -0.023);
  wrathCrossguardGeo.computeVertexNormals();

  // 2. SILENT MERCY (Sorrow Form — Gracefully Curved Supernatural Katana + Matching Sheath)
  const mercyShape = new THREE.Shape();
  mercyShape.moveTo(-0.02, 0);
  mercyShape.lineTo(0.024, 0);
  mercyShape.quadraticCurveTo(0.056, 0.66, 0.014, 1.24);
  mercyShape.lineTo(-0.024, 1.38);
  mercyShape.quadraticCurveTo(0.018, 0.68, -0.02, 0);
  mercyShape.closePath();
  const mercyBladeGeo = new THREE.ExtrudeGeometry(mercyShape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 16,
  });
  mercyBladeGeo.translate(0, 0, -0.006);
  mercyBladeGeo.computeVertexNormals();

  // Flowing cyan resonance engraving along Silent Mercy's curved hamon
  const mercyEngShape = new THREE.Shape();
  mercyEngShape.moveTo(-0.004, 0.08);
  mercyEngShape.quadraticCurveTo(0.036, 0.66, -0.002, 1.24);
  mercyEngShape.lineTo(-0.014, 1.3);
  mercyEngShape.quadraticCurveTo(0.024, 0.66, -0.012, 0.08);
  mercyEngShape.closePath();
  const mercyEngravingGeo = new THREE.ExtrudeGeometry(mercyEngShape, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 16,
  });
  mercyEngravingGeo.translate(0, 0, -0.011);

  // Celestial circular tsuba guard for Silent Mercy
  const mercyTsubaShape = new THREE.Shape();
  mercyTsubaShape.absarc(0, 0, 0.074, 0, Math.PI * 2, false);
  const tsubaHole1 = new THREE.Path();
  tsubaHole1.absarc(-0.038, 0, 0.015, 0, Math.PI * 2, true);
  const tsubaHole2 = new THREE.Path();
  tsubaHole2.absarc(0.038, 0, 0.015, 0, Math.PI * 2, true);
  const tsubaHole3 = new THREE.Path();
  tsubaHole3.absarc(0, 0.038, 0.014, 0, Math.PI * 2, true);
  const tsubaHole4 = new THREE.Path();
  tsubaHole4.absarc(0, -0.038, 0.014, 0, Math.PI * 2, true);
  mercyTsubaShape.holes.push(tsubaHole1, tsubaHole2, tsubaHole3, tsubaHole4);
  const mercyTsubaGeo = new THREE.ExtrudeGeometry(mercyTsubaShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 18,
  });
  mercyTsubaGeo.rotateX(Math.PI / 2);
  mercyTsubaGeo.translate(0, 0.008, 0);
  mercyTsubaGeo.computeVertexNormals();

  // Matching curved midnight-blue lacquered sheath (saya) for Silent Mercy
  const sheathShape = new THREE.Shape();
  sheathShape.moveTo(-0.028, 0);
  sheathShape.lineTo(0.032, 0);
  sheathShape.quadraticCurveTo(0.068, 0.68, 0.018, 1.36);
  sheathShape.lineTo(-0.026, 1.38);
  sheathShape.quadraticCurveTo(0.016, 0.68, -0.028, 0);
  sheathShape.closePath();
  const mercySheathGeo = new THREE.ExtrudeGeometry(sheathShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
    curveSegments: 14,
  });
  mercySheathGeo.translate(0, 0, -0.014);
  mercySheathGeo.computeVertexNormals();

  // 3. HARMONY — THE UNBROKEN SOUL (Convergence Ultimate Form)
  const harmonyShape = new THREE.Shape();
  harmonyShape.moveTo(-0.036, 0);
  harmonyShape.lineTo(0.036, 0);
  harmonyShape.lineTo(0.056, 0.22);
  harmonyShape.quadraticCurveTo(0.078, 0.72, 0.044, 1.28);
  harmonyShape.lineTo(0, 1.54);
  harmonyShape.lineTo(-0.044, 1.28);
  harmonyShape.quadraticCurveTo(-0.078, 0.72, -0.056, 0.22);
  harmonyShape.closePath();
  const harmonyBladeGeo = new THREE.ExtrudeGeometry(harmonyShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 14,
  });
  harmonyBladeGeo.translate(0, 0, -0.009);
  harmonyBladeGeo.computeVertexNormals();

  const harmVeinL = new THREE.Shape();
  harmVeinL.moveTo(-0.016, 0.08);
  harmVeinL.quadraticCurveTo(-0.036, 0.66, -0.012, 1.28);
  harmVeinL.lineTo(-0.004, 1.34);
  harmVeinL.quadraticCurveTo(-0.024, 0.66, -0.006, 0.08);
  harmVeinL.closePath();
  const harmonyVeinLeftGeo = new THREE.ExtrudeGeometry(harmVeinL, {
    depth: 0.034,
    bevelEnabled: false,
    curveSegments: 12,
  });
  harmonyVeinLeftGeo.translate(0, 0, -0.017);

  const harmVeinR = new THREE.Shape();
  harmVeinR.moveTo(0.006, 0.08);
  harmVeinR.quadraticCurveTo(0.024, 0.66, 0.004, 1.34);
  harmVeinR.lineTo(0.012, 1.28);
  harmVeinR.quadraticCurveTo(0.036, 0.66, 0.016, 0.08);
  harmVeinR.closePath();
  const harmonyVeinRightGeo = new THREE.ExtrudeGeometry(harmVeinR, {
    depth: 0.034,
    bevelEnabled: false,
    curveSegments: 12,
  });
  harmonyVeinRightGeo.translate(0, 0, -0.017);

  const harmGuardShape = new THREE.Shape();
  harmGuardShape.moveTo(-0.17, 0.036);
  harmGuardShape.quadraticCurveTo(-0.09, 0.008, -0.04, 0.046);
  harmGuardShape.lineTo(0, 0.068);
  harmGuardShape.lineTo(0.04, 0.046);
  harmGuardShape.quadraticCurveTo(0.09, 0.008, 0.17, 0.036);
  harmGuardShape.lineTo(0.13, -0.024);
  harmGuardShape.quadraticCurveTo(0.065, -0.036, 0, -0.046);
  harmGuardShape.quadraticCurveTo(-0.065, -0.036, -0.13, -0.024);
  harmGuardShape.closePath();
  const harmonyCrossguardGeo = new THREE.ExtrudeGeometry(harmGuardShape, {
    depth: 0.038,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  harmonyCrossguardGeo.translate(0, 0, -0.019);
  harmonyCrossguardGeo.computeVertexNormals();

  const scytheShape = new THREE.Shape();
  scytheShape.moveTo(0, 0);
  scytheShape.quadraticCurveTo(-0.34, 0.24, -0.78, -0.06);
  scytheShape.quadraticCurveTo(-0.98, -0.22, -1.04, -0.44);
  scytheShape.quadraticCurveTo(-0.74, -0.14, -0.32, -0.04);
  scytheShape.quadraticCurveTo(-0.1, -0.02, 0, -0.12);
  scytheShape.closePath();
  const scytheBladeGeo = new THREE.ExtrudeGeometry(scytheShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });

  const bowShape = new THREE.Shape();
  bowShape.moveTo(-0.02, 0.62);
  bowShape.quadraticCurveTo(-0.16, 0.36, -0.12, 0.14);
  bowShape.quadraticCurveTo(-0.06, 0.0, -0.12, -0.14);
  bowShape.quadraticCurveTo(-0.16, -0.36, -0.02, -0.62);
  bowShape.lineTo(0.035, -0.58);
  bowShape.quadraticCurveTo(-0.095, -0.34, -0.06, -0.12);
  bowShape.quadraticCurveTo(-0.01, 0.0, -0.06, 0.12);
  bowShape.quadraticCurveTo(-0.095, 0.34, 0.035, 0.58);
  bowShape.closePath();
  const bowLimbGeo = new THREE.ExtrudeGeometry(bowShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 14,
  });
  bowLimbGeo.center();

  // Divided-soul outer filigree diamond frame
  const emblemFrameShape = new THREE.Shape();
  emblemFrameShape.moveTo(0, 0.056);
  emblemFrameShape.lineTo(0.048, 0.008);
  emblemFrameShape.lineTo(0, -0.058);
  emblemFrameShape.lineTo(-0.048, 0.008);
  emblemFrameShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0, 0.042);
  hole.lineTo(0.035, 0.008);
  hole.lineTo(0, -0.044);
  hole.lineTo(-0.035, 0.008);
  hole.closePath();
  emblemFrameShape.holes.push(hole);
  const chestEmblemFrameGeo = new THREE.ExtrudeGeometry(emblemFrameShape, {
    depth: 0.01,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.002,
    bevelSegments: 1,
  });
  chestEmblemFrameGeo.translate(0, 0, -0.005);

  const headGeo = createRefinedAnimeHeadGeo();
  const noseGeo = createAnimeNoseGeo();
  const earGeo = createAnimeEarGeo();
  const headCompositeGeo = mergeBufferGeometries([
    {geo: headGeo},
    {geo: earGeo, pos: [-0.128, -0.012, 0.004], rot: [0, -0.35, -0.08], scale: [-1, 1, 1]},
    {geo: earGeo, pos: [0.128, -0.012, 0.004], rot: [0, 0.35, 0.08]},
    {geo: noseGeo, pos: [0, -0.032, -0.129]},
  ]);

  const catchBig = new THREE.CircleGeometry(0.0046, 8);
  const catchSmall = new THREE.CircleGeometry(0.0024, 8);
  const eyeCatchlightsLeftGeo = mergeBufferGeometries([
    {geo: catchBig, pos: [0.008, 0.0068, -0.0032], rot: [0, Math.PI, 0]},
    {geo: catchSmall, pos: [-0.0045, -0.0068, -0.0032], rot: [0, Math.PI, 0]},
  ]);
  const eyeCatchlightsRightGeo = mergeBufferGeometries([
    {geo: catchBig, pos: [0.0045, 0.0068, -0.0032], rot: [0, Math.PI, 0]},
    {geo: catchSmall, pos: [-0.007, -0.0068, -0.0032], rot: [0, Math.PI, 0]},
  ]);
  catchBig.dispose();
  catchSmall.dispose();

  const strandFrontSweep = createSculptedHairStrandGeo(0.118, 0.044, 0.02, -0.022, 0.024, 9);
  const strandFrontFine = createSculptedHairStrandGeo(0.105, 0.026, 0.016, -0.018, -0.014, 8);
  const strandAsymFrame = createSculptedHairStrandGeo(0.165, 0.042, 0.02, -0.02, 0.028, 10);
  const strandSideLock = createSculptedHairStrandGeo(0.245, 0.046, 0.022, 0.018, -0.012, 10);
  const strandCrownSwept = createSculptedHairStrandGeo(0.21, 0.062, 0.026, 0.072, 0.014, 10);
  const strandBackLayer = createSculptedHairStrandGeo(0.265, 0.078, 0.028, 0.064, 0, 10);
  const strandNapeFeather = createSculptedHairStrandGeo(0.18, 0.054, 0.022, 0.048, 0.01, 8);

  const hairFrameMergedGeo = mergeBufferGeometries([
    {geo: hairScalpGeo, pos: [0, 0.018, 0.008]},
    {geo: strandFrontSweep, pos: [-0.042, 0.136, -0.118], rot: [-0.08, 0.16, 0.22]},
    {geo: strandFrontFine, pos: [-0.008, 0.138, -0.125], rot: [-0.06, 0.04, 0.08]},
    {geo: strandFrontSweep, pos: [0.042, 0.135, -0.118], rot: [-0.08, -0.22, -0.28], scale: [-1, 1, 1]},
    {geo: strandFrontFine, pos: [0.072, 0.128, -0.108], rot: [-0.06, -0.4, -0.24], scale: [-1, 1, 1]},
    {geo: strandAsymFrame, pos: [0.094, 0.116, -0.092], rot: [-0.02, -0.56, -0.18], scale: [-0.9, 0.92, 0.95]},
    {geo: strandSideLock, pos: [-0.114, 0.092, -0.04], rot: [0.04, 1.05, 0.1]},
    {geo: strandSideLock, pos: [-0.12, 0.078, 0.022], rot: [0.08, 1.48, 0.08], scale: [0.88, 0.92, 0.9]},
    {geo: strandSideLock, pos: [0.114, 0.092, -0.04], rot: [0.04, -1.05, -0.1], scale: [-1, 1, 1]},
    {geo: strandSideLock, pos: [0.12, 0.078, 0.022], rot: [0.08, -1.48, -0.08], scale: [-0.88, 0.92, 0.9]},
  ]);
  const hairCrownMergedGeo = mergeBufferGeometries([
    {geo: strandCrownSwept, pos: [-0.032, 0.156, 0.012], rot: [-1.34, 0.14, 0.12]},
    {geo: strandCrownSwept, pos: [0.038, 0.154, 0.016], rot: [-1.38, -0.16, -0.14], scale: [-0.96, 1.0, 1.0]},
    {geo: strandCrownSwept, pos: [-0.084, 0.138, 0.038], rot: [-1.24, 0.38, 0.22], scale: [0.92, 0.95, 0.95]},
    {geo: strandCrownSwept, pos: [0.084, 0.138, 0.038], rot: [-1.24, -0.38, -0.22], scale: [-0.92, 0.95, 0.95]},
  ]);
  const hairBackMergedGeo = mergeBufferGeometries([
    {geo: strandBackLayer, pos: [0, 0.105, 0.122], rot: [-0.22, 0, 0]},
    {geo: strandBackLayer, pos: [-0.068, 0.098, 0.11], rot: [-0.24, -0.34, 0.12], scale: [0.92, 0.96, 0.95]},
    {geo: strandBackLayer, pos: [0.068, 0.098, 0.11], rot: [-0.24, 0.34, -0.12], scale: [-0.92, 0.96, 0.95]},
    {geo: strandNapeFeather, pos: [-0.042, 0.014, 0.126], rot: [-0.28, -0.22, 0.14]},
    {geo: strandNapeFeather, pos: [0.042, 0.014, 0.126], rot: [-0.28, 0.22, -0.14], scale: [-1, 1, 1]},
  ]);

  const pauldronUpperGeo = createCurvedPauldronGeo(0.165, 0.145, 0.046);
  const pauldronLowerGeo = createCurvedPauldronGeo(0.15, 0.125, 0.042);
  const pauldronArmorMergedGeo = mergeBufferGeometries([
    {geo: pauldronUpperGeo},
    {geo: pauldronLowerGeo, pos: [-0.026, -0.048, 0.004], rot: [0, 0, 0.14]},
  ]);

  const coatBodyMergedGeo = mergeBufferGeometries([
    {geo: coatShellGeo},
    {geo: highCollarGeo, pos: [0, 0.405, 0.012]},
  ]);
  const lapelMergedGeo = mergeBufferGeometries([
    {geo: coatLapelGeo, pos: [-0.088, 0.135, -0.132], rot: [0.06, 0.22, -0.14]},
    {geo: coatLapelGeo, pos: [0.088, 0.135, -0.132], rot: [0.06, -0.22, 0.14], scale: [-1, 1, 1]},
    {geo: highCollarGeo, pos: [0, 0.408, 0.01], scale: [0.96, 0.96, 0.96]},
  ]);

  const belt1Geo = new THREE.TorusGeometry(0.142, 0.017, 8, 20);
  const belt2Geo = new THREE.TorusGeometry(0.148, 0.015, 8, 20);
  const harnessStrapGeo = new THREE.BoxGeometry(0.056, 0.02, 0.15);
  const torsoLeatherMergedGeo = mergeBufferGeometries([
    {geo: belt1Geo, pos: [0, 0.048, 0], rot: [0.08, 0, 0.06], scale: [1.14, 1, 0.84]},
    {geo: belt2Geo, pos: [0, 0.01, 0], rot: [-0.06, 0, -0.09], scale: [1.16, 1, 0.86]},
    {geo: harnessStrapGeo, pos: [0.165, 0.425, 0], rot: [0, 0, -0.18]},
  ]);
  belt1Geo.dispose();
  belt2Geo.dispose();
  harnessStrapGeo.dispose();

  const claspBoxGeo = new THREE.BoxGeometry(0.022, 0.01, 0.01);
  const buckleBoxGeo = new THREE.BoxGeometry(0.05, 0.036, 0.018);
  const studOctaGeo = new THREE.OctahedronGeometry(0.016, 0);
  const pendantOctaGeo = new THREE.OctahedronGeometry(0.015, 0);
  const torsoMetalTrimMergedGeo = mergeBufferGeometries([
    {geo: claspBoxGeo, pos: [-0.068, 0.17, -0.134]},
    {geo: claspBoxGeo, pos: [0.068, 0.17, -0.134]},
    {geo: claspBoxGeo, pos: [-0.068, 0.26, -0.134]},
    {geo: claspBoxGeo, pos: [0.068, 0.26, -0.134]},
    {geo: claspBoxGeo, pos: [-0.068, 0.35, -0.134]},
    {geo: claspBoxGeo, pos: [0.068, 0.35, -0.134]},
    {geo: buckleBoxGeo, pos: [0.025, 0.036, -0.134]},
    {geo: studOctaGeo, pos: [0.15, 0.425, -0.072]},
    {geo: pendantOctaGeo, pos: [-0.058, 0.39, -0.132], rot: [0, 0, Math.PI / 4]},
    {geo: chestEmblemFrameGeo, pos: [0, 0.305, -0.138]},
  ]);
  claspBoxGeo.dispose();
  buckleBoxGeo.dispose();
  studOctaGeo.dispose();
  pendantOctaGeo.dispose();

  const bootRing1 = new THREE.TorusGeometry(0.076, 0.009, 6, 14);
  const bootRing2 = new THREE.TorusGeometry(0.059, 0.008, 6, 12);
  const bootBuckle = new THREE.BoxGeometry(0.024, 0.022, 0.016);
  const bootTrimMergedGeo = mergeBufferGeometries([
    {geo: bootRing1, pos: [0, -0.045, 0]},
    {geo: bootRing2, pos: [0, -0.22, 0]},
    {geo: bootBuckle, pos: [-0.048, -0.045, -0.052]},
  ]);
  bootRing1.dispose();
  bootRing2.dispose();
  bootBuckle.dispose();

  const bracerRing1 = new THREE.TorusGeometry(0.048, 0.007, 6, 12);
  const bracerRing2 = new THREE.TorusGeometry(0.044, 0.006, 6, 12);
  const bracerTrimMergedGeo = mergeBufferGeometries([
    {geo: bracerRing1, pos: [0, -0.11, 0]},
    {geo: bracerRing2, pos: [0, -0.2, 0]},
  ]);
  bracerRing1.dispose();
  bracerRing2.dispose();

  const gauntletPlateGeo = createGauntletPlateGeo(0.076, 0.135);
  const gauntletArmorMergedGeo = mergeBufferGeometries([
    {geo: gauntletVambraceGeo},
    {geo: gauntletPlateGeo, pos: [0.018, -0.115, -0.058], rot: [0.04, -0.28, 0]},
  ]);

  const gRing1 = new THREE.TorusGeometry(0.068, 0.008, 6, 16);
  const gRing2 = new THREE.TorusGeometry(0.058, 0.009, 6, 16);
  const gBezel = new THREE.TorusGeometry(0.031, 0.005, 6, 12);
  const gauntletTrimMergedGeo = mergeBufferGeometries([
    {geo: gRing1, pos: [0, -0.032, 0]},
    {geo: gRing2, pos: [0, -0.205, 0]},
    {geo: gBezel, pos: [0.022, -0.115, -0.068], rot: [0.04, -0.28, 0]},
  ]);
  gRing1.dispose();
  gRing2.dispose();
  gBezel.dispose();

  const kBar = new THREE.BoxGeometry(0.078, 0.014, 0.012);
  const kSpike = new THREE.ConeGeometry(0.009, 0.024, 4);
  const knuckleTrimMergedGeo = mergeBufferGeometries([
    {geo: kBar, pos: [0, -0.018, -0.048]},
    {geo: kSpike, pos: [-0.024, -0.032, -0.048], rot: [-Math.PI / 2, 0, 0]},
    {geo: kSpike, pos: [0, -0.032, -0.048], rot: [-Math.PI / 2, 0, 0]},
    {geo: kSpike, pos: [0.024, -0.032, -0.048], rot: [-Math.PI / 2, 0, 0]},
  ]);
  kBar.dispose();
  kSpike.dispose();

  // Consolidated Weapon Hardware Geometries
  const wGripRing = new THREE.TorusGeometry(0.026, 0.005, 6, 12);
  const wPommel = new THREE.ConeGeometry(0.036, 0.09, 4);
  const wrathGoldMergedGeo = mergeBufferGeometries([
    {geo: wGripRing, pos: [0, -0.09, 0]},
    {geo: wGripRing, pos: [0, -0.18, 0]},
    {geo: wGripRing, pos: [0, -0.27, 0]},
    {geo: wPommel, pos: [0, -0.42, 0], rot: [Math.PI, 0, 0]},
    {geo: wrathCrossguardGeo, pos: [0, 0.02, 0]},
  ]);
  wGripRing.dispose();
  wPommel.dispose();

  const shardOcta = new THREE.OctahedronGeometry(0.028, 0);
  const wrathRank3ShardsGeo = mergeBufferGeometries([
    {geo: shardOcta, pos: [0.14, 0, 0], rot: [0, 0, Math.PI / 4]},
    {geo: shardOcta, pos: [-0.14, 0, 0], rot: [0, 0, Math.PI / 4]},
  ]);
  shardOcta.dispose();

  const moteOcta = new THREE.OctahedronGeometry(0.022, 0);
  const mercyRank3MotesGeo = mergeBufferGeometries([
    {geo: moteOcta, pos: [0.1, 0, 0]},
    {geo: moteOcta, pos: [-0.1, 0, 0]},
  ]);
  moteOcta.dispose();

  const scyPom = new THREE.ConeGeometry(0.042, 0.18, 6);
  const scyCol = new THREE.CylinderGeometry(0.056, 0.044, 0.14, 8);
  const scytheGoldMergedGeo = mergeBufferGeometries([
    {geo: scyPom, pos: [0, -0.68, 0], rot: [Math.PI, 0, 0]},
    {geo: scyCol, pos: [0, 1.24, 0]},
  ]);
  scyPom.dispose();
  scyCol.dispose();

  const hCheek = new THREE.BoxGeometry(0.25, 0.27, 0.22);
  const hBridge = new THREE.BoxGeometry(0.13, 0.048, 0.44);
  const hammerHeadMergedGeo = mergeBufferGeometries([
    {geo: hCheek, pos: [0, 0, -0.24]},
    {geo: hCheek, pos: [0, 0, 0.24]},
    {geo: hBridge, pos: [0, 0.125, 0]},
    {geo: hBridge, pos: [0, -0.125, 0]},
  ]);
  hCheek.dispose();
  hBridge.dispose();

  const hPom = new THREE.OctahedronGeometry(0.054, 0);
  const hCol = new THREE.CylinderGeometry(0.056, 0.042, 0.14, 8);
  const hCap = new THREE.BoxGeometry(0.28, 0.3, 0.044);
  const hammerGoldMergedGeo = mergeBufferGeometries([
    {geo: hPom, pos: [0, -0.52, 0]},
    {geo: hCol, pos: [0, 0.88, 0]},
    {geo: hCap, pos: [0, 1.08, -0.36]},
    {geo: hCap, pos: [0, 1.08, 0.36]},
  ]);
  hPom.dispose();
  hCol.dispose();
  hCap.dispose();

  const tPom = new THREE.OctahedronGeometry(0.03, 0);
  const tGuard = new THREE.BoxGeometry(0.13, 0.022, 0.044);
  const twinGoldMergedGeo = mergeBufferGeometries([
    {geo: tPom, pos: [0, -0.22, 0]},
    {geo: tGuard, pos: [0, 0.02, 0]},
  ]);
  tPom.dispose();
  tGuard.dispose();

  const bTip = new THREE.OctahedronGeometry(0.042, 0);
  const bGrip = new THREE.OctahedronGeometry(0.048, 0);
  const bowGoldMergedGeo = mergeBufferGeometries([
    {geo: bTip, pos: [0, 0.11, -0.58]},
    {geo: bTip, pos: [0, 0.11, 0.58]},
    {geo: bGrip, pos: [0, -0.055, 0], rot: [0, 0, Math.PI / 4]},
  ]);
  bTip.dispose();
  bGrip.dispose();

  cachedPack = {
    headGeo,
    headCompositeGeo,
    noseGeo,
    earGeo,
    eyeScleraGeo: createAlmondEyeGeo(0.06, 0.038),
    eyeCatchlightsLeftGeo,
    eyeCatchlightsRightGeo,
    eyelidTopGeo: createTopPivotedLidGeo(0.062, 0.038),
    eyelidBotGeo: createBottomPivotedLidGeo(0.058, 0.025),
    eyelidCreaseGeo: createEyelidCreaseGeo(0.062, 0.038),
    upperLashGeo: createUpperLashGeo(0.064, 0.04),
    lowerLashGeo: createLowerLashGeo(0.058, 0.038),
    browGeo: createBrowGeo(0.06),
    browShadowGeo: createBrowShadowGeo(0.056),
    ...mouths,
    tearPoolGeo,
    tearDropGeo,
    tearTrailGeo,

    hairScalpGeo,
    hairFrameMergedGeo,
    hairCrownMergedGeo,
    hairBackMergedGeo,
    strandFrontSweep,
    strandFrontFine,
    strandAsymFrame,
    strandSideLock,
    strandCrownSwept,
    strandBackLayer,
    strandNapeFeather,

    innerTorsoGeo,
    coatShellGeo,
    coatBodyMergedGeo,
    coatLapelGeo,
    lapelMergedGeo,
    torsoLeatherMergedGeo,
    torsoMetalTrimMergedGeo,
    highCollarGeo,
    coatTailSideGeo: createCoatTailPanelGeo(0.135, 0.19, 0.44, 0.055, false),
    coatTailBackGeo: createCoatTailPanelGeo(0.2, 0.28, 0.5, 0.072, true),
    waistSashGeo,
    scarfRibbonGeo: createScarfRibbonGeo(0.105, 0.092, 0.24),
    scarfTipGeo: createScarfTipGeo(0.092, 0.18),
    pauldronUpperGeo,
    pauldronLowerGeo,
    pauldronArmorMergedGeo,
    chestEmblemHalfGeo: createDividedSoulHalfGeo(),
    chestEmblemFrameGeo,

    bootShaftGeo,
    bootTrimMergedGeo,
    bootFootGeo: createBootFootGeo(),
    kneeGuardGeo,
    bracerTrimMergedGeo,
    gauntletVambraceGeo,
    gauntletPlateGeo,
    gauntletArmorMergedGeo,
    gauntletTrimMergedGeo,
    gauntletKnuckleGeo,
    knuckleTrimMergedGeo,

    katanaBladeGeo,
    wrathBladeGeo,
    wrathSpineGeo,
    wrathFractureGeo,
    wrathCrossguardGeo,
    wrathGoldMergedGeo,
    wrathRank3ShardsGeo,
    mercyBladeGeo,
    mercyEngravingGeo,
    mercyTsubaGeo,
    mercySheathGeo,
    mercyRank3MotesGeo,
    harmonyBladeGeo,
    harmonyVeinLeftGeo,
    harmonyVeinRightGeo,
    harmonyCrossguardGeo,
    twinGoldMergedGeo,
    scytheBladeGeo,
    scytheGoldMergedGeo,
    hammerHeadMergedGeo,
    hammerGoldMergedGeo,
    bowLimbGeo,
    bowGoldMergedGeo,
    katanaTrailGeo: createTaperedArcGeo(1.18, 1.72, 2.25, 24),
    twinTrailGeo: createTaperedArcGeo(0.88, 1.44, 1.85, 20),
    scytheTrailGeo: createTaperedArcGeo(1.05, 2.22, 3.05, 28),
    hammerTrailGeo: createTaperedArcGeo(0.75, 2.02, 2.55, 24),
    gauntletPressureGeo: createPressureChevronGeo(1.25, 1.48),
    bowStreakGeo: createPressureChevronGeo(0.32, 2.35),
  };

  return cachedPack;
}
