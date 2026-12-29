import * as THREE from 'three';
import { getTerrainHeight } from '../world/RoadSpline';

export type GirlfriendState = 'idle_home' | 'following' | 'boarding' | 'in_car';

interface LayeredHumanMats {
  faceMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  cardiganMat: THREE.MeshStandardMaterial;
  innerTeeMat: THREE.MeshStandardMaterial;
  denimMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  soleMat: THREE.MeshStandardMaterial;
  bagMat: THREE.MeshStandardMaterial;
  clipMat: THREE.MeshStandardMaterial;
}

let cachedMats: LayeredHumanMats | null = null;

/**
 * Generates a realistic 512x512 layered human face CanvasTexture with:
 * - Warm natural skin tone with subtle forehead/cheekbone/chin subsurface shading
 * - Rosy blush cheeks, delicate nose bridge shading, arched natural brows
 * - Detailed expressive dark-brown irises, upper eyelashes & dual specular eye catchlights
 * - Sweet, warm natural rosy smile ("ยิ้มหวาน")!
 */
function makeLayeredFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // 1. Base warm peach-ivory human skin gradient (UV sphere: u=0.5 is front +X/+Z face center)
  const baseGrad = ctx.createRadialGradient(256, 250, 30, 256, 260, 260);
  baseGrad.addColorStop(0, '#f7d8c1');
  baseGrad.addColorStop(0.55, '#ecc3a6');
  baseGrad.addColorStop(1, '#d8a686');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic skin pore / warmth micro-layer
  for (let i = 0; i < 1200; i++) {
    const x = (i * 173) % 512;
    const y = (i * 97) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,244,235,0.06)' : 'rgba(184,122,92,0.045)';
    ctx.fillRect(x, y, 3, 2);
  }

  // 2. Soft Rosy Cheek Blush (both cheeks)
  for (const cx of [196, 316]) {
    const blush = ctx.createRadialGradient(cx, 286, 6, cx, 286, 42);
    blush.addColorStop(0, 'rgba(232, 118, 116, 0.36)');
    blush.addColorStop(0.6, 'rgba(232, 128, 122, 0.14)');
    blush.addColorStop(1, 'rgba(232, 128, 122, 0.0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 286, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Soft Nose Bridge Highlight & Gentle Under-Nose Shadow
  const noseHi = ctx.createLinearGradient(256, 240, 256, 294);
  noseHi.addColorStop(0, 'rgba(255,246,238,0.0)');
  noseHi.addColorStop(0.5, 'rgba(255,246,238,0.34)');
  noseHi.addColorStop(1, 'rgba(255,246,238,0.0)');
  ctx.fillStyle = noseHi;
  ctx.fillRect(249, 240, 14, 54);
  ctx.fillStyle = 'rgba(165, 108, 82, 0.28)';
  ctx.beginPath();
  ctx.ellipse(256, 296, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 4. Expressive Layered Eyes (left u~212, right u~300, v~246)
  for (const [ex, side] of [[212, -1], [300, 1]] as const) {
    // Soft upper eyelid crease
    ctx.strokeStyle = 'rgba(148, 96, 74, 0.42)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ex, 248, 25, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Almond sclera (white of eye)
    ctx.fillStyle = '#fcfaf7';
    ctx.beginPath();
    ctx.ellipse(ex, 248, 21, 13.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered Warm Dark-Brown Iris
    const irisGrad = ctx.createRadialGradient(ex, 251, 2, ex, 248, 12.5);
    irisGrad.addColorStop(0, '#5a3622');
    irisGrad.addColorStop(0.65, '#301b12');
    irisGrad.addColorStop(1, '#1a0e09');
    ctx.fillStyle = irisGrad;
    ctx.beginPath();
    ctx.arc(ex, 248, 11.8, 0, Math.PI * 2);
    ctx.fill();

    // Deep Pupil
    ctx.fillStyle = '#0e0a09';
    ctx.beginPath();
    ctx.arc(ex, 248, 5.8, 0, Math.PI * 2);
    ctx.fill();

    // Dual Bright Specular Catchlights (makes eyes look alive & sparkling!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex + 4.2, 243.5, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - 4.5, 252.5, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Curved Dark Upper Eyelash Line + Subtle Outer Wing Flick
    ctx.strokeStyle = '#1c1412';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - 22, 247);
    ctx.quadraticCurveTo(ex, 231, ex + 22, 246);
    ctx.stroke();

    // Outer delicate lash flick
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex + side * 20, 245);
    ctx.lineTo(ex + side * 27, 240);
    ctx.stroke();

    // Graceful Natural Soft-Brown Eyebrow
    ctx.strokeStyle = '#3b2820';
    ctx.lineWidth = 5.0;
    ctx.beginPath();
    ctx.moveTo(ex - side * 19, 222);
    ctx.quadraticCurveTo(ex + side * 2, 212, ex + side * 24, 223);
    ctx.stroke();
  }

  // 5. Sweet Warm Rosy Smile ("ยิ้มหวาน" — soft rose-coral lips + upturned corners + gentle pearly shine!)
  // Subtle lower lip shadow
  ctx.fillStyle = 'rgba(150, 92, 72, 0.24)';
  ctx.beginPath();
  ctx.ellipse(256, 344, 18, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sweet smiling mouth opening (subtle bright pearly teeth glint inside warm smile)
  ctx.fillStyle = '#fffaf4';
  ctx.beginPath();
  ctx.moveTo(226, 322);
  ctx.quadraticCurveTo(256, 336, 286, 322);
  ctx.quadraticCurveTo(256, 327, 226, 322);
  ctx.fill();

  // Upper rosy lip bow
  ctx.fillStyle = '#d96e72';
  ctx.beginPath();
  ctx.moveTo(224, 321);
  ctx.quadraticCurveTo(242, 313, 256, 318);
  ctx.quadraticCurveTo(270, 313, 288, 321);
  ctx.quadraticCurveTo(256, 327, 224, 321);
  ctx.fill();

  // Lower fuller rosy lip with subtle lip-gloss highlight
  ctx.fillStyle = '#e27f82';
  ctx.beginPath();
  ctx.moveTo(226, 322);
  ctx.quadraticCurveTo(256, 343, 286, 322);
  ctx.quadraticCurveTo(256, 332, 226, 322);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 240, 238, 0.42)';
  ctx.beginPath();
  ctx.ellipse(256, 332, 11, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft smiling corner dimples
  ctx.strokeStyle = 'rgba(166, 86, 78, 0.52)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(222, 319);
  ctx.quadraticCurveTo(225, 323, 229, 323);
  ctx.moveTo(290, 319);
  ctx.quadraticCurveTo(287, 323, 283, 323);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Layered Silky Hair Strands Texture + Bump Map (individual chestnut strands + glossy sheen!)
 */
function makeLayeredHairTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const dc = document.createElement('canvas');
  dc.width = 256;
  dc.height = 256;
  const dctx = dc.getContext('2d')!;
  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d')!;

  const grad = dctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2a1b14');
  grad.addColorStop(0.32, '#4a3123');
  grad.addColorStop(0.5, '#332018');
  grad.addColorStop(1, '#231610');
  dctx.fillStyle = grad;
  dctx.fillRect(0, 0, 256, 256);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 2) {
    const phase = Math.sin(x * 0.25) * 14;
    const bright = 32 + ((x * 29) % 44);
    dctx.strokeStyle = `rgba(${bright + 34}, ${bright + 14}, ${bright}, 0.55)`;
    dctx.lineWidth = 1.6;
    dctx.beginPath();
    dctx.moveTo(x, 0);
    dctx.bezierCurveTo(x + phase * 0.3, 85, x - phase * 0.3, 170, x, 256);
    dctx.stroke();

    const bv = 90 + ((x * 37) % 120);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.moveTo(x, 0);
    bctx.bezierCurveTo(x + phase * 0.3, 85, x - phase * 0.3, 170, x, 256);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  return { map, bump };
}

/**
 * Ribbed Cozy Knit Cardigan Fabric PBR Texture + Bump Map
 */
function makeKnitCardiganTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const dc = document.createElement('canvas');
  dc.width = 256;
  dc.height = 256;
  const dctx = dc.getContext('2d')!;
  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d')!;

  dctx.fillStyle = '#e8c4be';
  dctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 256, 256);

  // Vertical ribbed sweater knit columns + subtle herringbone V stitches
  for (let x = 0; x < 256; x += 8) {
    dctx.fillStyle = 'rgba(255, 245, 242, 0.35)';
    dctx.fillRect(x, 0, 3, 256);
    dctx.fillStyle = 'rgba(155, 98, 92, 0.22)';
    dctx.fillRect(x + 4, 0, 3, 256);

    bctx.fillStyle = '#b8b8b8';
    bctx.fillRect(x, 0, 3, 256);
    bctx.fillStyle = '#525252';
    bctx.fillRect(x + 4, 0, 3, 256);

    for (let y = 0; y < 256; y += 6) {
      dctx.fillStyle = 'rgba(130, 82, 78, 0.14)';
      dctx.fillRect(x + 1, y, 5, 1.5);
      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(x + 1, y, 4, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  return { map, bump };
}

/**
 * Woven Indigo Denim Twill Texture + Bump Map
 */
function makeDenimTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const dc = document.createElement('canvas');
  dc.width = 256;
  dc.height = 256;
  const dctx = dc.getContext('2d')!;
  const bc = document.createElement('canvas');
  bc.width = 256;
  bc.height = 256;
  const bctx = bc.getContext('2d')!;

  dctx.fillStyle = '#334d6e';
  dctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = -256; i < 512; i += 4) {
    dctx.strokeStyle = i % 8 === 0 ? 'rgba(90, 128, 174, 0.26)' : 'rgba(24, 38, 56, 0.25)';
    dctx.lineWidth = 1.6;
    dctx.beginPath();
    dctx.moveTo(i, 0);
    dctx.lineTo(i + 256, 256);
    dctx.stroke();

    bctx.strokeStyle = i % 8 === 0 ? '#a8a8a8' : '#5c5c5c';
    bctx.lineWidth = 1.6;
    bctx.beginPath();
    bctx.moveTo(i, 0);
    bctx.lineTo(i + 256, 256);
    bctx.stroke();
  }

  const map = new THREE.CanvasTexture(dc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);
  return { map, bump };
}

function getLayeredHumanMaterials(): LayeredHumanMats {
  if (cachedMats) return cachedMats;
  const faceTex = makeLayeredFaceTexture();
  const hair = makeLayeredHairTextures();
  const knit = makeKnitCardiganTextures();
  const denim = makeDenimTextures();

  cachedMats = {
    faceMat: new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.56,
      metalness: 0.02,
    }),
    skinMat: new THREE.MeshStandardMaterial({ color: 0xefc7ab, roughness: 0.58 }),
    hairMat: new THREE.MeshStandardMaterial({
      map: hair.map,
      bumpMap: hair.bump,
      bumpScale: 0.012,
      roughness: 0.42,
      metalness: 0.08,
    }),
    cardiganMat: new THREE.MeshStandardMaterial({
      map: knit.map,
      bumpMap: knit.bump,
      bumpScale: 0.015,
      roughness: 0.86,
    }),
    innerTeeMat: new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.84 }),
    denimMat: new THREE.MeshStandardMaterial({
      map: denim.map,
      bumpMap: denim.bump,
      bumpScale: 0.014,
      roughness: 0.82,
    }),
    shoeMat: new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.65 }),
    soleMat: new THREE.MeshStandardMaterial({ color: 0xc2986b, roughness: 0.82 }),
    bagMat: new THREE.MeshStandardMaterial({ color: 0xc89a68, roughness: 0.72 }),
    clipMat: new THREE.MeshStandardMaterial({ color: 0xf4c852, metalness: 0.7, roughness: 0.25 }),
  };
  return cachedMats;
}

