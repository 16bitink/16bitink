import { ringLaneCount } from '../sim/netCore';
import type { Control, Junction, Road } from '../sim/types';
import { wagesOf } from './economy';
import type { City } from './state';

/**
 * What a junction costs to run and how safe it is, at real figures (docs/inkroad-build.md "Roundabout or signals").
 *
 * Signals, a year (US, FHWA Roundabouts guide FHWA-RD-00-067 3.7.3.2 and the ITS JPO cost database):
 * power about 3,000; controller, lamps and detector loops 400 to 1,200; a retiming every 3 to 5 years at 2,500 to 3,100;
 * a new controller about 13,500 every 10 years (a signal lasts 10, a roundabout 25). Together about 6,000: 500 a month.
 * Smart (adaptive) signals: about 10,000 a year (ITS JPO 2026: 10,050 O&M an intersection): 850 a month.
 * A roundabout has no power or timing to pay, only its signs, markings and the planted island: an estimate of 1,500 a year.
 */
export const CONTROL_RUN: Readonly<Record<Control, number>> = { yield: 0, roundabout: 125, signal: 500, smart: 850 };

/**
 * Crashes at a roundabout as a share of the same junction with signals or give-way signs. FHWA-RD-00-067 Exhibit 2-1
 * (11 US conversions): single-lane rings -51% of all crashes (-73% injury), two-lane rings -29% (-31%). IIHS: 35 to 47%
 * fewer crashes, 72 to 80% fewer injury crashes. The game's crash is a bent bumper of any kind: all crashes.
 */
export const RING_CRASHES: Readonly<Record<1 | 2, number>> = { 1: 0.49, 2: 0.71 };

/** Notes a month to run this control, at the city's wages. */
export const controlRun = (c: Pick<City, 'def'>, control: Control): number => wagesOf(c, CONTROL_RUN[control]);

const isSignal = (j: Junction): boolean => j.control === 'signal' || j.control === 'smart';

/** A month's power and upkeep of every signal in the city. */
export const signalsCost = (c: City): number => c.net.junctions.filter(isSignal).reduce((n, j) => n + controlRun(c, j.control), 0);

/** A month's signs and planting of every roundabout. */
export const ringsCost = (c: City): number => c.net.junctions.filter((j) => j.control === 'roundabout').reduce((n, j) => n + controlRun(c, j.control), 0);

/** How many crashes this junction has against the same crossroads with signals: fewer on a ring, fewest on a small one. */
export function crashShare(j: Junction, arms: readonly Road[]): number {
  if (j.control !== 'roundabout') return 1;
  return RING_CRASHES[ringLaneCount(arms) === 1 ? 1 : 2];
}
