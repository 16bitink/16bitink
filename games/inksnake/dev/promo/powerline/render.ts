import { SNAKE_W } from '../../../src/art/types';
import { makeCanvas } from '../../../src/art/pen';
import { drawTextLine, PAPER_ON_DARK, type TextInk } from '../captions';
import { type Short, VIDEO } from '../short';
import { bakeSprite, bakeStrip, boilAt, type Pt, type Sprite } from '../sprites';
import type { Strips } from '../cobra/lay';
import { BURM_HEAD } from '../deer/burmeseHead';
import { renderPowerlineAudio } from './audio';
import { drawBird, type BirdPlace } from './bird';
import { drawArc, drawPulses, drawRun, drawSmoke, drawSparks } from './fx';
import { BIRD_K, HEAD_S, pathAt, PERCH, POLE, WIRE_A, WIRE_B, WIRE_C, wireY } from './geometry';
import { drawHouses, drawLine, drawTreeSnake, GUAM_LINE, paintGuam } from './guam';
import { BG_MARGIN, drawBrackets, drawInsulator, drawPole, drawWire, paintBackground, paintPoleTexture, poleShape } from './pole';
import { ROCK_HEAD_LEFT, ROCK_HEAD_RIGHT } from './rockArt';
import { ROCK_HEAD } from './rockHead';
import { drawBehind, drawElbows, drawFront, piecesAt, spineFrom } from './snake';
import {
  arcAt, birdAt, type BirdState, type Cam, camAt, captionAt, countAt, counterShown, CREDIT, fallAt, fallSpeedAt, flashAt, headLiftAt, headS, HOOK_FROM, HOOK_LINES, hookAlpha, hookWord, houseLight, LINES,
  LOOP_S, oneWireAt, poleGlowAt, pulsesAt, replayWireAt, runAt, sceneAt, silhouetteAt, snakeShown, sparkClock, TEXT, tongueAt, treeSnakesIn, wrap, yearsShown,
} from './story';
import type { Word } from './words';

/** Draws "A python climbs a power pole… for ONE tiny bird!" (story.ts has the beats). */

const MAX_W = 980;
/** A bright electric yellow for the word being said. */
const HOT = '#ffd23f';
const DIM = 0.55;
/** The light the arc throws on the python's silhouette: from up and to the right (toward the wire), and the rim's depth, px. */
const RIM = { dx: -9, dy: 9, colour: 'rgb(120,186,255)', grey: 'rgba(84,82,98,0.94)' } as const;

interface Cast {
  readonly strips: Strips;
  readonly head: Sprite;
  readonly bg: HTMLCanvasElement;
  readonly pole: HTMLCanvasElement;
  readonly guam: HTMLCanvasElement;
  readonly layer: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
  readonly rim: { readonly canvas: HTMLCanvasElement; readonly ctx: CanvasRenderingContext2D };
}

function applyCam(ctx: CanvasRenderingContext2D, cam: Cam): void {
  ctx.translate(VIDEO.width / 2, VIDEO.height / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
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
    const ink = i === s.now ? { fill: HOT, halo: s.ink.halo } : s.ink;
    drawTextLine(ctx, w.text, x + (widths[i]! * k) / 2, s.y, s.size * k, 700, s.alpha * (i <= s.now ? 1 : s.unsaid), ink);
    x += (widths[i]! + space) * k;
  });
}

function drawWords(ctx: CanvasRenderingContext2D, t: number): void {
  const u = wrap(t);
  const hook = hookAlpha(t);
  if (hook > 0) {
    let now = hookWord(t);
    LINES.slice(0, HOOK_LINES).forEach((l, i) => {
      drawLineOfWords(ctx, { words: l.words, now, y: TEXT.hook.y + i * TEXT.hook.gap, size: TEXT.hook.size, unsaid: 1, alpha: hook, ink: PAPER_ON_DARK });
      now -= l.words.length;
    });
  }
  const c = captionAt(t);
  const fade = u >= HOOK_FROM ? 1 - hook : 1;
  if (c && fade > 0) drawLineOfWords(ctx, { words: c.line.words, now: c.word, y: TEXT.line.y, size: TEXT.line.size, unsaid: DIM, alpha: fade, ink: PAPER_ON_DARK });
}

const perch = (): BirdPlace => ({ x: PERCH.x, y: PERCH.y, k: BIRD_K, face: -1, wireR: WIRE_A.r / BIRD_K });

/** The snout's point for a head whose neck joins at arc length s (as drawHeadOn places it, no lift). */
function snoutAt(s: number): Pt {
  const a = pathAt(s);
  const b = pathAt(s + 12);
  const len = Math.hypot(a.x - b.x, a.y - b.y) || 1;
  const k = 96 / SNAKE_W;
  return { x: a.x + ((a.x - b.x) / len) * 50 * k, y: a.y + ((a.y - b.y) / len) * 50 * k };
}

