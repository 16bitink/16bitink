import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import type { SpriteArt } from '../../../src/art/types';
import { furEdge, hairs } from '../badger/badgerPaint';
import { CREAM_TONES, DARK_TONES, furWash, M, rimLight, roundLimb } from './paint';

const LINE = '#2e1d10';

/**
 * The meerkat's body side on, facing +x, without its head (meerkatHead.ts is
 * drawn on at the rig's `neck`): a slim mongoose build, long in the trunk,
 * narrow at the waist, the haunches round, the belly thinly furred. Faint
 * dark bands cross the back. Four toes on every foot: short dark curved
 * claws behind, long dark digging claws in front. A thin tapering tail with
 * a black tip. The ground is at y = GROUND.
 *
 *   'sit'     sat up on its haunches, the tail along the sand as a prop, the
 *             forepaws raised in front of the chest (holding a meal)
 *   'stand'   the sentry: bolt upright on its hind feet, the paws hanging
 *   'four'    on all fours
 *   'dig'     on all fours, the head down, a forepaw scraping
 *   'pounce'  in the air, stretched, the forepaws reaching down and forward
 *   'crouch'  shrinking back, the forelegs braced, the tail tucked
 */
export type MeerkatPose = 'sit' | 'stand' | 'four' | 'dig' | 'pounce' | 'crouch';

export const GROUND = 150;

interface Limb {
  readonly joints: readonly Pt[];
  readonly widths: readonly number[];
  readonly fore: boolean;
  /** Which way the foot or paw points (radians, 0 = forward along the ground). */
  readonly dir: number;
}

export interface Rig {
  /** The trunk's spine from the rump to the neck, and its width there. */
  readonly spine: readonly Pt[];
  readonly widths: readonly number[];
  /** Where the head's origin goes, and its resting turn (radians, + = nose down). */
  readonly neck: { readonly x: number; readonly y: number; readonly tilt: number };
  readonly farHind: Limb;
  readonly farFore: Limb;
  readonly nearHind: Limb;
  readonly nearFore: Limb;
  readonly tail: readonly Pt[];
}

const fore = (joints: readonly Pt[], dir: number, w = 1): Limb => ({ joints, widths: [22 * w, 19 * w, 13 * w], fore: true, dir });
const hind = (joints: readonly Pt[], dir = 0): Limb => ({ joints, widths: [56, 28, 15], fore: false, dir });
const shift = (l: Limb, dx: number, dy: number): Limb => ({ ...l, joints: l.joints.map((p) => pt(p.x + dx, p.y + dy)) });
const P = (pts: readonly (readonly [number, number])[]): Pt[] => pts.map(([x, y]) => pt(x, y));

