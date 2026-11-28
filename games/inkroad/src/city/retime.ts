/**
 * Signal retiming, as a traffic engineer does it (the owner, 2026-11-28: one paid button instead of green sliders).
 * Webster's method: each phase gets green in proportion to its critical flow, the busiest approach that moves in it.
 * A real retiming study costs about $2,500-3,100 a junction (ITS JPO; docs/inkroad-build.md "Roundabout or signals").
 */
import { signalPhases } from '../sim/network';
import type { Id, Movement } from '../sim/types';
import type { City } from './state';

/** Notes for one retiming study at base prices (an engineer's counts and a new timing plan). */
export const RETIME_COST = 3_000;
/** No phase ever gets less green than this share, so a quiet side is never starved. */
export const RETIME_MIN_GREEN = 0.15;
/** Cars seen at the junction before a study means anything. */
export const RETIME_MIN_CARS = 6;
/** A timing within this share of the traffic's needs fits: no study to sell. */
export const RETIME_FITS = 0.04;

/** Cars arriving on one road, over all its turns. */
const arrivals = (moves: readonly Movement[], road: Id): number => moves.filter((m) => m.fromRoad === road).reduce((a, m) => a + m.cars, 0);

/** Each phase's critical flow: its busiest approach. */
function criticalFlows(phases: readonly (readonly Id[])[], moves: readonly Movement[]): number[] {
  return phases.map((arms) => Math.max(0, ...arms.map((a) => arrivals(moves, a))));
}

/** Shares in proportion to the flows, none under the minimum, summing to 1. */
function shares(flows: readonly number[]): number[] {
  const total = flows.reduce((a, b) => a + b, 0);
  const raw = flows.map((f) => Math.max(RETIME_MIN_GREEN, f / total));
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((r) => Math.round((r / sum) * 100) / 100);
}

/** The green split the junction's measured traffic asks for, or null with too little traffic to judge. */
export function timedSplit(c: City, node: Id, moves: readonly Movement[] = c.traffic.movements(node)): number[] | null {
  const phases = signalPhases(c.net, node);
  if (phases.length < 2) return null;
  const flows = criticalFlows(phases, moves);
  if (flows.reduce((a, b) => a + b, 0) < RETIME_MIN_CARS) return null;
  return shares(flows);
}

/** How far the current split is from what the traffic asks for (largest share difference). */
export const misfit = (now: readonly number[], want: readonly number[]): number => Math.max(...want.map((w, i) => Math.abs(w - (now[i] ?? 0))));
