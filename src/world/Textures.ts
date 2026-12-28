import * as THREE from 'three';
import { assetUrl } from '../core/assets';

const loader = new THREE.TextureLoader();

function loadMap(path: string, repeatX: number, repeatY: number, isColor: boolean): THREE.Texture {
  const tex = loader.load(path);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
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
  }
): THREE.MeshStandardMaterial {
  const base = assetUrl(`assets/textures/${folder}`);
  const normalScale = opts?.normalScale ?? 1.0;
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
  return {
    asphaltRoad: makePBR('asphalt', 2, 95, {
      color: 0xaeb2b8,
      roughness: 0.94,
      metalness: 0.05,
      normalScale: 1.25,
    }),
    concrete: makePBR('concrete', 4, 4, {
      color: 0xdedad2,
      roughness: 0.96,
      normalScale: 0.95,
    }),
    grass: makePBR('grass', 120, 120, {
      color: 0xb5c892,
      roughness: 1.0,
      normalScale: 1.15,
    }),
    plasterWall: makePBR('plaster', 2, 2, {
      color: 0xf2ece0,
      roughness: 0.94,
      normalScale: 0.7,
    }),
    plasterSage: makePBR('plaster', 2, 2, {
      color: 0xd0d8cc,
      roughness: 0.94,
      normalScale: 0.7,
    }),
    plasterSand: makePBR('plaster', 2, 2, {
      color: 0xe6d3bc,
      roughness: 0.94,
      normalScale: 0.7,
    }),
    brickWall: makePBR('brick', 3, 2, {
      color: 0xd9c2b2,
      roughness: 0.92,
      normalScale: 1.2,
    }),
    stoneWall: makePBR('stone_wall', 3, 2, {
      color: 0xcfcac0,
      roughness: 0.96,
      normalScale: 1.25,
    }),
    corrugatedMetal: makePBR('corrugated', 4, 3, {
      color: 0x9aa2a8,
      roughness: 0.58,
      metalness: 0.65,
      normalScale: 1.15,
    }),
    woodDeck: makePBR('wood', 4, 4, {
      color: 0xd8be9e,
      roughness: 0.76,
      normalScale: 0.9,
    }),
    roofTile: makePBR('roof', 5, 4, {
      color: 0x82868c,
      roughness: 0.84,
      metalness: 0.08,
      normalScale: 1.15,
    }),
    darkSteel: new THREE.MeshStandardMaterial({
      color: 0x262a30,
      roughness: 0.44,
      metalness: 0.76,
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
