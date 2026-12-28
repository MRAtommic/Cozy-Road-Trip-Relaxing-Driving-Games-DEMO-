import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation, getTerrainHeight, ROAD_HALF_WIDTH } from '../world/RoadSpline';
import { PBRMaterialSet } from '../world/Textures';
import { displaceRockGeometry } from './Noise';

function makeKmTexture(kmLabel: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2ede2';
  ctx.fillRect(0, 0, 128, 192);
  ctx.fillStyle = '#1b1d21';
  ctx.fillRect(0, 0, 128, 52);
  ctx.fillStyle = '#f2ede2';
  ctx.font = 'bold 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('104', 64, 36);
  ctx.fillStyle = '#1b1d21';
  ctx.font = 'bold 42px "JetBrains Mono", monospace';
  ctx.fillText(kmLabel, 64, 124);
  ctx.font = 'bold 18px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText('กม.', 64, 162);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeChevronTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e5b126';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#181a1c';
  ctx.beginPath();
  ctx.moveTo(22, 16);
  ctx.lineTo(66, 16);
  ctx.lineTo(108, 64);
  ctx.lineTo(66, 112);
  ctx.lineTo(22, 112);
  ctx.lineTo(64, 64);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Handcrafted Procedural Thai Roadside Resting Sala Pavilion (ศาลาพักทางไม้ทรงไทย)
 */
function buildThaiRoadsideSala(x: number, z: number, rotY: number, mats: PBRMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const teak = new THREE.MeshStandardMaterial({ color: 0x5c381f, roughness: 0.72 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b3320, roughness: 0.58 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a83c, metalness: 0.78, roughness: 0.28 });

  // Stone base floor + raised wooden bench deck
  const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.32, 4.2), mats.concrete);
  base.position.y = 0.16;
  base.receiveShadow = true;
  g.add(base);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.12, 3.5), mats.woodDeck);
  seat.position.y = 0.62;
  g.add(seat);

  // 4 carved teak pillars
  for (const px of [-1.7, 1.7]) {
    for (const pz of [-1.7, 1.7]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 8), teak);
      col.position.set(px, 1.55, pz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Two-tier Thai pyramid roof + pointed golden finial
  const r1 = new THREE.Mesh(new THREE.ConeGeometry(3.55, 1.65, 4), roofMat);
  r1.position.y = 3.55;
  r1.rotation.y = Math.PI / 4;
  r1.castShadow = true;
  g.add(r1);

  const r2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.25, 4), roofMat);
  r2.position.y = 4.45;
  r2.rotation.y = Math.PI / 4;
  g.add(r2);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.9, 8), goldMat);
  spire.position.y = 5.35;
  g.add(spire);

  // Warm hanging emissive lantern under roof eaves!
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffe4a6,
      emissive: 0xffb852,
      emissiveIntensity: 2.2,
    })
  );
  lantern.position.y = 2.68;
  g.add(lantern);

  const gy = getTerrainHeight(x, z);
  g.position.set(x, gy, z);
  g.rotation.y = rotY;
  return g;
}

/**
 * Procedural Coastal Wooden Pier / Jetty extending out over the turquoise Water Shader ocean!
 */
function buildCoastalWoodenPier(z: number, mats: PBRMaterialSet): THREE.Group {
  const g = new THREE.Group();
  const rx = getRoadCenterX(z);
  const startX = rx + 21;
  const deckY = 1.15;
  const length = 34;

  // Main timber plank walkway
  const deck = new THREE.Mesh(new THREE.BoxGeometry(length, 0.22, 4.4), mats.woodDeck);
  deck.position.set(startX + length / 2, deckY, z);
  deck.receiveShadow = true;
  deck.castShadow = true;
  g.add(deck);

  // Pilings anchored deep into seabed + emissive pier bollards!
  const postMat = new THREE.MeshStandardMaterial({ color: 0x422d1d, roughness: 0.92 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffb852,
    emissiveIntensity: 2.4,
  });
  for (let i = 0; i <= 6; i++) {
    const px = startX + i * 5.4;
    for (const sz of [-2.05, 2.05]) {
      const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 5.2, 8), postMat);
      piling.position.set(px, deckY - 1.7, z + sz);
      g.add(piling);
      if (i % 2 === 0) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), lampMat);
        cap.position.set(px, deckY + 1.0, z + sz);
        g.add(cap);
      }
    }
  }
  // End fishing gazebo deck platform
  const endDeck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.24, 8.6), mats.woodDeck);
  endDeck.position.set(startX + length + 3.0, deckY, z);
  endDeck.receiveShadow = true;
  g.add(endDeck);

  return g;
}

