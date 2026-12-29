import * as THREE from 'three';
import { getRoadCenterX, getRoadElevation } from './RoadSpline';

export type GhostEventKind = 'none' | 'backseat' | 'windshield' | 'road' | 'tani' | 'preta' | 'krasue';

/**
 * Generates high-detail 256x256 procedural Thai horror face CanvasTextures
 * so Phi Tani, Phi Preta, and Krasue look genuinely eerie & haunted up close!
 */
function makeGhostFaceTexture(kind: 'tani' | 'preta' | 'krasue'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  if (kind === 'tani') {
    const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 132);
    g.addColorStop(0, '#c8ecd2');
    g.addColorStop(0.55, '#7aa88a');
    g.addColorStop(1, '#1d3528');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Sunken bruised eye sockets + haunted glowing jade irises + dark tear streaks
    for (const ex of [96, 160]) {
      ctx.fillStyle = '#07140d';
      ctx.beginPath();
      ctx.ellipse(ex, 114, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#86efac';
      ctx.beginPath();
      ctx.arc(ex, 114, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(10, 32, 20, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ex, 128);
      ctx.quadraticCurveTo(ex + 3, 158, ex - 2, 192);
      ctx.stroke();
    }
    // Grim eerie parted dark lips
    ctx.fillStyle = '#0f2419';
    ctx.beginPath();
    ctx.ellipse(128, 174, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'preta') {
    const g = ctx.createRadialGradient(128, 124, 18, 128, 128, 136);
    g.addColorStop(0, '#5a4e47');
    g.addColorStop(0.6, '#2b2421');
    g.addColorStop(1, '#090707');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    // Deep hollow skull cheekbones
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    for (const cx of [74, 182]) {
      ctx.beginPath();
      ctx.ellipse(cx, 152, 26, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Blazing crimson-amber sunken eyes staring straight down at the driver!
    for (const ex of [96, 160]) {
      ctx.fillStyle = '#040202';
      ctx.beginPath();
      ctx.ellipse(ex, 108, 24, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff2a2a';
      ctx.beginPath();
      ctx.arc(ex, 110, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(ex, 110, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Tiny folkloric needle-hole whistling mouth ("ปากเท่ารูเข็ม")!
    ctx.fillStyle = '#050202';
    ctx.beginPath();
    ctx.arc(128, 188, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Krasue: corpse-pale severed head with bloodshot wide staring eyes & bloody grim jaw
    const g = ctx.createRadialGradient(128, 118, 20, 128, 128, 134);
    g.addColorStop(0, '#eef2ec');
    g.addColorStop(0.56, '#aeb5ad');
    g.addColorStop(1, '#261418');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);

    for (const ex of [96, 160]) {
      ctx.fillStyle = '#180508';
      ctx.beginPath();
      ctx.ellipse(ex, 110, 24, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8f5f0';
      ctx.beginPath();
      ctx.ellipse(ex, 110, 17, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(ex, 110, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#050203';
      ctx.beginPath();
      ctx.arc(ex, 110, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dark crimson bloodstain dripping from mouth & chin
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(128, 174, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#110204';
    ctx.beginPath();
    ctx.ellipse(128, 172, 24, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let dx = 104; dx <= 152; dx += 12) {
      ctx.strokeStyle = 'rgba(127, 29, 29, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(dx, 186);
      ctx.lineTo(dx + (dx % 24 === 0 ? 2 : -3), 248);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds Terrifying, High-Detail Thai Folklore Ghosts for Late-Night Highway 104:
 * - ผีตานี (tani): Haunted emerald spirit in tattered traditional sabai inside a misty banana grove
 * - ผีเปรต (preta): Towering 8.8m skeletal figure with exposed ribcage, blazing red eyes & palm-leaf hands
 * - กระสือ (krasue): Floating pale severed head with bioluminescent pulsing heart, lung halo & wet trails
 */
export function buildFolkloreGhostMesh(kind: 'tani' | 'preta' | 'krasue'): THREE.Group {
  const g = new THREE.Group();

  const makeGroundMist = (colorHex: number, radius: number, opacity: number) => {
    const mc = document.createElement('canvas');
    mc.width = 128;
    mc.height = 128;
    const mctx = mc.getContext('2d')!;
    const mg = mctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    mg.addColorStop(0, `rgba(${(colorHex >> 16) & 255},${(colorHex >> 8) & 255},${colorHex & 255},${opacity})`);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    mctx.fillStyle = mg;
    mctx.fillRect(0, 0, 128, 128);
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(mc),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mist.rotation.x = -Math.PI / 2;
    mist.position.y = 0.08;
    return mist;
  };

  if (kind === 'tani') {
    const greenAura = new THREE.MeshStandardMaterial({
      color: 0x1b5e3a,
      emissive: 0x15803d,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.88,
      roughness: 0.72,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xaad6b8,
      emissive: 0x1f5c3a,
      emissiveIntensity: 0.52,
      transparent: true,
      opacity: 0.94,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeGhostFaceTexture('tani'),
      emissive: 0x225c3a,
      emissiveIntensity: 0.58,
      roughness: 0.65,
    });
    const sabaiMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x22c55e,
      emissiveIntensity: 0.68,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x050806, roughness: 0.94, side: THREE.DoubleSide });

    // Dense Eerie Banana Grove (ดงกล้วยตานี 3 ต้น) framing her silhouette!
    for (const [tx, tz, th] of [[0.72, -0.58, 3.2], [-0.88, -0.78, 2.85], [0.1, -1.05, 3.55]]) {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.22, th, 8),
        new THREE.MeshStandardMaterial({ color: 0x1c3820, roughness: 0.9 })
      );
      trunk.position.set(tx, th * 0.5, tz);
      g.add(trunk);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + tx;
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.04, 2.1),
          new THREE.MeshStandardMaterial({ color: 0x134e2a, roughness: 0.82 })
        );
        leaf.position.set(tx + Math.cos(a) * 0.85, th - 0.15, tz + Math.sin(a) * 0.85);
        leaf.rotation.set(0.32, -a + Math.PI / 2, 0);
        g.add(leaf);
      }
    }

    // Eerie emerald ground fog halo & vertical backlight silhouette!
    g.add(makeGroundMist(0x22c55e, 3.2, 0.48));
    const backHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0x16a34a,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    backHalo.position.set(0, 1.35, -0.35);
    g.add(backHalo);

    // Floating haunted Phi Tani with tattered flowing sabai ribbons & outstretched beckoning hands!
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.38, 1.25, 12, 1, true), greenAura);
    skirt.position.set(0, 0.72, 0);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.56, 10), skinMat);
    torso.position.set(0, 1.48, 0);
    const sabai = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.16), sabaiMat);
    sabai.position.set(0, 1.52, 0.06);
    sabai.rotation.z = -0.36;
    const sabaiTail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.04), sabaiMat);
    sabaiTail.position.set(-0.3, 1.15, -0.14);
    sabaiTail.rotation.z = 0.22;

    for (const ax of [-0.26, 0.26]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.62, 8), skinMat);
      arm.position.set(ax, 1.48, 0.22);
      arm.rotation.x = -Math.PI / 2.3;
      g.add(arm);
    }

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), faceMat);
    head.rotation.y = -Math.PI / 2;
    head.scale.set(0.92, 1.16, 0.96);
    head.position.set(0, 1.94, 0);

    for (let i = -3; i <= 3; i++) {
      const strand = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.92 + Math.abs(i) * 0.06, 0.02), hairMat);
      strand.position.set(i * 0.045, 1.62, -0.1 + Math.abs(i) * 0.02);
      strand.rotation.z = i * 0.04;
      g.add(strand);
    }

    g.add(skirt, torso, sabai, sabaiTail, head);
    return g;
  }

  if (kind === 'preta') {
    // Towering 8.8-meter Thai Phi Preta (ผีเปรต — "สูงเท่าต้นตาล มือเท่าใบลาน ซี่โครงโผล่!")
    const gauntMat = new THREE.MeshStandardMaterial({
      color: 0x2a2220,
      emissive: 0x3b1208,
      emissiveIntensity: 0.52,
      roughness: 0.94,
      transparent: true,
      opacity: 0.92,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0x7c6f65,
      emissive: 0x291812,
      emissiveIntensity: 0.3,
      roughness: 0.88,
    });
    const faceMat = new THREE.MeshStandardMaterial({
      map: makeGhostFaceTexture('preta'),
      emissive: 0x450a0a,
      emissiveIntensity: 0.72,
      roughness: 0.9,
    });
    const redGlowMat = new THREE.MeshBasicMaterial({ color: 0xff2626 });
    const darkMist = makeGroundMist(0x7f1d1d, 4.2, 0.44);
    g.add(darkMist);

    // Towering spindly bowed legs
    for (const lx of [-0.34, 0.34]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.13, 4.6, 8), gauntMat);
      leg.position.set(lx, 2.3, 0);
      g.add(leg);
    }
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.46), gauntMat);
    pelvis.position.set(0, 4.55, 0);
    // Starving gaunt torso + protruding skeletal ribcage rings!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.46, 2.85, 10), gauntMat);
    torso.position.set(0, 6.05, 0);
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.32 + r * 0.025, 0.042, 6, 12, Math.PI * 1.4), boneMat);
      rib.position.set(0, 5.55 + r * 0.28, 0.06);
      rib.rotation.set(Math.PI / 2 + 0.18, 0, Math.PI * 0.3);
      g.add(rib);
    }
    // Elongated creepy arms reaching downward toward the passing car + giant flat palm-leaf hands & claws!
    for (const ax of [-0.62, 0.62]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.082, 4.2, 8), gauntMat);
      arm.position.set(ax, 5.15, 0.42);
      arm.rotation.z = ax < 0 ? 0.15 : -0.15;
      arm.rotation.x = -0.34;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.09), gauntMat);
      hand.position.set(ax * 1.42, 3.05, 1.08);
      g.add(arm, hand);
      for (let f = -1.5; f <= 1.5; f += 1) {
        const finger = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.56, 5), boneMat);
        finger.position.set(ax * 1.42 + f * 0.1, 2.52, 1.12);
        finger.rotation.x = Math.PI + 0.15;
        g.add(finger);
      }
    }
    // Sunken elongated skull high against the black sky + blazing crimson aura halo!
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.65, 8), gauntMat);
    neck.position.set(0, 7.62, 0.12);
    neck.rotation.x = 0.22;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), faceMat);
    head.rotation.y = -Math.PI / 2;
    head.scale.set(0.86, 1.42, 0.94);
    head.position.set(0, 8.22, 0.24);
    for (const ex of [-0.14, 0.14]) {
      const eHalo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), redGlowMat);
      eHalo.position.set(ex, 8.28, 0.56);
      g.add(eHalo);
    }
    const backGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0x991b1b,
        transparent: true,
        opacity: 0.22,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    backGlow.position.set(0, 7.9, -0.3);
    g.add(pelvis, torso, neck, head, backGlow);
    return g;
  }

  // Krasue (กระสือ): Terrifying floating severed pale head + wet glistening pulsing heart/lungs & glowing ghostly trails!
  const faceMat = new THREE.MeshStandardMaterial({
    map: makeGhostFaceTexture('krasue'),
    emissive: 0x45121a,
    emissiveIntensity: 0.62,
    roughness: 0.45,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.94, side: THREE.DoubleSide });
  const heartMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0xff1f1f,
    emissiveIntensity: 2.2,
    roughness: 0.25,
  });
  const lungMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    emissive: 0xbe123c,
    emissiveIntensity: 1.1,
    roughness: 0.35,
  });
  const redHaloMat = new THREE.MeshBasicMaterial({
    color: 0xef4444,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const greenOrbMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.32,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 16), faceMat);
  kHead.rotation.y = -Math.PI / 2;
  kHead.scale.set(0.88, 1.16, 0.95);
  kHead.position.set(0, 0.62, 0);
  // Long whipping black hair strands trailing behind severed head
  for (let i = -3; i <= 3; i++) {
    const strand = new THREE.Mesh(new THREE.BoxGeometry(0.065, 1.05 + (Math.abs(i) % 2) * 0.25, 0.02), hairMat);
    strand.position.set(i * 0.068, 0.16, -0.18 - Math.abs(i) * 0.02);
    strand.rotation.x = 0.25;
    strand.rotation.z = i * 0.07;
    g.add(strand);
  }
  // Exposed pulsing heart + twin lungs + dripping swaying intestines!
  const heart = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), heartMat);
  heart.position.set(0, 0.08, 0.04);
  for (const lx of [-0.17, 0.17]) {
    const lung = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), lungMat);
    lung.scale.set(0.85, 1.25, 0.8);
    lung.position.set(lx, 0.14, -0.02);
    g.add(lung);
  }
  const redHalo = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), redHaloMat);
  redHalo.position.set(0, 0.12, 0);
  const greenHalo = new THREE.Mesh(new THREE.SphereGeometry(1.18, 12, 10), greenOrbMat);
  greenHalo.position.set(0, 0.16, 0);
  for (let i = -3; i <= 3; i++) {
    const len = 0.88 + ((i * 7) & 3) * 0.22;
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.011, len, 6),
      new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xef4444 : 0x7f1d1d,
        transparent: true,
        opacity: 0.86,
      })
    );
    strand.position.set(i * 0.062, -0.08 - len * 0.5, (i % 2) * 0.05);
    strand.rotation.z = i * 0.12;
    g.add(strand);
  }
  g.add(kHead, heart, redHalo, greenHalo);
  return g;
}

