import { type Pt } from '../../../../src/art/pen';
import { curve, smoothLoop } from '../../seal/art/paint';
import { hair, hatch, INK, inkFor, type Ink, line, outline, PAPER_FILL, shadeIn, wash } from './ink';

/**
 * Ben Franklin in the game's pen (ink.ts), so he sits in the same world as the birds: an ink outline that
 * swells and thins, flat washes over paper, hatching on the shadow side, fine lines for folds, hair and age.
 * Dressed and aged to his famous portraits: an older, round face, small round spectacles, a bald crown with
 * long grey hair to the shoulders, a brown coat and waistcoat, a white cravat. Two poses:
 *
 * - 'write': seated behind a desk, writing with a white quill on a sheet of paper, one eyebrow up;
 * - 'palm': a facepalm, his bent arm up beside his face, the hand flat over his brow and eyes, the
 *   spectacles knocked askew.
 *
 * Own units: the head 100 tall at 0,0; the coat runs down to y ≈ 440.
 */

export type FranklinMood = 'smile' | 'strain' | 'oh' | 'smirk';

export interface Franklin {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly pose: 'write' | 'palm';
  /** -1 looking left .. 1 looking right. */
  readonly turn: number;
  readonly mood: FranklinMood;
  readonly blink: number;
  /** 0 .. 1: how far the line under the quill has run. */
  readonly write: number;
  /** Looking down (+) or up. */
  readonly down?: number;
  readonly boil: number;
}

const COAT = '#7a5236';
const WAISTCOAT = '#a8804e';
const SKIN = '#eec2a0';
const HAIR = '#b9b4ac';
const LINEN = '#f3eee2';
/** The head drawn a little larger than the body's units, low on the collar (a short, thick neck). */
const HEAD_K = 1.3;
const HEAD_DROP = 4;

const sub = (a: Pt, b: Pt): Pt => ({ x: a.x - b.x, y: a.y - b.y });
const unit = (v: Pt): Pt => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};
const at = (p: Pt, d: Pt, k: number): Pt => ({ x: p.x + d.x * k, y: p.y + d.y * k });
const ring = (cx: number, cy: number, rx: number, ry: number, n = 20, a = 0): Pt[] =>
  [...Array(n).keys()].map((i) => {
    const t = (i / n) * Math.PI * 2;
    const x = Math.cos(t) * rx;
    const y = Math.sin(t) * ry;
    return { x: cx + x * Math.cos(a) - y * Math.sin(a), y: cy + x * Math.sin(a) + y * Math.cos(a) };
  });
const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];

// ---------------------------------------------------------------- coat

