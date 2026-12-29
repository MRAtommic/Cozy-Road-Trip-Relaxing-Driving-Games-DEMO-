import * as THREE from 'three';
import { assetUrl } from '../core/assets';

export type StorySpeakerId = 'ton' | 'bas' | 'may' | 'min' | 'police' | 'vendor';
export type PortraitEmotion = 'warm' | 'happy' | 'excited' | 'serious' | 'worried';

export interface StorySceneDef {
  id: string;
  chapter: string;
  speakerId: StorySpeakerId;
  speakerName: string;
  speakerRole: string;
  title: string;
  body: string;
  audioUrl: string;
  emotion: PortraitEmotion;
  isPhoneCall?: boolean;
  phoneLabel?: string;
}

export const OPENING_STORY_SCENES: StorySceneDef[] = [
  {
    id: 'scene_1_holiday',
    chapter: 'บทนำ ๑/๕ · เช้าวันหยุดที่บ้านพัก',
    speakerId: 'ton',
    speakerName: 'ต้น (ตัวเราเอง)',
    speakerRole: 'สายขับรถชิลล์ · เจ้าของรถคู่ใจ',
    title: 'ในที่สุดก็ถึงวันหยุดยาวสักที!',
    body: '“เห้อ... ทำงานเหนื่อยมาทั้งอาทิตย์ ในที่สุดวันนี้ก็ได้หยุดยาวสักที! อากาศดีแบบนี้จะให้นอนอุดอู้อยู่แต่ในบ้านได้ไง ลองโทรชวนไอ้บาสกับพี่เมย์ออกทริปขับรถขึ้นดอยลงทะเลกันดีกว่า!”',
    audioUrl: '/audio/story/scene_1_holiday.mp3',
    emotion: 'happy',
  },
  {
    id: 'scene_2_call_friend',
    chapter: 'บทนำ ๒/๕ · โทรหาเพื่อนซี้',
    speakerId: 'ton',
    speakerName: 'ต้น (ตัวเราเอง)',
    speakerRole: 'กำลังโทรออกหาไอ้บาส...',
    title: 'ฮัลโหลไอ้บาส! วันนี้ว่างไหม?',
    body: '“ฮัลโหลไอ้บาส! ตื่นหรือยังวะแก? วันนี้กูหยุดยาวว่ะ อยากชวนออกทริปขับรถไปเที่ยวกัน ขึ้นดอยผาสนจิบกาแฟ กางเต็นท์ย่างเนื้อ แล้วขับยาวลงอ่าวใต้เลย ไปด้วยกันไหม!”',
    audioUrl: '/audio/story/scene_2_call_friend.mp3',
    emotion: 'excited',
    isPhoneCall: true,
    phoneLabel: 'กำลังโทร · ไอ้บาส (เพื่อนซี้)',
  },
  {
    id: 'scene_3_bas_answer',
    chapter: 'บทนำ ๓/๕ · ปลายสายตอบรับทันที',
    speakerId: 'bas',
    speakerName: 'ไอ้บาส',
    speakerRole: 'เพื่อนซี้สายลุย · ปลายสายโทรศัพท์',
    title: 'ไปสิรออะไร! เดี๋ยวเตรียมเตาย่างรอเลย!',
    body: '“เฮ้ยยย! พูดจริงดิ?! กำลังเบื่ออยู่พอดีเลยเพื่อน! ไปสิรออะไรล่ะ เดี๋ยวกูเตรียมเตาปิ้งกับเนื้อย่างรอเลย มึงรีบเก็บของขึ้นท้ายรถแล้วแวะซื้อเสบียงตลาดสดก่อนนะ เดี๋ยวเจอกันที่จุดชมวิวบนดอยผาสน!”',
    audioUrl: '/audio/story/scene_3_bas_answer.mp3',
    emotion: 'excited',
    isPhoneCall: true,
    phoneLabel: 'สายเรียกเข้า · ไอ้บาส · เชื่อมต่อแล้ว',
  },
  {
    id: 'scene_4_may_tips',
    chapter: 'บทนำ ๔/๕ · พี่เมย์เดินเข้ามาฝากของ',
    speakerId: 'may',
    speakerName: 'พี่เมย์',
    speakerRole: 'พี่สาวสายแคมป์ · ผู้รอบรู้เส้นทาง',
    title: 'อย่าลืมเช็กน้ำมันกับด่านตรวจนะ!',
    body: '“จะออกทริปไกลกันแล้วเหรอ? พี่เตรียมกระเป๋าเดินทาง เต็นท์ กับชุดกาแฟวางไว้ในบ้านให้แล้วนะ อย่าลืมเก็บขึ้นท้ายรถให้ครบ แล้วขับผ่านด่านตำรวจทางหลวงก็ชะลอรถดีๆ ล่ะ ถ้ารถเปื้อนโคลนก็แวะล้างที่ปั๊มได้เลย!”',
    audioUrl: '/audio/story/scene_4_may_tips.mp3',
    emotion: 'warm',
  },
  {
    id: 'scene_5_ready_go',
    chapter: 'บทนำ ๕/๕ · สตาร์ทรถออกเดินทาง!',
    speakerId: 'ton',
    speakerName: 'ต้น (ตัวเราเอง)',
    speakerRole: 'พร้อมออกทริปทางหลวง ๑๐๔',
    title: 'ลุยเลย! ทริปทางไกล 3.4 กิโลเมตร!',
    body: '“รับทราบเลยครับพี่เมย์! งั้นเดี๋ยวเก็บสัมภาระในบ้านขึ้นท้ายรถให้ครบ สตาร์ทเครื่อง เปิดเพลงชิลล์ๆ แล้วออกเดินทางไปเจอไอ้บาสกันเลย... ทางไกลรอเราอยู่!”',
    audioUrl: '/audio/story/scene_5_ready_go.mp3',
    emotion: 'excited',
  },
];

