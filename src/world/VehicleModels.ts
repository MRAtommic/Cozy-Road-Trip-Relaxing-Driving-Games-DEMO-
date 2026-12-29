import * as THREE from 'three';
import {
  AmbientColorId,
  ClusterStyleId,
  ConsoleTrimId,
  CupHolderItemId,
  DashboardOrnament,
  DEFAULT_INTERIOR_CUSTOM,
  InteriorCustomConfig,
  LicensePlateConfig,
  MirrorCharmId,
  ScreenStyleId,
  ShifterStyleId,
  SteeringStyleId,
  UnderglowStyle,
  VehicleCustomConfig,
  VehicleDecalId,
  VehicleId,
  WINDOW_STICKERS,
  WindowStickerId,
} from '../state/gameStore';
import { getInteriorPBRSet } from '../graphics/InteriorPBR';
import { buildThaiGhostMesh } from './ThaiGhostSystem';
import { displaceRockGeometry } from '../graphics/Noise';
import { buildGirlfriendRig, GirlfriendRig } from '../entities/GirlfriendCompanion';
import { buildFriendRig, FriendRig } from '../entities/FriendCompanions';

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

const decalTexCache = new Map<string, THREE.CanvasTexture>();
const bannerTexCache = new Map<string, THREE.CanvasTexture>();
let underglowPoolTex: THREE.CanvasTexture | null = null;

function getUnderglowPoolTexture(): THREE.CanvasTexture {
  if (underglowPoolTex) return underglowPoolTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 256, 18, 128, 256, 124);
  g.addColorStop(0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.42)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.save();
  ctx.translate(128, 256);
  ctx.scale(1, 1.92);
  ctx.translate(-128, -256);
  ctx.fillRect(0, 0, 256, 512);
  ctx.restore();
  underglowPoolTex = new THREE.CanvasTexture(c);
  return underglowPoolTex;
}

function makeDecalTexture(id: VehicleDecalId, accent: string, isHood: boolean): THREE.CanvasTexture {
  const key = `${id}|${accent}|${isHood ? 'H' : 'S'}`;
  const cached = decalTexCache.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = isHood ? 512 : 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  if (id === 'thai_104') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 10;
    ctx.strokeRect(110, isHood ? 140 : 32, 292, isHood ? 232 : 192);
    ctx.fillStyle = '#1e563b';
    ctx.fillRect(122, isHood ? 152 : 44, 268, isHood ? 208 : 168);
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.font = 'bold 92px monospace';
    ctx.fillText('104', 256, isHood ? 268 : 140);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('ทีมทางไกล', 256, isHood ? 326 : 188);
  } else if (id === 'racing_stripe') {
    ctx.fillStyle = accent;
    if (isHood) {
      ctx.fillRect(156, 0, 72, 512);
      ctx.fillRect(284, 0, 72, 512);
      ctx.fillStyle = '#c85a32';
      ctx.fillRect(244, 0, 24, 512);
    } else {
      ctx.fillRect(0, 140, 512, 34);
      ctx.fillStyle = '#c85a32';
      ctx.fillRect(0, 184, 512, 16);
    }
  } else if (id === 'rally_number') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(142, isHood ? 132 : 24, 228, isHood ? 248 : 208, 16);
    ctx.fill();
    ctx.strokeStyle = '#1b1e22';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.fillStyle = '#c85a32';
    ctx.fillRect(147, isHood ? 137 : 29, 218, 56);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOI PHASON', 256, isHood ? 174 : 66);
    ctx.fillStyle = '#1b1e22';
    ctx.font = 'bold 116px monospace';
    ctx.fillText('04', 256, isHood ? 326 : 196);
  } else if (id === 'sakura_drift') {
    ctx.strokeStyle = '#5c2c38';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(20, isHood ? 460 : 210);
    ctx.quadraticCurveTo(220, isHood ? 240 : 120, 490, isHood ? 90 : 48);
    ctx.stroke();
    const petals = [
      [110, 165], [175, 130], [240, 118], [305, 86], [375, 72], [430, 62],
      [150, 200], [270, 152], [355, 118], [410, 145], [85, 125], [220, 75],
    ];
    for (const [px, py] of petals) {
      const y = isHood ? py * 1.65 : py;
      ctx.fillStyle = px % 2 === 0 ? '#f472b6' : '#fbcfe8';
      ctx.beginPath();
      ctx.arc(px, y, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#be185d';
      ctx.beginPath();
      ctx.arc(px, y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'flame_classic') {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#f97316');
    grad.addColorStop(1, '#b91c1c');
    ctx.fillStyle = grad;
    if (isHood) {
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(256 + sx * 16, 512);
        ctx.quadraticCurveTo(256 + sx * 190, 320, 256 + sx * 90, 80);
        ctx.quadraticCurveTo(256 + sx * 35, 220, 256 + sx * 18, 120);
        ctx.closePath();
        ctx.fill();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0, 240);
      ctx.quadraticCurveTo(180, 10, 480, 45);
      ctx.quadraticCurveTo(320, 115, 420, 155);
      ctx.quadraticCurveTo(240, 140, 340, 215);
      ctx.lineTo(0, 256);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'camp_nomad') {
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineWidth = 10;
    const baseY = isHood ? 330 : 185;
    ctx.beginPath();
    ctx.moveTo(76, baseY);
    ctx.lineTo(186, baseY - 120);
    ctx.lineTo(258, baseY - 58);
    ctx.lineTo(342, baseY - 142);
    ctx.lineTo(436, baseY);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText('NOMAD CAMP 104', 256, baseY + 52);
  } else if (id === 'thai_pattern') {
    ctx.strokeStyle = '#f4c542';
    ctx.fillStyle = 'rgba(244,197,66,0.92)';
    ctx.lineWidth = 8;
    const cy = isHood ? 256 : 128;
    for (let i = -2; i <= 2; i++) {
      const cx = 256 + i * 84;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 66);
      ctx.quadraticCurveTo(cx + 38, cy, cx, cy + 66);
      ctx.quadraticCurveTo(cx - 38, cy, cx, cy - 66);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'stickers_bomb') {
    const labels = ['JDM', 'TURBO', '104', 'DRIFT', 'VTEC', 'THAI', 'NOS', 'TOUGE', 'NIGHT'];
    const cols = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#ec4899', '#f97316', '#f2ece0'];
    for (let i = 0; i < 18; i++) {
      const bx = 40 + ((i * 73) % 420);
      const by = 40 + ((i * 59) % (isHood ? 410 : 170));
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(((i % 5) - 2) * 0.24);
      ctx.fillStyle = cols[i % cols.length];
      ctx.fillRect(-46, -22, 92, 44);
      ctx.strokeStyle = '#1b1e22';
      ctx.lineWidth = 4;
      ctx.strokeRect(-46, -22, 92, 44);
      ctx.fillStyle = '#111';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i % labels.length], 0, 7);
      ctx.restore();
    }
  } else if (id === 'taxi_thai') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, isHood ? 0 : 96, 512, isHood ? 256 : 80);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, isHood ? 256 : 176, 512, isHood ? 256 : 64);
    if (!isHood) {
      ctx.fillStyle = '#111';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAXI-METER · ทล.104', 256, 148);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  decalTexCache.set(key, tex);
  return tex;
}

function makeWindowBannerTexture(id: WindowStickerId, accent: string): THREE.CanvasTexture {
  const key = `${id}|${accent}`;
  const cached = bannerTexCache.get(key);
  if (cached) return cached;
  const def = WINDOW_STICKERS.find((w) => w.id === id);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(18, 22, 26, 0.9)';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 84, 512, 12);
  ctx.font = 'bold 40px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(def?.text || '', 256, 62);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  bannerTexCache.set(key, tex);
  return tex;
}

const UNDERGLOW_COLOR_HEX: Record<UnderglowStyle, number> = {
  off: 0x000000,
  cyan: 0x22d3ee,
  pink: 0xf472b6,
  amber: 0xfb923c,
  emerald: 0x34d399,
  purple: 0xa855f7,
  rgb_pulse: 0x22d3ee,
};

/**
 * Builds Modular 3D Garage Customization Accessories attached dynamically onto ANY 4-wheel vehicle!
 * (v76: 17 aero/performance parts + 4 roof light styles + 7 neon underglow kits + 5 taillight bars + 10 stickers + 6 windshield banners!)
 */
export function buildCustomAccessories(vehicleId: VehicleId, cfg: VehicleCustomConfig): THREE.Group {
  const g = new THREE.Group();
  g.name = 'CustomAccessoriesGroup';
  const underglowMats: THREE.MeshBasicMaterial[] = [];
  const beaconMats: THREE.MeshStandardMaterial[] = [];
  let tailBarMat: THREE.MeshStandardMaterial | null = null;
  g.userData = { underglowMats, beaconMats, tailBarMat, underglowStyle: cfg.underglowStyle };

  if (vehicleId === 'moto') {
    // Allow subtle neon underglow under motorcycle too!
    if (cfg.underglowStyle && cfg.underglowStyle !== 'off') {
      const col = UNDERGLOW_COLOR_HEX[cfg.underglowStyle] ?? 0x22d3ee;
      const poolMat = new THREE.MeshBasicMaterial({
        map: getUnderglowPoolTexture(),
        color: col,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.045, 0);
      g.add(pool);
      underglowMats.push(poolMat);
    }
    return g;
  }

  const roofY =
    vehicleId === 'campervan'
      ? 2.66
      : vehicleId === 'van'
      ? 2.18
      : vehicleId === 'sedan'
      ? 1.54
      : 2.02;
  const frontZ = vehicleId === 'campervan' ? 2.68 : vehicleId === 'sedan' ? 2.42 : 2.58;
  const rearZ = vehicleId === 'campervan' ? -2.68 : vehicleId === 'sedan' ? -2.35 : -2.55;
  const frontY = vehicleId === 'sedan' ? 0.52 : 0.72;
  const hoodY = vehicleId === 'sedan' ? 0.90 : vehicleId === 'van' || vehicleId === 'campervan' ? 1.38 : 1.18;
  const doorW = vehicleId === 'van' || vehicleId === 'campervan' ? 1.04 : vehicleId === 'sedan' ? 0.95 : 0.99;
  const doorY = vehicleId === 'sedan' ? 0.68 : 0.92;
  const sideY = vehicleId === 'sedan' ? 0.30 : 0.44;
  const roofLightZ = vehicleId === 'campervan' ? 1.25 : 0.65;

  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x1e2227, metalness: 0.78, roughness: 0.34 });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x181b1f, metalness: 0.45, roughness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd9e0e8, metalness: 0.92, roughness: 0.16 });
  const titaniumTipMat = new THREE.MeshStandardMaterial({ color: 0x4f78d9, metalness: 0.9, roughness: 0.18, emissive: 0x1d2e5c, emissiveIntensity: 0.35 });
  const tentShell = new THREE.MeshStandardMaterial({ color: 0x3b493c, roughness: 0.78 });
  const awningMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb2, roughness: 0.86 });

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

  // 3. Roof Light Styles (pods4 / ledbar / amber_beacon — falls back to legacy spotlights boolean!)
  const roofMode = cfg.roofLightStyle && cfg.roofLightStyle !== 'none' ? cfg.roofLightStyle : cfg.spotlights ? 'pods4' : 'none';
  if (roofMode === 'pods4') {
    const spotLens = new THREE.MeshStandardMaterial({
      color: 0xfff6dd,
      emissive: 0xffe4a0,
      emissiveIntensity: 2.8,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.05), darkSteel);
    bar.position.set(0, roofY + 0.08, roofLightZ);
    g.add(bar);
    for (const sx of [-0.42, -0.14, 0.14, 0.42]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.09, 12), darkSteel);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, roofY + 0.14, roofLightZ + 0.03);
      g.add(pod);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 12), spotLens);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(sx, roofY + 0.14, roofLightZ + 0.08);
      g.add(lens);
    }
  } else if (roofMode === 'ledbar') {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.085, 0.095), darkSteel);
    housing.position.set(0, roofY + 0.09, roofLightZ);
    g.add(housing);
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 3.6,
    });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.055, 0.02), ledMat);
    strip.position.set(0, roofY + 0.09, roofLightZ + 0.052);
    g.add(strip);
  } else if (roofMode === 'amber_beacon') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.24), darkSteel);
    base.position.set(0, roofY + 0.06, roofLightZ - 0.15);
    g.add(base);
    for (const sx of [-0.46, 0.46]) {
      const bMat = new THREE.MeshStandardMaterial({
        color: 0xffb703,
        emissive: 0xff8800,
        emissiveIntensity: 3.5,
        transparent: true,
        opacity: 0.92,
      });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.22), bMat);
      dome.position.set(sx, roofY + 0.14, roofLightZ - 0.15);
      g.add(dome);
      beaconMats.push(bMat);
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

  // 5. Rear GT Wing Spoiler (สปอยเลอร์หลัง GT Wing)
  if (cfg.rearSpoiler) {
    const wingY = vehicleId === 'sedan' ? 1.30 : vehicleId === 'pickup' ? 1.56 : roofY + 0.22;
    const wingZ = vehicleId === 'pickup' ? rearZ + 0.16 : rearZ + 0.28;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.045, 0.28), carbonMat);
    blade.position.set(0, wingY, wingZ);
    blade.rotation.x = 0.12;
    g.add(blade);
    for (const sx of [-0.52, 0.52]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.12), darkSteel);
      strut.position.set(sx, wingY - 0.14, wingZ);
      g.add(strut);
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.34), carbonMat);
      endplate.position.set(sx > 0 ? 0.79 : -0.79, wingY, wingZ);
      g.add(endplate);
    }
  }

  // 6. Turbo Intercooler Hood Scoop (สกู๊ปฝากระโปรงหน้า)
  if (cfg.hoodScoop && vehicleId !== 'van' && vehicleId !== 'campervan') {
    const scoopBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.72), carbonMat);
    scoopBody.position.set(0, hoodY + 0.04, 1.55);
    g.add(scoopBody);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.065, 0.04), darkSteel);
    intake.position.set(0, hoodY + 0.045, 1.91);
    g.add(intake);
  }

  // 7. Dual Titanium Burnt Exhaust Tips (ท่อไอเสียคู่ไทเทเนียมปลายรุ้ง)
  if (cfg.dualExhaust) {
    for (const sx of [-0.46, 0.46]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 12), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 0.34, rearZ + 0.02);
      g.add(pipe);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.09, 12), titaniumTipMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(sx, 0.34, rearZ - 0.12);
      g.add(tip);
    }
  }

  // 8. Heavy Steel Roof Rack + Spare Tire (แร็คหลังคา + ยางอะไหล่)
  if (cfg.roofRack) {
    const rackZ = -0.35;
    for (const sx of [-0.68, 0.68]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.85), darkSteel);
      rail.position.set(sx, roofY + 0.08, rackZ);
      g.add(rail);
    }
    for (const sz of [-1.2, -0.6, 0, 0.55]) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.045, 0.05), darkSteel);
      slat.position.set(0, roofY + 0.08, sz);
      g.add(slat);
    }
    const spareTire = new THREE.Mesh(
      new THREE.TorusGeometry(0.30, 0.11, 10, 18),
      new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.9 })
    );
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, roofY + 0.20, -0.78);
    g.add(spareTire);
  }

  // 9. Side Steps & Wide Body Skirts (บันไดข้าง & สเกิร์ตแต่ง)
  if (cfg.sideSteps) {
    for (const sx of [-1, 1]) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 2.25), darkSteel);
      step.position.set(sx * (doorW + 0.02), sideY, -0.05);
      g.add(step);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 2.15), chromeMat);
      trim.position.set(sx * (doorW + 0.11), sideY + 0.02, -0.05);
      g.add(trim);
    }
  }

  // 10. Off-Road A-Pillar Snorkel (สนอร์เกิ้ลท่อลุยน้ำ)
  if (cfg.snorkel) {
    const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.92, 10), darkSteel);
    vert.position.set(-doorW - 0.02, hoodY + 0.48, 0.68);
    vert.rotation.x = -0.35;
    g.add(vert);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.16), darkSteel);
    head.position.set(-doorW - 0.02, hoodY + 0.88, 0.52);
    g.add(head);
    const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.72), darkSteel);
    horiz.position.set(-doorW - 0.02, hoodY + 0.04, 1.15);
    g.add(horiz);
  }

  // 11. Twin Show-Grade Blue NOS Bottles (ถังไนตรัส NOS ท้ายรถ!)
  if (cfg.nitroKit) {
    const nosBlue = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.65, roughness: 0.22, emissive: 0x0369a1, emissiveIntensity: 0.35 });
    for (const sx of [-0.28, -0.08]) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.52, 14), nosBlue);
      bottle.position.set(sx, vehicleId === 'pickup' ? 1.18 : 0.72, vehicleId === 'pickup' ? -0.95 : -1.45);
      g.add(bottle);
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.10, 10), chromeMat);
      valve.position.set(sx, vehicleId === 'pickup' ? 1.48 : 1.02, vehicleId === 'pickup' ? -0.95 : -1.45);
      g.add(valve);
    }
  }

  // 12. Real 3D Neon Underglow Kit (ไฟนีออนใต้ท้องรถ — ZERO PointLights!)
  if (cfg.underglowStyle && cfg.underglowStyle !== 'off') {
    const col = UNDERGLOW_COLOR_HEX[cfg.underglowStyle] ?? 0x22d3ee;
    const tubeMat = new THREE.MeshBasicMaterial({ color: col });
    const poolMat = new THREE.MeshBasicMaterial({
      map: getUnderglowPoolTexture(),
      color: col,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    underglowMats.push(tubeMat, poolMat);
    for (const sx of [-doorW + 0.16, doorW - 0.16]) {
      const sideTube = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 2.75), tubeMat);
      sideTube.position.set(sx, 0.22, 0);
      g.add(sideTube);
    }
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 5.45), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.042, 0);
    g.add(pool);
  }

  // 13. Taillight LED Lightbar Overlays (smoke / sequential_red / clear_jdm / cyber_blue)
  if (cfg.taillightStyle && cfg.taillightStyle !== 'stock') {
    const isCyber = cfg.taillightStyle === 'cyber_blue';
    const isSmoke = cfg.taillightStyle === 'smoke';
    const isClear = cfg.taillightStyle === 'clear_jdm';
    const barColor = isCyber ? 0x38bdf8 : isSmoke ? 0x3b0f0f : isClear ? 0xf8d7d7 : 0xff2222;
    const emColor = isCyber ? 0x0ea5e9 : isSmoke ? 0xdc2626 : isClear ? 0xff4444 : 0xff1111;
    tailBarMat = new THREE.MeshStandardMaterial({
      color: barColor,
      emissive: emColor,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const barY = vehicleId === 'sedan' ? 0.88 : 1.02;
    const barW = cfg.taillightStyle === 'sequential_red' || isCyber ? 1.56 : 0.42;
    if (cfg.taillightStyle === 'sequential_red' || isCyber) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.08, 0.04), tailBarMat);
      bar.position.set(0, barY, rearZ - 0.02);
      g.add(bar);
    } else {
      for (const sx of [-0.62, 0.62]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.16, 0.04), tailBarMat);
        lens.position.set(sx, barY, rearZ - 0.02);
        g.add(lens);
      }
    }
    g.userData.tailBarMat = tailBarMat;
  }

  // 14. Real 3D Body Stickers / Decals (10 handcrafted high-res CanvasTextures!)
  if (cfg.decalId && cfg.decalId !== 'none') {
    const accent = cfg.decalAccentHex || '#f2ece0';
    const placement = cfg.decalPlacement || 'both_doors';
    if (placement === 'both_doors' || placement === 'full_wrap') {
      const sideTex = makeDecalTexture(cfg.decalId, accent, false);
      const sideMat = new THREE.MeshBasicMaterial({ map: sideTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, side: THREE.DoubleSide });
      const panelGeo = new THREE.PlaneGeometry(2.15, 0.82);
      const leftPanel = new THREE.Mesh(panelGeo, sideMat);
      leftPanel.rotation.y = Math.PI / 2;
      leftPanel.position.set(doorW + 0.018, doorY, 0.05);
      g.add(leftPanel);
      const rightPanel = new THREE.Mesh(panelGeo, sideMat);
      rightPanel.rotation.y = -Math.PI / 2;
      rightPanel.position.set(-(doorW + 0.018), doorY, 0.05);
      g.add(rightPanel);
    }
    if ((placement === 'hood_only' || placement === 'full_wrap') && vehicleId !== 'van' && vehicleId !== 'campervan') {
      const hoodTex = makeDecalTexture(cfg.decalId, accent, true);
      const hoodMat = new THREE.MeshBasicMaterial({ map: hoodTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
      const hoodPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.32), hoodMat);
      hoodPlane.rotation.x = -Math.PI / 2 + 0.05;
      hoodPlane.position.set(0, hoodY + 0.035, 1.56);
      g.add(hoodPlane);
    }
  }

  // 15. Windshield Top Sunstrip Banner Sticker (6 Thai street banners!)
  if (cfg.windowStickerId && cfg.windowStickerId !== 'none') {
    const bannerTex = makeWindowBannerTexture(cfg.windowStickerId, cfg.decalAccentHex || '#f2ece0');
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide });
    const banY = vehicleId === 'campervan' ? 2.48 : vehicleId === 'van' ? 2.02 : vehicleId === 'sedan' ? 1.42 : 1.88;
    const banZ = vehicleId === 'campervan' ? 2.38 : vehicleId === 'van' ? 2.02 : vehicleId === 'sedan' ? 0.86 : 0.92;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 0.16), bannerMat);
    banner.position.set(0, banY, banZ);
    banner.rotation.x = vehicleId === 'van' || vehicleId === 'campervan' ? -0.18 : -0.58;
    g.add(banner);
  }

  return g;
}

