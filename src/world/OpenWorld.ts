import * as THREE from 'three';
import { applyWetPuddleShader, GLOBAL_VISUAL_UNIFORMS, PBRMaterialSet } from './Textures';
import { spawnModel } from './ModelLibrary';
import { buildInstancedTrees } from './Trees';
import { buildThaiTempleComplex, buildTraditionalThaiHouse } from './ThaiLandmarks';
import {
  buildCanalBridgeAndRiceVillage,
  buildCommunityGasStation,
  buildDoiMokCafe,
  buildFishingVillageAndPier,
  buildHilltopCampTurnoff,
  buildSouthernSunsetBay,
  buildThaiCarWashBay,
  buildThaiVillageMarket,
} from './ThaiMarketAndBay';
import { createGasPylonSign, createParkWoodenSign } from './SignFactory';
import { createWaterShaderMaterial } from '../graphics/WaterShader';
import { displaceRockGeometry } from '../graphics/Noise';
import {
  getRoadCenterX,
  getRoadElevation,
  getTerrainHeight,
  ROAD_HALF_WIDTH,
  WORLD_Z_MAX,
} from './RoadSpline';

export interface WorldHotspot {
  id: string;
  type:
    | 'shop'
    | 'market'
    | 'fuel'
    | 'landmark'
    | 'garage'
    | 'job'
    | 'fish'
    | 'fortune'
    | 'coffee'
    | 'lantern'
    | 'beachcomb'
    | 'island'
    | 'carwash'
    | 'waterfall'
    | 'pet_dog'
    | 'rescue'
    | 'property'
    | 'sala'
    | 'police_station'
    | 'home_cook'
    | 'home_shower'
    | 'home_sofa'
    | 'home_bed'
    | 'home_upgrade'
    | 'harvest_veggies'
    | 'home_fridge'
    | 'home_laundry'
    | 'mookratha_party'
    | 'home_jacuzzi'
    | 'street_food';
  position: THREE.Vector3;
  radius: number;
  label: string;
  sublabel: string;
  landmarkId?: string;
  propertyId?: 'mountain_cabin' | 'beach_villa';
}

export interface OpenWorldResult {
  group: THREE.Group;
  farGroup: THREE.Group;
  colliders: THREE.Box3[];
  hotspots: WorldHotspot[];
  oceanMesh: THREE.Mesh;
  templePos: THREE.Vector3;
  mountainPos: THREE.Vector3;
  lighthouseBeaconPos: THREE.Vector3;
  updateWater: (elapsed: number, sunDir: THREE.Vector3, fogColor: THREE.Color, fogDensity: number) => void;
}

/**
 * Builds the continuous 3D curved asphalt ribbon & painted markings from Z = 210 to 1720
 * seamlessly continuing from CityZone's straight main road!
 */
function buildCurvedHighwayRibbon(mats: PBRMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const zStart = 210;
  const zEnd = WORLD_Z_MAX;
  const steps = 640;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const leftLinePos: number[] = [];
  const rightLinePos: number[] = [];
  const centerDashMatrices: THREE.Matrix4[] = [];

  for (let i = 0; i <= steps; i++) {
    const z = THREE.MathUtils.lerp(zStart, zEnd, i / steps);
    const cx = getRoadCenterX(z);
    const cy = getRoadElevation(z) + 0.04;

    // Approximate perpendicular vector on XZ
    const dx = getRoadCenterX(z + 1) - getRoadCenterX(z - 1);
    const len = Math.hypot(dx, 2);
    const perpX = 2 / len;
    const perpZ = -dx / len;

    const lx = cx - perpX * ROAD_HALF_WIDTH;
    const lz = z - perpZ * ROAD_HALF_WIDTH;
    const rx = cx + perpX * ROAD_HALF_WIDTH;
    const rz = z + perpZ * ROAD_HALF_WIDTH;

    positions.push(lx, cy, lz, rx, cy, rz);
    const vCoord = (z - zStart) * 0.16;
    uvs.push(0, vCoord, 2, vCoord);

    // Edge lines
    leftLinePos.push(cx - perpX * 4.95, cy + 0.015, z - perpZ * 4.95);
    leftLinePos.push(cx - perpX * 4.75, cy + 0.015, z - perpZ * 4.75);
    rightLinePos.push(cx + perpX * 4.75, cy + 0.015, z + perpZ * 4.75);
    rightLinePos.push(cx + perpX * 4.95, cy + 0.015, z + perpZ * 4.95);

    if (i < steps) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }

    // Center dashed yellow line every 2 steps
    if (i % 2 === 0 && i < steps) {
      const nextZ = THREE.MathUtils.lerp(zStart, zEnd, (i + 0.7) / steps);
      const nx = getRoadCenterX(nextZ);
      const ny = getRoadElevation(nextZ) + 0.055;
      const mid = new THREE.Vector3((cx + nx) / 2, (cy + 0.015 + ny) / 2, (z + nextZ) / 2);
      const dir = new THREE.Vector3(nx - cx, ny - (cy + 0.015), nextZ - z);
      const segLen = dir.length();
      dir.normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
      const mat = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(0.22, 0.02, segLen));
      centerDashMatrices.push(mat);
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const roadMat = mats.asphaltRoad.clone();
  if (roadMat.map) {
    roadMat.map = roadMat.map.clone();
    roadMat.map.repeat.set(1, 1);
    roadMat.map.needsUpdate = true;
  }
  applyWetPuddleShader(roadMat, 1.0);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.receiveShadow = true;
  g.add(roadMesh);

  // White shoulder strips
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xeae5d9, roughness: 0.7 });
  for (const pts of [leftLinePos, rightLinePos]) {
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    lg.setIndex(indices);
    lg.computeVertexNormals();
    const lm = new THREE.Mesh(lg, whiteMat);
    lm.receiveShadow = true;
    g.add(lm);
  }

  // Instanced dashed yellow centerline (1 draw call for entire 1.5km highway!)
  const dashGeo = new THREE.BoxGeometry(1, 1, 1);
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xdfb13f, roughness: 0.65 });
  const dashes = new THREE.InstancedMesh(dashGeo, yellowMat, centerDashMatrices.length);
  centerDashMatrices.forEach((m, idx) => dashes.setMatrixAt(idx, m));
  dashes.instanceMatrix.needsUpdate = true;
  g.add(dashes);

  // Instanced Mountain Guardrail Posts along Zone 3 mountain pass (stops cleanly before Concrete Tunnel Z=1040!)
  const postMatrices: THREE.Matrix4[] = [];
  for (let z = 600; z <= 1025; z += 10) {
    const cx = getRoadCenterX(z);
    const cy = getRoadElevation(z);
    for (const side of [-1, 1]) {
      const gx = cx + side * (ROAD_HALF_WIDTH + 0.65);
      postMatrices.push(new THREE.Matrix4().makeTranslation(gx, cy + 0.45, z));
    }
  }
  const postInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.9, 0.14),
    mats.darkSteel,
    postMatrices.length
  );
  postMatrices.forEach((m, idx) => postInst.setMatrixAt(idx, m));
  postInst.instanceMatrix.needsUpdate = true;
  g.add(postInst);

  return g;
}

