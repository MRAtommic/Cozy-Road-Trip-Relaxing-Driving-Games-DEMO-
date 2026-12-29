import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { spawnModel } from './ModelLibrary';
import { buildInstancedTrees } from './Trees';
import { buildTraditionalThaiHouse, createThaiSpiritHouse } from './ThaiLandmarks';
import { createOverheadGantrySign } from './SignFactory';
import { CoolerItemDef } from '../ui/CoolerOrganizer';

export interface WalkInShopItem {
  id: string;
  coolerKind: CoolerItemDef['kind'];
  name: string;
  price: number;
  position: THREE.Vector3;
  shelfMesh: THREE.Group;
  cooldown: number;
}

export function createShopItemMesh(kind: CoolerItemDef['kind']): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'pork' || kind === 'beef' || kind === 'shrimp') {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.35 })
    );
    tray.position.y = 0.04;
    const meatHex = kind === 'pork' ? 0xd97a72 : kind === 'beef' ? 0x8f2420 : 0xea7c42;
    const meat = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.08, 0.2),
      new THREE.MeshStandardMaterial({ color: meatHex, roughness: 0.45 })
    );
    meat.position.y = 0.09;
    const wrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.43, 0.02, 0.29),
      new THREE.MeshStandardMaterial({ color: 0xe6f4ff, transparent: true, opacity: 0.42, roughness: 0.12 })
    );
    wrap.position.y = 0.14;
    g.add(tray, meat, wrap);
  } else if (kind === 'water') {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.85, roughness: 0.18 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.3 });
    for (const [bx, bz] of [[-0.08, -0.05], [0.08, -0.05], [-0.08, 0.05], [0.08, 0.05]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10), mat);
      b.position.set(bx, 0.14, bz);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.04, 8), capMat);
      cap.position.set(bx, 0.3, bz);
      g.add(b, cap);
    }
  } else if (kind === 'liquor' || kind === 'beer') {
    const glassCol = kind === 'liquor' ? 0x7c3f1d : 0x166534;
    const labelCol = kind === 'liquor' ? 0xfde68a : 0xfacc15;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.06, 0.24, 12),
      new THREE.MeshStandardMaterial({ color: glassCol, roughness: 0.14, metalness: 0.25 })
    );
    body.position.y = 0.12;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.048, 0.12, 10),
      new THREE.MeshStandardMaterial({ color: glassCol, roughness: 0.14, metalness: 0.25 })
    );
    neck.position.y = 0.29;
    const lbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.085, 12),
      new THREE.MeshStandardMaterial({ color: labelCol, roughness: 0.5 })
    );
    lbl.position.y = 0.13;
    g.add(body, neck, lbl);
  } else if (kind === 'ice') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.38, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.86, roughness: 0.2 })
    );
    bag.position.y = 0.19;
    g.add(bag);
  } else {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.045, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3 })
    );
    cup.position.y = 0.1;
    g.add(cup);
  }
  return g;
}

export interface CityZoneResult {
  group: THREE.Group;
  grassOverlay: THREE.Mesh;
  colliders: THREE.Box3[];
  shopItems: WalkInShopItem[];
  streetLights: THREE.PointLight[];
  lampBulbs: THREE.MeshBasicMaterial[];
}

