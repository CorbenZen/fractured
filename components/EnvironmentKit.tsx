import {useFrame} from '@react-three/fiber';
import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';
import * as THREE from 'three';
import {useEnvBatchAnimation} from '../systems/envAnimator';
import {useCameraOcclusion} from '../systems/environmentOcclusion';
import {
  DEFAULT_DIAGNOSTIC_OVERRIDES,
  perfMonitor,
} from '../systems/perfTelemetry';
import {useFreezeStaticMatrix} from '../systems/sceneGraphOpt';
import type {DiagnosticRenderOverrides} from '../types';
import {getEnvToonRamp} from '../utils/toonMaterials';

const DiagnosticRenderContext = createContext<DiagnosticRenderOverrides>(
  DEFAULT_DIAGNOSTIC_OVERRIDES,
);

export function DiagnosticRenderProvider({
  value,
  children,
}: {
  value: DiagnosticRenderOverrides;
  children: React.ReactNode;
}) {
  return (
    <DiagnosticRenderContext.Provider value={value}>
      {children}
    </DiagnosticRenderContext.Provider>
  );
}

export function useDiagnosticRender(): DiagnosticRenderOverrides {
  return useContext(DiagnosticRenderContext);
}

// ============================================================================
// PROJECT CELESTIAL (STAGE A) — CELESTIAL STORYBOOK 3D TEXTURE & MATERIAL KIT
// ============================================================================
export type EnvRegionId =
  | 'HQ'
  | 'LANTERN_CROSSING'
  | 'CELESTIAL_SANCTUARY'
  | 'MOON_GARDEN'
  | 'CRIMSON_SHRINE'
  | 'FORGOTTEN_STATION'
  | 'GLASS_SANCTUARY';

export interface SceneLightingPreset {
  bgColor: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  hemiIntensity: number;
}

/**
 * Calibrated Celestial Storybook 3D lighting presets for every playable environment.
 * Preserves R3F physical minimums (ambient >= 1.5, sun >= 3.0) while preventing yellow washes
 * and keeping character skin tones natural and unblown.
 */
export function getSceneLightingPreset(
  isMenu: boolean,
  isHq: boolean,
  arenaTheme: EnvRegionId,
  sunConfigScale = 1.0,
): SceneLightingPreset {
  const sScale = THREE.MathUtils.clamp(sunConfigScale, 0.9, 1.85);
  const scaleSun = (base: number) => Math.max(3.0, Number((base * sScale).toFixed(2)));

  if (isMenu) {
    return {
      bgColor: '#27233F',
      ambientColor: '#8E99BC',
      ambientIntensity: 1.56,
      sunColor: '#FFF1DB',
      sunIntensity: scaleSun(3.15),
      hemiSkyColor: '#A9B6DA',
      hemiGroundColor: '#2B243D',
      hemiIntensity: 0.72,
    };
  }
  if (isHq) {
    return {
      bgColor: '#7C93AA',
      ambientColor: '#91ABC6',
      ambientIntensity: 1.55,
      sunColor: '#FFF7EA',
      sunIntensity: scaleSun(3.05),
      hemiSkyColor: '#A2BACF',
      hemiGroundColor: '#4E5B58',
      hemiIntensity: 0.62,
    };
  }
  switch (arenaTheme) {
    case 'CELESTIAL_SANCTUARY':
      return {
        bgColor: '#303747',
        ambientColor: '#8E99BC',
        ambientIntensity: 1.6,
        sunColor: '#F6F1E6',
        sunIntensity: scaleSun(3.15),
        hemiSkyColor: '#83BCCB',
        hemiGroundColor: '#433D61',
        hemiIntensity: 0.72,
      };
    case 'MOON_GARDEN':
      return {
        bgColor: '#22314A',
        ambientColor: '#6D8FB0',
        ambientIntensity: 1.55,
        sunColor: '#E2F0FF',
        sunIntensity: scaleSun(3.0),
        hemiSkyColor: '#84B0C4',
        hemiGroundColor: '#25394D',
        hemiIntensity: 0.68,
      };
    case 'CRIMSON_SHRINE':
      return {
        bgColor: '#432B36',
        ambientColor: '#8D6F7D',
        ambientIntensity: 1.52,
        sunColor: '#FFE5C8',
        sunIntensity: scaleSun(3.1),
        hemiSkyColor: '#C9907A',
        hemiGroundColor: '#3C2832',
        hemiIntensity: 0.64,
      };
    case 'FORGOTTEN_STATION':
      return {
        bgColor: '#313E47',
        ambientColor: '#7E8E96',
        ambientIntensity: 1.55,
        sunColor: '#F2EADE',
        sunIntensity: scaleSun(3.0),
        hemiSkyColor: '#94A6A0',
        hemiGroundColor: '#344048',
        hemiIntensity: 0.62,
      };
    case 'GLASS_SANCTUARY':
      return {
        bgColor: '#3E3C5C',
        ambientColor: '#959AC0',
        ambientIntensity: 1.6,
        sunColor: '#F7F3FF',
        sunIntensity: scaleSun(3.1),
        hemiSkyColor: '#B8CBE0',
        hemiGroundColor: '#434063',
        hemiIntensity: 0.72,
      };
    case 'LANTERN_CROSSING':
    default:
      return {
        bgColor: '#463D59',
        ambientColor: '#818FB0',
        ambientIntensity: 1.52,
        sunColor: '#FFF0DC',
        sunIntensity: scaleSun(3.05),
        hemiSkyColor: '#97A8C8',
        hemiGroundColor: '#3E3652',
        hemiIntensity: 0.66,
      };
  }
}

export interface EnvTexturePack {
  tiledRoof: THREE.CanvasTexture;
  woodBeam: THREE.CanvasTexture;
  stoneWall: THREE.CanvasTexture;
  stonePaver: THREE.CanvasTexture;
  pathwayFlagstone: THREE.CanvasTexture;
  earthTrail: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  grassPatch: THREE.CanvasTexture;
  windowLattice: THREE.CanvasTexture;
  parchmentBoard: THREE.CanvasTexture;
  bookshelf: THREE.CanvasTexture;
  waterRipples: THREE.CanvasTexture;
  portalSwirl: THREE.CanvasTexture;
}

export type SignIconKind =
  | 'forge'
  | 'guild'
  | 'archive'
  | 'dojo'
  | 'garden'
  | 'portal';

interface SharedBaseTextures {
  tiledRoof: THREE.CanvasTexture;
  woodBeam: THREE.CanvasTexture;
  windowLattice: THREE.CanvasTexture;
  parchmentBoard: THREE.CanvasTexture;
  bookshelf: THREE.CanvasTexture;
  portalSwirl: THREE.CanvasTexture;
}

let cachedSharedBase: SharedBaseTextures | null = null;
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedCanopySurfaceTex: THREE.CanvasTexture | null = null;
let cachedBlossomCardTex: THREE.CanvasTexture | null = null;
const cachedRegionPacks = new Map<EnvRegionId, EnvTexturePack>();
const pathwayTexCache = new Map<string, THREE.CanvasTexture>();
const signTexCache = new Map<string, THREE.CanvasTexture>();

/** Marks cached CanvasTextures for GPU re-upload after WebGL context loss/renderer replacement. */
export function revalidateCachedEnvTextures(): void {
  if (cachedContactShadowTex) cachedContactShadowTex.needsUpdate = true;
  if (cachedCanopySurfaceTex) cachedCanopySurfaceTex.needsUpdate = true;
  if (cachedBlossomCardTex) cachedBlossomCardTex.needsUpdate = true;
  if (cachedSharedBase) {
    cachedSharedBase.tiledRoof.needsUpdate = true;
    cachedSharedBase.woodBeam.needsUpdate = true;
    cachedSharedBase.windowLattice.needsUpdate = true;
    cachedSharedBase.parchmentBoard.needsUpdate = true;
    cachedSharedBase.bookshelf.needsUpdate = true;
    cachedSharedBase.portalSwirl.needsUpdate = true;
  }
  cachedRegionPacks.forEach((p) => {
    p.stoneWall.needsUpdate = true;
    p.stonePaver.needsUpdate = true;
    p.pathwayFlagstone.needsUpdate = true;
    p.earthTrail.needsUpdate = true;
    p.plazaStone.needsUpdate = true;
    p.grassPatch.needsUpdate = true;
    p.waterRipples.needsUpdate = true;
  });
  pathwayTexCache.forEach((t) => {
    t.needsUpdate = true;
  });
  signTexCache.forEach((t) => {
    t.needsUpdate = true;
  });
}

let idlePrewarmStarted = false;
/** Incrementally pre-generates primary environment texture packs during idle Main Menu slices. */
export function scheduleIdleEnvironmentPrewarm(): void {
  if (idlePrewarmStarted || typeof window === 'undefined') return;
  idlePrewarmStarted = true;
  const queue: EnvRegionId[] = [
    'LANTERN_CROSSING',
    'CELESTIAL_SANCTUARY',
    'HQ',
    'MOON_GARDEN',
  ];
  let idx = 0;
  const step = () => {
    if (idx >= queue.length) return;
    const region = queue[idx++];
    if (!cachedRegionPacks.has(region)) {
      getEnvTextures(region);
    }
    if (idx < queue.length) {
      const ric = (
        window as unknown as {
          requestIdleCallback?: (cb: () => void, opts?: {timeout: number}) => void;
        }
      ).requestIdleCallback;
      if (typeof ric === 'function') {
        ric(step, {timeout: 300});
      } else {
        window.setTimeout(step, 48);
      }
    }
  };
  window.setTimeout(step, 180);
}

/** Soft radial contact shadow texture for grounding trees, props, benches & lanterns */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactShadowTex) return cachedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(18, 22, 34, 0.56)');
  grad.addColorStop(0.55, 'rgba(18, 22, 34, 0.28)');
  grad.addColorStop(1, 'rgba(18, 22, 34, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  cachedContactShadowTex = tex;
  return tex;
}

/** Painterly neutral dappled leaf-cluster texture applied onto foliage geometry for storybook depth */
export function getCanopySurfaceTexture(): THREE.CanvasTexture {
  if (cachedCanopySurfaceTex) return cachedCanopySurfaceTex;
  cachedCanopySurfaceTex = makeTex(128, 2, 2, (ctx, w, h) => {
    ctx.fillStyle = '#E4E4E4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 65; i++) {
      const x = seeded01(i * 19 + 5) * w;
      const y = seeded01(i * 31 + 11) * h;
      const r = 6 + seeded01(i * 13) * 10;
      const shade = i % 3 === 0 ? 'rgba(255,255,255,0.42)' : i % 3 === 1 ? 'rgba(198,198,210,0.34)' : 'rgba(232,232,238,0.28)';
      drawWrappedBlob(ctx, w, h, x, y, r, shade, 'rgba(220,220,225,0)');
    }
  });
  return cachedCanopySurfaceTex;
}

/** Alpha-tested clustered blossom / leaf silhouette card texture for delicate tree canopy fringes */
export function getBlossomCardTexture(): THREE.CanvasTexture {
  if (cachedBlossomCardTex) return cachedBlossomCardTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  // Hand-painted cluster of 5-petal stylized blossoms & leaves (neutral white so vertex/material color tints cleanly)
  const flowers: Array<[number, number, number]> = [
    [64, 42, 18],
    [40, 64, 15],
    [88, 66, 16],
    [56, 86, 14],
    [76, 84, 13],
    [64, 62, 15],
  ];
  for (const [fx, fy, fr] of flowers) {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2 + fx * 0.03;
      const px = fx + Math.cos(a) * (fr * 0.52);
      const py = fy + Math.sin(a) * (fr * 0.52);
      ctx.fillStyle = p % 2 === 0 ? '#FFFFFF' : '#F0EDF2';
      ctx.beginPath();
      ctx.ellipse(px, py, fr * 0.44, fr * 0.32, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FFECC4';
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBlossomCardTex = tex;
  return tex;
}

let cachedContactShadowGeo: THREE.CircleGeometry | null = null;
const cachedContactShadowMats = new Map<number, THREE.MeshBasicMaterial>();
const cachedEnvToonMats = new Map<string, THREE.Material>();
const cachedEnvBasicMats = new Map<string, THREE.MeshBasicMaterial>();
const cachedEnvStdMats = new Map<string, THREE.MeshStandardMaterial>();
const cachedEnvBoxGeos = new Map<string, THREE.BoxGeometry>();
const cachedEnvCylGeos = new Map<string, THREE.CylinderGeometry>();
const cachedEnvConeGeos = new Map<string, THREE.ConeGeometry>();
const cachedEnvTorusGeos = new Map<string, THREE.TorusGeometry>();
const cachedEnvCircleGeos = new Map<string, THREE.CircleGeometry>();
const cachedEnvPlaneGeos = new Map<string, THREE.PlaneGeometry>();
const cachedEnvSphereGeos = new Map<string, THREE.SphereGeometry>();

function getSharedEnvToonMat(colorHex: string): THREE.Material {
  let mat = cachedEnvToonMats.get(colorHex);
  if (!mat) {
    mat = new (THREE as any).MeshToonMaterial({
      color: colorHex,
      gradientMap: getEnvToonRamp(),
    }) as THREE.Material;
    cachedEnvToonMats.set(colorHex, mat);
  }
  return mat;
}

function getSharedEnvBasicMat(
  colorHex: string,
  transparent = false,
  opacity = 1,
  depthWrite = true,
  polyFactor = 0,
): THREE.MeshBasicMaterial {
  const key = `${colorHex}|${transparent ? 1 : 0}|${opacity}|${depthWrite ? 1 : 0}|${polyFactor}`;
  let m = cachedEnvBasicMats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent,
      opacity,
      depthWrite,
      polygonOffset: polyFactor !== 0,
      polygonOffsetFactor: polyFactor,
    });
    cachedEnvBasicMats.set(key, m);
  }
  return m;
}

function getSharedEnvStdMat(
  colorHex: string,
  emissiveHex = '#000000',
  emissiveIntensity = 0,
  metalness = 0,
  roughness = 0.5,
): THREE.MeshStandardMaterial {
  const key = `${colorHex}|${emissiveHex}|${emissiveIntensity}|${metalness}|${roughness}`;
  let m = cachedEnvStdMats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity,
      metalness,
      roughness,
    });
    cachedEnvStdMats.set(key, m);
  }
  return m;
}

function getSharedBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w}|${h}|${d}`;
  let g = cachedEnvBoxGeos.get(key);
  if (!g) {
    g = new THREE.BoxGeometry(w, h, d);
    cachedEnvBoxGeos.set(key, g);
  }
  return g;
}

function getSharedCylGeo(
  rt: number,
  rb: number,
  h: number,
  segs: number,
): THREE.CylinderGeometry {
  const key = `${rt}|${rb}|${h}|${segs}`;
  let g = cachedEnvCylGeos.get(key);
  if (!g) {
    g = new THREE.CylinderGeometry(rt, rb, h, segs);
    cachedEnvCylGeos.set(key, g);
  }
  return g;
}

function getSharedConeGeo(r: number, h: number, segs: number): THREE.ConeGeometry {
  const key = `${r}|${h}|${segs}`;
  let g = cachedEnvConeGeos.get(key);
  if (!g) {
    g = new THREE.ConeGeometry(r, h, segs);
    cachedEnvConeGeos.set(key, g);
  }
  return g;
}

function getSharedTorusGeo(
  r: number,
  tube: number,
  rSegs: number,
  tSegs: number,
): THREE.TorusGeometry {
  const key = `${r}|${tube}|${rSegs}|${tSegs}`;
  let g = cachedEnvTorusGeos.get(key);
  if (!g) {
    g = new THREE.TorusGeometry(r, tube, rSegs, tSegs);
    cachedEnvTorusGeos.set(key, g);
  }
  return g;
}

function getSharedCircleGeo(r: number, segs: number): THREE.CircleGeometry {
  const key = `${r}|${segs}`;
  let g = cachedEnvCircleGeos.get(key);
  if (!g) {
    g = new THREE.CircleGeometry(r, segs);
    cachedEnvCircleGeos.set(key, g);
  }
  return g;
}

function getSharedPlaneGeo(w: number, h: number): THREE.PlaneGeometry {
  const key = `${w}|${h}`;
  let g = cachedEnvPlaneGeos.get(key);
  if (!g) {
    g = new THREE.PlaneGeometry(w, h);
    cachedEnvPlaneGeos.set(key, g);
  }
  return g;
}

function getSharedSphereGeo(r: number, wSegs: number, hSegs: number): THREE.SphereGeometry {
  const key = `${r}|${wSegs}|${hSegs}`;
  let g = cachedEnvSphereGeos.get(key);
  if (!g) {
    g = new THREE.SphereGeometry(r, wSegs, hSegs);
    cachedEnvSphereGeos.set(key, g);
  }
  return g;
}

/** Lightweight soft contact shadow decal placed beneath props, benches, lanterns & trees (shares 1 geometry + bucketed materials) */
export function ContactShadow({
  radius = 0.85,
  opacity = 0.72,
  position = [0, 0.032, 0],
}: {
  radius?: number;
  opacity?: number;
  position?: [number, number, number];
}) {
  const diag = useDiagnosticRender();
  const geo = useMemo(() => {
    if (!cachedContactShadowGeo) {
      cachedContactShadowGeo = new THREE.CircleGeometry(1, 14);
    }
    return cachedContactShadowGeo;
  }, []);
  const mat = useMemo(() => {
    const bucket = Math.round(opacity * 20) / 20;
    let m = cachedContactShadowMats.get(bucket);
    if (!m) {
      m = new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        opacity: bucket,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      cachedContactShadowMats.set(bucket, m);
    }
    return m;
  }, [opacity]);
  if (diag.hideContactShadows) return null;
  return (
    <mesh
      geometry={geo}
      material={mat}
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[radius, radius, 1]}
      renderOrder={1}
    />
  );
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function makeTex(
  size: number,
  repeatX: number,
  repeatY: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  wrapS: THREE.Wrapping = THREE.RepeatWrapping,
  wrapT: THREE.Wrapping = THREE.RepeatWrapping,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Deterministic pseudo-random helper for stable seeded organic textures */
function seeded01(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates seamless toroidal Voronoi interlocking flagstones with varied stone sizes,
 * thin weathered crevices, selective moss seams, subtle bevel highlights & fine cracks.
 */
function buildInterlockingFlagstonesCanvas(
  size: number,
  stonePaletteHex: readonly string[],
  seamHex: string,
  mossHex: string,
  mossAmount: number,
  goldVeinHex: string | null,
  seedOffset: number,
  transparentEdgeFade = false,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  const palette = stonePaletteHex.map(hexToRgb);
  const seamRgb = hexToRgb(seamHex);
  const mossRgb = hexToRgb(mossHex);
  const goldRgb = goldVeinHex ? hexToRgb(goldVeinHex) : null;

  // 22 varied interlocking flagstone seeds unpacked into flat typed arrays for tight scalar inner loops
  const siteCount = 22;
  const sxArr = new Float32Array(siteCount);
  const syArr = new Float32Array(siteCount);
  const wSqArr = new Float32Array(siteCount);
  const colArr = new Uint8Array(siteCount);
  for (let i = 0; i < siteCount; i++) {
    const gx = i % 5;
    const gy = Math.floor(i / 5);
    const baseX = ((gx + 0.5) / 5) * size;
    const baseY = ((gy + 0.5) / 4.4) * size;
    const jx = (seeded01(i * 17 + seedOffset + 1) - 0.5) * (size * 0.21);
    const jy = (seeded01(i * 31 + seedOffset + 2) - 0.5) * (size * 0.22);
    const weight = 0.88 + seeded01(i * 13 + seedOffset + 3) * 0.26;
    sxArr[i] = (baseX + jx + size) % size;
    syArr[i] = (baseY + jy + size) % size;
    wSqArr[i] = weight * weight;
    colArr[i] = Math.floor(seeded01(i * 41 + seedOffset + 4) * palette.length);
  }

  const half = size * 0.5;
  const edgeMargin = size * 0.12;
  const edgeUpper = size - edgeMargin;
  const seamWidth = 3.1;
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let d1Sq = 1e18;
      let d2Sq = 1e18;
      let bestIdx = 0;
      let bestDx = 0;
      let bestDy = 0;

      for (let i = 0; i < siteCount; i++) {
        let dx = px - sxArr[i];
        let dy = py - syArr[i];
        if (!transparentEdgeFade) {
          if (dx > half) dx -= size;
          else if (dx < -half) dx += size;
        }
        if (dy > half) dy -= size;
        else if (dy < -half) dy += size;
        const dSq = (dx * dx + dy * dy) * wSqArr[i];
        if (dSq < d1Sq) {
          d2Sq = d1Sq;
          d1Sq = dSq;
          bestIdx = i;
          bestDx = dx;
          bestDy = dy;
        } else if (dSq < d2Sq) {
          d2Sq = dSq;
        }
      }

      const idx4 = (py * size + px) * 4;
      const siteX = sxArr[bestIdx];

      // For pathway flagstone decals, naturally drop outer-edge cells for organic irregular stone borders!
      if (transparentEdgeFade) {
        if (siteX < edgeMargin || siteX > edgeUpper || px < 10 || px >= size - 10) {
          data[idx4 + 3] = 0;
          continue;
        }
      }

      // Skip exact sqrt when difference guarantees pixel is deep inside slab (>8.5px from seam)
      const d1 = Math.sqrt(d1Sq);
      const maxBevelThreshold = d1 + 8.6;
      const edgeDist =
        d2Sq >= maxBevelThreshold * maxBevelThreshold
          ? 9.0
          : Math.sqrt(d2Sq) - d1;

      const grain =
        (Math.sin(px * 0.23 + py * 0.17) + Math.cos(px * 0.41 - py * 0.33)) *
        3.6;
      const mossWave =
        (Math.sin(px * 0.06 + seedOffset) * Math.cos(py * 0.07 - seedOffset) +
          1) *
        0.5;
      let r: number;
      let g: number;
      let b: number;
      let a = 255;

      if (edgeDist < seamWidth) {
        const useMoss = mossAmount > 0 && mossWave > 1 - mossAmount;
        if (goldRgb && edgeDist < 1.35 && mossWave > 0.62) {
          r = goldRgb[0];
          g = goldRgb[1];
          b = goldRgb[2];
        } else if (useMoss) {
          r = mossRgb[0] + grain;
          g = mossRgb[1] + grain;
          b = mossRgb[2] + grain;
        } else {
          r = seamRgb[0] + grain * 0.6;
          g = seamRgb[1] + grain * 0.6;
          b = seamRgb[2] + grain * 0.6;
        }
        if (transparentEdgeFade && edgeDist < 1.2) {
          a = 215;
        }
      } else {
        const base = palette[colArr[bestIdx]];
        let bevel = 0;
        if (edgeDist < 8.5) {
          const rimT = 1 - (edgeDist - seamWidth) / (8.5 - seamWidth);
          const dir =
            -(bestDx + bestDy) /
            Math.max(1, Math.sqrt(bestDx * bestDx + bestDy * bestDy));
          bevel = dir * rimT * 13 - rimT * 4;
        }
        const mottle =
          Math.sin((px + bestIdx * 13) * 0.075) *
          Math.cos((py + bestIdx * 9) * 0.085) *
          5.5;
        r = base[0] + bevel + mottle + grain;
        g = base[1] + bevel + mottle + grain;
        b = base[2] + bevel + mottle + grain;

        if (mossAmount > 0 && edgeDist < 6.2 && mossWave > 1 - mossAmount * 0.85) {
          const mt = (1 - (edgeDist - seamWidth) / (6.2 - seamWidth)) * 0.35;
          r = r * (1 - mt) + mossRgb[0] * mt;
          g = g * (1 - mt) + mossRgb[1] * mt;
          b = b * (1 - mt) + mossRgb[2] * mt;
        }
      }

      data[idx4] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx4 + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx4 + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx4 + 3] = a;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Delicate weathered hairline cracks on a few select flagstones
  ctx.strokeStyle = 'rgba(42, 46, 52, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < siteCount; i += 4) {
    const sx = sxArr[i];
    const sy = syArr[i];
    if (transparentEdgeFade && (sx < size * 0.16 || sx > size * 0.84)) continue;
    ctx.beginPath();
    ctx.moveTo(sx - 10, sy - 4);
    ctx.lineTo(sx - 1, sy + 3);
    ctx.lineTo(sx + 9, sy - 2);
    ctx.stroke();
  }

  return canvas;
}

/** Draws a seamless toroidal radial soft spot so grass/water textures never show tile seams */
function drawWrappedBlob(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: number,
  y: number,
  r: number,
  rgbaInner: string,
  rgbaOuter: string,
) {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      const cx = x + ox;
      const cy = y + oy;
      if (cx + r < 0 || cx - r > w || cy + r < 0 || cy - r > h) continue;
      const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, rgbaInner);
      g.addColorStop(1, rgbaOuter);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Shared region-independent textures (neutral roof, wood, windows, signage boards, portal) */
function getSharedBaseTextures(): SharedBaseTextures {
  if (cachedSharedBase) return cachedSharedBase;

  // 1. Neutral Light-Mid Controllable Ceramic Roof Tiles (allows rich roofColor tinting without turning black!)
  const tiledRoof = makeTex(256, 3, 2, (ctx, w, h) => {
    ctx.fillStyle = '#B4BAC4';
    ctx.fillRect(0, 0, w, h);
    const rows = 8;
    const cols = 7;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      const off = (r % 2) * (cw * 0.48);
      // Soft overlapping course shadow lip
      ctx.fillStyle = 'rgba(40, 46, 60, 0.34)';
      ctx.fillRect(0, y + rh - 5, w, 5);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off;
        const v = (r * 5 + c * 3 + 12) % 4;
        ctx.fillStyle =
          v === 0
            ? '#D8DCE3'
            : v === 1
              ? '#CBD0D8'
              : v === 2
                ? '#E0E3E8'
                : '#C2C7D0';
        ctx.fillRect(x + 1.5, y + 1, cw - 3, rh - 5);
        // Sculpted ceramic barrel-tile highlight & groove
        ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.fillRect(x + 3.5, y + 2, 5, rh - 8);
        ctx.fillStyle = 'rgba(54, 62, 78, 0.28)';
        ctx.fillRect(x + cw - 3.5, y + 1, 2.5, rh - 5);
        // Gently curved lower tile edge highlight
        ctx.fillStyle = 'rgba(255, 252, 244, 0.22)';
        ctx.fillRect(x + 2, y + rh - 7, cw - 4, 2);
      }
    }
    // Delicate natural weathering flecks
    for (let i = 0; i < 85; i++) {
      const px = (i * 53) % w;
      const py = (i * 79) % h;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(119, 163, 109, 0.14)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(px, py, 3, 2);
    }
  });

  // 2. Neutral-Warm Hand-Painted Timber Planks (clean tint control for Warm Wood & Warm Timber)
  const woodBeam = makeTex(256, 2, 2, (ctx, w, h) => {
    ctx.fillStyle = '#C4A286';
    ctx.fillRect(0, 0, w, h);
    const planks = 6;
    const ph = h / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * ph;
      ctx.fillStyle =
        p % 3 === 0 ? '#CEAE92' : p % 2 === 0 ? '#BFA085' : '#D5B69A';
      ctx.fillRect(0, y + 1, w, ph - 2);
      ctx.fillStyle = 'rgba(73, 56, 47, 0.42)';
      ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(255, 240, 215, 0.18)';
      ctx.fillRect(0, y + 2.5, w, 2);
    }
    ctx.strokeStyle = 'rgba(92, 66, 48, 0.24)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 44; i++) {
      const yy = (i * 7 + (i % 3) * 2) % h;
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.bezierCurveTo(w * 0.32, yy + 2.5, w * 0.68, yy - 2.5, w, yy);
      ctx.stroke();
    }
  });

  // 3. Warm Shoji / Mullion Window Lattice
  const windowLattice = makeTex(128, 1, 1, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#FFF0D7');
    grad.addColorStop(0.58, '#F1C57D');
    grad.addColorStop(1, '#CE9B60');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#49382F';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w / 2, 0);
    ctx.lineTo(w / 2, h);
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();
  });

  // 4. Mission Guild Noticeboard
  const parchmentBoard = makeTex(256, 1, 1, (ctx, w, h) => {
    ctx.fillStyle = '#49382F';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#765442';
    ctx.fillRect(14, 14, w - 28, h - 28);
    const notes: Array<[number, number, number, number, string, string]> = [
      [24, 24, 68, 86, '#FFF0D7', '#B97078'],
      [102, 22, 74, 66, '#F2E7D0', '#F1C57D'],
      [184, 30, 50, 82, '#E2DAC6', '#77A36D'],
      [30, 124, 84, 96, '#ECE4D2', '#59687D'],
      [124, 98, 106, 122, '#FFF0D7', '#8274A7'],
    ];
    for (const [nx, ny, nw, nh, col, badge] of notes) {
      ctx.fillStyle = col;
      ctx.fillRect(nx, ny, nw, nh);
      ctx.strokeStyle = '#765442';
      ctx.lineWidth = 2;
      ctx.strokeRect(nx, ny, nw, nh);
      ctx.fillStyle = badge;
      ctx.fillRect(nx + nw * 0.5 - 5, ny + 5, 10, 10);
      ctx.fillStyle = '#49382F';
      for (let ly = ny + 22; ly < ny + nh - 12; ly += 11) {
        ctx.fillRect(nx + 8, ly, nw - 18, 3);
      }
    }
    ctx.strokeStyle = '#B97078';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(138, 200);
    ctx.quadraticCurveTo(175, 158, 214, 126);
    ctx.stroke();
  });

  // 5. Stocked Archive Bookshelf
  const bookshelf = makeTex(256, 1, 1, (ctx, w, h) => {
    ctx.fillStyle = '#49382F';
    ctx.fillRect(0, 0, w, h);
    const shelves = 4;
    const sh = h / shelves;
    const bookColors = [
      '#59687D',
      '#355C49',
      '#B97078',
      '#8274A7',
      '#B88967',
      '#83BCCB',
      '#D5D1BE',
      '#34364F',
    ];
    for (let s = 0; s < shelves; s++) {
      const y = s * sh;
      ctx.fillStyle = '#261D19';
      ctx.fillRect(10, y + 6, w - 20, sh - 12);
      let bx = 14;
      let idx = s * 5;
      while (bx < w - 24) {
        const bw = 12 + ((idx * 7) % 10);
        const bh = sh - 18 - ((idx * 5) % 10);
        ctx.fillStyle = bookColors[idx % bookColors.length];
        ctx.fillRect(bx, y + sh - 8 - bh, bw - 2, bh);
        ctx.fillStyle = 'rgba(241, 197, 125, 0.55)';
        ctx.fillRect(bx + 1, y + sh - 8 - bh + 6, bw - 4, 2.5);
        bx += bw;
        idx++;
      }
      ctx.fillStyle = '#765442';
      ctx.fillRect(0, y + sh - 8, w, 8);
    }
  });

  // 6. Controlled Celestial Portal Veil
  const portalSwirl = makeTex(256, 1, 1, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, cx);
    grad.addColorStop(0, '#A9D6E0');
    grad.addColorStop(0.28, '#6687A4');
    grad.addColorStop(0.62, '#5C5080');
    grad.addColorStop(1, '#22263A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(230, 201, 139, 0.36)';
    ctx.lineWidth = 2.4;
    for (let r = 24; r < 116; r += 22) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, (r % 5) * 0.4, (r % 5) * 0.4 + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(230, 201, 139, 0.62)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = cx + Math.cos(a) * 82;
      const y = cy + Math.sin(a) * 82;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  });

  cachedSharedBase = {
    tiledRoof,
    woodBeam,
    windowLattice,
    parchmentBoard,
    bookshelf,
    portalSwirl,
  };
  return cachedSharedBase;
}

/**
 * Returns a cached environment-specific texture pack ('HQ', 'LANTERN_CROSSING', 'CELESTIAL_SANCTUARY').
 * Defaults to 'HQ' for full backwards compatibility.
 */
export function getEnvTextures(region: EnvRegionId = 'HQ'): EnvTexturePack {
  const cached = cachedRegionPacks.get(region);
  if (cached) return cached;
  const texT0 = typeof performance !== 'undefined' ? performance.now() : 0;

  const base = getSharedBaseTextures();

  // Region-specific palettes (Celestial Wildlands & Storybook 3D across all 7 environments)
  const cfg =
    region === 'LANTERN_CROSSING'
      ? {
          stonePalette: ['#CFCBC0', '#C6C4B5', '#B7B5A7', '#D6D3C6', '#A8ABB0'],
          seamHex: '#485D76',
          mossHex: '#628E59',
          mossAmt: 0.32,
          goldVein: null as string | null,
          wallPalette: ['#CCC9BC', '#C6C4B5', '#B6B4A6', '#D7D4C7'],
          wallMortar: 'rgba(72, 93, 118, 0.44)',
          grassBase: '#4B744F',
          grassBlobs: [
            ['rgba(41, 75, 67, 0.65)', 'rgba(41, 75, 67, 0)'],
            ['rgba(98, 142, 89, 0.65)', 'rgba(98, 142, 89, 0)'],
            ['rgba(162, 183, 123, 0.52)', 'rgba(162, 183, 123, 0)'],
          ],
          flowerCols: ['#D78FA5', '#F1C57D', '#F7EBD7'],
          waterDeep: '#244A5B',
          waterMid: '#3C7588',
          waterLight: '#83CBD3',
          waterGlint: 'rgba(241, 197, 125, 0.46)',
          seed: 37,
        }
      : region === 'MOON_GARDEN'
        ? {
            stonePalette: ['#7B98A4', '#6B8B99', '#8EAAB2', '#5E7C8D', '#9BB5BC'],
            seamHex: '#283C52',
            mossHex: '#5D8E8C',
            mossAmt: 0.34,
            goldVein: '#A4C9C0',
            wallPalette: ['#7A96A3', '#6B8694', '#8FA8B3', '#5A7585'],
            wallMortar: 'rgba(32, 44, 67, 0.52)',
            grassBase: '#325464',
            grassBlobs: [
              ['rgba(56, 92, 117, 0.65)', 'rgba(56, 92, 117, 0)'],
              ['rgba(107, 159, 164, 0.55)', 'rgba(107, 159, 164, 0)'],
              ['rgba(164, 201, 192, 0.4)', 'rgba(164, 201, 192, 0)'],
            ],
            flowerCols: ['#A4C9C0', '#DCE8D1', '#7CC6DF'],
            waterDeep: '#202C43',
            waterMid: '#385C75',
            waterLight: '#6B9FA4',
            waterGlint: 'rgba(220, 232, 209, 0.45)',
            seed: 53,
          }
        : region === 'CRIMSON_SHRINE'
          ? {
              stonePalette: ['#A8877A', '#9A786D', '#B69584', '#8A6B63', '#C1A491'],
              seamHex: '#4A2F36',
              mossHex: '#8E4B45',
              mossAmt: 0.22,
              goldVein: '#DAA15D',
              wallPalette: ['#A88B7D', '#977A6E', '#B69989', '#8A6F64'],
              wallMortar: 'rgba(56, 38, 48, 0.5)',
              grassBase: '#6E453E',
              grassBlobs: [
                ['rgba(116, 63, 66, 0.62)', 'rgba(116, 63, 66, 0)'],
                ['rgba(182, 106, 78, 0.52)', 'rgba(182, 106, 78, 0)'],
                ['rgba(218, 161, 93, 0.36)', 'rgba(218, 161, 93, 0)'],
              ],
              flowerCols: ['#DAA15D', '#EED2A1', '#C64C45'],
              waterDeep: '#3E2B38',
              waterMid: '#6E4A56',
              waterLight: '#A87478',
              waterGlint: 'rgba(238, 210, 161, 0.4)',
              seed: 67,
            }
          : region === 'FORGOTTEN_STATION'
            ? {
                stonePalette: ['#969A96', '#888E8C', '#A6A69B', '#7B8384', '#B4B0A0'],
                seamHex: '#3A464E',
                mossHex: '#6F827B',
                mossAmt: 0.3,
                goldVein: null as string | null,
                wallPalette: ['#9B9E98', '#8B908D', '#ABA99C', '#7C8384'],
                wallMortar: 'rgba(41, 52, 61, 0.5)',
                grassBase: '#576B65',
                grassBlobs: [
                  ['rgba(83, 99, 107, 0.58)', 'rgba(83, 99, 107, 0)'],
                  ['rgba(130, 149, 143, 0.52)', 'rgba(130, 149, 143, 0)'],
                  ['rgba(185, 179, 160, 0.32)', 'rgba(185, 179, 160, 0)'],
                ],
                flowerCols: ['#D7C6AB', '#B9B3A0', '#E8C58E'],
                waterDeep: '#29343D',
                waterMid: '#485B63',
                waterLight: '#7A9296',
                waterGlint: 'rgba(215, 198, 171, 0.36)',
                seed: 79,
              }
            : region === 'GLASS_SANCTUARY' || region === 'CELESTIAL_SANCTUARY'
              ? {
                  stonePalette: ['#C9CDDA', '#B8BCC6', '#A7B5C9', '#99A7BE', '#D6D4E2'],
                  seamHex: '#434966',
                  mossHex: '#7779A7',
                  mossAmt: 0.1,
                  goldVein: '#E6C98B',
                  wallPalette: ['#C4C7D4', '#B0B8C9', '#9FAAC0', '#D1CBDD'],
                  wallMortar: 'rgba(52, 50, 79, 0.48)',
                  grassBase: '#546E78',
                  grassBlobs: [
                    ['rgba(119, 121, 167, 0.45)', 'rgba(119, 121, 167, 0)'],
                    ['rgba(167, 189, 213, 0.45)', 'rgba(167, 189, 213, 0)'],
                    ['rgba(131, 188, 203, 0.35)', 'rgba(131, 188, 203, 0)'],
                  ],
                  flowerCols: ['#A7BDD5', '#F0E5CD', '#D1CBDD'],
                  waterDeep: '#3E4668',
                  waterMid: '#688AA8',
                  waterLight: '#A7BDD5',
                  waterGlint: 'rgba(240, 229, 205, 0.46)',
                  seed: 91,
                }
              : {
                  // HQ — Warden Haven Springtime Storybook Palette
                  stonePalette: ['#DCD8C6', '#D5D1BE', '#C9C4B0', '#E4DFCE', '#C2BFA9'],
                  seamHex: '#7A796D',
                  mossHex: '#6A9460',
                  mossAmt: 0.32,
                  goldVein: null as string | null,
                  wallPalette: ['#DDD9C8', '#D5D1BE', '#C8C4B2', '#E5E1D2'],
                  wallMortar: 'rgba(92, 92, 82, 0.42)',
                  grassBase: '#5B8A56',
                  grassBlobs: [
                    ['rgba(53, 92, 73, 0.62)', 'rgba(53, 92, 73, 0)'],
                    ['rgba(119, 163, 109, 0.68)', 'rgba(119, 163, 109, 0)'],
                    ['rgba(164, 198, 136, 0.48)', 'rgba(164, 198, 136, 0)'],
                  ],
                  flowerCols: ['#EAB0C5', '#FFF0D7', '#F2C6B6'],
                  waterDeep: '#367584',
                  waterMid: '#549AB0',
                  waterLight: '#83BCCB',
                  waterGlint: 'rgba(255, 240, 215, 0.42)',
                  seed: 11,
                };

  // A. Tightly Interlocking Irregular Flagstones (Ground Surface)
  const paverCanvas = buildInterlockingFlagstonesCanvas(
    256,
    cfg.stonePalette,
    cfg.seamHex,
    cfg.mossHex,
    cfg.mossAmt,
    cfg.goldVein,
    cfg.seed,
    false,
  );
  const stonePaver = new THREE.CanvasTexture(paverCanvas);
  stonePaver.wrapS = stonePaver.wrapT = THREE.RepeatWrapping;
  stonePaver.repeat.set(6, 6);
  stonePaver.colorSpace = THREE.SRGBColorSpace;

  // B. Continuous Feathered-Edge Flagstone Pathway Decal (for StonePathway())
  const pathCanvas = buildInterlockingFlagstonesCanvas(
    256,
    region === 'HQ'
      ? ['#E6E1CF', '#DBD6C2', '#CFCAB6', '#ECE7D7']
      : region === 'LANTERN_CROSSING'
        ? ['#C2AD9A', '#B5A08E', '#A89483', '#CCB8A4']
        : ['#CDD1DA', '#B8BCC6', '#A7B1C0', '#DCE0E8'],
    cfg.seamHex,
    cfg.mossHex,
    cfg.mossAmt * 0.7,
    cfg.goldVein,
    cfg.seed + 5,
    true,
  );
  const pathwayFlagstone = new THREE.CanvasTexture(pathCanvas);
  pathwayFlagstone.wrapS = THREE.ClampToEdgeWrapping;
  pathwayFlagstone.wrapT = THREE.RepeatWrapping;
  pathwayFlagstone.colorSpace = THREE.SRGBColorSpace;

  // B2. Natural Feathered Earth & Moss Woodland Trail (for wildland clearings & grove footpaths)
  const earthTrail = makeTex(
    256,
    1,
    1,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0.0, 'rgba(138, 102, 74, 0)');
      grad.addColorStop(0.16, 'rgba(154, 114, 82, 0.78)');
      grad.addColorStop(0.5, 'rgba(169, 120, 85, 0.94)');
      grad.addColorStop(0.84, 'rgba(154, 114, 82, 0.78)');
      grad.addColorStop(1.0, 'rgba(138, 102, 74, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Painterly warm soil mottling & moss-verge flecks
      for (let i = 0; i < 42; i++) {
        const bx = w * (0.18 + seeded01(i * 17 + cfg.seed) * 0.64);
        const by = seeded01(i * 29 + cfg.seed) * h;
        const br = 8 + seeded01(i * 13) * 18;
        drawWrappedBlob(
          ctx,
          w,
          h,
          bx,
          by,
          br,
          i % 3 === 0 ? 'rgba(209, 179, 150, 0.25)' : 'rgba(98, 70, 50, 0.22)',
          'rgba(120, 88, 62, 0)',
        );
      }
      // Small embedded flat trail stones
      for (let s = 0; s < 16; s++) {
        const sx = w * (0.24 + seeded01(s * 37 + cfg.seed) * 0.52);
        const sy = seeded01(s * 53 + cfg.seed) * h;
        ctx.fillStyle = s % 2 === 0 ? '#C6C4B5' : '#A9A89B';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8 + (s % 4) * 3, 5 + (s % 3) * 2, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    THREE.ClampToEdgeWrapping,
    THREE.RepeatWrapping,
  );

  // C. Dressed Architectural Stone Wall
  const stoneWall = makeTex(256, 2, 2, (ctx, w, h) => {
    ctx.fillStyle = cfg.wallPalette[2];
    ctx.fillRect(0, 0, w, h);
    const rows = 6;
    const cols = 4;
    const rh = h / rows;
    const cw = w / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.48);
      for (let c = -1; c <= cols; c++) {
        const x = c * cw + off;
        const y = r * rh;
        const shade = (r * 5 + c * 3 + 9) % cfg.wallPalette.length;
        ctx.fillStyle = cfg.wallPalette[shade];
        ctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
        ctx.strokeStyle = cfg.wallMortar;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.8, y + 0.8, cw - 1.6, rh - 1.6);
        ctx.strokeStyle = 'rgba(255, 248, 236, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 2.5, y + rh - 3);
        ctx.lineTo(x + 2.5, y + 2.5);
        ctx.lineTo(x + cw - 3, y + 2.5);
        ctx.stroke();
      }
    }
  });

  // D. Region-Distinct Handcrafted Plaza Stone Paving
  const plazaStone = makeTex(512, 1, 1, (ctx, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    ctx.fillStyle = cfg.stonePalette[1];
    ctx.fillRect(0, 0, w, h);

    if (region === 'CELESTIAL_SANCTUARY') {
      // Pale Marble & Ancient Slate Ceremonial Dais with Engraved Celestial Rings & Antique Gold Compass
      const rings = [
        {rIn: 24, rOut: 92, segs: 8, cols: ['#C5C9D3', '#B8BCC6']},
        {rIn: 98, rOut: 168, segs: 16, cols: ['#9DA7B8', '#B8BCC6', '#8C98AB']},
        {rIn: 174, rOut: 226, segs: 24, cols: ['#B8BCC6', '#CFD3DC', '#9FA9BA']},
        {rIn: 230, rOut: 254, segs: 32, cols: ['#4C596D', '#647486']},
      ];
      for (const ring of rings) {
        for (let s = 0; s < ring.segs; s++) {
          const a0 = (s / ring.segs) * Math.PI * 2 + 0.01;
          const a1 = ((s + 1) / ring.segs) * Math.PI * 2 - 0.01;
          ctx.fillStyle = ring.cols[s % ring.cols.length];
          ctx.beginPath();
          ctx.arc(cx, cy, ring.rOut, a0, a1);
          ctx.arc(cx, cy, ring.rIn, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(48, 55, 71, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      // Engraved Antique Gold & Spirit Cyan Celestial Rings
      ctx.strokeStyle = 'rgba(230, 201, 139, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 171, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(131, 188, 203, 0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
        ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
        ctx.stroke();
      }
    } else if (region === 'LANTERN_CROSSING') {
      // Twilight Festival Stone Crossroads with Slate-Blue Rim & Lantern Gold Cardinal Accents
      const rings = [
        {rIn: 36, rOut: 108, segs: 10, cols: ['#B5A08E', '#A89483', '#C1AC99']},
        {rIn: 112, rOut: 176, segs: 16, cols: ['#A28E7E', '#B39F8E', '#978577']},
        {rIn: 180, rOut: 228, segs: 20, cols: ['#A89483', '#B8A492']},
        {rIn: 230, rOut: 254, segs: 28, cols: ['#59687D', '#4A576B']},
      ];
      for (const ring of rings) {
        for (let s = 0; s < ring.segs; s++) {
          const a0 = (s / ring.segs) * Math.PI * 2 + 0.012;
          const a1 = ((s + 1) / ring.segs) * Math.PI * 2 - 0.012;
          ctx.fillStyle = ring.cols[s % ring.cols.length];
          ctx.beginPath();
          ctx.arc(cx, cy, ring.rOut, a0, a1);
          ctx.arc(cx, cy, ring.rIn, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(52, 54, 79, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(241, 197, 125, 0.45)';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
        ctx.lineTo(cx + Math.cos(a) * 224, cy + Math.sin(a) * 224);
        ctx.stroke();
      }
    } else {
      // Warden Haven Springtime Stone Plaza: Alternating Warm Cream & Natural Stone Segments + Warden Diamond
      const rings = [
        {rIn: 60, rOut: 118, segs: 12, cols: ['#E5DFCC', '#D5D1BE', '#DDD8C6']},
        {rIn: 122, rOut: 182, segs: 16, cols: ['#D5D1BE', '#E4DEC9', '#C9C4B1']},
        {rIn: 186, rOut: 230, segs: 24, cols: ['#DCD7C5', '#CFCAB7', '#E6E0CE']},
        {rIn: 232, rOut: 254, segs: 32, cols: ['#9E9A8B', '#AEAA9A']},
      ];
      for (const ring of rings) {
        for (let s = 0; s < ring.segs; s++) {
          const a0 = (s / ring.segs) * Math.PI * 2 + 0.01;
          const a1 = ((s + 1) / ring.segs) * Math.PI * 2 - 0.01;
          ctx.fillStyle = ring.cols[s % ring.cols.length];
          ctx.beginPath();
          ctx.arc(cx, cy, ring.rOut, a0, a1);
          ctx.arc(cx, cy, ring.rIn, a1, a0, true);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(116, 114, 102, 0.34)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      // Subtle Restrained Warm Wood / Ochre Warden Compass Motifs
      ctx.strokeStyle = 'rgba(184, 137, 103, 0.42)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 120, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const dx = cx + Math.cos(a) * 152;
        const dy = cy + Math.sin(a) * 152;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(184, 137, 103, 0.48)' : 'rgba(119, 163, 109, 0.38)';
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(a + Math.PI / 4);
        ctx.fillRect(-6, -6, 12, 12);
        ctx.restore();
      }
      // Delicate Spring Moss Accents Near Planter & Outer Curb
      for (let m = 0; m < 36; m++) {
        const a = (m * 1.9) % (Math.PI * 2);
        const r = m % 2 === 0 ? 72 + (m % 5) * 6 : 216 + (m % 4) * 5;
        ctx.fillStyle = 'rgba(119, 163, 109, 0.32)';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 4 + (m % 3) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // E. Organic Watercolor Meadow Grass (zero linear stripes!)
  const grassPatch = makeTex(256, 2.5, 2.5, (ctx, w, h) => {
    ctx.fillStyle = cfg.grassBase;
    ctx.fillRect(0, 0, w, h);

    // Layered toroidal soft-brush tonal patches
    for (let i = 0; i < 28; i++) {
      const bx = seeded01(i * 19 + cfg.seed) * w;
      const by = seeded01(i * 29 + cfg.seed + 3) * h;
      const br = 24 + seeded01(i * 43 + cfg.seed) * 40;
      const [inner, outer] = cfg.grassBlobs[i % cfg.grassBlobs.length];
      drawWrappedBlob(ctx, w, h, bx, by, br, inner, outer);
    }

    // Irregular curved hand-painted grass tufts (NOT straight vertical stripes)
    for (let i = 0; i < 110; i++) {
      const gx = seeded01(i * 11 + cfg.seed + 7) * w;
      const gy = seeded01(i * 23 + cfg.seed + 9) * h;
      const lean = (seeded01(i * 37) - 0.5) * 7;
      const gh = 5 + seeded01(i * 41) * 5;
      ctx.strokeStyle =
        i % 3 === 0
          ? 'rgba(53, 92, 73, 0.52)'
          : i % 3 === 1
            ? 'rgba(150, 192, 128, 0.45)'
            : 'rgba(119, 163, 109, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + lean * 0.5, gy - gh * 0.6, gx + lean, gy - gh);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gx + 2, gy);
      ctx.quadraticCurveTo(gx + 2 - lean * 0.4, gy - gh * 0.5, gx + 2 - lean * 0.8, gy - gh * 0.85);
      ctx.stroke();
    }

    // Scattered tiny wildflowers & fallen blossom petals
    for (let f = 0; f < 26; f++) {
      const fx = seeded01(f * 59 + cfg.seed) * w;
      const fy = seeded01(f * 67 + cfg.seed) * h;
      ctx.fillStyle = cfg.flowerCols[f % cfg.flowerCols.length];
      ctx.beginPath();
      ctx.ellipse(fx, fy, 2.6, 1.8, f * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // F. Storybook Stylized Water Texture (depth gradient + organic caustic loops + glints)
  const waterRipples = makeTex(256, 2, 2, (ctx, w, h) => {
    ctx.fillStyle = cfg.waterMid;
    ctx.fillRect(0, 0, w, h);

    // Soft underwater depth variation patches
    for (let i = 0; i < 18; i++) {
      const bx = seeded01(i * 17 + cfg.seed + 2) * w;
      const by = seeded01(i * 31 + cfg.seed + 5) * h;
      const br = 28 + seeded01(i * 13) * 42;
      const isDeep = i % 2 === 0;
      const [r, g, b] = hexToRgb(isDeep ? cfg.waterDeep : cfg.waterLight);
      drawWrappedBlob(
        ctx,
        w,
        h,
        bx,
        by,
        br,
        `rgba(${r},${g},${b},${isDeep ? 0.42 : 0.3})`,
        `rgba(${r},${g},${b},0)`,
      );
    }

    // Organic interlocking storybook caustic / ripple rings (wrapped seamlessly)
    for (let i = 0; i < 24; i++) {
      const rx = seeded01(i * 41 + cfg.seed) * w;
      const ry = seeded01(i * 53 + cfg.seed) * h;
      const radX = 14 + seeded01(i * 19) * 20;
      const radY = 8 + seeded01(i * 23) * 10;
      const aStart = seeded01(i * 7) * Math.PI * 2;
      const aSpan = 1.1 + seeded01(i * 11) * 1.4;
      for (const ox of [-w, 0, w]) {
        for (const oy of [-h, 0, h]) {
          const cx = rx + ox;
          const cy = ry + oy;
          if (cx + radX < 0 || cx - radX > w || cy + radY < 0 || cy - radY > h)
            continue;
          ctx.strokeStyle =
            i % 3 === 0 ? cfg.waterGlint : 'rgba(232, 246, 248, 0.28)';
          ctx.lineWidth = i % 3 === 0 ? 1.8 : 1.3;
          ctx.beginPath();
          ctx.ellipse(cx, cy, radX, radY, 0, aStart, aStart + aSpan);
          ctx.stroke();
        }
      }
    }

    // Subtle tiny sunlit / lantern water sparkles
    ctx.fillStyle = 'rgba(255, 250, 238, 0.48)';
    for (let s = 0; s < 28; s++) {
      const sx = seeded01(s * 73 + cfg.seed) * w;
      const sy = seeded01(s * 89 + cfg.seed) * h;
      ctx.fillRect(sx, sy, 4, 1.5);
    }
  });

  const pack: EnvTexturePack = {
    tiledRoof: base.tiledRoof,
    woodBeam: base.woodBeam,
    stoneWall,
    stonePaver,
    pathwayFlagstone,
    earthTrail,
    plazaStone,
    grassPatch,
    windowLattice: base.windowLattice,
    parchmentBoard: base.parchmentBoard,
    bookshelf: base.bookshelf,
    waterRipples,
    portalSwirl: base.portalSwirl,
  };
  cachedRegionPacks.set(region, pack);
  if (typeof performance !== 'undefined') {
    perfMonitor.markExpensiveOp(
      'ENV_TEXTURE_GEN',
      performance.now() - texT0,
      region,
    );
  }
  return pack;
}

/**
 * Returns an independent lightweight clone of the region's water texture sharing
 * the exact same cached canvas image (zero redraw cost) with its own `.offset` & `.repeat`,
 * properly disposed on unmount so ponds, basins & canals never interfere with each other.
 */
export function useAnimatedWaterTexture(
  region: EnvRegionId,
  repeatX = 2,
  repeatY = 2,
): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const src = getEnvTextures(region).waterRipples;
    const clone = src.clone();
    clone.wrapS = clone.wrapT = THREE.RepeatWrapping;
    clone.repeat.set(repeatX, repeatY);
    clone.colorSpace = THREE.SRGBColorSpace;
    clone.needsUpdate = true;
    return clone;
  }, [region, repeatX, repeatY]);

  useEffect(() => {
    return () => {
      tex.dispose();
    };
  }, [tex]);

  return tex;
}

/** Crisp pixel-art signboard with native nearest-neighbour icon + typography */
export function getSignboardTexture(
  title: string,
  subtitle: string,
  accentHex: string,
  iconKind: SignIconKind = 'guild',
): THREE.CanvasTexture {
  const key = `${title}|${subtitle}|${accentHex}|${iconKind}`;
  const existing = signTexCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = '#49382F';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#232D3F';
  ctx.fillRect(6, 6, 244, 84);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 80);

  const px = 20;
  const py = 26;
  ctx.fillStyle = '#161E2D';
  ctx.fillRect(px - 4, py - 4, 48, 48);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2;
  ctx.strokeRect(px - 4, py - 4, 48, 48);

  if (iconKind === 'forge') {
    ctx.fillStyle = '#D5D1BE';
    ctx.fillRect(px + 6, py + 24, 28, 6);
    ctx.fillRect(px + 12, py + 30, 16, 6);
    ctx.fillRect(px + 4, py + 24, 6, 4);
    ctx.fillStyle = '#F1C57D';
    ctx.fillRect(px + 10, py + 6, 18, 8);
    ctx.fillStyle = '#B88967';
    ctx.fillRect(px + 17, py + 14, 4, 10);
  } else if (iconKind === 'guild') {
    ctx.fillStyle = '#F1C57D';
    ctx.fillRect(px + 8, py + 6, 24, 20);
    ctx.fillRect(px + 12, py + 26, 16, 6);
    ctx.fillRect(px + 16, py + 32, 8, 4);
    ctx.fillStyle = '#FFF0D7';
    ctx.fillRect(px + 18, py + 10, 4, 16);
    ctx.fillRect(px + 12, py + 16, 16, 4);
  } else if (iconKind === 'archive') {
    ctx.fillStyle = '#8274A7';
    ctx.fillRect(px + 4, py + 10, 32, 22);
    ctx.fillStyle = '#FFF0D7';
    ctx.fillRect(px + 7, py + 13, 12, 16);
    ctx.fillRect(px + 21, py + 13, 12, 16);
    ctx.fillStyle = '#E6C98B';
    ctx.fillRect(px + 19, py + 12, 2, 18);
  } else if (iconKind === 'dojo') {
    ctx.fillStyle = '#FFF0D7';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(px + 6 + i * 4, py + 6 + i * 4, 6, 6);
      ctx.fillRect(px + 28 - i * 4, py + 6 + i * 4, 6, 6);
    }
    ctx.fillStyle = '#B97078';
    ctx.fillRect(px + 16, py + 16, 8, 8);
  } else if (iconKind === 'garden') {
    ctx.fillStyle = '#77A36D';
    ctx.fillRect(px + 18, py + 18, 4, 16);
    ctx.fillRect(px + 12, py + 22, 6, 4);
    ctx.fillRect(px + 22, py + 24, 6, 4);
    ctx.fillStyle = '#EAB0C5';
    ctx.fillRect(px + 14, py + 8, 12, 10);
    ctx.fillStyle = '#FFF0D7';
    ctx.fillRect(px + 18, py + 11, 4, 4);
  } else {
    ctx.fillStyle = '#B8BCC6';
    ctx.fillRect(px + 6, py + 6, 28, 6);
    ctx.fillRect(px + 8, py + 12, 6, 22);
    ctx.fillRect(px + 26, py + 12, 6, 22);
    ctx.fillStyle = '#83BCCB';
    ctx.fillRect(px + 15, py + 14, 10, 16);
  }

  ctx.fillStyle = '#FFF0D7';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 76, 39);

  ctx.fillStyle = accentHex;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(subtitle, 76, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  signTexCache.set(key, tex);
  return tex;
}

// ============================================================================
// REUSABLE VILLAGE ARCHITECTURE COMPONENTS (CELESTIAL STORYBOOK 3D)
// ============================================================================

/** Layered Japanese/fantasy tiled roof with shared camera-aware occlusion & original material restoration */
export function TiledRoof({
  width,
  depth,
  height = 1.45,
  position = [0, 0, 0],
  roofColor = '#4D5C73',
  trimColor = '#FFF0D7',
  finialColor = '#E6C98B',
  castShadow = true,
  enableOcclusion = false,
  occludeOpacityRef,
}: {
  width: number;
  depth: number;
  height?: number;
  position?: [number, number, number];
  roofColor?: string;
  trimColor?: string;
  finialColor?: string;
  castShadow?: boolean;
  enableOcclusion?: boolean;
  occludeOpacityRef?: React.MutableRefObject<number>;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures().tiledRoof, []);
  const groupRef = useRef<THREE.Group>(null);
  const cachedMatsRef = useRef<THREE.Material[]>([]);
  const lastOpRef = useRef(1);
  const slopeLen = Math.hypot(depth * 0.56, height);
  const slopeAngle = Math.atan2(height, depth * 0.54);

  useCameraOcclusion(groupRef, {
    enabled: enableOcclusion,
    category: 'ROOF',
    localBounds: {
      min: [-(width * 0.5 + 0.58), -0.25, -(depth * 0.5 + 0.58)],
      max: [width * 0.5 + 0.58, height + 0.42, depth * 0.5 + 0.58],
    },
    fadedOpacity: 0.22,
    fadeRate: 9.5,
    fadeAllMeshes: true,
    depsKey: `${width}:${depth}:${height}`,
  });

  useEffect(() => {
    if (!occludeOpacityRef || enableOcclusion || !groupRef.current) return;
    const mats: THREE.Material[] = [];
    groupRef.current.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        if (Array.isArray(obj.material)) mats.push(...obj.material);
        else mats.push(obj.material);
      }
    });
    cachedMatsRef.current = mats;
    lastOpRef.current = 1;
    return () => {
      for (let i = 0; i < mats.length; i++) {
        mats[i].transparent = false;
        mats[i].depthWrite = true;
        mats[i].opacity = 1;
        mats[i].needsUpdate = true;
      }
    };
  }, [occludeOpacityRef, enableOcclusion, width, depth, height]);

  useFrame(() => {
    if (!occludeOpacityRef || enableOcclusion) return;
    const op = occludeOpacityRef.current;
    if (Math.abs(op - lastOpRef.current) < 0.006) return;
    lastOpRef.current = op;
    const faded = op < 0.98;
    const mats = cachedMatsRef.current;
    for (let i = 0; i < mats.length; i++) {
      const mat = mats[i];
      if (mat.transparent !== faded) {
        mat.transparent = faded;
        mat.depthWrite = !faded;
        mat.needsUpdate = true;
      }
      mat.opacity = op;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Eaves Fascia Rim & Exposed Wooden Rafter Tails */}
      <mesh position={[0, 0.06, 0]} castShadow={castShadow}>
        <boxGeometry args={[width + 0.72, 0.14, depth + 0.72]} />
        <meshToonMaterial color="#49382F" gradientMap={envRamp} />
      </mesh>
      {[-width * 0.36, 0, width * 0.36].map((rx, ri) => (
        <mesh key={ri} position={[rx, -0.02, depth * 0.5 + 0.32]}>
          <boxGeometry args={[0.12, 0.1, 0.24]} />
          <meshToonMaterial color="#765442" gradientMap={envRamp} />
        </mesh>
      ))}
      {/* Front & Back Overlapping Tiled Slopes (neutral base texture tinted cleanly by roofColor) */}
      <mesh
        position={[0, height * 0.52, depth * 0.27]}
        rotation={[slopeAngle, 0, 0]}
        castShadow={castShadow}>
        <boxGeometry args={[width + 0.92, 0.16, slopeLen]} />
        <meshToonMaterial map={tex} color={roofColor} gradientMap={envRamp} />
      </mesh>
      <mesh
        position={[0, height * 0.52, -depth * 0.27]}
        rotation={[-slopeAngle, 0, 0]}
        castShadow={castShadow}>
        <boxGeometry args={[width + 0.92, 0.16, slopeLen]} />
        <meshToonMaterial map={tex} color={roofColor} gradientMap={envRamp} />
      </mesh>
      {/* Gable End Pediments */}
      <mesh position={[0, height * 0.42, 0]}>
        <boxGeometry args={[width * 0.94, height * 0.72, depth * 0.44]} />
        <meshToonMaterial color={trimColor} gradientMap={envRamp} />
      </mesh>
      {/* Layered Top Ridge Beam (Mune) */}
      <mesh position={[0, height + 0.08, 0]} castShadow={castShadow}>
        <boxGeometry args={[width + 1.12, 0.24, 0.34]} />
        <meshToonMaterial color="#343B4D" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, height + 0.23, 0]}>
        <boxGeometry args={[width + 0.85, 0.08, 0.22]} />
        <meshToonMaterial color="#B8BCC6" gradientMap={envRamp} />
      </mesh>
      {/* Sculpted Upturned Corner Finials */}
      {[-width * 0.5 - 0.5, width * 0.5 + 0.5].map((fx, i) => (
        <mesh
          key={i}
          position={[fx, height + 0.22, 0]}
          rotation={[0, 0, i === 0 ? 0.32 : -0.32]}>
          <boxGeometry args={[0.24, 0.24, 0.38]} />
          <meshToonMaterial color={finialColor} gradientMap={envRamp} />
        </mesh>
      ))}
    </group>
  );
}

/** Wooden support pillar resting on a carved stone plinth */
export function TimberPillar({
  position = [0, 0, 0],
  height = 3.0,
  radius = 0.14,
  woodColor = '#8E674C',
}: {
  position?: [number, number, number];
  height?: number;
  radius?: number;
  woodColor?: string;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  return (
    <group position={position}>
      <mesh
        geometry={getSharedBoxGeo(radius * 3.0, 0.32, radius * 3.0)}
        material={getSharedEnvToonMat('#B8B4A4')}
        position={[0, 0.16, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={getSharedBoxGeo(radius * 1.9, height - 0.24, radius * 1.9)}
        material={getSharedEnvToonMat(woodColor)}
        position={[0, height * 0.5 + 0.12, 0]}
        castShadow
      />
      <mesh
        geometry={getSharedBoxGeo(radius * 2.9, 0.2, radius * 2.9)}
        material={getSharedEnvToonMat('#49382F')}
        position={[0, height - 0.1, 0]}
      />
    </group>
  );
}

/** Region-aware dressed stone foundation platform */
export function StoneFoundation({
  width,
  depth,
  height = 0.34,
  position = [0, 0, 0],
  region = 'HQ',
}: {
  width: number;
  depth: number;
  height?: number;
  position?: [number, number, number];
  region?: EnvRegionId;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const stoneTex = useMemo(() => getEnvTextures(region).stoneWall, [region]);
  const capColor =
    region === 'CELESTIAL_SANCTUARY'
      ? '#B8BCC6'
      : region === 'LANTERN_CROSSING'
        ? '#BAA694'
        : '#D5D1BE';
  return (
    <group position={position}>
      <mesh position={[0, height * 0.5, 0]} receiveShadow castShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshToonMaterial map={stoneTex} color="#FFFFFF" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, height + 0.03, 0]} receiveShadow>
        <boxGeometry args={[width + 0.18, 0.08, depth + 0.18]} />
        <meshToonMaterial color={capColor} gradientMap={envRamp} />
      </mesh>
    </group>
  );
}

/** Illuminated shoji / mullion framed window with wooden sill & shutters */
export function FramedWindow({
  position = [0, 0, 0],
  rotationY = 0,
  width = 1.15,
  height = 1.05,
  lit = true,
}: {
  position?: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  lit?: boolean;
}) {
  const winTex = useMemo(() => getEnvTextures().windowLattice, []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh
        geometry={getSharedBoxGeo(width + 0.14, height + 0.14, 0.12)}
        material={getSharedEnvToonMat('#49382F')}
      />
      <mesh position={[0, 0, 0.07]} geometry={getSharedPlaneGeo(width, height)}>
        <meshStandardMaterial
          map={winTex}
          color={lit ? '#FFF0D7' : '#475569'}
          emissive={lit ? '#F1C57D' : '#0f172a'}
          emissiveIntensity={lit ? 0.48 : 0.05}
        />
      </mesh>
      <mesh
        geometry={getSharedBoxGeo(0.16, height + 0.06, 0.06)}
        material={getSharedEnvToonMat('#684C3D')}
        position={[-width * 0.5 - 0.14, 0, 0.06]}
      />
      <mesh
        geometry={getSharedBoxGeo(0.16, height + 0.06, 0.06)}
        material={getSharedEnvToonMat('#684C3D')}
        position={[width * 0.5 + 0.14, 0, 0.06]}
      />
      <mesh
        geometry={getSharedBoxGeo(width + 0.34, 0.1, 0.24)}
        material={getSharedEnvToonMat('#8E674C')}
        position={[0, -height * 0.5 - 0.08, 0.1]}
      />
    </group>
  );
}

/** Framed wooden doorway with lintel and brass rings */
export function ArchDoorway({
  position = [0, 0, 0],
  rotationY = 0,
  width = 1.35,
  height = 2.15,
}: {
  position?: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const woodTex = useMemo(() => getEnvTextures().woodBeam, []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh
        geometry={getSharedBoxGeo(width + 0.26, height + 0.18, 0.18)}
        material={getSharedEnvToonMat('#49382F')}
        position={[0, height * 0.5, 0]}
      />
      <mesh position={[0, height * 0.5, 0.06]} geometry={getSharedBoxGeo(width, height, 0.1)}>
        <meshToonMaterial map={woodTex} color="#B88967" gradientMap={envRamp} />
      </mesh>
      <mesh
        position={[-0.22, height * 0.45, 0.13]}
        geometry={getSharedTorusGeo(0.07, 0.018, 6, 12)}
        material={getSharedEnvStdMat('#E6C98B', '#000000', 0, 0.6, 0.35)}
      />
      <mesh
        position={[0.22, height * 0.45, 0.13]}
        geometry={getSharedTorusGeo(0.07, 0.018, 6, 12)}
        material={getSharedEnvStdMat('#E6C98B', '#000000', 0, 0.6, 0.35)}
      />
    </group>
  );
}

/** Refined Timber & Iron Lantern Post (shared geometry & materials; skips micro-frame shadow casts!) */
export function HavenLantern({
  position = [0, 0, 0],
  lit = true,
  scale = 1,
  tall = true,
  sway = false,
  paused = false,
}: {
  position?: [number, number, number];
  lit?: boolean;
  scale?: number;
  tall?: boolean;
  sway?: boolean;
  paused?: boolean;
}) {
  const cageRef = useRef<THREE.Group>(null);
  const postH = tall ? 2.15 : 0.95;

  useEnvBatchAnimation(cageRef, {
    enabled: sway && !paused,
    kind: 'LANTERN_SWAY',
    phase: position[0] * 0.7,
    amp: 0.055,
    speed: 1.9,
    posX: position[0],
    posZ: position[2],
  });

  return (
    <group position={position} scale={scale}>
      <mesh
        geometry={getSharedBoxGeo(0.42, 0.32, 0.42)}
        material={getSharedEnvToonMat('#8E928A')}
        position={[0, 0.16, 0]}
      />
      <mesh
        geometry={getSharedBoxGeo(0.13, postH, 0.13)}
        material={getSharedEnvToonMat('#49382F')}
        position={[0, 0.32 + postH * 0.5, 0]}
      />
      {tall && (
        <mesh
          geometry={getSharedBoxGeo(0.46, 0.07, 0.1)}
          material={getSharedEnvToonMat('#3B4759')}
          position={[0, 0.32 + postH - 0.12, 0]}
        />
      )}
      <group ref={cageRef} position={[0, 0.32 + postH + 0.24, 0]}>
        <mesh
          geometry={getSharedBoxGeo(0.38, 0.08, 0.38)}
          material={getSharedEnvToonMat('#343D4F')}
          position={[0, -0.22, 0]}
        />
        <mesh
          geometry={getSharedBoxGeo(0.25, 0.33, 0.25)}
          material={getSharedEnvStdMat(
            lit ? '#FFF0D7' : '#64748b',
            lit ? '#F1C57D' : '#0f172a',
            lit ? 0.85 : 0.04,
          )}
        />
        <mesh
          position={[0, 0.26, 0]}
          rotation={[0, Math.PI / 4, 0]}
          geometry={getSharedConeGeo(0.35, 0.22, 4)}
          material={getSharedEnvToonMat('#3E4A5E')}
        />
      </group>
      <ContactShadow radius={0.55} opacity={0.55} />
      {lit && (
        <mesh
          position={[0, 0.042, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={getSharedCircleGeo(1.15, 14)}
          material={getSharedEnvBasicMat('#FFF0D7', true, 0.1, false, -1)}
        />
      )}
    </group>
  );
}

/** Traditional Carved Stone Garden Lantern (Toro — shared geometries & materials) */
export function StoneGardenLantern({
  position = [0, 0, 0],
  lit = true,
  scale = 1,
}: {
  position?: [number, number, number];
  lit?: boolean;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh
        geometry={getSharedCylGeo(0.32, 0.4, 0.24, 6)}
        material={getSharedEnvToonMat('#9A9C92')}
        position={[0, 0.12, 0]}
      />
      <mesh
        geometry={getSharedCylGeo(0.14, 0.17, 0.68, 6)}
        material={getSharedEnvToonMat('#C8C4B4')}
        position={[0, 0.56, 0]}
      />
      <mesh
        geometry={getSharedCylGeo(0.32, 0.22, 0.12, 6)}
        material={getSharedEnvToonMat('#A9A89B')}
        position={[0, 0.94, 0]}
      />
      <mesh
        geometry={getSharedCylGeo(0.18, 0.18, 0.28, 6)}
        position={[0, 1.15, 0]}
        material={getSharedEnvStdMat(
          lit ? '#FFF0D7' : '#58626B',
          lit ? '#F1C57D' : '#0f172a',
          lit ? 0.85 : 0.05,
        )}
      />
      <mesh
        position={[0, 1.42, 0]}
        geometry={getSharedConeGeo(0.42, 0.26, 6)}
        material={getSharedEnvToonMat('#9A9C92')}
      />
    </group>
  );
}

/** Compact gently swaying hanging paper lantern for tree boughs & eaves */
export function HangingLantern({
  position = [0, 0, 0],
  lit = true,
  paused = false,
  phase = 0,
}: {
  position?: [number, number, number];
  lit?: boolean;
  paused?: boolean;
  phase?: number;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const ref = useRef<THREE.Group>(null);
  useEnvBatchAnimation(ref, {
    enabled: !paused,
    kind: 'LANTERN_SWAY',
    phase,
    amp: 0.08,
    speed: 1.7,
    posX: position[0],
    posZ: position[2],
  });
  return (
    <group ref={ref} position={position}>
      <mesh
        position={[0, -0.12, 0]}
        geometry={getSharedCylGeo(0.014, 0.014, 0.24, 5)}
        material={getSharedEnvToonMat('#49382F')}
      />
      <mesh
        position={[0, -0.31, 0]}
        geometry={getSharedBoxGeo(0.17, 0.22, 0.17)}
        material={getSharedEnvStdMat(
          lit ? '#FFF0D7' : '#64748b',
          lit ? '#F1C57D' : '#0f172a',
          lit ? 0.85 : 0.05,
        )}
      />
      <mesh
        position={[0, -0.19, 0]}
        geometry={getSharedBoxGeo(0.23, 0.05, 0.23)}
        material={getSharedEnvToonMat('#49382F')}
      />
      <mesh
        position={[0, -0.43, 0]}
        geometry={getSharedBoxGeo(0.21, 0.04, 0.21)}
        material={getSharedEnvToonMat('#49382F')}
      />
    </group>
  );
}

/** Crafted Slatted Wooden Park Bench with Iron Legs (shared geometries & materials) */
export function VillageBench({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadow radius={1.0} opacity={0.52} />
      <mesh
        geometry={getSharedBoxGeo(1.68, 0.07, 0.2)}
        material={getSharedEnvToonMat('#B88967')}
        position={[0, 0.44, 0.12]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={getSharedBoxGeo(1.68, 0.07, 0.2)}
        material={getSharedEnvToonMat('#9E7456')}
        position={[0, 0.44, -0.12]}
        receiveShadow
      />
      <mesh
        geometry={getSharedBoxGeo(1.68, 0.12, 0.06)}
        material={getSharedEnvToonMat('#8E674C')}
        position={[0, 0.72, -0.22]}
        rotation={[-0.18, 0, 0]}
      />
      <mesh
        geometry={getSharedBoxGeo(1.68, 0.12, 0.06)}
        material={getSharedEnvToonMat('#B88967')}
        position={[0, 0.89, -0.25]}
        rotation={[-0.18, 0, 0]}
      />
      {[-0.68, 0.68].map((lx, i) => (
        <group key={i} position={[lx, 0, 0]}>
          <mesh
            geometry={getSharedBoxGeo(0.08, 0.44, 0.08)}
            material={getSharedEnvToonMat('#46566E')}
            position={[0, 0.22, 0.18]}
          />
          <mesh
            geometry={getSharedBoxGeo(0.08, 0.92, 0.08)}
            material={getSharedEnvToonMat('#46566E')}
            position={[0, 0.46, -0.18]}
          />
          <mesh
            geometry={getSharedBoxGeo(0.11, 0.06, 0.48)}
            material={getSharedEnvToonMat('#49382F')}
            position={[0, 0.62, 0]}
          />
        </group>
      ))}
    </group>
  );
}

let cachedDodecaGeo: THREE.BufferGeometry | null = null;
let cachedOctaGeo: THREE.BufferGeometry | null = null;
let cachedFernLeafGeo: THREE.BoxGeometry | null = null;

function getSharedDodeca(): THREE.BufferGeometry {
  if (!cachedDodecaGeo) {
    cachedDodecaGeo = new (THREE as any).DodecahedronGeometry(1, 0);
  }
  return cachedDodecaGeo!;
}
function getSharedOcta(): THREE.BufferGeometry {
  if (!cachedOctaGeo) {
    cachedOctaGeo = new (THREE as any).OctahedronGeometry(1, 0);
  }
  return cachedOctaGeo!;
}

/** Irregular Non-Spherical Flowering Shrub (shares cached geometries & toon materials!) */
export function FloweringBush({
  position = [0, 0, 0],
  scale = 1,
  blossomColor = '#EAB0C5',
  blooming = true,
}: {
  position?: [number, number, number];
  scale?: number;
  blossomColor?: string;
  blooming?: boolean;
}) {
  const diag = useDiagnosticRender();
  const dGeo = useMemo(() => getSharedDodeca(), []);
  const oGeo = useMemo(() => getSharedOcta(), []);
  if (diag.hideDecor) return null;
  return (
    <group position={position} scale={scale}>
      <mesh
        geometry={dGeo}
        material={getSharedEnvToonMat('#355C49')}
        position={[0, 0.24, 0]}
        scale={[0.425, 0.265, 0.357]}
      />
      <mesh
        geometry={dGeo}
        material={getSharedEnvToonMat('#58855A')}
        position={[-0.24, 0.3, 0.12]}
        scale={[0.24, 0.187, 0.22]}
      />
      <mesh
        geometry={dGeo}
        material={getSharedEnvToonMat('#77A36D')}
        position={[0.22, 0.34, -0.08]}
        scale={[0.26, 0.205, 0.243]}
      />
      {blooming && (
        <>
          <mesh
            geometry={oGeo}
            material={getSharedEnvToonMat(blossomColor)}
            position={[-0.14, 0.46, 0.16]}
            scale={0.085}
          />
          <mesh
            geometry={oGeo}
            material={getSharedEnvToonMat('#FFF0D7')}
            position={[0.2, 0.5, 0.04]}
            scale={0.08}
          />
          <mesh
            geometry={oGeo}
            material={getSharedEnvToonMat('#D88DA4')}
            position={[0.02, 0.48, -0.14]}
            scale={0.075}
          />
        </>
      )}
    </group>
  );
}

/** Layered Fern / Wild Grass Frond Cluster */
export function FernCluster({
  position = [0, 0, 0],
  scale = 1,
}: {
  position?: [number, number, number];
  scale?: number;
}) {
  const diag = useDiagnosticRender();
  const leafGeo = useMemo(() => {
    if (!cachedFernLeafGeo) cachedFernLeafGeo = new THREE.BoxGeometry(0.1, 0.36, 0.02);
    return cachedFernLeafGeo;
  }, []);
  if (diag.hideDecor) return null;
  return (
    <group position={position} scale={scale}>
      {[0, 1.25, 2.5, 3.8, 5.1].map((ang, i) => (
        <mesh
          key={i}
          geometry={leafGeo}
          material={getSharedEnvToonMat(i % 2 === 0 ? '#558257' : '#77A36D')}
          position={[Math.cos(ang) * 0.14, 0.16, Math.sin(ang) * 0.14]}
          rotation={[0.52, -ang, 0]}
        />
      ))}
    </group>
  );
}

/** Natural Moss-Covered Decorative Boulder */
export function MossyBoulder({
  position = [0, 0, 0],
  scale = 1,
  rotationY = 0,
}: {
  position?: [number, number, number];
  scale?: number;
  rotationY?: number;
}) {
  const diag = useDiagnosticRender();
  const dGeo = useMemo(() => getSharedDodeca(), []);
  if (diag.hideDecor) return null;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh
        geometry={dGeo}
        material={getSharedEnvToonMat('#8F948D')}
        position={[0, 0.2, 0]}
        scale={[0.425, 0.245, 0.323]}
      />
      <mesh
        geometry={dGeo}
        material={getSharedEnvToonMat('#5A8659')}
        position={[0.04, 0.36, -0.02]}
        scale={[0.26, 0.091, 0.208]}
      />
    </group>
  );
}

const batchDummy = new THREE.Object3D();
const batchColor = new THREE.Color();

/** Batches N static FloweringBush props into just 4 InstancedMesh draw calls (replaces 6*N draws). */
export function FloweringBushBatch({
  items,
}: {
  items: ReadonlyArray<{
    pos: readonly [number, number, number];
    scale?: number;
    blossomColor?: string;
    blooming?: boolean;
  }>;
}) {
  const diag = useDiagnosticRender();
  const dGeo = useMemo(() => getSharedDodeca(), []);
  const oGeo = useMemo(() => getSharedOcta(), []);
  const darkRef = useRef<THREE.InstancedMesh>(null);
  const midRef = useRef<THREE.InstancedMesh>(null);
  const lightRef = useRef<THREE.InstancedMesh>(null);
  const bloomRef = useRef<THREE.InstancedMesh>(null);

  const count = items.length;
  useEffect(() => {
    if (count === 0) return;
    let bloomIdx = 0;
    for (let i = 0; i < count; i++) {
      const it = items[i];
      const sc = it.scale ?? 1;
      const [px, py, pz] = it.pos;
      if (darkRef.current) {
        batchDummy.position.set(px, py + 0.24 * sc, pz);
        batchDummy.rotation.set(0, 0, 0);
        batchDummy.scale.set(0.425 * sc, 0.265 * sc, 0.357 * sc);
        batchDummy.updateMatrix();
        darkRef.current.setMatrixAt(i, batchDummy.matrix);
      }
      if (midRef.current) {
        batchDummy.position.set(px - 0.24 * sc, py + 0.3 * sc, pz + 0.12 * sc);
        batchDummy.scale.set(0.24 * sc, 0.187 * sc, 0.22 * sc);
        batchDummy.updateMatrix();
        midRef.current.setMatrixAt(i, batchDummy.matrix);
      }
      if (lightRef.current) {
        batchDummy.position.set(px + 0.22 * sc, py + 0.34 * sc, pz - 0.08 * sc);
        batchDummy.scale.set(0.26 * sc, 0.205 * sc, 0.243 * sc);
        batchDummy.updateMatrix();
        lightRef.current.setMatrixAt(i, batchDummy.matrix);
      }
      if (bloomRef.current && it.blooming !== false) {
        const bCol = it.blossomColor ?? '#EAB0C5';
        const offsets: ReadonlyArray<[number, number, number, number, string]> = [
          [-0.14, 0.46, 0.16, 0.085, bCol],
          [0.2, 0.5, 0.04, 0.08, '#FFF0D7'],
          [0.02, 0.48, -0.14, 0.075, '#D88DA4'],
        ];
        for (let oi = 0; oi < offsets.length; oi++) {
          const [ox, oy, oz, os, oc] = offsets[oi];
          batchDummy.position.set(px + ox * sc, py + oy * sc, pz + oz * sc);
          batchDummy.scale.setScalar(os * sc);
          batchDummy.updateMatrix();
          bloomRef.current.setMatrixAt(bloomIdx, batchDummy.matrix);
          batchColor.set(oc);
          bloomRef.current.setColorAt(bloomIdx, batchColor);
          bloomIdx += 1;
        }
      }
    }
    if (darkRef.current) {
      darkRef.current.instanceMatrix.needsUpdate = true;
      darkRef.current.computeBoundingSphere();
    }
    if (midRef.current) {
      midRef.current.instanceMatrix.needsUpdate = true;
      midRef.current.computeBoundingSphere();
    }
    if (lightRef.current) {
      lightRef.current.instanceMatrix.needsUpdate = true;
      lightRef.current.computeBoundingSphere();
    }
    if (bloomRef.current) {
      bloomRef.current.count = bloomIdx;
      bloomRef.current.instanceMatrix.needsUpdate = true;
      if (bloomRef.current.instanceColor) {
        bloomRef.current.instanceColor.needsUpdate = true;
      }
      bloomRef.current.computeBoundingSphere();
    }
  }, [items, count]);

  if (diag.hideDecor || count === 0) return null;
  return (
    <group>
      <instancedMesh
        ref={darkRef}
        args={[dGeo, getSharedEnvToonMat('#355C49'), count]}
      />
      <instancedMesh
        ref={midRef}
        args={[dGeo, getSharedEnvToonMat('#58855A'), count]}
      />
      <instancedMesh
        ref={lightRef}
        args={[dGeo, getSharedEnvToonMat('#77A36D'), count]}
      />
      <instancedMesh
        ref={bloomRef}
        args={[oGeo, undefined, count * 3]}>
        <meshToonMaterial gradientMap={getEnvToonRamp()} />
      </instancedMesh>
    </group>
  );
}

/** Batches N static FernCluster props into a single InstancedMesh draw call (replaces 5*N draws). */
export function FernClusterBatch({
  items,
}: {
  items: ReadonlyArray<{pos: readonly [number, number, number]; scale?: number}>;
}) {
  const diag = useDiagnosticRender();
  const leafGeo = useMemo(() => {
    if (!cachedFernLeafGeo) cachedFernLeafGeo = new THREE.BoxGeometry(0.1, 0.36, 0.02);
    return cachedFernLeafGeo;
  }, []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const totalLeaves = items.length * 5;

  useEffect(() => {
    const m = meshRef.current;
    if (!m || totalLeaves === 0) return;
    let idx = 0;
    const angles = [0, 1.25, 2.5, 3.8, 5.1];
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const sc = it.scale ?? 1;
      const [px, py, pz] = it.pos;
      for (let li = 0; li < 5; li++) {
        const ang = angles[li];
        batchDummy.position.set(
          px + Math.cos(ang) * 0.14 * sc,
          py + 0.16 * sc,
          pz + Math.sin(ang) * 0.14 * sc,
        );
        batchDummy.rotation.set(0.52, -ang, 0);
        batchDummy.scale.setScalar(sc);
        batchDummy.updateMatrix();
        m.setMatrixAt(idx, batchDummy.matrix);
        batchColor.set(li % 2 === 0 ? '#558257' : '#77A36D');
        m.setColorAt(idx, batchColor);
        idx += 1;
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, totalLeaves]);

  if (diag.hideDecor || totalLeaves === 0) return null;
  return (
    <instancedMesh ref={meshRef} args={[leafGeo, undefined, totalLeaves]}>
      <meshToonMaterial gradientMap={getEnvToonRamp()} />
    </instancedMesh>
  );
}

/** Batches N static MossyBoulder props into 2 InstancedMesh draw calls (replaces 2*N draws). */
export function MossyBoulderBatch({
  items,
}: {
  items: ReadonlyArray<{
    pos: readonly [number, number, number];
    scale?: number;
    rotationY?: number;
  }>;
}) {
  const diag = useDiagnosticRender();
  const dGeo = useMemo(() => getSharedDodeca(), []);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const mossRef = useRef<THREE.InstancedMesh>(null);
  const count = items.length;

  useEffect(() => {
    if (count === 0) return;
    for (let i = 0; i < count; i++) {
      const it = items[i];
      const sc = it.scale ?? 1;
      const ry = it.rotationY ?? 0;
      const [px, py, pz] = it.pos;
      const cs = Math.cos(ry);
      const sn = Math.sin(ry);
      if (rockRef.current) {
        batchDummy.position.set(px, py + 0.2 * sc, pz);
        batchDummy.rotation.set(0, ry, 0);
        batchDummy.scale.set(0.425 * sc, 0.245 * sc, 0.323 * sc);
        batchDummy.updateMatrix();
        rockRef.current.setMatrixAt(i, batchDummy.matrix);
      }
      if (mossRef.current) {
        const ox = 0.04 * sc;
        const oz = -0.02 * sc;
        batchDummy.position.set(
          px + ox * cs + oz * sn,
          py + 0.36 * sc,
          pz - ox * sn + oz * cs,
        );
        batchDummy.rotation.set(0, ry, 0);
        batchDummy.scale.set(0.26 * sc, 0.091 * sc, 0.208 * sc);
        batchDummy.updateMatrix();
        mossRef.current.setMatrixAt(i, batchDummy.matrix);
      }
    }
    if (rockRef.current) {
      rockRef.current.instanceMatrix.needsUpdate = true;
      rockRef.current.computeBoundingSphere();
    }
    if (mossRef.current) {
      mossRef.current.instanceMatrix.needsUpdate = true;
      mossRef.current.computeBoundingSphere();
    }
  }, [items, count]);

  if (diag.hideDecor || count === 0) return null;
  return (
    <group>
      <instancedMesh
        ref={rockRef}
        args={[dGeo, getSharedEnvToonMat('#8F948D'), count]}
      />
      <instancedMesh
        ref={mossRef}
        args={[dGeo, getSharedEnvToonMat('#5A8659'), count]}
      />
    </group>
  );
}

let cachedCirclePadGeo: THREE.CircleGeometry | null = null;
/** Batches N grass/moss circle fringe pads into 1 InstancedMesh draw call. */
export function MeadowCircleBatch({
  items,
  texture,
  receiveShadow = true,
}: {
  items: ReadonlyArray<{
    pos: readonly [number, number, number];
    radius: number;
    rotZ?: number;
  }>;
  texture: THREE.Texture;
  receiveShadow?: boolean;
}) {
  const padGeo = useMemo(() => {
    if (!cachedCirclePadGeo) {
      cachedCirclePadGeo = new THREE.CircleGeometry(1, 14);
    }
    return cachedCirclePadGeo;
  }, []);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const count = items.length;

  useEffect(() => {
    const m = meshRef.current;
    if (!m || count === 0) return;
    for (let i = 0; i < count; i++) {
      const it = items[i];
      batchDummy.position.set(it.pos[0], it.pos[1], it.pos[2]);
      batchDummy.rotation.set(-Math.PI / 2, 0, it.rotZ ?? i * 0.7);
      batchDummy.scale.set(it.radius, it.radius, 1);
      batchDummy.updateMatrix();
      m.setMatrixAt(i, batchDummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [items, count]);

  if (count === 0) return null;
  return (
    <instancedMesh
      ref={meshRef}
      args={[padGeo, undefined, count]}
      receiveShadow={receiveShadow}>
      <meshToonMaterial
        map={texture}
        color="#FFFFFF"
        gradientMap={getEnvToonRamp()}
        polygonOffset
        polygonOffsetFactor={-1}
      />
    </instancedMesh>
  );
}

/** Stone flower planter with natural stone masonry & layered non-spherical blooms */
export function FlowerPlanter({
  position = [0, 0, 0],
  rotationY = 0,
  width = 1.6,
  depth = 0.72,
  blooming = true,
  blossomColor = '#EAB0C5',
}: {
  position?: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  blooming?: boolean;
  blossomColor?: string;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.44, depth]} />
        <meshToonMaterial color="#9E9B8D" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[width + 0.1, 0.07, depth + 0.1]} />
        <meshToonMaterial color="#D5D1BE" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, 0.43, 0]}>
        <boxGeometry args={[width - 0.18, 0.06, depth - 0.18]} />
        <meshToonMaterial
          color={blooming ? '#49382F' : '#635850'}
          gradientMap={envRamp}
        />
      </mesh>
      {blooming ? (
        [-width * 0.28, width * 0.28].map((bx, i) => (
          <FloweringBush
            key={i}
            position={[bx, 0.44, 0]}
            scale={0.62}
            blossomColor={i === 0 ? blossomColor : '#FFF0D7'}
            blooming
          />
        ))
      ) : (
        [-width * 0.22, width * 0.2].map((bx, i) => (
          <mesh key={i} position={[bx, 0.52, 0]} rotation={[0.1, i, 0.25]}>
            <cylinderGeometry args={[0.025, 0.04, 0.24, 5]} />
            <meshToonMaterial color="#765442" gradientMap={envRamp} />
          </mesh>
        ))
      )}
    </group>
  );
}

/** Angled fabric canopy awning with wooden brackets and optional camera-aware fading */
export function ShopAwning({
  position = [0, 0, 0],
  rotationY = 0,
  width = 3.2,
  depth = 1.15,
  color = '#B97078',
  stripeColor = '#FFF0D7',
  enableOcclusion = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  width?: number;
  depth?: number;
  color?: string;
  stripeColor?: string;
  enableOcclusion?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const awningRef = useRef<THREE.Group>(null);
  useCameraOcclusion(awningRef, {
    enabled: enableOcclusion,
    category: 'AWNING',
    localBounds: {
      min: [-(width * 0.5 + 0.15), -0.45, -0.1],
      max: [width * 0.5 + 0.15, 0.35, depth + 0.18],
    },
    fadedOpacity: 0.24,
    fadeRate: 10.5,
    fadeAllMeshes: true,
    depsKey: `${width}:${depth}`,
  });
  return (
    <group ref={awningRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, depth * 0.45]} rotation={[0.28, 0, 0]} castShadow>
        <boxGeometry args={[width, 0.1, depth]} />
        <meshToonMaterial color={color} gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, -0.17, depth * 0.92]}>
        <boxGeometry args={[width, 0.14, 0.06]} />
        <meshToonMaterial color={stripeColor} gradientMap={envRamp} />
      </mesh>
      {[-width * 0.42, width * 0.42].map((bx, i) => (
        <mesh key={i} position={[bx, -0.22, depth * 0.32]} rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[0.08, 0.08, depth * 0.72]} />
          <meshToonMaterial color="#49382F" gradientMap={envRamp} />
        </mesh>
      ))}
    </group>
  );
}

/** Gently wind-swaying cloth banner with crossbar and Warden emblem */
export function DecorativeBanner({
  position = [0, 0, 0],
  rotationY = 0,
  color = '#59687D',
  accentColor = '#F1C57D',
  height = 1.55,
  paused = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  color?: string;
  accentColor?: string;
  height?: number;
  paused?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const clothRef = useRef<THREE.Group>(null);
  useEnvBatchAnimation(clothRef, {
    enabled: !paused,
    kind: 'BANNER_SWAY',
    phase: position[0],
    amp: 0.07,
    speed: 2.1,
    posX: position[0],
    posZ: position[2],
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, height * 0.5, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.74, 6]} />
        <meshToonMaterial color="#49382F" gradientMap={envRamp} />
      </mesh>
      <group ref={clothRef} position={[0, height * 0.48, 0]}>
        <mesh position={[0, -height * 0.42, 0]} castShadow>
          <boxGeometry args={[0.56, height * 0.85, 0.04]} />
          <meshToonMaterial color={color} gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, -height * 0.32, 0.03]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.2, 0.2, 0.02]} />
          <meshToonMaterial color={accentColor} gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, -height * 0.88, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.28, 0.28, 3]} />
          <meshToonMaterial color={accentColor} gradientMap={envRamp} />
        </mesh>
      </group>
    </group>
  );
}

/** Wooden post-and-rail fence segment (shared geometries & materials) */
export function WoodenFence({
  position = [0, 0, 0],
  rotationY = 0,
  length = 4.0,
  posts = 3,
}: {
  position?: [number, number, number];
  rotationY?: number;
  length?: number;
  posts?: number;
}) {
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
    length,
    posts,
  ]);
  return (
    <group ref={grpRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh
        geometry={getSharedBoxGeo(length, 0.09, 0.09)}
        material={getSharedEnvToonMat('#B88967')}
        position={[0, 0.78, 0]}
      />
      <mesh
        geometry={getSharedBoxGeo(length, 0.07, 0.07)}
        material={getSharedEnvToonMat('#8E674C')}
        position={[0, 0.42, 0]}
      />
      {Array.from({length: posts}, (_, i) => {
        const px = -length * 0.5 + (i / Math.max(1, posts - 1)) * length;
        return (
          <group key={i} position={[px, 0, 0]}>
            <mesh
              geometry={getSharedBoxGeo(0.13, 0.92, 0.13)}
              material={getSharedEnvToonMat('#49382F')}
              position={[0, 0.46, 0]}
            />
            <mesh
              geometry={getSharedBoxGeo(0.17, 0.06, 0.17)}
              material={getSharedEnvToonMat('#D5D1BE')}
              position={[0, 0.95, 0]}
            />
          </group>
        );
      })}
    </group>
  );
}

/**
 * Continuous Interlocking Flagstone Pathway Decal (Celestial Stage A).
 * Replaces cluttered rows of 7-sided cylinders with a seamless feathered-edge
 * interlocking stone path rendered cleanly via polygonOffset (zero ground flicker!).
 * Supports optional variant='stepping' for individual low-profile garden stones.
 */
export function StonePathway({
  from,
  to,
  width = 1.9,
  region = 'HQ',
  variant = 'flagstone',
}: {
  from: [number, number];
  to: [number, number];
  width?: number;
  region?: EnvRegionId;
  variant?: 'flagstone' | 'stepping' | 'earth';
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const dist = Math.hypot(dx, dz);
  const midX = (from[0] + to[0]) * 0.5;
  const midZ = (from[1] + to[1]) * 0.5;
  const ang = Math.atan2(dx, dz);

  const pathTex = useMemo(() => {
    if (variant !== 'flagstone' && variant !== 'earth') return null;
    const repY = Math.max(
      1,
      Math.round((dist / Math.max(1.4, width * 1.05)) * 2) / 2,
    );
    const cacheKey = `${region}|${variant}|${repY}`;
    let cached = pathwayTexCache.get(cacheKey);
    if (!cached) {
      const pack = getEnvTextures(region);
      const src = variant === 'earth' ? pack.earthTrail : pack.pathwayFlagstone;
      cached = src.clone();
      cached.wrapS = THREE.ClampToEdgeWrapping;
      cached.wrapT = THREE.RepeatWrapping;
      cached.repeat.set(1, repY);
      cached.colorSpace = THREE.SRGBColorSpace;
      cached.needsUpdate = true;
      pathwayTexCache.set(cacheKey, cached);
    }
    return cached;
  }, [region, variant, dist, width]);

  if (variant === 'stepping') {
    const steps = Math.max(2, Math.floor(dist / 1.15));
    const perpX = Math.cos(ang);
    const perpZ = -Math.sin(ang);
    return (
      <group>
        {Array.from({length: steps}, (_, i) => {
          const u = (i + 0.5) / steps;
          const jitter = (i % 2 === 0 ? 1 : -1) * 0.14;
          const sx = from[0] + dx * u + perpX * jitter;
          const sz = from[1] + dz * u + perpZ * jitter;
          const r = width * (0.34 + (i % 3) * 0.04);
          return (
            <mesh
              key={i}
              position={[sx, 0.036, sz]}
              rotation={[0, ang + i * 0.5, 0]}
              scale={[1.15, 1, 0.82]}
              receiveShadow>
              <cylinderGeometry args={[r * 0.9, r, 0.032, 8]} />
              <meshToonMaterial
                color={i % 2 === 0 ? '#D5D1BE' : '#C5C1AE'}
                gradientMap={envRamp}
              />
            </mesh>
          );
        })}
      </group>
    );
  }

  return (
    <mesh
      position={[midX, variant === 'earth' ? 0.032 : 0.036, midZ]}
      rotation={[-Math.PI / 2, 0, -ang]}
      receiveShadow
      renderOrder={1}>
      <planeGeometry args={[width * 1.18, dist + 0.35]} />
      <meshToonMaterial
        map={pathTex}
        color="#FFFFFF"
        gradientMap={envRamp}
        transparent
        alphaTest={variant === 'earth' ? 0.04 : 0.22}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
}

/** Layered Multi-Plank Weathered Arched Wooden Bridge */
export function TimberBridge({
  position = [0, 0, 0],
  rotationY = 0,
  width = 2.0,
  length = 2.6,
}: {
  position?: [number, number, number];
  rotationY?: number;
  width?: number;
  length?: number;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const planks = 7;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {Array.from({length: planks}, (_, i) => {
        const u = i / (planks - 1) - 0.5;
        const archY = 0.08 + Math.cos(u * Math.PI) * 0.14;
        const pz = u * (length - 0.24);
        const tilt = Math.sin(u * Math.PI) * 0.14;
        return (
          <mesh
            key={i}
            position={[0, archY, pz]}
            rotation={[tilt, 0, 0]}
            receiveShadow
            castShadow>
            <boxGeometry args={[width, 0.08, (length / planks) * 0.88]} />
            <meshToonMaterial
              color={i % 2 === 0 ? '#B88967' : '#9E7456'}
              gradientMap={envRamp}
            />
          </mesh>
        );
      })}
      {[-width * 0.48, width * 0.48].map((rx, idx) => (
        <group key={idx} position={[rx, 0.48, 0]}>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.1, 0.09, length + 0.08]} />
            <meshToonMaterial color="#8E674C" gradientMap={envRamp} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <boxGeometry args={[0.07, 0.06, length]} />
            <meshToonMaterial color="#49382F" gradientMap={envRamp} />
          </mesh>
          {[-length * 0.46, 0, length * 0.46].map((pz, j) => (
            <group key={j} position={[0, -0.12, pz]}>
              <mesh castShadow>
                <boxGeometry args={[0.12, 0.56, 0.12]} />
                <meshToonMaterial color="#49382F" gradientMap={envRamp} />
              </mesh>
              <mesh position={[0, 0.31, 0]}>
                <boxGeometry args={[0.15, 0.06, 0.15]} />
                <meshStandardMaterial color="#E6C98B" metalness={0.5} roughness={0.38} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}

/**
 * THE TREE OF TOMORROW — Storybook Natural Landmark (Ascension B)
 * Curved segmented trunk, exposed roots, primary & secondary boughs, dappled painterly
 * foliage clusters with delicate alpha-tested blossom cards, soft contact shadow,
 * and shared camera-aware canopy occlusion (only the canopy fades when obstructing Kael!).
 */
export function TreeOfTomorrow({
  position = [0, 0, 0],
  scale = 1,
  blooming = true,
  lit = true,
  occludePlayerRef,
  enableOcclusion,
  paused = false,
}: {
  position?: [number, number, number];
  scale?: number;
  blooming?: boolean;
  lit?: boolean;
  occludePlayerRef?: React.MutableRefObject<THREE.Vector3>;
  enableOcclusion?: boolean;
  paused?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const canopyTex = useMemo(() => getCanopySurfaceTexture(), []);
  const cardTex = useMemo(() => getBlossomCardTexture(), []);
  const rootRef = useRef<THREE.Group>(null);
  const canopyRef = useRef<THREE.Group>(null);

  useCameraOcclusion(rootRef, {
    enabled: Boolean(enableOcclusion ?? occludePlayerRef),
    category: 'FOLIAGE',
    localBounds: {
      min: [-2.25, 2.0, -1.85],
      max: [2.25, 4.35, 1.95],
    },
    fadedOpacity: 0.25,
    fadeRate: 9.0,
    fadeAllMeshes: false,
    depsKey: blooming ? 1 : 0,
  });

  useEnvBatchAnimation(canopyRef, {
    enabled: !paused,
    kind: 'TREE_CANOPY',
    phase: position[0] * 0.3,
    amp: 0.022,
    speed: 0.85,
    posX: position[0],
    posZ: position[2],
  });

  const cPink = blooming ? '#EAB0C5' : '#77A36D';
  const cRose = blooming ? '#D68FA8' : '#558257';
  const cDeep = blooming ? '#B0617D' : '#355C49';
  const cCream = blooming ? '#FFF0D7' : '#A9C48E';
  const cSage = '#58855A';

  const clusters: Array<{
    pos: [number, number, number];
    sc: [number, number, number];
    col: string;
    rot?: [number, number, number];
  }> = [
    {pos: [0, 2.72, 0], sc: [1.18, 0.46, 1.08], col: cSage},
    {pos: [-0.88, 2.54, 0.32], sc: [0.86, 0.4, 0.78], col: '#355C49'},
    {pos: [0.92, 2.58, -0.28], sc: [0.88, 0.42, 0.8], col: '#355C49'},
    {pos: [-1.28, 2.9, 0.45], sc: [1.04, 0.52, 0.88], col: cRose, rot: [0.1, 0.4, 0.14]},
    {pos: [1.3, 2.98, -0.34], sc: [1.06, 0.52, 0.9], col: cPink, rot: [-0.1, -0.3, -0.12]},
    {pos: [0.16, 2.86, 1.24], sc: [0.96, 0.48, 0.84], col: cPink, rot: [0.18, 0.2, 0]},
    {pos: [-0.22, 2.95, -1.16], sc: [0.98, 0.48, 0.85], col: cDeep, rot: [-0.15, 0.5, 0]},
    {pos: [-0.85, 3.16, -0.78], sc: [0.86, 0.46, 0.78], col: cRose},
    {pos: [0.94, 3.12, 0.76], sc: [0.9, 0.48, 0.8], col: cCream},
    {pos: [-1.76, 2.62, 0.12], sc: [0.64, 0.36, 0.58], col: cPink},
    {pos: [1.72, 2.7, 0.22], sc: [0.66, 0.38, 0.6], col: cRose},
    {pos: [0.56, 2.66, 1.54], sc: [0.6, 0.34, 0.56], col: cCream},
    {pos: [-0.18, 3.55, 0.2], sc: [1.06, 0.5, 0.96], col: cPink},
    {pos: [0.46, 3.78, -0.12], sc: [0.82, 0.44, 0.78], col: cCream},
    {pos: [-0.56, 3.7, -0.18], sc: [0.76, 0.42, 0.72], col: cRose},
  ];

  // Delicate alpha-tested blossom cards creating an airy illustrated canopy edge
  const cards: Array<{pos: [number, number, number]; rot: [number, number, number]; sc: number; col: string}> = [
    {pos: [-1.88, 2.85, 0.55], rot: [0.2, 0.4, 0.1], sc: 0.92, col: cPink},
    {pos: [1.85, 2.92, 0.38], rot: [0.15, -0.5, -0.1], sc: 0.94, col: cCream},
    {pos: [0.2, 2.72, 1.72], rot: [0.35, 0, 0.05], sc: 0.88, col: cPink},
    {pos: [-0.95, 3.65, 0.85], rot: [0.25, 0.35, 0.15], sc: 0.86, col: cCream},
    {pos: [0.98, 3.68, -0.55], rot: [-0.2, -0.4, -0.1], sc: 0.84, col: cRose},
    {pos: [-0.25, 3.92, -0.62], rot: [-0.25, 0.2, 0], sc: 0.82, col: cPink},
  ];

  return (
    <group ref={rootRef} position={position} scale={scale}>
      <ContactShadow radius={1.95} opacity={0.58} position={[0, 0.028, 0]} />
      {[0, 1.15, 2.35, 3.65, 4.95].map((ang, i) => (
        <mesh
          key={`root-${i}`}
          position={[Math.cos(ang) * 0.42, 0.14, Math.sin(ang) * 0.42]}
          rotation={[0.35, -ang, 1.05]}>
          <cylinderGeometry args={[0.07, 0.15, 0.78, 6]} />
          <meshToonMaterial color="#594236" gradientMap={envRamp} />
        </mesh>
      ))}
      <mesh position={[0, 0.55, 0]} rotation={[0.06, 0, -0.07]} castShadow>
        <cylinderGeometry args={[0.26, 0.38, 1.12, 8]} />
        <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0.08, 1.48, 0.04]} rotation={[-0.08, 0.2, 0.09]} castShadow>
        <cylinderGeometry args={[0.2, 0.27, 1.05, 8]} />
        <meshToonMaterial color="#785746" gradientMap={envRamp} />
      </mesh>
      <mesh position={[-0.58, 2.2, 0.22]} rotation={[0.22, 0, 0.74]}>
        <cylinderGeometry args={[0.08, 0.15, 1.38, 6]} />
        <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
      </mesh>
      <mesh position={[-1.25, 2.52, 0.36]} rotation={[0.1, 0, 1.18]}>
        <cylinderGeometry args={[0.045, 0.08, 0.85, 5]} />
        <meshToonMaterial color="#594236" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0.62, 2.24, -0.2]} rotation={[-0.18, 0, -0.7]}>
        <cylinderGeometry args={[0.08, 0.15, 1.4, 6]} />
        <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
      </mesh>
      <mesh position={[1.28, 2.58, -0.1]} rotation={[0.15, 0, -1.14]}>
        <cylinderGeometry args={[0.045, 0.08, 0.82, 5]} />
        <meshToonMaterial color="#594236" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0.14, 2.28, 0.56]} rotation={[0.66, 0, -0.1]}>
        <cylinderGeometry args={[0.075, 0.13, 1.22, 6]} />
        <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
      </mesh>
      <mesh position={[-0.15, 2.32, -0.54]} rotation={[-0.62, 0, 0.14]}>
        <cylinderGeometry args={[0.075, 0.13, 1.18, 6]} />
        <meshToonMaterial color="#6A4D3E" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0.02, 2.55, 0.02]} rotation={[0.06, 0, -0.05]}>
        <cylinderGeometry args={[0.09, 0.14, 1.05, 6]} />
        <meshToonMaterial color="#785746" gradientMap={envRamp} />
      </mesh>

      <group ref={canopyRef}>
        {clusters.map((cl, idx) => (
          <mesh
            key={`cl-${idx}`}
            userData={{fadeable: true}}
            position={cl.pos}
            scale={cl.sc}
            rotation={cl.rot ?? [0, idx * 0.6, 0]}
            castShadow={idx === 0 || idx === 3 || idx === 4 || idx === 12}>
            <icosahedronGeometry args={[0.88, 1]} />
            <meshToonMaterial
              map={canopyTex}
              color={cl.col}
              gradientMap={envRamp}
            />
          </mesh>
        ))}

        {cards.map((cd, idx) => (
          <mesh
            key={`card-${idx}`}
            userData={{fadeable: true}}
            position={cd.pos}
            rotation={cd.rot}>
            <planeGeometry args={[cd.sc, cd.sc]} />
            <meshToonMaterial
              map={cardTex}
              color={cd.col}
              gradientMap={envRamp}
              alphaTest={0.35}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}

        <HangingLantern position={[-1.42, 2.32, 0.42]} lit={lit} paused={paused} phase={0.2} />
        <HangingLantern position={[1.38, 2.36, 0.35]} lit={lit} paused={paused} phase={1.8} />
        <HangingLantern position={[0.25, 2.3, 1.25]} lit={lit} paused={paused} phase={3.3} />
      </group>
    </group>
  );
}

export type TreeVariant = 'BLOSSOM' | 'SPRING' | 'MAPLE' | 'MOONLIT';

let cachedTreeGeos: {
  rootTrunk: THREE.CylinderGeometry;
  mainTrunk: THREE.CylinderGeometry;
  bough: THREE.CylinderGeometry;
  icoMain: THREE.IcosahedronGeometry;
  icoSideA: THREE.IcosahedronGeometry;
  icoSideB: THREE.IcosahedronGeometry;
  icoFront: THREE.IcosahedronGeometry;
  icoCrown: THREE.IcosahedronGeometry;
  cardPlane: THREE.PlaneGeometry;
} | null = null;

function getSharedTreeGeos() {
  if (!cachedTreeGeos) {
    cachedTreeGeos = {
      rootTrunk: new THREE.CylinderGeometry(0.24, 0.42, 0.56, 7),
      mainTrunk: new THREE.CylinderGeometry(0.16, 0.26, 1.88, 7),
      bough: new THREE.CylinderGeometry(0.07, 0.13, 1.15, 6),
      icoMain: new THREE.IcosahedronGeometry(0.98, 1),
      icoSideA: new THREE.IcosahedronGeometry(0.74, 1),
      icoSideB: new THREE.IcosahedronGeometry(0.78, 1),
      icoFront: new THREE.IcosahedronGeometry(0.68, 1),
      icoCrown: new THREE.IcosahedronGeometry(0.64, 1),
      cardPlane: new THREE.PlaneGeometry(0.82, 0.82),
    };
  }
  return cachedTreeGeos;
}

const cachedCanopyMats = new Map<string, THREE.Material>();
function getSharedCanopyMat(colorHex: string): THREE.Material {
  let mat = cachedCanopyMats.get(colorHex);
  if (!mat) {
    mat = new (THREE as any).MeshToonMaterial({
      map: getCanopySurfaceTexture(),
      color: colorHex,
      gradientMap: getEnvToonRamp(),
    }) as THREE.Material;
    cachedCanopyMats.set(colorHex, mat);
  }
  return mat;
}

/** Multi-branching regional stylized tree with painterly foliage, variants & shared camera-aware occlusion */
export function StylizedTree({
  position = [0, 0, 0],
  scale = 1,
  variant,
  canopyPrimary,
  canopyHighlight,
  canopyShadow,
  trunkColor = '#6A4D3E',
  occludePlayerRef,
  enableOcclusion,
  lowQuality = false,
  paused = false,
}: {
  position?: [number, number, number];
  scale?: number;
  variant?: TreeVariant;
  canopyPrimary?: string;
  canopyHighlight?: string;
  canopyShadow?: string;
  trunkColor?: string;
  occludePlayerRef?: React.MutableRefObject<THREE.Vector3>;
  enableOcclusion?: boolean;
  lowQuality?: boolean;
  paused?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tGeos = useMemo(() => getSharedTreeGeos(), []);
  const canopyTex = useMemo(() => getCanopySurfaceTexture(), []);
  const cardTex = useMemo(() => getBlossomCardTexture(), []);
  const rootRef = useRef<THREE.Group>(null);
  const canopyRef = useRef<THREE.Group>(null);

  const pal =
    variant === 'BLOSSOM'
      ? {p: '#EAB0C5', h: '#FFF0D7', s: '#B97078'}
      : variant === 'MAPLE'
        ? {p: '#B66A4E', h: '#DAA15D', s: '#743F42'}
        : variant === 'MOONLIT'
          ? {p: '#6B9FA4', h: '#A4C9C0', s: '#385C75'}
          : {p: '#58855A', h: '#77A36D', s: '#355C49'};

  const cP = canopyPrimary ?? pal.p;
  const cH = canopyHighlight ?? pal.h;
  const cS = canopyShadow ?? pal.s;

  useCameraOcclusion(rootRef, {
    enabled: Boolean(enableOcclusion ?? occludePlayerRef),
    category: 'FOLIAGE',
    localBounds: {
      min: [-1.85, 1.9, -1.55],
      max: [1.85, 4.15, 1.55],
    },
    fadedOpacity: 0.25,
    fadeRate: 9.0,
    fadeAllMeshes: false,
    depsKey: cP,
  });

  useEnvBatchAnimation(canopyRef, {
    enabled: !paused,
    kind: 'TREE_CANOPY',
    phase: position[0] * 0.5,
    amp: 0.022,
    speed: 0.9,
    posX: position[0],
    posZ: position[2],
  });

  const asym = variant === 'MAPLE' ? 0.14 : variant === 'MOONLIT' ? -0.12 : 0.05;
  const trunkMat = getSharedEnvToonMat(trunkColor);
  const canOccludeTree = Boolean(enableOcclusion ?? occludePlayerRef);

  return (
    <group ref={rootRef} position={position} scale={scale}>
      <ContactShadow radius={1.45} opacity={0.52} position={[0, 0.028, 0]} />
      <mesh geometry={tGeos.rootTrunk} material={trunkMat} position={[0, 0.28, 0]} castShadow={!lowQuality} />
      <mesh geometry={tGeos.mainTrunk} material={trunkMat} position={[0, 1.32, 0]} rotation={[0.04, 0, -0.05 + asym]} castShadow={!lowQuality} />
      <mesh geometry={tGeos.bough} material={trunkMat} position={[-0.45, 2.1, 0.15]} rotation={[0.15, 0, 0.68]} />
      <mesh geometry={tGeos.bough} material={trunkMat} position={[0.48, 2.18, -0.18]} rotation={[-0.18, 0, -0.64]} />

      <group ref={canopyRef}>
        <mesh userData={{fadeable: true}} geometry={tGeos.icoMain} position={[asym * 1.4, 3.02, 0]} scale={[1.22, 0.58, 1.12]} castShadow={!lowQuality} material={canOccludeTree ? undefined : getSharedCanopyMat(cP)}>
          {canOccludeTree && <meshToonMaterial map={canopyTex} color={cP} gradientMap={envRamp} />}
        </mesh>
        <mesh userData={{fadeable: true}} geometry={tGeos.icoSideA} position={[-0.96, 2.58, 0.32]} scale={[1.05, 0.54, 0.92]} material={canOccludeTree ? undefined : getSharedCanopyMat(cH)}>
          {canOccludeTree && <meshToonMaterial map={canopyTex} color={cH} gradientMap={envRamp} />}
        </mesh>
        <mesh userData={{fadeable: true}} geometry={tGeos.icoSideB} position={[0.98, 2.66, -0.28]} scale={[1.08, 0.52, 0.94]} material={canOccludeTree ? undefined : getSharedCanopyMat(cS)}>
          {canOccludeTree && <meshToonMaterial map={canopyTex} color={cS} gradientMap={envRamp} />}
        </mesh>
        <mesh userData={{fadeable: true}} geometry={tGeos.icoFront} position={[0.14, 2.56, 0.88]} scale={[0.96, 0.5, 0.86]} material={canOccludeTree ? undefined : getSharedCanopyMat(cH)}>
          {canOccludeTree && <meshToonMaterial map={canopyTex} color={cH} gradientMap={envRamp} />}
        </mesh>
        <mesh userData={{fadeable: true}} geometry={tGeos.icoCrown} position={[0.16 + asym, 3.56, 0.08]} scale={[0.98, 0.48, 0.88]} material={canOccludeTree ? undefined : getSharedCanopyMat(cH)}>
          {canOccludeTree && <meshToonMaterial map={canopyTex} color={cH} gradientMap={envRamp} />}
        </mesh>
        {/* Airy Blossom / Leaf Silhouette Accent Cards (omitted on LOW to reduce alpha-tested DoubleSide overdraw) */}
        {!lowQuality && (
          <>
            <mesh userData={{fadeable: true}} geometry={tGeos.cardPlane} position={[-1.35, 2.8, 0.5]} rotation={[0.2, 0.4, 0]}>
              <meshToonMaterial map={cardTex} color={cH} gradientMap={envRamp} alphaTest={0.35} side={THREE.DoubleSide} />
            </mesh>
            <mesh userData={{fadeable: true}} geometry={tGeos.cardPlane} position={[1.32, 2.86, 0.35]} rotation={[0.15, -0.45, 0]}>
              <meshToonMaterial map={cardTex} color={cP} gradientMap={envRamp} alphaTest={0.35} side={THREE.DoubleSide} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

/** Readable pixel-art mounted facility signboard */
export function SignpostPlaque({
  position = [0, 0, 0],
  rotationY = 0,
  title,
  subtitle,
  accentHex = '#F1C57D',
  iconKind = 'guild',
  width = 2.25,
  height = 0.82,
}: {
  position?: [number, number, number];
  rotationY?: number;
  title: string;
  subtitle: string;
  accentHex?: string;
  iconKind?: SignIconKind;
  width?: number;
  height?: number;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(
    () => getSignboardTexture(title, subtitle, accentHex, iconKind),
    [title, subtitle, accentHex, iconKind],
  );
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
    width,
    height,
    title,
    subtitle,
  ]);
  return (
    <group ref={grpRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <boxGeometry args={[width + 0.12, height + 0.12, 0.1]} />
        <meshToonMaterial color="#49382F" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, 0, 0.056]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={tex} />
      </mesh>
    </group>
  );
}

/** Miniature shrine alcove with pitched roof and warm votive light */
export function MiniShrine({
  position = [0, 0, 0],
  rotationY = 0,
  lit = true,
}: {
  position?: [number, number, number];
  rotationY?: number;
  lit?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
    lit,
  ]);
  return (
    <group ref={grpRef} position={position} rotation={[0, rotationY, 0]}>
      <mesh
        position={[0, 0.32, 0]}
        geometry={getSharedBoxGeo(1.05, 0.64, 0.85)}
        material={getSharedEnvToonMat('#C8C4B4')}
      />
      <mesh
        position={[0, 0.92, 0]}
        geometry={getSharedBoxGeo(0.82, 0.58, 0.66)}
        material={getSharedEnvToonMat('#8E674C')}
      />
      <mesh
        position={[0, 0.9, 0.34]}
        geometry={getSharedBoxGeo(0.38, 0.36, 0.04)}
        material={getSharedEnvStdMat(
          lit ? '#FFF0D7' : '#475569',
          lit ? '#F1C57D' : '#0f172a',
          lit ? 0.85 : 0.05,
        )}
      />
      <mesh
        position={[0, 1.38, 0]}
        rotation={[0, Math.PI / 4, 0]}
        geometry={getSharedConeGeo(0.85, 0.42, 4)}
        material={getSharedEnvToonMat('#59687D')}
      />
    </group>
  );
}

/** Cozy decorative Warden Haven residential cottage with camera-aware roof & wall occlusion */
export function ResidentialCottage({
  position = [0, 0, 0],
  rotationY = 0,
  roofColor = '#59687D',
  wallColor = '#FFF0D7',
  enableOcclusion = true,
  paused = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  roofColor?: string;
  wallColor?: string;
  enableOcclusion?: boolean;
  paused?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  const laundryRef = useRef<THREE.Group>(null);
  const wallFadeRef = useRef<THREE.Group>(null);

  useCameraOcclusion(wallFadeRef, {
    enabled: enableOcclusion,
    category: 'WALL',
    localBounds: {
      min: [-1.95, 0.35, -1.65],
      max: [1.95, 2.9, 1.65],
    },
    fadedOpacity: 0.32,
    fadeRate: 9.5,
    fadeAllMeshes: true,
  });

  useEnvBatchAnimation(laundryRef, {
    enabled: !paused,
    kind: 'BANNER_SWAY',
    phase: position[0],
    amp: 0.08,
    speed: 1.8,
    posX: position[0],
    posZ: position[2],
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <StoneFoundation width={4.0} depth={3.4} height={0.28} region="HQ" />
      <group ref={wallFadeRef}>
        <mesh position={[0, 1.55, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.65, 2.55, 3.05]} />
          <meshToonMaterial color={wallColor} gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, 2.38, 1.78]} castShadow>
          <boxGeometry args={[3.4, 0.1, 0.52]} />
          <meshToonMaterial map={tex.woodBeam} color="#B88967" gradientMap={envRamp} />
        </mesh>
      </group>
      {[-1.78, 1.78].map((px, i) => (
        <mesh key={i} position={[px, 1.55, 1.5]}>
          <boxGeometry args={[0.16, 2.6, 0.14]} />
          <meshToonMaterial color="#8E674C" gradientMap={envRamp} />
        </mesh>
      ))}
      <ArchDoorway position={[-0.78, 0.28, 1.52]} width={1.0} height={1.75} />
      <FramedWindow position={[0.78, 1.55, 1.52]} width={0.92} height={0.85} lit />
      <FlowerPlanter
        position={[0.78, 0.78, 1.72]}
        width={1.02}
        depth={0.34}
        blooming
        blossomColor="#EAB0C5"
      />
      <group ref={laundryRef} position={[2.18, 1.75, 0.4]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.85, 0.03, 0.03]} />
          <meshToonMaterial color="#49382F" gradientMap={envRamp} />
        </mesh>
        <mesh position={[-0.18, -0.3, 0]}>
          <boxGeometry args={[0.28, 0.52, 0.03]} />
          <meshToonMaterial color="#77A36D" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0.2, -0.28, 0]}>
          <boxGeometry args={[0.3, 0.46, 0.03]} />
          <meshToonMaterial color="#FFF0D7" gradientMap={envRamp} />
        </mesh>
      </group>
      <mesh position={[-1.55, 0.46, 1.85]} castShadow>
        <cylinderGeometry args={[0.24, 0.2, 0.36, 8]} />
        <meshToonMaterial color="#B88967" gradientMap={envRamp} />
      </mesh>
      <TiledRoof
        width={4.1}
        depth={3.6}
        height={1.35}
        position={[0, 2.82, 0]}
        roofColor={roofColor}
        trimColor="#FFF0D7"
        finialColor="#E6C98B"
        enableOcclusion={enableOcclusion}
      />
    </group>
  );
}

/** Communal village tea table with detailed ceramic teapot, teacups, open book & flower pot */
export function TeaTableCorner({
  position = [0, 0, 0],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const grpRef = useRef<THREE.Group>(null);
  useFreezeStaticMatrix(grpRef, [
    position[0],
    position[1],
    position[2],
    rotationY,
  ]);
  return (
    <group ref={grpRef} position={position} rotation={[0, rotationY, 0]}>
      <ContactShadow radius={1.25} opacity={0.48} />
      <mesh
        position={[0, 0.52, 0]}
        geometry={getSharedBoxGeo(1.42, 0.09, 0.92)}
        material={getSharedEnvToonMat('#B88967')}
        receiveShadow
      />
      {[-0.58, 0.58].map((lx, i) => (
        <mesh
          key={i}
          position={[lx, 0.25, 0]}
          geometry={getSharedBoxGeo(0.1, 0.5, 0.74)}
          material={getSharedEnvToonMat('#49382F')}
        />
      ))}
      <group position={[-0.14, 0.62, 0.04]}>
        <mesh geometry={getSharedSphereGeo(0.11, 8, 8)} material={getSharedEnvToonMat('#355C49')} />
        <mesh
          position={[0, 0.11, 0]}
          geometry={getSharedSphereGeo(0.035, 6, 6)}
          material={getSharedEnvToonMat('#D5D1BE')}
        />
        <mesh
          position={[0.12, 0.04, 0]}
          rotation={[0, 0, -0.7]}
          geometry={getSharedCylGeo(0.018, 0.028, 0.12, 6)}
          material={getSharedEnvToonMat('#355C49')}
        />
      </group>
      <mesh
        position={[0.18, 0.61, 0.18]}
        geometry={getSharedCylGeo(0.052, 0.042, 0.09, 8)}
        material={getSharedEnvToonMat('#FFF0D7')}
      />
      <mesh
        position={[-0.4, 0.61, -0.14]}
        geometry={getSharedCylGeo(0.052, 0.042, 0.09, 8)}
        material={getSharedEnvToonMat('#FFF0D7')}
      />
      <mesh
        position={[0.38, 0.59, -0.18]}
        rotation={[0, 0.35, 0]}
        geometry={getSharedBoxGeo(0.32, 0.04, 0.24)}
        material={getSharedEnvToonMat('#FFF0D7')}
      />
      <group position={[-0.44, 0.57, 0.22]}>
        <mesh
          position={[0, 0.06, 0]}
          geometry={getSharedCylGeo(0.08, 0.06, 0.12, 8)}
          material={getSharedEnvToonMat('#B88967')}
        />
        <mesh
          position={[0, 0.16, 0]}
          scale={0.075}
          geometry={getSharedDodeca()}
          material={getSharedEnvToonMat('#EAB0C5')}
        />
      </group>
      {[-0.98, 0.98].map((sx, i) => (
        <group key={i} position={[sx, 0, 0]}>
          <mesh
            position={[0, 0.44, 0]}
            geometry={getSharedCylGeo(0.24, 0.22, 0.08, 8)}
            material={getSharedEnvToonMat('#B88967')}
          />
          <mesh
            position={[0, 0.21, 0]}
            geometry={getSharedCylGeo(0.12, 0.16, 0.42, 6)}
            material={getSharedEnvToonMat('#49382F')}
          />
        </group>
      ))}
    </group>
  );
}

/** Decorative display rack showcasing original miniature models of all 4 FRACTURED weapons */
export function FourWeaponDisplayRack({
  position = [0, 0, 0],
  rotationY = 0,
  illuminated = false,
}: {
  position?: [number, number, number];
  rotationY?: number;
  illuminated?: boolean;
}) {
  const envRamp = useMemo(() => getEnvToonRamp(), []);
  const tex = useMemo(() => getEnvTextures('HQ'), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.92, 0]} castShadow>
        <boxGeometry args={[2.15, 1.84, 0.34]} />
        <meshToonMaterial map={tex.woodBeam} color="#A67A5A" gradientMap={envRamp} />
      </mesh>
      <mesh position={[0, 1.88, 0]}>
        <boxGeometry args={[2.32, 0.14, 0.42]} />
        <meshStandardMaterial color="#E6C98B" metalness={0.5} roughness={0.35} />
      </mesh>
      <group position={[-0.75, 1.05, 0.22]}>
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.32, 0.18]} />
          <meshToonMaterial color="#59687D" gradientMap={envRamp} />
        </mesh>
        <mesh position={[0, 0.02, 0.1]}>
          <octahedronGeometry args={[0.075, 0]} />
          <meshStandardMaterial
            color="#C64C45"
            emissive="#C64C45"
            emissiveIntensity={illuminated ? 1.0 : 0.4}
          />
        </mesh>
      </group>
      <group position={[-0.25, 1.02, 0.22]} rotation={[0, 0, 0.14]}>
        <mesh>
          <boxGeometry args={[0.06, 1.18, 0.03]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, -0.45, 0]}>
          <boxGeometry args={[0.18, 0.05, 0.06]} />
          <meshStandardMaterial color="#E6C98B" metalness={0.65} roughness={0.3} />
        </mesh>
      </group>
      <group position={[0.26, 1.04, 0.22]}>
        <mesh rotation={[0, 0, 0.34]}>
          <boxGeometry args={[0.055, 0.78, 0.03]} />
          <meshStandardMaterial
            color="#83BCCB"
            emissive="#59687D"
            emissiveIntensity={illuminated ? 0.85 : 0.3}
          />
        </mesh>
        <mesh rotation={[0, 0, -0.34]}>
          <boxGeometry args={[0.055, 0.78, 0.03]} />
          <meshStandardMaterial
            color="#EAB0C5"
            emissive="#B97078"
            emissiveIntensity={illuminated ? 0.85 : 0.3}
          />
        </mesh>
      </group>
      <group position={[0.76, 1.0, 0.22]} rotation={[0, 0, -0.1]}>
        <mesh>
          <cylinderGeometry args={[0.025, 0.025, 1.32, 6]} />
          <meshToonMaterial color="#49382F" gradientMap={envRamp} />
        </mesh>
        <mesh position={[-0.18, 0.56, 0]} rotation={[0, 0, 0.42]}>
          <boxGeometry args={[0.42, 0.11, 0.035]} />
          <meshStandardMaterial color="#FFF0D7" metalness={0.65} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}
