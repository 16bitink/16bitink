import { INK, makeCanvas, Pen, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { GAPE_MAX, HUMPBACK_HINGE } from '../foodchain/art/humpback';
import { clamp01, ramp, VIDEO } from '../short';
import { drawBubble } from './bubbles';
import { drawGape } from './gape';
import { drawHerring } from './herring';
import { burstGape, burstThroat, burstZoom, ringGlow, riseAt } from './story';
import { DAY, drawOpenSea, drawVignette, drawWhale, inWhale, type WhaleAt } from './world';

/** The hook, seen from a little above the water: the ring of white bubbles and the whales bursting up through it. `u` runs through the loop point. */

const RING = { x: 540, y: 1330, rx: 540, ry: 290 } as const;
const HORIZON = 165;

interface Burster { readonly x: number; readonly y: number; readonly length: number; readonly angle: number; readonly flip: boolean; readonly lag: number; readonly out: number }
/** The two either side, behind, back to front. `out` is how much of the whale (its own units) stands out of the water at the top. */
const WHALES: readonly Burster[] = [
  { x: 160, y: 1330, length: 2500, angle: -Math.PI / 2 - 0.02, flip: true, lag: 0.06, out: 1080 },
  { x: 925, y: 1330, length: 2500, angle: -Math.PI / 2 + 0.04, flip: false, lag: 0.1, out: 1040 },
];
/** The one in front, tipped towards us: its open mouth is the middle of frame 1. */
const GIANT = { x: 540, y: 925, k: 0.99, squash: 1, water: 1540, sunk: 1420 } as const;

/** Foam round the ring: `half` its far or its near side. */
function drawRing(ctx: CanvasRenderingContext2D, u: number, half: 'far' | 'near', churn: number): void {
  const rng = createRng(2121);
  const grown = ramp(u, -1.35, -0.75);
  const glow = ringGlow(u);
  const items = Array.from({ length: 420 }, (_, i) => {
    const a = rng() * Math.PI * 2;
    const out = (rng() + rng() - 1) * 0.17;
    const ph = (rng() + (u + 3) * (0.7 + 0.5 * rng())) % 1;
    return { i, a, y: RING.y + RING.ry * (1 + out) * Math.sin(a), x: RING.x + RING.rx * (1 + out) * Math.cos(a), size: 15 + 38 * rng() * rng(), ph, order: rng() };
  }).sort((p, q) => p.y - q.y);
  for (const b of items) {
    if (Math.sin(b.a) > 0 !== (half === 'near')) continue;
    const on = clamp01((grown * 1.3 - b.order) / 0.25);
    const pop = Math.sin(Math.PI * Math.min(1, b.ph * 1.15));
    const depth = 0.72 + 0.5 * ((b.y - RING.y) / RING.ry + 1) / 2;
    const r = b.size * depth * (1 + 0.35 * glow) * on * (0.55 + 0.6 * pop);
    drawBubble(ctx, b.x, b.y - 26 * churn * pop * depth, r, 'foam', b.i);
  }
}

/** Foam heaped round a whale where it breaks the surface. */
function drawCollar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, strength: number, u: number, seed: number): void {
  const rng = createRng(seed);
  for (let i = 0; i < 54; i++) {
    const a = Math.PI * rng();
    const jump = Math.abs(Math.sin(u * 5 + i));
    drawBubble(ctx, x + w * 1.12 * Math.cos(a) * (0.75 + 0.4 * rng()), y + w * 0.24 * Math.sin(a) - 30 * jump * rng(), (12 + 30 * rng()) * strength, 'foam', i);
  }
}

/** Drops thrown up as they break through, each on its own arc. */
function drawSpray(ctx: CanvasRenderingContext2D, u: number): void {
  const rng = createRng(3131);
  for (let i = 0; i < 110; i++) {
    const start = -0.62 + 1.5 * rng() * rng();
    const x0 = RING.x + (rng() - 0.5) * 900;
    const vx = (rng() - 0.5) * 520;
    const vy = 900 + 900 * rng();
    const r = 5 + 15 * rng() * rng();
    const s = u - start;
    if (s < 0) continue;
    const y = 1400 - vy * s + 1100 * s * s;
    if (y > 1450) continue;
    drawBubble(ctx, x0 + vx * s, y, r, 'foam', i);
  }
}

