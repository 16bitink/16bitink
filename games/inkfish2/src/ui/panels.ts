import type { LevelDef } from '../levels/types';
import { button, el } from './dom';

export function pearlRow(found: readonly number[], total: number): HTMLElement {
  const row = el('div', 'pearlrow');
  row.setAttribute('aria-label', `${found.length} of ${total} pearls found`);
  for (let i = 0; i < total; i++) row.append(el('i', found.includes(i) ? 'found' : ''));
  return row;
}

/** Before a level: what to do, and what is new. */
export function showIntro(host: HTMLElement, level: LevelDef, onStart: () => void): void {
  const panel = el('div', 'panel intro');
  const box = el('div', 'box');
  const start = button('main', 'Swim', () => {
    panel.remove();
    onStart();
  });
  box.append(el('p', 'sub', `Level ${level.number}`), el('h2', '', level.name), el('p', '', level.brief), el('p', 'tip', level.tip), start);
  panel.append(box);
  host.append(panel);
  start.focus({ focusVisible: false } as FocusOptions);
}

/** After a level. `found` holds every pearl ever found here. */
export function showWin(host: HTMLElement, level: LevelDef, found: readonly number[], on: { next?: () => void; map(): void; again(): void }): void {
  const panel = el('div', 'panel win');
  const box = el('div', 'box');
  const missing = level.pearls.length - found.length;
  const line = missing ? `${missing} ${missing === 1 ? 'pearl is' : 'pearls are'} still hidden here.` : 'You found every pearl!';
  const actions = el('div', 'actions');
  if (on.next) actions.append(button('main', 'Next level', on.next));
  actions.append(button(on.next ? '' : 'main', 'Map', on.map), button('', 'Play again', on.again));
  box.append(el('p', 'sub', `Level ${level.number} complete`), el('h2', '', level.name), pearlRow(found, level.pearls.length), el('p', '', line), actions);
  panel.append(box);
  host.append(panel);
  actions.querySelector('button')?.focus({ focusVisible: false } as FocusOptions);
}
