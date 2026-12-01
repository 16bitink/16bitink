import { PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { onScreen as onScreenAt } from '../gameplay/fish';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import type { MarkField } from '../gameplay/marks';
import { CHALK, drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { drawSnow } from '../gape/snow';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from '../gape/swimmer';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { renderGulpLionAudio } from './audio';
import { drawLion, lionPoint, type LionLook, type LionPose, prepareLion } from './lion';
import { LEN } from './lionShape';
import {
  BAR_MARKS, BITE_AT, biggerText, captionAlpha, GULP_AT, growthBar, gulpSnap, HEAVES, isDessert, lionAlarm, lionAt, lionLook, lionMurk, LOOP_S, owPop, poke, pullAt,
  SCALE, SCORE_TEXT, scoreText, seam, shake, suction, SUCK_FROM, tents, viewAt, viperBelly, viperEyes, viperFish, viperJaw, type View, type WorldFish,
} from './story';
import { drawTents } from './tents';
import { CAPTIONS } from './words';

/** Draws "how did that fit a whole lionfish" (story.ts has the choreography). */

const FOCUS = { x: VIDEO.width / 2, y: 800 } as const;
const FIELD: MarkField = { focus: FOCUS, scale: SCALE, loopS: LOOP_S };
const onScreen = (f: WorldFish, v: View): Pose => onScreenAt(f, v, FOCUS);

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
const OW_INK: TextInk = { fill: '#ffd9cc', halo: '#05091a' };
const VIPER_LID = '#8a9fd3';
const CAPTION_LINE = 1.02;
const VIPER_LURE = 0.22;

const lionPose = (p: Pose, squash: number): LionPose => ({ x: p.x, y: p.y, length: p.length, facing: p.facing, tilt: p.tilt, squash, stretch: 1 });

export function createGulpLion(ctx: CanvasRenderingContext2D): Short {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  const icon = makeSprite('viperfish', 2);
  prepareLion(viewAt(0).zoom * viperFish(0).length / LEN);
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = VIDEO.width;
  layerCanvas.height = VIDEO.height;
  const layer = layerCanvas.getContext('2d')!;

  /** The next lionfish in the dark: drawn to its own layer, darkened, then laid on the water. */
  const drawMurky = (p: LionPose, look: LionLook, boil: number, dark: number): void => {
    layer.setTransform(1, 0, 0, 1, 0, 0);
    layer.clearRect(0, 0, VIDEO.width, VIDEO.height);
    drawLion(layer, p, look, boil);
    layer.save();
    layer.globalCompositeOperation = 'source-atop';
    layer.fillStyle = `rgba(5,10,30,${(0.93 * dark).toFixed(3)})`;
    layer.fillRect(0, 0, VIDEO.width, VIDEO.height);
    layer.restore();
    ctx.save();
    ctx.globalAlpha = 1 - 0.45 * dark;
    ctx.drawImage(layerCanvas, 0, 0);
    ctx.restore();
  };

  /** Pain lines off the upper lip as the spines snag on it. */
  const drawSnag = (t: number, tip: { readonly x: number; readonly y: number }, size: number): void => {
    for (const h of HEAVES) {
      const u = (t - h + 0.04) / 0.32;
      if (u < 0 || u > 1) continue;
      ctx.save();
      ctx.strokeStyle = CHALK;
      ctx.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const a = -2.0 + i * 0.36;
        const r0 = size * (0.05 + 0.03 * u);
        const r1 = r0 + size * (i % 2 ? 0.04 : 0.065) * (1 - 0.3 * u);
        ctx.lineWidth = 7 * (1 - 0.5 * u);
        ctx.beginPath();
        ctx.moveTo(tip.x + r0 * Math.cos(a), tip.y + r0 * Math.sin(a));
        ctx.lineTo(tip.x + r1 * Math.cos(a), tip.y + r1 * Math.sin(a));
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  /**
   * Nothing of the meal above the viper's head: clips away the quarter behind
   * the upper jaw's tip and above the line along the jaw through it (the wide
   * gape's lip line rises over the head, so clipToGape alone lets spines through).
   */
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
      jaw: viperJaw(t), belly: viperBelly(t), eyes: viperEyes(t), lid: VIPER_LID, squash: 1 - 0.08 * snap, stretch: 1 + 0.05 * snap,
    };
    drawPlayerLight(ctx, you);
    const drawViper = (): void => {
      drawSwimmer(ctx, viper, you, boil, look);
      drawLights(ctx, viper, you, look, VIPER_LURE);
    };

    const a = lionAt(t);
    const fins = lionLook(t);
    const pose = a.kind === 'gone' ? null : lionPose(onScreen(a.fish, v), a.squash);
    // Round the strike the lionfish's snout is inside the open jaws: the mouth behind it, the viper in front.
    const inJaws = a.kind === 'swallowed' || (a.kind === 'swimming' && !isDessert(t) && t < SUCK_FROM) || (a.kind === 'swimming' && seam(t) > -0.3);
    if (pose && inJaws) {
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      clipOffHead(you, look);
      drawLion(ctx, pose, fins, boil);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, VIPER_LURE);
    } else if (pose) {
      const dark = lionMurk(t);
      if (dark > 0.005) drawMurky(pose, fins, boil, dark);
      else drawLion(ctx, pose, fins, boil);
      drawViper();
    } else {
      drawViper();
    }

    const tent = tents(t);
    if (tent > 0.01) drawTents(ctx, viper, you, look, tent, poke(t));

    const lipsAt = lipsOf('viperfish', look.jaw ?? 0).mid;
    const lips = pointOn(viper, you, look, { x: lipsAt.x + 4, y: lipsAt.y });
    drawSuction(ctx, lips, 1, you.length, suction(t), t / 3);
    const lipsNow = lipsOf('viperfish', look.jaw ?? 0);
    // The upper jaw's tip (the lips' texture points already open, so no gape shift on top).
    const upperTip = pointOn(viper, you, { ...look, jaw: 0 }, { x: lipsNow.mid.x, y: lipsNow.mid.y - lipsNow.height / 2 });
    drawSnag(t, upperTip, you.length);
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - BITE_AT) / 0.12);
    if (pose && a.kind === 'swimming') {
      const pop = lionAlarm(t);
      if (pop > 0) {
        const e = lionPoint(pose, { x: 55, y: -262 });
        drawExclaim(ctx, e.x, e.y, 130 * pop, -0.12);
      }
    }
    ctx.restore();

    const ow = owPop(t);
    if (ow) {
      const head = pointOn(viper, you, look, { x: lipsAt.x - 26, y: lipsAt.y - 30 });
      drawFloatText(ctx, 'ow!', head.x - 40, Math.max(560, head.y - you.length * 0.12), 110 * ow.size, ow.alpha, OW_INK);
    }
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

  return { loopSeconds: LOOP_S, draw, audio: renderGulpLionAudio };
}
