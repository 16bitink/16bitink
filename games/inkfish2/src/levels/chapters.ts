import type { BiomeName } from '../engine/biomes';
import { CHAPTER_1 } from './chapter1';
import type { LevelDef } from './types';

/** Every chapter is its own world: its own biome, fish and abilities. */
export interface Chapter {
  readonly number: number;
  readonly name: string;
  readonly biome: BiomeName;
  /** Empty until the site has sent them, which it only does for owners. */
  readonly levels: readonly LevelDef[];
}

/** How many levels a chapter has, also when they are not here. */
export const LONG = 10;
const FREE: readonly Chapter[] = [
  { number: 1, name: 'The Glowing Reef', biome: 'reef', levels: CHAPTER_1 },
  { number: 2, name: 'The Drowned Forest', biome: 'forest', levels: [] },
  { number: 3, name: 'The Frozen Sea', biome: 'ice', levels: [] },
  { number: 4, name: 'The Sunken City', biome: 'city', levels: [] },
];
export let CHAPTERS: readonly Chapter[] = FREE;
/** All levels that are here, in the order they open. Level n is at n - 1. */
export let LEVELS: readonly LevelDef[] = CHAPTER_1;

/** Puts the paid levels into their chapters. Without any, only the free chapter is left. */
export function installPaid(levels: readonly LevelDef[]): void {
  CHAPTERS = FREE.map((c) => (c.number === 1 ? c : { ...c, levels: levels.filter((l) => Math.ceil(l.number / LONG) === c.number) }));
  LEVELS = CHAPTERS.flatMap((c) => c.levels);
}
export const chapterOf = (id: string): Chapter => CHAPTERS.find((c) => c.levels.some((l) => l.id === id)) ?? CHAPTERS[0]!;
