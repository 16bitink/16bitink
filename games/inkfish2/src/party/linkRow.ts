/** What the owner of a link can do with it: be told when somebody comes, or close it. */
import { button, el } from '../ui/dom';
import type { BellState } from '../net/bell';

export interface LinkView { readonly bell: BellState; readonly rings: boolean }
export interface LinkEvents {
  /** Turns messages on or off. Resolves to whether they are on now. */
  ring(on: boolean): Promise<boolean>;
  end(): Promise<void>;
}
const WHY: Readonly<Partial<Record<BellState, string>>> = {
  install: 'On an iPhone, messages need the game on your Home Screen. Tap Share, then Add to Home Screen, and open a room there.',
  blocked: 'Messages from this page are blocked. Allow notifications for it in your browser first.',
};
const SAID = 'This link works for 3 days, also when you leave.';

export function linkRow({ bell, rings }: LinkView, on: LinkEvents): HTMLElement {
  const row = el('div', 'linkrow');
  const text = el('p', 'tip', SAID);
  text.setAttribute('role', 'status');
  let ringing = rings;
  const notify = button('', '', () => {
    if (WHY[bell]) return void (text.textContent = WHY[bell]);
    notify.disabled = true;
    on.ring(!ringing).then((now) => {
      ringing = now;
      text.textContent = now ? 'You get a message when somebody comes, also when the game is closed.' : SAID;
    }).catch((err: unknown) => {
      console.warn('[inkfish2] messages', err);
      text.textContent = 'That did not work. Try again in a moment.';
    }).finally(() => {
      notify.disabled = false;
      show();
    });
  });
  const show = (): void => {
    notify.textContent = ringing ? 'Messages on' : 'Tell me when somebody joins';
    notify.setAttribute('aria-pressed', String(ringing));
  };
  let sure = false;
  const end = button('', 'Close the link', () => {
    if (!sure) {
      sure = true;
      end.textContent = 'Really close it?';
      return;
    }
    end.disabled = true;
    on.end().then(() => {
      row.replaceChildren(text);
      text.textContent = 'The link is closed. Once you leave, nobody can come back here.';
    }).catch(() => {
      end.disabled = false;
      text.textContent = 'That did not work. Try again in a moment.';
    });
  });
  show();
  const actions = el('div', 'actions');
  if (bell !== 'no') actions.append(notify);
  actions.append(end);
  row.append(text, actions);
  return row;
}
