import { createStore } from 'zustand/vanilla';

export type GameMode = 'title' | 'playing' | 'paused';
export type ControlMode = 'foot' | 'driving';
export type FootCameraMode = 'first' | 'third';
export type VehicleCameraMode = 'chase' | 'chase_far' | 'hood';
export type VehicleId = 'pickup' | 'campervan' | 'sedan';
export type ActiveModal = 'none' | 'shop' | 'inventory' | 'phone' | 'settings';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface GameSettings {
  graphics: GraphicsQuality;
  masterVolume: number; // 0..100
  engineVolume: number; // 0..100
  muted: boolean;
}

function loadSavedSettings(): GameSettings {
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);
  const defaults: GameSettings = {
    graphics: isMobile ? 'low' : 'medium',
    masterVolume: 75,
    engineVolume: 75,
    muted: false,
  };
  try {
    const raw = localStorage.getItem('roadtrip_settings_v1');
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    // ignore storage errors
  }
  return defaults;
}

export interface NavPinState {
  label: string;
  x: number;
  z: number;
}

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  subtitle: string;
  modelUrl: string;
  wheelRadius: number;
  wheelbase: number;
  maxSpeedMs: number;
  accelForce: number;
  brakeForce: number;
  grip: number;
  suspensionSoftness: number;
  cargoCapacity: number;
  driverDoorLocal: [number, number, number];
  bedInteractLocal: [number, number, number];
  headlightZ: number;
  headlightY: number;
  hoodCamLocal: [number, number, number];
  chaseDist: number;
  chaseHeight: number;
}

export const VEHICLE_CATALOG: Record<VehicleId, VehicleSpec> = {
  pickup: {
    id: 'pickup',
    name: 'Overland 4x4',
    subtitle: 'รถกระบะยกสูง · บรรทุกเยอะ ลุยทุกสภาพทาง',
    modelUrl: '/assets/models/pickup_overland.glb',
    wheelRadius: 0.41,
    wheelbase: 3.06,
    maxSpeedMs: 36.0,
    accelForce: 11.2,
    brakeForce: 23.0,
    grip: 7.4,
    suspensionSoftness: 1.0,
    cargoCapacity: 12,
    driverDoorLocal: [-1.55, 0.9, 0.35],
    bedInteractLocal: [0, 0.9, -2.55],
    headlightZ: 2.48,
    headlightY: 1.04,
    hoodCamLocal: [-0.36, 1.66, 0.52],
    chaseDist: 6.8,
    chaseHeight: 2.65,
  },
  campervan: {
    id: 'campervan',
    name: 'Nomad Camper RV',
    subtitle: 'รถบ้านแคมป์เปอร์ · โซลาร์เซลล์ นุ่มนวล จุสูงสุด',
    modelUrl: '/assets/models/campervan_rv.glb',
    wheelRadius: 0.40,
    wheelbase: 3.07,
    maxSpeedMs: 30.0,
    accelForce: 8.6,
    brakeForce: 19.5,
    grip: 6.2,
    suspensionSoftness: 1.38,
    cargoCapacity: 16,
    driverDoorLocal: [-1.62, 1.0, 1.35],
    bedInteractLocal: [0, 1.0, -2.75],
    headlightZ: 2.58,
    headlightY: 0.98,
    hoodCamLocal: [-0.38, 1.98, 1.45],
    chaseDist: 7.6,
    chaseHeight: 3.1,
  },
  sedan: {
    id: 'sedan',
    name: 'Nordic Touring GT',
    subtitle: 'รถเก๋งทัวร์ริ่ง · อัตราเร่งไว เข้าโค้งหนึบ',
    modelUrl: '/assets/models/touring_sedan.glb',
    wheelRadius: 0.35,
    wheelbase: 2.86,
    maxSpeedMs: 46.0,
    accelForce: 14.5,
    brakeForce: 27.0,
    grip: 9.8,
    suspensionSoftness: 0.65,
    cargoCapacity: 6,
    driverDoorLocal: [-1.45, 0.75, 0.25],
    bedInteractLocal: [0, 0.8, -2.4],
    headlightZ: 2.34,
    headlightY: 0.74,
    hoodCamLocal: [-0.34, 1.24, 0.3],
    chaseDist: 6.1,
    chaseHeight: 2.2,
  },
};

export interface ShopItemDef {
  id: string;
  name: string;
  category: 'food' | 'drink' | 'ingredient' | 'gear';
  desc: string;
  price: number;
  hungerGain?: number;
  thirstGain?: number;
  energyGain?: number;
}

