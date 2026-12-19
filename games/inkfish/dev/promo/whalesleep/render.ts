import { BOIL_FRAMES } from '../../../src/art/textures';
import { makePaper } from '../backdrop';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { drawBubbles, drawSky, drawSurfaceFilm } from '../kraken/scenery';
import { VIDEO, type Short } from '../short';
import { drawMouthInside, drawWhaleBody, drawWhaleJawAt, makeWhaleSprite, WHALE_RES, WHALE_SPRITE_ORIGIN, type WhaleSprite } from '../kraken/whaleArt';
import { BLOWHOLE, EYE } from '../kraken/whale';
import { renderWhaleSleepAudio } from './audio';
import {
  drawAlarm, drawBeamSlab, drawBoat, drawClockBubble, drawFish, drawHaze, drawMeasureLine, drawMood, drawPlumb, drawRays, drawShockLines, drawVignette,
  drawWater, GOLD_INK, PAPER_ON_INK,
} from './scene';
import { captionAt, CLOCK_TAG, CREDIT, KEY_WORDS, MEASURE, TEXT } from './script';
import {
  A, alarmAt, B, BACK, BEAM_H, BEAM_Y, beamAt, boatAt, boilAt, BONK_AT, bonkAt, bubblesAt, C, cameraAt, clockAt, eyeAt, fishAt, FOREST, forestAt,
  FRONT, jawAt, LOOP_S, measureAt, moodAt, onWhale, plumbAt, shakeAt, sleeperAt, snoringAt, type Sleeper, SURFACE, toScreen, type View, wagAt, wrap, zzzAt,
} from './story';

/** Draws "These giant whales are... ASLEEP" (story.ts has the choreography). */

const CAPTION_MAX_W = 980;
const KEY: TextInk = GOLD_INK;
const SLATE = '#3c434d';

/** The spoken phrase, every word at full strength from the moment it appears; key words in gold. */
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
  const left = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    const centre = left + (natural.slice(0, i).reduce((s, x) => s + x + space, 0) + natural[i]! / 2) * k;
    drawTextLine(ctx, w, centre, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? KEY : PAPER_ON_INK);
  });
}

