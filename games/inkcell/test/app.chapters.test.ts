import { describe, expect, it } from 'vitest';
import { chapterBuilt, chapterChips, chapterEntries, firstOpenChapter } from '../src/app/chapters';
import { chapterOne, installPaidChapters } from '../src/app/levels';
import { INKCELL_PAID_LEVELS } from '../content/paid';

const one = chapterOne();
const paid = installPaidChapters(INKCELL_PAID_LEVELS);
const all = [...one, ...paid];

describe('chapter map', () => {
  it('shows ten levels per chapter with numbers running on', () => {
    expect(chapterEntries(all, 1).map((m) => m.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(chapterEntries(all, 2)[0]!.n).toBe(11);
    expect(chapterEntries(all, 5)[9]!.n).toBe(50);
  });

  it('shows built levels with their names and the rest as coming soon', () => {
    const ch2 = chapterEntries(all, 2);
    expect(ch2[0]!.id.startsWith('soon-')).toBe(false);
    expect(chapterEntries(one, 2).every((m) => m.id.startsWith('soon-') && m.name === 'Coming soon')).toBe(true);
  });

  it('owners open chapters that have levels; chapters without any stay coming soon', () => {
    const chips = chapterChips(all, 1, true, false);
    expect(chips[0]).toBe('here');
    expect(chips[1]).toBe('open');
    expect(chapterBuilt(all, 5) ? chips[4] : chips[4]).toBe(chapterBuilt(all, 5) ? 'open' : 'soon');
    expect(chapterChips(one, 1, true, false).slice(1)).toEqual(['soon', 'soon', 'soon', 'soon']);
  });

  it('non-owners see paid chapters locked with the offer, or coming soon where nothing can be sold', () => {
    expect(chapterChips(one, 1, false, true).slice(1)).toEqual(['offer', 'offer', 'offer', 'offer']);
    expect(chapterChips(one, 1, false, false).slice(1)).toEqual(['soon', 'soon', 'soon', 'soon']);
  });

  it('opens the map on the chapter of the first level not cleared yet', () => {
    expect(firstOpenChapter(all, () => false)).toBe(1);
    expect(firstOpenChapter(all, (n) => n <= 10)).toBe(2);
    expect(firstOpenChapter(one, () => true)).toBe(1);
  });

  it('a bad paid payload installs nothing and never throws', () => {
    expect(installPaidChapters({})).toEqual([]);
    expect(installPaidChapters([{ nonsense: true }])).toEqual([]);
  });
});
