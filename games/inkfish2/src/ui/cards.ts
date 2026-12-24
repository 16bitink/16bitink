import { ABILITIES, type AbilityId, type Owned } from '../logic/evolve';
import { button, el, isTouch } from './dom';

const ICONS = import.meta.glob('../art/icons/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const iconOf = (id: AbilityId): string => ICONS[`../art/icons/${id}.webp`] ?? '';

/** One dot for each time the ability can be taken; filled ones are yours, the bright one is what you get now. */
function pips(have: number, max: number): HTMLElement {
  const row = el('span', 'pips');
  for (let i = 0; i < max; i++) row.append(el('i', i < have ? 'have' : i === have ? 'next' : ''));
  return row;
}

function card(id: AbilityId, own: Owned, pick: (id: AbilityId) => void): HTMLButtonElement {
  const a = ABILITIES[id];
  const b = button('card', '', () => pick(id));
  b.dataset.id = id;
  const icon = el('img');
  icon.src = iconOf(id);
  icon.alt = '';
  const lens = el('span', 'lens');
  lens.append(icon);
  const words = el('span', 'words');
  words.append(el('b', '', a.name), el('span', 'text', a.text), pips(own[id], a.max));
  b.append(lens, words);
  return b;
}

/** The pause at each growth stage: three cards, pick one. */
export function showCards(host: HTMLElement, hand: readonly AbilityId[], own: Owned, size: number, onPick: (id: AbilityId) => void): void {
  const panel = el('div', 'panel evolve');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Pick one ability');
  const row = el('div', 'cards');
  const pick = (id: AbilityId): void => {
    panel.remove();
    onPick(id);
  };
  row.append(...hand.map((id) => card(id, own, pick)));
  panel.append(el('h2', '', `You grew to size ${size}!`), el('p', 'sub', 'Pick one'), row);
  host.append(panel);
  if (!isTouch()) row.querySelector('button')?.focus({ focusVisible: false } as FocusOptions);
}
