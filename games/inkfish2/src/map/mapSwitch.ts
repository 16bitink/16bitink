import { button, el } from '../ui/dom';

export type MapSide = 'alone' | 'friends' | 'sea';
/** What each side does. `sea` is left out where the open sea can neither be played nor bought. */
export interface MapTurns { alone(): void; friends(): void; readonly sea?: SeaDoor }
export interface SeaDoor { /** Only the full game has it. */ readonly locked: boolean; go(): void }

/** Alone, with friends or out in the open sea: one switch on both maps. */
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
  const { sea } = turns;
  if (sea) {
    const b = part('sea', 'Open sea', () => sea.go());
    if (sea.locked) {
      b.append(el('small', 'full', 'Full game'));
      b.setAttribute('aria-label', 'Open sea, in the full game');
    }
    row.append(b);
  }
  return row;
}
