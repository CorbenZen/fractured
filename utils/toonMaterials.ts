import * as THREE from 'three';

let cachedThreeBand: THREE.DataTexture | null = null;
let cachedTwoBand: THREE.DataTexture | null = null;
let cachedEnvRamp: THREE.DataTexture | null = null;
let cachedSkinRamp: THREE.DataTexture | null = null;
let cachedHairTex: THREE.CanvasTexture | null = null;
let cachedVanguardClothTex: THREE.CanvasTexture | null = null;
const cachedIrisTextures = new Map<string, THREE.CanvasTexture>();

/** Marks cached toon ramps & character textures for GPU re-upload after WebGL context restoration. */
export function revalidateCachedToonTextures(): void {
  if (cachedThreeBand) cachedThreeBand.needsUpdate = true;
  if (cachedTwoBand) cachedTwoBand.needsUpdate = true;
  if (cachedEnvRamp) cachedEnvRamp.needsUpdate = true;
  if (cachedSkinRamp) cachedSkinRamp.needsUpdate = true;
  if (cachedHairTex) cachedHairTex.needsUpdate = true;
  if (cachedVanguardClothTex) cachedVanguardClothTex.needsUpdate = true;
  cachedIrisTextures.forEach((t) => {
    t.needsUpdate = true;
  });
}

/**
 * 3-band anime cel-shading shadow ramp (cool-tinted deep shadow, crisp midtone, bright cel highlight).
 */
