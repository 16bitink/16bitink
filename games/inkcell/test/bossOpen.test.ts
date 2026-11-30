import { describe, expect, it } from 'vitest';
import { openHint, openSpot } from '../src/scenes/bossOpen';
import type { BossView } from '../src/sim/types';

const base = { x: 1, y: 2, angle: 0, r: 10, hp: 3, maxHp: 3 };
const spot = { x: 5, y: 6, r: 4 };

describe('boss open spot', () => {
  it('rings the weak spot only while it is set', () => {
    expect(openSpot({ ...base, kind: 'whirly', pose: 'tired', weak: spot })).toEqual(spot);
    expect(openSpot({ ...base, kind: 'whirly', pose: 'idle', weak: null })).toBeNull();
    expect(openSpot({ ...base, kind: 'hydra', pose: 'curled', weak: spot, focus: 'below' })).toBeNull();
  });
  it('Mossy opens while slurping, on its body', () => {
    expect(openSpot({ ...base, kind: 'mossy', pose: 'slurping' })).toEqual({ x: 1, y: 2, r: 10 });
    expect(openSpot({ ...base, kind: 'mossy', pose: 'walking' })).toBeNull();
  });
  it('hints', () => {
    const z: BossView = { ...base, kind: 'zoe', pose: 'dizzy', weak: spot };
    expect(openHint(z)).toBe('Bite the green spot!');
    expect(openHint({ ...base, kind: 'mossy', pose: 'slurping' })).toBe('Shock it now!');
    expect(openHint(null)).toBeNull();
  });
});
