import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';
import { WorldHotspot } from './OpenWorld';
import { createGasPylonSign, createParkWoodenSign } from './SignFactory';
import { buildTraditionalThaiHouse } from './ThaiLandmarks';
import { buildInstancedCoconutPalms, PalmPlacement } from '../graphics/CoconutPalm';
import { displaceRockGeometry } from '../graphics/Noise';

function makeBannerTex(bg: string, border: string, line1: string, line2: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 168);
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 42px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 256, 86);
  ctx.fillStyle = '#f4d37e';
  ctx.font = '600 26px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(line2, 256, 144);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. ตลาดสดชาวบ้าน (Thai Roadside Village Market at Z = 275, East side of Highway 104)
 * - 6 colorful canvas-canopy stalls with fresh fruit/produce crates
 * - Hanging warm emissive market string bulbs
 * - Solid Box3 colliders so vehicles CANNOT drive through stalls!
 * - Street-Food Shop Hotspot + Delivery Side-Job Board Hotspot!
 */
export function buildThaiVillageMarket(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const zCenter = 275;
  const rx = getRoadCenterX(zCenter);
  const ry = getRoadElevation(zCenter);
  const baseX = rx + 21;

  // Paved market plaza connecting directly to the highway
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 62), mats.concrete);
  plaza.position.set(rx + 20, ry + 0.06, zCenter);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Market Entrance Archway & Signboard facing the highway — SOLID steel frame at z ± 5.2 (zero floating sign!)
  const steelMat = mats.darkSteel;
  for (const sz of [zCenter - 5.2, zCenter + 5.2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8), steelMat);
    post.position.set(rx + 7.8, ry + 3.1, sz);
    post.castShadow = true;
    g.add(post);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(rx + 7.4, ry, sz - 0.4),
        new THREE.Vector3(rx + 8.2, ry + 6.2, sz + 0.4)
      )
    );
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 10.8), steelMat);
  archBeam.position.set(rx + 7.8, ry + 6.1, zCenter);
  g.add(archBeam);

  const archTex = makeBannerTex('#9c2c1e', '#f4d37e', 'ตลาดสดชาวบ้าน กม.2', 'ส้มตำ · เนื้อสด · มะม่วง · งานส่งของ');
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.85, 9.8),
    [
      new THREE.MeshBasicMaterial({ map: archTex }),
      new THREE.MeshBasicMaterial({ map: archTex }),
      steelMat,
      steelMat,
      steelMat,
      steelMat,
    ]
  );
  archSign.position.set(rx + 7.8, ry + 5.15, zCenter);
  g.add(archSign);

  // Thai Rural Hand-Crank Glass Fuel Pump (ตู้ปั๊มหลอดแก้วมือหมุนสีแดง-เหลือง!) beside Market entrance
  const handPump = createThaiHandCrankPump(mats);
  handPump.position.set(rx + 9.2, ry + 0.14, zCenter - 22);
  g.add(handPump);
  hotspots.push({
    id: 'market_hand_pump',
    type: 'fuel',
    position: new THREE.Vector3(rx + 9.2, ry, zCenter - 22),
    radius: 6.5,
    label: 'เติมน้ำมันปั๊มหลอดชาวบ้าน (เต็มถัง)',
    sublabel: 'ปั๊มหลอดมือหมุนหน้าตลาดสด กม.2',
  });

  // 6 Colorful Thai Street-Market Stalls arranged in 2 tidy rows!
  const canopyColors = [0xc23c2b, 0x1e6b48, 0xd48a28, 0x2a5c8a, 0xa8385a, 0xb8522b];
  const fruitColors = [0xf2c94c, 0x27ae60, 0xeb5757, 0xf2994a, 0x9b51e0, 0x56ccf2];
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4628, roughness: 0.8 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffefc2,
    emissive: 0xffbe52,
    emissiveIntensity: 2.2,
  });

  const stallSpots: Array<[number, number]> = [
    [baseX - 3, zCenter - 18],
    [baseX - 3, zCenter - 4],
    [baseX - 3, zCenter + 10],
    [baseX + 7, zCenter - 18],
    [baseX + 7, zCenter - 4],
    [baseX + 7, zCenter + 10],
  ];

  stallSpots.forEach(([sx, sz], idx) => {
    const sg = new THREE.Group();
    const canColor = canopyColors[idx % canopyColors.length];
    const fColor = fruitColors[idx % fruitColors.length];

    // Wooden counter table + 4 corner poles
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.86, 5.2), woodMat);
    table.position.y = 0.43;
    table.castShadow = true;
    table.receiveShadow = true;
    sg.add(table);

    for (const px of [-1.55, 1.55]) {
      for (const pz of [-2.45, 2.45]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.9, 6), steelMat);
        pole.position.set(px, 1.45, pz);
        sg.add(pole);
      }
    }

    // Slanted colorful market canopy roof
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.14, 6.2),
      new THREE.MeshStandardMaterial({ color: canColor, roughness: 0.78 })
    );
    canopy.position.y = 2.95;
    canopy.rotation.z = idx < 3 ? 0.12 : -0.12;
    canopy.castShadow = true;
    sg.add(canopy);

    // Crates filled with colorful Thai produce / street food trays!
    const fMat = new THREE.MeshStandardMaterial({ color: fColor, roughness: 0.65 });
    for (const cz of [-1.6, 0, 1.6]) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 1.2), mats.woodDeck);
      crate.position.set(idx < 3 ? -0.9 : 0.9, 0.96, cz);
      sg.add(crate);
      for (let f = 0; f < 4; f++) {
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), fMat);
        fruit.position.set(
          (idx < 3 ? -0.9 : 0.9) + ((f % 2) - 0.5) * 0.4,
          1.14,
          cz + (Math.floor(f / 2) - 0.5) * 0.42
        );
        sg.add(fruit);
      }
    }

    // Warm hanging bulb underneath stall awning
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bulbMat);
    bulb.position.set(idx < 3 ? -1.4 : 1.4, 2.65, 0);
    sg.add(bulb);

    sg.position.set(sx, ry + 0.14, sz);
    g.add(sg);

    // Solid collider so vehicles CANNOT clip through market stalls!
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(sx - 1.8, ry, sz - 2.7),
        new THREE.Vector3(sx + 1.8, ry + 3.0, sz + 2.7)
      )
    );
  });

  // 1) Interactive Market Street-Food Shop Hotspot
  hotspots.push({
    id: 'thai_village_market',
    type: 'market',
    position: new THREE.Vector3(baseX - 7.0, ry, zCenter - 4),
    radius: 7.5,
    label: 'ซื้อของกินตลาดสดชาวบ้าน (ส้มตำ · มะม่วง · ชาไทย)',
    sublabel: 'อาหารท้องถิ่นและผลไม้สดริมทางหลวง 104',
  });

  // 2) Interactive Parcel Delivery Job Board Hotspot! (Framed cleanly with wooden stand!)
  const jobSign = createParkWoodenSign('#1e563b', 'รับงานส่งของด่วน', 'ค่าจ้าง ฿420 – ฿1,150', 3.0, 1.35);
  jobSign.position.set(rx + 11.4, ry + 0.14, zCenter + 21);
  jobSign.rotation.y = -Math.PI / 2;
  g.add(jobSign);
  hotspots.push({
    id: 'market_delivery_job',
    type: 'job',
    position: new THREE.Vector3(rx + 10.5, ry, zCenter + 21),
    radius: 6.5,
    label: 'รับงานขับรถส่งของ (รับเงิน ฿420–฿1,150)',
    sublabel: 'ขับส่งพัสดุไปวัด ภูเขา ประภาคาร หรืออ่าวใต้',
  });

  return g;
}

