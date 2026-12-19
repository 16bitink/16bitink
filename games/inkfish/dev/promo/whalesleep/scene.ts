import { INK, PAPER, Pen } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { type TextInk } from '../captions';
import { CHALK, INK_BG, PAPER_ON_INK } from '../kraken/scenery';
import { VIDEO } from '../short';
import { type BoatLook, BOAT, type ClockLook, type Mood, SURFACE, type View } from './story';

/**
 * The sea and the props round the sleeping whales, in the game's pen and
 * ink: paper under a wash that darkens with depth (so the camera sinking
 * or rising changes the water), light rays from the surface, the research
 * boat with its gull, the clock in its bubble, the stone beam, the plumb
 * line, the alarm clock and the tiny fish.
 */
export { CHALK, INK_BG, PAPER_ON_INK };
export const GOLD = '#f5c84a';
export const GOLD_INK: TextInk = { fill: GOLD, halo: INK_BG };
const STONE = '#c9bfa6';
const HULL = '#f6f1e4';
const RED = '#d9533a';

type Rgb = readonly [number, number, number];
/** The water's colour by world depth: pale teal at the surface, ink-black far down. */
const DEPTH: readonly (readonly [number, Rgb])[] = [
  [SURFACE, [86, 150, 184]],
  [700, [40, 100, 148]],
  [1700, [20, 60, 108]],
  [3200, [8, 26, 58]],
  [5200, [3, 9, 24]],
];

function depthColour(y: number): Rgb {
  if (y <= DEPTH[0]![0]) return DEPTH[0]![1];
  for (let i = 1; i < DEPTH.length; i++) {
    const [y1, c1] = DEPTH[i]!;
    const [y0, c0] = DEPTH[i - 1]!;
    if (y <= y1) {
      const u = (y - y0) / (y1 - y0);
      return [c0[0] + (c1[0] - c0[0]) * u, c0[1] + (c1[1] - c0[1]) * u, c0[2] + (c1[2] - c0[2]) * u];
    }
  }
  return DEPTH[DEPTH.length - 1]![1];
}

