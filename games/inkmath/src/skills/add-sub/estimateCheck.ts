import { chance, int, shuffled } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { addPair, subPair } from '../column/digits';
import { until } from '../util';

/** Estimate a sum first (round to the nearest 100), then check an answer with the inverse. */
export const estimateCheck: Skill = {
  id: 'add-sub.estimate-check',
  prereqs: ['column.add', 'column.sub'],
  plays: ['number-line-hop', 'column-workshop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const max = Math.min(ctx.limits.max, 999);
    if (level <= 1) {
      const near = (): number => int(rng, 1, 8) * 100 + int(rng, -12, 12);
      const [a, b] = until(
        () => [near(), near()] as const,
        ([x, y]) => (level === 0 ? x + y <= max - 20 : x - y >= 100) && x > 0 && y > 0,
        'estimate pair',
      );
      const exact = level === 0 ? a + b : a - b;
      const right = Math.round(a / 100) * 100 + (level === 0 ? 1 : -1) * Math.round(b / 100) * 100;
      const others = until(
        () => [right + int(rng, 1, 3) * 100 * (chance(rng, 0.5) ? 1 : -1), right + int(rng, 1, 3) * 100 * (chance(rng, 0.5) ? 1 : -1)] as const,
        ([x, y]) => x !== y && x !== right && y !== right && x >= 0 && y >= 0 && x <= 1000 && y <= 1000,
        'estimate options',
      );
      const options = shuffled(rng, [right, ...others]);
      return {
        skill: this.id,
        level,
        prompt: { key: level === 0 ? 'item.est.sum' : 'item.est.diff', vars: { a, b } },
        answer: { kind: 'choice', value: String(right), options: options.map(String) },
        model: { kind: 'line', show: true, from: 0, to: 1000, tick: 100, labels: 'all', choices: options },
        hint: { key: 'hint.round' },
        explain: { key: level === 0 ? 'explain.round.add' : 'explain.round.sub', vars: { exact } },
        play: 'number-line-hop',
        numbers: [a, b, exact, right, ...others],
      } satisfies Item;
    }
    // 2: Otto worked out a - b = r; check with r + b. 3: Otto worked out a + b = r; check with r - b.
    // 4: either, and Otto's answer may have a slip of 10.
    const sub = level === 2 || (level === 4 && chance(rng, 0.5));
    const slip = level === 4 && chance(rng, 0.5) ? (chance(rng, 0.5) ? 10 : -10) : 0;
    if (sub) {
      const { top: r0, bottom: b } = addPair(rng, [true, level === 4, false], 3, max - Math.abs(slip));
      const a = r0 + b;
      const r = r0 + slip;
      const check = r + b;
      return {
        skill: this.id,
        level,
        prompt: { key: 'item.check.sub', vars: { a, b, r } },
        answer: { kind: 'number', value: check, input: 'pad' },
        model: { kind: 'column', show: level === 2, op: '+', top: r, bottom: b, claim: { a, op: '-', b, result: r } },
        hint: { key: 'hint.check' },
        explain: { key: 'explain.check.add', vars: { a } },
        play: 'column-workshop',
        numbers: [a, b, r, check],
      } satisfies Item;
    }
    const { top: a, bottom: b } = addPair(rng, [true, level === 4, false], 3, max - 10);
    const r = a + b + slip;
    const check = r - b;
    return {
      skill: this.id,
      level,
      prompt: { key: 'item.check.add', vars: { a, b, r } },
      answer: { kind: 'number', value: check, input: 'pad' },
      model: { kind: 'column', show: false, op: '-', top: r, bottom: b, claim: { a, op: '+', b, result: r } },
      hint: { key: 'hint.check' },
      explain: { key: 'explain.check.sub', vars: { a } },
      play: 'column-workshop',
      numbers: [a, b, r, check],
    } satisfies Item;
  },
};