/**
 * Builds a Terrifying Thai Horror Long-Haired Female Ghost (ผีชุดขาวผมยาวปิดหน้า):
 * - Corpse-pale translucent skin + deep hollow pitch-black eye sockets + pinpoint eerie stare
 * - Wide gaping screaming darkened jaw + dark tear streaks
 * - Dense ragged curtain of long pitch-black hair hanging unevenly over her face & shoulders!
 */
export function buildThaiGhostMesh(variant: 'full' | 'bust' | 'crawler'): THREE.Group {
  const g = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2cc,
    emissive: 0x354a46,
    emissiveIntensity: 0.52,
    roughness: 0.78,
    transparent: true,
    opacity: 0.94,
  });
  const robeMat = new THREE.MeshStandardMaterial({
    color: 0xdce2de,
    emissive: 0x263836,
    emissiveIntensity: 0.36,
    roughness: 0.92,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x050608, roughness: 0.94, side: THREE.DoubleSide });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x020203 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0xe6fff8 });
  const bloodDarkMat = new THREE.MeshBasicMaterial({ color: 0x29080a });

  const headGroup = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.scale.set(0.84, 1.18, 0.92);
  headGroup.add(head);

  // Deep sunken blackened eye sockets + cold tiny pinpoint stare + dark tear streaks!
  for (const ex of [-0.038, 0.038]) {
    const socket = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    socket.position.set(ex, 0.016, 0.094);
    socket.scale.set(1.05, 1.38, 0.45);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 6), pupilMat);
    glint.position.set(ex, 0.018, 0.108);
    const tear = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.01), bloodDarkMat);
    tear.position.set(ex, -0.026, 0.10);
    headGroup.add(socket, glint, tear);
  }

  // Wide terrifying gaping screaming mouth!
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeMat);
  mouth.position.set(0, -0.068, 0.095);
  mouth.scale.set(0.85, 1.65, 0.42);
  headGroup.add(mouth);

  // Thick messy crown of pitch-black hair + 18 long ragged strands draping over face & shoulders!
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.72), hairMat);
  hairCap.position.set(0, 0.02, -0.01);
  headGroup.add(hairCap);

  const strandAngles = [
    -2.6, -2.2, -1.8, -1.45, -1.1, -0.82, -0.52, -0.22,
     0.18, 0.48, 0.78, 1.08, 1.45, 1.8, 2.2, 2.6, Math.PI,
  ];
  strandAngles.forEach((ang, idx) => {
    const isFrontVeil = Math.abs(ang) < 0.6;
    const len = isFrontVeil ? 0.34 + (idx % 3) * 0.08 : 0.62 + (idx % 4) * 0.12;
    const w = isFrontVeil ? 0.026 : 0.052;
    const strand = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.014), hairMat);
    strand.position.set(
      Math.sin(ang) * (isFrontVeil ? 0.112 : 0.118),
      0.04 - len * 0.5,
      Math.cos(ang) * (isFrontVeil ? 0.112 : 0.108)
    );
    strand.rotation.y = ang;
    strand.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
    headGroup.add(strand);
  });

  if (variant === 'crawler') {
    headGroup.position.set(0, 0.13, 0);
    g.add(headGroup);
    // Long bony pale arms & spider-like fingers clawing over the glass!
    for (const hx of [-0.22, 0.22]) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.28, 8), skinMat);
      arm.position.set(hx, -0.07, 0.03);
      arm.rotation.z = hx < 0 ? -0.28 : 0.28;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.11), skinMat);
      hand.position.set(hx * 0.92, 0.06, 0.05);
      g.add(arm, hand);
      for (let fi = -1.5; fi <= 1.5; fi += 1) {
        const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.004, 0.075, 5), skinMat);
        finger.position.set(hx * 0.92 + fi * 0.02, 0.068, 0.12);
        finger.rotation.x = Math.PI / 2 - 0.18;
        g.add(finger);
      }
    }
    return g;
  }

  if (variant === 'bust') {
    headGroup.position.set(0, 0.27, 0);
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.46, 10), robeMat);
    shoulders.position.set(0, -0.04, 0);
    g.add(headGroup, shoulders);
    return g;
  }

  // Full Floating Roadside White-Robed Long-Hair Ghost (ผีชุดขาวผมยาวโผล่กลางถนน!)
  headGroup.position.set(0, 1.62, 0);
  const dress = new THREE.Mesh(new THREE.ConeGeometry(0.44, 1.52, 12, 1, true), robeMat);
  dress.position.set(0, 0.84, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.14, 8), skinMat);
  neck.position.set(0, 1.46, 0);
  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.66, 8), robeMat);
    arm.position.set(ax, 1.24, 0.24);
    arm.rotation.x = -Math.PI / 2.5;
    arm.rotation.z = ax < 0 ? 0.16 : -0.16;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skinMat);
    hand.position.set(ax * 0.95, 1.34, 0.56);
    g.add(arm, hand);
  }
  const aura = new THREE.PointLight(0x88ffe8, 1.7, 9.5, 1.8);
  aura.position.set(0, 1.38, 0.28);
  g.add(headGroup, dress, neck, aura);
  return g;
}

