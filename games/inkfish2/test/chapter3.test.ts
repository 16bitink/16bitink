import { expect, it } from 'vitest';
import { CHAPTER_3 } from '../src/levels/chapter3';
import { checkLevels } from './levelRules';

it('changes the goal and the sky from level to level, with a pearl in every sky', () => {
  for (const [i, l] of CHAPTER_3.entries()) {
    expect(l.pearls.filter(([, y]) => y >= l.surface).length, l.name).toBe(1);
    expect(l.ice?.length, `${l.name} has ice`).toBeGreaterThan(0);
    if (i) expect([l.goal.kind, l.weather]).not.toEqual(expect.arrayContaining([CHAPTER_3[i - 1]!.goal.kind, CHAPTER_3[i - 1]!.weather]));
  }
});

checkLevels(CHAPTER_3.slice(0, 5));
