import { INK } from '../../../src/art/palette';
import { createRng } from '../../../src/logic/rng';
import type { Pt } from '../sprites';

/**
 * What stands in the backyard, drawn in ground space (a point (gx, gy) of the
 * ground tile maps to the screen through `at`): the wooden fence along the
 * back, with a porch light on it, and clumps of saw palmetto: fans of stiff
 * blue-green blades. Pen-and-ink: dark outlines over flat washes.
 */
export type ToScreen = (gx: number, gy: number) => Pt;

/** The fence's foot, and how high it stands, ground units. */
export const FENCE_Y = 600;
const FENCE_H = 900;
const PLANK = 70;
/** Where the porch light hangs on the fence, ground units. */
export const LAMP = { x: 360, y: FENCE_Y - 330 } as const;

const WOOD = ['#8d7a5c', '#9a8665', '#85715a', '#a08c6c', '#7f6c52'] as const;

function plank(ctx: CanvasRenderingContext2D, x0: number, w: number, top: number, bottom: number, tone: string, zoom: number, seed: number): void {
  ctx.fillStyle = tone;
  ctx.fillRect(x0, top, w, bottom - top);
  ctx.strokeStyle = 'rgba(40,28,16,0.35)';
  ctx.lineWidth = Math.max(1, 2 * zoom);
  const rng = createRng(seed);
  for (let i = 0; i < 4; i++) {
    const x = x0 + w * (0.2 + 0.2 * i) + (rng() - 0.5) * 3 * zoom;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.bezierCurveTo(x + 4 * zoom, top + (bottom - top) * 0.3, x - 4 * zoom, top + (bottom - top) * 0.6, x + 2 * zoom, bottom);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 3.5 * zoom);
  ctx.strokeRect(x0, top, w, bottom - top);
}

export function drawFence(ctx: CanvasRenderingContext2D, at: ToScreen, zoom: number, from: number, to: number): void {
  const foot = at(0, FENCE_Y).y;
  const top = at(0, FENCE_Y - FENCE_H).y;
  const [i0, i1] = [Math.floor(from / PLANK), Math.ceil(to / PLANK)];
  ctx.save();
  ctx.lineJoin = 'round';
  for (let i = i0; i <= i1; i++) {
    const x = at(i * PLANK, 0).x;
    plank(ctx, x, PLANK * zoom, top, foot, WOOD[((i % 5) + 5) % 5]!, zoom, 700 + i);
  }
  // The rails across, and the shadow where the fence meets the grass.
  for (const k of [0.3, 0.72]) {
    const y = foot - (k === 0.3 ? 130 : 420) * zoom;
    ctx.fillStyle = '#6b5a42';
    ctx.fillRect(at(i0 * PLANK, 0).x, y, (i1 - i0 + 1) * PLANK * zoom, 46 * zoom);
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 3 * zoom);
    ctx.strokeRect(at(i0 * PLANK, 0).x, y, (i1 - i0 + 1) * PLANK * zoom, 46 * zoom);
  }
  const g = ctx.createLinearGradient(0, foot, 0, foot + 90 * zoom);
  g.addColorStop(0, 'rgba(10,14,8,0.55)');
  g.addColorStop(1, 'rgba(10,14,8,0)');
  ctx.fillStyle = g;
  ctx.fillRect(at(i0 * PLANK, 0).x, foot, (i1 - i0 + 1) * PLANK * zoom, 90 * zoom);
  ctx.restore();
}

/** The porch light: a black lantern bracketed to the fence, its glass lit. */
export function drawLantern(ctx: CanvasRenderingContext2D, at: ToScreen, zoom: number): void {
  const c = at(LAMP.x, LAMP.y);
  const k = zoom;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#1c1812';
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 3 * k);
  ctx.beginPath();
  ctx.moveTo(c.x - 34 * k, c.y - 70 * k);
  ctx.lineTo(c.x + 34 * k, c.y - 70 * k);
  ctx.lineTo(c.x + 48 * k, c.y - 44 * k);
  ctx.lineTo(c.x - 48 * k, c.y - 44 * k);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const glass = ctx.createLinearGradient(0, c.y - 44 * k, 0, c.y + 56 * k);
  glass.addColorStop(0, '#fff6c8');
  glass.addColorStop(1, '#f6c35a');
  ctx.fillStyle = glass;
  ctx.fillRect(c.x - 38 * k, c.y - 44 * k, 76 * k, 100 * k);
  ctx.strokeRect(c.x - 38 * k, c.y - 44 * k, 76 * k, 100 * k);
  ctx.beginPath();
  ctx.moveTo(c.x, c.y - 44 * k);
  ctx.lineTo(c.x, c.y + 56 * k);
  ctx.moveTo(c.x - 38 * k, c.y + 6 * k);
  ctx.lineTo(c.x + 38 * k, c.y + 6 * k);
  ctx.stroke();
  ctx.fillStyle = '#1c1812';
  ctx.fillRect(c.x - 44 * k, c.y + 56 * k, 88 * k, 16 * k);
  ctx.strokeRect(c.x - 44 * k, c.y + 56 * k, 88 * k, 16 * k);
  ctx.restore();
}

