/** The open sea on the map for one player: a card that says what it is and starts it. It is no side of the switch, because it is a game and not a map. */
import picture from '../art/seaCard.webp?url';
import { button, el } from '../ui/dom';

export interface SeaDoor {
  /** Only the full game has it. */
  readonly locked: boolean;
  /** The fish that waits there, once you have one: its size, of how many. */
  readonly fish?: readonly [size: number, of: number];
  go(): void;
}
export const seaLine = ({ locked, fish }: Pick<SeaDoor, 'locked' | 'fish'>): string =>
  (fish && !locked ? `Your fish: size ${fish[0]} of ${fish[1]}` : 'One huge map');

export function seaCard(door: SeaDoor): HTMLElement {
  const card = button('teaser seacard', '', () => door.go());
  const img = el('img');
  img.alt = '';
  img.draggable = false;
  img.src = picture;
  const words = el('span', 'words');
  words.append(el('b', '', 'Open sea'), el('small', '', seaLine(door)));
  card.append(img, words, el('span', door.locked ? 'go full' : 'go', door.locked ? 'Full game' : 'Play'));
  return card;
}
