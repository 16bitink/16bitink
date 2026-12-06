import { chance, int, pick } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { digitAt, placesFor, until } from '../util';

/** 10 or 100 more or less (1 or 10 when the limits stop at 100). */
export const moreLess: Skill = {
  id: 'place-value.more-less',
  prereqs: ['place-value.build'],
  plays: ['pearl-strings', 'number-line-hop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const { min, max } = ctx.limits;
    const places = Math.max(2, placesFor(ctx.limits));
    const small = 10 ** (places - 2); // 10 for 1,000; 1 for 100
    const big = small * 10;
    const lo = Math.max(min, 10 ** (places - 1));
    const hi = Math.min(max, 10 ** places - 1);
    // Level 0: +small, no crossing. 1: -small or ±big, no crossing. 2: +small across the next place.
    // 3: -small across, or -big. 4: the missing form ("which number?"), any of these.
    const plan = (): { d: number; sign: 1 | -1 } => {
      if (level === 0) return { d: small, sign: 1 };
      if (level === 1) return chance(rng, 0.5) ? { d: small, sign: -1 } : { d: big, sign: pick(rng, [1, -1] as const) };
      if (level === 2) return { d: small, sign: 1 };
      return chance(rng, 0.6) ? { d: small, sign: pick(rng, [1, -1] as const) } : { d: big, sign: pick(rng, [1, -1] as const) };
    };
    const { d, sign } = plan();
    const crossing = (n: number): boolean => d === small && digitAt(n, places - 2) === (sign > 0 ? 9 : 0);
    const n = until(
      () => int(rng, lo, hi),
      (x) => {
        const r = x + sign * d;
        if (r < (level >= 3 ? min : lo) || r > hi) return false;
        if (level <= 1) return !crossing(x);
        if (level === 2 || level === 3) return d === big || crossing(x);
        return true;
      },
      `more-less L${level}`,
    );
    const result = n + sign * d;
    const pearls = level <= 1;
    const which = level === 4;
    const key = which ? (sign > 0 ? 'item.ml.which-more' : 'item.ml.which-less') : `item.ml.${pearls ? 'make-' : ''}${sign > 0 ? 'more' : 'less'}`;
    const item: Item = {
      skill: this.id,
      level,
      prompt: which ? { key, vars: { n: result, d } } : { key, vars: { n, d } },
      answer: { kind: 'number', value: which ? n : result, input: pearls ? 'pearls' : 'pad' },
      model: pearls
        ? { kind: 'pearls', show: true, start: n, counter: level === 0 }
        : {
            kind: 'line',
            show: level === 2,
            from: Math.max(min, Math.floor(Math.min(n, result) / big) * big),
            to: Math.min(max, Math.ceil((Math.max(n, result) + 1) / big) * big),
            tick: small,
            labels: 'ends',
            start: which ? result : n,
            hops: [which ? -sign * d : sign * d],
          },
      hint: { key: 'hint.ml', vars: { d } },
      explain: { key: d === small ? 'explain.ml.small' : 'explain.ml.big' },
      play: pearls ? 'pearl-strings' : 'number-line-hop',
      numbers: [n, result, d],
    };
    return item;
  },
};