/**
 * Continuous Sculpted 3D Terrain Mesh for Zones 2, 3 & 4 (Z = 220 to 1860, X = -260 to +280)
 * Vertex-colored cleanly: lush green valley -> deep pine mountain rock -> warm golden coastal sand!
 */
function buildSculptedTerrain(): THREE.Mesh {
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);
  const widthX = 560;
  const depthZ = 5560;
  const geo = new THREE.PlaneGeometry(widthX, depthZ, isMobile ? 56 : 96, isMobile ? 160 : 280);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const valleyGrass = new THREE.Color(0x52693c);
  const mountainPine = new THREE.Color(0x3a5235);
  const mountainRock = new THREE.Color(0x6c6e6a);
  const beachSand = new THREE.Color(0xdcc79c);
  const shoulderGravel = new THREE.Color(0x7c786e);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) + 10;
    const wz = pos.getZ(i) + 220 + depthZ / 2; // covers Z in [220, 1880]
    pos.setX(i, wx);
    pos.setZ(i, wz);

    const h = getTerrainHeight(wx, wz);
    pos.setY(i, h - 0.04);

    const roadX = getRoadCenterX(wz);
    const distRoad = Math.abs(wx - roadX);

    if (wz > 1185 && wx > roadX + 7) {
      // Golden dry beach sand + darker wet sand band near the water line!
      const sandBlend = THREE.MathUtils.smoothstep(wx - roadX, 8, 18);
      const wetBand = THREE.MathUtils.smoothstep(wx - roadX, 24, 34);
      tmp.copy(valleyGrass).lerp(beachSand, sandBlend).lerp(new THREE.Color(0xa6916b), wetBand * 0.72);
    } else if (distRoad < 9.2) {
      tmp.copy(shoulderGravel);
    } else if (h > 14) {
      // Slope-aware cliff & mossy ridge tinting
      const slopeCheck = Math.abs(getTerrainHeight(wx + 2.5, wz) - h) + Math.abs(getTerrainHeight(wx, wz + 2.5) - h);
      const rockT = THREE.MathUtils.clamp((h - 14) / 28 + slopeCheck * 0.22, 0, 1);
      tmp.copy(mountainPine).lerp(mountainRock, rockT);
    } else {
      const mt = THREE.MathUtils.smoothstep(wz, 480, 740);
      tmp.copy(valleyGrass).lerp(mountainPine, mt * 0.75);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  // Multi-Layer Photorealistic Mountain & Coastal Terrain PBR Textures (Grass + Stratified Cliff Rock + Beach Sand + Bump Relief!)
  const makeGrassLayerTex = () => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#bcc4b0';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const x = (i * 73) % 256;
      const y = (i * 139) % 256;
      const v = 165 + ((i * 29) % 72);
      ctx.fillStyle = `rgb(${v - 10},${v + 6},${v - 18})`;
      ctx.fillRect(x, y, 2 + (i % 3), 4 + (i % 5));
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  const makeRockStrataTex = () => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#9ea29c';
    ctx.fillRect(0, 0, 512, 512);
    // Horizontal layered limestone/granite geological strata bands!
    for (let y = 0; y < 512; y += 6) {
      const shade = 122 + Math.floor(Math.sin(y * 0.085) * 34 + Math.cos(y * 0.21) * 18);
      ctx.fillStyle = `rgb(${shade + 4},${shade + 2},${shade - 4})`;
      ctx.fillRect(0, y, 512, 6);
    }
    // Craggy vertical fissures, rock fractures & dark mossy cliff crevices
    for (let i = 0; i < 160; i++) {
      const x = (i * 89) % 512;
      const y = (i * 131) % 512;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(38, 42, 36, 0.52)' : 'rgba(218, 214, 202, 0.36)';
      ctx.lineWidth = 2 + (i % 4);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + ((i % 7) - 3) * 12, y + 24 + (i % 46));
      ctx.stroke();
    }
    // Mineral rock grain speckles
    for (let i = 0; i < 3600; i++) {
      const g = 90 + ((i * 43) % 130);
      ctx.fillStyle = `rgba(${g},${g},${g - 6},0.38)`;
      ctx.fillRect((i * 173) % 512, (i * 251) % 512, 3, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };

  const grassTex = makeGrassLayerTex();
  const rockTex = makeRockStrataTex();
  grassTex.repeat.set(110, 460);

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: grassTex,
    bumpMap: rockTex,
    bumpScale: 0.72,
    roughness: 0.94,
    metalness: 0.0,
  });

  // Inject True Multi-Layer Slope-Aware Tri-Planar Cliff Strata, Macro Meadow Variation & Wet Rain Sheen!
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRockTex = { value: rockTex };
    shader.uniforms.uWetness = GLOBAL_VISUAL_UNIFORMS.uWetness;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uRockTex;
        uniform float uWetness;
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Macro organic meadow/soil patch variation -> eliminates visible texture tiling across 5.6 km!
        float macroGrass = 0.88 + 0.22 * (sin(vTerrainWorldPos.x * 0.032 + sin(vTerrainWorldPos.z * 0.024) * 1.6) * 0.5 + 0.5);
        diffuseColor.rgb *= mix(vec3(0.94, 0.96, 0.88), vec3(1.06, 1.05, 0.96), macroGrass);

        // True Multi-Layer Mountain Blending: Lush Grass on flat terrain -> Stratified Cliff Rock on steep slopes & peaks!
        float slopeAmt = clamp(1.0 - vTerrainWorldNorm.y, 0.0, 1.0);
        float rockWeight = smoothstep(0.14, 0.42, slopeAmt) + smoothstep(16.0, 38.0, vTerrainWorldPos.y) * 0.45;
        rockWeight = clamp(rockWeight, 0.0, 0.92);
        // Tri-planar side-projected rock strata UV so steep cliffs NEVER stretch!
        vec2 rockUvX = vec2(vTerrainWorldPos.z * 0.045, vTerrainWorldPos.y * 0.085);
        vec2 rockUvZ = vec2(vTerrainWorldPos.x * 0.045, vTerrainWorldPos.y * 0.085);
        vec3 rockX = texture2D(uRockTex, rockUvX).rgb;
        vec3 rockZ = texture2D(uRockTex, rockUvZ).rgb;
        float blendXZ = abs(vTerrainWorldNorm.x) / (abs(vTerrainWorldNorm.x) + abs(vTerrainWorldNorm.z) + 0.001);
        vec3 rockLayer = mix(rockZ, rockX, blendXZ);
        // Subtle geological horizontal strata band modulation + lush mossy cliff crevice depth
        float strataBand = 0.84 + 0.16 * sin(vTerrainWorldPos.y * 1.18 + vTerrainWorldPos.z * 0.05);
        float mossRim = smoothstep(0.16, 0.34, vTerrainWorldNorm.y) * rockWeight * 0.26;
        vec3 rockFinal = mix(rockLayer * vec3(0.76, 0.74, 0.69) * strataBand, vec3(0.24, 0.38, 0.20), mossRim);
        diffuseColor.rgb = mix(diffuseColor.rgb, rockFinal, rockWeight);
        // Rich rain-soaked darkening on cliffs & soil
        diffuseColor.rgb *= mix(1.0, 0.72, uWetness * (0.45 + rockWeight * 0.55));`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        // Coastal wet-sand mirror glint near shoreline + glossy wet rock sheen during rain/storm!
        float shoreWet = step(1185.0, vTerrainWorldPos.z) * (1.0 - smoothstep(0.0, 1.35, vTerrainWorldPos.y));
        float rainSheen = uWetness * 0.48;
        roughnessFactor = mix(roughnessFactor, 0.16, clamp(shoreWet * 0.85 + rainSheen, 0.0, 0.88));`
      );
  };

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Zone 2: Highway Gas Station & Rest Stop (Z = 430, East side of road)
 */