export function applyGirlfriendOutfitColors(cardiganHex: number, denimHex: number): void {
  const m = getLayeredHumanMaterials();
  m.cardiganMat.color.setHex(cardiganHex);
  m.denimMat.color.setHex(denimHex);
}

export interface GirlfriendRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  compactMirror: THREE.Group;
  lipstickProp: THREE.Group;
  snackBag: THREE.Group;
  snackChip: THREE.Mesh;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hairBack: THREE.Group;
}

const _ikDown = new THREE.Vector3(0, -1, 0);
const _ikTo = new THREE.Vector3();
const _ikU = new THREE.Vector3();
const _ikN = new THREE.Vector3();
const _ikElbow = new THREE.Vector3();
const _ikD1 = new THREE.Vector3();
const _ikD2 = new THREE.Vector3();
const _ikQ1 = new THREE.Quaternion();
const _ikQ1Inv = new THREE.Quaternion();
const _ikQ2 = new THREE.Quaternion();

/**
 * Exact 2-Bone Analytical Arm IK in `bodyPivot` local space (upperLen = 0.21, foreLen = 0.21).
 * Guarantees millimeter-accurate lipstick-to-lips & snack-chip-to-mouth contact every single frame!
 */
export function solveGirlfriendArmIK(
  upper: THREE.Group,
  fore: THREE.Group,
  targetLocal: THREE.Vector3,
  poleHintLocal: THREE.Vector3
): void {
  const L1 = 0.21;
  const L2 = 0.21;
  const S = upper.position;
  _ikTo.subVectors(targetLocal, S);
  const dist = THREE.MathUtils.clamp(_ikTo.length(), 0.04, L1 + L2 - 0.004);
  _ikU.copy(_ikTo).normalize();

  // Compute bend plane normal toward outward/downward elbow pole hint
  _ikN.copy(poleHintLocal).sub(S);
  const proj = _ikN.dot(_ikU);
  _ikN.addScaledVector(_ikU, -proj);
  if (_ikN.lengthSq() < 1e-5) _ikN.set(0, -1, 0);
  else _ikN.normalize();

  const cosA = THREE.MathUtils.clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  _ikElbow
    .copy(S)
    .addScaledVector(_ikU, L1 * cosA)
    .addScaledVector(_ikN, L1 * sinA);

  _ikD1.subVectors(_ikElbow, S).normalize();
  _ikQ1.setFromUnitVectors(_ikDown, _ikD1);
  upper.quaternion.copy(_ikQ1);

  _ikD2.subVectors(targetLocal, _ikElbow).normalize();
  _ikQ1Inv.copy(_ikQ1).invert();
  _ikD2.applyQuaternion(_ikQ1Inv).normalize();
  _ikQ2.setFromUnitVectors(_ikDown, _ikD2);
  fore.quaternion.copy(_ikQ2);
}