/** The warm pool of the porch light, laid over the night: on the fence and spilling over the grass. */
export function drawLightPool(ctx: CanvasRenderingContext2D, at: ToScreen, zoom: number, alpha: number): void {
  if (alpha <= 0) return;
  const c = at(LAMP.x, LAMP.y);
  const foot = at(LAMP.x, FENCE_Y + 260);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = alpha;
  const up = ctx.createRadialGradient(c.x, c.y, 10 * zoom, c.x, c.y, 620 * zoom);
  up.addColorStop(0, 'rgba(255,222,140,0.75)');
  up.addColorStop(0.35, 'rgba(255,196,96,0.32)');
  up.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = up;
  ctx.fillRect(c.x - 700 * zoom, c.y - 700 * zoom, 1400 * zoom, 1400 * zoom);
  ctx.translate(foot.x, foot.y);
  ctx.scale(1, 0.55);
  const pool = ctx.createRadialGradient(0, 0, 20 * zoom, 0, 0, 900 * zoom);
  pool.addColorStop(0, 'rgba(255,214,130,0.42)');
  pool.addColorStop(0.5, 'rgba(255,190,100,0.16)');
  pool.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(-900 * zoom, -900 * zoom, 1800 * zoom, 1800 * zoom);
  ctx.restore();
}

// ---------------------------------------------------------------- saw palmetto

const BLADES = [-2.55, -2.3, -2.08, -1.88, -1.7, -1.52, -1.34, -1.14, -0.92, -0.68, -0.42] as const;

/** One clump: a fan of stiff blades from a short trunk at its base. */
function palmetto(ctx: CanvasRenderingContext2D, base: Pt, size: number, zoom: number, seed: number): void {
  const rng = createRng(seed);
  const k = size * zoom;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // The shaggy stem.
  ctx.fillStyle = '#4a3a24';
  ctx.beginPath();
  ctx.moveTo(base.x - 20 * k, base.y);
  ctx.lineTo(base.x - 13 * k, base.y - 70 * k);
  ctx.lineTo(base.x + 13 * k, base.y - 70 * k);
  ctx.lineTo(base.x + 22 * k, base.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(2, 3 * k);
  ctx.stroke();
  const root = { x: base.x, y: base.y - 66 * k };
  BLADES.forEach((a0, i) => {
    const a = a0 + (rng() - 0.5) * 0.12;
    const len = (250 + rng() * 80) * k * (1 - 0.18 * Math.abs(Math.sin(a + Math.PI / 2)));
    const w = 30 * k;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const tip = { x: root.x + c * len, y: root.y + s * len };
    const mid = { x: root.x + c * len * 0.55, y: root.y + s * len * 0.55 };
    const n = { x: -s, y: c };
    // A stiff blade with a slight droop at the tip.
    const droop = { x: tip.x, y: tip.y + 26 * k * Math.abs(c) };
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(mid.x + n.x * w, mid.y + n.y * w, droop.x, droop.y);
    ctx.quadraticCurveTo(mid.x - n.x * w, mid.y - n.y * w, root.x, root.y);
    const g = ctx.createLinearGradient(root.x, root.y, tip.x, tip.y);
    g.addColorStop(0, '#2e5a38');
    g.addColorStop(1, i % 2 ? '#5f9a6a' : '#6aa57a');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = Math.max(2, 3.2 * k);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(root.x, root.y);
    ctx.quadraticCurveTo(mid.x, mid.y, droop.x, droop.y);
    ctx.strokeStyle = 'rgba(20,50,30,0.6)';
    ctx.lineWidth = Math.max(1, 2 * k);
    ctx.stroke();
  });
  ctx.restore();
}

/** Where the palmettos grow, ground units: along the fence and one at the front. */
const PALMETTOS: readonly { readonly x: number; readonly y: number; readonly size: number }[] = [
  { x: 40, y: FENCE_Y + 30, size: 0.9 }, { x: 760, y: FENCE_Y + 20, size: 1.05 }, { x: 1340, y: FENCE_Y + 40, size: 0.85 },
  { x: -420, y: FENCE_Y + 30, size: 1 }, { x: 1900, y: FENCE_Y + 30, size: 1 }, { x: 2600, y: FENCE_Y + 30, size: 0.9 },
  { x: -80, y: 1750, size: 1.3 },
];

export function drawPalmettos(ctx: CanvasRenderingContext2D, at: ToScreen, zoom: number): void {
  PALMETTOS.forEach((p, i) => palmetto(ctx, at(p.x, p.y), p.size, zoom, 910 + i));
}
