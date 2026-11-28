/**
 * Cars standing in a running lane (round 8, the coordinator's gridlock): a year of a city played by a bot, sampled
 * every few steps; a car the sim holds standing on a lane (a stand-in, a car kept at the road, a double-parked or
 * broken-down one) is timed from when it first stood there.
 */
import type { CityView } from '../src/sim/types';
import type { Bot } from '../src/city/bots/tools';
import type { CarStore } from '../src/sim/store';
import { LANE_T } from '../src/sim/track';

/** The same moments in a day the bots act at (src/city/bots/play.ts). */
const NOON = 45, EVENING = 100, TICK = 5;

export interface Standers { readonly longest: number; readonly over: number; readonly mostOver: number; readonly who: readonly string[] }

/** Plays one year with `bot`; `limit`: seconds of clock a car may stand in a lane before it counts. */
export function standersInYear(city: CityView, bot: Bot, limit = 60): Standers {
  const since = new Map<number, number>();
  let longest = 0, over = 0, mostOver = 0;
  const who = new Set<string>();
  const year = city.year;
  bot.act(city, 'yearStart', 0);
  city.apply({ t: 'next' });
  while (city.year === year && city.phase !== 'replaced' && city.phase !== 'cityDone') {
    if (city.phase !== 'day') { bot.act(city, 'review', 0); city.apply({ t: 'next' }); since.clear(); continue; }
    bot.act(city, 'dawn', 0);
    let noon = false, evening = false;
    while (city.phase === 'day') {
      city.advance(TICK);
      if (!noon && city.clock >= NOON) { noon = true; bot.act(city, 'noon', 0); }
      if (!evening && city.clock >= EVENING) { evening = true; bot.act(city, 'evening', 0); }
      const n = sample(city, since, limit);
      over = n.over;
      mostOver = Math.max(mostOver, n.over);
      longest = Math.max(longest, n.longest);
      for (const w of n.who) who.add(w);
    }
  }
  return { longest, over, mostOver, who: [...who] };
}

function sample(city: CityView, since: Map<number, number>, limit: number): { over: number; longest: number; who: string[] } {
  const s = city.cars as unknown as CarStore;
  const now = new Set<number>();
  for (let i = 0; i < s.count; i++) {
    if (!s.alive[i] || s.state[i]! < 2 || s.track[i]?.kind !== LANE_T) continue;
    now.add(s.uid[i]!);
    if (!since.has(s.uid[i]!)) since.set(s.uid[i]!, city.clock);
  }
  for (const u of [...since.keys()]) if (!now.has(u)) since.delete(u);
  const ages = [...since.values()].map((t) => city.clock - t);
  const who: string[] = [];
  for (const [u, t] of since) if (city.clock - t > limit) { const i = s.slotOf.get(u)!; who.push(`${u} st${s.state[i]} ${s.track[i]?.key} s${s.s[i]!.toFixed(0)} until${s.until[i]!.toFixed(0)} tag${s.tag[i]}`); }
  return { over: ages.filter((a) => a > limit).length, longest: Math.max(0, ...ages), who };
}
