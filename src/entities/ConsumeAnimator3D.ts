import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ConsumablePropKind, Consume3DEventDetail, createConsumableProp3D } from '../world/ConsumableProps3D';
import { AudioEngine } from '../core/AudioEngine';
import { gameStore } from '../state/gameStore';

/**
 * Real-Time 3D Handheld Eat / Drink Animator (FIXED for 1st-Person, 2nd-Person & 3rd-Person!):
 * - 1st-person on-foot & Cockpit ('hood'): smoothly raises a sculpted rounded 3D hand + fingers + sleeve
 *   holding the EXACT item, tilted CORRECTLY (+X rotation -> top tilts BACK toward +Z mouth, bottom UP!).
 * - 3rd-person / 2nd-person on-foot & Chase driving: automatically hides the camera-locked arm
 *   (no floating ghost hand behind your back or car!) while PlayerController renders the real world-space
 *   bottle/food held straight up to the character's mouth from ALL 360° angles!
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
    if (!camera.parent) {
      scene.add(camera);
    }

    // Sculpted rounded Thai skin-tone 3D hand with 4 curved fingers gripping the bottle/food!
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.58 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xb54c2e, roughness: 0.78 });
    const cuffMat = new THREE.MeshStandardMaterial({ color: 0x2c3642, roughness: 0.7 });

    const palm = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.088, 0.068, 3, 0.022), skinMat);
    palm.position.set(0.032, 0.01, 0.01);
    this.handGroup.add(palm);

    // 4 curled fingers wrapping neatly around the front (-Z) of the bottle/cup/food
    for (let i = 0; i < 4; i++) {
      const fy = -0.022 + i * 0.02;
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.042, 4, 6), skinMat);
      finger.rotation.z = Math.PI / 2;
      finger.position.set(-0.004, fy, -0.032);
      this.handGroup.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.044, 4, 6), skinMat);
    thumb.position.set(-0.006, 0.038, 0.022);
    thumb.rotation.z = 0.58;
    thumb.rotation.x = 0.35;
    this.handGroup.add(thumb);

    // Wrist cuff + tapered natural forearm angled cleanly out toward lower-right shoulder
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 0.08, 12), skinMat);
    wrist.rotation.x = Math.PI * 0.48;
    wrist.rotation.z = -0.35;
    wrist.position.set(0.072, -0.035, 0.068);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.046, 0.045, 12), cuffMat);
    cuff.rotation.x = Math.PI * 0.48;
    cuff.rotation.z = -0.35;
    cuff.position.set(0.098, -0.055, 0.11);
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.056, 0.36, 12), sleeveMat);
    forearm.rotation.x = Math.PI * 0.48;
    forearm.rotation.z = -0.35;
    forearm.position.set(0.165, -0.105, 0.255);
    this.handGroup.add(wrist, cuff, forearm);

    this.holder.add(this.handGroup);
    this.holder.visible = false;
    camera.add(this.holder);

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
    // Offset vertically so rotation pivots cleanly near the bottle neck / bite center!
    mesh.position.set(-0.02, isDrink ? -0.14 : -0.08, -0.01);
    mesh.scale.setScalar(isDrink ? 0.72 : 0.68);
    this.holder.add(mesh);
    this.propMesh = mesh;

    this.isDrink = isDrink;
    this.activeLabel = label;
    this.elapsed = 0;
    this.playedMidSfx = false;
    this.active = true;

    if (isDrink) this.audio.playDrinkGlug();
    else this.audio.playEatCrunch();
  }

  public update(dt: number): void {
    if (!this.active) {
      this.holder.visible = false;
      return;
    }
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

    // CRITICAL FIX: Show camera-attached 1st-person hand ONLY in true 1st-person on-foot OR Cockpit ('hood') view!
    // In 3rd-person / 2nd-person on-foot or Chase driving view, PlayerController renders the prop on the real character!
    const st = gameStore.getState();
    const isFirstPersonFoot = st.controlMode === 'foot' && st.footCameraMode === 'first';
    const isCockpit = st.controlMode === 'driving' && st.cameraMode === 'hood';
    const showFpHand = (isFirstPersonFoot || isCockpit) && st.activeModal === 'none';
    this.holder.visible = showFpHand;
    if (!showFpHand) return;

    // Smooth ease-in raise -> sip/bite hold -> ease-out lower with organic breathing inertia!
    const raise = p < 0.22 ? THREE.MathUtils.smoothstep(p, 0, 0.22) : p > 0.78 ? 1 - THREE.MathUtils.smoothstep(p, 0.78, 1) : 1;
    const breath = Math.sin(this.elapsed * 3.1) * 0.006;

    if (this.isDrink) {
      // Critically damped natural sip wrist arc (+X tilts neck BACK toward your lips, bottom UP!)
      const sip = Math.sin(Math.max(0, p - 0.18) * 14.0) * 0.085 * raise;
      const targetPos = new THREE.Vector3(
        THREE.MathUtils.lerp(0.28, 0.08, raise),
        THREE.MathUtils.lerp(-0.46, -0.15, raise) + sip * 0.03 + breath,
        THREE.MathUtils.lerp(-0.64, -0.49, raise)
      );
      this.holder.position.lerp(targetPos, Math.min(1, dt * 14));
      this.holder.rotation.x = THREE.MathUtils.lerp(this.holder.rotation.x, raise * 1.12 + sip, Math.min(1, dt * 12));
      this.holder.rotation.y = THREE.MathUtils.lerp(this.holder.rotation.y, THREE.MathUtils.lerp(-0.18, 0.08, raise), Math.min(1, dt * 12));
      this.holder.rotation.z = THREE.MathUtils.lerp(this.holder.rotation.z, THREE.MathUtils.lerp(0.06, 0.18, raise), Math.min(1, dt * 12));
      if (this.propMesh) this.propMesh.scale.setScalar(0.72);
    } else {
      // Natural chomp inertia + progressive shrink!
      const bite = Math.sin(Math.max(0, p - 0.15) * 16.0) * 0.028 * raise;
      const targetPos = new THREE.Vector3(
        THREE.MathUtils.lerp(0.28, 0.07, raise),
        THREE.MathUtils.lerp(-0.46, -0.17, raise) + bite + breath,
        THREE.MathUtils.lerp(-0.64, -0.50, raise)
      );
      this.holder.position.lerp(targetPos, Math.min(1, dt * 14));
      this.holder.rotation.x = THREE.MathUtils.lerp(this.holder.rotation.x, raise * 0.34 + bite * 2.0, Math.min(1, dt * 12));
      this.holder.rotation.y = THREE.MathUtils.lerp(this.holder.rotation.y, THREE.MathUtils.lerp(-0.22, 0.10, raise), Math.min(1, dt * 12));
      this.holder.rotation.z = THREE.MathUtils.lerp(this.holder.rotation.z, THREE.MathUtils.lerp(0.04, -0.04, raise), Math.min(1, dt * 12));
      if (this.propMesh) {
        const shrink = THREE.MathUtils.lerp(0.68, 0.38, THREE.MathUtils.smoothstep(p, 0.22, 0.92));
        this.propMesh.scale.setScalar(shrink);
      }
    }

    if (this.holder.parent !== this.camera) {
      this.camera.add(this.holder);
    }
  }
}
