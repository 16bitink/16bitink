import { bottomAt, xAt } from '../../../src/art/fish/kit';
import { ANATOMY } from '../../../src/art/fish/registry';
import { INK, PAPER } from '../../../src/art/pen';
import { BOIL_FPS } from '../../../src/art/textures';
import type { Pose } from '../chain';
import { drawTextLine, type TextInk } from '../captions';
import { drawCoelacanth, LIVING, mixPalette, SHADOW } from '../coelacanth/fish';
import type { FishPose } from '../coelacanth/story';
import { onScreen as onScreenAt } from '../gameplay/fish';
import { drawCredit, drawFloatText, drawGrowthBar, GROWTH_INK, SCORE_INK } from '../gameplay/hud';
import type { MarkField } from '../gameplay/marks';
import { drawChomp, drawExclaim, drawSuction } from '../gape/effects';
import { drawLights, drawPlayerLight, makeWater } from '../gape/render';
import { drawSnow } from '../gape/snow';
import { clipToGape, drawSwimmer, lipsOf, pointOn, type SwimLook } from '../gape/swimmer';
import { makeViperMouth } from '../gape/viperMouth';
import { lerp, VIDEO, type Short } from '../short';
import { makeSprite, type Sprite } from '../sprites';
import { renderGulpCoelaAudio } from './audio';
import {
  BAR_MARKS, BITE_AT, bellyKicks, biggerText, captionAlpha, coelAlarm, coelAt, coelEyeGlow, coelMurk, coelSquash, GULP_AT, growthBar, gulpSnap, isDessert, LOOP_S,
  NOSE_SHARE, paddleAt, pullAt, SCALE, SCORE_TEXT, scoreText, seam, shake, suction, SUCK_FROM, viewAt, viperBelly, viperEyes, viperFish, viperJaw, type View,
  type WorldFish,
} from './story';
import { CAPTIONS } from './words';

/** Draws "how did that fit a whole coelacanth" (story.ts has the choreography). */

/** The screen point the camera centres on: a little above the middle, clear of the captions and the bottom buttons. */
const FOCUS = { x: VIDEO.width / 2, y: 800 } as const;
const FIELD: MarkField = { focus: FOCUS, scale: SCALE, loopS: LOOP_S };
const onScreen = (f: WorldFish, v: View): Pose => onScreenAt(f, v, FOCUS);

const PAPER_ON_INK: TextInk = { fill: PAPER, halo: '#05091a' };
/** The viper's skin over its eye, for closed eyes. */
const VIPER_LID = '#8a9fd3';
const CAPTION_LINE = 1.02;
const VIPER_LURE = 0.22;
/** The viper's pale belly, stretched thinner where a fin pushes it out. */
const BELLY_SKIN = '#c3cdea';
/** Where the kicking fins push the belly out, 0 nose .. 1 tail base: a pectoral in front, a pelvic behind. */
const KICK_ALONG = [0.44, 0.6] as const;
const KICK_TALL = 0.095;
const KICK_WIDE = 0.06;

interface Pt {
  readonly x: number;
  readonly y: number;
}

/** The coelacanth as the painted drawing wants it: its middle, nose to tail tip, the head's angle, and its paddle. */
function coelPose(p: Pose, t: number): FishPose {
  const paddle = paddleAt(t);
  return { x: p.x, y: p.y, length: p.length, angle: -p.tilt, paddle: paddle.phase, effort: paddle.effort, bend: paddle.bend };
}

/**
 * A lobed fin pushing the belly's skin out from inside: a rounded knob of
 * the viper's own pale belly, fading into the body at its root, inked round
 * its edge. `along` is where (0 nose .. 1 tail base), `kick` how far (0 .. 1).
 */
