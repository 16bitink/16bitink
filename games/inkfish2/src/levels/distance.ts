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

export function trueDistance(shape: Shape, box: Box): Shape {
  const W = Math.ceil((box.right - box.left) / CELL) + 1;
  const H = Math.ceil((box.top - box.bottom) / CELL) + 1;
  const raw = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) raw[j * W + i] = shape(box.left + i * CELL, box.bottom + j * CELL);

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
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (i + 1 < W) crossing(k, k + 1, i, j, 1, 0);
      if (j + 1 < H) crossing(k, k + W, i, j, 0, 1);
    }
  }
  const ask = (k: number, i: number, j: number, di: number, dj: number): void => {
    if (i + di < 0 || i + di >= W || j + dj < 0 || j + dj >= H) return;
    const m = k + dj * W + di;
    if (nx[m]! < FAR) offer(k, i, j, nx[m]!, ny[m]!);
  };
  // Two sweeps there and back reach every point; the second pair settles the last corners.
  for (let pass = 0; pass < 4; pass++) {
    const s = pass % 2 ? -1 : 1;
    for (let b = 0; b < H; b++) {
      const j = s > 0 ? b : H - 1 - b;
      for (let i = 0; i < W; i++) for (const [di, dj] of [[-1, 0], [0, -s], [-1, -s], [1, -s]] as const) ask(j * W + i, i, j, di, dj);
      for (let i = W - 1; i >= 0; i--) ask(j * W + i, i, j, 1, 0);
    }
  }
  const dist = raw.map((v, k) => Math.sign(v || 1) * Math.min(FAR, Math.hypot(nx[k]! - (k % W), ny[k]! - Math.floor(k / W))) * CELL);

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
