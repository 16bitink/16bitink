import { makeCanvas, type Pt } from '../../../../src/art/pen';
import { big, pop, sparkle } from '../../orcapod/ui';
import { dab, softLine } from '../../seal/art/paint';
import { clamp01, lerp, ramp } from '../../short';
import { popIn, shout } from '../art/gags';
import { pond } from '../art/places';
import { poster } from '../art/poster';
import { drawSix, type SixId } from '../art/six';
import { depthOf, drawTract, glowDot, pointAt, type Station } from '../art/tract';
import { baked } from '../art/wash';
import { H, W, type DrawScene, type SceneClock, type SceneSound } from '../contract';

/**
 * The close: the whole gauge with the six at the stations they got out of;
 * down to the smallest at the bottom, up to the one with the kayak at the top;
 * "which way would YOU go"; and a calm evening at the pond to end on, the six
 * walking home along the bank, room above them for the end cards.
 */

const YELLOW = '#ffe55a';
/** The gauge on the poster. */
const G = { x: 795, y: 22, k: 1.12 } as const;
const spot = (s: Station): Pt => { const p = pointAt(depthOf(s)); return { x: G.x + p.x * G.k, y: G.y + p.y * G.k }; };

interface Place { readonly id: SixId; readonly station: Station; readonly x: number; readonly y: number; readonly face: 1 | -1 }
const PLACES: readonly Place[] = [
  { id: 'kayaker', station: 'MOUTH', x: 1520, y: 244, face: 1 }, { id: 'eel', station: 'GILLS', x: 370, y: 455, face: 1 },
  { id: 'bombardier', station: 'STOMACH', x: 1520, y: 700, face: 1 }, { id: 'newt', station: 'STOMACH', x: 380, y: 720, face: -1 },
  { id: 'water', station: 'EXIT', x: 1430, y: 1010, face: 1 }, { id: 'snail', station: 'EXIT', x: 480, y: 1020, face: -1 },
];

const beats = (c: SceneClock) => ({
  MOUTH: c.at('mouth'), GILLS: c.at('gills'), STOMACH: c.at('stomach'), EXIT: c.at('all the way'), small: c.at('the smallest'), far: c.at('farthest'), only: c.at('and the only'), kayak: c.at('kayak…'), nowhere: c.at('nowhere'),
  if: c.at('if you'), you: c.at('you go'), up: c.at('back up'), down: c.at('straight'), last: c.at('down?'),
});
type Beats = ReturnType<typeof beats>;

export const draw: DrawScene = (ctx, c) => {
  const b = beats(c);
  const { t } = c;
  const calm = ramp(t, b.last + 0.55, b.last + 1.35);
  if (calm < 1) recap(ctx, t, b);
  if (calm > 0) {
    ctx.save();
    ctx.globalAlpha = calm;
    evening(ctx, t - b.last - 0.55);
    ctx.restore();
  }
};

function recap(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const whole = { x: W / 2, y: H / 2, z: 1 };
  const low = { x: 955, y: 815, z: 1.36 };
  const top = { x: 1400, y: 215, z: 2.3 };
  const v = [[low, b.small - 0.1, b.small + 0.55], [top, b.only - 0.1, b.only + 0.8], [whole, b.if - 0.15, b.if + 0.5]].reduce(
    (from, [to, a, z]) => { const u = ramp(t, a as number, z as number); const q = to as typeof whole; return { x: lerp(from.x, q.x, u), y: lerp(from.y, q.y, u), z: from.z * (q.z / from.z) ** u }; },
    whole,
  );
  // Never past the poster's edges.
  const cx = Math.min(W - W / 2 / v.z, Math.max(W / 2 / v.z, v.x));
  const cy = Math.min(H - H / 2 / v.z, Math.max(H / 2 / v.z, v.y));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(v.z, v.z);
  ctx.translate(-cx, -cy);
  ctx.drawImage(poster(), 0, 0);
  drawPlaces(ctx, t, b);
  ctx.restore();
  shout(ctx, 'THE SMALLEST…', 960, 130, 150, t, b.small, b.far - 0.1, '#ffffff', -0.02);
  shout(ctx, '…WENT THE FARTHEST', 960, 130, 150, t, b.far, b.only - 0.1, YELLOW, -0.02);
  shout(ctx, 'GOT NOWHERE', 960, 940, 210, t, b.nowhere - 0.05, b.if - 0.15, YELLOW, -0.03);
  shout(ctx, 'BACK UP?', 1540, 395, 165, t, b.up, 1e9, '#ffffff', -0.05);
  shout(ctx, 'OR DOWN?', 1500, 690, 165, t, b.down, 1e9, YELLOW, 0.05);
}

const HOPS: Readonly<Record<SixId, readonly (keyof Beats)[]>> = { kayaker: ['kayak'], eel: [], bombardier: [], newt: [], water: ['small', 'far'], snail: ['small', 'far'] };