function coat(k: Ink): void {
  const body = smoothLoop([
    { x: -30, y: 66 }, { x: -96, y: 84 }, { x: -124, y: 120 }, { x: -118, y: 230 }, { x: -110, y: 330 }, { x: -120, y: 440 }, { x: 0, y: 452 }, { x: 120, y: 440 }, { x: 110, y: 330 }, { x: 118, y: 230 }, { x: 124, y: 120 }, { x: 96, y: 84 }, { x: 30, y: 66 }, { x: 0, y: 80 },
  ], 5);
  wash(k, body, COAT, 0.8);
  // The waistcoat in the coat's opening, a row of buttons.
  const vest = smoothLoop([{ x: -44, y: 92 }, { x: 44, y: 92 }, { x: 52, y: 250 }, { x: 30, y: 340 }, { x: 0, y: 350 }, { x: -30, y: 340 }, { x: -52, y: 250 }], 4);
  wash(k, vest, WAISTCOAT, 0.7);
  shadeIn(k, vest, box(10, 80, 70, 360), 5, 0.9, 1, 0.4);
  outline(k, vest, 2);
  for (const y of [140, 180, 220, 260, 300]) {
    const b = ring(2, y, 4.2, 4.2, 10);
    wash(k, b, '#d8b050', 0.95);
    outline(k, b, 1.4);
  }
  for (const s of [-1, 1]) {
    const lapel = smoothLoop([{ x: s * 30, y: 70 }, { x: s * 78, y: 92 }, { x: s * 70, y: 180 }, { x: s * 54, y: 330 }, { x: s * 44, y: 170 }], 4);
    wash(k, lapel, COAT, s < 0 ? 0.6 : 0.85);
    hair(k, curve({ x: s * 70, y: 110 }, { x: s * 60, y: 200 }, { x: s * 54, y: 300 }, 6), 1, INK, 0.5);
    outline(k, lapel, 2.2);
  }
  // The shadow side of the coat, folds at the waist and the arms' roots.
  shadeIn(k, body, box(60, 80, 140, 460), 5, 0.85, 1, 0.5);
  shadeIn(k, body, box(-140, 300, 140, 460), 6, -0.85, 1, 0.3);
  for (const [x0, y0, x1, y1] of [[-86, 320, -50, 336], [52, 336, 90, 316], [-66, 104, -86, 160], [68, 104, 88, 160]] as const) hair(k, [{ x: x0, y: y0 }, { x: x1, y: y1 }], 1.4, INK, 0.6);
  outline(k, body, 3);
  // The white cravat, loosely tied, its ends on the chest.
  const knot = smoothLoop([{ x: -32, y: 44 }, { x: 32, y: 44 }, { x: 40, y: 80 }, { x: 0, y: 94 }, { x: -40, y: 80 }], 4);
  wash(k, knot, '#d8d0c0', 0.25);
  outline(k, knot, 2);
  const ends = smoothLoop([{ x: -20, y: 80 }, { x: 20, y: 80 }, { x: 26, y: 130 }, { x: 6, y: 146 }, { x: -6, y: 146 }, { x: -26, y: 130 }], 4);
  wash(k, ends, '#d8d0c0', 0.3);
  for (const x of [-10, 0, 10]) hair(k, [{ x: x * 0.6, y: 86 }, { x, y: 136 }], 1, INK, 0.45);
  shadeIn(k, ends, box(4, 80, 30, 150), 3.5, 0.8, 0.9, 0.4);
  outline(k, ends, 2);
}

// ---------------------------------------------------------------- head

/** The long grey hair behind the head, falling from the temples past the ears to the shoulders. */
function hairBehind(k: Ink, turn: number): void {
  for (const s of [-1, 1]) {
    const back = s * turn > 0 ? 0.88 : 1;
    const outer: Pt[] = [];
    for (let i = 0; i <= 8; i++) {
      const v = i / 8;
      outer.push({ x: s * (36 + 26 * Math.sin(v * 1.9) * back + 5 * Math.sin(v * 13)), y: -34 + v * 122 });
    }
    const lock = smoothLoop([...outer, { x: s * 52, y: 96 }, { x: s * 44, y: 84 }, { x: s * 38, y: 98 }, { x: s * 32, y: 80 }, { x: s * 34, y: 40 }, { x: s * 33, y: 0 }, { x: s * 30, y: -30 }], 4);
    wash(k, lock, HAIR, 0.5);
    k.pen.clipped(lock, () => {
      for (let i = 0; i < 9; i++) {
        const o = i * 3.4;
        hair(k, curve({ x: s * (32 + o * 0.4), y: -30 }, { x: s * (50 + o * 0.5 + 6 * Math.sin(i * 1.7)), y: 30 }, { x: s * (38 + o * 0.7), y: 100 }, 8), 1.1, INK, 0.55);
      }
    });
    shadeIn(k, lock, box(s * 20, 30, s * 80, 110), 4, s * 0.8, 0.9, 0.35);
    outline(k, lock, 2);
  }
}

const SKULL = smoothLoop([
  { x: 0, y: -52 }, { x: 28, y: -47 }, { x: 39, y: -22 }, { x: 38, y: 8 }, { x: 28, y: 36 }, { x: 0, y: 50 }, { x: -28, y: 36 }, { x: -38, y: 8 }, { x: -39, y: -22 }, { x: -28, y: -47 },
], 5);

