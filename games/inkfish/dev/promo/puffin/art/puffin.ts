import type { Pt } from '../../../../src/art/pen';
import { inkLine, unitPx } from '../../pelican/art/ink';
import { dab, path, smoothLoop, softLine } from '../../seal/art/paint';
import { type HeadHooks, type HeadLook, paintHead } from './head';

/**
 * The Atlantic puffin, standing or flying under water, painted to the series'
 * bar: a black back and folded wing with a blue sheen and feather edges, a
 * white breast and belly with cool shading underneath (countershading), a
 * short black tail, short orange legs and orange feet with three webbed toes
 * and dark claws. The head is ./head.ts.
 *
 * Body frame: facing right (+x forward), y down, feet on the ground at 0,0;
 * about 296 units from the feet to the crown and 245 from the tail to the
 * bill's tip. Under water the whole bird turns about its middle so the back is
 * up, the wings open and the feet trail behind.
 */

export interface PuffinPose {
  readonly x: number;
  readonly y: number;
  /** World px per unit. */
  readonly k: number;
  /** Turn of the whole bird about its middle (radians; ~1.25 = level, swimming). */
  readonly turn: number;
  /** The head's offset from its rest place and its own turn. */
  readonly head: { readonly dx: number; readonly dy: number; readonly a: number };
  readonly look: HeadLook;
  /** Breathing, 0..1. */
  readonly breath: number;
  /** 'stand' on the cliff, or 'swim' (wings out, feet trailing). */
  readonly mode: 'stand' | 'swim';
  /** The near wing's stroke under water, -1 (down) .. 1 (up). */
  readonly flap: number;
}

export const MIDDLE: Pt = { x: 0, y: -125 };
/** The gape's place in the body frame at rest. */
export const HEAD_AT: Pt = { x: 95, y: -232 };

const BODY = smoothLoop([
  { x: 72, y: -200 }, { x: 94, y: -178 }, { x: 101, y: -140 }, { x: 97, y: -98 }, { x: 80, y: -62 }, { x: 46, y: -38 }, { x: 4, y: -32 },
  { x: -34, y: -38 }, { x: -56, y: -56 }, { x: -66, y: -90 }, { x: -67, y: -140 }, { x: -58, y: -180 }, { x: -38, y: -207 }, { x: 0, y: -219 }, { x: 42, y: -215 },
], 6);

/** The white underside: everything of the body in front of and below this line. */
const WHITE = [
  { x: 76, y: -200 }, { x: 140, y: -200 }, { x: 140, y: 10 }, { x: -120, y: 10 }, { x: -120, y: -44 }, { x: -66, y: -48 }, { x: -44, y: -64 },
  { x: -12, y: -94 }, { x: 18, y: -126 }, { x: 40, y: -158 }, { x: 52, y: -182 }, { x: 64, y: -196 },
];

const WING = smoothLoop([
  { x: 48, y: -188 }, { x: 14, y: -206 }, { x: -24, y: -198 }, { x: -46, y: -170 }, { x: -58, y: -128 }, { x: -64, y: -88 }, { x: -70, y: -58 }, { x: -66, y: -48 },
  { x: -46, y: -64 }, { x: -14, y: -94 }, { x: 18, y: -126 }, { x: 38, y: -156 },
], 6);

const TAIL = smoothLoop([{ x: -54, y: -66 }, { x: -74, y: -52 }, { x: -92, y: -36 }, { x: -82, y: -34 }, { x: -60, y: -42 }, { x: -42, y: -48 }], 4);

const LEG = '#f08a2c';
const LEG_DARK = '#c4621c';

function fill(ctx: CanvasRenderingContext2D, shape: readonly Pt[], style: string | CanvasGradient): void {
  ctx.fillStyle = style;
  path(ctx, shape);
  ctx.fill();
}

/** One webbed foot: three toes fanned out along `dir` (radians, 0 = forward), the webs between them, dark claws. */
export function paintFoot(ctx: CanvasRenderingContext2D, ankle: Pt, dir: number, len: number, spread: number, far: boolean, boil: number): void {
  const toe = (i: number): Pt => {
    const a = dir + (i - 1) * spread;
    const l = len * (i === 1 ? 1 : 0.86);
    return { x: ankle.x + Math.cos(a) * l, y: ankle.y + Math.sin(a) * l };
  };
  const tips = [toe(0), toe(1), toe(2)];
  const web = [ankle, tips[0]!, { x: (tips[0]!.x + tips[1]!.x) / 2, y: (tips[0]!.y + tips[1]!.y) / 2 - 1.5 }, tips[1]!, { x: (tips[1]!.x + tips[2]!.x) / 2, y: (tips[1]!.y + tips[2]!.y) / 2 - 1.5 }, tips[2]!];
  const g = ctx.createLinearGradient(ankle.x, ankle.y - 6, ankle.x, ankle.y + 8);
  g.addColorStop(0, far ? '#d66f22' : '#f79a3a');
  g.addColorStop(1, far ? '#a94f16' : '#d9701f');
  fill(ctx, web, g);
  inkLine(ctx, web, 1.1, 0.75, boil, true);
  for (const tip of tips) {
    // A toe's ridge, and its dark claw.
    softLine(ctx, [ankle, tip], 2.6, far ? '#b85a1a' : '#ffb35e', 0.6, 2);
    const d = { x: tip.x - ankle.x, y: tip.y - ankle.y };
    const l = Math.hypot(d.x, d.y) || 1;
    const claw = [tip, { x: tip.x + (d.x / l) * 5, y: tip.y + (d.y / l) * 5 + 1.6 }];
    inkLine(ctx, claw, 2.4, 0.95, boil, false, '#1d1612');
  }
}

