import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';

export type GhostEventKind = 'none' | 'backseat' | 'windshield' | 'road';

/**
 * Builds a Terrifying Thai Horror Long-Haired Female Ghost (ผีชุดขาวผมยาวปิดหน้า):
 * - Corpse-pale translucent skin + deep hollow pitch-black eye sockets + pinpoint eerie stare
 * - Wide gaping screaming darkened jaw + dark tear streaks
 * - Dense ragged curtain of long pitch-black hair hanging unevenly over her face & shoulders!
 */
export function buildThaiGhostMesh(variant: 'full' | 'bust' | 'crawler'): THREE.Group {
  const g = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2cc,
    emissive: 0x354a46,
    emissiveIntensity: 0.52,
    roughness: 0.78,
    transparent: true,
    opacity: 0.94,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xdce2de,
    emissive: 0x263836,
    emissiveIntensity: 0.36,
    roughness: 0.92,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.94, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xe6fff8 });
  const bloodDarkMat = new THREE.MeshBasicMaterial({ color: 0x29080a });

  const headGroup = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.scale.set(0.84, 1.18, 0.92);
  headGroup.add(head);

  // Deep sunken blackened eye sockets + cold tiny pinpoint stare + dark tear streaks!
  for (const ex of [-0.038, 0.038]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    socket.position.set(ex, 0.016, 0.094);
    socket.scale.set(1.05, 1.38, 0.45);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), pupilMat);
    glint.position.set(ex, 0.018, 0.108);
    const tear = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.01), bloodDarkMat);
    tear.position.set(ex, -0.026, 0.10);
    headGroup.add(socket, glint, tear);
  }

  // Wide terrifying gaping screaming mouth!
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeMat);
  mouth.position.set(0, -0.068, 0.095);
  mouth.scale.set(0.85, 1.65, 0.42);
  headGroup.add(mouth);

  // Thick messy crown of pitch-black hair + 18 long ragged strands draping over face & shoulders!
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), hairMat);
  hairCap.position.set(0, 0.02, -0.01);
  headGroup.add(hairCap);

  const strandAngles = [
    -2.6, -2.2, -1.8, -1.45, -1.1, -0.82, -0.52, -0.22,
     0.18, 0.48, 0.78, 1.08, 1.45, 1.8, 2.2, 2.6, Math.PI,
  ];
  strandAngles.forEach((ang, idx) => {
    const isFrontVeil = Math.abs(ang) < 0.6;
    const len = isFrontVeil ? 0.34 + (idx % 3) * 0.08 : 0.62 + (idx % 4) * 0.12;
    const w = isFrontVeil ? 0.026 : 0.052;
    const strand = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.014), hairMat);
    strand.position.set(
      Math.sin(ang) * (isFrontVeil ? 0.112 : 0.118),
      0.04 - len * 0.5,
      Math.cos(ang) * (isFrontVeil ? 0.112 : 0.108)
    );
    strand.rotation.y = ang;
    strand.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
    headGroup.add(strand);
  });

  if (variant === 'crawler') {
    headGroup.position.set(0, 0.13, 0);
    g.add(headGroup);
    // Long bony pale arms & spider-like fingers clawing over the glass!
    for (const hx of [-0.22, 0.22]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.28, 8), skinMat);
      arm.position.set(hx, -0.07, 0.03);
      arm.rotation.z = hx < 0 ? -0.28 : 0.28;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.11), skinMat);
      hand.position.set(hx * 0.92, 0.06, 0.05);
      g.add(arm, hand);
      for (let fi = -1.5; fi <= 1.5; fi += 1) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.075, 5), skinMat);
        finger.position.set(hx * 0.92 + fi * 0.02, 0.068, 0.12);
        finger.rotation.x = Math.PI / 2 - 0.18;
        g.add(finger);
      }
    }
    return g;
  }

  if (variant === 'bust') {
    headGroup.position.set(0, 0.27, 0);
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.46, 10), robeMat);
    shoulders.position.set(0, -0.04, 0);
    g.add(headGroup, shoulders);
    return g;
  }

  // Full Floating Roadside White-Robed Long-Hair Ghost (ผีชุดขาวผมยาวโผล่กลางถนน!)
  headGroup.position.set(0, 1.62, 0);
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.52, 12, 1, true), robeMat);
  dress.position.set(0, 0.84, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 8), skinMat);
  neck.position.set(0, 1.46, 0);
  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.66, 8), robeMat);
    arm.position.set(ax, 1.24, 0.24);
    arm.rotation.x = -Math.PI / 2.5;
    arm.rotation.z = ax < 0 ? 0.16 : -0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skinMat);
    hand.position.set(ax * 0.95, 1.34, 0.56);
    g.add(arm, hand);
  }
  const aura = new THREE.PointLight(0x88ffe8, 1.7, 9.5, 1.8);
  aura.position.set(0, 1.38, 0.28);
  g.add(headGroup, dress, neck, aura);
  return g;
}