function drawSnake(ctx: CanvasRenderingContext2D, cast: Cast, boil: number, t: number, part: 'behind' | 'front' | 'all'): void {
  const pieces = piecesAt(headS(t));
  if (part !== 'front') drawBehind(ctx, cast.strips, boil, pieces);
  if (part !== 'behind') drawElbows(ctx, cast.strips, boil, pieces);
  if (part !== 'behind') drawFront(ctx, cast.strips, boil, pieces, { head: cast.head, tongue: tongueAt(t), lift: headLiftAt(t) });
}

/** Paints into the offscreen layer through the camera (cleared first) and hands it back. */
function toLayer(cast: Cast, cam: Cam, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const l = cast.layer.ctx;
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.clearRect(0, 0, VIDEO.width, VIDEO.height);
  l.save();
  applyCam(l, cam);
  paint(l);
  l.restore();
  return cast.layer.canvas;
}

/** A layer dropped `fall` screen px, smeared up along its fall by a frame's travel (the motion blur). */
function dropBlurred(ctx: CanvasRenderingContext2D, layer: HTMLCanvasElement, fall: number, speed: number, alpha = 1, filter = 'none'): void {
  if (fall >= VIDEO.height * 1.4) return;
  const trail = speed / 30;
  const copies = trail > 6 ? 7 : 0;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = filter;
  for (let i = copies; i >= 1; i--) {
    ctx.globalAlpha = alpha * 0.3 * (1 - i / (copies + 1));
    ctx.drawImage(layer, 0, fall - trail * (i / copies));
  }
  ctx.globalAlpha = alpha * (copies > 0 ? 0.8 : 1);
  ctx.drawImage(layer, 0, fall);
  ctx.restore();
}

/** After the touch: the python in its own colours (under the flash), part by part, dropping with a blur. */
function drawFalling(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, part: 'behind' | 'front', cam: Cam): void {
  const layer = toLayer(cast, cam, (l) => drawSnake(l, cast, boil, t, part));
  dropBlurred(ctx, layer, fallAt(t), fallSpeedAt(t));
}

/** While the flash is white: the python as a dark-grey shape, its edges toward the arc rim-lit. */
function drawSilhouette(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number, cam: Cam): void {
  const show = silhouetteAt(t);
  if (show <= 0) return;
  const layer = toLayer(cast, cam, (l) => drawSnake(l, cast, boil, t, 'all'));
  const r = cast.rim.ctx;
  r.setTransform(1, 0, 0, 1, 0, 0);
  r.globalCompositeOperation = 'source-over';
  r.clearRect(0, 0, VIDEO.width, VIDEO.height);
  r.drawImage(layer, 0, 0);
  r.globalCompositeOperation = 'source-atop';
  r.fillStyle = RIM.colour;
  r.fillRect(0, 0, VIDEO.width, VIDEO.height);
  // Keep only the edge facing the light: cut away the shape moved away from it.
  r.globalCompositeOperation = 'destination-out';
  r.drawImage(layer, RIM.dx, RIM.dy);
  r.globalCompositeOperation = 'source-over';
  const l = cast.layer.ctx;
  l.save();
  l.setTransform(1, 0, 0, 1, 0, 0);
  l.globalCompositeOperation = 'source-atop';
  l.fillStyle = RIM.grey;
  l.fillRect(0, 0, VIDEO.width, VIDEO.height);
  l.restore();
  const fall = fallAt(t);
  const speed = fallSpeedAt(t);
  dropBlurred(ctx, layer, fall, speed, show);
  dropBlurred(ctx, cast.rim.canvas, fall, speed, show, 'blur(7px)');
  dropBlurred(ctx, cast.rim.canvas, fall, speed, show);
}

/** The pole scene through the camera. */
function drawWorld(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const scene = sceneAt(t);
  const cam = camAt(t);
  const touched = falling(t);
  ctx.save();
  applyCam(ctx, cam);
  ctx.drawImage(cast.bg, -BG_MARGIN, -BG_MARGIN);
  drawWire(ctx, WIRE_C);
  drawWire(ctx, WIRE_B);
  const snake = snakeShown(t);
  const part = (which: 'behind' | 'front'): void =>
    touched ? drawFalling(ctx, cast, t, boil, which, cam) : drawSnake(ctx, cast, boil, t, which);
  if (snake) part('behind');
  drawPole(ctx, cast.pole, scene === 'replay' ? poleGlowAt(t) : 0);
  drawBrackets(ctx);
  drawInsulator(ctx);
  const wireGlow = scene === 'wire' ? oneWireAt(t) : 0;
  drawWire(ctx, WIRE_A, -200, 1300, wireGlow);
  if (scene === 'wire') drawPulses(ctx, pulsesAt(t), (x) => wireY(WIRE_A, x), 1);
  if (snake) part('front');
  if (!touched) drawBird(ctx, perch(), birdAt(t));
  ctx.restore();
}

