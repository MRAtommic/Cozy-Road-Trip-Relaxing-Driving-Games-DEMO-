import * as THREE from 'three';
import { GLOBAL_VISUAL_UNIFORMS } from '../world/Textures';

export interface PalmPlacement {
  x: number;
  y: number;
  z: number;
  scale: number;
  yaw: number; // direction the curved trunk leans toward (e.g., toward the turquoise ocean!)
}

/**
 * Procedural Ringed Coconut Palm Bark Texture (Horizontal Leaf-Scar Rings + Fibrous Grain!)
 */
function createPalmBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#73604b';
  ctx.fillRect(0, 0, 128, 512);

  // Authentic horizontal ringed leaf-scars along coconut trunk
  for (let y = 0; y < 512; y += 16) {
    const shade = 92 + ((y * 13) % 24);
    ctx.fillStyle = `rgb(${shade + 18}, ${shade + 5}, ${shade - 10})`;
    ctx.fillRect(0, y, 128, 11);
    // Dark recessed scar crease between rings
    ctx.fillStyle = '#47392b';
    ctx.fillRect(0, y + 11, 128, 3);
    // Sunlit pale rim right below crease
    ctx.fillStyle = '#927f69';
    ctx.fillRect(0, y + 14, 128, 2);
  }
  // Subtle vertical woody fibers
  ctx.fillStyle = 'rgba(40, 28, 18, 0.12)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect((i * 29) % 128, (i * 67) % 512, 2, 18);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  return tex;
}

/**
 * High-Detail Painted Feathered Pinnate Coconut Frond Alpha-Cutout Texture (512x512!)
 * - Central golden-green curved midrib stem
 * - 36 pairs of slender pointed drooping leaflets with rich sunlit-to-shadow depth
 */
function createFeatheredFrondTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;

  // Draw 34 pairs of slender pointed pinnate leaflets from base (y=490) to tip (y=16)
  const pairs = 34;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 = base near trunk, 1 = frond tip
    const y = 478 - t * 452;

    // Natural graceful silhouette envelope (narrow at stem base, lush wide in middle, pointed at tip)
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const len = (42 + env * 195) * (0.92 + ((i * 19) % 10) * 0.016);
    const baseW = 7.5 + env * 4.5;
    const sweepBack = 28 + t * 38; // leaflets angle gracefully forward toward tip

    for (const side of [-1, 1]) {
      const tipX = cx + side * len;
      const tipY = y - sweepBack;
      const ctrlX = cx + side * len * 0.56;
      const ctrlY = y - sweepBack * 0.25;

      // Rich organic green gradient per leaflet (deeper emerald near spine -> sunlit lime tips!)
      const grad = ctx.createLinearGradient(cx, y, tipX, tipY);
      const vary = ((i * 7 + (side > 0 ? 3 : 0)) % 14) - 7;
      grad.addColorStop(0, `rgb(${44 + vary}, ${92 + vary}, ${34})`);
      grad.addColorStop(0.55, `rgb(${64 + vary}, ${126 + vary}, ${42})`);
      grad.addColorStop(1, `rgb(${102 + vary}, ${152 + vary}, ${52})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, y - baseW * 0.5);
      ctx.quadraticCurveTo(ctrlX, ctrlY - baseW * 0.45, tipX, tipY);
      ctx.quadraticCurveTo(ctrlX, ctrlY + baseW * 0.4, cx, y + baseW * 0.5);
      ctx.closePath();
      ctx.fill();

      // Thin sunlit vein line down the leaflet center
      ctx.strokeStyle = 'rgba(182, 212, 98, 0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }
  }

  // Central woody golden-green midrib stem (ก้านทางมะพร้าว)
  const stemGrad = ctx.createLinearGradient(cx, 505, cx, 18);
  stemGrad.addColorStop(0, '#6e7b36');
  stemGrad.addColorStop(0.5, '#8ca844');
  stemGrad.addColorStop(1, '#a8c254');
  ctx.fillStyle = stemGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 10, 508);
  ctx.lineTo(cx + 10, 508);
  ctx.lineTo(cx + 2, 18);
  ctx.lineTo(cx - 2, 18);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Curved Tapered Coconut Palm Trunk Geometry along a graceful sweeping arc (+X lean)!
 * Returns geometry + exact crown top position so fronds & coconuts sit 100% flush on the neck.
 */
function createCurvedPalmTrunkGeo(): { geo: THREE.BufferGeometry; topPos: THREE.Vector3 } {
  const segsY = 12;
  const segsR = 9;
  const height = 8.4;
  const maxLeanX = 1.85;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segsY; iy++) {
    const t = iy / segsY;
    // Graceful natural S-sweeping coastal palm curve leaning out toward the ocean
    const cx = Math.pow(t, 1.55) * maxLeanX + Math.sin(t * Math.PI) * 0.25;
    const cy = t * height - Math.pow(t, 2.4) * 0.32;
    const cz = Math.sin(t * Math.PI * 1.1) * 0.14;

    // Flared root buttress at ground (0.35m) -> slender ringed shaft (0.17m) -> crown neck (0.14m)
    const rootFlare = Math.exp(-t * 11) * 0.16;
    const radius = 0.22 - t * 0.085 + rootFlare;

    // Tangent tilt angle for ring cross-section
    const dx = 1.55 * Math.pow(Math.max(0.001, t), 0.55) * maxLeanX + Math.cos(t * Math.PI) * Math.PI * 0.25;
    const dy = height - 2.4 * Math.pow(Math.max(0.001, t), 1.4) * 0.32;
    const tilt = Math.atan2(dx, dy);
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    for (let ir = 0; ir <= segsR; ir++) {
      const a = (ir / segsR) * Math.PI * 2;
      const lx = Math.cos(a) * radius;
      const lz = Math.sin(a) * radius;
      const wx = cx + lx * cosT;
      const wy = cy - lx * sinT;
      const wz = cz + lz;
      positions.push(wx, wy, wz);
      uvs.push(ir / segsR, t);
    }
  }

  const rowStride = segsR + 1;
  for (let iy = 0; iy < segsY; iy++) {
    for (let ir = 0; ir < segsR; ir++) {
      const a = iy * rowStride + ir;
      const b = a + 1;
      const c = (iy + 1) * rowStride + ir;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return {
    geo,
    topPos: new THREE.Vector3(maxLeanX, height - 0.34, 0),
  };
}

/**
 * Graceful 3D Arched & V-Folded Palm Frond Ribbon Geometry (10 lengthwise segments x 3 width verts!)
 * Rises upward from crown -> spreads lushly -> droops softly at the tip like a real Samui coconut palm!
 */
function createArchedPalmFrondGeo(): THREE.BufferGeometry {
  const segsZ = 10;
  const length = 4.15;
  const halfWidth = 1.05;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segsZ; iz++) {
    const t = iz / segsZ; // 0 = attached at crown, 1 = drooping tip
    const z = t * length;
    // Natural parabolic arch: climbs up to +0.58m then droops gracefully to -1.15m at tip
    const archY = Math.sin(t * Math.PI * 0.78) * 0.62 - Math.pow(t, 2.35) * 1.48;
    // Slight V-fold downward droop on left & right edges so frond has lush 3D volume from EVERY camera angle!
    const edgeDrop = 0.14 + Math.sin(t * Math.PI) * 0.22;
    const vCoord = t; // maps y=512 (base) -> y=0 (tip) cleanly

    // Left edge (u=0), Raised center spine (u=0.5), Right edge (u=1)
    positions.push(
      -halfWidth, archY - edgeDrop, z,
       0,         archY + 0.05,     z,
       halfWidth, archY - edgeDrop, z
    );
    uvs.push(0, vCoord, 0.5, vCoord, 1, vCoord);
  }

  for (let iz = 0; iz < segsZ; iz++) {
    const r0 = iz * 3;
    const r1 = (iz + 1) * 3;
    // Left leaflet strip
    indices.push(r0, r1, r0 + 1, r0 + 1, r1, r1 + 1);
    // Right leaflet strip
    indices.push(r0 + 1, r1 + 1, r0 + 2, r0 + 2, r1 + 1, r1 + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Shared cached geometries & textures so beach + offshore island share VRAM cleanly!
let cachedBarkTex: THREE.CanvasTexture | null = null;
let cachedFrondTex: THREE.CanvasTexture | null = null;
let cachedTrunk: { geo: THREE.BufferGeometry; topPos: THREE.Vector3 } | null = null;
let cachedFrondGeo: THREE.BufferGeometry | null = null;

/**
 * Builds an entire lush tropical coconut grove in just 3 InstancedMesh draw calls (60 FPS locked!):
 *  1) Curved Ringed-Bark Trunks
 *  2) 12 Layered Arching Feathered Pinnate Fronds per Tree (with gentle tropical breeze sway!)
 *  3) Hanging Clusters of 4 Green/Golden Coconuts tucked under every crown!
 */
export function buildInstancedCoconutPalms(
  palms: PalmPlacement[],
  windUniform?: { value: number }
): THREE.Group {
  const group = new THREE.Group();
  if (palms.length === 0) return group;

  if (!cachedBarkTex) cachedBarkTex = createPalmBarkTexture();
  if (!cachedFrondTex) cachedFrondTex = createFeatheredFrondTexture();
  if (!cachedTrunk) cachedTrunk = createCurvedPalmTrunkGeo();
  if (!cachedFrondGeo) cachedFrondGeo = createArchedPalmFrondGeo();

  const trunkMat = new THREE.MeshStandardMaterial({
    map: cachedBarkTex,
    roughness: 0.92,
    metalness: 0.02,
  });

  const frondMat = new THREE.MeshStandardMaterial({
    map: cachedFrondTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.02,
  });

  if (windUniform) {
    frondMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniform;
      shader.uniforms.uWindStrength = GLOBAL_VISUAL_UNIFORMS.uWindStrength;
      shader.uniforms.uSunDir = GLOBAL_VISUAL_UNIFORMS.uSunDir;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWindTime;
          uniform float uWindStrength;
          varying vec3 vPalmWorldPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float tipFlex = clamp(position.z * 0.25, 0.0, 1.25);
           float wave = sin(uWindTime * 1.7 + position.z * 0.65) * 0.18 * tipFlex * uWindStrength;
           transformed.y += wave;
           transformed.x += cos(uWindTime * 1.3 + position.z * 0.5) * 0.11 * tipFlex * uWindStrength;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 _palmWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            _palmWp = instanceMatrix * _palmWp;
          #endif
          vPalmWorldPos = (modelMatrix * _palmWp).xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uSunDir;
          varying vec3 vPalmWorldPos;`
        )
        .replace(
          '#include <dithering_fragment>',
          `vec3 palmV = normalize(cameraPosition - vPalmWorldPos);
          float palmSss = pow(max(dot(palmV, -normalize(uSunDir)), 0.0001), 3.0);
          gl_FragColor.rgb += vec3(0.45, 0.68, 0.18) * palmSss * smoothstep(0.02, 0.24, uSunDir.y) * 0.36;
          #include <dithering_fragment>`
        );
    };
  }

  const coconutMat = new THREE.MeshStandardMaterial({
    color: 0x5c7a2c,
    roughness: 0.55,
    metalness: 0.05,
  });

  const n = palms.length;
  const frondsPerTree = 12;
  const nutsPerTree = 4;

  const trunkInst = new THREE.InstancedMesh(cachedTrunk.geo, trunkMat, n);
  const frondInst = new THREE.InstancedMesh(cachedFrondGeo, frondMat, n * frondsPerTree);
  const nutInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 7), coconutMat, n * nutsPerTree);
  trunkInst.castShadow = true;
  trunkInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const topLocal = cachedTrunk.topPos;
  const topWorld = new THREE.Vector3();

  // 3 natural frond crown layers: 4 young upright -> 5 wide sweeping -> 3 lower drooping
  const crownLayers: Array<{ pitch: number; yawOff: number; scale: number; roll: number }> = [
    // Upper sunlit young fronds
    { pitch: -0.52, yawOff: 0.1, scale: 0.72, roll: 0.06 },
    { pitch: -0.48, yawOff: 1.65, scale: 0.76, roll: -0.05 },
    { pitch: -0.55, yawOff: 3.2, scale: 0.70, roll: 0.05 },
    { pitch: -0.46, yawOff: 4.75, scale: 0.74, roll: -0.06 },
    // Full sweeping mid-crown
    { pitch: -0.10, yawOff: 0.45, scale: 1.04, roll: 0.08 },
    { pitch: -0.14, yawOff: 1.70, scale: 1.00, roll: -0.07 },
    { pitch: -0.08, yawOff: 2.95, scale: 1.06, roll: 0.06 },
    { pitch: -0.12, yawOff: 4.22, scale: 0.98, roll: -0.08 },
    { pitch: -0.06, yawOff: 5.50, scale: 1.02, roll: 0.05 },
    // Lower graceful drooping fronds
    { pitch: 0.28, yawOff: 1.05, scale: 0.94, roll: 0.1 },
    { pitch: 0.32, yawOff: 3.15, scale: 0.90, roll: -0.09 },
    { pitch: 0.26, yawOff: 5.20, scale: 0.92, roll: 0.08 },
  ];

  palms.forEach((p, idx) => {
    // 1. Curved Trunk
    dummy.position.set(p.x, p.y - 0.12, p.z);
    dummy.rotation.set(0, p.yaw, 0);
    dummy.scale.setScalar(p.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // Exact world-space position of the curved trunk's crown neck
    topWorld.copy(topLocal).multiplyScalar(p.scale);
    topWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw);
    topWorld.add(new THREE.Vector3(p.x, p.y - 0.12, p.z));

    // 2. 12 Layered Feathered Pinnate Fronds radiating naturally around crown!
    crownLayers.forEach((cl, fi) => {
      dummy.position.copy(topWorld);
      dummy.rotation.order = 'YXZ';
      dummy.rotation.set(cl.pitch, p.yaw + cl.yawOff + idx * 0.55, cl.roll);
      dummy.scale.setScalar(p.scale * cl.scale);
      dummy.updateMatrix();
      frondInst.setMatrixAt(idx * frondsPerTree + fi, dummy.matrix);
    });

    // 3. Hanging Cluster of 4 Fresh Thai Coconuts tucked right under the fronds!
    for (let ni = 0; ni < nutsPerTree; ni++) {
      const a = (ni / nutsPerTree) * Math.PI * 2 + idx;
      dummy.position.set(
        topWorld.x + Math.cos(a) * 0.24 * p.scale,
        topWorld.y - 0.26 * p.scale,
        topWorld.z + Math.sin(a) * 0.24 * p.scale
      );
      dummy.rotation.set(0.2, a, 0.15);
      dummy.scale.set(p.scale * 0.95, p.scale * 1.18, p.scale * 0.95);
      dummy.updateMatrix();
      nutInst.setMatrixAt(idx * nutsPerTree + ni, dummy.matrix);
    }
  });

  trunkInst.instanceMatrix.needsUpdate = true;
  frondInst.instanceMatrix.needsUpdate = true;
  nutInst.instanceMatrix.needsUpdate = true;
  group.add(trunkInst, frondInst, nutInst);
  return group;
}
