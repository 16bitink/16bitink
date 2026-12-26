import { add, cross, knots, mul, norm, sub, type V3 } from '../titanoboa/gl/math';
import { smooth } from '../short';

/**
 * The hawkmoth caterpillar (Hemeroplanes triptolemus) as one body, so that
 * the trick is one continuous move: the same tube lies along a twig, hangs by
 * its hind legs, rolls its underside to us and swells its front end into the
 * "viper's head". Pure geometry, in units of about one body width; the body
 * is LENGTH long from the claspers (s = 0) to the tip of its real head (s = 1).
 *
 * phi is the angle round the body in degrees from the middle of the
 * UNDERSIDE, which is what becomes the top of the "snake".
 */
export const LENGTH = 8.4;
/** The twig's middle line is y = 0; the body hangs below it by its legs. */
export const TWIG_R = 0.36;
export const TAIL_AT: V3 = [-4, -1.02, 0];

/** The texture gives the false head, which is seen up close, more than half its width. */
const HEAD_FROM = 0.66;
const HEAD_U = 0.4;
export const texU = (s: number): number => (s < HEAD_FROM ? (s / HEAD_FROM) * HEAD_U : HEAD_U + ((s - HEAD_FROM) / (1 - HEAD_FROM)) * (1 - HEAD_U));

export interface Pose {
  /** Degrees the free front has dropped from the twig: 0 lies along it, 90 hangs straight down. */
  readonly drop: number;
  /** Degrees the front is rolled round its own length; 90 turns the underside to where the yaw points (0: the viewer). */
  readonly roll: number;
  /** 0 a plain caterpillar, 1 a "viper's head" (may overshoot a little). */
  readonly puff: number;
  /** Degrees the head end is lifted out of the hang, and where along the body that bend sits (0..1). */
  readonly lift: number;
  readonly bendAt: number;
  /** Which way the lifted head points: 0 at the viewer, negative to the left. */
  readonly yaw: number;
  /** A sideways S in the hanging part, degrees. */
  readonly curve: number;
  /** The nose pressed flat (0..1), as on a pane of glass. */
  readonly squash: number;
  /** A small nod and tilt of the head itself, degrees. */
  readonly tilt: number;
}

export interface Joint {
  readonly p: V3;
  /** Along the body towards the head, out of the underside, and to the side. */
  readonly t: V3;
  readonly v: V3;
  readonly b: V3;
}

const RINGS = 260;
const SIDES = 112;
const RAD = Math.PI / 180;

const turn = (a: V3, axis: V3, ang: number): V3 => {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const k = axis[0] * a[0] + axis[1] * a[1] + axis[2] * a[2];
  return add(add(mul(a, c), mul(cross(axis, a), s)), mul(axis, k * (1 - c)));
};

/** How far a bend spread over [from, to] has gone at s. */
const spread = (s: number, from: number, to: number): number => smooth((s - from) / (to - from));

/** The part that holds the twig ends here. */
export const HOLD = 0.2;

/** The body's middle line with its frame, tail first, RINGS + 1 joints. */
export function jointsOf(pose: Pose): Joint[] {
  const out: Joint[] = [];
  const step = LENGTH / RINGS;
  const yaw = pose.yaw * RAD;
  // Hanging straight down, turning about this axis lifts the head towards the yaw's direction.
  const liftAxis: V3 = norm(cross([0, -1, 0], [Math.sin(yaw), 0, Math.cos(yaw)]));
  let t: V3 = [1, 0, 0];
  let v: V3 = [0, 1, 0];
  let p: V3 = TAIL_AT;
  let was = { drop: 0, lift: 0, roll: 0 };
  for (let i = 0; i <= RINGS; i++) {
    const s = i / RINGS;
    const free = Math.min(1, pose.drop / 60);
    const now = {
      drop: pose.drop * spread(s, HOLD - 0.05, HOLD + 0.13) + pose.curve * free * (spread(s, 0.3, 0.42) - 2 * spread(s, 0.42, 0.62) + spread(s, 0.6, 0.76)),
      lift: pose.lift * spread(s, pose.bendAt, pose.bendAt + 0.2) + pose.tilt * spread(s, 0.68, 0.76),
      roll: (pose.roll - pose.yaw) * spread(s, HOLD, HOLD + 0.3),
    };
    const dDrop = (now.drop - was.drop) * RAD;
    const dLift = (now.lift - was.lift) * RAD;
    t = turn(turn(t, [0, 0, -1], dDrop), liftAxis, dLift);
    v = turn(turn(v, [0, 0, -1], dDrop), liftAxis, dLift);
    v = turn(v, t, (now.roll - was.roll) * RAD);
    v = norm(sub(v, mul(t, v[0] * t[0] + v[1] * t[1] + v[2] * t[2])));
    t = norm(t);
    if (i > 0) p = add(p, mul(t, step));
    out.push({ p, t, v, b: cross(t, v) });
    was = now;
  }
  return out;
}

