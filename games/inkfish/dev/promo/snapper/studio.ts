import { drawTextLine, INK_ON_PAPER } from '../captions';
import { VIDEO } from '../short';
import type { Cast } from './art/cast';
import { MAN, SCALE, TURTLE_SIDE } from './art/geometry';
import { KILOS_TEXT, POUNDS_TEXT, TEXT } from './script';
import { amazedAt, dropAt, kilosAt, needleAt, poundsAt, shakeAt } from './story';

/**
 * The size beat, in a bright studio on paper: the turtle side-on on a freight platform scale, a man beside it for
 * scale (the turtle, head to tail, a bit over three quarters his height, about right for a 200 lb animal), the
 * needle swinging up and "200+ lb (90+ kg)" over it.
 */

/** Where the floor is, and the man's height (screen px). */
export const GROUND_Y = 1180;
const MAN_H = 860;
const MAN_X = 878;
/** The turtle's length head to tail as a share of the man's height. */
export const TURTLE_TO_MAN = 0.78;
const TURTLE_LEN = MAN_H * TURTLE_TO_MAN;
const SCALE_K = (TURTLE_LEN * 0.64) / (SCALE.platformX1 - SCALE.platformX0);
const SCALE_MID_X = 335;

/** The needle's sweep: from empty (lower left) to the 200 lb mark. */
const NEEDLE_FROM = (-135 * Math.PI) / 180;
const NEEDLE_TO = (50 * Math.PI) / 180;

function drawBackdrop(ctx: CanvasRenderingContext2D): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const g = ctx.createRadialGradient(W * 0.45, H * 0.42, 80, W * 0.5, H * 0.5, H * 0.75);
  g.addColorStop(0, '#f7ecd2');
  g.addColorStop(0.6, '#e8d6b0');
  g.addColorStop(1, '#bfa57a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // The floor: a little darker, its edge soft.
  const f = ctx.createLinearGradient(0, GROUND_Y - 40, 0, H);
  f.addColorStop(0, 'rgba(150, 120, 80, 0)');
  f.addColorStop(0.15, 'rgba(150, 120, 80, 0.28)');
  f.addColorStop(1, 'rgba(110, 85, 55, 0.45)');
  ctx.fillStyle = f;
  ctx.fillRect(0, GROUND_Y - 40, W, H - GROUND_Y + 40);
}

function shadow(ctx: CanvasRenderingContext2D, x: number, w: number): void {
  const g = ctx.createRadialGradient(x, GROUND_Y, 10, x, GROUND_Y, w / 2);
  g.addColorStop(0, 'rgba(60, 40, 20, 0.4)');
  g.addColorStop(1, 'rgba(60, 40, 20, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y, w / 2, 26, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** A fresh dial face over the painted one (its needle can't move), with ticks and our needle. */
function drawDial(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, needle: number): void {
  ctx.save();
  const face = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.25, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#f6eed8');
  face.addColorStop(1, '#e0d2ae');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a241c';
  for (let i = 0; i <= 40; i++) {
    const a = NEEDLE_FROM + (i / 40) * (270 * Math.PI) / 180 - Math.PI / 2;
    const major = i % 5 === 0;
    ctx.lineWidth = major ? 3 : 1.4;
    const r0 = r * (major ? 0.74 : 0.82);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  // The red mark at 200 lb.
  const mark = NEEDLE_TO - Math.PI / 2;
  ctx.strokeStyle = '#b8322a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.9, mark - 0.08, mark + 0.08);
  ctx.stroke();
  const a = NEEDLE_FROM + (NEEDLE_TO - NEEDLE_FROM) * needle - Math.PI / 2;
  ctx.strokeStyle = '#141210';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(a) * r * 0.15, cy - Math.sin(a) * r * 0.15);
  ctx.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
  ctx.stroke();
  ctx.fillStyle = '#141210';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStudio(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const shake = shakeAt(t);
  ctx.save();
  drawBackdrop(ctx);
  ctx.translate(shake.x * 0.5, shake.y * 0.5);
  ctx.imageSmoothingQuality = 'high';
  // The scale.
  const sx = SCALE_MID_X - ((SCALE.platformX0 + SCALE.platformX1) / 2) * SCALE_K;
  const sy = GROUND_Y - SCALE.height * SCALE_K;
  shadow(ctx, SCALE_MID_X, SCALE.width * SCALE_K * 1.1);
  shadow(ctx, MAN_X, 300);
  ctx.drawImage(cast.scale, sx, sy, SCALE.width * SCALE_K, SCALE.height * SCALE_K);
  drawDial(ctx, sx + SCALE.dial.x * SCALE_K, sy + SCALE.dial.y * SCALE_K, SCALE.dialR * SCALE_K * 0.97, needleAt(t));
  // The turtle on the platform, facing the man.
  const tk = TURTLE_LEN / TURTLE_SIDE.width;
  const feet = sy + SCALE.platformY * SCALE_K - dropAt(t);
  ctx.drawImage(cast.turtleSide, SCALE_MID_X - TURTLE_LEN / 2, feet - TURTLE_SIDE.feetY * tk, TURTLE_LEN, TURTLE_SIDE.height * tk);
  // The man, turned to look at it (the paintings look to their left, so they're flipped).
  const img = amazedAt(t) ? cast.manWow : cast.manHips;
  const mk = MAN_H / MAN.height;
  ctx.save();
  ctx.translate(MAN_X, GROUND_Y + 6);
  ctx.scale(-mk, mk);
  ctx.drawImage(img, -img.width / 2, -img.height);
  ctx.restore();
  ctx.restore();
  // The weight, in both systems.
  drawTextLine(ctx, POUNDS_TEXT, TEXT.pounds.x, TEXT.pounds.y, TEXT.pounds.size, 700, poundsAt(t), INK_ON_PAPER);
  drawTextLine(ctx, KILOS_TEXT, TEXT.kilos.x, TEXT.kilos.y, TEXT.kilos.size, 700, kilosAt(t), INK_ON_PAPER);
}
