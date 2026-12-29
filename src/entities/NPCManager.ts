import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getRoadTangent, getTerrainHeight } from '../world/RoadSpline';
import { CharacterInstance, createRiggedCharacter } from './CharacterRig';

interface NPCCar {
  mesh: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  turnSignalMat: THREE.MeshStandardMaterial;
  z: number;
  x: number;
  y: number;
  dir: 1 | -1; // +1 = northbound (left lane -2.75m), -1 = southbound (right lane +2.75m)
  baseSpeed: number;
  currentSpeed: number;
  crashed: boolean;
  crashTimer: number;
  driverName: string;
  angryRig: CharacterInstance;
}

export interface NPCPedestrian {
  id: string;
  name: string;
  role: string;
  lines: string[];
  lineIndex: number;
  rig: CharacterInstance;
  homePos: THREE.Vector3;
  walkAxis: 'z' | 'none';
  walkRange: number;
  walkPhase: number;
  walkSpeed: number;
  currentPos: THREE.Vector3;
}

type NPCCarKind = 'taxi' | 'songthaew' | 'pickup' | 'suv' | 'truck10';

function buildThaiNPCCar(bodyColor: number, kind: NPCCarKind): {
  mesh: THREE.Group;
  wheels: THREE.Mesh[];
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  turnSignalMat: THREE.MeshStandardMaterial;
} {
  const g = new THREE.Group();
  const isTaxi = kind === 'taxi';
  const isSongthaew = kind === 'songthaew';
  const isPickup = kind === 'pickup';
  const isTruck10 = kind === 'truck10';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: isTaxi ? 0x228b3b : isSongthaew ? 0x8f1d1d : bodyColor,
    roughness: 0.26,
    metalness: 0.45,
  });
  const taxiYellow = new THREE.MeshStandardMaterial({
    color: 0xf4c424,
    roughness: 0.25,
    metalness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x162430,
    roughness: 0.08,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d6dc, metalness: 0.88, roughness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb0b8c0, metalness: 0.82, roughness: 0.24 });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0xffeab0,
    emissiveIntensity: 0.45,
  });
  const taillights = new THREE.MeshStandardMaterial({
    color: 0x991212,
    emissive: 0xd91a1a,
    emissiveIntensity: 0.45,
  });
  const turnSignalMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.1,
  });

  if (isTruck10) {
    // Iconic Thai 10-Wheel Cargo Truck (รถบรรทุกสิบล้อ — slow cruiser on Highway 104 fun to overtake!)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.26, 1.95, 2.1), bodyMat);
    cab.position.set(0, 1.62, 2.55);
    cab.castShadow = true;
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.72, 0.14), glassMat);
    cabGlass.position.set(0, 1.96, 3.58);
    const chromeBumper = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.36, 0.24), chromeMat);
    chromeBumper.position.set(0, 0.56, 3.58);
    // Tall tarp-covered cargo bed behind cab
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x2f5e42, roughness: 0.88 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(2.34, 2.25, 5.25), tarpMat);
    bed.position.set(0, 2.02, -1.35);
    bed.castShadow = true;
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 7.6), trimMat);
    chassis.position.set(0, 0.72, -0.3);
    // Dual front headlights + rear taillights + blinking amber signals
    for (const sx of [-0.82, 0.82]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), headlights);
      hl.position.set(sx, 0.96, 3.62);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.08), taillights);
      tl.position.set(sx, 0.92, -3.98);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.09), turnSignalMat);
      bl.position.set(sx * 1.15, 0.92, -3.99);
      g.add(hl, tl, bl);
    }
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 16);
    wGeo.rotateZ(Math.PI / 2);
    const rGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.36, 12);
    rGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-1.08, 2.55],
      [1.08, 2.55],
      [-1.08, -1.25],
      [1.08, -1.25],
      [-1.08, -2.55],
      [1.08, -2.55],
    ]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.position.set(wx, 0.48, wz);
      w.add(new THREE.Mesh(rGeo, rimMat));
      g.add(w);
      wheels.push(w);
    }
    g.add(cab, cabGlass, chromeBumper, bed, chassis);
    return { mesh: g, wheels, headlights, taillights, turnSignalMat };
  }

  // 1. Sculpted Lower Chassis Body + Tapered Hood (+Z forward)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.56, 4.45), bodyMat);
  lower.position.set(0, 0.62, 0);
  lower.castShadow = true;
  g.add(lower);

  // Subtle tapered front hood slope
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 1.3), isTaxi ? taxiYellow : bodyMat);
  hood.position.set(0, 0.91, 1.48);
  hood.rotation.x = 0.08;
  g.add(hood);

  // 2. Vehicle-Specific Upper Silhouette
  if (isSongthaew) {
    // Classic Thai Red Songthaew (รถสองแถว): Front Cab + Tall Rear Covered Passenger Canopy!
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.64, 1.45), bodyMat);
    cab.position.set(0, 1.22, 0.52);
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.48, 1.28), glassMat);
    cabGlass.position.set(0, 1.22, 0.56);
    g.add(cab, cabGlass);

    // Tall rear Songthaew passenger roof + open steel posts & rear step!
    const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.14, 2.25), bodyMat);
    roofCanopy.position.set(0, 1.88, -1.05);
    const roofStripe = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 2.28), taxiYellow);
    roofStripe.position.set(0, 1.78, -1.05);
    g.add(roofCanopy, roofStripe);
    for (const px of [-0.8, 0.8]) {
      for (const pz of [-0.25, -1.15, -2.05]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.98, 6), chromeMat);
        post.position.set(px, 1.38, pz);
        g.add(post);
      }
      // Side bench inside Songthaew
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 1.9), trimMat);
      bench.position.set(px * 0.72, 0.96, -1.1);
      g.add(bench);
    }
    const rearStep = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.32), chromeMat);
    rearStep.position.set(0, 0.34, -2.35);
    g.add(rearStep);
  } else if (isPickup) {
    // Sculpted Thai 4-Door Pickup Truck with Open Cargo Bed + Chrome Rollbar!
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 1.75), bodyMat);
    cab.position.set(0, 1.2, 0.25);
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.46, 1.56), glassMat);
    cabGlass.position.set(0, 1.2, 0.28);
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.55), trimMat);
    bedFloor.position.set(0, 0.91, -1.35);
    // Chrome sports rollbar behind cab
    const rollBar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 6, 14, Math.PI), chromeMat);
    rollBar.position.set(0, 0.92, -0.72);
    g.add(cab, cabGlass, bedFloor, rollBar);
  } else {
    // Thai Green-Yellow Taxi OR Touring SUV with angled windshield & roof details!
    const isSuv = kind === 'suv';
    const cabLen = isSuv ? 2.55 : 1.98;
    const cabH = isSuv ? 0.62 : 0.52;
    const cabZ = isSuv ? -0.32 : -0.14;
    const upperMat = isTaxi ? taxiYellow : bodyMat;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.54, cabH, cabLen), upperMat);
    cabin.position.set(0, 0.91 + cabH / 2, cabZ);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.58, cabH * 0.72, cabLen * 0.88), glassMat);
    glass.position.set(0, 0.91 + cabH * 0.48, cabZ);
    g.add(cabin, glass);

    if (isTaxi) {
      // Glowing Iconic Thai TAXI-METER Roof Sign!
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.16, 0.22),
        new THREE.MeshStandardMaterial({
          color: 0xffe488,
          emissive: 0xffb830,
          emissiveIntensity: 1.5,
          roughness: 0.3,
        })
      );
      taxiSign.position.set(0, 0.91 + cabH + 0.09, cabZ + 0.12);
      g.add(taxiSign);
    } else if (isSuv) {
      // Roof Luggage Rails on SUV
      for (const rx of [-0.62, 0.62]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.0), chromeMat);
        rail.position.set(rx, 0.91 + cabH + 0.05, cabZ);
        g.add(rail);
      }
    }
  }

  // 3. Chrome Front Grille, License Plates, Side Mirrors & Bumpers!
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.24, 0.06), chromeMat);
  grille.position.set(0, 0.68, 2.24);
  g.add(grille);

  const plateMat = new THREE.MeshBasicMaterial({ color: isTaxi ? 0xf2c94c : 0xf4f2ec });
  for (const pz of [2.26, -2.26]) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.03), plateMat);
    plate.position.set(0, 0.44, pz);
    g.add(plate);
  }

  for (const sx of [-0.94, 0.94]) {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.12), bodyMat);
    mir.position.set(sx, 1.05, 0.72);
    g.add(mir);
  }

  const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.22, 0.24), trimMat);
  fBump.position.set(0, 0.36, 2.18);
  g.add(fBump);
  const rBump = fBump.clone();
  rBump.position.z = -2.18;
  g.add(rBump);

  // Headlights, Taillights & Blinking Amber Turn Signals
  for (const sx of [-0.64, 0.64]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.08), headlights);
    hl.position.set(sx, 0.72, 2.22);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.15, 0.08), taillights);
    tl.position.set(sx, 0.72, -2.22);
    g.add(tl);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.09), turnSignalMat);
    bl.position.set(sx * 1.25, 0.72, -2.23);
    g.add(bl);
  }

  // 4 Wheels with metallic alloy hubs
  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);

  for (const [wx, wz] of [[-0.86, 1.34], [0.86, 1.34], [-0.86, -1.34], [0.86, -1.34]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.34, wz);
    const r = new THREE.Mesh(rimGeo, rimMat);
    w.add(r);
    g.add(w);
    wheels.push(w);
  }

  return { mesh: g, wheels, headlights, taillights, turnSignalMat };
}