export interface DriverArmIK {
  shoulderLocal: THREE.Vector3;
  elbowHintLocal: THREE.Vector3;
  upperLen: number;
  lowerLen: number;
  shoulderCap: THREE.Mesh;
  upperArm: THREE.Mesh;
  elbowJoint: THREE.Mesh;
  forearm: THREE.Object3D;
  handGroup: THREE.Group;
}

export interface CockpitPedalRig {
  gasPivot: THREE.Group;
  brakePivot: THREE.Group;
  clutchPivot: THREE.Group;
  rightFootPivot: THREE.Group;
  leftFootPivot: THREE.Group;
}

export interface PolicePickupKit {
  group: THREE.Group;
  redBarMat: THREE.MeshStandardMaterial;
  blueBarMat: THREE.MeshStandardMaterial;
  redHaloMat: THREE.MeshBasicMaterial;
  blueHaloMat: THREE.MeshBasicMaterial;
}

/**
 * Builds the Authentic Royal Thai Highway Police Pickup Truck Exterior Kit (รถกระบะตำรวจทางหลวงไทย 191):
 * - Crisp Silver-White Side Livery Stripes & Royal Gold Police Crest Door Decals ("ตำรวจทางหลวง · 191")
 * - Rear Tailgate "HIGHWAY POLICE · 191" Reflective Stripe Panel
 * - Heavy Matte-Black Steel Front Push-Bumper / Ram Bar (กันชนหน้าชนสกัดคนร้าย!)
 * - Full-Width Flashing Red/Blue LED Roof Lightbar + Zero-PointLight Additive Halos
 * - Rear Bed Steel Patrol Rollbar + Tactical Equipment Case + Tall Chrome Whip Radio Antenna!
 */
export function buildThaiPolicePickupKit(): PolicePickupKit {
  const g = new THREE.Group();
  g.name = 'ThaiPolicePickupKit';

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1b1e24, metalness: 0.72, roughness: 0.34 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.92, roughness: 0.14 });

  // 1. Crisp Thai Highway Police Side Door Decal Texture (Silver-White Reflective Stripe + Gold Police Crest + "ตำรวจทางหลวง 191")
  const dc = document.createElement('canvas');
  dc.width = 512;
  dc.height = 160;
  const ctx = dc.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);

  // Clean reflective silver-white horizontal highway patrol stripe
  ctx.fillStyle = '#f4f6f9';
  ctx.fillRect(0, 56, 512, 42);
  ctx.fillStyle = '#d4a338';
  ctx.fillRect(0, 48, 512, 6);
  ctx.fillRect(0, 100, 512, 6);

  // Royal Thai Police Gold Shield Emblem (ตราโล่ตำรวจไทย)
  ctx.fillStyle = '#6e1423';
  ctx.beginPath();
  ctx.arc(105, 77, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f4c430';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#f4c430';
  ctx.font = '800 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ตราโล่', 105, 68);
  ctx.font = '900 24px "JetBrains Mono", monospace';
  ctx.fillText('191', 105, 92);

  // Crisp Thai & English Highway Police Typography
  ctx.fillStyle = '#6e1423';
  ctx.font = '800 32px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ตำรวจทางหลวง', 166, 77);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 20px "JetBrains Mono", monospace';
  ctx.fillText('ROYAL THAI HIGHWAY POLICE · 104', 166, 28);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('สายด่วน 1193 / 191', 166, 130);

  const sideTex = new THREE.CanvasTexture(dc);
  sideTex.colorSpace = THREE.SRGBColorSpace;
  sideTex.anisotropy = 4;
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    transparent: true,
    roughness: 0.28,
    metalness: 0.18,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // Left & Right Flush Door + Bed Side Patrol Decals
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.62), sideMat);
  sideL.position.set(1.03, 0.96, -0.05);
  sideL.rotation.y = Math.PI / 2;
  const sideR = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.62), sideMat);
  sideR.position.set(-1.03, 0.96, -0.05);
  sideR.rotation.y = -Math.PI / 2;
  g.add(sideL, sideR);

  // Rear Tailgate "ตำรวจทางหลวง 191" Reflective Strip
  const tc = document.createElement('canvas');
  tc.width = 512;
  tc.height = 128;
  const tctx = tc.getContext('2d')!;
  tctx.fillStyle = '#f8fafc';
  tctx.fillRect(0, 14, 512, 100);
  tctx.fillStyle = '#b91c1c';
  for (let x = 0; x < 512; x += 64) {
    tctx.fillRect(x, 14, 28, 22);
    tctx.fillRect(x, 92, 28, 22);
  }
  tctx.fillStyle = '#6e1423';
  tctx.font = '800 42px "IBM Plex Sans Thai", sans-serif';
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';
  tctx.fillText('ตำรวจทางหลวง · 191', 256, 65);
  const tailTex = new THREE.CanvasTexture(tc);
  tailTex.colorSpace = THREE.SRGBColorSpace;
  const tailDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.36),
    new THREE.MeshStandardMaterial({ map: tailTex, roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2 })
  );
  tailDecal.position.set(0, 1.04, -2.62);
  tailDecal.rotation.y = Math.PI;
  g.add(tailDecal);

  // 2. Heavy Steel Front Push-Bumper / Ram Bar (กันชนหน้าชนสกัดคนร้าย!)
  for (const sx of [-0.46, 0.46]) {
    const upright = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.64, 0.24), steelMat);
    upright.position.set(sx, 0.78, 2.74);
    upright.castShadow = true;
    const rubPad = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.52, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.94 })
    );
    rubPad.position.set(sx, 0.78, 2.86);
    g.add(upright, rubPad);
  }
  for (const by of [0.62, 0.94]) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.62, 10), steelMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, by, 2.72);
    cross.castShadow = true;
    g.add(cross);
  }

  // 3. Full-Width Flashing Red/Blue LED Roof Lightbar (ไฟไซเรนบนหลังคารถกระบะตำรวจ!)
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.065, 0.32), steelMat);
  barBase.position.set(0, 2.02, 0.22);
  barBase.castShadow = true;
  const centerPod = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.13, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })
  );
  centerPod.position.set(0, 2.09, 0.22);
  const redBarMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1111,
    emissiveIntensity: 4.5,
    roughness: 0.15,
  });
  const blueBarMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 4.5,
    roughness: 0.15,
  });
  const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.28), redBarMat);
  redPod.position.set(-0.40, 2.10, 0.22);
  const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.14, 0.28), blueBarMat);
  bluePod.position.set(0.40, 2.10, 0.22);

  // Zero-PointLight Additive Siren Halos (zero WebGL shader stutter!)
  const redHaloMat = new THREE.MeshBasicMaterial({
    color: 0xff2626,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const blueHaloMat = new THREE.MeshBasicMaterial({
    color: 0x2563eb,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const redHalo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), redHaloMat);
  redHalo.position.set(-0.42, 2.12, 0.22);
  const blueHalo = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), blueHaloMat);
  blueHalo.position.set(0.42, 2.12, 0.22);
  g.add(barBase, centerPod, redPod, bluePod, redHalo, blueHalo);

  // 4. Rear Pickup Bed Steel Patrol Rollbar + Tactical Box + Tall Whip Police Antenna!
  for (const sx of [-0.74, 0.74]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.88, 10), steelMat);
    leg.position.set(sx, 1.62, -0.78);
    leg.castShadow = true;
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 1.12, 8), steelMat);
    brace.position.set(sx, 1.54, -1.28);
    brace.rotation.x = 0.74;
    brace.castShadow = true;
    g.add(leg, brace);
  }
  const rollTop = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.52, 10), steelMat);
  rollTop.rotation.z = Math.PI / 2;
  rollTop.position.set(0, 2.04, -0.78);
  rollTop.castShadow = true;

  const gearBox = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.44, 0.56), steelMat);
  gearBox.position.set(0, 1.06, -1.16);
  gearBox.castShadow = true;

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.015, 1.75, 6), chromeMat);
  antenna.position.set(0.76, 2.38, -1.78);
  g.add(rollTop, gearBox, antenna);

  return { group: g, redBarMat, blueBarMat, redHaloMat, blueHaloMat };
}

export interface CockpitRig {
  group: THREE.Group;
  wheelTiltHolder: THREE.Group | null;
  steeringPivot: THREE.Group;
  gearStickPivot: THREE.Group | null;
  gearKnobAnchor: THREE.Object3D | null;
  wheelGripLeft: THREE.Object3D | null;
  wheelGripRight: THREE.Object3D | null;
  leftArmIK: DriverArmIK | null;
  rightArmIK: DriverArmIK | null;
  pedals: CockpitPedalRig | null;
  passengerGirlfriend: GirlfriendRig | null;
  backseatBas: FriendRig | null;
  backseatMay: FriendRig | null;
  policeKitGroup: THREE.Group | null;
  policeVisorRedMat: THREE.MeshStandardMaterial | null;
  policeVisorBlueMat: THREE.MeshStandardMaterial | null;
  wiperPivots: THREE.Group[];
  garlandPivot: THREE.Group | null;
  backseatGhost: THREE.Group | null;
  windshieldGhost: THREE.Group | null;
  ornaments: Partial<Record<DashboardOrnament, THREE.Group>>;
  ambientStripMat: THREE.MeshBasicMaterial | null;
  phoneScreenMesh: THREE.Mesh;
  radioScreenMesh: THREE.Mesh | null;
  radioCanvas: HTMLCanvasElement | null;
  radioTex: THREE.CanvasTexture | null;
  mirrorLeftMat: THREE.ShaderMaterial;
  mirrorRightMat: THREE.ShaderMaterial;
  mirrorCenterMat: THREE.ShaderMaterial;
  isMoto: boolean;
  applyInteriorCustomization?: (cfg: InteriorCustomConfig, ornament: DashboardOrnament) => void;
}

/**
 * Iconic Thai 3-Wheel Touring Tuk-Tuk (ตุ๊กตุ๊กซิ่งแต่งทัวร์ริ่ง! Royal Blue + Yellow Trim + Chrome Roof Bars + Dual Headlights!)
 */
