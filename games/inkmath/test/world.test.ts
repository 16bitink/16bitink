import { describe, expect, it } from 'vitest';
import { newProfile } from '../src/core/save';
import { YEAR3 } from '../src/curricula/england-2014/year3';
import { newSkillState } from '../src/engine/mastery';
import { DAY_MS } from '../src/engine/spacing';
import { giftDue, jobBoard, residentAsks, OPEN_CHOICES } from '../src/engine/world';

const NOW = Date.UTC(2026, 11, 6, 9);
const fresh = newProfile({ id: 'p', nickname: '', animal: 'pearl', year: 3, now: NOW });

describe('job board', () => {
  it('opens 2-3 jobs of chapter 1 and keeps chapter 2 for later', () => {
    const [ch1, ch2] = jobBoard(YEAR3, fresh);
    expect(ch1!.jobs.filter((j) => j.state === 'open').length).toBe(OPEN_CHOICES);
    expect(ch1!.jobs.at(-1)!.state).toBe('later');
    expect(ch2!.open).toBe(false);
  });

  it('opens the finale when every job is done, and chapter 2 after it', () => {
    const jobs = Object.fromEntries(YEAR3.chapters[0]!.jobs.map((j) => [j.id, { done: 1, watched: true }]));
    const ch1 = jobBoard(YEAR3, { ...fresh, jobs })[0]!;
    expect(ch1.jobs.at(-1)!.state).toBe('open');
    const after = jobBoard(YEAR3, { ...fresh, jobs: { ...jobs, 'opening-day': { done: 1, watched: true } } });
    expect(after[1]!.open).toBe(true);
  });
});

describe('surprises and reviews', () => {
  it('a bottle comes after a break of 2 days, not before, not on day one', () => {
    expect(giftDue(null, NOW)).toBe(false);
    expect(giftDue(NOW - DAY_MS, NOW)).toBe(false);
    expect(giftDue(NOW - 2 * DAY_MS, NOW)).toBe(true);
  });

  it('a resident asks when a skill from their job is due', () => {
    const p = { ...fresh, jobs: { 'pearl-count': { done: 1, watched: true } }, skills: { 'count.steps': { ...newSkillState(), stage: 2 as const, due: NOW - 1 } } };
    expect(residentAsks(YEAR3, p, NOW).map((a) => a.resident)).toEqual(['pearl']);
    expect(residentAsks(YEAR3, fresh, NOW)).toEqual([]);
  });
});
