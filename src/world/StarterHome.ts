import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { spawnModel } from './ModelLibrary';
import { createThaiSpiritHouse } from './ThaiLandmarks';

export interface WorldItem {
  id: string;
  name: string;
  mesh: THREE.Group;
  position: THREE.Vector3;
  pickedUp: boolean;
  packed: boolean;
}

export interface StarterHomeResult {
  group: THREE.Group;
  decorGroup: THREE.Group;
  items: WorldItem[];
  colliders: THREE.Box3[];
  interiorLights: THREE.PointLight[];
  spawnPoint: THREE.Vector3;
}

export function createPackableItemMesh(id: string): THREE.Group {
  const g = new THREE.Group();

  if (id === 'tent') {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.78, 18),
      new THREE.MeshStandardMaterial({ color: 0x3b5338, roughness: 0.85 })
    );
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.18;
    body.castShadow = true;
    g.add(body);

    const strapMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.68 });
    for (const sx of [-0.22, 0.22]) {
      const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 18), strapMat);
      strap.rotation.z = Math.PI / 2;
      strap.position.set(sx, 0.18, 0);
      g.add(strap);
    }
  } else if (id === 'cooler') {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.36, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.36, metalness: 0.08 })
    );
    base.position.y = 0.18;
    base.castShadow = true;
    g.add(base);

    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.08, 0.41),
      new THREE.MeshStandardMaterial({ color: 0xf0e7d5, roughness: 0.35 })
    );
    lid.position.y = 0.39;
    lid.castShadow = true;
    g.add(lid);

    const latch = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.07, 0.04),
      new THREE.MeshStandardMaterial({ color: 0x8b939a, metalness: 0.8, roughness: 0.28 })
    );
    latch.position.set(0, 0.34, 0.2);
    g.add(latch);
  } else if (id === 'water') {
    const jug = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.44, 0.26),
      new THREE.MeshStandardMaterial({
        color: 0x5ba8d4,
        roughness: 0.16,
        metalness: 0.1,
        transparent: true,
        opacity: 0.72,
      })
    );
    jug.position.y = 0.22;
    jug.castShadow = true;
    g.add(jug);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12),
      new THREE.MeshStandardMaterial({ color: 0xd9d4c7, roughness: 0.5 })
    );
    cap.position.set(0.06, 0.47, 0);
    g.add(cap);
  } else {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.3, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xa68a64, roughness: 0.88 })
    );
    bag.position.y = 0.15;
    bag.castShadow = true;
    g.add(bag);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.72 })
    );
    handle.position.set(0, 0.32, 0);
    g.add(handle);
  }

  return g;
}

