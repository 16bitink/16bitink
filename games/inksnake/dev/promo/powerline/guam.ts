import { createRng } from '../../../src/logic/rng';
import { normals } from '../../../src/art/kit';
import { makeCanvas } from '../../../src/art/pen';
import { rgba } from '../../../src/art/wash';
import { spineOf } from '../pythonbear/python';
import type { Pt } from '../sprites';
import { soft } from './pole';

/**
 * Guam at dusk, from the sea at a slant: the island's own outline (long,
 * pinched at the waist by the two bays, Orote's hook on the west and the
 * wide northern plateau), dark land under an orange-violet sky, the warm
 * dots of houses along its coasts; in front, a power line from a pole at
 * the right with slender brown tree snakes on it. Screen px (no camera).
 */
const OUTLINE_KM: readonly (readonly [number, number])[] = [
  [26, 45.6], [21.5, 37.6], [19.4, 32.1], [19.4, 29.9], [14, 26.3], [7.5, 25.4], [4.3, 24.9], [4.3, 21], [0, 22.1], [0.6, 21], [3.8, 16.6], [2.7, 11.1],
  [4.3, 6.6], [4.3, 0], [8.6, 0.6], [14.5, 3.3], [16.7, 10], [15.6, 16.6], [18.3, 20.5], [24.7, 24.3], [30.1, 30.9], [32.3, 34], [35.9, 39.2], [31, 44.5],
];
const AXIS = (() => {
  const dx = 22;
  const dy = 44;
  const l = Math.hypot(dx, dy);
  return { x: dx / l, y: dy / l };
})();
const CENTRE = { x: 17, y: 22.5 };
const ISLAND = { x: 540, y: 905, k: 18, squash: 0.42 } as const;

/** A point in km (east, north) on screen: the long axis across the frame, north on the left, seen at a slant. */
function project(x: number, y: number): Pt {
  const px = x - CENTRE.x;
  const py = y - CENTRE.y;
  const along = px * AXIS.x + py * AXIS.y;
  const across = px * AXIS.y - py * AXIS.x;
  return { x: ISLAND.x - along * ISLAND.k, y: ISLAND.y + across * ISLAND.k * ISLAND.squash };
}
export const ISLAND_OUTLINE: readonly Pt[] = (() => {
  const pts = OUTLINE_KM.map(([x, y]) => project(x, y));
  return spineOf([...pts, pts[0]!], 6);
})();

function inside(poly: readonly Pt[], p: Pt): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]!;
    const b = poly[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

/** The houses' lights: mostly near the coasts, thickest round the middle (the bays). */
export const HOUSES: readonly (Pt & { readonly r: number })[] = (() => {
  const rng = createRng(1606);
  const out: (Pt & { r: number })[] = [];
  let guard = 0;
  while (out.length < 120 && guard++ < 6000) {
    const q = ISLAND_OUTLINE[Math.floor(rng() * ISLAND_OUTLINE.length)]!;
    const p = { x: q.x + (rng() - 0.5) * 60, y: q.y + (rng() - 0.5) * 24 };
    const mid = 1 - Math.min(1, Math.abs(p.x - ISLAND.x) / 420);
    if (rng() > 0.35 + 0.65 * mid) continue;
    if (inside(ISLAND_OUTLINE, p)) out.push({ ...p, r: 2.4 + rng() * 2.2 });
  }
  return out;
})();

/** The sky, sea and island, baked once. */
export function paintGuam(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(1080, 1920);
  const sky = ctx.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#23284f');
  sky.addColorStop(0.4, '#4d3f6e');
  sky.addColorStop(0.75, '#b0607a');
  sky.addColorStop(1, '#f0a061');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1080, 900);
  const sea = ctx.createLinearGradient(0, 860, 0, 1920);
  sea.addColorStop(0, '#c77d6c');
  sea.addColorStop(0.12, '#5b4a6e');
  sea.addColorStop(1, '#141a33');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 860, 1080, 1060);
  soft(ctx, 760, 870, 260, 60, '#ffd39a', 0.6);
  const rng = createRng(31);
  for (let i = 0; i < 18; i++) soft(ctx, rng() * 1080, 140 + rng() * 600, 140 + rng() * 160, 26 + rng() * 20, rng() < 0.5 ? '#f3a07a' : '#6c4f7e', 0.3);
  // Sun glints on the water.
  ctx.strokeStyle = 'rgba(255,200,150,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const y = 960 + rng() * 500;
    const x = 760 + (rng() - 0.5) * (120 + (y - 900) * 0.8);
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + 14, y);
    ctx.stroke();
  }
  // The island: dark land, a lit rim on its sunward side, the southern hills raised.
  ctx.save();
  ctx.beginPath();
  ISLAND_OUTLINE.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  const land = ctx.createLinearGradient(0, 850, 0, 960);
  land.addColorStop(0, '#3c3a4e');
  land.addColorStop(1, '#1d1d2c');
  ctx.fillStyle = land;
  ctx.fill();
  ctx.clip();
  soft(ctx, 840, 900, 160, 40, '#4c4058', 0.8);
  soft(ctx, 300, 890, 220, 40, '#2b3640', 0.6);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = '#120f1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ISLAND_OUTLINE.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // Hills along the south (right) seen against the sky.
  ctx.save();
  ctx.fillStyle = '#26243a';
  ctx.beginPath();
  ctx.moveTo(640, 905);
  ctx.quadraticCurveTo(700, 860, 760, 878);
  ctx.quadraticCurveTo(800, 846, 860, 872);
  ctx.quadraticCurveTo(910, 884, 950, 905);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return canvas;
}

