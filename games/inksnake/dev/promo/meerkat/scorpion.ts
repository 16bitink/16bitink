import { closed, cub, type Draw, oval, pt } from '../../../src/art/kit';
import { PAPER_FILL } from '../../../src/art/palette';
import type { Pt } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { rgba } from '../../../src/art/wash';
import type { SpriteArt } from '../../../src/art/types';
import { jointedLimb } from '../badger/badgerPaint';

/**
 * A big yellow-brown Kalahari scorpion side on, facing +x, its origin at
 * the middle of its body, its feet on y = FEET: a glossy segmented body,
 * eight walking legs (the far four darker), the pincers held forward, and
 * the thick tail of five segments arched up over the back to the bulb and
 * its curved stinger. No gore anywhere: with the stinger bitten off, the
 * tail simply ends in a clean pale cap.
 *
 *   'side'    walking, the tail up, pincers forward
 *   'snipped' the same without the stinger
 *   'alarm'   pincers thrown up and open, the tail high (alarmed)
 *   'alarmSnipped' the same without the stinger
 *   'tip'     the stinger alone (bitten off, falling), origin at its middle
 */
export type ScorpionPose = 'side' | 'snipped' | 'alarm' | 'alarmSnipped' | 'tip';

export const FEET = 15;

export const S = {
  body: '#b9853c', lit: '#e8c06e', mid: '#9a6a2a', deep: '#5c3c16', seam: '#3c260e', bulb: '#c27a34', sting: '#2a190b',
  leg: '#cfa45c', legDeep: '#8e6830', claw: '#b07834', clawTip: '#4a2c12', eye: '#120a05', cap: '#e8d2a0', line: '#24160a',
} as const;

/** The tail's joints from the rear of the body to the bulb, for a calm or an alarmed tail. */
const TAIL: readonly Pt[] = [pt(-30, -2), pt(-43, -12), pt(-50, -30), pt(-46, -48), pt(-34, -60), pt(-18, -64)];
const TAIL_HIGH: readonly Pt[] = [pt(-30, -2), pt(-40, -16), pt(-42, -36), pt(-36, -56), pt(-22, -70), pt(-6, -72)];
const TAIL_W = [12, 11, 10.5, 10, 10, 9.5];

/** Where the stinger joins the tail (the bulb's root) and which way the tail runs there. */
export function stingerRoot(alarm: boolean): { readonly at: Pt; readonly dir: number } {
  const t = alarm ? TAIL_HIGH : TAIL;
  const a = t[t.length - 2]!;
  const b = t[t.length - 1]!;
  return { at: b, dir: Math.atan2(b.y - a.y, b.x - a.x) };
}

function chitin(d: Draw, shape: readonly Pt[], lit: Pt, base: string = S.body, gloss = 0.7): void {
  const { pen } = d;
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  pen.fill(shape, base, 1);
  pen.clipped(shape, () => {
    const g = pen.ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, rgba(S.lit, 0.65));
    g.addColorStop(0.5, rgba(base, 0));
    g.addColorStop(1, rgba(S.deep, 0.75));
    pen.ctx.fillStyle = g;
    pen.ctx.fillRect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2);
    glaze(pen.ctx, lit.x, lit.y, Math.max(2, (x1 - x0) * 0.3), Math.max(1, (y1 - y0) * 0.16), 0, '#fff6dc', gloss);
  });
}

/**
 * One walking leg in three clear segments: from the hip on the body's side
 * up to the knee, down the shin to the ankle, the short foot to the sand,
 * each joint a pale band and a dark dot; `dark` for the far side.
 */
function leg(d: Draw, hip: Pt, knee: Pt, ankle: Pt, foot: Pt, dark: boolean): void {
  const { pen } = d;
  const segs: readonly (readonly [Pt, Pt, number, number])[] = [[hip, knee, 3.6, 3], [knee, ankle, 3, 2.2], [ankle, foot, 2.1, 1]];
  for (const [a, b, w0, w1] of segs) {
    const seg = jointedLimb([a, pt((a.x + b.x) / 2, (a.y + b.y) / 2), b], [w0, (w0 + w1) / 2, w1]);
    pen.fill(seg, dark ? S.legDeep : S.leg, 1);
    pen.clipped(seg, () => glaze(pen.ctx, (a.x + b.x) / 2, (a.y + b.y) / 2 - 0.8, Math.hypot(b.x - a.x, b.y - a.y) * 0.45, 1.1, Math.atan2(b.y - a.y, b.x - a.x), dark ? S.mid : '#fff0c8', dark ? 0.25 : 0.6));
    pen.stroke(closed(seg), 0.45, S.line, dark ? 0.55 : 0.85, false);
  }
  for (const j of [knee, ankle]) {
    pen.dot(j.x, j.y, 1.5, dark ? S.mid : S.lit, 0.9);
    pen.dot(j.x, j.y + 0.4, 0.7, S.deep, dark ? 0.5 : 0.85);
  }
}

