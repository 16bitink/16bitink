import type { Biome } from '../engine/biomes';
import type { Field } from '../levels/field';
import { highestWater } from '../levels/flood';
import type { LevelDef, Point } from '../levels/types';

const LONG = 264;
const TALL = 150;
const SEE_X = 11;
const SEE_Y = 8;
type Rgba = readonly [number, number, number, number];
const UNKNOWN: Rgba = [10, 10, 50, 150];

export interface Chart {
  readonly canvas: HTMLCanvasElement;
  /** `hidden` dots only show where you have been. */
  draw(you: Point, always: readonly Point[], hidden: readonly { at: Point; color: string }[]): void;
}

/** The small map. It draws itself as you explore. */
export function makeChart(level: LevelDef, field: Field, colors: Biome['chart']): Chart {
  const ROCK: Rgba = [...colors.rock, 255];
  const WATER: Rgba = [...colors.water, 255];
  const { left, right, bottom, top } = level.world;
  const roof = Math.min(top, highestWater(level) + 1);
  const scale = Math.min(LONG / (right - left), TALL / (roof - bottom));
  const W = Math.round((right - left) * scale);
  const H = Math.round((roof - bottom) * scale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute('aria-label', 'Map of what you have explored');
  const g = canvas.getContext('2d')!;
  const picture = g.createImageData(W, H);
  const seen = new Uint8Array(W * H);
  const rock = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) rock[j * W + i] = field.solid(left + (i + 0.5) / scale, roof - (j + 0.5) / scale) < 0 ? 1 : 0;
  const at = ([x, y]: Point): Point => [(x - left) * scale, Math.max(0, roof - y) * scale];
  const known = (p: Point): boolean => {
    const [i, j] = at(p);
    return seen[Math.floor(j) * W + Math.floor(i)] === 1;
  };
  const dot = (p: Point, color: string, r: number): void => {
    const [i, j] = at(p);
    g.fillStyle = color;
    g.beginPath();
    g.arc(i, j, r, 0, 7);
    g.fill();
  };
  const look = (you: Point): void => {
    const [ci, cj] = at(you);
    const rx = SEE_X * scale;
    const ry = SEE_Y * scale;
    for (let j = Math.max(0, Math.floor(cj - ry)); j < Math.min(H, cj + ry); j++) {
      for (let i = Math.max(0, Math.floor(ci - rx)); i < Math.min(W, ci + rx); i++) if (((i - ci) / rx) ** 2 + ((j - cj) / ry) ** 2 < 1) seen[j * W + i] = 1;
    }
  };
  return {
    canvas,
    draw(you, always, hidden) {
      look(you);
      for (let k = 0; k < seen.length; k++) picture.data.set(!seen[k] ? UNKNOWN : rock[k] ? ROCK : WATER, k * 4);
      g.putImageData(picture, 0, 0);
      for (const h of hidden) if (known(h.at)) dot(h.at, h.color, 3);
      for (const p of always) dot(p, '#ffd98a', 3.5);
      dot(you, '#ffffff', 3.5);
    },
  };
}
