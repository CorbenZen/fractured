import * as THREE from 'three';

/**
 * Shared cached procedural geometries & hand-painted CanvasTextures for FRACTURED Echoes
 * and The Shattered Seraph (Project Overdrive — Part 3).
 * Built once and reused across all creature instances with zero per-frame allocation.
 */

export interface CreatureGeoPack {
  hollowTorso: THREE.BufferGeometry;
  hollowMask: THREE.BufferGeometry;
  hollowSkirtPanel: THREE.BufferGeometry;
  curvedHorn: THREE.BufferGeometry;
  spiritRibbon: THREE.BufferGeometry;
  wraithMantle: THREE.BufferGeometry;
  wraithMask: THREE.BufferGeometry;
  bloomStem: THREE.BufferGeometry;
  bloomPetal: THREE.BufferGeometry;
  bloomLeafLimb: THREE.BufferGeometry;
  sentinelTorso: THREE.BufferGeometry;
  sentinelHelm: THREE.BufferGeometry;
  sentinelShield: THREE.BufferGeometry;
  curvedPauldron: THREE.BufferGeometry;
  armoredLimb: THREE.BufferGeometry;
  lamentRobe: THREE.BufferGeometry;
  mimicChestHalf: THREE.BufferGeometry;
  seraphTorso: THREE.BufferGeometry;
  seraphWingBlade: THREE.BufferGeometry;
  seraphPauldron: THREE.BufferGeometry;
  seraphCrown: THREE.BufferGeometry;
  seraphGreatsword: THREE.BufferGeometry;
  houndTorso: THREE.BufferGeometry;
  houndHead: THREE.BufferGeometry;
  houndEar: THREE.BufferGeometry;
  houndShoulderArmor: THREE.BufferGeometry;
  houndLimbSeg: THREE.BufferGeometry;
  ravagerBlade: THREE.BufferGeometry;
  // Phase 3 Supernatural Creature Geometries
  foxTorso: THREE.BufferGeometry;
  foxHead: THREE.BufferGeometry;
  foxEar: THREE.BufferGeometry;
  foxTailPlume: THREE.BufferGeometry;
  scarabShell: THREE.BufferGeometry;
  scarabThorax: THREE.BufferGeometry;
  scarabLeg: THREE.BufferGeometry;
  weaverBell: THREE.BufferGeometry;
  weaverTendril: THREE.BufferGeometry;
  thornTorso: THREE.BufferGeometry;
  thornCanopy: THREE.BufferGeometry;
  thornLimb: THREE.BufferGeometry;
  serpentHead: THREE.BufferGeometry;
  serpentSeg: THREE.BufferGeometry;
  serpentFin: THREE.BufferGeometry;
  // Genuine Simplified Distant LOD Geometries (Phase 2 APEX II)
  lodHumanoidBody: THREE.BufferGeometry;
  lodHumanoidHead: THREE.BufferGeometry;
  lodQuadBody: THREE.BufferGeometry;
  lodFlierBody: THREE.BufferGeometry;
}

export interface CreatureTexturePack {
  porcelainMask: THREE.CanvasTexture;
  wraithMaskTex: THREE.CanvasTexture;
  sentinelRuneArmor: THREE.CanvasTexture;
  bloomPetalTex: THREE.CanvasTexture;
  bloomFaceTex: THREE.CanvasTexture;
  seraphFiligree: THREE.CanvasTexture;
  seraphMaskTex: THREE.CanvasTexture;
  mimicReliquaryTex: THREE.CanvasTexture;
  emberFoxCoatTex: THREE.CanvasTexture;
  scarabCarapaceTex: THREE.CanvasTexture;
  dreamWeaverTex: THREE.CanvasTexture;
  thornBarkTex: THREE.CanvasTexture;
  astralScaleTex: THREE.CanvasTexture;
}

let cachedGeos: CreatureGeoPack | null = null;
let cachedTex: CreatureTexturePack | null = null;

