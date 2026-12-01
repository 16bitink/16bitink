import { type Draw, oval, pt } from '../../../src/art/kit';
import type { Pt } from '../../../src/art/pen';
import { grizzle, mottle, tufts } from './coat';
import { MOUTH, paintHead, skullAt } from './mongooseHead';
import { drawLeg, drawTail, foreLeg, hindLeg } from './mongooseParts';
import { glazeIn, place, underline, wash } from './paint';

/**
 * The Indian grey mongoose (Urva edwardsii), side on, painted: long and
 * low but muscular (a deep chest, a strong haunch, a thick neck), the coat
 * grizzled grey-brown — every hair ticked dark and pale over layered washes
 * — paler and buffer underneath, the legs darker; a pointed face with a
 * reddish muzzle and a dark nose, small rounded ears set low, an amber-red
 * eye with a long horizontal pupil; a long bushy tail with a paler tip,
 * arched high when it faces a snake. Drawn facing right in its own units
 * (the ground at y 0); the shots mirror it to face the cobra.
 *
 * Parts: mongooseHead.ts (the head), mongooseParts.ts (legs and tail),
 * coat.ts (the fur).
 */

export interface MonPose {
  readonly hip: Pt;
  readonly shoulder: Pt;
  /** The middle of the skull, and its turn (radians, + nose down). */
  readonly head: Pt;
  readonly tilt: number;
  /** Where each paw's toes are. */
  readonly fore: Pt;
  readonly foreFar: Pt;
  readonly hind: Pt;
  readonly hindFar: Pt;
  /** The tail: 0 straight back .. 1 arched high; how bushy (1 sleek .. 1.5 fluffed). */
  readonly tail: number;
  readonly fluff: number;
  /** The jaws: 0 shut .. 1 wide. */
  readonly jaw: number;
  /** The near eye's lid: 0 open, 0.4 narrowed (wary), 1 shut (the wink). */
  readonly lid: number;
  /** The ears: 0 up .. 1 flattened back. */
  readonly ears: number;
  /** The back's arch above the line from hip to shoulder. */
  readonly arch: number;
}

/** Crouched to spring, tail fluffed up, staring at the snake. */
export const CROUCH: MonPose = {
  hip: pt(-112, -90), shoulder: pt(56, -78), head: pt(140, -108), tilt: -0.08,
  fore: pt(90, 0), foreFar: pt(58, 0), hind: pt(-74, 0), hindFar: pt(-110, 0),
  tail: 0.95, fluff: 1.3, jaw: 0, lid: 0, ears: 0, arch: 18,
};

/** Springing back from a strike: off the ground, legs tucked, body bunched. */
export const DODGE: MonPose = {
  hip: pt(-104, -150), shoulder: pt(52, -166), head: pt(132, -206), tilt: -0.35,
  fore: pt(80, -100), foreFar: pt(54, -106), hind: pt(-60, -90), hindFar: pt(-94, -96),
  tail: 1, fluff: 1.35, jaw: 0, lid: 0, ears: 0.3, arch: 28,
};

/** Flying forward at the snake's head, jaws open, body stretched out. */
export const LUNGE: MonPose = {
  hip: pt(-130, -120), shoulder: pt(60, -136), head: pt(152, -132), tilt: 0.38,
  fore: pt(124, -66), foreFar: pt(102, -80), hind: pt(-210, -56), hindFar: pt(-232, -72),
  tail: 0.3, fluff: 1.2, jaw: 1, lid: 0, ears: 0.6, arch: 6,
};

/** Low and wary: body sunk, head low, ears back, the eye narrowed. */
export const WARY: MonPose = {
  hip: pt(-116, -80), shoulder: pt(54, -62), head: pt(138, -66), tilt: 0.05,
  fore: pt(92, 0), foreFar: pt(62, 0), hind: pt(-84, 0), hindFar: pt(-118, 0),
  tail: 0.55, fluff: 1.4, jaw: 0, lid: 0.45, ears: 1, arch: 24,
};

/** Running flat out: stretched, both pairs of legs reaching. */
export const RUN: MonPose = {
  hip: pt(-120, -92), shoulder: pt(60, -92), head: pt(150, -104), tilt: 0.05,
  fore: pt(140, -16), foreFar: pt(116, -4), hind: pt(-196, -12), hindFar: pt(-172, -2),
  tail: 0.15, fluff: 1, jaw: 0, lid: 0, ears: 0.7, arch: 4,
};

