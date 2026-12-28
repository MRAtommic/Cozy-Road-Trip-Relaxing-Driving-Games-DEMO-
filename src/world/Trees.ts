import * as THREE from 'three';

/**
 * Painterly Procedural Foliage Card Texture (Alpha-Cutout Organic Leaf Cluster!)
 * Replaces rigid geometric cones/spheres with soft sunlit Ghibli/Firewatch tropical Thai canopies at 60 FPS!
 */
function makeFoliageCardTexture(baseRgb: string, hiRgb: string, darkRgb: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Layered organic leaf dabs (dark underside -> lush mid -> sunlit top tips)
  const drawCluster = (count: number, rMin: number, rMax: number, yBias: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i * 1.37);
      const dist = 12 + ((i * 29) % 36);
      const x = 64 + Math.cos(ang) * dist;
      const y = 64 + yBias + Math.sin(ang) * dist * 0.86;
      const r = rMin + ((i * 17) % (rMax - rMin));
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.15, r * 0.85, ang, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawCluster(18, 12, 22, 8, darkRgb);
  drawCluster(22, 11, 20, 0, baseRgb);
  drawCluster(16, 8, 15, -10, hiRgb);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
      n.set(0, 0.7, 0.7).applyQuaternion(q).normalize();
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

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4f3b28, roughness: 0.94 });
  const highlandTex = makeFoliageCardTexture('#2f5a32', '#528044', '#1d3b22');
  const shadeTex = makeFoliageCardTexture('#3e6d36', '#6da14c', '#264723');
  const goldenShowerTex = makeFoliageCardTexture('#e6b82e', '#ffe066', '#b88218');

  const highlandMat = new THREE.MeshStandardMaterial({
    map: highlandTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.86,
  });
  const shadeMat = new THREE.MeshStandardMaterial({
    map: shadeTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.84,
  });
  const goldenMat = new THREE.MeshStandardMaterial({
    map: goldenShowerTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.78,
  });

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