/** Pure BufferGeometry surface-of-revolution builder (profile [radius, y]) with clean UVs & normals */
function createLatheProfileGeo(
  profile: ReadonlyArray<readonly [number, number]>,
  segments = 12,
): THREE.BufferGeometry {
  const rows = profile.length;
  const cols = segments + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r < rows; r++) {
    const [rad, y] = profile[r];
    const v = r / Math.max(1, rows - 1);
    for (let c = 0; c < cols; c++) {
      const u = c / segments;
      const phi = u * Math.PI * 2;
      positions.push(Math.sin(phi) * rad, y, Math.cos(phi) * rad);
      uvs.push(u, v);
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < segments; c++) {
      const a = r * cols + c;
      const b = a + cols;
      const d = b + 1;
      const e = a + 1;
      indices.push(a, e, b);
      indices.push(e, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSculptedOvalMask(
  radius: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 18, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * scaleX;
    let y = pos.getY(i) * scaleY;
    let z = pos.getZ(i) * scaleZ;
    if (y < 0) {
      const t = Math.min(1, -y / (radius * scaleY));
      x *= 1 - t * 0.44;
      if (z < 0) z -= Math.pow(t, 1.5) * 0.025;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedWolfHead(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.22, 16, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (z < -0.02) {
      const t = Math.min(1, (-z - 0.02) / 0.2);
      z -= t * 0.24;
      x *= 1 - t * 0.58;
      y = y * (1 - t * 0.46) - t * 0.04;
    } else {
      x *= 1.08;
      if (y < 0) x *= 0.84;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function getCreatureGeometries(): CreatureGeoPack {
  if (cachedGeos) return cachedGeos;

  // 1. Hollow — Flared Flowing Spirit Kimono Torso
  const hollowTorso = createLatheProfileGeo(
    [
      [0.36, 0.0],
      [0.3, 0.24],
      [0.2, 0.54],
      [0.26, 0.82],
      [0.22, 1.02],
      [0.11, 1.08],
    ],
    14,
  );

  // 2. Hollow — Sculpted Porcelain Noh Mask
  const hollowMask = createSculptedOvalMask(0.23, 0.82, 1.24, 0.68);

  // 3. Hollow — Scalloped Layered Robe Skirt Panel
  const skirtShape = new THREE.Shape();
  skirtShape.moveTo(-0.14, 0);
  skirtShape.lineTo(0.14, 0);
  skirtShape.quadraticCurveTo(0.2, -0.32, 0.14, -0.58);
  skirtShape.lineTo(0, -0.66);
  skirtShape.lineTo(-0.14, -0.58);
  skirtShape.quadraticCurveTo(-0.2, -0.32, -0.14, 0);
  const hollowSkirtPanel = new THREE.ExtrudeGeometry(skirtShape, {
    depth: 0.028,
    bevelEnabled: false,
    curveSegments: 6,
  });
  const skPos = hollowSkirtPanel.attributes.position;
  for (let i = 0; i < skPos.count; i++) {
    const sy = -skPos.getY(i);
    skPos.setZ(i, skPos.getZ(i) + sy * sy * 0.28);
  }
  hollowSkirtPanel.computeVertexNormals();

  // 4. Curved Swept Spirit Horn
  const hornShape = new THREE.Shape();
  hornShape.moveTo(-0.04, 0);
  hornShape.quadraticCurveTo(-0.06, 0.14, 0.04, 0.28);
  hornShape.quadraticCurveTo(0.06, 0.14, 0.04, 0);
  hornShape.closePath();
  const curvedHorn = new THREE.ExtrudeGeometry(hornShape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 6,
  });
  curvedHorn.center();

  // 5. Flowing S-Curved Spirit Ribbon (replaces rectangular ribbon boxes!)
  const ribShape = new THREE.Shape();
  ribShape.moveTo(-0.055, 0);
  ribShape.quadraticCurveTo(-0.08, -0.28, -0.02, -0.54);
  ribShape.lineTo(0.015, -0.78);
  ribShape.lineTo(0.06, -0.54);
  ribShape.quadraticCurveTo(0.08, -0.28, 0.055, 0);
  ribShape.closePath();
  const spiritRibbon = new THREE.ExtrudeGeometry(ribShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 8,
  });
  const rbPos = spiritRibbon.attributes.position;
  for (let i = 0; i < rbPos.count; i++) {
    const ry = -rbPos.getY(i);
    rbPos.setZ(i, rbPos.getZ(i) + Math.sin(ry * 5.2) * 0.075);
  }
  spiritRibbon.computeVertexNormals();

  // 6. Wraith — Fluted Billowing Spectral Mantle
  const wraithMantle = createLatheProfileGeo(
    [
      [0.46, 0.0],
      [0.34, 0.28],
      [0.25, 0.64],
      [0.3, 0.96],
      [0.18, 1.18],
      [0.08, 1.24],
    ],
    14,
  );

  // 7. Wraith — Crescent Spirit Mask
  const wraithMask = createSculptedOvalMask(0.22, 0.88, 1.18, 0.64);

  // 8. Bloom — Organic Curved Bulbous Root-Stem
  const bloomStem = createLatheProfileGeo(
    [
      [0.4, 0.0],
      [0.24, 0.2],
      [0.16, 0.58],
      [0.22, 0.92],
      [0.34, 1.16],
      [0.22, 1.28],
    ],
    12,
  );

  // 9. Bloom — Curved Botanical Extruded Petal
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.quadraticCurveTo(-0.24, 0.28, -0.18, 0.62);
  petalShape.quadraticCurveTo(0, 0.88, 0.18, 0.62);
  petalShape.quadraticCurveTo(0.24, 0.28, 0, 0);
  const bloomPetal = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 8,
  });
  const pPos = bloomPetal.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    const py = pPos.getY(i);
    const px = pPos.getX(i);
    const cup = Math.pow(py, 1.6) * 0.26 - Math.abs(px) * 0.18;
    pPos.setZ(i, pPos.getZ(i) + cup);
  }
  bloomPetal.computeVertexNormals();

  // 10. Bloom — Curved Leaf-Tipped Vine Limb
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(-0.1, 0.28, -0.05, 0.56);
  leafShape.lineTo(0, 0.72);
  leafShape.lineTo(0.08, 0.52);
  leafShape.quadraticCurveTo(0.11, 0.26, 0, 0);
  const bloomLeafLimb = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.035,
    bevelEnabled: false,
    curveSegments: 6,
  });
  const lfPos = bloomLeafLimb.attributes.position;
  for (let i = 0; i < lfPos.count; i++) {
    const ly = lfPos.getY(i);
    lfPos.setZ(i, lfPos.getZ(i) + ly * ly * 0.28);
  }
  bloomLeafLimb.computeVertexNormals();

  // 11. Sentinel — Broad Tapered Carved Stone Guardian Cuirass
  const sentinelTorso = createLatheProfileGeo(
    [
      [0.36, 0.0],
      [0.42, 0.22],
      [0.56, 0.64],
      [0.62, 0.98],
      [0.48, 1.18],
      [0.24, 1.22],
    ],
    10,
  );

  // 12. Sentinel — Sculpted Flared Ceremonial Knight Helm
  const sentinelHelm = createLatheProfileGeo(
    [
      [0.3, 0.0],
      [0.28, 0.16],
      [0.25, 0.36],
      [0.18, 0.5],
      [0.03, 0.6],
    ],
    8,
  );

  // 13. Sentinel — Ornate Kite Aegis Tower Shield
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 0.72);
  shieldShape.lineTo(0.44, 0.56);
  shieldShape.lineTo(0.48, 0.05);
  shieldShape.quadraticCurveTo(0.36, -0.52, 0, -0.78);
  shieldShape.quadraticCurveTo(-0.36, -0.52, -0.48, 0.05);
  shieldShape.lineTo(-0.44, 0.56);
  shieldShape.closePath();
  const sentinelShield = new THREE.ExtrudeGeometry(shieldShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 8,
  });
  sentinelShield.center();

  // 14. Curved Arched Armor Pauldron (replaces rectangular box pauldrons on Sentinel & Ravager!)
  const pauldShape = new THREE.Shape();
  pauldShape.moveTo(-0.28, -0.14);
  pauldShape.quadraticCurveTo(-0.24, 0.18, 0, 0.22);
  pauldShape.quadraticCurveTo(0.24, 0.18, 0.28, -0.14);
  pauldShape.lineTo(0.18, -0.2);
  pauldShape.quadraticCurveTo(0, 0.02, -0.18, -0.2);
  pauldShape.closePath();
  const curvedPauldron = new THREE.ExtrudeGeometry(pauldShape, {
    depth: 0.52,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  curvedPauldron.center();

  // 15. Sculpted Tapered Armored Limb Greave / Vambrace (replaces plain cylinders/capsules!)
  const armoredLimb = createLatheProfileGeo(
    [
      [0.12, 0.0],
      [0.18, 0.16],
      [0.15, 0.44],
      [0.2, 0.64],
      [0.15, 0.76],
    ],
    8,
  );

  // 16. Lament — Sweeping Bell-Fluted Robe
  const lamentRobe = createLatheProfileGeo(
    [
      [0.44, 0.0],
      [0.34, 0.42],
      [0.22, 0.95],
      [0.27, 1.28],
      [0.14, 1.44],
    ],
    14,
  );

  // 17. Mimic — Carved Octagonal Reliquary Treasure Chest Half
  const mimicChestHalf = createLatheProfileGeo(
    [
      [0.34, 0.0],
      [0.48, 0.08],
      [0.52, 0.28],
      [0.44, 0.42],
      [0.26, 0.48],
    ],
    8,
  );

  // 18. Shattered Seraph — Monumental Sculpted Cathedral Armor Torso
  const seraphTorso = createLatheProfileGeo(
    [
      [0.66, 0.0],
      [0.5, 0.42],
      [0.62, 0.96],
      [0.92, 1.54],
      [0.76, 1.88],
      [0.34, 1.98],
    ],
    12,
  );

  // 19. Shattered Seraph — Tapered Celestial Feathered-Blade Wing
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.42, 0.24, 1.15, 0.14);
  wingShape.lineTo(1.62, 0.02);
  wingShape.quadraticCurveTo(1.12, -0.22, 0.52, -0.18);
  wingShape.quadraticCurveTo(0.22, -0.16, 0, -0.08);
  wingShape.closePath();
  const seraphWingBlade = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 8,
  });

  // 20. Shattered Seraph — Swept Ornate Wing-Pauldron
  const sPauldShape = new THREE.Shape();
  sPauldShape.moveTo(-0.36, -0.16);
  sPauldShape.quadraticCurveTo(-0.18, 0.24, 0.34, 0.32);
  sPauldShape.lineTo(0.46, 0.14);
  sPauldShape.quadraticCurveTo(0.12, 0.02, -0.24, -0.22);
  sPauldShape.closePath();
  const seraphPauldron = new THREE.ExtrudeGeometry(sPauldShape, {
    depth: 0.64,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 8,
  });
  seraphPauldron.center();

  // 21. Shattered Seraph — Split Celestial Diadem Crown
  const crownShape = new THREE.Shape();
  crownShape.moveTo(-0.34, 0);
  crownShape.lineTo(-0.42, 0.46);
  crownShape.lineTo(-0.18, 0.22);
  crownShape.lineTo(0, 0.68);
  crownShape.lineTo(0.18, 0.22);
  crownShape.lineTo(0.42, 0.46);
  crownShape.lineTo(0.34, 0);
  crownShape.closePath();
  const seraphCrown = new THREE.ExtrudeGeometry(crownShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  seraphCrown.center();

  // 22. Shattered Seraph — Sculpted Celestial Greatsword Blade
  const swordShape = new THREE.Shape();
  swordShape.moveTo(-0.08, 0);
  swordShape.lineTo(-0.14, 1.85);
  swordShape.lineTo(0, 2.55);
  swordShape.lineTo(0.14, 1.85);
  swordShape.lineTo(0.08, 0);
  swordShape.closePath();
  const seraphGreatsword = new THREE.ExtrudeGeometry(swordShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });

  // 23. Shardhound — Tapered Muscular Quadruped Ribcage-to-Haunch Profile
  const houndTorso = createLatheProfileGeo(
    [
      [0.08, 0.0],
      [0.24, 0.14],
      [0.21, 0.44],
      [0.32, 0.78],
      [0.27, 1.02],
      [0.12, 1.14],
    ],
    12,
  );
  houndTorso.rotateX(-Math.PI / 2);
  houndTorso.translate(0, 0, 0.56);

  // 24. Shardhound — Sculpted Wolf Head & Muzzle
  const houndHead = createSculptedWolfHead();

  // 25. Shardhound — Angular Swept Crystalline Ear
  const earShape = new THREE.Shape();
  earShape.moveTo(-0.05, 0);
  earShape.lineTo(0, 0.26);
  earShape.lineTo(0.06, 0.04);
  earShape.closePath();
  const houndEar = new THREE.ExtrudeGeometry(earShape, {
    depth: 0.032,
    bevelEnabled: false,
  });

  // 26. Shardhound — Layered Crystalline Shoulder Armor Plate
  const hShShape = new THREE.Shape();
  hShShape.moveTo(-0.08, -0.14);
  hShShape.lineTo(-0.12, 0.06);
  hShShape.lineTo(0.02, 0.18);
  hShShape.lineTo(0.14, 0.02);
  hShShape.lineTo(0.08, -0.14);
  hShShape.closePath();
  const houndShoulderArmor = new THREE.ExtrudeGeometry(hShShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  houndShoulderArmor.center();

  // 27. Shardhound — Sculpted Tapered Wolf Leg Segment
  const houndLimbSeg = createLatheProfileGeo(
    [
      [0.045, 0.0],
      [0.055, 0.1],
      [0.085, 0.26],
      [0.072, 0.32],
    ],
    8,
  );

  // 28. Ravager — Curved Cleaver Arm Blade
  const ravBladeShape = new THREE.Shape();
  ravBladeShape.moveTo(0, 0);
  ravBladeShape.quadraticCurveTo(0.22, 0.45, 0.16, 1.05);
  ravBladeShape.lineTo(0, 1.32);
  ravBladeShape.quadraticCurveTo(-0.08, 0.65, -0.06, 0);
  ravBladeShape.closePath();
  const ravagerBlade = new THREE.ExtrudeGeometry(ravBladeShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });

  // =========================================================================
  // PHASE 3 SUPERNATURAL CREATURE SCULPTED GEOMETRIES (Zero primitive bodies!)
  // =========================================================================

  // 29. Ember Fox — Lithe Sculpted Vulpine Torso
  const foxTorso = createLatheProfileGeo(
    [
      [0.06, 0.0],
      [0.2, 0.14],
      [0.16, 0.44],
      [0.25, 0.72],
      [0.21, 0.94],
      [0.09, 1.04],
    ],
    12,
  );
  foxTorso.rotateX(-Math.PI / 2);
  foxTorso.translate(0, 0, 0.5);

  // 30. Ember Fox — Pointed Vulpine Head with Cheek Ruffs & Slender Snout
  const foxHead = new THREE.SphereGeometry(0.19, 16, 12);
  const fhPos = foxHead.attributes.position;
  for (let i = 0; i < fhPos.count; i++) {
    let x = fhPos.getX(i);
    let y = fhPos.getY(i);
    let z = fhPos.getZ(i);
    if (z < -0.01) {
      const t = Math.min(1, (-z - 0.01) / 0.18);
      z -= t * 0.28;
      x *= 1 - t * 0.68;
      y = y * (1 - t * 0.52) - t * 0.03;
    } else {
      // Sculpted wide anime fox cheek ruffs
      x *= 1.24;
      y *= 0.88;
    }
    fhPos.setXYZ(i, x, y, z);
  }
  foxHead.computeVertexNormals();

  // 31. Ember Fox — Tall Swept Leaf-Shaped Fox Ear
  const foxEarShape = new THREE.Shape();
  foxEarShape.moveTo(-0.075, 0);
  foxEarShape.quadraticCurveTo(-0.09, 0.16, 0, 0.34);
  foxEarShape.quadraticCurveTo(0.09, 0.16, 0.075, 0);
  foxEarShape.closePath();
  const foxEar = new THREE.ExtrudeGeometry(foxEarShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 6,
  });

  // 32. Ember Fox — Flowing Flame-Brush Tail Plume
  const foxTailShape = new THREE.Shape();
  foxTailShape.moveTo(0, 0);
  foxTailShape.quadraticCurveTo(-0.22, 0.24, -0.16, 0.58);
  foxTailShape.quadraticCurveTo(-0.04, 0.82, 0, 0.98);
  foxTailShape.quadraticCurveTo(0.14, 0.72, 0.18, 0.44);
  foxTailShape.quadraticCurveTo(0.22, 0.2, 0, 0);
  const foxTailPlume = new THREE.ExtrudeGeometry(foxTailShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 8,
  });
  foxTailPlume.translate(0, 0, -0.06);
  const ftPos = foxTailPlume.attributes.position;
  for (let i = 0; i < ftPos.count; i++) {
    const ty = ftPos.getY(i);
    ftPos.setZ(i, ftPos.getZ(i) + Math.sin(ty * 3.4) * 0.09);
  }
  foxTailPlume.computeVertexNormals();

  // 33. Crystal Scarab — Faceted Vaulted Elytra Carapace Wing-Case Half
  const scarabShellShape = new THREE.Shape();
  scarabShellShape.moveTo(0.02, -0.58);
  scarabShellShape.lineTo(0.36, -0.44);
  scarabShellShape.quadraticCurveTo(0.56, 0.02, 0.42, 0.48);
  scarabShellShape.lineTo(0.02, 0.64);
  scarabShellShape.closePath();
  const scarabShell = new THREE.ExtrudeGeometry(scarabShellShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 6,
  });
  scarabShell.rotateX(Math.PI / 2);
  const scPos = scarabShell.attributes.position;
  for (let i = 0; i < scPos.count; i++) {
    const sx = scPos.getX(i);
    const sz = scPos.getZ(i);
    const dome = Math.max(0, 1 - (sx * sx * 1.45 + sz * sz * 1.05)) * 0.26;
    scPos.setY(i, scPos.getY(i) + dome);
  }
  scarabShell.computeVertexNormals();

  // 34. Crystal Scarab — Armored Pronotum Thorax Plate
  const scarabThorax = createLatheProfileGeo(
    [
      [0.24, 0.0],
      [0.44, 0.12],
      [0.46, 0.28],
      [0.32, 0.4],
      [0.14, 0.44],
    ],
    8,
  );
  scarabThorax.scale(1.12, 0.72, 0.92);

  // 35. Crystal Scarab — Bent Chitinous Insectoid Leg
  const scarabLegShape = new THREE.Shape();
  scarabLegShape.moveTo(0, 0);
  scarabLegShape.lineTo(0.24, 0.16);
  scarabLegShape.lineTo(0.46, -0.32);
  scarabLegShape.lineTo(0.38, -0.36);
  scarabLegShape.lineTo(0.2, 0.04);
  scarabLegShape.lineTo(0, -0.08);
  scarabLegShape.closePath();
  const scarabLeg = new THREE.ExtrudeGeometry(scarabLegShape, {
    depth: 0.065,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  scarabLeg.translate(0, 0, -0.032);

  // 36. Dream Weaver — Fluted Scalloped Celestial Jellyfish-Moth Bell Canopy
  const weaverBell = createLatheProfileGeo(
    [
      [0.64, 0.0],
      [0.58, 0.18],
      [0.48, 0.42],
      [0.32, 0.62],
      [0.14, 0.72],
      [0.02, 0.76],
    ],
    16,
  );
  const wbPos = weaverBell.attributes.position;
  for (let i = 0; i < wbPos.count; i++) {
    const x = wbPos.getX(i);
    const y = wbPos.getY(i);
    const z = wbPos.getZ(i);
    const ang = Math.atan2(z, x);
    const rimFactor = Math.max(0, 1 - y / 0.45);
    const scallop = 1 + Math.sin(ang * 8) * 0.1 * rimFactor;
    wbPos.setXYZ(i, x * scallop, y - Math.sin(ang * 8) * 0.04 * rimFactor, z * scallop);
  }
  weaverBell.computeVertexNormals();

  // 37. Dream Weaver — Long Flowing Ethereal Appendage Ribbon
  const weaverTendrilShape = new THREE.Shape();
  weaverTendrilShape.moveTo(-0.07, 0);
  weaverTendrilShape.quadraticCurveTo(-0.12, -0.4, -0.04, -0.82);
  weaverTendrilShape.lineTo(0, -1.18);
  weaverTendrilShape.lineTo(0.06, -0.82);
  weaverTendrilShape.quadraticCurveTo(0.11, -0.4, 0.07, 0);
  weaverTendrilShape.closePath();
  const weaverTendril = new THREE.ExtrudeGeometry(weaverTendrilShape, {
    depth: 0.022,
    bevelEnabled: false,
    curveSegments: 8,
  });
  const wtPos = weaverTendril.attributes.position;
  for (let i = 0; i < wtPos.count; i++) {
    const ty = -wtPos.getY(i);
    wtPos.setZ(i, wtPos.getZ(i) + Math.sin(ty * 4.4) * 0.12);
  }
  weaverTendril.computeVertexNormals();

  // 38. Thorn Guardian — Gnarled Fluted Heartwood Trunk Torso
  const thornTorso = createLatheProfileGeo(
    [
      [0.52, 0.0],
      [0.42, 0.34],
      [0.58, 0.78],
      [0.72, 1.24],
      [0.58, 1.56],
      [0.28, 1.66],
    ],
    10,
  );
  const ttPos = thornTorso.attributes.position;
  for (let i = 0; i < ttPos.count; i++) {
    const x = ttPos.getX(i);
    const y = ttPos.getY(i);
    const z = ttPos.getZ(i);
    const ang = Math.atan2(z, x);
    const barkRidge = 1 + Math.sin(ang * 5 + y * 1.4) * 0.09;
    ttPos.setXYZ(i, x * barkRidge, y, z * barkRidge);
  }
  thornTorso.computeVertexNormals();

  // 39. Thorn Guardian — Layered Sculpted Botanical Canopy Shoulder Mantle
  const thornCanopyShape = new THREE.Shape();
  thornCanopyShape.moveTo(-0.46, 0);
  thornCanopyShape.quadraticCurveTo(-0.52, 0.24, -0.22, 0.38);
  thornCanopyShape.quadraticCurveTo(0, 0.48, 0.22, 0.38);
  thornCanopyShape.quadraticCurveTo(0.52, 0.24, 0.46, 0);
  thornCanopyShape.lineTo(0.28, -0.14);
  thornCanopyShape.lineTo(0, -0.04);
  thornCanopyShape.lineTo(-0.28, -0.14);
  thornCanopyShape.closePath();
  const thornCanopy = new THREE.ExtrudeGeometry(thornCanopyShape, {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 6,
  });
  thornCanopy.center();

  // 40. Thorn Guardian — Articulated Gnarled Wooden Root-Arm
  const thornLimb = createLatheProfileGeo(
    [
      [0.14, 0.0],
      [0.24, 0.22],
      [0.18, 0.58],
      [0.26, 0.86],
      [0.18, 1.02],
    ],
    8,
  );

  // 41. Astral Serpent — Crested Celestial Dragon-Serpent Head
  const serpentHead = new THREE.SphereGeometry(0.28, 16, 12);
  const shPos = serpentHead.attributes.position;
  for (let i = 0; i < shPos.count; i++) {
    let x = shPos.getX(i);
    let y = shPos.getY(i);
    let z = shPos.getZ(i);
    if (z < 0) {
      const t = Math.min(1, -z / 0.28);
      z -= t * 0.38;
      x *= 1 - t * 0.56;
      y = y * (1 - t * 0.45) - t * 0.03;
    } else {
      x *= 1.15;
      y *= 0.82;
    }
    shPos.setXYZ(i, x, y, z);
  }
  serpentHead.computeVertexNormals();

  // 42. Astral Serpent — Tapered Sculpted Celestial Body Segment
  const serpentSeg = createLatheProfileGeo(
    [
      [0.18, 0.0],
      [0.25, 0.14],
      [0.27, 0.34],
      [0.22, 0.5],
      [0.16, 0.58],
    ],
    10,
  );
  serpentSeg.rotateX(Math.PI / 2);
  serpentSeg.translate(0, 0, -0.29);

  // 43. Astral Serpent — Swept Celestial Fin / Whisker Crest
  const serpentFinShape = new THREE.Shape();
  serpentFinShape.moveTo(0, 0);
  serpentFinShape.quadraticCurveTo(0.18, 0.22, 0.42, 0.28);
  serpentFinShape.lineTo(0.58, 0.14);
  serpentFinShape.quadraticCurveTo(0.28, -0.06, 0, -0.06);
  serpentFinShape.closePath();
  const serpentFin = new THREE.ExtrudeGeometry(serpentFinShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 1,
    curveSegments: 6,
  });

  const lodHumanoidBody = new THREE.CylinderGeometry(0.24, 0.36, 1.25, 6);
  const lodHumanoidHead = new THREE.OctahedronGeometry(0.22, 0);
  const lodQuadBody = new THREE.CylinderGeometry(0.22, 0.28, 1.05, 6);
  lodQuadBody.rotateX(Math.PI / 2);
  const lodFlierBody = new THREE.ConeGeometry(0.42, 1.25, 6);

  cachedGeos = {
    hollowTorso,
    hollowMask,
    hollowSkirtPanel,
    curvedHorn,
    spiritRibbon,
    wraithMantle,
    wraithMask,
    bloomStem,
    bloomPetal,
    bloomLeafLimb,
    sentinelTorso,
    sentinelHelm,
    sentinelShield,
    curvedPauldron,
    armoredLimb,
    lamentRobe,
    mimicChestHalf,
    seraphTorso,
    seraphWingBlade,
    seraphPauldron,
    seraphCrown,
    seraphGreatsword,
    houndTorso,
    houndHead,
    houndEar,
    houndShoulderArmor,
    houndLimbSeg,
    ravagerBlade,
    foxTorso,
    foxHead,
    foxEar,
    foxTailPlume,
    scarabShell,
    scarabThorax,
    scarabLeg,
    weaverBell,
    weaverTendril,
    thornTorso,
    thornCanopy,
    thornLimb,
    serpentHead,
    serpentSeg,
    serpentFin,
    lodHumanoidBody,
    lodHumanoidHead,
    lodQuadBody,
    lodFlierBody,
  };
  return cachedGeos;
}

function makeCreatureTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function getCreatureTextures(): CreatureTexturePack {
  if (cachedTex) return cachedTex;

  // 1. Hollow Porcelain Mask — asymmetrical crimson fracture + ink brows & cheek sigil
  const porcelainMask = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#EFECE6';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(180, 174, 188, 0.22)';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    ctx.strokeStyle = '#C64C45';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.14);
    ctx.lineTo(w * 0.5, h * 0.42);
    ctx.lineTo(w * 0.6, h * 0.72);
    ctx.stroke();
    ctx.fillStyle = '#C64C45';
    ctx.fillRect(w * 0.27, h * 0.54, 10, 4);
    ctx.strokeStyle = '#332B46';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.34);
    ctx.quadraticCurveTo(w * 0.37, h * 0.27, w * 0.46, h * 0.34);
    ctx.moveTo(w * 0.54, h * 0.34);
    ctx.quadraticCurveTo(w * 0.63, h * 0.27, w * 0.72, h * 0.34);
    ctx.stroke();
  });

  // 2. Wraith Spirit Mask — indigo porcelain with crescent brow rune
  const wraithMaskTex = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#D8DBE8';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6D5EA8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.26, 12, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.strokeStyle = '#4B3E78';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.35, h * 0.62);
    ctx.lineTo(w * 0.5, h * 0.76);
    ctx.lineTo(w * 0.65, h * 0.62);
    ctx.stroke();
  });

  // 3. Sentinel Ancient Runic Stone Armor
  const sentinelRuneArmor = makeCreatureTex(256, (ctx, w, h) => {
    ctx.fillStyle = '#526074';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 42) {
      ctx.fillStyle = y % 84 === 0 ? '#5D6C82' : '#4A576A';
      ctx.fillRect(0, y + 2, w, 38);
      ctx.fillStyle = 'rgba(22, 28, 38, 0.55)';
      ctx.fillRect(0, y, w, 3);
    }
    ctx.strokeStyle = '#E6C98B';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 14, w - 20, h - 28);
    ctx.fillStyle = '#83BCCB';
    for (let x = 32; x < w; x += 64) {
      ctx.save();
      ctx.translate(x, h * 0.5);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
  });

  // 4. Bloom Botanical Petal Texture (gradient magenta-rose with pale veins)
  const bloomPetalTex = makeCreatureTex(128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, h, 0, 0);
    grad.addColorStop(0, '#6B244C');
    grad.addColorStop(0.5, '#C9547D');
    grad.addColorStop(1, '#F5C4D4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255, 240, 215, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.lineTo(w * 0.5, 8);
    ctx.moveTo(w * 0.5, h * 0.72);
    ctx.lineTo(w * 0.22, h * 0.42);
    ctx.moveTo(w * 0.5, h * 0.72);
    ctx.lineTo(w * 0.78, h * 0.42);
    ctx.moveTo(w * 0.5, h * 0.45);
    ctx.lineTo(w * 0.28, h * 0.2);
    ctx.moveTo(w * 0.5, h * 0.45);
    ctx.lineTo(w * 0.72, h * 0.2);
    ctx.stroke();
  });

  // 5. Bloom Expressive Botanical Face Markings
  const bloomFaceTex = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#F7EBD7';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#628E59';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.3, 14, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = '#D78FA5';
    ctx.fillRect(w * 0.24, h * 0.56, 12, 6);
    ctx.fillRect(w * 0.64, h * 0.56, 12, 6);
  });

  // 6. Shattered Seraph Celestial Filigree Armor
  const seraphFiligree = makeCreatureTex(256, (ctx, w, h) => {
    ctx.fillStyle = '#312E4D';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3C385E';
    ctx.fillRect(0, 24, w, h - 48);
    ctx.strokeStyle = '#E6C98B';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 12, w - 16, h - 24);
    for (let x = 32; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, h - 12);
      ctx.stroke();
    }
    ctx.strokeStyle = '#83BCCB';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
  });

  // 7. Shattered Seraph Porcelain & Gold Split Celestial Mask
  const seraphMaskTex = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#EFECE6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#E6C98B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, 4);
    ctx.lineTo(w * 0.47, h * 0.44);
    ctx.lineTo(w * 0.53, h * 0.72);
    ctx.lineTo(w * 0.5, h - 4);
    ctx.stroke();
    ctx.fillStyle = '#83BCCB';
    ctx.fillRect(w * 0.3, h * 0.52, 4, 16);
    ctx.fillStyle = '#C64C45';
    ctx.fillRect(w * 0.66, h * 0.52, 4, 16);
  });

  // 8. Mimic Reliquary Banded Timber & Brass Texture
  const mimicReliquaryTex = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#4A3163';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#E6C98B';
    ctx.fillRect(0, 12, w, 10);
    ctx.fillRect(0, h - 22, w, 10);
    ctx.strokeStyle = '#83CBD3';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(10, 28, w - 20, h - 56);
  });

  // 9. Ember Fox — Vermilion-amber coat with warm cream throat & ember markings
  const emberFoxCoatTex = makeCreatureTex(128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#C8472F');
    grad.addColorStop(0.65, '#E47B3D');
    grad.addColorStop(1, '#F7E7C8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#FFD37A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.14);
    ctx.lineTo(w * 0.4, h * 0.34);
    ctx.lineTo(w * 0.5, h * 0.5);
    ctx.lineTo(w * 0.6, h * 0.34);
    ctx.closePath();
    ctx.stroke();
  });

  // 10. Crystal Scarab — Iridescent sapphire-obsidian faceted carapace with gold seams
  const scarabCarapaceTex = makeCreatureTex(128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#1C304E');
    grad.addColorStop(0.5, '#305B84');
    grad.addColorStop(1, '#5FA8C4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#DDBB79';
    ctx.lineWidth = 3;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = 'rgba(155, 224, 240, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.35);
    ctx.lineTo(w, h * 0.65);
    ctx.moveTo(w * 0.3, 0);
    ctx.lineTo(w * 0.7, h);
    ctx.stroke();
  });

  // 11. Dream Weaver — Twilight lavender-to-cyan starry bell canopy
  const dreamWeaverTex = makeCreatureTex(128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#3C2F6B');
    grad.addColorStop(0.55, '#6C59A8');
    grad.addColorStop(1, '#72C6DE');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#F4EEE3';
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 37) % 108) + 10;
      const sy = ((i * 53) % 92) + 12;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.strokeStyle = 'rgba(221, 187, 121, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.6, 26, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 12. Thorn Guardian — Carved mossy heartwood bark with gilded armor trim
  const thornBarkTex = makeCreatureTex(128, (ctx, w, h) => {
    ctx.fillStyle = '#3F3126';
    ctx.fillRect(0, 0, w, h);
    for (let x = 6; x < w; x += 14) {
      ctx.fillStyle = x % 28 === 6 ? '#2F241B' : '#4E3D2E';
      ctx.fillRect(x, 0, 6, h);
    }
    ctx.fillStyle = 'rgba(92, 146, 98, 0.45)';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 22, w, 22);
    ctx.strokeStyle = '#DDBB79';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();
  });

  // 13. Astral Serpent — Midnight celestial diamond scales with gold constellation filigree
  const astralScaleTex = makeCreatureTex(128, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1A2444');
    grad.addColorStop(0.5, '#2E437A');
    grad.addColorStop(1, '#5FA5C6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#DDBB79';
    ctx.lineWidth = 2;
    for (let y = 16; y < h; y += 24) {
      for (let x = 16; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y - 10);
        ctx.lineTo(x + 10, y);
        ctx.lineTo(x, y + 10);
        ctx.lineTo(x - 10, y);
        ctx.closePath();
        ctx.stroke();
      }
    }
  });

  cachedTex = {
    porcelainMask,
    wraithMaskTex,
    sentinelRuneArmor,
    bloomPetalTex,
    bloomFaceTex,
    seraphFiligree,
    seraphMaskTex,
    mimicReliquaryTex,
    emberFoxCoatTex,
    scarabCarapaceTex,
    dreamWeaverTex,
    thornBarkTex,
    astralScaleTex,
  };
  return cachedTex;
}

/** Marks cached creature CanvasTextures for GPU re-upload after WebGL context loss/restoration. */
export function revalidateCachedCreatureTextures(): void {
  if (!cachedTex) return;
  cachedTex.porcelainMask.needsUpdate = true;
  cachedTex.wraithMaskTex.needsUpdate = true;
  cachedTex.sentinelRuneArmor.needsUpdate = true;
  cachedTex.bloomPetalTex.needsUpdate = true;
  cachedTex.bloomFaceTex.needsUpdate = true;
  cachedTex.seraphFiligree.needsUpdate = true;
  cachedTex.seraphMaskTex.needsUpdate = true;
  cachedTex.mimicReliquaryTex.needsUpdate = true;
  cachedTex.emberFoxCoatTex.needsUpdate = true;
  cachedTex.scarabCarapaceTex.needsUpdate = true;
  cachedTex.dreamWeaverTex.needsUpdate = true;
  cachedTex.thornBarkTex.needsUpdate = true;
  cachedTex.astralScaleTex.needsUpdate = true;
}
