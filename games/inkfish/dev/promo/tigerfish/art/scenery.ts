import { INK, PAPER, type Pt } from '../../../../src/art/pen';
import { dab, path, smoothLoop, softLine } from '../../seal/art/paint';

/**
 * The lake and everything round it: a warm sky over low savanna hills, the
 * water close up (a surface line, the dim water in front of whatever is under
 * it), splashes and spray, ripples, the bank's reeds, the camera on its
 * tripod and the video frame with its REC dot, and the notebook's tally marks.
 */

const W = 1080;
const H = 1920;

/** Warm sky, a hazy gold low down; `cool` slides it to the nervous blue-grey. */
export function drawSky(ctx: CanvasRenderingContext2D, horizon: number, cool: number): void {
  const g = ctx.createLinearGradient(0, 0, 0, horizon);
  const warm = ['#6f9ccc', '#a9c4dc', '#ecd9b0', '#f6d49a'];
  const cold = ['#4d6a8c', '#7d95ae', '#b7c3cc', '#c9cdcc'];
  [0, 0.45, 0.85, 1].forEach((at, i) => g.addColorStop(at, mixHex(warm[i]!, cold[i]!, cool)));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, horizon + 2);
  dab(ctx, 760, horizon - 60, 420, cool > 0.5 ? '210,214,220' : '255,236,190', 0.45 * (1 - cool * 0.6));
  // Soft cloud banks.
  for (const [x, y, r] of [[200, horizon * 0.32, 260], [820, horizon * 0.22, 300], [560, horizon * 0.5, 220]] as const) {
    dab(ctx, x, y, r, '255,250,240', 0.28);
    dab(ctx, x + r * 0.4, y + 20, r * 0.7, '255,250,240', 0.2);
  }
}

