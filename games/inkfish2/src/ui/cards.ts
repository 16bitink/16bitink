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

/** Keys pressed for a dash as the cards open do not pick one, for this many milliseconds. */
const CALM_FIRST = 700;
/** The pause at each growth stage: three cards, pick one. */
export function showCards(host: HTMLElement, hand: readonly AbilityId[], own: Owned, size: number, onPick: (id: AbilityId) => void): void {
  const panel = el('div', 'panel evolve');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Pick one ability');
  const row = el('div', 'cards');
  const since = performance.now();
  const pick = (id: AbilityId): void => {
    panel.remove();
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('keyup', key, true);
    onPick(id);
  };
  /** Arrows or A and D go from card to card, 1 to 3 pick one. */
  function key(e: KeyboardEvent): void {
    if (!panel.isConnected) {
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('keyup', key, true);
      return;
    }
    if (e.code === 'Space' || e.code === 'Enter') {
      if (performance.now() - since < CALM_FIRST || e.repeat) e.preventDefault();
      return;
    }
    if (e.type !== 'keydown' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const cards = [...row.querySelectorAll('button')];
    const by = e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 0;
    if (by) {
      const now = cards.indexOf(document.activeElement as HTMLButtonElement);
      cards[(Math.max(0, now) + by + cards.length) % cards.length]?.focus();
    } else if (/^(Digit|Numpad)[1-3]$/.test(e.code)) hand[Number(e.code.slice(-1)) - 1] && pick(hand[Number(e.code.slice(-1)) - 1]!);
  }
  window.addEventListener('keydown', key, true);
  window.addEventListener('keyup', key, true);
  row.append(...hand.map((id) => card(id, own, pick)));
  panel.append(el('h2', '', `You grew to size ${size}!`), el('p', 'sub', 'Pick one'), row);
  host.append(panel);
  if (!isTouch()) row.querySelector('button')?.focus({ focusVisible: false } as FocusOptions);
}
