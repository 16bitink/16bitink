import { artNode } from '../art/manifest';
import type { Feedback } from '../engine/jobRun';
import { button, el } from '../ui/dom';
import type { Play } from './types';

const PLACES = 3;
const digit = (n: number, p: number): number => Math.floor(n / 10 ** p) % 10;

/**
 * Column Workshop: the column method on the coral crane's workbench. Ones first;
 * when a column makes 10 or more, the crane swaps 10 ones for a ten (carries it
 * up); when a top digit is too small, the crane breaks a ten into 10 ones. With
 * the model on, the crane glows when it's needed and a digit can't go in before it.
 */
export const columnWorkshop: Play = ({ item, ui, demo, onAnswer }) => {
  const m = item.model;
  if (m.kind !== 'column') throw new Error('column-workshop needs a column model');
  const add = m.op === '+';
  const guided = m.show || demo;
  const top = Array.from({ length: PLACES }, (_, p) => digit(m.top, p));
  const bot = Array.from({ length: PLACES }, (_, p) => digit(m.bottom, p));
  const topWidth = String(m.top).length;
  const botWidth = String(m.bottom).length;

  let topNow = [...top];
  let carry = Array<number>(PLACES + 1).fill(0);
  let ans: (number | null)[] = Array<number | null>(PLACES).fill(null);
  let active = 0;
  let fb: Feedback | null = null;

  const node = el('div', 'play');
  const grid = el('div', 'stage');
  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = `0.6fr repeat(${PLACES}, 1fr)`;
  grid.style.alignItems = 'center';
  grid.style.alignContent = 'space-evenly';
  grid.style.justifyItems = 'center';
  grid.style.padding = '4px 10px';
  grid.style.gridAutoRows = 'min-content';
  const note = el('p', 'note');
  const controls = el('div', 'controls');
  node.append(grid, note, controls);

  const needsCrane = (p: number): boolean => {
    if (p >= PLACES - 1) return false;
    if (add) return top[p]! + bot[p]! + carry[p]! >= 10 && carry[p + 1] === 0;
    return topNow[p]! < bot[p]!;
  };
  const craneKey = (p: number): string => {
    if (add) return p === 0 ? 'play.col.exchange' : 'play.col.exchange-tens';
    return p === 0 && topNow[1] === 0 ? 'play.col.break-hundred' : p === 0 ? 'play.col.break' : 'play.col.break-hundred';
  };
  const useCrane = (): void => {
    const p = active;
    if (!needsCrane(p)) return;
    if (add) carry = carry.map((c, i) => (i === p + 1 ? 1 : c));
    else if (p === 0 && topNow[1] === 0) topNow = topNow.map((d, i) => (i === 2 ? d - 1 : i === 1 ? d + 10 : d));
    else topNow = topNow.map((d, i) => (i === p + 1 ? d - 1 : i === p ? d + 10 : d));
    note.textContent = '';
    render();
  };

  const cell = (content: string, cls = ''): HTMLElement => {
    const c = el('div', cls, [content]);
    c.style.fontWeight = '700';
    return c;
  };

  const render = (): void => {
    grid.replaceChildren();
    // Row: place names
    grid.append(cell(''));
    for (let p = PLACES - 1; p >= 0; p--) {
      const c = cell(ui.tx(['play.ones', 'play.tens', 'play.hundreds'][p]!), 'small');
      c.style.color = '#2f7f8f';
      grid.append(c);
    }
    // Row: carried tens (adding) or the new top digits after an exchange (taking away)
    grid.append(cell(''));
    for (let p = PLACES - 1; p >= 0; p--) {
      const text = add ? (carry[p] ? '1' : '') : topNow[p] !== top[p] ? String(topNow[p]) : '';
      const c = cell(text);
      c.style.color = '#e0674f';
      c.style.fontSize = '22px';
      c.style.minHeight = '20px';
      grid.append(c);
    }
    // Row: the top number
    grid.append(cell(''));
    for (let p = PLACES - 1; p >= 0; p--) {
      const c = cell(p < topWidth ? String(top[p]) : '\u00a0');
      c.style.fontSize = '26px';
      if (!add && topNow[p] !== top[p]) c.style.textDecoration = 'line-through';
      grid.append(c);
    }
    // Row: the sign and the bottom number, underlined
    const sign = cell(add ? '+' : '−');
    sign.style.fontSize = '26px';
    grid.append(sign);
    for (let p = PLACES - 1; p >= 0; p--) {
      const c = cell(p < botWidth ? String(bot[p]) : '\u00a0');
      c.style.fontSize = '26px';
      c.style.borderBottom = '4px solid #1b1a1f';
      c.style.width = '100%';
      c.style.textAlign = 'center';
      grid.append(c);
    }
    sign.style.borderBottom = '4px solid #1b1a1f';
    sign.style.width = '100%';
    sign.style.textAlign = 'center';
    // Row: the answer boxes (tap one to fill it)
    grid.append(cell(''));
    for (let p = PLACES - 1; p >= 0; p--) {
      const v = ans[p];
      const b = button(`key${p === active && !fb ? ' on' : ''}`, v === null ? '' : String(v), () => {
        if (fb) return;
        active = p;
        render();
      });
      b.style.width = '100%';
      b.style.maxWidth = '84px';
      b.style.marginTop = '4px';
      b.style.minHeight = '48px';
      grid.append(b);
    }
    crane.hidden = add ? active >= PLACES - 1 : false;
    crane.replaceChildren(craneIcon, ui.tx(craneKey(active)));
    crane.disabled = !needsCrane(active) || fb !== null;
    crane.classList.toggle('hot', guided && needsCrane(active) && !fb);
    check.disabled = ans[0] === null || fb !== null;
  };

  const type = (d: number): void => {
    if (fb) return;
    if (guided && needsCrane(active)) {
      note.textContent = ui.tx(add ? 'play.col.carry-first' : 'play.col.need-crane');
      return;
    }
    ans = ans.map((v, i) => (i === active ? d : v));
    if (active < PLACES - 1) active++;
    render();
  };

  const craneIcon = artNode('crane-hook', 'crane-ico');
  craneIcon.style.width = '32px';
  craneIcon.style.height = '32px';
  craneIcon.style.display = 'inline-block';
  craneIcon.style.verticalAlign = 'middle';
  craneIcon.style.marginRight = '8px';
  const crane = button('crane', '', useCrane);
  const check = button('key check', ui.tx('ui.check'), () => onAnswer(ans.reduce<number>((s, v, p) => s + (v ?? 0) * 10 ** p, 0)));
  if (!demo) {
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => button('key', String(d), () => type(d)));
    const back = button('key back', '⌫', () => {
      if (fb) return;
      const p = ans[active] === null && active > 0 ? active - 1 : active;
      ans = ans.map((v, i) => (i === p ? null : v));
      active = p;
      render();
    }, { aria: ui.tx('ui.undo') });
    controls.append(crane, el('div', 'numpad', [el('div', 'pad-keys', [...keys, back, button('key', '0', () => type(0)), check])]));
  }
  render();

  /** The worked answer: every exchange made, every digit in. */
  const solve = (): void => {
    topNow = [...top];
    carry = Array<number>(PLACES + 1).fill(0);
    const result = add ? m.top + m.bottom : m.top - m.bottom;
    for (let p = 0; p < PLACES; p++) {
      if (add && top[p]! + bot[p]! + carry[p]! >= 10) carry[p + 1] = 1;
      if (!add && topNow[p]! < bot[p]!) {
        if (topNow[p + 1] === 0) topNow = topNow.map((d, i) => (i === p + 2 ? d - 1 : i === p + 1 ? d + 10 : d));
        topNow = topNow.map((d, i) => (i === p + 1 ? d - 1 : i === p ? d + 10 : d));
      }
    }
    const width = String(result).length;
    ans = ans.map((_, p) => (p < width ? digit(result, p) : null));
  };

  const onKey = (e: KeyboardEvent): void => {
    if (!node.isConnected) return window.removeEventListener('keydown', onKey);
    if (demo) return;
    if (/^[0-9]$/.test(e.key)) type(Number(e.key));
    else if (e.key === 'Backspace') controls.querySelector<HTMLButtonElement>('.back')?.click();
    else if (e.key === 'Enter' && !check.disabled) check.click();
  };
  window.addEventListener('keydown', onKey);

  const handle = {
    node,
    reveal(f: Feedback) {
      solve();
      fb = f;
      render();
    },
    destroy: () => window.removeEventListener('keydown', onKey),
  };
  if (demo) queueMicrotask(() => handle.reveal({ correct: true, right: item.answer.value as number, explain: item.explain, praise: item.hint, model: m, item }));
  return handle;
};
