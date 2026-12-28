import { InputManager } from '../core/InputManager';
import { GameState } from '../state/gameStore';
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

  // Top-right quick utility buttons
  private btnView!: HTMLButtonElement;
  private btnSecondary!: HTMLButtonElement;

  private joyTouchId: number | null = null;
  private steerLeftHeld = false;
  private steerRightHeld = false;

  constructor(root: HTMLElement, input: InputManager) {
    this.root = root;
    this.input = input;
    this.mount();
  }

  private mount(): void {
    const wrap = document.createElement('div');
    wrap.className = 'touch-ui hidden';
    wrap.id = 'touch-ui';
    wrap.innerHTML = `
      <!-- Top-Right Compact Utility Row -->
      <div class="touch-top-actions">
        <button class="t-pill" id="t-map" aria-label="แผนที่">แผนที่</button>
        <button class="t-pill" id="t-bag" aria-label="กระเป๋า">กระเป๋า</button>
        <button class="t-pill" id="t-view" aria-label="มุมมอง">มุมมอง</button>
        <button class="t-pill" id="t-sec" aria-label="กางเต็นท์">กางเต็นท์</button>
        <button class="t-pill" id="t-photo" aria-label="ถ่ายรูป">ถ่ายรูป</button>
        <button class="t-pill" id="t-garage" aria-label="แต่งรถ">แต่งรถ</button>
        <button class="t-pill" id="t-fs" aria-label="เต็มจอ">เต็มจอ</button>
        <button class="t-pill" id="t-set" aria-label="ตั้งค่า">ตั้งค่า</button>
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

      <!-- Driving Touch Layer: Left Steer Buttons + Right Pedals & Exit -->
      <div class="touch-drive-layer hidden" id="touch-drive">
        <div class="touch-steer-pair">
          <button class="t-steer-btn" id="t-left" aria-label="เลี้ยวซ้าย">◀</button>
          <button class="t-steer-btn" id="t-right" aria-label="เลี้ยวขวา">▶</button>
        </div>
        <div class="touch-pedals-col">
          <div style="display:flex; gap:8px;">
            <button class="t-exit-btn" id="t-horn" style="background:rgba(200,90,50,0.85); border-color:#f4d37e;">แตร</button>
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
    this.btnView = wrap.querySelector('#t-view')!;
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
    const tap = (sel: string, fn: () => void) => {
      const el = wrap.querySelector(sel)!;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        fn();
      });
    };

    tap('#t-map', () => this.input.triggerKey('KeyM'));
    tap('#t-bag', () => this.input.triggerKey('KeyI'));
    tap('#t-photo', () => this.input.triggerKey('KeyP'));
    tap('#t-garage', () => this.input.triggerKey('KeyU'));
    tap('#t-fs', () => toggleFullscreenMode());
    tap('#t-set', () => this.input.triggerKey('KeyO'));
    tap('#t-interact', () => this.input.triggerKey('KeyE'));
    tap('#t-enter', () => this.input.triggerKey('KeyF'));
    tap('#t-exit', () => this.input.triggerKey('KeyF'));
    tap('#t-horn', () => this.input.triggerKey('KeyH'));

    tap('#t-view', () => {
      // Triggers V on foot (1st/3rd) OR C while driving (chase/cockpit)
      this.input.triggerKey('KeyV');
      this.input.triggerKey('KeyC');
    });

    tap('#t-sec', () => {
      // Triggers B on foot (pitch/pack tent) OR L while driving (headlights)
      this.input.triggerKey('KeyB');
      this.input.triggerKey('KeyL');
    });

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
  }

  public render(s: GameState): void {
    const showTouch =
      (this.input.isTouchDevice || window.innerWidth <= 900) &&
      s.gameMode === 'playing' &&
      s.activeModal === 'none';

    this.container.classList.toggle('hidden', !showTouch);
    if (!showTouch) return;

    const driving = s.controlMode === 'driving';
    this.footLayer.classList.toggle('hidden', driving);
    this.driveLayer.classList.toggle('hidden', !driving);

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
      if (prompt && prompt.key === 'F') {
        this.btnEnterCar.textContent = prompt.label;
        this.btnEnterCar.classList.remove('hidden');
        this.btnInteract.classList.add('hidden');
      } else if (prompt && prompt.key === 'E') {
        this.btnInteract.textContent = prompt.label;
        this.btnInteract.classList.remove('hidden');
        this.btnEnterCar.classList.add('hidden');
      } else {
        this.btnInteract.classList.add('hidden');
        this.btnEnterCar.classList.add('hidden');
      }
    }
  }
}
