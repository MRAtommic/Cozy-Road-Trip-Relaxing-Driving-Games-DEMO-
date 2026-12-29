import * as THREE from 'three';
import { assetUrl } from '../core/assets';
import { GraphicsQuality } from '../state/gameStore';

const loader = new THREE.TextureLoader();

/**
 * Shared Real-Time GPU Environment Uniforms driving wet-road puddle mirror reflections,
 * rain-soaked cliffs, wind-swaying tropical foliage & golden backlit leaf translucency!
 */
export const GLOBAL_VISUAL_UNIFORMS = {
  uWetness: { value: 0.0 },
  uTime: { value: 0.0 },
  uWindStrength: { value: 1.0 },
  uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
};

export function updateGlobalVisualUniforms(
  dt: number,
  elapsed: number,
  isRaining: boolean,
  windStrength: number,
  sunDir: THREE.Vector3
): void {
  const targetWet = isRaining ? 1.0 : 0.0;
  const speed = isRaining ? 0.55 : 0.09; // wets smoothly in rain, stays gleaming wet ~15s after rain stops!
  GLOBAL_VISUAL_UNIFORMS.uWetness.value +=
    (targetWet - GLOBAL_VISUAL_UNIFORMS.uWetness.value) * Math.min(1, dt * speed);
  GLOBAL_VISUAL_UNIFORMS.uTime.value = elapsed;
  GLOBAL_VISUAL_UNIFORMS.uWindStrength.value = windStrength;
  GLOBAL_VISUAL_UNIFORMS.uSunDir.value.copy(sunDir).normalize();
}

/**
 * Injects photorealistic World-Space Wet Asphalt, Tire-Wear Tracks, Mirror Rain Puddles
 * & Animated Raindrop Concentric Ripple Glints onto any highway/concrete MeshStandardMaterial!
 */
export function applyWetPuddleShader(mat: THREE.MeshStandardMaterial, puddleScale = 1.0): void {
  mat.customProgramCacheKey = () => `wet-puddle-${puddleScale}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWetness = GLOBAL_VISUAL_UNIFORMS.uWetness;
    shader.uniforms.uTime = GLOBAL_VISUAL_UNIFORMS.uTime;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWetWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWetWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWetness;
        uniform float uTime;
        varying vec3 vWetWorldPos;
        float wetPuddleField(vec2 p) {
          float n1 = sin(p.x * 0.24 + sin(p.y * 0.13) * 1.4) * cos(p.y * 0.17 + cos(p.x * 0.21));
          float n2 = sin(p.x * 0.62 - p.y * 0.41) * 0.5 + cos(p.x * 0.37 + p.y * 0.55) * 0.5;
          return clamp((n1 * 0.6 + n2 * 0.4) * 0.5 + 0.5, 0.0, 1.0);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Macro organic asphalt wear variation + subtle polished wheel-track patina
        float macroVar = 0.92 + 0.14 * sin(vWetWorldPos.z * 0.09 + sin(vWetWorldPos.x * 0.25));
        float puddleF = wetPuddleField(vWetWorldPos.xz * ${puddleScale.toFixed(2)});
        float puddleMask = smoothstep(0.46, 0.72, puddleF) * uWetness;
        // Porous wet stone darkens richly when soaked with rain!
        diffuseColor.rgb *= macroVar * mix(1.0, 0.52, uWetness * 0.72 + puddleMask * 0.28);
        // Subtle animated raindrop ripple highlights inside gleaming puddles
        if (puddleMask > 0.05) {
          vec2 cell = fract(vWetWorldPos.xz * 1.35) - 0.5;
          float rDist = length(cell);
          float phase = fract(uTime * 1.65 + sin(dot(floor(vWetWorldPos.xz * 1.35), vec2(12.9, 78.2))) * 43.0);
          float ring = smoothstep(0.055, 0.0, abs(rDist - phase * 0.42)) * (1.0 - phase) * puddleMask;
          diffuseColor.rgb += vec3(0.24, 0.28, 0.34) * ring;
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        if (uWetness > 0.005) {
          float pFieldR = wetPuddleField(vWetWorldPos.xz * ${puddleScale.toFixed(2)});
          float pMaskR = smoothstep(0.46, 0.72, pFieldR);
          float dampRough = mix(roughnessFactor, 0.28, uWetness * 0.85);
          roughnessFactor = mix(dampRough, 0.055, pMaskR * uWetness);
        }`
      );
  };
}

