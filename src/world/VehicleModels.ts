import * as THREE from 'three';
import { VehicleCustomConfig, VehicleId } from '../state/gameStore';

/**
 * Lightweight, zero-lag procedural 3D vehicles for #4 Adventure Camper Van & #5 Adventure Touring Motorcycle
 * (matching exact Blender hierarchy: Wheel_FL/FR/RL/RR, Light_Head_*, Light_Tail_*, CarPaint_*, Bed_CargoSlot_*)
 */
export function buildProceduralVan(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Vehicle_Van';

  const paintMat = new THREE.MeshStandardMaterial({
    name: 'CarPaint_Van',
    color: 0xb8a382,
    metalness: 0.35,
    roughness: 0.25,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x202328, roughness: 0.68, metalness: 0.1 });
  const glassMat = new THREE.MeshStandardMaterial({
    name: 'Glass_Van',
    color: 0x16242f,
    roughness: 0.08,
    metalness: 0.35,
    transparent: true,
    opacity: 0.65,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ name: 'Metal_Rim', color: 0x70767e, metalness: 0.82, roughness: 0.26 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d8,
    emissive: 0xffe8b0,
    emissiveIntensity: 0.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x9c1614,
    emissive: 0xd91a16,
    emissiveIntensity: 0.4,
  });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, name = '') => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (name) m.name = name;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Classic Japanese Hi-Roof Overland Van (+Z is Forward!)
  add(new THREE.BoxGeometry(1.88, 0.92, 4.65), paintMat, 0, 0.92, 0.0, 'Chassis_Body');
  add(new THREE.BoxGeometry(1.76, 0.72, 3.85), paintMat, 0, 1.72, -0.32, 'Chassis_Upper');
  // Sloped front cab windshield hood
  const nose = add(new THREE.BoxGeometry(1.76, 0.68, 0.72), glassMat, 0, 1.62, 1.85, 'Glass_Windshield');
  nose.rotation.x = 0.56;

  // Lower charcoal rugged cladding & bumpers
  add(new THREE.BoxGeometry(1.94, 0.30, 4.72), trimMat, 0, 0.50, 0.0);
  add(new THREE.BoxGeometry(1.96, 0.24, 0.26), trimMat, 0, 0.52, 2.38);
  add(new THREE.BoxGeometry(1.96, 0.22, 0.24), trimMat, 0, 0.50, -2.38);
  add(new THREE.BoxGeometry(1.18, 0.32, 0.08), trimMat, 0, 0.95, 2.34);

  // Side panoramic windows + Rear window + Mirrors
  for (const sx of [-1, 1]) {
    add(new THREE.BoxGeometry(0.05, 0.54, 3.15), glassMat, sx * 0.89, 1.56, -0.25, `Glass_Side_${sx}`);
    add(new THREE.BoxGeometry(0.14, 0.22, 0.09), trimMat, sx * 1.04, 1.32, 1.74);
  }
  add(new THREE.BoxGeometry(1.44, 0.58, 0.06), glassMat, 0, 1.54, -2.26, 'Glass_Rear');

  // Headlights & Taillights
  for (const [sx, lbl] of [[1, 'L'], [-1, 'R']] as const) {
    add(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMat, sx * 0.68, 0.96, 2.34, `Light_Head_${lbl}`);
    add(new THREE.BoxGeometry(0.15, 0.44, 0.08), tailMat, sx * 0.82, 1.04, -2.34, `Light_Tail_${lbl}`);
  }

  // Roof cargo basket
  for (const sx of [-0.66, 0.66]) {
    add(new THREE.BoxGeometry(0.05, 0.10, 2.9), trimMat, sx, 2.13, -0.35);
  }
  for (const rz of [-1.6, -0.8, 0.0, 0.8]) {
    add(new THREE.BoxGeometry(1.36, 0.04, 0.05), trimMat, 0, 2.10, rz);
  }

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.375, 0.375, 0.24, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.26, 14);
  rimGeo.rotateZ(Math.PI / 2);

  for (const [wName, wx, wz] of [
    ['Wheel_FL', 0.88, 1.44],
    ['Wheel_FR', -0.88, 1.44],
    ['Wheel_RL', 0.88, -1.42],
    ['Wheel_RR', -0.88, -1.42],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.name = wName;
    pivot.position.set(wx, 0.375, wz);
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.name = `${wName}_Rim`;
    pivot.add(tire, rim);
    root.add(pivot);
  }

  // Cargo slots on roof basket
  for (let i = 1; i <= 4; i++) {
    const slot = new THREE.Object3D();
    slot.name = `Bed_CargoSlot_${i}`;
    slot.position.set(i % 2 === 0 ? 0.32 : -0.32, 2.16, i <= 2 ? 0.2 : -0.9);
    root.add(slot);
  }

  return root;
}