export interface GhostCallbacks {
  onStartEvent: (kind: GhostEventKind) => void;
  onBanish: (kind: GhostEventKind, method: 'horn' | 'wiper') => void;
  onJumpscare: (kind: GhostEventKind) => void;
}

/**
 * Manages all 3 Spine-Chilling Thai Night Highway Ghost Hauntings + Full-Screen Long-Hair Jumpscares!
 */
export class ThaiGhostManager {
  public readonly roadGhost: THREE.Group;
  public activeKind: GhostEventKind = 'none';
  private eventTimer = 0;
  private cooldown = 11; // triggers quickly at night once past city!
  private roadGhostPos = new THREE.Vector3();
  private lastKindIndex = 0;

  constructor(scene: THREE.Scene) {
    this.roadGhost = buildThaiGhostMesh('full');
    this.roadGhost.visible = false;
    scene.add(this.roadGhost);
  }

  public banish(method: 'horn' | 'wiper', cb: GhostCallbacks): boolean {
    if (this.activeKind === 'none') return false;
    const prev = this.activeKind;
    if (method === 'wiper' && prev !== 'windshield') return false;
    this.activeKind = 'none';
    this.roadGhost.visible = false;
    this.cooldown = 24 + Math.random() * 18;
    cb.onBanish(prev, method);
    return true;
  }

  public update(
    dt: number,
    elapsed: number,
    isSpookyNight: boolean,
    enabled: boolean,
    isDriving: boolean,
    vehiclePos: THREE.Vector3,
    vehicleSpeedMs: number,
    cb: GhostCallbacks
  ): { backseatVisible: boolean; crawlerProgress: number } {
    if (!enabled || !isSpookyNight || !isDriving || vehiclePos.z < 205) {
      if (this.activeKind !== 'none') {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'none') {
      this.cooldown -= dt;
      if (this.cooldown <= 0 && vehicleSpeedMs > 3.0) {
        const order: GhostEventKind[] = ['windshield', 'road', 'backseat'];
        this.activeKind = order[this.lastKindIndex++ % order.length];
        this.eventTimer = 0;
        if (this.activeKind === 'road') {
          const gz = Math.min(3340, vehiclePos.z + 40);
          const gx = getRoadCenterX(gz) + (Math.random() - 0.5) * 2.6;
          const gy = getRoadElevation(gz);
          this.roadGhostPos.set(gx, gy, gz);
          this.roadGhost.position.copy(this.roadGhostPos);
          this.roadGhost.lookAt(vehiclePos.x, gy + 1.2, vehiclePos.z);
          this.roadGhost.visible = true;
        }
        cb.onStartEvent(this.activeKind);
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    this.eventTimer += dt;

    if (this.activeKind === 'road') {
      this.roadGhost.visible = true;
      this.roadGhost.position.y = this.roadGhostPos.y + Math.sin(elapsed * 3.4) * 0.14;
      // Unnatural creepy head/body twitching!
      this.roadGhost.rotation.z = Math.sin(elapsed * 26) > 0.85 ? 0.24 : 0;
      this.roadGhost.lookAt(vehiclePos.x, this.roadGhostPos.y + 1.2, vehiclePos.z);
      const dist = Math.hypot(vehiclePos.x - this.roadGhostPos.x, vehiclePos.z - this.roadGhostPos.z);
      if (dist < 8.5) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 24 + Math.random() * 16;
        cb.onJumpscare('road');
      } else if (this.eventTimer > 15 || vehiclePos.z > this.roadGhostPos.z + 18) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 20;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'backseat') {
      if (this.eventTimer > 6.5) {
        this.activeKind = 'none';
        this.cooldown = 24 + Math.random() * 18;
        cb.onJumpscare('backseat');
        return { backseatVisible: false, crawlerProgress: 0 };
      }
      return { backseatVisible: true, crawlerProgress: 0 };
    }

    // 'windshield': creeps up over 1.3s -> stares & twitches -> if NOT banished within 5.5s -> JUMPSCARE LUNGE!!
    if (this.eventTimer > 5.5) {
      this.activeKind = 'none';
      this.cooldown = 24 + Math.random() * 18;
      cb.onJumpscare('windshield');
      return { backseatVisible: false, crawlerProgress: 0 };
    }
    const rise = Math.min(1, this.eventTimer / 1.3);
    return { backseatVisible: false, crawlerProgress: rise };
  }
}
