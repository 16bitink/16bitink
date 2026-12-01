import { createRng } from '../../../src/logic/rng';
import { clamp01 } from '../short';

/** Small painted effects: sand kicked up, a dust puff, the snip's pop, a burrow's mouth, the light over a shot. */

/** Sand flicked back from a digging paw at (x, y), towards −x (or +x if `dir` is 1): `k` 0..1 how hard. */
export function sandSpray(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, dir = -1, scale = 1): void {
  if (k <= 0) return;
  const rng = createRng(7);
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const phase = (t * 2.6 + rng()) % 1;
    const vx = (60 + rng() * 140) * dir * scale;
    const vy = -(90 + rng() * 120) * scale;
    const px = x + vx * phase;
    const py = y + vy * phase + 260 * scale * phase * phase;
    ctx.globalAlpha = k * (1 - phase) * 0.85;
    ctx.fillStyle = rng() < 0.5 ? '#c86a38' : '#e79a5e';
    ctx.beginPath();
    ctx.arc(px, py, (2 + rng() * 3.5) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A soft puff of red dust spreading from (x, y): `u` 0 .. 1 over its life. */
export function dustPuff(ctx: CanvasRenderingContext2D, x: number, y: number, u: number, size: number): void {
  if (u <= 0 || u >= 1) return;
  const rng = createRng(11);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + rng() * Math.PI;
    const d = size * (0.3 + u * (0.7 + rng() * 0.5));
    const r = size * (0.25 + 0.35 * u) * (0.7 + rng() * 0.5);
    const g = ctx.createRadialGradient(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.4, 0, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.4, r);
    g.addColorStop(0, `rgba(226,150,98,${0.55 * (1 - u)})`);
    g.addColorStop(1, 'rgba(226,150,98,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x + Math.cos(a) * d - r, y + Math.sin(a) * d * 0.4 - r, r * 2, r * 2);
  }
  ctx.restore();
}

/** The snip: a quick burst of short ink strokes and a white flash round (x, y), `k` 0..1. */
export function snipPop(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, size: number): void {
  if (k <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, `rgba(255,250,235,${0.9 * k})`);
  g.addColorStop(1, 'rgba(255,250,235,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.strokeStyle = `rgba(30,18,10,${k})`;
  ctx.lineCap = 'round';
  ctx.lineWidth = size * 0.07;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const r0 = size * (0.45 + 0.25 * (1 - k));
    const r1 = r0 + size * 0.35 * k;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

/** A burrow's mouth on the sand: a dark hole with a lit mound of thrown-out sand behind it. */
export function burrow(ctx: CanvasRenderingContext2D, x: number, y: number, w: number): void {
  ctx.save();
  const mound = ctx.createRadialGradient(x, y - w * 0.08, w * 0.1, x, y, w * 0.85);
  mound.addColorStop(0, 'rgba(236,160,100,0.9)');
  mound.addColorStop(1, 'rgba(236,160,100,0)');
  ctx.fillStyle = mound;
  ctx.beginPath();
  ctx.ellipse(x, y - w * 0.05, w * 0.85, w * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  const hole = ctx.createRadialGradient(x, y + w * 0.04, 0, x, y, w * 0.5);
  hole.addColorStop(0, '#1a0904');
  hole.addColorStop(0.75, '#3c160a');
  hole.addColorStop(1, 'rgba(90,40,20,0.6)');
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, w * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,16,6,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.5, w * 0.17, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();
}

/** A wash of light (or shade) over the whole frame. */
export function wash(ctx: CanvasRenderingContext2D, colour: string, alpha: number, mode: GlobalCompositeOperation = 'source-over'): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = mode;
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = colour;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.restore();
}

/** The edges darkened, the middle left alone. */
export function vignette(ctx: CanvasRenderingContext2D, cx: number, cy: number, alpha: number): void {
  const v = ctx.createRadialGradient(cx, cy, 420, cx, cy, 1300);
  v.addColorStop(0, 'rgba(30,10,4,0)');
  v.addColorStop(1, `rgba(30,10,4,${alpha})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1080, 1920);
}
