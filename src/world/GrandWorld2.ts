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

    // Procedural Concrete Tunnel Lining + White Tiled Lower Dado Wall Texture (looks like a REAL highway tunnel!)
    const tc = document.createElement('canvas');
    tc.width = 256;
    tc.height = 256;
    const tctx = tc.getContext('2d')!;
    tctx.fillStyle = '#363b40';
    tctx.fillRect(0, 0, 256, 256);
    // Upper concrete vault panels
    tctx.strokeStyle = 'rgba(20,24,28,0.45)';
    tctx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      tctx.beginPath();
      tctx.moveTo(0, y);
      tctx.lineTo(256, y);
      tctx.stroke();
    }
    // Lower glossy off-white safety ceramic wall tiles along both tunnel sides!
    tctx.fillStyle = '#cfd6dc';
    tctx.fillRect(0, 0, 256, 46);
    tctx.fillRect(0, 210, 256, 46);
    tctx.fillStyle = '#f59e0b';
    tctx.fillRect(0, 44, 256, 5);
    tctx.fillRect(0, 206, 256, 5);
    const liningTex = new THREE.CanvasTexture(tc);
    liningTex.wrapS = liningTex.wrapT = THREE.RepeatWrapping;
    liningTex.repeat.set(2, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: liningTex,
      roughness: 0.78,
      side: THREE.DoubleSide,
    });
    const heavyConcreteMat = new THREE.MeshStandardMaterial({ color: 0x626970, roughness: 0.88 });
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x262a2f, roughness: 0.85 });
    const rockMoundMat = new THREE.MeshStandardMaterial({ color: 0x4f5a46, roughness: 0.96 });
    const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x5c5b55, roughness: 0.94 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const fanSteelMat = new THREE.MeshStandardMaterial({ color: 0x1f252c, metalness: 0.7, roughness: 0.35 });
    const sodiumMat = new THREE.MeshStandardMaterial({
      color: 0xffd27d,
      emissive: 0xffa726,
      emissiveIntensity: 3.6,
    });
    const exitSignMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const reflectorMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    // Segment the heavy vaulted tunnel + structural ribs + maintenance curbs + ventilation jet fans + mountain rock overburden!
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

      // Inner tiled/concrete tunnel shell
      const arch = new THREE.Mesh(
        new THREE.CylinderGeometry(7.5, 7.5, step + 0.55, 16, 1, true, 0, Math.PI),
        wallMat
      );
      arch.rotation.z = Math.PI / 2;
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 0.1;
      seg.add(arch);

      // Thick outer reinforced concrete structural shell + sculpted rocky mountain ridge covering the tunnel!
      const outerShell = new THREE.Mesh(
        new THREE.CylinderGeometry(8.5, 9.2, step + 0.8, 12, 1, true, 0, Math.PI),
        cliffRockMat
      );
      outerShell.rotation.z = Math.PI / 2;
      outerShell.rotation.y = Math.PI / 2;
      outerShell.position.y = 0.0;
      seg.add(outerShell);

      // Heavy Mountain Overburden Hillside sitting right ON TOP of the tunnel every 16m so you drive INTO a real mountain!
      const idx = Math.round((z - zStart) / step);
      if (idx % 2 === 1) {
        const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(14.5, 1), rockMoundMat);
        mound.position.set((idx % 4 === 1 ? -2.5 : 2.5), 11.8, 0);
        mound.scale.set(1.65, 0.72, 1.35);
        seg.add(mound);
      }

      // Heavy curved structural concrete rib arch every segment for true depth & architectural rhythm!
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(7.32, 0.24, 6, 18, Math.PI),
        ribMat
      );
      rib.position.set(0, 0.1, -step * 0.45);
      seg.add(rib);

      // Raised concrete side maintenance walkways + amber wall reflectors along BOTH sides
      for (const sx of [-6.35, 6.35]) {
        const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.52, step + 0.3), heavyConcreteMat);
        curb.position.set(sx, 0.26, 0);
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.55), reflectorMat);
        tab.position.set(sx > 0 ? 5.75 : -5.75, 0.72, 0);
        seg.add(curb, tab);
      }

      // Recessed Sodium Ceiling Lamp Fixture + Twin Overhead Jet-Fan Ventilation Turbines!
      if (idx % 2 === 0) {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.18, 2.6), ribMat);
        housing.position.set(0, 7.12, 0);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 2.3), sodiumMat);
        lamp.position.set(0, 7.02, 0);
        seg.add(housing, lamp);
      } else if (idx % 4 === 1) {
        // Authentic Highway Tunnel Ceiling Jet-Fan Turbines!
        for (const fx of [-2.1, 2.1]) {
          const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.75, 10), fanSteelMat);
          fan.rotation.x = Math.PI / 2;
          fan.position.set(fx, 6.25, 0);
          seg.add(fan);
        }
        // Glowing Green Emergency Exit Signboard on side wall
        const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.85), exitSignMat);
        exitSign.position.set(-6.95, 2.35, 0);
        seg.add(exitSign);
      }
      g.add(seg);
    }

    // Monumental Reinforced-Concrete Entrance & Exit Portals w/ Wing-Walls & Yellow-Black Hazard Pillars!
    for (const pz of [zStart, zEnd]) {
      const rx = getRoadCenterX(pz);
      const ry = getRoadElevation(pz);
      const dx = getRoadCenterX(pz + 2) - getRoadCenterX(pz - 2);
      const yaw = Math.atan2(dx, 4);
      const pGroup = new THREE.Group();
      pGroup.position.set(rx, ry, pz);
      pGroup.rotation.y = yaw;

      // Thick overhead concrete parapet headwall + side buttress piers + flared retaining wing-walls!
      const crown = new THREE.Mesh(new THREE.BoxGeometry(20.5, 3.6, 2.4), heavyConcreteMat);
      crown.position.set(0, 8.7, 0);
      crown.castShadow = true;
      pGroup.add(crown);

      for (const sx of [-8.4, 8.4]) {
        const buttress = new THREE.Mesh(new THREE.BoxGeometry(3.2, 10.6, 2.8), heavyConcreteMat);
        buttress.position.set(sx, 5.2, 0);
        buttress.castShadow = true;
        // Flared sloped concrete retaining wing-wall hugging the hillside!
        const wing = new THREE.Mesh(new THREE.BoxGeometry(6.5, 6.8, 1.4), heavyConcreteMat);
        wing.position.set(sx + (sx > 0 ? 4.4 : -4.4), 3.3, pz === zStart ? -1.4 : 1.4);
        wing.rotation.y = sx > 0 ? (pz === zStart ? -0.45 : 0.45) : (pz === zStart ? 0.45 : -0.45);
        // Reflective yellow/black hazard stripes framing the portal mouth!
        const haz = new THREE.Mesh(new THREE.BoxGeometry(0.52, 4.4, 0.16), hazardMat);
        haz.position.set(sx > 0 ? 7.05 : -7.05, 2.4, pz === zStart ? -1.42 : 1.42);
        pGroup.add(buttress, wing, haz);
      }

      if (pz === zStart) {
        const tSign = makeNeonSign('อุโมงค์ลอดภูเขาผาสน', 'เปิดไฟหน้ารถ [L] · ความยาว 115 ม.', '#1e293b', '#f59e0b');
        tSign.position.set(0, 8.75, -1.32);
        tSign.rotation.y = Math.PI;
        pGroup.add(tSign);
      }
      g.add(pGroup);
    }

    // Warm interior PointLights (3 sparse lights -> zero FPS cost!)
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

    // Bridge entrance welcome sign aligned cleanly to the highway edge!
    const fEnt = getFrame(zStart - 8);
    const bSign = makeNeonSign('สะพานแขวนข้ามอ่าวไทย', 'GRAND COASTAL BRIDGE', '#0f2940', '#38bdf8');
    bSign.position.set(
      fEnt.cx - 9.2 * fEnt.perpX,
      fEnt.cy + 2.8,
      zStart - 8 - 9.2 * fEnt.perpZ
    );
    bSign.rotation.y = fEnt.yaw + Math.PI;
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
