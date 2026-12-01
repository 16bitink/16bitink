import { PAPER, type Pt } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import { drawTextLine, type TextInk } from '../captions';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import { CHALK, drawExclaim } from '../gape/effects';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { renderGulpGullAudio } from './audio';
import { drawAsk, loadBadge } from './badge';
import { GULL_AT, paintGull } from './gull';
import { BREACH, bubblesAt, featherAt, gullAt, gullExclaim, gullPoint, REENTRY, splashAge, splashPlace, type GullPose } from './meal';
import { drawBackdrop, drawBubbles, drawGreyFeather, drawSplash, drawSurface, drawWash } from './scene';
import {
  askAlpha, BAR_MARKS, BITE_AT, biggerText, camAt, CAPTIONS, captionAlpha, fishAt, GULP_AT, growthBar, LOOP_S, SCORE_TEXT, scoreText, shake, toScreen, type Cam,
} from './story';
import { clipToGape, drawGapeRim, drawMouthInside, drawTrevally, mouthFrame, type TrevallyPose } from './trevally';

/** Draws "how did that fit a whole seagull" (story.ts has the choreography). */

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05172a' };
const CAPTION_LINE = 1.02;

/** Enters stage space: the waterline at the camera's screen y, zoomed about it. */
function enterStage(ctx: CanvasRenderingContext2D, c: Cam): void {
  ctx.translate(540, c.sea);
  ctx.scale(c.zoom, c.zoom);
  ctx.translate(-c.cx, 0);
}

function drawGull(ctx: CanvasRenderingContext2D, g: GullPose, zoom: number): void {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.rot);
  ctx.scale(g.k * g.flip, g.k);
  paintGull(ctx, { ...g.look, scale: g.k * zoom });
  ctx.restore();
}

/** The snap: pale wedges bursting from the shut mouth, gone in a blink. */
function drawBurst(ctx: CanvasRenderingContext2D, at: Pt, dir: number, size: number, u: number): void {
  if (u < 0 || u > 1) return;
  const grow = 1 - (1 - u) ** 3;
  const [r0, r1] = [size * (0.05 + 0.08 * grow), size * (0.12 + 0.13 * grow)];
  ctx.save();
  ctx.fillStyle = CHALK;
  ctx.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4;
  for (let k = 0; k < 7; k++) {
    const a = dir + (k / 6 - 0.5) * Math.PI * 1.15;
    const w = size * 0.012 * (1 - u * 0.7) * (k % 2 ? 0.7 : 1);
    const len = k % 2 ? 0.75 : 1;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const p = (r: number, side: number): [number, number] => [at.x + c * r - s * side, at.y + s * r + c * side];
    ctx.beginPath();
    ctx.moveTo(...p(r0, 0));
    ctx.lineTo(...p(r0 + (r1 - r0) * len * 0.35, w));
    ctx.lineTo(...p(r0 + (r1 - r0) * len, 0));
    ctx.lineTo(...p(r0 + (r1 - r0) * len * 0.35, -w));
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The fish and its meal in stage space: the gull held in the gape, or flying free above. */
function drawPair(ctx: CanvasRenderingContext2D, f: TrevallyPose, g: GullPose | null, c: Cam, boil: number): void {
  if (g && g.held) {
    drawMouthInside(ctx, f);
    ctx.save();
    clipToGape(ctx, f);
    drawGull(ctx, g, c.zoom);
    ctx.restore();
    drawGapeRim(ctx, f);
    drawTrevally(ctx, f, c.zoom, boil);
    return;
  }
  drawTrevally(ctx, f, c.zoom, boil);
  if (g) drawGull(ctx, g, c.zoom);
}

export async function createGulpGull(ctx: CanvasRenderingContext2D): Promise<Short> {
  const badge = await loadBadge();
  const icon = makeSprite('jack', 2);

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = Math.floor(t * BOIL_FPS + 1e-6);
    const c = camAt(t);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);
    drawBackdrop(ctx, c.sea, t);
    const f = fishAt(t);
    const g = gullAt(t);
    ctx.save();
    enterStage(ctx, c);
    drawPair(ctx, f, g, c, boil);
    const feather = featherAt(t);
    if (feather) drawGreyFeather(ctx, feather.x, feather.y, feather.rot, 60 * feather.k, feather.alpha);
    ctx.restore();
    drawWash(ctx, c.sea, t);
    drawBubbles(ctx, bubblesAt(t), (x, y) => toScreen(c, { x, y }), c.zoom);
    drawSurface(ctx, c.sea, t);
    for (const s of [BREACH, REENTRY]) {
      const place = splashPlace(s, t);
      drawSplash(ctx, toScreen(c, { x: place.x, y: 0 }).x, c.sea, splashAge(s, t), place.size * c.zoom);
    }
    const m = mouthFrame(f);
    const lips = toScreen(c, m.origin);
    const size = 1000 * f.k * c.zoom;
    drawBurst(ctx, lips, Math.atan2(m.ex.y, m.ex.x), size, (t - BITE_AT) / 0.12);
    drawBurst(ctx, lips, Math.atan2(m.ex.y, m.ex.x), size, (t - GULP_AT) / 0.14);
    const pop = gullExclaim(t);
    if (g && pop > 0) {
      const head = toScreen(c, gullPoint(g, { x: GULL_AT.head.x + 32, y: GULL_AT.head.y - 20 }));
      drawExclaim(ctx, head.x, Math.max(300, head.y), 130 * pop, 0.12);
    }
    ctx.restore();

    const fishSeen = toScreen(c, f);
    const score = scoreText(t);
    if (score) drawFloatText(ctx, SCORE_TEXT, fishSeen.x + size * 0.12, Math.max(560, fishSeen.y - size * 0.25 - 30 - 70 * score.rise), 84, score.alpha, SCORE_INK);
    const bigger = biggerText(t);
    if (bigger) drawFloatText(ctx, 'Bigger!', Math.max(200, fishSeen.x), Math.max(560, fishSeen.y - size * 0.3 - 40 - 70 * bigger.rise), 92, bigger.alpha, GROWTH_INK);
    drawGrowthBar(ctx, icon, 'jack', { ...growthBar(t), marks: BAR_MARKS }, t);
    for (const cap of CAPTIONS) {
      const alpha = captionAlpha(cap, t);
      cap.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, VIDEO.width / 2, cap.y + i * cap.size * CAPTION_LINE, cap.size, 700, alpha, PAPER_ON_INK));
    }
    drawAsk(ctx, badge, askAlpha(t), PAPER_ON_INK);
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderGulpGullAudio };
}
