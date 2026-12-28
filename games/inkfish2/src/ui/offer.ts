import { button, el } from './dom';

/** What the full game holds. Early buyers get the later chapters too: decided on 2026-12-24. */
const HOLDS = ['The open sea: one huge map, giants and a story', '30 more levels in the forest, the ice and the city', 'Bigger maps and three more fishes to play with friends', 'Chapter 5 when it comes, at no extra cost', 'Pay once. No ads.'] as const;

/** Asks once, plainly, and closes just as easily. Returns what closes it. */
export function showOffer(host: HTMLElement, { price, signedIn }: { readonly price: string | undefined; readonly signedIn: boolean }, on: { buy(): void; close(): void }): () => void {
  const panel = el('div', 'panel offer');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'The full game');
  const list = el('ul', 'holds');
  list.append(...HOLDS.map((t) => el('li', '', t)));
  const buy = button('main', price ? `Unlock for ${price}` : 'Unlock the full game', on.buy);
  const actions = el('div', 'actions');
  actions.append(buy, button('', 'Not now', on.close));
  box.append(el('p', 'sub', 'The full game'), el('h2', '', 'The sea goes on'), list, actions);
  if (!signedIn) box.append(el('p', 'tip', 'You sign in first, so the game is yours on every device.'));
  panel.append(box);
  host.append(panel);
  buy.focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
}
