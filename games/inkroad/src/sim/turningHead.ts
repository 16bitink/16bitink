/**
 * Turning heads: a street's dead end is built as a cul-de-sac's turning circle (the owner, November 29: "a dead end is
 * a real place"), so a driver loops round it forwards (src/sim/turnRound.ts headLoop) instead of a three-point turn
 * that holds both lanes at walking pace. The sim's turn, the drawn paving (src/render/ground/roadShape.ts) and the
 * blocks kept off it share this circle. Pure.
 */
import type { Junction, Pt, Road } from './types';

/** Px of the circle: room for a lorry's body round the R_MIN loop (about 17 m across, a real turning head's size). */
export const HEAD_R = 30;
/** Px past the road's end its centre lies: the loop's own centre for a street's lanes (lane ends 13 px short of the end). */
export const HEAD_AHEAD = 14;

/** Is this road end a turning head: a street's dead end (one road, no map gate, no ramp)? */
export const isHead = (j: Pick<Junction, 'arms' | 'gate' | 'ramp'>, road: Pick<Road, 'type' | 'flyover'> | undefined): boolean =>
  j.arms.length === 1 && j.gate === undefined && !j.ramp && road?.type === 'street' && !road.flyover;

/** The head's circle at a road's end `end`, the road arriving there heading `a` (radians). */
export const headDisc = (end: Pt, a: number): { readonly x: number; readonly y: number; readonly r: number } =>
  ({ x: end.x + Math.cos(a) * HEAD_AHEAD, y: end.y + Math.sin(a) * HEAD_AHEAD, r: HEAD_R });
