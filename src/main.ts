import * as THREE from 'three';
import './ui/styles.css';
import { GameRenderer } from './core/Renderer';
import { WorldEnvironment } from './core/Environment';
import { InputManager } from './core/InputManager';
import { AudioEngine } from './core/AudioEngine';
import { assetUrl } from './core/assets';
import { gameStore, OUTFIT_CATALOG, VEHICLE_CATALOG, VehicleId } from './state/gameStore';
import { createPBRMaterials, setTextureQuality, updateGlobalVisualUniforms } from './world/Textures';
import { buildStarterHome } from './world/StarterHome';
import { buildCityZone } from './world/CityZone';
import { buildOpenWorld } from './world/OpenWorld';
import { CampSystem } from './world/CampSystem';
import { getRoadCenterX, getTerrainHeight } from './world/RoadSpline';
import { buildFoliageAndProceduralWorld } from './graphics/FoliageAndProps';
import { buildVolumetricEffects } from './graphics/VolumetricLight';
import { WorldParticles } from './graphics/ParticleSystems';
import { WeatherSystem } from './graphics/WeatherSystem';
import { ScenicStarManager } from './world/ScenicStars';
import { SpeedTrapManager } from './world/SpeedTraps';
import { buildScenicWonders } from './world/ScenicWonders';
import { buildLandmarkMasterpieces } from './world/LandmarkMasterpieces';
import { GhostCallbacks, ThaiGhostManager } from './world/ThaiGhostSystem';
import { PoliceCallbacks, ThaiPoliceSystem } from './world/PoliceSystem';
import { GrandWorld2, GrandWorld2Callbacks } from './world/GrandWorld2';
import { NPCManager } from './entities/NPCManager';
import { VehicleController } from './entities/VehicleController';
import { PlayerController } from './entities/PlayerController';
import { ConsumeAnimator3D } from './entities/ConsumeAnimator3D';
import { GamepadSupport } from './core/GamepadSupport';
import { applyGirlfriendOutfitColors, GirlfriendCompanion } from './entities/GirlfriendCompanion';
import { CREW_BANTER_LINES, FriendCompanion } from './entities/FriendCompanions';
import { PetCompanion } from './entities/PetCompanion';
import { GameHUD } from './ui/HUD';
import { TouchControls } from './ui/TouchControls';

// Register PWA Service Worker cleanly for installable mobile/desktop app support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hudRoot = document.getElementById('hud-root') as HTMLElement;

// 1. Core Scene, Camera (near=0.06 so 3D cockpit wheel & phone mount never near-clip!), Renderer, HDRI Environment
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  56,
  window.innerWidth / window.innerHeight,
  0.06,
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
    setTextureQuality(appliedGraphics);
    cityZone.grassOverlay.visible = appliedGraphics !== 'low';
  }
  audio.setVolumes(
    s.settings.masterVolume / 100,
    s.settings.engineVolume / 100,
    s.settings.muted
  );
});

// 2. Build Full 5-Zone Connected Open World (3.4 km: Home -> City -> Market -> Gas/Temple -> Mountain -> Coast -> Sunset Bay)
const materials = createPBRMaterials();
setTextureQuality(initSettings.graphics);

const starterHome = buildStarterHome(materials);
starterHome.applyHomeUpgrades(gameStore.getState().homeUpgrades);
starterHome.applyGardenUpgrades(gameStore.getState().gardenUpgrades);
scene.add(starterHome.group);

const cityZone = buildCityZone(materials);
cityZone.grassOverlay.visible = initSettings.graphics !== 'low';
scene.add(cityZone.group);

const openWorld = buildOpenWorld(materials);
openWorld.hotspots.push(...starterHome.hotspots);
scene.add(openWorld.group);

// Wire Live 2-Story Home Upgrades & Sims-Style Home Activities (Shower, Sofa Movie, Floor-2 Bed w/ Nong Min!)
window.addEventListener('roadtrip:home-upgraded', () => {
  starterHome.applyHomeUpgrades(gameStore.getState().homeUpgrades);
  audio.playReward();
});
window.addEventListener('roadtrip:garden-upgraded', () => {
  starterHome.applyGardenUpgrades(gameStore.getState().gardenUpgrades);
  audio.playReward();
});
window.addEventListener('roadtrip:home-shower', () => {
  audio.playCarWashSpray();
  gameStore.getState().takeHomeShower();
});
window.addEventListener('roadtrip:carnival-sfx', (e: Event) => {
  const kind = (e as CustomEvent<string>).detail;
  if (kind === 'pop') audio.playBalloonPop();
  else audio.playDartThunk();
});
window.addEventListener('roadtrip:engine-sfx', (e: Event) => {
  if ((e as CustomEvent<boolean>).detail) audio.playEngineStart();
});
window.addEventListener('roadtrip:wrench-sfx', () => {
  audio.playWrenchClick();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyK' && gameStore.getState().controlMode === 'driving' && gameStore.getState().activeModal === 'none') {
    gameStore.getState().toggleEngine();
  }
});
const gamepad = new GamepadSupport();
let randomEventAccum = 0;
window.addEventListener('roadtrip:home-sofa', () => {
  const withMin =
    girlfriend.state === 'following' ||
    girlfriend.state === 'idle_home' ||
    girlfriend.isAccompanyingOnFoot(player.position);
  audio.playChime(620);
  gameStore.getState().chillOnHomeSofa(withMin);
  if (withMin) {
    playNongMinVoice(
      'gf_chat_1.mp3',
      'ได้นั่งพักบนโซฟาดูหนังด้วยกันแบบนี้สบายใจจังเลยเธอ ไม่ต้องรีบออกไปไหนก็ได้นะ',
      true,
      true
    );
  }
});
window.addEventListener('roadtrip:home-bed', () => {
  const withMin =
    girlfriend.state === 'following' ||
    girlfriend.state === 'idle_home' ||
    girlfriend.isAccompanyingOnFoot(player.position);
  audio.playChime(540);
  gameStore.getState().sleepAtHomeBed(withMin);
  if (withMin) {
    const hasDouble = gameStore.getState().homeUpgrades.doubleBed;
    playNongMinVoice(
      'gf_chat_3.mp3',
      hasDouble
        ? 'เตียงคู่ชั้นสองนุ่มมากเลยเธอ ฝันดีนะ พรุ่งนี้เช้าตื่นมาทำกับข้าวแล้วขับรถไปด้วยกันอีกนะ'
        : 'คืนนี้พักผ่อนให้เต็มที่นะเธอ เหนื่อยมาทั้งวันแล้ว ฝันดีนะ',
      true,
      true
    );
  }
});

// Enhanced Whole-Map Visual Systems: Instanced Foliage, Procedural Thai Props, Volumetric Light & GPU Particles!
const worldProps = buildFoliageAndProceduralWorld(materials);
scene.add(worldProps.group);

const volumetric = buildVolumetricEffects(
  openWorld.templePos,
  openWorld.mountainPos,
  openWorld.lighthouseBeaconPos
);
scene.add(volumetric.group);

const particles = new WorldParticles(
  scene,
  openWorld.templePos.clone().add(new THREE.Vector3(-4.5, 0.4, 0)),
  getRoadCenterX(1450) + 28
);
const weatherSystem = new WeatherSystem(scene);
const scenicStars = new ScenicStarManager(scene, gameStore.getState().collectedStars);
const speedTraps = new SpeedTrapManager(scene);
const scenicWonders = buildScenicWonders(openWorld.hotspots);
scene.add(scenicWonders.group);
const landmarkMasterpieces = buildLandmarkMasterpieces(materials, openWorld.colliders, openWorld.hotspots);
scene.add(landmarkMasterpieces.group);
const ghostManager = new ThaiGhostManager(scene);
const policeSystem = new ThaiPoliceSystem(scene, openWorld.hotspots);
const grandWorld2 = new GrandWorld2(scene, openWorld.hotspots);

// Lifelike Girlfriend ("น้องมิน") Real Thai Voice Reaction Engine (never overlaps, respects mute!)
let gfVoiceAudio: HTMLAudioElement | null = null;
let gfVoiceCooldown = 0;
let gfChatTimer = 24.0;
let gfChatIdx = 0;
let lastCrashRef: unknown = null;
let gfNightSpoken = false;
let gfRainSpoken = false;
let gfSnowSpoken = false;
let gfScenicSpoken = false;
let gfPoliceDutySpoken = false;

const GF_RANDOM_CHATS: Array<[string, string]> = [
  ['gf_chat_1.mp3', 'นี่เธอ อากาศดีจังเลยเนอะ ขับรถเที่ยวกับเธอแบบนี้มีความสุขที่สุดเลย'],
  ['gf_chat_2.mp3', 'หิวแล้วอะเธอ แวะซื้อของกินข้างทางหรือย่างหมูกระทะกันดีน้า'],
  ['gf_chat_3.mp3', 'เธอว่าเย็นนี้เราไปดูพระอาทิตย์ตกที่ทะเลกันดีไหม เค้าอยากถ่ายรูปคู่ด้วย'],
  ['gf_chat_4.mp3', 'เพลงนี้เพราะจังเลยเธอ เปิดดังๆ อีกนิดได้ไหม กำลังเพลินเลย'],
];

const playNongMinVoice = (mp3File: string, lineText: string, force = false, allowOnFoot = false) => {
  if (!allowOnFoot && !girlfriend.isSeatedInCar()) return;
  if (!force && gfVoiceCooldown > 0) return;
  gfVoiceCooldown = force ? 3.2 : 10.5;
  gameStore.getState().showToast(`น้องมิน: "${lineText}"`, allowOnFoot ? 'ถ่ายรูปคู่ที่แลนด์มาร์ค' : 'แฟนสาวนั่งอยู่ข้างคนขับ');
  if (gameStore.getState().settings.muted) return;
  try {
    if (gfVoiceAudio) {
      gfVoiceAudio.pause();
      gfVoiceAudio.currentTime = 0;
    }
    gfVoiceAudio = new Audio(assetUrl(`/audio/story/${mp3File}`));
    gfVoiceAudio.volume = Math.min(1, gameStore.getState().settings.masterVolume * 0.95);
    gfVoiceAudio.play().catch(() => {});
  } catch {
    // ignore autoplay errors
  }
};

// Cinematic Landmark Check-In Photo Cutscene State (Solo, Couple with Nong Min, Friends, OR Local Landmark NPC!)
interface LandmarkPhotoCutscene {
  active: boolean;
  timer: number;
  snapped: boolean;
  withGf: boolean;
  withBas: boolean;
  withMay: boolean;
  localNpc: (typeof npcManager.pedestrians)[number] | null;
  localNpcOrigPos: THREE.Vector3;
  title: string;
  camPos: THREE.Vector3;
  lookAt: THREE.Vector3;
  playerPosePos: THREE.Vector3;
  gfPosePos: THREE.Vector3;
  basPosePos: THREE.Vector3;
  mayPosePos: THREE.Vector3;
  npcPosePos: THREE.Vector3;
  playerYaw: number;
  companionYaw: number;
  capturedPhoto: { id: number; dataUrl: string; zone: string; timeText: string } | null;
}
const landmarkPhoto: LandmarkPhotoCutscene = {
  active: false,
  timer: 0,
  snapped: false,
  withGf: false,
  withBas: false,
  withMay: false,
  localNpc: null,
  localNpcOrigPos: new THREE.Vector3(),
  title: '',
  camPos: new THREE.Vector3(),
  lookAt: new THREE.Vector3(),
  playerPosePos: new THREE.Vector3(),
  gfPosePos: new THREE.Vector3(),
  basPosePos: new THREE.Vector3(),
  mayPosePos: new THREE.Vector3(),
  npcPosePos: new THREE.Vector3(),
  playerYaw: 0,
  companionYaw: 0,
  capturedPhoto: null,
};