/** Low hills and a line of bush on the far shore. */
export function drawHills(ctx: CanvasRenderingContext2D, horizon: number, cool: number): void {
  ctx.save();
  const far = smoothLoop([{ x: -40, y: horizon }, { x: -40, y: horizon - 50 }, { x: 160, y: horizon - 96 }, { x: 360, y: horizon - 70 }, { x: 560, y: horizon - 120 },
    { x: 760, y: horizon - 84 }, { x: 960, y: horizon - 110 }, { x: 1120, y: horizon - 60 }, { x: 1120, y: horizon }], 6);
  ctx.fillStyle = mixHex('#a7a08f', '#8c94a0', cool);
  path(ctx, far);
  ctx.fill();
  ctx.fillStyle = mixHex('#7c7a5a', '#66707a', cool);
  for (let i = 0; i < 26; i++) {
    const x = i * 44 + (i % 3) * 9;
    const r = 16 + (i * 7) % 13;
    ctx.beginPath();
    ctx.ellipse(x, horizon - 8, r * 1.4, r * 0.75, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillRect(0, horizon - 10, W, 12);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  far.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}

/** The lake from a low angle: a warm reflection under the sun, streaks of light, slow ripple lines. */
export function drawLake(ctx: CanvasRenderingContext2D, horizon: number, t: number, cool: number): void {
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, mixHex('#c9b98e', '#8fa0a8', cool));
  g.addColorStop(0.18, mixHex('#6f8f86', '#55707c', cool));
  g.addColorStop(1, mixHex('#2b4d50', '#1f3442', cool));
  ctx.fillStyle = g;
  ctx.fillRect(0, horizon, W, H - horizon);
  ctx.save();
  dab(ctx, 760, horizon + 40, 300, cool > 0.5 ? '200,208,214' : '255,226,160', 0.4 * (1 - cool * 0.6));
  ctx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const y = horizon + 12 + (i * i) * 1.0 + i * 8;
    if (y > H) break;
    const drift = ((t * (18 + i)) % 220) - 110;
    const len = 60 + (i * 37) % 120 + i * 4;
    const x = ((i * 263) % 1180) - 60 + drift;
    ctx.strokeStyle = i % 3 ? 'rgba(255,246,220,0.22)' : 'rgba(20,40,44,0.2)';
    ctx.lineWidth = 2 + i * 0.12;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Reeds on the near bank, swaying. */
export function drawReeds(ctx: CanvasRenderingContext2D, x0: number, x1: number, base: number, t: number, tall: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x = x0 + ((x1 - x0) * ((i * 37) % 22)) / 22;
    const h = tall * (0.6 + ((i * 13) % 10) / 22);
    const sway = Math.sin(t * 1.3 + i) * 12;
    ctx.strokeStyle = i % 2 ? '#5d6b34' : '#7b7a3c';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.quadraticCurveTo(x + sway * 0.3, base - h * 0.6, x + sway, base - h);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (i % 3 === 0) {
      ctx.fillStyle = '#6a4a2a';
      ctx.beginPath();
      ctx.ellipse(x + sway, base - h - 14, 7, 20, sway * 0.01, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** The water close up, behind the fish: the surface's far band and the water under it. */
export function drawWaterBack(ctx: CanvasRenderingContext2D, surface: number, t: number, dark: number): void {
  const g = ctx.createLinearGradient(0, surface - 60, 0, H);
  g.addColorStop(0, mixHex('#b9b28c', '#55646a', dark));
  g.addColorStop(0.08, mixHex('#5e8a84', '#2e4a52', dark));
  g.addColorStop(1, mixHex('#1d3a40', '#0b1a22', dark));
  ctx.fillStyle = g;
  ctx.fillRect(0, surface - 60, W, H - surface + 60);
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const x = ((i * 157 + t * 30) % 1240) - 80;
    softLine(ctx, [{ x, y: surface + 40 }, { x: x - 120, y: H }], 50, '#e8f0d8', 0.06, 3);
  }
  ctx.restore();
}

/** The water in front: dims whatever is below the surface, with the surface line and its glints over it. */
export function drawWaterFront(ctx: CanvasRenderingContext2D, surface: number, t: number, dark: number): void {
  ctx.save();
  const g = ctx.createLinearGradient(0, surface, 0, H);
  g.addColorStop(0, `rgba(${dark > 0.5 ? '30,52,60' : '70,112,108'},0.55)`);
  g.addColorStop(0.3, 'rgba(24,52,58,0.72)');
  g.addColorStop(1, 'rgba(10,26,32,0.85)');
  ctx.fillStyle = g;
  ctx.fillRect(0, surface, W, H - surface);
  const wave = (x: number): number => surface + 5 * Math.sin(x * 0.02 + t * 2.4) + 3 * Math.sin(x * 0.051 - t * 1.7);
  const line: Pt[] = Array.from({ length: 55 }, (_, i) => ({ x: i * 20 - 0, y: wave(i * 20) }));
  softLine(ctx, line, 14, '#f3f0dc', 0.55, 4);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  line.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.globalAlpha = 1;
  for (let i = 0; i < 14; i++) {
    const x = ((i * 211 + t * 40) % 1160) - 40;
    const y = surface + 30 + ((i * 53) % 150);
    ctx.strokeStyle = 'rgba(240,244,226,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 30, y);
    ctx.quadraticCurveTo(x, y - 6, x + 30, y);
    ctx.stroke();
  }
  ctx.restore();
}

function rand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** A splash at the surface `age` seconds after it began: a crown of water, spray thrown up and falling, a white foam ring. */
export function drawSplash(ctx: CanvasRenderingContext2D, x: number, surface: number, age: number, size: number, seed: number): void {
  if (age < 0 || age > 1.6) return;
  const k = age / 1.6;
  ctx.save();
  // Foam on the surface.
  ctx.globalAlpha = 0.85 * (1 - k);
  ctx.fillStyle = '#f7f6ec';
  ctx.beginPath();
  ctx.ellipse(x, surface + 6, size * (120 + 140 * k), size * (18 + 14 * k), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.35 * (1 - k);
  ctx.lineWidth = 2;
  ctx.stroke();
  // The crown: sheets of water rising and falling back.
  const rise = Math.sin(Math.min(1, age / 0.9) * Math.PI);
  if (rise > 0.02) {
    const r = rand(seed);
    for (let i = 0; i < 11; i++) {
      const off = (i - 5) * 26 * size + (r() - 0.5) * 20;
      const h = size * (120 + 160 * r()) * rise * (1 - Math.abs(i - 5) / 7);
      const lean = off * 0.5;
      const sheet = [{ x: x + off - 16 * size, y: surface }, { x: x + off + lean * 0.4, y: surface - h }, { x: x + off + 16 * size, y: surface }];
      ctx.globalAlpha = 0.75 * (1 - k * 0.6);
      const g = ctx.createLinearGradient(0, surface - h, 0, surface);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#a9d2d0');
      ctx.fillStyle = g;
      path(ctx, smoothLoop(sheet, 4));
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,70,80,0.6)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  drawDrops(ctx, x, surface, age, size, seed + 7, 30);
  ctx.restore();
}

/** Droplets thrown from (x, surface): each a little lit bead with an ink edge, falling under gravity. */
export function drawDrops(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, size: number, seed: number, count: number): void {
  const r = rand(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const vx = (r() - 0.5) * 900 * size;
    const vy = -(700 + 1100 * r()) * size;
    const rad = (4 + 7 * r()) * Math.max(0.6, size);
    const px = x + (r() - 0.5) * 120 * size + vx * age;
    const py = y + vy * age + 1500 * age * age;
    if (py > y + 10) continue;
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = '#eef8f6';
    ctx.beginPath();
    ctx.ellipse(px, py, rad * 0.8, rad, Math.atan2(vy + 3000 * age, vx) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,70,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px - rad * 0.25, py - rad * 0.3, rad * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Rings spreading on calm water. */
export function drawRipples(ctx: CanvasRenderingContext2D, x: number, y: number, age: number, size: number, squash = 0.22): void {
  if (age < 0 || age > 2.4) return;
  ctx.save();
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const a = age - i * 0.25;
    if (a <= 0) continue;
    const r = size * (20 + 160 * a);
    ctx.strokeStyle = `rgba(245,240,220,${0.6 * (1 - age / 2.4)})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** The bank in the camera beat: dry grass and earth. */
export function drawBank(ctx: CanvasRenderingContext2D, top: number, t: number): void {
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#b59a62');
  g.addColorStop(0.3, '#8f7444');
  g.addColorStop(1, '#5e4a2c');
  ctx.fillStyle = g;
  const edge = smoothLoop([{ x: -40, y: H }, { x: -40, y: top + 30 }, { x: 300, y: top }, { x: 700, y: top + 20 }, { x: 1120, y: top - 10 }, { x: 1120, y: H }], 6);
  path(ctx, edge);
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = 2;
  ctx.beginPath();
  edge.slice(6, 30).forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % 1100;
    const y = top + 20 + ((i * 41) % 600);
    const h = 30 + (i % 5) * 9;
    const sway = Math.sin(t * 1.5 + i) * 4;
    ctx.strokeStyle = i % 3 ? 'rgba(214,190,120,0.8)' : 'rgba(120,100,50,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway, y - h * 0.6, x + sway * 2 + 6, y - h);
    ctx.stroke();
  }
  ctx.restore();
}

/** A video camera on a tripod, side on, lens to the right; `s` its scale (about 1 = 300 px tall). */
export function drawTripodCamera(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rec: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  // Legs.
  for (const [dx, w] of [[-90, 9], [90, 9], [20, 7]] as const) {
    ctx.strokeStyle = '#2d2b2a';
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(dx, 230);
    ctx.stroke();
    ctx.strokeStyle = '#8a8682';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dx * 0.05 - 2, 4);
    ctx.lineTo(dx - 2, 226);
    ctx.stroke();
  }
  ctx.fillStyle = '#2d2b2a';
  ctx.fillRect(-14, -20, 28, 26);
  // Body.
  const body = smoothLoop([{ x: -95, y: -120 }, { x: 60, y: -120 }, { x: 70, y: -20 }, { x: -95, y: -20 }], 2);
  const g = ctx.createLinearGradient(0, -120, 0, -20);
  g.addColorStop(0, '#4a4846');
  g.addColorStop(0.5, '#2c2a29');
  g.addColorStop(1, '#1a1918');
  ctx.fillStyle = g;
  path(ctx, body);
  ctx.fill();
  dab(ctx, -40, -100, 50, '160,160,160', 0.35);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Lens.
  const lens = ctx.createLinearGradient(60, -110, 60, -30);
  lens.addColorStop(0, '#3a3a3a');
  lens.addColorStop(0.5, '#141414');
  lens.addColorStop(1, '#2a2a2a');
  ctx.fillStyle = lens;
  ctx.fillRect(60, -104, 70, 68);
  ctx.strokeRect(60, -104, 70, 68);
  ctx.fillStyle = '#20324a';
  ctx.beginPath();
  ctx.ellipse(132, -70, 10, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  dab(ctx, 132, -80, 12, '200,230,255', 0.6);
  // Hood and handle.
  ctx.fillStyle = '#2c2a29';
  ctx.fillRect(-60, -146, 80, 22);
  ctx.strokeRect(-60, -146, 80, 22);
  // The tally light.
  ctx.fillStyle = rec > 0.5 ? '#ff2a20' : '#5a1a16';
  ctx.beginPath();
  ctx.arc(-74, -100, 8, 0, Math.PI * 2);
  ctx.fill();
  if (rec > 0.5) dab(ctx, -74, -100, 26, '255,60,40', 0.6);
  ctx.restore();
}

export interface Box { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }

/** A video frame: a dark border, corner marks, the picture painted inside by `paint`, a REC dot and "REC" (blinking). */
export function drawVideoFrame(ctx: CanvasRenderingContext2D, box: Box, pop: number, rec: number, font: string, paint: () => void): void {
  if (pop <= 0) return;
  ctx.save();
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const s = 0.85 + 0.15 * pop;
  ctx.globalAlpha = Math.min(1, pop * 1.5);
  ctx.translate(cx, cy);
  ctx.rotate(-0.02);
  ctx.scale(s, s);
  ctx.translate(-cx, -cy);
  ctx.fillStyle = '#141414';
  ctx.fillRect(box.x0 - 16, box.y0 - 16, box.x1 - box.x0 + 32, box.y1 - box.y0 + 32);
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  ctx.clip();
  paint();
  ctx.restore();
  // Viewfinder corners.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 5;
  const m = 26;
  const L = 50;
  for (const [x, y, dx, dy] of [[box.x0 + m, box.y0 + m, 1, 1], [box.x1 - m, box.y0 + m, -1, 1], [box.x0 + m, box.y1 - m, 1, -1], [box.x1 - m, box.y1 - m, -1, -1]] as const) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * L);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * L, y);
    ctx.stroke();
  }
  if (rec > 0) {
    ctx.globalAlpha = Math.min(1, pop * 1.5) * rec;
    ctx.fillStyle = '#ff2a20';
    ctx.beginPath();
    ctx.arc(box.x0 + 70, box.y0 + 78, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `700 56px ${font}`;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.strokeText('REC', box.x0 + 100, box.y0 + 80);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('REC', box.x0 + 100, box.y0 + 80);
  }
  ctx.restore();
}

/** A notebook page. */
export function drawPage(ctx: CanvasRenderingContext2D, box: Box, pop: number): void {
  if (pop <= 0) return;
  ctx.save();
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  ctx.globalAlpha = Math.min(1, pop * 1.4);
  ctx.translate(cx, cy);
  ctx.rotate(0.015);
  ctx.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop);
  ctx.translate(-cx, -cy);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(box.x0 + 12, box.y0 + 16, box.x1 - box.x0, box.y1 - box.y0);
  ctx.fillStyle = PAPER;
  ctx.fillRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  dab(ctx, box.x0 + 200, box.y0 + 160, 400, '255,255,250', 0.4);
  ctx.strokeStyle = 'rgba(80,120,170,0.25)';
  ctx.lineWidth = 2;
  for (let y = box.y0 + 60; y < box.y1; y += 50) {
    ctx.beginPath();
    ctx.moveTo(box.x0 + 20, y);
    ctx.lineTo(box.x1 - 20, y);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(box.x0, box.y0, box.x1 - box.x0, box.y1 - box.y0);
  ctx.restore();
}

/** One tally mark for a catch: a little leaping fish over a splash, inked. */
export function drawCatchIcon(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, pop: number): void {
  if (pop <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const k = s * (pop < 1 ? 0.6 + 0.6 * Math.sin(pop * Math.PI * 0.8) : 1);
  ctx.scale(k, k);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // The splash.
  ctx.fillStyle = '#7fb3c0';
  ctx.beginPath();
  ctx.moveTo(-18, 10);
  for (let i = 0; i <= 6; i++) ctx.lineTo(-18 + i * 6, i % 2 ? 0 : 10 - 8 * Math.sin((i / 6) * Math.PI));
  ctx.lineTo(18, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
  // The fish arching out: silver, a red tail.
  ctx.fillStyle = '#c9d1d2';
  ctx.beginPath();
  ctx.moveTo(-6, 4);
  ctx.quadraticCurveTo(-4, -16, 10, -18);
  ctx.quadraticCurveTo(2, -8, 2, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e0703c';
  ctx.beginPath();
  ctx.moveTo(-5, 4);
  ctx.lineTo(-10, 10);
  ctx.lineTo(1, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** A day: a small inked sun. */
export function drawDayIcon(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, pop: number): void {
  if (pop <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const k = pop < 1 ? 0.6 + 0.6 * Math.sin(pop * Math.PI * 0.8) : 1;
  ctx.scale(k, k);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
    ctx.lineTo(Math.cos(a) * r * 1.7, Math.sin(a) * r * 1.7);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2b640';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

const hex = (c: string): number[] => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** Mixes two #rrggbb colours. */
export function mixHex(a: string, b: string, u: number): string {
  const [p, q] = [hex(a), hex(b)];
  return `rgb(${p.map((v, i) => Math.round(v + (q[i]! - v) * Math.max(0, Math.min(1, u)))).join(',')})`;
}
