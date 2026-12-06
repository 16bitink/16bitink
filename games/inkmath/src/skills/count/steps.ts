import { int, pick } from '../../core/rng';
import type { Item, Skill } from '../../core/types';

/** Count in steps from 0 (the steps come from the limits: 4, 8, 50, 100 in Year 3; 2, 5, 10 in Year 1). */
export const countSteps: Skill = {
  id: 'count.steps',
  prereqs: [],
  plays: ['number-line-hop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const { max, min } = ctx.limits;
    const all = [...(ctx.limits.countSteps ?? [10])].filter((s) => s * 5 <= max).sort((a, b) => a - b);
    const steps = all.length ? all : [1];
    const step = level === 0 ? pick(rng, steps.slice(-2)) : pick(rng, steps);
    const kMax = Math.floor(max / step) - 4;
    const k0 = Math.max(Math.ceil(min / step), 0);
    const start = level <= 1 ? 0 : int(rng, k0, Math.max(k0, level >= 4 ? kMax : Math.min(kMax, k0 + 12))) * step;
    const up = level < 3;
    const seq = Array.from({ length: 5 }, (_, i) => start + i * step);
    const terms = up ? seq : [...seq].reverse();
    const gap = level <= 1 || level === 3 ? 4 : int(rng, 1, 3);
    const value = terms[gap]!;
    const shown = terms.map((x, i) => (i === gap ? null : x));
    const item: Item = {
      skill: this.id,
      level,
      prompt: { key: `item.count.${up ? '' : 'back-'}${gap === 4 ? 'next' : 'gap'}`, vars: { step } },
      answer: { kind: 'number', value, input: 'pad' },
      model: {
        kind: 'line',
        show: level <= 2,
        from: Math.min(...seq),
        to: Math.max(...seq),
        tick: step,
        labels: 'marks',
        marks: shown.filter((x): x is number => x !== null),
        terms: shown,
      },
      hint: { key: 'hint.count', vars: { step } },
      explain: { key: up ? 'explain.count.up' : 'explain.count.down', vars: { step } },
      play: 'number-line-hop',
      numbers: [...seq, step],
    };
    return item;
  },
};
