import { chance, int, shuffled } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { numberWithPlaces, placesFor, until } from '../util';

const SIGNS = ['<', '>', '='] as const;

/** Compare two numbers with < > =, then order three or four. */
export const compareOrder: Skill = {
  id: 'compare.order',
  prereqs: ['place-value.build'],
  plays: ['sort-shells'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const top = 10 ** (places - 1);
    const num = (): number => numberWithPlaces(rng, ctx.limits, places);
    const base = { skill: this.id, level, play: 'sort-shells' as const, hint: { key: 'hint.cmp' }, explain: { key: 'explain.cmp' } };
    if (level <= 2) {
      const a = num();
      const sameTop = (x: number): boolean => Math.floor(x / top) === Math.floor(a / top);
      const sameNext = (x: number): boolean => Math.floor(x / (top / 10)) === Math.floor(a / (top / 10));
      const b =
        level === 2 && chance(rng, 0.2)
          ? a
          : until(num, (x) => x !== a && (level === 0 ? !sameTop(x) : level === 1 ? sameTop(x) && !sameNext(x) : sameNext(x) || (sameTop(x) && Math.abs(x - a) < 20)), `compare L${level}`);
      const value = a < b ? '<' : a > b ? '>' : '=';
      return {
        ...base,
        prompt: { key: 'item.cmp.sign', vars: { a, b } },
        answer: { kind: 'choice', value, options: level === 2 ? [...SIGNS] : ['<', '>'] },
        model: { kind: 'shells', show: level <= 1, numbers: [a, b] },
        numbers: [a, b],
      } satisfies Item;
    }
    const count = level === 3 ? 3 : 4;
    const anchor = num();
    const near = (x: number): boolean => level === 3 || Math.floor(x / top) === Math.floor(anchor / top);
    const set = new Set<number>([anchor]);
    for (let i = 0; set.size < count && i < 500; i++) {
      const x = level === 3 ? num() : Math.floor(anchor / top) * top + int(rng, 0, top - 1);
      if (x >= ctx.limits.min && x <= ctx.limits.max && near(x)) set.add(x);
    }
    const values = [...set];
    const order = level === 4 && chance(rng, 0.5) ? 'down' : 'up';
    const sorted = [...values].sort((x, y) => (order === 'up' ? x - y : y - x));
    return {
      ...base,
      prompt: { key: order === 'up' ? 'item.cmp.up' : 'item.cmp.down' },
      answer: { kind: 'ordering', value: sorted },
      model: { kind: 'shells', show: false, numbers: shuffled(rng, values), order },
      numbers: values,
    } satisfies Item;
  },
};
