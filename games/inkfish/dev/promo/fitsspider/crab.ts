import { PAPER_FILL } from '../../../src/art/fish/kit';
import { INK, Pen, type Pt } from '../../../src/art/pen';

/**
 * The spider crab, after the game's (spiderCrab in src/art/critterArt.ts:
 * the same orange wash, rust mottling and pale specks, serrated shell,
 * long jointed legs in tapered capsules, small claws on the chelipeds),
 * drawn big and seen from above, the way you'd see it splayed in a pair of
 * jaws: a small spiny pear of a shell and eight very long thin legs.
 *
 * Crab units: the game's texture px (the shell is about 46 long, a leg
 * about 85, as the game's crab has them); the render scales them to Fang's
 * drawing. Local frame: +x is the crab's front (its eyes and rostrum), y down.
 */

export const WASH = '#c4692f';
const RUST = '#6a2e12';
const TIP = '#7a3416';
const WASH_ALPHA = 0.78;

/** Segment lengths of a walking leg (merus, carpus, propodus, dactyl) and their widths at each joint. */
export const LEG_SEGS = [30, 8, 27, 10] as const;
export const LEG_W = [4.6, 3.9, 3.3, 2.4, 0.7] as const;
export const LEG_LEN = LEG_SEGS.reduce((a, b) => a + b, 0);
/** The cheliped: arm, forearm, and the slender claw's length. */
export const ARM_SEGS = [20, 18] as const;
export const CLAW_LEN = 12;

/** Where each walking leg (1 front .. 4 back) joins the shell, on the lower side (+y); the upper side mirrors it. */
export const HIPS: readonly Pt[] = [{ x: 9, y: 16 }, { x: 1, y: 19.5 }, { x: -8, y: 19 }, { x: -16, y: 14.5 }];
/** Where each cheliped joins the shell, lower side. */
export const SHOULDER: Pt = { x: 14, y: 10 };
/** The shell's back edge (it goes into the jaws first) and the rostrum's tip. */
export const SHELL_BACK = -25;
export const SHELL_FRONT = 29;

/** One leg: its four segments' absolute angles in the crab's frame. */
export type LegAngles = readonly [number, number, number, number];

export interface CrabPose {
  /** Eight legs: [side][leg], side 0 the upper (-y), 1 the lower. */
  readonly legs: readonly (readonly LegAngles[])[];
  /** Two chelipeds: arm and forearm angles, and how open the claw is (0 shut .. 1). Side 0 upper. */
  readonly arms: readonly { readonly a0: number; readonly a1: number; readonly open: number }[];
  /** Eyes: 1 normal, more is wide. */
  readonly eyes: number;
}

const pt = (x: number, y: number): Pt => ({ x, y });

/** A smooth closed curve through points (Catmull-Rom), `n` steps between each. */
function smoothLoop(pts: readonly Pt[], n = 5): Pt[] {
  const out: Pt[] = [];
  const m = pts.length;
  for (let i = 0; i < m; i++) {
    const p0 = pts[(i - 1 + m) % m]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % m]!;
    const p3 = pts[(i + 2) % m]!;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number): number => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push(pt(f(p0.x, p1.x, p2.x, p3.x), f(p0.y, p1.y, p2.y, p3.y)));
    }
  }
  return out;
}

/** The shell, seen from above: a spiny pear, widest behind the middle, narrowing to two rostral horns. */
export const SHELL: readonly Pt[] = (() => {
  const half = [pt(-25, 0), pt(-23.5, -9), pt(-17, -17.5), pt(-6, -21), pt(6, -19), pt(14, -14), pt(19, -8), pt(22, -5)];
  const body = smoothLoop([...half, ...[...half].reverse().map((p) => pt(p.x, -p.y))].filter((p, i, a) => i === 0 || p.x !== a[i - 1]!.x || p.y !== a[i - 1]!.y), 4);
  // Tubercles all round the rim: every third point pushed out a little.
  const cx = -3;
  return body.map((p, i) => {
    if (i % 3 !== 0 || p.x > 20) return p;
    const d = Math.hypot(p.x - cx, p.y) || 1;
    return pt(p.x + ((p.x - cx) / d) * 1.7, p.y + (p.y / d) * 1.7);
  });
})();