/**
 * Classic Thai Rural Hand-Crank Glass-Tube Fuel Dispenser (ปั๊มหลอดแก้วมือหมุน)
 */
export function createThaiHandCrankPump(mats: PBRMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0xc22b20, roughness: 0.42 })
  );
  base.position.y = 0.575;
  base.castShadow = true;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.68, 10),
    new THREE.MeshStandardMaterial({ color: 0xffd252, transparent: true, opacity: 0.72, roughness: 0.15 })
  );
  glass.position.y = 1.48;
  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 0.25, 10),
    new THREE.MeshStandardMaterial({ color: 0xe6a23c, roughness: 0.35 })
  );
  cap.position.y = 1.94;
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), mats.concrete);
  stand.position.y = 0.07;
  g.add(stand, base, glass, cap);
  return g;
}

/**
 * 2b. Thai Canal Bridge ("คลองทางไกล" at Z=236) + Side-Road #1: Rice Paddy & Traditional Thai Village Lane (Z=335, West!)
 */
export function buildCanalBridgeAndRiceVillage(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();

  // 1) Concrete Thai Canal Bridge railings & blue canal stream crossing under Z = 236
  const bz = 236;
  const brx = getRoadCenterX(bz);
  const bry = getRoadElevation(bz);
  const canalWater = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 14),
    new THREE.MeshStandardMaterial({ color: 0x2a7a88, roughness: 0.18, metalness: 0.2 })
  );
  canalWater.rotation.x = -Math.PI / 2;
  canalWater.position.set(brx, bry - 0.18, bz);
  g.add(canalWater);

  const railMat = new THREE.MeshStandardMaterial({ color: 0xeae5d9, roughness: 0.75 });
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.95, 16), railMat);
    wall.position.set(brx + side * 6.0, bry + 0.48, bz);
    wall.castShadow = true;
    g.add(wall);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(brx + side * 6.0 - 0.25, bry, bz - 8.1),
        new THREE.Vector3(brx + side * 6.0 + 0.25, bry + 1.1, bz + 8.1)
      )
    );
  }
  const bridgeSign = createParkWoodenSign('#1b573b', 'สะพานคลองทางไกล', 'โปรดลดความเร็ว · ชมวิวทุ่งนา', 2.6, 1.1);
  bridgeSign.position.set(brx - 8.2, bry, bz - 8.5);
  bridgeSign.rotation.y = Math.PI;
  g.add(bridgeSign);

  // 2) Side-Road #1 Turn-off West at Z = 340 -> Lush Green-Gold Thai Rice Paddies + Stilt House + Sugar Palms!
  const vz = 340;
  const vrx = getRoadCenterX(vz);
  const vry = getRoadElevation(vz);
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x9c805c, roughness: 0.96 });
  const lane = new THREE.Mesh(new THREE.BoxGeometry(46, 0.12, 7.2), dirtMat);
  lane.position.set(vrx - 28, vry + 0.04, vz);
  lane.receiveShadow = true;
  g.add(lane);

  // Vibrant Thai Rice Paddy Plots (นาข้าวเขียวทอง + คันนา) north & south of the village lane
  const riceMatA = new THREE.MeshStandardMaterial({ color: 0x6ea336, roughness: 0.88 });
  const riceMatB = new THREE.MeshStandardMaterial({ color: 0xc2b238, roughness: 0.88 });
  const bundMat = new THREE.MeshStandardMaterial({ color: 0x6b563c, roughness: 0.95 });
  for (const [px, pz, mat] of [
    [vrx - 26, vz - 18, riceMatA],
    [vrx - 46, vz - 18, riceMatB],
    [vrx - 26, vz + 18, riceMatB],
    [vrx - 46, vz + 18, riceMatA],
  ] as Array<[number, number, THREE.Material]>) {
    const plot = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.24, 22), mat);
    plot.position.set(px, vry + 0.12, pz);
    plot.receiveShadow = true;
    g.add(plot);
    const bund = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.28, 0.8), bundMat);
    bund.position.set(px, vry + 0.16, pz + 11.2);
    g.add(bund);
  }

  // Iconic Tall Thai Sugar Palms (ต้นตาลโตนดกลางทุ่งนา!)
  const palmTrunk = new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.92 });
  const palmCrown = new THREE.MeshStandardMaterial({ color: 0x2f5e2c, roughness: 0.86 });
  for (const [tx, tz] of [
    [vrx - 16, vz - 28],
    [vrx - 36, vz - 30],
    [vrx - 54, vz - 14],
    [vrx - 34, vz + 29],
    [vrx - 52, vz + 25],
  ]) {
    const h = 11.5 + ((Math.abs(tx) * 3) % 4);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, h, 7), palmTrunk);
    tr.position.set(tx, vry + h / 2, tz);
    tr.castShadow = true;
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.0, 0), palmCrown);
    cr.position.set(tx, vry + h + 0.3, tz);
    cr.scale.set(1.25, 0.72, 1.25);
    g.add(tr, cr);
  }

  // Traditional Raised Teak Thai Stilt House + Wooden Rice-Field Hut (กระท่อมปลายนา)
  g.add(buildTraditionalThaiHouse(vrx - 52, vz, 1, mats, colliders));
  const villageSign = createParkWoodenSign('#4f6b28', 'ซอยหมู่บ้านทุ่งนา', 'ชมทุ่งนาข้าว · ถ่ายรูปเรือนไทย', 2.8, 1.25);
  villageSign.position.set(vrx - 11.5, vry, vz - 6.5);
  villageSign.rotation.y = Math.PI;
  g.add(villageSign);

  hotspots.push({
    id: 'landmark_rice_village',
    type: 'landmark',
    landmarkId: 'rice_village',
    position: new THREE.Vector3(vrx - 38, vry, vz),
    radius: 9.0,
    label: 'เช็กอิน "หมู่บ้านทุ่งนา & เรือนไทย"',
    sublabel: 'บรรยากาศชนบทไทยแท้ + จุดตั้งแคมป์สุดเงียบสงบ',
  });

  return g;
}

