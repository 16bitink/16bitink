import { drawYou } from '../everysize/hud';
import { drawYouFigure } from '../sharksize/art/you';
import { traceWhale } from '../whalesize/art/contract';
import type { AnimalPose } from './art/animal';
import { animals } from './art/roster';
import { cameraAt, GROUND_Y, orcaSnout, preySnout, toScreen, type Camera, type Pt } from './camera';
import { EXTRAS, GHOSTS, GULPS, type Ghost, type Layout } from './facts';
import { nextStep, NO_SKIP, ORCA_M, prevStep, STEPS, YOU_M, stepAt } from './ladder';
import { blendTint, drawSand, drawWater, type Tint } from './sea';
import { drawSpecials } from './stageSpecials';
import { ease, PAPER, placedLine, YELLOW_ON_INK } from './ui';
import { drawText } from '../swallowyou/text';

/**
 * The ladder's stage: bright water tinted for the place, the sand band,
 * you (5 ft 9 in) at the left under the fat yellow YOU arrow, the step's
 * prey gliding in from the right at true scale with its snout just past
 * your hand, the 25 ft orca right above it (snout over snout), the YOU
 * ruler under the prey, and the ghosts, extras and gulps (facts.ts).
 */

const W = 1920;
const TINT: readonly Tint[] = ['fjord', 'pacific', 'kelp', 'shore', 'blue', 'cape', 'blue', 'blue', 'kelp', 'turquoise', 'blue', 'deep'];
export const YOU_AT: Pt = { x: 0.22, y: 0 };

/** Step i's prey and the orca over it, world metres, before any glide. */
function homeOf(i: number, cam: Camera): { prey: Pt; orca: Pt } {
  const st = STEPS[i]!;
  const art = animals()[st.id];
  const prey = preySnout(cam, st.length, art.depth, art.top);
  return { prey, orca: orcaSnout(cam, prey, st.length, art.top) };
}

/** Where everything sits at t (the orca eases between steps' heights); `skip` leaves steps out (a shorter cut). */
export function layoutAt(t: number, cam = cameraAt(t), skip: ReadonlySet<number> = NO_SKIP): Layout {
  const i = Math.max(0, stepAt(t, skip));
  const now = homeOf(i, cam);
  const before = prevStep(i, skip);
  if (before < 0) return { prey: now.prey, preyLen: STEPS[i]!.length, orca: now.orca };
  const was = homeOf(before, cam);
  const u = ease((t - STEPS[i]!.from) / 1.6);
  return { prey: now.prey, preyLen: STEPS[i]!.length, orca: { x: now.orca.x, y: was.orca.y + (now.orca.y - was.orca.y) * u } };
}

const pose = (cam: Camera, at: Pt, length: number, t: number, more: Partial<AnimalPose> = {}): AnimalPose => {
  const s = toScreen(cam, at);
  return { x: s.x, y: s.y, length: length * cam.scale, t, ...more };
};

/** Step k's prey: glides in from the right; the old one drifts back and fades under the new. */
function drawPrey(ctx: CanvasRenderingContext2D, k: number, t: number, cam: Camera, skip: ReadonlySet<number>): void {
  const st = STEPS[k]!;
  const next = nextStep(k, skip)?.from ?? Infinity;
  if (t < st.from - 0.6 || t > next + 1.8) return;
  const home = homeOf(k, cam).prey;
  const glide = (1 - ease((t - st.from + 0.6) / 2)) * (W / cam.scale);
  const leave = ease((t - next) / 1.6);
  const alpha = ease((t - st.from + 0.6) / 0.5) * (1 - leave);
  const bob = 0.012 * st.length * Math.sin(t * 0.9 + k);
  const at = { x: home.x + glide - leave * st.length * 0.25, y: home.y + bob - leave * st.length * 0.05 };
  animals()[st.id].draw(ctx, pose(cam, at, st.length, t, { alpha }));
}

/** How open the orca's jaw is (its gulps). */
const jawAt = (t: number, keep: (from: number) => boolean): number => Math.max(0, ...GULPS.filter((g) => keep(g.at)).map((g) => (t < g.at - 0.6 || t > g.at + 0.25 ? 0 : t < g.at - 0.15 ? ease((t - g.at + 0.6) / 0.45) : 1 - ease((t - g.at + 0.15) / 0.3))));

function drawGulps(ctx: CanvasRenderingContext2D, t: number, cam: Camera, mouth: Pt, keep: (from: number) => boolean): void {
  for (const g of GULPS) {
    if (t < g.at - 2.2 || t > g.at || !keep(g.at)) continue;
    const u = ease((t - g.at + 2.2) / 2.2);
    const from = { x: mouth.x - 2.4 * cam.scale - g.length * cam.scale, y: mouth.y + 0.4 * cam.scale };
    const x = from.x + (mouth.x - from.x) * u;
    const y = from.y + (mouth.y - from.y) * u + 6 * Math.sin(t * 5);
    animals()[g.meal].draw(ctx, { x: x + g.length * cam.scale, y, length: g.length * cam.scale, t, face: 1, alpha: 1 - ease((t - g.at + 0.1) / 0.1) });
  }
}

function drawOrcaRef(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout, keep: (from: number) => boolean): void {
  const o = animals().orca;
  const p = pose(cam, { x: l.orca.x, y: l.orca.y + 0.03 * ORCA_M * Math.sin(t * 0.7) }, ORCA_M, t, { gulp: jawAt(t, keep) });
  drawGulps(ctx, t, cam, o.mouthAt(p), keep);
  o.draw(ctx, p);
}

