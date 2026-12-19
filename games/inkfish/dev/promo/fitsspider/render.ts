import { Pen } from '../../../src/art/pen';
import { drawCredit, drawFloatText, SCORE_INK } from '../gameplay/hud';
import { drawChomp, drawSuction } from '../gape/effects';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { clipToGape, drawSwimmer } from '../gape/swimmer';
import { makeViperMouth } from '../gape/viperMouth';
import { episodeAudio } from '../fitsornot/audio';
import { enterMouth, FANG_LEN, FANG_LURE, fangPose, fangSwim, inMouth, lipTips, mouthFrame, type FangLook } from '../fitsornot/fang';
import { drawNextCard } from '../fitsornot/nextCard';
import { urchinSilhouette } from '../fitsornot/silhouettes';
import { boilAt, drawBubbles, drawOuch, drawPainLines, drawStillSnow, drawTears } from '../fitsornot/stage';
import { drawSeriesTag } from '../fitsornot/tag';
import { drawCaption, PAPER_ON_INK } from '../fitsornot/words';
import { ramp, type Short } from '../short';
import { makeSprite } from '../sprites';
import { drawBellyCrab, drawKnuckles, makeBellyLayers } from './belly';
import { LEG_SEGS, LEG_W, paintCrab, paintLimb, type CrabParts } from './crab';
import { SOUNDS } from './sounds';
import {
  armOverLip, BURP_AT, CARD, SCORE_TEXT, crabGone, crabPlace, crabPose, fangAt, GULP_AT, lastLeg, legOverFace, LOOP_S, pinchedText, PINCH_AT, POKE_POP, scoreText, shake, SLURP_AT, tears,
} from './story';
import { CAPTIONS } from './words';

/** Draws "Fits Or Not?" episode 1, Fang and the spider crab (story.ts has the choreography). */

const MEAL = 1;
const OUT_GAIN = 3.0;

/** A leg's width at `s` crab units from its hip. */
function widthAt(s: number): number {
  let at = 0;
  for (let i = 0; i < LEG_SEGS.length; i++) {
    const len = LEG_SEGS[i]!;
    if (s <= at + len) return LEG_W[i]! + (LEG_W[i + 1]! - LEG_W[i]!) * ((s - at) / len);
    at += len;
  }
  return LEG_W[LEG_W.length - 1]!;
}

export function createFitsSpider(ctx: CanvasRenderingContext2D): Short {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  const viperMouth = makeViperMouth(6);
  const next = [urchinSilhouette()];
  const layers = makeBellyLayers();

  /** The crab's frame inside his mouth's frame, on the canvas. */
  const enterCrab = (t: number, f: FangLook): void => {
    const place = crabPlace(t, f);
    enterMouth(ctx, mouthFrame(f));
    ctx.translate(place.at.x, place.at.y);
    ctx.rotate(place.turn);
    ctx.scale(place.k, place.k);
  };

  /** The last leg out of his shut lips, slurped in like spaghetti: the tip end of a leg, as long as is still out. */
  const drawLastLeg = (t: number, f: FangLook, seed: number): void => {
    const leg = lastLeg(t);
    if (!leg) return;
    const k = crabPlace(t, f).k;
    const out = (leg.out * (f.length / FANG_LEN)) / k;
    const total = LEG_SEGS.reduce((a, b) => a + b, 0);
    const n = 9;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n;
      return { x: u * out, y: out * 0.12 * u * u + leg.wiggle * 7 * Math.sin(Math.PI * u * 1.3) * u };
    });
    ctx.save();
    enterMouth(ctx, mouthFrame(f));
    ctx.scale(k, k);
    paintLimb(new Pen(ctx, seed, 0.3), pts, pts.map((_, i) => 1.25 * widthAt(total - out + (i / n) * out)), false);
    ctx.restore();
  };

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = boilAt(t);
    const seed = 41 + (boil % 3) * 977;
    ctx.drawImage(water, 0, 0);
    drawStillSnow(ctx, t, LOOP_S);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);

    const f = fangAt(t);
    const you = fangPose(f);
    const look = fangSwim(f, viperMouth);
    drawPlayerLight(ctx, you);
    if (!crabGone(t)) {
      const pose = crabPose(t, f);
      const over = armOverLip(t);
      const inJaws: CrabParts = { leg: (s, i) => !legOverFace(s, i, t), arm: (s) => !(s === 0 && over), shell: true };
      const onFace: CrabParts = { leg: (s, i) => legOverFace(s, i, t), arm: (s) => s === 0 && over, shell: false };
      // The inside of his mouth, the crab in his jaws (only where the open mouth and the water in front are), his head over it.
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      enterCrab(t, f);
      paintCrab(ctx, pose, seed, inJaws);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, FANG_LURE);
      // The legs splayed over his face and the claw on his lip: over him.
      ctx.save();
      enterCrab(t, f);
      paintCrab(ctx, pose, seed + 5, onFace);
      ctx.restore();
      // His fangs over the crab where it lies across his lips.
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'fangs' });
    } else {
      // The crab in his belly, seen through the stretched skin, its knuckles pushing bumps out of his outline.
      const since = t - GULP_AT;
      const inside = ramp(t, GULP_AT, GULP_AT + 0.3);
      drawSwimmer(ctx, viper, you, boil, look);
      drawBellyCrab(ctx, layers, viper, you, look, since, boil, seed + 11, inside);
      drawKnuckles(ctx, viper, you, look, since, inside);
      drawLights(ctx, viper, you, look, FANG_LURE);
      drawLastLeg(t, f, seed);
    }

    const lips = lipTips(f);
    const m = mouthFrame(f);
    drawPainLines(ctx, lips.upper, f.length * 0.12, (t - PINCH_AT) / 0.35);
    drawTears(ctx, f, tears(t), t);
    drawSuction(ctx, inMouth(m, { x: 8, y: 0 }), 1, f.length * 0.6, t > SLURP_AT - 0.1 && t < GULP_AT ? 1 : 0, t / 3);
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - POKE_POP) / 0.12);
    drawBubbles(ctx, f, t - BURP_AT - 0.05);
    ctx.restore();

    drawOuch(ctx, 'Pinched!', you, { x: lips.upper.x + 40, y: lips.upper.y - 120 }, pinchedText(t));
    const score = scoreText(t);
    if (score) drawFloatText(ctx, SCORE_TEXT, lips.upper.x - 40, Math.max(600, lips.upper.y - 150 - 70 * score.rise), 84, score.alpha, SCORE_INK);
    for (const c of CAPTIONS) drawCaption(ctx, c, t);
    drawNextCard(ctx, CARD, t, next);
    drawSeriesTag(ctx, MEAL);
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: episodeAudio(SOUNDS, LOOP_S, OUT_GAIN) };
}
