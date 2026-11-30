import { CHAPTER_NAMES, LEVELS_PER_CHAPTER, type LevelEntry, type LevelMeta } from './levels';
import type { ChapterChip } from '../ui/screens';

/** Pure chapter-map logic: which levels a chapter shows and how its chips behave. */
export const MAX_CHAPTER = CHAPTER_NAMES.length;

/** A level not built yet: a locked tile on the map. */
const soonMeta = (n: number, chapter: number): LevelMeta => ({ id: `soon-${n}`, n, chapter, name: 'Coming soon', intro: '', goal: '' });

/** The ten levels of `chapter` (numbers running on: chapter 2 starts at 11); unbuilt ones are placeholders. */
export function chapterEntries(all: readonly LevelEntry[], chapter: number): readonly LevelMeta[] {
  const first = (chapter - 1) * LEVELS_PER_CHAPTER + 1;
  return Array.from({ length: LEVELS_PER_CHAPTER }, (_, i) => all.find((l) => l.meta.n === first + i && l.def != null)?.meta ?? soonMeta(first + i, chapter));
}

/** Whether `chapter` has at least one playable level installed. */
export const chapterBuilt = (all: readonly LevelEntry[], chapter: number): boolean => chapterEntries(all, chapter).some((m) => !m.id.startsWith('soon-'));

/**
 * One chip per chapter. Owners go to any chapter that has levels (the rest are coming soon);
 * others see chapter 1 and the offer (or coming soon when the platform cannot sell).
 */
export function chapterChips(all: readonly LevelEntry[], current: number, owned: boolean, canBuy: boolean): readonly ChapterChip[] {
  return CHAPTER_NAMES.map((_, i): ChapterChip => {
    const ch = i + 1;
    if (ch === current) return 'here';
    if (ch === 1) return 'open';
    if (!owned) return canBuy ? 'offer' : 'soon';
    return chapterBuilt(all, ch) ? 'open' : 'soon';
  });
}

/** The chapter to open the map on: the first one with a built level not cleared yet (else the last built). */
export function firstOpenChapter(all: readonly LevelEntry[], isCleared: (n: number) => boolean): number {
  const next = [...all].filter((l) => l.def != null).sort((a, b) => a.meta.n - b.meta.n).find((l) => !isCleared(l.meta.n));
  if (next) return next.meta.chapter;
  return Math.max(1, ...all.filter((l) => l.def != null).map((l) => l.meta.chapter));
}