export const jointAt = (joints: readonly Joint[], s: number): Joint => joints[Math.max(0, Math.min(RINGS, Math.round(s * RINGS)))]!;

/** Radii by distance back from the tip: the plain caterpillar, and the swollen "viper". */
type Table = readonly (readonly [number, number])[];
const REST_R: Table = [[0, 0], [0.012, 0.08], [0.05, 0.17], [0.16, 0.25], [0.4, 0.31], [1, 0.38], [2, 0.44], [3.5, 0.47], [6.4, 0.47], [7.5, 0.4], [8.1, 0.32], [8.34, 0.2], [8.4, 0.06]];
const SNAKE_W: Table = [[0, 0], [0.012, 0.11], [0.04, 0.2], [0.12, 0.31], [0.35, 0.42], [0.85, 0.56], [1.35, 0.8], [1.75, 0.95], [2.1, 0.88], [2.5, 0.6], [2.9, 0.42], [3.6, 0.43]];
const SNAKE_TOP: Table = [[0, 0], [0.012, 0.08], [0.05, 0.16], [0.16, 0.22], [0.4, 0.27], [0.9, 0.35], [1.5, 0.44], [2, 0.46], [2.5, 0.42], [3, 0.4], [3.6, 0.42]];
const SNAKE_LOW: Table = [[0, 0], [0.012, 0.1], [0.05, 0.22], [0.16, 0.31], [0.4, 0.38], [0.9, 0.44], [1.5, 0.48], [2, 0.46], [2.5, 0.42], [3, 0.4], [3.6, 0.42]];

/** The false eye: its middle back from the tip and round from the underside, and its half sizes (units, degrees). */
export const EYE = { d: 1.52, phi: 60, rd: 0.3, rphi: 19 } as const;

/** Puffing runs like a wave from the neck to the tip, so the swelling can be followed. */
export const puffAt = (puff: number, d: number): number => {
  if (puff <= 0) return 0;
  if (puff >= 1) return puff;
  return smooth(puff * 1.7 - 0.7 * Math.max(0, Math.min(1, 1 - d / 3)));
};

/** The real head is only this long. */
export const CAPSULE = 0.27;

/** Segment folds: the body narrows a little at each ring between segments. */
export const FOLDS: readonly number[] = [0.07, 0.135, 0.2, 0.27, 0.34, 0.41, 0.48, 0.55, 0.62, 0.685];

const foldAt = (s: number, puff: number): number => {
  let k = 0;
  for (const f of FOLDS) k = Math.max(k, Math.exp(-(((s - f) / 0.0075) ** 2)));
  const bulge = 0.5 - 0.5 * Math.cos((s / 0.069) * Math.PI * 2);
  return 1 - 0.09 * k - 0.02 * bulge * (1 - 0.4 * Math.min(1, puff));
};

/** A point of the skin, from its joint's frame: how far to the side, and out of the underside. */
export function skinAt(s: number, phiDeg: number, puff: number): { readonly side: number; readonly up: number } {
  const d = (1 - s) * LENGTH;
  const k = puffAt(puff, d);
  const rest = knots(REST_R, d);
  const mix = (table: Table): number => (d > 3.6 ? rest : rest + (knots(table, d) - rest) * k);
  const w = mix(SNAKE_W);
  const top = mix(SNAKE_TOP);
  const low = mix(SNAKE_LOW);
  const phi = phiDeg * RAD;
  // The "snake's" crown is flattened, the cheeks full.
  const flat = 1 - 0.24 * Math.min(1, k) * (d < 3 ? 1 : Math.max(0, 1 - (d - 3) / 0.6));
  const sn = Math.sin(phi);
  const cs = Math.cos(phi);
  const side = Math.sign(sn) * Math.abs(sn) ** flat;
  const up = Math.sign(cs) * Math.abs(cs) ** (cs > 0 ? 1.04 : flat);
  const f = d > 2.4 ? foldAt(s, puff) : 1;
  const e = Math.exp(-(((d - EYE.d) / (EYE.rd * 1.05)) ** 2) - ((Math.abs(phiDeg) - EYE.phi) / (EYE.rphi * 1.1)) ** 2);
  const swell = 1 + 0.15 * e * Math.max(0, k);
  // The real head is a separate capsule: a groove behind it.
  const groove = 1 - 0.07 * Math.exp(-(((d - CAPSULE) / 0.03) ** 2)) - 0.03 * Math.exp(-(((d - 0.95) / 0.03) ** 2)) * k;
  return { side: w * side * f * swell * groove, up: (cs > 0 ? top : low) * up * f * (1 + 0.6 * (swell - 1)) * groove };
}