function drawPlaces(ctx: CanvasRenderingContext2D, t: number, b: Beats): void {
  const asking = ramp(t, b.if, b.if + 0.3);
  const order: readonly Station[] = ['MOUTH', 'GILLS', 'STOMACH', 'EXIT'];
  const now = order.filter((s) => t >= b[s] - 0.1).length - 1;
  const lit = now >= 0 ? order[now]! : 'MOUTH';
  const stop = order.reduce((d, s, i) => (i === 0 ? 0 : lerp(d, depthOf(s), ramp(t, b[s] - 0.35, b[s] + 0.1))), 0);
  // The question: a dot that's you, starting in the stomach, trying both ways.
  const asked = lerp(lerp(depthOf('STOMACH'), depthOf('MOUTH') + 0.03, ramp(t, b.up, b.up + 0.55)), depthOf('EXIT'), ramp(t, b.down, b.down + 1));
  ctx.save();
  ctx.translate(G.x, G.y);
  ctx.scale(G.k, G.k);
  drawTract(ctx, { dot: t < b.if ? stop : null, t, lit: t < b.if ? lit : undefined });
  if (t >= b.if) {
    const p = pointAt(asked);
    glowDot(ctx, p, t, 22);
    big(ctx, 'YOU', p.x - 122, p.y - 6, 100, '#ffffff', 1, 0, 300, pop(t, b.if + 0.15) * (1 + 0.1 * Math.max(0, Math.sin(Math.PI * clamp01((t - b.you) / 0.4)))));
  }
  ctx.restore();
  for (const p of PLACES) {
    const k = popIn(t, b[p.station] + (p.id === 'newt' || p.id === 'snail' ? 0.14 : 0));
    // The question leaves only the two ways out: the top's, and the bottom's.
    const leaving = p.id === 'kayaker' || p.id === 'water' ? 1 : 1 - asking;
    if (k <= 0 || leaving <= 0) continue;
    const from = spot(p.station);
    const side = Math.sign(p.x - from.x);
    ctx.save();
    ctx.globalAlpha = Math.min(1, k) * leaving;
    if (p.station !== 'EXIT') softLine(ctx, [{ x: from.x + (side > 0 ? 235 : -78), y: from.y }, { x: p.x - side * 245, y: p.y - 70 }], 9, '#fffbe8', 0.95, 0.5);
    const hop = HOPS[p.id].reduce((h, on) => h + 44 * Math.max(0, Math.sin(Math.PI * clamp01((t - b[on]) / 0.34))), 0);
    const shrug = p.id === 'kayaker' && t > b.nowhere - 0.15;
    drawSix(ctx, p.id, { x: p.x, y: p.y - hop, k: 1.12 * k, t, face: p.face, walk: 0.2, arms: shrug ? 'shrug' : 'paddle', mood: shrug ? 'sheepish' : 'grin' });
    if (hop > 8) sparkle(ctx, p.x + 180, p.y - 190, 34, 1);
    ctx.restore();
  }
}

/** The pond in soft focus from the reeds' tips down to the bank, and lighter, so what YouTube lays over it sits on calm ground. */
const calmPond = (): HTMLCanvasElement => baked('gotoutCalm', W, H, (ctx) => {
  const sharp = makeCanvas(W, H);
  pond(sharp.ctx, { x: 0, y: -60, z: 1 }, 0.3);
  ctx.drawImage(sharp.canvas, 0, 0);
  // Out of focus: a small copy, averaged over a ring of offsets, laid back large.
  const small = makeCanvas(W / 8, H / 8);
  small.ctx.imageSmoothingQuality = 'high';
  const N = 24;
  for (let i = 0; i < N; i++) {
    const r = 9 * Math.sqrt(i / N);
    small.ctx.globalAlpha = 1 / (i + 1);
    small.ctx.drawImage(sharp.canvas, r * Math.cos(i * 2.4), r * Math.sin(i * 2.4) * 0.7, W / 8, H / 8);
  }
  const soft = makeCanvas(W, H);
  soft.ctx.drawImage(small.canvas, -40, -30, W + 80, H + 40);
  soft.ctx.fillStyle = 'rgba(244,246,212,0.42)';
  soft.ctx.fillRect(0, 0, W, H);
  const mask = soft.ctx.createLinearGradient(0, 0, 0, H);
  mask.addColorStop(0, '#000');
  mask.addColorStop(0.76, '#000');
  mask.addColorStop(0.86, 'rgba(0,0,0,0)');
  soft.ctx.globalCompositeOperation = 'destination-in';
  soft.ctx.fillStyle = mask;
  soft.ctx.fillRect(0, 0, W, H);
  ctx.drawImage(soft.canvas, 0, 0);
});

/** Evening at the pond: the six going home along the bank, slowly; nothing above them but soft light. */
function evening(ctx: CanvasRenderingContext2D, s: number): void {
  ctx.drawImage(calmPond(), 0, 0);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4;
    dab(ctx, (i * 137 + 26 * s) % W, 160 + ((i * 97) % 520) + 24 * Math.sin(s * 0.8 + a), 16, '255,240,150', 0.35 + 0.3 * Math.sin(s * 1.6 + a));
  }
  (['snail', 'water', 'newt', 'bombardier', 'eel', 'kayaker'] as const).forEach((id, i) => drawSix(ctx, id, { x: 190 + i * 300 + 16 * s, y: 1020, k: 0.72, t: s + i * 0.7, face: 1, walk: 0.8, arms: 'paddle' }));
}

export const sounds = (c: SceneClock): readonly SceneSound[] => {
  const b = beats(c);
  return [
    ...(['MOUTH', 'GILLS', 'STOMACH', 'EXIT'] as const).map((s): SceneSound => ({ sfx: 'drop', at: b[s], gain: 0.18 })),
    { sfx: 'free', at: b.EXIT + 0.4, gain: 0.14 }, { sfx: 'dash', at: b.small, gain: 0.12 }, { sfx: 'frenzy', at: b.far, gain: 0.14 }, { sfx: 'dash', at: b.only, gain: 0.12 }, { sfx: 'splash', at: b.kayak, gain: 0.12 }, { sfx: 'lose', at: b.nowhere, gain: 0.12 },
    { sfx: 'spotted', at: b.if, gain: 0.1 }, { sfx: 'grow', at: b.up, gain: 0.14 }, { sfx: 'suck', at: b.down, gain: 0.14 },
  ];
};