/**
 * Builds an anatomically sculpted, layered-PBR Thai Girlfriend ("น้องมิน") 3D human character!
 * Supports BOTH standing/walking mode AND seated passenger-seat mode!
 */
export function buildGirlfriendRig(seated = false): GirlfriendRig {
  const m = getLayeredHumanMaterials();
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // 1. Sculpted Head w/ 512x512 Layered Painted Face (Sweet Smile, Sparkling Eyes, Blush) + Multi-Layer Flowing Hair!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, seated ? 0.56 : 1.44, 0);
  bodyPivot.add(headPivot);

  // UV sphere rotated -PI/2 around Y so u=0.5 faces directly +Z (forward)!
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 24, 20), m.faceMat);
  headMesh.scale.set(0.94, 1.07, 0.96);
  headMesh.rotation.y = -Math.PI / 2;
  headMesh.castShadow = !seated;
  headPivot.add(headMesh);

  // Delicate ears
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), m.skinMat);
    ear.scale.set(0.5, 1.15, 0.72);
    ear.position.set(s * 0.114, -0.004, -0.01);
    headPivot.add(ear);
  }

  // Multi-Layered Natural Chestnut Hair (Larger crown outside skull so ZERO scalp clipping + soft curtain bangs!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.141, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.50),
    m.hairMat
  );
  hairCrown.scale.set(0.98, 1.09, 1.02);
  hairCrown.position.set(0, 0.018, -0.012);
  hairCrown.rotation.x = -0.30;
  headPivot.add(hairCrown);

  // Upper side-crown volume hugging temples naturally (zero gap & zero skull poke-through!)
  for (const s of [-1, 1]) {
    const templeWave = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), m.hairMat);
    templeWave.scale.set(0.58, 1.32, 0.95);
    templeWave.position.set(s * 0.104, 0.032, -0.018);
    templeWave.rotation.z = s * 0.14;
    headPivot.add(templeWave);

    // Soft face-framing hair strands resting cleanly outside cheeks & shoulders
    const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.18, 8, 10), m.hairMat);
    lock.scale.set(0.85, 1.0, 0.72);
    lock.position.set(s * 0.118, -0.055, 0.018);
    lock.rotation.set(0.08, 0, s * 0.10);
    headPivot.add(lock);
  }

  // Soft curved Korean/Thai curtain bangs sweeping gently to both sides above eyebrows (NOT a stiff capsule!)
  for (const s of [-1, 1]) {
    const bang = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), m.hairMat);
    bang.scale.set(1.25, 0.42, 0.55);
    bang.position.set(s * 0.052, 0.092, 0.092);
    bang.rotation.set(0.28, s * -0.35, s * -0.32);
    headPivot.add(bang);
  }

  const hairClip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.008), m.clipMat);
  hairClip.position.set(0.098, 0.070, 0.072);
  hairClip.rotation.set(0, -0.45, -0.32);
  headPivot.add(hairClip);

  // Long Flowing Layered Back Hair Group (when seated, tucked gently forward over shoulders so ZERO clipping into car seat!)
  const hairBack = new THREE.Group();
  hairBack.position.set(0, 0.016, -0.082);
  if (seated) {
    // Neat upper back bun/drape hugging neck + silky front shoulder locks resting on cardigan!
    const backUpper = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12), m.hairMat);
    backUpper.scale.set(1.06, 1.08, 0.65);
    backUpper.position.set(0, -0.05, 0.012);
    hairBack.add(backUpper);
    for (const s of [-1, 1]) {
      const shoulderLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.030, 0.20, 8, 10), m.hairMat);
      shoulderLock.scale.set(0.9, 1.0, 0.68);
      shoulderLock.position.set(s * 0.102, -0.17, 0.105);
      shoulderLock.rotation.set(-0.22, 0, s * 0.14);
      hairBack.add(shoulderLock);
    }
  } else {
    const backMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.28, 8, 12), m.hairMat);
    backMain.scale.set(1.22, 1.0, 0.58);
    backMain.position.set(0, -0.14, -0.015);
    const backTipL = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 8), m.hairMat);
    backTipL.position.set(-0.068, -0.22, 0.0);
    backTipL.rotation.z = 0.12;
    const backTipR = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.18, 6, 8), m.hairMat);
    backTipR.position.set(0.068, -0.22, 0.0);
    backTipR.rotation.z = -0.12;
    hairBack.add(backMain, backTipL, backTipR);
  }
  headPivot.add(hairBack);

  // 2. Neck + Layered Inner White Tee + Open Knit Dusty-Rose Cardigan + Delicate Necklace!
  const torsoY = seated ? 0.24 : 1.12;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.09, 12), m.skinMat);
  neck.position.set(0, torsoY + 0.21, 0);
  bodyPivot.add(neck);

  // Inner white cotton tee
  const innerTorso = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.22, 8, 14), m.innerTeeMat);
  innerTorso.scale.set(1.12, 1.0, 0.72);
  innerTorso.position.set(0, torsoY, 0.008);
  bodyPivot.add(innerTorso);

  // Layered Open Ribbed Knit Cardigan panels (left lapel, right lapel & back shawl!)
  const cardBack = new THREE.Mesh(new THREE.CapsuleGeometry(0.122, 0.24, 8, 14), m.cardiganMat);
  cardBack.scale.set(1.18, 1.0, 0.68);
  cardBack.position.set(0, torsoY, -0.014);
  cardBack.castShadow = !seated;
  bodyPivot.add(cardBack);
  for (const s of [-1, 1]) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.34, 0.055), m.cardiganMat);
    lapel.position.set(s * 0.088, torsoY - 0.01, 0.062);
    lapel.rotation.y = s * -0.22;
    bodyPivot.add(lapel);
  }

  // Delicate golden pendant necklace on inner tee
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), m.clipMat);
  pendant.position.set(0, torsoY + 0.115, 0.092);
  bodyPivot.add(pendant);

  // Warm Tan Crossbody Road-Trip Tote Strap & Bag (when standing/walking!)
  if (!seated) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.44, 0.012), m.bagMat);
    strap.position.set(0, torsoY - 0.04, 0.096);
    strap.rotation.z = 0.56;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.07), m.bagMat);
    bag.position.set(-0.18, torsoY - 0.24, 0.02);
    bodyPivot.add(strap, bag);
  }

  // 3. Articulated 2-Bone Arms (Upper Cardigan Sleeve -> Elbow Pivot -> Bare Forearm -> Hand + Makeup Mirror & Lipstick!)
  const makeArm = (side: number) => {
    const ag = new THREE.Group();
    ag.position.set(side * 0.168, torsoY + 0.13, 0);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.18, 6, 10), m.cardiganMat);
    sleeve.position.y = -0.105;
    ag.add(sleeve);

    const fg = new THREE.Group();
    fg.position.set(0, -0.21, 0);
    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.17, 6, 10), m.skinMat);
    fore.position.y = -0.10;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), m.skinMat);
    hand.position.y = -0.21;
    fg.add(fore, hand);
    ag.add(fg);

    if (seated) {
      // Relaxed natural seated lap pose
      ag.rotation.set(-0.52, 0, side * -0.12);
      fg.rotation.set(-0.58, 0, side * 0.18);
    }
    bodyPivot.add(ag);
    return { upper: ag, fore: fg };
  };
  const leftA = makeArm(1);
  const rightA = makeArm(-1);
  const leftArm = leftA.upper;
  const rightArm = rightA.upper;
  const leftForearm = leftA.fore;
  const rightForearm = rightA.fore;

  // Compact Makeup Mirror held in Left Hand (glossy blush-pink case + open angled silver mirror facing her!)
  const compactMirror = new THREE.Group();
  compactMirror.position.set(0, -0.215, 0.015);
  compactMirror.rotation.set(0.45, -0.35, 0.15);
  const mirrorCaseMat = new THREE.MeshStandardMaterial({ color: 0xec8ca4, roughness: 0.25, metalness: 0.25 });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({ color: 0xeef6ff, metalness: 0.96, roughness: 0.06 });
  const mirrorBase = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.01, 16), mirrorCaseMat);
  const mirrorLidPivot = new THREE.Group();
  mirrorLidPivot.position.set(0, 0.005, -0.036);
  mirrorLidPivot.rotation.x = -1.75; // opened upright facing her eyes!
  const mirrorLid = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.008, 16), mirrorCaseMat);
  mirrorLid.position.set(0, 0.004, 0.036);
  const mirrorFace = new THREE.Mesh(new THREE.CircleGeometry(0.033, 16), mirrorGlassMat);
  mirrorFace.rotation.x = Math.PI / 2;
  mirrorFace.position.set(0, -0.001, 0.036);
  mirrorLidPivot.add(mirrorLid, mirrorFace);
  compactMirror.add(mirrorBase, mirrorLidPivot);
  compactMirror.visible = false;
  leftForearm.add(compactMirror);

  // Luxury Gold-Tube Rose-Red Lipstick held cleanly in Right Hand (tip at local (0, -0.21, 0) so IK hits EXACT lips!)
  const lipstickProp = new THREE.Group();
  lipstickProp.position.set(0, -0.21, 0);
  lipstickProp.rotation.set(0.32, 0, 0.15);
  const goldTubeMat = new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.88, roughness: 0.18 });
  const lipBulletMat = new THREE.MeshStandardMaterial({ color: 0xd9384a, roughness: 0.22, metalness: 0.08 });
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.009, 0.050, 10), goldTubeMat);
  tube.position.y = 0.032; // gold tube sits inside fingers
  const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.007, 0.022, 10), lipBulletMat);
  bullet.position.y = -0.004; // red lipstick tip right at the IK hand target -> literally touches her lips!
  lipstickProp.add(tube, bullet);
  lipstickProp.visible = false;
  rightForearm.add(lipstickProp);

  // Cute Thai Crispy Foil Snack Bag ("ขนมกรอบ 104") held in Left Hand on lap!
  const snackBag = new THREE.Group();
  snackBag.position.set(-0.015, -0.22, 0.02);
  const sbC = document.createElement('canvas');
  sbC.width = 128;
  sbC.height = 160;
  const sctx = sbC.getContext('2d')!;
  sctx.fillStyle = '#d97706';
  sctx.fillRect(0, 0, 128, 160);
  sctx.fillStyle = '#fef3c7';
  sctx.fillRect(10, 42, 108, 66);
  sctx.fillStyle = '#b45309';
  sctx.font = '800 22px sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('ขนมกรอบ', 64, 72);
  sctx.font = '700 16px sans-serif';
  sctx.fillText('ทล.104', 64, 96);
  const sbTex = new THREE.CanvasTexture(sbC);
  sbTex.colorSpace = THREE.SRGBColorSpace;
  const bagBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.115, 0.145, 0.048),
    new THREE.MeshStandardMaterial({ map: sbTex, roughness: 0.34, metalness: 0.22 })
  );
  bagBody.rotation.x = -0.35;
  snackBag.add(bagBody);
  snackBag.visible = false;
  leftForearm.add(snackBag);

  // Golden Crispy Potato Chip held in Right Hand fingers for eating animation!
  const snackChip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.014, 0.004, 10),
    new THREE.MeshStandardMaterial({ color: 0xf4c95d, roughness: 0.72 })
  );
  snackChip.position.set(0, -0.215, 0.008);
  snackChip.rotation.x = 0.6;
  snackChip.visible = false;
  rightForearm.add(snackChip);

  // 4. Layered Denim Waist/Hips + Articulated Walking OR Properly Seated Legs (RESTING ON TOP OF SEAT CUSHION, ZERO SINKING!)
  const hipY = seated ? 0.055 : 0.84;
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.145, 0.18, 14), m.denimMat);
  hips.scale.set(1.06, 1.0, 0.82);
  hips.position.set(0, hipY, 0);
  bodyPivot.add(hips);

  const makeLeg = (side: number) => {
    const lg = new THREE.Group();
    lg.position.set(side * 0.082, seated ? 0.02 : hipY - 0.06, 0);
    if (seated) {
      // Thighs rest cleanly ON TOP of the seat cushion (horizontal, clear of cushion surface!)
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 8, 10), m.denimMat);
      thigh.rotation.x = Math.PI / 2 - 0.05;
      thigh.position.set(0, 0.005, 0.145);
      // Knees cleanly clear the front edge of the bucket seat before shins drop to the floor mat!
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), m.denimMat);
      knee.position.set(0, -0.008, 0.285);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.040, 0.28, 8, 10), m.denimMat);
      shin.position.set(0, -0.165, 0.305);
      shin.rotation.x = 0.14;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.048, 0.148), m.shoeMat);
      shoe.position.set(0, -0.325, 0.355);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.070, 0.014, 0.154), m.soleMat);
      sole.position.set(0, -0.348, 0.355);
      lg.add(thigh, knee, shin, shoe, sole);
    } else {
      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.054, 0.32, 6, 10), m.denimMat);
      upper.position.y = -0.18;
      upper.castShadow = true;
      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.32, 6, 10), m.denimMat);
      lower.position.y = -0.52;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.052, 0.165), m.shoeMat);
      shoe.position.set(0, -0.72, 0.032);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.016, 0.172), m.soleMat);
      sole.position.set(0, -0.748, 0.032);
      lg.add(upper, lower, shoe, sole);
    }
    bodyPivot.add(lg);
    return lg;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);

  if (seated) {
    root.traverse((o) => {
      o.frustumCulled = false;
    });
  }

  return {
    root,
    bodyPivot,
    headPivot,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    compactMirror,
    lipstickProp,
    snackBag,
    snackChip,
    leftLeg,
    rightLeg,
    hairBack,
  };
}

