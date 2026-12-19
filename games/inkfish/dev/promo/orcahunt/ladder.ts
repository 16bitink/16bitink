import type { AnimalId } from './art/animal';
import { T } from './timeline';

/**
 * The ladder: twelve real hunts, smallest prey to biggest, each beside the
 * two references that never leave the stage, a 25 ft (7.6 m) male orca and
 * you at 5 ft 9 in (1.75 m). Every number is script.md's (after its
 * fact-check), US first, metric in brackets. The ice (wave-washing) is the
 * unnumbered BONUS hunt between steps 8 and 9.
 */

export type Evidence = 'MEASURED' | 'ESTIMATED' | 'REPORTED';
export type Verdict = Evidence | 'CLAIMED' | 'UNPROVEN' | 'DEBATED' | 'FALSE (WILD)' | 'CLAIMED (HEADLINE)';

export interface Step {
  readonly id: AnimalId;
  readonly name: string;
  /** The ladder's length, metres (the range's top for the drawing). */
  readonly length: number;
  /** The size line: "UP TO 14 IN (36 CM) · 1.2 FT (0.36 M)". */
  readonly size: string;
  readonly you: string;
  readonly orca: string;
  readonly stamp: Evidence;
  /** The weight line, stamped with the step's stamp ('' for none). */
  readonly weight: string;
  /** When it glides in (the camera's zoom starts). */
  readonly from: number;
  /** The HUNT card's number (1..12). */
  readonly hunt: number;
}

export const YOU_M = 1.75;
export const ORCA_M = 7.6;

const step = (hunt: number, id: AnimalId, name: string, length: number, size: string, you: string, orca: string, stamp: Evidence, weight: string, from: number): Step => ({
  hunt, id, name, length, size, you, orca, stamp, weight, from,
});

export const STEPS: readonly Step[] = [
  step(1, 'herring', 'ATLANTIC HERRING', 0.36, 'UP TO 14 IN (36 CM) · 1.2 FT (0.36 M)', '0.2', '0.05', 'REPORTED', 'NOAA', T.smallest0 + 0.3),
  step(2, 'chinook', 'CHINOOK SALMON', 0.9, '~3 FT (0.9 M)', '0.5', '0.12', 'REPORTED', 'NOAA', T.step2 - 0.1),
  step(3, 'otterBack', 'SEA OTTER', 1.4, '4.5 FT (1.4 M)', '0.8', '0.18', 'REPORTED', '46–64 LB (21–29 KG) AVG, S. CALIFORNIA · UP TO 90 LB (41 KG), ALASKA', T.step3 - 0.1),
  step(4, 'harbourSeal', 'HARBOUR SEAL', 1.8, 'UP TO 6 FT (1.8 M)', '1.0', '0.24', 'REPORTED', 'UP TO 285 LB (129 KG)', T.step4 - 0.1),
  step(5, 'dallsPorpoise', "DALL'S PORPOISE", 2.3, '7.5 FT (2.3 M) · RANGE 7–8 FT (2.1–2.4 M)', '1.3', '0.30', 'REPORTED', 'UP TO 440 LB (200 KG)', T.step5 - 0.1),
  step(6, 'greatWhite', 'GREAT WHITE SHARK (YOUNG)', 2.5, '8.2 FT (2.5 M)', '1.4', '0.33', 'MEASURED', 'TOWNER ET AL. 2024', T.step6 - 0.1),
  step(7, 'stellerBull', 'STELLER SEA LION BULL', 3.4, 'UP TO 11 FT (3.4 M)', '1.9', '0.44', 'REPORTED', 'UP TO 2,500 LB (1,134 KG) · NOAA', T.step7 - 0.1),
  step(8, 'elephantSeal', 'NORTHERN ELEPHANT SEAL', 4.0, 'OVER 13 FT (4.0 M)', '2.3', '0.52', 'REPORTED', 'NEARLY 4,400 LB (1,995 KG) · NOAA', T.step8 - 0.1),
  step(9, 'gray', 'GRAY WHALE CALF (NEWBORN)', 4.9, '14–16 FT (4.3–4.9 M)', '2.4–2.8', '0.56–0.64', 'REPORTED', '~2,000 LB (910 KG) · NOAA', T.step9 - 0.1),
  step(10, 'whaleShark', 'WHALE SHARK (YOUNG)', 6, '16–20 FT (5–6 M)', '2.8–3.5', '0.64–0.8', 'ESTIMATED', 'PANCALDI ET AL. 2024', T.backLadder),
  step(11, 'minke', 'MINKE WHALE', 10.7, 'UP TO 35 FT (10.7 M)', '6.1', '1.4', 'REPORTED', 'UP TO 20,000 LB (9,070 KG) · 10 TONS · NOAA', T.step11 - 0.1),
  step(12, 'blue', 'BLUE WHALE (ADULT)', 22, '59–72 FT (18–22 M)', '10.3–12.5', '2.4–2.9', 'ESTIMATED', 'BREMER CANYON · TOTTERDELL ET AL. 2022', T.step12 - 0.1),
];

/** No step skipped: the full ladder. */
export const NO_SKIP: ReadonlySet<number> = new Set();

/** The step on the ladder at t: -1 before the first (the cold open). `skip` leaves steps out (a shorter cut's ladder). */
export function stepAt(t: number, skip: ReadonlySet<number> = NO_SKIP): number {
  let i = -1;
  STEPS.forEach((st, k) => {
    if (t >= st.from && !skip.has(k)) i = k;
  });
  return i;
}

/** The step before / after step i on the ladder, skipped steps left out (-1 / undefined at the ends). */
export function prevStep(i: number, skip: ReadonlySet<number> = NO_SKIP): number {
  let k = i - 1;
  while (k >= 0 && skip.has(k)) k--;
  return k;
}

export function nextStep(i: number, skip: ReadonlySet<number> = NO_SKIP): Step | undefined {
  let k = i + 1;
  while (k < STEPS.length && skip.has(k)) k++;
  return STEPS[k];
}

/** The HUNT card's count at t: the step's number once its name is said. */
export const huntAt = (t: number): number => {
  const i = stepAt(t);
  return i < 0 ? 0 : STEPS[i]!.hunt - (i === 9 && t < T.step10 ? 1 : 0);
};