function eye(k: Ink, x: number, b: { turn: number; down: number; mood: FranklinMood; blink: number }): void {
  const y = -7;
  const wide = b.mood === 'oh' ? 1 : 0;
  const lid = Math.max(b.blink, b.mood === 'strain' ? 0.45 : 0);
  const [rx, ry] = [9.2, (4.4 + 2.4 * wide) * (1 - 0.8 * lid)];
  const shape = [...curve({ x: x - rx, y }, { x, y: y - ry * 2 }, { x: x + rx, y: y + 0.6 }, 8), ...curve({ x: x + rx, y: y + 0.6 }, { x, y: y + ry * 1.5 }, { x: x - rx, y }, 8)];
  k.pen.fill(shape, PAPER_FILL, 1);
  if (lid < 0.9) {
    k.pen.clipped(shape, () => {
      const ix = x + b.turn * 3.4;
      const iy = y + b.down * 2.4;
      k.pen.fill(ring(ix, iy, 5, 5, 12), '#6a4a2a', 0.9);
      k.pen.dot(ix, iy, 2.6, INK);
      k.pen.dot(ix - 1.5, iy - 1.7, 1.2, PAPER_FILL);
    });
  }
  line(k, shape.slice(0, 9), 2.4);
  hair(k, shape.slice(9), 1, INK, 0.5);
}

function mouth(k: Ink, mood: FranklinMood): void {
  if (mood === 'oh') {
    const o = ring(0, 32, 7.5, 9.5, 14);
    k.pen.fill(o, '#4a1c1c', 0.95);
    outline(k, o, 2);
  } else if (mood === 'strain') {
    const teeth = [{ x: -14, y: 25 }, { x: 14, y: 25 }, { x: 13, y: 36 }, { x: -13, y: 36 }];
    k.pen.fill(teeth, PAPER_FILL, 1);
    for (const x of [-7, 0, 7]) hair(k, [{ x, y: 26 }, { x, y: 35 }], 1, INK, 0.6);
    hair(k, [{ x: -13, y: 30.5 }, { x: 13, y: 30.5 }], 1, INK, 0.6);
    outline(k, teeth, 2.2);
  } else {
    const up = mood === 'smirk' ? 5 : 0;
    line(k, curve({ x: -13, y: 27 + up * 0.4 }, { x: 0, y: 38 - up }, { x: 14, y: 27 - up }, 8), 2.4);
    hair(k, curve({ x: -8, y: 37 }, { x: 0, y: 40 }, { x: 8, y: 37 }, 5), 1, INK, 0.5);
  }
}

