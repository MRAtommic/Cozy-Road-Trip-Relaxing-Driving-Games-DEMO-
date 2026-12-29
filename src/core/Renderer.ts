import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ColorPreset, GraphicsQuality } from '../state/gameStore';

/**
 * Next-Gen Cinematic Optical Post-Processing & Color Grading Shader (v95):
 * - Edge-protected 5-tap Contrast-Adaptive Sharpening (CAS)
 * - Subtle high-speed peripheral lens chromatic aberration (> 92 km/h)
 * - Real-time Screen-Space Anamorphic Sun Flare & Atmospheric Solar Scatter
 * - AgX-inspired creamy highlight roll-off + rich split-tone shadow depth
 * - Ultra-fine anti-banding micro film grain (zero 8-bit sky banding!)
 */
const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSharpness: { value: 0.56 },
    uSaturation: { value: 1.14 },
    uContrast: { value: 1.06 },
    uWarmth: { value: 0.045 },
    uNightAmount: { value: 0.0 },
    uVignette: { value: 0.16 },
    uSunScreenPos: { value: new THREE.Vector2(0.5, 0.72) },
    uSunVis: { value: 0.0 },
    uSpeedFX: { value: 0.0 },
    uTime: { value: 0.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uTexelSize;
    uniform float uSharpness;
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uWarmth;
    uniform float uNightAmount;
    uniform float uVignette;
    uniform vec2 uSunScreenPos;
    uniform float uSunVis;
    uniform float uSpeedFX;
    uniform float uTime;
    varying vec2 vUv;

    vec3 safeTex(vec2 uv) {
      vec3 s = texture2D(tDiffuse, clamp(uv, vec2(0.001), vec2(0.999))).rgb;
      s.r = (s.r >= 0.0 && s.r < 64.0) ? s.r : 0.0;
      s.g = (s.g >= 0.0 && s.g < 64.0) ? s.g : 0.0;
      s.b = (s.b >= 0.0 && s.b < 64.0) ? s.b : 0.0;
      return clamp(s, vec3(0.0), vec3(4.0));
    }

    float hashGrain(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 centered = vUv - 0.5;
      float edgeDist = length(centered);

      // Subtle high-speed peripheral optical chromatic dispersion (strictly outer edges, center stays razor-clean!)
      vec3 c = safeTex(vUv);
      if (uSpeedFX > 0.01) {
        float ca = smoothstep(0.28, 0.72, edgeDist) * uSpeedFX * 0.0032;
        vec2 caOff = normalize(centered + vec2(0.0001)) * ca;
        c.r = safeTex(vUv + caOff).r;
        c.b = safeTex(vUv - caOff).b;
      }

      // 5-Tap Edge-Protected Contrast-Adaptive Sharpening (CAS) -> ultra-crisp asphalt, leaves, signs & chrome!
      vec3 n = safeTex(vUv + vec2(0.0, uTexelSize.y));
      vec3 s = safeTex(vUv - vec2(0.0, uTexelSize.y));
      vec3 e = safeTex(vUv + vec2(uTexelSize.x, 0.0));
      vec3 w = safeTex(vUv - vec2(uTexelSize.x, 0.0));
      vec3 mn = min(c, min(min(n, s), min(e, w)));
      vec3 mx = max(c, max(max(n, s), max(e, w)));
      vec3 avg = (n + s + e + w) * 0.25;
      float localContrast = max(max(mx.r - mn.r, mx.g - mn.g), mx.b - mn.b);
      float casWeight = uSharpness * (1.0 - smoothstep(0.25, 0.72, localContrast) * 0.55);
      vec3 detail = clamp(c - avg, vec3(-0.18), vec3(0.18));
      c = max(vec3(0.0001), c + detail * casWeight);

      // Screen-Space Anamorphic Sun Flare & Golden Atmospheric Scatter when driving into sun!
      if (uSunVis > 0.01) {
        vec2 aspectFix = vec2(1.0 / max(uTexelSize.x, 0.0001) * uTexelSize.y, 1.0);
        vec2 dSun = (vUv - uSunScreenPos) * vec2(min(aspectFix.x, 2.2), 1.0);
        float distSun = length(dSun);
        // Soft atmospheric sun bloom halo
        float halo = exp(-distSun * 3.1) * 0.24 + exp(-distSun * 9.5) * 0.16;
        // Delicate horizontal anamorphic lens streak
        float anamorphic = exp(-abs(vUv.y - uSunScreenPos.y) * 34.0) * exp(-abs(vUv.x - uSunScreenPos.x) * 3.6) * 0.16;
        // Subtle opposing optical lens ghost ring
        vec2 ghostPos = vec2(1.0) - uSunScreenPos;
        float dGhost = length((vUv - mix(uSunScreenPos, ghostPos, 0.68)) * vec2(min(aspectFix.x, 2.2), 1.0));
        float ghost = smoothstep(0.11, 0.04, abs(dGhost - 0.07)) * 0.055;
        vec3 sunTint = mix(vec3(1.0, 0.88, 0.66), vec3(1.0, 0.62, 0.32), clamp(uWarmth * 6.5, 0.0, 1.0));
        c += sunTint * (halo + anamorphic) * uSunVis;
        c += vec3(0.68, 0.86, 1.0) * ghost * uSunVis;
      }

      // AgX-Inspired Creamy Highlight Roll-Off + Deep Filmic S-Curve Contrast
      c = pow(max(c, vec3(0.0001)), vec3(uContrast));
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float sCurve = luma * luma * (3.0 - 2.0 * clamp(luma, 0.0, 1.0));
      c = mix(c, c * (sCurve / max(luma, 0.001)), 0.26);
      // Creamy highlight desaturation near peak luminance (stops clipped neon highlights!)
      float hiDesat = smoothstep(0.76, 1.15, luma) * 0.24;
      c = mix(c, vec3(luma), hiDesat);

      // Vibrance-aware saturation (boosts muted greens/teals naturally without oversaturating red/yellow!)
      float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float maxC = max(c.r, max(c.g, c.b));
      float minC = min(c.r, min(c.g, c.b));
      float satCur = maxC - minC;
      float vibSat = mix(uSaturation + 0.08, uSaturation, clamp(satCur * 1.4, 0.0, 1.0));
      c = mix(vec3(l2), c, vibSat);

      // Cinematic Split-Toning: Warm sunlit amber highlights + rich cool atmospheric shadows
      float hiW = smoothstep(0.44, 0.92, l2);
      float shW = 1.0 - smoothstep(0.04, 0.50, l2);
      vec3 shadowTint = mix(vec3(0.91, 0.96, 1.06), vec3(0.82, 0.89, 1.14), uNightAmount);
      vec3 hiTint = vec3(1.0 + uWarmth * 1.35, 1.0 + uWarmth * 0.48, 1.0 - uWarmth * 0.90);
      c *= mix(vec3(1.0), shadowTint, shW * 0.46);
      c *= mix(vec3(1.0), hiTint, hiW * 0.80);

      // Natural optical lens vignette
      float vig = 1.0 - smoothstep(0.46, 0.94, edgeDist) * uVignette;
      c *= vig;

      // Ultra-fine organic anti-banding micro-grain
      float grain = (hashGrain(vUv * 960.0 + vec2(fract(uTime * 17.3), fract(uTime * 29.1))) - 0.5) * 0.014;
      c += vec3(grain);

      gl_FragColor = vec4(clamp(c, vec3(0.0), vec3(1.0)), texel.a);
    }
  `,
};

export class GameRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private postEnabled = false;
  private contextLost = false;
  private shadowFrameCounter = 0;
  private readonly sunProjTmp = new THREE.Vector3();
  private readonly camFwdTmp = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.scene = scene;
    this.camera = camera;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // enables instant Polaroid Photo Mode [P] snapshots!
    });

    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.autoUpdate = false;

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
      console.warn('WebGL context lost — waiting for restore');
    });

    canvas.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
      this.composer = null;
      this.bloomPass = null;
      this.gradePass = null;
      if (this.postEnabled) this.ensurePostProcessing();
      this.resize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.needsUpdate = true;
    });
  }

  private ensurePostProcessing(): void {
    if (this.composer) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const composer = new EffectComposer(this.renderer);
    composer.addPass(new RenderPass(this.scene, this.camera));

    // Half-res selective UnrealBloomPass -> luminous natural glow on headlights, streetlamps, neon & ocean sun glints!
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.18,
      0.52,
      0.86
    );
    composer.addPass(bloom);

    const grade = new ShaderPass(ColorGradingShader);
    composer.addPass(grade);

    composer.addPass(new OutputPass());

    this.composer = composer;
    this.bloomPass = bloom;
    this.gradePass = grade;
  }

  public updateColorGrading(
    golden: number,
    daylight: number,
    preset: ColorPreset = 'warm_film',
    speedKmh = 0,
    sunDir?: THREE.Vector3,
    weather: 'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow' = 'sunny',
    elapsed = 0
  ): void {
    if (!this.gradePass || !this.bloomPass) return;
    const presetSat = preset === 'warm_film' ? 1.12 : preset === 'cinematic_dusk' ? 0.98 : 1.03;
    const presetContrast = preset === 'cinematic_dusk' ? 1.08 : preset === 'warm_film' ? 1.04 : 1.01;
    const presetWarm = preset === 'warm_film' ? 0.045 : preset === 'cinematic_dusk' ? -0.015 : 0.0;
    const speedFactor = Math.max(0, Math.min(1, (speedKmh - 88) / 72));

    this.gradePass.uniforms.uWarmth.value = presetWarm + golden * 0.09;
    this.gradePass.uniforms.uNightAmount.value = 1.0 - daylight;
    this.gradePass.uniforms.uSaturation.value = presetSat + golden * 0.12 - (1 - daylight) * 0.03;
    this.gradePass.uniforms.uContrast.value = presetContrast + 0.03 + (1 - daylight) * 0.04;
    this.gradePass.uniforms.uVignette.value = 0.16 + speedFactor * 0.14;
    this.gradePass.uniforms.uSharpness.value = 0.58;
    this.gradePass.uniforms.uSpeedFX.value = speedFactor;
    this.gradePass.uniforms.uTime.value = elapsed;

    // Project 3D sun direction into screen-space UV for cinematic anamorphic lens flare!
    let sunVis = 0;
    if (sunDir && sunDir.y > 0.01 && weather !== 'rain' && weather !== 'storm') {
      this.camera.getWorldDirection(this.camFwdTmp);
      const facing = this.camFwdTmp.dot(sunDir);
      if (facing > 0.25) {
        this.sunProjTmp.copy(this.camera.position).addScaledVector(sunDir, 500);
        this.sunProjTmp.project(this.camera);
        const sx = this.sunProjTmp.x * 0.5 + 0.5;
        const sy = this.sunProjTmp.y * 0.5 + 0.5;
        this.gradePass.uniforms.uSunScreenPos.value.set(sx, sy);
        const weatherAtten = weather === 'cloudy' ? 0.28 : weather === 'mist' ? 0.45 : weather === 'snow' ? 0.35 : 1.0;
        const edgeFade = 1.0 - THREE.MathUtils.smoothstep(Math.hypot(sx - 0.5, sy - 0.5), 0.45, 0.95);
        sunVis = THREE.MathUtils.clamp((facing - 0.25) / 0.55, 0, 1) * edgeFade * weatherAtten * (0.48 + golden * 0.62) * daylight;
      }
    }
    this.gradePass.uniforms.uSunVis.value = sunVis;

    // Selective emissive bloom: glowing headlights/lanterns at dusk/night, crisp golden highlights during sunset!
    this.bloomPass.strength = 0.16 + golden * 0.16 + (1 - daylight) * 0.32;
  }

  public applyQuality(quality: GraphicsQuality, sunLight?: THREE.DirectionalLight): void {
    const dpr = window.devicePixelRatio || 1;
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

    if (quality === 'low') {
      this.postEnabled = false;
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = false;
      if (sunLight) sunLight.castShadow = false;
      this.camera.far = 380;
    } else if (quality === 'medium') {
      // On mobile GPUs, use crisp direct ACESFilmic forward render (zero EffectComposer FBO blackout!)
      this.postEnabled = !isMobile;
      this.renderer.setPixelRatio(Math.min(dpr, isMobile ? 1.55 : 1.45));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 620;
    } else {
      // High tier: sharp 2.0x DPR + 4096px razor-crisp PC shadows (1536 mobile) + full PBR normal/roughness maps!
      this.postEnabled = !isMobile;
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        const sSize = isMobile ? 1536 : 4096;
        sunLight.shadow.mapSize.set(sSize, sSize);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 960;
    }
    this.camera.updateProjectionMatrix();
    if (this.postEnabled) {
      this.ensurePostProcessing();
    }
    this.resize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.needsUpdate = true;
  }

  public resize(width: number, height: number): void {
    if (this.contextLost) return;
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(width / 2)),
        Math.max(1, Math.floor(height / 2))
      );
    }
    if (this.gradePass) {
      const pr = this.renderer.getPixelRatio();
      this.gradePass.uniforms.uTexelSize.value.set(
        1 / Math.max(1, width * pr),
        1 / Math.max(1, height * pr)
      );
    }
  }

  public render(): void {
    if (this.contextLost) return;
    if (this.renderer.shadowMap.enabled) {
      this.shadowFrameCounter++;
      if (this.shadowFrameCounter >= 2) {
        this.shadowFrameCounter = 0;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    if (this.postEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public captureSnapshotDataUrl(): string {
    this.render();
    return this.renderer.domElement.toDataURL('image/jpeg', 0.84);
  }
}
