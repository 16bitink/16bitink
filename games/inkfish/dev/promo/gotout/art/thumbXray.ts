import type { Pt } from '../../../../src/art/pen';
import { eelProfile } from '../../eelescape/eelArt';
import { smoothCurve, tube } from '../../eelescape/geom';
import { fillShape, inkLine, within } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { YELLOW } from '../../thumbnailKit';
import { oval } from './wash';

/**
 * The X-ray thumbnail's fish and eel, in thumbnail px (1280x720): a big-headed
 * fish facing left, thoroughly annoyed, its bones in light; the eel lies in
 * its gullet with its head to the back, and its tail is already outside,
 * through a bright gill slit.
 */

const BONE = '#e6fbff';
const INK = '#111014';

const BODY = smoothCurve([
  { x: 44, y: 470 }, { x: 62, y: 400 }, { x: 130, y: 306 }, { x: 250, y: 236 }, { x: 400, y: 206 }, { x: 580, y: 206 }, { x: 800, y: 232 }, { x: 1040, y: 282 }, { x: 1340, y: 356 },
  { x: 1340, y: 494 }, { x: 1040, y: 566 }, { x: 800, y: 622 }, { x: 580, y: 654 }, { x: 380, y: 652 }, { x: 210, y: 610 }, { x: 96, y: 548 },
], 8, true);

/** The gill cover's back edge: the slit opens along it. */
const COVER = smoothCurve([{ x: 500, y: 262 }, { x: 562, y: 330 }, { x: 588, y: 420 }, { x: 574, y: 510 }, { x: 516, y: 600 }], 10);
const SLIT = [...COVER, ...smoothCurve([{ x: 516, y: 600 }, { x: 622, y: 540 }, { x: 650, y: 420 }, { x: 602, y: 318 }, { x: 500, y: 262 }], 10)];

/** The eel, nose to tail tip; from GATE on it is outside. */
const EEL = smoothCurve([
  { x: 1010, y: 398 }, { x: 930, y: 372 }, { x: 830, y: 384 }, { x: 720, y: 420 }, { x: 610, y: 408 }, { x: 505, y: 402 }, { x: 446, y: 446 }, { x: 476, y: 506 }, { x: 590, y: 512 },
  { x: 662, y: 546 }, { x: 706, y: 604 }, { x: 760, y: 640 }, { x: 830, y: 650 },
], 10);
const GATE = 78;
const HALF = 40;

const eelShape = (from: number, to: number, grow: number): Pt[] => {
  const n = EEL.length - 1;
  const b = tube(EEL.slice(from, to + 1), (f) => HALF * Math.max(0.24, eelProfile((from + f * (to - from)) / n)) + grow);
  return [...b.left, ...[...b.right].reverse()];
};

function glow(ctx: CanvasRenderingContext2D, pts: readonly Pt[], width: number, alpha = 1): void {
  softLine(ctx, pts, width * 2.6, '#7fdcff', 0.35 * alpha, 6);
  softLine(ctx, pts, width, BONE, alpha, 1);
}

function paintBones(ctx: CanvasRenderingContext2D): void {
  for (let i = 0; i < 17; i++) {
    const x = 672 + i * 42;
    const y = 352 + i * 3.6;
    const reach = 118 - i * 3.4;
    glow(ctx, smoothCurve([{ x, y: y - 14 }, { x: x + 16, y: y - reach * 0.55 }, { x: x + 42, y: y - reach }], 6), 4, 0.6);
    glow(ctx, smoothCurve([{ x, y: y + 14 }, { x: x + 22, y: y + reach }, { x: x + 62, y: y + reach * 1.85 }], 6), 4, 0.6);
    fillShape(ctx, oval(x, y, 16, 14, 0, 18), '#a9dcf5', 0.95);
    inkLine(ctx, oval(x, y, 16, 14, 0, 18), 3, 1, 0, true, BONE);
  }
}