/** Herring leaping out of the ring, turning over at the top; `front` picks those nearest. */
function drawLeapers(ctx: CanvasRenderingContext2D, u: number, boil: number, front: boolean): void {
  const rng = createRng(4545);
  for (let i = 0; i < 46; i++) {
    const start = -0.72 + 1.15 * rng();
    const x0 = RING.x + (rng() - 0.5) * 700;
    const vx = (rng() - 0.5) * 420;
    const vy = 1050 + 620 * rng();
    const near = rng() < 0.45;
    const size = (near ? 175 : 125) * (0.85 + 0.35 * rng());
    const s = u - start;
    if (near !== front || s < 0) continue;
    const g = 1150;
    const y = 1390 - vy * s + g * s * s;
    if (y > 1400) continue;
    const v = -vy + 2 * g * s;
    drawHerring(ctx, { x: x0 + vx * s, y, length: size, squeeze: vx < 0 ? -1 : 1, angle: Math.atan2(v, Math.abs(vx) + 380) }, boil + i);
  }
}

let offstage: ReturnType<typeof makeCanvas> | null = null;

/** Ends the dark of an open mouth at a curved, inked cheek between the jaws (the shared art fades it into water; this one is in the air). Whale's own units, jaw at `a` radians. */
function cutMouth(ctx: CanvasRenderingContext2D, a: number, boil: number): void {
  if (a < 0.3) return;
  const from = -0.14;
  const to = a - 0.21;
  const cheek = Array.from({ length: 21 }, (_, i) => {
    const u = i / 20;
    const angle = from + (to - from) * u;
    const r = 190 + 200 * Math.abs(2 * u - 1) ** 2;
    return { x: HUMPBACK_HINGE.x + r * Math.cos(angle), y: HUMPBACK_HINGE.y + r * Math.sin(angle) };
  });
  const far = (angle: number): Pt => ({ x: HUMPBACK_HINGE.x + 900 * Math.cos(angle), y: HUMPBACK_HINGE.y + 900 * Math.sin(angle) });
  const pen = new Pen(ctx, 1177 + boil * 977, 1.2);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  pen.fill([...cheek, far(to), far((from + to) / 2), far(from)], '#000', 1);
  ctx.restore();
  pen.fill([...cheek, HUMPBACK_HINGE], '#6e4352', 0.45);
  pen.stroke(cheek, 7, INK, 1, false);
}

function drawBurster(ctx: CanvasRenderingContext2D, w: Burster, u: number, t: number, boil: number, ): void {
  const rise = riseAt(u - w.lag);
  if (rise <= 0.02) return;
  const emerged = w.out * rise;
  const s = w.length / 2600;
  const half = 250 * s;
  const at: WhaleAt = { local: { x: 1200 - emerged, y: 0 }, at: { x: w.x, y: w.y }, length: w.length, angle: w.angle + 0.03 * Math.sin(u * 3 + w.x), flip: w.flip };
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-400, -600);
  ctx.lineTo(1480, -600);
  ctx.lineTo(1480, w.y);
  ctx.lineTo(w.x + half * 1.5, w.y);
  ctx.quadraticCurveTo(w.x, w.y + 120 * s, w.x - half * 1.5, w.y);
  ctx.lineTo(-400, w.y);
  ctx.closePath();
  ctx.clip();
  const pose = { gape: 0.64 * burstGape(u - w.lag), throat: burstThroat(u - w.lag), tail: 0.4, fin: -1.75 + 0.1 * Math.sin(u * 4) };
  offstage ??= makeCanvas(VIDEO.width, VIDEO.height);
  const off = offstage.ctx;
  off.save();
  off.setTransform(1, 0, 0, 1, 0, 0);
  off.clearRect(0, 0, VIDEO.width, VIDEO.height);
  off.restore();
  off.save();
  off.setTransform(ctx.getTransform());
  drawWhale(off, at, t, pose, () => inWhale(off, at, () => cutMouth(off, pose.gape * GAPE_MAX, boil)));
  off.restore();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(offstage.canvas, 0, 0);
  ctx.restore();
  drawCollar(ctx, w.x, w.y, half * (0.4 + 0.85 * ramp(rise, 0.1, 0.65)), clamp01(rise * 2.2) * (0.75 + 0.35 * s), u, Math.round(w.x));
}

