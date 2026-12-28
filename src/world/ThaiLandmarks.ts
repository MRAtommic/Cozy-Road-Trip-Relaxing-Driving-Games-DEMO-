import * as THREE from 'three';
import { PBRMaterialSet } from './Textures';
import { getRoadCenterX, getRoadElevation, getTerrainHeight } from './RoadSpline';
import { WorldHotspot } from './OpenWorld';

function makeThaiSignTex(bg: string, border: string, title: string, sub: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = border;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.fillStyle = '#f8e6b0';
  ctx.font = 'bold 40px "IBM Plex Sans Thai", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 86);
  ctx.fillStyle = '#f2ece0';
  ctx.font = '500 24px "IBM Plex Sans Thai", sans-serif';
  ctx.fillText(sub, 256, 140);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 1. ศาลพระภูมิไทย (Thai Spirit House) — Ornate pedestal, tiered golden spire roof & offerings shelf
 */
export function createThaiSpiritHouse(): THREE.Group {
  const g = new THREE.Group();
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xf4eee2, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9a738, metalness: 0.82, roughness: 0.24 });
  const redRoofMat = new THREE.MeshStandardMaterial({ color: 0x9e2a20, roughness: 0.45 });

  // Stepped base plinth
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.9), creamMat);
  base1.position.y = 0.07;
  base1.castShadow = true;
  g.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.65), creamMat);
  base2.position.y = 0.21;
  g.add(base2);

  // Sculpted central pedestal pillar with golden lotus capital
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 1.18, 12), creamMat);
  pillar.position.y = 0.86;
  pillar.castShadow = true;
  g.add(pillar);

  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.16, 12), goldMat);
  capital.position.y = 1.48;
  g.add(capital);

  // Terrace offerings platform
  const platform = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.09, 0.95), creamMat);
  platform.position.y = 1.58;
  platform.castShadow = true;
  g.add(platform);

  // Miniature shrine pavilion (4 golden corner pillars + sanctuary room)
  const shrineBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.52, 0.54), creamMat);
  shrineBody.position.y = 1.88;
  shrineBody.castShadow = true;
  g.add(shrineBody);

  for (const sx of [-0.27, 0.27]) {
    for (const sz of [-0.27, 0.27]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.54, 8), goldMat);
      col.position.set(sx, 1.88, sz);
      g.add(col);
    }
  }

  // Multi-tiered Thai roof & pointed golden spire (ยอดฉัตร/เจดีย์)
  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.34, 4), redRoofMat);
  roof1.position.y = 2.30;
  roof1.rotation.y = Math.PI / 4;
  roof1.castShadow = true;
  g.add(roof1);

  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.30, 4), goldMat);
  roof2.position.y = 2.52;
  roof2.rotation.y = Math.PI / 4;
  g.add(roof2);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 8), goldMat);
  spire.position.y = 2.82;
  g.add(spire);

  // Marigold garland accent (พวงมาลัยสีเหลืองทอง)
  const garland = new THREE.Mesh(
    new THREE.TorusGeometry(0.08, 0.025, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xf0ad24, roughness: 0.7 })
  );
  garland.position.set(0, 1.72, 0.31);
  g.add(garland);

  return g;
}

/**
 * 2. บ้านทรงไทยเรือนไทย (Traditional Central-Thai Raised Teakwood Stilt House — เรือนไทยใต้ถุนสูง)
 */
