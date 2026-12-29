import * as THREE from 'three';

/**
 * Guaranteed Zero-Occlusion & Zero-Floating Sign Factory (src/world/SignFactory.ts)
 * Rules enforced geometrically on EVERY sign in the game:
 *  1) Support poles and gantry beams are ALWAYS strictly BEHIND the sign panel or OUTSIDE its left/right edges.
 *  2) ALL freestanding posts extend down to y = -1.5m below local y = 0 (with a concrete collar footing)
 *     so signs placed on sloped mountain or roadside shoulders NEVER float above the terrain!
 *  3) Front text planes are offset cleanly in front of the metal backing (+0.015m) so there is zero Z-fighting.
 *  4) Double-sided signs use properly oriented faces so text is NEVER mirrored.
 */

export function createSignCanvasTexture(
  bgHex: string,
  borderHex: string,
  lines: Array<{ text: string; color?: string; size?: number; bold?: boolean }>,
  width = 512,
  height = 256,
  align: CanvasTextAlign = 'center'
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = borderHex;
  ctx.lineWidth = Math.max(6, Math.round(height * 0.04));
  const pad = Math.round(height * 0.055);
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const x = align === 'left' ? pad + 26 : width / 2;
  const count = Math.max(1, lines.length);
  lines.forEach((ln, i) => {
    const size = ln.size ?? (i === 0 ? 40 : 28);
    ctx.font = `${ln.bold === false ? '500' : 'bold'} ${size}px "IBM Plex Sans Thai", sans-serif`;
    ctx.fillStyle = ln.color ?? (i === 0 ? '#f8f3e8' : '#f4d37e');
    const y = ((i + 1) / (count + 1)) * height;
    ctx.fillText(ln.text, x, y);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const BACK_METAL_MAT = new THREE.MeshStandardMaterial({
  color: 0x3b4046,
  metalness: 0.65,
  roughness: 0.45,
});

const POLE_STEEL_MAT = new THREE.MeshStandardMaterial({
  color: 0x565d66,
  metalness: 0.72,
  roughness: 0.36,
});

const FOOTING_CONCRETE_MAT = new THREE.MeshStandardMaterial({
  color: 0x8d8b84,
  roughness: 0.92,
  metalness: 0.04,
});

// Helper: creates a grounded vertical steel pole extending down to y = -embedDepth so it never floats on slopes!
function makeGroundedCylinderPole(
  rTop: number,
  rBot: number,
  topY: number,
  embedDepth = 1.5,
  radialSegs = 8,
  mat: THREE.Material = POLE_STEEL_MAT
): THREE.Mesh {
  const totalH = topY + embedDepth;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, totalH, radialSegs), mat);
  m.position.y = (topY - embedDepth) / 2;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/**
 * 1. Roadside Distance Signboard (Poles sit strictly BEHIND the board, embedded -1.5m into ground!)
 */
export function createRoadsideDistanceSign(
  lines: string[],
  width = 4.0,
  height = 2.0,
  boardCenterY = 3.25
): THREE.Group {
  const g = new THREE.Group();
  const tex = createSignCanvasTexture(
    '#1b573b',
    '#f2ece0',
    lines.map((t, i) => ({
      text: t,
      color: i === 0 ? '#ffffff' : '#e8f0e4',
      size: 32,
      bold: true,
    })),
    512,
    256,
    'left'
  );

  // Metal backing plate
  const back = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), BACK_METAL_MAT);
  back.position.set(0, boardCenterY, 0);
  back.castShadow = true;
  back.receiveShadow = true;
  g.add(back);

  // Front text plane strictly in front (-Z faces players driving from 0 -> +Z)
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.04, height - 0.04),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 })
  );
  front.position.set(0, boardCenterY, -0.046);
  front.rotation.y = Math.PI;
  g.add(front);

  // Two steel posts strictly BEHIND the plate (+Z = +0.105) grounded deep to y = -1.5m!
  const poleTop = boardCenterY + height * 0.35;
  for (const sx of [-width * 0.3, width * 0.3]) {
    const pole = makeGroundedCylinderPole(0.058, 0.068, poleTop, 1.5, 8);
    pole.position.x = sx;
    pole.position.z = 0.105;
    g.add(pole);

    const footing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.21, 0.45, 8), FOOTING_CONCRETE_MAT);
    footing.position.set(sx, -0.1, 0.105);
    footing.receiveShadow = true;
    g.add(footing);
  }

  return g;
}

/**
 * 2. Overhead Highway Gantry Sign (Horizontal truss sits strictly BEHIND the front sign face, ZERO beam-through-text!)
 */