export function drawHouses(ctx: CanvasRenderingContext2D, light: (x: number) => number): void {
  for (const h of HOUSES) {
    const k = light(h.x);
    if (k <= 0.02) {
      soft(ctx, h.x, h.y, h.r * 1.2, h.r * 1.2, '#0c0c14', 0.6);
      continue;
    }
    soft(ctx, h.x, h.y, h.r * 4, h.r * 3, '#ffcf7a', 0.35 * k);
    ctx.fillStyle = rgba('#fff0c2', k);
    ctx.beginPath();
    ctx.arc(h.x, h.y, h.r * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The power line in front: a pole on the right and two wires sagging across. */
export const GUAM_LINE = (x: number, i: number): number => 1150 + i * 64 + 0.00022 * (x - 420) ** 2 - 0.05 * x;

export function drawLine(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = '#17131f';
  ctx.beginPath();
  ctx.moveTo(918, 1920);
  ctx.lineTo(930, 1060);
  ctx.lineTo(958, 1060);
  ctx.lineTo(972, 1920);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(860, 1090, 180, 16);
  ctx.strokeStyle = 'rgba(255,170,120,0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(931, 1062);
  ctx.lineTo(919, 1920);
  ctx.stroke();
  for (const i of [0, 1]) {
    ctx.strokeStyle = '#0f0c16';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let x = -20; x <= 1100; x += 20) (x === -20 ? ctx.moveTo(x, GUAM_LINE(x, i)) : ctx.lineTo(x, GUAM_LINE(x, i)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,170,120,0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();
}

/** The brown tree snake's colours: pale tan-brown, faint darker cross-bands, a cream belly edge. */
const TREE = {
  ink: '#1a120a', body: '#b4966a', back: '#d6bd8e', belly: '#eadcb6', band: 'rgba(104,74,44,0.42)',
  head: '#bd9f72', crown: '#94744c', iris: '#d9a648', irisDeep: '#8a5a1e', pupil: '#0a0705',
} as const;

function trace(ctx: CanvasRenderingContext2D, pts: readonly Pt[]): void {
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
}

/** The head: broad and flat, much wider than the thin neck, a big eye with an upright pupil. Faces +x at the origin, `w` the body's width. */
function treeSnakeHead(ctx: CanvasRenderingContext2D, w: number): void {
  const L = w * 2.3;
  const H = w * 0.82;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, -w * 0.42);
  ctx.bezierCurveTo(L * 0.15, -H * 1.12, L * 0.62, -H * 1.05, L * 0.92, -H * 0.55);
  ctx.bezierCurveTo(L * 1.04, -H * 0.3, L * 1.04, H * 0.3, L * 0.92, H * 0.5);
  ctx.bezierCurveTo(L * 0.62, H * 0.98, L * 0.15, H * 1.05, -w * 0.3, w * 0.42);
  ctx.closePath();
  ctx.fillStyle = TREE.head;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = TREE.crown;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(-w, -H * 1.2, L * 1.2, H * 0.75);
  ctx.globalAlpha = 1;
  ctx.fillStyle = TREE.belly;
  ctx.fillRect(-w, H * 0.35, L * 1.2, H);
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = TREE.ink;
  ctx.stroke();
  // The big eye: gold, an upright cat's pupil, a catchlight.
  const ex = L * 0.6;
  const ey = -H * 0.28;
  const er = w * 0.42;
  ctx.fillStyle = TREE.ink;
  ctx.beginPath();
  ctx.arc(ex, ey, er + 2, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(ex - er * 0.2, ey - er * 0.2, 1, ex, ey, er);
  g.addColorStop(0, TREE.iris);
  g.addColorStop(1, TREE.irisDeep);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(ex, ey, er, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = TREE.pupil;
  ctx.beginPath();
  ctx.ellipse(ex, ey, er * 0.24, er * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,248,230,0.95)';
  ctx.beginPath();
  ctx.arc(ex - er * 0.35, ey - er * 0.4, er * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Nostril and mouth line.
  ctx.fillStyle = TREE.ink;
  ctx.beginPath();
  ctx.arc(L * 0.93, -H * 0.12, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.6;
  trace(ctx, [{ x: L * 0.97, y: H * 0.18 }, { x: L * 0.55, y: H * 0.34 }, { x: L * 0.2, y: H * 0.3 }]);
  ctx.stroke();
}

/** A slender brown tree snake along a spine (head first), `w` its width: pale tan-brown, faint cross-bands, a big head with a big eye. */
export function drawTreeSnake(ctx: CanvasRenderingContext2D, knots: readonly Pt[], w: number, alpha: number): void {
  if (alpha <= 0) return;
  const spine = spineOf(knots, 3);
  const n = normals(spine);
  const half = (i: number): number => {
    const u = i / (spine.length - 1);
    // A thin neck behind the head, the body, then a long whip of a tail.
    return (w / 2) * (u < 0.06 ? 0.62 + 6.3 * u : u > 0.55 ? 1 - 0.88 * ((u - 0.55) / 0.45) : 1);
  };
  const left = spine.map((p, i) => ({ x: p.x + n[i]!.x * half(i), y: p.y + n[i]!.y * half(i) }));
  const right = spine.map((p, i) => ({ x: p.x - n[i]!.x * half(i), y: p.y - n[i]!.y * half(i) }));
  const shape = [...left, ...[...right].reverse()];
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineJoin = 'round';
  trace(ctx, shape);
  ctx.closePath();
  ctx.lineWidth = 3.4;
  ctx.strokeStyle = TREE.ink;
  ctx.stroke();
  ctx.fillStyle = TREE.body;
  ctx.fill();
  ctx.clip();
  // Faint darker cross-bands, close set.
  ctx.strokeStyle = TREE.band;
  ctx.lineWidth = w * 0.42;
  for (let i = 9; i < spine.length - 4; i += 9) {
    const p = spine[i]!;
    trace(ctx, [{ x: p.x + n[i]!.x * w, y: p.y + n[i]!.y * w }, { x: p.x - n[i]!.x * w, y: p.y - n[i]!.y * w }]);
    ctx.stroke();
  }
  // The pale lit back and the cream belly edge.
  ctx.lineCap = 'round';
  ctx.strokeStyle = TREE.back;
  ctx.globalAlpha *= 0.8;
  ctx.lineWidth = w * 0.3;
  trace(ctx, left);
  ctx.stroke();
  ctx.strokeStyle = TREE.belly;
  ctx.lineWidth = w * 0.26;
  trace(ctx, right);
  ctx.stroke();
  ctx.restore();
  const h = spine[0]!;
  const d = spine[3]!;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(h.x, h.y);
  ctx.rotate(Math.atan2(h.y - d.y, h.x - d.x));
  treeSnakeHead(ctx, w);
  ctx.restore();
}