/**
 * Realistic 3D Thai Car Wash Bay Building ("โรงล้างรถอัดฉีด"):
 * Steel H-columns, sloped corrugated roof, glowing bay LED tubes, tiled splash partition walls,
 * central floor drainage grate, coin-op high-pressure washer cabinet, coiled hose reel,
 * overhead swinging boom arm, soap barrels & clean illuminated roof fascia sign!
 */
export function buildThaiCarWashBay(mats: PBRMaterialSet): THREE.Group {
  const g = new THREE.Group();

  // 1. Wet Concrete Wash Bay Floor + Central Dark Steel Drainage Grate + Safety Stripes
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(6.4, 0.16, 8.4),
    new THREE.MeshStandardMaterial({ color: 0x626b73, roughness: 0.32, metalness: 0.12 })
  );
  floor.position.y = 0.08;
  floor.receiveShadow = true;
  g.add(floor);

  const grate = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.04, 6.2),
    new THREE.MeshStandardMaterial({ color: 0x22272c, roughness: 0.55, metalness: 0.65 })
  );
  grate.position.set(0, 0.165, 0);
  g.add(grate);

  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 });
  for (const sx of [-2.45, 2.45]) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 7.6), stripeMat);
    line.position.set(sx, 0.17, 0);
    g.add(line);
  }

  // 2. Sturdy Steel H-Columns + Sloped Corrugated Roof + Cool-White Bay LED Tubes
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x2d3748, metalness: 0.62, roughness: 0.38 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1c5d78, metalness: 0.35, roughness: 0.45 });
  const fasciaMat = new THREE.MeshStandardMaterial({ color: 0x0f3d52, roughness: 0.4 });
  for (const [px, pz] of [[-2.9, -3.7], [2.9, -3.7], [-2.9, 3.7], [2.9, 3.7]]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 0.24), steelMat);
    col.position.set(px, 1.98, pz);
    col.castShadow = true;
    g.add(col);
  }

  const roof = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 8.8), roofMat);
  roof.position.set(0, 3.95, 0);
  roof.castShadow = true;
  g.add(roof);

  // Clean Front & Rear Roof Fascia Trim + Crisp Thai "โรงล้างรถอัดฉีด · CAR WASH" Signboard!
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.62, 8.9), fasciaMat);
  fascia.position.set(0, 3.68, 0);
  g.add(fascia);

  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 128;
  const sctx = sc.getContext('2d')!;
  sctx.fillStyle = '#0c4a6e';
  sctx.fillRect(0, 0, 512, 128);
  sctx.fillStyle = '#38bdf8';
  sctx.fillRect(0, 114, 512, 14);
  sctx.fillStyle = '#ffffff';
  sctx.font = '800 44px "IBM Plex Sans Thai", sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('โรงล้างรถอัดฉีด · CAR WASH', 256, 58);
  sctx.fillStyle = '#fde047';
  sctx.font = '700 24px "IBM Plex Sans Thai", sans-serif';
  sctx.fillText('ฉีดน้ำแรงดันสูง · โฟมฟองน้ำ · เงาวับ ฿60', 256, 98);
  const signTex = new THREE.CanvasTexture(sc);
  signTex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0x164e63,
    emissiveMap: signTex,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  for (const [sz, ry] of [[-4.48, Math.PI], [4.48, 0]] as const) {
    const board = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.85), signMat);
    board.position.set(0, 3.72, sz);
    board.rotation.y = ry;
    g.add(board);
  }

  // Overhead Glowing LED Tube Lights + Overhead Swinging Hose Boom Arm!
  const ledMat = new THREE.MeshBasicMaterial({ color: 0xeef9ff });
  for (const lx of [-1.4, 1.4]) {
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 5.8), ledMat);
    tube.position.set(lx, 3.36, 0);
    g.add(tube);
  }
  const boomArm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 8), steelMat);
  boomArm.rotation.z = Math.PI / 2;
  boomArm.position.set(1.2, 3.18, 0);
  const hangingHose = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.65, 8),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45 })
  );
  hangingHose.position.set(2.45, 2.35, 0);
  g.add(boomArm, hangingHose);

  // 3. Tiled Side Splash Partition Walls (Concrete Base + Light-Blue Ceramic Tile Wall + Chrome Trim)
  const tileMat = new THREE.MeshStandardMaterial({ color: 0xb8dce8, roughness: 0.25, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2e8, metalness: 0.8, roughness: 0.25 });
  for (const sx of [-3.02, 3.02]) {
    const baseCurb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 7.3), mats.concrete);
    baseCurb.position.set(sx, 0.36, 0);
    const tileWall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.15, 7.1), tileMat);
    tileWall.position.set(sx, 1.7, 0);
    tileWall.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 7.2), trimMat);
    cap.position.set(sx, 2.8, 0);
    g.add(baseCurb, tileWall, cap);
  }

  // 4. Authentic Coin-Op High-Pressure Washer Cabinet + Coiled Hose Reel + Blue Foam Drum + Yellow Bucket!
  const cabinet = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 1.35, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.32 })
  );
  cabinet.position.set(-2.68, 1.35, -1.6);
  const cabScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.28, 0.42),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
  );
  cabScreen.position.set(-2.68, 1.68, -1.6);
  const hoseReel = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.055, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
  );
  hoseReel.rotation.y = Math.PI / 2;
  hoseReel.position.set(-2.66, 1.25, -0.45);

  const soapDrum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.26, 0.78, 12),
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 })
  );
  soapDrum.position.set(2.52, 0.55, 2.4);
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.14, 0.32, 10),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 })
  );
  bucket.position.set(2.48, 0.32, 1.72);
  g.add(cabinet, cabScreen, hoseReel, soapDrum, bucket);

  const bayLight = new THREE.PointLight(0xe0f5ff, 3.2, 16, 1.5);
  bayLight.position.set(0, 3.1, 0);
  g.add(bayLight);

  return g;
}

