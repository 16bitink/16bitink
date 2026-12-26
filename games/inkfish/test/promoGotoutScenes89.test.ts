import { describe, expect, it } from 'vitest';
import { clamp01, hump, ramp, spring } from '../dev/promo/gotout/art/brushes';
import { cuts as cuts8, sounds as sounds8 } from '../dev/promo/gotout/scenes/s08';
import { cuts as cuts9, sounds as sounds9 } from '../dev/promo/gotout/scenes/s09';
import { sceneClock, spanOf } from '../dev/promo/gotout/timeline';

const clock = (id: number) => sceneClock(id, spanOf(id).from);

describe('gotout scenes 8 and 9', () => {
  it('eases stay on their ends', () => {
    expect(clamp01(3)).toBe(1);
    expect([ramp(0, 1, 2), ramp(1.5, 1, 2), ramp(3, 1, 2)]).toEqual([0, 0.5, 1]);
    expect([spring(0, 0), spring(9, 0)]).toEqual([0, 1]);
    expect([hump(0, 0, 1), hump(1, 0, 1)]).toEqual([0, 0]);
  });

  it('cut in order, each shot long enough to read', () => {
    for (const [id, cut] of [[8, cuts8(clock(8))], [9, cuts9(clock(9))]] as const) {
      const at = Object.values(cut);
      at.forEach((v, i) => expect(v, `scene ${id} cut ${i}`).toBeGreaterThan(at[i - 1] ?? 0));
      expect(at[at.length - 1]).toBeLessThan(clock(id).dur);
    }
  });

  it('keep every sound inside its scene', () => {
    for (const [id, list] of [[8, sounds8(clock(8))], [9, sounds9(clock(9))]] as const) {
      for (const s of list) {
        expect(s.at, `${id} ${s.sfx}`).toBeGreaterThanOrEqual(0);
        expect(s.at, `${id} ${s.sfx}`).toBeLessThan(clock(id).dur);
      }
    }
  });
});
