import { getRoadCenterX, WORLD_Z_MAX, WORLD_Z_MIN } from '../world/RoadSpline';

export interface MapDestination {
  id: string;
  name: string;
  shortName: string;
  x: number;
  z: number;
  color: string;
}

export const MAP_DESTINATIONS: MapDestination[] = [
  { id: 'home', name: 'บ้านพักชานเมือง', shortName: 'บ้านพัก', x: 14, z: 4, color: '#c85a32' },
  { id: 'minimart', name: 'มินิมาร์ท ชานเมือง', shortName: 'มินิมาร์ท', x: -10, z: 36, color: '#1e563b' },
  { id: 'police1', name: 'ด่านตรวจตำรวจทางหลวง #1', shortName: 'ด่านตำรวจ #1', x: getRoadCenterX(212), z: 212, color: '#dc2626' },
  { id: 'market', name: 'ตลาดสดชาวบ้าน กม.2', shortName: 'ตลาดสด', x: getRoadCenterX(275) + 16, z: 275, color: '#b83226' },
  { id: 'rice_village', name: 'ซอยหมู่บ้านทุ่งนา & เรือนไทย', shortName: 'หมู่บ้านทุ่งนา', x: getRoadCenterX(340) - 36, z: 340, color: '#5f8a2e' },
  { id: 'gas', name: 'ปั๊มน้ำมัน & ล้างรถ #1', shortName: 'ปั๊มน้ำมัน #1', x: getRoadCenterX(430) + 16, z: 430, color: '#d48a28' },
  { id: 'toll', name: 'ด่านเก็บเงินทางด่วน Easy Pass', shortName: 'ด่านทางด่วน', x: getRoadCenterX(475), z: 475, color: '#16a34a' },
  { id: 'temple', name: 'วัดผาสนธรรมาราม (องค์พระใหญ่)', shortName: 'วัด & พระใหญ่', x: getRoadCenterX(555) + 22, z: 555, color: '#cfa12b' },
  { id: 'touge', name: 'จุดท้าแข่งขึ้นดอยผาสน (+฿1,200)', shortName: 'แข่งขึ้นดอย', x: getRoadCenterX(615) + 3, z: 615, color: '#ef4444' },
  { id: 'police2', name: 'ด่านตรวจตำรวจทางหลวง #2', shortName: 'ด่านตำรวจ #2', x: getRoadCenterX(690), z: 690, color: '#dc2626' },
  { id: 'waterfall', name: 'น้ำตกผาสน (เติมความสดชื่น)', shortName: 'น้ำตกผาสน', x: getRoadCenterX(815) + 12, z: 815, color: '#2ca9b8' },
  { id: 'mountain', name: 'จุดชมวิวผาสน (ยอดเขา)', shortName: 'จุดชมวิวผาสน', x: getRoadCenterX(865) - 15, z: 865, color: '#3b6b4c' },
  { id: 'cafe', name: 'ดอยหมอก คาเฟ่ (กาแฟดริป)', shortName: 'ดอยหมอกคาเฟ่', x: getRoadCenterX(930) - 15, z: 930, color: '#6b4226' },
  { id: 'tunnel', name: 'อุโมงค์ลอดภูเขาผาสน', shortName: 'อุโมงค์ภูเขา', x: getRoadCenterX(1040), z: 1040, color: '#f59e0b' },
  { id: 'gas2', name: 'ปั๊มชุมชน & ล้างรถ #2', shortName: 'ปั๊มน้ำมัน #2', x: getRoadCenterX(1360) - 16, z: 1360, color: '#1e5c82' },
  { id: 'pier', name: 'ท่าเรือตกปลา หาดทางไกล', shortName: 'ท่าเรือตกปลา', x: getRoadCenterX(1450) + 46, z: 1450, color: '#247ba0' },
  { id: 'lighthouse', name: 'แหลมประภาคาร หาดทางไกล', shortName: 'ประภาคาร', x: getRoadCenterX(1560) + 16, z: 1560, color: '#2b6f8c' },
  { id: 'night_market', name: 'ตลาดนัดกลางคืนทางไกล', shortName: 'ตลาดกลางคืน', x: getRoadCenterX(1780) - 16, z: 1780, color: '#a855f7' },
  { id: 'police3', name: 'ด่านตรวจตำรวจทางหลวง #3', shortName: 'ด่านตำรวจ #3', x: getRoadCenterX(1950), z: 1950, color: '#dc2626' },
  { id: 'fishing_village', name: 'หมู่บ้านชาวประมง สะพานปลา', shortName: 'หมู่บ้านประมง', x: getRoadCenterX(2280) + 18, z: 2280, color: '#1c6078' },
  { id: 'bridge', name: 'สะพานแขวนข้ามอ่าวไทย', shortName: 'สะพานแขวน', x: getRoadCenterX(2445), z: 2445, color: '#38bdf8' },
  { id: 'gas3', name: 'ปั๊มชายทะเล & ล้างรถ #3', shortName: 'ปั๊มน้ำมัน #3', x: getRoadCenterX(2720) - 16, z: 2720, color: '#d48a28' },
  { id: 'sunset_bay', name: 'อ่าวใต้ & เรือไปเกาะทางไกล (3.4 กม.)', shortName: 'อ่าวใต้/ไปเกาะ', x: getRoadCenterX(3150) + 20, z: 3150, color: '#9c3c22' },
  { id: 'sunflower', name: 'ทุ่งทานตะวันยักษ์ (3.6 กม.)', shortName: 'ทุ่งทานตะวัน', x: getRoadCenterX(3620) + 18, z: 3620, color: '#eab308' },
  { id: 'floating_market', name: 'ตลาดน้ำโบราณ ก๋วยเตี๋ยวเรือ', shortName: 'ตลาดน้ำ', x: getRoadCenterX(3920) - 16, z: 3920, color: '#ea580c' },
  { id: 'gas4', name: 'ปั๊มน้ำมันทางหลวง #4', shortName: 'ปั๊ม #4', x: getRoadCenterX(4080) + 14, z: 4080, color: '#d48a28' },
  { id: 'hot_spring', name: 'บ่อน้ำพุร้อนออนเซ็นธรรมชาติ', shortName: 'น้ำพุร้อน', x: getRoadCenterX(4240) + 18, z: 4240, color: '#06b6d4' },
  { id: 'wind_turbines', name: 'ทุ่งกังหันลมยักษ์ (4.6 กม.)', shortName: 'กังหันลม', x: getRoadCenterX(4560) - 22, z: 4560, color: '#64748b' },
  { id: 'skywalk', name: 'สกายวอล์กกระจกใสผาเหนือ', shortName: 'สกายวอล์ก', x: getRoadCenterX(4860) + 18, z: 4860, color: '#38bdf8' },
  { id: 'elephant_camp', name: 'จุดพักปางช้าง & ศาลาชมทะเล', shortName: 'ปางช้าง', x: getRoadCenterX(5100) - 14, z: 5100, color: '#65a30d' },
  { id: 'southern_cape', name: 'แหลมใต้สุดสยาม (5.6 กม.!)', shortName: 'แหลมใต้ 5.6กม.', x: getRoadCenterX(5480) + 14, z: 5480, color: '#c85a32' },
];

