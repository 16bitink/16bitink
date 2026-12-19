// Core helpers: seeded rng, value noise, worley cells, signed distance primitives, colour maths.
// Everything here is pure; the monster is described in "units" (ground at y = 0, up is -y, facing +x).

export function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2(ix, iy, seed) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const fade = (t) => t * t * (3 - 2 * t);

/** Smooth value noise in [0, 1]. */
export function noise(x, y, seed = 1) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

export function fbm(x, y, seed = 1, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(x, y, seed + o * 17);
    norm += amp;
    x *= 2.03;
    y *= 2.03;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Distance to the nearest jittered cell point (worley), plus that point's random id. */
export function worley(x, y, seed = 1, jitter = 0.8) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let best = 9;
  let id = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const cx = ix + i + 0.5 + (hash2(ix + i, iy + j, seed) - 0.5) * jitter;
      const cy = iy + j + 0.5 + (hash2(ix + i, iy + j, seed + 7) - 0.5) * jitter;
      const d = Math.hypot(x - cx, y - cy);
      if (d < best) {
        best = d;
        id = hash2(ix + i, iy + j, seed + 13);
      }
    }
  }
  return { d: best, id };
}

export const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (e0, e1, v) => {
  const t = clamp((v - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

/** Picks a stage value from a 4-entry table, or interpolates a fractional stage. */
export function byStage(table, stage) {
  const i = Math.floor(stage);
  const f = stage - i;
  if (i >= table.length - 1) return table[table.length - 1];
  return lerp(table[i], table[i + 1], f);
}

// ---------- signed distance primitives (units) ----------

/** Ellipse distance (iq's approximation), optional rotation in radians. */
export function sdEllipse(px, py, cx, cy, rx, ry, rot = 0) {
  let x = px - cx;
  let y = py - cy;
  if (rot) {
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    const tx = c * x + s * y;
    y = -s * x + c * y;
    x = tx;
  }
  const k0 = Math.hypot(x / rx, y / ry);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry));
  return k1 === 0 ? -Math.min(rx, ry) : (k0 * (k0 - 1)) / k1;
}

/** Tapered capsule from (ax, ay) radius ra to (bx, by) radius rb. */
export function sdCone(px, py, ax, ay, bx, by, ra, rb) {
  const dx = bx - ax;
  const dy = by - ay;
  const h = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / h;
  const uy = dy / h;
  const x = Math.abs((px - ax) * uy - (py - ay) * ux);
  const y = (px - ax) * ux + (py - ay) * uy;
  const b = clamp((ra - rb) / h, -0.999, 0.999);
  const a = Math.sqrt(1 - b * b);
  const k = -b * x + a * y;
  if (k < 0) return Math.hypot(x, y) - ra;
  if (k > a * h) return Math.hypot(x, y - h) - rb;
  return a * x + b * y - ra;
}

/** Polynomial smooth minimum: soft union with blend radius k. */
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Soft union of a list of distances. */
export function sminAll(ds, k) {
  let d = ds[0];
  for (let i = 1; i < ds.length; i++) d = smin(d, ds[i], k);
  return d;
}

/** Soft subtraction: a minus b. */
export function ssub(a, b, k) {
  const h = clamp(0.5 - (0.5 * (a + b)) / k);
  return lerp(a, -b, h) + k * h * (1 - h);
}

/** A tube along a sampled centreline: [{x, y, r}], soft-unioned. Returns {d, t} (t = 0..1 along). */
export function sdTube(px, py, pts, k = 0) {
  let best = 1e9;
  let bestT = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const d = sdCone(px, py, a.x, a.y, b.x, b.y, a.r, b.r);
    if (d < best) bestT = (i - 0.5) / (pts.length - 1);
    best = k > 0 && i > 1 ? smin(best, d, k) : Math.min(best, d);
  }
  return { d: best, t: bestT };
}

/** Samples a cubic bezier into n+1 points. */
export function bezier(p0, p1, p2, p3, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    };
  });
}

// ---------- colour ----------

export function hex(c) {
  const v = parseInt(c.slice(1), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}

export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const rgba = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;
/** A darker, cooler shade of a colour (watercolour shadows go blue-violet, not grey). */
export const shadeOf = (c, k = 0.55) => [c[0] * k + 18 * (1 - k), c[1] * k + 16 * (1 - k), c[2] * k + 40 * (1 - k)];
