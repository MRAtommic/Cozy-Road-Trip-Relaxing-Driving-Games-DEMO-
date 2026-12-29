import { InputManager } from '../core/InputManager';
import { GameState, gameStore } from '../state/gameStore';
import { toggleFullscreenMode } from './HUD';

/**
 * Clean, ergonomic Mobile & Tablet Touch Controls (Multi-touch Joystick + Driving Pedals + Quick Action Pills).
 * Automatically shown on touch devices or compact viewports; hidden cleanly on desktop mouse/keyboard.
 */
export class TouchControls {
  private readonly root: HTMLElement;
  private readonly input: InputManager;
  private container!: HTMLElement;

  // Foot mode elements
  private footLayer!: HTMLElement;
  private joyBase!: HTMLElement;
  private joyKnob!: HTMLElement;
  private btnInteract!: HTMLButtonElement;
  private btnEnterCar!: HTMLButtonElement;

  // Driving mode elements
  private driveLayer!: HTMLElement;
  private btnDriveAct!: HTMLButtonElement;
  private gearPairEl!: HTMLElement;

  // Top-right compact utility bar + collapsible menu drawer (Zero clutter!)
  private btnView!: HTMLButtonElement;
  private btnRadio!: HTMLButtonElement;
  private btnRadioNext!: HTMLButtonElement;
  private btnWiper!: HTMLButtonElement;
  private btnHazard!: HTMLButtonElement;
  private btnMenu!: HTMLButtonElement;
  private menuDrawer!: HTMLElement;
  private btnSecondary!: HTMLButtonElement;
  private menuOpen = false;
  private onToggleRadio?: () => void;
  private onNextRadio?: () => void;
  private onNosHold?: (held: boolean) => void;
  private onCallGirlfriend?: () => void;
  private onPoliceDuty?: () => void;
  private onKissGirlfriend?: () => void;

  private joyTouchId: number | null = null;
  private steerLeftHeld = false;
  private steerRightHeld = false;

  constructor(root: HTMLElement, input: InputManager) {
    this.root = root;
    this.input = input;
    this.mount();
  }

  public setRadioCallbacks(
    onToggle: () => void,
    onNext: () => void,
    onNosHold?: (held: boolean) => void,
    onCallGirlfriend?: () => void,
    onPoliceDuty?: () => void,
    onKissGirlfriend?: () => void
  ): void {
    this.onToggleRadio = onToggle;
    this.onNextRadio = onNext;
    this.onNosHold = onNosHold;
    this.onCallGirlfriend = onCallGirlfriend;
    this.onPoliceDuty = onPoliceDuty;
    this.onKissGirlfriend = onKissGirlfriend;
  }

  public setRadioPlaying(playing: boolean): void {
    if (!this.btnRadio) return;
    this.btnRadio.classList.toggle('active', playing);
    this.btnRadio.textContent = playing ? 'เพลง:เปิด' : 'เพลง';
  }

