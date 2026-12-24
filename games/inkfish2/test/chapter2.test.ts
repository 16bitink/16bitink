import { expect, it } from 'vitest';
import { BIOMES } from '../src/engine/biomes';
import { CHAPTER_2 } from '../src/levels/chapter2';
import { CHAPTERS, LEVELS } from '../src/levels/chapters';
import { highestWater } from '../src/levels/flood';
import { POOLS } from '../src/logic/evolve';
import { checkLevels } from './levelRules';

it('numbers all levels in order across the chapters', () => {
  expect(LEVELS.map((l) => l.number)).toEqual(LEVELS.map((_, i) => i + 1));
  expect(new Set(LEVELS.map((l) => l.id)).size).toBe(LEVELS.length);
});

it('gives every chapter its own biome, fish, plants and abilities', () => {
  for (const c of CHAPTERS) for (const l of c.levels) expect(l.biome ?? 'reef', l.name).toBe(c.biome);
  const all = CHAPTERS.map((c) => BIOMES[c.biome]);
  const own = <T,>(list: readonly T[]): void => expect(new Set(list).size).toBe(list.length);
  for (const k of ['backdrop', 'fish', 'player', 'hunter'] as const) own(all.map((b) => b[k]));
  own(all.map((b) => b.prey.shape));
  own(all.map((b) => b.rock.side));
  own(all.flatMap((b) => [...b.plants]));
  own(CHAPTERS.flatMap((c) => [...new Set(c.levels.map((l) => l.weather))]));
  // One more life is the only card two fish share.
  own(all.flatMap((b) => POOLS[b.fish].filter((k) => k !== 'life')));
});

it('changes the goal and the sky from level to level, with a pearl in every sky', () => {
  for (const [i, l] of CHAPTER_2.entries()) {
    expect(l.pearls.filter(([, y]) => y >= highestWater(l)).length, l.name).toBe(1);
    if (i) expect([l.goal.kind, l.weather]).not.toEqual(expect.arrayContaining([CHAPTER_2[i - 1]!.goal.kind, CHAPTER_2[i - 1]!.weather]));
  }
});

// The second half is in chapter2b.test.ts, so both run at once.
checkLevels(CHAPTER_2.slice(0, 5));
