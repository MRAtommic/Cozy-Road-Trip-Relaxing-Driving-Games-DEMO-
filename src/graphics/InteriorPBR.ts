import * as THREE from 'three';

function hash(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/**
 * Generates a real OpenGL tangent-space Normal Map from a grayscale height array
 */
function heightToNormalTexture(
  heights: Float32Array,
  size: number,
  strength: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const at = (x: number, y: number) => heights[((y + size) % size) * size + ((x + size) % size)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz) || 1;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  return tex;
}

function makeCanvasTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  draw(c.getContext('2d')!, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates crisp seamless 256px pebble-grain leather / vinyl height field
 */
function buildPebbleHeightField(size: number, cellPx: number, seed: number): Float32Array {
  const heights = new Float32Array(size * size);
  const cells = Math.max(4, Math.floor(size / cellPx));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Soft Voronoi-like cell pebble ridges
      const gx = (x / size) * cells;
      const gy = (y / size) * cells;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      let minDist = 10;
      for (let oy = -1; oy <= 1; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const cx = (ix + ox + cells) % cells;
          const cy = (iy + oy + cells) % cells;
          const px = ix + ox + 0.18 + hash(cx + seed, cy + seed * 3) * 0.64;
          const py = iy + oy + 0.18 + hash(cx + seed * 7, cy - seed) * 0.64;
          const d = Math.hypot(gx - px, gy - py);
          if (d < minDist) minDist = d;
        }
      }
      const grain = Math.max(0, 1 - minDist * 1.45);
      const micro = (hash(x * 3 + seed, y * 5) - 0.5) * 0.14;
      heights[y * size + x] = grain * 0.86 + micro;
    }
  }
  return heights;
}

export interface InteriorPBRSet {
  dashboardVinyl: THREE.MeshPhysicalMaterial;
  steeringLeather: THREE.MeshPhysicalMaterial;
  stitchingAccent: THREE.MeshStandardMaterial;
  brushedAluminum: THREE.MeshStandardMaterial;
  carbonTrim: THREE.MeshPhysicalMaterial;
  alcantaraPillar: THREE.MeshStandardMaterial;
  clusterGaugeMat: THREE.MeshBasicMaterial;
  clusterCanvas: HTMLCanvasElement;
  clusterTex: THREE.CanvasTexture;
  titaniumBezel: THREE.MeshStandardMaterial;
}

let cachedSet: InteriorPBRSet | null = null;

/**
 * Redraws the live OLED 3D Instrument Cluster behind the steering wheel with real Speed, RPM, Gear & Fuel!
 */