/** The face: ears, the skull washed in skin, the shadow side hatched, eyes, brows, nose, mouth, the lines of age. */
function face(k: Ink, b: { turn: number; down: number; mood: FranklinMood; blink: number }): void {
  for (const s of [-1, 1]) {
    const ear = ring(s * 39 - b.turn * 4, -2, 6, 12, 14, s * 0.12);
    wash(k, ear, SKIN, 0.8);
    outline(k, ear, 1.8);
  }
  wash(k, SKULL, SKIN, 0.75);
  shadeIn(k, SKULL, box(14, -60, 50, 60), 4, 0.85, 1, 0.4);
  shadeIn(k, SKULL, box(-50, 30, 50, 60), 4, -0.6, 0.9, 0.3);
  // Rosy cheeks: a few short pink strokes.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) hair(k, [{ x: s * 18 + b.turn * 5 - 4 + i * 3, y: 12 + i }, { x: s * 18 + b.turn * 5 + i * 3, y: 18 + i }], 1.4, '#c0504a', 0.55);
  outline(k, SKULL, 3);
  const t = b.turn * 8;
  const dn = b.down * 5;
  const { ctx } = k.pen;
  ctx.save();
  ctx.translate(t, dn);
  eye(k, -17, b);
  eye(k, 17, b);
  const lift = b.mood === 'oh' ? 7 : 0;
  for (const s of [-1, 1]) {
    const tiltIn = b.mood === 'strain' ? 6 : b.mood === 'smirk' && s > 0 ? -7 : 0;
    line(k, curve({ x: s * 6, y: -17 - lift + tiltIn }, { x: s * 17, y: -26 - lift + tiltIn * 0.2 }, { x: s * 29, y: -18 - lift - tiltIn * 0.3 }, 8), 3.4, '#5a544c');
  }
  line(k, curve({ x: 4 + t * 0.3, y: -6 }, { x: 9 + t * 0.5, y: 8 }, { x: 8 + t * 0.4, y: 13 }, 6), 2);
  hair(k, curve({ x: -8, y: 13 }, { x: t * 0.4, y: 21 }, { x: 8, y: 13 }, 6), 1.6, INK, 0.9);
  mouth(k, b.mood);
  ctx.restore();
  // Age: brow lines, folds from the nose, a soft double chin.
  hair(k, [{ x: -22 + t, y: -36 }, { x: t, y: -38 }, { x: 22 + t, y: -36 }], 1.2, INK, 0.5);
  hair(k, [{ x: -16 + t, y: -43 }, { x: t, y: -45 }, { x: 16 + t, y: -43 }], 1.1, INK, 0.4);
  for (const s of [-1, 1]) hair(k, curve({ x: s * 12 + t, y: 14 }, { x: s * 19 + t, y: 24 }, { x: s * 17 + t, y: 34 }, 6), 1.2, INK, 0.5);
  hair(k, curve({ x: -20, y: 50 }, { x: 0, y: 58 }, { x: 20, y: 50 }, 6), 1.4, INK, 0.5);
  // The grey tufts over the ears (the crown stays bare).
  for (const s of [-1, 1]) {
    const tuft = smoothLoop([{ x: s * 32, y: -30 }, { x: s * 44, y: -22 }, { x: s * 46, y: 8 }, { x: s * 38, y: 18 }, { x: s * 36, y: -10 }], 4);
    wash(k, tuft, HAIR, 0.6);
    for (let i = 0; i < 4; i++) hair(k, [{ x: s * (35 + i * 2), y: -26 }, { x: s * (40 + i), y: 10 }], 1, INK, 0.6);
    outline(k, tuft, 1.8);
  }
}

/** Small round wire spectacles over the eyes; `askew` tips them and slides them down. */
function spectacles(k: Ink, turn: number, down: number, askew: number): void {
  const { ctx } = k.pen;
  ctx.save();
  ctx.translate(turn * 8, down * 5 + askew * 6);
  ctx.rotate(askew * 0.22);
  for (const x of [-17, 17]) {
    const lens = ring(x, -6, 11.5, 10, 18);
    k.pen.fill(lens, '#dfeef2', 0.25);
    hair(k, curve({ x: x - 6, y: -12 }, { x: x - 2, y: -14 }, { x: x + 3, y: -13 }, 4), 1.2, PAPER_FILL, 0.9);
    outline(k, lens, 2, '#3a2a18');
  }
  line(k, curve({ x: -6, y: -8 }, { x: 0, y: -12 }, { x: 6, y: -8 }, 4), 1.8, '#3a2a18');
  line(k, [{ x: -28.5, y: -7 }, { x: -38, y: -10 }], 1.8, '#3a2a18');
  line(k, [{ x: 28.5, y: -7 }, { x: 38, y: -10 }], 1.8, '#3a2a18');
  ctx.restore();
}

// ---------------------------------------------------------------- arms and hands

