import { pictureUrl, showDyed } from '../engine/assets';
import { CHAPTERS, PAGES, type Page } from '../sea/book';
import { button, el } from './dom';

function card(p: Page, met: boolean): HTMLElement {
  const box = el('li', met ? 'met' : '');
  const frame = el('span', `shot${p.picture === 'crab' ? ' first' : ''}${p.picture.startsWith('sight_') ? ' tall' : ''}`);
  if (met) {
    const img = el('img');
    img.alt = '';
    img.loading = 'lazy';
    if (p.color) showDyed(img, p.picture, p.color);
    else img.src = pictureUrl(p.picture);
    frame.append(img);
  } else frame.textContent = '?';
  box.append(frame, el('b', '', met ? p.name : 'Not found yet'), ...(met ? (p.note ? [el('small', '', p.note)] : []) : [el('small', '', p.hint)]));
  return box;
}

/** Everyone you have met in the open sea. Returns what closes it. */
export function showSeaBook(host: HTMLElement, met: ReadonlySet<string>, on: { back(): void }): () => void {
  const panel = el('div', 'panel seabook');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Sea book');
  const back = button('main', 'Back', on.back);
  const head = el('header');
  head.append(el('h2', '', 'Sea book'), el('p', 'sub', `${PAGES.filter((p) => met.has(p.id)).length} of ${PAGES.length} found`), back);
  const list = el('div', 'pages');
  // So the keys scroll it as well.
  list.tabIndex = 0;
  for (const c of CHAPTERS) {
    const grid = el('ul');
    grid.append(...c.pages.map((p) => card(p, met.has(p.id))));
    list.append(el('h3', '', `${c.name} · ${c.pages.filter((p) => met.has(p.id)).length} of ${c.pages.length}`), grid);
  }
  panel.append(head, list);
  host.append(panel);
  back.focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
}