export function buildProceduralMoto(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Vehicle_Moto';

  const paintMat = new THREE.MeshStandardMaterial({
    name: 'CarPaint_Moto',
    color: 0xc24929,
    metalness: 0.45,
    roughness: 0.22,
  });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, metalness: 0.72, roughness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd4d8de, metalness: 0.92, roughness: 0.14 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.82 });
  const pannierMat = new THREE.MeshStandardMaterial({ color: 0x8e959c, metalness: 0.78, roughness: 0.32 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ name: 'Metal_Rim', color: 0xc7a042, metalness: 0.85, roughness: 0.25 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    emissive: 0xffebb8,
    emissiveIntensity: 0.5,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xa81614,
    emissive: 0xe81e1a,
    emissiveIntensity: 0.45,
  });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, name = '') => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (name) m.name = name;
    root.add(m);
    return m;
  };

  // Adventure Bigbike Body (+Z is Forward!)
  add(new THREE.BoxGeometry(0.32, 0.42, 0.52), frameMat, 0, 0.50, -0.05);
  add(new THREE.BoxGeometry(0.42, 0.32, 0.62), paintMat, 0, 0.94, 0.22, 'Chassis_Tank');
  add(new THREE.BoxGeometry(0.34, 0.28, 0.34), paintMat, 0, 1.06, 0.62, 'Chassis_Fairing');
  const screen = add(
    new THREE.BoxGeometry(0.32, 0.38, 0.03),
    new THREE.MeshStandardMaterial({ color: 0x8ab5c8, transparent: true, opacity: 0.42, roughness: 0.08 }),
    0,
    1.36,
    0.70
  );
  screen.rotation.x = 0.42;

  // Front forks & wide adventure handlebars
  for (const sx of [-0.11, 0.11]) {
    const fk = add(new THREE.CylinderGeometry(0.026, 0.026, 0.88, 10), chromeMat, sx, 0.72, 0.62);
    fk.rotation.x = -0.38;
  }
  add(new THREE.BoxGeometry(0.84, 0.038, 0.038), frameMat, 0, 1.14, 0.46);
  for (const sx of [-0.36, 0.36]) {
    add(new THREE.BoxGeometry(0.14, 0.048, 0.048), seatMat, sx, 1.14, 0.46);
  }

  // Touring saddle, tail, exhaust & aluminum side luggage panniers!
  add(new THREE.BoxGeometry(0.32, 0.12, 0.52), seatMat, 0, 0.86, -0.25);
  add(new THREE.BoxGeometry(0.28, 0.16, 0.56), paintMat, 0, 0.88, -0.74, 'Chassis_Tail');
  for (const sx of [-0.34, 0.34]) {
    add(new THREE.BoxGeometry(0.24, 0.36, 0.46), pannierMat, sx, 0.72, -0.68);
  }
  const ex = add(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 12), chromeMat, -0.22, 0.56, -0.64);
  ex.rotation.x = Math.PI / 2 - 0.25;

  // Headlight & Taillight
  add(new THREE.BoxGeometry(0.24, 0.12, 0.06), headMat, 0, 1.10, 0.80, 'Light_Head_L');
  add(new THREE.BoxGeometry(0.18, 0.08, 0.06), tailMat, 0, 0.90, -1.04, 'Light_Tail_L');

  // Front & Rear Spoked Adventure Wheels (Wheel_FL = Front, Wheel_RL = Rear)
  const makeMotoWheel = (name: string, z: number, r: number, w: number) => {
    const pivot = new THREE.Group();
    pivot.name = name;
    pivot.position.set(0, r, z);
    const tg = new THREE.CylinderGeometry(r, r, w, 20);
    tg.rotateZ(Math.PI / 2);
    const rg = new THREE.CylinderGeometry(r - 0.09, r - 0.09, w + 0.015, 16);
    rg.rotateZ(Math.PI / 2);
    pivot.add(new THREE.Mesh(tg, tireMat));
    const rm = new THREE.Mesh(rg, rimMat);
    rm.name = `${name}_Rim`;
    pivot.add(rm);
    root.add(pivot);
  };
  makeMotoWheel('Wheel_FL', 0.82, 0.36, 0.13);
  makeMotoWheel('Wheel_RL', -0.76, 0.34, 0.17);

  for (let i = 1; i <= 4; i++) {
    const slot = new THREE.Object3D();
    slot.name = `Bed_CargoSlot_${i}`;
    slot.position.set(0, 1.02, -0.65 - (i - 1) * 0.1);
    root.add(slot);
  }

  return root;
}

