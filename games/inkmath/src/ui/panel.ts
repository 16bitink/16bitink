import { button, el, type Ui } from './dom';

/** A card over the screen (fact cards, build menu, jobs). Closes on the Close button or the backdrop. */
export function openPanel(root: HTMLElement, ui: Ui, title: string, body: Node, opts: { onClose?: () => void; wide?: boolean } = {}): { close(): void; node: HTMLElement } {
  const close = (): void => {
    back.remove();
    opts.onClose?.();
  };
  const head = el('div', 'panel-head', [el('h2', '', [title]), button('icon close', '✕', close, { aria: ui.tx('ui.close') })]);
  const card = el('div', `panel${opts.wide ? ' wide' : ''}`, [head, el('div', 'panel-body', [body])]);
  const back = el('div', 'backdrop', [card]);
  back.addEventListener('click', (e) => e.target === back && close());
  card.addEventListener('click', (e) => e.stopPropagation());
  root.append(back);
  return { close, node: card };
}
