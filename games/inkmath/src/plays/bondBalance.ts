import { CORAL_RED, SEA_INK } from '../art/draw';
import { INK, Pen } from '../art/pen';
import { formatNumber } from '../core/text';
import type { Feedback } from '../engine/jobRun';
import { canvasIn, el } from '../ui/dom';
import { numPad } from '../ui/numpad';
import { FONT } from '../ui/styles';
import type { Play } from './types';

/**
 * Bond Balance: a seesaw with the two sides of an equation in its pans. The
 * missing number goes in the box; with the model on, the beam tilts as you
 * type and sits level when both sides weigh the same.
 */
export const bondBalance: Play = ({ item, ui, demo, onAnswer }) => {
  const m = item.model;
  if (m.kind !== 'balance') throw new Error('bond-balance needs a balance model');
  const fmt = (n: number): string => formatNumber(n, ui.locale);
  let typed = '';
  let fb: Feedback | null = null;
  const live = m.show || demo;

  const value = (side: readonly (number | null)[], x: number | null): number | null => {
    const vals = side.map((v) => (v === null ? x : v));
    if (vals.some((v) => v === null)) return null;
    return side.length === 1 ? vals[0]! : m.op === '+' ? vals[0]! + vals[1]! : vals[0]! - vals[1]!;
  };
  const unknown = (): number | null => (fb ? (fb.right as number) : typed === '' ? null : Number(typed));

  const node = el('div', 'play');
  const stage = el('div', 'stage');
  const eq = el('div', 'equation');
  const note = el('p', 'note');
  const controls = el('div', 'controls');
  node.append(stage, eq, note, controls);

  const sideText = (side: readonly (number | null)[]): (string | HTMLElement)[] =>
    side.flatMap((v, i) => [i ? ` ${m.op === '+' ? '+' : '−'} ` : '', v === null ? el('span', 'box', [unknown() === null ? '?' : fmt(unknown()!)]) : fmt(v)]);

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    const pen = new Pen(ctx, 5, 0.5);
    const L = value(m.left, unknown());
    const R = value(m.right, unknown());
    const showTilt = (live || fb) && L !== null && R !== null;
    const diff = showTilt ? R! - L! : 0;
    const ang = Math.max(-0.2, Math.min(0.2, diff / Math.max(40, Math.abs(R ?? 100)) * 0.9));
    const cx = w / 2;
    const py = h * 0.6;
    // Pans hang 52 px either side of the beam's ends: keep them inside the stage.
    const arm = Math.max(60, Math.min(w / 2 - 62, 260));
    pen.fill([{ x: cx, y: py }, { x: cx - 26, y: h - 10 }, { x: cx + 26, y: h - 10 }], '#e9dcc0', 1);
    pen.closed([{ x: cx, y: py }, { x: cx - 26, y: h - 10 }, { x: cx + 26, y: h - 10 }], 2.2);
    const lx = cx - Math.cos(ang) * arm;
    const ly = py - Math.sin(ang) * arm;
    const rx = cx + Math.cos(ang) * arm;
    const ry = py + Math.sin(ang) * arm;
    pen.stroke([{ x: lx, y: ly }, { x: rx, y: ry }], 4);
    const pan = (x: number, y: number, text: string, colour: string): void => {
      pen.hair([{ x, y }, { x: x - 40, y: y + 34 }], 1.4);
      pen.hair([{ x, y }, { x: x + 40, y: y + 34 }], 1.4);
      pen.fill([{ x: x - 52, y: y + 34 }, { x: x + 52, y: y + 34 }, { x: x + 38, y: y + 50 }, { x: x - 38, y: y + 50 }], '#fffaf0', 1);
      pen.closed([{ x: x - 52, y: y + 34 }, { x: x + 52, y: y + 34 }, { x: x + 38, y: y + 50 }, { x: x - 38, y: y + 50 }], 2);
      ctx.font = `700 ${w < 500 ? 18 : 22}px ${FONT}`;
      ctx.fillStyle = colour;
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y + 26);
    };
    const show = (side: readonly (number | null)[]): string => side.map((v) => (v === null ? (unknown() === null ? '?' : fmt(unknown()!)) : fmt(v))).join(m.op === '+' ? ' + ' : ' − ');
    pan(lx, ly - 70, show(m.left), INK);
    pan(rx, ry - 70, show(m.right), INK);
    if (showTilt && diff === 0) {
      ctx.font = `700 20px ${FONT}`;
      ctx.fillStyle = SEA_INK;
      ctx.textAlign = 'center';
      ctx.fillText(ui.tx('play.balance.level'), cx, py - 18);
    } else if (fb && !fb.correct) pen.dot(cx, py, 5, CORAL_RED);
  };
  const canvas = canvasIn(stage, draw);
  const render = (): void => {
    eq.replaceChildren(...sideText(m.left), ' = ', ...sideText(m.right));
    const L = value(m.left, unknown());
    const R = value(m.right, unknown());
    note.textContent = live && L !== null && R !== null && !fb ? ui.tx(L === R ? 'play.balance.level' : L > R ? 'play.balance.heavy-left' : 'play.balance.heavy-right') : '';
    canvas.redraw();
  };

  if (!demo) {
    const pad = numPad(ui, (n) => onAnswer(n));
    pad.onChange((s) => {
      typed = s;
      render();
    });
    controls.append(pad.node);
  }
  render();

  const handle = {
    node,
    reveal(f: Feedback) {
      fb = f;
      controls.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
      render();
    },
    destroy: () => canvas.destroy(),
  };
  if (demo) queueMicrotask(() => handle.reveal({ correct: true, right: item.answer.value as number, explain: item.explain, praise: item.hint, model: m, item }));
  return handle;
};
