import * as THREE from 'three';

/**
 * Custom GLSL Additive Volumetric Light Cone Material
 * Soft Fresnel edge fade + smooth axial distance falloff -> cinematic god-rays, headlight cones & lighthouse beam!
 */
export function createVolumetricConeMaterial(colorHex: number, baseOpacity = 0.22): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: baseOpacity },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vec4 mvPos = viewMatrix * wp;
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec3 vWorldPos;
      void main() {
        // Axial fade from bright apex (vUv.y = 1) to soft zero tail (vUv.y = 0)
        float axial = smoothstep(0.0, 0.72, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
        // Edge softness using view-normal grazing fade (no hard cone silhouette!)
        vec3 V = normalize(vViewPos + vec3(0.0, 0.0, 0.0001));
        vec3 N = normalize(vNormalView + vec3(0.0, 0.0, 0.0001));
        float edge = pow(max(abs(dot(N, V)), 0.0001), 1.65);
        // Subtle animated drifting atmospheric dust-mote shimmer inside sun shafts!
        float shimmer = 0.86 + 0.14 * sin(vWorldPos.y * 0.45 - uTime * 1.1 + vUv.x * 12.56)
                             * cos(vWorldPos.x * 0.25 + uTime * 0.7);
        float alpha = axial * edge * uOpacity * shimmer;
        gl_FragColor = vec4(uColor * alpha, alpha);
      }
    `,
  });
}

export interface VolumetricSystem {
  group: THREE.Group;
  lighthouseBeam: THREE.Group;
  update: (elapsed: number, daylight: number, golden: number, sunDir: THREE.Vector3) => void;
}

/**
 * Places cinematic Volumetric Sun Shafts (God Rays) at the Golden Buddha Temple,
 * Mountain Overlook, plus a sweeping Coastal Lighthouse Volumetric Beacon Beam!
 */
export function buildVolumetricEffects(
  templePos: THREE.Vector3,
  mountainPos: THREE.Vector3,
  lighthouseBeaconPos: THREE.Vector3
): VolumetricSystem {
  const group = new THREE.Group();
  const rayMats: THREE.ShaderMaterial[] = [];
  const sunShaftMeshes: THREE.Mesh[] = [];

  const addSunShaft = (pos: THREE.Vector3, rTop: number, rBot: number, len: number, opacity: number) => {
    const geo = new THREE.CylinderGeometry(rTop, rBot, len, 18, 1, true);
    const mat = createVolumetricConeMaterial(0xffe0a3, opacity);
    rayMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + len * 0.42, pos.z);
    mesh.rotation.z = 0.28;
    mesh.rotation.x = -0.18;
    group.add(mesh);
    sunShaftMeshes.push(mesh);
    return mesh;
  };

  // Golden God Rays blessing the Giant Golden Buddha & Ubosot!
  addSunShaft(templePos, 2.2, 10.5, 42, 0.13);
  addSunShaft(templePos.clone().add(new THREE.Vector3(-4.5, 0, 5)), 1.4, 7.0, 36, 0.09);

  // Mountain Pine Forest morning sunbeams over the Overlook deck + expanded highway landmarks!
  addSunShaft(mountainPos, 2.8, 13.0, 48, 0.13);
  addSunShaft(mountainPos.clone().add(new THREE.Vector3(6, 0, -14)), 2.2, 10.0, 44, 0.11);
  addSunShaft(new THREE.Vector3(mountainPos.x - 14, mountainPos.y - 2, 815), 2.6, 12.0, 46, 0.11);
  addSunShaft(new THREE.Vector3(24, 14, 3550), 3.2, 15.0, 52, 0.12);
  addSunShaft(new THREE.Vector3(18, 18, 4600), 3.0, 14.0, 50, 0.11);

  // Low Drifting Mountain Valley Mist Banks (Zone 3 — ethereal morning/dusk haze!)
  const mistCanvas = document.createElement('canvas');
  mistCanvas.width = 256;
  mistCanvas.height = 128;
  const mctx = mistCanvas.getContext('2d')!;
  const mg = mctx.createRadialGradient(128, 64, 10, 128, 64, 120);
  mg.addColorStop(0, 'rgba(232,240,245,0.45)');
  mg.addColorStop(1, 'rgba(232,240,245,0.0)');
  mctx.fillStyle = mg;
  mctx.fillRect(0, 0, 256, 128);
  const mistTex = new THREE.CanvasTexture(mistCanvas);
  const mistMat = new THREE.MeshBasicMaterial({
    map: mistTex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistBanks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(140, 28), mistMat);
    plane.position.set(
      mountainPos.x + (i % 2 === 0 ? -48 : 54),
      mountainPos.y + 4 + (i % 3) * 3.5,
      680 + i * 78
    );
    plane.rotation.y = (i % 2 === 0 ? 0.3 : -0.3);
    group.add(plane);
    mistBanks.push(plane);
  }

  // Sweeping Coastal Lighthouse Rotating Volumetric Dual Beam!
  const lighthouseBeam = new THREE.Group();
  lighthouseBeam.position.copy(lighthouseBeaconPos);
  const beamMat = createVolumetricConeMaterial(0xffe6a6, 0.34);
  const beamGeo = new THREE.CylinderGeometry(0.45, 7.5, 68, 16, 1, true);
  beamGeo.rotateZ(Math.PI / 2);
  beamGeo.translate(34, 0, 0);
  const beamA = new THREE.Mesh(beamGeo, beamMat);
  const beamB = new THREE.Mesh(beamGeo, beamMat);
  beamB.rotation.y = Math.PI;
  lighthouseBeam.add(beamA, beamB);
  group.add(lighthouseBeam);

  const update = (elapsed: number, daylight: number, golden: number, sunDir: THREE.Vector3) => {
    const shaftStrength = Math.max(0.0, daylight * 0.65 + golden * 1.15);
    const tiltZ = THREE.MathUtils.clamp(-sunDir.x * 0.55, -0.45, 0.45);
    const tiltX = THREE.MathUtils.clamp(sunDir.z * 0.35, -0.35, 0.35);
    for (const s of sunShaftMeshes) {
      s.rotation.z = tiltZ;
      s.rotation.x = tiltX;
    }
    for (const m of rayMats) {
      m.uniforms.uTime.value = elapsed;
      m.uniforms.uOpacity.value = 0.13 * shaftStrength;
      m.uniforms.uColor.value.setRGB(
        1.0,
        0.84 - golden * 0.12,
        0.58 - golden * 0.18
      );
    }
    beamMat.uniforms.uTime.value = elapsed;
    // Mountain mist glows softest during early morning & golden hour!
    mistMat.opacity = 0.12 + golden * 0.36;
    mistBanks.forEach((b, i) => {
      b.position.x += Math.sin(elapsed * 0.18 + i) * 0.02;
    });
    // Slowly rotate the lighthouse beam continuously (brighter at dusk/night!)
    lighthouseBeam.rotation.y = elapsed * 0.65;
    beamMat.uniforms.uOpacity.value = 0.14 + (1 - daylight) * 0.36;
    if (sunDir.y < 0.02) {
      for (const m of rayMats) m.uniforms.uOpacity.value *= 0.25;
    }
  };

  return { group, lighthouseBeam, update };
}