export function drawInstrumentCluster(
  canvas: HTMLCanvasElement,
  speedKmh: number,
  rpm: number,
  gear: string,
  fuelPct: number,
  indicators?: { headlights?: boolean; cruise?: boolean; hazard?: boolean; wipers?: boolean }
): void {
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0c0f13';
  ctx.fillRect(0, 0, 512, 192);

  ctx.strokeStyle = '#2c343d';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 184);

  const drawDial = (
    cx: number,
    cy: number,
    r: number,
    label: string,
    maxTick: number,
    normVal: number,
    accent: string
  ) => {
    ctx.strokeStyle = '#334047';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();

    for (let i = 0; i <= maxTick; i++) {
      const a = Math.PI * 0.78 + (i / maxTick) * (Math.PI * 1.44);
      const isRed = i >= maxTick - 1 && accent === '#e6a23c';
      ctx.strokeStyle = isRed ? '#d94d2f' : '#eef0eb';
      ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
      ctx.lineTo(cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1));
      ctx.stroke();
    }

    ctx.fillStyle = '#8e9ca3';
    ctx.font = 'bold 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy + 36);

    const na = Math.PI * 0.78 + Math.max(0, Math.min(1, normVal)) * (Math.PI * 1.44);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * (r - 18), cy + Math.sin(na) * (r - 18));
    ctx.stroke();

    ctx.fillStyle = '#20262c';
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  };

  drawDial(128, 102, 68, 'RPM ×1000', 8, rpm / 6000, '#e6a23c');
  drawDial(384, 102, 68, `${Math.round(speedKmh)} KM/H`, 10, speedKmh / 140, '#c85a32');

  // Center Multi-Info LCD Display + Live Automotive Indicator LEDs!
  ctx.fillStyle = '#141a1e';
  ctx.fillRect(210, 32, 92, 126);
  ctx.strokeStyle = '#2e3f3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(210, 32, 92, 126);

  // Top Tell-Tale LEDs (Headlights Blue, Cruise Green, Wiper Cyan, Hazard Amber!)
  const blink = Math.floor(performance.now() / 450) % 2 === 0;
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = indicators?.headlights ? '#60a5fa' : '#263038';
  ctx.fillText('HI', 226, 48);
  ctx.fillStyle = indicators?.cruise ? '#4ade80' : '#263038';
  ctx.fillText('CRZ', 256, 48);
  ctx.fillStyle = indicators?.hazard && blink ? '#fbbf24' : '#263038';
  ctx.fillText('▲', 286, 48);

  ctx.fillStyle = '#73d6a2';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(gear, 256, 92);
  ctx.fillStyle = indicators?.wipers ? '#67e8f9' : '#e8e2d5';
  ctx.font = 'bold 12px "JetBrains Mono", monospace';
  ctx.fillText(indicators?.wipers ? 'WIPER ON' : '24°C TH', 256, 118);
  // Fuel bar
  ctx.fillStyle = '#262d33';
  ctx.fillRect(222, 134, 68, 8);
  ctx.fillStyle = fuelPct < 20 ? '#d94d2f' : '#e6a23c';
  ctx.fillRect(222, 134, Math.max(2, (fuelPct / 100) * 68), 8);
}

function createInstrumentClusterCanvas(): { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  drawInstrumentCluster(canvas, 0, 820, 'P', 78);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, tex };
}

/**
 * Creates a cached set of crisp, realistic procedural PBR materials for the car interior!
 * (Diffuse + Tangent Normal Map + Roughness Variation + Clearcoat + Brushed Metal + Carbon Weave)
 */
