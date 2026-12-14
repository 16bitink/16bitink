import { INK, makeCanvas } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { makePaper } from '../backdrop';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { inkLine } from '../pelican/art/ink';
import { VIDEO } from '../short';
import { cycles, type Mood } from './story';

/**
 * Everything round the painted cast: the deep-blue water with light rays and
 * drifting specks, the krill swarm, the tonnage tag, the balance, the throat
 * hole and its ring, the bonk's stars, the finger's end marks, and each beat's
 * colour washed over the picture.
 */

export const INK_BG = '#041026';
export const GOLD = '#f5c84a';
export const RED = '#ff4a36';
const PAPER_ON_INK: TextInk = { fill: '#f4eddc', halo: INK_BG };

/** The water: paper grain under a deep blue wash, lighter up toward the surface. */
export function makeWater(top = 'rgba(40,104,156,0.93)', bottom = 'rgba(3,14,34,0.98)'): HTMLCanvasElement {
  const paper = makePaper();
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  ctx.drawImage(paper, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  g.addColorStop(0, top);
  g.addColorStop(0.4, 'rgba(16,58,104,0.95)');
  g.addColorStop(0.78, 'rgba(7,30,64,0.97)');
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  const rng = createRng(185);
  for (let i = 0; i < 14; i++) {
    const x = rng() * VIDEO.width;
    const y = rng() * VIDEO.height;
    const r = 200 + rng() * 360;
    const blob = ctx.createRadialGradient(x, y, 0, x, y, r);
    blob.addColorStop(0, rng() < 0.5 ? 'rgba(80,140,190,0.10)' : 'rgba(0,8,24,0.16)');
    blob.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = blob;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return canvas;
}

/** Shafts of light from the surface far above, swaying (whole cycles a loop). */
export function drawRays(ctx: CanvasRenderingContext2D, t: number, strength: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x = ((i * 260) % 1700) - 300;
    const sway = 40 * Math.sin(cycles(1, t) + i * 1.7);
    const w = 70 + ((i * 47) % 90);
    const g = ctx.createLinearGradient(0, 0, 0, 1500);
    g.addColorStop(0, `rgba(170,215,255,${(0.16 * strength).toFixed(3)})`);
    g.addColorStop(1, 'rgba(170,215,255,0)');
    ctx.fillStyle = g;
    for (const k of [1.25, 0.85, 0.45]) {
      const mid = x + sway + w / 2;
      const half = (w / 2) * k;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(mid - half, -20);
      ctx.lineTo(mid + half, -20);
      ctx.lineTo(mid + 380 + w * 0.8 + half * 2.2, 1500);
      ctx.lineTo(mid + 380 + w * 0.8 - half * 2.2, 1500);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

const SPECKS = (() => {
  const rng = createRng(77);
  return Array.from({ length: 140 }, () => ({ x: rng() * 1300, y: rng() * 2200, r: 0.8 + rng() * 2, phase: rng() * Math.PI * 2, depth: 0.3 + rng() * 0.7 }));
})();

/** Specks drifting in the water (whole cycles a loop). */
export function drawSpecks(ctx: CanvasRenderingContext2D, t: number, alpha = 1): void {
  ctx.save();
  ctx.fillStyle = '#d8ecff';
  for (const m of SPECKS) {
    const x = m.x - 110 + 14 * Math.sin(cycles(1, t) + m.phase);
    const y = ((m.y - 140 * m.depth * Math.sin(cycles(1, t) + m.phase * 0.3)) % 2200) - 140;
    ctx.globalAlpha = alpha * (0.12 + 0.2 * m.depth);
    ctx.beginPath();
    ctx.arc(x, y, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- krill

export interface KrillDot {
  readonly x: number;
  readonly y: number;
  readonly a: number;
  readonly s: number;
  readonly delay: number;
  readonly phase: number;
}

/** The swarm ahead of the whale's mouth, in its image px (the snout is at x ≈ 1980). */
export const SWARM: readonly KrillDot[] = (() => {
  const rng = createRng(4185);
  return Array.from({ length: 320 }, () => {
    const r = Math.sqrt(rng()) * 260;
    const th = rng() * Math.PI * 2;
    return { x: 2180 + r * Math.cos(th) * 1.1, y: 140 + r * Math.sin(th) * 0.9, a: rng() * Math.PI * 2, s: 0.8 + rng() * 0.6, delay: rng(), phase: rng() * 6.3 };
  });
})();

/** One krill, tiny: a pink curved body, a dark eye, feelers. Size `s` scales its ~16 px length. */
export function drawKrillDot(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, s: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(s, s);
  ctx.fillStyle = '#f39aa6';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c95a6a';
  ctx.beginPath();
  ctx.ellipse(-5, 0.6, 4, 2.2, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#16080a';
  ctx.beginPath();
  ctx.arc(7, -1, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(243,154,166,0.8)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(9, -1);
  ctx.lineTo(16, -4);
  ctx.moveTo(9, 0);
  ctx.lineTo(16, 2);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the tag

/** "≈ 80 tonnes" on a paper card, "88 US tons" under it. */
export function drawTag(ctx: CanvasRenderingContext2D, main: string, sub: string, y: number, size: number, subY: number, subSize: number, alpha: number, scale: number): void {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.translate(VIDEO.width / 2, (y + subY) / 2);
  ctx.scale(scale, scale);
  ctx.translate(-VIDEO.width / 2, -(y + subY) / 2);
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = ctx.measureText(main).width;
  const pad = 34;
  const box = new Path2D();
  box.roundRect(VIDEO.width / 2 - w / 2 - pad, y - size * 0.82, w + pad * 2, subY - y + size * 0.82 + subSize * 0.45, 30);
  ctx.globalAlpha = alpha * 0.92;
  ctx.fillStyle = '#f4eddc';
  ctx.fill(box);
  ctx.lineWidth = 5;
  ctx.strokeStyle = INK;
  ctx.stroke(box);
  ctx.globalAlpha = 1;
  drawTextLine(ctx, main, VIDEO.width / 2, y, size, 700, alpha, { fill: INK, halo: '#f4eddc' });
  drawTextLine(ctx, sub, VIDEO.width / 2, subY, subSize, 700, alpha, { fill: '#3b5f86', halo: '#f4eddc' });
  ctx.restore();
}

// ---------------------------------------------------------------- the balance

/** The balance's frame: the post and pivot (screen px), the beam's half length, the pans' hang. */
export const BALANCE = { x: 540, y: 520, half: 285, hang: 330, base: 1120 } as const;

/** A brass-and-wood balance: the post, the beam at `tilt`, two pans on chains. Returns the pans' centres (where loads sit). */
export function drawBalance(ctx: CanvasRenderingContext2D, tilt: number, dy: number, boil: number): { left: { x: number; y: number }; right: { x: number; y: number } } {
  const { x, half, hang, base } = BALANCE;
  const y = BALANCE.y + dy;
  const ends = [-1, 1].map((s) => ({ x: x + s * half * Math.cos(tilt), y: y + s * half * Math.sin(tilt) }));
  // The post and its foot.
  ctx.save();
  const wood = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
  wood.addColorStop(0, '#5a3a20');
  wood.addColorStop(0.5, '#a0703e');
  wood.addColorStop(1, '#4a2e18');
  ctx.fillStyle = wood;
  ctx.fillRect(x - 22, y, 44, base - y + dy);
  ctx.beginPath();
  ctx.ellipse(x, base + dy, 180, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, [{ x: x - 22, y }, { x: x - 22, y: base + dy - 20 }], 4, 0.9, boil);
  inkLine(ctx, [{ x: x + 22, y }, { x: x + 22, y: base + dy - 20 }], 4, 0.9, boil);
  // The chains and pans.
  const pans = ends.map((e) => ({ x: e.x, y: e.y + hang }));
  for (const [i, e] of ends.entries()) {
    const p = pans[i]!;
    for (const s of [-1, 1]) inkLine(ctx, [e, { x: p.x + s * 150, y: p.y }], 3, 0.85, boil, false, '#6b5530');
    ctx.save();
    const brass = ctx.createLinearGradient(0, p.y - 10, 0, p.y + 30);
    brass.addColorStop(0, '#f0cf78');
    brass.addColorStop(1, '#8a6420');
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 6, 170, 26, 0, 0, Math.PI);
    ctx.lineTo(p.x - 170, p.y + 6);
    ctx.fill();
    ctx.restore();
    inkLine(ctx, Array.from({ length: 17 }, (_, j) => ({ x: p.x - 170 + (340 * j) / 16, y: p.y + 6 + 26 * Math.sin((Math.PI * j) / 16) })), 4, 0.9, boil);
    inkLine(ctx, [{ x: p.x - 172, y: p.y + 6 }, { x: p.x + 172, y: p.y + 6 }], 4, 0.9, boil);
  }
  // The beam over the chains, and the pivot.
  ctx.save();
  ctx.strokeStyle = '#c8962e';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ends[0]!.x, ends[0]!.y);
  ctx.lineTo(ends[1]!.x, ends[1]!.y);
  ctx.stroke();
  ctx.fillStyle = '#e8c060';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, [{ x: ends[0]!.x, y: ends[0]!.y - 11 }, { x: ends[1]!.x, y: ends[1]!.y - 11 }], 3.5, 0.9, boil);
  inkLine(ctx, [{ x: ends[0]!.x, y: ends[0]!.y + 11 }, { x: ends[1]!.x, y: ends[1]!.y + 11 }], 3.5, 0.9, boil);
  inkLine(ctx, Array.from({ length: 13 }, (_, j) => ({ x: x + 26 * Math.cos((j / 12) * Math.PI * 2), y: y + 26 * Math.sin((j / 12) * Math.PI * 2) })), 3.5, 0.9, boil, true);
  return { left: pans[0]!, right: pans[1]! };
}

/** The gulp: one big ball of sea water, krill all through it, sitting on a pan (its bottom at `y`). */
export function drawWaterBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, boil: number): void {
  const cy = y - r * 0.92;
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, r * 0.1, x, cy, r);
  g.addColorStop(0, 'rgba(170,220,255,0.95)');
  g.addColorStop(0.55, 'rgba(70,140,205,0.92)');
  g.addColorStop(1, 'rgba(24,70,130,0.95)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, cy, r, r * 0.95, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  const rng = createRng(80);
  for (let i = 0; i < 70; i++) {
    const a = rng() * Math.PI * 2;
    const d = Math.sqrt(rng()) * r * 0.85;
    drawKrillDot(ctx, x + d * Math.cos(a) + 4 * Math.sin(cycles(4, t) + i), cy + d * Math.sin(a) * 0.95, rng() * 6.3, 1.4, 0.9);
  }
  ctx.restore();
  // A highlight and the outline.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.42, cy - r * 0.5, r * 0.18, r * 0.09, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  inkLine(ctx, Array.from({ length: 33 }, (_, j) => ({ x: x + r * Math.cos((j / 32) * Math.PI * 2), y: cy + r * 0.95 * Math.sin((j / 32) * Math.PI * 2) })), 5, 0.9, boil, true, '#0d2440');
}

/** The "=" over the pivot. */
export function drawEquals(ctx: CanvasRenderingContext2D, x: number, y: number, pop: number): void {
  if (pop <= 0.005) return;
  drawTextLine(ctx, '=', x, y, 170 * (0.6 + 0.4 * pop), 700, pop, { fill: GOLD, halo: INK_BG });
}

// ---------------------------------------------------------------- the throat

/** The throat: a small dark hole at the back of the mouth, a pink rim (image px). */
export function drawThroatHole(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const rx = 9 * size;
  const ry = 6.5 * size;
  ctx.save();
  ctx.fillStyle = '#d98a8e';
  ctx.beginPath();
  ctx.ellipse(x, y, rx * 1.5, ry * 1.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createRadialGradient(x + 1, y + 1, 0, x, y, rx);
  g.addColorStop(0, '#0c0406');
  g.addColorStop(1, '#3a1016');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#2a0c10';
  ctx.stroke();
  ctx.restore();
}

/** A hand-drawn red ring (screen px), drawn round as `u` goes 0 → 1. */
export function drawRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, u: number, boil: number): void {
  if (u <= 0.005) return;
  const n = Math.max(2, Math.round(44 * u));
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / 43) * Math.PI * 2.15;
    return { x: cx + Math.cos(a) * rx * (1 + 0.05 * Math.sin(a * 3)), y: cy + Math.sin(a) * ry };
  });
  inkLine(ctx, pts, 16, 0.85, boil, false, INK_BG);
  inkLine(ctx, pts, 9, 1, boil, false, RED);
}

/** Little cartoon stars circling the bonked diver's head. */
export function drawStars(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, alpha: number): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i * Math.PI * 2) / 3;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r * 0.35;
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = INK_BG;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let j = 0; j < 10; j++) {
      const rr = j % 2 ? 9 : 22;
      const aa = (j / 10) * Math.PI * 2 - Math.PI / 2;
      ctx.lineTo(px + Math.cos(aa) * rr, py + Math.sin(aa) * rr);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}

/** The two end marks lining the krill up with the finger: dashed uprights at x0 and x1 from y0 to y1. */
export function drawMarks(ctx: CanvasRenderingContext2D, x0: number, x1: number, y0: number, y1: number, u: number): void {
  if (u <= 0.005) return;
  ctx.save();
  ctx.globalAlpha = u;
  ctx.setLineDash([18, 14]);
  ctx.lineWidth = 6;
  ctx.strokeStyle = GOLD;
  for (const x of [x0, x1]) {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + (y1 - y0) * u);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the mood

export function drawMood(ctx: CanvasRenderingContext2D, m: Mood): void {
  const full = (): void => ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  ctx.save();
  const wash = (alpha: number, colour: string, op: GlobalCompositeOperation): void => {
    if (alpha <= 0.005) return;
    ctx.globalCompositeOperation = op;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    full();
  };
  wash(m.warm, '#ffc070', 'soft-light');
  wash(m.cool, '#5d88d0', 'soft-light');
  wash(m.wry, '#9a7fc0', 'soft-light');
  wash(m.wry * 0.5, '#808080', 'saturation');
  wash(m.dark, '#020611', 'multiply');
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  const v = ctx.createRadialGradient(VIDEO.width / 2, VIDEO.height * 0.42, VIDEO.height * 0.3, VIDEO.width / 2, VIDEO.height * 0.42, VIDEO.height * 0.78);
  v.addColorStop(0, 'rgba(2,8,20,0)');
  v.addColorStop(1, 'rgba(2,8,20,0.42)');
  ctx.fillStyle = v;
  full();
  wash(m.flash, '#fffbea', 'source-over');
  ctx.restore();
}

export { PAPER_ON_INK };
