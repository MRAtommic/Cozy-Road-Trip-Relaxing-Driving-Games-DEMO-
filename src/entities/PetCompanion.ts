import * as THREE from 'three';
import { getTerrainHeight } from '../world/RoadSpline';
import { PetType } from '../state/gameStore';

export type PetState = 'hidden' | 'home' | 'following' | 'in_car';

/**
 * Cozy 3D Pet Companion (น้องหมาโกลเด้น / แมวส้มไทย!)
 * Follows player around the 2-story house & highway, wags tail happily, and rides in the backseat!
 */
export class PetCompanion {
  public readonly root = new THREE.Group();
  private readonly bodyGroup = new THREE.Group();
  private readonly headGroup = new THREE.Group();
  private readonly tailPivot = new THREE.Group();
  private readonly legs: THREE.Group[] = [];
  private readonly earL = new THREE.Mesh();
  private readonly earR = new THREE.Mesh();

  private furMat: THREE.MeshStandardMaterial;
  private accentMat: THREE.MeshStandardMaterial;
  private collarMat: THREE.MeshStandardMaterial;
  private activeType: PetType = 'none';
  public state: PetState = 'hidden';
  public readonly pos = new THREE.Vector3(12.2, 0, 2.2);
  private yaw = 0;
  private walkPhase = 0;