export function buildStarterHome(mats: PBRMaterialSet): StarterHomeResult {
  const group = new THREE.Group();
  const decorGroup = new THREE.Group();
  group.add(decorGroup);
  const colliders: THREE.Box3[] = [];
  const interiorLights: THREE.PointLight[] = [];
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    collide = true
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (collide) {
      colliders.push(
        new THREE.Box3(
          new THREE.Vector3(x - w / 2, y - h / 2, z - d / 2),
          new THREE.Vector3(x + w / 2, y + h / 2, z + d / 2)
        )
      );
    }
    return mesh;
  };

  // Concrete driveway + patio apron
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.08, 16.5), mats.concrete);
  driveway.position.set(15.75, 0.04, 1.0);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Low decorative stone perimeter garden wall (North & South edges of starter lot)
  addBox(14.5, 0.85, 0.28, 16.2, 0.42, -7.2, mats.stoneWall, true);
  addBox(14.5, 0.85, 0.28, 16.2, 0.42, 9.2, mats.stoneWall, true);
  addBox(0.35, 1.15, 0.35, 9.0, 0.58, -7.2, mats.stoneWall, false);
  addBox(0.35, 1.15, 0.35, 9.0, 0.58, 9.2, mats.stoneWall, false);

  // Warm Oak Wood Interior Floor & Front Porch Deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.16, 8.6), mats.woodDeck);
  deck.position.set(19.4, 0.12, -2);
  deck.receiveShadow = true;
  group.add(deck);

  // Architectural Walls: Stone/Brick plinth base + Warm Cream Plaster upper walls
  const wallH = 3.2;
  const wallY = 0.2 + wallH / 2;
  const wallT = 0.26;

  // Back wall (East, X = 25)
  addBox(wallT, wallH, 8.2, 25, wallY, -2, mats.plasterWall);
  // North wall (Z = -6)
  addBox(10.2, wallH, wallT, 20, wallY, -6, mats.plasterWall);
  // South wall (Z = 2) with large architectural picture window & timber mullions
  addBox(3.2, wallH, wallT, 16.6, wallY, 2, mats.plasterWall);
  addBox(3.2, wallH, wallT, 23.4, wallY, 2, mats.plasterWall);
  addBox(3.8, 0.95, wallT, 20, 0.68, 2, mats.brickWall);
  addBox(3.8, 0.6, wallT, 20, 3.1, 2, mats.plasterWall);
  addBox(3.8, 0.08, 0.36, 20, 1.18, 2, mats.warmTimber, false); // window sill
  addBox(0.08, 1.7, 0.14, 20, 2.0, 2, mats.warmTimber, false); // center mullion

  // Standard transparent glass (NO transmission -> eliminates Three.js full-scene double render pass!)
  const clearGlass = new THREE.MeshStandardMaterial({
    color: 0xb8d8e8,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.34,
  });
  addBox(3.6, 1.65, 0.05, 20, 2.0, 2, clearGlass, false);

  // Front West wall (X = 15) with brick accent column & open doorway (Z in [-2.2, 0.2])
  addBox(wallT, wallH, 3.8, 15, wallY, -4.1, mats.brickWall);
  addBox(wallT, wallH, 1.8, 15, wallY, 1.1, mats.plasterWall);
  addBox(wallT, 0.7, 2.5, 15, 3.05, -1.0, mats.plasterWall, false);
  // Timber door casing + front timber slat accent screen
  addBox(0.32, 2.55, 0.1, 15, 1.48, -2.2, mats.warmTimber, false);
  addBox(0.32, 2.55, 0.1, 15, 1.48, 0.2, mats.warmTimber, false);
  addBox(0.34, 0.12, 2.55, 15, 2.74, -1.0, mats.warmTimber, false);

  // Sealed interior matte ceiling + wooden crown molding & baseboards (zero roof sliver, real home trim!)
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.92 });
  addBox(10.5, 0.24, 8.5, 20.0, 3.30, -2.0, ceilingMat, false);
  // Warm wooden skirting baseboards along interior walls
  addBox(10.0, 0.14, 0.06, 20.0, 0.27, -5.85, mats.warmTimber, false);
  addBox(0.06, 0.14, 8.0, 24.85, 0.27, -2.0, mats.warmTimber, false);

  // Cozy woven living-room rug under sofa & coffee table
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.02, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x6f5947, roughness: 0.96 })
  );
  rug.position.set(18.2, 0.21, -3.7);
  rug.receiveShadow = true;
  group.add(rug);

  // Modern Gable-overhang Roof with dark timber fascia
  const roof = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.24, 10.0), mats.roofTile);
  roof.position.set(19.6, 3.74, -2);
  roof.rotation.z = -0.06;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Architectural Timber-and-Steel Carport Pergola
  addBox(0.16, 3.15, 0.16, 14.8, 1.58, 7.8, mats.darkSteel, true);
  addBox(0.16, 3.15, 0.16, 14.8, 1.58, 2.2, mats.darkSteel, false);
  addBox(0.16, 3.15, 0.16, 8.2, 1.58, 2.2, mats.darkSteel, true);
  addBox(7.2, 0.14, 6.2, 11.6, 3.22, 5.0, mats.corrugatedMetal, false);
  for (let lz = 2.4; lz <= 7.6; lz += 0.65) {
    addBox(7.0, 0.09, 0.08, 11.6, 3.10, lz, mats.warmTimber, false);
  }

  // --- 100% PHOTOSCANNED POLY HAVEN INTERIOR FURNITURE (placed inside decorGroup for distance culling!) ---
  // Core furniture loaded on ALL devices (PC + Mobile)
  spawnModel(decorGroup, '/assets/models/ph/sofa_03/sofa_03_1k.gltf', {
    position: new THREE.Vector3(18.2, 0.2, -5.05),
    rotationY: 0,
    targetHeight: 0.88,
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(16.9, 0.2, -5.6), new THREE.Vector3(19.5, 1.1, -4.5)));

  spawnModel(decorGroup, '/assets/models/ph/vintage_day_bed/vintage_day_bed_1k.gltf', {
    position: new THREE.Vector3(23.5, 0.2, -4.5),
    rotationY: -Math.PI / 2,
    targetHeight: 1.05,
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(22.4, 0.2, -5.5), new THREE.Vector3(24.6, 1.1, -3.5)));

  spawnModel(decorGroup, '/assets/models/ph/modern_wooden_cabinet/modern_wooden_cabinet_1k.gltf', {
    position: new THREE.Vector3(24.3, 0.2, 0.55),
    rotationY: -Math.PI / 2,
    targetHeight: 0.92,
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(23.7, 0.2, -1.9), new THREE.Vector3(24.8, 1.1, 1.5)));

  spawnModel(decorGroup, '/assets/models/ph/WoodenTable_01/WoodenTable_01_1k.gltf', {
    position: new THREE.Vector3(20.6, 0.2, 0.4),
    rotationY: 0,
    targetHeight: 0.78,
  });

  spawnModel(decorGroup, '/assets/models/ph/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf', {
    position: new THREE.Vector3(19.4, 2.38, -2.2),
    targetHeight: 0.85,
  });

  // Extra interior & porch props loaded on Desktop to keep mobile VRAM ultra-lean & smooth!
  if (!isMobile) {
    spawnModel(decorGroup, '/assets/models/ph/CoffeeTable_01/CoffeeTable_01_1k.gltf', {
      position: new THREE.Vector3(18.2, 0.2, -3.55),
      rotationY: 0,
      targetHeight: 0.44,
    });
    colliders.push(new THREE.Box3(new THREE.Vector3(17.5, 0.2, -4.0), new THREE.Vector3(18.9, 0.7, -3.1)));

    spawnModel(decorGroup, '/assets/models/ph/ArmChair_01/ArmChair_01_1k.gltf', {
      position: new THREE.Vector3(20.1, 0.2, -3.55),
      rotationY: -Math.PI / 2,
      targetHeight: 0.88,
    });

    spawnModel(decorGroup, '/assets/models/ph/wooden_bookshelf_worn/wooden_bookshelf_worn_1k.gltf', {
      position: new THREE.Vector3(20.9, 0.2, -5.55),
      rotationY: 0,
      targetHeight: 1.95,
    });

    spawnModel(decorGroup, '/assets/models/ph/hanging_picture_frame_01/hanging_picture_frame_01_1k.gltf', {
      position: new THREE.Vector3(18.2, 1.65, -5.82),
      rotationY: 0,
      targetHeight: 0.75,
      castShadow: false,
    });
    spawnModel(decorGroup, '/assets/models/ph/hanging_picture_frame_02/hanging_picture_frame_02_1k.gltf', {
      position: new THREE.Vector3(24.82, 1.72, -2.1),
      rotationY: -Math.PI / 2,
      targetHeight: 0.72,
      castShadow: false,
    });
    spawnModel(decorGroup, '/assets/models/ph/wall_clock/wall_clock_1k.gltf', {
      position: new THREE.Vector3(24.82, 2.25, 0.2),
      rotationY: -Math.PI / 2,
      targetHeight: 0.42,
      castShadow: false,
    });

    spawnModel(decorGroup, '/assets/models/ph/ClassicNightstand_01/ClassicNightstand_01_1k.gltf', {
      position: new THREE.Vector3(24.3, 0.2, -2.95),
      rotationY: -Math.PI / 2,
      targetHeight: 0.68,
    });

    spawnModel(decorGroup, '/assets/models/ph/painted_wooden_cabinet/painted_wooden_cabinet_1k.gltf', {
      position: new THREE.Vector3(24.3, 0.2, -1.15),
      rotationY: -Math.PI / 2,
      targetHeight: 0.92,
    });

    spawnModel(decorGroup, '/assets/models/ph/vintage_electric_kettle/vintage_electric_kettle_1k.gltf', {
      position: new THREE.Vector3(24.25, 1.12, -1.1),
      rotationY: -Math.PI / 3,
      targetHeight: 0.28,
      castShadow: false,
    });

    spawnModel(decorGroup, '/assets/models/ph/WoodenChair_01/WoodenChair_01_1k.gltf', {
      position: new THREE.Vector3(19.6, 0.2, 0.4),
      rotationY: Math.PI / 2,
      targetHeight: 0.88,
    });
    spawnModel(decorGroup, '/assets/models/ph/WoodenChair_01/WoodenChair_01_1k.gltf', {
      position: new THREE.Vector3(21.6, 0.2, 0.4),
      rotationY: -Math.PI / 2,
      targetHeight: 0.88,
    });

    spawnModel(decorGroup, '/assets/models/ph/potted_plant_01/potted_plant_01_1k.gltf', {
      position: new THREE.Vector3(15.7, 0.2, -5.3),
      targetHeight: 1.05,
    });
    spawnModel(decorGroup, '/assets/models/ph/potted_plant_01/potted_plant_01_1k.gltf', {
      position: new THREE.Vector3(15.7, 0.2, 1.25),
      rotationY: 1.2,
      targetHeight: 0.9,
    });
    spawnModel(decorGroup, '/assets/models/ph/Lantern_01/Lantern_01_1k.gltf', {
      position: new THREE.Vector3(14.3, 0.2, 0.8),
      targetHeight: 0.36,
    });
    spawnModel(decorGroup, '/assets/models/ph/painted_wooden_bench/painted_wooden_bench_1k.gltf', {
      position: new THREE.Vector3(11.6, 0.08, -5.4),
      rotationY: 0,
      targetHeight: 0.88,
    });
    spawnModel(decorGroup, '/assets/models/ph/planter_box_01/planter_box_01_1k.gltf', {
      position: new THREE.Vector3(13.8, 0.08, -5.8),
      rotationY: Math.PI / 2,
      targetHeight: 0.52,
    });
  }

  // ศาลพระภูมิไทยประจำบ้านพัก (Front-left corner of yard facing the street!)
  const homeSpirit = createThaiSpiritHouse();
  homeSpirit.position.set(10.0, 0.08, -5.8);
  homeSpirit.rotation.y = -Math.PI / 2;
  group.add(homeSpirit);

  // Warm Golden Fairy String Lights strung across the Carport Pergola (Cozy Title Screen & First Impression!)
  const fairyMat = new THREE.MeshStandardMaterial({
    color: 0xffefc6,
    emissive: 0xffb84d,
    emissiveIntensity: 2.2,
  });
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const fz = 1.6 + t * 6.8;
    const sag = Math.sin(t * Math.PI) * 0.22;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), fairyMat);
    bulb.position.set(9.1, 3.05 - sag, fz);
    group.add(bulb);
  }

  // Warm interior & porch lights
  for (const pos of [new THREE.Vector3(19.4, 2.7, -2.2), new THREE.Vector3(14.3, 2.7, -1.0)]) {
    const pt = new THREE.PointLight(0xffcb85, 1.8, 13, 1.5);
    pt.position.copy(pos);
    group.add(pt);
    interiorLights.push(pt);
  }

  // 4 Packable Items placed naturally on the real furniture
  const itemSpecs: Array<{ id: string; name: string; pos: THREE.Vector3; rotY: number }> = [
    { id: 'tent', name: 'เต็นท์สนาม 2 คน', pos: new THREE.Vector3(16.4, 0.2, -4.4), rotY: 0.4 },
    { id: 'cooler', name: 'กล่องเสบียงและข้าวกล่อง', pos: new THREE.Vector3(24.25, 1.12, 0.45), rotY: -Math.PI / 2 },
    { id: 'water', name: 'แกลลอนน้ำดื่ม 10 ลิตร', pos: new THREE.Vector3(14.3, 0.2, -2.5), rotY: 0.2 },
    { id: 'duffel', name: 'กระเป๋าเสื้อผ้าออกทริป', pos: new THREE.Vector3(22.1, 0.2, -4.4), rotY: 0.9 },
  ];

  const items: WorldItem[] = itemSpecs.map((spec) => {
    const mesh = createPackableItemMesh(spec.id);
    mesh.position.copy(spec.pos);
    mesh.rotation.y = spec.rotY;
    group.add(mesh);

    return {
      id: spec.id,
      name: spec.name,
      mesh,
      position: spec.pos.clone(),
      pickedUp: false,
      packed: false,
    };
  });

  return {
    group,
    decorGroup,
    items,
    colliders,
    interiorLights,
    spawnPoint: new THREE.Vector3(18.6, 0.2, -1.2),
  };
}
