import { createRng } from '../../../src/logic/rng';
import { makeCanvas } from '../../../src/art/pen';
import { rgba } from '../../../src/art/wash';
import { VIDEO } from '../short';
import { FLOOR_Y } from './geometry';

/**
 * The places, painted once: the coop's inside (timber wall, straw floor),
 * the farm outside the couple's paling fence, the vet's room; and the props
 * drawn every frame: golf balls, sparkles.
 */
const INKLINE = '#2a1d10';

export interface Baked {
  readonly canvas: HTMLCanvasElement;
  readonly x0: number;
  readonly y0: number;
  readonly res: number;
}

/** Draws a baked world picture where it belongs (call inside the camera's transform). */
export function drawBaked(ctx: CanvasRenderingContext2D, b: Baked): void {
  ctx.drawImage(b.canvas, b.x0, b.y0, b.canvas.width / b.res, b.canvas.height / b.res);
}

function strawStroke(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, bend: number, w: number, colour: string): void {
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x, y);
  const mx = x + Math.cos(ang) * len * 0.5 + Math.sin(ang) * bend;
  const my = y + Math.sin(ang) * len * 0.5 - Math.cos(ang) * bend;
  ctx.quadraticCurveTo(mx, my, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
  ctx.stroke();
}

/** The coop's inside, world px x -400..1500, y -300..2000: planked wall with light through the gaps, a beam, the straw floor. */
export function paintCoop(): Baked {
  const x0 = -400;
  const y0 = -300;
  const res = 2;
  const w = 1900;
  const h = 2300;
  const { canvas, ctx } = makeCanvas(w * res, h * res);
  ctx.scale(res, res);
  ctx.translate(-x0, -y0);
  const rng = createRng(1771);
  // The wall: weathered planks, each its own warm grey-brown, with grain and nail heads.
  const plank = 92;
  for (let x = x0; x < x0 + w; x += plank) {
    const tone = rng();
    const g = ctx.createLinearGradient(0, y0, 0, FLOOR_Y);
    g.addColorStop(0, `hsl(30, ${18 + tone * 10}%, ${42 + tone * 8}%)`);
    g.addColorStop(1, `hsl(28, ${22 + tone * 8}%, ${30 + tone * 6}%)`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, plank - 3, FLOOR_Y - y0 + 4);
    ctx.strokeStyle = rgba('#3a2a18', 0.22);
    ctx.lineWidth = 1;
    for (let k = 0; k < 7; k++) {
      const gx = x + 8 + rng() * (plank - 18);
      ctx.beginPath();
      ctx.moveTo(gx, y0);
      ctx.bezierCurveTo(gx + (rng() - 0.5) * 14, y0 + 300, gx + (rng() - 0.5) * 14, y0 + 500, gx + (rng() - 0.5) * 8, FLOOR_Y);
      ctx.stroke();
    }
    // A knot or two.
    for (let k = 0; k < 2; k++) {
      const kx = x + 20 + rng() * (plank - 40);
      const ky = y0 + 60 + rng() * (FLOOR_Y - y0 - 120);
      ctx.strokeStyle = rgba('#3a2a18', 0.35);
      ctx.beginPath();
      ctx.ellipse(kx, ky, 6, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // The gap: dark, with a thin line of daylight down it.
    ctx.fillStyle = '#1e140b';
    ctx.fillRect(x + plank - 3, y0, 3, FLOOR_Y - y0 + 4);
    ctx.fillStyle = rgba('#fff2c4', 0.55 * rng());
    ctx.fillRect(x + plank - 2.2, y0, 1.2, FLOOR_Y - y0);
    for (const ny of [380, 760]) {
      ctx.fillStyle = '#2b2118';
      ctx.beginPath();
      ctx.arc(x + 14, ny, 2.6, 0, Math.PI * 2);
      ctx.arc(x + plank - 17, ny, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A cross beam.
  const beamY = 430;
  const bg = ctx.createLinearGradient(0, beamY, 0, beamY + 54);
  bg.addColorStop(0, '#8a6c48');
  bg.addColorStop(1, '#5a4228');
  ctx.fillStyle = bg;
  ctx.fillRect(x0, beamY, w, 54);
  ctx.strokeStyle = INKLINE;
  ctx.lineWidth = 2;
  ctx.strokeRect(x0 - 2, beamY, w + 4, 54);
  // Shade low on the wall, where it meets the floor.
  const low = ctx.createLinearGradient(0, FLOOR_Y - 160, 0, FLOOR_Y);
  low.addColorStop(0, rgba('#1a1008', 0));
  low.addColorStop(1, rgba('#1a1008', 0.45));
  ctx.fillStyle = low;
  ctx.fillRect(x0, FLOOR_Y - 160, w, 164);
  // The floor: a golden straw bed, darker at the back, lighter toward us.
  const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, y0 + h);
  fg.addColorStop(0, '#8a6a2c');
  fg.addColorStop(0.25, '#b48c42');
  fg.addColorStop(1, '#caa257');
  ctx.fillStyle = fg;
  ctx.fillRect(x0, FLOOR_Y, w, y0 + h - FLOOR_Y);
  ctx.lineCap = 'round';
  const STRAW = ['#e6c87a', '#d8b260', '#f1dc98', '#b88f43', '#9c7434', '#f7e7b0'];
  for (let i = 0; i < 9000; i++) {
    const y = FLOOR_Y + (rng() ** 0.8) * (y0 + h - FLOOR_Y);
    const depth = (y - FLOOR_Y) / (y0 + h - FLOOR_Y);
    const x = x0 + rng() * w;
    const len = (14 + rng() * 36) * (0.5 + depth);
    const ang = (rng() - 0.5) * 1.2 + (rng() < 0.5 ? 0 : Math.PI);
    strawStroke(ctx, x, y, len, ang, (rng() - 0.5) * 6, (0.9 + rng() * 1.4) * (0.6 + depth), STRAW[Math.floor(rng() * STRAW.length)]!);
  }
  // A few dark strands and shadows between the straw, for depth.
  for (let i = 0; i < 1400; i++) {
    const y = FLOOR_Y + rng() * (y0 + h - FLOOR_Y);
    const depth = (y - FLOOR_Y) / (y0 + h - FLOOR_Y);
    strawStroke(ctx, x0 + rng() * w, y, (10 + rng() * 26) * (0.5 + depth), (rng() - 0.5) * 1.1, 2, 1.1 * (0.6 + depth), rgba('#5a3e18', 0.5));
  }
  // The morning sun through the door: a warm slanting patch.
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const sun = ctx.createRadialGradient(900, 700, 50, 900, 900, 900);
  sun.addColorStop(0, rgba('#fff0c0', 0.7));
  sun.addColorStop(1, rgba('#fff0c0', 0));
  ctx.fillStyle = sun;
  ctx.fillRect(x0, y0, w, h);
  ctx.restore();
  return { canvas, x0, y0, res };
}

/** The farm outside, screen px: a bright sky, a dry paddock, gum trees, the coop's shed behind. */
export function paintOutdoor(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  const rng = createRng(1772);
  const sky = ctx.createLinearGradient(0, 0, 0, 1100);
  sky.addColorStop(0, '#7fb0d8');
  sky.addColorStop(0.7, '#cfe2ea');
  sky.addColorStop(1, '#f1ead2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  // Soft clouds.
  for (let i = 0; i < 7; i++) {
    const cx = rng() * 1080;
    const cy = 120 + rng() * 380;
    for (let k = 0; k < 5; k++) {
      const g = ctx.createRadialGradient(cx + k * 40, cy, 5, cx + k * 40, cy, 80);
      g.addColorStop(0, rgba('#ffffff', 0.6));
      g.addColorStop(1, rgba('#ffffff', 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx + k * 40 - 80, cy - 80, 160, 160);
    }
  }
  // Far hills, then the paddock.
  ctx.fillStyle = '#9fb08a';
  ctx.beginPath();
  ctx.moveTo(0, 1010);
  for (let x = 0; x <= 1080; x += 30) ctx.lineTo(x, 960 - 50 * Math.sin(x / 260 + 1) - 20 * Math.sin(x / 90));
  ctx.lineTo(1080, 1100);
  ctx.lineTo(0, 1100);
  ctx.fill();
  const pad = ctx.createLinearGradient(0, 1000, 0, 1920);
  pad.addColorStop(0, '#c9b878');
  pad.addColorStop(1, '#a8984e');
  ctx.fillStyle = pad;
  ctx.fillRect(0, 1000, 1080, 920);
  ctx.strokeStyle = rgba('#7a6a30', 0.4);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 1080;
    const y = 1010 + rng() * 900;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 6, y - 6 - rng() * 10);
    ctx.stroke();
  }
  // Gum trees: pale trunks, loose grey-green crowns.
  const tree = (tx: number, ty: number, k: number): void => {
    ctx.strokeStyle = '#d9cfb8';
    ctx.lineCap = 'round';
    ctx.lineWidth = 16 * k;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.bezierCurveTo(tx + 10 * k, ty - 120 * k, tx - 20 * k, ty - 200 * k, tx + 6 * k, ty - 300 * k);
    ctx.stroke();
    ctx.strokeStyle = rgba(INKLINE, 0.6);
    ctx.lineWidth = 2;
    ctx.stroke();
    for (let i = 0; i < 26; i++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * 120 * k;
      const g = ctx.createRadialGradient(tx + Math.cos(a) * r, ty - 330 * k + Math.sin(a) * r * 0.6, 4, tx + Math.cos(a) * r, ty - 330 * k + Math.sin(a) * r * 0.6, 60 * k);
      g.addColorStop(0, rgba(rng() < 0.5 ? '#6f8a5e' : '#87a07a', 0.75));
      g.addColorStop(1, rgba('#6f8a5e', 0));
      ctx.fillStyle = g;
      ctx.fillRect(tx - 260 * k, ty - 520 * k, 520 * k, 400 * k);
    }
  };
  tree(130, 1040, 1.3);
  tree(980, 1010, 1.0);
  // The coop's shed behind them on the right: a timber wall under a corrugated roof.
  ctx.fillStyle = '#8b6d4a';
  ctx.fillRect(700, 760, 380, 320);
  ctx.strokeStyle = rgba('#3a2a18', 0.5);
  for (let x = 700; x < 1080; x += 34) {
    ctx.beginPath();
    ctx.moveTo(x, 760);
    ctx.lineTo(x, 1080);
    ctx.stroke();
  }
  ctx.fillStyle = '#9aa1a4';
  ctx.beginPath();
  ctx.moveTo(670, 770);
  ctx.lineTo(1080, 690);
  ctx.lineTo(1080, 730);
  ctx.lineTo(680, 800);
  ctx.fill();
  ctx.strokeStyle = INKLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  return canvas;
}

/** A timber paling fence across the bottom of the frame from `top` down (it hides the couple's waist). */
export function paintFence(top: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  const rng = createRng(1773);
  const pw = 64;
  for (let x = -10; x < 1100; x += pw) {
    const tone = rng();
    const ptop = top + (rng() - 0.5) * 14;
    const g = ctx.createLinearGradient(x, 0, x + pw, 0);
    g.addColorStop(0, `hsl(32, 22%, ${56 + tone * 8}%)`);
    g.addColorStop(1, `hsl(30, 20%, ${44 + tone * 8}%)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + 2, VIDEO.height);
    ctx.lineTo(x + 2, ptop + 10);
    ctx.lineTo(x + pw / 2, ptop - 8);
    ctx.lineTo(x + pw - 2, ptop + 10);
    ctx.lineTo(x + pw - 2, VIDEO.height);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = INKLINE;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.strokeStyle = rgba('#3a2a18', 0.3);
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const gx = x + 10 + rng() * (pw - 20);
      ctx.beginPath();
      ctx.moveTo(gx, ptop + 20);
      ctx.lineTo(gx + (rng() - 0.5) * 6, VIDEO.height);
      ctx.stroke();
    }
  }
  // The rail across.
  ctx.fillStyle = '#7a5e3e';
  ctx.fillRect(0, top + 60, VIDEO.width, 40);
  ctx.strokeStyle = INKLINE;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(-4, top + 60, VIDEO.width + 8, 40);
  return canvas;
}

/** The vet's room, screen px: a pale mint wall, a cabinet, a window's light. */
export function paintClinic(): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  const g = ctx.createLinearGradient(0, 0, 0, 1920);
  g.addColorStop(0, '#dff0ea');
  g.addColorStop(1, '#b9d6cf');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
  // A window's soft light at the top right.
  const win = ctx.createRadialGradient(860, 420, 30, 860, 420, 520);
  win.addColorStop(0, rgba('#ffffff', 0.8));
  win.addColorStop(1, rgba('#ffffff', 0));
  ctx.fillStyle = win;
  ctx.fillRect(0, 0, 1080, 1100);
  // Wall cabinets on the left.
  ctx.fillStyle = '#eef5f2';
  ctx.fillRect(40, 260, 300, 280);
  ctx.strokeStyle = rgba('#5a7a74', 0.8);
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 260, 300, 280);
  ctx.beginPath();
  ctx.moveTo(190, 260);
  ctx.lineTo(190, 540);
  ctx.stroke();
  ctx.fillStyle = '#8aa6a0';
  ctx.fillRect(170, 380, 8, 40);
  ctx.fillRect(202, 380, 8, 40);
  // A dado line.
  ctx.fillStyle = rgba('#7aa39a', 0.5);
  ctx.fillRect(0, 1060, 1080, 10);
  return canvas;
}

/** The steel table's top edge across the frame from `top` down (it hides the vet's waist). */
export function paintTable(top: number): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(VIDEO.width, VIDEO.height);
  const g = ctx.createLinearGradient(0, top, 0, top + 90);
  g.addColorStop(0, '#f1f4f5');
  g.addColorStop(0.3, '#c3cbcf');
  g.addColorStop(1, '#8f999e');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, VIDEO.width, VIDEO.height - top);
  ctx.fillStyle = rgba('#ffffff', 0.7);
  ctx.fillRect(0, top + 4, VIDEO.width, 5);
  ctx.strokeStyle = '#3e474c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.lineTo(VIDEO.width, top);
  ctx.stroke();
  return canvas;
}

/** A golf ball: a white sphere lit from the upper left, dimples, a firm outline; `glint` adds a star of light. */
export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, glint = 0, warm = 0): void {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.55, warm > 0 ? '#f7eedb' : '#eef0f0');
  g.addColorStop(1, warm > 0 ? '#c9b79a' : '#a9b0b4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.clip();
  // Dimples: rings of small dark-lipped dots, foreshortened toward the rim.
  for (let ring = 0; ring < 4; ring++) {
    const rr = r * (0.16 + ring * 0.22);
    const n = 4 + ring * 6;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + ring * 0.4;
      const dx = Math.cos(a) * rr;
      const dy = Math.sin(a) * rr;
      const fore = Math.sqrt(Math.max(0.05, 1 - (rr / r) ** 2));
      ctx.fillStyle = rgba('#7d878c', 0.32);
      ctx.beginPath();
      ctx.ellipse(x + dx, y + dy, r * 0.075 * (Math.abs(Math.sin(a)) * (1 - fore) + fore), r * 0.075 * (Math.abs(Math.cos(a)) * (1 - fore) + fore), a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = '#3a3f44';
  ctx.lineWidth = Math.max(1.6, r * 0.07);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rgba('#ffffff', 0.85);
  ctx.beginPath();
  ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.18, r * 0.11, -0.6, 0, Math.PI * 2);
  ctx.fill();
  if (glint > 0) drawSparkle(ctx, x - r * 0.3, y - r * 0.45, r * 1.1 * glint, glint);
}

/** A four-pointed star of light. */
export function drawSparkle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number): void {
  if (alpha <= 0 || size <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 0.6);
  halo.addColorStop(0, rgba('#fffbe6', 0.9));
  halo.addColorStop(1, rgba('#fffbe6', 0));
  ctx.fillStyle = halo;
  ctx.fillRect(x - size, y - size, size * 2, size * 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? size : size * 0.16;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** A folded white towel on the vet's table, world px, centred at (x, y). */
export function drawTowel(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.fillStyle = rgba('#3a4a50', 0.25);
  ctx.beginPath();
  ctx.ellipse(x + 10, y + h * 0.55, w * 0.55, h * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#d9e2e4');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 26);
  ctx.fill();
  ctx.strokeStyle = '#6d7f86';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = rgba('#8aa2aa', 0.6);
  ctx.lineWidth = 1.5;
  for (const k of [0.18, 0.82]) {
    ctx.beginPath();
    ctx.moveTo(x - w / 2 + 10, y - h / 2 + h * k);
    ctx.lineTo(x + w / 2 - 10, y - h / 2 + h * k);
    ctx.stroke();
  }
  ctx.restore();
}
