import { cityTime } from '../clock';
import type { City } from '../state';
import { emit } from '../state';
import { stepDeliveries } from './deliveries';
import { builds } from './lifecycle';
import { MATERIALS } from './recipes';
import { buildOf, crewFactor, pace, stageAt, usePer, work, workSeconds, workSecondsPerMonth, type SiteState } from './site';

/**
 * Every step of the day: the undrawn trips move on, and each site's crew turns its stock into progress over the work
 * time since the last step. A site short of stock stands; one standing for days has its builder complain.
 */

/** Working days in a game month (six a week). */
const WORKDAYS_A_MONTH = 26;
/** Days a site may stand for want of stock before its builder complains. */
export const STARVED_DAYS = 10;
/** A step that made under this share of what its crew could counts as standing. */
const STOOD = 0.3;

/** One step of construction. */
export function stepBuild(c: City): void {
  if (!builds(c)) return;
  const st = buildOf(c);
  const from = st.last ?? c.clock;
  st.last = c.clock;
  stepDeliveries(c);
  for (const s of st.sites.filter((x) => x.done === undefined)) stepSite(c, s, workSeconds(c, from, c.clock));
}

/** A site's work over `seconds` of work time: progress, standing for stock, done. */
function stepSite(c: City, s: SiteState, seconds: number): void {
  if (seconds <= 0) return;
  const could = pace(s.recipe) * crewFactor(s) * seconds;
  const made = work(s, seconds);
  if (could > 0 && made < could * STOOD && short(s)) standFor(c, s, seconds);
  else if (made > 0) s.starved = 0;
  if (s.progress >= 1) s.done = cityTime(c);
}

/** Is a site short of something its stage needs? */
const short = (s: SiteState): boolean => MATERIALS.some((m) => usePer(s.recipe, stageAt(s), m) > 0 && s.stock[m] < usePer(s.recipe, stageAt(s), m) * 1e-3);

/** It stood for want of stock: count the days, and its builder complains at the tenth. */
function standFor(c: City, s: SiteState, seconds: number): void {
  const was = s.starved;
  s.starved += (seconds / workSecondsPerMonth()) * WORKDAYS_A_MONTH;
  if (was < STARVED_DAYS && s.starved >= STARVED_DAYS) complain(c, s);
}


/** The builder's complaint: what the site is short of and for how long. */
function complain(c: City, s: SiteState): void {
  const l = c.lots.find((x) => x.id === s.lot);
  const lacking = MATERIALS.filter((m) => usePer(s.recipe, stageAt(s), m) > 0 && s.stock[m] <= 0);
  const who = l?.builder ?? 'The builders';
  emit(c, { t: 'toast', who: 'sulo', text: `${who === 'port' ? 'The Port Authority' : `${l?.name ?? 'A site'}'s builders`}: ${Math.round(s.starved)} days without ${lacking.join(' and ') || 'materials'}. Our lorries cannot get through.` });
}