function paintLeg(ctx: CanvasRenderingContext2D, hip: Pt, ankle: Pt, far: boolean): void {
  const g = ctx.createLinearGradient(hip.x - 6, 0, hip.x + 6, 0);
  g.addColorStop(0, far ? LEG_DARK : LEG);
  g.addColorStop(1, far ? '#9c4c14' : LEG_DARK);
  ctx.save();
  ctx.strokeStyle = g;
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(hip.x, hip.y);
  ctx.lineTo(ankle.x, ankle.y);
  ctx.stroke();
  ctx.restore();
  softLine(ctx, [{ x: hip.x + 2, y: hip.y }, { x: ankle.x + 2, y: ankle.y }], 2.2, far ? '#e07a2a' : '#ffc27a', 0.6, 2);
}

function paintLegs(ctx: CanvasRenderingContext2D, mode: PuffinPose['mode'], flap: number, boil: number): void {
  const px = unitPx(ctx);
  const inkLeg = (a: Pt, b: Pt): void => {
    inkLine(ctx, [{ x: a.x - 4.5, y: a.y }, { x: b.x - 4.5, y: b.y }], 1, 0.6, boil);
    inkLine(ctx, [{ x: a.x + 4.5, y: a.y }, { x: b.x + 4.5, y: b.y }], 1, 0.6, boil);
  };
  void px;
  if (mode === 'stand') {
    // Far foot a little behind and higher; near foot in front.
    const legs: readonly (readonly [Pt, Pt, boolean])[] = [[{ x: -2, y: -38 }, { x: -10, y: -8 }, true], [{ x: 20, y: -38 }, { x: 14, y: -5 }, false]];
    for (const [hip, ankle, far] of legs) {
      paintLeg(ctx, hip, ankle, far);
      inkLeg(hip, ankle);
      paintFoot(ctx, ankle, far ? -0.05 : 0.02, 40, 0.16, far, boil);
    }
    return;
  }
  // Trailing behind (towards +y in the body frame when it swims level), toes spread as paddles.
  const kick = 0.12 * flap;
  const legs: readonly (readonly [Pt, Pt, boolean, number])[] = [[{ x: 8, y: -40 }, { x: -6, y: 0 }, true, 1.85 - kick], [{ x: 28, y: -40 }, { x: 20, y: 2 }, false, 1.7 + kick]];
  for (const [hip, ankle, far, dir] of legs) {
    paintLeg(ctx, hip, ankle, far);
    inkLeg(hip, ankle);
    paintFoot(ctx, ankle, dir, 40, 0.3, far, boil);
  }
}

/** The near wing held open under water: a short, narrow, pointed blade from the shoulder, its stroke by `flap`. */
function paintOpenWing(ctx: CanvasRenderingContext2D, flap: number, boil: number): void {
  const shoulder = { x: 34, y: -168 };
  ctx.save();
  ctx.translate(shoulder.x, shoulder.y);
  // In the body frame "up" (above the back when it swims) is -x; the blade sweeps back (+y) and up or down.
  ctx.rotate(2.41 + 0.59 * flap);
  const blade = smoothLoop([
    { x: -6, y: -20 }, { x: 40, y: -26 }, { x: 90, y: -18 }, { x: 140, y: 0 }, { x: 168, y: 12 }, { x: 132, y: 18 }, { x: 80, y: 24 }, { x: 30, y: 26 }, { x: -6, y: 18 },
  ], 5);
  const g = ctx.createLinearGradient(0, -18, 0, 20);
  g.addColorStop(0, '#2e3440');
  g.addColorStop(1, '#101217');
  fill(ctx, blade, g);
  ctx.save();
  path(ctx, blade);
  ctx.clip();
  dab(ctx, 50, -10, 40, '120,160,200', 0.35);
  // Primaries: thin pale edges.
  for (let i = 0; i < 7; i++) softLine(ctx, [{ x: 56 + i * 15, y: 22 - i }, { x: 72 + i * 15, y: 2 - i }], 1.3, '#59606e', 0.7, 2);
  softLine(ctx, [{ x: 0, y: -10 }, { x: 60, y: -12 }], 8, '#3a4150', 0.6, 3);
  ctx.restore();
  inkLine(ctx, blade, 1.4, 0.85, boil, true);
  ctx.restore();
}