function makeSignTexture(
  bgHex: string,
  borderHex: string,
  line1: string,
  line2: string,
  accentHex = '#f4d37e'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.fillStyle = '#f6f2e9';
  ctx.font = 'bold 44px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(line1, 256, 108);

  ctx.fillStyle = accentHex;
  ctx.font = '600 30px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(line2, 256, 178);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates an organic multi-octave sculpted mountain range mesh (no spiky low-poly cones!)
 */
function createSculptedMountainRange(): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(1300, 460, 128, 48);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const lowColor = new THREE.Color(0x3a4d34);
  const midColor = new THREE.Color(0x4b5c47);
  const ridgeColor = new THREE.Color(0x636e69);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i); // -230 to +230

    // Smooth envelope fading down to y = 0 near the road/front edge & sides
    const frontFade = THREE.MathUtils.smoothstep(z, -220, -40);
    const backFade = 1 - THREE.MathUtils.smoothstep(z, 120, 230);
    const env = frontFade * backFade;

    // Multi-octave organic ridgeline math
    const n1 = Math.sin(x * 0.0085 + 0.6) * Math.cos(z * 0.011 - 0.3);
    const n2 = Math.sin(x * 0.019 - z * 0.014 + 1.4) * 0.5;
    const n3 = Math.cos(x * 0.042 + z * 0.036) * 0.22;
    const ridge = Math.pow(Math.abs(n1 + n2 * 0.65) + 0.25, 1.35);

    const h = Math.max(0, (ridge * 95 + n3 * 24) * env);
    pos.setY(i, h - 2.0);

    // Elevation-based atmospheric foliage & rocky ridge tint
    const t = THREE.MathUtils.clamp(h / 120, 0, 1);
    if (t < 0.5) c.copy(lowColor).lerp(midColor, t * 2);
    else c.copy(midColor).lerp(ridgeColor, (t - 0.5) * 2);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, 0, 620);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Architectural Window Helper with recessed dark frame, sill, and reflective glass
 */
function addFramedWindow(
  parent: THREE.Group,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  faceX: number, // +1 or -1 facing direction
  mats: PBRMaterialSet
): void {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.16, h + 0.14, w + 0.14), mats.darkSteel);
  g.add(frame);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.18, h, w), mats.windowGlass);
  g.add(glass);

  // Center mullion & sill
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, 0.06), mats.darkSteel);
  g.add(mullion);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, w + 0.24), mats.concrete);
  sill.position.set(faceX * 0.08, -h / 2 - 0.06, 0);
  g.add(sill);

  g.position.set(x, y, z);
  parent.add(g);
}

/**
 * 1. Two-Story Thai Suburban Shophouse (balcony, awning, AC unit, columns, roof deck)
 */
function buildShophouse(
  x: number,
  z: number,
  facing: number, // +1 faces +X, -1 faces -X
  wallMat: THREE.Material,
  awningColor: number,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[]
): THREE.Group {
  const g = new THREE.Group();
  const w = 10.5;
  const h = 7.4;
  const d = 12.0;

  // Main upper body
  const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  main.position.y = h / 2;
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Ground floor recessed storefront + colonnade pillars
  const frontX = facing * (w / 2);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.45, d + 0.4), mats.concrete);
  trim.position.set(frontX, 3.65, 0);
  g.add(trim);

  // 2nd floor balcony slab + railing
  const balcony = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, d - 1.2), mats.concrete);
  balcony.position.set(frontX + facing * 0.6, 3.85, 0);
  balcony.castShadow = true;
  g.add(balcony);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, d - 1.3), mats.darkSteel);
  rail.position.set(frontX + facing * 1.22, 4.42, 0);
  g.add(rail);

  // Striped Thai Shophouse Fabric Awning (Authentic alternating stripes!)
  const stripeC = document.createElement('canvas');
  stripeC.width = 128;
  stripeC.height = 64;
  const sctx = stripeC.getContext('2d')!;
  const baseCol = new THREE.Color(awningColor);
  sctx.fillStyle = '#' + baseCol.getHexString();
  sctx.fillRect(0, 0, 128, 64);
  sctx.fillStyle = '#f4efe2';
  for (let sx = 0; sx < 128; sx += 32) {
    sctx.fillRect(sx, 0, 14, 64);
  }
  const stripeTex = new THREE.CanvasTexture(stripeC);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  stripeTex.wrapS = THREE.RepeatWrapping;
  stripeTex.repeat.set(4, 1);

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(2.1, 0.14, d - 0.8),
    new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.78 })
  );
  awning.position.set(frontX + facing * 0.95, 3.25, 0);
  awning.rotation.z = facing * -0.28;
  awning.castShadow = true;
  g.add(awning);

  // Iconic Thai Blue Rooftop Water Tank (ถังน้ำสีฟ้าดาดฟ้า — ดีเทลตึกแถวไทยแท้!)
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.66, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0x1e6ea8, roughness: 0.42 })
  );
  tank.position.set(-facing * 2.2, h + 1.15, 2.8);
  g.add(tank);

  // Warm Ground-Floor Shop Interior Glow so Thai streets feel cozy & alive at dusk/night!
  const shopGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 2.2, 7.4),
    new THREE.MeshStandardMaterial({
      color: 0xffe4b8,
      emissive: 0xffc878,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  shopGlow.position.set(frontX + facing * 0.01, 1.55, 0);
  g.add(shopGlow);

  // Framed windows (2nd floor) + Ground storefront glass
  for (const wz of [-3.2, 0, 3.2]) {
    addFramedWindow(g, 2.0, 1.75, frontX + facing * 0.04, 5.55, wz, facing, mats);
  }
  addFramedWindow(g, 7.8, 2.35, frontX + facing * 0.04, 1.55, 0, facing, mats);

  // Outdoor AC condenser unit + rooftop parapet & corrugated roof
  const ac = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.65, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xd8d5ce, roughness: 0.55 })
  );
  ac.position.set(frontX + facing * 0.28, 4.3, -4.6);
  ac.castShadow = true;
  g.add(ac);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5), mats.roofTile);
  parapet.position.y = h + 0.25;
  parapet.castShadow = true;
  g.add(parapet);

  g.position.set(x, 0, z);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2 - 0.6, 0, z - d / 2),
      new THREE.Vector3(x + w / 2 + 0.6, h, z + d / 2)
    )
  );
  return g;
}

