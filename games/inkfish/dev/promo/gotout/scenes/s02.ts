import { drawPhone } from '../../kayak/phone';
import { drawFill, drawGrade } from '../../kayak/scene';
import { BURST_S, GOOD_AT, LAND_AT, NARROW_AT, SHUT_S, SPAT_AT, TOO_AT, type View } from '../../kayak/story';
import { drawBonk, drawStopwatch } from '../../kayak/effects';
import { makeCanvas } from '../../../../src/art/pen';
import { big, pop } from '../../orcapod/ui';
import { clamp01, curveAt, type Key, lerp, ramp, window01 } from '../../short';
import { makeSprite, type Sprite } from '../../sprites';
import { drawSwimmer } from '../../swimmer';
import { drawStrait, wide } from '../art/kayakWorld';
import { drawFist, drawSpan, drawTape, drawThroatWall, drawTooBig, label, RING } from '../art/throatRing';
import { drawBeachBall, drawFunnel, drawRuler, THROAT_MOUTH } from '../art/throatGags';
import { drawFromBelow } from '../art/whaleBelow';
import type { DrawScene, SceneClock, SceneSound } from '../contract';

/**
 * Level 1, the mouth: the Strait of Magellan, a yellow packraft, a humpback
 * coming up right under it; the gulp in slow motion; spat out; his dad's
 * film; then why he was never going down: the throat, a fist, 15 inches, a
 * herring that fits and a man who doesn't.
 */

const YELLOW = '#ffe55a';
const seg = (t: number, a: number, b: number, from: number, to: number): number => lerp(from, to, clamp01((t - a) / (b - a)));
const mixView = (a: View, b: View, u: number): View => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), zoom: lerp(a.zoom, b.zoom, u) });

/** The scene's beats, seconds into it, off the words. */
function beats(c: SceneClock) {
  return {
    feb: c.at('february'), strait: c.at('strait'), chile: c.at('chile.'), man: c.at('a man'), hump: c.at('and a humpback'), up: c.at('comes up'),
    kayak: c.at('kayak, paddle'), paddle: c.at('paddle, man'), manGone: c.at('man… all'), gone: c.at('all gone'), later: c.at('and seconds'), spit: c.at('spits'), out: c.at('out!'),
    dad: c.at('his dad'), filmed: c.at('filmed'), fine: c.at('he was fine'), never: c.at('he was never'), down: c.at('down, though'), throat: c.at("a humpback's"), fist: c.at('as wide'),
    stretch: c.at('and stretches'), fifteen: c.at('fifteen'), cm: c.at('thirty-eight'), herring: c.at('you are not'), dont: c.at("you don't"), fit: c.at('fit.'),
  } as const;
}
type Beats = ReturnType<typeof beats>;

/** Story seconds during the gulp: slow motion through the bite, shut on "all gone". */
const gulpClock = (b: Beats): readonly Key[] => [
  { t: b.kayak - 0.45, at: BURST_S - 0.02, rate: 0.8 },
  { t: b.kayak, at: 5.86, rate: 0.5 },
  { t: b.manGone + 0.2, at: 6.34, rate: 0.12 },
  { t: b.gone + 0.05, at: SHUT_S, rate: 0.5 },
  { t: b.later + 0.2, at: 7.15, rate: 0.5 },
];

let phoneScreen: ReturnType<typeof makeCanvas> | undefined;
let fish: Sprite | undefined;

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  if (c.t < b.kayak - 0.42) approach(ctx, c, b);
  else if (c.t < b.later) gulp(ctx, c, b);
  else if (c.t < b.dad - 0.1) spit(ctx, c, b);
  else if (c.t < b.fine - 0.1) film(ctx, c, b);
  else if (c.t < b.never - 0.1) fine(ctx, c, b);
  else if (c.t < b.throat - 0.1) neverDown(ctx, c, b);
  else throat(ctx, c, b);
};

