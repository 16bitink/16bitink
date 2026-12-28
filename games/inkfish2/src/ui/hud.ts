import { mapButton } from './mapButton';
import { growthBar } from './growthBar';
import { dashButton } from './dashButton';
import type { Chart } from './chart';
import { ABILITIES, type AbilityId, type Owned } from '../logic/evolve';
import { iconOf } from './cards';
import type { Vec } from '../logic/joystick';
import { button, el, heart } from './dom';

export interface HudState {
  readonly hearts: number;
  readonly maxHearts: number;
  readonly step: number;
  readonly full: number;
  /** The biggest size to be had here, when that is not `full`. */
  readonly most?: number;
  /** Stands beside your size once you are that big. */
  readonly tag?: string;
  /** 0 to 1 towards full size. */
  readonly growth: number;
  readonly goal: string;
  readonly goalDone: boolean;
  readonly pearls: number;
  readonly maxPearls: number;
  readonly own: Owned;
}
export interface Hud {
  show(s: HudState): void;
  say(text: string, seconds?: number): void;
  /** What you have with you for somebody. */
  carry(things: readonly Carried[]): void;
  tick(dt: number, dashReady: boolean, charge: number): void;
  /** Moves the thumbstick's knob; undefined puts it back in the middle. */
  stick(knob: Vec | undefined): void;
  dispose(): void;
}

export interface Carried { readonly picture: string; readonly name: string; readonly light: string }

export function makeHud(host: HTMLElement, chart: Chart, /** Where each size begins on the bar. */ marks: readonly number[], on: { dash(): void; pause(): void }): Hud {
  const info = el('div', 'info');
  const lives = el('div', 'lives');
  lives.setAttribute('role', 'img');
  const goal = el('div', 'goal');
  const carried = el('div', 'carried');
  const owned = el('div', 'owned');
  const bar = growthBar(marks);
  info.append(lives, bar.root, goal, carried, owned);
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
  const map = mapButton(host, chart);
  facts.append(map.root, pearls);
  side.append(facts, pause);
  host.append(info, side, msg, stick, dash.root);
  let quiet = 0;
  return {
    dispose: map.dispose,
    show(s) {
      lives.replaceChildren(...Array.from({ length: s.maxHearts }, (_, i) => heart(i < s.hearts)));
      lives.setAttribute('aria-label', `${s.hearts} of ${s.maxHearts} lives`);
      bar.show(s.growth, s.step, s.full, s.most, s.tag);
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
    carry(things) {
      carried.replaceChildren(...things.map(({ picture, name, light }) => {
        const chip = el('span');
        chip.style.setProperty('--light', light);
        const img = el('img');
        img.src = picture;
        img.alt = '';
        chip.append(img, `You carry the ${name}`);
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
