import { ellipse, PAPER, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { CAPTION_FONT, drawTextLine, INK_ON_PAPER } from '../captions';
import { eyeOf, lipTips, texScale, type FangLook } from '../fitsornot/fang';
import type { Silhouette } from '../fitsornot/nextCard';
import { TAG_BOX, TAG_FONT_SIZE } from '../fitsornot/tag';
import { PAPER_ON_INK } from '../fitsornot/words';
import { NEXT, PICKED } from './words';

/** The episode's cartoon bits: sparks off the tentacles, sausage lips, the dream bubble, the "you picked it" tag. */

const LINE = '#16283a';
const SPARKS = ['#fff6b0', '#ffffff', '#ff9ad0'] as const;

/** One zigzag spark from `from` out along `a`. */
function bolt(ctx: CanvasRenderingContext2D, from: Pt, a: number, len: number, width: number): void {
  const pts = [0, 0.34, 0.5, 1].map((u, i) => {
    const off = [0, 0.16, -0.16, 0][i]! * len;
    return { x: from.x + Math.cos(a) * len * u - Math.sin(a) * off, y: from.y + Math.sin(a) * len * u + Math.cos(a) * off };
  });
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
}

/** Tiny sparks crackling round `at`, a fresh handful every 1/12 s, `amount` 0 .. 1. */
export function drawSparks(ctx: CanvasRenderingContext2D, at: Pt, reach: number, amount: number, t: number): void {
  if (amount <= 0) return;
  const rng = createRng(500 + Math.floor(t * 12));
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, reach * 1.5);
  glow.addColorStop(0, `rgba(255,245,170,${0.4 * amount})`);
  glow.addColorStop(1, 'rgba(255,245,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(at.x - reach * 1.5, at.y - reach * 1.5, reach * 3, reach * 3);
  ctx.globalAlpha = amount;
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * Math.PI * 2 + rng() * 0.4;
    const r = reach * (0.35 + 0.55 * rng());
    const from = { x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r * 0.85 };
    const len = 44 + 62 * rng();
    ctx.strokeStyle = LINE;
    bolt(ctx, from, a, len, 13);
    ctx.strokeStyle = SPARKS[i % 3]!;
    bolt(ctx, from, a, len, 6.5);
  }
  ctx.restore();
}

/** One plump lip pouting forward from the origin (its back end), `w` long: thin at the corner of the mouth, fat at the front. */
function sausage(pen: Pen, w: number, h: number, flip: 1 | -1): void {
  const n = 22;
  const fat = (u: number): number => h * 0.5 * (0.45 + 0.75 * Math.sin((Math.PI / 2) * u)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.6) / 0.4) ** 2)) * Math.min(1, u / 0.06 + 0.3);
  // The lip curls away from the mouth at the front: a pout.
  const mid = (u: number): number => -flip * h * 0.2 * u ** 3;
  const edge = (s: number): Pt[] => Array.from({ length: n + 1 }, (_, i) => ({ x: (i / n) * w, y: mid(i / n) + s * fat(i / n) }));
  const shape = [...edge(-1), ...edge(1).reverse()];
  pen.fill(shape, '#ef7f98', 1);
  pen.clipped(shape, () => {
    pen.fill([...edge(0.25), ...edge(1.1).reverse()], '#b83a63', 0.6);
    pen.fill(ellipse(w * 0.68, mid(0.68) - fat(0.68) * 0.5, w * 0.17, h * 0.09, 20), '#fff0f2', 0.9);
    for (let i = 3; i <= 20; i += 2) {
      const u = i / n;
      pen.hair([{ x: u * w, y: mid(u) + fat(u) * 0.35 }, { x: u * w - 3, y: mid(u) + fat(u) * 0.95 }], 2, '#6d1836', 0.55);
    }
  });
  pen.stroke([...shape, shape[0]!], 3.8, LINE);
}

/** His lips stung and swollen into a pout past the front of his muzzle, under his eye. `amount` 0 .. ~1.1. */
export function drawPuffyLips(ctx: CanvasRenderingContext2D, f: FangLook, amount: number, seed: number): void {
  if (amount <= 0.03) return;
  const { upper, lower } = lipTips(f);
  const k = texScale(f);
  const size = Math.min(1.15, amount);
  /** Rooted on its jaw: everything grows out of the jaw's tip, so it never floats off while it swells. */
  const lip = (tip: Pt, drop: number, turn: number, w: number, h: number, flip: 1 | -1, back: number): void => {
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(-f.tilt + turn);
    ctx.scale(0.55 + 0.45 * size, size);
    ctx.translate(-back * k, drop * k);
    sausage(new Pen(ctx, seed, 0.8), w * k, h * k, flip);
    ctx.restore();
  };
  // Open, the jaws slope apart, and the lips with them.
  lip(lower, 2, 0.1 + 0.3 * f.jaw, 38, 21, -1, 26);
  // His fangs still poke out between them.
  ctx.save();
  ctx.translate(upper.x, upper.y);
  ctx.rotate(-f.tilt);
  const pen = new Pen(ctx, seed, 0.5);
  for (const [x, len] of [[-3, 11], [7, 14]] as const) {
    const root = 13 * k * size;
    const fang = [{ x: x * k, y: root }, { x: (x + 5) * k, y: root }, { x: (x + 1.5) * k, y: root + len * k * Math.min(1, size) }];
    pen.fill(fang, '#fbf6ea', 1);
    pen.stroke([...fang, fang[0]!], 3, LINE);
  }
  ctx.restore();
  lip(upper, 9, 0.04 - 0.12 * f.jaw, 36, 19, 1, 15);
}