window.addEventListener('roadtrip:landmark-checkin', (ev) => {
  const detail = (ev as CustomEvent<{ landmarkId: string; title: string; pos: { x: number; y: number; z: number } }>).detail;
  if (!detail || landmarkPhoto.active) return;

  const withGf = girlfriend.isAccompanyingOnFoot(player.position);
  const withBas = friendBas.isAccompanyingOnFoot(player.position);
  const withMay = friendMay.isAccompanyingOnFoot(player.position);

  const pPos = player.position.clone();
  const lmPos = new THREE.Vector3(detail.pos.x, detail.pos.y, detail.pos.z);

  // Also check if a friendly local Landmark NPC (e.g., ลุงต่าย / หมอก / ก้อย / ป้าแดง) is standing nearby to join the photo!
  let localNpc: (typeof npcManager.pedestrians)[number] | null = null;
  let bestNpcDist = 16;
  for (const npc of npcManager.pedestrians) {
    const nd = Math.hypot(npc.currentPos.x - lmPos.x, npc.currentPos.z - lmPos.z);
    if (nd < bestNpcDist) {
      bestNpcDist = nd;
      localNpc = npc;
    }
  }

  // Direction from player toward the landmark centerpiece so the landmark stands proudly BEHIND everyone!
  const toLm = new THREE.Vector3(lmPos.x - pPos.x, 0, lmPos.z - pPos.z);
  if (toLm.lengthSq() < 0.36) {
    // Player is standing right on top of marker -> look from highway side toward landmark
    const roadX = getRoadCenterX(lmPos.z);
    toLm.set(lmPos.x - roadX, 0, 0.35);
    if (toLm.lengthSq() < 0.25) toLm.set(1, 0, 0);
  }
  toLm.normalize();
  const camDir = toLm.clone().negate(); // points from landmark -> characters -> camera
  const rightVec = new THREE.Vector3(-camDir.z, 0, camDir.x).normalize();

  // Stage everyone cleanly 2.1m in front of the landmark marker (never clipping into signs/statues!)
  const stageCenter = lmPos.clone().addScaledVector(camDir, 2.15);
  const groundAt = (v: THREE.Vector3) => {
    v.y = Math.max(0, getTerrainHeight(v.x, v.z));
    return v;
  };

  // Build ordered symmetrical lineup: [Bas] [Player] [Nong Min] [May] [Local NPC]
  const slots: Array<'bas' | 'player' | 'gf' | 'may' | 'npc'> = [];
  if (withBas) slots.push('bas');
  slots.push('player');
  if (withGf) slots.push('gf');
  if (withMay) slots.push('may');
  if (localNpc) slots.push('npc');

  const count = slots.length;
  const spacing = count >= 4 ? 0.72 : 0.78;
  const slotPos = (idx: number) => {
    const offset = (idx - (count - 1) / 2) * spacing;
    // Gentle flattering portrait arc so outer companions angle softly toward center!
    const arcFwd = Math.abs(offset) * 0.14;
    return groundAt(
      stageCenter.clone().addScaledVector(rightVec, offset).addScaledVector(camDir, arcFwd)
    );
  };

  const center = new THREE.Vector3();
  slots.forEach((who, idx) => {
    const pos = slotPos(idx);
    center.add(pos);
    if (who === 'player') landmarkPhoto.playerPosePos.copy(pos);
    else if (who === 'gf') landmarkPhoto.gfPosePos.copy(pos);
    else if (who === 'bas') landmarkPhoto.basPosePos.copy(pos);
    else if (who === 'may') landmarkPhoto.mayPosePos.copy(pos);
    else if (who === 'npc') landmarkPhoto.npcPosePos.copy(pos);
  });
  center.divideScalar(count);

  // Flattering telephoto portrait framing showing full bodies + faces + towering landmark behind!
  const camDist = 2.95 + count * 0.44;
  const camP = center.clone().addScaledVector(camDir, camDist);
  camP.y = Math.max(center.y + 1.38, getTerrainHeight(camP.x, camP.z) + 1.32);

  landmarkPhoto.active = true;
  landmarkPhoto.timer = 0;
  landmarkPhoto.snapped = false;
  landmarkPhoto.capturedPhoto = null;
  landmarkPhoto.withGf = withGf;
  landmarkPhoto.withBas = withBas;
  landmarkPhoto.withMay = withMay;
  landmarkPhoto.localNpc = localNpc;
  if (localNpc) landmarkPhoto.localNpcOrigPos.copy(localNpc.currentPos);
  landmarkPhoto.title = detail.title;
  landmarkPhoto.camPos.copy(camP);
  landmarkPhoto.lookAt.set(center.x, center.y + 1.20, center.z);
  // CRITICAL ORIENTATION FIX:
  // traveler_rigged.glb (Player & Local NPCs) face -Z -> need atan2(-camDir.x, -camDir.z)!
  // Procedural Companions (Nong Min, Bas, May) face +Z -> need atan2(camDir.x, camDir.z)!
  landmarkPhoto.playerYaw = Math.atan2(-camDir.x, -camDir.z);
  landmarkPhoto.companionYaw = Math.atan2(camDir.x, camDir.z);

  input.exitPointerLock();
  gameStore.getState().setInteractionPrompt(null);
});

const grandWorld2Callbacks: GrandWorld2Callbacks = {
  onTollPass: (usedEasyPass) => {
    audio.playChime(usedEasyPass ? 880 : 620);
    if (usedEasyPass) {
      gameStore.getState().showToast('Easy Pass ผ่านด่านอัตโนมัติ!', 'ไม้กั้นเปิดรับแล้ว เดินทางราบรื่น!');
    } else {
      gameStore.getState().payTollFee(30);
    }
  },
  onRaceUpdate: (rs) => {
    gameStore.getState().setRaceState(rs);
  },
  onRaceFinish: (won, timeSec) => {
    if (won) {
      audio.playReward();
      gameStore.getState().grantBonus(1200, '', '');
      gameStore.getState().addXp(180);
      gameStore.getState().showBanner(
        'เจ้าถนนดอยผาสน · ชนะเลิศ!',
        `+฿1,200 (${timeSec.toFixed(1)} วินาที)`,
        'คุณแซงคู่แข่งขึ้นยอดดอยผาสนสำเร็จ! (+180 XP)'
      );
    } else {
      gameStore.getState().showBanner(
        'แพ้การดวลขึ้นดอยผาสน',
        `เวลา ${timeSec.toFixed(1)} วินาที`,
        'ลองอัปเกรดเทอร์โบหรือกด NOS [B] แล้วมาแก้มือใหม่!'
      );
    }
  },
};

const policeCallbacks: PoliceCallbacks = {
  onInspectionStart: (label) => {
    const hasFlour = !!gameStore.getState().deliveryJob?.isContraband;
    gameStore.getState().setDialogue({
      name: 'ร.ต.อ. สมชาย · ตำรวจทางหลวง',
      role: label,
      speakerId: 'police',
      audioUrl: hasFlour ? '/audio/story/npc_police_flour.mp3' : '/audio/story/npc_police_check.mp3',
      text: hasFlour
        ? 'สวัสดีครับ ขอเปิดดูท้ายรถหน่อยนะครับ... เอ๊ะ?! กระสอบแป้งสาลีพวกนี้ไม่มีใบเสียภาษีนิครับ!!'
        : 'สวัสดีครับ ขอตรวจสอบใบขับขี่และตรวจสภาพรถสักครู่นะครับ... (กำลังตรวจเช็ก)',
    });
  },
  onInspectionPass: (label) => {
    const st = gameStore.getState();
    if (st.deliveryJob?.isContraband) {
      // Police discover & confiscate the Untaxed Wheat Flour -> FAIL mission + trigger immediate Police Chase!
      st.confiscateContrabandJob();
      st.setDialogue(null);
      policeSystem.startChase(
        vehicle.root.position,
        'ตำรวจตรวจพบและยึดแป้งสาลีไม่เสียภาษีท้ายรถ! รีบขับหนีเดี๋ยวนี้!',
        policeCallbacks
      );
      return;
    }
    if (st.alcoholLevel >= 25) {
      // Police smell alcohol -> trigger Breathalyzer Mini-Game!
      st.setDialogue({
        name: 'ร.ต.อ. สมชาย · ตำรวจทางหลวง',
        role: `${label} · ตรวจวัดแอลกอฮอล์`,
        speakerId: 'police',
        text: `เดี๋ยวก่อนครับ! กลิ่นแอลกอฮอล์แรงมาก (${Math.round(st.alcoholLevel)}%) ขอให้เป่าเครื่องวัดแอลกอฮอล์เดี๋ยวนี้ครับ!`,
      });
      st.openModal('breathalyzer');
      return;
    }
    audio.playReward();
    st.setDialogue({
      name: 'ร.ต.อ. สมชาย · ตำรวจทางหลวง',
      role: `${label} · ผ่านการตรวจ`,
      text: 'เอกสารครบถ้วน รถเรียบร้อยดีมากครับ! ขอบคุณที่ให้ความร่วมมือ เดินทางปลอดภัยนะครับ เชิญผ่านได้เลยครับ!',
    });
    st.grantBonus(100, 'ผ่านด่านตรวจเรียบร้อย (+฿100)', 'พลเมืองดีมีวินัยจราจร · +40 XP');
    st.addXp(40);
    window.setTimeout(() => {
      if (gameStore.getState().activeDialogue?.name.includes('ตำรวจทางหลวง')) {
        gameStore.getState().setDialogue(null);
      }
    }, 3400);
  },
  onChaseStart: (reason) => {
    audio.playPoliceRadioChatter();
    playNongMinVoice('gf_police.mp3', 'เฮ้ย! ด่านตำรวจนะเธอ จะหนีจริงเหรอ ระวังโดนจับนะ!', true);
    gameStore.getState().setDialogue(null);
    gameStore.getState().showBanner(
      'ตำรวจทางหลวงไล่ล่า!!',
      'ไซเรนดังสนั่น!',
      `${reason} · เร่งหนีให้พ้นระยะไล่ล่า!`
    );
  },
  onChaseEscaped: () => {
    audio.playStarCollect();
    gameStore.getState().showBanner(
      'สลัดตำรวจหลุดแล้ว!',
      'หนีพ้นการไล่ล่า!',
      'คุณขับรถหนีพ้นสายตาตำรวจทางหลวงแล้ว · ต่อไปขับระวังด่านด้วยนะ!'
    );
  },
  onChaseCaught: (reason) => {
    gameStore.getState().issuePoliceFine(200, `โดนตำรวจทางหลวงสกัดจับ (${reason}) · ชำระค่าปรับ ฿200`);
  },
  onAlertUpdate: (alert) => {
    const cur = gameStore.getState().policeAlert;
    const changed =
      (!!cur !== !!alert) ||
      (cur &&
        alert &&
        (cur.mode !== alert.mode ||
          cur.distanceM !== alert.distanceM ||
          cur.escapePct !== alert.escapePct));
    if (changed) gameStore.getState().setPoliceAlert(alert);
  },
  onSuspectRam: (hpLeft, hitStrength) => {
    audio.playCrash(hitStrength);
    vehicle.triggerJumpscareShake();
    gameStore.getState().setPoliceDuty({ suspectHp: hpLeft });
    gameStore
      .getState()
      .showToast(
        hpLeft > 0 ? `ชนสกัดรถคนร้าย! (สภาพรถคนร้ายเหลือ ${hpLeft}%)` : 'ชนเข้าจังๆ!! รถคนร้ายกำลังพลิกคว่ำ!!',
        hpLeft > 0 ? 'ชนซ้ำอีกครั้งให้รถคนร้ายเสียหลักพลิกคว่ำ!' : 'ว.2 ว.8 สกัดจับสำเร็จ!'
      );
  },
  onSuspectFlipped: (suspectName, reward, xpGain) => {
    audio.playStarCollect();
    audio.playPoliceRadioChatter();
    gameStore.getState().completePoliceArrest(reward, xpGain, suspectName);
    gameStore.getState().setNavPin(null);
    gameStore.getState().showBanner(
      'สกัดจับคนร้ายสำเร็จ!!',
      `ชนรถ "${suspectName}" พลิกคว่ำ!`,
      `รับโบนัสตำรวจทางหลวง +฿${reward.toLocaleString()} · +${xpGain} XP!`
    );
  },
  onDutyProgress: (distanceM, hp, flipped) => {
    const cur = gameStore.getState().policeDuty;
    if (cur.distanceM !== distanceM || cur.suspectHp !== hp || cur.suspectFlipped !== flipped) {
      gameStore.getState().setPoliceDuty({ distanceM, suspectHp: hp, suspectFlipped: flipped });
    }
    const sp = policeSystem.getSuspectPosition();
    if (sp && cur.missionActive) {
      gameStore.getState().setNavPin({ label: `คนร้าย: ${cur.suspectName}`, x: sp.x, z: sp.z });
    }
  },
};