/**
 * Four pairs of legs from the sides of the body, evenly spaced and fanned
 * symmetrically: the front two pairs reach forward, the back two back, each
 * far leg parallel to its near partner, a little up and behind it.
 */
function legs(d: Draw, dark: boolean): void {
  const off = dark ? pt(-1.5, -3) : pt(0, 0);
  const spread = dark ? 0.82 : 1;
  const HIPS = [14, 7, -3, -11];
  // Knee, ankle and foot from the hip, for the front pair; the others fan from it.
  const fan = [1, 0.45, -0.45, -1];
  HIPS.forEach((hx, i) => {
    const f = fan[i]!;
    const hip = pt(hx + off.x, 2 + off.y);
    // The thigh out sideways and a little up, the shin steeply down: an arch per leg, no crossing.
    const knee = pt(hip.x + (5 + 9 * Math.abs(f)) * Math.sign(f) * spread, -4.5 + off.y);
    const ankle = pt(hip.x + (8 + 16 * Math.abs(f)) * Math.sign(f) * spread, 8 + off.y * 0.6);
    const foot = pt(hip.x + (10 + 21 * Math.abs(f)) * Math.sign(f) * spread, FEET + off.y * 0.3);
    leg(d, hip, knee, ankle, foot, dark);
  });
}

/** A pincer arm from the front of the body, raised by `lift` radians, the fingers apart by `open`. */
function pedipalp(d: Draw, lift: number, open: number, dark: boolean): void {
  const { pen } = d;
  const root = pt(24, 1);
  const r = (p: Pt): Pt => pt(root.x + (p.x - root.x) * Math.cos(lift) - (p.y - root.y) * Math.sin(lift), root.y + (p.x - root.x) * Math.sin(lift) + (p.y - root.y) * Math.cos(lift));
  const off = dark ? pt(2, -7) : pt(0, 0);
  const o = (p: Pt): Pt => r(pt(p.x + off.x, p.y + off.y));
  const arm = jointedLimb([o(pt(24, 1)), o(pt(36, 7)), o(pt(46, 2))], [5, 4.6, 5]);
  chitin(d, arm, o(pt(36, 4)), dark ? S.mid : S.claw, dark ? 0.2 : 0.5);
  pen.stroke(closed(arm), 0.6, S.line, 0.85, false);
  // The hand: a swollen oval, the fixed finger along its top, the movable one under it.
  const handShape = oval(0, 0, 11.5, 7.2, 20).map((p) => o(pt(57 + p.x, p.y)));
  chitin(d, handShape, o(pt(54, -2.6)), dark ? S.mid : S.claw, dark ? 0.25 : 0.8);
  pen.stroke(closed(handShape), 0.7, S.line, 0.9, false);
  const fixed = [o(pt(65, -4.5)), o(pt(74, -5)), o(pt(81, -2)), o(pt(75, -1.6)), o(pt(66, -0.5))];
  const mov = [o(pt(65, 2)), o(pt(73, 2.5 + open)), o(pt(80, 1 + open * 1.2)), o(pt(74, 4.8 + open)), o(pt(65, 5.4))];
  for (const f of [fixed, mov]) {
    pen.fill(f, dark ? S.mid : S.claw, 1);
    pen.fill(f.slice(1, 4), S.clawTip, 0.8);
    pen.stroke(closed(f), 0.5, S.line, 0.9, false);
  }
}

function body(d: Draw): void {
  const { pen } = d;
  const shape = [...cub(pt(-32, 0), pt(-30, -9), pt(-10, -11), pt(10, -10), 10), ...cub(pt(10, -10), pt(20, -10), pt(28, -6), pt(28, 0), 6).slice(1), ...cub(pt(28, 0), pt(24, 5), pt(0, 6), pt(-32, 0), 10).slice(1)];
  chitin(d, shape, pt(-2, -8), S.body, 0.75);
  // The segment seams over the back, the carapace's front edge, the eyes on top.
  for (let i = 0; i < 7; i++) {
    const x = -26 + i * 5.2;
    pen.hair([pt(x, -10.4), pt(x - 1, -4), pt(x - 0.6, 3)], 0.6, S.seam, 0.7);
    glaze(pen.ctx, x + 2.4, -8.5, 2.2, 1, 0, '#fff6dc', 0.5);
  }
  pen.hair([pt(10, -10), pt(9, -2), pt(10, 4)], 0.7, S.seam, 0.75);
  pen.fill(oval(18, -9.6, 1.6, 1.2, 10), S.eye, 1);
  pen.dot(17.6, -10, 0.45, PAPER_FILL, 0.9);
  pen.stroke(closed(shape), 0.9, S.line, 0.95, false);
}