function buildNPCPedestrianMesh(shirtColor: number, pantsColor: number, hatColor?: number) {
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.84 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.86 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xdfb292, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x221d1a, roughness: 0.8 });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.34, 6, 12), shirtMat);
  torso.position.y = 1.12;
  torso.castShadow = true;
  root.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  root.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hatColor ? new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.8 }) : hairMat
  );
  hair.position.y = 1.56;
  root.add(hair);

  const makeLimb = (x: number, y: number, len: number, r: number, mat: THREE.Material) => {
    const p = new THREE.Group();
    p.position.set(x, y, 0);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 5, 10), mat);
    m.position.y = -len / 2 - r * 0.5;
    m.castShadow = true;
    p.add(m);
    root.add(p);
    return p;
  };

  const leftLeg = makeLimb(-0.1, 0.85, 0.52, 0.07, pantsMat);
  const rightLeg = makeLimb(0.1, 0.85, 0.52, 0.07, pantsMat);
  const leftArm = makeLimb(-0.24, 1.32, 0.36, 0.055, shirtMat);
  const rightArm = makeLimb(0.24, 1.32, 0.36, 0.055, shirtMat);

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

export class NPCManager {
  public readonly group = new THREE.Group();
  public readonly cars: NPCCar[] = [];
  public readonly pedestrians: NPCPedestrian[] = [];
  private readonly cows: Array<{
    group: THREE.Group;
    z: number;
    baseRoadX: number;
    xOffset: number;
    targetOffset: number;
    speed: number;
    shooed: boolean;
  }> = [];

