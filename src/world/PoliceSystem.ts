import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { PoliceAlertState } from '../state/gameStore';
import { createRealisticTrafficCone, createRoadBarrier } from './SignFactory';
import { loadModelTemplate } from './ModelLibrary';
import { WorldHotspot } from './OpenWorld';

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
  onSuspectRam?: (hpLeft: number, hitStrength: number) => void;
  onSuspectFlipped?: (suspectName: string, reward: number, xpGain: number) => void;
  onDutyProgress?: (distanceM: number, hp: number, flipped: boolean) => void;
}

export interface PoliceMissionDef {
  suspectName: string;
  suspectVehicle: string;
  paintHex: number;
  baseSpeedMs: number;
  reward: number;
  xp: number;
}

export const POLICE_MISSIONS: PoliceMissionDef[] = [
  {
    suspectName: 'แก๊งซิ่งป่วนทางหลวง 104',
    suspectVehicle: 'รถเก๋งแต่งซิ่งสีดำเงา',
    paintHex: 0x181c24,
    baseSpeedMs: 18.5,
    reward: 1500,
    xp: 220,
  },
  {
    suspectName: 'แก๊งขนของเถื่อนแหกด่าน',
    suspectVehicle: 'รถเก๋งหลบหนีสีน้ำเงินเข้ม',
    paintHex: 0x172554,
    baseSpeedMs: 20.8,
    reward: 2200,
    xp: 320,
  },
  {
    suspectName: 'โจรปล้นร้านทองซิ่งหนีลงใต้',
    suspectVehicle: 'รถสปอร์ตเทอร์โบสีแดงเข้ม',
    paintHex: 0x7f1d1d,
    baseSpeedMs: 23.0,
    reward: 3200,
    xp: 450,
  },
];