/**
 * 2c. Reusable Thai Community Gas Station (Used for Station #2 at Z=1360 & Station #3 + Car Wash at Z=2720!)
 */
export function buildCommunityGasStation(
  z: number,
  side: -1 | 1,
  title: string,
  subtitle: string,
  includeCarWash: boolean,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const baseX = rx + side * 20;

  const pad = new THREE.Mesh(new THREE.BoxGeometry(32, 0.16, 46), mats.concrete);
  pad.position.set(baseX - side * 2, ry + 0.06, z);
  pad.receiveShadow = true;
  g.add(pad);

  // Thai PTT-Inspired Sloped Canopy with Warm Blue/Green & Gold Accent Trim
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(12, 0.75, 16),
    new THREE.MeshStandardMaterial({ color: side < 0 ? 0x1e5c82 : 0x1e563b, roughness: 0.42 })
  );
  canopy.position.set(baseX - side * 2, ry + 4.9, z);
  canopy.castShadow = true;
  g.add(canopy);

  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.2, 16.2),
    new THREE.MeshStandardMaterial({ color: 0xf0ad24, emissive: 0x704b08, emissiveIntensity: 0.4, roughness: 0.35 })
  );
  trim.position.set(baseX - side * 2, ry + 4.55, z);
  g.add(trim);

  for (const pz of [z - 4.2, z + 4.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.7, 0.5), mats.plasterWall);
    col.position.set(baseX - side * 2, ry + 2.35, pz);
    g.add(col);
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 1.78, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xd94832, roughness: 0.35 })
    );
    pump.position.set(baseX - side * 2, ry + 1.0, pz + 0.9);
    g.add(pump);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(baseX - side * 2 - 0.7, ry - 0.4, pz - 1.4),
        new THREE.Vector3(baseX - side * 2 + 0.7, ry + 4.8, pz + 1.6)
      )
    );
  }

  // Zero-Occlusion Pylon Sign with Digital Fuel Prices!
  const pylon = createGasPylonSign(title, subtitle, side < 0 ? '#1e5c82' : '#1e563b');
  pylon.position.set(rx + side * 9.5, ry + 0.08, z - 17);
  g.add(pylon);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(rx + side * 9.5 - 2.0, ry, z - 17.5),
      new THREE.Vector3(rx + side * 9.5 + 2.0, ry + 8.5, z - 16.5)
    )
  );

  const glow = new THREE.PointLight(0xffe1b0, 3.0, 26, 1.5);
  glow.position.set(baseX - side * 2, ry + 4.2, z);
  g.add(glow);

  hotspots.push({
    id: `gas_station_${z}`,
    type: 'fuel',
    position: new THREE.Vector3(baseX - side * 5.2, ry, z),
    radius: 7.5,
    label: `เติมน้ำมันเต็มถัง (${title})`,
    sublabel: 'ดีเซล · แก๊สโซฮอล์ 95 · ซื้อแกลลอนสำรองได้ที่ร้าน',
  });

  // Realistic 3D Thai Car Wash Bay Building (โรงล้างรถอัดฉีดจริง!)
  if (includeCarWash) {
    const wx = baseX + side * 7.5;
    const wz = z + 11;
    const washBay = buildThaiCarWashBay(mats);
    washBay.position.set(wx, ry + 0.06, wz);
    g.add(washBay);
    hotspots.push({
      id: `carwash_${z}`,
      type: 'carwash',
      position: new THREE.Vector3(wx, ry, wz),
      radius: 7.5,
      label: 'เข้าโรงล้างรถอัดฉีด (ล้างรถจริง ฿60)',
      sublabel: 'ลากสายยางฉีดน้ำ -> ขัดฟองน้ำ -> ล้างสะอาดเงาวับ!',
    });
  }

  return g;
}