interface SpeakerAppearance {
  skinColor: string;
  shirtColor: string;
  collarColor: string;
  hairColor: string;
  hairStyle: 'tousled' | 'cap' | 'bun' | 'long_girlfriend' | 'police_cap' | 'bandana';
  lipColor?: string;
  blushOpacity?: number;
  eyelashes?: boolean;
  hatColor?: string;
  glasses?: boolean;
  mustache?: boolean;
  holdPhone?: boolean;
  backdropGlow: string;
}

const SPEAKER_PROFILES: Record<StorySpeakerId, SpeakerAppearance> = {
  ton: {
    skinColor: '#dfb48e',
    shirtColor: '#c85a32',
    collarColor: '#9c4020',
    hairColor: '#1f1916',
    hairStyle: 'tousled',
    backdropGlow: '#e69b4c',
  },
  bas: {
    skinColor: '#cfa07a',
    shirtColor: '#d49b38',
    collarColor: '#24303c',
    hairColor: '#191412',
    hairStyle: 'cap',
    hatColor: '#23476b',
    holdPhone: true,
    backdropGlow: '#4cc98a',
  },
  may: {
    skinColor: '#ebc6a8',
    shirtColor: '#45735c',
    collarColor: '#f2ece0',
    hairColor: '#261d19',
    hairStyle: 'bun',
    glasses: true,
    backdropGlow: '#e8907e',
  },
  min: {
    skinColor: '#f6d5bc',
    shirtColor: '#f3d7d2',
    collarColor: '#fffaf4',
    hairColor: '#4a2e1e',
    hairStyle: 'long_girlfriend',
    lipColor: '#e06b7f',
    blushOpacity: 0.36,
    eyelashes: true,
    backdropGlow: '#f6a5aa',
  },
  police: {
    skinColor: '#c99872',
    shirtColor: '#695c4a',
    collarColor: '#473e31',
    hairColor: '#1d1a18',
    hairStyle: 'police_cap',
    hatColor: '#524739',
    mustache: true,
    backdropGlow: '#60a5fa',
  },
  vendor: {
    skinColor: '#d4a37d',
    shirtColor: '#3a7a5c',
    collarColor: '#d6a442',
    hairColor: '#2a221e',
    hairStyle: 'bandana',
    hatColor: '#b83c2b',
    backdropGlow: '#f2b84b',
  },
};