export function getInteriorPBRSet(): InteriorPBRSet {
  if (cachedSet) return cachedSet;

  // 1. Soft-Touch Pebble-Grained Dashboard Vinyl
  const dashH = buildPebbleHeightField(256, 7, 11);
  const dashNorm = heightToNormalTexture(dashH, 256, 1.85, 6, 3);
  const dashDiff = makeCanvasTex(
    256,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const v = 28 + Math.round(dashH[i] * 18);
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v + 2;
        img.data[i * 4 + 2] = v + 4;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    6,
    3,
    true
  );
  const dashRough = makeCanvasTex(
    256,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const r = 195 + Math.round((1 - dashH[i]) * 48); // matte ridges, slightly smoother peaks
        img.data[i * 4] = r;
        img.data[i * 4 + 1] = r;
        img.data[i * 4 + 2] = r;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    6,
    3,
    false
  );

  // 2. Nappa Leather for Steering Wheel (richer grain + natural palm sheen!)
  const leatherH = buildPebbleHeightField(256, 9, 37);
  const leatherNorm = heightToNormalTexture(leatherH, 256, 2.35, 8, 2);
  const leatherDiff = makeCanvasTex(
    256,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const v = 20 + Math.round(leatherH[i] * 22);
        img.data[i * 4] = v + 1;
        img.data[i * 4 + 1] = v;
        img.data[i * 4 + 2] = v + 1;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    8,
    2,
    true
  );
  const leatherRough = makeCanvasTex(
    256,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const r = 122 + Math.round((1 - leatherH[i]) * 78); // glossy worn peaks, matte creases
        img.data[i * 4] = r;
        img.data[i * 4 + 1] = r;
        img.data[i * 4 + 2] = r;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    8,
    2,
    false
  );

  // 3. Brushed Anodized Aluminum (steering spokes, emblem ring, AC trim!)
  const alumH = new Float32Array(256 * 256);
  for (let y = 0; y < 256; y++) {
    const streak = hash(1, y * 7) * 0.55;
    for (let x = 0; x < 256; x++) {
      alumH[y * 256 + x] = streak + hash(x, y) * 0.14;
    }
  }
  const alumNorm = heightToNormalTexture(alumH, 256, 1.4, 2, 2);
  const alumDiff = makeCanvasTex(
    256,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const v = 138 + Math.round(alumH[i] * 54);
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v + 3;
        img.data[i * 4 + 2] = v + 8;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    2,
    2,
    true
  );

  // 4. 2x2 Twill Carbon Fiber Weave (clearcoated dash accents & spokes!)
  const carbH = new Float32Array(128 * 128);
  const carbDiff = makeCanvasTex(
    128,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let y = 0; y < s; y++) {
        for (let x = 0; x < s; x++) {
          const cell = ((Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0);
          const wave = cell
            ? Math.sin((x % 8) / 8 * Math.PI)
            : Math.sin((y % 8) / 8 * Math.PI);
          const h = wave * 0.8 + (cell ? 0.2 : 0.0);
          carbH[y * s + x] = h;
          const v = cell ? 22 + Math.round(wave * 34) : 14 + Math.round(wave * 24);
          const idx = (y * s + x) * 4;
          img.data[idx] = v;
          img.data[idx + 1] = v + 2;
          img.data[idx + 2] = v + 5;
          img.data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
    },
    5,
    1.5,
    true
  );
  const carbNorm = heightToNormalTexture(carbH, 128, 2.5, 5, 1.5);

  // 5. Alcantara / Matte Microsuede for A-Pillars
  const alcH = new Float32Array(128 * 128);
  const alcDiff = makeCanvasTex(
    128,
    (ctx, s) => {
      const img = ctx.createImageData(s, s);
      for (let i = 0; i < s * s; i++) {
        const n = hash(i % s, Math.floor(i / s));
        alcH[i] = n;
        const v = 32 + Math.round(n * 18);
        img.data[i * 4] = v;
        img.data[i * 4 + 1] = v + 1;
        img.data[i * 4 + 2] = v + 2;
        img.data[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
    4,
    8,
    true
  );
  const alcNorm = heightToNormalTexture(alcH, 128, 1.2, 4, 8);

  const cluster = createInstrumentClusterCanvas();
  cachedSet = {
    dashboardVinyl: new THREE.MeshPhysicalMaterial({
      map: dashDiff,
      normalMap: dashNorm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: dashRough,
      roughness: 0.92,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.58,
    }),
    steeringLeather: new THREE.MeshPhysicalMaterial({
      map: leatherDiff,
      normalMap: leatherNorm,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: leatherRough,
      roughness: 0.82,
      metalness: 0.06,
      clearcoat: 0.24,
      clearcoatRoughness: 0.42,
    }),
    stitchingAccent: new THREE.MeshStandardMaterial({
      color: 0xc85a32,
      roughness: 0.68,
      metalness: 0.08,
    }),
    brushedAluminum: new THREE.MeshStandardMaterial({
      map: alumDiff,
      normalMap: alumNorm,
      normalScale: new THREE.Vector2(0.45, 0.45),
      metalness: 0.88,
      roughness: 0.28,
    }),
    carbonTrim: new THREE.MeshPhysicalMaterial({
      map: carbDiff,
      normalMap: carbNorm,
      normalScale: new THREE.Vector2(0.95, 0.95),
      metalness: 0.28,
      roughness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    }),
    alcantaraPillar: new THREE.MeshStandardMaterial({
      map: alcDiff,
      normalMap: alcNorm,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughness: 0.98,
      metalness: 0.0,
    }),
    clusterGaugeMat: new THREE.MeshBasicMaterial({
      map: cluster.tex,
    }),
    clusterCanvas: cluster.canvas,
    clusterTex: cluster.tex,
    titaniumBezel: new THREE.MeshStandardMaterial({
      color: 0x3b4048,
      metalness: 0.92,
      roughness: 0.22,
    }),
  };

  return cachedSet;
}