function makeThaiPoliceBoardOnly(title: string, subtitle: string, w = 5.4, h = 1.48): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 640, 192);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 624, 176);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(14, 14, 612, 46);
  ctx.fillStyle = '#fde047';
  ctx.font = '700 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ตำรวจทางหลวง · ROYAL THAI HIGHWAY POLICE', 320, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px sans-serif';
  ctx.fillText(title, 320, 114);
  ctx.fillStyle = '#fef08a';
  ctx.font = '700 24px sans-serif';
  ctx.fillText(subtitle, 320, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const backMat = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.6, roughness: 0.45 });
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
  const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), [
    backMat,
    backMat,
    backMat,
    backMat,
    faceMat,
    faceMat,
  ]);
  board.castShadow = true;
  return board;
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
  board.castShadow = true;
  g.add(board);

  // Two steel posts strictly BEHIND the signboard, embedded -1.4m into terrain + concrete bases (ZERO floating!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xd4d8dc, metalness: 0.55, roughness: 0.38 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x8d8b84, roughness: 0.92 });
  for (const sx of [-1.05, 1.05]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 3.65, 8), poleMat);
    p.position.set(sx, 0.425, -0.14);
    p.castShadow = true;
    const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.42, 8), footMat);
    f.position.set(sx, -0.08, -0.14);
    f.receiveShadow = true;
    g.add(p, f);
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

  // Active Pursuit Patrol Car (chasing player when player breaks law)
  private chaseCar: ReturnType<typeof buildThaiPolicePatrolCar>;
  public chaseActive = false;
  private chaseReason = '';
  private chasePos = new THREE.Vector3();
  private chaseYaw = 0;
  private chaseSpeed = 0;
  private escapePct = 0;
  private caughtTimer = 0;

  // Player-as-Police-Officer Criminal Pursuit & Ram-to-Flip Mission State!
  private suspectGroup = new THREE.Group();
  private suspectBodyPivot = new THREE.Group();
  private suspectPaintMat = new THREE.MeshPhysicalMaterial({
    color: 0x181c24,
    metalness: 0.62,
    roughness: 0.2,
    clearcoat: 1.0,
  });
  private suspectBeaconMesh!: THREE.Mesh;
  private suspectSmoke!: THREE.Points;
  private dutyMissionActive = false;
  private dutyMissionDef: PoliceMissionDef = POLICE_MISSIONS[0];
  private suspectPos = new THREE.Vector3(0, -120, 0);
  private suspectYaw = 0;
  private suspectSpeed = 0;
  private suspectLaneOffset = 1.6;
  private suspectHp = 100;
  private suspectRamCooldown = 0;
  private suspectFlipping = false;
  private suspectFlipT = 0;
  private suspectFlipStartPos = new THREE.Vector3();
  private suspectFlipDir = 1;
  private suspectFlipDone = false;

  constructor(scene: THREE.Scene, hotspots?: WorldHotspot[]) {
    scene.add(this.group);

    // 3 Iconic Thai Highway Police Checkpoints:
    // #1 Right at City Exit (Z=212 -> encounter within ~15s of leaving home!)
    // #2 Mountain Pass Ascent (Z=690)
    // #3 Southern Coast Entry (Z=1950)
    this.buildCheckpoint('cp_city_exit', 'ด่านตรวจทางหลวง กม.1 (ทางออกชานเมือง)', 212, hotspots);
    this.buildCheckpoint('cp_mountain', 'ด่านตรวจทางหลวง กม.4 (ทางขึ้นดอยผาสน)', 690, hotspots);
    this.buildCheckpoint('cp_coast', 'ด่านตรวจทางหลวง กม.19 (ทางเข้าอ่าวใต้)', 1950);

    // Keep chaseCar ALWAYS visible (parked below ground y=-120 when idle) so shaders & GPU buffers are 100% pre-warmed -> ZERO freeze on chase start!
    this.chaseCar = buildThaiPolicePatrolCar();
    this.chaseCar.group.position.set(0, -120, 0);
    this.chaseCar.group.visible = true;
    this.group.add(this.chaseCar.group);

    // Build Pre-Warmed Sculpted GLB Suspect Getaway Car (parked at y=-120 until player starts Police Duty!)
    this.buildSuspectGetawayCar();
  }

  private buildSuspectGetawayCar(): void {
    this.suspectGroup.position.set(0, -120, 0);
    this.suspectGroup.add(this.suspectBodyPivot);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e1722,
      roughness: 0.06,
      metalness: 0.3,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    const goldRim = new THREE.MeshStandardMaterial({ color: 0xe6b43a, metalness: 0.88, roughness: 0.2 });
    const hlMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x7dd3fc, emissiveIntensity: 3.2 });
    const tlMat = new THREE.MeshStandardMaterial({ color: 0xff1e2d, emissive: 0xff1122, emissiveIntensity: 3.6 });

    loadModelTemplate('assets/models/touring_sedan.glb').then((tpl) => {
      if (!tpl) return;
      const car = tpl.clone(true);
      car.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const n = obj.name;
        const m = obj.material;
        const mName = m && !Array.isArray(m) ? m.name : '';
        if (n.startsWith('Glass_') || mName.includes('Glass')) obj.material = glassMat;
        else if (n.startsWith('Light_Head')) obj.material = hlMat;
        else if (n.startsWith('Light_Tail')) obj.material = tlMat;
        else if (n.includes('Rim') || mName.includes('Rim')) obj.material = goldRim;
        else if (mName.startsWith('CarPaint') || n.startsWith('Chassis_') || n.startsWith('Body_')) {
          obj.material = this.suspectPaintMat;
        }
      });
      this.suspectBodyPivot.add(car);
    });

    // High-visibility pulsing red target arrow floating above the fugitive car!
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this.suspectBeaconMesh = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 4), arrowMat);
    this.suspectBeaconMesh.rotation.x = Math.PI;
    this.suspectBeaconMesh.position.set(0, 3.3, 0);
    this.suspectGroup.add(this.suspectBeaconMesh);

    // Rising engine smoke when damaged or flipped upside-down!
    const sp = new Float32Array(26 * 3);
    for (let i = 0; i < 26; i++) {
      sp[i * 3] = (Math.random() - 0.5) * 1.1;
      sp[i * 3 + 1] = 0.7 + Math.random() * 2.2;
      sp[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.suspectSmoke = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.62, transparent: true, opacity: 0.72, depthWrite: false })
    );
    this.suspectSmoke.visible = false;
    this.suspectGroup.add(this.suspectSmoke);
    this.group.add(this.suspectGroup);
  }

  public startDutyMission(missionIndex: number, playerPos: THREE.Vector3): PoliceMissionDef {
    // Cancel any police chase against the player since player is now an Officer on Duty!
    if (this.chaseActive) {
      this.chaseActive = false;
      this.chaseCar.group.position.set(0, -120, 0);
      this.chaseCar.haloMat.opacity = 0;
    }

    const def = POLICE_MISSIONS[missionIndex % POLICE_MISSIONS.length];
    this.dutyMissionDef = def;
    this.dutyMissionActive = true;
    this.suspectHp = 100;
    this.suspectRamCooldown = 0;
    this.suspectFlipping = false;
    this.suspectFlipDone = false;
    this.suspectFlipT = 0;
    this.suspectPaintMat.color.setHex(def.paintHex);
    this.suspectBodyPivot.position.set(0, 0, 0);
    this.suspectBodyPivot.rotation.set(0, 0, 0);
    this.suspectBeaconMesh.visible = true;
    this.suspectSmoke.visible = false;

    // Spawn fugitive ~36m ahead of player along Highway 104 from a fair getaway pull-out speed!
    const spawnZ = THREE.MathUtils.clamp(playerPos.z + 36, 110, 3020);
    const sx = getRoadCenterX(spawnZ) + 1.8;
    const sy = getRoadElevation(spawnZ);
    this.suspectPos.set(sx, sy, spawnZ);
    this.suspectYaw = 0;
    this.suspectSpeed = 10.0;
    this.suspectGroup.position.copy(this.suspectPos);
    this.suspectGroup.rotation.set(0, 0, 0);
    return def;
  }

  public stopDutyMission(): void {
    this.dutyMissionActive = false;
    this.suspectFlipping = false;
    this.suspectFlipDone = false;
    this.suspectGroup.position.set(0, -120, 0);
    this.suspectSmoke.visible = false;
  }

  public getSuspectPosition(): THREE.Vector3 | null {
    if (!this.dutyMissionActive && !this.suspectFlipDone) return null;
    return this.suspectPos;
  }

  private buildCheckpoint(id: string, label: string, z: number, hotspots?: WorldHotspot[]): void {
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

    // 1b. Grounded Overhead Thai Highway Police Arch Gantry spanning the road (NO dangling legs, embedded -1.4m!)
    const footMat = new THREE.MeshStandardMaterial({ color: 0x8d8b84, roughness: 0.92 });
    for (const sx of [-6.8, 6.8]) {
      const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 7.2, 10), poleMat);
      gPost.position.set(cx + sx, cy + 2.2, z); // extends -1.4m into terrain so ZERO floating!
      gPost.castShadow = true;
      const gFoot = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 0.68), footMat);
      gFoot.position.set(cx + sx, cy + 0.08, z);
      gFoot.receiveShadow = true;
      g.add(gPost, gFoot);
    }
    const gBeam = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.36, 0.36), redTent);
    gBeam.position.set(cx, cy + 5.7, z);
    gBeam.castShadow = true;
    g.add(gBeam);
    // Clean Leg-Free Overhead Signboard bolted flush onto the front of gBeam!
    const overheadBoard = makeThaiPoliceBoardOnly('ด่านตรวจตำรวจทางหลวง', 'ชะลอรถ · จอดตรวจในวงกลมสีเขียว');
    overheadBoard.position.set(cx, cy + 5.7, z - 0.26);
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

    // 3. Realistic Weighted Thai Highway Traffic Cones + Grounded Red/White Diagonal Sawhorse Barriers!
    for (let i = -3; i <= 3; i++) {
      const cz = z + i * 4.5;
      const crx = getRoadCenterX(cz);
      const cry = getRoadElevation(cz);
      for (const sideX of [-5.2, 5.2]) {
        const cone = createRealisticTrafficCone();
        cone.position.set(crx + sideX, cry + 0.04, cz);
        g.add(cone);
      }
    }

    // Realistic Steel Sawhorse Hazard Barriers on sides
    for (const [bx, bz, yaw] of [
      [cx - 5.4, z - 3, Math.PI / 2],
      [cx + 5.4, z + 3, Math.PI / 2],
    ]) {
      const barrier = createRoadBarrier(2.1);
      barrier.position.set(bx, cy + 0.04, bz);
      barrier.rotation.y = yaw;
      g.add(barrier);
    }

    // Optional Police Enlistment Hotspot right at Checkpoint Tent!
    if (hotspots) {
      hotspots.push({
        id: `police_enlist_${id}`,
        type: 'police_station',
        position: new THREE.Vector3(tentX + 2.4, cy, z),
        radius: 7.2,
        label: 'สมัครเป็นตำรวจทางหลวง / รับภารกิจไล่ล่าคนร้าย (+฿1,500–฿3,200)',
        sublabel: 'ขึ้นขับรถตำรวจกระบะไทย 191 · ขับไล่ชนรถคนร้ายให้คว่ำ!',
      });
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
    cb: PoliceCallbacks,
    isOfficerOnDuty = false
  ): void {
    const strobeRed = Math.floor(elapsed * 5.8) % 2 === 0;
    let activeAlert: PoliceAlertState | null = null;

    // 0. PLAYER-AS-OFFICER CRIMINAL PURSUIT & RAM-TO-FLIP TAKEDOWN SIMULATION!
    if (this.dutyMissionActive || this.suspectFlipping) {
      if (this.suspectRamCooldown > 0) this.suspectRamCooldown = Math.max(0, this.suspectRamCooldown - dt);
      const distPlayer = Math.hypot(playerPos.x - this.suspectPos.x, playerPos.z - this.suspectPos.z);

      if (this.suspectFlipping) {
        // DRAMATIC 3D ROLLOVER & UPSIDE-DOWN SKID ANIMATION!
        this.suspectFlipT = Math.min(1, this.suspectFlipT + dt / 1.45);
        const t = this.suspectFlipT;
        const easeOut = 1 - Math.pow(1 - t, 3);
        const arcY = Math.sin(t * Math.PI) * 1.38;
        const skidDist = easeOut * 14.5;
        const nz = Math.min(3280, this.suspectFlipStartPos.z + skidDist);
        const nx = this.suspectFlipStartPos.x + this.suspectFlipDir * easeOut * 3.4;
        const ny = getRoadElevation(nz);
        this.suspectPos.set(nx, ny, nz);
        this.suspectGroup.position.copy(this.suspectPos);
        // Roll 180 degrees onto its roof (PI) + wild spin yaw!
        this.suspectBodyPivot.position.y = arcY + easeOut * 1.42;
        this.suspectBodyPivot.rotation.z = this.suspectFlipDir * easeOut * Math.PI;
        this.suspectBodyPivot.rotation.y = this.suspectFlipDir * easeOut * 2.15;
        this.suspectBeaconMesh.visible = false;
        this.suspectSmoke.visible = true;
        this.suspectSmoke.position.y = (elapsed * 0.8) % 1.1;

        if (this.suspectFlipT >= 1 && !this.suspectFlipDone) {
          this.suspectFlipDone = true;
          this.suspectFlipping = false;
          this.dutyMissionActive = false;
          cb.onSuspectFlipped?.(
            this.dutyMissionDef.suspectName,
            this.dutyMissionDef.reward,
            this.dutyMissionDef.xp
          );
        }
      } else if (this.dutyMissionActive) {
        // Balanced, catchable highway getaway pace (never surges away when player closes in; slows as damaged!)
        const aheadZ = this.suspectPos.z - playerPos.z;
        const rubberMult = aheadZ > 75 ? 0.48 : aheadZ > 42 ? 0.72 : aheadZ >= 12 ? 0.92 : 0.96;
        const damageMult = 0.74 + 0.26 * (this.suspectHp / 100);
        const targetSpd = this.dutyMissionDef.baseSpeedMs * rubberMult * damageMult;
        this.suspectSpeed = THREE.MathUtils.lerp(this.suspectSpeed, targetSpd, Math.min(1, dt * 1.8));
        this.suspectPos.z += this.suspectSpeed * dt;

        // Loop back smoothly if suspect reaches the far end of the 3.4km road
        if (this.suspectPos.z > 3220) {
          this.suspectPos.z = Math.max(120, playerPos.z - 25);
        }

        const weave = Math.sin(elapsed * 1.45) * 2.4;
        this.suspectLaneOffset = THREE.MathUtils.lerp(this.suspectLaneOffset, weave, Math.min(1, dt * 1.8));
        const targetX = getRoadCenterX(this.suspectPos.z) + this.suspectLaneOffset;
        const prevX = this.suspectPos.x;
        this.suspectPos.x = THREE.MathUtils.lerp(this.suspectPos.x, targetX, Math.min(1, dt * 3.2));
        this.suspectPos.y = getRoadElevation(this.suspectPos.z);

        const dxStep = this.suspectPos.x - prevX;
        this.suspectYaw = Math.atan2(dxStep, Math.max(0.1, this.suspectSpeed * dt));
        this.suspectGroup.position.copy(this.suspectPos);
        this.suspectGroup.rotation.y = this.suspectYaw;

        // Pulse red overhead target cone so player spots the fugitive immediately!
        this.suspectBeaconMesh.position.y = 3.15 + Math.sin(elapsed * 7.0) * 0.35;
        this.suspectBeaconMesh.rotation.y = elapsed * 3.2;

        // Show smoke once suspect HP drops below 60%
        this.suspectSmoke.visible = this.suspectHp < 65;
        if (this.suspectSmoke.visible) {
          this.suspectSmoke.position.y = (elapsed * 0.75) % 1.0;
        }

        // RAM / PIT-MANEUVER COLLISION DETECTION!
        if (isDriving && distPlayer < 4.35 && this.suspectRamCooldown <= 0 && speedKmh > 16) {
          this.suspectRamCooldown = 0.65;
          const hitStrength = THREE.MathUtils.clamp(speedKmh / 90, 0.45, 1.35);
          const dmg = Math.round(28 + hitStrength * 22);
          this.suspectHp = Math.max(0, this.suspectHp - dmg);
          // Shove suspect sideways visually!
          const sidePush = playerPos.x < this.suspectPos.x ? 1 : -1;
          this.suspectLaneOffset = THREE.MathUtils.clamp(this.suspectLaneOffset + sidePush * 2.4, -4.4, 4.4);
          this.suspectBodyPivot.rotation.z = sidePush * 0.24;
          this.suspectSpeed *= 0.72;
          cb.onSuspectRam?.(this.suspectHp, hitStrength);

          if (this.suspectHp <= 0) {
            this.suspectFlipping = true;
            this.suspectFlipT = 0;
            this.suspectFlipStartPos.copy(this.suspectPos);
            this.suspectFlipDir = sidePush;
          }
        } else {
          // Recover slight ram wobble
          this.suspectBodyPivot.rotation.z = THREE.MathUtils.lerp(
            this.suspectBodyPivot.rotation.z,
            0,
            Math.min(1, dt * 6)
          );
        }

        cb.onDutyProgress?.(Math.round(distPlayer), this.suspectHp, false);
      }
    } else if (this.suspectFlipDone) {
      // Keep flipped smoking wreck visible on road until next mission or exit duty!
      this.suspectSmoke.visible = true;
      this.suspectSmoke.position.y = (elapsed * 0.65) % 1.1;
    }

    // 1. Animate Checkpoints, Baton Waving, Green Stop Zone Inspection & Speeding Detection
    for (const cp of this.checkpoints) {
      if (cp.clearedTimer > 0) cp.clearedTimer = Math.max(0, cp.clearedTimer - dt);

      // Flash checkpoint LED beacons
      cp.beaconRed.emissiveIntensity = strobeRed ? 4.5 : 0.25;
      cp.beaconBlue.emissiveIntensity = strobeRed ? 0.25 : 4.5;

      // Pulse glowing green stop circle
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.06;
      cp.greenRing.scale.set(pulse, pulse, 1);
      cp.greenRingMat.color.setHex(cp.clearedTimer > 0 || isOfficerOnDuty ? 0x38bdf8 : 0x22c55e);

      const distToStop = Math.hypot(playerPos.x - cp.stopPos.x, playerPos.z - cp.stopPos.z);
      const dz = playerPos.z - cp.z; // negative = approaching from south, positive = passed north

      // Officers on duty wave straight through checkpoints without stops or chases!
      if (isOfficerOnDuty) {
        cp.officer.rightArm.rotation.x = -1.7 + Math.sin(elapsed * 4.5) * 0.22;
        continue;
      }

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
