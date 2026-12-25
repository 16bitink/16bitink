/** Where the host picks the map. */
import { button, el } from '../ui/dom';
import { isOpen, MAPS, SIZES, type PartyMap } from './maps';
import { mapPicture } from './mapPicture';

export interface MapPick { /** `giver`: who in the room has the full game. */ update(chosen: string, giver: string | undefined): void; close(): void }
export interface MapPickEvents { pick(id: string): void; close(): void; /** Shows the full game. Left out where it cannot be bought. */ readonly offer?: () => void }

function card(map: PartyMap, chosen: boolean, open: boolean, pick: () => void): HTMLElement {
  const b = button('seamap', '', pick);
  b.append(mapPicture(map), el('b', '', map.name));
  if (!open) b.append(el('span', '', 'In the full game'));
  b.disabled = !open;
  b.setAttribute('aria-pressed', String(chosen));
  return b;
}
export function showMapPick(host: HTMLElement, chosen: string, giver: string | undefined, on: MapPickEvents): MapPick {
  const panel = el('div', 'panel friends mappick');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Choose a map');
  panel.append(box);
  host.append(panel);
  const close = (): void => panel.remove();
  const back = button('', 'Back', on.close);
  function update(now: string, by: string | undefined): void {
    const full = by !== undefined;
    const rows = SIZES.map((size) => {
      const row = el('section', 'mapsize');
      const title = el('h3', '', size.name);
      title.append(el('span', '', ` ${size.fits}`));
      const cards = el('div', `seamaps ${size.id}`);
      cards.append(...MAPS.filter((m) => m.size === size.id).map((m) => card(m, m.id === now, isOpen(m, full), () => {
        on.pick(m.id);
        on.close();
      })));
      row.append(title, cards);
      return row;
    });
    const actions = el('div', 'actions');
    if (!full && on.offer) actions.append(button('gold', 'See the full game', on.offer));
    actions.append(back);
    box.replaceChildren(el('h2', '', 'Choose a map'), el('p', 'tip', full ? `Every map is open: ${by} the full game.` : 'All maps open when anyone in the room has the full game.'), ...rows, actions);
  }
  update(chosen, giver);
  return { update, close };
}