export interface GhostCallbacks {
  onStartEvent: (kind: GhostEventKind) => void;
  onBanish: (kind: GhostEventKind, method: 'horn' | 'wiper') => void;
  onJumpscare: (kind: GhostEventKind) => void;
}

/**
 * Manages all 3 Spine-Chilling Thai Night Highway Ghost Hauntings + Full-Screen Long-Hair Jumpscares!
 */
export class ThaiGhostManager {
  public readonly roadGhost: THREE.Group;
  public readonly taniGhost: THREE.Group;
  public readonly pretaGhost: THREE.Group;
  public readonly krasueGhost: THREE.Group;
  public activeKind: GhostEventKind = 'none';
  private eventTimer = 0;
  private cooldown = 11; // triggers quickly at night once past city!
  private roadGhostPos = new THREE.Vector3();
  private lastKindIndex = 0;

  constructor(scene: THREE.Scene) {
    this.roadGhost = buildThaiGhostMesh('full');
    this.roadGhost.visible = false;
    this.taniGhost = buildFolkloreGhostMesh('tani');
    this.taniGhost.visible = false;
    this.pretaGhost = buildFolkloreGhostMesh('preta');
    this.pretaGhost.visible = false;
    this.krasueGhost = buildFolkloreGhostMesh('krasue');
    this.krasueGhost.visible = false;
    scene.add(this.roadGhost, this.taniGhost, this.pretaGhost, this.krasueGhost);
  }