/**
 * Thai Roadside Concrete Utility Poles + Sweeping Catenary Power Lines along CityZone!
 */
function buildThaiUtilityPolesAndWires(): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x8d8d88, roughness: 0.9 });
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1c1d1f, transparent: true, opacity: 0.72 });

  const poleZs = [-36, 4, 44, 84, 124, 164, 204];
  const sideX = -9.6;

  for (let i = 0; i < poleZs.length; i++) {
    const pz = poleZs[i];
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.6, 0.24), concreteMat);
    pole.position.set(sideX, 4.3, pz);
    pole.castShadow = true;
    g.add(pole);

    // Crossbar arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.14), concreteMat);
    arm.position.set(sideX + 0.35, 7.9, pz);
    g.add(arm);

    // Draped catenary wires to next pole
    if (i < poleZs.length - 1) {
      const nz = poleZs[i + 1];
      for (const ox of [-0.4, 0.35, 1.1]) {
        const pts: THREE.Vector3[] = [];
        for (let s = 0; s <= 8; s++) {
          const t = s / 8;
          const sag = Math.sin(t * Math.PI) * 0.72;
          pts.push(new THREE.Vector3(sideX + ox, 7.9 - sag, THREE.MathUtils.lerp(pz, nz, t)));
        }
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        g.add(new THREE.Line(geo, wireMat));
      }
    }
  }
  return g;
}

export interface WorldEnhancementsHandle {
  group: THREE.Group;
  update: (elapsed: number, isNight: boolean) => void;
}

/**
 * Combines Instanced Foliage (with vertex wind sway), Procedural Thai Props,
 * Noise-Displaced Boulders, and Highway Emissive Cat-Eyes across the ENTIRE 1.75 km map!
 */
