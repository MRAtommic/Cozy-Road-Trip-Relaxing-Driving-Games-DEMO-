import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';
import { displaceRockGeometry } from '../graphics/Noise';
import { createParkWoodenSign, createSignCanvasTexture } from './SignFactory';
import { WorldHotspot } from './OpenWorld';

export interface ScenicWondersHandle {
  group: THREE.Group;
  update: (elapsed: number) => void;
}

function makeWaterfallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 256, 0);
  bg.addColorStop(0, 'rgba(65,165,195,0.0)');
  bg.addColorStop(0.15, 'rgba(130,210,232,0.82)');
  bg.addColorStop(0.5, 'rgba(225,246,255,0.95)');
  bg.addColorStop(0.85, 'rgba(130,210,232,0.82)');
  bg.addColorStop(1, 'rgba(65,165,195,0.0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 512);

  // Vertical cascading white foam streaks
  for (let i = 0; i < 65; i++) {
    const x = 28 + ((i * 37) % 200);
    const y = (i * 89) % 512;
    const h = 48 + ((i * 23) % 90);
    ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.12})`;
    ctx.fillRect(x, y, 4 + (i % 6), h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  return tex;
}

function makeMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  g.addColorStop(0, 'rgba(240,250,255,0.62)');
  g.addColorStop(0.55, 'rgba(210,236,248,0.22)');
  g.addColorStop(1, 'rgba(210,236,248,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/**
 * Builds 2 Unforgettable Thai Scenic Road-Trip Wonders:
 *  1) น้ำตกผาสน (Pha Son Mountain Waterfall at Z = 815) — sculpted rock cliff, scrolling cascading water,
 *     turquoise plunge pool, animated mist spray & refreshing rest hotspot!
 *  2) Giant Handcrafted "ทางไกล ♥ THAILAND" Scenic Photo Frame Landmarks at Mountain Overlook & Sunset Bay!
 */
export function buildScenicWonders(hotspots: WorldHotspot[]): ScenicWondersHandle {
  const group = new THREE.Group();

  // --- 1. PHA SON MOUNTAIN WATERFALL (น้ำตกผาสน at Z = 815, East cliff face right beside the S-curve!) ---
  const wz = 815;
  const wrx = getRoadCenterX(wz);
  const wry = getRoadElevation(wz);
  const cliffX = wrx + 19.5;

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x565a54, roughness: 0.94 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x345932, roughness: 0.9 });

  // Sculpted Layered Rock Cliff Flanking the Waterfall
  for (const [ox, oy, oz, sx, sy, sz, seed] of [
    [cliffX + 4.5, wry + 9.5, wz, 7.5, 11.5, 11.5, 1.8],
    [cliffX + 2.5, wry + 6.5, wz - 6.8, 5.2, 8.2, 5.8, 4.2],
    [cliffX + 2.5, wry + 6.8, wz + 6.8, 5.4, 8.6, 5.6, 7.1],
  ]) {
    const r = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), seed, 0.34, true), rockMat);
    r.position.set(ox, oy, oz);
    r.scale.set(sx, sy, sz);
    group.add(r);
  }
  const mossCap = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 9.3, 0.25, true), mossMat);
  mossCap.position.set(cliffX + 4.2, wry + 18.8, wz);
  mossCap.scale.set(8.2, 3.2, 11.5);
  group.add(mossCap);

  // Scrolling Animated Cascading Waterfall Ribbon (2 layered depth curtains!)
  const wfTex = makeWaterfallTexture();
  const wfMat = new THREE.MeshBasicMaterial({
    map: wfTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const curtainA = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 17.5), wfMat);
  curtainA.position.set(cliffX - 1.6, wry + 8.9, wz);
  curtainA.rotation.y = -Math.PI / 2;
  curtainA.rotation.z = 0.08;
  const curtainB = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 16.5), wfMat);
  curtainB.position.set(cliffX - 2.1, wry + 8.4, wz + 0.6);
  curtainB.rotation.y = -Math.PI / 2;
  curtainB.rotation.z = 0.14;
  group.add(curtainA, curtainB);

  // Turquoise Natural Plunge Pool + Foaming White Splash Ring at Waterfall Base!
  const pool = new THREE.Mesh(
    new THREE.CircleGeometry(6.8, 22),
    new THREE.MeshStandardMaterial({ color: 0x2ca9b8, roughness: 0.16, metalness: 0.22, transparent: true, opacity: 0.88 })
  );
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(cliffX - 4.2, wry + 0.16, wz);
  group.add(pool);

  // Swirling Mist Spray Billboards at Waterfall Impact Base
  const mistTex = makeMistTexture();
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistPlanes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const mp = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.4), mistMat);
    mp.position.set(cliffX - 2.8 - i * 0.4, wry + 1.8 + (i % 2) * 0.6, wz + (i - 1.5) * 1.4);
    mp.rotation.y = -Math.PI / 2 + (i - 1.5) * 0.28;
    group.add(mp);
    mistPlanes.push(mp);
  }

  // Park Sign beside Pha Son Waterfall
  const wfSign = createParkWoodenSign('#1b5869', 'น้ำตกผาสน', 'แวะล้างหน้าเติมความสดชื่น +40%!', 3.0, 1.3);
  wfSign.position.set(wrx + 9.2, wry, wz - 6.5);
  wfSign.rotation.y = Math.PI;
  group.add(wfSign);

  hotspots.push({
    id: 'waterfall_phason',
    type: 'waterfall',
    position: new THREE.Vector3(wrx + 11.5, wry, wz),
    radius: 8.5,
    label: 'ล้างหน้าน้ำตกผาสน & เช็กอิน (ฟรี!)',
    sublabel: 'เติมความสดชื่น +45% · น้ำดื่ม +45% · สวยน่าถ่ายรูป [P]!',
  });

  // --- 2. HANDCRAFTED "ทางไกล ♥ THAILAND" GIANT SCENIC PHOTO FRAMES (Park car & snap Polaroids!) ---
  const buildPhotoFrame = (x: number, y: number, z: number, rotY: number, subtitle: string) => {
    const fg = new THREE.Group();
    const frameWood = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.55 });
    const accent = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.45 });
    // Left, right, top & bottom thick Polaroid-style wooden frame posts (4.6m wide x 3.2m tall!)
    for (const sx of [-2.3, 2.3]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.4, 0.26), frameWood);
      p.position.set(sx, 1.7, 0);
      fg.add(p);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.34, 0.28), frameWood);
    topBar.position.set(0, 3.35, 0);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.52, 0.3), frameWood);
    botBar.position.set(0, 0.35, 0);
    fg.add(topBar, botBar);

    const capTex = createSignCanvasTexture(
      '#f4eee2',
      '#c85a32',
      [{ text: `ทางไกล  ♥  ${subtitle}`, color: '#1b1e22', size: 36 }],
      512,
      84
    );
    const cap = new THREE.Mesh(
      new THREE.PlaneGeometry(4.4, 0.44),
      new THREE.MeshBasicMaterial({ map: capTex, side: THREE.DoubleSide })
    );
    cap.position.set(0, 0.35, 0.16);
    const capBack = cap.clone();
    capBack.position.z = -0.16;
    capBack.rotation.y = Math.PI;
    // Little terracotta heart accent badge on top corner
    const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accent);
    heart.position.set(2.3, 3.65, 0);
    fg.add(cap, capBack, heart);

    fg.position.set(x, y, z);
    fg.rotation.y = rotY;
    group.add(fg);
  };

  buildPhotoFrame(getRoadCenterX(865) - 21.5, getRoadElevation(865) + 0.28, 865 + 4.5, Math.PI / 2, 'ดอยผาสน 820 ม.');
  buildPhotoFrame(getRoadCenterX(3150) + 24.5, getRoadElevation(3150) + 0.24, 3150 + 13, -Math.PI / 2, 'อ่าวใต้ 3.4 กม.');

  const update = (elapsed: number) => {
    wfTex.offset.y = elapsed * 0.95;
    mistPlanes.forEach((mp, idx) => {
      const s = 0.92 + Math.sin(elapsed * 2.6 + idx * 1.4) * 0.14;
      mp.scale.set(s, s, 1);
      mp.position.y = wry + 1.85 + Math.sin(elapsed * 2.2 + idx) * 0.24;
    });
  };

  return { group, update };
}
