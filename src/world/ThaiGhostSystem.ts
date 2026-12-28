import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';

export type GhostEventKind = 'none' | 'backseat' | 'windshield' | 'road';

/**
 * Builds an eerie, atmospheric Thai Female Ghost (ผีชุดขาวผมยาว — pale translucent skin,
 * flowing long black hair strands, hollow dark eyes, pale white tattered dress & outstretched arms).
 */
export function buildThaiGhostMesh(variant: 'full' | 'bust' | 'crawler'): THREE.Group {
  const g = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd8e0d8,
    emissive: 0x3b4f4a,
    emissiveIntensity: 0.45,
    roughness: 0.72,
    transparent: true,
    opacity: 0.92,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eae6,
    emissive: 0x2c3c3a,
    emissiveIntensity: 0.35,
    roughness: 0.9,
    transparent: true,
    opacity: 0.86,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x0a0b0d, roughness: 0.92 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x050507 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xd4fff2 });

  // Eerie Head + Hollow Dark Eye Sockets + Faint Pale Pinpoint Glint + Flowing Long Black Hair!
  const headGroup = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), skinMat);
  head.scale.set(0.88, 1.12, 0.92);
  headGroup.add(head);

  for (const ex of [-0.036, 0.036]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    socket.position.set(ex, 0.015, 0.09);
    socket.scale.set(1.0, 1.25, 0.5);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), pupilMat);
    glint.position.set(ex, 0.016, 0.102);
    headGroup.add(socket, glint);
  }
  // Dark hollow mouth
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), eyeMat);
  mouth.position.set(0, -0.055, 0.092);
  mouth.scale.set(0.85, 1.45, 0.4);
  headGroup.add(mouth);

  // Flowing long black hair dome + hanging strands framing the face
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.68), hairMat);
  hairCap.position.set(0, 0.015, -0.01);
  headGroup.add(hairCap);

  const strandAngles = [-1.8, -1.4, -1.0, -0.65, 0.65, 1.0, 1.4, 1.8, Math.PI];
  for (const ang of strandAngles) {
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.46, 0.02), hairMat);
    strand.position.set(Math.sin(ang) * 0.105, -0.18, Math.cos(ang) * 0.095);
    strand.rotation.y = ang;
    headGroup.add(strand);
  }

  if (variant === 'crawler') {
    // Crawling ghost peeking head + gripping pale hands over the windshield cowl!
    headGroup.position.set(0, 0.12, 0);
    g.add(headGroup);
    for (const hx of [-0.21, 0.21]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.24, 8), skinMat);
      arm.position.set(hx, -0.06, 0.03);
      arm.rotation.z = hx < 0 ? -0.25 : 0.25;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.10), skinMat);
      hand.position.set(hx * 0.94, 0.055, 0.04);
      g.add(arm, hand);
      for (let fi = -1.5; fi <= 1.5; fi += 1) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, 0.055, 5), skinMat);
        finger.position.set(hx * 0.94 + fi * 0.018, 0.06, 0.10);
        finger.rotation.x = Math.PI / 2;
        g.add(finger);
      }
    }
    return g;
  }

  if (variant === 'bust') {
    // Seated Backseat Ghost visible in the Center Rearview Mirror & when looking behind!
    headGroup.position.set(0, 0.26, 0);
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.42, 10), robeMat);
    shoulders.position.set(0, -0.04, 0);
    g.add(headGroup, shoulders);
    return g;
  }

  // Full Floating Roadside White-Robed Thai Ghost (ผีชุดขาวยืนกลางถนน!)
  headGroup.position.set(0, 1.58, 0);
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.48, 12, 1, true), robeMat);
  dress.position.set(0, 0.82, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 8), skinMat);
  neck.position.set(0, 1.44, 0);
  // Outstretched pale beckoning arms!
  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.62, 8), robeMat);
    arm.position.set(ax, 1.24, 0.22);
    arm.rotation.x = -Math.PI / 2.6;
    arm.rotation.z = ax < 0 ? 0.18 : -0.18;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), skinMat);
    hand.position.set(ax * 0.95, 1.32, 0.52);
    g.add(arm, hand);
  }
  const aura = new THREE.PointLight(0x8ff5e0, 1.4, 8.5, 1.8);
  aura.position.set(0, 1.35, 0.25);
  g.add(headGroup, dress, neck, aura);
  return g;
}

