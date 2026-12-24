import type { LevelDef } from '../levels/types';
import { ABILITIES, type AbilityId, type Owned } from '../logic/evolve';
import { iconOf } from './cards';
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

export interface PauseState {
  /** What is left to do. Empty when growing is all there is. */
  readonly goal: string;
  /** Pearls that are yours already or were found on this visit. */
  readonly found: readonly number[];
  readonly own: Owned;
}
/** The game stands still behind this. Returns what closes it. */
export function showPause(host: HTMLElement, level: LevelDef, state: PauseState, on: { resume(): void; again(): void; map(): void }): () => void {
  const panel = el('div', 'panel paused');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Paused');
  const resume = button('main', 'Resume', on.resume);
  const choices = el('div', 'actions');
  choices.append(resume, button('', 'Start again', on.again), button('', 'Level map', on.map));
  box.append(el('p', 'sub', 'Paused'), el('h2', '', level.name), el('p', '', level.brief));
  if (state.goal) box.append(el('p', 'goal', state.goal));
  box.append(pearlRow(state.found, level.pearls.length));
  const mine = (Object.keys(state.own) as AbilityId[]).filter((k) => state.own[k]);
  if (mine.length) {
    const list = el('ul', 'mine');
    list.append(...mine.map((k) => {
      const item = el('li');
      const img = el('img');
      img.src = iconOf(k);
      img.alt = '';
      item.append(img, state.own[k] > 1 ? `${ABILITIES[k].name} ×${state.own[k]}` : ABILITIES[k].name);
      return item;
    }));
    box.append(list);
  }
  box.append(choices, el('p', 'tip', 'Leave now, and this level starts over next time.'));
  panel.append(box);
  host.append(panel);
  resume.focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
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
