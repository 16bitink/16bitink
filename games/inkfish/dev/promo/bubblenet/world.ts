import { INK, makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { makeBackdrop } from '../backdrop';
import { drawHumpbackBack, drawHumpbackFront, humpbackPin, type HumpbackPose } from '../foodchain/art/humpback';
import { VIDEO } from '../short';

/** The seas and skies of the short's scenes, and placing a whale by a point of its own drawing. */

const W = VIDEO.width;
const H = VIDEO.height;
const cache = new Map<string, HTMLCanvasElement>();

/** Paper under a wash, one colour a scene's mood. */
export function wash(ctx: CanvasRenderingContext2D, top: string, bottom: string): void {
  const key = `${top}|${bottom}`;
  let sheet = cache.get(key);
  if (!sheet) {
    sheet = makeBackdrop({ top, bottom });
    cache.set(key, sheet);
  }
  ctx.drawImage(sheet, 0, 0);
}

/** Light fanning down from the surface above (x), swaying. */
export function drawShafts(ctx: CanvasRenderingContext2D, x: number, t: number, strength: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.2 + 0.03 * Math.sin(t * 1.3 + i * 2);
    const w = 0.035 + 0.02 * ((i * 7) % 3);
    const g = ctx.createLinearGradient(0, -100, 0, 1700);
    g.addColorStop(0, `rgba(232,248,255,${(0.3 * strength).toFixed(3)})`);
    g.addColorStop(1, 'rgba(232,248,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + a * 200 - 20, -100);
    ctx.lineTo(x + a * 200 + 20, -100);
    ctx.lineTo(x + Math.tan(a + w) * 1900, 1700);
    ctx.lineTo(x + Math.tan(a - w) * 1900, 1700);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawVignette(ctx: CanvasRenderingContext2D, strength: number, inner = 520): void {
  const g = ctx.createRadialGradient(W / 2, 760, inner, W / 2, 860, 1280);
  g.addColorStop(0, 'rgba(2,10,24,0)');
  g.addColorStop(1, `rgba(2,10,24,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

export interface Sky { readonly top: string; readonly low: string; readonly sea: readonly [string, string, string]; readonly hill: string }
export const DAY: Sky = { top: 'rgba(96,176,214,0.9)', low: 'rgba(250,240,212,0.75)', sea: ['#6db7cb', '#2a7ea3', '#0e3f66'], hill: '#5f7f93' };
export const SUNSET: Sky = { top: 'rgba(238,128,74,0.88)', low: 'rgba(255,222,140,0.9)', sea: ['#e9a868', '#5f7f93', '#173b5c'], hill: '#9a5a50' };

/** Sky, snowy hills on the horizon, and the sea seen from a little above, its waves closer together far off. */
export function drawOpenSea(ctx: CanvasRenderingContext2D, horizon: number, sky: Sky, t: number, boil: number): void {
  wash(ctx, sky.top, sky.low);
  const pen = new Pen(ctx, 771 + boil * 977, 1.3);
  const rng = createRng(99);
  const hills: Pt[] = [{ x: -40, y: horizon + 6 }];
  for (let x = -40; x <= W + 60; x += 62) hills.push({ x, y: horizon - 40 - 120 * rng() * (0.6 + 0.4 * Math.sin(x / 170)) });
  hills.push({ x: W + 60, y: horizon + 6 });
  pen.fill(hills, '#fffaf0', 1);
  pen.fill(hills, sky.hill, 0.75);
  pen.clipped(hills, () => {
    for (const p of hills.slice(1, -1)) {
      pen.fill([p, { x: p.x - 30, y: p.y + 34 }, { x: p.x - 8, y: p.y + 24 }, { x: p.x + 8, y: p.y + 38 }, { x: p.x + 30, y: p.y + 30 }], '#fffaf0', 0.95);
      for (let k = 0; k < 6; k++) pen.hair([{ x: p.x + 5 + k * 6, y: p.y + 20 + k * 8 }, { x: p.x + 26 + k * 8, y: p.y + 70 + k * 10 }], 1.8, INK, 0.45);
    }
  });
  pen.stroke(hills.slice(1, -1), 4, INK, 0.9, true);
  const sea = ctx.createLinearGradient(0, horizon, 0, H);
  sky.sea.forEach((c, i) => sea.addColorStop([0, 0.32, 1][i]!, c));
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, W, H - horizon);
  pen.stroke(Array.from({ length: 24 }, (_, i) => ({ x: -20 + i * 50, y: horizon })), 3.5, INK, 0.8, false);
  for (let i = 0; i < 150; i++) {
    const d = rng() ** 1.7;
    const y = horizon + 10 + d * (H - horizon);
    const size = 16 + 110 * d;
    const x = rng() * (W + 200) - 100 + 16 * Math.sin(t * 2 + i) * (0.3 + d);
    const crest = Array.from({ length: 6 }, (_, k) => ({ x: x + (k / 5 - 0.5) * size, y: y - Math.sin((k / 5) * Math.PI) * size * 0.13 }));
    const light = rng() < 0.45;
    pen.hair(crest, 1.6 + 3.4 * d, light ? '#effaff' : INK, light ? 0.6 : 0.42);
  }
}

export interface WhaleAt {
  /** This point of the whale's own drawing ... */
  readonly local: Pt;
  /** ... lands here on screen. */
  readonly at: Pt;
  readonly length: number;
  readonly angle: number;
  readonly flip?: boolean;
}

export function pinned(w: WhaleAt): Pt {
  return humpbackPin(w.local, w.at, w.length, w.angle, w.flip ?? false);
}

/** Draws a whale; `between` goes inside its mouth. */
export function drawWhale(ctx: CanvasRenderingContext2D, w: WhaleAt, t: number, pose: HumpbackPose, between?: () => void): void {
  const p = pinned(w);
  drawHumpbackBack(ctx, p.x, p.y, w.length, w.angle, t, pose, w.flip ?? false);
  between?.();
  drawHumpbackFront(ctx, p.x, p.y, w.length, w.angle, t, pose, w.flip ?? false);
}

let shadowSheet: ReturnType<typeof makeCanvas> | null = null;

/** Whales as dark shapes in deep water: drawn, then sunk under one colour. */
export function drawShadowWhales(ctx: CanvasRenderingContext2D, colour: string, draw: (c: CanvasRenderingContext2D) => void): void {
  shadowSheet ??= makeCanvas(W, H);
  const c = shadowSheet.ctx;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  draw(c);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = colour;
  c.fillRect(0, 0, W, H);
  c.restore();
  ctx.drawImage(shadowSheet.canvas, 0, 0);
}

/** Runs `draw` in the whale's own units (snout +x, belly +y). */
export function inWhale(ctx: CanvasRenderingContext2D, w: WhaleAt, draw: () => void): void {
  const s = w.length / 2600;
  ctx.save();
  ctx.translate(w.at.x, w.at.y);
  ctx.rotate(w.angle);
  ctx.scale(s, w.flip ? -s : s);
  ctx.translate(-w.local.x, -w.local.y);
  draw();
  ctx.restore();
}

/** Where a point of the whale's own drawing is on screen. */
export function onWhale(w: WhaleAt, p: Pt): Pt {
  const s = w.length / 2600;
  const lx = (p.x - w.local.x) * s;
  const ly = (p.y - w.local.y) * s * (w.flip ? -1 : 1);
  return { x: w.at.x + lx * Math.cos(w.angle) - ly * Math.sin(w.angle), y: w.at.y + lx * Math.sin(w.angle) + ly * Math.cos(w.angle) };
}

/** The tip of a pectoral fin, in the whale's own units, for a pose's `fin` or `farFin` swing (humpback.ts's drawFin). */
export function finTip(swing: number, phase: number): Pt {
  const a = Math.PI - 0.78 + swing + 0.07 * Math.sin(phase * 0.5);
  return { x: 480 + 870 * Math.cos(a), y: 168 + 870 * Math.sin(a) };
}
