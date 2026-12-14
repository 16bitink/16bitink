import { rgba } from '../../../src/art/wash';
import { drawTextLine, PAPER_ON_DARK, type TextInk } from '../captions';
import { creditAt } from '../credit';
import { type Short, VIDEO } from '../short';
import { bakeSprite, bakeStrip, boilAt, type Pt } from '../sprites';
import { type Art, HAND_BALL, loadArt } from './art';
import { renderGolfBallsAudio } from './audio';
import { CARPET_HEAD_LEFT, CARPET_HEAD_RIGHT } from './carpetArt';
import { CARPET_HEAD } from './carpetHead';
import { BALL_R, BALLS, BODY, BOX, LIE, LIE_LUMPS, LIE_REST, lumpAt, slideSpine, STEP, widthAt, widthsOf } from './geometry';
import { drawPython, type PythonArt } from './snake';
import { type Baked, drawBall, drawBaked, drawSparkle, drawTowel, paintClinic, paintCoop, paintFence, paintOutdoor, paintTable } from './scenery';
import {
  ballsIn, type Cam, camAt, captionAt, daylightAt, gapeAt, glintAt, handAt, headLiftAt, henAt, HOOK_FROM, HOOK_LINES, hookAlpha, KEY_WORDS, LINES, lieLumps, LOOP_S,
  lumpBob, moodAt, nestBeat, placeTagAt, questionAt, sceneAt, slideLumps, slideS, sparkleAt, TEXT, tongueAt, wrap,
} from './story';
import { type Word, WORDS } from './words';

/** Draws "FOUR golf balls… inside ONE python!" (story.ts has the beats). */

const MAX_W = 980;
/** A warm golf-ball yellow for the word being said. */
const HOT = '#ffd23f';
const CREDIT = { text: 'InkSnake · 16bit.ink', y: 1292, size: 46 } as const;
const COUPLE = { scale: 1.55, top: 590 } as const;
const FENCE_TOP = 1440;
const VET = { scale: 1.5, top: 710 } as const;
const TABLE_TOP = 1600;
/** Where the bandage sits on the recovered python (px behind the join), over where the balls were. */
const BANDAGE_D = 200;

interface Cast {
  readonly python: PythonArt;
  readonly art: Art;
  readonly coop: Baked;
  readonly outdoor: HTMLCanvasElement;
  readonly fence: HTMLCanvasElement;
  readonly clinic: HTMLCanvasElement;
  readonly table: HTMLCanvasElement;
  readonly bench: HTMLCanvasElement;
}

