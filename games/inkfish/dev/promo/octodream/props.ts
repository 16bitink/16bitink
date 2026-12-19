import { ellipse, INK, Pen, type Pt } from '../../../src/art/pen';
import { BOIL_FRAMES } from '../../../src/art/textures';
import { lump } from './den';
import { waveAt } from './story';

/** The brain-wave monitor, the glowing brain and the thought bubble, in pen. */

const PAPER_FILL = '#fffaf0';
const BRAIN = '#eb9fa8';
const BRAIN_DARK = '#a8505f';

const penOf = (ctx: CanvasRenderingContext2D, seed: number, boil: number, wobble = 1.1): Pen => new Pen(ctx, seed + (boil % BOIL_FRAMES) * 977, wobble);

/** A brain, front on: two lobes with a fissure and wavy folds, a soft glow and rays behind. */
export function drawBrain(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, glow: number, boil: number, t: number): void {
  const r = size / 2;
  ctx.save();
  const halo = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * (1.5 + 0.9 * glow));
  halo.addColorStop(0, `rgba(255,244,170,${0.85 * glow})`);
  halo.addColorStop(0.5, `rgba(255,214,120,${0.4 * glow})`);
  halo.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
  ctx.restore();
  const pen = penOf(ctx, 3300, boil);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(255,236,150,${0.85 * glow})`;
  ctx.lineWidth = 8;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const near = r * (1.18 + 0.05 * Math.sin(t * 9 + i));
    const far = r * (1.32 + 0.22 * glow * (0.5 + 0.5 * Math.sin(t * 7 + i * 1.7)));
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * near, cy + Math.sin(a) * near * 0.85);
    ctx.lineTo(cx + Math.cos(a) * far, cy + Math.sin(a) * far * 0.85);
    ctx.stroke();
  }
  ctx.restore();
  const left = lump(cx - r * 0.5, cy, r * 0.6, r * 0.78, 41, 0.07);
  const right = lump(cx + r * 0.5, cy, r * 0.6, r * 0.78, 42, 0.07);
  for (const lobe of [left, right]) {
    pen.fill(lobe, PAPER_FILL, 1);
    pen.fill(lobe, BRAIN, 0.95);
    pen.clipped(lobe, () => {
      pen.hatch(lobe, 13, 0.8, 1.2, { color: BRAIN_DARK, alpha: 0.28, onlyBelow: cy });
      for (let k = 0; k < 6; k++) {
        const y = cy - r * 0.6 + k * r * 0.24;
        const side = lobe === left ? -1 : 1;
        const fold: Pt[] = Array.from({ length: 14 }, (_, i) => ({ x: cx + side * r * (0.1 + i * 0.085), y: y + Math.sin(i * 1.7 + k * 2.1) * r * 0.075 }));
        pen.stroke(fold, 3, BRAIN_DARK, 0.85, false);
      }
    });
    pen.closed(lobe, 4, INK);
  }
  pen.stroke([{ x: cx, y: cy - r * 0.74 }, { x: cx + 5, y: cy }, { x: cx - 4, y: cy + r * 0.74 }], 4.5, INK);
}

/** The monitor: a pen-drawn screen with a grid and the brain-wave line. `drop` 1 in place .. 0 above the frame. */
export function drawMonitor(ctx: CanvasRenderingContext2D, drop: number, busy: number, t: number, boil: number): void {
  const x0 = 100;
  const w = 880;
  const y0 = 290 - (1 - drop) * 520;
  const h = 230;
  const pen = penOf(ctx, 5100, boil);
  const frame: Pt[] = [{ x: x0, y: y0 }, { x: x0 + w, y: y0 }, { x: x0 + w, y: y0 + h }, { x: x0, y: y0 + h }];
  pen.fill(frame, PAPER_FILL, 1);
  pen.fill(frame, '#0c2b2e', 0.97);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 14, y0 + 14, w - 28, h - 28);
  ctx.clip();
  ctx.strokeStyle = 'rgba(120,230,200,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(x0 + (w / 8) * i, y0);
    ctx.lineTo(x0 + (w / 8) * i, y0 + h);
    ctx.stroke();
  }
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x0, y0 + (h / 4) * i);
    ctx.lineTo(x0 + w, y0 + (h / 4) * i);
    ctx.stroke();
  }
  const pts: Pt[] = Array.from({ length: 121 }, (_, i) => {
    const u = i / 120;
    return { x: x0 + 14 + u * (w - 28), y: y0 + h / 2 - waveAt(u, busy, t) * (h * 0.36) };
  });
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(124,240,201,0.35)';
  ctx.lineWidth = 17;
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.strokeStyle = '#a8ffe0';
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  pen.closed(frame, 6, INK);
  pen.closed([{ x: x0 + 14, y: y0 + 14 }, { x: x0 + w - 14, y: y0 + 14 }, { x: x0 + w - 14, y: y0 + h - 14 }, { x: x0 + 14, y: y0 + h - 14 }], 2.4, INK);
  // The stand.
  pen.stroke([{ x: x0 + w / 2 - 40, y: y0 + h }, { x: x0 + w / 2 - 60, y: y0 + h + 44 }, { x: x0 + w / 2 + 60, y: y0 + h + 44 }, { x: x0 + w / 2 + 40, y: y0 + h }], 5, INK);
}

/** The thought bubble: a scalloped cloud with three small bubbles trailing down to the sleeper. */
export function bubblePath(cx: number, cy: number, rx: number, ry: number, scale: number): Pt[] {
  return Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * Math.PI * 2;
    const k = (1 + 0.075 * Math.abs(Math.sin(a * 6))) * scale;
    return { x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k };
  });
}

export function drawBubble(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, grow: number, tail: Pt, boil: number, tint: string): void {
  if (grow <= 0.01) return;
  const pen = penOf(ctx, 6200, boil);
  const bob = 1 + 0.015 * Math.sin(boil * 2.1);
  const cloud = bubblePath(cx, cy, rx, ry, grow * bob);
  pen.fill(cloud, PAPER_FILL, 1);
  pen.fill(cloud, tint, 0.55);
  pen.closed(cloud, 5.5, INK);
  // Trail: three bubbles from the cloud down to the octopus's head, the biggest nearest the cloud.
  const from = cy + ry * grow;
  ([[0.2, 46], [0.5, 33], [0.8, 22]] as const).forEach(([k, r0], i) => {
    const x = cx + (tail.x - cx) * k + 10 * Math.sin(boil * 1.3 + i);
    const y = from + (tail.y - from) * k + r0 * 0.4;
    const r = r0 * grow;
    const dot = ellipse(x, y, r, r, 18);
    pen.fill(dot, PAPER_FILL, 1);
    pen.fill(dot, tint, 0.55);
    pen.closed(dot, 4, INK);
  });
}

/** A four-point sparkle. */
function sparkle(pen: Pen, x: number, y: number, r: number, colour: string): void {
  const star: Pt[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.28 : r;
    star.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr });
  }
  pen.fill(star, colour, 1);
  pen.closed(star, 3, INK);
}

/** Twinkling stars and a swirl inside the empty dream bubble. */
export function drawDreamSwirl(ctx: CanvasRenderingContext2D, cx: number, cy: number, t: number, alpha: number, boil: number): void {
  if (alpha <= 0.01) return;
  const pen = penOf(ctx, 7300, boil);
  ctx.save();
  ctx.globalAlpha = alpha;
  const spiral: Pt[] = Array.from({ length: 60 }, (_, i) => {
    const a = i * 0.3 + t * 1.6;
    const r = 18 + i * 3.6;
    return { x: cx + Math.cos(a) * r * 1.35, y: cy + Math.sin(a) * r * 0.85 };
  });
  pen.stroke(spiral, 5, '#7a5fb8', 0.85, false);
  ([[-250, -110, 46, 0], [220, -130, 38, 1.3], [-170, 120, 34, 2.1], [250, 100, 52, 3.4], [20, -190, 30, 4.2]] as const).forEach(([dx, dy, r, ph]) => {
    const tw = 0.65 + 0.35 * Math.sin(t * 6 + ph);
    sparkle(pen, cx + dx, cy + dy, r * tw, '#ffe58a');
  });
  ctx.restore();
}

/** A small pen-drawn heart. */
export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number, boil: number): void {
  if (alpha <= 0.01) return;
  const pen = penOf(ctx, 7400, boil, 0.8);
  const pts: Pt[] = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    return { x: x + (size / 34) * 16 * Math.sin(a) ** 3, y: y - (size / 34) * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) };
  });
  ctx.save();
  ctx.globalAlpha = alpha;
  pen.fill(pts, '#f27a96', 1);
  pen.closed(pts, 3, INK);
  ctx.restore();
}

/** Two cables from the monitor to pads on the sleeper's head. */
export function drawWires(ctx: CanvasRenderingContext2D, pads: readonly Pt[], from: readonly Pt[], k: number, boil: number): void {
  if (k <= 0.01) return;
  const pen = penOf(ctx, 7500, boil, 0.8);
  pads.forEach((pad, i) => {
    const a = from[i]!;
    const pts: Pt[] = Array.from({ length: 30 }, (_, j) => {
      const u = (j / 29) * k;
      const mx = a.x + (i ? 130 : -130);
      const my = (a.y + pad.y) / 2;
      return { x: (1 - u) ** 2 * a.x + 2 * u * (1 - u) * mx + u * u * pad.x, y: (1 - u) ** 2 * a.y + 2 * u * (1 - u) * my + u * u * pad.y };
    });
    pen.stroke(pts, 6, INK, 0.95, false);
    if (k > 0.95) {
      pen.fill(ellipse(pad.x, pad.y, 15, 11, 14), '#d8e2e6', 1);
      pen.closed(ellipse(pad.x, pad.y, 15, 11, 14), 3, INK);
    }
  });
}

/** A wooden floor from y0 down, with planks, and a ball of yarn. */
export function drawFloor(ctx: CanvasRenderingContext2D, y0: number, boil: number): void {
  const pen = penOf(ctx, 7600, boil);
  const floor: Pt[] = [{ x: -20, y: y0 }, { x: 1100, y: y0 + 8 }, { x: 1100, y: 1940 }, { x: -20, y: 1940 }];
  pen.fill(floor, '#fffaf0', 1);
  pen.fill(floor, '#b8764a', 0.9);
  pen.hatch(floor, 14, 0.05, 1.3, { color: '#6a3a1c', alpha: 0.3 });
  pen.stroke([{ x: 0, y: y0 }, { x: 1080, y: y0 + 8 }], 5, INK);
  [y0 + 150, y0 + 330, y0 + 540, y0 + 780].forEach((y, i) => pen.stroke([{ x: 0, y }, { x: 540, y: y + 5 * (i % 2 ? 1 : -1) }, { x: 1080, y }], 3, '#4a2410', 0.8, false));
  const ball = ellipse(880, y0 + 260, 82, 82, 30);
  pen.fill(ball, '#fffaf0', 1);
  pen.fill(ball, '#4aa3c2', 0.95);
  pen.clipped(ball, () => [-50, -20, 10, 40].forEach((o) => pen.stroke([{ x: 790, y: y0 + 230 + o }, { x: 880, y: y0 + 300 + o }, { x: 970, y: y0 + 250 + o }], 3, '#17566e', 0.85, false)));
  pen.closed(ball, 4, INK);
  pen.stroke([{ x: 820, y: y0 + 330 }, { x: 740, y: y0 + 370 }, { x: 650, y: y0 + 350 }], 4, '#4aa3c2', 1, false);
}
