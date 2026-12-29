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
  private readonly starField: THREE.Points;
  private readonly moonGroup: THREE.Group;
  private readonly sunHaloGroup: THREE.Group;
  private readonly rainbowMesh: THREE.Mesh;
  private rainbowAlpha = 0;
  private prevWasRain = false;
  private readonly cloudGroup: THREE.Group;
  private readonly clouds: Array<{ mesh: THREE.Mesh; speed: number; baseX: number; baseZ: number }> = [];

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

    this.sunLight = new THREE.DirectionalLight(0xfff1db, 4.15);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 165;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00022;
    this.sunLight.shadow.normalBias = 0.018;
    this.sunLight.shadow.radius = 2.2;
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x7eb5f0, 0.68);
    this.fillLight.position.set(-55, 35, -40);
    scene.add(this.fillLight);

    this.hemiLight = new THREE.HemisphereLight(0x9fd0ff, 0x3b382a, 0.64);
    scene.add(this.hemiLight);

    this.fog = new THREE.FogExp2(0xcde0f0, 0.0009);
    this.fog = this.fog;
    scene.fog = this.fog;

    // 1. Twinkling 1,400-Star Night Sky Dome + Warm Glowing Moon (Transforms night camping & driving into magic!)
    const starCount = 1400;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(0.08 + Math.random() * 0.92);
      const r = 1150;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xfff6dc,
      size: 2.6,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.0,
      fog: false,
      depthWrite: false,
    });
    this.starField = new THREE.Points(starGeo, starMat);
    scene.add(this.starField);

    this.moonGroup = new THREE.Group();
    const moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(24, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff2c6, fog: false, side: THREE.DoubleSide })
    );
    const moonHaloCanvas = document.createElement('canvas');
    moonHaloCanvas.width = 128;
    moonHaloCanvas.height = 128;
    const mhctx = moonHaloCanvas.getContext('2d')!;
    const mhg = mhctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    mhg.addColorStop(0, 'rgba(255,240,192,0.55)');
    mhg.addColorStop(0.5, 'rgba(200,220,255,0.16)');
    mhg.addColorStop(1, 'rgba(200,220,255,0.0)');
    mhctx.fillStyle = mhg;
    mhctx.fillRect(0, 0, 128, 128);
    const moonHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(115, 115),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(moonHaloCanvas),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    );
    moonHalo.position.z = -1;
    this.moonGroup.add(moonDisc, moonHalo);
    this.moonGroup.visible = false;
    scene.add(this.moonGroup);

    // 1b. Glowing Golden Sun Disc + Warm Atmospheric Solar Halo (Cinema Sunset over Sunset Bay & Lighthouse!)
    this.sunHaloGroup = new THREE.Group();
    const sunCanvas = document.createElement('canvas');
    sunCanvas.width = 256;
    sunCanvas.height = 256;
    const sctx = sunCanvas.getContext('2d')!;
    const sg = sctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    sg.addColorStop(0, 'rgba(255,252,235,0.96)');
    sg.addColorStop(0.18, 'rgba(255,224,148,0.72)');
    sg.addColorStop(0.45, 'rgba(255,168,88,0.24)');
    sg.addColorStop(1, 'rgba(255,140,60,0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 256, 256);
    const sunSprite = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(sunCanvas),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      })
    );
    this.sunHaloGroup.add(sunSprite);
    scene.add(this.sunHaloGroup);

    // 1c. Giant Shimmering 3D Post-Rain Rainbow Arch across the Thai Sky (Appears automatically when rain clears!)
    const rbCanvas = document.createElement('canvas');
    rbCanvas.width = 64;
    rbCanvas.height = 256;
    const rctx = rbCanvas.getContext('2d')!;
    const rg = rctx.createLinearGradient(0, 0, 64, 0);
    rg.addColorStop(0.0, 'rgba(255,0,0,0)');
    rg.addColorStop(0.14, 'rgba(255,80,70,0.42)');
    rg.addColorStop(0.28, 'rgba(255,175,60,0.42)');
    rg.addColorStop(0.42, 'rgba(255,235,90,0.42)');
    rg.addColorStop(0.56, 'rgba(85,220,120,0.42)');
    rg.addColorStop(0.70, 'rgba(80,175,255,0.40)');
    rg.addColorStop(0.84, 'rgba(150,100,255,0.34)');
    rg.addColorStop(1.0, 'rgba(150,100,255,0)');
    rctx.fillStyle = rg;
    rctx.fillRect(0, 0, 64, 256);
    const rbGeo = new THREE.RingGeometry(360, 420, 48, 1, 0, Math.PI);
    const rbMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(rbCanvas),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      fog: false,
    });
    this.rainbowMesh = new THREE.Mesh(rbGeo, rbMat);
    this.rainbowMesh.visible = false;
    scene.add(this.rainbowMesh);

    // 2. Soft Layered Drifting Tropical Clouds (gives tremendous sense of depth & highway speed!)
    this.cloudGroup = new THREE.Group();
    const cCanvas = document.createElement('canvas');
    cCanvas.width = 256;
    cCanvas.height = 128;
    const cctx = cCanvas.getContext('2d')!;
    for (const [cx, cy, rx, ry] of [
      [128, 70, 74, 34],
      [82, 76, 52, 26],
      [176, 76, 52, 26],
      [112, 52, 46, 26],
      [154, 54, 42, 24],
    ]) {
      const g = cctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
      g.addColorStop(0, 'rgba(255,252,246,0.52)');
      g.addColorStop(0.65, 'rgba(244,240,234,0.22)');
      g.addColorStop(1, 'rgba(244,240,234,0.0)');
      cctx.fillStyle = g;
      cctx.beginPath();
      cctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      cctx.fill();
    }
    const cloudTex = new THREE.CanvasTexture(cCanvas);
    const cloudMat = new THREE.MeshBasicMaterial({
      map: cloudTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    for (let i = 0; i < 18; i++) {
      const w = 130 + (i % 5) * 45;
      const cm = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.45), cloudMat);
      const bx = -580 + ((i * 173) % 1160);
      const bz = -200 + ((i * 239) % 1400);
      cm.position.set(bx, 185 + (i % 4) * 28, bz);
      cm.rotation.x = Math.PI / 2;
      this.cloudGroup.add(cm);
      this.clouds.push({ mesh: cm, speed: 3.5 + (i % 4) * 1.4, baseX: bx, baseZ: bz });
    }
    scene.add(this.cloudGroup);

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

  private activeShadowD = 44;

  public update(
    timeHours: number,
    focusPos: THREE.Vector3,
    isDriving = true,
    weather: 'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow' = 'sunny',
    lightningFlash = 0
  ): void {
    // Tighter dynamic shadow frustum -> 2x sharper, higher-contrast shadows around car, trees & buildings!
    const wantD = isDriving ? 44 : 24;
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
    const isWetWeather = weather === 'rain' || weather === 'storm';
    const isSnow = weather === 'snow';
    const weatherDim =
      weather === 'storm'
        ? 0.36
        : weather === 'rain'
        ? 0.55
        : weather === 'cloudy'
        ? 0.72
        : weather === 'snow'
        ? 0.84
        : weather === 'mist'
        ? 0.82
        : 1.0;
    this.sunLight.color.copy(this.cSunTmp);
    if (isSnow) {
      this.sunLight.color.lerp(new THREE.Color(0xdbeafe), 0.45);
    }
    if (lightningFlash > 0.05) {
      this.sunLight.color.lerp(new THREE.Color(0xdbeafe), lightningFlash * 0.85);
    }
    this.sunLight.intensity =
      (daylight > 0.05 ? 1.55 + daylight * 3.1 : 0.48) * weatherDim + lightningFlash * 4.8;

    this.fillLight.intensity = (0.20 + daylight * 0.48) * (isWetWeather || isSnow ? 1.15 : 1.0) + lightningFlash * 2.2;
    this.hemiLight.intensity = (0.22 + daylight * 0.48) * (isWetWeather ? 0.88 : isSnow ? 1.08 : 1.0) + lightningFlash * 1.4;

    const weatherFogTint =
      weather === 'storm'
        ? new THREE.Color(0x283440)
        : weather === 'rain'
        ? new THREE.Color(0x52616e)
        : weather === 'snow'
        ? new THREE.Color(0xdbe7f2)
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
      this.fog.color.lerp(
        weatherFogTint,
        weather === 'snow' ? 0.62 : weather === 'mist' ? 0.58 : weather === 'storm' ? 0.65 : 0.45
      );
    }
    if (lightningFlash > 0.05) {
      this.fog.color.lerp(new THREE.Color(0xd8ecff), lightningFlash * 0.55);
    }
    const extraFog =
      weather === 'mist'
        ? 0.0028
        : weather === 'snow'
        ? 0.0022
        : weather === 'storm'
        ? 0.0024
        : weather === 'rain'
        ? 0.0018
        : weather === 'cloudy'
        ? 0.0005
        : 0;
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

    this.scene.backgroundIntensity = isNight ? 0.16 : isSunset ? 0.94 : 0.98;
    this.scene.environmentIntensity = isNight ? 0.22 : 1.12;
    this.renderer.toneMappingExposure = isNight ? 0.92 : isSunset ? 1.08 : 1.07;

    // Sync Starfield, Glowing Moon & Drifting Clouds to follow player seamlessly!
    const starOp = isNight && !isWetWeather ? 0.92 : Math.max(0, (0.35 - daylight) * 2.2);
    (this.starField.material as THREE.PointsMaterial).opacity = starOp;
    this.starField.visible = starOp > 0.02;
    this.starField.position.set(focusPos.x, 0, focusPos.z);

    this.moonGroup.visible = isNight && !isWetWeather;
    if (this.moonGroup.visible) {
      this.moonGroup.position.set(focusPos.x - 180, 260, focusPos.z + 520);
      this.moonGroup.lookAt(focusPos.x, focusPos.y + 4, focusPos.z);
    }

    // Position Glowing Sun Disc along exact directional sunPos during daylight & golden sunset!
    this.sunHaloGroup.visible = !isNight && !isWetWeather && this.sunPos.y > -0.02;
    if (this.sunHaloGroup.visible) {
      this.sunHaloGroup.position
        .copy(this.sunPos)
        .multiplyScalar(920)
        .add(new THREE.Vector3(focusPos.x, 0, focusPos.z));
      this.sunHaloGroup.lookAt(focusPos.x, focusPos.y + 2, focusPos.z);
      const sunMat = (this.sunHaloGroup.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
      sunMat.opacity = weather === 'cloudy' ? 0.35 : 0.72 + golden * 0.28;
    }

    // Trigger Magical Post-Rain Rainbow Arch for ~45s whenever tropical rain/storm clears into daylight!
    if (isWetWeather) {
      this.prevWasRain = true;
    } else if (this.prevWasRain && !isNight) {
      this.prevWasRain = false;
      this.rainbowAlpha = 1.0;
    }
    if (this.rainbowAlpha > 0) {
      this.rainbowAlpha = Math.max(0, this.rainbowAlpha - 0.00038);
      if (isNight || isWetWeather) this.rainbowAlpha = 0;
    }
    this.rainbowMesh.visible = this.rainbowAlpha > 0.02;
    if (this.rainbowMesh.visible) {
      this.rainbowMesh.position.set(focusPos.x + 80, -25, focusPos.z + 520);
      this.rainbowMesh.rotation.y = -0.18;
      (this.rainbowMesh.material as THREE.MeshBasicMaterial).opacity = this.rainbowAlpha * 0.65;
    }

    this.cloudGroup.position.set(focusPos.x * 0.4, 0, focusPos.z);
    const tSec = performance.now() * 0.001;
    for (const c of this.clouds) {
      c.mesh.position.x = ((c.baseX + tSec * c.speed + 600) % 1200) - 600;
    }
    const cloudMat = this.clouds[0]?.mesh.material as THREE.MeshBasicMaterial | undefined;
    if (cloudMat) {
      cloudMat.opacity = isNight ? 0.14 : weather === 'rain' || weather === 'storm' ? 0.88 : weather === 'snow' || weather === 'cloudy' ? 0.84 : 0.56;
      cloudMat.color.setHex(
        isNight ? 0x26354d : weather === 'rain' || weather === 'storm' ? 0x5c6875 : weather === 'snow' ? 0xe6eff8 : isSunset ? 0xffcba0 : 0xffffff
      );
    }
  }
}