const ghostCallbacks: GhostCallbacks = {
  onStartEvent: (kind) => {
    const s = gameStore.getState();
    playNongMinVoice('gf_ghost.mp3', 'กรี๊ด! เธอ!! เมื่อกี้เห็นไหม ผีข้างทางอะ น่ากลัวจังเลย รีบขับหนีไปเร็วๆ สิ!', true);
    if (kind === 'backseat') {
      audio.playGhostWhisper();
      s.showToast('ขนลุกซู่... เหมือนมีคนนั่งอยู่เบาะหลัง!', 'ลองมองกระจกหลัง หรือหันหลังไปดู · กด [H] บีบแตรไล่!');
    } else if (kind === 'windshield') {
      audio.playGhostSting();
      s.showToast('เฮ้ย!! มีคนคลานโผล่หัวขึ้นตรงกระจกหน้า!!', 'รีบกด [K] เปิดที่ปัดน้ำฝน หรือ [H] บีบแตรไล่!');
    } else if (kind === 'tani') {
      audio.playTaniRustle();
      s.showToast('ข้างทางตรงดงกล้วย... ผีตานีชุดเขียวกำลังจ้องมอง!', 'รีบขับผ่านหรือกด [H] บีบแตรขอทาง!');
    } else if (kind === 'preta') {
      audio.playPretaWhistle();
      s.showToast('วี๊ดดด... ผีเปรตตัวสูงเสียดฟ้าอยู่ริมถนน!!', 'เงยหน้ามองยอดต้นไม้ข้างทาง · กด [H] บีบแตรไล่!');
    } else if (kind === 'krasue') {
      audio.playKrasuePulse();
      s.showToast('แสงแดง-เขียวลอยข้ามถนน... ผีกระสือ!!', 'ระวังขับชนกระสือ · กด [H] บีบแตรไล่ได้เลย!');
    } else if (kind === 'road') {
      audio.playGhostWhisper();
      s.showToast('ข้างหน้ากลางถนนเปลี่ยว... ใครยืนชุดขาวอยู่?!', 'ระวังข้างหน้า! กด [H] บีบแตรไล่ได้เลย');
    }
  },
  onBanish: (kind, method) => {
    audio.playStarCollect();
    const msg =
      method === 'wiper'
        ? 'ปัดผีตกจากกระจกหน้าไปแล้ว!'
        : kind === 'backseat'
        ? 'บีบแตรไล่ผีเบาะหลังหายวับ!'
        : 'บีบแตรไล่ผีกลางทางหายไปแล้ว!';
    gameStore.getState().grantBonus(150, msg, 'ใจแข็งมาก! รับโบนัสความกล้า +฿150 · +50 XP');
    gameStore.getState().addXp(50);
  },
  onJumpscare: (kind) => {
    audio.playJumpscareScream();
    hud.triggerJumpscare();
    vehicle.triggerJumpscareShake();
    const line =
      kind === 'windshield'
        ? 'ผีผมยาวพุ่งใส่กระจกเต็มหน้า!!'
        : kind === 'backseat'
        ? 'ผีเบาะหลังโผล่ข้างหู!!'
        : 'ขับทะลุร่างผีชุดขาวกลางถนน!!';
    gameStore.getState().showToast(line, 'คราวหน้ารีบกด [K] ปัดน้ำฝน หรือ [H] บีบแตรไล่ให้ทัน!');
  },
};

const allColliders: THREE.Box3[] = [
  ...starterHome.colliders,
  ...cityZone.colliders,
  ...openWorld.colliders,
  ...worldProps.colliders,
];

// 3. Living World NPCs + Vehicles + Player + Portable Camping System
const npcManager = new NPCManager(scene);
const vehicle = new VehicleController(scene);
const player = new PlayerController(scene, starterHome.spawnPoint);
const consumeAnim = new ConsumeAnimator3D(camera, scene, audio);
const girlfriend = new GirlfriendCompanion(scene);
const friendBas = new FriendCompanion(scene, 'bas');
const friendMay = new FriendCompanion(scene, 'may');
const allFriends = [friendBas, friendMay];
const petCompanion = new PetCompanion(scene);
petCompanion.setPetType(gameStore.getState().petType);
let friendBanterTimer = 38.0;
const camp = new CampSystem(scene);

// Subscribe to live 360° vehicle customization, 3D interior cockpit upgrades, outfits, pets & Thai license plate changes
let lastCustomRef = gameStore.getState().custom;
let lastInteriorRef = gameStore.getState().interiorCustom;
let lastOrnRef = gameStore.getState().dashboardOrnament;
let lastPlateRef = gameStore.getState().licensePlate;
let lastPetRef = gameStore.getState().petType;
let lastPlayerOutfitRef = gameStore.getState().playerOutfit;
let lastMinOutfitRef = gameStore.getState().minOutfit;
const applyInitialOutfits = () => {
  const po = OUTFIT_CATALOG.find((o) => o.id === gameStore.getState().playerOutfit);
  if (po) player.applyOutfit(po.playerJacket, po.playerPants);
  const mo = OUTFIT_CATALOG.find((o) => o.id === gameStore.getState().minOutfit);
  if (mo) applyGirlfriendOutfitColors(mo.minCardigan, mo.minDenim);
};
applyInitialOutfits();
gameStore.subscribe((s) => {
  if (s.custom !== lastCustomRef) {
    lastCustomRef = s.custom;
    vehicle.applyCustomization(s.custom, s.selectedVehicleId);
  }
  if (s.interiorCustom !== lastInteriorRef || s.dashboardOrnament !== lastOrnRef) {
    lastInteriorRef = s.interiorCustom;
    lastOrnRef = s.dashboardOrnament;
    vehicle.applyInteriorCustomization();
  }
  if (s.licensePlate !== lastPlateRef) {
    lastPlateRef = s.licensePlate;
    vehicle.updateLicensePlate(s.licensePlate);
  }
  if (s.petType !== lastPetRef) {
    lastPetRef = s.petType;
    petCompanion.setPetType(s.petType);
  }
  if (s.playerOutfit !== lastPlayerOutfitRef) {
    lastPlayerOutfitRef = s.playerOutfit;
    const po = OUTFIT_CATALOG.find((o) => o.id === s.playerOutfit);
    if (po) player.applyOutfit(po.playerJacket, po.playerPants);
  }
  if (s.minOutfit !== lastMinOutfitRef) {
    lastMinOutfitRef = s.minOutfit;
    const mo = OUTFIT_CATALOG.find((o) => o.id === s.minOutfit);
    if (mo) applyGirlfriendOutfitColors(mo.minCardigan, mo.minDenim);
  }
});