/**
 * 2d. Off-Road Hilltop Camping Turn-Off (Side-Road #2 at Z=1020) + Hillside Tea Terraces!
 */
export function buildHilltopCampTurnoff(
  mats: PBRMaterialSet,
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 1020;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);

  // Dirt trail leading west to a flat pine hilltop camping meadow
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x8f6b47, roughness: 0.96 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(38, 0.16, 26), dirtMat);
  pad.position.set(rx - 24, ry + 0.05, z);
  pad.receiveShadow = true;
  g.add(pad);

  // Sculpted Hillside Tea Terraces (ไร่ชาขั้นบันไดสีเขียวสด) along Z = 935..985!
  const teaMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.88 });
  for (let row = 0; row < 5; row++) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 42), teaMat);
    strip.position.set(rx - 14 - row * 3.4, ry + 0.4 + row * 0.55, 960);
    g.add(strip);
  }

  const sign = createParkWoodenSign('#2c4a3e', 'ลานกางเต็นท์ยอดดอย', 'ทางลูกรัง · กด [B] กางเต็นท์ย่างเนื้อ!', 3.4, 1.35);
  sign.position.set(rx - 12, ry + 0.08, z - 10);
  sign.rotation.y = Math.PI;
  g.add(sign);

  hotspots.push({
    id: 'landmark_hilltop_camp',
    type: 'landmark',
    landmarkId: 'hilltop_camp',
    position: new THREE.Vector3(rx - 28, ry, z),
    radius: 9.0,
    label: 'เช็กอิน "ลานกางเต็นท์ยอดดอย"',
    sublabel: 'จุดกางเต็นท์ชมทะเลหมอก & ย่างเนื้อสุดชิล!',
  });

  return g;
}

