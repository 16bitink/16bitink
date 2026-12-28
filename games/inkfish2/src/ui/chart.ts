import type { Biome } from '../engine/biomes';
import type { Field } from '../levels/field';
import { highestWater } from '../levels/flood';
import type { LevelDef, Point } from '../levels/types';

const LONG = 264;
const TALL = 150;
/** The open sea is so long that its map goes with you. */
const STRIP_TALL = 110;
/** On a phone the map is a round lens this wide in pixels, showing this many units to each side of you. */
const LENS = 176;
const LENS_SEES = 21;
const SEE_X = 11;
const SEE_Y = 8;
type Rgba = readonly [number, number, number, number];
const GLOW: Rgba = [70, 205, 255, 255];
/** So many times larger, and with round banks instead of steps. */
const FINER = 4;
function smoothed(from: HTMLCanvasElement): HTMLCanvasElement {
  const to = document.createElement('canvas');
  [to.width, to.height] = [from.width * FINER, from.height * FINER];
  const g = to.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  // Many faint copies round about are a blur that every browser can do.
  const copies = 12;
  g.globalAlpha = 1 / copies;
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < copies; i++) {
    const [a, r] = [(i / copies) * Math.PI * 2, FINER * (i % 2 ? 0.95 : 0.5)];
    g.drawImage(from, Math.cos(a) * r, Math.sin(a) * r, to.width, to.height);
  }
  const p = g.getImageData(0, 0, to.width, to.height);
  for (let i = 0; i < p.data.length; i += 4) {
    const k = Math.max(0, Math.min(1, (p.data[i + 3]! / 255 - 0.38) / 0.24));
    // Brighter along the banks than in the open water.
    const bank = 1 - Math.max(0, Math.min(1, (p.data[i + 3]! / 255 - 0.6) / 0.38));
    p.data[i] = GLOW[0] * (0.35 + bank);
    p.data[i + 1] = GLOW[1] * (0.62 + bank * 0.5);
    p.data[i + 2] = 255;
    p.data[i + 3] = k * 255;
  }
  g.putImageData(p, 0, 0);
  return to;
}
const UNKNOWN: Rgba = [10, 10, 50, 150];

export interface Chart {
  readonly canvas: HTMLCanvasElement;
  /** All of it at once: what you have not seen is dark. */
  /** Only the water you have seen, glowing on nothing. */
  water(): HTMLCanvasElement;
  /** Shows only the water around you, as a round lens. What lies outside sits on its edge. */
  lens: boolean;
  /** You have been at these places before. */
  recall(places: readonly Point[]): void;
  /** The rock between these two has changed. */
  dug(from: number, to: number): void;
  /** `hidden` dots only show where you have been. */
  /** `marked`: always shown as well, each in its own colour. */
  draw(you: Point, always: readonly Point[], hidden: readonly { at: Point; color: string; /** The leader: bigger, in a gold ring. */ crown?: boolean }[], marked?: readonly { readonly at: Point; readonly color: string; readonly big?: boolean }[]): void;
}