/**
 * 2. Roadside Mini-Mart / Convenience Store (warm lit glass, highway-green canopy, signage)
 */
function buildMiniMart(
  x: number,
  z: number,
  facing: number,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  walkInOut?: WalkInShopItem[]
): THREE.Group {
  const g = new THREE.Group();
  const w = 11.5;
  const h = 4.6;
  const d = 14.5;
  const frontX = facing * (w / 2);

  if (walkInOut && facing > 0) {
    // REAL WALK-IN THAI MINI-MART (Hollow Interior + Open 3.6m Sliding Door + Shelves + Chiller + Pickable 3D Goods!)
    const tileMat = new THREE.MeshStandardMaterial({ color: 0xebe6db, roughness: 0.35, metalness: 0.05 });
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x2c343d, roughness: 0.55 });
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfff8e6 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xd8ecf5,
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
    });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), tileMat);
    floor.position.y = 0.08;
    floor.receiveShadow = true;
    g.add(floor);

    const addWall = (ww: number, wh: number, wd: number, wx: number, wy: number, wz: number, mat: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), mat);
      m.position.set(wx, wy, wz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      colliders.push(
        new THREE.Box3(
          new THREE.Vector3(x + wx - ww / 2, wy - wh / 2, z + wz - wd / 2),
          new THREE.Vector3(x + wx + ww / 2, wy + wh / 2, z + wz + wd / 2)
        )
      );
    };

    // Back wall (West), North & South walls
    addWall(0.32, h, d, -w / 2, h / 2, 0, mats.plasterWall);
    addWall(w, h, 0.32, 0, h / 2, -d / 2, mats.plasterWall);
    addWall(w, h, 0.32, 0, h / 2, d / 2, mats.plasterWall);
    // Front East glass walls leaving WIDE 3.8m OPEN DOORWAY at local z in [-1.9, +1.9]!
    addWall(0.24, h, 5.3, w / 2, h / 2, -4.6, glassMat);
    addWall(0.24, h, 5.3, w / 2, h / 2, 4.6, glassMat);
    const doorHeader = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 3.9), mats.plasterWall);
    doorHeader.position.set(w / 2, h - 0.675, 0);
    g.add(doorHeader);

    // Bright interior ceiling LED strip panels
    for (const lz of [-4.0, 0, 4.0]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.42), ledMat);
      led.position.set(0, h - 0.12, lz);
      g.add(led);
    }

    // Back Glowing Beverage Chiller Fridge Wall (West X = -4.8)
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 2.55, 8.2),
      new THREE.MeshStandardMaterial({ color: 0xd9f0ff, emissive: 0x60a5fa, emissiveIntensity: 0.25, roughness: 0.2 })
    );
    fridge.position.set(-4.95, 1.35, 0);
    g.add(fridge);

    // Two Convenience-Store Gondola Shelves + Cashier Counter
    const shelfA = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.08, 0.9), shelfMat);
    shelfA.position.set(0.1, 0.62, -3.5);
    const shelfB = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.08, 0.9), shelfMat);
    shelfB.position.set(0.1, 0.62, 3.5);
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.95, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x1e563b, roughness: 0.45 })
    );
    counter.position.set(3.4, 0.56, -4.6);
    g.add(shelfA, shelfB, counter);

    // REAL PICKABLE 3D PHYSICAL PRODUCTS on the shelves & chiller!
    const productDefs: Array<{
      id: string;
      kind: CoolerItemDef['kind'];
      name: string;
      price: number;
      lx: number;
      ly: number;
      lz: number;
    }> = [
      { id: 'shop_pork', kind: 'pork', name: 'หมูสามชั้นสด', price: 95, lx: -0.6, ly: 1.18, lz: -3.5 },
      { id: 'shop_beef', kind: 'beef', name: 'เนื้อโคขุนสเต๊ก', price: 180, lx: 0.85, ly: 1.18, lz: -3.5 },
      { id: 'shop_water', kind: 'water', name: 'แพ็คน้ำดื่มเย็น', price: 25, lx: -0.6, ly: 1.18, lz: 3.5 },
      { id: 'shop_ice', kind: 'ice', name: 'ถุงน้ำแข็งหลอด', price: 25, lx: 0.85, ly: 1.18, lz: 3.5 },
      { id: 'shop_beer', kind: 'beer', name: 'เบียร์แช่เย็น', price: 65, lx: -3.75, ly: 1.12, lz: -1.4 },
      { id: 'shop_liquor', kind: 'liquor', name: 'เหล้าชิลล์เย็น', price: 160, lx: -3.75, ly: 1.12, lz: 1.4 },
    ];
    for (const pd of productDefs) {
      const m = createShopItemMesh(pd.kind);
      m.position.set(pd.lx, pd.ly, pd.lz);
      g.add(m);
      walkInOut.push({
        id: pd.id,
        coolerKind: pd.kind,
        name: pd.name,
        price: pd.price,
        position: new THREE.Vector3(x + pd.lx, 0.2, z + pd.lz),
        shelfMesh: m,
        cooldown: 0,
      });
    }
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.plasterWall);
    body.position.y = h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const interiorGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 2.75, 10.6),
      new THREE.MeshStandardMaterial({
        color: 0xffe9c4,
        emissive: 0xffd292,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      })
    );
    interiorGlow.position.set(frontX + facing * 0.02, 1.55, 0);
    g.add(interiorGlow);

    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(x - w / 2 - 0.6, 0, z - d / 2),
        new THREE.Vector3(x + w / 2 + 0.6, h, z + d / 2)
      )
    );
  }

  // Deep green + cream roadside convenience canopy fascia
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.72, d + 0.8),
    new THREE.MeshStandardMaterial({ color: 0x1e563b, roughness: 0.45 })
  );
  canopy.position.set(frontX + facing * 1.1, 3.85, 0);
  canopy.castShadow = true;
  g.add(canopy);

  // Handcrafted Thai Mini-Mart Signboard
  const signTex = makeSignTexture('#1e563b', '#f2ece0', 'มินิมาร์ท ชานเมือง', 'เดินเข้าหยิบของใส่ท้ายกระบะ!');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 2.1),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(frontX + facing * 2.42, 3.88, 0);
  sign.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(sign);

  // Corrugated roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), mats.corrugatedMetal);
  roof.position.y = h + 0.15;
  g.add(roof);

  g.position.set(x, 0, z);
  return g;
}