function buildGasStationRestStop(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 430;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const baseX = rx + 21;

  // Wide concrete station forecourt connecting cleanly to the highway
  const pad = new THREE.Mesh(new THREE.BoxGeometry(36, 0.16, 62), mats.concrete);
  pad.position.set(rx + 20, ry + 0.06, z);
  pad.receiveShadow = true;
  g.add(pad);

  // Fuel Canopy (Highway Green & Warm Cream fascia)
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.9, 20),
    new THREE.MeshStandardMaterial({ color: 0x1e563b, roughness: 0.45 })
  );
  canopyRoof.position.set(baseX - 3, ry + 5.2, z - 4);
  canopyRoof.castShadow = true;
  g.add(canopyRoof);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(14.15, 0.22, 20.15),
    new THREE.MeshStandardMaterial({ color: 0xe6a23c, roughness: 0.4 })
  );
  stripe.position.set(baseX - 3, ry + 4.88, z - 4);
  g.add(stripe);

  // Canopy Columns + 2 Fuel Pump Islands
  for (const pz of [z - 9, z + 1]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.0, 0.55), mats.plasterWall);
    col.position.set(baseX - 3, ry + 2.5, pz);
    col.castShadow = true;
    g.add(col);

    // Concrete pump island
    const island = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 3.8), mats.concrete);
    island.position.set(baseX - 3, ry + 0.15, pz);
    g.add(island);

    // Detailed Fuel Dispenser Pump
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 1.85, 0.52),
      new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.35 })
    );
    pump.position.set(baseX - 3, ry + 1.15, pz + 1.1);
    pump.castShadow = true;
    g.add(pump);

    const screen = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.42, 0.38),
      new THREE.MeshBasicMaterial({ color: 0x1e2524 })
    );
    screen.position.set(baseX - 3, ry + 1.55, pz + 1.1);
    g.add(screen);

    // Solid collider around each fuel pump island & canopy column!
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(baseX - 3 - 0.85, ry - 0.5, pz - 2.0),
        new THREE.Vector3(baseX - 3 + 0.85, ry + 5.2, pz + 2.0)
      )
    );
  }

  // Station Rest Kiosk & Restroom Building
  const shop = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.2, 18), mats.brickWall);
  shop.position.set(baseX + 10.5, ry + 2.1, z);
  shop.castShadow = true;
  shop.receiveShadow = true;
  g.add(shop);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(baseX + 6.2, ry, z - 9),
      new THREE.Vector3(baseX + 14.8, ry + 4.5, z + 9)
    )
  );

  // Zero-Occlusion Glowing Highway Rest Stop Pylon Sign + Digital Fuel Prices + solid collider!
  const pylon = createGasPylonSign('ปั๊มน้ำมัน ทางหลวง 104', 'ดีเซล · แก๊สโซฮอล์ · ล้างรถ', '#1e563b');
  pylon.position.set(rx + 8.5, ry + 0.08, z - 24);
  g.add(pylon);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(rx + 6.5, ry - 0.5, z - 24.5),
      new THREE.Vector3(rx + 10.5, ry + 9.0, z - 23.5)
    )
  );

  // Realistic 3D Thai Car Wash Bay Building right behind Gas Station #1!
  const washBay1 = buildThaiCarWashBay(mats);
  washBay1.position.set(baseX - 3, ry + 0.08, z + 13);
  g.add(washBay1);
  hotspots.push({
    id: 'carwash_station_1',
    type: 'carwash',
    position: new THREE.Vector3(baseX - 3, ry, z + 13),
    radius: 7.5,
    label: 'เข้าโรงล้างรถอัดฉีด (ล้างรถจริง ฿60)',
    sublabel: 'ลากสายยางฉีดน้ำ -> ขัดฟองน้ำ -> ล้างสะอาดเงาวับ!',
  });

  // Poly Haven outdoor wooden benches & lamp at the rest stop
  spawnModel(g, '/assets/models/ph/painted_wooden_bench/painted_wooden_bench_1k.gltf', {
    position: new THREE.Vector3(baseX + 5.0, ry + 0.14, z + 13),
    rotationY: -Math.PI / 2,
    targetHeight: 0.88,
  });
  spawnModel(g, '/assets/models/ph/street_lamp_01/street_lamp_01_1k.gltf', {
    position: new THREE.Vector3(rx + 9.2, ry + 0.14, z + 20),
    targetHeight: 6.4,
  });

  // Warm canopy glow
  const glow = new THREE.PointLight(0xffe1b0, 3.2, 26, 1.5);
  glow.position.set(baseX - 3, ry + 4.5, z - 4);
  g.add(glow);

  // Fueling Hotspot right beside the fuel pumps (works on foot OR directly from inside your car!)
  hotspots.push({
    id: 'gas_station_104',
    type: 'fuel',
    position: new THREE.Vector3(baseX - 5.5, ry, z - 4),
    radius: 7.0,
    label: 'เติมน้ำมันเต็มถัง (฿36/ลิตร)',
    sublabel: 'ปั๊มน้ำมันและจุดพักรถ ทางหลวง 104',
  });

  return g;
}

