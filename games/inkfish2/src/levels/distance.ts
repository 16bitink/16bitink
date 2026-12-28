/**
 * True distance to the rock you can see. The formulas that shape a level give the right outline, but where two of them meet
 * they report far too little room, and that feels like an invisible wall. So the outline is traced once, and distances are measured to it.
 */
type Shape = (x: number, y: number) => number;
export interface Box { readonly left: number; readonly right: number; readonly bottom: number; readonly top: number }

const CELL = 0.25;
const FAR = 1e6;
/** Nearer to rock than this, the averaged distance is the smoother one. */
const CLOSE = 0.15;

/** Loose bits of rock smaller than this, in square units, are left over by the noise that roughens the edges. */
const CRUMB = 0.6;

/** Turns crumbs of rock on a grid `W` wide into water, so nobody sees or bumps into a stone chip that hangs in the sea. */
export function dropCrumbs(raw: Float32Array, W: number, cell: number): Float32Array {
  const out = raw.slice();
  const seen = new Uint8Array(raw.length);
  const most = CRUMB / cell ** 2;
  for (let start = 0; start < raw.length; start++) {
    if (seen[start] || raw[start]! >= 0) continue;
    seen[start] = 1;
    const bit = [start];
    for (let n = 0; n < bit.length; n++) {
      const k = bit[n]!;
      const i = k % W;
      for (const m of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (m < 0 || m >= raw.length || seen[m] || raw[m]! >= 0) continue;
        seen[m] = 1;
        bit.push(m);
      }
    }
    if (bit.length < most) for (const k of bit) out[k] = -raw[k]!;
  }
  return out;
}

/** Water within this of a new hole gets its distances measured again. Farther off they may stay too small, which nobody can feel. */
const AROUND = 4.5;

/** The measured rock as plain numbers, so it can be made in a worker and read on the page. */
export interface RockGrid {
  readonly box: Box;
  readonly dist: Float32Array;
  readonly nx: Float32Array;
  readonly ny: Float32Array;
}
export interface Rock {
  readonly at: Shape;
  readonly grid: RockGrid;
  /** Takes away all rock where `hole` is above 0. It must lie within `reach` of the middle. False when there was none. */
  carve(hole: Shape, x: number, y: number, reach: number): boolean;
}
export const trueDistance = (shape: Shape, box: Box): Shape => distanceField(shape, box).at;

