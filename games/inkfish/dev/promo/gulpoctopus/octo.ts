import { BOIL_FRAMES } from '../../../src/art/textures';
import { curlArm } from '../octopus/geom';
import { ARM_W, type Body, drawArm, drawBody, drawWeb, FAR, NEAR, ROOTS, rootOf } from '../octopus/octoArt';
import type { OctoState } from './story';

/** The game's giant Pacific octopus (octopus/octoArt.ts) as this short poses it: eight arms from the crown, flung out or curled by `reach`. */

interface Pt { readonly x: number; readonly y: number }

const ARM_LEN = 330;

function bodyOf(s: OctoState, t: number): Body {
  return {
    x: s.x, y: s.y, angle: s.angle, scale: s.scale, lean: 0, breathe: 1 + 0.03 * Math.sin((2 * Math.PI * 8 * t) / 25.5), gaze: { x: s.gazeX, y: 0.1 },
    lid: 0, brow: s.brow, flush: s.flush, lineK: 1,
  };
}

function armPaths(s: OctoState, b: Body, t: number): Pt[][] {
  return ROOTS.map((r, i) => {
    const side = r.x >= 0 ? 1 : -1;
    const spread = (r.x / 46) * (0.28 + 0.5 * s.reach);
    const heading = s.angle + Math.PI / 2 + spread;
    const length = ARM_LEN * s.scale * (0.7 + 0.4 * s.reach + 0.06 * Math.sin(i * 2.3));
    const curl = side * (1 - s.reach) * (1.7 + 0.3 * Math.sin(i * 1.7));
    const ripple = 0.22 + 0.25 * s.reach;
    return curlArm(rootOf(b, i), heading, length, curl, ripple, (2 * Math.PI * 8 * t) / 25.5 + i * 0.9);
  });
}

/** Draws the octopus whole; `boil` is the line-boil frame. */
export function drawOctopus(ctx: CanvasRenderingContext2D, s: OctoState, t: number, boil: number): void {
  const b = bodyOf(s, t);
  const arms = armPaths(s, b, t);
  const b3 = boil % BOIL_FRAMES;
  const w0 = ARM_W * s.scale;
  const look = (i: number, far: boolean): Parameters<typeof drawArm>[2] => ({
    w0: w0 * (far ? 0.92 : 1), seed: 4001 + i * 131 + b3 * 977, side: i < 2 || (i >= 4 && i < 6) ? -1 : 1, far, flush: s.flush, wEnd: 0.06,
  });
  for (const i of FAR) drawArm(ctx, arms[i]!, look(i, true));
  for (const [a, c] of [[4, 5], [5, 6], [6, 7]] as const) drawWeb(ctx, arms[a]!, arms[c]!, 0.14, 51 + a + b3, w0, { far: true, flush: s.flush });
  drawBody(ctx, b, 7001 + b3 * 977);
  for (const i of NEAR) drawArm(ctx, arms[i]!, look(i, false));
  for (const [a, c] of [[7, 0], [0, 1], [1, 2], [2, 3]] as const) drawWeb(ctx, arms[a]!, arms[c]!, 0.07, 54 + a + b3, w0, { flush: s.flush });
}

/** The pen-drawn tube of arm poking out of a gill slit: `path` runs from the slit (root, thick) outward; `u` how far out (0 .. 1). */
export function drawPokedArm(ctx: CanvasRenderingContext2D, path: readonly Pt[], w0: number, boil: number, seed: number): void {
  drawArm(ctx, path, { w0, wEnd: 0.1, side: 1, seed: seed + (boil % BOIL_FRAMES) * 977, flush: 0.2, lineK: 0.9 });
}

/** The liquid pour: a tube from the body (thick) to the slit (thin). */
export function drawPourTube(ctx: CanvasRenderingContext2D, path: readonly Pt[], w0: number, boil: number): void {
  drawArm(ctx, path, { w0, wEnd: 0.18, side: 1, seed: 9100 + (boil % BOIL_FRAMES) * 977, flush: 0.3, lineK: 0.9 });
}