export interface GhostCallbacks {
  onStartEvent: (kind: GhostEventKind) => void;
  onBanish: (kind: GhostEventKind, method: 'horn' | 'wiper') => void;
  onPassThroughRoadGhost: () => void;
}

/**
 * Manages all 3 Spine-Tingling Thai Night Highway Ghost Encounters (active 20:00 – 04:30 when enabled):
 *  1) 'backseat'   -> Sits right behind the driver (visible in the Rearview Mirror & when looking back!)
 *  2) 'windshield' -> Crawls up the hood & peeks head + pale hands right onto the front windshield!
 *  3) 'road'       -> White-robed apparition standing dead-center on the lonely dark highway!
 */
export class ThaiGhostManager {
  public readonly roadGhost: THREE.Group;
  public activeKind: GhostEventKind = 'none';
  private eventTimer = 0;
  private cooldown = 16;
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
    // Wipers specifically sweep away the windshield crawler; Horn scares away ALL 3!
    if (method === 'wiper' && prev !== 'windshield') return false;
    this.activeKind = 'none';
    this.roadGhost.visible = false;
    this.cooldown = 28 + Math.random() * 20;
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
    if (!enabled || !isSpookyNight || !isDriving || vehiclePos.z < 210) {
      if (this.activeKind !== 'none') {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'none') {
      this.cooldown -= dt;
      if (this.cooldown <= 0 && vehicleSpeedMs > 3.5) {
        // Cycle through all 3 spooky encounters so the player experiences every single one!
        const order: GhostEventKind[] = ['windshield', 'backseat', 'road'];
        this.activeKind = order[this.lastKindIndex++ % order.length];
        this.eventTimer = 0;
        if (this.activeKind === 'road') {
          const gz = Math.min(3340, vehiclePos.z + 42);
          const gx = getRoadCenterX(gz) + (Math.random() - 0.5) * 3.2;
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
      this.roadGhost.position.y = this.roadGhostPos.y + Math.sin(elapsed * 3.2) * 0.14;
      this.roadGhost.lookAt(vehiclePos.x, this.roadGhostPos.y + 1.2, vehiclePos.z);
      const dist = Math.hypot(vehiclePos.x - this.roadGhostPos.x, vehiclePos.z - this.roadGhostPos.z);
      if (dist < 6.5) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 26 + Math.random() * 18;
        cb.onPassThroughRoadGhost();
      } else if (this.eventTimer > 16 || vehiclePos.z > this.roadGhostPos.z + 18) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 22;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'backseat') {
      if (this.eventTimer > 11) {
        this.activeKind = 'none';
        this.cooldown = 24 + Math.random() * 18;
        return { backseatVisible: false, crawlerProgress: 0 };
      }
      return { backseatVisible: true, crawlerProgress: 0 };
    }

    // 'windshield': slowly crawls up over 1.6s, lingers staring through windshield, vanishes after 9.5s (or immediately when wiped/honked!)
    if (this.eventTimer > 9.5) {
      this.activeKind = 'none';
      this.cooldown = 24 + Math.random() * 18;
      return { backseatVisible: false, crawlerProgress: 0 };
    }
    const rise = Math.min(1, this.eventTimer / 1.5);
    const drop = this.eventTimer > 8.5 ? Math.max(0, 1 - (this.eventTimer - 8.5)) : 1;
    return { backseatVisible: false, crawlerProgress: rise * drop };
  }
}
