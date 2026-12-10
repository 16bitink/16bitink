import { createRng } from '../../../src/logic/rng';
import { clipTo, feather, fillShape, linear, loop, soft, type Tone, underlay } from '../roadrunner/paint';
import type { Pt } from '../sprites';
import type { BirdState } from './story';

/**
 * A small brown songbird perched on a wire, side on, painted to the series'
 * bar (the barn swallow in inkfish tigerfish/art/swallow.ts was the start,
 * the roadrunner short's feather brushes do the streaks): a plump body with
 * a round head and a short conical bill; a warm brown crown and back
 * streaked dark, a buff brow, a dark stripe behind the eye, grey-buff cheeks
 * and breast fading to a pale belly; folded wings of dark-centred, buff-edged
 * feathers with a pale bar; a dark tail angled down. Short pink-brown legs,
 * three toes forward over the wire and one back under it. A small dark eye
 * with a lid and a catchlight.
 *
 * Own units: the feet grip the wire's top at the origin, facing +x, about
 * 130 from the tail's tip to the bill's. `wireR` is the wire's radius in
 * own units (the toes wrap it).
 */
const C = {
  ink: '#1c1510', crown: '#6f5236', crownLit: '#93704a', back: '#7d5f3e', backLit: '#a07d55', streak: '#3a2817', edge: '#d8bf91',
  brow: '#dccaa0', stripe: '#3d2b1b', cheek: '#b9ab92', throat: '#ebe2cc', breast: '#cdbd9c', belly: '#efe8d6', bellyShade: '#b5a88e',
  wing: '#6a4e33', primary: '#3b2c1f', bar: '#efe3c4', tail: '#3e2f22', tailLit: '#6a5440',
  leg: '#b28a74', legDeep: '#7a5848', bill: '#8b7b67', billDeep: '#4a3d31', billLit: '#c2b29a',
  iris: '#2a1a10', pupil: '#070504',
} as const;

const BODY: readonly Pt[] = loop([
  { x: 33, y: -46 }, { x: 30, y: -31 }, { x: 18, y: -19 }, { x: 0, y: -13 }, { x: -18, y: -17 }, { x: -33, y: -27 },
  { x: -40, y: -37 }, { x: -31, y: -49 }, { x: -10, y: -57 }, { x: 12, y: -60 }, { x: 27, y: -57 },
], 8);
const HEAD_C: Pt = { x: 29, y: -66 };
const HEAD: readonly Pt[] = loop([
  { x: 44, y: -70 }, { x: 40, y: -80 }, { x: 29, y: -84 }, { x: 16, y: -79 }, { x: 13, y: -66 }, { x: 18, y: -54 }, { x: 32, y: -52 }, { x: 43, y: -60 },
], 8);
const NECK: Pt = { x: 22, y: -56 };
const WING: readonly Pt[] = loop([
  { x: 21, y: -52 }, { x: 4, y: -57 }, { x: -24, y: -48 }, { x: -52, y: -29 }, { x: -46, y: -25 }, { x: -20, y: -27 }, { x: 4, y: -33 }, { x: 19, y: -41 },
], 8);
const TAIL: readonly Pt[] = loop([
  { x: -28, y: -43 }, { x: -60, y: -30 }, { x: -80, y: -19 }, { x: -78, y: -13 }, { x: -56, y: -19 }, { x: -28, y: -29 },
], 6);

const BACK_TONE: Tone = { edge: C.backLit, core: C.streak, k: 0.45 };
const COVERT_TONE: Tone = { edge: C.edge, core: C.wing, k: 0.7 };
const PRIMARY_TONE: Tone = { edge: '#9c8466', core: C.primary, k: 0.78 };

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, colour: string, alpha = 1): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

