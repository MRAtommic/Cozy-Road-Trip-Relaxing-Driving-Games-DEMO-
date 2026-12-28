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

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float w1 = sin(worldPos.x * 0.16 + uTime * 1.35) * cos(worldPos.z * 0.11 + uTime * 0.9);
        float w2 = sin(worldPos.x * 0.34 - worldPos.z * 0.28 + uTime * 2.1) * 0.45;
        float w3 = cos(worldPos.z * 0.55 + worldPos.x * 0.18 + uTime * 2.8) * 0.22;
        float h = (w1 + w2 + w3) * uWaveAmp;
        worldPos.y += h;

        vWorldPos = worldPos.xyz;
        vWaveH = h;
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

      // Fast procedural ripple normal perturbation
      vec2 waveGrad(vec2 p, float t) {
        float gx = cos(p.x * 0.65 + t * 1.8) * 0.35 + cos(p.x * 1.4 - p.y * 0.9 + t * 2.6) * 0.18;
        float gz = sin(p.y * 0.72 + t * 1.6) * 0.35 + sin(p.y * 1.55 + p.x * 0.8 + t * 2.4) * 0.18;
        return vec2(gx, gz);
      }

      void main() {
        vec2 g1 = waveGrad(vWorldPos.xz, uTime);
        vec2 g2 = waveGrad(vWorldPos.xz * 2.3 + vec2(4.2, -3.1), -uTime * 1.25);
        vec3 N = normalize(vec3(-(g1.x + g2.x * 0.55) * 0.28, 1.0, -(g1.y + g2.y * 0.55) * 0.28));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        fresnel = clamp(fresnel * 0.88 + 0.08, 0.0, 0.94);

        // Depth absorption gradient (turquoise shallows near beach -> deep indigo sea)
        float shoreDist = uIsPond > 0.5
          ? clamp(0.35 + sin(vWorldPos.x * 0.2) * 0.15, 0.0, 1.0)
          : clamp((vWorldPos.x - uFoamEdgeX) / 110.0, 0.0, 1.0);
        vec3 waterBody = mix(uShallowColor, uDeepColor, shoreDist);

        // Subtle wave crest brightening
        waterBody += vec3(0.06, 0.11, 0.12) * clamp(vWaveH * 2.2, 0.0, 1.0);

        vec3 color = mix(waterBody, uSkyColor, fresnel);

        // Crisp sun specular sparkle glints
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 110.0);
        float specBroad = pow(max(dot(N, H), 0.0), 18.0) * 0.18;
        color += uSunColor * (spec * 1.85 + specBroad);

        // Animated shoreline foam ribbons (ocean mode) or subtle lily-edge ripple (pond mode)
        float foam = 0.0;
        if (uIsPond < 0.5) {
          float shoreBand = 1.0 - smoothstep(0.0, 26.0, abs(vWorldPos.x - uFoamEdgeX));
          float waveLap = smoothstep(0.42, 0.86, sin(vWorldPos.x * 0.55 - uTime * 2.2 + sin(vWorldPos.z * 0.12) * 2.2) * 0.5 + 0.5);
          float crestFoam = smoothstep(0.18, 0.34, vWaveH) * 0.45;
          foam = clamp(shoreBand * waveLap * 0.8 + crestFoam, 0.0, 0.85);
        } else {
          foam = smoothstep(0.08, 0.18, vWaveH) * 0.18;
        }
        color = mix(color, vec3(0.95, 0.98, 1.0), foam);

        // Integrate scene FogExp2 so ocean blends seamlessly into distant horizon
        float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        color = mix(color, uFogColor, clamp(fogFactor, 0.0, 1.0));

        float alpha = uIsPond > 0.5 ? 0.86 : mix(0.78, 0.96, shoreDist);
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