export const RIGS: Readonly<Record<MeerkatPose, Rig>> = {
  sit: {
    spine: P([[-34, 112], [-30, 64], [-20, 12], [-4, -34], [10, -60]]), widths: [76, 62, 64, 70, 42],
    neck: { x: 13, y: -66, tilt: 0.35 },
    farHind: shift(hind(P([[-24, 104], [20, 112], [-4, 143]])), 8, -2),
    farFore: fore(P([[14, -30], [18, 8], [62, -28]]), 0.5, 1.15),
    nearHind: hind(P([[-24, 104], [20, 112], [-4, 143]])),
    nearFore: fore(P([[2, -26], [6, 14], [54, -20]]), 0.6, 1.15),
    tail: P([[-52, 136], [-96, 148], [-150, 150], [-204, 147]]),
  },
  stand: {
    spine: P([[-22, 116], [-18, 60], [-12, 4], [-4, -40], [6, -72]]), widths: [66, 56, 60, 68, 42],
    neck: { x: 8, y: -78, tilt: 0.05 },
    farHind: shift(hind(P([[-14, 96], [10, 120], [-8, 143]])), 8, -2),
    farFore: fore(P([[10, -34], [8, -2], [24, 12]]), 1.2, 1.1),
    nearHind: hind(P([[-14, 96], [10, 120], [-8, 143]])),
    nearFore: fore(P([[2, -30], [-2, 2], [14, 16]]), 1.2, 1.1),
    tail: P([[-36, 128], [-72, 146], [-122, 150], [-172, 148]]),
  },
  four: {
    spine: P([[-96, 62], [-50, 58], [0, 58], [46, 52], [78, 36]]), widths: [62, 56, 58, 66, 42],
    neck: { x: 82, y: 32, tilt: 0.3 },
    farHind: shift(hind(P([[-84, 74], [-58, 106], [-92, 140]])), 12, -2),
    farFore: shift(fore(P([[46, 70], [42, 108], [52, 141]]), 0), 12, -2),
    nearHind: hind(P([[-84, 74], [-58, 106], [-92, 140]])),
    nearFore: fore(P([[46, 70], [42, 108], [52, 141]]), 0),
    tail: P([[-120, 58], [-160, 54], [-196, 62], [-222, 80]]),
  },
  dig: {
    spine: P([[-92, 46], [-48, 54], [0, 70], [40, 88], [62, 100]]), widths: [62, 56, 58, 66, 42],
    neck: { x: 66, y: 102, tilt: 0.95 },
    farHind: shift(hind(P([[-80, 62], [-52, 100], [-86, 140]])), 12, -2),
    farFore: fore(P([[48, 100], [58, 126], [66, 142]]), 0.2),
    nearHind: hind(P([[-80, 62], [-52, 100], [-86, 140]])),
    nearFore: fore(P([[38, 104], [66, 120], [92, 136]]), 0.5),
    tail: P([[-116, 40], [-144, 22], [-168, 12], [-194, 8]]),
  },
  pounce: {
    spine: P([[-92, 30], [-48, 22], [0, 16], [42, 10], [72, 0]]), widths: [60, 54, 56, 62, 40],
    neck: { x: 76, y: -2, tilt: 0.5 },
    farHind: hind(P([[-72, 38], [-102, 56], [-134, 64]]), 2.95),
    farFore: fore(P([[50, 20], [86, 34], [116, 44]]), 0.6),
    nearHind: hind(P([[-80, 42], [-112, 62], [-142, 74]]), 2.9),
    nearFore: fore(P([[42, 24], [76, 44], [106, 58]]), 0.7),
    tail: P([[-118, 22], [-152, 10], [-184, 8], [-212, 14]]),
  },
  crouch: {
    spine: P([[-62, 114], [-36, 94], [0, 80], [28, 66], [48, 48]]), widths: [70, 60, 58, 64, 42],
    neck: { x: 52, y: 44, tilt: -0.05 },
    farHind: shift(hind(P([[-48, 110], [-12, 124], [-40, 143]])), 10, -2),
    farFore: shift(fore(P([[28, 80], [44, 112], [62, 141]]), 0), 10, -2),
    nearHind: hind(P([[-48, 110], [-12, 124], [-40, 143]])),
    nearFore: fore(P([[28, 80], [44, 112], [62, 141]]), 0),
    tail: P([[-84, 130], [-114, 146], [-154, 150], [-186, 148]]),
  },
};

/** Four curved claws from the toes at `base` along `dir`, fanned by `spread`. */
function clawsAt(d: Draw, base: Pt, dir: number, len: number, w: number, spread: number, dark: boolean): void {
  const { pen } = d;
  for (let i = 0; i < 4; i++) {
    const a = dir + (i - 1.5) * spread;
    const root = pt(base.x + Math.cos(a + Math.PI / 2) * (i - 1.5) * w * 0.7, base.y + Math.sin(a + Math.PI / 2) * (i - 1.5) * w * 0.7);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const to = (x: number, y: number): Pt => pt(root.x + x * c - y * s, root.y + x * s + y * c);
    const l = len * (1 - Math.abs(i - 1.5) * 0.12);
    const claw = [to(0, -w / 2), to(l * 0.5, -w * 0.35 + l * 0.05), to(l * 0.9, l * 0.22), to(l, l * 0.36), to(l * 0.62, l * 0.16 + w * 0.3), to(0, w / 2)];
    pen.fill(claw, dark ? M.tip : M.claw, 1);
    pen.hair([to(l * 0.1, -w * 0.2), to(l * 0.55, -w * 0.1 + l * 0.06), to(l * 0.85, l * 0.2)], w * 0.18, M.clawLit, dark ? 0.4 : 0.8);
    pen.stroke(closed(claw), Math.max(0.35, w * 0.12), LINE, 0.85, false);
  }
}

