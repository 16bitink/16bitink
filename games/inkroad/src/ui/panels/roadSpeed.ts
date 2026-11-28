import type { LaneStats, Road } from '../../sim/types';
import { pct } from '../format';
import { kv, meter, type PanelCtx } from './shared';
import { BUSY_RATIO } from './road';

const POINTS = ['Eastbound', 'Northbound', 'Westbound', 'Southbound'] as const;

/** The way a road runs, screen y down: its line's start to its end, as the nearest of the four points. */
export function bound(r: Pick<Road, 'line'>, dir: 1 | -1): string {
  const a = r.line[0]!, b = r.line[r.line.length - 1]!;
  const turn = Math.atan2(-(b.y - a.y) * dir, (b.x - a.x) * dir);
  return POINTS[(((Math.round(turn / (Math.PI / 2)) % 4) + 4) % 4)]!;
}

/** One speed row per direction (and a line of lanes when a direction has more than one), so a jam in one way is not blamed on both. */
export function speedRows(c: PanelCtx, r: Road): string {
  const lanes = c.city.laneStats(r.id);
  return ([1, -1] as const).map((dir) => rowOf(r, dir, lanes.filter((l) => l.dir === dir))).join('');
}

function rowOf(r: Road, dir: 1 | -1, lanes: readonly LaneStats[]): string {
  if (lanes.length === 0) return '';
  const cars = lanes.reduce((p, l) => p + l.cars, 0);
  const speed = cars > 0 ? lanes.reduce((p, l) => p + l.speedRatio * l.cars, 0) / cars : Math.min(...lanes.map((l) => l.speedRatio));
  const label = r.oneWay ? 'Speed' : `Speed ${bound(r, dir).toLowerCase()}`;
  const per = lanes.length > 1 ? `<div class="small dim">${lanes.map((l, i) => `lane ${i + 1} ${pct(l.speedRatio)}`).join(', ')}</div>` : '';
  return `${kv(label, pct(speed))}${meter(speed, speed < BUSY_RATIO)}${per}`;
}
