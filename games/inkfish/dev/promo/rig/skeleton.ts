/**
 * A 2D skeleton (pure math, no canvas): a bone hierarchy solved by forward kinematics into world transforms, joint
 * limits, an out-of-picture pitch per bone (front-view foreshortening), and a two-bone IK with a fixed bend direction.
 * See README.md.
 *
 * Conventions: y points down (canvas), angles are radians measured from +x towards +y. A bone's frame has its origin
 * at its joint and its x axis along the bone.
 */

export interface Pt {
  readonly x: number;
  readonly y: number;
}

/** An affine transform in canvas order: x' = a x + c y + e, y' = b x + d y + f. */
export interface Mat {
  readonly a: number;
  readonly b: number;
  readonly c: number;
  readonly d: number;
  readonly e: number;
  readonly f: number;
}

export const IDENTITY: Mat = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

export function mul(m: Mat, n: Mat): Mat {
  return {
    a: m.a * n.a + m.c * n.b,
    b: m.b * n.a + m.d * n.b,
    c: m.a * n.c + m.c * n.d,
    d: m.b * n.c + m.d * n.d,
    e: m.a * n.e + m.c * n.f + m.e,
    f: m.b * n.e + m.d * n.f + m.f,
  };
}

export function invert(m: Mat): Mat {
  const det = m.a * m.d - m.b * m.c;
  if (Math.abs(det) < 1e-12) throw new Error('rig: singular transform');
  const a = m.d / det;
  const b = -m.b / det;
  const c = -m.c / det;
  const d = m.a / det;
  return { a, b, c, d, e: -(a * m.e + c * m.f), f: -(b * m.e + d * m.f) };
}

export const translate = (x: number, y: number): Mat => ({ a: 1, b: 0, c: 0, d: 1, e: x, f: y });
export const rotation = (r: number): Mat => ({ a: Math.cos(r), b: Math.sin(r), c: -Math.sin(r), d: Math.cos(r), e: 0, f: 0 });
export const scaling = (sx: number, sy: number): Mat => ({ a: sx, b: 0, c: 0, d: sy, e: 0, f: 0 });
export const apply = (m: Mat, p: Pt): Pt => ({ x: m.a * p.x + m.c * p.y + m.e, y: m.b * p.x + m.d * p.y + m.f });
export const angleOf = (m: Mat): number => Math.atan2(m.b, m.a);

/** An angle in (-PI, PI]. */
export function wrapAngle(a: number): number {
  let r = a % (2 * Math.PI);
  if (r <= -Math.PI) r += 2 * Math.PI;
  if (r > Math.PI) r -= 2 * Math.PI;
  return r;
}

export const clampTo = (v: number, min = -Infinity, max = Infinity): number => Math.max(min, Math.min(max, v));

// ------------------------------------------------------------------ bones

export interface BoneDef {
  readonly name: string;
  readonly parent: string | null;
  /** The joint's rest position in the parent's frame (the parent's x runs along it), or in world space for a root. */
  readonly x: number;
  readonly y: number;
  /** Rest angle relative to the parent (absolute for a root). */
  readonly angle: number;
  /** Length in the picture at rest. Never changes; only a pitch foreshortens what the picture shows of it. */
  readonly length: number;
  /** Limits of the rotation from rest, relative to the parent (radians). */
  readonly min?: number;
  readonly max?: number;
  /** Out-of-picture tilt at rest (radians; 0 = in the picture plane) and its limits (of the pitch from rest). */
  readonly pitchRest?: number;
  readonly pitchMin?: number;
  readonly pitchMax?: number;
  /** Whether a mesh skinned to this bone is foreshortened with its pitch (default true). */
  readonly skinPitch?: boolean;
}

/** One bone's pose: rotation from rest, pitch from rest, and a slide of its joint in the parent's frame. */
export interface BonePose {
  readonly rot?: number;
  readonly pitch?: number;
  readonly tx?: number;
  readonly ty?: number;
}
export type SkeletonPose = Readonly<Record<string, BonePose | undefined>>;

export interface Skeleton {
  readonly bones: readonly BoneDef[];
  readonly index: Readonly<Record<string, number>>;
  readonly parents: readonly number[];
}

export function createSkeleton(defs: readonly BoneDef[]): Skeleton {
  const index: Record<string, number> = {};
  const parents: number[] = [];
  defs.forEach((b, i) => {
    if (index[b.name] !== undefined) throw new Error(`rig: duplicate bone ${b.name}`);
    const p = b.parent === null ? -1 : index[b.parent];
    if (p === undefined) throw new Error(`rig: bone ${b.name}'s parent ${b.parent} must come before it`);
    if (!(b.length > 0)) throw new Error(`rig: bone ${b.name} needs a length`);
    index[b.name] = i;
    parents.push(p);
  });
  return { bones: defs, index, parents };
}