export function buildTraditionalThaiHouse(
  x: number,
  z: number,
  facing: number,
  mats: PBRMaterialSet,
  colliders: THREE.Box3[]
): THREE.Group {
  const g = new THREE.Group();
  const teakMat = new THREE.MeshStandardMaterial({ color: 0x4f301b, roughness: 0.72 });
  const darkTeak = new THREE.MeshStandardMaterial({ color: 0x361e0f, roughness: 0.78 });
  const tileRoof = new THREE.MeshStandardMaterial({ color: 0x7d3221, roughness: 0.62 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.65, roughness: 0.32 });

  const w = 8.4;
  const d = 11.2;
  const stiltH = 2.35;

  // Raised Teakwood Stilts (เสาเรือนไทยใต้ถุนสูง 12 ต้น)
  for (const sx of [-3.6, 0, 3.6]) {
    for (const sz of [-4.8, -1.6, 1.6, 4.8]) {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, stiltH, 10), darkTeak);
      stilt.position.set(sx, stiltH / 2, sz);
      stilt.castShadow = true;
      g.add(stilt);
    }
  }

  // Wide Elevated Wooden Deck & Veranda (ชานเรือน)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 2.4, 0.22, d + 1.4), mats.woodDeck);
  deck.position.set(facing * 0.8, stiltH, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Veranda Wooden Railing
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, d + 1.0), teakMat);
  rail.position.set(facing * (w / 2 + 1.9), stiltH + 0.52, 0);
  g.add(rail);

  // Main Teakwood Living Pavilion (ตัวเรือนฝาปะกน)
  const roomH = 3.1;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, roomH, d - 1.4), teakMat);
  body.position.set(-facing * 0.4, stiltH + roomH / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Traditional Louvered Wooden Shutters & Window Frames
  for (const wz of [-3.0, 0, 3.0]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.45, 1.35), darkTeak);
    win.position.set(-facing * 0.4 + facing * ((w - 1.2) / 2), stiltH + 1.65, wz);
    g.add(win);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.22, 1.1), mats.windowGlass);
    glass.position.copy(win.position);
    g.add(glass);
  }

  // Steep Curved Thai Gable Roof (หลังคาทรงจั่วสูงแบบไทย + ปั้นลม)
  const roofY = stiltH + roomH;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.1, 0);
  gableShape.lineTo(4.1, 0);
  gableShape.lineTo(0, 3.6);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: d - 0.6, bevelEnabled: false });
  gableGeo.translate(0, 0, -(d - 0.6) / 2);
  const gableMesh = new THREE.Mesh(gableGeo, darkTeak);
  gableMesh.position.set(-facing * 0.4, roofY - 0.05, 0);
  gableMesh.castShadow = true;
  g.add(gableMesh);

  // Two steep pitched terracotta-tile roof planes with deep tropical overhangs
  const slopeLen = 5.9;
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.2, d + 1.6), tileRoof);
  roofL.position.set(-facing * 0.4 - 2.25, roofY + 1.65, 0);
  roofL.rotation.z = 0.72;
  roofL.castShadow = true;
  g.add(roofL);

  const roofR = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.2, d + 1.6), tileRoof);
  roofR.position.set(-facing * 0.4 + 2.25, roofY + 1.65, 0);
  roofR.rotation.z = -0.72;
  roofR.castShadow = true;
  g.add(roofR);

  // Ornamental Thai Roof Ridge Finials (ปั้นลม & เหงา) at North & South gable peaks!
  for (const gz of [-(d + 1.5) / 2, (d + 1.5) / 2]) {
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.15, 6), goldTrim);
    finial.position.set(-facing * 0.4, roofY + 3.95, gz);
    g.add(finial);
  }

  // Wooden Staircase descending from veranda to ground
  for (let s = 0; s < 7; s++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 1.6), teakMat);
    step.position.set(facing * (w / 2 + 2.1 + s * 0.34), stiltH - s * 0.34, 3.6);
    g.add(step);
  }

  // Spirit House standing respectfully in the front corner of every Thai house!
  const spirit = createThaiSpiritHouse();
  spirit.position.set(facing * (w / 2 + 3.2), 0, -4.6);
  spirit.rotation.y = facing > 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(spirit);

  const gy = getTerrainHeight(x, z);
  g.position.set(x, gy, z);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(x - w / 2 - 0.5, gy, z - d / 2),
      new THREE.Vector3(x + w / 2 + 0.5, gy + 7, z + d / 2)
    )
  );
  return g;
}

/**
 * 3. องค์พระพุทธรูปปางสมาธิสีทองบนฐานดอกบัว (Golden Seated Buddha Statue on Sculpted Lotus Pedestal)
 */
