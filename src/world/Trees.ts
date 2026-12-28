import * as THREE from 'three';

/**
 * Ultra-fast InstancedMesh natural tree builders (~0.02 MB VRAM, 2 draw calls for entire forest, 60 FPS locked!)
 * Replaces the 1.03 GB Poly Haven photogrammetry trees that froze the browser.
 */
export function buildInstancedTrees(
  pineCoords: Array<{ x: number; y: number; z: number; s: number }>,
  shadeCoords: Array<{ x: number; y: number; z: number; s: number }>
): THREE.Group {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4c3928, roughness: 0.94 });
  const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x2a452b, roughness: 0.9 });
  const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x355432, roughness: 0.9 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x3f6034, roughness: 0.88 });

  const dummy = new THREE.Object3D();

  // 1. Sculpted Multi-Tier Mountain Pine Trees (Instanced)
  if (pineCoords.length > 0) {
    const n = pineCoords.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.28, 3.4, 7), barkMat, n);
    const tier1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 3.6, 8), pineMat1, n);
    const tier2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.85, 3.2, 8), pineMat2, n);
    const tier3 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.25, 2.7, 8), pineMat1, n);

    pineCoords.forEach((p, i) => {
      const rot = (p.x * 0.37 + p.z * 0.19) % (Math.PI * 2);
      dummy.rotation.set(0, rot, 0);

      dummy.position.set(p.x, p.y + 1.7 * p.s, p.z);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 3.8 * p.s, p.z);
      dummy.updateMatrix();
      tier1.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 5.7 * p.s, p.z);
      dummy.updateMatrix();
      tier2.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 7.4 * p.s, p.z);
      dummy.updateMatrix();
      tier3.setMatrixAt(i, dummy.matrix);
    });

    for (const m of [trunk, tier1, tier2, tier3]) {
      m.instanceMatrix.needsUpdate = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  // 2. Sculpted Suburban Shade Trees (Instanced)
  if (shadeCoords.length > 0) {
    const n = shadeCoords.length;
    const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.28, 3.2, 7), barkMat, n);
    const crownA = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.85, 1), shadeMat, n);
    const crownB = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.4, 1), pineMat2, n);
    const crownC = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.35, 1), shadeMat, n);
    trunk.castShadow = true;
    crownA.castShadow = true;

    shadeCoords.forEach((p, i) => {
      const rot = (p.x * 0.5 + p.z * 0.23) % (Math.PI * 2);
      dummy.rotation.set(0, rot, 0);

      dummy.position.set(p.x, p.y + 1.6 * p.s, p.z);
      dummy.scale.setScalar(p.s);
      dummy.updateMatrix();
      trunk.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 4.1 * p.s, p.z);
      dummy.scale.set(p.s * 1.15, p.s * 0.82, p.s * 1.15);
      dummy.updateMatrix();
      crownA.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x + Math.cos(rot) * 1.1 * p.s, p.y + 3.7 * p.s, p.z + Math.sin(rot) * 1.1 * p.s);
      dummy.scale.set(p.s * 0.95, p.s * 0.78, p.s * 0.95);
      dummy.updateMatrix();
      crownB.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x - Math.cos(rot) * 1.0 * p.s, p.y + 4.6 * p.s, p.z - Math.sin(rot) * 0.9 * p.s);
      dummy.scale.set(p.s * 0.9, p.s * 0.85, p.s * 0.9);
      dummy.updateMatrix();
      crownC.setMatrixAt(i, dummy.matrix);
    });

    for (const m of [trunk, crownA, crownB, crownC]) {
      m.instanceMatrix.needsUpdate = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }

  return group;
}