/**
 * 2e. Zone 5 Coastal Fishing Village & Seafood Market ("หมู่บ้านชาวประมง สะพานปลา" at Z = 2280 — fills the 1.4 km dead zone!)
 */
export function buildFishingVillageAndPier(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 2280;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);

  const plaza = new THREE.Mesh(new THREE.BoxGeometry(34, 0.16, 68), mats.concrete);
  plaza.position.set(rx + 18, ry + 0.05, z);
  plaza.receiveShadow = true;
  g.add(plaza);

  const sign = createParkWoodenSign('#1c6078', 'หมู่บ้านชาวประมง สะพานปลา', 'ซีฟู้ดสดย่างแคมป์ · คาเฟ่ไม้ไผ่ · ปั๊มหลอด', 4.2, 1.5);
  sign.position.set(rx + 9.2, ry + 0.1, z - 24);
  sign.rotation.y = Math.PI;
  g.add(sign);

  // 3 Wooden Stilt Fisherman Huts & Bamboo Seafood Canopy Stalls
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.85 });
  const roofColors = [0x246a87, 0xb84a2b, 0x2a6648];
  for (let i = 0; i < 3; i++) {
    const hz = z - 14 + i * 14;
    const hx = rx + 22;
    const hut = new THREE.Mesh(new THREE.BoxGeometry(5.8, 3.0, 7.6), woodMat);
    hut.position.set(hx, ry + 1.5, hz);
    hut.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(5.2, 1.8, 4),
      new THREE.MeshStandardMaterial({ color: roofColors[i], roughness: 0.65 })
    );
    roof.position.set(hx, ry + 3.85, hz);
    roof.rotation.y = Math.PI / 4;
    g.add(hut, roof);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(hx - 3.0, ry, hz - 3.9),
        new THREE.Vector3(hx + 3.0, ry + 4.5, hz + 3.9)
      )
    );
  }

  // Hand-crank rural pump #2 at the Fishing Village!
  const pump2 = createThaiHandCrankPump(mats);
  pump2.position.set(rx + 10.5, ry + 0.14, z + 22);
  g.add(pump2);
  hotspots.push({
    id: 'fishing_village_pump',
    type: 'fuel',
    position: new THREE.Vector3(rx + 10.5, ry, z + 22),
    radius: 6.5,
    label: 'เติมน้ำมันปั๊มหลอดหมู่บ้านประมง',
    sublabel: 'เติมเต็มถังก่อนมุ่งหน้าสู่อ่าวใต้',
  });

  // Seafood Market & Fresh Meat/Prawn Buying Hotspot!
  hotspots.push({
    id: 'fishing_village_market',
    type: 'market',
    position: new THREE.Vector3(rx + 14.5, ry, z),
    radius: 7.5,
    label: 'ซื้อซีฟู้ดสด & ของกินสะพานปลา',
    sublabel: 'กุ้งแม่น้ำ · หมูสามชั้น · ส้มตำ · น้ำมะพร้าวสด',
  });

  // Fishing Pier #2 Hotspot!
  hotspots.push({
    id: 'fishing_village_fish',
    type: 'fish',
    position: new THREE.Vector3(rx + 28, ry, z + 14),
    radius: 8.0,
    label: 'ตกปลาทะเลสะพานปลาชาวประมง',
    sublabel: 'จับปลาเก๋า/ปูม้า ขายรับเงิน ฿ ทันที!',
  });

  return g;
}

/**
 * 2. Zone 3 Hillside Drip Coffee Bar: "ดอยหมอก คาเฟ่" (Z = 930, West side of Highway 104)
 * Restores Energy & Hydration quickly with warm Thai mountain cafe ambience!
 */