function createGoldenBuddhaStatue(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xeeb93c,
    metalness: 0.90,
    roughness: 0.18,
    emissive: 0x5c3c08,
    emissiveIntensity: 0.25,
  });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.65 });

  // Tiered White-and-Gold Temple Plinth (ฐานชุกชี)
  const plinth1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.9, 12), baseMat);
  plinth1.position.y = 0.45;
  plinth1.receiveShadow = true;
  plinth1.castShadow = true;
  g.add(plinth1);

  const plinth2 = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.1, 0.8, 12), goldMat);
  plinth2.position.y = 1.3;
  plinth2.castShadow = true;
  g.add(plinth2);

  // Sculpted Lotus Petal Crown Ring (ฐานดอกบัว)
  for (let i = 0; i < 16; i++) {
    const ang = (Math.PI * 2 * i) / 16;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), goldMat);
    petal.scale.set(0.75, 1.05, 0.42);
    petal.position.set(Math.cos(ang) * 3.1, 2.05, Math.sin(ang) * 3.1);
    petal.rotation.y = -ang + Math.PI / 2;
    petal.rotation.x = -0.35;
    g.add(petal);
  }

  // Seated Meditating Legs (หน้าตักสมาธิ)
  const lap = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.75, 1.35, 20), goldMat);
  lap.scale.set(1.12, 1.0, 0.78);
  lap.position.y = 2.7;
  lap.castShadow = true;
  g.add(lap);

  // Folded Meditation Hands resting in lap
  const hands = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 10), goldMat);
  hands.scale.set(1.25, 0.55, 0.85);
  hands.position.set(0, 3.35, 1.15);
  g.add(hands);

  // Serene Tapered Torso & Robed Shoulders (สังฆาฏิ)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.18, 2.65, 20), goldMat);
  torso.scale.set(1.08, 1.0, 0.72);
  torso.position.y = 4.55;
  torso.castShadow = true;
  g.add(torso);

  for (const sx of [-1, 1]) {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.66, 14, 12), goldMat);
    shoulder.position.set(sx * 1.48, 5.45, 0);
    g.add(shoulder);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.55, 8, 12), goldMat);
    arm.position.set(sx * 1.55, 4.35, 0.25);
    arm.rotation.z = sx * 0.18;
    arm.rotation.x = 0.22;
    g.add(arm);
  }

  // Neck, Serene Head, Elongated Earlobes, Ushnisha & Flame Finial (พระเกตุมาลา)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.55, 16), goldMat);
  neck.position.y = 6.08;
  g.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.82, 20, 16), goldMat);
  head.scale.set(0.88, 1.08, 0.92);
  head.position.y = 6.95;
  head.castShadow = true;
  g.add(head);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.48, 6, 8), goldMat);
    ear.position.set(sx * 0.74, 6.75, 0);
    g.add(ear);
  }

  // Ushnisha topknot + Sacred Golden Flame (เกศมาลา)
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), goldMat);
  knot.position.y = 7.82;
  g.add(knot);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 12), goldMat);
  flame.position.y = 8.65;
  g.add(flame);

  return g;
}

/**
 * 4. วัดผาสนธรรมาราม (Thai Temple Complex at Z = 555: Archway + Ubosot + Golden Buddha + Bell Chedi!)
 */