/** The two horns of the rostrum. */
const HORNS: readonly (readonly Pt[])[] = [-1, 1].map((s) => [pt(19, -6 * s), pt(SHELL_FRONT, -7.5 * s), pt(21, -1.2 * s)]);

/** A tapered capsule from a to b, widths w0 and w1. */
function capsule(a: Pt, b: Pt, w0: number, w1: number): Pt[] {
  const ang = Math.atan2(b.y - a.y, b.x - a.x);
  const arc = (c: Pt, r: number, from: number): Pt[] => Array.from({ length: 7 }, (_, i) => pt(c.x + Math.cos(from + (i / 6) * Math.PI) * r, c.y + Math.sin(from + (i / 6) * Math.PI) * r));
  return [...arc(b, w1 / 2, ang - Math.PI / 2), ...arc(a, w0 / 2, ang + Math.PI / 2)];
}

/** The joints of a leg from its hip, along its segment angles. */
export function legJoints(hip: Pt, angles: readonly number[], segs: readonly number[] = LEG_SEGS): Pt[] {
  const out: Pt[] = [hip];
  let p = hip;
  angles.forEach((a, i) => {
    p = pt(p.x + Math.cos(a) * segs[i]!, p.y + Math.sin(a) * segs[i]!);
    out.push(p);
  });
  return out;
}

const closed = (pts: readonly Pt[]): Pt[] => [...pts, pts[0]!];

/** One jointed limb: tapered capsules, tip first so each joint overlaps the next; pale bands and specks like the real crab's. */
export function paintLimb(pen: Pen, joints: readonly Pt[], widths: readonly number[], far: boolean, darkTip = true): void {
  for (let i = joints.length - 2; i >= 0; i--) {
    const a = joints[i]!;
    const b = joints[i + 1]!;
    const seg = capsule(a, b, widths[i]!, widths[i + 1]!);
    pen.fill(seg, PAPER_FILL, 1);
    pen.fill(seg, darkTip && i === joints.length - 2 ? TIP : WASH, far ? 0.9 : WASH_ALPHA);
    // A pale speck or two along the long segments.
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > 20) for (const u of [0.35, 0.7]) pen.dot(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, widths[i]! * 0.18, PAPER_FILL, 0.85);
    pen.stroke(closed(seg), far ? 0.75 : 0.95, INK, 1, false);
  }
  // Dark knuckles.
  for (let i = 1; i < joints.length - 1; i++) pen.dot(joints[i]!.x, joints[i]!.y, widths[i]! * 0.32, RUST, 0.8);
}

export function paintLeg(pen: Pen, side: 0 | 1, leg: number, angles: LegAngles): void {
  const h = HIPS[leg]!;
  const hip = pt(h.x, side === 0 ? -h.y : h.y);
  paintLimb(pen, legJoints(hip, angles), LEG_W, false);
}

/** The cheliped: arm and forearm, then a slender claw with a moving finger. */
export function paintArm(pen: Pen, side: 0 | 1, arm: { readonly a0: number; readonly a1: number; readonly open: number }): Pt {
  const s = side === 0 ? -1 : 1;
  const base = pt(SHOULDER.x, SHOULDER.y * s);
  const j = legJoints(base, [arm.a0, arm.a1], ARM_SEGS);
  paintLimb(pen, j, [4.8, 4.2, 3.8], false, false);
  const wrist = j[2]!;
  const a = arm.a1;
  const dir = pt(Math.cos(a), Math.sin(a));
  const nrm = pt(-dir.y * s, dir.x * s);
  const palm = capsule(wrist, pt(wrist.x + dir.x * 5, wrist.y + dir.y * 5), 5.4, 6);
  const finger = (spread: number): Pt[] => {
    const tip = pt(wrist.x + dir.x * CLAW_LEN + nrm.x * spread, wrist.y + dir.y * CLAW_LEN + nrm.y * spread);
    return capsule(pt(wrist.x + dir.x * 4.5, wrist.y + dir.y * 4.5), tip, 3, 0.7);
  };
  const open = 1.4 + 5.5 * arm.open;
  for (const f of [finger(-1.2), finger(open), palm]) {
    pen.fill(f, PAPER_FILL, 1);
    pen.fill(f, WASH, WASH_ALPHA);
    pen.stroke(closed(f), 0.9, INK, 1, false);
  }
  return pt(wrist.x + dir.x * CLAW_LEN, wrist.y + dir.y * CLAW_LEN);
}

