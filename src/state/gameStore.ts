import { createStore } from 'zustand/vanilla';
import { CoolerItemDef, CoolerPlacedItem, getCoolerDef } from '../ui/CoolerOrganizer';
import { emitConsume3D } from '../world/ConsumableProps3D';

export type GameMode = 'title' | 'playing' | 'paused';
export type ControlMode = 'foot' | 'driving';
export type FootCameraMode = 'first' | 'third';
export type VehicleCameraMode = 'chase' | 'chase_far' | 'hood';
export type VehicleId = 'pickup' | 'campervan' | 'sedan' | 'van' | 'moto' | 'tuktuk' | 'police_pickup';
export type WeatherMode = 'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow';
export type HornType = 'standard' | 'airhorn' | 'samcha';
export type TurnSignal = 'off' | 'left' | 'right';
export type ActiveModal =
  | 'none'
  | 'shop'
  | 'market'
  | 'inventory'
  | 'phone'
  | 'settings'
  | 'garage'
  | 'cook'
  | 'fishing'
  | 'carwash'
  | 'photostudio'
  | 'home_upgrade'
  | 'home_cook'
  | 'life_hub'
  | 'cooler'
  | 'fridge'
  | 'breathalyzer'
  | 'mookratha_party'
  | 'pitstop'
  | 'carnival'
  | 'social_os'
  | 'wedding';

export interface SocialPost {
  id: number;
  photoDataUrl: string;
  caption: string;
  timeText: string;
  likes: number;
  comments: Array<{ author: string; text: string }>;
}

export interface LotteryDrawInfo {
  winningNumber: string;
  wonAmount: number;
  day: number;
}

export type PetType = 'none' | 'dog' | 'cat';
export type FestivalMode = 'normal' | 'songkran' | 'loykrathong' | 'nightmarket';
export type OutfitId = 'casual' | 'camping' | 'beach' | 'taxi_pro' | 'winter';
export type BusinessId = 'cafe_share' | 'gas_share' | 'market_stall';
export type GardenUpgradeId = 'mookratha_sala' | 'koi_pond' | 'veggie_plot' | 'garden_lights';
export type GarageFocusPart = 'overview' | 'steering' | 'screen' | 'cluster' | 'shifter' | 'mirror' | 'cup' | 'ornament';

export type GardenUpgrades = Record<GardenUpgradeId, boolean>;
export const DEFAULT_GARDEN_UPGRADES: GardenUpgrades = {
  mookratha_sala: false,
  koi_pond: false,
  veggie_plot: false,
  garden_lights: false,
};

export interface BusinessDef {
  id: BusinessId;
  name: string;
  desc: string;
  price: number;
  dailyIncome: number;
}

export const BUSINESS_CATALOG: BusinessDef[] = [
  { id: 'market_stall', name: 'แผงของอร่อยตลาดนัด กม.2', desc: 'รับส่วนแบ่งกำไรทุกเช้าตอนตื่นนอน', price: 3200, dailyIncome: 320 },
  { id: 'cafe_share', name: 'หุ้นส่วน ดอยหมอก คาเฟ่', desc: 'กาแฟดริปยอดฮิตบนเขา ทำเงินประจำทุกวัน', price: 4500, dailyIncome: 460 },
  { id: 'gas_share', name: 'หุ้นส่วน ปั๊มน้ำมันชุมชน #1', desc: 'รายได้มั่นคงตลอดทางหลวง 104', price: 6200, dailyIncome: 650 },
];

export interface GardenUpgradeDef {
  id: GardenUpgradeId;
  name: string;
  desc: string;
  price: number;
}

export const GARDEN_UPGRADE_CATALOG: GardenUpgradeDef[] = [
  { id: 'veggie_plot', name: 'แปลงผักสวนครัวหลังบ้าน', desc: 'เดินมาเก็บผักสดฟรีทุกวันเอาไปทำกับข้าวในครัวได้', price: 650 },
  { id: 'garden_lights', name: 'ไฟสนามโซลาร์เซลล์อัตโนมัติ', desc: 'ส่องแสงอุ่นรอบสวนหน้าบ้านยามค่ำคืน', price: 780 },
  { id: 'koi_pond', name: 'บ่อปลาคาร์ปหินธรรมชาติ', desc: 'บ่อน้ำใสพร้อมปลาว่ายน้ำ เพิ่มบรรยากาศบ้านหรู +อารมณ์', price: 1450 },
  { id: 'mookratha_sala', name: 'ศาลาหมูกระทะ & โต๊ะไม้หน้าบ้าน', desc: 'จุดนัดเพื่อนไอ้บาส-พี่เมย์และน้องมินนั่งปิ้งย่างที่บ้าน', price: 2100 },
];

export interface OutfitDef {
  id: OutfitId;
  name: string;
  price: number;
  playerJacket: number;
  playerPants: number;
  minCardigan: number;
  minDenim: number;
}

export const OUTFIT_CATALOG: OutfitDef[] = [
  { id: 'casual', name: 'ชุดลำลองชิลล์ (เดิม)', price: 0, playerJacket: 0xb54c2e, playerPants: 0x2c3642, minCardigan: 0xe8c4be, minDenim: 0x5c7fa3 },
  { id: 'camping', name: 'ชุดแคมป์ปิ้งเดินป่า', price: 480, playerJacket: 0x3b593c, playerPants: 0x6b5b44, minCardigan: 0x6d8b6a, minDenim: 0x3d352e },
  { id: 'beach', name: 'ชุดเที่ยวทะเลอ่าวใต้', price: 520, playerJacket: 0x2b8ea8, playerPants: 0xe6decb, minCardigan: 0xf4b6a4, minDenim: 0xe8e2d4 },
  { id: 'taxi_pro', name: 'ชุดทำงานคนขับมือโปร', price: 580, playerJacket: 0x23476b, playerPants: 0x1e2228, minCardigan: 0xf4e4c1, minDenim: 0x2e3b4e },
  { id: 'winter', name: 'ชุดกันหนาวดอยหิมะ', price: 720, playerJacket: 0x7c2d3a, playerPants: 0x242830, minCardigan: 0xdbe6f2, minDenim: 0x3a4252 },
];

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  reward: number;
}

export const ACHIEVEMENT_CATALOG: AchievementDef[] = [
  { id: 'first_job', title: 'มือใหม่สายขับ', desc: 'ทำงานขับรถส่งของ/แท็กซี่สำเร็จครั้งแรก', reward: 200 },
  { id: 'five_star', title: 'นักขับ 5 ดาว', desc: 'ส่งผู้โดยสารแท็กซี่ด้วยคะแนน 4.8★ ขึ้นไป', reward: 450 },
  { id: 'boss', title: 'เถ้าแก่น้อย ทล.104', desc: 'ลงทุนซื้อธุรกิจรับรายได้ Passive แห่งแรก', reward: 500 },
  { id: 'home_owner', title: 'เจ้าของบ้านในฝัน', desc: 'อัปเกรดของในบ้าน 2 ชั้นครบ 3 รายการขึ้นไป', reward: 400 },
  { id: 'iron_chef', title: 'เชฟกระทะเหล็ก', desc: 'ทำอาหารที่บ้านหรือย่าง BBQ สุกสมบูรณ์', reward: 250 },
  { id: 'pet_lover', title: 'คนรักสัตว์ตัวจริง', desc: 'รับเลี้ยงน้องหมาหรือแมวส้มเข้าบ้าน', reward: 250 },
  { id: 'soulmate', title: 'คู่แท้ทางหลวง 104', desc: 'พาแฟนออกเดตสำเร็จ หรือความสัมพันธ์ครบ 90', reward: 600 },
  { id: 'legend_104', title: 'ตำนานทางหลวง 104', desc: 'เช็กอินแลนด์มาร์คครบ 4 แห่งขึ้นไป', reward: 800 },
];

export interface TowMissionState {
  active: boolean;
  carLabel: string;
  brokenX: number;
  brokenZ: number;
  hooked: boolean;
  dropX: number;
  dropZ: number;
  reward: number;
}

export const FESTIVAL_INFO: Record<FestivalMode, { name: string; bonus: string }> = {
  normal: { name: 'วันปกติ', bonus: 'บรรยากาศสบายๆ ริมทางหลวง 104' },
  songkran: { name: 'วันสงกรานต์', bonus: 'ค่าจ้างขับรถ +25% · ถนนเปียกชุ่มเย็นสบาย!' },
  loykrathong: { name: 'วันลอยกระทง', bonus: 'โคมลอยทองเต็มฟ้า · โบนัสเดต & ความรัก x2!' },
  nightmarket: { name: 'ตลาดนัดกลางคืน', bonus: 'ส่วนลดอาหารตลาด & มินิมาร์ท -25%!' },
};

export type HomeUpgradeId =
  | 'kitchenPro'
  | 'sofaLounge'
  | 'smartTv'
  | 'rainShower'
  | 'doubleBed'
  | 'balconyLounge'
  | 'jacuzziPool'
  | 'aquariumTank';

export type HomeUpgrades = Record<HomeUpgradeId, boolean>;

export interface HomeUpgradeDef {
  id: HomeUpgradeId;
  floor: 'ชั้น 1' | 'ชั้น 2';
  room: string;
  name: string;
  desc: string;
  buff: string;
  price: number;
}

export const DEFAULT_HOME_UPGRADES: HomeUpgrades = {
  kitchenPro: false,
  sofaLounge: false,
  smartTv: false,
  rainShower: false,
  doubleBed: false,
  balconyLounge: false,
  jacuzziPool: false,
  aquariumTank: false,
};

export const HOME_UPGRADE_CATALOG: HomeUpgradeDef[] = [
  {
    id: 'kitchenPro',
    floor: 'ชั้น 1',
    room: 'ห้องครัว',
    name: 'ครัวเชฟมือโปร & เครื่องชงกาแฟ',
    desc: 'อัปเกรดเตาแก๊ส 4 หัว เครื่องดูดควันสแตนเลส และเครื่องชงกาแฟสด',
    buff: 'ทำอาหารอิ่มขึ้น +25% · ห่อข้าวกล่องพกไปทำงานฟรี',
    price: 1200,
  },
  {
    id: 'sofaLounge',
    floor: 'ชั้น 1',
    room: 'ห้องนั่งเล่น',
    name: 'ชุดโซฟาหนัง L-Shape & โคมไฟอุ่น',
    desc: 'โซฟานุ่มขนาดใหญ่พร้อมหมอนอิงและโต๊ะกลางไม้โอ๊ค นั่งดูหนังสบายสองคน',
    buff: 'นั่งพักบนโซฟาเพิ่มอารมณ์ดี +40% · พลังงาน +25%',
    price: 1500,
  },
  {
    id: 'smartTv',
    floor: 'ชั้น 1',
    room: 'ห้องนั่งเล่น',
    name: 'สมาร์ททีวี OLED 65" & ซาวด์บาร์',
    desc: 'จอภาพคมชัดระดับโรงหนังพร้อมลำโพงรอบทิศทางสำหรับคืนดูหนังกับแฟน',
    buff: 'ดูหนังบนโซฟาเพิ่มอารมณ์ +30% และความสัมพันธ์ +12',
    price: 2200,
  },
  {
    id: 'rainShower',
    floor: 'ชั้น 1',
    room: 'ห้องน้ำ',
    name: 'ฝักบัวเรนชาวเวอร์ & เครื่องทำน้ำอุ่น',
    desc: 'อาบน้ำอุ่นละอองนุ่มพร้อมกระจกกั้นโซนเปียกและแสงสปาอุ่น',
    buff: 'อาบน้ำสะอาด 100% · พลังงาน +35% · อารมณ์ +30%',
    price: 1400,
  },
  {
    id: 'doubleBed',
    floor: 'ชั้น 2',
    room: 'ห้องนอนใหญ่',
    name: 'เตียงคู่คิงไซส์ & โคมไฟหัวเตียง',
    desc: 'เปลี่ยนเตียงเดี่ยวชั้น 2 เป็นเตียงคู่สุดหรูผ้านวมหนานุ่มสำหรับนอนพักกับน้องมิน',
    buff: 'นอนกับแฟนสดชื่น 100% · อารมณ์ +50% · โบนัสวันใหม่ +฿150',
    price: 2600,
  },
  {
    id: 'balconyLounge',
    floor: 'ชั้น 2',
    room: 'ระเบียงชมวิว',
    name: 'ชุดนั่งชิลระเบียงชั้น 2 & ไฟราวอุ่น',
    desc: 'เก้าอี้หวายคู่ โต๊ะจิบกาแฟ ไม้ประดับ และไฟราวชมวิวทางหลวง 104 ยามค่ำ',
    buff: 'เพิ่มบรรยากาศบ้านหรู · ชมวิวเติมอารมณ์ดีทุกเช้า',
    price: 1800,
  },
  {
    id: 'jacuzziPool',
    floor: 'ชั้น 1',
    room: 'ลานน้ำพุ & สระ',
    name: 'อ่างจากุซซี่ / สระว่ายน้ำหน้าบ้าน',
    desc: 'สระน้ำอุ่นทรงโค้งพร้อมขอบไม้สักและน้ำใสสีเทอร์ควอยซ์แช่คลายเหนื่อย',
    buff: 'ลงแช่เติมความสะอาด +100% & อารมณ์ดีสุดๆ',
    price: 3800,
  },
  {
    id: 'aquariumTank',
    floor: 'ชั้น 1',
    room: 'ห้องนั่งเล่น',
    name: 'ตู้ปลาทะเลนีออนพาโนรามา',
    desc: 'ตู้ปลาทะเลกระจกใสขนาดใหญ่ไฟสีฟ้าเย็นพร้อมปลานีโม่ว่ายวนไปมา',
    buff: 'เพิ่มบรรยากาศผ่อนคลาย · อารมณ์ดีฟื้นเร็วขึ้น',
    price: 2200,
  },
];

export interface HomeRecipeDef {
  id: string;
  name: string;
  cost: number;
  hunger: number;
  thirst: number;
  energy: number;
  mood: number;
  desc: string;
  packItemId: string;
}

export const HOME_RECIPES: HomeRecipeDef[] = [
  {
    id: 'omelette_rice',
    name: 'ข้าวไข่เจียวหมูสับร้อนๆ',
    cost: 0,
    hunger: 42,
    thirst: 5,
    energy: 14,
    mood: 14,
    desc: 'วัตถุดิบในตู้เย็นบ้าน · ทำกินฟรีทุกวัน',
    packItemId: 'krapao_box',
  },
  {
    id: 'home_krapao',
    name: 'ผัดกะเพราไก่ไข่ดาวกรอบ',
    cost: 35,
    hunger: 58,
    thirst: 8,
    energy: 20,
    mood: 20,
    desc: 'หอมใบกะเพราสดจากสวนหลังบ้าน',
    packItemId: 'krapao_box',
  },
  {
    id: 'home_tomyum',
    name: 'ต้มยำกุ้งน้ำข้นหม้อไฟ',
    cost: 75,
    hunger: 74,
    thirst: 25,
    energy: 26,
    mood: 30,
    desc: 'ซดร้อนๆ คล่องคอ เพิ่มความสุขและแรงขับรถ',
    packItemId: 'somtum_kai',
  },
  {
    id: 'home_coffee_set',
    name: 'ชุดกาแฟดริป & ขนมปังปิ้งเนยนม',
    cost: 30,
    hunger: 28,
    thirst: 42,
    energy: 42,
    mood: 22,
    desc: 'มื้อเช้าก่อนสตาร์ทรถออกไปทำงาน',
    packItemId: 'iced_coffee',
  },
  {
    id: 'home_steak',
    name: 'สเต๊กเนื้อพริกไทยดำโฮมเมด',
    cost: 120,
    hunger: 92,
    thirst: 12,
    energy: 36,
    mood: 40,
    desc: 'ดินเนอร์สุดพิเศษในบ้าน ทำกินกับน้องมินได้ใจเต็มๆ',
    packItemId: 'krapao_box',
  },
];

export type DrivingJobKind = 'parcel' | 'taxi' | 'food_rider' | 'freight';

export interface LifeActivityOverlay {
  kind: 'shower' | 'sofa' | 'sleep';
  title: string;
  sub: string;
  withPartner: boolean;
}

export interface LicensePlateConfig {
  text: string;
  province: string;
  goldStyle: boolean;
}

export const THAI_PROVINCES = [
  'กรุงเทพมหานคร',
  'เชียงใหม่',
  'ภูเก็ต',
  'ชลบุรี',
  'กระบี่',
  'น่าน',
  'ขอนแก่น',
  'สงขลา',
];

export const OWNABLE_PROPERTIES: Record<
  'mountain_cabin' | 'beach_villa',
  { id: 'mountain_cabin' | 'beach_villa'; name: string; price: number; x: number; z: number; desc: string }
> = {
  mountain_cabin: {
    id: 'mountain_cabin',
    name: 'กระท่อมไม้สน ดอยผาสน',
    price: 8500,
    x: -24,
    z: 905,
    desc: 'วิวทะเลหมอกยามเช้า · พักผ่อนฟรี + วาร์ปจากมือถือได้!',
  },
  beach_villa: {
    id: 'beach_villa',
    name: 'วิลล่าริมหาด อ่าวใต้',
    price: 15000,
    x: 42,
    z: 3090,
    desc: 'บ้านพักตากอากาศริมทะเลส่วนตัว · พักฟรี + วาร์ปจากมือถือได้!',
  },
};

export interface RaceState {
  active: boolean;
  countdown: number;
  elapsedSec: number;
  targetZ: number;
  rivalZ: number;
  playerZ: number;
}

export interface PoliceAlertState {
  mode: 'checkpoint' | 'inspecting' | 'chase';
  distanceM: number;
  escapePct: number;
  message: string;
}

export interface PoliceDutyState {
  enlisted: boolean;
  onDuty: boolean;
  sirenOn: boolean;
  missionActive: boolean;
  missionIndex: number;
  suspectName: string;
  suspectVehicle: string;
  suspectHp: number;
  suspectFlipped: boolean;
  distanceM: number;
  reward: number;
  arrestsCount: number;
  previousVehicleId: VehicleId;
}
export type GraphicsQuality = 'low' | 'medium' | 'high';
export type ColorPreset = 'natural' | 'warm_film' | 'cinematic_dusk';
export type PaintFinish = 'gloss' | 'metallic' | 'matte';
export type DashboardOrnament = 'none' | 'maneki' | 'lighthouse' | 'shell' | 'mug' | 'cactus' | 'photo_frame';
export type MirrorCharmId = 'none' | 'garland' | 'lucky_dice' | 'amulet' | 'plush_bear' | 'pine_freshener';
export type CupHolderItemId = 'none' | 'coffee' | 'tumbler' | 'boba' | 'energy_can';
export type ScreenStyleId = 'stock' | 'wide_android' | 'dual_carplay' | 'retro_din';
export type SteeringStyleId = 'stock' | 'sport_red' | 'classic_wood' | 'carbon_f1';
export type ClusterStyleId = 'stock' | 'sport_red' | 'cyber_blue' | 'retro_amber';
export type ConsoleTrimId = 'stock' | 'walnut' | 'carbon' | 'tan_leather' | 'cream_cozy';
export type ShifterStyleId = 'stock' | 'crystal_bubble' | 'katana' | 'racing_ball' | 'wood_knob';
export type AmbientColorId = 'off' | 'amber' | 'ice_blue' | 'emerald' | 'rose';

export interface InteriorCustomConfig {
  mirrorCharm: MirrorCharmId;
  cupItem: CupHolderItemId;
  screenStyle: ScreenStyleId;
  steeringStyle: SteeringStyleId;
  clusterStyle: ClusterStyleId;
  consoleTrim: ConsoleTrimId;
  shifterStyle: ShifterStyleId;
  ambientColor: AmbientColorId;
}

export const DEFAULT_INTERIOR_CUSTOM: InteriorCustomConfig = {
  mirrorCharm: 'garland',
  cupItem: 'coffee',
  screenStyle: 'stock',
  steeringStyle: 'stock',
  clusterStyle: 'stock',
  consoleTrim: 'stock',
  shifterStyle: 'stock',
  ambientColor: 'amber',
};

export interface InteriorOptionDef<T extends string = string> {
  id: T;
  name: string;
  price: number;
  desc?: string;
}

export const MIRROR_CHARM_CATALOG: InteriorOptionDef<MirrorCharmId>[] = [
  { id: 'none', name: 'ถอดออก (ไม่ห้อย)', price: 0 },
  { id: 'garland', name: 'พวงมาลัยดอกมะลิ 3 อุบะ', price: 0 },
  { id: 'pine_freshener', name: 'น้ำหอมต้นสนป่าเขา', price: 120 },
  { id: 'lucky_dice', name: 'ลูกเต๋าคู่ห้อยกระจก', price: 180 },
  { id: 'plush_bear', name: 'ตุ๊กตาหมีจิ๋วน่ารัก', price: 220 },
  { id: 'amulet', name: 'เหรียญพระเลี่ยมทอง', price: 280 },
];

export const CUP_ITEM_CATALOG: InteriorOptionDef<CupHolderItemId>[] = [
  { id: 'none', name: 'ถอดออก (ช่องว่าง)', price: 0 },
  { id: 'coffee', name: 'แก้วกาแฟเย็น Takeaway', price: 0 },
  { id: 'energy_can', name: 'กระป๋องชูกำลังซิ่ง', price: 120 },
  { id: 'boba', name: 'ชานมไข่มุกพร้อมหลอด', price: 150 },
  { id: 'tumbler', name: 'แก้วเก็บความเย็น Yeti', price: 220 },
];

export const SCREEN_STYLE_CATALOG: InteriorOptionDef<ScreenStyleId>[] = [
  { id: 'stock', name: 'จอมาตรฐาน 8 นิ้ว', price: 0 },
  { id: 'retro_din', name: 'วิทยุ 2-DIN ย้อนยุค 90s', price: 520 },
  { id: 'wide_android', name: 'จอ Android กว้าง 12 นิ้ว', price: 850 },
  { id: 'dual_carplay', name: 'จอคู่ Pro CarPlay + เกจวัดบูสต์', price: 1450 },
];

export const STEERING_STYLE_CATALOG: InteriorOptionDef<SteeringStyleId>[] = [
  { id: 'stock', name: 'พวงมาลัยหนังเดิม 3 ก้าน', price: 0 },
  { id: 'sport_red', name: 'พวงมาลัยซิ่ง Alcantara ก้านแดง', price: 780, desc: 'จับกระชับ เลี้ยวคม +8%' },
  { id: 'classic_wood', name: 'พวงมาลัยไม้ Nardi โครเมียม', price: 920, desc: 'วินเทจหรูคลาสสิก' },
  { id: 'carbon_f1', name: 'พวงมาลัยคาร์บอนท้ายตัด + Shift Light', price: 1350, desc: 'เลี้ยวไว +12% พร้อมไฟรอบเครื่อง' },
];