const mixPt = (a: Pt, b: Pt, u: number): Pt => pt(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u);
const mixN = (a: number, b: number, u: number): number => a + (b - a) * u;

export function mixPose(a: MonPose, b: MonPose, u: number): MonPose {
  return {
    hip: mixPt(a.hip, b.hip, u), shoulder: mixPt(a.shoulder, b.shoulder, u), head: mixPt(a.head, b.head, u), tilt: mixN(a.tilt, b.tilt, u),
    fore: mixPt(a.fore, b.fore, u), foreFar: mixPt(a.foreFar, b.foreFar, u), hind: mixPt(a.hind, b.hind, u), hindFar: mixPt(a.hindFar, b.hindFar, u),
    tail: mixN(a.tail, b.tail, u), fluff: mixN(a.fluff, b.fluff, u), jaw: mixN(a.jaw, b.jaw, u), lid: mixN(a.lid, b.lid, u),
    ears: mixN(a.ears, b.ears, u), arch: mixN(a.arch, b.arch, u),
  };
}

/** The same pose with some fields changed. */
export const posed = (p: MonPose, change: Partial<MonPose>): MonPose => ({ ...p, ...change });

/** The middle of the mouth, between the jaws, in the mongoose's own units (for placing a bite). */
export function mouthOf(p: MonPose): Pt {
  return place(p.head, p.tilt, MOUTH(p.jaw));
}

/** The head alone (`upper`: skull and upper jaw, drawn over a snake held in the bite). */
export function drawHead(d: Draw, p: MonPose, seed: number, part: 'all' | 'under' | 'upper' = 'all'): void {
  paintHead(d, p.head, p.tilt, p, seed, part);
}

// ---------------------------------------------------------------- the body

function bodyShapes(p: MonPose, uppers: readonly Pt[][]): { shapes: Pt[][]; back: Pt[]; belly: Pt[]; rump: Pt } {
  const rump = pt(p.hip.x - 40, p.hip.y + 2);
  const mid = pt((p.hip.x + p.shoulder.x) / 2, (p.hip.y + p.shoulder.y) / 2 - p.arch);
  const neck = place(p.head, p.tilt, pt(-36, 8));
  const keys = [rump, p.hip, mid, p.shoulder, neck];
  const spine: Pt[] = [];
  for (let i = 0; i < keys.length - 1; i++) for (let j = 0; j < 6; j++) spine.push(mixPt(keys[i]!, keys[i + 1]!, j / 6));
  spine.push(neck);
  const widths = [52, 80, 62, 78, 60];
  const w = (i: number): number => {
    const u = (i / (spine.length - 1)) * (widths.length - 1);
    const k = Math.min(widths.length - 2, Math.floor(u));
    return widths[k]! + (widths[k + 1]! - widths[k]!) * (u - k);
  };
  const top: Pt[] = [];
  const bot: Pt[] = [];
  spine.forEach((q, i) => {
    const b = spine[Math.min(spine.length - 1, i + 1)]!;
    const f = spine[Math.max(0, i - 1)]!;
    const dl = Math.hypot(b.x - f.x, b.y - f.y) || 1;
    const n = pt((b.y - f.y) / dl, -(b.x - f.x) / dl);
    top.push(pt(q.x + (n.x * w(i)) / 2, q.y + (n.y * w(i)) / 2));
    bot.push(pt(q.x - (n.x * w(i)) / 2, q.y - (n.y * w(i)) / 2));
  });
  const shapes = [
    [...top, ...[...bot].reverse()], oval(rump.x, rump.y, 32, 29, 16), oval(p.hip.x + 2, p.hip.y + 6, 45, 42, 18),
    oval(p.shoulder.x - 4, p.shoulder.y + 14, 42, 42, 18), oval(neck.x, neck.y, 34, 33, 16), ...uppers,
  ];
  return { shapes, back: top, belly: bot, rump };
}

const COAT_TONES = ['#4f463a', '#948468', '#86694a', '#a09581', '#3f382f', '#7d6a52'];