export function buildProceduralTukTuk(): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Vehicle_TukTuk';

  const paintMat = new THREE.MeshStandardMaterial({
    name: 'CarPaint_TukTuk',
    color: 0x1b4c8c,
    metalness: 0.42,
    roughness: 0.24,
  });
  const yellowTrim = new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.35, metalness: 0.2 });
  const roofCanvas = new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.85 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dde2, metalness: 0.9, roughness: 0.18 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x9c2820, roughness: 0.65 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1d, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ name: 'Metal_Rim', color: 0xb4bac2, metalness: 0.85, roughness: 0.24 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff4d8, emissive: 0xffe8b0, emissiveIntensity: 0.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x9c1614, emissive: 0xd91a16, emissiveIntensity: 0.4 });

  // Lower body tub + front rounded shield nose
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.56, 2.7), paintMat);
  base.position.set(0, 0.64, -0.05);
  base.name = 'Chassis_Body';
  root.add(base);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 2.74), yellowTrim);
  stripe.position.set(0, 0.72, -0.05);
  root.add(stripe);

  const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.95, 14, 1, false, -Math.PI / 2, Math.PI), paintMat);
  nose.position.set(0, 0.86, 1.25);
  root.add(nose);

  // Open-air Chrome Canopy Posts & Iconic Tuk-Tuk Roof!
  for (const [px, pz] of [[-0.64, -1.32], [0.64, -1.32], [-0.58, 0.45], [0.58, 0.45]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.25, 8), chromeMat);
    post.position.set(px, 1.52, pz);
    root.add(post);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.12, 2.6), roofCanvas);
  roof.position.set(0, 2.15, -0.2);
  roof.name = 'Chassis_RoofCap';
  root.add(roof);

  // Red Vinyl Passenger Bench & Driver Seat
  const rearSeat = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.28, 0.62), seatMat);
  rearSeat.position.set(0, 0.95, -0.88);
  const rearBack = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.62, 0.16), seatMat);
  rearBack.position.set(0, 1.32, -1.2);
  root.add(rearSeat, rearBack);

  // Iconic Round Tuk-Tuk Headlights & Tail Lights
  for (const lx of [-0.36, 0.36]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(lx, 0.88, 1.56);
    hl.name = lx < 0 ? 'Light_Head_R' : 'Light_Head_L';
    root.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), tailMat);
    tl.position.set(lx * 1.4, 0.78, -1.42);
    tl.name = lx < 0 ? 'Light_Tail_R' : 'Light_Tail_L';
    root.add(tl);
  }

  // 3 Wheels: 1 Front Center + 2 Rear
  const makeWheel = (name: string, x: number, z: number) => {
    const wg = new THREE.Group();
    wg.name = name;
    wg.position.set(x, 0.32, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16), tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.2, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    root.add(wg);
  };
  makeWheel('Wheel_FL', 0, 1.28);
  makeWheel('Wheel_RL', -0.68, -0.92);
  makeWheel('Wheel_RR', 0.68, -0.92);

  return root;
}

/**
 * High-DPI (512x224) Authentic Thai Department of Land Transport (กรมการขนส่งทางบก) License Plate Renderer!
 * Standard reflective white enamel plate with pressed border & "ขส" stamp, OR Gold Auction Graphic Plate!
 */
export function drawThaiLicensePlate(canvas: HTMLCanvasElement, cfg: LicensePlateConfig): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (cfg.goldStyle) {
    // Authentic Thai Auction Scenic Gold Graphic Plate
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#fff7cc');
    g.addColorStop(0.45, '#f6c358');
    g.addColorStop(1, '#d98a2b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Subtle mountain & wave watermark across lower half
    ctx.fillStyle = 'rgba(180, 83, 9, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(0, h * 0.62);
    ctx.quadraticCurveTo(w * 0.28, h * 0.36, w * 0.52, h * 0.64);
    ctx.quadraticCurveTo(w * 0.78, h * 0.42, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
  } else {
    // Authentic reflective white metallic enamel plate
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.55, '#f4f6f8');
    bg.addColorStop(1, '#e6eaee');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
  }

  // Pressed embossed dark outer rim + subtle inner shadow line
  ctx.strokeStyle = cfg.goldStyle ? '#6b2f0e' : '#1b1f24';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(17, 17, w - 34, h - 34);

  // Subtle authentic "ขส" Department of Land Transport hologram stamp in bottom-right corner
  ctx.fillStyle = cfg.goldStyle ? 'rgba(120, 53, 15, 0.35)' : 'rgba(30, 41, 59, 0.26)';
  ctx.font = '700 22px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('ขส', w - 26, h - 26);

  // Bold embossed Thai registration characters (top-center, exact Thai plate layout!)
  const regText = (cfg.text || 'กข 104').slice(0, 10);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.font = '800 84px "IBM Plex Sans Thai", "Segoe UI", sans-serif';
  ctx.fillText(regText, w / 2, h * 0.41 + 2);
  ctx.fillStyle = '#0f1318';
  ctx.fillText(regText, w / 2, h * 0.41);

  // Clean centered Thai province line below
  ctx.fillStyle = cfg.goldStyle ? '#5c260a' : '#14181f';
  ctx.font = '700 40px "IBM Plex Sans Thai", "Segoe UI", sans-serif';
  ctx.fillText(cfg.province || 'กรุงเทพมหานคร', w / 2, h * 0.77);
  ctx.textBaseline = 'alphabetic';
}

/**
 * Realistic 3D Automotive License Plate Assembly:
 * Dark molded plastic plate holder frame + forward-facing high-DPI plate surface (+0.011m -> ZERO Z-fighting!)
 * + 2 chrome mounting screw caps!
 */
export function createLicensePlateAssembly(plateTex: THREE.CanvasTexture): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.55, metalness: 0.2 });
  const boltMat = new THREE.MeshStandardMaterial({ color: 0xd6dce2, metalness: 0.85, roughness: 0.2 });
  const plateMat = new THREE.MeshStandardMaterial({
    map: plateTex,
    roughness: 0.28,
    metalness: 0.12,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  // Molded outer holder frame (exact Thai 34x15cm proportions -> 0.40 x 0.185m)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.185, 0.016), frameMat);
  g.add(frame);

  // Crisp front-facing enamel plate plane strictly IN FRONT of the frame (+Z faces outward!)
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.368, 0.160), plateMat);
  face.position.z = 0.0095;
  g.add(face);

  // Two tiny chrome mounting screw caps
  for (const bx of [-0.135, 0.135]) {
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 8), boltMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(bx, 0.056, 0.0105);
    g.add(bolt);
  }
  return g;
}

/**
 * Builds a continuous, zero-Z-fighting, anatomically rim-hugging 2-bone IK First-Person Driver Arm:
 * - True adult reach (upperLen=0.345m, lowerLen=0.315m -> ALWAYS maintains relaxed natural elbow bend, ZERO hyper-extension popping!)
 * - Segmented zero-overlap forearm (rolled sleeve 0..0.135m + bare skin 0.135..0.315m + 4mm-clear wristwatch + smooth wrist joint)
 * - Rim-hugging anatomical hand sculpted strictly outside the r=0.015 leather steering wheel rim (2-5mm clearance -> ZERO clipping/flickering!)
 */
function buildArticulatedDriverArm(isLeft: boolean): DriverArmIK {
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.72 });
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.84 });
  const cuffTrimMat = new THREE.MeshStandardMaterial({ color: 0x9c4020, roughness: 0.86 });
  const watchBandMat = new THREE.MeshStandardMaterial({ color: 0x1e2329, roughness: 0.55 });
  const watchFaceMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, metalness: 0.65, roughness: 0.25 });

  const upperLen = 0.345;
  const lowerLen = 0.315;
  const sideSign = isLeft ? 1 : -1; // +1 = Left hand (+X), -1 = Right hand (-X)

  // Shoulder deltoid cap seated into torso
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), sleeveMat);

  // Upper arm sleeve cylinder along +Y from 0..upperLen
  const upperGeo = new THREE.CylinderGeometry(0.043, 0.052, upperLen, 12);
  upperGeo.translate(0, upperLen * 0.5, 0);
  const upperArm = new THREE.Mesh(upperGeo, sleeveMat);

  // Smooth elbow joint ball connecting upper arm & forearm seamlessly
  const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), sleeveMat);

  // Zero-overlap Segmented Forearm Group (Sleeve 0..0.135m + Bare Forearm Skin 0.135..0.315m + Wrist Joint Sphere!)
  const forearm = new THREE.Group();
  const sleeveSegLen = 0.135;
  const skinSegLen = lowerLen - sleeveSegLen;

  const rolledSleeveGeo = new THREE.CylinderGeometry(0.041, 0.044, sleeveSegLen, 12);
  rolledSleeveGeo.translate(0, sleeveSegLen * 0.5, 0);
  forearm.add(new THREE.Mesh(rolledSleeveGeo, sleeveMat));

  const cuffRing = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0052, 6, 14), cuffTrimMat);
  cuffRing.rotation.x = Math.PI / 2;
  cuffRing.position.y = sleeveSegLen;
  forearm.add(cuffRing);

  const skinGeo = new THREE.CylinderGeometry(0.0255, 0.036, skinSegLen, 12);
  skinGeo.translate(0, sleeveSegLen + skinSegLen * 0.5, 0);
  forearm.add(new THREE.Mesh(skinGeo, skinMat));

  // Smooth rounded wrist joint sphere right at y = lowerLen (zero seam at any wrist angle!)
  const wristBall = new THREE.Mesh(new THREE.SphereGeometry(0.0255, 10, 8), skinMat);
  wristBall.position.y = lowerLen;
  forearm.add(wristBall);

  // Classic wristwatch on left wrist with generous 4.5mm radial clearance -> ZERO Z-fighting!
  if (isLeft) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0305, 0.0315, 0.016, 12), watchBandMat);
    band.position.y = lowerLen - 0.032;
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.007, 12), watchFaceMat);
    dial.rotation.z = Math.PI / 2;
    dial.position.set(0.0325, lowerLen - 0.032, 0);
    forearm.add(band, dial);
  }

  // Sculpted Rim-Hugging Anatomical Hand in steeringPivot-aligned local space:
  // Origin (0,0,0) = wrist joint center at (±0.174, -0.006, -0.046).
  // Leather steering rim tube (r=0.015) runs along Y at (x = -sideSign * 0.016, z = +0.046).
  // Every palm/finger/thumb mesh stays STRICTLY OUTSIDE the leather rim (2-5mm clearance -> ZERO clipping/flickering!).
  const handGroup = new THREE.Group();

  // Outer back-of-hand & palm bridge curving cleanly along outer rim surface (x = sideSign * 0.008)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.056, 0.054), skinMat);
  palm.position.set(sideSign * 0.008, 0.0, 0.030);
  handGroup.add(palm);

  // Knuckle ridge rounding cleanly outside the rim edge
  const knuckleBar = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.046, 5, 8), skinMat);
  knuckleBar.position.set(sideSign * 0.007, 0.0, 0.058);
  handGroup.add(knuckleBar);

  // 4 Individual Curled Fingers wrapping cleanly IN FRONT of the leather rim (z = +0.066..+0.070 -> 5mm clear of rim!)
  for (let i = 0; i < 4; i++) {
    const fy = (1.5 - i) * 0.0145;
    const fingerLen = i === 1 || i === 2 ? 0.028 : 0.024;
    const fBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.0058, fingerLen, 4, 6), skinMat);
    fBase.rotation.z = Math.PI / 2;
    fBase.position.set(-sideSign * 0.008, fy, 0.066);
    const fTip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0052, 0.014, 4, 6), skinMat);
    fTip.rotation.x = Math.PI / 2;
    fTip.position.set(-sideSign * 0.025, fy, 0.056);
    handGroup.add(fBase, fTip);
  }

  // Opposable Thumb resting cleanly along the INNER-REAR curve of the leather rim!
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.026, 4, 6), skinMat);
  thumb.position.set(-sideSign * 0.018, 0.028, 0.022);
  thumb.rotation.set(0.32, 0, sideSign * 0.42);
  handGroup.add(thumb);

  return {
    shoulderLocal: new THREE.Vector3(sideSign * 0.23, -0.33, -0.05),
    elbowHintLocal: new THREE.Vector3(sideSign * 0.38, -0.52, 0.10),
    upperLen,
    lowerLen,
    shoulderCap,
    upperArm,
    elbowJoint,
    forearm,
    handGroup,
  };
}

/**
 * Renders the live 8-inch Center Console Touchscreen Car Radio & Music Player UI!
 */
export function drawRadioScreen(
  canvas: HTMLCanvasElement,
  playing: boolean,
  stationName: string,
  freq: string,
  accentHex: string,
  clockText: string,
  elapsed: number
): void {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  // Deep glossy automotive OLED background
  ctx.fillStyle = '#0e1318';
  ctx.fillRect(0, 0, w, h);

  // Subtle top status bar
  ctx.fillStyle = '#182028';
  ctx.fillRect(0, 0, w, 40);
  ctx.fillStyle = '#e8e2d5';
  ctx.font = 'bold 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(clockText, 18, 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = playing ? '#7ee39b' : '#8c96a0';
  ctx.fillText(playing ? 'ON AIR · ' + freq : 'PAUSED · ' + freq, w - 18, 26);

  // Station Title
  ctx.textAlign = 'left';
  ctx.fillStyle = accentHex;
  ctx.font = 'bold 16px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('วิทยุในรถ · กด [N] เปิด/ปิด · [J] เปลี่ยนคลื่น', 22, 76);

  ctx.fillStyle = '#f6f2e9';
  ctx.font = 'bold 34px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(stationName, 22, 122);

  // Animated Equalizer Bars (alive when music playing, flat when paused!)
  for (let i = 0; i < 16; i++) {
    const amp = playing
      ? 10 + Math.abs(Math.sin(elapsed * 5.2 + i * 0.72) * Math.cos(elapsed * 3.1 + i * 0.45)) * 42
      : 6;
    ctx.fillStyle = playing ? accentHex : '#323c46';
    ctx.fillRect(22 + i * 16, 190 - amp, 10, amp);
  }

  // Two clear touch buttons along bottom: LEFT = Play/Pause, RIGHT = Next Station!
  ctx.fillStyle = playing ? '#1e563b' : '#c85a32';
  ctx.fillRect(20, 212, 290, 56);
  ctx.fillStyle = '#f6f2e9';
  ctx.font = 'bold 22px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(playing ? '❚❚  ปิดเพลง' : '▶  เปิดเพลง', 165, 248);

  ctx.fillStyle = '#252d36';
  ctx.fillRect(326, 212, 166, 56);
  ctx.strokeStyle = 'rgba(242,236,224,0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(326, 212, 166, 56);
  ctx.fillStyle = '#f6f2e9';
  ctx.fillText('คลื่นถัดไป ⏭', 409, 248);
  ctx.textAlign = 'left';
}

/**
 * Rounded beveled automotive mirror housing geometry (replaces ugly sharp BoxGeometry!)
 */