export interface SolvedBone {
  readonly name: string;
  /** The bone's frame (origin at its joint, x along it), unscaled: children and attachments hang off it. */
  readonly world: Mat;
  /** The frame a skinned mesh follows: `world` foreshortened along x by the pitch (unless skinPitch is false). */
  readonly skin: Matrix;
  readonly head: Pt;
  readonly tail: Pt;
  /** The world angle of the bone in the picture. */
  readonly angle: number;
  /** How much of its length the picture shows (cos of the total pitch over cos of the rest pitch; may be negative). */
  readonly k: number;
  /** The rotation and pitch from rest actually used (after the limits). */
  readonly rot: number;
  readonly pitch: number;
}
type Matrix = Mat;

export interface Solved {
  readonly skeleton: Skeleton;
  readonly bones: readonly SolvedBone[];
  readonly by: (name: string) => SolvedBone;
}

/** The share of a bone's rest-picture length a pitch leaves. */
export function foreshorten(def: BoneDef, pitch: number): number {
  const rest = def.pitchRest ?? 0;
  return Math.cos(rest + pitch) / Math.cos(rest);
}

/** Forward kinematics: every bone's world frame for a pose. Rotations and pitches are clamped to the limits. */
export function solve(sk: Skeleton, pose: SkeletonPose, base: Mat = IDENTITY): Solved {
  const out: SolvedBone[] = [];
  sk.bones.forEach((def, i) => {
    const p = pose[def.name] ?? {};
    const rot = clampTo(p.rot ?? 0, def.min, def.max);
    const pitch = clampTo(p.pitch ?? 0, def.pitchMin, def.pitchMax);
    const pi = sk.parents[i]!;
    const parent = pi < 0 ? null : out[pi]!;
    const pk = parent ? parent.k : 1;
    const at = translate(def.x * pk + (p.tx ?? 0), def.y + (p.ty ?? 0));
    const world = mul(parent ? parent.world : base, mul(at, rotation(def.angle + rot)));
    const k = foreshorten(def, pitch);
    const skin = def.skinPitch === false ? world : mul(world, scaling(k, 1));
    const head = apply(world, { x: 0, y: 0 });
    const tail = apply(world, { x: def.length * k, y: 0 });
    out.push({ name: def.name, world, skin, head, tail, angle: angleOf(world), k, rot, pitch });
  });
  return {
    skeleton: sk,
    bones: out,
    by: (name: string) => {
      const i = sk.index[name];
      if (i === undefined) throw new Error(`rig: no bone ${name}`);
      return out[i]!;
    },
  };
}

// ------------------------------------------------------------------ IK

/**
 * A soft reach clamp: distances up to `reach - soft` pass unchanged, beyond it they ease towards `reach` and never
 * get there, so a limb near full extension slows down instead of snapping straight.
 */
export function softReach(d: number, reach: number, soft: number): number {
  const knee = reach - soft;
  if (soft <= 0 || d <= knee) return Math.min(d, reach);
  return knee + soft * (1 - Math.exp(-(d - knee) / soft));
}

export interface TwoBone {
  /** World angle of the first bone. */
  readonly a1: number;
  /** Angle of the second bone relative to the first: its sign is always `bend` (or 0, straight). */
  readonly rel: number;
  /** The distance actually reached (after the soft clamp). */
  readonly reach: number;
}

/**
 * Two-bone IK in the picture plane: the first bone's world angle and the second's relative angle that put the chain's
 * end on `target`. `bend` (+1 or -1) is the fixed bend direction (the pole): the relative angle always has that sign,
 * so the middle joint never flips to the other side, whatever the target does. Out of reach, the chain points at the
 * target, eased by the soft clamp (`soft`, px).
 */
export function twoBoneIK(root: Pt, target: Pt, l1: number, l2: number, bend: 1 | -1, soft = 0): TwoBone {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const raw = Math.hypot(dx, dy);
  const lo = Math.abs(l1 - l2) + 1e-6;
  const d = Math.max(lo, softReach(raw, l1 + l2, soft));
  const phi = raw > 1e-9 ? Math.atan2(dy, dx) : 0;
  const alpha = Math.acos(clampTo((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const inner = Math.acos(clampTo((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return { a1: phi - bend * alpha, rel: bend * (Math.PI - inner), reach: d };
}

/** The bend direction that puts the middle joint on the side of the root-target line where `pole` lies. */
export function bendTowards(root: Pt, target: Pt, pole: Pt): 1 | -1 {
  const cross = (target.x - root.x) * (pole.y - root.y) - (target.y - root.y) * (pole.x - root.x);
  return cross >= 0 ? -1 : 1;
}
