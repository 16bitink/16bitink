/** A small picture of a map, drawn from the same numbers as the sea itself. */
import { biomeOf } from '../engine/biomes';
import type { Point } from '../levels/types';
import type { PartyMap } from './maps';

const NS = 'http://www.w3.org/2000/svg';
function part(tag: string, attrs: Readonly<Record<string, string | number>>): SVGElement {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
/** Up is up in the sea and down in a picture. */
const line = (path: readonly Point[]): string => path.map(([x, y]) => `${x},${-y}`).join(' ');

export function mapPicture(map: PartyMap): SVGElement {
  const { left, right, bottom } = map.world;
  const { chart } = biomeOf(map.biome);
  const [rock, water] = [`rgb(${chart.rock.join()})`, `rgb(${chart.water.join()})`];
  const svg = part('svg', { viewBox: `${left} ${-map.surface} ${right - left} ${map.surface - bottom}`, 'aria-hidden': 'true' });
  const stroke = (path: readonly Point[], wide: number, color: string): SVGElement =>
    part('polyline', { points: line(path), fill: 'none', stroke: color, 'stroke-width': wide, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  svg.append(
    part('rect', { x: left, y: -map.surface, width: right - left, height: map.surface - bottom, fill: rock }),
    part('polygon', { points: `${left},${-map.surface} ${line(map.ground)} ${right},${-map.surface}`, fill: water }),
    ...map.masses.map(([cx, y, rx, ry]) => part('ellipse', { cx, cy: -y, rx, ry, fill: rock })),
    ...(map.roots ?? []).map((r) => stroke(r.path, r.r + (r.tip ?? r.r), rock)),
    ...map.caves.map((c) => stroke(c.path, c.r * 2, water)),
    ...(map.cracks ?? []).map((c) => stroke(c.path, c.r * 2, water)),
  );
  return svg;
}
