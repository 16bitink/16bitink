import { mapButton } from '../ui/mapButton';
import { growthBar } from '../ui/growthBar';
import { dashButton } from '../ui/dashButton';
import type { Chart } from '../ui/chart';
import type { Vec } from '../logic/joystick';
import { button, el, heart } from '../ui/dom';
import { speechSign, type Speech } from './voice';
import { FULL, GROW_AT, stepFor } from './rules';

export interface Rank { readonly id: number; readonly name: string; readonly color: string; readonly points: number; readonly you: boolean; /** Lives left, in a mode where you can be out. */ readonly lives?: number; readonly speech: Speech }
export interface PartyHud {
  show(ranks: readonly Rank[], left: number): void;
  say(text: string, seconds?: number): void;
  /** You are out and only watch: the big button goes to the next fish. */
  watching(): void;
  tick(dt: number, dashReady: boolean, charge: number): void;
  stick(knob: Vec | undefined): void;
  dispose(): void;
}
const TOP = GROW_AT[FULL - 1]!;
export const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function makePartyHud(host: HTMLElement, chart: Chart, on: { dash(): void; menu(): void; /** The microphone's button. */ readonly mic: HTMLElement }): PartyHud {
  const info = el('div', 'info');
  const time = el('div', 'clock');
  const bar = growthBar(GROW_AT.slice(1, -1).map((p) => p / TOP));
  const list = el('ol', 'ranks');
  info.append(time, bar.root, list);
  const side = el('div', 'side');
  const menu = button('round pause', '', on.menu);
  menu.setAttribute('aria-label', 'Menu');
  const map = mapButton(host, chart);
  side.append(map.root, on.mic, menu);
  const msg = el('div', 'msg');
  msg.setAttribute('role', 'status');
  const stick = el('div', 'stick');
  const knob = el('i');
  stick.append(knob);
  const dash = dashButton(on.dash);
  host.append(info, side, msg, stick, dash.root);
  let quiet = 0;
  let shown = '';
  return {
    dispose: map.dispose,
    show(ranks, left) {
      const now = JSON.stringify([ranks, left]);
      if (now === shown) return;
      shown = now;
      time.textContent = clockText(left);
      time.classList.toggle('last', left <= 20);
      const points = ranks.find((r) => r.you)?.points ?? 0;
      bar.show(points / TOP, stepFor(points), FULL);
      list.replaceChildren(...ranks.map((r) => {
        const li = el('li', `${r.you ? 'you' : ''}${r.lives === 0 ? ' out' : ''}`);
        const dot = el('i');
        dot.style.background = r.color;
        const score = el('b', '', r.lives === undefined ? String(r.points) : r.lives ? '' : 'Out');
        if (r.lives) {
          score.setAttribute('role', 'img');
          score.setAttribute('aria-label', r.lives === 1 ? '1 life' : `${r.lives} lives`);
          score.append(...Array.from({ length: r.lives }, () => heart(true)));
        }
        li.append(dot, el('span', '', r.name), ...(r.speech === 'off' ? [] : [speechSign(r.speech)]), score);
        return li;
      }));
    },
    say(text, seconds = 2.6) {
      msg.textContent = text;
      msg.classList.add('on');
      quiet = seconds;
    },
    watching() {
      dash.rename('Next');
      info.classList.add('watching');
    },
    tick(dt, ready, charge) {
      quiet -= dt;
      if (quiet <= 0) msg.classList.remove('on');
      dash.tick(ready, charge);
    },
    stick(at) {
      stick.classList.toggle('held', at !== undefined);
      knob.style.transform = at ? `translate(${at.x}px, ${at.y}px)` : '';
    },
  };
}
