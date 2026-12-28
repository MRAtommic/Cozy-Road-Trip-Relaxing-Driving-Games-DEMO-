/**
 * Interactive 3-Stage Thai Car Wash Bay Mini-Game (Mouse + Mobile Multi-Touch):
 *  Stage 1: Drag Real Animated Rubber Hose -> Pre-Soak Mud with Pressurized Water Spray
 *  Stage 2: Scrub with Yellow Sponge -> Erase Mud Patches & Build Thick White Soap Foam
 *  Stage 3: Drag Real Animated Rubber Hose -> Rinse Off All Soap Foam for Mirror Shine!
 */

export type WashTool = 'hose_soak' | 'sponge' | 'hose_rinse';

interface DirtSpot {
  x: number;
  y: number;
  r: number;
  soak: number; // 0..1 (Stage 1)
  clean: number; // 0..1 (Stage 2)
}

interface FoamBubble {
  x: number;
  y: number;
  r: number;
  rinse: number; // 0..1 (Stage 3)
}

interface WaterDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

export class CarWashMiniGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private paintHex: string;
  private onProgress: (stage: WashTool, pct: number) => void;
  private onComplete: () => void;
  private onSpraySound: () => void;
  private onScrubSound: () => void;

  private tool: WashTool = 'hose_soak';
  private spots: DirtSpot[] = [];
  private bubbles: FoamBubble[] = [];
  private drops: WaterDrop[] = [];

  private pointerDown = false;
  private pointerX = 270;
  private pointerY = 155;
  private rafId = 0;
  private soundCooldown = 0;
  private completed = false;
  private lastTime = 0;

  // Car silhouette bounds inside 540x310 canvas
  private readonly carX = 95;
  private readonly carY = 66;
  private readonly carW = 350;
  private readonly carH = 178;

  constructor(
    canvas: HTMLCanvasElement,
    paintHex: string,
    dirtLevel: number,
    onProgress: (stage: WashTool, pct: number) => void,
    onComplete: () => void,
    onSpraySound: () => void,
    onScrubSound: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.paintHex = paintHex;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onSpraySound = onSpraySound;
    this.onScrubSound = onScrubSound;

    // Generate authentic mud patches over the car body (always at least 14 patches so wash feels tactile!)
    const count = Math.max(14, Math.min(30, Math.round(12 + dirtLevel * 0.18)));
    for (let i = 0; i < count; i++) {
      this.spots.push({
        x: this.carX + 34 + Math.random() * (this.carW - 68),
        y: this.carY + 26 + Math.random() * (this.carH - 52),
        r: 18 + Math.random() * 18,
        soak: 0,
        clean: 0,
      });
    }

    this.bindInput();
    this.lastTime = performance.now();
    this.onProgress(this.tool, 0);
    this.loop();
  }

  public setTool(t: WashTool): void {
    this.tool = t;
    this.emitProgress();
  }

  public getTool(): WashTool {
    return this.tool;
  }

  public destroy(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private toCanvasCoords(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = ((clientX - rect.left) / rect.width) * this.canvas.width;
    this.pointerY = ((clientY - rect.top) / rect.height) * this.canvas.height;
  }

  private bindInput(): void {
    const down = (e: PointerEvent) => {
      e.preventDefault();
      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointerDown = true;
      this.toCanvasCoords(e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      this.toCanvasCoords(e.clientX, e.clientY);
    };
    const up = () => {
      this.pointerDown = false;
    };
    this.canvas.addEventListener('pointerdown', down);
    this.canvas.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }

  private emitProgress(): number {
    let pct = 0;
    if (this.tool === 'hose_soak') {
      const avg = this.spots.reduce((s, p) => s + p.soak, 0) / Math.max(1, this.spots.length);
      pct = Math.min(100, Math.round(avg * 100));
    } else if (this.tool === 'sponge') {
      const avg = this.spots.reduce((s, p) => s + p.clean, 0) / Math.max(1, this.spots.length);
      pct = Math.min(100, Math.round(avg * 100));
    } else {
      if (this.bubbles.length === 0) {
        pct = 100;
      } else {
        const avg = this.bubbles.reduce((s, b) => s + b.rinse, 0) / this.bubbles.length;
        pct = Math.min(100, Math.round(avg * 100));
      }
    }
    this.onProgress(this.tool, pct);
    return pct;
  }

  private applyToolWork(dt: number): void {
    if (!this.pointerDown || this.completed) return;

    this.soundCooldown -= dt;
    if (this.soundCooldown <= 0) {
      if (this.tool === 'sponge') {
        this.onScrubSound();
        this.soundCooldown = 0.22;
      } else {
        this.onSpraySound();
        this.soundCooldown = 0.52;
      }
    }

    const px = this.pointerX;
    const py = this.pointerY;

    if (this.tool === 'hose_soak' || this.tool === 'hose_rinse') {
      // Spawn live pressurized water droplets from the hose nozzle!
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 110;
        this.drops.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.2,
        });
      }
    }

    if (this.tool === 'hose_soak') {
      for (const sp of this.spots) {
        const d = Math.hypot(sp.x - px, sp.y - py);
        if (d < sp.r + 34) {
          sp.soak = Math.min(1, sp.soak + dt * 2.8);
        }
      }
      if (this.emitProgress() >= 96) {
        for (const sp of this.spots) sp.soak = 1;
        this.tool = 'sponge';
        this.emitProgress();
      }
    } else if (this.tool === 'sponge') {
      let scrubbed = false;
      for (const sp of this.spots) {
        const d = Math.hypot(sp.x - px, sp.y - py);
        if (d < sp.r + 32) {
          if (sp.clean < 1) scrubbed = true;
          sp.clean = Math.min(1, sp.clean + dt * 2.4);
        }
      }
      // Build fluffy white soap foam bubbles wherever the yellow sponge scrubs over the car!
      const onCar =
        px >= this.carX + 12 &&
        px <= this.carX + this.carW - 12 &&
        py >= this.carY + 12 &&
        py <= this.carY + this.carH - 12;
      if ((scrubbed || onCar) && this.bubbles.length < 75 && Math.random() < 0.55) {
        this.bubbles.push({
          x: px + (Math.random() - 0.5) * 32,
          y: py + (Math.random() - 0.5) * 26,
          r: 12 + Math.random() * 15,
          rinse: 0,
        });
      }
      if (this.emitProgress() >= 96) {
        for (const sp of this.spots) sp.clean = 1;
        // Ensure nice soap foam coverage for satisfying Stage 3 rinse!
        while (this.bubbles.length < 22) {
          this.bubbles.push({
            x: this.carX + 36 + Math.random() * (this.carW - 72),
            y: this.carY + 30 + Math.random() * (this.carH - 60),
            r: 16 + Math.random() * 14,
            rinse: 0,
          });
        }
        this.tool = 'hose_rinse';
        this.emitProgress();
      }
    } else if (this.tool === 'hose_rinse') {
      for (const b of this.bubbles) {
        const d = Math.hypot(b.x - px, b.y - py);
        if (d < b.r + 38) {
          b.rinse = Math.min(1, b.rinse + dt * 3.1);
        }
      }
      if (this.emitProgress() >= 96) {
        this.completed = true;
        this.destroy();
        this.onComplete();
      }
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // 1. Wet Concrete Thai Car Wash Bay Floor + Drain Grates
    ctx.fillStyle = '#33414c';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Wet water puddle shimmer around car
    const wetGrad = ctx.createRadialGradient(w / 2, h / 2, 70, w / 2, h / 2, 230);
    wetGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    wetGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = wetGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Top-Down Vehicle Body Silhouette in Player's Real Paint Color!
    const cx = this.carX;
    const cy = this.carY;
    const cw = this.carW;
    const ch = this.carH;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.roundRect(cx + 6, cy + 10, cw, ch, 34);
    ctx.fill();

    // Side mirrors
    ctx.fillStyle = this.paintHex;
    ctx.fillRect(cx + 225, cy - 12, 16, 14);
    ctx.fillRect(cx + 225, cy + ch - 2, 16, 14);

    // Main car body
    ctx.fillStyle = this.paintHex;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, ch, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Windshield & Rear Window + Cabin Roof
    ctx.fillStyle = '#1b2b38';
    ctx.beginPath();
    ctx.roundRect(cx + 76, cy + 16, 185, ch - 32, 16);
    ctx.fill();
    ctx.fillStyle = this.paintHex;
    ctx.beginPath();
    ctx.roundRect(cx + 106, cy + 24, 118, ch - 48, 10);
    ctx.fill();

    // Headlights & Taillights
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(cx + cw - 10, cy + 20, 8, 30);
    ctx.fillRect(cx + cw - 10, cy + ch - 50, 8, 30);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx + 2, cy + 20, 8, 30);
    ctx.fillRect(cx + 2, cy + ch - 50, 8, 30);

    // Glossy sparkle gleam when car is clean!
    if (this.tool === 'hose_rinse') {
      const shineGrad = ctx.createLinearGradient(cx, cy, cx + cw, cy + ch);
      shineGrad.addColorStop(0, 'rgba(255,255,255,0)');
      shineGrad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
      shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shineGrad;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cw, ch, 32);
      ctx.fill();
    }

    // 3. Mud & Road Dirt Splatters (darkens & softens when soaked in Stage 1; scrubs off in Stage 2!)
    for (const sp of this.spots) {
      const alpha = (1 - sp.clean) * 0.92;
      if (alpha <= 0.02) continue;
      ctx.fillStyle =
        sp.soak > 0.5
          ? `rgba(74, 56, 36, ${alpha.toFixed(2)})` // wet mud ready for sponge!
          : `rgba(128, 92, 52, ${alpha.toFixed(2)})`; // dry mud
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
      if (sp.soak > 0.25) {
        ctx.strokeStyle = `rgba(125, 211, 252, ${(sp.soak * alpha * 0.8).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }

    // 4. Fluffy Bubbly White Soap Foam (built in Stage 2, blasted away in Stage 3!)
    for (const b of this.bubbles) {
      const alpha = (1 - b.rinse) * 0.9;
      if (alpha <= 0.02) continue;
      ctx.fillStyle = `rgba(242, 250, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(147, 197, 253, ${(alpha * 0.65).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 5. Pressurized Water Droplets
    ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
    for (const d of this.drops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Real Animated Rubber Water Hose OR Yellow Wash Sponge Cursor!
    if (this.tool === 'hose_soak' || this.tool === 'hose_rinse') {
      // Wall hose reel at bottom-left -> curves smoothly via Quadratic Bezier to user's nozzle!
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(16, h - 10);
      ctx.quadraticCurveTo(this.pointerX * 0.45, h - 18, this.pointerX, this.pointerY + 12);
      ctx.stroke();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Brass/Chrome Spray Nozzle
      ctx.fillStyle = '#e2e8f0';
      ctx.beginPath();
      ctx.arc(this.pointerX, this.pointerY + 8, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (this.pointerDown) {
        // Active pressurized spray fan!
        const sprayG = ctx.createRadialGradient(this.pointerX, this.pointerY, 4, this.pointerX, this.pointerY, 40);
        sprayG.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
        sprayG.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = sprayG;
        ctx.beginPath();
        ctx.arc(this.pointerX, this.pointerY, 40, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Tactile Yellow & Green Car-Wash Sponge!
      ctx.save();
      ctx.translate(this.pointerX, this.pointerY);
      ctx.rotate(this.pointerDown ? Math.sin(performance.now() * 0.025) * 0.16 : -0.1);
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-24, -16, 48, 32, 9);
      ctx.fill();
      ctx.stroke();
      // Sponge pores
      ctx.fillStyle = '#ca8a04';
      for (const [ox, oy] of [[-12, -5], [0, 4], [11, -4], [-5, 7], [9, 6]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private loop = (): void => {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.applyToolWork(dt);

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.life -= dt;
      if (d.life <= 0) this.drops.splice(i, 1);
    }

    this.draw();
    if (!this.completed) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };
}