function drawExtras(ctx: CanvasRenderingContext2D, t: number, cam: Camera, l: Layout, behind: boolean, keep: (from: number) => boolean): void {
  for (const e of EXTRAS) {
    if (!!e.behind !== behind || t < e.from || t > e.until + 0.6 || !keep(e.from)) continue;
    const a = ease((t - e.from) / 0.7) * (1 - ease((t - e.until) / 0.6)) * (e.alpha ?? 1);
    const at = e.at(l);
    const slide = (1 - ease((t - e.from) / 1.2)) * 2;
    animals()[e.animal].draw(ctx, pose(cam, { x: at.x + slide, y: at.y }, e.length, t + e.length, { alpha: a }));
  }
}

function drawGhost(ctx: CanvasRenderingContext2D, g: Ghost, cam: Camera, l: Layout, t: number): void {
  const a = ease((t - g.from) / 0.5) * (1 - ease((t - g.until + 0.4) / 0.4));
  if (a <= 0) return;
  const base = g.on === 'orca' ? l.orca : { x: l.prey.x, y: l.prey.y + (g.widen === false ? 0.15 * g.length : 0) };
  const s = toScreen(cam, base);
  const px = g.length * cam.scale * (g.on === 'orca' ? 0.75 + 0.25 * ease((t - g.from) / 1.2) : 1);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.translate(s.x, s.y);
  ctx.scale(-1, 1);
  traceWhale(ctx, px, g.build);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.fill();
  ctx.setLineDash([18, 12]);
  ctx.lineDashOffset = -t * 30;
  ctx.lineWidth = 4;
  ctx.strokeStyle = PAPER;
  ctx.stroke();
  ctx.restore();
  placedLine(ctx, g.place, g.label, a, t, g.from, g.stamp);
}

/** The YOU ruler on the sand under the prey: a tick at every whole you. */
function drawRuler(ctx: CanvasRenderingContext2D, cam: Camera, l: Layout, alpha: number): void {
  if (alpha <= 0) return;
  const a = toScreen(cam, { x: l.prey.x, y: 0 });
  const px = l.preyLen * cam.scale;
  const you = YOU_M * cam.scale;
  const y = GROUND_Y + 14;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, y - 12);
  ctx.lineTo(a.x, y);
  ctx.lineTo(a.x + px, y);
  ctx.lineTo(a.x + px, y - 12);
  for (let k = 1; k * you < px - 16; k++) {
    ctx.moveTo(a.x + k * you, y - 9);
    ctx.lineTo(a.x + k * you, y + 6);
  }
  ctx.stroke();
  ctx.restore();
  for (let k = 1; k * you < px - 36 && k < 14; k++) drawText(ctx, `${k}`, { x: a.x + k * you, y: y + 24, size: 22, maxWidth: 50 }, 700, alpha * 0.9, YELLOW_ON_INK);
}

export function drawYouAt(ctx: CanvasRenderingContext2D, t: number, cam: Camera, alpha = 1): void {
  const feet = toScreen(cam, YOU_AT);
  drawYouFigure(ctx, feet.x, feet.y, YOU_M * cam.scale, t, alpha);
  const head = toScreen(cam, { x: YOU_AT.x, y: YOU_M });
  drawYou(ctx, Math.max(90, feet.x), Math.max(230, head.y - 14), t, alpha, 0.8);
}

/** A shorter cut of the ladder: the steps it leaves out, and which timed extras (ghosts, extras, gulps) it keeps by their start. */
export interface StageCut {
  readonly skip?: ReadonlySet<number>;
  readonly keep?: (from: number) => boolean;
}

const KEEP_ALL = (): boolean => true;

/** Everything on the ladder's stage at t (the readouts are hud.ts's). */
export function drawStage(ctx: CanvasRenderingContext2D, t: number, cut: StageCut = {}): void {
  const skip = cut.skip ?? NO_SKIP;
  const keep = cut.keep ?? KEEP_ALL;
  const cam = cameraAt(t);
  const i = Math.max(0, stepAt(t, skip));
  const before = prevStep(i, skip);
  const prev = Math.max(0, before);
  drawWater(ctx, blendTint(TINT[prev]!, TINT[i]!, (t - STEPS[i]!.from) / 1.5), t, -Math.log(cam.scale) * 600);
  drawSand(ctx, GROUND_Y, Math.log(cam.scale) * 300);
  const l = layoutAt(t, cam, skip);
  drawExtras(ctx, t, cam, l, true, keep);
  for (const k of [before, i]) if (k >= 0) drawPrey(ctx, k, t, cam, skip);
  drawOrcaRef(ctx, t, cam, l, keep);
  drawExtras(ctx, t, cam, l, false, keep);
  for (const g of GHOSTS) if (t >= g.from - 0.1 && t < g.until + 0.1 && keep(g.from)) drawGhost(ctx, g, cam, l, t);
  drawRuler(ctx, cam, l, ease((t - STEPS[i]!.from - 1.2) / 0.5) * (1 - ease((t - (nextStep(i, skip)?.from ?? Infinity) + 0.4) / 0.3)));
  drawYouAt(ctx, t, cam);
  drawSpecials(ctx, t, cam, l);
}
