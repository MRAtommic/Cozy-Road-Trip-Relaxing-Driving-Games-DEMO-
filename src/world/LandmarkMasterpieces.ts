import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { displaceRockGeometry } from '../graphics/Noise';
import { createWaterShaderMaterial } from '../graphics/WaterShader';
import { createVolumetricConeMaterial } from '../graphics/VolumetricLight';
import { buildInstancedCoconutPalms, PalmPlacement } from '../graphics/CoconutPalm';
import { createParkWoodenSign, createSignCanvasTexture } from './SignFactory';
import { WorldHotspot } from './OpenWorld';

export interface LandmarkMasterpiecesHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    isNight: boolean,
    sunDir: THREE.Vector3,
    fogColor: THREE.Color,
    fogDensity: number
  ) => void;
}

/**
 * Helper: Builds a glowing warm cafe string-light festoon between 2 points (Emissive + Bloom!)
 */
function buildStringLights(
  a: THREE.Vector3,
  b: THREE.Vector3,
  bulbs: number,
  sag: number,
  bulbMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= bulbs; i++) {
    const t = i / bulbs;
    const p = new THREE.Vector3().lerpVectors(a, b, t);
    p.y -= Math.sin(t * Math.PI) * sag;
    pts.push(p);
    if (i > 0 && i < bulbs) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
      orb.position.copy(p);
      g.add(orb);
    }
  }
  const wire = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineBasicMaterial({ color: 0x1c1f24, transparent: true, opacity: 0.85 })
  );
  g.add(wire);
  return g;
}

/**
 * Helper: Instanced Tropical Ornamental Shrubs & Flowering Bushes around a landmark (1 draw call!)
 */
function buildInstancedGardenFoliage(
  spots: Array<{ x: number; y: number; z: number; s: number }>,
  leafColor: number,
  blossomColor: number
): THREE.Group {
  const g = new THREE.Group();
  const dummy = new THREE.Object3D();
  const bushGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(0.65, 1), 3.3, 0.24, false);
  bushGeo.scale(1.25, 0.72, 1.25);
  const bushMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.86 });
  const flowerGeo = new THREE.SphereGeometry(0.14, 6, 5);
  const flowerMat = new THREE.MeshStandardMaterial({
    color: blossomColor,
    emissive: blossomColor,
    emissiveIntensity: 0.18,
    roughness: 0.55,
  });

  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, spots.length);
  const flInst = new THREE.InstancedMesh(flowerGeo, flowerMat, spots.length * 3);
  bushInst.castShadow = true;
  bushInst.receiveShadow = true;

  spots.forEach((sp, i) => {
    dummy.position.set(sp.x, sp.y + 0.32 * sp.s, sp.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(sp.s);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);

    for (let k = 0; k < 3; k++) {
      const ang = i * 1.7 + k * 2.1;
      dummy.position.set(
        sp.x + Math.cos(ang) * 0.44 * sp.s,
        sp.y + (0.55 + (k % 2) * 0.14) * sp.s,
        sp.z + Math.sin(ang) * 0.44 * sp.s
      );
      dummy.scale.setScalar(sp.s * (0.85 + k * 0.15));
      dummy.updateMatrix();
      flInst.setMatrixAt(i * 3 + k, dummy.matrix);
    }
  });
  bushInst.instanceMatrix.needsUpdate = true;
  flInst.instanceMatrix.needsUpdate = true;
  g.add(bushInst, flInst);
  return g;
}

/**
 * Helper: Soft Ambient Floating Particle Cloud (incense motes, mountain mist glints, sunset fireflies!)
 */
function buildLandmarkParticles(
  center: THREE.Vector3,
  spreadX: number,
  spreadY: number,
  spreadZ: number,
  count: number,
  colorHex: number,
  size: number
): { points: THREE.Points; basePositions: Float32Array } {
  const pos = new Float32Array(count * 3);
  const base = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const x = center.x + (Math.random() - 0.5) * spreadX;
    const y = center.y + Math.random() * spreadY;
    const z = center.z + (Math.random() - 0.5) * spreadZ;
    pos[i * 3] = base[i * 3] = x;
    pos[i * 3 + 1] = base[i * 3 + 1] = y;
    pos[i * 3 + 2] = base[i * 3 + 2] = z;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: colorHex,
    size,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return { points: new THREE.Points(geo, mat), basePositions: base };
}

