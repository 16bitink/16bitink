/** How a level for a team ended. */
import { button, el } from '../ui/dom';
import { pearlRow } from '../ui/panels';
import { clockText } from '../party/hud';
import type { TeamEnd } from '../party/messages';
import type { PartyFish } from '../party/rules';
import { pictureUrl } from '../engine/assets';
import { COOP_LEVELS, type CoopLevel } from './levels';

export interface TeamResultEvents { /** The host goes on to the next level. Left out where the full game begins. */ next?: () => void; again(): void; /** To the map, still in the room. */ room(): void }
export function showTeamResult(host: HTMLElement, level: CoopLevel, end: TeamEnd, isHost: boolean, /** The fish you just won. */ prize: PartyFish | undefined, voices: HTMLElement, on: TeamResultEvents): () => void {
  const panel = el('div', 'panel friends result');
  const box = el('div', 'box');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', end.won ? 'Level complete' : 'Everybody was caught');
  panel.append(box);
  host.append(panel);
  const last = level.number === COOP_LEVELS.length;
  const actions = el('div', 'actions');
  if (isHost) {
    const next = end.won ? on.next : undefined;
    if (next) actions.append(button('main', 'Next level', next));
    actions.append(button(next ? '' : 'main', end.won ? 'Play again' : 'Try again', on.again), button('', 'Choose another level', on.room));
  } else actions.append(button('main', 'Back to the map', on.room));
  if (end.won) {
    const missing = level.pearls.length - end.pearls.length;
    const pearls = missing ? `${missing} hidden ${missing === 1 ? 'pearl is' : 'pearls are'} still down there.` : 'You found every hidden pearl!';
    box.append(el('p', 'sub', `Level ${level.number} complete in ${clockText(end.seconds)}`), el('h2', '', 'You made it together!'), pearlRow(end.pearls, level.pearls.length), el('p', '', last ? `${pearls} That was the last level for now. More are coming.` : on.next ? pearls : `${pearls} The next levels are in the full game. They open for everybody when one of you has it.`));
  } else box.append(el('p', 'sub', `Level ${level.number} · ${level.name}`), el('h2', '', 'Everybody was caught'), el('p', '', 'Keep one friend free, and the others can always be saved.'));
  if (prize) {
    const row = el('div', 'newfish');
    const img = el('img');
    img.src = pictureUrl(prize.shape);
    img.alt = '';
    row.append(img, el('b', '', `You won the ${prize.name}!`));
    box.append(row);
  }
  box.append(actions, voices);
  if (!isHost) box.append(el('p', 'tip', 'You stay in the room. The host chooses what comes next.'));
  return () => panel.remove();
}
