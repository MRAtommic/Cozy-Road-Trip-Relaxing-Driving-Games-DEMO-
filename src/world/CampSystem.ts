import * as THREE from 'three';
import { getTerrainHeight } from './RoadSpline';
import { displaceRockGeometry } from '../graphics/Noise';

export interface CampSpot {
  tentPos: THREE.Vector3;
  firePos: THREE.Vector3;
}

function makeRipstopTentTex(baseHex: string, seamHex: string): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Authentic Ripstop Nylon crosshatch micro-grid weave!
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  // Subtle fabric fold shading + reinforced stitched panel seams
  const fold = ctx.createLinearGradient(0, 0, 256, 256);
  fold.addColorStop(0, 'rgba(0,0,0,0.12)');
  fold.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  fold.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = seamHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 248);
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255,245,220,0.35)';
  ctx.strokeRect(10, 10, 236, 236);
  ctx.setLineDash([]);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(c);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

function makeTentDoorMeshTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  // Warm dimly lit tent interior behind fine mosquito mesh screen!
  const g = ctx.createRadialGradient(128, 120, 15, 128, 130, 145);
  g.addColorStop(0, '#785024');
  g.addColorStop(0.65, '#2b2016');
  g.addColorStop(1, '#121518');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Fine mosquito net mesh grid
  ctx.strokeStyle = 'rgba(18, 20, 22, 0.52)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 256; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  // Center vertical zipper track & pull tab
  ctx.strokeStyle = '#d4a359';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 14);
  ctx.lineTo(128, 250);
  ctx.stroke();
  ctx.strokeStyle = '#c85a32';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 244, 244);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeWoodSlatTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c5330';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    const shade = 108 + ((y * 17) % 28);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade - 12}, ${shade - 44})`;
    ctx.fillRect(0, y + 2, 256, 28);
    ctx.fillStyle = '#332012';
    ctx.fillRect(0, y, 256, 3);
    // Subtle wood grain lines
    ctx.strokeStyle = 'rgba(42, 24, 10, 0.25)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.moveTo(0, y + 6 + k * 5);
      ctx.quadraticCurveTo(128, y + 4 + k * 5 + (k % 2 ? 3 : -3), 256, y + 6 + k * 5);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeCharredBarkTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#362114';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = i % 5 === 0 ? '#160d08' : '#4f3320';
    ctx.fillRect((i * 19) % 128, 0, 3 + (i % 4), 128);
  }
  // Glowing ember cracks near center of log!
  ctx.fillStyle = 'rgba(255, 92, 20, 0.55)';
  for (let i = 0; i < 14; i++) {
    ctx.fillRect(46 + (i % 7) * 5, (i * 23) % 120, 3, 10);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Photorealistic PBR 3D Overland Camp Site:
 * - Ripstop Woven Canvas Dome Tent w/ Crossed Arched Fiberglass Poles, Zippered Mesh Door,
 *   Waterproof Groundsheet, Guy-Lines & Steel Stakes, Front Shade Awning & Overhead Fairy Lights
 * - Tiered Wooden Camp Seating Bench / Bleacher Deck (อัฒจันทร์ไม้นั่งชมกองไฟ!) + Folding Camp Chairs & Table
 * - Multi-Layered Realistic Campfire (Displaced Granite Fire-Ring Stones, Charred Bark Logs,
 *   Pulsing Glowing Charcoal Ember Bed, 3-Layer Flickering Flame Tongues & Rising Spark Particles!)
 * - Articulated 3D Stainless-Steel BBQ Tongs + 180° Dual-Sided Meat Flipping & Seasoning!
 */
export class CampSystem {
  public readonly group = new THREE.Group();
  public isPitched = false;
  public spot: CampSpot | null = null;

  private flameOuter!: THREE.Mesh;
  private flameMid!: THREE.Mesh;
  private flameCore!: THREE.Mesh;
  private emberBedMat!: THREE.MeshStandardMaterial;
  private sparkPoints!: THREE.Points;
  private sparkPositions!: Float32Array;
  private fireLight!: THREE.PointLight;
  private grillMeatGroup = new THREE.Group();
  private grillMeatPieces: THREE.Mesh[] = [];
  private sideAMat!: THREE.MeshStandardMaterial;
  private sideBMat!: THREE.MeshStandardMaterial;
  private sideEdgeMat!: THREE.MeshStandardMaterial;
  private tongsGroup = new THREE.Group();
  private tongsUpper!: THREE.Mesh;
  private tongsLower!: THREE.Mesh;
  private spiceParticles!: THREE.Points;
  private spiceTimer = 0;
  private grillingActive = false;
  private flipAnimProgress = 1;
  private currentFlipTurns = 0;
  private rawMeatColor = new THREE.Color(0xc4483a);
  private cookedMeatColor = new THREE.Color(0x7c431e);
  private charredMeatColor = new THREE.Color(0x21140e);

  constructor(scene: THREE.Scene) {
    this.group.visible = false;
    scene.add(this.group);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b30, metalness: 0.65, roughness: 0.35 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xe6d8b5, roughness: 0.85 });
    const woodTex = makeWoodSlatTex();
    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, bumpMap: woodTex, bumpScale: 0.04, roughness: 0.82 });

    // =========================================================
    // 1. REALISTIC PBR RIPSTOP CANVAS OVERLAND DOME TENT
    // =========================================================
    const tentGroup = new THREE.Group();
    const bodyTex = makeRipstopTentTex('#435b3d', '#293826');
    const flyTex = makeRipstopTentTex('#c45830', '#7e3116');
    const doorTex = makeTentDoorMeshTex();

    // Waterproof heavy dark-gray groundsheet tarp under tent
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 0.04, 3.35),
      new THREE.MeshStandardMaterial({ color: 0x2b3137, roughness: 0.78 })
    );
    tarp.position.y = 0.02;
    tarp.receiveShadow = true;
    tentGroup.add(tarp);

    // Sculpted 6-panel Ripstop Dome Body (textured + bump!)
    const domeBody = new THREE.Mesh(
      new THREE.SphereGeometry(1.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      new THREE.MeshStandardMaterial({
        map: bodyTex.map,
        bumpMap: bodyTex.bump,
        bumpScale: 0.035,
        roughness: 0.84,
      })
    );
    domeBody.scale.set(0.95, 1.02, 1.16);
    domeBody.position.y = 0.04;
    domeBody.castShadow = true;
    tentGroup.add(domeBody);

    // Sculpted Terracotta Waterproof Rainfly Cap draped over top!
    const rainfly = new THREE.Mesh(
      new THREE.SphereGeometry(1.53, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.33),
      new THREE.MeshStandardMaterial({
        map: flyTex.map,
        bumpMap: flyTex.bump,
        bumpScale: 0.03,
        roughness: 0.74,
      })
    );
    rainfly.scale.set(0.97, 1.04, 1.2);
    rainfly.position.y = 0.07;
    rainfly.castShadow = true;
    tentGroup.add(rainfly);

    // Crossed Arched Fiberglass X-Frame Tent Poles visibly hugging the dome!
    for (const rotY of [Math.PI * 0.25, -Math.PI * 0.25]) {
      const archPole = new THREE.Mesh(
        new THREE.TorusGeometry(1.52, 0.022, 6, 20, Math.PI),
        poleMat
      );
      archPole.rotation.y = rotY;
      archPole.scale.set(1.04, 1.02, 1.0);
      archPole.position.y = 0.04;
      tentGroup.add(archPole);
    }

    // Zippered Mesh Screen Door + Front Extended Rainfly Porch Awning supported by 2 steel poles!
    const doorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.92, 1.02),
      new THREE.MeshStandardMaterial({
        map: doorTex,
        emissive: 0x613e18,
        emissiveMap: doorTex,
        emissiveIntensity: 0.65,
        roughness: 0.85,
      })
    );
    doorMesh.position.set(0, 0.56, 1.56);
    doorMesh.rotation.x = -0.22;
    tentGroup.add(doorMesh);

    // Extended entrance awning shade canopy + 2 upright front poles
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.03, 1.05),
      new THREE.MeshStandardMaterial({ map: flyTex.map, roughness: 0.78 })
    );
    awning.position.set(0, 1.32, 1.78);
    awning.rotation.x = 0.14;
    tentGroup.add(awning);
    for (const px of [-0.78, 0.78]) {
      const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 1.28, 6), poleMat);
      ap.position.set(px, 0.64, 2.24);
      tentGroup.add(ap);
    }

    // Tension Guy-Lines & Metal Tent Stakes anchored cleanly into ground at 4 corners!
    for (const [gx, gz] of [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.008, 0.24, 5), poleMat);
      stake.position.set(gx, 0.09, gz);
      stake.rotation.z = gx > 0 ? -0.3 : 0.3;
      const p0 = new THREE.Vector3(gx * 0.68, 0.92, gz * 0.68);
      const p1 = new THREE.Vector3(gx, 0.14, gz);
      const dir = p1.clone().sub(p0);
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, dir.length(), 4), ropeMat);
      rope.position.copy(p0).addScaledVector(dir, 0.5);
      rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      tentGroup.add(stake, rope);
    }
    this.group.add(tentGroup);

    // 1b. Cozy Overhead Warm Edison String Lights
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffeec2,
      emissive: 0xffb84d,
      emissiveIntensity: 2.5,
    });
    for (const px of [-2.35, 2.35]) {
      const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.3, 6), poleMat);
      lPole.position.set(px, 1.15, 2.55);
      this.group.add(lPole);
    }
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const bx = -2.25 + t * 4.5;
      const sag = Math.sin(t * Math.PI) * 0.3;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), bulbMat);
      bulb.position.set(bx, 2.24 - sag, 2.55);
      this.group.add(bulb);
    }

    // =========================================================
    // 2. REALISTIC MULTI-LAYERED CAMPFIRE + GRANITE STONE RING + EMBERS + BBQ GRILL
    // =========================================================
    const fireGroup = new THREE.Group();
    fireGroup.position.set(0, 0, 3.25);

    // Noise-displaced craggy granite stones encircling the campfire!
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5b56, roughness: 0.96 });
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const rockGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.165, 1), i * 1.9 + 0.5, 0.32, false);
      const rock = new THREE.Mesh(rockGeo, stoneMat);
      rock.position.set(Math.cos(a) * 0.58, 0.1, Math.sin(a) * 0.58);
      rock.scale.set(1.15, 0.72, 1.0);
      rock.rotation.y = a;
      rock.castShadow = true;
      fireGroup.add(rock);
    }

    // Glowing Red-Orange Hot Charcoal & Ash Ember Bed inside the stone ring!
    this.emberBedMat = new THREE.MeshStandardMaterial({
      color: 0x26120a,
      emissive: 0xff4500,
      emissiveIntensity: 1.6,
      roughness: 0.95,
    });
    const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.08, 12), this.emberBedMat);
    emberBed.position.y = 0.04;
    fireGroup.add(emberBed);

    // Charred Bark-Textured Crossed Firewood Logs!
    const barkTex = makeCharredBarkTex();
    const logMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkTex,
      bumpScale: 0.04,
      emissive: 0x5c1900,
      emissiveIntensity: 0.35,
      roughness: 0.92,
    });
    for (const [rotY, tilt] of [[0.15, 0.25], [1.15, -0.22], [2.15, 0.28], [3.05, -0.24]]) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.86, 8), logMat);
      log.position.set(Math.cos(rotY) * 0.06, 0.14, Math.sin(rotY) * 0.06);
      log.rotation.z = Math.PI / 2 - tilt;
      log.rotation.y = rotY;
      fireGroup.add(log);
    }

    // 3-Layer Organic Flickering Flame Tongues (Outer Crimson -> Mid Amber -> Bright White-Gold Core!)
    this.flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.72, 8),
      new THREE.MeshBasicMaterial({ color: 0xe64514, transparent: true, opacity: 0.78 })
    );
    this.flameOuter.position.y = 0.42;
    this.flameMid = new THREE.Mesh(
      new THREE.ConeGeometry(0.20, 0.56, 8),
      new THREE.MeshBasicMaterial({ color: 0xff9b26, transparent: true, opacity: 0.9 })
    );
    this.flameMid.position.set(0.03, 0.36, -0.02);
    this.flameCore = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.38, 7),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 })
    );
    this.flameCore.position.y = 0.28;
    fireGroup.add(this.flameOuter, this.flameMid, this.flameCore);

    // Rising Glowing Fire-Spark Embers floating upward from the flames!
    const spkCount = 26;
    this.sparkPositions = new Float32Array(spkCount * 3);
    for (let i = 0; i < spkCount; i++) {
      this.sparkPositions[i * 3] = (Math.random() - 0.5) * 0.45;
      this.sparkPositions[i * 3 + 1] = 0.2 + Math.random() * 1.4;
      this.sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }
    const spkGeo = new THREE.BufferGeometry();
    spkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkPoints = new THREE.Points(
      spkGeo,
      new THREE.PointsMaterial({ color: 0xffb84d, size: 0.055, transparent: true, opacity: 0.9, depthWrite: false })
    );
    fireGroup.add(this.sparkPoints);

    // Steel BBQ Grill Stand & Grate Bars
    for (const [lx, lz] of [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6), poleMat);
      leg.position.set(lx, 0.26, lz);
      fireGroup.add(leg);
    }
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.84, 5), poleMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, 0.52, i * 0.10);
      fireGroup.add(bar);
    }

    // Live 3D Dual-Sided Sizzling Meat Cuts directly on the BBQ Grate!
    this.sideAMat = new THREE.MeshStandardMaterial({ color: 0xc4483a, roughness: 0.44 });
    this.sideBMat = new THREE.MeshStandardMaterial({ color: 0xc4483a, roughness: 0.44 });
    this.sideEdgeMat = new THREE.MeshStandardMaterial({ color: 0x9c3d30, roughness: 0.52 });
    const cutOffsets: Array<[number, number, number, number]> = [
      [-0.2, 0.02, 0.32, 0.22],
      [0.16, -0.06, 0.26, 0.2],
      [0.02, 0.18, 0.22, 0.16],
    ];
    for (const [mx, mz, sx, sz] of cutOffsets) {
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
    this.grillMeatGroup.position.set(0, 0.55, 0);
    this.grillMeatGroup.visible = false;
    fireGroup.add(this.grillMeatGroup);

    // Articulated 3D Stainless-Steel BBQ Tongs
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

    // Seasoning Sprinkle Particles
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

    // Enamel Camp Drip Kettle resting beside stones
    const kettle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.13, 0.18, 10),
      new THREE.MeshStandardMaterial({ color: 0x2d6a62, metalness: 0.38, roughness: 0.35 })
    );
    kettle.position.set(0.78, 0.09, -0.25);
    fireGroup.add(kettle);

    this.fireLight = new THREE.PointLight(0xff9234, 3.8, 16, 1.35);
    this.fireLight.position.set(0, 0.82, 0);
    fireGroup.add(this.fireLight);
    this.group.add(fireGroup);

    // =========================================================
    // 3. TIERED WOODEN CAMP BENCH / BLEACHER DECK (อัฒจันทร์ไม้แคมป์ปิ้ง) + SLATTED TABLE + CANVAS CHAIRS!
    // =========================================================
    // 2-Tier Slatted Wooden Camp Bench facing the fire on the left side!
    const benchGroup = new THREE.Group();
    benchGroup.position.set(-1.75, 0, 3.25);
    benchGroup.rotation.y = Math.PI / 2;
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.44), woodMat);
    tier1.position.set(0, 0.42, 0.22);
    tier1.castShadow = true;
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 0.44), woodMat);
    tier2.position.set(0, 0.78, -0.22);
    tier2.castShadow = true;
    for (const bx of [-0.72, 0.72]) {
      const legF = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.42), poleMat);
      legF.position.set(bx, 0.21, 0.22);
      const legB = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.42), poleMat);
      legB.position.set(bx, 0.39, -0.22);
      benchGroup.add(legF, legB);
    }
    benchGroup.add(tier1, tier2);
    this.group.add(benchGroup);

    // Slatted Folding Wooden Camp Table + Woven Canvas Chair on the right side!
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.05, 0.65), woodMat);
    tableTop.position.set(1.45, 0.56, 2.35);
    tableTop.castShadow = true;
    for (const [tx, tz] of [[1.0, 2.08], [1.9, 2.08], [1.0, 2.62], [1.9, 2.62]]) {
      const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), poleMat);
      tLeg.position.set(tx, 0.28, tz);
      this.group.add(tLeg);
    }
    this.group.add(tableTop);

    // Textured Canvas Overland Folding Camp Chair
    const chairTex = makeRipstopTentTex('#8e704c', '#5e472d');
    const chairMat = new THREE.MeshStandardMaterial({ map: chairTex.map, bumpMap: chairTex.bump, bumpScale: 0.02, roughness: 0.88 });
    const ch = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.52), chairMat);
    seat.position.y = 0.44;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.60, 0.06), chairMat);
    back.position.set(0, 0.73, -0.25);
    back.rotation.x = -0.16;
    for (const lx of [-0.26, 0.26]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.52), woodMat);
      arm.position.set(lx, 0.62, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), poleMat);
      leg.position.set(lx, 0.23, 0);
      ch.add(arm, leg);
    }
    ch.add(seat, back);
    ch.position.set(1.55, 0, 3.55);
    ch.rotation.y = -1.25;
    this.group.add(ch);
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
      this.grillMeatGroup.position.y = 0.55;
      this.spiceParticles.visible = false;
      return;
    }
    this.rawMeatColor.setHex(rawHex);
    this.applyCookColor(this.sideAMat, sideAProg);
    this.applyCookColor(this.sideBMat, sideBProg);
    this.applyCookColor(this.sideEdgeMat, Math.max(sideAProg, sideBProg) * 0.85);
  }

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
    const firePos = new THREE.Vector3(0, 0.5, 3.25).applyMatrix4(this.group.matrixWorld);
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
    const boost = this.grillingActive ? (isFlipping ? 1.5 : 1.25) : 1.0;

    // Multi-layered realistic dancing campfire flames + pulsing ember bed + rising sparks!
    const f1 = (0.9 + Math.sin(elapsed * 11.5) * 0.14 + Math.cos(elapsed * 19) * 0.07) * boost;
    const f2 = (0.88 + Math.cos(elapsed * 14.2) * 0.16) * boost;
    this.flameOuter.scale.set(0.95 + Math.sin(elapsed * 8.5) * 0.1, f1, 0.95 + Math.cos(elapsed * 9.2) * 0.1);
    this.flameOuter.rotation.y = elapsed * 1.2;
    this.flameMid.scale.set(0.92 + Math.cos(elapsed * 12) * 0.12, f2, 0.92);
    this.flameMid.rotation.z = Math.sin(elapsed * 10) * 0.08;
    this.flameCore.scale.set(1.0, 0.85 + Math.sin(elapsed * 16) * 0.2, 1.0);
    this.emberBedMat.emissiveIntensity = 1.35 + Math.sin(elapsed * 4.5) * 0.45;
    this.fireLight.intensity = 3.2 + f1 * 1.4;

    // Animate rising fire sparks
    const pos = this.sparkPositions;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] += Math.sin(elapsed * 3.5 + i) * 0.18 * dt;
      pos[i + 1] += (0.75 + (i % 5) * 0.12) * dt;
      if (pos[i + 1] > 1.75) {
        pos[i] = (Math.random() - 0.5) * 0.38;
        pos[i + 1] = 0.22;
        pos[i + 2] = (Math.random() - 0.5) * 0.38;
      }
    }
    (this.sparkPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;

    if (this.grillingActive) {
      if (isFlipping) {
        this.flipAnimProgress = Math.min(1, this.flipAnimProgress + dt * 2.15);
        const t = this.flipAnimProgress;
        const lift = Math.sin(t * Math.PI) * 0.42;
        const prevAngle = (this.currentFlipTurns - 1) * Math.PI;
        const rotX = prevAngle + THREE.MathUtils.smoothstep(t, 0.18, 0.84) * Math.PI;

        this.grillMeatGroup.position.y = 0.55 + lift;
        this.grillMeatGroup.rotation.x = rotX;
        for (const p of this.grillMeatPieces) {
          p.rotation.z = Math.sin(t * Math.PI) * 0.22;
        }

        const pinch = Math.sin(t * Math.PI);
        this.tongsGroup.position.set(
          THREE.MathUtils.lerp(0.32, 0.04, pinch),
          0.57 + lift + 0.08 * (1 - pinch),
          THREE.MathUtils.lerp(0.38, 0.12, pinch)
        );
        this.tongsGroup.rotation.z = Math.sin(t * Math.PI) * 1.35;
        this.tongsUpper.rotation.x = THREE.MathUtils.lerp(0.14, 0.02, pinch);
        this.tongsLower.rotation.x = THREE.MathUtils.lerp(-0.14, -0.02, pinch);
      } else {
        this.grillMeatGroup.position.y = 0.55 + Math.sin(elapsed * 22) * 0.007;
        this.grillMeatGroup.rotation.x = this.currentFlipTurns * Math.PI;
        this.tongsGroup.position.set(0.30, 0.85 + Math.sin(elapsed * 2.5) * 0.03, 0.36);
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
