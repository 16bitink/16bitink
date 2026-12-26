import type { Pose } from '../chain';
import { creditAt } from '../credit';
import { eyeOf, FANG_LURE, fangPose, fangSwim, lipTips, type FangLook } from '../fitsornot/fang';
import { duckSilhouette } from '../fitsornot/silhouettes';
import { boilAt, drawBubbles, drawStillSnow } from '../fitsornot/stage';
import { drawSeriesTag } from '../fitsornot/tag';
import { drawCaption } from '../fitsornot/words';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { clipToGape, drawSwimmer } from '../gape/swimmer';
import { makeViperMouth } from '../gape/viperMouth';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { drawAnemoneBack, drawAnemoneFront, makeColumn, NEST_FLOOR } from './anemone';
import { renderFitsClownAudio } from './audio';
import { CLOWN_LID, makeClown, paintPeek } from './clown';
import { enterView, throughView, viewAt } from './camera';
import { drawDream, drawLowBrow, drawPickedTag, drawPuffyLips, drawSparks, drawTopCredit } from './gags';
import { drawReef, makeReef } from './reef';
import { ANEMONE } from './stage';
import { camAt, type Clown, clownAt, dreamAt, fangAt, FREE_AT, LOOP_S, moodAt, peekAt, puffyAt, shake, sly, sulk, zapped } from './story';
import { CAPTIONS } from './words';

/** Draws "Fits Or Not?" episode 3, Fang and the clownfish (story.ts has the choreography). */

const MEAL = 3;
/** Sprite px per texture px: fine enough for the punch-in on his lips. */
const FANG_RES = 10;
const CLOWN_RES = 8;
/** Its face among the tentacles: size, and how far above the disc its eyes come at `up` = 1. */
const PEEK = { size: 1.7, x: 10, from: -110, rise: 135 } as const;

const clownPose = (c: Clown): Pose => ({
  j: 0, age: 0, shape: 'clownfish', x: c.at.x, y: c.at.y, length: c.length, facing: 1, tilt: c.tilt, beat: c.beat, effort: c.effort,
});

/** Keeps its tail from showing under his chin: only what is above his lower jaw, or out in front of it. */
function clipAboveChin(ctx: CanvasRenderingContext2D, tip: { readonly x: number; readonly y: number }): void {
  const far = 3000;
  ctx.beginPath();
  ctx.moveTo(tip.x, far);
  ctx.lineTo(tip.x, tip.y + 8);
  ctx.lineTo(tip.x - 130, tip.y - 30);
  ctx.lineTo(tip.x - 262, tip.y - 135);
  ctx.lineTo(-far, tip.y - 135);
  ctx.lineTo(-far, -far);
  ctx.lineTo(far, -far);
  ctx.lineTo(far, far);
  ctx.closePath();
  ctx.clip();
}

/** The snow drifts by as the camera pans: the same field, wrapped round the frame. */
function drawSnow(ctx: CanvasRenderingContext2D, t: number, cam: number): void {
  const off = (cam * 0.7) % VIDEO.height;
  for (const y of off > 0 ? [-off, VIDEO.height - off] : [0]) {
    ctx.save();
    ctx.translate(0, y);
    drawStillSnow(ctx, t, LOOP_S);
    ctx.restore();
  }
}

export function createFitsClown(ctx: CanvasRenderingContext2D): Short {
  const water = makeWater();
  const reef = makeReef();
  const column = makeColumn();
  const viper = makeSprite('viperfish', FANG_RES);
  const viperMouth = makeViperMouth(FANG_RES);
  const clown = makeClown(CLOWN_RES);
  const duck = duckSilhouette();

  const paintClown = (c: Clown, boil: number): void => drawSwimmer(ctx, clown, clownPose(c), boil, { eyes: c.eyes, lid: CLOWN_LID });

  const paintFang = (f: FangLook, c: Clown, boil: number): void => {
    const you = fangPose(f);
    const look = fangSwim(f, viperMouth);
    if (c.part !== 'gripped') {
      drawSwimmer(ctx, viper, you, boil, look);
      drawLights(ctx, viper, you, look, FANG_LURE);
      return;
    }
    drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
    ctx.save();
    clipToGape(ctx, viper, you, look);
    clipAboveChin(ctx, lipTips(f).lower);
    paintClown(c, boil);
    ctx.restore();
    drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
    drawLights(ctx, viper, you, look, FANG_LURE);
    drawSwimmer(ctx, viper, you, boil, { ...look, part: 'fangs' });
  };

  /** In the anemone's frame: whatever of the clownfish is at home, above the disc. */
  const paintAtHome = (c: Clown, t: number, boil: number): void => {
    const peek = peekAt(t);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIDEO.width, ANEMONE.y - camAt(t) + NEST_FLOOR);
    ctx.clip();
    if (c.part === 'nested') paintClown(c, boil);
    if (peek.up > 0) {
      ctx.translate(ANEMONE.x + PEEK.x, ANEMONE.y - camAt(t) + PEEK.from - PEEK.rise * peek.up);
      ctx.scale(PEEK.size, PEEK.size);
      paintPeek(ctx, 61 + (boil % 3) * 977, peek.blink, peek.look);
    }
    ctx.restore();
  };

  const draw = (seconds: number): void => {
    const t = ((seconds % LOOP_S) + LOOP_S) % LOOP_S;
    const boil = boilAt(t);
    const seed = 23 + (boil % 3) * 977;
    const cam = camAt(t);
    const mood = moodAt(t);
    const f = fangAt(t);
    const c = clownAt(t);
    const jolt = shake(t);
    const view = viewAt(t);
    ctx.drawImage(water, 0, 0);
    ctx.save();
    enterView(ctx, view);
    drawSnow(ctx, t, cam);
    ctx.translate(jolt.x, jolt.y);
    drawReef(ctx, reef, cam);
    drawPlayerLight(ctx, fangPose(f));

    ctx.save();
    ctx.translate(ANEMONE.x, ANEMONE.y - cam);
    drawAnemoneBack(ctx, column, mood);
    ctx.restore();
    paintAtHome(c, t, boil);
    const charging = t > 3.7 && t < 5.1;
    if (charging) paintFang(f, c, boil);
    ctx.save();
    ctx.translate(ANEMONE.x, ANEMONE.y - cam);
    drawAnemoneFront(ctx, mood);
    ctx.restore();
    if (!charging) paintFang(f, c, boil);
    if (c.part === 'free') paintClown(c, boil);

    const lips = lipTips(f);
    drawPuffyLips(ctx, f, puffyAt(t), seed);
    drawSparks(ctx, { x: lips.upper.x + 10, y: (lips.upper.y + lips.lower.y) / 2 }, 190, zapped(t), t);
    drawLowBrow(ctx, f, Math.max(sulk(t), sly(t)));
    drawBubbles(ctx, f, t - FREE_AT, 0.8, 5);
    drawBubbles(ctx, f, t - 11.5, 0.9, 4);
    ctx.restore();

    drawDream(ctx, throughView(view, eyeOf(f).at), dreamAt(t), duck, seed, t);
    for (const line of CAPTIONS) drawCaption(ctx, line, t);
    drawPickedTag(ctx, drawSeriesTag(ctx, MEAL));
    drawTopCredit(ctx, creditAt(t, LOOP_S));
  };

  return { loopSeconds: LOOP_S, draw, audio: renderFitsClownAudio };
}
