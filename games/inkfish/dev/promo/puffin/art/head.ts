import type { Pt } from '../../../../src/art/pen';
import { inkLine, unitPx } from '../../pelican/art/ink';
import { dab, path, smoothLoop, softLine } from '../../seal/art/paint';

/**
 * The Atlantic puffin's head in breeding colours, painted to the series' bar
 * (../../foodchain/art/greatWhite.ts, ../../seal/art): a black crown and
 * collar round a pale grey-white mask that greys towards the nape; the
 * short, deep, flat triangular bill with a strongly curved top running down to
 * a blunt hooked tip, banded from the face out (a thin yellow ridge, the
 * grey-blue basal plate, a narrow pale-yellow band, then orange-red with three
 * curved grooves following the bill's curve); the yellow-orange
 * rosette at the gape; a small dark eye with a catchlight in a red eye-ring,
 * the grey horny plates above and below it and the grey groove running back
 * from it (the "eyeliner").
 *
 * Head frame: origin at the gape (the corner of the mouth), +x along the bill,
 * y down; the bill is short and deep: 56 units long, 72 deep at the base. The lower mandible turns about the origin
 * by `gape` radians.
 */

export const BILL_TIP: Pt = { x: 56, y: 3 };
export const EYE: Pt = { x: -25, y: -25 };

export const SKULL = smoothLoop([
  { x: 3, y: -40 }, { x: -8, y: -56 }, { x: -28, y: -64 }, { x: -56, y: -65 }, { x: -80, y: -59 }, { x: -96, y: -42 }, { x: -101, y: -14 },
  { x: -97, y: 12 }, { x: -86, y: 32 }, { x: -66, y: 46 }, { x: -40, y: 51 }, { x: -16, y: 47 }, { x: 2, y: 32 }, { x: 5, y: -6 },
], 5);

const FACE = smoothLoop([
  { x: 4, y: -37 }, { x: -10, y: -46 }, { x: -32, y: -48 }, { x: -52, y: -45 }, { x: -68, y: -36 }, { x: -80, y: -21 }, { x: -84, y: -4 },
  { x: -78, y: 9 }, { x: -64, y: 16 }, { x: -46, y: 19 }, { x: -28, y: 20 }, { x: -10, y: 20 }, { x: 3, y: 17 }, { x: 5, y: -4 },
], 5);

const UPPER = smoothLoop([
  { x: 3, y: -40 }, { x: 10, y: -43 }, { x: 22, y: -40 }, { x: 34, y: -31 }, { x: 44, y: -19 }, { x: 51, y: -7 }, { x: 55, y: 2 }, { x: 54, y: 6.5 }, { x: 50, y: 5.4 },
  { x: 40, y: 3.6 }, { x: 22, y: 2 }, { x: 8, y: 0.5 }, { x: 2, y: -3 }, { x: 1, y: -22 },
], 4);
const LOWER = smoothLoop([
  { x: 2, y: 1.5 }, { x: 8, y: 1 }, { x: 22, y: 2.6 }, { x: 40, y: 4.4 }, { x: 51, y: 6 }, { x: 53, y: 7.5 }, { x: 49, y: 10 },
  { x: 40, y: 15 }, { x: 28, y: 21 }, { x: 15, y: 27 }, { x: 5, y: 31 }, { x: 2, y: 27 },
], 4);
/** Where the shut bill's edges meet, gape to tip (upper mandible's cutting edge). */
export const TOMIUM: readonly Pt[] = [{ x: 2, y: 0 }, { x: 8, y: 0.5 }, { x: 22, y: 2 }, { x: 40, y: 3.6 }, { x: 52, y: 5.2 }];

/** The tomium's height at x along the bill. */
export function tomiumY(x: number): number {
  const t = TOMIUM;
  if (x <= t[0]!.x) return t[0]!.y;
  for (let i = 1; i < t.length; i++) if (x <= t[i]!.x) return t[i - 1]!.y + ((t[i]!.y - t[i - 1]!.y) * (x - t[i - 1]!.x)) / (t[i]!.x - t[i - 1]!.x);
  return t[t.length - 1]!.y;
}

const rot = (p: Pt, a: number): Pt => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) });

/** A point on the lower mandible (its own shut frame) after it turns by `gape`. */
export const onLower = (p: Pt, gape: number): Pt => rot(p, gape);