  private mount(): void {
    const wrap = document.createElement('div');
    wrap.className = 'touch-ui hidden';
    wrap.id = 'touch-ui';
    wrap.innerHTML = `
      <!-- Top-Right Clean Single-Row Controls + Collapsible Drawer -->
      <div class="touch-top-wrap">
        <div class="touch-top-actions">
          <button class="t-pill" id="t-map" aria-label="แผนที่">แผนที่</button>
          <button class="t-pill hidden" id="t-radio" aria-label="เปิดปิดเพลง">เพลง</button>
          <button class="t-pill" id="t-view" aria-label="มุมมอง">กล้อง</button>
          <button class="t-pill t-menu-btn" id="t-menu" aria-label="เมนู">เมนู ▾</button>
        </div>
        <div class="touch-menu-drawer hidden" id="t-drawer">
          <button class="t-pill" id="t-engine">สตาร์ท/ดับรถ</button>
          <button class="t-pill" id="t-selfie">โหมด Selfie</button>
          <button class="t-pill" id="t-social-os">ธนาคาร &amp; โซเชียล</button>
          <button class="t-pill" id="t-carnival">งานวัด &amp; หวย</button>
          <button class="t-pill" id="t-pitstop">ซ่อมรถ Pit Stop</button>
          <button class="t-pill" id="t-mookratha">ปาร์ตี้หมูกระทะ</button>
          <button class="t-pill" id="t-wedding">งานแต่งริมหาด</button>
          <button class="t-pill" id="t-fridge">ตู้เย็นบ้าน</button>
          <button class="t-pill" id="t-cooler">กระติกน้ำแข็ง</button>
          <button class="t-pill" id="t-life-hub">ชีวิต &amp; ธุรกิจ</button>
          <button class="t-pill" id="t-home-upgrade">แต่งบ้าน 2 ชั้น</button>
          <button class="t-pill" id="t-window">กระจกรถ</button>
          <button class="t-pill t-pill-police" id="t-police-duty">สมัครตำรวจ 191</button>
          <button class="t-pill t-pill-gf" id="t-call-gf">เรียกแฟนขึ้นรถ</button>
          <button class="t-pill" id="t-call-friends">ชวนเพื่อนขึ้นรถ</button>
          <button class="t-pill t-pill-gf" id="t-kiss-gf">จุ๊บแฟน</button>
          <button class="t-pill" id="t-weather">สลับสภาพอากาศ</button>
          <button class="t-pill" id="t-tow-car">ลากรถกลับถนน</button>
          <button class="t-pill hidden" id="t-radio-next">เปลี่ยนคลื่น FM</button>
          <button class="t-pill" id="t-sec">กางเต็นท์</button>
          <button class="t-pill hidden" id="t-wiper">ปัดน้ำฝน</button>
          <button class="t-pill hidden" id="t-hazard">ไฟฉุกเฉิน</button>
          <button class="t-pill" id="t-bag">กระเป๋า</button>
          <button class="t-pill" id="t-photo">ถ่ายรูป</button>
          <button class="t-pill" id="t-studio">สตูดิโอภาพ</button>
          <button class="t-pill" id="t-garage">แต่งรถ</button>
          <button class="t-pill" id="t-cine">ซ่อนจอ</button>
          <button class="t-pill" id="t-fs">เต็มจอ</button>
          <button class="t-pill" id="t-set">ตั้งค่า</button>
        </div>
      </div>

      <!-- On-Foot Touch Layer: Left Virtual Joystick + Right Context Action Buttons -->
      <div class="touch-foot-layer" id="touch-foot">
        <div class="joy-base" id="joy-base">
          <div class="joy-knob" id="joy-knob"></div>
        </div>
        <div class="touch-foot-right">
          <button class="t-action-btn hidden" id="t-interact">โต้ตอบ</button>
          <button class="t-enter-btn hidden" id="t-enter">ขึ้นรถ</button>
        </div>
      </div>

      <!-- Driving Touch Layer: Left Steer Buttons + Manual Gear Paddles + Right Pedals & Exit -->
      <div class="touch-drive-layer hidden" id="touch-drive">
        <div class="touch-steer-wrap">
          <div class="touch-gear-pair hidden" id="t-gear-pair">
            <button class="t-gear-btn" id="t-gear-down">เกียร์ -</button>
            <button class="t-gear-btn" id="t-gear-up">เกียร์ +</button>
          </div>
          <div class="touch-steer-pair">
            <button class="t-steer-btn" id="t-left" aria-label="เลี้ยวซ้าย">◀</button>
            <button class="t-steer-btn" id="t-right" aria-label="เลี้ยวขวา">▶</button>
          </div>
        </div>
        <div class="touch-pedals-col">
          <button class="t-action-btn hidden" id="t-drive-act" style="padding:9px 14px; font-size:12.5px;">โต้ตอบ</button>
          <div style="display:flex; gap:6px;">
            <button class="t-exit-btn t-nos-btn" id="t-nos">NOS</button>
            <button class="t-exit-btn t-horn-btn" id="t-horn">แตร</button>
            <button class="t-exit-btn" id="t-exit">ลงรถ</button>
          </div>
          <div class="touch-pedals">
            <button class="t-pedal brake" id="t-brake">เบรก</button>
            <button class="t-pedal gas" id="t-gas">เร่ง</button>
          </div>
        </div>
      </div>
    `;
    this.root.appendChild(wrap);

    this.container = wrap;
    this.footLayer = wrap.querySelector('#touch-foot')!;
    this.driveLayer = wrap.querySelector('#touch-drive')!;
    this.joyBase = wrap.querySelector('#joy-base')!;
    this.joyKnob = wrap.querySelector('#joy-knob')!;
    this.btnInteract = wrap.querySelector('#t-interact')!;
    this.btnEnterCar = wrap.querySelector('#t-enter')!;
    this.btnDriveAct = wrap.querySelector('#t-drive-act')!;
    this.gearPairEl = wrap.querySelector('#t-gear-pair')!;
    this.btnView = wrap.querySelector('#t-view')!;
    this.btnRadio = wrap.querySelector('#t-radio')!;
    this.btnRadioNext = wrap.querySelector('#t-radio-next')!;
    this.btnWiper = wrap.querySelector('#t-wiper')!;
    this.btnHazard = wrap.querySelector('#t-hazard')!;
    this.btnMenu = wrap.querySelector('#t-menu')!;
    this.menuDrawer = wrap.querySelector('#t-drawer')!;
    this.btnSecondary = wrap.querySelector('#t-sec')!;

    this.bindJoystick();
    this.bindButtons(wrap);
  }