/**
 * Zone 3: Pine Mountain Overlook Pull-Out & Landmark Viewing Deck (Z = 865, Y = +24m)
 */
function buildMountainOverlook(
  mats: PBRMaterialSet,
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 865;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const deckX = rx - 15.5;

  // Scenic parking turnout apron
  const turnout = new THREE.Mesh(new THREE.BoxGeometry(16, 0.2, 34), mats.concrete);
  turnout.position.set(rx - 12, ry + 0.04, z);
  turnout.receiveShadow = true;
  g.add(turnout);

  // Elevated Timber Viewing Deck cantilevered toward the mountain vista
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.28, 15), mats.woodDeck);
  deck.position.set(deckX - 5.5, ry + 0.25, z);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Timber safety railing along viewing edge
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 14.8), mats.warmTimber);
  rail.position.set(deckX - 9.1, ry + 0.85, z);
  g.add(rail);

  // Landmark Wooden Signboard ("จุดชมวิวผาสน · ความสูง 820 ม." — Zero pole-through-text + National Park roof!)
  const board = createParkWoodenSign('#2c3a2d', 'จุดชมวิวผาสน', 'LANDMARK · ความสูง 820 ม.', 3.2, 1.45, mats.warmTimber);
  board.position.set(deckX - 2.2, ry + 0.08, z - 3.8);
  board.rotation.y = Math.PI / 2;
  g.add(board);

  spawnModel(g, '/assets/models/ph/painted_wooden_bench/painted_wooden_bench_1k.gltf', {
    position: new THREE.Vector3(deckX - 5.0, ry + 0.39, z + 3.2),
    rotationY: -Math.PI / 2,
    targetHeight: 0.86,
  });

  hotspots.push({
    id: 'landmark_mountain',
    type: 'landmark',
    landmarkId: 'mountain_overlook',
    position: new THREE.Vector3(deckX - 3.5, ry, z),
    radius: 6.5,
    label: 'เช็กอินแลนด์มาร์ค "จุดชมวิวผาสน"',
    sublabel: 'บันทึกความทรงจำบนยอดเขาป่าสนลงสมุดเดินทาง',
  });

  return g;
}

