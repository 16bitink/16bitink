import type { CityView, Control, Junction, Road } from '../../sim/types';
import { inflow, type Inflow } from '../../ui/panels/controls';
import { roadOf, sideOf } from '../places';

/**
 * Roundabout or signals, as a traffic engineer picks (FHWA Roundabouts guide; docs/inkroad-build.md "Roundabout or signals"):
 * traffic even from all sides and within a ring's capacity: a roundabout. One road much busier, a very busy avenue
 * or boulevard, or no room for the ring: signals, smart ones if open. Pure: the same city says the same.
 */
const FEW = 4; // cars seen before anyone can judge
/** One side brings this share of the cars: it would starve the others on a ring. */
export const DOMINANT = 0.52;
/** Cars a second a single ring carries at most (the junction table: 0.62 street, 0.63 avenue); past most of it, signals. */
const RING_FULL = 0.5;
const EARLY = 20; // seconds of the day before a rate means anything

export interface Pick { readonly control: Control; readonly why: string }

const WHY = {
  even: 'Traffic comes evenly from all sides: a roundabout lets them take turns without stopping.',
  heavy: (side: string): string => `Most cars come from the ${side}: signals give that road a long green, where a roundabout would keep the side roads waiting for a gap.`,
  big: (road: string): string => `This ${road} brings more cars than one ring can take: signals move them in long greens, lane by lane.`,
  room: 'No room for a ring here: signals fit in the crossroads as it is.',
  noSignals: 'No signals in this year\'s toolbox yet: a roundabout still gives everyone a turn.',
  noRing: 'No roundabouts in this year\'s toolbox: signals give each side its turn.',
} as const;

const arms = (city: CityView, j: Junction): readonly Road[] => j.arms.map((id) => roadOf(city, id)).filter((r): r is Road => r !== undefined && !r.flyover);

/** The busy road that is too much for a ring: a boulevard or motorway, or an avenue carrying near a ring's most. */
function bigRoad(city: CityView, j: Junction, f: Inflow): Road | null {
  const rate = f.cars / Math.max(EARLY, city.clock);
  return arms(city, j).find((r) => r.type === 'boulevard' || r.type === 'highway' || (r.type === 'avenue' && rate >= RING_FULL)) ?? null;
}

/** Refused for room, not for money or the toolbox. */
const noRoom = (city: CityView, j: Junction): boolean => {
  if (j.control === 'roundabout') return false;
  const q = city.quote({ t: 'control', node: j.id, control: 'roundabout' });
  return !q.ok && /^(No room|Too little space)/.test(q.why ?? '');
};

/** The side most cars come from, for the why. */
function heaviestSide(city: CityView, j: Junction): string {
  const by = new Map<number, number>();
  for (const m of city.movements(j.id)) if (!m.flyover) by.set(m.fromRoad, (by.get(m.fromRoad) ?? 0) + m.cars);
  const top = [...by.entries()].sort((a, b) => b[1] - a[1])[0];
  return (top ? sideOf(city, j, top[0]).toLowerCase() : '') || 'busy side';
}

/** What the flows ask for, before the toolbox has its say. */
function wanted(city: CityView, j: Junction, f: Inflow): { readonly ring: boolean; readonly why: string } {
  if (f.top >= DOMINANT) return { ring: false, why: WHY.heavy(heaviestSide(city, j)) };
  const big = bigRoad(city, j, f);
  if (big) return { ring: false, why: WHY.big(big.type === 'highway' ? 'motorway' : big.type) };
  if (noRoom(city, j)) return { ring: false, why: WHY.room };
  return { ring: true, why: WHY.even };
}

/** The control this junction's measured flows ask for, with one line of why; null when nothing is known or it has it. */
export function pickControl(city: CityView, node: number): Pick | null {
  const j = city.junctions.find((x) => x.id === node);
  if (!j) return null;
  const f = inflow(city.movements(node));
  if (f.cars < FEW) return null;
  const open = city.controls;
  const lights: Control | null = open.includes('smart') ? 'smart' : open.includes('signal') ? 'signal' : null;
  const w = wanted(city, j, f);
  const ringOpen = open.includes('roundabout') && !noRoom(city, j);
  const pick: Pick | null = w.ring
    ? (open.includes('roundabout') ? { control: 'roundabout', why: w.why } : lights ? { control: lights, why: WHY.noRing } : null)
    : (lights ? { control: lights, why: w.why } : ringOpen ? { control: 'roundabout', why: WHY.noSignals } : null);
  return pick && pick.control !== j.control ? pick : null;
}
