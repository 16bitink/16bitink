import { button, el } from '../ui/dom';

export type MapSide = 'alone' | 'friends';
/** What each side does. */
export interface MapTurns { alone(): void; friends(): void }

/** Alone or with friends: one switch on both maps. */
export function mapSwitch(here: MapSide, turns: Partial<MapTurns>): HTMLElement {
  const row = el('div', 'mapturn');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Ways to play');
  const part = (side: MapSide, name: string, go: (() => void) | undefined): HTMLButtonElement => {
    const b = button('', name, () => side !== here && go?.());
    b.setAttribute('aria-pressed', String(side === here));
    return b;
  };
  row.append(part('alone', 'Single player', turns.alone), part('friends', 'Multiplayer', turns.friends));
  return row;
}
