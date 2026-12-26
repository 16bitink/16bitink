import { drawFrog, FROG_REST, HINGE, POND_FROG, type FrogLook, type FrogPose } from '../../beetle/art/frog';
import { inkLine } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { oval, shadow, washed } from './wash';

/**
 * The American bullfrog (Lithobates catesbeianus): the beetle short's painted
 * frog in a big olive-green skin, no ridges down the back, a yellow throat,
 * and the huge eardrum with the fold of skin over it.
 */

export const BULLFROG: FrogLook = {
  ...POND_FROG, backDark: '#33461c', back: '#577428', side: '#86a03e', sideLight: '#c0c470', belly: '#f3ecc6', lip: '#c8d070', spot: '#2c3a18',
  spots: 'blotch', spotCount: 15, stripe: false, ridge: false, bars: true, iris: '#d9a634', seed: 91, farFinger: '#54702a',
};

export type BullPose = Omit<Partial<FrogPose>, 'x' | 'y' | 'k' | 'face'> & Pick<FrogPose, 'x' | 'y' | 'k' | 'face'>;

export function drawBullfrog(ctx: CanvasRenderingContext2D, p: BullPose, boil: number, held?: () => void): void {
  shadow(ctx, p.x - 20 * p.face * p.k, p.y + 2 * p.k, 175 * p.k, 18 * p.k, 0.7);
  drawFrog(ctx, BULLFROG, { ...FROG_REST, ...p }, boil, held);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.k * p.face, p.k);
  // The head tips up a little as the mouth opens; the eardrum rides near the hinge.
  ctx.translate(HINGE.x, HINGE.y);
  ctx.rotate(-0.06 * (p.gape ?? 0));
  ctx.translate(-HINGE.x, -HINGE.y);
  const line = Math.max(1.3, 1.1 + p.k * 0.28);
  washed(ctx, oval(66, -123, 18, 17.5, 0, 28), [[0, '#8a7a3a'], [1, '#5c5426']], line, boil, () => {
    dab(ctx, 62, -128, 12, '255,240,180', 0.35);
    inkLine(ctx, oval(66, -123, 8, 7.6), line * 0.6, 0.5, boil, true);
  });
  softLine(ctx, [{ x: 88, y: -142 }, { x: 70, y: -145 }, { x: 50, y: -138 }, { x: 41, y: -122 }, { x: 42, y: -104 }], 4.5, '#33461c', 0.85, 3);
  ctx.restore();
}
