import { baked } from '../canvasCache';
import { SHINE } from '../palette';
import { ellipse, INK, makeCanvas, Pen, type Pt } from '../pen';
import { WEED_CELL } from '../world/weedArt';

/**
 * Chapter 3 (Hot Spring) things drawn with the Pen: the mineral crust
 * (travertine nodules in orange and ochre, laid along a wall like the algae
 * cells), the green-gold mat beads that carpet it, the vent's mouth, its heat
 * shimmer, the bubble column's band and the cough puff.
 */
export const CRUST_FRAMES = 3;
export const MAT = { px: 128, r: 46, variants: 3, frames: 3 } as const;
export const VENT = { px: 224, r: 92 } as const;

export const crustKey = (f: number): string => `ch3-crust-${f}`;
export const matKey = (v: number, f: number): string => `ch3-mat-${v % MAT.variants}-${f}`;
export const VENT_KEY = 'ch3-vent';
export const SHIMMER_KEY = 'ch3-shimmer';
export const COLUMN_KEY = 'ch3-column';
export const PUFF_KEY = 'ch3-puff';

const CRUST = { wash: '#e2a560', deep: '#a3561f', pale: '#f3d39a', band: '#c27a34' };
const MATC = { wash: '#b7bb4e', deep: '#5f6a1c', gold: '#e2c35a' };

function lumps(cx: number, cy: number, r: number, seed: number, n = 7, amp = 0.14): Pt[] {
  return Array.from({ length: 44 }, (_, i) => {
    const a = (i / 44) * Math.PI * 2;
    const k = 1 + amp * Math.sin(a * n + seed) + amp * 0.5 * Math.sin(a * 3 - seed * 1.7);
    return { x: cx + Math.cos(a) * r * k, y: cy + Math.sin(a) * r * k };
  });
}

/**
 * One length of crust (WEED_CELL.len × dia, scaled by the scene like a weed
 * cell): a bar of botryoidal nodules with travertine banding.
 */
export function crustCanvas(f: number): HTMLCanvasElement {
  const { len, dia, pad } = WEED_CELL;
  return baked(crustKey(f), len + pad * 2, dia + pad * 2, (ctx) => {
    const pen = new Pen(ctx, 7300 + f * 977, 0.6);
    const cy = pad + dia / 2;
    // outline: bumpy top and bottom edges, round ends
    const top: Pt[] = [];
    const bot: Pt[] = [];
    const x0 = pad + dia * 0.3;
    const x1 = pad + len - dia * 0.3;
    for (let i = 0; i <= 20; i++) {
      const x = x0 + ((x1 - x0) * i) / 20;
      top.push({ x, y: cy - dia * (0.44 + 0.05 * Math.sin(i * 1.9 + 1)) });
      bot.push({ x, y: cy + dia * (0.44 + 0.05 * Math.sin(i * 2.3)) });
    }
    const endR = ellipse(x1, cy, dia * 0.3, dia * 0.46, 16).filter((p) => p.x >= x1);
    const endL = ellipse(x0, cy, dia * 0.3, dia * 0.46, 16).filter((p) => p.x <= x0);
    const outline = [...top, ...endR.sort((a, b) => a.y - b.y), ...bot.reverse(), ...endL.sort((a, b) => b.y - a.y)];
    pen.fill(outline, CRUST.wash, 1);
    // travertine bands
    pen.clipped(outline, () => {
      for (let k = -2; k <= 2; k++) {
        const pts = Array.from({ length: 16 }, (_, i) => ({ x: pad + (len * i) / 15, y: cy + k * dia * 0.17 + Math.sin(i * 0.9 + k) * 3 }));
        pen.hair(pts, 1.1, CRUST.band, 0.55);
      }
    });
    // nodules
    for (let i = 0; i < 6; i++) {
      const nx = x0 + ((x1 - x0) * (i + 0.5)) / 6 + Math.sin(i * 2.1) * 6;
      const ny = cy + (i % 2 ? -1 : 1) * dia * 0.16;
      const nod = lumps(nx, ny, dia * (0.18 + (i % 3) * 0.03), i, 5, 0.1);
      pen.fill(nod, CRUST.pale, 0.7);
      pen.stipple(nod, 40, (x, y) => ((x - nx) + (y - ny) > 0 ? 0.8 : 0.15), 0.8, CRUST.deep);
      pen.hair(nod, 1.2, CRUST.deep, 0.8);
      pen.dot(nx - dia * 0.06, ny - dia * 0.07, 2.2, SHINE, 0.9);
    }
    pen.stipple(outline, 360, (_x, y) => (y > cy ? 0.6 : 0.2), 0.8, CRUST.deep);
    pen.closed(outline, 2.6, INK);
  });
}

