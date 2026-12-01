import { PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import { makePaper } from '../backdrop';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { onScreen as onScreenAt } from '../gameplay/fish';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import type { MarkField } from '../gameplay/marks';
import { CHALK, drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { drawPlayerLight } from '../gape/render';
import { drawSnow } from '../gape/snow';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { renderGulpBoxfishAudio } from './audio';
import { boxPoint, type BoxLook, type BoxPose, drawBoxfish, prepareBox } from './box';
import { LEN } from './boxShape';
import { drawLights, drawLump } from './lump';
import {
  BAR_MARKS, BITE_AT, biggerText, bonk, boxAlarm, boxAt, boxLook, boxMurk, captionAlpha, GULP_AT, growthBar, gulpSnap, isDessert, LOOP_S, pullAt, SCALE, SCORE_TEXT,
  scoreText, seam, shake, SQUARE_JAW, suction, SUCK_FROM, viewAt, viperBelly, viperEyes, viperFish, viperJaw, type View, type WorldFish,
} from './story';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from './swimmer';
import { CAPTIONS } from './words';

/** Draws "how did that fit a whole boxfish" (story.ts has the choreography). */

const FOCUS = { x: VIDEO.width / 2, y: 800 } as const;
const FIELD: MarkField = { focus: FOCUS, scale: SCALE, loopS: LOOP_S };
const onScreen = (f: WorldFish, v: View): Pose => onScreenAt(f, v, FOCUS);

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#04142a' };
const VIPER_LID = '#8a9fd3';
const CAPTION_LINE = 1.02;
const VIPER_LURE = 0.22;

const boxPose = (p: Pose): BoxPose => ({ x: p.x, y: p.y, length: p.length, facing: p.facing, tilt: p.tilt, squash: 1, stretch: 1 });

/** Plain reef-blue water over the paper, darker towards the bottom, so the yellow box pops. */
function makeReefWater(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, 'rgba(12,62,104,0.9)');
  g.addColorStop(0.5, 'rgba(8,46,84,0.92)');
  g.addColorStop(1, 'rgba(4,24,50,0.94)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  return canvas;
}

export async function createGulpBoxfish(ctx: CanvasRenderingContext2D): Promise<Short> {
  const water = makeReefWater();
  const viper = makeSprite('viperfish', 6);
  const icon = makeSprite('viperfish', 2);
  prepareBox((viewAt(0).zoom * 0.72 * viperFish(0).length) / LEN);
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = VIDEO.width;
  layerCanvas.height = VIDEO.height;
  const layer = layerCanvas.getContext('2d')!;

  /** The next boxfish in the dark: drawn to its own layer, darkened, then laid on the water. */
  const drawMurky = (p: BoxPose, look: BoxLook, boil: number, dark: number): void => {
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.clearRect(0, 0, VIDEO.width, VIDEO.height);
    drawBoxfish(layer, p, look, boil);
    layer.save();
    layer.globalCompositeOperation = 'source-atop';
    layer.fillStyle = `rgba(4,22,46,${(0.93 * dark).toFixed(3)})`;
    layer.fillRect(0, 0, VIDEO.width, VIDEO.height);
    layer.restore();
    ctx.save();
    ctx.globalAlpha = 1 - 0.45 * dark;
    ctx.drawImage(layerCanvas, 0, 0);
    ctx.restore();
  };

  /** Impact lines off a lip's tip as a corner of the box bonks on it: `dir` -1 up (the upper jaw), 1 down. */
  const drawBonk = (u: number, tip: { readonly x: number; readonly y: number }, size: number, dir: number): void => {
    if (u < 0) return;
    ctx.save();
    ctx.strokeStyle = CHALK;
    ctx.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const a = dir * (0.35 + i * 0.36);
      const r0 = size * (0.05 + 0.03 * u);
      const r1 = r0 + size * (i % 2 ? 0.04 : 0.065) * (1 - 0.3 * u);
      ctx.lineWidth = 7 * (1 - 0.5 * u);
      ctx.beginPath();
      ctx.moveTo(tip.x + r0 * Math.cos(a), tip.y + r0 * Math.sin(a));
      ctx.lineTo(tip.x + r1 * Math.cos(a), tip.y + r1 * Math.sin(a));
      ctx.stroke();
    }
    ctx.restore();
  };

  /** Nothing of the meal above the viper's head: clips away what's behind the upper jaw's tip and above the jaw's line. */
  const clipOffHead = (you: Pose, look: SwimLook): void => {
    const lips = lipsOf('viperfish', look.jaw ?? 0);
    const flat = { ...look, jaw: 0 };
    const tip = pointOn(viper, you, flat, { x: lips.mid.x, y: lips.mid.y - lips.height / 2 });
    const back = pointOn(viper, you, flat, { x: lips.mid.x - 40, y: lips.mid.y - lips.height / 2 });
    const d = Math.hypot(tip.x - back.x, tip.y - back.y) || 1;
    const u = { x: (tip.x - back.x) / d, y: (tip.y - back.y) / d };
    const n = { x: -u.y, y: u.x };
    const F = 4000;
    const at = (a: number, b: number): { readonly x: number; readonly y: number } => ({ x: tip.x + u.x * a + n.x * b, y: tip.y + u.y * a + n.y * b });
    ctx.beginPath();
    [at(0, 0), at(-F, 0), at(-F, F), at(F, F), at(F, -F), at(0, -F)].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();
  };

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = Math.floor(t * BOIL_FPS + 1e-6);
    const v = viewAt(t);
    ctx.drawImage(water, 0, 0);
    drawSnow(ctx, FIELD, v, pullAt(t), t);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);

    const you = onScreen(viperFish(t), v);
    const snap = gulpSnap(t);
    const look: SwimLook = {
      jaw: viperJaw(t), belly: viperBelly(t), eyes: viperEyes(t), lid: VIPER_LID, squash: 1 - 0.08 * snap, stretch: 1 + 0.05 * snap, square: SQUARE_JAW,
    };
    drawPlayerLight(ctx, you);
    const drawViper = (): void => {
      drawSwimmer(ctx, viper, you, boil, look);
      drawLights(ctx, viper, you, look, VIPER_LURE);
    };

    const a = boxAt(t);
    const fins = boxLook(t);
    const pose = a.kind === 'gone' ? null : boxPose(onScreen(a.fish, v));
    // Round the strike the box's snout is inside the open jaws: the mouth behind it, the viper in front.
    const inJaws = a.kind === 'swallowed' || (a.kind === 'swimming' && !isDessert(t) && t < SUCK_FROM) || (a.kind === 'swimming' && seam(t) > -0.3);
    if (pose && inJaws) {
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      clipOffHead(you, look);
      drawBoxfish(ctx, pose, fins, boil);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, VIPER_LURE);
    } else if (pose) {
      const dark = boxMurk(t);
      if (dark > 0.005) drawMurky(pose, fins, boil, dark);
      else drawBoxfish(ctx, pose, fins, boil);
      drawViper();
    } else {
      drawViper();
    }
    drawLump(ctx, viper, you, look);

    const lipsNow = lipsOf('viperfish', look.jaw ?? 0);
    const lips = pointOn(viper, you, look, { x: lipsNow.mid.x + 4, y: lipsNow.mid.y });
    drawSuction(ctx, lips, 1, you.length, suction(t), t / 3);
    const flat = { ...look, jaw: 0 };
    const upperTip = pointOn(viper, you, flat, { x: lipsNow.mid.x, y: lipsNow.mid.y - lipsNow.height / 2 });
    const lowerTip = pointOn(viper, you, flat, { x: lipsNow.mid.x, y: lipsNow.mid.y + lipsNow.height / 2 });
    const hit = bonk(t);
    drawBonk(hit, upperTip, you.length, -1);
    drawBonk(hit, lowerTip, you.length, 1);
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - BITE_AT) / 0.12);
    if (pose && a.kind === 'swimming') {
      const pop = boxAlarm(t);
      if (pop > 0) {
        const e = boxPoint(pose, { x: 90, y: -190 });
        drawExclaim(ctx, e.x, e.y, 130 * pop, -0.12);
      }
    }
    ctx.restore();

    const score = scoreText(t);
    if (score) drawFloatText(ctx, SCORE_TEXT, you.x + you.length * 0.26, Math.max(560, you.y - you.length * 0.25 - 30 - 70 * score.rise), 84, score.alpha, SCORE_INK);
    const bigger = biggerText(t);
    if (bigger) drawFloatText(ctx, 'Bigger!', Math.max(170, you.x - you.length * 0.3), Math.max(560, you.y - you.length * 0.3 - 40 - 70 * bigger.rise), 92, bigger.alpha, GROWTH_INK);
    drawGrowthBar(ctx, icon, 'viperfish', { ...growthBar(t), marks: BAR_MARKS }, t);
    for (const c of CAPTIONS) {
      const alpha = captionAlpha(c, t);
      c.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, VIDEO.width / 2, c.y + i * c.size * CAPTION_LINE, c.size, 700, alpha, PAPER_ON_INK));
    }
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderGulpBoxfishAudio };
}
