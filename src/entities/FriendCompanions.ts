import * as THREE from 'three';
import { getTerrainHeight } from '../world/RoadSpline';

export type FriendId = 'bas' | 'may';
export type FriendState = 'idle_home' | 'following' | 'boarding' | 'in_car';

export interface FriendRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

interface FriendVisualSpec {
  id: FriendId;
  name: string;
  role: string;
  skinHex: number;
  shirtHex: number;
  pantsHex: number;
  hairHex: number;
  hatColor?: number;
  hasBun?: boolean;
  hasGlasses?: boolean;
  homePos: THREE.Vector3;
  homeYaw: number;
  joinAudio: string;
  joinLine: string;
  chatAudio: string;
  chatLine: string;
  followOffsetX: number;
  followOffsetZ: number;
}

export interface CrewBanterLine {
  speaker: 'bas' | 'may';
  speakerName: string;
  text: string;
  replySpeaker?: 'min' | 'bas' | 'may';
  replyName?: string;
  replyText?: string;
  audioUrl: string;
  needsMin?: boolean;
}

export const CREW_BANTER_LINES: CrewBanterLine[] = [
  {
    speaker: 'bas',
    speakerName: 'ไอ้บาส',
    text: 'น้องมิน วันนี้แฟนมินขับรถนิ่มไหม หรือเหยียบซิ่งอีกแล้วเนี่ย 555',
    replySpeaker: 'min',
    replyName: 'น้องมิน',
    replyText: 'ก็ขับดีอยู่น้าพี่บาส แต่เวลาเข้าโค้งมินจับเบาะแน่นเลยอะ!',
    audioUrl: '/audio/story/friend_bas_chat.mp3',
    needsMin: true,
  },
  {
    speaker: 'may',
    speakerName: 'พี่เมย์',
    text: 'น้องมินนั่งสบายไหมคะ เดี๋ยวถึงจุดชมวิวแล้วพี่ช่วยถ่ายรูปคู่ให้สวยๆ เลย!',
    replySpeaker: 'min',
    replyName: 'น้องมิน',
    replyText: 'สบายมากเลยค่าพี่เมย์ ขอบคุณน้า เดี๋ยวมินเตรียมท่าโพสต์รอเลย!',
    audioUrl: '/audio/story/friend_may_chat.mp3',
    needsMin: true,
  },
  {
    speaker: 'bas',
    speakerName: 'ไอ้บาส',
    text: 'เฮ้ยต้น เดี๋ยวเสร็จงานขับรถแล้วกลับบ้านไปนั่งดูหนังบนโซฟาหรือทำกับข้าวกินกันไหม',
    audioUrl: '/audio/story/friend_bas_chat.mp3',
    needsMin: false,
  },
  {
    speaker: 'may',
    speakerName: 'พี่เมย์',
    text: 'ต้น บ้าน 2 ชั้นนายนี่น่านอนมากเลยนะ อัปเกรดครัวหรือระเบียงแล้วชวนพี่มาเที่ยวอีกนะ!',
    audioUrl: '/audio/story/friend_may_chat.mp3',
    needsMin: false,
  },
  {
    speaker: 'bas',
    speakerName: 'ไอ้บาส',
    text: 'พี่เมย์ๆ ฟังเพลงวิทยุรถไอ้ต้นดิ โคตรได้ฟีลขับรถเที่ยวเลยเนอะ',
    replySpeaker: 'may',
    replyName: 'พี่เมย์',
    replyText: 'จริงบาส บรรยากาศทางหลวง 104 วันนี้แสงสวยมากเลย!',
    audioUrl: '/audio/story/friend_bas_chat.mp3',
    needsMin: false,
  },
];

