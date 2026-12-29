import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bindFullscreen3DResize } from './fullscreen3dHelper';

export interface PitStop3DHandle {
  tightenLug: (count: number) => void;
  pumpTire: (psi: number) => void;
  pourOil: (pct: number) => void;
  dispose: () => void;
}

/**
 * Interactive REAL-TIME 3D Pit Stop Mechanic Stage!
 * Shows a detailed 3D alloy wheel, brake rotor, red caliper, 4 chrome lug nuts,
 * swinging chrome wrench animation, tire air pump glow, and amber motor oil pour!
 */
export function mountPitStop3D(host: HTMLElement): PitStop3DHandle {
  host.innerHTML = '';
  const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 900 || window.innerHeight <= 560);
  const width = Math.min(520, Math.max(260, host.clientWidth || (isMobile ? 310 : 460)));
  const height = isMobile ? 165 : 225;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.0));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = 'auto';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.borderRadius = '2px';
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b2026);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 20);
  camera.position.set(1.25, 0.55, 2.35);
  camera.lookAt(0, 0, 0);
  const stopResize = bindFullscreen3DResize(host, renderer, camera);

  scene.add(new THREE.HemisphereLight(0xeef6ff, 0x202428, 0.9));
  const key = new THREE.DirectionalLight(0xfff4e0, 2.2);
  key.position.set(2.5, 3.2, 3.0);
  scene.add(key);

  const wheelGrp = new THREE.Group();
  // Rubber Tire + Alloy Rim + Brake Rotor + Red 4-Pot Caliper
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.24, 18, 36),
    new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.88 })
  );
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.49, 0.49, 0.26, 24),
    new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.88, roughness: 0.22 })
  );
  rim.rotation.x = Math.PI / 2;
  const rotor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.36, 0.08, 24),
    new THREE.MeshStandardMaterial({ color: 0x7b838c, metalness: 0.8, roughness: 0.32 })
  );
  rotor.rotation.x = Math.PI / 2;
  rotor.position.z = 0.09;
  const caliper = new THREE.Mesh(
    new RoundedBoxGeometry(0.18, 0.34, 0.14, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xc82820, metalness: 0.4, roughness: 0.28 })
  );
  caliper.position.set(0.34, 0.08, 0.12);
  wheelGrp.add(tire, rim, rotor, caliper);

  // 5-Spoke sporty rim bars
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0xd0d7de, metalness: 0.9, roughness: 0.18 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const sp = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.42, 0.06, 2, 0.015), spokeMat);
    sp.position.set(Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.14);
    sp.rotation.z = a - Math.PI / 2;
    wheelGrp.add(sp);
  }

  // 4 Interactive Lug Nuts (color flips metallic green/gold when tightened!)
  const lugs: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const lug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.08, 6),
      new THREE.MeshStandardMaterial({ color: 0xf4a261, metalness: 0.85, roughness: 0.22 })
    );
    lug.rotation.x = Math.PI / 2;
    lug.position.set(Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.19);
    wheelGrp.add(lug);
    lugs.push(lug);
  }
  scene.add(wheelGrp);

  // Animated Chrome Wrench
  const wrench = new THREE.Group();
  const bar = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.08, 0.035, 2, 0.015), spokeMat);
  bar.position.x = 0.36;
  const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 8, 16), spokeMat);
  wrench.add(bar, jaw);
  wrench.position.set(0.1, 0.1, 0.26);
  wrench.visible = false;
  scene.add(wrench);

  // Amber oil droplets
  const oilMat = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.08, clearcoat: 1.0 });
  const oilDrop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), oilMat);
  oilDrop.visible = false;
  scene.add(oilDrop);

  let wrenchAngle = 0;
  let wrenchVel = 0;
  let wrenchTimer = 0;
  let wheelRotZ = 0;
  let wheelVel = 0;
  let tireScale = 1.0;
  let tireVel = 0;
  let oilTimer = 0;
  let rafId = 0;
  let disposed = false;
  let lastTs = performance.now();

  const loop = (ts: number) => {
    if (disposed) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    // Spring-damper torque wrench impulse + wheel reaction kick!
    wrenchVel += ((0 - wrenchAngle) * 75 - wrenchVel * 10) * dt;
    wrenchAngle += wrenchVel * dt;
    wheelVel *= Math.pow(0.08, dt);
    wheelRotZ += wheelVel * dt;
    wheelGrp.rotation.z = wheelRotZ;

    if (wrenchTimer > 0) {
      wrenchTimer = Math.max(0, wrenchTimer - dt);
      wrench.visible = true;
      wrench.rotation.z = wrenchAngle;
    } else {
      wrench.visible = false;
    }

    // Damped elastic tire radial expansion oscillator!
    tireVel += ((1.0 - tireScale) * 140 - tireVel * 12) * dt;
    tireScale = THREE.MathUtils.clamp(tireScale + tireVel * dt, 0.94, 1.12);
    tire.scale.setScalar(tireScale);

    if (oilTimer > 0) {
      oilTimer = Math.max(0, oilTimer - dt);
      oilDrop.visible = true;
      const fallT = 1 - oilTimer / 0.45;
      oilDrop.position.set(0.7, 0.95 - fallT * fallT * 1.9, 0.22); // real g*t^2 drop!
    } else {
      oilDrop.visible = false;
    }

    wheelGrp.rotation.y = Math.sin(ts * 0.0008) * 0.14;
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  return {
    tightenLug: (count) => {
      wrenchTimer = 0.52;
      wrenchAngle = 0.2;
      wrenchVel = -9.5; // crisp ratchet torque impulse!
      wheelVel = -1.2;
      lugs.forEach((l, i) => {
        const m = l.material as THREE.MeshStandardMaterial;
        m.color.setHex(i < count ? 0x22c55e : 0xf4a261);
        l.position.z = i < count ? 0.165 : 0.205;
      });
    },
    pumpTire: () => {
      tireVel = 2.4; // pressurized bounce!
    },
    pourOil: () => {
      oilTimer = 0.45;
    },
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
