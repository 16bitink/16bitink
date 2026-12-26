/** The small window where you type a friend's room code. */
import { button, el } from '../ui/dom';
import { panel } from './panels';
import { isCode } from './rules';

const CODE_LONG = 5;
export const cleanCode = (raw: string): string => raw.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, CODE_LONG);

/** Opens it with `typed` in the field, the code of the last try. `closed` is called once, also after Join. Returns what closes it. */
export function showCode(host: HTMLElement, typed: string, on: { join(code: string): void; closed(): void }): () => void {
  const { root, box, close } = panel(host, 'codebox', 'Join with a code');
  root.setAttribute('aria-modal', 'true');
  let open = true;
  const shut = (): void => {
    if (!open) return;
    open = false;
    close();
    on.closed();
  };
  const field = el('input', 'code');
  Object.assign(field, { placeholder: 'ABCDE', maxLength: 12, autocomplete: 'off', spellcheck: false, autocapitalize: 'characters', enterKeyHint: 'go', value: typed });
  field.setAttribute('aria-label', 'Room code');
  const note = el('p', 'note bad');
  note.setAttribute('role', 'status');
  const join = button('main', 'Join', () => {
    const code = field.value;
    if (!isCode(code)) {
      note.textContent = 'A room code has 5 letters or digits.';
      return field.focus();
    }
    shut();
    on.join(code);
  });
  field.addEventListener('input', () => {
    field.value = cleanCode(field.value);
    note.textContent = '';
  });
  field.addEventListener('keydown', (e) => e.key === 'Enter' && join.click());
  root.addEventListener('keydown', (e) => e.key === 'Escape' && shut());
  // A tap beside the window closes it.
  root.addEventListener('click', (e) => e.target === root && shut());
  const actions = el('div', 'actions');
  actions.append(button('', 'Cancel', shut), join);
  box.append(el('h2', '', 'Got a code?'), el('p', 'tip', 'Type the 5 letters or digits your friend sent you.'), field, note, actions);
  // At once, or phones do not bring up the keyboard.
  field.focus();
  field.select();
  return shut;
}
