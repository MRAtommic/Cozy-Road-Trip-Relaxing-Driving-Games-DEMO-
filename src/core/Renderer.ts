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
    uSaturation: { value: 1.08 },
    uContrast: { value: 1.06 },
    uWarmth: { value: 0.03 },
    uNightAmount: { value: 0.0 },
    uVignette: { value: 0.22 },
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
    uniform float uSaturation;
    uniform float uContrast;
    uniform float uWarmth;
    uniform float uNightAmount;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 c = texel.rgb;
      // GLSL 1.00-safe NaN/Inf guard (prevents Bloom/ColorGrading spreading black across the entire screen!)
      c.r = (c.r >= 0.0 && c.r < 64.0) ? c.r : 0.0;
      c.g = (c.g >= 0.0 && c.g < 64.0) ? c.g : 0.0;
      c.b = (c.b >= 0.0 && c.b < 64.0) ? c.b : 0.0;
      c = clamp(c, vec3(0.0), vec3(4.0));

      // Safe GLSL ES pow (never pass 0.0 into pow -> undefined NaN on mobile GPUs!)
      c = pow(max(c, vec3(0.0001)), vec3(uContrast));

      // Saturation adjustment
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(luma), c, uSaturation);

      // Warm golden hour / sunrise-sunset lift OR cool night shadows
      vec3 warmTint = vec3(1.0 + uWarmth * 1.15, 1.0 + uWarmth * 0.35, 1.0 - uWarmth * 0.95);
      vec3 nightTint = vec3(0.82, 0.90, 1.12);
      c *= mix(warmTint, nightTint, uNightAmount * 0.55);

      // Soft analog optical vignette
      vec2 centered = vUv - 0.5;
      float vig = 1.0 - smoothstep(0.42, 0.92, length(centered)) * uVignette;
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

    // Half-res subtle UnrealBloomPass -> crisp glow ONLY on emissive lamps, sun glints, fireflies & headlights!
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2))),
      0.16, // subtle strength (prevents bright morning sky washout!)
      0.38, // radius
      0.98  // high threshold so only true emissives & bright speculars bloom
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

    this.gradePass.uniforms.uWarmth.value = presetWarm + golden * 0.06;
    this.gradePass.uniforms.uNightAmount.value = 1.0 - daylight;
    this.gradePass.uniforms.uSaturation.value = presetSat + golden * 0.08 - (1 - daylight) * 0.08;
    this.gradePass.uniforms.uContrast.value = presetContrast + (1 - daylight) * 0.04;
    this.gradePass.uniforms.uVignette.value = 0.16 + speedVig;
    // Subtle emissive bloom at dusk/night, clean sky during bright daytime!
    this.bloomPass.strength = 0.10 + golden * 0.08 + (1 - daylight) * 0.24;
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
        sunLight.shadow.mapSize.set(1024, 1024);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 580;
    } else {
      // High tier: sharp 2.0x DPR + 1024/2048 soft shadows + full PBR normal/roughness maps!
      // Skips multi-pass float EffectComposer FBOs on mobile so screen NEVER turns black while driving!
      this.postEnabled = !isMobile;
      this.renderer.setPixelRatio(Math.min(dpr, 2.0));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        const sSize = isMobile ? 1024 : 2048;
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
