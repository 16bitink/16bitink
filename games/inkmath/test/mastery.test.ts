import { describe, expect, it } from 'vitest';
import { accuracy, coralStage, newSkillState, recordAnswer, WINDOW, type SkillState } from '../src/engine/mastery';
import { REVIEW_DAYS, DAY_MS } from '../src/engine/spacing';

const SKILL = { levels: 5, secureLevel: 3 };
const NOW = Date.UTC(2026, 11, 6, 9);
const adaptive = { fixedPath: false, review: false };

function run(s: SkillState, answers: readonly boolean[], opts = adaptive, now = NOW): SkillState {
  return answers.reduce((acc, ok) => recordAnswer(acc, SKILL, ok, now, opts), s);
}

describe('mastery model', () => {
  it('starts at the bottom with nothing seen', () => {
    const s = newSkillState();
    expect(s.level).toBe(0);
    expect(s.seen).toBe(0);
    expect(coralStage(s)).toBe(0);
  });

  it('moves up quickly at the start (placement by playing)', () => {
    const s = run(newSkillState(), [true, true, true]);
    expect(s.level).toBe(3);
  });

  it('steps up after a run of right answers once warm', () => {
    let s = run(newSkillState(), [true, false, true, false]);
    const before = s.level;
    s = run(s, [true, true, true, true]);
    expect(s.level).toBeGreaterThan(before);
  });

  it('steps down and brings the model back after misses', () => {
    let s = run(newSkillState(), [true, true, true, true, true, true]);
    const high = s.level;
    s = run(s, [false, false, false]);
    expect(s.level).toBeLessThan(high);
  });

  it('stays inside 0..levels-1', () => {
    expect(run(newSkillState(), Array(40).fill(true)).level).toBe(SKILL.levels - 1);
    expect(run(newSkillState(), Array(40).fill(false)).level).toBe(0);
  });

  it('keeps only the last ~10 answers', () => {
    const s = run(newSkillState(), Array(25).fill(true));
    expect(s.recent.length).toBe(WINDOW);
    expect(accuracy(s)).toBe(1);
  });

  it('becomes secure only with enough right answers at a secure level', () => {
    expect(coralStage(run(newSkillState(), [true, true, true]))).toBeLessThan(2);
    const s = run(newSkillState(), Array(12).fill(true));
    expect(coralStage(s)).toBe(2);
    expect(s.due).toBe(NOW + REVIEW_DAYS[0]! * DAY_MS);
  });

  it('never shows mastery going down', () => {
    let s = run(newSkillState(), Array(12).fill(true));
    expect(coralStage(s)).toBe(2);
    s = run(s, Array(10).fill(false));
    expect(coralStage(s)).toBe(2);
  });

  it('turns gold after spaced reviews', () => {
    let s = run(newSkillState(), Array(12).fill(true));
    for (let i = 0; i < 3; i++) s = recordAnswer(s, SKILL, true, s.due!, { fixedPath: false, review: true });
    expect(coralStage(s)).toBe(3);
  });

  it('fixed path: steps up every 4 items in order, whatever the answers', () => {
    const fixed = { fixedPath: true, review: false };
    const s = run(newSkillState(), [false, false, false, false], fixed);
    expect(s.level).toBe(1);
    expect(run(s, [true, true, true], fixed).level).toBe(1);
  });
});
