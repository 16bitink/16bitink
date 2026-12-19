// Pen-and-ink strokes drawn as filled ribbons, so one stroke can swell and taper
// (a dip pen pressed harder on the shadow side) without beads at the joins.
import { createRng, noise, rgba } from './core.js';

export const INK = [27, 26, 31];
export const PAPER = [244, 237, 220];

/** Resamples a polyline every `step` px. */
export function resample(pts, step, closed = false) {
  const src = closed ? [...pts, pts[0]] : pts;
  const out = [src[0]];
  let carry = 0;
  for (let i = 1; i < src.length; i++) {
    const a = src[i - 1];
    const b = src[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    let t = step - carry;
    while (t <= len) {
      out.push({ x: a.x + ((b.x - a.x) * t) / len, y: a.y + ((b.y - a.y) * t) / len });
      t += step;
    }
    carry = len - (t - step);
  }
  if (!closed) out.push(src[src.length - 1]);
  return out;
}

/** One pass of Chaikin corner cutting. */
export function chaikin(pts, closed = false) {
  const out = [];
  const n = pts.length;
  const last = closed ? n : n - 1;
  if (!closed) out.push(pts[0]);
  for (let i = 0; i < last; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

function normals(pts, closed) {
  const n = pts.length;
  return pts.map((p, i) => {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: -dy / l, y: dx / l };
  });
}

/**
 * A pen line: `width(i, t)` and `alpha(i, t)` per point (t = 0..1 along).
 * A slow wobble shifts the line sideways so it reads as drawn by hand.
 */
export function inkLine(ctx, pts, opts = {}) {
  if (pts.length < 2) return;
  const { color = INK, closed = false, seed = 1, wobble = 0.5, taper = true } = opts;
  const widthAt = typeof opts.width === 'function' ? opts.width : () => opts.width ?? 1.5;
  const alphaAt = typeof opts.alpha === 'function' ? opts.alpha : () => opts.alpha ?? 1;
  const nrm = normals(pts, closed);
  const n = pts.length;
  const w = pts.map((_, i) => {
    const t = i / (n - 1);
    const ends = closed || !taper ? 1 : Math.min(1, 0.25 + Math.min(t, 1 - t) * 6);
    return Math.max(0.25, widthAt(i, t) * ends);
  });
  const shifted = pts.map((p, i) => {
    const s = (noise(i * 0.09, seed * 3.1, seed) - 0.5) * 2 * wobble;
    return { x: p.x + nrm[i].x * s, y: p.y + nrm[i].y * s };
  });
  // Runs of equal (quantised) alpha are filled as one ribbon each.
  const q = (a) => Math.round(Math.max(0, Math.min(1, a)) * 12) / 12;
  const count = closed ? n + 1 : n;
  const idx = (i) => i % n;
  const A = Array.from({ length: count }, (_, i) => q(alphaAt(idx(i), idx(i) / (n - 1))));
  let s = 0;
  for (let i = 1; i < count; i++) {
    if (A[i] === A[s] && i !== count - 1) continue;
    if (A[s] > 0.02) ribbon(ctx, shifted, nrm, w, s, i, idx, color, A[s]);
    s = i;
  }
}

function ribbon(ctx, pts, nrm, w, i0, i1, idx, color, alpha) {
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath();
  for (let i = i0; i <= i1; i++) {
    const k = idx(i);
    const p = pts[k];
    const h = w[k] / 2;
    if (i === i0) ctx.moveTo(p.x + nrm[k].x * h, p.y + nrm[k].y * h);
    else ctx.lineTo(p.x + nrm[k].x * h, p.y + nrm[k].y * h);
  }
  for (let i = i1; i >= i0; i--) {
    const k = idx(i);
    const p = pts[k];
    const h = w[k] / 2;
    ctx.lineTo(p.x - nrm[k].x * h, p.y - nrm[k].y * h);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A short tapered hair stroke (fur, whiskers, feather barbs). */
export function hair(ctx, x, y, angle, len, width, color, alpha, bend = 0) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const mx = x + dx * len * 0.5 - dy * bend;
  const my = y + dy * len * 0.5 + dx * bend;
  const ex = x + dx * len;
  const ey = y + dy * len;
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  ctx.beginPath();
  const nx = -dy * width * 0.5;
  const ny = dx * width * 0.5;
  ctx.moveTo(x + nx, y + ny);
  ctx.quadraticCurveTo(mx + nx * 0.8, my + ny * 0.8, ex, ey);
  ctx.quadraticCurveTo(mx - nx * 0.8, my - ny * 0.8, x - nx, y - ny);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function fillPoly(ctx, pts, fill) {
  ctx.save();
  ctx.fillStyle = typeof fill === 'string' || fill instanceof CanvasGradient ? fill : rgba(fill);
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function pathOf(ctx, pts) {
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

export function ellipsePts(cx, cy, rx, ry, rot = 0, steps = 40) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return { x: cx + x * c - y * s, y: cy + x * s + y * c };
  });
}

/** Stipple dots clipped to the current clip, density(x, y) in 0..1. */
export function stipple(ctx, box, count, density, r, color, seed) {
  const rng = createRng(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = box.x0 + rng() * (box.x1 - box.x0);
    const y = box.y0 + rng() * (box.y1 - box.y0);
    if (rng() > density(x, y)) continue;
    ctx.fillStyle = rgba(color, 0.45 + rng() * 0.4);
    ctx.beginPath();
    ctx.arc(x, y, r * (0.6 + rng() * 0.8), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
