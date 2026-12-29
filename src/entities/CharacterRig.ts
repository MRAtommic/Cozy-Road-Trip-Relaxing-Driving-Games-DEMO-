import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { assetUrl } from '../core/assets';

let riggedPromise: Promise<GLTF | null> | null = null;

function loadRiggedCharacterGLB(): Promise<GLTF | null> {
  if (!riggedPromise) {
    const loader = new GLTFLoader();
    riggedPromise = new Promise((resolve) => {
      loader.load(
        assetUrl('assets/models/traveler_rigged.glb'),
        (gltf) => resolve(gltf),
        undefined,
        (err) => {
          console.error('Failed to load traveler_rigged.glb:', err);
          resolve(null);
        }
      );
    });
  }
  return riggedPromise;
}

export interface CharacterInstance {
  root: THREE.Group;
  carryAnchor: THREE.Group;
  setAction: (clip: 'Idle' | 'Walk' | 'Carry', speedScale?: number) => void;
  setOutfitColors: (jacketHex: number, pantsHex: number) => void;
  update: (dt: number) => void;
}

export interface CharacterAppearance {
  jacketColor?: number;
  pantsColor?: number;
  hairColor?: number;
  showBackpack?: boolean;
}

/**
 * Spawns an independently animated SkinnedMesh human character (17 Blender bones + Idle/Walk/Carry clips)
 * using SkeletonUtils.clone so Player and all NPCs share geometry with minimal VRAM!
 */
export function createRiggedCharacter(appearance: CharacterAppearance = {}): CharacterInstance {
  const root = new THREE.Group();
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, 1.04, -0.44);
  root.add(carryAnchor);

  let mixer: THREE.AnimationMixer | null = null;
  const actions: Partial<Record<'Idle' | 'Walk' | 'Carry', THREE.AnimationAction>> = {};
  let currentClip: 'Idle' | 'Walk' | 'Carry' = 'Idle';
  let desiredClip: 'Idle' | 'Walk' | 'Carry' = 'Idle';
  let desiredSpeed = 1.0;
  const jacketMats: THREE.MeshStandardMaterial[] = [];
  const shirtMats: THREE.MeshStandardMaterial[] = [];
  const pantsMats: THREE.MeshStandardMaterial[] = [];

  loadRiggedCharacterGLB().then((gltf) => {
    if (!gltf) return;
    const clone = SkeletonUtils.clone(gltf.scene);

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false; // avoids expensive SkinnedMesh double shadow-skinning pass
        obj.receiveShadow = true;
        obj.frustumCulled = true;

        if (obj.name.includes('Backpack') && appearance.showBackpack === false) {
          obj.visible = false;
        }

        // Clone material array lightly so each NPC can wear unique jacket/pants/hair colors!
        const srcMats = Array.isArray(obj.material) ? obj.material : [obj.material];
        const clonedMats = srcMats.map((m) => {
          if (!(m instanceof THREE.MeshStandardMaterial)) return m;
          const copy = m.clone();
          if (copy.name.includes('Char_Jacket')) {
            if (appearance.jacketColor !== undefined) copy.color.setHex(appearance.jacketColor);
            jacketMats.push(copy);
          } else if (copy.name.includes('Char_Shirt')) {
            if (appearance.jacketColor !== undefined) copy.color.setHex(appearance.jacketColor).multiplyScalar(0.85);
            shirtMats.push(copy);
          } else if (copy.name.includes('Char_Pants')) {
            if (appearance.pantsColor !== undefined) copy.color.setHex(appearance.pantsColor);
            pantsMats.push(copy);
          } else if (copy.name.includes('Char_Hair') && appearance.hairColor !== undefined) {
            copy.color.setHex(appearance.hairColor);
          }
          return copy;
        });
        obj.material = Array.isArray(obj.material) ? clonedMats : clonedMats[0];
      }
    });

    root.add(clone);

    mixer = new THREE.AnimationMixer(clone);
    for (const clip of gltf.animations) {
      const name = clip.name as 'Idle' | 'Walk' | 'Carry';
      if (name === 'Idle' || name === 'Walk' || name === 'Carry') {
        const act = mixer.clipAction(clip);
        act.loop = THREE.LoopRepeat;
        actions[name] = act;
      }
    }

    const startAct = actions[desiredClip] ?? actions.Idle;
    if (startAct) {
      startAct.timeScale = desiredSpeed;
      startAct.play();
      currentClip = desiredClip;
    }
  });

  const setAction = (clip: 'Idle' | 'Walk' | 'Carry', speedScale = 1.0) => {
    desiredClip = clip;
    desiredSpeed = speedScale;
    const nextAct = actions[clip];
    if (!nextAct) return;
    nextAct.timeScale = speedScale;
    if (clip !== currentClip) {
      const prevAct = actions[currentClip];
      nextAct.reset().fadeIn(0.18).play();
      prevAct?.fadeOut(0.18);
      currentClip = clip;
    }
  };

  const setOutfitColors = (jacketHex: number, pantsHex: number) => {
    for (const m of jacketMats) m.color.setHex(jacketHex);
    for (const m of shirtMats) m.color.setHex(jacketHex).multiplyScalar(0.85);
    for (const m of pantsMats) m.color.setHex(pantsHex);
  };

  const update = (dt: number) => {
    mixer?.update(dt);
  };

  return { root, carryAnchor, setAction, setOutfitColors, update };
}
