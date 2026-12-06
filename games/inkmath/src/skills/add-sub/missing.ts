import { chance, int } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { until } from '../util';

/** Missing-number problems: bonds to 100, then the inverse with 3-digit numbers. */
export const missingNumber: Skill = {
  id: 'add-sub.missing',
  prereqs: ['add-sub.tens-hundreds'],
  plays: ['bond-balance'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const max = ctx.limits.max;
    const bond = max >= 100 ? 100 : 10;
    const base = { skill: this.id, level, play: 'bond-balance' as const, hint: { key: 'hint.bond' } };
    if (level <= 1) {
      const a = level === 0 ? int(rng, 1, bond / 10 - 1) * (bond / 10) : until(() => int(rng, 1, bond - 1), (x) => x % 10 !== 0, 'bond');
      return {
        ...base,
        prompt: { key: 'item.bond' },
        answer: { kind: 'number', value: bond - a, input: 'pad' },
        model: { kind: 'balance', show: true, left: [a, null], right: [bond], op: '+' },
        explain: { key: 'explain.bond.to', vars: { to: bond } },
        numbers: [a, bond - a, bond],
      } satisfies Item;
    }
    if (level === 2) {
      const step = bond / 10;
      const c = int(rng, 3, Math.floor(max / step) - 1) * step;
      const a = int(rng, 1, c / step - 1) * step;
      return {
        ...base,
        prompt: { key: 'item.bond' },
        answer: { kind: 'number', value: c - a, input: 'pad' },
        model: { kind: 'balance', show: true, left: [a, null], right: [c], op: '+' },
        explain: { key: 'explain.bond.count-on' },
        numbers: [a, c - a, c],
      } satisfies Item;
    }
    // 3: ? - b = c (undo by adding). 4: ? + b = c, or a - ? = c, with bigger numbers.
    const form = level === 3 ? 'unknown-minus' : chance(rng, 0.5) ? 'unknown-plus' : 'minus-unknown';
    const top = Math.min(max, 999);
    const total = int(rng, level === 3 ? 40 : 200, top);
    const b = int(rng, level === 3 ? 10 : 100, total - (level === 3 ? 10 : 50));
    const c = total - b;
    if (form === 'unknown-minus') {
      return {
        ...base,
        prompt: { key: 'item.bond' },
        answer: { kind: 'number', value: total, input: 'pad' },
        model: { kind: 'balance', show: false, left: [null, b], right: [c], op: '-' },
        explain: { key: 'explain.bond.inverse-add', vars: { b, c } },
        numbers: [total, b, c],
      } satisfies Item;
    }
    if (form === 'unknown-plus') {
      return {
        ...base,
        prompt: { key: 'item.bond' },
        answer: { kind: 'number', value: b, input: 'pad' },
        model: { kind: 'balance', show: false, left: [null, c], right: [total], op: '+' },
        explain: { key: 'explain.bond.inverse-sub', vars: { a: total, b: c } },
        numbers: [total, b, c],
      } satisfies Item;
    }
    return {
      ...base,
      prompt: { key: 'item.bond' },
      answer: { kind: 'number', value: b, input: 'pad' },
      model: { kind: 'balance', show: false, left: [total, null], right: [c], op: '-' },
      explain: { key: 'explain.bond.inverse-sub', vars: { a: total, b: c } },
      numbers: [total, b, c],
    } satisfies Item;
  },
};
