import { PAPER } from '../../../src/art/pen';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { prepare as prepareOrca } from '../foodchain/art/orca';
import { prepare as prepareWhale } from '../orcawhale/blueWhale';
import { VIDEO, type Short } from '../short';
import { loadProps, type Props } from './art/props';
import { renderOrcaBlueAudio } from './audio';
import { drawBoat } from './boat';
import { drawChase } from './chase';
import { drawCoast } from './coast';
import { drawDinner } from './dinner';
import { createOrcaBlueKit } from './kit';
import { drawMaw, makeMawLayer } from './maw';
import { captionAt, CREDIT, KEY_WORDS, TEXT } from './script';
import { makeSheet } from './sea';
import { LOOP_S, sceneAt, wrap } from './story';
import { drawSwarm } from './swarm';

/** Draws "14 Orcas vs The Biggest Animal That Ever Lived" (story.ts has the choreography). */

const DARK = '#06101e';
const SPOKEN = '#f5c84a';
const CAPTION_INK: TextInk = { fill: PAPER, halo: DARK };
const KEY: TextInk = { fill: SPOKEN, halo: DARK };
const CAPTION_MAX_W = 980;

/** The spoken phrase; its key words in yellow, words not yet said a little faded. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  const words = now.line.words.map((w) => w.text);
  ctx.save();
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const space = ctx.measureText(' ').width;
  const natural = words.map((w) => ctx.measureText(w).width);
  ctx.restore();
  const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
  const k = Math.min(1, CAPTION_MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  words.forEach((w, i) => {
    drawTextLine(ctx, w, x + (natural[i]! * k) / 2, TEXT.caption.y, size * k, 700, i <= now.word ? 1 : 0.6, KEY_WORDS.has(w) ? KEY : CAPTION_INK);
    x += (natural[i]! + space) * k;
  });
}

/** The game and where to play it: in from 40% of the way through, gone before the loop point. */
function drawCredit(ctx: CanvasRenderingContext2D, t: number): void {
  const alpha = creditAt(t, LOOP_S);
  if (alpha > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, alpha, PAPER_ON_DARK);
}

function createShort(ctx: CanvasRenderingContext2D, props: Props): Short {
  const sheet = makeSheet();
  const layer = makeMawLayer();
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scene = sceneAt(t);
    if (scene === 'swarm') drawSwarm(ctx, sheet, t);
    else if (scene === 'coast') drawCoast(ctx, t);
    else if (scene === 'chase') drawChase(ctx, sheet, t);
    else if (scene === 'boat') drawBoat(ctx, sheet, props, t);
    else if (scene === 'maw') drawMaw(ctx, sheet, layer, t);
    else drawDinner(ctx, sheet, t);
    drawCaption(ctx, t);
    drawCredit(ctx, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderOrcaBlueAudio };
}

export async function createOrcaBlue(ctx: CanvasRenderingContext2D): Promise<Short> {
  const [props] = await Promise.all([loadProps(), prepareWhale(), prepareOrca()]);
  if (new URLSearchParams(location.search).has('kit')) return createOrcaBlueKit(ctx, props);
  return createShort(ctx, props);
}