/**
 * 3. Brick-and-Timber Coffee Roastery Cafe ("โรงคั่วกาแฟ ทางไกล")
 */
function buildBrickCafe(
  x: number,
  z: number,
  facing: number,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[]
): THREE.Group {
  const g = new THREE.Group();
  const w = 10.0;
  const h = 4.4;
  const d = 12.5;
  const frontX = facing * (w / 2);

  // Red brick main structure
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.brickWall);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Wooden front patio deck + pergola overhang
  const porch = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, d), mats.woodDeck);
  porch.position.set(frontX + facing * 1.5, 0.08, 0);
  porch.receiveShadow = true;
  g.add(porch);

  const pergolaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.14, d + 0.4), mats.warmTimber);
  pergolaRoof.position.set(frontX + facing * 1.5, 3.45, 0);
  pergolaRoof.castShadow = true;
  g.add(pergolaRoof);

  for (const pz of [-5.6, 0, 5.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.4, 0.18), mats.darkSteel);
    col.position.set(frontX + facing * 2.9, 1.7, pz);
    col.castShadow = true;
    g.add(col);
  }

  // Tall cafe glass windows
  addFramedWindow(g, 3.6, 2.5, frontX + facing * 0.04, 1.7, -2.8, facing, mats);
  addFramedWindow(g, 3.6, 2.5, frontX + facing * 0.04, 1.7, 2.8, facing, mats);

  // Pitched dark tile roof
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.25, d + 1.4), mats.roofTile);
  roof.position.y = h + 0.3;
  roof.rotation.z = facing * -0.1;
  roof.castShadow = true;
  g.add(roof);

  const signTex = makeSignTexture('#2b211a', '#e6c786', 'โรงคั่วกาแฟ ทางไกล', 'ESPRESSO · DRIP · BAKERY', '#f0dec0');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 1.5),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(frontX + facing * 3.12, 3.6, 0);
  sign.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(sign);

  g.position.set(x, 0, z);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2 - 0.6, 0, z - d / 2),
      new THREE.Vector3(x + w / 2 + 0.6, h, z + d / 2)
    )
  );
  return g;
}

