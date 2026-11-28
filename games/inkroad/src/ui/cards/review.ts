import { esc } from '../dom';
import { monthName, seasonLine, shownYear } from '../format';
import { officeHasContent } from '../officeParts';
import type { UiEnv } from '../types';
import { panesHtml, type Pane } from './panes';
import { complaintsHtml, ledgerHtml, scoreHtml, seasonBooks } from './reviewParts';
import { cardHtml } from './shell';

export const LAST_SEASON = 3;
/** The way to the Office from a card that covers the rail's button. */
export const officeButton = (env: UiEnv): string => (officeHasContent(env) ? '<button class="btn big" data-act="office">Office</button>' : '');
const OFFICE_HINT = 'Prices and policies are in the Office.';

/** The night review: only what happened (books, approval, complaints). The controls live in the Office. */
export function reviewCard(env: UiEnv, tab = 0, hint = false): string {
  const { city } = env;
  const last = city.season === LAST_SEASON;
  const books = `The books, ${monthName(city.month - 2)} to ${monthName(city.month)}`;
  const panes: Pane[] = [
    { id: 'books', label: 'Books', col: 0, html: ledgerHtml(seasonBooks(city), books, city.capital) },
    { id: 'approval', label: 'Approval', col: 0, html: scoreHtml(env) },
    { id: 'complaints', label: 'Complaints', col: 1, html: complaintsHtml(env) },
  ];
  const note = hint && officeHasContent(env) ? `<p class="small dim">${OFFICE_HINT}</p>` : '';
  return cardHtml({
    title: 'Night review', sub: seasonLine(shownYear(city), city.season), cls: 'review twocol',
    body: panesHtml(panes, env.phone, tab) + note,
    foot: `<span class="grow small dim">${esc(`Goal: ${city.goal.text}`)}</span>${officeButton(env)}<button class="btn go big" data-act="next">${last ? 'Finish the year' : 'Next season'}</button>`,
  });
}
