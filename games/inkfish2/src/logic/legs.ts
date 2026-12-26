/** How a leg walks: the foot stays where it stands while the body passes over it, then lifts and swings to the next spot. */
import type { Point } from '../levels/types';

/** The share of a step that the foot is on the ground. */
export const ON_GROUND = 0.6;

/** Where the foot is at `phase` 0 to 1, for a body that moves forward: `ahead` from 1 to -1, `lift` from 0 to 1. */
export function gait(phase: number): { readonly ahead: number; readonly lift: number } {
  const p = phase - Math.floor(phase);
  if (p < ON_GROUND) return { ahead: 1 - (2 * p) / ON_GROUND, lift: 0 };
  const q = (p - ON_GROUND) / (1 - ON_GROUND);
  return { ahead: 2 * q * q * (3 - 2 * q) - 1, lift: Math.sin(Math.PI * q) };
}
/** Steps for a distance, when each foot reaches `reach` to both sides. Then a foot on the ground does not slide. */
export const stepsFor = (distance: number, reach: number): number => (distance * ON_GROUND) / (2 * reach);

/** Where the knee goes, so both parts of the leg keep their length. `side` 1 or -1 says which way it bends. A foot out of reach is drawn in. */
export function bend(hip: Point, foot: Point, upper: number, lower: number, side: number): { readonly knee: Point; readonly foot: Point } {
  const [dx, dy] = [foot[0] - hip[0], foot[1] - hip[1]];
  const far = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(Math.abs(upper - lower) * 1.02, Math.min((upper + lower) * 0.995, far));
  const [ux, uy] = [dx / far, dy / far];
  const along = (d * d + upper * upper - lower * lower) / (2 * d);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  return { knee: [hip[0] + ux * along - uy * out, hip[1] + uy * along + ux * out], foot: [hip[0] + ux * d, hip[1] + uy * d] };
}
