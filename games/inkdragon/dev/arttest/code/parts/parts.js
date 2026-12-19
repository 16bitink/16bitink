// Slot parts drawn in code: ram horns (head), feathered wings and ice crystals (back),
// flame (tail tip). Each takes a growth value: ~0.3 = bud (hatchling), 1 = full, 1.25 = apex.
import { createRng, hex, mix, rgba, shadeOf } from '../lib/core.js';
import { gradU } from '../lib/field.js';
import { ellipsePts, fillPoly, hair, INK, inkLine } from '../lib/ink.js';

function ribbonPolygon(centre, radius) {
  const n = centre.length;
  const left = [];
  const right = [];
  for (let i = 0; i < n; i++) {
    const a = centre[Math.max(0, i - 1)];
    const b = centre[Math.min(n - 1, i + 1)];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    const r = radius(i / (n - 1));
    left.push({ x: centre[i].x - (dy / l) * r, y: centre[i].y + (dx / l) * r });
    right.push({ x: centre[i].x + (dy / l) * r, y: centre[i].y - (dx / l) * r });
  }
  return { left, right, poly: [...left, ...right.reverse()] };
}

function glow(ctx, x, y, r, colour = [255, 214, 120]) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(colour, 0.45));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A ram horn spiralling back from the head top. */
export function drawHorn(ctx, view, root, rh, growth, o = {}) {
  const { far = false, colour = '#d9c193' } = o;
  const s = view.s;
  const len = rh * (0.4 + 3.6 * growth) * s;
  const turn = Math.PI * (0.5 + 1.75 * Math.min(1.15, growth));
  const steps = 48;
  const start = view.px(root);
  let x = start.x + (far ? rh * 0.42 * s : 0);
  let y = start.y + (far ? -rh * 0.04 * s : 0);
  const centre = [{ x, y }];
  const h0 = -Math.PI / 2 - 0.25;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const h = h0 - turn * Math.pow(t, 1.45);
    x += Math.cos(h) * (len / steps);
    y += Math.sin(h) * (len / steps);
    centre.push({ x, y });
  }
  const r0 = rh * (0.13 + 0.1 * Math.min(1.2, growth)) * s;
  const { left, right, poly } = ribbonPolygon(centre, (t) => r0 * (1 - 0.8 * t) + 0.6);
  if (growth > 1.1 && !far) glow(ctx, centre[steps >> 1].x, centre[steps >> 1].y, len * 0.6);
  const base = hex(colour);
  const tone = far ? shadeOf(base, 0.72) : base;
  const g = ctx.createLinearGradient(start.x, start.y - len * 0.4, start.x - len * 0.3, start.y + len * 0.2);
  g.addColorStop(0, rgba(mix(tone, [255, 250, 235], 0.25)));
  g.addColorStop(1, rgba(shadeOf(tone, 0.8)));
  fillPoly(ctx, poly, g);
  ctx.save();
  ctx.beginPath();
  poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  const rr = right.slice().reverse();
  inkLine(ctx, rr, { width: r0 * 0.9, alpha: 0.22, color: shadeOf(tone, 0.5), wobble: 0 });
  // Growth ridges across the horn.
  for (let i = 2; i < steps; i += 2) {
    const a = left[i];
    const b = rr[i];
    const m = { x: (a.x + b.x) / 2 + (centre[i + 1].x - centre[i].x) * 0.8, y: (a.y + b.y) / 2 + (centre[i + 1].y - centre[i].y) * 0.8 };
    inkLine(ctx, [a, m, b], { width: 0.8 * view.line, alpha: 0.55, color: shadeOf(tone, 0.45), wobble: 0.1 });
  }
  inkLine(ctx, left.slice(4, steps - 6), { width: 1.4 * view.line, alpha: 0.5, color: [255, 250, 235], wobble: 0.3 });
  ctx.restore();
  inkLine(ctx, poly, { closed: true, width: 1.7 * view.line, wobble: 0.35 });
}

/** Short fur strokes over a part's root so it grows out of the coat instead of sitting on it. */
export function furCollar(ctx, view, root, rh, colour, seed = 2) {
  const rng = createRng(seed);
  const p = view.px(root);
  const r = rh * 0.24 * view.s;
  const fur = hex(colour);
  for (let i = 0; i < 34; i++) {
    const x = p.x + (rng() - 0.5) * r * 2.6;
    const y = p.y + r * (0.3 + rng() * 0.6);
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.1;
    hair(ctx, x, y, a, r * (0.6 + rng() * 0.6), 3 * view.line, mix(fur, [255, 255, 255], rng() * 0.2), 0.97, (rng() - 0.5) * 2);
    if (i % 4 === 0) hair(ctx, x, y, a, r * 0.7, 0.7 * view.line, INK, 0.55, 0.5);
  }
}

