import { type Pt } from '../../../../src/art/pen';
import { dab, softLine } from '../../seal/art/paint';
import { rngOf } from '../../otterpocket/brush';
import { spline } from '../../crows/art/ink';
import { VIDEO } from '../../short';
import { inSea, SEA, TOWNS } from '../map';

/**
 * The dark map, baked once: land in layered olive-slate washes with hills
 * hatched in the west, rivers running to the bay, the sea in deep blue with
 * ripples and a pale shore, and a small ring for every town. A schematic of
 * our own, not a copy of a published map.
 */

const W = VIDEO.width;
const H = VIDEO.height;

export function seaPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  SEA.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
}

/** Clips to the land (the frame minus the sea). */
export function clipLand(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath();
  ctx.rect(-400, -400, W + 800, H + 800);
  SEA.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.clip('evenodd');
}

const RIVERS: readonly (readonly Pt[])[] = [
  [[120, 560], [230, 700], [300, 790], [380, 900], [440, 980], [470, 1010]],
  [[330, 520], [420, 600], [470, 700], [520, 820], [548, 940], [556, 966]],
  [[760, 520], [720, 640], [660, 760], [610, 880], [600, 970]],
  [[1080, 700], [940, 700], [860, 760], [760, 760], [690, 760], [640, 720]],
].map((r) => spline(r.map(([x, y]) => ({ x: x!, y: y! })), 6));

export function bakeMap(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = rngOf(36);
  // Land: a dark wash, a little warmer where the plain is, mottled by hand.
  const g = ctx.createRadialGradient(560, 900, 60, 560, 900, 1100);
  g.addColorStop(0, '#34352b');
  g.addColorStop(0.5, '#25261f');
  g.addColorStop(1, '#141517');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i++) {
    const p = { x: rng() * W, y: rng() * H };
    const c = rng() < 0.5 ? '64,66,48' : '18,20,24';
    dab(ctx, p.x, p.y, 40 + rng() * 120, c, 0.12 + rng() * 0.1);
  }
  // Hills in the west and north-west: short ridged hatching.
  ctx.save();
  ctx.strokeStyle = 'rgba(120,118,96,0.22)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 220; i++) {
    const x = rng() * 260 - 20;
    const y = 460 + rng() * 820;
    if (x > 230 - (y - 460) * 0.05 && rng() < 0.7) continue;
    const s = 10 + rng() * 16;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - s, y + s * 0.4);
    ctx.quadraticCurveTo(x, y - s * 0.5, x + s, y + s * 0.4);
    ctx.stroke();
  }
  ctx.restore();
  // Rivers.
  for (const r of RIVERS) {
    softLine(ctx, r, 7, '#203247', 0.6, 3);
    softLine(ctx, r, 2.6, '#3d5a7a', 0.7, 2);
  }
  // The sea, with a pale shore and ripples.
  ctx.save();
  seaPath(ctx);
  ctx.clip();
  const s = ctx.createLinearGradient(0, 960, 0, H);
  s.addColorStop(0, '#0f1a2c');
  s.addColorStop(0.5, '#0a1324');
  s.addColorStop(1, '#060b16');
  ctx.fillStyle = s;
  ctx.fillRect(0, 900, W, H);
  ctx.strokeStyle = 'rgba(150,190,230,0.1)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 260; i++) {
    const p = { x: rng() * W, y: 960 + rng() * (H - 960) };
    if (!inSea(p)) continue;
    const l = 10 + rng() * 18;
    ctx.beginPath();
    ctx.moveTo(p.x - l, p.y);
    ctx.quadraticCurveTo(p.x - l / 2, p.y - 4, p.x, p.y);
    ctx.quadraticCurveTo(p.x + l / 2, p.y + 4, p.x + l, p.y);
    ctx.stroke();
  }
  seaPath(ctx);
  ctx.strokeStyle = 'rgba(120,170,220,0.06)';
  ctx.lineWidth = 46;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(140,186,230,0.08)';
  ctx.lineWidth = 18;
  ctx.stroke();
  ctx.restore();
  // The coast line.
  ctx.save();
  seaPath(ctx);
  ctx.strokeStyle = 'rgba(196,206,220,0.4)';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
  // The towns.
  for (const p of TOWNS) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1d22';
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,220,230,0.6)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  return canvas;
}

/** The dark wet surface of the dish under the macro shot. */
export function bakeAgar(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const rng = rngOf(77);
  const g = ctx.createRadialGradient(540, 1100, 100, 540, 1000, 1300);
  g.addColorStop(0, '#2e2b20');
  g.addColorStop(0.6, '#1c1b16');
  g.addColorStop(1, '#0d0d0e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 120; i++) dab(ctx, rng() * W, rng() * H, 50 + rng() * 160, rng() < 0.5 ? '70,64,44' : '10,10,12', 0.1 + rng() * 0.1);
  // Specks of grit and soft reflections on the wet surface.
  for (let i = 0; i < 90; i++) dab(ctx, rng() * W, rng() * H, 2 + rng() * 4, '200,190,160', 0.18);
  dab(ctx, 260, 380, 420, '160,170,190', 0.07);
  return canvas;
}
