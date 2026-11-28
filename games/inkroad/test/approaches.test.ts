import { describe, expect, it } from 'vitest';
import { approachesOf, badgeScale } from '../src/render/overlay/approaches';
import { arrowsOf, shownOf } from '../src/render/overlay/arrows';
import type { Movement } from '../src/sim/types';

// A crossroads seen from road 1 (west arm) and road 2 (north arm): three turns each.
const m = (p: Partial<Movement>): Movement => ({ node: 1, fromRoad: 1, toRoad: 2, cars: 10, wait: 2, share: 0.05, arrow: [{ x: 0, y: 0 }, { x: 60, y: 0 }], flyover: false, ...p });
const MOVES: Movement[] = [
  m({ fromRoad: 1, toRoad: 2, cars: 30, wait: 30, share: 0.5 }),
  m({ fromRoad: 1, toRoad: 3, cars: 10, wait: 10, share: 0.1 }),
  m({ fromRoad: 1, toRoad: 4, cars: 5, wait: 40, share: 0.1, flyover: true }),
  m({ fromRoad: 2, toRoad: 3, cars: 20, wait: 4, share: 0.1, arrow: [{ x: 50, y: 0 }, { x: 50, y: 50 }] }),
  m({ fromRoad: 2, toRoad: 2, cars: 9, wait: 99, share: 0.1 }), // a U-turn: not an arm's business
];

describe('approach badges', () => {
  it('sums cars and means the wait per arm, flyover cars never waiting', () => {
    const out = approachesOf(MOVES);
    expect(out.map((a) => a.road)).toEqual([1, 2]);
    expect(out[0]!.cars).toBe(45);
    expect(out[0]!.wait).toBeCloseTo((30 * 30 + 10 * 10) / 40, 5);
    expect(out[1]!.cars).toBe(20);
    expect(out[1]!.wait).toBe(4);
  });
  it('colours by wait and points away from the junction', () => {
    const [a, b] = approachesOf(MOVES);
    expect(a!.heat).toBeGreaterThan(0.9);
    expect(b!.heat).toBeLessThan(0.2);
    expect(a!.out.x).toBeCloseTo(-1, 5); // the arrow runs west to east, so the arm lies to the west
  });
  it('has no badges for a junction without movements, and badges grow lightly', () => {
    expect(approachesOf([])).toEqual([]);
    expect(badgeScale(100, 100) / badgeScale(0, 100)).toBeLessThan(1.4);
  });
});

describe('which arrows a junction shows', () => {
  const all = arrowsOf(MOVES);
  it('draws at most one arrow by default: the worst turn', () => {
    const s = shownOf(all, null, null);
    expect(s.arrows).toHaveLength(1);
    expect(s.worst?.m.share).toBe(0.5);
  });
  it('draws none when nothing is bad', () => {
    expect(shownOf(arrowsOf(MOVES.map((x) => ({ ...x, wait: 0.2 }))), null, null).arrows).toHaveLength(0);
  });
  it('draws only the open arm, thin, flyover included, and no worst', () => {
    const s = shownOf(all, 1, null);
    expect(s.arrows.map((a) => a.m.toRoad).sort()).toEqual([2, 3, 4]);
    expect(s.worst).toBeNull();
    expect(new Set(s.arrows.map((a) => a.width)).size).toBe(1);
  });
  it('adds a picked turn the view would not show', () => {
    const picked = MOVES[3]!;
    expect(shownOf(all, null, picked).arrows).toHaveLength(2);
  });
});