/** A flame burning at the tail tip (or any point), licking upward. */
export function drawFlame(ctx, view, at, size, growth, seed = 3) {
  const s = view.s;
  const p = view.px(at);
  const F = size * (0.5 + 0.75 * growth) * s;
  const rng = createRng(seed);
  if (growth > 1.1) glow(ctx, p.x, p.y - F * 0.5, F * 1.3, [255, 170, 80]);
  const tongues = [
    { a: -0.35, l: 0.7 }, { a: -0.15, l: 1.0 }, { a: 0.05, l: 0.8 }, { a: 0.25, l: 0.62 }, { a: -0.55, l: 0.5 },
  ];
  const layers = [
    { k: 1, c: [226, 84, 44], line: true },
    { k: 0.74, c: [242, 136, 46] },
    { k: 0.48, c: [249, 196, 80] },
    { k: 0.26, c: [253, 236, 170] },
  ];
  for (const layer of layers) {
    for (const t of tongues) {
      const L = F * t.l * layer.k * (0.9 + rng() * 0.2);
      const W = F * 0.24 * layer.k;
      const ang = -Math.PI / 2 + t.a - 0.25;
      const centre = Array.from({ length: 18 }, (_, i) => {
        const u = i / 17;
        const sway = Math.sin(u * 5 + t.a * 9) * W * 0.35 * u;
        return { x: p.x + Math.cos(ang) * L * u - Math.sin(ang) * sway - u * u * F * 0.18, y: p.y + Math.sin(ang) * L * u + Math.cos(ang) * sway };
      });
      const { poly } = ribbonPolygon(centre, (u) => W * Math.pow(Math.sin(Math.PI * Math.min(1, 0.25 + u * 0.85)), 0.8) * (1 - u * 0.75) + 0.3);
      fillPoly(ctx, poly, rgba(layer.c, 0.93));
      if (layer.line) inkLine(ctx, poly, { closed: true, width: 0.9 * view.line, alpha: 0.55, wobble: 0.2, color: [120, 40, 20] });
    }
  }
  // Embers.
  for (let i = 0; i < 3 + Math.round(growth * 2); i++) {
    const ex = p.x - F * (0.1 + rng() * 0.5);
    const ey = p.y - F * (0.9 + rng() * 0.6);
    const r = F * (0.012 + rng() * 0.018) + 0.6;
    const drop = ellipsePts(ex, ey, r, r * 2.2, -0.4, 14);
    fillPoly(ctx, drop, rgba([238, 110, 45], 0.85));
  }
}

function feather(ctx, view, base, angle, len, width, fill, o = {}) {
  const centre = Array.from({ length: 14 }, (_, i) => {
    const u = i / 13;
    const bend = (o.bend ?? 0.12) * len * u * u;
    return { x: base.x + Math.cos(angle) * len * u - Math.sin(angle) * bend, y: base.y + Math.sin(angle) * len * u + Math.cos(angle) * bend };
  });
  const prof = (u) => (u < 0.15 ? 0.45 + (0.55 * u) / 0.15 : u < 0.78 ? 1 : Math.sqrt(Math.max(0, 1 - ((u - 0.78) / 0.22) ** 2)));
  const { poly } = ribbonPolygon(centre, (u) => width * prof(u) + 0.3);
  fillPoly(ctx, poly, rgba(fill));
  ctx.save();
  ctx.beginPath();
  poly.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip();
  fillPoly(ctx, ribbonPolygon(centre, (u) => width * 0.5 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.95))).right.concat(centre.slice().reverse()), rgba(shadeOf(fill, 0.8), 0.6));
  for (let i = 3; i < 13; i += 2) {
    const c = centre[i];
    hair(ctx, c.x, c.y, angle + 0.9, width * 0.9, 0.5 * view.line, shadeOf(fill, 0.55), 0.45);
  }
  ctx.restore();
  inkLine(ctx, centre.slice(0, 12), { width: 0.7 * view.line, alpha: 0.6, color: shadeOf(fill, 0.45), wobble: 0.1 });
  inkLine(ctx, poly, { closed: true, width: (o.line ?? 1.2) * view.line, wobble: 0.2 });
}