function paintBody(ctx: CanvasRenderingContext2D, pose: PuffinPose, boil: number): void {
  const px = unitPx(ctx);
  const water = pose.mode === 'swim';
  // Tail, then the body.
  fill(ctx, TAIL, '#15171c');
  inkLine(ctx, TAIL, 1.3, 0.8, boil, true);
  ctx.save();
  const black = ctx.createLinearGradient(-90, -200, 40, -120);
  black.addColorStop(0, '#262a33');
  black.addColorStop(1, '#121318');
  fill(ctx, BODY, black);
  path(ctx, BODY);
  ctx.clip();
  dab(ctx, -40, -200, 50, water ? '110,150,190' : '110,122,146', 0.4);
  // The white breast and belly, cool underneath, warm where the sun is.
  const white = ctx.createLinearGradient(100, -190, -10, -30);
  white.addColorStop(0, '#fbfaf6');
  white.addColorStop(0.5, '#eef0f0');
  white.addColorStop(1, '#b8bfc9');
  fill(ctx, WHITE, white);
  ctx.save();
  path(ctx, WHITE);
  ctx.clip();
  dab(ctx, 70, -150, 50, '255,255,255', 0.7);
  dab(ctx, 10, -50, 60, water ? '60,100,140' : '110,120,140', 0.4);
  dab(ctx, 60, -70, 40, water ? '70,120,160' : '150,160,175', 0.35);
  if (!water) dab(ctx, 40, -40, 40, '120,150,90', 0.12);
  else dab(ctx, 80, -160, 60, '150,200,230', 0.35);
  // Soft breast feathers in thin ink.
  ctx.globalAlpha = 0.08;
  ctx.strokeStyle = '#2a2d33';
  ctx.lineWidth = 0.8 * px;
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 5; c++) {
      const x = 80 - c * 22 - r * 6;
      const y = -170 + r * 24 + c * 8;
      ctx.beginPath();
      ctx.moveTo(x - 7, y);
      ctx.quadraticCurveTo(x, y + 5, x + 7, y);
      ctx.stroke();
    }
  }
  ctx.restore();
  // The dark edge of the black against the white, softly.
  softLine(ctx, WHITE.slice(5, 12), 5, '#3a3f4a', 0.4, 3);
  ctx.restore();
  inkLine(ctx, BODY, 1.6, 0.85, boil, true);
  // Folded wing (standing): blue-black, sheen at the shoulder, pale feather edges at the tips.
  if (!water) {
    const g = ctx.createLinearGradient(0, -206, -60, -60);
    g.addColorStop(0, '#2b303b');
    g.addColorStop(1, '#0e1014');
    fill(ctx, WING, g);
    ctx.save();
    path(ctx, WING);
    ctx.clip();
    dab(ctx, 0, -190, 46, '130,145,170', 0.35);
    for (let i = 0; i < 5; i++) softLine(ctx, [{ x: 14 - i * 14, y: -124 + i * 14 }, { x: -14 - i * 12, y: -150 + i * 18 }], 1.3, '#4a5260', 0.55, 2);
    for (let i = 0; i < 4; i++) softLine(ctx, [{ x: -44 + i * 2, y: -160 + i * 26 }, { x: -64 + i * 1, y: -120 + i * 22 }], 1.2, '#4a5260', 0.6, 2);
    ctx.restore();
    inkLine(ctx, WING, 1.2, 0.7, boil, true);
  }
}

/** The whole bird. `head` hooks draw the fish in the bill. */
export function drawPuffin(ctx: CanvasRenderingContext2D, pose: PuffinPose, boil: number, hooks: HeadHooks = {}): void {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.scale(pose.k, pose.k);
  ctx.translate(MIDDLE.x, MIDDLE.y);
  ctx.rotate(pose.turn);
  ctx.translate(-MIDDLE.x, -MIDDLE.y);
  const swell = 1 + 0.012 * pose.breath;
  paintLegs(ctx, pose.mode, pose.flap, boil);
  ctx.save();
  ctx.translate(0, -125);
  ctx.scale(swell, swell);
  ctx.translate(0, 125);
  paintBody(ctx, pose, boil);
  ctx.restore();
  ctx.save();
  ctx.translate(HEAD_AT.x + pose.head.dx, HEAD_AT.y + pose.head.dy);
  ctx.rotate(pose.head.a);
  paintHead(ctx, pose.look, boil, hooks);
  ctx.restore();
  if (pose.mode === 'swim') paintOpenWing(ctx, pose.flap, boil);
  ctx.restore();
}

/** The world transform of the head frame for a pose (so fish can be placed in world space). */
export function headMatrix(pose: PuffinPose): DOMMatrix {
  return new DOMMatrix()
    .translate(pose.x, pose.y)
    .scale(pose.k, pose.k)
    .translate(MIDDLE.x, MIDDLE.y)
    .rotate((pose.turn * 180) / Math.PI)
    .translate(-MIDDLE.x, -MIDDLE.y)
    .translate(HEAD_AT.x + pose.head.dx, HEAD_AT.y + pose.head.dy)
    .rotate((pose.head.a * 180) / Math.PI);
}