/**
 * 4. Gabled Suburban Villa with pitched roof, timber eaves, stone fence & windows
 */
function buildSuburbanVilla(
  x: number,
  z: number,
  facing: number,
  wallMat: THREE.Material,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[]
): THREE.Group {
  const g = new THREE.Group();
  const w = 10.2;
  const h = 4.2;
  const d = 11.0;
  const frontX = facing * (w / 2);

  // Stone base plinth + plaster upper story
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.95, d + 0.14), mats.stoneWall);
  plinth.position.y = 0.48;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.9, d), wallMat);
  body.position.y = 0.95 + (h - 0.9) / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Double-sloped pitched roof + sealed gable end walls (zero sky gap under eaves!)
  const slopeW = w * 0.68;
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.22, d + 1.4), mats.roofTile);
  roofL.position.set(-w * 0.27, h + 0.72, 0);
  roofL.rotation.z = 0.34;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(slopeW, 0.22, d + 1.4), mats.roofTile);
  roofR.position.set(w * 0.27, h + 0.72, 0);
  roofR.rotation.z = -0.34;
  roofR.castShadow = true;
  g.add(roofR);

  // Triangular gable prism sealing North & South roof ends
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-w / 2, 0);
  gableShape.lineTo(w / 2, 0);
  gableShape.lineTo(0, 1.78);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d, bevelEnabled: false });
  gableGeo.translate(0, 0, -d / 2);
  const gableMesh = new THREE.Mesh(gableGeo, wallMat);
  gableMesh.position.y = h - 0.05;
  gableMesh.castShadow = true;
  g.add(gableMesh);

  // Framed windows + timber porch overhang
  addFramedWindow(g, 2.6, 1.7, frontX + facing * 0.04, 2.35, -2.5, facing, mats);
  addFramedWindow(g, 2.6, 1.7, frontX + facing * 0.04, 2.35, 2.5, facing, mats);
  const entry = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 3.2), mats.warmTimber);
  entry.position.set(frontX + facing * 0.7, 3.05, 0);
  entry.castShadow = true;
  g.add(entry);

  // Low front yard stone fence
  const fence = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, d + 1.0), mats.stoneWall);
  fence.position.set(frontX + facing * 3.0, 0.42, 0);
  fence.castShadow = true;
  g.add(fence);

  g.position.set(x, 0, z);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2 - 0.4, 0, z - d / 2),
      new THREE.Vector3(x + w / 2 + 0.4, h, z + d / 2)
    )
  );
  return g;
}

/**
 * 5. Roadside Overland Auto Garage / Workshop ("อู่แต่งรถ ทางไกล")
 */
