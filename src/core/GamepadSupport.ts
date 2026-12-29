export interface GamepadSample {
  connected: boolean;
  steer: number;    // -1 left .. +1 right
  throttle: number; // 0 .. 1
  brake: number;    // 0 .. 1
  shiftUpPressed: boolean;
  shiftDownPressed: boolean;
  hornPressed: boolean;
  lightsPressed: boolean;
  mapPressed: boolean;
}

/**
 * Lightweight zero-dependency Bluetooth/USB Gamepad API support (Xbox / PlayStation / MFi / Generic).
 * Plug in & play immediately on both PC and mobile browsers!
 */
export class GamepadSupport {
  private prevBtns: boolean[] = [];

  public poll(): GamepadSample {
    const out: GamepadSample = {
      connected: false,
      steer: 0,
      throttle: 0,
      brake: 0,
      shiftUpPressed: false,
      shiftDownPressed: false,
      hornPressed: false,
      lightsPressed: false,
      mapPressed: false,
    };
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return out;
    const pads = navigator.getGamepads();
    const gp = pads.find((p) => p && p.connected);
    if (!gp) return out;

    out.connected = true;
    const rawX = gp.axes[0] ?? 0;
    out.steer = Math.abs(rawX) > 0.12 ? rawX : 0;
    out.throttle = gp.buttons[7]?.value ?? 0; // RT / R2
    out.brake = gp.buttons[6]?.value ?? 0;    // LT / L2

    const isEdge = (idx: number) => {
      const now = Boolean(gp.buttons[idx]?.pressed);
      const was = Boolean(this.prevBtns[idx]);
      return now && !was;
    };

    out.shiftUpPressed = isEdge(5) || isEdge(0);   // RB / R1 / A
    out.shiftDownPressed = isEdge(4) || isEdge(1); // LB / L1 / B
    out.hornPressed = isEdge(2);                   // X / Square
    out.lightsPressed = isEdge(3);                 // Y / Triangle
    out.mapPressed = isEdge(9);                    // Start / Options

    this.prevBtns = gp.buttons.map((b) => Boolean(b.pressed));
    return out;
  }
}
