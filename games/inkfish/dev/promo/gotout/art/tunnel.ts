import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, softLine, taper } from '../../seal/art/paint';
import { BIG_FONT, fillFrame, hatch, vertical } from './brushes';

/** The bird's inside as a storybook tunnel ride: warm pink-amber cave walls, lamps, a ticket for every passenger. */

const FLOOR = 868;
export const floorAt = (x: number): number => FLOOR + 22 * Math.sin(x * 0.0052) + 10 * Math.sin(x * 0.0131 + 1);
const roofAt = (x: number): number => 215 + 34 * Math.sin(x * 0.0047 + 2) + 14 * Math.sin(x * 0.0123);

function wall(ctx: CanvasRenderingContext2D, edge: readonly Pt[], outer: number, stops: readonly (readonly [number, string])[]): Pt[] {
  const shape = [...edge, { x: edge[edge.length - 1]!.x, y: outer }, { x: edge[0]!.x, y: outer }];
  const ys = edge.map((p) => p.y);
  const inner = outer > ys[0]! ? Math.min(...ys) : Math.max(...ys);
  fillShape(ctx, shape, vertical(ctx, inner, outer, stops));
  return shape;
}

/** The tunnel with the ride's `scroll` px behind it. `exit`: the daylight door's x on screen (null: out of sight). */
export function drawTunnel(ctx: CanvasRenderingContext2D, scroll: number, t: number, exit: number | null, boil: number): void {
  fillFrame(ctx, vertical(ctx, 150, 860, [[0, '#a8433f'], [0.45, '#e58a62'], [0.75, '#f6b27a'], [1, '#c2594a']]));
  // Rounded ribs across the back wall, moving at half speed.
  for (let i = -1; i < 12; i++) {
    const x = i * 210 - ((scroll * 0.55) % 210);
    const rib = [{ x: x + 60, y: 190 }, { x: x - 10, y: 380 }, { x: x - 14, y: 610 }, { x: x + 50, y: 840 }];
    softLine(ctx, rib, 96, '#ffd29a', 0.34, 6);
    softLine(ctx, rib.map((p) => ({ x: p.x + 74, y: p.y })), 46, '#8d2f3a', 0.4, 6);
    inkLine(ctx, rib.map((p) => ({ x: p.x + 80, y: p.y })), 2, 0.35, boil);
  }
  // Lanterns on hooks, lighting the way.
  for (let i = -1; i < 5; i++) {
    const x = i * 520 + 260 - ((scroll * 0.8) % 520);
    const y = 300 + 5 * Math.sin(t * 2 + i);
    dab(ctx, x, y + 50, 250, '255,236,150', 0.5 + 0.06 * Math.sin(t * 5 + i));
    inkLine(ctx, [{ x, y: 190 }, { x, y: y + 6 }], 4, 0.9, boil);
    fillShape(ctx, [{ x: x - 28, y: y + 12 }, { x: x + 28, y: y + 12 }, { x: x + 36, y: y + 78 }, { x: x - 36, y: y + 78 }], '#fff2a8');
    dab(ctx, x, y + 50, 34, '255,255,255', 0.95);
    for (const o of [-36, -12, 12, 36]) inkLine(ctx, [{ x: x + o * 0.8, y: y + 12 }, { x: x + o, y: y + 78 }], 3, 0.9, boil);
    taper(ctx, [{ x: x - 40, y: y + 10 }, { x: x + 40, y: y + 10 }], 16, 16, '#6b3a22', 1);
    taper(ctx, [{ x: x - 44, y: y + 82 }, { x: x + 44, y: y + 82 }], 14, 14, '#6b3a22', 1);
  }
  if (exit !== null) drawExit(ctx, exit, t, boil);
  const xs = Array.from({ length: 102 }, (_, i) => -40 + i * 20);
  const low = wall(ctx, xs.map((x) => ({ x, y: floorAt(x + scroll) })), 1160, [[0, '#ffb98a'], [0.12, '#e97e6a'], [0.6, '#a53d48'], [1, '#5e1c30']]);
  const top = wall(ctx, xs.map((x) => ({ x, y: roofAt(x + scroll) })), -60, [[0, '#d5665a'], [0.4, '#9a3643'], [1, '#54192c']]);
  for (const s of [low, top]) hatch(ctx, s, s === low ? 0.2 : -0.2, 22, 1.8, 0.24, '#4a1220', 3);
  // Pebbly texture riding along with the floor.
  const rng = seeded(77);
  for (let i = 0; i < 70; i++) {
    const x = ((((rng() * 2100 - scroll) % 2100) + 2100) % 2100) - 80;
    const y = floorAt(x + scroll) + 24 + rng() ** 1.4 * 250;
    softLine(ctx, [{ x: x - 26, y }, { x, y: y - 8 }, { x: x + 26, y }], 5, i % 2 ? '#ffc79a' : '#6d2234', 0.45, 2);
  }
  inkLine(ctx, low.slice(0, 102), 4, 0.85, boil);
  inkLine(ctx, top.slice(0, 102), 4, 0.85, boil);
  softLine(ctx, low.slice(0, 102).map((p) => ({ x: p.x, y: p.y + 9 })), 9, '#fff0c8', 0.6, 2);
}

/** A round door of daylight at the end. */
function drawExit(ctx: CanvasRenderingContext2D, x: number, t: number, boil: number): void {
  const [y, r] = [560, 236];
  dab(ctx, x, y, 620, '255,250,214', 0.95);
  const ring = (k: number): Pt[] => Array.from({ length: 44 }, (_, i) => ({ x: x + Math.cos((i / 44) * Math.PI * 2) * r * k, y: y + Math.sin((i / 44) * Math.PI * 2) * r * k }));
  fillShape(ctx, ring(1.14), '#ffc98e');
  inkLine(ctx, ring(1.14), 4, 0.8, boil, true);
  within(ctx, ring(1), () => {
    fillFrame(ctx, vertical(ctx, y - r, y + r, [[0, '#8fd6ff'], [0.6, '#e6f8ff'], [1, '#c8efa0']]));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.4;
      softLine(ctx, [{ x, y }, { x: x + Math.cos(a) * r * 1.3, y: y + Math.sin(a) * r * 1.3 }], 44, '#ffffff', 0.32, 4);
    }
    dab(ctx, x, y, r, '255,255,245', 0.9);
  });
  inkLine(ctx, ring(1), 4, 0.9, boil, true);
}

/** A little paper ticket, tied on. */
export function drawTicket(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, rot: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(k, k);
  const card = [{ x: -62, y: -30 }, { x: 62, y: -30 }, { x: 62, y: -8 }, { x: 54, y: 0 }, { x: 62, y: 8 }, { x: 62, y: 30 }, { x: -62, y: 30 }, { x: -62, y: 8 }, { x: -54, y: 0 }, { x: -62, y: -8 }];
  fillShape(ctx, card.map((p) => ({ x: p.x + 4, y: p.y + 5 })), 'rgba(60,14,20,0.4)');
  fillShape(ctx, card, '#ffe27a');
  inkLine(ctx, card, 2.6, 0.92, boil, true);
  ctx.setLineDash([5, 5]);
  inkLine(ctx, [{ x: 30, y: -26 }, { x: 30, y: 26 }], 2, 0.7, boil);
  ctx.setLineDash([]);
  ctx.fillStyle = '#a3271f';
  ctx.font = `400 24px ${BIG_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ONE', -14, -10);
  ctx.fillText('WAY', -14, 14);
  ctx.restore();
}
