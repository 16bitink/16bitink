/**
 * Turning heads: a street's dead end is built as a cul-de-sac's turning circle (the owner, November 29: "a dead end is
 * a real place"), so a driver loops round it forwards (src/sim/turnRound.ts headLoop) instead of a three-point turn
 * that holds both lanes at walking pace. The sim's turn, the drawn paving (src/render/ground/roadShape.ts) and the
 * blocks kept off it share this circle. Pure.
 */
import type { Id, Junction, Pt, Road } from './types';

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

/** The heading a road arrives at its end `node` with (radians). */
export function intoEnd(r: Pick<Road, 'line' | 'b'>, node: number): number {
  const l = r.line, n = l.length - 1;
  const [a, b] = r.b === node ? [l[n - 1]!, l[n]!] : [l[1]!, l[0]!];
  return Math.atan2(b.y - a.y, b.x - a.x);
}

/** Every turning head's circle on a network: paving the cars loop round (blocks stay off it, checks count it as road). */
export function headDiscs(net: { readonly junctions: readonly Junction[]; readonly roads: readonly Road[] }): { readonly x: number; readonly y: number; readonly r: number }[] {
  return net.junctions.flatMap((j) => {
    const r = net.roads.find((x) => x.id === j.arms[0]);
    return r && isHead(j, r) && r.line.length >= 2 ? [headDisc(j, intoEnd(r, j.id))] : [];
  });
}

/**
 * Px back along a road from a turning head's end that no driveway, kerb stop or stand comes within (the owner,
 * November 29: cars standing in the port street's head blocked its lorries for hours): the circle's reach back past
 * the end, half the longest body (a bus) and a little room. A car that reaches the head only turns round and goes.
 */
export const HEAD_CLEAR = HEAD_R - HEAD_AHEAD + 14 + 6;

/** Is the road's end at node `node` a turning head on this network? */
export function endIsHead(net: { readonly junctions: readonly Junction[] }, r: Pick<Road, 'type' | 'flyover'>, node: Id): boolean {
  const j = net.junctions.find((x) => x.id === node);
  return !!j && isHead(j, r);
}

/** Px a stop or driveway keeps from each end of a road: `clear` at a junction, HEAD_CLEAR (at least) at a turning head. */
export function endClears(net: { readonly junctions: readonly Junction[] }, r: Pick<Road, 'type' | 'flyover' | 'a' | 'b'>, clear: number): readonly [number, number] {
  return [endIsHead(net, r, r.a) ? Math.max(clear, HEAD_CLEAR) : clear, endIsHead(net, r, r.b) ? Math.max(clear, HEAD_CLEAR) : clear];
}
