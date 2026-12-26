import type { Biome } from '../engine/biomes';
import type { Field } from '../levels/field';
import { highestWater } from '../levels/flood';
import type { LevelDef, Point } from '../levels/types';

const LONG = 264;
const TALL = 150;
/** On a phone the map is a round lens this wide in pixels, showing this many units to each side of you. */
const LENS = 176;
const LENS_SEES = 21;
const SEE_X = 11;
const SEE_Y = 8;
type Rgba = readonly [number, number, number, number];
const UNKNOWN: Rgba = [10, 10, 50, 150];

export interface Chart {
  readonly canvas: HTMLCanvasElement;
  /** Shows only the water around you, as a round lens. What lies outside sits on its edge. */
  lens: boolean;
  /** The rock between these two has changed. */
  dug(from: number, to: number): void;
  /** `hidden` dots only show where you have been. */
  draw(you: Point, always: readonly Point[], hidden: readonly { at: Point; color: string; /** The leader: bigger, in a gold ring. */ crown?: boolean }[], /** Water outside these two is freezing. */ warm?: readonly [number, number]): void;
}

/** The small map. It draws itself as you explore, unless you know the place already. */
export function makeChart(level: LevelDef, field: Field, colors: Biome['chart'], known = false): Chart {
  const ROCK: Rgba = [...colors.rock, 255];
  const WATER: Rgba = [...colors.water, 255];
  const { left, right, bottom, top } = level.world;
  const roof = Math.min(top, highestWater(level) + 1);
  const scale = Math.min(LONG / (right - left), TALL / (roof - bottom));
  const W = Math.round((right - left) * scale);
  const H = Math.round((roof - bottom) * scale);
  const whole = document.createElement('canvas');
  whole.width = W;
  whole.height = H;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute('aria-label', known ? 'Map' : 'Map of what you have explored');
  const out = canvas.getContext('2d')!;
  const g = whole.getContext('2d')!;
  const picture = g.createImageData(W, H);
  const seen = new Uint8Array(W * H).fill(known ? 1 : 0);
  const rock = new Uint8Array(W * H);
  const survey = (from: number, to: number): void => {
    for (let j = 0; j < H; j++) for (let i = Math.max(0, from); i < Math.min(W, to); i++) rock[j * W + i] = field.solid(left + (i + 0.5) / scale, roof - (j + 0.5) / scale) < 0 ? 1 : 0;
  };
  survey(0, W);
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
  };
  /** Copies the map, or the part around you, to the page. Returns how to draw a dot on it. */
  function show(you: Point, lens: boolean): (p: Point, color: string, r: number) => void {
    const [w, h] = lens ? [LENS, LENS] : [W, H];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    const zoom = lens ? LENS / 2 / (LENS_SEES * scale) : 1;
    const [ci, cj] = lens ? at(you) : [W / 2, H / 2];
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
    return (p, color, r) => {
      const [x, y] = place(p);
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
    lens: false,
    dug: (from, to) => survey(Math.floor((from - left) * scale), Math.ceil((to - left) * scale)),
    draw(you, always, hidden, warm) {
      if (!known) look(you);
      for (let k = 0; k < seen.length; k++) picture.data.set(!seen[k] ? UNKNOWN : rock[k] ? ROCK : WATER, k * 4);
      g.putImageData(picture, 0, 0);
      if (warm) {
        const [from, to] = warm.map((x) => Math.max(0, Math.min(W, (x - left) * scale))) as [number, number];
        g.fillStyle = '#c4ecffa0';
        g.fillRect(0, 0, from, H);
        g.fillRect(to, 0, W - to, H);
      }
      const dot = show(you, chart.lens);
      for (const h of hidden) {
        if (!visited(h.at)) continue;
        if (h.crown) dot(h.at, '#ffd34d', 5.5);
        dot(h.at, h.color, 3);
      }
      for (const p of always) dot(p, '#ffd98a', 3.5);
      dot(you, '#ffffff', 3.5);
    },
  };
  return chart;
}
