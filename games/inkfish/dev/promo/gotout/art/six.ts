import type { Pt } from '../../../../src/art/pen';
import { drawEel, EEL_LOOK } from '../../eelescape/eelArt';
import { ADRIAN, drawPaddler } from '../../kayak/people';
import type { Arms, Face } from '../../kayak/story';
import { drawNewt } from './newt';
import { drawBug } from './sideBeetle';
import { drawSnail } from './snail';
import { boilOf, hatch, oval, shadow, washed } from './wash';

/** The six that got out, in the order of the levels, each drawn to one size (about 330 px wide at k 1), feet at (x, y): for the line-up (s01) and the recap (s10). */

export type SixId = 'kayaker' | 'eel' | 'bombardier' | 'newt' | 'water' | 'snail';
export const SIX: readonly SixId[] = ['kayaker', 'eel', 'bombardier', 'newt', 'water', 'snail'];

export interface SixPose {
  readonly x: number;
  readonly y: number;
  readonly k: number;
  readonly t: number;
  readonly face?: 1 | -1;
  /** 0 standing .. 1 walking (the kayaker paddles, the eel swims anyway). */
  readonly walk?: number;
  readonly arms?: Arms;
  readonly mood?: Face;
}

export function drawSix(ctx: CanvasRenderingContext2D, id: SixId, p: SixPose): void {
  const boil = boilOf(p.t);
  const { x, y, k, t } = p;
  const face = p.face ?? 1;
  const stride = p.walk ?? 0;
  switch (id) {
    case 'kayaker':
      shadow(ctx, x, y + 2, 190 * k, 16 * k, 0.6);
      drawPaddler(ctx, { x, y: y - 20 * k, tilt: 0.02 * Math.sin(t * 2), facing: face, scale: 1.4 * k, stroke: t * 3, arms: p.arms ?? 'paddle', face: p.mood ?? 'grin' }, ADRIAN, boil, t, 11);
      return;
    case 'eel':
      drawTank(ctx, x, y, k, t, face, boil);
      return;
    case 'bombardier':
    case 'water':
      drawBug(ctx, id, { x, y, k: 3.3 * k, face, step: t * 11, stride, mood: 0.35, blink: blinkAt(t, id === 'water' ? 1.1 : 0), t, boil });
      return;
    case 'newt':
      drawNewt(ctx, { x: x + 28 * k * face, y, k: 1.22 * k, face, step: t * 9, stride, smile: 0.9, blink: blinkAt(t, 0.6), t, boil });
      return;
    case 'snail':
      shadow(ctx, x, y + 2, 130 * k, 14 * k, 0.6);
      drawSnail(ctx, { x: x - 20 * k * face, y, k: 1.5 * k, face, out: 1, t: t * (1 + stride), look: -0.2 }, boil);
  }
}

const blinkAt = (t: number, off: number): number => ((t + off) % 2.7 < 0.13 ? 1 : 0);

/** The eel travels in a tank: a glass box of river water with the eel looping round in it. */
function drawTank(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, t: number, face: 1 | -1, boil: number): void {
  const [hw, h] = [185 * k, 200 * k];
  const box = (x0: number, y0: number, x1: number, y1: number): Pt[] => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  shadow(ctx, x, y + 3, hw * 1.12, 18 * k, 0.6);
  washed(ctx, box(x - hw, y - h, x + hw, y), [[0, '#d9f2ea'], [0.12, '#d2efe6'], [0.13, '#6fb7a4'], [1, '#23594f']], 4.5 * Math.max(0.7, k), boil, () => {
    for (let i = 0; i < 13; i++) washed(ctx, oval(x - hw + 12 * k + i * 30 * k, y - 6 * k, 20 * k, (11 + ((i * 7) % 5) * 2) * k, 0, 14), [[0, '#b8a888'], [1, '#5c5240']], 2, 0);
    const spine = Array.from({ length: 46 }, (_, i) => {
      const f = i / 45;
      const a = face * (t * 1.1 - f * 3.5);
      return { x: x + 132 * k * Math.cos(a), y: y - 98 * k + (46 + 9 * Math.sin(f * 9 - t * 7)) * k * Math.sin(a) };
    });
    drawEel(ctx, spine, 15 * k, 6100 + boil * 131, EEL_LOOK);
  });
  const lit = box(x - hw + 16 * k, y - h * 0.82, x - hw + 34 * k, y - h * 0.24);
  ctx.save();
  ctx.globalAlpha *= 0.35;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(lit[0]!.x, lit[0]!.y, 18 * k, h * 0.58);
  ctx.restore();
  hatch(ctx, box(x + hw * 0.7, y - h * 0.86, x + hw, y), 0.7, 11 * k, 0.28, 7);
  washed(ctx, box(x - hw - 8 * k, y - h - 12 * k, x + hw + 8 * k, y - h + 4 * k), [[0, '#8d99a0'], [1, '#4c5860']], 3.5, boil);
}