/** Who's under there; the strait; him; the shape rising. */
function approach(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  if (t < b.feb - 0.1) {
    // Far below his little boat, a mouth on its way up.
    const u = t / b.feb;
    drawFromBelow(ctx, { y: lerp(580, 440, u), k: lerp(0.92, 1.12, u), gape: 0, hullY: 320, t });
    return;
  }
  if (t >= b.hump - 0.05) {
    // Up it comes, faster and faster, opening as it comes.
    const u = clamp01((t - b.hump + 0.05) / (b.kayak - 0.42 - b.hump));
    const jolt = 9 * u ** 3;
    ctx.save();
    // A touch oversize, so the shaking never shows the picture's edge.
    ctx.translate(-20 + jolt * Math.sin(t * 90), -12 + jolt * Math.cos(t * 110));
    ctx.scale(1.0225, 1.0225);
    drawFromBelow(ctx, { y: lerp(620, 275, u ** 1.7), k: lerp(0.9, 1.55, u ** 1.7), gape: ramp(u, 0.3, 0.95), hullY: 170, t });
    ctx.restore();
    return;
  }
  const near = t >= b.man - 0.05;
  const v: View = near
    ? mixView({ x: 25, y: -40, zoom: 2.5 }, { x: 5, y: -48, zoom: 2.9 }, ramp(t, b.man, b.hump))
    : mixView({ x: -230, y: -100, zoom: 1.2 }, { x: -190, y: -90, zoom: 1.34 }, ramp(t, b.feb, b.man));
  const s = near ? seg(t, b.man, b.hump, 2, 3.4) : 1 + (t - b.feb) * 0.4;
  wide(ctx, () => {
    drawStrait(ctx, s, v, t);
    drawGrade(ctx, { cold: 0.35, warm: near ? 0.35 : 0, rosy: 0, sly: 0 }, t);
  });
  if (near) return;
  const out = 1 - ramp(t, b.man - 0.35, b.man - 0.1);
  big(ctx, 'FEBRUARY 2025', 1110, 330, 96, '#ffffff', pop(t, b.feb) * out, -0.02, 1200, 1);
  big(ctx, 'STRAIT OF MAGELLAN', 1110, 450, 104, YELLOW, pop(t, b.strait) * out, -0.02, 1300, 1);
  big(ctx, 'CHILE', 1110, 566, 96, '#ffffff', pop(t, b.chile) * out, -0.02, 1200, 1);
}

function gulp(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  const s = curveAt(gulpClock(b), t).at;
  const u = ramp(t, b.kayak - 0.75, b.kayak + 0.1);
  const v = mixView(mixView({ x: 45, y: 15, zoom: 1.32 }, { x: 120, y: -270, zoom: 1.02 }, u), { x: 150, y: -330, zoom: 1.32 }, ramp(t, b.kayak, b.gone));
  const jolt = (at: number, amp: number): number => (t < at || t > at + 0.45 ? 0 : amp * (1 - (t - at) / 0.45) ** 2);
  const k = jolt(b.kayak - 0.45, 22) + jolt(b.gone + 0.05, 26);
  ctx.save();
  ctx.translate(k * Math.sin(t * 110), k * 0.7 * Math.cos(t * 140));
  wide(ctx, () => {
    drawStrait(ctx, s, v, t, { lit: 1 - u });
    drawFill(ctx, '#f4f1e8', 0.4 * window01(t, b.kayak - 0.5, b.kayak - 0.1, 0.12));
  });
  ctx.restore();
  const away = 1 - ramp(t, b.gone + 0.5, b.gone + 0.8);
  const word = (text: string, at: number, y: number, rot: number): void => {
    const p = pop(t, at);
    if (p <= 0) return;
    const struck = ramp(t, b.gone, b.gone + 0.2);
    big(ctx, text, 1640, y, 104, struck > 0.5 ? '#b9b4a8' : YELLOW, away, rot, 460, p);
    if (struck > 0) strike(ctx, 1640, y, 210 * struck, away);
  };
  word('KAYAK', b.kayak, 380, -0.05);
  word('PADDLE', b.paddle, 530, 0.03);
  word('MAN', b.manGone, 680, -0.03);
  big(ctx, 'ALL GONE', 640, 860, 150, '#ffffff', away, -0.04, 640, pop(t, b.gone + 0.25));
}