function tail(d: Draw, joints: readonly Pt[], sting: boolean): void {
  const { pen } = d;
  // Segment by segment, each a little bead of chitin, joints pinched.
  for (let i = 0; i + 1 < joints.length; i++) {
    const a = joints[i]!;
    const b = joints[i + 1]!;
    const seg = jointedLimb([a, pt((a.x + b.x) / 2, (a.y + b.y) / 2), b], [TAIL_W[i]! * 0.82, TAIL_W[i]!, TAIL_W[i + 1]! * 0.82]);
    const n = Math.atan2(b.y - a.y, b.x - a.x) - Math.PI / 2;
    chitin(d, seg, pt((a.x + b.x) / 2 + Math.cos(n) * 2.5, (a.y + b.y) / 2 + Math.sin(n) * 2.5), S.body, 0.7);
    pen.hair([pt((a.x + b.x) / 2 + Math.cos(n) * 3, (a.y + b.y) / 2 + Math.sin(n) * 3), pt((a.x * 0.2 + b.x * 0.8) + Math.cos(n) * 2, (a.y * 0.2 + b.y * 0.8) + Math.sin(n) * 2)], 0.5, S.seam, 0.5);
    pen.stroke(closed(seg), 0.7, S.line, 0.9, false);
  }
  const end = joints[joints.length - 1]!;
  const prev = joints[joints.length - 2]!;
  const dir = Math.atan2(end.y - prev.y, end.x - prev.x);
  if (sting) stinger(d, end, dir);
  else {
    // The clean end where the stinger was: a pale cap, no wound.
    const cap = oval(end.x, end.y, 3.6, 3.2, 12);
    pen.fill(cap, S.cap, 1);
    pen.stroke(closed(cap), 0.6, S.line, 0.8, false);
  }
}

/** The bulb and its curved, dark-tipped stinger, from the end of the tail at `root` running along `dir`. */
export function stinger(d: Draw, root: Pt, dir: number): void {
  const { pen } = d;
  const c = Math.cos(dir);
  const s = Math.sin(dir);
  const to = (x: number, y: number): Pt => pt(root.x + x * c - y * s, root.y + x * s + y * c);
  const bulb = [...cub(to(-1, -4), to(4, -7), to(11, -6), to(13, -1), 8), ...cub(to(13, -1), to(13, 4), to(6, 6), to(-1, 4), 8).slice(1)];
  chitin(d, bulb, to(6, -4), S.bulb, 0.8);
  pen.stroke(closed(bulb), 0.7, S.line, 0.95, false);
  // The aculeus curling down and back under the bulb.
  const sting = [to(11, -2), ...cub(to(13, -1), to(19, 1), to(20, 6), to(17, 11), 8), ...cub(to(17, 11), to(17, 6), to(14, 3), to(10, 2), 6).slice(1)];
  pen.fill(sting, S.sting, 1);
  pen.hair([to(14, -0.5), to(18, 2), to(18.5, 6)], 0.5, '#8a6a4a', 0.7);
  pen.stroke(closed(sting), 0.5, S.line, 1, false);
}

function drawScorpion(d: Draw, pose: ScorpionPose): void {
  if (pose === 'tip') {
    stinger(d, pt(-8, 0), 0);
    return;
  }
  const alarm = pose === 'alarm' || pose === 'alarmSnipped';
  const sting = pose === 'side' || pose === 'alarm';
  legs(d, true);
  pedipalp(d, alarm ? -0.75 : -0.05, alarm ? 3.5 : 0.8, true);
  tail(d, alarm ? TAIL_HIGH : TAIL, sting);
  body(d);
  legs(d, false);
  pedipalp(d, alarm ? -0.6 : 0.05, alarm ? 3.5 : 0.8, false);
}

export const SCORPION: SpriteArt<ScorpionPose> = { frame: 180, res: 5, poses: ['side', 'snipped', 'alarm', 'alarmSnipped', 'tip'], draw: drawScorpion };
