import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface Wedding3DHandle {
  dispose: () => void;
}

/**
 * Romantic Real-Time Animated 3D Sunset Beach Wedding Ceremony with Nong Min!
 * Features a floral white arch on golden sand, shimmering sunset ocean, falling rose petals,
 * Ton & Nong Min standing hand-in-hand, and Bas & May cheering beside them!
 */
export function mountWeddingCelebration3D(host: HTMLElement): Wedding3DHandle {
  host.innerHTML = '';
  const width = Math.min(540, Math.max(260, host.clientWidth || 440));
  const height = 220;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.borderRadius = '2px';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xefb474);
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
  camera.position.set(0, 1.85, 4.4);
  camera.lookAt(0, 1.1, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  scene.add(new THREE.HemisphereLight(0xffdfba, 0x8a6d4b, 1.0));
  const sun = new THREE.DirectionalLight(0xfff0cc, 2.4);
  sun.position.set(0, 3.0, -5.0);
  scene.add(sun);

  // Golden Beach Sand & Shimmering Sunset Ocean behind
  const sand = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 8),
    new THREE.MeshStandardMaterial({ color: 0xe2c799, roughness: 0.9 })
  );
  sand.rotation.x = -Math.PI / 2;
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x267594, roughness: 0.15, clearcoat: 1.0 })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -0.04, -7.5);
  scene.add(sand, ocean);

  // Floral White Wedding Arch
  const archMat = new THREE.MeshStandardMaterial({ color: 0xf8f5ef, roughness: 0.5 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.075, 10, 32, Math.PI), archMat);
  arch.position.set(0, 1.15, -0.35);
  const pL = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.2, 0.14, 2, 0.03), archMat);
  pL.position.set(-1.18, 0.6, -0.35);
  const pR = pL.clone();
  pR.position.x = 1.18;
  scene.add(arch, pL, pR);

  const flowerCols = [0xf472b6, 0xfef08a, 0xffffff, 0xfb7185];
  for (let i = 0; i < 16; i++) {
    const a = (i / 15) * Math.PI;
    const fl = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.6 })
    );
    fl.position.set(Math.cos(a) * 1.18, 1.15 + Math.sin(a) * 1.18, -0.28);
    scene.add(fl);
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.56 });
  const addPerson = (x: number, z: number, outfitHex: number, hairHex: number, dress = false) => {
    const g = new THREE.Group();
    const torso = new THREE.Mesh(
      dress ? new THREE.ConeGeometry(0.28, 1.15, 14) : new THREE.CapsuleGeometry(0.18, 0.56, 6, 10),
      new THREE.MeshStandardMaterial({ color: outfitHex, roughness: 0.68 })
    );
    torso.position.y = dress ? 0.58 : 0.92;
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
    hd.position.y = dress ? 1.32 : 1.46;
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.6 }));
    hr.position.set(0, dress ? 1.35 : 1.49, -0.02);
    g.add(torso, hd, hr);
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  };

  // Ton (Cream Suit) + Nong Min (White Wedding Dress) + Bas & May cheering!
  const groom = addPerson(-0.32, 0.1, 0x283645, 0x1a1512, false);
  const bride = addPerson(0.32, 0.1, 0xfffdf9, 0x3b241a, true);
  const bas = addPerson(-1.45, 0.45, 0x2a6f97, 0x1c1714, false);
  const may = addPerson(1.45, 0.45, 0xf4a8b8, 0x2d1b14, true);

  // Drifting pink rose petals
  const petals: Array<{ m: THREE.Mesh; vy: number; vx: number; p: number }> = [];
  const pGeo = new THREE.PlaneGeometry(0.08, 0.06);
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(
      pGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xf9a8d4 : 0xfef08a, side: THREE.DoubleSide })
    );
    m.position.set((Math.random() - 0.5) * 4.5, Math.random() * 3.0, (Math.random() - 0.5) * 2.0);
    scene.add(m);
    petals.push({ m, vy: 0.35 + Math.random() * 0.3, vx: (Math.random() - 0.5) * 0.25, p: i });
  }

  let rafId = 0;
  let disposed = false;
  let lastTs = performance.now();
  const loop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = ts * 0.001;

    groom.rotation.z = Math.sin(t * 1.4) * 0.03;
    bride.rotation.z = -Math.sin(t * 1.4) * 0.03;
    bas.position.y = Math.abs(Math.sin(t * 4.2)) * 0.08;
    may.position.y = Math.abs(Math.sin(t * 4.5 + 0.6)) * 0.08;

    for (const pt of petals) {
      pt.m.position.y -= pt.vy * dt;
      pt.m.position.x += Math.sin(t * 1.8 + pt.p) * 0.004;
      pt.m.rotation.z += dt * 2.2;
      pt.m.rotation.x += dt * 1.6;
      if (pt.m.position.y < 0.05) {
        pt.m.position.y = 3.0;
        pt.m.position.x = (Math.random() - 0.5) * 4.2;
      }
    }

    camera.position.x = Math.sin(t * 0.35) * 0.55;
    camera.lookAt(0, 1.05, 0);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    dispose: () => {
      disposed = true;
      stopResize();
      cancelAnimationFrame(rafId);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose?.();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