/** The shell, its horns and its eyes on short stalks. */
export function paintShell(pen: Pen, eyes: number): void {
  for (const horn of HORNS) {
    pen.fill(horn, PAPER_FILL, 1);
    pen.fill(horn, WASH, 0.9);
    pen.stroke(closed(horn), 0.9, INK, 1, false);
  }
  pen.fill(SHELL, PAPER_FILL, 1);
  pen.fill(SHELL, WASH, 0.82);
  pen.clipped(SHELL, () => {
    // Rust mottling, darker towards the rim, and the pale specks of the real crab's shell.
    pen.stipple(SHELL, 230, (x, y) => Math.min(1, 0.25 + Math.hypot(x + 3, y) / 24), 0.75, RUST);
    pen.stipple(SHELL, 70, () => 0.7, 0.85, PAPER_FILL);
    // The grooves round the stomach and heart regions.
    pen.hair([pt(-14, -9), pt(-4, -12), pt(8, -9), pt(14, -4)], 0.7, RUST, 0.8);
    pen.hair([pt(-14, 9), pt(-4, 12), pt(8, 9), pt(14, 4)], 0.7, RUST, 0.8);
    pen.hair([pt(-18, 0), pt(-9, -3), pt(-9, 3), pt(-18, 0)], 0.6, RUST, 0.7);
    // A wet sheen across the back.
    pen.stroke([pt(-12, -13), pt(0, -15.5), pt(9, -13)], 2.2, PAPER_FILL, 0.45, false);
  });
  // Spiny tubercles on the shell.
  for (const [x, y] of [[-10, -6], [-4, -1], [2, -7], [6, 5], [-12, 7], [-1, 8], [10, -2], [-18, -4], [-18, 5], [4, -14], [4, 14], [-8, 15], [-8, -15]] as const) {
    pen.dot(x, y, 1.15, PAPER_FILL, 0.9);
    pen.dot(x + 0.3, y + 0.4, 0.55, RUST, 0.9);
  }
  pen.stroke(closed(SHELL), 1.4, INK);
  // Eyes on short stalks, looking out to the sides.
  for (const s of [-1, 1]) {
    const root = pt(17, 7 * s);
    const ball = pt(19.5, 11.5 * s);
    pen.stroke([root, ball], 2.2, INK, 1, false);
    const r = 2.3 * eyes;
    pen.dot(ball.x, ball.y, r + 0.7, PAPER_FILL, 1);
    pen.dot(ball.x, ball.y, r, INK, 1);
    pen.dot(ball.x + r * 0.3, ball.y - r * 0.35, Math.max(0.6, r * 0.3), PAPER_FILL, 1);
  }
}

/** Which parts of the crab to paint in one pass: the render paints the crab in two (in the jaws, and over Fang). */
export interface CrabParts {
  readonly leg: (side: 0 | 1, leg: number) => boolean;
  readonly arm: (side: 0 | 1) => boolean;
  readonly shell: boolean;
}

export const ALL_PARTS: CrabParts = { leg: () => true, arm: () => true, shell: true };

/** The crab, or some of its parts: legs, then arms, then the shell over their roots. */
export function paintCrab(ctx: CanvasRenderingContext2D, pose: CrabPose, seed: number, parts: CrabParts = ALL_PARTS): void {
  const pen = new Pen(ctx, seed, 0.35);
  for (const side of [0, 1] as const) pose.legs[side]!.forEach((a, i) => parts.leg(side, i) && paintLeg(pen, side, i, a));
  for (const side of [0, 1] as const) if (parts.arm(side)) paintArm(pen, side, pose.arms[side]!);
  if (parts.shell) paintShell(pen, pose.eyes);
}
