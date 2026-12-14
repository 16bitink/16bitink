import { VIDEO } from '../../short';

/**
 * The people beats are framed panels, like a page of a picture book: a cream
 * paper mat round a painted inside (sky, sea, a wall), the waist-up figures
 * standing on the panel's bottom edge so their cut-off waists never show.
 * The octopus's triumph gets a sunburst, and the photo comes out as a print.
 */

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The panel's inside, on screen (inside the text-safe area, under the caption). */
export const PANEL: Box = { x: 60, y: 560, w: 960, h: 660 };
const MAT = 16;

/** A soft shadow, the cream mat, then `inside` clipped to the panel. */
export function drawPanel(ctx: CanvasRenderingContext2D, box: Box, tilt: number, inside: (c: CanvasRenderingContext2D) => void): void {
  ctx.save();
  ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
  ctx.rotate(tilt);
  ctx.translate(-box.w / 2, -box.h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#f6efdf';
  roundRect(ctx, -MAT, -MAT, box.w + 2 * MAT, box.h + 2 * MAT, 18);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  roundRect(ctx, 0, 0, box.w, box.h, 8);
  ctx.clip();
  inside(ctx);
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,30,20,0.55)';
  ctx.lineWidth = 3;
  roundRect(ctx, 0, 0, box.w, box.h, 8);
  ctx.stroke();
  ctx.restore();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A waist-up figure standing on the panel's bottom edge (panel-local px), `k` px per art px, centred at cx. */
export function drawOnFloor(ctx: CanvasRenderingContext2D, img: HTMLImageElement, box: Box, cx: number, k: number, lift = 0): void {
  const w = img.width * k;
  const h = img.height * k;
  ctx.drawImage(img, cx - w / 2, box.h - h + 4 + lift, w, h);
}

/** A sunny seafront: sky, a strip of sea, a railing. */
export function seafront(ctx: CanvasRenderingContext2D, box: Box): void {
  const sky = ctx.createLinearGradient(0, 0, 0, box.h);
  sky.addColorStop(0, '#7fb6e6');
  sky.addColorStop(0.55, '#cfe6f2');
  sky.addColorStop(0.56, '#4f97b8');
  sky.addColorStop(1, '#2f7393');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, box.w, box.h);
  ctx.fillStyle = 'rgba(255,240,190,0.55)';
  ctx.beginPath();
  ctx.arc(box.w * 0.82, box.h * 0.18, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e9e3d4';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(0, box.h * 0.66);
  ctx.lineTo(box.w, box.h * 0.66);
  ctx.moveTo(0, box.h * 0.76);
  ctx.lineTo(box.w, box.h * 0.76);
  for (let x = 30; x < box.w; x += 120) {
    ctx.moveTo(x, box.h * 0.64);
    ctx.lineTo(x, box.h);
  }
  ctx.stroke();
}

/** A plain wall, cool and flat: the doubters' corner. */
export function coolWall(ctx: CanvasRenderingContext2D, box: Box): void {
  const g = ctx.createRadialGradient(box.w / 2, box.h * 0.4, 50, box.w / 2, box.h * 0.4, box.w * 0.8);
  g.addColorStop(0, '#c9d3dc');
  g.addColorStop(1, '#8394a5');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, box.w, box.h);
}

/** The harbour painting as the panel's backdrop, filling it. */
export function harbourBack(ctx: CanvasRenderingContext2D, box: Box, harbour: HTMLImageElement, zoom: number, shiftX = 0): void {
  const k = Math.max(box.w / harbour.width, box.h / harbour.height) * zoom;
  const w = harbour.width * k;
  const h = harbour.height * k;
  ctx.drawImage(harbour, (box.w - w) / 2 + shiftX, (box.h - h) / 2, w, h);
}

/** Rays of a comic sunburst round (cx, cy), turning slowly. */
export function drawSunburst(ctx: CanvasRenderingContext2D, cx: number, cy: number, turn: number): void {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, 1100);
  g.addColorStop(0, '#fff2b8');
  g.addColorStop(0.5, '#f2b54a');
  g.addColorStop(1, '#2a7a8c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(turn);
  ctx.fillStyle = 'rgba(255,250,225,0.28)';
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1800, a, a + Math.PI / n);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** The print's white border, in frame px (the photo itself is the whole 1080x1920 frame). */
export const PRINT_BORDER = 54;