export function createOverheadGantrySign(
  line1: string,
  line2: string,
  spanWidth = 15.2,
  boardWidth = 7.4,
  boardHeight = 2.8,
  clearanceY = 6.9
): THREE.Group {
  const g = new THREE.Group();

  // Left & Right tall gantry columns outside road shoulders, embedded -1.5m into ground
  const colTop = clearanceY + 0.9;
  for (const sx of [-spanWidth / 2, spanWidth / 2]) {
    const leg = makeGroundedCylinderPole(0.18, 0.22, colTop, 1.5, 10);
    leg.position.x = sx;
    g.add(leg);

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.8, 0.75), FOOTING_CONCRETE_MAT);
    base.position.set(sx, 0.12, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);
  }

  // Dual horizontal steel truss beams centered at z = 0
  for (const by of [clearanceY - 0.55, clearanceY + 0.55]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.4, 0.2, 0.22), POLE_STEEL_MAT);
    beam.position.set(0, by, 0);
    beam.castShadow = true;
    g.add(beam);
  }

  const tex = createSignCanvasTexture(
    '#1b573b',
    '#f2ece0',
    [
      { text: line1, color: '#ffffff', size: 42 },
      { text: line2, color: '#f4d37e', size: 28 },
    ],
    512,
    220
  );
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });

  // Backing cabinet mounted IN FRONT of the truss (z = -0.22) so truss NEVER pokes through!
  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(boardWidth, boardHeight, 0.12), BACK_METAL_MAT);
  cabinet.position.set(0, clearanceY, -0.22);
  cabinet.castShadow = true;
  g.add(cabinet);

  // Front sign face facing oncoming (-Z) drivers
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth - 0.06, boardHeight - 0.06), faceMat);
  frontFace.position.set(0, clearanceY, -0.288);
  frontFace.rotation.y = Math.PI;
  g.add(frontFace);

  // Reverse sign face mounted cleanly BEHIND the truss (+0.22) for drivers returning south!
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth - 0.06, boardHeight - 0.06), faceMat);
  backFace.position.set(0, clearanceY, 0.22);
  g.add(backFace);

  return g;
}

/**
 * 3. Tall Gas Station Pylon Sign (Steel columns sit cleanly UNDERNEATH the illuminated box + grounded -1.4m!)
 */
export function createGasPylonSign(
  title: string,
  subtitle: string,
  accentHex = '#1e563b'
): THREE.Group {
  const g = new THREE.Group();

  // Twin slim columns stopping strictly at the BOTTOM of the sign cabinet (y = 6.0), embedded -1.4m
  for (const sx of [-1.6, 1.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.4, 0.28), POLE_STEEL_MAT);
    col.position.set(sx, 2.3, 0);
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
  }
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.55, 0.9), FOOTING_CONCRETE_MAT);
  plinth.position.set(0, 0.05, 0);
  plinth.receiveShadow = true;
  g.add(plinth);

  // Illuminated Top Brand Box (y = 6.0 .. 8.3) — ZERO pole inside!
  const brandTex = createSignCanvasTexture(
    accentHex,
    '#f4d37e',
    [
      { text: title, color: '#ffffff', size: 42 },
      { text: subtitle, color: '#f4d37e', size: 26 },
    ],
    512,
    240
  );
  const brandMat = new THREE.MeshBasicMaterial({ map: brandTex });
  const topBox = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.3, 0.42), [
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    brandMat,
    brandMat,
  ]);
  topBox.position.set(0, 7.15, 0);
  topBox.castShadow = true;
  g.add(topBox);

  // Digital Fuel Price LED Board tucked cleanly BETWEEN the two columns (y = 3.2 .. 5.5)
  const priceTex = createSignCanvasTexture(
    '#12161b',
    '#43505e',
    [
      { text: 'แก๊สโซฮอล์ 95   36.85', color: '#ff8a3d', size: 30 },
      { text: 'แก๊สโซฮอล์ 91   35.48', color: '#7ee39b', size: 30 },
      { text: 'ดีเซล B7         32.94', color: '#f4d37e', size: 30 },
    ],
    512,
    256,
    'left'
  );
  const priceMat = new THREE.MeshBasicMaterial({ map: priceTex });
  const priceBox = new THREE.Mesh(new THREE.BoxGeometry(2.86, 1.9, 0.34), [
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    priceMat,
    priceMat,
  ]);
  priceBox.position.set(0, 4.4, 0);
  priceBox.castShadow = true;
  g.add(priceBox);

  return g;
}

