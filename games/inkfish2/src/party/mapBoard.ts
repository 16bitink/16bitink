/** The maps for a round, side by side in a frame for each size: no numbers and no way between them, as none comes before another. */
import { button, el } from '../ui/dom';
import type { CrewView, Stop } from './crewView';
import { mapPictureOf } from './mapPicture';
import { MAPS, SIZES } from './maps';

const EDGE = 16;
const WIDEST = 190;
/** Between two pictures, between two frames, and inside a frame around its pictures. The same as in style.css. */
const GAP = 8;
const BETWEEN = 10;
const PAD = 7;
/** The name of the size over the pictures. */
const TITLE = 22;
/** Narrower than this, all maps in one row are too small, and the frames take two rows: small ones over the others. */
const ONE_ROW = 104;
/** What the crew needs under the board on a big screen. */
const CREW = 92;
/** Width of a picture for its height. Narrow ones are taller, for a name on two lines. */
const shapeOf = (wide: number): number => (wide < 108 ? 1.35 : 1.83);
/** How wide a picture can be with this many side by side, in this many frames. */
const wideFor = (space: number, tiles: number, frames: number): number => Math.floor((space - BETWEEN * (frames - 1) - frames * 2 * PAD - GAP * (tiles - frames)) / tiles);

export interface MapBoard {
  readonly root: HTMLElement;
  /** Undefined: no maps in this mode. */
  update(v: CrewView | undefined): void;
  /** Fits it between the title, the buttons and the panel. */
  lay(head: Element, side: Element, panel: Element): void;
  /** The middle of the open water that is left, on the screen. */
  free(): { readonly x: number; readonly y: number };
}

export function makeMapBoard(pick: (id: string) => void): MapBoard {
  const root = el('div', 'mapboard');
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'Maps');
  let tiles: readonly (readonly [string, HTMLButtonElement])[] = [];
  let shown = '';
  let free = { x: 0, y: 0 };
  return {
    root,
    update(v) {
      root.hidden = !v;
      if (!v) return;
      const now = JSON.stringify([v.leads, v.stops.map((s) => [s.id, s.state])]);
      if (now !== shown) {
        shown = now;
        const make = (s: Stop): readonly [string, HTMLButtonElement] => {
          const b = button(`seamap ${s.state}`, '', () => pick(s.id));
          const frame = el('i');
          frame.append(mapPictureOf(s.id));
          b.append(frame, el('b', '', s.name));
          b.setAttribute('aria-label', `${s.name}${s.state === 'shut' ? ', in the full game' : ''}`);
          // The host picks; the others only look.
          b.disabled = !v.leads;
          return [s.id, b];
        };
        tiles = v.stops.map(make);
        root.replaceChildren(...SIZES.map((size) => {
          const group = el('div', 'mapsize');
          const row = el('div', 'maprow');
          row.append(...tiles.filter(([id]) => MAPS.some((m) => m.id === id && m.size === size.id)).map(([, b]) => b));
          group.setAttribute('role', 'group');
          group.setAttribute('aria-label', `${size.name} maps`);
          group.append(el('p', '', size.name), row);
          return group;
        }));
      }
      for (const [id, b] of tiles) {
        b.classList.toggle('chosen', id === v.chosen);
        b.setAttribute('aria-pressed', String(id === v.chosen));
      }
    },
    lay(head, side, panel) {
      const [h, s, p] = [head, side, panel].map((e) => e.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
      const { innerWidth: width, innerHeight: height } = window;
      const tall = height > width;
      const low = !tall && height <= 460;
      const left = low ? h.right + EDGE : EDGE;
      const right = width - EDGE;
      const first = low ? s.bottom + 8 : Math.max(h.bottom, s.bottom) + 10;
      const [all, small] = [MAPS.length, MAPS.filter((m) => m.size === 'small').length];
      const single = wideFor(right - left, all, SIZES.length);
      const rows = single >= ONE_ROW ? 1 : 2;
      const wide = Math.min(WIDEST, rows === 1 ? single : Math.min(wideFor(right - left, all - small, SIZES.length - 1), wideFor(right - left, small, 1)));
      const space = p.top - first - 8 - (low || tall ? 0 : CREW);
      const high = Math.round(Math.max(30, Math.min(wide / shapeOf(wide), (space - BETWEEN * (rows - 1)) / rows - TITLE - PAD)));
      root.classList.toggle('two', rows === 2);
      root.style.setProperty('--wide', `${wide}px`);
      root.style.setProperty('--high', `${high}px`);
      // On a big screen it lies in the middle of the open water, with room for the crew under it.
      const rest = p.top - first - rows * (high + TITLE + PAD) - BETWEEN * (rows - 1);
      const top = first + (low || tall ? 0 : Math.max(0, Math.min(rest / 2, rest - CREW)));
      Object.assign(root.style, { left: `${left}px`, top: `${top}px`, width: `${right - left}px` });
      const under = root.getBoundingClientRect().bottom;
      // On a phone the board takes the height. The crew waits under the title, or beside the switch.
      free = low ? { x: (h.left + h.right) / 2, y: (h.bottom + p.top) / 2 } : tall ? { x: width * 0.7, y: (s.bottom + first) / 2 } : { x: (left + right) / 2, y: (under + p.top) / 2 };
    },
    free: () => free,
  };
}
