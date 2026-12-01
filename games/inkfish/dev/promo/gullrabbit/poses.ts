import { type GullHead, rabbitFrame } from './art/gull';
import { drawKickLines, drawRabbitStretched } from './art/rabbit';

/** The gull's head poses the story blends between (own units, see art/gull.ts). */

/** Standing, bill level. */
export const REST_HEAD: GullHead = { x: 146, y: -386, a: 0.05, gape: 0, squint: 0 };
/** Frame 1: head tipped back, bill up and wide round the rabbit. */
/** Low over the breast: a swallowing gull's neck stretches but stays short and thick. */
export const HOOK_HEAD: GullHead = { x: 110, y: -412, a: -1.15, gape: 0.86, squint: 0 };
/** Bill down at a rabbit on the grass in front (body leaning forward). */
export const GRAB_HEAD: GullHead = { x: 236, y: -176, a: 1.15, gape: 0.7, squint: 0 };
/** Lifted, the rabbit hanging from the bill. */
export const LIFT_HEAD: GullHead = { x: 178, y: -380, a: 1.25, gape: 0.72, squint: 0 };

/** Draws the stretched rabbit in the bill's frame, `depth` in from the tips. */
export function mealFor(h: GullHead, depth: number, boil: number, kickNear = 0, kickFar = 0): (ctx: CanvasRenderingContext2D) => void {
  return (ctx) => {
    const f = rabbitFrame(h, depth);
    ctx.save();
    ctx.translate(f.at.x, f.at.y);
    ctx.rotate(f.a);
    // The rabbit's back faces the upper bill; its belly the lower jaw.
    ctx.translate(0, 2);
    drawRabbitStretched(ctx, boil, kickNear, kickFar);
    drawKickLines(ctx, boil, kickNear, kickFar);
    ctx.restore();
  };
}
