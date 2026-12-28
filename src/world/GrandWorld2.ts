import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { WorldHotspot } from './OpenWorld';
import { createParkWoodenSign } from './SignFactory';
import { OWNABLE_PROPERTIES, RaceState } from '../state/gameStore';

export interface GrandWorld2Callbacks {
  onTollPass: (usedEasyPass: boolean) => void;
  onRaceUpdate: (state: RaceState | null) => void;
  onRaceFinish: (won: boolean, timeSec: number) => void;
}

function makeNeonSign(text: string, sub: string, bgHex: string, borderHex: string): THREE.Mesh {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 76);
  ctx.fillStyle = '#fde68a';
  ctx.font = '700 26px sans-serif';
  ctx.fillText(sub, 256, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 1.75, 0.16),
    new THREE.MeshStandardMaterial({
      map: tex,
      emissive: new THREE.Color(borderHex),
      emissiveMap: tex,
      emissiveIntensity: 0.75,
      roughness: 0.35,
    })
  );
}

/**
 * "ทางไกล 2.0 — The Grand Transformation" World Spectacle Module:
 *  - Pha Son Mountain Tunnel (Z=1040..1150) w/ glowing sodium ceiling lights & acoustic reverb
 *  - Grand Cable-Stayed Coastal Suspension Bridge (Z=2400..2580) w/ twin 44m A-frame pylons & night LEDs
 *  - Thai Highway Toll Plaza (Z=475) w/ animated 3D Boom Barrier Gate + Easy Pass
 *  - Thai Night Market (Z=1780) w/ colorful tents, fairy lights & street food
 *  - Highway Milestones, Concrete Power Poles, Traditional Thai Wooden Salas
 *  - Living Nature: Sea of Mist on Pha Son, Seagull Flock, Rice-Paddy Night Fireflies, Friendly Thai Soi Dogs
 *  - Dynamic Events: Roadworks Zone, Stranded Traveler Rescues, Live Mountain Touge Street Race!
 *  - Ownable Real Estate: Mountain Pine Cabin (฿8,500) & Coastal Beachfront Villa (฿15,000)
 */
export class GrandWorld2 {
  public readonly group = new THREE.Group();

  // Animated 3D Toll Boom Gate (Z = 475)
  private tollBoomPivot!: THREE.Group;
  private tollGateAngle = 0;
  private tollPaidCooldown = 0;

  // Tunnel & Bridge Night Lights
  private bridgeNightMats: THREE.MeshStandardMaterial[] = [];

  // Living Nature Animations
  private mistGroup = new THREE.Group();
  private mistPlanes: THREE.Mesh[] = [];
  private seagulls: Array<{ group: THREE.Group; leftW: THREE.Mesh; rightW: THREE.Mesh; cx: number; cz: number; r: number; y: number; phase: number }> = [];
  private fireflies!: THREE.Points;
  private dogTails: THREE.Object3D[] = [];

  // Roadworks & Stranded Travelers
  private roadworkArrowMat!: THREE.MeshBasicMaterial;
  private workerFlagPivot!: THREE.Group;
  private strandedSmoke: THREE.Points[] = [];

  // Mountain Touge Street Race Rival Car (Z = 615 -> 865!)
  private rivalCar!: THREE.Group;
  public raceActive = false;
  private raceCountdown = 0;
  private raceElapsed = 0;
  private rivalZ = 615;
  private rivalSpeed = 0;
  private readonly raceStartZ = 615;
  private readonly raceFinishZ = 865;

  constructor(scene: THREE.Scene, hotspots: WorldHotspot[]) {
    scene.add(this.group);

    this.buildTollPlaza();
    this.buildMountainTunnel();
    this.buildCoastalSuspensionBridge();
    this.buildThaiNightMarket(hotspots);
    this.buildMilestonesPolesAndSalas(hotspots);
    this.buildSeaOfMist();
    this.buildSeagullsAndFireflies();
    this.buildFriendlySoiDogs(hotspots);
    this.buildRoadworksAndStrandedEvents(hotspots);
    this.buildTougeRivalCar();
    this.buildOwnableProperties(hotspots);
  }

  public isInsideTunnel(z: number): boolean {
    return z >= 1038 && z <= 1154;
  }

