import { makeDraw, pt } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import { glaze } from '../../../src/art/snakes/cornPaint';
import { createRng } from '../../../src/logic/rng';
import { drawCobraHead, FANG_TIP } from './cobraArt';
import { dropAt, fangAt, keyAt, keyGap, keyRattle, muscleGlow, wrap } from './story';

/**
 * "Their secret? The cobra's nerve toxin can barely lock onto their
 * muscles.": no diagram, no labels. In the dark, the cobra's head; on
 * "nerve" a glowing drop swells on its fang, on "toxin" it turns into a
 * glowing key; the key goes to a brass lock set in the mongoose's muscle
 * (red-brown bundles of fibre) and won't go in: it bumps, rattles, bumps
 * again, and the muscle lights up as it is named.
 */
export interface LockArt {
  readonly back: HTMLCanvasElement;
}

/** The muscle on the right and the lock plate on it. */
const MUSCLE = { x: 640, y: 740, w: 460, h: 520 } as const;
const HOLE = pt(800, 1000);
const HEAD = { x: 250, y: 660, scale: 3.2 } as const;
const VENOM = '#9dffa6';

function paintBack(w: number, h: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(w, h);
  const d = makeDraw(ctx, 71, 0, 0);
  const g = ctx.createRadialGradient(560, 960, 80, 560, 960, 1100);
  g.addColorStop(0, '#2a1f18');
  g.addColorStop(1, '#070504');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // The muscle: long bundles of fibre, each a lit round over a dark seam.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MUSCLE.x, MUSCLE.y, MUSCLE.w, MUSCLE.h, 90);
  ctx.clip();
  ctx.fillStyle = '#5c1d1b';
  ctx.fillRect(MUSCLE.x, MUSCLE.y, MUSCLE.w, MUSCLE.h);
  const rng = createRng(13);
  for (let y = MUSCLE.y - 10; y < MUSCLE.y + MUSCLE.h + 20; y += 26 + rng() * 10) {
    const band = 22 + rng() * 10;
    const fib = ctx.createLinearGradient(0, y - band / 2, 0, y + band / 2);
    fib.addColorStop(0, '#3c0f10');
    fib.addColorStop(0.35, '#b3463f');
    fib.addColorStop(0.55, '#d8746a');
    fib.addColorStop(1, '#4a1414');
    ctx.fillStyle = fib;
    ctx.beginPath();
    ctx.moveTo(MUSCLE.x - 10, y - band / 2);
    ctx.bezierCurveTo(MUSCLE.x + 150, y - band / 2 - 8, MUSCLE.x + 300, y - band / 2 + 8, MUSCLE.x + MUSCLE.w + 10, y - band / 2);
    ctx.lineTo(MUSCLE.x + MUSCLE.w + 10, y + band / 2);
    ctx.bezierCurveTo(MUSCLE.x + 300, y + band / 2 + 8, MUSCLE.x + 150, y + band / 2 - 8, MUSCLE.x - 10, y + band / 2);
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const fy = y + (rng() - 0.5) * band * 0.7;
      d.pen.hair([pt(MUSCLE.x, fy), pt(MUSCLE.x + 200, fy + (rng() - 0.5) * 6), pt(MUSCLE.x + MUSCLE.w, fy + (rng() - 0.5) * 6)], 0.8, '#f0a59a', 0.35);
    }
  }
  glaze(ctx, MUSCLE.x + 60, MUSCLE.y + MUSCLE.h / 2, 140, MUSCLE.h * 0.6, 0, '#000000', 0.45);
  ctx.restore();
  d.pen.stroke([pt(MUSCLE.x + 90, MUSCLE.y), pt(MUSCLE.x + 20, MUSCLE.y + 60), pt(MUSCLE.x, MUSCLE.y + MUSCLE.h / 2), pt(MUSCLE.x + 20, MUSCLE.y + MUSCLE.h - 60), pt(MUSCLE.x + 90, MUSCLE.y + MUSCLE.h)], 3, '#1a0706', 0.9, false);
  // The brass lock plate, riveted, its keyhole a narrow slot.
  const plate = { x: HOLE.x - 30, y: HOLE.y - 140, w: 210, h: 280 };
  const brass = ctx.createLinearGradient(plate.x, plate.y, plate.x + plate.w, plate.y + plate.h);
  brass.addColorStop(0, '#f0cf7a');
  brass.addColorStop(0.45, '#c3942f');
  brass.addColorStop(1, '#6e4c14');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.roundRect(plate.x, plate.y, plate.w, plate.h, 26);
  ctx.fill();
  glaze(ctx, plate.x + 60, plate.y + 60, 70, 40, -0.6, '#fff4cf', 0.5);
  ctx.strokeStyle = '#2a1a06';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (const [rx, ry] of [[22, 22], [plate.w - 22, 22], [22, plate.h - 22], [plate.w - 22, plate.h - 22]] as const) {
    d.pen.dot(plate.x + rx, plate.y + ry, 9, '#8a6420', 1);
    d.pen.dot(plate.x + rx - 2, plate.y + ry - 2, 4, '#f6dc94', 1);
  }
  ctx.fillStyle = '#100a04';
  ctx.beginPath();
  ctx.arc(HOLE.x + 30, HOLE.y - 26, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(HOLE.x + 22, HOLE.y - 14);
  ctx.lineTo(HOLE.x + 38, HOLE.y - 14);
  ctx.lineTo(HOLE.x + 34, HOLE.y + 60);
  ctx.lineTo(HOLE.x + 26, HOLE.y + 60);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

export function bakeLock(w: number, h: number): LockArt {
  return { back: paintBack(w, h) };
}

/** The key, tip at (0, 0), pointing right: a ring bow, the shaft, and a big square bit that is far too wide for the slot. */
function drawKey(ctx: CanvasRenderingContext2D, glow: number): void {
  const len = 300;
  ctx.save();
  ctx.shadowColor = VENOM;
  ctx.shadowBlur = 40 * glow;
  const body = ctx.createLinearGradient(0, -20, 0, 20);
  body.addColorStop(0, '#e9ffe6');
  body.addColorStop(0.5, '#8ef09a');
  body.addColorStop(1, '#3f9a52');
  ctx.fillStyle = body;
  ctx.strokeStyle = '#123a1c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-len + 40, 0, 46, 0, Math.PI * 2);
  ctx.arc(-len + 40, 0, 22, 0, Math.PI * 2, true);
  ctx.fill('evenodd');
  ctx.stroke();
  ctx.beginPath();
  ctx.rect(-len + 84, -10, len - 84, 20);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-70, 8);
  ctx.lineTo(-70, 64);
  ctx.lineTo(-40, 64);
  ctx.lineTo(-40, 44);
  ctx.lineTo(-20, 44);
  ctx.lineTo(-20, 70);
  ctx.lineTo(0, 70);
  ctx.lineTo(0, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  glaze(ctx, -len / 2, -4, len * 0.4, 6, 0, '#ffffff', 0.5 * glow);
}

export function drawLock(ctx: CanvasRenderingContext2D, art: LockArt, t: number, boil: number): void {
  const u = wrap(t);
  const d = makeDraw(ctx, 300 + boil, boil, 0);
  ctx.drawImage(art.back, 0, 0);
  const lit = muscleGlow(t);
  if (lit > 0) glaze(ctx, MUSCLE.x + MUSCLE.w / 2, MUSCLE.y + MUSCLE.h / 2, MUSCLE.w * 0.6, MUSCLE.h * 0.55, 0, '#ff8a70', 0.35 * lit);
  // The cobra's head, lit from the side, tongue flicking while it waits.
  const tongue = u % 1.4 < 0.3 ? Math.sin(((u % 1.4) / 0.3) * Math.PI) * (1 - fangAt(t)) : 0;
  ctx.save();
  ctx.translate(HEAD.x, HEAD.y);
  ctx.rotate(0.12);
  ctx.scale(HEAD.scale, HEAD.scale);
  drawCobraHead(d, 0.42 * fangAt(t), tongue);
  ctx.restore();
  // The fang's tip on screen, where the drop swells and falls from.
  const tip = pt(HEAD.x + HEAD.scale * (FANG_TIP.x * Math.cos(0.12) - FANG_TIP.y * Math.sin(0.12)), HEAD.y + HEAD.scale * (FANG_TIP.x * Math.sin(0.12) + FANG_TIP.y * Math.cos(0.12)));
  const drop = dropAt(t);
  const key = keyAt(t);
  const keyTip = pt(HOLE.x + 30 - keyGap(t), HOLE.y + 10);
  if (drop > 0 && key < 1) {
    const fall = key;
    const c = pt(tip.x + (keyTip.x - 150 - tip.x) * fall, tip.y + 14 * drop + (keyTip.y - tip.y) * fall);
    ctx.save();
    ctx.globalAlpha = 1 - key;
    glaze(ctx, c.x, c.y, 60 * drop, 60 * drop, 0, VENOM, 0.6);
    ctx.fillStyle = '#c9ffcb';
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 11 * drop, 15 * drop, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (key > 0) {
    ctx.save();
    ctx.globalAlpha = key;
    ctx.translate(keyTip.x, keyTip.y);
    ctx.rotate(keyRattle(t));
    drawKey(ctx, 1 - 0.6 * lit);
    ctx.restore();
  }
}
