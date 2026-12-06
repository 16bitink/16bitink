import type { Profile } from '../core/save';
import type { JobRun } from './jobRun';

/**
 * A finished job changes the child's world: skills saved, the job counted, the
 * reward built the first time (and some shells on replays). Nothing is ever taken away.
 */
export function finishJob(profile: Profile, run: JobRun, now: number): Profile {
  const { job } = run;
  const before = profile.jobs[job.id];
  const first = !before || before.done === 0;
  const r = job.reward;
  const shells = (r.materials ?? 0) * (first ? 1 : 0.5);
  const add = <T>(list: readonly T[], x: T | undefined): T[] => (x === undefined || list.includes(x) ? [...list] : [...list, x]);
  return {
    ...profile,
    updated: now,
    lastPlayed: now,
    skills: { ...profile.skills, ...run.skills },
    jobs: { ...profile.jobs, [job.id]: { done: (before?.done ?? 0) + 1, watched: true } },
    town: {
      ...profile.town,
      shells: profile.town.shells + Math.ceil(shells),
      built: first ? add(profile.town.built, r.build) : [...profile.town.built],
      freeBuilds: profile.town.freeBuilds + (first && r.freeBuild ? 1 : 0),
    },
    residents: first ? add(profile.residents, r.resident) : [...profile.residents],
    tools: first ? add(profile.tools, r.tool) : [...profile.tools],
  };
}
