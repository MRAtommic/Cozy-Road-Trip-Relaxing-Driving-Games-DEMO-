import * as THREE from 'three';
import { getTerrainHeight } from './RoadSpline';

export interface CampSpot {
  tentPos: THREE.Vector3;
  firePos: THREE.Vector3;
}

/**
 * Interactive 3D Camp Site (Overland Dome Tent + Glowing Campfire Pit + 2 Folding Camp Chairs)
 * Pitched anywhere outdoors with [B] (or mobile button), allowing Campfire Cooking & Sleeping!
 */
export class CampSystem {
  public readonly group = new THREE.Group();
  public isPitched = false;
  public spot: CampSpot | null = null;

  private flameMesh: THREE.Mesh;
  private fireLight: THREE.PointLight;
  private grillMeatGroup = new THREE.Group();
  private grillMeatPieces: THREE.Mesh[] = [];
  private sideAMat!: THREE.MeshStandardMaterial;
  private sideBMat!: THREE.MeshStandardMaterial;
  private sideEdgeMat!: THREE.MeshStandardMaterial;
  private tongsGroup = new THREE.Group();
  private tongsUpper!: THREE.Mesh;
  private tongsLower!: THREE.Mesh;
  private spiceParticles: THREE.Points;
  private spiceTimer = 0;
  private grillingActive = false;
  private flipAnimProgress = 1; // 0..1 when actively flipping 180 deg!
  private currentFlipTurns = 0;
  private rawMeatColor = new THREE.Color(0xc4483a);
  private cookedMeatColor = new THREE.Color(0x7c431e);
  private charredMeatColor = new THREE.Color(0x21140e);