/** The paper, washed with the water's colour for the depth each row of the screen shows. */
export function drawWater(ctx: CanvasRenderingContext2D, sheet: HTMLCanvasElement, v: View): void {
  ctx.drawImage(sheet, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
  for (let i = 0; i <= 12; i++) {
    const sy = (i / 12) * VIDEO.height;
    const c = depthColour(v.y + (sy - 960) / v.zoom);
    g.addColorStop(i / 12, `rgba(${c.map((x) => Math.round(x)).join(',')},0.95)`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** Slanted shafts of light from the surface, swaying (screen px). */
export function drawRays(ctx: CanvasRenderingContext2D, v: View, loop: number, strength: number): void {
  const top = 960 + (SURFACE - v.y) * v.zoom;
  const len = 2600 * v.zoom;
  const from = Math.max(top, -200);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, top, 0, top + len);
  g.addColorStop(0, `rgba(190,225,240,${(0.2 * strength).toFixed(3)})`);
  g.addColorStop(1, 'rgba(190,225,240,0)');
  ctx.fillStyle = g;
  for (let i = -6; i < 14; i++) {
    const wx = i * 330 + 40 * Math.sin(2 * Math.PI * (2 * loop) + i * 1.7);
    const w = (70 + 40 * ((i * 7) % 3)) * v.zoom;
    const x0 = 540 + (wx - v.x) * v.zoom;
    const lean = 0.22 * len;
    ctx.beginPath();
    ctx.moveTo(x0, from);
    ctx.lineTo(x0 + w, from);
    ctx.lineTo(x0 + w + lean + 60 * v.zoom, top + len);
    ctx.lineTo(x0 + lean - 40 * v.zoom, top + len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A veil of the deep water over what was drawn so far, to push the next row of whales back. */
export function drawHaze(ctx: CanvasRenderingContext2D, alpha: number): void {
  ctx.fillStyle = `rgba(6,20,44,${alpha.toFixed(3)})`;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

/** The mood's tints over the whole picture. */
export function drawMood(ctx: CanvasRenderingContext2D, m: Mood): void {
  const wash = (colour: string, alpha: number): void => {
    if (alpha <= 0.004) return;
    ctx.fillStyle = colour.replace('A', alpha.toFixed(3));
    ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  };
  wash('rgba(255,196,96,A)', 0.2 * m.warm);
  wash('rgba(8,14,44,A)', 0.32 * m.dusk);
  wash('rgba(255,252,236,A)', m.flash);
}

/** A vignette: the corners dark. */
export function drawVignette(ctx: CanvasRenderingContext2D, strength: number): void {
  const g = ctx.createRadialGradient(540, 960, 520, 540, 960, 1250);
  g.addColorStop(0, 'rgba(2,6,16,0)');
  g.addColorStop(1, `rgba(2,6,16,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
}

// ---------------------------------------------------------------- world props (world px; the caller has entered the world)

/** The tiny fish at the whale's head: orange, pen drawn, about 90 px nose to tail. */
export function drawFish(ctx: CanvasRenderingContext2D, x: number, y: number, flip: number, wiggle: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  const pen = new Pen(ctx, 4401 + boil * 977, 0.7);
  const tail = [{ x: -34, y: 0 }, { x: -62, y: -20 + 4 * wiggle }, { x: -56, y: 0 }, { x: -62, y: 20 + 4 * wiggle }];
  const body = Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    return { x: 40 * Math.cos(a), y: 22 * Math.sin(a) };
  });
  pen.fill(tail, '#fffaf0', 1);
  pen.fill(tail, '#ee8a2c', 0.9);
  pen.stroke([...tail, tail[0]!], 3, INK, 1, false);
  pen.fill(body, '#fffaf0', 1);
  pen.fill(body, '#f29a38', 0.92);
  pen.clipped(body, () => {
    ctx.fillStyle = 'rgba(120,50,10,0.3)';
    ctx.fillRect(-45, 8, 90, 20);
    pen.hair([{ x: 6, y: -22 }, { x: 10, y: 22 }], 5, '#fffaf0', 0.85);
  });
  pen.stroke([...body, body[0]!], 3.4, INK, 1, true);
  pen.dot(24, -6, 5.5, '#fffaf0');
  pen.dot(25, -6, 3, INK);
  ctx.restore();
}

/** The stone beam resting on the heads: a long slab with a lip and cracks, drawn from `x0` to `x1` at the top `y`. */
export function drawBeamSlab(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, h: number, alpha: number, boil: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const pen = new Pen(ctx, 5501 + boil * 977, 1.4);
  const slab = [{ x: x0, y }, { x: x1, y }, { x: x1 + 14, y: y + h }, { x: x0 - 14, y: y + h }];
  pen.fill(slab, '#fffaf0', 1);
  pen.fill(slab, STONE, 0.95);
  pen.clipped(slab, () => {
    ctx.fillStyle = 'rgba(40,30,12,0.28)';
    ctx.fillRect(x0 - 20, y + h * 0.66, x1 - x0 + 40, h);
    for (let x = x0; x < x1; x += 22) pen.hair([{ x, y: y + h * 0.7 }, { x: x - 10, y: y + h }], 1.6, INK, 0.4);
    pen.hair([{ x: x0, y: y + h * 0.22 }, { x: x1, y: y + h * 0.22 }], 2, INK, 0.45);
  });
  pen.stroke([...slab, slab[0]!], 5, INK, 1, true);
  const rng = createRng(77);
  for (let i = 0; i < 5; i++) {
    const cx = x0 + (x1 - x0) * (0.1 + 0.18 * i + 0.05 * rng());
    pen.hair([{ x: cx, y: y + 4 }, { x: cx + 10, y: y + h * 0.4 }, { x: cx - 4, y: y + h * 0.7 }], 2, INK, 0.7);
  }
  ctx.restore();
}

/** A vertical measure from y0 to y1 at x, with end bars (world px), `u` 0 .. 1 drawing it down. */
export function drawMeasureLine(ctx: CanvasRenderingContext2D, x: number, y0: number, y1: number, u: number, width: number): void {
  if (u <= 0) return;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  const yEnd = y0 + (y1 - y0) * u;
  ctx.beginPath();
  ctx.moveTo(x, y0);
  ctx.lineTo(x, yEnd);
  ctx.moveTo(x - 36, y0);
  ctx.lineTo(x + 36, y0);
  if (u > 0.98) {
    ctx.moveTo(x - 36, y1);
    ctx.lineTo(x + 36, y1);
  }
  ctx.stroke();
  ctx.restore();
}

/** The plumb line: a cord from the top with a bob, swung `angle` rad (world px). */
export function drawPlumb(ctx: CanvasRenderingContext2D, x: number, yTop: number, length: number, angle: number, alpha: number): void {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, yTop);
  ctx.rotate(angle);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, length);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#e9b82e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, length + 80);
  ctx.lineTo(-26, length + 20);
  ctx.lineTo(26, length + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------- the boat

/** The research boat, `BOAT.length` px nose to stern, local px: the waterline at y 0, the bow to the right. */
export function drawBoat(ctx: CanvasRenderingContext2D, look: BoatLook, boil: number): void {
  const pen = new Pen(ctx, 6601 + boil * 977, 1.3);
  ctx.save();
  ctx.translate(look.x, look.y);
  ctx.rotate(look.rot);
  const hull = [{ x: -262, y: -30 }, { x: 268, y: -46 }, { x: 242, y: 20 }, { x: 192, y: BOAT.draft }, { x: -200, y: BOAT.draft }, { x: -262, y: 10 }];
  pen.fill(hull, HULL, 1);
  pen.clipped(hull, () => {
    ctx.fillStyle = RED;
    ctx.fillRect(-300, 4, 600, 22);
    ctx.fillStyle = 'rgba(30,50,70,0.3)';
    ctx.fillRect(-300, 30, 600, 60);
    for (let x = -250; x < 250; x += 16) pen.hair([{ x, y: 30 }, { x: x - 8, y: BOAT.draft }], 1.4, INK, 0.4);
  });
  pen.stroke([...hull, hull[0]!], 5.5, INK, 1, true);
  // The cabin, its windows, the mast with a radar bar and a flag.
  const cabin = [{ x: -130, y: -32 }, { x: -120, y: -118 }, { x: 60, y: -118 }, { x: 90, y: -36 }];
  pen.fill(cabin, '#fffaf0', 1);
  pen.fill(cabin, HULL, 0.95);
  pen.stroke([...cabin, cabin[0]!], 4.4, INK, 1, true);
  const roof = [{ x: -140, y: -118 }, { x: 74, y: -118 }, { x: 74, y: -132 }, { x: -140, y: -132 }];
  pen.fill(roof, '#d9d2c0', 1);
  pen.stroke([...roof, roof[0]!], 4, INK, 1, false);
  for (const wx of [-95, -30, 35]) {
    const win = [{ x: wx, y: -100 }, { x: wx + 44, y: -100 }, { x: wx + 44, y: -58 }, { x: wx, y: -58 }];
    pen.fill(win, '#1d2a3a', 1);
    pen.hair([{ x: wx + 6, y: -64 }, { x: wx + 20, y: -92 }], 4, '#cfe0ee', 0.8);
    pen.stroke([...win, win[0]!], 3.2, INK, 1, false);
  }
  pen.stroke([{ x: -60, y: -132 }, { x: -60, y: -230 }], 5, INK, 1, false);
  const spin = Math.sin(boil * 1.7);
  pen.stroke([{ x: -60 - 52 * spin, y: -228 }, { x: -60 + 52 * spin, y: -228 }], 6, INK, 1, false);
  pen.stroke([{ x: 40, y: -132 }, { x: 40, y: -190 }], 4, INK, 1, false);
  const flag = [{ x: 40, y: -190 }, { x: 96, y: -176 + 4 * spin }, { x: 40, y: -160 }];
  pen.fill(flag, '#2f78b8', 1);
  pen.stroke([...flag, flag[0]!], 3, INK, 1, false);
  // A lifebuoy on the side of the cabin.
  const ring = Array.from({ length: 18 }, (_, i) => ({ x: 130 + 20 * Math.cos((i / 18) * 6.283), y: -80 + 20 * Math.sin((i / 18) * 6.283) }));
  pen.fill(ring, '#fffaf0', 1);
  pen.stroke([...ring, ring[0]!], 4, RED, 1, false);
  pen.dot(130, -80, 7, '#2a4a66');
  // The gull on the roof.
  drawGull(ctx, pen, -20 + 90 * look.gull, -134 - 300 * look.gull, look.gull, boil);
  ctx.restore();
}

function drawGull(ctx: CanvasRenderingContext2D, pen: Pen, x: number, y: number, flung: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(flung * 0.6 * Math.sin(boil * 3));
  const body = Array.from({ length: 20 }, (_, i) => ({ x: 34 * Math.cos((i / 20) * 6.283), y: -22 + 22 * Math.sin((i / 20) * 6.283) }));
  pen.fill(body, '#fffaf0', 1);
  pen.stroke([...body, body[0]!], 3.4, INK, 1, true);
  const wing = flung > 0.05 ? [{ x: -10, y: -26 }, { x: -70, y: -70 - 20 * Math.sin(boil * 4) }, { x: -40, y: -20 }] : [{ x: -24, y: -26 }, { x: 8, y: -22 }, { x: -16, y: -8 }];
  pen.fill(wing, '#b9b4a8', 1);
  pen.stroke([...wing, wing[0]!], 2.6, INK, 1, false);
  const beak = [{ x: 34, y: -30 }, { x: 56, y: -26 }, { x: 34, y: -22 }];
  pen.fill(beak, '#ee9d2a', 1);
  pen.stroke([...beak, beak[0]!], 2.4, INK, 1, false);
  pen.dot(26, -32, flung > 0.05 ? 6 : 4, '#fffaf0');
  pen.dot(27, -32, flung > 0.05 ? 2.6 : 3, INK);
  pen.stroke([{ x: -2, y: 0 }, { x: -2, y: 14 }], 3, '#ee9d2a', 1, false);
  pen.stroke([{ x: 10, y: 0 }, { x: 10, y: 14 }], 3, '#ee9d2a', 1, false);
  ctx.restore();
}

// ---------------------------------------------------------------- screen props (screen px)

/** An alarm clock, `size` px across the face, its bells shaking. */
export function drawAlarm(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, shake: number, boil: number): void {
  const pen = new Pen(ctx, 7701 + boil * 977, 1.1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.07 * shake);
  const r = size / 2;
  for (const s of [-1, 1]) {
    const bell = Array.from({ length: 14 }, (_, i) => ({ x: s * r * 0.62 + 0.3 * r * Math.cos((i / 14) * 6.283), y: -r * 0.95 + 0.22 * r * Math.sin((i / 14) * 6.283) }));
    pen.fill(bell, '#e9b82e', 1);
    pen.stroke([...bell, bell[0]!], 4, INK, 1, false);
  }
  pen.stroke([{ x: -r * 0.55, y: r * 0.9 }, { x: -r * 0.8, y: r * 1.15 }], 6, INK, 1, false);
  pen.stroke([{ x: r * 0.55, y: r * 0.9 }, { x: r * 0.8, y: r * 1.15 }], 6, INK, 1, false);
  const face = Array.from({ length: 32 }, (_, i) => ({ x: r * Math.cos((i / 32) * 6.283), y: r * Math.sin((i / 32) * 6.283) }));
  pen.fill(face, '#fffaf0', 1);
  pen.fill(face, '#d9533a', 0.55);
  pen.stroke([...face, face[0]!], 6, INK, 1, true);
  const inner = face.map((p) => ({ x: p.x * 0.78, y: p.y * 0.78 }));
  pen.fill(inner, '#fffaf0', 1);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    pen.stroke([{ x: Math.sin(a) * r * 0.62, y: -Math.cos(a) * r * 0.62 }, { x: Math.sin(a) * r * 0.72, y: -Math.cos(a) * r * 0.72 }], 3.5, INK, 1, false);
  }
  pen.stroke([{ x: 0, y: 0 }, { x: r * 0.3, y: -r * 0.4 }], 6, INK, 1, false);
  pen.stroke([{ x: 0, y: 0 }, { x: -r * 0.1, y: -r * 0.6 }], 4.5, INK, 1, false);
  ctx.restore();
}

/** The clock in its bubble (screen px): a pale bubble, a clock face, the 10 to 15 minute wedge in gold and the minute hand. */
export function drawClockBubble(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, look: ClockLook, boil: number): void {
  if (look.pop <= 0.01) return;
  const r = radius * (0.35 + 0.65 * look.pop) * (1 + 0.025 * Math.sin(boil * 2.1));
  const pen = new Pen(ctx, 8801 + boil * 977, 1.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, look.pop * 1.4);
  const ring = Array.from({ length: 40 }, (_, i) => ({ x: r * Math.cos((i / 40) * 6.283), y: r * Math.sin((i / 40) * 6.283) }));
  pen.fill(ring, '#e9f3f6', 0.92);
  pen.stroke([...ring, ring[0]!], 7, '#f4eddc', 1, true);
  pen.stroke([...ring, ring[0]!], 3, INK, 1, true);
  pen.hair(Array.from({ length: 8 }, (_, i) => ({ x: r * 0.8 * Math.cos(-2.5 + i * 0.12), y: r * 0.8 * Math.sin(-2.5 + i * 0.12) })), 7, '#ffffff', 0.9);
  const face = r * 0.74;
  const at = (min: number, k: number): { x: number; y: number } => ({ x: Math.sin((min / 60) * 6.283) * face * k, y: -Math.cos((min / 60) * 6.283) * face * k });
  if (look.wedge > 0.01) {
    const to = 10 + 5 * look.wedge;
    ctx.fillStyle = GOLD;
    ctx.globalAlpha = 0.9 * Math.min(1, look.pop * 1.4);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, face * 0.96, -Math.PI / 2 + (10 / 60) * 6.283, -Math.PI / 2 + (to / 60) * 6.283);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = Math.min(1, look.pop * 1.4);
  }
  for (let m = 0; m < 60; m += 5) pen.stroke([at(m, 0.88), at(m, 1)], m % 15 === 0 ? 6 : 3.5, INK, 1, false);
  pen.stroke([{ x: 0, y: 0 }, at(look.minutes, 0.9)], 7.5, INK, 1, false);
  pen.stroke([{ x: 0, y: 0 }, at(0, 0.5)], 7, INK, 1, false);
  pen.dot(0, 0, 11, INK);
  ctx.restore();
}

/** Comic shock lines in a ring round `at` (screen px), `u` 0 .. 1 over the burst. */
export function drawShockLines(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, u: number): void {
  if (u <= 0) return;
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineCap = 'round';
  ctx.lineWidth = 11 * u;
  ctx.globalAlpha = u;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.283 + 0.2;
    const r0 = size * (0.5 + 0.25 * (1 - u));
    const r1 = r0 + size * (0.3 + 0.1 * (i % 3));
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}