/** A hind foot: long and narrow from the ankle, flat on the ground, four short claws. A forepaw: small and round, four long claws. */
function foot(d: Draw, l: Limb, dark: boolean): void {
  const { pen } = d;
  const end = l.joints[l.joints.length - 1]!;
  const c = Math.cos(l.dir);
  const s = Math.sin(l.dir);
  const to = (x: number, y: number): Pt => pt(end.x + x * c - y * s, end.y + x * s + y * c);
  if (!l.fore) {
    const len = 36;
    const shape = [to(-8, -7), ...cub(to(-2, -9), to(len * 0.4, -6), to(len * 0.8, -4), to(len, -1), 8), to(len + 1, 3), ...cub(to(len, 5), to(len * 0.6, 6), to(len * 0.2, 7), to(-8, 6), 8)];
    furWash(d, shape, to(len * 0.3, -4), () => l.dir, 4100 + Math.round(end.x), 40, dark, 4);
    pen.stroke(shape.slice(1), 0.8, LINE, dark ? 0.55 : 0.8, false);
    clawsAt(d, to(len - 1, 1), l.dir + 0.25, 8, 2.6, 0.08, dark);
    return;
  }
  const r = l.widths[l.widths.length - 1]! * 0.55;
  const paw = oval(to(r * 0.5, 0).x, to(r * 0.5, 0).y, r * 1.05, r * 0.85, 16);
  furWash(d, paw, to(0, -r * 0.4), () => l.dir, 4200 + Math.round(end.x), 24, dark, 3);
  pen.stroke(closed(paw).slice(4), 0.8, LINE, dark ? 0.55 : 0.8, false);
  clawsAt(d, to(r * 1.2, r * 0.1), l.dir + 0.35, r * 3, r * 0.42, 0.13, true);
}

function drawLimb(d: Draw, l: Limb, dark: boolean): void {
  const { pen } = d;
  const shape = roundLimb(l.joints, l.widths);
  const first = l.joints[0]!;
  const last = l.joints[l.joints.length - 1]!;
  const along = Math.atan2(last.y - first.y, last.x - first.x);
  furWash(d, shape, l.joints[1]!, () => along + 0.2, 4300 + Math.round(first.x * 7 + first.y), l.fore ? 70 : 110, dark, 5);
  if (!l.fore && !dark) pen.clipped(shape, () => glaze(pen.ctx, first.x + 8, first.y - 4, 24, 18, 0, M.furLit, 0.45));
  // Open at the root, where the limb grows out of the trunk: no seam across the body.
  if (!dark) rimLight(d, shape, 0.35);
  pen.stroke(shape.slice(4, shape.length - 9), 0.9, LINE, dark ? 0.5 : 0.8, false);
  furEdge(d, shape, PUP.on ? 50 : 22, PUP.on ? 6 : 4, 4400 + Math.round(first.x), dark ? M.furDeep : PUP.on ? M.grey : M.furMid, 0.15, 0.85);
  foot(d, l, dark);
}

function drawTail(d: Draw, tail: readonly Pt[]): void {
  const { pen } = d;
  const shape = roundLimb(tail, [15, 11, 7, 3]);
  const along = Math.atan2(tail[3]!.y - tail[0]!.y, tail[3]!.x - tail[0]!.x);
  furWash(d, shape, tail[1]!, () => along, 4500, 70, false, 6);
  // The black tip: the last fifth of its length.
  const a = tail[2]!;
  const b = tail[3]!;
  const tip = roundLimb([pt(a.x + (b.x - a.x) * 0.45, a.y + (b.y - a.y) * 0.45), b], [6.4, 3]);
  pen.fill(tip, M.tip, 1);
  hairs(d, tip, 30, 4510, 5, () => along, DARK_TONES, 0.5);
  pen.stroke(closed(shape), 0.8, LINE, 0.8, false);
  furEdge(d, shape, PUP.on ? 70 : 30, PUP.on ? 6 : 4, 4520, PUP.on ? M.grey : M.furMid);
}

const unit = (a: Pt, b: Pt): Pt => {
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return pt((b.x - a.x) / l, (b.y - a.y) / l);
};

