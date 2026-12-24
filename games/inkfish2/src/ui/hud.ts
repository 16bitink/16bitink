import { dashButton } from './dashButton';
import type { Chart } from './chart';
import { ABILITIES, type AbilityId, type Owned } from '../logic/evolve';
import { iconOf } from './cards';
import type { Vec } from '../logic/joystick';
import { button, el } from './dom';

export interface HudState {
  readonly hearts: number;
  readonly maxHearts: number;
  readonly step: number;
  readonly full: number;
  /** 0 to 1 towards full size, and where each size begins. */
  readonly growth: number;
  readonly marks: readonly number[];
  readonly goal: string;
  readonly goalDone: boolean;
  readonly pearls: number;
  readonly maxPearls: number;
  readonly own: Owned;
}
export interface Hud {
  show(s: HudState): void;
  say(text: string, seconds?: number): void;
  tick(dt: number, dashReady: boolean, charge: number): void;
  /** Moves the thumbstick's knob; undefined puts it back in the middle. */
  stick(knob: Vec | undefined): void;
}

export function makeHud(host: HTMLElement, chart: Chart, on: { dash(): void; pause(): void }): Hud {
  const info = el('div', 'info');
  const lives = el('div', 'lives');
  const bar = el('div', 'growth');
  const fill = el('div', 'grown');
  const size = el('div', 'size');
  const goal = el('div', 'goal');
  const owned = el('div', 'owned');
  bar.append(fill);
  info.append(lives, bar, size, goal, owned);
  const side = el('div', 'side');
  const pearls = el('div', 'pearls');
  const msg = el('div', 'msg');
  msg.setAttribute('role', 'status');
  const stick = el('div', 'stick');
  const knob = el('i');
  stick.append(knob);
  const dash = dashButton(on.dash);
  const pause = button('round pause', '', on.pause);
  pause.setAttribute('aria-label', 'Pause');
  const facts = el('div');
  facts.append(chart.canvas, pearls);
  side.append(facts, pause);
  host.append(info, side, msg, stick, dash.root);
  let quiet = 0;
  return {
    show(s) {
      lives.replaceChildren(...Array.from({ length: s.maxHearts }, (_, i) => el('i', i < s.hearts ? 'full' : '', '♥')));
      lives.setAttribute('aria-label', `${s.hearts} of ${s.maxHearts} lives`);
      fill.style.width = `${Math.min(100, s.growth * 100)}%`;
      if (bar.childElementCount === 1) for (const m of s.marks) bar.append(Object.assign(el('i'), { style: `left:${m * 100}%` }));
      size.textContent = s.step < s.full ? `Size ${s.step} of ${s.full}` : 'Full size';
      goal.textContent = s.goal;
      goal.classList.toggle('done', s.goalDone);
      pearls.textContent = `Pearls ${s.pearls} of ${s.maxPearls}`;
      const mine = (Object.keys(s.own) as AbilityId[]).filter((k) => s.own[k]);
      owned.replaceChildren(...mine.map((k) => {
        const chip = el('span');
        const img = el('img');
        img.src = iconOf(k);
        img.alt = ABILITIES[k].name;
        chip.title = ABILITIES[k].name;
        chip.append(img);
        if (s.own[k] > 1) chip.append(el('b', '', String(s.own[k])));
        return chip;
      }));
    },
    say(text, seconds = 2.6) {
      msg.textContent = text;
      msg.classList.add('on');
      quiet = seconds;
    },
    tick(dt, dashReady, charge) {
      quiet -= dt;
      if (quiet <= 0) msg.classList.remove('on');
      dash.tick(dashReady, charge);
    },
    stick(at) {
      stick.classList.toggle('held', at !== undefined);
      knob.style.transform = at ? `translate(${at.x}px, ${at.y}px)` : '';
    },
  };
}
