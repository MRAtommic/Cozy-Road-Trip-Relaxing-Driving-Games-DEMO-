import * as THREE from 'three';
import { InputManager } from '../core/InputManager';
import { gameStore, VEHICLE_CATALOG } from '../state/gameStore';
import { getStarterHomeFloorY, WorldItem } from '../world/StarterHome';
import { createShopItemMesh, WalkInShopItem } from '../world/CityZone';
import { Consume3DEventDetail, createConsumableProp3D } from '../world/ConsumableProps3D';
import { VehicleController } from './VehicleController';
import { getTerrainHeight, getZoneAt } from '../world/RoadSpline';
import { WorldHotspot } from '../world/OpenWorld';
import { NPCPedestrian } from './NPCManager';
import { CharacterInstance, createRiggedCharacter } from './CharacterRig';
import { CampSystem } from '../world/CampSystem';

export class PlayerController {
  public readonly position = new THREE.Vector3();
  public yaw = 0.58;
  public pitch = -0.08;

  private readonly eyeHeight = 1.66;
  private readonly playerRadius = 0.36;
  private bobTimer = 0;
  private avatarHeading = 0.58;
  private camPosSmooth = new THREE.Vector3();
  private camInitialized = false;

  private readonly rig: CharacterInstance;
  private nearbyAction: (() => void) | null = null;
  private nearbyEnterVehicle = false;
  private heldShopItem: { item: WalkInShopItem; mesh: THREE.Group } | null = null;
  // Real 3rd-person / 2nd-person world-space eat/drink prop attached directly to the character's mouth!
  private readonly consumePivot = new THREE.Group();
  private consumePropMesh: THREE.Group | null = null;
  private consumeTimer = 0;
  private consumeDuration = 2.6;
  private consumeIsDrink = true;

