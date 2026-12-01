import { apply, invert, mul, type Mat, type Pt, type Solved } from './skeleton';

/**
 * Skinned meshes (pure math, no canvas): a textured image cut into a grid of triangles, each vertex weighted to one
 * or two bones, posed by linear blend skinning (v' = sum of w_i * skin_i * bind_i^-1 * v). See README.md.
 */

export interface Mesh {
  /** Vertices in the mesh's bind space (x, y pairs). */
  readonly positions: Float32Array;
  /** Texture coordinates 0..1 (u, v pairs). */
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
  /** The bones this mesh follows; `joints` index into this list. */
  readonly bones: readonly string[];
  /** Two bones per vertex and their weights (summing to 1). */
  readonly joints: Uint8Array;
  readonly weights: Float32Array;
  /** Each bone's frame in bind space (where the mesh lay when it was weighted). */
  readonly bind: readonly Mat[];
  /** Optional per-vertex fade group 0..1: the renderer multiplies alpha by mix(1, fadeAlpha, fade). */
  readonly fade?: Float32Array;
}

export interface GridSpec {
  /** Texture size (px). */
  readonly width: number;
  readonly height: number;
  readonly cols: number;
  readonly rows: number;
  /** Where a texture pixel lies in bind space. */
  readonly place: (x: number, y: number) => Pt;
  /** A cell is kept when this says some of it is drawn (texture px box); default: every cell. */
  readonly keep?: (x0: number, y0: number, x1: number, y1: number) => boolean;
}

export interface Grid {
  readonly positions: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
}

/**
 * A grid over the texture, two triangles a kept cell, in column order (left to right), so when the mesh folds over
 * itself the parts further along the texture's x are drawn on top. Unused vertices are dropped.
 */
export function gridMesh(g: GridSpec): Grid {
  const { cols, rows } = g;
  const id = (c: number, r: number): number => c * (rows + 1) + r;
  const used = new Map<number, number>();
  const tris: number[] = [];
  const use = (v: number): number => {
    let i = used.get(v);
    if (i === undefined) {
      i = used.size;
      used.set(v, i);
    }
    return i;
  };
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const x0 = (c / cols) * g.width;
      const x1 = ((c + 1) / cols) * g.width;
      const y0 = (r / rows) * g.height;
      const y1 = ((r + 1) / rows) * g.height;
      if (g.keep && !g.keep(x0, y0, x1, y1)) continue;
      const [a, b, cc, d] = [use(id(c, r)), use(id(c + 1, r)), use(id(c + 1, r + 1)), use(id(c, r + 1))];
      tris.push(a, b, cc, a, cc, d);
    }
  }
  if (used.size > 65535) throw new Error('rig: mesh too big for 16-bit indices');
  const positions = new Float32Array(used.size * 2);
  const uvs = new Float32Array(used.size * 2);
  for (const [v, i] of used) {
    const c = Math.floor(v / (rows + 1));
    const r = v % (rows + 1);
    const x = (c / cols) * g.width;
    const y = (r / rows) * g.height;
    const p = g.place(x, y);
    positions[i * 2] = p.x;
    positions[i * 2 + 1] = p.y;
    uvs[i * 2] = c / cols;
    uvs[i * 2 + 1] = r / rows;
  }
  return { positions, uvs, indices: Uint16Array.from(tris) };
}

// ------------------------------------------------------------------ weights

/** A bone as a segment in bind space, for automatic weights. */
export interface WeightBone {
  readonly name: string;
  readonly a: Pt;
  readonly b: Pt;
  /** Reach of its influence (px): weight falls off as 1 / (1 + (d / radius)^power). */
  readonly radius: number;
  /** Its parent in this list (by name), if they share a joint at this bone's `a`: the blend across it is smoothed. */
  readonly parent?: string;
}

export interface WeightOptions {
  readonly power?: number;
  /** Half-width (px) of the smooth blend across a shared joint. */
  readonly blend?: number;
}

export function segmentDistance(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy || 1e-9;
  const u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + dx * u), p.y - (a.y + dy * u));
}

export const smoothstep = (e0: number, e1: number, x: number): number => {
  const u = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return u * u * (3 - 2 * u);
};

/**
 * Automatic weights: each vertex follows the two bones nearest it (distance to the bone segments, scaled by each
 * bone's radius), normalised. Where the two are parent and child meeting at a joint, their split is replaced by a
 * smooth step across the joint (along the child's direction, `blend` px each side), so a limb bends evenly.
 */
export function autoWeights(positions: Float32Array, bones: readonly WeightBone[], opts: WeightOptions = {}): { joints: Uint8Array; weights: Float32Array } {
  const power = opts.power ?? 4;
  const blend = opts.blend ?? 40;
  const n = positions.length / 2;
  const joints = new Uint8Array(n * 2);
  const weights = new Float32Array(n * 2);
  const idx = new Map(bones.map((b, i) => [b.name, i]));
  for (let v = 0; v < n; v++) {
    const p = { x: positions[v * 2]!, y: positions[v * 2 + 1]! };
    const raw = bones.map((b, i) => ({ i, w: 1 / (1 + (segmentDistance(p, b.a, b.b) / b.radius) ** power) }));
    raw.sort((x, y) => y.w - x.w);
    const first = raw[0]!;
    const second = raw[1] ?? { i: first.i, w: 0 };
    let w0 = first.w / (first.w + second.w || 1);
    const [b0, b1] = [bones[first.i]!, bones[second.i]!];
    const child = b0.parent === b1.name ? b0 : b1.parent === b0.name ? b1 : null;
    if (child && idx.has(child.name)) {
      const len = Math.hypot(child.b.x - child.a.x, child.b.y - child.a.y) || 1;
      const s = ((p.x - child.a.x) * (child.b.x - child.a.x) + (p.y - child.a.y) * (child.b.y - child.a.y)) / len;
      const toChild = smoothstep(-blend, blend, s);
      w0 = child === b0 ? toChild : 1 - toChild;
    }
    joints[v * 2] = first.i;
    joints[v * 2 + 1] = second.i;
    weights[v * 2] = w0;
    weights[v * 2 + 1] = 1 - w0;
  }
  return { joints, weights };
}

// ------------------------------------------------------------------ skinning

/** Each mesh bone's skinning matrix for a solved pose: its skin frame times the inverse of its bind frame. */
export function skinMatrices(mesh: Mesh, solved: Solved): Mat[] {
  return mesh.bones.map((name, i) => mul(solved.by(name).skin, invert(mesh.bind[i]!)));
}

/** The posed vertices (linear blend skinning), optionally carried through one more transform (to the screen). */
export function skinPositions(mesh: Mesh, mats: readonly Mat[], view?: Mat): Float32Array {
  const n = mesh.positions.length / 2;
  const out = new Float32Array(n * 2);
  for (let v = 0; v < n; v++) {
    const p = { x: mesh.positions[v * 2]!, y: mesh.positions[v * 2 + 1]! };
    let x = 0;
    let y = 0;
    for (let k = 0; k < 2; k++) {
      const w = mesh.weights[v * 2 + k]!;
      if (w === 0) continue;
      const q = apply(mats[mesh.joints[v * 2 + k]!]!, p);
      x += w * q.x;
      y += w * q.y;
    }
    const s = view ? apply(view, { x, y }) : { x, y };
    out[v * 2] = s.x;
    out[v * 2 + 1] = s.y;
  }
  return out;
}
