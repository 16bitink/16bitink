import { SEA_INK } from '../art/draw';
import { INK, Pen } from '../art/pen';
import { formatNumber } from '../core/text';
import type { Feedback } from '../engine/jobRun';
import { button, canvasIn, el } from '../ui/dom';
import type { Play } from './types';

/**
 * Sort the Shells: Bubbles' shells carry numbers. Compare two with < > =, or
 * tap them into order on the shelf. The model draws each number's hundreds,
 * tens and ones as bars under its shell, so bigger looks bigger.
 */
export const sortShells: Play = ({ item, ui, demo, onAnswer }) => {
  const m = item.model;
  if (m.kind !== 'shells') throw new Error('sort-shells needs a shells model');
  const a = item.answer;
  const fmt = (n: number): string => formatNumber(n, ui.locale);
  let fb: Feedback | null = null;
  let sign: string | null = null;
  let order: number[] = [];
  const showModel = (): boolean => m.show || demo || fb !== null;

  const node = el('div', 'play');
  const shelf = el('div', 'stage');
  shelf.style.display = 'flex';
  shelf.style.alignItems = 'center';
  shelf.style.justifyContent = 'center';
  shelf.style.gap = '10px';
  shelf.style.padding = '10px';
  const note = el('p', 'note');
  const controls = el('div', 'controls');
  node.append(shelf, note, controls);
  const destroyers: (() => void)[] = [];

  /** A shell with its number, and (with the model) bars for hundreds, tens and ones. */
  const shell = (n: number, onTap?: () => void, picked = false): HTMLElement => {
    const card = el('button', `card${picked ? ' sel' : ''}`, [el('b', '', [fmt(n)])]);
    card.style.fontSize = '30px';
    card.style.minWidth = '96px';
    card.style.minHeight = '96px';
    card.style.borderRadius = '50% 50% 18px 18px';
    if (onTap) card.addEventListener('click', onTap);
    else card.disabled = true;
    if (showModel()) {
      const bars = el('div', '');
      bars.style.width = '84px';
      bars.style.height = '64px';
      card.append(bars);
      const c = canvasIn(bars, (ctx, w, h) => {
        const pen = new Pen(ctx, n, 0.4);
        const hs = Math.floor(n / 100);
        const ts = Math.floor((n % 100) / 10);
        const os = n % 10;
        const unit = Math.min(6, (h - 6) / 10);
        let x = 2;
        for (let i = 0; i < hs; i++, x += 7) pen.fill([{ x, y: h - 10 * unit }, { x: x + 5, y: h - 10 * unit }, { x: x + 5, y: h }, { x, y: h }], SEA_INK, 1);
        x += 3;
        for (let i = 0; i < ts; i++, x += 3.5) pen.fill([{ x, y: h - unit * 10 * 0.45 }, { x: x + 2.2, y: h - unit * 10 * 0.45 }, { x: x + 2.2, y: h }, { x, y: h }], INK, 0.8);
        x += 3;
        for (let i = 0; i < os; i++) pen.dot(x + (i % 3) * 4, h - 3 - Math.floor(i / 3) * 4, 1.6);
        void w;
      });
      destroyers.push(c.destroy);
    }
    return card;
  };

  const render = (): void => {
    shelf.replaceChildren();
    if (a.kind === 'choice') {
      const [x, y] = m.numbers;
      const gapText = fb ? String(fb.right) : (sign ?? '?');
      const gap = el('div', 'equation', [el('span', 'box', [gapText])]);
      shelf.append(shell(x!), gap, shell(y!));
      return;
    }
    if (a.kind === 'ordering') {
      const picked = fb ? (fb.right as number[]) : order;
      const left = m.numbers.filter((n) => !picked.includes(n));
      const top = el('div', 'row center', left.map((n) => shell(n, fb ? undefined : () => {
        order = [...order, n];
        render();
        check.disabled = order.length !== m.numbers.length;
      })));
      const slots = el('div', 'row center', picked.map((n, i) => shell(n, fb ? undefined : () => {
        order = order.slice(0, i);
        render();
        check.disabled = true;
      }, true)));
      shelf.style.flexDirection = 'column';
      shelf.append(top, slots);
    }
  };

  const check = button('primary', ui.tx('ui.check'), () => {
    if (a.kind === 'ordering') onAnswer(order);
    else if (sign) onAnswer(sign);
  });
  check.disabled = true;

  if (!demo) {
    if (a.kind === 'choice') {
      const signs = a.options.map((o) => button('', o, () => {
        sign = o;
        signs.forEach((b) => b.classList.toggle('on', b.textContent === o));
        check.disabled = false;
        render();
      }));
      controls.append(el('div', 'signs', signs), check);
    } else {
      note.textContent = ui.tx('play.shells.pick');
      controls.append(check);
    }
  }
  render();

  const handle = {
    node,
    reveal(f: Feedback) {
      fb = f;
      controls.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
      render();
    },
    destroy: () => destroyers.forEach((d) => d()),
  };
  if (demo) queueMicrotask(() => handle.reveal({ correct: true, right: a.value as string, explain: item.explain, praise: item.hint, model: m, item }));
  return handle;
};
