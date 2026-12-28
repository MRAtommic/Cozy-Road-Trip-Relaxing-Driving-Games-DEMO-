import * as THREE from 'three';
import { fbm2D, ridgedNoise2D } from '../graphics/Noise';

/**
 * Shared deterministic mathematical spine for our 1.75 km continuous 4-Zone Road Trip Highway!
 * - Zone 1 (City & Starter Home): Z in [-90, 220], straight X = 0, flat Y = 0
 * - Zone 2 (Highway & Rest Stop / Gas Station): Z in [220, 580], gentle east sweep to X = +28, flat Y = 0..1
 * - Zone 3 (Pine Mountain Pass): Z in [580, 1160], scenic S-curves, climbs smoothly to Y = +24m ridge
 * - Zone 4 (Coastal Beach Highway): Z in [1160, 1720], sweeps east along turquoise ocean shoreline, Y = +1.4m
 */

export const WORLD_Z_MIN = -85;
export const WORLD_Z_MAX = 1720;
export const ROAD_HALF_WIDTH = 5.6;

export interface ZoneInfo {
  id: 'home' | 'city' | 'rest_stop' | 'mountain' | 'coast';
  name: string;
  sub: string;
}

export function getRoadCenterX(z: number): number {
  if (z <= 220) return 0;
  if (z <= 580) {
    const t = THREE.MathUtils.smoothstep(z, 220, 580);
    return t * 28;
  }
  if (z <= 1160) {
    const t = (z - 580) / 580; // 0..1 across mountain pass
    const base = THREE.MathUtils.lerp(28, 12, t);
    // Dramatic scenic mountain S-curves
    const sCurve = Math.sin(t * Math.PI * 2.0) * 62 * Math.sin(t * Math.PI);
    return base + sCurve;
  }
  const t = THREE.MathUtils.clamp((z - 1160) / 560, 0, 1);
  return 12 + Math.sin(t * Math.PI * 1.1) * 34;
}

export function getRoadElevation(z: number): number {
  if (z <= 520) return 0;
  if (z <= 1180) {
    // Smooth bell climb up to Pine Mountain Overlook (+24m peak around Z = 860)
    const t = (z - 520) / 660; // 0..1
    const bell = Math.pow(Math.sin(t * Math.PI), 1.45);
    return bell * 24.0;
  }
  // Gentle coastal roadway just above sea level (+1.3m)
  const t = THREE.MathUtils.smoothstep(z, 1180, 1280);
  return t * 1.3;
}

export function getRoadTangent(z: number): THREE.Vector3 {
  const dz = 1.5;
  const x0 = getRoadCenterX(z - dz);
  const y0 = getRoadElevation(z - dz);
  const x1 = getRoadCenterX(z + dz);
  const y1 = getRoadElevation(z + dz);
  return new THREE.Vector3(x1 - x0, y1 - y0, dz * 2).normalize();
}

export function getRoadSlopePitch(z: number): number {
  const dz = 1.5;
  const dy = getRoadElevation(z + dz) - getRoadElevation(z - dz);
  return Math.atan2(dy, dz * 2);
}

/**
 * Computes realistic continuous ground height at any world (x, z),
 * blending seamlessly from the flattened road corridor & pull-outs into natural mountain hills or sandy beach!
 */