/**
 * Builds Modular 3D Garage Customization Accessories attached dynamically onto ANY 4-wheel vehicle!
 * (Rooftop Tent, Side Camping Awning, 4-Pod Rally Roof Spotlights, Steel Front Bullbar)
 */
export function buildCustomAccessories(vehicleId: VehicleId, cfg: VehicleCustomConfig): THREE.Group {
  const g = new THREE.Group();
  g.name = 'CustomAccessoriesGroup';
  if (vehicleId === 'moto') return g; // motorcycle uses its built-in touring panniers

  const roofY =
    vehicleId === 'campervan'
      ? 2.66
      : vehicleId === 'van'
      ? 2.18
      : vehicleId === 'sedan'
      ? 1.54
      : 2.02;
  const frontZ = vehicleId === 'campervan' ? 2.68 : vehicleId === 'sedan' ? 2.42 : 2.58;
  const frontY = vehicleId === 'sedan' ? 0.52 : 0.72;

  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x202429, metalness: 0.75, roughness: 0.38 });
  const tentShell = new THREE.MeshStandardMaterial({ color: 0x3b493c, roughness: 0.78 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.86 });
  const spotLens = new THREE.MeshStandardMaterial({
    color: 0xfff6dd,
    emissive: 0xffe4a0,
    emissiveIntensity: 2.6,
  });

  // 1. Overland Hardshell Rooftop Tent (เต็นท์พับบนหลังคา)
  if (cfg.rooftopTent) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.24, 1.92), tentShell);
    base.position.set(0, roofY + 0.14, -0.15);
    g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 1.98), darkSteel);
    cap.position.set(0, roofY + 0.27, -0.15);
    g.add(cap);
  }

  // 2. Deployed Side Camping Awning (กันสาดข้างรถ)
  if (cfg.sideAwning) {
    const caseBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 2.2), darkSteel);
    caseBar.position.set(0.84, roofY - 0.02, -0.1);
    g.add(caseBar);
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.04, 2.1), awningMat);
    tarp.position.set(1.66, roofY - 0.05, -0.1);
    tarp.rotation.z = -0.06;
    g.add(tarp);
  }

  // 3. 4-Pod Roof Rally LED Spotlights (ไฟสปอตไลท์หลังคา)
  if (cfg.spotlights) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.05), darkSteel);
    bar.position.set(0, roofY + 0.08, 0.65);
    g.add(bar);
    for (const sx of [-0.42, -0.14, 0.14, 0.42]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 12), darkSteel);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, roofY + 0.14, 0.68);
      g.add(pod);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 12), spotLens);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx, roofY + 0.14, 0.73);
      g.add(lens);
    }
  }

  // 4. Heavy Tubular Steel Off-Road Bullbar (กันชนเหล็กเสริม)
  if (cfg.bullbar) {
    const mainBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.08), darkSteel);
    mainBar.position.set(0, frontY + 0.34, frontZ + 0.12);
    g.add(mainBar);
    const lowBar = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.09, 0.09), darkSteel);
    lowBar.position.set(0, frontY - 0.02, frontZ + 0.14);
    g.add(lowBar);
    for (const sx of [-0.45, 0.45]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.08), darkSteel);
      upright.position.set(sx, frontY + 0.16, frontZ + 0.13);
      g.add(upright);
    }
  }

  return g;
}

export interface CockpitRig {
  group: THREE.Group;
  steeringPivot: THREE.Group;
  phoneScreenMesh: THREE.Mesh;
  mirrorLeftMat: THREE.MeshBasicMaterial;
  mirrorRightMat: THREE.MeshBasicMaterial;
  mirrorCenterMat: THREE.MeshBasicMaterial;
  isMoto: boolean;
}