  private bindJoystick(): void {
    const maxR = 40;

    const updateKnob = (clientX: number, clientY: number) => {
      const rect = this.joyBase.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      this.joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      this.input.virtualMoveX = dx / maxR;
      this.input.virtualMoveY = -dy / maxR; // up = +1 forward
      this.input.virtualSprint = dist > maxR * 0.88;
    };

    const resetKnob = () => {
      this.joyTouchId = null;
      this.joyKnob.style.transform = 'translate(0px, 0px)';
      this.input.virtualMoveX = 0;
      this.input.virtualMoveY = 0;
      this.input.virtualSprint = false;
    };

    this.joyBase.addEventListener(
      'touchstart',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        const t = e.changedTouches[0];
        if (!t) return;
        this.joyTouchId = t.identifier;
        updateKnob(t.clientX, t.clientY);
      },
      { passive: false }
    );

    this.joyBase.addEventListener(
      'touchmove',
      (e) => {
        e.preventDefault();
        e.stopPropagation();
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joyTouchId) {
            updateKnob(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endHandler = (e: TouchEvent) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joyTouchId) {
          resetKnob();
          break;
        }
      }
    };
    this.joyBase.addEventListener('touchend', endHandler);
    this.joyBase.addEventListener('touchcancel', endHandler);
  }

  private bindHold(el: HTMLElement, onChange: (down: boolean) => void): void {
    const down = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('pressed');
      onChange(true);
    };
    const up = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.remove('pressed');
      onChange(false);
    };
    el.addEventListener('touchstart', down, { passive: false });
    el.addEventListener('touchend', up, { passive: false });
    el.addEventListener('touchcancel', up, { passive: false });
    el.addEventListener('mousedown', down);
    el.addEventListener('mouseup', up);
    el.addEventListener('mouseleave', up);
  }

  private bindButtons(wrap: HTMLElement): void {
    const closeMenu = () => {
      this.menuOpen = false;
      this.menuDrawer.classList.add('hidden');
      this.btnMenu.classList.remove('active');
      this.btnMenu.textContent = 'เมนู ▾';
    };

    const tap = (sel: string, fn: () => void, autoClose = false) => {
      const el = wrap.querySelector(sel)!;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (autoClose) closeMenu();
        fn();
      });
    };

    tap('#t-menu', () => {
      this.menuOpen = !this.menuOpen;
      this.menuDrawer.classList.toggle('hidden', !this.menuOpen);
      this.btnMenu.classList.toggle('active', this.menuOpen);
      this.btnMenu.textContent = this.menuOpen ? 'ปิด ▴' : 'เมนู ▾';
    });

    tap('#t-engine', () => gameStore.getState().toggleEngine(), true);
    tap('#t-selfie', () => gameStore.getState().toggleSelfieMode(), true);
    tap('#t-wedding', () => gameStore.getState().hostBeachWedding(), true);
    tap('#t-social-os', () => gameStore.getState().openModal('social_os'), true);
    tap('#t-carnival', () => gameStore.getState().openModal('carnival'), true);
    tap('#t-pitstop', () => gameStore.getState().openModal('pitstop'), true);
    tap('#t-mookratha', () => gameStore.getState().openModal('mookratha_party'), true);
    tap('#t-fridge', () => gameStore.getState().openModal('fridge'), true);
    tap('#t-cooler', () => gameStore.getState().openModal('cooler'), true);
    tap('#t-life-hub', () => gameStore.getState().openModal('life_hub'), true);
    tap('#t-window', () => gameStore.getState().toggleCarWindow(), true);
    tap('#t-home-upgrade', () => gameStore.getState().openModal('home_upgrade'), true);
    tap('#t-police-duty', () => this.onPoliceDuty?.(), true);
    tap('#t-call-gf', () => this.onCallGirlfriend?.(), true);
    tap('#t-call-friends', () => window.dispatchEvent(new CustomEvent('roadtrip:call-friends')), true);
    tap('#t-kiss-gf', () => this.onKissGirlfriend?.(), true);
    tap('#t-weather', () => {
      const order: Array<'sunny' | 'cloudy' | 'rain' | 'storm' | 'mist' | 'snow'> = [
        'sunny',
        'cloudy',
        'rain',
        'storm',
        'mist',
        'snow',
      ];
      const cur = gameStore.getState().weather;
      const next = order[(order.indexOf(cur) + 1) % order.length];
      gameStore.getState().setWeather(next);
    }, true);
    tap('#t-tow-car', () => this.input.triggerKey('Backspace'), true);
    tap('#t-map', () => this.input.triggerKey('KeyM'), true);
    tap('#t-radio', () => this.onToggleRadio?.());
    tap('#t-radio-next', () => this.onNextRadio?.());
    tap('#t-wiper', () => this.input.triggerKey('KeyK'), true);
    tap('#t-hazard', () => this.input.triggerKey('KeyX'), true);
    tap('#t-bag', () => this.input.triggerKey('KeyI'), true);
    tap('#t-photo', () => this.input.triggerKey('KeyP'), true);
    tap('#t-studio', () => this.input.triggerKey('F4'), true);
    tap('#t-garage', () => this.input.triggerKey('KeyU'), true);
    tap('#t-cine', () => this.input.triggerKey('F2'), true);
    tap('#t-fs', () => toggleFullscreenMode(), true);
    tap('#t-set', () => this.input.triggerKey('KeyO'), true);
    tap('#t-interact', () => this.input.triggerKey('KeyE'));
    tap('#t-drive-act', () => this.input.triggerKey('KeyY'));
    tap('#t-enter', () => this.input.triggerKey('KeyF'));
    tap('#t-exit', () => this.input.triggerKey('KeyF'));
    tap('#t-horn', () => this.input.triggerKey('KeyH'));
    tap('#t-gear-down', () => this.input.triggerKey('KeyQ'));
    tap('#t-gear-up', () => this.input.triggerKey('KeyE'));

    tap('#t-view', () => {
      // Triggers V on foot (1st/3rd) OR C while driving (chase/cockpit)
      this.input.triggerKey('KeyV');
      this.input.triggerKey('KeyC');
    });

    tap(
      '#t-sec',
      () => {
        // Triggers B on foot (pitch/pack tent) OR L while driving (headlights)
        this.input.triggerKey('KeyB');
        this.input.triggerKey('KeyL');
      },
      true
    );

    const syncSteer = () => {
      this.input.virtualSteer = (this.steerLeftHeld ? 1 : 0) - (this.steerRightHeld ? 1 : 0);
    };

    this.bindHold(wrap.querySelector('#t-left')!, (down) => {
      this.steerLeftHeld = down;
      syncSteer();
    });
    this.bindHold(wrap.querySelector('#t-right')!, (down) => {
      this.steerRightHeld = down;
      syncSteer();
    });
    this.bindHold(wrap.querySelector('#t-gas')!, (down) => {
      this.input.virtualThrottle = down ? 1 : 0;
    });
    this.bindHold(wrap.querySelector('#t-brake')!, (down) => {
      this.input.virtualBrake = down ? 1 : 0;
    });
    this.bindHold(wrap.querySelector('#t-nos')!, (down) => {
      this.onNosHold?.(down);
    });
  }

  public render(s: GameState): void {
    const showTouch =
      (this.input.isTouchDevice || window.innerWidth <= 900) &&
      s.gameMode === 'playing' &&
      s.activeModal === 'none' &&
      !s.cinematicHud;

    this.container.classList.toggle('hidden', !showTouch);
    document.body.classList.toggle('touch-active', showTouch);
    if (!showTouch) {
      if (this.menuOpen) {
        this.menuOpen = false;
        this.menuDrawer.classList.add('hidden');
        this.btnMenu.classList.remove('active');
        this.btnMenu.textContent = 'เมนู ▾';
      }
      return;
    }

    const driving = s.controlMode === 'driving';
    this.footLayer.classList.toggle('hidden', driving);
    this.driveLayer.classList.toggle('hidden', !driving);
    this.gearPairEl.classList.toggle('hidden', !driving || s.settings.transmission !== 'manual');
    this.btnRadio.classList.toggle('hidden', !driving);
    this.btnRadioNext.classList.toggle('hidden', !driving);
    this.btnWiper.classList.toggle('hidden', !driving);
    this.btnHazard.classList.toggle('hidden', !driving);

    this.btnView.textContent = driving
      ? s.cameraMode === 'hood'
        ? 'ในรถ'
        : 'กล้อง'
      : s.footCameraMode === 'third'
      ? '3rd'
      : '1st';
    this.btnSecondary.textContent = driving
      ? s.headlights
        ? 'ไฟ:เปิด'
        : 'ไฟหน้า'
      : s.campPitched
      ? 'เก็บเต็นท์'
      : 'กางเต็นท์';

    if (!driving) {
      const prompt = s.interactionPrompt;
      // Show "ขึ้นรถ" INDEPENDENTLY whenever near the car so gas pumps / shops NEVER block boarding on mobile!
      if (s.canBoardVehicle) {
        this.btnEnterCar.textContent = 'ขึ้นขับรถ';
        this.btnEnterCar.classList.remove('hidden');
      } else {
        this.btnEnterCar.classList.add('hidden');
      }

      if (prompt && prompt.key === 'E') {
        this.btnInteract.textContent = prompt.label;
        this.btnInteract.classList.remove('hidden');
      } else {
        this.btnInteract.classList.add('hidden');
      }
    } else {
      const prompt = s.interactionPrompt;
      if (s.fuel <= 0.15) {
        this.btnDriveAct.textContent = 'เติมน้ำมันฉุกเฉิน (+40%)';
        this.btnDriveAct.classList.remove('hidden');
      } else if (prompt && (prompt.key === 'Y' || prompt.key === 'E')) {
        this.btnDriveAct.textContent = prompt.label;
        this.btnDriveAct.classList.remove('hidden');
      } else {
        this.btnDriveAct.classList.add('hidden');
      }
    }
  }
}
