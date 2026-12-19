import { drawYou } from '../../everysize/hud';
import { drawYouFigure } from '../../sharksize/art/you';
import { drawText } from '../../swallowyou/text';
import type { AnimalId } from '../art/animal';
import { animals } from '../art/roster';
import { STEPS, YOU_M } from '../ladder';
import { drawSand, drawWater, TINTS } from '../sea';
import { ease, PAPER_ON_INK, textWidth, YELLOW } from '../ui';

/**
 * The whole ladder in one line at one scale, herring to blue whale, with
 * you in your gap between the harbour seal and the Dall's porpoise (the
 * twist and the close). A camera on it: `focus` (world metres) at the
 * frame's centre, `scale` px per metre.
 */

export interface LineCam {
  readonly focus: number;
  readonly scale: number;
}

interface Slot {
  readonly id: AnimalId | 'you';
  readonly x: number;
  readonly length: number;
}

const GAP_M = 0.7;
const GROUND = 820;

/** A line-up: its slots (each one's start along the line, metres), its length and the camera that shows all of it. */
export interface Line {
  readonly slots: readonly Slot[];
  readonly length: number;
  readonly whole: LineCam;
}

/** The line-up of these ladder animals, small to big, you in your gap right after the harbour seal. */
export function makeLine(ids: readonly AnimalId[]): Line {
  const order: (AnimalId | 'you')[] = [...ids];
  order.splice(order.indexOf('harbourSeal') + 1, 0, 'you');
  let x = 0;
  const slots = order.map((id) => {
    const length = id === 'you' ? 0.5 : STEPS.find((s) => s.id === id)!.length;
    const slot = { id, x, length };
    x += length + GAP_M + length * 0.08;
    return slot;
  });
  const length = slots[slots.length - 1]!.x + slots[slots.length - 1]!.length;
  return { slots, length, whole: { focus: length / 2, scale: 1820 / length } };
}

/** The whole ladder's line-up (all twelve steps). */
export const LINE: Line = makeLine(STEPS.map((s) => s.id));
export const SLOTS: readonly Slot[] = LINE.slots;
export const LINE_M = LINE.length;
export const slotOf = (id: AnimalId | 'you', line: Line = LINE): Slot => line.slots.find((s) => s.id === id)!;
export const WHOLE: LineCam = LINE.whole;

const sx = (c: LineCam, x: number): number => 960 + (x - c.focus) * c.scale;

/** The line: every animal standing on the sand, you in your gap, optional small yous beside each (`buddies`) and a gift bow on you. */
export function drawLine(ctx: CanvasRenderingContext2D, t: number, c: LineCam, buddies: number, bow: number, line: Line = LINE): void {
  drawWater(ctx, TINTS.blue, t, -c.focus * 4);
  drawSand(ctx, GROUND, c.focus * c.scale);
  for (const s of line.slots) {
    const x0 = sx(c, s.x);
    if (x0 > 2000 || x0 + s.length * c.scale < -80) continue;
    if (s.id === 'you') {
      drawYouFigure(ctx, x0 + s.length * c.scale * 0.5, GROUND, YOU_M * c.scale, t);
      drawYou(ctx, x0 + s.length * c.scale * 0.5, Math.max(120, GROUND - YOU_M * c.scale - 20), t, 1, 0.7);
      if (bow > 0) drawBow(ctx, x0 + s.length * c.scale * 0.5, GROUND - YOU_M * c.scale * 0.55, Math.max(18, YOU_M * c.scale * 0.25), bow);
      continue;
    }
    const art = animals()[s.id];
    const len = s.length * c.scale;
    const y = GROUND - (art.depth - art.top) * len - 4;
    art.draw(ctx, { x: x0, y, length: len, t: t + s.x });
    if (buddies > 0) drawYouFigure(ctx, x0 - 6, GROUND, YOU_M * c.scale, t, buddies * 0.85);
  }
}

/** A gift bow. */
export function drawBow(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, a: number): void {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ff4d6d';
  ctx.strokeStyle = '#2a0a12';
  ctx.lineWidth = 3;
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + d * s, y - s * 0.6);
    ctx.lineTo(x + d * s, y + s * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.arc(x, y, s * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A camera eased between two. */
export const lerpCam = (a: LineCam, b: LineCam, u: number): LineCam => {
  const k = ease(u);
  return { focus: a.focus + (b.focus - a.focus) * k, scale: Math.exp(Math.log(a.scale) + (Math.log(b.scale) - Math.log(a.scale)) * k) };
};

/** A label over a slot. */
export function slotLabel(ctx: CanvasRenderingContext2D, c: LineCam, id: AnimalId | 'you', text: string, a: number, line: Line = LINE): void {
  const s = slotOf(id, line);
  if (a <= 0) return;
  const x = sx(c, s.x + s.length / 2);
  const w = textWidth(ctx, text, 44, 700, 520) + 48;
  ctx.save();
  ctx.globalAlpha = a * 0.82;
  ctx.fillStyle = '#06101c';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, GROUND + 30, w, 64, 32);
  ctx.fill();
  ctx.restore();
  drawText(ctx, text, { x, y: GROUND + 62, size: 44, maxWidth: 520 }, 700, a, PAPER_ON_INK);
}