export function getTerrainHeight(x: number, z: number): number {
  const roadX = getRoadCenterX(z);
  const roadY = getRoadElevation(z);
  const distFromRoad = Math.abs(x - roadX);

  // Keep Zone 1 (City + Starter Home) completely flat & clean
  if (z < 240) {
    // Distant hills only far outside town (> 95m)
    if (distFromRoad < 95) return 0;
    const f = THREE.MathUtils.smoothstep(distFromRoad, 95, 220);
    return f * (8 + Math.sin(x * 0.02) * 5 + Math.cos(z * 0.02) * 4);
  }

  // Zone 2 Rest Stop / Gas Station flat pad around Z in [385, 475], X on right/east of road
  const inRestStopPad = z >= 380 && z <= 480 && x >= roadX - 16 && x <= roadX + 46;
  if (inRestStopPad) return roadY;

  // Thai Temple Courtyard flat pad (วัดผาสนธรรมาราม) around Z in [520, 592], east of road
  const inTemplePad = z >= 520 && z <= 592 && x >= roadX - 12 && x <= roadX + 52;
  if (inTemplePad) return roadY;

  // Zone 3 Mountain Overlook Pull-out pad around Z in [835, 895], X on west/left of road
  const inOverlookPad = z >= 830 && z <= 900 && x >= roadX - 30 && x <= roadX + 12;
  if (inOverlookPad) return roadY;

  // Zone 4 Coastal Lighthouse Pull-out pad around Z in [1510, 1600]
  const inLighthousePad = z >= 1505 && z <= 1605 && x >= roadX - 18 && x <= roadX + 36;
  if (inLighthousePad) return roadY;

  // Flatten strictly along road corridor (width ±9.5m)
  if (distFromRoad <= 9.5) {
    return roadY;
  }

  const blend = THREE.MathUtils.smoothstep(distFromRoad, 9.5, 42);

  // Zone 4 Coastline: East side (x > roadX) slopes gracefully down into sandy beach & ocean (y = -2.2)!
  if (z > 1160) {
    const coastFactor = THREE.MathUtils.smoothstep(z, 1160, 1260);
    if (x > roadX) {
      // Beach slope down toward ocean sea level (y = -0.35 water surface)
      const beachSlope = THREE.MathUtils.smoothstep(x - roadX, 9.5, 36);
      const seaFloor = THREE.MathUtils.lerp(roadY, -2.4, beachSlope);
      const hillFallback =
        roadY +
        blend *
          (6 +
            Math.sin(x * 0.025 + 1.1) * 6 +
            Math.cos(z * 0.022) * 5);
      return THREE.MathUtils.lerp(hillFallback, seaFloor, coastFactor);
    } else {
      // Coastal cliff hills rising on the West (inland) side
      const cliffRise =
        THREE.MathUtils.smoothstep(distFromRoad, 9.5, 80) *
        (22 + Math.sin(z * 0.018) * 9 + Math.cos(x * 0.03) * 6);
      return roadY + cliffRise;
    }
  }

  // Zone 2 & 3 Rolling Valley & Pine Mountain Hills with Domain-Warped FBM + Ridged Noise Displacement!
  const mountainEnv = THREE.MathUtils.smoothstep(z, 460, 740);
  const warpX = fbm2D(x * 0.006 + 1.4, z * 0.006 - 2.3, 2) * 32.0;
  const warpZ = fbm2D(x * 0.006 - 4.1, z * 0.006 + 1.9, 2) * 32.0;
  const fbm = fbm2D((x + warpX) * 0.011 + 3.2, (z + warpZ) * 0.011 - 1.7, 4);
  const ridge = ridgedNoise2D((x + warpX * 0.7) * 0.0085 - 2.1, (z + warpZ * 0.7) * 0.009 + 4.3, 3);
  const hillAmp = THREE.MathUtils.lerp(12, 58, mountainEnv);
  // Higher ridges on outer sides of the mountain pass
  const sideRise = THREE.MathUtils.smoothstep(distFromRoad, 14, 120) * (11 + mountainEnv * 36);
  const detail = fbm * hillAmp * 0.52 + (ridge - 0.34) * hillAmp * 0.48;
  const naturalH = roadY + blend * (sideRise + detail);

  return Math.max(-1.0, naturalH);
}

export function getZoneAt(x: number, z: number): ZoneInfo {
  if (z < 22 && x > 6.5 && z > -14) {
    return { id: 'home', name: 'บ้านพักชานเมือง', sub: 'เตรียมสัมภาระและออกเดินทาง' };
  }
  if (z < 215) {
    return { id: 'city', name: 'ย่านชานเมือง · ถนนสายหลัก', sub: 'มินิมาร์ท · ร้านกาแฟ · อู่แต่งรถ' };
  }
  if (z < 570) {
    return { id: 'rest_stop', name: 'ทางหลวง 104 · จุดพักรถ', sub: 'ปั๊มน้ำมันและจุดแวะพักก่อนขึ้นเขา' };
  }
  if (z < 1170) {
    return { id: 'mountain', name: 'ทางขึ้นภูเขาป่าสน', sub: 'ทางโค้งไต่ระดับ · จุดชมวิวผาสน' };
  }
  return { id: 'coast', name: 'ถนนเลียบชายทะเล · หาดทางไกล', sub: 'ลมทะเล · ประภาคารปลายแหลม' };
}
