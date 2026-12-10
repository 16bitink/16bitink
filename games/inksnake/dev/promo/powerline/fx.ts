import { createRng } from '../../../src/logic/rng';
import { rgba } from '../../../src/art/wash';
import type { Pt } from '../sprites';
import { soft } from './pole';

/**
 * The electricity, in world px: the arc where the snake meets the wire (a
 * white-blue core with jagged forks), sparks spraying and falling, a puff of
 * smoke, glowing pulses running along a wire, and the replay's glow running
 * along a path.
 */
function jag(ctx: CanvasRenderingContext2D, from: Pt, to: Pt, seed: number, w: number, colour: string, alpha: number): void {
  const rng = createRng(seed);
  const n = 7;
  ctx.save();
  ctx.strokeStyle = rgba(colour, alpha);
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  for (let i = 1; i < n; i++) {
    const u = i / n;
    ctx.lineTo(from.x + (to.x - from.x) * u + (rng() - 0.5) * 26, from.y + (to.y - from.y) * u + (rng() - 0.5) * 26);
  }
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

/** The arc flash at p: `k` 0 .. 1, `frame` picks the forks (they flicker). */
export function drawArc(ctx: CanvasRenderingContext2D, p: Pt, k: number, frame: number): void {
  if (k <= 0) return;
  soft(ctx, p.x, p.y, 260 * k, 260 * k, '#bfe6ff', 0.75 * k);
  soft(ctx, p.x, p.y, 110 * k, 110 * k, '#ffffff', 1 * k);
  const rng = createRng(900 + frame);
  for (let i = 0; i < 7; i++) {
    const a = rng() * Math.PI * 2;
    const r = (60 + rng() * 120) * k;
    const to = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
    jag(ctx, p, to, 910 + frame * 13 + i, 9 * k, '#8fd0ff', 0.6 * k);
    jag(ctx, p, to, 910 + frame * 13 + i, 3.2 * k, '#ffffff', k);
  }
}

/** Sparks thrown from p, `tau` s after the touch: bright streaks falling under gravity and fading. */
export function drawSparks(ctx: CanvasRenderingContext2D, p: Pt, tau: number): void {
  if (tau < 0 || tau > 0.9) return;
  const rng = createRng(77);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const a = -Math.PI * (0.05 + 0.9 * rng());
    const v = 500 + rng() * 900;
    const life = 0.35 + rng() * 0.5;
    if (tau > life) continue;
    const x = (t: number): number => p.x + Math.cos(a) * v * t;
    const y = (t: number): number => p.y + Math.sin(a) * v * t + 0.5 * 1800 * t * t;
    const fade = 1 - tau / life;
    ctx.strokeStyle = rgba(rng() < 0.5 ? '#fff2b0' : '#ffffff', fade);
    ctx.lineWidth = 3 + 2 * fade;
    ctx.beginPath();
    ctx.moveTo(x(Math.max(0, tau - 0.04)), y(Math.max(0, tau - 0.04)));
    ctx.lineTo(x(tau), y(tau));
    ctx.stroke();
  }
  ctx.restore();
}

/** A puff of grey smoke rising from p and spreading. */
export function drawSmoke(ctx: CanvasRenderingContext2D, p: Pt, tau: number): void {
  if (tau < 0.02 || tau > 1.6) return;
  const rng = createRng(55);
  const fade = Math.min(1, tau / 0.12) * (1 - tau / 1.6);
  for (let i = 0; i < 9; i++) {
    const x = p.x + (rng() - 0.5) * 50 + (rng() - 0.3) * 60 * tau;
    const y = p.y - 20 - 90 * tau * (0.6 + rng() * 0.6);
    const r = 34 + 70 * tau * (0.5 + rng());
    soft(ctx, x, y, r, r * 0.85, rng() < 0.5 ? '#6f7073' : '#9a9b9c', 0.55 * fade);
  }
}

/** Glowing pulses at world xs along a line y(x). */
export function drawPulses(ctx: CanvasRenderingContext2D, xs: readonly number[], y: (x: number) => number, k = 1): void {
  for (const x of xs) {
    soft(ctx, x, y(x), 70 * k, 22 * k, '#8fd8ff', 0.55);
    soft(ctx, x, y(x), 26 * k, 9 * k, '#ffffff', 0.95);
  }
}

/** The replay's glow along a path, lit from its start to `u` (0 .. 1) of its length, a bright head where it has got to. */
export function drawRun(ctx: CanvasRenderingContext2D, pts: readonly Pt[], u: number, w: number): void {
  if (u <= 0 || pts.length < 2) return;
  const n = Math.max(2, Math.ceil(pts.length * Math.min(1, u)));
  const lit = pts.slice(0, n);
  const line = (width: number, colour: string): void => {
    ctx.save();
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    lit.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.restore();
  };
  line(w * 1.6, 'rgba(120,200,255,0.18)');
  line(w * 0.7, 'rgba(160,225,255,0.35)');
  line(w * 0.22, 'rgba(235,250,255,0.85)');
  const tip = lit[lit.length - 1]!;
  if (u < 1) soft(ctx, tip.x, tip.y, w * 1.3, w * 1.3, '#e9fbff', 0.9);
}
