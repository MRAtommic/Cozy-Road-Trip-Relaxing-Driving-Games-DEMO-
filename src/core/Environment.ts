import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { assetUrl } from './assets';

export class WorldEnvironment {
  public readonly sky: Sky;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly fillLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly fog: THREE.FogExp2;

  private readonly scene: THREE.Scene;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly pmremGenerator: THREE.PMREMGenerator;

  private morningBgTex: THREE.Texture | null = null;
  private morningEnvTex: THREE.Texture | null = null;
  private sunsetBgTex: THREE.Texture | null = null;
  private sunsetEnvTex: THREE.Texture | null = null;
  private activeSkyMode: 'morning' | 'sunset' | 'night' | null = null;
  private readonly sunPos = new THREE.Vector3();

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.pmremGenerator.compileEquirectangularShader();

    // Fallback/night sky dome (hidden when real photorealistic Poly Haven HDRI is active!)
    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    scene.add(this.sky);

    const skyUniforms = this.sky.material.uniforms;
    skyUniforms['turbidity'].value = 3.0;
    skyUniforms['rayleigh'].value = 1.4;
    skyUniforms['mieCoefficient'].value = 0.003;
    skyUniforms['mieDirectionalG'].value = 0.78;

    // Warm, crisp primary sunlight with soft shadows (1024x1024 keeps VRAM lean & 60 FPS locked)
    this.sunLight = new THREE.DirectionalLight(0xfff1db, 3.3);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 220;
    const d = 68;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00035;
    this.sunLight.shadow.normalBias = 0.03;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    // Subtle cool sky bounce rim light from opposite side for dramatic 3D sculpture depth!
    this.fillLight = new THREE.DirectionalLight(0x9bc4f0, 0.55);
    this.fillLight.position.set(-55, 35, -40);
    scene.add(this.fillLight);

    // Natural sky/ground hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0xaad0f5, 0x564c3d, 0.72);
    scene.add(this.hemiLight);

    // Light atmospheric perspective haze (keeps foreground crisp while distant mountains fade beautifully)
    this.fog = new THREE.FogExp2(0xcde0f0, 0.00082);
    scene.fog = this.fog;

    this.loadPhotorealHDRIs();
    this.update(8.6, new THREE.Vector3(0, 0, 0));
  }

  private sunsetLoading = false;

  private loadPhotorealHDRIs(): void {
    const rgbe = new RGBELoader();
    rgbe.load(assetUrl('assets/hdri/morning_sky_2k.hdr'), (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      this.morningBgTex = tex;
      this.morningEnvTex = this.pmremGenerator.fromEquirectangular(tex).texture;
      this.activeSkyMode = null;
    });
  }

  private ensureSunsetLoaded(): void {
    if (this.sunsetLoading || this.sunsetBgTex) return;
    this.sunsetLoading = true;
    const rgbe = new RGBELoader();
    rgbe.load(assetUrl('assets/hdri/sunset_sky_2k.hdr'), (tex) => {
      tex.mapping = THREE.EquirectangularReflectionMapping;
      this.sunsetBgTex = tex;
      this.sunsetEnvTex = this.pmremGenerator.fromEquirectangular(tex).texture;
      this.activeSkyMode = null;
    });
  }

  public update(timeHours: number, focusPos: THREE.Vector3): void {
    const sunAngle = ((timeHours - 6) / 12) * Math.PI;
    const elevationDeg = Math.sin(sunAngle) * 56;
    // Angled from SW-W in morning so dramatic golden light rakes across the pickup, home, and street!
    const azimuthDeg = 224 - ((timeHours - 6) / 12) * 140;

    const phi = THREE.MathUtils.degToRad(90 - Math.max(-8, elevationDeg));
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    this.sunPos.setFromSphericalCoords(1, phi, theta);

    this.sky.material.uniforms['sunPosition'].value.copy(this.sunPos);

    // Follow focus point so shadows stay razor sharp around player/vehicle
    this.sunLight.target.position.set(focusPos.x, 0, focusPos.z);
    this.sunLight.position
      .copy(this.sunPos)
      .multiplyScalar(115)
      .add(new THREE.Vector3(focusPos.x, 0, focusPos.z));

    const daylight = THREE.MathUtils.clamp((elevationDeg + 4) / 24, 0, 1);
    const golden = THREE.MathUtils.clamp(1 - Math.abs(elevationDeg - 11) / 17, 0, 1);

    const noonColor = new THREE.Color(0xfff7ea);
    const goldenColor = new THREE.Color(0xff9d4d);
    const moonColor = new THREE.Color(0x6d93cc);

    const sunColor = noonColor.clone().lerp(goldenColor, golden * 0.78);
    if (daylight < 0.15) {
      sunColor.lerp(moonColor, 1 - daylight / 0.15);
    }
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = daylight > 0.05 ? 1.1 + daylight * 2.5 : 0.38;

    this.fillLight.intensity = 0.12 + daylight * 0.48;
    this.hemiLight.intensity = 0.22 + daylight * 0.56;

    // Atmospheric distance fog color matching HDRI horizon
    const dayFog = new THREE.Color(0xc2d8ec);
    const goldenFog = new THREE.Color(0xdfa87e);
    const nightFog = new THREE.Color(0x0c1424);
    this.fog.color
      .copy(dayFog)
      .lerp(goldenFog, golden * 0.75)
      .lerp(nightFog, 1 - daylight);
    this.fog.density = 0.00078 + golden * 0.0003 + (1 - daylight) * 0.0018;

    // Choose Photorealistic Poly Haven Sky Dome vs Sunset HDRI vs Starry Night
    const isNight = timeHours >= 19.3 || timeHours < 5.6;
    const isSunset = !isNight && (timeHours >= 16.0 || timeHours < 7.2);
    const wantMode: 'morning' | 'sunset' | 'night' = isNight
      ? 'night'
      : isSunset
      ? 'sunset'
      : 'morning';

    if (wantMode === 'sunset') {
      this.ensureSunsetLoaded();
    }

    if (wantMode !== this.activeSkyMode) {
      if (wantMode === 'morning' && this.morningBgTex && this.morningEnvTex) {
        this.scene.background = this.morningBgTex;
        this.scene.environment = this.morningEnvTex;
        this.sky.visible = false;
        this.activeSkyMode = 'morning';
      } else if (wantMode === 'sunset' && this.sunsetBgTex && this.sunsetEnvTex) {
        this.scene.background = this.sunsetBgTex;
        this.scene.environment = this.sunsetEnvTex;
        this.sky.visible = false;
        this.activeSkyMode = 'sunset';
      } else if (wantMode === 'night') {
        this.scene.background = null;
        this.sky.visible = true;
        this.activeSkyMode = 'night';
      }
    }

    // Dynamic brightness of sky backdrop & PBR reflections
    this.scene.backgroundIntensity = isNight ? 0.15 : isSunset ? 0.95 : 1.05;
    this.scene.environmentIntensity = isNight ? 0.14 : 0.92;
    this.renderer.toneMappingExposure = isNight ? 0.85 : isSunset ? 1.02 : 1.06;
  }
}
