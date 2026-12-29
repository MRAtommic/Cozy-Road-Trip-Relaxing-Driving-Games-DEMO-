import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { InputManager } from '../core/InputManager';
import { gameStore, HEADLIGHT_STYLES, LicensePlateConfig, VEHICLE_CATALOG, VehicleCustomConfig, VehicleId, VehicleSpec } from '../state/gameStore';
import { assetUrl } from '../core/assets';
import { getRoadCenterX, getTerrainHeight, getZoneAt, WORLD_Z_MAX, WORLD_Z_MIN } from '../world/RoadSpline';
import { WorldHotspot } from '../world/OpenWorld';
import {
  buildCockpitRig,
  buildCustomAccessories,
  buildProceduralMoto,
  buildProceduralTukTuk,
  buildProceduralVan,
  buildThaiPolicePickupKit,
  CockpitRig,
  createLicensePlateAssembly,
  DriverArmIK,
  drawRadioScreen,
  drawThaiLicensePlate,
  PolicePickupKit,
} from '../world/VehicleModels';
import { buildThaiGhostMesh } from '../world/ThaiGhostSystem';
import { createVolumetricConeMaterial } from '../graphics/VolumetricLight';
import { drawInstrumentCluster, getInteriorPBRSet } from '../graphics/InteriorPBR';
import { NPCManager } from './NPCManager';
import { AudioEngine } from '../core/AudioEngine';
import { buildGirlfriendRig, GirlfriendRig, solveGirlfriendArmIK } from './GirlfriendCompanion';
import { buildFriendRig, FriendRig } from './FriendCompanions';

const GEAR_SPEED_THRESHOLDS = [0, 7.2, 13.8, 21.5, 30.5, 50.0]; // m/s per gear 1..5
const GEAR_TORQUE_MULT = [0, 1.55, 1.18, 0.94, 0.76, 0.62];

export class VehicleController {
  public readonly root = new THREE.Group();
  public readonly chassisGroup = new THREE.Group();

  private readonly gltfLoader = new GLTFLoader();
  private activeModel: THREE.Group | null = null;
  private customAccGroup: THREE.Group | null = null;
  private policePickupKit: PolicePickupKit | null = null;
  private cockpitRig: CockpitRig | null = null;
  private cockpitGpsTexture: THREE.CanvasTexture | null = null;
  private windshieldMeshes: THREE.Object3D[] = [];
  private activeSpec: VehicleSpec = VEHICLE_CATALOG.pickup;
  private loadGeneration = 0;

  private wheelSpinners: THREE.Object3D[] = [];
  private frontSteerPivots: THREE.Object3D[] = [];
  private cargoSlots: THREE.Object3D[] = [];
  private readonly packedItems = new Map<string, THREE.Object3D>();
  private headlightMaterials: THREE.MeshStandardMaterial[] = [];
  private taillightMaterials: THREE.MeshStandardMaterial[] = [];
  private readonly spotLights: THREE.SpotLight[] = [];
  private readonly spotTargets: THREE.Object3D[] = [];
  private readonly volumetricCones: THREE.Mesh[] = [];
  private readonly volumetricMats: THREE.ShaderMaterial[] = [];

  // Realistic 2D World Velocity & Dynamic Handling State
  public speed = 0; // signed forward speed m/s
  private velX = 0;
  private velZ = 0;
  private yawRate = 0;
  public steerAngle = 0;
  private wheelSpinAngle = 0;

  // Automatic / Manual 5-Speed Gearbox + Realistic Shift Jolt + Live Left-Hand Shift Animation State
  private currentGear = 1; // -1 = Reverse (Manual), 0 = Neutral, 1..5 = Forward gears
  private shiftTimer = 0;
  private shiftHandAnim = 1.0; // 0..1 visual left-hand reach-to-shifter cycle (~0.62s)
  private smoothGasPedal = 0;
  private smoothBrakePedal = 0;
  private smoothClutchPedal = 0;
  private shiftEngageKick = 0;
  private shiftJustEnded = false;
  private smoothRpm = 820;

