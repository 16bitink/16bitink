import type { Pt } from '../../../../src/art/pen';
import { blob, hash } from '../../alvin/art/draw';

/** The shock's arcs, the water's rings and splashes. */

/** A jagged bolt from a to b: a soft yellow glow under a white-hot core. `seed` changes its zigzag. */
export function bolt(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, seed: number, power: number, width = 1): void {
  if (power <= 0.01) return;
  const n = 9;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const pts: Pt[] = Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n;
    const j = i === 0 || i === n ? 0 : (hash(seed * 13.1 + i * 7.7) - 0.5) * l * 0.28;
    return { x: a.x + dx * u + nx * j, y: a.y + dy * u + ny * j };
  });
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [w, colour, alpha] of [[22, '255,214,80', 0.18], [10, '255,232,120', 0.45], [3.4, '255,255,236', 1]] as const) {
    ctx.strokeStyle = `rgba(${colour},${alpha * power})`;
    ctx.lineWidth = w * width;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
  }
  // A short fork off the middle.
  const m = pts[Math.floor(n / 2)]!;
  const f = { x: m.x + nx * l * 0.22 * (hash(seed) > 0.5 ? 1 : -1) + dx * 0.12, y: m.y + ny * l * 0.22 + dy * 0.12 };
  ctx.strokeStyle = `rgba(255,248,200,${0.8 * power})`;
  ctx.lineWidth = 2 * width;
  ctx.beginPath();
  ctx.moveTo(m.x, m.y);
  ctx.lineTo((m.x + f.x) / 2 + (hash(seed + 3) - 0.5) * 12, (m.y + f.y) / 2);
  ctx.lineTo(f.x, f.y);
  ctx.stroke();
  ctx.restore();
}

/** A burst of arcs crackling out from a point (the chin on its target), and a glow. */
export function crackle(ctx: CanvasRenderingContext2D, at: Pt, r: number, seed: number, power: number, count = 6): void {
  if (power <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  blob(ctx, at.x, at.y, r * 1.1, r * 1.1, 0, '255,220,110', 0.5 * power);
  ctx.restore();
  for (let i = 0; i < count; i++) {
    const a = hash(seed * 3.3 + i * 1.9) * Math.PI * 2;
    const len = r * (0.5 + 0.7 * hash(seed + i * 5.1));
    bolt(ctx, at, { x: at.x + Math.cos(a) * len, y: at.y + Math.sin(a) * len }, seed * 7 + i, power, 0.6);
  }
}

/** Rings spreading on the water from a point, flattened by perspective. `age` in seconds. */
export function rings(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, colour: string, alpha: number): void {
  ctx.save();
  ctx.lineWidth = Math.max(1.5, size * 0.03);
  for (let k = 0; k < 3; k++) {
    const u = (age * 0.6 + k / 3) % 1;
    ctx.strokeStyle = colour;
    ctx.globalAlpha = alpha * (1 - u) * 0.9;
    ctx.beginPath();
    ctx.ellipse(x, y, size * (0.3 + u), size * (0.3 + u) * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where something breaks the surface: a dark wet ring and a bright lip of water round it. */
export function waterline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, light: string, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(40,26,14,0.55)';
  ctx.beginPath();
  ctx.ellipse(x, y + w * 0.04, w * 0.62, w * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = light;
  ctx.lineWidth = Math.max(2, w * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(x, y, w * 0.55, w * 0.1, 0, Math.PI * 0.05, Math.PI * 0.95);
  ctx.stroke();
  ctx.restore();
}

/** Drops thrown up by a splash, `age` seconds after it. */
export function splash(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, age: number, seed: number, colour: string): void {
  if (age < 0 || age > 0.9) return;
  ctx.save();
  ctx.fillStyle = colour;
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI * (0.15 + 0.7 * hash(seed + i * 2.1));
    const v = size * (1.4 + 1.6 * hash(seed + i * 4.3));
    const px = x + Math.cos(a) * v * age;
    const py = y + Math.sin(a) * v * age + 900 * age * age * (size / 120);
    if (py > y + 6) continue;
    ctx.globalAlpha = 1 - age / 0.9;
    ctx.beginPath();
    ctx.arc(px, py, size * 0.05 * (1 - age * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