function applyCam(ctx: CanvasRenderingContext2D, cam: Cam): void {
  ctx.translate(VIDEO.width / 2, VIDEO.height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
}

const toScreen = (cam: Cam, p: Pt): Pt => ({ x: (p.x - cam.x) * cam.zoom + VIDEO.width / 2, y: (p.y - cam.y) * cam.zoom + VIDEO.height / 2 });

// ---------------------------------------------------------------- words

interface Spoken {
  readonly words: readonly Word[];
  /** Index in WORDS of the line's first word (key words are yellow). */
  readonly first: number;
  readonly y: number;
  readonly size: number;
  readonly alpha: number;
  readonly ink: TextInk;
}

function drawLineOfWords(ctx: CanvasRenderingContext2D, s: Spoken): void {
  ctx.save();
  ctx.font = `700 ${s.size}px Caveat`;
  const space = ctx.measureText(' ').width;
  const widths = s.words.map((w) => ctx.measureText(w.text).width);
  ctx.restore();
  const total = widths.reduce((sum, w) => sum + w, 0) + space * (s.words.length - 1);
  const k = Math.min(1, MAX_W / total);
  let x = VIDEO.width / 2 - (total * k) / 2;
  s.words.forEach((w, i) => {
    const ink = KEY_WORDS.includes(s.first + i) ? { fill: HOT, halo: s.ink.halo } : s.ink;
    drawTextLine(ctx, w.text, x + (widths[i]! * k) / 2, s.y, s.size * k, 700, s.alpha, ink);
    x += (widths[i]! + space) * k;
  });
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  const hook = hookAlpha(t);
  if (hook > 0) {
    LINES.slice(0, HOOK_LINES).forEach((l, i) => {
      drawLineOfWords(ctx, { words: l.words, first: WORDS.indexOf(l.words[0]!), y: TEXT.hook.y + i * TEXT.hook.gap, size: TEXT.hook.size, alpha: hook, ink: PAPER_ON_DARK });
    });
  }
  const c = captionAt(t);
  const fade = u >= HOOK_FROM ? 1 - hook : 1;
  if (c && fade > 0) drawLineOfWords(ctx, { words: c.line.words, first: WORDS.indexOf(c.line.words[0]!), y: TEXT.line.y, size: TEXT.line.size, alpha: fade, ink: PAPER_ON_DARK });
}

// ---------------------------------------------------------------- the python

function lyingPython(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const lumps = lieLumps(t);
  const bobs = LIE_LUMPS.map((_, i) => lumpBob(i, t));
  const spine = sceneAt(t) === 'recover' ? LIE_REST : LIE;
  const widths = spine.map((_, i) => {
    const d = i * STEP;
    const swell = lumps.reduce((m, at, k) => Math.max(m, lumpAt(d, at, BALL_R * (1 + 0.12 * bobs[k]!), BODY.base)), 0);
    return widthAt(d, []) + swell;
  });
  drawPython(ctx, cast.python, boil, {
    spine, widths, lumps, gape: false, tongue: tongueAt(t), lift: headLiftAt(t),
    bandage: sceneAt(t) === 'recover' ? BANDAGE_D : undefined,
  });
}

function slidingPython(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const s = slideS(t);
  if (Number.isNaN(s)) return;
  const spine = slideSpine(s);
  const lumps = slideLumps(t);
  drawPython(ctx, cast.python, boil, { spine, widths: widthsOf(spine, lumps), lumps, gape: gapeAt(t), tongue: tongueAt(t), lift: 0.02 });
}

// ---------------------------------------------------------------- the nest

const boxSize = (img: HTMLImageElement): { w: number; h: number; x: number; y: number } => {
  const w = img.width * BOX.scale;
  const h = img.height * BOX.scale;
  return { w, h, x: BOX.x - w / 2, y: BOX.bottom - h };
};

/** The box's front plank again, over whatever sits in the straw. */
function drawLip(ctx: CanvasRenderingContext2D, img: HTMLImageElement): void {
  const b = boxSize(img);
  const fromImg = (BOX.lipTop - b.y) / BOX.scale;
  ctx.drawImage(img, 0, fromImg, img.width, img.height - fromImg, b.x, BOX.lipTop, b.w, b.h - (BOX.lipTop - b.y));
}

function drawImageAt(ctx: CanvasRenderingContext2D, img: HTMLImageElement, cx: number, bottom: number, scale: number, alpha = 1): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(img, cx - (img.width * scale) / 2, bottom - img.height * scale, img.width * scale, img.height * scale);
  ctx.restore();
}

