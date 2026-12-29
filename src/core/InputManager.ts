export type KeyCallback = (code: string) => void;

export class InputManager {
  private readonly keys = new Set<string>();
  private readonly keyDownListeners: KeyCallback[] = [];
  public mouseDeltaX = 0;
  public mouseDeltaY = 0;
  public isPointerLocked = false;
  public readonly isTouchDevice: boolean;

  // Virtual Mobile Touch Axes (multi-touch safe!)
  public virtualMoveX = 0; // -1 left .. +1 right
  public virtualMoveY = 0; // -1 back .. +1 forward
  public virtualSprint = false;
  public virtualSteer = 0; // +1 left .. -1 right (matching A/D sign)
  public virtualThrottle = 0; // 0..1
  public virtualBrake = 0; // 0..1

  private lookTouchId: number | null = null;
  private lastTouchX = 0;
  private lastTouchY = 0;

  // Desktop Click-and-Drag Look (works even when Pointer Lock is off — e.g. Driving Mode & Cockpit Mirrors!)
  private isMouseDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastMouseX = 0;
  private lastMouseY = 0;
  public lastClickWasDrag = false;
  public isActivelyLooking = false;

  constructor(private readonly domElement: HTMLElement) {
    // Only treat as touch-primary device on coarse touchscreens or mobile/tablet widths (never dump mobile buttons on 1920px mouse PCs!)
    this.isTouchDevice =
      window.matchMedia('(pointer: coarse)').matches ||
      (('ontouchstart' in window || navigator.maxTouchPoints > 0) && window.innerWidth <= 1180);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.domElement.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);

    // Multi-touch camera look on the 3D canvas itself (independent from virtual joystick/buttons!)
    this.domElement.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.domElement.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    this.domElement.addEventListener('touchend', this.handleTouchEnd);
    this.domElement.addEventListener('touchcancel', this.handleTouchEnd);
  }

  public onKeyDown(cb: KeyCallback): void {
    this.keyDownListeners.push(cb);
  }

  public triggerKey(code: string): void {
    for (const cb of this.keyDownListeners) {
      cb(code);
    }
  }

  public isDown(code: string): boolean {
    return this.keys.has(code);
  }

  public requestPointerLock(): void {
    if (this.isTouchDevice) return;
    if (document.pointerLockElement !== this.domElement) {
      const p = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      p?.catch?.(() => {});
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }

  public consumeMouseDelta(): { x: number; y: number } {
    const out = { x: this.mouseDeltaX, y: this.mouseDeltaY };
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return out;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Tab' || e.code === 'Space') {
      e.preventDefault();
    }
    if (!e.repeat) {
      this.triggerKey(e.code);
    }
    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.virtualMoveX = 0;
    this.virtualMoveY = 0;
    this.virtualSteer = 0;
    this.virtualThrottle = 0;
    this.virtualBrake = 0;
  };

  private handleMouseDown = (e: MouseEvent): void => {
    if (e.button !== 0 && e.button !== 2) return;
    this.isMouseDragging = true;
    this.isActivelyLooking = true;
    this.lastClickWasDrag = false;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  };

  private handleMouseUp = (): void => {
    this.isMouseDragging = false;
    this.isActivelyLooking = this.lookTouchId !== null;
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (this.isPointerLocked) {
      this.mouseDeltaX += e.movementX;
      this.mouseDeltaY += e.movementY;
      this.isActivelyLooking = true;
      return;
    }
    if (this.isMouseDragging) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY) > 6) {
        this.lastClickWasDrag = true;
      }
      this.mouseDeltaX += dx * 1.45;
      this.mouseDeltaY += dy * 1.35;
    }
  };

  private handlePointerLockChange = (): void => {
    this.isPointerLocked = document.pointerLockElement === this.domElement;
  };

  private handleTouchStart = (e: TouchEvent): void => {
    e.preventDefault();
    if (this.lookTouchId !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    this.lookTouchId = t.identifier;
    this.isActivelyLooking = true;
    this.lastTouchX = t.clientX;
    this.lastTouchY = t.clientY;
  };

  private handleTouchMove = (e: TouchEvent): void => {
    if (this.lookTouchId === null) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i];
      if (t.identifier === this.lookTouchId) {
        e.preventDefault();
        const dx = t.clientX - this.lastTouchX;
        const dy = t.clientY - this.lastTouchY;
        this.lastTouchX = t.clientX;
        this.lastTouchY = t.clientY;
        // Comfortable touch look sensitivity
        this.mouseDeltaX += dx * 2.1;
        this.mouseDeltaY += dy * 1.9;
        break;
      }
    }
  };

  private handleTouchEnd = (e: TouchEvent): void => {
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.lookTouchId) {
        this.lookTouchId = null;
        this.isActivelyLooking = this.isMouseDragging;
        break;
      }
    }
  };
}