export const CLUSTER_STYLE_CATALOG: InteriorOptionDef<ClusterStyleId>[] = [
  { id: 'stock', name: 'หน้าปัด OLED มาตรฐาน', price: 0 },
  { id: 'retro_amber', name: 'หน้าปัดเข็มสีอำพันเรโทร', price: 540 },
  { id: 'sport_red', name: 'หน้าปัดซิ่งเรดไลน์แดง', price: 680 },
  { id: 'cyber_blue', name: 'หน้าปัดดิจิทัลนีออนฟ้า Full-LCD', price: 950 },
];

export const CONSOLE_TRIM_CATALOG: InteriorOptionDef<ConsoleTrimId>[] = [
  { id: 'stock', name: 'ไวนิลดำมาตรฐาน', price: 0 },
  { id: 'cream_cozy', name: 'คอนโซลทูโทนครีม-น้ำตาลอบอุ่น', price: 790 },
  { id: 'walnut', name: 'ลายไม้วอลนัท Luxury', price: 880 },
  { id: 'tan_leather', name: 'หนังแท้สีแทนพรีเมียม', price: 1050 },
  { id: 'carbon', name: 'คาร์บอนไฟเบอร์สปอร์ต', price: 1150 },
];

export const SHIFTER_STYLE_CATALOG: InteriorOptionDef<ShifterStyleId>[] = [
  { id: 'stock', name: 'หัวเกียร์หนังมาตรฐาน', price: 0 },
  { id: 'wood_knob', name: 'หัวเกียร์ไม้วอลนัทคลาสสิก', price: 420 },
  { id: 'crystal_bubble', name: 'หัวเกียร์แท่งคริสตัลใสซิ่งไทย', price: 490 },
  { id: 'racing_ball', name: 'หัวเกียร์ไทเทเนียม + แป้นอลูมิเนียม', price: 560 },
  { id: 'katana', name: 'หัวเกียร์ด้ามดาบซามูไรพันเชือก', price: 680 },
];

export const AMBIENT_COLOR_CATALOG: InteriorOptionDef<AmbientColorId>[] = [
  { id: 'off', name: 'ปิดไฟ Ambient', price: 0 },
  { id: 'amber', name: 'ส้มอุ่น (Warm Amber)', price: 0 },
  { id: 'ice_blue', name: 'ฟ้าไอซ์บลู (Ice Blue)', price: 240 },
  { id: 'emerald', name: 'เขียวมรกต (Emerald)', price: 240 },
  { id: 'rose', name: 'ชมพูโรแมนติก (Rose)', price: 240 },
];

export const DASHBOARD_ORNAMENTS: Array<{ id: DashboardOrnament; name: string; price: number }> = [
  { id: 'none', name: 'ถอดออก (ไม่วาง)', price: 0 },
  { id: 'maneki', name: 'แมวกวักนำโชค (สีทอง)', price: 0 },
  { id: 'lighthouse', name: 'ประภาคารจิ๋วหาดทางไกล', price: 0 },
  { id: 'shell', name: 'หอยสังข์ทองริมหาด', price: 0 },
  { id: 'mug', name: 'แก้วกาแฟดอยหมอก', price: 0 },
  { id: 'cactus', name: 'กระบองเพชรจิ๋วกระถางดิน', price: 160 },
  { id: 'photo_frame', name: 'กรอบรูปคู่ตั้งคอนโซล', price: 240 },
];

export const STORY_CHAPTERS: Record<number, { title: string; goal: string }> = {
  1: { title: 'บทที่ 1: จดหมายจากอ่าวใต้', goal: 'แวะตลาดสดหรือไหว้พระวัดผาสน ก่อนออกเดินทางขึ้นดอย' },
  2: { title: 'บทที่ 2: คืนดาวล้านดวงบนดอยผาสน', goal: 'พิชิตยอดดอยผาสน หรือกางเต็นท์คีบพลิกย่างเนื้อหน้ากองไฟ' },
  3: { title: 'บทที่ 3: แหลมชมตะวัน ปลายทางของคุณตา', goal: 'เดินทางสู่อ่าวใต้ 3.4 กม. และล่องเรือเกาะทางไกล' },
  4: { title: 'จบเรื่องราว · ตำนานทางไกล!', goal: 'เดินทางอิสระ สะสมดาว Unseen และแต่งรถในฝันให้ครบ!' },
};

export const VEHICLE_PRICES: Record<VehicleId, number> = {
  pickup: 0,
  tuktuk: 1800,
  moto: 2200,
  sedan: 2800,
  van: 4200,
  campervan: 6000,
  police_pickup: 0,
};

export interface GameSettings {
  graphics: GraphicsQuality;
  colorPreset: ColorPreset;
  cockpitFov: number;
  masterVolume: number;
  engineVolume: number;
  muted: boolean;
  sandboxFreeVehicles: boolean;
  nightGhosts: boolean;
  autoWeather: boolean;
  steerSensitivity: number;
  transmission: 'auto' | 'manual';
}

export type HeadlightStyle =
  | 'stock'
  | 'led_ice'
  | 'xenon_blue'
  | 'yellow_rally'
  | 'amber_jdm'
  | 'pink_cyber'
  | 'emerald_acid';

export type UnderglowStyle =
  | 'off'
  | 'cyan'
  | 'pink'
  | 'amber'
  | 'emerald'
  | 'purple'
  | 'rgb_pulse';

export type TaillightStyle =
  | 'stock'
  | 'smoke'
  | 'sequential_red'
  | 'clear_jdm'
  | 'cyber_blue';

export type RoofLightStyle = 'none' | 'pods4' | 'ledbar' | 'amber_beacon';

export type VehicleDecalId =
  | 'none'
  | 'thai_104'
  | 'racing_stripe'
  | 'rally_number'
  | 'sakura_drift'
  | 'flame_classic'
  | 'camp_nomad'
  | 'thai_pattern'
  | 'stickers_bomb'
  | 'taxi_thai';

export type WindowStickerId =
  | 'none'
  | 'tangklai'
  | 'no_limit'
  | 'slow_life'
  | 'turbo_club'
  | 'love_min';

export type DecalPlacement = 'both_doors' | 'hood_only' | 'full_wrap';

export const HEADLIGHT_STYLES: Array<{ id: HeadlightStyle; name: string; color: string; price: number }> = [
  { id: 'stock', name: 'ฮาโลเจนเดิม (นวลอุ่น)', color: '#ffe5ad', price: 0 },
  { id: 'led_ice', name: 'LED ขาวไอซ์บลู 6500K', color: '#e6f6ff', price: 240 },
  { id: 'xenon_blue', name: 'ซีนอนน้ำเงินสปอร์ต 8000K', color: '#60b6ff', price: 320 },
  { id: 'yellow_rally', name: 'ไฟซิ่งเหลืองทอง 3000K (ตัดหมอก)', color: '#ffd026', price: 280 },
  { id: 'amber_jdm', name: 'ไฟอำพันวินเทจ JDM', color: '#ff8a1f', price: 290 },
  { id: 'pink_cyber', name: 'ไฟชมพูสายแฟ (Rose Beam)', color: '#ff5fb7', price: 350 },
  { id: 'emerald_acid', name: 'ไฟเขียวมรกตทัวร์ริ่ง', color: '#39e696', price: 350 },
];

export const UNDERGLOW_STYLES: Array<{ id: UnderglowStyle; name: string; color: string; price: number }> = [
  { id: 'off', name: 'ปิดไฟใต้ท้อง', color: '#374151', price: 0 },
  { id: 'cyan', name: 'นีออนฟ้าน้ำทะเล', color: '#22d3ee', price: 320 },
  { id: 'pink', name: 'นีออนชมพูซากุระ', color: '#f472b6', price: 320 },
  { id: 'amber', name: 'นีออนส้มทอง', color: '#fb923c', price: 320 },
  { id: 'emerald', name: 'นีออนเขียวมรกต', color: '#34d399', price: 340 },
  { id: 'purple', name: 'นีออนม่วงไซเบอร์', color: '#a855f7', price: 360 },
  { id: 'rgb_pulse', name: 'นีออน RGB ไล่สีอัตโนมัติ!', color: '#facc15', price: 580 },
];

export const TAILLIGHT_STYLES: Array<{ id: TaillightStyle; name: string; color: string; price: number }> = [
  { id: 'stock', name: 'ไฟท้ายแดงเดิมโรงงาน', color: '#d92828', price: 0 },
  { id: 'smoke', name: 'ไฟท้ายรมดำสปอร์ต (Smoke)', color: '#6b1d1d', price: 260 },
  { id: 'sequential_red', name: 'แถบ LED ยาวเต็มฝาท้าย (Cyber Bar)', color: '#ff2b2b', price: 420 },
  { id: 'clear_jdm', name: 'โคมใส JDM ญี่ปุ่น', color: '#f5bcbc', price: 340 },
  { id: 'cyber_blue', name: 'แถบ LED ท้ายน้ำเงิน-แดง', color: '#38bdf8', price: 460 },
];

export const ROOF_LIGHT_STYLES: Array<{ id: RoofLightStyle; name: string; color: string; price: number }> = [
  { id: 'none', name: 'ไม่ติดไฟหลังคา', color: '#374151', price: 0 },
  { id: 'pods4', name: 'สปอตไลท์ 4 ดวงกลม (ออฟโรด)', color: '#ffe4a0', price: 350 },
  { id: 'ledbar', name: 'LED Light Bar ยาวเต็มหลังคา', color: '#e0f6ff', price: 520 },
  { id: 'amber_beacon', name: 'ไฟราวหลังคากู้ภัยสีอำพัน (กระพริบ)', color: '#ff9500', price: 620 },
];

export const VEHICLE_DECALS: Array<{ id: VehicleDecalId; name: string; desc: string; price: number }> = [
  { id: 'none', name: 'ไม่มีสติ๊กเกอร์ (คลีน)', desc: 'โชว์สีตัวถังล้วน', price: 0 },
  { id: 'thai_104', name: 'ตราทล. 104 · ทีมทางไกล', desc: 'ป้ายทางหลวงไทยคลาสสิก', price: 180 },
  { id: 'racing_stripe', name: 'ลายคู่รถแข่ง GT Stripes', desc: 'คาดยาวกระโปรง-หลังคา', price: 260 },
  { id: 'rally_number', name: 'เบอร์แรลลี่ #04 ดอยผาสน', desc: 'สไตล์รถแข่งขึ้นเขา', price: 290 },
  { id: 'sakura_drift', name: 'ซากุระดริฟท์ญี่ปุ่น', desc: 'ดอกซากุระชมพูพลิ้วข้างรถ', price: 360 },
  { id: 'flame_classic', name: 'ลายเปลวไฟรถซิ่งคลาสสิก', desc: 'ไฟลุกข้างตัวถังสุดดุ', price: 340 },
  { id: 'camp_nomad', name: 'Nomad Camp Club', desc: 'ลายภูเขา-สน-เต็นท์แคมป์', price: 240 },
  { id: 'thai_pattern', name: 'ลายไทยกนกทอง', desc: 'ลวดลายประณีตสีทองสง่า', price: 480 },
  { id: 'stickers_bomb', name: 'Sticker Bomb JDM', desc: 'รวมสติ๊กเกอร์ซิ่งเต็มข้างรถ', price: 380 },
  { id: 'taxi_thai', name: 'คาดข้างแท็กซี่กรุงเทพฯ', desc: 'ลายเหลือง-เขียวสุดกวน', price: 220 },
];

export const WINDOW_STICKERS: Array<{ id: WindowStickerId; name: string; text: string; price: number }> = [
  { id: 'none', name: 'ไม่ติดสติ๊กเกอร์กระจกหน้า', text: '', price: 0 },
  { id: 'tangklai', name: 'ชีวิตทางไกล · ทล.104', text: 'ชีวิตทางไกล · ทล.104', price: 90 },
  { id: 'no_limit', name: 'NO LIMITS · TOUGE', text: 'NO LIMITS · TOUGE', price: 120 },
  { id: 'slow_life', name: 'ขับช้าแต่ชัวร์ · ทีมบ้านนอก', text: 'ขับช้าแต่ชัวร์', price: 110 },
  { id: 'turbo_club', name: 'TURBO DIESEL THAILAND', text: 'TURBO DIESEL TH', price: 140 },
  { id: 'love_min', name: 'รักน้องมิน ♥', text: 'รักน้องมิน ♥', price: 100 },
];

export const DECAL_ACCENTS = [
  { name: 'ครีมวินเทจ', hex: '#f2ece0' },
  { name: 'ทองคำ', hex: '#f4c542' },
  { name: 'ส้มดินเผา', hex: '#e05a2b' },
  { name: 'ฟ้าคราม', hex: '#38bdf8' },
  { name: 'ชมพูซากุระ', hex: '#f472b6' },
  { name: 'ดำด้าน', hex: '#1b1e22' },
];

export interface VehicleCustomConfig {
  paintHex: string;
  finish: PaintFinish;
  rimHex: string;
  rooftopTent: boolean;
  sideAwning: boolean;
  spotlights: boolean;
  bullbar: boolean;
  liftKit: boolean;
  turboBoost: boolean;
  engineTune: boolean;
  sportBrakes: boolean;
  sportTires: boolean;
  ecoTank: boolean;
  // v76 Deep Aero, Lighting & Sticker Customization
  rearSpoiler: boolean;
  hoodScoop: boolean;
  dualExhaust: boolean;
  roofRack: boolean;
  sideSteps: boolean;
  snorkel: boolean;
  nitroKit: boolean;
  headlightStyle: HeadlightStyle;
  underglowStyle: UnderglowStyle;
  taillightStyle: TaillightStyle;
  roofLightStyle: RoofLightStyle;
  decalId: VehicleDecalId;
  decalPlacement: DecalPlacement;
  decalAccentHex: string;
  windowStickerId: WindowStickerId;
}

export const UPGRADE_PRICES: Record<
  | 'liftKit'
  | 'rooftopTent'
  | 'sideAwning'
  | 'spotlights'
  | 'bullbar'
  | 'turboBoost'
  | 'engineTune'
  | 'sportBrakes'
  | 'sportTires'
  | 'ecoTank'
  | 'rearSpoiler'
  | 'hoodScoop'
  | 'dualExhaust'
  | 'roofRack'
  | 'sideSteps'
  | 'snorkel'
  | 'nitroKit',
  number
> = {
  liftKit: 450,
  rooftopTent: 850,
  sideAwning: 400,
  spotlights: 350,
  bullbar: 500,
  turboBoost: 900,
  engineTune: 1100,
  sportBrakes: 650,
  sportTires: 720,
  ecoTank: 680,
  rearSpoiler: 550,
  hoodScoop: 420,
  dualExhaust: 480,
  roofRack: 520,
  sideSteps: 380,
  snorkel: 460,
  nitroKit: 950,
};

export interface TripMissionDef {
  id: string;
  title: string;
  reward: number;
  hint: string;
}

export const TRIP_MISSIONS: TripMissionDef[] = [
  { id: 'pack_gear', title: 'เก็บสัมภาระขึ้นรถ 4 ชิ้น', reward: 300, hint: 'หยิบของในบ้าน [E] วางท้ายรถ' },
  { id: 'visit_market', title: 'ชิมของอร่อยตลาดสด กม.2', reward: 250, hint: 'ขับออกจากเมืองไปแวะซื้อของตลาดสด' },
  { id: 'photo_temple', title: 'ถ่ายรูปวัดผาสนธรรมาราม [P]', reward: 400, hint: 'กด [P] แถววัดหรือองค์พระใหญ่' },
  { id: 'visit_mountain', title: 'พิชิตจุดชมวิวผาสน', reward: 500, hint: 'ไต่เขาป่าสนขึ้นเช็กอิน [E]' },
  { id: 'drink_coffee', title: 'จิบกาแฟดริป ดอยหมอก คาเฟ่', reward: 200, hint: 'แวะคาเฟ่บนเขา กม.0.93 กด [E]' },
  { id: 'catch_fish', title: 'ตกปลาทะเลที่ท่าเรือไม้', reward: 350, hint: 'เดินไปปลายท่าเรือ กม.1.45 กด [E]' },
  { id: 'photo_lighthouse', title: 'ถ่ายรูปแหลมประภาคาร [P]', reward: 600, hint: 'กด [P] ใกล้ประภาคารหาดทางไกล' },
  { id: 'beachcomb', title: 'เก็บเปลือกหอยริมหาด', reward: 250, hint: 'เดินเก็บของที่หาด กม.1.69 กด [E]' },
  { id: 'visit_bay', title: 'สุดทางแหลมชมตะวัน อ่าวใต้', reward: 1000, hint: 'ขับครบ 3.4 กม. ถึงปลายทาง' },
  { id: 'visit_island', title: 'นั่งเรือไปเกาะทางไกล', reward: 700, hint: 'ขึ้นเรือหางยาวที่อ่าวใต้ กด [E]' },
  { id: 'buy_meat', title: 'ซื้อเนื้อสดเตรียมตั้งแคมป์', reward: 200, hint: 'ซื้อเนื้อวัว/หมูสามชั้น/หมูปิ้งที่มินิมาร์ทหรือตลาดสด' },
  { id: 'camp_grill', title: 'กางเต็นท์ & ย่างเนื้อบนกองไฟ', reward: 450, hint: 'กด [B] กางเต็นท์ แล้วเดินไปกด [E] ที่กองไฟ' },
];

export interface PolaroidPhoto {
  id: number;
  dataUrl: string;
  zone: string;
  timeText: string;
}

export interface NavPinState {
  label: string;
  x: number;
  z: number;
}

export const PAINT_SWATCHES = [
  { name: 'เขียวมะกอก', hex: '#284a3a' },
  { name: 'ส้มดินเผา', hex: '#b84a2b' },
  { name: 'น้ำเงินนอร์ดิก', hex: '#273c54' },
  { name: 'ทรายทะเลทราย', hex: '#b8a382' },
  { name: 'ครีมไข่มุก', hex: '#e6decb' },
  { name: 'เทาถ่าน', hex: '#282c32' },
  { name: 'เขียวน้ำทะเล', hex: '#266873' },
  { name: 'แดงเบอร์กันดี', hex: '#6e2326' },
  { name: 'เหลืองซิ่งมัสตาร์ด', hex: '#d9a426' },
  { name: 'ชมพูพาสเทล', hex: '#d67c96' },
  { name: 'ม่วงมิดไนท์', hex: '#3d2856' },
  { name: 'เขียวใบตอง', hex: '#3a7d3a' },
];