export function buildFoliageAndProceduralWorld(mats: PBRMaterialSet): WorldEnhancementsHandle {
  const group = new THREE.Group();
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

  // Shared wind time uniform injected cleanly into Instanced Foliage vertex shaders!
  const windUniform = { uWindTime: { value: 0 } };
  const makeWindMat = (color: number, roughness = 0.88) => {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniform.uWindTime;
      shader.vertexShader = `uniform float uWindTime;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        float sway = max(0.0, position.y) * 0.22;
        vec4 iPos = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed.x += sin(uWindTime * 2.1 + iPos.z * 0.14 + iPos.x * 0.11) * sway;
        transformed.z += cos(uWindTime * 1.6 + iPos.x * 0.16) * sway * 0.6;
        `
      );
    };
    return mat;
  };

  // --- 1. INSTANCED FOLIAGE: Wind-Swaying Grass Tufts & Roadside Shrubs (Zones 1-3) ---
  const grassCount = isMobile ? 220 : 520;
  const grassGeo = new THREE.ConeGeometry(0.28, 0.72, 4);
  grassGeo.translate(0, 0.36, 0);
  const grassMat = makeWindMat(0x527337, 0.94);
  const grassInst = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < grassCount; i++) {
    const z = 18 + ((i * 19.3) % 1160);
    const side = i % 2 === 0 ? -1 : 1;
    const rx = getRoadCenterX(z);
    const off = 8.4 + ((i * 7.7) % 24);
    const x = rx + side * off;
    const y = getTerrainHeight(x, z);
    const s = 0.75 + ((i * 13) % 10) * 0.11;
    dummy.position.set(x, y - 0.05, z);
    dummy.rotation.set(0, (i * 1.3) % (Math.PI * 2), 0);
    dummy.scale.set(s * 1.3, s, s * 1.3);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  group.add(grassInst);

  // Tropical Roadside Bushes / Ferns
  const bushCount = isMobile ? 90 : 180;
  const bushGeo = new THREE.DodecahedronGeometry(0.72, 0);
  bushGeo.scale(1.25, 0.68, 1.15);
  bushGeo.translate(0, 0.36, 0);
  const bushMat = makeWindMat(0x3a5b2e, 0.9);
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);

  for (let i = 0; i < bushCount; i++) {
    const z = 22 + ((i * 31.4) % 1150);
    const side = i % 2 === 0 ? 1 : -1;
    const rx = getRoadCenterX(z);
    const off = 10.2 + ((i * 11.3) % 16);
    const x = rx + side * off;
    const y = getTerrainHeight(x, z);
    const s = 0.7 + ((i * 5) % 8) * 0.1;
    dummy.position.set(x, y - 0.08, z);
    dummy.rotation.set(0, i * 0.85, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    bushInst.setMatrixAt(i, dummy.matrix);
  }
  bushInst.instanceMatrix.needsUpdate = true;
  bushInst.receiveShadow = true;
  group.add(bushInst);

  // --- 2. INSTANCED COASTAL COCONUT PALM TREES (Zone 4 Ocean Beach!) ---
  const palmCoords: Array<{ x: number; y: number; z: number; s: number; lean: number }> = [];
  for (let z = 1200; z <= 1690; z += 26) {
    const rx = getRoadCenterX(z);
    const px = rx + 10.5 + (z % 5) * 1.4;
    const py = getTerrainHeight(px, z);
    palmCoords.push({ x: px, y: py, z, s: 0.9 + ((z * 3) % 5) * 0.08, lean: 0.16 + ((z % 3) * 0.05) });
  }
  if (palmCoords.length > 0) {
    const n = palmCoords.length;
    const pTrunk = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.14, 0.24, 7.6, 7),
      new THREE.MeshStandardMaterial({ color: 0x6b533e, roughness: 0.92 }),
      n
    );
    const frondGeo = new THREE.BoxGeometry(0.55, 0.08, 3.6);
    frondGeo.translate(0, 0, 1.75);
    const pFronds = new THREE.InstancedMesh(
      frondGeo,
      makeWindMat(0x3a6e34, 0.84),
      n * 6
    );
    palmCoords.forEach((p, idx) => {
      dummy.position.set(p.x, p.y + 3.6 * p.s, p.z);
      dummy.rotation.set(0, idx * 0.7, -p.lean);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      pTrunk.setMatrixAt(idx, dummy.matrix);

      const topX = p.x + Math.sin(p.lean) * 3.6 * p.s;
      const topY = p.y + 7.2 * p.s;
      for (let f = 0; f < 6; f++) {
        dummy.position.set(topX, topY, p.z);
        dummy.rotation.set(0.35 + (f % 2) * 0.18, (Math.PI * 2 * f) / 6 + idx * 0.4, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        pFronds.setMatrixAt(idx * 6 + f, dummy.matrix);
      }
    });
    pTrunk.instanceMatrix.needsUpdate = true;
    pFronds.instanceMatrix.needsUpdate = true;
    group.add(pTrunk, pFronds);
  }

  // --- 3. NOISE-DISPLACED SCULPTED BOULDERS (Zone 3 Mountain Pass & Zone 4 Beach) ---
  const rockGeoA = displaceRockGeometry(new THREE.IcosahedronGeometry(1.4, 2), 1.7, 0.34);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x76746c, roughness: 0.96, metalness: 0.04 });
  const rockCount = isMobile ? 28 : 54;
  const rockInst = new THREE.InstancedMesh(rockGeoA, rockMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const z = 540 + ((i * 21.5) % 1140);
    const side = i % 2 === 0 ? -1 : 1;
    const rx = getRoadCenterX(z);
    const off = 9.4 + ((i * 6.3) % 18);
    const x = rx + side * off;
    const y = getTerrainHeight(x, z);
    const s = 0.65 + ((i * 7) % 10) * 0.16;
    dummy.position.set(x, y + 0.15 * s, z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(s * 1.2, s * 0.78, s);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  rockInst.receiveShadow = true;
  group.add(rockInst);

  // --- 4. PROCEDURAL THAI INFRASTRUCTURE (Utility Poles, KM Posts, Curve Chevrons, Sala Pavilions, Pier) ---
  group.add(buildThaiUtilityPolesAndWires());

  // Classic Thai White-and-Black Highway KM Posts (หลักกิโลเมตร ทล.104) every 120m
  const postBaseGeo = new THREE.BoxGeometry(0.46, 1.05, 0.24);
  for (let z = 120; z <= 1680; z += 120) {
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const kmTex = makeKmTexture(String(Math.round(z / 100)));
    const kmPost = new THREE.Mesh(postBaseGeo, [
      new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x1b1d21, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0xeee9dd, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ map: kmTex, roughness: 0.75 }),
      new THREE.MeshStandardMaterial({ map: kmTex, roughness: 0.75 }),
    ]);
    kmPost.position.set(rx + ROAD_HALF_WIDTH + 1.35, ry + 0.52, z);
    kmPost.castShadow = true;
    group.add(kmPost);
  }

  // Mountain S-Curve Yellow/Black Chevron Signs (Z = 620..1120)
  const chevTex = makeChevronTexture();
  const chevMat = new THREE.MeshStandardMaterial({
    map: chevTex,
    emissive: 0x9c7210,
    emissiveIntensity: 0.35,
    roughness: 0.45,
  });
  for (let z = 630; z <= 1110; z += 48) {
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    const side = z % 96 === 0 ? -1 : 1;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), mats.darkSteel);
    pole.position.set(rx + side * (ROAD_HALF_WIDTH + 1.55), ry + 1.0, z);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.06), chevMat);
    sign.position.set(rx + side * (ROAD_HALF_WIDTH + 1.55), ry + 1.75, z);
    group.add(pole, sign);
  }

  // Thai Roadside Wooden Resting Sala Pavilions (Rest Stop edge + Coastal promenade!)
  group.add(buildThaiRoadsideSala(getRoadCenterX(360) - 12.5, 360, Math.PI / 2, mats));
  group.add(buildThaiRoadsideSala(getRoadCenterX(1380) + 12.5, 1380, -Math.PI / 2, mats));

  // Procedural Wooden Coastal Pier extending over the animated Water Shader Ocean!
  group.add(buildCoastalWoodenPier(1450, mats));

  // --- 5. EMISSIVE LIGHTING: Glowing Highway Road Cat-Eyes (ตาแมวสะท้อนแสง) along entire 1.5km curve! ---
  const catEyePositions: number[] = [];
  for (let z = 40; z <= 1700; z += 18) {
    catEyePositions.push(z);
  }
  const catEyeMat = new THREE.MeshStandardMaterial({
    color: 0xffd26e,
    emissive: 0xffbe3b,
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  const catEyeInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.14, 0.045, 0.14),
    catEyeMat,
    catEyePositions.length
  );
  catEyePositions.forEach((z, idx) => {
    const rx = getRoadCenterX(z);
    const ry = getRoadElevation(z);
    dummy.position.set(rx, ry + 0.06, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    catEyeInst.setMatrixAt(idx, dummy.matrix);
  });
  catEyeInst.instanceMatrix.needsUpdate = true;
  group.add(catEyeInst);

  // Glowing Emissive Temple Lanterns lining วัดผาสนธรรมาราม archway approach (Z = 540..570)
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe4a0,
    emissive: 0xffae3d,
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });
  const tBaseX = getRoadCenterX(555) + 9.5;
  const tBaseY = getRoadElevation(555);
  for (let lz = 540; lz <= 570; lz += 6) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.8, 6), mats.darkSteel);
    post.position.set(tBaseX - 1.2, tBaseY + 1.4, lz);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), lanternMat);
    orb.position.set(tBaseX - 1.2, tBaseY + 2.95, lz);
    group.add(post, orb);
  }

  const update = (elapsed: number, isNight: boolean) => {
    windUniform.uWindTime.value = elapsed;
    catEyeMat.emissiveIntensity = isNight ? 3.2 : 0.45;
    lanternMat.emissiveIntensity = isNight ? 3.6 : 1.0;
    chevMat.emissiveIntensity = isNight ? 1.8 : 0.2;
  };

  return { group, update };
}
