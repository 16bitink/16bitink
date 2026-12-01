import { drawGreatWhite } from '../foodchain/art/greatWhite';
import { VIDEO, type Short } from '../short';
import { drawEel, drawRockling, spineOf } from './art/fish';
import { type ArmArt, drawPaintedArm } from './art/paintedArms';
import { drawPuffin, type PuffinPose } from './art/puffin';
import { fringeHooks, type FringeState } from './fringe';

/**
 * A preview of the short's painted cast (`?short=puffin&kit`), to judge them
 * against the great white (../foodchain/art/greatWhite.ts) side by side: the
 * shark on top, the puffin standing with its 62 fish, the puffin under water,
 * a sand eel and the rockling big, and the painted left arm with its two glasses.
 */
const STAND: PuffinPose = {
  x: 330, y: 1130, k: 1.9, turn: 0, head: { dx: 0, dy: 0, a: -0.02 }, look: { gape: 0.05, lid: 0 }, breath: 0.5, mode: 'stand', flap: 0,
};
const SWIM: PuffinPose = {
  x: 760, y: 1420, k: 1.25, turn: 0.98, head: { dx: 0, dy: 0, a: -0.92 }, look: { gape: 0, lid: 0, water: true }, breath: 0.5, mode: 'swim', flap: 0.6,
};

export function createPuffinKit(ctx: CanvasRenderingContext2D, arms: ArmArt): Short {
  return {
    loopSeconds: 3,
    draw(seconds) {
      const boil = Math.floor(seconds * 8) % 3;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 0, VIDEO.height);
      g.addColorStop(0, '#bfd8ea');
      g.addColorStop(1, '#8fb6cf');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, VIDEO.width, VIDEO.height);
      drawGreatWhite(ctx, 540, 230, 760, 0, seconds, { jaw: 0.2 });
      const stand: FringeState = { count: 63, turn: STAND.head.a, gape: STAND.look.gape, t: seconds, drag: 0, shine: 0 };
      drawPuffin(ctx, STAND, boil, fringeHooks(stand, boil));
      const swim: FringeState = { count: 10, turn: SWIM.turn + SWIM.head.a, gape: 0, t: seconds, drag: -1.25, shine: 0, limit: 10 };
      drawPuffin(ctx, SWIM, boil, fringeHooks(swim, boil));
      drawEel(ctx, spineOf({ x: 700, y: 520 }, 1.2, 0.2, 300), 26, 'head', { back: 1, shade: 0 }, boil);
      drawEel(ctx, spineOf({ x: 700, y: 520 }, -1.9, -0.2, 300), 26, 'tail', { back: -1, shade: 0 }, boil);
      drawRockling(ctx, spineOf({ x: 700, y: 640 }, 1.4, 0.1, 280), 50, 1, boil);
      drawPaintedArm(ctx, arms, { side: 'left', grip: { x: 220, y: 1560 }, scale: 0.4, sway: 0 });
      ctx.restore();
    },
    audio: async () => new Blob(),
  };
}
