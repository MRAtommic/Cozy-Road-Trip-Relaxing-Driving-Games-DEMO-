import * as THREE from 'three';
import { assetUrl } from '../core/assets';

const loader = new THREE.TextureLoader();

const isMobileDevice =
  typeof window !== 'undefined' &&
  (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

function loadMap(path: string, repeatX: number, repeatY: number, isColor: boolean): THREE.Texture {
  const tex = loader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = isMobileDevice ? 1 : 2;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function makePBR(
  folder: string,
  repeatX: number,
  repeatY: number,
  opts?: {
    color?: number;
    roughness?: number;
    metalness?: number;
    normalScale?: number;
    skipHeavyMapsOnMobile?: boolean;
  }
): THREE.MeshStandardMaterial {
  const base = assetUrl(`assets/textures/${folder}`);
  const normalScale = opts?.normalScale ?? 1.0;
  const lightMobile = isMobileDevice && opts?.skipHeavyMapsOnMobile !== false;

  if (lightMobile) {
    // Lean mobile material (diffuse map only -> saves 66% mobile GPU VRAM & prevents ground texture drop!)
    return new THREE.MeshStandardMaterial({
      color: opts?.color ?? 0xffffff,
      map: loadMap(`${base}/diffuse.jpg`, repeatX, repeatY, true),
      roughness: opts?.roughness ?? 0.92,
      metalness: opts?.metalness ?? 0.0,
    });
  }

  return new THREE.MeshStandardMaterial({
    color: opts?.color ?? 0xffffff,
    map: loadMap(`${base}/diffuse.jpg`, repeatX, repeatY, true),
    normalMap: loadMap(`${base}/normal.jpg`, repeatX, repeatY, false),
    normalScale: new THREE.Vector2(normalScale, normalScale),
    roughnessMap: loadMap(`${base}/roughness.jpg`, repeatX, repeatY, false),
    roughness: opts?.roughness ?? 1.0,
    metalness: opts?.metalness ?? 0.0,
  });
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
  // Use modest repeat (42 instead of 120) so mobile mediump UV precision never overflows!
  return {
    asphaltRoad: makePBR('asphalt', 2, 48, {
      color: 0xb0b4ba,
      roughness: 0.94,
      metalness: 0.05,
      normalScale: 1.15,
    }),
    concrete: makePBR('concrete', 4, 4, {
      color: 0xdedad2,
      roughness: 0.96,
      normalScale: 0.9,
    }),
    grass: makePBR('grass', 38, 38, {
      color: 0x9ab078,
      roughness: 0.98,
      normalScale: 0.95,
    }),
    plasterWall: makePBR('plaster', 2, 2, {
      color: 0xf2ece0,
      roughness: 0.94,
      normalScale: 0.65,
    }),
    plasterSage: makePBR('plaster', 2, 2, {
      color: 0xd0d8cc,
      roughness: 0.94,
      normalScale: 0.65,
    }),
    plasterSand: makePBR('plaster', 2, 2, {
      color: 0xe6d3bc,
      roughness: 0.94,
      normalScale: 0.65,
    }),
    brickWall: makePBR('brick', 3, 2, {
      color: 0xd9c2b2,
      roughness: 0.92,
      normalScale: 1.1,
    }),
    stoneWall: makePBR('stone_wall', 3, 2, {
      color: 0xcfcac0,
      roughness: 0.96,
      normalScale: 1.1,
    }),
    corrugatedMetal: makePBR('corrugated', 4, 3, {
      color: 0x9aa2a8,
      roughness: 0.58,
      metalness: 0.62,
      normalScale: 1.0,
    }),
    woodDeck: makePBR('wood', 4, 4, {
      color: 0xd8be9e,
      roughness: 0.78,
      normalScale: 0.85,
    }),
    roofTile: makePBR('roof', 5, 4, {
      color: 0x82868c,
      roughness: 0.84,
      metalness: 0.08,
      normalScale: 1.0,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x262a30,
      roughness: 0.44,
      metalness: 0.74,
    }),
    warmTimber: new THREE.MeshStandardMaterial({
      color: 0x5c3e26,
      roughness: 0.72,
      metalness: 0.04,
    }),
    windowGlass: new THREE.MeshStandardMaterial({
      color: 0x2c4254,
      roughness: 0.12,
      metalness: 0.55,
    }),
  };
}
