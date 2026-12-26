import { INK, PAPER, type Pt } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { CAPTION_FONT, drawTextLine, type TextInk } from '../captions';
import { glow, poly, type Rgb, rgb, wash } from '../inky/paint';
import { spline } from '../octopus/geom';
import { VIDEO } from '../short';
import { HALO, limb, penOf, pt, shape, speckle } from './ink';
import type { Ramp } from '../inky/colour';
import { cycles } from './story';

/** Backgrounds and props: the water inside the tank, the halls, the poster and the ring ropes, the ruler, the labels. */

const { width: W, height: H } = VIDEO;

export interface Mood { readonly top: string; readonly mid: string; readonly low: string; readonly ray: Rgb; readonly sand: readonly [string, string] }
export const MOODS = {
  tank: { top: '#58d0d2', mid: '#1f8fa2', low: '#0c4a62', ray: [190, 255, 246], sand: ['#c9b27a', '#6d6a4c'] },
  ring: { top: '#7a2b3c', mid: '#4a1c3a', low: '#1c0f26', ray: [255, 214, 140], sand: ['#b98a5c', '#4a2c34'] },
  slow: { top: '#1b4a78', mid: '#123058', low: '#081428', ray: [130, 190, 255], sand: ['#6f7f94', '#20304a'] },
  moss: { top: '#a6dcae', mid: '#4fa58a', low: '#1d5a58', ray: [240, 255, 200], sand: ['#dcc78c', '#7c7c50'] },
  coral: { top: '#ffd9a6', mid: '#e89a78', low: '#8a4a5a', ray: [255, 244, 210], sand: ['#f0d29a', '#a06c54'] },
} as const satisfies Record<string, Mood>;

/** Water with light falling through it, rocks at the back, a hatched sand floor from floorY down. */
export function drawWater(ctx: CanvasRenderingContext2D, mood: Mood, t: number, floorY: number, boil: number, rocks = true): void {
  ctx.fillStyle = wash(ctx, 0, 0, 0, H, [[0, mood.top], [0.42, mood.mid], [1, mood.low]]);
  ctx.fillRect(-80, -80, W + 160, H + 160);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 175 + 26 * Math.sin(cycles(3, t) + i * 1.9);
    const w = 44 + 34 * (i % 3);
    poly(ctx, [pt(x, -80), pt(x + w, -80), pt(x + w - 210, floorY + 80), pt(x - 300, floorY + 80)], wash(ctx, 0, 0, 0, floorY, [[0, rgb(mood.ray, 0.17)], [1, rgb(mood.ray, 0)]]));
  }
  ctx.restore();
  const pen = penOf(ctx, 1000, boil, 1.5);
  const rng = createRng(1001);
  if (rocks) {
    for (let i = 0; i < 7; i++) {
      const x = -40 + i * 190 + rng() * 60;
      const [rx, ry] = [110 + rng() * 80, 90 + rng() * 150];
      const rock = Array.from({ length: 24 }, (_, j) => {
        const a = Math.PI + (j / 23) * Math.PI;
        const q = 1 + 0.07 * Math.sin(a * 5 + i * 2);
        return pt(x + Math.cos(a) * rx * q, floorY + 20 + Math.sin(a) * ry * q);
      });
      ctx.save();
      ctx.globalAlpha = 0.72;
      poly(ctx, rock, wash(ctx, 0, floorY - ry, 0, floorY + 20, [[0, mood.mid], [1, mood.low]]));
      pen.hatch(rock, 13, 0.7, 1.6, { alpha: 0.25 });
      pen.stroke(rock, 3.4, INK, 0.6, false);
      ctx.restore();
    }
  }
  const ground = [pt(-80, floorY + 10), ...Array.from({ length: 13 }, (_, i) => pt(i * 95 - 30, floorY + 9 * Math.sin(i * 1.7))), pt(W + 80, floorY), pt(W + 80, H + 80), pt(-80, H + 80)];
  poly(ctx, ground, wash(ctx, 0, floorY, 0, floorY + 620, [[0, mood.sand[0]], [1, mood.sand[1]]]));
  pen.stroke(ground.slice(0, -2), 4.5, INK, 0.9, false);
  for (let i = 0; i < 46; i++) {
    const [x, y] = [rng() * W, floorY + 34 + rng() * 620];
    pen.hair([pt(x, y), pt(x + 22 + rng() * 46, y - 5), pt(x + 60 + rng() * 60, y + 2)], 2.2, INK, 0.32);
  }
  speckle(ctx, W / 2, floorY + 330, 620, 280, 120, 3.4, INK, 0.35, 1002);
}

