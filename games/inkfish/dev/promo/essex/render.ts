import { makeCanvas, PAPER } from '../../../src/art/pen';
import { makePaper } from '../backdrop';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { creditAt, PAPER_ON_DARK } from '../credit';
import { type Short, VIDEO } from '../short';
import { type Art, loadArt } from './art';
import { renderEssexAudio } from './audio';
import { drawBook, drawDrift, drawFront, drawMate, drawMelville, drawPacific, drawSink, drawStrike, drawTurn, drawYears } from './scenes';
import { captionAt, TEXT } from './script';
import { drawGrain, drawVignette } from './sea';
import { LOOP_S, type SceneId, sceneAt, wrap } from './story';

/** Draws "the real Moby-Dick sank a ship" (story.ts has the choreography). */

const YELLOW = '#ffd23a';
const SPOKEN: TextInk = { fill: YELLOW, halo: '#0c0f14' };
const UNSPOKEN: TextInk = { fill: PAPER, halo: '#0c0f14' };
const CAPTION_MAX_W = 1000;
const CREDIT = { text: 'InkFish · 16bit.ink', y: 1292, size: 46 } as const;

/** The spoken phrase in one row or two, the word being said in yellow. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  const size = TEXT.caption.size;
  let index = 0;
  now.line.rows.forEach((row, r) => {
    const words = row.map((w) => w.text);
    ctx.save();
    ctx.font = `700 ${size}px ${CAPTION_FONT}`;
    const space = ctx.measureText(' ').width;
    const natural = words.map((w) => ctx.measureText(w).width);
    ctx.restore();
    const total = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
    const k = Math.min(1, CAPTION_MAX_W / total);
    let x = VIDEO.width / 2 - (total * k) / 2;
    const y = r === 0 ? TEXT.caption.y : TEXT.caption2.y;
    for (const [i, w] of words.entries()) {
      const at = index++;
      drawTextLine(ctx, w, x + (natural[i]! * k) / 2, y, size * k, 700, at <= now.word ? 1 : 0.6, at === now.word ? SPOKEN : UNSPOKEN);
      x += (natural[i]! + space) * k;
    }
  });
}

type Draw = (ctx: CanvasRenderingContext2D, art: Art, t: number) => void;
const SCENES: Readonly<Record<SceneId, Draw>> = {
  strike: drawStrike, pacific: drawPacific, turn: drawTurn, front: drawFront, sink: drawSink, drift: drawDrift, mate: drawMate, years: drawYears, melville: drawMelville, book: drawBook,
};

/** The short, with the "InkFish · 16bit.ink" credit fading in 40% of the way through and gone before the loop point. */
export async function createEssex(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  const paper = makePaper();
  const layer = makeCanvas(VIDEO.width, VIDEO.height);
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const scene = sceneAt(t);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (scene.alpha < 1) SCENES[scene.under](ctx, art, t);
    if (scene.alpha >= 1) SCENES[scene.id](ctx, art, t);
    else {
      layer.ctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
      SCENES[scene.id](layer.ctx, art, t);
      ctx.globalAlpha = scene.alpha;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.globalAlpha = 1;
    }
    drawGrain(ctx, paper, 0.35);
    drawVignette(ctx, 0.75);
    drawCaption(ctx, t);
    drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, creditAt(t, LOOP_S), PAPER_ON_DARK);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderEssexAudio };
}
