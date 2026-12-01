import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, INK_ON_PAPER, type TextInk } from '../captions';
import { PAPER_ON_DARK } from '../credit';
import { ANA, BEN } from '../monkseal/scenes';
import { drawResearcher } from '../monkseal/art/researcher';
import { dab } from '../seal/art/paint';
import { VIDEO, type Short } from '../short';
import {
  drawBank, drawCatchIcon, drawDayIcon, drawDrops, drawHills, drawLake, drawPage, drawReeds, drawRipples, drawSky, drawSplash, drawTripodCamera, drawVideoFrame,
  drawWaterBack, drawWaterFront, type Box,
} from './art/scenery';
import { drawSwallow } from './art/swallow';
import { clipToMouth, drawFishShadow, drawTigerfish, fishPoint } from './art/tigerfish';
import { renderTigerfishAudio } from './audio';
import { createTigerfishKit } from './kit';
import { captionAt, TEXT } from './script';
import {
  AT, bangAt, birdAt, birdInMouthAt, filmAt, fishAt, fishTagAt, flashAt, LAKE_HORIZON, lakeBirdsAt, lakeShadowAt, LOOP_S, moodAt, placeAt, shotAt,
  splashesAt, SURFACE_Y, tallyAt, wrap,
} from './story';

/** Draws "this fish hunts birds in the air" (story.ts has the choreography). */

const CAPTION_INK: TextInk = { fill: PAPER, halo: '#1a1410' };
const SPOKEN: TextInk = { fill: '#ff6a3a', halo: '#1a1410' };
const LABEL: TextInk = { fill: PAPER, halo: '#16202a' };
const CAPTION_MAX_W = 980;
const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46, alpha: 0.8 } as const;
const W = VIDEO.width;
const H = VIDEO.height;

/** The spoken phrase, the word being said in orange-red. */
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
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, 1, i === now.word ? SPOKEN : CAPTION_INK);
    x += (natural[i]! + space) * k;
  });
}

/** The game's credit, small, under the captions in every frame, on a soft dark cloud. */
function drawCredit(ctx: CanvasRenderingContext2D): void {
  dab(ctx, W / 2, CREDIT.y - 14, 300, '5,9,26', 0.35);
  drawTextLine(ctx, CREDIT.text, W / 2, CREDIT.y, CREDIT.size, 700, CREDIT.alpha, PAPER_ON_DARK);
}

/** The close stage: sky, far shore, the water, the fish and the swallow, splashes and spray. */
function drawClose(ctx: CanvasRenderingContext2D, t: number): void {
  const mood = moodAt(t);
  drawSky(ctx, SURFACE_Y - 60, mood.cool);
  drawHills(ctx, SURFACE_Y - 60, mood.cool);
  drawWaterBack(ctx, SURFACE_Y, t, mood.dark);
  const fish = fishAt(t);
  const bird = birdAt(t);
  if (fish) {
    drawTigerfish(ctx, fish, 1, { teethTo: bird?.held ? 455 : undefined });
    // Water running off the tail as it leaves the surface.
    if (fish.wet > 0.5) drawDrops(ctx, fishPoint(fish, { x: -470, y: 0 }).x, fishPoint(fish, { x: -470, y: 0 }).y, (wrap(t) * 0.7) % 0.35, 0.35, 91 + Math.floor(wrap(t) / 0.35), 6);
  }
  if (bird) {
    ctx.save();
    if (fish && birdInMouthAt(t)) clipToMouth(ctx, fish);
    drawSwallow(ctx, bird.bird);
    ctx.restore();
  }
  drawWaterFront(ctx, SURFACE_Y, t, mood.dark);
  for (const { s, age } of splashesAt(t)) drawSplash(ctx, s.x, SURFACE_Y, age, s.size, s.seed);
  const bang = bangAt(t);
  if (bang.alpha > 0) {
    const y = Math.max(270 + TEXT.bang.size * 0.72, Math.min(1150, bang.at.y));
    drawTextLine(ctx, '!', Math.max(110, Math.min(970, bang.at.x)), y, TEXT.bang.size, 700, bang.alpha, SPOKEN);
  }
}

/** The wide lake: swallows skimming, the place, the shape under the water. */
function drawLakeShot(ctx: CanvasRenderingContext2D, t: number): void {
  const mood = moodAt(t);
  drawSky(ctx, LAKE_HORIZON, mood.cool);
  drawHills(ctx, LAKE_HORIZON, mood.cool);
  drawLake(ctx, LAKE_HORIZON, t, mood.cool);
  const shadow = lakeShadowAt(t);
  drawFishShadow(ctx, shadow.fish, '#0c1a20', shadow.alpha);
  for (const b of lakeBirdsAt(t)) {
    const dip = b.rot > 0.04;
    if (dip) drawRipples(ctx, b.x, b.y + 30 * b.k, (wrap(t) * 3) % 1, b.k * 0.5);
    drawSwallow(ctx, b);
  }
  drawReeds(ctx, -40, 260, H + 20, t, 520);
  drawTextLine(ctx, 'South Africa', W / 2, TEXT.place.y, TEXT.place.size, 700, placeAt(t), LABEL);
  const tag = fishTagAt(t);
  if (tag > 0) drawTextLine(ctx, 'tigerfish', 800, TEXT.fishTag.y, TEXT.fishTag.size, 700, tag, LABEL);
}

