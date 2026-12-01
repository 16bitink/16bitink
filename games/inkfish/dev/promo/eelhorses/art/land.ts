import { VIDEO } from '../../short';
import { blob, hash } from '../../alvin/art/draw';
import { softLine, taper } from '../../seal/art/paint';

/**
 * The plains at dusk, painted: a sky washed from violet down to a low orange
 * glow, long thin clouds, a flat far shore with fan palms in silhouette, and
 * the muddy brown pool from there to the bottom of the frame, with the sky's
 * glow in it and slow ripple lines. `light` 1 is the warm dusk, 0 the cold
 * dim after the sun is gone.
 */

export interface Plains {
  /** The far shore's y. */
  readonly shore: number;
  readonly light: number;
  /** Seconds, for the ripples' drift. */
  readonly t: number;
  /** Shifts the whole view sideways (a slow pan), px. */
  readonly pan?: number;
  /** Where the sun's glow sits, x. */
  readonly sunX?: number;
}

const mixRgb = (a: readonly number[], b: readonly number[], u: number): string => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * u)).join(',')})`;

const SKY_WARM = [[58, 42, 92], [150, 78, 120], [232, 128, 88], [252, 196, 120]] as const;
const SKY_COLD = [[18, 22, 40], [36, 44, 72], [70, 78, 104], [104, 108, 128]] as const;
const MUD_WARM = [[122, 82, 52], [92, 58, 34], [58, 36, 22]] as const;
const MUD_COLD = [[52, 52, 62], [38, 36, 44], [22, 20, 28]] as const;

/** A fan palm's silhouette: a slim trunk and a round crown of stiff fronds. */
export function palm(ctx: CanvasRenderingContext2D, x: number, base: number, h: number, colour: string, seed: number): void {
  const lean = (hash(seed) - 0.5) * 0.12 * h;
  taper(ctx, [{ x, y: base }, { x: x + lean * 0.5, y: base - h * 0.5 }, { x: x + lean, y: base - h }], h * 0.035, h * 0.025, colour, 1);
  const top = { x: x + lean, y: base - h };
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * (0.02 + 0.96 * (i / 14)) + (hash(seed + i) - 0.5) * 0.15;
    const r = h * (0.22 + 0.08 * hash(seed * 3 + i));
    const droop = Math.abs(Math.cos(a)) * r * 0.35;
    taper(ctx, [top, { x: top.x + Math.cos(a) * r * 0.6, y: top.y + Math.sin(a) * r * 0.6 }, { x: top.x + Math.cos(a) * r, y: top.y + Math.sin(a) * r + droop }], h * 0.03, h * 0.004, colour, 1);
  }
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(top.x, top.y, h * 0.04, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlains(ctx: CanvasRenderingContext2D, v: Plains): void {
  const { width: W, height: H } = VIDEO;
  const k = 1 - v.light;
  const pan = v.pan ?? 0;
  const sky = ctx.createLinearGradient(0, 0, 0, v.shore);
  [0, 0.45, 0.82, 1].forEach((at, i) => sky.addColorStop(at, mixRgb(SKY_WARM[i]!, SKY_COLD[i]!, k)));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, v.shore + 4);
  const sunX = (v.sunX ?? 300) + pan * 0.2;
  blob(ctx, sunX, v.shore - 10, 520, 220, 0, '255,200,120', 0.55 * v.light);
  blob(ctx, sunX, v.shore - 4, 160, 70, 0, '255,236,180', 0.8 * v.light);
  // Long thin clouds lit from below.
  for (let i = 0; i < 6; i++) {
    const y = v.shore * (0.2 + 0.11 * i);
    const x = ((hash(i * 7.1) * W * 1.4 + pan * 0.3 + v.t * 4) % (W * 1.4)) - W * 0.2;
    softLine(ctx, [{ x: x - 260, y }, { x, y: y - 6 }, { x: x + 300, y: y + 4 }], 18 + 10 * hash(i), v.light > 0.5 ? '#f6b08a' : '#5a5f7a', 0.35, 6);
  }
  // The far shore: flat land, a fringe of grass, fan palms.
  const land = v.light > 0.5 ? mixRgb([58, 36, 52], [20, 20, 30], k) : mixRgb([58, 36, 52], [20, 20, 30], k);
  ctx.fillStyle = land;
  ctx.fillRect(0, v.shore - 14, W, 40);
  for (let i = 0; i < 60; i++) {
    const x = (i / 60) * W + hash(i) * 20;
    taper(ctx, [{ x, y: v.shore - 10 }, { x: x + (hash(i * 3) - 0.5) * 10, y: v.shore - 22 - hash(i * 5) * 16 }], 4, 0.5, land, 1);
  }
  for (const [px, h, s] of [[90, 260, 1], [160, 210, 2], [610, 300, 3], [690, 230, 4], [930, 270, 5], [1010, 200, 6]] as const) {
    const x = ((px + pan * 0.4) % (W + 200) + W + 200) % (W + 200) - 100;
    palm(ctx, x, v.shore - 8, h * 0.8, land, s * 17);
  }
  // The pool: the sky's glow on the far water, mud below.
  const pool = ctx.createLinearGradient(0, v.shore + 20, 0, H);
  [0, 0.4, 1].forEach((at, i) => pool.addColorStop(at, mixRgb(MUD_WARM[i]!, MUD_COLD[i]!, k)));
  ctx.fillStyle = pool;
  ctx.fillRect(0, v.shore + 20, W, H - v.shore);
  blob(ctx, sunX, v.shore + 60, 420, 70, 0, '250,170,100', 0.5 * v.light);
  // Ripple lines, longer and further apart nearer the eye.
  for (let i = 0; i < 26; i++) {
    const d = i / 25;
    const y = v.shore + 30 + (H - v.shore) * d * d;
    const x = ((hash(i * 3.7) * W + v.t * (14 + 30 * d) + pan) % (W + 300)) - 150;
    const len = 90 + 260 * d;
    softLine(ctx, [{ x: x - len, y }, { x, y: y - 2 }, { x: x + len, y }], 3 + 5 * d, v.light > 0.5 ? '#e0a070' : '#7a7e98', 0.28 * (0.4 + v.light * 0.6), 3);
    softLine(ctx, [{ x: x - len * 0.8, y: y + 6 + 4 * d }, { x: x + len * 0.8, y: y + 6 + 4 * d }], 3 + 4 * d, '#2a180c', 0.25, 3);
  }
  // The near bank's grass at the bottom edge, if any.
}

/** The near bank: a grassy slope rising in from one side, for the explorer to stand on. */
export function nearBank(ctx: CanvasRenderingContext2D, edge: number, top: number, colour: string, light: string): void {
  const { height: H } = VIDEO;
  const g = ctx.createLinearGradient(0, top - 40, edge * 0.4, H * 0.8);
  g.addColorStop(0, light);
  g.addColorStop(0.25, colour);
  g.addColorStop(1, '#14140c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-10, top);
  ctx.bezierCurveTo(edge * 0.5, top - 20, edge * 0.9, top + 40, edge, H * 0.78);
  ctx.lineTo(edge + 60, H + 10);
  ctx.lineTo(-10, H + 10);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 90; i++) {
    const u = i / 89;
    const x = u * edge * 0.95;
    const y = top + Math.sin(u * 3) * 10 + u * u * 120;
    taper(ctx, [{ x, y: y + 6 }, { x: x + (hash(i) - 0.5) * 18, y: y - 26 - hash(i * 7) * 24 }], 5, 0.6, i % 3 ? colour : light, 1);
  }
}
