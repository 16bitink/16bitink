import type { LevelDef } from '../levels/types';
import { ABILITIES, type AbilityId, type Owned } from '../logic/evolve';
import { iconOf } from './cards';
import type { MissionPart } from '../logic/mission';
import { button, el } from './dom';
import { picOf } from './finds';
import { soundRows } from './soundPanel';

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
  /** The job in pictures. Empty once there is nothing left to do. */
  readonly mission: readonly MissionPart[];
  /** Pearls that are yours already or were found on this visit. */
  readonly found: readonly number[];
  readonly own: Owned;
  /** The goal is met and the level is saved already. */
  readonly finished: boolean;
}
/** What to look for, each with its picture. */
function missionRow(parts: readonly MissionPart[]): HTMLElement {
  const row = el('ul', 'mission');
  row.setAttribute('aria-label', 'Your mission');
  row.append(...parts.map(({ pic, text }) => {
    const item = el('li');
    const img = el('img');
    img.src = picOf(pic);
    img.alt = '';
    item.append(img, el('span', '', text));
    return item;
  }));
  return row;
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
  box.append(el('p', 'sub', `Paused · Level ${level.number}`), el('h2', '', level.name));
  if (state.mission.length && !state.finished) box.append(missionRow(state.mission));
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
  box.append(choices, soundRows(), el('p', 'tip', state.finished ? 'This level is finished, and your pearls are saved.' : 'Leave now, and this level starts over next time.'));
  panel.append(box);
  host.append(panel);
  resume.focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
}

/** Buttons of the lost card wait this long: the thumb may still be on Dash. */
const HANDS_OFF = 600;
/** No lives left: from the beginning, or back to the map. */
export function showLost(host: HTMLElement, level: LevelDef, state: { readonly step: number; readonly goal: string; readonly finished: boolean }, on: { again(): void; map(): void }): void {
  const panel = el('div', 'panel lost');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Out of lives');
  const again = button('main', 'Try again', on.again);
  const map = button('', 'Level map', on.map);
  const actions = el('div', 'actions');
  actions.append(again, map);
  again.disabled = map.disabled = true;
  box.append(el('p', 'sub', `Level ${level.number}: ${level.name}`), el('h2', '', 'Out of lives'), el('p', '', `You reached size ${state.step} of ${level.full}.`));
  if (state.goal) box.append(el('p', 'goal', state.goal));
  if (state.finished) box.append(el('p', 'tip', 'This level is finished, and your pearls are saved.'));
  box.append(actions);
  panel.append(box);
  host.append(panel);
  setTimeout(() => {
    again.disabled = map.disabled = false;
    if (panel.isConnected) again.focus({ focusVisible: false } as FocusOptions);
  }, HANDS_OFF);
}

export interface WinChoices { next?: () => void; /** The free part ends here. */ beyond?: () => void; map(): void; stay(): void }
/** The goal is met. Shown every time, and you can always stay. `found` holds every pearl ever found here. */
export function showWin(host: HTMLElement, level: LevelDef, found: readonly number[], on: WinChoices): void {
  const panel = el('div', 'panel win');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Level complete');
  const missing = level.pearls.length - found.length;
  const line = missing ? `${missing} ${missing === 1 ? 'pearl is' : 'pearls are'} still hidden here. Stay and look for ${missing === 1 ? 'it' : 'them'}?` : 'You found every pearl!';
  const actions = el('div', 'actions');
  const stay = button('stay', 'Keep exploring', () => {
    panel.remove();
    on.stay();
  });
  actions.append(on.next ? button('main', 'Next level', on.next) : on.beyond ? button('main', 'What lies beyond', on.beyond) : button('main', 'Level map', on.map), stay);
  if (on.next || on.beyond) actions.append(button('', 'Level map', on.map));
  box.append(el('p', 'sub', `Level ${level.number} complete`), el('h2', '', level.name), pearlRow(found, level.pearls.length), el('p', '', line), actions);
  panel.append(box);
  host.append(panel);
  actions.querySelector('button')?.focus({ focusVisible: false } as FocusOptions);
}
