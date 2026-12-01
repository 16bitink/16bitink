import { pt } from '../../../src/art/kit';
import { drawTextLine, PAPER_ON_DARK, type TextInk } from '../captions';
import { type Short, VIDEO } from '../short';
import { boilAt } from '../sprites';
import { renderTimonAudio } from './audio';
import { loadArt } from './art';
import { bakeMeerkat, drawMeerkat } from './meerkat';
import { paintGround } from './savanna';
import { type Cast, drawShot } from './shots';
import { captionAt, CREDIT, HOOK_FROM, HOOK_LINES, hookAlpha, hookWord, LINES, LOOP_S, TEXT, wrap } from './story';
import { drawHog, LYING, STANDING, TICKS } from './paintedHog';
import { drawMon, type MonKey } from './paintedMongoose';
import type { Word } from './words';

/** Draws "Timon's Cousins Really Clean Warthogs" (story.ts has the beats). */

const MAX_W = 980;
/** Warm sunset orange for the word being said. */
const HOT = '#ffb34d';
const DIM = 0.55;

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

/** The hook's two lines in full from frame 1 (the word being said lit); then each line as it is said. */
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
}

/** ?short=timon&kit: the warthog walking, dropping, flopping and lying, and each mongoose pose, side by side. */
function drawKit(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const b = boilAt(t);
  ctx.drawImage(cast.day, 0, 0);
  const at = (x: number, y: number, s: number, paint: () => void): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, Math.abs(s));
    paint();
    ctx.restore();
  };
  const gait = t * 6;
  at(290, 520, 0.5, () => drawHog(ctx, cast.art, { ...STANDING, stride: 1, gait, tail: 1 }));
  at(790, 520, 0.5, () => drawHog(ctx, cast.art, { ...STANDING, drop: 0.6 }));
  at(290, 900, 0.5, () => drawHog(ctx, cast.art, { ...STANDING, drop: 1, lie: 0.5 }));
  at(790, 900, -0.5, () => drawHog(ctx, cast.art, { ...LYING, breath: Math.sin(t * 2.2), ear: Math.max(0, Math.sin(t * 3)) }, TICKS.map(() => 1)));
  const keys: readonly MonKey[] = ['mon-trot', 'mon-stand', 'mon-pick', 'mon-chew', 'mon-chew-open', 'mon-look'];
  keys.forEach((key, i) => drawMon(ctx, cast.art, { key, feet: pt(190 + (i % 3) * 350, 1260 + Math.floor(i / 3) * 230), s: 0.4, rot: 0 }));
  drawMeerkat(ctx, cast.meerkat, b, 960, 1890, 1.1, true);
}

export async function createTimon(ctx: CanvasRenderingContext2D): Promise<Short> {
  const { width: w, height: h } = VIDEO;
  const art = await loadArt();
  const cast: Cast = {
    art,
    day: paintGround(w, h, 760, 'day', 9),
    gold: paintGround(w, h, 760, 'gold', 9),
    far: paintGround(w, h, 1180, 'gold', 21),
    meerkat: bakeMeerkat(),
  };
  const kit = new URLSearchParams(location.search).has('kit');
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    if (kit) drawKit(ctx, cast, t);
    else {
      drawShot(ctx, cast, t, boilAt(t));
      drawWords(ctx, t);
      drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, CREDIT.alpha, PAPER_ON_DARK);
    }
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderTimonAudio };
}