export interface NavPin {
  label: string;
  x: number;
  z: number;
}

/**
 * Renders both the In-Car Dashboard Smartphone Mini-GPS AND the Full Interactive Phone Map Modal [M]
 * using crisp HTML5 Canvas vector cartography (clean warm map tones, zero neon slop!).
 */
export class PhoneGPSController {
  private miniCanvas: HTMLCanvasElement;
  private miniCtx: CanvasRenderingContext2D;
  private fullCanvas: HTMLCanvasElement;
  private fullCtx: CanvasRenderingContext2D;
  public readonly cockpitCanvas: HTMLCanvasElement;
  private cockpitCtx: CanvasRenderingContext2D;
  private readonly onSelectPin: (pin: NavPin | null) => void;

  // Map coordinate bounds for full phone view
  private readonly minX = -130;
  private readonly maxX = 160;
  private readonly minZ = WORLD_Z_MIN - 20;
  private readonly maxZ = WORLD_Z_MAX + 40;

  constructor(
    miniCanvas: HTMLCanvasElement,
    fullCanvas: HTMLCanvasElement,
    onSelectPin: (pin: NavPin | null) => void
  ) {
    this.miniCanvas = miniCanvas;
    this.miniCtx = miniCanvas.getContext('2d')!;
    this.fullCanvas = fullCanvas;
    this.fullCtx = fullCanvas.getContext('2d')!;
    this.cockpitCanvas = document.createElement('canvas');
    this.cockpitCanvas.width = 256;
    this.cockpitCanvas.height = 420;
    this.cockpitCtx = this.cockpitCanvas.getContext('2d')!;
    this.onSelectPin = onSelectPin;

    // Allow clicking ANYWHERE on the phone screen map to drop a custom GPS navigation pin!
    this.fullCanvas.addEventListener('click', (e) => {
      const rect = this.fullCanvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * this.fullCanvas.width;
      const py = ((e.clientY - rect.top) / rect.height) * this.fullCanvas.height;
      const world = this.fullCanvasToWorld(px, py);

      // Snap to a known landmark if clicked close to its pin
      for (const d of MAP_DESTINATIONS) {
        const [dx, dy] = this.worldToFullCanvas(d.x, d.z);
        if (Math.hypot(px - dx, py - dy) < 22) {
          this.onSelectPin({ label: d.name, x: d.x, z: d.z });
          return;
        }
      }
      this.onSelectPin({ label: 'หมุดที่ปักบนแผนที่', x: world.x, z: world.z });
    });
  }

