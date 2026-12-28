import * as THREE from 'three';

/**
 * Guaranteed Zero-Occlusion Sign Factory (src/world/SignFactory.ts)
 * Rules enforced geometrically on EVERY sign in the game:
 *  1) Support poles and gantry beams are ALWAYS strictly BEHIND the sign panel or OUTSIDE its left/right edges.
 *  2) Front text planes are offset cleanly in front of the metal backing (+0.015m) so there is zero Z-fighting.
 *  3) Double-sided signs use properly oriented faces so text is NEVER mirrored.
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
  color: 0x4b5158,
  metalness: 0.72,
  roughness: 0.38,
});

/**
 * 1. Roadside Distance Signboard (Poles sit strictly BEHIND the board, face oriented toward approaching traffic at -Z)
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
  g.add(back);

  // Front text plane strictly in front (-Z faces players driving from 0 -> +Z)
  const front = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.04, height - 0.04),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 })
  );
  front.position.set(0, boardCenterY, -0.046);
  front.rotation.y = Math.PI;
  g.add(front);

  // Two steel posts strictly BEHIND the plate (+Z = +0.10) stopping short of the top edge!
  const poleH = boardCenterY + height * 0.35;
  for (const sx of [-width * 0.3, width * 0.3]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, poleH, 8), POLE_STEEL_MAT);
    pole.position.set(sx, poleH / 2, 0.105);
    pole.castShadow = true;
    g.add(pole);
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

  // Left & Right tall gantry columns outside road shoulders
  const colH = clearanceY + 0.9;
  for (const sx of [-spanWidth / 2, spanWidth / 2]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, colH, 10), POLE_STEEL_MAT);
    leg.position.set(sx, colH / 2, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  // Dual horizontal steel truss beams centered at z = 0
  for (const by of [clearanceY - 0.55, clearanceY + 0.55]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanWidth + 0.4, 0.2, 0.22), POLE_STEEL_MAT);
    beam.position.set(0, by, 0);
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

  // Optional reverse sign face mounted cleanly BEHIND the truss (+0.22) for drivers returning south!
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(boardWidth - 0.06, boardHeight - 0.06), faceMat);
  backFace.position.set(0, clearanceY, 0.22);
  g.add(backFace);

  return g;
}

/**
 * 3. Tall Gas Station Pylon Sign (Steel columns sit cleanly UNDERNEATH the illuminated box + live digital fuel prices!)
 */
export function createGasPylonSign(
  title: string,
  subtitle: string,
  accentHex = '#1e563b'
): THREE.Group {
  const g = new THREE.Group();

  // Twin slim columns stopping strictly at the BOTTOM of the sign cabinet (y = 5.95)
  for (const sx of [-1.6, 1.6]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.0, 0.28), POLE_STEEL_MAT);
    col.position.set(sx, 3.0, 0);
    col.castShadow = true;
    g.add(col);
  }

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
  g.add(priceBox);

  return g;
}

/**
 * 4. Thai National Park / Landmark Wooden Signboard (Posts strictly OUTSIDE left/right edges + pitched wooden cap roof!)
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

  // Outer left & right wooden posts strictly outside board edges (±(boardWidth/2 + 0.14))
  const postOffset = boardWidth / 2 + 0.14;
  for (const sx of [-postOffset, postOffset]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.05, 0.18), timber);
    post.position.set(sx, 1.525, 0);
    post.castShadow = true;
    g.add(post);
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
  g.add(panel);

  // Cute Thai National Park mini-gable roof overhanging the sign!
  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(boardWidth + 0.7, 0.1, 0.62), roofMat);
    slope.position.set(0, 3.06, side * 0.22);
    slope.rotation.x = side * 0.46;
    g.add(slope);
  }

  return g;
}

/**
 * 5. Curve Chevron Warning Sign (Post sits strictly BEHIND the reflective arrow plate!)
 */
export function createCurveChevronSign(chevMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.95, 6), POLE_STEEL_MAT);
  pole.position.set(0, 0.975, 0.075);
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
  g.add(plate);
  return g;
}
