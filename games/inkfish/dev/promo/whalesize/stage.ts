import { PAPER } from '../../../src/art/pen';
import { drawYou } from '../everysize/hud';
import { createWater } from '../foodchain/water';
import { smooth } from '../short';
import { drawStamp } from '../survival/hud';
import { drawText, PAPER_ON_INK, YELLOW, YELLOW_ON_INK } from '../swallowyou/text';
import { drawYouFigure } from '../sharksize/art/you';
import { traceWhale, type WhalePose } from './art/contract';
import { drawMeal, SWARMS } from './art/meals';
import { whales } from './art/roster';
import { cameraAt, GROUND_Y, snoutOf, toScreen, type Camera, type Pt } from './camera';
import { EXTRAS, GHOST_LABEL_W, GHOST_LABEL_X, GHOSTS, type Ghost } from './facts';
import { strike, verdictInk } from './hud';
import { STEPS, YOU_M, stepAt } from './ladder';
import { drawStageProps, lowLight } from './stageProps';
import { T } from './timeline';

/**
 * The ladder's stage, one look for the whole video: deep-blue water (dim
 * green-grey for the vaquita), the sand, you (5 ft 9 in) standing on it
 * under the fat yellow YOU arrow, the step's whale gliding in from the right
 * at true scale, its real meal going into its mouth, the YOU ruler under it,
 * and the ghosts (claimed sizes) as dashed outlines from the same snout tip.
 */

const W = 1920;
const ease = (u: number): number => smooth(Math.max(0, Math.min(1, u)));
const bump = (t: number, a: number, b: number, c: number): number => (t < a || t > c ? 0 : t < b ? ease((t - a) / (b - a)) : 1 - ease((t - b) / (c - b)));
/** 0 → 1 over `fin` s from a, held, 1 → 0 over `fout` s ending at b. */
export const plateau = (t: number, a: number, b: number, fin = 0.6, fout = 0.6): number => ease((t - a) / fin) * (1 - ease((t - b + fout) / fout));

const water = createWater();

/** How open step i's mouth is: the meal's gulp, the blue whale's cold-open lunge, the filter feeders' long gapes. */
function gulpOf(i: number, t: number): number {
  const st = STEPS[i]!;
  const m = st.meal;
  const swarm = SWARMS.includes(m.id);
  let g = swarm ? plateau(t, m.at - 1.8, m.at + 0.15, 0.7, 0.35) : bump(t, m.at - 0.5, m.at - 0.12, m.at + 0.2);
  if (st.id === 'blue' && t < T.smallest0) g = Math.max(g, plateau(t, -1, T.notHere, 0.1, 1.2));
  if (st.id === 'bowhead') g = Math.max(g, 0.8 * plateau(t, T.strains - 0.4, T.perYear));
  return g;
}

/** Where step i's whale sits, world metres: its snout, raised by its lift (the blue whale higher in the cold open, its ballooned throat clear of the sand). */
export function homeOf(i: number, t: number): Pt {
  const st = STEPS[i]!;
  const s = snoutOf(st.length);
  const coldLift = st.id === 'blue' ? 1.4 * (1 - ease((t - T.smallest0 + 1) / 1)) : 0;
  // The blue whale's step lift (its lunge's ballooned throat clear of the sand) starts at its step, not in the cold open's close-up.
  const lift = st.id === 'blue' && t < st.from - 1 ? 0 : (st.lift ?? 0);
  return { x: s.x, y: s.y + lift + coldLift };
}

/** Step i's whale at t, in world metres: its snout, length and tilt, and how visible it is. */
export function stepWhale(i: number, t: number): { readonly at: Pt; readonly length: number; readonly tilt: number; readonly alpha: number } | null {
  const st = STEPS[i]!;
  const L = st.length;
  const home = homeOf(i, t);
  const enter = i === STEPS.length - 1 ? null : STEPS[i + 1]!.from;
  const coldOpen = st.id === 'blue' && t < T.smallest0 + 0.5;
  if (!coldOpen && t < st.from - 0.8) return null;
  if (enter !== null && t > enter + 2.6) return null;
  const scale = cameraAt(t).scale;
  let x = home.x;
  let y = home.y + 0.01 * L * Math.sin(t * 0.8 + i);
  let alpha = 1;
  if (coldOpen) alpha = 1 - ease((t - T.smallest0 + 0.1) / 0.45);
  else x += (1 - ease((t - st.from + 0.8) / 2.2)) * (W / scale) * 1.15;
  if (enter !== null && t > enter - 0.4) {
    // It drifts back and down and fades while the next one glides in: it never swims through you.
    const u = ease((t - enter + 0.4) / 2.4);
    x -= u * L * 0.3;
    y -= u * L * 0.06;
    alpha *= 1 - ease((t - enter) / 1.6);
  }
  let tilt = 0;
  if (st.id === 'gray') {
    // It dips to the sea bed to scoop.
    // Eased (a long, gentle dip) and only down to the jaw's depth: the open jaw and the flipper graze the sand, never sink into it.
    const u = plateau(t, T.mud - 1.2, T.sand + 0.8, 1.6, 1.4);
    y += (0.95 + 0.02 * L - y) * u;
    tilt = -0.06 * u;
  }
  if (!SWARMS.includes(st.meal.id)) x -= 0.08 * L * bump(t, st.meal.at - 0.7, st.meal.at - 0.05, st.meal.at + 0.6);
  return { at: { x, y }, length: L, tilt, alpha };
}