  constructor(scene: THREE.Scene) {
    this.group.visible = false;
    scene.add(this.group);

    // 1. Overland 2-Person A-Frame/Dome Tent (Olive Canvas + Warm Terracotta Rainfly)
    const canvasMat = new THREE.MeshStandardMaterial({ color: 0x3b5338, roughness: 0.88 });
    const flyMat = new THREE.MeshStandardMaterial({ color: 0xc25b34, roughness: 0.82 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2e33, metalness: 0.6, roughness: 0.4 });
    const darkDoor = new THREE.MeshStandardMaterial({ color: 0x16191c, roughness: 0.92 });

    const tentGroup = new THREE.Group();
    const dome = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 1.55, 1.42, 4),
      canvasMat
    );
    dome.position.y = 0.71;
    dome.rotation.y = Math.PI / 4;
    dome.scale.set(1.0, 1.0, 1.25);
    tentGroup.add(dome);

    const rainfly = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 1.32, 0.72, 4),
      flyMat
    );
    rainfly.position.y = 1.12;
    rainfly.rotation.y = Math.PI / 4;
    rainfly.scale.set(1.02, 1.0, 1.28);
    tentGroup.add(rainfly);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.92, 0.12), darkDoor);
    door.position.set(0, 0.48, 1.15);
    tentGroup.add(door);

    this.group.add(tentGroup);

    // 1b. Cozy Overhead Warm String Lights (Camp Lantern Poles!)
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffeec2,
      emissive: 0xffb84d,
      emissiveIntensity: 2.3,
    });
    for (const px of [-2.1, 2.1]) {
      const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.2, 6), poleMat);
      lPole.position.set(px, 1.1, 2.3);
      this.group.add(lPole);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const bx = -2.0 + t * 4.0;
      const sag = Math.sin(t * Math.PI) * 0.28;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), bulbMat);
      bulb.position.set(bx, 2.15 - sag, 2.3);
      this.group.add(bulb);
    }

    // 2. Campfire Stone Ring + Crossed Logs + Flickering Flame + Steel BBQ Grill Grate!
    const fireGroup = new THREE.Group();
    fireGroup.position.set(0, 0, 3.1);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5b57, roughness: 0.95 });
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * 2 * i) / 10;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
      rock.position.set(Math.cos(a) * 0.56, 0.08, Math.sin(a) * 0.56);
      fireGroup.add(rock);
    }

    const logMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.94 });
    for (const rotY of [0.2, 1.3, 2.4]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 7), logMat);
      log.position.y = 0.12;
      log.rotation.z = Math.PI / 2 - 0.18;
      log.rotation.y = rotY;
      fireGroup.add(log);
    }

    // Steel BBQ Grill Stand & Grate Bars
    for (const [lx, lz] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6), poleMat);
      leg.position.set(lx, 0.25, lz);
      fireGroup.add(leg);
    }
    const frameRing = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.76), poleMat);
    frameRing.position.y = 0.50;
    frameRing.visible = false;
    fireGroup.add(frameRing);
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.84, 5), poleMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 0.50, i * 0.10);
      fireGroup.add(bar);
    }

    // Live 3D Dual-Sided Sizzling Meat Cuts directly on the BBQ Grate (Top & Bottom brown independently!)
    this.sideAMat = new THREE.MeshStandardMaterial({ color: 0xc4483a, roughness: 0.44 });
    this.sideBMat = new THREE.MeshStandardMaterial({ color: 0xc4483a, roughness: 0.44 });
    this.sideEdgeMat = new THREE.MeshStandardMaterial({ color: 0x9c3d30, roughness: 0.52 });
    const cutOffsets: Array<[number, number, number, number]> = [
      [-0.2, 0.02, 0.32, 0.22],
      [0.16, -0.06, 0.26, 0.2],
      [0.02, 0.18, 0.22, 0.16],
    ];
    for (const [mx, mz, sx, sz] of cutOffsets) {
      // Box faces: [+x, -x, +y (Side A Top), -y (Side B Bottom), +z, -z]
      const meat = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.055, sz), [
        this.sideEdgeMat,
        this.sideEdgeMat,
        this.sideAMat,
        this.sideBMat,
        this.sideEdgeMat,
        this.sideEdgeMat,
      ]);
      meat.position.set(mx, 0, mz);
      meat.rotation.y = mx * 1.4;
      this.grillMeatGroup.add(meat);
      this.grillMeatPieces.push(meat);
    }
    this.grillMeatGroup.position.set(0, 0.54, 0);
    this.grillMeatGroup.visible = false;
    fireGroup.add(this.grillMeatGroup);

    // Articulated 3D Stainless-Steel BBQ Tongs (คีบปิ้งย่าง 3 มิติ — พุ่งลงหนีบแล้วยกพลิกเนื้อ 180°!)
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4dade, metalness: 0.9, roughness: 0.2 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.55 });
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 8), gripMat);
    hinge.position.set(0, 0, 0.36);
    hinge.rotation.z = Math.PI / 2;
    this.tongsUpper = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.44), steelMat);
    this.tongsUpper.position.set(0, 0.045, 0.16);
    this.tongsUpper.rotation.x = 0.12;
    this.tongsLower = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.44), steelMat);
    this.tongsLower.position.set(0, -0.045, 0.16);
    this.tongsLower.rotation.x = -0.12;
    this.tongsGroup.add(hinge, this.tongsUpper, this.tongsLower);
    this.tongsGroup.position.set(0.32, 0.88, 0.38);
    this.tongsGroup.visible = false;
    fireGroup.add(this.tongsGroup);

    // Seasoning Sprinkle Particles (โรยพริกไทย/เกลือ/สมุนไพร!)
    const spPos = new Float32Array(28 * 3);
    for (let i = 0; i < 28; i++) {
      spPos[i * 3] = (Math.random() - 0.5) * 0.55;
      spPos[i * 3 + 1] = 0.55 + Math.random() * 0.4;
      spPos[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    this.spiceParticles = new THREE.Points(
      spGeo,
      new THREE.PointsMaterial({ color: 0xf4d37e, size: 0.045, transparent: true, opacity: 0.9 })
    );
    this.spiceParticles.visible = false;
    fireGroup.add(this.spiceParticles);

    // Classic Camp Drip Kettle resting beside the stones
    const kettle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.13, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b6e68, metalness: 0.35, roughness: 0.4 })
    );
    kettle.position.set(0.76, 0.09, -0.25);
    fireGroup.add(kettle);

    this.flameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.62, 7),
      new THREE.MeshBasicMaterial({ color: 0xff9b38 })
    );
    this.flameMesh.position.y = 0.36;
    fireGroup.add(this.flameMesh);

    this.fireLight = new THREE.PointLight(0xff9a3c, 3.4, 15, 1.4);
    this.fireLight.position.set(0, 0.78, 0);
    fireGroup.add(this.fireLight);

    this.group.add(fireGroup);

    // 3. Two Foldable Camp Chairs beside the fire
    const chairMat = new THREE.MeshStandardMaterial({ color: 0x8e724e, roughness: 0.88 });
    for (const [cx, cz, ry] of [[-1.35, 3.0, 1.2], [1.35, 3.0, -1.2]]) {
      const ch = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.5), chairMat);
      seat.position.y = 0.44;
      ch.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.58, 0.06), chairMat);
      back.position.set(0, 0.72, -0.24);
      back.rotation.x = -0.15;
      ch.add(back);
      for (const lx of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), poleMat);
        leg.position.set(lx, 0.23, 0);
        ch.add(leg);
      }
      ch.position.set(cx, 0, cz);
      ch.rotation.y = ry;
      this.group.add(ch);
    }
  }

  private applyCookColor(mat: THREE.MeshStandardMaterial, prog: number): void {
    const p = THREE.MathUtils.clamp(prog, 0, 1);
    if (p <= 0.72) {
      mat.color.copy(this.rawMeatColor).lerp(this.cookedMeatColor, p / 0.72);
    } else {
      mat.color.copy(this.cookedMeatColor).lerp(this.charredMeatColor, (p - 0.72) / 0.28);
    }
  }

  public setGrillingVisual(
    active: boolean,
    rawHex = 0xc4483a,
    sideAProg = 0,
    sideBProg = 0
  ): void {
    this.grillingActive = active;
    this.grillMeatGroup.visible = active;
    this.tongsGroup.visible = active;
    if (!active) {
      this.flipAnimProgress = 1;
      this.currentFlipTurns = 0;
      this.grillMeatGroup.rotation.x = 0;
      this.grillMeatGroup.position.y = 0.54;
      this.spiceParticles.visible = false;
      return;
    }
    this.rawMeatColor.setHex(rawHex);
    this.applyCookColor(this.sideAMat, sideAProg);
    this.applyCookColor(this.sideBMat, sideBProg);
    this.applyCookColor(this.sideEdgeMat, Math.max(sideAProg, sideBProg) * 0.85);
  }

  /**
   * Triggers the tactile 3D BBQ Tongs swoop -> pinch -> lift -> 180-degree mid-air meat flip!
   */
  public triggerFlipMeat(): void {
    if (!this.grillingActive) return;
    this.flipAnimProgress = 0;
    this.currentFlipTurns++;
  }

  public triggerSeasoning(): void {
    if (!this.grillingActive) return;
    this.spiceTimer = 0.85;
    this.spiceParticles.visible = true;
  }

  public pitchAt(origin: THREE.Vector3, forwardYaw: number): void {
    const fwdX = -Math.sin(forwardYaw);
    const fwdZ = -Math.cos(forwardYaw);
    const tx = origin.x + fwdX * 3.8;
    const tz = origin.z + fwdZ * 3.8;
    const ty = Math.max(0, getTerrainHeight(tx, tz));

    this.group.position.set(tx, ty, tz);
    this.group.rotation.y = forwardYaw;
    this.group.visible = true;
    this.group.updateMatrixWorld(true);
    this.isPitched = true;

    const tentPos = new THREE.Vector3(0, 0.6, 0).applyMatrix4(this.group.matrixWorld);
    const firePos = new THREE.Vector3(0, 0.5, 3.1).applyMatrix4(this.group.matrixWorld);
    this.spot = { tentPos, firePos };
  }

  public packUp(): void {
    this.group.visible = false;
    this.isPitched = false;
    this.spot = null;
  }

  public update(elapsed: number, dt = 0.016): void {
    if (!this.isPitched) return;
    const isFlipping = this.flipAnimProgress < 1;
    const boost = this.grillingActive ? (isFlipping ? 1.55 : 1.25) : 1.0;
    const flicker = (0.88 + Math.sin(elapsed * 11) * 0.12 + Math.cos(elapsed * 17) * 0.06) * boost;
    this.flameMesh.scale.set(0.95 + Math.sin(elapsed * 9) * 0.08, flicker, 0.95);
    this.fireLight.intensity = 2.8 + flicker * 1.2;

    if (this.grillingActive) {
      if (isFlipping) {
        this.flipAnimProgress = Math.min(1, this.flipAnimProgress + dt * 2.15);
        const t = this.flipAnimProgress;
        const lift = Math.sin(t * Math.PI) * 0.42;
        const prevAngle = (this.currentFlipTurns - 1) * Math.PI;
        const rotX = prevAngle + THREE.MathUtils.smoothstep(t, 0.18, 0.84) * Math.PI;

        // Meat lifts smoothly & flips 180 deg in mid-air!
        this.grillMeatGroup.position.y = 0.54 + lift;
        this.grillMeatGroup.rotation.x = rotX;
        for (const p of this.grillMeatPieces) {
          p.rotation.z = Math.sin(t * Math.PI) * 0.22;
        }

        // 3D Stainless Tongs swoop in, pinch shut around the meat, twist & release!
        const pinch = Math.sin(t * Math.PI);
        this.tongsGroup.position.set(
          THREE.MathUtils.lerp(0.32, 0.04, pinch),
          0.56 + lift + 0.08 * (1 - pinch),
          THREE.MathUtils.lerp(0.38, 0.12, pinch)
        );
        this.tongsGroup.rotation.z = Math.sin(t * Math.PI) * 1.35;
        this.tongsUpper.rotation.x = THREE.MathUtils.lerp(0.14, 0.02, pinch);
        this.tongsLower.rotation.x = THREE.MathUtils.lerp(-0.14, -0.02, pinch);
      } else {
        this.grillMeatGroup.position.y = 0.54 + Math.sin(elapsed * 22) * 0.007;
        this.grillMeatGroup.rotation.x = this.currentFlipTurns * Math.PI;
        // Hover tongs ready beside the grate
        this.tongsGroup.position.set(0.30, 0.84 + Math.sin(elapsed * 2.5) * 0.03, 0.36);
        this.tongsGroup.rotation.z = -0.15;
        this.tongsUpper.rotation.x = 0.14;
        this.tongsLower.rotation.x = -0.14;
      }

      if (this.spiceTimer > 0) {
        this.spiceTimer -= dt;
        this.spiceParticles.position.y = -0.35 * (1 - Math.max(0, this.spiceTimer) / 0.85);
        if (this.spiceTimer <= 0) {
          this.spiceParticles.visible = false;
          this.spiceParticles.position.y = 0;
        }
      }
    }
  }
}
