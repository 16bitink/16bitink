import type { ChapterDef, JobDef, Limits, YearDef } from '../../core/types';

/** Year 3 limits: numbers to 1,000; counting in 4s, 8s, 50s and 100s. */
export const Y3_LIMITS: Limits = { min: 0, max: 1000, countSteps: [4, 8, 50, 100] };

const job = (j: Omit<JobDef, 'title' | 'story' | 'limits'> & { limits?: Limits }): JobDef => ({
  limits: Y3_LIMITS,
  title: `job.${j.id}`,
  story: `job.${j.id}.story`,
  ...j,
});

/** Chapter 1, Reef School: number and place value (y3.npv.*). Each job rebuilds a piece of the school. */
const REEF_SCHOOL: ChapterDef = {
  id: 'reef-school',
  free: true,
  title: 'ch.reef-school',
  jobs: [
    job({ id: 'pearl-count', resident: 'pearl', skills: ['count.steps'], objectives: ['y3.npv.count-4-8-50-100-more-less'], reward: { build: 'bld-school-gate', materials: 10 } }),
    job({ id: 'big-numbers', resident: 'mo', skills: ['place-value.build'], objectives: ['y3.npv.place-value-three-digit', 'y3.npv.represent-estimate'], reward: { build: 'bld-school-floor', materials: 10 } }),
    job({ id: 'ten-more', resident: 'ziggy', skills: ['place-value.more-less'], objectives: ['y3.npv.count-4-8-50-100-more-less', 'y3.npv.solve-problems'], reward: { build: 'bld-school-bell', materials: 10 } }),
    job({ id: 'words-numbers', resident: 'mo', skills: ['number-words.read-write'], objectives: ['y3.npv.read-write-1000'], reward: { build: 'bld-school-sign', materials: 10 } }),
    job({ id: 'line-up', resident: 'bubbles', skills: ['compare.order'], objectives: ['y3.npv.compare-order-1000'], reward: { build: 'bld-desks', materials: 10 } }),
    job({ id: 'good-guess', resident: 'ziggy', skills: ['estimate.number-line'], objectives: ['y3.npv.represent-estimate', 'y3.npv.solve-problems'], reward: { build: 'bld-lamp', materials: 10 } }),
  ],
  finale: job({
    id: 'opening-day',
    resident: 'all',
    skills: ['count.steps', 'place-value.build', 'place-value.more-less', 'number-words.read-write', 'compare.order', 'estimate.number-line'],
    objectives: [
      'y3.npv.count-4-8-50-100-more-less',
      'y3.npv.place-value-three-digit',
      'y3.npv.compare-order-1000',
      'y3.npv.represent-estimate',
      'y3.npv.read-write-1000',
      'y3.npv.solve-problems',
    ],
    reward: { build: 'bld-school', resident: 'shelly', tool: 'pearl-tape', materials: 20 },
  }),
};

/** Chapter 2, The Coral Crane: addition and subtraction (y3.as.*). Each job fixes a piece of the crane. */
const CORAL_CRANE: ChapterDef = {
  id: 'coral-crane',
  free: false, // the paywall comes with the release; the pilot build opens it
  title: 'ch.coral-crane',
  jobs: [
    job({ id: 'add-few', resident: 'shelly', skills: ['add-sub.ones'], objectives: ['y3.as.mental-three-digit-ones'], reward: { build: 'crane-base', materials: 10 } }),
    job({ id: 'tens-jump', resident: 'pearl', skills: ['add-sub.tens-hundreds'], objectives: ['y3.as.mental-three-digit-tens', 'y3.as.mental-three-digit-hundreds'], reward: { build: 'crane-arm', materials: 10 } }),
    job({ id: 'missing-pieces', resident: 'bubbles', skills: ['add-sub.missing'], objectives: ['y3.as.solve-missing-number'], reward: { build: 'crane-hook', materials: 10 } }),
    job({ id: 'column-adding', resident: 'mo', skills: ['column.add'], objectives: ['y3.as.columnar-three-digit'], reward: { build: 'crane-cab', materials: 10 } }),
    job({ id: 'column-taking', resident: 'ziggy', skills: ['column.sub'], objectives: ['y3.as.columnar-three-digit'], reward: { build: 'crane-rope', materials: 10 } }),
    job({ id: 'check-it', resident: 'shelly', skills: ['add-sub.estimate-check'], objectives: ['y3.as.estimate-inverse'], reward: { build: 'crane-lamp', materials: 10 } }),
  ],
  finale: job({
    id: 'lift-off',
    resident: 'all',
    skills: ['add-sub.ones', 'add-sub.tens-hundreds', 'add-sub.missing', 'column.add', 'column.sub', 'add-sub.estimate-check'],
    objectives: [
      'y3.as.mental-three-digit-ones',
      'y3.as.mental-three-digit-tens',
      'y3.as.mental-three-digit-hundreds',
      'y3.as.columnar-three-digit',
      'y3.as.estimate-inverse',
      'y3.as.solve-missing-number',
    ],
    reward: { build: 'crane', resident: 'sandy', tool: 'crane', materials: 20, freeBuild: true },
  }),
};

export const YEAR3: YearDef = {
  year: 3,
  label: 'year.3',
  ageAtStart: 7,
  band: 'r3',
  region: 'coral-reef',
  chapters: [REEF_SCHOOL, CORAL_CRANE],
};

/** Every job of a year with its chapter, finales last in each chapter. */
export function jobsOf(year: YearDef): { chapter: ChapterDef; job: JobDef; finale: boolean }[] {
  return year.chapters.flatMap((chapter) => [...chapter.jobs.map((job) => ({ chapter, job, finale: false })), { chapter, job: chapter.finale, finale: true }]);
}
