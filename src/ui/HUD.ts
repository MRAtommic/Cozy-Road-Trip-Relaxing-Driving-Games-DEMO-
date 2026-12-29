import {
  ACHIEVEMENT_CATALOG,
  AMBIENT_COLOR_CATALOG,
  BUSINESS_CATALOG,
  CLUSTER_STYLE_CATALOG,
  ColorPreset,
  CONSOLE_TRIM_CATALOG,
  CUP_ITEM_CATALOG,
  DASHBOARD_ORNAMENTS,
  DashboardOrnament,
  DECAL_ACCENTS,
  DecalPlacement,
  FESTIVAL_INFO,
  FestivalMode,
  gameStore,
  GameState,
  GarageFocusPart,
  GARDEN_UPGRADE_CATALOG,
  GraphicsQuality,
  HEADLIGHT_STYLES,
  HOME_RECIPES,
  HOME_UPGRADE_CATALOG,
  HomeUpgradeId,
  HornType,
  InteriorCustomConfig,
  MARKET_CATALOG,
  MEAT_RECIPES,
  MIRROR_CHARM_CATALOG,
  OUTFIT_CATALOG,
  OutfitId,
  OWNABLE_PROPERTIES,
  PAINT_SWATCHES,
  PaintFinish,
  PetType,
  PolaroidPhoto,
  RIM_SWATCHES,
  ROOF_LIGHT_STYLES,
  SCREEN_STYLE_CATALOG,
  SHIFTER_STYLE_CATALOG,
  SHOP_CATALOG,
  STEERING_STYLE_CATALOG,
  STORY_CHAPTERS,
  TAILLIGHT_STYLES,
  THAI_PROVINCES,
  TRIP_MISSIONS,
  UNDERGLOW_STYLES,
  UPGRADE_PRICES,
  VEHICLE_CATALOG,
  VEHICLE_DECALS,
  VEHICLE_PRICES,
  VehicleId,
  WeatherMode,
  WINDOW_STICKERS,
} from '../state/gameStore';
import { MAP_DESTINATIONS, PhoneGPSController } from './PhoneMap';
import { CarWashMiniGame, WashTool } from './CarWashMiniGame';
import { COOLER_CATALOG, CoolerItemDef, CoolerPlacedItem, getCoolerDef } from './CoolerOrganizer';
import { mountCooler3DStage } from './Cooler3DStage';
import { GrillCook3DHandle, mountGrillCook3DStage } from './GrillCook3DStage';
import { LifeActivity3DHandle, LifeCutsceneKind, mountLifeActivity3D } from './LifeActivity3DScene';
import { CarnivalDart3DHandle, mountCarnivalDart3D } from './CarnivalDart3DStage';
import { MookrathaParty3DHandle, mountMookrathaParty3D } from './MookrathaParty3DScene';
import { mountPitStop3D, PitStop3DHandle } from './PitStop3DStage';
import { mountWeddingCelebration3D, Wedding3DHandle } from './WeddingCelebration3D';
import { OPENING_STORY_SCENES, StoryPortrait3D, StorySpeakerId } from './StoryPortrait3D';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function toggleFullscreenMode(): void {
  const doc = document as Document & {
    webkitFullscreenElement?: Element;
    webkitExitFullscreen?: () => Promise<void>;
  };
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void>;
  };
  if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
    if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
    else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  } else {
    if (doc.exitFullscreen) doc.exitFullscreen().catch(() => {});
    else if (doc.webkitExitFullscreen) doc.webkitExitFullscreen();
  }
}

// Handcrafted SVG Line-Art Icons (Zero generic emojis)
const ICON_BOWL = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M7 19h10"/><path d="M9 7c0-1.5 1-2 1-3.5"/><path d="M14 7c0-1.5 1-2 1-3.5"/></svg>`;
const ICON_CANTEEN = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3h4v3h-4z"/><rect x="6" y="6" width="12" height="15" rx="4"/><path d="M9 12h6"/></svg>`;
const ICON_MOON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>`;
const ICON_DROP = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11Z"/></svg>`;
const ICON_SMILE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.5 2.2 2 3.5 2s2.5-.5 3.5-2"/><circle cx="9" cy="10" r="0.8" fill="currentColor"/><circle cx="15" cy="10" r="0.8" fill="currentColor"/></svg>`;
const ICON_CHECK = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg>`;
const ICON_HEADLIGHT = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 6a6 6 0 0 0 0 12h2V6h-2z"/><path d="M16 8h5"/><path d="M16 12h5"/><path d="M16 16h5"/></svg>`;
const ICON_BRAKE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="5"/><path d="M4.5 7.5a9 9 0 0 0 0 9"/><path d="M19.5 7.5a9 9 0 0 1 0 9"/></svg>`;

function buildSpeedDialSVG(): string {
  // 0 to 140 km/h mapped from -130 deg to +130 deg
  const ticks: string[] = [];
  for (let kmh = 0; kmh <= 140; kmh += 10) {
    const major = kmh % 20 === 0;
    const deg = -130 + (kmh / 140) * 260;
    const rad = ((deg - 90) * Math.PI) / 180;
    const rOuter = 76;
    const rInner = major ? 66 : 71;
    const x1 = 88 + Math.cos(rad) * rInner;
    const y1 = 88 + Math.sin(rad) * rInner;
    const x2 = 88 + Math.cos(rad) * rOuter;
    const y2 = 88 + Math.sin(rad) * rOuter;
    ticks.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${
        kmh >= 120 ? '#c85a32' : major ? '#f2ece0' : '#6c737c'
      }" stroke-width="${major ? 2 : 1.2}"/>`
    );
    if (major) {
      const rTxt = 54;
      const tx = 88 + Math.cos(rad) * rTxt;
      const ty = 88 + Math.sin(rad) * rTxt + 3.5;
      ticks.push(
        `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" fill="#d9d2c2" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="600">${kmh}</text>`
      );
    }
  }
  return `
    <svg viewBox="0 0 176 176" width="176" height="176">
      <circle cx="88" cy="88" r="82" fill="none" stroke="#282d33" stroke-width="1"/>
      ${ticks.join('')}
      <g id="speed-needle" transform="rotate(-130 88 88)">
        <polygon points="88,24 85.2,92 90.8,92" fill="#c85a32"/>
        <circle cx="88" cy="88" r="7" fill="#2a2f35" stroke="#c85a32" stroke-width="2"/>
      </g>
    </svg>`;
}

function buildAuxDialSVG(): string {
  // Top arc: RPM (0 - 6 x1000) from -120 to +40 deg; bottom-right arc: Fuel
  const ticks: string[] = [];
  for (let i = 0; i <= 6; i++) {
    const deg = -125 + (i / 6) * 200;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x1 = 61 + Math.cos(rad) * 44;
    const y1 = 61 + Math.sin(rad) * 44;
    const x2 = 61 + Math.cos(rad) * 52;
    const y2 = 61 + Math.sin(rad) * 52;
    ticks.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${
        i >= 5 ? '#c85a32' : '#f2ece0'
      }" stroke-width="1.6"/>`
    );
    const tx = 61 + Math.cos(rad) * 35;
    const ty = 61 + Math.sin(rad) * 35 + 3;
    ticks.push(
      `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" fill="#bdb6a6" font-family="JetBrains Mono, monospace" font-size="8.5">${i}</text>`
    );
  }
  return `
    <svg viewBox="0 0 122 122" width="122" height="122">
      ${ticks.join('')}
      <text x="61" y="47" text-anchor="middle" fill="#6f767f" font-family="JetBrains Mono, monospace" font-size="7">RPM x1000</text>
      <g id="rpm-needle" transform="rotate(-125 61 61)">
        <polygon points="61,16 59,64 63,64" fill="#e6a23c"/>
        <circle cx="61" cy="61" r="5" fill="#2a2f35" stroke="#e6a23c" stroke-width="1.5"/>
      </g>
      <text x="40" y="99" fill="#8b929a" font-family="JetBrains Mono, monospace" font-size="7.5">E</text>
      <text x="80" y="99" fill="#8b929a" font-family="JetBrains Mono, monospace" font-size="7.5">F</text>
      <rect x="46" y="93" width="30" height="5" rx="1" fill="#262b30"/>
      <rect id="fuel-bar" x="46" y="93" width="26" height="5" rx="1" fill="#e6a23c"/>
    </svg>`;
}

function formatClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function compassLabel(deg: number): [string, string, string] {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(deg / 45) % 8;
  return [dirs[(idx + 7) % 8], dirs[idx], dirs[(idx + 1) % 8]];
}

export class GameHUD {
  private readonly root: HTMLElement;
  private onStartGame: () => void;
  private onResumePointer: () => void;
  private onSelectVehicle: (id: VehicleId) => void;
  private onCockpitGpsUpdated?: () => void;
  private deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

  // Cached DOM references for 60fps zero-layout-thrash updates
  private titleEl!: HTMLElement;
  private vehCards!: NodeListOf<HTMLButtonElement>;
  private hudLayer!: HTMLElement;
  private clockEl!: HTMLElement;
  private fpsEl!: HTMLElement;
  private walletEl!: HTMLElement;
  private zoneEl!: HTMLElement;
  private journalWrap!: HTMLElement;
  private journalPillText!: HTMLElement;
  private checklistEl!: HTMLElement;
  private heldBanner!: HTMLElement;
  private heldText!: HTMLElement;
  private drowsyEl!: HTMLElement;
  private flashEl!: HTMLElement;

  private hungerFill!: HTMLElement;
  private thirstFill!: HTMLElement;
  private energyFill!: HTMLElement;
  private hygieneFill!: HTMLElement;
  private moodFill!: HTMLElement;
  private homeUpgradeScrim!: HTMLElement;
  private homeUpgradeBodyEl!: HTMLElement;
  private homeCookScrim!: HTMLElement;
  private homeCookBodyEl!: HTMLElement;
  private lifeOverlayEl!: HTMLElement;
  private lifeOverlayTitle!: HTMLElement;
  private lifeOverlaySub!: HTMLElement;
  private dlgSocialBar!: HTMLElement;
  private dlgRelFill!: HTMLElement;
  private dlgRelLabel!: HTMLElement;
  private lastHomeSig = '';
  private garageTab: 'exterior' | 'aero' | 'stickers' | 'lights' | 'cockpit' | 'decor' = 'exterior';
  private lifeHubScrim!: HTMLElement;
  private lifeHubBodyEl!: HTMLElement;
  private lifeTab: 'pet' | 'biz' | 'date' | 'ach' = 'pet';
  private lastLifeSig = '';
  private coolerScrim!: HTMLElement;
  private coolerHostEl!: HTMLElement;
  private coolerToolbarEl!: HTMLElement;
  private coolerSelectedUid: number | null = null;
  private coolerStage: { update: (items: CoolerPlacedItem[], sel: number | null) => void; setTopView: (top: boolean) => void; dispose: () => void } | null = null;
  private coolerTopView = false;
  private lastCoolerSig = '';
  private drunkEl!: HTMLElement;
  private fridgeScrim!: HTMLElement;
  private fridgeHostEl!: HTMLElement;
  private fridgeToolbarEl!: HTMLElement;
  private fridgeSelectedUid: number | null = null;
  private fridgeStage: { update: (items: CoolerPlacedItem[], sel: number | null) => void; setTopView: (top: boolean) => void; dispose: () => void } | null = null;
  private fridgeTopView = false;
  private lastFridgeSig = '';
  private breathScrim!: HTMLElement;
  private breathBodyEl!: HTMLElement;
  private breathRaf: number | null = null;
  private partyScrim!: HTMLElement;
  private partyBodyEl!: HTMLElement;
  private party3D: MookrathaParty3DHandle | null = null;
  private pit3D: PitStop3DHandle | null = null;
  private weddingScrim!: HTMLElement;
  private weddingBodyEl!: HTMLElement;
  private wedding3D: Wedding3DHandle | null = null;
  private randEvEl!: HTMLElement;
  private pitScrim!: HTMLElement;
  private pitBodyEl!: HTMLElement;
  private pitState = { lug: 0, tire: 0, oil: 0 };
  private carnivalScrim!: HTMLElement;
  private carnivalBodyEl!: HTMLElement;
  private carnivalDarts = 3;
  private carnivalHits = 0;
  private carnival3D: CarnivalDart3DHandle | null = null;
  private lastCarnivalSig = '';
  private socialScrim!: HTMLElement;
  private socialBodyEl!: HTMLElement;
  private socialTab: 'bank' | 'gram' | 'radar' = 'bank';
  private lastSocialSig = '';
  private grill3D: GrillCook3DHandle | null = null;
  private homePan3D: GrillCook3DHandle | null = null;
  private lifeScene3D: LifeActivity3DHandle | null = null;
  private lastLifeSceneKind = '';
  private homePanRaf = 0;
  private homePanState: {
    recipeId: string;
    name: string;
    pack: boolean;
    sideA: number;
    sideB: number;
    faceDown: 'A' | 'B';
    seasoned: boolean;
  } | null = null;

  private dashCluster!: HTMLElement;
  private speedNeedle!: SVGElement;
  private rpmNeedle!: SVGElement;
  private fuelBar!: SVGRectElement;
  private speedDigital!: HTMLElement;
  private odometerEl!: HTMLElement;
  private gearBadge!: HTMLElement;
  private lampHead!: HTMLElement;
  private lampBrake!: HTMLElement;

  private reticleEl!: HTMLElement;
  private promptEl!: HTMLElement;
  private promptKey!: HTMLElement;
  private promptLabel!: HTMLElement;
  private promptSub!: HTMLElement;

  private toastEl!: HTMLElement;
  private toastTitle!: HTMLElement;
  private toastSub!: HTMLElement;
  private pointerHintEl!: HTMLElement;

  private dialogueEl!: HTMLElement;
  private dialogueSpeaker!: HTMLElement;
  private dialogueRole!: HTMLElement;
  private dialogueBody!: HTMLElement;

  private shopScrim!: HTMLElement;
  private shopListEl!: HTMLElement;
  private receiptLinesEl!: HTMLElement;
  private receiptTotalEl!: HTMLElement;
  private receiptWalletEl!: HTMLElement;

  private bagScrim!: HTMLElement;
  private bagGridEl!: HTMLElement;
  private bagWalletEl!: HTMLElement;
  private bagStampsEl!: HTMLElement;
  private bagPhotosEl!: HTMLElement;

  private garageScrim!: HTMLElement;
  private garageBodyEl!: HTMLElement;
  private cookScrim!: HTMLElement;
  private cookBodyEl!: HTMLElement;
  private fishScrim!: HTMLElement;
  private fishBodyEl!: HTMLElement;
  private fishRafId = 0;
  private fishPhase = 0;
  private jobHudEl!: HTMLElement;
  private jobHudTitle!: HTMLElement;
  private jobHudMeta!: HTMLElement;
  private jobHudFill!: HTMLElement;
  private bannerEl!: HTMLElement;
  private bannerTagEl!: HTMLElement;
  private bannerTitleEl!: HTMLElement;
  private bannerSubEl!: HTMLElement;
  private lastBannerId = 0;
  private levelBadgeEl!: HTMLElement;
  private rainGlassEl!: HTMLElement;
  private speedLinesEl!: HTMLElement;
  private driftPillEl!: HTMLElement;
  private polaroidPopEl!: HTMLElement;
  private polaroidPopImg!: HTMLImageElement;
  private polaroidPopCap!: HTMLElement;
  private polaroidTimer = 0;
  private lastPreviewPhoto: PolaroidPhoto | null = null;
  private photoViewerScrim!: HTMLElement;
  private photoViewerImg!: HTMLImageElement;
  private photoViewerTitle!: HTMLElement;
  private photoViewerMeta!: HTMLElement;
  private viewingPhoto: PolaroidPhoto | null = null;
  private onStarChime?: () => void;
  private crashCardEl!: HTMLElement;
  private crashNameEl!: HTMLElement;
  private crashTextEl!: HTMLElement;
  private onSettleCrash?: (carIdx: number) => void;
  private onFleeCrash?: () => void;
  private onUnstuckCar?: () => void;
  private onShiftGear?: (delta: 1 | -1) => void;
  private onWashSpraySound?: () => void;
  private onWashScrubSound?: () => void;
  private onWashFinished3D?: () => void;
  private onWashLiveFX?: (active: boolean, stage: WashTool, pct: number, spraying: boolean) => void;
  private onRepairSound?: () => void;
  private onHornPreview?: () => void;
  private onFastTravel?: (x: number, z: number, label: string) => void;
  private onDownloadPostcard?: (filter: 'none' | 'film' | 'vintage' | 'bw') => void;
  private onCallGirlfriend?: () => void;
  private onPoliceDutyStart?: () => void;
  private onPoliceDutyExit?: () => void;
  private onKissGirlfriend?: () => void;
  private photoStudioEl!: HTMLElement;
  private raceBannerEl!: HTMLElement;
  private policeDutyBarEl!: HTMLElement;
  private policeDutyTextEl!: HTMLElement;
  private policeDutyFillEl!: HTMLElement;
  private policeDutyNextBtn!: HTMLButtonElement;
  private vehStatusPillEl!: HTMLElement;
  private phoneFastTravelEl!: HTMLElement;
  private chipTurnL!: HTMLButtonElement;
  private chipTurnR!: HTMLButtonElement;
  private carWashScrim!: HTMLElement;
  private carWashBodyEl!: HTMLElement;
  private carWashGame: CarWashMiniGame | null = null;
  private policeStrobeEl!: HTMLElement;
  private policeBannerEl!: HTMLElement;
  private policeBannerText!: HTMLElement;
  private policeBannerFill!: HTMLElement;
  private dirtPillEl!: HTMLElement;
  private transBtns!: NodeListOf<HTMLButtonElement>;
  private btnGearDown!: HTMLButtonElement;
  private btnGearUp!: HTMLButtonElement;
  private onToggleRadio?: () => void;
  private onNextRadio?: () => void;
  private onGrillVisual?: (active: boolean, rawHex?: number, sideA?: number, sideB?: number) => void;
  private onPlaySizzle?: () => void;
  private onPlayGuitar?: () => void;
  private onFlipMeat?: () => void;
  private onSeasonMeat?: () => void;
  private onToggleCruise?: () => void;
  private onToggleHazard?: () => void;
  private radioPillEl!: HTMLElement;
  private radioToggleBtn!: HTMLButtonElement;
  private radioStationEl!: HTMLElement;
  private chipCruise!: HTMLButtonElement;
  private chipHazard!: HTMLButtonElement;
  private cinematicRestoreBtn!: HTMLButtonElement;

  // Lazy-created shared 3D Talking Character Portrait (uses only 1 WebGL context on demand -> zero boot overhead!)
  private portrait3D: StoryPortrait3D | null = null;
  private storyScrimEl!: HTMLElement;
  private storyPortraitHost!: HTMLElement;
  private storyPhoneBadgeEl!: HTMLElement;
  private storySpeakerNameEl!: HTMLElement;
  private storySpeakerRoleEl!: HTMLElement;
  private storyChapterEl!: HTMLElement;
  private storyTitleEl!: HTMLElement;
  private storyBodyEl!: HTMLElement;
  private storyDotsEl!: HTMLElement;
  private storyNextBtn!: HTMLButtonElement;
  private dlgPortraitHost!: HTMLElement;
  private storyStepIdx = 0;
  private storyActive = false;
  private storyPendingStart = false;
  private lastDialogueSig = '';

  // Live Interactive Dual-Sided Campfire BBQ Tongs Grill State
  private activeGrillItemId: string | null = null;
  private grillSideA = 0;
  private grillSideB = 0;
  private grillFaceDown: 'A' | 'B' = 'A';
  private grillSeasoned = false;
  private grillFlipTurns = 0;
  private grillLastTickMs = 0;
  private grillDurationMs = 4500;
  private grillRawHex = 0xc4483a;
  private grillRafId = 0;

  private phoneDashEl!: HTMLElement;
  private phoneDashDestEl!: HTMLElement;
  private phoneDashDistEl!: HTMLElement;
  private phoneScrim!: HTMLElement;
  private phoneDestListEl!: HTMLElement;
  private phoneGps!: PhoneGPSController;

  private settingsScrim!: HTMLElement;
  private qualityBtns!: NodeListOf<HTMLButtonElement>;
  private colorPresetBtns!: NodeListOf<HTMLButtonElement>;
  private fovRange!: HTMLInputElement;
  private fovValEl!: HTMLElement;
  private steerRange!: HTMLInputElement;
  private steerValEl!: HTMLElement;
  private masterRange!: HTMLInputElement;
  private engineRange!: HTMLInputElement;
  private masterValEl!: HTMLElement;
  private engineValEl!: HTMLElement;
  private muteCheck!: HTMLInputElement;
  private sandboxCheck!: HTMLInputElement;
  private ghostCheck!: HTMLInputElement;
  private autoWeatherCheck!: HTMLInputElement;
  private ghostChillEl!: HTMLElement;
  private jumpscareEl!: HTMLElement;
  private jumpscareCanvas!: HTMLCanvasElement;
  private jumpscareTimer = 0;
  private onTestJumpscare?: () => void;
  private weatherBtns!: NodeListOf<HTMLButtonElement>;

  private shopCart: Record<string, number> = {};
  private lastChecklistSignature = '';
  private lastToastId = 0;
  private lastModalState = 'none';
  private lastInvSignature = '';
  private lastGarageSig = '';

