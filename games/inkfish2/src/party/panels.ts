/** The screens over a round: the menu and the result. */
import { button, el } from '../ui/dom';
import { soundRows } from '../ui/soundPanel';
import type { PlayerCard } from './messages';
import { modeOf, type ModeId } from './modes';
import type { Voice } from './voice';

export function panel(host: HTMLElement, kind: string, label: string): { root: HTMLElement; box: HTMLElement; close(): void } {
  const p = el('div', `panel friends ${kind}`);
  const box = el('div', 'box');
  p.setAttribute('role', 'dialog');
  p.setAttribute('aria-label', label);
  p.append(box);
  host.append(p);
  return { root: p, box, close: () => p.remove() };
}
/** One button for each of these players. It takes two taps to take somebody out. */
export function removeRow(others: readonly PlayerCard[], remove: (id: number) => void): HTMLElement[] {
  return others.map((p) => {
    let sure = false;
    const b = button('', `Remove ${p.name}`, () => {
      if (!sure) {
        sure = true;
        return void (b.textContent = `Really remove ${p.name}?`);
      }
      remove(p.id);
      b.remove();
    });
    return b;
  });
}

/** `where`: what is being played, over the title. */
export function showMenu(host: HTMLElement, where: string, isHost: boolean, others: readonly PlayerCard[], voice: Pick<Voice, 'row' | 'mutes'>, on: { resume(): void; leave(): void; /** Ends the round for everybody. Only the host can. */ readonly other?: { readonly text: string; go(): void }; remove(id: number): void }): () => void {
  const { box, close } = panel(host, 'paused', 'Menu');
  const actions = el('div', 'actions');
  const resume = button('main', 'Keep playing', on.resume);
  actions.append(button('', 'Leave the round', on.leave), ...(on.other ? [button('', on.other.text, on.other.go)] : []), resume);
  const together = others.some((p) => !p.away);
  box.append(el('p', 'sub', where), el('h2', '', 'The sea goes on'), el('p', 'tip', together ? `Your friends play on while you look at this. If you leave the round, you stay in the room with them.${on.other ? ` “${on.other.text}” ends the round for everybody.` : ''}` : 'The sea does not stop while you look at this. If you leave the round, you stay in the room.'), actions, soundRows({ mutes: voice.mutes }), voice.row);
  if (isHost && others.length) {
    const list = el('div', 'actions others');
    list.append(...removeRow(others, on.remove));
    box.append(list);
  }
  resume.focus({ focusVisible: false } as FocusOptions);
  return close;
}

const ORDER = ['1st', '2nd', '3rd', '4th', '5th', '6th'] as const;
export interface Place { readonly name: string; readonly points: number; readonly place: number; readonly color: string; readonly you: boolean }
export function showResult(host: HTMLElement, mode: ModeId, places: readonly Place[], isHost: boolean, voices: HTMLElement, on: { again(): void; /** To the map, still in the room. */ room(): void }): () => void {
  const { box, close } = panel(host, 'result', 'Round over');
  const winners = places.filter((p) => p.place === 1);
  const last = modeOf(mode).lives > 0;
  const list = el('ol', 'places');
  list.append(...places.map((p) => {
    const li = el('li', p.you ? 'you' : '');
    const dot = el('i');
    dot.style.background = p.color;
    li.append(dot, el('span', '', p.name), el('b', '', last ? ORDER[p.place - 1]! : `${p.points} ${p.points === 1 ? 'point' : 'points'}`));
    return li;
  }));
  const actions = el('div', 'actions');
  // Nothing here leads out of the room: that is on the map, where it says so.
  if (isHost) actions.append(button('main', 'Play again', on.again), button('', 'Choose another map', on.room));
  else actions.append(button('main', 'Back to the map', on.room));
  box.append(el('p', 'sub', last ? 'Last fish swimming' : 'Round over'), el('h2', '', places.length === 1 ? 'Nice swim!' : winners.length > 1 ? 'A tie at the top!' : winners[0]?.you ? 'You win!' : `${winners[0]?.name ?? 'Nobody'} wins!`), list, actions, voices);
  if (!isHost) box.append(el('p', 'tip', 'You stay in the room. The host can start another round.'));
  return close;
}
