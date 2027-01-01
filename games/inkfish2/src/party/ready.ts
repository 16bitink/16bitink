/** A round starts once everybody has pressed Ready, the host too. */
import { button, el } from '../ui/dom';
import type { PlayerCard } from './messages';

/** Whoever is in a level of their own does not hold the others up. */
export const presentOf = (players: readonly PlayerCard[]): readonly PlayerCard[] => players.filter((p) => !p.away);
const names = (all: readonly PlayerCard[]): string => (all.length === 1 ? all[0]!.name : `${all.length} friends`);

/** What is still missing. Empty while there is nobody to wait for. */
export function readyLine(players: readonly PlayerCard[], you: number): string {
  const here = presentOf(players);
  if (here.length < 2) return '';
  const others = here.filter((p) => p.id !== you);
  const slow = others.filter((p) => !p.ready);
  if (here.some((p) => p.id === you && p.ready)) return slow.length ? `Waiting for ${names(slow)}…` : 'Here we go!';
  const quick = others.filter((p) => p.ready);
  if (!quick.length) return 'It starts when everybody is ready.';
  return slow.length ? `${quick.length} of ${here.length} are ready.` : `${names(quick)} ${quick.length === 1 ? 'is' : 'are'} ready and waiting for you.`;
}

export interface ReadyRow { readonly button: HTMLButtonElement; readonly line: HTMLElement; /** `text`: what you get ready for. */ update(players: readonly PlayerCard[], you: number, text: string): void }
/** The button on a result screen. `alone`: what it does with nobody else there, where that works. */
export function makeReadyRow(say: (on: boolean) => void, alone?: { readonly text: string; go(): void }): ReadyRow {
  let press: () => void = () => undefined;
  const b = button('main ready', '', () => press());
  const line = el('p', 'tip');
  line.setAttribute('role', 'status');
  return {
    button: b, line,
    update(players, you, text) {
      const friends = presentOf(players).length > 1;
      const on = players.some((p) => p.id === you && p.ready);
      press = friends ? () => say(!on) : () => alone?.go();
      b.textContent = friends ? (on ? 'You are ready' : text) : alone?.text ?? 'Waiting for friends…';
      b.disabled = !friends && !alone;
      b.classList.toggle('on', friends && on);
      if (friends) b.setAttribute('aria-pressed', String(on));
      else b.removeAttribute('aria-pressed');
      line.textContent = readyLine(players, you);
    },
  };
}