export function buildThaiTempleComplex(
  mats: PBRMaterialSet,
  colliders: THREE.Box3[],
  hotspots: WorldHotspot[]
): THREE.Group {
  const g = new THREE.Group();
  const z = 555;
  const rx = getRoadCenterX(z);
  const ry = getRoadElevation(z);
  const tx = rx + 26; // East side temple grounds beside Highway 104

  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdfb03a, metalness: 0.82, roughness: 0.24 });
  const templeRed = new THREE.MeshStandardMaterial({ color: 0xa6261e, roughness: 0.48 });
  const templeGreen = new THREE.MeshStandardMaterial({ color: 0x1d5e3a, roughness: 0.5 });

  // Paved Temple Courtyard Plaza
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(40, 0.25, 48), mats.concrete);
  plaza.position.set(tx + 2, ry + 0.08, z);
  plaza.receiveShadow = true;
  g.add(plaza);

  // Ornamental White Temple Wall with Gate Archway facing the highway (ซุ้มประตูวัด) + SOLID COLLIDERS!
  const gateX = rx + 9.5;
  for (const gz of [z - 15, z + 15]) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.0, 18), whiteWall);
    wall.position.set(gateX, ry + 1.0, gz);
    wall.castShadow = true;
    g.add(wall);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(gateX - 0.5, ry - 0.5, gz - 9.1),
        new THREE.Vector3(gateX + 0.5, ry + 3.0, gz + 9.1)
      )
    );
  }
  for (const gz of [z - 5.2, z + 5.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 5.6, 1.1), whiteWall);
    pillar.position.set(gateX, ry + 2.8, gz);
    pillar.castShadow = true;
    g.add(pillar);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.2, 4), goldMat);
    cap.position.set(gateX, ry + 6.2, gz);
    cap.rotation.y = Math.PI / 4;
    g.add(cap);
    colliders.push(
      new THREE.Box3(
        new THREE.Vector3(gateX - 0.75, ry - 0.5, gz - 0.75),
        new THREE.Vector3(gateX + 0.75, ry + 6.0, gz + 0.75)
      )
    );
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 11.8), templeRed);
  archBeam.position.set(gateX, ry + 5.6, z);
  archBeam.castShadow = true;
  g.add(archBeam);
  const archSpire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.8, 4), goldMat);
  archSpire.position.set(gateX, ry + 7.8, z);
  archSpire.rotation.y = Math.PI / 4;
  g.add(archSpire);

  // Temple Nameplate Signboard ("วัดผาสนธรรมาราม")
  const signTex = makeThaiSignTex('#7a1c17', '#e5b949', 'วัดผาสนธรรมาราม', 'ไหว้พระขอพรเดินทางปลอดภัย · ทางหลวง 104');
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 2.1),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signMesh.position.set(gateX - 0.72, ry + 5.6, z);
  signMesh.rotation.y = -Math.PI / 2;
  g.add(signMesh);

  // 1) Giant Gleaming Golden Seated Buddha Statue (facing west toward the highway so drivers see it majestically!)
  const buddha = createGoldenBuddhaStatue();
  buddha.position.set(tx + 9, ry + 0.2, z - 8);
  buddha.rotation.y = -Math.PI / 2;
  g.add(buddha);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(tx + 4, ry, z - 13),
      new THREE.Vector3(tx + 14, ry + 10, z - 3)
    )
  );

  // 2) Thai Temple Ubosot Hall (พระอุโบสถหลังคาซ้อนชั้นสีแดง-เขียว-ทอง + ช่อฟ้า)
  const uboX = tx + 6;
  const uboZ = z + 10;
  const uboBase = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.9, 15.0), whiteWall);
  uboBase.position.set(uboX, ry + 0.55, uboZ);
  g.add(uboBase);

  const uboBody = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.4, 12.2), whiteWall);
  uboBody.position.set(uboX, ry + 3.2, uboZ);
  uboBody.castShadow = true;
  uboBody.receiveShadow = true;
  g.add(uboBody);

  // Colonade white pillars with golden lotus tops
  for (const px of [-4.8, 4.8]) {
    for (const pz of [-5.8, -2.0, 2.0, 5.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.5, 10), whiteWall);
      col.position.set(uboX + px, ry + 3.2, uboZ + pz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Two-Tier Thai Temple Roof (Red center + Green border + Golden Chofa finials!)
  for (const tier of [
    { y: 6.4, w: 6.8, d: 14.8, m: templeGreen, ang: 0.62 },
    { y: 7.5, w: 5.2, d: 13.6, m: templeRed, ang: 0.72 },
  ]) {
    const rL = new THREE.Mesh(new THREE.BoxGeometry(tier.w, 0.22, tier.d), tier.m);
    rL.position.set(uboX - tier.w * 0.36, ry + tier.y, uboZ);
    rL.rotation.z = tier.ang;
    rL.castShadow = true;
    g.add(rL);
    const rR = new THREE.Mesh(new THREE.BoxGeometry(tier.w, 0.22, tier.d), tier.m);
    rR.position.set(uboX + tier.w * 0.36, ry + tier.y, uboZ);
    rR.rotation.z = -tier.ang;
    rR.castShadow = true;
    g.add(rR);
  }
  for (const cz of [uboZ - 6.8, uboZ + 6.8]) {
    const chofa = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.85, 6), goldMat);
    chofa.position.set(uboX, ry + 9.8, cz);
    g.add(chofa);
  }

  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(uboX - 5.5, ry, uboZ - 7.5),
      new THREE.Vector3(uboX + 5.5, ry + 8, uboZ + 7.5)
    )
  );

  // 3) Golden Bell-Shaped Thai Chedi (พระเจดีย์สีทอง)
  const chediX = tx - 3.5;
  const chediZ = z - 12;
  const cBase = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.6, 4.4), whiteWall);
  cBase.position.set(chediX, ry + 0.9, chediZ);
  cBase.castShadow = true;
  g.add(cBase);
  const cBell = new THREE.Mesh(new THREE.SphereGeometry(1.75, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), goldMat);
  cBell.position.set(chediX, ry + 1.8, chediZ);
  cBell.castShadow = true;
  g.add(cBell);
  const cSpire = new THREE.Mesh(new THREE.ConeGeometry(0.85, 5.2, 14), goldMat);
  cSpire.position.set(chediX, ry + 5.6, chediZ);
  cSpire.castShadow = true;
  g.add(cSpire);
  colliders.push(
    new THREE.Box3(
      new THREE.Vector3(chediX - 2.3, ry - 0.5, chediZ - 2.3),
      new THREE.Vector3(chediX + 2.3, ry + 8.5, chediZ + 2.3)
    )
  );

  // Temple Landmark Hotspot (Worship & Check-in!)
  hotspots.push({
    id: 'landmark_temple',
    type: 'landmark',
    landmarkId: 'thai_temple',
    position: new THREE.Vector3(tx + 1.5, ry, z - 8),
    radius: 8.0,
    label: 'ไหว้พระและเช็กอิน "วัดผาสนธรรมาราม"',
    sublabel: 'ขอพรเดินทางปลอดภัยก่อนขึ้นเขาป่าสน',
  });

  return g;
}
