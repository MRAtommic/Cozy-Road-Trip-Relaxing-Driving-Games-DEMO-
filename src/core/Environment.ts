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
  private sunsetLoading = false;
  private activeSkyMode: 'morning' | 'sunset' | 'night' | null = null;

  // Pre-allocated scratch objects -> ZERO per-frame garbage collection stutters!
  public readonly sunPos = new THREE.Vector3();
  public daylight = 1.0;
  public golden = 0.0;
  private readonly focusXZ = new THREE.Vector3();
  private readonly cNoon = new THREE.Color(0xfff7ea);
  private readonly cGolden = new THREE.Color(0xff9d4d);
  private readonly cMoon = new THREE.Color(0x6d93cc);
  private readonly cSunTmp = new THREE.Color();
  private readonly cDayFog = new THREE.Color(0xc2d8ec);
  private readonly cGoldenFog = new THREE.Color(0xdfa87e);
  private readonly cNightFog = new THREE.Color(0x0c1424);

  constructor(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.pmremGenerator = new THREE.PMREMGenerator(renderer);
    this.pmremGenerator.compileEquirectangularShader();

    this.sky = new Sky();
    this.sky.scale.setScalar(3500);
    scene.add(this.sky);

    const skyUniforms = this.sky.material.uniforms;
    skyUniforms['turbidity'].value = 3.0;
    skyUniforms['rayleigh'].value = 1.4;
    skyUniforms['mieCoefficient'].value = 0.003;
    skyUniforms['mieDirectionalG'].value = 0.78;

    this.sunLight = new THREE.DirectionalLight(0xfff1db, 3.3);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(512, 512);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 190;
    const d = 56;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x9bc4f0, 0.55);
    this.fillLight.position.set(-55, 35, -40);
    scene.add(this.fillLight);

    this.hemiLight = new THREE.HemisphereLight(0xb8d8f8, 0x706854, 0.95);
    scene.add(this.hemiLight);

    this.fog = new THREE.FogExp2(0xcde0f0, 0.0009);
    scene.fog = this.fog;

    this.loadPhotorealHDRIs();
    this.update(8.6, new THREE.Vector3(0, 0, 0));
  }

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

  private activeShadowD = 56;

  public update(
    timeHours: number,
    focusPos: THREE.Vector3,
    isDriving = true,
    weather: 'sunny' | 'cloudy' | 'rain' | 'mist' = 'sunny'
  ): void {
    // Tight dynamic shadow frustum: crisp close shadows on foot (d=28), wider vista while driving (d=58)!
    const wantD = isDriving ? 58 : 28;
    if (Math.abs(this.activeShadowD - wantD) > 2) {
      this.activeShadowD = wantD;
      this.sunLight.shadow.camera.left = -wantD;
      this.sunLight.shadow.camera.right = wantD;
      this.sunLight.shadow.camera.top = wantD;
      this.sunLight.shadow.camera.bottom = -wantD;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
    const sunAngle = ((timeHours - 6) / 12) * Math.PI;
    const elevationDeg = Math.sin(sunAngle) * 56;
    const azimuthDeg = 224 - ((timeHours - 6) / 12) * 140;

    const phi = THREE.MathUtils.degToRad(90 - Math.max(-8, elevationDeg));
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    this.sunPos.setFromSphericalCoords(1, phi, theta);

    this.sky.material.uniforms['sunPosition'].value.copy(this.sunPos);

    // Follow player cleanly with texel-grid snapping -> eliminates Shadow Mapping shimmering while driving!
    const snap = 0.5;
    this.focusXZ.set(
      Math.round(focusPos.x / snap) * snap,
      Math.round(focusPos.y / snap) * snap,
      Math.round(focusPos.z / snap) * snap
    );
    this.sunLight.target.position.copy(this.focusXZ);
    this.sunLight.position.copy(this.sunPos).multiplyScalar(105).add(this.focusXZ);

    const daylight = THREE.MathUtils.clamp((elevationDeg + 4) / 24, 0, 1);
    const golden = THREE.MathUtils.clamp(1 - Math.abs(elevationDeg - 11) / 17, 0, 1);
    this.daylight = daylight;
    this.golden = golden;

    this.cSunTmp.copy(this.cNoon).lerp(this.cGolden, golden * 0.78);
    if (daylight < 0.15) {
      this.cSunTmp.lerp(this.cMoon, 1 - daylight / 0.15);
    }
    const weatherDim = weather === 'rain' ? 0.55 : weather === 'cloudy' ? 0.72 : weather === 'mist' ? 0.82 : 1.0;
    this.sunLight.color.copy(this.cSunTmp);
    this.sunLight.intensity = (daylight > 0.05 ? 1.1 + daylight * 2.4 : 0.38) * weatherDim;

    this.fillLight.intensity = (0.16 + daylight * 0.56) * (weather === 'rain' ? 1.1 : 1.0);
    this.hemiLight.intensity = (0.28 + daylight * 0.72) * (weather === 'rain' ? 0.88 : 1.0);

    const weatherFogTint =
      weather === 'rain'
        ? new THREE.Color(0x52616e)
        : weather === 'mist'
        ? new THREE.Color(0xdce6eb)
        : weather === 'cloudy'
        ? new THREE.Color(0x9caab8)
        : null;
    this.fog.color
      .copy(this.cDayFog)
      .lerp(this.cGoldenFog, golden * 0.75)
      .lerp(this.cNightFog, 1 - daylight);
    if (weatherFogTint) {
      this.fog.color.lerp(weatherFogTint, weather === 'mist' ? 0.58 : 0.45);
    }
    const extraFog = weather === 'mist' ? 0.0028 : weather === 'rain' ? 0.0018 : weather === 'cloudy' ? 0.0005 : 0;
    this.fog.density = 0.00085 + golden * 0.0003 + (1 - daylight) * 0.0018 + extraFog;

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

    this.scene.backgroundIntensity = isNight ? 0.15 : isSunset ? 0.88 : 0.92;
    this.scene.environmentIntensity = isNight ? 0.16 : 0.82;
    this.renderer.toneMappingExposure = isNight ? 0.86 : isSunset ? 0.96 : 0.96;
  }
}