function poseOf(cam: Camera, at: Pt, length: number, tilt: number, gulp: number, t: number, alpha = 1, extra = 1): WhalePose {
  const s = toScreen(cam, at);
  return { x: s.x, y: s.y, length: length * cam.scale, gulp, t, tilt, alpha, extra };
}

function drawSand(ctx: CanvasRenderingContext2D, cam: Camera): void {
  const g = ctx.createLinearGradient(0, GROUND_Y - 12, 0, 1080);
  g.addColorStop(0, '#c9b58a');
  g.addColorStop(0.25, '#a8946c');
  g.addColorStop(1, '#5d5240');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, GROUND_Y + 3 * Math.sin((x - cam.anchor * cam.scale) * 0.013));
  ctx.lineTo(W, 1080);
  ctx.lineTo(0, 1080);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();
}

/** The dashed outline of a claimed size, its label and stamp, crossed out or shrunk to the real one. */
function drawGhost(ctx: CanvasRenderingContext2D, g: Ghost, cam: Camera, base: Pt, t: number): void {
  const fade = ease((t - g.from) / 0.5) * (1 - ease((t - g.until + 0.4) / 0.4));
  if (fade <= 0) return;
  const shrinkU = g.shrink ? ease((t - g.shrink.at) / 0.9) : 0;
  const len = g.length + ((g.shrink?.length ?? g.length) - g.length) * shrinkU;
  const build = whales()[g.whale].build;
  const lift = (g.lift ?? 0) * build.depth * len * 1.5;
  const snout = toScreen(cam, { x: base.x, y: base.y + lift });
  const px = len * cam.scale;
  const real = shrinkU > 0.5;
  const crossed = g.cross !== undefined && t >= g.cross && !real;
  ctx.save();
  ctx.globalAlpha = fade * (crossed ? 0.55 : g.lift ? 0.75 : 1);
  ctx.translate(snout.x, snout.y);
  ctx.scale(-1, 1);
  traceWhale(ctx, px, build);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fill();
  ctx.setLineDash([18, 12]);
  ctx.lineDashOffset = -t * 30;
  ctx.lineWidth = 4;
  ctx.strokeStyle = real ? YELLOW : PAPER;
  ctx.stroke();
  ctx.restore();
  const mid = Math.max(GHOST_LABEL_X[0], Math.min(GHOST_LABEL_X[1], snout.x + px * 0.5));
  const top = Math.max(g.lift ? 150 : 520, snout.y - build.depth * px * 0.9 - 70);
  const label = real ? g.shrink!.label : g.label;
  const sub = real ? g.shrink!.sub : g.sub;
  drawText(ctx, label, { x: mid, y: top, size: 40, maxWidth: GHOST_LABEL_W }, 700, fade, real ? YELLOW_ON_INK : PAPER_ON_INK);
  if (sub) drawText(ctx, sub, { x: mid, y: top + 42, size: 28, maxWidth: GHOST_LABEL_W }, 500, fade, PAPER_ON_INK);
  const stamp = real ? g.shrink!.stamp : g.stamp;
  drawStamp(ctx, stamp, verdictInk(stamp), mid, top + (sub ? 92 : 56), 30, t, real ? g.shrink!.at + 0.6 : g.stampAt, fade, -0.05);
  if (crossed) strike(ctx, mid, top, Math.min(GHOST_LABEL_W, label.length * 19), t, g.cross!, fade);
}

/** The YOU ruler on the sand under the step whale: a tick at every whole you. */
function drawRuler(ctx: CanvasRenderingContext2D, cam: Camera, snout: Pt, length: number, alpha: number): void {
  if (alpha <= 0) return;
  const a = toScreen(cam, { x: snout.x, y: 0 });
  const px = length * cam.scale;
  const y = GROUND_Y + 30;
  const you = YOU_M * cam.scale;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, y - 14);
  ctx.lineTo(a.x, y);
  ctx.lineTo(a.x + px, y);
  ctx.lineTo(a.x + px, y - 14);
  for (let k = 1; k * you < px - 20; k++) {
    ctx.moveTo(a.x + k * you, y - 10);
    ctx.lineTo(a.x + k * you, y + 6);
  }
  ctx.stroke();
  ctx.restore();
  for (let k = 1; k * you < px - 40 && k < 18; k++) drawText(ctx, `${k}`, { x: a.x + k * you, y: y + 26, size: 24, maxWidth: 60 }, 700, alpha * 0.85, YELLOW_ON_INK);
}