const FRAME_BOX: Box = { x0: 120, y0: 300, x1: 960, y1: 800 };

/** The bank: the camera on its tripod, two scientists, the video frame replaying the leap, REC, "FIRST". */
function drawFilm(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  drawSky(ctx, 820, 0);
  drawHills(ctx, 820, 0);
  drawLake(ctx, 820, t, 0);
  drawBank(ctx, 1040, t);
  const f = filmAt(t);
  const amazed = u > AT.first;
  drawTripodCamera(ctx, 270, 1110, 1.15, f.rec);
  drawResearcher(ctx, { ...ANA, x: 610, y: 1000, scale: 1.05, turn: 0.6, down: 0.1, mood: amazed ? 'oh' : 'smile', tilt: -0.04 });
  drawResearcher(ctx, { ...BEN, x: 860, y: 1030, scale: 1.1, turn: -0.5, down: 0.2, mood: amazed ? 'oh' : 'smile', tilt: 0.05 });
  // The near edge of the bank, in front of their waists.
  drawBank(ctx, 1385, t);
  drawVideoFrame(ctx, FRAME_BOX, f.pop, f.rec, CAPTION_FONT, () => {
    // The same leap, small, as the camera saw it.
    const s = (FRAME_BOX.x1 - FRAME_BOX.x0) / W;
    ctx.translate(FRAME_BOX.x0, FRAME_BOX.y0);
    ctx.scale(s, s);
    ctx.translate(0, -330);
    drawClose(ctx, f.replay);
  });
  if (f.stamp > 0) {
    ctx.save();
    ctx.translate(720, TEXT.stamp.y);
    ctx.rotate(-0.12);
    const k = 1.6 - 0.6 * f.stamp;
    ctx.scale(k, k);
    drawTextLine(ctx, 'FIRST', 0, 0, TEXT.stamp.size, 700, f.stamp, { fill: '#e8402c', halo: PAPER });
    ctx.restore();
  }
}

const PAGE: Box = { x0: 90, y0: 300, x1: 990, y1: 1050 };

/** The notebook: the count climbing to 300 as catch marks fill, "catches", then fifteen suns for the days. */
function drawTally(ctx: CanvasRenderingContext2D, t: number): void {
  drawSky(ctx, LAKE_HORIZON, 0);
  drawHills(ctx, LAKE_HORIZON, 0);
  drawLake(ctx, LAKE_HORIZON, t, 0);
  ctx.fillStyle = 'rgba(16,24,30,0.35)';
  ctx.fillRect(0, 0, W, H);
  const s = tallyAt(t);
  drawPage(ctx, PAGE, s.page);
  if (s.page < 0.6) return;
  drawTextLine(ctx, `${s.count}`, W / 2, TEXT.count.y, TEXT.count.size, 700, 1, INK_ON_PAPER);
  drawTextLine(ctx, 'catches', W / 2, TEXT.catches.y, TEXT.catches.size, 700, s.catches, INK_ON_PAPER);
  for (let i = 0; i < 60; i++) {
    const [c, r] = [i % 10, Math.floor(i / 10)];
    drawCatchIcon(ctx, 170 + c * 82, 615 + r * 52, 1.25, s.marks - i);
  }
  for (let i = 0; i < 15; i++) drawDayIcon(ctx, 172 + i * 53, 945, 13, s.days - i);
  drawTextLine(ctx, '15 days', W / 2, TEXT.days.y, TEXT.days.size, 700, Math.min(1, s.days), INK_ON_PAPER);
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  ctx.save();
  if (m.warm > 0.005) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = m.warm;
    ctx.fillStyle = '#ffc070';
    ctx.fillRect(0, 0, W, H);
  }
  if (m.cool > 0.005) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = m.cool * 0.35;
    ctx.fillStyle = '#a8bcd8';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';
  const v = ctx.createRadialGradient(W / 2, H * 0.4, H * 0.3, W / 2, H * 0.4, H * 0.72);
  v.addColorStop(0, 'rgba(14,20,30,0)');
  v.addColorStop(1, `rgba(14,20,30,${0.15 + 0.45 * m.vignette})`);
  ctx.globalAlpha = 1;
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const flash = flashAt(t);
  if (flash > 0.005) {
    ctx.globalAlpha = flash;
    ctx.fillStyle = '#fffbea';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

export async function createTigerfish(ctx: CanvasRenderingContext2D): Promise<Short> {
  if (new URLSearchParams(location.search).has('kit')) return createTigerfishKit(ctx);
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    switch (shotAt(t)) {
      case 'lake': drawLakeShot(ctx, t); break;
      case 'film': drawFilm(ctx, t); break;
      case 'tally': drawTally(ctx, t); break;
      default: drawClose(ctx, t);
    }
    drawMood(ctx, t);
    drawCaption(ctx, t);
    drawCredit(ctx);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderTigerfishAudio };
}

