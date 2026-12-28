/** The glass tube that fills as you eat. It swells with every meal, and flashes when you reach a new size. */
import { el } from './dom';

export interface GrowthBar {
  readonly root: HTMLElement;
  /** `growth` runs from 0 to 1, full grown. `most` is the biggest size to be had here, when that is not `full`, and `tag` says why. */
  show(growth: number, step: number, full: number, most?: number, tag?: string): void;
}
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const SWELL: Keyframe[] = [{ transform: 'none' }, { transform: 'scale(1.03, 1.28)', filter: 'brightness(1.6)' }, { transform: 'none' }];
const GROW: Keyframe[] = [{ transform: 'none' }, { transform: 'scale(1.08, 1.7)', filter: 'brightness(2.6)', offset: 0.25 }, { transform: 'none' }];

/** `marks` are the places where each size begins. */
export function growthBar(marks: readonly number[]): GrowthBar {
  const root = el('div');
  const tube = el('div', 'growth');
  const fill = el('div', 'grown');
  const size = el('div', 'size');
  const count = el('span');
  const max = el('b', 'max');
  size.append(count, max);
  /** The part of the tube that cannot be filled here. */
  const shut = el('div', 'shut');
  tube.append(shut, fill, ...marks.map((m) => Object.assign(el('i'), { style: `left:${m * 100}%` })));
  root.append(tube, size);
  let was = { growth: 0, step: 1, most: Infinity };
  return {
    root,
    show(growth, step, full, most = full, tag = 'Max') {
      const now = Math.min(1, growth);
      fill.style.width = `${now * 100}%`;
      count.textContent = step < full ? `Size ${step} of ${full}` : 'Full size';
      const grown = step >= most;
      root.classList.toggle('maxed', grown);
      max.textContent = grown ? tag : '';
      shut.style.left = `${most < full ? ((most - 1) / (full - 1)) * 100 : 100}%`;
      if (!CALM && step > was.step) {
        tube.animate(GROW, { duration: 900, easing: 'ease-out' });
        size.animate([{ transform: 'none' }, { transform: 'scale(1.35)', color: '#fff', offset: 0.25 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
      } else if (!CALM && now > was.growth) tube.animate(SWELL, { duration: 260, easing: 'ease-out' });
      // The shut part breaks open.
      if (!CALM && most > was.most) shut.animate([{ filter: 'brightness(6)' }, { filter: 'none' }], { duration: 1200, easing: 'ease-out' });
      was = { growth: now, step, most };
    },
  };
}