/** The face: a glaring eye under a heavy slanting brow, and a mouth pulled right down. */
function paintFace(ctx: CanvasRenderingContext2D): void {
  const e = { x: 258, y: 372 };
  glow(ctx, smoothCurve([{ x: 118, y: 372 }, { x: 178, y: 290 }, { x: 300, y: 250 }, { x: 420, y: 256 }, { x: 494, y: 300 }], 8), 6, 0.8);
  fillShape(ctx, oval(e.x, e.y, 76, 76, 0, 40), INK);
  const ball = oval(e.x, e.y, 66, 66, 0, 40);
  within(ctx, ball, () => {
    ctx.fillStyle = '#f4feff';
    ctx.fillRect(e.x - 70, e.y - 70, 140, 140);
    // Rolled back at the eel.
    fillShape(ctx, oval(e.x + 27, e.y + 12, 29, 29, 0, 30), INK);
    fillShape(ctx, oval(e.x + 18, e.y + 2, 8, 8, 0, 14), '#ffffff');
    // The lid, down towards the nose.
    fillShape(ctx, [{ x: e.x - 80, y: e.y - 80 }, { x: e.x + 80, y: e.y - 80 }, { x: e.x + 80, y: e.y - 44 }, { x: e.x - 80, y: e.y + 14 }], '#1f5fae');
    inkLine(ctx, [{ x: e.x - 80, y: e.y + 14 }, { x: e.x + 80, y: e.y - 44 }], 9, 1, 0, false, INK);
  });
  for (const [w, colour] of [[36, INK], [21, BONE]] as const) softLine(ctx, [{ x: e.x - 92, y: e.y + 0 }, { x: e.x + 84, y: e.y - 72 }], w, colour, 1, 1);
  const mouth = smoothCurve([{ x: 62, y: 482 }, { x: 118, y: 462 }, { x: 186, y: 470 }, { x: 246, y: 508 }, { x: 272, y: 566 }], 10);
  for (const [w, colour] of [[32, INK], [17, BONE]] as const) softLine(ctx, mouth, w, colour, 1, 1);
  glow(ctx, smoothCurve([{ x: 92, y: 528 }, { x: 170, y: 584 }, { x: 280, y: 618 }, { x: 400, y: 624 }], 8), 6, 0.8);
}

/** Wide white eyes and a small open mouth. */
function paintEelFace(ctx: CanvasRenderingContext2D): void {
  for (const [x, y, r] of [[944, 338, 25], [984, 364, 36]] as const) {
    fillShape(ctx, oval(x, y, r + 7, r + 7, 0, 30), INK);
    fillShape(ctx, oval(x, y, r, r, 0, 30), '#ffffff');
    fillShape(ctx, oval(x - 4, y + 2, r * 0.34, r * 0.34, 0, 16), INK);
  }
  fillShape(ctx, oval(1002, 420, 15, 12, 0.3, 18), INK);
}

export function drawXrayFish(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.shadowColor = '#e8ffff';
  ctx.shadowBlur = 70;
  fillShape(ctx, BODY, '#0a2358');
  ctx.restore();
  within(ctx, BODY, () => {
    dab(ctx, 300, 420, 380, '60,150,240', 0.45);
    paintBones(ctx);
  });
  inkLine(ctx, BODY, 10, 1, 0, true, '#d9fbff');
  // Inside: the eel shows through.
  ctx.save();
  ctx.shadowColor = '#ffe14d';
  ctx.shadowBlur = 45;
  fillShape(ctx, eelShape(0, GATE, 9), INK);
  ctx.restore();
  fillShape(ctx, eelShape(0, GATE, 0), YELLOW);
  softLine(ctx, EEL.slice(12, GATE - 4).map((p) => ({ x: p.x, y: p.y - 10 })), 12, '#fffbd8', 0.85, 2);
  // The slit, bright, then the tail coming out over its rim.
  ctx.save();
  ctx.shadowColor = '#ff5a7a';
  ctx.shadowBlur = 40;
  fillShape(ctx, SLIT, '#ff4468');
  ctx.restore();
  inkLine(ctx, SLIT, 8, 1, 0, true, INK);
  const out = EEL.length - 1;
  fillShape(ctx, eelShape(GATE, out, 9), INK);
  fillShape(ctx, eelShape(GATE, out, 0), YELLOW);
  softLine(ctx, EEL.slice(GATE + 1, out - 8).map((p) => ({ x: p.x, y: p.y - 6 })), 9, '#fffbd8', 0.85, 2);
  // The gill cover lies over it.
  for (const [w, colour] of [[30, INK], [16, '#ffffff']] as const) softLine(ctx, COVER, w, colour, 1, 1);
  paintFace(ctx);
  paintEelFace(ctx);
}
