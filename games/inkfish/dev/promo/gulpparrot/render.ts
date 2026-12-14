import { C, heightAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK, PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { onScreen as onScreenAt } from '../gameplay/fish';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import type { MarkField } from '../gameplay/marks';
import { createRng } from '../../../src/logic/rng';
import { CHALK, drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { drawLights, drawMurky, drawPlayerLight, makeWater } from '../gape/render';
import { drawSnow } from '../gape/snow';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from '../gape/swimmer';
import { makeViperMouth } from '../gape/viperMouth';
import { VIDEO, type Short } from '../short';
import { makeSprite } from '../sprites';
import { renderGulpParrotAudio } from './audio';
import { drawBeak, paintParrot } from './paint';
import {
  BAR_MARKS, BITE_AT, biggerText, captionAlpha, crunch, GULP_AT, growthBar, gulpSnap, isDessert, LOOP_S, parrotAlarm, parrotAt, parrotJaw, parrotMurk, parrotSquash,
  pullAt, SAND_FROM, sandPuff, SCALE, SCORE_TEXT, scoreText, seam, shake, suction, SUCK_FROM, viewAt, viperBelly, viperEyes, viperFish, viperJaw, type View,
  type WorldFish,
} from './story';
import { CAPTIONS } from './words';

/** Draws "how did that fit a whole parrotfish" (story.ts has the choreography). */

const FOCUS = { x: VIDEO.width / 2, y: 800 } as const;
const FIELD: MarkField = { focus: FOCUS, scale: SCALE, loopS: LOOP_S };
const onScreen = (f: WorldFish, v: View): Pose => onScreenAt(f, v, FOCUS);

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
const VIPER_LID = '#8a9fd3';
const CAPTION_LINE = 1.02;
const VIPER_LURE = 0.22;
/** Parrotfish sand: coral ground fine and bleached white. */
const SAND = '#fbf8ee';
/** How strongly the beak shows through the throat's shade. */
const BEAK_OVER = 0.75;

interface Pt {
  readonly x: number;
  readonly y: number;
}

/** The puff's grains: when each leaves the fish (s after SAND_FROM), its drift and size. */
const GRAINS = (() => {
  const rng = createRng(182);
  return Array.from({ length: 34 }, (_, i) => ({
    at: (i / 34) * 0.8 + rng() * 0.05,
    dx: 0.08 + rng() * 0.32,
    dy: 0.06 + rng() * 0.16,
    r: 0.007 + rng() * 0.012,
    cloud: i % 3 === 0,
  }));
})();

export async function createGulpParrot(ctx: CanvasRenderingContext2D): Promise<Short> {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  // The viper's painted mouth in pieces: shut it is the game's drawing, opening moves the jaws apart (one mouth, never two).
  const viperMouth = makeViperMouth(6);
  const parrot = paintParrot(makeSprite('parrotfish', 6));
  const icon = makeSprite('viperfish', 2);
  const layerCanvas = document.createElement('canvas');
  layerCanvas.width = VIDEO.width;
  layerCanvas.height = VIDEO.height;
  const layer = layerCanvas.getContext('2d')!;
  const pa = ANATOMY.parrotfish;

  /** Impact lines bursting from the beak's tip as it crunches down on the lip. */
  const drawCrunch = (u: number, tip: Pt, size: number): void => {
    if (u < 0) return;
    ctx.save();
    ctx.strokeStyle = CHALK;
    ctx.globalAlpha = u < 0.6 ? 1 : (1 - u) / 0.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 - 1.25 + i * (2.5 / 6);
      const r0 = size * (0.05 + 0.035 * u);
      const r1 = r0 + size * (i % 2 ? 0.045 : 0.075) * (1 - 0.3 * u);
      ctx.lineWidth = 7.5 * (1 - 0.5 * u);
      ctx.beginPath();
      ctx.moveTo(tip.x + r0 * Math.cos(a), tip.y + r0 * Math.sin(a));
      ctx.lineTo(tip.x + r1 * Math.cos(a), tip.y + r1 * Math.sin(a));
      ctx.stroke();
    }
    ctx.restore();
  };

  /** Nothing of the meal above the viper's head: clips away what's behind the upper jaw's tip and above the jaw's line. */
  const clipOffHead = (you: Pose, look: SwimLook): void => {
    const lips = lipsOf('viperfish', look.jaw ?? 0, look.mouth?.rest);
    const flat = { ...look, jaw: 0 };
    const tip = pointOn(viper, you, flat, { x: lips.mid.x, y: lips.mid.y - lips.height / 2 });
    const back = pointOn(viper, you, flat, { x: lips.mid.x - 40, y: lips.mid.y - lips.height / 2 });
    const d = Math.hypot(tip.x - back.x, tip.y - back.y) || 1;
    const u = { x: (tip.x - back.x) / d, y: (tip.y - back.y) / d };
    const n = { x: -u.y, y: u.x };
    const F = 4000;
    const at = (a: number, b: number): Pt => ({ x: tip.x + u.x * a + n.x * b, y: tip.y + u.y * a + n.y * b });
    ctx.beginPath();
    [at(0, 0), at(-F, 0), at(-F, F), at(F, F), at(F, -F), at(0, -F)].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();
  };

  /**
   * The beak again, over the shade of the viper's throat, so the white beak
   * reads in frame 1 though it is just inside the lips. Clipped as the meal is.
   */
  const drawBeakOver = (pose: Pose, pl: SwimLook, you: Pose, look: SwimLook): void => {
    const o = { x: xAt(pa, 0) - 10, y: C };
    const p0 = pointOn(parrot, pose, pl, o);
    const px = pointOn(parrot, pose, pl, { x: o.x + 1, y: o.y });
    const py = pointOn(parrot, pose, pl, { x: o.x, y: o.y + 1 });
    const ex = { x: px.x - p0.x, y: px.y - p0.y };
    const ey = { x: py.x - p0.x, y: py.y - p0.y };
    ctx.save();
    clipToGape(ctx, viper, you, look);
    clipOffHead(you, look);
    ctx.globalAlpha = BEAK_OVER;
    const before = ctx.getTransform();
    ctx.transform(ex.x, ex.y, ey.x, ey.y, p0.x - ex.x * o.x - ey.x * o.y, p0.y - ex.y * o.x - ey.y * o.y);
    drawBeak(ctx);
    ctx.setTransform(before);
    ctx.restore();
  };

  /** The puff of white sand the next parrotfish leaves behind it: grains let go from its vent one by one, drifting and sinking. */
  const drawSand = (t: number, v: View): void => {
    const puff = sandPuff(t);
    if (puff <= 0) return;
    ctx.save();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = INK;
    for (const g of GRAINS) {
      const born = SAND_FROM + g.at;
      if (t < born) continue;
      const from = parrotAt(born);
      if (from.kind === 'gone') continue;
      const f = from.fish;
      const age = t - born;
      // The vent: just ahead of the anal fin, under the tail half (the fish faces left, so its tail is to the right).
      const vent = { x: f.x + f.length * 0.14, y: f.y + f.length * 0.13 };
      const spread = 1 - Math.exp(-1.6 * age);
      const world = { x: vent.x + f.length * g.dx * spread, y: vent.y + f.length * (g.dy * spread + 0.04 * age) };
      const p = { x: FOCUS.x + v.zoom * (world.x - v.x), y: FOCUS.y + v.zoom * (world.y - v.y) };
      const r = v.zoom * f.length * g.r * (g.cloud ? 2.4 + 2 * spread : 1);
      ctx.globalAlpha = puff * (g.cloud ? 0.5 : 1) * (1 - Math.min(1, age / 3.4));
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fillStyle = SAND;
      ctx.fill();
      if (!g.cloud) ctx.stroke();
    }
    ctx.restore();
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
      jaw: viperJaw(t), belly: viperBelly(t), eyes: viperEyes(t), lid: VIPER_LID, squash: 1 - 0.08 * snap, stretch: 1 + 0.05 * snap, mouth: viperMouth,
    };
    drawPlayerLight(ctx, you);
    const drawViper = (): void => {
      drawSwimmer(ctx, viper, you, boil, look);
      drawLights(ctx, viper, you, look, VIPER_LURE);
    };

    const a = parrotAt(t);
    const pose = a.kind === 'gone' ? null : onScreen(a.fish, v);
    const parrotLook: SwimLook = { jaw: parrotJaw(t), squash: parrotSquash(t) };
    // Round the strike the beak is inside the open jaws: the mouth behind it, the viper in front.
    const inJaws = a.kind === 'swallowed' || (a.kind === 'swimming' && !isDessert(t) && t < SUCK_FROM) || (a.kind === 'swimming' && seam(t) > -0.3);
    if (pose && inJaws) {
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      clipOffHead(you, look);
      drawSwimmer(ctx, parrot, pose, boil, parrotLook);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      if ((parrotLook.jaw ?? 0) === 0) {
        drawBeakOver(pose, parrotLook, you, look);
        // The fangs in front of the beak, not seen through it.
        drawSwimmer(ctx, viper, you, boil, { ...look, part: 'fangs' });
      }
      drawLights(ctx, viper, you, look, VIPER_LURE);
    } else if (pose) {
      drawSand(t, v);
      drawMurky(ctx, layer, parrot, pose, boil, parrotMurk(t), parrotLook);
      drawViper();
    } else {
      drawViper();
    }

    const lipsNow = lipsOf('viperfish', look.jaw ?? 0, look.mouth?.rest);
    const lips = pointOn(viper, you, look, { x: lipsNow.mid.x + 4, y: lipsNow.mid.y });
    drawSuction(ctx, lips, 1, you.length, suction(t), t / 3);
    if (pose) {
      const beak = pointOn(parrot, pose, parrotLook, { x: xAt(pa, 0) + 2, y: C - heightAt(pa, 0.02) * 0.2 });
      drawCrunch(crunch(t), beak, you.length);
    }
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - BITE_AT) / 0.12);
    if (pose && a.kind === 'swimming') {
      const pop = parrotAlarm(t);
      if (pop > 0) {
        const e = pointOn(parrot, pose, parrotLook, { x: xAt(pa, 0.42), y: C - heightAt(pa, 0.42) * 1.75 });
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

  return { loopSeconds: LOOP_S, draw, audio: renderGulpParrotAudio };
}

