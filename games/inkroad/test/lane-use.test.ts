/** The lane arrows and the drivers share one rule (src/sim/laneUse.ts): what each lane is for. */
import { describe, expect, it } from 'vitest';
import { laneUse, type TurnKind } from '../src/sim/laneUse';

const use = (lanes: number, ...turns: TurnKind[]): string[] => laneUse(lanes, new Set(turns)).map((s) => [...s].sort().join('+'));

describe('lane use', () => {
  it('two lanes at a crossroads: left and straight, then straight and right', () => {
    expect(use(2, 'left', 'straight', 'right')).toEqual(['left+straight', 'right+straight']);
  });
  it('three lanes: a left lane, a straight lane, a straight and right lane', () => {
    expect(use(3, 'left', 'straight', 'right')).toEqual(['left', 'straight', 'right+straight']);
  });
  it('a T junction from the bar: left lane and right lane', () => {
    expect(use(2, 'left', 'right')).toEqual(['left', 'right']);
  });
  it('one lane carries every turn', () => {
    expect(use(1, 'left', 'straight', 'right')).toEqual(['left+right+straight']);
  });
});
