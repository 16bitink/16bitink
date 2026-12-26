import { SNAKE_W } from '../../../src/art/types';
import type { Pt, Strip } from '../sprites';

/**
 * The boa's skin laid between its two edges in thin slices, as the game lays
 * its strips, but the pattern stretches with the skin over a lump, blotches
 * and scales alike, shaded as a round swell. The pattern is pinned to the
 * body behind the lump, so a meal going in never drags the tail's blotches.
 */
const PHASE = 13;

export interface Skin {
  readonly upper: readonly Pt[];
  readonly lower: readonly Pt[];
  /** ≥ 1: how much the skin is stretched there. */
  readonly stretch: readonly number[];
  /** Strip units along the body at each point. */
  readonly u: readonly number[];
}

const INSET = 0.7;
const THIN_SKIN = '#ecdcb8';
const SHADE_EDGE = 'rgba(28,16,14,0.6)';

/** Strip units along the body: `step` px a point, slower where it's stretched, counted from the far end. */
export function patternAlong(stretch: readonly number[], step: number, unit: number): number[] {
  const n = stretch.length;
  const parts = stretch.map((s) => step / unit / s);
  const total = parts.reduce((a, b) => a + b, 0);
  // Slid so a dark saddle, not a pale gap, lies over the lump at rest.
  const far = ((n * step) / unit) - total + PHASE;
  return parts.reduce<{ sum: number; out: number[] }>((acc, p) => ({ sum: acc.sum + p, out: [...acc.out, acc.sum] }), { sum: far, out: [] }).out;
}

function swellShade(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, -SNAKE_W / 2, 0, SNAKE_W / 2);
  g.addColorStop(0, SHADE_EDGE);
  g.addColorStop(0.1, 'rgba(28,16,14,0.16)');
  g.addColorStop(0.26, 'rgba(255,244,214,0.26)');
  g.addColorStop(0.48, 'rgba(255,244,214,0.04)');
  g.addColorStop(0.76, 'rgba(28,16,14,0.26)');
  g.addColorStop(1, SHADE_EDGE);
  return g;
}

const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function drawSkin(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, s: Skin): void {
  const tex = strip.frames[boil % strip.frames.length]!;
  const { res, period } = strip;
  const shade = swellShade(ctx);
  ctx.save();
  const base = ctx.getTransform();
  for (let i = 0; i + 1 < s.upper.length; i++) {
    const [a, b] = [mid(s.upper[i]!, s.lower[i]!), mid(s.upper[i + 1]!, s.lower[i + 1]!)];
    const du = s.u[i + 1]! - s.u[i]!;
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1e-6 || du <= 0) continue;
    // Across from the upper edge to the lower: the strip's own top and bottom.
    const across = { x: (s.lower[i]!.x - s.upper[i]!.x) / (SNAKE_W - 2 * INSET), y: (s.lower[i]!.y - s.upper[i]!.y) / (SNAKE_W - 2 * INSET) };
    const over = du * 0.35;
    const u0 = ((s.u[i]! % period) + period) % period;
    ctx.setTransform(base);
    ctx.transform((b.x - a.x) / du, (b.y - a.y) / du, across.x, across.y, a.x, a.y);
    ctx.drawImage(tex, u0 * res, 0, (du + over) * res, SNAKE_W * res, 0, -SNAKE_W / 2, du + over, SNAKE_W);
    const k = Math.min(1, (s.stretch[i]! - 1) * 1.2);
    if (k <= 0.02) continue;
    ctx.globalAlpha = 0.24 * k;
    ctx.fillStyle = THIN_SKIN;
    ctx.fillRect(0, -SNAKE_W / 2, du * 1.02, SNAKE_W);
    ctx.globalAlpha = k;
    ctx.fillStyle = shade;
    ctx.fillRect(0, -SNAKE_W / 2, du * 1.02, SNAKE_W);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** A ridge pressed through the skin from edge to edge at point `i`: a dark crease with a lit fold beside it. */
export function drawRidge(ctx: CanvasRenderingContext2D, s: Skin, i: number, alpha: number): void {
  const [a, b] = [s.upper[i], s.lower[i]];
  const next = s.upper[Math.min(s.upper.length - 1, i + 1)];
  if (!a || !b || !next || alpha <= 0) return;
  const len = Math.hypot(next.x - a.x, next.y - a.y) || 1;
  const f = { x: (next.x - a.x) / len, y: (next.y - a.y) / len };
  const line = (shift: number, width: number, colour: string): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    const at = (v: number): Pt => {
      const bow = 15 * Math.sin(Math.PI * v) + shift;
      return { x: a.x + (b.x - a.x) * v + f.x * bow, y: a.y + (b.y - a.y) * v + f.y * bow };
    };
    // Fading out as the band turns under.
    for (let k = 0; k < 22; k++) {
      const [p, q] = [at(0.015 + (0.88 * k) / 22), at(0.015 + (0.88 * (k + 1)) / 22)];
      ctx.globalAlpha = alpha * Math.min(1, (22 - k) / 9);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
  };
  ctx.save();
  ctx.lineCap = 'butt';
  line(-7, 8, 'rgba(255,240,206,0.3)');
  line(0, 7, 'rgba(30,17,14,0.3)');
  line(0.8, 2.2, 'rgba(24,13,12,0.62)');
  ctx.restore();
}
