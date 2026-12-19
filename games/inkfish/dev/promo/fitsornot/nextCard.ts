import { PAPER } from '../../../src/art/pen';
import { drawTextLine } from '../captions';
import { clamp01, ramp, smooth, VIDEO } from '../short';
import { PAPER_ON_INK } from './words';

/**
 * The last ~1.5 s of every episode: the next meal as a dark silhouette in a
 * pool of light, with "next: ???" (one silhouette), or two silhouettes and
 * "you pick" when viewers vote in the pinned comment.
 *
 * The card fades in over the scene (the water stays, so it is the same sea)
 * and holds to the loop point; there the short cuts straight back to frame 1,
 * the meal already in Fang's jaws. Just before the cut the silhouettes lunge
 * a little closer, and the episode's sounds put a whoosh across the cut, so
 * the cut reads as Fang lunging at the next meal: the loop still flows.
 */

export type CardMode = 'mystery' | 'vote';

export interface NextCard {
  readonly mode: CardMode;
  /** When the card starts fading in; it holds until the loop point. */
  readonly from: number;
  readonly loopS: number;
}

export const CARD_WORDS: Readonly<Record<CardMode, string>> = { mystery: 'next: ???', vote: 'you pick' };
const FADE_IN = 0.25;
/** How dark the scene goes behind the card. */
const DIM = 0.86;
/** The lunge before the cut: this long before the loop point. */
export const LUNGE_S = 0.22;
const WORDS = { y: 450, size: 128 } as const;
const OR = { y: 845, size: 92 } as const;
/** The names under the vote card's silhouettes: below the slots, well above the credit. */
const LABEL = { gap: 62, size: 72 } as const;
/** How bright the markings show on the dark shape. */
const MARKS_ALPHA = 0.38;

/** Where each silhouette sits and the box it fits, screen px. */
export function cardSlots(mode: CardMode): readonly { readonly x: number; readonly y: number; readonly w: number; readonly h: number }[] {
  return mode === 'mystery'
    ? [{ x: 540, y: 820, w: 560, h: 440 }]
    : [{ x: 280, y: 830, w: 380, h: 330 }, { x: 800, y: 830, w: 380, h: 330 }];
}

/** How far in the card is: 0 not yet .. 1 fully up (it holds at 1 to the loop point). */
export const cardAt = (c: NextCard, t: number): number => (t < c.from || t >= c.loopS ? 0 : smooth((t - c.from) / FADE_IN));

/** The silhouettes' size: popping in with an overshoot, a breath while they wait, a lunge closer just before the cut. */
export function silhouetteScale(c: NextCard, t: number, i: number): number {
  const s = t - c.from - 0.06 * i;
  if (s < 0) return 0;
  const pop = s < 0.16 ? 0.7 + 0.42 * smooth(s / 0.16) : 1.12 - 0.12 * smooth((s - 0.16) / 0.18);
  const breath = 0.02 * Math.sin(2 * Math.PI * 1.2 * s);
  const lunge = 0.1 * ramp(t, c.loopS - LUNGE_S, c.loopS);
  return pop + breath + lunge;
}

/** A shape cut from a drawing: dark for the silhouette, pale for its rim. */
export interface Silhouette {
  readonly dark: HTMLCanvasElement;
  readonly pale: HTMLCanvasElement;
  /** Its markings, faintly lit on the dark shape (a clownfish's bands), so it reads as that one animal. */
  readonly marks?: HTMLCanvasElement;
  /** Its name under it on a vote card; a mystery card never names it. */
  readonly label?: string;
}

/** Which pixels of the drawing are its markings, from their colour. */
export type MarkTest = (r: number, g: number, b: number) => boolean;

const SHADOW = '#070b1d';
const RIM = '#c9d6ff';

/** The silhouette of whatever `paint` draws on a `w` x `h` canvas, cropped to the drawing. */
export function silhouetteOf(w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void, marks?: MarkTest): Silhouette {
  const src = document.createElement('canvas');
  src.width = w;
  src.height = h;
  const sctx = src.getContext('2d', { willReadFrequently: true })!;
  paint(sctx);
  const data = sctx.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! > 24) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
    }
  }
  if (x1 < x0) throw new Error('silhouetteOf: the drawing is empty');
  const tint = (colour: string): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = x1 - x0 + 1;
    out.height = y1 - y0 + 1;
    const o = out.getContext('2d')!;
    o.drawImage(src, -x0, -y0);
    o.globalCompositeOperation = 'source-in';
    o.fillStyle = colour;
    o.fillRect(0, 0, out.width, out.height);
    return out;
  };
  const shape = { dark: tint(SHADOW), pale: tint(RIM) };
  return marks ? { ...shape, marks: marksOf(data, w, x0, y0, shape.dark, marks) } : shape;
}