/** A brow resting on the top of his eye, low at the front: sly or sulky. `amount` 0 .. 1. */
export function drawLowBrow(ctx: CanvasRenderingContext2D, f: FangLook, amount: number): void {
  if (amount <= 0.01) return;
  const { at, r } = eyeOf(f);
  ctx.save();
  ctx.translate(at.x, at.y - 0.3 * r * (1 - amount));
  ctx.rotate(-f.tilt);
  ctx.globalAlpha = amount;
  ctx.beginPath();
  ctx.moveTo(-1.2 * r, -1.02 * r);
  ctx.quadraticCurveTo(0, -1.42 * r, 1.12 * r, -0.42 * r);
  ctx.quadraticCurveTo(0.05 * r, -1.02 * r, -1.2 * r, -1.02 * r);
  ctx.closePath();
  ctx.fillStyle = '#1b3478';
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = r * 0.16;
  ctx.strokeStyle = '#12235a';
  ctx.stroke();
  ctx.restore();
}

/** The game's credit (credit.ts has its timing), up in the clear water beside the tags, outlined like the captions. */
export function drawTopCredit(ctx: CanvasRenderingContext2D, alpha: number): void {
  drawTextLine(ctx, 'InkFish · 16bit.ink', 862, TAG_BOX.y + 47, 46, 700, alpha, PAPER_ON_INK);
}

const BUBBLE = { x: 690, y: 560, rx: 300, ry: 170 } as const;

function cloud(cx: number, cy: number, rx: number, ry: number): Pt[] {
  return Array.from({ length: 120 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2;
    const puff = 1 + 0.075 * Math.abs(Math.sin(a * 5.5));
    return { x: cx + Math.cos(a) * rx * puff, y: cy + Math.sin(a) * ry * puff };
  });
}

/** Fang's dream (`eye`: his eye on screen): a paper cloud with the next meal's silhouette and "next: ???", puffs leading up from his head. */
export function drawDream(ctx: CanvasRenderingContext2D, eye: Pt, amount: number, next: Silhouette, seed: number, t: number): void {
  if (amount <= 0.01) return;
  const pen = new Pen(ctx, seed, 0.9);
  ctx.save();
  for (const [u, r] of [[0.08, 13], [0.38, 20], [0.7, 28]] as const) {
    const c = { x: eye.x + 40 + (BUBBLE.x - 240 - eye.x) * u, y: eye.y - 80 + (BUBBLE.y + 60 - eye.y + 80) * u };
    const dot = ellipse(c.x, c.y, r * amount, r * 0.85 * amount, 20);
    pen.fill(dot, PAPER, 1);
    pen.stroke([...dot, dot[0]!], 3.5, LINE);
  }
  ctx.translate(BUBBLE.x, BUBBLE.y + 6 * Math.sin(t * 4));
  ctx.scale(amount, amount);
  const shape = cloud(0, 0, BUBBLE.rx, BUBBLE.ry);
  pen.fill(shape, PAPER, 1);
  pen.clipped(shape, () => pen.hatch(shape, 11, 0.7, 1.4, { alpha: 0.28, color: '#7a8fb8', onlyBelow: BUBBLE.ry * 0.45 }));
  pen.stroke([...shape, shape[0]!], 5, LINE);
  const h = 170;
  const w = (h * next.dark.width) / next.dark.height;
  ctx.save();
  ctx.translate(0, 52);
  ctx.rotate(0.06 * Math.sin(t * 5));
  ctx.drawImage(next.dark, -w / 2, -h / 2, w, h);
  ctx.restore();
  ctx.restore();
  if (amount > 0.6) drawTextLine(ctx, NEXT, BUBBLE.x, BUBBLE.y - 66, 96, 700, Math.min(1, (amount - 0.6) / 0.3), INK_ON_PAPER);
}

/** A second small pill beside the series tag: warm, so it reads as a thank-you to the voters. */
export function drawPickedTag(ctx: CanvasRenderingContext2D, tag: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }): void {
  ctx.save();
  ctx.font = `700 ${TAG_FONT_SIZE}px ${CAPTION_FONT}`;
  const w = ctx.measureText(PICKED).width + 2 * TAG_BOX.pad;
  const x = tag.x + tag.w + 14;
  ctx.beginPath();
  ctx.roundRect(x, tag.y, w, tag.h, tag.h / 2);
  ctx.fillStyle = '#f7a13a';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = LINE;
  ctx.stroke();
  ctx.fillStyle = LINE;
  ctx.textBaseline = 'middle';
  ctx.fillText(PICKED, x + TAG_BOX.pad, tag.y + tag.h / 2 + 3);
  ctx.restore();
}
