import type { Conventions, Curriculum, YearDef } from '../../core/types';
import { YEAR3 } from './year3';

/**
 * The English National Curriculum (2014): years, ages, reading bands, regions and
 * conventions. Only Year 3 has chapters in the pilot; the others are placeholders
 * so the year picker can show them as "coming soon".
 */
export const CONVENTIONS: Conventions = { currency: 'GBP', measures: 'metric', clock: '12h' };

const empty = (year: number, band: YearDef['band'], region: YearDef['region']): YearDef => ({
  year,
  label: `year.${year}`,
  ageAtStart: year + 4,
  band,
  region,
  chapters: [],
});

export const ENGLAND_2014: Curriculum = {
  id: 'england-2014',
  conventions: CONVENTIONS,
  years: [empty(1, 'r1', 'rock-pool'), empty(2, 'r2', 'kelp-forest'), YEAR3, empty(4, 'r3', 'open-sea'), empty(5, 'r4', 'twilight-zone'), empty(6, 'r4', 'the-deep')],
};

export function yearDef(year: number): YearDef | undefined {
  return ENGLAND_2014.years.find((y) => y.year === year);
}

/** Years a child can play now (with chapters). */
export const playableYears = (): number[] => ENGLAND_2014.years.filter((y) => y.chapters.length > 0).map((y) => y.year);
