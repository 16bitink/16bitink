import type { WhaleId } from './art/ids';
import type { MealId } from './art/meals';
import { T } from './timeline';

/**
 * The size ladder: thirteen real whales, dolphins and porpoises, smallest to
 * biggest, each with the length the ladder uses (script.md's table), its
 * "= N YOU" next to a 5 ft 9 in (1.75 m) you, its evidence stamp, and the
 * real meal it gulps on screen. Perucetus is not a step: it only appears as
 * a dashed ESTIMATED ghost in the twist.
 */

export type Evidence = 'MEASURED' | 'ESTIMATED' | 'REPORTED';
/** Stamps that are verdicts (the myths and the claims), all worded as in script.md. */
export type Verdict = Evidence | 'CLAIMED' | 'NEVER VERIFIED' | 'NEVER RELIABLY MEASURED' | 'RECORDS DOUBTED' | 'HALF TRUE' | 'SOURCES DIFFER' | 'DISPUTED';

export interface Meal {
  readonly id: MealId;
  /** The meal's length (a swarm: across), metres. */
  readonly length: number;
  /** When it's gulped (the jaw shuts on it). */
  readonly at: number;
  readonly label: string;
}

export interface Step {
  readonly id: WhaleId;
  readonly name: string;
  /** The ladder's length, metres, and feet (the narration's number). */
  readonly length: number;
  readonly feet: number;
  readonly size: string;
  readonly stamp: Evidence;
  /** A small line under the stamp: what the ladder's number is. */
  readonly basis: string;
  /** Raised this many metres above the usual snout height (a tusk over your head, a long flipper off the sand). */
  readonly lift?: number;
  /** When it glides in (the camera's zoom starts). */
  readonly from: number;
  readonly meal: Meal;
}

/** You: 5 ft 9 in. */
export const YOU_M = 1.75;
export const YOU_FT = 5.75;

/** "= N YOU" from feet, as script.md writes it: two decimals under one, one decimal from there ("9.0"). */
export function youOf(feet: number): string {
  const n = feet / YOU_FT;
  return n < 1 ? n.toFixed(2) : n.toFixed(1);
}

const meal = (id: MealId, length: number, at: number, label: string): Meal => ({ id, length, at, label });

export const STEPS: readonly Step[] = [
  { id: 'vaquita', name: 'VAQUITA', length: 1.5, feet: 4.9, size: '4.9 FT (1.5 M)', stamp: 'MEASURED', basis: 'MOTHER · PHOTOGRAPHED 2025', from: T.smallest0, meal: meal('smallFish', 0.15, T.smallFish + 0.5, 'SMALL FISH') },
  { id: 'porpoise', name: 'HARBOUR PORPOISE', length: 1.7, feet: 5.5, size: '5.5 FT (1.7 M)', stamp: 'REPORTED', basis: 'RANGE 5–5.5 FT (1.5–1.7 M)', from: T.step2 - 0.1, meal: meal('herring', 0.25, T.herring2 + 0.4, 'HERRING') },
  { id: 'bottlenose', name: 'BOTTLENOSE DOLPHIN', length: 3.0, feet: 10, size: '10 FT (3.0 M)', stamp: 'REPORTED', basis: 'PICKED IN NOAA RANGE', from: T.step3 - 0.1, meal: meal('fish', 0.35, T.fish3 + 0.4, 'FISH') },
  { id: 'beluga', name: 'BELUGA', length: 4.0, feet: 13, size: '13 FT (4.0 M)', stamp: 'REPORTED', basis: 'PICKED IN NOAA RANGE', from: T.step4 - 0.1, meal: meal('salmon', 0.7, T.salmon4 + 0.5, 'SALMON') },
  { id: 'narwhal', name: 'NARWHAL', length: 4.6, feet: 15, size: '15 FT (4.6 M)', stamp: 'REPORTED', basis: 'BODY · 13–18 FT (4.0–5.5 M)', lift: 2.0, from: T.step5 - 0.1, meal: meal('cod', 0.35, T.cod + 0.5, 'ARCTIC COD') },
  { id: 'pilot', name: 'LONG-FINNED PILOT WHALE', length: 6.7, feet: 22, size: '22 FT (6.7 M)', stamp: 'REPORTED', basis: 'RANGE 19–25 FT (5.8–7.6 M)', from: T.step6 - 0.1, meal: meal('squid', 0.5, T.squid6 + 0.4, 'SQUID') },
  { id: 'orca', name: 'ORCA', length: 7.6, feet: 25, size: '25 FT (7.6 M)', stamp: 'REPORTED', basis: 'BIG MALE', from: T.step7 - 0.1, meal: meal('salmon', 0.8, T.salmon7 + 0.5, 'SALMON') },
  { id: 'gray', name: 'GRAY WHALE', length: 13.7, feet: 45, size: '45 FT (13.7 M)', stamp: 'REPORTED', basis: 'NOAA 42–49 FT (12.8–14.9 M)', from: T.jump - 0.2, meal: meal('amphipods', 2.5, T.amphipods + 0.7, 'AMPHIPODS') },
  { id: 'humpback', name: 'HUMPBACK', length: 14.6, feet: 48, size: '48 FT (14.6 M)', stamp: 'REPORTED', basis: 'ADULT', lift: 2.4, from: T.step9 - 0.1, meal: meal('krill', 3, T.gulp9, 'KRILL + HERRING') },
  { id: 'sperm', name: 'SPERM WHALE', length: 16, feet: 52, size: '52 FT (16 M)', stamp: 'REPORTED', basis: 'BIG MALE', from: T.step10 - 0.1, meal: meal('giantSquid', 10, T.giant8 + 0.5, 'GIANT SQUID') },
  { id: 'bowhead', name: 'BOWHEAD', length: 16, feet: 52, size: '52 FT (16 M)', stamp: 'REPORTED', basis: 'TYPICAL ADULT · SAME LENGTH', lift: 1.0, from: T.step11 - 0.1, meal: meal('copepods', 4, T.perYear - 0.3, 'COPEPODS + KRILL') },
  { id: 'fin', name: 'FIN WHALE', length: 21.5, feet: 70, size: '70 FT (21.5 M)', stamp: 'REPORTED', basis: 'AVERAGE ADULT', lift: 3.2, from: T.step12 - 0.1, meal: meal('krill', 5, T.krill12 + 0.9, 'KRILL · HERRING · CAPELIN') },
  { id: 'blue', name: 'BLUE WHALE', length: 25, feet: 82, size: '82 FT (25 M)', stamp: 'REPORTED', basis: 'GROWN FEMALE', lift: 4.0, from: T.step13 - 0.1, meal: meal('krill', 6, T.krill13 + 0.6, 'KRILL') },
];

/** The step on the ladder at t: -1 before the first (the cold open). */
export function stepAt(t: number): number {
  let i = -1;
  STEPS.forEach((st, k) => {
    if (t >= st.from) i = k;
  });
  return i;
}
