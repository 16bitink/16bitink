import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { PAPER_ON_DARK, withCredit } from '../credit';
import { drawChomp } from '../goliath/effects';
import { VIDEO, type Short } from '../short';
import { type Cast, drawFish, drawHero, loadCast } from './art/cast';
import { HERO } from './art/geometry';
import { drawLure } from './art/lure';
import { renderSnapperAudio } from './audio';
import {
  drawBurp, drawBursts, drawChalkTongue, drawContact, drawFlash, drawGrade, drawRiverBed, drawSiltFront, drawSign, drawSpecks, INK_BG, SPOKEN,
  worldTransform,
} from './scenery';
import { captionAt, SIGN_TEXT, TEXT } from './script';
import {
  bobAt, cameraAt, chalkAt, chalkDrawn, chompAt, fishAt, flashAt, gradeAt, LOOP_S, lureAt, pulseAt, sceneAt, shakeAt, shutAt, signAt, toScreen, wrap,
} from './story';
import { drawStudio } from './studio';

/** Draws "This turtle goes fishing with its tongue" (story.ts has the choreography). */

const CAPTION_MAX_W = 980;
const ON_DARK: TextInk = { fill: '#f4eddc', halo: INK_BG };

/** The spoken line, all of it at once at full strength, its key word in yellow. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const words = now.line.words.map((w) => w.text);
  const size = TEXT.caption.size;
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    const colours: TextInk = i === now.line.key ? { fill: SPOKEN, halo: INK_BG } : ON_DARK;
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, 1, colours);
    x += (natural[i]! + space) * k;
  });
}

function drawRiver(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const cam = cameraAt(t);
  const shake = shakeAt(t);
  const shut = shutAt(t);
  const bob = bobAt(t);
  ctx.save();
  drawRiverBed(ctx, cast, cam);
  drawSpecks(ctx, cam, t, 0.5);
  worldTransform(ctx, cam, shake);
  drawContact(ctx);
  drawHero(ctx, cast, shut, bob);
  drawLure(ctx, HERO.lureRoot, lureAt(t));
  drawSiltFront(ctx);
  drawSign(ctx, SIGN_TEXT, signAt(t));
  drawChalkTongue(ctx, cam.zoom, chalkDrawn(t), chalkAt(t));
  for (const f of fishAt(t)) drawFish(ctx, cast, f);
  drawBursts(ctx, t);
  drawBurp(ctx, t, bob);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawSpecks(ctx, { ...cam, zoom: cam.zoom * 1.6 }, t + 3.1, 0.35);
  drawChomp(ctx, toScreen(cam, { x: HERO.mouth.x, y: HERO.mouth.y + 40 }), -Math.PI / 2, 1300 * cam.zoom * 0.6, chompAt(t));
  drawGrade(ctx, gradeAt(t), pulseAt(t), t);
  drawFlash(ctx, flashAt(t));
  ctx.restore();
}

function createSnapperShort(ctx: CanvasRenderingContext2D, cast: Cast): Short {
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (sceneAt(t) === 'river') drawRiver(ctx, cast, t);
    else drawStudio(ctx, cast, t);
    drawCaption(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderSnapperAudio };
}

export async function createSnapper(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast = await loadCast();
  return withCredit(createSnapperShort(ctx, cast), ctx, PAPER_ON_DARK);
}
