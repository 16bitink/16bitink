import { SNAKE_W } from '../../../src/art/types';
import type { BodyPose, Pt, Strip } from '../sprites';

/**
 * The python's body over the swallowed opossum: laid as the game lays it
 * (sprites.ts drawBody, the strip in thin slices along the spine), but where
 * the skin stretches the whole pattern stretches with it, blotches and
 * scales alike, over a smooth round swell: shaded dark at the edges where
 * the skin curls away, lit along the top, with a pale sheen of thin skin.
 */

const EDGE_INSET = 0.3 / SNAKE_W;
/** The stretched skin's pale cream, showing between the scales where it is thinnest. */
const THIN_SKIN = '#e6dcb4';
const SHADE_EDGE = 'rgba(30,20,12,0.62)';
const SHADE_LIT = 'rgba(255,244,214,0.2)';

function outline(b: BodyPose): Pt[] {
  const n = b.spine.length;
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = b.spine[Math.max(0, i - 1)]!;
    const c = b.spine[Math.min(n - 1, i + 1)]!;
    const len = Math.hypot(a.x - c.x, a.y - c.y) || 1;
    const [nx, ny] = [-(a.y - c.y) / len, (a.x - c.x) / len];
    const half = (b.widths[i]! / 2) * (1 - 2 * EDGE_INSET);
    const p = b.spine[i]!;
    left.push({ x: p.x + nx * half, y: p.y + ny * half });
    right.push({ x: p.x - nx * half, y: p.y - ny * half });
  }
  return [...left, ...right.reverse()];
}

/** The swell's shading across the body, in slice space (y from -SNAKE_W/2 to SNAKE_W/2, the top edge at -SNAKE_W/2). */
function swellShade(ctx: CanvasRenderingContext2D): CanvasGradient {
  const g = ctx.createLinearGradient(0, -SNAKE_W / 2, 0, SNAKE_W / 2);
  g.addColorStop(0, SHADE_EDGE);
  g.addColorStop(0.16, 'rgba(30,20,12,0.2)');
  g.addColorStop(0.34, SHADE_LIT);
  g.addColorStop(0.5, 'rgba(255,244,214,0.04)');
  g.addColorStop(0.78, 'rgba(30,20,12,0.22)');
  g.addColorStop(1, SHADE_EDGE);
  return g;
}

/** `stretch[i]` ≥ 1: how much the skin is stretched at spine point i; the pattern is stretched by the same. */
export function drawStretchedBody(ctx: CanvasRenderingContext2D, strip: Strip, boil: number, b: BodyPose, stretch: readonly number[]): void {
  const n = b.spine.length;
  if (n < 2) return;
  const tex = strip.frames[((boil % strip.frames.length) + strip.frames.length) % strip.frames.length]!;
  const res = strip.res;
  ctx.save();
  ctx.beginPath();
  outline(b).forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const base = ctx.getTransform();
  const shade = swellShade(ctx);
  let u = b.offset ?? 0;
  for (let i = 0; i + 1 < n; i++) {
    const a = b.spine[i]!;
    const c = b.spine[i + 1]!;
    const len = Math.hypot(c.x - a.x, c.y - a.y);
    if (len < 1e-6) continue;
    const s = Math.max(1, (stretch[i]! + stretch[i + 1]!) / 2);
    const du = len / b.along / s;
    const [bx, by] = [(c.x - a.x) / len, (c.y - a.y) / len];
    const across = (b.widths[i]! + b.widths[i + 1]!) / 2 / SNAKE_W;
    const u0 = ((u % strip.period) + strip.period) % strip.period;
    const along = len / du;
    const over = 0.9 / b.along;
    ctx.setTransform(base);
    ctx.transform(bx * along, by * along, by * across, -bx * across, a.x, a.y);
    ctx.drawImage(tex, u0 * res, 0, (du + over) * res, SNAKE_W * res, 0, -SNAKE_W / 2, du + over, SNAKE_W);
    if (s > 1.02) {
      const k = Math.min(1, (s - 1) * 1.4);
      ctx.globalAlpha = Math.min(0.22, 0.5 * (s - 1));
      ctx.fillStyle = THIN_SKIN;
      ctx.fillRect(0, -SNAKE_W / 2, du + over, SNAKE_W);
      ctx.globalAlpha = k;
      ctx.fillStyle = shade;
      ctx.fillRect(0, -SNAKE_W / 2, du + over, SNAKE_W);
      ctx.globalAlpha = 1;
    }
    u += du;
  }
  ctx.restore();
}