/**
 * 10-PILLAR LANDMARK MASTERPIECES ACROSS ALL 4 SIGNATURE THAI DESTINATIONS:
 * 1) วัดผาสนธรรมาราม (Z=555): Sacred Lotus Water Shader Reflecting Pool, Golden Naga Balustrades, Oil Lamps, Sunbeam Halo & Incense Particles
 * 2) จุดชมวิวผาสน (Z=865): Cantilevered Glass Skywalk, Lanna Teak Pavilion, Noise-Displaced Cliff Promontory, Telescope, Illuminated Photo Arch & Mist Particles
 * 3) แหลมประภาคาร หาดทางไกล (Z=1560): Sculpted Rocky Cape, Architectural Lighthouse w/ Gallery & Rotating Volumetric Searchlight, Keeper Cottage & Beach Boardwalk
 * 4) แหลมชมตะวัน อ่าวใต้ (Z=3150): Amphitheater Terrace, Infinity Sunset Reflecting Pool (Water Shader), Grand Golden Sunset Arch, 2-Tier Thai Pavilion & Firefly Particles
 */
export function buildLandmarkMasterpieces(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): LandmarkMasterpiecesHandle {
  const group = new THREE.Group();
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

  const warmBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff0c4,
    emissive: 0xffb347,
    emissiveIntensity: 2.6,
    roughness: 0.25,
  });
  const neonGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffe69c,
    emissive: 0xf4b942,
    emissiveIntensity: 2.2,
    metalness: 0.4,
    roughness: 0.25,
  });
  const glassRailMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe7f5,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd2da, metalness: 0.82, roughness: 0.26 });
  const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x5c5b53, roughness: 0.94 });
  const mossRockMat = new THREE.MeshStandardMaterial({ color: 0x3b5934, roughness: 0.9 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x5c371d, roughness: 0.72 });
  const lannaRoofMat = new THREE.MeshStandardMaterial({ color: 0x8f2d1e, roughness: 0.52 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6b43a, metalness: 0.85, roughness: 0.22 });

  const waterUpdaters: Array<(e: number, s: THREE.Vector3, fc: THREE.Color, fd: number) => void> = [];
  const particleSystems: Array<{ points: THREE.Points; basePositions: Float32Array; speed: number; rise: number }> = [];
  const volMaterials: THREE.ShaderMaterial[] = [];

  // =========================================================================
  // 1. จุดชมวิวผาสน (PHA SON MOUNTAIN GLASS SKYWALK & LANNA PAVILION · Z = 865)
  // =========================================================================
  {
    const z = 865;
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const deckX = rx - 15.5;
    const mg = new THREE.Group();

    // Sculpted Noise-Displaced Cliff Promontory supporting the Skywalk!
    for (const [ox, oy, oz, sx, sy, sz, seed] of [
      [deckX - 8.5, ry - 4.2, z, 9.5, 6.2, 14.5, 2.4],
      [deckX - 11.0, ry - 6.0, z - 8.5, 7.2, 7.0, 7.5, 5.7],
      [deckX - 10.5, ry - 5.5, z + 9.0, 7.0, 6.5, 7.8, 8.2],
    ]) {
      const crag = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), seed, 0.34, true), cliffRockMat);
      crag.position.set(ox, oy, oz);
      crag.scale.set(sx, sy, sz);
      crag.receiveShadow = true;
      mg.add(crag);
    }
    const mossRim = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), 6.9, 0.26, true), mossRockMat);
    mossRim.position.set(deckX - 6.5, ry - 1.1, z + 10.8);
    mossRim.scale.set(5.5, 1.8, 4.2);
    mg.add(mossRim);

    // Paved scenic parking terrace with stone curb edging
    const turnout = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.24, 34), mats.concrete);
    turnout.position.set(rx - 12.2, ry + 0.08, z);
    turnout.receiveShadow = true;
    mg.add(turnout);

    // Main Elevated Teakwood Viewing Promenade
    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.32, 22), mats.woodDeck);
    mainDeck.position.set(deckX - 5.2, ry + 0.32, z);
    mainDeck.castShadow = true;
    mainDeck.receiveShadow = true;
    mg.add(mainDeck);

    // Dramatic Semi-Circular CANTILEVERED GLASS SKYWALK Balcony jutting out over the mountain abyss!
    const skywalkBase = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.2, 0.28, 24, 1, false, Math.PI, Math.PI), steelMat);
    skywalkBase.position.set(deckX - 9.2, ry + 0.30, z);
    mg.add(skywalkBase);
    const skywalkGlassFloor = new THREE.Mesh(
      new THREE.CircleGeometry(5.25, 24, Math.PI * 0.5, Math.PI),
      new THREE.MeshPhysicalMaterial({
        color: 0xd8f3ff,
        roughness: 0.06,
        metalness: 0.15,
        transparent: true,
        opacity: 0.56,
        clearcoat: 1.0,
      })
    );
    skywalkGlassFloor.rotation.x = -Math.PI / 2;
    skywalkGlassFloor.position.set(deckX - 9.2, ry + 0.46, z);
    mg.add(skywalkGlassFloor);

    // Curved Stainless Steel Stanchions + Tempered Glass Balustrade around the entire Skywalk!
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.5 + (i / 10) * Math.PI;
      const px = deckX - 9.2 + Math.cos(a) * 5.35;
      const pz = z + Math.sin(a) * 5.35;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8), steelMat);
      post.position.set(px, ry + 1.02, pz);
      mg.add(post);
      const glowCap = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), warmBulbMat);
      glowCap.position.set(px, ry + 1.62, pz);
      mg.add(glowCap);
    }
    const curvedGlassRail = new THREE.Mesh(
      new THREE.CylinderGeometry(5.32, 5.32, 0.98, 22, 1, true, Math.PI, Math.PI),
      glassRailMat
    );
    curvedGlassRail.position.set(deckX - 9.2, ry + 0.96, z);
    mg.add(curvedGlassRail);
    const curvedHandrail = new THREE.Mesh(
      new THREE.TorusGeometry(5.34, 0.045, 8, 28, Math.PI),
      teakMat
    );
    curvedHandrail.rotation.x = Math.PI / 2;
    curvedHandrail.rotation.z = Math.PI / 2;
    curvedHandrail.position.set(deckX - 9.2, ry + 1.54, z);
    mg.add(curvedHandrail);

    // Northern Lanna 2-Tier Teakwood Viewing Sala Pavilion (ศาลาล้านนาชมทะเลหมอก) on South side of deck!
    const salaX = deckX - 5.2;
    const salaZ = z - 7.8;
    for (const sx of [-2.3, 2.3]) {
      for (const sz of [-2.3, 2.3]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 10), teakMat);
        col.position.set(salaX + sx, ry + 2.05, salaZ + sz);
        col.castShadow = true;
        mg.add(col);
      }
    }
    const r1 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.9, 4), lannaRoofMat);
    r1.position.set(salaX, ry + 4.35, salaZ);
    r1.rotation.y = Math.PI / 4;
    r1.castShadow = true;
    const r2 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.5, 4), lannaRoofMat);
    r2.position.set(salaX, ry + 5.5, salaZ);
    r2.rotation.y = Math.PI / 4;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.2, 8), goldMat);
    spire.position.set(salaX, ry + 6.6, salaZ);
    const salaLantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), warmBulbMat);
    salaLantern.position.set(salaX, ry + 3.45, salaZ);
    mg.add(r1, r2, spire, salaLantern);

    // Classic Coin-Operated Mountain Sightseeing Binocular Telescope on Skywalk tip!
    const teleX = deckX - 13.6;
    const telePost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.38, 10), steelMat);
    telePost.position.set(teleX, ry + 1.14, z);
    const teleHead = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.58, 12), steelMat);
    teleHead.rotation.z = Math.PI / 2 + 0.12;
    teleHead.position.set(teleX - 0.06, ry + 1.84, z);
    mg.add(telePost, teleHead);

    // Illuminated Arch Photo Landmark ("จุดชมวิวผาสน · 820 ม.") + Warm Cafe String Lights!
    const archX = deckX - 5.2;
    const archZ = z + 7.2;
    for (const sz of [-2.4, 2.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 5.0, 10), teakMat);
      p.position.set(archX, ry + 1.7, archZ + sz); // grounded cleanly through deck into cliff!
      p.castShadow = true;
      mg.add(p);
    }
    const archTex = createSignCanvasTexture(
      '#1e3529',
      '#f4d37e',
      [
        { text: 'จุดชมวิวผาสน · PHA SON SKYWALK', color: '#f4d37e', size: 32 },
        { text: 'ความสูง 820 ม. · จุดถ่ายรูปทะเลหมอก', color: '#f2ece0', size: 22 },
      ],
      640,
      140
    );
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 1.15, 5.2),
      [
        new THREE.MeshBasicMaterial({ map: archTex }),
        new THREE.MeshBasicMaterial({ map: archTex }),
        teakMat,
        teakMat,
        teakMat,
        teakMat,
      ]
    );
    archSign.position.set(archX, ry + 4.1, archZ);
    mg.add(archSign);

    // Warm Cafe Festoon String Lights linking Sala -> Photo Arch -> Skywalk!
    mg.add(
      buildStringLights(
        new THREE.Vector3(salaX, ry + 3.5, salaZ + 2.3),
        new THREE.Vector3(archX, ry + 3.7, archZ - 2.3),
        9,
        0.55,
        warmBulbMat
      )
    );

    // Volumetric Golden Mountain Sunbeam Cone bathing the Skywalk!
    const vMat = createVolumetricConeMaterial(0xffe7aa, 0.14);
    volMaterials.push(vMat);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 6.2, 24, 16, 1, true), vMat);
    beam.position.set(deckX - 9.5, ry + 11.0, z);
    beam.rotation.z = -0.22;
    mg.add(beam);

    // Instanced Mountain Hydrangea & Wildflower Garden along the viewing deck!
    const mGarden: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < 12; i++) {
      const gz = z - 11 + i * 2.0;
      mGarden.push({ x: deckX - 1.3, y: ry + 0.12, z: gz, s: 0.72 + (i % 3) * 0.15 });
    }
    mg.add(buildInstancedGardenFoliage(mGarden, 0x2d5434, 0x7ab8e8));

    // Floating Golden Mountain Mist / Pollen Sparkles!
    const mPart = buildLandmarkParticles(
      new THREE.Vector3(deckX - 8.5, ry + 0.8, z),
      14,
      6.5,
      20,
      isMobile ? 28 : 55,
      0xffe9b5,
      0.24
    );
    mg.add(mPart.points);
    particleSystems.push({ ...mPart, speed: 0.65, rise: 0.35 });

    hotspots.push({
      id: 'landmark_mountain',
      type: 'landmark',
      landmarkId: 'mountain_overlook',
      position: new THREE.Vector3(deckX - 7.5, ry, z),
      radius: 8.5,
      label: 'เช็กอินแลนด์มาร์ค "สกายวอล์ค จุดชมวิวผาสน"',
      sublabel: 'สกายวอล์คกระจกใส 820 ม. · ถ่ายรูป [P] สวยสุดในทริป!',
    });

    group.add(mg);
  }

  // =========================================================================
  // 2. แหลมประภาคาร หาดทางไกล (CAPE LIGHTHOUSE PROMONTORY + KEEPER COTTAGE · Z = 1560)
  // =========================================================================
  let lighthouseBeamPivot: THREE.Group | null = null;
  {
    const z = 1560;
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const lhX = rx + 25;
    const lg = new THREE.Group();

    // Sculpted Noise-Displaced Rocky Coastal Headland Promontory!
    for (const [ox, oy, oz, sx, sy, sz, seed] of [
      [lhX, ry - 0.6, z, 11.5, 3.6, 13.5, 3.1],
      [lhX + 6.5, ry - 1.4, z - 8.5, 7.5, 2.8, 7.2, 6.4],
      [lhX + 7.2, ry - 1.5, z + 9.2, 8.0, 2.6, 7.8, 9.1],
    ]) {
      const rock = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), seed, 0.32, true), cliffRockMat);
      rock.position.set(ox, oy, oz);
      rock.scale.set(sx, sy, sz);
      rock.receiveShadow = true;
      rock.castShadow = true;
      lg.add(rock);
    }

    // Scenic Timber Boardwalk Promenade connecting highway parking to Cape Lighthouse & Beach!
    const lot = new THREE.Mesh(new THREE.BoxGeometry(16, 0.22, 34), mats.concrete);
    lot.position.set(rx + 12, ry + 0.06, z);
    lot.receiveShadow = true;
    lg.add(lot);

    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(14, 0.24, 5.2), mats.woodDeck);
    boardwalk.position.set(rx + 18, ry + 0.35, z);
    boardwalk.receiveShadow = true;
    lg.add(boardwalk);

    // Warm Wooden Bollard Lanterns lining the coastal boardwalk
    for (const bx of [rx + 13, rx + 17, rx + 21]) {
      for (const bz of [z - 2.35, z + 2.35]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.95, 0.18), teakMat);
        post.position.set(bx, ry + 0.85, bz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), warmBulbMat);
        cap.position.set(bx, ry + 1.42, bz);
        lg.add(post, cap);
      }
    }

    // Architectural Coastal Lighthouse Tower (Octagonal Stone Plinth + Tapered Red/White Tower + Portholes + Iron Gallery!)
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.56 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc23828, roughness: 0.48 });
    const tealMat = new THREE.MeshStandardMaterial({ color: 0x1e6b7b, roughness: 0.58 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0x3b7a6c, metalness: 0.55, roughness: 0.38 });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 2.2, 8), mats.stoneWall);
    plinth.position.set(lhX, ry + 1.9, z);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    lg.add(plinth);

    const bands = [
      { y: 4.5, r1: 2.55, r2: 2.25, h: 3.1, m: whiteMat },
      { y: 7.6, r1: 2.25, r2: 1.98, h: 3.1, m: redMat },
      { y: 10.7, r1: 1.98, r2: 1.72, h: 3.1, m: whiteMat },
      { y: 13.8, r1: 1.72, r2: 1.50, h: 3.1, m: redMat },
      { y: 16.3, r1: 1.50, r2: 1.42, h: 2.0, m: whiteMat },
    ];
    for (const b of bands) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.r2, b.r1, b.h, 22), b.m);
      seg.position.set(lhX, ry + b.y, z);
      seg.castShadow = true;
      seg.receiveShadow = true;
      lg.add(seg);
    }

    // Glowing Arched Tower Windows + Entrance Door Frame
    for (const wy of [6.0, 10.7, 14.2]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 0.25), warmBulbMat);
      win.position.set(lhX - 2.1 + (wy - 6) * 0.06, ry + wy, z);
      lg.add(win);
    }

    // Cantilevered Cast-Iron Observation Gallery Balcony + 16 Stanchions + Lantern Room!
    const galleryDeck = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 1.95, 0.34, 22), mats.darkSteel);
    galleryDeck.position.set(lhX, ry + 17.45, z);
    lg.add(galleryDeck);

    const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.05, 8, 28), mats.darkSteel);
    galleryRail.rotation.x = Math.PI / 2;
    galleryRail.position.set(lhX, ry + 18.42, z);
    lg.add(galleryRail);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 6), mats.darkSteel);
      st.position.set(lhX + Math.cos(a) * 2.26, ry + 17.95, z + Math.sin(a) * 2.26);
      lg.add(st);
    }

    // Glowing Emissive Fresnel Lantern Core + Patina Copper Dome & Spire
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.38, 2.2, 18),
      new THREE.MeshStandardMaterial({
        color: 0xfff2c2,
        emissive: 0xffd268,
        emissiveIntensity: 3.4,
        roughness: 0.15,
      })
    );
    lanternGlass.position.set(lhX, ry + 18.7, z);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.52, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), copperMat);
    dome.position.set(lhX, ry + 19.75, z);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 2.2, 8), goldMat);
    rod.position.set(lhX, ry + 21.8, z);
    lg.add(lanternGlass, dome, rod);

    // LIVE ROTATING DUAL VOLUMETRIC LIGHTHOUSE SEARCHLIGHT BEAMS!
    lighthouseBeamPivot = new THREE.Group();
    lighthouseBeamPivot.position.set(lhX, ry + 18.8, z);
    const beamMat = createVolumetricConeMaterial(0xfff0b8, 0.24);
    volMaterials.push(beamMat);
    const coneGeo = new THREE.CylinderGeometry(0.55, 7.2, 54, 16, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, 27);
    const beam1 = new THREE.Mesh(coneGeo, beamMat);
    const beam2 = new THREE.Mesh(coneGeo, beamMat);
    beam2.rotation.y = Math.PI;
    lighthouseBeamPivot.add(beam1, beam2);
    lg.add(lighthouseBeamPivot);

    // Cozy White-and-Teal Lighthouse Keeper's Cottage beside the Tower!
    const cotX = lhX - 1.5;
    const cotZ = z - 8.2;
    const cotBody = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.4, 5.4), whiteMat);
    cotBody.position.set(cotX, ry + 2.4, cotZ);
    cotBody.castShadow = true;
    cotBody.receiveShadow = true;
    const cotRoof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.3, 4), redMat);
    cotRoof.position.set(cotX, ry + 5.2, cotZ);
    cotRoof.rotation.y = Math.PI / 4;
    cotRoof.castShadow = true;
    const cotDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 1.1), tealMat);
    cotDoor.position.set(cotX - 3.42, ry + 1.85, cotZ);
    const cotWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 1.3), warmBulbMat);
    cotWin.position.set(cotX - 3.42, ry + 2.45, cotZ + 1.65);
    lg.add(cotBody, cotRoof, cotDoor, cotWin);

    // Colorful Seaside Beach Umbrellas & Wooden Loungers on South Sand Spit!
    const umbColors = [0xd94b38, 0x268a9c, 0xe8ad38];
    for (let i = 0; i < 3; i++) {
      const ux = rx + 18 + i * 3.4;
      const uz = z + 9.5 + (i % 2) * 2.2;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.4, 6), teakMat);
      pole.position.set(ux, ry + 1.2, uz);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: umbColors[i], roughness: 0.72 })
      );
      canopy.position.set(ux, ry + 2.45, uz);
      canopy.castShadow = true;
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.25, 0.75), whiteMat);
      lounger.position.set(ux - 0.3, ry + 0.24, uz + 0.7);
      lg.add(pole, canopy, lounger);
    }

    // Coastal Landmark Wooden Sign
    const lhSign = createParkWoodenSign('#1b5869', 'แหลมประภาคาร · หาดทางไกล', 'CAPE LIGHTHOUSE · จุดชมทะเลอ่าวไทย', 3.8, 1.5);
    lhSign.position.set(rx + 12.2, ry + 0.1, z - 8.5);
    lhSign.rotation.y = -Math.PI / 2;
    lg.add(lhSign);

    // Instanced Coastal Palms & Hibiscus framing the Cape!
    const capePalms: PalmPlacement[] = [
      { x: rx + 13.5, y: ry + 0.1, z: z + 14.5, scale: 1.05, yaw: -0.4 },
      { x: rx + 17.5, y: ry + 0.1, z: z - 14.2, scale: 1.12, yaw: 0.3 },
      { x: lhX - 5.5, y: ry + 0.4, z: z + 11.5, scale: 0.96, yaw: -0.6 },
    ];
    lg.add(buildInstancedCoconutPalms(capePalms));

    const lhPart = buildLandmarkParticles(
      new THREE.Vector3(lhX, ry + 2.0, z),
      20,
      10,
      24,
      isMobile ? 24 : 48,
      0xd8f5ff,
      0.22
    );
    lg.add(lhPart.points);
    particleSystems.push({ ...lhPart, speed: 0.9, rise: 0.25 });

    colliders.push(
      new THREE.Box3(new THREE.Vector3(lhX - 3.6, ry, z - 3.6), new THREE.Vector3(lhX + 3.6, ry + 20, z + 3.6)),
      new THREE.Box3(new THREE.Vector3(cotX - 3.6, ry, cotZ - 3.0), new THREE.Vector3(cotX + 3.6, ry + 6, cotZ + 3.0))
    );

    hotspots.push({
      id: 'landmark_lighthouse',
      type: 'landmark',
      landmarkId: 'coastal_lighthouse',
      position: new THREE.Vector3(rx + 17, ry, z),
      radius: 9.0,
      label: 'เช็กอินแลนด์มาร์ค "แหลมประภาคาร หาดทางไกล"',
      sublabel: 'ประภาคารไฟหมุนริมโขดหิน · ถ่ายรูป [P] สุดปัง!',
    });

    group.add(lg);
  }

  // =========================================================================
  // 3. แหลมชมตะวัน อ่าวใต้ (GRAND SUNSET CAPE · INFINITY POOL & GOLDEN ARCH · Z = 3150)
  // =========================================================================
  {
    const z = 3150;
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const sg = new THREE.Group();

    // Sculpted Limestone Cliff Base framing the 3.4km Grand Finale Cape!
    for (const [ox, oy, oz, sx, sy, sz, seed] of [
      [rx + 26, ry - 3.6, z + 12, 9.5, 5.0, 9.5, 4.1],
      [rx + 25, ry - 3.8, z - 14, 8.5, 4.8, 8.5, 7.6],
    ]) {
      const rock = new THREE.Mesh(displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), seed, 0.34, true), cliffRockMat);
      rock.position.set(ox, oy, oz);
      rock.scale.set(sx, sy, sz);
      sg.add(rock);
    }

    // Reflecting Sunset Infinity Tide-Pool (Real Animated GLSL Water Shader mirroring the golden sky!)
    const poolShader = createWaterShaderMaterial({
      shallowColor: 0x3eb8c4,
      deepColor: 0x175a72,
      waveAmp: 0.04,
      isPond: true,
    });
    waterUpdaters.push((e, s, fc, fd) => poolShader.update(e, s, fc, fd));
    const poolFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 11.4), mats.stoneWall);
    poolFrame.position.set(rx + 22.5, ry + 0.28, z - 7.5);
    const poolWater = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 10.6), poolShader.material);
    poolWater.rotation.x = -Math.PI / 2;
    poolWater.position.set(rx + 22.5, ry + 0.54, z - 7.5);
    sg.add(poolFrame, poolWater);

    // ICONIC GRAND GOLDEN SUNSET PHOTO RING ARCH (วงแหวนสุริยันสีทองหันหน้าสู่เกาะทางไกล!)
    const ringX = rx + 25.5;
    const ringZ = z - 7.5;
    const sunRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.24, 14, 40), neonGoldMat);
    sunRing.rotation.y = Math.PI / 2;
    sunRing.position.set(ringX, ry + 3.45, ringZ);
    sunRing.castShadow = true;
    const ringBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.6, 4.2), mats.stoneWall);
    ringBase.position.set(ringX, ry + 0.45, ringZ);
    sg.add(sunRing, ringBase);

    // Warm Cafe String Lights draped across Sunset Cape terrace!
    sg.add(
      buildStringLights(
        new THREE.Vector3(rx + 18, ry + 3.6, z + 4),
        new THREE.Vector3(ringX, ry + 4.4, ringZ + 3.0),
        9,
        0.65,
        warmBulbMat
      ),
      buildStringLights(
        new THREE.Vector3(rx + 18, ry + 3.6, z + 12),
        new THREE.Vector3(rx + 24, ry + 3.6, z + 12),
        6,
        0.4,
        warmBulbMat
      )
    );

    // Volumetric Golden Sunset Glow Cone through the Sun Ring!
    const sunBeamMat = createVolumetricConeMaterial(0xffc978, 0.16);
    volMaterials.push(sunBeamMat);
    const sunBeam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 7.2, 22, 16, 1, true), sunBeamMat);
    sunBeam.position.set(ringX - 2.0, ry + 9.5, ringZ);
    sunBeam.rotation.z = 0.28;
    sg.add(sunBeam);

    // Instanced Tropical Frangipani & Hibiscus Terrace Garden + Golden Evening Fireflies!
    const bayGarden: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < 10; i++) {
      bayGarden.push({ x: rx + 10.5, y: ry + 0.12, z: z - 14 + i * 3.1, s: 0.78 + (i % 3) * 0.14 });
    }
    sg.add(buildInstancedGardenFoliage(bayGarden, 0x2a613a, 0xf2795c));

    const bayPart = buildLandmarkParticles(
      new THREE.Vector3(rx + 21, ry + 1.0, z),
      18,
      6.5,
      28,
      isMobile ? 28 : 60,
      0xffd670,
      0.26
    );
    sg.add(bayPart.points);
    particleSystems.push({ ...bayPart, speed: 0.8, rise: 0.28 });

    group.add(sg);
  }

  // =========================================================================
  // 4. วัดผาสนธรรมาราม (WAT PHA SON SACRED WATER POOL, NAGA & GOLDEN BLESSING MOTES · Z = 555)
  // =========================================================================
  {
    const z = 555;
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const tx = rx + 26;
    const tg = new THREE.Group();

    // Sacred Lotus Reflecting Pool (Water Shader!) right in front of the Giant Golden Buddha!
    const lotusShader = createWaterShaderMaterial({
      shallowColor: 0x2d8a86,
      deepColor: 0x11454a,
      waveAmp: 0.035,
      isPond: true,
    });
    waterUpdaters.push((e, s, fc, fd) => lotusShader.update(e, s, fc, fd));

    const poolWall = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.42, 11.2), new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.6 }));
    poolWall.position.set(tx + 0.5, ry + 0.24, z - 8);
    const poolSurf = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 10.4), lotusShader.material);
    poolSurf.rotation.x = -Math.PI / 2;
    poolSurf.position.set(tx + 0.5, ry + 0.48, z - 8);
    tg.add(poolWall, poolSurf);

    // Floating Golden-Pink Lotus Blossoms & Emissive Temple Oil-Lamp Candle Stands!
    const padMat = new THREE.MeshStandardMaterial({ color: 0x2d6b38, roughness: 0.72 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf29ab8, emissive: 0x54182c, emissiveIntensity: 0.25 });
    for (let i = 0; i < 8; i++) {
      const lx = tx + 0.5 + (i % 2 === 0 ? -1.2 : 1.2) + Math.sin(i * 2.1) * 0.6;
      const lz = z - 11.5 + i * 1.05;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.04, 10), padMat);
      pad.position.set(lx, ry + 0.50, lz);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 7), pinkMat);
      fl.rotation.x = Math.PI;
      fl.position.set(lx, ry + 0.64, lz);
      tg.add(pad, fl);
    }

    // Twin Sculpted Golden Naga Balustrades flanking the Ubosot Red Carpet Stairs (พญานาคบันไดโบสถ์)!
    const uboX = tx + 6;
    const uboZ = z + 10;
    for (const sz of [-1.7, 1.7]) {
      const nagaBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 2.2, 6, 10), goldMat);
      nagaBody.position.set(uboX - 6.6, ry + 0.75, uboZ + sz);
      nagaBody.rotation.z = 1.28;
      const nagaHood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.05, 6), goldMat);
      nagaHood.position.set(uboX - 7.7, ry + 1.25, uboZ + sz);
      const nagaCrest = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 }));
      nagaCrest.position.set(uboX - 7.7, ry + 1.82, uboZ + sz);
      tg.add(nagaBody, nagaHood, nagaCrest);
    }

    // Warm Glowing Temple Candle / Incense Offering Altar facing Buddha!
    const altar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.05, 3.4), teakMat);
    altar.position.set(tx - 3.6, ry + 0.58, z - 8);
    tg.add(altar);
    for (let ci = -2; ci <= 2; ci++) {
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 8), neonGoldMat);
      candle.position.set(tx - 3.6, ry + 1.28, z - 8 + ci * 0.55);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), warmBulbMat);
      flame.position.set(tx - 3.6, ry + 1.52, z - 8 + ci * 0.55);
      tg.add(candle, flame);
    }

    // Instanced Golden Marigold & Temple Garden Shrubs!
    const tGarden: Array<{ x: number; y: number; z: number; s: number }> = [];
    for (let i = 0; i < 10; i++) {
      tGarden.push({ x: rx + 11.2, y: ry + 0.1, z: z - 18 + i * 4.0, s: 0.76 + (i % 2) * 0.16 });
    }
    tg.add(buildInstancedGardenFoliage(tGarden, 0x2d5e32, 0xf5b82e));

    // Golden Blessing Motes & Rising Incense Particles around the Buddha & Altar!
    const tPart = buildLandmarkParticles(
      new THREE.Vector3(tx + 4.5, ry + 0.8, z - 8),
      14,
      8.5,
      14,
      isMobile ? 26 : 52,
      0xffe082,
      0.24
    );
    tg.add(tPart.points);
    particleSystems.push({ ...tPart, speed: 0.55, rise: 0.48 });

    group.add(tg);
  }

  const update = (
    elapsed: number,
    isNight: boolean,
    sunDir: THREE.Vector3,
    fogColor: THREE.Color,
    fogDensity: number
  ) => {
    // 1. Rotate Cape Lighthouse Volumetric Searchlight majestically!
    if (lighthouseBeamPivot) {
      lighthouseBeamPivot.rotation.y = elapsed * 0.65;
    }

    // 2. Boost warm emissive lanterns & volumetric shafts dynamically at dusk/night for Bloom!
    warmBulbMat.emissiveIntensity = isNight ? 4.2 : 1.8;
    neonGoldMat.emissiveIntensity = isNight ? 3.2 : 1.2;
    for (const vm of volMaterials) {
      if (vm.uniforms?.uOpacity) {
        vm.uniforms.uOpacity.value = isNight ? 0.34 : 0.14;
      }
    }

    // 3. Animate Landmark Reflecting Pools (Water Shader)!
    for (const upd of waterUpdaters) {
      upd(elapsed, sunDir, fogColor, fogDensity);
    }

    // 4. Gently drift & shimmer landmark particles (incense motes, mountain mist, sunset fireflies!)
    for (const ps of particleSystems) {
      const attr = ps.points.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const base = ps.basePositions;
      const count = arr.length / 3;
      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        arr[i3] = base[i3] + Math.sin(elapsed * ps.speed + i * 1.3) * 0.55;
        arr[i3 + 1] = base[i3 + 1] + ((elapsed * ps.rise + i * 0.37) % 4.2);
        arr[i3 + 2] = base[i3 + 2] + Math.cos(elapsed * ps.speed * 0.85 + i * 1.1) * 0.55;
      }
      attr.needsUpdate = true;
    }
  };

  return { group, update };
}
