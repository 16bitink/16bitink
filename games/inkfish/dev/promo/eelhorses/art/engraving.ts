import type { Pt } from '../../../../src/art/pen';
import { smoothPath } from '../../monkseal/paths';
import { path, smoothLoop } from '../../seal/art/paint';

/**
 * The old book's plate: a period engraving in sepia line, a horse standing in
 * the pool to its knees, head flung up, and an electric eel rising at its
 * foreleg. Outlines, a few interior lines and parallel hatching for shade
 * (crossed where it is darkest), as in an 1800s travel book. Local units: the
 * plate's frame is -170..170 by -200..130; the water's surface at y 40.
 */

const SEPIA = '#4a3420';
const PAPER = '#e6d2a0';
const WATER = 40;

/** The horse's body, neck and head, facing left: withers -118, the chest's knob at the front, the long head angled down from a high poll. */
const HORSE: readonly Pt[] = [
  { x: 0, y: -118 }, { x: 40, y: -110 }, { x: 80, y: -108 }, { x: 112, y: -115 }, { x: 134, y: -108 }, { x: 147, y: -90 }, { x: 148, y: -68 },
  { x: 140, y: -50 }, { x: 112, y: -36 }, { x: 60, y: -30 }, { x: 10, y: -32 }, { x: -22, y: -36 }, { x: -38, y: -42 }, { x: -46, y: -56 },
  { x: -58, y: -66 }, { x: -60, y: -82 }, { x: -64, y: -104 }, { x: -68, y: -126 }, { x: -74, y: -140 }, { x: -86, y: -144 }, { x: -100, y: -138 },
  { x: -114, y: -130 }, { x: -124, y: -126 }, { x: -131, y: -131 }, { x: -133, y: -140 }, { x: -129, y: -150 }, { x: -118, y: -166 }, { x: -104, y: -184 },
  { x: -90, y: -200 }, { x: -76, y: -207 }, { x: -62, y: -202 }, { x: -44, y: -180 }, { x: -22, y: -148 },
];

/** A leg as its front and back edges, top to hoof (the water hides the hoof). */
interface Leg {
  readonly front: readonly Pt[];
  readonly back: readonly Pt[];
}
const FORE: Leg = {
  front: [{ x: -42, y: -48 }, { x: -38, y: -20 }, { x: -35, y: 8 }, { x: -33, y: 18 }, { x: -35, y: 30 }, { x: -35, y: 60 }],
  back: [{ x: -18, y: -36 }, { x: -22, y: -12 }, { x: -24, y: 10 }, { x: -21, y: 18 }, { x: -25, y: 30 }, { x: -25, y: 60 }],
};
const HIND: Leg = {
  front: [{ x: 116, y: -40 }, { x: 124, y: -16 }, { x: 130, y: 6 }, { x: 131, y: 30 }, { x: 131, y: 60 }],
  back: [{ x: 146, y: -64 }, { x: 146, y: -32 }, { x: 150, y: -4 }, { x: 152, y: 6 }, { x: 143, y: 22 }, { x: 142, y: 60 }],
};

function stroke(ctx: CanvasRenderingContext2D, pts: readonly Pt[], w: number, closed = false): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  if (closed) ctx.closePath();
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
}

/** Parallel hatching at an angle over a box, clipped to whatever clip is set. */
function hatch(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, angle: number, gap: number, w: number): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const r = Math.hypot(x1 - x0, y1 - y0);
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  ctx.beginPath();
  for (let d = -r; d <= r; d += gap) {
    ctx.moveTo(cx - c * r - s * d, cy - s * r + c * d);
    ctx.lineTo(cx + c * r - s * d, cy + s * r + c * d);
  }
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = w;
  ctx.stroke();
}

/** Fills a shape with paper, then shades a region of it with hatching. */
function shaded(ctx: CanvasRenderingContext2D, shape: readonly Pt[], shade: () => void): void {
  path(ctx, shape);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.save();
  path(ctx, shape);
  ctx.clip();
  shade();
  ctx.restore();
}