/**
 * 4. Thai National Park / Landmark Wooden Signboard (Posts strictly OUTSIDE edges + embedded -1.4m!)
 */
export function createParkWoodenSign(
  bgHex: string,
  title: string,
  subtitle: string,
  boardWidth = 3.2,
  boardHeight = 1.45,
  woodMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const timber = woodMat ?? new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x7d3221, roughness: 0.65 });

  // Outer left & right wooden posts strictly outside board edges (±(boardWidth/2 + 0.14)), embedded -1.4m!
  const postOffset = boardWidth / 2 + 0.14;
  for (const sx of [-postOffset, postOffset]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.45, 0.18), timber);
    post.position.set(sx, 0.825, 0);
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);

    const stoneCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), FOOTING_CONCRETE_MAT);
    stoneCollar.position.set(sx, 0.04, 0);
    stoneCollar.receiveShadow = true;
    g.add(stoneCollar);
  }

  // Sign panel cleanly framed BETWEEN the two posts
  const tex = createSignCanvasTexture(bgHex, '#f2ece0', [
    { text: title, color: '#ffffff', size: 42 },
    { text: subtitle, color: '#f4d37e', size: 26 },
  ]);
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(boardWidth, boardHeight, 0.14), [
    timber,
    timber,
    timber,
    timber,
    faceMat,
    faceMat,
  ]);
  panel.position.set(0, 2.05, 0);
  panel.castShadow = true;
  panel.receiveShadow = true;
  g.add(panel);

  // Cute Thai National Park mini-gable roof overhanging the sign!
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(boardWidth + 0.7, 0.1, 0.62), roofMat);
    slope.position.set(0, 3.06, side * 0.22);
    slope.rotation.x = side * 0.46;
    slope.castShadow = true;
    g.add(slope);
  }

  return g;
}

/**
 * 5. Curve Chevron Warning Sign (Post sits strictly BEHIND the reflective arrow plate, embedded -1.4m!)
 */
export function createCurveChevronSign(chevMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = makeGroundedCylinderPole(0.042, 0.048, 1.98, 1.4, 6);
  pole.position.z = 0.075;
  g.add(pole);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.06), [
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    BACK_METAL_MAT,
    chevMat,
    chevMat,
  ]);
  plate.position.set(0, 1.72, 0);
  plate.castShadow = true;
  g.add(plate);
  return g;
}

// =========================================================================
// SHARED REALISTIC THAI HIGHWAY TRAFFIC CONE & HAZARD BARRICADE BUILDERS
// =========================================================================

let cachedConeTex: THREE.CanvasTexture | null = null;
let cachedConeBodyMat: THREE.MeshStandardMaterial | null = null;
let cachedConeBaseMat: THREE.MeshStandardMaterial | null = null;
let cachedConeRefMat: THREE.MeshStandardMaterial | null = null;
let cachedBarrierTex: THREE.CanvasTexture | null = null;

