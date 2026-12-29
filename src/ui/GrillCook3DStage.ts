import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface GrillCook3DOptions {
  mode: 'grill' | 'pan';
  label: string;
  rawHex?: number;
  foodKind?: 'meat' | 'pork' | 'shrimp' | 'egg' | 'noodle';
}

export interface GrillCook3DHandle {
  updateProgress: (sideA: number, sideB: number, faceDown: 'A' | 'B') => void;
  triggerFlip: (nextFaceDown: 'A' | 'B') => void;
  triggerSeason: () => void;
  dispose: () => void;
}

function makeMeatGrainCanvas(isChar: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  // Muscle fibers & fat marbling
  for (let i = 0; i < 42; i++) {
    const y = (i / 42) * 256;
    ctx.strokeStyle = i % 7 === 0 ? 'rgba(255,244,230,0.85)' : 'rgba(180,150,145,0.28)';
    ctx.lineWidth = i % 7 === 0 ? 4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y + Math.sin(i) * 4);
    ctx.quadraticCurveTo(128, y + Math.cos(i * 1.4) * 10, 256, y - Math.sin(i * 0.7) * 5);
    ctx.stroke();
  }

  // Realistic dark seared diagonal grill marks (shown smoothly as opacity increases!)
  if (isChar) {
    ctx.fillStyle = 'rgba(28,14,8,0.68)';
    for (let x = -40; x < 300; x += 42) {
      ctx.save();
      ctx.translate(x, 0);
      ctx.rotate(0.28);
      ctx.fillRect(0, -20, 12, 320);
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSmokeTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,0.72)');
  g.addColorStop(0.55, 'rgba(220,220,225,0.32)');
  g.addColorStop(1, 'rgba(200,200,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** Smoothly maps cook progress 0..1 to authentic raw -> seared -> golden Maillard -> burnt char colors! */
function cookColor(rawHex: number, progress: number, out: THREE.Color): THREE.Color {
  const raw = new THREE.Color(rawHex);
  const pale = new THREE.Color(0xc88a68);
  const golden = new THREE.Color(0x8a4722);
  const crust = new THREE.Color(0x522510);
  const burnt = new THREE.Color(0x160f0c);
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  if (p < 0.28) return out.copy(raw).lerp(pale, p / 0.28);
  if (p < 0.62) return out.copy(pale).lerp(golden, (p - 0.28) / 0.34);
  if (p < 0.88) return out.copy(golden).lerp(crust, (p - 0.62) / 0.26);
  return out.copy(crust).lerp(burnt, (p - 0.88) / 0.12);
}

/**
 * Interactive REAL-TIME 3D BBQ Charcoal Grill & Home Kitchen Frying Pan Stage!
 * Shows real 3D meat gradually browning on BOTH faces with diagonal sear marks,
 * rising smoke/steam puffs, glowing coals/gas flame, 3D tongs flipping animation,
 * and sprinkled seasoning flakes!
 */
export function mountGrillCook3DStage(host: HTMLElement, opts: GrillCook3DOptions): GrillCook3DHandle {
  host.innerHTML = '';
  const isCompactMobile = typeof window !== 'undefined' && (window.innerWidth <= 900 || window.innerHeight <= 560);
  const width = Math.min(540, Math.max(260, host.clientWidth || (isCompactMobile ? 320 : 460)));
  const height = isCompactMobile ? 148 : 220;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.borderRadius = '2px';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(opts.mode === 'grill' ? 0x1a1310 : 0x20252b);

  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 20);
  camera.position.set(0, 1.55, 2.05);
  camera.lookAt(0, 0.12, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  // Studio softbox reflection + warm fire / stove key light
  const hemi = new THREE.HemisphereLight(opts.mode === 'grill' ? 0xffd7a3 : 0xeef6ff, 0x2a1c14, 0.85);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(opts.mode === 'grill' ? 0xfff0d4 : 0xffffff, 2.3);
  key.position.set(2.0, 3.8, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  scene.add(key);

  const emberLight = new THREE.PointLight(opts.mode === 'grill' ? 0xff5a18 : 0x38bdf8, opts.mode === 'grill' ? 3.8 : 1.8, 4.5, 1.6);
  emberLight.position.set(0, -0.18, 0);
  scene.add(emberLight);

  // === BUILD REAL 3D GRILL OR HOME FRYING PAN ===
  const emberMats: THREE.MeshStandardMaterial[] = [];
  if (opts.mode === 'grill') {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 0.88, 0.42, 24),
      new THREE.MeshStandardMaterial({ color: 0x1c1e22, metalness: 0.72, roughness: 0.42 })
    );
    bowl.position.y = -0.26;
    scene.add(bowl);

    // Glowing red-orange charcoal briquettes underneath
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + (i % 3) * 0.25;
      const rad = 0.15 + ((i * 0.19) % 0.72);
      const em = new THREE.MeshStandardMaterial({
        color: 0x2b120a,
        emissive: i % 2 === 0 ? 0xff4500 : 0xff7b1c,
        emissiveIntensity: 1.8,
        roughness: 0.85,
      });
      emberMats.push(em);
      const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11 + (i % 3) * 0.025, 0), em);
      coal.position.set(Math.cos(ang) * rad, -0.12 + (i % 2) * 0.02, Math.sin(ang) * rad);
      coal.rotation.set(i, i * 0.7, 0);
      scene.add(coal);
    }

    // Gleaming chrome steel grill grate bars
    const barMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.025, 10, 32), barMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    scene.add(rim);
    for (let z = -0.9; z <= 0.9; z += 0.18) {
      const len = Math.sqrt(Math.max(0.05, 1.04 * 1.04 - z * z)) * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 8), barMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 0.02, z);
      bar.receiveShadow = true;
      scene.add(bar);
    }
  } else {
    // Home Kitchen Gas Ring + Heavy Cast-Iron Skillet with sizzling golden oil sheen!
    const stoveTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x262a30, metalness: 0.78, roughness: 0.28 })
    );
    stoveTop.position.y = -0.22;
    scene.add(stoveTop);

    // Blue gas flame ring
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), flameMat);
      f.position.set(Math.cos(a) * 0.52, -0.10, Math.sin(a) * 0.52);
      scene.add(f);
    }

    const panMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: 0.65, roughness: 0.36 });
    const panBase = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.86, 0.08, 28), panMat);
    panBase.position.y = -0.02;
    panBase.receiveShadow = true;
    const panRim = new THREE.Mesh(new THREE.TorusGeometry(0.94, 0.05, 10, 32), panMat);
    panRim.rotation.x = Math.PI / 2;
    panRim.position.y = 0.06;
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.055, 0.11), panMat);
    handle.position.set(1.38, 0.14, 0);
    handle.rotation.z = 0.16;
    // Shimmering hot cooking oil pool
    const oil = new THREE.Mesh(
      new THREE.CircleGeometry(0.84, 28),
      new THREE.MeshPhysicalMaterial({ color: 0xe6b85c, transparent: true, opacity: 0.42, roughness: 0.05, clearcoat: 1.0 })
    );
    oil.rotation.x = -Math.PI / 2;
    oil.position.y = 0.024;
    scene.add(panBase, panRim, handle, oil);
  }

  // === REAL 3D MEAT / FOOD WITH DUAL-SIDED PROGRESSIVE BROWNING ===
  const rawHex = opts.rawHex ?? (opts.foodKind === 'egg' ? 0xf5d68a : opts.foodKind === 'shrimp' ? 0xd86b42 : 0xc44842);
  const rawGrainTex = makeMeatGrainCanvas(false);
  const searGrainTex = makeMeatGrainCanvas(true);
  const sideColorMat = new THREE.MeshPhysicalMaterial({
    color: rawHex,
    roughness: 0.45,
    clearcoat: 0.38,
    clearcoatRoughness: 0.25,
  });
  const topMat = new THREE.MeshPhysicalMaterial({
    color: rawHex,
    map: rawGrainTex,
    roughness: 0.38,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
  });
  const botMat = new THREE.MeshPhysicalMaterial({
    color: rawHex,
    map: rawGrainTex,
    roughness: 0.38,
    clearcoat: 0.62,
    clearcoatRoughness: 0.18,
  });

  const meatPivot = new THREE.Group();
  meatPivot.position.set(0, 0.13, 0);
  // Organic rounded sculpted steak / pork belly geometry (NOT a flat boxy brick!)
  const slabGeo = new RoundedBoxGeometry(1.14, 0.18, 0.74, 5, 0.072);
  const meatMesh = new THREE.Mesh(slabGeo, [
    sideColorMat,
    sideColorMat,
    topMat, // +y (face B)
    botMat, // -y (face A)
    sideColorMat,
    sideColorMat,
  ]);
  meatMesh.castShadow = true;
  meatMesh.receiveShadow = true;
  meatPivot.add(meatMesh);

  // Subtle rounded fat/crust trim edges along pork belly / steak
  if (opts.foodKind === 'pork' || opts.foodKind === 'meat' || !opts.foodKind) {
    const fatMat = new THREE.MeshStandardMaterial({ color: 0xffe8d6, roughness: 0.42 });
    const fatEdge = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.042, 0.75, 4, 0.018), fatMat);
    fatEdge.position.y = 0.032;
    meatPivot.add(fatEdge);
  }
  scene.add(meatPivot);

  // Seasoning flakes group (appears when player sprinkles salt/pepper!)
  const spiceGroup = new THREE.Group();
  spiceGroup.visible = false;
  const saltMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pepperMat = new THREE.MeshBasicMaterial({ color: 0x1e1812 });
  const herbMat = new THREE.MeshBasicMaterial({ color: 0x4b7f36 });
  for (let i = 0; i < 42; i++) {
    const m = i % 3 === 0 ? saltMat : i % 3 === 1 ? pepperMat : herbMat;
    const speck = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.022), m);
    speck.position.set((Math.random() - 0.5) * 0.96, 0.088, (Math.random() - 0.5) * 0.58);
    spiceGroup.add(speck);
  }
  meatPivot.add(spiceGroup);

  // === REAL 3D STAINLESS STEEL TONGS (swoops in & flips the meat!) ===
  const tongs = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ea, metalness: 0.9, roughness: 0.18 });
  const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.024, 0.065), steelMat);
  armTop.position.set(0.45, 0.09, 0);
  const armBot = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.024, 0.065), steelMat);
  armBot.position.set(0.45, -0.08, 0);
  tongs.add(armTop, armBot);
  tongs.position.set(1.6, 0.45, 0);
  tongs.visible = false;
  scene.add(tongs);

  // === RISING TRANSLUCENT 3D SMOKE & STEAM PUFFS ===
  const smokeTex = makeSmokeTex();
  const puffs: Array<{ sprite: THREE.Sprite; vy: number; vx: number; age: number; life: number }> = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0.0, depthWrite: false })
    );
    const life = 1.4 + Math.random() * 1.4;
    puffs.push({
      sprite: sp,
      vy: 0.42 + Math.random() * 0.34,
      vx: (Math.random() - 0.5) * 0.18,
      age: Math.random() * life,
      life,
    });
    scene.add(sp);
  }

  let curA = 0;
  let curB = 0;
  let targetFlipAngle = 0;
  let flipAngle = 0;
  let flipVel = 0;
  let meatY = 0.13;
  let meatVy = 0;
  let squashY = 1.0;
  let squashVel = 0;
  let tongsTimer = 0;
  let lastTs = performance.now();
  let rafId = 0;
  let disposed = false;
  const tmpCol = new THREE.Color();

  const renderLoop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const t = ts * 0.001;

    // TRUE Parabolic Gravity Toss + Squash-and-Stretch Landing Bounce + Spring-Damper Flip!
    if (meatY > 0.131 || meatVy > 0) {
      meatVy -= 11.8 * dt;
      meatY += meatVy * dt;
      if (meatY <= 0.13) {
        meatY = 0.13;
        if (Math.abs(meatVy) > 0.8) {
          // Physical thud squash & tiny elastic bounce!
          squashVel = -Math.min(4.5, Math.abs(meatVy) * 1.4);
          meatVy = Math.abs(meatVy) * 0.18;
        } else {
          meatVy = 0;
        }
      }
    }
    // Spring-damper rotational torque for silky 180° flip
    const angErr = targetFlipAngle - flipAngle;
    flipVel += (angErr * 58 - flipVel * 9.5) * dt;
    flipAngle += flipVel * dt;

    // Spring-damper squash & stretch volume conservation
    const sqErr = 1.0 - squashY;
    squashVel += (sqErr * 165 - squashVel * 14) * dt;
    squashY = THREE.MathUtils.clamp(squashY + squashVel * dt, 0.72, 1.24);
    const invXz = 1 / Math.sqrt(squashY);

    const sizzle = meatY <= 0.132 ? Math.sin(t * 28) * 0.003 : 0;
    meatPivot.position.y = meatY + sizzle;
    meatPivot.rotation.x = flipAngle;
    meatPivot.scale.set(invXz, squashY, invXz);

    // Tongs swoop in smoothly during toss
    if (tongsTimer > 0) {
      tongsTimer = Math.max(0, tongsTimer - dt);
      const u = 1 - tongsTimer / 0.56;
      tongs.visible = true;
      tongs.position.set(THREE.MathUtils.lerp(1.48, 0.36, Math.sin(u * Math.PI)), meatY + 0.04, 0);
      tongs.rotation.z = Math.sin(u * Math.PI) * 0.16;
    } else {
      tongs.visible = false;
    }

    // Pulse live glowing charcoal embers / gas stove heat
    if (opts.mode === 'grill') {
      emberLight.intensity = 3.6 + Math.sin(t * 6.5) * 0.8 + Math.sin(t * 14) * 0.35;
      emberMats.forEach((em, idx) => {
        em.emissiveIntensity = 1.45 + Math.sin(t * 3.8 + idx) * 0.55;
      });
    } else {
      emberLight.intensity = 1.7 + Math.sin(t * 12) * 0.22;
    }

    // Buoyant convective smoke/steam (accelerates slightly & drifts laterally as it rises!)
    const maxCook = Math.max(curA, curB);
    const burning = maxCook > 0.85;
    for (const p of puffs) {
      p.age += dt;
      if (p.age >= p.life) {
        p.age = 0;
        p.sprite.position.set((Math.random() - 0.5) * 0.85, 0.22, (Math.random() - 0.5) * 0.5);
      }
      const k = p.age / p.life;
      p.sprite.position.y += (p.vy * (0.75 + k * 0.7)) * dt;
      p.sprite.position.x += (p.vx + Math.sin(t * 2.2 + p.age * 4) * 0.08) * dt;
      const sc = 0.22 + k * (burning ? 0.88 : 0.56);
      p.sprite.scale.set(sc, sc, 1);
      const sm = p.sprite.material as THREE.SpriteMaterial;
      sm.color.setHex(burning ? 0x45454a : 0xfff8f0);
      sm.opacity = Math.sin(k * Math.PI) * (burning ? 0.55 : 0.34);
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(renderLoop);
  };
  rafId = requestAnimationFrame(renderLoop);

  return {
    updateProgress: (sideA, sideB) => {
      curA = sideA;
      curB = sideB;
      // Side A is -y (`botMat`), Side B is +y (`topMat`)
      cookColor(rawHex, sideA, tmpCol);
      botMat.color.copy(tmpCol);
      botMat.map = sideA > 0.32 ? searGrainTex : rawGrainTex;
      botMat.roughness = THREE.MathUtils.lerp(0.32, 0.72, sideA);
      botMat.needsUpdate = true;

      cookColor(rawHex, sideB, tmpCol);
      topMat.color.copy(tmpCol);
      topMat.map = sideB > 0.32 ? searGrainTex : rawGrainTex;
      topMat.roughness = THREE.MathUtils.lerp(0.32, 0.72, sideB);
      topMat.needsUpdate = true;

      cookColor(rawHex, Math.max(sideA, sideB) * 0.85, tmpCol);
      sideColorMat.color.copy(tmpCol);
    },
    triggerFlip: () => {
      targetFlipAngle += Math.PI;
      meatVy = 3.25; // physical upward toss impulse!
      squashVel = 2.4;
      tongsTimer = 0.56;
    },
    triggerSeason: () => {
      spiceGroup.visible = true;
    },
    dispose: () => {
      disposed = true;
      stopResize();
      cancelAnimationFrame(rafId);
      rawGrainTex.dispose();
      searGrainTex.dispose();
      smokeTex.dispose();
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
