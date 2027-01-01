/** How a level for a team ended. */
import { button, el } from '../ui/dom';
import { pearlRow } from '../ui/panels';
import { clockText } from '../party/hud';
import type { TeamEnd } from '../party/messages';
import type { ReadyRow } from '../party/ready';
import type { PartyFish } from '../party/rules';
import { pictureUrl } from '../engine/assets';
import { HUNTS } from './hunts';
import { COOP_LEVELS, titleOf, type CoopLevel } from './levels';

export interface TeamResultEvents { /** The host plays this one once more instead of the next, or the next after all. */ other?: (next: boolean) => void; /** To the map, still in the room. */ room(): void }
export function showTeamResult(host: HTMLElement, level: CoopLevel, end: TeamEnd, isHost: boolean, /** The fish you just won. */ prize: PartyFish | undefined, voices: HTMLElement, /** Another one is open to them. */ goesOn: boolean, ready: ReadyRow, on: TeamResultEvents): () => void {
  const panel = el('div', 'panel friends result');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', end.won ? 'Level complete' : level.hunt ? 'Everybody was eaten' : 'Everybody was caught');
  panel.append(box);
  host.append(panel);
  const last = level.number === (level.hunt ? HUNTS : COOP_LEVELS).length;
  const actions = el('div', 'actions');
  const kind = level.hunt ? 'hunt' : 'level';
  actions.append(ready.button);
  if (isHost && goesOn && on.other) {
    let next = true;
    const other = button('', 'Play this one again', () => {
      next = !next;
      other.textContent = next ? 'Play this one again' : `Go on to the next ${kind}`;
      on.other!(next);
    });
    actions.append(other);
  }
  actions.append(button('', isHost ? `Choose another ${kind}` : 'Back to the map', on.room));
  if (end.won) {
    const missing = level.pearls.length - end.pearls.length;
    const pearls = missing ? `${missing} hidden ${missing === 1 ? 'pearl is' : 'pearls are'} still down there.` : 'You found every hidden pearl!';
    box.append(el('p', 'sub', `${titleOf(level)} complete in ${clockText(end.seconds)}`), el('h2', '', 'You made it together!'), pearlRow(end.pearls, level.pearls.length), el('p', '', last ? `${pearls} ${level.hunt ? 'You finished the first chapter of the hunts.' : 'That was the last level for now.'} More are coming.` : goesOn ? pearls : `${pearls} The next ${level.hunt ? 'hunts' : 'levels'} are in the full game. They open for everybody when one of you has it.`));
  } else box.append(el('p', 'sub', `${titleOf(level)} · ${level.name}`), el('h2', '', level.hunt ? 'Everybody was eaten' : 'Everybody was caught'), el('p', '', level.hunt ? `While one of you is still swimming, the others come back. When your friend is eaten, keep away from ${level.quarry?.flowers ? 'the snap flowers' : 'the predators'} until they return.` : 'Keep one friend free, and the others can always be saved.'));
  if (prize) {
    const row = el('div', 'newfish');
    const img = el('img');
    img.src = pictureUrl(prize.shape);
    img.alt = '';
    row.append(img, el('b', '', `You won the ${prize.name}!`));
    box.append(row);
  }
  box.append(actions, ready.line, voices);
  return () => panel.remove();
}
