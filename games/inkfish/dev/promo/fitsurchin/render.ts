import { drawCredit } from '../gameplay/hud';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { clipToGape, drawSwimmer } from '../gape/swimmer';
import { makeViperMouth } from '../gape/viperMouth';
import { episodeAudio } from '../fitsornot/audio';
import { enterMouth, FANG_LURE, fangPose, fangSwim, lipTips, mouthFrame } from '../fitsornot/fang';
import { drawNextCard } from '../fitsornot/nextCard';
import { clownfishSilhouette, duckSilhouette } from '../fitsornot/silhouettes';
import { boilAt, drawBrow, drawBubbles, drawOuch, drawPainLines, drawStillSnow, drawTears } from '../fitsornot/stage';
import { drawSeriesTag } from '../fitsornot/tag';
import { drawCaption, PAPER_ON_INK } from '../fitsornot/words';
import type { Short } from '../short';
import { makeSprite } from '../sprites';
import { SOUNDS } from './sounds';
import { CARD, fangAt, HUFF_AT, LOOP_S, shake, SPIKED_AT, spikedText, SPIT_AT, sulk, tears, urchinAt, urchinFree } from './story';
import { paintUrchin, type UrchinParts } from './urchin';
import { CAPTIONS } from './words';

/** Draws "Fits Or Not?" episode 2, Fang and the sea urchin (story.ts has the choreography). */

const MEAL = 2;
const OUT_GAIN = 3.5;
/** The near spines pointing up, forward and down lie over his jaws; the ones pointing back are inside his mouth. */
const OVER_JAWS = { towards: 0, cone: 1.95 } as const;

export function createFitsUrchin(ctx: CanvasRenderingContext2D): Short {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  const viperMouth = makeViperMouth(6);
  const next = [clownfishSilhouette(), duckSilhouette()];

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = boilAt(t);
    const seed = 23 + (boil % 3) * 977;
    ctx.drawImage(water, 0, 0);
    drawStillSnow(ctx, t, LOOP_S);
    const jolt = shake(t);
    ctx.save();
    ctx.translate(jolt.x, jolt.y);

    const f = fangAt(t);
    const you = fangPose(f);
    const look = fangSwim(f, viperMouth);
    const u = urchinAt(t, f);
    drawPlayerLight(ctx, you);
    if (!urchinFree(t)) {
      const m = mouthFrame(f);
      const paint = (parts: UrchinParts, s: number): void => {
        ctx.save();
        enterMouth(ctx, m);
        ctx.translate(u.at.x, u.at.y);
        ctx.scale(u.k, u.k);
        paintUrchin(ctx, u.look, s, parts);
        ctx.restore();
      };
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      paint({ back: true, test: true, front: { ...OVER_JAWS, outside: true } }, seed);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, FANG_LURE);
      paint({ back: false, test: false, front: OVER_JAWS }, seed + 3);
      // His fangs in front of the spines that poke out over his lips: biting into it, not behind it.
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'fangs' });
    } else {
      drawSwimmer(ctx, viper, you, boil, look);
      drawLights(ctx, viper, you, look, FANG_LURE);
      ctx.save();
      ctx.translate(u.at.x, u.at.y);
      ctx.scale(u.k, u.k);
      paintUrchin(ctx, u.look, seed);
      ctx.restore();
    }

    const lips = lipTips(f);
    // Pricked: pain lines round both lips.
    drawPainLines(ctx, lips.upper, f.length * 0.11, (t - SPIKED_AT) / 0.4, -2.9, 2.2);
    drawPainLines(ctx, lips.lower, f.length * 0.11, (t - SPIKED_AT - 0.04) / 0.4, 0.7, 2.2);
    drawTears(ctx, f, tears(t), t);
    drawBrow(ctx, f, sulk(t));
    drawBubbles(ctx, f, t - SPIT_AT - 0.02, 0.9, 6);
    drawBubbles(ctx, f, t - HUFF_AT, 0.9, 3);
    ctx.restore();

    drawOuch(ctx, 'Spiked!', you, { x: lips.upper.x + 30, y: lips.upper.y - 150 }, spikedText(t));
    for (const c of CAPTIONS) drawCaption(ctx, c, t);
    drawNextCard(ctx, CARD, t, next);
    drawSeriesTag(ctx, MEAL);
    drawCredit(ctx, PAPER_ON_INK);
  };

  return { loopSeconds: LOOP_S, draw, audio: episodeAudio(SOUNDS, LOOP_S, OUT_GAIN) };
}