  constructor(scene: THREE.Scene, spawnPoint: THREE.Vector3) {
    this.position.copy(spawnPoint);
    this.rig = createRiggedCharacter({
      jacketColor: 0xb54c2e,
      pantsColor: 0x2c3642,
      showBackpack: true,
    });
    this.rig.root.position.copy(spawnPoint);
    this.consumePivot.visible = false;
    this.rig.root.add(this.consumePivot);
    scene.add(this.rig.root);

    // Small sculpted hand attached inside world-space consumePivot (visible in 3rd & 2nd person!)
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe2ad87, roughness: 0.6 });
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), skinMat);
    hand.position.set(0.04, -0.02, -0.01);
    this.consumePivot.add(hand);

    window.addEventListener('roadtrip:consume-3d', (e: Event) => {
      const d = (e as CustomEvent<Consume3DEventDetail>).detail;
      if (!d) return;
      if (this.consumePropMesh) {
        this.consumePivot.remove(this.consumePropMesh);
        this.consumePropMesh = null;
      }
      const m = createConsumableProp3D(d.kind);
      m.scale.setScalar(d.isDrink ? 0.72 : 0.66);
      m.position.set(0, d.isDrink ? -0.14 : -0.08, 0);
      this.consumePivot.add(m);
      this.consumePropMesh = m;
      this.consumeIsDrink = d.isDrink;
      this.consumeTimer = this.consumeDuration;
    });
  }

  public setVisible(v: boolean): void {
    this.rig.root.visible = v;
  }

  public setPosition(pos: THREE.Vector3, lookAtTarget?: THREE.Vector3): void {
    this.position.copy(pos);
    this.camInitialized = false;
    if (lookAtTarget) {
      const dx = lookAtTarget.x - pos.x;
      const dz = lookAtTarget.z - pos.z;
      this.yaw = Math.atan2(-dx, -dz);
      this.avatarHeading = this.yaw;
      this.pitch = -0.06;
    }
  }

  public triggerInteract(): void {
    if (this.nearbyAction) {
      this.nearbyAction();
    }
  }

  public hasNearbyAction(): boolean {
    return this.nearbyAction !== null;
  }

  public setPhotoPose(pos: THREE.Vector3, yaw: number, dt: number): void {
    this.position.copy(pos);
    this.rig.root.visible = true;
    this.rig.root.position.copy(pos);
    this.rig.root.rotation.y = yaw;
    this.rig.setAction('Idle');
    this.rig.update(dt);
  }

  public applyOutfit(jacketHex: number, pantsHex: number): void {
    this.rig.setOutfitColors(jacketHex, pantsHex);
  }

  public canEnterVehicle(): boolean {
    return this.nearbyEnterVehicle;
  }

  public update(
    dt: number,
    input: InputManager,
    camera: THREE.PerspectiveCamera,
    colliders: THREE.Box3[],
    items: WorldItem[],
    vehicle: VehicleController,
    hotspots: WorldHotspot[],
    npcs: NPCPedestrian[],
    camp: CampSystem,
    shopItems: WalkInShopItem[] = []
  ): void {
    const state = gameStore.getState();
    if (state.gameMode !== 'playing' || state.controlMode !== 'foot') {
      this.rig.root.visible = false;
      this.camInitialized = false;
      return;
    }
    if (state.activeModal !== 'none') {
      input.consumeMouseDelta();
      this.rig.setAction('Idle');
      this.rig.update(dt);
      return;
    }

    // 1. Mouse look (Pointer Lock)
    const mouse = input.consumeMouseDelta();
    const sens = 0.0021;
    this.yaw -= mouse.x * sens;
    this.pitch = THREE.MathUtils.clamp(this.pitch - mouse.y * sens, -1.15, 1.05);

    // 2. Movement vector on XZ plane
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const move = new THREE.Vector3();
    if (input.isDown('KeyW') || input.isDown('ArrowUp')) move.add(forward);
    if (input.isDown('KeyS') || input.isDown('ArrowDown')) move.sub(forward);
    if (input.isDown('KeyD') || input.isDown('ArrowRight')) move.add(right);
    if (input.isDown('KeyA') || input.isDown('ArrowLeft')) move.sub(right);

    // Blend smooth 360-degree Mobile Virtual Joystick!
    if (Math.abs(input.virtualMoveX) > 0.08 || Math.abs(input.virtualMoveY) > 0.08) {
      move.addScaledVector(forward, input.virtualMoveY);
      move.addScaledVector(right, input.virtualMoveX);
    }

    const isMoving = move.lengthSq() > 0.01;
    const isSprinting =
      input.isDown('ShiftLeft') || input.isDown('ShiftRight') || input.virtualSprint;

    if (isMoving) {
      move.normalize();
      const speed = isSprinting ? 5.8 : 3.5;
      const step = move.clone().multiplyScalar(speed * dt);

      const tryX = this.position.x + step.x;
      if (!this.collidesAt(tryX, this.position.z, colliders)) {
        this.position.x = tryX;
      }
      const tryZ = this.position.z + step.z;
      if (!this.collidesAt(this.position.x, tryZ, colliders)) {
        this.position.z = tryZ;
      }

      const targetHeading = Math.atan2(-move.x, -move.z);
      let diff = targetHeading - this.avatarHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.avatarHeading += diff * Math.min(1, dt * 11);

      this.bobTimer += dt * (isSprinting ? 12.0 : 8.0);
    } else {
      this.bobTimer = 0;
    }

    // Smooth ground height conforming to 2-Story Starter Home (Floor 1, Stairs, Floor 2 & Balcony) OR real 4-zone terrain
    const homeY = getStarterHomeFloorY(this.position.x, this.position.z, this.position.y);
    const inHouseDeck = homeY !== null;
    const terrainY = Math.max(-0.15, getTerrainHeight(this.position.x, this.position.z));
    const targetY = homeY !== null ? homeY : terrainY;
    this.position.y = THREE.MathUtils.lerp(this.position.y, targetY, Math.min(1, dt * 16));

    // Update Blender 5.3 Rigged Skeletal Character & Animations!
    const isThirdPerson = state.footCameraMode === 'third';
    this.rig.root.visible = isThirdPerson;
    this.rig.root.position.copy(this.position);
    this.rig.root.rotation.y = isThirdPerson ? this.avatarHeading : this.yaw;

    if (state.heldItemId) {
      this.rig.setAction('Carry', isMoving ? (isSprinting ? 1.45 : 1.05) : 0.05);
    } else if (isMoving) {
      this.rig.setAction('Walk', isSprinting ? 1.55 : 1.05);
    } else {
      this.rig.setAction('Idle', 1.0);
    }
    this.rig.update(dt);

    // Update REAL 3rd-person / 2nd-person Eat/Drink prop anchored straight to character's mouth (-Z front)!
    if (this.consumeTimer > 0) {
      this.consumeTimer = Math.max(0, this.consumeTimer - dt);
      const p = 1 - this.consumeTimer / this.consumeDuration;
      const raise = p < 0.22 ? THREE.MathUtils.smoothstep(p, 0, 0.22) : p > 0.78 ? 1 - THREE.MathUtils.smoothstep(p, 0.78, 1) : 1;
      const sip = Math.sin(Math.max(0, p - 0.18) * 14.0) * 0.11 * raise;
      this.consumePivot.visible = isThirdPerson && this.consumeTimer > 0;
      if (this.consumeIsDrink) {
        // Traveler faces -Z, so mouth sits at (0, 1.48, -0.22) and +X rotation tilts bottle top straight toward +Z lips!
        this.consumePivot.position.set(
          THREE.MathUtils.lerp(0.24, 0.02, raise),
          THREE.MathUtils.lerp(1.06, 1.49, raise) + sip * 0.03,
          THREE.MathUtils.lerp(-0.28, -0.30, raise)
        );
        this.consumePivot.rotation.set(raise * 1.16 + sip, 0, 0);
      } else {
        const bite = Math.sin(Math.max(0, p - 0.15) * 16.0) * 0.03 * raise;
        this.consumePivot.position.set(
          THREE.MathUtils.lerp(0.24, 0.01, raise),
          THREE.MathUtils.lerp(1.06, 1.46, raise) + bite,
          THREE.MathUtils.lerp(-0.28, -0.29, raise)
        );
        this.consumePivot.rotation.set(raise * 0.35 + bite * 2.0, 0, 0);
        if (this.consumePropMesh) {
          this.consumePropMesh.scale.setScalar(THREE.MathUtils.lerp(0.66, 0.36, THREE.MathUtils.smoothstep(p, 0.22, 0.92)));
        }
      }
    } else {
      this.consumePivot.visible = false;
    }

    // 3. First-Person OR Third-Person OR 2nd-Person Front Selfie Camera!
    if (isThirdPerson) {
      const shoulderOffset = state.selfieMode ? new THREE.Vector3(0, 0.08, 0) : right.clone().multiplyScalar(0.36);
      const lookPivot = new THREE.Vector3(
        this.position.x,
        this.position.y + (state.selfieMode ? 1.46 : 1.48),
        this.position.z
      ).add(shoulderOffset);

      const desiredDist = state.selfieMode ? 2.15 : inHouseDeck ? 2.4 : 3.4;
      const cosP = Math.cos(this.pitch);
      const selfieSign = state.selfieMode ? -1 : 1;
      const backDir = new THREE.Vector3(
        Math.sin(this.yaw) * cosP * selfieSign,
        state.selfieMode ? 0.08 : -Math.sin(this.pitch) + 0.18,
        Math.cos(this.yaw) * cosP * selfieSign
      ).normalize();

      let safeDist = desiredDist;
      for (let d = 0.7; d <= desiredDist; d += 0.28) {
        const sample = lookPivot.clone().addScaledVector(backDir, d);
        if (this.pointInCollider(sample, colliders)) {
          safeDist = Math.max(0.65, d - 0.3);
          break;
        }
      }

      const desiredPos = lookPivot.clone().addScaledVector(backDir, safeDist);
      desiredPos.y = Math.max(this.position.y + 0.45, desiredPos.y);

      if (!this.camInitialized) {
        this.camPosSmooth.copy(desiredPos);
        this.camInitialized = true;
      } else {
        this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 14));
      }

      camera.position.copy(this.camPosSmooth);
      camera.lookAt(lookPivot.clone().addScaledVector(forward, 1.5));
      camera.fov = THREE.MathUtils.lerp(camera.fov, 60, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    } else {
      const bobOffset = isMoving ? Math.sin(this.bobTimer) * 0.03 : 0;
      camera.position.set(
        this.position.x,
        this.position.y + this.eyeHeight + bobOffset,
        this.position.z
      );
      camera.rotation.order = 'YXZ';
      camera.rotation.y = this.yaw;
      camera.rotation.x = this.pitch;
      camera.rotation.z = 0;
      camera.fov = THREE.MathUtils.lerp(camera.fov, 64, Math.min(1, dt * 6));
      camera.updateProjectionMatrix();
    }

    const headingDeg = (THREE.MathUtils.radToDeg(Math.atan2(forward.x, forward.z)) + 360) % 360;
    const zone = getZoneAt(this.position.x, this.position.z);
    state.updateTelemetry({ headingDeg, zoneName: zone.name, zoneSub: zone.sub });

    this.scanInteractions(items, vehicle, hotspots, npcs, camp, input, shopItems);
  }

  private pointInCollider(pt: THREE.Vector3, colliders: THREE.Box3[]): boolean {
    for (const c of colliders) {
      if (c.containsPoint(pt)) return true;
    }
    return false;
  }

  private collidesAt(x: number, z: number, colliders: THREE.Box3[]): boolean {
    const r = this.playerRadius;
    const homeY = getStarterHomeFloorY(x, z, this.position.y);
    const yBase = homeY !== null ? homeY : Math.max(0, getTerrainHeight(x, z));
    const pBox = new THREE.Box3(
      new THREE.Vector3(x - r, yBase + 0.25, z - r),
      new THREE.Vector3(x + r, yBase + 1.8, z + r)
    );
    for (const c of colliders) {
      if (pBox.intersectsBox(c)) return true;
    }
    return false;
  }

  private scanInteractions(
    items: WorldItem[],
    vehicle: VehicleController,
    hotspots: WorldHotspot[],
    npcs: NPCPedestrian[],
    camp: CampSystem,
    input: InputManager,
    shopItems: WalkInShopItem[] = []
  ): void {
    const state = gameStore.getState();
    this.nearbyAction = null;
    this.nearbyEnterVehicle = false;

    const bedPos = vehicle.getBedWorldPos();
    const doorPos = vehicle.getDriverDoorWorldPos();
    const distBed = this.position.distanceTo(new THREE.Vector3(bedPos.x, this.position.y, bedPos.z));
    const distDoor = this.position.distanceTo(
      new THREE.Vector3(doorPos.x, this.position.y, doorPos.z)
    );
    const vehName = VEHICLE_CATALOG[state.selectedVehicleId].name;

    // ALWAYS evaluate vehicle boarding proximity FIRST so gas pumps / shops / NPCs NEVER lock the player out of boarding their car!
    const nearCar =
      !state.heldItemId &&
      (distDoor < 3.5 || this.position.distanceTo(vehicle.root.position) < 4.1);
    this.nearbyEnterVehicle = nearCar;
    state.setCanBoardVehicle(nearCar);

    if (state.heldItemId) {
      if (this.heldShopItem) {
        const hs = this.heldShopItem;
        if (distBed < 3.6 || this.position.distanceTo(vehicle.root.position) < 4.2) {
          this.nearbyAction = () => {
            this.rig.carryAnchor.remove(hs.mesh);
            vehicle.attachCargoItem(`${hs.item.id}_${Date.now()}`, hs.mesh);
            state.addCoolerItem(hs.item.coolerKind, false);
            state.setHeldItem(null);
            this.heldShopItem = null;
            state.showToast(
              `วาง "${hs.item.name}" ใส่ท้ายกระบะ & กระติกน้ำแข็งแล้ว!`,
              'เปิดปุ่ม "กระติกน้ำแข็ง" เพื่อลากจัดเรียงของข้างในได้อิสระ'
            );
          };
          state.setInteractionPrompt({
            key: 'E',
            label: `วาง "${hs.item.name}" ใส่ท้ายกระบะ & กระติกน้ำแข็ง`,
          });
          return;
        }
        state.setInteractionPrompt(null);
        return;
      }

      const held = items.find((i) => i.id === state.heldItemId);
      if (held && (distBed < 3.4 || this.position.distanceTo(vehicle.root.position) < 3.8)) {
        this.nearbyAction = () => {
          held.packed = true;
          this.rig.carryAnchor.remove(held.mesh);
          vehicle.attachCargoItem(held.id, held.mesh);
          state.markItemPacked(held.id);
          const remaining = gameStore.getState().items.filter((x) => !x.packed).length;
          if (remaining === 0) {
            state.showToast('แพ็คของครบทุกรายการแล้ว!', `เดินไปที่ประตู ${vehName} แล้วกด [F] ออกเดินทาง`);
          } else {
            state.showToast(`จัดเก็บ "${held.name}" ขึ้นรถแล้ว`, `เหลืออีก ${remaining} รายการ`);
          }
        };
        state.setInteractionPrompt({
          key: 'E',
          label: `วาง "${held.name}" ขึ้นท้ายรถ`,
        });
        return;
      }
      state.setInteractionPrompt(null);
      return;
    }

    let closestItem: WorldItem | null = null;
    let closestDist = 2.5;
    for (const item of items) {
      if (item.pickedUp || item.packed) continue;
      const d = this.position.distanceTo(
        new THREE.Vector3(item.position.x, this.position.y, item.position.z)
      );
      if (d < closestDist) {
        closestDist = d;
        closestItem = item;
      }
    }

    if (closestItem) {
      const target = closestItem;
      this.nearbyAction = () => {
        target.pickedUp = true;
        target.mesh.position.set(0, -0.06, 0);
        target.mesh.rotation.set(0, 0, 0);
        target.mesh.visible = true;
        this.rig.carryAnchor.add(target.mesh);
        state.setHeldItem(target.id);
        state.showToast(`หยิบ "${target.name}" แล้ว`, 'นำไปวางขึ้นท้ายรถ [E]');
      };
      state.setInteractionPrompt({
        key: 'E',
        label: `หยิบ ${target.name}`,
      });
      return;
    }

    // Walk-in Mini-Mart physical shelf products -> buy & CARRY exact 3D item out to truck bed / cooler!
    for (const si of shopItems) {
      const d = Math.hypot(this.position.x - si.position.x, this.position.z - si.position.z);
      if (d < 2.2) {
        this.nearbyAction = () => {
          if (state.money < si.price) {
            state.showToast('เงินไม่พอซื้อของชิ้นนี้', `ต้องการ ฿${si.price}`);
            return;
          }
          gameStore.setState((cur) => ({ money: cur.money - si.price }));
          const carryMesh = createShopItemMesh(si.coolerKind);
          carryMesh.position.set(0, -0.04, 0);
          this.rig.carryAnchor.add(carryMesh);
          this.heldShopItem = { item: si, mesh: carryMesh };
          state.setHeldItem(si.id);
          state.showToast(`ซื้อ & ถือ "${si.name}" (฿${si.price})`, 'เดินออกไปที่ท้ายกระบะเพื่อวางใส่รถ & กระติกน้ำแข็ง [E]!');
        };
        state.setInteractionPrompt({
          key: 'E',
          label: `ซื้อ & ถือ ${si.name} (฿${si.price})`,
          sublabel: 'ถือเดินออกไปใส่ท้ายกระบะหรือกระติกน้ำแข็งได้เลย',
        });
        return;
      }
    }

    // Check pitched Campfire Cooking & Tent Sleeping interactions!
    if (camp.isPitched && camp.spot) {
      const distFire = Math.hypot(
        this.position.x - camp.spot.firePos.x,
        this.position.z - camp.spot.firePos.z
      );
      if (distFire < 2.6) {
        this.nearbyAction = () => {
          input.exitPointerLock();
          state.openModal('cook');
        };
        state.setInteractionPrompt({
          key: 'E',
          label: 'ก่อกองไฟทำอาหารแคมป์ปิ้ง',
        });
        return;
      }

      const distTent = Math.hypot(
        this.position.x - camp.spot.tentPos.x,
        this.position.z - camp.spot.tentPos.z
      );
      if (distTent < 2.6) {
        this.nearbyAction = () => {
          state.sleepRest('เต็นท์สนาม');
        };
        state.setInteractionPrompt({
          key: 'E',
          label: 'นอนพักผ่อนในเต็นท์ (ข้ามคืน)',
        });
        return;
      }
    }

    for (const h of hotspots) {
      if (Math.abs(this.position.y - h.position.y) > 1.85) continue;
      const d = Math.hypot(this.position.x - h.position.x, this.position.z - h.position.z);
      if (d < h.radius) {
        this.nearbyAction = () => {
          if (h.type === 'shop') {
            input.exitPointerLock();
            state.openModal('shop');
          } else if (h.type === 'market') {
            input.exitPointerLock();
            state.openModal('market');
          } else if (h.type === 'garage') {
            input.exitPointerLock();
            state.openModal('garage');
          } else if (h.type === 'home_upgrade') {
            input.exitPointerLock();
            state.openModal('home_upgrade');
          } else if (h.type === 'home_cook') {
            input.exitPointerLock();
            state.openModal('home_cook');
          } else if (h.type === 'home_shower') {
            window.dispatchEvent(new CustomEvent('roadtrip:home-shower'));
          } else if (h.type === 'home_sofa') {
            window.dispatchEvent(new CustomEvent('roadtrip:home-sofa'));
          } else if (h.type === 'home_bed') {
            window.dispatchEvent(new CustomEvent('roadtrip:home-bed'));
          } else if (h.type === 'harvest_veggies') {
            state.harvestGardenVeggies();
          } else if (h.type === 'home_fridge') {
            input.exitPointerLock();
            state.openModal('fridge');
          } else if (h.type === 'home_laundry') {
            state.doHomeLaundry();
          } else if (h.type === 'mookratha_party') {
            input.exitPointerLock();
            state.openModal('mookratha_party');
          } else if (h.type === 'home_jacuzzi') {
            window.dispatchEvent(new CustomEvent('roadtrip:home-shower'));
          } else if (h.type === 'street_food') {
            if (state.money < 60) {
              state.showToast('เงินไม่พอซื้อของกินข้างทาง', 'ต้องการ ฿60');
            } else {
              gameStore.setState((cur) => ({
                money: cur.money - 60,
                hunger: Math.min(100, cur.hunger + 48),
                mood: Math.min(100, cur.mood + 18),
              }));
              window.dispatchEvent(
                new CustomEvent('roadtrip:consume-3d', {
                  detail: { kind: h.id.includes('durian') ? 'snack' : h.id.includes('somtum') ? 'rice' : 'noodle', label: h.label, isDrink: false },
                })
              );
              state.showToast(`ซื้อ "${h.label}" (฿60)`, 'กินร้อนๆ ข้างทางสุดฟิน!');
            }
          } else if (h.type === 'fuel') {
            state.refuelVehicle();
          } else if (h.type === 'job') {
            state.startDeliveryJob();
          } else if (h.type === 'fish') {
            input.exitPointerLock();
            state.openModal('fishing');
          } else if (h.type === 'fortune') {
            state.drawFortuneStick();
          } else if (h.type === 'coffee') {
            state.drinkCafeCoffee();
          } else if (h.type === 'lantern') {
            state.releaseSkyLantern();
          } else if (h.type === 'beachcomb') {
            state.beachcombTreasure();
          } else if (h.type === 'island') {
            state.visitIslandExcursion();
          } else if (h.type === 'carwash') {
            input.exitPointerLock();
            state.openModal('carwash');
          } else if (h.type === 'waterfall') {
            state.refreshAtWaterfall();
          } else if (h.type === 'pet_dog') {
            state.grantBonus(20, 'ลูบหัวน้องหมาแล้ว! น้องกระดิกหางดีใจสุด ๆ', 'พลังงานใจ +15% · ความสุขล้นเปี่ยม!');
            gameStore.setState((st) => ({ energy: Math.min(100, st.energy + 15) }));
          } else if (h.type === 'rescue') {
            state.grantBonus(450, 'ช่วยนักท่องเที่ยวรถเสียสำเร็จ! (+฿450)', 'ขอบคุณน้ำใจคนไทยมากครับ! รับ +80 XP');
            state.addXp(80);
          } else if (h.type === 'sala') {
            gameStore.setState((st) => ({ energy: Math.min(100, st.energy + 35) }));
            state.showToast('นั่งรับลมเย็นที่ศาลาริมทาง', 'พลังงานฟื้นฟู +35% พร้อมขับต่อสบาย ๆ');
          } else if (h.type === 'police_station') {
            window.dispatchEvent(new CustomEvent('roadtrip:police-duty-start'));
          } else if (h.type === 'property' && h.propertyId) {
            state.buyProperty(h.propertyId);
          } else if (h.type === 'landmark' && h.landmarkId) {
            const cleanTitle = h.label.replace('เช็กอินแลนด์มาร์ค ', '').replace('เช็กอิน ', '');
            state.visitLandmark(h.landmarkId, cleanTitle);
            window.dispatchEvent(
              new CustomEvent('roadtrip:landmark-checkin', {
                detail: {
                  landmarkId: h.landmarkId,
                  title: cleanTitle,
                  pos: { x: h.position.x, y: h.position.y, z: h.position.z },
                },
              })
            );
          }
        };
        state.setInteractionPrompt({
          key: 'E',
          label: h.label,
        });
        return;
      }
    }

    for (const npc of npcs) {
      const d = Math.hypot(
        this.position.x - npc.currentPos.x,
        this.position.z - npc.currentPos.z
      );
      if (d < 3.2) {
        this.nearbyAction = () => {
          const line = npc.lines[npc.lineIndex % npc.lines.length];
          npc.lineIndex++;
          input.exitPointerLock();
          state.setDialogue({ npcId: npc.id, name: npc.name, role: npc.role, text: line });
        };
        state.setInteractionPrompt({
          key: 'E',
          label: `คุยกับ ${npc.name}`,
        });
        return;
      }
    }

    if (nearCar) {
      state.setInteractionPrompt({
        key: 'F',
        label: `ขับ ${vehName}`,
      });
      return;
    }

    state.setInteractionPrompt(null);
  }
}