function drawNest(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const cam = camAt(t);
  const beat = nestBeat(t);
  const box = cast.art.nestbox;
  ctx.save();
  applyCam(ctx, cam);
  drawBaked(ctx, cast.coop);
  // The box's soft shadow on the floor, then the box.
  const b = boxSize(box);
  ctx.fillStyle = rgba('#2a1a08', 0.35);
  ctx.beginPath();
  ctx.ellipse(BOX.x + 20, BOX.bottom - 4, b.w * 0.56, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(box, b.x, b.y, b.w, b.h);
  const shown = ballsIn(t);
  const glint = glintAt(t);
  const warm = beat === 'eggs' ? 1 : 0;
  BALLS.forEach((p, i) => {
    if (shown[i]) drawBall(ctx, p.x, p.y, BALL_R, glint * (i % 2 === 0 ? 1 : 0.8), warm);
  });
  const hen = henAt(t);
  if (hen.pose === 'sit') drawImageAt(ctx, cast.art['hen-sit'], 690, BOX.lipTop + 40 - 8 * hen.bob, 0.6);
  drawLip(ctx, box);
  if (hen.pose === 'walk') drawImageAt(ctx, cast.art['hen-walk'], hen.x, 1192 - 8 * hen.bob, 0.74);
  if (hen.pose === 'look') drawImageAt(ctx, cast.art['hen-look'], hen.x, 1192, 0.74);
  const hand = handAt(t);
  if (hand.alpha > 0) {
    const k = BALL_R / HAND_BALL.r;
    const target = BALLS[hand.slot]!;
    const img = hand.ball >= 0 ? cast.art.hand : cast.art['hand-empty'];
    ctx.save();
    ctx.globalAlpha = hand.alpha;
    ctx.drawImage(img, target.x - HAND_BALL.x * k, target.y - hand.lift - HAND_BALL.y * k, img.width * k, img.height * k);
    ctx.restore();
  }
  slidingPython(ctx, cast, t, boil);
  ctx.restore();
}

// ---------------------------------------------------------------- the other shots

function drawLying(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const cam = camAt(t);
  const scene = sceneAt(t);
  ctx.save();
  if (scene === 'recover') {
    ctx.drawImage(cast.clinic, 0, 0);
    ctx.drawImage(cast.bench, 0, 0);
  }
  applyCam(ctx, cam);
  if (scene === 'recover') drawTowel(ctx, 240, 1282, 760, 280);
  else drawBaked(ctx, cast.coop);
  if (scene === 'digest') {
    // The day crossing the straw: a warm patch of light sliding past, the lumps going nowhere.
    const x = -200 + 900 * daylightAt(t);
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    const g = ctx.createRadialGradient(x, 1260, 20, x, 1260, 300);
    g.addColorStop(0, rgba('#fff4c8', 0.75));
    g.addColorStop(1, rgba('#fff4c8', 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - 300, 960, 600, 600);
    ctx.restore();
  }
  lyingPython(ctx, cast, t, boil);
  ctx.restore();
}

function drawCouple(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const u = wrap(t);
  ctx.drawImage(cast.outdoor, 0, 0);
  const k = COUPLE.scale * (1 + 0.025 * Math.min(1, Math.max(0, (u - 3.08) / 0.9)));
  const img = cast.art.couple;
  ctx.drawImage(img, 540 - (img.width * k) / 2, COUPLE.top, img.width * k, img.height * k);
  ctx.drawImage(cast.fence, 0, 0);
  const tag = placeTagAt(t);
  if (tag > 0) drawTextLine(ctx, 'New South Wales, Australia', 540, TEXT.tag.y, TEXT.tag.size, 700, tag, PAPER_ON_DARK);
}

function drawVet(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  const u = wrap(t);
  ctx.drawImage(cast.clinic, 0, 0);
  const img = cast.art.vet;
  const k = VET.scale * (1 + 0.02 * Math.min(1, Math.max(0, (u - 14.47) / 0.95)));
  const x0 = 540 - (img.width * k) / 2;
  ctx.drawImage(img, x0, VET.top, img.width * k, img.height * k);
  ctx.drawImage(cast.table, 0, 0);
  const s = sparkleAt(t);
  // A glint off each ball in the dish (their places in vet.png, scaled).
  [[200, 600], [240, 606], [282, 604], [322, 592]].forEach(([x, y], i) => {
    const tw = 0.6 + 0.4 * Math.sin(u * 9 + i * 1.7);
    drawSparkle(ctx, x0 + x! * k - 8, VET.top + y! * k - 14, 34 * s * tw, s);
  });
}

function drawRecoverSparkles(ctx: CanvasRenderingContext2D, t: number): void {
  const s = sparkleAt(t);
  if (s <= 0) return;
  const u = wrap(t);
  const cam = camAt(t);
  const spots: readonly Pt[] = [{ x: 470, y: 1120 }, { x: 330, y: 1160 }, { x: 120, y: 1170 }, { x: 520, y: 1230 }, { x: 250, y: 1400 }, { x: 40, y: 1390 }];
  spots.forEach((p, i) => {
    const q = toScreen(cam, p);
    const tw = 0.55 + 0.45 * Math.sin(u * 8 + i * 2.1);
    drawSparkle(ctx, q.x, q.y, 46 * tw, s);
  });
}

/** Where the "?" floats: in the straw above the lumps (world px). */
const QUESTION_AT: Pt = { x: 300, y: 1160 };

function drawQuestion(ctx: CanvasRenderingContext2D, t: number): void {
  const q = questionAt(t);
  if (q <= 0) return;
  const p = toScreen(camAt(t), QUESTION_AT);
  drawTextLine(ctx, '?', p.x, p.y + 30 * (1 - q), 210 * (0.7 + 0.3 * q), 700, q, { fill: '#ffd23f', halo: '#1a1430' });
}

function drawMood(ctx: CanvasRenderingContext2D, t: number): void {
  const m = moodAt(t);
  if (m.alpha <= 0) return;
  ctx.save();
  ctx.fillStyle = rgba(m.colour, m.alpha);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  // A soft vignette to match.
  const g = ctx.createRadialGradient(540, 960, 400, 540, 960, 1200);
  g.addColorStop(0, rgba('#000000', 0));
  g.addColorStop(1, rgba('#000000', m.alpha * 0.9));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** ?kit: the head's two poses big, for checking the drawing. */
function drawKit(ctx: CanvasRenderingContext2D, cast: Cast): void {
  ctx.fillStyle = '#b48c42';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  for (const [sprite, y] of [[cast.python.shut, 500], [cast.python.gape, 1200]] as const) {
    const spine = Array.from({ length: 80 }, (_, i) => ({ x: 420 - i * 6, y }));
    drawPython(ctx, { ...cast.python, shut: sprite, gape: sprite }, 0, { spine, widths: spine.map(() => 150), lumps: [], gape: false, tongue: 0, lift: 0, shadow: 0 });
  }
}

export async function createGolfBalls(ctx: CanvasRenderingContext2D): Promise<Short> {
  const art = await loadArt();
  const cast: Cast = {
    python: {
      strips: { right: bakeStrip(CARPET_HEAD_RIGHT, 9, 47), left: bakeStrip(CARPET_HEAD_LEFT, 9, 47) },
      shut: bakeSprite(CARPET_HEAD, 'shut', 9, 661),
      gape: bakeSprite(CARPET_HEAD, 'gape', 9, 661),
    },
    art,
    coop: paintCoop(),
    outdoor: paintOutdoor(),
    fence: paintFence(FENCE_TOP),
    clinic: paintClinic(),
    table: paintTable(TABLE_TOP),
    bench: paintTable(700),
  };
  const kit = new URLSearchParams(location.search).has('kit');
  const draw = (seconds: number): void => {
    if (kit) {
      drawKit(ctx, cast);
      return;
    }
    const t = wrap(seconds);
    const boil = boilAt(t);
    const scene = sceneAt(t);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    if (scene === 'couple') drawCouple(ctx, cast, t);
    else if (scene === 'vet') drawVet(ctx, cast, t);
    else if (scene === 'nest') drawNest(ctx, cast, t, boil);
    else drawLying(ctx, cast, t, boil);
    if (scene === 'recover') drawRecoverSparkles(ctx, t);
    drawMood(ctx, t);
    drawQuestion(ctx, t);
    drawWords(ctx, t);
    const credit = creditAt(t, LOOP_S);
    if (credit > 0) drawTextLine(ctx, CREDIT.text, VIDEO.width / 2, CREDIT.y, CREDIT.size, 700, credit, PAPER_ON_DARK);
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderGolfBallsAudio };
}