function leg(ctx: CanvasRenderingContext2D, l: Leg, dx: number, dark: boolean): void {
  const move = (q: Pt): Pt => ({ x: q.x + dx, y: q.y });
  const [front, back] = [l.front.map(move), l.back.map(move)];
  const shape = smoothLoop([...front, ...[...back].reverse()], 3);
  shaded(ctx, shape, () => {
    hatch(ctx, -200, -80, 200, 80, 1.2, dark ? 2.6 : 4, 0.9);
    if (dark) hatch(ctx, -200, -80, 200, 80, -0.5, 3.2, 0.7);
  });
  stroke(ctx, smoothPath(front, 4), 1.6);
  stroke(ctx, smoothPath(back, 4), 1.6);
  // The knee's or the hock's crease.
  stroke(ctx, [front[3]!, { x: (front[3]!.x + back[3]!.x) / 2, y: front[3]!.y + 3 }], 0.9);
}

function horse(ctx: CanvasRenderingContext2D): void {
  // The far legs first, darker.
  leg(ctx, FORE, 14, true);
  leg(ctx, HIND, -12, true);
  // The tail, flowing in long strokes.
  for (let i = 0; i < 7; i++) stroke(ctx, smoothPath([{ x: 144, y: -104 }, { x: 160 + i, y: -86 + i }, { x: 164 + i * 1.5, y: -50 }, { x: 158 + i * 2, y: -12 + i * 2 }], 4), 1);
  const shape = smoothLoop(HORSE, 4);
  shaded(ctx, shape, () => {
    // The belly, the jaw's underside and the neck's underside in shade; crossed under the belly.
    ctx.save();
    ctx.beginPath();
    ctx.rect(-200, -64, 400, 60);
    ctx.clip();
    hatch(ctx, -80, -70, 160, -20, 0.4, 3.2, 0.9);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(-200, -44, 400, 30);
    ctx.clip();
    hatch(ctx, -80, -50, 160, -20, -0.7, 3.4, 0.8);
    ctx.restore();
    ctx.save();
    path(ctx, [{ x: -72, y: -136 }, { x: -52, y: -160 }, { x: -30, y: -110 }, { x: -40, y: -60 }, { x: -62, y: -62 }]);
    ctx.clip();
    hatch(ctx, -90, -160, -20, -50, 1.0, 3.6, 0.8);
    ctx.restore();
    // The haunch and the shoulder's rounding: short contour strokes.
    for (let i = 0; i < 5; i++) stroke(ctx, smoothPath([{ x: 128 + i * 3, y: -100 }, { x: 136 + i * 2, y: -80 }, { x: 132 + i, y: -56 }], 3), 0.7);
    for (let i = 0; i < 4; i++) stroke(ctx, smoothPath([{ x: -12 + i * 4, y: -96 }, { x: -18 + i * 4, y: -70 }, { x: -30 + i * 3, y: -48 }], 3), 0.7);
  });
  stroke(ctx, shape, 1.8, true);
  // Interior line: the shoulder, the jaw's round back edge, the eye, the nostril, the mouth.
  stroke(ctx, smoothPath([{ x: -4, y: -112 }, { x: -24, y: -80 }, { x: -50, y: -60 }], 4), 1);
  stroke(ctx, smoothPath([{ x: -90, y: -170 }, { x: -78, y: -160 }, { x: -74, y: -148 }, { x: -82, y: -141 }], 4), 1.1);
  stroke(ctx, smoothPath([{ x: -98, y: -170 }, { x: -110, y: -158 }], 3), 0.8);
  path(ctx, smoothLoop([{ x: -97, y: -181 }, { x: -91, y: -184 }, { x: -86, y: -181 }, { x: -91, y: -178 }], 3));
  ctx.fillStyle = SEPIA;
  ctx.fill();
  stroke(ctx, smoothPath([{ x: -100, y: -185 }, { x: -91, y: -189 }, { x: -83, y: -184 }], 3), 0.9);
  stroke(ctx, smoothPath([{ x: -126, y: -146 }, { x: -122, y: -152 }, { x: -117, y: -148 }], 3), 1.2);
  stroke(ctx, [{ x: -131, y: -133 }, { x: -119, y: -134 }], 1);
  // Ears pricked, the mane and forelock in fine flowing strokes.
  for (const [x, lean] of [[-80, -6], [-70, -1]] as const) path(ctx, [{ x: x - 4, y: -204 }, { x: x + lean, y: -226 }, { x: x + 5, y: -204 }]);
  ctx.fillStyle = PAPER;
  ctx.fill();
  for (const [x, lean] of [[-80, -6], [-70, -1]] as const) stroke(ctx, [{ x: x - 4, y: -204 }, { x: x + lean, y: -226 }, { x: x + 5, y: -204 }], 1.3);
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const root = { x: -64 + u * 62, y: -201 + u * 81 };
    stroke(ctx, smoothPath([root, { x: root.x + 8, y: root.y + 4 }, { x: root.x + 12 + (i % 3) * 2, y: root.y + 14 }], 3), 1);
  }
  for (let i = 0; i < 3; i++) stroke(ctx, smoothPath([{ x: -78, y: -204 }, { x: -86 - i * 2, y: -198 }, { x: -92 - i * 3, y: -190 + i }], 3), 0.9);
  // The near legs over the body.
  leg(ctx, FORE, 0, false);
  leg(ctx, HIND, 0, false);
}