export function buildDoiMokCafe(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 930;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const cx = rx - 15.5;

  // Raised wooden viewing deck overlooking pine valley
  const deck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.34, 18), mats.woodDeck);
  deck.position.set(cx, ry + 0.16, z);
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);

  // Cozy coffee counter cabin + corrugated awning
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x4f3522, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2c4a3e, roughness: 0.65 });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.15, 7.6), woodDark);
  counter.position.set(cx - 2.6, ry + 0.9, z);
  counter.castShadow = true;
  g.add(counter);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(cx - 5.0, ry, z - 4.0),
      new THREE.Vector3(cx - 0.3, ry + 3.4, z + 4.0)
    )
  );

  // Awning posts + pitched cafe roof
  for (const px of [cx - 4.8, cx + 1.2]) {
    for (const pz of [z - 4.2, z + 4.2]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 3.2, 6), woodDark);
      post.position.set(px, ry + 1.75, pz);
      g.add(post);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 9.6), roofMat);
  roof.position.set(cx - 1.8, ry + 3.45, z);
  roof.rotation.z = -0.14;
  roof.castShadow = true;
  g.add(roof);

  // Warm café signboard
  const signTex = makeBannerTex('#2c4a3e', '#f4d37e', 'ดอยหมอก คาเฟ่', 'กาแฟดริป · ชาเขียว · พักง่วง ฿45');
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.3, 4.4),
    [new THREE.MeshBasicMaterial({ map: signTex }), new THREE.MeshBasicMaterial({ map: signTex }), woodDark, woodDark, woodDark, woodDark]
  );
  sign.position.set(cx + 1.3, ry + 3.9, z);
  g.add(sign);

  // Two tiny warm coffee string bulbs
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xffefc2, emissive: 0xffb84d, emissiveIntensity: 2.2 });
  for (const bz of [-2.4, 2.4]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), bulbMat);
    b.position.set(cx + 0.8, ry + 2.95, z + bz);
    g.add(b);
  }

  hotspots.push({
    id: 'doi_mok_cafe',
    type: 'coffee',
    position: new THREE.Vector3(cx + 1.8, ry + 0.2, z),
    radius: 7.0,
    label: 'ดื่มกาแฟดริป "ดอยหมอก คาเฟ่" (฿45)',
    sublabel: 'ฟื้นพลังงาน +55% และความสดชื่น +35% ทันที!',
  });

  return g;
}

/**
 * 3. Zone 5 Extended Coastal Bay Landmark: "แหลมชมตะวัน อ่าวใต้" (Z = 3150, total highway = 3.4 km!)
 * + Scenic Offshore Tropical Island "เกาะทางไกล" + Long-tail Boat Excursion Pier!
 */