export const SHOP_CATALOG: ShopItemDef[] = [
  {
    id: 'krapao_box',
    name: 'ข้าวกล่องกะเพราไข่ดาว',
    category: 'food',
    desc: 'อิ่มท้องพร้อมลุย (+34 ความอิ่ม)',
    price: 55,
    hungerGain: 34,
  },
  {
    id: 'mineral_water',
    name: 'น้ำแร่ธรรมชาติ 1.5 ลิตร',
    category: 'drink',
    desc: 'ดับกระหายระหว่างทาง (+38 น้ำดื่ม)',
    price: 25,
    thirstGain: 38,
  },
  {
    id: 'iced_coffee',
    name: 'กาแฟสดเย็น (อเมริกาโน่)',
    category: 'drink',
    desc: 'แก้ง่วงตอนขับไกล (+20 น้ำ, +32 สดชื่น)',
    price: 65,
    thirstGain: 20,
    energyGain: 32,
  },
  {
    id: 'cup_noodle',
    name: 'บะหมี่ถ้วยร้อน',
    category: 'food',
    desc: 'รองท้องง่าย ๆ (+22 ความอิ่ม)',
    price: 22,
    hungerGain: 22,
  },
  {
    id: 'bbq_set',
    name: 'ชุดเนื้อย่างและผักสดแคมป์ปิ้ง',
    category: 'ingredient',
    desc: 'วัตถุดิบสำหรับปิ้งย่างที่ลานกางเต็นท์',
    price: 240,
  },
  {
    id: 'charcoal_bag',
    name: 'ถ่านไม้และชุดจุดไฟสนาม',
    category: 'gear',
    desc: 'สำหรับก่อกองไฟและทำอาหารกลางแจ้ง',
    price: 85,
  },
  {
    id: 'snack_trailmix',
    name: 'ถั่วอบและขนมขบเคี้ยว',
    category: 'food',
    desc: 'ทานเล่นตอนขับรถ (+15 ความอิ่ม, +8 สดชื่น)',
    price: 40,
    hungerGain: 15,
    energyGain: 8,
  },
];

export interface InventoryEntry {
  itemId: string;
  qty: number;
}

export interface PackableItemDef {
  id: string;
  name: string;
  detail: string;
  packed: boolean;
}

export interface InteractionPrompt {
  key: string;
  label: string;
  sublabel?: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  subtitle?: string;
}

export interface DialogueNotice {
  name: string;
  role: string;
  text: string;
}

export interface GameState {
  gameMode: GameMode;
  controlMode: ControlMode;
  footCameraMode: FootCameraMode;
  cameraMode: VehicleCameraMode;
  selectedVehicleId: VehicleId;
  activeModal: ActiveModal;
  activeDialogue: DialogueNotice | null;
  settings: GameSettings;

  // Economy & Real Inventory
  money: number;
  inventory: InventoryEntry[];

  // Survival (0 - 100)
  hunger: number;
  thirst: number;
  energy: number;

  // Vehicle Telemetry
  speedKmh: number;
  rpm: number;
  fuel: number;
  gear: string;
  headlights: boolean;
  braking: boolean;
  odometerKm: number;

  // World
  timeHours: number;
  headingDeg: number;
  zoneName: string;
  zoneSub: string;
  navPin: NavPinState | null;
  playerX: number;
  playerZ: number;

  // Story, Packing & Landmarks
  heldItemId: string | null;
  items: PackableItemDef[];
  leftCityObjectiveDone: boolean;
  visitedLandmarks: string[];

  // UI
  journalOpen: boolean;
  interactionPrompt: InteractionPrompt | null;
  toast: ToastNotice | null;

  // Actions
  setGameMode: (mode: GameMode) => void;
  setControlMode: (mode: ControlMode) => void;
  toggleFootCameraMode: () => void;
  cycleCameraMode: () => void;
  setSelectedVehicle: (id: VehicleId) => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  setNavPin: (pin: NavPinState | null) => void;
  setDialogue: (d: DialogueNotice | null) => void;
  setHeldItem: (id: string | null) => void;
  markItemPacked: (id: string) => void;
  buyItems: (cart: Record<string, number>) => boolean;
  useInventoryItem: (itemId: string) => void;
  refuelVehicle: () => void;
  visitLandmark: (landmarkId: string, title: string) => void;
  setInteractionPrompt: (prompt: InteractionPrompt | null) => void;
  toggleJournal: () => void;
  toggleHeadlights: () => void;
  advanceTime: (hours: number) => void;
  showToast: (title: string, subtitle?: string) => void;
  updateTelemetry: (
    patch: Partial<
      Pick<
        GameState,
        | 'speedKmh'
        | 'rpm'
        | 'fuel'
        | 'gear'
        | 'braking'
        | 'odometerKm'
        | 'headingDeg'
        | 'zoneName'
        | 'zoneSub'
        | 'leftCityObjectiveDone'
        | 'playerX'
        | 'playerZ'
      >
    >
  ) => void;
  tickSurvival: (dt: number, isDriving: boolean) => void;
}

