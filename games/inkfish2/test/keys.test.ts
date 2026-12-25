import { describe, expect, it } from 'vitest';
import { steers, trackKeys } from '../src/logic/keys';

describe('keyboard', () => {
  it('swims with arrows and with W A S D, as fast on a slant as straight', () => {
    for (const [right, up] of [['ArrowRight', 'ArrowUp'], ['KeyD', 'KeyW']] as const) {
      const k = trackKeys();
      expect(k.way()).toBeUndefined();
      k.down(right);
      expect(k.way()).toEqual({ x: 1, y: 0 });
      k.down(up);
      expect(Math.hypot(k.way()!.x, k.way()!.y)).toBeCloseTo(1);
      expect(k.way()!.y).toBeGreaterThan(0);
      k.up(right);
      expect(k.way()).toEqual({ x: 0, y: 1 });
    }
  });
  it('stands still between two opposite keys, and forgets all when the window goes away', () => {
    const k = trackKeys();
    k.down('KeyA');
    k.down('ArrowLeft');
    expect(k.way()!.x).toBe(-1);
    k.down('KeyD');
    k.down('ArrowRight');
    expect(k.way()).toEqual({ x: 0, y: 0 });
    k.clear();
    expect(k.way()).toBeUndefined();
  });
  it('leaves other keys alone', () => {
    const k = trackKeys();
    for (const code of ['Space', 'KeyV', 'toString']) {
      expect(steers(code)).toBe(false);
      k.down(code);
    }
    expect(k.way()).toBeUndefined();
  });
});
