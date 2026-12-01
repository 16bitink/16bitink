import { INK, makeCanvas, PAPER } from '../../../src/art/pen';
import { blob } from '../alvin/art/draw';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { PAPER_ON_DARK } from '../credit';
import { VIDEO, type Short } from '../short';
import { loadHorses } from './art/paintedHorse';
import { renderEelHorsesAudio } from './audio';
import { drawAttack, drawDrowned, drawExplorerScene, drawHook, drawLab, drawTale } from './scenes';
import { captionAt, CREDIT, TEXT } from './script';
import { CREDIT_ALPHA, LOOP_S, type SceneId, sceneAlpha, SCENE_IDS, wrap } from './story';

/** Draws the "electric eels vs a herd of horses" short (story.ts has the choreography). */

export const YELLOW = '#ffd23a';
const SPOKEN: TextInk = { fill: YELLOW, halo: '#140c18' };
const UNSPOKEN: TextInk = { fill: PAPER, halo: '#140c18' };
const CAPTION_SIZE = TEXT.caption.size;
const CAPTION_MAX_W = 1000;

/** The spoken phrase in one row or two, the word being said in yellow. */
function drawCaption(ctx: CanvasRenderingContext2D, t: number): void {
  const now = captionAt(t);
  if (!now) return;
  let index = 0;
  now.line.rows.forEach((row, r) => {
    const words = row.map((w) => w.text);
    ctx.save();
    ctx.font = `700 ${CAPTION_SIZE}px ${CAPTION_FONT}`;
    const space = ctx.measureText(' ').width;
    const natural = words.map((w) => ctx.measureText(w).width);
    ctx.restore();
    const naturalTotal = natural.reduce((s, w) => s + w, 0) + space * (words.length - 1);
    const k = Math.min(1, CAPTION_MAX_W / naturalTotal);
    let x = VIDEO.width / 2 - (naturalTotal * k) / 2;
    const y = r === 0 ? TEXT.caption.y : TEXT.caption2.y;
    for (const [i, w] of words.entries()) {
      const at = index++;
      drawTextLine(ctx, w, x + (natural[i]! * k) / 2, y, CAPTION_SIZE * k, 700, at <= now.word ? 1 : 0.6, at === now.word ? SPOKEN : UNSPOKEN);
      x += (natural[i]! + space) * k;
    }
  });
}

/** The short, with the "InkFish · 16bit.ink" credit small under the captions in every frame. */
export async function createEelHorses(ctx: CanvasRenderingContext2D): Promise<Short> {
  const horses = await loadHorses();
  const SCENES: Readonly<Record<SceneId, (c: CanvasRenderingContext2D, t: number) => void>> = {
    hook: (c, t) => drawHook(c, t, horses), explorer: drawExplorerScene, attack: (c, t) => drawAttack(c, t, horses), drowned: drawDrowned, tale: drawTale, lab: drawLab,
  };
  const layer = makeCanvas(VIDEO.width, VIDEO.height);
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    for (const id of SCENE_IDS) {
      const alpha = sceneAlpha(id, t);
      if (alpha <= 0.005) continue;
      layer.ctx.clearRect(0, 0, VIDEO.width, VIDEO.height);
      SCENES[id](layer.ctx, t);
      ctx.globalAlpha = alpha;
      ctx.drawImage(layer.canvas, 0, 0);
      ctx.globalAlpha = 1;
    }
    drawCaption(ctx, t);
    // A soft dark cloud under the credit, so it reads on the mud, the book and the lab's floor.
    for (const [rx, ry] of [[300, 56], [240, 42]] as const) blob(ctx, VIDEO.width / 2, CREDIT.y - 16, rx, ry, 0, '5,9,26', 0.6);
    drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, CREDIT_ALPHA, PAPER_ON_DARK);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderEelHorsesAudio };
}
