import { INK, makeCanvas, Pen } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { clamp01 } from '../short';
import { BLOW_FROM, orbitAngle, orbitPoint } from './story';

/** The bubbles: inked discs of white foam and clear underwater bubbles, baked, and the curtains, rings and foam built out of them. */

const PX = 120;
interface Sheets { readonly foam: readonly HTMLCanvasElement[]; readonly clear: readonly HTMLCanvasElement[] }
let sheets: Sheets | null = null;

function bakeOne(seed: number, foam: boolean): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(PX, PX);
  const pen = new Pen(ctx, seed, 1);
  const c = PX / 2;
  const r = c - 7;
  const ring = Array.from({ length: 26 }, (_, i) => ({ x: c + r * Math.cos((i / 26) * 6.283), y: c + r * Math.sin((i / 26) * 6.283) }));
  const g = ctx.createRadialGradient(c - r * 0.3, c - r * 0.35, r * 0.1, c, c, r);
  if (foam) {
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.6, '#f2f9fc');
    g.addColorStop(1, '#b3d3e2');
  } else {
    g.addColorStop(0, 'rgba(255,255,255,0.75)');
    g.addColorStop(0.55, 'rgba(226,245,252,0.42)');
    g.addColorStop(1, 'rgba(240,251,255,0.9)');
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();
  pen.stroke([...ring, ring[0]!], foam ? 5 : 4, foam ? '#24495f' : '#f4fcff', foam ? 0.75 : 1, false);
  if (!foam) pen.stroke([...ring, ring[0]!].map((p) => ({ x: c + (p.x - c) * 1.07, y: c + (p.y - c) * 1.07 })), 2, INK, 0.4, false);
  pen.hair(Array.from({ length: 6 }, (_, i) => ({ x: c + r * 0.68 * Math.cos(-2.6 + i * 0.2), y: c + r * 0.68 * Math.sin(-2.6 + i * 0.2) })), 8, '#ffffff', 1);
  return canvas;
}

export function prepareBubbles(): void {
  sheets ??= { foam: [1, 2, 3, 4].map((s) => bakeOne(s * 91, true)), clear: [5, 6, 7, 8].map((s) => bakeOne(s * 91, false)) };
}

export function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, kind: keyof Sheets, i = 0, alpha = 1): void {
  if (r < 0.5 || alpha <= 0.01) return;
  prepareBubbles();
  ctx.save();
  ctx.globalAlpha *= Math.min(1, alpha);
  ctx.drawImage(sheets![kind][i % 4]!, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

/** Seconds a bubble takes to rise from the whale's circle to the top of the picture. */
const RISE_PX_S = 240;

/** The spiral the diving whale leaves: a bubble laid wherever it was, each rising since, on the far or the near side of the ring. */
export function drawSpiral(ctx: CanvasRenderingContext2D, t: number, half: 'far' | 'near'): void {
  const rng = createRng(515);
  for (let i = 0; i < 520; i++) {
    const laid = BLOW_FROM + i * 0.0046;
    const j = { x: rng() - 0.5, y: rng(), r: rng(), w: rng() * 6.28 };
    const age = t - laid;
    if (age < 0) break;
    // Out of the blowhole: a little ahead of the whale's middle.
    const a = orbitAngle(laid) - 0.55;
    if (Math.sin(a) > 0 !== (half === 'near')) continue;
    const p = orbitPoint(a);
    // The ring opens out from the whale; its near side swings round in front of the camera.
    const open = Math.min(1, age * 1.7);
    const y = p.y - 40 + open * (Math.sin(a) > 0 ? 640 : 60) * Math.sin(a) - age * RISE_PX_S * (0.85 + 0.3 * j.y) - 40 * j.y;
    if (y < -60) continue;
    const size = (half === 'near' ? 1 + 1.3 * open : 0.85) * (13 + 26 * j.r * j.r) * Math.min(1, 0.12 + age * 2.2) * (1 + age * 0.16);
    drawBubble(ctx, p.x + (half === 'near' ? 430 : 350) * Math.cos(a) * open + 46 * j.x + 9 * Math.sin(age * 7 + j.w), y, size, 'clear', i, half === 'near' ? 0.95 : 0.7);
  }
}

/** A finished bubble wall: columns of rising bubbles round an ellipse, its far or near side. */
export function drawCurtain(
  ctx: CanvasRenderingContext2D, c: { x: number; rx: number; ry: number; top: number; bottom: number; size: number; columns: number }, t: number, half: 'far' | 'near', alpha = 1,
): void {
  const rng = createRng(616);
  const height = c.bottom - c.top;
  for (let i = 0; i < c.columns * 13; i++) {
    const a = ((i % c.columns) / c.columns) * Math.PI * 2 + (rng() - 0.5) * 0.09;
    const ph = (rng() + t * (0.3 + 0.12 * rng())) % 1;
    const size = c.size * (0.45 + rng() * rng());
    const w = rng() * 6.28;
    const s = Math.sin(a);
    if (s > 0 !== (half === 'near')) continue;
    const fade = Math.min(1, ph * 8, (1 - ph) * 8);
    // Fewer of the near ones hide the middle.
    const middle = half === 'near' ? 0.35 + 0.65 * Math.abs(Math.cos(a)) : 0.8;
    drawBubble(ctx, c.x + c.rx * Math.cos(a) + c.size * 0.4 * Math.sin(t * 5 + w), c.bottom + c.ry * s - ph * height, size * (half === 'near' ? 1.2 : 0.85), 'clear', i, alpha * fade * middle);
  }
}

/** Loose herring scales glinting as they sink through the lower water. */
export function drawScales(ctx: CanvasRenderingContext2D, t: number, alpha = 1): void {
  const rng = createRng(4848);
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const depth = 0.5 + rng();
    const y = 900 + ((rng() * 1100 + t * 90 * depth) % 1100);
    const x = rng() * 1080 + 26 * Math.sin(t * 1.7 + i);
    const turn = Math.abs(Math.sin(t * 3.1 + i * 1.3));
    const r = (7 + 9 * rng()) * depth;
    ctx.globalAlpha = alpha * (0.35 + 0.6 * turn) * Math.min(1, (y - 900) / 150);
    ctx.fillStyle = '#eef7f8';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.2 + 0.7 * turn), i, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Foam over the whole frame, `u` 0 none .. 1 solid white. */
export function drawFoamWall(ctx: CanvasRenderingContext2D, u: number): void {
  if (u <= 0) return;
  const rng = createRng(717);
  for (let i = 0; i < 230; i++) {
    const a = rng() * 6.283;
    const d = 1150 * Math.sqrt(rng());
    const when = (1 - d / 1150) * 0.55 + rng() * 0.2;
    const k = clamp01((u - when) / 0.25);
    const r = (70 + 130 * rng()) * k;
    drawBubble(ctx, 540 + d * 0.62 * Math.cos(a), 960 + d * Math.sin(a), r, 'foam', i);
  }
}
