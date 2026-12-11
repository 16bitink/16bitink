import { SPEAKERS, type SceneLine } from '../app/scenes';
import { button, h } from './dom';

/** A scene dialog: portrait + line, Next / Skip. Resolves when done. */
export function showDialog(root: HTMLElement, lines: readonly SceneLine[]): Promise<void> {
  return new Promise((resolve) => {
    let i = 0;
    const portrait = h('div', 'is-portrait');
    const name = h('div', 'is-sub');
    const text = h('p');
    const box = h('div', 'is-dialog', '', [portrait, h('div', '', '', [name, text, h('div', 'is-row', '', [button('is-primary', 'Next', () => next()), button('is-small', 'Skip', () => done())])])]);
    const keys = (e: KeyboardEvent): void => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        e.preventDefault();
        next();
      }
      if (e.code === 'Escape') done();
    };
    const show = (): void => {
      const l = lines[i]!;
      const sp = SPEAKERS[l.who];
      portrait.textContent = sp.letter;
      portrait.style.background = sp.colour;
      portrait.style.color = l.who === 'flint' ? '#1b1712' : '#faf6ec';
      name.textContent = sp.name;
      text.textContent = l.text;
    };
    const next = (): void => {
      if (++i >= lines.length) return done();
      show();
    };
    const done = (): void => {
      removeEventListener('keydown', keys, true);
      box.remove();
      resolve();
    };
    addEventListener('keydown', keys, true);
    root.appendChild(box);
    show();
  });
}
