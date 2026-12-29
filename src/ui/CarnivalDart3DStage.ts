import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface CarnivalDart3DCallbacks {
  onThrowResult: (hit: boolean, remainingDarts: number, hits: number) => void;
  onPlayPop: () => void;
  onPlayThunk: () => void;
}

export interface CarnivalDart3DHandle {
  reset: () => void;
  dispose: () => void;
}

/**
 * Interactive REAL-TIME 3D Thai Temple Fair Balloon Dart Booth!
 * - Glossy clearcoat 3D latex balloons swaying gently on a warm lit wooden board
 * - String of glowing Thai carnival fairy lights + hanging plushies above
 * - Move mouse / touch-drag to aim the real 3D feathered dart, release/click to THROW in a real 3D arc!
 * - Direct hits burst into colorful spinning confetti shards with satisfying recoil!
 */
export function mountCarnivalDart3D(
  host: HTMLElement,
  callbacks: CarnivalDart3DCallbacks
): CarnivalDart3DHandle {
  host.innerHTML = '';
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 900;
  const width = Math.min(560, Math.max(280, host.clientWidth || (isMobile ? 330 : 520)));
  const height = isMobile ? 250 : 295;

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
  renderer.domElement.style.touchAction = 'none';
  renderer.domElement.style.cursor = 'crosshair';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1512);

  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 20);
  camera.position.set(0, 0.15, 3.65);
  camera.lookAt(0, 0.12, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  scene.add(new THREE.HemisphereLight(0xffe6b8, 0x261a14, 0.95));
  const key = new THREE.DirectionalLight(0xfff0cc, 2.2);
  key.position.set(1.5, 2.8, 3.8);
  key.castShadow = true;
  scene.add(key);

  // Wooden Carnival Backing Board with painted teak trim frame
  const board = new THREE.Mesh(
    new RoundedBoxGeometry(3.4, 2.15, 0.14, 3, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 })
  );
  board.position.set(0, 0.12, -0.35);
  board.receiveShadow = true;
  scene.add(board);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8a2c1c, roughness: 0.55 });
  const topTrim = new THREE.Mesh(new RoundedBoxGeometry(3.56, 0.16, 0.22, 3, 0.03), frameMat);
  topTrim.position.set(0, 1.22, -0.3);
  const botTrim = new THREE.Mesh(new RoundedBoxGeometry(3.56, 0.16, 0.22, 3, 0.03), frameMat);
  botTrim.position.set(0, -0.96, -0.3);
  scene.add(topTrim, botTrim);

  // Glowing Thai Carnival Fairy String Lights along top trim!
  const bulbCols = [0xfef08a, 0xf87171, 0x4ade80, 0x38bdf8, 0xf472b6];
  for (let i = 0; i < 11; i++) {
    const col = bulbCols[i % bulbCols.length];
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      new THREE.MeshBasicMaterial({ color: col })
    );
    bulb.position.set(-1.5 + i * 0.3, 1.22, -0.15);
    scene.add(bulb);
  }

  // Create 12 glossy rounded clearcoat 3D balloons in a 4x3 grid
  const balloonColors = [0xe63946, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x457b9d, 0xf472b6, 0xa855f7, 0x22c55e];
  interface BalloonEntry {
    mesh: THREE.Group;
    baseX: number;
    baseY: number;
    color: number;
    popped: boolean;
    phase: number;
  }
  const balloons: BalloonEntry[] = [];
  const balloonGroup = new THREE.Group();
  scene.add(balloonGroup);

  const buildBalloons = () => {
    while (balloonGroup.children.length > 0) balloonGroup.remove(balloonGroup.children[0]);
    balloons.length = 0;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        const idx = r * 4 + c;
        const col = balloonColors[idx % balloonColors.length];
        const bx = -1.12 + c * 0.75;
        const by = 0.68 - r * 0.62;
        const bg = new THREE.Group();
        const mat = new THREE.MeshPhysicalMaterial({
          color: col,
          roughness: 0.14,
          metalness: 0.04,
          clearcoat: 1.0,
          clearcoatRoughness: 0.08,
        });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.21, 18, 14), mat);
        orb.scale.set(0.95, 1.18, 0.92);
        orb.castShadow = true;
        const knot = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.07, 8), mat);
        knot.position.y = -0.25;
        const str = new THREE.Mesh(
          new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4),
          new THREE.MeshBasicMaterial({ color: 0xddd6c8 })
        );
        str.position.y = -0.34;
        bg.add(orb, knot, str);
        bg.position.set(bx, by, -0.05);
        balloonGroup.add(bg);
        balloons.push({ mesh: bg, baseX: bx, baseY: by, color: col, popped: false, phase: idx * 0.7 });
      }
    }
  };
  buildBalloons();

  // Confetti burst pool
  const confetti: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; age: number; life: number }> = [];
  const shardGeo = new THREE.PlaneGeometry(0.065, 0.04);
  const spawnConfetti = (x: number, y: number, z: number, color: number) => {
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(
        shardGeo,
        new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xfef08a : color, side: THREE.DoubleSide })
      );
      m.position.set(x, y, z);
      scene.add(m);
      const a = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 2.1;
      confetti.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd + 0.9,
        vz: 0.4 + Math.random() * 1.4,
        age: 0,
        life: 0.75 + Math.random() * 0.45,
      });
    }
  };

  // Real 3D Dart builder
  const makeDartMesh = () => {
    const g = new THREE.Group();
    const steel = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 }));
    steel.rotation.x = -Math.PI / 2;
    steel.position.z = -0.18;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.020, 0.24, 12), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.82, roughness: 0.24 }));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0;
    const finMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.14), finMat);
      fin.rotation.y = Math.PI / 2;
      fin.rotation.x = (i * Math.PI * 2) / 3;
      fin.position.z = 0.19;
      g.add(fin);
    }
    g.add(steel, barrel);
    return g;
  };

  // Held aim dart + reticle
  const aimDart = makeDartMesh();
  aimDart.position.set(0, -0.35, 2.55);
  scene.add(aimDart);
  const reticle = new THREE.Mesh(
    new THREE.RingGeometry(0.075, 0.10, 20),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
  );
  reticle.position.set(0, 0.12, 0.22);
  scene.add(reticle);

  const stuckDarts: Array<{ mesh: THREE.Group; quiver: number; baseRotX: number; baseRotY: number }> = [];
  let flyingDart: { mesh: THREE.Group; pos: THREE.Vector3; vel: THREE.Vector3; active: boolean } | null = null;
  let dartsLeft = 3;
  let hits = 0;
  let aimX = 0;
  let aimY = 0.12;
  let shake = 0;
  const gravity = 4.6;

  const updateAimFromPointer = (e: PointerEvent) => {
    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    aimX = THREE.MathUtils.clamp(nx * 1.48, -1.38, 1.38);
    aimY = THREE.MathUtils.clamp(ny * 0.92 + 0.12, -0.78, 0.98);
    reticle.position.set(aimX, aimY, 0.22);
    aimDart.position.set(aimX * 0.45, aimY * 0.45 - 0.35, 2.55);
    aimDart.lookAt(aimX, aimY, -0.05);
  };

  const launchDart = () => {
    if (flyingDart || dartsLeft <= 0) return;
    dartsLeft -= 1;
    const m = makeDartMesh();
    const start = aimDart.position.clone();
    const target = new THREE.Vector3(aimX, aimY, -0.04);
    const flightTime = 0.32;
    // Exact ballistic launch velocity v0 = (target - start - 0.5 * a * t^2) / t
    const vel = new THREE.Vector3(
      (target.x - start.x) / flightTime,
      (target.y - start.y + 0.5 * gravity * flightTime * flightTime) / flightTime,
      (target.z - start.z) / flightTime
    );
    m.position.copy(start);
    m.lookAt(start.clone().add(vel));
    scene.add(m);
    flyingDart = { mesh: m, pos: start, vel, active: true };
    aimDart.visible = false;
  };

  const onMove = (e: PointerEvent) => updateAimFromPointer(e);
  const onDown = (e: PointerEvent) => {
    e.preventDefault();
    updateAimFromPointer(e);
  };
  const onUp = (e: PointerEvent) => {
    e.preventDefault();
    updateAimFromPointer(e);
    launchDart();
  };

  renderer.domElement.addEventListener('pointermove', onMove);
  renderer.domElement.addEventListener('pointerdown', onDown);
  renderer.domElement.addEventListener('pointerup', onUp);

  let lastTs = performance.now();
  let rafId = 0;
  let disposed = false;

  const loop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    const tSec = ts * 0.001;

    // Gentle night breeze swaying balloons
    for (const b of balloons) {
      if (b.popped) continue;
      b.mesh.position.x = b.baseX + Math.sin(tSec * 1.6 + b.phase) * 0.04;
      b.mesh.position.y = b.baseY + Math.cos(tSec * 2.1 + b.phase) * 0.03;
      b.mesh.rotation.z = Math.sin(tSec * 1.8 + b.phase) * 0.07;
    }

    // TRUE Ballistic Gravity Flight + Velocity Tangent Alignment!
    if (flyingDart) {
      flyingDart.vel.y -= gravity * dt;
      flyingDart.pos.addScaledVector(flyingDart.vel, dt);
      flyingDart.mesh.position.copy(flyingDart.pos);
      flyingDart.mesh.lookAt(flyingDart.pos.clone().add(flyingDart.vel));
      if (flyingDart.pos.z <= -0.04) {
        const hitPos = flyingDart.pos;
        let hitBalloon: BalloonEntry | null = null;
        for (const b of balloons) {
          if (b.popped) continue;
          const dist = Math.hypot(hitPos.x - b.mesh.position.x, hitPos.y - b.mesh.position.y);
          if (dist < 0.32) {
            hitBalloon = b;
            break;
          }
        }
        if (hitBalloon) {
          hitBalloon.popped = true;
          hitBalloon.mesh.visible = false;
          hits += 1;
          shake = 0.085;
          spawnConfetti(hitBalloon.mesh.position.x, hitBalloon.mesh.position.y, 0.05, hitBalloon.color);
          scene.remove(flyingDart.mesh);
          callbacks.onPlayPop();
          callbacks.onThrowResult(true, dartsLeft, hits);
        } else {
          // Embed dart into wooden board with physical spring quiver vibration!
          flyingDart.mesh.position.z = -0.18;
          stuckDarts.push({
            mesh: flyingDart.mesh,
            quiver: 1.0,
            baseRotX: flyingDart.mesh.rotation.x,
            baseRotY: flyingDart.mesh.rotation.y,
          });
          shake = 0.045;
          callbacks.onPlayThunk();
          callbacks.onThrowResult(false, dartsLeft, hits);
        }
        flyingDart = null;
        aimDart.visible = dartsLeft > 0;
        reticle.visible = dartsLeft > 0;
      }
    }

    // Damped elastic quiver on stuck darts after hitting wood!
    for (const sd of stuckDarts) {
      if (sd.quiver > 0.01) {
        sd.quiver *= Math.pow(0.03, dt);
        sd.mesh.rotation.x = sd.baseRotX + Math.sin(tSec * 52) * 0.14 * sd.quiver;
        sd.mesh.rotation.y = sd.baseRotY + Math.cos(tSec * 44) * 0.08 * sd.quiver;
      }
    }

    // Update burst confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.age += dt;
      if (c.age >= c.life) {
        scene.remove(c.mesh);
        (c.mesh.material as THREE.Material).dispose();
        confetti.splice(i, 1);
        continue;
      }
      c.vy -= 4.2 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += dt * 9;
      c.mesh.rotation.y += dt * 7;
    }

    // Crisp camera hit recoil shake
    if (shake > 0.002) {
      shake *= Math.pow(0.08, dt);
      camera.position.set((Math.random() - 0.5) * shake, 0.15 + (Math.random() - 0.5) * shake, 3.65);
    } else {
      camera.position.set(0, 0.15, 3.65);
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    reset: () => {
      dartsLeft = 3;
      hits = 0;
      flyingDart = null;
      for (const sd of stuckDarts) scene.remove(sd.mesh);
      stuckDarts.length = 0;
      buildBalloons();
      aimDart.visible = true;
      reticle.visible = true;
    },
    dispose: () => {
      disposed = true;
      stopResize();
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointermove', onMove);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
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
