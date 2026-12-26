import { INK } from '../../../src/art/palette';
import { ramp } from '../short';
import type { Pt } from '../sprites';
import { BOING_AT, GROUND_Y, HOPS, THUD_AT } from './story';

/** Dust kicked up along the ground: a low scalloped cloud to each side, washed, inked along its top and hatched below, thinning out as it spreads. */
interface Puff {
  readonly t: number;
  readonly x: number;
  readonly size: number;
}
const landing = (i: number): number => HOPS[i]!.at + HOPS[i]!.dur;
const PUFFS: readonly Puff[] = [
  { t: BOING_AT, x: 420, size: 1.15 }, { t: THUD_AT - 0.02, x: 330, size: 1.1 },
  { t: landing(2), x: 700, size: 0.85 }, { t: landing(3), x: 640, size: 1.15 },
];
const LIFE = 0.75;
/** The cloud's bumps from the inside out: how wide and how high, as shares. */
const BUMPS: readonly (readonly [wide: number, high: number])[] = [[0.2, 0.7], [0.26, 1.15], [0.22, 0.9], [0.18, 0.62], [0.14, 0.36]];

interface Lobe {
  readonly a: Pt;
  readonly top: Pt;
  readonly b: Pt;
}
function lobes(p: Puff, side: 1 | -1, s: number): readonly Lobe[] {
  const out = 1 - (1 - s) ** 2;
  const [near, width, height] = [p.size * (70 + 120 * out), p.size * (170 + 150 * out), p.size * (30 + 26 * out)];
  const foot = GROUND_Y + 22;
  return BUMPS.reduce<{ at: number; list: Lobe[] }>((acc, [w, h], i) => {
    const x = (u: number): number => p.x + side * (near + width * u);
    const edge = (k: number): number => foot - (k <= 0 || k >= BUMPS.length ? 0 : height * 0.42 * Math.min(BUMPS[k - 1]![1], BUMPS[k]![1]));
    const lobe = { a: { x: x(acc.at), y: edge(i) }, top: { x: x(acc.at + w * 0.55), y: foot - height * h * 1.5 }, b: { x: x(acc.at + w), y: edge(i + 1) } };
    return { at: acc.at + w, list: [...acc.list, lobe] };
  }, { at: 0, list: [] }).list;
}

function traceTop(ctx: CanvasRenderingContext2D, list: readonly Lobe[]): void {
  ctx.beginPath();
  ctx.moveTo(list[0]!.a.x, list[0]!.a.y);
  for (const l of list) ctx.bezierCurveTo(l.a.x + (l.a.x - l.b.x) * 0.25, l.top.y, l.b.x + (l.b.x - l.a.x) * 0.25, l.top.y, l.b.x, l.b.y);
}

function drawCloud(ctx: CanvasRenderingContext2D, list: readonly Lobe[], side: 1 | -1, s: number): void {
  const foot = GROUND_Y + 22;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const fade = 1 - ramp(s, 0.35, 1);
  traceTop(ctx, list);
  ctx.closePath();
  const wash = ctx.createLinearGradient(0, foot - 110, 0, foot);
  wash.addColorStop(0, 'rgba(236,206,158,0.96)');
  wash.addColorStop(1, 'rgba(190,150,108,0.6)');
  ctx.globalAlpha = fade;
  ctx.fillStyle = wash;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.7;
  ctx.globalAlpha = 0.42 * fade;
  const [x0, x1] = [Math.min(list[0]!.a.x, list[4]!.b.x), Math.max(list[0]!.a.x, list[4]!.b.x)];
  for (let x = x0 - 20; x < x1 + 20; x += 9) {
    ctx.beginPath();
    ctx.moveTo(x, foot);
    ctx.lineTo(x + side * 20, foot - 24 - 16 * Math.abs(Math.sin(x * 0.7)));
    ctx.stroke();
  }
  ctx.restore();
  // The pen's line along the top, and a curl inside the bigger bumps.
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.85 * fade;
  ctx.lineWidth = 3.2;
  traceTop(ctx, list);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (const l of list.slice(1, 4)) {
    const [w, y] = [l.b.x - l.a.x, l.top.y + (foot - l.top.y) * 0.5];
    ctx.beginPath();
    ctx.moveTo(l.a.x + w * 0.3, y + 10);
    ctx.quadraticCurveTo(l.a.x + w * 0.45, y - 12, l.a.x + w * 0.75, y + 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDust(ctx: CanvasRenderingContext2D, t: number): void {
  for (const p of PUFFS) {
    const s = (t - p.t) / LIFE;
    if (s <= 0 || s >= 1) continue;
    for (const side of [-1, 1] as const) drawCloud(ctx, lobes(p, side, s), side, s);
  }
}
