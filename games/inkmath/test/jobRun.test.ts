import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { newProfile } from '../src/core/save';
import { rightGiven, wrongGiven } from '../src/engine/answer';
import { startRun, answer, watched, TRY_ITEMS, type JobRun } from '../src/engine/jobRun';
import { PLAY_ITEMS } from '../src/engine/scheduler';
import { finishJob } from '../src/engine/progress';
import { YEAR3 } from '../src/curricula/england-2014/year3';

const NOW = Date.UTC(2026, 11, 6, 9);
const ch1 = YEAR3.chapters[0]!;

function playThrough(run: JobRun, right: (i: number) => boolean): { run: JobRun; count: number } {
  let r = run;
  let i = 0;
  while (r.phase !== 'done' && i < 100) {
    const item = r.item!;
    const given = right(i) ? rightGiven(item.answer) : wrongGiven(item.answer, createRng(i));
    r = answer(r, given, NOW).run;
    i++;
  }
  return { run: r, count: i };
}

describe('job runner', () => {
  it('runs watch, try, play, done the first time', () => {
    const profile = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    let run = startRun({ job: ch1.jobs[0]!, chapter: ch1, profile, now: NOW, seed: 5 });
    expect(run.phase).toBe('watch');
    expect(run.item).not.toBeNull();
    run = watched(run);
    expect(run.phase).toBe('try');
    for (let i = 0; i < TRY_ITEMS; i++) {
      expect(run.item!.model.show).toBe(true);
      run = answer(run, rightGiven(run.item!.answer), NOW).run;
    }
    expect(run.phase).toBe('play');
    const { run: end, count } = playThrough(run, () => true);
    expect(end.phase).toBe('done');
    expect(count).toBe(PLAY_ITEMS);
  });

  it('skips watch and try once the job was done', () => {
    const base = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    const profile = { ...base, jobs: { [ch1.jobs[0]!.id]: { done: 1, watched: true } } };
    expect(startRun({ job: ch1.jobs[0]!, chapter: ch1, profile, now: NOW, seed: 5 }).phase).toBe('play');
  });

  it('a miss shows the model, the right answer and a strategy, and costs nothing', () => {
    const profile = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    let run = watched(startRun({ job: ch1.jobs[1]!, chapter: ch1, profile, now: NOW, seed: 2 }));
    const item = run.item!;
    const res = answer(run, wrongGiven(item.answer, createRng(1)), NOW);
    expect(res.feedback.correct).toBe(false);
    expect(res.feedback.model.show).toBe(true);
    expect(res.feedback.right).toEqual(rightGiven(item.answer));
    expect(res.feedback.explain.key).toBe(item.explain.key);
    run = res.run;
    const end = playThrough(run, (i) => i % 2 === 0).run;
    const after = finishJob(profile, end, NOW);
    expect(after.town.shells).toBeGreaterThan(profile.town.shells);
  });

  it('brings a similar item back after a miss in play', () => {
    const base = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    const profile = { ...base, jobs: { [ch1.jobs[1]!.id]: { done: 1, watched: true } } };
    const run = startRun({ job: ch1.jobs[1]!, chapter: ch1, profile, now: NOW, seed: 3 });
    const skill = run.item!.skill;
    const { run: next } = answer(run, wrongGiven(run.item!.answer, createRng(2)), NOW);
    expect(next.plan.length).toBe(run.plan.length + 1);
    expect(next.plan[next.step + 1]!.skill).toBe(skill);
  });

  it('finishing gives the reward: the building, shells, and the job counted', () => {
    const profile = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    const job = ch1.jobs[0]!;
    const end = playThrough(watched(startRun({ job, chapter: ch1, profile, now: NOW, seed: 8 })), () => true).run;
    const after = finishJob(profile, end, NOW);
    expect(after.jobs[job.id]?.done).toBe(1);
    expect(after.town.built).toContain(job.reward.build);
    expect(after.skills[job.skills[0]!]?.seen).toBeGreaterThan(0);
  });

  it('the finale moves a resident in and gives the tool', () => {
    const profile = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });
    const end = playThrough(watched(startRun({ job: ch1.finale, chapter: ch1, profile, now: NOW, seed: 8 })), () => true).run;
    const after = finishJob(profile, end, NOW);
    expect(after.residents).toContain(ch1.finale.reward.resident);
    expect(after.tools).toContain(ch1.finale.reward.tool);
  });
});
