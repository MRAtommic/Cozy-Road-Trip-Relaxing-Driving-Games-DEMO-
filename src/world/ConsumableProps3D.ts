import * as THREE from 'three';

export type ConsumablePropKind =
  | 'pork'
  | 'beef'
  | 'shrimp'
  | 'water'
  | 'beer'
  | 'liquor'
  | 'tea'
  | 'ice'
  | 'coffee'
  | 'noodle'
  | 'rice'
  | 'snack'
  | 'soda'
  | 'milk'
  | 'fish'
  | 'grilled_meat'
  | 'bread'
  | 'jerry_can';

export interface Consume3DEventDetail {
  kind: ConsumablePropKind;
  label: string;
  isDrink: boolean;
}

const DRINK_KINDS = new Set<ConsumablePropKind>(['water', 'beer', 'liquor', 'tea', 'coffee', 'soda', 'milk']);

export function isDrinkKind(kind: ConsumablePropKind): boolean {
  return DRINK_KINDS.has(kind);
}

/** Maps any shop / market / home recipe / cooler item id to its real 3D handheld prop kind. */
export function mapItemToConsumableKind(rawId: string): ConsumablePropKind {
  const id = rawId.toLowerCase();
  if (id.includes('liquor') || id.includes('whisky') || id.includes('lao') || id.includes('เหล้า')) return 'liquor';
  if (id.includes('beer') || id.includes('เบียร์')) return 'beer';
  if (id.includes('tea') || id.includes('ชา')) return 'tea';
  if (id.includes('coffee') || id.includes('espresso') || id.includes('กาแฟ')) return 'coffee';
  if (id.includes('soda') || id.includes('cola') || id.includes('sparkling') || id.includes('น้ำอัดลม') || id.includes('energy_drink') || id.includes('m150')) return 'soda';
  if (id.includes('milk') || id.includes('นม')) return 'milk';
  if (id.includes('water') || id.includes('น้ำ')) return 'water';
  if (id.includes('ice') || id.includes('น้ำแข็ง')) return 'ice';
  if (id.includes('shrimp') || id.includes('กุ้ง')) return 'shrimp';
  if (id.includes('fish') || id.includes('ปลา')) return 'fish';
  if (id.includes('noodle') || id.includes('mama') || id.includes('ก๋วยเตี๋ยว') || id.includes('มาม่า') || id.includes('ramen')) return 'noodle';
  if (id.includes('rice') || id.includes('bento') || id.includes('ข้าว') || id.includes('kaprao') || id.includes('omelet') || id.includes('ไข่เจียว')) return 'rice';
  if (id.includes('grill') || id.includes('bbq') || id.includes('steak') || id.includes('skewer') || id.includes('หมูปิ้ง') || id.includes('ย่าง')) return 'grilled_meat';
  if (id.includes('beef') || id.includes('เนื้อ')) return 'beef';
  if (id.includes('pork') || id.includes('หมู')) return 'pork';
  if (id.includes('bread') || id.includes('sandwich') || id.includes('bun') || id.includes('ขนมปัง')) return 'bread';
  if (id.includes('jerry') || id.includes('fuel')) return 'jerry_can';
  return 'snack';
}

export function emitConsume3D(rawId: string, label: string): void {
  if (typeof window === 'undefined') return;
  const kind = mapItemToConsumableKind(rawId);
  window.dispatchEvent(
    new CustomEvent<Consume3DEventDetail>('roadtrip:consume-3d', {
      detail: { kind, label, isDrink: isDrinkKind(kind) },
    })
  );
}

const labelTexCache = new Map<string, THREE.CanvasTexture>();

function makeBottleLabel(bg: string, fg: string, title: string, sub: string): THREE.CanvasTexture {
  const key = `${bg}|${fg}|${title}|${sub}`;
  const hit = labelTexCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = fg;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px sans-serif';
  ctx.fillText(title, 128, 66);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(sub, 128, 102);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  labelTexCache.set(key, tex);
  return tex;
}

/**
 * Builds detailed, recognizable, lightweight REAL 3D handheld props for every food & drink in the game.
 * Local origin sits at the bottom center (y = 0) so meshes sit flush on cooler ice, fridge shelves & trays!
 */
