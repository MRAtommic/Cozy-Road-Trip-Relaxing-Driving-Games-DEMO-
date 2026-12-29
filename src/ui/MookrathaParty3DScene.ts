import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface MookrathaParty3DHandle {
  triggerCheers: () => void;
  dispose: () => void;
}

function makeSteamTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,248,236,0.72)');
  g.addColorStop(0.55, 'rgba(255,232,200,0.32)');
  g.addColorStop(1, 'rgba(255,220,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Real-Time Animated 3D Thai Backyard Mookratha Gang Feast!
 * Shows Ton, Nong Min, Bas & May sitting in a cozy circle around a classic domed Thai Mookratha grill pot,
 * glowing charcoal fire, sizzling pork belly & prawns, steaming soup moat, dipping sauce bowls,
 * cold beer bottles, warm fairy string lights, animated chopstick dipping & clinking glasses ("ชนแก้ว!")!
 */
export function mountMookrathaParty3D(host: HTMLElement): MookrathaParty3DHandle {
  host.innerHTML = '';
  const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 900 || window.innerHeight <= 560);
  const width = Math.min(540, Math.max(260, host.clientWidth || (isMobile ? 320 : 480)));
  const height = isMobile ? 168 : 230;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.borderRadius = '2px';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1814);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 20);
  camera.position.set(0, 2.55, 3.65);
  camera.lookAt(0, 0.68, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  // Warm cozy backyard evening lighting + glowing charcoal fire center!
  scene.add(new THREE.HemisphereLight(0xffd7a3, 0x261a14, 0.85));
  const key = new THREE.DirectionalLight(0xffe7c2, 1.55);
  key.position.set(2.5, 4.2, 2.6);
  key.castShadow = true;
  scene.add(key);

  const potFire = new THREE.PointLight(0xff6b22, 3.8, 6.5, 1.6);
  potFire.position.set(0, 1.05, 0);
  scene.add(potFire);

  // Backyard warm fairy string lights draped above!
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = -2.2 + t * 4.4;
    const y = 2.45 - Math.sin(t * Math.PI) * 0.25;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffdf8e : 0xffb866 })
    );
    bulb.position.set(x, y, -1.2);
    scene.add(bulb);
  }

  // Round warm teak dining table
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5032, roughness: 0.7 });
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 0.10, 28), woodMat);
  tableTop.position.y = 0.72;
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  const tablePed = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 0.72, 16), woodMat);
  tablePed.position.y = 0.36;
  scene.add(tableTop, tablePed);

  // === ICONIC THAI DOMED MOOKRATHA GRILL POT ===
  const aluMat = new THREE.MeshStandardMaterial({ color: 0xd0d7de, metalness: 0.88, roughness: 0.22 });
  const stove = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.40, 0.18, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.5, metalness: 0.65 })
  );
  stove.position.y = 0.86;
  const ember = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.05, 16),
    new THREE.MeshBasicMaterial({ color: 0xff5a1a })
  );
  ember.position.y = 0.96;
  const moat = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.44, 0.12, 24), aluMat);
  moat.position.y = 0.99;
  const soup = new THREE.Mesh(
    new THREE.RingGeometry(0.31, 0.49, 24),
    new THREE.MeshPhysicalMaterial({ color: 0xe6be68, roughness: 0.12, transparent: true, opacity: 0.82, clearcoat: 1.0 })
  );
  soup.rotation.x = -Math.PI / 2;
  soup.position.y = 1.055;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), aluMat);
  dome.scale.set(1, 0.52, 1);
  dome.position.y = 1.01;
  scene.add(stove, ember, moat, soup, dome);

  // Sizzling pork belly strips, prawns & green veggies right on the hot dome & soup moat!
  const porkMat = new THREE.MeshStandardMaterial({ color: 0xc96250, roughness: 0.42 });
  const cabbageMat = new THREE.MeshStandardMaterial({ color: 0x56a846, roughness: 0.65 });
  const shrimpMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.38 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pork = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.025, 0.08, 2, 0.01), porkMat);
    pork.position.set(Math.cos(a) * 0.19, 1.13, Math.sin(a) * 0.19);
    pork.rotation.set(0.28, -a, 0);
    scene.add(pork);

    const veg = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), i % 2 === 0 ? cabbageMat : shrimpMat);
    veg.position.set(Math.cos(a + 0.5) * 0.40, 1.06, Math.sin(a + 0.5) * 0.40);
    scene.add(veg);
  }

  // Dipping sauce bowls (น้ำจิ้มสุกี้สีส้มแดง) & cold green beer bottles around the table!
  const sauceMat = new THREE.MeshStandardMaterial({ color: 0xd94826, roughness: 0.25 });
  const beerMat = new THREE.MeshPhysicalMaterial({ color: 0x166534, roughness: 0.1, clearcoat: 1.0 });
  const bowlMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.35 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.055, 14), bowlMat);
    bowl.position.set(Math.cos(a) * 0.88, 0.80, Math.sin(a) * 0.88);
    const dip = new THREE.Mesh(new THREE.CircleGeometry(0.078, 14), sauceMat);
    dip.rotation.x = -Math.PI / 2;
    dip.position.set(Math.cos(a) * 0.88, 0.83, Math.sin(a) * 0.88);
    scene.add(bowl, dip);
    if (i % 2 === 0) {
      const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.25, 12), beerMat);
      bt.position.set(Math.cos(a + 0.25) * 0.94, 0.90, Math.sin(a + 0.25) * 0.94);
      scene.add(bt);
    }
  }

  // === ALL 4 FRIENDS SITTING IN A CIRCLE AROUND THE MOOKRATHA TABLE ===
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.56 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85, roughness: 0.12, clearcoat: 1.0 });
  const friends: Array<{ grp: THREE.Group; armR: THREE.Group; phase: number }> = [];
  const specs = [
    { angle: Math.PI * 0.25, shirt: 0xb54c2e, hair: 0x1d1714, isGirl: false }, // Ton (You)
    { angle: Math.PI * 0.75, shirt: 0xf4a8b8, hair: 0x3b241a, isGirl: true },  // Nong Min
    { angle: Math.PI * 1.25, shirt: 0x2a6f97, hair: 0x1f1916, isGirl: false }, // Bas
    { angle: Math.PI * 1.75, shirt: 0xe09f3e, hair: 0x2d1b14, isGirl: true },  // May
  ];

  for (let i = 0; i < specs.length; i++) {
    const sp = specs[i];
    const g = new THREE.Group();
    const dist = 1.62;
    g.position.set(Math.cos(sp.angle) * dist, 0, Math.sin(sp.angle) * dist);
    g.lookAt(0, 0, 0);

    const chair = new THREE.Mesh(
      new RoundedBoxGeometry(0.46, 0.42, 0.44, 3, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x4b3222, roughness: 0.7 })
    );
    chair.position.set(0, 0.21, -0.05);
    const torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.18, 0.44, 6, 10),
      new THREE.MeshStandardMaterial({ color: sp.shirt, roughness: 0.75 })
    );
    torso.position.y = 0.78;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), skinMat);
    head.position.y = 1.24;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), new THREE.MeshStandardMaterial({ color: sp.hair, roughness: 0.62 }));
    hair.position.set(0, 1.27, -0.025);
    if (sp.isGirl) {
      const bow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.4 }));
      bow.position.set(0.08, 1.38, -0.06);
      g.add(bow);
    }

    // Animated Right Arm holding Chopsticks / Glass toward the Mookratha pot!
    const armR = new THREE.Group();
    armR.position.set(-0.22, 0.96, 0.08);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.28, 5, 8), new THREE.MeshStandardMaterial({ color: sp.shirt, roughness: 0.75 }));
    sleeve.rotation.x = Math.PI * 0.44;
    sleeve.position.set(0, 0.02, 0.16);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skinMat);
    hand.position.set(0, 0.05, 0.34);
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.13, 10), glassMat);
    glass.position.set(0, 0.11, 0.36);
    armR.add(sleeve, hand, glass);

    g.add(chair, torso, head, hair, armR);
    scene.add(g);
    friends.push({ grp: g, armR, phase: i * 1.4 });
  }

  // Rising warm Mookratha steam plumes
  const steamTex = makeSteamTex();
  const puffs: Array<{ sp: THREE.Sprite; age: number; life: number }> = [];
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false }));
    puffs.push({ sp, age: Math.random() * 2.2, life: 1.8 + Math.random() * 1.0 });
    scene.add(sp);
  }

  let cheersSpring = 0;
  let cheersVel = 0;
  let cheersTimer = 0;
  let lastTs = performance.now();
  let rafId = 0;
  let disposed = false;

  const loop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = ts * 0.001;

    // Gentle lively camera orbit around the cozy circle of friends!
    const camAng = Math.sin(t * 0.25) * 0.45;
    camera.position.set(Math.sin(camAng) * 3.6, 2.35, Math.cos(camAng) * 3.6);
    camera.lookAt(0, 0.92, 0);

    // Charcoal fire flicker
    potFire.intensity = 3.5 + Math.sin(t * 7.2) * 0.65;

    if (cheersTimer > 0) cheersTimer = Math.max(0, cheersTimer - dt);
    const cheerTarget = cheersTimer > 0 ? 1.0 : 0.0;
    cheersVel += ((cheerTarget - cheersSpring) * 48 - cheersVel * 7.2) * dt;
    cheersSpring = THREE.MathUtils.clamp(cheersSpring + cheersVel * dt, 0, 1.25);

    // Animate friends happily picking meat, organic breathing & spring-damped glass clink!
    for (const f of friends) {
      f.grp.rotation.z = Math.sin(t * 1.65 + f.phase) * 0.032;
      f.grp.position.y = Math.sin(t * 2.1 + f.phase * 1.3) * 0.012;
      const dip = Math.sin(t * 2.4 + f.phase) * 0.22;
      f.armR.rotation.x = -cheersSpring * 0.72 + dip * Math.max(0, 1 - cheersSpring);
      f.armR.position.z = 0.08 + cheersSpring * 0.28;
    }

    // Rising fragrant steam from hot Mookratha dome
    for (const p of puffs) {
      p.age += dt;
      if (p.age >= p.life) {
        p.age = 0;
        p.sp.position.set((Math.random() - 0.5) * 0.55, 1.15, (Math.random() - 0.5) * 0.55);
      }
      const k = p.age / p.life;
      p.sp.position.y += dt * 0.48;
      const sc = 0.28 + k * 0.62;
      p.sp.scale.set(sc, sc, 1);
      (p.sp.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.34;
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    triggerCheers: () => {
      cheersTimer = 1.4;
    },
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
