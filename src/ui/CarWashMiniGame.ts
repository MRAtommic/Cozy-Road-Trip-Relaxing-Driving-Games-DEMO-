/**
 * LIVE 3D REAL-VEHICLE Interactive Car Wash Overlay (Mouse + Mobile Touch):
 * Transparent full-screen interactive layer directly over YOUR REAL 3D VEHICLE parked inside the 3D Car Wash Bay!
 *  - Stage 1: Drag real curved rubber water hose across your real 3D car -> sprays pressurized water jet & droplets!
 *  - Stage 2: Scrub yellow sponge directly over your real 3D car -> builds clinging 3D soap foam & scrubs off 3D mud!
 *  - Stage 3: Drag real curved rubber water hose across your real 3D car -> blasts off all 3D soap foam for mirror shine!
 */

export type WashTool = 'hose_soak' | 'sponge' | 'hose_rinse';

interface ScreenBubble {
  x: number;
  y: number;
  r: number;
  life: number;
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
  private onProgress: (stage: WashTool, pct: number, spraying: boolean) => void;
  private onComplete: () => void;
  private onSpraySound: () => void;
  private onScrubSound: () => void;

  private tool: WashTool = 'hose_soak';
  private stageProg = 0; // 0..100 for current stage
  private bubbles: ScreenBubble[] = [];
  private drops: WaterDrop[] = [];

  private pointerDown = false;
  private pointerX = 0;
  private pointerY = 0;
  private lastX = 0;
  private lastY = 0;
  private rafId = 0;
  private soundCooldown = 0;
  private completed = false;
  private lastTime = 0;