export function buildSouthernSunsetBay(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 3150;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(20, 0.28, 36), mats.woodDeck);
  deck.position.set(rx + 16, ry + 0.14, z);
  deck.receiveShadow = true;
  g.add(deck);

  const board = createParkWoodenSign('#8c3821', 'แหลมชมตะวัน · อ่าวใต้', 'LANDMARK ปลายทาง 3.4 กม.', 4.0, 1.5);
  board.position.set(rx + 23, ry + 0.14, z - 10);
  board.rotation.y = -Math.PI / 2;
  g.add(board);

  // Decorative Sunset Gazebo Pavilion at the cliff edge
  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c381f, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x993220, roughness: 0.58 });
  for (const px of [rx + 18, rx + 24]) {
    for (const pz of [z + 4, z + 12]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), postMat);
      col.position.set(px, ry + 1.6, pz);
      g.add(col);
      colliders.push(new THREE.Box3(new THREE.Vector3(px - 0.3, ry, pz - 0.3), new THREE.Vector3(px + 0.3, ry + 3.2, pz + 0.3)));
    }
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.2, 4), roofMat);
  roof.position.set(rx + 21, ry + 4.1, z + 8);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  // Dramatic Krabi / Phang-Nga Limestone Karst Tropical Island ("เกาะทางไกล") rising out of the turquoise sea!
  const islandX = rx + 118;
  const islandZ = z - 36;
  const sandMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 36, 3.2, 22),
    new THREE.MeshStandardMaterial({ color: 0xe8d6aa, roughness: 0.92 })
  );
  sandMesh.position.set(islandX, 0.75, islandZ);
  g.add(sandMesh);

  // Noise-Displaced Organic Limestone Karst Twin Peaks (replaces sharp basic cone!)
  const karstMat = new THREE.MeshStandardMaterial({ color: 0x5c5b52, roughness: 0.94 });
  const jungleMat = new THREE.MeshStandardMaterial({ color: 0x2f5e2e, roughness: 0.9 });
  const peakA = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 3.1, 0.34, true), karstMat);
  peakA.position.set(islandX + 3, 10.2, islandZ - 4);
  peakA.scale.set(17, 16, 15);
  const capA = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 6.2, 0.28, true), jungleMat);
  capA.position.set(islandX + 3, 14.5, islandZ - 4);
  capA.scale.set(14.5, 8.5, 13);

  const peakB = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 8.4, 0.38, true), karstMat);
  peakB.position.set(islandX - 11, 6.8, islandZ + 8);
  peakB.scale.set(11, 10.5, 10);
  const capB = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 2.7, 0.26, true), jungleMat);
  capB.position.set(islandX - 11, 10.2, islandZ + 8);
  capB.scale.set(9.5, 5.5, 8.8);
  g.add(peakA, capA, peakB, capB);
  // High-Detail Curved Feathered Coconut Palms ringing the Tropical Island shoreline!
  const islandPalms: PalmPlacement[] = [];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    islandPalms.push({
      x: islandX + Math.cos(ang) * 19,
      y: 2.35,
      z: islandZ + Math.sin(ang) * 19,
      scale: 1.05 + (i % 3) * 0.14,
      yaw: -ang, // lean outward gracefully over the turquoise sea!
    });
  }
  g.add(buildInstancedCoconutPalms(islandPalms));

  // Boat Pier Signpost & Long-tail Boat Excursion Hotspot! (Zero occlusion wooden sign!)
  const pierBoard = createParkWoodenSign('#1c6078', 'เรือไป "เกาะทางไกล"', 'ค่าตั๋ว ฿150 · ดำน้ำเก็บมุก!', 3.6, 1.35);
  pierBoard.position.set(rx + 25.0, ry + 0.14, z - 2);
  pierBoard.rotation.y = -Math.PI / 2;
  g.add(pierBoard);

  // Sculpted Traditional Thai Long-Tail Boat (เรือหางยาวแท้ ๆ หัวเรือเชิดผูกผ้า 3 สี + หลังคาผ้าใบ!)
  const boat = new THREE.Group();
  const hullWood = new THREE.MeshStandardMaterial({ color: 0x6b3f22, roughness: 0.72 });
  const hullTrim = new THREE.MeshStandardMaterial({ color: 0x1e6b8c, roughness: 0.55 });
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, -3.8);
  hullShape.quadraticCurveTo(1.25, -1.6, 1.15, 1.4);
  hullShape.quadraticCurveTo(0.8, 3.1, 0, 4.1);
  hullShape.quadraticCurveTo(-0.8, 3.1, -1.15, 1.4);
  hullShape.quadraticCurveTo(-1.25, -1.6, 0, -3.8);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 0.65, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 2 });
  hullGeo.rotateX(Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, hullWood);
  hullMesh.position.y = 0.75;
  boat.add(hullMesh);

  // Colorful side gunwale stripe + upturned iconic prow post (หัวเรือเชิด) + 3-color Thai silk ribbons!
  const prow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 2.35, 8), hullWood);
  prow.position.set(0, 1.55, 3.85);
  prow.rotation.x = 0.42;
  boat.add(prow);
  for (const [ci, col] of [[0, 0xe6a23c], [1, 0xd93838], [2, 0x2da66e]] as Array<[number, number]>) {
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.85, 0.04),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })
    );
    rib.position.set((ci - 1) * 0.11, 1.75 - ci * 0.08, 4.05);
    rib.rotation.z = (ci - 1) * 0.2;
    boat.add(rib);
  }
  // Curved bamboo sunshade canopy + long stainless tail propeller shaft
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.15, 3.0, 10, 1, true, -Math.PI * 0.38, Math.PI * 0.76),
    hullTrim
  );
  shade.rotation.z = Math.PI / 2;
  shade.rotation.y = Math.PI / 2;
  shade.position.set(0, 1.35, -0.35);
  const tailShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 3.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xcfd4da, metalness: 0.88, roughness: 0.22 })
  );
  tailShaft.rotation.x = Math.PI / 2 + 0.22;
  tailShaft.position.set(0, 0.55, -4.4);
  boat.add(shade, tailShaft);
  boat.position.set(rx + 36, -0.05, z - 2);
  boat.rotation.y = Math.PI;
  g.add(boat);

  // End-of-road stone barrier blocks so player cannot fall off the cliff
  const endBar = new THREE.Mesh(new THREE.BoxGeometry(12, 1.1, 0.8), mats.stoneWall);
  endBar.position.set(getRoadCenterX(3382), getRoadElevation(3382) + 0.55, 3382);
  g.add(endBar);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(endBar.position.x - 6, endBar.position.y - 1, 3381.4),
      new THREE.Vector3(endBar.position.x + 6, endBar.position.y + 1.5, 3382.6)
    )
  );

  hotspots.push({
    id: 'island_excursion',
    type: 'island',
    position: new THREE.Vector3(rx + 24, ry, z - 4),
    radius: 7.5,
    label: 'นั่งเรือหางยาวไป "เกาะทางไกล" (฿150)',
    sublabel: 'พักผ่อนเต็มที่ + ลุ้นไข่มุกทะเลขายได้ ฿420–฿720!',
  });

  hotspots.push({
    id: 'landmark_sunset_bay',
    type: 'landmark',
    landmarkId: 'sunset_bay',
    position: new THREE.Vector3(rx + 16, ry, z + 6),
    radius: 8.5,
    label: 'เช็กอินแลนด์มาร์ค "แหลมชมตะวัน อ่าวใต้"',
    sublabel: 'ครบเส้นทางมหากาพย์ 3.4 กม.!',
  });

  return g;
}
