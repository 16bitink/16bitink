import { describe, expect, it } from 'vitest';
import { roomBeside, roomSteps, WIDER } from '../src/city/widenRoom';

const row = (from: number, to: number, gy: number) => Array.from({ length: to - from + 1 }, (_, i) => ({ gx: from + i, gy }));

describe('room to widen a road later', () => {
  it('offers the next wider kind only', () => {
    expect(WIDER.street).toBe('avenue');
    expect(WIDER.avenue).toBe('boulevard');
    expect(WIDER.boulevard).toBeUndefined();
  });

  it('moves the edge out at least one step each side, more for a bigger jump', () => {
    expect(roomSteps('street', 'avenue')).toBeGreaterThanOrEqual(1);
    expect(roomSteps('street', 'boulevard')).toBeGreaterThanOrEqual(roomSteps('street', 'avenue'));
  });

  it('keeps the vertices on both sides of a straight street, never its own', () => {
    const path = row(2, 6, 5);
    const cells = roomBeside(path, 1);
    expect(cells).toHaveLength(10);
    expect(cells.every((c) => c.gy === 4 || c.gy === 6)).toBe(true);
    expect(cells.some((c) => path.some((p) => p.gx === c.gx && p.gy === c.gy))).toBe(false);
  });

  it('runs square to a north-south street too', () => {
    const path = [3, 4, 5].map((gy) => ({ gx: 7, gy }));
    expect(roomBeside(path, 2).every((c) => c.gx === 5 || c.gx === 6 || c.gx === 8 || c.gx === 9)).toBe(true);
  });
});