export interface HeadLook {
  readonly gape: number;
  /** 0 open, 1 the eye shut (a wink or a blink). */
  readonly lid: number;
  /** Lit from above (the cliff) or with cool blue light from above (under water). */
  readonly water?: boolean;
}

function fill(ctx: CanvasRenderingContext2D, shape: readonly Pt[], style: string | CanvasGradient): void {
  ctx.fillStyle = style;
  path(ctx, shape);
  ctx.fill();
}

/**
 * One of the bill's curved band lines, from the culmen down to the lower edge,
 * bowing forward like the bill's own outline (x0 = where it leaves the culmen).
 */
function arc(x0: number): Pt[] {
  const top = { x: x0 + 2, y: -46 };
  const bottom = { x: x0 - 8, y: 34 };
  const c = { x: x0 + 9 + x0 * 0.22, y: -4 };
  return Array.from({ length: 13 }, (_, i) => {
    const u = i / 12;
    const v = 1 - u;
    return { x: v * v * top.x + 2 * u * v * c.x + u * u * bottom.x, y: v * v * top.y + 2 * u * v * c.y + u * u * bottom.y };
  });
}
const PLATE_EDGE = arc(12);
const PALE_EDGE = arc(17);
const GROOVES = [arc(27), arc(35), arc(43)];

/**
 * The bill bands, painted inside one mandible's shape (in that mandible's shut
 * frame): a thin yellow ridge against the face, the grey-blue basal plate, a
 * narrow pale-yellow band, then the orange-red outer half with three curved
 * grooves following the bill's curve.
 */
function paintBands(ctx: CanvasRenderingContext2D, shape: readonly Pt[], upper: boolean, px: number): void {
  ctx.save();
  path(ctx, shape);
  ctx.clip();
  const red = ctx.createLinearGradient(16, upper ? -40 : 0, 56, upper ? 4 : 28);
  red.addColorStop(0, '#ea5a26');
  red.addColorStop(0.6, '#f0662c');
  red.addColorStop(1, '#d4431c');
  ctx.fillStyle = red;
  ctx.fillRect(-10, -60, 90, 110);
  // The grey-blue plate at the base, then the narrow pale-yellow band.
  const blue = ctx.createLinearGradient(0, -40, 16, 30);
  blue.addColorStop(0, '#94a2b2');
  blue.addColorStop(1, '#5f6d7e');
  fill(ctx, [{ x: -5, y: -60 }, ...PLATE_EDGE, { x: -5, y: 40 }], blue);
  fill(ctx, [...PLATE_EDGE, ...[...PALE_EDGE].reverse()], '#f2d86a');
  softLine(ctx, PALE_EDGE, 1.4, '#c9a030', 0.6, 2);
  inkLine(ctx, PLATE_EDGE, 0.7, 0.35, 0);
  // The grooves on the red: a dark furrow with a lit edge in front of it.
  for (const g of GROOVES) {
    softLine(ctx, g, 2.4, '#8a2410', 0.85, 3);
    softLine(ctx, g.map((p) => ({ x: p.x + 1.6, y: p.y })), 1.4, '#ffb07a', 0.8, 2);
    inkLine(ctx, g, 0.6, 0.35, 0);
  }
  // The thin yellow ridge along the base, against the face (the cere line).
  softLine(ctx, upper ? [{ x: 3.4, y: -40 }, { x: 3, y: -2 }] : [{ x: 3, y: 2 }, { x: 4, y: 30 }], 3.2, '#f2c443', 1, 3);
  // Light along the curved top, shadow underneath.
  if (upper) {
    softLine(ctx, [{ x: 8, y: -38 }, { x: 26, y: -36 }, { x: 40, y: -25 }, { x: 50, y: -12 }], 4.5, '#ffd2a0', 0.5, 4);
    dab(ctx, 38, -2, 12, '120,30,10', 0.25);
  } else {
    dab(ctx, 26, 22, 16, '80,20,10', 0.35);
    softLine(ctx, [{ x: 10, y: 5 }, { x: 30, y: 6 }, { x: 48, y: 7.5 }], 2.4, '#ffb27a', 0.45, 3);
  }
  ctx.restore();
  inkLine(ctx, shape, 1.4, 0.85, 0, true);
  void px;
}