/** A coat sleeve bent at the elbow, a white shirt cuff at the wrist. Returns the forearm's direction. */
function sleeve(k: Ink, sh: Pt, el: Pt, wr: Pt, side: 1 | -1): Pt {
  const u = unit(sub(el, sh));
  const f = unit(sub(wr, el));
  const out = (n: Pt): Pt => (n.x * side >= 0 ? n : { x: -n.x, y: -n.y });
  const ou = out({ x: -u.y, y: u.x });
  const of = out({ x: -f.y, y: f.x });
  const bis = unit({ x: ou.x + of.x, y: ou.y + of.y });
  const outer = [at(sh, ou, 25), at(at(el, ou, 24), u, -14), at(el, bis, 25), at(at(el, of, 22), f, 14), at(wr, of, 18)];
  const inner = [at(wr, of, -18), at(at(el, of, -19), f, 22), at(el, bis, -12), at(at(el, ou, -20), u, -24), at(sh, ou, -22)];
  const shape = smoothLoop([...outer, ...inner], 5);
  wash(k, shape, COAT, 0.8);
  shadeIn(k, shape, [at(sh, ou, -40), at(sh, ou, -6), at(el, bis, -2), at(wr, of, -4), at(wr, of, -40), at(el, bis, -40)], 5, 0.85, 1, 0.5);
  for (const j of [-1, 0, 1]) hair(k, [at(at(el, bis, -14), f, 8 + j * 9), at(at(el, bis, 6), f, 2 + j * 12)], 1.3, INK, 0.6);
  outline(k, shape, 2.6);
  const cuff = ring(wr.x + f.x * 4, wr.y + f.y * 4, 11, 19, 16, Math.atan2(f.y, f.x));
  wash(k, cuff, LINEN, 0.6);
  outline(k, cuff, 1.8);
  return f;
}

/** A capsule of coat sleeve from `a` to `b`, `w` wide (the folded facepalm arm). */
function limb(k: Ink, a: Pt, b: Pt, w: number): void {
  const d = unit(sub(b, a));
  const n = { x: -d.y, y: d.x };
  const r = w / 2;
  const shape = smoothLoop([at(a, n, r), at(at(a, d, -r * 0.7), n, r * 0.6), at(a, d, -r), at(at(a, d, -r * 0.7), n, -r * 0.6), at(a, n, -r), at(b, n, -r * 0.92), at(at(b, d, r * 0.7), n, -r * 0.6), at(b, d, r), at(at(b, d, r * 0.7), n, r * 0.6), at(b, n, r * 0.92)], 4);
  wash(k, shape, COAT, 0.8);
  shadeIn(k, shape, [at(a, n, -r * 1.4), at(a, n, -r * 0.1), at(b, n, -r * 0.1), at(b, n, -r * 1.4)], 4, 0.8, 1, 0.5);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  for (const j of [0.3, 0.55]) hair(k, [at(at(a, d, len * j), n, -r), at(at(a, d, len * j + 10), n, r * 0.2)], 1.2, INK, 0.55);
  outline(k, shape, 2.4);
}

/** A skin shape: a flat wash, shade hatched on one side, an ink edge. */
function skin(k: Ink, shape: readonly Pt[], w = 2): void {
  wash(k, shape, SKIN, 0.8);
  const xs = shape.map((p) => p.x);
  const ys = shape.map((p) => p.y);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2;
  shadeIn(k, shape, box(mx, Math.min(...ys) - 5, Math.max(...xs) + 5, Math.max(...ys) + 5), 3.5, 0.85, 0.9, 0.35);
  outline(k, shape, w);
}

