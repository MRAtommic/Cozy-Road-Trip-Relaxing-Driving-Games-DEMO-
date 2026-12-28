import * as THREE from 'three';

export interface WaterShaderHandle {
  material: THREE.ShaderMaterial;
  update: (elapsed: number, sunDir: THREE.Vector3, fogColor: THREE.Color, fogDensity: number) => void;
}

/**
 * Custom GLSL Water Shader:
 * - Animated multi-wave Gerstner/sine vertex displacement
 * - Depth-based turquoise shallow -> deep ocean color absorption
 * - Fresnel sky reflection & sparkling sun specular glints
 * - Animated shoreline white foam band
 * - Full exponential fog matching the active time-of-day sky!
 */
export function createWaterShaderMaterial(opts: {
  shallowColor?: number;
  deepColor?: number;
  skyColor?: number;
  waveAmp?: number;
  foamEdgeX?: number; // world X threshold for beach foam line (ocean mode)
  isPond?: boolean;
}): WaterShaderHandle {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.5).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1d2) },
      uShallowColor: { value: new THREE.Color(opts.shallowColor ?? 0x2ca9b8) },
      uDeepColor: { value: new THREE.Color(opts.deepColor ?? 0x0b435e) },
      uSkyColor: { value: new THREE.Color(opts.skyColor ?? 0x9ec9e8) },
      uFogColor: { value: new THREE.Color(0xc2d8ec) },
      uFogDensity: { value: 0.00085 },
      uWaveAmp: { value: opts.waveAmp ?? 0.24 },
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
        // 4-Directional Gerstner-inspired wave displacement + analytical normal slopes
        float p1 = worldPos.x * 0.14 + worldPos.z * 0.06 + uTime * 1.45;
        float p2 = worldPos.x * 0.27 - worldPos.z * 0.21 + uTime * 2.15;
        float p3 = -worldPos.x * 0.18 + worldPos.z * 0.42 + uTime * 2.65;
        float p4 = worldPos.x * 0.48 + worldPos.z * 0.36 + uTime * 3.1;

        float h = (sin(p1) * 0.48 + sin(p2) * 0.26 + cos(p3) * 0.16 + sin(p4) * 0.10) * uWaveAmp;
        float dhx = (cos(p1) * 0.14 * 0.48 + cos(p2) * 0.27 * 0.26 + sin(p3) * 0.18 * 0.16 + cos(p4) * 0.48 * 0.10) * uWaveAmp;
        float dhz = (cos(p1) * 0.06 * 0.48 - cos(p2) * 0.21 * 0.26 - sin(p3) * 0.42 * 0.16 + cos(p4) * 0.36 * 0.10) * uWaveAmp;

        worldPos.y += h;
        vWorldPos = worldPos.xyz;
        vWaveH = h;
        vWaveNormal = normalize(vec3(-dhx * 1.8, 1.0, -dhz * 1.8));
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

      // Fast procedural ripple normal perturbation
      vec2 waveGrad(vec2 p, float t) {
        float gx = cos(p.x * 0.65 + t * 1.8) * 0.35 + cos(p.x * 1.4 - p.y * 0.9 + t * 2.6) * 0.18;
        float gz = sin(p.y * 0.72 + t * 1.6) * 0.35 + sin(p.y * 1.55 + p.x * 0.8 + t * 2.4) * 0.18;
        return vec2(gx, gz);
      }

      // Shallow underwater caustics shimmer pattern
      float causticsPattern(vec2 p, float t) {
        float c1 = sin(p.x * 1.15 + t * 1.4 + cos(p.y * 0.9 - t * 1.1));
        float c2 = cos(p.y * 1.35 - t * 1.2 + sin(p.x * 0.8 + t * 1.5));
        return pow(clamp(0.5 + 0.5 * c1 * c2, 0.0001, 1.0), 4.0);
      }

      void main() {
        vec2 g1 = waveGrad(vWorldPos.xz, uTime);
        vec2 g2 = waveGrad(vWorldPos.xz * 2.4 + vec2(4.2, -3.1), -uTime * 1.25);
        vec3 N = normalize(vWaveNormal + vec3(-(g1.x + g2.x * 0.55) * 0.22, 0.0, -(g1.y + g2.y * 0.55) * 0.22));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel sky reflection (safe pow base >= 0.0001 prevents mobile NaN black screen!)
        float fresnel = pow(max(1.0 - max(dot(N, V), 0.0), 0.0001), 3.4);
        fresnel = clamp(fresnel * 0.88 + 0.08, 0.0, 0.94);

        // Depth absorption gradient (turquoise shallows near beach -> deep indigo sea)
        float shoreDist = uIsPond > 0.5
          ? clamp(0.32 + sin(vWorldPos.x * 0.2) * 0.14, 0.0, 1.0)
          : clamp((vWorldPos.x - uFoamEdgeX) / 110.0, 0.0, 1.0);
        vec3 waterBody = mix(uShallowColor, uDeepColor, shoreDist);

        // Animated underwater caustics glint in shallow water!
        float caust = causticsPattern(vWorldPos.xz * 0.65, uTime) * (1.0 - shoreDist);
        waterBody += vec3(0.14, 0.26, 0.24) * caust * 0.85;

        // Subtle wave crest brightening
        waterBody += vec3(0.06, 0.12, 0.13) * clamp(vWaveH * 2.2, 0.0, 1.0);

        vec3 color = mix(waterBody, uSkyColor, fresnel);

        // Crisp sun specular sparkle glints
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0001), 120.0);
        float specBroad = pow(max(dot(N, H), 0.0001), 18.0) * 0.20;
        color += uSunColor * (spec * 1.95 + specBroad);

        // Animated dual shoreline surf wave crests rolling cleanly toward the sandy beach!
        float foam = 0.0;
        if (uIsPond < 0.5) {
          float dShore = abs(vWorldPos.x - uFoamEdgeX);
          float shoreBand = 1.0 - smoothstep(0.0, 28.0, dShore);
          float surfA = smoothstep(0.58, 0.92, sin(dShore * 0.65 + uTime * 2.5 + sin(vWorldPos.z * 0.09) * 1.8) * 0.5 + 0.5);
          float surfB = smoothstep(0.72, 0.96, sin(dShore * 1.15 + uTime * 1.85 - cos(vWorldPos.z * 0.14) * 1.4) * 0.5 + 0.5);
          float crestFoam = smoothstep(0.15, 0.28, vWaveH) * 0.52;
          foam = clamp(shoreBand * (surfA * 0.68 + surfB * 0.44) + crestFoam, 0.0, 0.92);
        } else {
          foam = smoothstep(0.05, 0.12, vWaveH) * 0.16;
        }
        color = mix(color, vec3(0.96, 0.98, 1.0), foam);

        // Integrate scene FogExp2 so ocean blends seamlessly into distant horizon
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = uIsPond > 0.5 ? 0.86 : mix(0.76, 0.96, shoreDist);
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
    // Tint sky reflection with active fog/horizon color for unified time-of-day realism
    material.uniforms.uSkyColor.value.copy(fogColor).multiplyScalar(1.08);
  };

  return { material, update };
}