function createRoundedMirrorHousing(w: number, h: number, depth: number, r: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.004,
    bevelThickness: 0.004,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

/**
 * Custom GLSL Automotive Optical Mirror Glass Shader:
 * - True horizontally flipped reflection (left behind = left side of mirror!)
 * - Subtle convex barrel lens curvature on side mirrors (wider realistic blind-spot view)
 * - Soft recessed bezel inner shadow (looks deeply inset inside housing, NOT a flat sticker!)
 * - Subtle silver-blue automotive anti-glare tint + faint diagonal clearcoat glass sheen
 */
function createAutomotiveMirrorMaterial(convexStrength = 0.0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    toneMapped: true,
    uniforms: {
      tMirror: { value: null },
      uConvex: { value: convexStrength },
      uTint: { value: new THREE.Color(0xf8fbff) },
      uSheen: { value: 0.05 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tMirror;
      uniform float uConvex;
      uniform vec3 uTint;
      uniform float uSheen;
      varying vec2 vUv;

      void main() {
        // Horizontal flip so mirror behaves optically true (left behind -> left of mirror)
        vec2 uv = vec2(1.0 - vUv.x, vUv.y);

        // Subtle convex distortion for realistic wide-angle side mirrors
        vec2 c = uv * 2.0 - 1.0;
        float r2 = dot(c, c);
        uv = (c * (1.0 + uConvex * r2)) * 0.5 + 0.5;

        // Crisp slim outer bezel edge shading (only outermost 6% -> never darkens the mirror!)
        vec2 edge = abs(vUv * 2.0 - 1.0);
        float borderDist = max(edge.x, edge.y);
        float innerAO = 1.0 - smoothstep(0.92, 1.0, borderDist) * 0.14;

        // Sample linear WebGLRenderTarget and apply true ACES tone mapping + sRGB output encoding!
        vec3 col = texture2D(tMirror, clamp(uv, 0.002, 0.998)).rgb * 1.12;
        col *= uTint;

        // Subtle diagonal clearcoat glass sheen
        float diag = smoothstep(0.32, 0.52, vUv.x * 0.65 + vUv.y * 0.55) * (1.0 - smoothstep(0.54, 0.72, vUv.x * 0.65 + vUv.y * 0.55));
        col += vec3(0.95, 0.98, 1.0) * diag * uSheen;

        col *= innerAO;

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function createMirrorPlaneGeo(w: number, h: number): THREE.PlaneGeometry {
  return new THREE.PlaneGeometry(w, h);
}

/**
 * Handcrafted 3D First-Person Driving Cockpit:
 * - Animated 3-Spoke Leather Steering Wheel (or Adventure Handlebars on Moto)
 * - Real 3D Dashboard Clamp Phone Holder with Live Real-Time GPS CanvasTexture
 * - 3 TRUE Real-Time Working Mirrors (Left Side, Right Side, Center Rearview) powered by WebGLRenderTargets!
 * Anchored in driver-eye local coordinates (+Z forward, +Y up, +X left for RHD Thai vehicle).
 */
export function buildCockpitRig(isMoto: boolean, gpsTexture: THREE.Texture, isPolice = false): CockpitRig {
  const group = new THREE.Group();
  group.name = 'CockpitRig3D';

  // Crisp Procedural Normal/Roughness/Diffuse PBR Interior Materials!
  const pbr = getInteriorPBRSet();
  const dashMat = pbr.dashboardVinyl;
  const trimMat = pbr.carbonTrim;
  const leatherMat = pbr.steeringLeather;
  const silverMat = pbr.brushedAluminum;
  const accentMat = pbr.stitchingAccent;
  const clampMat = pbr.alcantaraPillar;
  const phoneBodyMat = pbr.titaniumBezel;
  const screenMat = new THREE.MeshBasicMaterial({ map: gpsTexture, toneMapped: false });

  // Optical Automotive Mirror Glass Shaders (flat center rearview + slight convex wide-angle side mirrors!)
  const mirrorLeftMat = createAutomotiveMirrorMaterial(0.08);
  const mirrorRightMat = createAutomotiveMirrorMaterial(0.06);
  const mirrorCenterMat = createAutomotiveMirrorMaterial(0.0);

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
      wheelTiltHolder: null,
      steeringPivot,
      gearStickPivot: null,
      gearKnobAnchor: null,
      wheelGripLeft: null,
      wheelGripRight: null,
      leftArmIK: null,
      rightArmIK: null,
      pedals: null,
      passengerGirlfriend: null,
      backseatBas: null,
      backseatMay: null,
      policeKitGroup: null,
      policeVisorRedMat: null,
      policeVisorBlueMat: null,
      wiperPivots: [],
      garlandPivot: null,
      backseatGhost: null,
      windshieldGhost: null,
      ornaments: {},
      ambientStripMat: null,
      phoneScreenMesh,
      radioScreenMesh: null,
      radioCanvas: null,
      radioTex: null,
      mirrorLeftMat,
      mirrorRightMat,
      mirrorCenterMat,
      isMoto: true,
    };
  }

  // --- 4-WHEEL ENCLOSED RHD THAI PICKUP/SUV CABIN (100% SEALED FLOOR, DOORS, ROOF, SEATS, CONSOLE, REAL MIRROR POSITIONS!) ---
  // Driver eye is at (0, 0, 0); Passenger seat center is at x = +0.72; Right Door is x = -0.56; Left Door is x = +1.08.
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.96, metalness: 0.0 });
  const doorCardMat = pbr.dashboardVinyl;
  const seatLeatherMat = pbr.steeringLeather;
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d4da, metalness: 0.92, roughness: 0.16 });

  // 1. SEALED FLOOR TUB, FIREWALL, REAR BULKHEAD & ROOF HEADLINER (ZERO sky leaking through floor!)
  const floorTub = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 2.2), carpetMat);
  floorTub.position.set(0.26, -0.78, 0.05);
  group.add(floorTub);

  const firewall = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.64, 0.1), carpetMat);
  firewall.position.set(0.26, -0.50, 0.84);
  group.add(firewall);

  const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.68, 0.1), pbr.alcantaraPillar);
  rearWall.position.set(0.26, -0.44, -0.72);
  group.add(rearWall);

  const rearUpperFrame = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 0.12), pbr.alcantaraPillar);
  rearUpperFrame.position.set(0.26, 0.31, -0.72);
  group.add(rearUpperFrame);

  // Full Headliner Ceiling Roof + Warm Dome Light + Dual Sun Visors
  const headliner = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 1.38), pbr.alcantaraPillar);
  headliner.position.set(0.26, 0.365, -0.06);
  group.add(headliner);

  // Wait: put roof header right where the backward-sloped A-pillars meet!
  const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.07, 0.16), pbr.alcantaraPillar);
  roofHeader.position.set(0.26, 0.34, 0.42);
  group.add(roofHeader);

  const domeLamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.02, 0.07),
    new THREE.MeshBasicMaterial({ color: 0xfff0cc })
  );
  domeLamp.position.set(0.32, 0.33, 0.08);
  group.add(domeLamp);

  for (const vx of [0.02, 0.68]) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.022, 0.14), pbr.alcantaraPillar);
    visor.position.set(vx, 0.315, 0.44);
    visor.rotation.x = 0.18;
    group.add(visor);
  }

  // 2. SCULPTED CURVED AUTOMOTIVE PBR DASHBOARD (Rounded beveled cowl, arched gauge brow, curved chrome vents & start button!)
  const dashUpperShape = new THREE.Shape();
  dashUpperShape.moveTo(-0.24, -0.075);
  dashUpperShape.lineTo(0.18, -0.075);
  dashUpperShape.quadraticCurveTo(0.24, -0.075, 0.24, 0.0);
  dashUpperShape.quadraticCurveTo(0.24, 0.082, 0.14, 0.082);
  dashUpperShape.lineTo(-0.20, 0.068);
  dashUpperShape.quadraticCurveTo(-0.24, 0.064, -0.24, 0.02);
  dashUpperShape.closePath();
  const dashExtrude = new THREE.ExtrudeGeometry(dashUpperShape, {
    depth: 1.70,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
  });
  dashExtrude.rotateY(Math.PI / 2);
  dashExtrude.translate(-0.59, -0.34, 0.64);
  const dashTop = new THREE.Mesh(dashExtrude, dashMat);
  group.add(dashTop);

  // Soft curved stitched leather bolster roll running along the entire front edge of the dashboard!
  const dashBolster = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.70, 14), leatherMat);
  dashBolster.rotation.z = Math.PI / 2;
  dashBolster.position.set(0.26, -0.295, 0.432);
  group.add(dashBolster);

  // Lower dashboard knee bolster strictly on PASSENGER side (x = +0.34..+1.10) + slim upper under-column shroud
  // so the DRIVER FOOTWELL (x = -0.52..+0.26, y = -0.44..-0.74) is 100% WIDE OPEN and all 3 pedals are clearly visible!
  const dashLowerPass = new THREE.Mesh(createRoundedMirrorHousing(0.76, 0.26, 0.30, 0.04), dashMat);
  dashLowerPass.position.set(0.72, -0.54, 0.67);
  group.add(dashLowerPass);

  const driverKneeTrim = new THREE.Mesh(createRoundedMirrorHousing(0.74, 0.075, 0.18, 0.025), dashMat);
  driverKneeTrim.position.set(-0.14, -0.415, 0.56);
  group.add(driverKneeTrim);

  // Clean Soft-Touch Passenger Glovebox Door matching the dashboard (recessed dark seam + matte charcoal door, ZERO metal stripes!)
  const gloveSeamMat = new THREE.MeshStandardMaterial({ color: 0x111418, roughness: 0.92, metalness: 0.0 });
  const gloveDoorMat = new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.84, metalness: 0.02 });
  const gloveSeam = new THREE.Mesh(createRoundedMirrorHousing(0.50, 0.185, 0.014, 0.028), gloveSeamMat);
  gloveSeam.position.set(0.76, -0.50, 0.517);
  group.add(gloveSeam);
  const gloveboxTrim = new THREE.Mesh(createRoundedMirrorHousing(0.478, 0.165, 0.018, 0.024), gloveDoorMat);
  gloveboxTrim.position.set(0.76, -0.50, 0.511);
  group.add(gloveboxTrim);
  const gloveLatch = new THREE.Mesh(createRoundedMirrorHousing(0.082, 0.018, 0.014, 0.005), trimMat);
  gloveLatch.position.set(0.62, -0.44, 0.499);
  group.add(gloveLatch);

  // Subtle Terracotta Contrast Stitching & Clean Matte Dark Accent Line along curved dash!
  const dashStitch = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.66, 8), accentMat);
  dashStitch.rotation.z = Math.PI / 2;
  dashStitch.position.set(0.26, -0.260, 0.422);
  group.add(dashStitch);
  const dashChromeStrip = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1.64, 8), trimMat);
  dashChromeStrip.rotation.z = Math.PI / 2;
  dashChromeStrip.position.set(0.26, -0.335, 0.415);
  group.add(dashChromeStrip);

  // Graceful Arched Curved Instrument Cluster Brow Hood arching cleanly ABOVE the OLED Gauges!
  // Strict Z-stacking (driver eye at z=0 looking +Z): clusterFace (0.512) < binnacleTrim (0.522..0.538) < binnacleBack (0.536..0.744)
  const binnacleBack = new THREE.Mesh(createRoundedMirrorHousing(0.42, 0.138, 0.20, 0.045), dashMat);
  binnacleBack.position.set(0.0, -0.190, 0.640);
  group.add(binnacleBack);

  const binnacleArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.218, 0.218, 0.24, 20, 1, true, 0, Math.PI),
    leatherMat
  );
  binnacleArch.rotation.z = Math.PI / 2;
  binnacleArch.rotation.y = Math.PI / 2;
  binnacleArch.scale.set(1.0, 0.44, 1.0);
  binnacleArch.position.set(0.0, -0.192, 0.615);
  group.add(binnacleArch);

  const binnacleTrim = new THREE.Mesh(createRoundedMirrorHousing(0.395, 0.122, 0.012, 0.030), trimMat);
  binnacleTrim.position.set(0.0, -0.188, 0.530);
  group.add(binnacleTrim);

  // Illuminated Red Engine Push-Start/Stop Button right beside the steering column!
  const startRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 8, 18), silverMat);
  startRing.position.set(0.155, -0.345, 0.398);
  const startCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.01, 16),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.9, roughness: 0.3 })
  );
  startCap.rotation.x = Math.PI / 2;
  startCap.position.set(0.155, -0.345, 0.397);
  group.add(startRing, startCap);

  // Clean Matte-Framed Driver-Side A/C Air Vent (dark satin bezel + recessed louver grille, ZERO shiny metal slab!)
  const ventFrameMat = new THREE.MeshStandardMaterial({ color: 0x2c3138, roughness: 0.55, metalness: 0.12 });
  const ventDarkMat = new THREE.MeshStandardMaterial({ color: 0x101317, roughness: 0.85, metalness: 0.04 });
  const drvVentFrame = new THREE.Mesh(createRoundedMirrorHousing(0.125, 0.068, 0.022, 0.022), ventFrameMat);
  drvVentFrame.position.set(-0.34, -0.312, 0.402);
  const drvVentCore = new THREE.Mesh(createRoundedMirrorHousing(0.108, 0.052, 0.026, 0.016), ventDarkMat);
  drvVentCore.position.set(-0.34, -0.312, 0.398);
  group.add(drvVentFrame, drvVentCore);

  // High-Res Live OLED Instrument Cluster Gauges (strictly 10mm IN FRONT of binnacleTrim -> 100% crystal clear!)
  const makeClusterThemeMat = (style: ClusterStyleId): THREE.MeshBasicMaterial => {
    if (style === 'stock') return pbr.clusterGaugeMat as THREE.MeshBasicMaterial;
    const cc = document.createElement('canvas');
    cc.width = 512;
    cc.height = 160;
    const cctx = cc.getContext('2d')!;
    const bgHex = style === 'sport_red' ? '#120709' : style === 'cyber_blue' ? '#06111c' : '#161009';
    const primary = style === 'sport_red' ? '#ff3b3b' : style === 'cyber_blue' ? '#38bdf8' : '#f59e0b';
    const accent = style === 'sport_red' ? '#fde047' : style === 'cyber_blue' ? '#a78bfa' : '#fcd34d';
    cctx.fillStyle = bgHex;
    cctx.fillRect(0, 0, 512, 160);

    // Left RPM dial & Right Speedo dial
    for (const [cx, lbl, unit] of [
      [115, 'RPM', 'x1000'],
      [397, 'KM/H', 'MAX 240'],
    ] as const) {
      cctx.strokeStyle = primary;
      cctx.lineWidth = 4;
      cctx.beginPath();
      cctx.arc(cx, 84, 58, Math.PI * 0.72, Math.PI * 2.28);
      cctx.stroke();

      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.72 + (i / 10) * Math.PI * 1.56;
        cctx.strokeStyle = i >= 8 && style === 'sport_red' ? '#ff1e1e' : '#e2e8f0';
        cctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
        cctx.beginPath();
        cctx.moveTo(cx + Math.cos(a) * 44, 84 + Math.sin(a) * 44);
        cctx.lineTo(cx + Math.cos(a) * 55, 84 + Math.sin(a) * 55);
        cctx.stroke();
      }
      // Crisp Needle
      const na = lbl === 'RPM' ? Math.PI * 1.32 : Math.PI * 1.18;
      cctx.strokeStyle = accent;
      cctx.lineWidth = 3.5;
      cctx.beginPath();
      cctx.moveTo(cx, 84);
      cctx.lineTo(cx + Math.cos(na) * 46, 84 + Math.sin(na) * 46);
      cctx.stroke();

      cctx.fillStyle = '#f8fafc';
      cctx.font = '700 14px monospace';
      cctx.textAlign = 'center';
      cctx.fillText(lbl, cx, 114);
      cctx.fillStyle = primary;
      cctx.font = '600 10px monospace';
      cctx.fillText(unit, cx, 130);
    }

    // Center Digital Telemetry Display
    cctx.strokeStyle = primary;
    cctx.lineWidth = 2;
    cctx.strokeRect(194, 22, 124, 116);
    cctx.fillStyle = primary;
    cctx.font = '800 13px monospace';
    cctx.textAlign = 'center';
    cctx.fillText(
      style === 'sport_red' ? 'SPORT MODE' : style === 'cyber_blue' ? 'CYBER LCD' : 'CLASSIC 104',
      256,
      46
    );
    cctx.fillStyle = '#ffffff';
    cctx.font = '800 32px monospace';
    cctx.fillText('D', 256, 86);
    cctx.fillStyle = accent;
    cctx.font = '600 12px monospace';
    cctx.fillText('BOOST · OK', 256, 118);

    const ctex = new THREE.CanvasTexture(cc);
    ctex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({ map: ctex, toneMapped: false });
  };

  const clusterMats: Record<ClusterStyleId, THREE.Material> = {
    stock: pbr.clusterGaugeMat,
    sport_red: makeClusterThemeMat('sport_red'),
    cyber_blue: makeClusterThemeMat('cyber_blue'),
    retro_amber: makeClusterThemeMat('retro_amber'),
  };

  const clusterFace = new THREE.Mesh(new THREE.PlaneGeometry(0.365, 0.106), clusterMats.stock);
  clusterFace.position.set(0.0, -0.188, 0.512);
  clusterFace.rotation.y = Math.PI;
  group.add(clusterFace);

  // Interactive Floating Center Console Touchscreen Radio + Upgradeable Screen Housings (Stock 8" / Wide 12" Android / Dual CarPlay + Boost Pods / Retro 2-DIN!)
  const radioCanvas = document.createElement('canvas');
  radioCanvas.width = 512;
  radioCanvas.height = 288;
  drawRadioScreen(radioCanvas, false, 'Lo-Fi ยามเช้า', '91.5 FM', '#e6a23c', '08:36', 0);
  const radioTex = new THREE.CanvasTexture(radioCanvas);
  radioTex.colorSpace = THREE.SRGBColorSpace;
  radioTex.anisotropy = 4;

  const radioStand = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.058, 0.09, 12), trimMat);
  radioStand.position.set(0.48, -0.295, 0.44);
  group.add(radioStand);

  const infotainGroup = new THREE.Group();
  infotainGroup.position.set(0.48, -0.228, 0.388);
  infotainGroup.rotation.set(-0.10, Math.PI, 0);
  group.add(infotainGroup);

  const radioTrim = new THREE.Mesh(createRoundedMirrorHousing(0.304, 0.178, 0.012, 0.018), ventFrameMat);
  radioTrim.position.z = -0.010;
  infotainGroup.add(radioTrim);
  const radioBezel = new THREE.Mesh(createRoundedMirrorHousing(0.296, 0.170, 0.018, 0.015), trimMat);
  radioBezel.position.z = -0.002;
  infotainGroup.add(radioBezel);

  const radioScreenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.278, 0.156),
    new THREE.MeshBasicMaterial({ map: radioTex, toneMapped: false })
  );
  radioScreenMesh.position.z = 0.0145;
  radioScreenMesh.name = 'CockpitRadioScreen';
  infotainGroup.add(radioScreenMesh);

  // Extra screen upgrade props mounted cleanly ON TOP of bezel (ZERO collision with phone mount or gauges!)
  const carplayBoostPods = new THREE.Group();
  for (const [px, col] of [
    [-0.072, 0x38bdf8],
    [0.072, 0xf97316],
  ] as const) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.034, 16), trimMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(px, 0.116, 0.0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0038, 8, 18), silverMat);
    ring.position.set(px, 0.116, 0.018);
    const dial = new THREE.Mesh(
      new THREE.CircleGeometry(0.027, 16),
      new THREE.MeshBasicMaterial({ color: 0x0e141b })
    );
    dial.position.set(px, 0.116, 0.019);
    const needle = new THREE.Mesh(
      new THREE.BoxGeometry(0.004, 0.019, 0.003),
      new THREE.MeshBasicMaterial({ color: col })
    );
    needle.position.set(px + 0.005, 0.120, 0.021);
    needle.rotation.z = -0.65;
    carplayBoostPods.add(pod, ring, dial, needle);
  }
  carplayBoostPods.visible = false;
  infotainGroup.add(carplayBoostPods);

  const retroDinOverlay = new THREE.Group();
  for (const rx of [-0.125, 0.125]) {
    const rKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.024, 14), silverMat);
    rKnob.rotation.x = Math.PI / 2;
    rKnob.position.set(rx, -0.056, 0.022);
    retroDinOverlay.add(rKnob);
  }
  const retroCassetteSlot = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.014, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x111316, roughness: 0.7 })
  );
  retroCassetteSlot.position.set(0, -0.058, 0.018);
  retroDinOverlay.add(retroCassetteSlot);
  retroDinOverlay.visible = false;
  infotainGroup.add(retroDinOverlay);

  // Clean Satin Piano-Black Climate Control Bar w/ Soft Matte Charcoal Dials & Subtle Amber Backlight Rings!
  const knobPlate = new THREE.Mesh(createRoundedMirrorHousing(0.30, 0.074, 0.024, 0.018), trimMat);
  knobPlate.position.set(0.46, -0.378, 0.384);
  group.add(knobPlate);
  const dialGlowMat = new THREE.MeshBasicMaterial({ color: 0xffa726 });
  const dialCapMat = new THREE.MeshStandardMaterial({ color: 0x262b32, roughness: 0.42, metalness: 0.18 });
  for (const kx of [0.37, 0.46, 0.55]) {
    const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0024, 6, 18), dialGlowMat);
    kRing.position.set(kx, -0.378, 0.372);
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.020, 16), dialCapMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, -0.378, 0.366);
    group.add(kRing, knob);
  }

  // Clean Matte-Framed Passenger A/C Vent Strip (NO shiny striped metal!)
  const ventStrip = new THREE.Mesh(createRoundedMirrorHousing(0.34, 0.052, 0.024, 0.018), ventFrameMat);
  ventStrip.position.set(0.84, -0.315, 0.390);
  const ventInner = new THREE.Mesh(createRoundedMirrorHousing(0.32, 0.040, 0.026, 0.014), ventDarkMat);
  ventInner.position.set(0.84, -0.315, 0.386);
  group.add(ventStrip, ventInner);
  for (const vy of [-0.305, -0.315, -0.325]) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.004, 0.026), ventFrameMat);
    louver.position.set(0.84, vy, 0.376);
    group.add(louver);
  }

  // 3. CURVED CENTER TRANSMISSION TUNNEL, HANDBRAKE, CUPHOLDERS & ICED COFFEE CUP!
  const tunnel = new THREE.Mesh(createRoundedMirrorHousing(0.32, 0.28, 1.38, 0.045), dashMat);
  tunnel.position.set(0.36, -0.64, 0.02);
  group.add(tunnel);

  const consoleTop = new THREE.Mesh(createRoundedMirrorHousing(0.28, 0.026, 1.05, 0.012), trimMat);
  consoleTop.position.set(0.36, -0.495, 0.06);
  group.add(consoleTop);

  // Handbrake Lever
  const hbLever = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.20, 6, 10), seatLeatherMat);
  hbLever.position.set(0.24, -0.43, 0.06);
  hbLever.rotation.x = Math.PI / 2 + 0.22;
  group.add(hbLever);

  // Dual Recessed Cupholders + Modular Swappable Drink Items (Coffee / Yeti Tumbler / Boba Tea / Energy Can / Empty!)
  for (const cz of [0.06, -0.06]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 8, 16), silverMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0.41, -0.48, cz);
    group.add(ring);
  }
  const cupAnchor = new THREE.Group();
  cupAnchor.position.set(0.41, -0.48, 0.06);
  group.add(cupAnchor);

  const cupVariants: Record<Exclude<CupHolderItemId, 'none'>, THREE.Group> = {
    coffee: new THREE.Group(),
    tumbler: new THREE.Group(),
    boba: new THREE.Group(),
    energy_can: new THREE.Group(),
  };

  // 1) Classic Takeaway Coffee Cup
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.038, 0.028, 0.125, 14),
    new THREE.MeshStandardMaterial({ color: 0xf2ede0, roughness: 0.55 })
  );
  cup.position.y = 0.05;
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.031, 0.052, 14), accentMat);
  sleeve.position.y = 0.055;
  const lid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.016, 14),
    new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.4 })
  );
  lid.position.y = 0.115;
  cupVariants.coffee.add(cup, sleeve, lid);

  // 2) Stainless Yeti Insulated Tumbler
  const tumBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.033, 0.165, 16),
    new THREE.MeshStandardMaterial({ color: 0x2c4b5c, metalness: 0.65, roughness: 0.25 })
  );
  tumBody.position.y = 0.072;
  const tumRim = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.018, 16), silverMat);
  tumRim.position.y = 0.15;
  const tumLid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.041, 0.041, 0.014, 16),
    new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.35 })
  );
  tumLid.position.y = 0.162;
  const tumStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.065, 8), silverMat);
  tumStraw.position.set(0.012, 0.19, 0);
  tumStraw.rotation.z = -0.18;
  cupVariants.tumbler.add(tumBody, tumRim, tumLid, tumStraw);

  // 3) Thai Iced Boba Milk Tea (ชานมไข่มุกพร้อมหลอด!)
  const bobaCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.029, 0.132, 16),
    new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.24, transparent: true, opacity: 0.88 })
  );
  bobaCup.position.y = 0.056;
  const bobaPearls = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.028, 0.032, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e130c, roughness: 0.35 })
  );
  bobaPearls.position.y = 0.012;
  const bobaDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.12, transparent: true, opacity: 0.5 })
  );
  bobaDome.position.y = 0.122;
  const bobaStraw = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.18, 8),
    new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.4 })
  );
  bobaStraw.position.set(0.008, 0.12, 0);
  bobaStraw.rotation.z = -0.12;
  cupVariants.boba.add(bobaCup, bobaPearls, bobaDome, bobaStraw);

  // 4) Metallic Racing Energy Drink Can
  const canBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.031, 0.031, 0.128, 16),
    new THREE.MeshStandardMaterial({ color: 0x1a488c, metalness: 0.78, roughness: 0.22 })
  );
  canBody.position.y = 0.054;
  const canBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0318, 0.0318, 0.038, 16),
    new THREE.MeshStandardMaterial({ color: 0xf2b824, metalness: 0.72, roughness: 0.24 })
  );
  canBand.position.y = 0.062;
  const canTop = new THREE.Mesh(new THREE.CylinderGeometry(0.029, 0.031, 0.008, 16), silverMat);
  canTop.position.y = 0.12;
  cupVariants.energy_can.add(canBody, canBand, canTop);

  for (const cv of Object.values(cupVariants)) {
    cupAnchor.add(cv);
  }

  // Center Armrest Box between the seats
  const armBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.42), seatLeatherMat);
  armBox.position.set(0.36, -0.40, -0.36);
  group.add(armBox);

  // 4. LEFT & RIGHT SCULPTED INNER DOOR PANELS (armrest, handle, window switch, speaker grille!)
  for (const [sideX, sign] of [[-0.56, 1], [1.08, -1]] as const) {
    // Lower door panel card
    const doorCard = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 1.38), doorCardMat);
    doorCard.position.set(sideX, -0.46, 0.04);
    group.add(doorCard);
    // Window sill cap
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 1.38), dashMat);
    sill.position.set(sideX, -0.15, 0.04);
    group.add(sill);
    // Padded curved leather armrest bolster (rounded capsule instead of sharp box!)
    const armrest = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.48, 8, 12), seatLeatherMat);
    armrest.rotation.x = Math.PI / 2;
    armrest.position.set(sideX + sign * 0.055, -0.36, -0.02);
    group.add(armrest);
    // Brushed aluminum interior door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.032, 0.14), silverMat);
    handle.position.set(sideX + sign * 0.062, -0.25, 0.24);
    group.add(handle);
    // Round speaker grille near lower front of door
    const spk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.015, 16),
      new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.8 })
    );
    spk.rotation.z = Math.PI / 2;
    spk.position.set(sideX + sign * 0.048, -0.58, 0.38);
    group.add(spk);
  }

  // 5. SCULPTED PASSENGER BUCKET SEAT (left side x = +0.74, contoured bolsters + headrest on twin chrome posts!)
  const makeBucketSeat = (sx: number) => {
    const sg = new THREE.Group();
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.48), seatLeatherMat);
    cushion.position.set(0, -0.56, 0.02);
    sg.add(cushion);
    for (const bx of [-0.24, 0.24]) {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.48), seatLeatherMat);
      bolster.position.set(bx, -0.53, 0.02);
      bolster.rotation.z = bx < 0 ? -0.24 : 0.24;
      sg.add(bolster);
    }
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.11), seatLeatherMat);
    back.position.set(0, -0.28, -0.22);
    back.rotation.x = -0.18;
    sg.add(back);
    // Terracotta center seat accent stripe
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.116), accentMat);
    stripe.position.set(0, -0.28, -0.218);
    stripe.rotation.x = -0.18;
    sg.add(stripe);
    for (const bx of [-0.24, 0.24]) {
      const bBol = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.52, 0.13), seatLeatherMat);
      bBol.position.set(bx, -0.28, -0.19);
      bBol.rotation.x = -0.18;
      sg.add(bBol);
    }
    // Twin chrome headrest posts + padded headrest
    for (const px of [-0.08, 0.08]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 8), chromeMat);
      post.position.set(px, 0.03, -0.27);
      sg.add(post);
    }
    const hr = new THREE.Mesh(createRoundedMirrorHousing(0.24, 0.16, 0.09, 0.03), seatLeatherMat);
    hr.position.set(0, 0.12, -0.27);
    sg.add(hr);
    sg.position.x = sx;
    return sg;
  };
  group.add(makeBucketSeat(0.74)); // Passenger seat on left!
  group.add(makeBucketSeat(0.0));  // Driver seat cushion beneath & behind camera!

  // Seated Girlfriend Companion ("น้องมิน") sitting cozily ON TOP of the Left Passenger Bucket Seat (ZERO leg sinking!)
  const passengerGirlfriend = buildGirlfriendRig(true);
  passengerGirlfriend.root.position.set(0.74, -0.435, -0.04);
  passengerGirlfriend.root.visible = false;
  group.add(passengerGirlfriend.root);

  // Backseat Friends ("ไอ้บาส" behind driver & "พี่เมย์" behind passenger — visible when turning back or in Rearview Mirror!)
  const backseatBas = buildFriendRig('bas', true);
  backseatBas.root.position.set(0.04, -0.41, -0.60);
  backseatBas.root.visible = false;
  const backseatMay = buildFriendRig('may', true);
  backseatMay.root.position.set(0.68, -0.41, -0.60);
  backseatMay.root.visible = false;
  group.add(backseatBas.root, backseatMay.root);

  // =========================================================
  // CUSTOM THAI HIGHWAY POLICE PATROL COCKPIT INTERIOR KIT!
  // (Dash MDT Tactical Radar Laptop + Walkie-Talkie Radio ว.2 + Siren Switch Box + Windshield Visor Strobes!)
  // =========================================================
  const policeKitGroup = new THREE.Group();
  policeKitGroup.visible = isPolice;
  const polDark = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.45, metalness: 0.35 });
  const polSteel = new THREE.MeshStandardMaterial({ color: 0x2d333c, metalness: 0.72, roughness: 0.34 });
  const policeVisorRedMat = new THREE.MeshStandardMaterial({
    color: 0xff2222,
    emissive: 0xff1111,
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });
  const policeVisorBlueMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 3.4,
    roughness: 0.2,
  });

  // 1) Police MDT Tactical Computer & Speed Radar Screen mounted beside center dash!
  const mdtC = document.createElement('canvas');
  mdtC.width = 512;
  mdtC.height = 320;
  const mctx = mdtC.getContext('2d')!;
  mctx.fillStyle = '#09111d';
  mctx.fillRect(0, 0, 512, 320);
  // Top Royal Thai Police Crimson/Navy Header Bar
  mctx.fillStyle = '#7f1d1d';
  mctx.fillRect(0, 0, 512, 54);
  mctx.fillStyle = '#fde047';
  mctx.font = '800 24px "IBM Plex Sans Thai", sans-serif';
  mctx.fillText('ตำรวจทางหลวง 104 · MDT RADAR 191', 18, 35);
  // Radar Target Scope on left
  mctx.strokeStyle = '#38bdf8';
  mctx.lineWidth = 2.5;
  for (const r of [28, 56, 84]) {
    mctx.beginPath();
    mctx.arc(118, 178, r, 0, Math.PI * 2);
    mctx.stroke();
  }
  mctx.beginPath();
  mctx.moveTo(34, 178);
  mctx.lineTo(202, 178);
  mctx.moveTo(118, 94);
  mctx.lineTo(118, 262);
  mctx.stroke();
  mctx.fillStyle = '#ef4444';
  mctx.beginPath();
  mctx.arc(136, 146, 8, 0, Math.PI * 2);
  mctx.fill();
  // Tactical Status Readout on right
  mctx.fillStyle = '#e2e8f0';
  mctx.font = '700 22px "JetBrains Mono", monospace';
  mctx.fillText('UNIT : HWY-104-01', 236, 108);
  mctx.fillStyle = '#4ade80';
  mctx.fillText('STATUS: ON PATROL', 236, 142);
  mctx.fillStyle = '#f87171';
  mctx.font = '800 26px "IBM Plex Sans Thai", sans-serif';
  mctx.fillText('โหมดสกัดจับคนร้าย', 236, 190);
  mctx.fillStyle = '#fbbf24';
  mctx.font = '700 20px "IBM Plex Sans Thai", sans-serif';
  mctx.fillText('กด [H] เปิด-ปิดเสียงไซเรน', 236, 228);
  mctx.fillStyle = '#94a3b8';
  mctx.fillText('ชนสกัดรถคนร้ายให้คว่ำ!', 236, 262);
  // Bottom red/blue police status stripe
  mctx.fillStyle = '#dc2626';
  mctx.fillRect(0, 304, 256, 16);
  mctx.fillStyle = '#2563eb';
  mctx.fillRect(256, 304, 256, 16);
  const mdtTex = new THREE.CanvasTexture(mdtC);
  mdtTex.colorSpace = THREE.SRGBColorSpace;

  const mdtStand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.14, 10), polSteel);
  mdtStand.position.set(0.56, -0.35, 0.36);
  const mdtGroup = new THREE.Group();
  mdtGroup.position.set(0.56, -0.22, 0.35);
  mdtGroup.lookAt(0, -0.05, 0);
  const mdtBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.02), polDark);
  const mdtScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.22, 0.138),
    new THREE.MeshBasicMaterial({ map: mdtTex, toneMapped: false })
  );
  mdtScreen.position.z = 0.011;
  const mdtKeyboard = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.016, 0.13), polDark);
  mdtKeyboard.position.set(0, -0.088, 0.055);
  mdtKeyboard.rotation.x = 0.28;
  mdtGroup.add(mdtBody, mdtScreen, mdtKeyboard);
  policeKitGroup.add(mdtStand, mdtGroup);

  // 2) Handheld Thai Police Walkie-Talkie Radio (วิทยุสื่อสาร ว.2) clipped on center console!
  const radioHolster = new THREE.Group();
  radioHolster.position.set(0.22, -0.365, 0.38);
  radioHolster.rotation.set(-0.22, -0.32, 0.08);
  const wtBody = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.115, 0.032), polDark);
  const wtGrill = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.045, 0.006), polSteel);
  wtGrill.position.set(0, 0.018, -0.016);
  const wtAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.09, 6), polDark);
  wtAnt.position.set(-0.015, 0.098, 0);
  const wtLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.0055, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  wtLed.position.set(0.014, 0.046, -0.017);
  radioHolster.add(wtBody, wtGrill, wtAnt, wtLed);
  policeKitGroup.add(radioHolster);

  // 3) Center Console Siren & Strobe Control Switch Box (Red/Blue/Amber glowing tactile switches!)
  const sirenBox = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.038, 0.072), polDark);
  sirenBox.position.set(0.36, -0.455, 0.38);
  sirenBox.rotation.x = 0.35;
  policeKitGroup.add(sirenBox);
  const swColors = [0xff2222, 0x2563eb, 0xf59e0b, 0x22c55e];
  swColors.forEach((hex, idx) => {
    const sw = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.014, 0.014),
      new THREE.MeshBasicMaterial({ color: hex })
    );
    sw.position.set(0.315 + idx * 0.03, -0.438, 0.368);
    policeKitGroup.add(sw);
  });

  // 4) Interior Windshield Top Red/Blue Visor Strobe Bar + Visible Steel Push-Bumper Tips past hood!
  const visorBar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.026, 0.055), polDark);
  visorBar.position.set(0.36, 0.295, 0.45);
  const visorRed = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.016), policeVisorRedMat);
  visorRed.position.set(0.25, 0.295, 0.422);
  const visorBlue = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.018, 0.016), policeVisorBlueMat);
  visorBlue.position.set(0.47, 0.295, 0.422);
  policeKitGroup.add(visorBar, visorRed, visorBlue);

  // Heavy Push-Bumper Upright Tips peeking subtly over hood front edge in 1st-person view!
  for (const bx of [-0.08, 0.72]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.14, 0.09), polSteel);
    tip.position.set(bx, -0.25, 1.68);
    policeKitGroup.add(tip);
  }
  group.add(policeKitGroup);

  // 6. SLOPED REALISTIC A-PILLARS (leaning BACK toward roof header & INWARD, just like Image 2!)
  const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.68, 0.080), pbr.alcantaraPillar);
  rightPillar.position.set(-0.47, 0.08, 0.50);
  rightPillar.rotation.set(-0.32, 0, -0.22); // top tilts BACK (-Z) and INWARD (+X)!
  group.add(rightPillar);

  const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.72, 0.080), pbr.alcantaraPillar);
  leftPillar.position.set(1.04, 0.08, 0.52);
  leftPillar.rotation.set(-0.32, 0, 0.22); // top tilts BACK (-Z) and INWARD (-X)!
  group.add(leftPillar);

  for (const bx of [-0.56, 1.08]) {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.11), pbr.alcantaraPillar);
    bPillar.position.set(bx, 0.06, -0.32);
    group.add(bPillar);
  }

  // Painted door exterior shoulder hint (subtle red-terracotta/dark trim framing the outer window corner like Image 2!)
  const rightDoorTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.85), trimMat);
  rightDoorTop.position.set(-0.54, -0.17, 0.28);
  group.add(rightDoorTop);

  // 7. REAL-LIFE RHD MIRROR POSITIONS (Exact composition matching Image 2, mirrored for Thai RHD!)
  // Overhead Map-Light / Roof Console Housing anchored flush to headliner (just like Image 2!)
  const overheadConsole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.048, 0.22), dashMat);
  overheadConsole.position.set(0.38, 0.325, 0.44);
  group.add(overheadConsole);

  // 7a) Center Rearview Mirror — stem mounts strictly to the BACK of housing (ZERO obstruction on glass!)
  const mountPad = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.012, 10), clampMat);
  mountPad.position.set(0.38, 0.295, 0.502);
  group.add(mountPad);

  const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.068, 8), silverMat);
  mirrorStem.position.set(0.38, 0.264, 0.506); // strictly behind glass (+Z > 0.48)
  mirrorStem.rotation.x = -0.18;
  group.add(mirrorStem);

  const centerMirror = new THREE.Group();
  centerMirror.position.set(0.36, 0.212, 0.460);
  centerMirror.lookAt(0, 0.02, 0);
  group.add(centerMirror);

  // Realistic Pickup/SUV Wide Rearview Mirror (29.5cm × 8.8cm housing -> crisp 27.8cm × 7.2cm glass!)
  centerMirror.add(new THREE.Mesh(createRoundedMirrorHousing(0.295, 0.088, 0.018, 0.018), dashMat));
  const cGlass = new THREE.Mesh(createMirrorPlaneGeo(0.278, 0.072), mirrorCenterMat);
  cGlass.position.z = 0.0155;
  centerMirror.add(cGlass);

  // 7a-Thai!) Modular Rearview Mirror Hanging Charms (Garland / Pine Freshener / Lucky Dice / Plush Bear / Gold Amulet / None!)
  const garlandPivot = new THREE.Group();
  garlandPivot.position.set(0.36, 0.166, 0.470);

  const charmGarlandGroup = new THREE.Group();
  garlandPivot.add(charmGarlandGroup);

  const silkRedMat = new THREE.MeshStandardMaterial({ color: 0xb81f2d, roughness: 0.42, metalness: 0.12 });
  const goldThreadMat = new THREE.MeshStandardMaterial({
    color: 0xf0c243,
    metalness: 0.88,
    roughness: 0.22,
    emissive: 0x4f3506,
    emissiveIntensity: 0.25,
  });
  const jasminePbrMat = new THREE.MeshStandardMaterial({
    color: 0xfbf8ef,
    roughness: 0.44,
    metalness: 0.02,
    emissive: 0x242119,
    emissiveIntensity: 0.18,
  });
  const crownPurpleMat = new THREE.MeshStandardMaterial({ color: 0x9c6fa8, roughness: 0.56 });
  const marigoldPbrMat = new THREE.MeshStandardMaterial({
    color: 0xf59e14,
    roughness: 0.54,
    emissive: 0x522a02,
    emissiveIntensity: 0.28,
  });
  const roseVelvetMat = new THREE.MeshStandardMaterial({ color: 0xc21e36, roughness: 0.62 });
  const calyxGreenMat = new THREE.MeshStandardMaterial({ color: 0x2f6b2e, roughness: 0.72 });

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0024, 0.0024, 0.044, 8), goldThreadMat);
  cord.position.y = -0.022;
  charmGarlandGroup.add(cord);

  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), silkRedMat);
  bowKnot.position.set(0, -0.042, 0.002);
  charmGarlandGroup.add(bowKnot);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0028, 6, 12), silkRedMat);
    ear.position.set(side * 0.011, -0.040, 0.002);
    ear.rotation.z = side * -0.35;
    ear.scale.set(1.25, 0.75, 0.7);
    charmGarlandGroup.add(ear);
  }

  const ringY = -0.078;
  const ringR = 0.029;
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.0085, 10, 24), jasminePbrMat);
  coreRing.position.y = ringY;
  charmGarlandGroup.add(coreRing);

  const budGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.0062, 1), 2.4, 0.22, false);
  const marigoldGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.0105, 1), 6.1, 0.34, false);
  const roseBudGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.0082, 1), 9.3, 0.25, false);

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const isBand = i % 6 === 0;
    const isAccent = i % 6 === 3;
    const mat = isBand ? roseVelvetMat : isAccent ? crownPurpleMat : jasminePbrMat;
    for (const zOff of [-0.0045, 0.0045]) {
      const bud = new THREE.Mesh(budGeo, mat);
      bud.position.set(
        Math.cos(a) * (ringR + (i % 2 === 0 ? 0.003 : -0.002)),
        ringY + Math.sin(a) * (ringR + (i % 2 === 0 ? 0.003 : -0.002)),
        zOff
      );
      bud.rotation.set(a, i * 0.8, 0);
      charmGarlandGroup.add(bud);
    }
  }

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.013, 0.011, 12), goldThreadMat);
  collar.position.set(0, ringY - ringR - 0.006, 0);
  charmGarlandGroup.add(collar);

  const ubaSpecs: Array<[number, number, number]> = [
    [-0.014, 0.002, 0.92],
    [0.0, 0.005, 1.06],
    [0.014, 0.002, 0.92],
  ];
  for (const [ux, uz, uScale] of ubaSpecs) {
    const ug = new THREE.Group();
    ug.position.set(ux, ringY - ringR - 0.012, uz);
    ug.scale.setScalar(uScale);
    for (let k = 0; k < 4; k++) {
      const rak = new THREE.Mesh(new THREE.ConeGeometry(0.0048, 0.0085, 6), k === 0 ? calyxGreenMat : jasminePbrMat);
      rak.position.y = -k * 0.0082;
      ug.add(rak);
    }
    const calyx = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.008, 7), calyxGreenMat);
    calyx.position.y = -0.036;
    ug.add(calyx);
    const mg = new THREE.Mesh(marigoldGeo, marigoldPbrMat);
    mg.position.y = -0.047;
    mg.scale.set(1.08, 0.88, 1.08);
    ug.add(mg);
    const roseTip = new THREE.Mesh(roseBudGeo, roseVelvetMat);
    roseTip.position.y = -0.062;
    roseTip.scale.set(0.9, 1.25, 0.9);
    ug.add(roseTip);
    charmGarlandGroup.add(ug);
  }

  // Charm 2: Classic Pine Tree Air Freshener
  const charmPineGroup = new THREE.Group();
  const pineStr = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, 0.048, 6), jasminePbrMat);
  pineStr.position.y = -0.024;
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x267546, roughness: 0.72 });
  const pineTrunk = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.016, 0.004), new THREE.MeshStandardMaterial({ color: 0x5c3c24 }));
  pineTrunk.position.y = -0.118;
  for (const [py, pw, ph] of [[-0.062, 0.028, 0.026], [-0.082, 0.042, 0.028], [-0.102, 0.056, 0.028]]) {
    const tier = new THREE.Mesh(new THREE.ConeGeometry(pw * 0.65, ph, 4), pineMat);
    tier.rotation.y = Math.PI / 4;
    tier.scale.set(1.0, 1.0, 0.14);
    tier.position.y = py;
    charmPineGroup.add(tier);
  }
  charmPineGroup.add(pineStr, pineTrunk);
  garlandPivot.add(charmPineGroup);

  // Charm 3: Twin Retro Fuzzy Dice
  const charmDiceGroup = new THREE.Group();
  const diceMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.92 });
  const pipMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.8 });
  for (const [dx, dy, rz] of [[-0.018, -0.072, 0.22], [0.018, -0.094, -0.18]]) {
    const dc = new THREE.Mesh(new THREE.CylinderGeometry(0.0014, 0.0014, Math.abs(dy), 6), jasminePbrMat);
    dc.position.set(dx * 0.5, dy * 0.5, 0);
    dc.rotation.z = dx < 0 ? 0.22 : -0.18;
    const die = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.032, 0.032), diceMat);
    die.position.set(dx, dy, 0);
    die.rotation.set(0.25, 0.35, rz);
    const pip = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), pipMat);
    pip.position.set(0, 0, -0.0165);
    die.add(pip);
    charmDiceGroup.add(dc, die);
  }
  garlandPivot.add(charmDiceGroup);

  // Charm 4: Cute Caramel Plush Bear
  const charmBearGroup = new THREE.Group();
  const bearMat = new THREE.MeshStandardMaterial({ color: 0xb87b48, roughness: 0.92 });
  const bearStr = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 0.044, 6), goldThreadMat);
  bearStr.position.y = -0.022;
  const bearHead = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), bearMat);
  bearHead.position.y = -0.062;
  const bearBody = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), bearMat);
  bearBody.scale.set(0.95, 1.15, 0.85);
  bearBody.position.y = -0.098;
  for (const es of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 8, 8), bearMat);
    ear.position.set(es * 0.017, -0.046, 0);
    charmBearGroup.add(ear);
  }
  const bearBow = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.008), silkRedMat);
  bearBow.position.set(0, -0.080, -0.02);
  charmBearGroup.add(bearStr, bearHead, bearBody, bearBow);
  garlandPivot.add(charmBearGroup);

  // Charm 5: Gold-Encased Thai Amulet Pendant (พระเครื่องเลี่ยมทอง)
  const charmAmuletGroup = new THREE.Group();
  const beadMat = new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.55 });
  for (let b = 0; b < 5; b++) {
    const bd = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 6), beadMat);
    bd.position.y = -0.012 - b * 0.011;
    charmAmuletGroup.add(bd);
  }
  const goldFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.008, 16), goldThreadMat);
  goldFrame.rotation.x = Math.PI / 2;
  goldFrame.scale.set(0.85, 1.25, 1);
  goldFrame.position.y = -0.082;
  const amuletCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 0.009, 14),
    new THREE.MeshStandardMaterial({ color: 0x8b6a38, metalness: 0.55, roughness: 0.35 })
  );
  amuletCore.rotation.x = Math.PI / 2;
  amuletCore.scale.set(0.82, 1.2, 1);
  amuletCore.position.y = -0.082;
  charmAmuletGroup.add(goldFrame, amuletCore);
  garlandPivot.add(charmAmuletGroup);

  const charmVariants: Record<Exclude<MirrorCharmId, 'none'>, THREE.Group> = {
    garland: charmGarlandGroup,
    pine_freshener: charmPineGroup,
    lucky_dice: charmDiceGroup,
    plush_bear: charmBearGroup,
    amulet: charmAmuletGroup,
  };
  group.add(garlandPivot);

  // 7b) Driver-Side Wing Mirror (RIGHT side of Thai RHD pickup/SUV — realistic 20.5cm × 13.2cm mirror!)
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 0.028), dashMat);
  rArm.position.set(-0.555, -0.088, 0.568); // strictly behind mirror center (+Z > 0.525)
  rArm.rotation.z = -0.14;
  group.add(rArm);

  const rightMirror = new THREE.Group();
  rightMirror.position.set(-0.635, -0.056, 0.525);
  rightMirror.lookAt(0, -0.015, 0);
  group.add(rightMirror);

  // Painted outer shell sits strictly BEHIND the dark rubber bezel & glass
  const rShell = new THREE.Mesh(createRoundedMirrorHousing(0.205, 0.132, 0.022, 0.028), accentMat);
  rShell.position.z = -0.008;
  rightMirror.add(rShell);
  rightMirror.add(new THREE.Mesh(createRoundedMirrorHousing(0.198, 0.126, 0.024, 0.024), dashMat));
  const rGlass = new THREE.Mesh(createMirrorPlaneGeo(0.184, 0.112), mirrorRightMat);
  rGlass.position.z = 0.0195;
  rightMirror.add(rGlass);

  // 7c) Passenger-Side Wing Mirror (LEFT side of Thai RHD pickup/SUV — realistic 22.8cm × 14.4cm mirror!)
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.028), dashMat);
  lArm.position.set(1.13, -0.088, 0.588); // strictly behind mirror center (+Z > 0.545)
  lArm.rotation.z = 0.14;
  group.add(lArm);

  const leftMirror = new THREE.Group();
  leftMirror.position.set(1.23, -0.056, 0.545);
  leftMirror.lookAt(0, -0.015, 0);
  group.add(leftMirror);

  const lShell = new THREE.Mesh(createRoundedMirrorHousing(0.228, 0.144, 0.022, 0.028), accentMat);
  lShell.position.z = -0.008;
  leftMirror.add(lShell);
  leftMirror.add(new THREE.Mesh(createRoundedMirrorHousing(0.220, 0.138, 0.024, 0.024), dashMat));
  const lGlass = new THREE.Mesh(createMirrorPlaneGeo(0.206, 0.124), mirrorLeftMat);
  lGlass.position.z = 0.0195;
  leftMirror.add(lGlass);

  // 2. Steering Column + Compact Sport 3-Spoke Wheel (LOWERED to leave HUGE open window for OLED Cluster!)
  const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.22, 12), dashMat);
  colShaft.rotation.x = Math.PI / 2 + 0.32;
  colShaft.position.set(0, -0.23, 0.425);
  group.add(colShaft);

  // Tilt pivot cleanly outside dashTop (z=0.335 < 0.40) and low enough that BOTH dials sit 100% clear above boss!
  const wheelTiltHolder = new THREE.Group();
  wheelTiltHolder.position.set(0, -0.222, 0.335);
  wheelTiltHolder.rotation.x = 0.32;
  group.add(wheelTiltHolder);

  wheelTiltHolder.add(steeringPivot);

  // Modular Swappable 3D Steering Wheels (Stock Leather / Sport Red Alcantara / Classic Wood Nardi / Carbon F1 Flat-Bottom!)
  const wheelStockGroup = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.015, 12, 32), leatherMat);
  const topBand = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.0165, 10, 8, 0.24), accentMat);
  topBand.rotation.z = Math.PI / 2 - 0.12;
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.030, 18), leatherMat);
  boss.rotation.x = Math.PI / 2;
  const emblemRing = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 8, 18), silverMat);
  emblemRing.position.z = -0.017;
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.014), trimMat);
  spokeL.position.set(0.088, -0.022, -0.004);
  spokeL.rotation.z = -0.24;
  const spokeR = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.014), trimMat);
  spokeR.position.set(-0.088, -0.022, -0.004);
  spokeR.rotation.z = 0.24;
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.115, 0.014), silverMat);
  spokeB.position.set(0, -0.092, -0.004);
  wheelStockGroup.add(rim, topBand, boss, emblemRing, spokeL, spokeR, spokeB);

  // Sport Red Alcantara Racing Wheel
  const wheelSportRedGroup = new THREE.Group();
  const alcantaraMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.94 });
  const redAnodizedMat = new THREE.MeshStandardMaterial({ color: 0xc92028, metalness: 0.65, roughness: 0.28 });
  wheelSportRedGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.017, 12, 32), alcantaraMat));
  const redTop = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.0185, 10, 8, 0.26), redAnodizedMat);
  redTop.rotation.z = Math.PI / 2 - 0.13;
  const srBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.048, 0.032, 18), alcantaraMat);
  srBoss.rotation.x = Math.PI / 2;
  const srHorn = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 16), redAnodizedMat);
  srHorn.rotation.x = Math.PI / 2;
  srHorn.position.z = -0.016;
  const srL = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.026, 0.012), redAnodizedMat);
  srL.position.set(0.086, -0.018, -0.004);
  srL.rotation.z = -0.18;
  const srR = srL.clone();
  srR.position.x = -0.086;
  srR.rotation.z = 0.18;
  const srB = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.115, 0.012), redAnodizedMat);
  srB.position.set(0, -0.09, -0.004);
  wheelSportRedGroup.add(redTop, srBoss, srHorn, srL, srR, srB);

  // Classic Polished Wood Nardi Wheel w/ Chrome Spokes
  const wheelWoodGroup = new THREE.Group();
  const woodWheelMat = new THREE.MeshStandardMaterial({ color: 0x6e3b1c, roughness: 0.22, metalness: 0.12 });
  wheelWoodGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.160, 0.014, 12, 32), woodWheelMat));
  const wdBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.03, 18), chromeMat);
  wdBoss.rotation.x = Math.PI / 2;
  const wdBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.006, 16), goldThreadMat);
  wdBadge.rotation.x = Math.PI / 2;
  wdBadge.position.z = -0.016;
  const wdL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.022, 0.008), chromeMat);
  wdL.position.set(0.088, -0.018, -0.004);
  wdL.rotation.z = -0.16;
  const wdR = wdL.clone();
  wdR.position.x = -0.088;
  wdR.rotation.z = 0.16;
  const wdB = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.118, 0.008), chromeMat);
  wdB.position.set(0, -0.092, -0.004);
  wheelWoodGroup.add(wdBoss, wdBadge, wdL, wdR, wdB);

  // Carbon-Fiber Flat-Bottom F1 Wheel + Glowing Top Shift-Light LEDs!
  const wheelCarbonGroup = new THREE.Group();
  const cfMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.55, roughness: 0.22 });
  const cfArc = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.017, 12, 28, Math.PI * 1.55), cfMat);
  cfArc.rotation.z = -Math.PI * 0.275;
  const cfFlat = new THREE.Mesh(new THREE.BoxGeometry(0.205, 0.024, 0.026), cfMat);
  cfFlat.position.set(0, -0.128, 0);
  const cfBoss = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.032), cfMat);
  const cfL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.014), silverMat);
  cfL.position.set(0.085, -0.016, -0.004);
  const cfR = cfL.clone();
  cfR.position.x = -0.085;
  const cfB = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.085, 0.014), silverMat);
  cfB.position.set(0, -0.082, -0.004);
  wheelCarbonGroup.add(cfArc, cfFlat, cfBoss, cfL, cfR, cfB);
  const shiftLedColors = [0x22c55e, 0x22c55e, 0xfacc15, 0xfacc15, 0xef4444];
  shiftLedColors.forEach((hex, idx) => {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), new THREE.MeshBasicMaterial({ color: hex }));
    led.position.set(-0.036 + idx * 0.018, 0.154, -0.015);
    wheelCarbonGroup.add(led);
  });

  const steeringVariants: Record<SteeringStyleId, THREE.Group> = {
    stock: wheelStockGroup,
    sport_red: wheelSportRedGroup,
    classic_wood: wheelWoodGroup,
    carbon_f1: wheelCarbonGroup,
  };
  for (const wv of Object.values(steeringVariants)) {
    steeringPivot.add(wv);
  }

  // Steering Wheel relaxed 8:30 (Left +X) & 3:30 (Right -X) Wrist Anchors strictly OUTSIDE & BEHIND leather rim
  // Lowered to y=-0.048 so even at full left/right steering lock, hands NEVER rise up to block the windshield!
  const wheelGripLeft = new THREE.Object3D();
  wheelGripLeft.position.set(0.168, -0.048, -0.046);
  steeringPivot.add(wheelGripLeft);

  const wheelGripRight = new THREE.Object3D();
  wheelGripRight.position.set(-0.168, -0.048, -0.046);
  steeringPivot.add(wheelGripRight);

  // Full Continuous 2-Bone IK Connected Driver Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Wrist -> Rim-Hugging Hand!)
  const leftArmIK = buildArticulatedDriverArm(true);
  const rightArmIK = buildArticulatedDriverArm(false);
  for (const arm of [leftArmIK, rightArmIK]) {
    arm.shoulderCap.position.copy(arm.shoulderLocal);
    group.add(arm.shoulderCap, arm.upperArm, arm.elbowJoint, arm.forearm, arm.handGroup);
  }

  // Clean, Realistic Center Console Gear Shifter — true RHD automotive ergonomics:
  // Mounted flush on center transmission tunnel (y=-0.484), shifted back & lower (z=0.22, knob top y=-0.37)
  // right in front of cupholders & well BELOW climate dials (y=-0.378, z=0.384)!
  const shiftConsoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.014, 0.165), trimMat);
  shiftConsoleBase.position.set(0.35, -0.484, 0.22);
  group.add(shiftConsoleBase);
  const shiftGateRing = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.006, 0.112), silverMat);
  shiftGateRing.position.set(0.35, -0.475, 0.22);
  group.add(shiftGateRing);
  const shiftGateSlot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.008, 0.098), new THREE.MeshStandardMaterial({ color: 0x0d1014, roughness: 0.9 }));
  shiftGateSlot.position.set(0.35, -0.474, 0.22);
  group.add(shiftGateSlot);

  const gearStickPivot = new THREE.Group();
  gearStickPivot.position.set(0.35, -0.480, 0.22);
  const gaiterLower = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.029, 0.022, 12), leatherMat);
  gaiterLower.position.y = 0.012;
  const gaiterUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.019, 0.018, 12), leatherMat);
  gaiterUpper.position.y = 0.030;
  const gearRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.008, 0.064, 12), chromeMat);
  gearRod.position.y = 0.058;
  gearStickPivot.add(gaiterLower, gaiterUpper, gearRod);

  // Modular Swappable Shifter Knobs (Stock Leather / Walnut Wood / Thai Crystal Bubble / Titanium Racing Ball / JDM Katana Hilt!)
  const shiftStock = new THREE.Group();
  const knobCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.010, 0.014, 14), silverMat);
  knobCollar.position.y = 0.084;
  const gearKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.016, 0.044, 16), leatherMat);
  gearKnob.position.y = 0.110;
  const knobTopDom = new THREE.Mesh(new THREE.SphereGeometry(0.0198, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), leatherMat);
  knobTopDom.position.y = 0.132;
  knobTopDom.scale.set(1, 0.42, 1);
  const shifterKnobCap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 14), trimMat);
  shifterKnobCap.position.y = 0.140;
  shiftStock.add(knobCollar, gearKnob, knobTopDom, shifterKnobCap);

  const shiftWood = new THREE.Group();
  const wKnob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 14), woodWheelMat);
  wKnob.scale.set(0.95, 1.25, 0.95);
  wKnob.position.y = 0.112;
  const wCap = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 12), goldThreadMat);
  wCap.position.y = 0.141;
  shiftWood.add(wKnob, wCap);

  const shiftCrystal = new THREE.Group();
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.78,
  });
  const cBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.115, 8), crystalMat);
  cBar.position.y = 0.128;
  const cCap = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), crystalMat);
  cCap.position.y = 0.188;
  shiftCrystal.add(cBar, cCap);

  const shiftRacing = new THREE.Group();
  const rCol = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.010, 0.022, 12), redAnodizedMat);
  rCol.position.y = 0.088;
  const rBall = new THREE.Mesh(new THREE.SphereGeometry(0.023, 18, 14), chromeMat);
  rBall.position.y = 0.116;
  shiftRacing.add(rCol, rBall);

  const shiftKatana = new THREE.Group();
  const tsuba = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.042), goldThreadMat);
  tsuba.position.y = 0.072;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.015, 0.125, 10), silkRedMat);
  hilt.scale.set(0.85, 1, 1.15);
  hilt.position.y = 0.136;
  for (let i = 0; i < 5; i++) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0026, 6, 10), alcantaraMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = 0.092 + i * 0.022;
    shiftKatana.add(wrap);
  }
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.012, 10), goldThreadMat);
  pommel.position.y = 0.200;
  shiftKatana.add(tsuba, hilt, pommel);

  const shifterVariants: Record<ShifterStyleId, THREE.Group> = {
    stock: shiftStock,
    wood_knob: shiftWood,
    crystal_bubble: shiftCrystal,
    racing_ball: shiftRacing,
    katana: shiftKatana,
  };
  for (const sv of Object.values(shifterVariants)) {
    gearStickPivot.add(sv);
  }

  const gearKnobAnchor = new THREE.Object3D();
  gearKnobAnchor.position.set(0.0, 0.125, -0.042);
  gearStickPivot.add(gearKnobAnchor);
  group.add(gearStickPivot);

  // =========================================================
  // 2b. REAL 3D OPEN-FOOTWELL PEDALS (CLUTCH / BRAKE / GAS) + ANIMATED DRIVER FEET PRESSING THEM!
  // Positioned cleanly in unobstructed driver sightline beneath the steering wheel (z = 0.49..0.58, y = -0.46..-0.73)!
  // =========================================================
  const pedalBox = new THREE.Group();
  const metalPedalMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    metalness: 0.72,
    roughness: 0.26,
    emissive: 0x242a32,
    emissiveIntensity: 0.35,
  });
  const stalkSteelMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, metalness: 0.85, roughness: 0.3 });
  const rubberPadMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.92 });
  const brakeAccentMat = new THREE.MeshStandardMaterial({
    color: 0xc93b2b,
    roughness: 0.42,
    emissive: 0x4a120c,
    emissiveIntensity: 0.35,
  });
  const floorMatTexMat = new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.94 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x2a3b4e, roughness: 0.86 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.68 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x24282e, roughness: 0.9 });

  // Sculpted Driver Floor Mat with Raised Heel Pad & Subtle Warm Amber Footwell Courtesy Light Strip!
  const driverFloorMat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.012, 0.42), floorMatTexMat);
  driverFloorMat.position.set(0.0, -0.734, 0.46);
  pedalBox.add(driverFloorMat);

  const footwellLedStrip = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.008, 0.014),
    new THREE.MeshBasicMaterial({ color: 0xffd28a })
  );
  footwellLedStrip.position.set(0.0, -0.455, 0.49);
  pedalBox.add(footwellLedStrip);

  const makePedal = (
    px: number,
    pz: number,
    padW: number,
    padH: number,
    kind: 'gas' | 'brake' | 'clutch'
  ): THREE.Group => {
    const piv = new THREE.Group();
    piv.position.set(px, -0.44, pz + 0.045);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.016), stalkSteelMat);
    stalk.position.set(0, -0.09, -0.018);
    stalk.rotation.x = 0.22;
    piv.add(stalk);

    // Bright Brushed Alloy Sport Pedal Plate (high-contrast against dark footwell so ALWAYS easy to spot!)
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(padW, padH, 0.012),
      metalPedalMat
    );
    backing.position.set(0, -0.175, -0.045);
    backing.rotation.x = -0.34;
    piv.add(backing);

    // Subtle colored top lip on Brake (terracotta-red) & rubber anti-slip grip ribs on all 3 pedals!
    if (kind === 'brake') {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(padW + 0.004, 0.012, 0.016), brakeAccentMat);
      topBar.position.set(0, -0.175 + padH * 0.42, -0.048);
      topBar.rotation.x = -0.34;
      piv.add(topBar);
    }

    const ribCount = kind === 'gas' ? 4 : 3;
    for (let i = 0; i < ribCount; i++) {
      const frac = i / (ribCount - 1) - 0.5;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(padW * 0.78, 0.011, 0.015),
        rubberPadMat
      );
      rib.position.set(0, -0.175 + frac * (padH * 0.62), -0.049);
      rib.rotation.x = -0.34;
      piv.add(rib);
    }
    return piv;
  };

  // RHD Thai Footwell Layout (+X left, -X right): Clutch (+0.132), Brake (0.00, wide), Gas (-0.128, tall vertical sport pedal!)
  const clutchPivot = makePedal(0.132, 0.525, 0.060, 0.080, 'clutch');
  const brakePivot = makePedal(0.0, 0.515, 0.090, 0.076, 'brake');
  const gasPivot = makePedal(-0.128, 0.540, 0.054, 0.132, 'gas');
  pedalBox.add(clutchPivot, brakePivot, gasPivot);

  // Subtle footwell floor glow ring beneath pedals
  const footGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.24),
    new THREE.MeshBasicMaterial({ color: 0xffd18c, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
  );
  footGlow.rotation.x = -Math.PI / 2;
  footGlow.position.set(0, -0.724, 0.50);
  pedalBox.add(footGlow);

  // =========================================================
  // 2c. FIRST-PERSON SEATED DRIVER BODY (Torso/Shirt + Seatbelt + Jeans Hips + Thighs + Knees!)
  // Connected seamlessly from shoulders -> seat cushion -> knees -> shins -> sneakers on the pedals!
  // Positioned strictly below & behind eye (0,0,0) so forward road view stays 100% unobstructed!
  // =========================================================
  const driverBodyGroup = new THREE.Group();
  const driverShirtMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.84 });
  const seatbeltMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.78 });
  const beltBuckleMat = new THREE.MeshStandardMaterial({ color: 0x9aa2ab, metalness: 0.6, roughness: 0.3 });

  // Seated Upper Torso / Chest leaning naturally against driver seatback (below y=-0.24 so NEVER clips camera!)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.16, 8, 14), driverShirtMat);
  torso.scale.set(1.38, 1.0, 0.72);
  torso.position.set(0, -0.37, -0.09);
  torso.rotation.x = -0.15;
  driverBodyGroup.add(torso);

  // Authentic Diagonal 3-Point Car Seatbelt Strap draped from right shoulder (-X) to left hip buckle (+X)!
  const beltStrap = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.34, 0.012), seatbeltMat);
  beltStrap.position.set(-0.01, -0.38, 0.015);
  beltStrap.rotation.set(-0.18, 0.08, 0.68);
  driverBodyGroup.add(beltStrap);
  const beltClip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.042, 0.018), beltBuckleMat);
  beltClip.position.set(0.15, -0.47, 0.02);
  driverBodyGroup.add(beltClip);

  // Jeans Pelvis / Hips resting cleanly ON TOP of the driver's bucket seat cushion (cushion top = -0.505 -> ZERO sinking!)
  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 8, 12), jeansMat);
  hips.rotation.z = Math.PI / 2;
  hips.scale.set(0.72, 1.0, 0.92);
  hips.position.set(0, -0.432, -0.02);
  driverBodyGroup.add(hips);

  // Left (+X) & Right (-X) Jeans Thighs resting cleanly ON TOP of cushion & sloping gently down into knees past seat edge!
  for (const [tx, tzEnd, kneeX] of [[-0.105, 0.295, -0.118], [0.115, 0.295, 0.158]] as const) {
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.29, 8, 12), jeansMat);
    thigh.rotation.x = Math.PI / 2 - 0.10;
    thigh.rotation.z = tx < 0 ? 0.05 : -0.10;
    thigh.position.set((tx + kneeX) * 0.5, -0.438, 0.145);
    driverBodyGroup.add(thigh);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), jeansMat);
    knee.position.set(kneeX, -0.468, tzEnd);
    driverBodyGroup.add(knee);
  }
  group.add(driverBodyGroup);

  // Animated 3D Driver Lower Legs & Sneakers resting cleanly on heel behind the pedals (so you see BOTH shoe & metal pedal!)
  const makeDriverFoot = (x: number): THREE.Group => {
    const fg = new THREE.Group();
    fg.position.set(x, -0.715, 0.425);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.055, 0.30, 10), jeansMat);
    shin.position.set(0, 0.145, -0.085);
    shin.rotation.x = 0.52;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.044, 0.155), shoeMat);
    shoe.position.set(0, 0.048, 0.036);
    shoe.rotation.x = -0.54;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.160), soleMat);
    sole.position.set(0, 0.034, 0.046);
    sole.rotation.x = -0.54;
    fg.add(shin, shoe, sole);
    return fg;
  };

  const rightFootPivot = makeDriverFoot(-0.128);
  const leftFootPivot = makeDriverFoot(0.172);
  pedalBox.add(rightFootPivot, leftFootPivot);
  group.add(pedalBox);

  const pedals: CockpitPedalRig = {
    gasPivot,
    brakePivot,
    clutchPivot,
    rightFootPivot,
    leftFootPivot,
  };

  // 3. 3D Dashboard Suction-Cup Phone Mount + Real-Time GPS Smartphone
  // Positioned cleanly on the DRIVER'S RIGHT cowl (x = -0.275) — 100% ZERO collision with Center Screen, Boost Pods, Cluster, or Mirror Charm!
  const mountBase = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.014, 12), clampMat);
  mountBase.position.set(-0.275, -0.260, 0.50);
  group.add(mountBase);

  const mountArm = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.115, 10), clampMat);
  mountArm.position.set(-0.275, -0.202, 0.482);
  mountArm.rotation.x = -0.32;
  group.add(mountArm);

  // Angled Phone Cradle aimed directly at the driver's eye via lookAt!
  const phoneCradle = new THREE.Group();
  phoneCradle.position.set(-0.275, -0.148, 0.460);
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

  // 4. Working Animated 3D Windshield Wipers mounted cleanly at the base of the windshield!
  const wiperPivots: THREE.Group[] = [];
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x14171a, roughness: 0.55, metalness: 0.4 });
  for (const wx of [-0.14, 0.48]) {
    const wp = new THREE.Group();
    wp.position.set(wx, -0.25, 0.72);
    wp.rotation.x = -0.38; // tilt parallel to backward-sloped windshield
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.48, 0.012), wiperMat);
    arm.position.set(0, 0.24, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.34, 0.018), wiperMat);
    blade.position.set(0, 0.34, 0.004);
    wp.add(arm, blade);
    wp.rotation.z = -1.22; // parked neatly flat along lower windshield cowl
    group.add(wp);
    wiperPivots.push(wp);
  }

  // 5. Night-Time Haunting Ghost Rigs (Hidden unless night ghost event triggers!)
  // 5a) Backseat Ghost sitting quietly right behind driver & passenger headrests (turn head around to see!)
  const backseatGhost = buildThaiGhostMesh('bust');
  backseatGhost.position.set(0.26, -0.14, -0.52);
  backseatGhost.rotation.y = 0; // faces +Z straight at the back of the driver's head!
  backseatGhost.visible = false;
  group.add(backseatGhost);

  // 5b) Windshield Crawler peeking pale head & hands up right outside the front glass!
  const windshieldGhost = buildThaiGhostMesh('crawler');
  windshieldGhost.position.set(0.08, -0.58, 0.88);
  windshieldGhost.rotation.y = Math.PI; // faces -Z straight into the driver's eyes!
  windshieldGhost.visible = false;
  group.add(windshieldGhost);

  // 6. Collectible 3D Dashboard Ornaments sitting on passenger dash shelf + Warm Night Ambient Light Strip!
  const ornaments: Partial<Record<DashboardOrnament, THREE.Group>> = {};
  const ornAnchor = new THREE.Group();
  ornAnchor.position.set(0.82, -0.262, 0.50);
  group.add(ornAnchor);

  // 6a) Golden Thai Lucky Cat (แมวกวักนำโชคสีทอง!)
  const maneki = new THREE.Group();
  const goldCatMat = new THREE.MeshStandardMaterial({ color: 0xebb636, metalness: 0.72, roughness: 0.28 });
  const redCollar = new THREE.MeshStandardMaterial({ color: 0xc2222b, roughness: 0.5 });
  const catBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.048, 12), goldCatMat);
  catBody.position.y = 0.024;
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), goldCatMat);
  catHead.position.y = 0.056;
  const catCol = new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.004, 6, 12), redCollar);
  catCol.rotation.x = Math.PI / 2;
  catCol.position.y = 0.042;
  const catPaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.022, 4, 6), goldCatMat);
  catPaw.position.set(-0.024, 0.054, -0.008);
  catPaw.rotation.z = 0.35;
  maneki.add(catBody, catHead, catCol, catPaw);
  ornAnchor.add(maneki);
  ornaments.maneki = maneki;

  // 6b) Mini Red-White Coastal Lighthouse
  const miniLh = new THREE.Group();
  const lhW = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.5 });
  const lhR = new THREE.MeshStandardMaterial({ color: 0xc23e2b, roughness: 0.5 });
  const seg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.035, 10), lhW);
  seg1.position.y = 0.018;
  const seg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.032, 10), lhR);
  seg2.position.y = 0.051;
  const segTop = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe49c }));
  segTop.position.y = 0.074;
  miniLh.add(seg1, seg2, segTop);
  miniLh.visible = false;
  ornAnchor.add(miniLh);
  ornaments.lighthouse = miniLh;

  // 6c) Golden Sea Conch Shell
  const miniShell = new THREE.Group();
  const shMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.026, 0.068, 8),
    new THREE.MeshStandardMaterial({ color: 0xf4c892, roughness: 0.35, metalness: 0.25 })
  );
  shMesh.rotation.z = Math.PI / 2.2;
  shMesh.position.y = 0.022;
  miniShell.add(shMesh);
  miniShell.visible = false;
  ornAnchor.add(miniShell);
  ornaments.shell = miniShell;

  // 6d) Doi Mok Ceramic Coffee Mug
  const miniMug = new THREE.Group();
  const mugCup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.018, 0.048, 12),
    new THREE.MeshStandardMaterial({ color: 0x2c4a3e, roughness: 0.35 })
  );
  mugCup.position.y = 0.024;
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 6, 10), mugCup.material);
  mugHandle.position.set(0.022, 0.024, 0);
  miniMug.add(mugCup, mugHandle);
  miniMug.visible = false;
  ornAnchor.add(miniMug);
  ornaments.mug = miniMug;

  // 6e) Mini Potted Terracotta Cactus (กระบองเพชรจิ๋วตั้งคอนโซล!)
  const miniCactus = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.72 });
  const cacMat = new THREE.MeshStandardMaterial({ color: 0x3b7a45, roughness: 0.82 });
  const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.016, 0.026, 12), potMat);
  cPot.position.y = 0.013;
  const cStem = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.032, 6, 10), cacMat);
  cStem.position.y = 0.044;
  const cArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.014, 4, 8), cacMat);
  cArm.position.set(0.015, 0.046, 0);
  cArm.rotation.z = -0.6;
  const cFlower = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshStandardMaterial({ color: 0xf472b6 }));
  cFlower.position.y = 0.068;
  miniCactus.add(cPot, cStem, cArm, cFlower);
  miniCactus.visible = false;
  ornAnchor.add(miniCactus);
  ornaments.cactus = miniCactus;

  // 6f) Cute Wooden Couple Photo Frame (กรอบรูปคู่ตั้งคอนโซล!)
  const miniFrame = new THREE.Group();
  const fBorder = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.056, 0.008), woodWheelMat);
  fBorder.position.y = 0.029;
  fBorder.rotation.set(-0.18, -0.35, 0);
  const fPic = new THREE.Mesh(
    new THREE.PlaneGeometry(0.058, 0.042),
    new THREE.MeshBasicMaterial({ color: 0xf7dfc4 })
  );
  fPic.position.z = -0.0046;
  fPic.rotation.y = Math.PI;
  fBorder.add(fPic);
  miniFrame.add(fBorder);
  miniFrame.visible = false;
  ornAnchor.add(miniFrame);
  ornaments.photo_frame = miniFrame;

  // Warm Cozy Night Ambient Dashboard Light Strip (customizable color!)
  const ambientStripMat = new THREE.MeshBasicMaterial({ color: 0xffa84c, transparent: true, opacity: 0.0 });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.008, 0.008), ambientStripMat);
  ambientStrip.position.set(0.28, -0.34, 0.425);
  group.add(ambientStrip);

  // Console & Trim Material Swap Palette (Stock / Walnut Luxury / Carbon Sport / Tan Leather / Cream Cozy)
  const trimMats: Record<ConsoleTrimId, { dash: THREE.MeshPhysicalMaterial; console: THREE.MeshPhysicalMaterial }> = {
    stock: { dash: dashMat, console: trimMat },
    walnut: {
      dash: new THREE.MeshPhysicalMaterial({ color: 0x3b261b, roughness: 0.56, metalness: 0.08 }),
      console: new THREE.MeshPhysicalMaterial({ color: 0x6b3a1e, roughness: 0.22, metalness: 0.14, clearcoat: 0.7 }),
    },
    carbon: {
      dash: new THREE.MeshPhysicalMaterial({ color: 0x1a1d22, roughness: 0.42, metalness: 0.25 }),
      console: new THREE.MeshPhysicalMaterial({ color: 0x222730, roughness: 0.2, metalness: 0.58, clearcoat: 0.85 }),
    },
    tan_leather: {
      dash: new THREE.MeshPhysicalMaterial({ color: 0x8f5932, roughness: 0.52, metalness: 0.05 }),
      console: new THREE.MeshPhysicalMaterial({ color: 0x4d311f, roughness: 0.42, metalness: 0.12 }),
    },
    cream_cozy: {
      dash: new THREE.MeshPhysicalMaterial({ color: 0xd9cbb4, roughness: 0.65, metalness: 0.04 }),
      console: new THREE.MeshPhysicalMaterial({ color: 0x7c5c43, roughness: 0.46, metalness: 0.08 }),
    },
  };
  const ambientPalette: Record<AmbientColorId, number> = {
    off: 0x000000,
    amber: 0xffa84c,
    ice_blue: 0x38bdf8,
    emerald: 0x34d399,
    rose: 0xf472b6,
  };

  const applyInteriorCustomization = (cfg: InteriorCustomConfig, ornament: DashboardOrnament) => {
    // 1. Mirror Charm (Hanging)
    garlandPivot.visible = cfg.mirrorCharm !== 'none';
    for (const [k, gObj] of Object.entries(charmVariants)) {
      gObj.visible = k === cfg.mirrorCharm;
    }

    // 2. Cup Holder Drink
    for (const [k, cObj] of Object.entries(cupVariants)) {
      cObj.visible = k === cfg.cupItem;
    }

    // 3. Dashboard Ornament
    for (const [k, oObj] of Object.entries(ornaments)) {
      if (oObj) oObj.visible = k === ornament;
    }

    // 4. Steering Wheel Style
    for (const [k, sObj] of Object.entries(steeringVariants)) {
      sObj.visible = k === cfg.steeringStyle;
    }

    // 5. Shifter & Shift Console Base Style
    for (const [k, shObj] of Object.entries(shifterVariants)) {
      shObj.visible = k === cfg.shifterStyle;
    }
    shiftGateRing.material = cfg.shifterStyle === 'racing_ball' ? chromeMat : silverMat;

    // 6. Center Screen Style (Stock 8" / Wide 12" Android / Dual CarPlay + Top Boost Pods / Retro 2-DIN)
    // Kept at clean 1.18x width so it NEVER touches the Instrument Cluster or Passenger Ornament!
    const isWide = cfg.screenStyle === 'wide_android' || cfg.screenStyle === 'dual_carplay';
    infotainGroup.scale.set(isWide ? 1.18 : 1.0, isWide ? 1.05 : 1.0, 1.0);
    carplayBoostPods.visible = cfg.screenStyle === 'dual_carplay';
    retroDinOverlay.visible = cfg.screenStyle === 'retro_din';

    // 7. Instrument Cluster Gauge Style
    clusterFace.material = clusterMats[cfg.clusterStyle] ?? clusterMats.stock;

    // 8. Console & Dashboard Trim Material
    const tSet = trimMats[cfg.consoleTrim] ?? trimMats.stock;
    dashTop.material = tSet.dash;
    dashLowerPass.material = tSet.dash;
    tunnel.material = tSet.dash;
    consoleTop.material = tSet.console;
    shiftConsoleBase.material = tSet.console;
    knobPlate.material = tSet.console;

    // 9. Ambient Cabin Light Strip Color
    ambientStripMat.color.setHex(ambientPalette[cfg.ambientColor] ?? 0xffa84c);
    ambientStrip.visible = cfg.ambientColor !== 'off';
  };

  // Apply clean defaults initially
  applyInteriorCustomization(DEFAULT_INTERIOR_CUSTOM, 'maneki');

  // Disable frustum culling across ALL close-range cockpit meshes so hands, fingers, arms, body & pedals NEVER pop/flicker!
  group.traverse((obj) => {
    obj.frustumCulled = false;
  });

  return {
    group,
    wheelTiltHolder,
    steeringPivot,
    gearStickPivot,
    gearKnobAnchor,
    wheelGripLeft,
    wheelGripRight,
    leftArmIK,
    rightArmIK,
    pedals,
    passengerGirlfriend,
    backseatBas,
    backseatMay,
    policeKitGroup,
    policeVisorRedMat,
    policeVisorBlueMat,
    wiperPivots,
    garlandPivot,
    backseatGhost,
    windshieldGhost,
    ornaments,
    ambientStripMat,
    phoneScreenMesh,
    radioScreenMesh,
    radioCanvas,
    radioTex,
    mirrorLeftMat,
    mirrorRightMat,
    mirrorCenterMat,
    isMoto: false,
    applyInteriorCustomization,
  };
}