// 3D GPS Waypoint Beacon + Glowing Ground Ring so destinations are unmistakable!
const waypointBeacon = new THREE.Group();
const beaconBeam = new THREE.Mesh(
  new THREE.CylinderGeometry(0.45, 0.45, 38, 12, 1, true),
  new THREE.MeshBasicMaterial({
    color: 0x3ba6cc,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
beaconBeam.position.y = 19;
const beaconRing = new THREE.Mesh(
  new THREE.RingGeometry(2.6, 3.6, 28),
  new THREE.MeshBasicMaterial({
    color: 0xf4d37e,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
beaconRing.rotation.x = -Math.PI / 2;
beaconRing.position.y = 0.25;
waypointBeacon.add(beaconBeam, beaconRing);
waypointBeacon.visible = false;
scene.add(waypointBeacon);

const VEHICLE_ORDER: VehicleId[] = ['pickup', 'tuktuk', 'campervan', 'sedan', 'van', 'moto'];

function switchVehicle(nextId: VehicleId, notify = true): void {
  const s = gameStore.getState();
  const ok = s.gameMode === 'title' ? (s.setSelectedVehicle(nextId), true) : s.buyOrSelectVehicle(nextId);
  if (!ok) return;
  vehicle.loadVehicle(nextId);
  if (notify) {
    const spec = VEHICLE_CATALOG[nextId];
    gameStore.getState().showToast(`เปลี่ยนรถเป็น ${spec.name}`, spec.subtitle);
  }
}

// 4. Handcrafted Road-Trip HUD + Shop + Inventory + 360° Garage + Live 3D Cockpit Phone GPS
const hud = new GameHUD(
  hudRoot,
  () => {
    audio.unlock();
    audio.playChime(520);
    gameStore.getState().setGameMode('playing');
    input.requestPointerLock();
    gameStore
      .getState()
      .showToast('วันหยุดยาวเริ่มขึ้นแล้ว', 'แพ็คของ 4 ชิ้น หรือกด [U] แต่งรถ · กด [C] ดูมุมพวงมาลัย + จอมือถือ GPS');
  },
  () => {
    const s = gameStore.getState();
    if (s.gameMode === 'playing' && s.controlMode === 'foot' && s.activeModal === 'none') {
      input.requestPointerLock();
    }
  },
  (vid) => {
    switchVehicle(vid, false);
  },
  () => {
    vehicle.markCockpitGpsDirty();
  },
  (carIdx) => {
    npcManager.calmCar(carIdx);
  },
  () => {
    vehicle.unstuckToRoad();
    gameStore.getState().showToast('ดึงรถกลับมาวางกลางถนนแล้ว', 'ขับเดินทางต่อได้เลย!');
  }
);
vehicle.setCockpitGpsCanvas(hud.getCockpitGpsCanvas());
const touchControls = new TouchControls(hudRoot, input);

const handleToggleRadio = () => {
  const on = audio.toggleRadio();
  const st = AudioEngine.RADIO_STATIONS[audio.radioStationIdx];
  gameStore
    .getState()
    .showToast(
      on ? `เปิดเพลงในรถ: ${st.name} (${st.freq})` : 'ปิดเพลงวิทยุในรถแล้ว',
      on ? 'กด [J] หรือปุ่มเปลี่ยนคลื่นเพื่อสลับเพลง' : ''
    );
};

const handleNextRadio = () => {
  const stName = audio.nextRadioStation();
  const st = AudioEngine.RADIO_STATIONS[audio.radioStationIdx];
  gameStore.getState().showToast(`เปลี่ยนคลื่นวิทยุ: ${stName}`, st.freq);
};

const handleToggleCruise = () => {
  const on = vehicle.toggleCruise();
  const kmh = Math.round(vehicle.cruiseTargetMs * 3.6);
  gameStore
    .getState()
    .showToast(
      on ? `เปิดล็อกความเร็ว: ${kmh} กม./ชม.` : 'ปิดล็อกความเร็ว (Cruise Control)',
      on ? 'ชมวิวและฟังเพลงสบาย ๆ · กดเบรกหรือ [G] เพื่อปลด' : ''
    );
};

const handleToggleHazard = () => {
  const on = vehicle.toggleHazard();
  gameStore.getState().showToast(on ? 'เปิดไฟผ่าหมาก / ไฟฉุกเฉิน [X]' : 'ปิดไฟฉุกเฉินแล้ว');
};

hud.setRadioCallbacks(handleToggleRadio, handleNextRadio);
hud.setCampGrillCallbacks(
  (active, rawHex, sideA, sideB) => camp.setGrillingVisual(active, rawHex, sideA, sideB),
  () => audio.playSizzle(),
  () => audio.playGuitarStrum(),
  () => camp.triggerFlipMeat(),
  () => camp.triggerSeasoning()
);
hud.setDriveAssistCallbacks(handleToggleCruise, handleToggleHazard, () => audio.playStarCollect());
hud.setTestJumpscareCallback(() => {
  audio.playJumpscareScream();
  hud.triggerJumpscare();
  vehicle.triggerJumpscareShake();
});
hud.setPoliceAndWashCallbacks(
  () => {
    const chased = policeSystem.triggerHitAndRunRoll(vehicle.root.position, policeCallbacks);
    if (!chased) {
      gameStore
        .getState()
        .showToast('คุณรีบขับหนีออกมาได้หวุดหวิด!', 'รอบนี้ไม่มีคนแจ้ง 191... รอดตัวไป (โอกาส 50%)');
    }
  },
  (delta) => vehicle.shiftGear(delta, audio),
  () => audio.playCarWashSpray(),
  () => audio.playSpongeScrub(),
  () => {
    vehicle.triggerCarWashEffect();
    audio.playReward();
  },
  (active, stage, pct, spraying) => {
    vehicle.setLiveCarWashState(active, stage, pct, spraying);
  }
);
const handleCallGirlfriend = () => {
  if (girlfriend.isSeatedInCar()) {
    gameStore.getState().setDialogue({
      name: 'น้องมิน (แฟนสาว)',
      role: 'นั่งข้างคนขับ · ยิ้มหวาน',
      speakerId: 'min',
      audioUrl: '/audio/story/gf_in_car.mp3',
      text: 'มินนั่งอยู่ข้างๆ เธอแล้วนี่ไงคะ ขับรถชมวิวกันต่อเลยน้า!',
    });
    return;
  }
  girlfriend.callToBoardCar(vehicle.root.position);
  gameStore.getState().setDialogue({
    name: 'น้องมิน (แฟนสาว)',
    role: 'กำลังเดินมาขึ้นรถ...',
    speakerId: 'min',
    audioUrl: '/audio/story/gf_invite.mp3',
    text: 'ไปสิคะ! รออยู่ตั้งนานแล้ว อยากไปเที่ยวขึ้นดอยชมทะเลกับเธอจะแย่ เดี๋ยวเดินตามไปขึ้นรถเลยนะ!',
  });
  gameStore.getState().showToast('ชวนน้องมินขึ้นรถแล้ว!', 'น้องมินกำลังเดินมาขึ้นเบาะข้างคนขับ');
};

const handleKissGirlfriend = () => {
  if (!girlfriend.isSeatedInCar()) {
    gameStore.getState().showToast('น้องมินยังไม่ได้ขึ้นรถ', 'กด "เรียกแฟนขึ้นรถ" ก่อนนะ');
    return;
  }
  if (vehicle.triggerGirlfriendKiss()) {
    audio.playChime(920);
    gameStore.setState((st) => ({ energy: Math.min(100, st.energy + 15) }));
    playNongMinVoice('gf_kiss.mp3', 'จุ๊บ~ ตั้งใจขับรถด้วยนะคนเก่ง (+15% พลังใจ)', true);
  }
};

const handleStartPoliceDuty = () => {
  const st = gameStore.getState();
  const prevVeh = st.policeDuty.onDuty
    ? st.policeDuty.previousVehicleId
    : st.selectedVehicleId === 'police_pickup'
    ? 'pickup'
    : st.selectedVehicleId;

  // Switch cleanly into the Exclusive Royal Thai Highway Police Pickup Truck (191)!
  if (st.selectedVehicleId !== 'police_pickup') {
    st.setSelectedVehicle('police_pickup');
  }
  if (st.controlMode !== 'driving') {
    st.setControlMode('driving');
    input.exitPointerLock();
  }
  const def = policeSystem.startDutyMission(st.policeDuty.missionIndex, vehicle.root.position);
  st.setPoliceDuty({
    enlisted: true,
    onDuty: true,
    sirenOn: true,
    missionActive: true,
    suspectName: def.suspectName,
    suspectVehicle: def.suspectVehicle,
    suspectHp: 100,
    suspectFlipped: false,
    distanceM: 55,
    reward: def.reward,
    previousVehicleId: prevVeh,
  });
  const sp = policeSystem.getSuspectPosition();
  if (sp) {
    st.setNavPin({ label: `คนร้าย: ${def.suspectName}`, x: sp.x, z: sp.z });
  }
  audio.playPoliceRadioChatter();
  st.showBanner(
    'เข้าเวรตำรวจทางหลวง 104!',
    `ไล่ล่า: ${def.suspectName}`,
    `ขับรถกระบะตำรวจ 191 ตามให้ทันแล้วชนรถคนร้ายให้คว่ำ! รับ +฿${def.reward.toLocaleString()}`
  );
};

const handleExitPoliceDuty = () => {
  const st = gameStore.getState();
  policeSystem.stopDutyMission();
  const restoreVeh = st.policeDuty.previousVehicleId || 'pickup';
  st.setPoliceDuty({
    onDuty: false,
    sirenOn: false,
    missionActive: false,
    suspectFlipped: false,
  });
  st.setNavPin(null);
  if (st.selectedVehicleId === 'police_pickup') {
    st.setSelectedVehicle(restoreVeh);
  }
  st.showToast('ออกเวรตำรวจทางหลวงแล้ว', 'กลับมาขับรถส่วนตัวของคุณเรียบร้อยครับ');
};

window.addEventListener('roadtrip:police-duty-start', () => {
  handleStartPoliceDuty();
});

window.addEventListener('roadtrip:call-friends', () => {
  const alreadyAllIn = friendBas.isSeatedInCar() && friendMay.isSeatedInCar();
  if (alreadyAllIn) {
    gameStore.getState().setDialogue({
      name: 'ไอ้บาส & พี่เมย์',
      role: 'นั่งอยู่เบาะหลัง · พร้อมลุย!',
      speakerId: 'bas',
      audioUrl: '/audio/story/friend_bas_chat.mp3',
      text: 'พวกกูนั่งอยู่เบาะหลังครบแล้วเพื่อน! เปิดเพลงแล้วซิ่งขึ้นดอยกันเลย!',
    });
    return;
  }
  friendBas.callToBoardCar(vehicle.root.position);
  friendMay.callToBoardCar(vehicle.root.position);
  gameStore.getState().setDialogue({
    name: 'ไอ้บาส & พี่เมย์',
    role: 'กำลังเดินมาขึ้นเบาะหลัง...',
    speakerId: 'bas',
    audioUrl: '/audio/story/friend_bas_join.mp3',
    text: 'เย้! ไปเที่ยวด้วยกันเลยเพื่อน เดี๋ยวไอ้บาสกับพี่เมย์เดินตามขึ้นเบาะหลังรถเลยนะ!',
  });
  gameStore.getState().showToast('ชวนไอ้บาส & พี่เมย์ขึ้นรถแล้ว!', 'เพื่อนกำลังเดินมาขึ้นนั่งเบาะหลังรถ');
});

hud.setGrand2Callbacks(
  () => audio.playRepairWrench(),
  () => audio.playHornByType(gameStore.getState().hornType),
  (x, z, label) => {
    vehicle.teleportTo(x, z);
    player.setPosition(new THREE.Vector3(x - 3, 0, z), vehicle.root.position);
    gameStore.getState().showToast(`วาร์ปมาถึง ${label} แล้ว!`, 'ยินดีต้อนรับกลับบ้านพักส่วนตัวครับ');
  },
  (filter) => {
    const rawUrl = gameRenderer.captureSnapshotDataUrl();
    const img = new Image();
    img.onload = () => {
      const pc = document.createElement('canvas');
      pc.width = 960;
      pc.height = 640;
      const ctx = pc.getContext('2d')!;
      ctx.fillStyle = '#faf6ee';
      ctx.fillRect(0, 0, pc.width, pc.height);
      ctx.save();
      ctx.filter =
        filter === 'film'
          ? 'contrast(1.08) saturate(1.22) sepia(0.16)'
          : filter === 'vintage'
          ? 'contrast(0.95) sepia(0.45) hue-rotate(-8deg)'
          : filter === 'bw'
          ? 'grayscale(1) contrast(1.18)'
          : 'none';
      ctx.drawImage(img, 28, 28, 904, 512);
      ctx.restore();
      const st = gameStore.getState();
      ctx.fillStyle = '#1e563b';
      ctx.font = '700 28px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(`ชีวิตทางไกล · ${st.zoneName}`, 34, 586);
      ctx.fillStyle = '#6c7278';
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(`HIGHWAY 104 · PLATE ${st.licensePlate.text} ${st.licensePlate.province}`, 34, 616);
      const outUrl = pc.toDataURL('image/png');
      st.addPhoto(outUrl, st.zoneName, 'POSTCARD');
      hud.flashCamera();
      audio.playChime(820);
      const a = document.createElement('a');
      a.href = outUrl;
      a.download = `roadtrip-thai-${Date.now()}.png`;
      a.click();
      st.showToast('บันทึกโปสการ์ด PNG ลงเครื่องแล้ว!', 'เก็บเข้าอัลบั้มภาพ [I] ให้ด้วยครับ');
    };
    img.src = rawUrl;
  },
  handleCallGirlfriend,
  handleStartPoliceDuty,
  handleExitPoliceDuty,
  handleKissGirlfriend
);
touchControls.setRadioCallbacks(
  handleToggleRadio,
  handleNextRadio,
  (held) => {
    vehicle.nosHeldTouch = held;
  },
  handleCallGirlfriend,
  handleStartPoliceDuty,
  handleKissGirlfriend
);

// Rising 3D Golden Thai Sky Lanterns (released from Temple courtyard!)
const skyLanterns: Array<{ mesh: THREE.Mesh; speed: number; driftX: number; life: number }> = [];
let lastLanternPulse = gameStore.getState().skyLanternPulse;
const lanternGeo = new THREE.CylinderGeometry(0.28, 0.2, 0.56, 8);
const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffd06e });

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

// Subtle pointer hover cursor on 3D In-Car Radio Touchscreen & Phone Mount so clicking feels tactile!
canvas.addEventListener('pointermove', (e) => {
  const s = gameStore.getState();
  if (s.gameMode !== 'playing' || s.controlMode !== 'driving' || s.cameraMode !== 'hood' || s.activeModal !== 'none') {
    canvas.style.cursor = '';
    return;
  }
  const rect = canvas.getBoundingClientRect();
  pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointerNdc, camera);
  const radioMesh = vehicle.getCockpitRadioMesh();
  const phoneMesh = vehicle.getCockpitPhoneMesh();
  const gfRoot = vehicle.getCockpitGirlfriendRoot();
  const hitRadio = radioMesh && raycaster.intersectObject(radioMesh, false).length > 0;
  const hitPhone = phoneMesh && raycaster.intersectObject(phoneMesh, false).length > 0;
  const hitGf = gfRoot && raycaster.intersectObject(gfRoot, true).length > 0;
  canvas.style.cursor = hitRadio || hitPhone || hitGf ? 'pointer' : '';
});

canvas.addEventListener('click', (e) => {
  const s = gameStore.getState();
  if (input.lastClickWasDrag) {
    input.lastClickWasDrag = false;
    return;
  }
  if (s.gameMode === 'playing' && s.controlMode === 'foot' && s.activeModal === 'none') {
    input.requestPointerLock();
    return;
  }
  // Clicking directly on น้องมิน (Kiss Animation!), 3D Mounted Smartphone (GPS), OR Center Console Touchscreen (Radio Music!) in Cockpit View!
  if (s.gameMode === 'playing' && s.controlMode === 'driving' && s.cameraMode === 'hood' && s.activeModal === 'none') {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const gfRoot = vehicle.getCockpitGirlfriendRoot();
    if (gfRoot && raycaster.intersectObject(gfRoot, true).length > 0) {
      handleKissGirlfriend();
      return;
    }

    const radioMesh = vehicle.getCockpitRadioMesh();
    if (radioMesh) {
      const rHits = raycaster.intersectObject(radioMesh, false);
      if (rHits.length > 0) {
        const uv = rHits[0].uv;
        if (uv && uv.x > 0.64) {
          const stName = audio.nextRadioStation();
          s.showToast(`เปลี่ยนคลื่นวิทยุ: ${stName}`);
        } else {
          const on = audio.toggleRadio();
          s.showToast(on ? `เปิดเพลงในรถ: ${AudioEngine.RADIO_STATIONS[audio.radioStationIdx].name}` : 'ปิดเพลงวิทยุในรถแล้ว');
        }
        return;
      }
    }

    const phoneMesh = vehicle.getCockpitPhoneMesh();
    if (phoneMesh && raycaster.intersectObject(phoneMesh, false).length > 0) {
      s.openModal('phone');
    }
  }
});

// 5. Discrete Keyboard Controls
input.onKeyDown((code) => {
  const s = gameStore.getState();
  if (code === 'Escape') {
    if (hud.closePhotoViewerIfOpen()) return;
    if (s.activeModal !== 'none') {
      if (s.activeModal === 'photostudio') s.setPhotoMode(false);
      else s.closeModal();
      return;
    }
    if (s.activeDialogue) {
      s.setDialogue(null);
      return;
    }
  }
  if (s.gameMode !== 'playing') return;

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

  if (code === 'KeyU') {
    if (s.activeModal === 'garage') {
      s.closeModal();
    } else {
      input.exitPointerLock();
      s.openModal('garage');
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

  if (code === 'Space' && s.activeModal === 'cook') {
    hud.triggerFlipIfGrilling();
    return;
  }

  if (code === 'F2') {
    s.toggleCinematicHud();
    return;
  }

  if (code === 'F4') {
    input.exitPointerLock();
    s.setPhotoMode(!s.photoMode);
    return;
  }

  if (code === 'Comma' && s.controlMode === 'driving') {
    s.setTurnSignal('left');
    return;
  }

  if (code === 'Period' && s.controlMode === 'driving') {
    s.setTurnSignal('right');
    return;
  }

  // Ignore movement/action shortcuts while a modal is open
  if (s.activeModal !== 'none') return;

  if (code === 'KeyP') {
    const url = gameRenderer.captureSnapshotDataUrl();
    const h = Math.floor(s.timeHours) % 24;
    const m = Math.floor((s.timeHours - Math.floor(s.timeHours)) * 60);
    const tStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const prevMissions = s.completedMissions.length;
    const savedPhoto = s.addPhoto(url, s.zoneName, tStr);
    hud.flashCamera();
    hud.showPolaroidPreview(savedPhoto);
    audio.playChime(760);
    if (gameStore.getState().completedMissions.length === prevMissions) {
      s.showToast('ถ่ายรูปโพลารอยด์แล้ว!', 'เปิดดูอัลบั้มภาพได้ที่กระเป๋า [I]');
    }
    return;
  }

  if (code === 'KeyB' && s.controlMode === 'foot') {
    if (camp.isPitched) {
      camp.packUp();
      s.setCampPitched(false);
      audio.playChime(440);
      s.showToast('เก็บเต็นท์และดับกองไฟเรียบร้อย');
    } else {
      const inHouse =
        player.position.x >= 14.2 &&
        player.position.x <= 25.4 &&
        player.position.z >= -6.4 &&
        player.position.z <= 2.4;
      if (inHouse) {
        s.showToast('กางเต็นท์ในบ้านไม่ได้', 'เดินออกไปพื้นที่กลางแจ้งแล้วกด [B]');
        return;
      }
      camp.pitchAt(player.position, player.yaw);
      s.setCampPitched(true);
      audio.playChime(620);
      s.showToast('กางเต็นท์และก่อกองไฟแล้ว!', 'เดินเข้าไปกด [E] เพื่อปิ้งย่างหรือเข้านอนข้ามคืน');
    }
    return;
  }

  if (code === 'KeyZ' && s.controlMode === 'driving') {
    const spec = VEHICLE_CATALOG[s.selectedVehicleId];
    if (!spec.canSleepInside) {
      s.showToast('รถรุ่นนี้ไม่มีเตียงในรถ', 'ใช้รถบ้าน/รถตู้ หรือลงรถกด [B] กางเต็นท์นอนได้');
      return;
    }
    if (Math.abs(vehicle.speed) > 1.5) {
      s.showToast('กรุณาจอดรถให้สนิทก่อนนอนพัก');
      return;
    }
    s.sleepRest(spec.name);
    return;
  }

  if (code === 'Tab') {
    s.toggleJournal();
    return;
  }

  if (code === 'KeyV') {
    if (s.controlMode === 'foot') {
      s.toggleFootCameraMode();
      const mode = gameStore.getState().footCameraMode;
      s.showToast(mode === 'third' ? 'มุมมองบุคคลที่ 3 (Third-Person)' : 'มุมมองบุคคลที่ 1 (First-Person)');
    } else {
      s.toggleCarWindow();
    }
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

  if (code === 'KeyH' && s.controlMode === 'driving') {
    if (s.selectedVehicleId === 'police_pickup') {
      s.togglePoliceSiren();
      const on = gameStore.getState().policeDuty.sirenOn;
      audio.playPoliceRadioChatter();
      s.showToast(on ? 'เปิดไซเรนรถตำรวจ 191!' : 'ปิดเสียงไซเรนแล้ว', 'ไฟวับวาบแดง-น้ำเงินบนหลังคาทำงาน');
      return;
    }
    audio.playHornByType(s.hornType);
    if (ghostManager.banish('horn', ghostCallbacks)) {
      return;
    }
    if (grandWorld2.canStartTougeRace(vehicle.root.position)) {
      grandWorld2.startTougeRace();
      s.showBanner('ศึกเจ้าถนนขึ้นดอยผาสน!', '3 - 2 - 1 - GO!', 'เร่งเครื่องแซงคู่แข่งขึ้นถึงจุดชมวิวผาสน รับ +฿1,200!');
      return;
    }
    const reply = npcManager.reactToHorn(vehicle.root.position);
    if (reply) {
      if (reply.isCow) audio.playCowMoo();
      s.showToast(`${reply.who}: "${reply.reply}"`);
    }
    return;
  }

  if (code === 'KeyK' && s.controlMode === 'driving') {
    s.toggleWipers();
    if (gameStore.getState().wipersOn) {
      ghostManager.banish('wiper', ghostCallbacks);
    }
    return;
  }

  // Dedicated [Q] = ลดเกียร์ (Shift Down) & [E] = เพิ่มเกียร์ (Shift Up) while driving!
  // Auto-enables Manual Gearbox smoothly if pressed while in Auto mode so Q/E always respond immediately!
  if (code === 'KeyQ' && s.controlMode === 'driving') {
    if (s.settings.transmission !== 'manual') {
      s.updateSettings({ transmission: 'manual' });
      s.showToast('สลับเป็นเกียร์ธรรมดา (Manual)', 'กด [Q] ลดเกียร์ · กด [E] เพิ่มเกียร์ · กด [Y] เติมน้ำมัน/ล้างรถ');
    }
    vehicle.shiftGear(-1, audio);
    return;
  }

  if (code === 'KeyE' && s.controlMode === 'driving') {
    if (s.settings.transmission !== 'manual') {
      s.updateSettings({ transmission: 'manual' });
      s.showToast('สลับเป็นเกียร์ธรรมดา (Manual)', 'กด [Q] ลดเกียร์ · กด [E] เพิ่มเกียร์ · กด [Y] เติมน้ำมัน/ล้างรถ');
    }
    vehicle.shiftGear(1, audio);
    return;
  }

  if (
    (code === 'ShiftLeft' || code === 'ShiftRight') &&
    s.controlMode === 'driving' &&
    s.settings.transmission === 'manual'
  ) {
    vehicle.shiftGear(1, audio);
    return;
  }

  if (code === 'KeyG' && s.controlMode === 'driving') {
    handleToggleCruise();
    return;
  }

  if (code === 'KeyX' && s.controlMode === 'driving') {
    handleToggleHazard();
    return;
  }

  if (code === 'KeyN' && s.controlMode === 'driving') {
    const on = audio.toggleRadio();
    s.showToast(on ? `เปิดเพลงในรถ: ${AudioEngine.RADIO_STATIONS[audio.radioStationIdx].name}` : 'ปิดเพลงวิทยุในรถแล้ว', 'กด [J] เปลี่ยนคลื่นวิทยุ · หรือแตะจอในรถได้');
    return;
  }

  if (code === 'KeyJ' && s.controlMode === 'driving') {
    const stName = audio.nextRadioStation();
    s.showToast(`เปลี่ยนคลื่นวิทยุ: ${stName}`);
    return;
  }

  if (code === 'KeyR' && s.controlMode === 'driving') {
    vehicle.resetCameraLook();
    s.showToast('จัดมุมกล้องตรงด้านหน้าแล้ว');
    return;
  }

  if (code === 'KeyC' && s.controlMode === 'driving') {
    s.cycleCameraMode();
    vehicle.resetCameraLook();
    const cm = gameStore.getState().cameraMode;
    s.showToast(
      cm === 'hood'
        ? 'มุมมองในรถ (กระจกหลังซ้าย-ขวา-กลาง ใช้งานจริง!)'
        : cm === 'chase_far'
        ? 'มุมกล้องระยะไกล (ลากเมาส์หมุนรอบรถได้)'
        : 'มุมกล้องตามหลัง (ลากเมาส์หมุนรอบรถได้)',
      'ลากเมาส์/นิ้วหันซ้าย-ขวา · กด [R] รีเซ็ตมุมกล้อง'
    );
    return;
  }

  if (code === 'KeyE' && s.controlMode === 'foot') {
    // WORLD HOTSPOTS (Landmark Check-Ins, Shops, Campfire, Items) ALWAYS TAKE PRIORITY over chatting with Nong Min!
    if (player.hasNearbyAction()) {
      player.triggerInteract();
      return;
    }
    if (girlfriend.isNearPlayer(player.position)) {
      input.exitPointerLock();
      if (girlfriend.state === 'idle_home') {
        girlfriend.inviteToFollow();
        s.setDialogue({
          npcId: 'min',
          name: 'น้องมิน (แฟนสาว)',
          role: 'คนรู้ใจ · เดินตามไปขึ้นรถ / เข้าบ้านด้วยกัน',
          speakerId: 'min',
          audioUrl: '/audio/story/gf_invite.mp3',
          text: 'ไปสิคะ! รออยู่ตั้งนานแล้ว จะออกไปขับรถทำงานหรือนั่งดูหนังพักผ่อนในบ้าน 2 ชั้นกับมินก็ได้หมดเลย!',
        });
        s.showToast('น้องมินเดินตามคุณแล้ว!', 'ขึ้นรถ [F] หรือชวนเข้าบ้านนั่งโซฟา / นอนชั้น 2 ได้เลย');
      } else {
        s.setDialogue({
          npcId: 'min',
          name: 'น้องมิน (แฟนสาว)',
          role: 'คนรู้ใจ · เดินข้างๆ เธอ',
          speakerId: 'min',
          audioUrl: '/audio/story/gf_scenic.mp3',
          text: 'มินอยู่ข้างๆ เธอตลอดเลยน้า อยากคุยเล่น ถ่ายรูปคู่ หรือกลับบ้านไปพักผ่อนกันดี?',
        });
      }
      return;
    }
    // Check nearby house friends (ไอ้บาส / พี่เมย์) to invite & bond Sims-style!
    for (const fr of allFriends) {
      if (fr.isNearPlayer(player.position)) {
        input.exitPointerLock();
        if (fr.state === 'idle_home') {
          fr.inviteToFollow();
          s.setDialogue({
            npcId: fr.id,
            name: fr.spec.name,
            role: fr.spec.role,
            speakerId: fr.id,
            audioUrl: fr.spec.joinAudio,
            text: fr.spec.joinLine,
          });
          s.showToast(`ชวน ${fr.spec.name} ร่วมทางแล้ว!`, 'เพื่อนจะรอน้องมินและเดินตามขึ้นเบาะหลังให้เอง');
        } else {
          s.setDialogue({
            npcId: fr.id,
            name: fr.spec.name,
            role: 'เพื่อนร่วมทาง · พร้อมคุยและไปเที่ยวด้วยกัน',
            speakerId: fr.id,
            audioUrl: fr.spec.chatAudio,
            text: fr.spec.chatLine,
          });
        }
        return;
      }
    }
    player.triggerInteract();
    return;
  }

  // Dedicated In-Car Refuel / Car Wash / Emergency Fuel key [Y] (or [Enter]) so [Q]/[E] stay 100% free for Gears!
  if ((code === 'KeyY' || code === 'Enter') && s.controlMode === 'driving') {
    if (vehicle.isFuelEmpty()) {
      s.emergencyRefuel();
    } else if (vehicle.isNearFuelStation()) {
      s.refuelVehicle();
    } else if (vehicle.isNearCarWash()) {
      s.washVehicle();
    }
    return;
  }

  if (code === 'Backspace' && s.controlMode === 'driving') {
    vehicle.unstuckToRoad();
    s.showToast('ดึงรถกลับมาวางกลางถนนแล้ว');
    return;
  }

  if (code === 'KeyF') {
    if (s.controlMode === 'foot' && player.canEnterVehicle()) {
      const vehName = VEHICLE_CATALOG[s.selectedVehicleId].name;
      s.setControlMode('driving');
      s.setInteractionPrompt(null);
      s.setDialogue(null);
      input.exitPointerLock();
      const gfComing = girlfriend.onPlayerEnterCar();
      const basComing = friendBas.onPlayerEnterCar();
      const mayComing = friendMay.onPlayerEnterCar();
      const anyCrew = gfComing || basComing || mayComing;
      s.showToast(
        `ขึ้นขับ ${vehName}`,
        anyCrew ? 'แก๊งเพื่อนและแฟนกำลังเดินตามขึ้นมาขึ้นรถแล้ว!' : 'ขับขึ้นเหนือผ่านปั๊มน้ำมัน → ภูเขาป่าสน → ชายทะเล'
      );
    } else if (s.controlMode === 'driving') {
      if (Math.abs(vehicle.speed) > 2.2) {
        s.showToast('กรุณาชะลอรถให้หยุดก่อนลงจากรถ');
        return;
      }
      const exitPos = vehicle.getExitPosition();
      const passDoor = vehicle.getPassengerDoorWorldPos();
      player.setPosition(exitPos, vehicle.root.position);
      girlfriend.onPlayerExitCar(passDoor);
      friendBas.onPlayerExitCar(exitPos);
      friendMay.onPlayerExitCar(passDoor);
      vehicle.setGirlfriendSeated(false);
      vehicle.setFriendsSeated(false, false);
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
let garageOrbitAngle = 0.65;
let hudAccum = 0;
let fpsFrames = 0;
let fpsTimer = 0;
let liveFps = 60;
let lastBonusOdoKm = gameStore.getState().odometerKm;
let lastMoneyTrack = gameStore.getState().money;
let templeBellCooldown = 0;
let autoLanternTimer = 0;
let autoWeatherTimer = 0;

function animate(): void {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  hudAccum += dt;
  fpsFrames++;
  fpsTimer += dt;
  if (fpsTimer >= 0.5) {
    liveFps = Math.round(fpsFrames / fpsTimer);
    fpsFrames = 0;
    fpsTimer = 0;
  }
  const state = gameStore.getState();

  const h = state.timeHours;
  const isNight = h >= 17.6 || h <= 6.2;

  openWorld.updateWater(elapsed, environment.sunPos, environment.fog.color, environment.fog.density);
  landmarkMasterpieces.update(elapsed, isNight, environment.sunPos, environment.fog.color, environment.fog.density);
  scenicWonders.update(elapsed);
  worldProps.update(elapsed, isNight);
  volumetric.update(elapsed, environment.daylight, environment.golden, environment.sunPos);
  camp.update(elapsed, dt);
  if (vehicle.updateHazardBlink(dt) && state.controlMode === 'driving') {
    audio.playHazardTick();
  }
  const isRainNow = state.weather === 'rain' || state.weather === 'storm';
  const windForce =
    state.weather === 'storm' ? 2.45 : state.weather === 'rain' ? 1.55 : state.weather === 'cloudy' ? 1.2 : 0.92;
  updateGlobalVisualUniforms(dt, elapsed, isRainNow, windForce, environment.sunPos);

  gameRenderer.updateColorGrading(
    environment.golden,
    environment.daylight,
    state.settings.colorPreset,
    state.speedKmh,
    environment.sunPos,
    state.weather,
    elapsed
  );

  if (state.gameMode === 'title') {
    player.setVisible(false);
    starterHome.decorGroup.visible = true;
    cityZone.group.visible = true;
    openWorld.farGroup.visible = false;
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
    const inGarage = state.activeModal === 'garage';
    const inCarWash = state.activeModal === 'carwash';
    const inPhotoStudio = state.activeModal === 'photostudio';
    if (landmarkPhoto.active) {
      // Cinematic Landmark Check-In Photo Moment (All characters properly facing camera with landmark behind!)
      landmarkPhoto.timer += dt;
      player.setPhotoPose(landmarkPhoto.playerPosePos, landmarkPhoto.playerYaw, dt);
      if (landmarkPhoto.withGf) {
        girlfriend.setCouplePhotoPose(landmarkPhoto.gfPosePos, landmarkPhoto.companionYaw, elapsed);
      }
      if (landmarkPhoto.withBas) {
        friendBas.setGroupPhotoPose(landmarkPhoto.basPosePos, landmarkPhoto.companionYaw, elapsed);
      }
      if (landmarkPhoto.withMay) {
        friendMay.setGroupPhotoPose(landmarkPhoto.mayPosePos, landmarkPhoto.companionYaw, elapsed);
      }
      if (landmarkPhoto.localNpc) {
        const npc = landmarkPhoto.localNpc;
        npc.rig.root.visible = true;
        npc.rig.root.position.copy(landmarkPhoto.npcPosePos);
        npc.rig.root.rotation.y = landmarkPhoto.playerYaw;
        npc.rig.setAction('Idle', 1.0);
        npc.rig.update(dt);
      }
      camera.fov = THREE.MathUtils.lerp(camera.fov, 50, Math.min(1, dt * 8));
      camera.updateProjectionMatrix();
      camera.position.lerp(landmarkPhoto.camPos, Math.min(1, dt * 10));
      camera.lookAt(landmarkPhoto.lookAt);

      if (!landmarkPhoto.snapped && landmarkPhoto.timer >= 0.72) {
        landmarkPhoto.snapped = true;
        camera.position.copy(landmarkPhoto.camPos);
        camera.fov = 50;
        camera.updateProjectionMatrix();
        camera.lookAt(landmarkPhoto.lookAt);
        consumeAnim.update(0);
  gameRenderer.render();
        const url = gameRenderer.captureSnapshotDataUrl();
        const st = gameStore.getState();
        const h = Math.floor(st.timeHours) % 24;
        const m = Math.floor((st.timeHours - Math.floor(st.timeHours)) * 60);
        const tStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        const hasFriends = landmarkPhoto.withBas || landmarkPhoto.withMay;
        const npcTag = landmarkPhoto.localNpc ? ` & ${landmarkPhoto.localNpc.name}` : '';
        const caption =
          landmarkPhoto.withGf && hasFriends
            ? `ถ่ายรูปยกแก๊งกับแฟนและเพื่อน${npcTag} · ${landmarkPhoto.title}`
            : hasFriends
            ? `ถ่ายรูปแก๊งเพื่อน${npcTag} · ${landmarkPhoto.title}`
            : landmarkPhoto.withGf
            ? `ถ่ายรูปคู่กับน้องมิน${npcTag} · ${landmarkPhoto.title}`
            : landmarkPhoto.localNpc
            ? `ถ่ายรูปกับ ${landmarkPhoto.localNpc.name} · ${landmarkPhoto.title}`
            : `เช็กอิน · ${landmarkPhoto.title}`;
        const savedPhoto = st.addPhoto(url, caption, tStr);
        landmarkPhoto.capturedPhoto = savedPhoto;
        hud.flashCamera();
        hud.showPolaroidPreview(savedPhoto);
        audio.playChime(landmarkPhoto.withGf || hasFriends ? 880 : 760);
        if (hasFriends) {
          gameStore.setState((cur) => ({ energy: Math.min(100, cur.energy + 25), mood: Math.min(100, cur.mood + 20) }));
          st.grantBonus(250, `ถ่ายรูปแก๊งเพื่อนที่ "${landmarkPhoto.title}"! (+฿250)`, 'บันทึกรูปเก็บในกระเป๋า [I] แล้ว · กดดาวน์โหลดได้ทันที!');
        } else if (landmarkPhoto.withGf) {
          gameStore.setState((cur) => ({ energy: Math.min(100, cur.energy + 15), mood: Math.min(100, cur.mood + 18) }));
          st.grantBonus(150, `ถ่ายรูปคู่กับน้องมินที่ "${landmarkPhoto.title}"! (+฿150)`, 'บันทึกรูปเก็บในกระเป๋า [I] แล้ว · กดดาวน์โหลดได้ทันที!');
          playNongMinVoice(
            'gf_couple_photo.mp3',
            'ยิ้มหวานหน่อยนะเธอ แชะ! รูปคู่ของเราสองคนน่ารักมากเลย เก็บไว้ในอัลบั้มเลยนะ',
            true,
            true
          );
        } else {
          st.showToast(`ถ่ายรูปเช็กอินที่ "${landmarkPhoto.title}" แล้ว!`, 'บันทึกรูปในกระเป๋า [I] แล้ว · กดดูใหญ่หรือดาวน์โหลดได้เลย');
        }
      }
      if (landmarkPhoto.timer >= 2.05) {
        landmarkPhoto.active = false;
        if (landmarkPhoto.localNpc) {
          landmarkPhoto.localNpc.rig.root.position.copy(landmarkPhoto.localNpcOrigPos);
          landmarkPhoto.localNpc = null;
        }
        camera.fov = 60;
        camera.updateProjectionMatrix();
        if (landmarkPhoto.capturedPhoto) {
          hud.openPhotoViewer(landmarkPhoto.capturedPhoto);
          landmarkPhoto.capturedPhoto = null;
        }
      }
    } else if (!inPhotoStudio) {
      vehicle.update(
        dt,
        input,
        isDriving && !inGarage && !inCarWash,
        allColliders,
        openWorld.hotspots,
        camera,
        npcManager,
        audio
      );
      if (!isDriving && !inGarage && !inCarWash) {
        player.update(
          dt,
          input,
          camera,
          allColliders,
          starterHome.items,
          vehicle,
          openWorld.hotspots,
          npcManager.pedestrians,
          camp,
          cityZone.shopItems
        );
      } else {
        player.setVisible(false);
      }
    }

    // 360° Live Orbit Camera while Garage or Photo Studio is open;
    // During Real 3D Car Wash -> Lock to a clean UNOBSTRUCTED front-3/4 elevated view inside the open bay entrance (ZERO wall blocking your car!)
    if (inGarage || inCarWash || inPhotoStudio) {
      const vp = vehicle.root.position;
      if (inGarage && state.garageViewMode === 'interior' && state.selectedVehicleId !== 'moto') {
        vehicle.positionGarageInteriorCamera(camera, state.garageFocusPart);
      } else if (inCarWash) {
        const yaw = vehicle.root.rotation.y + 0.36; // clean open front-3/4 angle along bay axis!
        const r = 4.35;
        camera.position.set(
          vp.x + Math.sin(yaw) * r,
          vp.y + 2.25,
          vp.z + Math.cos(yaw) * r
        );
        camera.lookAt(vp.x, vp.y + 0.92, vp.z);
      } else {
        if (inPhotoStudio) {
          const md = input.consumeMouseDelta();
          garageOrbitAngle -= md.x * 0.008;
        } else {
          garageOrbitAngle += dt * 0.36;
        }
        const r = inPhotoStudio ? 6.2 : 5.4;
        camera.position.set(
          vp.x + Math.sin(garageOrbitAngle) * r,
          vp.y + 1.9,
          vp.z + Math.cos(garageOrbitAngle) * r
        );
        camera.lookAt(vp.x, vp.y + 0.95, vp.z);
      }
    }

    const focusPos = isDriving || inGarage ? vehicle.root.position : player.position;
    gameStore.getState().tickDeliveryTimer(dt);
    gameStore.getState().completeDeliveryIfAtDest(focusPos.x, focusPos.z);
    gameStore.getState().updateTowMission(focusPos.x, focusPos.z);
    if (gameStore.getState().visitedLandmarks.length >= 4 && !gameStore.getState().achievements.includes('legend_104')) {
      gameStore.getState().unlockAchievement('legend_104');
    }
    petCompanion.update(dt, elapsed, isDriving, player.position, vehicle.root, gameStore.getState().petFollowCar);
    scenicStars.update(elapsed, focusPos, gameStore.getState().collectedStars, (starId, label) => {
      if (gameStore.getState().collectScenicStar(starId, label)) {
        audio.playStarCollect();
      }
    });

    // Spawn rising glowing 3D Sky Lantern above Temple courtyard whenever player releases one!
    const curStateNow = gameStore.getState();
    if (curStateNow.skyLanternPulse > lastLanternPulse) {
      lastLanternPulse = curStateNow.skyLanternPulse;
      const lm = new THREE.Mesh(lanternGeo, lanternMat);
      lm.position.set(
        openWorld.templePos.x - 4 + (Math.random() - 0.5) * 4,
        openWorld.templePos.y + 2.4,
        564 + (Math.random() - 0.5) * 4
      );
      scene.add(lm);
      skyLanterns.push({ mesh: lm, speed: 2.2 + Math.random() * 0.8, driftX: (Math.random() - 0.5) * 0.6, life: 28 });
    }
    for (let i = skyLanterns.length - 1; i >= 0; i--) {
      const l = skyLanterns[i];
      l.life -= dt;
      l.mesh.position.y += l.speed * dt;
      l.mesh.position.x += l.driftX * dt;
      l.mesh.rotation.y += dt * 0.8;
      if (l.life <= 0) {
        scene.remove(l.mesh);
        skyLanterns.splice(i, 1);
      }
    }

    // Auto-drifting romantic golden Thai sky lanterns over Temple & Sunset Bay at Dusk/Night (extra festive during Loy Krathong!)
    const maxLanterns = curStateNow.festivalMode === 'loykrathong' ? 28 : 14;
    if ((isNight || curStateNow.festivalMode === 'loykrathong') && skyLanterns.length < maxLanterns) {
      autoLanternTimer += dt;
      if (autoLanternTimer > (curStateNow.festivalMode === 'loykrathong' ? 0.9 : 2.2)) {
        autoLanternTimer = 0;
        const nearBay = focusPos.z > 2400;
        const lm = new THREE.Mesh(lanternGeo, lanternMat);
        lm.position.set(
          (nearBay ? getRoadCenterX(3150) + 32 : openWorld.templePos.x) + (Math.random() - 0.5) * 34,
          (nearBay ? 4 : openWorld.templePos.y + 3),
          (nearBay ? 3150 : 555) + (Math.random() - 0.5) * 36
        );
        scene.add(lm);
        skyLanterns.push({ mesh: lm, speed: 1.4 + Math.random() * 0.7, driftX: (Math.random() - 0.5) * 0.5, life: 26 });
      }
    }

    // Highway Speed Trap Radar Challenge!
    if (isDriving) {
      speedTraps.update(dt, vehicle.root.position, curStateNow.speedKmh, (label, kmh, isRecord) => {
        const pay = Math.min(240, Math.round(kmh * 1.4));
        hud.flashCamera();
        audio.playStarCollect();
        gameStore.getState().grantBonus(pay, '', '');
        gameStore.getState().addXp(65);
        gameStore.getState().showBanner(
          isRecord ? 'SPEED TRAP · NEW RECORD!' : 'SPEED TRAP PASSED!',
          `${kmh} KM/H`,
          `${label} · รับโบนัสความเร็ว +฿${pay} และ +65 XP!`
        );
      });
    }

    // Reward chime whenever player earns Baht (missions, delivery, fishing, clean driving!)
    if (curStateNow.money > lastMoneyTrack) {
      audio.playReward();
    }
    lastMoneyTrack = curStateNow.money;

    // Clean-Driving Scenic Bonus: +฿120 every 0.5 km driven smoothly!
    if (isDriving && curStateNow.odometerKm - lastBonusOdoKm >= 0.5) {
      lastBonusOdoKm = curStateNow.odometerKm;
      curStateNow.grantBonus(120, 'โบนัสขับรถดี 0.5 กม. (+฿120)', 'ประหยัดน้ำมันและปลอดภัยตลอดทาง!');
    }

    // Zone Distance Culling -> slashes active draw calls by >60% for smooth PC & Mobile FPS!
    starterHome.decorGroup.visible = focusPos.z < 115;
    cityZone.group.visible = focusPos.z < 340;
    openWorld.farGroup.visible = focusPos.z > 95;

    if (!inPhotoStudio) {
      npcManager.update(dt, focusPos, isNight);
    }
    const liveState = gameStore.getState();
    weatherSystem.update(dt, focusPos, liveState.weather, () => audio.playThunder());
    environment.update(
      liveState.timeHours,
      focusPos,
      isDriving,
      liveState.weather,
      weatherSystem.lightningFlash
    );
    materials.asphaltRoad.roughness =
      liveState.weather === 'rain' || liveState.weather === 'storm' ? 0.22 : 0.85;
    vehicle.updateWipers(elapsed, liveState.wipersOn);

    // Grand World 2.0 Update: Toll Plaza Boom Gate, Tunnel Acoustics, Sea of Mist, Wildlife & Touge Race!
    if (!inPhotoStudio) {
      grandWorld2.update(
        dt,
        elapsed,
        focusPos,
        isNight,
        liveState.timeHours,
        liveState.weather,
        liveState.hasEasyPass,
        grandWorld2Callbacks
      );
    }
    const inTun = grandWorld2.isInsideTunnel(focusPos.z);
    gameStore.getState().setInTunnel(inTun);
    audio.setTunnelAcoustic(inTun);

    // Late-Night Thai Highway Ghost Encounters (20:00 – 04:30 น. outside city when Night Ghosts ON!)
    const isSpookyNight = liveState.timeHours >= 20.0 || liveState.timeHours <= 4.5;
    const ghostVis = ghostManager.update(
      dt,
      elapsed,
      isSpookyNight,
      liveState.settings.nightGhosts !== false,
      isDriving && liveState.activeModal === 'none',
      vehicle.root.position,
      Math.abs(vehicle.speed),
      ghostCallbacks
    );
    const inCockpitNow = isDriving && liveState.cameraMode === 'hood' && liveState.activeModal === 'none';
    vehicle.updateGhostVisuals(elapsed, ghostVis.backseatVisible, ghostVis.crawlerProgress, inCockpitNow);
    hud.setGhostChill(ghostManager.activeKind !== 'none');

    // Update Interactive Girlfriend ("น้องมิน") & Friends ("ไอ้บาส", "พี่เมย์")!
    if (!landmarkPhoto.active) {
      const passDoorPos = vehicle.getPassengerDoorWorldPos();
      girlfriend.update(
        dt,
        elapsed,
        isDriving,
        player.position,
        passDoorPos,
        () => {
          vehicle.setGirlfriendSeated(true);
          audio.playChime(740);
          gameStore.getState().setDialogue({
            name: 'น้องมิน (แฟนสาว)',
            role: 'นั่งข้างคนขับ · ยิ้มหวานให้เธอ',
            speakerId: 'min',
            audioUrl: '/audio/story/gf_in_car.mp3',
            text: 'ขึ้นมานั่งข้างๆ แล้วนะ ขับรถดีๆ ล่ะ เดี๋ยวเปิดเพลงชิลล์ๆ ฟังด้วยกันระหว่างทางนะ!',
          });
          gameStore.getState().showToast('น้องมินขึ้นมานั่งข้างคนขับแล้ว!', 'หันไปมองด้านซ้ายในมุมคนขับได้เลย');
        }
      );
      const gfInfo = {
        pos: girlfriend.pos,
        isApproachingCar: girlfriend.state === 'boarding',
        isOnFootNear:
          (girlfriend.state === 'following' || girlfriend.state === 'idle_home') &&
          girlfriend.pos.distanceTo(player.position) < 16,
      };
      for (const fr of allFriends) {
        fr.update(
          dt,
          elapsed,
          isDriving,
          player.position,
          passDoorPos,
          () => {
            audio.playChime(700);
            gameStore.getState().showToast(
              `${fr.spec.name} ขึ้นนั่งเบาะหลังแล้ว!`,
              girlfriend.isSeatedInCar() ? 'พร้อมคุยเล่นกับน้องมินและคุณตลอดทาง!' : 'หันมองด้านหลังหรือกระจกมองหลังได้เลย'
            );
          },
          gfInfo
        );
      }
    }
    vehicle.setGirlfriendSeated(girlfriend.isSeatedInCar());
    vehicle.setFriendsSeated(friendBas.isSeatedInCar(), friendMay.isSeatedInCar());

    // Natural Crew Banter: Friends chat with Nong Min (with back-and-forth replies!) AND with the player, both in-car & on-foot!
    const crewPresent =
      (isDriving && (friendBas.isSeatedInCar() || friendMay.isSeatedInCar())) ||
      (!isDriving && (friendBas.isAccompanyingOnFoot(player.position) || friendMay.isAccompanyingOnFoot(player.position)));
    if (liveState.activeModal === 'none' && !liveState.lifeActivity && crewPresent) {
      friendBanterTimer -= dt;
      if (friendBanterTimer <= 0 && gfVoiceCooldown <= 0) {
        friendBanterTimer = 30 + Math.random() * 16;
        const minWithUs = isDriving
          ? girlfriend.isSeatedInCar()
          : girlfriend.isAccompanyingOnFoot(player.position);
        const basHere = isDriving ? friendBas.isSeatedInCar() : friendBas.isAccompanyingOnFoot(player.position);
        const mayHere = isDriving ? friendMay.isSeatedInCar() : friendMay.isAccompanyingOnFoot(player.position);

        const valid = CREW_BANTER_LINES.filter((b) => {
          if (b.speaker === 'bas' && !basHere) return false;
          if (b.speaker === 'may' && !mayHere) return false;
          if (b.needsMin && !minWithUs) return false;
          if (b.replySpeaker === 'may' && !mayHere) return false;
          if (b.replySpeaker === 'bas' && !basHere) return false;
          return true;
        });
        const pick = valid[Math.floor(Math.random() * valid.length)];
        if (pick) {
          gfVoiceCooldown = pick.replyText ? 12.5 : 8.5;
          gameStore.getState().showToast(
            `${pick.speakerName}: "${pick.text}"`,
            pick.needsMin ? 'เพื่อนกำลังชวนน้องมินคุยอย่างเป็นธรรมชาติ' : 'เพื่อนกำลังชวนคุณคุย'
          );
          gameStore.getState().adjustMood(4);
          if (!gameStore.getState().settings.muted) {
            try {
              const fa = new Audio(assetUrl(pick.audioUrl));
              fa.volume = Math.min(1, gameStore.getState().settings.masterVolume * 0.9);
              fa.play().catch(() => {});
            } catch {
              // ignore
            }
          }
          // Natural follow-up reply from Nong Min or sibling friend 3.4s later!
          if (pick.replyText && pick.replyName) {
            const replyName = pick.replyName;
            const replyText = pick.replyText;
            const replyIsMin = pick.replySpeaker === 'min';
            window.setTimeout(() => {
              if (gameStore.getState().gameMode !== 'playing' || gameStore.getState().activeModal !== 'none') return;
              gameStore.getState().showToast(
                `${replyName}: "${replyText}"`,
                replyIsMin ? 'น้องมินตอบกลับเพื่อนอย่างอารมณ์ดี' : 'แก๊งเพื่อนคุยกันเพลินๆ'
              );
              if (replyIsMin && !gameStore.getState().settings.muted) {
                try {
                  const ma = new Audio(assetUrl('/audio/story/gf_chat_1.mp3'));
                  ma.volume = Math.min(1, gameStore.getState().settings.masterVolume * 0.82);
                  ma.play().catch(() => {});
                } catch {
                  // ignore
                }
              }
            }, 3400);
          }
        }
      }
    }

    // ONLY show Friend/Girlfriend prompt when NO landmark/shop/item hotspot is active!
    if (
      !landmarkPhoto.active &&
      !isDriving &&
      state.activeModal === 'none' &&
      !player.hasNearbyAction() &&
      !gameStore.getState().interactionPrompt
    ) {
      if (girlfriend.isNearPlayer(player.position)) {
        gameStore.getState().setInteractionPrompt({
          key: 'E',
          label: girlfriend.state === 'idle_home' ? 'คุยกับแฟน (น้องมิน) · ชวนออกทริปขึ้นรถ!' : 'คุยกับน้องมิน',
          sublabel:
            girlfriend.state === 'idle_home'
              ? 'ชวนน้องมินเดินตามขึ้นรถมานั่งข้างคนขับ'
              : 'เดินพาไปเช็กอินแลนด์มาร์คเพื่อถ่ายรูปคู่กันได้เลย',
        });
      } else {
        const nearFr = allFriends.find((f) => f.isNearPlayer(player.position));
        if (nearFr) {
          gameStore.getState().setInteractionPrompt({
            key: 'E',
            label:
              nearFr.state === 'idle_home'
                ? `ชวน ${nearFr.spec.name} ออกทริปขึ้นรถ!`
                : `คุยกับ ${nearFr.spec.name}`,
            sublabel:
              nearFr.state === 'idle_home'
                ? 'ชวนเพื่อนเดินตามขึ้นนั่งเบาะหลัง ไปเที่ยวด้วยกัน'
                : 'เดินพาไปเช็กอินแลนด์มาร์คเพื่อถ่ายรูปยกแก๊งได้เลย',
          });
        }
      }
    }

    // Lifelike Girlfriend ("น้องมิน") Real-Time Situational & Spontaneous Thai Voice Reactions!
    if (gfVoiceCooldown > 0) gfVoiceCooldown = Math.max(0, gfVoiceCooldown - dt);
    if (girlfriend.isSeatedInCar() && isDriving && liveState.activeModal === 'none') {
      const startedAct = vehicle.consumeGirlfriendActivityTrigger();
      if (startedAct === 'snack') {
        playNongMinVoice('gf_snack.mp3', 'อ้าม~ ขนมอันนี้อร่อยจังเลยเธอ อ้าปากสิเดี๋ยวเค้าป้อนให้');
      } else if (startedAct === 'makeup') {
        playNongMinVoice('gf_makeup.mp3', 'แป๊บนะเธอ ขอเติมลิปหน่อย เดี๋ยวลงไปถ่ายรูปแล้วหน้าซีดไม่สวย');
      }

      if (liveState.activeCrash && liveState.activeCrash !== lastCrashRef) {
        lastCrashRef = liveState.activeCrash;
        playNongMinVoice('gf_crash.mp3', 'อุ๊ย! ระวังหน่อยสิเธอ เกือบไปแล้วนะ ขับช้าๆ หน่อยก็ได้', true);
      }
      if (!gfNightSpoken && (liveState.timeHours >= 20.4 || liveState.timeHours <= 4.2)) {
        gfNightSpoken = true;
        playNongMinVoice('gf_night.mp3', 'มืดแล้วนะเธอ ทางเปลี่ยวจังเลย น่ากลัวอะ เปิดไฟหน้าสว่างๆ หน่อยนะ');
      } else if (liveState.timeHours > 6.5 && liveState.timeHours < 19.0) {
        gfNightSpoken = false;
      }
      if (!gfRainSpoken && (liveState.weather === 'rain' || liveState.weather === 'storm')) {
        gfRainSpoken = true;
        playNongMinVoice('gf_rain.mp3', 'ฝนตกแล้วนะเธอ ถนนลื่น เปิดที่ปัดน้ำฝนแล้วค่อยๆ ขับนะ เค้าเป็นห่วง');
      } else if (liveState.weather === 'sunny') {
        gfRainSpoken = false;
      }
      if (!gfSnowSpoken && liveState.weather === 'snow') {
        gfSnowSpoken = true;
        playNongMinVoice('gf_snow.mp3', 'ว้าว! หิมะตกด้วยอะเธอ หนาวจังเลย แต่โรแมนติกมาก!');
      } else if (liveState.weather !== 'snow') {
        gfSnowSpoken = false;
      }
      if (!gfPoliceDutySpoken && liveState.policeDuty.missionActive) {
        gfPoliceDutySpoken = true;
        playNongMinVoice('gf_police_duty.mp3', 'ว้าว เธอขับรถตำรวจเท่มากเลยอะ ไล่ชนผู้ร้ายให้คว่ำไปเลยนะ สู้ๆ!');
      } else if (!liveState.policeDuty.missionActive) {
        gfPoliceDutySpoken = false;
      }
      if (liveState.speedKmh > 96 || (vehicle.isGirlfriendDoingMakeup() && liveState.speedKmh > 68)) {
        playNongMinVoice('gf_nag_speed.mp3', 'ขับเร็วไปแล้วนะเธอ ระวังทางโค้งด้วย เค้ากำลังทาลิปอยู่นะ!');
      }
      const nearScenic =
        Math.abs(focusPos.z - 865) < 35 ||
        Math.abs(focusPos.z - 1560) < 35 ||
        Math.abs(focusPos.z - 3150) < 40;
      if (nearScenic && !gfScenicSpoken) {
        gfScenicSpoken = true;
        playNongMinVoice('gf_scenic.mp3', 'โห เธอดูวิวสิ สวยมากเลย จอดถ่ายรูปคู่กันหน่อยได้ไหม');
      } else if (!nearScenic) {
        gfScenicSpoken = false;
      }

      // Spontaneous friendly road-trip small talk every ~28–42s so she feels like a real companion!
      gfChatTimer -= dt;
      if (gfChatTimer <= 0 && gfVoiceCooldown <= 0) {
        const [clip, line] = GF_RANDOM_CHATS[gfChatIdx % GF_RANDOM_CHATS.length];
        gfChatIdx++;
        playNongMinVoice(clip, line);
        gfChatTimer = 28 + Math.random() * 14;
      }
    }

    // Realistic Thai Highway Police Checkpoints, Inspection, Live Pursuit Chase & Player Police Officer Duty!
    policeSystem.update(
      dt,
      elapsed,
      isDriving && liveState.activeModal === 'none',
      vehicle.root.position,
      liveState.speedKmh,
      policeCallbacks,
      liveState.policeDuty.onDuty
    );
    const officerSiren =
      liveState.selectedVehicleId === 'police_pickup' &&
      liveState.policeDuty.sirenOn &&
      isDriving;
    audio.updateSiren((policeSystem.chaseActive || officerSiren) && liveState.activeModal === 'none', elapsed);

    // Truly Random Dynamic Weather Cycle (Sunny, Cloudy, Rain, Storm, Mist, Snow!) every ~70–105s when enabled!
    if (liveState.settings.autoWeather !== false) {
      autoWeatherTimer += dt;
      if (autoWeatherTimer > 82) {
        autoWeatherTimer = -(Math.random() * 22);
        const pool: Array<'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow'> = [
          'sunny',
          'cloudy',
          'rain',
          'storm',
          'mist',
          'snow',
        ].filter((w) => w !== liveState.weather) as Array<'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow'>;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        gameStore.getState().setWeather(pick);
      }
    }

    const nearWaterSound = focusPos.z > 1250 || Math.abs(focusPos.z - 815) < 42;
    audio.updateAmbience(
      dt,
      elapsed,
      liveState.weather === 'rain' || liveState.weather === 'storm' || liveState.festivalMode === 'songkran',
      nearWaterSound,
      isNight,
      liveState.windowOpen
    );
    if (templeBellCooldown > 0) templeBellCooldown -= dt;
    if (Math.abs(focusPos.z - 555) < 42 && templeBellCooldown <= 0) {
      templeBellCooldown = 28;
      audio.playTempleBell();
    }
    particles.update(
      dt,
      elapsed,
      focusPos,
      isNight,
      vehicle.root.position,
      gameStore.getState().speedKmh,
      camp.isPitched && camp.spot ? camp.spot.firePos : null,
      vehicle.isDriftingNow,
      vehicle.root.rotation.y
    );
    audio.updateVehicle(
      isDriving && gameStore.getState().activeModal === 'none',
      gameStore.getState().rpm,
      gameStore.getState().speedKmh,
      gameStore.getState().selectedVehicleId,
      vehicle.isDriftingNow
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
        waypointBeacon.position.set(pin.x, gy, pin.z);
        const pulse = 1 + Math.sin(elapsed * 4) * 0.14;
        beaconRing.scale.set(pulse, pulse, 1);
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

    // Update DOM HUD & Live 3D Cockpit Phone GPS at clean 20 Hz (50ms)
    if (hudAccum >= 0.05) {
      hudAccum = 0;
      gameStore.getState().updateTelemetry({
        playerX: focusPos.x,
        playerZ: focusPos.z,
        fps: liveFps,
      });
      const cur = gameStore.getState();
      const st = AudioEngine.RADIO_STATIONS[audio.radioStationIdx];
      hud.setRadioState(audio.radioPlaying, `${st.freq} · ${st.name}`);
      hud.setDriveAssistState(vehicle.cruiseActive, vehicle.hazardActive, vehicle.activeDriftPoints);
      touchControls.setRadioPlaying(audio.radioPlaying);
      hud.render(cur, input.isPointerLocked);
      touchControls.render(cur);
      if (isDriving && cur.cameraMode === 'hood') {
        const hh = Math.floor(cur.timeHours) % 24;
        const mm = Math.floor((cur.timeHours - Math.floor(cur.timeHours)) * 60);
        vehicle.updateRadioScreen(
          audio.radioPlaying,
          st.name,
          st.freq,
          st.color,
          `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`,
          elapsed
        );
      }
    }
  }

  if (state.gameMode === 'title' && hudAccum >= 0.1) {
    hudAccum = 0;
    hud.render(gameStore.getState(), input.isPointerLocked);
    touchControls.render(gameStore.getState());
  }

  if (state.gameMode === 'playing' && state.controlMode === 'driving' && state.cameraMode === 'hood' && state.activeModal !== 'garage') {
    vehicle.renderMirrors(gameRenderer.renderer, scene, state.settings.graphics);
  }
  consumeAnim.update(dt);
  // Poll Bluetooth/USB Gamepad Controller + periodic living-world calls from Bas/May/Min!
  const gp = gamepad.poll();
  if (gp.connected) {
    if (gp.hornPressed) audio.playHornByType(gameStore.getState().hornType);
    if (gp.lightsPressed) gameStore.setState((st) => ({ headlights: !st.headlights }));
    if (gp.mapPressed) gameStore.getState().openModal(gameStore.getState().activeModal === 'phone' ? 'none' : 'phone');
    if (gp.shiftUpPressed) input.triggerKey('KeyE');
    if (gp.shiftDownPressed) input.triggerKey('KeyQ');
  }
  if (state.gameMode === 'playing' && state.activeModal === 'none' && !state.randomEvent) {
    randomEventAccum += dt;
    if (randomEventAccum > 140) {
      randomEventAccum = 0;
      gameStore.getState().triggerRandomEvent();
    }
  }
  gameRenderer.render();
}

// Smooth Boot Loading Progress + WebGL GPU Shader Warm-Up (eliminates first-entry PC stutter/freeze!)
function setBootProgress(pct: number, statusText: string): void {
  const fill = document.getElementById('boot-bar-fill');
  const pctEl = document.getElementById('boot-pct');
  const stEl = document.getElementById('boot-status');
  if (fill) fill.style.width = `${pct}%`;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (stEl) stEl.textContent = statusText;
}

setBootProgress(48, 'กำลังสร้างทางหลวง 104 อุโมงค์ผาสน และหมู่บ้านไทย...');

window.setTimeout(() => {
  setBootProgress(78, 'กำลังอุ่นเชดเดอร์กราฟิก 3D (Shader Warm-up) เพื่อความลื่นไหลบน PC...');
  requestAnimationFrame(() => {
    try {
      // Pre-compile all PBR, foliage, cockpit & mirror shaders once during loading screen so switching camera [C] or police chase has ZERO freeze!
      vehicle.warmUpCockpit(gameRenderer.renderer, scene);
      gameRenderer.renderer.compile(scene, camera);
      gameRenderer.render();
    } catch {
      // ignore if context not ready
    }
    setBootProgress(100, 'พร้อมออกเดินทางแล้ว!');
    window.setTimeout(() => {
      const loader = document.getElementById('boot-loader');
      if (loader) {
        loader.classList.add('boot-done');
        window.setTimeout(() => loader.remove(), 480);
      }
      animate();
    }, 260);
  });
}, 140);