  // Scratch vectors & quaternions for 100% pure cockpit-local, zero-GC 2-bone IK arm solver (ZERO world-space jitter!)
  private readonly ikUp = new THREE.Vector3(0, 1, 0);
  private readonly ikTargetL = new THREE.Vector3();
  private readonly ikTargetR = new THREE.Vector3();
  private readonly ikKnobTmp = new THREE.Vector3();
  private readonly ikDir = new THREE.Vector3();
  private readonly ikElbow = new THREE.Vector3();
  private readonly ikBend = new THREE.Vector3();
  private readonly ikWheelQuat = new THREE.Quaternion();
  private readonly ikShiftQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.36, 0.05, -Math.PI * 0.48));
  private readonly ikHandQuat = new THREE.Quaternion();
  private wheelVisAngle = 0;
  private wheelVisVel = 0;

  // Road-Trip Fun Extras: Cruise Control [G] & Hazard Lights [X]
  public cruiseActive = false;
  public cruiseTargetMs = 0;
  public hazardActive = false;
  public activeDriftPoints = 0;
  public isDriftingNow = false;
  private driftGraceTimer = 0;
  private hazardLight!: THREE.PointLight;
  private hazardBlinkOn = false;
  private hazardTimer = 0;

  // Spring-Damper Suspension Dynamics
  private bodyPitch = 0;
  private pitchVel = 0;
  private bodyRoll = 0;
  private rollVel = 0;
  private smoothTerrainPitch = 0;
  private garlandSwingZ = 0;
  private garlandVelZ = 0;
  private garlandSwingX = 0;
  private garlandVelX = 0;

  // Dynamic Camera & Free-Look State (Mouse Drag / Touch Drag Left-Right-Up-Down!)
  private camPosSmooth = new THREE.Vector3();
  private camLookSmooth = new THREE.Vector3();
  private cameraInitialized = false;
  private lookYaw = 0; // + = look left, - = look right
  private lookPitch = 0;
  private lookIdleTimer = 0;
  private crashShake = 0;
  private crashCooldown = 0;

  // Real-Time Working 3D Mirror Render Targets & Rear Camera
  private mirrorLeftRT: THREE.WebGLRenderTarget;
  private mirrorRightRT: THREE.WebGLRenderTarget;
  private mirrorCenterRT: THREE.WebGLRenderTarget;
  private mirrorCam = new THREE.PerspectiveCamera(54, 1.5, 0.25, 165);
  private mirrorFrameIdx = 0;
  private clusterUpdateAccum = 0;
  private contactShadowMesh!: THREE.Mesh;
  private brakeGlowMat!: THREE.MeshBasicMaterial;
  private exteriorCrawlerGhost!: THREE.Group;
  private mirrorBackseatGhost!: THREE.Group;
  private washFoamPoints!: THREE.Points;
  private washFoamTimer = 0;
  private driverAvatar!: THREE.Group;
  private driverArmsPivot!: THREE.Group;
  private driverHead!: THREE.Object3D;
  private exteriorGirlfriend!: GirlfriendRig;
  public girlfriendSeated = false;
  private exteriorBas!: FriendRig;
  private exteriorMay!: FriendRig;
  public basSeated = false;
  public maySeated = false;
  private kissAnimTimer = 0;
  private gfActivity: 'idle' | 'makeup' | 'snack' | 'hair_tuck' = 'idle';
  private gfActivityTimer = 0;
  private gfNextActivityTimer = 8.0; // first activity soon after boarding so player enjoys her lively poses!
  private gfActivityBlend = 0;
  private gfLastStartedActivity: 'makeup' | 'snack' | null = null;
  private readonly gfTargetL = new THREE.Vector3();
  private readonly gfTargetR = new THREE.Vector3();
  private readonly gfPoleL = new THREE.Vector3(0.32, 0.14, 0.08);
  private readonly gfPoleR = new THREE.Vector3(-0.32, 0.14, 0.08);
  private dirtOverlayGroup!: THREE.Group;
  private dirtMat!: THREE.MeshStandardMaterial;
  private soapOverlayGroup!: THREE.Group;
  private soapMat!: THREE.MeshStandardMaterial;
  private liveWashActive = false;
  private liveWashStage: 'hose_soak' | 'sponge' | 'hose_rinse' = 'hose_soak';
  private liveWashPct = 0;
  private liveWashSpraying = false;
  private dirtAccumTick = 0;
  private plateCanvas!: HTMLCanvasElement;
  private plateTex!: THREE.CanvasTexture;
  private frontPlateMesh!: THREE.Group;
  private rearPlateMesh!: THREE.Group;
  private engineSmokePoints!: THREE.Points;
  private exhaustFlameMesh!: THREE.Mesh;
  private exhaustFlameTimer = 0;
  private wheelSprayPoints!: THREE.Points;
  private turnSignalLight!: THREE.PointLight;
  private turnBlinkTimer = 0;
  private turnBlinkOn = false;
  public nosHeldTouch = false;
  private prevThrottleHigh = false;
  private blowOffCooldown = 0;

  constructor(scene: THREE.Scene) {
    // Park cleanly under the sunlit carport facing the main road (-X)
    this.root.position.set(11.4, 0, 5.0);
    this.root.rotation.y = -Math.PI / 2;
    this.root.add(this.chassisGroup);
    scene.add(this.root);

    // Soft Blob Contact Shadow directly underneath the vehicle -> grounded realism even in Low graphics mode!
    const sc = document.createElement('canvas');
    sc.width = 128;
    sc.height = 128;
    const sctx = sc.getContext('2d')!;
    const sg = sctx.createRadialGradient(64, 64, 16, 64, 64, 60);
    sg.addColorStop(0, 'rgba(0,0,0,0.62)');
    sg.addColorStop(0.65, 'rgba(0,0,0,0.32)');
    sg.addColorStop(1, 'rgba(0,0,0,0.0)');
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 128, 128);
    this.contactShadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 5.6),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(sc),
        transparent: true,
        depthWrite: false,
      })
    );
    this.contactShadowMesh.rotation.x = -Math.PI / 2;
    this.contactShadowMesh.position.y = 0.055;
    this.root.add(this.contactShadowMesh);

    // Subtle Additive Red Brake-Light Asphalt Reflection Glow behind rear bumper!
    const bgc = document.createElement('canvas');
    bgc.width = 128;
    bgc.height = 128;
    const bgctx = bgc.getContext('2d')!;
    const brg = bgctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    brg.addColorStop(0, 'rgba(255,48,32,0.85)');
    brg.addColorStop(0.55, 'rgba(220,24,18,0.28)');
    brg.addColorStop(1, 'rgba(220,24,18,0.0)');
    bgctx.fillStyle = brg;
    bgctx.fillRect(0, 0, 128, 128);
    this.brakeGlowMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(bgc),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brakeGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.8), this.brakeGlowMat);
    brakeGlow.rotation.x = -Math.PI / 2;
    brakeGlow.position.set(0, 0.08, -3.2);
    this.root.add(brakeGlow);

    this.mirrorLeftRT = new THREE.WebGLRenderTarget(256, 160, { depthBuffer: true });
    this.mirrorRightRT = new THREE.WebGLRenderTarget(256, 160, { depthBuffer: true });
    this.mirrorCenterRT = new THREE.WebGLRenderTarget(384, 112, { depthBuffer: true });

    this.setupHeadlightSpots();
    this.hazardLight = new THREE.PointLight(0xffa726, 0, 14, 1.5);
    this.hazardLight.position.set(0, 1.05, 0);
    this.root.add(this.hazardLight);

    // Exterior Hood/Windshield Crawler (visible in 3rd-person Chase view!) + Mirror Backseat Ghost (shows inside Center Mirror!)
    this.exteriorCrawlerGhost = buildThaiGhostMesh('crawler');
    this.exteriorCrawlerGhost.scale.setScalar(1.15);
    this.exteriorCrawlerGhost.rotation.y = Math.PI;
    this.exteriorCrawlerGhost.visible = false;
    this.chassisGroup.add(this.exteriorCrawlerGhost);

    this.mirrorBackseatGhost = buildThaiGhostMesh('bust');
    this.mirrorBackseatGhost.scale.setScalar(1.2);
    this.mirrorBackseatGhost.visible = false;
    this.chassisGroup.add(this.mirrorBackseatGhost);

    // 3D Car Wash Shimmering Soap Foam Spray Cloud around vehicle!
    const fPos = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      fPos[i * 3] = (Math.random() - 0.5) * 3.0;
      fPos[i * 3 + 1] = 0.4 + Math.random() * 2.1;
      fPos[i * 3 + 2] = (Math.random() - 0.5) * 5.2;
    }
    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
    this.washFoamPoints = new THREE.Points(
      fGeo,
      new THREE.PointsMaterial({ color: 0xe6f8ff, size: 0.42, transparent: true, opacity: 0.85, depthWrite: false })
    );
    this.washFoamPoints.visible = false;
    this.root.add(this.washFoamPoints);

    // Sculpted Seated 3D Player Driver Avatar (Clearly visible sitting & steering inside the cab/moto in Chase views!)
    this.buildSeatedDriverAvatar();
    this.exteriorGirlfriend = buildGirlfriendRig(true);
    this.exteriorGirlfriend.root.visible = false;
    this.chassisGroup.add(this.exteriorGirlfriend.root);
    this.exteriorBas = buildFriendRig('bas', true);
    this.exteriorBas.root.visible = false;
    this.exteriorMay = buildFriendRig('may', true);
    this.exteriorMay.root.visible = false;
    this.chassisGroup.add(this.exteriorBas.root, this.exteriorMay.root);
    this.buildDirtOverlay();
    this.buildGrand2VehicleFX();

    this.loadVehicle(gameStore.getState().selectedVehicleId);
  }

  private buildGrand2VehicleFX(): void {
    // 1. Photorealistic 3D Thai License Plate Assemblies (512x224 High-DPI + Dark Molded Frame + Chrome Bolts!)
    this.plateCanvas = document.createElement('canvas');
    this.plateCanvas.width = 512;
    this.plateCanvas.height = 224;
    drawThaiLicensePlate(this.plateCanvas, gameStore.getState().licensePlate);
    this.plateTex = new THREE.CanvasTexture(this.plateCanvas);
    this.plateTex.colorSpace = THREE.SRGBColorSpace;
    this.plateTex.anisotropy = 4;

    this.frontPlateMesh = createLicensePlateAssembly(this.plateTex);
    this.rearPlateMesh = createLicensePlateAssembly(this.plateTex);
    this.rearPlateMesh.rotation.y = Math.PI; // Faces cleanly backward (-Z) so rear typography is 100% crisp & un-mirrored!
    this.chassisGroup.add(this.frontPlateMesh, this.rearPlateMesh);

    // 2. Engine Damage Hood White Smoke (Appears automatically when vehicleHealth < 40%!)
    const sPos = new Float32Array(24 * 3);
    for (let i = 0; i < 24; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 0.7;
      sPos[i * 3 + 1] = 1.15 + Math.random() * 1.3;
      sPos[i * 3 + 2] = 1.7 + (Math.random() - 0.5) * 0.6;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.engineSmokePoints = new THREE.Points(
      sGeo,
      new THREE.PointsMaterial({ color: 0xe5e7eb, size: 0.45, transparent: true, opacity: 0.68, depthWrite: false })
    );
    this.engineSmokePoints.visible = false;
    this.chassisGroup.add(this.engineSmokePoints);

    // 3. Exhaust Backfire & Blue NOS Jet Flame at Rear Tailpipe!
    this.exhaustFlameMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.56, 8),
      new THREE.MeshBasicMaterial({ color: 0xff7b24, transparent: true, opacity: 0.92 })
    );
    this.exhaustFlameMesh.rotation.x = -Math.PI / 2;
    this.exhaustFlameMesh.position.set(-0.56, 0.36, -2.56);
    this.exhaustFlameMesh.visible = false;
    this.chassisGroup.add(this.exhaustFlameMesh);

    // 4. Dynamic Rear Wheel Spray (Mud/Dust on Dirt, Water Mist in Rain/Storm!)
    const wPos = new Float32Array(30 * 3);
    for (let i = 0; i < 30; i++) {
      const side = i % 2 === 0 ? -0.82 : 0.82;
      wPos[i * 3] = side + (Math.random() - 0.5) * 0.35;
      wPos[i * 3 + 1] = 0.15 + Math.random() * 0.65;
      wPos[i * 3 + 2] = -1.75 - Math.random() * 1.4;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    this.wheelSprayPoints = new THREE.Points(
      wGeo,
      new THREE.PointsMaterial({ color: 0xd0e4f2, size: 0.32, transparent: true, opacity: 0.55, depthWrite: false })
    );
    this.wheelSprayPoints.visible = false;
    this.chassisGroup.add(this.wheelSprayPoints);

    // 5. Amber Turn Signal Glow Light
    this.turnSignalLight = new THREE.PointLight(0xffa726, 0, 10, 1.6);
    this.turnSignalLight.position.set(0, 0.95, 1.5);
    this.chassisGroup.add(this.turnSignalLight);
  }

  public updateLicensePlate(cfg: LicensePlateConfig): void {
    if (!this.plateCanvas || !this.plateTex) return;
    drawThaiLicensePlate(this.plateCanvas, cfg);
    this.plateTex.needsUpdate = true;
  }

  public teleportTo(x: number, z: number): void {
    const ry = Math.max(0.1, getTerrainHeight(x, z)) + 0.1;
    this.root.position.set(x, ry, z);
    this.root.rotation.set(0, 0, 0);
    this.velX = 0;
    this.velZ = 0;
    this.speed = 0;
    this.yawRate = 0;
    this.steerAngle = 0;
    this.resetCameraLook();
  }

  private buildSeatedDriverAvatar(): void {
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xe6be9a, roughness: 0.72 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0xc85a32, roughness: 0.8 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x263240, roughness: 0.85 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.88 });

    // Seated torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.22), shirt);
    torso.position.set(0, -0.34, -0.06);
    torso.rotation.x = -0.14;
    torso.castShadow = true;
    g.add(torso);

    // Properly Seated Thighs resting cleanly ON TOP of the seat cushion + knees + lower shins + sneakers (ZERO sinking into seat!)
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.78 });
    for (const sx of [-0.105, 0.105]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.30, 8, 10), pants);
      thigh.rotation.x = Math.PI / 2 - 0.08;
      thigh.position.set(sx, -0.46, 0.15);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), pants);
      knee.position.set(sx, -0.48, 0.30);
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.30, 8, 10), pants);
      shin.position.set(sx, -0.65, 0.34);
      shin.rotation.x = 0.24;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.055, 0.17), shoeMat);
      shoe.position.set(sx, -0.80, 0.41);
      g.add(thigh, knee, shin, shoe);
    }

    // Neck + Head + Natural Layered Non-Clipping Short Hairstyle (larger crown tilted cleanly back above forehead!)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, -0.06, -0.02);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.08, 8), skin);
    neck.position.y = -0.03;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.118, 14, 12), skin);
    head.position.y = 0.08;
    head.scale.set(0.95, 1.06, 0.98);
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.132, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hair
    );
    hairCrown.scale.set(0.98, 1.08, 1.02);
    hairCrown.position.set(0, 0.095, -0.015);
    hairCrown.rotation.x = -0.32;
    // Soft side hair locks & nape volume so head looks natural from behind and sides!
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), hair);
    hairBack.scale.set(1.02, 0.95, 0.72);
    hairBack.position.set(0, 0.075, -0.048);
    const hairTopSweep = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), hair);
    hairTopSweep.scale.set(1.38, 0.52, 1.15);
    hairTopSweep.position.set(0.01, 0.188, 0.022);
    hairTopSweep.rotation.set(0.14, 0, -0.12);
    headPivot.add(neck, head, hairCrown, hairBack, hairTopSweep);
    g.add(headPivot);
    this.driverHead = headPivot;

    // Articulated Arms reaching forward to grip steering wheel / handlebars!
    const armsPivot = new THREE.Group();
    armsPivot.position.set(0, -0.22, 0.02);
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.44, 8), shirt);
      arm.rotation.x = Math.PI / 2 - 0.18;
      arm.rotation.z = sx * -0.18;
      arm.position.set(sx * 0.2, -0.02, 0.19);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skin);
      hand.position.set(sx * 0.16, -0.05, 0.38);
      armsPivot.add(arm, hand);
    }
    g.add(armsPivot);
    this.driverArmsPivot = armsPivot;

    g.visible = false;
    this.driverAvatar = g;
    this.chassisGroup.add(g);
  }

  private buildDirtOverlay(): void {
    const dc = document.createElement('canvas');
    dc.width = 256;
    dc.height = 128;
    const ctx = dc.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 240; i++) {
      const x = (i * 47 + (i % 7) * 19) % 256;
      const y = 42 + ((i * 31) % 84);
      const r = 4 + (i % 14);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(94, 66, 36, 0.88)' : 'rgba(124, 94, 58, 0.72)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const dirtTex = new THREE.CanvasTexture(dc);
    this.dirtMat = new THREE.MeshStandardMaterial({
      map: dirtTex,
      transparent: true,
      opacity: 0,
      roughness: 0.98,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const dg = new THREE.Group();
    const leftMud = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.68), this.dirtMat);
    leftMud.rotation.y = Math.PI / 2;
    leftMud.position.set(1.02, 0.62, 0);
    const rightMud = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.68), this.dirtMat);
    rightMud.rotation.y = -Math.PI / 2;
    rightMud.position.set(-1.02, 0.62, 0);
    const frontMud = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.56), this.dirtMat);
    frontMud.position.set(0, 0.56, 2.38);
    const rearMud = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.56), this.dirtMat);
    rearMud.rotation.y = Math.PI;
    rearMud.position.set(0, 0.56, -2.38);
    dg.add(leftMud, rightMud, frontMud, rearMud);
    this.dirtOverlayGroup = dg;
    this.chassisGroup.add(dg);

    // 3D Real Clinging Bubbly White Soap Foam Overlay (wraps YOUR REAL 3D VEHICLE during live Car Wash Stage 2 -> rinses off in Stage 3!)
    const fc = document.createElement('canvas');
    fc.width = 256;
    fc.height = 128;
    const fctx = fc.getContext('2d')!;
    fctx.clearRect(0, 0, 256, 128);
    for (let i = 0; i < 210; i++) {
      const x = (i * 53 + (i % 11) * 17) % 256;
      const y = (i * 29 + (i % 7) * 13) % 128;
      const r = 6 + (i % 16);
      fctx.fillStyle = i % 2 === 0 ? 'rgba(248, 252, 255, 0.94)' : 'rgba(218, 240, 255, 0.82)';
      fctx.beginPath();
      fctx.arc(x, y, r, 0, Math.PI * 2);
      fctx.fill();
    }
    const soapTex = new THREE.CanvasTexture(fc);
    this.soapMat = new THREE.MeshStandardMaterial({
      map: soapTex,
      transparent: true,
      opacity: 0,
      roughness: 0.45,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const sg = new THREE.Group();
    const sLeft = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), this.soapMat);
    sLeft.rotation.y = Math.PI / 2;
    sLeft.position.set(1.04, 0.92, 0);
    const sRight = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), this.soapMat);
    sRight.rotation.y = -Math.PI / 2;
    sRight.position.set(-1.04, 0.92, 0);
    const sHood = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 3.8), this.soapMat);
    sHood.rotation.x = -Math.PI / 2;
    sHood.position.set(0, 1.38, 0.1);
    const sFront = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.78), this.soapMat);
    sFront.position.set(0, 0.76, 2.41);
    sg.add(sLeft, sRight, sHood, sFront);
    sg.visible = false;
    this.soapOverlayGroup = sg;
    this.chassisGroup.add(sg);
  }

  public setLiveCarWashState(
    active: boolean,
    stage: 'hose_soak' | 'sponge' | 'hose_rinse' = 'hose_soak',
    pct = 0,
    isSpraying = false
  ): void {
    this.liveWashActive = active;
    this.liveWashStage = stage;
    this.liveWashPct = pct;
    this.liveWashSpraying = isSpraying;
    if (!active && this.soapOverlayGroup) {
      this.soapOverlayGroup.visible = false;
      this.soapMat.opacity = 0;
    }
  }

  public toggleCruise(): boolean {
    if (this.cruiseActive) {
      this.cruiseActive = false;
      return false;
    }
    if (this.speed < 6.5) return false;
    this.cruiseActive = true;
    this.cruiseTargetMs = this.speed;
    return true;
  }

  public toggleHazard(): boolean {
    this.hazardActive = !this.hazardActive;
    if (!this.hazardActive) {
      this.hazardLight.intensity = 0;
      this.hazardBlinkOn = false;
    }
    return this.hazardActive;
  }

  public updateHazardBlink(dt: number): boolean {
    if (!this.hazardActive) return false;
    this.hazardTimer += dt;
    if (this.hazardTimer >= 0.48) {
      this.hazardTimer = 0;
      this.hazardBlinkOn = !this.hazardBlinkOn;
      this.hazardLight.intensity = this.hazardBlinkOn ? 3.8 : 0;
      return this.hazardBlinkOn;
    }
    return false;
  }

  public resetCameraLook(): void {
    this.lookYaw = 0;
    this.lookPitch = 0;
    this.lookIdleTimer = 0;
  }

  public unstuckToRoad(): void {
    const z = THREE.MathUtils.clamp(this.root.position.z, WORLD_Z_MIN + 10, WORLD_Z_MAX - 25);
    const rx = getRoadCenterX(z) - 2.6;
    const ry = Math.max(0, getTerrainHeight(rx, z)) + 0.08;
    this.root.position.set(rx, ry, z);
    this.root.rotation.set(0, 0, 0); // face north along Highway 104
    this.velX = 0;
    this.velZ = 0;
    this.speed = 0;
    this.yawRate = 0;
    this.steerAngle = 0;
    this.resetCameraLook();
  }

  /**
   * Renders live, real-world rear reflections onto the 3D Left Side Mirror, Right Side Mirror,
   * and Center Rearview Mirror inside the vehicle cockpit!
   */
  /**
   * Pre-compiles cockpitRig shaders & all 3 mirror WebGLRenderTargets ONCE during the Boot Loading Screen
   * so pressing [C] to switch Chase <-> 1st-Person Cockpit is 100% INSTANT (0ms freeze)!
   */
  public warmUpCockpit(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    const rig = this.cockpitRig;
    if (!rig) return;
    const prevVis = rig.group.visible;
    rig.group.visible = true;
    this.root.updateMatrixWorld(true);
    const prevRT = renderer.getRenderTarget();
    const prevAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    try {
      for (const rt of [this.mirrorLeftRT, this.mirrorRightRT, this.mirrorCenterRT]) {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, this.mirrorCam);
      }
    } catch {
      // ignore if context lost
    }
    renderer.setRenderTarget(prevRT);
    renderer.shadowMap.autoUpdate = prevAuto;
    rig.group.visible = prevVis;
  }

  public renderMirrors(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    quality: 'low' | 'medium' | 'high'
  ): void {
    const rig = this.cockpitRig;
    if (!rig || !rig.group.visible) return;

    const prevRT = renderer.getRenderTarget();
    const prevAutoUpdate = renderer.shadowMap.autoUpdate;
    const prevRigVis = rig.group.visible;
    const prevModelVis = this.activeModel ? this.activeModel.visible : false;

    renderer.shadowMap.autoUpdate = false;
    rig.group.visible = false;
    // Hide own chassis briefly so rear-facing mirror cameras never get blocked by own cab/cargo!
    if (this.activeModel) this.activeModel.visible = false;

    const renderOne = (
      rt: THREE.WebGLRenderTarget,
      localPos: [number, number, number],
      lookLocal: [number, number, number],
      fov: number,
      aspect: number
    ) => {
      this.mirrorCam.fov = fov;
      this.mirrorCam.aspect = aspect;
      this.mirrorCam.updateProjectionMatrix();
      this.mirrorCam.position.set(localPos[0], localPos[1], localPos[2]).applyMatrix4(this.root.matrixWorld);
      const target = new THREE.Vector3(lookLocal[0], lookLocal[1], lookLocal[2]).applyMatrix4(this.root.matrixWorld);
      this.mirrorCam.lookAt(target);
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, this.mirrorCam);
    };

    // Stagger mirror updates gently so cockpit FPS stays silky smooth (45-60 FPS)!
    // Low updates 1 mirror every 3rd frame; Medium/High update 1 mirror every frame round-robin.
    const tick = this.mirrorFrameIdx++;
    const step = quality === 'low' ? tick % 9 : tick % 3;
    const renderLeft = step === 0;
    const renderRight = quality === 'low' ? step === 3 : step === 1;
    const renderCenter = quality === 'low' ? step === 6 : step === 2;
    const rearY = this.activeSpec.isMoto ? 1.38 : Math.max(1.58, this.activeSpec.hoodCamLocal[1] + 0.06);
    const sideX = this.activeSpec.isMoto ? 0.65 : 1.15;
    const sideY = this.activeSpec.isMoto ? 1.26 : 1.24;

    if (renderLeft) {
      renderOne(this.mirrorLeftRT, [sideX, sideY, 0.42], [sideX + 2.2, sideY - 0.25, -30], 42, 206 / 124);
    }
    if (renderRight) {
      renderOne(this.mirrorRightRT, [-sideX, sideY, 0.42], [-sideX - 2.2, sideY - 0.25, -30], 42, 184 / 112);
    }
    if (renderCenter && !this.activeSpec.isMoto) {
      renderOne(this.mirrorCenterRT, [0, rearY, -1.8], [0, rearY - 0.28, -34], 40, 278 / 72);
    }

    rig.group.visible = prevRigVis;
    if (this.activeModel) this.activeModel.visible = prevModelVis;
    renderer.setRenderTarget(prevRT);
    renderer.shadowMap.autoUpdate = prevAutoUpdate;
  }

  private setupHeadlightSpots(): void {
    const coneGeo = new THREE.CylinderGeometry(0.14, 2.35, 16, 14, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    coneGeo.translate(0, 0, 8.0);

    for (const sx of [-0.65, 0.65]) {
      const spot = new THREE.SpotLight(0xfff1d6, 0, 65, Math.PI * 0.25, 0.52, 1.3);
      spot.position.set(sx, 1.04, 2.48);
      const target = new THREE.Object3D();
      target.position.set(sx * 0.85, 0.2, 24);
      this.chassisGroup.add(target);
      spot.target = target;
      this.chassisGroup.add(spot);
      this.spotLights.push(spot);
      this.spotTargets.push(target);

      // Soft additive volumetric headlight cone (visible cleanly when headlights are turned on!)
      const vMat = createVolumetricConeMaterial(0xfff0cc, 0.0);
      const cone = new THREE.Mesh(coneGeo, vMat);
      cone.position.set(sx, 1.02, 2.52);
      cone.rotation.x = 0.06;
      cone.visible = false;
      this.chassisGroup.add(cone);
      this.volumetricCones.push(cone);
      this.volumetricMats.push(vMat);
    }
  }

  public setCockpitGpsCanvas(canvas: HTMLCanvasElement): void {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.cockpitGpsTexture = tex;
    this.rebuildCockpitRig();
  }

  public markCockpitGpsDirty(): void {
    if (this.cockpitGpsTexture) {
      this.cockpitGpsTexture.needsUpdate = true;
    }
  }

  public getCockpitPhoneMesh(): THREE.Mesh | null {
    if (!this.cockpitRig || !this.cockpitRig.group.visible) return null;
    return this.cockpitRig.phoneScreenMesh;
  }

  public getCockpitRadioMesh(): THREE.Mesh | null {
    if (!this.cockpitRig || !this.cockpitRig.group.visible) return null;
    return this.cockpitRig.radioScreenMesh;
  }

  public getCockpitGirlfriendRoot(): THREE.Object3D | null {
    if (!this.cockpitRig || !this.cockpitRig.group.visible || !this.girlfriendSeated) return null;
    return this.cockpitRig.passengerGirlfriend?.root ?? null;
  }

  public triggerGirlfriendKiss(): boolean {
    if (!this.girlfriendSeated || this.kissAnimTimer > 0.1) return false;
    this.kissAnimTimer = 2.6;
    this.gfActivity = 'idle';
    this.gfActivityTimer = 0;
    return true;
  }

  public isGirlfriendDoingMakeup(): boolean {
    return this.girlfriendSeated && this.gfActivity === 'makeup' && this.gfActivityTimer > 0.2;
  }

  public consumeGirlfriendActivityTrigger(): 'makeup' | 'snack' | null {
    const v = this.gfLastStartedActivity;
    this.gfLastStartedActivity = null;
    return v;
  }

  public updateRadioScreen(
    playing: boolean,
    stationName: string,
    freq: string,
    accentHex: string,
    clockText: string,
    elapsed: number
  ): void {
    const rig = this.cockpitRig;
    if (!rig || !rig.group.visible || !rig.radioCanvas || !rig.radioTex) return;
    drawRadioScreen(rig.radioCanvas, playing, stationName, freq, accentHex, clockText, elapsed);
    rig.radioTex.needsUpdate = true;
  }

  private rebuildCockpitRig(): void {
    if (this.cockpitRig) {
      this.chassisGroup.remove(this.cockpitRig.group);
      this.cockpitRig = null;
    }
    if (!this.cockpitGpsTexture) return;
    const rig = buildCockpitRig(
      this.activeSpec.isMoto,
      this.cockpitGpsTexture,
      this.activeSpec.id === 'police_pickup'
    );
    rig.mirrorLeftMat.uniforms.tMirror.value = this.mirrorLeftRT.texture;
    rig.mirrorRightMat.uniforms.tMirror.value = this.mirrorRightRT.texture;
    rig.mirrorCenterMat.uniforms.tMirror.value = this.mirrorCenterRT.texture;
    const [hx, hy, hz] = this.activeSpec.hoodCamLocal;
    rig.group.position.set(hx, hy, hz);
    rig.group.visible = false;
    rig.applyInteriorCustomization?.(
      gameStore.getState().interiorCustom,
      gameStore.getState().dashboardOrnament
    );
    this.chassisGroup.add(rig.group);
    this.cockpitRig = rig;
  }

  public applyInteriorCustomization(): void {
    const s = gameStore.getState();
    this.cockpitRig?.applyInteriorCustomization?.(s.interiorCustom, s.dashboardOrnament);
  }

  public positionGarageInteriorCamera(camera: THREE.PerspectiveCamera, focusPart = 'overview'): void {
    const [hx, hy, hz] = this.activeSpec.hoodCamLocal;
    // Smart Close-Up Focus Camera per interior slot, shifted cleanly into the LEFT open 60% of the screen
    // so the right-side Garage Drawer NEVER blocks the steering wheel, gauges, screen, shifter, cup or charm!
    const presets: Record<string, { eye: [number, number, number]; look: [number, number, number]; fov: number }> = {
      overview: { eye: [-0.08, -0.02, -0.14], look: [0.34, -0.22, 0.44], fov: 60 },
      steering: { eye: [-0.10, -0.10, -0.10], look: [0.09, -0.23, 0.34], fov: 50 },
      cluster:  { eye: [-0.04, -0.12, -0.02], look: [0.07, -0.19, 0.51], fov: 44 },
      screen:   { eye: [0.36, -0.12, -0.08],  look: [0.56, -0.22, 0.39], fov: 48 },
      shifter:  { eye: [0.18, -0.12, -0.12],  look: [0.42, -0.39, 0.22], fov: 48 },
      mirror:   { eye: [0.22, 0.12, -0.06],   look: [0.42, 0.08, 0.47],  fov: 46 },
      cup:      { eye: [0.22, -0.14, -0.26],  look: [0.49, -0.40, 0.06], fov: 48 },
      ornament: { eye: [0.64, -0.10, -0.04],  look: [0.89, -0.24, 0.50], fov: 46 },
    };
    const p = presets[focusPart] ?? presets.overview;
    const localEye = new THREE.Vector3(hx + p.eye[0], hy + p.eye[1], hz + p.eye[2]);
    const localLook = new THREE.Vector3(hx + p.look[0], hy + p.look[1], hz + p.look[2]);
    this.root.updateMatrixWorld(true);
    camera.position.copy(localEye.applyMatrix4(this.root.matrixWorld));
    camera.lookAt(localLook.applyMatrix4(this.root.matrixWorld));
    camera.fov = p.fov;
    camera.updateProjectionMatrix();
  }

  private setupLoadedModel(model: THREE.Group, vehicleId: VehicleId): void {
    this.windshieldMeshes = [];
    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        const mat = obj.material;
        if (obj.name.startsWith('Glass_')) {
          obj.material = new THREE.MeshPhysicalMaterial({
            color: 0x16242f,
            roughness: 0.04,
            metalness: 0.18,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            reflectivity: 0.98,
            envMapIntensity: 1.95,
            transparent: true,
            opacity: 0.56,
          });
          this.windshieldMeshes.push(obj);
        } else if (
          obj.name.startsWith('Interior_') ||
          obj.name.startsWith('Int_') ||
          obj.name === 'SteeringWheel' ||
          obj.name.startsWith('Mirror_') ||
          obj.name.startsWith('Pillar_A') ||
          obj.name.startsWith('Pillar_B') ||
          obj.name === 'Chassis_Upper' ||
          obj.name === 'Chassis_Greenhouse' ||
          obj.name === 'Chassis_RoofCap' ||
          obj.name === 'Chassis_Roof' ||
          obj.name === 'Chassis_Body' ||
          obj.name === 'Chassis_Lower' ||
          obj.name === 'Body_Lower' ||
          obj.name === 'Chassis_Body_FrontCab' ||
          obj.name === 'Chassis_CabBackLower' ||
          obj.name.startsWith('Trim_WinFrame')
        ) {
          // Hide solid exterior/placeholder cab shell meshes so cockpit view is 100% clear on ALL 4 closed vehicles!
          this.windshieldMeshes.push(obj);
        } else if (mat instanceof THREE.MeshStandardMaterial) {
          if (obj.name.startsWith('Light_Head') || obj.name === 'Light_RoofBarLens') {
            this.headlightMaterials.push(mat);
          } else if (obj.name.startsWith('Light_Tail')) {
            this.taillightMaterials.push(mat);
          }
        }
      }
    });

    this.activeModel = model;
    this.chassisGroup.add(model);

    // Wire up wheels from Blender or Procedural hierarchy (Wheel_FL/FR/RL/RR)
    for (const wName of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']) {
      const wObj = model.getObjectByName(wName);
      if (!wObj || !wObj.parent) continue;

      if (wName === 'Wheel_FL' || wName === 'Wheel_FR') {
        const pivot = new THREE.Group();
        pivot.name = `${wName}_SteerPivot`;
        pivot.position.copy(wObj.position);
        wObj.parent.add(pivot);
        wObj.position.set(0, 0, 0);
        pivot.add(wObj);
        this.frontSteerPivots.push(pivot);
      }
      this.wheelSpinners.push(wObj);
    }

    // Gather Cargo Slots & re-attach packed gear
    for (let i = 1; i <= 4; i++) {
      const slot = model.getObjectByName(`Bed_CargoSlot_${i}`);
      if (slot) this.cargoSlots.push(slot);
    }

    let idx = 0;
    for (const itemMesh of this.packedItems.values()) {
      this.placeMeshInSlot(itemMesh, idx++);
    }

    this.rebuildCockpitRig();
    this.applyCustomization(gameStore.getState().custom, vehicleId);
    this.syncLights(gameStore.getState().headlights, false);
  }

  public applyCustomization(custom: VehicleCustomConfig, vehicleId = this.activeSpec.id): void {
    const isPolicePickup = vehicleId === 'police_pickup';
    const paintColor = new THREE.Color(isPolicePickup ? '#6e1423' : custom.paintHex);
    const rimColor = new THREE.Color(isPolicePickup ? '#d4dce4' : custom.rimHex);
    const metalness = isPolicePickup ? 0.62 : custom.finish === 'metallic' ? 0.72 : custom.finish === 'gloss' ? 0.24 : 0.06;
    const roughness = isPolicePickup ? 0.18 : custom.finish === 'matte' ? 0.78 : custom.finish === 'gloss' ? 0.12 : 0.24;
    const clearcoat = !isPolicePickup && custom.finish === 'matte' ? 0.10 : 1.0;
    const clearcoatRoughness = !isPolicePickup && custom.finish === 'matte' ? 0.65 : 0.055;

    // Suspension Lift Kit height offset (skipped on motorcycle)
    this.chassisGroup.position.y = custom.liftKit && !this.activeSpec.isMoto ? 0.14 : 0;

    if (this.activeModel) {
      this.activeModel.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const origMats = Array.isArray(obj.material) ? obj.material : [obj.material];
        let upgraded = false;
        const nextMats = origMats.map((m) => {
          if (!(m instanceof THREE.MeshStandardMaterial)) return m;
          const mName = m.name || '';
          const oName = obj.name || '';
          if (
            mName.startsWith('CarPaint') ||
            oName.startsWith('Body_') ||
            oName.startsWith('Chassis_') ||
            oName.startsWith('Hood') ||
            oName.startsWith('Cab_') ||
            oName.startsWith('Bed_') ||
            oName.startsWith('Door_')
          ) {
            if (!oName.includes('Glass') && !oName.includes('Light') && !oName.includes('Trim') && !oName.includes('CargoSlot')) {
              // Upgrade standard car paint to Showroom Multi-Layer Clearcoat MeshPhysicalMaterial!
              if (m instanceof THREE.MeshPhysicalMaterial) {
                m.color.copy(paintColor);
                m.metalness = metalness;
                m.roughness = roughness;
                m.clearcoat = clearcoat;
                m.clearcoatRoughness = clearcoatRoughness;
                m.envMapIntensity = 1.78;
                m.needsUpdate = true;
                return m;
              }
              upgraded = true;
              const phys = new THREE.MeshPhysicalMaterial({
                name: m.name || 'CarPaint_Clearcoat',
                color: paintColor.clone(),
                map: m.map,
                normalMap: m.normalMap,
                roughnessMap: m.roughnessMap,
                metalness,
                roughness,
                clearcoat,
                clearcoatRoughness,
                reflectivity: 0.96,
                ior: 1.52,
                envMapIntensity: 1.78,
              });
              return phys;
            }
          } else if (mName.includes('Rim') || oName.endsWith('_Rim') || oName.includes('Spoke')) {
            m.color.copy(rimColor);
            m.metalness = Math.max(m.metalness, 0.90);
            m.roughness = Math.min(m.roughness, 0.18);
            m.envMapIntensity = 1.72;
            m.needsUpdate = true;
          }
          return m;
        });
        if (upgraded) {
          obj.material = Array.isArray(obj.material) ? nextMats : nextMats[0];
        }
      });
    }

    // Rebuild Modular 3D Accessories OR Authentic Royal Thai Highway Police Pickup Kit!
    if (this.customAccGroup) {
      this.chassisGroup.remove(this.customAccGroup);
      this.customAccGroup = null;
    }
    if (this.policePickupKit) {
      this.chassisGroup.remove(this.policePickupKit.group);
      this.policePickupKit = null;
    }
    if (isPolicePickup) {
      this.policePickupKit = buildThaiPolicePickupKit();
      this.chassisGroup.add(this.policePickupKit.group);
      this.updateLicensePlate({ text: 'ตราโล่ 191', province: 'ตำรวจทางหลวง', goldStyle: false });
    } else {
      const acc = buildCustomAccessories(vehicleId, custom);
      this.chassisGroup.add(acc);
      this.customAccGroup = acc;
      this.updateLicensePlate(gameStore.getState().licensePlate);
    }
  }

  public loadVehicle(vehicleId: VehicleId): void {
    const spec = VEHICLE_CATALOG[vehicleId];
    this.activeSpec = spec;
    const myGen = ++this.loadGeneration;

    // Detach any already-packed 3D items safely so we can re-attach them to the new vehicle!
    for (const itemMesh of this.packedItems.values()) {
      itemMesh.parent?.remove(itemMesh);
    }

    // Clear and properly dispose old vehicle GPU buffers to prevent VRAM leaks
    if (this.activeModel) {
      this.activeModel.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of mats) m?.dispose?.();
        }
      });
      this.chassisGroup.remove(this.activeModel);
      this.activeModel = null;
    }
    this.wheelSpinners = [];
    this.frontSteerPivots = [];
    this.cargoSlots = [];
    this.headlightMaterials = [];
    this.taillightMaterials = [];
    this.windshieldMeshes = [];

    // Position seated driver avatar cleanly at this vehicle's driver seat!
    const [hx, hy, hz] = spec.hoodCamLocal;
    if (this.driverAvatar) {
      this.driverAvatar.position.set(hx, hy - 0.05, hz - (spec.isMoto ? 0.16 : 0.04));
      this.driverAvatar.scale.setScalar(spec.isMoto ? 0.96 : 1.0);
    }
    if (this.exteriorGirlfriend) {
      // Position girlfriend cleanly ON TOP of the left passenger seat (or pillion seat on motorcycle!)
      this.exteriorGirlfriend.root.position.set(
        spec.isMoto ? 0 : hx + 0.72,
        hy - 0.42,
        spec.isMoto ? hz - 0.62 : hz - 0.04
      );
      this.exteriorGirlfriend.root.scale.setScalar(spec.isMoto ? 0.92 : 0.98);
    }
    if (this.exteriorBas && this.exteriorMay) {
      this.exteriorBas.root.position.set(hx + 0.04, hy - 0.40, hz - 0.68);
      this.exteriorBas.root.scale.setScalar(0.95);
      this.exteriorMay.root.position.set(hx + 0.68, hy - 0.40, hz - 0.68);
      this.exteriorMay.root.scale.setScalar(0.95);
    }
    if (this.dirtOverlayGroup) {
      this.dirtOverlayGroup.scale.set(spec.isMoto ? 0.42 : 1.0, 1.0, spec.isMoto ? 0.44 : 1.0);
    }
    if (this.soapOverlayGroup) {
      this.soapOverlayGroup.scale.set(spec.isMoto ? 0.42 : 1.0, 1.0, spec.isMoto ? 0.44 : 1.0);
    }
    if (this.frontPlateMesh && this.rearPlateMesh) {
      // Exact per-vehicle bumper coordinates so BOTH front & rear Thai plates sit 100% flush OUTSIDE the bumpers (ZERO clipping!)
      const platePlacements: Record<VehicleId, { fy: number; fz: number; ry: number; rz: number; s: number }> = {
        pickup:        { fy: 0.56, fz: 2.62, ry: 0.60, rz: -2.64, s: 1.0 },
        police_pickup: { fy: 0.56, fz: 2.64, ry: 0.60, rz: -2.64, s: 1.0 },
        campervan:     { fy: 0.52, fz: 2.74, ry: 0.56, rz: -2.92, s: 1.02 },
        sedan:         { fy: 0.44, fz: 2.46, ry: 0.58, rz: -2.52, s: 0.96 },
        van:           { fy: 0.52, fz: 2.46, ry: 0.54, rz: -2.48, s: 1.0 },
        tuktuk:        { fy: 0.56, fz: 1.66, ry: 0.54, rz: -1.50, s: 0.82 },
        moto:          { fy: 0.56, fz: 1.18, ry: 0.62, rz: -1.16, s: 0.58 },
      };
      const pp = platePlacements[vehicleId];
      this.frontPlateMesh.position.set(0, pp.fy, pp.fz);
      this.frontPlateMesh.scale.setScalar(pp.s);
      this.rearPlateMesh.position.set(0, pp.ry, pp.rz);
      this.rearPlateMesh.scale.setScalar(pp.s);
    }

    // Update SpotLight & Volumetric Cone mounts + Contact Shadow scale to match this vehicle
    this.contactShadowMesh.scale.set(spec.isMoto ? 0.45 : 1.0, spec.isMoto ? 0.48 : 1.0, 1.0);
    this.spotLights.forEach((s, idx) => {
      const sx = spec.isMoto ? 0 : idx === 0 ? -0.65 : 0.65;
      s.position.set(sx, spec.headlightY, spec.headlightZ);
      const cone = this.volumetricCones[idx];
      if (cone) {
        cone.position.set(sx, spec.headlightY, spec.headlightZ + 0.04);
      }
    });

    if (!spec.modelUrl) {
      const procModel =
        vehicleId === 'moto'
          ? buildProceduralMoto()
          : vehicleId === 'tuktuk'
          ? buildProceduralTukTuk()
          : buildProceduralVan();
      this.setupLoadedModel(procModel, vehicleId);
      return;
    }

    this.gltfLoader.load(
      assetUrl(spec.modelUrl),
      (gltf) => {
        if (myGen !== this.loadGeneration) return;
        this.setupLoadedModel(gltf.scene, vehicleId);
      },
      undefined,
      (err) => {
        console.error(`Failed to load ${spec.modelUrl}:`, err);
      }
    );
  }

  private placeMeshInSlot(itemMesh: THREE.Object3D, idx: number): void {
    itemMesh.visible = true;
    itemMesh.scale.setScalar(1.0);
    const slot = this.cargoSlots[idx % Math.max(1, this.cargoSlots.length)];
    if (slot) {
      itemMesh.position.set(0, 0, 0);
      itemMesh.rotation.set(0, idx * 0.28, 0);
      slot.add(itemMesh);
    } else {
      itemMesh.position.set((idx % 2 === 0 ? -0.35 : 0.35), 0.78, -1.1 - Math.floor(idx / 2) * 0.75);
      this.chassisGroup.add(itemMesh);
    }
  }

  public attachCargoItem(itemId: string, itemMesh: THREE.Object3D): boolean {
    if (this.packedItems.has(itemId)) return false;
    const idx = this.packedItems.size;
    this.packedItems.set(itemId, itemMesh);
    this.placeMeshInSlot(itemMesh, idx);
    return true;
  }

  public getBedWorldPos(out = new THREE.Vector3()): THREE.Vector3 {
    const [x, y, z] = this.activeSpec.bedInteractLocal;
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }

  public getDriverDoorWorldPos(out = new THREE.Vector3()): THREE.Vector3 {
    const [x, y, z] = this.activeSpec.driverDoorLocal;
    return out.set(x, y, z).applyMatrix4(this.root.matrixWorld);
  }

  public getPassengerDoorWorldPos(out = new THREE.Vector3()): THREE.Vector3 {
    const [x, y, z] = this.activeSpec.driverDoorLocal;
    return out.set(-x, y, z).applyMatrix4(this.root.matrixWorld);
  }

  public setGirlfriendSeated(seated: boolean): void {
    this.girlfriendSeated = seated;
    if (this.cockpitRig?.passengerGirlfriend) {
      this.cockpitRig.passengerGirlfriend.root.visible = seated;
    }
  }

  public setFriendsSeated(bas: boolean, may: boolean): void {
    this.basSeated = bas;
    this.maySeated = may;
    if (this.cockpitRig?.backseatBas) {
      this.cockpitRig.backseatBas.root.visible = bas;
    }
    if (this.cockpitRig?.backseatMay) {
      this.cockpitRig.backseatMay.root.visible = may;
    }
  }

  public getExitPosition(out = new THREE.Vector3()): THREE.Vector3 {
    const [x, , z] = this.activeSpec.driverDoorLocal;
    return out.set(x - 0.35, 0.0, z).applyMatrix4(this.root.matrixWorld);
  }

  public syncLights(headlightsOn: boolean, braking: boolean): void {
    const custom = gameStore.getState().custom;
    const hlDef = HEADLIGHT_STYLES.find((h) => h.id === custom.headlightStyle) ?? HEADLIGHT_STYLES[0];
    const beamColor = new THREE.Color(hlDef.color);
    const roofBoost = custom.roofLightStyle === 'ledbar' ? 1.45 : custom.roofLightStyle === 'pods4' || custom.spotlights ? 1.25 : 1.0;
    const spotIntensity = headlightsOn ? 48 * roofBoost : 0;
    for (const s of this.spotLights) {
      s.intensity = spotIntensity;
      s.color.copy(beamColor);
    }
    const isMoto = this.activeSpec.isMoto;
    this.volumetricCones.forEach((c, idx) => {
      c.visible = headlightsOn && (!isMoto || idx === 0);
      this.volumetricMats[idx].uniforms.uOpacity.value = headlightsOn ? Math.min(0.28, 0.16 * roofBoost) : 0.0;
      if (this.volumetricMats[idx].uniforms.uColor) {
        this.volumetricMats[idx].uniforms.uColor.value.copy(beamColor);
      }
    });
    for (const m of this.headlightMaterials) {
      m.emissive.copy(beamColor);
      m.emissiveIntensity = headlightsOn ? 4.4 * roofBoost : 0.35;
    }
    for (const m of this.taillightMaterials) {
      m.emissiveIntensity = braking ? 5.2 : headlightsOn ? 1.8 : 0.35;
    }
    // Animate dynamic v76 Custom Accessories: RGB Underglow pulse, Amber Beacon blink, Taillight LED bar!
    const accData = this.customAccGroup?.userData as
      | {
          underglowMats?: THREE.MeshBasicMaterial[];
          beaconMats?: THREE.MeshStandardMaterial[];
          tailBarMat?: THREE.MeshStandardMaterial | null;
          underglowStyle?: string;
        }
      | undefined;
    if (accData) {
      const nowSec = performance.now() * 0.001;
      if (accData.underglowStyle === 'rgb_pulse' && accData.underglowMats) {
        const hue = (nowSec * 0.28) % 1;
        for (const um of accData.underglowMats) {
          um.color.setHSL(hue, 0.92, 0.56);
        }
      }
      if (accData.beaconMats && accData.beaconMats.length > 0) {
        const blink = Math.floor(nowSec * 5.2) % 2 === 0;
        accData.beaconMats.forEach((bm, i) => {
          bm.emissiveIntensity = (i === 0 ? blink : !blink) ? 5.5 : 0.4;
        });
      }
      if (accData.tailBarMat) {
        accData.tailBarMat.emissiveIntensity = braking ? 5.8 : headlightsOn ? 2.8 : 0.75;
      }
    }
  }

  private nearbyFuelStation = false;
  private nearbyCarWash = false;
  private fuelEmpty = false;
  private fuelToastCooldown = 0;

  public isNearFuelStation(): boolean {
    return this.nearbyFuelStation;
  }

  public isNearCarWash(): boolean {
    return this.nearbyCarWash;
  }

  public updateWipers(elapsed: number, active: boolean): void {
    const rig = this.cockpitRig;
    if (!rig || rig.wiperPivots.length === 0) return;
    const targetZ = active ? -0.58 + Math.sin(elapsed * 4.8) * 0.64 : -1.22;
    for (const wp of rig.wiperPivots) {
      wp.rotation.z = THREE.MathUtils.lerp(wp.rotation.z, targetZ, 0.22);
    }
  }

  public triggerJumpscareShake(): void {
    this.crashShake = 1.0;
  }

  public triggerCarWashEffect(): void {
    this.washFoamTimer = 2.4;
    this.washFoamPoints.visible = true;
  }

  /**
   * Manual Transmission Gear Shift (+1 Upshift / -1 Downshift) with authentic clunk & chassis jolt!
   */
  public shiftGear(delta: 1 | -1, audio?: AudioEngine): void {
    const s = gameStore.getState();
    if (s.settings.transmission !== 'manual') {
      s.updateSettings({ transmission: 'manual' });
      s.showToast('สลับเป็นเกียร์ธรรมดา (Manual)!', 'กด [Shift] เพิ่มเกียร์ · [Q] ลดเกียร์');
    }
    const next = THREE.MathUtils.clamp(this.currentGear + delta, -1, 5);
    if (next === this.currentGear) return;
    const isUpshift = next > this.currentGear;
    this.currentGear = next;
    this.shiftTimer = 0.21;
    this.shiftHandAnim = 0.0; // Trigger full natural Left-Hand reach-to-shifter animation!
    this.shiftJustEnded = true;
    this.shiftEngageKick = isUpshift ? 0.95 : -0.8;
    // Physical transmission jolt on suspension pitch!
    this.pitchVel += isUpshift ? 0.52 : -0.44;
    this.crashShake = Math.max(this.crashShake, 0.26);
    if (!isUpshift && next >= 1) {
      this.smoothRpm = Math.min(5650, this.smoothRpm + 1100); // crisp rev-match blip!
    } else if (isUpshift) {
      this.smoothRpm = Math.max(1150, this.smoothRpm - 1250);
    }
    audio?.playGearShift(isUpshift, true);
  }

  /**
   * Animates both Cockpit AND Exterior Chase/Rearview-Mirror Ghost Hauntings cleanly!
   */
  public updateGhostVisuals(
    elapsed: number,
    backseatVisible: boolean,
    crawlerProgress: number,
    inCockpit: boolean
  ): void {
    const rig = this.cockpitRig;
    const sway = Math.sin(elapsed * 3.1) * 0.045;
    // Unnatural Thai-horror broken-neck jerky head twitch!
    const twitch = Math.sin(elapsed * 29) > 0.86 ? (Math.sin(elapsed * 73) > 0 ? 0.36 : -0.36) : 0;
    const headTilt = Math.sin(elapsed * 2.2) * 0.14 + twitch;

    if (rig?.backseatGhost) {
      rig.backseatGhost.visible = backseatVisible && inCockpit;
      if (rig.backseatGhost.visible) {
        rig.backseatGhost.position.x = 0.24 + sway;
        rig.backseatGhost.rotation.z = headTilt;
      }
    }
    if (rig?.windshieldGhost) {
      rig.windshieldGhost.visible = crawlerProgress > 0.02 && inCockpit;
      if (rig.windshieldGhost.visible) {
        rig.windshieldGhost.position.y = THREE.MathUtils.lerp(-0.56, -0.06, crawlerProgress);
        rig.windshieldGhost.position.x = 0.06 + sway * 1.4;
        rig.windshieldGhost.rotation.z = headTilt * 1.2;
      }
    }

    // 3rd-Person Chase View Hood Crawler (clings right on top of the hood facing the windshield!)
    this.exteriorCrawlerGhost.visible = crawlerProgress > 0.02 && !inCockpit;
    if (this.exteriorCrawlerGhost.visible) {
      const [, hy, hz] = this.activeSpec.hoodCamLocal;
      this.exteriorCrawlerGhost.position.set(
        sway,
        hy - 0.35 + crawlerProgress * 0.32,
        hz + 0.85
      );
      this.exteriorCrawlerGhost.rotation.z = headTilt;
    }

    // Mirror Backseat Ghost sits right behind the center rearview mirror camera so you SEE IT IN THE MIRROR!
    this.mirrorBackseatGhost.visible = backseatVisible && inCockpit;
    if (this.mirrorBackseatGhost.visible) {
      const rearY = Math.max(1.58, this.activeSpec.hoodCamLocal[1] + 0.06);
      this.mirrorBackseatGhost.position.set(0.08 + sway, rearY - 0.36, -2.55);
      this.mirrorBackseatGhost.rotation.z = headTilt;
    }
  }

  public isFuelEmpty(): boolean {
    return this.fuelEmpty;
  }

  public update(
    dt: number,
    input: InputManager,
    isDriving: boolean,
    colliders: THREE.Box3[],
    hotspots: WorldHotspot[],
    camera: THREE.PerspectiveCamera,
    npcManager?: NPCManager,
    audio?: AudioEngine
  ): void {
    const state = gameStore.getState();
    const spec = this.activeSpec;
    if (this.crashCooldown > 0) this.crashCooldown = Math.max(0, this.crashCooldown - dt);
    if (this.crashShake > 0) this.crashShake = Math.max(0, this.crashShake - dt * 3.8);

    let throttle = 0;
    let brakeInput = 0;
    let steerInput = 0;
    let handbrake = false;

    if (isDriving && state.gameMode === 'playing' && state.activeModal === 'none') {
      if (input.isDown('KeyW') || input.isDown('ArrowUp')) throttle += 1;
      if (input.isDown('KeyS') || input.isDown('ArrowDown')) brakeInput += 1;
      if (input.isDown('KeyA') || input.isDown('ArrowLeft')) steerInput += 1;
      if (input.isDown('KeyD') || input.isDown('ArrowRight')) steerInput -= 1;
      handbrake = input.isDown('Space');

      // Mobile Touch Pedals & Steering Buttons
      throttle = Math.min(1, throttle + input.virtualThrottle);
      brakeInput = Math.min(1, brakeInput + input.virtualBrake);
      steerInput = THREE.MathUtils.clamp(steerInput + input.virtualSteer, -1, 1);
    }

    // Decompose world velocity into vehicle-local forward & lateral components
    const yaw = this.root.rotation.y;
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    let vForward = this.velX * fwdX + this.velZ * fwdZ;
    let vLateral = this.velX * rightX + this.velZ * rightZ;

    // 1. Realistic 5-Speed Gearbox Logic (Auto OR Manual) with Mechanical Clunk Sound & Chassis Shift Jolt!
    const isManual = state.settings.transmission === 'manual';
    if (this.shiftTimer > 0) {
      this.shiftTimer = Math.max(0, this.shiftTimer - dt);
      if (this.shiftTimer === 0 && this.shiftJustEnded) {
        this.shiftJustEnded = false;
        // Clutch re-engagement torque kick -> realistic forward/backward snap!
        this.pitchVel -= this.shiftEngageKick * 0.42;
      }
    }

    if (!isManual) {
      if (this.currentGear < 1) this.currentGear = 1;
      if (vForward > 0.5) {
        if (
          this.currentGear < 5 &&
          vForward > GEAR_SPEED_THRESHOLDS[this.currentGear] &&
          throttle > 0 &&
          this.shiftTimer <= 0
        ) {
          this.currentGear++;
          this.shiftTimer = 0.22; // authentic clutch disengage pause!
          this.shiftHandAnim = 0.0; // Trigger live Left-Hand gear shift reach!
          this.shiftJustEnded = true;
          this.shiftEngageKick = 0.72;
          this.pitchVel += 0.36; // palpable nose-dip shift jolt!
          this.crashShake = Math.max(this.crashShake, 0.18);
          this.smoothRpm = Math.max(1350, this.smoothRpm - 1150);
          audio?.playGearShift(true, false);
        } else if (
          this.currentGear > 1 &&
          vForward < GEAR_SPEED_THRESHOLDS[this.currentGear - 1] * 0.78 &&
          this.shiftTimer <= 0
        ) {
          this.currentGear--;
          this.shiftTimer = 0.16;
          this.shiftHandAnim = 0.0; // Trigger live Left-Hand downshift reach!
          this.shiftJustEnded = true;
          this.shiftEngageKick = -0.45;
          this.pitchVel -= 0.24;
          audio?.playGearShift(false, false);
        }
      } else {
        this.currentGear = 1;
      }
    }

    // 2. Longitudinal Forces (Engine Torque, Aerodynamic Drag, Rolling Resistance, ABS Braking)
    const hasFuel = state.fuel > 0.1;
    const engineRunning = state.engineOn !== false;
    if (isDriving && !engineRunning && throttle > 0 && this.fuelToastCooldown <= 0) {
      this.fuelToastCooldown = 3.0;
      state.showToast('เครื่องยนต์ดับอยู่!', 'กดปุ่ม [K] หรือปุ่ม "สตาร์ท" เพื่อติดเครื่องยนต์ก่อนออกรถ');
    }
    const effThrottle = engineRunning ? throttle : 0;
    this.fuelEmpty = !hasFuel;
    if (this.fuelToastCooldown > 0) this.fuelToastCooldown = Math.max(0, this.fuelToastCooldown - dt);
    if (isDriving && !hasFuel && throttle > 0 && this.fuelToastCooldown <= 0) {
      this.fuelToastCooldown = 4.0;
      state.showToast('น้ำมันหมดถัง! รถจึงไม่ขยับ', 'กด [E] เรียกบริการเติมน้ำมันฉุกเฉินได้เลย (+40%)');
    }
    let longAccel = 0;
    let isBrakingVisual = false;

    const hasTurbo = !!state.custom.turboBoost;
    const hasTune = !!state.custom.engineTune;
    const hasBrakes = !!state.custom.sportBrakes;
    const hasNitro = !!state.custom.nitroKit;
    const nosPressed = isDriving && state.activeModal === 'none' && (input.isDown('KeyB') || this.nosHeldTouch);
    const nosActive = nosPressed && state.nosFuel > 2 && throttle > 0 && hasFuel;
    if (nosActive) {
      state.setNosFuel(state.nosFuel - dt * (hasNitro ? 20 : 28));
    } else if (this.isDriftingNow && state.nosFuel < 100) {
      state.setNosFuel(state.nosFuel + dt * (hasNitro ? 24 : 16)); // Drifting recharges NOS!
    } else if (state.nosFuel < 100) {
      state.setNosFuel(state.nosFuel + dt * (hasNitro ? 4.2 : 2.2));
    }

    const healthFactor = state.vehicleHealth < 40 ? 0.72 : 1.0;
    const nosSpeedBoost = nosActive ? (hasNitro ? 1.38 : 1.26) : 1.0;
    const nosAccelBoost = nosActive ? (hasNitro ? 1.85 : 1.55) : 1.0;
    const effMaxSpeed =
      spec.maxSpeedMs * (hasTurbo ? 1.24 : 1.0) * (hasTune ? 1.06 : 1.0) * nosSpeedBoost * healthFactor;
    const effAccel =
      spec.accelForce * (hasTurbo ? 1.32 : 1.0) * (hasTune ? 1.14 : 1.0) * nosAccelBoost * healthFactor;
    const effBrake = spec.brakeForce * (hasBrakes ? 1.3 : 1.0);

    // Cancel cruise control naturally on brake/handbrake/exit or low fuel
    if (this.cruiseActive && (!isDriving || brakeInput > 0 || handbrake || !hasFuel)) {
      this.cruiseActive = false;
    }

    if (effThrottle > 0 && hasFuel) {
      if (isManual && this.currentGear === -1) {
        // Manual Reverse gear: gas pedal drives backwards!
        longAccel = -8.2;
      } else if (isManual && this.currentGear === 0) {
        // Manual Neutral: revs engine freely without moving!
        longAccel = 0;
      } else if (vForward < -0.6 && !isManual) {
        longAccel = effBrake;
        isBrakingVisual = true;
      } else {
        // Noticeable brief power-cut during shiftTimer so the gear shift feels physically real!
        const shiftFactor = this.shiftTimer > 0 ? 0.06 : 1.0;
        const gearIdx = Math.max(1, Math.min(5, this.currentGear));
        const gearTop = isManual ? GEAR_SPEED_THRESHOLDS[gearIdx] * (hasTurbo ? 1.24 : 1.0) : effMaxSpeed;
        const speedRatio = Math.max(0, vForward / Math.max(6, gearTop));
        const topSpeedTaper = Math.max(0, 1 - Math.pow(speedRatio, isManual ? 3.2 : 2.2));
        longAccel = effAccel * GEAR_TORQUE_MULT[gearIdx] * shiftFactor * topSpeedTaper;
      }
    } else if (this.cruiseActive && hasFuel) {
      const err = this.cruiseTargetMs - vForward;
      longAccel = THREE.MathUtils.clamp(err * 2.2, -6, effAccel * 0.55);
    } else if (brakeInput > 0) {
      if (vForward > 0.5 || isManual) {
        if (Math.abs(vForward) > 0.25) {
          longAccel = -Math.sign(vForward) * effBrake;
          isBrakingVisual = true;
        }
      } else if (hasFuel) {
        longAccel = -7.2; // auto reverse gear
      }
    }

    // Natural engine braking + quadratic air drag
    const aeroDrag = -0.011 * vForward * Math.abs(vForward);
    const rollingRes = -Math.sign(vForward) * (isDriving ? 1.45 : 6.5);
    if (Math.abs(vForward) < 0.08 && throttle === 0 && brakeInput === 0) {
      vForward = 0;
    } else {
      vForward += (longAccel + aeroDrag + rollingRes) * dt;
    }

    if (handbrake) {
      isBrakingVisual = true;
      const hb = 22.0 * dt;
      if (Math.abs(vForward) < hb) vForward = 0;
      else vForward -= Math.sign(vForward) * hb;
    }

    vForward = THREE.MathUtils.clamp(vForward, -8.5, effMaxSpeed);

    // 3. Speed-Sensitive Steering + Return-to-Center Spring + User Steering Sensitivity + Sport Steering Wheel Buff!
    const wheelSteerBonus =
      state.interiorCustom.steeringStyle === 'carbon_f1'
        ? 1.12
        : state.interiorCustom.steeringStyle === 'sport_red'
          ? 1.08
          : 1.0;
    const sensMult = THREE.MathUtils.clamp((state.settings.steerSensitivity ?? 1.0) * wheelSteerBonus, 0.55, 1.65);
    const speedFactor = THREE.MathUtils.clamp(Math.abs(vForward) / spec.maxSpeedMs, 0, 1);
    const maxSteer = THREE.MathUtils.lerp(0.56, 0.17, Math.pow(speedFactor, 0.72));
    const targetSteer = steerInput * maxSteer;
    const steerSpeed = (steerInput !== 0 ? 6.5 * sensMult : 8.5 + Math.abs(vForward) * 0.25);
    this.steerAngle = THREE.MathUtils.lerp(this.steerAngle, targetSteer, Math.min(1, dt * steerSpeed));

    // Turbo Blow-Off Valve ("Pssshhh!") + Exhaust Backfire Flame ("POP-BANG!") when lifting off throttle at high RPM!
    if (this.blowOffCooldown > 0) this.blowOffCooldown -= dt;
    if (hasTurbo && this.prevThrottleHigh && throttle === 0 && this.smoothRpm > 3500 && this.blowOffCooldown <= 0) {
      this.blowOffCooldown = 1.6;
      audio?.playTurboBlowOff();
      audio?.playExhaustPop();
      this.exhaustFlameTimer = 0.22;
    }
    this.prevThrottleHigh = throttle > 0.5;

    // 4. Surface-Aware Yaw Dynamics & Lateral Grip (Dry Asphalt vs. Dirt Gravel vs. Wet Rain/Storm!)
    const roadXNow = getRoadCenterX(this.root.position.z);
    const onDirtTrail = Math.abs(this.root.position.x - roadXNow) > 8.5 && this.root.position.z > 240;
    const isWetRoad = state.weather === 'rain' || state.weather === 'storm';
    const surfaceGripMult = state.weather === 'storm' ? 0.64 : isWetRoad ? 0.74 : onDirtTrail ? 0.66 : 1.0;

    const targetYawRate =
      Math.abs(vForward) > 0.1
        ? (vForward / spec.wheelbase) * Math.tan(this.steerAngle) * (handbrake ? 1.38 : 1.0)
        : 0;
    this.yawRate = THREE.MathUtils.lerp(this.yawRate, targetYawRate, Math.min(1, dt * (handbrake ? 5.5 : 10.5)));
    this.root.rotation.y += this.yawRate * dt;

    // Lateral friction (low when handbrake pulled, raining, or on dirt trails -> realistic slide! Sport Tires boost grip +25%!)
    const tireBonus = state.custom.sportTires ? 1.25 : 1.0;
    const latGrip = (handbrake ? 1.9 : spec.grip) * surfaceGripMult * tireBonus;
    vLateral = THREE.MathUtils.lerp(vLateral, 0, Math.min(1, dt * latGrip));

    // Exhilarating Mountain/Coastal Drift Scoring! Hold a smooth slide (>28 km/h) -> banks into Baht & XP!
    const driftingThisFrame =
      isDriving && Math.abs(vForward) > 7.8 && (Math.abs(vLateral) > 1.75 || (handbrake && Math.abs(this.yawRate) > 0.6));
    this.isDriftingNow = driftingThisFrame;
    if (driftingThisFrame) {
      this.activeDriftPoints += (Math.abs(vLateral) * 24 + Math.abs(this.yawRate) * 40) * dt;
      this.driftGraceTimer = 0.75;
    } else if (this.activeDriftPoints > 0) {
      this.driftGraceTimer -= dt;
      if (this.driftGraceTimer <= 0) {
        const pts = Math.round(this.activeDriftPoints);
        this.activeDriftPoints = 0;
        if (pts >= 80) {
          const baht = Math.min(240, Math.max(25, Math.round(pts * 0.28)));
          const xp = Math.min(90, Math.max(15, Math.round(pts * 0.12)));
          state.grantBonus(baht, `ดริฟต์สวย! ${pts} แต้ม (+฿${baht})`, `รับ +${xp} XP นักขับโค้งเขา!`);
          state.addXp(xp);
          audio?.playChime(680);
        }
      }
    }

    // Recompose new world velocity from updated heading
    const nYaw = this.root.rotation.y;
    const nFwdX = Math.sin(nYaw);
    const nFwdZ = Math.cos(nYaw);
    const nRightX = Math.cos(nYaw);
    const nRightZ = -Math.sin(nYaw);

    this.velX = nFwdX * vForward + nRightX * vLateral;
    this.velZ = nFwdZ * vForward + nRightZ * vLateral;
    this.speed = vForward;

    // Apply translation with multi-substep swept AABB MTV collision resolution (ZERO tunneling through thin walls even at 120 km/h!)
    const totalDx = this.velX * dt;
    const totalDz = this.velZ * dt;
    const moveDist = Math.hypot(totalDx, totalDz);
    const substeps = Math.max(1, Math.min(4, Math.ceil(moveDist / 0.45)));
    const halfW = spec.isMoto ? 0.48 : 1.08;
    const halfL = spec.isMoto ? 0.95 : 1.85;
    let collidedThisFrame = false;
    let maxImpact = 0;

    for (let s = 0; s < substeps; s++) {
      let cx = THREE.MathUtils.clamp(this.root.position.x + totalDx / substeps, -220, 220);
      let cz = THREE.MathUtils.clamp(this.root.position.z + totalDz / substeps, WORLD_Z_MIN, WORLD_Z_MAX - 12);
      const cy = Math.max(-0.2, getTerrainHeight(cx, cz));

      const truckBox = new THREE.Box3(
        new THREE.Vector3(cx - halfW, cy + 0.25, cz - halfL),
        new THREE.Vector3(cx + halfW, cy + 2.1, cz + halfL)
      );

      for (const col of colliders) {
        if (!truckBox.intersectsBox(col)) continue;

        // True Minimum Translation Vector (MTV) along X or Z — pushes cleanly OUT of thin walls without tunneling!
        const overlapX = Math.min(truckBox.max.x - col.min.x, col.max.x - truckBox.min.x);
        const overlapZ = Math.min(truckBox.max.z - col.min.z, col.max.z - truckBox.min.z);
        const impact = Math.hypot(this.velX, this.velZ);
        if (impact > maxImpact) maxImpact = impact;
        collidedThisFrame = true;

        if (overlapX < overlapZ) {
          const sign = (cx < (col.min.x + col.max.x) * 0.5) ? -1 : 1;
          cx += sign * (overlapX + 0.03);
          this.velX *= -0.32;
        } else {
          const sign = (cz < (col.min.z + col.max.z) * 0.5) ? -1 : 1;
          cz += sign * (overlapZ + 0.03);
          this.velZ *= -0.32;
        }
        truckBox.min.set(cx - halfW, cy + 0.25, cz - halfL);
        truckBox.max.set(cx + halfW, cy + 2.1, cz + halfL);
      }

      this.root.position.set(cx, THREE.MathUtils.lerp(this.root.position.y, cy, Math.min(1, (dt / substeps) * 14)), cz);
    }

    if (collidedThisFrame) {
      // Re-project forward speed after bounce
      vForward = this.velX * nFwdX + this.velZ * nFwdZ;
      this.speed = vForward;
      if (maxImpact > 2.2 && this.crashCooldown <= 0) {
        this.crashCooldown = 0.55;
        this.crashShake = Math.min(1.0, maxImpact / 12);
        audio?.playCrash(this.crashShake);
        if (maxImpact > 5.5) {
          state.damageVehicle(Math.min(18, Math.round(maxImpact * 1.1)));
        }
      }
    }

    // Smoothly track terrain pitch so hills never jitter suspension or cockpit camera!
    const nextX = this.root.position.x;
    const nextZ = this.root.position.z;
    const frontSampleY = getTerrainHeight(nextX + nFwdX * 1.8, nextZ + nFwdZ * 1.8);
    const rearSampleY = getTerrainHeight(nextX - nFwdX * 1.8, nextZ - nFwdZ * 1.8);
    const rawTerrainPitch = Math.atan2(frontSampleY - rearSampleY, 3.6);
    this.smoothTerrainPitch = THREE.MathUtils.lerp(
      this.smoothTerrainPitch,
      rawTerrainPitch,
      Math.min(1, dt * 8)
    );
    if (isDriving && Math.abs(vForward) > 0.2) {
      vForward -= Math.sin(this.smoothTerrainPitch) * 4.2 * dt;
    }

    // Solid Vehicle-vs-NPC-Car Physics Collision + Angry Thai Driver Road-Rage Event!
    if (npcManager && isDriving) {
      for (let i = 0; i < npcManager.cars.length; i++) {
        const npc = npcManager.cars[i];
        const dx = this.root.position.x - npc.x;
        const dz = this.root.position.z - npc.z;
        const dy = Math.abs(this.root.position.y - npc.y);
        if (dy < 2.2 && Math.abs(dx) < 2.15 && Math.abs(dz) < 4.15) {
          const dist = Math.hypot(dx, dz) || 1;
          const nx = dx / dist;
          const nz = dz / dist;
          this.root.position.x += nx * 0.48;
          this.root.position.z += nz * 0.48;
          const impact = Math.max(4.0, Math.hypot(this.velX, this.velZ));
          this.velX = nx * impact * 0.35;
          this.velZ = nz * impact * 0.35;
          this.speed *= -0.25;

          if (this.crashCooldown <= 0) {
            this.crashCooldown = 1.6;
            this.crashShake = Math.min(1.0, impact / 12);
            audio?.playCrash(1.0);
            state.damageVehicle(14);
            const crashInfo = npcManager.triggerCarCrash(i);
            gameStore.getState().setCrash(crashInfo);
            gameStore.getState().damageDeliveryCargo(18);
            gameStore.getState().adjustTaxiRating(-0.6, 'ขับชนรถคันอื่นแรงมาก!');
          }
          break;
        }
      }
    }

    // 5. Wheel Steering & Spin Animation
    for (const pivot of this.frontSteerPivots) {
      pivot.rotation.y = this.steerAngle;
    }
    this.wheelSpinAngle += (vForward * dt) / spec.wheelRadius;
    for (const w of this.wheelSpinners) {
      w.rotation.x = this.wheelSpinAngle;
    }

    // 6. Spring-Damper Suspension Weight Transfer + Moto Corner Lean + Real Hill Slope Pitch!
    const soft = spec.suspensionSoftness;
    const targetPitch = THREE.MathUtils.clamp(-longAccel * 0.0024 * soft, -0.042, 0.048);
    const lateralG = vForward * this.yawRate;
    const targetRoll = spec.isMoto
      ? THREE.MathUtils.clamp(lateralG * 0.022, -0.42, 0.42) // Motorcycles lean INTO the turn!
      : THREE.MathUtils.clamp(-lateralG * 0.0055 * soft, -0.075, 0.075);

    const springK = 36 / soft;
    const dampC = 9.5;
    this.pitchVel += ((targetPitch - this.bodyPitch) * springK - this.pitchVel * dampC) * dt;
    this.bodyPitch += this.pitchVel * dt;
    this.rollVel += ((targetRoll - this.bodyRoll) * springK - this.rollVel * dampC) * dt;
    this.bodyRoll += this.rollVel * dt;

    // Tilt chassis nose up smoothly with hill slope (-X rotation lifts +Z nose!)
    this.chassisGroup.rotation.x = -this.smoothTerrainPitch + this.bodyPitch;
    this.chassisGroup.rotation.z = this.bodyRoll;

    // Animate Car Wash 3D Water Spray / Foam Cloud when active OR during live 3D Car Wash Mini-Game!
    if (this.liveWashActive) {
      const sprayingNow = this.liveWashSpraying && (this.liveWashStage === 'hose_soak' || this.liveWashStage === 'hose_rinse');
      this.washFoamPoints.visible = sprayingNow || (this.liveWashSpraying && this.liveWashStage === 'sponge');
      if (this.washFoamPoints.visible) {
        this.washFoamPoints.rotation.y += dt * (sprayingNow ? 3.2 : 1.2);
        this.washFoamPoints.position.y = Math.sin(performance.now() * 0.012) * 0.16;
        const pm = this.washFoamPoints.material as THREE.PointsMaterial;
        pm.color.setHex(sprayingNow ? 0xc8f0ff : 0xffffff);
        pm.opacity = sprayingNow ? 0.85 : 0.72;
      }
      // Real 3D Clinging Soap Foam builds up across YOUR real car in Stage 2 & rinses off in Stage 3!
      if (this.soapOverlayGroup && this.soapMat) {
        let soapOp = 0;
        if (this.liveWashStage === 'sponge') soapOp = (this.liveWashPct / 100) * 0.9;
        else if (this.liveWashStage === 'hose_rinse') soapOp = (1 - this.liveWashPct / 100) * 0.9;
        this.soapMat.opacity = soapOp;
        this.soapOverlayGroup.visible = soapOp > 0.02;
      }
    } else if (this.washFoamTimer > 0) {
      this.washFoamTimer -= dt;
      this.washFoamPoints.rotation.y += dt * 1.8;
      this.washFoamPoints.position.y = Math.sin(this.washFoamTimer * 8) * 0.12;
      (this.washFoamPoints.material as THREE.PointsMaterial).opacity = Math.min(0.85, this.washFoamTimer * 0.5);
      if (this.washFoamTimer <= 0) this.washFoamPoints.visible = false;
    }

    // Show & animate 3D Cockpit Steering Wheel + Garland + Collectible Dashboard Ornament + Night Ambient Glow!
    const showGarageInterior =
      state.activeModal === 'garage' && state.garageViewMode === 'interior' && !spec.isMoto;
    const showCockpit =
      showGarageInterior || (isDriving && state.cameraMode === 'hood' && state.activeModal !== 'garage');
    for (const wm of this.windshieldMeshes) {
      wm.visible = !showCockpit;
    }

    // Visible Seated 3D Player Driver sitting & steering inside the vehicle in ALL 3rd-person/Chase views!
    if (this.driverAvatar) {
      this.driverAvatar.visible = isDriving && !showCockpit;
      if (this.driverAvatar.visible) {
        this.driverArmsPivot.rotation.z = -this.steerAngle * 0.72;
        this.driverHead.rotation.y = this.steerAngle * 0.55;
      }
    }
    if (this.exteriorGirlfriend) {
      this.exteriorGirlfriend.root.visible = this.girlfriendSeated && !showCockpit;
      if (this.exteriorGirlfriend.root.visible) {
        const tNow = performance.now() * 0.001;
        this.exteriorGirlfriend.headPivot.rotation.set(
          Math.sin(tNow * 1.8) * 0.04,
          -0.35 + Math.sin(tNow * 0.9) * 0.16,
          Math.sin(tNow * 1.3) * 0.05
        );
      }
    }
    if (this.exteriorBas && this.exteriorMay) {
      const showBack = !showCockpit && !spec.isMoto;
      this.exteriorBas.root.visible = this.basSeated && showBack;
      this.exteriorMay.root.visible = this.maySeated && showBack;
    }

    // Visible 3D Mud & Dust Overlay Splatters scaled dynamically by dirtLevel (0..100) — visibly scrubs off live during Car Wash!
    if (this.dirtMat) {
      let effDirt = state.dirtLevel;
      if (this.liveWashActive) {
        if (this.liveWashStage === 'sponge') effDirt = state.dirtLevel * (1 - this.liveWashPct / 100);
        else if (this.liveWashStage === 'hose_rinse') effDirt = 0;
      }
      const dirtNorm = THREE.MathUtils.clamp((effDirt - 12) / 88, 0, 1);
      this.dirtMat.opacity = dirtNorm * 0.88;
      this.dirtOverlayGroup.visible = dirtNorm > 0.02;
    }

    // REALISTIC Dirt Accumulation: Stays clean on dry paved highway; ONLY gets genuinely muddy off-road / dirt / rain!
    if (isDriving && Math.abs(vForward) > 2.5) {
      const rate = onDirtTrail
        ? (isWetRoad ? 2.85 : 1.65)
        : state.weather === 'storm'
        ? 0.36
        : state.weather === 'rain'
        ? 0.16
        : 0.015;
      this.dirtAccumTick += rate * dt;
      if (this.dirtAccumTick >= 1.0) {
        const whole = Math.floor(this.dirtAccumTick);
        this.dirtAccumTick -= whole;
        state.addDirt(whole);
      }
    }

    // Engine Damage Hood Smoke + Exhaust Backfire/NOS Flame + Rear Wheel Spray + Turn Signals!
    if (this.engineSmokePoints) {
      const showSmoke = state.vehicleHealth < 40;
      this.engineSmokePoints.visible = showSmoke;
      if (showSmoke) {
        this.engineSmokePoints.position.y = (performance.now() * 0.0012) % 0.85;
      }
    }
    if (this.exhaustFlameMesh) {
      if (this.exhaustFlameTimer > 0) this.exhaustFlameTimer = Math.max(0, this.exhaustFlameTimer - dt);
      const showFlame = nosActive || this.exhaustFlameTimer > 0;
      this.exhaustFlameMesh.visible = showFlame;
      if (showFlame) {
        const fMat = this.exhaustFlameMesh.material as THREE.MeshBasicMaterial;
        fMat.color.setHex(nosActive ? 0x38bdf8 : 0xff7b24);
        const sLen = nosActive ? 1.45 + Math.random() * 0.5 : 0.8 + Math.random() * 0.4;
        this.exhaustFlameMesh.scale.set(1, sLen, 1);
      }
    }
    if (this.wheelSprayPoints) {
      const showSpray = isDriving && Math.abs(vForward) > 6.5 && (onDirtTrail || isWetRoad);
      this.wheelSprayPoints.visible = showSpray;
      if (showSpray) {
        const wm = this.wheelSprayPoints.material as THREE.PointsMaterial;
        wm.color.setHex(onDirtTrail ? 0xb89668 : 0xd0e8f8);
        this.wheelSprayPoints.position.z = -((performance.now() * 0.004) % 0.65);
      }
    }
    if (this.turnSignalLight) {
      const sig = state.turnSignal;
      if (sig !== 'off' && isDriving) {
        this.turnBlinkTimer += dt;
        if (this.turnBlinkTimer >= 0.38) {
          this.turnBlinkTimer = 0;
          this.turnBlinkOn = !this.turnBlinkOn;
          if (this.turnBlinkOn) audio?.playHazardTick();
        }
        this.turnSignalLight.position.x = sig === 'left' ? 1.1 : -1.1;
        this.turnSignalLight.intensity = this.turnBlinkOn ? 3.5 : 0;
      } else {
        this.turnSignalLight.intensity = 0;
        this.turnBlinkOn = false;
      }
    }

    // Advance smooth Left-Hand Gear-Shifting Animation cycle (0 -> 1 over 0.64s)
    if (this.shiftHandAnim < 1.0) {
      this.shiftHandAnim = Math.min(1.0, this.shiftHandAnim + dt / 0.64);
    }

    // Flash Authentic Red/Blue Roof Lightbar & Cockpit Visor Strobes when driving Thai Police Pickup!
    const policeActive = this.activeSpec.id === 'police_pickup' && (state.policeDuty.sirenOn || state.policeDuty.missionActive);
    const strobeFlip = Math.floor(performance.now() * 0.0085) % 2 === 0;
    if (this.policePickupKit) {
      this.policePickupKit.group.visible = !showCockpit;
      this.policePickupKit.redBarMat.emissiveIntensity = policeActive ? (strobeFlip ? 5.6 : 0.45) : 0.4;
      this.policePickupKit.blueBarMat.emissiveIntensity = policeActive ? (strobeFlip ? 0.45 : 5.6) : 0.4;
      this.policePickupKit.redHaloMat.opacity = policeActive ? (strobeFlip ? 0.45 : 0.03) : 0.0;
      this.policePickupKit.blueHaloMat.opacity = policeActive ? (strobeFlip ? 0.03 : 0.45) : 0.0;
    }
    if (this.cockpitRig?.policeVisorRedMat && this.cockpitRig.policeVisorBlueMat) {
      this.cockpitRig.policeVisorRedMat.emissiveIntensity = policeActive ? (strobeFlip ? 4.2 : 0.25) : 0.25;
      this.cockpitRig.policeVisorBlueMat.emissiveIntensity = policeActive ? (strobeFlip ? 0.25 : 4.2) : 0.25;
    }

    // Advance Girlfriend Lean-In Kiss & Natural Car-Ride Life Activities (Exact-IK Lipstick, Snacking, Hair Tuck!)
    if (this.kissAnimTimer > 0) {
      this.kissAnimTimer = Math.max(0, this.kissAnimTimer - dt);
    }
    if (this.girlfriendSeated && isDriving) {
      if (this.kissAnimTimer > 0) {
        this.gfActivity = 'idle';
        this.gfActivityTimer = 0;
      } else if (this.gfActivityTimer > 0) {
        this.gfActivityTimer = Math.max(0, this.gfActivityTimer - dt);
        if (this.gfActivityTimer <= 0) {
          this.gfActivity = 'idle';
        }
      } else {
        this.gfNextActivityTimer -= dt;
        if (this.gfNextActivityTimer <= 0) {
          const r = Math.random();
          if (r < 0.42) {
            this.gfActivity = 'snack';
            this.gfActivityTimer = 8.4;
            this.gfLastStartedActivity = 'snack';
          } else if (r < 0.80) {
            this.gfActivity = 'makeup';
            this.gfActivityTimer = 7.6;
            this.gfLastStartedActivity = 'makeup';
          } else {
            this.gfActivity = 'hair_tuck';
            this.gfActivityTimer = 3.4;
          }
          this.gfNextActivityTimer = 14 + Math.random() * 11;
        }
      }
      const targetAct = this.gfActivity !== 'idle' && this.kissAnimTimer <= 0 ? 1 : 0;
      this.gfActivityBlend = THREE.MathUtils.lerp(this.gfActivityBlend, targetAct, Math.min(1, dt * 5.0));
    } else {
      this.gfActivityBlend = 0;
      this.gfActivity = 'idle';
    }

    // Update Cockpit Steering Wheel, Garland, Ornaments, Shifter, 2-Bone IK Hands & Footwell Pedals in EXACT order!
    // CRITICAL: Steering wheel & shifter rotate FIRST, then 100% pure cockpit-local IK solves on the EXACT same frame (ZERO lag, ZERO shake!)
    if (this.cockpitRig) {
      this.cockpitRig.group.visible = showCockpit;
      if (showCockpit) {
        const activeOrn = state.dashboardOrnament;
        for (const [k, mesh] of Object.entries(this.cockpitRig.ornaments)) {
          if (mesh) mesh.visible = k === activeOrn;
        }
        if (this.cockpitRig.ambientStripMat) {
          const isDark = state.timeHours >= 18.2 || state.timeHours <= 6.0;
          const ambOff = state.interiorCustom.ambientColor === 'off';
          this.cockpitRig.ambientStripMat.opacity = ambOff ? 0.0 : showGarageInterior ? 0.82 : isDark ? 0.68 : 0.16;
        }

        // Animated Backseat Friends ("ไอ้บาส" & "พี่เมย์") bobbing to road-trip vibes & leaning into turns!
        if (this.cockpitRig.backseatBas) {
          this.cockpitRig.backseatBas.root.visible = this.basSeated;
          if (this.basSeated) {
            const tNow = performance.now() * 0.001;
            const sw = THREE.MathUtils.clamp(-lateralG * 0.014, -0.12, 0.12);
            this.cockpitRig.backseatBas.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.cockpitRig.backseatBas.bodyPivot.rotation.z, sw, Math.min(1, dt * 6));
            this.cockpitRig.backseatBas.headPivot.rotation.set(Math.sin(tNow * 3.1) * 0.06, Math.sin(tNow * 0.7) * 0.22, sw * 0.4);
          }
        }
        if (this.cockpitRig.backseatMay) {
          this.cockpitRig.backseatMay.root.visible = this.maySeated;
          if (this.maySeated) {
            const tNow = performance.now() * 0.001;
            const sw = THREE.MathUtils.clamp(-lateralG * 0.014, -0.12, 0.12);
            this.cockpitRig.backseatMay.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.cockpitRig.backseatMay.bodyPivot.rotation.z, sw, Math.min(1, dt * 6));
            this.cockpitRig.backseatMay.headPivot.rotation.set(Math.sin(tNow * 2.4 + 1) * 0.04, Math.sin(tNow * 0.65 + 1.2) * 0.24, sw * 0.4);
          }
        }

        // Live Animated Seated Girlfriend Companion in Passenger Seat (smiles & leans in sweetly to KISS when clicked!)
        if (this.cockpitRig.passengerGirlfriend) {
          const gf = this.cockpitRig.passengerGirlfriend;
          gf.root.visible = this.girlfriendSeated;
          if (this.girlfriendSeated) {
            const tNow = performance.now() * 0.001;
            const swayZ = THREE.MathUtils.clamp(-lateralG * 0.015, -0.14, 0.14);

            // Smooth 3-phase Lean-In Kiss curve (0 -> 1 lean in, hold sweet kiss close to driver camera, 1 -> 0 lean back!)
            let kissW = 0;
            if (this.kissAnimTimer > 0) {
              const p = 1 - this.kissAnimTimer / 2.6; // 0..1
              if (p < 0.34) {
                const u = p / 0.34;
                kissW = u * u * (3 - 2 * u);
              } else if (p < 0.68) {
                kissW = 1.0;
              } else {
                const u = (p - 0.68) / 0.32;
                kissW = 1 - u * u * (3 - 2 * u);
              }
            }

            // Gentle, natural lean-in from passenger seat (0.74 -> 0.52) so hips stay on seat & face leans sweetly near driver's cheek!
            gf.root.position.set(
              THREE.MathUtils.lerp(0.74, 0.52, kissW),
              THREE.MathUtils.lerp(-0.435, -0.445, kissW),
              THREE.MathUtils.lerp(-0.04, 0.06, kissW)
            );
            gf.bodyPivot.rotation.z = THREE.MathUtils.lerp(
              THREE.MathUtils.lerp(gf.bodyPivot.rotation.z, swayZ, Math.min(1, dt * 6)),
              0.24,
              kissW
            );
            gf.bodyPivot.position.y = Math.sin(tNow * 2.1) * 0.006 + kissW * 0.012;

            // Exact 2-Bone Analytical IK Life Animations:
            //  - 'makeup': Lipstick tip glides MILLIMETER-EXACT across her lips (0, 0.507, 0.122) while looking into mirror!
            //  - 'snack': Left hand holds crispy snack bag on lap, Right hand dips in -> lifts chip directly into mouth + chews!
            //  - 'hair_tuck': Natural gentle hair-behind-ear gesture!
            //  - 'idle': Relaxed natural hands resting on lap!
            const actW = this.gfActivityBlend * (1 - kissW);
            const showMakeup = this.gfActivity === 'makeup' && actW > 0.22;
            const showSnack = this.gfActivity === 'snack' && actW > 0.22;
            gf.compactMirror.visible = showMakeup;
            gf.lipstickProp.visible = showMakeup;
            gf.snackBag.visible = showSnack;

            // Default relaxed lap hand targets in bodyPivot local space
            let lx = 0.11;
            let ly = 0.08;
            let lz = 0.19;
            let rx = -0.11;
            let ry = 0.08;
            let rz = 0.19;
            let headYawTarget = -0.45 + Math.sin(tNow * 0.55) * 0.34;
            let headPitchTarget = Math.sin(tNow * 1.7) * 0.035;
            let chipVisible = false;

            if (this.gfActivity === 'makeup') {
              // Left hand holds open compact mirror cleanly in front of her eyes
              lx = THREE.MathUtils.lerp(lx, 0.095, actW);
              ly = THREE.MathUtils.lerp(ly, 0.50, actW);
              lz = THREE.MathUtils.lerp(lz, 0.255, actW);
              // Right hand glides lipstick tip EXACTLY across her lips (0.00, 0.507, 0.120)!
              const lipSweep = Math.sin(tNow * 4.8) * 0.022;
              const lipDab = Math.abs(Math.sin(tNow * 2.4)) * 0.006;
              rx = THREE.MathUtils.lerp(rx, lipSweep, actW);
              ry = THREE.MathUtils.lerp(ry, 0.507 - lipDab, actW);
              rz = THREE.MathUtils.lerp(rz, 0.124, actW);
              headYawTarget = THREE.MathUtils.lerp(headYawTarget, 0.18 + Math.sin(tNow * 1.8) * 0.04, actW);
              headPitchTarget = THREE.MathUtils.lerp(headPitchTarget, 0.04, actW);
            } else if (this.gfActivity === 'snack') {
              // Left hand holds Thai snack bag comfortably on lap
              lx = THREE.MathUtils.lerp(lx, 0.075, actW);
              ly = THREE.MathUtils.lerp(ly, 0.21, actW);
              lz = THREE.MathUtils.lerp(lz, 0.215, actW);
              // Cyclic eating motion (2.8s per bite: dip bag -> lift chip to exact mouth -> chew -> dip!)
              const bitePhase = (tNow * 0.38) % 1.0;
              if (bitePhase < 0.28) {
                // Dip fingers into snack bag
                const u = bitePhase / 0.28;
                rx = THREE.MathUtils.lerp(rx, 0.055, actW);
                ry = THREE.MathUtils.lerp(ry, 0.24 + Math.sin(u * Math.PI) * 0.03, actW);
                rz = THREE.MathUtils.lerp(rz, 0.215, actW);
                chipVisible = u > 0.55;
              } else if (bitePhase < 0.58) {
                // Lift golden chip smoothly straight to her exact mouth (0, 0.506, 0.128)!
                const u = (bitePhase - 0.28) / 0.30;
                const sm = u * u * (3 - 2 * u);
                rx = THREE.MathUtils.lerp(rx, THREE.MathUtils.lerp(0.055, -0.005, sm), actW);
                ry = THREE.MathUtils.lerp(ry, THREE.MathUtils.lerp(0.26, 0.506, sm), actW);
                rz = THREE.MathUtils.lerp(rz, THREE.MathUtils.lerp(0.215, 0.130, sm), actW);
                chipVisible = sm < 0.92;
              } else {
                // Relax hand toward bag while chewing happily with subtle rhythmic head bob!
                const u = (bitePhase - 0.58) / 0.42;
                const sm = Math.min(1, u * 1.4);
                rx = THREE.MathUtils.lerp(rx, THREE.MathUtils.lerp(-0.005, 0.03, sm), actW);
                ry = THREE.MathUtils.lerp(ry, THREE.MathUtils.lerp(0.506, 0.24, sm), actW);
                rz = THREE.MathUtils.lerp(rz, THREE.MathUtils.lerp(0.130, 0.21, sm), actW);
                headPitchTarget = THREE.MathUtils.lerp(headPitchTarget, Math.sin(tNow * 14.0) * 0.032, actW);
                chipVisible = false;
              }
              headYawTarget = THREE.MathUtils.lerp(headYawTarget, -0.28 + Math.sin(tNow * 0.9) * 0.12, actW);
            } else if (this.gfActivity === 'hair_tuck') {
              // Gentle natural hand tucking hair behind right ear while looking warmly at driver!
              rx = THREE.MathUtils.lerp(rx, -0.125, actW);
              ry = THREE.MathUtils.lerp(ry, 0.545 + Math.sin(tNow * 3.5) * 0.014, actW);
              rz = THREE.MathUtils.lerp(rz, 0.025, actW);
              headYawTarget = THREE.MathUtils.lerp(headYawTarget, -0.58, actW);
            }

            gf.snackChip.visible = showSnack && chipVisible;
            this.gfTargetL.set(lx, ly, lz);
            this.gfTargetR.set(rx, ry, rz);
            solveGirlfriendArmIK(gf.leftArm, gf.leftForearm, this.gfTargetL, this.gfPoleL);
            solveGirlfriendArmIK(gf.rightArm, gf.rightForearm, this.gfTargetR, this.gfPoleR);

            gf.headPivot.rotation.set(
              THREE.MathUtils.lerp(headPitchTarget, -0.08, kissW),
              THREE.MathUtils.lerp(headYawTarget, -1.08, kissW),
              THREE.MathUtils.lerp(Math.sin(tNow * 1.2) * 0.055 + swayZ * 0.5, -0.10, kissW)
            );
          }
        }

        // Critically-damped physical spring-damper for steering wheel inertia (silky smooth power steering, ZERO jerk or shake!)
        const omega = 15.0;
        const accelWheel = (this.steerAngle - this.wheelVisAngle) * (omega * omega) - 2.0 * omega * this.wheelVisVel;
        this.wheelVisVel += accelWheel * dt;
        this.wheelVisAngle += this.wheelVisVel * dt;

        if (this.cockpitRig.isMoto) {
          this.cockpitRig.steeringPivot.rotation.y = this.wheelVisAngle * 0.65;
        } else {
          // Looking along +Z: negative Z rotation turns top of wheel to +X (LEFT)!
          // Ergonomic highway turn clamp (±0.62 rad ≈ ±35°) keeps BOTH hands comfortably below the top rim & NEVER blocking the windshield!
          const wheelRotZ = THREE.MathUtils.clamp(-this.wheelVisAngle * 1.45, -0.62, 0.62);
          this.cockpitRig.steeringPivot.rotation.z = wheelRotZ;

          if (this.cockpitRig.garlandPivot) {
            const targetZ = THREE.MathUtils.clamp(-lateralG * 0.055, -0.72, 0.72);
            const targetX = THREE.MathUtils.clamp((longAccel / 16) * 0.36, -0.45, 0.45);
            this.garlandVelZ += ((targetZ - this.garlandSwingZ) * 44 - this.garlandVelZ * 4.2) * dt;
            this.garlandSwingZ += this.garlandVelZ * dt;
            this.garlandVelX += ((targetX - this.garlandSwingX) * 38 - this.garlandVelX * 4.6) * dt;
            this.garlandSwingX += this.garlandVelX * dt;
            this.cockpitRig.garlandPivot.rotation.z = this.garlandSwingZ;
            this.cockpitRig.garlandPivot.rotation.x = this.garlandSwingX;
          }
        }

        // 1) Update Gear Shifter Pivot BEFORE IK so left hand locks onto the exact live knob position!
        if (this.cockpitRig.gearStickPivot) {
          const stickMoveActive = this.shiftHandAnim > 0.22 && this.shiftHandAnim < 0.72;
          const restAngle = this.currentGear === -1 ? -0.26 : this.currentGear % 2 === 0 ? -0.18 : 0.20;
          const targetStickX = stickMoveActive
            ? restAngle + (this.shiftEngageKick >= 0 ? 0.18 : -0.18)
            : restAngle;
          this.cockpitRig.gearStickPivot.rotation.x = THREE.MathUtils.lerp(
            this.cockpitRig.gearStickPivot.rotation.x,
            targetStickX,
            Math.min(1, dt * 16)
          );
        }

        // 2) Solve 100% PURE COCKPIT-LOCAL 2-BONE IK — hide driver arms/hands during Garage Interior Preview so ZERO obstruction!
        if (this.cockpitRig.leftArmIK && this.cockpitRig.rightArmIK) {
          for (const arm of [this.cockpitRig.leftArmIK, this.cockpitRig.rightArmIK]) {
            const vis = !showGarageInterior;
            arm.shoulderCap.visible = vis;
            arm.upperArm.visible = vis;
            arm.elbowJoint.visible = vis;
            arm.forearm.visible = vis;
            arm.handGroup.visible = vis;
          }
        }
        if (
          !showGarageInterior &&
          this.cockpitRig.wheelTiltHolder &&
          this.cockpitRig.leftArmIK &&
          this.cockpitRig.rightArmIK &&
          this.cockpitRig.wheelGripLeft &&
          this.cockpitRig.wheelGripRight &&
          this.cockpitRig.gearKnobAnchor
        ) {
          this.getLocalPosInRig(this.cockpitRig.wheelGripRight, this.cockpitRig.group, this.ikTargetR);
          this.getLocalPosInRig(this.cockpitRig.wheelGripLeft, this.cockpitRig.group, this.ikTargetL);
          this.getLocalPosInRig(this.cockpitRig.gearKnobAnchor, this.cockpitRig.group, this.ikKnobTmp);

          // Exact steering-wheel rim orientation in cockpit-local space -> hands rotate WITH the wheel rim (ZERO slicing/flickering!)
          this.ikWheelQuat
            .copy(this.cockpitRig.wheelTiltHolder.quaternion)
            .multiply(this.cockpitRig.steeringPivot.quaternion);

          // Smooth 3-Phase Left-Hand Blend: Reach Down (0..0.28) -> Hold & Throw Stick (0.28..0.68) -> Return to Wheel (0.68..1.0)
          let shiftBlend = 0;
          if (this.shiftHandAnim < 0.28) {
            shiftBlend = THREE.MathUtils.smoothstep(this.shiftHandAnim, 0.0, 0.28);
          } else if (this.shiftHandAnim < 0.68) {
            shiftBlend = 1.0;
          } else if (this.shiftHandAnim < 1.0) {
            shiftBlend = 1.0 - THREE.MathUtils.smoothstep(this.shiftHandAnim, 0.68, 1.0);
          }

          if (shiftBlend > 0.001) {
            this.ikTargetL.lerp(this.ikKnobTmp, shiftBlend);
            this.ikTargetL.y += Math.sin(shiftBlend * Math.PI) * 0.036;
          }

          this.solveAndApplyArmIK(this.cockpitRig.rightArmIK, this.ikTargetR, false, 0);
          this.solveAndApplyArmIK(this.cockpitRig.leftArmIK, this.ikTargetL, true, shiftBlend);
        }

        // 3) Live 3D Footwell Pedals & Animated Driver Feet pressing Gas / Brake / Clutch in Real Time!
        if (this.cockpitRig.pedals) {
          const pd = this.cockpitRig.pedals;
          const targetGas = throttle > 0 ? throttle : this.cruiseActive ? 0.45 : 0;
          const targetBrake = brakeInput > 0 ? brakeInput : 0;
          const targetClutch = this.shiftTimer > 0 ? 1.0 : 0.0;

          this.smoothGasPedal = THREE.MathUtils.lerp(this.smoothGasPedal, targetGas, Math.min(1, dt * 16));
          this.smoothBrakePedal = THREE.MathUtils.lerp(this.smoothBrakePedal, targetBrake, Math.min(1, dt * 18));
          this.smoothClutchPedal = THREE.MathUtils.lerp(this.smoothClutchPedal, targetClutch, Math.min(1, dt * 16));

          // Physically swing hinged pedal arms forward (+X rotation pushes bottom pad away toward firewall!)
          pd.gasPivot.rotation.x = this.smoothGasPedal * 0.44;
          pd.brakePivot.rotation.x = this.smoothBrakePedal * 0.38;
          pd.clutchPivot.rotation.x = this.smoothClutchPedal * 0.42;

          // Right Driver Foot pivots cleanly between Gas (-0.128) and Brake (0.00) and presses ankle down!
          const wantBrakePos = this.smoothBrakePedal > 0.08;
          const targetFootX = wantBrakePos ? 0.0 : -0.128;
          pd.rightFootPivot.position.x = THREE.MathUtils.lerp(
            pd.rightFootPivot.position.x,
            targetFootX,
            Math.min(1, dt * 18)
          );
          const pressAmt = wantBrakePos ? this.smoothBrakePedal : this.smoothGasPedal;
          pd.rightFootPivot.rotation.x = pressAmt * 0.38;

          // Left Driver Foot moves from dead-pedal (+0.172) onto Clutch (+0.132) & depresses on gear shift!
          const targetLeftX = this.smoothClutchPedal > 0.08 ? 0.132 : 0.172;
          pd.leftFootPivot.position.x = THREE.MathUtils.lerp(
            pd.leftFootPivot.position.x,
            targetLeftX,
            Math.min(1, dt * 16)
          );
          pd.leftFootPivot.rotation.x = this.smoothClutchPedal * 0.38;
        }
      }
    }
    // Hide windshield tint mesh from inside cockpit so road view is crystal clear with ZERO gray bar!
    for (const wm of this.windshieldMeshes) {
      wm.visible = !showCockpit;
    }

    // CRITICAL: Refresh matrixWorld immediately AFTER moving & tilting chassis so cockpit camera has ZERO 1-frame jitter!
    this.root.updateMatrixWorld(true);

    this.syncLights(state.headlights, isBrakingVisual);
    if (this.brakeGlowMat) {
      const wetBoost = state.weather === 'rain' || state.weather === 'storm' ? 1.55 : 1.0;
      const targetGlow = (isBrakingVisual ? 0.72 : state.headlights ? 0.24 : 0) * wetBoost;
      this.brakeGlowMat.opacity = THREE.MathUtils.lerp(this.brakeGlowMat.opacity, Math.min(0.95, targetGlow), Math.min(1, dt * 14));
    }

    // 7. Telemetry, Realistic RPM, Gas Pump & Car Wash Detection & Zone Updates
    this.nearbyFuelStation = false;
    this.nearbyCarWash = false;
    if (isDriving) {
      const speedKmh = Math.abs(vForward) * 3.6;
      const distKm = (Math.hypot(this.velX, this.velZ) * dt) / 1000;
      // Balanced fuel burn (-35% vs before; turbo drinks slightly more; Eco Tank cuts burn -30%!)
      const ecoMult = state.custom.ecoTank ? 0.70 : 1.0;
      const fuelBurn = (0.025 + Math.abs(throttle) * (state.custom.turboBoost ? 0.12 : 0.095)) * ecoMult * dt;

      const gearLabel = isManual
        ? this.currentGear === -1
          ? 'R'
          : this.currentGear === 0
          ? 'N'
          : `M${this.currentGear}`
        : vForward < -0.25
        ? 'R'
        : Math.abs(vForward) < 0.25 && throttle === 0
        ? 'N'
        : `D${this.currentGear}`;

      const safeG = Math.max(1, Math.min(5, this.currentGear));
      const gMin = GEAR_SPEED_THRESHOLDS[safeG - 1] * 0.65;
      const gMax = GEAR_SPEED_THRESHOLDS[safeG];
      const gearFrac = THREE.MathUtils.clamp((Math.abs(vForward) - gMin) / Math.max(1, gMax - gMin), 0, 1);
      const targetRpm =
        isManual && this.currentGear === 0
          ? 850 + throttle * 4600
          : vForward < -0.2 || (isManual && this.currentGear === -1)
          ? 1200 + Math.abs(vForward) * 260
          : this.shiftTimer > 0
          ? Math.max(1300, this.smoothRpm * 0.72)
          : 820 + gearFrac * 4350 + throttle * 480;
      this.smoothRpm = THREE.MathUtils.lerp(this.smoothRpm, targetRpm, Math.min(1, dt * 10));

      const headingDeg = (THREE.MathUtils.radToDeg(Math.atan2(nFwdX, nFwdZ)) + 360) % 360;
      const zone = getZoneAt(this.root.position.x, this.root.position.z);

      let leftCity = state.leftCityObjectiveDone;
      if (this.root.position.z > 215 && !leftCity) {
        leftCity = true;
        state.showToast('ออกจากเมืองสำเร็จ!', 'มุ่งหน้าสู่จุดพักรถ ปั๊มน้ำมัน ภูเขาป่าสน และชายทะเล');
      }

      // Check if pulled up right beside a Gas Station Pump, Car Wash Bay, OR out of fuel! (Uses [Y] so [Q]/[E] stay 100% for shifting gears!)
      let drivingPrompt = null;
      if (this.fuelEmpty) {
        drivingPrompt = {
          key: 'Y',
          label: 'น้ำมันหมด! กด [Y] เติมฉุกเฉิน หรือเปิดมือถือ [M]',
          sublabel: 'หรือใช้แกลลอนสำรองในกระเป๋า [I]',
        };
      } else {
        for (const h of hotspots) {
          if (h.type === 'fuel' || h.type === 'carwash') {
            const d = this.root.position.distanceTo(h.position);
            if (d < h.radius + 3.0) {
              if (h.type === 'fuel') this.nearbyFuelStation = true;
              if (h.type === 'carwash') this.nearbyCarWash = true;
              drivingPrompt = { key: 'Y', label: h.label, sublabel: h.sublabel };
              break;
            }
          }
        }
      }
      state.setInteractionPrompt(drivingPrompt);

      state.updateTelemetry({
        speedKmh,
        rpm: THREE.MathUtils.clamp(this.smoothRpm, 780, 5800),
        fuel: Math.max(0, state.fuel - fuelBurn),
        gear: gearLabel,
        braking: isBrakingVisual,
        odometerKm: state.odometerKm + distKm,
        headingDeg,
        zoneName: zone.name,
        zoneSub: zone.sub,
        leftCityObjectiveDone: leftCity,
      });

      // Live Dynamic 3D OLED Instrument Cluster update behind the steering wheel (ALL 4 upgraded themes!)
      this.clusterUpdateAccum += dt;
      const inGarageInterior = state.activeModal === 'garage' && state.garageViewMode === 'interior';
      if (((state.cameraMode === 'hood' && !spec.isMoto) || inGarageInterior) && this.clusterUpdateAccum >= 0.05) {
        this.clusterUpdateAccum = 0;
        const pbr = getInteriorPBRSet();
        drawInstrumentCluster(
          pbr.clusterCanvas,
          speedKmh,
          this.smoothRpm,
          gearLabel,
          state.fuel,
          {
            headlights: state.headlights,
            cruise: this.cruiseActive,
            hazard: this.hazardActive,
            wipers: state.wipersOn,
          },
          state.interiorCustom.clusterStyle
        );
        pbr.clusterTex.needsUpdate = true;
      }

      this.updateCamera(dt, input, camera, state.cameraMode);
    } else {
      this.cameraInitialized = false;
    }
  }

  /**
   * Computes an object's exact position directly in `rig` local space by walking ONLY local parent matrices.
   * Completely avoids world-space roundtrips -> ZERO float32 precision jitter even at Z = 3400m!
   */
  private getLocalPosInRig(obj: THREE.Object3D, rig: THREE.Object3D, out: THREE.Vector3): THREE.Vector3 {
    out.copy(obj.position);
    let cur = obj.parent;
    while (cur && cur !== rig) {
      cur.updateMatrix();
      out.applyMatrix4(cur.matrix);
      cur = cur.parent;
    }
    return out;
  }

  /**
   * Zero-GC, 100% Pure Cockpit-Local Analytical 2-Bone Arm Inverse Kinematics Solver:
   * Connects Shoulder -> Upper Arm Sleeve -> Elbow Joint -> Forearm -> Wrist -> Articulated Hand seamlessly
   * with pure local-space orthonormal hand basis (NEVER calls world-space Object3D.lookAt -> ZERO hand twisting/shaking!).
   */
  private solveAndApplyArmIK(
    arm: DriverArmIK,
    target: THREE.Vector3,
    isLeft: boolean,
    shiftBlend: number
  ): void {
    const s = arm.shoulderLocal;
    const L1 = arm.upperLen;
    const L2 = arm.lowerLen;

    this.ikDir.copy(target).sub(s);
    const rawDist = this.ikDir.length();
    const d = THREE.MathUtils.clamp(rawDist, 0.08, L1 + L2 - 0.008);
    this.ikDir.normalize();

    // Law of cosines for exact elbow bend angle
    const cosA = THREE.MathUtils.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const a = d * cosA;
    const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));

    // Orthogonal outward/downward elbow pole direction
    this.ikBend.copy(arm.elbowHintLocal).sub(s);
    this.ikBend.addScaledVector(this.ikDir, -this.ikBend.dot(this.ikDir));
    if (this.ikBend.lengthSq() < 1e-5) this.ikBend.set(isLeft ? 1 : -1, -1, 0);
    this.ikBend.normalize();

    // Exact 3D Elbow position in cockpit-local space
    this.ikElbow.copy(s).addScaledVector(this.ikDir, a).addScaledVector(this.ikBend, h);

    // 1. Place & orient Upper Arm (Shoulder -> Elbow)
    arm.upperArm.position.copy(s);
    this.ikDir.copy(this.ikElbow).sub(s).normalize();
    arm.upperArm.quaternion.setFromUnitVectors(this.ikUp, this.ikDir);

    // 2. Place Elbow Joint Ball
    arm.elbowJoint.position.copy(this.ikElbow);

    // 3. Place & orient Forearm (Elbow -> Wrist/Target)
    arm.forearm.position.copy(this.ikElbow);
    this.ikDir.copy(target).sub(this.ikElbow).normalize();
    arm.forearm.quaternion.setFromUnitVectors(this.ikUp, this.ikDir);

    // 4. Lock Articulated Hand cleanly onto Steering Wheel Rim orientation (or smoothly slerp to Gear Knob during shift!)
    arm.handGroup.position.copy(target);
    if (shiftBlend <= 0.001) {
      arm.handGroup.quaternion.copy(this.ikWheelQuat);
    } else {
      this.ikHandQuat.copy(this.ikWheelQuat).slerp(this.ikShiftQuat, shiftBlend);
      arm.handGroup.quaternion.copy(this.ikHandQuat);
    }
  }

  private updateCamera(
    dt: number,
    input: InputManager,
    camera: THREE.PerspectiveCamera,
    mode: 'chase' | 'chase_far' | 'hood'
  ): void {
    const spec = this.activeSpec;

    // Free-look via Mouse Drag (desktop) or Touch Drag (mobile) in ALL driving cameras!
    const mouse = input.consumeMouseDelta();
    if (Math.abs(mouse.x) > 0.01 || Math.abs(mouse.y) > 0.01) {
      const sens = 0.0028;
      this.lookYaw -= mouse.x * sens;
      // Allow glancing smoothly all the way down into the open footwell (-1.18 rad / -68°) to clearly watch feet press Gas/Brake/Clutch!
      this.lookPitch = THREE.MathUtils.clamp(this.lookPitch - mouse.y * sens, -1.18, 0.58);
      if (mode === 'hood') {
        // Inside cockpit: look left/right up to ±125° to check side mirrors & side windows!
        this.lookYaw = THREE.MathUtils.clamp(this.lookYaw, -2.18, 2.18);
      } else {
        // Outside chase: full 360° orbit around vehicle!
        while (this.lookYaw > Math.PI) this.lookYaw -= Math.PI * 2;
        while (this.lookYaw < -Math.PI) this.lookYaw += Math.PI * 2;
      }
      this.lookIdleTimer = 0;
    } else if (!input.isActivelyLooking) {
      this.lookIdleTimer += dt;
      // Gently return forward after 2.6s when cruising fast, or press [R] anytime to recenter immediately
      if (this.lookIdleTimer > 2.6 && Math.abs(this.speed) > 6.5) {
        this.lookYaw = THREE.MathUtils.lerp(this.lookYaw, 0, Math.min(1, dt * 1.4));
        this.lookPitch = THREE.MathUtils.lerp(this.lookPitch, 0, Math.min(1, dt * 1.8));
      }
    }

    if (mode === 'hood') {
      // Driver-Seat Cockpit View locked onto updated chassisGroup.matrixWorld -> ZERO shake, free-look left/right!
      const [hx, hy, hz] = spec.hoodCamLocal;
      const hoodPos = new THREE.Vector3(hx, hy, hz).applyMatrix4(this.chassisGroup.matrixWorld);
      if (this.crashShake > 0.01) {
        hoodPos.x += (Math.random() - 0.5) * 0.14 * this.crashShake;
        hoodPos.y += (Math.random() - 0.5) * 0.14 * this.crashShake;
      }
      const localDir = new THREE.Vector3(
        Math.sin(this.lookYaw) * Math.cos(this.lookPitch),
        Math.sin(this.lookPitch) - 0.02,
        Math.cos(this.lookYaw) * Math.cos(this.lookPitch)
      );
      const hoodLook = new THREE.Vector3(hx, hy, hz)
        .addScaledVector(localDir, 12)
        .applyMatrix4(this.chassisGroup.matrixWorld);
      camera.position.copy(hoodPos);
      camera.lookAt(hoodLook);
      // Drunk driving gentle camera sway when alcohol >= 25%
      const alcHood = gameStore.getState().alcoholLevel ?? 0;
      if (alcHood >= 25) {
        const amt = Math.min(1, (alcHood - 25) / 65);
        const t = performance.now() * 0.0018;
        camera.rotation.z += Math.sin(t) * 0.045 * amt + Math.sin(t * 2.1) * 0.018 * amt;
      }
      // Adjustable Cockpit FOV from Settings [O] (55°–95°) + exhilarating subtle speed warp (+7° at top speed)!
      const speedWarp = Math.min(7, (Math.abs(this.speed) / 36) * 7);
      const targetCockpitFov = THREE.MathUtils.clamp(
        (gameStore.getState().settings.cockpitFov ?? 74) + speedWarp,
        55,
        102
      );
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetCockpitFov, Math.min(1, dt * 7));
      camera.updateProjectionMatrix();
      return;
    }

    // Dynamic chase camera with gentle cornering sway, speed pullback & 360° free-look orbit!
    const speedNorm = Math.abs(this.speed) / spec.maxSpeedMs;
    const distMult = mode === 'chase_far' ? 1.28 : 1.0;
    const dist = (spec.chaseDist + speedNorm * 1.1) * distMult;
    const height = spec.chaseHeight * (mode === 'chase_far' ? 1.14 : 1.0) - this.lookPitch * 2.4;

    // Quick Rear-Glance while holding [V] in chase driving view!
    const glanceBack = input.isDown('KeyV') ? Math.PI : 0;
    const orbitYaw = this.root.rotation.y + this.lookYaw + glanceBack;
    const orbitFwd = new THREE.Vector3(Math.sin(orbitYaw), 0, Math.cos(orbitYaw));
    const sideSway = new THREE.Vector3(Math.cos(this.root.rotation.y), 0, -Math.sin(this.root.rotation.y))
      .multiplyScalar(-this.yawRate * 0.45 * Math.cos(this.lookYaw));

    const desiredPos = this.root.position
      .clone()
      .addScaledVector(orbitFwd, -dist)
      .add(sideSway)
      .add(new THREE.Vector3(0, Math.max(1.0, height), 0));
    const desiredLook = this.root.position
      .clone()
      .addScaledVector(orbitFwd, 5.5)
      .add(new THREE.Vector3(0, 1.25, 0));

    if (!this.cameraInitialized) {
      this.camPosSmooth.copy(desiredPos);
      this.camLookSmooth.copy(desiredLook);
      this.cameraInitialized = true;
    } else {
      this.camPosSmooth.lerp(desiredPos, Math.min(1, dt * 9.5));
      this.camLookSmooth.lerp(desiredLook, Math.min(1, dt * 11.5));
    }

    camera.position.copy(this.camPosSmooth);
    if (this.crashShake > 0.01) {
      camera.position.x += (Math.random() - 0.5) * 0.25 * this.crashShake;
      camera.position.y += (Math.random() - 0.5) * 0.25 * this.crashShake;
    }
    camera.lookAt(this.camLookSmooth);
    const alcChase = gameStore.getState().alcoholLevel ?? 0;
    if (alcChase >= 25) {
      const amt = Math.min(1, (alcChase - 25) / 65);
      const t = performance.now() * 0.0017;
      camera.rotation.z += Math.sin(t) * 0.036 * amt;
    }

    const targetFov = 56 + speedNorm * 13;
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 4.5));
    camera.updateProjectionMatrix();
  }
}