  private hideAllRoadGhosts(): void {
    this.roadGhost.visible = false;
    this.taniGhost.visible = false;
    this.pretaGhost.visible = false;
    this.krasueGhost.visible = false;
  }

  public banish(method: 'horn' | 'wiper', cb: GhostCallbacks): boolean {
    if (this.activeKind === 'none') return false;
    const prev = this.activeKind;
    if (method === 'wiper' && prev !== 'windshield') return false;
    this.activeKind = 'none';
    this.hideAllRoadGhosts();
    this.cooldown = 22 + Math.random() * 16;
    cb.onBanish(prev, method);
    return true;
  }

  public update(
    dt: number,
    elapsed: number,
    isSpookyNight: boolean,
    enabled: boolean,
    isDriving: boolean,
    vehiclePos: THREE.Vector3,
    vehicleSpeedMs: number,
    cb: GhostCallbacks
  ): { backseatVisible: boolean; crawlerProgress: number } {
    if (!enabled || !isSpookyNight || !isDriving || vehiclePos.z < 205) {
      if (this.activeKind !== 'none') {
        this.activeKind = 'none';
        this.hideAllRoadGhosts();
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'none') {
      this.cooldown -= dt;
      if (this.cooldown <= 0 && vehicleSpeedMs > 3.0) {
        const order: GhostEventKind[] = ['tani', 'krasue', 'preta', 'windshield', 'road', 'backseat'];
        this.activeKind = order[this.lastKindIndex++ % order.length];
        this.eventTimer = 0;
        this.hideAllRoadGhosts();

        if (this.activeKind === 'road' || this.activeKind === 'tani' || this.activeKind === 'preta' || this.activeKind === 'krasue') {
          const gz = Math.min(3340, vehiclePos.z + (this.activeKind === 'preta' ? 54 : 42));
          const sideX =
            this.activeKind === 'tani'
              ? 6.4
              : this.activeKind === 'preta'
                ? -6.6
                : (Math.random() - 0.5) * 2.8;
          const gx = getRoadCenterX(gz) + sideX;
          const gy = getRoadElevation(gz) + (this.activeKind === 'krasue' ? 2.1 : 0);
          this.roadGhostPos.set(gx, gy, gz);
          const mesh =
            this.activeKind === 'tani'
              ? this.taniGhost
              : this.activeKind === 'preta'
                ? this.pretaGhost
                : this.activeKind === 'krasue'
                  ? this.krasueGhost
                  : this.roadGhost;
          mesh.position.copy(this.roadGhostPos);
          mesh.lookAt(vehiclePos.x, gy + 1.2, vehiclePos.z);
          mesh.visible = true;
        }
        cb.onStartEvent(this.activeKind);
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    this.eventTimer += dt;

    if (this.activeKind === 'tani' || this.activeKind === 'preta' || this.activeKind === 'krasue') {
      const mesh =
        this.activeKind === 'tani'
          ? this.taniGhost
          : this.activeKind === 'preta'
            ? this.pretaGhost
            : this.krasueGhost;
      mesh.visible = true;
      if (this.activeKind === 'krasue') {
        mesh.position.x = this.roadGhostPos.x + Math.sin(elapsed * 2.1) * 3.1;
        mesh.position.y = this.roadGhostPos.y + Math.sin(elapsed * 3.2) * 0.45;
        mesh.rotation.z = Math.sin(elapsed * 2.6) * 0.14;
      } else if (this.activeKind === 'tani') {
        mesh.position.y = this.roadGhostPos.y + Math.sin(elapsed * 1.9) * 0.14;
        mesh.rotation.z = Math.sin(elapsed * 1.2) * 0.06;
      } else {
        mesh.rotation.z = Math.sin(elapsed * 1.15) * 0.075;
        mesh.position.y = this.roadGhostPos.y + Math.sin(elapsed * 0.9) * 0.08;
      }
      mesh.lookAt(vehiclePos.x, mesh.position.y + 0.8, vehiclePos.z);
      const dist = Math.hypot(vehiclePos.x - mesh.position.x, vehiclePos.z - mesh.position.z);
      if (dist < 7.5 && this.activeKind === 'krasue') {
        this.activeKind = 'none';
        this.hideAllRoadGhosts();
        this.cooldown = 22 + Math.random() * 14;
        cb.onJumpscare('krasue');
      } else if (this.eventTimer > 17 || vehiclePos.z > this.roadGhostPos.z + 22) {
        this.activeKind = 'none';
        this.hideAllRoadGhosts();
        this.cooldown = 18;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'road') {
      this.roadGhost.visible = true;
      this.roadGhost.position.y = this.roadGhostPos.y + Math.sin(elapsed * 3.4) * 0.14;
      // Unnatural creepy head/body twitching!
      this.roadGhost.rotation.z = Math.sin(elapsed * 26) > 0.85 ? 0.24 : 0;
      this.roadGhost.lookAt(vehiclePos.x, this.roadGhostPos.y + 1.2, vehiclePos.z);
      const dist = Math.hypot(vehiclePos.x - this.roadGhostPos.x, vehiclePos.z - this.roadGhostPos.z);
      if (dist < 8.5) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 24 + Math.random() * 16;
        cb.onJumpscare('road');
      } else if (this.eventTimer > 15 || vehiclePos.z > this.roadGhostPos.z + 18) {
        this.activeKind = 'none';
        this.roadGhost.visible = false;
        this.cooldown = 20;
      }
      return { backseatVisible: false, crawlerProgress: 0 };
    }

    if (this.activeKind === 'backseat') {
      if (this.eventTimer > 6.5) {
        this.activeKind = 'none';
        this.cooldown = 24 + Math.random() * 18;
        cb.onJumpscare('backseat');
        return { backseatVisible: false, crawlerProgress: 0 };
      }
      return { backseatVisible: true, crawlerProgress: 0 };
    }

    // 'windshield': creeps up over 1.3s -> stares & twitches -> if NOT banished within 5.5s -> JUMPSCARE LUNGE!!
    if (this.eventTimer > 5.5) {
      this.activeKind = 'none';
      this.cooldown = 24 + Math.random() * 18;
      cb.onJumpscare('windshield');
      return { backseatVisible: false, crawlerProgress: 0 };
    }
    const rise = Math.min(1, this.eventTimer / 1.3);
    return { backseatVisible: false, crawlerProgress: rise };
  }
}
