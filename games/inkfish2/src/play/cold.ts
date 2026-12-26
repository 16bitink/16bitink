import { sound } from '../audio/sound';
import { AFTER_BITE, SHIVER, stepChill, WARM_REACH } from '../logic/cold';
import { el } from '../ui/dom';
import { hurt, type World } from './world';

const SNOW_REACH = 9;

/** Deep water that freezes you slowly, with the frost that creeps in from the edge of the screen. */
export function makeCold(w: World, ui: HTMLElement, from: number): (dt: number, lose: () => void) => void {
  const frost = el('div', 'frosted');
  ui.prepend(frost);
  const p = w.you.root.position;
  let told = false;
  let warned = false;
  return (dt, lose) => {
    const deep = w.air <= 0 && p.y < from;
    const vent = w.place.vents.some(([x, y]) => Math.hypot(x - p.x, y - p.y) < WARM_REACH);
    const was = w.chill;
    w.chill = stepChill(was, dt, deep, vent, w.own.regrow);
    frost.style.opacity = String(Math.max(0, w.chill * 1.15 - 0.1));
    if (deep && Math.random() < dt * 26) {
      const at = (): number => (Math.random() * 2 - 1) * SNOW_REACH;
      w.place.spark(p.x + at(), p.y + at() * 0.6, at() * 0.15, 0.5, -0.8, '#eafaff', 0.06 + Math.random() * 0.07, 1.6);
    }
    if (deep && !vent && !told) {
      told = true;
      w.say('Freezing water! Warm up at the glowing vents.', 5);
    }
    if (w.chill < SHIVER * 0.5) warned = false;
    if (w.chill > SHIVER && was <= SHIVER && !warned) {
      warned = true;
      sound.play('knock', { pitch: 1.8, gain: 0.6 });
      w.say('You are getting cold! Find a vent.');
    }
    if (was > 0.35 && w.chill <= 0.35 && vent) {
      w.place.burst(p.x, p.y, '#ffc060', 26, 4);
      sound.play('lantern', { gain: 0.5 });
    }
    if (w.chill < 1 || w.safe > 0) return;
    w.chill = AFTER_BITE;
    w.say('Too cold!');
    hurt(w, 0, lose);
  };
}
