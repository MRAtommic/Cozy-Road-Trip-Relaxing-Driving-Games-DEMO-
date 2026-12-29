import * as THREE from 'three';
import { ConsumablePropKind, Consume3DEventDetail, createConsumableProp3D } from '../world/ConsumableProps3D';
import { AudioEngine } from '../core/AudioEngine';

/**
 * Real-Time 3D Handheld Eat / Drink Animator for EVERY item type in the game!
 * - First-person on-foot & Cockpit driving: raises the EXACT 3D bottle, cup, meat, bowl, or snack
 *   right in front of the player's eyes with a realistic 3D hand gripping it, tilting toward the lips
 *   with rhythmic glug-glug / munch-munch motion & audio!
 * - Automatically attaches to the active PerspectiveCamera (added to scene so WebGL always renders it).
 */
export class ConsumeAnimator3D {
  private readonly holder = new THREE.Group();
  private readonly handGroup = new THREE.Group();
  private propMesh: THREE.Group | null = null;
  private active = false;
  private elapsed = 0;
  private readonly duration = 2.6;
  private isDrink = true;
  private playedMidSfx = false;
  private activeLabel = '';

  constructor(private readonly camera: THREE.PerspectiveCamera, scene: THREE.Scene, private readonly audio: AudioEngine) {
    // Ensure camera is in scene so attached 3D handheld props always render crisply with zero jitter!
    if (!camera.parent) {
      scene.add(camera);
    }
    // Simple sculpted Thai skin-tone 3D hand gripping the item
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.62 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xb54c2e, roughness: 0.78 });
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.085, 0.075), skinMat);
    palm.position.set(0.035, 0.02, 0.01);
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.045, 4, 6), skinMat);
    thumb.position.set(-0.015, 0.045, -0.02);
    thumb.rotation.z = 0.65;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.34, 10), sleeveMat);
    forearm.rotation.x = Math.PI * 0.42;
    forearm.rotation.z = -0.25;
    forearm.position.set(0.08, -0.1, 0.14);
    this.handGroup.add(palm, thumb, forearm);

    this.holder.add(this.handGroup);
    this.holder.visible = false;
    camera.add(this.holder);

    // Subtle warm local highlight light for close-up bottle/food readability? Zero dynamic PointLights!
    window.addEventListener('roadtrip:consume-3d', (e: Event) => {
      const d = (e as CustomEvent<Consume3DEventDetail>).detail;
      if (d) this.play(d.kind, d.label, d.isDrink);
    });
  }

  public isActive(): boolean {
    return this.active;
  }

  public getLabel(): string {
    return this.activeLabel;
  }

  public play(kind: ConsumablePropKind, label: string, isDrink: boolean): void {
    if (this.propMesh) {
      this.holder.remove(this.propMesh);
      this.propMesh.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry?.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of mats) m?.dispose?.();
        }
      });
      this.propMesh = null;
    }

    const mesh = createConsumableProp3D(kind);
    mesh.scale.setScalar(0.95);
    mesh.position.set(0, -0.07, 0);
    this.holder.add(mesh);
    this.propMesh = mesh;

    this.isDrink = isDrink;
    this.activeLabel = label;
    this.elapsed = 0;
    this.playedMidSfx = false;
    this.active = true;
    this.holder.visible = true;

    if (isDrink) this.audio.playDrinkGlug();
    else this.audio.playEatCrunch();
  }

  public update(dt: number): void {
    if (!this.active) return;
    this.elapsed += dt;
    const p = this.elapsed / this.duration;

    if (p >= 1) {
      this.active = false;
      this.holder.visible = false;
      return;
    }

    if (!this.playedMidSfx && p >= 0.48) {
      this.playedMidSfx = true;
      if (this.isDrink) this.audio.playDrinkGlug();
      else this.audio.playEatCrunch();
    }

    // Smooth ease-in raise -> sip/bite hold -> ease-out lower
    const raise = p < 0.22 ? THREE.MathUtils.smoothstep(p, 0, 0.22) : p > 0.78 ? 1 - THREE.MathUtils.smoothstep(p, 0.78, 1) : 1;

    if (this.isDrink) {
      // Raise bottle/cup toward lips & tilt back rhythmically (glug-glug!)
      const sip = Math.sin(Math.max(0, p - 0.18) * 14.0) * 0.12 * raise;
      this.holder.position.set(
        THREE.MathUtils.lerp(0.24, 0.04, raise),
        THREE.MathUtils.lerp(-0.42, -0.10, raise) + sip * 0.06,
        THREE.MathUtils.lerp(-0.56, -0.38, raise)
      );
      this.holder.rotation.set(
        raise * -1.05 + sip,
        THREE.MathUtils.lerp(-0.25, 0.12, raise),
        THREE.MathUtils.lerp(0.05, 0.28, raise)
      );
      if (this.propMesh) this.propMesh.scale.setScalar(0.95);
    } else {
      // Raise meat/bowl/snack toward mouth & rhythmic chomp-chomp shrink!
      const bite = Math.sin(Math.max(0, p - 0.15) * 16.0) * 0.035 * raise;
      this.holder.position.set(
        THREE.MathUtils.lerp(0.24, 0.03, raise),
        THREE.MathUtils.lerp(-0.42, -0.14, raise) + bite,
        THREE.MathUtils.lerp(-0.58, -0.38, raise)
      );
      this.holder.rotation.set(
        raise * -0.25 + bite * 2.5,
        THREE.MathUtils.lerp(-0.35, 0.15, raise),
        THREE.MathUtils.lerp(0.08, -0.06, raise)
      );
      // Visually shrinks slightly as player finishes eating bites!
      if (this.propMesh) {
        const shrink = THREE.MathUtils.lerp(0.95, 0.56, THREE.MathUtils.smoothstep(p, 0.22, 0.92));
        this.propMesh.scale.setScalar(shrink);
      }
    }

    // Gentle keep-alive camera check in case Three.js reparented camera
    if (this.holder.parent !== this.camera) {
      this.camera.add(this.holder);
    }
  }
}
