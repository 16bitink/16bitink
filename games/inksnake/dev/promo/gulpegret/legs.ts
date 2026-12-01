import { closed, type Draw, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../sprites';
import { E } from './egretArt';
import { type EgretPose, type LegPose, TARSUS, TIBIA } from './pose';

/**
 * The long black legs, drawn live in screen px: the white-feathered top of
 * the shin, the bare black shin, the ankle joint (the "backward knee"), the
 * scaly shank, and the foot: three long toes forward and one back, each
 * jointed and clawed. Whatever of a leg is in the mouth isn't drawn: it
 * starts at the lips.
 */

/** The egret's frame to the world: `a` along its axis (towards the head), `h` up. */
export interface Frame {
  readonly place: (a: number, h: number) => Pt;
  /** The world unit vector at angle φ in its frame. */
  readonly dir: (phi: number) => Pt;
}

export function frameOf(c: EgretPose): Frame {
  const [cos, sin] = [Math.cos(c.tilt), Math.sin(c.tilt)];
  return {
    place: (a, h) => ({ x: c.x - a * cos - h * sin, y: c.y + a * sin - h * cos }),
    dir: (phi) => ({ x: -Math.cos(c.tilt - phi), y: Math.sin(c.tilt - phi) }),
  };
}

/** Toes from the heel: angle off the foot's heading, length (world units). */
const TOES = [
  { off: 0.13, len: 98 },
  { off: 0, len: 116 },
  { off: -0.11, len: 90 },
  { off: Math.PI - 0.42, len: 52 },
] as const;
const TOE_REACH = 112;

interface Bone {
  readonly from: Pt;
  readonly to: Pt;
  readonly w0: number;
  readonly w1: number;
}

/** A leg's visible bones in the world, the heel, and how much of the foot is left. */
export function legBones(f: Frame, leg: LegPose): { readonly bones: readonly Bone[]; readonly heel: Pt; readonly foot: number; readonly knee: boolean; readonly ankle: Pt | null } {
  let rest = leg.eaten;
  let p = f.place(leg.root.a, leg.root.h);
  const bones: Bone[] = [];
  let ankle: Pt | null = null;
  const segs = [{ len: TIBIA, ang: leg.tibia, w: [19, 14] }, { len: TARSUS, ang: leg.tarsus, w: [16, 13.5] }] as const;
  segs.forEach((s, i) => {
    const shown = s.len - rest;
    rest = Math.max(0, rest - s.len);
    if (shown <= 0) return;
    const d = f.dir(s.ang);
    const q = { x: p.x + d.x * shown, y: p.y + d.y * shown };
    const k = 1 - shown / s.len;
    bones.push({ from: p, to: q, w0: s.w[0] + (s.w[1] - s.w[0]) * k, w1: s.w[1] });
    if (i === 0) ankle = q;
    p = q;
  });
  return { bones, heel: p, foot: Math.max(0, 1 - rest / TOE_REACH), knee: leg.eaten === 0, ankle };
}

/** A tapered limb between two screen points, painted black with a lit edge and an ink contour. */
function limb(d: Draw, a: Pt, b: Pt, w0: number, w1: number, scales: boolean): void {
  const { pen } = d;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  const side = (p: Pt, w: number, s: number): Pt => pt(p.x + n.x * w * s * 0.5, p.y + n.y * w * s * 0.5);
  const shape = [side(a, w0, 1), side(b, w1, 1), side(b, w1, -1), side(a, w0, -1)];
  pen.fill(shape, E.leg, 1);
  // Lit along the side towards the light (up and left), dark on the other.
  const lit = n.y < 0 || (n.y === 0 && n.x < 0) ? 1 : -1;
  pen.hair([side(a, w0 * 0.55, lit), side(b, w1 * 0.55, lit)], Math.max(1, w1 * 0.28), E.legLit, 0.85);
  pen.hair([side(a, w0 * 0.25, lit), side(b, w1 * 0.25, lit)], Math.max(0.6, w1 * 0.1), '#9a99a2', 0.55);
  if (scales) {
    for (let i = 1; i < len / (w1 * 0.9); i++) {
      const u = (i * w1 * 0.9) / len;
      const c = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
      pen.hair([side(c, w1 * 0.8, -1), side(c, w1 * 0.8, 1)], Math.max(0.5, w1 * 0.07), E.legLit, 0.45);
    }
  }
  pen.stroke(closed(shape), Math.max(1.4, w1 * 0.2), d.ink, 1, false);
}

/** One toe: two phalanges with a slight downward curl, a claw at the tip. */
function toe(d: Draw, heel: Pt, ang: number, len: number, w: number, curl: number): void {
  const mid = { x: heel.x + Math.cos(ang) * len * 0.55, y: heel.y + Math.sin(ang) * len * 0.55 };
  const ang2 = ang + curl;
  const tip = { x: mid.x + Math.cos(ang2) * len * 0.45, y: mid.y + Math.sin(ang2) * len * 0.45 };
  limb(d, heel, mid, w, w * 0.78, false);
  limb(d, mid, tip, w * 0.78, w * 0.45, false);
  d.pen.dot(mid.x, mid.y, w * 0.42, E.leg, 1);
  const claw = { x: tip.x + Math.cos(ang2 + curl * 2) * w * 0.9, y: tip.y + Math.sin(ang2 + curl * 2) * w * 0.9 };
  d.pen.stroke([tip, claw], Math.max(1, w * 0.32), d.ink, 1, false);
}

/** A whole leg on screen. `toScreen` maps world points; `zoom` is screen px per world unit. */
export function drawLeg(d: Draw, f: Frame, leg: LegPose, toScreen: (p: Pt) => Pt, zoom: number, near: boolean): void {
  const { bones, heel, foot, knee, ankle } = legBones(f, leg);
  const z = zoom * (near ? 1 : 0.94);
  const footDir = f.dir(leg.foot);
  const footAng = Math.atan2(footDir.y, footDir.x);
  // On screen, "down" for a toe's curl is towards the sole: below the foot's line.
  const curl = Math.cos(footAng) < 0 ? -0.26 : 0.26;
  const h = toScreen(heel);
  if (foot > 0) for (const t of TOES) toe(d, h, footAng + t.off, t.len * foot * z, 9.5 * z, t.off > 3 ? -curl : curl);
  for (const b of bones) limb(d, toScreen(b.from), toScreen(b.to), b.w0 * z, b.w1 * z, b === bones[bones.length - 1]);
  if (ankle && bones.length > 1) {
    const a = toScreen(ankle);
    d.pen.dot(a.x, a.y, 10.5 * z, E.leg, 1);
    d.pen.hair([{ x: a.x - 5 * z, y: a.y - 4 * z }, { x: a.x + 2 * z, y: a.y - 7 * z }], 2 * z, E.legLit, 0.8);
  }
  if (foot > 0) d.pen.dot(h.x, h.y, 8 * z, E.leg, 1);
  // The feathered top of the shin, white, out of the belly.
  if (knee && bones[0]) {
    const [a, b] = [toScreen(bones[0].from), toScreen(bones[0].to)];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const e = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    const tip = { x: a.x + e.x * 62 * z, y: a.y + e.y * 62 * z };
    const nx = -e.y;
    const ny = e.x;
    const w0 = 22 * z;
    const shape = [
      pt(a.x + nx * w0, a.y + ny * w0), pt(tip.x + nx * 7 * z, tip.y + ny * 7 * z), pt(tip.x + e.x * 8 * z, tip.y + e.y * 8 * z),
      pt(tip.x - nx * 7 * z, tip.y - ny * 7 * z), pt(a.x - nx * w0, a.y - ny * w0),
    ];
    d.pen.fill(shape, near ? E.white : E.cool, 1);
    d.pen.crescent(shape, pt(-4 * z, -3 * z), () => d.pen.fill(shape, E.shade, 0.35));
    for (let i = 0; i < 4; i++) d.pen.hair([pt(a.x + e.x * (18 + i * 12) * z, a.y + e.y * (18 + i * 12) * z), pt(a.x + e.x * (28 + i * 12) * z + nx * 6 * z, a.y + e.y * (28 + i * 12) * z + ny * 6 * z)], 1, E.shade, 0.5);
    d.pen.stroke(shape.slice(0, 5), Math.max(1.4, 2.4 * z), d.ink, 0.9, false);
    d.pen.hair(shape.slice(0, 2), 1, PAPER_FILL, 0.7);
  }
}
