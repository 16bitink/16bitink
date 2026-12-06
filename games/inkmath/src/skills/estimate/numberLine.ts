import { int, shuffled } from '../../core/rng';
import type { Item, Skill } from '../../core/types';
import { until } from '../util';

/** Estimate on a number line: place a number, read where an arrow points. */
export const estimateLine: Skill = {
  id: 'estimate.number-line',
  prereqs: ['place-value.build'],
  plays: ['number-line-hop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const { min, max } = ctx.limits;
    const span = max - min;
    const tenth = span / 10;
    const base = { skill: this.id, level, play: 'number-line-hop' as const };
    if (level === 3) {
      const n = int(rng, 1, 99) * (span / 100) + min;
      const far = until(
        () => [int(rng, 0, 10) * tenth + min, int(rng, 0, 10) * tenth + min],
        ([x, y]) => Math.abs(x! - n) >= tenth * 1.5 && Math.abs(y! - n) >= tenth * 1.5 && Math.abs(x! - y!) >= tenth,
        'estimate choices',
      );
      const right = Math.round(n / (span / 20)) * (span / 20);
      const options = shuffled(rng, [right, far[0]!, far[1]!]).map(String);
      return {
        ...base,
        prompt: { key: 'item.est.read' },
        answer: { kind: 'choice', value: String(right), options },
        model: { kind: 'line', show: false, from: min, to: max, tick: tenth, labels: 'ends', start: n, choices: options.map(Number) },
        hint: { key: 'hint.est', vars: { mid: min + span / 2 } },
        explain: { key: 'explain.est.read', vars: { n: right } },
        numbers: [n, right, ...far, min, max],
      } satisfies Item;
    }
    if (level === 4) {
      const width = span / 5;
      const from = int(rng, 0, 4) * width + min;
      const n = from + int(rng, 1, 19) * (width / 20);
      return {
        ...base,
        prompt: { key: 'item.est.place', vars: { n } },
        answer: { kind: 'position', value: n, tolerance: width * 0.04 },
        model: { kind: 'line', show: false, from, to: from + width, tick: width / 10, labels: 'ends' },
        hint: { key: 'hint.est', vars: { mid: from + width / 2 } },
        explain: { key: 'explain.est.place', vars: { n, near: Math.round(n / (width / 10)) * (width / 10) } },
        numbers: [n, from, from + width],
      } satisfies Item;
    }
    const unit = level === 0 ? tenth : level === 1 ? tenth / 2 : span / 100;
    const n = int(rng, 1, Math.round(span / unit) - 1) * unit + min;
    const tolerance = [span * 0.03, span * 0.025, span * 0.05][level]!;
    return {
      ...base,
      prompt: { key: 'item.est.place', vars: { n } },
      answer: { kind: 'position', value: n, tolerance },
      model: { kind: 'line', show: true, from: min, to: max, tick: tenth, labels: level === 0 ? 'all' : 'ends' },
      hint: { key: 'hint.est', vars: { mid: min + span / 2 } },
      explain:
        (n - min) % tenth === 0
          ? { key: 'explain.est.ticks', vars: { n, tick: tenth } }
          : (n - min) % (tenth / 2) === 0
            ? { key: 'explain.est.half', vars: { n } }
            : { key: 'explain.est.place', vars: { n, near: Math.round(n / tenth) * tenth } },
      numbers: [n, min, max],
    } satisfies Item;
  },
};
