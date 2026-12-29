import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { PoliceAlertState } from '../state/gameStore';

interface PoliceOfficerRig {
  group: THREE.Group;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  batonMat: THREE.MeshStandardMaterial;
  homePos: THREE.Vector3;
}

interface CheckpointInstance {
  id: string;
  label: string;
  z: number;
  cx: number;
  cy: number;
  stopPos: THREE.Vector3;
  greenRing: THREE.Mesh;
  greenRingMat: THREE.MeshBasicMaterial;
  beaconRed: THREE.MeshStandardMaterial;
  beaconBlue: THREE.MeshStandardMaterial;
  officer: PoliceOfficerRig;
  clearedTimer: number;
  inspectProgress: number;
  wasApproached: boolean;
}

export interface PoliceCallbacks {
  onInspectionStart: (label: string) => void;
  onInspectionPass: (label: string) => void;
  onChaseStart: (reason: string) => void;
  onChaseEscaped: () => void;
  onChaseCaught: (reason: string) => void;
  onAlertUpdate: (alert: PoliceAlertState | null) => void;
}

function makeThaiPoliceSign(title: string, subtitle: string): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Reflective Thai Highway Police Red-White-Navy Signboard
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 232);

  // Top navy bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(20, 20, 472, 56);
  ctx.fillStyle = '#fde047';
  ctx.font = '700 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ตำรวจทางหลวง · HIGHWAY POLICE', 256, 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 54px sans-serif';
  ctx.fillText(title, 256, 152);

  ctx.fillStyle = '#fef08a';
  ctx.font = '700 30px sans-serif';
  ctx.fillText(subtitle, 256, 212);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 1.4, 0.12),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 })
  );
  board.position.set(0, 2.1, 0);
  g.add(board);

  // Two steel posts strictly BEHIND the signboard so zero pole occlusion!
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 0.5, roughness: 0.4 });
  for (const sx of [-1.05, 1.05]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8), poleMat);
    p.position.set(sx, 1.1, -0.14);
    g.add(p);
  }
  return g;
}

function buildThaiPoliceOfficer(withBaton: boolean): PoliceOfficerRig {
  const g = new THREE.Group();
  const khaki = new THREE.MeshStandardMaterial({ color: 0x6f593b, roughness: 0.82 });
  const vest = new THREE.MeshStandardMaterial({
    color: 0xd9f938,
    emissive: 0x3b4a06,
    emissiveIntensity: 0.45,
    roughness: 0.48,
  });
  const skin = new THREE.MeshStandardMaterial({ color: 0xe2b793, roughness: 0.72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.8 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf4c430, metalness: 0.75, roughness: 0.25 });

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.78, 8), khaki);
  leftLeg.position.set(-0.11, 0.42, 0);
  const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.068, 0.78, 8), khaki);
  rightLeg.position.set(0.11, 0.42, 0);
  g.add(leftLeg, rightLeg);

  // Khaki torso + Neon reflective traffic vest with silver stripes
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), khaki);
  torso.position.y = 1.08;
  torso.castShadow = true;
  const vestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.26), vest);
  vestMesh.position.y = 1.08;
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.26), dark);
  belt.position.y = 0.81;
  g.add(torso, vestMesh, belt);

  // Head + Thai Police Peaked Cap (หมวกหม้อตาลตำรวจไทย)
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 12), skin);
  head.position.y = 1.51;
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.1, 12), khaki);
  capCrown.position.y = 1.63;
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.04, 12), new THREE.MeshStandardMaterial({ color: 0x8b1e24, roughness: 0.6 }));
  capBand.position.y = 1.58;
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.12), dark);
  capVisor.position.set(0, 1.57, 0.13);
  const badge = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), gold);
  badge.position.set(0, 1.63, 0.14);
  g.add(head, capCrown, capBand, capVisor, badge);

  // Left arm (relaxed)
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.52, 8), khaki);
  leftArm.position.set(-0.27, 1.04, 0);
  g.add(leftArm);

  // Articulated Right Arm + Glowing Red Thai Traffic Baton (กระบองไฟจราจร!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 1.28, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.48, 8), khaki);
  rightArmMesh.position.set(0, -0.22, 0);
  rightArmPivot.add(rightArmMesh);

  const batonMat = new THREE.MeshStandardMaterial({
    color: 0xff2b2b,
    emissive: 0xff1e1e,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  if (withBaton) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 6), dark);
    handle.position.set(0, -0.48, 0.08);
    handle.rotation.x = Math.PI / 2 - 0.3;
    const glowStick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), batonMat);
    glowStick.position.set(0, -0.45, 0.32);
    glowStick.rotation.x = Math.PI / 2 - 0.3;
    rightArmPivot.add(handle, glowStick);
  }
  g.add(rightArmPivot);

  return {
    group: g,
    rightArm: rightArmPivot,
    leftLeg,
    rightLeg,
    batonMat,
    homePos: new THREE.Vector3(),
  };
}

