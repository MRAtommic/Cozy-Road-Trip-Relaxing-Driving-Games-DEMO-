import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';

export type GhostEventKind = 'none' | 'backseat' | 'windshield' | 'road' | 'tani' | 'preta' | 'krasue';

/**
 * Builds Iconic Thai Folklore Ghosts for Late-Night Highway 104:
 * - ผีตานี (tani): emerald-green Thai sabai spirit standing beside a banana tree
 * - ผีเปรต (preta): towering 7.5m gaunt figure looming above the dark highway
 * - กระสือ (krasue): floating ghostly head with pulsing red-green heart glow & dangling trails
 */
export function buildFolkloreGhostMesh(kind: 'tani' | 'preta' | 'krasue'): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'tani') {
    const greenAura = new THREE.MeshStandardMaterial({
      color: 0x2e8b57,
      emissive: 0x16a34a,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.9,
      roughness: 0.65,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xbde6c8,
      emissive: 0x2e6b46,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.92,
    });
    const sabaiMat = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      emissive: 0x22c55e,
      emissiveIntensity: 0.65,
      side: THREE.DoubleSide,
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x050806, roughness: 0.9 });
    // Banana tree trunk + arching giant emerald leaves right behind Phi Tani!
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 2.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x2d4f28, roughness: 0.85 })
    );
    trunk.position.set(0.55, 1.4, -0.55);
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.45, 0.04, 1.85),
        new THREE.MeshStandardMaterial({ color: 0x1f6e33, roughness: 0.75 })
      );
      leaf.position.set(0.55 + Math.cos(a) * 0.75, 2.75, -0.55 + Math.sin(a) * 0.75);
      leaf.rotation.set(0.28, -a + Math.PI / 2, 0);
      g.add(leaf);
    }
    // Phi Tani figure draped in glowing green Thai Sabai & traditional Chong Kraben!
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.05, 10), greenAura);
    skirt.position.set(0, 0.62, 0);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.56, 10), skinMat);
    torso.position.set(0, 1.38, 0);
    const sabai = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.64, 0.14), sabaiMat);
    sabai.position.set(0, 1.42, 0.06);
    sabai.rotation.z = -0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), skinMat);
    head.position.set(0, 1.82, 0);
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.9, 10), hairMat);
    hair.position.set(0, 1.46, -0.06);
    const eyes = new THREE.MeshBasicMaterial({ color: 0x86efac });
    for (const ex of [-0.045, 0.045]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyes);
      e.position.set(ex, 1.84, 0.115);
      g.add(e);
    }
    g.add(skirt, torso, sabai, head, hair);
    return g;
  }

  if (kind === 'preta') {
    // Towering 7.5-meter Thai Phi Preta (ผีเปรต — "สูงเท่าต้นตาล มือเท่าใบลาน"!)
    const gauntMat = new THREE.MeshStandardMaterial({
      color: 0x3b3532,
      emissive: 0x451a03,
      emissiveIntensity: 0.42,
      roughness: 0.92,
      transparent: true,
      opacity: 0.9,
    });
    const redEyeMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
    // Extremely tall gaunt torso & spindly legs
    for (const lx of [-0.28, 0.28]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 8), gauntMat);
      leg.position.set(lx, 1.9, 0);
      g.add(leg);
    }
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 2.5, 10), gauntMat);
    body.position.set(0, 4.9, 0);
    // Elongated eerie arms reaching down with huge flat palm-leaf hands ("มือเท่าใบลาน")
    for (const ax of [-0.52, 0.52]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.6, 8), gauntMat);
      arm.position.set(ax, 4.2, 0.25);
      arm.rotation.z = ax < 0 ? 0.14 : -0.14;
      arm.rotation.x = -0.22;
      const bigHand = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.08), gauntMat);
      bigHand.position.set(ax * 1.4, 2.35, 0.65);
      g.add(arm, bigHand);
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), gauntMat);
    head.scale.set(0.85, 1.35, 0.9);
    head.position.set(0, 6.75, 0);
    // Tiny whistling needle mouth & blazing red eyes high in the dark sky!
    for (const ex of [-0.11, 0.11]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), redEyeMat);
      e.position.set(ex, 6.82, 0.28);
      g.add(e);
    }
    g.add(body, head);
    return g;
  }

  // Krasue (กระสือ): Floating ghostly female head + pulsing eerie red-green heart/organ glow!
  const paleMat = new THREE.MeshStandardMaterial({
    color: 0xd8e2dc,
    emissive: 0x3f1d28,
    emissiveIntensity: 0.55,
    roughness: 0.65,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.92 });
  const glowHeartMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const glowHaloMat = new THREE.MeshBasicMaterial({
    color: 0xf87171,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const greenOrbMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), paleMat);
  kHead.scale.set(0.88, 1.12, 0.95);
  kHead.position.set(0, 0.55, 0);
  const kHair = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.34, 0.85, 10), hairMat);
  kHair.position.set(0, 0.25, -0.14);
  for (const ex of [-0.08, 0.08]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe4e6 }));
    e.position.set(ex, 0.58, 0.205);
    g.add(e);
  }
  // Pulsing red heart & trailing ghostly entrails bobbing underneath
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glowHeartMat);
  heart.position.set(0, 0.08, 0);
  const redHalo = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), glowHaloMat);
  redHalo.position.set(0, 0.14, 0);
  const greenHalo = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), greenOrbMat);
  greenHalo.position.set(0, 0.18, 0);
  for (let i = -2; i <= 2; i++) {
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.012, 0.72 + (Math.abs(i) % 2) * 0.26, 6),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xdc2626 : 0x7f1d1d, transparent: true, opacity: 0.82 })
    );
    strand.position.set(i * 0.068, -0.35, (i % 2) * 0.04);
    strand.rotation.z = i * 0.1;
    g.add(strand);
  }
  g.add(kHead, kHair, heart, redHalo, greenHalo);
  return g;
}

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
  public readonly taniGhost: THREE.Group;
  public readonly pretaGhost: THREE.Group;
  public readonly krasueGhost: THREE.Group;
  public activeKind: GhostEventKind = 'none';
  private eventTimer = 0;
  private cooldown = 11; // triggers quickly at night once past city!
  private roadGhostPos = new THREE.Vector3();
  private lastKindIndex = 0;

  constructor(scene: THREE.Scene) {
    this.roadGhost = buildThaiGhostMesh('full');
    this.roadGhost.visible = false;
    this.taniGhost = buildFolkloreGhostMesh('tani');
    this.taniGhost.visible = false;
    this.pretaGhost = buildFolkloreGhostMesh('preta');
    this.pretaGhost.visible = false;
    this.krasueGhost = buildFolkloreGhostMesh('krasue');
    this.krasueGhost.visible = false;
    scene.add(this.roadGhost, this.taniGhost, this.pretaGhost, this.krasueGhost);
  }

  private hideAllRoadGhosts(): void {
    this.roadGhost.visible = false;
    this.taniGhost.visible = false;
    this.pretaGhost.visible = false;
    this.krasueGhost.visible = false;
  }

  public banish(method: 'horn' | 'wiper', cb: GhostCallbacks): boolean {
    if (this.activeKind === 'none') return false;
    const prev = this.activeKind;
    if (method === 'wiper' && prev !== 'windshield') return false;
    this.activeKind = 'none';
    this.hideAllRoadGhosts();
    this.cooldown = 22 + Math.random() * 16;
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
        this.hideAllRoadGhosts();
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'none') {
      this.cooldown -= dt;
      if (this.cooldown <= 0 && vehicleSpeedMs > 3.0) {
        const order: GhostEventKind[] = ['tani', 'krasue', 'preta', 'windshield', 'road', 'backseat'];
        this.activeKind = order[this.lastKindIndex++ % order.length];
        this.eventTimer = 0;
        this.hideAllRoadGhosts();

        if (this.activeKind === 'road' || this.activeKind === 'tani' || this.activeKind === 'preta' || this.activeKind === 'krasue') {
          const gz = Math.min(3340, vehiclePos.z + (this.activeKind === 'preta' ? 54 : 42));
          const sideX =
            this.activeKind === 'tani'
              ? 6.4
              : this.activeKind === 'preta'
                ? -6.6
                : (Math.random() - 0.5) * 2.8;
          const gx = getRoadCenterX(gz) + sideX;
          const gy = getRoadElevation(gz) + (this.activeKind === 'krasue' ? 2.1 : 0);
          this.roadGhostPos.set(gx, gy, gz);
          const mesh =
            this.activeKind === 'tani'
              ? this.taniGhost
              : this.activeKind === 'preta'
                ? this.pretaGhost
                : this.activeKind === 'krasue'
                  ? this.krasueGhost
                  : this.roadGhost;
          mesh.position.copy(this.roadGhostPos);
          mesh.lookAt(vehiclePos.x, gy + 1.2, vehiclePos.z);
          mesh.visible = true;
        }
        cb.onStartEvent(this.activeKind);
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    this.eventTimer += dt;

    if (this.activeKind === 'tani' || this.activeKind === 'preta' || this.activeKind === 'krasue') {
      const mesh =
        this.activeKind === 'tani'
          ? this.taniGhost
          : this.activeKind === 'preta'
            ? this.pretaGhost
            : this.krasueGhost;
      mesh.visible = true;
      if (this.activeKind === 'krasue') {
        mesh.position.x = this.roadGhostPos.x + Math.sin(elapsed * 2.2) * 2.6;
        mesh.position.y = this.roadGhostPos.y + Math.sin(elapsed * 3.1) * 0.42;
      } else if (this.activeKind === 'tani') {
        mesh.position.y = this.roadGhostPos.y + Math.sin(elapsed * 1.8) * 0.08;
      } else {
        mesh.rotation.z = Math.sin(elapsed * 1.5) * 0.04;
      }
      mesh.lookAt(vehiclePos.x, mesh.position.y + 0.8, vehiclePos.z);
      const dist = Math.hypot(vehiclePos.x - mesh.position.x, vehiclePos.z - mesh.position.z);
      if (dist < 7.5 && this.activeKind === 'krasue') {
        this.activeKind = 'none';
        this.hideAllRoadGhosts();
        this.cooldown = 22 + Math.random() * 14;
        cb.onJumpscare('krasue');
      } else if (this.eventTimer > 17 || vehiclePos.z > this.roadGhostPos.z + 22) {
        this.activeKind = 'none';
        this.hideAllRoadGhosts();
        this.cooldown = 18;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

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
