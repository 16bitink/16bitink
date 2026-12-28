/** The shape of the rock you see, as plain numbers: no graphics here, so a worker can make it. */
import { dropCrumbs, type Box } from '../levels/distance';

export const CELL = 0.4;
/** Cells to a chunk, so rock off the screen is never drawn. */
export const CHUNK = 40;
const WALL_STEPS = 4;
type Vec = [number, number, number];
type Corner = [x: number, y: number, d: number];
type Shade = (x: number, y: number) => number;

const wobble = (x: number, y: number, z: number): number =>
  Math.sin(x * 1.7 + z * 1.3) * Math.cos(y * 1.9 - z * 0.9) + 0.5 * Math.sin(x * 3.7 - y * 3.1 + z * 2.3);

export interface Layer {
  readonly f: Shade;
  readonly front: number;
  readonly back: number;
  /** How dark the face gets far inside the rock. */
  readonly deepest: number;
  readonly skip?: (x: number, y: number) => boolean;
}
/** The triangles of one chunk of rock. */
export interface RockArrays { readonly pos: Float32Array; readonly nor: Float32Array; readonly col: Float32Array }

/** Collects them. */
class Chunk {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly col: number[] = [];
  constructor(private readonly layer: Layer) {}

  private put(p: Vec, n: Vec, c: number): void {
    this.pos.push(...p);
    this.nor.push(...n);
    this.col.push(c, c, c);
  }
  /** A corner of the front face: a little rounded and bumpy, darker deeper into the rock. */
  face([x, y, d]: Corner): void {
    const { front, deepest } = this.layer;
    const w = wobble(x, y, 0);
    const a = ((wobble(x + 0.3, y, 0) - w) / 0.3) * 0.22;
    const b = ((wobble(x, y + 0.3, 0) - w) / 0.3) * 0.22;
    const l = Math.hypot(a, b, 1);
    const z = front + Math.min(0.5, Math.max(0, -d) * 0.35) * (0.6 + 0.4 * w);
    this.put([x, y, z], [-a / l, -b / l, 1 / l], deepest + (1 - deepest) * Math.exp(Math.min(0, d) * 0.75));
  }
  private slope(x: number, y: number): [number, number] {
    const { f } = this.layer;
    const gx = f(x + 0.25, y) - f(x - 0.25, y);
    const gy = f(x, y + 0.25) - f(x, y - 0.25);
    const l = Math.hypot(gx, gy) || 1;
    return [gx / l, gy / l];
  }
  /** A wall from the outline back into the picture, dented a little into the rock. */
  wall(p: Corner, q: Corner): void {
    const { front, back } = this.layer;
    const edge = ([x, y]: Corner): [Vec, Vec][] => {
      const [gx, gy] = this.slope(x, y);
      return Array.from({ length: WALL_STEPS + 1 }, (_, s) => {
        const z = front + ((back - front) * s) / WALL_STEPS;
        const dent = s ? 0.22 + 0.2 * wobble(x, y, z) : 0;
        return [[x - gx * dent, y - gy * dent, z], [gx * 0.95 + 0.25 * wobble(y, z, x), gy * 0.95 + 0.25 * wobble(z, x, y), 0.25]];
      });
    };
    const ring = [edge(p), edge(q)] as const;
    for (let s = 0; s < WALL_STEPS; s++) {
      for (const [r, t] of [[0, s], [0, s + 1], [1, s], [1, s], [0, s + 1], [1, s + 1]] as const) this.put(...ring[r][t]!, 1);
    }
  }
  arrays(): RockArrays | undefined {
    if (!this.pos.length) return undefined;
    return { pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col) };
  }
}

/** Marching squares on one cell: the filled part of the face, and the wall where water meets rock. */
function cell(chunk: Chunk, c: readonly [Corner, Corner, Corner, Corner]): void {
  const poly: Corner[] = [];
  const cut: { at: Corner; leaving: boolean }[] = [];
  c.forEach((a, e) => {
    const b = c[(e + 1) % 4]!;
    if (a[2] < 0) poly.push(a);
    if (a[2] < 0 === b[2] < 0) return;
    const t = a[2] / (a[2] - b[2]);
    const at: Corner = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0];
    poly.push(at);
    cut.push({ at, leaving: a[2] < 0 });
  });
  for (let e = 2; e < poly.length; e++) [poly[0]!, poly[e - 1]!, poly[e]!].forEach((q) => chunk.face(q));
  for (let e = 0; e + 1 < cut.length; e += 2) {
    const [p, q] = cut[e]!.leaving ? [cut[e]!, cut[e + 1]!] : [cut[e + 1]!, cut[e]!];
    chunk.wall(p.at, q.at);
  }
}

export interface RockTrace {
  readonly nx: number;
  readonly ny: number;
  /** The triangles of the chunk whose first cell this is. */
  build(cx: number, cy: number): RockArrays | undefined;
  /** Looks again at the corners between these, after a hole was made. */
  again(i0: number, i1: number, j0: number, j1: number): void;
}
export function traceRock(world: Box, layer: Layer): RockTrace {
  const nx = Math.ceil((world.right - world.left) / CELL);
  const ny = Math.ceil((world.top - world.bottom) / CELL);
  const X = (i: number): number => world.left + i * CELL;
  const Y = (j: number): number => world.bottom + j * CELL;
  const traced = new Float32Array((nx + 1) * (ny + 1));
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) traced[j * (nx + 1) + i] = layer.f(X(i), Y(j));
  const d = dropCrumbs(traced, nx + 1, CELL);
  const corner = (i: number, j: number): Corner => [X(i), Y(j), d[j * (nx + 1) + i]!];
  return {
    nx, ny,
    build(cx, cy) {
      const chunk = new Chunk(layer);
      for (let j = cy; j < Math.min(ny, cy + CHUNK); j++) {
        for (let i = cx; i < Math.min(nx, cx + CHUNK); i++) {
          const c = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)] as const;
          if (c.every((q) => q[2] >= 0) || layer.skip?.(X(i), Y(j))) continue;
          cell(chunk, c);
        }
      }
      return chunk.arrays();
    },
    again(i0, i1, j0, j1) {
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) d[j * (nx + 1) + i] = layer.f(X(i), Y(j));
    },
  };
}

const FRONT = 1.25;
const BACK = -5;
/** The rock you swim between, and the wall far behind the caves. */
export const frontLayer = (solid: Shade): Layer => ({ f: solid, front: FRONT, back: BACK, deepest: 0.12 });
export const backLayer = (solid: Shade, uncut: Shade, whole: boolean): Layer =>
  ({ f: uncut, front: BACK, back: BACK - 5, deepest: 0.8, ...(whole ? {} : { skip: (x: number, y: number) => solid(x, y) < -1.4 }) });