function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(t, LOOP_S);
  if (alpha > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

function enterWorld(ctx: CanvasRenderingContext2D, v: View): void {
  ctx.translate(540 - v.x * v.zoom, 960 - v.y * v.zoom);
  ctx.scale(v.zoom, v.zoom);
}

/** The eye in the whale's own px: a shut lid with lashes, or wide awake. */
function drawEye(ctx: CanvasRenderingContext2D, open: number, boil: number): void {
  const j = (boil % 3) - 1;
  ctx.save();
  ctx.translate(EYE.x + j, EYE.y);
  ctx.lineCap = 'round';
  if (open < 0.2) {
    ctx.scale(1.9, 1.9);
    ctx.fillStyle = SLATE;
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d1016';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -14, 28, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
    ctx.lineWidth = 5;
    for (const a of [0.3, 0.5, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(Math.cos(a * Math.PI) * 28, -14 + Math.sin(a * Math.PI) * 28);
      ctx.lineTo(Math.cos(a * Math.PI) * 40, -14 + Math.sin(a * Math.PI) * 40);
      ctx.stroke();
    }
  } else {
    const r = 85 * open;
    ctx.fillStyle = '#fffaf0';
    ctx.strokeStyle = '#0d1016';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0d1016';
    ctx.beginPath();
    ctx.arc(-r * 0.12, r * 0.06, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.arc(-r * 0.22, -r * 0.05, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** One hanging whale: jaw (with the mouth's inside when it gapes), body, the eye, in world px. */
function drawSleeper(ctx: CanvasRenderingContext2D, sprite: WhaleSprite, s: Sleeper, t: number, boil: number, detail: boolean): void {
  const p = sleeperAt(s, t);
  const jaw = jawAt(s, t);
  const wag = s.id === 'B' ? wagAt(t) : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.rot);
  ctx.scale(p.k, p.k * p.flip);
  if (jaw > 0.01) drawMouthInside(ctx, jaw);
  drawWhaleJawAt(ctx, sprite, boil, jaw);
  if (wag > 1) drawWhaleBody(ctx, sprite, boil, t * 15, wag);
  else {
    const c = sprite.body[boil % sprite.body.length]!;
    ctx.drawImage(c, WHALE_SPRITE_ORIGIN.x, WHALE_SPRITE_ORIGIN.y, c.width / WHALE_RES, c.height / WHALE_RES);
  }
  if (detail) drawEye(ctx, eyeAt(s, t), boil);
  ctx.restore();
}

function drawTier(ctx: CanvasRenderingContext2D, sprite: WhaleSprite, list: readonly Sleeper[], t: number, boil: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (const s of [...list].sort((a, b) => a.y - b.y)) drawSleeper(ctx, sprite, s, t, boil, false);
  ctx.restore();
}

/** The snores: z, Z, z rising from each sleeper's head (screen px, kept the same size on screen as the camera pulls back). */
function drawSnores(ctx: CanvasRenderingContext2D, v: View, t: number): void {
  const size = Math.min(120, Math.max(60, 96 / Math.pow(v.zoom, 0.4)));
  for (const s of [...BACK, ...FRONT]) {
    const strength = snoringAt(s, t);
    if (strength <= 0.01) continue;
    const pose = sleeperAt(s, t);
    const root = onWhale(pose, BLOWHOLE.x, BLOWHOLE.y);
    for (let i = 0; i < 3; i++) {
      const z = zzzAt(s, t, i);
      const w = { x: root.x + 70 * z.rise + 18 * Math.sin(z.rise * 7 + i), y: root.y - 30 - 260 * z.rise };
      if (w.y < SURFACE + 40) continue;
      const at = toScreen(v, w);
      drawTextLine(ctx, z.letter, at.x, at.y, size * (0.55 + 0.6 * z.rise) * (i === 1 ? 1.15 : 1), 700, z.alpha * strength * (s.tier === 'back' ? 0.7 : 1), PAPER_ON_INK);
    }
  }
}

function drawBonkText(ctx: CanvasRenderingContext2D, t: number): void {
  const u = bonkAt(t);
  if (u <= 0) return;
  ctx.save();
  ctx.translate(690, TEXT.bonk.y);
  ctx.rotate(-0.16);
  drawTextLine(ctx, 'BONK!', 0, 0, TEXT.bonk.size * (0.6 + 0.4 * Math.min(1, u * 2.4)), 700, Math.min(1, u * 1.6), GOLD_INK);
  ctx.restore();
}

function createShort(ctx: CanvasRenderingContext2D): Short {
  const sheet = makePaper();
  const sprite = makeWhaleSprite();
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t) % BOIL_FRAMES;
    const v = cameraAt(t);
    const mood = moodAt(t);
    const waterline = toScreen(v, { x: 0, y: SURFACE }).y;
    const forest = forestAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const jolt = shakeAt(t);
    ctx.translate(jolt.x, jolt.y);
    drawWater(ctx, sheet, v);
    drawSky(ctx, waterline);
    drawRays(ctx, v, t / LOOP_S, 0.9 + 0.5 * mood.bright);
    const haze = (a: number): void => {
      if (forest <= 0.01) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, Math.max(0, waterline), VIDEO.width, VIDEO.height);
      ctx.clip();
      drawHaze(ctx, a * forest);
      ctx.restore();
    };
    ctx.save();
    enterWorld(ctx, v);
    drawTier(ctx, sprite, FOREST.filter((s) => s.tier === 'far'), t, boil, forest);
    ctx.restore();
    haze(0.5);
    ctx.save();
    enterWorld(ctx, v);
    drawTier(ctx, sprite, FOREST.filter((s) => s.tier === 'mid'), t, boil, forest);
    ctx.restore();
    haze(0.32);
    ctx.save();
    enterWorld(ctx, v);
    for (const s of BACK) drawSleeper(ctx, sprite, s, t, boil, true);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, Math.max(0, waterline), VIDEO.width, VIDEO.height);
    ctx.fillStyle = 'rgba(6,20,44,0.18)';
    ctx.fill();
    ctx.restore();
    ctx.save();
    enterWorld(ctx, v);
    for (const s of [A, C, B]) drawSleeper(ctx, sprite, s, t, boil, true);
    const f = fishAt(t);
    drawFish(ctx, f.x, f.y, f.flip, Math.sin(t * 22), boil);
    const beam = beamAt(t);
    drawBeamSlab(ctx, 70, 1030, BEAM_Y - (1 - beam.drop) * 900 + beam.bounce, BEAM_H, beam.alpha * Math.min(1, beam.drop * 4), boil);
    const measure = measureAt(t);
    const bottom = sleeperAt(A, t).y + 2955 * 0.6;
    drawMeasureLine(ctx, 1035, sleeperAt(A, t).y, bottom, measure, 9);
    const plumb = plumbAt(t);
    drawPlumb(ctx, 1040, -400, 1500, plumb.angle * 0.17, plumb.show);
    drawBubbles(ctx, bubblesAt(t));
    drawBoat(ctx, boatAt(t), boil);
    ctx.restore();
    drawSurfaceFilm(ctx, waterline, boil, t / LOOP_S);
    drawSnores(ctx, v, t);
    if (measure > 0.5) {
      const x = Math.min(900, toScreen(v, { x: 1035, y: 0 }).x);
      drawTextLine(ctx, MEASURE.main, x, TEXT.tag.y, TEXT.tag.size, 700, measure, GOLD_INK);
      drawTextLine(ctx, MEASURE.sub, x, TEXT.tagSub.y, TEXT.tagSub.size, 700, measure, GOLD_INK);
    }
    const clock = clockAt(t);
    drawClockBubble(ctx, 540, 600, 270, clock, boil);
    if (clock.tag > 0.01) drawTextLine(ctx, CLOCK_TAG, 540, TEXT.minutes.y, TEXT.minutes.size * (0.7 + 0.3 * clock.tag), 700, clock.tag, GOLD_INK);
    const bump = bonkAt(t);
    if (bump > 0) {
      const at = toScreen(v, BONK_AT);
      drawShockLines(ctx, at.x, at.y, 150 * v.zoom + 60, bump);
      drawBonkText(ctx, t);
    }
    const alarm = alarmAt(t);
    if (alarm.pop > 0.01) drawAlarm(ctx, 850, 600, 250 * alarm.pop, alarm.shake, boil);
    ctx.restore();
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawMood(ctx, mood);
    drawVignette(ctx, 0.5);
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderWhaleSleepAudio };
}

export async function createWhaleSleep(ctx: CanvasRenderingContext2D): Promise<Short> {
  return createShort(ctx);
}
