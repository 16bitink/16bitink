import { PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { onScreen as onScreenAt } from '../gameplay/fish';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import type { MarkField } from '../gameplay/marks';
import { drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { drawSnow } from '../gape/snow';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from '../gape/swimmer';
import type { Pt } from '../gulplobster/shell';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { drawBody, drawEye, drawPectoral, drawTail, makeAnglerArt, type AnglerArt } from './angler';
import { renderGulpAnglerAudio } from './audio';
import { drawBellyAngler, makeBellyLayers } from './belly';
import { drawBulb, drawRod } from './lure';
import { bodyPoint, lureAt, poseAt, squeezeAt, type AnglerPose } from './moves';
import {
  anglerAlarm, anglerGone, BAR_MARKS, BITE_AT, bellyGlow, biggerText, CAPTIONS, captionAlpha, GULP_AT, growthBar, gulpSnap, isDessert, LOOP_S, mouthFrame, murk, POKE_POP,
  pullAt, SCALE, SCORE_TEXT, scoreText, shake, suction, toWorld, viewAt, viperBelly, viperEyes, viperFish, viperJaw, viperLureGlow, type Frame, type View,
  type WorldFish,
} from './story';

/** Draws "how did that fit 165" (story.ts has the choreography). */

/** The screen point the camera centres on: a little above the middle, clear of the captions and the bottom buttons. */
const FOCUS = { x: VIDEO.width / 2, y: 800 } as const;
const FIELD: MarkField = { focus: FOCUS, scale: SCALE, loopS: LOOP_S };
const onScreen = (f: WorldFish, v: View): Pose => onScreenAt(f, v, FOCUS);

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
/** The viper's skin over its eye, for closed eyes. */
const VIPER_LID = '#8a9fd3';
const CAPTION_LINE = 1.02;

/** The seadevil is first painted flat on its own canvas in the mouth's frame (body units), then laid down in strips, each squeezed by the jaws. */
const SQ = { x0: -600, x1: 1000, y0: -300, y1: 300, res: 1.6, strip: 2 } as const;

/** Enters the mouth's frame: body units, x out of the mouth, drawn where the camera shows it. */
function enterFrame(ctx: CanvasRenderingContext2D, f: Frame, v: View): void {
  ctx.translate(FOCUS.x + v.zoom * (f.origin.x - v.x), FOCUS.y + v.zoom * (f.origin.y - v.y));
  ctx.rotate(Math.atan2(f.ex.y, f.ex.x));
  const s = v.zoom * f.k;
  ctx.scale(s, s);
}

/** The seadevil in its pose, in the mouth's frame: the tail behind, the body, the paddling fin, the eye. */
function paintAngler(c: CanvasRenderingContext2D, art: AnglerArt, pose: AnglerPose, boil: number): void {
  c.save();
  c.translate(pose.origin.x, pose.origin.y);
  c.rotate(pose.heading);
  drawTail(c, pose.tailSway, boil);
  drawBody(c, art, boil);
  drawPectoral(c, pose.flap, boil);
  drawEye(c, pose.eye, boil);
  c.restore();
}

export function createGulpAngler(ctx: CanvasRenderingContext2D): Short {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  const icon = makeSprite('viperfish', 2);
  const art = makeAnglerArt();
  const belly = makeBellyLayers();
  const flat = document.createElement('canvas');
  flat.width = Math.ceil((SQ.x1 - SQ.x0) * SQ.res);
  flat.height = Math.ceil((SQ.y1 - SQ.y0) * SQ.res);
  const flatCtx = flat.getContext('2d')!;

  const seen = (f: Frame, v: View, q: Pt): Pt => {
    const w = toWorld(f, q);
    return { x: FOCUS.x + v.zoom * (w.x - v.x), y: FOCUS.y + v.zoom * (w.y - v.y) };
  };

  /** The seadevil, squeezed into the jaws strip by strip, darkened by `dark` out in the murk. */
  const drawSqueezed = (t: number, v: View, f: Frame, pose: AnglerPose, boil: number, dark: number): void => {
    flatCtx.setTransform(1, 0, 0, 1, 0, 0);
    flatCtx.clearRect(0, 0, flat.width, flat.height);
    flatCtx.setTransform(SQ.res, 0, 0, SQ.res, -SQ.x0 * SQ.res, -SQ.y0 * SQ.res);
    paintAngler(flatCtx, art, pose, boil);
    if (dark > 0.005) {
      flatCtx.save();
      flatCtx.setTransform(1, 0, 0, 1, 0, 0);
      flatCtx.globalCompositeOperation = 'source-atop';
      flatCtx.fillStyle = `rgba(4,9,26,${(0.95 * dark).toFixed(3)})`;
      flatCtx.fillRect(0, 0, flat.width, flat.height);
      flatCtx.restore();
    }
    ctx.save();
    enterFrame(ctx, f, v);
    ctx.globalAlpha = 1 - 0.5 * dark;
    const h = SQ.y1 - SQ.y0;
    if (squeezeAt(t, SQ.x0) >= 0.999) {
      ctx.drawImage(flat, SQ.x0, SQ.y0, SQ.x1 - SQ.x0, h);
    } else {
      // Thin strips where the jaws squeeze, the rest in one piece.
      let x = SQ.x0;
      for (; x < SQ.x1; x += SQ.strip) {
        const s = squeezeAt(t, x + SQ.strip / 2);
        if (s >= 0.999) break;
        ctx.drawImage(flat, (x - SQ.x0) * SQ.res, 0, SQ.strip * SQ.res, h * SQ.res, x, SQ.y0 * s, SQ.strip + 0.4, h * s);
      }
      if (x < SQ.x1) ctx.drawImage(flat, (x - SQ.x0) * SQ.res, 0, (SQ.x1 - x) * SQ.res, h * SQ.res, x, SQ.y0, SQ.x1 - x, h);
    }
    ctx.restore();
  };

  /** The rod and the glowing bulb, over everything but the words. */
  const drawLure = (t: number, v: View, f: Frame): void => {
    const lure = lureAt(t);
    if (!lure) return;
    const k = v.zoom * f.k;
    const from = seen(f, v, lure.from);
    const bend = seen(f, v, lure.bend);
    const bulb = seen(f, v, lure.bulb);
    drawRod(ctx, from, bend, bulb, k, 1 - 0.9 * murk(t));
    drawBulb(ctx, bulb, k, lure.glow, Math.atan2(bulb.y - bend.y, bulb.x - bend.x), t);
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
      drawLights(ctx, viper, you, look, viperLureGlow(t));
    };

    const f = mouthFrame(t);
    const pose = anglerGone(t) ? null : poseAt(t);
    if (pose && isDessert(t) && murk(t) > 0.005) {
      drawSqueezed(t, v, f, pose, boil, murk(t));
      drawViper();
    } else if (pose && isDessert(t) && t < 11.5) {
      // Out in the water, fishing, its tail towards the lips.
      drawSqueezed(t, v, f, pose, boil, 0);
      drawViper();
    } else if (pose) {
      // The inside of the mouth, the seadevil going in (only where the open mouth and the water in front of it are), then the viper over it.
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      drawSqueezed(t, v, f, pose, boil, 0);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, viperLureGlow(t));
    } else {
      drawViper();
      drawBellyAngler(ctx, belly, art, viper, you, look, boil, t < GULP_AT + 0.05 ? 0 : 1, bellyGlow(t));
    }
    drawLure(t, v, f);

    const lipsAt = lipsOf('viperfish', look.jaw ?? 0).mid;
    const lips = pointOn(viper, you, look, { x: lipsAt.x + 4, y: lipsAt.y });
    drawSuction(ctx, lips, 1, you.length, suction(t), t / 3);
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - BITE_AT) / 0.12);
    drawChomp(ctx, you, (t - POKE_POP) / 0.12);
    // Its "!" over its head as it sees the teeth.
    const pop = anglerAlarm(t);
    if (pose && pop > 0 && (isDessert(t) || t < 0.8)) {
      const e = seen(f, v, bodyPoint(pose, { x: 300, y: -205 }));
      drawExclaim(ctx, e.x, e.y, 120 * pop, -0.1);
    }
    ctx.restore();

    const score = scoreText(t);
    if (score) drawFloatText(ctx, SCORE_TEXT, you.x + you.length * 0.12, Math.max(560, you.y - you.length * 0.25 - 30 - 70 * score.rise), 84, score.alpha, SCORE_INK);
    const bigger = biggerText(t);
    if (bigger) drawFloatText(ctx, 'Bigger!', Math.max(200, you.x), Math.max(560, you.y - you.length * 0.3 - 40 - 70 * bigger.rise), 92, bigger.alpha, GROWTH_INK);
    drawGrowthBar(ctx, icon, 'viperfish', { ...growthBar(t), marks: BAR_MARKS }, t);
    for (const c of CAPTIONS) {
      const alpha = captionAlpha(c, t);
      c.text.split('\n').forEach((row, i) => drawTextLine(ctx, row, VIDEO.width / 2, c.y + i * c.size * CAPTION_LINE, c.size, 700, alpha, PAPER_ON_INK));
    }
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: renderGulpAnglerAudio };
}