/** A hand curled round a quill (or resting on the paper). */
function hand(k: Ink, wr: Pt, f: Pt, side: 1 | -1, quill: boolean): void {
  const n = { x: -f.y * side, y: f.x * side };
  const base = at(wr, f, 14);
  if (quill) {
    const nib = at(at(base, n, -14), f, 40);
    const top = at(at(base, n, 70), f, -60);
    const vane = smoothLoop([nib, at(at(nib, n, 30), f, -40), at(top, n, 10), top, at(top, n, -12), at(at(nib, n, 16), f, -50)], 6);
    k.pen.fill(vane, PAPER_FILL, 1);
    for (let i = 1; i < 7; i++) {
      const p = { x: nib.x + ((top.x - nib.x) * (i + 2)) / 9, y: nib.y + ((top.y - nib.y) * (i + 2)) / 9 };
      hair(k, [p, at(at(p, n, 14), f, 6)], 1, INK, 0.45);
    }
    outline(k, vane, 1.8);
    line(k, [nib, top], 1.6);
  }
  skin(k, smoothLoop([at(base, n, -16), at(at(base, n, -18), f, 22), at(at(base, n, -6), f, 36), at(at(base, n, 12), f, 32), at(at(base, n, 17), f, 12), at(base, n, 14)], 4));
  for (const j of [-8, 0, 8]) hair(k, [at(at(base, n, j), f, 26), at(at(base, n, j + 2), f, 33)], 1.2, INK, 0.7);
  skin(k, smoothLoop([at(at(base, n, -12), f, 8), at(at(base, n, -22), f, 26), at(at(base, n, -14), f, 30), at(at(base, n, -6), f, 12)], 3), 1.6);
}

/** The facepalm, in the head's frame: the upper arm down and out, the elbow out, the forearm up beside the face. */
const PALM_SHOULDER: Pt = { x: 50, y: 82 };
const PALM_ELBOW: Pt = { x: 150, y: 152 };
const PALM_WRIST: Pt = { x: 52, y: 36 };

function palmArm(k: Ink): void {
  const [shoulder, elbow, wrist] = [PALM_SHOULDER, PALM_ELBOW, PALM_WRIST];
  limb(k, elbow, wrist, 25);
  // A round elbow over the two sleeves' ends, its outline round the outside of the bend, a crease inside.
  const out = Math.atan2(elbow.y - (shoulder.y + wrist.y) / 2, elbow.x - (shoulder.x + wrist.x) / 2);
  const disc = ring(elbow.x, elbow.y, 14, 14, 16);
  wash(k, disc, COAT, 0.85);
  hatch(k, disc, 4, 0.8, 1, 0.45);
  line(k, [...Array(9).keys()].map((i) => {
    const a = out - 1.25 + (2.5 * i) / 8;
    return { x: elbow.x + Math.cos(a) * 15, y: elbow.y + Math.sin(a) * 15 };
  }), 2.4);
  hair(k, curve({ x: elbow.x - 16, y: elbow.y - 18 }, { x: elbow.x - 6, y: elbow.y - 8 }, { x: elbow.x - 14, y: elbow.y + 2 }, 6), 1.4, INK, 0.7);
  const cuff = ring(wrist.x, wrist.y, 9, 15, 14, Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x));
  wash(k, cuff, LINEN, 0.6);
  outline(k, cuff, 1.8);
  palmOnFace(k, { x: 36, y: 22 });
}

/** An open hand pressed flat over the brow and eyes, fingers up and to the left, the heel at `heel`. */
function palmOnFace(k: Ink, heel: Pt): void {
  const { ctx } = k.pen;
  ctx.save();
  ctx.translate(heel.x, heel.y);
  ctx.rotate(-0.62);
  ctx.scale(0.8, 0.8);
  const fingers: Pt[][] = [
    [{ x: -20, y: -44 }, { x: -24, y: -78 }, { x: -12, y: -80 }, { x: -9, y: -46 }],
    [{ x: -9, y: -46 }, { x: -9, y: -88 }, { x: 3, y: -88 }, { x: 3, y: -47 }],
    [{ x: 3, y: -47 }, { x: 7, y: -86 }, { x: 18, y: -84 }, { x: 14, y: -47 }],
    [{ x: 14, y: -46 }, { x: 22, y: -74 }, { x: 31, y: -70 }, { x: 25, y: -40 }],
  ];
  for (const f of fingers) skin(k, smoothLoop(f, 4), 1.8);
  skin(k, smoothLoop([{ x: -22, y: 6 }, { x: -26, y: -28 }, { x: -22, y: -46 }, { x: 24, y: -48 }, { x: 28, y: -24 }, { x: 22, y: 8 }], 4));
  hair(k, curve({ x: -14, y: -6 }, { x: 0, y: -24 }, { x: 18, y: -34 }, 6), 1.2, INK, 0.6);
  skin(k, smoothLoop([{ x: -22, y: -2 }, { x: -46, y: -22 }, { x: -50, y: -36 }, { x: -40, y: -36 }, { x: -24, y: -22 }], 4), 1.8);
  ctx.restore();
}

