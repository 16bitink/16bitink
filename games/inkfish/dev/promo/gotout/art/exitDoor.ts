import { inkLine, within } from '../../pelican/art/ink';
import { dab, softLine } from '../../seal/art/paint';
import { hatch, oval, rod, shadow, washed } from './wash';

/** Half the doorway's width, own units: past it, whoever is coming out is still inside. */
export const EXIT_HALF = 78;

/** Points of an arched panel, `w` half-width, `h` tall, feet at y 0. */
const arch = (w: number, h: number): { x: number; y: number }[] => [
  { x: -w, y: 0 }, ...Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI + (i / 16) * Math.PI;
    return { x: Math.cos(a) * w, y: -h + w * 0.7 + Math.sin(a) * w * 0.7 };
  }), { x: w, y: 0 },
];

/**
 * The storybook way out: a tiny wooden door standing on its own in the grass,
 * swung open on its hinges, a warm glow inside, a doormat and an EXIT lamp.
 * Feet at (x, y); `open` 0 shut .. 1 swung back to the right.
 */
export function exitDoor(ctx: CanvasRenderingContext2D, x: number, y: number, k: number, open: number, t: number, boil: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  shadow(ctx, 10, 4, 190, 18, 0.6);
  // The frame and the warm hall behind it.
  const frame = arch(EXIT_HALF + 22, 232);
  washed(ctx, frame, [[0, '#e0a860'], [0.5, '#b47a3c'], [1, '#7a4a20']], 4, boil, () => hatch(ctx, frame, 1.5, 9, 0.35, 3, '#4a2810'));
  const hole = arch(EXIT_HALF, 206);
  washed(ctx, hole, [[0, '#ffe9a8'], [0.6, '#ffc47a'], [1, '#e88a5c']], 3.4, boil, () => {
    dab(ctx, 0, -90, 110, '255,252,220', 0.9);
    softLine(ctx, [{ x: -EXIT_HALF, y: -8 }, { x: EXIT_HALF, y: -8 }], 22, '#a85a34', 0.6, 3);
  });
  // The door itself, hinged on the right jamb.
  const w = EXIT_HALF * 2;
  const across = 1 - 1.55 * open;
  const leaf = arch(EXIT_HALF, 206).map((p) => {
    const u = (EXIT_HALF - p.x) / w;
    return { x: EXIT_HALF - u * w * across, y: p.y + u * 26 * open };
  });
  washed(ctx, leaf, [[0, '#6fb4a4'], [0.5, '#3f8a7c'], [1, '#255c54']], 4, boil, () => {
    for (let i = 1; i < 4; i++) {
      const px = EXIT_HALF - (i / 4) * w * across;
      inkLine(ctx, [{ x: px, y: -230 }, { x: px, y: 40 }], 2.6, 0.6, boil);
    }
    softLine(ctx, [{ x: EXIT_HALF - 0.12 * w * across, y: -170 }, { x: EXIT_HALF - 0.12 * w * across, y: -30 }], 9, '#c8f0e4', 0.4, 3);
  });
  const knob = { x: EXIT_HALF - 0.84 * w * across, y: -84 + 22 * open };
  washed(ctx, oval(knob.x, knob.y, 8, 8), [[0, '#fff0b0'], [1, '#c88a28']], 2.6, boil);
  for (const hy of [-150, -46]) rod(ctx, [{ x: EXIT_HALF - 3, y: hy }, { x: EXIT_HALF - 0.3 * w * across, y: hy + 8 * open }], 8, '#4a4650', 1.6);
  // The doormat.
  const mat = [{ x: -122, y: 4 }, { x: 62, y: 4 }, { x: 40, y: 36 }, { x: -156, y: 36 }];
  washed(ctx, mat, [[0, '#d8a45a'], [1, '#a06a30']], 3, boil, () => hatch(ctx, mat, 1.2, 6, 0.55, 5, '#5a3414'));
  // The lamp.
  dab(ctx, 0, -262, 130, '255,232,140', 0.55 + 0.08 * Math.sin(t * 7));
  const box = [{ x: -64, y: -290 }, { x: 64, y: -290 }, { x: 64, y: -240 }, { x: -64, y: -240 }];
  rod(ctx, [{ x: 0, y: -240 }, { x: 0, y: -226 }], 10, '#4a4650', 1.6);
  washed(ctx, box, [[0, '#7be07a'], [1, '#2f9a48']], 3.6, boil, () => within(ctx, box, () => dab(ctx, 0, -266, 60, '255,255,220', 0.45)));
  ctx.font = '400 38px "Luckiest Guy"';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('EXIT', 0, -251);
  ctx.restore();
}