function strike(ctx: CanvasRenderingContext2D, x: number, y: number, half: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  for (const [w, colour] of [[26, '#0b0b10'], [15, '#e8322b']] as const) {
    ctx.lineWidth = w;
    ctx.strokeStyle = colour;
    ctx.beginPath();
    ctx.moveTo(x - half, y + 12);
    ctx.lineTo(x + half, y - 12);
    ctx.stroke();
  }
  ctx.restore();
}

/** Its cheeks puff, a stopwatch ticks, and out he comes. */
function spit(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  const s = t < b.spit ? seg(t, b.later, b.spit, 12.55, SPAT_AT) : SPAT_AT + (t - b.spit) * 0.95;
  const v = mixView({ x: 270, y: -205, zoom: 1.28 }, { x: 450, y: -290, zoom: 0.84 }, ramp(t, b.spit - 0.25, b.spit + 0.15));
  wide(ctx, () => {
    drawStrait(ctx, s, v, t);
    drawGrade(ctx, { cold: 0, warm: ramp(t, b.spit, b.out), rosy: 0, sly: 0 }, t);
    drawStopwatch(ctx, { x: 850, y: 640 }, 70, window01(t, b.later + 0.1, b.spit + 0.2, 0.15), Math.floor((t - b.later) / 0.22), Math.floor(t * 8) % 3);
  });
  big(ctx, 'PTOOEY!', 1500, 250, 170, YELLOW, 1 - ramp(t, b.dad - 0.4, b.dad - 0.15), 0.05, 900, pop(t, b.out - 0.1));
}

/** Dad, grinning behind his phone; the phone big, playing the gulp. */
function film(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  wide(ctx, () => {
    drawStrait(ctx, 16, mixView({ x: -330, y: -72, zoom: 2.4 }, { x: -322, y: -76, zoom: 2.7 }, ramp(t, b.dad, b.fine)), t);
    drawGrade(ctx, { cold: 0, warm: 0.4, rosy: 0, sly: 0.3 }, t);
  });
  const up = pop(t, b.filmed - 0.25, 0.35);
  if (up <= 0) return;
  phoneScreen ??= makeCanvas(1080, 1920);
  const replay = curveAt([{ t: b.filmed - 0.3, at: 5.3, rate: 0.9 }, { t: b.fine, at: SHUT_S + 0.1, rate: 0.5 }], t).at;
  drawStrait(phoneScreen.ctx, replay, { x: 130, y: -250, zoom: 1.25 }, t);
  const w = 500;
  ctx.save();
  ctx.translate(1480, 1130 - 560 * up);
  ctx.rotate(0.05);
  drawPhone(ctx, { x: -w / 2, y: (-w * 16) / 18, w, h: (w * 16) / 9 }, phoneScreen.canvas, 1, Math.floor(t * 2.5) % 2 === 0, 1 + (t - b.filmed), Math.floor(t * 8) % 3);
  ctx.restore();
}

function fine(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  wide(ctx, () => {
    drawStrait(ctx, LAND_AT + 1.4 + (t - b.fine) * 0.3, mixView({ x: 590, y: -52, zoom: 2.9 }, { x: 596, y: -58, zoom: 3.3 }, ramp(t, b.fine, b.never)), t);
    drawGrade(ctx, { cold: 0, warm: 0.8, rosy: 0, sly: 0 }, t);
  });
}