  private worldToFullCanvas(wx: number, wz: number): [number, number] {
    const w = this.fullCanvas.width;
    const h = this.fullCanvas.height;
    const pad = 26;
    const nx = (wx - this.minX) / (this.maxX - this.minX);
    // North (+Z) is UP (smaller Y) on the phone map!
    const nz = 1 - (wz - this.minZ) / (this.maxZ - this.minZ);
    return [pad + nx * (w - pad * 2), pad + nz * (h - pad * 2)];
  }

  private fullCanvasToWorld(px: number, py: number): { x: number; z: number } {
    const w = this.fullCanvas.width;
    const h = this.fullCanvas.height;
    const pad = 26;
    const nx = (px - pad) / (w - pad * 2);
    const nz = 1 - (py - pad) / (h - pad * 2);
    return {
      x: this.minX + nx * (this.maxX - this.minX),
      z: this.minZ + nz * (this.maxZ - this.minZ),
    };
  }

  public renderMini(
    playerX: number,
    playerZ: number,
    headingDeg: number,
    pin: NavPin | null
  ): void {
    const ctx = this.miniCtx;
    const w = this.miniCanvas.width;
    const h = this.miniCanvas.height;
    const scale = 0.62; // px per meter (shows ~300m around car!)

    // Clean warm Thai GPS map background (soft land & turquoise coast)
    ctx.fillStyle = '#ece8dd';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    // Center map on vehicle & rotate heading-up like a real car GPS!
    ctx.translate(w / 2, h * 0.68);
    ctx.rotate((headingDeg * Math.PI) / 180);

    const toLocal = (wx: number, wz: number): [number, number] => [
      (wx - playerX) * scale,
      -(wz - playerZ) * scale,
    ];

    // Draw ocean water zone on east side past Z = 1160
    ctx.fillStyle = '#a9d7e3';
    const [ox1, oy1] = toLocal(getRoadCenterX(1200) + 18, 1180);
    const [ox2, oy2] = toLocal(400, 1900);
    ctx.fillRect(ox1, oy2, ox2 - ox1, oy1 - oy2);

    // Draw Highway 104 road ribbon (full 3.4 km!)
    ctx.beginPath();
    for (let z = -80; z <= 3400; z += 28) {
      const [rx, ry] = toLocal(getRoadCenterX(z), z);
      if (z === -80) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#d3cbb8';
    ctx.lineWidth = 13;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';

    // Active blue GPS route highlight along Highway 104 from playerZ to pin.z!
    if (pin) {
      const zStart = Math.min(playerZ, pin.z);
      const zEnd = Math.max(playerZ, pin.z);
      ctx.beginPath();
      const [sx, sy] = toLocal(playerX, playerZ);
      ctx.moveTo(sx, sy);
      for (let z = zStart; z <= zEnd; z += 16) {
        const tz = playerZ <= pin.z ? z : zEnd - (z - zStart);
        const [rx, ry] = toLocal(getRoadCenterX(tz), tz);
        ctx.lineTo(rx, ry);
      }
      const [px, py] = toLocal(pin.x, pin.z);
      ctx.lineTo(px, py);
      ctx.strokeStyle = '#247ba0';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Destination pin marker
      ctx.fillStyle = '#c85a32';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Nearby Landmark dots
    for (const d of MAP_DESTINATIONS) {
      const [dx, dy] = toLocal(d.x, d.z);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Crisp vehicle navigation arrow at center
    ctx.save();
    ctx.translate(w / 2, h * 0.68);
    ctx.fillStyle = '#1b5e43';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Renders a crisp portrait Smartphone GPS UI onto an offscreen CanvasTexture
   * mounted directly onto the 3D Dashboard Phone Holder inside the vehicle cockpit!
   */
  public renderCockpit(
    playerX: number,
    playerZ: number,
    headingDeg: number,
    pin: NavPin | null,
    clockText: string,
    speedKmh: number
  ): void {
    const ctx = this.cockpitCtx;
    const w = this.cockpitCanvas.width;
    const h = this.cockpitCanvas.height;
    const scale = 0.72;

    // 1. Warm paper GPS map background
    ctx.fillStyle = '#ece8dd';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h * 0.56);
    ctx.rotate((headingDeg * Math.PI) / 180);

    const toLocal = (wx: number, wz: number): [number, number] => [
      (wx - playerX) * scale,
      -(wz - playerZ) * scale,
    ];

    // Coastal turquoise ocean
    ctx.fillStyle = '#a5d6e2';
    const [ox1, oy1] = toLocal(getRoadCenterX(1200) + 18, 1180);
    const [ox2, oy2] = toLocal(400, 1900);
    ctx.fillRect(ox1, oy2, ox2 - ox1, oy1 - oy2);

    // Highway 104 road ribbon (full 3.4 km!)
    ctx.beginPath();
    for (let z = -80; z <= 3400; z += 28) {
      const [rx, ry] = toLocal(getRoadCenterX(z), z);
      if (z === -80) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.strokeStyle = '#cfc7b5';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Active blue navigation line
    if (pin) {
      const zStart = Math.min(playerZ, pin.z);
      const zEnd = Math.max(playerZ, pin.z);
      ctx.beginPath();
      const [sx, sy] = toLocal(playerX, playerZ);
      ctx.moveTo(sx, sy);
      for (let z = zStart; z <= zEnd; z += 16) {
        const tz = playerZ <= pin.z ? z : zEnd - (z - zStart);
        const [rx, ry] = toLocal(getRoadCenterX(tz), tz);
        ctx.lineTo(rx, ry);
      }
      const [px, py] = toLocal(pin.x, pin.z);
      ctx.lineTo(px, py);
      ctx.strokeStyle = '#1d7fa8';
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.fillStyle = '#c85a32';
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Destination dots
    for (const d of MAP_DESTINATIONS) {
      const [dx, dy] = toLocal(d.x, d.z);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(dx, dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 2. Center Vehicle Arrow
    ctx.save();
    ctx.translate(w / 2, h * 0.56);
    ctx.fillStyle = '#1b5e43';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 11);
    ctx.lineTo(0, 6);
    ctx.lineTo(-10, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 3. Top Phone Status Bar & Turn Banner
    ctx.fillStyle = '#172026';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#f2ece0';
    ctx.font = 'bold 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(clockText, 14, 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#a9e3b8';
    ctx.fillText('5G  GPS', w - 14, 22);

    // Top Green Highway Navigation Banner
    ctx.fillStyle = '#1e563b';
    ctx.fillRect(10, 42, w - 20, 44);
    ctx.fillStyle = '#f6f2e9';
    ctx.font = 'bold 15px "IBM Plex Sans Thai", sans-serif';
    ctx.textAlign = 'left';
    const bannerTitle = pin ? pin.label.slice(0, 18) : 'ทางหลวงหมายเลข 104';
    ctx.fillText(bannerTitle, 20, 69);

    // 4. Bottom Live Distance & Speed Card
    ctx.fillStyle = 'rgba(20, 24, 28, 0.94)';
    ctx.fillRect(0, h - 78, w, 78);
    ctx.fillStyle = '#f4d37e';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    if (pin) {
      const distM = Math.round(Math.hypot(pin.x - playerX, pin.z - playerZ));
      const dTxt = distM >= 1000 ? `${(distM / 1000).toFixed(1)} กม.` : `${distM} ม.`;
      ctx.fillText(dTxt, 16, h - 42);
    } else {
      ctx.fillText('ฟรีไดรฟ์', 16, h - 42);
    }
    ctx.fillStyle = 'rgba(242,236,224,0.72)';
    ctx.font = '500 13px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('กด [M] หรือแตะจอเพื่อปักหมุด', 16, h - 18);

    // Speed Pill on Bottom Right of Phone
    ctx.fillStyle = '#252b32';
    ctx.fillRect(w - 74, h - 66, 62, 52);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.round(speedKmh)), w - 43, h - 38);
    ctx.fillStyle = '#9aa3ad';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText('KM/H', w - 43, h - 22);
    ctx.textAlign = 'left';
  }

  public renderFull(playerX: number, playerZ: number, pin: NavPin | null): void {
    const ctx = this.fullCtx;
    const w = this.fullCanvas.width;
    const h = this.fullCanvas.height;

    // Warm paper-toned topographic map base
    ctx.fillStyle = '#ece6d8';
    ctx.fillRect(0, 0, w, h);

    // Mountain green region band (Z = 560..1160)
    const [, mTop] = this.worldToFullCanvas(0, 1160);
    const [, mBot] = this.worldToFullCanvas(0, 560);
    ctx.fillStyle = '#dde5d4';
    ctx.fillRect(0, mTop, w, mBot - mTop);

    // Ocean coastal water band on East side (Z > 1160)
    const [seaLeft, seaTop] = this.worldToFullCanvas(30, 1760);
    const [, seaBot] = this.worldToFullCanvas(30, 1160);
    ctx.fillStyle = '#a8d5e2';
    ctx.fillRect(seaLeft, seaTop, w - seaLeft, seaBot - seaTop);

    // Zone labels lightly printed on map
    ctx.fillStyle = 'rgba(27,30,34,0.34)';
    ctx.font = '600 11px "IBM Plex Sans Thai", sans-serif';
    ctx.fillText('โซนทะเล · อ่าวทางไกล', seaLeft + 8, seaTop + 34);
    ctx.fillText('โซนภูเขาป่าสน', 16, mTop + 26);
    ctx.fillText('โซนเมืองชานเมือง', 16, h - 30);

    // Full Highway 104 centerline (3.4 km!)
    ctx.beginPath();
    for (let z = -80; z <= 3400; z += 24) {
      const [rx, ry] = this.worldToFullCanvas(getRoadCenterX(z), z);
      if (z === -80) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.strokeStyle = '#cfc7b5';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Active Blue Navigation Route from Player to Pin!
    if (pin) {
      const zMin = Math.min(playerZ, pin.z);
      const zMax = Math.max(playerZ, pin.z);
      ctx.beginPath();
      const [sx, sy] = this.worldToFullCanvas(playerX, playerZ);
      ctx.moveTo(sx, sy);
      for (let z = zMin; z <= zMax; z += 14) {
        const tz = playerZ <= pin.z ? z : zMax - (z - zMin);
        const [rx, ry] = this.worldToFullCanvas(getRoadCenterX(tz), tz);
        ctx.lineTo(rx, ry);
      }
      const [px, py] = this.worldToFullCanvas(pin.x, pin.z);
      ctx.lineTo(px, py);
      ctx.strokeStyle = '#247ba0';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Draw all 6 clickable destination pins & crisp Thai labels
    for (const d of MAP_DESTINATIONS) {
      const [dx, dy] = this.worldToFullCanvas(d.x, d.z);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(dx, dy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#1b1e22';
      ctx.font = '600 11.5px "IBM Plex Sans Thai", sans-serif';
      const labelLeft = dx > w * 0.6;
      ctx.textAlign = labelLeft ? 'right' : 'left';
      ctx.fillText(d.shortName, dx + (labelLeft ? -10 : 10), dy + 4);
    }
    ctx.textAlign = 'left';

    // Draw Custom Pin ring
    if (pin) {
      const [px, py] = this.worldToFullCanvas(pin.x, pin.z);
      ctx.strokeStyle = '#c85a32';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Player live blue-green dot
    const [ux, uy] = this.worldToFullCanvas(playerX, playerZ);
    ctx.fillStyle = '#1e563b';
    ctx.beginPath();
    ctx.arc(ux, uy, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}
