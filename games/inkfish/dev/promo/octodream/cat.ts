import { ellipse, INK, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { lump } from './den';

/** The sleeping cat (ginger tabby, curled on a cushion) in pen, hatching and wash. */

const FUR = '#e59a52';
const FUR_DARK = '#9c4f1b';
const FUR_LIGHT = '#f8d3a0';
const PAPER_FILL = '#fffaf0';
const CUSHION = '#b2465a';
const CUSHION_DARK = '#6a1f33';

export interface CatMotion {
  readonly paw: number;
  readonly ear: number;
  readonly whisk: number;
  readonly breath: number;
  readonly hop: number;
}

type Ctx = CanvasRenderingContext2D;

function shape(pen: Pen, pts: readonly Pt[], fill: string, shade: string, line = 3.6): void {
  pen.fill(pts, PAPER_FILL, 1);
  pen.fill(pts, fill, 0.96);
  pen.clipped(pts, () => pen.hatch(pts, 10, 0.85, 1.2, { color: shade, alpha: 0.32, onlyBelow: (Math.min(...pts.map((p) => p.y)) + Math.max(...pts.map((p) => p.y))) / 2 }));
  pen.closed(pts, line, INK);
}

function ear(pen: Pen, base: Pt, tip: Pt, wid: number, turn: number): void {
  const mid = { x: (base.x + tip.x) / 2, y: (base.y + tip.y) / 2 };
  const rot = (p: Pt): Pt => {
    const dx = p.x - base.x;
    const dy = p.y - base.y;
    return { x: base.x + dx * Math.cos(turn) - dy * Math.sin(turn), y: base.y + dx * Math.sin(turn) + dy * Math.cos(turn) };
  };
  const pts = [{ x: base.x - wid, y: base.y }, tip, { x: base.x + wid, y: base.y + 8 }].map(rot);
  shape(pen, pts, FUR, FUR_DARK, 3.4);
  const inner = [{ x: base.x - wid * 0.45, y: base.y - 4 }, { x: mid.x + (tip.x - mid.x) * 0.2, y: mid.y + (tip.y - mid.y) * 0.25 }, { x: base.x + wid * 0.45, y: base.y }].map(rot);
  pen.fill(inner, '#f0a8a8', 0.9);
}

/** Draws the cat centred on (cx, cy), `k` the size (1 ≈ 760 px long). */
export function drawCat(ctx: Ctx, cx: number, cy: number, k: number, m: CatMotion, boil: number): void {
  const pen = new Pen(ctx, 8800 + (boil % BOIL_FRAMES) * 977, 1.2);
  ctx.save();
  ctx.translate(cx, cy - 60 * m.hop * k);
  ctx.scale(k, k * (1 + 0.012 * m.breath));
  // The cushion.
  const cushion = lump(0, 250, 520, 120, 71, 0.04);
  shape(pen, cushion, CUSHION, CUSHION_DARK, 4);
  pen.stroke([{ x: -480, y: 250 }, { x: -250, y: 285 }, { x: 0, y: 292 }, { x: 250, y: 285 }, { x: 480, y: 250 }], 3, INK, 0.7);
  // Body and haunch.
  const body = lump(10, 60, 340, 190, 72, 0.035);
  shape(pen, body, FUR, FUR_DARK);
  const haunch = lump(190, 85, 190, 150, 73, 0.03);
  shape(pen, haunch, FUR, FUR_DARK);
  // Tabby stripes down the back.
  pen.clipped(body, () => {
    for (let i = 0; i < 7; i++) {
      const x = -90 + i * 62;
      pen.stroke([{ x, y: -140 }, { x: x + 12, y: -60 }, { x: x - 6, y: 10 }], 11 - i * 0.6, FUR_DARK, 0.8, false);
    }
  });
  // The tail curling round the front.
  const tail: Pt[] = [{ x: 330, y: 170 }, { x: 250, y: 235 }, { x: 60, y: 252 }, { x: -140, y: 240 }, { x: -270, y: 218 }];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, col] of [[60, INK], [51, FUR]] as const) {
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    tail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  ctx.strokeStyle = FUR_DARK;
  ctx.lineWidth = 16;
  for (const [x, y] of [[170, 246], [60, 253], [-60, 248], [-170, 232]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y - 20);
    ctx.lineTo(x + 6, y + 20);
    ctx.stroke();
  }
  ctx.restore();
  // The head, on its paws, facing us.
  const head = lump(-235, 30, 142, 122, 74, 0.03);
  const twitch = m.ear;
  ear(pen, { x: -330, y: -50 }, { x: -345, y: -190 }, 52, 0.12 * twitch);
  ear(pen, { x: -140, y: -50 }, { x: -125, y: -190 }, 52, -0.12 * twitch * 0.4);
  shape(pen, head, FUR, FUR_DARK);
  pen.clipped(head, () => {
    for (const x of [-290, -235, -180]) pen.stroke([{ x, y: -80 }, { x: x + 4, y: -30 }], 9, FUR_DARK, 0.75, false);
    pen.fill(ellipse(-235, 80, 62, 44, 20), FUR_LIGHT, 0.85);
  });
  // Closed, content eyes; a pink nose; a tiny mouth; whiskers that quiver.
  for (const ex of [-290, -180]) pen.stroke([{ x: ex - 28, y: 22 }, { x: ex, y: 42 }, { x: ex + 28, y: 22 }], 5, INK, 1, false);
  pen.fill([{ x: -252, y: 58 }, { x: -218, y: 58 }, { x: -235, y: 78 }], '#e87a8c', 1);
  pen.closed([{ x: -252, y: 58 }, { x: -218, y: 58 }, { x: -235, y: 78 }], 2.4, INK);
  pen.stroke([{ x: -235, y: 78 }, { x: -235, y: 92 }, { x: -255, y: 102 }], 3, INK, 1, false);
  pen.stroke([{ x: -235, y: 92 }, { x: -215, y: 102 }], 3, INK, 1, false);
  for (const s of [-1, 1]) {
    for (const [i, dy] of [-8, 8, 24].entries()) {
      const fan = m.whisk * 0.12 * (i - 1);
      const x0 = -235 + s * 55;
      pen.stroke([{ x: x0, y: 80 + dy }, { x: x0 + s * 80, y: 78 + dy * 1.6 + fan * 80 }, { x: x0 + s * 150, y: 80 + dy * 2.4 + fan * 160 }], 2.4, INK, 0.9, false);
    }
  }
  // The front paws under the chin; one jerks.
  const paw = (x: number, y: number, jerk: number): void => {
    const p = lump(x + 22 * jerk, y - 34 * Math.abs(jerk), 78, 44, 80 + Math.round(x), 0.04);
    shape(pen, p, FUR, FUR_DARK, 3.4);
    for (const dx of [-24, 0, 24]) pen.stroke([{ x: x + 22 * jerk + dx, y: y - 34 * Math.abs(jerk) + 6 }, { x: x + 22 * jerk + dx, y: y - 34 * Math.abs(jerk) + 30 }], 2.4, INK, 0.8, false);
  };
  paw(-330, 140, 0);
  paw(-165, 148, m.paw);
  ctx.restore();
}