/** Cut the whale's head open: he only ever floated in the mouth. */
function neverDown(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  const s = t < b.down ? seg(t, b.never, b.down, GOOD_AT + 0.35, TOO_AT - 0.1) : seg(t, b.down, b.throat, TOO_AT - 0.1, NARROW_AT + 0.4);
  wide(ctx, () => {
    drawStrait(ctx, s, mixView({ x: 200, y: -240, zoom: 1.55 }, { x: 190, y: -230, zoom: 1.85 }, ramp(t, b.never, b.throat)), t, { cutaway: true });
    drawGrade(ctx, { cold: 0, warm: 0, rosy: 0.6, sly: 0 }, t);
  });
  big(ctx, 'NOT GOING DOWN', 1130, 900, 120, '#ffffff', 1, -0.02, 1200, pop(t, b.down - 0.1));
}

/** The hole itself, a new look at it every couple of seconds: a fist, a ruler, a beach ball, a herring (fits), and him (doesn't). */
function throat(ctx: CanvasRenderingContext2D, c: SceneClock, b: Beats): void {
  const { t } = c;
  const boil = Math.floor(t * 8) % 3;
  const throb = 1 + 0.012 * Math.sin(t * 2.4);
  if (t < b.fist - 0.25) {
    // Down at it, closer and closer.
    zoomed(ctx, lerp(0.95, 1.5, ramp(t, b.throat - 0.1, b.fist - 0.2)), () => drawThroatWall(ctx, 205 * throb, t, boil));
  } else if (t < b.stretch - 0.08) {
    drawThroatWall(ctx, 205 * throb, t, boil);
    const fist = pop(t, b.fist - 0.25, 0.4);
    drawFist(ctx, RING.x + 900 * (1 - fist), RING.y + 640 * (1 - fist), 1.62, boil);
    label(ctx, 'ABOUT ONE FIST', 1110, 960, 104, YELLOW, pop(t, b.fist + 0.1));
  } else if (t < b.cm - 0.08) stretching(ctx, t, b, throb, boil);
  else if (t < b.herring - 0.1) beachBall(ctx, t, b, boil);
  else if (t < b.dont - 0.08) herring(ctx, t, b, boil);
  else bounced(ctx, t, b, throb, boil);
}

function zoomed(ctx: CanvasRenderingContext2D, z: number, paint: () => void): void {
  ctx.save();
  ctx.translate(RING.x, RING.y);
  ctx.scale(z, z);
  ctx.translate(-RING.x, -RING.y);
  paint();
  ctx.restore();
}

/** Pulled wide, a ruler laid under it, read off to 15. */
function stretching(ctx: CanvasRenderingContext2D, t: number, b: Beats, throb: number, boil: number): void {
  const wide15 = ramp(t, b.stretch, b.fifteen - 0.1);
  const r = lerp(150, 275, wide15) * throb;
  ctx.save();
  ctx.translate(RING.x, 470);
  ctx.scale(1.2, 1.2);
  ctx.translate(-RING.x, -RING.y);
  drawThroatWall(ctx, r, t, boil);
  drawTape(ctx, r, ramp(t, b.stretch, b.fifteen));
  drawSpan(ctx, r, wide15);
  ctx.restore();
  drawRuler(ctx, RING.x - 330, RING.x + 330, lerp(1130, 878, ramp(t, b.stretch - 0.1, b.stretch + 0.35)), 15 * wide15, boil);
  label(ctx, '15 in', 1110, 370, 190, '#ffffff', pop(t, b.fifteen));
}

