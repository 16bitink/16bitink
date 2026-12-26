import { cub, pt } from '../../../src/art/kit';
import { BOA_TAIL } from '../heartbeat/boaArt';
import { drawSoftShadow } from '../gulpturtle/shadow';
import { bakeStrip, type Pt, type Strip, taper } from '../sprites';
import { BOA_LINE } from './boa';
import { drawSkin } from './skin';
import { hopAll, LOOP_S, NECK_W } from './story';

/** The rest of the boa in the foreground: it comes back in from the right and curls its rust-red tail across the clearing. */
export const bakeTail = (): Strip => bakeStrip(BOA_TAIL, 9);

const N = 300;

export function tailSpine(t: number): readonly Pt[] {
  const w = (2 * Math.PI * t) / LOOP_S;
  const sway = 16 * Math.sin(3 * w);
  const a = cub(pt(1230, 1345), pt(980, 1270), pt(640, 1365), pt(330, 1350 + sway * 0.4), 100);
  const b = cub(pt(330, 1350 + sway * 0.4), pt(60, 1337 + sway * 0.4), pt(50, 1555 + sway * 0.4), pt(300, 1565 + sway * 0.6), 100);
  const c = cub(pt(300, 1565 + sway * 0.6), pt(500, 1573 + sway * 0.7), pt(600, 1495 + sway), pt(790, 1511 + sway * 1.6), 100);
  return [...a, ...b.slice(1), ...c.slice(1)];
}

export function drawTail(ctx: CanvasRenderingContext2D, strip: Strip, t: number, boil: number): void {
  const flat = tailSpine(t);
  const lift = hopAll(t) * 0.25;
  const rows = flat.map((p, i) => {
    const [a, b] = [flat[Math.max(0, i - 1)]!, flat[Math.min(N, i + 1)]!];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const half = (NECK_W / 2) * 0.96 * taper(i / N, 0.12, 0.012);
    const n = { x: (b.y - a.y) / len, y: -(b.x - a.x) / len };
    // Its back is the edge that is uppermost where it comes in, all the way round the curl.
    return { p, u: { x: p.x - n.x * half, y: p.y - n.y * half - lift }, l: { x: p.x + n.x * half, y: p.y + n.y * half - lift } };
  });
  const [upper, lower] = [rows.map((r) => r.u), rows.map((r) => r.l)];
  const u = flat.reduce<number[]>((acc, p, i) => (i === 0 ? [0] : [...acc, acc[i - 1]! + (Math.hypot(p.x - flat[i - 1]!.x, p.y - flat[i - 1]!.y) * 24) / NECK_W]), []);
  const outline = [...upper, ...[...lower].reverse()];
  drawSoftShadow(ctx, outline.map((p) => ({ x: p.x, y: p.y + lift })), NECK_W * 0.8);
  drawSkin(ctx, strip, boil, { upper, lower, stretch: rows.map(() => 1), u });
  ctx.save();
  ctx.strokeStyle = BOA_LINE;
  ctx.lineWidth = 3.8;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  outline.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
}