/** The drawing's markings as a pale layer, cropped like the silhouette. */
function marksOf(data: Uint8ClampedArray, w: number, x0: number, y0: number, like: HTMLCanvasElement, test: MarkTest): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = like.width;
  out.height = like.height;
  const o = out.getContext('2d')!;
  const img = o.createImageData(out.width, out.height);
  for (let y = 0; y < out.height; y++) {
    for (let x = 0; x < out.width; x++) {
      const i = ((y + y0) * w + (x + x0)) * 4;
      if (data[i + 3]! < 128 || !test(data[i]!, data[i + 1]!, data[i + 2]!)) continue;
      const j = (y * out.width + x) * 4;
      img.data.set([0xc9, 0xd6, 0xff, 255], j);
    }
  }
  o.putImageData(img, 0, 0);
  return out;
}

/** The same silhouette with its name, for a vote card. */
export const labelled = (s: Silhouette, label: string): Silhouette => ({ ...s, label });

function drawSilhouette(ctx: CanvasRenderingContext2D, s: Silhouette, slot: { x: number; y: number; w: number; h: number }, scale: number, t: number): void {
  const fit = Math.min(slot.w / s.dark.width, slot.h / s.dark.height) * scale;
  const w = s.dark.width * fit;
  const h = s.dark.height * fit;
  const bob = 8 * Math.sin(2 * Math.PI * 0.9 * t + slot.x);
  // A pool of light behind it, so a dark shape reads on dark water.
  const r = Math.max(slot.w, slot.h) * 0.62;
  const g = ctx.createRadialGradient(slot.x, slot.y, 0, slot.x, slot.y, r);
  g.addColorStop(0, 'rgba(150,170,235,0.55)');
  g.addColorStop(0.55, 'rgba(110,135,210,0.25)');
  g.addColorStop(1, 'rgba(110,135,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(slot.x - r, slot.y - r, 2 * r, 2 * r);
  const x = slot.x - w / 2;
  const y = slot.y - h / 2 + bob;
  // A faint pale rim all round, then the shape, thickened a little so thin parts (spines, fins) stay solid dark.
  const base = ctx.globalAlpha;
  ctx.globalAlpha = base * 0.35;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.drawImage(s.pale, x + 6 * Math.cos(a), y + 6 * Math.sin(a), w, h);
  }
  ctx.globalAlpha = base;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.drawImage(s.dark, x + 2.5 * Math.cos(a), y + 2.5 * Math.sin(a), w, h);
  }
  ctx.drawImage(s.dark, x, y, w, h);
  if (s.marks) {
    // The markings softly lit: a few offset passes so their edges glow rather than cut.
    ctx.globalAlpha = base * MARKS_ALPHA * 0.25;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.drawImage(s.marks, x + 3 * Math.cos(a), y + 3 * Math.sin(a), w, h);
    }
    ctx.globalAlpha = base * MARKS_ALPHA;
    ctx.drawImage(s.marks, x, y, w, h);
    ctx.globalAlpha = base;
  }
}

/** Draws the card over the scene at loop time `t`; `shapes` are the next meal(s), in slot order. */
export function drawNextCard(ctx: CanvasRenderingContext2D, c: NextCard, t: number, shapes: readonly Silhouette[]): void {
  const a = cardAt(c, t);
  if (a <= 0) return;
  const slots = cardSlots(c.mode);
  if (shapes.length !== slots.length) throw new Error(`a ${c.mode} card takes ${slots.length} silhouette(s), got ${shapes.length}`);
  ctx.save();
  ctx.fillStyle = `rgba(3,6,18,${(DIM * a).toFixed(3)})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.globalAlpha = a;
  shapes.forEach((s, i) => {
    ctx.save();
    ctx.globalAlpha = a;
    drawSilhouette(ctx, s, slots[i]!, silhouetteScale(c, t, i), t);
    ctx.restore();
  });
  ctx.restore();
  const words = clamp01((t - c.from - 0.08) / 0.18);
  drawTextLine(ctx, CARD_WORDS[c.mode], VIDEO.width / 2, WORDS.y, WORDS.size, 700, words, PAPER_ON_INK);
  if (c.mode !== 'vote') return;
  drawTextLine(ctx, 'or', VIDEO.width / 2, OR.y, OR.size, 700, words, { fill: PAPER, halo: '#05091a' });
  shapes.forEach((s, i) => {
    const slot = slots[i]!;
    if (s.label) drawTextLine(ctx, s.label, slot.x, labelY(slot), LABEL.size, 700, words, PAPER_ON_INK);
  });
}

/** Where a vote card's name sits under its slot (the text's middle), screen px. */
export const labelY = (slot: { readonly y: number; readonly h: number }): number => slot.y + slot.h / 2 + LABEL.gap;
/** The names' size, px. */
export const LABEL_SIZE = LABEL.size;