/** The yellow-orange rosette of skin at the corner of the mouth. */
function paintRosette(ctx: CanvasRenderingContext2D, boil: number): void {
  const c = { x: -1, y: 0 };
  const g = ctx.createRadialGradient(c.x - 1, c.y - 1, 0, c.x, c.y, 7.5);
  g.addColorStop(0, '#ffd45a');
  g.addColorStop(0.7, '#f3a531');
  g.addColorStop(1, '#d9822a');
  ctx.save();
  ctx.fillStyle = g;
  const petals = smoothLoop(Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    const r = i % 2 ? 6 : 7.6;
    return { x: c.x + Math.cos(a) * r * 0.85, y: c.y + Math.sin(a) * r };
  }), 3);
  path(ctx, petals);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, petals, 0.9, 0.55, boil, true);
  inkLine(ctx, [{ x: c.x - 3, y: c.y - 1 }, { x: c.x + 2, y: c.y + 1 }], 0.8, 0.4, boil);
}

/** The small dark eye: red eye-ring, catchlight, the grey plates above and below, the groove behind; `lid` shuts it. */
function paintEye(ctx: CanvasRenderingContext2D, lid: number, boil: number): void {
  const { x, y } = EYE;
  const r = 4.6;
  // The grey groove running back and down from the eye, and the horny plates.
  softLine(ctx, [{ x: x - 6, y: y + 2 }, { x: x - 16, y: y + 5 }, { x: x - 27, y: y + 10 }], 2.8, '#6f7580', 0.85, 3);
  inkLine(ctx, [{ x: x - 6, y: y + 2.5 }, { x: x - 16, y: y + 5.5 }, { x: x - 26, y: y + 10 }], 0.8, 0.5, boil);
  const top = [{ x: x - 4.5, y: y - 6.2 }, { x: x + 3.5, y: y - 6.8 }, { x: x - 1.5, y: y - 13 }];
  const below = [{ x: x - 6, y: y + 6.2 }, { x: x + 6, y: y + 5.6 }, { x: x + 3, y: y + 8.4 }, { x: x - 4, y: y + 8.6 }];
  for (const plate of [top, below]) {
    ctx.save();
    const g = ctx.createLinearGradient(x, y - 13, x, y + 9);
    g.addColorStop(0, '#8b919b');
    g.addColorStop(1, '#5d636d');
    fill(ctx, plate, g);
    ctx.restore();
    inkLine(ctx, plate, 0.8, 0.6, boil, true);
  }
  // The red eye-ring.
  ctx.save();
  ctx.fillStyle = '#d23a22';
  ctx.beginPath();
  ctx.ellipse(x, y, r + 1.9, r + 1.6, 0, 0, Math.PI * 2);
  ctx.fill();
  const iris = ctx.createRadialGradient(x - 1, y - 1, 0, x, y, r);
  iris.addColorStop(0, '#3a2a22');
  iris.addColorStop(0.7, '#1a1210');
  iris.addColorStop(1, '#0a0706');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.beginPath();
  ctx.arc(x + 1.4, y - 1.6, 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(x - 1.6, y + 1.8, 0.6, 0, Math.PI * 2);
  ctx.fill();
  // The lid: white feathered skin coming down over the eye.
  if (lid > 0.01) {
    ctx.beginPath();
    ctx.arc(x, y, r + 0.2, 0, Math.PI * 2);
    ctx.clip();
    const edge = y - r + lid * 2.2 * r;
    const g = ctx.createLinearGradient(x, y - r, x, edge);
    g.addColorStop(0, '#f4f4f2');
    g.addColorStop(1, '#c9ccd1');
    ctx.fillStyle = g;
    ctx.fillRect(x - r - 1, y - r - 1, 2 * r + 2, edge - (y - r - 1));
  }
  ctx.restore();
  ctx.save();
  inkLine(ctx, Array.from({ length: 17 }, (_, i) => ({ x: x + Math.cos((i / 16) * Math.PI * 2) * (r + 1.9), y: y + Math.sin((i / 16) * Math.PI * 2) * (r + 1.6) })), 0.9, 0.7, boil, true);
  if (lid > 0.5) {
    inkLine(ctx, [{ x: x - r - 0.5, y: y - 1 }, { x: x - r * 0.4, y: y + 1.4 }, { x: x + r * 0.4, y: y + 1.4 }, { x: x + r + 0.5, y: y - 1 }], 2.6 * lid, 0.95, boil);
  }
  ctx.restore();
}

export interface HeadHooks {
  /** Drawn first, in the head frame (fish on the far side of the head). */
  readonly far?: (ctx: CanvasRenderingContext2D) => void;
  /** Drawn between the mandibles when the bill is open (in the head frame). */
  readonly inMouth?: (ctx: CanvasRenderingContext2D) => void;
  /** Drawn under the mandibles, in the head frame (the diagram's fish, hanging from under its cut bill). */
  readonly near?: (ctx: CanvasRenderingContext2D) => void;
  /** Drawn over the lower mandible and under the upper one (fish held crosswise, draped down our side of the bill). */
  readonly draped?: (ctx: CanvasRenderingContext2D) => void;
}

/** The head, at the head frame's origin (call inside the head's transform). */
export function paintHead(ctx: CanvasRenderingContext2D, look: HeadLook, boil: number, hooks: HeadHooks = {}): void {
  const px = unitPx(ctx);
  hooks.far?.(ctx);
  // The black crown, nape and collar: blue-black, a sheen on the crown.
  ctx.save();
  const black = ctx.createLinearGradient(-40, -66, -40, 50);
  black.addColorStop(0, '#2b2e36');
  black.addColorStop(0.5, '#17191f');
  black.addColorStop(1, '#0e0f13');
  fill(ctx, SKULL, black);
  path(ctx, SKULL);
  ctx.clip();
  dab(ctx, -44, -62, 26, look.water ? '110,150,190' : '120,130,150', 0.45);
  softLine(ctx, [{ x: -8, y: -58 }, { x: -36, y: -65 }, { x: -70, y: -58 }], 3, '#5d6474', 0.5, 4);
  // The face: white in front, greying towards the nape and the lower cheek.
  const face = ctx.createLinearGradient(0, -40, -94, 10);
  face.addColorStop(0, '#f0f1ef');
  face.addColorStop(0.4, '#dfe2e4');
  face.addColorStop(1, '#a3a9b1');
  fill(ctx, FACE, face);
  ctx.save();
  path(ctx, FACE);
  ctx.clip();
  dab(ctx, -30, -30, 24, '255,255,255', 0.4);
  dab(ctx, -70, 10, 28, '120,128,142', 0.45);
  dab(ctx, -20, 20, 18, '140,146,158', 0.35);
  if (look.water) dab(ctx, -40, -40, 40, '170,210,235', 0.3);
  // Fine feathering on the cheek, in thin ink.
  ctx.globalAlpha = 0.09;
  ctx.strokeStyle = '#2a2d33';
  ctx.lineWidth = 0.7 * px;
  for (let i = 0; i < 9; i++) {
    const sx = -40 - i * 5.5;
    ctx.beginPath();
    ctx.moveTo(sx, -6 + (i % 3) * 5);
    ctx.quadraticCurveTo(sx - 4, 2 + (i % 3) * 5, sx - 3, 10 + (i % 2) * 4);
    ctx.stroke();
  }
  ctx.restore();
  inkLine(ctx, FACE.slice(3, 52), 0.8, 0.35, boil);
  ctx.restore();
  inkLine(ctx, SKULL.slice(0, 60), 1.6, 0.85, boil);
  paintEye(ctx, look.lid, boil);
  // The mouth: dark inside when it opens.
  if (look.gape > 0.01) {
    ctx.save();
    const lowerTip = onLower({ x: 52, y: 5.5 }, look.gape);
    fill(ctx, [{ x: 1, y: 0 }, { x: 53, y: 5 }, lowerTip], '#5a1e1c');
    hooks.inMouth?.(ctx);
    ctx.restore();
  }
  hooks.near?.(ctx);
  ctx.save();
  ctx.rotate(look.gape);
  paintBands(ctx, LOWER, false, px);
  ctx.restore();
  // Fish held crosswise: clamped under the upper mandible's edge, draped
  // down over the lower one; the upper mandible's shadow lies across them.
  if (hooks.draped) {
    hooks.draped(ctx);
    softLine(ctx, TOMIUM.map((p) => ({ x: p.x, y: p.y + 1.2 })), 4.5, '#14090a', 0.4, 3);
  }
  paintBands(ctx, UPPER, true, px);
  inkLine(ctx, TOMIUM, 1.5, 0.9, boil);
  paintRosette(ctx, boil);
}