/** That's a beach ball: it drops in, and sticks. */
function beachBall(ctx: CanvasRenderingContext2D, t: number, b: Beats, boil: number): void {
  const s = t - b.cm;
  const inAt = ramp(s, -0.05, 0.32);
  const squash = s > 0.3 ? 0.07 * Math.exp(-(s - 0.3) * 5) * Math.sin((s - 0.3) * 32) : 0;
  zoomed(ctx, 1.1 + 0.05 * s, () => {
    drawThroatWall(ctx, 318, t, boil);
    drawBeachBall(ctx, lerp(1900, RING.x, inAt), lerp(-160, RING.y, inAt), lerp(400, 312, inAt) * (1 + squash), 0.5 - 2.4 * (1 - inAt), boil);
  });
  label(ctx, '15 in (38 cm)', 1110, 160, 160, YELLOW, pop(t, b.cm + 0.05));
  label(ctx, 'ONE BEACH BALL', 1110, 968, 120, '#ffffff', pop(t, b.cm + 0.45), -0.02);
}

/** Back to the hole, and him, and his boat. Bonk. Bonk. */
function bounced(ctx: CanvasRenderingContext2D, t: number, b: Beats, throb: number, boil: number): void {
  drawThroatWall(ctx, 150 * throb, t, boil);
  const hit = Math.max(...[b.dont + 0.2, b.fit].map((at) => (t < at || t > at + 0.35 ? 0 : (1 - (t - at) / 0.35) ** 2)));
  const come = ramp(t, b.dont - 0.12, b.dont + 0.2);
  drawTooBig(ctx, RING.x + 60 * hit, lerp(1300, 800, come) + 26 * hit, 4.7, t, boil, hit, t > b.fit - 0.05);
  drawBonk(ctx, { x: RING.x - 230, y: 420 }, 170, hit);
  label(ctx, "DOESN'T FIT", 1110, 978, 130, '#ff5b4d', pop(t, b.fit), -0.02);
}

/** From the side: a herring swims out of the big mouth and straight down the narrow throat. */
function herring(ctx: CanvasRenderingContext2D, t: number, b: Beats, boil: number): void {
  fish ??= makeSprite('sardine', 5);
  drawFunnel(ctx, boil);
  const u = clamp01((t - b.herring + 0.1) / (b.dont - b.herring));
  const x = lerp(520, 1500, u ** 1.35);
  drawSwimmer(ctx, fish, { j: 0, shape: 'sardine', age: 0, x, y: THROAT_MOUTH.y + 26 * Math.sin(u * 7), length: 640, facing: 1, tilt: 0.05 * Math.cos(u * 7), beat: t * 16, effort: 0.8 }, boil);
  label(ctx, 'HERRING: FITS', 1040, 950, 130, '#7dea8a', pop(t, b.herring + 0.5));
}

export const sounds = (c: SceneClock): readonly SceneSound[] => {
  const b = beats(c);
  return [
    { sfx: 'rustle', at: 0.3, gain: 0.08 }, { sfx: 'spotted', at: b.hump + 0.6, gain: 0.14 }, { sfx: 'splash', at: b.kayak - 0.45, gain: 0.3 }, { sfx: 'boom', at: b.kayak - 0.4, gain: 0.12 },
    { sfx: 'eatBig', at: b.gone + 0.03, gain: 0.26 }, { sfx: 'click', at: b.later + 0.2 }, { sfx: 'click', at: b.later + 0.65 }, { sfx: 'click', at: b.later + 1.05 },
    { sfx: 'free', at: b.spit, gain: 0.2 }, { sfx: 'splash', at: b.out + 0.15, gain: 0.24 }, { sfx: 'click', at: b.filmed, gain: 0.16 }, { sfx: 'dash', at: b.never - 0.1, gain: 0.1 },
    { sfx: 'smash', at: b.fist, gain: 0.08 }, { sfx: 'grow', at: b.stretch, gain: 0.14 }, { sfx: 'drop', at: b.cm + 0.28, gain: 0.2 }, { sfx: 'suck', at: b.hump, gain: 0.16 }, { sfx: 'suck', at: b.herring + 0.6, gain: 0.14 }, { sfx: 'clang', at: b.dont + 0.25, gain: 0.12 }, { sfx: 'clang', at: b.fit, gain: 0.16 },
  ];
};
