import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { PAPER_ON_DARK } from '../credit';
import { drawPigeon, type PigeonPose } from '../pigeons/art/pigeon';
import { dab } from '../seal/art/paint';
import { VIDEO, type Short } from '../short';
import { unitPx } from '../pelican/art/ink';
import { HORIZON_Y, paintClock, paintCrumbs, paintFar, paintFeather, paintNear, paintShadow } from './art/park';
import { drawPelican, gapClip } from './art/pelican';
import { drawFeedingHand, drawPhotographer } from './art/props';
import { renderPelicanPigeonAudio } from './audio';
import { createPelicanPigeonKit } from './kit';
import { captionAt, KEY_WORDS, TEXT } from './script';
import {
  boilAt, type Cam, camAt, clockAt, shotAt, STARERS, starerAt, CRUMBS, featherAt, handAt, LOOP_S, moodAt, pelicanAt, photographerAt, pigeonsAt, pouchPigeon, pouchPress, shadowAt, wrap,
} from './story';

/** Draws the "a pelican swallowed a pigeon in London" short (story.ts has the choreography). */

export const RED = '#ff4a36';
const DARK = '#1a1410';
const CAPTION_INK: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: RED, halo: DARK };
const CAPTION_MAX_W = 980;
const BOIL_FRAMES = 3;
const CREDIT = { text: 'InkFish · 16bit.ink', alpha: 0.78 } as const;

/** The spoken phrase; its key word in red, words not yet said a little faded. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  const words = now.line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    const ink = KEY_WORDS.has(w) ? KEY : CAPTION_INK;
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, i <= now.word ? 1 : 0.6, ink);
    x += (natural[i]! + space) * k;
  });
}

/** The game and where to play it, small under the caption in every frame, on a soft dark cloud. */
function drawCredit(ctx: CanvasRenderingContext2D): void {
  const y = TEXT.credit.y;
  for (const [r, a] of [[230, 0.34], [150, 0.3]] as const) {
    ctx.save();
    ctx.translate(VIDEO.width / 2, y - 14);
    ctx.scale(1, 0.24);
    dab(ctx, 0, 0, r, '5,9,26', a);
    ctx.restore();
  }
  drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, y, TEXT.credit.size, 700, CREDIT.alpha, PAPER_ON_DARK);
}

const toScreen = (cam: Cam, p: { readonly x: number; readonly y: number }): { x: number; y: number } => ({
  x: (p.x - cam.cx) * cam.zoom + VIDEO.width / 2,
  y: (p.y - cam.cy) * cam.zoom + VIDEO.height / 2,
});

/** The far layer moves a third as much as the near one and grows a third as much. */
function drawFar(ctx: CanvasRenderingContext2D, t: number, cam: Cam): void {
  const zoom = 1 + (cam.zoom - 1) * 0.35;
  const cx = 540 + (cam.cx - 540) * 0.3;
  const cy = 960 + (cam.cy - 960) * 0.3 + (HORIZON_Y - 930);
  ctx.save();
  ctx.setTransform(zoom, 0, 0, zoom, VIDEO.width / 2 - cx * zoom, VIDEO.height / 2 - cy * zoom);
  paintFar(ctx, t);
  ctx.restore();
}

function drawWorld(ctx: CanvasRenderingContext2D, t: number, cam: Cam, boil: number): void {
  const { pose, held, lump } = pelicanAt(t);
  const pigeons = pigeonsAt(t);
  const shooter = photographerAt(t);
  const hand = handAt(t);
  ctx.save();
  ctx.setTransform(cam.zoom, 0, 0, cam.zoom, VIDEO.width / 2 - cam.cx * cam.zoom, VIDEO.height / 2 - cam.cy * cam.zoom);
  paintNear(ctx, boil);
  if (hand.fall > 0) paintCrumbs(ctx, CRUMBS.x, CRUMBS.y, 70, Math.round(4 + 14 * Math.min(1, hand.fall)), 7, 5);
  const ink = unitPx(ctx);
  const draw = (p: PigeonPose): void => drawPigeon(ctx, { ...p, ink });
  // The pigeon it grabs stands in front of the pelican until the open bill is down round it; then it is drawn in the jaws.
  const behind = pigeons.filter((p) => p.y < pose.y + 15);
  const front = pigeons.filter((p) => p.y >= pose.y + 15).sort((a, b) => a.y - b.y);
  behind.forEach(draw);
  drawPelican(ctx, pose, boil, {
    inPouch: held > 0.01
      ? (c) => {
        gapClip(c, pose.head);
        drawPigeon(c, pouchPigeon(t, held, unitPx(c), pose.head));
      }
      : undefined,
    press: held > 0.5 ? pouchPress(pouchPigeon(t, held, 1, pose.head)) : undefined,
    neckLump: lump ?? undefined,
  });
  front.forEach(draw);
  const feather = featherAt(t);
  if (feather) paintFeather(ctx, feather.x, feather.y, 46, feather.a, boil);
  paintShadow(ctx, CRUMBS.x - 40, CRUMBS.y + 10, 1.05, shadowAt(t));
  if (shooter.shown && shooter.x > -300) drawPhotographer(ctx, shooter.x, 1890, 0.72, shooter.step, shooter.walk, shooter.flash, boil);
  ctx.restore();
}

