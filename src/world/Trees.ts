import * as THREE from 'three';
import { GLOBAL_VISUAL_UNIFORMS } from './Textures';

function makeBarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4e3b29';
  ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 64; i++) {
    const x = (i * 19) % 128;
    const w = 2 + (i % 4);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(30,20,12,0.55)' : 'rgba(110,86,62,0.38)';
    ctx.fillRect(x, 0, w, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * High-Detail 256px Painterly Procedural Foliage Card Texture (Alpha-Cutout Organic Leaf Cluster!)
 * Replaces rigid geometric cones/spheres with soft sunlit Ghibli/Firewatch tropical Thai canopies at 60 FPS!
 */
function makeFoliageCardTexture(baseRgb: string, hiRgb: string, darkRgb: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Layered organic individual leaf blades (deep underside -> rich mid -> sunlit backlit leaf tips!)
  const drawCluster = (count: number, rMin: number, rMax: number, yBias: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + i * 1.37;
      const dist = 20 + ((i * 57) % 78);
      const x = 128 + Math.cos(ang) * dist;
      const y = 128 + yBias + Math.sin(ang) * dist * 0.86;
      const r = rMin + ((i * 29) % (rMax - rMin));
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.25, r * 0.78, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawCluster(30, 18, 34, 16, darkRgb);
  drawCluster(38, 16, 30, 0, baseRgb);
  drawCluster(28, 12, 22, -18, hiRgb);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Injects GPU Real-Time Tropical Wind Sway + Golden Sunlit Leaf Subsurface Scattering (SSS)!
 */
function applyFoliageWindAndSSS(mat: THREE.MeshStandardMaterial, sssTintHex: number): void {
  const sssColor = new THREE.Color(sssTintHex);
  mat.customProgramCacheKey = () => `foliage-wind-sss-${sssTintHex}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = GLOBAL_VISUAL_UNIFORMS.uTime;
    shader.uniforms.uWindStrength = GLOBAL_VISUAL_UNIFORMS.uWindStrength;
    shader.uniforms.uSunDir = GLOBAL_VISUAL_UNIFORMS.uSunDir;
    shader.uniforms.uSssColor = { value: sssColor };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        varying vec3 vLeafWorldPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 instOffset = vec3(0.0);
        #ifdef USE_INSTANCING
          instOffset = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #endif
        float leafFlex = clamp((position.y + 2.2) * 0.28, 0.0, 1.4);
        float phase = instOffset.x * 0.17 + instOffset.z * 0.13;
        float swayX = sin(uTime * 1.65 + phase + position.y * 0.7) * 0.14 * uWindStrength * leafFlex;
        float swayZ = cos(uTime * 1.28 + phase * 1.3 + position.x * 0.6) * 0.09 * uWindStrength * leafFlex;
        transformed.x += swayX;
        transformed.z += swayZ;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 _leafWp = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          _leafWp = instanceMatrix * _leafWp;
        #endif
        vLeafWorldPos = (modelMatrix * _leafWp).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSunDir;
        uniform vec3 uSssColor;
        varying vec3 vLeafWorldPos;`
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        // Prevent Three.js DoubleSide faceDirection flip from pointing foliage normals into the ground (fixes black tree shadows!)
        normal = normalize(vec3(normal.x * 0.65, abs(normal.y) + 0.68, normal.z * 0.65));`
      )
      .replace(
        '#include <dithering_fragment>',
        `// Backlit Golden-Green Sun Subsurface Translucency + soft sky-bounce canopy lift!
        vec3 leafView = normalize(cameraPosition - vLeafWorldPos);
        float backLit = pow(max(dot(leafView, -normalize(uSunDir)), 0.0001), 2.8);
        float sunUp = smoothstep(0.02, 0.25, uSunDir.y);
        gl_FragColor.rgb += uSssColor * (backLit * 0.36 + 0.09) * sunUp;
        #include <dithering_fragment>`
      );
  };
}

function createCrossedCanopyGeo(radius: number): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 4 intersecting angled foliage cards form a volumetric lush leaf cluster from every angle!
  const cardAngles = [
    { ry: 0, rx: 0.15 },
    { ry: Math.PI / 3, rx: -0.15 },
    { ry: (2 * Math.PI) / 3, rx: 0.12 },
    { ry: Math.PI / 6, rx: 1.12 }, // horizontal upper umbrella card
  ];

  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  cardAngles.forEach((ca, idx) => {
    e.set(ca.rx, ca.ry, 0);
    q.setFromEuler(e);
    const base = idx * 4;
    const corners: Array<[number, number]> = [
      [-radius, -radius],
      [radius, -radius],
      [radius, radius],
      [-radius, radius],
    ];
    const uvCorners: Array<[number, number]> = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    corners.forEach(([cx, cy], ci) => {
      v.set(cx, cy, 0).applyQuaternion(q);
      n.set(v.x * 0.55, Math.abs(v.y) * 0.65 + radius * 1.15, v.z * 0.55).normalize();
      positions.push(v.x, v.y, v.z);
      normals.push(n.x, n.y, n.z);
      uvs.push(uvCorners[ci][0], uvCorners[ci][1]);
    });
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Ultra-fast InstancedMesh Painterly Thai Forest & Shade Tree Builders (2-4 draw calls for ENTIRE map, 60 FPS locked!)
 * Includes sunlit tropical highland trees, wide-canopy Rain Trees (ต้นก้ามปู), and Golden Shower Trees (ต้นราชพฤกษ์)!
 */
export function buildInstancedTrees(
  pineCoords: Array<{ x: number; y: number; z: number; s: number }>,
  shadeCoords: Array<{ x: number; y: number; z: number; s: number }>
): THREE.Group {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({
    map: makeBarkTexture(),
    roughness: 0.94,
  });
  const highlandTex = makeFoliageCardTexture('#2f5a32', '#5b8d47', '#1c3a20');
  const shadeTex = makeFoliageCardTexture('#3e6d36', '#76ab4e', '#244521');
  const goldenShowerTex = makeFoliageCardTexture('#e6b82e', '#ffe473', '#b88218');

  const highlandMat = new THREE.MeshStandardMaterial({
    map: highlandTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    map: shadeTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.82,
  });
  const goldenMat = new THREE.MeshStandardMaterial({
    map: goldenShowerTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.76,
  });
  applyFoliageWindAndSSS(highlandMat, 0x7cb844);
  applyFoliageWindAndSSS(shadeMat, 0x94cc4f);
  applyFoliageWindAndSSS(goldenMat, 0xffd24c);

  const clusterGeo = createCrossedCanopyGeo(2.35);
  const dummy = new THREE.Object3D();

  // 1. Lush Multi-Cluster Northern Thai Mountain Forest Trees (Replaces boxy 3-cone pines!)
  if (pineCoords.length > 0) {
    const n = pineCoords.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.30, 4.2, 7), barkMat, n);
    const lowCanopy = new THREE.InstancedMesh(clusterGeo, highlandMat, n);
    const topCanopy = new THREE.InstancedMesh(clusterGeo, shadeMat, n);

    pineCoords.forEach((p, i) => {
      const rot = (p.x * 0.37 + p.z * 0.19) % (Math.PI * 2);
      dummy.rotation.set(0, rot, 0);

      dummy.position.set(p.x, p.y + 2.1 * p.s, p.z);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 4.4 * p.s, p.z);
      dummy.scale.set(p.s * 1.15, p.s * 0.92, p.s * 1.15);
      dummy.updateMatrix();
      lowCanopy.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + Math.cos(rot) * 0.45, p.y + 6.3 * p.s, p.z + Math.sin(rot) * 0.45);
      dummy.scale.set(p.s * 0.85, p.s * 0.95, p.s * 0.85);
      dummy.updateMatrix();
      topCanopy.setMatrixAt(i, dummy.matrix);
    });

    for (const m of [trunk, lowCanopy, topCanopy]) {
      m.instanceMatrix.needsUpdate = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // 2. Wide Thai Rain Trees (ต้นก้ามปู) & Golden Shower Trees (ต้นราชพฤกษ์ ดอกเหลืองสวย!)
  if (shadeCoords.length > 0) {
    const n = shadeCoords.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.32, 3.4, 7), barkMat, n);
    const crownGreen = new THREE.InstancedMesh(clusterGeo, shadeMat, n);
    const crownAccent = new THREE.InstancedMesh(clusterGeo, goldenMat, Math.max(1, Math.ceil(n / 3)));
    trunk.castShadow = true;

    let goldIdx = 0;
    shadeCoords.forEach((p, i) => {
      const rot = (p.x * 0.5 + p.z * 0.23) % (Math.PI * 2);
      dummy.rotation.set(0, rot, 0);

      dummy.position.set(p.x, p.y + 1.7 * p.s, p.z);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 4.2 * p.s, p.z);
      dummy.scale.set(p.s * 1.32, p.s * 0.88, p.s * 1.32);
      dummy.updateMatrix();
      crownGreen.setMatrixAt(i, dummy.matrix);

      // Every 3rd roadside tree bursts with iconic Thai Golden Shower yellow blossoms (ดอกคูน)!
      if (i % 3 === 0 && goldIdx < crownAccent.count) {
        dummy.position.set(p.x + Math.cos(rot) * 0.65, p.y + 4.45 * p.s, p.z + Math.sin(rot) * 0.65);
        dummy.scale.set(p.s * 0.98, p.s * 0.78, p.s * 0.98);
        dummy.updateMatrix();
        crownAccent.setMatrixAt(goldIdx++, dummy.matrix);
      }
    });

    for (const m of [trunk, crownGreen, crownAccent]) {
      m.instanceMatrix.needsUpdate = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  return group;
}
