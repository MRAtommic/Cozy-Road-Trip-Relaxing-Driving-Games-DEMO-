import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';

export interface ScenicStarDef {
  id: string;
  label: string;
  x: number;
  z: number;
}

/**
 * 15 Collectible "Unseen Thailand" Glowing Golden Compass Stars hidden across scenic turns,
 * side-roads, viewpoints, rice fields, hilltop camp, piers, fishing village & Sunset Bay!
 */
export const SCENIC_STARS: ScenicStarDef[] = [
  { id: 'star_city_exit', label: 'ประตูสู่ทางหลวง 104', x: 0, z: 205 },
  { id: 'star_canal', label: 'สะพานคลองทางไกล', x: getRoadCenterX(236), z: 236 },
  { id: 'star_market', label: 'ลานตลาดสดชาวบ้าน', x: getRoadCenterX(275) + 14, z: 275 },
  { id: 'star_rice', label: 'ซอยทุ่งนาข้าวเขียวทอง', x: getRoadCenterX(340) - 34, z: 340 },
  { id: 'star_gas1', label: 'จุดพักรถ กม.0.4', x: getRoadCenterX(430) + 14, z: 430 },
  { id: 'star_temple', label: 'ลานพระใหญ่วัดผาสน', x: getRoadCenterX(555) + 22, z: 555 },
  { id: 'star_scurve', label: 'โค้งเอสไต่เขาดอยสน', x: getRoadCenterX(740), z: 740 },
  { id: 'star_overlook', label: 'ระเบียงชมวิวผาสน 820 ม.', x: getRoadCenterX(865) - 14, z: 865 },
  { id: 'star_cafe', label: 'ดอยหมอก คาเฟ่ & ไร่ชา', x: getRoadCenterX(930) - 13, z: 930 },
  { id: 'star_hillcamp', label: 'ทางลูกรังแคมป์ยอดดอย', x: getRoadCenterX(1020) - 24, z: 1020 },
  { id: 'star_gas2', label: 'ปั๊มชุมชนตีนเขา', x: getRoadCenterX(1360) - 14, z: 1360 },
  { id: 'star_pier', label: 'ปลายท่าเรือตกปลา', x: getRoadCenterX(1450) + 46, z: 1450 },
  { id: 'star_lighthouse', label: 'แหลมประภาคาร หาดทางไกล', x: getRoadCenterX(1560) + 16, z: 1560 },
  { id: 'star_fishvillage', label: 'สะพานปลาหมู่บ้านประมง', x: getRoadCenterX(2280) + 14, z: 2280 },
  { id: 'star_sunset', label: 'ปลายทางแหลมชมตะวัน อ่าวใต้', x: getRoadCenterX(3150) + 16, z: 3150 },
];

export class ScenicStarManager {
  public readonly group = new THREE.Group();
  private readonly items: Array<{ def: ScenicStarDef; mesh: THREE.Group; baseY: number }> = [];

  constructor(scene: THREE.Scene, collectedIds: string[]) {
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      emissive: 0xe6951c,
      emissiveIntensity: 1.15,
      metalness: 0.78,
      roughness: 0.22,
    });
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffeaa0,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });

    const gemGeo = new THREE.OctahedronGeometry(0.62, 0);
    const ringGeo = new THREE.RingGeometry(0.82, 0.98, 20);

    for (const def of SCENIC_STARS) {
      const g = new THREE.Group();
      const gem = new THREE.Mesh(gemGeo, starMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      g.add(gem, ring);

      const y = Math.max(getRoadElevation(def.z), getTerrainHeight(def.x, def.z)) + 1.55;
      g.position.set(def.x, y, def.z);
      g.visible = !collectedIds.includes(def.id);
      this.group.add(g);
      this.items.push({ def, mesh: g, baseY: y });
    }
    scene.add(this.group);
  }

  public update(
    elapsed: number,
    focusPos: THREE.Vector3,
    collectedIds: string[],
    onCollect: (id: string, label: string) => void
  ): void {
    for (const it of this.items) {
      if (collectedIds.includes(it.def.id)) {
        it.mesh.visible = false;
        continue;
      }
      const dx = focusPos.x - it.def.x;
      const dz = focusPos.z - it.def.z;
      const distSq = dx * dx + dz * dz;
      it.mesh.visible = distSq < 220 * 220;
      if (!it.mesh.visible) continue;

      it.mesh.rotation.y = elapsed * 2.2;
      it.mesh.position.y = it.baseY + Math.sin(elapsed * 3.2 + it.def.z) * 0.28;

      if (distSq < 5.5 * 5.5) {
        it.mesh.visible = false;
        onCollect(it.def.id, it.def.label);
      }
    }
  }
}
