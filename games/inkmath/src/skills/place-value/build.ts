import { int } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { digitAt, numberWithPlaces, placesFor, until } from '../util';

/** Place value: build a number from strings of 100 and 10 and single pearls; what a digit is worth; partition. */
export const placeValueBuild: Skill = {
  id: 'place-value.build',
  prereqs: [],
  plays: ['pearl-strings'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const top = places - 1;
    const base = { skill: this.id, level, play: 'pearl-strings' as const };
    if (level <= 1) {
      const n = numberWithPlaces(rng, ctx.limits, places, { noZero: level === 0 });
      return {
        ...base,
        prompt: { key: 'item.pv.build', vars: { n } },
        answer: { kind: 'number', value: n, input: 'pearls' },
        model: { kind: 'pearls', show: true, start: 0, counter: level === 0 },
        hint: { key: 'hint.pv.build' },
        explain: { key: 'explain.pv.build', vars: { n } },
        numbers: [n],
      } satisfies Item;
    }
    if (level === 2) {
      const n = numberWithPlaces(rng, ctx.limits, places, { noZero: true });
      const place = int(rng, 0, top) as 0 | 1 | 2;
      const d = digitAt(n, place);
      const value = d * 10 ** place;
      return {
        ...base,
        prompt: { key: 'item.pv.digit', vars: { d, n } },
        answer: { kind: 'number', value, input: 'pad' },
        model: { kind: 'pearls', show: true, start: n, counter: false, digit: { n, place } },
        hint: { key: 'hint.pv.digit' },
        explain: { key: `explain.pv.place${place}`, vars: { d, value } },
        numbers: [n, value],
      } satisfies Item;
    }
    // 3: standard partition with one part missing; 4: a non-standard partition (200 + 140 + 2).
    const n = until(() => numberWithPlaces(rng, ctx.limits, places), (x) => digitAt(x, top) >= 2 && digitAt(x, top - 1) > 0, 'partition');
    const parts = Array.from({ length: places }, (_, p) => digitAt(n, top - p) * 10 ** (top - p));
    if (level === 3) {
      const missing = int(rng, 0, places - 1);
      const value = parts[missing]!;
      return {
        ...base,
        prompt: { key: 'item.pv.partition', vars: { n } },
        answer: { kind: 'number', value, input: 'pad' },
        model: { kind: 'pearls', show: false, start: n, counter: false, parts: parts.map((x, i) => (i === missing ? null : x)) },
        hint: { key: 'hint.pv.partition' },
        explain: { key: 'explain.pv.partition', vars: { n } },
        numbers: [n, ...parts],
      } satisfies Item;
    }
    const big = parts[0]! - 10 ** top;
    const rest = places === 3 ? parts[2]! : 0;
    const value = n - big - rest;
    const shown = places === 3 ? [big, null, rest] : [big, null];
    return {
      ...base,
      prompt: { key: 'item.pv.partition', vars: { n } },
      answer: { kind: 'number', value, input: 'pad' },
      model: { kind: 'pearls', show: false, start: n, counter: false, parts: shown },
      hint: { key: 'hint.pv.partition' },
      explain: { key: 'explain.pv.regroup', vars: { n, big } },
      numbers: [n, big, rest, value],
    } satisfies Item;
  },
};
