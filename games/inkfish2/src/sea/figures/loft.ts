/** Round bodies for the characters of the story. A part is measured on the photo; the photo is then laid on it from the camera's own side, so it fits while it stands and is solid when it turns. No graphics here, only corners. */

/** A place on the photo in its pixels, y down, and how far it stands out to the side of the animal, in the same pixels. */
export type Spot = readonly [px: number, py: number, z: number];
/** One ring of a body: its middle, half its height, half its thickness, and half its height below the middle when that differs. */
export type Ring = readonly [px: number, py: number, z: number, up: number, side: number, down?: number];
/** How the photo was taken: `turn` is how far the animal faces the camera, in radians. */
export interface Shot {
  readonly turn: number;
  /** Where it stands: the middle of its foot. */
  readonly foot: readonly [px: number, py: number];
  /** So many pixels are one unit. */
  readonly high: number;
  /** The part of the sheet that was cut out, and how many copies of it the picture has, one below the other. */
  readonly box: readonly [left: number, top: number, wide: number, high: number];
  readonly layers: number;
  /** Not the same on both sides, so nothing is turned over. It may only sway a little. */
  readonly oneSided?: true;
}
export interface Corners { readonly at: number[]; readonly uv: number[]; readonly index: number[] }
type V3 = readonly [number, number, number];

const AROUND = 20;
const STEPS = 5;

