import { describe, expect, it } from 'vitest';
import { ALL_UNLOCKED, stats, validate } from '../src/design';
import { chapterStart } from '../src/sim/presets';

describe('chapter start presets', () => {
  it('every chapter start design is valid and gets faster or better armed', () => {
    for (const n of [2, 3, 4, 5]) {
      const r = validate(chapterStart(n), ALL_UNLOCKED);
      expect(r.ok ? [] : r.errors, `ch${n}`).toEqual([]);
    }
    expect(stats(chapterStart(2)).topSpeed).toBeGreaterThan(stats(chapterStart(1)).topSpeed);
    expect(stats(chapterStart(3)).buttons).toContain('dash');
    expect(stats(chapterStart(4)).buttons).toContain('shock');
  });
});
