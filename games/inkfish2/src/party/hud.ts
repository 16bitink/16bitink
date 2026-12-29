import { mapButton } from '../ui/mapButton';
import { growthBar } from '../ui/growthBar';
import { dashButton } from '../ui/dashButton';
import type { Chart } from '../ui/chart';
import type { Vec } from '../logic/joystick';
import { iconOf } from '../ui/cards';
import { skillOf, type SkillId } from '../coop/skills';
import { boostOf, type BoostId } from './boosts';
import { eventOf, type EventId } from './events';
import { soundKey } from '../ui/soundPanel';
import { button, el, heart } from '../ui/dom';
import { speechSign, type Speech } from './voice';
import { FULL, GROW_AT, stepFor } from './rules';

export interface Rank { readonly id: number; readonly name: string; readonly color: string; readonly points: number; readonly you: boolean; /** Wears the crown. */ readonly crown: boolean; /** Lives left, in a mode where you can be out. */ readonly lives?: number; /** Stands where the points would be. */ readonly note?: string; readonly speech: Speech }
export interface PartyHud {
  /** A team has one bar for all, and lines that say what is still to do. */
  show(ranks: readonly Rank[], left: number, team?: { readonly food: number; readonly goals: readonly string[] }): void;
  say(text: string, seconds?: number): void;
  /** The power-up you hold, and for how long. */
  boost(id: BoostId | null, seconds: number): void;
  /** The skill you found in a level for a team. It stays yours. */
  skill(id: SkillId | null): void;
  /** What happens to the whole sea now. */
  event(now: { readonly id: EventId; readonly left: number } | null): void;
  /** You are out and only watch: the big button goes to the next fish. */
  watching(): void;
  tick(dt: number, dashReady: boolean, charge: number): void;
  stick(knob: Vec | undefined): void;
  dispose(): void;
}
function crownSign(): HTMLElement {
  const i = el('i', 'crown');
  i.setAttribute('role', 'img');
  i.setAttribute('aria-label', 'Leader');
  return i;
}
export const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function makePartyHud(host: HTMLElement, chart: Chart, on: { dash(): void; menu(): void; /** The microphone's button. */ readonly mic: HTMLElement; /** For the sliders: whom to mute. */ readonly mutes: HTMLElement }, full = FULL): PartyHud {
  const TOP = GROW_AT[full - 1]!;
  const info = el('div', 'info');
  const time = el('div', 'clock');
  const bar = growthBar(GROW_AT.slice(1, full - 1).map((p) => p / TOP));
  const list = el('ol', 'ranks');
  const happening = el('div', 'happening');
  happening.hidden = true;
  const todo = el('ul', 'todo');
  info.append(time, happening, bar.root, todo, list);
  const held = el('div', 'boost');
  held.hidden = true;
  const icon = el('img');
  icon.alt = '';
  const words = el('span');
  held.append(icon, words);
  let holds = '';
  let happens = '';
  const side = el('div', 'side');
  const menu = button('round pause', '', on.menu);
  menu.setAttribute('aria-label', 'Menu');
  const map = mapButton(host, chart);
  const keys = el('div', 'keys');
  keys.append(soundKey({ mutes: on.mutes }), on.mic, menu);
  side.append(map.root, keys);
  const msg = el('div', 'msg');
  msg.setAttribute('role', 'status');
  const stick = el('div', 'stick');
  const knob = el('i');
  stick.append(knob);
  const dash = dashButton(on.dash);
  host.append(info, side, msg, stick, dash.root, held);
  let quiet = 0;
  let shown = '';
  return {
    dispose: map.dispose,
    show(ranks, left, team) {
      const now = JSON.stringify([ranks, Math.floor(left), team]);
      if (now === shown) return;
      shown = now;
      time.textContent = clockText(left);
      time.classList.toggle('last', !team && left <= 20);
      todo.replaceChildren(...(team?.goals ?? []).map((g) => el('li', '', g)));
      const points = team?.food ?? ranks.find((r) => r.you)?.points ?? 0;
      bar.show(points / TOP, stepFor(points), full);
      list.replaceChildren(...ranks.map((r) => {
        const li = el('li', `${r.you ? 'you' : ''}${r.lives === 0 ? ' out' : ''}`);
        const dot = el('i');
        dot.style.background = r.color;
        const score = el('b', '', r.note !== undefined ? r.note : r.lives === undefined ? String(r.points) : r.lives ? '' : 'Out');
        if (r.lives) {
          score.setAttribute('role', 'img');
          score.setAttribute('aria-label', r.lives === 1 ? '1 life' : `${r.lives} lives`);
          score.append(...Array.from({ length: r.lives }, () => heart(true)));
        }
        li.append(dot, el('span', '', r.name), ...(r.crown ? [crownSign()] : []), ...(r.speech === 'off' ? [] : [speechSign(r.speech)]), score);
        return li;
      }));
    },
    boost(id, seconds) {
      const now = id ? `${id} ${Math.ceil(seconds)}` : '';
      if (now === holds) return;
      holds = now;
      held.hidden = !id;
      if (!id) return;
      const { name, color, lasts } = boostOf(id);
      if (held.dataset['id'] !== id) icon.src = iconOf(id);
      held.dataset['id'] = id;
      held.style.setProperty('--boost', color);
      held.style.setProperty('--left', `${Math.min(100, (seconds / lasts) * 100)}%`);
      held.setAttribute('aria-label', name);
      words.textContent = String(Math.ceil(seconds));
    },
    skill(id) {
      if ((held.dataset['skill'] ?? null) === id) return;
      held.hidden = !id;
      if (!id) return void delete held.dataset['skill'];
      const { name, color } = skillOf(id);
      held.dataset['skill'] = id;
      icon.src = iconOf(skillOf(id).icon);
      held.style.setProperty('--boost', color);
      held.style.setProperty('--left', '100%');
      held.setAttribute('aria-label', name);
      words.textContent = name;
    },
    event(now) {
      const text = now ? `${eventOf(now.id).name} ${Math.ceil(now.left)}` : '';
      if (text === happens) return;
      happens = text;
      happening.hidden = !now;
      happening.textContent = text;
      if (now) happening.style.setProperty('--event', eventOf(now.id).color);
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
