import { cubic, fillShape, inkLine, seeded } from '../../pelican/art/ink';
import { dab, mix, softLine } from '../../seal/art/paint';
import { H, W } from '../contract';
import { baked, hatch, oval, washed } from './wash';

/** A lily leaf seen close from above, with water drops: the table where the beetle is measured. */
export const leafTop = (): HTMLCanvasElement => baked('leafTop', W + 200, H + 120, (ctx) => {
  const [w, h] = [W + 200, H + 120];
  const g = ctx.createRadialGradient(w * 0.62, h * 0.4, 100, w * 0.55, h * 0.5, w * 0.7);
  g.addColorStop(0, '#b6d85e');
  g.addColorStop(0.5, '#7fae3e');
  g.addColorStop(1, '#3f6a26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const hub = { x: w * 0.1, y: h * 1.1 };
  for (let i = 0; i < 13; i++) {
    const a = -1.65 + i * 0.145;
    const end = { x: hub.x + Math.cos(a) * 2600, y: hub.y + Math.sin(a) * 2600 };
    const vein = cubic(hub, { x: hub.x + Math.cos(a - 0.06) * 800, y: hub.y + Math.sin(a - 0.06) * 800 }, { x: hub.x + Math.cos(a + 0.05) * 1700, y: hub.y + Math.sin(a + 0.05) * 1700 }, end, 40);
    softLine(ctx, vein.map((p) => ({ x: p.x + 7, y: p.y + 9 })), 24, '#2f5a1e', 0.5, 4);
    softLine(ctx, vein, 15, '#d6ec94', 0.9, 3);
    inkLine(ctx, vein, 2, 0.35, 0);
    for (let j = 6; j < 38; j += 4) {
      const p = vein[j]!;
      const d = j % 8 ? 1 : -1;
      const twig = cubic(p, { x: p.x + 60, y: p.y + d * 30 }, { x: p.x + 110, y: p.y + d * 80 }, { x: p.x + 150, y: p.y + d * 140 }, 10);
      softLine(ctx, twig, 6, '#cfe688', 0.7, 2);
    }
  }
  const all = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
  hatch(ctx, all, 0.8, 16, 0.14, 7, '#1e3a10');
  const rng = seeded(16);
  for (let i = 0; i < 17; i++) {
    const [x, y, r] = [rng() * w, rng() * h, 16 + rng() * 44];
    if (x > w * 0.26 && y > h * 0.24 && y < h * 0.88) continue;
    fillShape(ctx, oval(x + 6, y + 10, r, r * 0.92), '#1e3a10', 0.4);
    washed(ctx, oval(x, y, r, r * 0.92), [[0, mix('#7fae3e', '#2f5a1e', 0.4)], [1, '#e0f4a8']], 2.4, 0, () => dab(ctx, x - r * 0.35, y - r * 0.4, r * 0.5, '255,255,255', 1));
  }
});

/** A grain of rice, seen from above, `len` px long. */
export function rice(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, rot: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  dab(ctx, 6, len * 0.12, len * 0.6, '20,40,10', 0.5);
  const r = len / 2;
  const s = oval(0, 0, r, r * 0.37, 0, 40).map((p) => ({ x: p.x, y: p.y * (1 - 0.12 * (p.x / r)) }));
  washed(ctx, s, [[0, '#ffffff'], [0.5, '#fbf4e0'], [1, '#d8c8a0']], 4.5, boil, () => {
    softLine(ctx, [{ x: -r * 0.7, y: -r * 0.12 }, { x: r * 0.6, y: -r * 0.14 }], r * 0.13, '#ffffff', 0.95, 3);
    for (const v of [0.05, 0.18]) softLine(ctx, [{ x: -r * 0.8, y: r * v }, { x: r * 0.78, y: r * v }], r * 0.02, '#a8946a', 0.6, 1);
    dab(ctx, r * 0.86, r * 0.06, r * 0.2, '200,170,110', 0.8);
  });
  ctx.restore();
}