export const FRIEND_SPECS: Record<FriendId, FriendVisualSpec> = {
  bas: {
    id: 'bas',
    name: 'ไอ้บาส (เพื่อนซี้สายลุย)',
    role: 'เพื่อนซี้ · มือย่างหมูกระทะประจำแก๊ง',
    skinHex: 0xcfa07a,
    shirtHex: 0xd49b38,
    pantsHex: 0x263445,
    hairHex: 0x1a1512,
    hatColor: 0x23476b,
    homePos: new THREE.Vector3(9.8, 0, 4.6),
    homeYaw: -Math.PI * 0.42,
    joinAudio: '/audio/story/friend_bas_join.mp3',
    joinLine: 'เย้! ไปเที่ยวด้วยกันเลยเพื่อน รอขึ้นรถตั้งนานแล้ว เดี๋ยวกูเดินตามขึ้นเบาะหลังเลยนะ!',
    chatAudio: '/audio/story/friend_bas_chat.mp3',
    chatLine: 'โห วิวข้างทางโคตรสวยเลยเพื่อน! เปิดเพลงมันส์ๆ หน่อยดิ เดี๋ยวถึงดอยแล้วตั้งเตาย่างเนื้อกัน!',
    followOffsetX: -1.4,
    followOffsetZ: -1.6,
  },
  may: {
    id: 'may',
    name: 'พี่เมย์ (พี่สาวสายแคมป์)',
    role: 'พี่สาว · ผู้รอบรู้เส้นทางและสายถ่ายรูป',
    skinHex: 0xebc6a8,
    shirtHex: 0x3b6e56,
    pantsHex: 0x3b342c,
    hairHex: 0x241b17,
    hasBun: true,
    hasGlasses: true,
    homePos: new THREE.Vector3(12.2, 0, -2.2),
    homeYaw: -Math.PI * 0.58,
    joinAudio: '/audio/story/friend_may_join.mp3',
    joinLine: 'ไปด้วยสิคะ! พี่เตรียมของว่างกับกล้องพร้อมแล้ว เดี๋ยวเดินตามขึ้นรถเลยนะ',
    chatAudio: '/audio/story/friend_may_chat.mp3',
    chatLine: 'ขับรถระวังทางโค้งด้วยนะต้น บรรยากาศดีจังเลย มาเที่ยวกันครบแก๊งแบบนี้สนุกสุดๆ!',
    followOffsetX: 1.5,
    followOffsetZ: -1.9,
  },
};

