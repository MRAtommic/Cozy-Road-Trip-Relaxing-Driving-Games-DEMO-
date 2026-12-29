import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, ROAD_HALF_WIDTH } from './RoadSpline';
import { createSignCanvasTexture } from './SignFactory';

interface SpeedTrapDef {
  id: string;
  label: string;
  z: number;
  cooldown: number;
  bestKmh: number;
  flashLight: THREE.MeshBasicMaterial;
}

/**
 * 2 Interactive Highway Speed-Trap Radar Arches (จุดตรวจจับความเร็วท้าทาย!)
 * Blast past at >= 70 km/h -> Radar Flash + Payout (+฿120..฿240) + Personal Record tracking!
 */
export class SpeedTrapManager {
  public readonly group = new THREE.Group();
  private readonly traps: SpeedTrapDef[] = [];

  constructor(scene: THREE.Scene) {
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4249, metalness: 0.72, roughness: 0.35 });
    const configs = [
      { id: 'trap_mountain', label: 'ทางขึ้นดอยสน กม.0.65', z: 650 },
      { id: 'trap_coast', label: 'ทางตรงเลียบหาด กม.1.85', z: 1850 },
    ];

    const footingMat = new THREE.MeshStandardMaterial({ color: 0x8d8b84, roughness: 0.92 });
    const backMat = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.65, roughness: 0.42 });

    for (const cfg of configs) {
      const rx = getRoadCenterX(cfg.z);
      const ry = getRoadElevation(cfg.z);
      const arch = new THREE.Group();

      for (const sx of [-(ROAD_HALF_WIDTH + 1.3), ROAD_HALF_WIDTH + 1.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 7.6, 8), steelMat);
        post.position.set(sx, 2.4, 0); // embedded -1.4m into roadside shoulder!
        post.castShadow = true;
        const footing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), footingMat);
        footing.position.set(sx, 0.05, 0);
        footing.receiveShadow = true;
        arch.add(post, footing);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry((ROAD_HALF_WIDTH + 1.5) * 2, 0.24, 0.24), steelMat);
      beam.position.set(0, 6.0, 0);
      beam.castShadow = true;
      arch.add(beam);

      const signTex = createSignCanvasTexture(
        '#142536',
        '#f4d37e',
        [
          { text: 'จุดทดสอบความเร็ว · SPEED TRAP', color: '#f4d37e', size: 32 },
          { text: 'ผ่านเกิน 75 กม./ชม. รับโบนัส!', color: '#ffffff', size: 24 },
        ],
        512,
        160
      );
      const signCabinet = new THREE.Mesh(new THREE.BoxGeometry(5.74, 1.66, 0.12), backMat);
      signCabinet.position.set(0, 5.95, -0.18);
      signCabinet.castShadow = true;
      const signFace = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.55),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      signFace.position.set(0, 5.95, -0.25);
      signFace.rotation.y = Math.PI;
      arch.add(signCabinet, signFace);

      const flashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), flashMat);
      lamp.position.set(ROAD_HALF_WIDTH + 0.5, 5.2, -0.22);
      arch.add(lamp);

      arch.position.set(rx, ry, cfg.z);
      this.group.add(arch);
      this.traps.push({ ...cfg, cooldown: 0, bestKmh: 0, flashLight: flashMat });
    }
    scene.add(this.group);
  }

  public update(
    dt: number,
    vehiclePos: THREE.Vector3,
    speedKmh: number,
    onTrigger: (label: string, kmh: number, isRecord: boolean) => void
  ): void {
    for (const t of this.traps) {
      if (t.cooldown > 0) {
        t.cooldown = Math.max(0, t.cooldown - dt);
        t.flashLight.color.setHex(t.cooldown > 14.3 ? 0xffffff : 0x38bdf8);
        continue;
      }
      if (speedKmh >= 72 && Math.abs(vehiclePos.z - t.z) < 4.5 && Math.abs(vehiclePos.x - getRoadCenterX(t.z)) < 8.0) {
        t.cooldown = 15;
        const rounded = Math.round(speedKmh);
        const isRecord = rounded > t.bestKmh;
        if (isRecord) t.bestKmh = rounded;
        t.flashLight.color.setHex(0xffffff);
        onTrigger(t.label, rounded, isRecord);
      }
    }
  }
}
