import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt } from '../credit';
import { inkFor, INK, outline, PAPER_FILL, stream } from './art/ink';
import { VIDEO, type Short } from '../short';
import { drawFranklin } from './art/franklin';
import { drawArt, SPOTS, spotOnScreen } from './art/birds';
import {
  drawBanner, drawHandwriting, drawLake, drawParchment, drawRosette, drawSky, drawSplash, drawStreaks, drawStudy, drawSunburst, drawWindowFrame, WINDOW,
} from './art/scenery';
import { renderEagleThiefAudio } from './audio';
import { createEagleThiefKit } from './kit';
import { captionAt, CREDIT, KEY_WORDS, TEXT } from './script';
import {
  AT, boilAt, catchSprites, chaseSprites, CUTS, flashAt, franklinAt, HORIZON, hookSprites, LOOP_S, looseFish, menaceSprites, moodAt, officialAt,
  shakeAt, type ShotName, shotAt, type Sprite, streaksAt, sweepAt, windowBirds, wrap,
} from './story';

/** Draws the "America's national bird is a thief" short (story.ts has the choreography). */

const RED = '#ff4a36';
const DARK = '#1a1410';
const CAPTION_INK: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: RED, halo: DARK };
const CAPTION_MAX_W = 980;
const BOIL_FRAMES = 3;
const W = VIDEO.width;
const H = VIDEO.height;

/** The spoken phrase, every word at full strength from the moment it appears; its key words in red. */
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
  let x = W / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : CAPTION_INK);
    x += (natural[i]! + space) * k;
  });
}

/** The game and where to play it, small under the caption, in ink on a paper halo. */
function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(wrap(t), LOOP_S) / 0.75;
  if (alpha <= 0.01) return;
  drawTextLine(ctx, CREDIT.text, W / 2, CREDIT.y, CREDIT.size, 700, CREDIT.alpha * alpha, CAPTION_INK);
}

function drawSprites(ctx: CanvasRenderingContext2D, sprites: readonly Sprite[], boil: number): void {
  for (const s of sprites) drawArt(ctx, s.key, s.p, boil);
}

/** Drips falling off the fish as the osprey climbs: little ink-ringed drops. */
function drawDrips(ctx: CanvasRenderingContext2D, from: { x: number; y: number }, s: number, boil: number): void {
  const k = inkFor(ctx, 13 + boil * 7);
  const rng = stream(5);
  for (let i = 0; i < 9; i++) {
    const t0 = rng() * 1.2;
    const dx = (rng() - 0.5) * 120;
    const age = s - t0;
    if (age < 0 || age > 0.7) continue;
    const x = from.x + dx;
    const y = from.y + 30 + age * 500 + age * age * 900;
    const r = 6 * (1 - age / 0.7) + 2;
    k.pen.dot(x, y, r + 2, INK, 0.9);
    k.pen.dot(x, y, r, PAPER_FILL, 1);
  }
}

/** Paper confetti in flat colours, each with an ink edge. */
function drawConfetti(ctx: CanvasRenderingContext2D, s: number, alpha: number, boil: number): void {
  if (alpha <= 0.01) return;
  const rng = stream(2024);
  const colours = ['#c8262e', '#2a4a9a', '#e8b22c', PAPER_FILL];
  ctx.save();
  ctx.globalAlpha = alpha;
  const k = inkFor(ctx, 17 + boil * 7);
  for (let i = 0; i < 60; i++) {
    const x0 = rng() * W;
    const speed = 260 + rng() * 260;
    const spin = 2 + rng() * 4;
    const y = ((rng() * H + s * speed) % (H + 100)) - 50;
    const x = x0 + 30 * Math.sin(s * 3 + i);
    const a = s * spin + i;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const pts = [[-9, -5], [9, -5], [9, 5], [-9, 5]].map(([px, py]) => ({ x: x + px! * c - py! * sn, y: y + px! * sn + py! * c }));
    k.pen.fill(pts, colours[i % colours.length]!, 0.95);
    outline(k, pts, 1.4);
  }
  ctx.restore();
}

