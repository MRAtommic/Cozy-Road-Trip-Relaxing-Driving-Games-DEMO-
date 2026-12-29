import * as THREE from 'three';

export interface WaterShaderHandle {
  material: THREE.ShaderMaterial;
  update: (elapsed: number, sunDir: THREE.Vector3, fogColor: THREE.Color, fogDensity: number) => void;
}

/**
 * Next-Gen Tropical Thai Ocean & Caustics GLSL Water Shader (v95):
 * - 5-Directional steep Gerstner-inspired swell displacement + analytical wave normals
 * - Subsurface Scattering (SSS) glowing Andaman turquoise wave-crest translucency
 * - Animated shallow underwater caustics + dual-layer micro capillary ripples
 * - Crisp diamond sun/moon specular sparkle trail + Fresnel sky reflection
 * - Multi-band cellular shoreline surf foam rolling naturally onto the beach
 */
export function createWaterShaderMaterial(opts: {
  shallowColor?: number;
  deepColor?: number;
  skyColor?: number;
  waveAmp?: number;
  foamEdgeX?: number;
  isPond?: boolean;
}): WaterShaderHandle {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1d2) },
      uShallowColor: { value: new THREE.Color(opts.shallowColor ?? 0x20b5c4) },
      uDeepColor: { value: new THREE.Color(opts.deepColor ?? 0x073b59) },
      uSkyColor: { value: new THREE.Color(opts.skyColor ?? 0x9ec9e8) },
      uFogColor: { value: new THREE.Color(0xc2d8ec) },
      uFogDensity: { value: 0.00085 },
      uWaveAmp: { value: opts.waveAmp ?? 0.28 },
      uFoamEdgeX: { value: opts.foamEdgeX ?? 34.0 },
      uIsPond: { value: opts.isPond ? 1.0 : 0.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaveAmp;
      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;
      varying vec3 vWaveNormal;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        // 5-Directional Gerstner-inspired swells + analytical slopes
        float p1 = worldPos.x * 0.13 + worldPos.z * 0.06 + uTime * 1.45;
        float p2 = worldPos.x * 0.26 - worldPos.z * 0.20 + uTime * 2.10;
        float p3 = -worldPos.x * 0.17 + worldPos.z * 0.39 + uTime * 2.55;
        float p4 = worldPos.x * 0.45 + worldPos.z * 0.34 + uTime * 3.05;
        float p5 = -worldPos.x * 0.31 - worldPos.z * 0.28 + uTime * 1.85;

        float h = (sin(p1) * 0.42 + sin(p2) * 0.24 + cos(p3) * 0.15 + sin(p4) * 0.10 + sin(p5) * 0.09) * uWaveAmp;
        float dhx = (cos(p1) * 0.13 * 0.42 + cos(p2) * 0.26 * 0.24 + sin(p3) * 0.17 * 0.15 + cos(p4) * 0.45 * 0.10 - cos(p5) * 0.31 * 0.09) * uWaveAmp;
        float dhz = (cos(p1) * 0.06 * 0.42 - cos(p2) * 0.20 * 0.24 - sin(p3) * 0.39 * 0.15 + cos(p4) * 0.34 * 0.10 - cos(p5) * 0.28 * 0.09) * uWaveAmp;

        worldPos.y += h;
        vWorldPos = worldPos.xyz;
        vWaveH = h;
        vWaveNormal = normalize(vec3(-dhx * 2.1, 1.0, -dhz * 2.1));
        vec4 mvPosition = viewMatrix * worldPos;
        vFogDepth = -mvPosition.z;
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uFoamEdgeX;
      uniform float uIsPond;

      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;
      varying vec3 vWaveNormal;

      // Dual-scale procedural capillary ripple gradients
      vec2 waveGrad(vec2 p, float t) {
        float gx = cos(p.x * 0.65 + t * 1.8) * 0.35 + cos(p.x * 1.45 - p.y * 0.92 + t * 2.7) * 0.22;
        float gz = sin(p.y * 0.72 + t * 1.6) * 0.35 + sin(p.y * 1.60 + p.x * 0.85 + t * 2.5) * 0.22;
        return vec2(gx, gz);
      }

      // Luminous underwater caustics shimmer pattern
      float causticsPattern(vec2 p, float t) {
        float c1 = sin(p.x * 1.15 + t * 1.4 + cos(p.y * 0.92 - t * 1.15));
        float c2 = cos(p.y * 1.38 - t * 1.2 + sin(p.x * 0.82 + t * 1.55));
        return pow(clamp(0.5 + 0.5 * c1 * c2, 0.0001, 1.0), 3.6);
      }

      void main() {
        vec2 g1 = waveGrad(vWorldPos.xz, uTime);
        vec2 g2 = waveGrad(vWorldPos.xz * 2.6 + vec2(4.2, -3.1), -uTime * 1.35);
        vec2 g3 = waveGrad(vWorldPos.xz * 5.2 + vec2(-2.1, 6.4), uTime * 1.9);
        vec3 N = normalize(vWaveNormal + vec3(-(g1.x + g2.x * 0.55 + g3.x * 0.25) * 0.24, 0.0, -(g1.y + g2.y * 0.55 + g3.y * 0.25) * 0.24));
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Seamless sun-to-moon reflection direction (sparkling moonlight shimmer at night!)
        float isNight = 1.0 - smoothstep(-0.02, 0.14, uSunDir.y);
        vec3 moonDir = normalize(vec3(-0.32, 0.42, 0.85));
        vec3 L = normalize(mix(uSunDir, moonDir, isNight));
        vec3 lightTint = mix(uSunColor, vec3(0.76, 0.86, 1.0), isNight);

        // Physical Fresnel sky reflection (safe pow base >= 0.0001 prevents mobile NaN!)
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.8);
        fresnel = clamp(fresnel * 0.90 + 0.06, 0.0, 0.95);

        // Depth-based tropical turquoise -> deep Andaman sapphire absorption
        float shoreDist = uIsPond > 0.5
          ? clamp(0.30 + sin(vWorldPos.x * 0.2) * 0.14, 0.0, 1.0)
          : clamp((vWorldPos.x - uFoamEdgeX) / 105.0, 0.0, 1.0);
        vec3 waterBody = mix(uShallowColor, uDeepColor, pow(max(shoreDist, 0.0001), 0.78));

        // Subsurface Scattering (SSS): glowing emerald-turquoise sunlight shining through thin wave crests!
        float sss = pow(max(dot(V, normalize(-L + N * 0.48)), 0.0001), 3.6);
        float crestFactor = clamp(0.35 + vWaveH * 2.8, 0.0, 1.2);
        waterBody += vec3(0.08, 0.46, 0.44) * sss * crestFactor * (1.0 - isNight * 0.82) * 0.85;

        // Animated underwater caustics dancing in shallow coastal water
        float caust = causticsPattern(vWorldPos.xz * 0.68, uTime) * (1.0 - shoreDist) * (1.0 - isNight * 0.75);
        waterBody += vec3(0.16, 0.30, 0.28) * caust * 0.95;

        vec3 color = mix(waterBody, uSkyColor, fresnel);

        // Crisp diamond sun/moon glints + broad shimmering solar reflection path!
        vec3 H = normalize(L + V);
        float specSharp = pow(max(dot(N, H), 0.0001), 210.0);
        float specMid = pow(max(dot(N, H), 0.0001), 34.0) * 0.32;
        float specBroad = pow(max(dot(N, H), 0.0001), 10.0) * 0.12;
        color += lightTint * (specSharp * 2.4 + specMid + specBroad);

        // Organic cellular shoreline surf foam bands rolling onto the golden sand!
        float foam = 0.0;
        if (uIsPond < 0.5) {
          float dShore = abs(vWorldPos.x - uFoamEdgeX);
          float shoreBand = 1.0 - smoothstep(0.0, 30.0, dShore);
          float cellNoise = sin(vWorldPos.x * 1.9 + uTime * 1.1) * cos(vWorldPos.z * 1.4 - uTime * 0.8) * 0.5 + 0.5;
          float surfA = smoothstep(0.54, 0.90, sin(dShore * 0.68 + uTime * 2.6 + sin(vWorldPos.z * 0.09) * 1.9) * 0.5 + 0.5);
          float surfB = smoothstep(0.68, 0.95, sin(dShore * 1.18 + uTime * 1.9 - cos(vWorldPos.z * 0.15) * 1.5) * 0.5 + 0.5);
          float crestFoam = smoothstep(0.16, 0.30, vWaveH) * (0.45 + cellNoise * 0.45);
          foam = clamp(shoreBand * (surfA * 0.74 + surfB * 0.48) * (0.72 + cellNoise * 0.35) + crestFoam, 0.0, 0.94);
        } else {
          foam = smoothstep(0.05, 0.12, vWaveH) * 0.18;
        }
        vec3 foamTint = mix(vec3(0.96, 0.98, 1.0), vec3(0.56, 0.66, 0.80), isNight);
        color = mix(color, foamTint, foam);

        // Seamless exponential atmospheric horizon fog integration
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = uIsPond > 0.5 ? 0.88 : mix(0.74, 0.97, shoreDist);
        gl_FragColor = vec4(color, alpha);
      }
    `,
  });

  const update = (
    elapsed: number,
    sunDir: THREE.Vector3,
    fogColor: THREE.Color,
    fogDensity: number
  ) => {
    material.uniforms.uTime.value = elapsed;
    material.uniforms.uSunDir.value.copy(sunDir);
    material.uniforms.uFogColor.value.copy(fogColor);
    material.uniforms.uFogDensity.value = fogDensity;
    // Warm golden tint on sun glints near sunrise/sunset!
    const golden = THREE.MathUtils.clamp(1 - Math.abs(sunDir.y - 0.16) / 0.25, 0, 1);
    material.uniforms.uSunColor.value.setRGB(1.0, 0.94 - golden * 0.24, 0.82 - golden * 0.44);
    material.uniforms.uSkyColor.value.copy(fogColor).multiplyScalar(1.12);
  };

  return { material, update };
}
