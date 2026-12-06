import type { Profile } from '../core/save';
import type { ChapterDef, JobDef, ResidentId, YearDef } from '../core/types';
import { isDue } from './spacing';
import { DAY_MS } from './spacing';

/** How many unfinished jobs a Year 3-4 child chooses from (design: 2-3). */
export const OPEN_CHOICES = 3;
/** A break this long brings a bottle with a gift (never announced). */
export const GIFT_AFTER_DAYS = 2;

export type JobState = 'open' | 'done' | 'later';

export interface BoardJob {
  readonly chapter: ChapterDef;
  readonly job: JobDef;
  readonly finale: boolean;
  readonly state: JobState;
}

export interface BoardChapter {
  readonly chapter: ChapterDef;
  readonly open: boolean;
  readonly jobs: readonly BoardJob[];
}

const done = (p: Profile, job: JobDef): boolean => (p.jobs[job.id]?.done ?? 0) > 0;

/** The job board: a chapter opens when the one before has its finale done; 2-3 jobs open at a time. */
export function jobBoard(year: YearDef, p: Profile, allOpen = false): BoardChapter[] {
  return year.chapters.map((chapter, i) => {
    const prev = year.chapters[i - 1];
    const open = allOpen || !prev || done(p, prev.finale);
    let openCount = 0;
    const jobs: BoardJob[] = chapter.jobs.map((job) => {
      if (done(p, job)) return { chapter, job, finale: false, state: 'done' };
      if (open && (allOpen || openCount < OPEN_CHOICES)) {
        openCount++;
        return { chapter, job, finale: false, state: 'open' };
      }
      return { chapter, job, finale: false, state: 'later' };
    });
    const allDone = chapter.jobs.every((j) => done(p, j));
    const finaleState: JobState = done(p, chapter.finale) ? 'done' : open && (allDone || allOpen) ? 'open' : 'later';
    return { chapter, open, jobs: [...jobs, { chapter, job: chapter.finale, finale: true, state: finaleState }] };
  });
}

/** Residents with a question: a secure skill due for review, asked by the resident of its job. */
export function residentAsks(year: YearDef, p: Profile, now: number): { resident: ResidentId; job: JobDef; chapter: ChapterDef }[] {
  const out: { resident: ResidentId; job: JobDef; chapter: ChapterDef }[] = [];
  for (const chapter of year.chapters) {
    for (const job of chapter.jobs) {
      if (job.resident === 'all' || !done(p, job)) continue;
      if (job.skills.some((s) => p.skills[s] && isDue(p.skills[s]!, now)) && !out.some((o) => o.resident === job.resident)) {
        out.push({ resident: job.resident, job, chapter });
      }
    }
  }
  return out;
}

/** A bottle washes up on the first visit after a break of 2 days or more. */
export function giftDue(lastPlayed: number | null, now: number): boolean {
  return lastPlayed !== null && now - lastPlayed >= GIFT_AFTER_DAYS * DAY_MS;
}
