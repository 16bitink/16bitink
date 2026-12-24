import { expect, it } from 'vitest';
import { CHAPTER_1 } from '../src/levels/chapter1';
import { checkLevels } from './levelRules';

it('has ten levels with their own ids, and no two neighbours share a goal', () => {
  expect(CHAPTER_1.length).toBe(10);
  expect(new Set(CHAPTER_1.map((l) => l.id)).size).toBe(10);
  for (let i = 1; i < 10; i++) expect(CHAPTER_1[i]!.goal.kind, `level ${i + 1} repeats the goal before it`).not.toBe(CHAPTER_1[i - 1]!.goal.kind);
});

it('lets you jump wherever there is open water, with one pearl in the air to jump for', () => {
  for (const l of CHAPTER_1) {
    const inAir = l.pearls.filter(([, y]) => y >= l.surface).length;
    expect([l.sky !== undefined, inAir], l.name).toEqual(l.roof ? [false, 0] : [true, 1]);
  }
});

it('changes the sky from one open level to the next', () => {
  const skies = CHAPTER_1.filter((l) => l.sky !== undefined).map((l) => l.weather ?? 'sunset');
  for (let i = 1; i < skies.length; i++) expect(skies[i]).not.toBe(skies[i - 1]);
  expect(new Set(skies).size).toBe(4);
});

// The other half is in chapter1b.test.ts, so both run at once.
checkLevels(CHAPTER_1.slice(0, 6));