function makeFriendFaceTexture(skinHex: number, smileWarm: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(skinHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  // Warm cheeks
  ctx.fillStyle = smileWarm ? 'rgba(220, 120, 118, 0.28)' : 'rgba(198, 118, 92, 0.2)';
  ctx.beginPath();
  ctx.ellipse(98, 152, 16, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(158, 152, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Friendly eyes + eyebrows
  for (const ex of [104, 152]) {
    ctx.fillStyle = '#fffcf8';
    ctx.beginPath();
    ctx.ellipse(ex, 126, 10, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241914';
    ctx.beginPath();
    ctx.arc(ex, 126, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2, 124, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#241914';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(ex - 11, 112);
    ctx.quadraticCurveTo(ex, 107, ex + 11, 112);
    ctx.stroke();
  }

  // Cheerful grin
  ctx.strokeStyle = smileWarm ? '#b85c5e' : '#8a4c3e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(112, 162);
  ctx.quadraticCurveTo(128, 174, 144, 162);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a clean, expressive 3D Friend Rig (ไอ้บาส or พี่เมย์) for BOTH walking & seated backseat views!
 */
export function buildFriendRig(id: FriendId, seated = false): FriendRig {
  const spec = FRIEND_SPECS[id];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: spec.skinHex, roughness: 0.68 });
  const faceMat = new THREE.MeshStandardMaterial({
    map: makeFriendFaceTexture(spec.skinHex, id === 'may'),
    roughness: 0.64,
  });
  const shirtMat = new THREE.MeshStandardMaterial({ color: spec.shirtHex, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: spec.pantsHex, roughness: 0.86 });
  const hairMat = new THREE.MeshStandardMaterial({ color: spec.hairHex, roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.8 });

  // 1. Head + Face + Signature Hat (Bas) OR Bun & Glasses (May)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, seated ? 0.56 : 1.48, 0);
  bodyPivot.add(headPivot);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 18, 16), faceMat);
  headMesh.scale.set(0.95, 1.06, 0.96);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = !seated;
  headPivot.add(headMesh);

  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.136, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    hairMat
  );
  hairCrown.position.set(0, 0.018, -0.014);
  hairCrown.rotation.x = -0.32;
  headPivot.add(hairCrown);

  if (spec.hatColor) {
    const capMat = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.72 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48),
      capMat
    );
    dome.position.set(0, 0.032, -0.008);
    dome.rotation.x = -0.18;
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.018, 0.13), capMat);
    brim.position.set(0, 0.072, 0.115);
    brim.rotation.x = 0.08;
    headPivot.add(dome, brim);
  }
  if (spec.hasBun) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), hairMat);
    bun.position.set(0, 0.085, -0.128);
    headPivot.add(bun);
  }
  if (spec.hasGlasses) {
    const glMat = new THREE.MeshStandardMaterial({ color: 0x2b211a, metalness: 0.5, roughness: 0.3 });
    for (const gx of [-0.044, 0.044]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.004, 6, 14), glMat);
      rim.position.set(gx, 0.005, 0.116);
      headPivot.add(rim);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.005, 0.006), glMat);
    bridge.position.set(0, 0.008, 0.116);
    headPivot.add(bridge);
  }

  // 2. Neck & Torso
  const torsoY = seated ? 0.24 : 1.14;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.09, 10), skinMat);
  neck.position.set(0, torsoY + 0.21, 0);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.24, 8, 12), shirtMat);
  torso.scale.set(1.12, 1.0, 0.72);
  torso.position.set(0, torsoY, 0);
  torso.castShadow = !seated;
  bodyPivot.add(neck, torso);

  // 3. Arms
  const makeArm = (side: number) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.19, torsoY + 0.13, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.18, 6, 10), shirtMat);
    sleeve.position.y = -0.10;
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.19, 6, 10), skinMat);
    fore.position.y = -0.30;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), skinMat);
    hand.position.y = -0.41;
    ag.add(sleeve, fore, hand);
    if (seated) {
      ag.rotation.set(-0.68, 0, side * -0.14);
    }
    bodyPivot.add(ag);
    return ag;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // 4. Hips & Legs
  const hipY = seated ? 0.055 : 0.84;
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.145, 0.18, 12), pantsMat);
  hips.scale.set(1.06, 1.0, 0.82);
  hips.position.set(0, hipY, 0);
  bodyPivot.add(hips);

  const makeLeg = (side: number) => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.088, seated ? 0.02 : hipY - 0.06, 0);
    if (seated) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.26, 6, 10), pantsMat);
      thigh.rotation.x = Math.PI / 2 - 0.05;
      thigh.position.set(0, 0.005, 0.145);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.28, 6, 10), pantsMat);
      shin.position.set(0, -0.165, 0.305);
      shin.rotation.x = 0.14;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.05, 0.155), shoeMat);
      shoe.position.set(0, -0.33, 0.355);
      lg.add(thigh, shin, shoe);
    } else {
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.32, 6, 10), pantsMat);
      upper.position.y = -0.18;
      upper.castShadow = true;
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.32, 6, 10), pantsMat);
      lower.position.y = -0.52;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.056, 0.175), shoeMat);
      shoe.position.set(0, -0.72, 0.032);
      lg.add(upper, lower, shoe);
    }
    bodyPivot.add(lg);
    return lg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  if (seated) {
    root.traverse((o) => {
      o.frustumCulled = false;
    });
  }
  return { root, bodyPivot, headPivot, leftArm, rightArm, leftLeg, rightLeg };
}

export class FriendCompanion {
  public readonly id: FriendId;
  public readonly spec: FriendVisualSpec;
  public readonly worldRig: FriendRig;
  public state: FriendState = 'idle_home';
  public hasBeenInvited = false;
  public readonly pos = new THREE.Vector3();
  private yaw = 0;
  private walkPhase = 0;

  constructor(scene: THREE.Scene, id: FriendId) {
    this.id = id;
    this.spec = FRIEND_SPECS[id];
    this.worldRig = buildFriendRig(id, false);
    this.pos.copy(this.spec.homePos);
    this.pos.y = Math.max(0, getTerrainHeight(this.pos.x, this.pos.z));
    this.yaw = this.spec.homeYaw;
    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.rotation.y = this.yaw;
    scene.add(this.worldRig.root);
  }

