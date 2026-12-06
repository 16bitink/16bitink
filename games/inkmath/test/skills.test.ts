import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import type { Item, Limits, SkillContext } from '../src/core/types';
import { isRight, rightGiven, wrongGiven } from '../src/engine/answer';
import { SKILLS } from '../src/skills';
import { ENGLAND_2014 } from '../src/curricula/england-2014/curriculum';

const ctxOf = (limits: Limits): SkillContext => ({ limits, conventions: ENGLAND_2014.conventions, locale: 'en-GB' });
const Y3: Limits = { min: 0, max: 1000, countSteps: [4, 8, 50, 100] };
const SEEDS = 300;

function every(fn: (item: Item, seed: number) => void, limits: Limits = Y3): void {
  for (const skill of Object.values(SKILLS)) {
    for (let level = 0; level < skill.levels; level++) {
      for (let seed = 1; seed <= SEEDS; seed++) fn(skill.generate(level, createRng(seed * 7919 + level), ctxOf(limits)), seed);
    }
  }
}

describe('skill generators', () => {
  it('has the chapter 1-2 skills', () => {
    expect(Object.keys(SKILLS).length).toBeGreaterThanOrEqual(12);
  });

  it('labels each item with its skill, level and a play the skill lists', () => {
    for (const skill of Object.values(SKILLS)) {
      for (let level = 0; level < skill.levels; level++) {
        const item = skill.generate(level, createRng(level + 1), ctxOf(Y3));
        expect(item.skill).toBe(skill.id);
        expect(item.level).toBe(level);
        expect(skill.plays).toContain(item.play);
      }
    }
  });

  it('never leaves the job limits (0..1000)', () => {
    every((item) => {
      for (const n of item.numbers) {
        expect(Number.isInteger(n), `${item.skill} L${item.level} ${n}`).toBe(true);
        expect(n, `${item.skill} L${item.level}`).toBeGreaterThanOrEqual(Y3.min);
        expect(n, `${item.skill} L${item.level}`).toBeLessThanOrEqual(Y3.max);
      }
      expect(item.numbers.length).toBeGreaterThan(0);
    });
  });

  it('accepts its own right answer and rejects a wrong one', () => {
    every((item, seed) => {
      expect(isRight(item.answer, rightGiven(item.answer)), `${item.skill} L${item.level}`).toBe(true);
      expect(isRight(item.answer, wrongGiven(item.answer, createRng(seed))), `${item.skill} L${item.level}`).toBe(false);
    });
  });

  it('repeats exactly for a seed', () => {
    for (const skill of Object.values(SKILLS)) {
      const a = skill.generate(skill.levels - 1, createRng(42), ctxOf(Y3));
      const b = skill.generate(skill.levels - 1, createRng(42), ctxOf(Y3));
      expect(a).toEqual(b);
    }
  });

  it('fades the picture model: level 0 shows it, the top level does not', () => {
    for (const skill of Object.values(SKILLS)) {
      expect(skill.generate(0, createRng(3), ctxOf(Y3)).model.show, skill.id).toBe(true);
      expect(skill.generate(skill.levels - 1, createRng(3), ctxOf(Y3)).model.show, skill.id).toBe(false);
    }
  });

  it('reads the range from the limits, not a year (place value to 100 stays 2-digit)', () => {
    const small: Limits = { min: 0, max: 100, countSteps: [2, 5, 10] };
    for (const id of ['place-value.build', 'place-value.more-less', 'compare.order', 'count.steps']) {
      const skill = SKILLS[id]!;
      for (let level = 0; level < skill.levels; level++) {
        for (let seed = 1; seed <= 100; seed++) {
          const item = skill.generate(level, createRng(seed), ctxOf(small));
          for (const n of item.numbers) expect(n, `${id} L${level}`).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it('counts only in the limits\' steps', () => {
    const skill = SKILLS['count.steps']!;
    for (let level = 0; level < skill.levels; level++) {
      for (let seed = 1; seed <= 100; seed++) {
        const item = skill.generate(level, createRng(seed), ctxOf(Y3));
        const m = item.model;
        if (m.kind !== 'line' || !m.terms) throw new Error('count.steps must draw a line with terms');
        const known = m.terms.filter((x): x is number => x !== null);
        const step = Math.abs(known[1]! - known[0]!);
        expect(Y3.countSteps!.some((s) => step % s === 0)).toBe(true);
      }
    }
  });

  it('column adding exchanges from level 2 and not before', () => {
    const skill = SKILLS['column.add']!;
    const exchanges = (a: number, b: number): number => {
      let carry = 0;
      let count = 0;
      for (let p = 0; p < 3; p++) {
        const d = (Math.floor(a / 10 ** p) % 10) + (Math.floor(b / 10 ** p) % 10) + carry;
        carry = d >= 10 ? 1 : 0;
        count += carry;
      }
      return count;
    };
    for (let seed = 1; seed <= 100; seed++) {
      for (let level = 0; level < skill.levels; level++) {
        const m = skill.generate(level, createRng(seed), ctxOf(Y3)).model;
        if (m.kind !== 'column') throw new Error('column model expected');
        if (level < 2) expect(exchanges(m.top, m.bottom)).toBe(0);
        else expect(exchanges(m.top, m.bottom)).toBeGreaterThan(0);
      }
    }
  });

  it('column taking never goes below zero and exchanges from level 2', () => {
    const skill = SKILLS['column.sub']!;
    for (let seed = 1; seed <= 100; seed++) {
      for (let level = 0; level < skill.levels; level++) {
        const m = skill.generate(level, createRng(seed), ctxOf(Y3)).model;
        if (m.kind !== 'column') throw new Error('column model expected');
        expect(m.top - m.bottom).toBeGreaterThanOrEqual(0);
        const needs = [0, 1, 2].some((p) => Math.floor(m.top / 10 ** p) % 10 < Math.floor(m.bottom / 10 ** p) % 10);
        expect(needs, `L${level} ${m.top}-${m.bottom}`).toBe(level >= 2);
      }
    }
  });
});
