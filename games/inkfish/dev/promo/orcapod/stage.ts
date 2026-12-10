import { drawSand, drawSurface, drawWater } from '../orcahunt/sea';
import { H, ink, paper, W } from './ui';

/**
 * The places every scene is drawn in: the underwater stage (bright Salish
 * green-blue with the surface's underside and light rays), the side-on
 * surface view (sky, a choppy line, the water below; whatever's under the
 * line gets a veil of water so a fin cuts the surface), the seabed line for
 * line-ups, and the map card of the Salish Sea.
 */

export type Tint = 'salish' | 'blue' | 'quiet' | 'bright';
const TINTS: Readonly<Record<Tint, readonly [string, string]>> = {
  salish: ['#1fb4d2', '#0a5aa0'],
  blue: ['#2b9be8', '#0a4fa8'],
  quiet: ['#1b8cc0', '#083f7a'],
  bright: ['#36c4e0', '#0c6ab0'],
};

/** Underwater, with the surface's bright underside at the top. */
export function underwater(ctx: CanvasRenderingContext2D, t: number, tint: Tint = 'salish', drift = 0, surface = true): void {
  drawWater(ctx, TINTS[tint], t, drift + t * 18);
  if (!surface) return;
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, 0, 70);
  g.addColorStop(0, 'rgba(230,252,255,0.55)');
  g.addColorStop(1, 'rgba(230,252,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 70);
  ctx.strokeStyle = 'rgba(240,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 24) {
    const y = 14 + 6 * Math.sin(x * 0.013 + t * 1.6) + 3 * Math.sin(x * 0.041 - t * 2.1);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** The sea floor line from y down. */
export function seabed(ctx: CanvasRenderingContext2D, y: number, t: number): void {
  drawSand(ctx, y, t * 6, ['#e2cf98', '#bfa874', '#7d6a4c']);
}

const SKY: readonly [string, string] = ['#7fc4ec', '#d9f0fb'];

/** The surface view's sky and water (draw animals after, then `veil`). */
export function surfaceView(ctx: CanvasRenderingContext2D, line: number, t: number, tint: Tint = 'salish'): void {
  drawWater(ctx, TINTS[tint], t, t * 14, line);
  drawSurface(ctx, line, t, SKY, 9);
}

/** A veil of water over everything below the surface line, then the line again: fins cut the surface. */
export function veil(ctx: CanvasRenderingContext2D, line: number, t: number, tint: Tint = 'salish', strength = 0.55): void {
  const [top, bottom] = TINTS[tint];
  ctx.save();
  ctx.globalAlpha = strength;
  const g = ctx.createLinearGradient(0, line, 0, H);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 30) ctx.lineTo(x, line + 9 * Math.sin(x * 0.011 + t * 1.8) + 3.6 * Math.sin(x * 0.031 - t * 2.4));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 30) {
    const y = line + 9 * Math.sin(x * 0.011 + t * 1.8) + 3.6 * Math.sin(x * 0.031 - t * 2.4);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Spray where something breaks the surface at x (a fan of white drops). */
export function spray(ctx: CanvasRenderingContext2D, x: number, line: number, size: number, t: number, a: number): void {
  if (a <= 0) return;
  ctx.save();
  for (let k = 0; k < 22; k++) {
    const ph = ((t * 1.3 + k * 0.137) % 1 + 1) % 1;
    const side = k % 2 ? 1 : -1;
    const dx = side * size * (0.2 + 0.8 * ph) * (0.5 + ((k * 37) % 50) / 100);
    const dy = -size * 0.9 * ph * (1 - ph) * 4 * (0.4 + ((k * 61) % 60) / 100);
    ctx.globalAlpha = a * (1 - ph) * 0.85;
    ctx.fillStyle = '#f4fbff';
    ctx.beginPath();
    ctx.arc(x + dx, line + dy, 4 + (k % 4) * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the map card

type P = readonly [number, number];
const ISLAND: readonly P[] = [[0, 0.1], [0.1, 0.06], [0.22, 0.14], [0.34, 0.26], [0.45, 0.42], [0.53, 0.6], [0.5, 0.7], [0.42, 0.7], [0.32, 0.6], [0.18, 0.46], [0.06, 0.38], [0, 0.34]];
const MAINLAND: readonly P[] = [[0.3, 0], [1, 0], [1, 1], [0.76, 1], [0.75, 0.88], [0.71, 0.74], [0.74, 0.6], [0.69, 0.48], [0.64, 0.36], [0.52, 0.22], [0.42, 0.1]];
const OLYMPIC: readonly P[] = [[0, 0.8], [0.3, 0.8], [0.52, 0.83], [0.66, 0.86], [0.73, 1], [0, 1]];
const SAN_JUANS: readonly (readonly [number, number, number])[] = [[0.6, 0.64, 0.022], [0.635, 0.6, 0.018], [0.58, 0.58, 0.014], [0.65, 0.67, 0.012]];

export interface Pin {
  readonly at: P;
  readonly text: string;
  readonly a: number;
  /** Which side of the pin the label goes. */
  readonly side?: 'l' | 'r';
}

export const PLACES = {
  victoria: [0.5, 0.71] as P,
  sanJuans: [0.61, 0.62] as P,
  north: [0.16, 0.1] as P,
  southern: [0.6, 0.5] as P,
} as const;

/** Tahlequah's loop (approximate, for the dotted travel line). */
export const TRAVEL: readonly P[] = [[0.5, 0.71], [0.58, 0.64], [0.6, 0.5], [0.52, 0.34], [0.6, 0.44], [0.64, 0.58], [0.6, 0.72], [0.44, 0.76], [0.26, 0.77], [0.42, 0.74], [0.5, 0.71]];

/** The Salish Sea on a paper card (box x, y, w, h); pins and an optional dotted path drawn by `pathA`. */
export function mapCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, a: number, pins: readonly Pin[] = [], path?: { readonly pts: readonly P[]; readonly a: number }): void {
  if (a <= 0) return;
  const dy = (1 - a) * 50;
  paper(ctx, x - 16, y - 16 + dy, w + 32, h + 32, a);
  const X = (u: number): number => x + u * w;
  const Y = (v: number): number => y + dy + v * h;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.rect(x, y + dy, w, h);
  ctx.clip();
  ctx.fillStyle = '#4fb3dc';
  ctx.fillRect(x, y + dy, w, h);
  const poly = (pts: readonly P[]): void => {
    ctx.beginPath();
    pts.forEach(([u, v], i) => (i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v))));
    ctx.closePath();
    ctx.fillStyle = '#e9dcb2';
    ctx.fill();
    ctx.strokeStyle = '#3b3326';
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  [ISLAND, MAINLAND, OLYMPIC].forEach(poly);
  for (const [u, v, r] of SAN_JUANS) {
    ctx.beginPath();
    ctx.ellipse(X(u), Y(v), r * w, r * w * 0.7, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = '#e9dcb2';
    ctx.fill();
    ctx.stroke();
  }
  ctx.setLineDash([10, 8]);
  ctx.strokeStyle = 'rgba(120,40,30,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(X(0.69), Y(0.48));
  ctx.lineTo(X(1), Y(0.48));
  ctx.moveTo(X(0.0), Y(0.79));
  ctx.lineTo(X(0.52), Y(0.765));
  ctx.lineTo(X(0.57), Y(0.66));
  ctx.lineTo(X(0.66), Y(0.56));
  ctx.lineTo(X(0.69), Y(0.48));
  ctx.stroke();
  ctx.restore();
  const label = (s: string, u: number, v: number, size: number, rot = 0): void => {
    ctx.save();
    ctx.translate(X(u), Y(v));
    ctx.rotate(rot);
    ink(ctx, s, 0, 0, size, a * 0.85, w * 0.5, 700);
    ctx.restore();
  };
  label('BRITISH COLUMBIA', 0.8, 0.22, 30);
  label('WASHINGTON', 0.87, 0.74, 30);
  label('VANCOUVER ISLAND', 0.24, 0.31, 26, 0.62);
  label('SALISH SEA', 0.6, 0.38, 26, 0.2);
  label('HARO STRAIT', 0.53, 0.55, 20, 1.15);
  label('SAN JUAN IS.', 0.69, 0.66, 20);
  label('Victoria', 0.43, 0.745, 24);
  if (path && path.a > 0) {
    const pts = path.pts.map(([u, v]) => ({ x: X(u), y: Y(v) }));
    dottedPath(ctx, pts, path.a * a);
  }
  for (const p of pins) drawPin(ctx, X(p.at[0]), Y(p.at[1]), p.text, p.a * a, p.side ?? 'r');
}

function dottedPath(ctx: CanvasRenderingContext2D, pts: readonly { x: number; y: number }[], a: number): void {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.y - pts[i]!.y));
  let left = lens.reduce((s, l) => s + l, 0) * Math.min(1, a);
  ctx.save();
  ctx.strokeStyle = '#e8322b';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 14]);
  ctx.beginPath();
  ctx.moveTo(pts[0]!.x, pts[0]!.y);
  for (let i = 1; i < pts.length && left > 0; i++) {
    const l = lens[i - 1]!;
    const u = Math.min(1, left / l);
    ctx.lineTo(pts[i - 1]!.x + (pts[i]!.x - pts[i - 1]!.x) * u, pts[i - 1]!.y + (pts[i]!.y - pts[i - 1]!.y) * u);
    left -= l;
  }
  ctx.stroke();
  ctx.restore();
}

function drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, a: number, side: 'l' | 'r'): void {
  if (a <= 0) return;
  const drop = (1 - Math.min(1, a * 1.5)) * -40;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.fillStyle = '#e0322b';
  ctx.strokeStyle = '#2a0a06';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y - 30 + drop, 15, Math.PI, 0);
  ctx.lineTo(x, y + drop);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y - 30 + drop, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!text) return;
  ctx.save();
  ctx.font = '700 30px Caveat';
  const tw = ctx.measureText(text).width;
  ctx.restore();
  const bx = side === 'r' ? x + 24 : x - 24 - tw - 28;
  ctx.save();
  ctx.globalAlpha = Math.min(1, a * 2);
  ctx.fillStyle = 'rgba(6,18,34,0.85)';
  ctx.beginPath();
  ctx.roundRect(bx, y - 52, tw + 28, 44, 20);
  ctx.fill();
  ctx.restore();
  ink(ctx, text, bx + 14, y - 30, 30, Math.min(1, a * 2), 900, 700, true, { fill: '#fdf6e3', halo: '#06101c' });
}

/** A map card on its own over a water backdrop (the full-frame map shots). */
export function mapShot(ctx: CanvasRenderingContext2D, t: number, a: number, pins: readonly Pin[], path?: { readonly pts: readonly P[]; readonly a: number }): void {
  if (a <= 0) return;
  mapCard(ctx, 460, 140, 1000, 700, a, pins, path);
  void t;
}
