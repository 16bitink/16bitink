import { INK } from '../../../src/art/pen';
import { createRng } from '../../../src/logic/rng';
import { makePaper } from '../backdrop';
import { VIDEO } from '../short';

/** The reef the grouper hunts on: blue water, sunlight in slanting bands, coral heads and a sand floor, all on the game's sketchbook paper. Static; the loop's only motion is in front of it. */

const OUTLINE = INK;
const SAND_Y = 1520;

type Ctx = CanvasRenderingContext2D;

function wobble(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, seed: number, amp: number): void {
  const rng = createRng(seed);
  const ph = [rng() * 6, rng() * 6, rng() * 6];
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const k = 1 + amp * (Math.sin(3 * a + ph[0]!) * 0.5 + Math.sin(5 * a + ph[1]!) * 0.3 + Math.sin(9 * a + ph[2]!) * 0.2);
    const x = cx + Math.cos(a) * rx * k;
    const y = cy + Math.sin(a) * ry * k;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

/** A round brain coral on the sand: a dome with winding grooves. */
function brain(ctx: Ctx, x: number, base: number, r: number, body: string, shade: string, seed: number): void {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x, base, r, r * 0.78, 0, Math.PI, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(x - r, base - r, x + r * 0.6, base);
  g.addColorStop(0, body);
  g.addColorStop(1, shade);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();
  const rng = createRng(seed);
  ctx.strokeStyle = shade;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let row = 0; row < 7; row++) {
    ctx.beginPath();
    const y0 = base - r * 0.78 + row * (r * 0.14);
    ctx.moveTo(x - r, y0);
    for (let i = 1; i <= 14; i++) ctx.lineTo(x - r + (i / 14) * 2 * r, y0 + Math.sin(i * 1.3 + rng() * 2 + row) * 12);
    ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(x, base, r, r * 0.78, 0, Math.PI, 0);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.stroke();
}

/** Branching staghorn coral. */
function staghorn(ctx: Ctx, x: number, base: number, h: number, colour: string, seed: number): void {
  const rng = createRng(seed);
  const branch = (bx: number, by: number, len: number, ang: number, w: number, depth: number): void => {
    const ex = bx + Math.cos(ang) * len;
    const ey = by + Math.sin(ang) * len;
    for (const [lw, col] of [[w + 7, OUTLINE], [w, colour]] as const) {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    if (depth <= 0) return;
    branch(ex, ey, len * 0.74, ang - 0.5 - rng() * 0.3, w * 0.75, depth - 1);
    branch(ex, ey, len * 0.7, ang + 0.45 + rng() * 0.3, w * 0.75, depth - 1);
  };
  branch(x, base, h * 0.36, -Math.PI / 2, 26, 3);
  branch(x - 20, base, h * 0.3, -Math.PI / 2 - 0.55, 20, 2);
  branch(x + 20, base, h * 0.3, -Math.PI / 2 + 0.55, 20, 2);
}

/** A sea fan: a flat net of ribs. */
function fan(ctx: Ctx, x: number, base: number, h: number, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  for (let i = -6; i <= 6; i++) {
    const a = -Math.PI / 2 + i * 0.13;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + Math.cos(a) * h * 0.5 + i * 3, base + Math.sin(a) * h * 0.5, x + Math.cos(a) * h, base + Math.sin(a) * h * 0.95);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  for (const k of [0.45, 0.7]) {
    ctx.beginPath();
    for (let i = -6; i <= 6; i++) {
      const a = -Math.PI / 2 + i * 0.13;
      const px = x + Math.cos(a) * h * k;
      const py = base + Math.sin(a) * h * k;
      if (i === -6) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x, base - 18);
  ctx.stroke();
}

/** A far coral head, a pale blue silhouette: depth. */
function farHead(ctx: Ctx, x: number, base: number, r: number, seed: number): void {
  ctx.fillStyle = 'rgba(70,120,170,0.55)';
  wobble(ctx, x, base - r * 0.4, r, r * 0.7, seed, 0.14);
  ctx.fill();
}

export function makeReef(): HTMLCanvasElement {
  const canvas = makePaper();
  const ctx = canvas.getContext('2d')!;
  const w = VIDEO.width;
  const h = VIDEO.height;
  const water = ctx.createLinearGradient(0, 0, 0, SAND_Y);
  water.addColorStop(0, 'rgba(112,196,230,0.93)');
  water.addColorStop(0.55, 'rgba(52,136,196,0.93)');
  water.addColorStop(1, 'rgba(26,86,150,0.95)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, w, h);
  // Sunlight in slanting bands.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const [x0, bw, a] of [[40, 130, 0.12], [330, 90, 0.09], [610, 160, 0.11], [900, 100, 0.08]] as const) {
    const g = ctx.createLinearGradient(0, 0, 0, SAND_Y);
    g.addColorStop(0, `rgba(255,255,230,${a})`);
    g.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    ctx.lineTo(x0 + bw, 0);
    ctx.lineTo(x0 + bw - 330, SAND_Y);
    ctx.lineTo(x0 - 330, SAND_Y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Far coral heads.
  farHead(ctx, 120, SAND_Y + 6, 220, 11);
  farHead(ctx, 560, SAND_Y + 6, 170, 12);
  farHead(ctx, 980, SAND_Y + 6, 240, 13);
  // The sand.
  const sand = ctx.createLinearGradient(0, SAND_Y - 40, 0, h);
  sand.addColorStop(0, '#ead9a2');
  sand.addColorStop(1, '#c9ae6e');
  ctx.fillStyle = sand;
  ctx.beginPath();
  ctx.moveTo(0, SAND_Y);
  for (let x = 0; x <= w; x += 40) ctx.lineTo(x, SAND_Y + 12 * Math.sin(x * 0.011) + 7 * Math.sin(x * 0.031 + 1));
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalAlpha = 1;
  const rng = createRng(77);
  ctx.fillStyle = 'rgba(120,90,40,0.5)';
  for (let i = 0; i < 520; i++) {
    const y = SAND_Y + 30 + rng() * (h - SAND_Y - 30);
    ctx.fillRect(rng() * w, y, 2.5, 2.5);
  }
  // Coral heads on the sand.
  staghorn(ctx, 690, SAND_Y + 40, 340, '#f08a6b', 3);
  brain(ctx, 150, SAND_Y + 60, 210, '#e7b45a', '#a9732a', 5);
  fan(ctx, 975, SAND_Y + 50, 300, '#b567b0');
  brain(ctx, 860, SAND_Y + 100, 150, '#d97a9f', '#9b4668', 9);
  staghorn(ctx, 380, SAND_Y + 70, 260, '#e8a76c', 7);
  return canvas;
}