/** The eel: a long tube rising out of the water, arched, its blunt head at the horse's foreleg. */
function eel(ctx: CanvasRenderingContext2D): void {
  const spine = smoothPath([{ x: -46, y: 8 }, { x: -70, y: -12 }, { x: -104, y: -10 }, { x: -126, y: 20 }, { x: -134, y: 60 }], 8);
  const n = spine.length - 1;
  const half = (i: number): number => 11 - (i / n) * 3;
  const side = (k: number): Pt[] => spine.map((p, i) => {
    const a = spine[Math.max(0, i - 1)]!;
    const b = spine[Math.min(n, i + 1)]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return { x: p.x - ((b.y - a.y) / l) * half(i) * k, y: p.y + ((b.x - a.x) / l) * half(i) * k };
  });
  const [top, bottom] = [side(1), side(-1)];
  const shape = [...top, ...[...bottom].reverse()];
  shaded(ctx, shape, () => {
    // Long lines down the body's shaded half, crossed near the belly.
    for (let k = -0.9; k < 0.2; k += 0.22) stroke(ctx, side(k), 0.8);
    for (let i = 4; i < n; i += 3) stroke(ctx, [bottom[i]!, { x: (bottom[i]!.x + spine[i]!.x) / 2, y: (bottom[i]!.y + spine[i]!.y) / 2 }], 0.8);
  });
  stroke(ctx, shape, 1.6, true);
  // The small eye and the wide mouth at the snout.
  ctx.beginPath();
  ctx.arc(spine[2]!.x - 2, spine[2]!.y - 5, 1.8, 0, Math.PI * 2);
  ctx.fillStyle = SEPIA;
  ctx.fill();
  stroke(ctx, [{ x: spine[0]!.x - 2, y: spine[0]!.y + 4 }, { x: spine[3]!.x, y: spine[3]!.y + 5 }], 1);
  // Its shock: engraved zigzags at the leg.
  for (const [dy, len] of [[-10, 18], [4, 22], [16, 16]] as const) {
    stroke(ctx, [{ x: -44, y: dy }, { x: -44 + len * 0.3, y: dy - 6 }, { x: -44 + len * 0.55, y: dy + 2 }, { x: -44 + len, y: dy - 8 }], 1.1);
  }
}

export function drawEngraving(ctx: CanvasRenderingContext2D): void {
  // The sky's fine horizontal lines, the water's denser ones, rings where the legs and the eel break it.
  ctx.save();
  ctx.beginPath();
  ctx.rect(-170, -200, 340, WATER + 200);
  ctx.clip();
  hatch(ctx, -170, -200, 170, WATER, 0, 7, 0.5);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-170, WATER, 340, 90);
  ctx.clip();
  hatch(ctx, -170, WATER, 170, 130, 0, 3.4, 0.9);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-170, -200, 340, WATER + 200);
  ctx.clip();
  horse(ctx);
  eel(ctx);
  ctx.restore();
  for (const [x, w] of [[-26, 30], [140, 26], [-130, 30]] as const) {
    ctx.beginPath();
    ctx.ellipse(x, WATER + 1, w, 4, 0, 0, Math.PI * 2);
    ctx.strokeStyle = SEPIA;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}