export function getToonRamp3(): THREE.DataTexture {
  if (cachedThreeBand) return cachedThreeBand;
  const data = new Uint8Array([
    102, 106, 128, 255, // crisp cool-indigo shadow band
    188, 190, 204, 255, // clean anime midtone
    255, 255, 255, 255, // lit cel highlight
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedThreeBand = tex;
  return tex;
}

/**
 * Refined 4-band natural anime skin ramp (gentle rosy-warm shadow separation, smooth cheek gradation,
 * zero washed-out glow or muddy grey face shadows in close-ups and gameplay).
 */
export function getToonRampSkin(): THREE.DataTexture {
  if (cachedSkinRamp) return cachedSkinRamp;
  const data = new Uint8Array([
    186, 140, 132, 255, // soft warm-rose cel shadow
    218, 178, 162, 255, // subtle cheek transition
    238, 208, 194, 255, // clean natural anime midtone
    250, 236, 226, 255, // restrained porcelain highlight
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedSkinRamp = tex;
  return tex;
}

/**
 * 2-band sharp anime shadow ramp (retained for legacy callers).
 */
export function getToonRamp2(): THREE.DataTexture {
  if (cachedTwoBand) return cachedTwoBand;
  const data = new Uint8Array([
    126, 130, 148, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 2, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedTwoBand = tex;
  return tex;
}

/**
 * Celestial Storybook 3D environmental shading ramp:
 * Smooth 5-step cool-shadow to sunlit-highlight gradient (LinearFilter) for architecture,
 * stone paving, wood, and foliage, keeping character silhouettes crisper than the world.
 */
export function getEnvToonRamp(): THREE.DataTexture {
  if (cachedEnvRamp) return cachedEnvRamp;
  const data = new Uint8Array([
    124, 134, 156, 255,
    168, 175, 192, 255,
    210, 212, 218, 255,
    238, 237, 234, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 5, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedEnvRamp = tex;
  return tex;
}

/**
 * Generates a high-resolution (256x256) painted anime iris CanvasTexture.
 * Features deep limbal outline, upper-eyelash cast shadow, rich vertical gradient,
 * delicate radial iris fibers, luminous lower crescent bounce light, and subtle inner pupil halo.
 */
export function createAnimeIrisTexture(
  primaryHex: string,
  highlightHex: string,
): THREE.CanvasTexture {
  const key = `${primaryHex}|${highlightHex}`;
  const existing = cachedIrisTextures.get(key);
  if (existing) return existing;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.47;

  ctx.clearRect(0, 0, size, size);

  // Outer dark iris limbal border
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#090b14';
  ctx.fill();

  // Main rich vertical iris gradient (deep upper shadow -> saturated body -> luminous lower glow)
  const grad = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  grad.addColorStop(0.0, '#0d0917');
  grad.addColorStop(0.24, '#1b1128');
  grad.addColorStop(0.5, primaryHex);
  grad.addColorStop(0.84, highlightHex);
  grad.addColorStop(1.0, '#fff7ed');
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.89, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Luminous lower crescent bounce-light inside iris
  const crescent = ctx.createRadialGradient(
    cx,
    cy + r * 0.42,
    r * 0.06,
    cx,
    cy + r * 0.36,
    r * 0.62,
  );
  crescent.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
  crescent.addColorStop(0.55, 'rgba(255, 255, 255, 0.16)');
  crescent.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = crescent;
  ctx.fillRect(0, 0, size, size);

  // Fine radial anime iris striations
  ctx.translate(cx, cy);
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    ctx.strokeStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(10,12,24,0.28)';
    ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang) * r * 0.28, Math.sin(ang) * r * 0.28);
    ctx.lineTo(Math.cos(ang) * r * 0.85, Math.sin(ang) * r * 0.85);
    ctx.stroke();
  }

  // Subtle dark cast shadow from upper eyelid across top 36% of iris
  const topShade = ctx.createLinearGradient(0, -r, 0, -r * 0.08);
  topShade.addColorStop(0, 'rgba(6, 7, 15, 0.78)');
  topShade.addColorStop(1, 'rgba(6, 7, 15, 0.0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(-r, -r, r * 2, r * 0.96);

  // Inner luminous collar around pupil
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedIrisTextures.set(key, tex);
  return tex;
}

/**
 * Generates a refined silky layered black anime hair texture with subtle cool-slate angel-ring sheen
 * and fine painted strand variations (never flat plastic black).
 */
export function createAnimeHairTexture(): THREE.CanvasTexture {
  if (cachedHairTex) return cachedHairTex;
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0.0, '#090b13');
  g.addColorStop(0.28, '#131726');
  g.addColorStop(0.41, '#262d47'); // refined silky crown highlight band
  g.addColorStop(0.49, '#313a5c');
  g.addColorStop(0.58, '#141826');
  g.addColorStop(1.0, '#080910');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let x = 2; x < w; x += 4) {
    const bright = (x * 13) % 7 === 0;
    ctx.strokeStyle = bright
      ? 'rgba(164, 184, 218, 0.14)'
      : 'rgba(6, 8, 15, 0.35)';
    ctx.lineWidth = bright ? 1.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHairTex = tex;
  return tex;
}

/**
 * Generates a refined woven combat-coat cloth texture with subtle twill grain and stitched seam accents
 * so cloth clearly contrasts against smooth leather and metallic armor plates.
 */
export function createVanguardClothTexture(): THREE.CanvasTexture {
  if (cachedVanguardClothTex) return cachedVanguardClothTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e6e8f0';
  ctx.fillRect(0, 0, size, size);

  // Fine diagonal twill weave
  ctx.strokeStyle = 'rgba(20, 24, 38, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = -size; i < size * 2; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();
  }

  // Subtle vertical tailored seam piping
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(size * 0.25, 0);
  ctx.lineTo(size * 0.25, size);
  ctx.moveTo(size * 0.75, 0);
  ctx.lineTo(size * 0.75, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedVanguardClothTex = tex;
  return tex;
}

/**
 * Attaches an anime Fresnel rim-light shader injection to a MeshToonMaterial.
 * Gives crisp silhouette separation without harsh neon washes or glowing skin.
 */
export function applyAnimeRimLight<T = any>(
  material: T,
  rimHex = '#93c5fd',
  rimPower = 2.8,
  rimIntensity = 0.42,
): T {
  const rimCol = new THREE.Color(rimHex);
  const mat = material as any;
  mat.onBeforeCompile = (shader: any) => {
    shader.uniforms.uRimColor = {value: rimCol};
    shader.uniforms.uRimPower = {value: rimPower};
    shader.uniforms.uRimIntensity = {value: rimIntensity};
    shader.fragmentShader =
      `uniform vec3 uRimColor;\nuniform float uRimPower;\nuniform float uRimIntensity;\n` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 nView = normalize(vNormal);
        vec3 vDir = normalize(vViewPosition);
        float rimTerm = pow(1.0 - clamp(dot(nView, vDir), 0.0, 1.0), uRimPower);
        outgoingLight += uRimColor * smoothstep(0.52, 0.9, rimTerm) * uRimIntensity;
        #include <opaque_fragment>
        `,
      );
  };
  mat.customProgramCacheKey = () =>
    `animeRim_${rimHex}_${rimPower}_${rimIntensity}`;
  return material;
}