// ---------------------------------------------------------------- desk

function desk(k: Ink, write: number, boil: number): void {
  const top = [{ x: -260, y: 300 }, { x: 260, y: 300 }, { x: 270, y: 470 }, { x: -270, y: 470 }];
  wash(k, top, '#7a4e2c', 0.75);
  k.pen.clipped(top, () => {
    for (let i = 0; i < 7; i++) hair(k, curve({ x: -260, y: 330 + i * 20 }, { x: 0, y: 326 + i * 20 + (i % 2) * 6 }, { x: 260, y: 332 + i * 20 }, 8), 1, INK, 0.4);
  });
  hatch(k, box(-280, 380, 280, 480), 5, 0.8, 1, 0.4);
  line(k, [{ x: -258, y: 306 }, { x: 258, y: 306 }], 1.4, '#e8c090', 0.6);
  outline(k, top, 3);
  const paper = [{ x: -50, y: 296 }, { x: 120, y: 290 }, { x: 140, y: 380 }, { x: -60, y: 388 }];
  wash(k, paper, '#e8dab0', 0.45);
  outline(k, paper, 2);
  for (let r = 0; r < 4; r++) {
    const y = 306 + r * 18;
    const len = r < 3 ? 150 : 150 * write;
    if (len > 3) hair(k, [{ x: -36, y }, { x: -36 + len * 0.5, y: y + 1.5 + Math.sin(r + boil) }, { x: -36 + len, y: y - 1 }], 1.4, '#3a2412', 0.85);
  }
}

// ---------------------------------------------------------------- him

export function drawFranklin(ctx: CanvasRenderingContext2D, b: Franklin): void {
  const down = b.down ?? (b.pose === 'write' ? 0.5 : 0);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.scale, b.scale);
  const k = inkFor(ctx, 201 + b.boil * 13);
  coat(k);
  ctx.save();
  ctx.translate(b.turn * 6, HEAD_DROP);
  ctx.rotate(b.pose === 'palm' ? -0.1 : 0.05);
  ctx.scale(HEAD_K, HEAD_K);
  const hk = inkFor(ctx, 301 + b.boil * 13);
  const neck = [{ x: -22, y: 30 }, { x: 22, y: 30 }, { x: 26, y: 50 }, { x: -26, y: 50 }];
  wash(hk, neck, SKIN, 0.8);
  hatch(hk, neck, 3.5, 0.8, 1, 0.5);
  // The facepalm's upper arm goes before the hair, which hides its shoulder end.
  if (b.pose === 'palm') limb(hk, PALM_SHOULDER, PALM_ELBOW, 30);
  hairBehind(hk, b.turn);
  face(hk, { turn: b.turn, down, mood: b.mood, blink: b.blink });
  spectacles(hk, b.turn, down, b.pose === 'palm' ? 1 : 0);
  if (b.pose === 'palm') palmArm(hk);
  ctx.restore();
  desk(k, b.pose === 'write' ? b.write : 1, b.boil);
  const fl = sleeve(k, { x: -96, y: 120 }, { x: -126, y: 250 }, { x: -60, y: 318 }, -1);
  hand(k, { x: -60, y: 318 }, fl, -1, false);
  if (b.pose === 'write') {
    const wr = { x: 40 + b.write * 60 + Math.sin(b.write * 46) * 4, y: 300 };
    const fr = sleeve(k, { x: 96, y: 120 }, { x: 140, y: 250 }, wr, 1);
    hand(k, wr, fr, 1, true);
  }
  ctx.restore();
}
