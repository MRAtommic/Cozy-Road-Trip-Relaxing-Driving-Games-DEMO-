import * as THREE from 'three';
import { GraphicsQuality } from '../state/gameStore';

export class GameRenderer {
  public readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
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
      console.warn('WebGL context lost — waiting for restore');
    });
  }

  public applyQuality(quality: GraphicsQuality, sunLight?: THREE.DirectionalLight): void {
    const dpr = window.devicePixelRatio || 1;
    if (quality === 'low') {
      this.renderer.setPixelRatio(0.75);
      this.renderer.shadowMap.enabled = false;
      if (sunLight) sunLight.castShadow = false;
      this.camera.far = 320;
    } else if (quality === 'medium') {
      this.renderer.setPixelRatio(Math.min(dpr, 1.0));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(512, 512);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 520;
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 1.35));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      if (sunLight) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(1024, 1024);
        sunLight.shadow.map?.dispose();
        sunLight.shadow.map = null;
      }
      this.camera.far = 820;
    }
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.needsUpdate = true;
  }

  public resize(width: number, height: number): void {
    this.renderer.setSize(width, height);
  }

  public render(): void {
    if (this.renderer.shadowMap.enabled) {
      this.shadowFrameCounter++;
      if (this.shadowFrameCounter >= 3) {
        this.shadowFrameCounter = 0;
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  public captureSnapshotDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.72);
  }
}
