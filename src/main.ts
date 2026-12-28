import * as THREE from 'three';
import './ui/styles.css';
import { GameRenderer } from './core/Renderer';
import { WorldEnvironment } from './core/Environment';
import { InputManager } from './core/InputManager';
import { AudioEngine } from './core/AudioEngine';
import { gameStore, VEHICLE_CATALOG, VehicleId } from './state/gameStore';
import { createPBRMaterials } from './world/Textures';
import { buildStarterHome } from './world/StarterHome';
import { buildCityZone } from './world/CityZone';
import { buildOpenWorld } from './world/OpenWorld';
import { getTerrainHeight } from './world/RoadSpline';
import { NPCManager } from './entities/NPCManager';
import { VehicleController } from './entities/VehicleController';
import { PlayerController } from './entities/PlayerController';
import { GameHUD } from './ui/HUD';
import { TouchControls } from './ui/TouchControls';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;

// 1. Core Scene, Camera, Renderer, Photorealistic Poly Haven HDRI Environment
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  56,
  window.innerWidth / window.innerHeight,
  0.15,
  680
);

const gameRenderer = new GameRenderer(canvas, scene, camera);
const environment = new WorldEnvironment(scene, gameRenderer.renderer);
const input = new InputManager(canvas);
const audio = new AudioEngine();

// Apply initial saved Graphics Quality & Audio Volume settings!
const initSettings = gameStore.getState().settings;
gameRenderer.applyQuality(initSettings.graphics, environment.sunLight);
audio.setVolumes(
  initSettings.masterVolume / 100,
  initSettings.engineVolume / 100,
  initSettings.muted
);

let appliedGraphics = initSettings.graphics;
gameStore.subscribe((s) => {
  if (s.settings.graphics !== appliedGraphics) {
    appliedGraphics = s.settings.graphics;
    gameRenderer.applyQuality(appliedGraphics, environment.sunLight);
  }
  audio.setVolumes(
    s.settings.masterVolume / 100,
    s.settings.engineVolume / 100,
    s.settings.muted
  );
});

// 2. Build Full 4-Zone Connected Open World (1.75 km: Home -> City -> Gas Station -> Pine Mountain -> Ocean Lighthouse)
const materials = createPBRMaterials();
const starterHome = buildStarterHome(materials);
scene.add(starterHome.group);

const cityZone = buildCityZone(materials);
scene.add(cityZone.group);

const openWorld = buildOpenWorld(materials);
scene.add(openWorld.group);

const allColliders: THREE.Box3[] = [
  ...starterHome.colliders,
  ...cityZone.colliders,
  ...openWorld.colliders,
];

// 3. Living World NPCs (Traffic Cars + Interactive Pedestrians) + Vehicles + Player
const npcManager = new NPCManager(scene);
const vehicle = new VehicleController(scene);
const player = new PlayerController(scene, starterHome.spawnPoint);

// 3D GPS Waypoint Beacon (subtle glowing amber guide pillar hovering above pinned destination!)
const waypointBeacon = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.45, 38, 12, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0x3ba6cc,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
waypointBeacon.visible = false;
scene.add(waypointBeacon);

const VEHICLE_ORDER: VehicleId[] = ['pickup', 'campervan', 'sedan'];

function switchVehicle(nextId: VehicleId, notify = true): void {
  gameStore.getState().setSelectedVehicle(nextId);
  vehicle.loadVehicle(nextId);
  if (notify) {
    const spec = VEHICLE_CATALOG[nextId];
    gameStore.getState().showToast(`เปลี่ยนรถเป็น ${spec.name}`, spec.subtitle);
  }
}

// 4. Handcrafted Road-Trip HUD + Shop + Inventory + Dialogue
const hud = new GameHUD(
  hudRoot,
  () => {
    audio.unlock();
    audio.playChime(520);
    gameStore.getState().setGameMode('playing');
    input.requestPointerLock();
    gameStore
      .getState()
      .showToast('วันหยุดยาวเริ่มขึ้นแล้ว', 'แพ็คของ 4 ชิ้น แวะมินิมาร์ทซื้อเสบียง แล้วออกเดินทางสู่ภูเขาและทะเล!');
  },
  () => {
    const s = gameStore.getState();
    if (s.gameMode === 'playing' && s.controlMode === 'foot' && s.activeModal === 'none') {
      input.requestPointerLock();
    }
  },
  (vid) => {
    switchVehicle(vid, false);
  }
);
const touchControls = new TouchControls(hudRoot, input);