/**
 * Interactive Girlfriend Companion Controller ("น้องมิน · แฟนสาว"):
 * - Stands warmly at the starter home porch smiling & waving at you
 * - Press [E] to talk & invite her -> she speaks with sweet Thai voice & walks/follows you to the car!
 * - Can ALSO be called from inside the car / Map anytime -> she runs over and climbs into the passenger seat!
 * - Sits right beside you in BOTH 1st-Person Cockpit & 3rd-Person Chase views, smiling & leaning into curves!
 */
export class GirlfriendCompanion {
  public readonly worldRig: GirlfriendRig;
  public state: GirlfriendState = 'idle_home';
  public hasBeenInvited = false;
  public readonly pos = new THREE.Vector3(7.6, 0, 1.5);
  private yaw = -Math.PI * 0.55;
  private walkPhase = 0;

  constructor(scene: THREE.Scene) {
    this.worldRig = buildGirlfriendRig(false);
    this.pos.y = Math.max(0, getTerrainHeight(this.pos.x, this.pos.z));
    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.rotation.y = this.yaw;
    scene.add(this.worldRig.root);
  }

  public isNearPlayer(playerPos: THREE.Vector3): boolean {
    if (this.state === 'in_car') return false;
    return Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) < 3.6;
  }

  public inviteToFollow(): void {
    this.hasBeenInvited = true;
    this.state = 'following';
  }

  public callToBoardCar(vehiclePos: THREE.Vector3): void {
    this.hasBeenInvited = true;
    if (this.state === 'in_car') return;
    const dist = Math.hypot(vehiclePos.x - this.pos.x, vehiclePos.z - this.pos.z);
    if (dist > 34) {
      // If player called her from far down the highway, bring her nearby so she jogs happily up to the passenger door!
      this.pos.set(vehiclePos.x + 6.5, Math.max(0, getTerrainHeight(vehiclePos.x + 6.5, vehiclePos.z - 2)), vehiclePos.z - 2);
      this.worldRig.root.position.copy(this.pos);
    }
    this.state = 'boarding';
    this.worldRig.root.visible = true;
  }

  public onPlayerEnterCar(): boolean {
    if (!this.hasBeenInvited) return false;
    if (this.state === 'following') {
      this.state = 'boarding';
      return true;
    }
    return this.state === 'in_car';
  }

  public onPlayerExitCar(passengerDoorWorldPos: THREE.Vector3): void {
    if (this.state !== 'in_car') return;
    this.state = 'following';
    this.pos.set(
      passengerDoorWorldPos.x,
      Math.max(0, getTerrainHeight(passengerDoorWorldPos.x, passengerDoorWorldPos.z)),
      passengerDoorWorldPos.z
    );
    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.visible = true;
  }

  public isSeatedInCar(): boolean {
    return this.state === 'in_car';
  }

  public isAccompanyingOnFoot(playerPos: THREE.Vector3): boolean {
    if (!this.hasBeenInvited || this.state === 'idle_home' || this.state === 'in_car') return false;
    return Math.hypot(this.pos.x - playerPos.x, this.pos.z - playerPos.z) < 28;
  }

  public setCouplePhotoPose(pos: THREE.Vector3, yaw: number, elapsed: number): void {
    this.pos.copy(pos);
    this.yaw = yaw;
    this.worldRig.root.visible = true;
    this.worldRig.root.position.copy(pos);
    this.worldRig.root.rotation.y = yaw;
    this.worldRig.leftLeg.rotation.set(0, 0, 0);
    this.worldRig.rightLeg.rotation.set(0, 0, 0);
    // Sweet couple photo pose: leaning head lovingly slightly toward player + cheerful hand wave!
    this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.4) * 0.008;
    this.worldRig.bodyPivot.rotation.z = -0.06;
    this.worldRig.headPivot.rotation.set(-0.04, 0.04, -0.10);
    this.worldRig.leftArm.rotation.set(-0.18, 0, -0.14);
    this.worldRig.leftForearm.rotation.set(-0.35, 0, 0);
    this.worldRig.rightArm.rotation.set(-0.25, 0, -2.35 + Math.sin(elapsed * 5.2) * 0.14);
    this.worldRig.rightForearm.rotation.set(-0.4, 0, 0.2);
  }

  public update(
    dt: number,
    elapsed: number,
    isDriving: boolean,
    playerPos: THREE.Vector3,
    passengerDoorPos: THREE.Vector3,
    onBoardedCar: () => void
  ): void {
    if (this.state === 'in_car') {
      this.worldRig.root.visible = false;
      return;
    }

    this.worldRig.root.visible = true;

    let moving = false;
    if (this.state === 'idle_home') {
      // Turn head & body gently toward player and wave warmly when player approaches!
      const dx = playerPos.x - this.pos.x;
      const dz = playerPos.z - this.pos.z;
      const dist = Math.hypot(dx, dz);
      const targetYaw = Math.atan2(dx, dz);
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 4));
      this.worldRig.root.rotation.y = this.yaw;

      // Gentle friendly wave when player is within 10m!
      if (dist < 10) {
        this.worldRig.rightArm.rotation.z = THREE.MathUtils.lerp(
          this.worldRig.rightArm.rotation.z,
          -2.45 + Math.sin(elapsed * 6.5) * 0.28,
          Math.min(1, dt * 8)
        );
        this.worldRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.worldRig.rightArm.rotation.x, -0.25, dt * 6);
      } else {
        this.worldRig.rightArm.rotation.z = THREE.MathUtils.lerp(this.worldRig.rightArm.rotation.z, 0.08, dt * 6);
        this.worldRig.rightArm.rotation.x = THREE.MathUtils.lerp(this.worldRig.rightArm.rotation.x, 0, dt * 6);
      }
      this.worldRig.leftArm.rotation.set(0, 0, -0.08);
      this.worldRig.leftLeg.rotation.x = 0;
      this.worldRig.rightLeg.rotation.x = 0;
      this.worldRig.headPivot.rotation.set(Math.sin(elapsed * 2.1) * 0.04, Math.sin(elapsed * 1.4) * 0.08, Math.sin(elapsed * 1.8) * 0.05);
      this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.012;
      return;
    }

    // Target destination: follow closely behind player on foot, OR jog straight to the passenger door when boarding!
    const target = this.state === 'boarding' || isDriving ? passengerDoorPos : playerPos;
    const dx = target.x - this.pos.x;
    const dz = target.z - this.pos.z;
    const dist = Math.hypot(dx, dz);

    if ((this.state === 'boarding' || isDriving) && dist < 2.2) {
      // Hopped into the passenger seat!
      this.state = 'in_car';
      this.worldRig.root.visible = false;
      onBoardedCar();
      return;
    }

    const stopDist = this.state === 'boarding' || isDriving ? 0.5 : 2.1;
    if (dist > stopDist) {
      moving = true;
      const moveSpeed = this.state === 'boarding' || dist > 6.5 ? 5.6 : 3.6;
      const step = Math.min(dist - stopDist * 0.5, moveSpeed * dt);
      this.pos.x += (dx / dist) * step;
      this.pos.z += (dz / dist) * step;
      this.pos.y = Math.max(0, getTerrainHeight(this.pos.x, this.pos.z));
      this.yaw = lerpAngle(this.yaw, Math.atan2(dx, dz), Math.min(1, dt * 10));
    } else {
      // Stopped gently beside player -> face player with sweet warm smile!
      const pdx = playerPos.x - this.pos.x;
      const pdz = playerPos.z - this.pos.z;
      this.yaw = lerpAngle(this.yaw, Math.atan2(pdx, pdz), Math.min(1, dt * 6));
    }

    this.worldRig.root.position.copy(this.pos);
    this.worldRig.root.rotation.y = this.yaw;

    if (moving) {
      this.walkPhase += dt * (dist > 6.5 ? 11.5 : 8.2);
      const s = Math.sin(this.walkPhase);
      this.worldRig.leftLeg.rotation.x = s * 0.58;
      this.worldRig.rightLeg.rotation.x = -s * 0.58;
      this.worldRig.leftArm.rotation.set(-s * 0.48, 0, -0.08);
      this.worldRig.rightArm.rotation.set(s * 0.48, 0, 0.08);
      this.worldRig.bodyPivot.position.y = Math.abs(s) * 0.035;
      this.worldRig.hairBack.rotation.x = 0.14 + Math.abs(s) * 0.12;
      this.worldRig.headPivot.rotation.set(0.03, 0, s * 0.04);
    } else {
      this.worldRig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.worldRig.leftLeg.rotation.x, 0, dt * 10);
      this.worldRig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.worldRig.rightLeg.rotation.x, 0, dt * 10);
      this.worldRig.leftArm.rotation.set(0, 0, -0.08);
      this.worldRig.rightArm.rotation.set(0, 0, 0.08);
      this.worldRig.bodyPivot.position.y = Math.sin(elapsed * 2.2) * 0.01;
      this.worldRig.hairBack.rotation.x = 0.04;
      this.worldRig.headPivot.rotation.set(Math.sin(elapsed * 2.0) * 0.03, Math.sin(elapsed * 1.3) * 0.08, Math.sin(elapsed * 1.7) * 0.04);
    }
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}
