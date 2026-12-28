import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';
import { WorldHotspot } from './OpenWorld';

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

  // Market Entrance Archway & Signboard facing the highway!
  const steelMat = mats.darkSteel;
  for (const sz of [zCenter - 16, zCenter + 16]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5.4, 8), steelMat);
    post.position.set(rx + 7.8, ry + 2.7, sz);
    post.castShadow = true;
    g.add(post);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(rx + 7.4, ry, sz - 0.4),
        new THREE.Vector3(rx + 8.2, ry + 5.5, sz + 0.4)
      )
    );
  }
  const archTex = makeBannerTex('#9c2c1e', '#f4d37e', 'ตลาดสดชาวบ้าน กม.2', 'ส้มตำ · ข้าวเหนียวมะม่วง · ผลไม้ · งานส่งของ');
  const archSign = new THREE.Mesh(
    new THREE.BoxGeometry(0.2, 2.0, 9.2),
    [
      new THREE.MeshBasicMaterial({ map: archTex }),
      new THREE.MeshBasicMaterial({ map: archTex }),
      steelMat,
      steelMat,
      steelMat,
      steelMat,
    ]
  );
  archSign.position.set(rx + 7.8, ry + 5.2, zCenter);
  g.add(archSign);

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

  // 2) Interactive Parcel Delivery Job Board Hotspot!
  const boardTex = makeBannerTex('#1e563b', '#f4d37e', 'รับงานส่งของด่วน', 'ค่าจ้าง ฿420 – ฿1,150');
  const jobBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.8, 3.2),
    [
      new THREE.MeshBasicMaterial({ map: boardTex }),
      new THREE.MeshBasicMaterial({ map: boardTex }),
      steelMat,
      steelMat,
      steelMat,
      steelMat,
    ]
  );
  jobBoard.position.set(rx + 11.2, ry + 1.65, zCenter + 21);
  g.add(jobBoard);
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

  const archTex = makeBannerTex('#8c3821', '#f4d37e', 'แหลมชมตะวัน · อ่าวใต้', 'LANDMARK ปลายทาง 3.4 กม.');
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.65, 4.2), new THREE.MeshBasicMaterial({ map: archTex }));
  board.position.set(rx + 24, ry + 2.2, z - 10);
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

  // Scenic Offshore Tropical Island ("เกาะทางไกล") clearly visible across the turquoise bay!
  const islandX = rx + 115;
  const islandZ = z - 36;
  const sandMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 34, 3.6, 18),
    new THREE.MeshStandardMaterial({ color: 0xe6d3a5, roughness: 0.92 })
  );
  sandMesh.position.set(islandX, 0.8, islandZ);
  g.add(sandMesh);
  const hillMesh = new THREE.Mesh(
    new THREE.ConeGeometry(21, 18, 12),
    new THREE.MeshStandardMaterial({ color: 0x356134, roughness: 0.95 })
  );
  hillMesh.position.set(islandX + 2, 10.5, islandZ - 2);
  g.add(hillMesh);
  // Stylized Island Palms & Long-tail Boat Waiting at the Bay Pier
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f32, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e6b2e, roughness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const px = islandX + Math.cos(ang) * 18;
    const pz = islandZ + Math.sin(ang) * 18;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 7.5, 6), trunkMat);
    trunk.position.set(px, 5.2, pz);
    trunk.rotation.z = Math.cos(ang) * 0.14;
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), leafMat);
    crown.position.set(px - Math.cos(ang) * 0.5, 8.8, pz);
    crown.scale.set(1.25, 0.55, 1.25);
    g.add(trunk, crown);
  }

  // Boat Pier Signpost & Long-tail Boat Excursion Hotspot!
  const pierTex = makeBannerTex('#1c6078', '#f4d37e', 'เรือไป "เกาะทางไกล"', 'ค่าตั๋ว ฿150 · ดำน้ำเก็บมุก!');
  const pierBoard = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 1.5, 3.8),
    [new THREE.MeshBasicMaterial({ map: pierTex }), new THREE.MeshBasicMaterial({ map: pierTex }), postMat, postMat, postMat, postMat]
  );
  pierBoard.position.set(rx + 25.5, ry + 1.9, z - 2);
  g.add(pierBoard);

  // Floating decorative Thai long-tail boat beside the bay pier
  const boatHull = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.75, 6.4),
    new THREE.MeshStandardMaterial({ color: 0x704224, roughness: 0.7 })
  );
  boatHull.position.set(rx + 36, 0.35, z - 2);
  const boatRibbon = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 2.2, 6),
    new THREE.MeshStandardMaterial({ color: 0xe6a23c, roughness: 0.6 })
  );
  boatRibbon.position.set(rx + 36, 1.4, z - 5.2);
  boatRibbon.rotation.x = -0.35;
  g.add(boatHull, boatRibbon);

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
