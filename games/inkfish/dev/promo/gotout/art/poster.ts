import type { Pt } from '../../../../src/art/pen';
import { fillShape, inkLine, seeded, within } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { H, W } from '../contract';
import { drawInside } from './inside';
import { pond } from './places';
import { drawRiverWater } from './riverWide';
import { baked, hatch, washed } from './wash';

/** The recap's backdrop: four strips, one a station, each a slice of its own level's world: the strait, the river, the cave inside, the pond's bank. */

const EDGES = [-40, 262, 490, 765, H + 40] as const;
const edge = (y: number): Pt[] => Array.from({ length: 81 }, (_, j) => ({ x: -20 + j * 24.5, y: y + 9 * Math.sin(j * 0.27 + y) }));

const PAINT: readonly ((ctx: CanvasRenderingContext2D) => void)[] = [
  strait,
  (ctx) => {
    drawRiverWater(ctx, 1);
    dab(ctx, 1000, 330, 700, '150,220,190', 0.35);
  },
  (ctx) => {
    ctx.translate(0, 90);
    drawInside(ctx, { camX: 700, camY: 640, z: 1, t: 0, boil: 0, light: 1, signs: false });
  },
  (ctx) => {
    ctx.translate(0, 60);
    pond(ctx, { x: 0, y: 0, z: 1 });
  },
];

export const poster = (): HTMLCanvasElement => baked('gotoutPoster', W, H, (ctx) => {
  PAINT.forEach((paint, i) => {
    const band = [...edge(EDGES[i]!), ...edge(EDGES[i + 1]!).reverse()];
    within(ctx, band, () => paint(ctx));
  });
  for (const y of EDGES.slice(1, 4)) {
    softLine(ctx, edge(y).map((p) => ({ x: p.x, y: p.y + 12 })), 22, '#1b1a1f', 0.28, 8);
    inkLine(ctx, edge(y), 13, 1, 0);
    softLine(ctx, edge(y), 6, '#fff2cf', 1, 0);
  }
});

/** Grey-blue mountains and a cold sea, as in the first level. */
function strait(ctx: CanvasRenderingContext2D): void {
  const g = ctx.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, '#a9c4cc');
  g.addColorStop(1, '#f6e3c0');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, 300);
  const rng = seeded(12);
  for (const [base, tall, top, foot] of [[190, 130, '#8fa6b4', '#c3cfcb'], [212, 90, '#5f7c8e', '#93aaa9']] as const) {
    const ridge = Array.from({ length: 25 }, (_, i) => ({ x: -20 + i * 82, y: base - tall * (0.25 + 0.75 * rng()) }));
    const hill = [...ridge, { x: W + 40, y: 240 }, { x: -40, y: 240 }];
    washed(ctx, hill, [[0, top], [1, foot]], 3.4, 0, () => hatch(ctx, hill, 0.9, 12, 0.25, 4));
  }
  const sea = [...Array.from({ length: 60 }, (_, i) => ({ x: -20 + i * 34, y: 196 + 4 * Math.sin(i * 0.9) })), { x: W + 40, y: 320 }, { x: -40, y: 320 }];
  washed(ctx, sea, [[0, '#6aa6b4'], [1, '#2b5f74']], 4, 0, () => {
    for (let i = 0; i < 34; i++) {
      const [x, y] = [rng() * W, 212 + rng() * 60];
      softLine(ctx, [{ x, y }, { x: x + 24, y: y - 4 }, { x: x + 60, y }], 3, '#e8f6f2', 0.5, 1);
    }
  });
  fillShape(ctx, sea, '#ffffff', 0.02);
}