function drawTrunk(d: Draw, rig: Rig): void {
  const { pen } = d;
  const { ctx } = pen;
  const widths = PUP.on ? rig.widths.map((w) => w * 1.18) : rig.widths;
  const shape = roundLimb(rig.spine, widths);
  const n = rig.spine.length;
  const back = (i: number): Pt => {
    const v = unit(rig.spine[Math.max(0, i - 1)]!, rig.spine[Math.min(n - 1, i + 1)]!);
    return pt(v.y, -v.x);
  };
  const toRump = Math.atan2(rig.spine[0]!.y - rig.spine[n - 1]!.y, rig.spine[0]!.x - rig.spine[n - 1]!.x);
  furWash(d, shape, rig.spine[2]!, () => toRump, 4600, 900, false, 8);
  pen.clipped(shape, () => {
    // The belly: thinly furred and paler, the darker skin showing low down; the back in its own shade.
    for (let i = 1; i < n; i++) {
      const p = rig.spine[i]!;
      const bk = back(i);
      const w = widths[i]! / 2;
      glaze(ctx, p.x - bk.x * w * 0.75, p.y - bk.y * w * 0.75, w * 0.7, w * 0.95, Math.atan2(bk.y, bk.x), M.belly, 0.55);
      glaze(ctx, p.x + bk.x * w * 0.8, p.y + bk.y * w * 0.8, w * 0.45, w * 0.9, Math.atan2(bk.y, bk.x), M.furDeep, 0.25);
    }
    const low = rig.spine[1]!;
    const bk = back(1);
    glaze(ctx, low.x - bk.x * widths[1]! * 0.32, low.y - bk.y * rig.widths[1]! * 0.32, 12, 26, Math.atan2(bk.y, bk.x), M.skin, 0.45);
    if (PUP.on) glaze(ctx, rig.spine[2]!.x, rig.spine[2]!.y, 60, 60, 0, M.cream, 0.3);
  });
  // Nine thin dark bands across the lower back, broken, fading down the flank (faint on a pup).
  pen.clipped(shape, () => {
    for (let k = 0; k < 9; k++) {
      const u = 0.06 + k * 0.058;
      const fi = u * (n - 1);
      const i0 = Math.floor(fi);
      const a = rig.spine[i0]!;
      const b = rig.spine[Math.min(n - 1, i0 + 1)]!;
      const f = fi - i0;
      const c = pt(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
      const w = (widths[i0]! + (widths[Math.min(n - 1, i0 + 1)]! - widths[i0]!) * f) / 2;
      const bk = back(i0);
      const v = pt(-bk.y, bk.x);
      const from = pt(c.x + bk.x * w * 1.02, c.y + bk.y * w * 1.02);
      const to = pt(c.x + bk.x * w * 0.5, c.y + bk.y * w * 0.5);
      const mid = pt((from.x + to.x) / 2 + v.x * 2, (from.y + to.y) / 2 + v.y * 2);
      pen.hair([from, mid, to], 3.2, M.band, PUP.on ? 0.2 : 0.62);
      pen.hair([pt(from.x + v.x * 2.4, from.y + v.y * 2.4), pt(mid.x + v.x * 2, mid.y + v.y * 2)], 1.2, M.band, PUP.on ? 0.12 : 0.35);
    }
  });
  hairs(d, shape, 120, 4610, 5, () => toRump + 0.3, CREAM_TONES, 0.4);
  rimLight(d, shape, 0.45);
  pen.stroke(closed(shape), 1.05, LINE, 0.85, false);
  furEdge(d, shape, PUP.on ? 420 : 200, PUP.on ? 8 : 5, 4620, PUP.on ? M.grey : M.furMid);
  if (PUP.on) furEdge(d, shape, 160, 6, 4630, M.cream);
}

/** Whether the body being painted is a pup's: rounder, fluffier, its bands faint (set only while baking MEERKAT_PUP). */
const PUP = { on: false };

export function drawMeerkatBody(d: Draw, pose: MeerkatPose): void {
  const rig = RIGS[pose];
  drawTail(d, rig.tail);
  drawLimb(d, rig.farHind, true);
  drawLimb(d, rig.farFore, true);
  drawTrunk(d, rig);
  drawLimb(d, rig.nearHind, false);
  drawLimb(d, rig.nearFore, false);
}

/** The forepaw of the near arm (held meals sit here), body art units. */
export const pawOf = (pose: MeerkatPose): Pt => RIGS[pose].nearFore.joints[2]!;

/** The pup: the same rig, painted rounder and fluffier. */
export const MEERKAT_PUP: SpriteArt<MeerkatPose> = {
  frame: 480, res: 2.2, poses: ['crouch', 'four', 'pounce', 'dig'],
  draw(d: Draw, pose: MeerkatPose): void {
    PUP.on = true;
    try {
      drawMeerkatBody(d, pose);
    } finally {
      PUP.on = false;
    }
  },
};

export const MEERKAT_BODY: SpriteArt<MeerkatPose> = {
  frame: 480, res: 3, poses: ['sit', 'stand', 'four', 'dig', 'pounce', 'crouch'], draw: drawMeerkatBody,
};