/** Legs and toes: three toes forward over the wire, one back, gripping. */
function feet(ctx: CanvasRenderingContext2D, wireR: number, px: number): void {
  const cy = wireR;
  const around = (a: number, r = wireR + 1.1): Pt => ({ x: Math.cos(a) * r, y: cy + Math.sin(a) * r });
  for (const [hip, ankle, dx] of [[{ x: 7, y: -16 }, { x: 4, y: -3.5 }, 0], [{ x: -3, y: -16 }, { x: -2.5, y: -3.2 }, -1.5]] as const) {
    stroke(ctx, [hip, ankle], 4.2, C.ink);
    stroke(ctx, [hip, ankle], 2.6, C.leg);
    stroke(ctx, [{ x: hip.x - 0.6, y: hip.y + 2 }, { x: ankle.x - 0.6, y: ankle.y }], 0.8, C.legDeep, 0.7);
    // Three forward toes curling over the top and down the near side; the hind toe back under.
    const toes: Pt[][] = [
      [ankle, around(-1.25 + dx * 0.05), around(-0.55), around(0.15)],
      [ankle, around(-1.4 + dx * 0.05), around(-0.9), around(-0.25)],
      [ankle, around(-1.55), around(-1.15), around(-0.62)],
      [ankle, around(-2.1), around(-2.7), around(-3.3)],
    ];
    for (const t of toes) {
      stroke(ctx, t, 3.4, C.ink);
      stroke(ctx, t, 2.1, C.leg);
      const tip = t[t.length - 1]!;
      ctx.save();
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  void px;
}

function paintTail(ctx: CanvasRenderingContext2D): void {
  underlay(ctx, TAIL, 1.4, C.ink);
  fillShape(ctx, TAIL, linear(ctx, { x: 0, y: -40 }, { x: 0, y: -12 }, [[0, C.tailLit], [0.5, C.tail], [1, '#2a2018']]));
  clipTo(ctx, TAIL, () => {
    for (let i = 0; i < 5; i++) stroke(ctx, [{ x: -32, y: -38 + i * 2.4 }, { x: -76, y: -20 + i * 1.2 }], 0.6, '#a08a70', 0.5);
  });
}

function paintBody(ctx: CanvasRenderingContext2D, seed: number): void {
  underlay(ctx, BODY, 1.6, C.ink);
  // Countershading: the brown back down to the pale belly.
  fillShape(ctx, BODY, linear(ctx, { x: 0, y: -60 }, { x: 0, y: -13 }, [[0, C.back], [0.3, C.backLit], [0.48, C.breast], [0.78, C.belly], [1, C.bellyShade]]));
  clipTo(ctx, BODY, () => {
    soft(ctx, 22, -36, 16, 12, 0, C.breast, 0.7);
    soft(ctx, 4, -20, 26, 8, 0, C.bellyShade, 0.35);
    soft(ctx, -6, -54, 30, 9, 0, C.backLit, 0.4);
    const rng = createRng(seed);
    // The back's streaks: brown feathers with dark centres, laid tail-ward.
    for (let i = 0; i < 26; i++) {
      const x = -34 + rng() * 56;
      const y = -58 + rng() * 10 + Math.max(0, -x) * 0.25;
      feather(ctx, x, y, Math.PI + 0.25 + (rng() - 0.5) * 0.2, 9 + rng() * 4, 4 + rng() * 2, BACK_TONE, 0.8);
    }
    // Soft breast feathering and faint flank streaks.
    for (let i = 0; i < 40; i++) {
      const x = -24 + rng() * 54;
      const y = -40 + rng() * 22;
      stroke(ctx, [{ x, y }, { x: x - 3.5, y: y + 1.6 }], 0.7, rng() < 0.5 ? '#fffaf0' : '#9c8a70', 0.35);
    }
  });
}

function paintWing(ctx: CanvasRenderingContext2D): void {
  underlay(ctx, WING, 1.4, C.ink);
  fillShape(ctx, WING, linear(ctx, { x: 10, y: -56 }, { x: -40, y: -26 }, [[0, C.backLit], [0.45, C.wing], [1, C.primary]]));
  clipTo(ctx, WING, () => {
    // Primaries along the back of the wing, coverts over the shoulder, a pale wing bar between.
    for (let i = 0; i < 6; i++) feather(ctx, -6 - i * 3, -34 - i * 0.6, Math.PI - 0.5 + i * 0.03, 34 - i * 2, 7, PRIMARY_TONE, 0.95);
    for (let i = 0; i < 4; i++) feather(ctx, 12 - i * 7, -38 - i * 1.6, Math.PI - 0.45, 16, 8, COVERT_TONE, 0.95);
    stroke(ctx, [{ x: 14, y: -46 }, { x: 0, y: -46 }, { x: -12, y: -42 }], 2.2, C.bar, 0.85);
    for (let i = 0; i < 5; i++) feather(ctx, 18 - i * 6, -50 + i * 0.6, Math.PI - 0.35, 12, 7, BACK_TONE, 0.9);
    soft(ctx, 6, -52, 14, 5, -0.4, '#c9a678', 0.35);
  });
}

/** An open wing in a flutter: spread up and back from the shoulder, primaries fanned at its tip, beating. */
function paintOpenWings(ctx: CanvasRenderingContext2D, open: number, flap: number, far: boolean): void {
  const beat = Math.sin(flap);
  const a = -Math.PI / 2 - 0.55 - (far ? 0.35 : 0) + 0.55 * beat * open + 0.9 * (1 - open);
  const len = 66 * (0.45 + 0.55 * open);
  ctx.save();
  ctx.translate(10, -50);
  ctx.rotate(a);
  if (far) ctx.scale(0.85, 0.85);
  // Leading edge along +x (shoulder to wrist to tip), the trailing feathers fanning to −y... flipped so they trail back.
  const shape = loop([
    { x: 0, y: 4 }, { x: len * 0.35, y: 7 }, { x: len * 0.62, y: 5 }, { x: len, y: 0 }, { x: len * 0.94, y: -8 },
    { x: len * 0.78, y: -16 }, { x: len * 0.55, y: -20 }, { x: len * 0.3, y: -19 }, { x: 4, y: -10 },
  ], 6);
  underlay(ctx, shape, 1.4, C.ink);
  fillShape(ctx, shape, linear(ctx, { x: 0, y: 6 }, { x: len * 0.3, y: -20 }, [[0, far ? C.wing : C.backLit], [0.45, C.wing], [1, C.primary]]));
  clipTo(ctx, shape, () => {
    // Primaries fanned from the wrist, secondaries along the trailing edge, coverts and a pale bar near the leading edge.
    for (let i = 0; i < 6; i++) feather(ctx, len * 0.58, -2, -0.15 - i * 0.28, len * 0.48, 9, PRIMARY_TONE, far ? 0.75 : 0.95);
    for (let i = 0; i < 5; i++) feather(ctx, len * (0.12 + i * 0.1), 0, -1.35 - i * 0.05, 20, 10, PRIMARY_TONE, far ? 0.7 : 0.9);
    for (let i = 0; i < 5; i++) feather(ctx, len * (0.05 + i * 0.12), 4, -1.2, 10, 9, COVERT_TONE, 0.9);
    stroke(ctx, [{ x: 4, y: -2 }, { x: len * 0.55, y: -3 }], 2.2, C.bar, 0.8);
  });
  ctx.restore();
}

function paintHead(ctx: CanvasRenderingContext2D, s: BirdState): void {
  ctx.save();
  ctx.translate(NECK.x, NECK.y);
  ctx.rotate(s.tilt);
  ctx.translate(-NECK.x, -NECK.y);
  underlay(ctx, HEAD, 1.6, C.ink);
  fillShape(ctx, HEAD, linear(ctx, { x: 0, y: -84 }, { x: 0, y: -52 }, [[0, C.crown], [0.4, C.cheek], [0.75, C.throat], [1, C.breast]]));
  clipTo(ctx, HEAD, () => {
    soft(ctx, 26, -80, 16, 6, 0, C.crownLit, 0.55);
    // The buff brow over the eye and the dark stripe behind it; a grey-buff cheek.
    stroke(ctx, [{ x: 40, y: -74 }, { x: 31, y: -76 }, { x: 18, y: -73 }], 3, C.brow, 0.85);
    stroke(ctx, [{ x: 28, y: -69 }, { x: 22, y: -69 }, { x: 14, y: -66 }], 2.6, C.stripe, 0.7);
    soft(ctx, 30, -61, 7, 5, 0, '#a69780', 0.5);
    for (let i = 0; i < 12; i++) stroke(ctx, [{ x: 16 + i * 2, y: -81 + (i % 3) }, { x: 14 + i * 2, y: -79 + (i % 3) }], 0.6, C.streak, 0.5);
  });
  // The bill: short and conical; the lower half drops a little to chirp.
  const open = s.bill * 0.35;
  ctx.save();
  ctx.translate(42, -65);
  ctx.save();
  ctx.rotate(open);
  const lower: Pt[] = [{ x: -1, y: 0 }, { x: 11, y: 0.6 }, { x: 1, y: 5 }];
  underlay(ctx, lower, 0.9, C.ink);
  fillShape(ctx, lower, C.billLit);
  ctx.restore();
  const upper: Pt[] = [{ x: -1, y: -6 }, { x: 7, y: -3.2 }, { x: 12.5, y: 0.4 }, { x: -1, y: 0.8 }];
  underlay(ctx, upper, 0.9, C.ink);
  fillShape(ctx, upper, linear(ctx, { x: 0, y: -6 }, { x: 0, y: 1 }, [[0, C.billDeep], [0.6, C.bill], [1, C.billLit]]));
  stroke(ctx, [{ x: 0, y: 0.6 }, { x: 12, y: 0.5 }], 0.7, C.ink, 0.9);
  ctx.restore();
  // The eye: small and dark, a fine pale ring, a catchlight; the lid comes down over it.
  const e = { x: 34 + 0.6 * s.eye, y: -70 };
  const r = 3.3;
  ctx.save();
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.arc(e.x, e.y, r + 0.7, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(e.x - 0.8, e.y - 0.8, 0.3, e.x, e.y, r);
  g.addColorStop(0, '#5a3a22');
  g.addColorStop(0.6, C.iris);
  g.addColorStop(1, C.pupil);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.pupil;
  ctx.beginPath();
  ctx.arc(e.x + 0.5 * s.eye, e.y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  if (s.lid > 0) {
    // The upper lid, feathered brown, lowered over the eye.
    ctx.beginPath();
    ctx.arc(e.x, e.y, r + 1, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#7d6648';
    ctx.fillRect(e.x - r - 2, e.y - r - 2, 2 * r + 4, (2 * r + 2) * s.lid + 1);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(e.x - r - 1, e.y - r - 1 + (2 * r + 2) * s.lid);
    ctx.lineTo(e.x + r + 1, e.y - r - 1 + (2 * r + 2) * s.lid);
    ctx.stroke();
  }
  ctx.restore();
  if (s.lid < 0.5) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    ctx.arc(e.x - 1.1, e.y - 1.2 + s.lid * 2, 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  stroke(ctx, [{ x: e.x - r - 0.6, y: e.y - 1 }, { x: e.x, y: e.y - r - 0.8 }, { x: e.x + r + 0.6, y: e.y - 1 }], 0.9, C.ink, 0.85);
  ctx.restore();
}

export interface BirdPlace {
  /** World px of the feet's grip on the wire's top, own units to world px, facing. */
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly face: 1 | -1;
  readonly wireR: number;
}

export function drawBird(ctx: CanvasRenderingContext2D, at: BirdPlace, s: BirdState, seed = 4040): void {
  ctx.save();
  ctx.translate(at.x, at.y - s.lift);
  ctx.scale(at.face * at.k, at.k);
  const px = 1 / at.k;
  if (s.wings > 0.02) paintOpenWings(ctx, s.wings, s.flap + 0.6, true);
  if (s.lift < 4) feet(ctx, at.wireR, px);
  else {
    // Tucked up in flight.
    stroke(ctx, [{ x: 4, y: -16 }, { x: -2, y: -8 }], 3.4, C.ink);
    stroke(ctx, [{ x: 4, y: -16 }, { x: -2, y: -8 }], 2, C.leg);
  }
  paintTail(ctx);
  ctx.save();
  const f = 1 + 0.07 * s.fluff;
  ctx.translate(0, -36);
  ctx.scale(f, f);
  ctx.translate(0, 36);
  paintBody(ctx, seed);
  if (s.wings < 0.6) paintWing(ctx);
  ctx.restore();
  paintHead(ctx, s);
  if (s.wings > 0.02) paintOpenWings(ctx, s.wings, s.flap, false);
  ctx.restore();
}

export { HEAD_C };
