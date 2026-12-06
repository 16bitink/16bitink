import type { Item, Skill } from '../../core/types';
import { placesFor } from '../util';
import { addPair } from './digits';

/** Column addition to 3 digits; exchange ten ones for a ten on the crane. */
export const columnAdd: Skill = {
  id: 'column.add',
  prereqs: ['place-value.build'],
  plays: ['column-workshop'],
  levels: 5,
  secureLevel: 3,
  generate(level, rng, ctx): Item {
    const places = Math.max(2, placesFor(ctx.limits));
    const carries = [
      [false, false, false],
      [false, false, false],
      [true, false, false],
      [false, true, false],
      [true, true, false],
    ][level]!.slice(0, places);
    const { top, bottom } = addPair(rng, carries, level === 0 ? places - 1 : places, Math.min(ctx.limits.max, 10 ** places - 1));
    return {
      skill: this.id,
      level,
      prompt: { key: 'item.col.add' },
      answer: { kind: 'number', value: top + bottom, input: 'pad' },
      model: { kind: 'column', show: level <= 2, op: '+', top, bottom },
      hint: { key: 'hint.col' },
      explain: { key: carries.some(Boolean) ? 'explain.col.add-exchange' : 'explain.col.add' },
      play: 'column-workshop',
      numbers: [top, bottom, top + bottom],
    } satisfies Item;
  },
};