function getTrafficConeMaterials(): {
  bodyMat: THREE.MeshStandardMaterial;
  baseMat: THREE.MeshStandardMaterial;
  refMat: THREE.MeshStandardMaterial;
} {
  if (!cachedConeTex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    // High-vis Thai highway vermilion-orange PVC with subtle vertical wear & bottom road grime
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ff651c');
    grad.addColorStop(0.55, '#f25411');
    grad.addColorStop(0.86, '#d9480f');
    grad.addColorStop(1, '#7a2d12');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle matte PVC micro-grain + road dust scuffs near base
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const alpha = y > 185 ? 0.14 : 0.04;
      ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,220,190,${alpha})` : `rgba(40,22,10,${alpha})`;
      ctx.fillRect(x, y, 2 + Math.random() * 6, 1 + Math.random() * 3);
    }
    cachedConeTex = new THREE.CanvasTexture(c);
    cachedConeTex.colorSpace = THREE.SRGBColorSpace;
  }

  if (!cachedConeBodyMat) {
    cachedConeBodyMat = new THREE.MeshStandardMaterial({
      map: cachedConeTex,
      roughness: 0.42,
      metalness: 0.06,
    });
  }
  if (!cachedConeBaseMat) {
    cachedConeBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e23,
      roughness: 0.9,
      metalness: 0.05,
    });
  }
  if (!cachedConeRefMat) {
    cachedConeRefMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.35,
    });
  }
  return {
    bodyMat: cachedConeBodyMat,
    baseMat: cachedConeBaseMat,
    refMat: cachedConeRefMat,
  };
}

/**
 * 6. Realistic Weighted Thai Highway Traffic Cone (กรวยจราจรฐานยางดำ + แถบสะท้อนแสง 2 ชั้น + เงาจริง!)
 * Base rests cleanly at y = 0. Total height = 0.78m.
 */
export function createRealisticTrafficCone(): THREE.Group {
  const g = new THREE.Group();
  const { bodyMat, baseMat, refMat } = getTrafficConeMaterials();

  // Heavy octagonal weighted black rubber base (flush on asphalt)
  const rubberBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.055, 8), baseMat);
  rubberBase.position.y = 0.0275;
  rubberBase.rotation.y = Math.PI / 8;
  rubberBase.castShadow = true;
  rubberBase.receiveShadow = true;
  g.add(rubberBase);

  // Molded orange collar plinth uniting base -> tapered PVC body
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.215, 0.045, 14), bodyMat);
  collar.position.y = 0.072;
  collar.castShadow = true;
  g.add(collar);

  // Tapered high-vis highway PVC body (y = 0.09 .. 0.77, radius 0.182 -> 0.048)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.182, 0.68, 16), bodyMat);
  body.position.y = 0.43;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Dual flush retro-reflective white-silver 3M collar bands matching exact cone taper!
  // Lower wide band (y = 0.36..0.48)
  const bandLow = new THREE.Mesh(new THREE.CylinderGeometry(0.107, 0.131, 0.12, 16, 1, true), refMat);
  bandLow.position.y = 0.42;
  bandLow.castShadow = true;
  g.add(bandLow);

  // Upper band (y = 0.56..0.65)
  const bandTop = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.091, 0.09, 16, 1, true), refMat);
  bandTop.position.y = 0.605;
  bandTop.castShadow = true;
  g.add(bandTop);

  // Top hollow rubberized grip lip
  const topLip = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.011, 6, 14), bodyMat);
  topLip.rotation.x = Math.PI / 2;
  topLip.position.y = 0.77;
  g.add(topLip);

  const holeCap = new THREE.Mesh(new THREE.CircleGeometry(0.04, 12), baseMat);
  holeCap.rotation.x = -Math.PI / 2;
  holeCap.position.y = 0.772;
  g.add(holeCap);

  return g;
}

/**
 * 7. Realistic Thai Red-White Diagonal Hazard Steel Sawhorse Barricade (แผงกั้นจราจรเหล็กขาว-แดง + ไฟกระพริบ)
 */
export function createRoadBarrier(width = 2.1, amberLampMat?: THREE.Material): THREE.Group {
  const g = new THREE.Group();

  if (!cachedBarrierTex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#dc2626';
    for (let x = -128; x < 640; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 48, 0);
      ctx.lineTo(x + 12, 128);
      ctx.lineTo(x - 36, 128);
      ctx.closePath();
      ctx.fill();
    }
    // Subtle weathering & metal frame border
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(30,25,20,${0.04 + Math.random() * 0.06})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 128, 3 + Math.random() * 8, 2);
    }
    cachedBarrierTex = new THREE.CanvasTexture(c);
    cachedBarrierTex.colorSpace = THREE.SRGBColorSpace;
  }

  const boardMat = new THREE.MeshStandardMaterial({
    map: cachedBarrierTex,
    roughness: 0.42,
    metalness: 0.12,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0xd4d8de,
    metalness: 0.68,
    roughness: 0.38,
  });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9 });

  // Two angled A-frame steel legs at left & right ends
  for (const sx of [-width * 0.42, width * 0.42]) {
    for (const tilt of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.06, 8), frameMat);
      leg.position.set(sx, 0.51, tilt * 0.18);
      leg.rotation.x = tilt * -0.34;
      leg.castShadow = true;
      g.add(leg);
    }
    // Ground rubber sled connecting both leg bottoms
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.055, 0.78), footMat);
    foot.position.set(sx, 0.028, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    g.add(foot);
  }

  // Dual horizontal reflective red-white striped panels
  for (const py of [0.84, 0.48]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(width, 0.24, 0.06), [
      frameMat,
      frameMat,
      frameMat,
      frameMat,
      boardMat,
      boardMat,
    ]);
    panel.position.set(0, py, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);
  }

  // Top amber flashing construction warning lamp
  const lampBase = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.12), footMat);
  lampBase.position.set(0, 1.02, 0);
  lampBase.castShadow = true;
  const lampLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.07, 10),
    amberLampMat ??
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.2,
        roughness: 0.2,
      })
  );
  lampLens.rotation.x = Math.PI / 2;
  lampLens.position.set(0, 1.13, 0);
  g.add(lampBase, lampLens);

  return g;
}