  constructor(scene: THREE.Scene) {
    this.furMat = new THREE.MeshStandardMaterial({ color: 0xd9a152, roughness: 0.88 });
    this.accentMat = new THREE.MeshStandardMaterial({ color: 0xf4e4c8, roughness: 0.9 });
    this.collarMat = new THREE.MeshStandardMaterial({ color: 0xc83226, roughness: 0.45 });

    this.root.add(this.bodyGroup);

    // Sculpted torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.34, 6, 12), this.furMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.y = 0.34;
    torso.castShadow = true;
    this.bodyGroup.add(torso);

    // Cream chest fluff
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), this.accentMat);
    chest.position.set(0, 0.32, 0.19);
    this.bodyGroup.add(chest);

    // Collar & gold bell
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 8, 14), this.collarMat);
    collar.rotation.x = Math.PI / 2 + 0.35;
    collar.position.set(0, 0.42, 0.21);
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.026, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xf0c243, metalness: 0.85, roughness: 0.22 })
    );
    bell.position.set(0, 0.35, 0.31);
    this.bodyGroup.add(collar, bell);

    // Head group
    this.headGroup.position.set(0, 0.48, 0.28);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), this.furMat);
    skull.scale.set(1.0, 0.94, 1.08);
    skull.castShadow = true;
    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), this.accentMat);
    snout.scale.set(1.0, 0.78, 1.15);
    snout.position.set(0, -0.025, 0.115);
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.3 })
    );
    nose.position.set(0, -0.008, 0.185);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x181310, roughness: 0.15 });
    for (const sx of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), eyeMat);
      eye.position.set(sx, 0.032, 0.118);
      this.headGroup.add(eye);
    }

    this.earL.material = this.furMat;
    this.earR.material = this.furMat;
    this.headGroup.add(skull, snout, nose, this.earL, this.earR);
    this.bodyGroup.add(this.headGroup);

    // Tail pivot
    this.tailPivot.position.set(0, 0.38, -0.26);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 5, 8), this.furMat);
    tail.position.set(0, 0.12, -0.08);
    tail.rotation.x = -0.65;
    this.tailPivot.add(tail);
    this.bodyGroup.add(this.tailPivot);

    // 4 articulated legs
    const legGeo = new THREE.CapsuleGeometry(0.044, 0.17, 5, 8);
    for (const [lx, lz] of [
      [-0.1, 0.17],
      [0.1, 0.17],
      [-0.1, -0.17],
      [0.1, -0.17],
    ]) {
      const lp = new THREE.Group();
      lp.position.set(lx, 0.26, lz);
      const lm = new THREE.Mesh(legGeo, this.furMat);
      lm.position.y = -0.12;
      lm.castShadow = true;
      lp.add(lm);
      this.bodyGroup.add(lp);
      this.legs.push(lp);
    }

    this.root.position.copy(this.pos);
    this.root.visible = false;
    scene.add(this.root);
  }

  public setPetType(type: PetType): void {
    this.activeType = type;
    if (type === 'none') {
      this.state = 'hidden';
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    if (this.state === 'hidden') this.state = 'following';

    if (type === 'dog') {
      // Friendly Golden Retriever!
      this.furMat.color.setHex(0xd9a152);
      this.accentMat.color.setHex(0xf4e4c8);
      this.collarMat.color.setHex(0xc83226);
      this.root.scale.setScalar(1.0);
      this.earL.geometry = new THREE.BoxGeometry(0.055, 0.13, 0.08);
      this.earR.geometry = new THREE.BoxGeometry(0.055, 0.13, 0.08);
      this.earL.position.set(-0.125, 0.01, 0.02);
      this.earR.position.set(0.125, 0.01, 0.02);
      this.earL.rotation.set(0, 0, 0.28);
      this.earR.rotation.set(0, 0, -0.28);
    } else {
      // Cute Thai Orange Tabby Cat (แมวส้มไทย)!
      this.furMat.color.setHex(0xe28738);
      this.accentMat.color.setHex(0xfff1dc);
      this.collarMat.color.setHex(0x1e563b);
      this.root.scale.setScalar(0.72);
      this.earL.geometry = new THREE.ConeGeometry(0.055, 0.11, 4);
      this.earR.geometry = new THREE.ConeGeometry(0.055, 0.11, 4);
      this.earL.position.set(-0.085, 0.14, 0.01);
      this.earR.position.set(0.085, 0.14, 0.01);
      this.earL.rotation.set(0, Math.PI / 4, 0.18);
      this.earR.rotation.set(0, Math.PI / 4, -0.18);
    }
  }

  public update(
    dt: number,
    elapsed: number,
    isDriving: boolean,
    playerPos: THREE.Vector3,
    vehicleRoot: THREE.Object3D,
    followCar: boolean
  ): void {
    if (this.activeType === 'none') {
      this.root.visible = false;
      return;
    }

    // Happy wagging tail!
    this.tailPivot.rotation.y = Math.sin(elapsed * (this.activeType === 'dog' ? 11.5 : 4.2)) * 0.52;

    if (isDriving && followCar) {
      this.state = 'in_car';
      this.root.visible = true;
      // Sit cheerfully on the back right edge peeking out slightly so visible in Chase & Cockpit views!
      const localSeat = new THREE.Vector3(-0.46, 1.02, -0.95);
      localSeat.applyMatrix4(vehicleRoot.matrixWorld);
      this.root.position.copy(localSeat);
      this.root.rotation.y = vehicleRoot.rotation.y + 0.18;
      this.headGroup.rotation.set(-0.1, Math.sin(elapsed * 2.1) * 0.25, 0);
      for (const lp of this.legs) lp.rotation.x = 0;
      return;
    }

    this.root.visible = true;
    this.state = followCar ? 'following' : 'home';

    const targetX = followCar ? playerPos.x + 1.15 : 12.2;
    const targetZ = followCar ? playerPos.z + 1.05 : 2.2;
    const dx = targetX - this.pos.x;
    const dz = targetZ - this.pos.z;
    const dist = Math.hypot(dx, dz);

    // Warp cleanly if player fast-traveled far away
    if (followCar && dist > 45) {
      this.pos.set(targetX, Math.max(0, getTerrainHeight(targetX, targetZ)), targetZ);
    }

    if (dist > 0.85) {
      const spd = dist > 6 ? 6.2 : 3.9;
      const step = Math.min(dist - 0.5, spd * dt);
      this.pos.x += (dx / dist) * step;
      this.pos.z += (dz / dist) * step;
      this.pos.y = Math.max(0, getTerrainHeight(this.pos.x, this.pos.z));
      const targetYaw = Math.atan2(dx, dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 10);

      this.walkPhase += dt * (dist > 6 ? 14 : 9.5);
      const s = Math.sin(this.walkPhase);
      this.legs[0].rotation.x = s * 0.65;
      this.legs[1].rotation.x = -s * 0.65;
      this.legs[2].rotation.x = -s * 0.65;
      this.legs[3].rotation.x = s * 0.65;
      this.bodyGroup.position.y = Math.abs(s) * 0.03;
    } else {
      for (const lp of this.legs) lp.rotation.x = THREE.MathUtils.lerp(lp.rotation.x, 0, dt * 10);
      this.bodyGroup.position.y = Math.sin(elapsed * 2.5) * 0.008;
      // Look warmly up at player
      const lookYaw = Math.atan2(playerPos.x - this.pos.x, playerPos.z - this.pos.z);
      let diff = lookYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 4);
    }

    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    this.headGroup.rotation.set(-0.08, Math.sin(elapsed * 1.6) * 0.14, 0);
  }
}
