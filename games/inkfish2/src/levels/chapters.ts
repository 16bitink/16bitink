import type { BiomeName } from '../engine/biomes';
import { CHAPTER_1 } from './chapter1';
import { CHAPTER_2 } from './chapter2';
import { CHAPTER_3 } from './chapter3';
import type { LevelDef } from './types';

/** Every chapter is its own world: its own biome, fish and abilities. */
export interface Chapter {
  readonly number: number;
  readonly name: string;
  readonly biome: BiomeName;
  readonly levels: readonly LevelDef[];
  /** Shown at the end of the map while there is nothing behind it. */
  readonly soon: string;
}

export const CHAPTERS: readonly Chapter[] = [
  { number: 1, name: 'The Glowing Reef', biome: 'reef', levels: CHAPTER_1, soon: 'Chapter 2, coming later' },
  { number: 2, name: 'The Drowned Forest', biome: 'forest', levels: CHAPTER_2, soon: 'Chapter 3, coming later' },
  { number: 3, name: 'The Frozen Sea', biome: 'ice', levels: CHAPTER_3, soon: 'More levels, coming later' },
];
/** All levels in the order they open. Level n is at n - 1. */
export const LEVELS: readonly LevelDef[] = CHAPTERS.flatMap((c) => c.levels);
export const chapterOf = (id: string): Chapter => CHAPTERS.find((c) => c.levels.some((l) => l.id === id)) ?? CHAPTERS[0]!;
