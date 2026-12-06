import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { newSkillState, recordAnswer, type SkillState } from '../src/engine/mastery';
import { planPlay, PLAY_ITEMS, NEW_PER_SESSION, newSkillsIn, canStartJob } from '../src/engine/scheduler';
import { YEAR3 } from '../src/curricula/england-2014/year3';
import { SKILLS } from '../src/skills';

const NOW = Date.UTC(2026, 11, 6, 9);
const ch1 = YEAR3.chapters[0]!;
const secure = (id: string): SkillState => {
  const sk = SKILLS[id]!;
  return Array.from({ length: 14 }).reduce<SkillState>((s) => recordAnswer(s, sk, true, NOW - 3 * 86400000, { fixedPath: false, review: false }), newSkillState());
};

describe('scheduler', () => {
  it('plays only the job\'s skills when nothing is secure yet', () => {
    const plan = planPlay({ job: ch1.jobs[0]!, skills: {}, now: NOW, rng: createRng(1), finale: false });
    expect(plan.length).toBe(PLAY_ITEMS);
    expect(plan.every((p) => !p.review && ch1.jobs[0]!.skills.includes(p.skill))).toBe(true);
  });

  it('mixes in 20-30% review, only from secure skills', () => {
    const skills = { 'count.steps': secure('count.steps'), 'place-value.build': secure('place-value.build'), 'compare.order': newSkillState() };
    for (let seed = 1; seed < 50; seed++) {
      const plan = planPlay({ job: ch1.jobs[2]!, skills, now: NOW, rng: createRng(seed), finale: false });
      const reviews = plan.filter((p) => p.review);
      expect(reviews.length / plan.length).toBeGreaterThanOrEqual(0.2);
      expect(reviews.length / plan.length).toBeLessThanOrEqual(0.3);
      for (const r of reviews) expect(['count.steps', 'place-value.build']).toContain(r.skill);
      expect(plan[0]!.review).toBe(false);
    }
  });

  it('puts due reviews first in the review pool', () => {
    const due = { ...secure('count.steps'), due: NOW - 1 };
    const notDue = { ...secure('place-value.build'), due: NOW + 5 * 86400000 };
    const plan = planPlay({ job: ch1.jobs[2]!, skills: { 'count.steps': due, 'place-value.build': notDue }, now: NOW, rng: createRng(9), finale: false });
    expect(plan.filter((p) => p.review)[0]!.skill).toBe('count.steps');
  });

  it('a finale mixes every skill of the chapter', () => {
    const plan = planPlay({ job: ch1.finale, skills: {}, now: NOW, rng: createRng(4), finale: true });
    expect(new Set(plan.map((p) => p.skill)).size).toBeGreaterThanOrEqual(5);
  });

  it('limits new skills per session to 2-4', () => {
    expect(NEW_PER_SESSION).toBeGreaterThanOrEqual(2);
    expect(NEW_PER_SESSION).toBeLessThanOrEqual(4);
    const job = ch1.jobs[1]!;
    expect(newSkillsIn(job, {})).toEqual([...job.skills]);
    expect(canStartJob(job, {}, [])).toBe(true);
    expect(canStartJob(job, {}, ['a', 'b', 'c', 'd'])).toBe(false);
    const known = Object.fromEntries(job.skills.map((s) => [s, secure(s)]));
    expect(canStartJob(job, known, ['a', 'b', 'c', 'd'])).toBe(true);
  });
});