function buildThaiPolicePatrolCar(): {
  group: THREE.Group;
  redBarMat: THREE.MeshStandardMaterial;
  blueBarMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
} {
  const g = new THREE.Group();
  // Authentic Royal Thai Police Maroon/Burgundy & Crisp White Patrol Sedan
  const maroon = new THREE.MeshStandardMaterial({ color: 0x6e1423, metalness: 0.35, roughness: 0.26 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, metalness: 0.15, roughness: 0.28 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x16222c, roughness: 0.1, metalness: 0.4 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.82 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.9 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.62, 4.45), maroon);
  lower.position.y = 0.62;
  lower.castShadow = true;
  const whiteStripe = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.2, 4.32), white);
  whiteStripe.position.y = 0.72;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.2), white);
  cabin.position.set(0, 1.18, -0.1);
  cabin.castShadow = true;
  const windF = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.44, 0.08), glass);
  windF.position.set(0, 1.18, 0.98);
  windF.rotation.x = -0.3;
  const windR = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.42, 0.08), glass);
  windR.position.set(0, 1.18, -1.18);
  windR.rotation.x = 0.3;

  // Front headlights & rear taillights
  const hlMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffe4a0, emissiveIntensity: 3.0 });
  const tlMat = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 2.2 });
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), hlMat);
    hl.position.set(sx, 0.68, 2.24);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.08), tlMat);
    tl.position.set(sx, 0.68, -2.24);
    g.add(hl, tl);
  }

  // Flashing Red-Blue Roof Lightbar!
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.26), dark);
  barBase.position.set(0, 1.49, 0.05);
  const redBarMat = new THREE.MeshStandardMaterial({
    color: 0xff1f1f,
    emissive: 0xff1111,
    emissiveIntensity: 4.5,
  });
  const blueBarMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 4.5,
  });
  const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), redBarMat);
  redPod.position.set(-0.3, 1.56, 0.05);
  const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.24), blueBarMat);
  bluePod.position.set(0.3, 1.56, 0.05);
  // Zero-recompile additive roof siren halo (replaces PointLight so starting a chase NEVER freezes WebGL shaders!)
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff2222,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sirenHalo = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), haloMat);
  sirenHalo.position.set(0, 1.65, 0.05);

  // 4 Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.94, 1.38], [0.94, 1.38], [-0.94, -1.35], [0.94, -1.35]]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.34, wz);
    g.add(w);
  }

  g.add(lower, whiteStripe, cabin, windF, windR, barBase, redPod, bluePod, sirenHalo);
  return { group: g, redBarMat, blueBarMat, haloMat };
}

/**
 * Realistic Thai Highway Police Checkpoints (ด่านตรวจตำรวจทางหลวง) + Live Police Pursuit System!
 * - Slow down & park inside the Glowing Green Circle -> Officer walks to your car window & inspects!
 * - Blow past the checkpoint at speed -> Siren & Flashing Patrol Car chases you down Highway 104!
 * - Hit-and-Run after NPC crash -> 50% chance witnesses call 191 triggering an immediate chase!
 */
export class ThaiPoliceSystem {
  public readonly group = new THREE.Group();
  private checkpoints: CheckpointInstance[] = [];