function buildGarageWorkshop(
  x: number,
  z: number,
  facing: number,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[]
): THREE.Group {
  const g = new THREE.Group();
  const w = 11.0;
  const h = 5.2;
  const d = 13.5;
  const frontX = facing * (w / 2);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.corrugatedMetal);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Brick lower skirt
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, 1.35, d + 0.12), mats.brickWall);
  skirt.position.y = 0.68;
  g.add(skirt);

  // Two recessed service roller doors
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x393e44, roughness: 0.65, metalness: 0.5 });
  for (const dz of [-3.2, 3.2]) {
    const bay = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.4, 4.2), doorMat);
    bay.position.set(frontX + facing * 0.05, 1.7, dz);
    g.add(bay);
  }

  const signTex = makeSignTexture('#c85a32', '#f2ece0', 'อู่แต่งรถ OVERLAND', 'ช่วงล่าง · ล้อแม็ก · แร็คหลังคา');
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.7),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  sign.position.set(frontX + facing * 0.15, 4.45, 0);
  sign.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(sign);

  g.position.set(x, 0, z);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2 - 0.5, 0, z - d / 2),
      new THREE.Vector3(x + w / 2 + 0.5, h, z + d / 2)
    )
  );
  return g;
}

export function buildCityZone(mats: PBRMaterialSet): CityZoneResult {
  const group = new THREE.Group();
  const colliders: THREE.Box3[] = [];
  const shopItems: WalkInShopItem[] = [];
  const streetLights: THREE.PointLight[] = [];
  const lampBulbs: THREE.MeshBasicMaterial[] = [];

  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

  // 1. Guaranteed solid earthy-green safety floor + toggleable real Poly Haven grass overlay (Zone 1: Z = -260 to +222)
  // Always keeps solid floor at y = -0.05 so ground can NEVER disappear, while Medium/High shows full grass PBR on mobile & PC!
  const safetyFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 482),
    new THREE.MeshStandardMaterial({ color: 0x566c3f, roughness: 0.96, metalness: 0.0 })
  );
  safetyFloor.rotation.x = -Math.PI / 2;
  safetyFloor.position.set(10, -0.05, -19);
  safetyFloor.receiveShadow = true;
  group.add(safetyFloor);

  const grassOverlay = new THREE.Mesh(new THREE.PlaneGeometry(540, 482), mats.grass);
  grassOverlay.rotation.x = -Math.PI / 2;
  grassOverlay.position.set(10, 0, -19);
  grassOverlay.receiveShadow = true;
  grassOverlay.visible = !isMobile;
  group.add(grassOverlay);

  // Solid asphalt base strip underneath main road so road is 100% visible on Frame 0 on all GPUs
  const roadBase = new THREE.Mesh(
    new THREE.PlaneGeometry(11.4, 305),
    new THREE.MeshStandardMaterial({ color: 0x383b40, roughness: 0.92 })
  );
  roadBase.rotation.x = -Math.PI / 2;
  roadBase.position.set(0, 0.022, 62.5);
  roadBase.receiveShadow = true;
  group.add(roadBase);

  // 2. Main straight city asphalt road running along Z (-90 to +215; curved highway ribbon continues seamlessly from Z = 210..1720!)
  const cityRoadMat = mats.asphaltRoad.clone();
  if (cityRoadMat.map) {
    cityRoadMat.map = cityRoadMat.map.clone();
    cityRoadMat.map.repeat.set(2, 46);
    cityRoadMat.map.needsUpdate = true;
  }
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 305), cityRoadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.035, 62.5);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // Crisp highway painted markings layered cleanly over real photoscanned asphalt
  const whiteLineMat = new THREE.MeshStandardMaterial({
    color: 0xeae5d9,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const yellowLineMat = new THREE.MeshStandardMaterial({
    color: 0xdfb13f,
    roughness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  for (const sx of [-4.9, 4.9]) {
    const edgeLine = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 305), whiteLineMat);
    edgeLine.rotation.x = -Math.PI / 2;
    edgeLine.position.set(sx, 0.044, 62.5);
    edgeLine.receiveShadow = true;
    group.add(edgeLine);
  }
  const dashGeo = new THREE.PlaneGeometry(0.2, 4.2);
  for (let dz = -80; dz <= 208; dz += 9.5) {
    if (dz > 82 && dz < 98) continue;
    const dash = new THREE.Mesh(dashGeo, yellowLineMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.045, dz);
    dash.receiveShadow = true;
    group.add(dash);
  }

  // Raised Concrete Sidewalks with curb feel
  const leftWalk = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 255), mats.concrete);
  leftWalk.position.set(-7.0, 0.075, 67.5);
  leftWalk.receiveShadow = true;
  group.add(leftWalk);

  const rightWalkBack = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 53), mats.concrete);
  rightWalkBack.position.set(7.0, 0.075, -33.5);
  rightWalkBack.receiveShadow = true;
  group.add(rightWalkBack);

  const rightWalkFront = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.15, 186), mats.concrete);
  rightWalkFront.position.set(7.0, 0.075, 102);
  rightWalkFront.receiveShadow = true;
  group.add(rightWalkFront);

  // Cross street at Z = 90
  const crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(10, 150), mats.asphaltRoad);
  crossRoad.rotation.x = -Math.PI / 2;
  crossRoad.rotation.z = Math.PI / 2;
  crossRoad.position.set(0, 0.015, 90);
  crossRoad.receiveShadow = true;
  group.add(crossRoad);

  // 3. VARIED THAI SUBURBAN & TRADITIONAL ARCHITECTURE (บ้านทรงไทย + ตึกแถว + มินิมาร์ท + โรงคั่วกาแฟ + อู่)
  group.add(buildTraditionalThaiHouse(-18.0, -24, 1, mats, colliders));
  group.add(buildBrickCafe(-17.0, 4, 1, mats, colliders));
  group.add(buildMiniMart(-17.5, 36, 1, mats, colliders, shopItems));
  const martSpirit = createThaiSpiritHouse();
  martSpirit.position.set(-10.8, 0.14, 27.5);
  martSpirit.rotation.y = Math.PI / 2;
  group.add(martSpirit);
  group.add(buildShophouse(-16.8, 66, 1, mats.plasterSand, 0x1e563b, mats, colliders));
  group.add(buildShophouse(-16.8, 120, 1, mats.brickWall, 0xc85a32, mats, colliders));
  group.add(buildTraditionalThaiHouse(-18.0, 154, 1, mats, colliders));
  group.add(buildGarageWorkshop(-17.5, 184, 1, mats, colliders));

  // Right side (facing -1 toward road, leaving starter home clear at Z in [-10, 14])
  group.add(buildTraditionalThaiHouse(18.0, -30, -1, mats, colliders));
  group.add(buildShophouse(16.8, 36, -1, mats.plasterWall, 0x3b4d5c, mats, colliders));
  group.add(buildBrickCafe(17.0, 66, -1, mats, colliders));
  group.add(buildShophouse(16.8, 122, -1, mats.plasterSage, 0xa8492a, mats, colliders));
  group.add(buildSuburbanVilla(17.5, 156, -1, mats.plasterWall, mats, colliders));
  group.add(buildMiniMart(17.5, 185, -1, mats, colliders));

  // 4. REAL POLY HAVEN STREET LAMPS (lightweight emissive bulbs — zero heavy PointLight shader bloat!)
  for (let z = -28; z <= 192; z += 44) {
    for (const side of [-1, 1]) {
      if (side === 1 && z > -10 && z < 16) continue;
      const px = side * 6.4;
      spawnModel(group, '/assets/models/ph/street_lamp_01/street_lamp_01_1k.gltf', {
        position: new THREE.Vector3(px, 0.14, z),
        rotationY: side > 0 ? -Math.PI / 2 : Math.PI / 2,
        targetHeight: 6.4,
        castShadow: false,
      });

      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8 });
      lampBulbs.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bulbMat);
      bulb.position.set(px, 5.95, z);
      group.add(bulb);
    }
  }

  // Real street benches, planters & fire hydrants along sidewalks
  const benchSpots: Array<[number, number, number]> = [
    [-8.1, 18, Math.PI / 2],
    [-8.1, 44, Math.PI / 2],
    [8.1, 48, -Math.PI / 2],
    [-8.1, 134, Math.PI / 2],
    [8.1, 138, -Math.PI / 2],
  ];
  for (const [bx, bz, rot] of benchSpots) {
    spawnModel(group, '/assets/models/ph/painted_wooden_bench/painted_wooden_bench_1k.gltf', {
      position: new THREE.Vector3(bx, 0.15, bz),
      rotationY: rot,
      targetHeight: 0.88,
    });
  }

  if (!isMobile) {
    for (const [hx, hz] of [[-6.1, 24], [6.1, 58], [-6.1, 110], [6.1, 166]]) {
      spawnModel(group, '/assets/models/ph/fire_hydrant/fire_hydrant_1k.gltf', {
        position: new THREE.Vector3(hx, 0.15, hz),
        targetHeight: 0.85,
      });
    }

    for (const [px, pz] of [[-11.2, 10], [-11.2, 30], [11.2, 60], [-11.2, 114]]) {
      spawnModel(group, '/assets/models/ph/planter_box_01/planter_box_01_1k.gltf', {
        position: new THREE.Vector3(px, 0.05, pz),
        targetHeight: 0.56,
      });
    }
  }

  // 5. Highway Exit Overhead Gantry Sign at Z = 212 (Zero beam-through-text via SignFactory!)
  const gantry = createOverheadGantrySign(
    'ทางหลวง 104 · ออกจากเมือง',
    '↑ ตลาดสด · วัดผาสน · ภูเขา · ชายทะเล'
  );
  gantry.position.set(0, 0, 212);
  group.add(gantry);

  // 5b. Classic Thai Red Postbox & Street-Food Noodle Cart with Rainbow Umbrella on City Sidewalk!
  const postBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.15, 10),
    new THREE.MeshStandardMaterial({ color: 0xc2271d, roughness: 0.4 })
  );
  postBox.position.set(-7.6, 0.65, 29);
  const postTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xc2271d, roughness: 0.4 })
  );
  postTop.position.set(-7.6, 1.22, 29);
  group.add(postBox, postTop);

  // Thai Street-Food Cart (รถเข็นก๋วยเตี๋ยว/ลูกชิ้นปิ้ง + ร่มแม่ค้า) outside Mini-Mart!
  const cart = new THREE.Group();
  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.92, 1.75),
    new THREE.MeshStandardMaterial({ color: 0x26658c, roughness: 0.55 })
  );
  cartBody.position.y = 0.72;
  const glassCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.62, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xdff2fa, transparent: true, opacity: 0.55, roughness: 0.15 })
  );
  glassCase.position.set(0.18, 1.48, 0.35);
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.5, 6), mats.darkSteel);
  umbPole.position.set(0, 1.45, -0.35);
  const umbCanopy = new THREE.Mesh(
    new THREE.ConeGeometry(1.45, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0xd94832, roughness: 0.7 })
  );
  umbCanopy.position.set(0, 2.65, -0.35);
  cart.add(cartBody, glassCase, umbPole, umbCanopy);
  cart.position.set(-8.6, 0.08, 46);
  group.add(cart);

  // 6. FAST INSTANCED SUBURBAN TREES (Zero lag, replaces 118MB jacaranda_tree!)
  const shadeSpots = [
    { x: -10.5, y: 0, z: -10, s: 1.15 },
    { x: 11.5, y: 0, z: -13, s: 1.25 },
    { x: 29.5, y: 0, z: 11, s: 1.35 },
    { x: -10.5, y: 0, z: 20, s: 1.05 },
    { x: 10.5, y: 0, z: 21, s: 1.1 },
    { x: -10.5, y: 0, z: 51, s: 1.15 },
    { x: 10.8, y: 0, z: 51, s: 1.2 },
    { x: -10.8, y: 0, z: 104, s: 1.15 },
    { x: 10.8, y: 0, z: 104, s: 1.18 },
    { x: -10.8, y: 0, z: 140, s: 1.2 },
    { x: 10.8, y: 0, z: 140, s: 1.1 },
  ];
  group.add(buildInstancedTrees([], shadeSpots));

  // OpenWorld.ts handles the real drivable Mountain Pass & Coastal Ocean beyond Z = 220!
  return { group, grassOverlay, colliders, shopItems, streetLights, lampBulbs };
}
