import type { FindPic } from '../logic/mission';
import { el } from './dom';
import { picOf } from './finds';

/** Room for the bubble to stay whole on the screen. */
const EDGE = 66;

export interface Guide {
  /** Shows the bubble beside a spot on the screen, on the side `angle` points to. Angles turn counterclockwise from the right. */
  show(pic: FindPic, x: number, y: number, away: number, angle: number): void;
  hide(): void;
}

/** A bubble with a picture of what you are looking for, and a pointer towards it. */
export function makeGuide(host: HTMLElement): Guide {
  const bubble = el('div', 'guide');
  const pointer = el('i');
  const img = el('img');
  img.alt = '';
  bubble.append(pointer, img);
  host.append(bubble);
  let now: FindPic | undefined;
  const inside = (v: number, size: number): number => Math.max(EDGE, Math.min(size - EDGE, v));
  return {
    show(pic, x, y, away, angle) {
      if (pic !== now) img.src = picOf(pic);
      now = pic;
      const bx = inside(x + Math.cos(angle) * away, window.innerWidth);
      const by = inside(y - Math.sin(angle) * away, window.innerHeight);
      bubble.style.transform = `translate(${bx}px, ${by}px)`;
      pointer.style.transform = `rotate(${-angle}rad)`;
      bubble.classList.add('on');
    },
    hide: () => bubble.classList.remove('on'),
  };
}