export function createConsumableProp3D(kind: ConsumablePropKind): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'pork' || kind === 'beef' || kind === 'shrimp') {
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.05, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.35 })
    );
    tray.position.y = 0.025;
    g.add(tray);

    if (kind === 'pork') {
      // Layered Thai pork belly (red meat + white fat stripes)
      const porkMat = new THREE.MeshStandardMaterial({ color: 0xd96b66, roughness: 0.48 });
      const fatMat = new THREE.MeshStandardMaterial({ color: 0xfff0e6, roughness: 0.42 });
      for (const sz of [-0.055, 0, 0.055]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.038, 0.042), porkMat);
        strip.position.set(0, 0.068, sz);
        g.add(strip);
        const fat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.043), fatMat);
        fat.position.set(0, 0.075, sz);
        g.add(fat);
      }
    } else if (kind === 'beef') {
      // Rich marbled Thai Wagyu steak slab
      const steak = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.055, 0.18),
        new THREE.MeshStandardMaterial({ color: 0x8a1c19, roughness: 0.42 })
      );
      steak.position.y = 0.072;
      g.add(steak);
      const marble = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.008, 0.025),
        new THREE.MeshStandardMaterial({ color: 0xf7dad4, roughness: 0.5 })
      );
      marble.position.set(0.01, 0.102, 0.02);
      marble.rotation.y = 0.3;
      g.add(marble);
    } else {
      // River prawns arranged neatly
      const shrimpMat = new THREE.MeshStandardMaterial({ color: 0xea6d2f, roughness: 0.36 });
      for (const sx of [-0.09, 0, 0.09]) {
        const body = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.018, 8, 12, Math.PI * 1.25), shrimpMat);
        body.rotation.x = Math.PI / 2;
        body.position.set(sx, 0.072, 0);
        g.add(body);
      }
    }

    const wrap = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.012, 0.25),
      new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.34, roughness: 0.1 })
    );
    wrap.position.y = 0.108;
    g.add(wrap);
    return g;
  }

  if (kind === 'water') {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.058, 0.24, 20),
      new THREE.MeshPhysicalMaterial({ color: 0xb8e6ff, transparent: true, opacity: 0.66, roughness: 0.06, metalness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.05 })
    );
    glass.position.y = 0.12;
    const liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.05, 0.19, 18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.58, roughness: 0.08 })
    );
    liquid.position.y = 0.105;
    const lbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.058, 0.075, 20, 1, true),
      new THREE.MeshStandardMaterial({ map: makeBottleLabel('#0284c7', '#e0f2fe', 'น้ำดื่ม', 'ทล.104'), side: THREE.DoubleSide, roughness: 0.28 })
    );
    lbl.position.y = 0.12;
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.052, 0.06, 18),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.72, roughness: 0.07, clearcoat: 1.0, clearcoatRoughness: 0.05 })
    );
    neck.position.y = 0.27;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.032, 16),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.24 })
    );
    cap.position.y = 0.312;
    g.add(glass, liquid, lbl, neck, cap);
    return g;
  }

  if (kind === 'beer') {
    const beerGlass = new THREE.MeshPhysicalMaterial({ color: 0x165b33, roughness: 0.08, metalness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.06 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.06, 0.22, 20), beerGlass);
    body.position.y = 0.11;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.052, 0.11, 18), beerGlass);
    neck.position.y = 0.275;
    const lbl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.061, 0.061, 0.088, 20, 1, true),
      new THREE.MeshStandardMaterial({ map: makeBottleLabel('#14532d', '#facc15', 'BEER', 'CHILLED'), side: THREE.DoubleSide, roughness: 0.32 })
    );
    lbl.position.y = 0.115;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18 })
    );
    cap.position.y = 0.338;
    g.add(body, neck, lbl, cap);
    return g;
  }

  if (kind === 'liquor') {
    const amber = new THREE.MeshPhysicalMaterial({ color: 0x7c3310, roughness: 0.08, metalness: 0.22, clearcoat: 1.0, clearcoatRoughness: 0.05 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.23, 0.095), amber);
    body.position.y = 0.115;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.042, 0.12, 18), amber);
    neck.position.y = 0.29;
    const lbl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.105, 0.11),
      new THREE.MeshStandardMaterial({ map: makeBottleLabel('#3b1808', '#f4d37e', 'เหล้า', 'RESERVE'), roughness: 0.28 })
    );
    lbl.position.set(0, 0.12, 0.049);
    const lblBack = lbl.clone();
    lblBack.rotation.y = Math.PI;
    lblBack.position.z = -0.049;
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.036, 16),
      new THREE.MeshStandardMaterial({ color: 0xd4a338, metalness: 0.92, roughness: 0.16 })
    );
    cap.position.y = 0.365;
    g.add(body, neck, lbl, lblBack, cap);
    return g;
  }

  if (kind === 'tea' || kind === 'coffee') {
    const isTea = kind === 'tea';
    const cupMat = new THREE.MeshStandardMaterial({ color: isTea ? 0xea6a12 : 0xf4efe6, roughness: 0.28 });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 0.21, 14), cupMat);
    cup.position.y = 0.105;
    const lid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.07, 0.026, 14),
      new THREE.MeshStandardMaterial({ color: isTea ? 0xf8fafc : 0x2b2420, roughness: 0.35 })
    );
    lid.position.y = 0.22;
    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.064, 0.056, 0.08, 14, 1, true),
      new THREE.MeshStandardMaterial({
        map: makeBottleLabel(isTea ? '#c2410c' : '#5c3a21', '#fef3c7', isTea ? 'ชาไทย' : 'กาแฟ', isTea ? 'เย็นเจี๊ยบ' : 'ดอยหมอก'),
        side: THREE.DoubleSide,
      })
    );
    sleeve.position.y = 0.105;
    const straw = new THREE.Mesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.15, 8),
      new THREE.MeshStandardMaterial({ color: isTea ? 0xfde047 : 0x1e563b, roughness: 0.4 })
    );
    straw.position.set(0.015, 0.27, 0);
    straw.rotation.z = -0.18;
    g.add(cup, lid, sleeve, straw);
    return g;
  }

  if (kind === 'ice') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.24, 0.20),
      new THREE.MeshStandardMaterial({ color: 0xbce8ff, transparent: true, opacity: 0.78, roughness: 0.18, metalness: 0.1 })
    );
    bag.position.y = 0.12;
    const cubeMat = new THREE.MeshStandardMaterial({ color: 0xf0faff, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.9 });
    for (const [cx, cy, cz] of [[-0.06, 0.08, 0.03], [0.05, 0.13, -0.02], [0.01, 0.18, 0.04]]) {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.085), cubeMat);
      cube.position.set(cx, cy, cz);
      cube.rotation.set(0.3, 0.6, 0.2);
      g.add(cube);
    }
    g.add(bag);
    return g;
  }

  if (kind === 'soda' || kind === 'milk') {
    const isSoda = kind === 'soda';
    const mesh = isSoda
      ? new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.18, 14),
          new THREE.MeshStandardMaterial({ map: makeBottleLabel('#b91c1c', '#ffffff', 'COLA', 'ICE'), metalness: 0.45, roughness: 0.22 })
        )
      : new THREE.Mesh(
          new THREE.BoxGeometry(0.11, 0.22, 0.095),
          new THREE.MeshStandardMaterial({ map: makeBottleLabel('#f8fafc', '#0284c7', 'MILK', 'FRESH'), roughness: 0.4 })
        );
    mesh.position.y = isSoda ? 0.09 : 0.11;
    g.add(mesh);
    return g;
  }

  if (kind === 'noodle' || kind === 'rice') {
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.085, 0.11, 16),
      new THREE.MeshStandardMaterial({ color: kind === 'noodle' ? 0xf2ece0 : 0x1e563b, roughness: 0.42 })
    );
    bowl.position.y = 0.055;
    const food = new THREE.Mesh(
      new THREE.CylinderGeometry(0.105, 0.105, 0.025, 16),
      new THREE.MeshStandardMaterial({ color: kind === 'noodle' ? 0xd98a2b : 0xfaf5e8, roughness: 0.72 })
    );
    food.position.y = 0.105;
    g.add(bowl, food);
    if (kind === 'noodle') {
      const stickMat = new THREE.MeshStandardMaterial({ color: 0xb68a58, roughness: 0.6 });
      const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 6), stickMat);
      s1.rotation.z = 1.1;
      s1.position.set(0.05, 0.15, 0);
      g.add(s1);
    } else {
      const egg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 12), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
      egg.position.set(0, 0.12, 0);
      g.add(egg);
    }
    return g;
  }

  if (kind === 'grilled_meat' || kind === 'fish') {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.007, 0.007, 0.34, 6),
      new THREE.MeshStandardMaterial({ color: 0xc29b61, roughness: 0.75 })
    );
    stick.rotation.z = Math.PI / 2;
    stick.position.y = 0.06;
    const meat = new THREE.Mesh(
      kind === 'fish' ? new THREE.CapsuleGeometry(0.05, 0.18, 6, 12) : new THREE.BoxGeometry(0.22, 0.048, 0.085),
      new THREE.MeshStandardMaterial({ color: kind === 'fish' ? 0xb47b44 : 0x7c3318, roughness: 0.55 })
    );
    if (kind === 'fish') meat.rotation.z = Math.PI / 2;
    meat.position.y = 0.065;
    g.add(stick, meat);
    return g;
  }

  if (kind === 'jerry_can') {
    const can = new THREE.Mesh(
      new THREE.BoxGeometry(0.20, 0.26, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xc82820, roughness: 0.36, metalness: 0.18 })
    );
    can.position.y = 0.13;
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.028, 0.08, 10),
      new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.5 })
    );
    spout.position.set(0.05, 0.29, 0);
    g.add(can, spout);
    return g;
  }

  // Default crisp bread / snack pouch
  const pouch = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.22, 0.075),
    new THREE.MeshStandardMaterial({
      map: makeBottleLabel(kind === 'bread' ? '#d9a466' : '#c85a32', '#fff7ed', kind === 'bread' ? 'ขนมปัง' : 'ขนม', 'ทล.104'),
      roughness: 0.48,
    })
  );
  pouch.position.y = 0.11;
  g.add(pouch);
  return g;
}