/**
 * Zone 4: Animated Turquoise Ocean + Red-and-White Coastal Lighthouse Landmark (Z = 1560)
 */
function buildCoastalLighthouseAndOcean(
  _mats: PBRMaterialSet
): {
  group: THREE.Group;
  oceanMesh: THREE.Mesh;
  beaconPos: THREE.Vector3;
  updateWater: (elapsed: number, sunDir: THREE.Vector3, fogColor: THREE.Color, fogDensity: number) => void;
} {
  const g = new THREE.Group();

  // Custom GLSL Ocean Water Shader (animated multi-wave displacement + Fresnel reflection + foam + sun glints!)
  const oceanShader = createWaterShaderMaterial({
    shallowColor: 0x2ca9b8,
    deepColor: 0x0b425e,
    waveAmp: 0.24,
    foamEdgeX: 38.0,
    isPond: false,
  });
  const oceanGeo = new THREE.PlaneGeometry(780, 2850, 48, 92);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanShader.material);
  oceanMesh.position.set(390, -0.35, 2450);
  g.add(oceanMesh);

  // Noise-Displaced Limestone Sea Stacks rising dramatically out of the ocean!
  const seaStackMat = new THREE.MeshStandardMaterial({ color: 0x626058, roughness: 0.94 });
  for (const [sx, sz, sScale, seed] of [
    [138, 1340, 14, 2.3],
    [172, 1520, 18, 5.1],
    [118, 1660, 11, 8.7],
  ]) {
    const stackGeo = displaceRockGeometry(new THREE.IcosahedronGeometry(1.0, 2), seed, 0.36, true);
    const stack = new THREE.Mesh(stackGeo, seaStackMat);
    stack.position.set(sx, sScale * 0.35, sz);
    stack.scale.set(sScale * 0.85, sScale * 1.45, sScale * 0.9);
    g.add(stack);
  }

  // Also add a scenic Countryside Reflective Lotus Pond (Zone 2, west of highway at Z = 335)!
  const pondShader = createWaterShaderMaterial({
    shallowColor: 0x3b8f8c,
    deepColor: 0x164a54,
    waveAmp: 0.06,
    isPond: true,
  });
  const pondX = getRoadCenterX(335) - 24;
  const pondY = getTerrainHeight(pondX, 335) + 0.12;
  const pondMesh = new THREE.Mesh(new THREE.CircleGeometry(11.5, 28), pondShader.material);
  pondMesh.rotation.x = -Math.PI / 2;
  pondMesh.position.set(pondX, pondY, 335);
  g.add(pondMesh);

  const updateWater = (
    elapsed: number,
    sunDir: THREE.Vector3,
    fogColor: THREE.Color,
    fogDensity: number
  ) => {
    oceanShader.update(elapsed, sunDir, fogColor, fogDensity);
    pondShader.update(elapsed, sunDir, fogColor, fogDensity);
  };

  // Coastal Lighthouse Promontory, Keeper Cottage & Rotating Beam are built in LandmarkMasterpieces.ts (10-Pillar Upgrade!)
  const z = 1560;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const lhX = rx + 25;

  return {
    group: g,
    oceanMesh,
    beaconPos: new THREE.Vector3(lhX, ry + 18.8, z),
    updateWater,
  };
}

