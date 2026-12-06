import { button, el, type Ui } from './dom';

/**
 * The number pad: 1-9, 0, rub out and Check. Keys are 64 px tall on a phone
 * (the floor is 56), digits 28 px. Typing never submits; Check does.
 */
export interface NumPad {
  readonly node: HTMLElement;
  value(): number | null;
  set(text: string): void;
  onChange(fn: (text: string) => void): void;
  setEnabled(on: boolean): void;
}

export function numPad(ui: Ui, onCheck: (n: number) => void, maxDigits = 4): NumPad {
  let text = '';
  let listeners: ((s: string) => void)[] = [];
  const show = el('div', 'pad-show', ['']);
  const update = (): void => {
    show.textContent = text === '' ? ' ' : text;
    show.classList.toggle('empty', text === '');
    check.disabled = text === '';
    listeners.forEach((f) => f(text));
  };
  const press = (d: string): void => {
    if (text.length >= maxDigits) return;
    text = text === '0' ? d : text + d;
    update();
  };
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => button('key', d, () => press(d)));
  const back = button('key back', '⌫', () => {
    text = text.slice(0, -1);
    update();
  }, { aria: ui.tx('ui.undo') });
  const zero = button('key', '0', () => press('0'));
  const check = button('key check', ui.tx('ui.check'), () => {
    if (text !== '') onCheck(Number(text));
  });
  const grid = el('div', 'pad-keys', [...keys, back, zero, check]);
  const node = el('div', 'numpad', [show, grid]);
  const onKey = (e: KeyboardEvent): void => {
    if (!node.isConnected) return window.removeEventListener('keydown', onKey);
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') back.click();
    else if (e.key === 'Enter') check.click();
  };
  window.addEventListener('keydown', onKey);
  update();
  return {
    node,
    value: () => (text === '' ? null : Number(text)),
    set(s) {
      text = s;
      update();
    },
    onChange(fn) {
      listeners = [...listeners, fn];
    },
    setEnabled(on) {
      node.classList.toggle('off', !on);
      for (const b of node.querySelectorAll('button')) b.disabled = !on || (b === check && text === '');
    },
  };
}
