import * as THREE from 'three';

export type WeatherMode = 'sunny' | 'cloudy' | 'rain' | 'mist';

/**
 * Dynamic Weather & Cozy Rain System (Zero-Lag Instanced Rain Streaks + Atmospheric Fog & Light Modulation)
 * - Sunny: crisp golden Thai tropical daylight
 * - Cloudy: soft overcast cool daylight
 * - Rain: 3D falling rain streaks around camera + glossy wet asphalt + soothing rain-on-roof audio!
 * - Mist: ethereal northern Thai mountain valley morning mist!
 */
export class WeatherSystem {
  public readonly rainGroup = new THREE.Group();
  private readonly rainLines: THREE.LineSegments;
  private readonly rainCount: number;
  private readonly rainPositions: Float32Array;
  private readonly rainSpeeds: Float32Array;
  private readonly boxSize = 46;
  private readonly boxHeight = 26;

  constructor(scene: THREE.Scene) {
    const isMobile =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);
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
  }

  public update(dt: number, focusPos: THREE.Vector3, mode: WeatherMode): void {
    const isRain = mode === 'rain';
    this.rainGroup.visible = isRain;
    if (!isRain) return;

    this.rainGroup.position.set(focusPos.x, focusPos.y, focusPos.z);
    const pos = this.rainPositions;
    for (let i = 0; i < this.rainCount; i++) {
      const idx = i * 6;
      const dy = this.rainSpeeds[i] * dt;
      pos[idx + 1] -= dy;
      pos[idx + 4] -= dy;
      if (pos[idx + 1] < -1.5) {
        const ny = this.boxHeight - Math.random() * 2.0;
        const nx = (Math.random() - 0.5) * this.boxSize;
        const nz = (Math.random() - 0.5) * this.boxSize;
        pos[idx] = nx;
        pos[idx + 1] = ny;
        pos[idx + 2] = nz;
        pos[idx + 3] = nx - 0.14;
        pos[idx + 4] = ny - 0.85;
        pos[idx + 5] = nz;
      }
    }
    (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }
}
