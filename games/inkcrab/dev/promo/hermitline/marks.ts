import { INK, PAPER_FILL, RED } from '../../../src/art/palette';
import { Pen, type Pt } from '../../../src/art/pen';
import { callout, drawClock, drawHopArc, drawWaiting } from '../chain/props';
import { drawTextLine } from '../captions';
import { lerp } from '../short';
import { SLOT_X, SLOT_Y, SLOTS, shellTop, widthOf, SLOT_SIZES } from './layout';
import {
  biggestLabel, chainArcAt, clockAt, clockTurnsAt, heartsAt, smallestLabel, sunAt, sunShows, ticketAt, ticketsAt, waitAt,
} from './story';

/**
 * The sketchbook marks over the scene, in the game's ballpoint: ticket
 * numbers over the line, the hop arcs, the waiting dots, a sun crossing the
 * sky and a clock, hearts and a queue ticket. Each takes how much of it shows.
 */
const SUN_PATH = { from: { x: 110, y: 400 }, to: { x: 760, y: 400 }, peak: 120 } as const;
const CLOCK = { x: 930, y: 420, r: 88 } as const;
const GOLD = '#f0b93a';

/** The sun: a gold disc with pen rays, riding an arc over the sky. */
export function drawSun(ctx: CanvasRenderingContext2D, u: number, show: number, boil: number): void {
  if (show <= 0) return;
  const x = lerp(SUN_PATH.from.x, SUN_PATH.to.x, u);
  const y = lerp(SUN_PATH.from.y, SUN_PATH.to.y, u) - SUN_PATH.peak * 4 * u * (1 - u);
  const r = 58;
  ctx.save();
  ctx.globalAlpha = show;
  const pen = new Pen(ctx, 500 + boil, 0.9);
  const disc = Array.from({ length: 33 }, (_, i) => ({ x: x + Math.cos((i / 32) * Math.PI * 2) * r, y: y + Math.sin((i / 32) * Math.PI * 2) * r }));
  pen.fill(disc, GOLD, 1);
  pen.stroke(disc, 4.5, INK, 1);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + u * 2;
    const [r0, r1] = [r + 14, r + (k % 2 ? 34 : 48)];
    pen.stroke([{ x: x + Math.cos(a) * r0, y: y + Math.sin(a) * r0 }, { x: x + Math.cos(a) * r1, y: y + Math.sin(a) * r1 }], 4, INK, 0.9, false);
  }
  ctx.restore();
}

/** A paper queue ticket with a number, tilted. */
function drawTicket(ctx: CanvasRenderingContext2D, at: Pt, w: number, h: number, tilt: number, text: string, size: number, alpha: number, boil: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(at.x, at.y);
  ctx.rotate(tilt);
  const pen = new Pen(ctx, 620 + boil, 0.7);
  // The torn edge: notches along the left and right sides.
  const notches = 5;
  const body: Pt[] = [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }];
  for (let k = 0; k <= notches * 2; k++) body.push({ x: w / 2 + (k % 2 ? -9 : 0), y: -h / 2 + (h * k) / (notches * 2) });
  body.push({ x: -w / 2, y: h / 2 });
  for (let k = notches * 2; k >= 0; k--) body.push({ x: -w / 2 + (k % 2 ? 9 : 0), y: -h / 2 + (h * k) / (notches * 2) });
  pen.fill(body, PAPER_FILL, 1);
  pen.stroke([...body, body[0]!], 3.2, INK, 0.95, false);
  ctx.restore();
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(tilt);
  drawTextLine(ctx, text, 0, size * 0.34, size, 700, alpha);
  ctx.restore();
}

/** A pen heart rising from `at`, `u` 0 .. 1 through its float. */
function drawHeart(ctx: CanvasRenderingContext2D, at: Pt, size: number, u: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha * (1 - u * u);
  ctx.translate(at.x, at.y - 70 * u);
  ctx.scale(size / 30, size / 30);
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(-34, -8, -14, -30, 0, -12);
  ctx.bezierCurveTo(14, -30, 34, -8, 0, 12);
  ctx.closePath();
  ctx.fillStyle = RED;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

/** The marks: tickets, hop arcs, waiting dots, labels, the sun and clock, hearts, the queue ticket. */
export function drawMarks(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const tickets = ticketsAt(t);
  for (let slot = 1; slot < SLOTS; slot++) {
    const top = shellTop(slot);
    drawTicket(ctx, { x: top.x, y: top.y - 18 }, 84, 78, 0.06 * Math.sin(slot * 2.1), String(slot), 60, tickets, boil);
  }
  for (let slot = 1; slot < SLOTS; slot++) {
    const arc = chainArcAt(slot, t);
    drawHopArc(ctx, shellTop(slot), shellTop(slot - 1), 90, arc, Math.min(1, arc * 3), false);
  }
  for (let slot = 1; slot < SLOTS; slot++) {
    const top = shellTop(slot);
    drawWaiting(ctx, { x: top.x, y: top.y - 30 }, waitAt(t), t, slot * 0.17);
  }
  const hearts = heartsAt(t);
  for (let slot = 0; slot < SLOTS - 1; slot++) {
    const u = (t * 0.9 + slot * 0.23) % 1;
    drawHeart(ctx, { x: SLOT_X[slot]! + 20, y: SLOT_Y[slot]! - widthOf(SLOT_SIZES[slot]!) * 0.62 }, 34, u, hearts);
  }
  callout(ctx, 'biggest', { x: SLOT_X[1]!, y: shellTop(1).y - 20 }, null, biggestLabel(t), 78, boil);
  callout(ctx, 'smallest', { x: Math.max(250, SLOT_X[SLOTS - 1]!), y: shellTop(SLOTS - 1).y - 14 }, null, smallestLabel(t), 78, boil);
  drawSun(ctx, sunAt(t), sunShows(t), boil);
  drawClock(ctx, CLOCK, CLOCK.r, clockAt(t), clockTurnsAt(t), boil);
  const ticket = ticketAt(t);
  drawTicket(ctx, { x: 540, y: 560 + 30 * (1 - ticket) - 10 * Math.sin(t * 5) }, 520, 190, -0.07 + 0.03 * Math.sin(t * 4), 'No. 1204', 130, ticket, boil);
  // A sleepy "z z z" drifting up from the last crab in the line while it waits for its number.
  for (let k = 0; k < 3; k++) {
    const u = (t * 0.6 + k / 3) % 1;
    drawTextLine(ctx, 'z', SLOT_X[SLOTS - 1]! - 30 + 38 * k + 10 * u, shellTop(SLOTS - 1).y - 20 - 120 * u, 54 + 14 * k, 700, ticket * Math.sin(Math.PI * u));
  }
}