/** The narwhal's tusk: grown along the ruler on "plus a tusk", out from then on. */
const tuskOf = (t: number): number => ease((t - T.tusk) / 1.4);

/** Everything on the ladder's stage at t (the readouts are hud.ts's). */
export function drawStage(ctx: CanvasRenderingContext2D, t: number): void {
  const cam = cameraAt(t);
  water.draw(ctx, 0.62, -cam.anchor * 0.01, Math.log2(1920 / cam.scale), t);
  drawSand(ctx, cam);
  lowLight(ctx, t);
  const i = stepAt(t);
  const main = i >= 0 ? i : STEPS.length - 1;
  const base = homeOf(main, t);
  const feet = toScreen(cam, { x: 0, y: 0 });
  drawYouFigure(ctx, feet.x, feet.y, YOU_M * cam.scale, t);
  drawStageProps(ctx, t, cam);
  const art = whales();
  for (const e of EXTRAS) {
    const a = ease((t - e.from) / 0.8) * (1 - ease((t - e.until + 0.5) / 0.5)) * (e.alpha ?? 1);
    if (a <= 0) continue;
    const glide = (1 - ease((t - e.from) / 1.6)) * e.length * 0.6;
    art[e.whale].draw(ctx, poseOf(cam, { x: e.x + glide, y: e.y }, e.length, 0, 0, t + e.x, a));
  }
  // The leaving whale under the arriving one.
  for (const k of [main - 1, main]) {
    if (k < 0) continue;
    const s = stepWhale(k, t);
    if (!s || s.alpha <= 0) continue;
    const pose = poseOf(cam, s.at, s.length, s.tilt, gulpOf(k, t), t, s.alpha, STEPS[k]!.id === 'narwhal' ? tuskOf(t) : 1);
    drawMealOf(ctx, k, t, art[STEPS[k]!.id].mouthAt(pose), cam);
    art[STEPS[k]!.id].draw(ctx, pose);
  }
  for (const g of GHOSTS) if (t >= g.from - 0.1 && t < g.until + 0.1) drawGhost(ctx, g, cam, base, t);
  const cur = i >= 0 ? stepWhale(i, t) : null;
  if (cur && Math.abs(cur.tilt) < 0.05) drawRuler(ctx, cam, cur.at, cur.length, ease((t - STEPS[i]!.from - 1.2) / 0.5) * cur.alpha);
  // The YOU arrow on your head.
  const head = toScreen(cam, { x: 0, y: YOU_M });
  drawYou(ctx, Math.max(90, Math.min(W - 90, head.x)), Math.max(200, head.y - 12), t, ease((t - T.you0) / 0.3), 0.8);
}

/** Step k's meal going into its mouth: a fish swims in and is gone whole on the gulp; a swarm drifts in and shrinks into it. */
function drawMealOf(ctx: CanvasRenderingContext2D, k: number, t: number, mouth: Pt, cam: Camera): void {
  const st = STEPS[k]!;
  const m = st.meal;
  if (t < m.at - 2.4 || t >= m.at + 0.2 || m.id === 'giantSquid') return;
  const len = m.length * cam.scale;
  const swarm = SWARMS.includes(m.id);
  const u = ease((t - m.at + 2.4) / 2.4);
  const from = swarm ? { x: mouth.x - len * 0.35, y: mouth.y - len * 0.75 } : { x: mouth.x - st.length * cam.scale * 0.35 - len * 0.6, y: mouth.y + st.length * cam.scale * 0.05 };
  const x = from.x + (mouth.x - from.x + (swarm ? 0 : len * 0.3)) * u;
  const y = from.y + (mouth.y - from.y) * u + 6 * Math.sin(t * 4);
  const gone = 1 - ease((t - m.at + (swarm ? 0.5 : 0.12)) / (swarm ? 0.6 : 0.12));
  ctx.save();
  ctx.globalAlpha = gone;
  drawMeal(ctx, m.id, x, y, swarm ? len * (0.4 + 0.6 * gone) : len, 1, t);
  ctx.restore();
  if (t > m.at - 2) drawText(ctx, m.label, { x, y: y - Math.max(40, len * (swarm ? 0.4 : 0.35)), size: 34, maxWidth: 520 }, 700, ease((t - m.at + 2) / 0.3) * gone, PAPER_ON_INK);
}
