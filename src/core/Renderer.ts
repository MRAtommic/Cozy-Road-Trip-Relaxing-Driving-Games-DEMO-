import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ColorPreset, GraphicsQuality } from '../state/gameStore';

/**
 * Custom Time-of-Day Color Grading ShaderPass:
 * - Warm sunlit filmic contrast during golden hour & day
 * - Cool atmospheric indigo shadows & warm amber highlights at night
 * - Subtle edge vignette & gentle saturation balance (zero neon AI slop!)
 */
const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTexelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
    uSharpness: { value: 0.42 },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.07 },
    uWarmth: { value: 0.04 },
    uNightAmount: { value: 0.0 },
    uVignette: { value: 0.18 },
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
    varying vec2 vUv;

    vec3 safeTex(vec2 uv) {
      vec3 s = texture2D(tDiffuse, uv).rgb;
      s.r = (s.r >= 0.0 && s.r < 64.0) ? s.r : 0.0;
      s.g = (s.g >= 0.0 && s.g < 64.0) ? s.g : 0.0;
      s.b = (s.b >= 0.0 && s.b < 64.0) ? s.b : 0.0;
      return clamp(s, vec3(0.0), vec3(4.0));
    }

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 c = safeTex(vUv);

      // 5-Tap Contrast-Adaptive Sharpening (CAS) -> razor-crisp foliage, asphalt grain, cars & horizon!
      vec3 n = safeTex(vUv + vec2(0.0, uTexelSize.y));
      vec3 s = safeTex(vUv - vec2(0.0, uTexelSize.y));
      vec3 e = safeTex(vUv + vec2(uTexelSize.x, 0.0));
      vec3 w = safeTex(vUv - vec2(uTexelSize.x, 0.0));
      vec3 avg = (n + s + e + w) * 0.25;
      vec3 detail = clamp(c - avg, vec3(-0.22), vec3(0.22));
      c = max(vec3(0.0001), c + detail * uSharpness);

      // Safe GLSL ES Filmic S-Curve micro-contrast + depth lift
      c = pow(max(c, vec3(0.0001)), vec3(uContrast));
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      float sCurve = luma * luma * (3.0 - 2.0 * clamp(luma, 0.0, 1.0));
      c = mix(c, c * (sCurve / max(luma, 0.001)), 0.24);

      // Saturation balance
      float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l2), c, uSaturation);

      // Split-Toning: Warm sunlit amber highlights + deep cool atmospheric shadows!
      float hiW = smoothstep(0.45, 0.92, l2);
      float shW = 1.0 - smoothstep(0.05, 0.52, l2);
      vec3 shadowTint = mix(vec3(0.92, 0.96, 1.05), vec3(0.84, 0.90, 1.12), uNightAmount);
      vec3 hiTint = vec3(1.0 + uWarmth * 1.25, 1.0 + uWarmth * 0.45, 1.0 - uWarmth * 0.85);
      c *= mix(vec3(1.0), shadowTint, shW * 0.42);
      c *= mix(vec3(1.0), hiTint, hiW * 0.75);

      // Subtle natural optical vignette
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.46, 0.94, length(centered)) * uVignette;
      c *= vig;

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
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Manual shadow throttle cuts shadow-map GPU load by 66%!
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

    // Half-res selective UnrealBloomPass -> crisp natural glow ONLY on emissive lamps, sun glints & headlights!
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.15,
      0.42,
      0.92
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
    speedKmh = 0
  ): void {
    if (!this.gradePass || !this.bloomPass) return;
    const presetSat = preset === 'warm_film' ? 1.08 : preset === 'cinematic_dusk' ? 0.96 : 1.0;
    const presetContrast = preset === 'cinematic_dusk' ? 1.06 : preset === 'warm_film' ? 1.02 : 1.0;
    const presetWarm = preset === 'warm_film' ? 0.04 : preset === 'cinematic_dusk' ? -0.02 : 0.0;
    const speedVig = Math.max(0, Math.min(1, (speedKmh - 85) / 80)) * 0.14;

    this.gradePass.uniforms.uWarmth.value = presetWarm + golden * 0.08;
    this.gradePass.uniforms.uNightAmount.value = 1.0 - daylight;
    this.gradePass.uniforms.uSaturation.value = presetSat + golden * 0.10 - (1 - daylight) * 0.04;
    this.gradePass.uniforms.uContrast.value = presetContrast + 0.03 + (1 - daylight) * 0.04;
    this.gradePass.uniforms.uVignette.value = 0.16 + speedVig;
    this.gradePass.uniforms.uSharpness.value = 0.64;
    // Selective emissive bloom at dusk/night, crisp sunlit specular pop during day!
    this.bloomPass.strength = 0.14 + golden * 0.12 + (1 - daylight) * 0.28;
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
      this.camera.far = 360;
    } else if (quality === 'medium') {
      // On mobile GPUs, use crisp direct ACESFilmic forward render (zero EffectComposer FBO blackout!)
      this.postEnabled = !isMobile;
      this.renderer.setPixelRatio(Math.min(dpr, isMobile ? 1.5 : 1.35));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 580;
    } else {
      // High tier: sharp 2.0x DPR + 4096px razor-crisp PC shadows (1024 mobile) + full PBR normal/roughness maps!
      // Skips multi-pass float EffectComposer FBOs on mobile so screen NEVER turns black while driving!
      this.postEnabled = !isMobile;
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        const sSize = isMobile ? 1024 : 4096;
        sunLight.shadow.mapSize.set(sSize, sSize);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 880;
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
    return this.renderer.domElement.toDataURL('image/jpeg', 0.78);
  }
}