const off = (shot: Shot, z: number): number => (shot.oneSided ? z : Math.abs(z));
/** From the photo to the animal: x forward, y up, z to its side. */
export function toBody(shot: Shot, [px, py, z]: Spot): V3 {
  return [((px - shot.foot[0]) + off(shot, z) * Math.sin(shot.turn)) / Math.cos(shot.turn) / shot.high, (shot.foot[1] - py) / shot.high, z / shot.high];
}
/** Where the photo shows a point of the animal. The far side wears the near side, turned over. */
export function toPhoto(shot: Shot, [x, y, z]: V3, layer: number): readonly [number, number] {
  const [left, top, wide, high] = shot.box;
  const px = (x * Math.cos(shot.turn) - off(shot, z) * Math.sin(shot.turn)) * shot.high + shot.foot[0];
  const py = shot.foot[1] - y * shot.high;
  const inside = (v: number): number => Math.max(0.004, Math.min(0.996, v));
  return [inside((px - left) / wide), 1 - (layer + inside((py - top) / high)) / shot.layers];
}
const curve = (a: number, b: number, c: number, d: number, t: number): number => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const unit = ([x, y, z]: V3): V3 => {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const turned = (index: readonly number[]): number[] => index.map((_, i) => index[i - (i % 3) + (2 - (i % 3))]!);
/** The far half of a pair: the same corners on the other side. */
export function mirrored({ at, uv, index }: Corners): Corners {
  return { at: at.map((v, i) => (i % 3 === 2 ? -v : v)), uv: [...uv], index: turned(index) };
}

/** A skin round a row of rings, closed at both ends. */
export function loft(shot: Shot, rings: readonly Ring[], layer: number, look: { /** Seen from within, like the mouth of a horn. */ readonly inside?: true; /** No lid at its end. */ readonly open?: true } = {}): Corners {
  const around = AROUND;
  const get = (i: number, k: number): number => {
    const r = rings[Math.max(0, Math.min(rings.length - 1, i))]!;
    return r[k] ?? r[3];
  };
  const row: { readonly at: V3; readonly up: number; readonly side: number; readonly down: number }[] = [];
  for (let i = 0; i < rings.length - 1; i++) {
    for (let s = 0; s < STEPS + (i === rings.length - 2 ? 1 : 0); s++) {
      const v = [0, 1, 2, 3, 4, 5].map((k) => curve(get(i - 1, k), get(i, k), get(i + 1, k), get(i + 2, k), s / STEPS));
      row.push({ at: toBody(shot, [v[0]!, v[1]!, v[2]!]), up: Math.max(0.3, v[3]!) / shot.high, side: Math.max(0.3, v[4]!) / shot.high, down: Math.max(0.3, v[5]!) / shot.high });
    }
  }
  const at: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const put = (p: V3): void => {
    at.push(...p);
    uv.push(...toPhoto(shot, p, layer));
  };
  row.forEach((r, i) => {
    const a = row[Math.max(0, i - 1)]!.at;
    const b = row[Math.min(row.length - 1, i + 1)]!.at;
    const along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const out = unit([-along[2] * along[0], -along[2] * along[1], 1 - along[2] * along[2]]);
    const up = cross(out, along);
    for (let k = 0; k < around; k++) {
      const angle = (k / around) * Math.PI * 2;
      const u = Math.cos(angle) * (Math.cos(angle) > 0 ? r.up : r.down);
      const s = Math.sin(angle) * r.side;
      put([r.at[0] + up[0] * u + out[0] * s, r.at[1] + up[1] * u + out[1] * s, r.at[2] + up[2] * u + out[2] * s]);
    }
  });
  for (let i = 0; i < row.length - 1; i++) {
    for (let k = 0; k < around; k++) {
      const [a, b] = [i * around + k, i * around + ((k + 1) % around)];
      index.push(a, b, a + around, b, b + around, a + around);
    }
  }
  const last = (row.length - 1) * around;
  put(row[0]!.at);
  put(row[row.length - 1]!.at);
  for (let k = 0; k < around; k++) {
    index.push(row.length * around, (k + 1) % around, k);
    if (!look.open) index.push(row.length * around + 1, last + k, last + ((k + 1) % around));
  }
  return { at, uv, index: look.inside ? turned(index) : index };
}

/** A shell with a winding groove: an outline on the photo, a peak from where it winds, and how thick it is. Both sides alike. */
export interface Coil { readonly peak: readonly [px: number, py: number]; readonly outline: readonly (readonly [px: number, py: number])[]; readonly thick: number; /** Turns from the edge to the peak, and how deep the groove is. */ readonly turns: number; readonly groove: number }
export function coil(shot: Shot, { peak, outline, thick, turns, groove }: Coil, layer: number): Corners {
  const ROUND = 56;
  const DEEP = 30;
  const polar = outline.map(([x, y]) => ({ angle: Math.atan2(y - peak[1], x - peak[0]), far: Math.hypot(x - peak[0], y - peak[1]) })).sort((a, b) => a.angle - b.angle);
  const edge = (angle: number): number => {
    const n = polar.length;
    const j = polar.findIndex((p) => p.angle > angle);
    const i = j < 0 ? n - 1 : j - 1;
    const p = (k: number): { angle: number; far: number } => ({ angle: polar[((k % n) + n) % n]!.angle + Math.floor(k / n) * Math.PI * 2, far: polar[((k % n) + n) % n]!.far });
    const [a, b] = [p(i), p(i + 1)];
    return curve(p(i - 1).far, a.far, b.far, p(i + 2).far, Math.max(0, Math.min(1, (angle - a.angle) / (b.angle - a.angle || 1))));
  };
  const at: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (const side of [1, -1]) {
    const first = at.length / 3;
    for (let i = 0; i <= DEEP; i++) {
      // Close rings near the edge, where it curves most.
      const out = Math.sin((i / DEEP) * Math.PI * 0.5);
      for (let k = 0; k < ROUND; k++) {
        const angle = (k / ROUND) * Math.PI * 2 - Math.PI;
        const dome = Math.sqrt(Math.max(0, 1 - out * out));
        const wind = turns * (1 - out) ** 0.6 + k / ROUND;
        const ridge = Math.abs(Math.sin(wind * Math.PI)) ** 0.6;
        const z = side * thick * dome * (1 - groove * (1 - ridge));
        const far = edge(angle) * out;
        const [px, py] = [peak[0] + Math.cos(angle) * far, peak[1] + Math.sin(angle) * far];
        // The photo's edge is the animal's own edge: its middle plane is not moved by the thickness.
        const p: V3 = [(px - shot.foot[0] + (thick * 0.5) * Math.sin(shot.turn) * dome) / Math.cos(shot.turn) / shot.high, (shot.foot[1] - py) / shot.high, z / shot.high];
        at.push(...p);
        const [left, top, wide, high] = shot.box;
        // Seen from the front the edge is broad, and the photo has little of it: it is drawn together a little, and never touches its own edge.
        const wear = (out * 0.6 + (i / DEEP) * 0.4) * 0.93;
        const [wx, wy] = [peak[0] + Math.cos(angle) * edge(angle) * wear, peak[1] + Math.sin(angle) * edge(angle) * wear];
        uv.push((wx - left) / wide, 1 - (layer + (wy - top) / high) / shot.layers);
      }
    }
    for (let i = 0; i < DEEP; i++) {
      for (let k = 0; k < ROUND; k++) {
        const [a, b] = [first + i * ROUND + k, first + i * ROUND + ((k + 1) % ROUND)];
        const [c, d] = [a + ROUND, b + ROUND];
        if (side > 0) index.push(a, b, c, b, d, c);
        else index.push(a, c, b, b, c, d);
      }
    }
  }
  return { at, uv, index };
}