const isMobileDevice =
  typeof window !== 'undefined' &&
  (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

interface ManagedPBR {
  mat: THREE.MeshStandardMaterial;
  base: string;
  repeatX: number;
  repeatY: number;
  normalScale: number;
  hdLoaded: boolean;
}

const managedPBRList: ManagedPBR[] = [];

/**
 * Dynamically upgrades ALL PBR materials on mobile or desktop when the player
 * selects Medium or High graphics in Settings [O]!
 */
export function setTextureQuality(quality: GraphicsQuality): void {
  // High anisotropic filtering (16x / 8x / 4x) keeps highway asphalt, rock cliffs & timber razor-sharp into the distance!
  const aniso = quality === 'high' ? 16 : quality === 'medium' ? 8 : 4;
  const loadHD = quality === 'high' || quality === 'medium';

  for (const item of managedPBRList) {
    if (item.mat.map) {
      item.mat.map.anisotropy = aniso;
      item.mat.map.needsUpdate = true;
    }
    if (item.mat.normalMap) item.mat.normalMap.anisotropy = aniso;
    if (item.mat.roughnessMap) item.mat.roughnessMap.anisotropy = aniso;

    if (loadHD && !item.hdLoaded) {
      item.hdLoaded = true;
      loader.load(
        `${item.base}/normal.jpg`,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(item.repeatX, item.repeatY);
          tex.anisotropy = aniso;
          item.mat.normalMap = tex;
          item.mat.normalScale.set(item.normalScale * 1.48, item.normalScale * 1.48);
          item.mat.needsUpdate = true;
        },
        undefined,
        () => {}
      );
      loader.load(
        `${item.base}/roughness.jpg`,
        (tex) => {
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(item.repeatX, item.repeatY);
          tex.anisotropy = aniso;
          item.mat.roughnessMap = tex;
          item.mat.needsUpdate = true;
        },
        undefined,
        () => {}
      );
    }
  }
}

/**
 * Generates an instant, crisp 128px procedural fallback tile texture (0 ms load!)
 * so NO surface in the game can EVER render pitch black (#000000) while JPEGs load or if a fetch fails.
 */
function makeProceduralTile(
  baseHex: number,
  noiseAmt: number,
  repeatX: number,
  repeatY: number,
  pattern: 'noise' | 'asphalt' | 'brick' | 'wood' = 'noise'
): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const base = new THREE.Color(baseHex);
  const br = Math.round(base.r * 255);
  const bg = Math.round(base.g * 255);
  const bb = Math.round(base.b * 255);

  ctx.fillStyle = `rgb(${br},${bg},${bb})`;
  ctx.fillRect(0, 0, s, s);

  const img = ctx.getImageData(0, 0, s, s);
  const d = img.data;
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      let delta = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
      delta = (delta < 0 ? delta + 1 : delta) * 2 - 1;
      let n = delta * noiseAmt;
      if (pattern === 'asphalt') {
        n *= 1.15;
        if (Math.abs(delta) > 0.85) n += 16; // subtle aggregate grain speckles
      } else if (pattern === 'wood') {
        n = Math.sin(y * 0.42 + Math.sin(x * 0.08) * 2.5) * noiseAmt * 0.85 + delta * 6;
      } else if (pattern === 'brick') {
        const row = Math.floor(y / 16);
        const mortarY = y % 16 < 2;
        const mortarX = (x + (row % 2) * 16) % 32 < 2;
        if (mortarY || mortarX) n = -36;
      }
      const i = (y * s + x) * 4;
      d[i] = Math.max(0, Math.min(255, br + n));
      d[i + 1] = Math.max(0, Math.min(255, bg + n));
      d[i + 2] = Math.max(0, Math.min(255, bb + n));
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = isMobileDevice ? 1 : 2;
  return tex;
}

function makePBR(
  folder: string,
  repeatX: number,
  repeatY: number,
  opts: {
    color?: number;
    fallbackHex: number;
    noiseAmt?: number;
    pattern?: 'noise' | 'asphalt' | 'brick' | 'wood';
    roughness?: number;
    metalness?: number;
    normalScale?: number;
  }
): THREE.MeshStandardMaterial {
  const base = assetUrl(`assets/textures/${folder}`);
  const normalScale = opts.normalScale ?? 0.9;

  // Start IMMEDIATELY with a bright, crisp procedural tile texture (guaranteed NEVER black!)
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: makeProceduralTile(
      opts.fallbackHex,
      opts.noiseAmt ?? 18,
      repeatX,
      repeatY,
      opts.pattern ?? 'noise'
    ),
    roughness: opts.roughness ?? 0.9,
    metalness: opts.metalness ?? 0.0,
  });

  // Upgrade seamlessly to full Poly Haven CC0 PBR ONLY after the image successfully decodes!
  loader.load(
    `${base}/diffuse.jpg`,
    (tex) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = isMobileDevice ? 1 : 2;
      tex.colorSpace = THREE.SRGBColorSpace;
      mat.color.setHex(opts.color ?? 0xffffff);
      mat.map = tex;
      mat.needsUpdate = true;
    },
    undefined,
    () => {
      // Keep crisp procedural fallback safely if JPEG fails to load!
    }
  );

  // Register material so switching Settings [O] to Medium/High unlocks full normal/roughness PBR even on mobile!
  managedPBRList.push({
    mat,
    base,
    repeatX,
    repeatY,
    normalScale,
    hdLoaded: false,
  });

  return mat;
}