/** From the touch on, the python lets go and drops. */
const falling = (t: number): boolean => sceneAt(t) === 'zap' && sparkClock(t) >= 0;

/** The zap after the touch: the arc, sparks and smoke at the wire, the white flash with the python a grey shape against it, the bird flying up. */
function drawZap(ctx: CanvasRenderingContext2D, cast: Cast, t: number, boil: number): void {
  const cam = camAt(t);
  const tau = sparkClock(t);
  const p = snoutAt(HEAD_S.zap);
  const at = { x: p.x, y: wireY(WIRE_A, p.x) };
  const inWorld = (paint: () => void): void => {
    ctx.save();
    applyCam(ctx, cam);
    paint();
    ctx.restore();
  };
  inWorld(() => {
    drawArc(ctx, at, arcAt(t), boil + Math.floor(wrap(t) * 30));
    drawSmoke(ctx, at, tau);
    drawSparks(ctx, at, tau);
  });
  const flash = flashAt(t);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(245,250,255,${Math.min(1, 1.1 * flash)})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  drawSilhouette(ctx, cast, t, boil, cam);
  inWorld(() => {
    drawBird(ctx, perch(), birdAt(t));
    drawArc(ctx, at, arcAt(t) * 0.6, boil + 7);
  });
}

/** The replay: the scene in a cool memory wash, then the glow from the wire, through the head and body, into the pole. */
function drawReplay(ctx: CanvasRenderingContext2D, t: number): void {
  const cam = camAt(t);
  ctx.save();
  ctx.globalCompositeOperation = 'saturation';
  ctx.fillStyle = 'rgba(128,128,128,0.6)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = 'rgba(70,100,150,0.22)';
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  const v = ctx.createRadialGradient(540, 900, 380, 540, 960, 1150);
  v.addColorStop(0, 'rgba(10,16,30,0)');
  v.addColorStop(1, 'rgba(10,16,30,0.55)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.restore();
  ctx.save();
  applyCam(ctx, cam);
  drawWire(ctx, WIRE_A, -200, 1300, replayWireAt(t) * 0.8);
  const snout = snoutAt(HEAD_S.zap);
  const touch = { x: snout.x, y: wireY(WIRE_A, snout.x) };
  const body = spineFrom(HEAD_S.zap, 1200);
  // Down the neck and along the top coil's front until it crosses the pole's middle: there it runs into the pole.
  const into = body.findIndex((p, i) => i > 10 && p.y > 960 && p.x <= POLE.x);
  const run = [touch, snout, ...body.slice(0, into > 0 ? into + 1 : body.length)];
  drawRun(ctx, run, runAt(t), 54);
  ctx.restore();
}

/**
 * The brown tree snakes draped over the lines, head first: [x, drop below the
 * wire's top (negative = raised above it), sways with the breeze 0 .. 1].
 * Each lies over its wire in places, with loose loops and the tail hanging.
 */
const TREE_W = { a: 22, b: 20 } as const;
const TREE_A: readonly (readonly [number, number, number])[] = [
  [130, -72, 0], [158, -48, 0], [186, -14, 0], [220, 0, 0], [262, 0, 0], [300, 0, 0], [326, 38, 0.3], [340, 108, 0.8], [368, 148, 1], [404, 136, 0.8],
  [420, 80, 0.3], [428, 28, 0.1], [446, 0, 0], [476, 0, 0], [500, 30, 0.3], [512, 100, 0.7], [514, 178, 1], [508, 236, 1],
];
const TREE_B: readonly (readonly [number, number, number])[] = [
  [905, -96, 0], [888, -60, 0], [866, -18, 0], [836, 0, 0], [800, 0, 0], [770, 0, 0], [746, 34, 0.3], [732, 100, 0.8], [706, 132, 1], [676, 116, 0.8],
  [662, 60, 0.3], [652, 12, 0.1], [630, 0, 0], [606, 30, 0.3], [596, 100, 0.7], [598, 170, 1],
];
function drape(knots: typeof TREE_A, wire: number, u: number): Pt[] {
  const top = (x: number): number => GUAM_LINE(x, wire) - 9;
  return knots.map(([x, drop, sway]) => {
    const sx = x + sway * 12 * Math.sin(u * 1.5);
    return { x: sx, y: top(sx) + drop };
  });
}

function drawGuamShot(ctx: CanvasRenderingContext2D, cast: Cast, t: number): void {
  ctx.drawImage(cast.guam, 0, 0);
  drawHouses(ctx, (x) => houseLight(t, x));
  drawLine(ctx);
  const inn = treeSnakesIn(t);
  const u = wrap(t);
  drawTreeSnake(ctx, drape(TREE_A, 0, u), TREE_W.a, inn);
  drawTreeSnake(ctx, drape(TREE_B, 1, u + 1.3), TREE_W.b, inn);
  const shown = counterShown(t);
  if (shown > 0) drawTextLine(ctx, `${countAt(t).toLocaleString('en-US')}+`, 540, 690, 190, 700, shown, { fill: HOT, halo: '#1a1430' });
  const years = yearsShown(t);
  if (years > 0) drawTextLine(ctx, '20 years', 540, 800, 92, 700, years, PAPER_ON_DARK);
  drawTextLine(ctx, 'Guam', 470, 990, 64, 700, 0.9 * Math.min(1, (u - 14.4) / 0.3), PAPER_ON_DARK);
}

/** ?short=powerline&kit: the rock python's head (shut, gaping) beside the deer short's Burmese, a coil sample, the bird in each pose. */
function drawKit(ctx: CanvasRenderingContext2D, cast: Cast, burm: Sprite, t: number): void {
  const b = boilAt(t);
  ctx.drawImage(cast.bg, -BG_MARGIN, -BG_MARGIN);
  const head = (sprite: Sprite, x: number, y: number): void => {
    const s = 3.4;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.drawImage(sprite.frames[b % sprite.frames.length]!, -sprite.frame / 2, -sprite.frame / 2, sprite.frame, sprite.frame);
    ctx.restore();
  };
  head(cast.head, 300, 260);
  head(burm, 760, 260);
  drawTextLine(ctx, 'rock python', 300, 420, 50, 700, 1, PAPER_ON_DARK);
  drawTextLine(ctx, 'Burmese (deer/)', 760, 420, 50, 700, 1, PAPER_ON_DARK);
  const calm: BirdState = { tilt: 0, fluff: 0, bill: 0, lid: 0, eye: 0, wings: 0, flap: 0, lift: 0 };
  const big = (x: number, y: number, s: BirdState): void => {
    drawWire(ctx, { y0: y + 6 - 0.00004 * (x - POLE.x) ** 2, slope: 0, r: 6 }, x - 240, x + 240);
    drawBird(ctx, { x, y, k: 3, face: -1, wireR: 6 / 3 }, s);
  };
  big(300, 820, calm);
  big(780, 820, { ...calm, lid: 0.45, eye: 1, tilt: -0.06 });
  big(300, 1300, { ...calm, wings: 1, flap: 1, lift: 60, bill: 0.6 });
  big(780, 1300, { ...calm, fluff: 1, tilt: 0.28, bill: 1 });
}

export async function createPowerline(ctx: CanvasRenderingContext2D): Promise<Short> {
  const cast: Cast = {
    strips: { right: bakeStrip(ROCK_HEAD_RIGHT, 16, 43), left: bakeStrip(ROCK_HEAD_LEFT, 16, 43) },
    head: bakeSprite(ROCK_HEAD, 'shut', 12, 650),
    bg: paintBackground(175),
    pole: paintPoleTexture(176),
    guam: paintGuam(),
    layer: makeCanvas(VIDEO.width, VIDEO.height),
    rim: makeCanvas(VIDEO.width, VIDEO.height),
  };
  const kit = new URLSearchParams(location.search).has('kit');
  const burm = kit ? bakeSprite(BURM_HEAD, 'shut', 12, 630) : cast.head;
  const draw = (seconds: number): void => {
    const t = wrap(seconds);
    const boil = boilAt(t);
    const scene = sceneAt(t);
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
    if (kit) drawKit(ctx, cast, burm, t);
    else {
      if (scene === 'guam') drawGuamShot(ctx, cast, t);
      else {
        drawWorld(ctx, cast, t, boil);
        if (scene === 'zap' && sparkClock(t) >= 0) drawZap(ctx, cast, t, boil);
        if (scene === 'replay') drawReplay(ctx, t);
      }
      drawWords(ctx, t);
      drawTextLine(ctx, CREDIT.text, CREDIT.x, CREDIT.y, CREDIT.size, 700, CREDIT.alpha, PAPER_ON_DARK);
    }
    ctx.restore();
  };
  return { loopSeconds: LOOP_S, draw, audio: renderPowerlineAudio };
}