  private static readonly DRIVER_NAMES = [
    'พี่เอก (กระบะซิ่ง)',
    'ลุงมานพ',
    'คุณกอล์ฟ',
    'เจ๊หมวย',
    'น้าศักดิ์',
    'น้องภูมิ',
  ];

  private static readonly RAGE_LINES = [
    'เห้ย!! ขับรถภาษาอะไรวะ ชนเต็มแรงเลย ดูทางหน่อยสิเพ่!',
    'โอ๊ยยย รถเพิ่งล้างมาแท้ๆ ประกันอยู่ไหน เอาออกมาคุยกันเลยนะ!',
    'รีบไปไหนครับพี่!! ไฟเลี้ยวมีไม่เปิด ชนซะท้ายยุบหมดแล้ว!',
    'ขับดีๆ หน่อยดิวะ! บนถนนมีแต่รถตัวเองหรือไงเนี่ย!',
    'เห้ยๆ ลงมาคุยกันก่อน! ค่าซ่อมกันชน ฿200 เท่านั้นแหละ!',
  ];

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    this.spawnTrafficCars();
    this.spawnPedestrians();
    this.spawnRoadsideCows();
  }

  public triggerCarCrash(carIdx: number): { driverName: string; text: string; cost: number; npcCarIndex: number } {
    const car = this.cars[carIdx];
    car.crashed = true;
    car.currentSpeed = 0;
    car.crashTimer = 0;
    const text = NPCManager.RAGE_LINES[Math.floor(Math.random() * NPCManager.RAGE_LINES.length)];
    return {
      driverName: car.driverName,
      text,
      cost: 200,
      npcCarIndex: carIdx,
    };
  }

  public calmCar(carIdx: number): void {
    const car = this.cars[carIdx];
    if (!car) return;
    car.crashed = false;
    car.angryRig.root.visible = false;
  }

  /**
   * Fun world reaction when the player honks their Car Horn [H]!
   */
  public reactToHorn(playerPos: THREE.Vector3): { who: string; reply: string; isCow?: boolean } | null {
    for (const cow of this.cows) {
      const cx = cow.baseRoadX + cow.xOffset;
      if (Math.hypot(cx - playerPos.x, cow.z - playerPos.z) < 24) {
        cow.shooed = true;
        cow.targetOffset = cow.xOffset >= 0 ? 11.5 : -11.5;
        return { who: 'ฝูงวัวชนบท', reply: 'มออออ! (วัวตกใจเสียงแตร รีบเดินหลบข้างทางให้แล้ว!)', isCow: true };
      }
    }
    for (const p of this.pedestrians) {
      if (Math.hypot(p.currentPos.x - playerPos.x, p.currentPos.z - playerPos.z) < 16) {
        p.rig.root.lookAt(playerPos.x, p.currentPos.y, playerPos.z);
        return { who: p.name, reply: 'ปี๊น ๆ! ขับรถปลอดภัยนะหลาน / เที่ยวให้สนุกจ้า!' };
      }
    }
    for (const c of this.cars) {
      if (Math.hypot(c.x - playerPos.x, c.z - playerPos.z) < 22) {
        return { who: c.driverName, reply: 'ปี๊น ๆ! ทักทายกันกลางทางครับ เดินทางปลอดภัย!' };
      }
    }
    return null;
  }

  /**
   * Authentic Rural Thailand Event: Gentle White/Brown Thai Cows leisurely crossing country stretches!
   */
  private spawnRoadsideCows(): void {
    const cowMatA = new THREE.MeshStandardMaterial({ color: 0xeae4d6, roughness: 0.9 });
    const cowMatB = new THREE.MeshStandardMaterial({ color: 0x8f5b38, roughness: 0.9 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x26201c, roughness: 0.95 });

    for (const [cz, initOff, mat] of [
      [355, -2.5, cowMatA],
      [359, 1.8, cowMatB],
      [1980, -1.6, cowMatA],
      [1984, 2.2, cowMatB],
    ] as Array<[number, number, THREE.Material]>) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 1.55), mat);
      body.position.y = 1.05;
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.52), mat);
      head.position.set(0, 1.28, 0.96);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.2), darkMat);
      snout.position.set(0, 1.18, 1.24);
      g.add(body, head, snout);
      for (const [lx, lz] of [[-0.24, -0.52], [0.24, -0.52], [-0.24, 0.52], [0.24, 0.52]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.72, 6), mat);
        leg.position.set(lx, 0.36, lz);
        g.add(leg);
      }
      const rx = getRoadCenterX(cz);
      const ry = getRoadElevation(cz);
      g.position.set(rx + initOff, ry, cz);
      g.rotation.y = Math.PI / 2;
      this.group.add(g);
      this.cows.push({
        group: g,
        z: cz,
        baseRoadX: rx,
        xOffset: initOff,
        targetOffset: initOff > 0 ? -9.5 : 9.5,
        speed: 0.65,
        shooed: false,
      });
    }
  }

  private spawnTrafficCars(): void {
    const carConfigs: Array<{ z: number; dir: 1 | -1; color: number; kind: NPCCarKind; speed: number }> = [
      { z: 65, dir: 1, color: 0x228b3b, kind: 'taxi', speed: 12.8 },
      { z: 185, dir: -1, color: 0x8f1d1d, kind: 'songthaew', speed: 11.8 },
      { z: 340, dir: 1, color: 0xd9d5cc, kind: 'pickup', speed: 14.2 },
      { z: 460, dir: 1, color: 0x1d4e89, kind: 'truck10', speed: 8.6 },
      { z: 540, dir: -1, color: 0x2c3238, kind: 'suv', speed: 13.5 },
      { z: 780, dir: 1, color: 0x8f1d1d, kind: 'songthaew', speed: 11.0 },
      { z: 1020, dir: -1, color: 0x385c75, kind: 'pickup', speed: 12.6 },
      { z: 1180, dir: -1, color: 0xb45309, kind: 'truck10', speed: 8.4 },
      { z: 1320, dir: 1, color: 0x228b3b, kind: 'taxi', speed: 13.8 },
      { z: 1580, dir: -1, color: 0xe2dfd7, kind: 'suv', speed: 13.5 },
      { z: 1920, dir: 1, color: 0x9c4632, kind: 'pickup', speed: 13.5 },
      { z: 2120, dir: 1, color: 0x155e75, kind: 'truck10', speed: 8.8 },
      { z: 2240, dir: -1, color: 0x8f1d1d, kind: 'songthaew', speed: 11.8 },
      { z: 2560, dir: 1, color: 0x454a54, kind: 'suv', speed: 14.0 },
      { z: 2880, dir: -1, color: 0x228b3b, kind: 'taxi', speed: 13.0 },
      { z: 3120, dir: 1, color: 0x2c5678, kind: 'pickup', speed: 12.4 },
    ];

    carConfigs.forEach((cfg, idx) => {
      const built = buildThaiNPCCar(cfg.color, cfg.kind);
      this.group.add(built.mesh);
      const angryRig = createRiggedCharacter({
        jacketColor: idx % 2 === 0 ? 0xa63228 : 0x2e4a66,
        pantsColor: 0x24282e,
        showBackpack: false,
      });
      angryRig.root.visible = false;
      this.group.add(angryRig.root);

      this.cars.push({
        ...built,
        z: cfg.z,
        x: getRoadCenterX(cfg.z) + (cfg.dir === 1 ? -2.75 : 2.75),
        y: getRoadElevation(cfg.z),
        dir: cfg.dir,
        baseSpeed: cfg.speed,
        currentSpeed: cfg.speed,
        crashed: false,
        crashTimer: 0,
        driverName: NPCManager.DRIVER_NAMES[idx % NPCManager.DRIVER_NAMES.length],
        angryRig,
      });
    });
  }

  private spawnPedestrians(): void {
    const specs: Array<{
      id: string;
      name: string;
      role: string;
      x: number;
      z: number;
      axis: 'z' | 'none';
      range: number;
      shirt: number;
      pants: number;
      hat?: number;
      lines: string[];
    }> = [
      {
        id: 'npc_neighbor',
        name: 'ลุงสมชาย',
        role: 'เพื่อนบ้านชานเมือง',
        x: 7.4,
        z: -14,
        axis: 'z',
        range: 9,
        shirt: 0x4b6e57,
        pants: 0x3a3d40,
        lines: [
          'อ้าว ออกทริปวันหยุดยาวเหรอหลาน! อย่าลืมแวะมินิมาร์ทฝั่งตรงข้ามตุนน้ำกับข้าวก่อนนะ',
          'ทางขึ้นภูเขาป่าสนช่วงสาย ๆ อากาศดีมาก ขับตรงออกไปทางทิศเหนือเลย!',
        ],
      },
      {
        id: 'npc_minimart',
        name: 'พี่แนน',
        role: 'พนักงานมินิมาร์ท ชานเมือง',
        x: -9.8,
        z: 33.5,
        axis: 'none',
        range: 0,
        shirt: 0x1e563b,
        pants: 0x26292e,
        lines: [
          'ยินดีต้อนรับค่ะ! กด [E] ที่หน้าร้านเพื่อเลือกซื้อเสบียง ข้าวกล่อง กาแฟสด และวัตถุดิบแคมป์ปิ้งได้เลยนะคะ',
          'ถ้าขับทางไกลเริ่มง่วง แนะนำกาแฟสดเย็นสักแก้ว ช่วยให้ตาสว่างขึ้นเยอะเลยค่ะ!',
        ],
      },
      {
        id: 'npc_barista',
        name: 'บาริสต้าต้น',
        role: 'โรงคั่วกาแฟ ทางไกล',
        x: -9.2,
        z: 4.5,
        axis: 'none',
        range: 0,
        shirt: 0x5c3e26,
        pants: 0x2e3136,
        lines: [
          'กลิ่นกาแฟคั่วใหม่ ๆ ตอนเช้าเหมาะกับวันออกเดินทางจริง ๆ นะครับ!',
          'เลยเมืองออกไปประมาณ 400 เมตรจะมีปั๊มน้ำมันและจุดพักรถ ก่อนขึ้นเขาป่าสนครับ',
        ],
      },
      {
        id: 'npc_walker_1',
        name: 'แพรว',
        role: 'ชาวเมืองชานเมือง',
        x: -7.2,
        z: 68,
        axis: 'z',
        range: 18,
        shirt: 0xc97b5d,
        pants: 0x3c4d63,
        lines: [
          'วันนี้อากาศแจ่มใสมากเลยค่ะ รถสวยจัง กำลังจะขับไปทะเลเหรอคะ?',
          'ปลายทางหลวง 104 มีประภาคารสีแดงขาวสวยมาก อย่าลืมแวะเช็กอินนะคะ!',
        ],
      },
      {
        id: 'npc_walker_2',
        name: 'บอย',
        role: 'ช่างอู่แต่งรถ Overland',
        x: -9.5,
        z: 180,
        axis: 'z',
        range: 10,
        shirt: 0x3b4856,
        pants: 0x282b2e,
        hat: 0xc85a32,
        lines: [
          'เช็กลมยางกับน้ำมันให้พร้อมก่อนขึ้นเขาป่าสนนะครับ ทางโค้งชันพอสมควรเลย!',
          'ถ้าอยากลองเปลี่ยนฟีลรถ กลับไปกด [G] หน้าบ้านสลับระหว่างกระบะ รถบ้าน กับรถเก๋งได้ตลอดนะ',
        ],
      },
      {
        id: 'npc_gas_attendant',
        name: 'พี่เจษ',
        role: 'พนักงานปั๊มทางหลวง 104',
        x: getRoadCenterX(430) + 15.5,
        z: 428,
        axis: 'none',
        range: 0,
        shirt: 0xc85a32,
        pants: 0x252a30,
        hat: 0x1e563b,
        lines: [
          'สวัสดีครับ! ขับรถจอดเทียบหัวจ่ายแล้วกด [E] เติมน้ำมันเต็มถังได้เลยครับ ลิตรละ 36 บาท',
          'พ้นปั๊มนี้ไปจะเป็นทางขึ้นเขาป่าสนแล้ว วิวด้านบนจุดชมวิวผาสนสวยสุด ๆ ครับ!',
        ],
      },
      {
        id: 'npc_temple',
        name: 'ลุงบุญ',
        role: 'มัคนายก วัดผาสนธรรมาราม',
        x: getRoadCenterX(555) + 14.5,
        z: 552,
        axis: 'none',
        range: 0,
        shirt: 0xe6e0d4,
        pants: 0x4a3c2f,
        lines: [
          'สาธุครับโยม! เชิญแวะไหว้พระพุทธรูปปางสมาธิขอพรเดินทางปลอดภัยก่อนขึ้นเขาป่าสนนะครับ',
          'สามารถปักหมุดในมือถือ [M] เพื่อดูเส้นทางไปจุดชมวิวผาสนหรือหาดประภาคารได้เลยครับ',
        ],
      },
      {
        id: 'npc_hiker',
        name: 'หมอก',
        role: 'นักถ่ายภาพธรรมชาติ',
        x: getRoadCenterX(865) - 18.5,
        z: 866,
        axis: 'none',
        range: 0,
        shirt: 0x3f5a44,
        pants: 0x423a31,
        hat: 0xd4b67c,
        lines: [
          'ขึ้นมาถึงจุดชมวิวผาสนแล้ว! ลมเย็นสบายมาก อย่าลืมกด [E] เช็กอินป้ายแลนด์มาร์คตรงนี้นะครับ',
          'ขับลงเขาไปอีกนิดเดียวก็จะเห็นทะเลสีฟ้ากับประภาคารหาดทางไกลแล้วครับ!',
        ],
      },
      {
        id: 'npc_lighthouse',
        name: 'ลุงต่าย',
        role: 'คนดูแลประภาคารหาดทางไกล',
        x: getRoadCenterX(1560) + 14.5,
        z: 1554,
        axis: 'none',
        range: 0,
        shirt: 0x2b5a75,
        pants: 0x3b3d40,
        hat: 0xeae2d0,
        lines: [
          'ยินดีต้อนรับสู่แหลมประภาคาร หาดทางไกล! ขับรถมาไกลเหนื่อยไหมครับ?',
          'เดินออกไปปลายท่าเรือไม้ กม.14.5 กด [E] ตกปลากันได้เลยนะ! ปลากะพง/ปูม้าขายได้เงินจริง!',
        ],
      },
      {
        id: 'npc_market_somtum',
        name: 'ป้าแดง',
        role: 'แม่ค้าส้มตำ ตลาดสดชาวบ้าน',
        x: getRoadCenterX(275) + 15.5,
        z: 271,
        axis: 'none',
        range: 0,
        shirt: 0xc9426f,
        pants: 0x33363b,
        lines: [
          'แซ่บ ๆ จ้า! ส้มตำปูปลาร้าไก่ย่างร้อน ๆ ข้าวเหนียวมะม่วง น้ำมะพร้าวสด กด [E] เลือกซื้อได้เลยลูก!',
          'เลยไปข้างป้ายเขียวรับงานขับรถส่งของได้ด้วยนะ เที่ยวนึงได้หลายร้อยเลย!',
        ],
      },
      {
        id: 'npc_market_fruit',
        name: 'เฮียชัย',
        role: 'แผงผลไม้สด & ส่งของด่วน',
        x: getRoadCenterX(275) + 15.5,
        z: 285,
        axis: 'none',
        range: 0,
        shirt: 0x1e6b48,
        pants: 0x2b2d30,
        lines: [
          'ทุเรียนหมอนทองคัดเกรดหวานมัน! หรือถ้าอยากหาค่าน้ำมัน แวะรับงานส่งของตรงป้ายเขียวได้เลยครับ!',
          'ขับระวังรถสวนทางด้วยนะ ชนท้ายเขาระวังเจ้าของรถลงมาด่าเอาเน้อ!',
        ],
      },
      {
        id: 'npc_sunset_bay',
        name: 'ก้อย',
        role: 'นักท่องเที่ยว แหลมชมตะวัน',
        x: getRoadCenterX(3150) + 15.0,
        z: 3148,
        axis: 'none',
        range: 0,
        shirt: 0xd48a28,
        pants: 0x2b3642,
        lines: [
          'ขับมาถึงสุดทาง 3.4 กม. แล้วเหรอคะ! ตรงนี้ลมทะเลเย็นมาก เหมาะกางเต็นท์ [B] ชมพระอาทิตย์ตกที่สุดเลย!',
        ],
      },
    ];

    for (const s of specs) {
      const rig = createRiggedCharacter({
        jacketColor: s.shirt,
        pantsColor: s.pants,
        showBackpack: s.id === 'npc_hiker',
      });
      const y = s.z < 210 ? 0.15 : getTerrainHeight(s.x, s.z);
      const pos = new THREE.Vector3(s.x, y, s.z);
      rig.root.position.copy(pos);
      this.group.add(rig.root);

      this.pedestrians.push({
        id: s.id,
        name: s.name,
        role: s.role,
        lines: s.lines,
        lineIndex: 0,
        rig,
        homePos: pos.clone(),
        walkAxis: s.axis,
        walkRange: s.range,
        walkPhase: Math.random() * Math.PI * 2,
        walkSpeed: 0.42 + Math.random() * 0.2,
        currentPos: pos.clone(),
      });
    }
  }

  public update(
    dt: number,
    playerCarPos: THREE.Vector3,
    isNight: boolean
  ): void {
    // 1. Update NPC Traffic Vehicles along the exact curved 3.4 km highway spline
    for (const car of this.cars) {
      const laneOffset = car.dir === 1 ? -2.75 : 2.75;
      if (car.crashed) {
        car.crashTimer += dt;
        const blink = Math.floor(car.crashTimer * 5) % 2 === 0;
        car.taillights.emissiveIntensity = blink ? 5.0 : 0.4;
        car.headlights.emissiveIntensity = blink ? 3.5 : 0.35;

        // Angry NPC Driver stands right outside door facing the player!
        const dPos = new THREE.Vector3(car.x - car.dir * 1.65, car.y, car.z);
        car.angryRig.root.visible = true;
        car.angryRig.root.position.copy(dPos);
        car.angryRig.root.lookAt(playerCarPos.x, car.y, playerCarPos.z);
        car.angryRig.setAction('Carry', 1.6); // energetic frustrated gesture!
        car.angryRig.update(dt);

        // If player flees > 48m away, calm down and resume normal traffic
        if (Math.hypot(playerCarPos.x - car.x, playerCarPos.z - car.z) > 48) {
          car.crashed = false;
          car.angryRig.root.visible = false;
        }
        continue;
      }

      const roadX = getRoadCenterX(car.z);
      const curX = roadX + laneOffset;
      const dzToPlayer = (playerCarPos.z - car.z) * car.dir;
      const dxToPlayer = Math.abs(playerCarPos.x - curX);
      const blockedByPlayer = dzToPlayer > 0 && dzToPlayer < 12 && dxToPlayer < 3.0;

      let blockedByNpc = false;
      for (const other of this.cars) {
        if (other === car || other.dir !== car.dir) continue;
        const dAhead = (other.z - car.z) * car.dir;
        if (dAhead > 0 && dAhead < 18) {
          blockedByNpc = true;
          break;
        }
      }
      // Smart Thai Traffic AI: gently yield & stop when rural cows are crossing the road ahead!
      for (const cow of this.cows) {
        if (Math.abs(cow.xOffset) < 6.2) {
          const dCow = (cow.z - car.z) * car.dir;
          if (dCow > 0 && dCow < 14) {
            blockedByNpc = true;
            break;
          }
        }
      }

      const targetSpeed = blockedByPlayer || blockedByNpc ? 0 : car.baseSpeed;
      car.currentSpeed = THREE.MathUtils.lerp(car.currentSpeed, targetSpeed, Math.min(1, dt * 4.5));
      car.z += car.dir * car.currentSpeed * dt;

      if (car.z > 3320) car.z = -60;
      if (car.z < -65) car.z = 3315;

      const nx = getRoadCenterX(car.z) + laneOffset;
      const ny = getRoadElevation(car.z) + 0.04;
      const tangent = getRoadTangent(car.z).multiplyScalar(car.dir);

      car.x = nx;
      car.y = ny;
      car.mesh.position.set(nx, ny, car.z);
      car.mesh.lookAt(nx + tangent.x * 5, ny + tangent.y * 5, car.z + tangent.z * 5);

      const spinDelta = (car.currentSpeed * dt) / 0.34;
      for (const w of car.wheels) {
        w.rotation.x += spinDelta;
      }
      car.headlights.emissiveIntensity = isNight ? 3.2 : 0.35;
      car.taillights.emissiveIntensity = targetSpeed === 0 ? 3.5 : isNight ? 1.4 : 0.35;
      const blinkOn = targetSpeed === 0 && Math.floor(performance.now() * 0.005) % 2 === 0;
      car.turnSignalMat.emissiveIntensity = blinkOn ? 4.2 : 0.1;
    }

    // 2. Animate ONLY Nearby Rigged Skeletal NPC Pedestrians (distance-cull > 140m -> huge CPU/GPU savings!)
    for (const p of this.pedestrians) {
      const distSq =
        (p.currentPos.x - playerCarPos.x) ** 2 + (p.currentPos.z - playerCarPos.z) ** 2;
      const visible = distSq < 140 * 140;
      p.rig.root.visible = visible;
      if (!visible) continue;

      if (p.walkAxis === 'z' && p.walkRange > 0) {
        p.walkPhase += dt * p.walkSpeed;
        const offset = Math.sin(p.walkPhase) * p.walkRange;
        const vel = Math.cos(p.walkPhase);
        const nz = p.homePos.z + offset;
        const ny = nz < 210 ? 0.15 : getTerrainHeight(p.homePos.x, nz);

        p.currentPos.set(p.homePos.x, ny, nz);
        p.rig.root.position.copy(p.currentPos);
        p.rig.root.rotation.y = vel >= 0 ? Math.PI : 0;
        p.rig.setAction('Walk', 0.95);
      } else {
        p.rig.root.rotation.y =
          p.homePos.x < getRoadCenterX(p.homePos.z) ? -Math.PI / 2 : Math.PI / 2;
        p.rig.setAction('Idle', 1.0);
      }
      p.rig.update(dt);
    }

    // 3. Animate Countryside Thai Cows leisurely crossing rural stretches (trot fast when shooed by Horn [H]!)
    for (const cow of this.cows) {
      const distSq = (cow.baseRoadX + cow.xOffset - playerCarPos.x) ** 2 + (cow.z - playerCarPos.z) ** 2;
      cow.group.visible = distSq < 190 * 190;
      if (!cow.group.visible) continue;
      const spd = cow.shooed ? 4.4 : cow.speed;
      const diff = cow.targetOffset - cow.xOffset;
      if (Math.abs(diff) < 0.25) {
        cow.shooed = false;
        cow.targetOffset = cow.xOffset > 0 ? -10.5 : 10.5;
      } else {
        cow.xOffset += Math.sign(diff) * spd * dt;
        cow.group.rotation.y = diff > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
      const wx = cow.baseRoadX + cow.xOffset;
      const wy = getTerrainHeight(wx, cow.z);
      cow.group.position.set(wx, wy, cow.z);
    }
  }
}