  constructor(
    root: HTMLElement,
    onStartGame: () => void,
    onResumePointer: () => void,
    onSelectVehicle: (id: VehicleId) => void,
    onCockpitGpsUpdated?: () => void,
    onSettleCrash?: (carIdx: number) => void,
    onUnstuckCar?: () => void
  ) {
    this.root = root;
    this.onStartGame = onStartGame;
    this.onResumePointer = onResumePointer;
    this.onSelectVehicle = onSelectVehicle;
    this.onCockpitGpsUpdated = onCockpitGpsUpdated;
    this.onSettleCrash = onSettleCrash;
    this.onUnstuckCar = onUnstuckCar;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e as BeforeInstallPromptEvent;
    });

    this.mount();
    this.render(gameStore.getState(), false);
  }

  public setRadioCallbacks(onToggle: () => void, onNext: () => void): void {
    this.onToggleRadio = onToggle;
    this.onNextRadio = onNext;
  }

  public setCampGrillCallbacks(
    onGrillVisual: (active: boolean, rawHex?: number, sideA?: number, sideB?: number) => void,
    onPlaySizzle: () => void,
    onPlayGuitar?: () => void,
    onFlipMeat?: () => void,
    onSeasonMeat?: () => void
  ): void {
    this.onGrillVisual = onGrillVisual;
    this.onPlaySizzle = onPlaySizzle;
    this.onPlayGuitar = onPlayGuitar;
    this.onFlipMeat = onFlipMeat;
    this.onSeasonMeat = onSeasonMeat;
  }

  public triggerFlipIfGrilling(): boolean {
    if (!this.activeGrillItemId) return false;
    this.performMeatFlip();
    return true;
  }

  private performMeatFlip(): void {
    if (!this.activeGrillItemId) return;
    this.grillFaceDown = this.grillFaceDown === 'A' ? 'B' : 'A';
    this.grillFlipTurns += 1;
    this.onFlipMeat?.();
    this.onPlaySizzle?.();
    this.grill3D?.triggerFlip(this.grillFaceDown);
    const card = document.getElementById('flip-meat-card');
    if (card) {
      card.style.transform = `rotateX(${this.grillFlipTurns * 180}deg)`;
    }
    const faceLbl = document.getElementById('grill-active-face');
    if (faceLbl) {
      faceLbl.textContent =
        this.grillFaceDown === 'A'
          ? 'ด้านที่ 1 กำลังแนบเตาไฟ'
          : 'ด้านที่ 2 กำลังแนบเตาไฟ';
    }
  }

  public setDriveAssistCallbacks(onCruise: () => void, onHazard: () => void, onStarChime?: () => void): void {
    this.onToggleCruise = onCruise;
    this.onToggleHazard = onHazard;
    this.onStarChime = onStarChime;
  }

  private stopFishLoop(): void {
    if (this.fishRafId) {
      cancelAnimationFrame(this.fishRafId);
      this.fishRafId = 0;
    }
  }

  public setDriveAssistState(cruiseOn: boolean, hazardOn: boolean, driftPoints = 0): void {
    if (this.chipCruise && this.chipHazard) {
      this.chipCruise.classList.toggle('active', cruiseOn);
      this.chipHazard.classList.toggle('hazard-on', hazardOn);
    }
    if (this.driftPillEl) {
      const show = driftPoints >= 35;
      this.driftPillEl.classList.toggle('hidden', !show);
      if (show) {
        const pts = Math.round(driftPoints);
        const mult = pts >= 400 ? 'x3' : pts >= 180 ? 'x2' : 'x1';
        this.driftPillEl.textContent = `DRIFT ${mult} · ${pts} แต้ม`;
      }
    }
  }

  private stopGrillLoop(): void {
    if (this.grillRafId) {
      cancelAnimationFrame(this.grillRafId);
      this.grillRafId = 0;
    }
    this.grill3D?.dispose();
    this.grill3D = null;
    this.activeGrillItemId = null;
    this.grillSideA = 0;
    this.grillSideB = 0;
    this.grillFaceDown = 'A';
    this.grillSeasoned = false;
    this.grillFlipTurns = 0;
    this.cookScrim?.classList.remove('grilling-live');
    this.onGrillVisual?.(false);
  }

  public setRadioState(playing: boolean, stationLabel: string): void {
    if (!this.radioToggleBtn || !this.radioStationEl) return;
    this.radioToggleBtn.innerHTML = playing ? 'ปิดเพลง <kbd>N</kbd>' : 'วิทยุ <kbd>N</kbd>';
    this.radioToggleBtn.classList.toggle('playing', playing);
    this.radioStationEl.innerHTML = playing ? `${stationLabel.slice(0, 14)} <kbd>J</kbd>` : 'คลื่น <kbd>J</kbd>';
  }

  public getCockpitGpsCanvas(): HTMLCanvasElement {
    return this.phoneGps.cockpitCanvas;
  }

  public flashCamera(): void {
    this.flashEl.classList.add('active');
    window.setTimeout(() => this.flashEl.classList.remove('active'), 180);
  }

  public setGhostChill(active: boolean): void {
    if (this.ghostChillEl) {
      this.ghostChillEl.classList.toggle('active', active);
    }
  }

  public setTestJumpscareCallback(fn: () => void): void {
    this.onTestJumpscare = fn;
  }

  public setPoliceAndWashCallbacks(
    onFleeCrash: () => void,
    onShiftGear: (delta: 1 | -1) => void,
    onWashSpraySound: () => void,
    onWashScrubSound: () => void,
    onWashFinished3D: () => void,
    onWashLiveFX?: (active: boolean, stage: WashTool, pct: number, spraying: boolean) => void
  ): void {
    this.onFleeCrash = onFleeCrash;
    this.onShiftGear = onShiftGear;
    this.onWashSpraySound = onWashSpraySound;
    this.onWashScrubSound = onWashScrubSound;
    this.onWashFinished3D = onWashFinished3D;
    this.onWashLiveFX = onWashLiveFX;
  }

  public setGrand2Callbacks(
    onRepairSound: () => void,
    onHornPreview: () => void,
    onFastTravel: (x: number, z: number, label: string) => void,
    onDownloadPostcard: (filter: 'none' | 'film' | 'vintage' | 'bw') => void,
    onCallGirlfriend?: () => void,
    onPoliceDutyStart?: () => void,
    onPoliceDutyExit?: () => void,
    onKissGirlfriend?: () => void
  ): void {
    this.onRepairSound = onRepairSound;
    this.onHornPreview = onHornPreview;
    this.onFastTravel = onFastTravel;
    this.onDownloadPostcard = onDownloadPostcard;
    this.onCallGirlfriend = onCallGirlfriend;
    this.onPoliceDutyStart = onPoliceDutyStart;
    this.onPoliceDutyExit = onPoliceDutyExit;
    this.onKissGirlfriend = onKissGirlfriend;
  }

  private stopCarWashGame(): void {
    if (this.carWashGame) {
      this.carWashGame.destroy();
      this.carWashGame = null;
    }
    this.onWashLiveFX?.(false, 'hose_soak', 0, false);
  }

  /**
   * Paints a chilling, high-detail procedural Thai Long-Haired Ghost Jumpscare Portrait
   * (gaunt corpse-pale face, drenched ragged black hair curtain, hollow black eye sockets,
   * piercing pinpoint stare, dark tears & wide screaming jaw) and lunges full-screen!
   */
  private paintLongHairGhostPortrait(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Pitch-black horror void vignette
    const bg = ctx.createRadialGradient(w / 2, h * 0.48, 30, w / 2, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#141a18');
    bg.addColorStop(0.55, '#060809');
    bg.addColorStop(1, '#000000');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Back mass of long drenched pitch-black hair filling the frame
    ctx.fillStyle = '#030304';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.52, w * 0.38, h * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Gaunt corpse-pale elongated face
    const faceG = ctx.createRadialGradient(w / 2, h * 0.45, 25, w / 2, h * 0.48, w * 0.25);
    faceG.addColorStop(0, '#dce5de');
    faceG.addColorStop(0.55, '#a4b2aa');
    faceG.addColorStop(0.88, '#4e5c56');
    faceG.addColorStop(1, '#121816');
    ctx.fillStyle = faceG;
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.48, w * 0.20, h * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunken bruised cheekbones & hollow shadow contours
    ctx.fillStyle = 'rgba(12, 16, 15, 0.45)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(w / 2 + sx * 68, h * 0.53, 24, 48, sx * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    // Deep pitch-black hollow eye sockets + dark blood/ichor tear streaks + cold tiny white pinpoint pupils!
    for (const sx of [-1, 1]) {
      const ex = w / 2 + sx * 52;
      const ey = h * 0.42;
      ctx.fillStyle = '#020203';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 26, 32, sx * -0.1, 0, Math.PI * 2);
      ctx.fill();

      // Dark sunken shadow rings around eyes
      ctx.strokeStyle = 'rgba(20, 8, 12, 0.72)';
      ctx.lineWidth = 7;
      ctx.stroke();

      // Piercing tiny cold white pinpoint eyes staring right through your soul!
      ctx.fillStyle = '#e8fff6';
      ctx.beginPath();
      ctx.arc(ex + sx * -2, ey + 1, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Dark tear trails dripping down hollow cheeks
      ctx.strokeStyle = 'rgba(32, 6, 10, 0.78)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ex, ey + 24);
      ctx.quadraticCurveTo(ex + sx * 6, ey + 68, ex - sx * 4, ey + 112);
      ctx.stroke();
    }

    // Hollow skeletal nose shadow
    ctx.fillStyle = 'rgba(10, 12, 12, 0.75)';
    ctx.beginPath();
    ctx.moveTo(w / 2 - 10, h * 0.50);
    ctx.lineTo(w / 2, h * 0.46);
    ctx.lineTo(w / 2 + 10, h * 0.50);
    ctx.closePath();
    ctx.fill();

    // Terrifying wide-open screaming blackened jaw/mouth with jagged shadow teeth!
    ctx.fillStyle = '#020102';
    ctx.beginPath();
    ctx.ellipse(w / 2, h * 0.63, 42, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38090d';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Subtle grim upper teeth ridge inside screaming mouth
    ctx.fillStyle = '#adb5ae';
    for (let ti = -3; ti <= 3; ti++) {
      ctx.fillRect(w / 2 + ti * 9 - 3, h * 0.568, 6, 11);
    }

    // Dense whipping curtain of LONG DRENCHED BLACK HAIR STRANDS covering forehead, eyes & cheeks!
    for (let i = 0; i < 64; i++) {
      const t = i / 63;
      const startX = w * 0.14 + t * w * 0.72;
      const isCenterGap = Math.abs(startX - w / 2) < 62 && i % 3 !== 0;
      if (isCenterGap) continue;
      ctx.strokeStyle = i % 5 === 0 ? '#121518' : '#020203';
      ctx.lineWidth = 4 + (i % 7) * 2.2;
      ctx.beginPath();
      ctx.moveTo(startX, h * 0.04);
      const swayX = ((i * 29) % 44) - 22;
      const endY = h * (0.65 + ((i * 17) % 35) * 0.01);
      ctx.quadraticCurveTo(startX + swayX, h * 0.46, startX + swayX * 1.4, endY);
      ctx.stroke();
    }
  }

  public triggerJumpscare(): void {
    if (!this.jumpscareEl) return;
    this.jumpscareEl.classList.remove('active');
    void this.jumpscareEl.offsetWidth; // restart CSS lunge/strobe keyframes cleanly!
    this.jumpscareEl.classList.add('active');
    if (this.jumpscareTimer) window.clearTimeout(this.jumpscareTimer);
    this.jumpscareTimer = window.setTimeout(() => {
      this.jumpscareEl.classList.remove('active');
    }, 920);
  }

  public showPolaroidPreview(photo: PolaroidPhoto): void {
    if (!this.polaroidPopEl) return;
    this.lastPreviewPhoto = photo;
    this.polaroidPopImg.src = photo.dataUrl;
    this.polaroidPopCap.textContent = `${photo.zone} · ${photo.timeText} (แตะดูใหญ่/ดาวน์โหลด)`;
    this.polaroidPopEl.classList.remove('hidden');
    if (this.polaroidTimer) window.clearTimeout(this.polaroidTimer);
    this.polaroidTimer = window.setTimeout(() => {
      this.polaroidPopEl.classList.add('hidden');
    }, 5500);
  }

  public openPhotoViewer(photo: PolaroidPhoto): void {
    if (!this.photoViewerScrim) return;
    this.viewingPhoto = photo;
    this.photoViewerImg.src = photo.dataUrl;
    this.photoViewerTitle.textContent = photo.zone;
    this.photoViewerMeta.textContent = `ทางหลวงหมายเลข 104 · บันทึกเวลา ${photo.timeText} น. · เก็บอยู่ในอัลบั้มกระเป๋า [I]`;
    this.photoViewerScrim.classList.remove('hidden');
  }

  public closePhotoViewerIfOpen(): boolean {
    if (this.photoViewerScrim && !this.photoViewerScrim.classList.contains('hidden')) {
      this.photoViewerScrim.classList.add('hidden');
      this.viewingPhoto = null;
      return true;
    }
    return false;
  }

  public downloadPolaroidPhoto(photo: PolaroidPhoto): void {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 1280;
      c.height = 860;
      const ctx = c.getContext('2d')!;
      // Warm archival Polaroid cream paper border
      ctx.fillStyle = '#f4efe3';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = '#1e563b';
      ctx.lineWidth = 5;
      ctx.strokeRect(18, 18, c.width - 36, c.height - 36);

      // Fit photo cleanly inside the frame with subtle dark matte outline
      const padX = 48;
      const padTop = 44;
      const imgW = c.width - padX * 2;
      const imgH = 668;
      const srcAspect = img.width / Math.max(1, img.height);
      const dstAspect = imgW / imgH;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcAspect > dstAspect) {
        sw = img.height * dstAspect;
        sx = (img.width - sw) * 0.5;
      } else {
        sh = img.width / dstAspect;
        sy = (img.height - sh) * 0.5;
      }
      ctx.drawImage(img, sx, sy, sw, sh, padX, padTop, imgW, imgH);
      ctx.strokeStyle = 'rgba(27,30,34,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(padX, padTop, imgW, imgH);

      // Bottom Thai Highway 104 Editorial Polaroid Caption
      ctx.fillStyle = '#1b1e22';
      ctx.font = '700 32px "IBM Plex Sans Thai", sans-serif';
      ctx.fillText(photo.zone, padX, 766);
      ctx.fillStyle = '#5c6166';
      ctx.font = '600 20px "JetBrains Mono", monospace';
      ctx.fillText(`CHIVIT THANGKLAI · HWY 104 · ${photo.timeText}`, padX, 804);

      // Highway 104 Stamp Badge on right
      ctx.fillStyle = '#1e563b';
      ctx.fillRect(c.width - 210, 742, 162, 54);
      ctx.fillStyle = '#f2ece0';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ทล. 104', c.width - 129, 777);

      const link = document.createElement('a');
      link.download = `thangkrai_photo_${photo.id}.png`;
      link.href = c.toDataURL('image/png');
      link.click();
      gameStore.getState().showToast('ดาวน์โหลดรูปโพลารอยด์แล้ว!', `บันทึกไฟล์ thangkrai_photo_${photo.id}.png ลงเครื่องเรียบร้อย`);
    };
    img.src = photo.dataUrl;
  }

  private mount(): void {
    this.root.innerHTML = `
      <!-- 1. Ultra-Clean Minimalist Title Screen -->
      <section class="title-screen" id="title-screen">
        <div class="title-hero">
          <div class="title-eyebrow">ใช้ชีวิต · ขับรถทำงาน · แต่งบ้าน 2 ชั้น · ความสัมพันธ์</div>
          <h1 class="title-heading">ชีวิตทางไกล</h1>
          <div class="vehicle-tabs">
            <button class="veh-tab active" data-veh="pickup">รถกระบะ</button>
            <button class="veh-tab" data-veh="tuktuk">ตุ๊กตุ๊ก</button>
            <button class="veh-tab" data-veh="campervan">รถบ้าน</button>
            <button class="veh-tab" data-veh="sedan">รถเก๋ง</button>
            <button class="veh-tab" data-veh="van">รถตู้</button>
            <button class="veh-tab" data-veh="moto">มอเตอร์ไซค์</button>
          </div>
          <div class="title-btn-row">
            <button class="btn-primary" id="btn-start">
              <span>เริ่มเดินทาง</span>
            </button>
            <button class="btn-ghost" id="btn-title-story">บทนำมีเสียงพากย์</button>
            <button class="btn-ghost" id="btn-title-fs">เต็มจอ</button>
            <button class="btn-ghost" id="btn-title-install">ติดตั้งแอป</button>
            <button class="btn-ghost" id="btn-title-settings">ตั้งค่า</button>
          </div>
        </div>
      </section>

      <!-- 1b. Voiced Opening Road-Trip Story Cutscene w/ Live 3D Animated Talking Portrait + MP3 Lip-Sync! -->
      <div class="story-scrim hidden" id="story-scrim">
        <div class="story-card">
          <div class="story-portrait-col">
            <div class="story-phone-badge hidden" id="story-phone-badge"><span class="story-live-dot"></span> กำลังโทร · ไอ้บาส</div>
            <div class="story-portrait-frame" id="story-portrait-host"></div>
            <div class="story-speaker-tag">
              <div class="story-speaker-name" id="story-speaker-name">ต้น (ตัวเราเอง)</div>
              <div class="story-speaker-role" id="story-speaker-role">สายขับรถชิลล์</div>
            </div>
            <button class="story-replay-btn" id="btn-story-replay">ฟังเสียงอีกครั้ง</button>
          </div>
          <div class="story-content-col">
            <div class="story-meta">
              <span class="story-chapter" id="story-chapter">บทนำ ๑/๕</span>
              <button class="story-skip-btn" id="btn-story-skip">ข้ามบทนำ</button>
            </div>
            <h2 class="story-title" id="story-title"></h2>
            <p class="story-body" id="story-body"></p>
            <div class="story-foot">
              <div class="story-dots" id="story-dots"></div>
              <button class="btn-primary story-next-btn" id="btn-story-next">ถัดไป →</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Quiet, Breathable In-Game HUD -->
      <div class="hud-layer hidden" id="hud-layer">
        <div class="drowsy-vignette" id="drowsy-vignette"></div>
        <div class="drunk-vignette" id="drunk-vignette"></div>
        <div class="camera-flash" id="camera-flash"></div>
        <div class="rain-glass" id="rain-glass"></div>
        <div class="police-strobe" id="police-strobe"></div>
        <div class="ghost-chill" id="ghost-chill"></div>
        <div class="jumpscare-overlay" id="jumpscare-overlay">
          <canvas id="jumpscare-canvas" width="512" height="512"></canvas>
        </div>
        <div class="speed-lines" id="speed-lines"></div>
        <div class="drift-pill hidden" id="drift-pill">DRIFT · 0</div>
        <div class="polaroid-pop hidden" id="polaroid-pop">
          <img id="polaroid-pop-img" alt="Snapshot" />
          <div class="polaroid-pop-cap" id="polaroid-pop-cap">ทางหลวง 104</div>
        </div>
        <button class="cinematic-restore hidden" id="btn-cinematic-restore">แสดง HUD [F2]</button>

        <!-- Top Minimal Strip: Clock · Zone · Wallet · Level · FPS -->
        <header class="top-bar">
          <div class="compass-strip">
            <span class="clock-readout" id="hud-clock">08:36</span>
            <span class="zone-tag" id="hud-zone">บ้านพักชานเมือง</span>
            <span class="wallet-readout" id="hud-wallet">฿3,500</span>
            <span class="level-badge" id="hud-level">Lv.1 · ★0/15</span>
            <span class="fps-pill" id="hud-fps">60 FPS</span>
          </div>
          <!-- Live Active Job Bar (Countdown + Cargo Integrity + Distance!) -->
          <div class="job-hud hidden" id="job-hud">
            <div class="job-hud-top">
              <span id="job-hud-title">งานส่งของ</span>
              <span id="job-hud-meta">01:20 · 420 ม.</span>
            </div>
            <div class="job-hud-track"><div class="job-hud-fill" id="job-hud-fill"></div></div>
          </div>
          <!-- Live Thai Highway Police Checkpoint / Inspection / Chase Banner -->
          <div class="police-banner hidden" id="police-banner">
            <div class="police-banner-text" id="police-banner-text">ด่านตรวจตำรวจทางหลวง</div>
            <div class="police-banner-track"><div class="police-banner-fill" id="police-banner-fill"></div></div>
          </div>
          <!-- Subtle Vehicle Dirt Reminder Badge when muddy -->
          <div class="dirt-pill hidden" id="dirt-pill">รถเปื้อน 0%</div>
          <!-- Live Mountain Touge Race Banner -->
          <div class="race-banner hidden" id="race-banner">แข่งขึ้นดอยผาสน</div>
          <!-- Live Thai Highway Police Officer Duty Pursuit Bar (Ram-to-Flip Criminal Takedown!) -->
          <div class="police-duty-bar hidden" id="police-duty-bar">
            <div class="pduty-top">
              <span class="pduty-badge">191 · สายตรวจทางหลวง</span>
              <span id="pduty-text">กำลังไล่ล่าคนร้าย...</span>
              <div class="pduty-btns">
                <button class="pduty-btn hidden" id="pduty-next">รับคดีถัดไป</button>
                <button class="pduty-btn exit" id="pduty-exit">ออกเวร</button>
              </div>
            </div>
            <div class="pduty-track"><div class="pduty-fill" id="pduty-fill" style="width:100%"></div></div>
          </div>
        </header>

        <!-- Photo Mode Studio Floating Controls (Freezes Time + Free Camera + Postcard PNG Download!) -->
        <div class="photo-studio-bar hidden" id="photo-studio-bar">
          <div class="photo-studio-title">สตูดิโอถ่ายภาพ · ลากหมุนมุมกล้องอิสระ</div>
          <div class="photo-filter-row">
            <button class="q-btn pf-btn active" data-pf="none">ธรรมชาติ</button>
            <button class="q-btn pf-btn" data-pf="film">ฟิล์มโกดัก</button>
            <button class="q-btn pf-btn" data-pf="vintage">ย้อนยุค 90s</button>
            <button class="q-btn pf-btn" data-pf="bw">ขาว-ดำ</button>
          </div>
          <div style="display:flex; gap:8px;">
            <button class="btn-checkout" id="btn-photo-download" style="margin-top:0; padding:7px 14px;">บันทึกรูปโปสการ์ด PNG</button>
            <button class="modal-close-btn" id="btn-photo-exit">[Esc] ออกโหมดภาพ</button>
          </div>
        </div>

        <!-- Celebratory Editorial Stamp Banner (Rank S / Level Up / Unseen Star / New Fish Record!) -->
        <div class="celebration-banner hidden" id="celebration-banner">
          <div class="cel-tag" id="cel-tag">RANK S</div>
          <div class="cel-title" id="cel-title">+฿1,200</div>
          <div class="cel-sub" id="cel-sub">ส่งสินค้าสมบูรณ์ 100%</div>
        </div>
        <div class="hud-top-right">
          <button class="hud-util-btn" id="btn-hud-map">แผนที่ [M]</button>
          <button class="hud-util-btn hud-menu-toggle" id="btn-hud-menu">เมนู ▾</button>
          <div class="hud-menu-drawer hidden" id="hud-menu-drawer">
            <button class="hud-menu-item" id="btn-hud-cooler"><span>กระติกน้ำแข็ง</span><kbd>3D</kbd></button>
            <button class="hud-menu-item" id="btn-hud-life"><span>ชีวิต &amp; ธุรกิจ</span><kbd>SIM</kbd></button>
            <button class="hud-menu-item" id="btn-hud-home"><span>แต่งบ้าน 2 ชั้น</span><kbd>HOME</kbd></button>
            <button class="hud-menu-item" id="btn-hud-garage"><span>อู่แต่งรถ 360°</span><kbd>U</kbd></button>
            <button class="hud-menu-item" id="btn-hud-photo"><span>สตูดิโอถ่ายภาพ</span><kbd>CAM</kbd></button>
            <button class="hud-menu-item" id="btn-hud-fs"><span>สลับเต็มจอ</span><kbd>F11</kbd></button>
            <button class="hud-menu-item" id="btn-hud-settings"><span>ตั้งค่าเกม</span><kbd>O</kbd></button>
          </div>
        </div>

        <!-- Top Left: 1-line Compact Goal Pill + Foldable [Tab] Memo -->
        <aside class="journal-wrap collapsed" id="journal-wrap">
          <div class="journal-pill">
            <span id="journal-pill-text">เก็บของขึ้นรถ 0/4</span>
            <span class="tab-k">[Tab]</span>
          </div>
          <div class="journal-card">
            <ul class="checklist" id="checklist-el"></ul>
          </div>
          <div class="held-banner hidden" id="held-banner">
            <span id="held-text">กำลังถือ...</span>
            <span>[E]</span>
          </div>
        </aside>

        <!-- Bottom Left: 5 Minimal Sims Needs Bars (Hunger, Thirst, Energy, Hygiene, Mood) -->
        <section class="survival-cluster">
          <div class="stat-row" title="ความอิ่ม">
            <span class="stat-icon">${ICON_BOWL}</span>
            <div class="stat-track"><div class="stat-fill hunger" id="bar-hunger"></div></div>
          </div>
          <div class="stat-row" title="น้ำดื่ม">
            <span class="stat-icon">${ICON_CANTEEN}</span>
            <div class="stat-track"><div class="stat-fill thirst" id="bar-thirst"></div></div>
          </div>
          <div class="stat-row" title="พลังงาน">
            <span class="stat-icon">${ICON_MOON}</span>
            <div class="stat-track"><div class="stat-fill energy" id="bar-energy"></div></div>
          </div>
          <div class="stat-row" title="ความสะอาด (อาบน้ำ)">
            <span class="stat-icon">${ICON_DROP}</span>
            <div class="stat-track"><div class="stat-fill hygiene" id="bar-hygiene"></div></div>
          </div>
          <div class="stat-row" title="อารมณ์ / ความสุข">
            <span class="stat-icon">${ICON_SMILE}</span>
            <div class="stat-track"><div class="stat-fill mood" id="bar-mood"></div></div>
          </div>
        </section>

        <!-- Sleek Minimal Bottom-Center Driving Control Strip (Desktop · Never Overlaps Gauges or Dialogue!) -->
        <div class="radio-pill hidden" id="hud-radio-pill">
          <span class="veh-stat-chip" id="veh-status-pill">สภาพ 100% · NOS 100%</span>
          <span class="strip-sep"></span>
          <button class="drive-chip" id="btn-gear-down" title="ลดเกียร์ [Q]">เกียร์- <kbd>Q</kbd></button>
          <button class="drive-chip" id="btn-gear-up" title="เพิ่มเกียร์ [E]">เกียร์+ <kbd>E</kbd></button>
          <span class="strip-sep"></span>
          <button class="drive-chip" id="btn-turn-l" title="ไฟเลี้ยวซ้าย [,]">◀</button>
          <button class="drive-chip" id="btn-turn-r" title="ไฟเลี้ยวขวา [.]">▶</button>
          <button class="radio-btn" id="btn-radio-toggle" title="เปิด/ปิดเพลงในรถ [N]">วิทยุ <kbd>N</kbd></button>
          <button class="radio-station-btn" id="btn-radio-next" title="เปลี่ยนคลื่นวิทยุ [J]">คลื่น <kbd>J</kbd></button>
          <button class="drive-chip" id="btn-chip-cruise" title="ล็อกความเร็ว [G]">Cruise <kbd>G</kbd></button>
          <button class="drive-chip" id="btn-chip-hazard" title="ไฟฉุกเฉิน [X]">ฉุกเฉิน <kbd>X</kbd></button>
          <span class="strip-hint" title="เติมน้ำมัน/ล้างรถขณะขับ">ปั๊ม/ล้างรถ <kbd>Y</kbd></span>
        </div>

        <!-- Bottom Right: Analog Mechanical Vehicle Gauges -->
        <section class="dash-cluster hidden" id="dash-cluster">
          <div class="gauge-housing aux-housing">
            ${buildAuxDialSVG()}
          </div>
          <div class="gauge-housing speed-housing">
            ${buildSpeedDialSVG()}
            <div class="gear-badge" id="gear-badge">D</div>
            <div class="pilot-lamps">
              <div class="pilot-lamp" id="lamp-head" title="ไฟหน้า [L]">${ICON_HEADLIGHT}</div>
              <div class="pilot-lamp" id="lamp-brake" title="เบรก">${ICON_BRAKE}</div>
            </div>
            <div class="dash-center-readout">
              <div class="speed-digital" id="speed-digital">0</div>
              <div class="speed-unit">KM/H</div>
              <div class="odometer-box" id="odometer-el">001248.6</div>
            </div>
          </div>
        </section>

        <!-- Reticle & Keycap Prompt -->
        <div class="reticle" id="reticle"></div>
        <div class="interact-prompt hidden" id="interact-prompt">
          <div class="prompt-keycap" id="prompt-key">E</div>
          <div class="prompt-copy">
            <div class="prompt-label" id="prompt-label"></div>
            <div class="prompt-sub" id="prompt-sub"></div>
          </div>
        </div>

        <!-- Editorial Toast -->
        <div class="toast-slip hidden" id="toast-slip">
          <div class="toast-title" id="toast-title"></div>
          <div class="toast-sub" id="toast-sub"></div>
        </div>

        <!-- Click-to-look hint when pointer unlocked on foot -->
        <div class="pointer-hint hidden" id="pointer-hint">คลิกหน้าจอเพื่อหันมุมกล้องด้วยเมาส์</div>

        <!-- Editorial NPC Dialogue Card w/ Live 3D Talking Speaker Portrait Frame! -->
        <div class="dialogue-card hidden" id="dialogue-card">
          <div class="dialogue-portrait-frame" id="dlg-portrait-host"></div>
          <div class="dialogue-content-wrap">
            <div class="dialogue-head">
              <div>
                <span class="dialogue-speaker" id="dlg-speaker"></span>
                <span class="dialogue-role" id="dlg-role"></span>
              </div>
              <button class="dialogue-close" id="dlg-close">[Esc] ปิด</button>
            </div>
            <div class="dialogue-body" id="dlg-body"></div>
            <div class="dlg-social-bar hidden" id="dlg-social-bar">
              <div class="dlg-rel-row">
                <span class="dlg-rel-label" id="dlg-rel-label">ความสัมพันธ์ 50/100</span>
                <div class="dlg-rel-track"><div class="dlg-rel-fill" id="dlg-rel-fill" style="width:50%"></div></div>
              </div>
              <div class="dlg-social-btns">
                <button class="dlg-act-btn" data-soc="chat">คุยเรื่องชีวิต</button>
                <button class="dlg-act-btn" data-soc="compliment">ชมเชย / ชวนขำ</button>
                <button class="dlg-act-btn gift" data-soc="gift">ให้ของฝาก</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Cozy Life-Sim Fullscreen Transition Overlay (Shower / Sofa Movie / Overnight Sleep) -->
        <div class="life-overlay hidden" id="life-activity-overlay">
          <div class="life-overlay-card" style="max-width:460px; width:92vw;">
            <div class="life-overlay-tag">ชีวิตประจำวัน · บ้านพัก 2 ชั้น</div>
            <div id="life-3d-host" style="width:100%; margin:8px 0 10px; border:1px solid rgba(255,255,255,0.16); border-radius:2px; overflow:hidden;"></div>
            <div class="life-overlay-title" id="life-overlay-title">กำลังพักผ่อน...</div>
            <div class="life-overlay-sub" id="life-overlay-sub"></div>
          </div>
        </div>

        <!-- 2-Story Home Upgrade Catalog Modal (The Sims Style) -->
        <div class="modal-scrim hidden" id="home-upgrade-scrim">
          <div class="bag-layout" style="max-width:720px;">
            <div class="modal-top">
              <div class="modal-title">ตกแต่ง &amp; อัปเกรดบ้าน 2 ชั้น</div>
              <button class="modal-close-btn" id="home-upgrade-close">[Esc] ปิด</button>
            </div>
            <div class="home-upgrade-body" id="home-upgrade-body"></div>
          </div>
        </div>

        <!-- Fullsize Polaroid Photo Lightbox Viewer + Instant PNG Download -->
        <div class="photo-viewer-scrim hidden" id="photo-viewer-scrim">
          <div class="photo-viewer-card">
            <div class="photo-viewer-frame">
              <img id="photo-viewer-img" alt="Landmark Photo" />
            </div>
            <div class="photo-viewer-info">
              <div class="photo-viewer-title" id="photo-viewer-title"></div>
              <div class="photo-viewer-meta" id="photo-viewer-meta"></div>
            </div>
            <div class="photo-viewer-actions">
              <button class="pv-btn primary" id="btn-pv-download">ดาวน์โหลดรูปภาพ (PNG)</button>
              <button class="pv-btn" id="btn-pv-album">เปิดอัลบั้มในกระเป๋า [I]</button>
              <button class="pv-btn danger" id="btn-pv-delete">ลบรูป</button>
              <button class="pv-btn" id="btn-pv-close">ปิด [Esc]</button>
            </div>
          </div>
        </div>

        <!-- Interactive Free-Drag Insulated Icebox Cooler Modal -->
        <div class="modal-scrim hidden" id="cooler-scrim">
          <div class="bag-layout" style="max-width:620px;">
            <div class="modal-top">
              <div class="modal-title">กระติกน้ำแข็ง ทล.104 · ลากจัดเรียงของอิสระ</div>
              <button class="modal-close-btn" id="cooler-close">[Esc] ปิดฝา</button>
            </div>
            <div id="cooler-meta" style="font-size:12px; color:#4f5459; margin-bottom:8px;">
              คลิกค้างเพื่อลากหมู เนื้อ น้ำดื่ม เบียร์ เหล้า ชาไทย &amp; น้ำแข็ง จัดพื้นที่ด้านในได้ตามใจ!
            </div>
            <div class="cooler-stage-wrap" id="cooler-host"></div>
            <div id="cooler-toolbar" style="margin-top:10px;"></div>
          </div>
        </div>

        <!-- Home Fridge Organizer Modal (v75) -->
        <div class="modal-scrim hidden" id="fridge-scrim">
          <div class="bag-layout" style="max-width:620px;">
            <div class="modal-top">
              <div class="modal-title">ตู้เย็นบ้าน · จัดเรียง &amp; โอนสลับกระติกท้ายรถ</div>
              <button class="modal-close-btn" id="fridge-close">[Esc] ปิดตู้</button>
            </div>
            <div id="fridge-meta" style="font-size:12px; color:#4f5459; margin-bottom:8px;"></div>
            <div class="cooler-stage-wrap" id="fridge-host"></div>
            <div id="fridge-toolbar" style="margin-top:10px;"></div>
          </div>
        </div>

        <!-- Police Breathalyzer Mini-Game Modal (v75) -->
        <div class="modal-scrim hidden" id="breath-scrim">
          <div class="bag-layout" style="max-width:480px;">
            <div class="modal-top">
              <div class="modal-title">ด่านตรวจแอลกอฮอล์ · เป่าเครื่องวัด</div>
              <button class="modal-close-btn" id="breath-close">[Esc] ปฏิเสธ</button>
            </div>
            <div id="breath-body"></div>
          </div>
        </div>

        <!-- Gang Mookratha Party Modal (v75) -->
        <div class="modal-scrim hidden" id="party-scrim">
          <div class="bag-layout" style="max-width:560px;">
            <div class="modal-top">
              <div class="modal-title">ปาร์ตี้หมูกระทะกับแก๊ง · บ้านพัก ทล.104</div>
              <button class="modal-close-btn" id="party-close">[Esc] ปิด</button>
            </div>
            <div id="party-3d-host"></div>
            <div id="party-body"></div>
          </div>
        </div>

        <!-- Pit Stop Mechanic Mini-Game Modal (v75) -->
        <div class="modal-scrim hidden" id="pit-scrim">
          <div class="bag-layout" style="max-width:560px;">
            <div class="modal-top">
              <div class="modal-title">ซ่อมรถเอง Pit Stop · ประหยัดค่าช่าง (฿90)</div>
              <button class="modal-close-btn" id="pit-close">[Esc] ปิด</button>
            </div>
            <div id="pit-3d-host"></div>
            <div id="pit-body"></div>
          </div>
        </div>

        <!-- Night Market Carnival & Daily Lottery Modal (v75) -->
        <div class="modal-scrim hidden" id="carnival-scrim">
          <div class="bag-layout" style="max-width:620px;">
            <div class="modal-top">
              <div class="modal-title">งานวัดกลางคืน · ปาลูกโป่ง &amp; สลากเลขเด็ด 2 ตัว</div>
              <button class="modal-close-btn" id="carnival-close">[Esc] ปิด</button>
            </div>
            <div id="carnival-3d-host"></div>
            <div id="carnival-body"></div>
          </div>
        </div>

        <!-- Sunset Beach Wedding Ceremony 3D Modal (v88) -->
        <div class="modal-scrim hidden" id="wedding-scrim">
          <div class="bag-layout" style="max-width:560px;">
            <div class="modal-top">
              <div class="modal-title">งานแต่งริมหาดอ่าวใต้ · ต้น ♥ น้องมิน</div>
              <button class="modal-close-btn" id="wedding-close">[Esc] ปิด</button>
            </div>
            <div id="wedding-3d-host"></div>
            <div id="wedding-body"></div>
          </div>
        </div>

        <!-- Non-blocking Random Living-World Incoming Call Card (v92 Fixed: hidden properly + caller avatar + top-center!) -->
        <div id="rand-event-card" class="rand-event-card hidden">
          <div class="rand-call-head">
            <span class="rand-caller-avatar" id="rand-ev-avatar">?</span>
            <div style="flex:1; min-width:0;">
              <div class="rand-call-badge"><span class="story-live-dot"></span> สายเรียกเข้า · <span id="rand-ev-caller">เพื่อน</span> <small id="rand-ev-role" style="opacity:0.75;"></small></div>
              <div id="rand-ev-title" style="font-weight:700; font-size:13.5px; color:#1b1e22;"></div>
            </div>
          </div>
          <div id="rand-ev-desc" style="font-size:12px; color:#444b52; margin:4px 0 8px;"></div>
          <div style="display:flex; gap:8px; justify-content:flex-end;">
            <button class="home-up-btn secondary" id="btn-rand-no" style="touch-action:manipulation; padding:7px 14px;">วางสาย</button>
            <button class="home-up-btn" id="btn-rand-yes" style="touch-action:manipulation; padding:7px 14px; background:#1e563b;">รับสายเลย!</button>
          </div>
        </div>

        <!-- Smartphone OS Apps Hub Modal (v75: Bank / Social Feed / Weather & Ghost Radar) -->
        <div class="modal-scrim hidden" id="social-scrim">
          <div class="bag-layout" style="max-width:680px;">
            <div class="modal-top">
              <div class="modal-title">มือถือ OS · ธนาคาร · ทางไกลแกรม · เรดาร์ผี</div>
              <button class="modal-close-btn" id="social-close">[Esc] ปิด</button>
            </div>
            <div id="social-body"></div>
          </div>
        </div>

        <!-- Unified Life-Sim Hub Modal (Pet / Business & Garden / Date & Outfits / Festivals & Achievements) -->
        <div class="modal-scrim hidden" id="life-hub-scrim">
          <div class="bag-layout" style="max-width:740px;">
            <div class="modal-top">
              <div class="modal-title">ชีวิต &amp; ธุรกิจ · ทางหลวง 104</div>
              <button class="modal-close-btn" id="life-hub-close">[Esc] ปิด</button>
            </div>
            <div id="life-hub-body"></div>
          </div>
        </div>

        <!-- Home Kitchen Cooking Modal -->
        <div class="modal-scrim hidden" id="home-cook-scrim">
          <div class="bag-layout" style="max-width:660px;">
            <div class="modal-top">
              <div class="modal-title">ห้องครัวบ้านพัก · ทำอาหารกินเอง หรือห่อข้าวกล่องไปทำงาน</div>
              <button class="modal-close-btn" id="home-cook-close">[Esc] ปิด</button>
            </div>
            <div class="home-cook-body" id="home-cook-body"></div>
          </div>
        </div>

        <!-- Angry NPC Driver Road-Rage Card (Triggered when crashing into NPC traffic!) -->
        <div class="dialogue-card crash-card hidden" id="crash-card">
          <div class="dialogue-head">
            <div>
              <span class="dialogue-speaker" style="color:#c83226;" id="crash-name"></span>
              <span class="dialogue-role">เจ้าของรถคู่กรณี · เดินลงมาต่อว่า!</span>
            </div>
          </div>
          <div class="dialogue-body" id="crash-text"></div>
          <div class="crash-actions">
            <button class="btn-primary" style="padding:8px 16px; font-size:13px;" id="btn-crash-pay">ขอโทษ & จ่ายค่าซ่อม ฿200</button>
            <button class="dialogue-close" style="padding:8px 12px; border:1px solid #aaa;" id="btn-crash-flee">รีบขับหนี!</button>
          </div>
        </div>

        <!-- Mini-Mart Receipt Shop Modal -->
        <div class="modal-scrim hidden" id="shop-scrim">
          <div class="shop-layout">
            <div class="shop-shelves">
              <div class="modal-top">
                <div class="modal-title">มินิมาร์ท ชานเมือง · เลือกซื้อเสบียงและวัตถุดิบ</div>
                <button class="modal-close-btn" id="shop-close">[Esc] ออกร้าน</button>
              </div>
              <div class="shop-list" id="shop-list"></div>
            </div>
            <div class="receipt-slip">
              <div class="receipt-header">
                <div class="receipt-store">ใบเสร็จรับเงิน · มินิมาร์ท ชานเมือง</div>
                <div class="receipt-meta">ทางหลวงหมายเลข 104 · TAX INV</div>
              </div>
              <div class="receipt-lines" id="receipt-lines"></div>
              <div class="receipt-totals">
                <div class="big"><span>ยอดสุทธิ</span><span id="receipt-total">฿0</span></div>
                <div class="sub"><span>เงินในกระเป๋า</span><span id="receipt-wallet">฿3,500</span></div>
              </div>
              <button class="btn-checkout" id="btn-checkout">ชำระเงินและเก็บใส่รถ</button>
            </div>
          </div>
        </div>

        <!-- Inventory Bag, Landmarks & Polaroid Photo Album Modal [I] -->
        <div class="modal-scrim hidden" id="bag-scrim">
          <div class="bag-panel">
            <div class="modal-top" style="border-color: rgba(27,30,34,0.16);">
              <div class="modal-title">กระเป๋าเสบียงและสมุดเดินทาง · <span id="bag-wallet">฿3,500</span></div>
              <button class="modal-close-btn" id="bag-close">[I / Esc] ปิด</button>
            </div>
            <div style="font-size:12px; color:#5a5f64;">คลิกที่อาหารหรือเครื่องดื่มเพื่อทาน/ดื่มจริง · กด [B] กางเต็นท์ก่อกองไฟ · กด [P] ถ่ายรูปโพลารอยด์</div>
            <div class="bag-grid" id="bag-grid"></div>
            <div class="landmark-stamps" id="bag-stamps"></div>
            <div class="polaroid-section">
              <div class="polaroid-head">อัลบั้มภาพโพลารอยด์ระหว่างทาง</div>
              <div class="polaroid-strip" id="bag-photos"></div>
            </div>
          </div>
        </div>

        <!-- 360° Live Vehicle Customization Garage Modal [U] -->
        <div class="garage-scrim hidden" id="garage-scrim">
          <div class="garage-drawer">
            <div class="modal-top">
              <div class="modal-title">อู่แต่งรถ 360°</div>
              <button class="modal-close-btn" id="garage-close">[U / Esc] เสร็จสิ้น</button>
            </div>
            <div class="garage-body" id="garage-body"></div>
          </div>
        </div>

        <!-- Campfire Cooking Modal -->
        <div class="modal-scrim hidden" id="cook-scrim">
          <div class="cook-panel">
            <div class="modal-top" style="border-color: rgba(27,30,34,0.16);">
              <div class="modal-title">ทำอาหารหน้ากองไฟ</div>
              <button class="modal-close-btn" id="cook-close">[Esc] ปิด</button>
            </div>
            <div id="cook-body"></div>
          </div>
        </div>

        <!-- Interactive Coastal Fishing Mini-Game Modal -->
        <div class="modal-scrim hidden" id="fish-scrim">
          <div class="cook-panel">
            <div class="modal-top" style="border-color: rgba(27,30,34,0.16);">
              <div class="modal-title">ตกปลาทะเลอ่าวไทย</div>
              <button class="modal-close-btn" id="fish-close">[Esc] ปิด</button>
            </div>
            <div id="fish-body"></div>
          </div>
        </div>

        <!-- LIVE 3D Interactive Real-Vehicle Car Wash Overlay (Hose -> Sponge -> Rinse directly on YOUR 3D car!) -->
        <div class="carwash-live-scrim hidden" id="carwash-scrim">
          <div id="carwash-body"></div>
        </div>

        <!-- In-Car Dashboard Smartphone GPS Mount (Click or Press [M] to Pin Route) -->
        <aside class="phone-dash hidden" id="phone-dash" title="กด [M] เพื่อเปิดแผนที่ปักหมุดนำทาง">
          <div class="phone-dash-screen">
            <canvas id="mini-gps-canvas" width="220" height="160"></canvas>
          </div>
          <div class="phone-dash-bar">
            <span class="phone-dash-dest" id="phone-dash-dest">ปักหมุด [M]</span>
            <span class="phone-dash-dist" id="phone-dash-dist">--</span>
          </div>
        </aside>

        <!-- Handcrafted Thai Highway 104 Road-Atlas & Dispatch Folio [M] -->
        <div class="modal-scrim hidden" id="phone-scrim">
          <div class="phone-device">
            <div class="atlas-topbar">
              <div class="atlas-topbar-left">
                <span class="atlas-shield">104</span>
                <span class="phone-app-title">แผนที่ทางหลวง ๑๐๔</span>
                <span class="atlas-topbar-sub">แตะบนแผนที่เพื่อปักหมุด · 3.4 กม.</span>
              </div>
              <button class="atlas-close-btn" id="phone-close">ปิด [M]</button>
            </div>

            <div class="atlas-body">
              <div class="phone-map-col">
                <div class="phone-map-wrap">
                  <canvas id="full-gps-canvas" width="440" height="520"></canvas>
                </div>
              </div>

              <div class="phone-side">
                <div class="atlas-tabs" role="tablist">
                  <button class="atlas-tab active" id="atlas-tab-dest" type="button">จุดหมายตามทาง</button>
                  <button class="atlas-tab" id="atlas-tab-act" type="button">ภารกิจ &amp; บริการ</button>
                </div>

                <div class="atlas-pane" id="atlas-pane-dest">
                  <div class="phone-dest-list" id="phone-dest-list"></div>
                  <div id="phone-fast-travel" class="atlas-fast-travel"></div>
                  <button class="atlas-clear-row" id="phone-clear-pin">ยกเลิกหมุดนำทางปัจจุบัน</button>
                </div>

                <div class="atlas-pane hidden" id="atlas-pane-act">
                  <div class="atlas-ledger">
                    <button class="atlas-row" id="phone-tow-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ภารกิจรถยก ลากรถเสียข้างทาง</span>
                        <span class="atlas-row-sub">ขับไปเกี่ยวรถเสียแล้วลากกลับปั๊ม/อู่ซ่อม</span>
                      </span>
                      <span class="atlas-row-tag">+฿1,450–1,750</span>
                    </button>
                    <button class="atlas-row" id="phone-bank-social">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ธนาคาร &amp; ทางไกลแกรม &amp; เรดาร์ผี</span>
                        <span class="atlas-row-sub">ฝากรับดอกเบี้ย +5% · โพสต์รูปจาก [I] · เช็กผีคืนนี้</span>
                      </span>
                      <span class="atlas-row-tag">มือถือ OS</span>
                    </button>
                    <button class="atlas-row" id="phone-carnival">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">งานวัดกลางคืน · ปาลูกโป่ง &amp; ซื้อหวย 2 ตัว</span>
                        <span class="atlas-row-sub">ปาลูกโป่งลุ้นตุ๊กตา &amp; รางวัลเงินสด · หวยออก 06:30 น.</span>
                      </span>
                      <span class="atlas-row-tag">ลุ้นโชค</span>
                    </button>
                    <button class="atlas-row" id="phone-pitstop">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ซ่อมรถเอง Pit Stop (มินิเกมช่าง)</span>
                        <span class="atlas-row-sub">ขันน็อตล้อ · เติมลมยาง · เปลี่ยนน้ำมันเครื่อง</span>
                      </span>
                      <span class="atlas-row-tag">฿90</span>
                    </button>
                    <button class="atlas-row" id="phone-party">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ปาร์ตี้หมูกระทะกับแก๊งที่บ้าน</span>
                        <span class="atlas-row-sub">ดึงหมู/เนื้อจากกระติกหรือตู้เย็น ชนแก้วกับมิน·บาส·เมย์</span>
                      </span>
                      <span class="atlas-row-tag">ปาร์ตี้</span>
                    </button>
                    <button class="atlas-row" id="phone-fridge">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ตู้เย็นบ้าน (โอนของสลับกระติก)</span>
                        <span class="atlas-row-sub">จัดเรียงเสบียง &amp; ย้ายของสดไปกระติกท้ายรถ</span>
                      </span>
                      <span class="atlas-row-tag">จัดของ</span>
                    </button>
                    <button class="atlas-row" id="phone-life-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ชีวิต &amp; ธุรกิจ (สัตว์เลี้ยง/ลงทุน/เดต/ชุด/เทศกาล)</span>
                        <span class="atlas-row-sub">รับเลี้ยงหมาแมว แต่งสวน ชวนน้องมินเดต ซื้อหุ้นธุรกิจ</span>
                      </span>
                      <span class="atlas-row-tag">เปิดศูนย์</span>
                    </button>
                    <button class="atlas-row" id="phone-home-upgrade">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ตกแต่ง &amp; อัปเกรดบ้าน 2 ชั้น</span>
                        <span class="atlas-row-sub">ซื้อครัวเชฟ โซฟา ทีวี น้ำอุ่น เตียงคู่ ระเบียงชมวิว</span>
                      </span>
                      <span class="atlas-row-tag">แต่งบ้าน</span>
                    </button>
                    <button class="atlas-row" id="phone-taxi-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">อาชีพขับแท็กซี่ / รับส่งผู้โดยสาร</span>
                        <span class="atlas-row-sub">ขับรถนิ่มๆ พาชาวบ้านและนักท่องเที่ยวไปส่งปลายทาง</span>
                      </span>
                      <span class="atlas-row-tag">+฿390–1,380</span>
                    </button>
                    <button class="atlas-row" id="phone-food-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">อาชีพส่งอาหารเดลิเวอรี่ด่วน</span>
                        <span class="atlas-row-sub">ส่งของกินและกาแฟดริปร้อนๆ ให้ทันเวลา</span>
                      </span>
                      <span class="atlas-row-tag">+฿310–680</span>
                    </button>
                    <button class="atlas-row" id="phone-freight-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">อาชีพขนส่งสินค้า &amp; วัสดุก่อสร้าง</span>
                        <span class="atlas-row-sub">งานขนของหนักข้ามดอย ค่าจ้างสูง</span>
                      </span>
                      <span class="atlas-row-tag">+฿880–1,550</span>
                    </button>
                    <button class="atlas-row" id="phone-job-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">รับงานส่งพัสดุชาวบ้าน</span>
                        <span class="atlas-row-sub">ขับส่งพัสดุตามเส้นทางหลวง 104</span>
                      </span>
                      <span class="atlas-row-tag">+฿420–950</span>
                    </button>
                    <button class="atlas-row" id="phone-contraband-btn">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">งานลับ · ขนแป้งสาลีไม่เสียภาษี</span>
                        <span class="atlas-row-sub">ค่าจ้างสูงแต่เสี่ยงโดนด่านตรวจยึดของ</span>
                      </span>
                      <span class="atlas-row-tag warn">+฿2,400</span>
                    </button>
                    <button class="atlas-row" id="phone-police-duty">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">สมัครตำรวจทางหลวง 191</span>
                        <span class="atlas-row-sub">ขับรถกระบะตำรวจไล่ล่าชนคนร้ายให้คว่ำ</span>
                      </span>
                      <span class="atlas-row-tag">สายตรวจ</span>
                    </button>
                    <button class="atlas-row" id="phone-call-gf">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">เรียกน้องมินขึ้นรถ (แฟนสาว)</span>
                        <span class="atlas-row-sub">มานั่งเบาะข้างคนขับ · แตะที่ตัวแฟนเพื่อจุ๊บได้</span>
                      </span>
                      <span class="atlas-row-tag">ขึ้นรถ</span>
                    </button>
                    <button class="atlas-row" id="phone-call-friends">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">ชวนเพื่อนออกทริป (ไอ้บาส &amp; พี่เมย์)</span>
                        <span class="atlas-row-sub">รับเพื่อนที่บ้านขึ้นเบาะหลัง ไปเที่ยวถ่ายรูปยกแก๊ง</span>
                      </span>
                      <span class="atlas-row-tag">ชวนแก๊ง</span>
                    </button>
                    <button class="atlas-row" id="phone-fuel-rescue">
                      <span class="atlas-row-copy">
                        <span class="atlas-row-title">เรียกพี่วินส่งน้ำมันฉุกเฉิน</span>
                        <span class="atlas-row-sub">เติมน้ำมันด่วน +45% กลางทาง</span>
                      </span>
                      <span class="atlas-row-tag">฿150</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Settings Modal (Accessible from BOTH Title Screen & In-Game [O]) -->
      <div class="modal-scrim hidden" id="settings-scrim">
        <div class="settings-panel">
          <div class="modal-top">
            <div class="modal-title">ตั้งค่าเกม</div>
            <button class="modal-close-btn" id="settings-close">[Esc] ปิด</button>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>ความละเอียดกราฟิก</span>
              <span class="setting-val" id="q-desc">กลาง</span>
            </div>
            <div class="quality-seg">
              <button class="q-btn" data-q="low">ต่ำ (ลื่นสุด)</button>
              <button class="q-btn" data-q="medium">กลาง</button>
              <button class="q-btn" data-q="high">สูง (เงาชัด)</button>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>สภาพอากาศ (Weather)</span>
            </div>
            <div class="quality-seg" style="grid-template-columns: repeat(3, 1fr);">
              <button class="q-btn w-btn" data-w="sunny">แดดใส</button>
              <button class="q-btn w-btn" data-w="cloudy">เมฆครึ้ม</button>
              <button class="q-btn w-btn" data-w="rain">ฝนตก</button>
              <button class="q-btn w-btn" data-w="storm">พายุฟ้าผ่า</button>
              <button class="q-btn w-btn" data-w="mist">หมอกดอย</button>
              <button class="q-btn w-btn" data-w="snow">หิมะตก</button>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>ข้ามช่วงเวลา (Time of Day)</span>
            </div>
            <div class="quality-seg" style="grid-template-columns: repeat(4, 1fr);">
              <button class="q-btn" data-tod="6.5">เช้า</button>
              <button class="q-btn" data-tod="12.0">เที่ยง</button>
              <button class="q-btn" data-tod="17.75">เย็น</button>
              <button class="q-btn" data-tod="21.0">กลางคืน</button>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>โทนสีภาพ (Color Grading)</span>
            </div>
            <div class="quality-seg">
              <button class="q-btn c-btn" data-cp="natural">ธรรมชาติ</button>
              <button class="q-btn c-btn" data-cp="warm_film">ฟิล์มโกดัก</button>
              <button class="q-btn c-btn" data-cp="cinematic_dusk">ภาพยนตร์</button>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>มุมมองกว้างในรถ (Cockpit FOV)</span>
              <span class="setting-val" id="val-fov">74°</span>
            </div>
            <input type="range" min="55" max="95" step="1" value="74" class="vol-slider" id="range-fov" />
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>ระบบเกียร์ (Transmission)</span>
            </div>
            <div class="quality-seg" style="grid-template-columns: repeat(2, 1fr);">
              <button class="q-btn tr-btn" data-tr="auto">ออโต้ (Auto)</button>
              <button class="q-btn tr-btn" data-tr="manual">เกียร์ธรรมดา (Q / E)</button>
            </div>
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>ความไวพวงมาลัย (Steering Sensitivity)</span>
              <span class="setting-val" id="val-steer">1.00x</span>
            </div>
            <input type="range" min="0.6" max="1.5" step="0.05" value="1.0" class="vol-slider" id="range-steer" />
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>เสียงหลัก</span>
              <span class="setting-val" id="val-master">75%</span>
            </div>
            <input type="range" min="0" max="100" value="75" class="vol-slider" id="range-master" />
          </div>

          <div class="setting-group">
            <div class="setting-label">
              <span>เสียงเครื่องยนต์และรถ</span>
              <span class="setting-val" id="val-engine">75%</span>
            </div>
            <input type="range" min="0" max="100" value="75" class="vol-slider" id="range-engine" />
          </div>

          <div class="setting-group">
            <label class="mute-toggle">
              <input type="checkbox" id="check-mute" />
              <span>ปิดเสียงทั้งหมด</span>
            </label>
            <label class="mute-toggle" style="margin-top:6px;">
              <input type="checkbox" id="check-sandbox" />
              <span>ปลดล็อกรถทุกคันฟรี (โหมด Sandbox)</span>
            </label>
            <label class="mute-toggle" style="margin-top:6px;">
              <input type="checkbox" id="check-ghosts" />
              <span>โหมดผีหลอกกลางคืน (20:00–04:30 น.)</span>
            </label>
            <label class="mute-toggle" style="margin-top:6px;">
              <input type="checkbox" id="check-autoweather" />
              <span>สุ่มเปลี่ยนสภาพอากาศอัตโนมัติ (แดด/ฝน/พายุ/หมอก/หิมะ)</span>
            </label>
          </div>

          <div class="setting-group" style="padding-top:10px; border-top:1px solid rgba(242,236,224,0.12); display:flex; flex-direction:row; gap:8px; flex-wrap:wrap;">
            <button class="q-btn" id="btn-cinematic-toggle" style="flex:1; border-color:#6bc5e8; color:#c8eefc;">โหมดชมวิว ซ่อนจอ [F2]</button>
            <button class="q-btn" id="btn-test-jumpscare" style="flex:1; border-color:#c83226; color:#f4a29b;">ทดสอบจั้มแสกร์ผี!</button>
            <button class="q-btn" id="btn-unstuck-car" style="flex:1;">ดึงรถกลับกลางถนน</button>
            <button class="btn-danger-ghost" id="btn-reset-save" style="flex:1;">รีเซ็ตเซฟเกม</button>
          </div>
          <div style="display:flex; gap:8px; margin-top:8px;">
            <button class="home-up-btn secondary" id="btn-export-save" style="flex:1; font-size:11.5px;">สำรองเซฟ (JSON)</button>
            <button class="home-up-btn secondary" id="btn-import-save" style="flex:1; font-size:11.5px;">กู้คืนเซฟ (JSON)</button>
          </div>
        </div>
      </div>
    `;

    this.titleEl = document.getElementById('title-screen')!;
    this.vehCards = this.root.querySelectorAll<HTMLButtonElement>('.veh-tab');
    this.vehCards.forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = btn.dataset.veh as VehicleId;
        this.onSelectVehicle(vid);
      });
    });
    this.hudLayer = document.getElementById('hud-layer')!;
    this.clockEl = document.getElementById('hud-clock')!;
    this.fpsEl = document.getElementById('hud-fps')!;
    this.walletEl = document.getElementById('hud-wallet')!;
    this.zoneEl = document.getElementById('hud-zone')!;
    this.journalWrap = document.getElementById('journal-wrap')!;
    this.journalPillText = document.getElementById('journal-pill-text')!;
    this.checklistEl = document.getElementById('checklist-el')!;
    this.heldBanner = document.getElementById('held-banner')!;
    this.heldText = document.getElementById('held-text')!;
    this.drowsyEl = document.getElementById('drowsy-vignette')!;
    this.drunkEl = document.getElementById('drunk-vignette')!;
    this.flashEl = document.getElementById('camera-flash')!;

    this.hungerFill = document.getElementById('bar-hunger')!;
    this.thirstFill = document.getElementById('bar-thirst')!;
    this.energyFill = document.getElementById('bar-energy')!;
    this.hygieneFill = document.getElementById('bar-hygiene')!;
    this.moodFill = document.getElementById('bar-mood')!;
    this.homeUpgradeScrim = document.getElementById('home-upgrade-scrim')!;
    this.homeUpgradeBodyEl = document.getElementById('home-upgrade-body')!;
    this.homeCookScrim = document.getElementById('home-cook-scrim')!;
    this.homeCookBodyEl = document.getElementById('home-cook-body')!;
    this.lifeHubScrim = document.getElementById('life-hub-scrim')!;
    this.lifeHubBodyEl = document.getElementById('life-hub-body')!;
    document.getElementById('life-hub-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('btn-hud-life')!.addEventListener('click', () => {
      gameStore.getState().openModal('life_hub');
    });
    this.coolerScrim = document.getElementById('cooler-scrim')!;
    this.coolerHostEl = document.getElementById('cooler-host')!;
    this.coolerToolbarEl = document.getElementById('cooler-toolbar')!;
    document.getElementById('cooler-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    const hudMenuBtn = document.getElementById('btn-hud-menu');
    const hudMenuDrawer = document.getElementById('hud-menu-drawer');
    const closeHudMenu = () => {
      hudMenuDrawer?.classList.add('hidden');
      if (hudMenuBtn) hudMenuBtn.textContent = 'เมนู ▾';
    };
    document.getElementById('btn-hud-map')?.addEventListener('click', (e) => {
      e.stopPropagation();
      closeHudMenu();
      gameStore.getState().openModal('phone');
    });
    hudMenuBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = hudMenuDrawer?.classList.contains('hidden');
      hudMenuDrawer?.classList.toggle('hidden', !willOpen);
      hudMenuBtn.textContent = willOpen ? 'ปิด ▴' : 'เมนู ▾';
    });
    hudMenuDrawer?.addEventListener('click', () => {
      closeHudMenu();
    });
    window.addEventListener('click', (e) => {
      if (
        hudMenuDrawer &&
        !hudMenuDrawer.classList.contains('hidden') &&
        !hudMenuDrawer.contains(e.target as Node) &&
        e.target !== hudMenuBtn
      ) {
        closeHudMenu();
      }
    });
    document.getElementById('btn-hud-cooler')!.addEventListener('click', () => {
      gameStore.getState().openModal('cooler');
    });
    this.fridgeScrim = document.getElementById('fridge-scrim')!;
    this.fridgeHostEl = document.getElementById('fridge-host')!;
    this.fridgeToolbarEl = document.getElementById('fridge-toolbar')!;
    document.getElementById('fridge-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    this.breathScrim = document.getElementById('breath-scrim')!;
    this.breathBodyEl = document.getElementById('breath-body')!;
    document.getElementById('breath-close')!.addEventListener('click', () => {
      this.stopBreathLoop();
      gameStore.getState().resolveBreathalyzer(false);
    });
    this.partyScrim = document.getElementById('party-scrim')!;
    this.partyBodyEl = document.getElementById('party-body')!;
    document.getElementById('party-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    this.pitScrim = document.getElementById('pit-scrim')!;
    this.pitBodyEl = document.getElementById('pit-body')!;
    document.getElementById('pit-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    this.carnivalScrim = document.getElementById('carnival-scrim')!;
    this.carnivalBodyEl = document.getElementById('carnival-body')!;
    this.weddingScrim = document.getElementById('wedding-scrim')!;
    this.weddingBodyEl = document.getElementById('wedding-body')!;
    this.randEvEl = document.getElementById('rand-event-card')!;
    document.getElementById('wedding-close')?.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    const handleAcceptCall = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (!gameStore.getState().randomEvent) return;
      gameStore.getState().acceptRandomEvent();
      this.randEvEl.classList.add('hidden');
    };
    const handleDismissCall = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      if (!gameStore.getState().randomEvent) return;
      gameStore.getState().dismissRandomEvent();
      this.randEvEl.classList.add('hidden');
    };
    this.randEvEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    this.randEvEl.addEventListener('pointerdown', (e) => e.stopPropagation());
    const btnRandYes = document.getElementById('btn-rand-yes');
    const btnRandNo = document.getElementById('btn-rand-no');
    btnRandYes?.addEventListener('click', handleAcceptCall);
    btnRandYes?.addEventListener('touchend', handleAcceptCall, { passive: false });
    btnRandNo?.addEventListener('click', handleDismissCall);
    btnRandNo?.addEventListener('touchend', handleDismissCall, { passive: false });
    // Guarantee #rand-event-card sits at top-level document.body above EVERY layer & HUD!
    if (this.randEvEl.parentElement !== document.body) {
      document.body.appendChild(this.randEvEl);
    }
    document.getElementById('btn-export-save')?.addEventListener('click', () => {
      const json = gameStore.getState().exportSaveJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `roadtrip104-save-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      gameStore.getState().showToast('สำรองเซฟ JSON เรียบร้อย!');
    });
    document.getElementById('btn-import-save')?.addEventListener('click', () => {
      const raw = window.prompt('วางข้อมูล JSON จากไฟล์สำรองเซฟเพื่อกู้คืน:');
      if (raw) gameStore.getState().importSaveJson(raw);
    });
    document.getElementById('carnival-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    this.socialScrim = document.getElementById('social-scrim')!;
    this.socialBodyEl = document.getElementById('social-body')!;
    document.getElementById('social-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('phone-bank-social')?.addEventListener('click', () => {
      gameStore.getState().openModal('social_os');
    });
    document.getElementById('phone-carnival')?.addEventListener('click', () => {
      gameStore.getState().openModal('carnival');
    });
    document.getElementById('phone-pitstop')?.addEventListener('click', () => {
      gameStore.getState().openModal('pitstop');
    });
    document.getElementById('phone-party')?.addEventListener('click', () => {
      gameStore.getState().openModal('mookratha_party');
    });
    document.getElementById('phone-fridge')?.addEventListener('click', () => {
      gameStore.getState().openModal('fridge');
    });
    // Guarantee zero softlocks on mobile: tapping the dark scrim outside ANY non-checkpoint modal closes it cleanly!
    [
      'home-upgrade-scrim',
      'home-cook-scrim',
      'cooler-scrim',
      'fridge-scrim',
      'party-scrim',
      'pit-scrim',
      'carnival-scrim',
      'social-scrim',
      'life-hub-scrim',
      'shop-scrim',
      'bag-scrim',
      'cook-scrim',
      'fish-scrim',
      'phone-scrim',
      'settings-scrim',
      'wedding-scrim',
    ].forEach((sid) => {
      const scrim = document.getElementById(sid);
      scrim?.addEventListener('click', (e) => {
        if (e.target === scrim) {
          gameStore.getState().closeModal();
        }
      });
    });
    const pvScrim = document.getElementById('photo-viewer-scrim');
    pvScrim?.addEventListener('click', (e) => {
      if (e.target === pvScrim) pvScrim.classList.add('hidden');
    });
    document.getElementById('phone-life-btn')!.addEventListener('click', () => {
      gameStore.getState().openModal('life_hub');
    });
    document.getElementById('phone-tow-btn')!.addEventListener('click', () => {
      gameStore.getState().startTowMission();
    });
    this.lifeOverlayEl = document.getElementById('life-activity-overlay')!;
    this.lifeOverlayTitle = document.getElementById('life-overlay-title')!;
    this.lifeOverlaySub = document.getElementById('life-overlay-sub')!;
    this.dlgSocialBar = document.getElementById('dlg-social-bar')!;
    this.dlgRelFill = document.getElementById('dlg-rel-fill')!;
    this.dlgRelLabel = document.getElementById('dlg-rel-label')!;

    this.dlgSocialBar.querySelectorAll<HTMLButtonElement>('.dlg-act-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const dlg = gameStore.getState().activeDialogue;
        if (!dlg?.npcId) return;
        const act = btn.dataset.soc as 'chat' | 'compliment' | 'gift';
        const res = gameStore.getState().interactWithNpc(dlg.npcId, dlg.name, act);
        gameStore.getState().setDialogue({
          ...dlg,
          text: res.reply,
        });
      });
    });

    document.getElementById('home-upgrade-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('home-cook-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('btn-hud-home')!.addEventListener('click', () => {
      gameStore.getState().openModal('home_upgrade');
    });
    document.getElementById('phone-home-upgrade')!.addEventListener('click', () => {
      gameStore.getState().openModal('home_upgrade');
    });
    document.getElementById('phone-taxi-btn')!.addEventListener('click', () => {
      gameStore.getState().startCareerJob('taxi');
    });
    document.getElementById('phone-food-btn')!.addEventListener('click', () => {
      gameStore.getState().startCareerJob('food_rider');
    });
    document.getElementById('phone-freight-btn')!.addEventListener('click', () => {
      gameStore.getState().startCareerJob('freight');
    });

    this.dashCluster = document.getElementById('dash-cluster')!;
    this.speedNeedle = document.getElementById('speed-needle') as unknown as SVGElement;
    this.rpmNeedle = document.getElementById('rpm-needle') as unknown as SVGElement;
    this.fuelBar = document.getElementById('fuel-bar') as unknown as SVGRectElement;
    this.speedDigital = document.getElementById('speed-digital')!;
    this.odometerEl = document.getElementById('odometer-el')!;
    this.gearBadge = document.getElementById('gear-badge')!;
    this.lampHead = document.getElementById('lamp-head')!;
    this.lampBrake = document.getElementById('lamp-brake')!;

    this.reticleEl = document.getElementById('reticle')!;
    this.promptEl = document.getElementById('interact-prompt')!;
    this.promptKey = document.getElementById('prompt-key')!;
    this.promptLabel = document.getElementById('prompt-label')!;
    this.promptSub = document.getElementById('prompt-sub')!;

    this.toastEl = document.getElementById('toast-slip')!;
    this.toastTitle = document.getElementById('toast-title')!;
    this.toastSub = document.getElementById('toast-sub')!;
    this.pointerHintEl = document.getElementById('pointer-hint')!;

    this.dialogueEl = document.getElementById('dialogue-card')!;
    this.dlgPortraitHost = document.getElementById('dlg-portrait-host')!;
    this.dialogueSpeaker = document.getElementById('dlg-speaker')!;
    this.dialogueRole = document.getElementById('dlg-role')!;
    this.dialogueBody = document.getElementById('dlg-body')!;

    this.storyScrimEl = document.getElementById('story-scrim')!;
    this.storyPortraitHost = document.getElementById('story-portrait-host')!;
    this.storyPhoneBadgeEl = document.getElementById('story-phone-badge')!;
    this.storySpeakerNameEl = document.getElementById('story-speaker-name')!;
    this.storySpeakerRoleEl = document.getElementById('story-speaker-role')!;
    this.storyChapterEl = document.getElementById('story-chapter')!;
    this.storyTitleEl = document.getElementById('story-title')!;
    this.storyBodyEl = document.getElementById('story-body')!;
    this.storyDotsEl = document.getElementById('story-dots')!;
    this.storyNextBtn = document.getElementById('btn-story-next') as HTMLButtonElement;

    document.getElementById('btn-story-replay')!.addEventListener('click', () => {
      this.portrait3D?.replayVoice();
    });
    document.getElementById('btn-story-skip')!.addEventListener('click', () => {
      this.finishOpeningStory();
    });
    this.storyNextBtn.addEventListener('click', () => {
      if (this.storyStepIdx < OPENING_STORY_SCENES.length - 1) {
        this.storyStepIdx++;
        this.renderStoryStep();
      } else {
        this.finishOpeningStory();
      }
    });
    document.getElementById('btn-title-story')!.addEventListener('click', () => {
      this.openOpeningStory(false);
    });
    this.crashCardEl = document.getElementById('crash-card')!;
    this.crashNameEl = document.getElementById('crash-name')!;
    this.crashTextEl = document.getElementById('crash-text')!;

    document.getElementById('btn-crash-pay')!.addEventListener('click', () => {
      const c = gameStore.getState().activeCrash;
      if (c) this.onSettleCrash?.(c.npcCarIndex);
      gameStore.getState().settleCrash();
    });
    document.getElementById('btn-crash-flee')!.addEventListener('click', () => {
      gameStore.getState().setCrash(null);
      if (this.onFleeCrash) {
        this.onFleeCrash();
      } else {
        gameStore.getState().showToast('คุณรีบขับหนีออกมาแล้ว!', 'เจ้าของรถตะโกนไล่หลังมา...');
      }
    });

    this.shopScrim = document.getElementById('shop-scrim')!;
    this.shopListEl = document.getElementById('shop-list')!;
    this.receiptLinesEl = document.getElementById('receipt-lines')!;
    this.receiptTotalEl = document.getElementById('receipt-total')!;
    this.receiptWalletEl = document.getElementById('receipt-wallet')!;

    this.bagScrim = document.getElementById('bag-scrim')!;
    this.bagGridEl = document.getElementById('bag-grid')!;
    this.bagWalletEl = document.getElementById('bag-wallet')!;
    this.bagStampsEl = document.getElementById('bag-stamps')!;
    this.bagPhotosEl = document.getElementById('bag-photos')!;

    this.garageScrim = document.getElementById('garage-scrim')!;
    this.garageBodyEl = document.getElementById('garage-body')!;
    this.cookScrim = document.getElementById('cook-scrim')!;
    this.cookBodyEl = document.getElementById('cook-body')!;
    this.fishScrim = document.getElementById('fish-scrim')!;
    this.fishBodyEl = document.getElementById('fish-body')!;
    this.carWashScrim = document.getElementById('carwash-scrim')!;
    this.carWashBodyEl = document.getElementById('carwash-body')!;
    this.policeStrobeEl = document.getElementById('police-strobe')!;
    this.policeBannerEl = document.getElementById('police-banner')!;
    this.policeBannerText = document.getElementById('police-banner-text')!;
    this.policeBannerFill = document.getElementById('police-banner-fill')!;
    this.dirtPillEl = document.getElementById('dirt-pill')!;
    this.raceBannerEl = document.getElementById('race-banner')!;
    this.policeDutyBarEl = document.getElementById('police-duty-bar')!;
    this.policeDutyTextEl = document.getElementById('pduty-text')!;
    this.policeDutyFillEl = document.getElementById('pduty-fill')!;
    this.policeDutyNextBtn = document.getElementById('pduty-next') as HTMLButtonElement;
    this.policeDutyNextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onPoliceDutyStart?.();
    });
    document.getElementById('pduty-exit')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onPoliceDutyExit?.();
    });
    this.photoStudioEl = document.getElementById('photo-studio-bar')!;
    this.vehStatusPillEl = document.getElementById('veh-status-pill')!;
    this.phoneFastTravelEl = document.getElementById('phone-fast-travel')!;
    this.chipTurnL = document.getElementById('btn-turn-l') as HTMLButtonElement;
    this.chipTurnR = document.getElementById('btn-turn-r') as HTMLButtonElement;
    this.chipTurnL.addEventListener('click', (e) => {
      e.stopPropagation();
      gameStore.getState().setTurnSignal('left');
    });
    this.chipTurnR.addEventListener('click', (e) => {
      e.stopPropagation();
      gameStore.getState().setTurnSignal('right');
    });
    document.getElementById('btn-hud-photo')!.addEventListener('click', () => {
      gameStore.getState().setPhotoMode(true);
    });
    document.getElementById('btn-photo-exit')!.addEventListener('click', () => {
      gameStore.getState().setPhotoMode(false);
    });
    document.getElementById('btn-photo-download')!.addEventListener('click', () => {
      this.onDownloadPostcard?.(gameStore.getState().photoFilter);
    });
    this.photoStudioEl.querySelectorAll<HTMLButtonElement>('.pf-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const f = b.dataset.pf as 'none' | 'film' | 'vintage' | 'bw';
        gameStore.getState().setPhotoFilter(f);
      });
    });
    this.jobHudEl = document.getElementById('job-hud')!;
    this.jobHudTitle = document.getElementById('job-hud-title')!;
    this.jobHudMeta = document.getElementById('job-hud-meta')!;
    this.jobHudFill = document.getElementById('job-hud-fill')!;
    this.bannerEl = document.getElementById('celebration-banner')!;
    this.bannerTagEl = document.getElementById('cel-tag')!;
    this.bannerTitleEl = document.getElementById('cel-title')!;
    this.bannerSubEl = document.getElementById('cel-sub')!;
    this.levelBadgeEl = document.getElementById('hud-level')!;
    this.rainGlassEl = document.getElementById('rain-glass')!;
    this.speedLinesEl = document.getElementById('speed-lines')!;
    this.driftPillEl = document.getElementById('drift-pill')!;
    this.polaroidPopEl = document.getElementById('polaroid-pop')!;
    this.polaroidPopImg = document.getElementById('polaroid-pop-img') as HTMLImageElement;
    this.polaroidPopCap = document.getElementById('polaroid-pop-cap')!;
    this.polaroidPopEl.addEventListener('click', () => {
      if (this.lastPreviewPhoto) {
        this.polaroidPopEl.classList.add('hidden');
        this.openPhotoViewer(this.lastPreviewPhoto);
      }
    });
    this.photoViewerScrim = document.getElementById('photo-viewer-scrim')!;
    this.photoViewerImg = document.getElementById('photo-viewer-img') as HTMLImageElement;
    this.photoViewerTitle = document.getElementById('photo-viewer-title')!;
    this.photoViewerMeta = document.getElementById('photo-viewer-meta')!;
    this.photoViewerScrim.addEventListener('click', (e) => {
      if (e.target === this.photoViewerScrim) this.closePhotoViewerIfOpen();
    });
    document.getElementById('btn-pv-download')!.addEventListener('click', () => {
      if (this.viewingPhoto) this.downloadPolaroidPhoto(this.viewingPhoto);
    });
    document.getElementById('btn-pv-album')!.addEventListener('click', () => {
      this.closePhotoViewerIfOpen();
      gameStore.getState().openModal('inventory');
    });
    document.getElementById('btn-pv-delete')!.addEventListener('click', () => {
      if (this.viewingPhoto) {
        gameStore.getState().deletePhoto(this.viewingPhoto.id);
        this.closePhotoViewerIfOpen();
      }
    });
    document.getElementById('btn-pv-close')!.addEventListener('click', () => {
      this.closePhotoViewerIfOpen();
    });

    this.phoneDashEl = document.getElementById('phone-dash')!;
    this.radioPillEl = document.getElementById('hud-radio-pill')!;
    this.radioToggleBtn = document.getElementById('btn-radio-toggle') as HTMLButtonElement;
    this.radioStationEl = document.getElementById('btn-radio-next')!;
    this.chipCruise = document.getElementById('btn-chip-cruise') as HTMLButtonElement;
    this.chipHazard = document.getElementById('btn-chip-hazard') as HTMLButtonElement;
    this.btnGearDown = document.getElementById('btn-gear-down') as HTMLButtonElement;
    this.btnGearUp = document.getElementById('btn-gear-up') as HTMLButtonElement;
    this.btnGearDown.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onShiftGear?.(-1);
    });
    this.btnGearUp.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onShiftGear?.(1);
    });
    this.radioToggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onToggleRadio?.();
    });
    this.radioStationEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onNextRadio?.();
    });
    this.chipCruise.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onToggleCruise?.();
    });
    this.chipHazard.addEventListener('click', (e) => {
      e.stopPropagation();
      this.onToggleHazard?.();
    });
    this.phoneDashDestEl = document.getElementById('phone-dash-dest')!;
    this.phoneDashDistEl = document.getElementById('phone-dash-dist')!;
    this.phoneScrim = document.getElementById('phone-scrim')!;
    this.phoneDestListEl = document.getElementById('phone-dest-list')!;

    this.phoneGps = new PhoneGPSController(
      document.getElementById('mini-gps-canvas') as HTMLCanvasElement,
      document.getElementById('full-gps-canvas') as HTMLCanvasElement,
      (pin) => {
        gameStore.getState().setNavPin(pin);
        if (pin) {
          gameStore.getState().showToast(`ปักหมุดนำทาง: ${pin.label}`, 'ดูเส้นทางบนจอมือถือในรถได้เลย');
        }
      }
    );

    this.phoneDashEl.addEventListener('click', () => {
      gameStore.getState().openModal('phone');
    });
    document.getElementById('phone-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('phone-clear-pin')!.addEventListener('click', () => {
      gameStore.getState().setNavPin(null);
      gameStore.getState().showToast('ยกเลิกหมุดนำทางแล้ว');
    });
    const tabDest = document.getElementById('atlas-tab-dest');
    const tabAct = document.getElementById('atlas-tab-act');
    const paneDest = document.getElementById('atlas-pane-dest');
    const paneAct = document.getElementById('atlas-pane-act');
    const setAtlasTab = (mode: 'dest' | 'act') => {
      tabDest?.classList.toggle('active', mode === 'dest');
      tabAct?.classList.toggle('active', mode === 'act');
      paneDest?.classList.toggle('hidden', mode !== 'dest');
      paneAct?.classList.toggle('hidden', mode !== 'act');
    };
    tabDest?.addEventListener('click', () => setAtlasTab('dest'));
    tabAct?.addEventListener('click', () => setAtlasTab('act'));

    document.getElementById('phone-police-duty')?.addEventListener('click', () => {
      gameStore.getState().closeModal();
      this.onPoliceDutyStart?.();
    });
    document.getElementById('phone-call-gf')?.addEventListener('click', () => {
      gameStore.getState().closeModal();
      this.onCallGirlfriend?.();
    });
    document.getElementById('phone-call-friends')?.addEventListener('click', () => {
      gameStore.getState().closeModal();
      window.dispatchEvent(new CustomEvent('roadtrip:call-friends'));
    });

    // Mount crisp printed-directory Thai destination rows inside Highway 104 Atlas!
    this.phoneDestListEl.innerHTML = MAP_DESTINATIONS.map((d) => {
      const kmStr = d.z <= 0 ? 'กม. 0.0' : `กม. ${(d.z / 1000).toFixed(1)}`;
      return `
      <button class="phone-dest-btn" data-dest="${d.id}">
        <span class="dest-left"><span class="phone-dot" style="background:${d.color}"></span><span class="dest-name">${d.name}</span></span>
        <span class="dest-km">${kmStr} · ปักหมุด →</span>
      </button>`;
    }).join('');
    this.phoneDestListEl.querySelectorAll<HTMLButtonElement>('.phone-dest-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = MAP_DESTINATIONS.find((x) => x.id === btn.dataset.dest);
        if (d) {
          gameStore.getState().setNavPin({ label: d.name, x: d.x, z: d.z });
          gameStore.getState().showToast(`ตั้งหมุดนำทาง: ${d.name}`);
          gameStore.getState().closeModal();
        }
      });
    });

    this.settingsScrim = document.getElementById('settings-scrim')!;
    this.qualityBtns = this.root.querySelectorAll<HTMLButtonElement>('[data-q]');
    this.colorPresetBtns = this.root.querySelectorAll<HTMLButtonElement>('[data-cp]');
    this.fovRange = document.getElementById('range-fov') as HTMLInputElement;
    this.fovValEl = document.getElementById('val-fov')!;
    this.steerRange = document.getElementById('range-steer') as HTMLInputElement;
    this.steerValEl = document.getElementById('val-steer')!;
    this.cinematicRestoreBtn = document.getElementById('btn-cinematic-restore') as HTMLButtonElement;
    this.cinematicRestoreBtn.addEventListener('click', () => {
      gameStore.getState().toggleCinematicHud();
    });
    document.getElementById('btn-cinematic-toggle')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
      gameStore.getState().toggleCinematicHud();
    });
    this.masterRange = document.getElementById('range-master') as HTMLInputElement;
    this.engineRange = document.getElementById('range-engine') as HTMLInputElement;
    this.masterValEl = document.getElementById('val-master')!;
    this.engineValEl = document.getElementById('val-engine')!;
    this.muteCheck = document.getElementById('check-mute') as HTMLInputElement;
    this.sandboxCheck = document.getElementById('check-sandbox') as HTMLInputElement;
    this.ghostCheck = document.getElementById('check-ghosts') as HTMLInputElement;
    this.autoWeatherCheck = document.getElementById('check-autoweather') as HTMLInputElement;
    this.ghostChillEl = document.getElementById('ghost-chill')!;
    this.jumpscareEl = document.getElementById('jumpscare-overlay')!;
    this.jumpscareCanvas = document.getElementById('jumpscare-canvas') as HTMLCanvasElement;
    this.paintLongHairGhostPortrait(this.jumpscareCanvas);
    document.getElementById('btn-test-jumpscare')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
      this.onTestJumpscare?.();
    });
    this.weatherBtns = this.root.querySelectorAll<HTMLButtonElement>('[data-w]');
    this.weatherBtns.forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().setWeather(b.dataset.w as WeatherMode);
      });
    });
    this.transBtns = this.root.querySelectorAll<HTMLButtonElement>('[data-tr]');
    this.transBtns.forEach((b) => {
      b.addEventListener('click', () => {
        const mode = b.dataset.tr as 'auto' | 'manual';
        gameStore.getState().updateSettings({ transmission: mode });
        gameStore.getState().showToast(
          mode === 'manual' ? 'เปลี่ยนเป็นเกียร์ธรรมดา (Manual)!' : 'เปลี่ยนเป็นเกียร์ออโต้ (Auto)',
          mode === 'manual' ? 'กด [Shift] เพิ่มเกียร์ · [Q] ลดเกียร์ · มีจังหวะกระตุกสมจริง!' : ''
        );
      });
    });
    this.sandboxCheck.addEventListener('change', () => {
      gameStore.getState().updateSettings({ sandboxFreeVehicles: this.sandboxCheck.checked });
    });
    this.ghostCheck.addEventListener('change', () => {
      gameStore.getState().updateSettings({ nightGhosts: this.ghostCheck.checked });
    });
    this.autoWeatherCheck.addEventListener('change', () => {
      gameStore.getState().updateSettings({ autoWeather: this.autoWeatherCheck.checked });
    });
    document.getElementById('phone-job-btn')!.addEventListener('click', () => {
      gameStore.getState().startDeliveryJob();
      gameStore.getState().closeModal();
    });
    document.getElementById('phone-contraband-btn')!.addEventListener('click', () => {
      gameStore.getState().startContrabandJob();
      gameStore.getState().closeModal();
    });
    document.getElementById('phone-fuel-rescue')!.addEventListener('click', () => {
      gameStore.getState().callMobileFuelRescue();
    });

    document.getElementById('btn-title-fs')!.addEventListener('click', () => toggleFullscreenMode());
    document.getElementById('btn-hud-fs')!.addEventListener('click', () => toggleFullscreenMode());
    document.getElementById('btn-hud-garage')!.addEventListener('click', () => {
      gameStore.getState().openModal('garage');
    });
    document.getElementById('btn-title-install')!.addEventListener('click', async () => {
      if (this.deferredInstallPrompt) {
        await this.deferredInstallPrompt.prompt();
        this.deferredInstallPrompt = null;
      } else {
        const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
        alert(
          isIos
            ? 'ติดตั้งบน iPhone/iPad: แตะปุ่ม "แชร์" ด้านล่างของ Safari แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"'
            : 'ติดตั้งเป็นแอป: เปิดเมนูเบราว์เซอร์ (⋮) แล้วเลือก "ติดตั้งแอป" หรือ "เพิ่มลงหน้าจอหลัก"'
        );
      }
    });
    document.getElementById('garage-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('cook-close')!.addEventListener('click', () => {
      this.stopGrillLoop();
      gameStore.getState().closeModal();
    });
    document.getElementById('fish-close')!.addEventListener('click', () => {
      this.stopFishLoop();
      gameStore.getState().closeModal();
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-tod]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().setTimeOfDay(parseFloat(b.dataset.tod!));
      });
    });
    document.getElementById('btn-unstuck-car')!.addEventListener('click', () => {
      this.onUnstuckCar?.();
      gameStore.getState().closeModal();
    });
    document.getElementById('btn-reset-save')!.addEventListener('click', () => {
      if (confirm('ต้องการล้างข้อมูลเซฟเกมและเริ่มทริปใหม่หรือไม่?')) {
        gameStore.getState().resetSave();
      }
    });

    document.getElementById('btn-title-settings')!.addEventListener('click', () => {
      gameStore.getState().openModal('settings');
    });
    document.getElementById('btn-hud-settings')!.addEventListener('click', () => {
      gameStore.getState().openModal('settings');
    });
    document.getElementById('settings-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });

    this.qualityBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.q as GraphicsQuality;
        gameStore.getState().updateSettings({ graphics: q });
      });
    });
    this.colorPresetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cp = btn.dataset.cp as ColorPreset;
        gameStore.getState().updateSettings({ colorPreset: cp });
      });
    });
    this.fovRange.addEventListener('input', () => {
      gameStore.getState().updateSettings({ cockpitFov: Number(this.fovRange.value) });
    });
    this.steerRange.addEventListener('input', () => {
      gameStore.getState().updateSettings({ steerSensitivity: Number(this.steerRange.value) });
    });
    this.masterRange.addEventListener('input', () => {
      gameStore.getState().updateSettings({ masterVolume: Number(this.masterRange.value) });
    });
    this.engineRange.addEventListener('input', () => {
      gameStore.getState().updateSettings({ engineVolume: Number(this.engineRange.value) });
    });
    this.muteCheck.addEventListener('change', () => {
      gameStore.getState().updateSettings({ muted: this.muteCheck.checked });
    });

    document.getElementById('btn-start')!.addEventListener('click', () => {
      // Always launch the voiced 5-scene Opening Road-Trip Story Cutscene (with instant 1-click "ข้ามบทนำ" button!)
      this.titleEl.classList.add('hidden');
      this.openOpeningStory(true);
    });
    this.pointerHintEl.addEventListener('click', () => {
      this.onResumePointer();
    });
    document.getElementById('dlg-close')!.addEventListener('click', () => {
      gameStore.getState().setDialogue(null);
    });
    document.getElementById('shop-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('bag-close')!.addEventListener('click', () => {
      gameStore.getState().closeModal();
    });
    document.getElementById('btn-checkout')!.addEventListener('click', () => {
      if (gameStore.getState().buyItems(this.shopCart)) {
        this.shopCart = {};
      }
    });
  }

  private renderShopModal(money: number, isMarket = false): void {
    const catalog = isMarket ? MARKET_CATALOG : SHOP_CATALOG;
    this.shopListEl.innerHTML = catalog.map((item) => {
      const q = this.shopCart[item.id] ?? 0;
      return `
        <div class="shop-row">
          <div>
            <div class="shop-item-name">${item.name}</div>
            <div class="shop-item-desc">${item.desc}</div>
          </div>
          <div class="shop-price">฿${item.price}</div>
          <div class="stepper">
            <button class="step-btn" data-act="dec" data-id="${item.id}">-</button>
            <span class="step-qty">${q}</span>
            <button class="step-btn" data-act="inc" data-id="${item.id}">+</button>
          </div>
        </div>`;
    }).join('');

    this.shopListEl.querySelectorAll<HTMLButtonElement>('.step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id!;
        const act = btn.dataset.act;
        const cur = this.shopCart[id] ?? 0;
        this.shopCart[id] = act === 'inc' ? Math.min(9, cur + 1) : Math.max(0, cur - 1);
        this.renderShopModal(gameStore.getState().money, isMarket);
      });
    });

    let total = 0;
    const lines: string[] = [];
    for (const item of catalog) {
      const q = this.shopCart[item.id] ?? 0;
      if (q > 0) {
        total += item.price * q;
        lines.push(`<div class="receipt-line"><span>${item.name} x${q}</span><span>฿${item.price * q}</span></div>`);
      }
    }
    this.receiptLinesEl.innerHTML =
      lines.length > 0
        ? lines.join('')
        : `<div style="color:#6d7278; font-size:12px; text-align:center; padding-top:28px;">ยังไม่ได้เลือกสินค้า</div>`;
    this.receiptTotalEl.textContent = `฿${total.toLocaleString()}`;
    this.receiptWalletEl.textContent = `฿${money.toLocaleString()}`;
  }

  private renderBagModal(s: GameState): void {
    this.bagWalletEl.textContent = `฿${s.money.toLocaleString()}`;
    if (s.inventory.length === 0) {
      this.bagGridEl.innerHTML = `<div style="grid-column:1/-1; color:#5a5f64; font-size:13px;">ยังไม่มีเสบียงในกระเป๋า — แวะซื้อได้ที่ มินิมาร์ท ชานเมือง</div>`;
    } else {
    this.bagGridEl.innerHTML = s.inventory
      .map((entry) => {
        const def =
          SHOP_CATALOG.find((x) => x.id === entry.itemId) ??
          MARKET_CATALOG.find((x) => x.id === entry.itemId);
        if (!def) return '';
          const isJerry = def.id === 'jerry_can';
          const usable = !!(def.hungerGain || def.thirstGain || def.energyGain || isJerry);
          return `
            <div class="bag-item">
              <div>
                <div style="font-size:13px; font-weight:700;">${def.name} <span style="font-family:var(--font-mono); color:#1e563b;">x${entry.qty}</span></div>
                <div style="font-size:11px; color:#5a5f64;">${def.desc}</div>
              </div>
              ${usable ? `<button class="bag-use-btn" data-use="${def.id}">${isJerry ? 'เติม +35%' : 'ทาน / ดื่ม'}</button>` : `<span style="font-size:11px; color:#6b7075;">วัตถุดิบ</span>`}
            </div>`;
        })
        .join('');
      this.bagGridEl.querySelectorAll<HTMLButtonElement>('.bag-use-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          gameStore.getState().useInventoryItem(btn.dataset.use!);
        });
      });
    }

    const mDone = s.visitedLandmarks.includes('mountain_overlook');
    const cDone = s.visitedLandmarks.includes('coastal_lighthouse');
    const tDone = s.visitedLandmarks.includes('thai_temple');
    const bDone = s.visitedLandmarks.includes('sunset_bay');
    const rDone = s.visitedLandmarks.includes('rice_village');
    const hDone = s.visitedLandmarks.includes('hilltop_camp');
    const kDone = s.visitedLandmarks.includes('koh_tangklai');
    this.bagStampsEl.innerHTML = `
      <span class="stamp-pill ${rDone ? 'stamped' : ''}">${rDone ? '✓ ' : ''}หมู่บ้านทุ่งนา</span>
      <span class="stamp-pill ${tDone ? 'stamped' : ''}">${tDone ? '✓ ' : ''}วัดผาสนธรรมาราม</span>
      <span class="stamp-pill ${mDone ? 'stamped' : ''}">${mDone ? '✓ ' : ''}จุดชมวิวผาสน</span>
      <span class="stamp-pill ${hDone ? 'stamped' : ''}">${hDone ? '✓ ' : ''}แคมป์ยอดดอย</span>
      <span class="stamp-pill ${cDone ? 'stamped' : ''}">${cDone ? '✓ ' : ''}แหลมประภาคาร</span>
      <span class="stamp-pill ${bDone ? 'stamped' : ''}">${bDone ? '✓ ' : ''}อ่าวใต้</span>
      <span class="stamp-pill ${kDone ? 'stamped' : ''}">${kDone ? '✓ ' : ''}เกาะทางไกล</span>
    `;

    const albumHead = this.bagScrim.querySelector('.polaroid-head');
    if (albumHead) {
      albumHead.textContent = `อัลบั้มภาพโพลารอยด์ในกระเป๋า (${s.photos.length} รูป) · คลิกดูใหญ่หรือดาวน์โหลดเก็บไว้ได้`;
    }

    if (s.photos.length === 0) {
      this.bagPhotosEl.innerHTML = `<div style="font-size:12px; color:#6d7278;">ยังไม่มีรูปถ่าย — ไปเช็กอินแลนด์มาร์ค [E] หรือกด [P] เพื่อถ่ายรูปเก็บไว้ในกระเป๋าและดาวน์โหลดได้เลย!</div>`;
    } else {
      this.bagPhotosEl.innerHTML = s.photos
        .map(
          (p) => `
          <div class="polaroid-card" data-view-photo="${p.id}">
            <img src="${p.dataUrl}" alt="${p.zone}" />
            <div class="polaroid-cap">${p.zone} · ${p.timeText}</div>
            <div class="polaroid-card-actions">
              <button class="pcard-btn" data-pview="${p.id}">ดูใหญ่</button>
              <button class="pcard-btn dl" data-pdl="${p.id}">ดาวน์โหลด</button>
            </div>
          </div>`
        )
        .join('');

      this.bagPhotosEl.querySelectorAll<HTMLElement>('[data-view-photo]').forEach((card) => {
        card.addEventListener('click', (e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          const id = Number(card.dataset.viewPhoto);
          const photo = gameStore.getState().photos.find((x) => x.id === id);
          if (photo) this.openPhotoViewer(photo);
        });
      });
      this.bagPhotosEl.querySelectorAll<HTMLButtonElement>('[data-pview]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const photo = gameStore.getState().photos.find((x) => x.id === Number(btn.dataset.pview));
          if (photo) this.openPhotoViewer(photo);
        });
      });
      this.bagPhotosEl.querySelectorAll<HTMLButtonElement>('[data-pdl]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const photo = gameStore.getState().photos.find((x) => x.id === Number(btn.dataset.pdl));
          if (photo) this.downloadPolaroidPhoto(photo);
        });
      });
    }
  }

  private renderGarageModal(s: GameState): void {
    const c = s.custom;
    const ic = s.interiorCustom;
    const isMoto = s.selectedVehicleId === 'moto';
    const vehBtns = (Object.keys(VEHICLE_CATALOG) as VehicleId[])
      .filter((id) => id !== 'police_pickup')
      .map((id) => {
        const owned = s.ownedVehicles.includes(id) || s.settings.sandboxFreeVehicles || VEHICLE_PRICES[id] === 0;
        const priceTag = owned ? '' : ` · ฿${VEHICLE_PRICES[id].toLocaleString()}`;
        return `<button class="g-chip ${s.selectedVehicleId === id ? 'active' : ''}" data-gveh="${id}">${VEHICLE_CATALOG[id].shortLabel}${priceTag}</button>`;
      })
      .join('');

    const paintDots = PAINT_SWATCHES.map(
      (sw) =>
        `<button class="swatch-dot ${c.paintHex === sw.hex ? 'active' : ''}" data-paint="${sw.hex}" title="${sw.name}" style="background:${sw.hex}"></button>`
    ).join('');

    const finishBtns: Array<[PaintFinish, string]> = [
      ['gloss', 'เงา'],
      ['metallic', 'เมทัลลิก'],
      ['matte', 'ด้าน'],
    ];

    const rimDots = RIM_SWATCHES.map(
      (sw) =>
        `<button class="swatch-dot ${c.rimHex === sw.hex ? 'active' : ''}" data-rim="${sw.hex}" title="${sw.name}" style="background:${sw.hex}"></button>`
    ).join('');

    const perfList: Array<[keyof typeof UPGRADE_PRICES, string]> = [
      ['turboBoost', 'เทอร์โบจูนเนอร์ (+24% ความเร็ว)'],
      ['engineTune', 'จูนกล่อง ECU Stage 2 (+14% แรงบิด)'],
      ['nitroKit', 'ชุดถัง NOS คู่โชว์ท้าย (+38% บูสต์แรง!)'],
      ['sportBrakes', 'ชุดเบรกจานใหญ่ 4 พอร์ต (+30% แรงเบรก)'],
      ['sportTires', 'ยางสปอร์ตเกาะถนน (+25% เข้าโค้ง)'],
      ['ecoTank', 'ถังน้ำมันแต่งประหยัด (-30% กินน้ำมัน)'],
      ['liftKit', 'ยกสูงช่วงล่าง (Lift Kit)'],
    ];
    const aeroList: Array<[keyof typeof UPGRADE_PRICES, string]> = [
      ['rearSpoiler', 'สปอยเลอร์หลัง GT Wing คาร์บอน'],
      ['hoodScoop', 'สกู๊ปฝากระโปรงเทอร์โบ (Intercooler)'],
      ['dualExhaust', 'ท่อไอเสียคู่ไทเทเนียมปลายรุ้ง'],
      ['roofRack', 'แร็คหลังคาเหล็ก + ยางอะไหล่'],
      ['sideSteps', 'บันไดข้าง & สเกิร์ตแต่งรอบคัน'],
      ['snorkel', 'สนอร์เกิ้ลท่อหายใจลุยน้ำข้างเสา A'],
      ['rooftopTent', 'เต็นท์พับบนหลังคา (Overland)'],
      ['sideAwning', 'กันสาดข้างรถแคมป์ปิ้ง'],
      ['spotlights', 'ไฟสปอตไลท์หลังคา 4 ดวง'],
      ['bullbar', 'กันชนเหล็กหน้า Off-Road'],
    ];
    const accList = [...perfList, ...aeroList];

    const renderInteriorSlot = <K extends keyof InteriorCustomConfig>(
      slot: K,
      title: string,
      items: Array<{ id: InteriorCustomConfig[K]; name: string; price: number; desc?: string }>
    ) => `
      <div class="g-sec">
        <div class="g-label">${title}</div>
        <div class="acc-toggle-list">
          ${items
            .map((it) => {
              const active = ic[slot] === it.id;
              const key = `${slot}:${it.id}`;
              const owned = it.price <= 0 || s.settings.sandboxFreeVehicles || s.ownedInteriorParts.includes(key);
              const badge = active
                ? 'ใส่อยู่ ✓'
                : owned
                  ? it.id === 'none' || it.id === 'off'
                    ? 'ถอดออก'
                    : 'เลือกใส่ (ฟรี)'
                  : `ซื้อ ฿${it.price.toLocaleString()}`;
              return `<button class="acc-toggle ${active ? 'on' : ''}" data-islot="${slot}" data-iid="${it.id}" data-iprice="${it.price}" data-iname="${it.name}">
                <span>${it.name}${it.desc ? ` <small style="opacity:0.7;">(${it.desc})</small>` : ''}</span>
                <span>${badge}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    const tabBarHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:8px; padding-bottom:8px; border-bottom:1px solid rgba(242,236,224,0.16);">
        <div class="g-chips">
          <button class="g-chip ${this.garageTab === 'exterior' ? 'active' : ''}" data-gtab="exterior">ตัวถัง</button>
          <button class="g-chip ${this.garageTab === 'aero' ? 'active' : ''}" data-gtab="aero">สมรรถนะ &amp; แอโร่</button>
          <button class="g-chip ${this.garageTab === 'stickers' ? 'active' : ''}" data-gtab="stickers">สติ๊กเกอร์</button>
          <button class="g-chip ${this.garageTab === 'lights' ? 'active' : ''}" data-gtab="lights">ไฟแต่ง</button>
          <button class="g-chip ${this.garageTab === 'cockpit' ? 'active' : ''}" data-gtab="cockpit">ภายใน</button>
          <button class="g-chip ${this.garageTab === 'decor' ? 'active' : ''}" data-gtab="decor">ของตั้ง/ห้อย</button>
        </div>
        ${
          !isMoto
            ? `<button class="g-chip ${s.garageViewMode === 'interior' ? 'active' : ''}" id="btn-garage-cam">
                ${s.garageViewMode === 'interior' ? 'ดูนอกรถ 360°' : 'ดูในรถ'}
              </button>`
            : ''
        }
      </div>
      ${
        !isMoto && s.garageViewMode === 'interior'
          ? `<div class="g-chips" style="margin-bottom:8px;">
              ${(
                [
                  ['overview', 'ภาพรวม'],
                  ['steering', 'พวงมาลัย'],
                  ['cluster', 'หน้าปัด'],
                  ['screen', 'จอกลาง'],
                  ['shifter', 'เกียร์'],
                  ['mirror', 'ของห้อย'],
                  ['cup', 'แก้วน้ำ'],
                  ['ornament', 'คอนโซล'],
                ] as Array<[GarageFocusPart, string]>
              )
                .map(
                  ([fp, lbl]) =>
                    `<button class="g-chip ${s.garageFocusPart === fp ? 'active' : ''}" data-gfocus="${fp}" style="font-size:10.5px; padding:3px 7px;">${lbl}</button>`
                )
                .join('')}
            </div>`
          : ''
      }
      <div style="font-size:11.5px; color:rgba(242,236,224,0.72); margin-bottom:10px;">
        เงินในกระเป๋า: <b style="color:#f4d37e;">฿${s.money.toLocaleString()}</b> · คลิกชิ้นไหนกล้องซูมให้เห็นชัดด้านซ้ายอัตโนมัติ
      </div>
    `;

    let tabBody = '';
    const renderExtStyleSection = (
      slot: 'headlightStyle' | 'underglowStyle' | 'taillightStyle' | 'roofLightStyle' | 'decalId' | 'windowStickerId',
      title: string,
      items: Array<{ id: string; name: string; price: number; color?: string; desc?: string }>
    ) => `
      <div class="g-sec">
        <div class="g-label">${title}</div>
        <div class="acc-toggle-list">
          ${items
            .map((it) => {
              const active = c[slot] === it.id;
              const owned = it.price <= 0 || s.settings.sandboxFreeVehicles || s.ownedParts.includes(`ext_${slot}:${it.id}`);
              const badge = active ? 'ใส่อยู่ ✓' : owned ? 'เลือกฟรี' : `ซื้อ ฿${it.price.toLocaleString()}`;
              const dot = it.color
                ? `<span style="display:inline-block; width:11px; height:11px; border-radius:2px; background:${it.color}; border:1px solid rgba(255,255,255,0.5); margin-right:6px; vertical-align:middle;"></span>`
                : '';
              return `<button class="acc-toggle ${active ? 'on' : ''}" data-eslot="${slot}" data-eid="${it.id}" data-eprice="${it.price}" data-ename="${it.name}">
                <span>${dot}${it.name}${it.desc ? ` <small style="opacity:0.7;">(${it.desc})</small>` : ''}</span>
                <span>${badge}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    const renderPartGroup = (title: string, list: Array<[keyof typeof UPGRADE_PRICES, string]>) => `
      <div class="g-sec">
        <div class="g-label">${title}</div>
        <div class="acc-toggle-list">
          ${list
            .map(([k, lbl]) => {
              const owned = s.ownedParts.includes(k) || s.settings.sandboxFreeVehicles;
              const on = !!c[k];
              const badge = owned ? (on ? 'ใส่อยู่ · กดถอด' : 'ถอดอยู่ · ใส่ฟรี') : `ซื้อ ฿${UPGRADE_PRICES[k].toLocaleString()}`;
              return `<button class="acc-toggle ${on ? 'on' : ''}" data-acc="${k}">
                <span>${lbl}</span>
                <span>${badge}</span>
              </button>`;
            })
            .join('')}
        </div>
      </div>
    `;

    if (this.garageTab === 'exterior') {
      tabBody = `
        <div class="g-sec">
          <div class="g-label">โชว์รูมรถ (6 รุ่น · ซื้อด้วย ฿ หรือเปิดโหมดฟรีในตั้งค่า)</div>
          <div class="g-chips">${vehBtns}</div>
        </div>
        <div class="g-sec">
          <div class="g-label">สีตัวถัง (12 เฉดสี)</div>
          <div class="swatch-grid">${paintDots}</div>
          <div class="g-chips" style="margin-top:8px;">
            ${finishBtns
              .map(
                ([f, lbl]) =>
                  `<button class="g-chip ${c.finish === f ? 'active' : ''}" data-fin="${f}">${lbl}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="g-sec">
          <div class="g-label">สีล้อแม็ก (6 เฉดสี)</div>
          <div class="swatch-grid">${rimDots}</div>
        </div>
        <div class="g-sec">
          <div class="g-label">ซ่อมบำรุง &amp; บัตรทางด่วน Easy Pass</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="g-chip" id="btn-repair-car" ${s.vehicleHealth >= 99 ? 'disabled style="opacity:0.45"' : ''}>
              ซ่อมสภาพรถ (${s.vehicleHealth}% → 100% · ฿180)
            </button>
            <button class="g-chip ${s.hasEasyPass ? 'active' : ''}" id="btn-buy-easypass">
              ${s.hasEasyPass ? 'มีบัตร Easy Pass แล้ว ✓' : 'ซื้อบัตร Easy Pass (฿250)'}
            </button>
          </div>
        </div>
        <div class="g-sec">
          <div class="g-label">ป้ายทะเบียนรถไทย 3D (เห็นจริงหน้า-หลังรถ)</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <input type="text" id="inp-plate-text" maxlength="10" value="${s.licensePlate.text}" class="plate-input" placeholder="กข 104" />
            <select id="sel-plate-prov" class="plate-input">
              ${THAI_PROVINCES.map((p) => `<option value="${p}" ${s.licensePlate.province === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
            <button class="g-chip ${s.licensePlate.goldStyle ? 'active' : ''}" id="btn-plate-gold">
              ${s.licensePlate.goldStyle ? 'ป้ายทองประมูล ✓' : 'ป้ายขาวปกติ'}
            </button>
          </div>
        </div>
        <div class="g-sec">
          <div class="g-label">เสียงแตรรถ (กดเลือกเพื่อทดลองฟังเสียง!)</div>
          <div class="g-chips">
            ${(
              [
                ['standard', 'แตรมาตรฐาน'],
                ['airhorn', 'แตรลมรถบรรทุก'],
                ['samcha', 'แตรสามช่าไทย!'],
              ] as Array<[HornType, string]>
            )
              .map(
                ([ht, lbl]) =>
                  `<button class="g-chip ${s.hornType === ht ? 'active' : ''}" data-horn="${ht}">${lbl}</button>`
              )
              .join('')}
          </div>
        </div>
      `;
    } else if (this.garageTab === 'aero') {
      tabBody = isMoto
        ? `<div class="g-sec" style="font-size:12px; color:rgba(242,236,224,0.65);">มอเตอร์ไซค์ทัวร์ริ่งมาพร้อมกระเป๋าอลูมิเนียมข้างคู่ตัวแล้ว</div>`
        : `${
            accList.some(([k]) => !!c[k])
              ? `<div style="display:flex; justify-content:flex-end; margin-bottom:6px;"><button class="g-chip" id="btn-remove-all-parts" style="padding:3px 9px; font-size:10.5px; border-color:#f09574; color:#f09574;">ถอดของแต่งภายนอกทั้งหมด</button></div>`
              : ''
          }
          ${renderPartGroup('เครื่องยนต์ & ช่วงล่าง (มีผลกับฟิสิกส์ขับจริง!)', perfList)}
          ${renderPartGroup('บอดี้พาร์ท แอโร่ & แคมป์ปิ้ง 3D', aeroList)}`;
    } else if (this.garageTab === 'stickers') {
      const placeBtns: Array<[DecalPlacement, string]> = [
        ['both_doors', 'ข้างประตู 2 ฝั่ง'],
        ['hood_only', 'ฝากระโปรงหน้า'],
        ['full_wrap', 'ทั้งคัน (ข้าง+หน้า)'],
      ];
      tabBody = isMoto
        ? `<div class="g-sec" style="font-size:12px; color:rgba(242,236,224,0.65);">สติ๊กเกอร์ตัวถัง &amp; กระจกหน้าใช้ได้กับรถยนต์ 4 ล้อทุกรุ่น</div>`
        : `<div class="g-sec">
            <div class="g-label">ตำแหน่งติดสติ๊กเกอร์ &amp; สีเน้นลาย</div>
            <div class="g-chips" style="margin-bottom:8px;">
              ${placeBtns
                .map(
                  ([p, lbl]) =>
                    `<button class="g-chip ${(c.decalPlacement || 'both_doors') === p ? 'active' : ''}" data-dplace="${p}">${lbl}</button>`
                )
                .join('')}
            </div>
            <div class="swatch-grid">
              ${DECAL_ACCENTS.map(
                (sw) =>
                  `<button class="swatch-dot ${(c.decalAccentHex || '#f2ece0') === sw.hex ? 'active' : ''}" data-daccent="${sw.hex}" title="${sw.name}" style="background:${sw.hex}"></button>`
              ).join('')}
            </div>
          </div>
          ${renderExtStyleSection('decalId', 'สติ๊กเกอร์ & ลายแต่งตัวถัง 3D (10 ลาย)', VEHICLE_DECALS)}
          ${renderExtStyleSection('windowStickerId', 'สติ๊กเกอร์คาดบนกระจกหน้า (Sunstrip · 6 ลาย)', WINDOW_STICKERS)}`;
    } else if (this.garageTab === 'lights') {
      tabBody = `
        <div class="g-sec" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <span style="font-size:11.5px; color:rgba(242,236,224,0.8);">ลองเปิดไฟรถเพื่อเช็กลำแสง &amp; สีจริงได้ทันที!</span>
          <button class="g-chip ${s.headlights ? 'active' : ''}" id="btn-garage-toggle-hl">${s.headlights ? 'ไฟหน้า: เปิดอยู่ ✓' : 'กดเปิดไฟหน้าทดลอง [L]'}</button>
        </div>
        ${renderExtStyleSection('headlightStyle', 'ไฟหน้า & สีลำแสง Volumetric (7 แบบ)', HEADLIGHT_STYLES)}
        ${renderExtStyleSection('underglowStyle', 'ไฟนีออนใต้ท้องรถ Underglow (7 แบบ)', UNDERGLOW_STYLES)}
        ${
          !isMoto
            ? renderExtStyleSection('taillightStyle', 'ไฟท้าย & แถบ LED Light Bar (5 แบบ)', TAILLIGHT_STYLES) +
              renderExtStyleSection('roofLightStyle', 'ไฟราวหลังคา / สปอตไลท์ / ไฟกู้ภัย (4 แบบ)', ROOF_LIGHT_STYLES)
            : ''
        }
      `;
    } else if (this.garageTab === 'cockpit') {
      tabBody = isMoto
        ? `<div class="g-sec" style="font-size:12.5px; color:rgba(242,236,224,0.75);">เปลี่ยนเป็นรถยนต์ 4 ล้อเพื่อแต่งพวงมาลัย จอกลาง หน้าปัด คอนโซล และหัวเกียร์ 3D ได้ครบทุกชิ้น</div>`
        : [
            renderInteriorSlot('steeringStyle', 'พวงมาลัย 3D (เปลี่ยนทรง & ความคมการเลี้ยว)', STEERING_STYLE_CATALOG),
            renderInteriorSlot('screenStyle', 'อัปเกรดจอกลางอินโฟเทนเมนท์ (8" / 12" / Pro CarPlay + วัดบูสต์ / 90s)', SCREEN_STYLE_CATALOG),
            renderInteriorSlot('clusterStyle', 'เปลี่ยนหน้าปัดเรือนไมล์ (OLED / ซิ่งแดง / นีออนฟ้า / เรโทร)', CLUSTER_STYLE_CATALOG),
            renderInteriorSlot('consoleTrim', 'เปลี่ยนวัสดุคอนโซลรถ & แผงเกียร์', CONSOLE_TRIM_CATALOG),
            renderInteriorSlot('shifterStyle', 'เปลี่ยนหัวเกียร์ & ตัววางเกียร์ 3D', SHIFTER_STYLE_CATALOG),
            renderInteriorSlot('ambientColor', 'ไฟ Ambient Light สร้างบรรยากาศในห้องโดยสาร', AMBIENT_COLOR_CATALOG),
          ].join('');
    } else {
      tabBody = isMoto
        ? `<div class="g-sec" style="font-size:12.5px; color:rgba(242,236,224,0.75);">เปลี่ยนเป็นรถยนต์ 4 ล้อเพื่อเลือกของห้อยกระจก แก้วน้ำ และของตั้งคอนโซล 3D</div>`
        : [
            renderInteriorSlot('mirrorCharm', 'ตัวห้อยกระจกมองหลัง 3D (แกว่งตามแรงรถจริง · ถอดออกได้)', MIRROR_CHARM_CATALOG),
            renderInteriorSlot('cupItem', 'แก้วน้ำ / เครื่องดื่มในที่วางแก้ว 3D (ถอดออกได้)', CUP_ITEM_CATALOG),
            `<div class="g-sec">
              <div class="g-label">ของตกแต่งวางบนคอนโซล 3D (เลือกใส่หรือถอดออกได้)</div>
              <div class="acc-toggle-list">
                ${DASHBOARD_ORNAMENTS.map((orn) => {
                  const active = s.dashboardOrnament === orn.id;
                  const owned =
                    orn.price <= 0 ||
                    s.settings.sandboxFreeVehicles ||
                    s.ownedInteriorParts.includes(`orn:${orn.id}`);
                  const badge = active
                    ? 'วางอยู่ ✓'
                    : owned
                      ? orn.id === 'none'
                        ? 'ถอดออก'
                        : 'วางฟรี'
                      : `ซื้อ ฿${orn.price}`;
                  return `<button class="acc-toggle ${active ? 'on' : ''}" data-orn="${orn.id}">
                    <span>${orn.name}</span>
                    <span>${badge}</span>
                  </button>`;
                }).join('')}
              </div>
            </div>`,
          ].join('');
    }

    this.garageBodyEl.innerHTML =
      tabBarHtml +
      tabBody +
      `<div style="margin-top:12px; padding-top:10px; border-top:1px solid rgba(27,30,34,0.14); display:flex; justify-content:flex-end;">
         <button class="home-up-btn" id="btn-garage-pitstop">ซ่อมบำรุงเอง Pit Stop (มินิเกม · ฿90)</button>
       </div>`;

    document.getElementById('btn-garage-pitstop')?.addEventListener('click', () => {
      gameStore.getState().openModal('pitstop');
    });

    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-gtab]').forEach((b) => {
      b.addEventListener('click', () => {
        const nextTab = b.dataset.gtab as 'exterior' | 'aero' | 'stickers' | 'lights' | 'cockpit' | 'decor';
        this.garageTab = nextTab;
        if (!isMoto) {
          const isInt = nextTab === 'cockpit' || nextTab === 'decor';
          gameStore.getState().setGarageViewMode(isInt ? 'interior' : 'exterior');
        }
        if (nextTab === 'lights' && !gameStore.getState().headlights) {
          gameStore.setState({ headlights: true });
        }
        this.renderGarageModal(gameStore.getState());
      });
    });
    document.getElementById('btn-garage-toggle-hl')?.addEventListener('click', () => {
      gameStore.setState({ headlights: !gameStore.getState().headlights });
      this.renderGarageModal(gameStore.getState());
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-eslot]').forEach((b) => {
      b.addEventListener('click', () => {
        const slot = b.dataset.eslot as
          | 'headlightStyle'
          | 'underglowStyle'
          | 'taillightStyle'
          | 'roofLightStyle'
          | 'decalId'
          | 'windowStickerId';
        const id = b.dataset.eid!;
        const price = Number(b.dataset.eprice || 0);
        const name = b.dataset.ename || '';
        if ((slot === 'headlightStyle' || slot === 'taillightStyle' || slot === 'roofLightStyle') && !gameStore.getState().headlights) {
          gameStore.setState({ headlights: true });
        }
        gameStore.getState().buyOrSelectCustomStyle(slot, id, price, name);
      });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-dplace]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().updateCustom({ decalPlacement: b.dataset.dplace as DecalPlacement });
      });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-daccent]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().updateCustom({ decalAccentHex: b.dataset.daccent! });
      });
    });
    document.getElementById('btn-garage-cam')?.addEventListener('click', () => {
      const cur = gameStore.getState().garageViewMode;
      gameStore.getState().setGarageViewMode(cur === 'interior' ? 'exterior' : 'interior');
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-gfocus]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().setGarageFocusPart(b.dataset.gfocus as GarageFocusPart);
      });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-islot]').forEach((b) => {
      b.addEventListener('click', () => {
        const slot = b.dataset.islot as keyof InteriorCustomConfig;
        const id = b.dataset.iid! as InteriorCustomConfig[typeof slot];
        const price = Number(b.dataset.iprice || 0);
        const name = b.dataset.iname || '';
        const focusMap: Record<keyof InteriorCustomConfig, GarageFocusPart> = {
          steeringStyle: 'steering',
          screenStyle: 'screen',
          clusterStyle: 'cluster',
          shifterStyle: 'shifter',
          mirrorCharm: 'mirror',
          cupItem: 'cup',
          consoleTrim: 'overview',
          ambientColor: 'overview',
        };
        gameStore.getState().setGarageFocusPart(focusMap[slot] ?? 'overview');
        gameStore.getState().buyOrSelectInterior(slot, id, price, name);
      });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-gveh]').forEach((b) => {
      b.addEventListener('click', () => this.onSelectVehicle(b.dataset.gveh as VehicleId));
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-paint]').forEach((b) => {
      b.addEventListener('click', () => gameStore.getState().updateCustom({ paintHex: b.dataset.paint! }));
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-fin]').forEach((b) => {
      b.addEventListener('click', () =>
        gameStore.getState().updateCustom({ finish: b.dataset.fin as PaintFinish })
      );
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-rim]').forEach((b) => {
      b.addEventListener('click', () => gameStore.getState().updateCustom({ rimHex: b.dataset.rim! }));
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-orn]').forEach((b) => {
      b.addEventListener('click', () => {
        const orn = b.dataset.orn as DashboardOrnament;
        gameStore.getState().setGarageFocusPart('ornament');
        gameStore.getState().buyOrSelectOrnament(orn);
      });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-acc]').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.acc as keyof typeof UPGRADE_PRICES;
        gameStore.getState().buyOrTogglePart(k);
      });
    });
    document.getElementById('btn-remove-all-parts')?.addEventListener('click', () => {
      gameStore.getState().removeAllParts();
    });
    document.getElementById('btn-repair-car')?.addEventListener('click', () => {
      if (gameStore.getState().repairVehicle(180)) this.onRepairSound?.();
    });
    document.getElementById('btn-buy-easypass')?.addEventListener('click', () => {
      gameStore.getState().buyEasyPass();
    });
    document.getElementById('inp-plate-text')?.addEventListener('change', (e) => {
      const val = (e.target as HTMLInputElement).value.trim() || 'กข 104';
      gameStore.getState().updateLicensePlate({ text: val });
    });
    document.getElementById('sel-plate-prov')?.addEventListener('change', (e) => {
      gameStore.getState().updateLicensePlate({ province: (e.target as HTMLSelectElement).value });
    });
    document.getElementById('btn-plate-gold')?.addEventListener('click', () => {
      gameStore.getState().updateLicensePlate({ goldStyle: !gameStore.getState().licensePlate.goldStyle });
    });
    this.garageBodyEl.querySelectorAll<HTMLButtonElement>('[data-horn]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().setHornType(b.dataset.horn as HornType);
        this.onHornPreview?.();
      });
    });
  }

  private renderCookModal(s: GameState): void {
    const hasCharcoal = s.inventory.some((i) => i.itemId === 'charcoal_bag' && i.qty > 0);
    const noodleQty = s.inventory.find((i) => i.itemId === 'cup_noodle')?.qty ?? 0;

    // If actively grilling meat on the 3D campfire grate -> dock cleanly to bottom-right so 3D Tongs & Flipping Meat shine live!
    if (this.activeGrillItemId) {
      this.cookScrim.classList.add('grilling-live');
      const rec = MEAT_RECIPES.find((r) => r.itemId === this.activeGrillItemId)!;
      const hexStr = '#' + this.grillRawHex.toString(16).padStart(6, '0');
      this.cookBodyEl.innerHTML = `
        <div class="grill-stage">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="font-weight:700; font-size:15px;">กำลังย่าง: ${rec.label}</div>
            <span id="grill-active-face" style="font-size:11px; font-weight:700; color:#b84a2b;">
              ${this.grillFaceDown === 'A' ? 'ด้านที่ 1 กำลังแนบเตาไฟ' : 'ด้านที่ 2 กำลังแนบเตาไฟ'}
            </span>
          </div>
          <div style="font-size:11.5px; color:#5a5f64; margin-top:2px;">
            คีบพลิกย่างให้ <b>ทั้ง 2 ด้าน</b> อยู่ในโซนสีเขียว (55%–88%) แล้วกดคีบขึ้นจาน!
          </div>

          <div id="grill-3d-host" style="width:100%; margin:8px 0; border:1px solid rgba(27,30,34,0.22); border-radius:2px; overflow:hidden;"></div>

          <div class="dual-grill-bars">
            <div class="grill-side-row">
              <span class="grill-side-lbl">ด้าน 1</span>
              <div class="grill-side-bar">
                <div class="grill-sweet-zone"></div>
                <div class="grill-side-fill" id="grill-fill-a" style="width:${(this.grillSideA * 100).toFixed(1)}%"></div>
              </div>
              <span class="grill-side-pct" id="grill-pct-a">${Math.round(this.grillSideA * 100)}%</span>
            </div>
            <div class="grill-side-row">
              <span class="grill-side-lbl">ด้าน 2</span>
              <div class="grill-side-bar">
                <div class="grill-sweet-zone"></div>
                <div class="grill-side-fill" id="grill-fill-b" style="width:${(this.grillSideB * 100).toFixed(1)}%"></div>
              </div>
              <span class="grill-side-pct" id="grill-pct-b">${Math.round(this.grillSideB * 100)}%</span>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-top:10px;">
            <button class="btn-checkout" id="btn-flip-meat" style="margin-top:0; background:#c85a32;">คีบพลิกเนื้อ! [Space]</button>
            <button class="modal-close-btn" id="btn-season-meat" style="color:#1e563b; border-color:#1e563b; font-weight:700;">
              ${this.grillSeasoned ? 'โรยเครื่องปรุงแล้ว ✓' : 'โรยเกลือ/พริกไทย (+หอม)'}
            </button>
          </div>
          <div style="display:flex; gap:8px; margin-top:7px;">
            <button class="btn-checkout" id="btn-pull-meat" style="margin-top:0; flex:1;">คีบขึ้นจาน!</button>
            <button class="modal-close-btn" id="btn-cancel-grill" style="color:#1b1e22;">ยกเลิก</button>
          </div>
        </div>
      `;
      document.getElementById('btn-flip-meat')!.addEventListener('click', () => {
        this.performMeatFlip();
      });
      const seasonBtn = document.getElementById('btn-season-meat') as HTMLButtonElement;
      if (this.grillSeasoned) seasonBtn.disabled = true;
      seasonBtn.addEventListener('click', () => {
        if (this.grillSeasoned) return;
        this.grillSeasoned = true;
        seasonBtn.disabled = true;
        seasonBtn.textContent = 'โรยเครื่องปรุงแล้ว ✓';
        this.grill3D?.triggerSeason();
        this.onSeasonMeat?.();
        this.onPlaySizzle?.();
      });
      const grillHost = document.getElementById('grill-3d-host');
      if (grillHost) {
        this.grill3D?.dispose();
        const isPork = this.activeGrillItemId?.includes('pork') || this.activeGrillItemId?.includes('หมู');
        const isShrimp = this.activeGrillItemId?.includes('shrimp') || this.activeGrillItemId?.includes('กุ้ง');
        this.grill3D = mountGrillCook3DStage(grillHost, {
          mode: 'grill',
          label: rec.label,
          rawHex: this.grillRawHex,
          foodKind: isShrimp ? 'shrimp' : isPork ? 'pork' : 'meat',
        });
        this.grill3D.updateProgress(this.grillSideA, this.grillSideB, this.grillFaceDown);
        if (this.grillSeasoned) this.grill3D.triggerSeason();
      }
      document.getElementById('btn-pull-meat')!.addEventListener('click', () => {
        const bothPerfect =
          this.grillSideA >= 0.55 &&
          this.grillSideA <= 0.88 &&
          this.grillSideB >= 0.55 &&
          this.grillSideB <= 0.88;
        const itemId = this.activeGrillItemId!;
        const seasoned = this.grillSeasoned;
        this.stopGrillLoop();
        gameStore.getState().grillMeat(itemId, bothPerfect, seasoned);
      });
      document.getElementById('btn-cancel-grill')!.addEventListener('click', () => {
        this.stopGrillLoop();
        this.renderCookModal(gameStore.getState());
      });
      return;
    }
    this.cookScrim.classList.remove('grilling-live');

    const meatRows = MEAT_RECIPES.map((rec) => {
      const qty = s.inventory.find((i) => i.itemId === rec.itemId)?.qty ?? 0;
      return `
        <div class="cook-row">
          <div>
            <div style="font-weight:700; font-size:13.5px;">${rec.label}</div>
            <div style="font-size:11.5px; color:#5a5f64;">มีในกระเป๋า ${qty} · อิ่ม +${rec.hunger}, สดชื่น +${rec.energy}</div>
          </div>
          <button class="bag-use-btn" data-grill="${rec.itemId}" ${qty <= 0 ? 'disabled style="opacity:0.38"' : ''}>วางย่าง</button>
        </div>`;
    }).join('');

    const nightTag =
      s.timeHours >= 17.5 || s.timeHours < 6.5
        ? '<span style="color:#1e563b; font-weight:700;">แคมป์ยามค่ำ! ย่างตอนนี้รับโบนัส +฿150</span>'
        : 'ย่างช่วง 17:30–06:30 น. รับโบนัสแคมป์ยามค่ำ +฿150';

    this.cookBodyEl.innerHTML = `
      <div style="font-size:12px; margin-bottom:8px; color:#5a5f64; display:flex; justify-content:space-between; flex-wrap:wrap; gap:4px;">
        <span>ถ่านไม้จุดไฟ: <b style="color:${hasCharcoal ? '#1e563b' : '#9c2c1e'}">${hasCharcoal ? 'มี (+10 พลังงาน!)' : 'ไม่มี (ซื้อเพิ่มได้)'}</b></span>
        <span>${nightTag}</span>
      </div>
      <div class="cook-list" style="max-height:48vh; overflow-y:auto;">
        ${meatRows}
        <div class="cook-row">
          <div>
            <div style="font-weight:700; font-size:13.5px;">ต้มบะหมี่ร้อนหน้ากองไฟ</div>
            <div style="font-size:11.5px; color:#5a5f64;">มี ${noodleQty} · อิ่ม +38, น้ำ +12</div>
          </div>
          <button class="bag-use-btn" data-cook="noodle" ${noodleQty <= 0 ? 'disabled style="opacity:0.38"' : ''}>ต้มเดือด</button>
        </div>
      </div>
      <div style="display:flex; gap:6px; margin-top:10px; flex-wrap:wrap;">
        <button class="modal-close-btn" id="btn-camp-guitar" style="flex:1; color:#1e563b; border-color:#1e563b; font-weight:700;">ดีดกีตาร์หน้ากองไฟ</button>
        <button class="modal-close-btn" id="btn-camp-night" style="flex:1; color:#1b1e22; border-color:rgba(27,30,34,0.28);">ค่ำ 21:00 น.</button>
        <button class="modal-close-btn" id="btn-camp-morning" style="flex:1; color:#1b1e22; border-color:rgba(27,30,34,0.28);">เช้า 06:30 น.</button>
      </div>
    `;

    this.cookBodyEl.querySelectorAll<HTMLButtonElement>('[data-grill]').forEach((b) => {
      b.addEventListener('click', () => {
        const rec = MEAT_RECIPES.find((r) => r.itemId === b.dataset.grill);
        if (!rec) return;
        this.activeGrillItemId = rec.itemId;
        this.grillRawHex = rec.rawHex;
        this.grillDurationMs = Math.max(4200, rec.cookSec * 1150);
        this.grillSideA = 0;
        this.grillSideB = 0;
        this.grillFaceDown = 'A';
        this.grillSeasoned = false;
        this.grillFlipTurns = 0;
        this.grillLastTickMs = performance.now();
        this.onPlaySizzle?.();
        this.onGrillVisual?.(true, this.grillRawHex, 0, 0);
        this.renderCookModal(gameStore.getState());

        const colorFor = (p: number) =>
          p < 0.55 ? '#c4483a' : p <= 0.88 ? '#7c431e' : '#261710';

        const tick = () => {
          if (!this.activeGrillItemId) return;
          const now = performance.now();
          const dtMs = Math.min(80, now - this.grillLastTickMs);
          this.grillLastTickMs = now;
          const delta = dtMs / this.grillDurationMs;
          if (this.grillFaceDown === 'A') {
            this.grillSideA = Math.min(1, this.grillSideA + delta);
          } else {
            this.grillSideB = Math.min(1, this.grillSideB + delta);
          }

          const fillA = document.getElementById('grill-fill-a');
          const fillB = document.getElementById('grill-fill-b');
          const pctA = document.getElementById('grill-pct-a');
          const pctB = document.getElementById('grill-pct-b');
          const faceA = document.getElementById('flip-face-a');
          const faceB = document.getElementById('flip-face-b');
          if (fillA) {
            fillA.style.width = `${(this.grillSideA * 100).toFixed(1)}%`;
            fillA.style.background =
              this.grillSideA >= 0.55 && this.grillSideA <= 0.88
                ? '#1e563b'
                : this.grillSideA > 0.88
                ? '#7a2016'
                : '#c85a32';
          }
          if (fillB) {
            fillB.style.width = `${(this.grillSideB * 100).toFixed(1)}%`;
            fillB.style.background =
              this.grillSideB >= 0.55 && this.grillSideB <= 0.88
                ? '#1e563b'
                : this.grillSideB > 0.88
                ? '#7a2016'
                : '#c85a32';
          }
          if (pctA) pctA.textContent = `${Math.round(this.grillSideA * 100)}%`;
          if (pctB) pctB.textContent = `${Math.round(this.grillSideB * 100)}%`;
          if (faceA) faceA.style.background = colorFor(this.grillSideA);
          if (faceB) faceB.style.background = colorFor(this.grillSideB);

          this.grill3D?.updateProgress(this.grillSideA, this.grillSideB, this.grillFaceDown);
          this.onGrillVisual?.(true, this.grillRawHex, this.grillSideA, this.grillSideB);
          if (this.grillSideA >= 1 || this.grillSideB >= 1) {
            const doneId = this.activeGrillItemId;
            const seasoned = this.grillSeasoned;
            this.stopGrillLoop();
            gameStore.getState().grillMeat(doneId, false, seasoned);
            return;
          }
          this.grillRafId = requestAnimationFrame(tick);
        };
        this.grillRafId = requestAnimationFrame(tick);
      });
    });

    this.cookBodyEl.querySelectorAll<HTMLButtonElement>('[data-cook]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().cookMeal(b.dataset.cook as 'bbq' | 'noodle');
      });
    });
    document.getElementById('btn-camp-guitar')?.addEventListener('click', () => {
      this.onPlayGuitar?.();
      gameStore.getState().showToast('ดีดกีตาร์โปร่งหน้ากองไฟ...', 'บรรยากาศอบอุ่นใจสุด ๆ ฟังเพลินกลางธรรมชาติ!');
    });
    document.getElementById('btn-camp-night')?.addEventListener('click', () => {
      gameStore.getState().setTimeOfDay(21.0);
      this.renderCookModal(gameStore.getState());
    });
    document.getElementById('btn-camp-morning')?.addEventListener('click', () => {
      gameStore.getState().setTimeOfDay(6.5);
      this.renderCookModal(gameStore.getState());
    });
  }

  private renderFishModal(s: GameState, lastCatch?: { name: string; kg: number; val: number; rarity: string }): void {
    this.stopFishLoop();
    const rec = s.bestFishRecord;
    const recText = rec ? `สถิติสูงสุด: ${rec.name} (${rec.kg} กก.)` : 'ยังไม่มีสถิติ — เหวี่ยงเบ็ดเลย!';
    const resultHtml = lastCatch
      ? `<div style="padding:10px 12px; background:#dff2e6; border:1px solid #1e563b; border-radius:4px; margin-bottom:10px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
           <div>
             <div style="font-weight:700; color:#1e563b;">ตกได้ ${lastCatch.name} (${lastCatch.kg} กก.) · [${lastCatch.rarity}]</div>
             <div style="font-size:12px; color:#2b4739;">ขายให้ชาวประมงรับเงิน +฿${lastCatch.val}!</div>
           </div>
           <button class="bag-use-btn" id="btn-keep-fish" style="background:#1e563b;">เก็บปลาไว้ย่างแคมป์!</button>
         </div>`
      : '';

    this.fishBodyEl.innerHTML = `
      ${resultHtml}
      <div class="grill-stage">
        <div style="display:flex; justify-content:space-between; font-size:12px; color:#4f5459; margin-bottom:6px;">
          <span>${recText}</span>
          <span>จับแล้ว ${s.fishCaughtCount} ตัว</span>
        </div>
        <div style="font-weight:700; font-size:14px;">กด <b>"ตวัดเบ็ด!"</b> ตอนทุ่นปลาว่ายเข้าโซนทองตรงกลางเพื่อลุ้นปลาหายาก/ตำนาน!</div>
        <div class="fish-track">
          <div class="fish-sweet"></div>
          <div class="fish-marker" id="fish-marker"><svg width="24" height="16" viewBox="0 0 24 16" fill="#fff7dc" stroke="#14222c" stroke-width="1.3"><path d="M2 8 C6 2 14 2 18 8 C14 14 6 14 2 8 Z"/><polygon points="18,8 23,3 23,13"/><circle cx="7" cy="7" r="1.2" fill="#14222c"/></svg></div>
        </div>
        <button class="btn-checkout" id="btn-fish-hook" style="margin-top:10px; background:#1c6078;">ตวัดเบ็ดดึงปลา!</button>
      </div>
    `;

    this.fishPhase = Math.random() * 6;
    const tick = () => {
      if (gameStore.getState().activeModal !== 'fishing') {
        this.stopFishLoop();
        return;
      }
      this.fishPhase += 0.055;
      const pct = 50 + Math.sin(this.fishPhase) * 44;
      const marker = document.getElementById('fish-marker');
      if (marker) marker.style.left = `${pct.toFixed(1)}%`;
      this.fishRafId = requestAnimationFrame(tick);
    };
    this.fishRafId = requestAnimationFrame(tick);

    document.getElementById('btn-keep-fish')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLButtonElement;
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = 'เก็บใส่ถังน้ำแข็งแล้ว ✓';
      gameStore.getState().keepFishForCamp();
    });
    document.getElementById('btn-fish-hook')!.addEventListener('click', () => {
      const pct = 50 + Math.sin(this.fishPhase) * 44;
      const perfect = pct >= 38 && pct <= 62;
      const res = gameStore.getState().claimFishingCatch(perfect);
      if (perfect) this.onStarChime?.();
      this.renderFishModal(gameStore.getState(), res);
    });
  }

  private renderCarWashModal(s: GameState): void {
    this.stopCarWashGame();
    this.carWashBodyEl.innerHTML = `
      <canvas id="carwash-canvas" class="wash-live-canvas"></canvas>
      <div class="wash-live-bar">
        <div class="wash-live-head">
          <span class="wash-hint" id="wash-hint" style="margin:0;">ลากสายยางฉีดน้ำลงบนตัวรถจริงของคุณ!</span>
          <button class="modal-close-btn" id="carwash-close-live">[Esc] ออก</button>
        </div>
        <div class="wash-prog-wrap" style="margin:6px 0;">
          <div class="wash-prog-track"><div class="wash-prog-fill" id="wash-prog-fill"></div></div>
          <span class="wash-prog-pct" id="wash-prog-pct">0%</span>
        </div>
        <div class="wash-tool-tabs" style="margin:0;">
          <button class="wash-tab active" data-wtool="hose_soak">1. ฉีดน้ำเปียก</button>
          <button class="wash-tab" data-wtool="sponge">2. ขัดฟองน้ำ</button>
          <button class="wash-tab" data-wtool="hose_rinse">3. ล้างฟอง</button>
        </div>
      </div>
    `;

    const canvas = document.getElementById('carwash-canvas') as HTMLCanvasElement;
    const fill = document.getElementById('wash-prog-fill')!;
    const pctEl = document.getElementById('wash-prog-pct')!;
    const hint = document.getElementById('wash-hint')!;
    const tabs = this.carWashBodyEl.querySelectorAll<HTMLButtonElement>('.wash-tab');

    document.getElementById('carwash-close-live')!.addEventListener('click', () => {
      this.stopCarWashGame();
      gameStore.getState().closeModal();
    });

    const stageHints: Record<WashTool, string> = {
      hose_soak: 'ขั้น 1/3: กดค้างลากสายยางฉีดน้ำลงบนตัวรถจริง!',
      sponge: 'ขั้น 2/3: ลากฟองน้ำถูวนบนรถให้เกิดโฟมขาวและล้างโคลน!',
      hose_rinse: 'ขั้น 3/3: ลากสายยางฉีดล้างโฟมออกจนรถเงาวับ!',
    };

    this.carWashGame = new CarWashMiniGame(
      canvas,
      s.custom.paintHex,
      s.dirtLevel,
      (stage, pct, spraying) => {
        fill.style.width = `${pct}%`;
        pctEl.textContent = `${pct}%`;
        hint.textContent = stageHints[stage];
        tabs.forEach((t) => t.classList.toggle('active', t.dataset.wtool === stage));
        this.onWashLiveFX?.(true, stage, pct, spraying);
      },
      () => {
        this.carWashGame = null;
        this.onWashLiveFX?.(false, 'hose_rinse', 100, false);
        this.onWashFinished3D?.();
        gameStore.getState().completeCarWashMiniGame();
      },
      () => this.onWashSpraySound?.(),
      () => this.onWashScrubSound?.()
    );

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        this.carWashGame?.setTool(tab.dataset.wtool as WashTool);
      });
    });
  }

  public render(s: GameState, isPointerLocked: boolean): void {
    const isPlaying = s.gameMode === 'playing';
    this.titleEl.classList.toggle('hidden', isPlaying);
    this.hudLayer.classList.toggle('hidden', !isPlaying);
    this.vehCards.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.veh === s.selectedVehicleId);
    });

    // Settings Modal works from BOTH Title Screen and In-Game!
    this.settingsScrim.classList.toggle('hidden', s.activeModal !== 'settings');
    if (s.activeModal === 'settings') {
      this.qualityBtns.forEach((b) =>
        b.classList.toggle('active', b.dataset.q === s.settings.graphics)
      );
      this.colorPresetBtns.forEach((b) =>
        b.classList.toggle('active', b.dataset.cp === s.settings.colorPreset)
      );
      this.weatherBtns.forEach((b) => b.classList.toggle('active', b.dataset.w === s.weather));
      this.transBtns.forEach((b) =>
        b.classList.toggle('active', b.dataset.tr === (s.settings.transmission ?? 'auto'))
      );
      this.sandboxCheck.checked = !!s.settings.sandboxFreeVehicles;
      this.ghostCheck.checked = s.settings.nightGhosts !== false;
      this.autoWeatherCheck.checked = s.settings.autoWeather !== false;
      const qLabel =
        s.settings.graphics === 'low' ? 'ต่ำ' : s.settings.graphics === 'medium' ? 'กลาง' : 'สูง';
      const qDesc = document.getElementById('q-desc');
      if (qDesc) qDesc.textContent = qLabel;
      this.fovRange.value = String(s.settings.cockpitFov ?? 74);
      this.fovValEl.textContent = `${Math.round(s.settings.cockpitFov ?? 74)}°`;
      const sens = s.settings.steerSensitivity ?? 1.0;
      this.steerRange.value = String(sens);
      this.steerValEl.textContent = `${sens.toFixed(2)}x`;
      this.masterRange.value = String(s.settings.masterVolume);
      this.engineRange.value = String(s.settings.engineVolume);
      this.masterValEl.textContent = `${s.settings.masterVolume}%`;
      this.engineValEl.textContent = `${s.settings.engineVolume}%`;
      this.muteCheck.checked = s.settings.muted;
    }

    if (!isPlaying) return;

    this.hudLayer.classList.toggle('cinematic-hide', s.cinematicHud && s.activeModal === 'none');
    this.cinematicRestoreBtn.classList.toggle('hidden', !s.cinematicHud || s.activeModal !== 'none');

    // Top minimal bar
    const clockStr = formatClock(s.timeHours);
    this.clockEl.textContent = `วันที่ ${s.dayCount} · ${clockStr}`;
    this.fpsEl.textContent = `${Math.round(s.fps)} FPS`;
    this.walletEl.textContent = `฿${s.money.toLocaleString()}`;
    this.levelBadgeEl.textContent = `Lv.${s.level} · ★${s.collectedStars.length}/15`;
    this.zoneEl.textContent = s.zoneName;

    // Live Active Job HUD (Countdown + Cargo Integrity + Live Distance!)
    const modalOpenEarly = s.activeModal !== 'none';
    if (s.deliveryJob && !modalOpenEarly) {
      const j = s.deliveryJob;
      const distM = Math.round(Math.hypot(j.destX - s.playerX, j.destZ - s.playerZ));
      const mm = Math.floor(j.timeLeftSec / 60);
      const ss = Math.floor(j.timeLeftSec % 60);
      this.jobHudTitle.textContent = j.isContraband
        ? `[เสี่ยงด่าน!] ${j.parcelName} → ${j.destLabel}`
        : `${j.parcelName} → ${j.destLabel}`;
      this.jobHudEl.style.borderColor = j.isContraband ? '#ef4444' : 'rgba(244, 211, 126, 0.42)';
      this.jobHudMeta.textContent = `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} · ${distM} ม. · สภาพ ${j.integrity}%`;
      this.jobHudFill.style.width = `${j.integrity}%`;
      this.jobHudFill.style.background = j.integrity >= 70 ? '#4ade80' : j.integrity >= 40 ? '#facc15' : '#ef4444';
      this.jobHudEl.classList.remove('hidden');
    } else {
      this.jobHudEl.classList.add('hidden');
    }

    // Live Thai Highway Police Officer Duty Pursuit Bar (Shows Suspect Stability / Ram-to-Flip Progress!)
    const pd = s.policeDuty;
    if (pd.onDuty && !modalOpenEarly) {
      this.policeDutyBarEl.classList.remove('hidden');
      if (pd.missionActive) {
        this.policeDutyTextEl.textContent = `ไล่ล่า: ${pd.suspectName} · ห่าง ${pd.distanceM} ม. · ชนให้คว่ำ! (${pd.suspectHp}%)`;
        this.policeDutyFillEl.style.width = `${Math.max(0, Math.min(100, pd.suspectHp))}%`;
        this.policeDutyNextBtn.classList.add('hidden');
      } else {
        this.policeDutyTextEl.textContent = `จับกุมสำเร็จแล้ว ${pd.arrestsCount} คดี! พร้อมรับคดีต่อไปหรือออกเวร`;
        this.policeDutyFillEl.style.width = '0%';
        this.policeDutyNextBtn.classList.remove('hidden');
      }
    } else {
      this.policeDutyBarEl.classList.add('hidden');
    }

    // Live Thai Highway Police Checkpoint / Inspection / Pursuit Alert & Flashing Red-Blue Siren Strobe!
    const pAlert = s.policeAlert;
    const isChase = !!(pAlert && pAlert.mode === 'chase' && !modalOpenEarly);
    this.policeStrobeEl.classList.toggle('active', isChase);
    if (pAlert && !modalOpenEarly) {
      this.policeBannerEl.classList.remove('hidden');
      this.policeBannerEl.classList.toggle('chase', pAlert.mode === 'chase');
      this.policeBannerEl.classList.toggle('inspect', pAlert.mode === 'inspecting');
      this.policeBannerText.textContent = pAlert.message;
      this.policeBannerFill.style.width = `${pAlert.escapePct}%`;
    } else {
      this.policeBannerEl.classList.add('hidden');
    }

    // Vehicle Dirt Reminder Pill when muddy (>= 35%) — subtle, clean minimal wording
    const showDirt = s.controlMode === 'driving' && !modalOpenEarly && s.dirtLevel >= 35;
    this.dirtPillEl.classList.toggle('hidden', !showDirt);
    if (showDirt) {
      this.dirtPillEl.textContent = `คราบฝุ่น ${Math.round(s.dirtLevel)}%`;
    }

    // Live Mountain Touge Street Race Banner!
    if (s.raceState && s.raceState.active && !modalOpenEarly) {
      this.raceBannerEl.classList.remove('hidden');
      if (s.raceState.countdown > 0) {
        this.raceBannerEl.textContent = `ศึกขึ้นดอยผาสน · เตรียมพร้อม ${s.raceState.countdown}...`;
      } else {
        const diff = Math.round(s.raceState.playerZ - s.raceState.rivalZ);
        const rem = Math.max(0, Math.round(s.raceState.targetZ - s.raceState.playerZ));
        this.raceBannerEl.textContent = `TOUGE RACE · ${diff >= 0 ? `นำ +${diff} ม.` : `ตาม ${diff} ม.`} · เหลือ ${rem} ม. · ${s.raceState.elapsedSec.toFixed(1)}s`;
      }
    } else {
      this.raceBannerEl.classList.add('hidden');
    }

    // Photo Mode Studio Bar & Canvas Filter Class
    const inPhoto = s.activeModal === 'photostudio';
    this.photoStudioEl.classList.toggle('hidden', !inPhoto);
    const canvasEl = document.getElementById('game-canvas');
    if (canvasEl) {
      canvasEl.classList.toggle('filter-film', inPhoto && s.photoFilter === 'film');
      canvasEl.classList.toggle('filter-vintage', inPhoto && s.photoFilter === 'vintage');
      canvasEl.classList.toggle('filter-bw', inPhoto && s.photoFilter === 'bw');
    }
    if (inPhoto) {
      this.photoStudioEl.querySelectorAll<HTMLButtonElement>('.pf-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.pf === s.photoFilter);
      });
    }

    // Update Vehicle Health + NOS + Turn Signal chips on Desktop Drive Pill
    this.vehStatusPillEl.textContent = `รถ ${s.vehicleHealth}% · NOS ${Math.round(s.nosFuel)}%`;
    this.vehStatusPillEl.style.color = s.vehicleHealth < 40 ? '#f87171' : '#7dd3fc';
    this.chipTurnL.classList.toggle('hazard-on', s.turnSignal === 'left');
    this.chipTurnR.classList.toggle('hazard-on', s.turnSignal === 'right');

    // Celebratory Stamp Banner (Rank S / Level Up / Unseen Star / Fish Record!)
    if (s.banner) {
      if (s.banner.id !== this.lastBannerId) {
        this.lastBannerId = s.banner.id;
        this.bannerTagEl.textContent = s.banner.tag;
        this.bannerTitleEl.textContent = s.banner.title;
        this.bannerSubEl.textContent = s.banner.sub;
      }
      this.bannerEl.classList.remove('hidden');
    } else {
      this.bannerEl.classList.add('hidden');
    }

    // Drowsy vignette effect when energy < 28%
    this.drowsyEl.classList.toggle('active', s.energy < 28 && s.activeModal === 'none');
    this.drunkEl.classList.toggle('active', s.alcoholLevel >= 25 && s.activeModal === 'none');

    // 1-line compact goal pill + expandable [Tab] memo
    // 1-line compact mission pill showing next uncompleted reward + expandable [Tab] full 7-Mission Passport!
    const nextMission = TRIP_MISSIONS.find((m) => !s.completedMissions.includes(m.id));
    this.journalPillText.textContent = s.deliveryJob
      ? `ส่งของ: ${s.deliveryJob.destLabel} (+฿${s.deliveryJob.reward})`
      : nextMission
      ? `${nextMission.title} · +฿${nextMission.reward}`
      : `ครบภารกิจ ${TRIP_MISSIONS.length}/${TRIP_MISSIONS.length} · นักเดินทางมือโปร!`;
    this.journalWrap.classList.toggle('collapsed', !s.journalOpen);
    const sig =
      s.storyChapter +
      '|' +
      s.completedMissions.join(',') +
      '|' +
      s.items.map((i) => (i.packed ? '1' : '0')).join('');
    if (sig !== this.lastChecklistSignature) {
      this.lastChecklistSignature = sig;
      const chap = STORY_CHAPTERS[s.storyChapter] ?? STORY_CHAPTERS[1];
      const storyHtml = `
        <li class="story-chapter-card">
          <div class="story-chap-title">${chap.title}</div>
          <div class="story-chap-goal">${chap.goal}</div>
        </li>`;
      this.checklistEl.innerHTML =
        storyHtml +
        TRIP_MISSIONS.map((m) => {
          const done = s.completedMissions.includes(m.id);
          return `
          <li class="check-row ${done ? 'done' : ''}">
            <span class="check-box">${done ? ICON_CHECK : ''}</span>
            <span class="check-text">
              <span class="check-name">${m.title} <b style="color:#1e563b;">+฿${m.reward}</b></span>
              <span class="check-detail">${done ? 'รับรางวัลแล้ว' : m.hint}</span>
            </span>
          </li>`;
        }).join('');
    }

    // Held item badge
    if (s.heldItemId) {
      const held = s.items.find((i) => i.id === s.heldItemId);
      this.heldText.textContent = `ถือ: ${held?.name ?? ''}`;
      this.heldBanner.classList.remove('hidden');
    } else {
      this.heldBanner.classList.add('hidden');
    }

    // Survival bars (5 Sims needs: Hunger, Thirst, Energy, Hygiene, Mood)
    this.setBar(this.hungerFill, s.hunger);
    this.setBar(this.thirstFill, s.thirst);
    this.setBar(this.energyFill, s.energy);
    this.setBar(this.hygieneFill, s.hygiene);
    this.setBar(this.moodFill, s.mood);

    // Cozy Fullscreen Life Activity Overlay w/ Live Animated 3D Shower / Sleep / Sofa Cutscenes!
    if (s.lifeActivity) {
      this.lifeOverlayTitle.textContent = s.lifeActivity.title;
      this.lifeOverlaySub.textContent = s.lifeActivity.sub;
      this.lifeOverlayEl.dataset.kind = s.lifeActivity.kind;
      this.lifeOverlayEl.classList.remove('hidden');
      const kindKey = `${s.lifeActivity.kind}|${s.lifeActivity.title}`;
      if (this.lastLifeSceneKind !== kindKey) {
        this.lastLifeSceneKind = kindKey;
        this.lifeScene3D?.dispose();
        const host = document.getElementById('life-3d-host');
        if (host) {
          const sceneKind: LifeCutsceneKind =
            s.lifeActivity.kind === 'shower'
              ? 'shower'
              : s.lifeActivity.kind === 'sleep'
              ? 'sleep'
              : 'sofa';
          const withMin = s.lifeActivity.title.includes('น้องมิน') || s.lifeActivity.sub.includes('น้องมิน');
          this.lifeScene3D = mountLifeActivity3D(host, sceneKind, withMin);
        }
      }
    } else {
      this.lifeOverlayEl.classList.add('hidden');
      if (this.lifeScene3D) {
        this.lifeScene3D.dispose();
        this.lifeScene3D = null;
        this.lastLifeSceneKind = '';
      }
    }

    const driving = s.controlMode === 'driving';
    const inCockpitView = driving && s.cameraMode === 'hood' && s.activeModal === 'none';

    // Driving Analog Cluster (hidden inside 3D cockpit view so our real OLED cluster behind steering wheel shines cleanly!)
    this.dashCluster.classList.toggle('hidden', !driving || inCockpitView);
    if (driving && !inCockpitView) {
      const clampedSpeed = Math.min(140, Math.max(0, s.speedKmh));
      const speedDeg = -130 + (clampedSpeed / 140) * 260;
      this.speedNeedle.setAttribute('transform', `rotate(${speedDeg.toFixed(1)} 88 88)`);

      const rpmNorm = Math.min(1, Math.max(0, s.rpm / 6000));
      const rpmDeg = -125 + rpmNorm * 200;
      this.rpmNeedle.setAttribute('transform', `rotate(${rpmDeg.toFixed(1)} 61 61)`);

      const fuelW = Math.max(0, (s.fuel / 100) * 30);
      this.fuelBar.setAttribute('width', fuelW.toFixed(1));
      this.fuelBar.setAttribute('fill', s.fuel < 20 ? '#c85a32' : '#e6a23c');

      this.speedDigital.textContent = String(Math.round(clampedSpeed));
      this.odometerEl.textContent = s.odometerKm.toFixed(1).padStart(8, '0');
      this.gearBadge.textContent = s.gear;
      this.lampHead.classList.toggle('head-on', s.headlights);
      this.lampBrake.classList.toggle('brake-on', s.braking);
    }

    // Reticle & Interaction Prompt (works both on foot AND at Gas Pump while driving!)
    const modalOpen = s.activeModal !== 'none';
    this.reticleEl.classList.toggle('hidden', driving || modalOpen);
    if (!modalOpen && s.interactionPrompt) {
      this.promptKey.textContent = s.interactionPrompt.key;
      this.promptLabel.textContent = s.interactionPrompt.label;
      this.promptSub.textContent = '';
      this.promptEl.classList.remove('hidden');
    } else {
      this.promptEl.classList.add('hidden');
    }

    // Pointer lock helper hint on desktop only (mobile uses touch-drag!)
    const isCoarse = window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
    this.pointerHintEl.classList.toggle(
      'hidden',
      driving || isPointerLocked || modalOpen || !!s.activeDialogue || isCoarse
    );

    // NPC Dialogue card w/ Live 3D Talking Speaker Portrait + Real MP3 Lip-Sync!
    if (s.activeDialogue && !modalOpen) {
      this.dialogueSpeaker.textContent = s.activeDialogue.name;
      this.dialogueRole.textContent = s.activeDialogue.role;
      this.dialogueBody.textContent = s.activeDialogue.text;
      if (s.activeDialogue.npcId) {
        const score = s.relationships[s.activeDialogue.npcId] ?? 20;
        const tier =
          score >= 85 ? 'ซี้ปึ้ก / อบอุ่นสุดๆ' : score >= 60 ? 'สนิทสนม' : score >= 35 ? 'เพื่อนคุยดี' : 'เพิ่งรู้จัก';
        this.dlgRelLabel.textContent = `ความสัมพันธ์ ${score}/100 · ${tier}`;
        this.dlgRelFill.style.width = `${score}%`;
        this.dlgSocialBar.classList.remove('hidden');
      } else {
        this.dlgSocialBar.classList.add('hidden');
      }
      this.dialogueEl.classList.remove('hidden');

      const sig = `${s.activeDialogue.name}|${s.activeDialogue.text}`;
      if (sig !== this.lastDialogueSig) {
        this.lastDialogueSig = sig;
        const spk: StorySpeakerId =
          s.activeDialogue.speakerId ??
          (s.activeDialogue.name.includes('ตำรวจ') || s.activeDialogue.name.includes('ร.ต.อ.')
            ? 'police'
            : s.activeDialogue.name.includes('มิน') || s.activeDialogue.name.includes('แฟน')
            ? 'min'
            : s.activeDialogue.name.includes('บาส')
            ? 'bas'
            : s.activeDialogue.name.includes('เมย์')
            ? 'may'
            : 'vendor');
        if (!this.storyActive) {
          const p3d = this.ensurePortrait3D(84, 96);
          p3d.attachAndPlay(
            this.dlgPortraitHost,
            spk,
            s.activeDialogue.audioUrl ?? null,
            s.settings.muted,
            spk === 'police' ? 'serious' : 'warm',
            false,
            false
          );
        }
      }
    } else {
      if (this.lastDialogueSig) {
        this.lastDialogueSig = '';
        if (!this.storyActive) this.portrait3D?.stop();
      }
      this.dialogueEl.classList.add('hidden');
    }

    // Angry NPC Driver Road-Rage Card
    if (s.activeCrash && !modalOpen) {
      this.crashNameEl.textContent = s.activeCrash.driverName;
      this.crashTextEl.textContent = s.activeCrash.text;
      this.crashCardEl.classList.remove('hidden');
    } else {
      this.crashCardEl.classList.add('hidden');
    }

    // Shop, Market, Bag, Garage, Cook & Smartphone GPS Modals
    this.shopScrim.classList.toggle('hidden', s.activeModal !== 'shop' && s.activeModal !== 'market');
    this.bagScrim.classList.toggle('hidden', s.activeModal !== 'inventory');
    this.phoneScrim.classList.toggle('hidden', s.activeModal !== 'phone');
    this.garageScrim.classList.toggle('hidden', s.activeModal !== 'garage');
    this.cookScrim.classList.toggle('hidden', s.activeModal !== 'cook');
    this.fishScrim.classList.toggle('hidden', s.activeModal !== 'fishing');
    this.carWashScrim.classList.toggle('hidden', s.activeModal !== 'carwash');
    this.homeUpgradeScrim.classList.toggle('hidden', s.activeModal !== 'home_upgrade');
    this.homeCookScrim.classList.toggle('hidden', s.activeModal !== 'home_cook');
    this.lifeHubScrim.classList.toggle('hidden', s.activeModal !== 'life_hub');
    this.coolerScrim.classList.toggle('hidden', s.activeModal !== 'cooler');
    this.fridgeScrim.classList.toggle('hidden', s.activeModal !== 'fridge');
    this.breathScrim.classList.toggle('hidden', s.activeModal !== 'breathalyzer');
    this.partyScrim.classList.toggle('hidden', s.activeModal !== 'mookratha_party');
    this.pitScrim.classList.toggle('hidden', s.activeModal !== 'pitstop');
    this.carnivalScrim.classList.toggle('hidden', s.activeModal !== 'carnival');
    this.socialScrim.classList.toggle('hidden', s.activeModal !== 'social_os');
    this.weddingScrim.classList.toggle('hidden', s.activeModal !== 'wedding');
    if (s.randomEvent && s.activeModal === 'none' && s.gameMode === 'playing') {
      const av = document.getElementById('rand-ev-avatar')!;
      av.textContent = (s.randomEvent.caller || '?').slice(0, 1);
      av.style.background = s.randomEvent.color || '#1e563b';
      document.getElementById('rand-ev-caller')!.textContent = s.randomEvent.caller || 'เพื่อน';
      document.getElementById('rand-ev-role')!.textContent = s.randomEvent.role || '';
      document.getElementById('rand-ev-title')!.textContent = s.randomEvent.title;
      document.getElementById('rand-ev-desc')!.textContent = s.randomEvent.desc;
      this.randEvEl.classList.remove('hidden');
    } else {
      this.randEvEl.classList.add('hidden');
    }

    // Show sleek bottom driving control strip whenever driving (always shows [Q]/[E] gear buttons on PC!)
    this.radioPillEl.classList.toggle('hidden', !driving || modalOpen);
    this.btnGearDown.classList.remove('hidden');
    this.btnGearUp.classList.remove('hidden');

    // Update REAL-TIME 3D Dashboard Mounted Phone GPS screen when in Cockpit ('hood') view!
    const inCockpit = driving && s.cameraMode === 'hood' && !modalOpen;
    const showRainGlass = inCockpit && (s.weather === 'rain' || s.weather === 'storm');
    this.rainGlassEl.classList.toggle('active', showRainGlass);
    this.rainGlassEl.classList.toggle('wiped', showRainGlass && s.wipersOn);
    const speedIntensity = driving && !modalOpen && s.speedKmh > 92 ? Math.min(1, (s.speedKmh - 92) / 55) : 0;
    this.speedLinesEl.style.opacity = speedIntensity.toFixed(2);
    if (inCockpit) {
      this.phoneGps.renderCockpit(s.playerX, s.playerZ, s.headingDeg, s.navPin, clockStr, s.speedKmh);
      this.onCockpitGpsUpdated?.();
    }

    // In-Car 2D Mini-GPS Overlay (shown in chase views; hidden in cockpit view where real 3D mounted phone shines!)
    this.phoneDashEl.classList.toggle('hidden', !driving || modalOpen || inCockpit);
    if (driving && !modalOpen && !inCockpit) {
      this.phoneGps.renderMini(s.playerX, s.playerZ, s.headingDeg, s.navPin);
      if (s.navPin) {
        const distM = Math.round(Math.hypot(s.navPin.x - s.playerX, s.navPin.z - s.playerZ));
        this.phoneDashDestEl.textContent = s.navPin.label;
        this.phoneDashDistEl.textContent =
          distM >= 1000 ? `${(distM / 1000).toFixed(1)} กม.` : `${distM} ม.`;
      } else {
        this.phoneDashDestEl.textContent = 'แผนที่ [M]';
        this.phoneDashDistEl.textContent = '--';
      }
    }

    if (s.activeModal === 'phone') {
      this.phoneGps.renderFull(s.playerX, s.playerZ, s.navPin);
      this.phoneDestListEl.querySelectorAll<HTMLButtonElement>('.phone-dest-btn').forEach((btn) => {
        const d = MAP_DESTINATIONS.find((x) => x.id === btn.dataset.dest);
        btn.classList.toggle('active', !!(d && s.navPin && s.navPin.label === d.name));
      });
      if (this.lastModalState !== 'phone') {
        const ownedProps = (['mountain_cabin', 'beach_villa'] as const).filter((id) =>
          s.ownedProperties.includes(id)
        );
        this.phoneFastTravelEl.innerHTML =
          ownedProps.length > 0
            ? `<div style="font-size:11px; color:#f4d37e; font-weight:700;">บ้านพักของคุณ (วาร์ปไปได้ทันที!):</div>` +
              ownedProps
                .map(
                  (id) =>
                    `<button class="phone-dest-btn" data-ft="${id}"><span>วาร์ปไป: ${OWNABLE_PROPERTIES[id].name}</span><span>→</span></button>`
                )
                .join('')
            : '';
        this.phoneFastTravelEl.querySelectorAll<HTMLButtonElement>('[data-ft]').forEach((b) => {
          b.addEventListener('click', () => {
            const p = OWNABLE_PROPERTIES[b.dataset.ft as 'mountain_cabin' | 'beach_villa'];
            gameStore.getState().closeModal();
            this.onFastTravel?.(p.x, p.z, p.name);
          });
        });
      }
    }

    const invSig =
      s.money +
      '|' +
      s.inventory.map((e) => `${e.itemId}:${e.qty}`).join(',') +
      '|' +
      s.visitedLandmarks.join(',') +
      '|' +
      s.photos.length;

    const garageSig =
      s.selectedVehicleId +
      '|' +
      s.money +
      '|' +
      s.vehicleHealth +
      '|' +
      s.hasEasyPass +
      '|' +
      s.hornType +
      '|' +
      JSON.stringify(s.licensePlate) +
      '|' +
      s.dashboardOrnament +
      '|' +
      s.garageViewMode +
      '|' +
      s.garageFocusPart +
      '|' +
      this.garageTab +
      '|' +
      JSON.stringify(s.interiorCustom) +
      '|' +
      s.ownedInteriorParts.join(',') +
      '|' +
      s.ownedVehicles.join(',') +
      '|' +
      String(s.settings.sandboxFreeVehicles) +
      '|' +
      s.ownedParts.join(',') +
      '|' +
      JSON.stringify(s.custom) +
      '|' +
      String(s.headlights);

    if ((s.activeModal === 'shop' || s.activeModal === 'market') && this.lastModalState !== s.activeModal) {
      this.shopCart = {};
      this.renderShopModal(s.money, s.activeModal === 'market');
    }
    if (s.activeModal === 'inventory' && (this.lastModalState !== 'inventory' || invSig !== this.lastInvSignature)) {
      this.renderBagModal(s);
    }
    if (s.activeModal === 'garage' && (this.lastModalState !== 'garage' || garageSig !== this.lastGarageSig)) {
      this.renderGarageModal(s);
    }
    if (s.activeModal === 'cook' && (this.lastModalState !== 'cook' || invSig !== this.lastInvSignature)) {
      this.renderCookModal(s);
    } else if (s.activeModal !== 'cook' && this.lastModalState === 'cook') {
      this.stopGrillLoop();
    }
    if (s.activeModal === 'fishing' && this.lastModalState !== 'fishing') {
      this.renderFishModal(s);
    } else if (s.activeModal !== 'fishing' && this.lastModalState === 'fishing') {
      this.stopFishLoop();
    }
    if (s.activeModal === 'carwash' && this.lastModalState !== 'carwash') {
      this.renderCarWashModal(s);
    } else if (s.activeModal !== 'carwash' && this.lastModalState === 'carwash') {
      this.stopCarWashGame();
    }
    const homeSig = s.money + '|' + JSON.stringify(s.homeUpgrades);
    if (s.activeModal === 'home_upgrade' && (this.lastModalState !== 'home_upgrade' || homeSig !== this.lastHomeSig)) {
      this.renderHomeUpgradeModal(s);
    }
    if (s.activeModal === 'home_cook' && (this.lastModalState !== 'home_cook' || homeSig !== this.lastHomeSig)) {
      this.renderHomeCookModal(s);
    } else if (s.activeModal !== 'home_cook' && this.lastModalState === 'home_cook') {
      this.stopHomePanLoop();
    }
    const lifeSig =
      s.money +
      '|' +
      this.lifeTab +
      '|' +
      s.petType +
      '|' +
      s.petHappiness +
      '|' +
      s.petFollowCar +
      '|' +
      s.playerOutfit +
      '|' +
      s.minOutfit +
      '|' +
      s.festivalMode +
      '|' +
      s.dateImpression +
      '|' +
      s.ownedBusinesses.join(',') +
      '|' +
      JSON.stringify(s.gardenUpgrades) +
      '|' +
      s.achievements.join(',');
    if (s.activeModal === 'life_hub' && (this.lastModalState !== 'life_hub' || lifeSig !== this.lastLifeSig)) {
      this.renderLifeHubModal(s);
    }
    const coolerSig = s.money + '|' + this.coolerSelectedUid + '|' + this.coolerTopView + '|' + JSON.stringify(s.coolerItems);
    if (s.activeModal === 'cooler' && (this.lastModalState !== 'cooler' || coolerSig !== this.lastCoolerSig)) {
      this.renderCoolerModal(s);
    } else if (s.activeModal !== 'cooler' && this.lastModalState === 'cooler') {
      this.coolerStage?.dispose();
      this.coolerStage = null;
    }
    this.lastCoolerSig = coolerSig;

    const fridgeSig = s.money + '|' + this.fridgeSelectedUid + '|' + this.fridgeTopView + '|' + JSON.stringify(s.fridgeItems);
    if (s.activeModal === 'fridge' && (this.lastModalState !== 'fridge' || fridgeSig !== this.lastFridgeSig)) {
      this.renderFridgeModal(s);
    } else if (s.activeModal !== 'fridge' && this.lastModalState === 'fridge') {
      this.fridgeStage?.dispose();
      this.fridgeStage = null;
    }
    this.lastFridgeSig = fridgeSig;

    if (s.activeModal === 'breathalyzer' && this.lastModalState !== 'breathalyzer') {
      this.renderBreathalyzerModal(s);
    } else if (s.activeModal !== 'breathalyzer' && this.lastModalState === 'breathalyzer') {
      this.stopBreathLoop();
    }

    if (s.activeModal === 'mookratha_party' && this.lastModalState !== 'mookratha_party') {
      this.renderMookrathaPartyModal(s);
    } else if (s.activeModal !== 'mookratha_party' && this.lastModalState === 'mookratha_party') {
      this.party3D?.dispose();
      this.party3D = null;
    }
    if (s.activeModal === 'pitstop' && this.lastModalState !== 'pitstop') {
      this.pitState = { lug: 0, tire: 0, oil: 0 };
      const ph = document.getElementById('pit-3d-host');
      if (ph) {
        this.pit3D?.dispose();
        this.pit3D = mountPitStop3D(ph);
      }
      this.renderPitStopModal();
    } else if (s.activeModal !== 'pitstop' && this.lastModalState === 'pitstop') {
      this.pit3D?.dispose();
      this.pit3D = null;
    }
    if (s.activeModal === 'wedding' && this.lastModalState !== 'wedding') {
      this.weddingBodyEl.innerHTML = `
        <div class="v75-card" style="text-align:center;">
          <div class="v75-card-title" style="font-size:16px; color:#c85a32;">ยินดีด้วย! ต้น ♥ น้องมิน</div>
          <div class="v75-card-sub">ไอ้บาส พี่เมย์ และเพื่อนๆ มาร่วมฉลองริมหาดอ่าวใต้ยามอาทิตย์ตก<br/>ความสัมพันธ์น้องมิน 100/100 · แหวนแต่งงานทองคำสวมเรียบร้อย!</div>
        </div>
      `;
      const wh = document.getElementById('wedding-3d-host');
      if (wh) {
        this.wedding3D?.dispose();
        this.wedding3D = mountWeddingCelebration3D(wh);
      }
    } else if (s.activeModal !== 'wedding' && this.lastModalState === 'wedding') {
      this.wedding3D?.dispose();
      this.wedding3D = null;
    }
    const carnivalSig =
      s.money +
      '|' +
      s.lotteryTickets.join(',') +
      '|' +
      s.prizePlushies.join(',') +
      '|' +
      (s.lastLotteryDraw?.day ?? 0);
    if (s.activeModal === 'carnival') {
      if (this.lastModalState !== 'carnival') {
        this.mountCarnival3DStage();
        this.renderCarnivalModal(s);
      } else if (carnivalSig !== this.lastCarnivalSig) {
        this.renderCarnivalModal(s);
      }
    } else if (this.lastModalState === 'carnival') {
      this.carnival3D?.dispose();
      this.carnival3D = null;
    }
    this.lastCarnivalSig = carnivalSig;
    const socialSig =
      this.socialTab +
      '|' +
      s.money +
      '|' +
      s.bankBalance +
      '|' +
      s.bankDebt +
      '|' +
      s.socialPosts.length +
      '|' +
      s.photos.length +
      '|' +
      s.weather +
      '|' +
      Math.round(s.alcoholLevel) +
      '|' +
      s.lotteryTickets.join(',') +
      '|' +
      s.prizePlushies.join(',');
    if (s.activeModal === 'social_os' && (this.lastModalState !== 'social_os' || socialSig !== this.lastSocialSig)) {
      this.renderSocialOsModal(s);
    }
    this.lastSocialSig = socialSig;
    this.lastLifeSig = lifeSig;
    this.lastHomeSig = homeSig;
    this.lastModalState = s.activeModal;
    this.lastInvSignature = invSig;
    this.lastGarageSig = garageSig;

    // Toast notification
    if (s.toast) {
      if (s.toast.id !== this.lastToastId) {
        this.lastToastId = s.toast.id;
        this.toastTitle.textContent = s.toast.title;
        this.toastSub.textContent = s.toast.subtitle ?? '';
      }
      this.toastEl.classList.remove('hidden');
    } else {
      this.toastEl.classList.add('hidden');
    }
  }

  private ensurePortrait3D(w: number, h: number): StoryPortrait3D {
    if (!this.portrait3D) {
      this.portrait3D = new StoryPortrait3D(w, h);
    } else {
      this.portrait3D.setSize(w, h);
    }
    return this.portrait3D;
  }

  public openOpeningStory(startGameAfter: boolean): void {
    this.storyStepIdx = 0;
    this.storyActive = true;
    this.storyPendingStart = startGameAfter;
    this.storyScrimEl.classList.remove('hidden');
    this.renderStoryStep();
  }

  private renderStoryStep(): void {
    const sc = OPENING_STORY_SCENES[this.storyStepIdx] ?? OPENING_STORY_SCENES[0];
    const isLast = this.storyStepIdx >= OPENING_STORY_SCENES.length - 1;
    this.storyChapterEl.textContent = sc.chapter;
    this.storySpeakerNameEl.textContent = sc.speakerName;
    this.storySpeakerRoleEl.textContent = sc.speakerRole;
    this.storyTitleEl.textContent = sc.title;
    this.storyBodyEl.textContent = sc.body;
    this.storyNextBtn.textContent = isLast ? 'เริ่มออกทริปเลย!' : 'ถัดไป →';

    if (sc.isPhoneCall && sc.phoneLabel) {
      this.storyPhoneBadgeEl.innerHTML = `<span class="story-live-dot"></span> ${sc.phoneLabel}`;
      this.storyPhoneBadgeEl.classList.remove('hidden');
    } else {
      this.storyPhoneBadgeEl.classList.add('hidden');
    }

    this.storyDotsEl.innerHTML = OPENING_STORY_SCENES.map(
      (_, i) => `<span class="story-dot ${i === this.storyStepIdx ? 'active' : ''}"></span>`
    ).join('');

    const muted = gameStore.getState().settings.muted;
    const p3d = this.ensurePortrait3D(196, 220);
    p3d.attachAndPlay(
      this.storyPortraitHost,
      sc.speakerId,
      sc.audioUrl,
      muted,
      sc.emotion,
      Boolean(sc.isPhoneCall),
      sc.id === 'scene_2_call_friend'
    );
  }

  private finishOpeningStory(): void {
    if (!this.storyActive) return;
    this.storyActive = false;
    this.portrait3D?.stop();
    this.storyScrimEl.classList.add('hidden');
    if (this.storyPendingStart) {
      this.storyPendingStart = false;
      this.onStartGame();
    } else {
      this.titleEl.classList.remove('hidden');
    }
  }

  private renderCoolerModal(s: GameState): void {
    const hasIce = s.coolerItems.some((c) => c.kind === 'ice');
    const metaEl = document.getElementById('cooler-meta');
    if (metaEl) {
      metaEl.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span>กระติก 3D: <b>${s.coolerItems.length}/24 ชิ้น</b> · ความเย็น: <b style="color:${hasIce ? '#0284c7' : '#b45309'};">${hasIce ? 'เย็นเจี๊ยบ' : 'เริ่มอุ่น'}</b> · <b>฿${s.money.toLocaleString()}</b></span>
        <button class="home-up-btn secondary" style="padding:3px 8px; font-size:11px;" id="btn-cl-view">${this.coolerTopView ? 'มุมเฉียง 3D' : 'มุมบน Top'}</button>
      </div>`;
      document.getElementById('btn-cl-view')?.addEventListener('click', () => {
        this.coolerTopView = !this.coolerTopView;
        this.coolerStage?.setTopView(this.coolerTopView);
        this.renderCoolerModal(gameStore.getState());
      });
    }
    if (!this.coolerStage) {
      this.coolerStage = mountCooler3DStage(this.coolerHostEl, 'cooler', s.coolerItems, this.coolerSelectedUid, {
        onSelect: (uid) => {
          this.coolerSelectedUid = uid;
          this.renderCoolerModal(gameStore.getState());
        },
        onMove: (uid, x, y) => {
          gameStore.getState().moveCoolerItem(uid, x, y);
        },
      });
      this.coolerStage.setTopView(this.coolerTopView);
    } else {
      this.coolerStage.update(s.coolerItems, this.coolerSelectedUid);
    }

    const sel = s.coolerItems.find((i) => i.uid === this.coolerSelectedUid) ?? null;
    const selDef = sel ? getCoolerDef(sel.kind) : null;
    const itemChips = s.coolerItems.length
      ? `<div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:6px; margin-bottom:6px; -webkit-overflow-scrolling:touch;">
           ${s.coolerItems
             .map((it) => {
               const d = getCoolerDef(it.kind);
               const act = it.uid === this.coolerSelectedUid;
               return `<button class="home-up-btn ${act ? '' : 'secondary'}" style="padding:4px 8px; font-size:11px; white-space:nowrap;" data-cl-pick="${it.uid}">${d.label}</button>`;
             })
             .join('')}
         </div>`
      : '';
    const selBar = sel && selDef
      ? `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:8px 10px; background:#eff6ff; border:2px solid #1e563b; margin-bottom:8px;">
           <span style="font-size:13px; font-weight:700; color:#1b1e22;">เลือก: ${selDef.label}</span>
           <div style="display:flex; gap:6px; flex-wrap:wrap;">
             <button class="home-up-btn" style="padding:7px 14px; font-size:13px; background:#1e563b;" id="btn-cl-use">${selDef.kind === 'ice' ? 'รักษาความเย็น' : 'หยิบกิน / ดื่ม'}</button>
             <button class="home-up-btn secondary" id="btn-cl-rot">หมุน 90°</button>
             <button class="home-up-btn secondary" id="btn-cl-to-fridge">ย้ายเข้าตู้เย็น</button>
             <button class="home-up-btn secondary" id="btn-cl-del">เอาออก</button>
           </div>
         </div>`
      : `<div style="font-size:11.5px; color:#555b62; margin-bottom:8px;">แตะของในกระติก 3D หรือปุ่มด้านบนเพื่อ <b>หยิบกิน / ดื่ม</b> ได้เลย!</div>`;

    this.coolerToolbarEl.innerHTML = `
      ${itemChips}
      ${selBar}
      <div style="font-size:11.5px; font-weight:700; color:#4f5459; margin-bottom:6px;">ซื้อของเพิ่มยัดใส่กระติกทันที:</div>
      <div style="display:flex; flex-wrap:wrap; gap:6px;">
        ${COOLER_CATALOG.map(
          (c) => `<button class="home-up-btn secondary" style="padding:5px 8px; font-size:11.5px;" data-cl-add="${c.kind}">+ ${c.label} (฿${c.price})</button>`
        ).join('')}
      </div>
    `;
    this.coolerToolbarEl.querySelectorAll<HTMLButtonElement>('[data-cl-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        this.coolerSelectedUid = Number(b.dataset.clPick);
        this.renderCoolerModal(gameStore.getState());
      });
    });

    document.getElementById('btn-cl-rot')?.addEventListener('click', () => {
      if (this.coolerSelectedUid !== null) gameStore.getState().rotateCoolerItem(this.coolerSelectedUid);
    });
    document.getElementById('btn-cl-use')?.addEventListener('click', () => {
      if (this.coolerSelectedUid !== null) {
        const id = this.coolerSelectedUid;
        this.coolerSelectedUid = null;
        gameStore.getState().consumeCoolerItem(id);
      }
    });
    document.getElementById('btn-cl-to-fridge')?.addEventListener('click', () => {
      if (this.coolerSelectedUid !== null) {
        const id = this.coolerSelectedUid;
        this.coolerSelectedUid = null;
        gameStore.getState().transferCoolerToFridge(id);
      }
    });
    document.getElementById('btn-cl-del')?.addEventListener('click', () => {
      if (this.coolerSelectedUid !== null) {
        const id = this.coolerSelectedUid;
        this.coolerSelectedUid = null;
        gameStore.getState().removeCoolerItem(id);
      }
    });
    this.coolerToolbarEl.querySelectorAll<HTMLButtonElement>('[data-cl-add]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().addCoolerItem(b.dataset.clAdd as CoolerItemDef['kind'], true);
      });
    });
  }

  private renderLifeHubModal(s: GameState): void {
    const tabHtml = `
      <div class="g-chips" style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid rgba(27,30,34,0.16);">
        <button class="home-up-btn ${this.lifeTab === 'pet' ? '' : 'secondary'}" data-ltab="pet">สัตว์เลี้ยง</button>
        <button class="home-up-btn ${this.lifeTab === 'biz' ? '' : 'secondary'}" data-ltab="biz">ลงทุน &amp; สวนบ้าน</button>
        <button class="home-up-btn ${this.lifeTab === 'date' ? '' : 'secondary'}" data-ltab="date">เดต &amp; ชุดแต่งกาย</button>
        <button class="home-up-btn ${this.lifeTab === 'ach' ? '' : 'secondary'}" data-ltab="ach">เทศกาล &amp; ฉายา</button>
      </div>
    `;

    let body = '';
    if (this.lifeTab === 'pet') {
      const hasPet = s.petType !== 'none';
      const petLabel = s.petType === 'dog' ? 'น้องหมาโกลเด้น' : s.petType === 'cat' ? 'น้องแมวส้มไทย' : 'ยังไม่ได้รับเลี้ยง';
      body = `
        <div class="home-summary-bar">
          <span>คู่ใจปัจจุบัน: <b>${petLabel}</b> ${hasPet ? `· ความสุข ${s.petHappiness}%` : ''}</span>
          <span>เงินคงเหลือ <b>฿${s.money.toLocaleString()}</b></span>
        </div>
        <div class="home-upgrade-grid">
          <div class="home-up-card ${s.petType === 'dog' ? 'owned' : ''}">
            <div class="home-up-title">รับเลี้ยง น้องหมาโกลเด้น</div>
            <div class="home-up-desc">ขี้อ้อน กระดิกหาง วิ่งตามไปเที่ยวและขึ้นนั่งรถด้วยกันได้</div>
            <button class="home-up-btn" data-pet="dog">${s.petType === 'dog' ? 'กำลังเลี้ยงอยู่ ✓' : 'รับเลี้ยง (ฟรี)'}</button>
          </div>
          <div class="home-up-card ${s.petType === 'cat' ? 'owned' : ''}">
            <div class="home-up-title">รับเลี้ยง น้องแมวส้มไทย</div>
            <div class="home-up-desc">น่ารักน่ากอด ช่วยเพิ่มความสุข (Mood) ทุกครั้งที่เล่นด้วย</div>
            <button class="home-up-btn" data-pet="cat">${s.petType === 'cat' ? 'กำลังเลี้ยงอยู่ ✓' : 'รับเลี้ยง (ฟรี)'}</button>
          </div>
        </div>
        ${
          hasPet
            ? `<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:12px;">
                <button class="home-up-btn" data-petact="feed">ให้อาหารน้อง (฿35)</button>
                <button class="home-up-btn secondary" data-petact="play">ลูบหัวเล่น (+Mood)</button>
                <button class="home-up-btn secondary" data-petact="toggle_car">${s.petFollowCar ? 'ให้น้องเฝ้าบ้าน' : 'พาน้องขึ้นรถไปด้วย'}</button>
              </div>`
            : ''
        }
      `;
    } else if (this.lifeTab === 'biz') {
      const passiveSum = s.ownedBusinesses.reduce((sum, bid) => sum + (BUSINESS_CATALOG.find((x) => x.id === bid)?.dailyIncome ?? 0), 0);
      body = `
        <div class="home-summary-bar">
          <span>รายได้ Passive ทุกเช้า: <b>+฿${passiveSum.toLocaleString()}/วัน</b> (ค่าน้ำไฟ -฿120/วัน)</span>
          <span>เงินคงเหลือ <b>฿${s.money.toLocaleString()}</b></span>
        </div>
        <div style="font-weight:700; font-size:13px; margin:6px 0;">ร่วมลงทุนธุรกิจทางหลวง 104</div>
        <div class="home-upgrade-grid">
          ${BUSINESS_CATALOG.map((b) => {
            const owned = s.ownedBusinesses.includes(b.id);
            return `<div class="home-up-card ${owned ? 'owned' : ''}">
              <div class="home-up-meta"><span class="home-floor-tag">ธุรกิจ</span><span class="home-up-price">${owned ? 'เป็นหุ้นส่วนแล้ว' : `฿${b.price.toLocaleString()}`}</span></div>
              <div class="home-up-title">${b.name}</div>
              <div class="home-up-desc">${b.desc}</div>
              <div class="home-up-buff">กำไร +฿${b.dailyIncome}/เช้า</div>
              <button class="home-up-btn" data-biz="${b.id}" ${owned ? 'disabled' : ''}>${owned ? 'รับเงินทุกเช้า ✓' : `ลงทุน (฿${b.price.toLocaleString()})`}</button>
            </div>`;
          }).join('')}
        </div>
        <div style="font-weight:700; font-size:13px; margin:12px 0 6px;">ตกแต่งสวนหน้าบ้าน 2 ชั้น (เห็นจริง 3D!)</div>
        <div class="home-upgrade-grid">
          ${GARDEN_UPGRADE_CATALOG.map((g) => {
            const owned = s.gardenUpgrades[g.id];
            return `<div class="home-up-card ${owned ? 'owned' : ''}">
              <div class="home-up-meta"><span class="home-floor-tag">สวนบ้าน</span><span class="home-up-price">${owned ? 'ติดตั้งแล้ว' : `฿${g.price.toLocaleString()}`}</span></div>
              <div class="home-up-title">${g.name}</div>
              <div class="home-up-desc">${g.desc}</div>
              <button class="home-up-btn" data-gar="${g.id}" ${owned ? 'disabled' : ''}>${owned ? 'ติดตั้งแล้ว ✓' : `ซื้อ & ติดตั้ง (฿${g.price.toLocaleString()})`}</button>
            </div>`;
          }).join('')}
        </div>
      `;
    } else if (this.lifeTab === 'date') {
      body = `
        <div class="home-summary-bar">
          <span>ความประทับใจน้องมิน: <b>${s.dateImpression}%</b> ${s.hasWeddingRing ? '· แหวนคู่ปลดล็อกแล้ว ♥' : ''}</span>
          <span>ความสัมพันธ์: <b>${s.relationships.min ?? 60}/100</b></span>
        </div>
        <div style="font-weight:700; font-size:13px; margin-bottom:6px;">ชวนน้องมินออกเดต (Date Night)</div>
        <div class="home-upgrade-grid" style="margin-bottom:12px;">
          <div class="home-up-card">
            <div class="home-up-title">จิบกาแฟดริป ดอยหมอก คาเฟ่</div>
            <div class="home-up-desc">บรรยากาศเย็นสบายบนดอย (+28% ประทับใจ)</div>
            <button class="home-up-btn" data-date="cafe">ชวนไปเดต (฿120)</button>
          </div>
          <div class="home-up-card">
            <div class="home-up-title">ชมพระอาทิตย์ตก แหลมชมตะวัน</div>
            <div class="home-up-desc">ตัดเวลาสู่แสงทอง 17:48 น. (+34% ประทับใจ)</div>
            <button class="home-up-btn" data-date="sunset">ชวนไปเดต (฿80)</button>
          </div>
          <div class="home-up-card">
            <div class="home-up-title">ดินเนอร์สเต๊กที่บ้าน 2 ชั้น</div>
            <div class="home-up-desc">ทำดินเนอร์อบอุ่นสองคน (+38% ประทับใจ)</div>
            <button class="home-up-btn" data-date="steak">ชวนเดตที่บ้าน (฿190)</button>
          </div>
        </div>
        <div style="font-weight:700; font-size:13px; margin-bottom:6px;">เปลี่ยนชุดตัวละคร (ตัวเรา &amp; น้องมิน)</div>
        <div class="home-cook-list">
          ${OUTFIT_CATALOG.map((o) => {
            const owned = o.price <= 0 || s.settings.sandboxFreeVehicles || s.ownedOutfits.includes(o.id);
            const pOn = s.playerOutfit === o.id;
            const mOn = s.minOutfit === o.id;
            return `<div class="home-cook-row">
              <div class="home-cook-info">
                <div class="home-up-title">${o.name} <span class="home-cook-cost">${owned ? 'มีแล้ว' : `฿${o.price}`}</span></div>
              </div>
              <div class="home-cook-actions">
                <button class="home-up-btn ${pOn ? '' : 'secondary'}" data-outfit-who="player" data-outfit-id="${o.id}">${pOn ? 'เราใส่อยู่' : 'เราใส่'}</button>
                <button class="home-up-btn ${mOn ? '' : 'secondary'}" data-outfit-who="min" data-outfit-id="${o.id}">${mOn ? 'มินใส่อยู่' : 'มินใส่'}</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      `;
    } else {
      body = `
        <div style="font-weight:700; font-size:13px; margin-bottom:6px;">เทศกาลประจำสัปดาห์ (${FESTIVAL_INFO[s.festivalMode].name})</div>
        <div class="g-chips" style="margin-bottom:12px;">
          ${(['normal', 'songkran', 'loykrathong', 'nightmarket'] as FestivalMode[]).map((fm) =>
            `<button class="home-up-btn ${s.festivalMode === fm ? '' : 'secondary'}" data-fest="${fm}">${FESTIVAL_INFO[fm].name}</button>`
          ).join('')}
        </div>
        <div style="font-size:12px; color:#4f5459; margin-bottom:12px;">โบนัสปัจจุบัน: <b>${FESTIVAL_INFO[s.festivalMode].bonus}</b></div>
        <div style="font-weight:700; font-size:13px; margin-bottom:6px;">ฉายา &amp; ความสำเร็จ (${s.achievements.length}/${ACHIEVEMENT_CATALOG.length})</div>
        <div class="home-upgrade-grid">
          ${ACHIEVEMENT_CATALOG.map((a) => {
            const done = s.achievements.includes(a.id);
            return `<div class="home-up-card ${done ? 'owned' : ''}">
              <div class="home-up-meta"><span class="home-floor-tag">${done ? 'ปลดล็อกแล้ว ✓' : 'ยังไม่ผ่าน'}</span><span class="home-up-price">+฿${a.reward}</span></div>
              <div class="home-up-title">${a.title}</div>
              <div class="home-up-desc">${a.desc}</div>
            </div>`;
          }).join('')}
        </div>
      `;
    }

    this.lifeHubBodyEl.innerHTML = tabHtml + body;
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-ltab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.lifeTab = b.dataset.ltab as 'pet' | 'biz' | 'date' | 'ach';
        this.renderLifeHubModal(gameStore.getState());
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-pet]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().adoptPet(b.dataset.pet as PetType);
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-petact]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().interactPet(b.dataset.petact as 'feed' | 'play' | 'toggle_car');
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-biz]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().buyBusiness(b.dataset.biz as 'cafe_share' | 'gas_share' | 'market_stall');
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-gar]').forEach((b) => {
      b.addEventListener('click', () => {
        if (gameStore.getState().buyGardenUpgrade(b.dataset.gar as 'mookratha_sala' | 'koi_pond' | 'veggie_plot' | 'garden_lights')) {
          window.dispatchEvent(new CustomEvent('roadtrip:garden-upgraded'));
        }
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-date]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().goOnDateWithMin(b.dataset.date as 'cafe' | 'sunset' | 'steak');
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-outfit-who]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().buyOrEquipOutfit(
          b.dataset.outfitWho as 'player' | 'min',
          b.dataset.outfitId as OutfitId
        );
      });
    });
    this.lifeHubBodyEl.querySelectorAll<HTMLButtonElement>('[data-fest]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().setFestivalMode(b.dataset.fest as FestivalMode);
      });
    });
  }

  private renderHomeUpgradeModal(s: GameState): void {
    const ownedCount = HOME_UPGRADE_CATALOG.filter((u) => s.homeUpgrades[u.id]).length;
    this.homeUpgradeBodyEl.innerHTML = `
      <div class="home-summary-bar">
        <span>อัปเกรดบ้านแล้ว <b>${ownedCount}/${HOME_UPGRADE_CATALOG.length}</b> รายการ · เงินคงเหลือ <b>฿${s.money.toLocaleString()}</b></span>
        <span style="color:#5c6166;">ซื้อแล้วเฟอร์นิเจอร์จะเปลี่ยนจริงในบ้าน 2 ชั้นทันที</span>
      </div>
      <div class="home-upgrade-grid">
        ${HOME_UPGRADE_CATALOG.map((u) => {
          const owned = s.homeUpgrades[u.id];
          const canBuy = !owned && s.money >= u.price;
          return `
            <div class="home-up-card ${owned ? 'owned' : ''}">
              <div class="home-up-meta">
                <span class="home-floor-tag">${u.floor} · ${u.room}</span>
                <span class="home-up-price">${owned ? 'ติดตั้งแล้ว' : `฿${u.price.toLocaleString()}`}</span>
              </div>
              <div class="home-up-title">${u.name}</div>
              <div class="home-up-desc">${u.desc}</div>
              <div class="home-up-buff">${u.buff}</div>
              <button class="home-up-btn ${owned ? 'done' : ''}" data-home-up="${u.id}" ${owned || !canBuy ? 'disabled' : ''}>
                ${owned ? 'ติดตั้งในบ้านเรียบร้อย' : canBuy ? `ซื้อ & ติดตั้ง (฿${u.price.toLocaleString()})` : `เงินไม่พอ (ขาด ฿${(u.price - s.money).toLocaleString()})`}
              </button>
            </div>`;
        }).join('')}
      </div>
    `;
    this.homeUpgradeBodyEl.querySelectorAll<HTMLButtonElement>('[data-home-up]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.homeUp as HomeUpgradeId;
        if (gameStore.getState().buyHomeUpgrade(id)) {
          window.dispatchEvent(new CustomEvent('roadtrip:home-upgraded'));
        }
      });
    });
  }

  private stopHomePanLoop(): void {
    if (this.homePanRaf) {
      cancelAnimationFrame(this.homePanRaf);
      this.homePanRaf = 0;
    }
    this.homePan3D?.dispose();
    this.homePan3D = null;
    this.homePanState = null;
    this.homeCookScrim?.classList.remove('fs-active');
  }

  private renderHomeCookModal(s: GameState): void {
    const hasPro = s.homeUpgrades.kitchenPro;
    if (this.homePanState) {
      this.homeCookScrim?.classList.add('fs-active');
      const hp = this.homePanState;
      this.homeCookBodyEl.innerHTML = `
        <div class="grill-stage">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="font-weight:700; font-size:15px;">กำลังผัด/ทอดบนกระทะ: ${hp.name}</div>
            <span id="hpan-face" style="font-size:11px; font-weight:700; color:#1e563b;">${hp.faceDown === 'A' ? 'ด้านที่ 1 แนบกระทะร้อน' : 'ด้านที่ 2 แนบกระทะร้อน'}</span>
          </div>
          <div style="font-size:11.5px; color:#5a5f64; margin-top:2px;">ดูอาหารค่อยๆ สุกเปลี่ยนสีในกระทะ แล้วพลิกกลับด้านให้สุกหอมทั้งสองฝั่ง (55%–88%)!</div>
          <div id="hpan-3d-host" style="width:100%; margin:8px 0; border:1px solid rgba(27,30,34,0.22); border-radius:2px; overflow:hidden;"></div>
          <div class="dual-grill-bars">
            <div class="grill-side-row">
              <span class="grill-side-lbl">ด้าน 1</span>
              <div class="grill-side-bar"><div class="grill-sweet-zone"></div><div class="grill-side-fill" id="hpan-fill-a" style="width:${(hp.sideA * 100).toFixed(1)}%"></div></div>
              <span class="grill-side-pct" id="hpan-pct-a">${Math.round(hp.sideA * 100)}%</span>
            </div>
            <div class="grill-side-row">
              <span class="grill-side-lbl">ด้าน 2</span>
              <div class="grill-side-bar"><div class="grill-sweet-zone"></div><div class="grill-side-fill" id="hpan-fill-b" style="width:${(hp.sideB * 100).toFixed(1)}%"></div></div>
              <span class="grill-side-pct" id="hpan-pct-b">${Math.round(hp.sideB * 100)}%</span>
            </div>
          </div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:7px; margin-top:10px;">
            <button class="btn-checkout" id="btn-hpan-flip" style="margin-top:0; background:#c85a32;">พลิกกระทะ / คีบกลับด้าน!</button>
            <button class="modal-close-btn" id="btn-hpan-season" style="color:#1e563b; border-color:#1e563b; font-weight:700;">${hp.seasoned ? 'ปรุงรสแล้ว ✓' : 'โรยเครื่องปรุง (+หอม)'}</button>
          </div>
          <div style="display:flex; gap:8px; margin-top:7px;">
            <button class="btn-checkout" id="btn-hpan-serve" style="margin-top:0; flex:1;">ตักใส่จานเสิร์ฟ!</button>
            <button class="modal-close-btn" id="btn-hpan-cancel" style="color:#1b1e22;">ยกเลิก</button>
          </div>
        </div>
      `;
      const host = document.getElementById('hpan-3d-host');
      if (host) {
        this.homePan3D?.dispose();
        const isEgg = hp.recipeId.includes('omelet') || hp.name.includes('ไข่');
        const isPork = hp.recipeId.includes('pork') || hp.name.includes('หมู');
        const isNoodle = hp.recipeId.includes('noodle') || hp.name.includes('ก๋วยเตี๋ยว');
        this.homePan3D = mountGrillCook3DStage(host, {
          mode: 'pan',
          label: hp.name,
          rawHex: isEgg ? 0xf5d68a : isNoodle ? 0xd9a05b : isPork ? 0xd87a72 : 0xb84a3c,
          foodKind: isEgg ? 'egg' : isPork ? 'pork' : isNoodle ? 'noodle' : 'meat',
        });
        this.homePan3D.updateProgress(hp.sideA, hp.sideB, hp.faceDown);
      }
      document.getElementById('btn-hpan-flip')?.addEventListener('click', () => {
        if (!this.homePanState) return;
        this.homePanState.faceDown = this.homePanState.faceDown === 'A' ? 'B' : 'A';
        this.homePan3D?.triggerFlip(this.homePanState.faceDown);
        this.onPlaySizzle?.();
        const faceEl = document.getElementById('hpan-face');
        if (faceEl) faceEl.textContent = this.homePanState.faceDown === 'A' ? 'ด้านที่ 1 แนบกระทะร้อน' : 'ด้านที่ 2 แนบกระทะร้อน';
      });
      document.getElementById('btn-hpan-season')?.addEventListener('click', (e) => {
        if (!this.homePanState || this.homePanState.seasoned) return;
        this.homePanState.seasoned = true;
        this.homePan3D?.triggerSeason();
        this.onPlaySizzle?.();
        const btn = e.currentTarget as HTMLButtonElement;
        btn.disabled = true;
        btn.textContent = 'ปรุงรสแล้ว ✓';
      });
      document.getElementById('btn-hpan-serve')?.addEventListener('click', () => {
        if (!this.homePanState) return;
        const { recipeId, pack } = this.homePanState;
        this.stopHomePanLoop();
        gameStore.getState().cookHomeMeal(recipeId, pack);
      });
      document.getElementById('btn-hpan-cancel')?.addEventListener('click', () => {
        this.stopHomePanLoop();
        this.renderHomeCookModal(gameStore.getState());
      });
      return;
    }

    this.homeCookBodyEl.innerHTML = `
      <div class="home-summary-bar">
        <span>${hasPro ? 'ครัวเชฟมือโปร (+25% ความอิ่ม & พลังงาน)' : 'ครัวพื้นฐาน (อัปเกรดครัวเพื่อเพิ่มความอิ่ม +25%)'}</span>
        <span>เงินคงเหลือ <b>฿${s.money.toLocaleString()}</b></span>
      </div>
      <div class="home-cook-list">
        ${HOME_RECIPES.map((r) => `
          <div class="home-cook-row">
            <div class="home-cook-info">
              <div class="home-up-title">${r.name} <span class="home-cook-cost">${r.cost === 0 ? 'ฟรี' : `฿${r.cost}`}</span></div>
              <div class="home-up-desc">${r.desc}</div>
              <div class="home-up-buff">อิ่ม +${Math.round(r.hunger * (hasPro ? 1.25 : 1))}% · พลังงาน +${Math.round(r.energy * (hasPro ? 1.25 : 1))}% · อารมณ์ +${r.mood}%</div>
            </div>
            <div class="home-cook-actions">
              <button class="home-up-btn" data-hcook="${r.id}" data-pack="0">ลงกระทะทำกิน</button>
              <button class="home-up-btn secondary" data-hcook="${r.id}" data-pack="1">ห่อข้าวกล่อง</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    this.homeCookBodyEl.querySelectorAll<HTMLButtonElement>('[data-hcook]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.hcook!;
        const pack = btn.dataset.pack === '1';
        const rec = HOME_RECIPES.find((r) => r.id === id);
        if (!rec) return;
        this.homePanState = { recipeId: id, name: rec.name, pack, sideA: 0.05, sideB: 0.02, faceDown: 'A', seasoned: false };
        this.renderHomeCookModal(gameStore.getState());
        this.onPlaySizzle?.();
        let lastTs = performance.now();
        const tick = (ts: number) => {
          if (!this.homePanState) return;
          const dt = Math.min(0.05, (ts - lastTs) / 1000);
          lastTs = ts;
          const rate = hasPro ? 0.145 : 0.125;
          if (this.homePanState.faceDown === 'A') {
            this.homePanState.sideA = Math.min(1, this.homePanState.sideA + dt * rate);
          } else {
            this.homePanState.sideB = Math.min(1, this.homePanState.sideB + dt * rate);
          }
          const fa = document.getElementById('hpan-fill-a');
          const fb = document.getElementById('hpan-fill-b');
          const pa = document.getElementById('hpan-pct-a');
          const pb = document.getElementById('hpan-pct-b');
          if (fa) {
            fa.style.width = `${(this.homePanState.sideA * 100).toFixed(1)}%`;
            fa.style.background = this.homePanState.sideA >= 0.55 && this.homePanState.sideA <= 0.88 ? '#1e563b' : this.homePanState.sideA > 0.88 ? '#7a2016' : '#c85a32';
          }
          if (fb) {
            fb.style.width = `${(this.homePanState.sideB * 100).toFixed(1)}%`;
            fb.style.background = this.homePanState.sideB >= 0.55 && this.homePanState.sideB <= 0.88 ? '#1e563b' : this.homePanState.sideB > 0.88 ? '#7a2016' : '#c85a32';
          }
          if (pa) pa.textContent = `${Math.round(this.homePanState.sideA * 100)}%`;
          if (pb) pb.textContent = `${Math.round(this.homePanState.sideB * 100)}%`;
          this.homePan3D?.updateProgress(this.homePanState.sideA, this.homePanState.sideB, this.homePanState.faceDown);
          if (this.homePanState.sideA >= 1 || this.homePanState.sideB >= 1) {
            const { recipeId, pack: pk } = this.homePanState;
            this.stopHomePanLoop();
            gameStore.getState().cookHomeMeal(recipeId, pk);
            return;
          }
          this.homePanRaf = requestAnimationFrame(tick);
        };
        this.homePanRaf = requestAnimationFrame(tick);
      });
    });
  }

  private setBar(fillEl: HTMLElement, value: number): void {
    const v = Math.round(Math.max(0, Math.min(100, value)));
    fillEl.style.width = `${v}%`;
    fillEl.classList.toggle('low', v < 30);
  }

  // ===== v75 Mega Life-Sim Modal Renderers =====

  private renderFridgeModal(s: GameState): void {
    const metaEl = document.getElementById('fridge-meta');
    if (metaEl) {
      metaEl.innerHTML = `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span>ตู้เย็นบ้าน 3D: <b>${s.fridgeItems.length}/28 ชิ้น</b> · กระติกท้ายรถ <b>${s.coolerItems.length}/24 ชิ้น</b></span>
        <button class="home-up-btn secondary" style="padding:3px 8px; font-size:11px;" id="btn-fr-view">${this.fridgeTopView ? 'มุมเฉียง 3D' : 'มุมบน Top'}</button>
      </div>`;
      document.getElementById('btn-fr-view')?.addEventListener('click', () => {
        this.fridgeTopView = !this.fridgeTopView;
        this.fridgeStage?.setTopView(this.fridgeTopView);
        this.renderFridgeModal(gameStore.getState());
      });
    }
    if (!this.fridgeStage) {
      this.fridgeStage = mountCooler3DStage(this.fridgeHostEl, 'fridge', s.fridgeItems, this.fridgeSelectedUid, {
        onSelect: (uid) => {
          this.fridgeSelectedUid = uid;
          this.renderFridgeModal(gameStore.getState());
        },
        onMove: (uid, x, y) => {
          gameStore.getState().moveFridgeItem(uid, x, y);
        },
      });
      this.fridgeStage.setTopView(this.fridgeTopView);
    } else {
      this.fridgeStage.update(s.fridgeItems, this.fridgeSelectedUid);
    }
    const sel = s.fridgeItems.find((i) => i.uid === this.fridgeSelectedUid) ?? null;
    const selDef = sel ? getCoolerDef(sel.kind) : null;
    const frChips = s.fridgeItems.length
      ? `<div style="display:flex; gap:5px; overflow-x:auto; padding-bottom:6px; margin-bottom:6px; -webkit-overflow-scrolling:touch;">
           ${s.fridgeItems
             .map((it) => {
               const d = getCoolerDef(it.kind);
               const act = it.uid === this.fridgeSelectedUid;
               return `<button class="home-up-btn ${act ? '' : 'secondary'}" style="padding:4px 8px; font-size:11px; white-space:nowrap;" data-fr-pick="${it.uid}">${d.label}</button>`;
             })
             .join('')}
         </div>`
      : '';
    this.fridgeToolbarEl.innerHTML =
      frChips +
      (sel && selDef
        ? `<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; padding:8px 10px; background:#eff6ff; border:2px solid #1e563b;">
             <span style="font-size:13px; font-weight:700; color:#1b1e22;">เลือก: ${selDef.label}</span>
             <div style="display:flex; gap:6px; flex-wrap:wrap;">
               <button class="home-up-btn" style="padding:7px 14px; font-size:13px; background:#1e563b;" id="btn-fr-use">หยิบกิน / ดื่ม</button>
               <button class="home-up-btn secondary" id="btn-fr-rot">หมุน 90°</button>
               <button class="home-up-btn secondary" id="btn-fr-to-cooler">ย้ายไปกระติกท้ายรถ</button>
             </div>
           </div>`
        : `<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
             <span style="font-size:12px; color:#4f5459;">แตะของในตู้เย็น 3D หรือปุ่มด้านบนเพื่อกิน/ดื่ม/ย้าย</span>
             <button class="home-up-btn secondary" id="btn-fr-open-cooler">เปิดกระติกท้ายรถ</button>
           </div>`);
    this.fridgeToolbarEl.querySelectorAll<HTMLButtonElement>('[data-fr-pick]').forEach((b) => {
      b.addEventListener('click', () => {
        this.fridgeSelectedUid = Number(b.dataset.frPick);
        this.renderFridgeModal(gameStore.getState());
      });
    });

    document.getElementById('btn-fr-rot')?.addEventListener('click', () => {
      if (this.fridgeSelectedUid !== null) gameStore.getState().rotateFridgeItem(this.fridgeSelectedUid);
    });
    document.getElementById('btn-fr-use')?.addEventListener('click', () => {
      if (this.fridgeSelectedUid !== null) {
        const id = this.fridgeSelectedUid;
        this.fridgeSelectedUid = null;
        gameStore.getState().consumeFridgeItem(id);
      }
    });
    document.getElementById('btn-fr-to-cooler')?.addEventListener('click', () => {
      if (this.fridgeSelectedUid !== null) {
        const id = this.fridgeSelectedUid;
        this.fridgeSelectedUid = null;
        gameStore.getState().transferFridgeToCooler(id);
      }
    });
    document.getElementById('btn-fr-open-cooler')?.addEventListener('click', () => {
      gameStore.getState().openModal('cooler');
    });
  }

  private stopBreathLoop(): void {
    if (this.breathRaf !== null) {
      cancelAnimationFrame(this.breathRaf);
      this.breathRaf = null;
    }
  }

  private renderBreathalyzerModal(s: GameState): void {
    this.stopBreathLoop();
    const targetLeft = 56;
    const targetWidth = 22;
    this.breathBodyEl.innerHTML = `
      <div class="v75-card" style="margin-bottom:10px;">
        <div class="v75-card-title">ระดับแอลกอฮอล์ในเลือด: <span style="color:#c85a32;">${Math.round(s.alcoholLevel)}%</span></div>
        <div class="v75-card-sub">กดปุ่ม <b>เป่าค้างไว้</b> เพื่อเลี้ยงเข็มให้หยุดอยู่ใน <b>โซนสีเขียว</b> แล้วปล่อยมือเพื่อส่งผลตรวจ!</div>
      </div>
      <div class="breath-meter-wrap">
        <div class="breath-zone" style="left:${targetLeft}%; width:${targetWidth}%;"></div>
        <div class="breath-needle" id="breath-needle" style="left:8%;"></div>
      </div>
      <div style="font-family:var(--font-mono); font-size:12px; color:#4f5459; margin-bottom:8px; text-align:center;" id="breath-status">
        พร้อมเป่าแล้ว · เป้าหมาย ${targetLeft}%–${targetLeft + targetWidth}%
      </div>
      <button class="breath-hold-btn" id="btn-breath-hold">กดค้างเพื่อเป่าเครื่องวัด</button>
    `;
    const needle = document.getElementById('breath-needle')!;
    const status = document.getElementById('breath-status')!;
    const btn = document.getElementById('btn-breath-hold')!;
    let pos = 8;
    let holding = false;
    let resolved = false;
    let lastTs = performance.now();

    const step = (ts: number) => {
      if (resolved) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const jitter = Math.sin(ts * 0.014) * (s.alcoholLevel * 0.28);
      if (holding) {
        pos = Math.min(98, pos + dt * 58 + jitter * dt * 2.2);
      } else {
        pos = Math.max(4, pos - dt * 36);
      }
      needle.style.left = `${pos}%`;
      const inZone = pos >= targetLeft && pos <= targetLeft + targetWidth;
      status.textContent = inZone ? `นิ่งไว้! อยู่ในโซนปลอดภัย (${Math.round(pos)}%)` : `แรงเป่าปัจจุบัน: ${Math.round(pos)}%`;
      this.breathRaf = requestAnimationFrame(step);
    };
    this.breathRaf = requestAnimationFrame(step);

    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      holding = true;
    };
    const onUp = (e: PointerEvent) => {
      if (!holding || resolved) return;
      e.preventDefault();
      holding = false;
      resolved = true;
      this.stopBreathLoop();
      const passed = pos >= targetLeft && pos <= targetLeft + targetWidth;
      gameStore.getState().resolveBreathalyzer(passed);
    };
    btn.addEventListener('pointerdown', onDown);
    btn.addEventListener('pointerup', onUp);
    btn.addEventListener('pointercancel', onUp);
  }

  private renderMookrathaPartyModal(s: GameState): void {
    const isMeat = (k: string) => k === 'pork' || k === 'beef' || k === 'shrimp';
    const coolerMeat = s.coolerItems.filter((i) => isMeat(i.kind)).length;
    const fridgeMeat = s.fridgeItems.filter((i) => isMeat(i.kind)).length;
    const drinks = s.coolerItems.filter((i) => i.kind === 'beer' || i.kind === 'liquor' || i.kind === 'tea' || i.kind === 'water').length;
    const hasMeat = coolerMeat + fridgeMeat > 0;
    this.partyBodyEl.innerHTML = `
      <div class="v75-panel-grid" style="margin-bottom:8px;">
        <div class="v75-card" style="padding:7px 10px;">
          <div class="v75-card-title">หมู/เนื้อ/กุ้ง: <b style="color:${hasMeat ? '#1e563b' : '#c85a32'};">${coolerMeat + fridgeMeat} ชุด</b></div>
          <div class="v75-card-sub">กระติก ${coolerMeat} · ตู้เย็น ${fridgeMeat} · น้ำ/เบียร์ ${drinks}</div>
        </div>
        <div class="v75-card" style="padding:7px 10px;">
          <div class="v75-card-title">ความสัมพันธ์ยกแก๊ง</div>
          <div class="v75-card-sub">มิน ${s.relationships.min ?? 60} · บาส ${s.relationships.bas ?? 55} · เมย์ ${s.relationships.may ?? 50}</div>
        </div>
      </div>
      <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:space-between; align-items:center;">
        <button class="home-up-btn secondary" id="btn-party-cheers">ชนแก้ว!</button>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button class="home-up-btn secondary" id="btn-party-fridge">เปิดตู้เย็น</button>
          <button class="home-up-btn" id="btn-party-start">${hasMeat ? 'กินปาร์ตี้เลย (ฟรี)' : 'สั่งชุดหมูกระทะ (฿180)'}</button>
        </div>
      </div>
    `;
    const host = document.getElementById('party-3d-host');
    if (host) {
      this.party3D?.dispose();
      this.party3D = mountMookrathaParty3D(host);
    }
    document.getElementById('btn-party-cheers')?.addEventListener('click', () => {
      this.party3D?.triggerCheers();
      gameStore.getState().showToast('ชนแก้ว! เฮ้!!', 'น้องมิน ไอ้บาส พี่เมย์ หัวเราะกันลั่นวงหมูกระทะ!');
    });
    document.getElementById('btn-party-fridge')?.addEventListener('click', () => {
      gameStore.getState().openModal('fridge');
    });
    document.getElementById('btn-party-start')?.addEventListener('click', () => {
      this.party3D?.triggerCheers();
      gameStore.getState().hostMookrathaParty();
    });
  }

  private renderPitStopModal(): void {
    const { lug, tire, oil } = this.pitState;
    const allDone = lug >= 4 && tire >= 32 && oil >= 100;
    const s = gameStore.getState();
    this.pitBodyEl.innerHTML = `
      <div style="font-size:12px; color:#4f5459; margin-bottom:6px;">
        สภาพรถปัจจุบัน: <b>${Math.round(s.vehicleHealth)}%</b> · ลงมือซ่อมเอง 3 ขั้นตอน จ่ายเพียง <b>฿90</b> (+80 XP!)
      </div>
      <div class="pit-step ${lug >= 4 ? 'done' : ''}">
        <div style="flex:1;">
          <div class="v75-card-title">1. ขันน็อตล้อ (${lug}/4 ตัว)</div>
          <div class="pit-bar"><div class="pit-bar-fill" style="width:${(lug / 4) * 100}%"></div></div>
        </div>
        <button class="home-up-btn ${lug >= 4 ? 'secondary' : ''}" id="btn-pit-lug" ${lug >= 4 ? 'disabled' : ''}>${lug >= 4 ? 'เสร็จแล้ว' : 'ขันน็อต +1'}</button>
      </div>
      <div class="pit-step ${tire >= 32 ? 'done' : ''}">
        <div style="flex:1;">
          <div class="v75-card-title">2. เติมลมยาง (${tire}/32 PSI)</div>
          <div class="pit-bar"><div class="pit-bar-fill" style="width:${(tire / 32) * 100}%"></div></div>
        </div>
        <button class="home-up-btn ${tire >= 32 ? 'secondary' : ''}" id="btn-pit-tire" ${tire >= 32 ? 'disabled' : ''}>${tire >= 32 ? 'เสร็จแล้ว' : 'อัดลม +8'}</button>
      </div>
      <div class="pit-step ${oil >= 100 ? 'done' : ''}">
        <div style="flex:1;">
          <div class="v75-card-title">3. ถ่ายน้ำมันเครื่อง (${oil}%)</div>
          <div class="pit-bar"><div class="pit-bar-fill" style="width:${oil}%"></div></div>
        </div>
        <button class="home-up-btn ${oil >= 100 ? 'secondary' : ''}" id="btn-pit-oil" ${oil >= 100 ? 'disabled' : ''}>${oil >= 100 ? 'เสร็จแล้ว' : 'เติมน้ำมัน +25%'}</button>
      </div>
      <div style="margin-top:8px; display:flex; justify-content:flex-end;">
        <button class="home-up-btn" id="btn-pit-finish" ${allDone ? '' : 'disabled'}>ปิดฝากระโปรง &amp; ซ่อมเสร็จ 100% (฿90)</button>
      </div>
    `;
    document.getElementById('btn-pit-lug')?.addEventListener('click', () => {
      this.pitState.lug = Math.min(4, this.pitState.lug + 1);
      window.dispatchEvent(new CustomEvent('roadtrip:wrench-sfx'));
      this.pit3D?.tightenLug(this.pitState.lug);
      this.renderPitStopModal();
    });
    document.getElementById('btn-pit-tire')?.addEventListener('click', () => {
      this.pitState.tire = Math.min(32, this.pitState.tire + 8);
      this.pit3D?.pumpTire(this.pitState.tire);
      this.renderPitStopModal();
    });
    document.getElementById('btn-pit-oil')?.addEventListener('click', () => {
      this.pitState.oil = Math.min(100, this.pitState.oil + 25);
      this.pit3D?.pourOil(this.pitState.oil);
      this.renderPitStopModal();
    });
    document.getElementById('btn-pit-finish')?.addEventListener('click', () => {
      if (allDone) gameStore.getState().completePitStopMiniGame();
    });
  }

  private mountCarnival3DStage(): void {
    const dartHost = document.getElementById('carnival-3d-host');
    if (!dartHost) return;
    this.carnivalDarts = 3;
    this.carnivalHits = 0;
    this.carnival3D?.dispose();
    this.carnival3D = mountCarnivalDart3D(dartHost, {
      onPlayPop: () => window.dispatchEvent(new CustomEvent('roadtrip:carnival-sfx', { detail: 'pop' })),
      onPlayThunk: () => window.dispatchEvent(new CustomEvent('roadtrip:carnival-sfx', { detail: 'thunk' })),
      onThrowResult: (_hit, rem, hits) => {
        this.carnivalDarts = rem;
        this.carnivalHits = hits;
        const stEl = document.getElementById('carnival-stats');
        if (stEl) stEl.textContent = `ซุ้มปาลูกโป่ง 3D · ลูกดอกเหลือ ${rem} · แตก ${hits}`;
        if (rem === 0) {
          if (hits >= 3) {
            gameStore.getState().claimCarnivalPrize('ตุ๊กตาหมีงานวัดจัมโบ้', 260);
          } else if (hits >= 1) {
            gameStore.getState().claimCarnivalPrize('พวงกุญแจปลาทอง', 90);
          } else {
            gameStore.getState().showToast('พลาดเป้าหมดเลย!', 'กด "เริ่มรอบใหม่ (ฟรี)" เพื่อปาใหม่อีกรอบ!');
          }
        }
      },
    });
  }

  private renderCarnivalModal(s: GameState): void {
    const prizeText = s.prizePlushies.length > 0 ? s.prizePlushies.join(' · ') : 'ยังไม่มีตุ๊กตารางวัล';
    const lastDraw = s.lastLotteryDraw
      ? `งวดล่าสุด (วันที่ ${s.lastLotteryDraw.day}): เลขที่ออก <b>${s.lastLotteryDraw.winningNumber}</b> ${s.lastLotteryDraw.wonAmount > 0 ? `<span style="color:#1e563b; font-weight:700;">ถูกรางวัล +฿${s.lastLotteryDraw.wonAmount.toLocaleString()}!</span>` : '(ยังไม่ถูก)'}`
      : 'ยังไม่มีผลออกรางวัล (ออกทุกเช้าตอนตื่นนอน 06:30 น.)';
    this.carnivalBodyEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:6px;">
        <div>
          <div class="v75-card-title" id="carnival-stats">ซุ้มปาลูกโป่ง 3D · ลูกดอกเหลือ ${this.carnivalDarts} · แตก ${this.carnivalHits}</div>
          <div style="font-size:11px; color:#555b62;">ลากนิ้ว/เมาส์เล็งเป้าด้านบน แล้วปล่อยมือเพื่อปาลูกดอก! · ตุ๊กตา: ${prizeText}</div>
        </div>
        <button class="home-up-btn secondary" id="btn-carnival-reset">เริ่มรอบใหม่ (ฟรี)</button>
      </div>
      <div class="v75-card" style="padding:7px 10px;">
        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:space-between;">
          <div style="font-size:11.5px; color:#1b1e22;"><b>สลากเลขท้าย 2 ตัว (฿80)</b> · ${lastDraw}</div>
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <input class="v75-input" id="lotto-num-input" maxlength="2" placeholder="00-99" inputmode="numeric" style="width:68px;" />
            <button class="home-up-btn" id="btn-lotto-buy">ซื้อ (฿80)</button>
            <button class="home-up-btn secondary" id="btn-lotto-rand">สุ่ม</button>
          </div>
        </div>
        <div class="v75-card-sub" style="margin-top:4px;">
          สลากที่ถืออยู่: <b>${s.lotteryTickets.length > 0 ? s.lotteryTickets.join(', ') : 'ยังไม่ได้ซื้อ'}</b>
        </div>
      </div>
    `;
    document.getElementById('btn-carnival-reset')?.addEventListener('click', () => {
      this.carnivalDarts = 3;
      this.carnivalHits = 0;
      this.carnival3D?.reset();
      const stEl = document.getElementById('carnival-stats');
      if (stEl) stEl.textContent = `ซุ้มปาลูกโป่ง 3D · ลูกดอกเหลือ 3 · แตก 0`;
    });
    document.getElementById('btn-lotto-rand')?.addEventListener('click', () => {
      const inp = document.getElementById('lotto-num-input') as HTMLInputElement | null;
      if (inp) inp.value = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    });
    document.getElementById('btn-lotto-buy')?.addEventListener('click', () => {
      const inp = document.getElementById('lotto-num-input') as HTMLInputElement | null;
      const val = (inp?.value || '').trim();
      if (!val) return;
      gameStore.getState().buyLotteryTicket(val);
    });
  }

  private renderSocialOsModal(s: GameState): void {
    const tabs = `
      <div class="g-chips" style="margin-bottom:10px; padding-bottom:8px; border-bottom:1px solid rgba(27,30,34,0.16);">
        <button class="home-up-btn ${this.socialTab === 'bank' ? '' : 'secondary'}" data-stab="bank">ธนาคาร (+5%/วัน)</button>
        <button class="home-up-btn ${this.socialTab === 'gram' ? '' : 'secondary'}" data-stab="gram">ทางไกลแกรม (${s.socialPosts.length})</button>
        <button class="home-up-btn ${this.socialTab === 'radar' ? '' : 'secondary'}" data-stab="radar">พยากรณ์ &amp; เรดาร์ผี</button>
      </div>
    `;
    let body = '';
    if (this.socialTab === 'bank') {
      body = `
        <div class="v75-panel-grid" style="margin-bottom:10px;">
          <div class="v75-card">
            <div class="v75-card-title">เงินสดติดตัว</div>
            <div class="v75-kpi">฿${s.money.toLocaleString()}</div>
          </div>
          <div class="v75-card">
            <div class="v75-card-title">เงินฝากธนาคาร (+5%/เช้า)</div>
            <div class="v75-kpi">฿${s.bankBalance.toLocaleString()}</div>
          </div>
          <div class="v75-card">
            <div class="v75-card-title">หนี้สินเชื่อด่วน</div>
            <div class="v75-kpi ${s.bankDebt > 0 ? 'warn' : ''}">฿${s.bankDebt.toLocaleString()}</div>
          </div>
        </div>
        <div class="v75-card" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
          <button class="home-up-btn" id="btn-bk-dep-500">ฝาก ฿500</button>
          <button class="home-up-btn" id="btn-bk-dep-1000">ฝาก ฿1,000</button>
          <button class="home-up-btn secondary" id="btn-bk-wd-500">ถอน ฿500</button>
          <button class="home-up-btn secondary" id="btn-bk-wd-1000">ถอน ฿1,000</button>
        </div>
        <div class="v75-card" style="display:flex; flex-wrap:wrap; gap:6px;">
          <button class="home-up-btn secondary" id="btn-bk-loan-2000">กู้ด่วน +฿2,000</button>
          <button class="home-up-btn" id="btn-bk-repay-1000">ชำระหนี้ ฿1,000</button>
          <button class="home-up-btn" id="btn-bk-repay-all">ปิดหนี้ทั้งหมด</button>
        </div>
      `;
    } else if (this.socialTab === 'gram') {
      const latestPhotos = s.photos.slice(0, 6);
      const pickerHtml = latestPhotos.length
        ? `<div class="v75-card" style="margin-bottom:10px;">
             <div class="v75-card-title" style="margin-bottom:6px;">เลือกรูปจากอัลบั้ม [I] โพสต์ลงทางไกลแกรม:</div>
             <div style="display:flex; gap:6px; overflow-x:auto; padding-bottom:4px;">
               ${latestPhotos
                 .map(
                   (p) => `<button class="home-up-btn secondary" style="padding:4px 7px; font-size:11px; white-space:nowrap;" data-post-photo="${p.id}">โพสต์: ${p.zone}</button>`
                 )
                 .join('')}
             </div>
           </div>`
        : `<div class="v75-card" style="margin-bottom:10px;"><div class="v75-card-sub">ยังไม่มีรูปถ่าย · กดถ่ายรูปแลนด์มาร์กหรือสตูดิโอภาพก่อนนะ!</div></div>`;
      const feedHtml = s.socialPosts.length
        ? s.socialPosts
            .map(
              (post) => `<div class="sg-post">
                  <img src="${post.photoDataUrl}" alt="${post.caption}" />
                  <div class="sg-post-body">
                    <div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:4px;">
                      <span>${post.caption} · ${post.timeText}</span>
                      <span style="color:#c85a32;">♥ ${post.likes}</span>
                    </div>
                    ${post.comments.map((c) => `<div class="sg-comment"><b>${c.author}:</b> ${c.text}</div>`).join('')}
                  </div>
                </div>`
            )
            .join('')
        : `<div class="v75-card"><div class="v75-card-sub">ยังไม่มีโพสต์ในฟีด · ลองโพสต์รูปแรกให้น้องมินกับเพื่อนๆ กดใจได้เลย!</div></div>`;
      body = pickerHtml + `<div style="max-height:360px; overflow-y:auto;">${feedHtml}</div>`;
    } else {
      const h = s.timeHours % 24;
      const isGhostHour = h >= 20 || h < 4.5;
      const weatherMap: Record<string, string> = {
        sunny: 'แจ่มใสแดดอ่อน',
        cloudy: 'เมฆมากลมเย็น',
        rain: 'ฝนตกถนนลื่น',
        storm: 'พายุฝนฟ้าคะนอง',
        mist: 'หมอกลงจัด',
        snow: 'หิมะโปรยบนดอย',
      };
      body = `
        <div class="v75-panel-grid">
          <div class="v75-card">
            <div class="v75-card-title">สภาพอากาศปัจจุบัน</div>
            <div class="v75-kpi" style="font-size:17px;">${weatherMap[s.weather] ?? s.weather}</div>
            <div class="v75-card-sub">เทศกาล: ${FESTIVAL_INFO[s.festivalMode]?.name ?? 'ปกติ'}</div>
          </div>
          <div class="v75-card">
            <div class="v75-card-title">เรดาร์ผีไทย (20:00–04:30 น.)</div>
            <div class="v75-kpi ${isGhostHour ? 'warn' : ''}" style="font-size:17px;">${isGhostHour ? 'เสี่ยงสูงมาก!' : 'ปลอดภัย (กลางวัน)'}</div>
            <div class="v75-card-sub">${isGhostHour ? 'ตรวจพบพลังงานผีตานี · เปรต · กระสือ ตามข้างทางและสวนกล้วย!' : 'ยังไม่พบสิ่งลี้ลับในเวลากลางวัน'}</div>
          </div>
          <div class="v75-card">
            <div class="v75-card-title">ระดับแอลกอฮอล์ในเลือด</div>
            <div class="v75-kpi ${s.alcoholLevel >= 25 ? 'warn' : ''}">${Math.round(s.alcoholLevel)}%</div>
            <div class="v75-card-sub">${s.alcoholLevel >= 25 ? 'ห้ามเข้าด่าน! ดื่มน้ำ/ชาไทยหรือนอนพักก่อนขับ' : 'ปกติ พร้อมผ่านด่านตำรวจ'}</div>
          </div>
        </div>
      `;
    }
    this.socialBodyEl.innerHTML = tabs + body;
    this.socialBodyEl.querySelectorAll<HTMLButtonElement>('[data-stab]').forEach((b) => {
      b.addEventListener('click', () => {
        this.socialTab = b.dataset.stab as 'bank' | 'gram' | 'radar';
        this.renderSocialOsModal(gameStore.getState());
      });
    });
    document.getElementById('btn-bk-dep-500')?.addEventListener('click', () => gameStore.getState().bankDeposit(500));
    document.getElementById('btn-bk-dep-1000')?.addEventListener('click', () => gameStore.getState().bankDeposit(1000));
    document.getElementById('btn-bk-wd-500')?.addEventListener('click', () => gameStore.getState().bankWithdraw(500));
    document.getElementById('btn-bk-wd-1000')?.addEventListener('click', () => gameStore.getState().bankWithdraw(1000));
    document.getElementById('btn-bk-loan-2000')?.addEventListener('click', () => gameStore.getState().bankTakeLoan(2000));
    document.getElementById('btn-bk-repay-1000')?.addEventListener('click', () => gameStore.getState().bankRepayLoan(1000));
    document.getElementById('btn-bk-repay-all')?.addEventListener('click', () => gameStore.getState().bankRepayLoan(gameStore.getState().bankDebt));
    this.socialBodyEl.querySelectorAll<HTMLButtonElement>('[data-post-photo]').forEach((b) => {
      b.addEventListener('click', () => {
        gameStore.getState().publishSocialPost(Number(b.dataset.postPhoto));
      });
    });
  }
}