  // Active Pursuit Patrol Car
  private chaseCar: ReturnType<typeof buildThaiPolicePatrolCar>;
  public chaseActive = false;
  private chaseReason = '';
  private chasePos = new THREE.Vector3();
  private chaseYaw = 0;
  private chaseSpeed = 0;
  private escapePct = 0;
  private caughtTimer = 0;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);

    // 3 Iconic Thai Highway Police Checkpoints:
    // #1 Right at City Exit (Z=212 -> encounter within ~15s of leaving home!)
    // #2 Mountain Pass Ascent (Z=690)
    // #3 Southern Coast Entry (Z=1950)
    this.buildCheckpoint('cp_city_exit', 'ด่านตรวจทางหลวง กม.1 (ทางออกชานเมือง)', 212);
    this.buildCheckpoint('cp_mountain', 'ด่านตรวจทางหลวง กม.4 (ทางขึ้นดอยผาสน)', 690);
    this.buildCheckpoint('cp_coast', 'ด่านตรวจทางหลวง กม.19 (ทางเข้าอ่าวใต้)', 1950);

    // Keep chaseCar ALWAYS visible (parked below ground y=-120 when idle) so shaders & GPU buffers are 100% pre-warmed -> ZERO freeze on chase start!
    this.chaseCar = buildThaiPolicePatrolCar();
    this.chaseCar.group.position.set(0, -120, 0);
    this.chaseCar.group.visible = true;
    this.group.add(this.chaseCar.group);
  }

  private buildCheckpoint(id: string, label: string, z: number): void {
    const cx = getRoadCenterX(z);
    const cy = getRoadElevation(z);
    const g = new THREE.Group();

    // 1. Thai Police Red-White Striped Canopy Tent on West Roadside
    const tentX = cx - 8.6;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45 });
    const redTent = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.72 });
    const whiteTent = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
    for (const [px, pz] of [[-2.0, -2.0], [2.0, -2.0], [-2.0, 2.0], [2.0, 2.0]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), poleMat);
      p.position.set(tentX + px, cy + 1.25, z + pz);
      g.add(p);
    }
    const roofBase = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.15, 4), redTent);
    roofBase.position.set(tentX, cy + 3.05, z);
    roofBase.rotation.y = Math.PI / 4;
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.34, 4.3), whiteTent);
    roofTrim.position.set(tentX, cy + 2.45, z);
    g.add(roofBase, roofTrim);

    // Folding wooden table under tent
    const table = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.78, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x8b6742, roughness: 0.85 })
    );
    table.position.set(tentX + 0.4, cy + 0.39, z);
    g.add(table);

    // 1b. Unmistakable Overhead Thai Highway Police Arch Gantry spanning the road (visible from 180m+ away!)
    for (const sx of [-6.8, 6.8]) {
      const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 5.8, 8), poleMat);
      gPost.position.set(cx + sx, cy + 2.9, z);
      g.add(gPost);
    }
    const gBeam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.36, 0.36), redTent);
    gBeam.position.set(cx, cy + 5.7, z);
    g.add(gBeam);
    const overheadBoard = makeThaiPoliceSign('ด่านตรวจตำรวจทางหลวง', 'ชะลอรถ · จอดตรวจในวงกลมสีเขียว');
    overheadBoard.scale.set(2.1, 1.05, 1.0);
    overheadBoard.position.set(cx, cy + 3.9, z);
    overheadBoard.rotation.y = Math.PI;
    g.add(overheadBoard);

    // 2. Reflective Thai "หยุดตรวจ · ตำรวจทางหลวง" Signboards before & at checkpoint
    const advanceSign = makeThaiPoliceSign('ด่านตรวจข้างหน้า', 'โปรดชะลอความเร็ว · 50 ม.');
    advanceSign.position.set(getRoadCenterX(z - 42) + 7.2, getRoadElevation(z - 42), z - 42);
    advanceSign.rotation.y = Math.PI;
    g.add(advanceSign);

    const stopSign = makeThaiPoliceSign('หยุดตรวจ (STOP)', 'จอดในวงกลมสีเขียว');
    stopSign.position.set(cx + 7.0, cy, z - 6);
    stopSign.rotation.y = Math.PI;
    g.add(stopSign);

    // 3. Orange/White Reflective Traffic Cones + Red/White Steel Barriers funneling lanes
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x444444,
      emissiveIntensity: 0.4,
    });
    for (let i = -3; i <= 3; i++) {
      const cz = z + i * 4.5;
      const crx = getRoadCenterX(cz);
      const cry = getRoadElevation(cz);
      for (const sideX of [-5.2, 5.2]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 8), coneMat);
        cone.position.set(crx + sideX, cry + 0.34, cz);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.14, 8), stripeMat);
        band.position.set(crx + sideX, cry + 0.44, cz);
        g.add(cone, band);
      }
    }

    // Steel barrier panels on sides
    for (const [bx, bz] of [[cx - 5.4, z - 3], [cx + 5.4, z + 3]]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 2.2), redTent);
      bar.position.set(bx, cy + 0.52, bz);
      const barW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.25, 2.2), whiteTent);
      barW.position.set(bx, cy + 0.72, bz);
      g.add(bar, barW);
    }

    // 4. Roadside Flashing Red/Blue LED Strobe Beacon Tripod!
    const beaconRed = new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff1111, emissiveIntensity: 3.5 });
    const beaconBlue = new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 3.5 });
    const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.5, 6), poleMat);
    tripod.position.set(cx - 5.6, cy + 0.75, z - 8);
    const bRed = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), beaconRed);
    bRed.position.set(cx - 5.74, cy + 1.62, z - 8);
    const bBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), beaconBlue);
    bBlue.position.set(cx - 5.46, cy + 1.62, z - 8);
    g.add(tripod, bRed, bBlue);

    // 5. Parked Thai Highway Police Patrol Car right beside the tent!
    const parkedCar = buildThaiPolicePatrolCar();
    parkedCar.group.position.set(cx - 9.4, cy, z + 7.5);
    parkedCar.group.rotation.y = 0.26;
    g.add(parkedCar.group);

    // 6. Glowing Green Stop Zone Circle directly on the inspection lane (lifted cleanly above asphalt -> zero Z-fighting!)
    const stopPos = new THREE.Vector3(cx - 1.4, cy + 0.16, z);
    const greenRingMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const greenRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.8, 32), greenRingMat);
    greenRing.rotation.x = -Math.PI / 2;
    greenRing.position.copy(stopPos);
    const greenDisk = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    greenDisk.rotation.x = -Math.PI / 2;
    greenDisk.position.set(stopPos.x, stopPos.y - 0.01, stopPos.z);
    g.add(greenRing, greenDisk);

    // 7. Two Articulated Thai Police Officers (Officer 1 waves baton & walks to driver window; Officer 2 stands watch at tent!)
    const officer1 = buildThaiPoliceOfficer(true);
    officer1.homePos.set(cx - 4.5, cy, z - 1.2);
    officer1.group.position.copy(officer1.homePos);
    officer1.group.rotation.y = Math.PI * 0.68;
    g.add(officer1.group);

    const officer2 = buildThaiPoliceOfficer(false);
    officer2.group.position.set(tentX + 1.4, cy, z + 0.6);
    officer2.group.rotation.y = Math.PI * 0.45;
    g.add(officer2.group);

    this.group.add(g);
    this.checkpoints.push({
      id,
      label,
      z,
      cx,
      cy,
      stopPos,
      greenRing,
      greenRingMat,
      beaconRed,
      beaconBlue,
      officer: officer1,
      clearedTimer: 0,
      inspectProgress: 0,
      wasApproached: false,
    });
  }

  public startChase(playerPos: THREE.Vector3, reason: string, cb: PoliceCallbacks): void {
    if (this.chaseActive) return;
    this.chaseActive = true;
    this.chaseReason = reason;
    this.escapePct = 0;
    this.caughtTimer = 0;

    // Spawn patrol car 52m behind from a relaxed pull-out speed (8 m/s) so player escapes smoothly!
    const spawnZ = Math.max(15, playerPos.z - 52);
    const sx = getRoadCenterX(spawnZ);
    const sy = Math.max(0, getTerrainHeight(sx, spawnZ));
    this.chasePos.set(sx, sy, spawnZ);
    this.chaseYaw = 0;
    this.chaseSpeed = 8;
    this.chaseCar.group.position.copy(this.chasePos);
    this.chaseCar.group.visible = true;
    cb.onChaseStart(reason);
  }

  public triggerHitAndRunRoll(playerPos: THREE.Vector3, cb: PoliceCallbacks): boolean {
    if (this.chaseActive) return true;
    if (Math.random() < 0.5) {
      this.startChase(
        playerPos,
        'มีพลเมืองดีแจ้ง 191 ว่าคุณชนแล้วหนี! ตำรวจทางหลวงกำลังไล่ล่า!',
        cb
      );
      return true;
    }
    return false;
  }

  public update(
    dt: number,
    elapsed: number,
    isDriving: boolean,
    playerPos: THREE.Vector3,
    speedKmh: number,
    cb: PoliceCallbacks
  ): void {
    const strobeRed = Math.floor(elapsed * 5.8) % 2 === 0;
    let activeAlert: PoliceAlertState | null = null;

    // 1. Animate Checkpoints, Baton Waving, Green Stop Zone Inspection & Speeding Detection
    for (const cp of this.checkpoints) {
      if (cp.clearedTimer > 0) cp.clearedTimer = Math.max(0, cp.clearedTimer - dt);

      // Flash checkpoint LED beacons
      cp.beaconRed.emissiveIntensity = strobeRed ? 4.5 : 0.25;
      cp.beaconBlue.emissiveIntensity = strobeRed ? 0.25 : 4.5;

      // Pulse glowing green stop circle
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.06;
      cp.greenRing.scale.set(pulse, pulse, 1);
      cp.greenRingMat.color.setHex(cp.clearedTimer > 0 ? 0x38bdf8 : 0x22c55e);

      const distToStop = Math.hypot(playerPos.x - cp.stopPos.x, playerPos.z - cp.stopPos.z);
      const dz = playerPos.z - cp.z; // negative = approaching from south, positive = passed north

      // Approaching from south (within 75m ahead of checkpoint)
      if (isDriving && !this.chaseActive && cp.clearedTimer <= 0 && dz > -75 && dz < 16) {
        cp.wasApproached = true;

        if (distToStop < 6.4 && speedKmh < 8.5) {
          // Player stopped politely inside the GREEN CIRCLE -> Officer walks over to inspect!
          if (cp.inspectProgress === 0) {
            cb.onInspectionStart(cp.label);
          }
          cp.inspectProgress += dt;

          // Walk officer smoothly right beside driver window!
          const targetX = playerPos.x - 1.95;
          const targetZ = playerPos.z + 0.35;
          const targetY = Math.max(0, getTerrainHeight(targetX, targetZ));
          const off = cp.officer;
          const dx = targetX - off.group.position.x;
          const dzo = targetZ - off.group.position.z;
          const distOff = Math.hypot(dx, dzo);
          if (distOff > 0.22) {
            const step = Math.min(distOff, dt * 2.1);
            off.group.position.x += (dx / distOff) * step;
            off.group.position.z += (dzo / distOff) * step;
            off.group.position.y = targetY;
            off.group.rotation.y = Math.atan2(dx, dzo);
            // Walking leg stride
            off.leftLeg.rotation.x = Math.sin(elapsed * 9) * 0.42;
            off.rightLeg.rotation.x = -Math.sin(elapsed * 9) * 0.42;
          } else {
            // Arrived beside window -> Face driver & gesture politely while talking!
            off.group.rotation.y = Math.atan2(
              playerPos.x - off.group.position.x,
              playerPos.z - off.group.position.z
            );
            off.leftLeg.rotation.x = 0;
            off.rightLeg.rotation.x = 0;
            off.rightArm.rotation.x = -0.9 + Math.sin(elapsed * 4.5) * 0.16;
          }

          const pct = Math.min(100, Math.round((cp.inspectProgress / 3.6) * 100));
          activeAlert = {
            mode: 'inspecting',
            distanceM: 0,
            escapePct: pct,
            message: `เจ้าหน้าที่กำลังเดินมาตรวจเอกสาร... (${pct}%)`,
          };

          if (cp.inspectProgress >= 3.6) {
            cp.inspectProgress = 0;
            cp.clearedTimer = 90;
            cp.wasApproached = false;
            cb.onInspectionPass(cp.label);
          }
        } else {
          // Player still approaching -> Officer waves glowing red traffic baton!
          cp.inspectProgress = Math.max(0, cp.inspectProgress - dt * 2);
          cp.officer.rightArm.rotation.x = -2.1 + Math.sin(elapsed * 7.5) * 0.55;
          cp.officer.rightArm.rotation.z = 0.25 + Math.sin(elapsed * 7.5) * 0.2;
          activeAlert = {
            mode: 'checkpoint',
            distanceM: Math.max(0, Math.round(cp.z - playerPos.z)),
            escapePct: 0,
            message: 'ด่านตรวจตำรวจทางหลวง! ชะลอรถจอดในวงกลมสีเขียว',
          };
        }
      } else {
        // Walk officer back home smoothly & idle wave
        const off = cp.officer;
        const dx = off.homePos.x - off.group.position.x;
        const dzo = off.homePos.z - off.group.position.z;
        const dHome = Math.hypot(dx, dzo);
        if (dHome > 0.15) {
          const step = Math.min(dHome, dt * 1.9);
          off.group.position.x += (dx / dHome) * step;
          off.group.position.z += (dzo / dHome) * step;
          off.group.rotation.y = Math.atan2(dx, dzo);
          off.leftLeg.rotation.x = Math.sin(elapsed * 8) * 0.35;
          off.rightLeg.rotation.x = -Math.sin(elapsed * 8) * 0.35;
        } else {
          off.leftLeg.rotation.x = 0;
          off.rightLeg.rotation.x = 0;
          off.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 4.2) * 0.35;
        }

        // Did player blow straight past the checkpoint without stopping?! -> TRIGGER CHASE!
        if (
          isDriving &&
          !this.chaseActive &&
          cp.wasApproached &&
          cp.clearedTimer <= 0 &&
          dz >= 16 &&
          dz < 45
        ) {
          cp.wasApproached = false;
          if (speedKmh > 24) {
            cp.clearedTimer = 45;
            this.startChase(
              playerPos,
              `ขับฝ่า${cp.label}! รถตำรวจทางหลวงเปิดไซเรนไล่ล่าแล้ว!`,
              cb
            );
          }
        }
      }
    }

    // 2. Active Live 3D Police Patrol Car Pursuit AI!
    if (this.chaseActive) {
      this.chaseCar.redBarMat.emissiveIntensity = strobeRed ? 5.5 : 0.2;
      this.chaseCar.blueBarMat.emissiveIntensity = strobeRed ? 0.2 : 5.5;
      this.chaseCar.haloMat.color.setHex(strobeRed ? 0xff2b2b : 0x3b82f6);
      this.chaseCar.haloMat.opacity = 0.26;

      const dx = playerPos.x - this.chasePos.x;
      const dz = playerPos.z - this.chasePos.z;
      const dist = Math.hypot(dx, dz);

      // Relaxed, fun chase speed (~55–61 km/h max) so ANY vehicle cruising smoothly escapes with ease!
      const desiredSpeed = dist > 65 ? 17.0 : dist > 18 ? 15.2 : Math.max(6, (speedKmh / 3.6) * 0.82);
      this.chaseSpeed = THREE.MathUtils.lerp(this.chaseSpeed, desiredSpeed, Math.min(1, dt * 1.1));

      // Steer smoothly toward player (blending slightly with highway centerline so patrol car stays realistic)
      const aimX = dist > 35 ? THREE.MathUtils.lerp(playerPos.x, getRoadCenterX(this.chasePos.z + 18), 0.35) : playerPos.x;
      const aimZ = playerPos.z - (dist < 14 ? 4.5 : 0);
      const targetYaw = Math.atan2(aimX - this.chasePos.x, aimZ - this.chasePos.z);
      let diff = targetYaw - this.chaseYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.chaseYaw += THREE.MathUtils.clamp(diff, -2.0 * dt, 2.0 * dt);

      if (dist > 7.5) {
        this.chasePos.x += Math.sin(this.chaseYaw) * this.chaseSpeed * dt;
        this.chasePos.z += Math.cos(this.chaseYaw) * this.chaseSpeed * dt;
      }
      this.chasePos.y = Math.max(0, getTerrainHeight(this.chasePos.x, this.chasePos.z));
      this.chaseCar.group.position.copy(this.chasePos);
      this.chaseCar.group.rotation.y = this.chaseYaw;

      // Fast, satisfying Escape Progress (~7–9s escape; instant escape > 85m!)
      if (dist > 85) {
        this.escapePct = 100;
      } else if (dist > 22) {
        const gain = dist > 50 ? 28 : 16;
        this.escapePct = Math.min(100, this.escapePct + dt * gain);
      } else if (dist < 12) {
        this.escapePct = Math.max(0, this.escapePct - dt * 1.5);
      }

      if (dist < 8.5 && speedKmh < 5) {
        this.caughtTimer += dt;
      } else {
        this.caughtTimer = Math.max(0, this.caughtTimer - dt * 2.5);
      }

      if (this.escapePct >= 100) {
        this.chaseActive = false;
        this.chaseCar.group.position.set(0, -120, 0);
        this.chaseCar.haloMat.opacity = 0;
        cb.onChaseEscaped();
        cb.onAlertUpdate(null);
        return;
      }

      if (this.caughtTimer >= 4.5) {
        const reason = this.chaseReason;
        this.chaseActive = false;
        this.chaseCar.group.position.set(0, -120, 0);
        this.chaseCar.haloMat.opacity = 0;
        cb.onChaseCaught(reason);
        cb.onAlertUpdate(null);
        return;
      }

      activeAlert = {
        mode: 'chase',
        distanceM: Math.round(dist),
        escapePct: Math.round(this.escapePct),
        message: `ตำรวจทางหลวงไล่ล่า! ระยะห่าง ${Math.round(dist)} ม. · ขับหนีให้พ้น!`,
      };
    }

    cb.onAlertUpdate(activeAlert);
  }
}