  private handleResize = () => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  };

  private handlePointerUp = () => {
    this.pointerDown = false;
    this.onProgress(this.tool, Math.round(this.stageProg), false);
  };

  constructor(
    canvas: HTMLCanvasElement,
    _paintHex: string,
    _dirtLevel: number,
    onProgress: (stage: WashTool, pct: number, spraying: boolean) => void,
    onComplete: () => void,
    onSpraySound: () => void,
    onScrubSound: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onSpraySound = onSpraySound;
    this.onScrubSound = onScrubSound;

    this.handleResize();
    this.pointerX = this.canvas.width * 0.5;
    this.pointerY = this.canvas.height * 0.48;
    this.lastX = this.pointerX;
    this.lastY = this.pointerY;

    this.bindInput();
    this.lastTime = performance.now();
    this.onProgress(this.tool, 0, false);
    this.loop();
  }

  public setTool(t: WashTool): void {
    this.tool = t;
    this.stageProg = 0;
    this.onProgress(this.tool, 0, false);
  }

  public getTool(): WashTool {
    return this.tool;
  }

  public destroy(): void {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private bindInput(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);

    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.canvas.setPointerCapture?.(e.pointerId);
      this.pointerDown = true;
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.onProgress(this.tool, Math.round(this.stageProg), true);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this.pointerX = e.clientX;
      this.pointerY = e.clientY;
    });
  }

  private applyToolWork(dt: number): void {
    if (!this.pointerDown || this.completed) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const px = this.pointerX;
    const py = this.pointerY;
    const moveDist = Math.hypot(px - this.lastX, py - this.lastY);
    this.lastX = px;
    this.lastY = py;

    // Center wash zone covering your real 3D car in the viewport!
    const inCarZone = px > w * 0.14 && px < w * 0.86 && py > h * 0.14 && py < h * 0.82;

    this.soundCooldown -= dt;
    if (this.soundCooldown <= 0) {
      if (this.tool === 'sponge') {
        if (moveDist > 2) {
          this.onScrubSound();
          this.soundCooldown = 0.22;
        }
      } else {
        this.onSpraySound();
        this.soundCooldown = 0.5;
      }
    }

    if (this.tool === 'hose_soak' || this.tool === 'hose_rinse') {
      // Pressurized blue-white water jet spray particles!
      for (let i = 0; i < 7; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 65 + Math.random() * 145;
        this.drops.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          life: 0.34 + Math.random() * 0.22,
        });
      }
      if (inCarZone) {
        this.stageProg = Math.min(100, this.stageProg + dt * 26 + Math.min(1.6, moveDist * 0.04));
      }
    } else {
      // Yellow Sponge Scrubbing -> spawns crisp white foam suds right where you scrub over the real 3D car!
      if (inCarZone && (moveDist > 1.5 || Math.random() < 0.35)) {
        this.bubbles.push({
          x: px + (Math.random() - 0.5) * 34,
          y: py + (Math.random() - 0.5) * 28,
          r: 10 + Math.random() * 16,
          life: 1.45,
        });
        this.stageProg = Math.min(100, this.stageProg + dt * 18 + Math.min(2.0, moveDist * 0.055));
      }
    }

    this.onProgress(this.tool, Math.round(this.stageProg), true);

    if (this.stageProg >= 100) {
      if (this.tool === 'hose_soak') {
        this.tool = 'sponge';
        this.stageProg = 0;
        this.onProgress(this.tool, 0, true);
      } else if (this.tool === 'sponge') {
        this.tool = 'hose_rinse';
        this.stageProg = 0;
        this.onProgress(this.tool, 0, true);
      } else {
        this.completed = true;
        this.onProgress(this.tool, 100, false);
        this.destroy();
        this.onComplete();
      }
    }
  }

  private draw(): void {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    // 100% TRANSPARENT background so YOUR REAL 3D CAR inside the REAL 3D CAR WASH BAY shines clearly!
    ctx.clearRect(0, 0, w, h);

    // 1. Live Floating Soap Suds on screen where sponge scrubbed
    for (const b of this.bubbles) {
      const a = Math.min(0.85, b.life * 0.65);
      ctx.fillStyle = `rgba(246, 252, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(125, 211, 252, ${(a * 0.6).toFixed(2)})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 2. Live Pressurized Water Spray Droplets
    ctx.fillStyle = 'rgba(210, 240, 255, 0.92)';
    for (const d of this.drops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Realistic High-Pressure Car Wash Spray Gun + Matte-Black Braided Hydraulic Hose OR Contoured Yellow-Black Sponge!
    if (this.tool === 'hose_soak' || this.tool === 'hose_rinse') {
      const aimAngle = -0.68;
      const cosA = Math.cos(aimAngle);
      const sinA = Math.sin(aimAngle);
      // Exact transformed screen coordinate of the spray gun pistol-grip bottom center (local 81, 38)!
      const toScreen = (lx: number, ly: number): [number, number] => [
        this.pointerX + lx * cosA - ly * sinA,
        this.pointerY + lx * sinA + ly * cosA,
      ];
      const [gripEndX, gripEndY] = toScreen(81, 37);
      const [collarEndX, collarEndY] = toScreen(81, 54);
      const startX = -12;
      const startY = h + 12;
      const ctrlX = (startX + collarEndX) * 0.45;
      const ctrlY = Math.max(h - 14, collarEndY + 95);

      // 3a. Soft drop shadow beneath heavy black hydraulic pressure hose
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.moveTo(startX + 4, startY + 6);
      ctx.quadraticCurveTo(ctrlX + 4, ctrlY + 6, collarEndX + 4, collarEndY + 5);
      ctx.stroke();

      // 3b. Heavy Matte-Black Braided High-Pressure Rubber Hose Body (welded directly into grip collar!)
      ctx.strokeStyle = '#14181e';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, collarEndX, collarEndY);
      ctx.stroke();

      // Subtle dark-slate cylindrical highlight + braided reinforcement stitch sheen along hose!
      ctx.strokeStyle = '#333b46';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(startX - 2, startY - 2);
      ctx.quadraticCurveTo(ctrlX - 2, ctrlY - 3, collarEndX - 1, collarEndY - 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(startX - 2, startY - 3);
      ctx.quadraticCurveTo(ctrlX - 2, ctrlY - 4, collarEndX - 1, collarEndY - 3);
      ctx.stroke();
      ctx.setLineDash([]);

      // Yellow rubber kink-guard collar + brass swivel fitting welded straight into pistol grip!
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(collarEndX, collarEndY);
      ctx.lineTo(gripEndX, gripEndY);
      ctx.stroke();
      ctx.strokeStyle = '#d4a017';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(gripEndX, gripEndY);
      ctx.lineTo(...toScreen(81, 32));
      ctx.stroke();

      // 3c. Ergonomic Industrial High-Pressure Spray Gun + Stainless Steel Lance + Brass Nozzle!
      ctx.translate(this.pointerX, this.pointerY);
      ctx.rotate(aimAngle);

      // High-Pressure Wide Flat Fan-Jet Water Spray Cone shooting straight out of brass nozzle!
      if (this.pointerDown) {
        const coneG = ctx.createLinearGradient(0, 0, -135, 0);
        coneG.addColorStop(0, 'rgba(240, 249, 255, 0.92)');
        coneG.addColorStop(0.35, 'rgba(186, 230, 253, 0.45)');
        coneG.addColorStop(1, 'rgba(186, 230, 253, 0.0)');
        ctx.fillStyle = coneG;
        ctx.beginPath();
        ctx.moveTo(-2, -3);
        ctx.lineTo(-132, -38);
        ctx.lineTo(-132, 38);
        ctx.lineTo(-2, 3);
        ctx.closePath();
        ctx.fill();
      }

      // Brass Quick-Connect Nozzle Tip at (0, 0)
      ctx.fillStyle = '#d4a017';
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-2, -5, 11, 10);
      ctx.strokeRect(-2, -5, 11, 10);

      // Brushed Stainless Steel Extension Lance Pipe
      const lanceG = ctx.createLinearGradient(0, -4, 0, 4);
      lanceG.addColorStop(0, '#94a3b8');
      lanceG.addColorStop(0.5, '#f1f5f9');
      lanceG.addColorStop(1, '#475569');
      ctx.fillStyle = lanceG;
      ctx.fillRect(9, -3.5, 48, 7);

      // Industrial Yellow-Black Pressure Gun Body
      ctx.fillStyle = '#1e242b';
      ctx.beginPath();
      ctx.roundRect(54, -10, 42, 20, 5);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.roundRect(60, -7, 28, 12, 3);
      ctx.fill();

      // Ergonomic Pistol Grip & Squeeze Trigger
      ctx.fillStyle = '#14181e';
      ctx.beginPath();
      ctx.roundRect(72, 6, 18, 34, 5);
      ctx.fill();
      ctx.fillStyle = this.pointerDown ? '#ef4444' : '#f97316';
      ctx.fillRect(this.pointerDown ? 68 : 64, 10, 5, 14);
      ctx.restore();
    } else {
      // Contoured 3D-Shaded Ergonomic Yellow & Charcoal Car-Wash Sponge!
      ctx.save();
      ctx.translate(this.pointerX, this.pointerY);
      ctx.rotate(this.pointerDown ? Math.sin(performance.now() * 0.025) * 0.16 : -0.1);
      // Soft contact shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      ctx.beginPath();
      ctx.roundRect(-28, -14, 62, 38, 12);
      ctx.fill();
      // Top dark ergonomic grip foam pad
      ctx.fillStyle = '#272c33';
      ctx.beginPath();
      ctx.roundRect(-30, -21, 60, 14, 7);
      ctx.fill();
      // Thick contoured golden-yellow wash sponge body with 3D lighting gradient
      const spG = ctx.createLinearGradient(0, -12, 0, 20);
      spG.addColorStop(0, '#fde047');
      spG.addColorStop(0.55, '#eab308');
      spG.addColorStop(1, '#a16207');
      ctx.fillStyle = spG;
      ctx.strokeStyle = '#713f12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-30, -12, 60, 30, 10);
      ctx.fill();
      ctx.stroke();
      // Fine sponge pores
      ctx.fillStyle = 'rgba(113, 63, 18, 0.45)';
      for (const [ox, oy] of [[-16, -2], [-4, 5], [10, -3], [19, 6], [-11, 9], [4, 11]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 2.3, 0, Math.PI * 2);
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
      d.y += d.vy * dt + 220 * dt;
      d.life -= dt;
      if (d.life <= 0) this.drops.splice(i, 1);
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += 18 * dt;
      b.life -= dt;
      if (b.life <= 0) this.bubbles.splice(i, 1);
    }

    this.draw();
    if (!this.completed) {
      this.rafId = requestAnimationFrame(this.loop);
    }
  };
}
