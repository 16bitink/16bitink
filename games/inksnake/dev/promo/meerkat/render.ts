import { drawTextLine, type TextInk } from '../captions';
import { lerp, type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderMeerkatAudio } from './audio';
import { bakeCast, type Cast } from './cast';
import { drawFresh, drawHakuna, HAKUNA_SCORPION } from './end';
import { drawHook, hookScorpionAt } from './hook';
import { drawKit } from './kit';
import { drawHunt, drawPup, drawPups, drawSchool } from './shots';
import { drawSnip } from './snip';
import { captionAt, HOOK_LINES, hookAlpha, hookWord, irisAt, LINES, LOOP_S, sceneAt, TEXT, wrap } from './story';
import type { Word } from './words';

/**
 * Short #158, "The Real Timon Eats Scorpions": the frame, the captions, and
 * (here, not in main.ts) the small "InkSnake · 16bit.ink" credit, in every
 * frame above the captions, clear of the animals. ?kit shows the cast.
 */
const MAX_W = 980;
const HOT = '#ffd27a';
const DIM = 0.55;
const INK: TextInk = { fill: '#fff8ea', halo: '#2a130a' };

interface Spoken {
  readonly words: readonly Word[];
  readonly now: number;
  readonly y: number;
  readonly size: number;
  readonly unsaid: number;
  readonly alpha: number;
}

function drawLine(ctx: CanvasRenderingContext2D, s: Spoken): void {
  ctx.save();
  ctx.font = `700 ${s.size}px Caveat`;
  const space = ctx.measureText(' ').width;
  const widths = s.words.map((w) => ctx.measureText(w.text).width);
  ctx.restore();
  const total = widths.reduce((sum, w) => sum + w, 0) + space * (s.words.length - 1);
  const k = Math.min(1, MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  s.words.forEach((w, i) => {
    const ink = i === s.now ? { fill: HOT, halo: INK.halo } : INK;
    drawTextLine(ctx, w.text, x + (widths[i]! * k) / 2, s.y, s.size * k, 700, s.alpha * (i <= s.now ? 1 : s.unsaid), ink);
    x += (widths[i]! + space) * k;
  });
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const hook = hookAlpha(t);
  if (hook > 0) {
    let now = hookWord(t);
    LINES.slice(0, HOOK_LINES).forEach((l, i) => {
      drawLine(ctx, { words: l.words, now, y: TEXT.hook.y + i * TEXT.hook.gap, size: TEXT.hook.size, unsaid: 1, alpha: hook });
      now -= l.words.length;
    });
  }
  const c = captionAt(t);
  if (c) drawLine(ctx, { words: c.line.words, now: c.word, y: TEXT.line.y, size: TEXT.line.size, unsaid: DIM, alpha: 1 });
  const cr = TEXT.credit;
  drawTextLine(ctx, cr.text, VIDEO.width / 2, cr.y, cr.size, 700, cr.alpha, INK);
}

function drawShot(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const scene = sceneAt(t);
  if (scene === 'hook') drawHook(ctx, cast, t, boil);
  else if (scene === 'hunt') drawHunt(ctx, cast, t, boil);
  else if (scene === 'pup') drawPup(ctx, cast, t, boil);
  else if (scene === 'snip') drawSnip(ctx, cast, t, boil);
  else if (scene === 'school') drawSchool(ctx, cast, t, boil);
  else if (scene === 'pups') drawPups(ctx, cast, t, boil);
  else if (scene === 'fresh') drawFresh(ctx, cast, t, boil);
  else drawHakuna(ctx, cast, t, boil);
}

/** The last shot, with frame 1 opening out of the scorpion in a widening circle over the loop's last moments. */
function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  drawShot(ctx, cast, t, boil);
  const iris = sceneAt(t) === 'hook' ? 0 : irisAt(t);
  if (iris > 0) {
    const to = hookScorpionAt();
    const c = { x: lerp(HAKUNA_SCORPION.x, to.x, iris), y: lerp(HAKUNA_SCORPION.y, to.y, iris) };
    ctx.save();
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(1, iris * 2300), 0, Math.PI * 2);
    ctx.clip();
    drawHook(ctx, cast, t, boil);
    ctx.restore();
  }
  drawWords(ctx, t);
}

export function createMeerkat(ctx: CanvasRenderingContext2D): Short {
  const cast = bakeCast();
  const kit = new URLSearchParams(location.search).has('kit');
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    if (kit) drawKit(ctx, cast, boilAt(t));
    else drawFrame(ctx, cast, t, boilAt(t));
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderMeerkatAudio };
}