/** A small feathered wing on the back: primaries, coverts and a scapular row. */
export function drawWing(ctx, view, at, size, growth, o = {}) {
  const { far = false, colours = ['#7f8fa8', '#eee3cf'] } = o;
  const s = view.s;
  const p = view.px(at);
  const S = size * (0.35 + 0.75 * growth) * s;
  const dark = far ? 0.75 : 1;
  const prim = hex(colours[0]).map((v) => v * dark);
  const cov = hex(colours[1]).map((v) => v * dark);
  const shift = far ? { x: S * 0.25, y: -S * 0.08 } : { x: 0, y: 0 };
  const base = { x: p.x + shift.x, y: p.y + shift.y };
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const ang = -Math.PI + 0.25 + t * 1.05;
    const len = S * (0.8 + 0.45 * Math.sin(Math.PI * (0.25 + t * 0.7)));
    const b = { x: base.x - t * S * 0.05, y: base.y - t * S * 0.12 };
    feather(ctx, view, b, ang, len, S * 0.12, prim, { bend: -0.12 });
  }
  for (let i = 0; i < 5; i++) {
    const t = i / 4;
    const ang = -Math.PI + 0.35 + t * 1.0;
    feather(ctx, view, { x: base.x + S * 0.05, y: base.y - S * 0.02 - t * S * 0.06 }, ang, S * (0.48 + 0.12 * Math.sin(Math.PI * t)), S * 0.15, cov, { bend: -0.08 });
  }
  // The rounded wrist / scapular cap.
  const cap = ellipsePts(base.x - S * 0.06, base.y - S * 0.08, S * 0.2, S * 0.13, -0.5, 30);
  fillPoly(ctx, cap, rgba(cov));
  for (let k = 0; k < 4; k++) inkLine(ctx, [{ x: base.x - S * (0.2 - k * 0.07), y: base.y - S * 0.02 }, { x: base.x - S * (0.17 - k * 0.07), y: base.y - S * 0.13 }], { width: 0.7 * view.line, alpha: 0.4 });
  inkLine(ctx, cap, { closed: true, width: 1.3 * view.line, wobble: 0.2 });
}

/** A row of ice crystals growing along the back (follows the body's top contour). */
export function drawIce(ctx, view, back, growth, seed = 5, colour = '#cfe3f1') {
  const rng = createRng(seed);
  const s = view.s;
  const ice = hex(colour);
  const count = 5;
  const items = [];
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const x = back.x0 + (back.x1 - back.x0) * t;
    let y = back.yTop;
    while (y < back.yBot && back.sdf(x, y) > 0) y += 0.4;
    const g = gradU(back.sdf, x, y);
    const big = Math.sin(Math.PI * (0.2 + t * 0.7));
    const h = (5 + 12 * big) * (0.35 + 0.75 * growth) * (0.8 + rng() * 0.4);
    items.push({ x, y: y + 1.5, a: Math.atan2(-g.y, -g.x) - Math.PI - 0.25 + (rng() - 0.5) * 0.35, h, w: h * 0.34 });
    if (growth > 0.6 && rng() > 0.3) items.push({ x: x + 2.5, y: y + 2, a: Math.atan2(-g.y, -g.x) - Math.PI + 0.25, h: h * 0.55, w: h * 0.22 });
  }
  if (growth > 1.1) {
    const mid = view.px({ x: (back.x0 + back.x1) / 2, y: back.yTop });
    glow(ctx, mid.x, mid.y, (back.x1 - back.x0) * s * 0.7, [200, 230, 255]);
  }
  items.sort((a, b) => a.h - b.h).reverse();
  for (const it of items) {
    const b = view.px({ x: it.x, y: it.y });
    const ax = Math.cos(it.a);
    const ay = Math.sin(it.a);
    const nx = -ay;
    const ny = ax;
    const H = it.h * s;
    const W = it.w * s;
    const at = (u, v) => ({ x: b.x + ax * H * u + nx * W * v, y: b.y + ay * H * u + ny * W * v });
    const shape = [at(0, -0.5), at(0.72, -0.5), at(1, 0), at(0.72, 0.5), at(0, 0.5)];
    fillPoly(ctx, shape, rgba(ice, 0.95));
    fillPoly(ctx, [at(0, -0.5), at(0.72, -0.5), at(1, 0), at(0.05, 0.02)], rgba(mix(ice, [255, 255, 255], 0.6), 0.9));
    fillPoly(ctx, [at(0, 0.5), at(0.72, 0.5), at(1, 0), at(0.05, 0.02)], rgba(shadeOf(ice, 0.8), 0.85));
    inkLine(ctx, [at(0.05, 0.02), at(1, 0)], { width: 0.6 * view.line, alpha: 0.6, color: shadeOf(ice, 0.45), wobble: 0 });
    inkLine(ctx, [at(0.15, -0.3), at(0.62, -0.3)], { width: 1.1 * view.line, alpha: 0.9, color: [255, 255, 255], wobble: 0 });
    inkLine(ctx, shape, { closed: true, width: 1.3 * view.line, wobble: 0.15 });
  }
}

export { INK };
