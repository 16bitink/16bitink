import { describe, expect, it } from 'vitest';
import { clearOf } from '../src/map/clear';
import { seaLine } from '../src/map/seaCard';

describe('the chosen level on the map', () => {
  it('stays in the middle where the title leaves it free', () => {
    expect(clearOf({ wide: 1280, high: 720, head: { right: 350, bottom: 330 }, floor: 520 }, 300)).toEqual({ x: 0, y: 0 });
  });
  it('moves under the title on an upright phone', () => {
    const { x, y } = clearOf({ wide: 390, high: 844, head: { right: 360, bottom: 367 }, floor: 640 }, 340);
    expect(x).toBe(0);
    expect(340 + y).toBeGreaterThan(367 + 60);
    expect(340 + y).toBeLessThan(640 - 30);
  });
  it('moves beside it on a phone held sideways', () => {
    const { x, y } = clearOf({ wide: 844, high: 390, head: { right: 535, bottom: 224 }, floor: 277 }, 150);
    expect(y).toBe(0);
    expect(422 + x).toBeGreaterThan(535 + 40);
    expect(422 + x).toBeLessThan(844 - 40);
  });
});
describe('the card of the open sea', () => {
  it('tells how big your fish is, once you have one and may go in', () => {
    expect(seaLine({ locked: false, fish: [10, 12] })).toBe('Your fish: size 10 of 12');
    expect(seaLine({ locked: false })).toBe('One huge map');
    expect(seaLine({ locked: true, fish: [10, 12] })).toBe('One huge map');
  });
});
