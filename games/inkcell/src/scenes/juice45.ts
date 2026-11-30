import { UNIT_PX } from '../art/palette';
import type { SimEvent, SimView } from '../sim/types';
import type { ChapterParts } from './chapters';

/**
 * Juice and sounds for chapters 4-5's events: swimming into the light (a
 * warm chime) or out into the cold, a Sun-animalcule's catch, a full toxin
 * dose, a Euglena following / saved / lost again, a sister joining or
 * popped, a Volvox herded home.
 */
const WU = UNIT_PX;

export function juice45(e: SimEvent, view: SimView, p: ChapterParts): void {
  const { fx, sound: s, pan, front } = p;
  const pr = view.player.r * WU;
  switch (e.type) {
    case 'snow':
      s.play('snow', e.what === 'warm' ? 1 : 0.75);
      if (e.what === 'warm') fx.twinkle(view.player.x * WU, (view.player.y - view.player.r) * WU, pr * 0.8);
      break;
    case 'catch':
      fx.snap(e.x * WU, e.y * WU, Math.random() * 6, pr * 0.9);
      s.play('catch', 1, pan(e.x));
      if (e.target === 0) front.shake(120, 0.005);
      break;
    case 'poisoned':
      fx.bubbles(e.x * WU, e.y * WU, pr, 7, 0.9, { x: 0, y: -0.6 });
      s.play('poisoned', 1, pan(e.x));
      break;
    case 'escort':
      if (e.what === 'saved') {
        fx.stars(e.x * WU, e.y * WU, pr * 1.4, 14);
        fx.popRing(e.x * WU, e.y * WU, pr * 1.6);
        s.play('saved', 1, pan(e.x));
      } else if (e.what === 'follow') {
        fx.twinkle(e.x * WU, e.y * WU, pr * 0.8);
        s.play('escort', 1, pan(e.x));
      } else s.play('escort', 0.7, pan(e.x));
      break;
    case 'ally':
      if (e.what === 'join') {
        fx.stars(e.x * WU, e.y * WU, pr * 1.2, 10);
        s.play('allyJoin', 1, pan(e.x));
      } else {
        fx.popRing(e.x * WU, e.y * WU, pr * 1.2);
        fx.heart(e.x * WU, e.y * WU, pr);
        s.play('allyLost', 1, pan(e.x));
      }
      break;
    case 'herd':
      fx.stars(e.x * WU, e.y * WU, pr * 1.8, 12);
      s.play('herd', 1, pan(e.x));
      break;
    default:
      break;
  }
}