export interface PBRMaterialSet {
  asphaltRoad: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  grass: THREE.MeshStandardMaterial;
  plasterWall: THREE.MeshStandardMaterial;
  plasterSage: THREE.MeshStandardMaterial;
  plasterSand: THREE.MeshStandardMaterial;
  brickWall: THREE.MeshStandardMaterial;
  stoneWall: THREE.MeshStandardMaterial;
  corrugatedMetal: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  roofTile: THREE.MeshStandardMaterial;
  darkSteel: THREE.MeshStandardMaterial;
  warmTimber: THREE.MeshStandardMaterial;
  windowGlass: THREE.MeshStandardMaterial;
}

export function createPBRMaterials(): PBRMaterialSet {
  const asphaltRoad = makePBR('asphalt', 2, 48, {
    color: 0xc2c6cc,
    fallbackHex: 0x52565c,
    noiseAmt: 18,
    pattern: 'asphalt',
    roughness: 0.90,
    metalness: 0.05,
    normalScale: 1.15,
  });
  applyWetPuddleShader(asphaltRoad, 1.0);

  const concrete = makePBR('concrete', 4, 4, {
    color: 0xe6e2d8,
    fallbackHex: 0xc4bfb2,
    noiseAmt: 14,
    roughness: 0.92,
    normalScale: 0.95,
  });
  applyWetPuddleShader(concrete, 0.85);

  return {
    asphaltRoad,
    concrete,
    grass: makePBR('grass', 38, 38, {
      color: 0xa6be82,
      fallbackHex: 0x628043,
      noiseAmt: 22,
      roughness: 0.96,
      normalScale: 0.85,
    }),
    plasterWall: makePBR('plaster', 2, 2, {
      color: 0xf4efe4,
      fallbackHex: 0xebe3d3,
      noiseAmt: 10,
      roughness: 0.92,
      normalScale: 0.6,
    }),
    plasterSage: makePBR('plaster', 2, 2, {
      color: 0xd4ddd0,
      fallbackHex: 0xbac7b5,
      noiseAmt: 10,
      roughness: 0.92,
      normalScale: 0.6,
    }),
    plasterSand: makePBR('plaster', 2, 2, {
      color: 0xead8c2,
      fallbackHex: 0xd9c2a5,
      noiseAmt: 10,
      roughness: 0.92,
      normalScale: 0.6,
    }),
    brickWall: makePBR('brick', 3, 2, {
      color: 0xdec6b4,
      fallbackHex: 0x9c553e,
      noiseAmt: 14,
      pattern: 'brick',
      roughness: 0.92,
      normalScale: 1.0,
    }),
    stoneWall: makePBR('stone_wall', 3, 2, {
      color: 0xd8d2c8,
      fallbackHex: 0x9e9a90,
      noiseAmt: 20,
      roughness: 0.94,
      normalScale: 1.0,
    }),
    corrugatedMetal: makePBR('corrugated', 4, 3, {
      color: 0xadb4ba,
      fallbackHex: 0x7e878f,
      noiseAmt: 14,
      roughness: 0.56,
      metalness: 0.52,
      normalScale: 0.9,
    }),
    woodDeck: makePBR('wood', 4, 4, {
      color: 0xdfc6a4,
      fallbackHex: 0x9e7a52,
      noiseAmt: 18,
      pattern: 'wood',
      roughness: 0.78,
      normalScale: 0.8,
    }),
    roofTile: makePBR('roof', 5, 4, {
      color: 0x94989e,
      fallbackHex: 0x5c6066,
      noiseAmt: 16,
      pattern: 'brick',
      roughness: 0.84,
      metalness: 0.08,
      normalScale: 0.9,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x2c3138,
      roughness: 0.44,
      metalness: 0.68,
    }),
    warmTimber: new THREE.MeshStandardMaterial({
      color: 0x7a5434,
      roughness: 0.72,
      metalness: 0.04,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: 0x3b5870,
      roughness: 0.14,
      metalness: 0.45,
    }),
  };
}
