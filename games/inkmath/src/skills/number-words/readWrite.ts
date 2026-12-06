import { chance } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { digitAt, numberWithPlaces, placesFor, until } from '../util';

/** Read and write numbers in numerals and in words. The words come from the locale. */
export const readWrite: Skill = {
  id: 'number-words.read-write',
  prereqs: ['place-value.build'],
  plays: ['pearl-strings'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const hasZero = (n: number): boolean => String(n).slice(1).includes('0');
    const n =
      level >= 3
        ? chance(rng, 0.15) && ctx.limits.max >= 10 ** places
          ? 10 ** places
          : until(() => numberWithPlaces(rng, ctx.limits, places), (x) => hasZero(x) && digitAt(x, 0) + digitAt(x, 1) > 0, 'zero')
        : numberWithPlaces(rng, ctx.limits, places, { noZero: level === 0 });
    const toWords = level === 2 || level === 4;
    const base = { skill: this.id, level, play: 'pearl-strings' as const, numbers: [n], hint: { key: 'hint.rw' } };
    if (toWords) {
      return {
        ...base,
        prompt: { key: 'item.rw.to-words', vars: { n } },
        answer: { kind: 'words', value: n },
        model: { kind: 'pearls', show: level === 2, start: n, counter: false },
        explain: { key: 'explain.rw.to-words', vars: { n, w: { words: n } } },
      } satisfies Item;
    }
    return {
      ...base,
      prompt: { key: level === 0 ? 'item.rw.build' : 'item.rw.to-number', vars: { w: { words: n } } },
      answer: { kind: 'number', value: n, input: level === 0 ? 'pearls' : 'pad' },
      model: { kind: 'pearls', show: level <= 1, start: 0, counter: level === 0 },
      explain: { key: 'explain.rw.to-number', vars: { n, w: { words: n } } },
    } satisfies Item;
  },
};