export const RIM_SWATCHES = [
  { name: 'เงินอัลลอย', hex: '#b4bac2' },
  { name: 'กันเมทัล', hex: '#494e54' },
  { name: 'ทองบรอนซ์', hex: '#b89444' },
  { name: 'ดำด้าน', hex: '#1d2024' },
  { name: 'ขาวแรลลี่', hex: '#f0ece4' },
  { name: 'แดงไทป์อาร์', hex: '#b02424' },
];

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  shortLabel: string;
  subtitle: string;
  modelUrl: string | null; // null = built procedurally for zero-lag instant swap!
  wheelRadius: number;
  wheelbase: number;
  maxSpeedMs: number;
  accelForce: number;
  brakeForce: number;
  grip: number;
  suspensionSoftness: number;
  cargoCapacity: number;
  canSleepInside: boolean;
  isMoto: boolean;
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
    shortLabel: 'รถกระบะ',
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
    canSleepInside: false,
    isMoto: false,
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
    shortLabel: 'รถบ้าน',
    subtitle: 'รถบ้านแคมป์เปอร์ · นอนในรถได้ โซลาร์เซลล์ จุสูงสุด',
    modelUrl: '/assets/models/campervan_rv.glb',
    wheelRadius: 0.40,
    wheelbase: 3.07,
    maxSpeedMs: 30.0,
    accelForce: 8.6,
    brakeForce: 19.5,
    grip: 6.2,
    suspensionSoftness: 1.38,
    cargoCapacity: 16,
    canSleepInside: true,
    isMoto: false,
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
    shortLabel: 'รถเก๋ง',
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
    canSleepInside: false,
    isMoto: false,
    driverDoorLocal: [-1.45, 0.75, 0.25],
    bedInteractLocal: [0, 0.8, -2.4],
    headlightZ: 2.34,
    headlightY: 0.74,
    hoodCamLocal: [-0.34, 1.24, 0.3],
    chaseDist: 6.1,
    chaseHeight: 2.2,
  },
  van: {
    id: 'van',
    name: 'Hi-Roof Camper Van',
    shortLabel: 'รถตู้',
    subtitle: 'รถตู้แคมป์ปิ้ง · นอนพักในรถได้ จุของได้จุใจ',
    modelUrl: null,
    wheelRadius: 0.375,
    wheelbase: 2.86,
    maxSpeedMs: 33.5,
    accelForce: 9.8,
    brakeForce: 21.0,
    grip: 7.0,
    suspensionSoftness: 1.15,
    cargoCapacity: 14,
    canSleepInside: true,
    isMoto: false,
    driverDoorLocal: [-1.52, 0.9, 1.0],
    bedInteractLocal: [0, 0.9, -2.4],
    headlightZ: 2.38,
    headlightY: 0.96,
    hoodCamLocal: [-0.36, 1.72, 1.15],
    chaseDist: 6.9,
    chaseHeight: 2.75,
  },
  moto: {
    id: 'moto',
    name: 'Adventure 1200 GS',
    shortLabel: 'มอเตอร์ไซค์',
    subtitle: 'มอเตอร์ไซค์ทัวร์ริ่ง · คล่องตัว เอียงโค้งสมจริง',
    modelUrl: null,
    wheelRadius: 0.35,
    wheelbase: 1.58,
    maxSpeedMs: 49.0,
    accelForce: 17.0,
    brakeForce: 29.0,
    grip: 10.5,
    suspensionSoftness: 0.75,
    cargoCapacity: 4,
    canSleepInside: false,
    isMoto: true,
    driverDoorLocal: [-0.9, 0.8, 0.0],
    bedInteractLocal: [0, 0.8, -1.0],
    headlightZ: 0.85,
    headlightY: 1.10,
    hoodCamLocal: [0, 1.44, 0.22],
    chaseDist: 4.5,
    chaseHeight: 1.95,
  },
  tuktuk: {
    id: 'tuktuk',
    name: 'ตุ๊กตุ๊ก ทัวร์ริ่ง (Thai Tuk-Tuk)',
    shortLabel: 'ตุ๊กตุ๊ก',
    subtitle: 'สามล้อซิ่งสไตล์ไทยแท้ · คล่องตัว น่ารัก มีเสน่ห์',
    modelUrl: null,
    wheelRadius: 0.32,
    wheelbase: 2.2,
    maxSpeedMs: 32.0,
    accelForce: 13.8,
    brakeForce: 24.0,
    grip: 8.6,
    suspensionSoftness: 0.9,
    cargoCapacity: 6,
    canSleepInside: false,
    isMoto: true,
    driverDoorLocal: [-1.05, 0.85, 0.2],
    bedInteractLocal: [0, 0.85, -1.2],
    headlightZ: 1.56,
    headlightY: 0.88,
    hoodCamLocal: [0, 1.56, 0.32],
    chaseDist: 5.0,
    chaseHeight: 2.15,
  },
  police_pickup: {
    id: 'police_pickup',
    name: 'รถตำรวจทางหลวง 104 (Interceptor 4x4)',
    shortLabel: 'รถตำรวจ',
    subtitle: 'รถกระบะสายตรวจตำรวจทางหลวงไทย · กันชนหน้าสกัดคนร้าย + ไซเรนครบชุด',
    modelUrl: '/assets/models/pickup_overland.glb',
    wheelRadius: 0.41,
    wheelbase: 3.06,
    maxSpeedMs: 42.5,
    accelForce: 15.8,
    brakeForce: 28.0,
    grip: 9.0,
    suspensionSoftness: 0.88,
    cargoCapacity: 12,
    canSleepInside: false,
    isMoto: false,
    driverDoorLocal: [-1.55, 0.9, 0.35],
    bedInteractLocal: [0, 0.9, -2.55],
    headlightZ: 2.48,
    headlightY: 1.04,
    hoodCamLocal: [-0.36, 1.66, 0.52],
    chaseDist: 6.8,
    chaseHeight: 2.65,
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

export const MEAT_RECIPES: Array<{
  itemId: string;
  label: string;
  hunger: number;
  energy: number;
  rawHex: number;
  cookSec: number;
}> = [
  { itemId: 'ribeye_steak', label: 'สเต๊กเนื้อโคขุนย่างไฟ', hunger: 72, energy: 25, rawHex: 0xb83838, cookSec: 4.4 },
  { itemId: 'pork_belly', label: 'หมูสามชั้นย่างเตาถ่าน', hunger: 56, energy: 18, rawHex: 0xd97d75, cookSec: 4.0 },
  { itemId: 'pork_skewer', label: 'หมูปิ้งหอมกระเทียม (4 ไม้)', hunger: 44, energy: 15, rawHex: 0xc96b4d, cookSec: 3.4 },
  { itemId: 'river_prawn', label: 'กุ้งแม่น้ำเผาเตาถ่าน', hunger: 58, energy: 30, rawHex: 0x7c8c8a, cookSec: 3.6 },
  { itemId: 'fresh_fish', label: 'ปลากะพงเผาเกลือ (ตกเองสด ๆ!)', hunger: 78, energy: 32, rawHex: 0x9aa8b0, cookSec: 4.5 },
  { itemId: 'mu_kratha', label: 'ชุดหมูกระทะแคมป์ปิ้ง (ครบเครื่อง!)', hunger: 90, energy: 35, rawHex: 0xd4624c, cookSec: 4.6 },
  { itemId: 'bbq_set', label: 'ชุดเนื้อย่างและผักสดแคมป์ปิ้ง', hunger: 65, energy: 20, rawHex: 0xc4483a, cookSec: 4.2 },
];

export const SHOP_CATALOG: ShopItemDef[] = [
  { id: 'krapao_box', name: 'ข้าวกล่องกะเพราไข่ดาว', category: 'food', desc: '+34 ความอิ่ม', price: 55, hungerGain: 34 },
  { id: 'mineral_water', name: 'น้ำแร่ธรรมชาติ 1.5 ลิตร', category: 'drink', desc: '+38 น้ำดื่ม', price: 25, thirstGain: 38 },
  { id: 'iced_coffee', name: 'กาแฟสดเย็น (อเมริกาโน่)', category: 'drink', desc: '+20 น้ำ, +32 สดชื่น', price: 65, thirstGain: 20, energyGain: 32 },
  { id: 'cup_noodle', name: 'บะหมี่ถ้วยร้อน', category: 'food', desc: '+22 ความอิ่ม (ต้มหน้ากองไฟได้)', price: 22, hungerGain: 22 },
  { id: 'jerry_can', name: 'แกลลอนน้ำมันสำรอง (10 ลิตร)', category: 'gear', desc: 'กดใช้ในกระเป๋า [I] เติมน้ำมันฉุกเฉิน +35%', price: 180 },
  { id: 'mu_kratha', name: 'ชุดหมูกระทะแคมป์ปิ้งพร้อมน้ำจิ้ม', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+90 อิ่ม, +35 สดชื่น)', price: 280 },
  { id: 'fresh_fish', name: 'ปลากะพงสดพร้อมเผาเกลือ', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+78 อิ่ม, +32 สดชื่น)', price: 150 },
  { id: 'ribeye_steak', name: 'เนื้อโคขุนสเต๊กสด', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+72 อิ่ม, +25 สดชื่น)', price: 190 },
  { id: 'pork_belly', name: 'หมูสามชั้นสดสไลซ์', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+56 อิ่ม, +18 สดชื่น)', price: 110 },
  { id: 'pork_skewer', name: 'หมูปิ้งหมักกระเทียม (4 ไม้)', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+44 อิ่ม, +15 สดชื่น)', price: 65 },
  { id: 'river_prawn', name: 'กุ้งแม่น้ำสดพร้อมเผา', category: 'ingredient', desc: 'เผาหน้ากองไฟ (+58 อิ่ม, +30 สดชื่น)', price: 160 },
  { id: 'bbq_set', name: 'ชุดเนื้อย่างและผักสดแคมป์ปิ้ง', category: 'ingredient', desc: 'ปิ้งย่างที่กองไฟ (+65 ความอิ่ม)', price: 240 },
  { id: 'charcoal_bag', name: 'ถ่านไม้และชุดจุดไฟสนาม', category: 'gear', desc: 'เพิ่มความหอม & พลังงาน +10 ตอนย่าง', price: 85 },
  { id: 'snack_trailmix', name: 'ถั่วอบและขนมขบเคี้ยว', category: 'food', desc: '+15 ความอิ่ม, +8 สดชื่น', price: 40, hungerGain: 15, energyGain: 8 },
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

export const MARKET_CATALOG: ShopItemDef[] = [
  { id: 'somtum_kai', name: 'ส้มตำปูปลาร้า + ไก่ย่างวิเชียร', category: 'food', desc: '+48 ความอิ่ม · แซ่บถึงใจ', price: 65, hungerGain: 48 },
  { id: 'mango_rice', name: 'ข้าวเหนียวมะม่วงสุกหอม', category: 'food', desc: '+32 ความอิ่ม, +18 สดชื่น', price: 50, hungerGain: 32, energyGain: 18 },
  { id: 'coconut_fresh', name: 'น้ำมะพร้าวอ่อนสดทั้งลูก', category: 'drink', desc: '+45 น้ำดื่ม, +12 สดชื่น', price: 35, thirstGain: 45, energyGain: 12 },
  { id: 'thai_tea', name: 'ชาไทยเย็นหวานมัน', category: 'drink', desc: '+28 น้ำดื่ม, +28 สดชื่น', price: 30, thirstGain: 28, energyGain: 28 },
  { id: 'durian_pack', name: 'ทุเรียนหมอนทองคัดเกรด', category: 'food', desc: '+60 ความอิ่ม, +25 สดชื่น', price: 180, hungerGain: 60, energyGain: 25 },
  { id: 'ribeye_steak', name: 'เนื้อโคขุนสเต๊กสด (เขียงตลาด)', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+72 อิ่ม, +25 สดชื่น)', price: 175 },
  { id: 'pork_belly', name: 'หมูสามชั้นสด (เขียงหมู)', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+56 อิ่ม, +18 สดชื่น)', price: 95 },
  { id: 'pork_skewer', name: 'หมูปิ้งเสียบไม้สด (4 ไม้)', category: 'ingredient', desc: 'ย่างหน้ากองไฟ (+44 อิ่ม, +15 สดชื่น)', price: 55 },
  { id: 'river_prawn', name: 'กุ้งแม่น้ำสด (ตัวใหญ่)', category: 'ingredient', desc: 'เผาหน้ากองไฟ (+58 อิ่ม, +30 สดชื่น)', price: 145 },
  { id: 'charcoal_bag', name: 'ถ่านไม้ก้อนใหญ่', category: 'gear', desc: 'เพิ่มความหอม & พลังงาน +10 ตอนย่าง', price: 75 },
  { id: 'thai_dessert', name: 'ขนมไทยรวม (ทองหยิบ ทองหยอด)', category: 'food', desc: '+24 ความอิ่ม, +14 สดชื่น', price: 45, hungerGain: 24, energyGain: 14 },
];

export interface ActiveDeliveryJob {
  id: string;
  parcelName: string;
  destLabel: string;
  destX: number;
  destZ: number;
  reward: number;
  integrity: number; // 0..100% cargo condition (drops on hard crash!)
  timeLeftSec: number; // countdown bonus timer!
  isContraband?: boolean; // Untaxed Wheat Flour: police inspection confiscates & fails job + triggers chase!
}

export interface FishRecord {
  name: string;
  kg: number;
  rarity: 'ธรรมดา' | 'หายาก' | 'ตำนาน!';
}

export interface CelebrationBanner {
  id: number;
  tag: string;
  title: string;
  sub: string;
}

export interface CrashNotice {
  driverName: string;
  text: string;
  cost: number;
  npcCarIndex: number;
}

export interface DialogueNotice {
  npcId?: string;
  name: string;
  role: string;
  text: string;
  speakerId?: 'ton' | 'bas' | 'may' | 'min' | 'police' | 'vendor';
  audioUrl?: string;
}

const SAVE_KEY = 'roadtrip_save_v2';
const PHOTOS_KEY = 'roadtrip_photos_v1';
const COOLER_KEY = 'roadtrip_cooler_v1';
const FRIDGE_KEY = 'roadtrip_fridge_v1';
const SOCIAL_KEY = 'roadtrip_social_v1';
const SETTINGS_KEY = 'roadtrip_settings_v1';

const DEFAULT_FRIDGE_ITEMS: CoolerPlacedItem[] = [
  { uid: 101, kind: 'beef', x: 20, y: 20, rot: 0 },
  { uid: 102, kind: 'shrimp', x: 130, y: 22, rot: 0 },
  { uid: 103, kind: 'pork', x: 238, y: 20, rot: 0 },
  { uid: 104, kind: 'water', x: 356, y: 16, rot: 0 },
];

function loadSavedFridge(): CoolerPlacedItem[] {
  try {
    const raw = localStorage.getItem(FRIDGE_KEY);
    if (!raw) return DEFAULT_FRIDGE_ITEMS.map((x) => ({ ...x }));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 28) : DEFAULT_FRIDGE_ITEMS.map((x) => ({ ...x }));
  } catch {
    return DEFAULT_FRIDGE_ITEMS.map((x) => ({ ...x }));
  }
}

function persistFridge(items: CoolerPlacedItem[]): void {
  try {
    localStorage.setItem(FRIDGE_KEY, JSON.stringify(items.slice(0, 28)));
  } catch {
    // ignore
  }
}

function loadSavedSocial(): SocialPost[] {
  try {
    const raw = localStorage.getItem(SOCIAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function persistSocial(posts: SocialPost[]): void {
  try {
    localStorage.setItem(SOCIAL_KEY, JSON.stringify(posts.slice(0, 8)));
  } catch {
    // ignore
  }
}

const DEFAULT_COOLER_ITEMS: CoolerPlacedItem[] = [
  { uid: 1, kind: 'ice', x: 16, y: 18, rot: 0 },
  { uid: 2, kind: 'pork', x: 118, y: 24, rot: 0 },
  { uid: 3, kind: 'water', x: 240, y: 16, rot: 0 },
  { uid: 4, kind: 'tea', x: 312, y: 22, rot: 0 },
  { uid: 5, kind: 'beer', x: 386, y: 20, rot: 0 },
];

function loadSavedCooler(): CoolerPlacedItem[] {
  try {
    const raw = localStorage.getItem(COOLER_KEY);
    if (!raw) return DEFAULT_COOLER_ITEMS.map((x) => ({ ...x }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_COOLER_ITEMS.map((x) => ({ ...x }));
    return parsed.slice(0, 28);
  } catch {
    return DEFAULT_COOLER_ITEMS.map((x) => ({ ...x }));
  }
}

function persistCooler(items: CoolerPlacedItem[]): void {
  try {
    localStorage.setItem(COOLER_KEY, JSON.stringify(items.slice(0, 28)));
  } catch {
    // ignore
  }
}

function loadSavedPhotos(): PolaroidPhoto[] {
  try {
    const raw = localStorage.getItem(PHOTOS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((p) => p && typeof p.dataUrl === 'string' && typeof p.zone === 'string').slice(0, 16);
  } catch {
    return [];
  }
}

function persistPhotos(photos: PolaroidPhoto[]): void {
  try {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos.slice(0, 16)));
  } catch {
    // If localStorage quota is tight, keep the newest 6 photos
    try {
      localStorage.setItem(PHOTOS_KEY, JSON.stringify(photos.slice(0, 6)));
    } catch {
      // ignore
    }
  }
}

const DEFAULT_CUSTOM: VehicleCustomConfig = {
  paintHex: '#284a3a',
  finish: 'metallic',
  rimHex: '#b4bac2',
  rooftopTent: false,
  sideAwning: false,
  spotlights: false,
  bullbar: false,
  liftKit: false,
  turboBoost: false,
  engineTune: false,
  sportBrakes: false,
  sportTires: false,
  ecoTank: false,
  rearSpoiler: false,
  hoodScoop: false,
  dualExhaust: false,
  roofRack: false,
  sideSteps: false,
  snorkel: false,
  nitroKit: false,
  headlightStyle: 'stock',
  underglowStyle: 'off',
  taillightStyle: 'stock',
  roofLightStyle: 'none',
  decalId: 'none',
  decalPlacement: 'both_doors',
  decalAccentHex: '#f2ece0',
  windowStickerId: 'none',
};

function loadSavedSettings(): GameSettings {
  const isMobile =
    typeof window !== 'undefined' &&
    (window.innerWidth <= 900 || window.matchMedia?.('(pointer: coarse)').matches);
  const defaults: GameSettings = {
    graphics: isMobile ? 'low' : 'medium',
    colorPreset: 'warm_film',
    cockpitFov: 74,
    masterVolume: 75,
    engineVolume: 75,
    muted: false,
    sandboxFreeVehicles: false,
    nightGhosts: true,
    autoWeather: true,
    steerSensitivity: 1.0,
    transmission: 'auto',
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) return { ...defaults, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return defaults;
}

function loadSavedProgress(): Partial<GameState> {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      money: typeof parsed.money === 'number' ? parsed.money : 3500,
      selectedVehicleId: parsed.selectedVehicleId in VEHICLE_CATALOG ? parsed.selectedVehicleId : 'pickup',
      custom: { ...DEFAULT_CUSTOM, ...(parsed.custom ?? {}) },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : undefined,
      visitedLandmarks: Array.isArray(parsed.visitedLandmarks) ? parsed.visitedLandmarks : [],
      completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
      ownedParts: Array.isArray(parsed.ownedParts) ? parsed.ownedParts : [],
      ownedVehicles: Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : ['pickup'],
      collectedStars: Array.isArray(parsed.collectedStars) ? parsed.collectedStars : [],
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      level: typeof parsed.level === 'number' ? parsed.level : 1,
      bestFishRecord: parsed.bestFishRecord ?? null,
      dashboardOrnament: parsed.dashboardOrnament ?? 'maneki',
      interiorCustom: { ...DEFAULT_INTERIOR_CUSTOM, ...(parsed.interiorCustom ?? {}) },
      ownedInteriorParts: Array.isArray(parsed.ownedInteriorParts) ? parsed.ownedInteriorParts : [],
      storyChapter: typeof parsed.storyChapter === 'number' ? parsed.storyChapter : 1,
      hornType: parsed.hornType ?? 'standard',
      licensePlate: parsed.licensePlate ?? { text: 'กข 104', province: 'กรุงเทพมหานคร', goldStyle: false },
      hasEasyPass: !!parsed.hasEasyPass,
      ownedProperties: Array.isArray(parsed.ownedProperties) ? parsed.ownedProperties : [],
      homeUpgrades: { ...DEFAULT_HOME_UPGRADES, ...(parsed.homeUpgrades ?? {}) },
      gardenUpgrades: { ...DEFAULT_GARDEN_UPGRADES, ...(parsed.gardenUpgrades ?? {}) },
      ownedBusinesses: Array.isArray(parsed.ownedBusinesses) ? parsed.ownedBusinesses : [],
      petType: parsed.petType ?? 'none',
      petFollowCar: parsed.petFollowCar !== false,
      petHappiness: typeof parsed.petHappiness === 'number' ? parsed.petHappiness : 85,
      playerOutfit: parsed.playerOutfit ?? 'casual',
      minOutfit: parsed.minOutfit ?? 'casual',
      ownedOutfits: Array.isArray(parsed.ownedOutfits) ? parsed.ownedOutfits : ['casual'],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      dateImpression: typeof parsed.dateImpression === 'number' ? parsed.dateImpression : 0,
      hasWeddingRing: !!parsed.hasWeddingRing,
      veggiesCount: typeof parsed.veggiesCount === 'number' ? parsed.veggiesCount : 0,
      bankBalance: typeof parsed.bankBalance === 'number' ? parsed.bankBalance : 1200,
      bankDebt: typeof parsed.bankDebt === 'number' ? parsed.bankDebt : 0,
      lotteryTickets: Array.isArray(parsed.lotteryTickets) ? parsed.lotteryTickets : [],
      prizePlushies: Array.isArray(parsed.prizePlushies) ? parsed.prizePlushies : [],
      relationships:
        parsed.relationships && typeof parsed.relationships === 'object'
          ? { min: 60, bas: 55, may: 50, ...parsed.relationships }
          : { min: 60, bas: 55, may: 50 },
      dayCount: typeof parsed.dayCount === 'number' ? Math.max(1, parsed.dayCount) : 1,
      hygiene: typeof parsed.hygiene === 'number' ? parsed.hygiene : 92,
      mood: typeof parsed.mood === 'number' ? parsed.mood : 88,
      fuel: typeof parsed.fuel === 'number' ? Math.max(30, parsed.fuel) : 78,
      odometerKm: typeof parsed.odometerKm === 'number' ? parsed.odometerKm : 1248.6,
    };
  } catch {
    return {};
  }
}

export interface GameState {
  gameMode: GameMode;
  controlMode: ControlMode;
  footCameraMode: FootCameraMode;
  cameraMode: VehicleCameraMode;
  selectedVehicleId: VehicleId;
  activeModal: ActiveModal;
  activeDialogue: DialogueNotice | null;
  activeCrash: CrashNotice | null;
  deliveryJob: ActiveDeliveryJob | null;
  fishCaughtCount: number;
  settings: GameSettings;
  custom: VehicleCustomConfig;
  campPitched: boolean;

  money: number;
  inventory: InventoryEntry[];
  coolerItems: CoolerPlacedItem[];
  fridgeItems: CoolerPlacedItem[];
  alcoholLevel: number;
  bankBalance: number;
  bankDebt: number;
  lotteryTickets: string[];
  lastLotteryDraw: LotteryDrawInfo | null;
  prizePlushies: string[];
  socialPosts: SocialPost[];
  photos: PolaroidPhoto[];

  hunger: number;
  thirst: number;
  energy: number;
  hygiene: number;
  mood: number;
  dayCount: number;
  homeUpgrades: HomeUpgrades;
  gardenUpgrades: GardenUpgrades;
  ownedBusinesses: BusinessId[];
  petType: PetType;
  petFollowCar: boolean;
  petHappiness: number;
  playerOutfit: OutfitId;
  minOutfit: OutfitId;
  ownedOutfits: OutfitId[];
  achievements: string[];
  dateImpression: number;
  hasWeddingRing: boolean;
  veggiesCount: number;
  windowOpen: boolean;
  engineOn: boolean;
  selfieMode: boolean;
  randomEvent: { id: string; caller: string; role: string; color: string; title: string; desc: string; reward: number } | null;
  festivalMode: FestivalMode;
  taxiRating: number;
  towMission: TowMissionState | null;
  garageFocusPart: GarageFocusPart;
  relationships: Record<string, number>;
  lifeActivity: LifeActivityOverlay | null;

  speedKmh: number;
  rpm: number;
  fuel: number;
  gear: string;
  headlights: boolean;
  braking: boolean;
  odometerKm: number;

  timeHours: number;
  headingDeg: number;
  zoneName: string;
  zoneSub: string;
  navPin: NavPinState | null;
  playerX: number;
  playerZ: number;
  fps: number;

  heldItemId: string | null;
  items: PackableItemDef[];
  leftCityObjectiveDone: boolean;
  visitedLandmarks: string[];
  completedMissions: string[];
  ownedParts: string[];
  ownedVehicles: VehicleId[];
  collectedStars: string[];
  xp: number;
  level: number;
  bestFishRecord: FishRecord | null;
  dashboardOrnament: DashboardOrnament;
  interiorCustom: InteriorCustomConfig;
  ownedInteriorParts: string[];
  garageViewMode: 'exterior' | 'interior';
  storyChapter: number;
  cinematicHud: boolean;
  banner: CelebrationBanner | null;
  skyLanternPulse: number;
  weather: WeatherMode;
  wipersOn: boolean;
  canBoardVehicle: boolean;
  dirtLevel: number;
  vehicleHealth: number;
  nosFuel: number;
  turnSignal: TurnSignal;
  hornType: HornType;
  licensePlate: LicensePlateConfig;
  hasEasyPass: boolean;
  ownedProperties: string[];
  raceState: RaceState | null;
  photoMode: boolean;
  photoFilter: 'none' | 'film' | 'vintage' | 'bw';
  inTunnel: boolean;
  policeAlert: PoliceAlertState | null;
  policeDuty: PoliceDutyState;

  journalOpen: boolean;
  interactionPrompt: InteractionPrompt | null;
  toast: ToastNotice | null;

  setGameMode: (mode: GameMode) => void;
  setControlMode: (mode: ControlMode) => void;
  setCanBoardVehicle: (v: boolean) => void;
  addDirt: (amount: number) => void;
  damageVehicle: (amount: number) => void;
  repairVehicle: (cost?: number) => boolean;
  setNosFuel: (v: number) => void;
  setTurnSignal: (sig: TurnSignal) => void;
  setHornType: (h: HornType) => void;
  updateLicensePlate: (patch: Partial<LicensePlateConfig>) => void;
  buyEasyPass: () => boolean;
  payTollFee: (amount: number) => void;
  buyProperty: (propId: 'mountain_cabin' | 'beach_villa') => boolean;
  setRaceState: (r: RaceState | null) => void;
  setPhotoMode: (on: boolean) => void;
  setPhotoFilter: (f: 'none' | 'film' | 'vintage' | 'bw') => void;
  setInTunnel: (v: boolean) => void;
  completeCarWashMiniGame: () => void;
  setPoliceAlert: (p: PoliceAlertState | null) => void;
  issuePoliceFine: (amount: number, reason: string) => void;
  setPoliceDuty: (patch: Partial<PoliceDutyState>) => void;
  togglePoliceSiren: () => void;
  completePoliceArrest: (reward: number, xpGain: number, suspectName: string) => void;
  toggleFootCameraMode: () => void;
  cycleCameraMode: () => void;
  setSelectedVehicle: (id: VehicleId) => void;
  buyOrSelectVehicle: (id: VehicleId) => boolean;
  setWeather: (w: WeatherMode) => void;
  toggleWipers: () => void;
  washVehicle: () => void;
  refreshAtWaterfall: () => void;
  callMobileFuelRescue: () => void;
  updateCustom: (patch: Partial<VehicleCustomConfig>) => void;
  buyOrTogglePart: (part: keyof typeof UPGRADE_PRICES) => boolean;
  buyOrSelectCustomStyle: (
    slot: 'headlightStyle' | 'underglowStyle' | 'taillightStyle' | 'roofLightStyle' | 'decalId' | 'windowStickerId',
    id: string,
    price: number,
    label: string
  ) => boolean;
  buyOrSelectInterior: <K extends keyof InteriorCustomConfig>(
    slot: K,
    id: InteriorCustomConfig[K],
    price: number,
    label: string
  ) => boolean;
  buyOrSelectOrnament: (id: DashboardOrnament) => boolean;
  setGarageViewMode: (m: 'exterior' | 'interior') => void;
  setGarageFocusPart: (p: GarageFocusPart) => void;
  adoptPet: (type: PetType) => void;
  interactPet: (act: 'feed' | 'play' | 'toggle_car') => void;
  buyBusiness: (id: BusinessId) => boolean;
  buyGardenUpgrade: (id: GardenUpgradeId) => boolean;
  harvestGardenVeggies: () => void;
  buyOrEquipOutfit: (who: 'player' | 'min', id: OutfitId) => boolean;
  addCoolerItem: (kind: CoolerItemDef['kind'], chargeMoney?: boolean) => boolean;
  moveCoolerItem: (uid: number, x: number, y: number) => void;
  rotateCoolerItem: (uid: number) => void;
  consumeCoolerItem: (uid: number) => void;
  removeCoolerItem: (uid: number) => void;
  moveFridgeItem: (uid: number, x: number, y: number) => void;
  rotateFridgeItem: (uid: number) => void;
  consumeFridgeItem: (uid: number) => void;
  transferCoolerToFridge: (uid: number) => void;
  transferFridgeToCooler: (uid: number) => void;
  doHomeLaundry: () => void;
  adjustAlcohol: (delta: number) => void;
  resolveBreathalyzer: (passed: boolean) => void;
  hostMookrathaParty: () => boolean;
  completePitStopMiniGame: () => void;
  buyLotteryTicket: (numStr: string) => boolean;
  claimCarnivalPrize: (prizeName: string, cashBonus: number) => void;
  bankDeposit: (amount: number) => void;
  bankWithdraw: (amount: number) => void;
  bankTakeLoan: (amount: number) => void;
  bankRepayLoan: (amount: number) => void;
  publishSocialPost: (photoId: number) => void;
  setFestivalMode: (f: FestivalMode) => void;
  toggleCarWindow: () => void;
  toggleEngine: () => void;
  toggleSelfieMode: () => void;
  exportSaveJson: () => string;
  importSaveJson: (raw: string) => boolean;
  claimBusinessRevenue: () => void;
  triggerRandomEvent: () => void;
  acceptRandomEvent: () => void;
  dismissRandomEvent: () => void;
  hostBeachWedding: () => void;
  startTowMission: () => void;
  updateTowMission: (x: number, z: number) => void;
  adjustTaxiRating: (delta: number, reason?: string) => void;
  goOnDateWithMin: (spot: 'cafe' | 'sunset' | 'steak') => void;
  unlockAchievement: (id: string) => void;
  removeAllParts: () => void;
  completeMission: (missionId: string) => boolean;
  grantBonus: (amount: number, title: string, sub?: string) => void;
  setCampPitched: (v: boolean) => void;
  addPhoto: (dataUrl: string, zone: string, timeText: string) => PolaroidPhoto;
  deletePhoto: (id: number) => void;
  cookMeal: (recipe: 'bbq' | 'noodle') => void;
  grillMeat: (itemId: string, isPerfect: boolean, seasoned?: boolean) => void;
  setDashboardOrnament: (o: DashboardOrnament) => void;
  toggleCinematicHud: () => void;
  advanceStoryChapter: (targetChapter: number) => void;
  keepFishForCamp: () => void;
  setTimeOfDay: (hours: number) => void;
  sleepRest: (placeLabel: string) => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  updateSettings: (patch: Partial<GameSettings>) => void;
  resetSave: () => void;
  setNavPin: (pin: NavPinState | null) => void;
  setDialogue: (d: DialogueNotice | null) => void;
  setCrash: (c: CrashNotice | null) => void;
  settleCrash: () => void;
  startDeliveryJob: () => void;
  startCareerJob: (kind: DrivingJobKind) => void;
  startContrabandJob: () => void;
  buyHomeUpgrade: (id: HomeUpgradeId) => boolean;
  cookHomeMeal: (recipeId: string, packToBag: boolean) => boolean;
  takeHomeShower: () => void;
  chillOnHomeSofa: (withPartner: boolean) => void;
  sleepAtHomeBed: (withPartner: boolean) => void;
  clearLifeActivity: () => void;
  interactWithNpc: (
    npcId: string,
    npcName: string,
    action: 'chat' | 'compliment' | 'gift'
  ) => { reply: string; delta: number; newScore: number };
  getRelationship: (npcId: string) => number;
  adjustMood: (delta: number) => void;
  confiscateContrabandJob: () => void;
  damageDeliveryCargo: (amount: number) => void;
  tickDeliveryTimer: (dt: number) => void;
  completeDeliveryIfAtDest: (x: number, z: number) => boolean;
  goFishing: () => void;
  claimFishingCatch: (perfect: boolean) => { name: string; kg: number; val: number; rarity: FishRecord['rarity'] };
  collectScenicStar: (starId: string, label: string) => boolean;
  addXp: (amount: number) => void;
  showBanner: (tag: string, title: string, sub: string) => void;
  drawFortuneStick: () => void;
  drinkCafeCoffee: () => void;
  releaseSkyLantern: () => void;
  beachcombTreasure: () => void;
  visitIslandExcursion: () => void;
  setHeldItem: (id: string | null) => void;
  markItemPacked: (id: string) => void;
  buyItems: (cart: Record<string, number>) => boolean;
  useInventoryItem: (itemId: string) => void;
  refuelVehicle: () => void;
  emergencyRefuel: () => void;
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
        | 'fps'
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
const savedPhotos = loadSavedPhotos();
let photoCounter = savedPhotos.reduce((mx, p) => Math.max(mx, p.id || 0), 1);
const savedCooler = loadSavedCooler();
const savedFridge = loadSavedFridge();
const savedSocial = loadSavedSocial();
let coolerUidCounter = Math.max(
  savedCooler.reduce((mx, c) => Math.max(mx, c.uid || 0), 10),
  savedFridge.reduce((mx, c) => Math.max(mx, c.uid || 0), 110)
);
let socialPostCounter = savedSocial.reduce((mx, p) => Math.max(mx, p.id || 0), 1);
const saved = loadSavedProgress();

function persistProgress(s: GameState): void {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        money: s.money,
        selectedVehicleId: s.selectedVehicleId,
        custom: s.custom,
        inventory: s.inventory,
        visitedLandmarks: s.visitedLandmarks,
        completedMissions: s.completedMissions,
        ownedParts: s.ownedParts,
        ownedVehicles: s.ownedVehicles,
        collectedStars: s.collectedStars,
        xp: s.xp,
        level: s.level,
        bestFishRecord: s.bestFishRecord,
        dashboardOrnament: s.dashboardOrnament,
        interiorCustom: s.interiorCustom,
        ownedInteriorParts: s.ownedInteriorParts,
        storyChapter: s.storyChapter,
        hornType: s.hornType,
        licensePlate: s.licensePlate,
        hasEasyPass: s.hasEasyPass,
        ownedProperties: s.ownedProperties,
        homeUpgrades: s.homeUpgrades,
        gardenUpgrades: s.gardenUpgrades,
        ownedBusinesses: s.ownedBusinesses,
        petType: s.petType,
        petFollowCar: s.petFollowCar,
        petHappiness: s.petHappiness,
        playerOutfit: s.playerOutfit,
        minOutfit: s.minOutfit,
        ownedOutfits: s.ownedOutfits,
        achievements: s.achievements,
        dateImpression: s.dateImpression,
        hasWeddingRing: s.hasWeddingRing,
        veggiesCount: s.veggiesCount,
        bankBalance: Math.round(s.bankBalance),
        bankDebt: Math.round(s.bankDebt),
        lotteryTickets: s.lotteryTickets,
        prizePlushies: s.prizePlushies,
        relationships: s.relationships,
        dayCount: s.dayCount,
        hygiene: Math.round(s.hygiene),
        mood: Math.round(s.mood),
        fuel: Math.round(s.fuel),
        odometerKm: Number(s.odometerKm.toFixed(1)),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export const gameStore = createStore<GameState>((set, get) => ({
  gameMode: 'title',
  controlMode: 'foot',
  footCameraMode: 'third',
  cameraMode: 'chase',
  selectedVehicleId: saved.selectedVehicleId ?? 'pickup',
  activeModal: 'none',
  activeDialogue: null,
  activeCrash: null,
  deliveryJob: null,
  fishCaughtCount: 0,
  settings: loadSavedSettings(),
  custom: saved.custom ?? { ...DEFAULT_CUSTOM },
  campPitched: false,

  money: saved.money ?? 3500,
  inventory: saved.inventory ?? [
    { itemId: 'krapao_box', qty: 1 },
    { itemId: 'mineral_water', qty: 2 },
    { itemId: 'bbq_set', qty: 1 },
  ],
  coolerItems: savedCooler,
  fridgeItems: savedFridge,
  alcoholLevel: 0,
  bankBalance: saved.bankBalance ?? 1200,
  bankDebt: saved.bankDebt ?? 0,
  lotteryTickets: saved.lotteryTickets ?? [],
  lastLotteryDraw: null,
  prizePlushies: saved.prizePlushies ?? [],
  socialPosts: savedSocial,
  photos: savedPhotos,

  hunger: 88,
  thirst: 84,
  energy: 92,
  hygiene: saved.hygiene ?? 92,
  mood: saved.mood ?? 88,
  dayCount: saved.dayCount ?? 1,
  homeUpgrades: saved.homeUpgrades ?? { ...DEFAULT_HOME_UPGRADES },
  gardenUpgrades: saved.gardenUpgrades ?? { ...DEFAULT_GARDEN_UPGRADES },
  ownedBusinesses: saved.ownedBusinesses ?? [],
  petType: saved.petType ?? 'none',
  petFollowCar: saved.petFollowCar !== false,
  petHappiness: saved.petHappiness ?? 85,
  playerOutfit: saved.playerOutfit ?? 'casual',
  minOutfit: saved.minOutfit ?? 'casual',
  ownedOutfits: saved.ownedOutfits ?? ['casual'],
  achievements: saved.achievements ?? [],
  dateImpression: saved.dateImpression ?? 0,
  hasWeddingRing: saved.hasWeddingRing ?? false,
  veggiesCount: saved.veggiesCount ?? 0,
  windowOpen: false,
  engineOn: true,
  selfieMode: false,
  randomEvent: null,
  festivalMode: 'normal',
  taxiRating: 5.0,
  towMission: null,
  garageFocusPart: 'overview',
  relationships: saved.relationships ?? { min: 60, bas: 55, may: 50 },
  lifeActivity: null,

  speedKmh: 0,
  rpm: 820,
  fuel: saved.fuel ?? 78,
  gear: 'P',
  headlights: false,
  braking: false,
  odometerKm: saved.odometerKm ?? 1248.6,

  timeHours: 8.6,
  headingDeg: 0,
  zoneName: 'บ้านพักชานเมือง',
  zoneSub: 'เตรียมสัมภาระและออกเดินทาง',
  navPin: { label: 'วัดผาสนธรรมาราม (องค์พระใหญ่)', x: 50, z: 555 },
  playerX: 18,
  playerZ: -1,
  fps: 60,

  heldItemId: null,
  items: INITIAL_ITEMS.map((i) => ({ ...i })),
  leftCityObjectiveDone: false,
  visitedLandmarks: saved.visitedLandmarks ?? [],
  completedMissions: saved.completedMissions ?? [],
  ownedParts: saved.ownedParts ?? [],
  ownedVehicles: saved.ownedVehicles ?? ['pickup'],
  collectedStars: saved.collectedStars ?? [],
  xp: saved.xp ?? 0,
  level: saved.level ?? 1,
  bestFishRecord: saved.bestFishRecord ?? null,
  dashboardOrnament: saved.dashboardOrnament ?? 'maneki',
  interiorCustom: saved.interiorCustom ?? { ...DEFAULT_INTERIOR_CUSTOM },
  ownedInteriorParts: saved.ownedInteriorParts ?? [],
  garageViewMode: 'exterior',
  storyChapter: saved.storyChapter ?? 1,
  cinematicHud: false,
  banner: null,
  skyLanternPulse: 0,
  weather: 'sunny',
  wipersOn: false,
  canBoardVehicle: false,
  dirtLevel: 0,
  vehicleHealth: 100,
  nosFuel: 100,
  turnSignal: 'off',
  hornType: saved.hornType ?? 'standard',
  licensePlate: saved.licensePlate ?? { text: 'กข 104', province: 'กรุงเทพมหานคร', goldStyle: false },
  hasEasyPass: saved.hasEasyPass ?? false,
  ownedProperties: saved.ownedProperties ?? [],
  raceState: null,
  photoMode: false,
  photoFilter: 'none',
  inTunnel: false,
  policeAlert: null,
  policeDuty: {
    enlisted: false,
    onDuty: false,
    sirenOn: false,
    missionActive: false,
    missionIndex: 0,
    suspectName: '',
    suspectVehicle: '',
    suspectHp: 100,
    suspectFlipped: false,
    distanceM: 0,
    reward: 1500,
    arrestsCount: 0,
    previousVehicleId: 'pickup',
  },

  journalOpen: false,
  interactionPrompt: null,
  toast: null,

  setGameMode: (gameMode) => set({ gameMode }),
  setControlMode: (controlMode) =>
    set((s) => ({
      controlMode,
      canBoardVehicle: false,
      gear: controlMode === 'driving' ? 'D1' : 'P',
      speedKmh: controlMode === 'foot' ? 0 : s.speedKmh,
      rpm: controlMode === 'foot' ? 0 : 850,
    })),
  setCanBoardVehicle: (canBoardVehicle) => {
    if (get().canBoardVehicle !== canBoardVehicle) set({ canBoardVehicle });
  },
  addDirt: (amount) =>
    set((s) => ({ dirtLevel: Math.min(100, Math.max(0, s.dirtLevel + amount)) })),
  damageVehicle: (amount) =>
    set((s) => {
      const next = Math.max(10, Math.round(s.vehicleHealth - amount));
      if (next <= 35 && s.vehicleHealth > 35) {
        s.showToast('รถเสียหายหนัก! ควันขึ้นฝากระโปรง!', 'รีบแวะอู่ซ่อมรถ [U] หรือปั๊มน้ำมันเพื่อซ่อมด่วน');
      }
      return { vehicleHealth: next };
    }),
  repairVehicle: (cost = 180) => {
    const s = get();
    if (s.vehicleHealth >= 99) {
      s.showToast('สภาพรถสมบูรณ์ 100% อยู่แล้ว');
      return false;
    }
    if (s.money < cost) {
      s.showToast('เงินไม่พอซ่อมรถ', `ค่าซ่อมบำรุง ฿${cost}`);
      return false;
    }
    set({ money: s.money - cost, vehicleHealth: 100 });
    persistProgress(get());
    s.showToast(`ซ่อมบำรุงรถสมบูรณ์ 100%! (฿${cost})`, 'เครื่องยนต์แน่น ช่วงล่างนิ่มพร้อมลุยต่อ!');
    return true;
  },
  setNosFuel: (nosFuel) => set({ nosFuel: Math.max(0, Math.min(100, nosFuel)) }),
  setTurnSignal: (turnSignal) =>
    set((s) => ({ turnSignal: s.turnSignal === turnSignal ? 'off' : turnSignal })),
  setHornType: (hornType) => {
    set({ hornType });
    persistProgress(get());
  },
  updateLicensePlate: (patch) => {
    set((s) => ({ licensePlate: { ...s.licensePlate, ...patch } }));
    persistProgress(get());
  },
  buyEasyPass: () => {
    const s = get();
    if (s.hasEasyPass) return true;
    if (s.money < 250) {
      s.showToast('เงินไม่พอซื้อบัตร Easy Pass', 'ราคา ฿250 ผ่านด่านทางด่วนอัตโนมัติฟรีตลอดสาย!');
      return false;
    }
    set({ money: s.money - 250, hasEasyPass: true });
    persistProgress(get());
    s.showBanner('EASY PASS ACTIVATED!', 'ผ่านด่านทางด่วนอัตโนมัติ!', 'ไม่ต้องจอดจ่าย ฿30 ไม้กั้นเปิดรับทันที!');
    return true;
  },
  payTollFee: (amount) => {
    const s = get();
    const paid = Math.min(s.money, amount);
    set({ money: s.money - paid });
    persistProgress(get());
    s.showToast(`ชำระค่าผ่านทางหลวงพิเศษ ฿${paid}`, 'ไม้กั้นยกเปิดแล้ว · ซื้อ Easy Pass ในอู่ [U] เพื่อผ่านฉลุยได้!');
  },
  buyProperty: (propId) => {
    const s = get();
    const def = OWNABLE_PROPERTIES[propId];
    if (s.ownedProperties.includes(propId)) {
      s.sleepRest(def.name);
      return true;
    }
    if (s.money < def.price) {
      s.showToast(`เงินไม่พอซื้อ ${def.name}`, `ราคา ฿${def.price.toLocaleString()} · ส่งของ/แข่งรถ/ตกปลาเก็บเงินได้เลย!`);
      return false;
    }
    set({
      money: s.money - def.price,
      ownedProperties: [...s.ownedProperties, propId],
      energy: 100,
    });
    get().addXp(300);
    persistProgress(get());
    get().showBanner('เจ้าของอสังหาฯ ป้ายแดง!', def.name, 'ซื้อบ้านพักตากอากาศสำเร็จ! วาร์ปกลับมาได้จากแผนที่ [M]!');
    return true;
  },
  setRaceState: (raceState) => set({ raceState }),
  setPhotoMode: (photoMode) =>
    set({
      photoMode,
      activeModal: photoMode ? 'photostudio' : 'none',
    }),
  setPhotoFilter: (photoFilter) => set({ photoFilter }),
  setInTunnel: (inTunnel) => {
    if (get().inTunnel !== inTunnel) set({ inTunnel });
  },
  completeCarWashMiniGame: () => {
    const s = get();
    const cost = Math.min(s.money, 60);
    set({
      money: s.money - cost,
      dirtLevel: 0,
      energy: Math.min(100, s.energy + 18),
      activeModal: 'none',
    });
    get().addXp(65);
    persistProgress(get());
    get().showBanner(
      'ล้างรถเสร็จสมบูรณ์ 100%!',
      'รถสะอาดเอี่ยมเงาวับ!',
      `ชำระค่าน้ำยา ฿${cost} · คราบโคลนหายหมด · สดชื่น +18% (+65 XP)`
    );
  },
  setPoliceAlert: (policeAlert) => set({ policeAlert }),
  setPoliceDuty: (patch) =>
    set((s) => ({
      policeDuty: { ...s.policeDuty, ...patch },
    })),
  togglePoliceSiren: () =>
    set((s) => ({
      policeDuty: { ...s.policeDuty, sirenOn: !s.policeDuty.sirenOn },
    })),
  completePoliceArrest: (reward, xpGain, suspectName) => {
    const s = get();
    const nextArrests = s.policeDuty.arrestsCount + 1;
    set({
      money: s.money + reward,
      policeDuty: {
        ...s.policeDuty,
        missionActive: false,
        suspectHp: 0,
        suspectFlipped: true,
        arrestsCount: nextArrests,
        missionIndex: (s.policeDuty.missionIndex + 1) % 3,
      },
    });
    s.addXp(xpGain);
    persistProgress(get());
    s.showToast(
      `ว.2 ว.8 จับกุม "${suspectName}" สำเร็จ! (+฿${reward.toLocaleString()})`,
      `ชนรถคนร้ายคว่ำเรียบร้อย · สถิติจับกุม ${nextArrests} คดี (+${xpGain} XP)`
    );
  },
  issuePoliceFine: (amount, reason) => {
    const s = get();
    const fine = Math.min(s.money, amount);
    set({ money: s.money - fine, policeAlert: null });
    persistProgress(get());
    get().showBanner(
      'ใบสั่งตำรวจทางหลวง!',
      `-฿${fine}`,
      reason
    );
  },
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
  setSelectedVehicle: (selectedVehicleId) => {
    set({ selectedVehicleId });
    persistProgress(get());
  },
  buyOrSelectVehicle: (id) => {
    const s = get();
    const isFree = s.settings.sandboxFreeVehicles || VEHICLE_PRICES[id] === 0;
    const owned = s.ownedVehicles.includes(id);
    if (owned || isFree) {
      set({ selectedVehicleId: id });
      persistProgress(get());
      return true;
    }
    const price = VEHICLE_PRICES[id];
    if (s.money < price) {
      s.showToast(
        `เงินไม่พอซื้อ ${VEHICLE_CATALOG[id].shortLabel}`,
        `ราคา ฿${price.toLocaleString()} · รับงานส่งของ/ตกปลา หรือเปิดโหมด Sandbox ในตั้งค่า [O]`
      );
      return false;
    }
    set({
      money: s.money - price,
      ownedVehicles: [...s.ownedVehicles, id],
      selectedVehicleId: id,
    });
    persistProgress(get());
    s.showToast(`ซื้อรถใหม่สำเร็จ: ${VEHICLE_CATALOG[id].name}!`, `ชำระ ฿${price.toLocaleString()} · ขอให้สนุกกับการเดินทาง!`);
    return true;
  },
  setWeather: (weather) => {
    set({ weather, wipersOn: weather === 'rain' || weather === 'storm' });
    const labels: Record<WeatherMode, string> = {
      sunny: 'แดดใสโปร่งสบาย',
      cloudy: 'เมฆครึ้มลมเย็น',
      rain: 'ฝนตกโปรยปราย (เปิดที่ปัดน้ำฝนอัตโนมัติ)',
      storm: 'พายุฝนฟ้าคะนอง (ระวังถนนลื่น & ฟ้าผ่า)',
      mist: 'หมอกยามเช้าบนดอย',
      snow: 'หิมะตกโปรยปราย (อากาศหนาวโรแมนติก!)',
    };
    get().showToast(`สภาพอากาศ: ${labels[weather]}`);
  },
  toggleWipers: () => {
    set((s) => ({ wipersOn: !s.wipersOn }));
    const on = get().wipersOn;
    get().showToast(on ? 'เปิดที่ปัดน้ำฝน [K]' : 'ปิดที่ปัดน้ำฝนแล้ว');
  },
  washVehicle: () => {
    set({ activeModal: 'carwash', activeDialogue: null });
  },
  refreshAtWaterfall: () => {
    const s = get();
    const firstTime = !s.visitedLandmarks.includes('waterfall_phason');
    set({
      energy: Math.min(100, s.energy + 45),
      thirst: Math.min(100, s.thirst + 45),
      visitedLandmarks: firstTime ? [...s.visitedLandmarks, 'waterfall_phason'] : s.visitedLandmarks,
    });
    if (firstTime) {
      get().addXp(90);
      get().showBanner('เช็กอินน้ำตกผาสน!', 'สดชื่น +45% · น้ำดื่ม +45%', 'กด [P] ถ่ายรูปน้ำตกสวย ๆ ได้เลย (+90 XP)!');
    } else {
      s.showToast('ล้างหน้าน้ำตกผาสนเย็นชื่นใจ!', 'พลังงาน +45% · ความสดชื่น +45%');
    }
    persistProgress(get());
  },
  callMobileFuelRescue: () => {
    const s = get();
    if (s.fuel >= 90) {
      s.showToast('น้ำมันยังเต็มถังอยู่แล้ว');
      return;
    }
    const cost = s.money >= 150 ? 150 : 0;
    set({ fuel: Math.min(100, s.fuel + 45), money: s.money - cost, activeModal: 'none' });
    persistProgress(get());
    s.showToast(
      'พี่วินมอเตอร์ไซค์มาส่งน้ำมันให้แล้ว (+45%)!',
      cost > 0 ? `ชำระค่าบริการ ฿${cost} · ขอบคุณที่ใช้บริการครับ!` : 'บริการช่วยเหลือนักเดินทางฟรี!'
    );
  },
  updateCustom: (patch) => {
    set((s) => ({ custom: { ...s.custom, ...patch } }));
    persistProgress(get());
  },
  buyOrTogglePart: (part) => {
    const s = get();
    const owned = s.ownedParts.includes(part);
    if (owned) {
      const nextOn = !s.custom[part];
      set({ custom: { ...s.custom, [part]: nextOn } });
      persistProgress(get());
      s.showToast(
        nextOn ? 'ติดตั้งของแต่งกลับคืนแล้ว (ฟรี)' : 'ถอดของแต่งออกเรียบร้อย',
        'ของแต่งที่คุณซื้อไว้แล้วสามารถกดใส่/ถอดได้ฟรีตลอด'
      );
      return true;
    }
    const price = UPGRADE_PRICES[part];
    if (s.money < price) {
      s.showToast('เงินไม่พอซื้อของแต่ง', `ต้องการ ฿${price} — ไปส่งของ/ตกปลา/ทำภารกิจหาเงินได้เลย!`);
      return false;
    }
    set({
      money: s.money - price,
      ownedParts: [...s.ownedParts, part],
      custom: { ...s.custom, [part]: true },
    });
    persistProgress(get());
    s.showToast('ซื้อและติดตั้งของแต่งสำเร็จ!', `ชำระ ฿${price} · กดซ้ำเพื่อถอดหรือใส่คืนได้ฟรีตลอด`);
    return true;
  },
  buyOrSelectCustomStyle: (slot, id, price, label) => {
    const s = get();
    const key = `ext_${slot}:${id}`;
    const isFree = price <= 0 || s.settings.sandboxFreeVehicles || s.ownedParts.includes(key);
    if (!isFree) {
      if (s.money < price) {
        s.showToast('เงินไม่พอซื้อของแต่งนี้', `ต้องการ ฿${price.toLocaleString()} — รับงานขับรถหาเงินก่อนได้เลย!`);
        return false;
      }
      set({
        money: s.money - price,
        ownedParts: [...s.ownedParts, key],
        custom: { ...s.custom, [slot]: id },
      });
      persistProgress(get());
      s.showToast(`ซื้อและติดตั้ง "${label}" แล้ว!`, `ชำระ ฿${price.toLocaleString()} · ถอดหรือสลับคืนได้ฟรีตลอด`);
      return true;
    }
    set({
      custom: { ...s.custom, [slot]: id },
    });
    persistProgress(get());
    s.showToast(
      id === 'none' || id === 'off' || id === 'stock' ? `เปลี่ยนกลับ/ถอด "${label}" เรียบร้อย` : `ติดตั้ง "${label}" แล้ว`,
      'เห็นผลบนตัวรถ 3D ทันที!'
    );
    return true;
  },
  buyOrSelectInterior: (slot, id, price, label) => {
    const s = get();
    const key = `${slot}:${id}`;
    const isFree = price <= 0 || s.settings.sandboxFreeVehicles || s.ownedInteriorParts.includes(key);
    if (!isFree) {
      if (s.money < price) {
        s.showToast('เงินไม่พอซื้อของแต่งภายใน', `ต้องการ ฿${price.toLocaleString()} — ขับรถรับงานหาเงินก่อนนะ!`);
        return false;
      }
      set({
        money: s.money - price,
        ownedInteriorParts: [...s.ownedInteriorParts, key],
        interiorCustom: { ...s.interiorCustom, [slot]: id },
      });
      persistProgress(get());
      s.showToast(`ซื้อและติดตั้ง "${label}" แล้ว!`, `ชำระ ฿${price.toLocaleString()} · ถอดหรือสลับคืนได้ฟรีตลอด`);
      return true;
    }
    set({
      interiorCustom: { ...s.interiorCustom, [slot]: id },
    });
    persistProgress(get());
    s.showToast(
      id === 'none' || id === 'off' ? `ถอด/ปิดของแต่งเรียบร้อย` : `เปลี่ยนเป็น "${label}" แล้ว`,
      'มองเห็นจริงทันทีในมุมห้องโดยสาร!'
    );
    return true;
  },
  buyOrSelectOrnament: (id) => {
    const s = get();
    const def = DASHBOARD_ORNAMENTS.find((o) => o.id === id);
    if (!def) return false;
    const key = `orn:${id}`;
    const isFree = def.price <= 0 || s.settings.sandboxFreeVehicles || s.ownedInteriorParts.includes(key);
    if (!isFree) {
      if (s.money < def.price) {
        s.showToast('เงินไม่พอซื้อของตั้งคอนโซล', `ต้องการ ฿${def.price}`);
        return false;
      }
      set({
        money: s.money - def.price,
        ownedInteriorParts: [...s.ownedInteriorParts, key],
        dashboardOrnament: id,
      });
      persistProgress(get());
      s.showToast(`ซื้อและวาง "${def.name}" บนคอนโซลแล้ว!`, `ชำระ ฿${def.price}`);
      return true;
    }
    set({ dashboardOrnament: id });
    persistProgress(get());
    s.showToast(id === 'none' ? 'เก็บของตั้งคอนโซลออกแล้ว' : `วางคอนโซล: ${def.name}`);
    return true;
  },
  setGarageViewMode: (garageViewMode) => set({ garageViewMode }),
  setGarageFocusPart: (garageFocusPart) => set({ garageFocusPart }),
  unlockAchievement: (id) => {
    const s = get();
    if (s.achievements.includes(id)) return;
    const def = ACHIEVEMENT_CATALOG.find((a) => a.id === id);
    if (!def) return;
    set({
      achievements: [...s.achievements, id],
      money: s.money + def.reward,
    });
    persistProgress(get());
    get().showBanner('ปลดล็อกฉายาใหม่!', def.title, `${def.desc} · รับ +฿${def.reward}`);
  },
  adoptPet: (type) => {
    const s = get();
    set({ petType: type, petFollowCar: true, petHappiness: 95 });
    persistProgress(get());
    if (type === 'none') {
      s.showToast('พาสัตว์เลี้ยงไปพักผ่อนแล้ว');
    } else {
      get().unlockAchievement('pet_lover');
      s.showToast(
        type === 'dog' ? 'รับเลี้ยงน้องหมาโกลเด้นแล้ว!' : 'รับเลี้ยงน้องแมวส้มไทยแล้ว!',
        'น้องจะเดินตามคุณและขึ้นนั่งเบาะหลังรถไปด้วยกัน!'
      );
    }
  },
  interactPet: (act) => {
    const s = get();
    if (s.petType === 'none') return;
    const petName = s.petType === 'dog' ? 'น้องหมาโกลเด้น' : 'น้องแมวส้ม';
    if (act === 'toggle_car') {
      const next = !s.petFollowCar;
      set({ petFollowCar: next });
      persistProgress(get());
      s.showToast(next ? `${petName} พร้อมขึ้นรถไปด้วยกัน!` : `ให้ ${petName} เฝ้าบ้าน 2 ชั้นรอคุณ`);
      return;
    }
    if (act === 'feed') {
      const cost = 35;
      if (s.money < cost) {
        s.showToast('เงินไม่พอซื้ออาหารสัตว์', `ต้องการ ฿${cost}`);
        return;
      }
      set({ money: s.money - cost, petHappiness: Math.min(100, s.petHappiness + 28), mood: Math.min(100, s.mood + 14) });
      persistProgress(get());
      s.showToast(`ให้อาหาร ${petName} แล้ว (฿${cost})`, 'น้องกระดิกหางดีใจสุดๆ · อารมณ์ดี +14%');
      return;
    }
    set({ petHappiness: Math.min(100, s.petHappiness + 18), mood: Math.min(100, s.mood + 18) });
    persistProgress(get());
    s.showToast(`ลูบหัวเล่นกับ ${petName}`, 'ความสุขของน้อง +18% · อารมณ์ดี +18%');
  },
  buyBusiness: (id) => {
    const s = get();
    const def = BUSINESS_CATALOG.find((b) => b.id === id);
    if (!def || s.ownedBusinesses.includes(id)) return false;
    if (s.money < def.price) {
      s.showToast('เงินไม่พอลงทุนธุรกิจ', `ต้องการ ฿${def.price.toLocaleString()}`);
      return false;
    }
    set({ money: s.money - def.price, ownedBusinesses: [...s.ownedBusinesses, id], mood: Math.min(100, s.mood + 20) });
    get().unlockAchievement('boss');
    get().addXp(160);
    persistProgress(get());
    get().showBanner('ร่วมลงทุนธุรกิจสำเร็จ!', def.name, `รับรายได้ Passive +฿${def.dailyIncome}/เช้า ทุกวันที่ตื่นนอน!`);
    return true;
  },
  buyGardenUpgrade: (id) => {
    const s = get();
    const def = GARDEN_UPGRADE_CATALOG.find((g) => g.id === id);
    if (!def || s.gardenUpgrades[id]) return false;
    if (s.money < def.price) {
      s.showToast('เงินไม่พอแต่งสวนหน้าบ้าน', `ต้องการ ฿${def.price.toLocaleString()}`);
      return false;
    }
    set({
      money: s.money - def.price,
      gardenUpgrades: { ...s.gardenUpgrades, [id]: true },
      mood: Math.min(100, s.mood + 20),
    });
    get().addXp(90);
    persistProgress(get());
    get().showBanner('อัปเกรดสวนหน้าบ้านสำเร็จ!', def.name, def.desc);
    return true;
  },
  harvestGardenVeggies: () => {
    const s = get();
    if (!s.gardenUpgrades.veggie_plot) {
      s.showToast('ยังไม่มีแปลงผักสวนครัว', 'ซื้อได้ที่เมนู ชีวิต & ธุรกิจ → ลงทุน & แต่งสวน');
      return;
    }
    const nextInv = s.inventory.map((e) => ({ ...e }));
    const ex = nextInv.find((e) => e.itemId === 'krapao_box');
    if (ex) ex.qty += 1;
    else nextInv.push({ itemId: 'krapao_box', qty: 1 });
    set({ veggiesCount: s.veggiesCount + 2, inventory: nextInv, mood: Math.min(100, s.mood + 12) });
    persistProgress(get());
    s.showToast('เก็บผักสวนครัวสดจากหลังบ้านแล้ว!', 'ได้ข้าวกล่องผักสดเข้ากระเป๋า +1 กล่อง · อารมณ์ +12%');
  },
  buyOrEquipOutfit: (who, id) => {
    const s = get();
    const def = OUTFIT_CATALOG.find((o) => o.id === id);
    if (!def) return false;
    const owned = def.price <= 0 || s.settings.sandboxFreeVehicles || s.ownedOutfits.includes(id);
    if (!owned) {
      if (s.money < def.price) {
        s.showToast('เงินไม่พอซื้อเสื้อผ้า', `ต้องการ ฿${def.price}`);
        return false;
      }
      set({
        money: s.money - def.price,
        ownedOutfits: [...s.ownedOutfits, id],
        ...(who === 'player' ? { playerOutfit: id } : { minOutfit: id }),
      });
      persistProgress(get());
      s.showToast(`ซื้อ "${def.name}" แล้ว!`, `สวมใส่ให้${who === 'player' ? 'ตัวเรา' : 'น้องมิน'}เรียบร้อย`);
      return true;
    }
    set(who === 'player' ? { playerOutfit: id } : { minOutfit: id });
    persistProgress(get());
    s.showToast(`เปลี่ยนชุด${who === 'player' ? 'ตัวเรา' : 'น้องมิน'}เป็น "${def.name}"`);
    return true;
  },
  addCoolerItem: (kind, chargeMoney = true) => {
    const s = get();
    const def = getCoolerDef(kind);
    if (s.coolerItems.length >= 24) {
      s.showToast('กระติกน้ำแข็งเต็มแล้ว!', 'ลองลากจัดพื้นที่หรือนำของออกกินก่อนนะ');
      return false;
    }
    if (chargeMoney && s.money < def.price) {
      s.showToast('เงินไม่พอซื้อของใส่กระติก', `ต้องการ ฿${def.price}`);
      return false;
    }
    const offset = (s.coolerItems.length * 37) % 340;
    const yOff = 18 + ((s.coolerItems.length * 43) % 165);
    const nextItem: CoolerPlacedItem = {
      uid: ++coolerUidCounter,
      kind,
      x: 16 + offset,
      y: yOff,
      rot: 0,
    };
    const next = [...s.coolerItems, nextItem];
    set({
      coolerItems: next,
      money: chargeMoney ? s.money - def.price : s.money,
    });
    persistCooler(next);
    if (chargeMoney) {
      persistProgress(get());
      s.showToast(`ซื้อ "${def.label}" ยัดใส่กระติกแล้ว!`, `ชำระ ฿${def.price} · ลากจัดวางอิสระในกระติกได้เลย`);
    }
    return true;
  },
  moveCoolerItem: (uid, x, y) => {
    const next = get().coolerItems.map((it) => (it.uid === uid ? { ...it, x, y } : it));
    set({ coolerItems: next });
    persistCooler(next);
  },
  rotateCoolerItem: (uid) => {
    const next = get().coolerItems.map((it) =>
      it.uid === uid ? { ...it, rot: (it.rot === 0 ? 90 : 0) as 0 | 90 } : it
    );
    set({ coolerItems: next });
    persistCooler(next);
  },
  consumeCoolerItem: (uid) => {
    const s = get();
    const target = s.coolerItems.find((it) => it.uid === uid);
    if (!target) return;
    const def = getCoolerDef(target.kind);
    if (!def.hunger && !def.thirst && !def.energy && !def.mood) {
      s.showToast('ถุงน้ำแข็งช่วยรักษาความเย็นให้ของในกระติก!');
      return;
    }
    const alcDelta = target.kind === 'liquor' ? 38 : target.kind === 'beer' ? 22 : target.kind === 'water' ? -25 : target.kind === 'tea' ? -18 : 0;
    const nextAlc = Math.max(0, Math.min(100, s.alcoholLevel + alcDelta));
    const next = s.coolerItems.filter((it) => it.uid !== uid);
    set({
      coolerItems: next,
      hunger: Math.min(100, s.hunger + (def.hunger ?? 0)),
      thirst: Math.min(100, s.thirst + (def.thirst ?? 0)),
      energy: Math.min(100, s.energy + (def.energy ?? 0)),
      mood: Math.min(100, s.mood + (def.mood ?? 0)),
      alcoholLevel: nextAlc,
      activeModal: 'none',
    });
    persistCooler(next);
    emitConsume3D(target.kind, def.label);
    s.showToast(
      `หยิบ "${def.label}" จากกระติกมากิน/ดื่มแล้ว!`,
      alcDelta > 0
        ? `เริ่มมึน (${nextAlc}%)! ระวังด่านตรวจเป่าแอลกอฮอล์!`
        : alcDelta < 0 && s.alcoholLevel > 0
          ? `ช่วยสร่างเมา (เหลือ ${nextAlc}%)`
          : 'เย็นชื่นใจสุดๆ!'
    );
  },
  removeCoolerItem: (uid) => {
    const next = get().coolerItems.filter((it) => it.uid !== uid);
    set({ coolerItems: next });
    persistCooler(next);
    get().showToast('เอาของออกจากกระติกแล้ว');
  },
  moveFridgeItem: (uid, x, y) => {
    const next = get().fridgeItems.map((it) => (it.uid === uid ? { ...it, x, y } : it));
    set({ fridgeItems: next });
    persistFridge(next);
  },
  rotateFridgeItem: (uid) => {
    const next = get().fridgeItems.map((it) =>
      it.uid === uid ? { ...it, rot: (it.rot === 0 ? 90 : 0) as 0 | 90 } : it
    );
    set({ fridgeItems: next });
    persistFridge(next);
  },
  consumeFridgeItem: (uid) => {
    const s = get();
    const target = s.fridgeItems.find((it) => it.uid === uid);
    if (!target) return;
    const def = getCoolerDef(target.kind);
    const alcDelta = target.kind === 'liquor' ? 38 : target.kind === 'beer' ? 22 : target.kind === 'water' ? -25 : target.kind === 'tea' ? -18 : 0;
    const nextAlc = Math.max(0, Math.min(100, s.alcoholLevel + alcDelta));
    const next = s.fridgeItems.filter((it) => it.uid !== uid);
    set({
      fridgeItems: next,
      hunger: Math.min(100, s.hunger + (def.hunger ?? 0)),
      thirst: Math.min(100, s.thirst + (def.thirst ?? 0)),
      energy: Math.min(100, s.energy + (def.energy ?? 0)),
      mood: Math.min(100, s.mood + (def.mood ?? 0)),
      alcoholLevel: nextAlc,
      activeModal: 'none',
    });
    persistFridge(next);
    emitConsume3D(target.kind, def.label);
    s.showToast(`หยิบ "${def.label}" จากตู้เย็นบ้านมากินแล้ว!`);
  },
  transferCoolerToFridge: (uid) => {
    const s = get();
    const target = s.coolerItems.find((it) => it.uid === uid);
    if (!target) return;
    const nextCooler = s.coolerItems.filter((it) => it.uid !== uid);
    const nextFridge = [...s.fridgeItems, { ...target, uid: ++coolerUidCounter, x: 20 + ((s.fridgeItems.length * 42) % 340), y: 20 + ((s.fridgeItems.length * 36) % 150) }];
    set({ coolerItems: nextCooler, fridgeItems: nextFridge });
    persistCooler(nextCooler);
    persistFridge(nextFridge);
    s.showToast('ย้ายของจากกระติกรถเข้าตู้เย็นบ้านแล้ว!');
  },
  transferFridgeToCooler: (uid) => {
    const s = get();
    const target = s.fridgeItems.find((it) => it.uid === uid);
    if (!target) return;
    const nextFridge = s.fridgeItems.filter((it) => it.uid !== uid);
    const nextCooler = [...s.coolerItems, { ...target, uid: ++coolerUidCounter, x: 20 + ((s.coolerItems.length * 42) % 340), y: 20 + ((s.coolerItems.length * 36) % 150) }];
    set({ fridgeItems: nextFridge, coolerItems: nextCooler });
    persistFridge(nextFridge);
    persistCooler(nextCooler);
    s.showToast('ย้ายของจากตู้เย็นบ้านลงกระติกน้ำแข็งท้ายรถแล้ว!');
  },
  doHomeLaundry: () => {
    set((s) => ({
      hygiene: 100,
      mood: Math.min(100, s.mood + 14),
      energy: Math.max(0, s.energy - 4),
    }));
    get().showToast('ซักผ้าหอมสะอาดเรียบร้อย!', 'ความสะอาด 100% · พร้อมขับรถรับลูกค้าแท็กซี่ 5 ดาว!');
  },
  adjustAlcohol: (delta) =>
    set((s) => ({ alcoholLevel: Math.max(0, Math.min(100, s.alcoholLevel + delta)) })),
  resolveBreathalyzer: (passed) => {
    const s = get();
    if (passed) {
      set({ activeModal: 'none', alcoholLevel: Math.max(0, s.alcoholLevel - 20) });
      s.grantBonus(120, 'เป่าแอลกอฮอล์ผ่าน!', 'ร.ต.อ. สมชาย: "ขับขี่ปลอดภัยนะครับ เชิญผ่านได้ครับ!" (+฿120)');
    } else {
      const fine = Math.min(s.money, 800);
      set({
        activeModal: 'none',
        money: s.money - fine,
        alcoholLevel: 0,
        mood: Math.max(0, s.mood - 20),
      });
      persistProgress(get());
      s.showBanner('เมาแล้วขับ! โดนค่าปรับ', `-฿${fine}`, 'ตำรวจช่วยส่งกลับสร่างเมา · คราวหน้าดื่มน้ำหรือกาแฟก่อนขับ!');
    }
  },
  hostMookrathaParty: () => {
    const s = get();
    const meatInCooler = s.coolerItems.find((i) => i.kind === 'pork' || i.kind === 'beef' || i.kind === 'shrimp');
    const meatInFridge = s.fridgeItems.find((i) => i.kind === 'pork' || i.kind === 'beef' || i.kind === 'shrimp');
    if (!meatInCooler && !meatInFridge && s.money < 180) {
      s.showToast('ไม่มีหมู/เนื้อในกระติกหรือตู้เย็น!', 'ซื้อที่มินิมาร์ท หรือพกเงิน ฿180 เพื่อจัดปาร์ตี้หมูกระทะ');
      return false;
    }
    let nextCooler = s.coolerItems;
    let nextFridge = s.fridgeItems;
    let cost = 0;
    if (meatInCooler) {
      nextCooler = s.coolerItems.filter((i) => i.uid !== meatInCooler.uid);
      persistCooler(nextCooler);
    } else if (meatInFridge) {
      nextFridge = s.fridgeItems.filter((i) => i.uid !== meatInFridge.uid);
      persistFridge(nextFridge);
    } else {
      cost = 180;
    }
    const nextRel = {
      ...s.relationships,
      min: Math.min(100, (s.relationships.min ?? 60) + 14),
      bas: Math.min(100, (s.relationships.bas ?? 55) + 16),
      may: Math.min(100, (s.relationships.may ?? 50) + 16),
    };
    set({
      money: s.money - cost,
      coolerItems: nextCooler,
      fridgeItems: nextFridge,
      hunger: 100,
      thirst: 100,
      energy: Math.min(100, s.energy + 35),
      mood: 100,
      relationships: nextRel,
      activeModal: 'none',
    });
    get().unlockAchievement('iron_chef');
    get().addXp(110);
    persistProgress(get());
    get().showBanner('ปาร์ตี้หมูกระทะยกแก๊ง!', 'น้องมิน · ไอ้บาส · พี่เมย์', 'ชนแก้วอิ่มอร่อยกันถ้วนหน้า · ความสัมพันธ์ทุกคน +14–16!');
    return true;
  },
  completePitStopMiniGame: () => {
    const s = get();
    const cost = 90;
    const paid = Math.min(s.money, cost);
    set({
      money: s.money - paid,
      vehicleHealth: 100,
      activeModal: 'none',
    });
    get().addXp(80);
    persistProgress(get());
    get().showBanner('ซ่อมบำรุงเองสำเร็จ 100%!', `ประหยัดค่าช่าง (จ่ายเพียง ฿${paid})`, 'ขันน็อต · เติมลมยาง · เปลี่ยนน้ำมันเครื่องเรียบร้อย (+80 XP)');
  },
  buyLotteryTicket: (numStr) => {
    const s = get();
    const clean = numStr.replace(/\D/g, '').slice(0, 2).padStart(2, '0');
    if (s.money < 80) {
      s.showToast('เงินไม่พอซื้อสลากกินแบ่ง', 'ใบละ ฿80');
      return false;
    }
    if (s.lotteryTickets.includes(clean)) {
      s.showToast(`คุณมีเลข ${clean} อยู่แล้ว`);
      return false;
    }
    set({ money: s.money - 80, lotteryTickets: [...s.lotteryTickets, clean] });
    persistProgress(get());
    s.showToast(`ซื้อหวยเลขเด็ด "${clean}" แล้ว (฿80)!`, 'ประกาศผลอัตโนมัติทุกเช้าตอนตื่นนอน 06:30 น.');
    return true;
  },
  claimCarnivalPrize: (prizeName, cashBonus) => {
    const s = get();
    const has = s.prizePlushies.includes(prizeName);
    set({
      money: s.money + cashBonus,
      prizePlushies: has ? s.prizePlushies : [...s.prizePlushies, prizeName],
      mood: Math.min(100, s.mood + 18),
    });
    persistProgress(get());
    s.showToast(`ชนะซุ้มปาลูกโป่ง! ได้รับ ${prizeName}`, `รับรางวัลเงินสด +฿${cashBonus} · อารมณ์ดี +18%`);
  },
  bankDeposit: (amount) => {
    const s = get();
    const amt = Math.min(s.money, Math.max(0, Math.round(amount)));
    if (amt <= 0) return;
    set({ money: s.money - amt, bankBalance: s.bankBalance + amt });
    persistProgress(get());
    s.showToast(`ฝากเงิน ฿${amt.toLocaleString()} เข้าธนาคารแล้ว`, 'รับดอกเบี้ย +5% ทุกเช้าตอนตื่นนอน!');
  },
  bankWithdraw: (amount) => {
    const s = get();
    const amt = Math.min(s.bankBalance, Math.max(0, Math.round(amount)));
    if (amt <= 0) return;
    set({ money: s.money + amt, bankBalance: s.bankBalance - amt });
    persistProgress(get());
    s.showToast(`ถอนเงิน ฿${amt.toLocaleString()} ออกมาใช้แล้ว`);
  },
  bankTakeLoan: (amount) => {
    const s = get();
    if (s.bankDebt + amount > 20000) {
      s.showToast('วงเงินกู้เต็มเพดานแล้ว (สูงสุด ฿20,000)');
      return;
    }
    set({ money: s.money + amount, bankDebt: s.bankDebt + amount });
    persistProgress(get());
    s.showToast(`กู้สินเชื่อด่วน ฿${amount.toLocaleString()} สำเร็จ`, 'สามารถกดชำระคืนได้ทุกเมื่อในแอปธนาคาร');
  },
  bankRepayLoan: (amount) => {
    const s = get();
    const amt = Math.min(s.money, Math.min(s.bankDebt, amount));
    if (amt <= 0) return;
    set({ money: s.money - amt, bankDebt: s.bankDebt - amt });
    persistProgress(get());
    s.showToast(`ชำระหนี้ธนาคาร ฿${amt.toLocaleString()} แล้ว`, `ยอดหนี้คงเหลือ ฿${(s.bankDebt - amt).toLocaleString()}`);
  },
  publishSocialPost: (photoId) => {
    const s = get();
    const photo = s.photos.find((p) => p.id === photoId);
    if (!photo) return;
    const likes = 18 + Math.floor(Math.random() * 44);
    const post: SocialPost = {
      id: ++socialPostCounter,
      photoDataUrl: photo.dataUrl,
      caption: photo.zone,
      timeText: photo.timeText,
      likes,
      comments: [
        { author: 'น้องมิน', text: 'รูปนี้สวยมากเลยเธอ! ชอบแสงมากกก ♥' },
        { author: 'ไอ้บาส', text: 'อย่างเท่อะเพื่อน! รอบหน้าชวนไปอีกนะ 555' },
        { author: 'พี่เมย์', text: 'มุมกล้องดีมากเลยต้น บรรยากาศน่าไปสุดๆ!' },
      ],
    };
    const next = [post, ...s.socialPosts].slice(0, 10);
    set({ socialPosts: next, mood: Math.min(100, s.mood + 15) });
    persistSocial(next);
    s.showToast('โพสต์รูปลง "ทางไกลแกรม" แล้ว!', `น้องมินและเพื่อนๆ กดใจให้ ${likes} ดวง · อารมณ์ +15%`);
  },
  setFestivalMode: (festivalMode) => {
    set({ festivalMode });
    const info = FESTIVAL_INFO[festivalMode];
    get().showToast(`เทศกาล: ${info.name}`, info.bonus);
  },
  toggleCarWindow: () => {
    set((s) => ({ windowOpen: !s.windowOpen }));
    const open = get().windowOpen;
    get().showToast(open ? 'เลื่อนกระจกรถลงรับลมแล้ว [V]' : 'ปิดกระจกรถเรียบร้อย', open ? 'ได้ยินเสียงทะเล/ฝน/ธรรมชาติรอบข้างชัดขึ้น!' : '');
  },
  toggleEngine: () => {
    set((s) => ({ engineOn: !s.engineOn }));
    const on = get().engineOn;
    window.dispatchEvent(new CustomEvent('roadtrip:engine-sfx', { detail: on }));
    get().showToast(on ? 'สตาร์ทเครื่องยนต์แล้ว [K]' : 'ดับเครื่องยนต์ประหยัดน้ำมัน', on ? 'เครื่องเดินเรียบ พร้อมออกเดินทาง!' : 'จอดพักเงียบสงบ');
  },
  toggleSelfieMode: () => {
    set((s) => ({
      selfieMode: !s.selfieMode,
      footCameraMode: !s.selfieMode ? 'third' : s.footCameraMode,
    }));
    const on = get().selfieMode;
    get().showToast(on ? 'เปิดโหมด Selfie / 2nd-Person!' : 'ปิดโหมด Selfie', on ? 'ถ่ายคู่รถ แฟน หรือตอนถือกิน-ดื่มได้เลย!' : '');
  },
  exportSaveJson: () => {
    try {
      const payload = {
        save: localStorage.getItem(SAVE_KEY),
        cooler: localStorage.getItem(COOLER_KEY),
        fridge: localStorage.getItem(FRIDGE_KEY),
        social: localStorage.getItem(SOCIAL_KEY),
        exportedAt: new Date().toISOString(),
      };
      return JSON.stringify(payload, null, 2);
    } catch {
      return '{}';
    }
  },
  importSaveJson: (raw) => {
    try {
      const data = JSON.parse(raw);
      if (data.save) localStorage.setItem(SAVE_KEY, data.save);
      if (data.cooler) localStorage.setItem(COOLER_KEY, data.cooler);
      if (data.fridge) localStorage.setItem(FRIDGE_KEY, data.fridge);
      if (data.social) localStorage.setItem(SOCIAL_KEY, data.social);
      window.location.reload();
      return true;
    } catch {
      get().showToast('ไฟล์เซฟไม่ถูกต้อง', 'ตรวจสอบว่าคัดลอก JSON มาครบทุกบรรทัด');
      return false;
    }
  },
  claimBusinessRevenue: () => {
    const s = get();
    if (s.ownedBusinesses.length === 0) {
      s.showToast('ยังไม่มีธุรกิจส่วนตัว', 'ซื้อหุ้นร้านกาแฟ/รีสอร์ท/อู่ก่อนเพื่อเก็บรายได้สด!');
      return;
    }
    const payout = s.ownedBusinesses.reduce((sum, id) => {
      const def = BUSINESS_CATALOG.find((b) => b.id === id);
      return sum + (def?.dailyIncome ?? 0);
    }, 0);
    const bonus = Math.max(120, Math.round(payout * 0.5));
    set({ money: s.money + bonus });
    persistProgress(get());
    s.showBanner('เก็บเงินลิ้นชักร้านค้า!', `+฿${bonus.toLocaleString()}`, `รายได้สดจากธุรกิจ ${s.ownedBusinesses.length} แห่ง`);
  },
  triggerRandomEvent: () => {
    const pool = [
      { id: 'bas_tow', caller: 'ไอ้บาส', role: 'เพื่อนซี้', color: '#2a6f97', title: 'รถกระบะเสียอยู่ตีนดอย!', desc: 'ช่วยขับมารับหน่อยได้ไหมเพื่อน (+฿650)', reward: 650 },
      { id: 'may_market', caller: 'พี่เมย์', role: 'สายชิลล์', color: '#d97706', title: 'ชวนเดินงานวัดคืนนี้!', desc: 'ไปปาลูกโป่งหาของอร่อยกินกัน (+฿400)', reward: 400 },
      { id: 'min_tea', caller: 'น้องมิน', role: 'แฟนสาว ♥', color: '#e11d74', title: 'ซื้อชาไทยเย็นมาฝาก!', desc: 'คิดถึงนะ ขับรถเหนื่อยไหม แวะมารับหน่อยสิ (+฿220)', reward: 220 },
      { id: 'durian_sale', caller: 'ลุงสมหมาย', role: 'ชาวสวน กม.0.4', color: '#ca8a04', title: 'โปรเด็ดทุเรียนหมอนทอง!', desc: 'ลดราคาสุดพิเศษ เหมาไปฝากแก๊งที่บ้าน (+฿320)', reward: 320 },
      { id: 'lost_tourist', caller: 'Alex', role: 'นักท่องเที่ยว', color: '#0284c7', title: 'ขอให้ช่วยนำทาง!', desc: 'พาไปสกายวอล์กกระจกใสผาเหนือหน่อย (+฿780)', reward: 780 },
      { id: 'touge_challenge', caller: 'ก๊อด ดอยผาสน', role: 'นักซิ่งเจ้าถิ่น', color: '#dc2626', title: 'ท้าประลองขึ้นเขายายเที่ยง!', desc: 'ซิ่งผ่านทุ่งกังหันลมชิงรางวัล (+฿1,200)', reward: 1200 },
      { id: 'onsen_voucher', caller: 'ออนเซ็นผาเหนือ', role: 'กม.4.2', color: '#0891b2', title: 'แจกคูปองแช่บ่อน้ำพุร้อน!', desc: 'แวะแช่น้ำพุร้อนธรรมชาติฟรี (+฿250)', reward: 250 },
    ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    set({ randomEvent: pick });
  },
  acceptRandomEvent: () => {
    const ev = get().randomEvent;
    if (!ev) return;
    set((s) => ({
      randomEvent: null,
      money: s.money + ev.reward,
      mood: Math.min(100, s.mood + 22),
      relationships: {
        ...s.relationships,
        min: Math.min(100, (s.relationships.min ?? 60) + 6),
        bas: Math.min(100, (s.relationships.bas ?? 55) + 6),
        may: Math.min(100, (s.relationships.may ?? 50) + 6),
      },
    }));
    persistProgress(get());
    get().showBanner('ร่วมอีเวนต์สำเร็จ!', `+฿${ev.reward}`, `${ev.title} · ความสัมพันธ์ทุกคนเพิ่ม!`);
  },
  dismissRandomEvent: () => set({ randomEvent: null }),
  hostBeachWedding: () => {
    const s = get();
    set({
      hasWeddingRing: true,
      mood: 100,
      relationships: { ...s.relationships, min: 100, bas: Math.min(100, (s.relationships.bas ?? 55) + 20), may: Math.min(100, (s.relationships.may ?? 50) + 20) },
      activeModal: 'wedding',
    });
    get().unlockAchievement('lover');
    persistProgress(get());
    get().showBanner('ฉลองงานแต่งริมหาดอ่าวใต้!', 'ต้น ♥ น้องมิน', 'ไอ้บาส พี่เมย์ และเพื่อนๆ มาร่วมยินดีครบแก๊ง!');
  },
  startTowMission: () => {
    const s = get();
    if (s.towMission?.active) {
      s.showToast('กำลังทำภารกิจลากรถเสียอยู่', `ลาก ${s.towMission.carLabel} กลับไปที่อู่ซ่อม/ปั๊ม`);
      return;
    }
    const spots = [
      { label: 'รถเก๋งเสีย กม.1.2 (เชิงเขา)', x: -8, z: 690, dx: -14, dz: 420, reward: 1450 },
      { label: 'รถตู้เสีย กม.1.6 (ใกล้ชายหาด)', x: 18, z: 1480, dx: 2, dz: 2720, reward: 1750 },
    ];
    const pick = s.playerZ < 1100 ? spots[0] : spots[1];
    set({
      towMission: {
        active: true,
        carLabel: pick.label,
        brokenX: pick.x,
        brokenZ: pick.z,
        hooked: false,
        dropX: pick.dx,
        dropZ: pick.dz,
        reward: pick.reward,
      },
      activeModal: 'none',
      navPin: { label: `ลากรถ: ${pick.label}`, x: pick.x, z: pick.z },
    });
    s.showBanner('รับงานรถยกฉุกเฉิน!', pick.label, `ขับไปเกี่ยวรถเสียแล้วลากกลับปั๊ม/อู่ · รางวัล +฿${pick.reward.toLocaleString()}`);
  },
  updateTowMission: (x, z) => {
    const s = get();
    const tm = s.towMission;
    if (!tm || !tm.active) return;
    if (!tm.hooked) {
      if (Math.hypot(x - tm.brokenX, z - tm.brokenZ) < 16) {
        set({
          towMission: { ...tm, hooked: true },
          navPin: { label: 'ส่งรถเสียที่ปั๊ม/อู่ซ่อม', x: tm.dropX, z: tm.dropZ },
        });
        s.showToast('เกี่ยวสลิงลากรถเสียแล้ว!', 'ค่อยๆ ขับลากกลับไปส่งที่ปั๊มน้ำมันตามหมุดนำทาง!');
      }
    } else if (Math.hypot(x - tm.dropX, z - tm.dropZ) < 26) {
      const bonus = s.festivalMode === 'songkran' ? 1.25 : 1.0;
      const pay = Math.round(tm.reward * bonus);
      set({ money: s.money + pay, towMission: null, navPin: null });
      get().addXp(180);
      get().unlockAchievement('first_job');
      persistProgress(get());
      get().showBanner('ลากรถเสียถึงอู่สำเร็จ!', `+฿${pay.toLocaleString()}`, `ขอบคุณบริการรถยก ทล.104 (+180 XP)`);
    }
  },
  adjustTaxiRating: (delta, reason) => {
    const s = get();
    if (!s.deliveryJob?.id.startsWith('taxi_')) return;
    const next = Math.max(1.0, Math.min(5.0, Number((s.taxiRating + delta).toFixed(1))));
    if (next !== s.taxiRating) {
      set({ taxiRating: next });
      if (reason && delta < 0) {
        s.showToast(`ผู้โดยสารบ่น: ${reason}`, `คะแนนแท็กซี่ลดเหลือ ${next.toFixed(1)}★`);
      }
    }
  },
  goOnDateWithMin: (spot) => {
    const s = get();
    const spots = {
      cafe: { name: 'จิบกาแฟดริป ดอยหมอก คาเฟ่', cost: 120, imp: 28, rel: 14, mood: 28, line: 'กาแฟกับวิวหมอกกับเธอ โรแมนติกที่สุดเลย!' },
      sunset: { name: 'ชมพระอาทิตย์ตก แหลมชมตะวัน', cost: 80, imp: 34, rel: 16, mood: 34, line: 'อยากหยุดเวลาตรงพระอาทิตย์ตกนี้ไว้กับเธอตลอดไปเลย' },
      steak: { name: 'ดินเนอร์สเต๊กสุดพิเศษที่บ้าน 2 ชั้น', cost: 190, imp: 38, rel: 18, mood: 38, line: 'กับข้าวฝีมือเธออร่อยกว่าร้านดังอีกนะ รักเธอมากเลย!' },
    };
    const info = spots[spot];
    if (s.money < info.cost) {
      s.showToast('เงินไม่พอพาแฟนไปเดต', `ต้องการ ฿${info.cost}`);
      return;
    }
    const festMult = s.festivalMode === 'loykrathong' ? 2 : 1;
    const nextImp = Math.min(100, s.dateImpression + info.imp * festMult);
    const nextRel = Math.min(100, (s.relationships.min ?? 60) + info.rel * festMult);
    const unlockRing = nextImp >= 100 && !s.hasWeddingRing;
    set({
      money: s.money - info.cost,
      dateImpression: nextImp,
      hasWeddingRing: s.hasWeddingRing || unlockRing,
      mood: Math.min(100, s.mood + info.mood),
      energy: Math.min(100, s.energy + 20),
      relationships: { ...s.relationships, min: nextRel },
      activeModal: 'none',
      timeHours: spot === 'sunset' ? 17.8 : s.timeHours,
    });
    get().unlockAchievement('soulmate');
    persistProgress(get());
    if (unlockRing) {
      get().showBanner('แหวนคู่ปลดล็อก! คู่แท้ ทล.104', 'ความประทับใจ 100%!', 'น้องมินยิ้มน้ำตาคลอ: "ขอบคุณที่ดูแลกันมาตลอดนะ!"');
    } else {
      s.showToast(`ออกเดต: ${info.name}`, `น้องมิน: "${info.line}" · ความประทับใจ ${nextImp}%`);
    }
  },
  removeAllParts: () => {
    set((s) => ({
      custom: {
        ...s.custom,
        liftKit: false,
        rooftopTent: false,
        sideAwning: false,
        spotlights: false,
        bullbar: false,
        turboBoost: false,
        engineTune: false,
        sportBrakes: false,
        sportTires: false,
        ecoTank: false,
        rearSpoiler: false,
        hoodScoop: false,
        dualExhaust: false,
        roofRack: false,
        sideSteps: false,
        snorkel: false,
        nitroKit: false,
        roofLightStyle: 'none',
        underglowStyle: 'off',
        decalId: 'none',
        windowStickerId: 'none',
      },
    }));
    persistProgress(get());
    get().showToast('ถอดของแต่งทั้งหมดออกแล้ว', 'ของแต่งที่ซื้อไว้ยังอยู่ครบ กดใส่คืนเมื่อไหร่ก็ได้ฟรี');
  },
  completeMission: (missionId) => {
    const s = get();
    if (s.completedMissions.includes(missionId)) return false;
    const m = TRIP_MISSIONS.find((x) => x.id === missionId);
    if (!m) return false;
    set({
      completedMissions: [...s.completedMissions, missionId],
      money: s.money + m.reward,
    });
    persistProgress(get());
    s.showToast(`สำเร็จภารกิจ: ${m.title}`, `รับรางวัล +฿${m.reward} เข้ากระเป๋า!`);
    return true;
  },
  grantBonus: (amount, title, sub) => {
    set((s) => ({ money: s.money + amount }));
    persistProgress(get());
    if (title) get().showToast(title, sub);
  },
  setCampPitched: (campPitched) => set({ campPitched }),
  addPhoto: (dataUrl, zone, timeText) => {
    const s = get();
    const photo: PolaroidPhoto = { id: ++photoCounter, dataUrl, zone, timeText };
    const nextPhotos = [photo, ...s.photos].slice(0, 16);
    set({ photos: nextPhotos });
    persistPhotos(nextPhotos);
    if (Math.abs(s.playerZ - 555) < 65) {
      s.completeMission('photo_temple');
    } else if (Math.abs(s.playerZ - 1560) < 75) {
      s.completeMission('photo_lighthouse');
    }
    return photo;
  },
  deletePhoto: (id) => {
    const nextPhotos = get().photos.filter((p) => p.id !== id);
    set({ photos: nextPhotos });
    persistPhotos(nextPhotos);
    get().showToast('ลบรูปออกจากอัลบั้มแล้ว');
  },
  cookMeal: (recipe) => {
    const s = get();
    const needId = recipe === 'bbq' ? 'bbq_set' : 'cup_noodle';
    const entry = s.inventory.find((e) => e.itemId === needId && e.qty > 0);
    if (!entry) {
      s.showToast('วัตถุดิบไม่พอ', 'แวะซื้อมินิมาร์ท ชานเมือง ก่อนนะ');
      return;
    }
    const nextInv = s.inventory
      .map((e) => (e.itemId === needId ? { ...e, qty: e.qty - 1 } : e))
      .filter((e) => e.qty > 0);

    if (recipe === 'bbq') {
      set({
        inventory: nextInv,
        hunger: Math.min(100, s.hunger + 65),
        energy: Math.min(100, s.energy + 20),
        activeModal: 'none',
      });
      s.showToast('ปิ้งย่างหน้ากองไฟหอมกรุ่น!', 'ความอิ่ม +65 · สดชื่น +20');
    } else {
      set({
        inventory: nextInv,
        hunger: Math.min(100, s.hunger + 38),
        thirst: Math.min(100, s.thirst + 12),
        energy: Math.min(100, s.energy + 12),
        activeModal: 'none',
      });
      s.showToast('ต้มบะหมี่ร้อนหน้ากองไฟแล้ว!', 'ความอิ่ม +38 · สดชื่น +12');
    }
    persistProgress(get());
  },
  grillMeat: (itemId, isPerfect, seasoned = false) => {
    const s = get();
    const rec = MEAT_RECIPES.find((r) => r.itemId === itemId);
    const entry = s.inventory.find((e) => e.itemId === itemId && e.qty > 0);
    if (!rec || !entry) {
      s.showToast('ไม่มีเนื้อชนิดนี้ในกระเป๋า', 'แวะซื้อได้ที่มินิมาร์ท หรือตลาดสดชาวบ้าน!');
      return;
    }
    const hasCharcoal = s.inventory.some((e) => e.itemId === 'charcoal_bag' && e.qty > 0);
    const nextInv = s.inventory
      .map((e) => (e.itemId === itemId ? { ...e, qty: e.qty - 1 } : e))
      .filter((e) => e.qty > 0);
    const energyBonus = (isPerfect ? 25 : 0) + (hasCharcoal ? 10 : 0) + (seasoned ? 12 : 0);
    const nightBonus = s.timeHours >= 17.5 || s.timeHours < 6.5 ? 150 : 0;
    const chefBonus = isPerfect ? 100 : 0;

    set({
      inventory: nextInv,
      hunger: Math.min(100, s.hunger + rec.hunger),
      energy: Math.min(100, s.energy + rec.energy + energyBonus),
      money: s.money + nightBonus + chefBonus,
      activeModal: 'none',
    });
    if (isPerfect) get().addXp(75);
    get().advanceStoryChapter(3);
    const done = get().completeMission('camp_grill');
    persistProgress(get());
    if (isPerfect) {
      get().showBanner(
        'เชฟปิ้งย่างระดับเทพ!',
        `${rec.label} สุกหอมทั้ง 2 ด้าน!`,
        `อิ่ม +${rec.hunger} · สดชื่น +${rec.energy + energyBonus} · โบนัส +฿${chefBonus + nightBonus}`
      );
    } else if (!done) {
      const sub =
        `อิ่ม +${rec.hunger} · สดชื่น +${rec.energy + energyBonus}` +
        (seasoned ? ' (ปรุงรสหอม!)' : '') +
        (nightBonus > 0 ? ` · แคมป์ยามค่ำ +฿${nightBonus}` : '');
      s.showToast(`${rec.label} — หอมกลิ่นควันถ่าน!`, sub);
    }
  },
  setDashboardOrnament: (dashboardOrnament) => {
    set({ dashboardOrnament });
    persistProgress(get());
  },
  toggleCinematicHud: () => {
    set((s) => ({ cinematicHud: !s.cinematicHud }));
  },
  advanceStoryChapter: (targetChapter) => {
    const s = get();
    if (s.storyChapter >= targetChapter) return;
    if (targetChapter === 4) {
      set({ storyChapter: 4, money: s.money + 3000 });
      persistProgress(get());
      get().showBanner(
        'จบการเดินทาง · ตำนานทางไกล!',
        'จดหมายจากคุณตาที่อ่าวใต้สำเร็จ +฿3,000',
        'ปลดล็อกโหมดเดินทางอิสระเต็มรูปแบบ ขอบคุณที่ร่วมเดินทางครับ!'
      );
      return;
    }
    set({ storyChapter: targetChapter });
    persistProgress(get());
    const ch = STORY_CHAPTERS[targetChapter];
    if (ch) {
      get().showBanner(ch.title, 'เข้าสู่บทใหม่ของการเดินทาง!', ch.goal);
    }
  },
  keepFishForCamp: () => {
    const s = get();
    const nextInv = s.inventory.map((e) => ({ ...e }));
    const existing = nextInv.find((e) => e.itemId === 'fresh_fish');
    if (existing) existing.qty += 1;
    else nextInv.push({ itemId: 'fresh_fish', qty: 1 });
    set({ inventory: nextInv });
    persistProgress(get());
    s.showToast('เก็บปลากะพงสดใส่ถังน้ำแข็งแล้ว!', 'กด [B] กางเต็นท์เพื่อนำไปย่างเกลือหน้ากองไฟได้เลย!');
  },
  setTimeOfDay: (hours) => {
    set({ timeHours: hours });
    const lbl =
      hours < 9 ? 'ยามเช้า 06:30 น.' : hours < 15 ? 'กลางวันแดดใส 12:00 น.' : hours < 19 ? 'แสงทองยามเย็น 17:45 น.' : 'ค่ำคืนชมดาว 21:00 น.';
    get().showToast(`เปลี่ยนบรรยากาศเป็น ${lbl}`, 'ลองถ่ายรูป [P] หรือตั้งแคมป์ชมดาวได้เลย!');
  },
  sleepRest: (placeLabel) => {
    set({
      energy: 100,
      timeHours: 6.5, // wake up fresh at 06:30 sunrise!
      activeModal: 'none',
    });
    get().showToast(`นอนพักผ่อนที่ ${placeLabel} เต็มอิ่ม`, 'ตื่นเช้าสดชื่น 100% · เวลา 06:30 น.');
    persistProgress(get());
  },
  openModal: (activeModal) => set({ activeModal, activeDialogue: null }),
  closeModal: () => set({ activeModal: 'none' }),
  updateSettings: (patch) =>
    set((s) => {
      const next = { ...s.settings, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return { settings: next };
    }),
  resetSave: () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // ignore
    }
    window.location.reload();
  },
  setNavPin: (navPin) => set({ navPin }),
  setDialogue: (activeDialogue) => set({ activeDialogue }),
  setCrash: (activeCrash) => set({ activeCrash }),
  settleCrash: () => {
    const s = get();
    if (!s.activeCrash) return;
    const cost = s.activeCrash.cost;
    const paid = Math.min(s.money, cost);
    set({ money: s.money - paid, activeCrash: null });
    persistProgress(get());
    s.showToast('จ่ายค่าเสียหายและขอโทษเรียบร้อย', `ชำระ ฿${paid} · ต่างคนต่างแยกย้าย`);
  },
  startDeliveryJob: () => {
    get().startCareerJob('parcel');
  },
  startCareerJob: (kind) => {
    const s = get();
    if (s.deliveryJob) {
      s.showToast(`กำลังทำงาน "${s.deliveryJob.parcelName}"`, `มุ่งหน้าไปที่ ${s.deliveryJob.destLabel} (+฿${s.deliveryJob.reward})`);
      return;
    }
    const pools: Record<DrivingJobKind, Array<Omit<ActiveDeliveryJob, 'integrity' | 'timeLeftSec'>>> = {
      parcel: [
        { id: 'job_temple', parcelName: 'ส่งพัสดุ: สังฆทานและดอกไม้', destLabel: 'วัดผาสนธรรมาราม', destX: 50, destZ: 555, reward: 420 },
        { id: 'job_mountain', parcelName: 'ส่งพัสดุ: เมล็ดกาแฟดริปยอดดอย', destLabel: 'ดอยหมอก คาเฟ่', destX: -2, destZ: 930, reward: 580 },
        { id: 'job_durian', parcelName: 'ส่งพัสดุ: ทุเรียนหมอนทองด่วน', destLabel: 'แหลมประภาคาร หาดทางไกล', destX: 48, destZ: 1560, reward: 820 },
        { id: 'job_seafood', parcelName: 'ส่งพัสดุ: ลังซีฟู้ดสด', destLabel: 'หมู่บ้านชาวประมง สะพานปลา', destX: 45, destZ: 2280, reward: 950 },
      ],
      taxi: [
        { id: 'taxi_rice', parcelName: 'แท็กซี่: รับส่งคุณยายไปหมู่บ้านทุ่งนา', destLabel: 'หมู่บ้านทุ่งนา', destX: -28, destZ: 340, reward: 390 },
        { id: 'taxi_temple', parcelName: 'แท็กซี่: พานักท่องเที่ยวไหว้พระวัดผาสน', destLabel: 'วัดผาสนธรรมาราม', destX: 50, destZ: 555, reward: 520 },
        { id: 'taxi_cafe', parcelName: 'แท็กซี่: รับส่งคู่รักขึ้นดอยหมอก คาเฟ่', destLabel: 'ดอยหมอก คาเฟ่', destX: -2, destZ: 930, reward: 690 },
        { id: 'taxi_sunset', parcelName: 'แท็กซี่ VIP: พาชมพระอาทิตย์ตกอ่าวใต้', destLabel: 'แหลมชมตะวัน อ่าวใต้', destX: 16, destZ: 3150, reward: 1380 },
      ],
      food_rider: [
        { id: 'food_market', parcelName: 'เดลิเวอรี่ด่วน: ข้าวกล่อง & กาแฟเย็น', destLabel: 'ตลาดสดชาวบ้าน กม.2', destX: 25, destZ: 275, reward: 310 },
        { id: 'food_gas', parcelName: 'เดลิเวอรี่ด่วน: ส้มตำไก่ย่างร้อนๆ', destLabel: 'ปั๊มน้ำมันชุมชน #1', destX: -14, destZ: 420, reward: 410 },
        { id: 'food_pier', parcelName: 'เดลิเวอรี่ด่วน: ชาไทยเย็น & ขนมไทย', destLabel: 'ท่าเรือไม้ประมง', destX: 24, destZ: 1450, reward: 680 },
      ],
      freight: [
        { id: 'freight_cabin', parcelName: 'ขนส่งวัสดุก่อสร้างขึ้นดอยผาสน', destLabel: 'จุดชมวิวผาสน', destX: -18, destZ: 870, reward: 880 },
        { id: 'freight_rescue', parcelName: 'ขนส่งอะไหล่เครื่องยนต์อ่าวใต้', destLabel: 'ปั๊มชายทะเล อ่าวใต้ #3', destX: 2, destZ: 2720, reward: 1280 },
        { id: 'freight_bay', parcelName: 'ขนส่งเฟอร์นิเจอร์รีสอร์ทอ่าวใต้', destLabel: 'แหลมชมตะวัน อ่าวใต้', destX: 16, destZ: 3150, reward: 1550 },
      ],
    };
    const list = pools[kind];
    const base = list[Math.floor(Math.random() * list.length)];
    const dist = Math.hypot(base.destX - s.playerX, base.destZ - s.playerZ);
    const timeSec = Math.max(80, Math.round(dist / 13) + 50);
    const pick: ActiveDeliveryJob = { ...base, integrity: 100, timeLeftSec: timeSec };
    set({
      deliveryJob: pick,
      taxiRating: kind === 'taxi' ? 5.0 : s.taxiRating,
      activeModal: 'none',
      navPin: { label: `งาน: ${pick.destLabel}`, x: pick.destX, z: pick.destZ },
    });
    s.showToast(`เริ่มงาน: ${pick.parcelName}`, `ส่งให้ทันใน ${timeSec} วิ. เพื่อรับ Rank S (+40% โบนัส)!`);
  },
  buyHomeUpgrade: (id) => {
    const s = get();
    const def = HOME_UPGRADE_CATALOG.find((u) => u.id === id);
    if (!def) return false;
    if (s.homeUpgrades[id]) {
      s.showToast(`ติดตั้ง "${def.name}" ในบ้านแล้ว`);
      return false;
    }
    if (s.money < def.price) {
      s.showToast('เงินไม่พออัปเกรดบ้าน', `ต้องการ ฿${def.price.toLocaleString()} — ลองขับรถรับงานหาเงินก่อนนะ!`);
      return false;
    }
    set({
      money: s.money - def.price,
      homeUpgrades: { ...s.homeUpgrades, [id]: true },
      mood: Math.min(100, s.mood + 22),
    });
    const upCount = Object.values(get().homeUpgrades).filter(Boolean).length;
    if (upCount >= 3) get().unlockAchievement('home_owner');
    get().addXp(120);
    persistProgress(get());
    get().showBanner('อัปเกรดบ้านสำเร็จ!', def.name, `${def.floor} · ${def.buff}`);
    return true;
  },
  cookHomeMeal: (recipeId, packToBag) => {
    const s = get();
    const rec = HOME_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    if (s.money < rec.cost) {
      s.showToast('เงินซื้อวัตถุดิบไม่พอ', `ต้องการ ฿${rec.cost}`);
      return false;
    }
    const proMult = s.homeUpgrades.kitchenPro ? 1.25 : 1.0;
    if (packToBag) {
      const nextInv = s.inventory.map((e) => ({ ...e }));
      const ex = nextInv.find((e) => e.itemId === rec.packItemId);
      if (ex) ex.qty += 1;
      else nextInv.push({ itemId: rec.packItemId, qty: 1 });
      set({
        money: s.money - rec.cost,
        inventory: nextInv,
        mood: Math.min(100, s.mood + 10),
        activeModal: 'none',
      });
      persistProgress(get());
      s.showToast(`ทำ "${rec.name}" ห่อใส่กล่องแล้ว!`, 'เก็บเข้ากระเป๋า [I] พกไปกินระหว่างขับรถทำงานได้เลย');
      return true;
    }
    set({
      money: s.money - rec.cost,
      hunger: Math.min(100, s.hunger + Math.round(rec.hunger * proMult)),
      thirst: Math.min(100, s.thirst + rec.thirst),
      energy: Math.min(100, s.energy + Math.round(rec.energy * proMult)),
      mood: Math.min(100, s.mood + rec.mood),
      activeModal: 'none',
    });
    get().addXp(25);
    get().unlockAchievement('iron_chef');
    persistProgress(get());
    emitConsume3D(rec.packItemId || rec.name, rec.name);
    s.showToast(
      `ทำ "${rec.name}" กินอิ่มอร่อยที่บ้าน!`,
      `ความอิ่ม +${Math.round(rec.hunger * proMult)}% · อารมณ์ +${rec.mood}%`
    );
    return true;
  },
  takeHomeShower: () => {
    const s = get();
    const hasSpa = s.homeUpgrades.rainShower;
    const eGain = hasSpa ? 35 : 22;
    const mGain = hasSpa ? 30 : 18;
    set({
      hygiene: 100,
      energy: Math.min(100, s.energy + eGain),
      mood: Math.min(100, s.mood + mGain),
      activeModal: 'none',
      lifeActivity: {
        kind: 'shower',
        title: hasSpa ? 'อาบน้ำอุ่นเรนชาวเวอร์ผ่อนคลาย...' : 'กำลังอาบน้ำชำระร่างกาย...',
        sub: `ความสะอาด 100% · พลังงาน +${eGain}% · อารมณ์ดี +${mGain}%`,
        withPartner: false,
      },
    });
    persistProgress(get());
    window.setTimeout(() => {
      if (get().lifeActivity?.kind === 'shower') {
        set({ lifeActivity: null });
        get().showToast('อาบน้ำสดชื่นตัวหอมแล้ว!', `ความสะอาด 100% · อารมณ์ +${mGain}%`);
      }
    }, 2400);
  },
  chillOnHomeSofa: (withPartner) => {
    const s = get();
    const hasSofa = s.homeUpgrades.sofaLounge;
    const hasTv = s.homeUpgrades.smartTv;
    const mGain = (hasSofa ? 35 : 20) + (hasTv ? 25 : 0) + (withPartner ? 15 : 0);
    const eGain = (hasSofa ? 24 : 14) + (hasTv ? 8 : 0);
    const relGain = withPartner ? (hasTv ? 12 : 8) : 0;
    const nextRel = { ...s.relationships };
    if (withPartner) {
      nextRel.min = Math.min(100, (nextRel.min ?? 60) + relGain);
    }
    set({
      energy: Math.min(100, s.energy + eGain),
      mood: Math.min(100, s.mood + mGain),
      relationships: nextRel,
      timeHours: (s.timeHours + 0.75) % 24,
      activeModal: 'none',
      lifeActivity: {
        kind: 'sofa',
        title: withPartner
          ? hasTv
            ? 'นั่งดูหนังกับน้องมินบนโซฟา...'
            : 'นั่งพักคุยเล่นกับน้องมินบนโซฟา...'
          : hasTv
            ? 'ดูซีรีส์เรื่องโปรดบนโซฟา...'
            : 'เอนหลังพักผ่อนบนโซฟา...',
        sub: withPartner
          ? `อารมณ์ดี +${Math.min(100, mGain)}% · ความสัมพันธ์น้องมิน +${relGain} ♥`
          : `พลังงาน +${eGain}% · อารมณ์ดี +${Math.min(100, mGain)}%`,
        withPartner,
      },
    });
    persistProgress(get());
    window.setTimeout(() => {
      if (get().lifeActivity?.kind === 'sofa') {
        set({ lifeActivity: null });
        get().showToast(
          withPartner ? 'ใช้เวลาอบอุ่นบนโซฟากับน้องมิน' : 'พักผ่อนบนโซฟาหายเหนื่อยแล้ว',
          withPartner ? `ความสัมพันธ์น้องมิน ${get().relationships.min ?? 60}/100` : 'พร้อมลุยงานต่อ!'
        );
      }
    }, 2700);
  },
  sleepAtHomeBed: (withPartner) => {
    const s = get();
    const hasDouble = s.homeUpgrades.doubleBed;
    const mGain = hasDouble ? 50 : 28;
    const relGain = withPartner ? (hasDouble ? 16 : 10) : 0;
    const morningBonus = hasDouble ? 150 : 0;
    const nextDay = s.dayCount + 1;
    // Passive Business Income minus small Daily Utility Bill!
    const passiveGain = s.ownedBusinesses.reduce((sum, bid) => {
      const b = BUSINESS_CATALOG.find((x) => x.id === bid);
      return sum + (b ? b.dailyIncome : 0);
    }, 0);
    // Daily Bank Savings Interest (+5%!) + Auto Daily Thai Lottery Draw!
    const bankInterest = Math.round(s.bankBalance * 0.05);
    const winningNum = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    let lotteryWin = 0;
    for (const tk of s.lotteryTickets) {
      if (tk === winningNum) lotteryWin += 10000;
      else if (tk.endsWith(winningNum[1])) lotteryWin += 250;
    }
    const utilityBill = 120;
    const netDaily = morningBonus + passiveGain + lotteryWin - utilityBill;
    const autoFest: FestivalMode =
      nextDay % 7 === 0
        ? 'songkran'
        : nextDay % 7 === 3
          ? 'loykrathong'
          : nextDay % 7 === 5 || nextDay % 7 === 6
            ? 'nightmarket'
            : 'normal';
    const nextRel = { ...s.relationships };
    if (withPartner) {
      nextRel.min = Math.min(100, (nextRel.min ?? 60) + relGain);
    }
    set({
      dayCount: nextDay,
      timeHours: 6.5,
      energy: 100,
      alcoholLevel: 0,
      mood: Math.min(100, s.mood + mGain),
      money: Math.max(0, s.money + netDaily),
      bankBalance: s.bankBalance + bankInterest,
      lotteryTickets: [],
      lastLotteryDraw: s.lotteryTickets.length > 0 ? { winningNumber: winningNum, wonAmount: lotteryWin, day: nextDay } : s.lastLotteryDraw,
      festivalMode: autoFest,
      relationships: nextRel,
      activeModal: 'none',
      lifeActivity: {
        kind: 'sleep',
        title: withPartner
          ? hasDouble
            ? 'นอนกอดพักผ่อนบนเตียงคู่กับน้องมิน...'
            : 'นอนพักผ่อนข้างๆ น้องมิน...'
          : hasDouble
            ? 'หลับสบายเต็มตื่นบนเตียงคู่คิงไซส์...'
            : 'เข้านอนพักผ่อนบนชั้น 2...',
        sub: `วันที่ ${nextDay} (${FESTIVAL_INFO[autoFest].name}) · หวยออก ${winningNum}${lotteryWin > 0 ? ` ถูกรางวัล +฿${lotteryWin.toLocaleString()}!!` : ''} · ดอกเบี้ย +฿${bankInterest}`,
        withPartner,
      },
    });
    if ((nextRel.min ?? 0) >= 90) get().unlockAchievement('soulmate');
    persistProgress(get());
    window.setTimeout(() => {
      if (get().lifeActivity?.kind === 'sleep') {
        set({ lifeActivity: null });
        get().showToast(
          `อรุณสวัสดิ์ วันที่ ${nextDay}! (${FESTIVAL_INFO[autoFest].name})`,
          `รายได้ธุรกิจ +฿${passiveGain} · ค่าน้ำไฟ -฿${utilityBill}${morningBonus > 0 ? ` · โบนัสเตียงคู่ +฿${morningBonus}` : ''}`
        );
      }
    }, 3000);
  },
  clearLifeActivity: () => set({ lifeActivity: null }),
  interactWithNpc: (npcId, npcName, action) => {
    const s = get();
    const cur = s.relationships[npcId] ?? 20;
    let delta = 6;
    let moodGain = 8;
    let reply = '';
    let nextInv = s.inventory;

    if (action === 'chat') {
      delta = 7;
      moodGain = 9;
      const lines = [
        `วันนี้ขับรถทำงานเหนื่อยไหม? อากาศแถวทางหลวง 104 กำลังดีเลยนะ`,
        `ช่วงนี้บ้านของนายดูน่าอยู่ขึ้นเยอะเลย ถ้ามีเวลาว่างแวะมาคุยกันบ่อยๆ นะ`,
        `ขอบคุณที่แวะมาทักทายนะ คุยกับนายทีไรอารมณ์ดีขึ้นทุกทีเลย`,
      ];
      reply = lines[Math.floor(Math.random() * lines.length)];
    } else if (action === 'compliment') {
      delta = 11;
      moodGain = 14;
      const lines = [
        `แหม พูดจาดีแบบนี้เอาใจไปเลย! ขอให้งานวันนี้ได้ลูกค้าทิปหนักๆ นะ`,
        `ฮ่าๆ ชมกันแบบนี้เขินเลยนะเนี่ย นายนี่เป็นคนอัธยาศัยดีจริงๆ`,
        `โอ๊ย ขอบคุณมากเลย ฟังแล้วมีกำลังใจทำงานทั้งวันเลย!`,
      ];
      reply = lines[Math.floor(Math.random() * lines.length)];
    } else {
      // Gift an edible/drink item from inventory!
      const giftable = s.inventory.find((e) => {
        if (e.qty <= 0) return false;
        const d = SHOP_CATALOG.find((x) => x.id === e.itemId) ?? MARKET_CATALOG.find((x) => x.id === e.itemId);
        return d && (d.category === 'food' || d.category === 'drink');
      });
      if (!giftable) {
        s.showToast('ไม่มีของกิน/เครื่องดื่มในกระเป๋าสำหรับให้ของฝาก', 'แวะซื้อมินิมาร์ท หรือทำข้าวกล่องในครัวบ้านก่อนนะ');
        return { reply: 'แค่แวะมาคุยกันก็ดีใจแล้ว ไม่ต้องลำบากหาของฝากหรอกนะ!', delta: 2, newScore: Math.min(100, cur + 2) };
      }
      const def = SHOP_CATALOG.find((x) => x.id === giftable.itemId) ?? MARKET_CATALOG.find((x) => x.id === giftable.itemId);
      nextInv = s.inventory
        .map((e) => (e.itemId === giftable.itemId ? { ...e, qty: e.qty - 1 } : e))
        .filter((e) => e.qty > 0);
      delta = 18;
      moodGain = 18;
      reply = `หูย ซื้อ "${def?.name ?? 'ของฝาก'}" มาให้ด้วยเหรอ?! ขอบคุณมากเลยนะ ซึ้งใจสุดๆ!`;
    }

    const newScore = Math.min(100, cur + delta);
    set({
      inventory: nextInv,
      mood: Math.min(100, s.mood + moodGain),
      relationships: { ...s.relationships, [npcId]: newScore },
    });
    get().addXp(action === 'gift' ? 35 : 18);
    persistProgress(get());
    s.showToast(`${npcName}: ความสัมพันธ์ +${delta} (${newScore}/100)`, `อารมณ์ดี +${moodGain}%`);
    return { reply, delta, newScore };
  },
  getRelationship: (npcId) => get().relationships[npcId] ?? 20,
  adjustMood: (delta) => set((s) => ({ mood: Math.max(0, Math.min(100, s.mood + delta)) })),
  startContrabandJob: () => {
    const s = get();
    if (s.deliveryJob) {
      s.showToast(`กำลังส่ง "${s.deliveryJob.parcelName}"`, `ไปที่ ${s.deliveryJob.destLabel} ก่อนนะ!`);
      return;
    }
    const routes: Array<Omit<ActiveDeliveryJob, 'integrity' | 'timeLeftSec'>> = [
      {
        id: 'smuggle_flour_market',
        parcelName: 'กระสอบแป้งสาลีไม่เสียภาษี (50 กก.)',
        destLabel: 'ตลาดนัดกลางคืนทางไกล',
        destX: -14,
        destZ: 1780,
        reward: 1950,
        isContraband: true,
      },
      {
        id: 'smuggle_flour_bay',
        parcelName: 'กระสอบแป้งสาลีไม่เสียภาษี (ล็อตใหญ่!)',
        destLabel: 'ท่าเรือประมงอ่าวใต้',
        destX: 20,
        destZ: 3150,
        reward: 2400,
        isContraband: true,
      },
    ];
    const pickBase = s.playerZ < 1300 ? routes[0] : routes[1];
    const dist = Math.hypot(pickBase.destX - s.playerX, pickBase.destZ - s.playerZ);
    const timeSec = Math.max(110, Math.round(dist / 13) + 65);
    const job: ActiveDeliveryJob = { ...pickBase, integrity: 100, timeLeftSec: timeSec };
    set({
      deliveryJob: job,
      navPin: { label: `ลับ: ${job.destLabel}`, x: job.destX, z: job.destZ },
    });
    s.showBanner(
      'งานลับ · แป้งสาลีไม่เสียภาษี!',
      `รางวัล +฿${job.reward.toLocaleString()}`,
      'ห้ามจอดให้ด่านตำรวจตรวจ! ถ้าโดนตรวจจะถูกยึดของและไล่ล่าทันที!'
    );
  },
  confiscateContrabandJob: () => {
    const s = get();
    if (!s.deliveryJob?.isContraband) return;
    set({ deliveryJob: null, navPin: null });
    s.showBanner(
      'ภารกิจล้มเหลว! โดนยึดของกลาง!',
      'ตำรวจยึดแป้งสาลีไม่เสียภาษีแล้ว!',
      'เจ้าหน้าที่ตรวจเจอของท้ายรถ! รีบเหยียบคันเร่งหนีตำรวจเดี๋ยวนี้!!'
    );
  },
  damageDeliveryCargo: (amount) => {
    const s = get();
    if (!s.deliveryJob) return;
    const nextInt = Math.max(15, s.deliveryJob.integrity - amount);
    set({ deliveryJob: { ...s.deliveryJob, integrity: nextInt } });
  },
  tickDeliveryTimer: (dt) => {
    const s = get();
    if (!s.deliveryJob || s.activeModal !== 'none') return;
    const nextT = Math.max(0, s.deliveryJob.timeLeftSec - dt);
    if (Math.floor(nextT) !== Math.floor(s.deliveryJob.timeLeftSec) || nextT === 0) {
      set({ deliveryJob: { ...s.deliveryJob, timeLeftSec: nextT } });
    }
  },
  completeDeliveryIfAtDest: (x, z) => {
    const s = get();
    if (!s.deliveryJob) return false;
    const d = Math.hypot(x - s.deliveryJob.destX, z - s.deliveryJob.destZ);
    if (d < 24) {
      const j = s.deliveryJob;
      const isTaxi = j.id.startsWith('taxi_');
      const isRankS = j.integrity >= 90 && j.timeLeftSec > 10;
      const isRankA = j.integrity >= 65 && j.timeLeftSec > 0;
      const rank = isRankS ? 'RANK S' : isRankA ? 'RANK A' : 'RANK B';
      const mult = isRankS ? 1.4 : isRankA ? 1.15 : 1.0;
      const festMult = s.festivalMode === 'songkran' ? 1.25 : 1.0;
      const tipBonus = isTaxi ? Math.round((s.taxiRating >= 4.7 ? 0.35 : s.taxiRating >= 4.0 ? 0.15 : 0) * j.reward) : 0;
      const totalPay = Math.round(j.reward * mult * festMult) + tipBonus;
      set({
        money: s.money + totalPay,
        deliveryJob: null,
        navPin: null,
        taxiRating: 5.0,
      });
      get().unlockAchievement('first_job');
      if (isTaxi && s.taxiRating >= 4.8) get().unlockAchievement('five_star');
      get().addXp(isRankS ? 160 : isRankA ? 110 : 75);
      persistProgress(get());
      get().showBanner(
        isTaxi ? `แท็กซี่ ${s.taxiRating.toFixed(1)}★ · ถึงที่หมาย!` : `${rank} · ส่งงานสำเร็จ!`,
        `+฿${totalPay.toLocaleString()}${tipBonus > 0 ? ` (รวมทิป +฿${tipBonus})` : ''}`,
        `${j.parcelName} · สภาพ ${j.integrity}%${s.festivalMode === 'songkran' ? ' · โบนัสสงกรานต์ +25%' : ''}`
      );
      return true;
    }
    return false;
  },
  claimFishingCatch: (perfect) => {
    const s = get();
    const pool: Array<{ name: string; baseKg: number; val: number; rarity: FishRecord['rarity'] }> = perfect
      ? [
          { name: 'ปลามังกรทองอ่าวไทย', baseKg: 8.6, val: 540, rarity: 'ตำนาน!' },
          { name: 'ปลาเก๋ายักษ์ทะเลลึก', baseKg: 5.4, val: 360, rarity: 'หายาก' },
          { name: 'ปลากะพงขาวจัมโบ้', baseKg: 4.2, val: 280, rarity: 'หายาก' },
          { name: 'ปูม้าทองเนื้อแน่น', baseKg: 1.9, val: 240, rarity: 'หายาก' },
        ]
      : [
          { name: 'ปลากะพงขาวสด', baseKg: 2.3, val: 160, rarity: 'ธรรมดา' },
          { name: 'หมึกกระดองทะเล', baseKg: 1.6, val: 140, rarity: 'ธรรมดา' },
          { name: 'ปลาทูอ่าวไทยตัวโต', baseKg: 0.9, val: 95, rarity: 'ธรรมดา' },
        ];
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const kg = Number((pick.baseKg * (0.85 + Math.random() * 0.45)).toFixed(1));
    const isNewRecord = !s.bestFishRecord || kg > s.bestFishRecord.kg;
    set({
      money: s.money + pick.val,
      fishCaughtCount: s.fishCaughtCount + 1,
      energy: Math.max(0, s.energy - 3),
      bestFishRecord: isNewRecord ? { name: pick.name, kg, rarity: pick.rarity } : s.bestFishRecord,
    });
    get().addXp(perfect ? 95 : 45);
    get().completeMission('catch_fish');
    persistProgress(get());
    if (pick.rarity === 'ตำนาน!' || isNewRecord) {
      get().showBanner(
        isNewRecord ? 'สถิติใหม่! NEW RECORD' : 'จับปลาระดับตำนาน!',
        `${pick.name} (${kg} กก.)`,
        `ขายได้ +฿${pick.val} · ระดับความหายาก: ${pick.rarity}`
      );
    }
    return { name: pick.name, kg, val: pick.val, rarity: pick.rarity };
  },
  collectScenicStar: (starId, label) => {
    const s = get();
    if (s.collectedStars.includes(starId)) return false;
    const nextStars = [...s.collectedStars, starId];
    set({
      collectedStars: nextStars,
      money: s.money + 200,
    });
    get().addXp(80);
    persistProgress(get());
    get().showBanner(
      `UNSEEN THAILAND ★ ${nextStars.length}/15`,
      label,
      'รับรางวัลนักสำรวจ +฿200 และ +80 XP!'
    );
    return true;
  },
  addXp: (amount) => {
    const s = get();
    let xp = s.xp + amount;
    let level = s.level;
    let leveledUp = false;
    while (xp >= level * 250) {
      xp -= level * 250;
      level++;
      leveledUp = true;
    }
    set({ xp, level, money: leveledUp ? get().money + 500 : get().money });
    if (leveledUp) {
      const titles = [
        'มือใหม่หัดขับ',
        'นักเที่ยววันหยุด',
        'สิงห์ทางหลวง 104',
        'เซียนแคมป์ปิ้ง',
        'ราชาถนนเมืองไทย',
      ];
      const rankTitle = titles[Math.min(titles.length - 1, Math.floor((level - 1) / 2))];
      get().showBanner(
        `LEVEL UP! เลเวล ${level}`,
        rankTitle,
        'รับโบนัสเลื่อนระดับ +฿500 เข้ากระเป๋า!'
      );
    }
  },
  showBanner: (tag, title, sub) => {
    const id = ++toastCounter;
    set({ banner: { id, tag, title, sub } });
    window.setTimeout(() => {
      if (get().banner?.id === id) {
        set({ banner: null });
      }
    }, 3800);
  },
  goFishing: () => {
    const s = get();
    const catches = [
      { name: 'ปลากะพงขาวตัวโต', val: 180 },
      { name: 'ปลาเก๋าทะเล', val: 260 },
      { name: 'ปูม้าสดเป็น ๆ', val: 200 },
      { name: 'หมึกกระดองยักษ์', val: 150 },
      { name: 'รองเท้าบูทเก่า (ฮา ๆ)', val: 0 },
    ];
    const pick = catches[Math.floor(Math.random() * catches.length)];
    if (pick.val > 0) {
      set({ money: s.money + pick.val, fishCaughtCount: s.fishCaughtCount + 1, energy: Math.max(0, s.energy - 4) });
      persistProgress(get());
      s.showToast(`ตกได้ "${pick.name}"!`, `ขายให้ชาวบ้านที่ท่าเรือได้ +฿${pick.val}`);
      s.completeMission('catch_fish');
    } else {
      set({ energy: Math.max(0, s.energy - 3) });
      s.showToast(`ตกได้ ${pick.name}`, 'ลองเหวี่ยงเบ็ดใหม่อีกรอบนะ!');
    }
  },
  drawFortuneStick: () => {
    const s = get();
    const fortunes = [
      'ใบที่ 7 (ดีมาก) — การเดินทางราบรื่น พบมิตรดีตลอดสาย มีโชคลาภจากทางไกล',
      'ใบที่ 14 (มงคล) — ขับขี่ปลอดภัย แคล้วคลาดทั้งขึ้นเขาลงห้วย สมหวังทุกประการ',
      'ใบที่ 21 (ดีเยี่ยม) — ฟ้าเปิดแดดอุ่น ถ่ายรูปสวยทุกโค้ง ลองแวะตลาดสดจะเจอของอร่อย',
      'ใบที่ 3 (เตือนสติ) — อย่าขับเร็วเกินโค้งเขา ใจเย็น ๆ แล้วจะได้เจอวิวทะเลสวยจับใจ',
    ];
    const f = fortunes[Math.floor(Math.random() * fortunes.length)];
    s.setDialogue({ name: 'เซียมซี วัดผาสนธรรมาราม', role: 'เสี่ยงทายประจำวัน', text: f });
  },
  drinkCafeCoffee: () => {
    const s = get();
    if (s.money < 45) {
      s.showToast('เงินไม่พอซื้อกาแฟ', 'ต้องการ ฿45 สำหรับกาแฟดริปแก้วร้อน');
      return;
    }
    set({
      money: s.money - 45,
      energy: Math.min(100, s.energy + 55),
      thirst: Math.min(100, s.thirst + 35),
    });
    const done = get().completeMission('drink_coffee');
    persistProgress(get());
    emitConsume3D('coffee', 'กาแฟดริป ดอยหมอก');
    if (!done) {
      s.showToast('กาแฟดริปหอมกรุ่น (฿45)', 'พลังงาน +55% · ความสดชื่น +35% หายง่วงทันที!');
    }
  },
  releaseSkyLantern: () => {
    const s = get();
    if (s.money < 50) {
      s.showToast('เงินไม่พอปล่อยโคมลอย', 'ต้องการ ฿50 ร่วมทำบุญโคมลอยขอพร');
      return;
    }
    const blessing = [120, 180, 220, 320][Math.floor(Math.random() * 4)];
    set({
      money: s.money - 50 + blessing,
      energy: Math.min(100, s.energy + 12),
      skyLanternPulse: s.skyLanternPulse + 1,
    });
    persistProgress(get());
    s.showToast('ปล่อยโคมลอยสีทองขึ้นฟ้าแล้ว!', `ขอพรสำเร็จ · ได้รับโชคลาภ +฿${blessing}`);
  },
  beachcombTreasure: () => {
    const s = get();
    const finds = [
      { name: 'หอยสังข์ทองหายาก!', val: 420 },
      { name: 'หินแก้วทะเลสีมรกต', val: 190 },
      { name: 'เปลือกหอยมุกสีชมพู', val: 140 },
      { name: 'ปะการังขาวรูปดาว', val: 85 },
    ];
    const pick = finds[Math.floor(Math.random() * finds.length)];
    set({
      money: s.money + pick.val,
      energy: Math.max(0, s.energy - 3),
    });
    const done = get().completeMission('beachcomb');
    persistProgress(get());
    if (!done) {
      s.showToast(`เก็บได้ "${pick.name}"`, `ขายให้นักท่องเที่ยวได้ +฿${pick.val}`);
    }
  },
  visitIslandExcursion: () => {
    const s = get();
    if (s.money < 150) {
      s.showToast('เงินไม่พอซื้อตั๋วเรือหางยาว', 'ต้องการ ฿150 เพื่อนั่งเรือไปเกาะทางไกล');
      return;
    }
    const pearl = [420, 560, 720][Math.floor(Math.random() * 3)];
    set({
      money: s.money - 150 + pearl,
      energy: 100,
      thirst: 100,
      visitedLandmarks: s.visitedLandmarks.includes('koh_tangklai')
        ? s.visitedLandmarks
        : [...s.visitedLandmarks, 'koh_tangklai'],
    });
    const done = get().completeMission('visit_island');
    persistProgress(get());
    if (!done) {
      s.showToast('ล่องเรือเที่ยว "เกาะทางไกล" สนุกมาก!', `ดำน้ำเจอไข่มุกทะเล +฿${pearl} · พลังเต็ม 100%!`);
    }
  },
  setHeldItem: (heldItemId) => set({ heldItemId }),
  markItemPacked: (id) => {
    set((s) => ({
      heldItemId: s.heldItemId === id ? null : s.heldItemId,
      items: s.items.map((item) => (item.id === id ? { ...item, packed: true } : item)),
    }));
    if (get().items.every((i) => i.packed)) {
      get().completeMission('pack_gear');
    }
  },
  buyItems: (cart) => {
    const s = get();
    let total = 0;
    let totalUnits = 0;
    for (const [id, qty] of Object.entries(cart)) {
      if (qty <= 0) continue;
      const def = SHOP_CATALOG.find((x) => x.id === id) ?? MARKET_CATALOG.find((x) => x.id === id);
      if (def) {
        total += def.price * qty;
        totalUnits += qty;
      }
    }
    if (s.festivalMode === 'nightmarket') {
      total = Math.round(total * 0.75);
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
    const boughtMeat = Object.entries(cart).some(
      ([id, q]) => q > 0 && MEAT_RECIPES.some((r) => r.itemId === id)
    );
    let showedMission = false;
    if (s.activeModal === 'market') {
      showedMission = get().completeMission('visit_market') || showedMission;
    }
    if (boughtMeat) {
      showedMission = get().completeMission('buy_meat') || showedMission;
    }
    persistProgress(get());
    if (!showedMission) {
      s.showToast(`ชำระเงิน ฿${total}`, `เก็บสินค้า ${totalUnits} ชิ้นลงกระเป๋าแล้ว`);
    }
    return true;
  },
  useInventoryItem: (itemId) => {
    const s = get();
    const def = SHOP_CATALOG.find((x) => x.id === itemId) ?? MARKET_CATALOG.find((x) => x.id === itemId);
    const entry = s.inventory.find((e) => e.itemId === itemId);
    if (!def || !entry || entry.qty <= 0) return;

    // Spare Jerry Can -> instant +35% Fuel anywhere on the road!
    if (itemId === 'jerry_can') {
      const nextInv = s.inventory
        .map((e) => (e.itemId === itemId ? { ...e, qty: e.qty - 1 } : e))
        .filter((e) => e.qty > 0);
      set({ inventory: nextInv, fuel: Math.min(100, s.fuel + 35) });
      persistProgress(get());
      s.showToast('เติมน้ำมันจากแกลลอนสำรอง (+35%)!', 'ขับเดินทางต่อไปยังปั๊มใกล้สุดได้เลย');
      return;
    }

    if (!def.hungerGain && !def.thirstGain && !def.energyGain) {
      s.showToast(`${def.name}`, 'กด [B] กางเต็นท์ก่อกองไฟเพื่อปรุงอาหารได้เลย!');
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
      activeModal: 'none',
    });
    persistProgress(get());
    emitConsume3D(def.id || def.name, def.name);
    s.showToast(`ใช้ "${def.name}" แล้ว`, def.desc);
  },
  emergencyRefuel: () => {
    const s = get();
    const cost = s.money >= 150 ? 150 : 0;
    set({
      fuel: Math.max(s.fuel, 40),
      money: s.money - cost,
    });
    persistProgress(get());
    s.showToast(
      'เติมน้ำมันฉุกเฉินเรียบร้อย (+40%)',
      cost > 0 ? `บริการช่วยเหลือทางหลวง ฿${cost} · ขับต่อได้เลย!` : 'บริการช่วยเหลือนักเดินทางฟรี!'
    );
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
    persistProgress(get());
    s.showToast(`เติมน้ำมันเต็มถัง (+${liters} ลิตร)`, `ชำระ ฿${cost}`);
  },
  visitLandmark: (landmarkId, title) => {
    const s = get();
    if (s.visitedLandmarks.includes(landmarkId)) {
      s.showToast(`เช็กอิน "${title}" แล้ว`, 'กด [P] ถ่ายรูปโพลารอยด์เก็บไว้ได้เลย');
      return;
    }
    set({ visitedLandmarks: [...s.visitedLandmarks, landmarkId] });
    persistProgress(get());
    s.showToast(`เช็กอินสำเร็จ: ${title}`, 'ประทับตราลงสมุดเดินทางแล้ว · กด [P] ถ่ายรูปได้!');
    if (landmarkId === 'thai_temple') s.advanceStoryChapter(2);
    if (landmarkId === 'mountain_overlook') {
      s.completeMission('visit_mountain');
      s.advanceStoryChapter(3);
    }
    if (landmarkId === 'sunset_bay') {
      s.completeMission('visit_bay');
      s.advanceStoryChapter(4);
    }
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
    }, 3400);
  },
  updateTelemetry: (patch) => set(patch),
  tickSurvival: (dt, isDriving) =>
    set((s) => {
      if (s.activeModal !== 'none' || s.lifeActivity) return s;
      const hungerRate = isDriving ? 0.12 : 0.09;
      const thirstRate = isDriving ? 0.17 : 0.13;
      const energyRate = isDriving ? 0.12 : 0.07;
      const hygieneRate = isDriving ? 0.09 : 0.05;
      const moodRate = s.hygiene < 25 || s.hunger < 20 ? 0.14 : 0.04;
      const nextTime = (s.timeHours + dt * 0.022) % 24;
      return {
        hunger: Math.max(0, s.hunger - hungerRate * dt),
        thirst: Math.max(0, s.thirst - thirstRate * dt),
        energy: Math.max(0, s.energy - energyRate * dt),
        hygiene: Math.max(0, s.hygiene - hygieneRate * dt),
        mood: Math.max(0, s.mood - moodRate * dt),
        alcoholLevel: Math.max(0, s.alcoholLevel - 0.55 * dt),
        timeHours: nextTime,
      };
    }),
}));