  public isNearPlayer(playerPos: THREE.Vector3): boolean {
    if (this.state === 'in_car') return false;
    return Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) < 3.6;
  }

  public inviteToFollow(): void {
    this.hasBeenInvited = true;
    this.state = 'following';
  }

  public callToBoardCar(vehiclePos: THREE.Vector3): void {
    this.hasBeenInvited = true;
    if (this.state === 'in_car') return;
    const dist = Math.hypot(vehiclePos.x - this.pos.x, vehiclePos.z - this.pos.z);
    if (dist > 34) {
      const offX = this.id === 'bas' ? 5.2 : 7.4;
      const offZ = this.id === 'bas' ? -3.2 : -4.4;
      this.pos.set(
        vehiclePos.x + offX,
        Math.max(0, getTerrainHeight(vehiclePos.x + offX, vehiclePos.z + offZ)),
        vehiclePos.z + offZ
      );
      this.worldRig.root.position.copy(this.pos);
    }
    this.state = 'boarding';
    this.worldRig.root.visible = true;
  }

  public onPlayerEnterCar(): boolean {
    if (!this.hasBeenInvited) return false;
    if (this.state === 'following') {
      this.state = 'boarding';
      return true;
    }
    return this.state === 'in_car';
  }

  public onPlayerExitCar(doorWorldPos: THREE.Vector3): void {
    if (this.state !== 'in_car') return;
    this.state = 'following';
    const ox = this.id === 'bas' ? -0.9 : 1.0;
    const oz = this.id === 'bas' ? -1.4 : -1.8;
    const nx = doorWorldPos.x + ox;
    const nz = doorWorldPos.z + oz;
    this.pos.set(nx, Math.max(0, getTerrainHeight(nx, nz)), nz);
    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.visible = true;
  }

  public isSeatedInCar(): boolean {
    return this.state === 'in_car';
  }

  public isAccompanyingOnFoot(playerPos: THREE.Vector3): boolean {
    if (!this.hasBeenInvited || this.state === 'idle_home' || this.state === 'in_car') return false;
    return Math.hypot(this.pos.x - playerPos.x, this.pos.z - playerPos.z) < 30;
  }

  public setGroupPhotoPose(pos: THREE.Vector3, yaw: number, elapsed: number): void {
    this.pos.copy(pos);
    this.yaw = yaw;
    this.worldRig.root.visible = true;
    this.worldRig.root.position.copy(pos);
    this.worldRig.root.rotation.y = yaw;
    this.worldRig.leftLeg.rotation.set(0, 0, 0);
    this.worldRig.rightLeg.rotation.set(0, 0, 0);
    this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.5 + (this.id === 'bas' ? 0 : 1.2)) * 0.01;
    this.worldRig.headPivot.rotation.set(-0.04, 0, this.id === 'bas' ? 0.06 : -0.06);
    this.worldRig.leftArm.rotation.set(-0.15, 0, -0.14);
    this.worldRig.rightArm.rotation.set(-0.22, 0, -2.3 + Math.sin(elapsed * 5.6) * 0.16);
  }

  public update(
    dt: number,
    elapsed: number,
    isDriving: boolean,
    playerPos: THREE.Vector3,
    doorPos: THREE.Vector3,
    onBoardedCar: () => void,
    gfInfo?: { pos: THREE.Vector3; isApproachingCar: boolean; isOnFootNear: boolean }
  ): void {
    if (this.state === 'in_car') {
      this.worldRig.root.visible = false;
      return;
    }
    this.worldRig.root.visible = true;

    let moving = false;
    if (this.state === 'idle_home') {
      const dx = playerPos.x - this.pos.x;
      const dz = playerPos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 4));
      this.worldRig.root.rotation.y = this.yaw;

      if (dist < 11) {
        this.worldRig.rightArm.rotation.z = THREE.MathUtils.lerp(
          this.worldRig.rightArm.rotation.z,
          -2.4 + Math.sin(elapsed * 6.2 + (this.id === 'bas' ? 0 : 1.4)) * 0.25,
          Math.min(1, dt * 8)
        );
      } else {
        this.worldRig.rightArm.rotation.z = THREE.MathUtils.lerp(this.worldRig.rightArm.rotation.z, 0.08, dt * 6);
      }
      this.worldRig.leftArm.rotation.set(0, 0, -0.08);
      this.worldRig.leftLeg.rotation.x = 0;
      this.worldRig.rightLeg.rotation.x = 0;
      this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.1) * 0.01;
      return;
    }

    const tx = this.state === 'boarding' || isDriving ? doorPos.x : playerPos.x + this.spec.followOffsetX;
    const tz = this.state === 'boarding' || isDriving ? doorPos.z : playerPos.z + this.spec.followOffsetZ;
    const dx = tx - this.pos.x;
    const dz = tz - this.pos.z;
    const dist = Math.hypot(dx, dz);

    // Polite natural waiting: if Nong Min is still walking to the car, wait near the door & face her!
    const waitingForMin =
      (this.state === 'boarding' || isDriving) &&
      !!gfInfo?.isApproachingCar &&
      dist < 3.6 &&
      Math.hypot(gfInfo.pos.x - doorPos.x, gfInfo.pos.z - doorPos.z) > 2.9;

    if ((this.state === 'boarding' || isDriving) && dist < 2.5 && !waitingForMin) {
      this.state = 'in_car';
      this.worldRig.root.visible = false;
      onBoardedCar();
      return;
    }

    const stopDist = waitingForMin ? 2.6 : this.state === 'boarding' || isDriving ? 0.5 : 1.7;
    if (dist > stopDist && !waitingForMin) {
      moving = true;
      const moveSpeed = this.state === 'boarding' || dist > 6.5 ? 5.8 : 3.7;
      const step = Math.min(dist - stopDist * 0.4, moveSpeed * dt);
      this.pos.x += (dx / dist) * step;
      this.pos.z += (dz / dist) * step;
      this.pos.y = Math.max(0, getTerrainHeight(this.pos.x, this.pos.z));
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
    } else {
      // Naturally turn toward Nong Min when waiting for her or chatting with her, else look toward player!
      const lookTarget =
        waitingForMin && gfInfo
          ? gfInfo.pos
          : gfInfo?.isOnFootNear && Math.sin(elapsed * 0.55 + (this.id === 'bas' ? 0 : 2.1)) > 0.15
            ? gfInfo.pos
            : playerPos;
      const pdx = lookTarget.x - this.pos.x;
      const pdz = lookTarget.z - this.pos.z;
      this.yaw = lerpAngle(this.yaw, Math.atan2(pdx, pdz), Math.min(1, dt * 5));
    }

    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.rotation.y = this.yaw;

    if (moving) {
      this.walkPhase += dt * (dist > 6.5 ? 11.2 : 8.0);
      const s = Math.sin(this.walkPhase);
      this.worldRig.leftLeg.rotation.x = s * 0.56;
      this.worldRig.rightLeg.rotation.x = -s * 0.56;
      this.worldRig.leftArm.rotation.set(-s * 0.46, 0, -0.08);
      this.worldRig.rightArm.rotation.set(s * 0.46, 0, 0.08);
      this.worldRig.bodyPivot.position.y = Math.abs(s) * 0.032;
      this.worldRig.headPivot.rotation.set(0, 0, 0);
    } else {
      this.worldRig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.worldRig.leftLeg.rotation.x, 0, dt * 10);
      this.worldRig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.worldRig.rightLeg.rotation.x, 0, dt * 10);
      // Gentle natural conversational nod & gesture while waiting/chatting with Nong Min or player
      const chatWave = Math.sin(elapsed * 2.6 + (this.id === 'bas' ? 0 : 1.7));
      this.worldRig.headPivot.rotation.set(chatWave * 0.045, Math.sin(elapsed * 1.1) * 0.08, 0);
      this.worldRig.leftArm.rotation.set(waitingForMin ? -0.18 : 0, 0, -0.08);
      this.worldRig.rightArm.rotation.set(
        waitingForMin ? -0.35 + chatWave * 0.12 : 0,
        0,
        waitingForMin ? -0.45 : 0.08
      );
      this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.1) * 0.01;
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
