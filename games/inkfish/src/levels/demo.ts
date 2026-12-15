import { generateChapter, growthStages, type ChapterRecipe } from './generate';
import type { Chapter, ChapterInfo } from './types';
import { LEVELS_PER_CHAPTER, ZONE_INFO } from './zones';

/** Growth points to finish level 1 (the generator would give 55). */
const FIRST_GOAL = 36;

/** Chapter 1, the free one. Bundled with the client; every other recipe lives on the server. */
const TIDE_POOL: ChapterRecipe = {
  levels: [
    { id: 'first-doodle', name: 'First Doodle' },
    { id: 'margin-notes', name: 'Margin Notes' },
    { id: 'crosshatch-current', name: 'Crosshatch Current' },
    { id: 'blotted-reef', name: 'Blotted Reef' },
    { id: 'school-rush', name: 'School Rush' },
    { id: 'smudge-shallows', name: 'Smudge Shallows' },
    { id: 'rockpool-rumble', name: 'Rockpool Rumble' },
    { id: 'low-tide', name: 'Low Tide' },
    { id: 'nib-narrows', name: 'Nib Narrows' },
    { id: 'the-inkwell', name: 'The Inkwell' },
  ],
  // Debuts: a new species every level or two, so the pool keeps surprising you.
  spawns: [
    { species: 'minnow', weight: 5, size: [8, 14] },
    { species: 'perch', weight: 3, size: [20, 34] },
    { species: 'blenny', weight: 2.5, size: [14, 22], debut: 1 },
    { species: 'puffer', weight: 1.5, size: [26, 40], debut: 2 },
    { species: 'sculpin', weight: 1.5, size: [30, 44], debut: 4 },
    { species: 'pike', weight: 1.5, size: [44, 58], debut: 6 },
  ],
  boss: 'bass',
  // For REFERENCE_SEA: 29-38 in this chapter's lower water, as dense as it always was.
  maxFish: [33, 43],
  jellyfish: [0, 5],
  hookEverySec: [20, 12],
  goal: [55, 110],
  finalSize: [40, 52],
  overrides: {
    // A short first level (~1 min, not ~1.5): 7 of 27 new players closed the tab mid-level 1 in Dec 2026, none lost.
    0: { hazards: { jellyfish: 0, hookEverySec: 0 }, ...growthStages(FIRST_GOAL, 40, 3), parTime: Math.round(FIRST_GOAL * 1.25 + 15) },
    1: { hazards: { jellyfish: 2, hookEverySec: 0 } },
  },
};

const tidePoolInfo = ZONE_INFO[0]!;
export const DEMO_CHAPTER: Chapter = generateChapter(tidePoolInfo, TIDE_POOL);

/** Paid chapters, drawn as pencil drafts on the map until owned. */
export const LOCKED_CHAPTER_TEASERS: readonly (ChapterInfo & { readonly levelCount: number })[] = ZONE_INFO
  .filter((z) => z.id !== tidePoolInfo.id)
  .map((z) => ({ ...z, levelCount: LEVELS_PER_CHAPTER }));
