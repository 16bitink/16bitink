import { int } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { digitAt, numberWithPlaces, placesFor, until } from '../util';

/** Add or take away 10s and 100s mentally. */
export const addSubTens: Skill = {
  id: 'add-sub.tens-hundreds',
  prereqs: ['place-value.more-less'],
  plays: ['number-line-hop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const big = 10 ** (places - 1);
    const small = big / 10;
    // 0: + hundreds, 1: - hundreds (hop them), 2: + tens no crossing, 3: + tens across a hundred, 4: - tens across.
    const sign = level === 1 || level === 4 ? -1 : 1;
    const size = level <= 1 ? big : small;
    const count = int(rng, 1, level <= 1 ? 4 : 8);
    const d = size * count;
    const topD = Math.min(ctx.limits.max, 10 ** places - 1);
    const crosses = (n: number): boolean => Math.floor((n + sign * d) / big) !== Math.floor(n / big);
    const n = until(
      () => numberWithPlaces(rng, ctx.limits, places),
      (x) => {
        const r = x + sign * d;
        if (r < Math.max(ctx.limits.min, big) || r > topD) return false;
        if (level <= 1) return true;
        if (level === 2) return !crosses(x) && digitAt(x, places - 2) + count <= 9;
        return crosses(x);
      },
      `tens L${level}`,
    );
    const result = n + sign * d;
    const hop = level <= 1;
    const lo = Math.min(n, result);
    const hi = Math.max(n, result);
    return {
      skill: this.id,
      level,
      prompt: { key: sign > 0 ? 'item.add' : 'item.sub', vars: { a: n, b: d } },
      answer: { kind: 'number', value: result, input: hop ? 'hops' : 'pad' },
      model: {
        kind: 'line',
        show: level <= 2,
        from: Math.max(ctx.limits.min, lo - (lo % size)),
        to: Math.min(ctx.limits.max, hi - (hi % size) + size),
        tick: size,
        labels: 'ends',
        start: n,
        hops: Array.from({ length: count }, () => sign * size),
      },
      hint: { key: 'hint.jump', vars: { size } },
      explain: { key: size === big ? 'explain.hundreds' : 'explain.tens' },
      play: 'number-line-hop',
      numbers: [n, d, result],
    } satisfies Item;
  },
};
