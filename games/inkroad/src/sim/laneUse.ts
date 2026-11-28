/**
 * Which lanes of an approach drivers use for each turn: one rule for the sim (nodeBuild's laneRules) and the
 * painted lane arrows (render/ground/markings.ts), so the arrows on the road say what drivers actually do.
 * Lane 0 is the leftmost lane (by the centre line), right-hand traffic.
 */
export type TurnKind = 'left' | 'straight' | 'right';

/** Radians of heading change past which a turn is a left or a right, not straight on. */
export const TURN_SIDE = 0.5;

/** A heading change (+ = right) as a turn. */
export const kindOf = (turn: number): TurnKind => (turn < -TURN_SIDE ? 'left' : turn > TURN_SIDE ? 'right' : 'straight');

/** The lanes [lo, hi] a turn uses on an approach of `lanes` car lanes, given which turns the junction offers. */
export function laneRange(kind: TurnKind, lanes: number, offered: ReadonlySet<TurnKind>): readonly [number, number] {
  if (lanes <= 1 || offered.size <= 1) return [0, Math.max(0, lanes - 1)];
  const straight = offered.has('straight'), anyLeft = offered.has('left'), anyRight = offered.has('right');
  if (kind === 'left') return [0, straight ? Math.max(0, Math.ceil(lanes / 3) - 1) : anyRight ? Math.ceil(lanes / 2) - 1 : lanes - 1];
  if (kind === 'right') return [straight ? lanes - 1 : anyLeft ? Math.floor(lanes / 2) : 0, lanes - 1];
  return [anyLeft && lanes > 2 ? 1 : 0, lanes - 1];
}

/** Per lane (0 = leftmost), the turns it carries. */
export function laneUse(lanes: number, offered: ReadonlySet<TurnKind>): ReadonlySet<TurnKind>[] {
  const out = Array.from({ length: lanes }, () => new Set<TurnKind>());
  for (const kind of offered) {
    const [lo, hi] = laneRange(kind, lanes, offered);
    for (let i = lo; i <= hi; i++) out[i]!.add(kind);
  }
  return out;
}