/** The giant mouth in the middle: it bursts up through the foam, hangs open, and sinks back into it. */
function drawGiant(ctx: CanvasRenderingContext2D, u: number, boil: number): void {
  const rise = riseAt(u);
  if (rise <= 0.02) return;
  const cy = GIANT.y + GIANT.sunk * (1 - rise) + 8 * Math.sin(u * 5);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-400, -700);
  ctx.lineTo(1480, -700);
  ctx.lineTo(1480, GIANT.water - 120);
  ctx.quadraticCurveTo(540, GIANT.water + 170, -400, GIANT.water - 120);
  ctx.closePath();
  ctx.clip();
  ctx.translate(GIANT.x, cy);
  ctx.scale(1, GIANT.squash);
  const rng = createRng(5757);
  drawGape(ctx, 0, 0, GIANT.k * (0.94 + 0.06 * rise), boil, Math.sin(u * 5), () => {
    for (let i = 0; i < 22; i++) {
      const s = (rng() + (u + 3) * 1.1) % 1;
      const a = rng() * 6.283;
      const d = 520 * (1 - s * s);
      const x = d * Math.cos(a);
      drawHerring(ctx, { x, y: 70 + d * Math.sin(a), length: 250 - 170 * s, squeeze: x > 0 ? -1 : 1, angle: Math.atan2(-d * Math.sin(a), Math.abs(x)) * 0.8 }, boil + i);
    }
  });
  ctx.restore();
}

/** Foam along the waterline of the giant's throat. */
function drawFoamLine(ctx: CanvasRenderingContext2D, u: number): void {
  const on = clamp01(riseAt(u) * 2);
  const rng = createRng(2929);
  for (let i = 0; i < 190; i++) {
    const s = rng() * 2 - 1;
    const y = GIANT.water - 10 - 62 * s * s + 100 * (rng() - 0.45) - 16 * Math.abs(Math.sin(u * 6 + i));
    drawBubble(ctx, 540 + 640 * s, y, (16 + 46 * rng() * rng()) * on, 'foam', i);
  }
}

export function drawBurst(ctx: CanvasRenderingContext2D, u: number, t: number, boil: number): void {
  drawOpenSea(ctx, HORIZON, DAY, u + 5, boil);
  const zoom = burstZoom(u);
  ctx.save();
  ctx.translate(540, 1000);
  ctx.scale(zoom, zoom);
  ctx.translate(-540, -1000);
  // The dark of the whales coming up inside the ring, and pale stirred water round it.
  ctx.save();
  ctx.translate(RING.x, RING.y);
  ctx.scale(1, RING.ry / RING.rx);
  const pale = ctx.createRadialGradient(0, 0, RING.rx * 0.2, 0, 0, RING.rx * 1.25);
  pale.addColorStop(0, `rgba(6,30,54,${(0.75 * ramp(u, -1.2, -0.7)).toFixed(3)})`);
  pale.addColorStop(0.72, 'rgba(90,190,210,0.55)');
  pale.addColorStop(1, 'rgba(160,225,235,0)');
  ctx.fillStyle = pale;
  ctx.fillRect(-700, -700, 1400, 1400);
  ctx.restore();
  drawRing(ctx, u, 'far', 1);
  WHALES.forEach((w) => drawBurster(ctx, w, u, t, boil));
  drawLeapers(ctx, u, boil, false);
  drawGiant(ctx, u, boil);
  drawRing(ctx, u, 'near', 1);
  drawFoamLine(ctx, u);
  drawSpray(ctx, u);
  drawLeapers(ctx, u, boil, true);
  ctx.restore();
  drawVignette(ctx, 0.35, 700);
}