  public canStartTougeRace(playerPos: THREE.Vector3): boolean {
    if (this.raceActive) return false;
    return Math.hypot(playerPos.x - this.rivalCar.position.x, playerPos.z - this.rivalCar.position.z) < 22;
  }

  public startTougeRace(): void {
    if (this.raceActive) return;
    this.raceActive = true;
    this.raceCountdown = 3.0;
    this.raceElapsed = 0;
    this.rivalZ = this.raceStartZ;
    this.rivalSpeed = 0;
  }

  private buildTollPlaza(): void {
    const z = 475;
    const cx = getRoadCenterX(z);
    const cy = getRoadElevation(z);
    const g = new THREE.Group();

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e563b, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.55 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

    // Wide overhead Highway Toll Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.4, 7.2), roofMat);
    canopy.position.set(cx, cy + 5.6, z);
    canopy.castShadow = true;
    g.add(canopy);

    // Sign facing incoming traffic
    const sign = makeNeonSign('ด่านเก็บเงินทางหลวง 104', 'EASY PASS / เงินสด ฿30', '#163d2b', '#4ade80');
    sign.position.set(cx, cy + 5.6, z - 3.65);
    sign.rotation.y = Math.PI;
    g.add(sign);

    // Side pillars & Toll Booth on East shoulder
    for (const sx of [-7.8, 7.8]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 1.6), whiteMat);
      col.position.set(cx + sx, cy + 2.7, z);
      g.add(col);
    }
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 3.2), whiteMat);
    booth.position.set(cx + 6.4, cy + 1.4, z);
    g.add(booth);

    // Animated 3D Red-White Striped Boom Gate Barrier!
    const pivot = new THREE.Group();
    pivot.position.set(cx + 5.2, cy + 1.15, z);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.14, 0.14), redMat);
    arm.position.set(-5.1, 0, 0);
    for (let i = 0; i < 6; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.16, 0.16), whiteMat);
      stripe.position.set(-1.0 - i * 1.5, 0, 0);
      pivot.add(stripe);
    }
    pivot.add(arm);
    g.add(pivot);
    this.tollBoomPivot = pivot;

    this.group.add(g);
  }

  private buildMountainTunnel(): void {
    const zStart = 1040;
    const zEnd = 1152;
    const g = new THREE.Group();

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x383d42, roughness: 0.92, side: THREE.DoubleSide });
    const portalMat = new THREE.MeshStandardMaterial({ color: 0x525860, roughness: 0.85 });
    const sodiumMat = new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: 0xffa726,
      emissiveIntensity: 3.4,
    });
    const reflectorMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Segment the vaulted concrete arch smoothly along the curved mountain highway!
    const step = 8;
    for (let z = zStart; z < zEnd; z += step) {
      const zMid = z + step * 0.5;
      const cx = getRoadCenterX(zMid);
      const cy = getRoadElevation(zMid);
      const dx = getRoadCenterX(z + step) - getRoadCenterX(z);
      const dy = getRoadElevation(z + step) - getRoadElevation(z);
      const yaw = Math.atan2(dx, step);

      const seg = new THREE.Group();
      seg.position.set(cx, cy, zMid);
      seg.rotation.y = yaw;
      seg.rotation.x = -Math.atan2(dy, step);

      // Vaulted concrete tunnel arch (open bottom, height 6.6m, radius 7.4m -> wide clearance!)
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(7.4, 7.4, step + 0.5, 14, 1, true, 0, Math.PI),
        wallMat
      );
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 0.2;
      seg.add(arch);

      // Warm glowing orange sodium ceiling lamp strip every 16m!
      if (((z - zStart) / step) % 2 === 0) {
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 2.2), sodiumMat);
        lamp.position.set(0, 6.95, 0);
        seg.add(lamp);
      }

      // Reflective yellow wall guide tabs
      for (const sx of [-6.9, 6.9]) {
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.6), reflectorMat);
        tab.position.set(sx, 1.2, 0);
        seg.add(tab);
      }
      g.add(seg);
    }

    // Concrete Entrance & Exit Portals with glowing signboards!
    for (const pz of [zStart, zEnd]) {
      const rx = getRoadCenterX(pz);
      const ry = getRoadElevation(pz);
      const facade = new THREE.Mesh(new THREE.BoxGeometry(19, 3.2, 1.4), portalMat);
      facade.position.set(rx, ry + 8.4, pz);
      g.add(facade);
      if (pz === zStart) {
        const tSign = makeNeonSign('อุโมงค์ลอดภูเขาผาสน', 'เปิดไฟหน้ารถ [L] · ยาว 115 ม.', '#1e293b', '#f59e0b');
        tSign.position.set(rx, ry + 8.4, pz - 0.85);
        tSign.rotation.y = Math.PI;
        g.add(tSign);
      }
    }

    // Warm interior PointLights (3 sparse lights -> zero FPS cost!)
    for (const lz of [1062, 1096, 1130]) {
      const pl = new THREE.PointLight(0xffb44c, 4.5, 42, 1.3);
      pl.position.set(getRoadCenterX(lz), getRoadElevation(lz) + 5.8, lz);
      g.add(pl);
    }

    this.group.add(g);
  }

  private buildCoastalSuspensionBridge(): void {
    const zStart = 2400;
    const zEnd = 2580;
    const g = new THREE.Group();

    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.65, roughness: 0.3 });
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.4,
    });
    this.bridgeNightMats.push(ledMat);

    // Two Iconic 44m Tall White A-Frame Pylons (at Z = 2445 and Z = 2535)
    for (const pz of [2445, 2535]) {
      const rx = getRoadCenterX(pz);
      const ry = getRoadElevation(pz);

      for (const sx of [-7.4, 7.4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.4, 44, 2.2), pylonMat);
        leg.position.set(rx + sx, ry + 20, pz);
        leg.rotation.z = sx > 0 ? 0.08 : -0.08;
        leg.castShadow = true;
        g.add(leg);

        // Glowing Night LED Strip running up the pylon!
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 42, 0.22), ledMat);
        strip.position.set(rx + sx * 0.92, ry + 20, pz - 1.15);
        strip.rotation.z = sx > 0 ? 0.08 : -0.08;
        g.add(strip);
      }

      // Upper & Lower Crossbeams
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 2.0, 2.0), pylonMat);
      topBeam.position.set(rx, ry + 39, pz);
      const midBeam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 1.4, 1.8), pylonMat);
      midBeam.position.set(rx, ry + 11.5, pz);
      g.add(topBeam, midBeam);

      // Fanned Diagonal Stay-Cables anchoring pylon top down to bridge deck!
      const anchorY = ry + 38.5;
      for (const side of [-1, 1]) {
        for (const offsetZ of [-42, -30, -18, 18, 30, 42]) {
          const tz = pz + offsetZ;
          const tx = getRoadCenterX(tz) + side * 6.5;
          const ty = getRoadElevation(tz) + 0.8;
          const p0 = new THREE.Vector3(rx + side * 5.8, anchorY, pz);
          const p1 = new THREE.Vector3(tx, ty, tz);
          const dir = p1.clone().sub(p0);
          const len = dir.length();
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 5), cableMat);
          cable.position.copy(p0).addScaledVector(dir, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
          g.add(cable);
        }
      }
    }

    // Bridge side railings spanning Z=2400..2580
    for (let z = zStart; z < zEnd; z += 12) {
      const rx = getRoadCenterX(z + 6);
      const ry = getRoadElevation(z + 6);
      for (const sx of [-6.4, 6.4]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.15, 12.2), pylonMat);
        rail.position.set(rx + sx, ry + 0.58, z + 6);
        g.add(rail);
      }
    }

    const bSign = makeNeonSign('สะพานแขวนข้ามอ่าวไทย', 'GRAND COASTAL BRIDGE', '#0f2940', '#38bdf8');
    bSign.position.set(getRoadCenterX(zStart - 8) - 8.5, getRoadElevation(zStart - 8) + 2.6, zStart - 8);
    bSign.rotation.y = Math.PI;
    g.add(bSign);

    this.group.add(g);
  }

  private buildThaiNightMarket(hotspots: WorldHotspot[]): void {
    const z = 1780;
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const baseX = rx - 18;
    const g = new THREE.Group();

    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.14, 44),
      new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.9 })
    );
    ground.position.set(baseX, ry + 0.05, z);
    ground.receiveShadow = true;
    g.add(ground);

    const tentColors = [0xdc2626, 0x0284c7, 0xd97706, 0x16a34a, 0x9333ea];
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.5 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xffa726,
      emissiveIntensity: 3.2,
    });
    this.bridgeNightMats.push(bulbMat);

    for (let i = 0; i < 5; i++) {
      const tz = z - 16 + i * 8;
      const tMat = new THREE.MeshStandardMaterial({ color: tentColors[i], roughness: 0.72 });
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.1, 4), tMat);
      canopy.position.set(baseX - 2, ry + 3.2, tz);
      canopy.rotation.y = Math.PI / 4;
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.85, 3.6),
        new THREE.MeshStandardMaterial({ color: 0x784f2a, roughness: 0.88 })
      );
      table.position.set(baseX + 0.4, ry + 0.45, tz);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.7, 5), poleMat);
      pole.position.set(baseX + 0.4, ry + 1.35, tz - 1.6);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), bulbMat);
      bulb.position.set(baseX + 0.8, ry + 2.75, tz);
      g.add(canopy, table, pole, bulb);
    }

    const neon = makeNeonSign('ตลาดนัดกลางคืนทางไกล', 'สตรีทฟู้ด · หมูกรอบ · ทุเรียนสด', '#3b0764', '#f472b6');
    neon.position.set(rx - 9.2, ry + 3.4, z - 19);
    neon.rotation.y = Math.PI;
    g.add(neon);

    const glow = new THREE.PointLight(0xffb74d, 4.2, 32, 1.5);
    glow.position.set(baseX, ry + 4.4, z);
    g.add(glow);

    hotspots.push({
      id: 'night_market_1780',
      type: 'market',
      position: new THREE.Vector3(baseX + 4, ry, z),
      radius: 9.0,
      label: 'เดินเที่ยวตลาดนัดกลางคืนทางไกล (ซื้อของกิน/เนื้อย่าง)',
      sublabel: 'สตรีทฟู้ดไทยแท้ เปิดรับนักเดินทางทั้งกลางวันและกลางคืน!',
    });

    this.group.add(g);
  }

  private buildMilestonesPolesAndSalas(hotspots: WorldHotspot[]): void {
    // 1. Instanced Black-White Thai Highway Milestone Posts every 250m (1 draw call!)
    const msPositions: THREE.Vector3[] = [];
    for (let z = 250; z <= 3250; z += 250) {
      const rx = getRoadCenterX(z);
      const ry = getRoadElevation(z);
      msPositions.push(new THREE.Vector3(rx + 6.9, ry + 0.42, z));
    }
    const msGeo = new THREE.BoxGeometry(0.32, 0.84, 0.22);
    const msMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.7 });
    const msInst = new THREE.InstancedMesh(msGeo, msMat, msPositions.length);
    const dummy = new THREE.Object3D();
    msPositions.forEach((p, idx) => {
      dummy.position.copy(p);
      dummy.updateMatrix();
      msInst.setMatrixAt(idx, dummy.matrix);
    });
    msInst.instanceMatrix.needsUpdate = true;
    this.group.add(msInst);

    // 2. Instanced Concrete Thai Roadside Power Poles along Valley & Coast!
    const polePos: THREE.Vector3[] = [];
    for (let z = 230; z <= 3220; z += 58) {
      if (z >= 1015 && z <= 1175) continue; // skip tunnel
      if (z >= 2390 && z <= 2595) continue; // skip suspension bridge
      const rx = getRoadCenterX(z);
      const ry = getRoadElevation(z);
      polePos.push(new THREE.Vector3(rx - 8.2, ry + 4.4, z));
    }
    const pInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.24, 8.8, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 }),
      polePos.length
    );
    polePos.forEach((p, idx) => {
      dummy.position.copy(p);
      dummy.updateMatrix();
      pInst.setMatrixAt(idx, dummy.matrix);
    });
    pInst.instanceMatrix.needsUpdate = true;
    this.group.add(pInst);

    // 3. Traditional Thai Wooden Roadside Rest Pavilions (ศาลาพักริมทาง) at Z=610 & Z=2120
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 });
    const roofTile = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.7 });
    for (const sz of [610, 2120]) {
      const rx = getRoadCenterX(sz);
      const ry = getRoadElevation(sz);
      const sx = rx + 11.2;
      const sala = new THREE.Group();
      sala.position.set(sx, ry, sz);
      const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 4.2), woodMat);
      deck.position.y = 0.25;
      for (const [px, pz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.8, 7), woodMat);
        post.position.set(px, 1.65, pz);
        sala.add(post);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 1.65, 4), roofTile);
      roof.position.y = 3.7;
      roof.rotation.y = Math.PI / 4;
      sala.add(deck, roof);
      this.group.add(sala);

      hotspots.push({
        id: `thai_sala_${sz}`,
        type: 'sala',
        position: new THREE.Vector3(sx, ry, sz),
        radius: 5.8,
        label: 'นั่งพักศาลาริมทาง (ฟื้นพลังงาน +35%)',
        sublabel: 'รับลมเย็นธรรมชาติ ฟื้นฟูความเหนื่อยล้าฟรี',
      });
    }
  }

  private buildSeaOfMist(): void {
    // Soft low-lying translucent Sea of Mist billowing below Pha Son Mountain Overlook!
    const mc = document.createElement('canvas');
    mc.width = 128;
    mc.height = 128;
    const ctx = mc.getContext('2d')!;
    const rg = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    rg.addColorStop(0, 'rgba(245, 250, 255, 0.55)');
    rg.addColorStop(0.6, 'rgba(226, 238, 248, 0.26)');
    rg.addColorStop(1, 'rgba(226, 238, 248, 0.0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(mc);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(58, 42), mat);
      m.rotation.x = -Math.PI / 2;
      const z = 815 + i * 16;
      const rx = getRoadCenterX(z);
      m.position.set(rx - 44 - (i % 3) * 18, getRoadElevation(z) - 4.5, z);
      this.mistGroup.add(m);
      this.mistPlanes.push(m);
    }
    this.group.add(this.mistGroup);
  }

  private buildSeagullsAndFireflies(): void {
    // 1. Animated Coastal Seagull Flock circling Beach & Sunset Bay!
    const wingGeo = new THREE.BoxGeometry(0.62, 0.04, 0.2);
    const bodyGeo = new THREE.BoxGeometry(0.18, 0.14, 0.45);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    const centers = [
      { cx: getRoadCenterX(1560) + 36, cz: 1560 },
      { cx: getRoadCenterX(3120) + 34, cz: 3120 },
    ];
    for (const c of centers) {
      for (let i = 0; i < 5; i++) {
        const bg = new THREE.Group();
        const body = new THREE.Mesh(bodyGeo, whiteMat);
        const lw = new THREE.Mesh(wingGeo, whiteMat);
        lw.position.set(-0.34, 0, 0);
        const rw = new THREE.Mesh(wingGeo, whiteMat);
        rw.position.set(0.34, 0, 0);
        bg.add(body, lw, rw);
        this.group.add(bg);
        this.seagulls.push({
          group: bg,
          leftW: lw,
          rightW: rw,
          cx: c.cx,
          cz: c.cz,
          r: 18 + i * 7,
          y: 13 + i * 2.4,
          phase: i * 1.25,
        });
      }
    }

    // 2. Night Rice-Paddy & Canal Golden Fireflies (1 GPU Points draw call!)
    const ffCount = 70;
    const ffPos = new Float32Array(ffCount * 3);
    const baseZ = 340;
    const baseX = getRoadCenterX(baseZ) - 34;
    for (let i = 0; i < ffCount; i++) {
      ffPos[i * 3] = baseX + (Math.random() - 0.5) * 44;
      ffPos[i * 3 + 1] = 1.2 + Math.random() * 3.8;
      ffPos[i * 3 + 2] = baseZ + (Math.random() - 0.5) * 58;
    }
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    this.fireflies = new THREE.Points(
      ffGeo,
      new THREE.PointsMaterial({ color: 0xd9f99d, size: 0.32, transparent: true, opacity: 0.85, depthWrite: false })
    );
    this.fireflies.visible = false;
    this.group.add(this.fireflies);
  }

  private buildFriendlySoiDogs(hotspots: WorldHotspot[]): void {
    const fur = new THREE.MeshStandardMaterial({ color: 0xc89658, roughness: 0.88 });
    const collar = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
    const locs = [
      { id: 'dog_minimart', name: 'เจ้าถุงทอง (น้องหมาหน้ามินิมาร์ท)', x: -8.2, z: 32 },
      { id: 'dog_gas1', name: 'เจ้าโอเลี้ยง (น้องหมาปั๊ม 104)', x: getRoadCenterX(430) + 23.5, z: 438 },
    ];
    for (const loc of locs) {
      const y = Math.max(0, getTerrainHeight(loc.x, loc.z));
      const dg = new THREE.Group();
      dg.position.set(loc.x, y, loc.z);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.64), fur);
      body.position.y = 0.34;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.26), fur);
      head.position.set(0, 0.5, 0.34);
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.1), collar);
      col.position.set(0, 0.42, 0.25);
      for (const [lx, lz] of [[-0.1, 0.2], [0.1, 0.2], [-0.1, -0.2], [0.1, -0.2]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.24, 6), fur);
        leg.position.set(lx, 0.12, lz);
        dg.add(leg);
      }
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.44, -0.32);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.28, 6), fur);
      tail.position.set(0, 0.1, -0.06);
      tail.rotation.x = -0.6;
      tailPivot.add(tail);
      dg.add(body, head, col, tailPivot);
      this.dogTails.push(tailPivot);
      this.group.add(dg);

      hotspots.push({
        id: loc.id,
        type: 'pet_dog',
        position: new THREE.Vector3(loc.x, y, loc.z),
        radius: 3.6,
        label: `ลูบหัว ${loc.name} (+15% พลังใจ)`,
        sublabel: 'น้องหมากระดิกหางดีใจสุด ๆ!',
      });
    }
  }

  private buildRoadworksAndStrandedEvents(hotspots: WorldHotspot[]): void {
    // 1. Highway Roadworks Construction Zone (Z = 1260)
    const rwZ = 1260;
    const rx = getRoadCenterX(rwZ);
    const ry = getRoadElevation(rwZ);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    for (let i = 0; i < 6; i++) {
      const cz = rwZ - 14 + i * 5.5;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), coneMat);
      cone.position.set(getRoadCenterX(cz) - 2.2, getRoadElevation(cz) + 0.36, cz);
      this.group.add(cone);
    }
    this.roadworkArrowMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const arrowBoard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 0.16), this.roadworkArrowMat);
    arrowBoard.position.set(rx - 4.4, ry + 1.8, rwZ - 18);
    this.group.add(arrowBoard);

    // Waving construction flagger
    const flagPivot = new THREE.Group();
    flagPivot.position.set(rx - 4.2, ry + 1.4, rwZ - 14);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.38, 0.04),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    flag.position.set(0.32, 0.2, 0);
    flagPivot.add(flag);
    this.workerFlagPivot = flagPivot;
    this.group.add(flagPivot);

    // 2. Two Stranded Traveler Side-Quests (Z = 1640 & Z = 2890)
    const carMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.3 });
    for (const sz of [1640, 2890]) {
      const srx = getRoadCenterX(sz);
      const sry = getRoadElevation(sz);
      const sx = srx + 6.4;
      const sg = new THREE.Group();
      sg.position.set(sx, sry, sz);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 4.1), carMat);
      body.position.y = 0.56;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 2.0), carMat);
      cab.position.set(0, 1.08, -0.2);
      // Popped open hood!
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.2), carMat);
      hood.position.set(0, 1.24, 1.35);
      hood.rotation.x = -0.68;
      sg.add(body, cab, hood);

      // Rising white radiator smoke particles
      const sp = new Float32Array(18 * 3);
      for (let i = 0; i < 18; i++) {
        sp[i * 3] = (Math.random() - 0.5) * 0.7;
        sp[i * 3 + 1] = 1.0 + Math.random() * 1.8;
        sp[i * 3 + 2] = 1.5 + (Math.random() - 0.5) * 0.6;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const smoke = new THREE.Points(
        sGeo,
        new THREE.PointsMaterial({ color: 0xe5e7eb, size: 0.48, transparent: true, opacity: 0.65, depthWrite: false })
      );
      sg.add(smoke);
      this.strandedSmoke.push(smoke);
      this.group.add(sg);

      hotspots.push({
        id: `rescue_${sz}`,
        type: 'rescue',
        position: new THREE.Vector3(sx, sry, sz),
        radius: 7.2,
        label: 'ช่วยเหลือนักท่องเที่ยวรถเสีย (+฿450)',
        sublabel: 'พ่วงแบตและเติมน้ำหม้อน้ำ รับสินน้ำใจ +80 XP!',
      });
    }
  }

  private buildTougeRivalCar(): void {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.55, roughness: 0.22 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.56, 4.4), paint);
    body.position.y = 0.54;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.48, 2.0), dark);
    cab.position.set(0, 1.02, -0.15);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.34), dark);
    wing.position.set(0, 1.15, -1.95);
    const underglow = new THREE.PointLight(0xff2e63, 3.2, 10, 1.6);
    underglow.position.set(0, 0.25, 0);
    g.add(body, cab, wing, underglow);

    const rz = this.raceStartZ;
    const rx = getRoadCenterX(rz) + 3.4;
    g.position.set(rx, getRoadElevation(rz), rz);
    this.rivalCar = g;
    this.group.add(g);

    const rSign = createParkWoodenSign('#991b1b', 'จุดท้าดวลขึ้นดอยผาสน', 'จอดเทียบแล้วบีบแตร [H] · ชนะ +฿1,200!', 3.4, 1.3);
    rSign.position.set(rx + 4.4, getRoadElevation(rz), rz - 4);
    rSign.rotation.y = Math.PI;
    this.group.add(rSign);
  }

  private buildOwnableProperties(hotspots: WorldHotspot[]): void {
    const props = [OWNABLE_PROPERTIES.mountain_cabin, OWNABLE_PROPERTIES.beach_villa];
    for (const p of props) {
      const rx = getRoadCenterX(p.z);
      const wx = rx + (p.id === 'mountain_cabin' ? -22 : 24);
      const wy = Math.max(0.2, getTerrainHeight(wx, p.z));
      const g = new THREE.Group();
      g.position.set(wx, wy, p.z);

      const wallMat = new THREE.MeshStandardMaterial({
        color: p.id === 'mountain_cabin' ? 0x6f4b2c : 0xf4efe6,
        roughness: 0.78,
      });
      const roofMat = new THREE.MeshStandardMaterial({
        color: p.id === 'mountain_cabin' ? 0x2f4832 : 0x1d687d,
        roughness: 0.65,
      });
      const house = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 6.8), wallMat);
      house.position.y = 2.1;
      house.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 2.6, 4), roofMat);
      roof.position.y = 5.5;
      roof.rotation.y = Math.PI / 4;
      const porchLight = new THREE.PointLight(0xffd27d, 3.6, 20, 1.5);
      porchLight.position.set(0, 3.2, 4.2);
      g.add(house, roof, porchLight);

      const sign = createParkWoodenSign(
        p.id === 'mountain_cabin' ? '#2c4c34' : '#185a6e',
        p.name,
        `ซื้อเป็นเจ้าของ ฿${p.price.toLocaleString()} · พักฟรี/วาร์ปได้!`,
        3.6,
        1.35
      );
      sign.position.set(p.id === 'mountain_cabin' ? 6.2 : -6.2, 0.1, 0);
      g.add(sign);
      this.group.add(g);

      hotspots.push({
        id: `prop_${p.id}`,
        type: 'property',
        propertyId: p.id,
        position: new THREE.Vector3(wx, wy, p.z),
        radius: 9.5,
        label: `บ้านพักส่วนตัว: ${p.name} (฿${p.price.toLocaleString()})`,
        sublabel: p.desc,
      });
    }
  }

  public update(
    dt: number,
    elapsed: number,
    focusPos: THREE.Vector3,
    isNight: boolean,
    timeHours: number,
    weather: string,
    hasEasyPass: boolean,
    cb: GrandWorld2Callbacks
  ): void {
    // 1. Animated 3D Toll Boom Barrier Gate at Z = 475
    if (this.tollPaidCooldown > 0) this.tollPaidCooldown = Math.max(0, this.tollPaidCooldown - dt);
    const distToll = Math.abs(focusPos.z - 475);
    const wantOpen = distToll < 18 && Math.abs(focusPos.x - getRoadCenterX(475)) < 11;
    if (wantOpen && this.tollPaidCooldown <= 0) {
      this.tollPaidCooldown = 25;
      cb.onTollPass(hasEasyPass);
    }
    const targetGateAngle = wantOpen || this.tollPaidCooldown > 21 ? -1.42 : 0;
    this.tollGateAngle = THREE.MathUtils.lerp(this.tollGateAngle, targetGateAngle, Math.min(1, dt * 6.5));
    this.tollBoomPivot.rotation.z = this.tollGateAngle;

    // 2. Suspension Bridge & Night Market Night LED Glow
    for (const m of this.bridgeNightMats) {
      m.emissiveIntensity = isNight ? 3.2 : 0.35;
    }

    // 3. Morning Sea of Mist on Pha Son
    const showMist = weather === 'mist' || (timeHours >= 5.0 && timeHours <= 9.5);
    this.mistGroup.visible = showMist && Math.abs(focusPos.z - 890) < 340;
    if (this.mistGroup.visible) {
      for (let i = 0; i < this.mistPlanes.length; i++) {
        this.mistPlanes[i].position.x += Math.sin(elapsed * 0.4 + i) * 0.015;
      }
    }

    // 4. Coastal Seagulls & Night Fireflies & Wagging Dog Tails
    for (const b of this.seagulls) {
      const a = elapsed * 0.55 + b.phase;
      b.group.position.set(b.cx + Math.cos(a) * b.r, b.y + Math.sin(elapsed * 1.4 + b.phase) * 0.8, b.cz + Math.sin(a) * b.r);
      b.group.rotation.y = -a;
      const flap = Math.sin(elapsed * 8.5 + b.phase) * 0.48;
      b.leftW.rotation.z = flap;
      b.rightW.rotation.z = -flap;
    }
    this.fireflies.visible = isNight && Math.abs(focusPos.z - 340) < 160;
    if (this.fireflies.visible) {
      this.fireflies.position.y = Math.sin(elapsed * 2.2) * 0.35;
    }
    for (let i = 0; i < this.dogTails.length; i++) {
      this.dogTails[i].rotation.z = Math.sin(elapsed * 11 + i) * 0.55;
    }

    // 5. Roadworks Flashing Arrow + Waving Flagger + Stranded Smoke
    this.roadworkArrowMat.color.setHex(Math.floor(elapsed * 3.5) % 2 === 0 ? 0xf59e0b : 0x451a03);
    this.workerFlagPivot.rotation.z = Math.sin(elapsed * 5.2) * 0.55;
    for (const sm of this.strandedSmoke) {
      sm.position.y = (elapsed * 0.65) % 0.9;
    }

    // 6. Live Mountain Touge Street Race AI!
    if (this.raceActive) {
      if (this.raceCountdown > 0) {
        this.raceCountdown = Math.max(0, this.raceCountdown - dt);
      } else {
        this.raceElapsed += dt;
        // Competitive mountain climb pace (~27 m/s = ~97 km/h)
        const targetSpd = 26.5 + Math.sin(elapsed * 1.2) * 3.2;
        this.rivalSpeed = THREE.MathUtils.lerp(this.rivalSpeed, targetSpd, Math.min(1, dt * 1.6));
        this.rivalZ += this.rivalSpeed * dt;
        const rvx = getRoadCenterX(this.rivalZ) + 2.5;
        const rvy = getRoadElevation(this.rivalZ);
        this.rivalCar.position.set(rvx, rvy, this.rivalZ);

        if (focusPos.z >= this.raceFinishZ) {
          this.raceActive = false;
          cb.onRaceFinish(true, this.raceElapsed);
          cb.onRaceUpdate(null);
          this.rivalZ = this.raceStartZ;
          this.rivalCar.position.set(getRoadCenterX(this.raceStartZ) + 3.4, getRoadElevation(this.raceStartZ), this.raceStartZ);
          return;
        } else if (this.rivalZ >= this.raceFinishZ) {
          this.raceActive = false;
          cb.onRaceFinish(false, this.raceElapsed);
          cb.onRaceUpdate(null);
          this.rivalZ = this.raceStartZ;
          this.rivalCar.position.set(getRoadCenterX(this.raceStartZ) + 3.4, getRoadElevation(this.raceStartZ), this.raceStartZ);
          return;
        }
      }
      cb.onRaceUpdate({
        active: true,
        countdown: Math.ceil(this.raceCountdown),
        elapsedSec: this.raceElapsed,
        targetZ: this.raceFinishZ,
        rivalZ: this.rivalZ,
        playerZ: focusPos.z,
      });
    }
  }
}