export function buildOpenWorld(mats: PBRMaterialSet): OpenWorldResult {
  const group = new THREE.Group();
  const farGroup = new THREE.Group();
  group.add(farGroup);
  const colliders: THREE.Box3[] = [];
  const hotspots: WorldHotspot[] = [
    // Walk-In Mini-Mart Shop Hotspot in Zone 1 City!
    {
      id: 'city_minimart',
      type: 'shop',
      position: new THREE.Vector3(-10.2, 0, 36),
      radius: 5.2,
      label: 'เข้ามินิมาร์ท ชานเมือง (ซื้อเสบียง & วัตถุดิบ)',
      sublabel: 'ซื้อข้าวกล่อง น้ำดื่ม กาแฟสด เนื้อย่าง ถ่านก่อไฟ ใส่รถ',
    },
    // Roadside Overland Garage 360° Customization Hotspot!
    {
      id: 'city_garage',
      type: 'garage',
      position: new THREE.Vector3(-10.5, 0, 184),
      radius: 6.4,
      label: 'แต่งรถที่อู่ Overland 360°',
      sublabel: 'เปลี่ยนสี ล้อแม็ก ยกสูง เต็นท์หลังคา กันสาด สปอตไลท์',
    },
  ];

  // 1. Continuous Curved 1.5km Highway Ribbon (Z = 210..1720)
  group.add(buildCurvedHighwayRibbon(mats));

  // 2. Sculpted Multi-Zone 3D Terrain (Valley -> Pine Mountains -> Sandy Coast)
  group.add(buildSculptedTerrain());

  // 3. Zone 2: Thai Village Fresh Market + Gas Station + Traditional House + Thai Temple & Fortune Stick!
  farGroup.add(buildThaiVillageMarket(mats, colliders, hotspots));
  farGroup.add(buildGasStationRestStop(mats, colliders, hotspots));
  farGroup.add(buildTraditionalThaiHouse(getRoadCenterX(310) - 22, 310, 1, mats, colliders));
  farGroup.add(buildThaiTempleComplex(mats, colliders, hotspots));

  hotspots.push({
    id: 'temple_fortune',
    type: 'fortune',
    position: new THREE.Vector3(getRoadCenterX(555) + 21, getRoadElevation(555), 560),
    radius: 6.5,
    label: 'เสี่ยงเซียมซี วัดผาสนธรรมาราม',
    sublabel: 'เขย่ากระบอกไม้ไผ่ดูดวงการเดินทาง',
  });

  // 4. Zone 3: Pine Mountain Skywalk Overlook is built in LandmarkMasterpieces.ts (10-Pillar Upgrade!)

  // 5. Zone 4: Reflective Ocean & Sea Stacks (Lighthouse Promontory built in LandmarkMasterpieces.ts!)
  const coast = buildCoastalLighthouseAndOcean(mats);
  farGroup.add(coast.group);
  hotspots.push({
    id: 'pier_fishing',
    type: 'fish',
    position: new THREE.Vector3(getRoadCenterX(1450) + 52, 1.15, 1450),
    radius: 7.5,
    label: 'ตกปลาทะเลที่ปลายท่าเรือไม้',
    sublabel: 'จับปลากะพง/ปลาเก๋า/ปูม้า ขายรับเงิน ฿!',
  });

  // 6. Zone 5 Extended Southern Coastal Bay (3.4 km Total Highway!) + Offshore Island Excursion
  farGroup.add(buildSouthernSunsetBay(mats, colliders, hotspots));

  // 6b. Phase 2 Map Expansion: Canal Bridge, Rice Paddy Village, Hilltop Camp, Gas #2, Fishing Village, Gas #3!
  group.add(buildCanalBridgeAndRiceVillage(mats, colliders, hotspots));
  farGroup.add(buildHilltopCampTurnoff(mats, hotspots));
  farGroup.add(
    buildCommunityGasStation(
      1360,
      -1,
      'ปั๊มชุมชนตีนเขา #2',
      'เติมน้ำมัน · ซุ้มล้างรถอัดฉีด',
      true,
      mats,
      colliders,
      hotspots
    )
  );
  farGroup.add(buildFishingVillageAndPier(mats, colliders, hotspots));
  farGroup.add(
    buildCommunityGasStation(
      2720,
      -1,
      'ปั๊มชายทะเล อ่าวใต้ #3',
      'เติมน้ำมัน · ล้างรถอัดฉีด',
      true,
      mats,
      colliders,
      hotspots
    )
  );

  // 7. Zone 3 Hillside Drip Coffee Bar ("ดอยหมอก คาเฟ่" at Z = 930)
  farGroup.add(buildDoiMokCafe(mats, colliders, hotspots));

  // 8. Temple Sky Lantern Wish Release Hotspot (Courtyard Z = 562)
  hotspots.push({
    id: 'temple_lantern',
    type: 'lantern',
    position: new THREE.Vector3(getRoadCenterX(555) + 28, getRoadElevation(555), 564),
    radius: 6.5,
    label: 'ปล่อยโคมลอยขอพร (฿50)',
    sublabel: 'ลอยโคมสีทองขึ้นฟ้า · ลุ้นรับพรโชคลาภ +฿120–฿320',
  });

  // 9b. Interactive Thai Roadside Street Food Stalls (v88: Durian, Somtum, Boat Noodles!)
  const foodStalls: Array<{ id: string; z: number; offsetX: number; label: string; color: number }> = [
    { id: 'durian_stall', z: 420, offsetX: -11.2, label: 'แผงทุเรียนหมอนทองสุก (฿60)', color: 0xe6b82e },
    { id: 'somtum_stall', z: 810, offsetX: 11.4, label: 'รถเข็นส้มตำปูปลาร้า (฿60)', color: 0xc85a32 },
    { id: 'noodle_cart', z: 1320, offsetX: -11.2, label: 'ก๋วยเตี๋ยวเรืออยุธยา (฿60)', color: 0x1e563b },
  ];
  for (const st of foodStalls) {
    const fx = getRoadCenterX(st.z) + st.offsetX;
    const fy = Math.max(0.05, getTerrainHeight(fx, st.z));
    const cart = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.92, 0.95), mats.warmTimber);
    base.position.y = 0.56;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.25, 8), mats.darkSteel);
    pole.position.y = 1.45;
    const umb = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.55, 8),
      new THREE.MeshStandardMaterial({ color: st.color, roughness: 0.72 })
    );
    umb.position.y = 2.6;
    cart.add(base, pole, umb);
    cart.position.set(fx, fy, st.z);
    farGroup.add(cart);
    hotspots.push({
      id: st.id,
      type: 'street_food',
      position: new THREE.Vector3(fx, fy, st.z),
      radius: 4.5,
      label: st.label,
      sublabel: 'ซื้อแล้วถือขึ้นมากิน 3D ร้อนๆ ได้เลย!',
    });
  }

  // 9c. Zone 6 Expanded Thai Destinations & Events (Z = 3400..5600 -> 5.6 km Epic Highway!)
  const buildMiniMonument = (x: number, z: number, color: number, height: number) => {
    const y = Math.max(0, getTerrainHeight(x, z));
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.5, 16), mats.concrete);
    base.position.y = 0.25;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.5, height, 14),
      new THREE.MeshStandardMaterial({ color, roughness: 0.42 })
    );
    body.position.y = 0.5 + height / 2;
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    glow.position.y = 0.6 + height;
    g.add(base, body, glow);
    g.position.set(x, y, z);
    farGroup.add(g);
    return y;
  };

  // 1) Sunflower Field (ทุ่งทานตะวันยักษ์ Z=3620)
  const sfZ = 3620;
  const sfX = getRoadCenterX(sfZ) + 18;
  const sfY = Math.max(0, getTerrainHeight(sfX, sfZ));
  for (let i = 0; i < 24; i++) {
    const fx = sfX + ((i % 6) - 2.5) * 2.4;
    const fz = sfZ + (Math.floor(i / 6) - 1.5) * 2.4;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3b7a3e }));
    stem.position.set(fx, sfY + 0.7, fz);
    const bloom = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x996600, emissiveIntensity: 0.2 }));
    bloom.rotation.x = Math.PI / 2;
    bloom.position.set(fx, sfY + 1.45, fz);
    farGroup.add(stem, bloom);
  }
  hotspots.push({
    id: 'sunflower_field',
    type: 'landmark',
    landmarkId: 'sunflower_field',
    position: new THREE.Vector3(sfX, sfY, sfZ),
    radius: 10,
    label: 'เช็กอิน ทุ่งทานตะวันยักษ์ (กม.3.6)',
    sublabel: 'ถ่ายรูปกลางดอกไม้สีเหลืองทองสุดอลังการ!',
  });

  // 2) Ancient Floating Market (ตลาดน้ำโบราณ Z=3920)
  const fmZ = 3920;
  const fmX = getRoadCenterX(fmZ) - 16;
  const fmY = buildMiniMonument(fmX, fmZ, 0xb85a2b, 3.2);
  hotspots.push({
    id: 'floating_market',
    type: 'street_food',
    position: new THREE.Vector3(fmX, fmY, fmZ),
    radius: 8,
    label: 'ตลาดน้ำโบราณ · ก๋วยเตี๋ยวเรือ (฿60)',
    sublabel: 'แวะชิมของอร่อยริมคลอง + กิน 3D สดๆ!',
  });

  // 3) Natural Hot Springs Onsen (บ่อน้ำพุร้อนออนเซ็น Z=4240)
  const hsZ = 4240;
  const hsX = getRoadCenterX(hsZ) + 18;
  const hsY = Math.max(0, getTerrainHeight(hsX, hsZ));
  const pool = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 6.2, 0.4, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78, roughness: 0.08, clearcoat: 1.0 })
  );
  pool.position.set(hsX, hsY + 0.15, hsZ);
  farGroup.add(pool);
  hotspots.push({
    id: 'hot_spring',
    type: 'waterfall',
    position: new THREE.Vector3(hsX, hsY, hsZ),
    radius: 8.5,
    label: 'แช่บ่อน้ำพุร้อนออนเซ็นธรรมชาติ',
    sublabel: 'ฟื้นความสดชื่น พลังงาน & ความสะอาด 100%!',
  });

  // 4) Giant Wind Turbine Ridge (ทุ่งกังหันลมเขายายเที่ยง Z=4560)
  const wtZ = 4560;
  const wtX = getRoadCenterX(wtZ) - 22;
  for (let i = 0; i < 3; i++) {
    const tx = wtX - i * 16;
    const tz = wtZ + i * 24;
    const ty = Math.max(0, getTerrainHeight(tx, tz));
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 18, 12), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.3 }));
    tower.position.set(tx, ty + 9, tz);
    farGroup.add(tower);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.5, 0.18), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      const a = (b / 3) * Math.PI * 2;
      blade.position.set(tx + Math.sin(a) * 3.2, ty + 18 + Math.cos(a) * 3.2, tz + 0.6);
      blade.rotation.z = -a;
      farGroup.add(blade);
    }
  }
  hotspots.push({
    id: 'wind_turbines',
    type: 'landmark',
    landmarkId: 'wind_turbines',
    position: new THREE.Vector3(wtX, Math.max(0, getTerrainHeight(wtX, wtZ)), wtZ),
    radius: 12,
    label: 'เช็กอิน ทุ่งกังหันลมยักษ์ (กม.4.6)',
    sublabel: 'จุดชมวิวสันเขาสูงลมแรง อากาศเย็นสบาย!',
  });

  // 5) Glass Skywalk Overlook (สกายวอล์กกระจกใส Z=4860)
  const skZ = 4860;
  const skX = getRoadCenterX(skZ) + 18;
  const skY = Math.max(0, getTerrainHeight(skX, skZ));
  const skyDeck = new THREE.Mesh(
    new THREE.BoxGeometry(9, 0.25, 4.5),
    new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.52, roughness: 0.05, clearcoat: 1.0 })
  );
  skyDeck.position.set(skX, skY + 3.2, skZ);
  farGroup.add(skyDeck);
  hotspots.push({
    id: 'skywalk_glass',
    type: 'landmark',
    landmarkId: 'skywalk_glass',
    position: new THREE.Vector3(skX, skY, skZ),
    radius: 9,
    label: 'เช็กอิน สกายวอล์กกระจกใสผาเหนือ',
    sublabel: 'ถ่ายรูปมุมสูงเห็นวิวทะเลและหุบเขาสุดสายตา!',
  });

  // 6) Southern Cape Lighthouse Monument (แหลมใต้สุดสยาม 5.6 กม. Z=5480)
  const scZ = 5480;
  const scX = getRoadCenterX(scZ) + 14;
  const scY = buildMiniMonument(scX, scZ, 0xc85a32, 16);
  hotspots.push({
    id: 'southern_cape',
    type: 'landmark',
    landmarkId: 'southern_cape',
    position: new THREE.Vector3(scX, scY, scZ),
    radius: 14,
    label: 'พิชิตแหลมใต้สุดสยาม! (5.6 กม.)',
    sublabel: 'สุดขอบทางหลวง 104 · แลนด์มาร์คใหญ่แห่งปี!',
  });

  // 7) Southern Gas & Rest Stop #4 (Z=4080) & Sala #5 (Z=5100)
  hotspots.push({
    id: 'gas_south_4',
    type: 'fuel',
    position: new THREE.Vector3(getRoadCenterX(4080) + 14, getRoadElevation(4080), 4080),
    radius: 9,
    label: 'เติมน้ำมันปั๊มทางหลวง #4 [Y]',
    sublabel: 'เติมเต็มถังพร้อมเดินทางต่อสู่แหลมใต้ 5.6 กม.',
  });
  hotspots.push({
    id: 'elephant_camp_sala',
    type: 'sala',
    position: new THREE.Vector3(getRoadCenterX(5100) - 14, getRoadElevation(5100), 5100),
    radius: 9,
    label: 'จุดพักปางช้าง & ศาลาชมทะเล',
    sublabel: 'นั่งพักรับลมเย็น ฟื้นพลังงาน +35%',
  });

  // 9. Beachcombing Seashell & Sea-Glass Hunt Hotspot near Lighthouse Beach (Z = 1690)
  const bcZ = 1690;
  const bcX = getRoadCenterX(bcZ) + 22;
  const bcY = Math.max(0.1, getTerrainHeight(bcX, bcZ));
  const shellCluster = new THREE.Group();
  const shellColors = [0xffe7d1, 0xf2c2b0, 0x7fd1c7, 0xf4d37e];
  for (let i = 0; i < 6; i++) {
    const sh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: shellColors[i % shellColors.length], roughness: 0.35 })
    );
    sh.position.set(Math.cos(i * 1.1) * 1.8, 0.14, Math.sin(i * 1.3) * 1.6);
    sh.scale.set(1.2, 0.55, 0.9);
    shellCluster.add(sh);
  }
  shellCluster.position.set(bcX, bcY, bcZ);
  farGroup.add(shellCluster);
  hotspots.push({
    id: 'beach_seashells',
    type: 'beachcomb',
    position: new THREE.Vector3(bcX, bcY, bcZ),
    radius: 8.5,
    label: 'เดินเก็บเปลือกหอย & หินแก้วริมหาด',
    sublabel: 'ลุ้นเจอหอยสังข์ทอง ขายได้ +฿80–฿420!',
  });

  // 6. FAST INSTANCED PINE FOREST & VALLEY TREES (Zero lag, strictly clear of Concrete Tunnel Z=1015..1175!)
  const pines: Array<{ x: number; y: number; z: number; s: number }> = [];
  for (let z = 240; z <= 1015; z += 28) {
    const rx = getRoadCenterX(z);
    for (const side of [-1, 1]) {
      if (z > 375 && z < 485 && side === 1) continue; // keep gas station forecourt clear
      if (z > 515 && z < 598 && side === 1) continue; // keep Thai temple plaza clear
      if (z > 825 && z < 905 && side === -1) continue; // keep mountain overlook deck clear
      const offset = 12 + ((z * 13) % 18);
      const tx = rx + side * offset;
      const ty = getTerrainHeight(tx, z);
      pines.push({ x: tx, y: ty - 0.15, z, s: 1.0 + ((z % 5) * 0.14) });
    }
  }
  const coastalTrees: Array<{ x: number; y: number; z: number; s: number }> = [];
  for (let z = 1220; z <= 3260; z += 56) {
    const rx = getRoadCenterX(z);
    const tx = rx - 14 - (z % 8);
    coastalTrees.push({ x: tx, y: getTerrainHeight(tx, z) - 0.1, z, s: 1.25 });
  }
  group.add(buildInstancedTrees(pines, coastalTrees));

  for (let z = 1260; z <= 1650; z += 120) {
    const rx = getRoadCenterX(z);
    const bx = rx + 11.5;
    spawnModel(group, '/assets/models/ph/boulder_01/boulder_01_1k.gltf', {
      position: new THREE.Vector3(bx, getTerrainHeight(bx, z) - 0.1, z),
      rotationY: z * 0.3,
      targetHeight: 1.15,
      castShadow: false,
    });
  }

  const tx = getRoadCenterX(555) + 32;
  const ty = getRoadElevation(555);
  const mx = getRoadCenterX(865) - 15;
  const my = getRoadElevation(865);

  return {
    group,
    farGroup,
    colliders,
    hotspots,
    oceanMesh: coast.oceanMesh,
    templePos: new THREE.Vector3(tx, ty + 1.0, 548),
    mountainPos: new THREE.Vector3(mx, my + 0.5, 865),
    lighthouseBeaconPos: coast.beaconPos,
    updateWater: coast.updateWater,
  };
}
