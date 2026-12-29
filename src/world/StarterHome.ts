import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PBRMaterialSet } from './Textures';
import { spawnModel } from './ModelLibrary';
import { createThaiSpiritHouse } from './ThaiLandmarks';
import { GardenUpgrades, HomeUpgrades } from '../state/gameStore';
import { WorldHotspot } from './OpenWorld';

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
  hotspots: WorldHotspot[];
  interiorLights: THREE.PointLight[];
  spawnPoint: THREE.Vector3;
  applyHomeUpgrades: (upgrades: HomeUpgrades) => void;
  applyGardenUpgrades: (garden: GardenUpgrades) => void;
}

/**
 * Resolves exact walkable floor height inside the 2-Story Starter Home:
 * - Floor 1 & Front Porch: y = 0.20
 * - Interior Timber Staircase (X: 16.0 -> 20.0, Z: 0.45..1.95): smooth ramp 0.20 -> 3.55
 * - Floor 2 Master Bedroom & Scenic Front Balcony (X: 12.75..25.1): y = 3.55
 * Returns null when player is outside the house footprint (use outdoor terrain).
 */
export function getStarterHomeFloorY(x: number, z: number, currentY: number): number | null {
  // 2nd-Floor Front Balcony (X: 12.75..15.0, Z: -6.2..2.2) when upstairs
  if (currentY >= 2.15 && x >= 12.7 && x <= 15.05 && z >= -6.25 && z <= 2.25) {
    return 3.55;
  }

  // Interior Staircase smooth ramp (X: 15.65..20.15, Z: 0.48..1.98)
  if (x >= 15.65 && x <= 20.15 && z >= 0.48 && z <= 1.98) {
    const t = THREE.MathUtils.clamp((x - 16.0) / 4.0, 0, 1);
    return 0.2 + t * 3.35;
  }

  // Main House Footprint (Floor 1 or Floor 2 depending on current elevation)
  if (x >= 14.9 && x <= 25.25 && z >= -6.25 && z <= 2.25) {
    return currentY >= 2.15 ? 3.55 : 0.2;
  }

  // Ground Front Porch (X: 13.5..14.9, Z: -6.25..2.25)
  if (currentY < 2.15 && x >= 13.5 && x < 14.9 && z >= -6.25 && z <= 2.25) {
    return 0.2;
  }

  return null;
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
    // True rounded molded olive camping cooler matching Wild Outdoor reference!
    const base = new THREE.Mesh(
      new RoundedBoxGeometry(0.62, 0.36, 0.38, 4, 0.055),
      new THREE.MeshPhysicalMaterial({ color: 0x6c7a57, roughness: 0.42, metalness: 0.04, clearcoat: 0.25 })
    );
    base.position.y = 0.18;
    base.castShadow = true;
    g.add(base);

    const lid = new THREE.Mesh(
      new RoundedBoxGeometry(0.65, 0.10, 0.41, 4, 0.042),
      new THREE.MeshPhysicalMaterial({ color: 0xf4f5f0, roughness: 0.28, clearcoat: 0.45 })
    );
    lid.position.y = 0.39;
    lid.castShadow = true;
    g.add(lid);

    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.32, 0.34, 0),
      new THREE.Vector3(-0.34, 0.48, 0),
      new THREE.Vector3(0.34, 0.48, 0),
      new THREE.Vector3(0.32, 0.34, 0),
    ]);
    const handle = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 20, 0.018, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xf4f5f0, roughness: 0.28 })
    );
    g.add(handle);

    const latch = new THREE.Mesh(
      new RoundedBoxGeometry(0.08, 0.07, 0.04, 2, 0.012),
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

function makeTvScreenTexture(isOled: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 288;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 512, 288);
  if (isOled) {
    grad.addColorStop(0, '#182b3a');
    grad.addColorStop(0.55, '#c96f3c');
    grad.addColorStop(1, '#f0be6e');
  } else {
    grad.addColorStop(0, '#1c242b');
    grad.addColorStop(1, '#314455');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 288);

  // Scenic mountain sunset silhouette on TV screen
  ctx.fillStyle = isOled ? 'rgba(255,232,182,0.88)' : 'rgba(180,200,215,0.45)';
  ctx.beginPath();
  ctx.arc(340, 120, isOled ? 42 : 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#181c22';
  ctx.beginPath();
  ctx.moveTo(0, 288);
  ctx.lineTo(0, 200);
  ctx.lineTo(130, 145);
  ctx.lineTo(240, 185);
  ctx.lineTo(390, 130);
  ctx.lineTo(512, 178);
  ctx.lineTo(512, 288);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f2ece0';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(isOled ? 'CINEMA 4K · ทล.104' : 'TV · ข่าวจราจร', 24, 42);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeHomeBoardTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2ece0';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1e563b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 240);
  ctx.fillStyle = '#1e563b';
  ctx.fillRect(22, 24, 212, 46);
  ctx.fillStyle = '#f2ece0';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ตกแต่งบ้าน 2 ชั้น', 128, 55);
  ctx.fillStyle = '#1b1e22';
  ctx.font = '18px sans-serif';
  ctx.fillText('• ครัวเชฟ & โซฟา', 128, 112);
  ctx.fillText('• ทีวี OLED & น้ำอุ่น', 128, 146);
  ctx.fillText('• เตียงคู่ชั้น 2', 128, 180);
  ctx.fillStyle = '#c85a32';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('กด [E] อัปเกรด', 128, 222);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
    collide = true,
    parent: THREE.Object3D = group
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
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

  // Shared materials for 2-story architecture & upgradeable interiors
  const clearGlass = new THREE.MeshStandardMaterial({
    color: 0xb8d8e8,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.34,
  });
  const frostedGlass = new THREE.MeshStandardMaterial({
    color: 0xd8ecf2,
    roughness: 0.28,
    metalness: 0.1,
    transparent: true,
    opacity: 0.46,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.92 });
  const tileFloorMat = new THREE.MeshStandardMaterial({ color: 0xd9e1e6, roughness: 0.42, metalness: 0.05 });
  const tileWallMat = new THREE.MeshStandardMaterial({ color: 0xe6edf0, roughness: 0.36 });
  const stainlessMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d6, metalness: 0.82, roughness: 0.24 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x2c3035, roughness: 0.38, metalness: 0.12 });
  const cabinetWoodMat = new THREE.MeshStandardMaterial({ color: 0x6f4e37, roughness: 0.65 });
  const creamFabricMat = new THREE.MeshStandardMaterial({ color: 0xede6d8, roughness: 0.88 });
  const sageBlanketMat = new THREE.MeshStandardMaterial({ color: 0x2f5e4a, roughness: 0.85 });
  const terracottaPillowMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.85 });
  const leatherSofaMat = new THREE.MeshStandardMaterial({ color: 0x4c3526, roughness: 0.48, metalness: 0.08 });
  const warmGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfff0cc,
    emissive: 0xffb84d,
    emissiveIntensity: 1.9,
    roughness: 0.3,
  });

  // =========================================================================
  // 1. DRIVEWAY, PERIMETER GARDEN WALL & FLOOR 1 DECK (y = 0.20)
  // =========================================================================
  const driveway = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.08, 16.5), mats.concrete);
  driveway.position.set(15.75, 0.04, 1.0);
  driveway.receiveShadow = true;
  group.add(driveway);

  // Perimeter stone garden wall
  addBox(14.5, 0.85, 0.28, 16.2, 0.42, -7.2, mats.stoneWall, true);
  addBox(14.5, 0.85, 0.28, 16.2, 0.42, 9.2, mats.stoneWall, true);
  addBox(0.35, 1.15, 0.35, 9.0, 0.58, -7.2, mats.stoneWall, false);
  addBox(0.35, 1.15, 0.35, 9.0, 0.58, 9.2, mats.stoneWall, false);

  // Floor 1 Oak Interior Floor & Front Porch Deck (top at y = 0.20)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.16, 8.6), mats.woodDeck);
  deck.position.set(19.4, 0.12, -2);
  deck.receiveShadow = true;
  group.add(deck);

  // Bathroom Ceramic Tile Floor (North-East corner: X 20.8..24.9, Z -5.9..-2.2)
  const bathFloor = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.03, 3.7), tileFloorMat);
  bathFloor.position.set(22.85, 0.215, -4.05);
  bathFloor.receiveShadow = true;
  group.add(bathFloor);

  // =========================================================================
  // 2. FLOOR 1 WALLS (y: 0.20 -> 3.45)
  // =========================================================================
  const f1H = 3.25;
  const f1Y = 0.2 + f1H / 2;
  const wallT = 0.26;

  // Back wall (East, X = 25)
  addBox(wallT, f1H, 8.2, 25, f1Y, -2, mats.plasterWall, true);
  // North wall (Z = -6)
  addBox(10.2, f1H, wallT, 20, f1Y, -6, mats.plasterWall, true);
  // South wall (Z = 2) with large picture window
  addBox(3.2, f1H, wallT, 16.6, f1Y, 2, mats.plasterWall, true);
  addBox(3.2, f1H, wallT, 23.4, f1Y, 2, mats.plasterWall, true);
  addBox(3.8, 0.95, wallT, 20, 0.68, 2, mats.brickWall, true);
  addBox(3.8, 0.65, wallT, 20, 3.12, 2, mats.plasterWall, false);
  addBox(3.8, 0.08, 0.36, 20, 1.18, 2, mats.warmTimber, false);
  addBox(0.08, 1.7, 0.14, 20, 2.0, 2, mats.warmTimber, false);
  addBox(3.6, 1.65, 0.05, 20, 2.0, 2, clearGlass, false);

  // Front West wall (X = 15) with open doorway (Z in [-2.2, 0.2])
  addBox(wallT, f1H, 3.8, 15, f1Y, -4.1, mats.brickWall, true);
  addBox(wallT, f1H, 1.8, 15, f1Y, 1.1, mats.plasterWall, true);
  addBox(wallT, 0.72, 2.5, 15, 3.09, -1.0, mats.plasterWall, false);
  addBox(0.32, 2.55, 0.1, 15, 1.48, -2.2, mats.warmTimber, false);
  addBox(0.32, 2.55, 0.1, 15, 1.48, 0.2, mats.warmTimber, false);
  addBox(0.34, 0.12, 2.55, 15, 2.74, -1.0, mats.warmTimber, false);

  // Interior Partition Wall (X = 20.65, Z: -5.9..-2.2) separating Living Room (TV wall) & Bathroom!
  addBox(0.22, f1H, 3.7, 20.65, f1Y, -4.05, mats.plasterWall, true);
  // Bathroom Ceramic Tile Cladding on East side of partition + East/North bath walls
  addBox(0.04, 2.4, 3.6, 20.78, 1.4, -4.05, tileWallMat, false);
  addBox(4.1, 2.4, 0.04, 22.85, 1.4, -5.84, tileWallMat, false);
  addBox(0.04, 2.4, 3.6, 24.84, 1.4, -4.05, tileWallMat, false);
  // Bathroom South Wall (Z = -2.2, X: 22.7..25.0) leaving wide open bathroom doorway X: 20.8..22.7!
  addBox(2.3, f1H, 0.2, 23.85, f1Y, -2.2, mats.plasterWall, true);
  addBox(2.0, 0.75, 0.2, 21.75, 3.08, -2.2, mats.plasterWall, false);

  // Home Renovation / Sims Upgrade Wall Board right beside front doorway (X = 15.22, Z = -2.8)
  const boardFrame = addBox(0.08, 0.96, 0.96, 15.18, 1.55, -2.85, mats.warmTimber, false);
  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.86),
    new THREE.MeshStandardMaterial({ map: makeHomeBoardTexture(), roughness: 0.55 })
  );
  boardFace.position.set(15.23, 1.55, -2.85);
  boardFace.rotation.y = Math.PI / 2;
  group.add(boardFace);
  void boardFrame;

  // Cozy Living Room Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.02, 2.8),
    new THREE.MeshStandardMaterial({ color: 0x6f5947, roughness: 0.96 })
  );
  rug.position.set(17.9, 0.21, -3.85);
  rug.receiveShadow = true;
  group.add(rug);

  // =========================================================================
  // 3. WALKABLE INTERIOR TIMBER STAIRCASE (Floor 1 y=0.20 -> Floor 2 y=3.55)
  // =========================================================================
  const stairSteps = 14;
  const stairX0 = 16.0;
  const stairX1 = 20.0;
  const stairRun = (stairX1 - stairX0) / stairSteps;
  const stairRise = 3.35 / stairSteps;
  for (let i = 0; i < stairSteps; i++) {
    const sx = stairX0 + (i + 0.5) * stairRun;
    const sy = 0.2 + (i + 1) * stairRise - 0.05;
    addBox(stairRun + 0.04, 0.1, 1.28, sx, sy, 1.22, mats.warmTimber, false);
    // Solid stair riser panel beneath each tread
    addBox(0.04, stairRise, 1.26, sx - stairRun * 0.48, sy - stairRise * 0.5, 1.22, mats.plasterWall, false);
  }
  // Sloped timber stair stringer + handrail along North edge of stairs (Z = 0.56)
  const stairLen = Math.hypot(4.0, 3.35);
  const stairAngle = Math.atan2(3.35, 4.0);
  const handrail = new THREE.Mesh(new THREE.BoxGeometry(stairLen, 0.08, 0.08), mats.warmTimber);
  handrail.position.set(18.0, 0.2 + 3.35 / 2 + 0.88, 0.56);
  handrail.rotation.z = stairAngle;
  handrail.castShadow = true;
  group.add(handrail);
  for (const px of [16.1, 17.4, 18.7, 19.95]) {
    const t = (px - 16.0) / 4.0;
    const base = 0.2 + t * 3.35;
    addBox(0.06, 0.9, 0.06, px, base + 0.45, 0.56, mats.darkSteel, false);
  }
  // Staircase North side collider on Floor 1 so player enters from West bottom cleanly
  colliders.push(new THREE.Box3(new THREE.Vector3(16.3, 0.2, 0.48), new THREE.Vector3(20.0, 2.2, 0.64)));

  // =========================================================================
  // 4. FLOOR 2 SLAB (y = 3.55), STAIRWELL GUARDRAIL & SCENIC FRONT BALCONY
  // =========================================================================
  // 3-piece Floor 2 deck leaving open stairwell cutout at X: 15.6..20.0, Z: 0.45..2.0
  addBox(10.4, 0.22, 6.65, 20.0, 3.44, -2.875, mats.woodDeck, false); // North main floor 2
  addBox(5.2, 0.22, 1.75, 22.6, 3.44, 1.325, mats.woodDeck, false); // East top-of-stairs landing
  addBox(0.8, 0.22, 1.75, 15.2, 3.44, 1.325, mats.woodDeck, false); // West strip
  // White ceiling underside for Floor 1
  addBox(10.2, 0.04, 6.45, 20.0, 3.31, -2.875, ceilingMat, false);
  addBox(5.0, 0.04, 1.65, 22.6, 3.31, 1.325, ceilingMat, false);

  // Floor 2 Stairwell Guardrail (prevents stepping off the Floor 2 ledge into stairwell!)
  addBox(4.45, 0.07, 0.08, 17.8, 4.46, 0.48, mats.warmTimber, false);
  addBox(4.45, 0.85, 0.05, 17.8, 4.0, 0.48, clearGlass, false);
  colliders.push(new THREE.Box3(new THREE.Vector3(15.6, 3.55, 0.4), new THREE.Vector3(20.0, 5.2, 0.58)));

  // Floor 2 Scenic Front Balcony Slab (X: 12.8..15.0, Z: -6.2..2.2, top y = 3.55)
  addBox(2.2, 0.22, 8.4, 13.9, 3.44, -2.0, mats.woodDeck, false);
  // Structural Support Columns under Balcony
  addBox(0.22, 3.25, 0.22, 13.0, 1.82, -5.85, mats.darkSteel, true);
  addBox(0.22, 3.25, 0.22, 13.0, 1.82, 1.85, mats.darkSteel, true);
  // Balcony Glass + Timber Railing (with Floor-2 colliders so player stays safely on balcony!)
  addBox(0.08, 0.08, 8.3, 12.88, 4.55, -2.0, mats.warmTimber, false);
  addBox(0.04, 0.92, 8.2, 12.88, 4.05, -2.0, clearGlass, false);
  colliders.push(new THREE.Box3(new THREE.Vector3(12.75, 3.55, -6.2), new THREE.Vector3(12.98, 5.4, 2.2)));
  // Balcony North & South end railings
  addBox(2.15, 0.98, 0.08, 13.92, 4.06, -6.12, mats.warmTimber, false);
  addBox(2.15, 0.98, 0.08, 13.92, 4.06, 2.12, mats.warmTimber, false);
  colliders.push(new THREE.Box3(new THREE.Vector3(12.8, 3.55, -6.22), new THREE.Vector3(15.0, 5.4, -6.0)));
  colliders.push(new THREE.Box3(new THREE.Vector3(12.8, 3.55, 2.0), new THREE.Vector3(15.0, 5.4, 2.22)));

  // =========================================================================
  // 5. FLOOR 2 WALLS (y: 3.55 -> 6.75) & MODERN TROPICAL ROOF (y = 7.05)
  // =========================================================================
  const f2H = 3.2;
  const f2Y = 3.55 + f2H / 2;

  // Floor 2 East Wall (X = 25)
  addBox(wallT, f2H, 8.2, 25, f2Y, -2, mats.plasterWall, true);
  // Floor 2 North Wall (Z = -6) with panoramic window
  addBox(3.1, f2H, wallT, 16.55, f2Y, -6, mats.plasterWall, true);
  addBox(3.1, f2H, wallT, 23.45, f2Y, -6, mats.plasterWall, true);
  addBox(3.8, 0.92, wallT, 20.0, 4.01, -6, mats.plasterWall, true);
  addBox(3.8, 0.56, wallT, 20.0, 6.47, -6, mats.plasterWall, false);
  addBox(3.8, 1.72, 0.05, 20.0, 5.33, -6, clearGlass, false);
  // Floor 2 South Wall (Z = 2) with panoramic window
  addBox(3.1, f2H, wallT, 16.55, f2Y, 2, mats.plasterWall, true);
  addBox(3.1, f2H, wallT, 23.45, f2Y, 2, mats.plasterWall, true);
  addBox(3.8, 0.92, wallT, 20.0, 4.01, 2, mats.plasterWall, true);
  addBox(3.8, 0.56, wallT, 20.0, 6.47, 2, mats.plasterWall, false);
  addBox(3.8, 1.72, 0.05, 20.0, 5.33, 2, clearGlass, false);
  // Floor 2 West Wall (X = 15) with wide open Balcony Sliding Doorway (Z: -3.2..-0.8)!
  addBox(wallT, f2H, 2.9, 15, f2Y, -4.65, mats.warmTimber, true);
  addBox(wallT, f2H, 2.9, 15, f2Y, 0.65, mats.plasterWall, true);
  addBox(wallT, 0.72, 2.5, 15, 6.39, -2.0, mats.plasterWall, false);
  addBox(0.3, 2.5, 0.08, 15, 4.8, -3.2, mats.darkSteel, false);
  addBox(0.3, 2.5, 0.08, 15, 4.8, -0.8, mats.darkSteel, false);

  // Floor 2 Ceiling & Overhanging Modern Thai Sloped Roof
  addBox(10.5, 0.2, 8.5, 20.0, 6.76, -2.0, ceilingMat, false);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.26, 10.6), mats.roofTile);
  roof.position.set(19.1, 7.16, -2.0);
  roof.rotation.z = -0.055;
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Carport Pergola (unchanged geometry so parked vehicle fits cleanly!)
  addBox(0.16, 3.15, 0.16, 14.8, 1.58, 7.8, mats.darkSteel, true);
  addBox(0.16, 3.15, 0.16, 14.8, 1.58, 2.2, mats.darkSteel, false);
  addBox(0.16, 3.15, 0.16, 8.2, 1.58, 2.2, mats.darkSteel, true);
  addBox(7.2, 0.14, 6.2, 11.6, 3.22, 5.0, mats.corrugatedMetal, false);
  for (let lz = 2.4; lz <= 7.6; lz += 0.65) {
    addBox(7.0, 0.09, 0.08, 11.6, 3.1, lz, mats.warmTimber, false);
  }

  // =========================================================================
  // 6. CORE FURNISHINGS + 6 LIVE UPGRADEABLE 3D FURNITURE GROUPS (THE SIMS!)
  // =========================================================================

  // --- A. LIVING ROOM SOFA (Basic vs Upgraded L-Shape Lounge) ---
  const sofaBasicGroup = new THREE.Group();
  const sofaUpgradeGroup = new THREE.Group();
  group.add(sofaBasicGroup, sofaUpgradeGroup);

  // Base sofa facing East toward TV wall (X = 16.05, Z = -3.9)
  spawnModel(sofaBasicGroup, '/assets/models/ph/sofa_03/sofa_03_1k.gltf', {
    position: new THREE.Vector3(16.1, 0.2, -3.9),
    rotationY: Math.PI / 2,
    targetHeight: 0.88,
  });
  colliders.push(new THREE.Box3(new THREE.Vector3(15.4, 0.2, -5.2), new THREE.Vector3(16.8, 1.1, -2.6)));

  // Upgraded Plush L-Shape Leather Sofa + Accent Pillows + Floor Lamp!
  addBox(1.05, 0.44, 2.75, 16.05, 0.42, -3.9, leatherSofaMat, false, sofaUpgradeGroup);
  addBox(0.24, 0.82, 2.75, 15.62, 0.64, -3.9, leatherSofaMat, false, sofaUpgradeGroup);
  addBox(1.65, 0.44, 0.95, 16.95, 0.42, -4.95, leatherSofaMat, false, sofaUpgradeGroup);
  addBox(1.65, 0.78, 0.24, 16.95, 0.62, -5.35, leatherSofaMat, false, sofaUpgradeGroup);
  addBox(0.32, 0.34, 0.38, 15.88, 0.76, -3.2, terracottaPillowMat, false, sofaUpgradeGroup);
  addBox(0.32, 0.34, 0.38, 15.88, 0.76, -4.55, creamFabricMat, false, sofaUpgradeGroup);
  addBox(0.36, 0.34, 0.32, 16.95, 0.76, -5.05, sageBlanketMat, false, sofaUpgradeGroup);
  // Oak coffee table + Warm modern arc floor lamp
  addBox(0.85, 0.08, 1.45, 17.85, 0.56, -3.75, mats.warmTimber, false, sofaUpgradeGroup);
  addBox(0.72, 0.34, 1.3, 17.85, 0.37, -3.75, mats.darkSteel, false, sofaUpgradeGroup);
  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.65, 8), mats.darkSteel);
  lampPost.position.set(15.75, 1.02, -5.45);
  const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 12), warmGlowMat);
  lampShade.position.set(15.75, 1.88, -5.45);
  sofaUpgradeGroup.add(lampPost, lampShade);

  // --- B. LIVING ROOM TV WALL (Basic Small TV vs Upgraded 65" OLED Cinema) ---
  const tvBasicGroup = new THREE.Group();
  const tvUpgradeGroup = new THREE.Group();
  group.add(tvBasicGroup, tvUpgradeGroup);

  // Shared TV console shelf against media partition (X = 20.28, Z = -3.9)
  addBox(0.48, 0.52, 2.3, 20.28, 0.46, -3.9, cabinetWoodMat, true);

  // Basic TV
  addBox(0.08, 0.68, 1.12, 20.32, 1.18, -3.9, mats.darkSteel, false, tvBasicGroup);
  const basicScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.04, 0.6),
    new THREE.MeshStandardMaterial({
      map: makeTvScreenTexture(false),
      emissive: 0x3b4e60,
      emissiveIntensity: 0.45,
      roughness: 0.18,
    })
  );
  basicScreen.position.set(20.27, 1.18, -3.9);
  basicScreen.rotation.y = -Math.PI / 2;
  tvBasicGroup.add(basicScreen);

  // Upgraded 65" OLED Cinema TV + Soundbar + Warm Bias Lighting
  addBox(0.07, 1.12, 1.98, 20.44, 1.54, -3.9, mats.darkSteel, false, tvUpgradeGroup);
  const oledScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.04),
    new THREE.MeshStandardMaterial({
      map: makeTvScreenTexture(true),
      emissive: 0xd98a4a,
      emissiveIntensity: 0.72,
      roughness: 0.1,
      metalness: 0.12,
    })
  );
  oledScreen.position.set(20.39, 1.54, -3.9);
  oledScreen.rotation.y = -Math.PI / 2;
  tvUpgradeGroup.add(oledScreen);
  addBox(0.14, 0.1, 1.55, 20.24, 0.78, -3.9, mats.darkSteel, false, tvUpgradeGroup); // Soundbar
  addBox(0.04, 1.24, 2.1, 20.5, 1.54, -3.9, warmGlowMat, false, tvUpgradeGroup); // Bias glow frame

  // --- C. FLOOR 1 KITCHEN (East-South: X 23.8..24.8, Z -1.6..1.7) ---
  const kitchenBasicGroup = new THREE.Group();
  const kitchenUpgradeGroup = new THREE.Group();
  group.add(kitchenBasicGroup, kitchenUpgradeGroup);

  // Shared Kitchen Base Countertop + Fridge
  addBox(0.85, 0.88, 2.75, 24.42, 0.64, -0.35, cabinetWoodMat, true);
  addBox(0.92, 0.08, 2.82, 24.4, 1.1, -0.35, counterTopMat, false);
  // Fridge (South-East corner X = 24.4, Z = 1.45)
  addBox(0.82, 1.88, 0.76, 24.42, 1.14, 1.45, stainlessMat, true);
  addBox(0.04, 0.55, 0.05, 23.98, 1.42, 1.22, mats.darkSteel, false);
  // Stainless Sink basin + Faucet
  addBox(0.54, 0.06, 0.66, 24.38, 1.13, -1.15, stainlessMat, false);
  addBox(0.05, 0.34, 0.05, 24.68, 1.3, -1.15, stainlessMat, false);

  // Basic 2-burner stove
  addBox(0.56, 0.09, 0.72, 24.36, 1.18, 0.2, mats.darkSteel, false, kitchenBasicGroup);
  for (const bz of [0.02, 0.38]) {
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), stainlessMat);
    burner.position.set(24.36, 1.24, bz);
    kitchenBasicGroup.add(burner);
  }

  // Upgraded Pro Chef Kitchen: 4-burner Range + Stainless Range Hood + Espresso Machine + Hanging Cabinets + Warm Strip
  addBox(0.68, 0.12, 1.05, 24.34, 1.19, 0.25, stainlessMat, false, kitchenUpgradeGroup);
  for (const bx of [24.2, 24.48]) {
    for (const bz of [0.0, 0.5]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), mats.darkSteel);
      b.position.set(bx, 1.27, bz);
      kitchenUpgradeGroup.add(b);
    }
  }
  addBox(0.66, 0.26, 1.18, 24.46, 2.28, 0.25, stainlessMat, false, kitchenUpgradeGroup); // Hood
  addBox(0.32, 0.85, 0.38, 24.62, 2.82, 0.25, stainlessMat, false, kitchenUpgradeGroup); // Chimney flue
  addBox(0.36, 0.42, 0.32, 24.38, 1.35, -0.52, mats.darkSteel, false, kitchenUpgradeGroup); // Espresso machine
  addBox(0.16, 0.14, 0.16, 24.32, 1.21, -0.52, terracottaPillowMat, false, kitchenUpgradeGroup); // Mug
  addBox(0.45, 0.72, 1.35, 24.62, 2.48, -1.05, cabinetWoodMat, false, kitchenUpgradeGroup); // Upper cabinet
  addBox(0.08, 0.04, 2.4, 24.55, 2.08, -0.35, warmGlowMat, false, kitchenUpgradeGroup); // Under-cabinet LED

  // Dining Table & Chairs (Floor 1 center-East X = 21.85, Z = -0.3)
  spawnModel(decorGroup, '/assets/models/ph/WoodenTable_01/WoodenTable_01_1k.gltf', {
    position: new THREE.Vector3(21.85, 0.2, -0.3),
    rotationY: 0,
    targetHeight: 0.78,
  });
  if (!isMobile) {
    spawnModel(decorGroup, '/assets/models/ph/WoodenChair_01/WoodenChair_01_1k.gltf', {
      position: new THREE.Vector3(20.95, 0.2, -0.3),
      rotationY: Math.PI / 2,
      targetHeight: 0.88,
    });
    spawnModel(decorGroup, '/assets/models/ph/WoodenChair_01/WoodenChair_01_1k.gltf', {
      position: new THREE.Vector3(22.75, 0.2, -0.3),
      rotationY: -Math.PI / 2,
      targetHeight: 0.88,
    });
  }

  // --- D. FLOOR 1 BATHROOM (North-East: X 20.8..24.8, Z -5.8..-2.3) ---
  const bathBasicGroup = new THREE.Group();
  const bathUpgradeGroup = new THREE.Group();
  group.add(bathBasicGroup, bathUpgradeGroup);

  // Shared Bathroom Vanity Sink & Mirror (on North wall X = 22.0, Z = -5.55)
  addBox(1.15, 0.82, 0.52, 22.0, 0.61, -5.56, cabinetWoodMat, true);
  addBox(0.58, 0.14, 0.4, 22.0, 1.08, -5.54, creamFabricMat, false);
  const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xdcebf4, metalness: 0.92, roughness: 0.08 });
  addBox(0.95, 1.05, 0.05, 22.0, 1.82, -5.8, mirrorMat, false);

  // Basic Shower Stall (X = 24.0, Z = -4.9)
  addBox(0.05, 1.45, 0.05, 24.72, 1.55, -4.95, stainlessMat, false, bathBasicGroup);
  const basicHead = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 10), stainlessMat);
  basicHead.position.set(24.5, 2.25, -4.95);
  bathBasicGroup.add(basicHead);

  // Upgraded Rain Shower Spa + Frosted Glass Screen + Electric Water Heater + Warm Spa Glow!
  addBox(0.06, 2.2, 1.65, 23.15, 1.3, -4.95, frostedGlass, false, bathUpgradeGroup); // Wet-zone glass divider
  addBox(0.06, 2.2, 0.06, 23.15, 1.3, -4.12, mats.darkSteel, false, bathUpgradeGroup);
  addBox(0.32, 0.46, 0.14, 24.68, 1.58, -4.55, creamFabricMat, false, bathUpgradeGroup); // Water heater box
  addBox(0.06, 2.25, 0.06, 24.72, 1.52, -5.05, stainlessMat, false, bathUpgradeGroup);
  addBox(0.45, 0.05, 0.05, 24.5, 2.62, -5.05, stainlessMat, false, bathUpgradeGroup);
  const rainDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16), stainlessMat);
  rainDisc.position.set(24.28, 2.58, -5.05);
  bathUpgradeGroup.add(rainDisc);
  addBox(1.3, 0.04, 1.3, 24.05, 0.24, -5.0, mats.warmTimber, false, bathUpgradeGroup); // Teak spa floor duckboard
  addBox(0.06, 1.7, 0.06, 24.75, 1.7, -5.75, warmGlowMat, false, bathUpgradeGroup); // Spa vertical ambient strip

  // --- E. FLOOR 2 MASTER BEDROOM (Basic Single Bed vs Upgraded King Double Bed!) ---
  const bedBasicGroup = new THREE.Group();
  const bedUpgradeGroup = new THREE.Group();
  group.add(bedBasicGroup, bedUpgradeGroup);

  // Shared Floor 2 Bedroom Rug + Wardrobe + Study Desk (North wall X = 17.8, Z = -5.4)
  const bedRug = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.02, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x7b6a58, roughness: 0.95 })
  );
  bedRug.position.set(22.8, 3.56, -3.2);
  bedRug.receiveShadow = true;
  group.add(bedRug);

  // Floor 2 Wardrobe & Study Desk
  addBox(1.65, 2.15, 0.65, 16.6, 4.62, -5.52, cabinetWoodMat, true);
  addBox(1.6, 0.78, 0.7, 19.0, 3.94, -5.45, mats.warmTimber, true);
  addBox(0.48, 0.32, 0.05, 19.0, 4.5, -5.65, mats.darkSteel, false); // Laptop/Monitor on study desk

  // Basic Single Wooden Bed (X = 23.4, y = 3.55, Z = -3.2)
  addBox(2.15, 0.34, 1.25, 23.5, 3.72, -3.2, mats.warmTimber, false, bedBasicGroup);
  addBox(2.05, 0.24, 1.15, 23.5, 4.01, -3.2, creamFabricMat, false, bedBasicGroup);
  addBox(1.35, 0.26, 1.18, 23.15, 4.03, -3.2, sageBlanketMat, false, bedBasicGroup);
  addBox(0.38, 0.16, 0.62, 24.22, 4.2, -3.2, creamFabricMat, false, bedBasicGroup);
  addBox(0.14, 0.95, 1.32, 24.6, 4.04, -3.2, mats.warmTimber, false, bedBasicGroup);

  // Upgraded KING-SIZE DOUBLE BED (เตียงคู่คิงไซส์ + หมอนคู่ + ผ้านวมหนานุ่ม + โคมไฟหัวเตียงอุ่น!)
  addBox(2.35, 0.38, 2.38, 23.4, 3.74, -3.2, cabinetWoodMat, false, bedUpgradeGroup); // Wide oak platform
  addBox(2.22, 0.3, 2.22, 23.4, 4.08, -3.2, creamFabricMat, false, bedUpgradeGroup); // Plush mattress
  addBox(1.56, 0.33, 2.28, 23.02, 4.11, -3.2, sageBlanketMat, false, bedUpgradeGroup); // Quilted forest blanket
  addBox(0.34, 0.34, 2.28, 23.62, 4.12, -3.2, creamFabricMat, false, bedUpgradeGroup); // Folded hotel duvet edge
  // Twin pillows + Terracotta couple accent cushions
  for (const pz of [-3.72, -2.68]) {
    addBox(0.44, 0.2, 0.82, 24.18, 4.3, pz, creamFabricMat, false, bedUpgradeGroup);
    addBox(0.28, 0.24, 0.5, 23.86, 4.34, pz, terracottaPillowMat, false, bedUpgradeGroup);
  }
  // Wide Upholstered Headboard + Warm Backlit Strip
  addBox(0.16, 1.25, 2.55, 24.62, 4.22, -3.2, leatherSofaMat, false, bedUpgradeGroup);
  addBox(0.05, 0.08, 2.48, 24.68, 4.86, -3.2, warmGlowMat, false, bedUpgradeGroup);
  // Twin Nightstands + Warm Bedside Lamps (left & right of King Bed!)
  for (const nz of [-4.72, -1.68]) {
    addBox(0.52, 0.56, 0.54, 24.38, 3.83, nz, cabinetWoodMat, false, bedUpgradeGroup);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.18, 10), mats.darkSteel);
    base.position.set(24.38, 4.2, nz);
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.24, 12), warmGlowMat);
    shade.position.set(24.38, 4.42, nz);
    bedUpgradeGroup.add(base, shade);
  }
  // Bed collider on Floor 2
  colliders.push(new THREE.Box3(new THREE.Vector3(22.25, 3.55, -4.35), new THREE.Vector3(24.75, 4.8, -2.05)));

  // --- F. FLOOR 2 BALCONY LOUNGE & FAIRY LIGHTS UPGRADE ---
  const balconyUpgradeGroup = new THREE.Group();
  group.add(balconyUpgradeGroup);

  for (const cz of [-4.4, -0.4]) {
    // Cozy outdoor rattan lounge chair facing West toward Highway 104 & mountains
    addBox(0.68, 0.4, 0.72, 13.85, 3.76, cz, mats.warmTimber, false, balconyUpgradeGroup);
    addBox(0.62, 0.12, 0.64, 13.85, 4.02, cz, creamFabricMat, false, balconyUpgradeGroup);
    addBox(0.12, 0.52, 0.68, 14.16, 4.22, cz, mats.warmTimber, false, balconyUpgradeGroup);
  }
  // Bistro coffee table between chairs + potted plant
  const bistroTop = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 14), mats.warmTimber);
  bistroTop.position.set(13.85, 4.18, -2.4);
  const bistroLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.62, 10), mats.darkSteel);
  bistroLeg.position.set(13.85, 3.86, -2.4);
  balconyUpgradeGroup.add(bistroTop, bistroLeg);

  // Warm Balcony Fairy String Lights along balcony roof overhang
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const fz = -5.8 + t * 7.6;
    const sag = Math.sin(t * Math.PI) * 0.22;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), warmGlowMat);
    bulb.position.set(12.95, 6.55 - sag, fz);
    balconyUpgradeGroup.add(bulb);
  }

  // Extra Desktop decorative models
  if (!isMobile) {
    spawnModel(decorGroup, '/assets/models/ph/modern_ceiling_lamp_01/modern_ceiling_lamp_01_1k.gltf', {
      position: new THREE.Vector3(18.0, 2.48, -3.5),
      targetHeight: 0.78,
    });
    spawnModel(decorGroup, '/assets/models/ph/potted_plant_01/potted_plant_01_1k.gltf', {
      position: new THREE.Vector3(15.7, 0.2, -5.45),
      targetHeight: 1.0,
    });
    spawnModel(decorGroup, '/assets/models/ph/Lantern_01/Lantern_01_1k.gltf', {
      position: new THREE.Vector3(14.2, 0.2, 0.9),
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

  // ศาลพระภูมิไทยประจำบ้านพัก
  const homeSpirit = createThaiSpiritHouse();
  homeSpirit.position.set(10.0, 0.08, -5.8);
  homeSpirit.rotation.y = -Math.PI / 2;
  group.add(homeSpirit);

  // Carport Fairy String Lights
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const fz = 1.6 + t * 6.8;
    const sag = Math.sin(t * Math.PI) * 0.22;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), warmGlowMat);
    bulb.position.set(9.1, 3.05 - sag, fz);
    group.add(bulb);
  }

  // Warm interior & Floor 2 lights (pre-allocated at boot -> ZERO runtime shader recompiles!)
  for (const pos of [
    new THREE.Vector3(18.2, 2.85, -3.5),
    new THREE.Vector3(23.0, 2.85, -0.4),
    new THREE.Vector3(21.6, 6.2, -3.0),
  ]) {
    const pt = new THREE.PointLight(0xffcb85, 1.75, 13, 1.5);
    pt.position.copy(pos);
    group.add(pt);
    interiorLights.push(pt);
  }

  // 4 Packable Road-Trip Items placed neatly in Floor 1 & Porch
  const itemSpecs: Array<{ id: string; name: string; pos: THREE.Vector3; rotY: number }> = [
    { id: 'tent', name: 'เต็นท์สนาม 2 คน', pos: new THREE.Vector3(14.2, 0.2, -3.9), rotY: 0.4 },
    { id: 'cooler', name: 'กล่องเสบียงและข้าวกล่อง', pos: new THREE.Vector3(21.85, 0.98, -0.3), rotY: -Math.PI / 2 },
    { id: 'water', name: 'แกลลอนน้ำดื่ม 10 ลิตร', pos: new THREE.Vector3(14.2, 0.2, -2.5), rotY: 0.2 },
    { id: 'duffel', name: 'กระเป๋าเสื้อผ้าออกทริป', pos: new THREE.Vector3(18.6, 0.2, -5.2), rotY: 0.9 },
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

  // =========================================================================
  // 7. UPGRADEABLE THAI GARDEN, KOI POND, VEGGIE PLOT & MOOKRATHA SALA
  // =========================================================================
  const veggieGroup = new THREE.Group();
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x4c3526, roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b7a3e, roughness: 0.8 });
  addBox(3.2, 0.24, 2.2, 22.8, 0.14, 7.6, mats.warmTimber, false, veggieGroup);
  addBox(2.9, 0.26, 1.9, 22.8, 0.17, 7.6, soilMat, false, veggieGroup);
  for (let vx = 21.8; vx <= 23.8; vx += 0.65) {
    for (let vz = 7.1; vz <= 8.1; vz += 0.52) {
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 0), leafMat);
      bush.position.set(vx, 0.42, vz);
      veggieGroup.add(bush);
    }
  }
  group.add(veggieGroup);

  const koiPondGroup = new THREE.Group();
  const pondBorderMat = new THREE.MeshStandardMaterial({ color: 0x6b6f75, roughness: 0.9 });
  const pondWaterMat = new THREE.MeshStandardMaterial({
    color: 0x1c788a,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.86,
  });
  const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.28, 18), pondBorderMat);
  pondRim.position.set(17.4, 0.14, 6.2);
  const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.30, 18), pondWaterMat);
  pondWater.position.set(17.4, 0.15, 6.2);
  const koiOrange = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
  const koiWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  for (const [kx, kz, mat] of [[17.1, 5.9, koiOrange], [17.7, 6.5, koiWhite], [17.5, 5.7, koiOrange]] as const) {
    const fish = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 4, 8), mat);
    fish.rotation.x = Math.PI / 2;
    fish.position.set(kx, 0.28, kz);
    koiPondGroup.add(fish);
  }
  koiPondGroup.add(pondRim, pondWater);
  group.add(koiPondGroup);

  const salaGroup = new THREE.Group();
  for (const [sx, sz] of [[18.6, 8.8], [21.6, 8.8], [18.6, 11.4], [21.6, 11.4]]) {
    addBox(0.14, 2.35, 0.14, sx, 1.2, sz, mats.warmTimber, false, salaGroup);
  }
  addBox(3.6, 0.18, 3.2, 20.1, 2.45, 10.1, mats.roofTile, false, salaGroup);
  addBox(1.55, 0.12, 1.1, 20.1, 0.72, 10.1, mats.warmTimber, false, salaGroup); // Mookratha table
  const grillPan = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.08, 14), mats.darkSteel);
  grillPan.position.set(20.1, 0.82, 10.1);
  salaGroup.add(grillPan);
  addBox(1.6, 0.42, 0.42, 20.1, 0.26, 9.2, mats.warmTimber, false, salaGroup);
  addBox(1.6, 0.42, 0.42, 20.1, 0.26, 11.0, mats.warmTimber, false, salaGroup);
  group.add(salaGroup);

  const gardenLightsGroup = new THREE.Group();
  for (const [lx, lz] of [[10.4, 8.4], [14.8, 8.4], [16.0, 5.2], [19.8, 5.2], [22.8, 5.8], [11.2, -6.5]]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.65, 8), mats.darkSteel);
    post.position.set(lx, 0.34, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), warmGlowMat);
    bulb.position.set(lx, 0.72, lz);
    gardenLightsGroup.add(post, bulb);
  }
  group.add(gardenLightsGroup);

  // In-Home Interactive Sims Hotspots (Floor 1 + Floor 2 + Garden!)
  const hotspots: WorldHotspot[] = [
    {
      id: 'home_harvest_veggies',
      type: 'harvest_veggies',
      position: new THREE.Vector3(22.8, 0.2, 6.2),
      radius: 2.3,
      label: 'เก็บผักสวนครัวหลังบ้าน',
      sublabel: 'เก็บผักสดทำข้าวกล่องฟรี + เพิ่มอารมณ์ดี',
    },
    {
      id: 'home_upgrade_board',
      type: 'home_upgrade',
      position: new THREE.Vector3(15.65, 0.2, -2.65),
      radius: 2.1,
      label: 'ตกแต่ง & อัปเกรดบ้าน 2 ชั้น',
      sublabel: 'ซื้อครัวเชฟ โซฟา ทีวี น้ำอุ่น เตียงคู่ ระเบียง',
    },
    {
      id: 'home_sofa_chill',
      type: 'home_sofa',
      position: new THREE.Vector3(17.5, 0.2, -3.7),
      radius: 2.2,
      label: 'นั่งพัก / ดูหนังบนโซฟา',
      sublabel: 'เติมอารมณ์ดี & พลังงาน (นั่งกับน้องมินได้!)',
    },
    {
      id: 'home_kitchen_cook',
      type: 'home_cook',
      position: new THREE.Vector3(23.4, 0.2, -0.2),
      radius: 2.3,
      label: 'ทำอาหารในครัวบ้าน',
      sublabel: 'ทำกับข้าวร้อนๆ หรือห่อข้าวกล่องพกไปทำงาน',
    },
    {
      id: 'home_bathroom_shower',
      type: 'home_shower',
      position: new THREE.Vector3(22.6, 0.2, -4.1),
      radius: 2.2,
      label: 'อาบน้ำชำระร่างกาย',
      sublabel: 'รีเฟรชความสะอาด 100% + สดชื่นอารมณ์ดี',
    },
    {
      id: 'home_bed_floor2',
      type: 'home_bed',
      position: new THREE.Vector3(21.9, 3.55, -3.2),
      radius: 2.5,
      label: 'นอนพักผ่อนบนชั้น 2 (ข้ามคืน)',
      sublabel: 'พักผ่อนเต็มอิ่มหรือนอนกอดกับน้องมิน · ขึ้นวันใหม่',
    },
    {
      id: 'home_fridge_open',
      type: 'home_fridge',
      position: new THREE.Vector3(23.3, 0.2, 1.45),
      radius: 2.1,
      label: 'เปิดตู้เย็นบ้าน (ลากจัดเรียงของ)',
      sublabel: 'เก็บหมู เนื้อ น้ำดื่ม · โอนสลับกับกระติกท้ายรถได้',
    },
    {
      id: 'home_laundry_wash',
      type: 'home_laundry',
      position: new THREE.Vector3(16.2, 0.2, -5.0),
      radius: 2.1,
      label: 'ซักผ้า & ตากผ้าบ้านพัก',
      sublabel: 'เติมความสะอาด +55% และอารมณ์ดีหอมสดชื่น +18%',
    },
    {
      id: 'home_mookratha_party',
      type: 'mookratha_party',
      position: new THREE.Vector3(20.1, 0.2, 8.8),
      radius: 2.8,
      label: 'ปาร์ตี้หมูกระทะกับแก๊ง',
      sublabel: 'ชวนน้องมิน ไอ้บาส พี่เมย์ ปิ้งหมูชนแก้วสุดมันส์!',
    },
    {
      id: 'home_jacuzzi_soak',
      type: 'home_jacuzzi',
      position: new THREE.Vector3(11.6, 0.2, -3.8),
      radius: 2.6,
      label: 'ลงแช่อ่างจากุซซี่ / สระหน้าบ้าน',
      sublabel: 'เติมความสะอาด +100% และอารมณ์ดีผ่อนคลายสุดๆ',
    },
  ];

  // Live 3D Luxury Home Additions (v88: Jacuzzi Pool & Living Room Marine Aquarium!)
  const jacuzziGroup = new THREE.Group();
  const jDeck = new THREE.Mesh(
    new RoundedBoxGeometry(3.4, 0.22, 2.8, 3, 0.06),
    mats.warmTimber
  );
  jDeck.position.set(11.6, 0.11, -3.8);
  const jWater = new THREE.Mesh(
    new RoundedBoxGeometry(2.8, 0.14, 2.2, 4, 0.06),
    new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78, roughness: 0.08, clearcoat: 1.0 })
  );
  jWater.position.set(11.6, 0.22, -3.8);
  jacuzziGroup.add(jDeck, jWater);
  group.add(jacuzziGroup);

  const aquariumGroup = new THREE.Group();
  const aqStand = new THREE.Mesh(new RoundedBoxGeometry(1.7, 0.85, 0.55, 3, 0.04), mats.warmTimber);
  aqStand.position.set(17.5, 0.62, -5.55);
  const aqGlass = new THREE.Mesh(
    new RoundedBoxGeometry(1.62, 0.78, 0.46, 3, 0.03),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.62, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.05, clearcoat: 1.0 })
  );
  aqGlass.position.set(17.5, 1.44, -5.55);
  const fishMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  for (const fx of [-0.4, 0.0, 0.35]) {
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), fishMat);
    fm.position.set(17.5 + fx, 1.42 + (fx > 0 ? 0.08 : -0.05), -5.55);
    aquariumGroup.add(fm);
  }
  aquariumGroup.add(aqStand, aqGlass);
  group.add(aquariumGroup);

  const applyHomeUpgrades = (u: HomeUpgrades) => {
    sofaBasicGroup.visible = !u.sofaLounge;
    sofaUpgradeGroup.visible = u.sofaLounge;
    tvBasicGroup.visible = !u.smartTv;
    tvUpgradeGroup.visible = u.smartTv;
    kitchenBasicGroup.visible = !u.kitchenPro;
    kitchenUpgradeGroup.visible = u.kitchenPro;
    bathBasicGroup.visible = !u.rainShower;
    bathUpgradeGroup.visible = u.rainShower;
    bedBasicGroup.visible = !u.doubleBed;
    bedUpgradeGroup.visible = u.doubleBed;
    balconyUpgradeGroup.visible = u.balconyLounge;
    jacuzziGroup.visible = !!u.jacuzziPool;
    aquariumGroup.visible = !!u.aquariumTank;
  };

  const applyGardenUpgrades = (g: GardenUpgrades) => {
    veggieGroup.visible = g.veggie_plot;
    koiPondGroup.visible = g.koi_pond;
    salaGroup.visible = g.mookratha_sala;
    gardenLightsGroup.visible = g.garden_lights;
  };

  // Initialize default basic home & garden look
  applyHomeUpgrades({
    kitchenPro: false,
    sofaLounge: false,
    smartTv: false,
    rainShower: false,
    doubleBed: false,
    balconyLounge: false,
    jacuzziPool: false,
    aquariumTank: false,
  });
  applyGardenUpgrades({
    mookratha_sala: false,
    koi_pond: false,
    veggie_plot: false,
    garden_lights: false,
  });

  return {
    group,
    decorGroup,
    items,
    colliders,
    hotspots,
    interiorLights,
    spawnPoint: new THREE.Vector3(17.8, 0.2, -1.2),
    applyHomeUpgrades,
    applyGardenUpgrades,
  };
}