/** A mesh ready for the painter: position 3, normal 3, uv 2 per vertex. */
export interface Mesh {
  readonly v: Float32Array;
  readonly i: Uint32Array;
}
export const STRIDE = 8;

const gridIndex = (rings: number, sides: number): Uint32Array => {
  const out: number[] = [];
  for (let r = 0; r < rings; r++) {
    for (let c = 0; c < sides; c++) {
      const a = r * (sides + 1) + c;
      const b = a + sides + 1;
      out.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return new Uint32Array(out);
};

/** A (rings + 1) × (sides + 1) sheet of points into a mesh, its normals from the points themselves (`round`: its two long edges meet). */
export function sheet(rings: number, sides: number, at: (r: number, c: number) => V3, uv: (r: number, c: number) => readonly [number, number], round: boolean, index?: Uint32Array): Mesh {
  const pts: V3[] = [];
  for (let r = 0; r <= rings; r++) for (let c = 0; c <= sides; c++) pts.push(at(r, c));
  const get = (r: number, c: number): V3 => pts[r * (sides + 1) + c]!;
  const v = new Float32Array(pts.length * STRIDE);
  for (let r = 0; r <= rings; r++) {
    for (let c = 0; c <= sides; c++) {
      const c0 = c > 0 ? c - 1 : round ? sides - 1 : 0;
      const c1 = c < sides ? c + 1 : round ? 1 : sides;
      const along = sub(get(Math.min(rings, r + 1), c), get(Math.max(0, r - 1), c));
      const n = norm(cross(sub(get(r, c1), get(r, c0)), along));
      const [u, w] = uv(r, c);
      v.set([...get(r, c), ...n, u, w], (r * (sides + 1) + c) * STRIDE);
    }
  }
  return { v, i: index ?? gridIndex(rings, sides) };
}

/** The skin runs from the tail to the seam of the real head; the front of the head is a piece of its own, painted face on. */
const SEAM = 1 - CAPSULE / LENGTH;
const skinS = (r: number): number => (r / RINGS) * SEAM;
const NOSE_RINGS = 26;
const noseS = (r: number): number => 1 - (1 - SEAM) * (1 - r / NOSE_RINGS) ** 2;

let bodyIndex: Uint32Array | null = null;

/** The caterpillar's skin in this pose. */
export function bodyMesh(joints: readonly Joint[], pose: Pose): Mesh {
  bodyIndex ??= gridIndex(RINGS, SIDES);
  return skinSheet(joints, pose, RINGS, skinS, (s, c) => [texU(s), c / SIDES], bodyIndex);
}

/** The front of the head, its picture laid on from straight ahead: the "snout" with its wide "mouth". */
export function noseMesh(joints: readonly Joint[], pose: Pose): Mesh {
  const wide = skinAt(SEAM, 90, pose.puff).side;
  const high = skinAt(SEAM, 0, pose.puff).up;
  const deep = -skinAt(SEAM, 180, pose.puff).up;
  return skinSheet(joints, pose, NOSE_RINGS, noseS, (s, c) => {
    const q = skinAt(s, (c / SIDES) * 360 - 180, pose.puff);
    return [0.5 + (0.46 * q.side) / wide, 0.5 - (0.46 * q.up) / (q.up > 0 ? high : deep)];
  });
}

function skinSheet(joints: readonly Joint[], pose: Pose, rings: number, sOf: (r: number) => number, uv: (s: number, c: number) => readonly [number, number], index?: Uint32Array): Mesh {
  const nose = jointAt(joints, 1).p;
  const face = jointAt(joints, 0.95).t;
  return sheet(rings, SIDES, (r, c) => {
    const s = sOf(r);
    const at = Math.min(RINGS - 1, Math.floor(s * RINGS));
    const j = joints[at]!;
    const mid = add(j.p, mul(sub(joints[at + 1]!.p, j.p), s * RINGS - at));
    const q = skinAt(s, (c / SIDES) * 360 - 180, pose.puff);
    const wide = 1 + 0.32 * pose.squash * Math.max(0, 1 - ((1 - s) * LENGTH) / 1.6);
    const p = add(mid, add(mul(j.b, q.side * wide), mul(j.v, q.up * wide)));
    if (pose.squash <= 0) return p;
    // Whatever would pass the pane is pushed back flat against it.
    const over = (p[0] - nose[0]) * face[0] + (p[1] - nose[1]) * face[1] + (p[2] - nose[2]) * face[2] + 0.62 * pose.squash;
    return over > 0 ? sub(p, mul(face, over * 0.94)) : p;
  }, (r, c) => uv(sOf(r), c), true, index);
}

/** The stubby legs: where each pair sits, how far apart, and whether it keeps hold of the twig when the front lets go. */
export const PROLEGS: readonly { readonly s: number; readonly holds: boolean }[] = [
  { s: 0.035, holds: true }, { s: 0.17, holds: true }, { s: 0.305, holds: false }, { s: 0.375, holds: false }, { s: 0.445, holds: false },
];
/** The three pairs of true legs, small and pointed, behind the real head. */
export const TRUE_LEGS: readonly number[] = [0.945, 0.9, 0.85];

/** A tapered peg from `at` along `dir`, bulging at its foot by `foot`. */
function peg(at: V3, dir: V3, side: V3, len: number, r0: number, r1: number, foot: number, bend: number, vAt: number): Mesh {
  const f = norm(cross(dir, side));
  return sheet(12, 18, (r, c) => {
    const u = r / 12;
    const a = (c / 18) * Math.PI * 2;
    const swell = foot * Math.exp(-(((u - 0.84) / 0.15) ** 2));
    const cap = u > 0.92 ? Math.sqrt(Math.max(0, 1 - ((u - 0.92) / 0.08) ** 2)) : 1;
    const rad = (r0 + (r1 - r0) * u + swell) * cap;
    const mid = add(add(at, mul(dir, len * u)), mul(side, bend * u * u));
    return add(mid, add(mul(side, Math.cos(a) * rad), mul(f, Math.sin(a) * rad)));
  }, (r, c) => [r / 12, vAt + (c / 18) * 0.5], true);
}

/** All its legs: the hind pairs reach up and clasp the twig, the free ones draw in as the front lets go; the true legs fold flat as it puffs up. */
export function legMeshes(joints: readonly Joint[], pose: Pose, wiggle: number): Mesh[] {
  const out: Mesh[] = [];
  const free = smooth(pose.drop / 50);
  for (const leg of PROLEGS) {
    const j = jointAt(joints, leg.s);
    for (const side of [-1, 1] as const) {
      const root = skinAt(leg.s, side * 30, pose.puff);
      const at = add(j.p, add(mul(j.b, root.side * 0.82), mul(j.v, root.up * 0.72)));
      const reach = leg.holds ? 0.5 : 0.5 - 0.27 * free;
      const slim = leg.holds ? 1 : 1 - 0.3 * free;
      const dir = norm(add(mul(j.v, 1), mul(j.b, side * 0.3)));
      out.push(peg(at, dir, mul(j.b, side), reach, 0.17 * slim, 0.12 * slim, leg.holds ? 0.055 : 0.035, leg.holds ? -0.12 : 0.02, 0));
    }
  }
  const out1 = 1 - smooth(pose.puff * 1.6);
  if (out1 > 0.02) {
    TRUE_LEGS.forEach((s, i) => {
      const j = jointAt(joints, s);
      for (const side of [-1, 1] as const) {
        const root = skinAt(s, side * 26, pose.puff);
        const at = add(j.p, add(mul(j.b, root.side), mul(j.v, root.up * 0.86)));
        const dir = norm(add(add(j.v, mul(j.b, side * (0.35 + 0.3 * wiggle * Math.sin(i * 2.1 + side)))), mul(j.t, 0.25)));
        out.push(peg(at, dir, mul(j.b, side), 0.27 * out1, 0.06, 0.018, 0, -0.06, 0.5));
      }
    });
  }
  return out;
}

/** The little horn a hawkmoth caterpillar wears on its tail, on its back (away from the twig). */
export function hornMesh(joints: readonly Joint[], pose: Pose): Mesh {
  const j = jointAt(joints, 0.055);
  const q = skinAt(0.055, 180, pose.puff);
  return peg(add(j.p, mul(j.v, q.up * 0.85)), norm(add(mul(j.v, -0.55), mul(j.t, -0.9))), j.b, 0.62, 0.075, 0.012, 0, 0, 0.5);
}