/** Little bubbles rising behind everything. */
export function drawRising(ctx: CanvasRenderingContext2D, t: number, n: number): void {
  const rng = createRng(1010);
  ctx.save();
  ctx.strokeStyle = 'rgba(240,255,255,0.8)';
  ctx.fillStyle = 'rgba(230,255,255,0.22)';
  for (let i = 0; i < n; i++) {
    const r = 5 + rng() * 11;
    const laps = 2 + Math.floor(rng() * 3);
    const y = H - (((rng() + (laps * t) / 22.5) % 1) * (H + 100) - 50);
    const x = rng() * W + 16 * Math.sin(cycles(6, t) + i * 2);
    ctx.lineWidth = Math.max(1.6, r * 0.18);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** A label on paper with an ink edge, popped to scale s, its baseline at y. */
export function drawChip(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, s: number, fill = PAPER): void {
  if (s <= 0.02) return;
  ctx.save();
  ctx.translate(x, y - size * 0.3);
  ctx.scale(s, s);
  ctx.font = `700 ${size}px ${CAPTION_FONT}`;
  const w = ctx.measureText(text).width + size * 0.7;
  const h = size * 1.05;
  ctx.fillStyle = fill;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, 0, size * 0.3);
  ctx.restore();
}

export const LABEL: TextInk = { fill: PAPER, halo: HALO };

// ---------------------------------------------------------------- his name

const RED: Ramp = [[58, 6, 14], [120, 14, 24], [186, 30, 34], [226, 62, 50], [250, 128, 100], [255, 214, 190]];

/** One boxing glove, upright, cuff at the bottom, thumb on side `s`. About 260 tall. */
function drawGlove(ctx: CanvasRenderingContext2D, s: number, boil: number, seed: number): void {
  const pen = penOf(ctx, seed, boil, 1);
  const X = (x: number, y: number): Pt => pt(x * s, y);
  const cuff = [X(-46, 62), X(50, 62), X(56, 128), X(-52, 128)];
  shape(ctx, pen, cuff, wash(ctx, -50, 0, 50, 0, [[0, '#fffaf0'], [1, '#d8cbb0']]), 5);
  for (const y of [84, 106]) pen.hair([X(-49, y), X(52, y)], 3.4, INK, 0.6);
  const mitt = spline([X(-50, 66), X(-80, 4), X(-86, -70), X(-46, -128), X(24, -134), X(80, -92), X(84, -18), X(54, 66)], 8);
  const g = ctx.createRadialGradient(-30, -80, 8, 0, -30, 150);
  for (const [u, k] of [[0, 5], [0.2, 4], [0.5, 3], [0.82, 2], [1, 1]] as const) g.addColorStop(u, rgb(RED[k]!));
  shape(ctx, pen, mitt, g, 6, { below: -20, gap: 11, angle: 0.6, alpha: 0.3 });
  const thumb = spline([X(-54, 44), X(-104, 4), X(-112, -46), X(-84, -66), X(-52, -36), X(-30, 8)], 7);
  shape(ctx, pen, thumb, g, 5.4);
  pen.stroke(spline([X(-10, -122), X(8, -76), X(54, -60)], 6), 3.4, INK, 0.6, false);
}

/** The poster on its two strings: a pair of boxing gloves and his name. Its middle at (x, y), tilted by `swing`. */
export function drawPoster(ctx: CanvasRenderingContext2D, x: number, y: number, swing: number, name: number, boil: number): void {
  const pen = penOf(ctx, 1030, boil, 1.2);
  ctx.save();
  ctx.translate(x, y - 700);
  ctx.rotate(swing);
  ctx.translate(0, 700);
  for (const s of [-1, 1]) pen.stroke([pt(s * 300, -1000), pt(s * 300, -262)], 7, '#e8d9b0', 1, false);
  const w = 372;
  const h = 268;
  shape(ctx, pen, [pt(-w, -h), pt(w, -h), pt(w, h), pt(-w, h)], wash(ctx, -w, -h, w, h, [[0, '#fff4d6'], [0.6, '#f4dfae'], [1, '#d9b97e']]), 7);
  pen.stroke([pt(-w + 20, -h + 20), pt(w - 20, -h + 20), pt(w - 20, h - 20), pt(-w + 20, h - 20), pt(-w + 20, -h + 20)], 4.5, '#b8242c', 0.95, false);
  // Rays behind the gloves.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    poly(ctx, [pt(0, 86), pt(Math.cos(a - 0.08) * 330, 86 + Math.sin(a - 0.08) * 158), pt(Math.cos(a + 0.08) * 330, 86 + Math.sin(a + 0.08) * 158)], 'rgba(238,170,60,0.45)');
  }
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 92, 88);
    ctx.rotate(s * 0.34);
    ctx.scale(1.02, 1.02);
    drawGlove(ctx, s, boil, 1040 + s);
    ctx.restore();
  }
  if (name > 0.02) {
    ctx.save();
    ctx.translate(0, -152);
    ctx.scale(name, name);
    ctx.font = `700 190px ${CAPTION_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 20;
    ctx.strokeStyle = INK;
    ctx.strokeText('TYSON', 0, 4);
    ctx.fillStyle = '#ffcf52';
    ctx.fillText('TYSON', 0, 4);
    ctx.restore();
  }
  ctx.restore();
}

/** Boxing-ring ropes across the frame, sagging, twanging by `twang`. */
export function drawRopes(ctx: CanvasRenderingContext2D, y: number, twang: number, boil: number): void {
  ([[0, RED], [92, [[60, 60, 70], [130, 130, 140], [200, 200, 204], [236, 234, 226], [255, 252, 244], [255, 255, 255]] as Ramp], [184, [[8, 18, 60], [20, 40, 110], [36, 70, 160], [70, 116, 206], [140, 180, 240], [214, 232, 255]] as Ramp]] as const).forEach(([dy, ramp], i) => {
    limb(ctx, spline([pt(-120, y + dy), pt(240, y + dy + 16 + twang), pt(540, y + dy + 22 - twang), pt(840, y + dy + 16 + twang), pt(1200, y + dy)], 10), 13, 13, ramp, 1050 + i, boil, 4);
  });
}

/** A cone of warm light from above. */
export function drawSpot(ctx: CanvasRenderingContext2D, x: number, a: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const k of [1, 0.8, 0.6]) poly(ctx, [pt(x - 60 * k, -80), pt(x + 60 * k, -80), pt(x + 560 * k, 1300), pt(x - 560 * k, 1300)], wash(ctx, 0, -80, 0, 1300, [[0, `rgba(255,226,150,${0.2 * a})`], [1, 'rgba(255,200,120,0)']]));
  ctx.restore();
}

// ---------------------------------------------------------------- his size

/** A wooden ruler from x0 (0) with 4 inches at x0 + len: inches along the top edge, centimetres along the bottom. `shown` 0..1 sweeps the marks on. */
export function drawRuler(ctx: CanvasRenderingContext2D, x0: number, y: number, len: number, shown: { inches: number; cm: number }, boil: number): void {
  const pen = penOf(ctx, 1060, boil, 0.8);
  const h = 176;
  const inch = len / 4;
  const body = [pt(-900, y), pt(W + 900, y), pt(W + 900, y + h), pt(-900, y + h)];
  shape(ctx, pen, body, wash(ctx, 0, y, 0, y + h, [[0, '#ffe2a0'], [0.5, '#f0bf66'], [1, '#c98c3e']]), 6);
  const rng = createRng(1061);
  for (let i = 0; i < 34; i++) {
    const gy = y + 12 + rng() * (h - 24);
    const gx = -500 + rng() * (W + 900);
    pen.hair([pt(gx, gy), pt(gx + 120, gy + 3), pt(gx + 260, gy - 2)], 2, '#8a5420', 0.4);
  }
  const mark = (x: number, top: boolean, l: number, w: number): void => pen.stroke([pt(x, top ? y + 3 : y + h - 3), pt(x, top ? y + 3 + l : y + h - 3 - l)], w, INK, 1, false);
  ctx.save();
  ctx.font = `700 58px ${CAPTION_FONT}`;
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i <= 80; i++) mark(x0 + (i / 16) * inch, true, i % 16 === 0 ? 46 : i % 8 === 0 ? 32 : 18, i % 16 === 0 ? 5 : 3);
  for (let i = 0; i <= 127; i++) mark(x0 + (i / 25.4) * inch, false, i % 10 === 0 ? 40 : i % 5 === 0 ? 28 : 15, i % 10 === 0 ? 4.4 : 2.2);
  for (let i = 1; i <= 4; i++) {
    const on = shown.inches * 4 >= i - 0.5;
    ctx.fillStyle = on ? '#b8242c' : INK;
    ctx.fillText(String(i), x0 + i * inch - (i === 4 ? 30 : 0), y + 92);
  }
  ctx.font = `700 42px ${CAPTION_FONT}`;
  for (let i = 1; i <= 10; i++) {
    ctx.fillStyle = shown.cm * 10 >= i - 0.5 ? '#b8242c' : INK;
    ctx.fillText(String(i), x0 + (i / 2.54) * inch - (i === 10 ? 20 : 0), y + h - 48);
  }
  ctx.restore();
}

/** Plain warm paper, faintly gridded, for the measuring table. */
export function drawTable(ctx: CanvasRenderingContext2D, boil: number): void {
  ctx.fillStyle = wash(ctx, 0, 0, 0, H, [[0, '#fdf3d8'], [0.55, '#f0dcae'], [1, '#c9a26a']]);
  ctx.fillRect(-80, -80, W + 160, H + 160);
  const pen = penOf(ctx, 1070, boil, 0.6);
  for (let i = 0; i < 17; i++) pen.hair([pt(i * 72 - 40, -60), pt(i * 72 - 40, H + 60)], 1.8, '#5a8c94', 0.35);
  for (let i = 0; i < 28; i++) pen.hair([pt(-60, i * 72 - 40), pt(W + 60, i * 72 - 40)], 1.8, '#5a8c94', 0.35);
}

// ---------------------------------------------------------------- the tank from outside

/** The glass's rectangle in glass space (the view at zoom 1). */
export const PANE = { x0: 26, x1: 1054, y0: 40, y1: 1640 } as const;
export type Frame = 'plain' | 'steel';

/** The room round the tank, in glass space, drawn far past the pane on every side. */
export function drawRoom(ctx: CanvasRenderingContext2D, frame: Frame, year: number, t: number, boil: number): void {
  const pen = penOf(ctx, 1080, boil, 1.2);
  const [x0, x1, y0, y1] = [-900, 1980, -1100, 3000];
  if (frame === 'plain') {
    // A seaside hall by day: painted boards, bunting, a sign.
    ctx.fillStyle = wash(ctx, 0, y0, 0, 2000, [[0, '#cfe6ea'], [0.6, '#a9cdd6'], [1, '#6d9aa8']]);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let x = x0; x < x1; x += 120) pen.hair([pt(x, y0), pt(x, 1700)], 4, '#35606e', 0.45);
    for (let i = 0; i < 26; i++) {
      const x = -640 + i * 92;
      const sag = 40 * Math.sin((((i % 9) + 0.5) / 9) * Math.PI);
      const y = -470 + sag;
      const sway = 6 * Math.sin(cycles(12, t) + i);
      shape(ctx, pen, [pt(x, y), pt(x + 84, y + 4), pt(x + 42 + sway, y + 104)], ['#d2383c', '#fff8ea', '#2f5aa8'][i % 3]!, 4.5);
    }
    // The sign over the tank.
    for (const s of [-1, 1]) pen.stroke([pt(540 + s * 380, -560), pt(540 + s * 380, -270)], 9, INK, 1, false);
    shape(ctx, pen, [pt(30, -280), pt(1050, -280), pt(1050, -56), pt(30, -56)], wash(ctx, 0, -280, 0, -56, [[0, '#2f6a86'], [1, '#1b435c']]), 8);
    pen.stroke([pt(50, -260), pt(1030, -260), pt(1030, -76), pt(50, -76), pt(50, -260)], 4, '#f4e3b4', 0.9, false);
    drawTextLine(ctx, 'ENGLAND', year > 0 ? 318 : 540, -122, year > 0 ? 142 : 164, 700, 1, { fill: '#fff4d6', halo: '#12303f' });
    if (year > 0) {
      ctx.save();
      ctx.translate(818, -168);
      ctx.scale(year, year);
      ctx.rotate(-0.05);
      drawTextLine(ctx, '1998', 0, 50, 158, 700, 1, { fill: '#ffcf52', halo: '#12303f' });
      ctx.restore();
    }
  } else {
    // A workshop-grey hall, a spotlight on the new tank.
    ctx.fillStyle = wash(ctx, 0, y0, 0, 2000, [[0, '#1a2436'], [0.5, '#33435c'], [1, '#141c2c']]);
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    glow(ctx, 540, 500, 1200, 1300, [150, 190, 220], 0.35, 'lighter');
    for (let y = -900; y < 1700; y += 190) {
      pen.hair([pt(x0, y), pt(x1, y)], 4, '#0a1220', 0.6);
      for (let x = x0 + ((y / 190) % 2 ? 0 : 150); x < x1; x += 300) pen.hair([pt(x, y), pt(x, y + 190)], 4, '#0a1220', 0.5);
    }
  }
  // The stand under it.
  shape(ctx, pen, [pt(-160, 1700), pt(1240, 1700), pt(1240, 3000), pt(-160, 3000)], frame === 'plain' ? wash(ctx, 0, 1700, 0, 2400, [[0, '#9a6a3c'], [1, '#4a2c1a']]) : wash(ctx, 0, 1700, 0, 2400, [[0, '#596a80'], [1, '#1c2636']]), 8, { below: 1700, gap: 26, angle: 0.05, alpha: 0.25 });
}

/** What's in the tank behind him: lit water, gravel, a surface line. Fills the pane. */
export function drawInside(ctx: CanvasRenderingContext2D, t: number, boil: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(PANE.x0 - 200, PANE.y0, PANE.x1 - PANE.x0 + 400, PANE.y1 - PANE.y0 + 300);
  ctx.clip();
  drawWater(ctx, MOODS.tank, t, 1440, boil);
  drawRising(ctx, t, 16);
  ctx.fillStyle = wash(ctx, 0, PANE.y0, 0, PANE.y0 + 90, [[0, '#dffcf6'], [0.35, '#9be8e2'], [1, 'rgba(120,226,222,0)']]);
  ctx.fillRect(-200, PANE.y0, 1480, 90);
  ctx.restore();
}

/** The pane's sheen and the tank's frame: slim and pale, or thick bolted steel with the thickness of its glass showing. */
export function drawFrame(ctx: CanvasRenderingContext2D, frame: Frame, tag: number, boil: number): void {
  const pen = penOf(ctx, 1090, boil, 1);
  const { x0, x1, y0, y1 } = PANE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, x1 - x0, y1 - y0);
  ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (const [x, w, a] of [[190, 90, 0.13], [320, 30, 0.1], [900, 130, 0.1]] as const) poly(ctx, [pt(x + 330, y0), pt(x + 330 + w, y0), pt(x + w - 330, y1), pt(x - 330, y1)], wash(ctx, 0, y0, 0, y1, [[0, `rgba(230,255,255,${a})`], [1, 'rgba(230,255,255,0)']]));
  ctx.restore();
  const steel = frame === 'steel';
  const b = steel ? 150 : 62;
  if (steel) {
    // The glass's own thickness, inside the frame.
    const d = 40;
    for (const q of [[pt(x0, y0), pt(x1, y0), pt(x1 - d, y0 + d), pt(x0 + d, y0 + d)], [pt(x0, y1), pt(x1, y1), pt(x1 - d, y1 - d), pt(x0 + d, y1 - d)], [pt(x0, y0), pt(x0 + d, y0 + d), pt(x0 + d, y1 - d), pt(x0, y1)], [pt(x1, y0), pt(x1 - d, y0 + d), pt(x1 - d, y1 - d), pt(x1, y1)]]) {
      poly(ctx, q, 'rgba(206,255,244,0.55)');
      pen.stroke([...q, q[0]!], 3.4, '#0c4a52', 0.9, false);
    }
  }
  const bar = (p: readonly Pt[], g: CanvasGradient): void => shape(ctx, pen, p, g, 7);
  const tones: readonly (readonly [number, string])[] = steel ? [[0, '#e6edf2'], [0.3, '#9aabbb'], [0.7, '#5e7082'], [1, '#2f3c4c']] : [[0, '#fffaf0'], [0.5, '#e4d9c0'], [1, '#a4967c']];
  bar([pt(x0 - b, y0 - b), pt(x0, y0 - b), pt(x0, y1 + b), pt(x0 - b, y1 + b)], wash(ctx, x0 - b, 0, x0, 0, tones));
  bar([pt(x1, y0 - b), pt(x1 + b, y0 - b), pt(x1 + b, y1 + b), pt(x1, y1 + b)], wash(ctx, x1, 0, x1 + b, 0, tones));
  bar([pt(x0 - b, y0 - b), pt(x1 + b, y0 - b), pt(x1 + b, y0), pt(x0 - b, y0)], wash(ctx, 0, y0 - b, 0, y0, tones));
  bar([pt(x0 - b, y1), pt(x1 + b, y1), pt(x1 + b, y1 + b), pt(x0 - b, y1 + b)], wash(ctx, 0, y1, 0, y1 + b, tones));
  if (!steel) return;
  const bolt = (x: number, y: number): void => {
    pen.fill(Array.from({ length: 16 }, (_, i) => pt(x + 5 + Math.cos((i / 16) * Math.PI * 2) * 34, y + 7 + Math.sin((i / 16) * Math.PI * 2) * 34)), '#141c28', 0.5);
    const hex = Array.from({ length: 6 }, (_, i) => pt(x + Math.cos((i / 6) * Math.PI * 2 + 0.3) * 32, y + Math.sin((i / 6) * Math.PI * 2 + 0.3) * 32));
    shape(ctx, pen, hex, wash(ctx, x - 30, y - 30, x + 30, y + 30, [[0, '#ffffff'], [0.5, '#a4b4c2'], [1, '#4e5e70']]), 5);
  };
  for (let i = 0; i < 9; i++) for (const x of [x0 - b / 2, x1 + b / 2]) bolt(x, y0 - b / 2 + (i * (y1 - y0 + b)) / 8);
  for (let i = 1; i < 6; i++) for (const y of [y0 - b / 2, y1 + b / 2]) if (y > 0 || i === 1 || i === 5) bolt(x0 - b / 2 + (i * (x1 - x0 + b)) / 6, y);
  if (tag > 0) {
    ctx.save();
    ctx.translate(540, y0 - 104);
    ctx.scale(tag, tag);
    shape(ctx, pen, [pt(-430, -92), pt(430, -92), pt(430, 92), pt(-430, 92)], wash(ctx, 0, -92, 0, 92, [[0, '#ffe07a'], [1, '#f0a830']]), 8);
    drawTextLine(ctx, 'EXTRA THICK', 0, 42, 142, 700, 1, { fill: INK, halo: '#ffe07a' });
    ctx.restore();
  }
}

/** The inked "BAM!" on its spiky burst. */
export function drawBam(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, boil: number): void {
  if (scale <= 0.02) return;
  const pen = penOf(ctx, 1100, boil, 1.6);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.09);
  ctx.scale(scale, scale);
  const burst = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    const r = i % 2 ? 0.66 : i % 4 ? 0.88 : 1.02;
    return pt(Math.cos(a) * 400 * r, Math.sin(a) * 212 * r);
  });
  shape(ctx, pen, burst, wash(ctx, 0, -200, 0, 200, [[0, '#fff3b8'], [1, '#ffbf3a']]), 7, { below: 60, gap: 11, alpha: 0.25 });
  ctx.font = `700 260px ${CAPTION_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 22;
  ctx.strokeStyle = INK;
  ctx.strokeText('BAM!', 0, 6);
  ctx.fillStyle = '#e23a2c';
  ctx.fillText('BAM!', 0, 6);
  ctx.restore();
}

/** Lines rushing in on a point: for the slow-motion swing and the punch at the glass. */
export function drawSpeed(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, inner: number, boil: number): void {
  if (a <= 0.01) return;
  const rng = createRng(1110 + (boil % 3));
  ctx.save();
  ctx.globalAlpha = a;
  for (let i = 0; i < 44; i++) {
    const ang = rng() * Math.PI * 2;
    const r0 = inner * (0.9 + 0.5 * rng());
    const w = 0.008 + rng() * 0.016;
    poly(ctx, [pt(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0), pt(x + Math.cos(ang - w) * 1700, y + Math.sin(ang - w) * 1700), pt(x + Math.cos(ang + w) * 1700, y + Math.sin(ang + w) * 1700)], 'rgba(255,255,255,0.75)');
  }
  ctx.restore();
}