function drawKick(ctx: CanvasRenderingContext2D, sprite: Sprite, pose: Pose, look: SwimLook, along: number, kick: number): void {
  if (kick < 0.02) return;
  const a = ANATOMY.viperfish;
  const on = (t: number): Pt => pointOn(sprite, pose, look, { x: xAt(a, t), y: bottomAt(a, t) - 0.8 });
  const front = on(along - KICK_WIDE);
  const back = on(along + KICK_WIDE);
  const mid = on(along);
  const dx = back.x - front.x;
  const dy = back.y - front.y;
  const d = Math.hypot(dx, dy) || 1;
  // Outward: away from the body, down for a belly.
  const n = { x: -dy / d, y: dx / d };
  const out = n.y > 0 ? n : { x: -n.x, y: -n.y };
  const h = pose.length * KICK_TALL * kick;
  const tip = { x: mid.x + out.x * h - (dx / d) * h * 0.25, y: mid.y + out.y * h - (dy / d) * h * 0.25 };
  const trace = (): void => {
    ctx.moveTo(front.x, front.y);
    ctx.bezierCurveTo(front.x + out.x * h * 0.9, front.y + out.y * h * 0.9, tip.x - (dx / d) * h * 0.55, tip.y - (dy / d) * h * 0.55, tip.x, tip.y);
    ctx.bezierCurveTo(tip.x + (dx / d) * h * 0.55, tip.y + (dy / d) * h * 0.55, back.x + out.x * h * 0.6, back.y + out.y * h * 0.6, back.x, back.y);
  };
  const inward = pose.length * 0.03;
  ctx.save();
  ctx.beginPath();
  trace();
  ctx.lineTo(back.x - out.x * inward, back.y - out.y * inward);
  ctx.lineTo(front.x - out.x * inward, front.y - out.y * inward);
  ctx.closePath();
  const skin = ctx.createLinearGradient(tip.x, tip.y, mid.x - out.x * inward, mid.y - out.y * inward);
  skin.addColorStop(0, '#e4eafa');
  skin.addColorStop(0.55, BELLY_SKIN);
  skin.addColorStop(1, 'rgba(195,205,234,0)');
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.beginPath();
  trace();
  ctx.lineWidth = Math.max(2, pose.length * 0.007);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = a.ink ?? INK;
  ctx.stroke();
  // The fin's rays pressing through the stretched skin at the tip.
  ctx.lineWidth = Math.max(1.2, pose.length * 0.0035);
  ctx.globalAlpha = 0.55;
  for (const k of [-1, 0, 1]) {
    const side = { x: (dx / d) * h * 0.22 * k, y: (dy / d) * h * 0.22 * k };
    ctx.beginPath();
    ctx.moveTo(tip.x - out.x * h * 0.55 + side.x * 0.4, tip.y - out.y * h * 0.55 + side.y * 0.4);
    ctx.lineTo(tip.x - out.x * h * 0.12 + side.x, tip.y - out.y * h * 0.12 + side.y);
    ctx.stroke();
  }
  ctx.restore();
}

export async function createGulpCoela(ctx: CanvasRenderingContext2D): Promise<Short> {
  const water = makeWater();
  const viper = makeSprite('viperfish', 6);
  // The viper's painted mouth in pieces: shut it is the game's drawing, opening moves the jaws apart (one mouth, never two).
  const viperMouth = makeViperMouth(6);
  const icon = makeSprite('viperfish', 2);

  /** The coelacanth, squashed across its own body by `squash` (1 as drawn). */
  const drawCoel = (pose: Pose, t: number, boil: number, squash: number, murk: number): void => {
    const p = coelPose(pose, t);
    const palette = murk > 0.005 ? mixPalette(LIVING, SHADOW, Math.min(1, murk * 1.15)) : LIVING;
    ctx.save();
    ctx.globalAlpha = 1 - 0.55 * murk;
    if (squash !== 1) {
      const head = Math.atan2(-Math.sin(pose.tilt), pose.facing * Math.cos(pose.tilt));
      ctx.translate(p.x, p.y);
      ctx.rotate(head);
      ctx.scale(1, squash);
      ctx.rotate(-head);
      ctx.translate(-p.x, -p.y);
    }
    drawCoelacanth(ctx, p, { palette, boil, seed: 1, facing: pose.facing, eyeGlow: Math.max(0.2, coelEyeGlow(t)) });
    ctx.restore();
  };

  /** Nothing of the meal above the viper's head: clips away what's behind the upper jaw's tip and above the jaw's line (gulpboxfish/'s). */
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

    const a = coelAt(t);
    const pose = a.kind === 'gone' ? null : onScreen(a.fish, v);
    // Round the strike its snout is inside the open jaws: the mouth behind it, the viper in front.
    const inJaws = a.kind === 'swallowed' || (a.kind === 'swimming' && !isDessert(t) && t < SUCK_FROM) || (a.kind === 'swimming' && seam(t) > -0.3);
    if (pose && inJaws) {
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'mouth' });
      ctx.save();
      clipToGape(ctx, viper, you, look);
      clipOffHead(you, look);
      drawCoel(pose, t, boil, coelSquash(t), 0);
      ctx.restore();
      drawSwimmer(ctx, viper, you, boil, { ...look, part: 'body' });
      drawLights(ctx, viper, you, look, VIPER_LURE);
    } else if (pose) {
      drawCoel(pose, t, boil, 1, coelMurk(t));
      drawViper();
    } else {
      drawViper();
    }
    const kicks = bellyKicks(t);
    KICK_ALONG.forEach((along, i) => drawKick(ctx, viper, you, look, along, kicks[i]!));

    const lipsAt = lipsOf('viperfish', look.jaw ?? 0, look.mouth?.rest).mid;
    const lips = pointOn(viper, you, look, { x: lipsAt.x + 4, y: lipsAt.y });
    drawSuction(ctx, lips, 1, you.length, suction(t), t / 3);
    drawChomp(ctx, you, (t - GULP_AT) / 0.14);
    drawChomp(ctx, you, (t - BITE_AT) / 0.12);
    if (pose && a.kind === 'swimming') {
      const pop = coelAlarm(t);
      if (pop > 0) {
        // Above its head, just behind the eye.
        const back = pose.facing * pose.length * (NOSE_SHARE - 0.2);
        drawExclaim(ctx, pose.x + back * Math.cos(pose.tilt), lerp(pose.y, pose.y - pose.length * 0.32, 1) - 30, 130 * pop, -0.12);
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

  return { loopSeconds: LOOP_S, draw, audio: renderGulpCoelaAudio };
}
