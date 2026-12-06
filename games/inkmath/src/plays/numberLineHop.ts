import { fish, GOLD, SEA_INK, CORAL_RED } from '../art/draw';
import { INK, Pen } from '../art/pen';
import { formatNumber } from '../core/text';
import type { Given } from '../core/types';
import type { Feedback } from '../engine/jobRun';
import { button, canvasIn, el } from '../ui/dom';
import { numPad } from '../ui/numpad';
import { FONT } from '../ui/styles';
import type { Play } from './types';

/**
 * Number-line Hop: a fish on a number line. Counting fills the gap in a run of
 * hops; adding and taking away is hopping (+1, +10, +100) and landing; estimating
 * is putting the fish where a number lives. The line, the hops and the labels are the model.
 */
export const numberLineHop: Play = ({ item, ui, demo, onAnswer }) => {
  const m = item.model;
  if (m.kind !== 'line') throw new Error('number-line-hop needs a line model');
  const a = item.answer;
  const fmt = (n: number): string => formatNumber(n, ui.locale);
  const hopUnit = m.hops && m.hops.length ? Math.abs(m.hops[0]!) / (a.kind === 'number' && a.input === 'hops' && m.hops.length === 1 ? Math.abs(m.hops[0]!) : 1) : 1;

  let typed = '';
  let fishAt: number | null = m.start ?? null;
  let hopsDone: number[] = [];
  let placed: number | null = null;
  let chosen: string | null = null;
  let fb: Feedback | null = null;
  let showModel = m.show || demo;

  const node = el('div', 'play');
  const stage = el('div', 'stage');
  const controls = el('div', 'controls');
  const note = el('p', 'note');
  node.append(stage, note, controls);

  const geom = (w: number) => {
    const pad = Math.max(28, w * 0.07);
    const x = (v: number): number => pad + ((v - m.from) / (m.to - m.from)) * (w - pad * 2);
    const v = (px: number): number => m.from + ((px - pad) / (w - pad * 2)) * (m.to - m.from);
    return { x, v, pad };
  };

  const label = (ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color = INK, bold = true): void => {
    ctx.save();
    ctx.font = `${bold ? 700 : 400} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
    ctx.restore();
  };

  const arc = (pen: Pen, x1: number, x2: number, y: number, text: string, color: string): void => {
    const mid = (x1 + x2) / 2;
    const hgt = Math.min(46, Math.max(14, Math.abs(x2 - x1) * 0.5));
    const pts = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12;
      return { x: x1 + (x2 - x1) * t, y: y - Math.sin(Math.PI * t) * hgt };
    });
    pen.stroke(pts, 2, color, 0.9, false);
    if (text) label(pen.ctx, text, mid, y - hgt - 10, 14, color);
  };

  const draw = (ctx: CanvasRenderingContext2D, w: number, h: number): void => {
    const pen = new Pen(ctx, 7, 0.6);
    const { x, v } = geom(w);
    const ly = Math.round(h * 0.66);
    const big = w < 500 ? 18 : 22;

    // Counting: a run of hops with one gap. Without the model, just the numbers in a row.
    if (m.terms) {
      const terms = m.terms;
      const pos = (i: number): number => (showModel ? x(terms[i] ?? m.from + ((m.to - m.from) * i) / (terms.length - 1)) : (w / (terms.length + 1)) * (i + 1));
      const seq = terms.map((t, i) => t ?? (m.from <= m.to ? m.from + (m.to - m.from) * 0 : 0) + (i === 0 ? 0 : 0));
      if (showModel) {
        pen.stroke([{ x: x(m.from) - 18, y: ly }, { x: x(m.to) + 18, y: ly }], 2.4);
        for (let t = m.from; t <= m.to; t += m.tick) pen.stroke([{ x: x(t), y: ly - 9 }, { x: x(t), y: ly + 9 }], 2);
      }
      const gapIndex = terms.indexOf(null);
      const known = terms.filter((t): t is number => t !== null);
      const step = known.length > 1 ? (known[1]! - known[0]!) / (terms.indexOf(known[1]!) - terms.indexOf(known[0]!)) : m.tick;
      const values = terms.map((t, i) => t ?? known[0]! + step * (i - terms.indexOf(known[0]!)));
      void seq;
      values.forEach((val, i) => {
        const px = showModel ? x(val) : pos(i);
        const py = showModel ? ly - 58 : h * 0.5;
        if (showModel && i > 0) arc(pen, x(values[i - 1]!), px, ly - 12, '', SEA_INK);
        const isGap = i === gapIndex;
        const r = w < 500 ? 25 : 30;
        ctx.save();
        ctx.fillStyle = isGap ? (fb ? (fb.correct ? '#dff0d8' : '#fde9b8') : '#fff') : '#fffaf0';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        pen.circle(px, py, r, isGap ? 2.6 : 1.8, isGap ? CORAL_RED : INK);
        const text = isGap ? (fb ? fmt(fb.right as number) : typed || '?') : fmt(val);
        label(ctx, text, px, py, text.length > 3 ? big - 4 : big, isGap ? CORAL_RED : INK);
        if (showModel) pen.dot(px, ly, 3);
      });
      return;
    }

    // The line itself
    pen.stroke([{ x: x(m.from) - 16, y: ly }, { x: x(m.to) + 16, y: ly }], 2.6);
    const ticks = Math.round((m.to - m.from) / m.tick);
    const every = Math.max(1, Math.ceil(ticks / 60));
    const major = m.tick === 1 ? 10 : m.tick * 10 <= m.to - m.from ? m.tick * 10 : m.tick;
    for (let i = 0; i <= ticks; i += every) {
      const t = m.from + i * m.tick;
      const isMajor = (t - m.from) % major === 0 || i === 0 || i === ticks;
      const len = isMajor ? 12 : 6;
      pen.hair([{ x: x(t), y: ly - len }, { x: x(t), y: ly + len }], isMajor ? 2 : 1.2);
      const labelled = m.labels === 'all' || (m.labels === 'ends' && (i === 0 || i === ticks || (showModel && isMajor && ticks <= 60)));
      if (labelled) label(ctx, fmt(t), x(t), ly + 26, w < 500 ? 14 : 16, INK, i === 0 || i === ticks);
    }
    if (m.labels === 'marks') for (const mk of m.marks ?? []) label(ctx, fmt(mk), x(mk), ly + 26, 15);

    // Estimate choices drawn on the line
    for (const c of m.choices ?? []) {
      const sel = chosen === String(c);
      pen.dot(x(c), ly, sel ? 7 : 5, sel ? GOLD : INK);
    }

    // Reading: an arrow points at a spot
    if (item.answer.kind === 'choice' && m.start !== undefined && !m.hops) {
      const ax = x(m.start);
      pen.stroke([{ x: ax, y: ly - 64 }, { x: ax, y: ly - 14 }], 3, CORAL_RED);
      pen.stroke([{ x: ax - 9, y: ly - 26 }, { x: ax, y: ly - 13 }, { x: ax + 9, y: ly - 26 }], 3, CORAL_RED);
    }

    // Hops: the ones done, or the right ones after an answer / in the demo
    const right = fb ? (fb.right as number) : null;
    const hopList = fb && m.start !== undefined && m.hops ? m.hops : hopsDone;
    if (m.start !== undefined && (showModel || fb)) {
      let at = m.start;
      const hopSizes = fb && m.hops && m.hops.length === 1 && Math.abs(m.hops[0]!) <= 10 ? splitHop(m.start, m.hops[0]!) : hopList;
      for (const s of hopSizes) {
        arc(pen, x(at), x(at + s), ly - 8, `${s > 0 ? '+' : '−'}${fmt(Math.abs(s))}`, fb ? SEA_INK : CORAL_RED);
        at += s;
      }
    }

    // The fish
    if (a.kind === 'position') {
      if (placed !== null) fish(pen, x(placed), ly - 30, 14, fb && !fb.correct ? '#9aa' : SEA_INK);
      if (fb && !fb.correct) {
        pen.stroke([{ x: x(a.value), y: ly - 50 }, { x: x(a.value), y: ly + 10 }], 3, CORAL_RED);
        label(ctx, fmt(a.value), x(a.value), ly - 62, 18, CORAL_RED);
      } else if (fb) label(ctx, fmt(a.value), x(placed ?? a.value), ly - 62, 18, SEA_INK);
    } else if (fishAt !== null) {
      const at = right !== null && m.start !== undefined && m.hops ? right : fishAt;
      fish(pen, x(at), ly - 30, 14);
      if (showModel || fb || a.kind === 'number') label(ctx, fmt(m.start ?? at), x(m.start ?? at), ly - 58 - (fb || hopsDone.length ? 22 : 0), 16, INK);
      if (fb || (a.kind === 'number' && a.input === 'hops' && hopsDone.length)) label(ctx, fmt(at), x(at), ly + 46, 20, fb ? SEA_INK : CORAL_RED);
    }
  };

  const canvas = canvasIn(stage, draw);
  const redraw = (): void => canvas.redraw();

  // Tap the line: put the fish there (estimating)
  if (a.kind === 'position' && !demo) {
    stage.addEventListener('pointerdown', (e) => {
      if (fb) return;
      const r = stage.getBoundingClientRect();
      const { v } = geom(r.width);
      const snap = m.tick / 2 >= 1 ? Math.max(1, Math.round(m.tick / 10)) : 1;
      placed = Math.min(m.to, Math.max(m.from, Math.round(v(e.clientX - r.left) / snap) * snap));
      check.disabled = false;
      redraw();
    });
  }

  let check = button('primary', ui.tx('ui.check'), () => {
    if (a.kind === 'position' && placed !== null) onAnswer(placed);
    if (a.kind === 'choice' && chosen !== null) onAnswer(chosen);
  });

  if (!demo) {
    if (a.kind === 'number' && a.input === 'hops') {
      const unit = hopUnit;
      const hop = (s: number): void => {
        if (fb || fishAt === null) return;
        const next = fishAt + s;
        if (next < m.from || next > m.to) return;
        hopsDone = [...hopsDone, s];
        fishAt = next;
        redraw();
      };
      const undo = button('', ui.tx('ui.undo'), () => {
        if (!hopsDone.length || fishAt === null) return;
        fishAt -= hopsDone.at(-1)!;
        hopsDone = hopsDone.slice(0, -1);
        redraw();
      });
      const land = button('primary', ui.tx('ui.land'), () => fishAt !== null && onAnswer(fishAt));
      controls.append(el('div', 'hopbar', [button('', `−${fmt(unit)}`, () => hop(-unit)), button('', `+${fmt(unit)}`, () => hop(unit))]), el('div', 'hopbar', [undo, land]));
      note.textContent = ui.tx({ key: 'play.hop.start', vars: { n: m.start ?? 0 } });
    } else if (a.kind === 'number' || a.kind === 'words') {
      const pad = numPad(ui, (n) => onAnswer(n));
      pad.onChange((s) => {
        typed = s;
        redraw();
      });
      controls.append(pad.node);
    } else if (a.kind === 'position') {
      check.disabled = true;
      note.textContent = ui.tx('play.hop.tap');
      controls.append(check);
    } else if (a.kind === 'choice') {
      note.textContent = ui.tx('play.hop.pick');
      const chips = a.options.map((o) => {
        const b = button('tile', fmt(Number(o)), () => {
          chosen = o;
          chips.forEach((c) => c.classList.toggle('on', c === b));
          check.disabled = false;
          redraw();
        });
        return b;
      });
      check.disabled = true;
      controls.append(el('div', 'tiles', chips), check);
    }
  }

  const handle = {
    node,
    reveal(f: Feedback) {
      fb = f;
      showModel = true;
      if (a.kind === 'position' && placed === null) placed = a.value;
      if (a.kind === 'choice') {
        for (const b of controls.querySelectorAll<HTMLButtonElement>('.tile')) b.classList.toggle('on', b.textContent === fmt(Number(f.right)));
      }
      controls.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
      redraw();
    },
    destroy: () => canvas.destroy(),
  };
  if (demo) {
    const right = a.value as Given;
    queueMicrotask(() => handle.reveal({ correct: true, right, explain: item.explain, praise: item.hint, model: { ...m, show: true }, item }));
  }
  return handle;
};

/** One hop of a few ones, shown as "to the next 10, then the rest" when it crosses a ten. */
function splitHop(start: number, hop: number): number[] {
  const end = start + hop;
  if (Math.floor(start / 10) === Math.floor(end / 10) || end % 10 === 0) return [hop];
  const ten = hop > 0 ? Math.ceil(start / 10) * 10 : Math.floor(start / 10) * 10;
  if (ten === start) return [hop];
  return [ten - start, end - ten];
}
