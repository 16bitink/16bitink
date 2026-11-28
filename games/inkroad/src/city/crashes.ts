import type { Junction, Road } from '../sim/types';
import { crashShare } from './junctionCosts';
import { mixSeed } from './rng';
import { sore } from './score';
import type { City } from './state';
import { emit, roadById } from './state';

/**
 * Bent bumpers at junctions on a day of bad weather (rain, fog, snow, sandstorm: `c.weather.speed` under 1).
 * A roundabout has about half the crashes of the same crossroads with signals (junctionCosts RING_CRASHES).
 */
export const CRASH = {
  /** A second's chance at a busy junction on a day at 0.7 speed. */
  chance: 0.004,
  /** A road's flow that counts as busy (as the pothole roll: ageing.ts). */
  busy: 12,
  most: 2,
  /** How bad the weather is: 1 - speed, at which `chance` holds. */
  weather: 0.3,
} as const;

const groundArms = (c: City, j: Junction): readonly Road[] => j.arms.map((id) => roadById(c, id)).filter((r): r is Road => r !== undefined && !r.flyover);

/** How busy a junction is: its arms' mean flow against a busy road's, at most twice. */
function busyness(c: City, arms: readonly Road[]): number {
  if (arms.length === 0) return 0;
  const flow = arms.reduce((n, r) => n + c.traffic.roadStats(r.id).flow, 0) / arms.length;
  return Math.min(2, flow / CRASH.busy);
}

/** This junction's chance of a crash this second. */
export function crashChance(c: City, j: Junction): number {
  const arms = groundArms(c, j);
  if (arms.length < 3) return 0;
  const bad = Math.max(0, 1 - c.weather.speed) / CRASH.weather;
  return CRASH.chance * bad * busyness(c, arms) * crashShare(j, arms);
}

/** Once a second of a day of bad weather: a junction may have a crash, which the streets remember. */
export function tickCrashes(c: City): void {
  if (c.weather.speed >= 1 || c.weather.crashes >= CRASH.most) return;
  const second = Math.floor(c.clock);
  for (const j of c.net.junctions) {
    const roll = (mixSeed(c.seed, c.year, c.season, second, j.id, 77) % 10000) / 10000;
    if (roll >= crashChance(c, j)) continue;
    c.weather = { ...c.weather, crashes: c.weather.crashes + 1 };
    c.day.stats.crashes += 1;
    const at = { x: j.x, y: j.y };
    sore(c, { bar: 'streets', kind: 'crash', at, weight: 2.2, lot: null, n: 1 });
    emit(c, { t: 'incident', kind: 'crash', at, text: 'Two cars met in the junction. Both said sorry. Both meant the other one.' });
    return;
  }
}