/** The crumbs falling from the hand to the path, and the hand itself (screen px). */
function drawHand(ctx: CanvasRenderingContext2D, t: number, cam: Cam, boil: number): void {
  const h = handAt(t);
  if (h.in <= 0.001) return;
  const palm = { x: 1240 - 470 * h.in, y: 900 + 30 * (1 - h.in) };
  const ground = toScreen(cam, CRUMBS);
  if (h.fall > 0 && h.fall < 1) {
    for (let i = 0; i < 9; i++) {
      const u = (h.fall * 1.6 - i * 0.07) % 1;
      if (u <= 0 || h.fall * 1.6 - i * 0.07 > 1.6) continue;
      const x = palm.x - 70 + (ground.x - palm.x + 70) * u + Math.sin(i * 2.1) * 30 * u;
      const y = palm.y + (ground.y - palm.y) * u * u;
      paintCrumbs(ctx, x, y, 6, 1, 8, 40 + i);
    }
  }
  drawFeedingHand(ctx, palm, 1.15, h.tip, 1 - h.fall, boil);
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  const full = (): void => ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.save();
  if (m.drain > 0.005) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = m.drain;
    ctx.fillStyle = '#808080';
    full();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.drain * 0.55;
    ctx.fillStyle = '#b4c4e0';
    full();
  }
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    full();
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(VIDEO.width / 2, VIDEO.height * 0.42, VIDEO.height * 0.3, VIDEO.width / 2, VIDEO.height * 0.42, VIDEO.height * 0.75);
  v.addColorStop(0, 'rgba(20,16,30,0)');
  v.addColorStop(1, `rgba(20,16,30,${0.22 + 0.5 * m.dark})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  full();
  if (m.dark > 0.005) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.dark * 0.45;
    ctx.fillStyle = '#5a5070';
    full();
    ctx.globalCompositeOperation = 'source-over';
  }
  if (m.flash > 0.005) {
    ctx.globalAlpha = m.flash;
    ctx.fillStyle = '#fffbea';
    full();
  }
  ctx.restore();
}

/** A red "!" popping over each staring pigeon's head. */
function drawStares(ctx: CanvasRenderingContext2D, t: number, cam: Cam): void {
  if (shotAt(t) !== 'experts') return;
  STARERS.forEach((p, i) => {
    const s = starerAt(wrap(t), i);
    if (s <= 0.01) return;
    const head = toScreen(cam, { x: p.x + p.face * 30, y: p.y - 95 });
    const size = 120 * (0.6 + 0.4 * s + 0.15 * Math.sin(Math.PI * s));
    drawTextLine(ctx, '!', head.x, Math.max(300, head.y), size, 700, s, KEY);
  });
}

function createShort(ctx: CanvasRenderingContext2D): Short {
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const cam = camAt(t);
    const boil = boilAt(t) % BOIL_FRAMES;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawFar(ctx, t, cam);
    const clock = clockAt(t);
    if (clock.alpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = clock.alpha;
      paintClock(ctx, 290, 460, 170, 0, clock.minutes, boil);
      ctx.restore();
    }
    drawWorld(ctx, t, cam, boil);
    drawHand(ctx, t, cam, boil);
    drawMood(ctx, t);
    drawStares(ctx, t, cam);
    drawCaption(ctx, t);
    drawCredit(ctx);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderPelicanPigeonAudio };
}

export function createPelicanPigeon(ctx: CanvasRenderingContext2D): Short {
  if (new URLSearchParams(location.search).has('kit')) return createPelicanPigeonKit(ctx);
  return createShort(ctx);
}
