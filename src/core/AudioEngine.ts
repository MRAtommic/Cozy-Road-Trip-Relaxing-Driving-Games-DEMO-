import { VehicleId } from '../state/gameStore';
import { assetUrl } from './assets';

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

  // Real MP3 In-Car Road-Trip Radio Player (Plays/Pauses real Thai MP3 tracks on 3D car monitor!)
  public radioPlaying = false;
  public radioStationIdx = 0;
  public static readonly RADIO_STATIONS = [
    { name: 'คืนไฟราว Lo-Fi ขับชิลล์', freq: '91.5 FM', color: '#e6a23c', url: '/audio/radio/track_lofi.mp3', chords: [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 349.2]] },
    { name: 'พิณแคนยามแลง ชมวิวเขา', freq: '98.0 FM', color: '#4cb5ab', url: '/audio/radio/track_dusk.mp3', chords: [[293.7, 370.0, 440.0, 554.4], [246.9, 293.7, 370.0, 440.0], [196.0, 246.9, 293.7, 370.0], [220.0, 277.2, 329.6, 392.0]] },
    { name: 'ปูปลาร้าฟังก์ ซิ่งริมหาด', freq: '101.5 FM', color: '#f28b50', url: '/audio/radio/track_funk.mp3', chords: [[233.1, 293.7, 349.2, 440.0], [196.0, 233.1, 293.7, 349.2], [155.6, 196.0, 233.1, 293.7], [174.6, 220.0, 261.6, 311.1]] },
    { name: 'โจ๊ะซิ่งทางไกล 104', freq: '104.5 FM', color: '#c85a32', url: '/audio/radio/track_zing.mp3', chords: [[261.6, 329.6, 392.0, 493.9], [220.0, 261.6, 329.6, 392.0], [174.6, 220.0, 261.6, 329.6], [196.0, 246.9, 293.7, 349.2]] },
  ];
  private radioAudioEl: HTMLAudioElement | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private radioGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private squealGain: GainNode | null = null;
  private cricketTimer = 0;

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

    // 3. Dedicated Car Radio Music Bus
    const rGain = ctx.createGain();
    rGain.gain.value = 0.24;
    rGain.connect(master);
    this.radioGain = rGain;

    // 4. Spatial Cozy Ambient Soundscape (Rain Patter on Roof + Ocean Surf Waves — 0 KB procedural audio!)
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1850;
    rainFilter.Q.value = 0.55;
    const rainG = ctx.createGain();
    rainG.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainG);
    rainG.connect(master);
    rainSrc.start();
    this.rainGain = rainG;

    const oceanSrc = ctx.createBufferSource();
    oceanSrc.buffer = noiseBuf;
    oceanSrc.loop = true;
    const oceanFilter = ctx.createBiquadFilter();
    oceanFilter.type = 'lowpass';
    oceanFilter.frequency.value = 260;
    const oceanG = ctx.createGain();
    oceanG.gain.value = 0;
    oceanSrc.connect(oceanFilter);
    oceanFilter.connect(oceanG);
    oceanG.connect(master);
    oceanSrc.start();
    this.oceanGain = oceanG;

    // 5. Real-Time Rubber Tire Squeal Synth for Mountain Drifting!
    const sqOsc = ctx.createOscillator();
    sqOsc.type = 'sawtooth';
    sqOsc.frequency.value = 920;
    const sqFilter = ctx.createBiquadFilter();
    sqFilter.type = 'bandpass';
    sqFilter.frequency.value = 1480;
    sqFilter.Q.value = 6.5;
    const sqG = ctx.createGain();
    sqG.gain.value = 0;
    sqOsc.connect(sqFilter);
    sqFilter.connect(sqG);
    sqG.connect(master);
    sqOsc.start();
    this.squealGain = sqG;

    this.started = true;
  }

  public toggleRadio(): boolean {
    this.unlock();
    this.radioPlaying = !this.radioPlaying;
    if (this.radioPlaying) {
      this.playRealRadioTrack(false);
    } else {
      this.pauseRealRadioTrack();
    }
    return this.radioPlaying;
  }

  public nextRadioStation(): string {
    this.unlock();
    this.radioStationIdx = (this.radioStationIdx + 1) % AudioEngine.RADIO_STATIONS.length;
    this.radioPlaying = true;
    this.playRealRadioTrack(true);
    return AudioEngine.RADIO_STATIONS[this.radioStationIdx].name;
  }

  private playRealRadioTrack(forceReload: boolean): void {
    this.stopRadioLoop();
    const st = AudioEngine.RADIO_STATIONS[this.radioStationIdx];
    const fullUrl = assetUrl(st.url);

    if (!this.radioAudioEl) {
      const el = new Audio(fullUrl);
      el.loop = true;
      el.crossOrigin = 'anonymous';
      this.radioAudioEl = el;
    } else if (forceReload || !this.radioAudioEl.src.endsWith(st.url)) {
      this.radioAudioEl.src = fullUrl;
      this.radioAudioEl.currentTime = 0;
    }
    this.radioAudioEl.muted = this.muted;
    this.radioAudioEl.volume = Math.max(0, Math.min(1, this.masterVol * 0.55));
    void this.radioAudioEl.play().catch(() => {
      // Fallback to cozy synth groove if browser blocks audio
      if (this.radioPlaying) this.startRadioLoop();
    });
  }

  private pauseRealRadioTrack(): void {
    this.stopRadioLoop();
    if (this.radioAudioEl) {
      this.radioAudioEl.pause();
    }
  }

  private startRadioLoop(): void {
    this.stopRadioLoop();
    this.musicStep = 0;
    this.playRadioGrooveStep();
    // Crisp 8th-note groove sequencer (265ms per step -> ~113 BPM cozy driving groove!)
    this.musicTimer = window.setInterval(() => {
      if (this.radioPlaying) this.playRadioGrooveStep();
    }, 265);
  }

  private stopRadioLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playRadioGrooveStep(): void {
    if (!this.ctx || !this.radioGain || this.muted) return;
    const station = AudioEngine.RADIO_STATIONS[this.radioStationIdx];
    const step = this.musicStep++;
    const bar = Math.floor(step / 8) % station.chords.length;
    const beat = step % 8; // 0..7 eighth-notes per bar
    const chord = station.chords[bar];
    const now = this.ctx.currentTime;

    // 1. Warm Rhodes / Acoustic Chord Pad on beat 0 (and gentle syncopated stab on beat 5)
    if (beat === 0 || (this.radioStationIdx === 1 && beat === 3)) {
      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.radioGain) return;
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? freq * 0.5 : freq, now + idx * 0.035);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1150, now);
        g.gain.setValueAtTime(0.001, now + idx * 0.035);
        g.gain.linearRampToValueAtTime(idx === 0 ? 0.2 : 0.075, now + idx * 0.035 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.radioGain);
        osc.start(now + idx * 0.035);
        osc.stop(now + 1.9);
      });
    }

    // 2. Soft Warm Lo-Fi Kick Drum on beats 0 & 4 (plus bouncy groove on 5 for Jazz/Indie!)
    if (beat === 0 || beat === 4 || (this.radioStationIdx === 2 && beat === 5)) {
      const kOsc = this.ctx.createOscillator();
      const kG = this.ctx.createGain();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(118, now);
      kOsc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      kG.gain.setValueAtTime(0.24, now);
      kG.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      kOsc.connect(kG);
      kG.connect(this.radioGain);
      kOsc.start(now);
      kOsc.stop(now + 0.18);
    }

    // 3. Soft Brushed Snare / Rim-Click on beats 2 & 6
    if (beat === 2 || beat === 6) {
      const sOsc = this.ctx.createOscillator();
      const sG = this.ctx.createGain();
      sOsc.type = 'triangle';
      sOsc.frequency.setValueAtTime(this.radioStationIdx === 1 ? 820 : 280, now);
      sOsc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
      sG.gain.setValueAtTime(0.07, now);
      sG.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      sOsc.connect(sG);
      sG.connect(this.radioGain);
      sOsc.start(now);
      sOsc.stop(now + 0.09);
    }

    // 4. Catchy Pentatonic Lead Melody (Acoustic pluck / Lo-Fi Bell / Thai-Indie groove!)
    const melodyPattern =
      this.radioStationIdx === 0
        ? [0, -1, 2, 3, -1, 2, 1, -1]
        : this.radioStationIdx === 1
        ? [0, 1, 2, 3, 2, 1, 3, 2]
        : [3, -1, 2, 1, 3, 2, -1, 0];
    const noteIdx = melodyPattern[beat];
    if (noteIdx >= 0) {
      const baseFreq = chord[noteIdx % chord.length] * (beat % 3 === 0 ? 2 : 1);
      const mOsc = this.ctx.createOscillator();
      const mFlt = this.ctx.createBiquadFilter();
      const mG = this.ctx.createGain();
      mOsc.type = this.radioStationIdx === 2 ? 'triangle' : 'sine';
      mOsc.frequency.setValueAtTime(baseFreq, now);
      mFlt.type = 'lowpass';
      mFlt.frequency.setValueAtTime(2200, now);
      mG.gain.setValueAtTime(0.001, now);
      mG.gain.linearRampToValueAtTime(0.075, now + 0.018);
      mG.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      mOsc.connect(mFlt);
      mFlt.connect(mG);
      mG.connect(this.radioGain);
      mOsc.start(now);
      mOsc.stop(now + 0.45);
    }
  }

  /**
   * Spine-tingling eerie horror whisper & low-frequency dread drone when a night ghost appears!
   */
  public playGhostWhisper(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    // Deep ominous sub-bass dread swell
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(58, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 2.2);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.22 * this.masterVol, now + 0.35);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 2.45);

    // Eerie high metallic dissonant horror string shimmer
    for (const freq of [622.25, 659.25]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 0.94, now + 1.8);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.045 * this.masterVol, now + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.95);
    }
  }

  /**
   * Heart-stopping Thai Horror Jumpscare Shriek + Sub-Bass Chest Slam + Distorted Noise Burst!
   */
  public playJumpscareScream(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;

    // 1. Massive Sub-Bass Impact Slam
    const slam = this.ctx.createOscillator();
    const slamG = this.ctx.createGain();
    slam.type = 'sawtooth';
    slam.frequency.setValueAtTime(92, now);
    slam.frequency.exponentialRampToValueAtTime(26, now + 0.55);
    slamG.gain.setValueAtTime(0.45 * this.masterVol, now);
    slamG.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
    slam.connect(slamG);
    slamG.connect(this.masterGain);
    slam.start(now);
    slam.stop(now + 0.68);

    // 2. Dissonant Piercing Horror Banshee Shriek Cluster (with frantic vibrato!)
    for (const [baseF, endF] of [
      [1120, 760],
      [1245, 890],
      [1680, 1140],
      [615, 420],
    ]) {
      const osc = this.ctx.createOscillator();
      const lfo = this.ctx.createOscillator();
      const lfoG = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(endF, now + 0.72);

      lfo.frequency.value = 34;
      lfoG.gain.value = 55;
      lfo.connect(lfoG);
      lfoG.connect(osc.frequency);

      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(1750, now);
      flt.Q.value = 1.8;

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14 * this.masterVol, now + 0.02);
      g.gain.setValueAtTime(0.13 * this.masterVol, now + 0.42);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      lfo.start(now);
      osc.stop(now + 0.88);
      lfo.stop(now + 0.88);
    }

    // 3. Harsh Static Noise Burst
    const len = Math.floor(this.ctx.sampleRate * 0.55);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const nSrc = this.ctx.createBufferSource();
    nSrc.buffer = buf;
    const nFlt = this.ctx.createBiquadFilter();
    nFlt.type = 'highpass';
    nFlt.frequency.value = 900;
    const nG = this.ctx.createGain();
    nG.gain.value = 0.24 * this.masterVol;
    nSrc.connect(nFlt);
    nFlt.connect(nG);
    nG.connect(this.masterGain);
    nSrc.start(now);
  }

  /**
   * Sudden cold horror sting when a ghost peeks on the windshield or passes right through the car!
   */
  public playGhostSting(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [880, 932.33, 1244.5]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.55);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = 1400;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.08 * this.masterVol, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.7);
    }
  }

  /**
   * Deep, serene resonant bronze Thai temple bell chime when approaching Wat Pha Son!
   */
  public playTempleBell(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [freq, amp, dur] of [
      [216, 0.08, 3.2],
      [432, 0.04, 2.4],
      [648, 0.02, 1.6],
    ]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp * this.masterVol, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0005, now + dur);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  /**
   * Sparkling ascending arpeggio when collecting an "Unseen Thailand" Scenic Star or Leveling Up!
   */
  public playStarCollect(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.065);
      g.gain.setValueAtTime(0.001, now + i * 0.065);
      g.gain.linearRampToValueAtTime(0.11 * this.masterVol, now + i * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.36);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.38);
    });
  }

  public setVolumes(master: number, engine: number, muted: boolean): void {
    this.masterVol = master;
    this.engineVol = engine;
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : master, this.ctx.currentTime, 0.04);
    }
    if (this.radioAudioEl) {
      this.radioAudioEl.muted = muted;
      this.radioAudioEl.volume = Math.max(0, Math.min(1, master * 0.55));
    }
  }

  public updateVehicle(
    isDriving: boolean,
    rpm: number,
    speedKmh: number,
    vehicleId: VehicleId,
    isDrifting = false
  ): void {
    if (!this.started || !this.ctx || !this.oscMain || !this.oscSub || !this.engineFilter || !this.engineGain || !this.roadGain) {
      return;
    }

    const now = this.ctx.currentTime;
    if (!isDriving) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.12);
      this.roadGain.gain.setTargetAtTime(0, now, 0.12);
      if (this.squealGain) this.squealGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }

    // Distinct acoustic signature per vehicle class!
    const pitchMult =
      vehicleId === 'moto'
        ? 1.58
        : vehicleId === 'tuktuk'
        ? 1.44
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

    // Subtle tire & wind rush proportional to speed + authentic tire squeal when drifting!
    const roadLevel = Math.min(1, speedKmh / 120) * 0.16 * this.engineVol;
    this.roadGain.gain.setTargetAtTime(roadLevel, now, 0.1);
    if (this.squealGain) {
      const sqTarget = isDrifting && speedKmh > 22 ? 0.042 * this.engineVol : 0;
      this.squealGain.gain.setTargetAtTime(sqTarget, now, 0.06);
    }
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
   * Dual-tone authentic Thai pickup/sedan car horn!
   */
  public playHorn(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (const freq of [415, 523]) {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, now);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11 * this.masterVol, now + 0.02);
      g.gain.setValueAtTime(0.10 * this.masterVol, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.34);
    }
  }

  /**
   * Uplifting 3-note warm chime when completing a mission or earning Baht!
   */
  public playReward(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      g.gain.setValueAtTime(0.001, now + i * 0.085);
      g.gain.linearRampToValueAtTime(0.10 * this.masterVol, now + i * 0.085 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.085 + 0.35);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.38);
    });
  }

  /**
   * Smoothly crossfades Cozy Ambient Soundscape by Weather, Coastal Distance & Time-of-Day!
   */
  public updateAmbience(
    dt: number,
    elapsed: number,
    isRaining: boolean,
    nearCoast: boolean,
    isNight: boolean,
    windowOpen = false
  ): void {
    if (!this.started || !this.ctx || !this.rainGain || !this.oceanGain || this.muted) return;
    const now = this.ctx.currentTime;
    const winMult = windowOpen ? 1.85 : 1.0;
    const rainTarget = isRaining ? 0.14 * winMult : 0.0;
    this.rainGain.gain.setTargetAtTime(rainTarget, now, 0.35);

    const waveLfo = 0.55 + 0.45 * Math.sin(elapsed * 0.55);
    const oceanTarget = nearCoast ? 0.11 * waveLfo * winMult : 0.0;
    this.oceanGain.gain.setTargetAtTime(oceanTarget, now, 0.4);

    // Gentle Thai countryside night crickets chirp every ~3.2s
    if (isNight && !isRaining) {
      this.cricketTimer -= dt;
      if (this.cricketTimer <= 0) {
        this.cricketTimer = 2.6 + Math.random() * 2.4;
        this.playCricketChirp();
      }
    }
  }

  private playCricketChirp(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(4150, now + i * 0.065);
      g.gain.setValueAtTime(0.0005, now + i * 0.065);
      g.gain.linearRampToValueAtTime(0.014 * this.masterVol, now + i * 0.065 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.065 + 0.055);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.06);
    }
  }

  /**
   * Warm acoustic guitar strumming chord around the campfire!
   */
  public playGuitarStrum(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const chords = [
      [196.0, 246.94, 293.66, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0, 523.25],
      [164.81, 246.94, 293.66, 329.63, 493.88],
      [146.83, 220.0, 293.66, 369.99, 440.0],
    ];
    const notes = chords[Math.floor(Math.random() * chords.length)];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, now + idx * 0.045);
      g.gain.setValueAtTime(0.001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.08 * this.masterVol, now + idx * 0.045 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 1.45);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 1.5);
    });
  }

  /**
   * Playful Thai cow "Mooo!" when player honks [H] at cows crossing the countryside road!
   */
  public playCowMoo(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const flt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(138, now);
    osc.frequency.linearRampToValueAtTime(168, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(102, now + 0.85);
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(420, now);
    flt.Q.value = 3.2;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11 * this.masterVol, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    osc.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.92);
  }

  /**
   * Authentic Thai Pickup / Sport Turbo Blow-Off Valve ("Pssshhh-flutter!") when lifting off throttle at high RPM!
   */
  public playTurboBlowOff(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.42);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const flutter = 0.55 + 0.45 * Math.sin(t * Math.PI * 10);
      ch[i] = (Math.random() * 2 - 1) * (1 - t) * flutter;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, now);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.4);
    bp.Q.value = 2.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12 * this.engineVol * this.masterVol, now);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  /**
   * Pressurized foam water spray whoosh at the Gas Station Car Wash!
   */
  public playCarWashSpray(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(1900, now);
    flt.Q.value = 0.8;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14 * this.masterVol, now);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  /**
   * Authentic crackling BBQ sizzle burst when meat hits the hot campfire grate!
   */
  public playSizzle(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.15);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * (Math.random() > 0.92 ? 1.4 : 0.45);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3200, now);
    hp.Q.value = 0.9;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09 * this.masterVol, now);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  /**
   * Subtle dashboard relay tick for Hazard Lights [X].
   */
  public playHazardTick(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, now);
    g.gain.setValueAtTime(0.018 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /**
   * Authentic mechanical gear-shift clunk + synchro click + clutch intake thump!
   */
  public playGearShift(isUpshift: boolean, isManual = false): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const boost = isManual ? 1.35 : 0.95;

    // 1. Metallic shifter linkage clunk (two quick crisp ticks: neutral -> gate!)
    [0, 0.055].forEach((delay, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const baseF = idx === 0 ? (isUpshift ? 290 : 340) : (isUpshift ? 185 : 240);
      osc.frequency.setValueAtTime(baseF, now + delay);
      osc.frequency.exponentialRampToValueAtTime(75, now + delay + 0.055);
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(680, now + delay);
      g.gain.setValueAtTime(0.11 * boost * this.engineVol * this.masterVol, now + delay);
      g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.065);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.07);
    });

    // 2. Mechanical transmission engagement thud (felt with the physical chassis jolt!)
    const thud = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(isUpshift ? 95 : 130, now + 0.075);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.19);
    tg.gain.setValueAtTime(0.16 * boost * this.engineVol * this.masterVol, now + 0.075);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    thud.connect(tg);
    tg.connect(this.masterGain);
    thud.start(now + 0.075);
    thud.stop(now + 0.22);
  }

  /**
   * Plays chosen Thai Vehicle Horn: Standard Dual-Tone, Deep Truck Air-Horn, or Iconic Thai Sam-Cha Melody!
   */
  public playHornByType(type: 'standard' | 'airhorn' | 'samcha' = 'standard'): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    if (type === 'standard') {
      this.playHorn();
      return;
    }
    const now = this.ctx.currentTime;
    if (type === 'airhorn') {
      // Deep booming Thai highway truck triple-trumpet air horn!
      for (const freq of [185, 233, 277]) {
        const osc = this.ctx.createOscillator();
        const flt = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(1150, now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11 * this.masterVol, now + 0.04);
        g.gain.setValueAtTime(0.105 * this.masterVol, now + 0.56);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
        osc.connect(flt);
        flt.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.74);
      }
      return;
    }
    // Iconic Thai Sam-Cha ("ป๊าบ-ป๊าบ-ป๊าบ-ป๊าบป๊าบ!") festive horn melody!
    const notes: Array<[number, number, number]> = [
      [523, 0.0, 0.11],
      [659, 0.14, 0.11],
      [784, 0.28, 0.11],
      [659, 0.44, 0.09],
      [784, 0.56, 0.22],
    ];
    for (const [f, t0, dur] of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + t0);
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 1800;
      g.gain.setValueAtTime(0.001, now + t0);
      g.gain.linearRampToValueAtTime(0.09 * this.masterVol, now + t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + t0 + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.masterGain);
      osc.start(now + t0);
      osc.stop(now + t0 + dur + 0.02);
    }
  }

  /**
   * Deep rolling Thai monsoon thunderclap triggered after lightning flash!
   */
  public playThunder(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 2.4);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.pow(1 - t, 1.55) * (0.7 + 0.3 * Math.sin(t * 28));
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 2.3);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.46 * this.masterVol, now);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  /**
   * Crisp Turbo Exhaust Backfire "POP-BANG!" on high-RPM lift-off or downshift!
   */
  public playExhaustPop(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.09].forEach((delay, i) => {
      if (!this.ctx || !this.masterGain) return;
      const len = Math.floor(this.ctx.sampleRate * 0.11);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let k = 0; k < len; k++) ch[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / len, 2.2);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = i === 0 ? 340 : 250;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24 * this.engineVol * this.masterVol, now + delay);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + delay);
    });
  }

  /**
   * Pneumatic wrench & ratchet sound when repairing car health!
   */
  public playRepairWrench(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 4; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(420 + i * 95, now + i * 0.11);
      g.gain.setValueAtTime(0.06 * this.masterVol, now + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.08);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.09);
    }
  }

  /**
   * Realistic rhythmic glug-glug liquid swallow SFX for drinking water/beer/liquor/tea/coffee!
   */
  public playDrinkGlug(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.28, 0.56].forEach((offset, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = 185 + i * 24;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + offset + 0.08);
      osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + offset + 0.19);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.11 * this.masterVol, now + offset + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.21);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.23);
    });
  }

  /**
   * Realistic crisp munch/crunch SFX for eating pork/beef/rice/noodles/snacks!
   */
  public playEatCrunch(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.3, 0.62].forEach((offset) => {
      if (!this.ctx || !this.masterGain) return;
      const len = Math.floor(this.ctx.sampleRate * 0.11);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 950 + Math.random() * 480;
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.12 * this.masterVol, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(now + offset);
    });
  }

  /**
   * Crisp latex balloon POP SFX for the 3D Thai Temple Fair Dart Booth!
   */
  public playBalloonPop(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.16));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  /**
   * Woody THUNK when a dart misses & embeds into the carnival board!
   */
  public playDartThunk(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.08);
    g.gain.setValueAtTime(0.18 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /**
   * Realistic engine ignition starter crank + rev catch SFX!
   */
  public playEngineStart(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.14);
    osc.frequency.linearRampToValueAtTime(68, now + 0.24);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.48);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.72);
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.16 * this.masterVol, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.76);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  /**
   * Crisp ratchet wrench click SFX for Pit Stop 3D wheel repair!
   */
  public playWrenchClick(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.08].forEach((d) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(820, now + d);
      osc.frequency.exponentialRampToValueAtTime(340, now + d + 0.035);
      g.gain.setValueAtTime(0.06 * this.masterVol, now + d);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.045);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + d);
      osc.stop(now + d + 0.05);
    });
  }

  /**
   * Happy friendly Thai Soi Dog double bark!
   */
  public playDogBark(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    [0, 0.18].forEach((d) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(360, now + d);
      osc.frequency.exponentialRampToValueAtTime(190, now + d + 0.11);
      g.gain.setValueAtTime(0.09 * this.masterVol, now + d);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.12);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + d);
      osc.stop(now + d + 0.13);
    });
  }

  /**
   * Crisp Thai Highway Police walkie-talkie radio squelch beep!
   */
  public playPoliceRadioChatter(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.setValueAtTime(1120, now + 0.06);
    g.gain.setValueAtTime(0.055 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public setTunnelAcoustic(inTunnel: boolean): void {
    if (!this.started || !this.ctx || !this.engineFilter) return;
    this.engineFilter.Q.setTargetAtTime(inTunnel ? 5.2 : 1.0, this.ctx.currentTime, 0.15);
  }

  /**
   * Continuous wailing Thai Highway Police Siren ("WEE-WOO!") during active pursuit!
   */
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  public updateSiren(active: boolean, elapsed: number): void {
    if (!this.started || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (active && !this.muted) {
      if (!this.sirenOsc || !this.sirenGain) {
        this.sirenOsc = this.ctx.createOscillator();
        this.sirenGain = this.ctx.createGain();
        this.sirenOsc.type = 'sawtooth';
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        this.sirenGain.gain.value = 0;
        this.sirenOsc.connect(lp);
        lp.connect(this.sirenGain);
        this.sirenGain.connect(this.masterGain);
        this.sirenOsc.start();
      }
      // Classic Thai highway police two-tone/wail siren sweep
      const hz = 660 + Math.sin(elapsed * 5.6) * 260;
      this.sirenOsc.frequency.setTargetAtTime(hz, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(0.065 * this.masterVol, now, 0.08);
    } else if (this.sirenGain) {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.12);
    }
  }

  /**
   * Short tactile sponge scrub squeak for interactive Car Wash Mini-Game!
   */
  public playSpongeScrub(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(840 + Math.random() * 180, now + 0.09);
    g.gain.setValueAtTime(0.035 * this.masterVol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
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

  /**
   * Haunting folkloric Thai Phi Preta whistling cry ("วี๊ดดดด...")!
   */
  public playPretaWhistle(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now);
    osc.frequency.exponentialRampToValueAtTime(1920, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(860, now + 2.35);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16 * this.masterVol, now + 0.28);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 2.5);
  }

  /**
   * Unsettling Krasue pulsing heartbeat & ghostly shimmering drone!
   */
  public playKrasuePulse(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.42;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(92, t0);
      osc.frequency.exponentialRampToValueAtTime(34, t0 + 0.24);
      g.gain.setValueAtTime(0.24 * this.masterVol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.3);
    }
    this.playGhostWhisper();
  }

  /**
   * Eerie Phi Tani banana-leaf wind rustle & hollow spectral sigh!
   */
  public playTaniRustle(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 1.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.8;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.frequency.exponentialRampToValueAtTime(620, now + 1.4);
    bp.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * this.masterVol, now);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    this.playGhostWhisper();
  }
}