/** A mat bead: a little carpet of gold-green colonial cells threaded with filaments. */
export function matCanvas(v: number, f: number): HTMLCanvasElement {
  return baked(matKey(v, f), MAT.px, MAT.px, (ctx) => {
    const pen = new Pen(ctx, 7600 + (v % MAT.variants) * 53 + f * 977, 0.45);
    const c = MAT.px / 2;
    const base = lumps(c, c, MAT.r, v * 1.7, 6, 0.12);
    pen.fill(base, MATC.wash, 0.45);
    // filaments
    for (let k = 0; k < 3; k++) {
      const a = k * 1.1 + v;
      const pts = Array.from({ length: 8 }, (_, i) => ({ x: c + Math.cos(a) * (i - 3.5) * MAT.r * 0.26 + Math.sin(i * 1.3 + k) * 3, y: c + Math.sin(a) * (i - 3.5) * MAT.r * 0.26 + Math.cos(i * 1.1) * 3 }));
      pen.hair(pts, 1.6, MATC.deep, 0.7);
    }
    // the cells
    const cells = 9 + (v % 3);
    for (let i = 0; i < cells; i++) {
      const a = i * 2.39996 + v;
      const d = Math.sqrt((i + 0.5) / cells) * MAT.r * 0.78;
      const x = c + Math.cos(a) * d;
      const y = c + Math.sin(a) * d;
      const r = MAT.r * (0.17 + ((i * 7) % 5) * 0.012);
      const cell = ellipse(x, y, r, r * 0.92, 16);
      pen.fill(cell, i % 3 === 0 ? MATC.gold : MATC.wash, 0.95);
      pen.stipple(cell, 10, () => 0.7, 0.6, MATC.deep);
      pen.closed(cell, 1.4, INK);
      pen.dot(x - r * 0.3, y - r * 0.35, 1.4, SHINE, 0.9);
    }
    pen.hair(base, 1, MATC.deep, 0.5);
  });
}

/** A vent's mouth from above: a crusted chimney ring round a dark throat. */
export function ventCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(VENT.px, VENT.px);
  const pen = new Pen(ctx, 7900, 0.7);
  const c = VENT.px / 2;
  const outer = lumps(c, c, VENT.r, 1.3, 9, 0.08);
  const throat = lumps(c, c + 3, VENT.r * 0.52, 2.1, 6, 0.08);
  pen.fill(outer, CRUST.wash, 1);
  pen.stipple(outer, 700, (x, y) => ((x - c) + (y - c) > 0 ? 0.75 : 0.25), 0.9, CRUST.deep);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.2;
    const nod = lumps(c + Math.cos(a) * VENT.r * 0.78, c + Math.sin(a) * VENT.r * 0.78, VENT.r * 0.13, i, 5, 0.1);
    pen.fill(nod, CRUST.pale, 0.6);
    pen.hair(nod, 1.2, CRUST.deep, 0.75);
  }
  const g = ctx.createRadialGradient(c, c + 3, VENT.r * 0.05, c, c + 3, VENT.r * 0.5);
  g.addColorStop(0, '#f0a050');
  g.addColorStop(0.22, '#8a3a14');
  g.addColorStop(0.6, '#2a140a');
  g.addColorStop(1, '#5a2a10');
  ctx.save();
  ctx.beginPath();
  throat.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  // the throat's inner wall: hatching on the far side
  pen.hatch(throat, 5, 0.9, 0.9, { alpha: 0.5, onlyBelow: c - VENT.r * 0.05 });
  pen.closed(throat, 2.6, INK);
  pen.closed(outer, 3, INK);
  return canvas;
}

/** Heat shimmer: three wavering pale strokes (rises from a vent, drawn pointing up). */
export function shimmerCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(72, 200);
  const pen = new Pen(ctx, 8100, 0.3);
  for (let k = 0; k < 3; k++) {
    const x0 = 16 + k * 20;
    const pts = Array.from({ length: 18 }, (_, i) => ({ x: x0 + Math.sin(i * 0.9 + k * 2) * 6, y: 190 - i * 10.5 }));
    pen.stroke(pts, 4, '#fff1d0', 0.75, false);
    pen.hair(pts.map((p) => ({ x: p.x + 2, y: p.y })), 1, '#b86a2a', 0.45);
  }
  return canvas;
}

/** A bubble column's band: pale rising water, soft at the sides (64 × 64, stretched along the lane). */
export function columnCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(64, 64);
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.3, 'rgba(236,250,250,0.55)');
  g.addColorStop(0.5, 'rgba(250,255,255,0.75)');
  g.addColorStop(0.7, 'rgba(236,250,250,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(61,103,116,0.35)';
  for (let x = 0; x < 64; x += 8) ctx.fillRect(x, 14 + (x % 16 ? 1 : 0), 4, 1);
  for (let x = 4; x < 64; x += 8) ctx.fillRect(x, 49 - (x % 16 ? 1 : 0), 4, 1);
  return canvas;
}

/** Mossy's cough: a cream billow with an ink scallop. */
export function puffCanvas(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(128, 128);
  const pen = new Pen(ctx, 8300, 0.5);
  const o = lumps(64, 64, 44, 0.7, 7, 0.16);
  pen.fill(o, '#fbf4e2', 0.95);
  pen.stipple(o, 90, (x, y) => ((x - 64) + (y - 64) > 10 ? 0.7 : 0.05), 0.8, '#8a7a62');
  pen.closed(o, 2.4, INK);
  return canvas;
}