function skyScene(ctx: CanvasRenderingContext2D, drift: number, boil: number): void {
  drawSky(ctx, drift, boil);
}

function drawHook(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  skyScene(ctx, 200 + wrap(t) * 40, boil);
  drawSprites(ctx, hookSprites(t), boil);
}

function drawCatch(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const s = wrap(t) - CUTS.catch;
  skyScene(ctx, 300 + s * 60, boil);
  drawLake(ctx, HORIZON, s * 40, boil);
  const c = catchSprites(t);
  drawSplash(ctx, c.splashAt, 360, c.splash, boil);
  drawSprites(ctx, c.sprites, boil);
  const fish = spotOnScreen('ospreyFish', c.sprites[0]!.p, SPOTS.ospreyFish.fish);
  drawDrips(ctx, fish, s, boil);
}

function drawMenace(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const s = wrap(t) - CUTS.menace;
  skyScene(ctx, 400 + s * 60, boil);
  drawLake(ctx, HORIZON + 180 * Math.min(1, s / 1.5), 80 + s * 40, boil);
  drawSprites(ctx, menaceSprites(t), boil);
}

function drawChase(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const s = wrap(t) - CUTS.chase;
  skyScene(ctx, 500 + s * 900, boil);
  drawStreaks(ctx, s, streaksAt(t), boil);
  const fish = looseFish(t);
  const sprites = chaseSprites(t);
  drawSprites(ctx, sprites, boil);
  if (fish) drawArt(ctx, 'fish', fish, boil);
}

function drawWindowView(ctx: CanvasRenderingContext2D, t: number, birds: boolean, boil: number): void {
  const win = WINDOW;
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  ctx.translate(win.x, win.y);
  ctx.scale(win.w / W, win.w / W);
  skyScene(ctx, 200 + wrap(t) * 50, boil);
  ctx.restore();
  if (!birds) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(win.x, win.y, win.w, win.h);
  ctx.clip();
  for (const b of windowBirds(t)) drawArt(ctx, b.key, { ...b.p, x: win.x + b.p.x * win.w, y: win.y + b.p.y * win.h }, boil);
  ctx.restore();
}

function drawLetter(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const f = franklinAt(t);
  if (f.letter <= 0.01) return;
  // It slides in from the left, above his head, so it never covers his face.
  const c = { x: 330 - 720 * (1 - f.letter) ** 2, y: 470 };
  const tilt = -0.045;
  ctx.save();
  ctx.globalAlpha = Math.min(1, f.letter * 1.5);
  drawParchment(ctx, c, 600, 360, tilt, boil);
  const along = (dx: number, dy: number): { x: number; y: number } => ({ x: c.x + dx * Math.cos(tilt) - dy * Math.sin(tilt), y: c.y + dx * Math.sin(tilt) + dy * Math.cos(tilt) });
  drawHandwriting(ctx, CAPTION_FONT, 'Jan. 26, 1784', along(110, -110), TEXT.date.size, tilt, f.date);
  drawHandwriting(ctx, CAPTION_FONT, '"a bird of bad', along(-10, 10), TEXT.quote.size, tilt, Math.min(1, f.quote * 2.1));
  drawHandwriting(ctx, CAPTION_FONT, 'moral character"', along(0, 105), TEXT.quote.size, tilt, f.quote * 2.1 - 1.1);
  ctx.restore();
}

function drawFranklinShot(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  drawStudy(ctx, boil);
  drawWindowView(ctx, t, true, boil);
  drawWindowFrame(ctx, WINDOW, boil);
  const f = franklinAt(t);
  drawFranklin(ctx, { x: 360, y: 880, scale: 2.15, pose: 'write', turn: f.turn, mood: f.mood, blink: f.blink, write: f.write, down: f.down, boil });
  drawLetter(ctx, t, boil);
}

