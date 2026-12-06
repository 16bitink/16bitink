import type { Item, Skill } from '../../core/types';
import { placesFor } from '../util';
import { subPair } from './digits';

/** Column subtraction to 3 digits; the crane breaks a ten into ten ones when a column is short. */
export const columnSub: Skill = {
  id: 'column.sub',
  prereqs: ['place-value.build'],
  plays: ['column-workshop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const borrows = [
      [false, false, false],
      [false, false, false],
      [true, false, false],
      [false, true, false],
      [true, true, false],
    ][level]!.slice(0, places);
    const { top, bottom } = subPair(rng, borrows, level === 0 ? places - 1 : places, { zeroTens: level === 4 && rng() < 0.4 });
    return {
      skill: this.id,
      level,
      prompt: { key: 'item.col.sub' },
      answer: { kind: 'number', value: top - bottom, input: 'pad' },
      model: { kind: 'column', show: level <= 2, op: '-', top, bottom },
      hint: { key: 'hint.col' },
      explain: { key: borrows.some(Boolean) ? 'explain.col.sub-exchange' : 'explain.col.sub' },
      play: 'column-workshop',
      numbers: [top, bottom, top - bottom],
    } satisfies Item;
  },
};
