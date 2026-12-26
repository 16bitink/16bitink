/** Rows to choose how you look: your fish and its colour. */
import { pictureUrl, showDyed } from '../engine/assets';
import type { FishId } from '../logic/evolve';
import { button, el } from '../ui/dom';
import { FISHES, PAINTS, skinOf, type PartyFish } from './rules';

export interface FishRow { readonly row: HTMLElement; mark(chosen: FishId, color: number): void }
/** `why` says how to get a fish that is not open. */
export function fishRow(open: readonly FishId[], why: (f: PartyFish) => string, pick: (id: FishId) => void): FishRow {
  const row = el('div', 'fishrow');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose your fish');
  const all = FISHES.map((f) => {
    const can = open.includes(f.id);
    const b = button('fish', '', () => pick(f.id));
    const img = el('img');
    img.src = pictureUrl(f.shape);
    img.alt = '';
    b.append(img, el('b', '', f.name));
    if (!can) b.append(el('span', '', why(f)));
    b.disabled = !can;
    return { f, b, img, can };
  });
  row.append(...all.map((a) => a.b));
  return {
    row,
    mark: (chosen, color) => all.forEach(({ f, b, img, can }) => {
      b.setAttribute('aria-pressed', String(f.id === chosen));
      if (can) showDyed(img, f.shape, skinOf(color));
    }),
  };
}

/** Colours the others in the room have cannot be picked. */
export function paintRow(pick: (color: number) => void): { readonly row: HTMLElement; mark(mine: number, taken: readonly number[]): void } {
  const row = el('div', 'paints');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose your colour');
  const all = PAINTS.map((p, i) => {
    const b = button('paint', '', () => pick(i));
    b.style.setProperty('--paint', p.color);
    return b;
  });
  row.append(...all);
  return {
    row,
    mark: (mine, taken) => all.forEach((b, i) => {
      b.disabled = i !== mine && taken.includes(i);
      b.setAttribute('aria-pressed', String(i === mine));
      b.setAttribute('aria-label', `${PAINTS[i]!.name}${b.disabled ? ', taken' : ''}`);
    }),
  };
}
