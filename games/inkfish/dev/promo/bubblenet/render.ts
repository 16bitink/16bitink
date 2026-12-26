import { BOIL_FRAMES } from '../../../src/art/textures';
import { CAPTION_FONT, drawTextLine } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { prepare as prepareHumpback } from '../foodchain/art/humpback';
import { PAPER_ON_INK } from '../kraken/scenery';
import { VIDEO, type Short } from '../short';
import { renderBubbleNetAudio } from './audio';
import { prepareBubbles } from './bubbles';
import { prepareHerring } from './herring';
import { drawAir, drawCall, drawDinner, drawDive, drawHands, drawHate, drawMouth, drawNet, drawRush, drawTighter } from './scenes';
import { captionAt, CREDIT, GOLD_INK, KEY_WORDS, TEXT } from './script';
import { boilAt, LOOP_S, sceneAt, type SceneId, wrap } from './story';
import { drawBurst } from './surface';

/** Draws "These whales build a trap out of bubbles" (story.ts has the choreography). */

const CAPTION_MAX_W = 980;

/** The spoken phrase, every word at full strength from the moment it appears; key words in gold. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const line = captionAt(t);
  if (!line) return;
  const size = TEXT.caption.size;
  const words = line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  const left = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    const centre = left + (natural.slice(0, i).reduce((s, x) => s + x + space, 0) + natural[i]! / 2) * k;
    drawTextLine(ctx, w, centre, TEXT.caption.y, size * k, 700, 1, KEY_WORDS.has(w) ? GOLD_INK : PAPER_ON_INK);
  });
}

type Scene = (ctx: CanvasRenderingContext2D, t: number, since: number, boil: number) => void;
const SCENES: Readonly<Record<SceneId, Scene>> = {
  burst: (ctx, t, since, boil) => drawBurst(ctx, since, t, boil),
  dive: drawDive, hate: drawHate, ball: drawTighter, call: drawCall, rush: drawRush, gape: drawMouth,
  dinner: drawDinner, hands: drawHands, net: drawNet, air: drawAir,
};

export async function createBubbleNet(ctx: CanvasRenderingContext2D): Promise<Short> {
  await prepareHumpback();
  prepareHerring();
  prepareBubbles();
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const { id, since } = sceneAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    SCENES[id](ctx, t, since, boilAt(t) % BOIL_FRAMES);
    drawCaption(ctx, t);
    const credit = creditAt(t, LOOP_S);
    if (credit > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, credit, PAPER_ON_DARK);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderBubbleNetAudio };
}