interface BustRefs {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  lowerJawPivot: THREE.Group;
  mouthInner: THREE.Mesh;
  teethUpper: THREE.Mesh;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  phoneHand?: THREE.Group;
}

/**
 * Interactive Framed 3D Talking Character Portrait with Real-Time MP3 Web Audio Lip-Sync,
 * Natural Eye Blinks, Expressive Eyebrows, Head Gestures & Phone-Call Ringtone!
 */
export class StoryPortrait3D {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private rimLight: THREE.PointLight;
  private refs: BustRefs | null = null;
  private activeSpeaker: StorySpeakerId | null = null;
  private activeAudioUrl: string | null = null;
  private emotion: PortraitEmotion = 'warm';
  private showPhoneProp = false;

  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private isPlayingAudio = false;
  private isMuted = false;
  private synthTalkTimer = 0;

  private rafId = 0;
  private lastTs = 0;
  private elapsed = 0;
  private mouthOpen = 0;
  private nextBlinkAt = 2.1;
  private blinkTimer = 0;

  constructor(width = 196, height = 220) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      alpha: true,
      powerPreference: 'default',
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.className = 'story-portrait-canvas';
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 10);
    this.camera.position.set(0.12, 0.24, 1.38);
    this.camera.lookAt(0, 0.19, 0);

    const hemi = new THREE.HemisphereLight('#fff2dc', '#2c221b', 1.25);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight('#fff4e2', 2.25);
    key.position.set(1.2, 1.8, 2.2);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight('#9bc2ea', 0.68);
    fill.position.set(-1.3, 0.9, 1.2);
    this.scene.add(fill);

    this.rimLight = new THREE.PointLight('#e69b4c', 3.4, 4.5);
    this.rimLight.position.set(-0.95, 0.65, -0.7);
    this.scene.add(this.rimLight);
  }

  public setSize(width: number, height: number): void {
    this.renderer.setSize(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  public attachAndPlay(
    host: HTMLElement,
    speaker: StorySpeakerId,
    audioPath: string | null,
    muted: boolean,
    emotion: PortraitEmotion = 'warm',
    withPhone = false,
    playRingtone = false
  ): void {
    this.isMuted = muted;
    this.emotion = emotion;
    this.showPhoneProp = withPhone || Boolean(SPEAKER_PROFILES[speaker]?.holdPhone);

    if (this.renderer.domElement.parentElement !== host) {
      host.innerHTML = '';
      host.appendChild(this.renderer.domElement);
    }

    if (this.activeSpeaker !== speaker || !this.refs) {
      this.activeSpeaker = speaker;
      this.buildBust(speaker);
    }
    if (this.refs?.phoneHand) {
      this.refs.phoneHand.visible = this.showPhoneProp;
    }

    const glowHex =
      emotion === 'excited'
        ? '#ffd166'
        : emotion === 'serious'
        ? '#60a5fa'
        : SPEAKER_PROFILES[speaker]?.backdropGlow ?? '#e69b4c';
    this.rimLight.color.set(glowHex);

    if (playRingtone && !muted) {
      this.playPhoneRingBeep();
    }

    if (audioPath) {
      const fullUrl = assetUrl(audioPath);
      if (this.activeAudioUrl !== fullUrl) {
        this.activeAudioUrl = fullUrl;
        this.synthTalkTimer = 0;
        const delayMs = playRingtone ? 520 : 40;
        window.setTimeout(() => {
          if (this.activeAudioUrl === fullUrl) {
            this.playVoice(fullUrl);
          }
        }, delayMs);
      } else if (this.audioEl) {
        this.audioEl.muted = muted;
      }
    } else {
      this.stopAudio();
      this.activeAudioUrl = null;
      this.synthTalkTimer = 3.2;
    }

    this.startLoop();
  }

  public replayVoice(): void {
    if (!this.activeAudioUrl) return;
    this.playVoice(this.activeAudioUrl);
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.audioEl) this.audioEl.muted = muted;
  }

  public stop(): void {
    this.stopAudio();
    this.activeAudioUrl = null;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private playPhoneRingBeep(): void {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') void this.audioCtx.resume();
      const t = this.audioCtx.currentTime;
      // Authentic dual-tone Thai mobile outgoing ring beep ("ตื๊ด...")
      for (const freq of [425, 450]) {
        const osc = this.audioCtx.createOscillator();
        const g = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.03);
        g.gain.setValueAtTime(0.06, t + 0.36);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.44);
        osc.connect(g);
        g.connect(this.audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.46);
      }
    } catch {
      // ignore if audio context blocked
    }
  }

  private playVoice(url: string): void {
    this.stopAudio();
    const audio = new Audio(url);
    audio.crossOrigin = 'anonymous';
    audio.muted = this.isMuted;
    this.audioEl = audio;

    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') void this.audioCtx.resume();
      const src = this.audioCtx.createMediaElementSource(audio);
      const analyser = this.audioCtx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.5;
      src.connect(analyser);
      analyser.connect(this.audioCtx.destination);
      this.analyser = analyser;
      this.freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      this.analyser = null;
      this.freqData = null;
    }

    audio.onplay = () => {
      this.isPlayingAudio = true;
    };
    audio.onended = () => {
      this.isPlayingAudio = false;
    };
    audio.onpause = () => {
      this.isPlayingAudio = false;
    };
    void audio.play().catch(() => {
      this.isPlayingAudio = false;
      this.synthTalkTimer = 2.8;
    });
  }

  private stopAudio(): void {
    this.isPlayingAudio = false;
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    this.analyser = null;
    this.freqData = null;
  }

  /**
   * Builds a stylized, expressive, fully articulated 3D character bust (shoulders, collar, neck, sculpted head,
   * blinking eyes, expressive eyebrows, moving jaw/lower lip, mouth cavity + teeth, hair/cap/glasses/phone!)
   */
  private buildBust(speaker: StorySpeakerId): void {
    if (this.refs) {
      this.scene.remove(this.refs.root);
      this.refs = null;
    }

    const app = SPEAKER_PROFILES[speaker];
    const root = new THREE.Group();
    root.rotation.y = -0.14;

    const body = new THREE.Group();
    root.add(body);

    const skinMat = new THREE.MeshStandardMaterial({ color: app.skinColor, roughness: 0.54 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: app.shirtColor, roughness: 0.78 });
    const collarMat = new THREE.MeshStandardMaterial({ color: app.collarColor, roughness: 0.72 });
    const hairMat = new THREE.MeshStandardMaterial({ color: app.hairColor, roughness: 0.48 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.22 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.14 });
    const lipMat = new THREE.MeshStandardMaterial({ color: app.lipColor ?? '#b56e5c', roughness: app.lipColor ? 0.36 : 0.62 });
    const mouthCavityMat = new THREE.MeshStandardMaterial({ color: 0x3b1214, roughness: 0.9 });
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xf7f3eb, roughness: 0.35 });

    // 1. Shoulders, Chest & Shirt Collar
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.165, 0.22, 8, 16), shirtMat);
    torso.scale.set(speaker === 'min' || speaker === 'may' ? 1.18 : 1.38, 1.0, 0.72);
    torso.position.set(0, -0.14, 0);
    body.add(torso);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 8, 18), collarMat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.position.set(0, 0.035, 0.015);
    body.add(collar);

    // Police shoulder gold epaulettes & chest badge
    if (speaker === 'police') {
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb842, metalness: 0.75, roughness: 0.25 });
      for (const sx of [-0.18, 0.18]) {
        const ep = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.016, 0.042), goldMat);
        ep.position.set(sx, 0.015, 0);
        ep.rotation.z = sx < 0 ? 0.16 : -0.16;
        body.add(ep);
      }
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.008, 8), goldMat);
      badge.rotation.x = Math.PI / 2;
      badge.position.set(0.095, -0.075, 0.128);
      body.add(badge);
    }

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.064, 0.11, 14), skinMat);
    neck.position.set(0, 0.095, 0);
    body.add(neck);

    // 2. Articulated Head Group
    const head = new THREE.Group();
    head.position.set(0, 0.24, 0);
    body.add(head);

    // Sculpted Cranium + Slightly Tapered Jaw
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), skinMat);
    cranium.scale.set(0.95, 1.06, 0.98);
    head.add(cranium);

    // Ears
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), skinMat);
      ear.scale.set(0.55, 1.15, 0.75);
      ear.position.set(side * 0.136, -0.005, -0.012);
      head.add(ear);
    }

    // Soft sculpted nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.042, 8), skinMat);
    nose.rotation.x = 0.25;
    nose.position.set(0, -0.008, 0.142);
    head.add(nose);

    // Subtle warm cheek blush
    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xe67a82,
      transparent: true,
      opacity: app.blushOpacity ?? 0.22,
      roughness: 0.8,
    });
    for (const side of [-1, 1]) {
      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), blushMat);
      blush.scale.set(1.25, 0.68, 0.4);
      blush.position.set(side * 0.072, -0.024, 0.118);
      head.add(blush);
    }

    // 3. Expressive Eyes, Blinking Eyelids & Eyebrows
    const makeEye = (side: number) => {
      const ex = side * 0.050;
      const ey = 0.022;
      const ez = 0.124;

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), eyeWhiteMat);
      sclera.scale.set(1.05, 0.92, 0.65);
      sclera.position.set(ex, ey, ez);
      head.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 10, 8), pupilMat);
      pupil.position.set(ex, ey, ez + 0.011);
      head.add(pupil);

      const catchlight = new THREE.Mesh(
        new THREE.SphereGeometry(0.0036, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      catchlight.position.set(ex + 0.004, ey + 0.005, ez + 0.020);
      head.add(catchlight);

      const eyelid = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.014, 0.024), skinMat);
      eyelid.position.set(ex, ey + 0.020, ez + 0.006);
      head.add(eyelid);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048, app.eyelashes ? 0.0075 : 0.010, 0.014), hairMat);
      brow.position.set(ex, ey + 0.038, ez + 0.008);
      head.add(brow);

      if (app.eyelashes) {
        const lash = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.0055, 0.012), pupilMat);
        lash.position.set(ex + side * 0.004, ey + 0.016, ez + 0.015);
        lash.rotation.z = side * -0.14;
        head.add(lash);
      }

      return { eyelid, brow };
    };
    const leftEye = makeEye(-1);
    const rightEye = makeEye(1);

    // 4. Articulated Real-Time Lip-Sync Mouth (Upper Lip + Cavity + Upper Teeth + Hinged Lower Jaw/Lip!)
    const upperLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.036, 4, 8), lipMat);
    upperLip.rotation.z = Math.PI / 2;
    upperLip.position.set(0, -0.056, 0.129);
    head.add(upperLip);

    const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), mouthCavityMat);
    mouthInner.scale.set(1.18, 0.25, 0.6);
    mouthInner.position.set(0, -0.068, 0.120);
    mouthInner.visible = false;
    head.add(mouthInner);

    const teethUpper = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.009, 0.010), teethMat);
    teethUpper.position.set(0, -0.061, 0.125);
    teethUpper.visible = false;
    head.add(teethUpper);

    const lowerJawPivot = new THREE.Group();
    lowerJawPivot.position.set(0, -0.062, 0.095);
    const lowerLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.034, 4, 8), lipMat);
    lowerLip.rotation.z = Math.PI / 2;
    lowerLip.position.set(0, -0.008, 0.034);
    const chin = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), skinMat);
    chin.scale.set(1.15, 0.72, 0.85);
    chin.position.set(0, -0.026, 0.018);
    lowerJawPivot.add(lowerLip, chin);
    head.add(lowerJawPivot);

    // 5. Properly Positioned Hairstyles, Caps, Glasses & Mustache (tilted BACK so hairline stays strictly ABOVE y=+0.085 -> ZERO hair blocking eyebrows/eyes!)
    if (app.hairStyle === 'tousled') {
      // Back-tilted hair cap: exposes entire forehead, eyebrows (+0.058) & eyes (+0.022) cleanly while covering crown & back of head!
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.150, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
        hairMat
      );
      dome.position.set(0, 0.026, -0.018);
      dome.rotation.x = -0.36;
      head.add(dome);
      // Soft side temples cleanly behind ears
      for (const side of [-1, 1]) {
        const temple = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.065, 4, 8), hairMat);
        temple.position.set(side * 0.128, 0.068, -0.015);
        temple.rotation.z = side * -0.18;
        head.add(temple);
      }
      // Subtle swept-up stylish front quiff strictly high on the forehead (y=+0.125..+0.155 -> ZERO eye overlap!)
      for (let i = -2; i <= 2; i++) {
        const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.036, 4, 6), hairMat);
        tuft.position.set(i * 0.030, 0.136 - Math.abs(i) * 0.008, 0.058 - Math.abs(i) * 0.014);
        tuft.rotation.set(-0.28, 0, -i * 0.18);
        head.add(tuft);
      }
    } else if (app.hairStyle === 'long_girlfriend') {
      // Nong Min's signature long silky chestnut-brown hair + soft side-swept bangs + cute rose-pink hair bow!
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.153, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.50),
        hairMat
      );
      dome.position.set(0, 0.026, -0.014);
      dome.rotation.x = -0.32;
      head.add(dome);
      // Long flowing back hair curtain falling cleanly past shoulders
      const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.34, 18), hairMat);
      backHair.scale.set(1.02, 1.0, 0.55);
      backHair.position.set(0, -0.09, -0.098);
      head.add(backHair);
      // Soft shoulder-length framing side locks along cheeks & neck (never blocking eyes!)
      for (const side of [-1, 1]) {
        const longLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.24, 6, 10), hairMat);
        longLock.position.set(side * 0.132, -0.04, -0.006);
        longLock.rotation.z = side * 0.10;
        head.add(longLock);
        // Gentle high forehead curtain bang strictly above eyebrows
        const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.056, 4, 8), hairMat);
        bang.position.set(side * 0.068, 0.118, 0.088);
        bang.rotation.set(0.22, 0, side * 0.65);
        head.add(bang);
      }
      // Cute Rose-Pink Ribbon Hair Clip on her right side (instantly recognizable as Nong Min!)
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xe6687f, roughness: 0.45 });
      const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), ribbonMat);
      bowCenter.position.set(-0.125, 0.102, 0.058);
      head.add(bowCenter);
      for (const rs of [-1, 1]) {
        const loop = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.006, 6, 12), ribbonMat);
        loop.position.set(-0.125 + rs * 0.014, 0.108, 0.056);
        loop.rotation.set(0.2, -0.45, rs * -0.35);
        head.add(loop);
      }
    } else if (app.hairStyle === 'bun') {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.150, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46),
        hairMat
      );
      dome.position.set(0, 0.028, -0.018);
      dome.rotation.x = -0.34;
      head.add(dome);
      // Neat high hair bun on back-top of head
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 12), hairMat);
      bun.position.set(0, 0.152, -0.088);
      head.add(bun);
      // Graceful side-parted framing locks strictly along the cheeks/ears (x = ±0.128, never over eyes!)
      for (const side of [-1, 1]) {
        const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.10, 4, 8), hairMat);
        strand.position.set(side * 0.126, 0.024, 0.015);
        strand.rotation.z = side * 0.14;
        head.add(strand);
      }
    } else if (app.hairStyle === 'cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: app.hatColor ?? '#23476b', roughness: 0.68 });
      const hairBack = new THREE.Mesh(
        new THREE.SphereGeometry(0.146, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
        hairMat
      );
      hairBack.position.set(0, 0.022, -0.022);
      hairBack.rotation.x = -0.42;
      head.add(hairBack);
      // Casual street cap tilted slightly BACK so brim sits cleanly ABOVE eyebrows (y=+0.098)!
      const capCrown = new THREE.Mesh(
        new THREE.SphereGeometry(0.152, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44),
        capMat
      );
      capCrown.position.set(0, 0.056, -0.012);
      capCrown.rotation.x = -0.22;
      head.add(capCrown);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.150, 0.012, 16, 1, false, -0.82, 1.64), capMat);
      brim.position.set(0, 0.098, 0.058);
      brim.rotation.x = -0.14;
      head.add(brim);
    } else if (app.hairStyle === 'police_cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: app.hatColor ?? '#524739', roughness: 0.55 });
      const visorMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.25 });
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xebb842, metalness: 0.8, roughness: 0.25 });
      const hairBack = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
        hairMat
      );
      hairBack.position.set(0, 0.024, -0.020);
      hairBack.rotation.x = -0.45;
      head.add(hairBack);
      const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.154, 0.136, 0.088, 18), capMat);
      crown.position.set(0, 0.142, -0.006);
      head.add(crown);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.012, 0.085), visorMat);
      visor.position.set(0, 0.098, 0.108);
      visor.rotation.x = 0.08;
      head.add(visor);
      const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), goldMat);
      emblem.position.set(0, 0.138, 0.142);
      head.add(emblem);
    } else if (app.hairStyle === 'bandana') {
      const bandMat = new THREE.MeshStandardMaterial({ color: app.hatColor ?? '#b83c2b', roughness: 0.78 });
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.149, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
        hairMat
      );
      dome.position.set(0, 0.028, -0.018);
      dome.rotation.x = -0.36;
      head.add(dome);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.015, 8, 22), bandMat);
      band.rotation.x = Math.PI / 2 - 0.34;
      band.position.set(0, 0.092, -0.008);
      head.add(band);
    }

    if (app.glasses) {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a2624, metalness: 0.6, roughness: 0.3 });
      for (const side of [-1, 1]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0038, 6, 18), frameMat);
        ring.position.set(side * 0.050, 0.022, 0.148);
        head.add(ring);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.004, 0.004), frameMat);
      bridge.position.set(0, 0.025, 0.148);
      head.add(bridge);
    }

    if (app.mustache) {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.014, 0.016), hairMat);
      stache.position.set(0, -0.042, 0.136);
      head.add(stache);
    }

    // 6. Optional Smartphone held up to ear when on a Phone Call!
    const phoneHand = new THREE.Group();
    const phoneMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, metalness: 0.5, roughness: 0.25 });
    const phoneGlow = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
    const phoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.11, 0.056), phoneMat);
    phoneMesh.position.set(0.162, -0.015, 0.045);
    phoneMesh.rotation.set(0.18, 0.25, -0.22);
    const phoneDot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), phoneGlow);
    phoneDot.position.set(0.172, 0.025, 0.045);
    const handCup = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 8), skinMat);
    handCup.position.set(0.182, -0.035, 0.048);
    phoneHand.add(phoneMesh, phoneDot, handCup);
    phoneHand.visible = this.showPhoneProp;
    head.add(phoneHand);

    this.scene.add(root);
    this.refs = {
      root,
      body,
      head,
      lowerJawPivot,
      mouthInner,
      teethUpper,
      eyelidL: leftEye.eyelid,
      eyelidR: rightEye.eyelid,
      browL: leftEye.brow,
      browR: rightEye.brow,
      phoneHand,
    };
  }

  private startLoop(): void {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const step = (ts: number) => {
      this.rafId = requestAnimationFrame(step);
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(step);
  }

  private update(dt: number): void {
    this.elapsed += dt;
    if (!this.refs) return;

    let targetOpen = 0;
    if (this.isPlayingAudio && this.analyser && this.freqData) {
      this.analyser.getByteFrequencyData(this.freqData);
      let sum = 0;
      const start = 2;
      const end = Math.min(34, this.freqData.length);
      for (let i = start; i < end; i++) sum += this.freqData[i];
      const avg = sum / Math.max(1, end - start);
      const norm = THREE.MathUtils.clamp((avg - 12) / 86, 0, 1);
      const cadence = 0.84 + 0.16 * Math.sin(this.elapsed * 24.0);
      targetOpen = Math.pow(norm, 0.82) * cadence;
    } else if (this.synthTalkTimer > 0) {
      this.synthTalkTimer = Math.max(0, this.synthTalkTimer - dt);
      const env = Math.min(1, this.synthTalkTimer * 1.4);
      targetOpen =
        Math.max(
          0,
          (Math.sin(this.elapsed * 13.0) * 0.42 + Math.sin(this.elapsed * 20.5) * 0.28 + 0.34) * 0.72 * env
        );
    }

    const rate = targetOpen > this.mouthOpen ? 24 : 15;
    this.mouthOpen = THREE.MathUtils.lerp(this.mouthOpen, targetOpen, 1 - Math.exp(-dt * rate));

    const open = this.mouthOpen;
    this.refs.lowerJawPivot.rotation.x = open * 0.46;
    this.refs.mouthInner.visible = open > 0.06;
    this.refs.mouthInner.scale.set(1.1 + open * 0.18, 0.2 + open * 1.45, 0.6);
    this.refs.teethUpper.visible = open > 0.12;

    // Living head motion, breathing & emotion eyebrows
    const talkPower = this.isPlayingAudio || this.synthTalkTimer > 0 ? 1.0 : 0.22;
    const speedMult = this.emotion === 'excited' ? 1.45 : this.emotion === 'serious' ? 0.72 : 1.0;

    this.refs.body.position.y = Math.sin(this.elapsed * 2.2) * 0.005 + open * 0.006;
    const nod = Math.sin(this.elapsed * 3.1 * speedMult) * 0.036 * talkPower + open * 0.055;
    const tilt = Math.sin(this.elapsed * 1.7 * speedMult) * 0.045 * talkPower;
    const turn = Math.sin(this.elapsed * 1.1) * 0.085;
    this.refs.head.rotation.set(nod, turn, tilt);

    const baseLift =
      this.emotion === 'excited' ? 0.008 : this.emotion === 'happy' ? 0.004 : this.emotion === 'serious' ? -0.004 : 0.0;
    const browRot = this.emotion === 'serious' ? -0.18 : this.emotion === 'worried' ? 0.20 : 0.05;
    this.refs.browL.position.y = 0.060 + baseLift + open * 0.005;
    this.refs.browR.position.y = 0.060 + baseLift + open * 0.005;
    this.refs.browL.rotation.z = browRot;
    this.refs.browR.rotation.z = -browRot;

    // Natural eye blinks
    if (this.elapsed >= this.nextBlinkAt) {
      this.blinkTimer = 0.14;
      this.nextBlinkAt = this.elapsed + 2.2 + Math.random() * 2.6;
    }
    let blinkAmt = 0;
    if (this.blinkTimer > 0) {
      this.blinkTimer = Math.max(0, this.blinkTimer - dt);
      blinkAmt = Math.sin((this.blinkTimer / 0.14) * Math.PI);
    }
    const lidScaleY = 0.25 + blinkAmt * 2.4;
    const lidDrop = blinkAmt * 0.015;
    this.refs.eyelidL.scale.set(1, lidScaleY, 1);
    this.refs.eyelidR.scale.set(1, lidScaleY, 1);
    this.refs.eyelidL.position.y = 0.042 - lidDrop;
    this.refs.eyelidR.position.y = 0.042 - lidDrop;
  }
}
