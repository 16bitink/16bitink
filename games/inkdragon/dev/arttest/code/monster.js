// drawMonster: one call draws a whole monster from its spec, back to front.
import { byStage, rgba } from './lib/core.js';
import { renderPiece } from './lib/field.js';
import { ellipsePts, fillPoly, inkLine } from './lib/ink.js';
import { buildCat } from './families/cat.js';
import { buildFrog } from './families/frog.js';
import { drawFlame, drawHorn, drawIce, drawWing, furCollar } from './parts/parts.js';

const GROWTH = [0.3, 0.65, 1.0, 1.25];
const SIZE = [0.78, 0.9, 1.0, 1.15];
const BUILDERS = { cat: buildCat, frog: buildFrog };

export function makeView(ox, oy, s) {
  return { ox, oy, s, line: Math.max(0.65, Math.min(1.25, 0.55 + s * 0.22)), px: (p) => ({ x: ox + p.x * s, y: oy + p.y * s }) };
}

function groundShadow(ctx, view, x0, x1) {
  const a = view.px({ x: x0, y: 0 });
  const b = view.px({ x: x1, y: 0 });
  const cx = (a.x + b.x) / 2;
  const rx = (b.x - a.x) / 2;
  const sh = ellipsePts(cx, a.y, rx, rx * 0.09, 0, 40);
  fillPoly(ctx, sh, rgba([120, 105, 90], 0.16));
  for (let i = -3; i <= 3; i++) {
    const y = a.y + i * rx * 0.02;
    const w = rx * Math.sqrt(1 - (i / 4) ** 2) * 0.8;
    inkLine(ctx, [{ x: cx - w, y }, { x: cx + w, y }], { width: 0.6 * view.line, alpha: 0.18, wobble: 0.3, seed: i + 9 });
  }
}

/** Draws `spec` with its ground point at (gx, gy) px, `s` px per unit. Returns the model. */
export function drawMonster(ctx, spec, gx, gy, s) {
  const stage = spec.stage;
  const view = makeView(gx, gy, s * byStage(SIZE, stage) * (spec.size ?? 1));
  const growth = byStage(GROWTH, stage);
  const m = BUILDERS[spec.family](spec);
  const parts = spec.parts ?? {};
  const a = m.anchors;
  const pal = spec.palette;
  const hooks = new Map();
  const hook = (name, when, fn) => hooks.set(`${when}:${name}`, [...(hooks.get(`${when}:${name}`) ?? []), fn]);
  if (parts.back === 'wings') {
    hook(m.firstBody, 'before', () => drawWing(ctx, view, a.withers, a.size * 1.9, growth, { far: true, colours: pal.wing }));
    hook(m.lastBody, 'after', () => drawWing(ctx, view, { x: a.withers.x - 3, y: a.withers.y + 2 }, a.size * 1.9, growth, { colours: pal.wing }));
  }
  if (parts.back === 'ice') hook(m.lastBody, 'after', () => drawIce(ctx, view, a.back, growth, spec.seed, pal.ice));
  if (parts.back === 'flame') hook(m.lastBody, 'after', () => drawFlame(ctx, view, a.ridge, a.size * 1.1, growth, spec.seed));
  if (parts.tail === 'flame' && a.tailTip) hook('tail', 'after', () => drawFlame(ctx, view, a.tailTip, a.tailTip.r * 5.5, growth, spec.seed));
  if (parts.head === 'horns') {
    hook(m.firstHead, 'before', () => drawHorn(ctx, view, a.headTop, a.rh, growth, { far: true, colour: pal.horn }));
    // The near horn goes under the head piece when there is one, so its root grows out of the fur.
    if (m.headPiece) hook(m.headPiece, 'before', () => drawHorn(ctx, view, a.headTop, a.rh, growth, { colour: pal.horn }));
  }
  groundShadow(ctx, view, m.shadow[0], m.shadow[1]);
  for (const piece of m.pieces) {
    for (const fn of hooks.get(`before:${piece.name}`) ?? []) fn();
    renderPiece(ctx, piece, view);
    for (const fn of hooks.get(`after:${piece.name}`) ?? []) fn();
  }
  m.face(ctx, view);
  if (parts.head === 'horns' && !m.headPiece) {
    drawHorn(ctx, view, a.headTop, a.rh, growth, { colour: pal.horn });
    furCollar(ctx, view, a.headTop, a.rh * (0.6 + 0.4 * growth), pal.fur ?? pal.skin, spec.seed);
  }
  return m;
}
