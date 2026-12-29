import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export type LifeCutsceneKind = 'shower' | 'sleep' | 'sofa';

export interface LifeActivity3DHandle {
  dispose: () => void;
}

function makeSteamTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.65)');
  g.addColorStop(0.55, 'rgba(235,244,255,0.28)');
  g.addColorStop(1, 'rgba(230,240,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Real-Time Animated 3D Cutscene Viewer for Home Shower, Overnight Sleep & Cozy Sofa Lounge!
 * Uses RoundedBoxGeometry, soft shadows, ACESFilmicToneMapping & living particle animations.
 * Automatically disposes GPU resources when overlay closes.
 */
export function mountLifeActivity3D(
  host: HTMLElement,
  kind: LifeCutsceneKind,
  withMin: boolean
): LifeActivity3DHandle {
  host.innerHTML = '';
  const width = Math.min(480, Math.max(260, host.clientWidth || 420));
  const height = 220;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.borderRadius = '2px';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(kind === 'shower' ? 0xdbe9f2 : kind === 'sleep' ? 0x162038 : 0x2a2420);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 20);
  camera.position.set(1.4, 1.8, 3.1);
  camera.lookAt(0, 0.72, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  const hemi = new THREE.HemisphereLight(kind === 'shower' ? 0xf0f9ff : 0xffe4b8, 0x2a2c32, kind === 'sleep' ? 0.55 : 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(kind === 'sleep' ? 0x9ec5ff : 0xfff3d6, kind === 'sleep' ? 1.4 : 2.1);
  key.position.set(2.2, 3.6, 2.4);
  key.castShadow = true;
  scene.add(key);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.56 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.65 });
  const minHairMat = new THREE.MeshStandardMaterial({ color: 0x3b241a, roughness: 0.58 });
  const steamTex = makeSteamTex();

  let animateFn: (t: number, dt: number) => void = () => {};

  if (kind === 'shower') {
    // Tiled shower enclosure + chrome rainfall showerhead + falling water droplets + rising steam + washing arms!
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xe8f0f4, roughness: 0.3 });
    const floor = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 2.4, 3, 0.03), tileMat);
    floor.position.y = -0.06;
    floor.receiveShadow = true;
    const backWall = new THREE.Mesh(new RoundedBoxGeometry(2.6, 2.5, 0.12, 3, 0.02), tileMat);
    backWall.position.set(0, 1.2, -1.1);
    const sideWall = new THREE.Mesh(new RoundedBoxGeometry(0.12, 2.5, 2.4, 3, 0.02), tileMat);
    sideWall.position.set(-1.25, 1.2, 0);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 2.2, 1.5),
      new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.28, roughness: 0.08, clearcoat: 1.0 })
    );
    glass.position.set(1.22, 1.1, -0.35);
    scene.add(floor, backWall, sideWall, glass);

    const chrome = new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.92, roughness: 0.16 });
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 12), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0, 2.08, -0.68);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.05, 20), chrome);
    head.position.set(0, 2.02, -0.38);
    scene.add(pipe, head);

    // Character standing & smoothly scrubbing hair/shoulders
    const body = new THREE.Group();
    body.position.set(0, 0, -0.32);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.20, 0.56, 8, 12), skinMat);
    torso.position.y = 0.92;
    const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0xf4f5f0, roughness: 0.88 }));
    towel.position.y = 0.68;
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skinMat);
    headMesh.position.y = 1.48;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.178, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hair.position.y = 1.50;
    const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.34, 6, 8), skinMat);
    armL.position.set(-0.26, 1.38, 0.06);
    armL.rotation.z = -0.65;
    const armR = armL.clone();
    armR.position.x = 0.26;
    armR.rotation.z = 0.65;
    body.add(torso, towel, headMesh, hair, armL, armR);
    scene.add(body);

    // 55 falling gleaming water droplets
    const dropMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72 });
    const dropGeo = new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6);
    const drops: THREE.Mesh[] = [];
    for (let i = 0; i < 55; i++) {
      const dm = new THREE.Mesh(dropGeo, dropMat);
      dm.position.set((Math.random() - 0.5) * 0.46, Math.random() * 2.0, -0.36 + (Math.random() - 0.5) * 0.42);
      scene.add(dm);
      drops.push(dm);
    }

    // Rising warm shower steam puffs
    const steams: Array<{ sp: THREE.Sprite; age: number; life: number }> = [];
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
      steams.push({ sp, age: Math.random() * 2.4, life: 2.2 + Math.random() * 0.8 });
      scene.add(sp);
    }

    animateFn = (t, dt) => {
      body.rotation.y = Math.sin(t * 1.4) * 0.18;
      armL.position.y = 1.42 + Math.sin(t * 6.0) * 0.08;
      armR.position.y = 1.42 + Math.cos(t * 6.0) * 0.08;
      headMesh.rotation.x = Math.sin(t * 2.2) * 0.1;
      for (const d of drops) {
        d.position.y -= dt * 4.2;
        if (d.position.y < 0.05) {
          d.position.y = 1.98;
        }
      }
      for (const s of steams) {
        s.age += dt;
        if (s.age >= s.life) {
          s.age = 0;
          s.sp.position.set((Math.random() - 0.5) * 0.9, 0.3, -0.3 + (Math.random() - 0.5) * 0.6);
        }
        const k = s.age / s.life;
        s.sp.position.y += dt * 0.48;
        const sc = 0.5 + k * 0.95;
        s.sp.scale.set(sc, sc, 1);
        (s.sp.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.28;
      }
    };
  } else if (kind === 'sleep') {
    // Cozy Floor-2 Bedroom with Rounded King Bed, breathing sleepers & night->dawn light transition!
    camera.position.set(1.9, 2.0, 2.8);
    camera.lookAt(0, 0.45, 0);

    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(5, 0.1, 5),
      new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.78 })
    );
    floor.position.y = -0.05;
    floor.receiveShadow = true;
    const bedFrame = new THREE.Mesh(
      new RoundedBoxGeometry(2.05, 0.34, 2.25, 4, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x4b3425, roughness: 0.6 })
    );
    bedFrame.position.y = 0.17;
    const mattress = new THREE.Mesh(
      new RoundedBoxGeometry(1.92, 0.22, 2.12, 4, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.85 })
    );
    mattress.position.y = 0.42;
    const blanket = new THREE.Mesh(
      new RoundedBoxGeometry(1.98, 0.22, 1.56, 5, 0.09),
      new THREE.MeshStandardMaterial({ color: 0x2f5e4a, roughness: 0.88 })
    );
    blanket.position.set(0, 0.56, 0.26);
    const headboard = new THREE.Mesh(
      new RoundedBoxGeometry(2.1, 0.95, 0.14, 4, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.65 })
    );
    headboard.position.set(0, 0.62, -1.08);
    scene.add(floor, bedFrame, mattress, blanket, headboard);

    // Pillows + sleeping head(s)
    const pillowGeo = new RoundedBoxGeometry(0.68, 0.16, 0.42, 4, 0.07);
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.86 });
    const p1 = new THREE.Mesh(pillowGeo, pillowMat);
    p1.position.set(withMin ? -0.45 : 0, 0.58, -0.76);
    scene.add(p1);

    const head1 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), skinMat);
    head1.position.set(withMin ? -0.45 : 0, 0.69, -0.68);
    const hair1 = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 10), hairMat);
    hair1.position.set(withMin ? -0.45 : 0, 0.72, -0.71);
    scene.add(head1, hair1);

    if (withMin) {
      const p2 = new THREE.Mesh(pillowGeo, pillowMat);
      p2.position.set(0.45, 0.58, -0.76);
      const head2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), skinMat);
      head2.position.set(0.45, 0.69, -0.68);
      const hair2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), minHairMat);
      hair2.position.set(0.45, 0.72, -0.72);
      scene.add(p2, head2, hair2);
    }

    // Floating calm golden dream motes + smooth indigo->dawn sunrise shift!
    const dawnSky = new THREE.Color(0xefb474);
    const nightSky = new THREE.Color(0x162038);
    let elapsed = 0;
    animateFn = (t, dt) => {
      elapsed += dt;
      const breath = Math.sin(t * 1.9) * 0.028;
      blanket.scale.y = 1 + breath * 2.2;
      blanket.position.y = 0.56 + breath;
      const prog = Math.min(1, elapsed / 2.2);
      (scene.background as THREE.Color).copy(nightSky).lerp(dawnSky, prog * 0.65);
      key.color.setHex(prog > 0.5 ? 0xffd194 : 0x9ec5ff);
      key.intensity = THREE.MathUtils.lerp(1.2, 2.5, prog);
    };
  } else {
    // Cozy Rounded Living Room Sofa & glowing 4K TV movie light!
    camera.position.set(0.4, 1.5, 3.0);
    camera.lookAt(0, 0.65, -0.2);

    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x4c3526, roughness: 0.52 });
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.44, 0.9, 4, 0.08), sofaMat);
    base.position.set(0, 0.28, -0.2);
    const back = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.62, 0.28, 4, 0.08), sofaMat);
    back.position.set(0, 0.68, -0.58);
    const armL = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.46, 0.9, 4, 0.07), sofaMat);
    armL.position.set(-1.02, 0.52, -0.2);
    const armR = armL.clone();
    armR.position.x = 1.02;
    scene.add(base, back, armL, armR);

    const tvGlow = new THREE.PointLight(0xffb86c, 2.6, 5.5, 1.6);
    tvGlow.position.set(0, 1.1, 1.8);
    scene.add(tvGlow);

    const addSitter = (x: number, jacketHex: number, hMat: THREE.Material) => {
      const g = new THREE.Group();
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.44, 6, 10), new THREE.MeshStandardMaterial({ color: jacketHex, roughness: 0.72 }));
      torso.position.y = 0.78;
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), skinMat);
      hd.position.y = 1.24;
      const hr = new THREE.Mesh(new THREE.SphereGeometry(0.158, 12, 10), hMat);
      hr.position.set(0, 1.27, -0.02);
      g.add(torso, hd, hr);
      g.position.set(x, 0, -0.22);
      scene.add(g);
      return g;
    };
    const p1 = addSitter(withMin ? -0.28 : 0, 0xb54c2e, hairMat);
    const p2 = withMin ? addSitter(0.26, 0xf4a8b8, minHairMat) : null;

    animateFn = (t) => {
      p1.rotation.z = Math.sin(t * 1.2) * 0.04;
      if (p2) p2.rotation.z = 0.1 + Math.sin(t * 1.3 + 0.8) * 0.04; // leaning affectionately on shoulder!
      tvGlow.intensity = 2.4 + Math.sin(t * 3.8) * 0.35 + Math.sin(t * 8.1) * 0.15;
    };
  }

  let lastTs = performance.now();
  let rafId = 0;
  let disposed = false;
  const loop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    animateFn(ts * 0.001, dt);
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    dispose: () => {
      disposed = true;
      stopResize();
      cancelAnimationFrame(rafId);
      steamTex.dispose();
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
