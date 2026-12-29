import { button, el } from '../ui/dom';
import { soundRows } from '../ui/soundPanel';

/** The sea stands still behind this. Returns what closes it. */
export function showSeaPause(host: HTMLElement, state: { readonly goal: string; readonly where: string; /** Pages found in the sea book, and how many there are. */ readonly pages: readonly [number, number] }, on: { resume(): void; book(): void; leave(): void; anew(): void }): () => void {
  const panel = el('div', 'panel paused');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Paused');
  const resume = button('main', 'Resume', on.resume);
  const choices = el('div', 'actions');
  /** Asked in the same box, and the safe answer comes first. */
  function ask(): void {
    const keep = button('main', 'Keep my fish', on.resume);
    const answers = el('div', 'actions');
    answers.append(keep, button('', 'Start a new fish', on.anew));
    box.replaceChildren(el('h2', '', 'Start again?'), el('p', '', 'You begin as a tiny fish. Your size, map, pearls and sea book start again too.'), answers);
    keep.focus({ focusVisible: false } as FocusOptions);
  }
  choices.append(resume, button('', `Sea book: ${state.pages[0]} of ${state.pages[1]}`, on.book), button('', 'Leave the sea', on.leave), button('', 'New fish', ask));
  box.append(el('p', 'sub', `Paused · ${state.where}`), el('h2', '', 'The Open Sea'));
  if (state.goal) box.append(el('p', 'goal', state.goal));
  box.append(choices, soundRows({ story: true }), el('p', 'tip', 'Your fish is saved. It wakes up at its coral home.'));
  panel.append(box);
  host.append(panel);
  resume.focus({ focusVisible: false } as FocusOptions);
  return () => panel.remove();
}