/** The whole mongoose. `head: 'under'` draws only the lower jaw (the caller draws the rest over a snake); 'none' no head. */
export function drawMongoose(d: Draw, p: MonPose, seed: number, head: 'all' | 'under' | 'none' = 'all'): void {
  const hind = hindLeg(p.hip, p.hind);
  const fore = foreLeg(p.shoulder, p.fore);
  const body = bodyShapes(p, [hind.upper, fore.upper]);
  drawTail(d, p, pt(body.rump.x - 2, body.rump.y - 10), seed + 11);
  drawLeg(d, hindLeg(pt(p.hip.x - 8, p.hip.y - 6), p.hindFar), true, seed + 21);
  drawLeg(d, foreLeg(pt(p.shoulder.x - 10, p.shoulder.y - 4), p.foreFar), true, seed + 22);
  drawLeg(d, hind, false, seed + 41);
  drawLeg(d, fore, false, seed + 42);
  const { shapes } = body;
  const all = head === 'all' ? [...shapes, skullAt(p.head, p.tilt, p.jaw)] : shapes;
  underline(d, all, 1.7, '#211b16');
  wash(d, shapes, [[0, '#5c5243'], [0.35, '#7e715c'], [0.68, '#a8987b'], [1, '#c4b28e']]);
  mottle(d, shapes, 40, seed + 30, 30, COAT_TONES, 0.2);
  const axis = Math.atan2(p.shoulder.y - p.hip.y, p.shoulder.x - p.hip.x);
  const midTop = pt((p.hip.x + p.shoulder.x) / 2, (p.hip.y + p.shoulder.y) / 2 - p.arch - 20);
  // Countershading and form: the back darker and lit along its ridge, the belly pale and in shade, the haunch and the shoulder round.
  glazeIn(d, shapes, midTop, 150, 16, axis, '#3a332a', 0.3);
  glazeIn(d, shapes, pt(midTop.x - 10, midTop.y - 6), 130, 7, axis, '#f3ead6', 0.22);
  glazeIn(d, shapes, pt((p.hip.x + p.shoulder.x) / 2, (p.hip.y + p.shoulder.y) / 2 + 30), 130, 14, axis, '#d8cbb0', 0.4);
  glazeIn(d, shapes, pt(p.hip.x - 4, p.hip.y - 10), 42, 30, 0, '#f3ead6', 0.16);
  glazeIn(d, shapes, pt(p.hip.x - 22, p.hip.y + 40), 28, 30, 0, '#2a231c', 0.32);
  glazeIn(d, shapes, pt(p.shoulder.x + 6, p.shoulder.y - 4), 34, 24, 0, '#f3ead6', 0.12);
  glazeIn(d, shapes, pt(p.shoulder.x - 18, p.shoulder.y + 44), 22, 28, 0, '#2a231c', 0.3);
  // The ribs' curve behind the shoulder, a faint shade.
  glazeIn(d, shapes, pt(p.shoulder.x - 60, p.shoulder.y + 22), 36, 26, 0, '#3a332a', 0.14);
  const back = axis + Math.PI;
  // The coat combed back, the hairs on the flanks sloping down over the body's round.
  const spineY = (x: number): number => p.hip.y + ((x - p.hip.x) / ((p.shoulder.x - p.hip.x) || 1)) * (p.shoulder.y - p.hip.y) - p.arch * 0.6;
  grizzle(d, shapes, seed + 31, (x, y) => back + 0.05 - Math.max(-0.2, Math.min(0.5, (y - spineY(x)) / 70)) * Math.sign(Math.cos(back)) * -1, 3000);
  // The thigh's front edge and the elbow, thin interior lines.
  d.pen.hair(hind.upper.slice(0, 7), 1, '#211b16', 0.35);
  d.pen.hair(fore.upper.slice(7, 12), 0.9, '#211b16', 0.3);
  tufts(d, body.back, 2, seed + 33, 8, back - 0.25, ['#5a5246', '#8a806f', '#b3a892'], 1.1);
  tufts(d, body.belly.slice(3, -3), 2, seed + 34, 8, back + 0.9, ['#a39784', '#cfc4ae'], 1.1);
  if (head === 'all') drawHead(d, p, seed + 51);
  else if (head === 'under') drawHead(d, p, seed + 51, 'under');
}