/** The small map. It draws itself as you explore, unless you know the place already. A `strip` is as tall as the map of a level and shows only the part around you. */
export function makeChart(level: LevelDef, field: Field, colors: Biome['chart'], known = false, strip = false): Chart {
  const ROCK: Rgba = [...colors.rock, 255];
  const WATER: Rgba = [...colors.water, 255];
  const { left, right, bottom, top } = level.world;
  const roof = Math.min(top, highestWater(level) + 1);
  const scale = strip ? STRIP_TALL / (roof - bottom) : Math.min(LONG / (right - left), TALL / (roof - bottom));
  const W = Math.round((right - left) * scale);
  const H = Math.round((roof - bottom) * scale);
  const whole = document.createElement('canvas');
  whole.width = W;
  whole.height = H;
  const shownW = Math.min(W, LONG);
  const canvas = document.createElement('canvas');
  canvas.width = shownW;
  canvas.height = H;
  canvas.setAttribute('aria-label', known ? 'Map' : 'Map of what you have explored');
  const out = canvas.getContext('2d')!;
  const g = whole.getContext('2d')!;
  const picture = g.createImageData(W, H);
  const seen = new Uint8Array(W * H).fill(known ? 1 : 0);
  const rock = new Uint8Array(W * H);
  /** Colours this part of the picture. */
  const paint = (i0: number, i1: number, j0: number, j1: number): void => {
    const [a, b, c, d] = [Math.max(0, Math.floor(i0)), Math.min(W, Math.ceil(i1)), Math.max(0, Math.floor(j0)), Math.min(H, Math.ceil(j1))];
    for (let j = c; j < d; j++) for (let i = a; i < b; i++) picture.data.set(!seen[j * W + i] ? UNKNOWN : rock[j * W + i] ? ROCK : WATER, (j * W + i) * 4);
    if (b > a && d > c) g.putImageData(picture, 0, 0, a, c, b - a, d - c);
  };
  const survey = (from: number, to: number): void => {
    for (let j = 0; j < H; j++) for (let i = Math.max(0, from); i < Math.min(W, to); i++) rock[j * W + i] = field.solid(left + (i + 0.5) / scale, roof - (j + 0.5) / scale) < 0 ? 1 : 0;
    paint(from, to, 0, H);
  };
  const at = ([x, y]: Point): Point => [(x - left) * scale, Math.max(0, roof - y) * scale];
  const visited = (p: Point): boolean => {
    const [i, j] = at(p);
    return seen[Math.floor(j) * W + Math.floor(i)] === 1;
  };
  const look = (you: Point): void => {
    const [ci, cj] = at(you);
    const rx = SEE_X * scale;
    const ry = SEE_Y * scale;
    for (let j = Math.max(0, Math.floor(cj - ry)); j < Math.min(H, cj + ry); j++) {
      for (let i = Math.max(0, Math.floor(ci - rx)); i < Math.min(W, ci + rx); i++) if (((i - ci) / rx) ** 2 + ((j - cj) / ry) ** 2 < 1) seen[j * W + i] = 1;
    }
    paint(ci - rx, ci + rx, cj - ry, cj + ry);
  };
  survey(0, W);
  /** Copies the map, or the part around you, to the page. Returns how to draw a dot on it. */
  function show(you: Point, lens: boolean): (p: Point, color: string, r: number, kept?: boolean) => void {
    const [w, h] = lens ? [LENS, LENS] : [shownW, H];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const zoom = lens ? LENS / 2 / (LENS_SEES * scale) : 1;
    const [ci, cj] = lens ? at(you) : [Math.max(w / 2, Math.min(W - w / 2, at(you)[0])), H / 2];
    const place = (p: Point): Point => {
      const [i, j] = at(p);
      const [x, y] = [(i - ci) * zoom, (j - cj) * zoom];
      const k = lens ? Math.min(1, (LENS / 2 - 14) / (Math.hypot(x, y) || 1)) : 1;
      return [w / 2 + x * k, h / 2 + y * k];
    };
    out.fillStyle = lens ? `rgb(${UNKNOWN.slice(0, 3).join()})` : '#0000';
    out.clearRect(0, 0, w, h);
    out.fillRect(0, 0, w, h);
    out.drawImage(whole, w / 2 - ci * zoom, h / 2 - cj * zoom, W * zoom, H * zoom);
    return (p, color, r, kept = false) => {
      const [px, y] = place(p);
      // What you look for sits on the edge while it is farther off than the map shows.
      const x = kept ? Math.max(5, Math.min(w - 5, px)) : px;
      out.fillStyle = color;
      out.beginPath();
      out.arc(x, y, lens ? r * 2.2 : r, 0, 7);
      // A dark edge, so a blue friend shows on the blue water.
      out.strokeStyle = '#05042ecc';
      out.lineWidth = lens ? 4 : 2;
      out.stroke();
      out.fill();
    };
  }
  const chart: Chart = {
    canvas,
    water() {
      const only = document.createElement('canvas');
      [only.width, only.height] = [W, H];
      const o = only.getContext('2d')!;
      const p = o.createImageData(W, H);
      for (let i = 0; i < W * H; i++) if (seen[i] && !rock[i] && Math.floor(i / W) >= scale) p.data.set(GLOW, i * 4);
      o.putImageData(p, 0, 0);
      return smoothed(only);
    },
    lens: false,
    recall: (places) => places.forEach(look),
    dug: (from, to) => survey(Math.floor((from - left) * scale), Math.ceil((to - left) * scale)),
    draw(you, always, hidden, marked = []) {
      if (!known) look(you);
      const dot = show(you, chart.lens);
      for (const h of hidden) {
        if (!visited(h.at)) continue;
        if (h.crown) dot(h.at, '#ffd34d', 5.5);
        dot(h.at, h.color, 3);
      }
      for (const p of always) dot(p, '#ffd98a', 3.5, true);
      for (const m of marked) dot(m.at, m.color, m.big ? 6 : 4, true);
      dot(you, '#ffffff', 3.5);
    },
  };
  return chart;
}
