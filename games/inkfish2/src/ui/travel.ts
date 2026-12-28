import { button, el } from './dom';

export interface Way { readonly region: string; go(): void }
/** Where the ancient gate can carry you. Returns what closes it. */
export function showTravel(host: HTMLElement, ways: readonly Way[], on: { close(): void }): () => void {
  const panel = el('div', 'panel travel');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Travel through the gate');
  const row = el('div', 'actions');
  row.append(...ways.map((w) => button('', w.region, w.go)));
  const stay = button('main', 'Stay here', on.close);
  box.append(el('h2', '', 'Where to?'), row, stay);
  panel.append(box);
  host.append(panel);
  (box.querySelector('button') ?? stay).focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
}
