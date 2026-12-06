import { CORAL_RED, hundredString, pearl, SEA_INK, tenString } from '../art/draw';
import { INK, Pen } from '../art/pen';
import { createRng, shuffled } from '../core/rng';
import { formatNumber } from '../core/text';
import type { Feedback } from '../engine/jobRun';
import { LOCALES } from '../locales';
import { button, canvasIn, el } from '../ui/dom';
import { numPad } from '../ui/numpad';
import { FONT } from '../ui/styles';
import type { Play } from './types';

/**
 * Pearl Strings: numbers built from strings of 100, strings of 10 and single
 * pearls. Building is the answer (+100, +10, +1, and tying 10 into a string);
 * digit and partition questions point at the strings; word questions use word tiles.
 */
export const pearlStrings: Play = ({ item, ui, demo, onAnswer }) => {
  const m = item.model;
  if (m.kind !== 'pearls') throw new Error('pearl-strings needs a pearls model');
  const a = item.answer;
  const fmt = (n: number): string => formatNumber(n, ui.locale);
  const loc = LOCALES[ui.locale];
  const building = a.kind === 'number' && a.input === 'pearls';

  // Hundreds, tens and ones kept apart, so 10 loose pearls stay loose until tied.
  let h = Math.floor(m.start / 100);
  let t = Math.floor((m.start % 100) / 10);
  let o = m.start % 10;
  let fb: Feedback | null = null;
  let typed = '';
  let words: string[] = [];
  let showModel = m.show || demo;
  const total = (): number => h * 100 + t * 10 + o;

  const node = el('div', 'play');
  const stage = el('div', 'stage');
  const top = el('div', 'equation');
  const note = el('p', 'note');
  const controls = el('div', 'controls');
  node.append(top, stage, note, controls);

  const draw = (ctx: CanvasRenderingContext2D, w: number, hgt: number): void => {
    const pen = new Pen(ctx, 11, 0.5);
    const hl = m.digit?.place;
    const counter = (m.counter && building) || fb !== null;
    if (!showModel && !building) {
      ctx.font = `700 ${Math.min(96, w / 5)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = INK;
      const shown = m.digit ? m.digit.n : a.kind === 'words' ? a.value : m.parts ? m.start : null;
      if (shown !== null) ctx.fillText(fmt(shown), w / 2, hgt / 2);
      return;
    }
    // Layout: three columns (hundreds as rafts of 10 strings, strings of 10, loose pearls),
    // each wrapped as needed; the biggest pearl that fits wins.
    const RAFT = 20.5; // width of a raft / height of a string, in pearl radii
    const STRING_H = 22.5;
    const RG = 1.4; // gap between rafts
    const TS = 2.7; // step between strings of ten
    const OS = 2.4; // step between loose pearls
    const groups = [h, t, o].filter((n) => n > 0).length;
    const topPad = counter ? 34 : 14;
    const availH = hgt - topPad - 30;
    const availW = w - 20 - (groups - 1) * 18;
    ctx.font = `700 16px ${FONT}`;
    const labW = (key: string): number => ctx.measureText(ui.tx(key)).width + 8;
    const floors = { h: labW('play.hundreds'), t: labW('play.tens'), o: labW('play.ones') };
    const widthAt = (r: number, hc: number, tc: number): number =>
      (h ? Math.max(floors.h, hc * RAFT * r + (hc - 1) * RG * r) : 0) + (t ? Math.max(floors.t, tc * TS * r) : 0) + (o ? Math.max(floors.o, Math.ceil(o / 5) * OS * r) : 0);
    let best = { r: 0, hc: 1, tc: 1 };
    for (let hc = 1; hc <= Math.max(1, h); hc++) {
      for (let tc = 1; tc <= Math.max(1, Math.min(t, 10)); tc++) {
        const hRows = Math.ceil(h / hc);
        const tRows = Math.ceil(t / tc);
        const hR = Math.max(h ? hRows * STRING_H + (hRows - 1) * RG : 0, t ? tRows * STRING_H : 0, o ? 5 * 2.2 : 0);
        let r = Math.min(availH / hR, 14);
        while (r > 1 && widthAt(r, hc, tc) > availW) r -= 0.1;
        if (r > best.r) best = { r, hc, tc };
      }
    }
    const r = best.r;
    const gapPx = 18;
    const hW = h ? Math.max(floors.h, best.hc * RAFT * r + (best.hc - 1) * RG * r) : 0;
    const tW = t ? Math.max(floors.t, best.tc * TS * r) : 0;
    const oW = o ? Math.max(floors.o, Math.ceil(o / 5) * OS * r) : 0;
    const inner = (gw: number, cw: number): number => (gw - cw) / 2; // centre a group's pearls over its label
    let x = (w - (hW + tW + oW + (groups - 1) * gapPx)) / 2;
    const y0 = topPad + 2 * r;
    const colour = (place: number): string | undefined => (hl === place ? CORAL_RED : undefined);
    const groupLabel = (key: string, x0: number, x1: number, y1: number, place: number): void => {
      if (hl === place) pen.stroke([{ x: x0 - 6, y: topPad - 4 }, { x: x1 + 6, y: topPad - 4 }, { x: x1 + 6, y: y1 + 4 }, { x: x0 - 6, y: y1 + 4 }, { x: x0 - 6, y: topPad - 4 }], 3, CORAL_RED);
      ctx.font = `700 16px ${FONT}`;
      ctx.fillStyle = colour(place) ?? SEA_INK;
      ctx.textAlign = 'center';
      ctx.fillText(ui.tx(key), (x0 + x1) / 2, hgt - 8);
    };
    if (h) {
      for (let i = 0; i < h; i++) {
        hundredString(pen, x + inner(hW, best.hc * RAFT * r + (best.hc - 1) * RG * r) + (i % best.hc) * (RAFT + RG) * r + r, y0 + Math.floor(i / best.hc) * (STRING_H * r + RG * r), r);
      }
      groupLabel('play.hundreds', x, x + hW, y0 + Math.ceil(h / best.hc) * (STRING_H * r + RG * r), 2);
      x += hW + gapPx;
    }
    if (t) {
      for (let i = 0; i < t; i++) tenString(pen, x + inner(tW, best.tc * TS * r) + (i % best.tc) * TS * r + TS * r / 2, y0 + Math.floor(i / best.tc) * STRING_H * r, r);
      groupLabel('play.tens', x, x + tW, y0 + Math.ceil(t / best.tc) * STRING_H * r, 1);
      x += tW + gapPx;
    }
    if (o) {
      for (let i = 0; i < o; i++) pearl(pen, x + inner(oW, Math.ceil(o / 5) * OS * r) + r + Math.floor(i / 5) * OS * r, y0 + r + (i % 5) * r * 2.2, r);
      groupLabel('play.ones', x, x + oW, y0 + 5 * r * 2.2, 0);
    }
    if (counter) {
      ctx.font = `700 20px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = fb ? SEA_INK : INK;
      ctx.fillText(ui.tx({ key: 'play.pearls.total', vars: { n: total() } }), w - 14, 26);
    }
  };
  const canvas = canvasIn(stage, draw);
  const redraw = (): void => {
    canvas.redraw();
    renderTop();
  };

  const box = (text: string): HTMLElement => el('span', 'box', [text || '?']);
  const renderTop = (): void => {
    top.replaceChildren();
    if (m.parts) {
      const parts = m.parts.flatMap((p, i) => [i ? ' + ' : '', p === null ? box(fb ? fmt(fb.right as number) : typed) : fmt(p)]);
      top.append(`${fmt(m.start)} = `, ...parts);
    } else if (m.digit) {
      const digits = String(m.digit.n).split('');
      const at = digits.length - 1 - m.digit.place;
      top.append(...digits.map((d, i) => (i === at ? el('span', 'box', [d]) : d)), '  →  ', box(fb ? fmt(fb.right as number) : typed));
    } else if (a.kind === 'words') {
      top.append(el('div', 'built', [fb ? loc.numberWords(a.value) : words.join(' ') || ' ']));
    } else if (a.kind === 'number' && !building) {
      top.append(box(fb ? fmt(fb.right as number) : typed));
    }
  };

  if (!demo) {
    if (building) {
      const add = (dh: number, dt: number, d1: number): void => {
        if (fb) return;
        const nh = h + dh;
        const nt = t + dt;
        const no = o + d1;
        if (nh < 0 || nt < 0 || no < 0 || nh * 100 + nt * 10 + no > 1000 || nt > 19 || no > 19) return;
        [h, t, o] = [nh, nt, no];
        tie.hidden = o < 10 && t < 10;
        redraw();
      };
      const tie = button('crane', ui.tx('play.pearls.tie'), () => {
        if (o >= 10) [o, t] = [o - 10, t + 1];
        else if (t >= 10) [t, h] = [t - 10, h + 1];
        tie.hidden = o < 10 && t < 10;
        redraw();
      });
      tie.hidden = true;
      const check = button('primary', ui.tx('ui.check'), () => onAnswer(total()));
      controls.append(
        el('div', 'hopbar', [button('', `+${fmt(100)}`, () => add(1, 0, 0)), button('', '+10', () => add(0, 1, 0)), button('', '+1', () => add(0, 0, 1))]),
        el('div', 'hopbar', [button('', `−${fmt(100)}`, () => add(-1, 0, 0)), button('', '−10', () => add(0, -1, 0)), button('', '−1', () => add(0, 0, -1))]),
        tie,
        check,
      );
    } else if (a.kind === 'words') {
      const right = loc.wordTiles(a.value);
      const near = [a.value + 10, a.value - 10, a.value + 1, a.value + 100].filter((x) => x > 0 && x <= 1000);
      const pool = [...new Set([...right, ...near.flatMap((x) => loc.wordTiles(x))])].slice(0, 9);
      const tiles = shuffled(createRng(a.value), pool).map((w) => button('tile', w, () => {
        if (fb) return;
        words = [...words, w];
        redraw();
      }));
      note.textContent = ui.tx('play.words.pick');
      const undo = button('', ui.tx('ui.undo'), () => {
        words = words.slice(0, -1);
        redraw();
      });
      const check = button('primary', ui.tx('ui.check'), () => onAnswer(loc.tilesToNumber(words)));
      controls.append(el('div', 'tiles', tiles), el('div', 'hopbar', [undo, check]));
    } else {
      const pad = numPad(ui, (n) => onAnswer(n));
      pad.onChange((s) => {
        typed = s;
        renderTop();
      });
      controls.append(pad.node);
    }
  }
  renderTop();

  const handle = {
    node,
    reveal(f: Feedback) {
      fb = f;
      showModel = true;
      if (building || (a.kind === 'number' && !m.parts && !m.digit)) {
        const n = f.right as number;
        [h, t, o] = [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10];
      }
      controls.querySelectorAll('button').forEach((b) => ((b as HTMLButtonElement).disabled = true));
      redraw();
    },
    destroy: () => canvas.destroy(),
  };
  if (demo) queueMicrotask(() => handle.reveal({ correct: true, right: a.value as number, explain: item.explain, praise: item.hint, model: { ...m, show: true }, item }));
  return handle;
};
