import * as THREE from 'three';

export type WeatherMode = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow';

/**
 * Dynamic Weather System (Zero-Lag 3D Rain Streaks, Storm Lightning, Mountain Mist & Swirling 3D Snowflakes!)
 * - Sunny: crisp golden Thai tropical daylight
 * - Cloudy: soft overcast cool daylight
 * - Rain: 3D falling rain streaks around camera + glossy wet asphalt + soothing rain-on-roof audio!
 * - Storm: heavy slanted rain + dramatic lightning flashes + delayed thunder rumbles!
 * - Mist: ethereal northern Thai mountain valley morning mist!
 * - Snow: soft swirling 3D white snowflakes drifting gently in the cool winter breeze!
 */
export class WeatherSystem {
  public readonly rainGroup = new THREE.Group();
  private readonly rainLines: THREE.LineSegments;
  private readonly rainCount: number;
  private readonly rainPositions: Float32Array;
  private readonly rainSpeeds: Float32Array;

  public readonly snowGroup = new THREE.Group();
  private readonly snowPoints: THREE.Points;
  private readonly snowCount: number;
  private readonly snowPositions: Float32Array;
  private readonly snowSpeeds: Float32Array;
  private readonly snowPhases: Float32Array;

  private readonly boxSize = 46;
  private readonly boxHeight = 26;
  private elapsed = 0;
  public lightningFlash = 0;
  private lightningCooldown = 5.5;
  private thunderDelay = -1;

  constructor(scene: THREE.Scene) {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);

    // 1. Rain & Storm Line Streaks
    this.rainCount = isMobile ? 220 : 520;
    this.rainPositions = new Float32Array(this.rainCount * 6);
    this.rainSpeeds = new Float32Array(this.rainCount);

    for (let i = 0; i < this.rainCount; i++) {
      const x = (Math.random() - 0.5) * this.boxSize;
      const y = Math.random() * this.boxHeight;
      const z = (Math.random() - 0.5) * this.boxSize;
      const spd = 19 + Math.random() * 9;
      this.rainSpeeds[i] = spd;
      const idx = i * 6;
      this.rainPositions[idx] = x;
      this.rainPositions[idx + 1] = y;
      this.rainPositions[idx + 2] = z;
      this.rainPositions[idx + 3] = x - 0.14;
      this.rainPositions[idx + 4] = y - 0.85;
      this.rainPositions[idx + 5] = z;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xd0e4f2,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, mat);
    this.rainLines.frustumCulled = false;
    this.rainGroup.add(this.rainLines);
    this.rainGroup.visible = false;
    scene.add(this.rainGroup);

    // 2. Soft Swirling 3D Snowfall Particles!
    this.snowCount = isMobile ? 240 : 560;
    this.snowPositions = new Float32Array(this.snowCount * 3);
    this.snowSpeeds = new Float32Array(this.snowCount);
    this.snowPhases = new Float32Array(this.snowCount);

    for (let i = 0; i < this.snowCount; i++) {
      this.snowPositions[i * 3] = (Math.random() - 0.5) * this.boxSize;
      this.snowPositions[i * 3 + 1] = Math.random() * this.boxHeight;
      this.snowPositions[i * 3 + 2] = (Math.random() - 0.5) * this.boxSize;
      this.snowSpeeds[i] = 2.2 + Math.random() * 2.4;
      this.snowPhases[i] = Math.random() * Math.PI * 2;
    }

    const sc = document.createElement('canvas');
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext('2d')!;
    const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    sg.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    sg.addColorStop(0.55, 'rgba(235, 246, 255, 0.65)');
    sg.addColorStop(1, 'rgba(220, 238, 255, 0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const snowTex = new THREE.CanvasTexture(sc);

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(this.snowPositions, 3));
    const snowMat = new THREE.PointsMaterial({
      map: snowTex,
      color: 0xffffff,
      size: isMobile ? 0.36 : 0.42,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.snowPoints.frustumCulled = false;
    this.snowGroup.add(this.snowPoints);
    this.snowGroup.visible = false;
    scene.add(this.snowGroup);
  }

  public update(
    dt: number,
    focusPos: THREE.Vector3,
    mode: WeatherMode,
    onThunder?: () => void
  ): void {
    this.elapsed += dt;
    const isRain = mode === 'rain' || mode === 'storm';
    const isSnow = mode === 'snow';
    this.rainGroup.visible = isRain;
    this.snowGroup.visible = isSnow;

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
    }
    if (this.thunderDelay > 0) {
      this.thunderDelay -= dt;
      if (this.thunderDelay <= 0) {
        this.thunderDelay = -1;
        onThunder?.();
      }
    }
    if (mode === 'storm') {
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningFlash = 1.0;
        this.thunderDelay = 0.85 + Math.random() * 0.65;
        this.lightningCooldown = 6.5 + Math.random() * 8.5;
      }
    }

    if (isRain) {
      const windSlant = mode === 'storm' ? -0.42 : -0.14;
      const speedMult = mode === 'storm' ? 1.45 : 1.0;
      this.rainGroup.position.set(focusPos.x, focusPos.y, focusPos.z);
      const pos = this.rainPositions;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        const dy = this.rainSpeeds[i] * speedMult * dt;
        pos[idx + 1] -= dy;
        pos[idx + 4] -= dy;
        if (pos[idx + 1] < -1.5) {
          const ny = this.boxHeight - Math.random() * 2.0;
          const nx = (Math.random() - 0.5) * this.boxSize;
          const nz = (Math.random() - 0.5) * this.boxSize;
          pos[idx] = nx;
          pos[idx + 1] = ny;
          pos[idx + 2] = nz;
          pos[idx + 3] = nx + windSlant;
          pos[idx + 4] = ny - (mode === 'storm' ? 1.25 : 0.85);
          pos[idx + 5] = nz;
        }
      }
      (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    if (isSnow) {
      this.snowGroup.position.set(focusPos.x, focusPos.y, focusPos.z);
      const sp = this.snowPositions;
      const half = this.boxSize * 0.5;
      for (let i = 0; i < this.snowCount; i++) {
        const idx = i * 3;
        const ph = this.snowPhases[i];
        sp[idx] += Math.sin(this.elapsed * 1.15 + ph) * 1.15 * dt;
        sp[idx + 1] -= this.snowSpeeds[i] * dt;
        sp[idx + 2] += Math.cos(this.elapsed * 0.95 + ph) * 0.95 * dt;
        if (sp[idx + 1] < -1.5) {
          sp[idx] = (Math.random() - 0.5) * this.boxSize;
          sp[idx + 1] = this.boxHeight - Math.random() * 1.5;
          sp[idx + 2] = (Math.random() - 0.5) * this.boxSize;
        } else {
          if (sp[idx] > half) sp[idx] -= this.boxSize;
          if (sp[idx] < -half) sp[idx] += this.boxSize;
          if (sp[idx + 2] > half) sp[idx + 2] -= this.boxSize;
          if (sp[idx + 2] < -half) sp[idx + 2] += this.boxSize;
        }
      }
      (this.snowPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }
}
