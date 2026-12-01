import { makeDraw } from '../../../src/art/kit';
import { drawTextLine, PAPER_ON_DARK, type TextInk } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderMongooseAudio } from './audio';
import { bakeBook, type Book, drawBook } from './book';
import { drawCobra, LOW, REARED, STRIKE } from './cobraArt';
import { paintGround } from './ground';
import { bakeLock, drawLock, type LockArt } from './lock';
import { CROUCH, DODGE, drawMongoose, LUNGE, posed, RUN, WARY } from './mongooseArt';
import { drawCheat, drawFight, drawStandoff, drawWary, type Grounds } from './shots';
import { captionAt, CREDIT, HOOK_FROM, HOOK_LINES, hookAlpha, hookWord, LINES, LOOP_S, questionAt, sceneAt, TEXT, wrap } from './story';
import type { Word } from './words';

/** Draws "The Real Rikki-Tikki-Tavi Fights Cobras" (story.ts has the beats). */

const MAX_W = 980;
/** The mongoose's amber eye, for the word being said. */
const HOT = '#ffc35a';
const DIM = 0.55;

interface Cast {
  readonly grounds: Grounds;
  readonly book: Book;
  readonly lock: LockArt;
}

interface Spoken {
  readonly words: readonly Word[];
  readonly now: number;
  readonly y: number;
  readonly size: number;
  readonly unsaid: number;
  readonly alpha: number;
  readonly ink: TextInk;
}

/** One line, word by word, shrunk to fit. */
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
    const ink = i === s.now ? { fill: HOT, halo: s.ink.halo } : s.ink;
    drawTextLine(ctx, w.text, x + (widths[i]! * k) / 2, s.y, s.size * k, 700, s.alpha * (i <= s.now ? 1 : s.unsaid), ink);
    x += (widths[i]! + space) * k;
  });
}

/** The hook's two lines in full from frame 1 (the word being said lit); then each line as it is said; the question under the last. */
function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  const hook = hookAlpha(t);
  if (hook > 0) {
    let now = hookWord(t);
    LINES.slice(0, HOOK_LINES).forEach((l, i) => {
      drawLine(ctx, { words: l.words, now, y: TEXT.hook.y + i * TEXT.hook.gap, size: TEXT.hook.size, unsaid: 1, alpha: hook, ink: PAPER_ON_DARK });
      now -= l.words.length;
    });
  }
  const c = captionAt(t);
  const fade = u >= HOOK_FROM ? 1 - hook : 1;
  if (c && fade > 0) drawLine(ctx, { words: c.line.words, now: c.word, y: TEXT.line.y, size: TEXT.line.size, unsaid: DIM, alpha: fade, ink: PAPER_ON_DARK });
  const q = questionAt(t);
  if (q > 0) drawTextLine(ctx, TEXT.question.text, VIDEO.width / 2, TEXT.question.y, TEXT.question.size, 700, q, { fill: HOT, halo: PAPER_ON_DARK.halo });
}

function drawFrame(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const boil = boilAt(t);
  const scene = sceneAt(t);
  if (scene === 'hook') drawStandoff(ctx, cast.grounds, t, boil);
  else if (scene === 'book') drawBook(ctx, cast.book, t);
  else if (scene === 'fight') drawFight(ctx, cast.grounds, t, boil);
  else if (scene === 'secret') drawLock(ctx, cast.lock, t, boil);
  else if (scene === 'wary') drawWary(ctx, cast.grounds, t, boil);
  else drawCheat(ctx, cast.grounds, t, boil);
  drawWords(ctx, t);
  drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, CREDIT.alpha, PAPER_ON_DARK);
}

/** ?short=mongoose&kit: each animal in each pose, side by side. */
function drawKit(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const b = boilAt(t);
  const d = makeDraw(ctx, 100 + b, b, 0);
  ctx.drawImage(cast.grounds.day, 0, 0);
  const at = (x: number, y: number, s: number, paint: () => void): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, Math.abs(s));
    paint();
    ctx.restore();
  };
  [CROUCH, DODGE, LUNGE, WARY, RUN, posed(CROUCH, { lid: 1 })].forEach((p, i) => at(250 + (i % 2) * 520, 420 + Math.floor(i / 2) * 360, -0.8, () => drawMongoose(d, p, 5)));
  [REARED, STRIKE, LOW].forEach((p, i) => at(170 + i * 360, 1820, 0.62, () => drawCobra(d, p)));
}

export function createMongoose(ctx: CanvasRenderingContext2D): Short {
  const { width: w, height: h } = VIDEO;
  const cast: Cast = {
    grounds: { day: paintGround(w, h, 900, 'day', 7), cool: paintGround(w, h, 900, 'cool', 7), gold: paintGround(w, h, 900, 'gold', 7) },
    book: bakeBook(w, h),
    lock: bakeLock(w, h),
  };
  const kit = new URLSearchParams(location.search).has('kit');
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    if (kit) drawKit(ctx, cast, t);
    else drawFrame(ctx, cast, t);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderMongooseAudio };
}