/**
 * Helper: Creates a horizontally-flipped UV PlaneGeometry so a rear-facing RenderTarget
 * behaves like a TRUE optical mirror (left behind = left side of mirror, right behind = right side!).
 */
function createMirrorPlaneGeo(w: number, h: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * Handcrafted 3D First-Person Driving Cockpit:
 * - Animated 3-Spoke Leather Steering Wheel (or Adventure Handlebars on Moto)
 * - Real 3D Dashboard Clamp Phone Holder with Live Real-Time GPS CanvasTexture
 * - 3 TRUE Real-Time Working Mirrors (Left Side, Right Side, Center Rearview) powered by WebGLRenderTargets!
 * Anchored in driver-eye local coordinates (+Z forward, +Y up, +X left for RHD Thai vehicle).
 */
export function buildCockpitRig(isMoto: boolean, gpsTexture: THREE.Texture): CockpitRig {
  const group = new THREE.Group();
  group.name = 'CockpitRig3D';

  const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.86, metalness: 0.06 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x2b3037, roughness: 0.55, metalness: 0.32 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: 0.72, metalness: 0.08 });
  const silverMat = new THREE.MeshStandardMaterial({ color: 0x9fa6b0, roughness: 0.28, metalness: 0.85 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.5 });
  const clampMat = new THREE.MeshStandardMaterial({ color: 0x141619, roughness: 0.6, metalness: 0.35 });
  const phoneBodyMat = new THREE.MeshStandardMaterial({ color: 0x1c2026, roughness: 0.28, metalness: 0.75 });
  const screenMat = new THREE.MeshBasicMaterial({ map: gpsTexture, toneMapped: false });

  // Dedicated real-time RenderTarget mirror materials (textures assigned by VehicleController!)
  const mirrorLeftMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mirrorRightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mirrorCenterMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const steeringPivot = new THREE.Group();
  let phoneScreenMesh: THREE.Mesh;

  if (isMoto) {
    // --- ADVENTURE MOTORCYCLE HANDLEBARS, BAR-MOUNTED GPS PHONE & LEFT/RIGHT BAR MIRRORS ---
    steeringPivot.position.set(0, -0.26, 0.42);
    group.add(steeringPivot);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 12), trimMat);
    bar.rotation.z = Math.PI / 2;
    steeringPivot.add(bar);

    for (const sx of [-0.33, 0.33]) {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12), leatherMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(sx, 0, -0.02);
      steeringPivot.add(grip);

      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 0.02), accentMat);
      guard.position.set(sx, 0.01, 0.06);
      steeringPivot.add(guard);

      // Left (+X) & Right (-X) Adventure Stalk Mirrors with live rear reflection!
      const isLeft = sx > 0;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.14, 8), clampMat);
      stalk.position.set(sx * 0.85, 0.075, 0.02);
      stalk.rotation.z = isLeft ? -0.25 : 0.25;
      steeringPivot.add(stalk);

      const mHousing = new THREE.Group();
      mHousing.position.set(sx * 0.96, 0.155, 0.01);
      mHousing.lookAt(0, 0.04, -0.42);
      steeringPivot.add(mHousing);
      mHousing.add(new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.078, 0.016), clampMat));
      const glass = new THREE.Mesh(
        createMirrorPlaneGeo(0.106, 0.066),
        isLeft ? mirrorLeftMat : mirrorRightMat
      );
      glass.position.z = 0.009;
      mHousing.add(glass);
    }

    // Center handlebar clamp + vertical smartphone GPS mount
    const mountStem = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.07, 0.036), clampMat);
    mountStem.position.set(0, 0.04, 0.03);
    steeringPivot.add(mountStem);

    const phoneHolder = new THREE.Group();
    phoneHolder.position.set(0, 0.115, 0.035);
    phoneHolder.rotation.set(0.32, Math.PI, 0);
    steeringPivot.add(phoneHolder);

    const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.178, 0.012), phoneBodyMat);
    phoneHolder.add(pBody);

    phoneScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.094, 0.162), screenMat);
    phoneScreenMesh.position.z = 0.007;
    phoneScreenMesh.name = 'CockpitPhoneScreen';
    phoneHolder.add(phoneScreenMesh);

    return {
      group,
      steeringPivot,
      phoneScreenMesh,
      mirrorLeftMat,
      mirrorRightMat,
      mirrorCenterMat,
      isMoto: true,
    };
  }

  // --- 4-WHEEL VEHICLE COCKPIT (DASHBOARD + ANIMATED STEERING WHEEL + 3D CLAMP PHONE MOUNT) ---
  // 1. Matte Soft-Touch Dashboard Upper Deck & Center Console
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 0.42), dashMat);
  dashTop.position.set(0.36, -0.34, 0.62);
  group.add(dashTop);

  // Sculpted Instrument Cluster Hood behind Steering Wheel (pushed forward so tilted wheel never clips!)
  const binnacle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), dashMat);
  binnacle.position.set(0.0, -0.23, 0.65);
  group.add(binnacle);

  // Subtle glowing cluster backing inside the hood with twin dial rings
  const clusterFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.095),
    new THREE.MeshBasicMaterial({ color: 0x101418 })
  );
  clusterFace.position.set(0.0, -0.23, 0.528);
  clusterFace.rotation.y = Math.PI;
  group.add(clusterFace);

  const dialGlowMat = new THREE.MeshBasicMaterial({ color: 0x4b6b58 });
  const dialNeedleMat = new THREE.MeshBasicMaterial({ color: 0xe6a23c });
  for (const dx of [-0.075, 0.075]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.031, 20), dialGlowMat);
    ring.position.set(dx, -0.23, 0.526);
    ring.rotation.y = Math.PI;
    group.add(ring);
    const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.004, 0.022), dialNeedleMat);
    tick.position.set(dx, -0.222, 0.525);
    tick.rotation.y = Math.PI;
    tick.rotation.z = dx < 0 ? 0.55 : -0.45;
    group.add(tick);
  }

  // Dashboard AC Vent Trim Strip
  const ventStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.045, 0.03), trimMat);
  ventStrip.position.set(0.52, -0.32, 0.41);
  group.add(ventStrip);

  // Right A-Pillar & REAL WORKING Center Rearview Mirror framing the cabin naturally!
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.72, 0.08), dashMat);
  rightPillar.position.set(-0.52, 0.02, 0.56);
  rightPillar.rotation.x = 0.36;
  group.add(rightPillar);

  // 1) REAL WORKING Center Rearview Mirror (กระจกมองหลังตรงกลาง — wide panoramic view behind vehicle!)
  const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.09, 8), clampMat);
  mirrorStem.position.set(0.30, 0.255, 0.49);
  group.add(mirrorStem);

  const centerMirror = new THREE.Group();
  centerMirror.position.set(0.30, 0.195, 0.475);
  centerMirror.lookAt(0, 0, 0);
  group.add(centerMirror);

  centerMirror.add(new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.082, 0.022), dashMat));
  const cGlass = new THREE.Mesh(createMirrorPlaneGeo(0.228, 0.066), mirrorCenterMat);
  cGlass.position.z = 0.012;
  centerMirror.add(cGlass);

  // 2) REAL WORKING Right Side Mirror (กระจกมองข้างขวา — driver side!)
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.032), dashMat);
  rArm.position.set(-0.46, -0.072, 0.56);
  group.add(rArm);

  const rightMirror = new THREE.Group();
  rightMirror.position.set(-0.415, -0.048, 0.545);
  rightMirror.lookAt(0, 0, 0);
  group.add(rightMirror);

  rightMirror.add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.102, 0.024), dashMat));
  const rGlass = new THREE.Mesh(createMirrorPlaneGeo(0.138, 0.086), mirrorRightMat);
  rGlass.position.z = 0.013;
  rightMirror.add(rGlass);

  // 3) REAL WORKING Left Side Mirror (กระจกมองข้างซ้าย — passenger side, positioned cleanly inside FOV!)
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.024, 0.032), dashMat);
  lArm.position.set(0.505, -0.062, 0.575);
  group.add(lArm);

  const leftMirror = new THREE.Group();
  leftMirror.position.set(0.455, -0.038, 0.565);
  leftMirror.lookAt(0, 0, 0);
  group.add(leftMirror);

  leftMirror.add(new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.102, 0.024), dashMat));
  const lGlass = new THREE.Mesh(createMirrorPlaneGeo(0.138, 0.086), mirrorLeftMat);
  lGlass.position.z = 0.013;
  leftMirror.add(lGlass);

  // 2. Steering Column + Animated 3-Spoke Leather Steering Wheel
  // Tilt shaft down & forward (+Z) into dashboard, and tilt wheel top forward (+0.34 rad around +X) like a real car!
  const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.24, 12), dashMat);
  colShaft.rotation.x = Math.PI / 2 + 0.34;
  colShaft.position.set(0, -0.24, 0.56);
  group.add(colShaft);

  // Tilt pivot so steering wheel rotates cleanly around its own angled shaft!
  const wheelTiltHolder = new THREE.Group();
  wheelTiltHolder.position.set(0, -0.195, 0.455);
  wheelTiltHolder.rotation.x = 0.34;
  group.add(wheelTiltHolder);

  wheelTiltHolder.add(steeringPivot);

  // Leather outer rim
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.017, 12, 32), leatherMat);
  steeringPivot.add(rim);

  // Terracotta 12-o'clock top centering marker so wheel turn is unmistakably clear!
  const topBand = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.0185, 10, 8, 0.24), accentMat);
  topBand.rotation.z = Math.PI / 2 - 0.12;
  steeringPivot.add(topBand);

  // Center horn boss + brushed emblem ring
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.060, 0.034, 18), leatherMat);
  boss.rotation.x = Math.PI / 2;
  steeringPivot.add(boss);

  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0035, 8, 18), silverMat);
  emblemRing.position.z = -0.019;
  steeringPivot.add(emblemRing);

  // 3 Sculpted Spokes (Left, Right, Bottom)
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.030, 0.015), trimMat);
  spokeL.position.set(0.092, -0.01, -0.004);
  spokeL.rotation.z = -0.1;
  steeringPivot.add(spokeL);

  const spokeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.030, 0.015), trimMat);
  spokeR.position.set(-0.092, -0.01, -0.004);
  spokeR.rotation.z = 0.1;
  steeringPivot.add(spokeR);

  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.12, 0.015), silverMat);
  spokeB.position.set(0, -0.095, -0.004);
  steeringPivot.add(spokeB);

  // 3. 3D Dashboard Suction-Cup Phone Mount + Real-Time GPS Smartphone (clipped right beside wheel on center console!)
  const mountBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.018, 14), clampMat);
  mountBase.position.set(0.255, -0.265, 0.56);
  group.add(mountBase);

  const mountArm = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.15, 10), clampMat);
  mountArm.position.set(0.245, -0.195, 0.52);
  mountArm.rotation.x = -0.45;
  group.add(mountArm);

  // Angled Phone Cradle aimed directly at the driver's eye via lookAt!
  const phoneCradle = new THREE.Group();
  phoneCradle.position.set(0.235, -0.115, 0.475);
  phoneCradle.lookAt(0, -0.02, 0);
  group.add(phoneCradle);

  // Back clamp plate & spring-loaded side grip jaws holding the phone!
  const cradleBack = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.070, 0.012), clampMat);
  cradleBack.position.set(0, 0, -0.011);
  phoneCradle.add(cradleBack);

  for (const jx of [-0.060, 0.060]) {
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.046, 0.025), clampMat);
    jaw.position.set(jx, 0, 0.002);
    phoneCradle.add(jaw);
  }
  const footJaw = new THREE.Mesh(new THREE.BoxGeometry(0.050, 0.012, 0.023), clampMat);
  footJaw.position.set(0, -0.092, 0.002);
  phoneCradle.add(footJaw);

  // Smartphone Metal Bezel Body
  const phoneBody = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.178, 0.011), phoneBodyMat);
  phoneCradle.add(phoneBody);

  // Live Real-Time GPS Screen (PlaneGeometry facing +Z in cradle local space -> faces driver!)
  phoneScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.098, 0.164), screenMat);
  phoneScreenMesh.position.z = 0.0065;
  phoneScreenMesh.name = 'CockpitPhoneScreen';
  phoneCradle.add(phoneScreenMesh);

  return {
    group,
    steeringPivot,
    phoneScreenMesh,
    mirrorLeftMat,
    mirrorRightMat,
    mirrorCenterMat,
    isMoto: false,
  };
}