export function distanceField(shape: Shape, box: Box): Rock {
  const W = Math.ceil((box.right - box.left) / CELL) + 1;
  const H = Math.ceil((box.top - box.bottom) / CELL) + 1;
  const traced = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) traced[j * W + i] = shape(box.left + i * CELL, box.bottom + j * CELL);
  const raw = dropCrumbs(traced, W, CELL);
  const dist = new Float32Array(W * H);

  // The nearest point of the outline to each grid point, in cells. It starts at the crossings and spreads from neighbour to neighbour.
  const nx = new Float32Array(W * H).fill(FAR);
  const ny = new Float32Array(W * H).fill(FAR);
  const offer = (k: number, i: number, j: number, x: number, y: number): void => {
    if ((x - i) ** 2 + (y - j) ** 2 >= (nx[k]! - i) ** 2 + (ny[k]! - j) ** 2) return;
    nx[k] = x;
    ny[k] = y;
  };
  const crossing = (k: number, m: number, i: number, j: number, di: number, dj: number): void => {
    const a = raw[k]!;
    const b = raw[m]!;
    if (a < 0 === b < 0) return;
    const t = a / (a - b);
    offer(k, i, j, i + di * t, j + dj * t);
    offer(m, i + di, j + dj, i + di * t, j + dj * t);
  };
  /** Measures the cells from i0 to i1 and j0 to j1. */
  function measure(i0: number, i1: number, j0: number, j1: number): void {
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * W + i;
        if (i < i1) crossing(k, k + 1, i, j, 1, 0);
        if (j < j1) crossing(k, k + W, i, j, 0, 1);
      }
    }
    const ask = (k: number, i: number, j: number, di: number, dj: number): void => {
      if (i + di < i0 || i + di > i1 || j + dj < j0 || j + dj > j1) return;
      const m = k + dj * W + di;
      if (nx[m]! < FAR) offer(k, i, j, nx[m]!, ny[m]!);
    };
    // Two sweeps there and back reach every point; the second pair settles the last corners.
    for (let pass = 0; pass < 4; pass++) {
      const s = pass % 2 ? -1 : 1;
      for (let b = 0; b <= j1 - j0; b++) {
        const j = s > 0 ? j0 + b : j1 - b;
        for (let i = i0; i <= i1; i++) {
          const k = j * W + i;
          ask(k, i, j, -1, 0);
          ask(k, i, j, 0, -s);
          ask(k, i, j, -1, -s);
          ask(k, i, j, 1, -s);
        }
        for (let i = i1; i >= i0; i--) ask(j * W + i, i, j, 1, 0);
      }
    }
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const k = j * W + i;
        dist[k] = Math.sign(raw[k]! || 1) * Math.min(FAR, Math.hypot(nx[k]! - i, ny[k]! - j)) * CELL;
      }
    }
  }
  measure(0, W - 1, 0, H - 1);

  /** The bit of rock at `start`, or nothing when it is more than a crumb. */
  function crumbAt(start: number): readonly number[] | undefined {
    const bit = [start];
    for (let n = 0; n < bit.length; n++) {
      const k = bit[n]!;
      if (bit.length * CELL ** 2 >= CRUMB) return undefined;
      const i = k % W;
      for (const m of [i ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) if (m >= 0 && m < raw.length && raw[m]! < 0 && !bit.includes(m)) bit.push(m);
    }
    return bit;
  }

  function carve(hole: Shape, x: number, y: number, reach: number): boolean {
    const [ci, cj] = [(x - box.left) / CELL, (y - box.bottom) / CELL];
    const span = (r: number): [number, number, number, number] => {
      const c = r / CELL;
      return [Math.max(0, Math.floor(ci - c)), Math.min(W - 1, Math.ceil(ci + c)), Math.max(0, Math.floor(cj - c)), Math.min(H - 1, Math.ceil(cj + c))];
    };
    // One unit more than the hole: what is left at its edge may be a crumb.
    const [a0, a1, b0, b1] = span(reach + 1);
    let gone = false;
    for (let j = b0; j <= b1; j++) {
      for (let i = a0; i <= a1; i++) {
        const k = j * W + i;
        const open = hole(box.left + i * CELL, box.bottom + j * CELL);
        if (open <= raw[k]!) continue;
        gone ||= raw[k]! < 0 && open >= 0;
        raw[k] = open;
      }
    }
    if (!gone) return false;
    for (let j = b0; j <= b1; j++) {
      for (let i = a0; i <= a1; i++) if (raw[j * W + i]! < 0) for (const k of crumbAt(j * W + i) ?? []) raw[k] = -raw[k]!;
    }
    /** Whether the outline still runs through a point found earlier. */
    const stands = (px: number, py: number): boolean => {
      if (px >= FAR || Math.hypot(px - ci, py - cj) * CELL < reach + 1.5) return false;
      const [i, j] = [Math.floor(px), Math.floor(py)];
      const [k, m] = [j * W + i, Math.min(H - 1, Math.ceil(py)) * W + Math.min(W - 1, Math.ceil(px))];
      return raw[k]! < 0 !== raw[m]! < 0;
    };
    const [i0, i1, j0, j1] = span(reach + AROUND);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!stands(nx[j * W + i]!, ny[j * W + i]!)) nx[j * W + i] = ny[j * W + i] = FAR;
    measure(i0, i1, j0, j1);
    return true;
  }

  const grid: RockGrid = { box, dist, nx, ny };
  return { at: readRock(grid), grid, carve };
}

/** Distance to the rock anywhere in a measured box. */
export function readRock({ box, dist, nx, ny }: RockGrid): Shape {
  const W = Math.ceil((box.right - box.left) / CELL) + 1;
  const H = Math.ceil((box.top - box.bottom) / CELL) + 1;
  return (x, y) => {
    const u = Math.max(0, Math.min(W - 1.001, (x - box.left) / CELL));
    const v = Math.max(0, Math.min(H - 1.001, (y - box.bottom) / CELL));
    const i = Math.floor(u);
    const j = Math.floor(v);
    const k = j * W + i;
    const a = u - i;
    const b = v - j;
    const even = (dist[k]! * (1 - a) + dist[k + 1]! * a) * (1 - b) + (dist[k + W]! * (1 - a) + dist[k + W + 1]! * a) * b;
    if (even < CLOSE) return even;
    // In the middle of a narrow way the average comes out too small, so measure straight to the outline there.
    let best = FAR;
    for (const c of [k, k + 1, k + W, k + W + 1]) best = Math.min(best, Math.hypot(nx[c]! - u, ny[c]! - v));
    return even + (best * CELL - even) * Math.min(1, (even - CLOSE) / CLOSE);
  };
}
