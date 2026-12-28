import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { assetUrl } from '../core/assets';

const gltfLoader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group | null>>();

/**
 * Loads a Poly Haven (or Blender) glTF/GLB model once, caches it, normalizes its base to Y=0,
 * enables shadows, and spawns lightweight cloned instances asynchronously into target parents.
 */
export function loadModelTemplate(url: string): Promise<THREE.Group | null> {
  const resolved = assetUrl(url);
  const existing = templateCache.get(resolved);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    gltfLoader.load(
      resolved,
      (gltf) => {
        const root = new THREE.Group();
        const scene = gltf.scene;

        scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            // Default castShadow=false on high-poly photogrammetry decor to keep GPU locked at 60 FPS!
            obj.castShadow = false;
            obj.receiveShadow = true;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                if (m.alphaMap || m.transparent || m.alphaTest > 0) {
                  m.side = THREE.DoubleSide;
                  if (m.alphaTest === 0 && m.map) {
                    m.alphaTest = 0.35;
                  }
                }
              }
            }
          }
        });

        // Normalize pivot so bottom sits cleanly at y = 0 and centered on XZ
        const box = new THREE.Box3().setFromObject(scene);
        if (!box.isEmpty()) {
          const center = box.getCenter(new THREE.Vector3());
          scene.position.x -= center.x;
          scene.position.z -= center.z;
          scene.position.y -= box.min.y;
        }
        root.add(scene);
        resolve(root);
      },
      undefined,
      () => {
        resolve(null);
      }
    );
  });

  templateCache.set(resolved, promise);
  return promise;
}

export interface SpawnModelOpts {
  position: THREE.Vector3;
  rotationY?: number;
  scale?: number;
  targetHeight?: number;
  castShadow?: boolean;
}

/**
 * Spawns a Poly Haven model instance into `parent` as soon as the template finishes loading.
 */
export function spawnModel(
  parent: THREE.Object3D,
  url: string,
  opts: SpawnModelOpts
): THREE.Group {
  const holder = new THREE.Group();
  holder.position.copy(opts.position);
  holder.rotation.y = opts.rotationY ?? 0;
  parent.add(holder);

  loadModelTemplate(url).then((tpl) => {
    if (!tpl) return;
    const inst = tpl.clone(true);
    if (opts.castShadow === false) {
      inst.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = false;
      });
    }
    if (opts.targetHeight) {
      const b = new THREE.Box3().setFromObject(inst);
      const h = Math.max(0.01, b.max.y - b.min.y);
      inst.scale.setScalar(opts.targetHeight / h);
    } else if (opts.scale) {
      inst.scale.setScalar(opts.scale);
    }
    holder.add(inst);
  });

  return holder;
}