function drawOfficial(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  const s = wrap(t) - CUTS.official;
  const o = officialAt(t);
  drawSky(ctx, 300, boil);
  drawSunburst(ctx, { x: 620, y: 620 }, o.rays, 1, boil);
  drawConfetti(ctx, s, o.confetti * 0.6, boil);
  drawArt(ctx, 'eaglePerch', o.perch, boil);
  if (o.rosette > 0) {
    const chest = spotOnScreen('eaglePerch', o.perch, SPOTS.eaglePerch.chest);
    const r = 92 * (0.4 + 0.6 * o.rosette) * (1 + 0.15 * Math.exp(-(((wrap(t) - AT.y2024 - 0.6) * 6) ** 2)));
    ctx.save();
    ctx.globalAlpha = Math.min(1, o.rosette * 2);
    drawRosette(ctx, { x: chest.x - 10, y: chest.y + 30 }, r, s * 0.4, boil);
    ctx.restore();
  }
  drawConfetti(ctx, s + 1.7, o.confetti, boil);
  drawTextLine(ctx, '2024', TEXT.year2024.x, TEXT.year2024.y, TEXT.year2024.size * (0.7 + 0.3 * o.year), 700, o.year, KEY);
  drawBanner(ctx, CAPTION_FONT, 'OFFICIAL NATIONAL BIRD', { x: W / 2, y: TEXT.banner.y }, TEXT.banner.size, o.banner, boil);
}

function drawPalm(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  drawStudy(ctx, boil);
  drawWindowView(ctx, t, false, boil);
  drawWindowFrame(ctx, WINDOW, boil);
  const sink = Math.min(1, (wrap(t) - CUTS.palm) / 0.3);
  drawFranklin(ctx, { x: 470, y: 740 + 20 * sink, scale: 2.35, pose: 'palm', turn: -0.2, mood: 'strain', blink: 1, write: 1, down: 0.3, boil });
}

function drawShot(ctx: CanvasRenderingContext2D, name: ShotName, t: number, boil: number): void {
  switch (name) {
    case 'hook': return drawHook(ctx, t, boil);
    case 'catch': return drawCatch(ctx, t, boil);
    case 'menace': return drawMenace(ctx, t, boil);
    case 'chase': return drawChase(ctx, t, boil);
    case 'franklin': return drawFranklinShot(ctx, t, boil);
    case 'official': return drawOfficial(ctx, t, boil);
    case 'palm': return drawPalm(ctx, t, boil);
  }
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  const flash = flashAt(t);
  ctx.save();
  if (m.dark > 0.005) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.dark;
    ctx.fillStyle = '#4a5068';
    ctx.fillRect(0, 0, W, H);
  }
  if (m.drain > 0.005) {
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = m.drain;
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, W, H);
  }
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.3, W / 2, H * 0.42, H * 0.72);
  v.addColorStop(0, 'rgba(20,24,40,0)');
  v.addColorStop(1, `rgba(20,24,40,${0.06 + 0.4 * m.vignette})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  if (flash > 0.005) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#fffbea';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export async function createEagleThief(ctx: CanvasRenderingContext2D): Promise<Short> {
  if (new URLSearchParams(location.search).has('kit')) return createEagleThiefKit(ctx);
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    const shot = shotAt(t);
    const shake = shakeAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const sweep = sweepAt(t);
    if (sweep > 0) {
      // Frame 1 sweeps in from the right over the facepalm and lands on the loop point.
      ctx.save();
      ctx.translate(-W * sweep, 0);
      drawShot(ctx, shot.name, t, boil);
      ctx.restore();
      ctx.save();
      ctx.translate(W * (1 - sweep), 0);
      drawHook(ctx, 0, boil);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(shake.x, shake.y);
      drawShot(ctx, shot.name, t, boil);
      ctx.restore();
    }
    drawMood(ctx, t);
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderEagleThiefAudio };
}
