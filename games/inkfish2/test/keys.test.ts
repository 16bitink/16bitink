import { describe, expect, it } from 'vitest';
import { steers, trackKeys, trackMouse } from '../src/logic/keys';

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

describe('the mouse beside the keyboard', () => {
  it('does not steer when it is seen first, twitches or drifts', () => {
    const m = trackMouse();
    expect(m.moved(900, 300, 0)).toBe(false);
    expect(m.moved(901, 300, 10)).toBe(false);
    for (let i = 0; i < 100; i++) expect(m.moved(901 + i * 2, 300, 100 + i * 40)).toBe(false);
  });
  it('steers when it is moved on purpose, counted from the last key', () => {
    const m = trackMouse();
    m.moved(100, 100, 0);
    m.rest();
    expect(m.moved(400, 100, 20)).toBe(false);
    expect(m.moved(420, 100, 40)).toBe(false);
    expect(m.moved(450, 100, 60)).toBe(true);
  });
});
