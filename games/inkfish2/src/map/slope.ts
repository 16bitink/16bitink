/** The way through the level map. */
import type { Point } from '../levels/types';

/** Height of the way at a place along it. Before its first point and past its last one it stays level. */
export function slopeAt(way: readonly Point[], x: number): number {
  const next = way.findIndex(([at]) => at >= x);
  if (next < 0) return way.at(-1)![1];
  if (next === 0) return way[0]![1];
  const [a, b] = [way[next - 1]!, way[next]!];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