const INITIAL_ITEMS: PackableItemDef[] = [
  { id: 'tent', name: 'เต็นท์สนาม 2 คน', detail: 'ห้องนั่งเล่น · ข้างโซฟา', packed: false },
  { id: 'cooler', name: 'กล่องเสบียงและข้าวกล่อง', detail: 'เคาน์เตอร์ครัว', packed: false },
  { id: 'water', name: 'แกลลอนน้ำดื่ม 10 ลิตร', detail: 'เฉลียงหน้าบ้าน', packed: false },
  { id: 'duffel', name: 'กระเป๋าเสื้อผ้าออกทริป', detail: 'ห้องนอน · ปลายเตียง', packed: false },
];

let toastCounter = 1;

export const gameStore = createStore<GameState>((set, get) => ({
  gameMode: 'title',
  controlMode: 'foot',
  footCameraMode: 'third',
  cameraMode: 'chase',
  selectedVehicleId: 'pickup',
  activeModal: 'none',
  activeDialogue: null,
  settings: loadSavedSettings(),

  money: 3500,
  inventory: [
    { itemId: 'krapao_box', qty: 1 },
    { itemId: 'mineral_water', qty: 2 },
  ],

  hunger: 88,
  thirst: 84,
  energy: 92,

  speedKmh: 0,
  rpm: 820,
  fuel: 72,
  gear: 'P',
  headlights: false,
  braking: false,
  odometerKm: 1248.6,

  timeHours: 8.6,
  headingDeg: 0,
  zoneName: 'บ้านพักชานเมือง',
  zoneSub: 'เตรียมสัมภาระและออกเดินทาง',
  navPin: { label: 'วัดผาสนธรรมาราม (องค์พระใหญ่)', x: 50, z: 555 },
  playerX: 18,
  playerZ: -1,

  heldItemId: null,
  items: INITIAL_ITEMS.map((i) => ({ ...i })),
  leftCityObjectiveDone: false,
  visitedLandmarks: [],

  journalOpen: false,
  interactionPrompt: null,
  toast: null,

  setGameMode: (gameMode) => set({ gameMode }),
  setControlMode: (controlMode) =>
    set((s) => ({
      controlMode,
      gear: controlMode === 'driving' ? 'D1' : 'P',
      speedKmh: controlMode === 'foot' ? 0 : s.speedKmh,
      rpm: controlMode === 'foot' ? 0 : 850,
    })),
  toggleFootCameraMode: () =>
    set((s) => ({
      footCameraMode: s.footCameraMode === 'first' ? 'third' : 'first',
    })),
  cycleCameraMode: () =>
    set((s) => ({
      cameraMode:
        s.cameraMode === 'chase'
          ? 'chase_far'
          : s.cameraMode === 'chase_far'
          ? 'hood'
          : 'chase',
    })),
  setSelectedVehicle: (selectedVehicleId) => set({ selectedVehicleId }),
  openModal: (activeModal) => set({ activeModal, activeDialogue: null }),
  closeModal: () => set({ activeModal: 'none' }),
  updateSettings: (patch) =>
    set((s) => {
      const next = { ...s.settings, ...patch };
      try {
        localStorage.setItem('roadtrip_settings_v1', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return { settings: next };
    }),
  setNavPin: (navPin) => set({ navPin }),
  setDialogue: (activeDialogue) => set({ activeDialogue }),
  setHeldItem: (heldItemId) => set({ heldItemId }),
  markItemPacked: (id) =>
    set((s) => ({
      heldItemId: s.heldItemId === id ? null : s.heldItemId,
      items: s.items.map((item) => (item.id === id ? { ...item, packed: true } : item)),
    })),
  buyItems: (cart) => {
    const s = get();
    let total = 0;
    let totalUnits = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const def = SHOP_CATALOG.find((x) => x.id === id);
      if (def) {
        total += def.price * qty;
        totalUnits += qty;
      }
    }
    if (totalUnits === 0) return false;
    if (total > s.money) {
      s.showToast('เงินไม่พอชำระสินค้า', `ยอดรวม ฿${total} (คงเหลือ ฿${s.money})`);
      return false;
    }

    const nextInv = s.inventory.map((e) => ({ ...e }));
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const existing = nextInv.find((e) => e.itemId === id);
      if (existing) existing.qty += qty;
      else nextInv.push({ itemId: id, qty });
    }

    set({ money: s.money - total, inventory: nextInv, activeModal: 'none' });
    s.showToast(`ชำระเงินเรียบร้อย ฿${total}`, `เก็บสินค้า ${totalUnits} ชิ้นลงกระเป๋าและรถแล้ว (กด [I] เพื่อเปิดดู)`);
    return true;
  },
  useInventoryItem: (itemId) => {
    const s = get();
    const def = SHOP_CATALOG.find((x) => x.id === itemId);
    const entry = s.inventory.find((e) => e.itemId === itemId);
    if (!def || !entry || entry.qty <= 0) return;
    if (!def.hungerGain && !def.thirstGain && !def.energyGain) {
      s.showToast(`${def.name}`, 'เก็บไว้ใช้ตอนกางเต็นท์ก่อกองไฟ (Sprint 2)');
      return;
    }

    const nextInv = s.inventory
      .map((e) => (e.itemId === itemId ? { ...e, qty: e.qty - 1 } : e))
      .filter((e) => e.qty > 0);

    set({
      inventory: nextInv,
      hunger: Math.min(100, s.hunger + (def.hungerGain ?? 0)),
      thirst: Math.min(100, s.thirst + (def.thirstGain ?? 0)),
      energy: Math.min(100, s.energy + (def.energyGain ?? 0)),
    });
    s.showToast(`ใช้ "${def.name}" แล้ว`, def.desc);
  },
  refuelVehicle: () => {
    const s = get();
    const missingPct = Math.max(0, 100 - s.fuel);
    if (missingPct < 2) {
      s.showToast('น้ำมันเต็มถังอยู่แล้ว');
      return;
    }
    const liters = Math.ceil((missingPct / 100) * 55);
    const cost = liters * 36;
    if (s.money < cost) {
      s.showToast('เงินไม่พอเติมเต็มถัง', `ต้องการ ฿${cost}`);
      return;
    }
    set({ fuel: 100, money: s.money - cost });
    s.showToast(`เติมน้ำมันเต็มถัง (+${liters} ลิตร)`, `ชำระเงิน ฿${cost} · เงินคงเหลือ ฿${s.money - cost}`);
  },
  visitLandmark: (landmarkId, title) => {
    const s = get();
    if (s.visitedLandmarks.includes(landmarkId)) {
      s.showToast(`เช็กอิน "${title}" แล้ว`, 'บันทึกอยู่ในสมุดเดินทางเรียบร้อย');
      return;
    }
    set({ visitedLandmarks: [...s.visitedLandmarks, landmarkId] });
    s.showToast(`เช็กอินแลนด์มาร์คสำเร็จ: ${title}`, 'ประทับตราลงสมุดบันทึกการเดินทางแล้ว!');
  },
  setInteractionPrompt: (interactionPrompt) => set({ interactionPrompt }),
  toggleJournal: () => set((s) => ({ journalOpen: !s.journalOpen })),
  toggleHeadlights: () => set((s) => ({ headlights: !s.headlights })),
  advanceTime: (hours) =>
    set((s) => ({
      timeHours: (s.timeHours + hours + 24) % 24,
    })),
  showToast: (title, subtitle) => {
    const id = ++toastCounter;
    set({ toast: { id, title, subtitle } });
    window.setTimeout(() => {
      if (get().toast?.id === id) {
        set({ toast: null });
      }
    }, 3600);
  },
  updateTelemetry: (patch) => set(patch),
  tickSurvival: (dt, isDriving) =>
    set((s) => {
      if (s.activeModal !== 'none') return s;
      const hungerRate = isDriving ? 0.14 : 0.1;
      const thirstRate = isDriving ? 0.2 : 0.15;
      const energyRate = isDriving ? 0.12 : 0.08;
      const nextTime = (s.timeHours + dt * 0.008) % 24;
      return {
        hunger: Math.max(0, s.hunger - hungerRate * dt),
        thirst: Math.max(0, s.thirst - thirstRate * dt),
        energy: Math.max(0, s.energy - energyRate * dt),
        timeHours: nextTime,
      };
    }),
}));
