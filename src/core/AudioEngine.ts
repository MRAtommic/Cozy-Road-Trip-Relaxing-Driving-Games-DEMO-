import { VehicleId } from '../state/gameStore';

/**
 * Procedural Web Audio API Car Engine & Road-Trip Sound Synthesizer
 * - Zero audio file bloat (instant load on mobile & GitHub Pages!)
 * - Authentic RPM-mapped engine note + exhaust lowpass + tire roll noise + vehicle tone profiles
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private roadGain: GainNode | null = null;

  private oscMain: OscillatorNode | null = null;
  private oscSub: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;

  private started = false;
  private masterVol = 0.75;
  private engineVol = 0.75;
  private muted = false;

  public unlock(): void {
    if (this.started) {
      if (this.ctx?.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.masterVol;
    master.connect(ctx.destination);
    this.masterGain = master;

    // 1. Multi-Oscillator Engine Synth -> Warm Resonant Lowpass Filter -> Engine Gain
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    filter.Q.value = 2.2;

    const engGain = ctx.createGain();
    engGain.gain.value = 0.0;
    filter.connect(engGain);
    engGain.connect(master);

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.value = 46;
    const mainMix = ctx.createGain();
    mainMix.gain.value = 0.22;
    oscMain.connect(mainMix);
    mainMix.connect(filter);

    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.value = 23;
    const subMix = ctx.createGain();
    subMix.gain.value = 0.34;
    oscSub.connect(subMix);
    subMix.connect(filter);

    oscMain.start();
    oscSub.start();

    this.oscMain = oscMain;
    this.oscSub = oscSub;
    this.engineFilter = filter;
    this.engineGain = engGain;

    // 2. Tire / Wind Road Roll Noise Buffer (2s looping brown-ish filtered noise)
    const bufLen = ctx.sampleRate * 2;
    const noiseBuf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.04 * white) / 1.04;
      data[i] = last * 2.5;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;

    const roadFilter = ctx.createBiquadFilter();
    roadFilter.type = 'bandpass';
    roadFilter.frequency.value = 340;
    roadFilter.Q.value = 0.7;

    const roadGain = ctx.createGain();
    roadGain.gain.value = 0;
    noiseSrc.connect(roadFilter);
    roadFilter.connect(roadGain);
    roadGain.connect(master);
    noiseSrc.start();
    this.roadGain = roadGain;

    this.started = true;
  }

  public setVolumes(master: number, engine: number, muted: boolean): void {
    this.masterVol = master;
    this.engineVol = engine;
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : master, this.ctx.currentTime, 0.04);
    }
  }

  public updateVehicle(
    isDriving: boolean,
    rpm: number,
    speedKmh: number,
    vehicleId: VehicleId
  ): void {
    if (!this.started || !this.ctx || !this.oscMain || !this.oscSub || !this.engineFilter || !this.engineGain || !this.roadGain) {
      return;
    }

    const now = this.ctx.currentTime;
    if (!isDriving) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.roadGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }

    // Distinct acoustic signature per vehicle class!
    const pitchMult =
      vehicleId === 'moto'
        ? 1.58
        : vehicleId === 'sedan'
        ? 1.28
        : vehicleId === 'van'
        ? 0.92
        : vehicleId === 'campervan'
        ? 0.86
        : 1.0;
    const baseHz = (34 + (rpm / 5600) * 108) * pitchMult;
    const filterHz = (130 + (rpm / 5600) * 620) * pitchMult;

    this.oscMain.frequency.setTargetAtTime(baseHz, now, 0.05);
    this.oscSub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.05);
    this.engineFilter.frequency.setTargetAtTime(filterHz, now, 0.06);

    const engLevel = (0.14 + (rpm / 5600) * 0.14) * this.engineVol;
    this.engineGain.gain.setTargetAtTime(engLevel, now, 0.08);

    // Subtle tire & wind rush proportional to speed
    const roadLevel = Math.min(1, speedKmh / 120) * 0.16 * this.engineVol;
    this.roadGain.gain.setTargetAtTime(roadLevel, now, 0.1);
  }

  public playChime(freq = 540): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.09);
    g.gain.setValueAtTime(0.08 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Crunchy metallic thud + scrape audio when crashing into an NPC car or solid roadside prop!
   */
  public playCrash(intensity = 1.0): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(1, intensity) * 0.42 * this.masterVol;

    // Low impact punch
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.24);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    // Metallic crunch noise burst
    const len = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 950;
    const ng = this.ctx.createGain();
    ng.gain.value = vol * 0.9;
    src.connect(bp);
    bp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
  }
}
