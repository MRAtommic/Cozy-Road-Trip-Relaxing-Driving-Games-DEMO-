import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { WorldHotspot } from './OpenWorld';
import { createParkWoodenSign, createRealisticTrafficCone, createRoadBarrier } from './SignFactory';
import { displaceRockGeometry } from '../graphics/Noise';
import { loadModelTemplate } from './ModelLibrary';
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
  private roadworkStrobeMat!: THREE.MeshStandardMaterial;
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
    const dx = getRoadCenterX(z + 2) - getRoadCenterX(z - 2);
    const yaw = Math.atan2(dx, 4);
    const g = new THREE.Group();
    g.position.set(cx, cy, z);
    g.rotation.y = yaw;

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e563b, roughness: 0.42 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.55 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });

    // Wide overhead Highway Toll Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(17.5, 1.4, 7.2), roofMat);
    canopy.position.set(0, 5.6, 0);
    canopy.castShadow = true;
    g.add(canopy);

    // Sign facing incoming traffic
    const sign = makeNeonSign('ด่านเก็บเงินทางหลวง 104', 'EASY PASS / เงินสด ฿30', '#163d2b', '#4ade80');
    sign.position.set(0, 5.6, -3.65);
    sign.rotation.y = Math.PI;
    g.add(sign);

    // Side pillars & Toll Booth on East shoulder
    for (const sx of [-7.8, 7.8]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 5.4, 1.6), whiteMat);
      col.position.set(sx, 2.7, 0);
      g.add(col);
    }
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.8, 3.2), whiteMat);
    booth.position.set(6.4, 1.4, 0);
    g.add(booth);

    // Animated 3D Red-White Striped Boom Gate Barrier!
    const pivot = new THREE.Group();
    pivot.position.set(5.2, 1.15, 0);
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

    // High-Res 512x512 Realistic Cast-Concrete Tunnel Lining + Lower Ceramic Tiles + Bump Map!
    const tc = document.createElement('canvas');
    tc.width = 512;
    tc.height = 512;
    const tctx = tc.getContext('2d')!;
    tctx.fillStyle = '#52585e';
    tctx.fillRect(0, 0, 512, 512);

    // Subtle weathered concrete formwork grain & exhaust darkening near crown center
    const grad = tctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#6a7076');
    grad.addColorStop(0.5, '#3b4046');
    grad.addColorStop(1, '#6a7076');
    tctx.fillStyle = grad;
    tctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4200; i++) {
      const shade = 64 + ((i * 37) % 54);
      tctx.fillStyle = `rgba(${shade},${shade},${shade + 3},0.28)`;
      tctx.fillRect((i * 83) % 512, (i * 149) % 512, 3, 2);
    }

    // Cast-in-place concrete panel expansion seams + formwork tie-bolt dimples
    tctx.strokeStyle = 'rgba(22, 26, 30, 0.55)';
    tctx.lineWidth = 3;
    for (let y = 0; y < 512; y += 64) {
      tctx.beginPath();
      tctx.moveTo(0, y);
      tctx.lineTo(512, y);
      tctx.stroke();
    }
    for (let x = 0; x < 512; x += 128) {
      tctx.beginPath();
      tctx.moveTo(x, 0);
      tctx.lineTo(x, 512);
      tctx.stroke();
      for (let y = 32; y < 512; y += 64) {
        tctx.fillStyle = 'rgba(18, 20, 24, 0.5)';
        tctx.beginPath();
        tctx.arc(x + 22, y, 3, 0, Math.PI * 2);
        tctx.arc(x + 106, y, 3, 0, Math.PI * 2);
        tctx.fill();
      }
    }

    // Lower glossy off-white safety tiled dado along both tunnel walls + amber reflective safety stripe!
    tctx.fillStyle = '#d6dce2';
    tctx.fillRect(0, 0, 512, 78);
    tctx.fillRect(0, 434, 512, 78);
    tctx.strokeStyle = 'rgba(120, 130, 140, 0.45)';
    tctx.lineWidth = 1.5;
    for (let x = 0; x < 512; x += 32) {
      tctx.beginPath();
      tctx.moveTo(x, 0);
      tctx.lineTo(x, 78);
      tctx.moveTo(x, 434);
      tctx.lineTo(x, 512);
      tctx.stroke();
    }
    tctx.fillStyle = '#f59e0b';
    tctx.fillRect(0, 74, 512, 8);
    tctx.fillRect(0, 430, 512, 8);

    const liningTex = new THREE.CanvasTexture(tc);
    liningTex.colorSpace = THREE.SRGBColorSpace;
    liningTex.wrapS = liningTex.wrapT = THREE.RepeatWrapping;
    liningTex.repeat.set(2, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: liningTex,
      bumpMap: liningTex,
      bumpScale: 0.06,
      roughness: 0.82,
      side: THREE.DoubleSide,
    });
    const heavyConcreteMat = new THREE.MeshStandardMaterial({
      map: liningTex,
      color: 0x8b929a,
      roughness: 0.88,
    });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x353b42, roughness: 0.86 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const fanSteelMat = new THREE.MeshStandardMaterial({ color: 0x1f252c, metalness: 0.7, roughness: 0.35 });
    const sodiumMat = new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: 0xffa726,
      emissiveIntensity: 3.6,
    });
    const exitSignMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const reflectorMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Clean, Pure Reinforced-Concrete Vaulted Tunnel (ZERO dirt mounds or trees poking inside!)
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

      // Inner cast-concrete + tiled tunnel lining
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(7.5, 7.5, step + 0.55, 18, 1, true, 0, Math.PI),
        wallMat
      );
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 0.05;
      seg.add(arch);

      // Clean solid outer concrete structural casing (concentric outside arch -> zero interior intrusion!)
      const outerCasing = new THREE.Mesh(
        new THREE.CylinderGeometry(8.15, 8.25, step + 0.55, 16, 1, true, 0, Math.PI),
        heavyConcreteMat
      );
      outerCasing.rotation.z = Math.PI / 2;
      outerCasing.rotation.y = Math.PI / 2;
      outerCasing.position.y = 0.05;
      seg.add(outerCasing);

      // Heavy curved structural concrete rib arch every 8m
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(7.35, 0.22, 6, 18, Math.PI),
        ribMat
      );
      rib.position.set(0, 0.05, -step * 0.45);
      seg.add(rib);

      // Raised concrete side maintenance walkways + amber reflectors
      for (const sx of [-6.35, 6.35]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, step + 0.3), heavyConcreteMat);
        curb.position.set(sx, 0.26, 0);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.55), reflectorMat);
        tab.position.set(sx > 0 ? 5.75 : -5.75, 0.72, 0);
        seg.add(curb, tab);
      }

      const idx = Math.round((z - zStart) / step);
      if (idx % 2 === 0) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 2.6), ribMat);
        housing.position.set(0, 7.12, 0);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 2.3), sodiumMat);
        lamp.position.set(0, 7.02, 0);
        seg.add(housing, lamp);
      } else if (idx % 4 === 1) {
        for (const fx of [-2.1, 2.1]) {
          const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.75, 10), fanSteelMat);
          fan.rotation.x = Math.PI / 2;
          fan.position.set(fx, 6.25, 0);
          seg.add(fan);
        }
        const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.85), exitSignMat);
        exitSign.position.set(-6.95, 2.35, 0);
        seg.add(exitSign);
      }
      g.add(seg);
    }

    // Clean Reinforced-Concrete Entrance & Exit Portals w/ Yellow Hazard Strips!
    for (const pz of [zStart, zEnd]) {
      const rx = getRoadCenterX(pz);
      const ry = getRoadElevation(pz);
      const dx = getRoadCenterX(pz + 2) - getRoadCenterX(pz - 2);
      const yaw = Math.atan2(dx, 4);
      const pGroup = new THREE.Group();
      pGroup.position.set(rx, ry, pz);
      pGroup.rotation.y = yaw;

      const crown = new THREE.Mesh(new THREE.BoxGeometry(19.6, 3.2, 2.2), heavyConcreteMat);
      crown.position.set(0, 8.6, 0);
      crown.castShadow = true;
      pGroup.add(crown);

      for (const sx of [-8.3, 8.3]) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(2.8, 10.2, 2.4), heavyConcreteMat);
        buttress.position.set(sx, 5.0, 0);
        buttress.castShadow = true;
        const haz = new THREE.Mesh(new THREE.BoxGeometry(0.48, 4.4, 0.16), hazardMat);
        haz.position.set(sx > 0 ? 7.0 : -7.0, 2.4, pz === zStart ? -1.25 : 1.25);
        pGroup.add(buttress, haz);
      }

      if (pz === zStart) {
        const tSign = makeNeonSign('อุโมงค์คอนกรีตผาสน', 'เปิดไฟหน้ารถ [L] · ความยาว 115 ม.', '#1e293b', '#f59e0b');
        tSign.position.set(0, 8.65, -1.22);
        tSign.rotation.y = Math.PI;
        pGroup.add(tSign);
      }
      g.add(pGroup);
    }

    for (const lz of [1062, 1096, 1130]) {
      const pl = new THREE.PointLight(0xffb44c, 5.0, 44, 1.3);
      pl.position.set(getRoadCenterX(lz), getRoadElevation(lz) + 5.8, lz);
      g.add(pl);
    }

    this.group.add(g);
  }

  private buildCoastalSuspensionBridge(): void {
    const zStart = 2400;
    const zEnd = 2580;
    const g = new THREE.Group();

    const pylonMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.38 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xbfc6cc, roughness: 0.78 });
    const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xd8dee4, metalness: 0.65, roughness: 0.32 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xe6eef6, metalness: 0.72, roughness: 0.25 });
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.4,
    });
    const lampGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xffb74d,
      emissiveIntensity: 2.2,
    });
    this.bridgeNightMats.push(ledMat, lampGlowMat);

    // Helper: exact curve-aligned road frame at any Z (tangent yaw + true perpendicular normal!)
    const getFrame = (z: number) => {
      const cx = getRoadCenterX(z);
      const cy = getRoadElevation(z);
      const dx = getRoadCenterX(z + 2) - getRoadCenterX(z - 2);
      const dy = getRoadElevation(z + 2) - getRoadElevation(z - 2);
      const dz = 4;
      const horizLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);
      const pitch = -Math.atan2(dy, horizLen);
      // Right-hand perpendicular vector on XZ plane (unit length!)
      const perpX = dz / horizLen;
      const perpZ = -dx / horizLen;
      return { cx, cy, yaw, pitch, perpX, perpZ };
    };

    // 1. Continuous Curve-Aligned Concrete Bridge Girder Deck + Raised Curbs + Double Steel Railings + Streetlamps!
    const segStep = 6;
    for (let z = zStart; z < zEnd; z += segStep) {
      const zMid = z + segStep * 0.5;
      const f = getFrame(zMid);
      const x0 = getRoadCenterX(z);
      const x1 = getRoadCenterX(z + segStep);
      const segLen = Math.hypot(x1 - x0, segStep) + 0.35;

      const seg = new THREE.Group();
      seg.position.set(f.cx, f.cy, zMid);
      seg.rotation.order = 'YXZ';
      seg.rotation.y = f.yaw;
      seg.rotation.x = f.pitch;

      // Solid concrete box-girder underside & outer structural parapet fascia
      const deckGirder = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.9, segLen), concreteMat);
      deckGirder.position.y = -0.48;
      seg.add(deckGirder);

      for (const side of [-1, 1]) {
        const edgeX = side * 6.55;
        // Concrete curb wall along outer edge
        const curb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, segLen), pylonMat);
        curb.position.set(edgeX, 0.25, 0);
        // Double sleek stainless guardrails on top of curb
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, segLen), railSteelMat);
        topRail.position.set(edgeX, 1.12, 0);
        const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, segLen), railSteelMat);
        midRail.position.set(edgeX, 0.82, 0);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.14), railSteelMat);
        post.position.set(edgeX, 0.82, 0);
        seg.add(curb, topRail, midRail, post);
      }

      // Bridge architectural lamp posts every 24m
      if (((z - zStart) / segStep) % 4 === 0) {
        for (const side of [-1, 1]) {
          const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.6, 6), railSteelMat);
          lp.position.set(side * 6.8, 2.5, 0);
          const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.1), railSteelMat);
          arm.position.set(side * 6.25, 4.75, 0);
          const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.22), lampGlowMat);
          bulb.position.set(side * 5.85, 4.68, 0);
          seg.add(lp, arm, bulb);
        }
      }

      g.add(seg);
    }

    // 2. Two Towering Curve-Aligned White A-Frame Pylons (at Z = 2445 and Z = 2535) + Tiered Stay-Cables!
    for (const pz of [2445, 2535]) {
      const f = getFrame(pz);
      const pylonGroup = new THREE.Group();
      pylonGroup.position.set(f.cx, f.cy, pz);
      pylonGroup.rotation.y = f.yaw;

      // Grounded concrete foundation piers extending down into terrain/bay
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 16, 4.2), concreteMat);
        pier.position.set(side * 7.8, -8.0, 0);
        pylonGroup.add(pier);

        // Tall inclined white A-frame tower leg strictly OUTSIDE road deck (±7.7m base -> ±5.9m top!)
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.45, 40, 2.2), pylonMat);
        leg.position.set(side * 6.8, 19.5, 0);
        leg.rotation.z = side * 0.046;
        leg.castShadow = true;
        pylonGroup.add(leg);

        // Glowing Night LED Accent Strip running cleanly up outer pylon face
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.22, 37, 0.24), ledMat);
        strip.position.set(side * 6.8, 19.5, -1.16);
        strip.rotation.z = side * 0.046;
        pylonGroup.add(strip);
      }

      // Upper & Lower Portal Crossbeams framing clean overhead highway clearance!
      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.0, 2.1, 2.1), pylonMat);
      topBeam.position.set(0, 38.2, 0);
      const midBeam = new THREE.Mesh(new THREE.BoxGeometry(15.0, 1.5, 1.9), pylonMat);
      midBeam.position.set(0, 11.2, 0);
      pylonGroup.add(topBeam, midBeam);

      g.add(pylonGroup);
      pylonGroup.updateMatrixWorld(true);

      // True Rama-VIII-Style Tiered Fanned Stay-Cables: strictly pylon outer mast -> exact curved bridge curb edge!
      const cableOffsets = [14, 22, 30, 38];
      for (const side of [-1, 1]) {
        for (const dirSign of [-1, 1]) {
          cableOffsets.forEach((off, tierIdx) => {
            const tz = pz + dirSign * off;
            const tf = getFrame(tz);
            // Anchor higher up the pylon mast for longer outer cables (authentic harp/fan geometry!)
            const mastY = 23.5 + tierIdx * 4.4;
            const mastX = side * (6.7 - (mastY - 19.5) * 0.046);
            const p0 = new THREE.Vector3(mastX, mastY, 0).applyMatrix4(pylonGroup.matrixWorld);
            // Exact outer bridge curb anchor point along road's TRUE perpendicular normal!
            const p1 = new THREE.Vector3(
              tf.cx + side * 6.55 * tf.perpX,
              tf.cy + 0.55,
              tz + side * 6.55 * tf.perpZ
            );
            const delta = p1.clone().sub(p0);
            const len = delta.length();
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, len, 6), cableMat);
            cable.position.copy(p0).addScaledVector(delta, 0.5);
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
            g.add(cable);
          });
        }
      }
    }

    // Bridge entrance welcome sign on grounded twin steel gantry posts + concrete footings (ZERO floating!)
    const fEnt = getFrame(zStart - 8);
    const bSignGroup = new THREE.Group();
    bSignGroup.position.set(
      fEnt.cx - 9.2 * fEnt.perpX,
      fEnt.cy,
      zStart - 8 - 9.2 * fEnt.perpZ
    );
    bSignGroup.rotation.y = fEnt.yaw + Math.PI;
    const bPostMat = new THREE.MeshStandardMaterial({ color: 0x3b4450, metalness: 0.72, roughness: 0.36 });
    const bFootMat = new THREE.MeshStandardMaterial({ color: 0x8d8b84, roughness: 0.92 });
    for (const sx of [-2.05, 2.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.9, 10), bPostMat);
      post.position.set(sx, 0.95, -0.15); // embedded -1.5m into coastal embankment!
      post.castShadow = true;
      const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.55, 8), bFootMat);
      footing.position.set(sx, 0.05, -0.15);
      footing.receiveShadow = true;
      bSignGroup.add(post, footing);
    }
    const bBrace = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 0.14), bPostMat);
    bBrace.position.set(0, 2.8, -0.15);
    bBrace.castShadow = true;
    const bSign = makeNeonSign('สะพานแขวนข้ามอ่าวไทย', 'GRAND COASTAL BRIDGE', '#0f2940', '#38bdf8');
    bSign.position.set(0, 2.8, 0);
    bSign.castShadow = true;
    bSignGroup.add(bBrace, bSign);
    g.add(bSignGroup);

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

    // Grounded Twin-Column Steel Night Market Entrance Arch supporting the Neon Sign (ZERO floating!)
    const nmArch = new THREE.Group();
    nmArch.position.set(rx - 9.2, ry, z - 19);
    nmArch.rotation.y = Math.PI;
    const nmSteel = new THREE.MeshStandardMaterial({ color: 0x362447, metalness: 0.62, roughness: 0.4 });
    const nmBaseMat = new THREE.MeshStandardMaterial({ color: 0x7e7a72, roughness: 0.92 });
    for (const sx of [-2.45, 2.45]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.6, 0.24), nmSteel);
      col.position.set(sx, 1.4, -0.14); // embedded -1.4m into ground!
      col.castShadow = true;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.5, 0.56), nmBaseMat);
      plinth.position.set(sx, 0.08, -0.14);
      plinth.receiveShadow = true;
      const topOrb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bulbMat);
      topOrb.position.set(sx, 4.35, -0.14);
      nmArch.add(col, plinth, topOrb);
    }
    const nmBeam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 0.18), nmSteel);
    nmBeam.position.set(0, 3.4, -0.14);
    nmBeam.castShadow = true;
    const neon = makeNeonSign('ตลาดนัดกลางคืนทางไกล', 'สตรีทฟู้ด · หมูกรอบ · ทุเรียนสด', '#3b0764', '#f472b6');
    neon.position.set(0, 3.4, 0);
    neon.castShadow = true;
    nmArch.add(nmBeam, neon);
    g.add(nmArch);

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

  /**
   * Generates a crisp transparent Racing Number Roundel & Side Stripe Decal CanvasTexture
   * applied cleanly on dedicated flush door planes (ZERO UV-stretched box texturing!).
   */
  private makeDoorDecalTex(accentHex: string, numText: string, subtitle: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 192);

    // Dynamic twin angled motorsport livery speed stripes
    ctx.fillStyle = accentHex;
    ctx.beginPath();
    ctx.moveTo(16, 108);
    ctx.lineTo(486, 84);
    ctx.lineTo(498, 104);
    ctx.lineTo(28, 128);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.beginPath();
    ctx.moveTo(22, 134);
    ctx.lineTo(490, 110);
    ctx.lineTo(494, 118);
    ctx.lineTo(26, 142);
    ctx.closePath();
    ctx.fill();

    // Crisp white motorsport number roundel
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(245, 96, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.font = '900 54px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numText, 245, 98);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(subtitle, 322, 74);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Clones the real sculpted Blender GLB sedan (`touring_sedan.glb`) and applies authentic
   * automotive MeshPhysicalMaterial clearcoat paint, metallic alloy rims, tinted glass & shadows!
   */
  private attachSculptedSedanGLB(
    parent: THREE.Group,
    paintHex: number,
    rimHex: number,
    isRacer: boolean
  ): void {
    const clearcoatPaint = new THREE.MeshPhysicalMaterial({
      color: paintHex,
      metalness: isRacer ? 0.62 : 0.45,
      roughness: isRacer ? 0.18 : 0.26,
      clearcoat: 1.0,
      clearcoatRoughness: isRacer ? 0.06 : 0.12,
    });
    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x16191f,
      metalness: 0.25,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f1a24,
      roughness: 0.06,
      metalness: 0.25,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.72,
    });
    const alloyRimMat = new THREE.MeshStandardMaterial({
      color: rimHex,
      metalness: 0.88,
      roughness: 0.2,
    });
    const hlMat = new THREE.MeshStandardMaterial({
      color: isRacer ? 0xe0f2fe : 0xfff3c4,
      emissive: isRacer ? 0x7dd3fc : 0xffe49c,
      emissiveIntensity: isRacer ? 3.2 : 1.4,
    });
    const tlMat = new THREE.MeshStandardMaterial({
      color: isRacer ? 0xff1e2d : 0xff8c00,
      emissive: isRacer ? 0xff1122 : 0xff7b00,
      emissiveIntensity: 3.0,
    });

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

        if (n.startsWith('Glass_') || mName.includes('Glass')) {
          obj.material = glassMat;
        } else if (n.startsWith('Light_Head')) {
          obj.material = hlMat;
        } else if (n.startsWith('Light_Tail')) {
          obj.material = tlMat;
        } else if (n.includes('Rim') || mName.includes('Rim')) {
          obj.material = alloyRimMat;
        } else if (isRacer && (n.includes('Hood') || n.includes('Roof'))) {
          obj.material = carbonMat;
        } else if (mName.startsWith('CarPaint') || n.startsWith('Chassis_') || n.startsWith('Body_')) {
          obj.material = clearcoatPaint;
        }
      });
      parent.add(car);
    });
  }

  /**
   * Generates synchronized Layered PBR Maps (Albedo + High-Relief Bump + Roughness)
   * for a genuinely damaged Thai highway asphalt repair patch:
   *  - Feathered weathered asphalt edges with dark branching alligator cracks
   *  - White/yellow Thai highway saw-cut chalk spray markings
   *  - Recessed crushed limestone gravel + reddish-brown laterite sub-base dirt pit
   *  - Wet muddy rainwater puddles (low roughness -> realistic sunlight reflections!)
   */
  private createDamagedRoadPBRMaps(): {
    map: THREE.CanvasTexture;
    bumpMap: THREE.CanvasTexture;
    roughnessMap: THREE.CanvasTexture;
  } {
    const W = 512;
    const H = 512;
    const cMap = document.createElement('canvas');
    cMap.width = W;
    cMap.height = H;
    const ctx = cMap.getContext('2d')!;

    const cBump = document.createElement('canvas');
    cBump.width = W;
    cBump.height = H;
    const bCtx = cBump.getContext('2d')!;

    const cRough = document.createElement('canvas');
    cRough.width = W;
    cRough.height = H;
    const rCtx = cRough.getContext('2d')!;

    // Seeded pseudo-random for deterministic layered stone/crack detail
    let seed = 1042026;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    // Base bump (mid-high asphalt) & base roughness (matte dry asphalt)
    bCtx.fillStyle = '#b4b4b4';
    bCtx.fillRect(0, 0, W, H);
    rCtx.fillStyle = '#d8d8d8';
    rCtx.fillRect(0, 0, W, H);

    // Layer 1: Weathered damaged outer asphalt apron with soft organic alpha fade at edges
    ctx.clearRect(0, 0, W, H);
    const outerGrad = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.24, W * 0.5, H * 0.5, W * 0.5);
    outerGrad.addColorStop(0, 'rgba(46, 48, 52, 0.98)');
    outerGrad.addColorStop(0.72, 'rgba(54, 56, 60, 0.92)');
    outerGrad.addColorStop(0.92, 'rgba(60, 62, 66, 0.45)');
    outerGrad.addColorStop(1, 'rgba(60, 62, 66, 0.0)');
    ctx.fillStyle = outerGrad;
    ctx.fillRect(0, 0, W, H);

    // Asphalt mineral speckle + tire grime streaks
    for (let i = 0; i < 4200; i++) {
      const x = rand() * W;
      const y = rand() * H;
      const dx = (x - W * 0.5) / (W * 0.48);
      const dy = (y - H * 0.5) / (H * 0.48);
      if (dx * dx + dy * dy > 0.95) continue;
      const v = 35 + Math.floor(rand() * 55);
      ctx.fillStyle = `rgba(${v},${v},${v + 2},0.45)`;
      ctx.fillRect(x, y, 2, 2);
      const bv = 140 + Math.floor(rand() * 55);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, y, 2, 2);
    }

    // Layer 2: White/Yellow Thai Highway Saw-Cut Utility Chalk Box around the excavation pit
    ctx.save();
    ctx.strokeStyle = 'rgba(248, 224, 96, 0.82)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.strokeRect(72, 62, 368, 388);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(248, 224, 96, 0.72)';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('ซ่อมผิวทาง · CUT', 90, 50);
    ctx.restore();

    // Layer 3: Deep Branching Alligator Cracks radiating outward from the broken patch!
    const drawCrack = (x0: number, y0: number, angle: number, steps: number, width: number) => {
      let cx = x0;
      let cy = y0;
      let ang = angle;
      for (let s = 0; s < steps; s++) {
        const len = 10 + rand() * 16;
        ang += (rand() - 0.5) * 0.65;
        const nx = cx + Math.cos(ang) * len;
        const ny = cy + Math.sin(ang) * len;

        // Dark recessed crack shadow + subtle bright fractured edge
        ctx.strokeStyle = 'rgba(14, 15, 18, 0.92)';
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(nx, ny);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(130, 134, 140, 0.35)';
        ctx.lineWidth = Math.max(1, width * 0.45);
        ctx.beginPath();
        ctx.moveTo(cx + 1.5, cy + 1.5);
        ctx.lineTo(nx + 1.5, ny + 1.5);
        ctx.stroke();

        bCtx.strokeStyle = '#181818';
        bCtx.lineWidth = width + 1.5;
        bCtx.beginPath();
        bCtx.moveTo(cx, cy);
        bCtx.lineTo(nx, ny);
        bCtx.stroke();

        if (s > 1 && rand() > 0.68 && width > 1.4) {
          drawCrack(nx, ny, ang + (rand() > 0.5 ? 0.65 : -0.65), Math.max(2, steps - s - 1), width * 0.65);
        }
        cx = nx;
        cy = ny;
      }
    };

    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2 + (rand() - 0.5) * 0.2;
      drawCrack(W * 0.5 + Math.cos(a) * 115, H * 0.5 + Math.sin(a) * 145, a, 5 + Math.floor(rand() * 4), 2.4 + rand() * 1.8);
    }

    // Layer 4: Jagged Torn Asphalt Excavation Pit (Crushed Limestone Sub-base + Thai Red-Brown Laterite Soil)
    const pitPts: Array<[number, number]> = [];
    const segs = 28;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rxP = 132 + (rand() - 0.5) * 44;
      const ryP = 164 + (rand() - 0.5) * 46;
      pitPts.push([W * 0.5 + Math.cos(a) * rxP, H * 0.5 + Math.sin(a) * ryP]);
    }
    const tracePit = (target: CanvasRenderingContext2D, ox = 0, oy = 0) => {
      target.beginPath();
      pitPts.forEach(([px, py], idx) => {
        if (idx === 0) target.moveTo(px + ox, py + oy);
        else target.lineTo(px + ox, py + oy);
      });
      target.closePath();
    };

    // Thick fractured dark asphalt drop-shadow lip around the pit rim
    ctx.save();
    tracePit(ctx, 4, 5);
    ctx.fillStyle = '#181a1d';
    ctx.fill();
    tracePit(ctx, 0, 0);
    const pitGrad = ctx.createRadialGradient(W * 0.48, H * 0.46, 18, W * 0.5, H * 0.5, 195);
    pitGrad.addColorStop(0, '#7c5c3e'); // exposed reddish-brown Thai laterite soil core
    pitGrad.addColorStop(0.52, '#8b7355'); // dusty sub-base earth
    pitGrad.addColorStop(0.84, '#6b6760'); // crushed grey limestone gravel border
    pitGrad.addColorStop(1, '#3a3836'); // deep recessed asphalt edge shadow
    ctx.fillStyle = pitGrad;
    ctx.fill();

    // Jagged broken asphalt rim highlight
    ctx.strokeStyle = '#9aa0a6';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Recessed bump depression for the excavation pit
    tracePit(bCtx, 0, 0);
    bCtx.fillStyle = '#484848';
    bCtx.fill();
    bCtx.strokeStyle = '#ececec';
    bCtx.lineWidth = 7;
    bCtx.stroke();

    // High roughness inside dry gravel/dirt pit
    tracePit(rCtx, 0, 0);
    rCtx.fillStyle = '#f5f5f5';
    rCtx.fill();

    // Clip to pit interior to stamp thousands of layered crushed aggregate stones, dirt clods & broken asphalt chips!
    tracePit(ctx, 0, 0);
    ctx.clip();
    for (let i = 0; i < 3600; i++) {
      const gx = 80 + rand() * 352;
      const gy = 55 + rand() * 402;
      const r = 1.5 + rand() * 5.2;
      const pick = rand();
      if (pick < 0.42) {
        ctx.fillStyle = `rgba(138, 134, 126, ${0.55 + rand() * 0.35})`; // crushed limestone
      } else if (pick < 0.72) {
        ctx.fillStyle = `rgba(122, 78, 46, ${0.5 + rand() * 0.35})`; // Thai laterite pebbles
      } else if (pick < 0.9) {
        ctx.fillStyle = `rgba(52, 54, 58, ${0.65 + rand() * 0.3})`; // broken blacktop rubble
      } else {
        ctx.fillStyle = `rgba(182, 174, 158, ${0.5 + rand() * 0.3})`; // pale aggregate highlight
      }
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();

      const bv = 65 + Math.floor(rand() * 145);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(gx - r * 0.5, gy - r * 0.5, r * 1.2, r * 1.2);
    }

    // Layer 5: Two Glossy Muddy Rainwater Puddles inside the excavation pit (low roughness -> sky/sunlight glints!)
    for (const [px, py, rxW, ryW] of [
      [235, 210, 56, 38],
      [286, 315, 48, 32],
    ]) {
      const pGrad = ctx.createRadialGradient(px, py, 4, px, py, rxW);
      pGrad.addColorStop(0, 'rgba(34, 42, 46, 0.88)');
      pGrad.addColorStop(0.7, 'rgba(64, 56, 44, 0.78)');
      pGrad.addColorStop(1, 'rgba(92, 76, 56, 0.0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.ellipse(px, py, rxW, ryW, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // Smooth flat surface in bump + low glossy roughness in roughnessMap!
      bCtx.fillStyle = '#3c3c3c';
      bCtx.beginPath();
      bCtx.ellipse(px, py, rxW * 0.85, ryW * 0.85, 0.3, 0, Math.PI * 2);
      bCtx.fill();

      rCtx.fillStyle = '#202020';
      rCtx.beginPath();
      rCtx.ellipse(px, py, rxW * 0.88, ryW * 0.88, 0.3, 0, Math.PI * 2);
      rCtx.fill();
    }
    ctx.restore();

    // Dust & scattered gravel apron spilled outside the pit onto surrounding highway lane
    for (let i = 0; i < 650; i++) {
      const a = rand() * Math.PI * 2;
      const d = 148 + rand() * 82;
      const sx = W * 0.5 + Math.cos(a) * d;
      const sy = H * 0.5 + Math.sin(a) * d * 1.05;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(136, 114, 86, 0.45)' : 'rgba(155, 150, 140, 0.42)';
      ctx.fillRect(sx, sy, 2 + rand() * 4, 2 + rand() * 3);
    }

    const map = new THREE.CanvasTexture(cMap);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    const bumpMap = new THREE.CanvasTexture(cBump);
    bumpMap.anisotropy = 4;

    const roughnessMap = new THREE.CanvasTexture(cRough);
    roughnessMap.anisotropy = 4;

    return { map, bumpMap, roughnessMap };
  }

  /**
   * Builds a Curved Spline-Conforming Layered PBR Damaged Asphalt Patch Ribbon on the West Lane!
   */
  private buildDamagedAsphaltPatch(zStart: number, zEnd: number): THREE.Mesh {
    const steps = 26;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = THREE.MathUtils.lerp(zStart, zEnd, t);
      const cx = getRoadCenterX(z);
      const cy = getRoadElevation(z) + 0.068; // cleanly above road surface (cy+0.04) -> zero Z-fighting!
      const dx = getRoadCenterX(z + 1) - getRoadCenterX(z - 1);
      const len = Math.hypot(dx, 2);
      const perpX = 2 / len;
      const perpZ = -dx / len;

      // Covers West lane & shoulder from -5.45m to +0.55m across the road
      const lx = cx - perpX * 5.45;
      const lz = z - perpZ * 5.45;
      const rx = cx + perpX * 0.55;
      const rz = z + perpZ * 0.55;

      positions.push(lx, cy, lz, rx, cy, rz);
      uvs.push(0, t, 1, t);

      if (i < steps) {
        const a = i * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const { map, bumpMap, roughnessMap } = this.createDamagedRoadPBRMaps();
    const mat = new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 0.14,
      roughnessMap,
      roughness: 0.92,
      metalness: 0.06,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    return mesh;
  }

  /**
   * Compact Procedural Yellow Highway Road-Roller Compactor parked at the roadworks repair pit!
   */
  private buildRoadRollerCompactor(strobeMat: THREE.Material): THREE.Group {
    const g = new THREE.Group();
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.25 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.65, roughness: 0.42 });
    const drumMat = new THREE.MeshStandardMaterial({ color: 0x454c54, metalness: 0.78, roughness: 0.34 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92 });

    // Heavy front steel vibrating drum + side yoke arms
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.56, 18), drumMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.56, 1.15);
    drum.castShadow = true;
    drum.receiveShadow = true;
    g.add(drum);

    for (const sx of [-0.86, 0.86]) {
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.65), yellowMat);
      yoke.position.set(sx, 0.72, 0.95);
      yoke.castShadow = true;
      g.add(yoke);
    }

    // Chassis + Yellow Engine Cowling + Black Exhaust Stack
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.45, 2.15), darkSteel);
    chassis.position.set(0, 0.72, -0.2);
    chassis.castShadow = true;
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.74, 1.15), yellowMat);
    engineHood.position.set(0, 1.24, -0.68);
    engineHood.castShadow = true;
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 8), darkSteel);
    exhaust.position.set(0.42, 1.88, -0.95);
    exhaust.castShadow = true;

    // Operator Seat + Steering Column + ROPS Safety Roll-Bar Frame + Flashing Amber Beacon
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.42), tireMat);
    seat.position.set(0, 1.22, 0.16);
    seat.castShadow = true;
    for (const sx of [-0.62, 0.62]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.52, 8), darkSteel);
      bar.position.set(sx, 1.66, -0.05);
      bar.castShadow = true;
      g.add(bar);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.12), darkSteel);
    topBar.position.set(0, 2.42, -0.05);
    topBar.castShadow = true;
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.16, 10), strobeMat);
    beacon.position.set(0, 2.54, -0.05);

    // 2 Rear Heavy Rubber Drive Tires
    const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.34, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const sx of [-0.74, 0.74]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(sx, 0.48, -0.82);
      wheel.castShadow = true;
      wheel.receiveShadow = true;
      g.add(wheel);
    }

    g.add(chassis, engineHood, exhaust, seat, topBar, beacon);
    return g;
  }

  private buildRoadworksAndStrandedEvents(hotspots: WorldHotspot[]): void {
    // 1. PHOTOREALISTIC MULTI-LAYER PBR HIGHWAY ROADWORKS & DAMAGED ROAD ZONE (Z = 1240..1280)
    const rwZ = 1260;
    const rx = getRoadCenterX(rwZ);
    const ry = getRoadElevation(rwZ);

    this.roadworkStrobeMat = new THREE.MeshStandardMaterial({
      color: 0xffb020,
      emissive: 0xff8c00,
      emissiveIntensity: 3.4,
      roughness: 0.2,
    });

    // 1a. Multi-Layer PBR Damaged Asphalt, Cracks, Saw-Cut Chalk & Excavated Gravel/Puddle Pit!
    const damagedPatch = this.buildDamagedAsphaltPatch(rwZ - 14, rwZ + 17);
    this.group.add(damagedPatch);

    // 1b. Noise-Displaced Crushed Gravel & Laterite Dirt Mounds + Scattered Broken Asphalt Chunks!
    const gravelMat = new THREE.MeshStandardMaterial({
      color: 0x7e6d5a,
      roughness: 0.96,
      metalness: 0.03,
    });
    const rubbleMat = new THREE.MeshStandardMaterial({
      color: 0x3b3e44,
      roughness: 0.92,
      metalness: 0.05,
    });
    const moundGeo = displaceRockGeometry(new THREE.DodecahedronGeometry(1.15, 2), 2.1, 0.36);
    for (const [mzOff, mxOff, sx, sy, sz] of [
      [-6.5, -4.4, 1.35, 0.48, 1.45],
      [1.8, -4.6, 1.55, 0.56, 1.65],
      [9.4, -4.1, 1.25, 0.42, 1.35],
    ]) {
      const mz = rwZ + mzOff;
      const mx = getRoadCenterX(mz) + mxOff;
      const my = getRoadElevation(mz);
      const mound = new THREE.Mesh(moundGeo, gravelMat);
      mound.position.set(mx, my + 0.12, mz);
      mound.scale.set(sx, sy, sz);
      mound.castShadow = true;
      mound.receiveShadow = true;
      this.group.add(mound);
    }
    // Scattered broken blacktop chunks along the cut pit rim casting crisp small shadows
    const chunkGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.24, 1), 3.0, 0.38);
    for (let i = 0; i < 14; i++) {
      const cz = rwZ - 11 + i * 1.9;
      const cx = getRoadCenterX(cz) - 1.2 - ((i * 37) % 10) * 0.31;
      const cy = getRoadElevation(cz);
      const chunk = new THREE.Mesh(chunkGeo, i % 3 === 0 ? gravelMat : rubbleMat);
      chunk.position.set(cx, cy + 0.09, cz);
      chunk.scale.set(1.15 + (i % 3) * 0.25, 0.38, 0.95 + ((i + 1) % 3) * 0.2);
      chunk.rotation.y = i * 1.3;
      chunk.castShadow = true;
      chunk.receiveShadow = true;
      this.group.add(chunk);
    }

    // 1c. 11 Realistic Weighted Thai Highway Traffic Cones (Octagonal Rubber Base + Dual Reflective Collars + Shadows!)
    for (let i = 0; i < 11; i++) {
      const cz = rwZ - 21 + i * 4.0;
      // Smooth taper from West shoulder (-4.2) out to lane divider (-0.3) and back!
      const taperIn = THREE.MathUtils.smoothstep(i, 0, 3);
      const taperOut = 1 - THREE.MathUtils.smoothstep(i, 8, 10);
      const laneOff = -4.2 + 3.95 * Math.min(taperIn, taperOut);
      const cx = getRoadCenterX(cz) + laneOff;
      const cy = getRoadElevation(cz);
      const cone = createRealisticTrafficCone();
      cone.position.set(cx, cy + 0.04, cz);
      this.group.add(cone);
    }

    // 1d. 3 Grounded Thai Red-White Diagonal Hazard Steel Sawhorse Barricades w/ Flashing Lamps!
    for (const [bzOff, bxOff, yaw] of [
      [-14.5, -2.9, 0.16],
      [-2.5, -0.7, Math.PI / 2 - 0.06],
      [15.8, -2.8, -0.14],
    ]) {
      const bz = rwZ + bzOff;
      const bx = getRoadCenterX(bz) + bxOff;
      const by = getRoadElevation(bz);
      const barrier = createRoadBarrier(2.2, this.roadworkStrobeMat);
      barrier.position.set(bx, by + 0.04, bz);
      barrier.rotation.y = yaw;
      this.group.add(barrier);
    }

    // 1e. Compact Procedural Yellow Road-Roller Compactor parked right on the repair pit!
    const rollerZ = rwZ + 4.5;
    const roller = this.buildRoadRollerCompactor(this.roadworkStrobeMat);
    roller.position.set(getRoadCenterX(rollerZ) - 2.7, getRoadElevation(rollerZ) + 0.05, rollerZ);
    roller.rotation.y = 0.18;
    this.group.add(roller);

    // 1f. Heavy-Duty Towable Wheeled LED Construction Arrow-Board Trailer (Grounded Tires + Dual Steel Masts + Shadows!)
    const ac = document.createElement('canvas');
    ac.width = 512;
    ac.height = 256;
    const actx = ac.getContext('2d')!;
    actx.fillStyle = '#14171c';
    actx.fillRect(0, 0, 512, 256);
    actx.strokeStyle = '#f59e0b';
    actx.lineWidth = 10;
    actx.strokeRect(8, 8, 496, 240);
    actx.fillStyle = '#fbbf24';
    actx.beginPath();
    actx.moveTo(100, 90);
    actx.lineTo(310, 90);
    actx.lineTo(310, 48);
    actx.lineTo(420, 118);
    actx.lineTo(310, 188);
    actx.lineTo(310, 146);
    actx.lineTo(100, 146);
    actx.closePath();
    actx.fill();
    actx.font = '700 32px "IBM Plex Sans Thai", sans-serif';
    actx.textAlign = 'center';
    actx.fillText('เขตก่อสร้างทาง · เบี่ยงขวาช้าๆ', 256, 224);
    const arrowTex = new THREE.CanvasTexture(ac);
    arrowTex.colorSpace = THREE.SRGBColorSpace;
    this.roadworkArrowMat = new THREE.MeshBasicMaterial({ map: arrowTex });

    const trZ = rwZ - 19.5;
    const trX = getRoadCenterX(trZ) - 3.9;
    const trY = getRoadElevation(trZ);
    const trailer = new THREE.Group();
    trailer.position.set(trX, trY + 0.04, trZ);

    const trFrameMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.35 });
    const trSteelMat = new THREE.MeshStandardMaterial({ color: 0x3b424b, metalness: 0.72, roughness: 0.38 });
    const trTireMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.92 });
    const trRimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.3 });

    // Trailer Deck + Battery/Solar Generator Box + Stabilizer Outrigger Jacks
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 2.2), trFrameMat);
    deck.position.set(0, 0.44, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    const genBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.56, 0.82), trSteelMat);
    genBox.position.set(0, 0.78, 0.35);
    genBox.castShadow = true;
    trailer.add(deck, genBox);

    // 4 Corner Stabilizer Jacks firmly touching asphalt (y = 0 .. 0.44)
    for (const [jx, jz] of [[-0.86, -0.95], [0.86, -0.95], [-0.86, 0.95], [0.86, 0.95]]) {
      const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.55, 6), trSteelMat);
      jack.position.set(jx, 0.24, jz);
      jack.castShadow = true;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.16), trTireMat);
      pad.position.set(jx, 0.02, jz);
      trailer.add(jack, pad);
    }

    // 2 Grounded Trailer Rubber Wheels + Rims
    const tWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.2, 14);
    tWheelGeo.rotateZ(Math.PI / 2);
    const tRimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.21, 10);
    tRimGeo.rotateZ(Math.PI / 2);
    for (const wx of [-1.04, 1.04]) {
      const w = new THREE.Mesh(tWheelGeo, trTireMat);
      w.position.set(wx, 0.32, -0.05);
      w.castShadow = true;
      const r = new THREE.Mesh(tRimGeo, trRimMat);
      r.position.set(wx, 0.32, -0.05);
      trailer.add(w, r);
    }

    // Twin Heavy Galvanized Steel Support Masts bolted from trailer deck straight up behind the LED sign!
    for (const mx of [-0.85, 0.85]) {
      const mast = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.25, 0.11), trSteelMat);
      mast.position.set(mx, 1.56, 0.06);
      mast.castShadow = true;
      // Diagonal rear support brace from deck back to mast
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 6), trSteelMat);
      brace.position.set(mx, 1.12, 0.55);
      brace.rotation.x = 0.65;
      brace.castShadow = true;
      trailer.add(mast, brace);
    }

    // LED Sign Cabinet + Illuminated Arrow Face + Twin Top Amber Corner Strobe Beacons!
    const arrowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 1.42, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.62, metalness: 0.35 })
    );
    arrowFrame.position.set(0, 2.28, -0.05);
    arrowFrame.castShadow = true;
    const arrowFace = new THREE.Mesh(new THREE.PlaneGeometry(2.58, 1.28), this.roadworkArrowMat);
    arrowFace.position.set(0, 2.28, -0.15);
    arrowFace.rotation.y = Math.PI;
    trailer.add(arrowFrame, arrowFace);

    for (const bx of [-1.18, 1.18]) {
      const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.18, 10), this.roadworkStrobeMat);
      strobe.position.set(bx, 3.08, -0.05);
      trailer.add(strobe);
    }
    this.group.add(trailer);

    // Articulated Thai Highway Construction Worker in High-Vis Neon Vest & Hard Hat waving Red Flag!
    const wGroup = new THREE.Group();
    wGroup.position.set(rx - 4.4, ry + 0.04, rwZ - 15.5);
    const vestMat = new THREE.MeshStandardMaterial({ color: 0xd9f938, emissive: 0x4d5d09, emissiveIntensity: 0.4 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca982, roughness: 0.72 });
    for (const lx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.78, 8), pantsMat);
      leg.position.set(lx, 0.39, 0);
      leg.castShadow = true;
      wGroup.add(leg);
    }
    const wTorso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), vestMat);
    wTorso.position.y = 1.06;
    wTorso.castShadow = true;
    const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), skinMat);
    wHead.position.y = 1.50;
    wHead.castShadow = true;
    const hardHat = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hatMat);
    hardHat.position.y = 1.55;
    hardHat.castShadow = true;
    const flagPivot = new THREE.Group();
    flagPivot.position.set(0.26, 1.25, 0);
    const wArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.46, 8), vestMat);
    wArm.position.set(0.18, 0.08, 0);
    wArm.rotation.z = -1.2;
    wArm.castShadow = true;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x7c5432 }));
    stick.position.set(0.45, 0.22, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.03), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.7 }));
    flag.position.set(0.66, 0.42, 0);
    flag.castShadow = true;
    flagPivot.add(wArm, stick, flag);
    wGroup.add(wTorso, wHead, hardHat, flagPivot);
    this.workerFlagPivot = flagPivot;
    this.group.add(wGroup);

    // 2. Two Real Sculpted GLB Stranded Traveler Sedans (Z = 1640 & Z = 2890) — ZERO blocky box textures!
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, metalness: 0.7, roughness: 0.55 });
    const triRedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 1.5 });
    const strandedColors = [0x2a5f94, 0x9aa4ae];

    [1640, 2890].forEach((sz, idx) => {
      const srx = getRoadCenterX(sz);
      const sry = getRoadElevation(sz);
      const sx = srx + 6.4;
      const sg = new THREE.Group();
      sg.position.set(sx, sry, sz);

      // Attach REAL sculpted Blender touring_sedan.glb with clearcoat metallic paint & alloy rims!
      this.attachSculptedSedanGLB(sg, strandedColors[idx], 0xcfd6de, false);

      // Popped Open Hood Prop + Engine Block detail sitting on top of the hood bay!
      const hoodPaint = new THREE.MeshPhysicalMaterial({
        color: strandedColors[idx],
        metalness: 0.45,
        roughness: 0.25,
        clearcoat: 1.0,
      });
      const engineBay = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.92), engineMat);
      engineBay.position.set(0, 0.86, 1.38);
      const hoodProp = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 1.08), hoodPaint);
      hoodProp.position.set(0, 1.24, 1.32);
      hoodProp.rotation.x = -0.62;
      hoodProp.castShadow = true;

      // Reflective Red Emergency Warning Triangle + Ground Stand placed 5m behind the car!
      const triGroup = new THREE.Group();
      triGroup.position.set(-0.6, 0.04, -5.2);
      const triFoot = new THREE.Mesh(
        new THREE.BoxGeometry(0.58, 0.04, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.85 })
      );
      triFoot.position.y = 0.02;
      const tri = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.042, 4, 3), triRedMat);
      tri.position.y = 0.30;
      tri.rotation.z = Math.PI / 6;
      tri.castShadow = true;
      triGroup.add(triFoot, tri);

      // Stranded Traveler standing beside the broken car waving for help!
      const trav = new THREE.Group();
      trav.position.set(-1.55, 0, 0.8);
      trav.rotation.y = -Math.PI / 2;
      const tShirt = new THREE.MeshStandardMaterial({ color: idx === 0 ? 0xe8b44c : 0x3b82f6, roughness: 0.8 });
      for (const lx of [-0.1, 0.1]) {
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.76, 8), pantsMat);
        lg.position.set(lx, 0.38, 0);
        lg.castShadow = true;
        trav.add(lg);
      }
      const trTorso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), tShirt);
      trTorso.position.y = 1.02;
      trTorso.castShadow = true;
      const trHead = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skinMat);
      trHead.position.y = 1.44;
      trHead.castShadow = true;
      const waveArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.48, 8), skinMat);
      waveArm.position.set(0.24, 1.42, 0.08);
      waveArm.rotation.z = -2.45;
      waveArm.castShadow = true;
      trav.add(trTorso, trHead, waveArm);

      // Clear Grounded Roadside Event Sign so player IMMEDIATELY recognizes the Side-Quest!
      const rEventSign = createParkWoodenSign('#b45309', 'รถเสียขอความช่วยเหลือ!', 'จอดรถเดินลงมากด [E] ช่วยรับ +฿450', 3.4, 1.3);
      rEventSign.position.set(0.8, 0, -3.4);
      rEventSign.rotation.y = Math.PI;

      sg.add(engineBay, hoodProp, triGroup, trav, rEventSign);

      // Rising white radiator smoke particles
      const sp = new Float32Array(22 * 3);
      for (let i = 0; i < 22; i++) {
        sp[i * 3] = (Math.random() - 0.5) * 0.75;
        sp[i * 3 + 1] = 1.05 + Math.random() * 2.1;
        sp[i * 3 + 2] = 1.42 + (Math.random() - 0.5) * 0.6;
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
      const smoke = new THREE.Points(
        sGeo,
        new THREE.PointsMaterial({ color: 0xf1f5f9, size: 0.52, transparent: true, opacity: 0.72, depthWrite: false })
      );
      sg.add(smoke);
      this.strandedSmoke.push(smoke);
      this.group.add(sg);

      hotspots.push({
        id: `rescue_${sz}`,
        type: 'rescue',
        position: new THREE.Vector3(sx, sry, sz),
        radius: 7.5,
        label: 'ช่วยเหลือนักท่องเที่ยวรถเสีย (+฿450)',
        sublabel: 'พ่วงแบตและเติมน้ำหม้อน้ำ รับสินน้ำใจ +80 XP!',
      });
    });
  }

  private buildTougeRivalCar(): void {
    const g = new THREE.Group();
    // REAL Sculpted Blender touring_sedan.glb tuned into a Pro Crimson/Gold #07 JDM Touge Street Racer!
    this.attachSculptedSedanGLB(g, 0xb91c1c, 0xe6b43a, true);

    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x161920,
      metalness: 0.35,
      roughness: 0.24,
      clearcoat: 0.9,
    });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, metalness: 0.92, roughness: 0.14 });

    // Front Aero Carbon Splitter + Side Skirts + Rear Diffuser + Tall Carbon GT Wing + Twin Chrome Exhausts!
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.06, 0.38), carbonMat);
    splitter.position.set(0, 0.20, 2.26);
    splitter.castShadow = true;

    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.22), carbonMat);
    diffuser.position.set(0, 0.24, -2.26);

    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.30), carbonMat);
    wingBlade.position.set(0, 1.32, -2.06);
    wingBlade.rotation.x = 0.14;
    wingBlade.castShadow = true;
    for (const sx of [-0.55, 0.55]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.16), carbonMat);
      strut.position.set(sx, 1.09, -2.06);
      strut.castShadow = true;
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.28, 12), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(sx * 0.95, 0.25, -2.32);
      g.add(strut, ex);
    }

    // Crisp Flush Door Racing Livery Decal Planes (#07 PHA SON TOUGE) — ZERO stretched box UVs!
    const decalTex = this.makeDoorDecalTex('#facc15', '07', 'TOUGE 104');
    const decalMat = new THREE.MeshStandardMaterial({
      map: decalTex,
      transparent: true,
      roughness: 0.25,
      metalness: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const decalL = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.56), decalMat);
    decalL.position.set(0.95, 0.68, -0.05);
    decalL.rotation.y = Math.PI / 2;
    const decalR = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.56), decalMat);
    decalR.position.set(-0.95, 0.68, -0.05);
    decalR.rotation.y = -Math.PI / 2;

    // Soft Additive Neon Underglow Plane (zero PointLight shader lag!)
    const ugPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 5.1),
      new THREE.MeshBasicMaterial({
        color: 0xff2e63,
        transparent: true,
        opacity: 0.36,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ugPlane.rotation.x = -Math.PI / 2;
    ugPlane.position.y = 0.07;

    g.add(splitter, diffuser, wingBlade, decalL, decalR, ugPlane);

    const rz = this.raceStartZ;
    const rx = getRoadCenterX(rz) + 3.4;
    const ry = getRoadElevation(rz);
    g.position.set(rx, ry, rz);
    this.rivalCar = g;
    this.group.add(g);

    // Unmistakable Grounded Overhead Checkered Street-Race Start Arch spanning the highway (with full horizontal truss!)
    const roadCx = getRoadCenterX(rz);
    const archPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e232a, metalness: 0.65, roughness: 0.35 });
    const archAccentMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.45 });
    for (const sx of [-6.8, 6.8]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 7.2, 10), archPoleMat);
      p.position.set(roadCx + sx, ry + 2.2, rz + 2); // embedded -1.4m into mountain shoulder!
      p.castShadow = true;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.55, 0.62), archAccentMat);
      base.position.set(roadCx + sx, ry + 0.1, rz + 2);
      base.castShadow = true;
      this.group.add(p, base);
    }
    // Dual horizontal steel gantry truss beams spanning full 13.8m width strictly BEHIND the race banner!
    for (const by of [ry + 4.7, ry + 5.6]) {
      const truss = new THREE.Mesh(new THREE.BoxGeometry(13.9, 0.22, 0.22), archPoleMat);
      truss.position.set(roadCx, by, rz + 2.16);
      truss.castShadow = true;
      this.group.add(truss);
    }
    const archBanner = makeNeonSign('ศึกดวลเจ้าถนนดอยผาสน · STREET RACE', 'จอดเทียบรถสปอร์ตแดง #07 แล้วกดบีบแตร [H] · ชนะ +฿1,200!', '#7f1d1d', '#facc15');
    archBanner.scale.set(1.55, 1.15, 1.0);
    archBanner.position.set(roadCx, ry + 5.15, rz + 1.92);
    archBanner.rotation.y = Math.PI;
    archBanner.castShadow = true;
    this.group.add(archBanner);

    const rSign = createParkWoodenSign('#991b1b', 'จุดท้าดวลขึ้นดอยผาสน', 'จอดเทียบแล้วบีบแตร [H] · ชนะ +฿1,200!', 3.6, 1.35);
    rSign.position.set(rx + 4.4, ry, rz - 5);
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

    // 5. Roadworks Flashing Arrow + Amber Strobe Beacons + Waving Flagger + Stranded Smoke
    const rwFlashOn = Math.floor(elapsed * 3.5) % 2 === 0;
    this.roadworkArrowMat.color.setHex(rwFlashOn ? 0xf59e0b : 0x5c2406);
    if (this.roadworkStrobeMat) {
      this.roadworkStrobeMat.emissiveIntensity = rwFlashOn ? 4.2 : 0.45;
    }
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
