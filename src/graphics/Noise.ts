/**
 * Fast Deterministic 2D Value Noise, Multi-Octave FBM, and Ridged Multifractal Noise
 * for procedural terrain displacement, cliff rock sculpting, and coastal dunes across the map.
 */
function hash2(ix: number, iz: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function noise2D(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fz = fade(z - iz);

  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);

  const ab = a + (b - a) * fx;
  const cd = c + (d - c) * fx;
  return (ab + (cd - ab) * fz) * 2 - 1; // [-1, 1]
}

export function fbm2D(x: number, z: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += noise2D(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return value / norm;
}

export function ridgedNoise2D(x: number, z: number, octaves = 3): number {
  let value = 0;
  let amp = 0.55;
  let freq = 1.0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1.0 - Math.abs(noise2D(x * freq, z * freq));
    value += n * n * amp;
    norm += amp;
    amp *= 0.48;
    freq *= 2.1;
  }
  return value / norm; // [0, 1] sharp mountain ridgelines
}

/**
 * Applies smooth 3D FBM noise displacement to a rock/boulder sphere/icosahedron geometry
 * so every boulder & cliff outcrop looks organically sculpted instead of primitive!
 */
export function displaceRockGeometry(
  geo: import('three').BufferGeometry,
  seed: number,
  amplitude = 0.28,
  flattenBottom = true
): import('three').BufferGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm2D(x * 1.45 + seed, z * 1.45 + y * 0.9 - seed, 3);
    const r = ridgedNoise2D(x * 2.1 - seed, y * 1.8 + z * 1.5, 2);
    const scale = 1.0 + n * amplitude + (r - 0.5) * amplitude * 0.55;
    let ny = y * scale;
    if (flattenBottom && ny < -0.25) ny = -0.25 + (ny + 0.25) * 0.2;
    pos.setXYZ(i, x * scale, ny, z * scale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}
