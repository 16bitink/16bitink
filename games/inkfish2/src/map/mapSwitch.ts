import { button, el } from '../ui/dom';

/** Alone or with friends: two maps, one switch. */
export function mapSwitch(friends: boolean, turn: () => void): HTMLElement {
  const row = el('div', 'mapturn');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Single player or multiplayer');
  row.append(...(['Single player', 'Multiplayer'] as const).map((name, i) => {
    const here = (i === 1) === friends;
    const b = button('', name, () => !here && turn());
    b.setAttribute('aria-pressed', String(here));
    return b;
  }));
  return row;
}