canvas.addEventListener('click', () => {
  const s = gameStore.getState();
  if (s.gameMode === 'playing' && s.controlMode === 'foot' && s.activeModal === 'none') {
    input.requestPointerLock();
  }
});

// 5. Discrete Keyboard Controls
input.onKeyDown((code) => {
  const s = gameStore.getState();
  if (code === 'Escape' && s.activeModal !== 'none') {
    s.closeModal();
    return;
  }
  if (s.gameMode !== 'playing') return;

  if (code === 'Escape') {
    if (s.activeModal !== 'none') {
      s.closeModal();
      return;
    }
    if (s.activeDialogue) {
      s.setDialogue(null);
      return;
    }
  }

  if (code === 'KeyO') {
    if (s.activeModal === 'settings') {
      s.closeModal();
    } else {
      input.exitPointerLock();
      s.openModal('settings');
    }
    return;
  }

  if (code === 'KeyM') {
    if (s.activeModal === 'phone') {
      s.closeModal();
    } else {
      input.exitPointerLock();
      s.openModal('phone');
    }
    return;
  }

  if (code === 'KeyI') {
    if (s.activeModal === 'inventory') {
      s.closeModal();
    } else {
      input.exitPointerLock();
      s.openModal('inventory');
    }
    return;
  }

  // Ignore movement/action shortcuts while Shop or Inventory modal is open
  if (s.activeModal !== 'none') return;

  if (code === 'Tab') {
    s.toggleJournal();
    return;
  }

  if (code === 'KeyV' && s.controlMode === 'foot') {
    s.toggleFootCameraMode();
    const mode = gameStore.getState().footCameraMode;
    s.showToast(mode === 'third' ? 'มุมมองบุคคลที่ 3 (Third-Person)' : 'มุมมองบุคคลที่ 1 (First-Person)');
    return;
  }

  if (code === 'KeyG' && s.controlMode === 'foot') {
    const curIdx = VEHICLE_ORDER.indexOf(s.selectedVehicleId);
    const nextId = VEHICLE_ORDER[(curIdx + 1) % VEHICLE_ORDER.length];
    switchVehicle(nextId, true);
    return;
  }

  if (code === 'KeyT') {
    s.advanceTime(2.0);
    const h = Math.floor(gameStore.getState().timeHours);
    const label = h >= 19 || h < 5 ? 'กลางคืน' : h >= 16 ? 'ยามเย็น' : h >= 11 ? 'กลางวัน' : 'ยามเช้า';
    s.showToast(`ปรับเวลาเป็น ${String(h).padStart(2, '0')}:00 น. (${label})`);
    return;
  }

  if (code === 'KeyL') {
    s.toggleHeadlights();
    s.showToast(gameStore.getState().headlights ? 'เปิดไฟหน้าและไฟเสริม' : 'ปิดไฟหน้ารถ');
    return;
  }

  if (code === 'KeyC' && s.controlMode === 'driving') {
    s.cycleCameraMode();
    const cm = gameStore.getState().cameraMode;
    s.showToast(
      cm === 'hood' ? 'มุมกล้องฝากระโปรง' : cm === 'chase_far' ? 'มุมกล้องระยะไกล' : 'มุมกล้องตามหลัง'
    );
    return;
  }

  if (code === 'KeyE') {
    if (s.controlMode === 'foot') {
      player.triggerInteract();
    } else if (s.controlMode === 'driving' && vehicle.isNearFuelStation()) {
      s.refuelVehicle();
    }
    return;
  }

  if (code === 'KeyF') {
    if (s.controlMode === 'foot' && player.canEnterVehicle()) {
      const vehName = VEHICLE_CATALOG[s.selectedVehicleId].name;
      s.setControlMode('driving');
      s.setInteractionPrompt(null);
      s.setDialogue(null);
      input.exitPointerLock();
      s.showToast(`ขึ้นขับ ${vehName}`, 'ขับขึ้นเหนือผ่านปั๊มน้ำมัน → ภูเขาป่าสน → ชายทะเล');
    } else if (s.controlMode === 'driving') {
      if (Math.abs(vehicle.speed) > 2.2) {
        s.showToast('กรุณาชะลอรถให้หยุดก่อนลงจากรถ');
        return;
      }
      const exitPos = vehicle.getExitPosition();
      player.setPosition(exitPos, vehicle.root.position);
      s.setControlMode('foot');
      input.requestPointerLock();
    }
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  gameRenderer.resize(window.innerWidth, window.innerHeight);
});

// 6. Main 60 FPS Game Loop
const clock = new THREE.Clock();
let elapsed = 0;
let titleOrbitAngle = 0;
let hudAccum = 0;

function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  hudAccum += dt;
  const state = gameStore.getState();

  const h = state.timeHours;
  const isNight = h >= 17.6 || h <= 6.2;

  openWorld.updateWater(elapsed);

  if (state.gameMode === 'title') {
    player.setVisible(false);
    npcManager.update(dt, vehicle.root.position, isNight);
    titleOrbitAngle += dt * 0.12;
    const focus = new THREE.Vector3(11.4, 1.15, 5.0);
    camera.position.set(
      5.2 + Math.sin(titleOrbitAngle) * 0.65,
      1.95 + Math.sin(titleOrbitAngle * 0.7) * 0.1,
      8.5 + Math.cos(titleOrbitAngle) * 0.5
    );
    camera.lookAt(focus);
    environment.update(state.timeHours, focus);
  } else {
    state.tickSurvival(dt, state.controlMode === 'driving');

    const isDriving = state.controlMode === 'driving';
    vehicle.update(dt, input, isDriving, allColliders, openWorld.hotspots, camera);
    if (!isDriving) {
      player.update(
        dt,
        input,
        camera,
        allColliders,
        starterHome.items,
        vehicle,
        openWorld.hotspots,
        npcManager.pedestrians
      );
    } else {
      player.setVisible(false);
    }

    const focusPos = isDriving ? vehicle.root.position : player.position;
    npcManager.update(dt, focusPos, isNight);
    environment.update(gameStore.getState().timeHours, focusPos);
    audio.updateVehicle(
      isDriving && gameStore.getState().activeModal === 'none',
      gameStore.getState().rpm,
      gameStore.getState().speedKmh,
      gameStore.getState().selectedVehicleId
    );

    // Update 3D Waypoint Beacon for active Smartphone GPS pin (auto-clears upon arrival < 14m!)
    const pin = gameStore.getState().navPin;
    if (pin) {
      const dist = Math.hypot(pin.x - focusPos.x, pin.z - focusPos.z);
      if (dist < 14) {
        gameStore.getState().setNavPin(null);
        gameStore.getState().showToast(`ถึงปลายทางแล้ว: ${pin.label}`);
        waypointBeacon.visible = false;
      } else {
        const gy = Math.max(0, getTerrainHeight(pin.x, pin.z));
        waypointBeacon.position.set(pin.x, gy + 19, pin.z);
        waypointBeacon.visible = true;
      }
    } else {
      waypointBeacon.visible = false;
    }

    const bulbHex = isNight ? 0xffd78a : 0x565c63;
    for (const bm of cityZone.lampBulbs) {
      bm.color.setHex(bulbHex);
    }
    for (const hPt of starterHome.interiorLights) {
      hPt.intensity = isNight ? 3.2 : 1.5;
    }

    // Update DOM HUD & Mini-GPS at clean 20 Hz (50ms) so main thread stays 100% devoted to smooth 60 FPS WebGL!
    if (hudAccum >= 0.05) {
      hudAccum = 0;
      gameStore.getState().updateTelemetry({ playerX: focusPos.x, playerZ: focusPos.z });
      const cur = gameStore.getState();
      hud.render(cur, input.isPointerLocked);
      touchControls.render(cur);
    }
  }

  if (state.gameMode === 'title' && hudAccum >= 0.1) {
    hudAccum = 0;
    hud.render(gameStore.getState(), input.isPointerLocked);
    touchControls.render(gameStore.getState());
  }

  gameRenderer.render();
}

animate();
