import { chance, int } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { digitAt, numberWithPlaces, placesFor, until } from '../util';

/** Add or take away ones mentally (a 3-digit number and 1s), on the number line. */
export const addSubOnes: Skill = {
  id: 'add-sub.ones',
  prereqs: ['place-value.build'],
  plays: ['number-line-hop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    // 0: + no crossing (hop it), 1: - no crossing (hop it), 2: + across a ten, 3: - across a ten, 4: across a hundred.
    const sign = level === 0 || level === 2 ? 1 : level === 1 || level === 3 ? -1 : chance(rng, 0.5) ? 1 : -1;
    const k = int(rng, level <= 1 ? 2 : 3, 9);
    const crossesTen = (n: number): boolean => (sign > 0 ? digitAt(n, 0) + k >= 10 : digitAt(n, 0) - k < 0);
    const crossesHundred = (n: number): boolean => Math.floor((n + sign * k) / 100) !== Math.floor(n / 100);
    const n = until(
      () => numberWithPlaces(rng, ctx.limits, places),
      (x) => {
        const r = x + sign * k;
        if (r < ctx.limits.min || r > Math.min(ctx.limits.max, 10 ** places - 1)) return false;
        if (level <= 1) return !crossesTen(x);
        if (level <= 3) return crossesTen(x) && !crossesHundred(x);
        return places < 3 ? crossesTen(x) : crossesHundred(x);
      },
      `ones L${level}`,
    );
    const result = n + sign * k;
    const hop = level <= 1;
    return {
      skill: this.id,
      level,
      prompt: { key: sign > 0 ? 'item.add' : 'item.sub', vars: { a: n, b: k } },
      answer: { kind: 'number', value: result, input: hop ? 'hops' : 'pad' },
      model: {
        kind: 'line',
        show: level <= 2,
        from: Math.max(ctx.limits.min, Math.min(n, result) - (Math.min(n, result) % 10) - 10),
        to: Math.min(ctx.limits.max, Math.max(n, result) - (Math.max(n, result) % 10) + 20),
        tick: 1,
        labels: 'ends',
        start: n,
        hops: [sign * k],
      },
      hint: { key: 'hint.hop' },
      explain: { key: level <= 1 ? (sign > 0 ? 'explain.add.count' : 'explain.sub.count') : sign > 0 ? 'explain.add.bridge' : 'explain.sub.bridge' },
      play: 'number-line-hop',
      numbers: [n, k, result],
    } satisfies Item;
  },
};
