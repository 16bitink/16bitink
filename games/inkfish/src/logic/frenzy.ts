export interface FrenzyState {
  /** 0..1 */
  readonly meter: number;
}

/**
 * A meal fills a fifth of the meter, and a full meter takes ~16 s to drain:
 * two quick meals make x2, a fish every couple of seconds builds to x5, and
 * eating slower than one every ~3.5 s never builds a combo.
 */
export const FRENZY_GAIN = 0.2;
export const FRENZY_DRAIN_PER_SEC = 0.06;
export const MAX_MULTIPLIER = 5;

export const initialFrenzy: FrenzyState = { meter: 0 };

export function feedFrenzy(state: FrenzyState): FrenzyState {
  return { meter: Math.min(1, state.meter + FRENZY_GAIN) };
}

/** The meter cools between meals, unless the level holds it (`modifiers.frenzyHold`, Feeding Frenzy). */
export function drainFrenzy(state: FrenzyState, dtSec: number, hold = false): FrenzyState {
  if (hold) return state;
  return { meter: Math.max(0, state.meter - FRENZY_DRAIN_PER_SEC * dtSec) };
}

export function frenzyMultiplier(state: FrenzyState): number {
  return Math.min(MAX_MULTIPLIER, 1 + Math.floor(state.meter * (MAX_MULTIPLIER - 1) + 1e-9));
}

/**
 * Each step of the frenzy has a name, from x2 up to the top. x5 drains back to
 * x4 almost at once, so the top two share one name: the HUD and the shout over
 * your fish never call the same frenzy two things.
 */
const STEP_NAMES: readonly string[] = ['', '', 'Hungry', 'Frenzy', 'Ink Frenzy', 'Ink Frenzy'];

export function frenzyLabel(multiplier: number): string {
  return STEP_NAMES[Math.min(MAX_MULTIPLIER, Math.max(0, Math.floor(multiplier)))] ?? '';
}

/**
 * The highest step reached in this frenzy, so each step is named once: the
 * meter slips back a step between meals, and climbing back is not news. A
 * frenzy that runs out (x1) starts over.
 */
export function frenzyPeak(peak: number, multiplier: number): number {
  return multiplier <= 1 ? 1 : Math.max(peak, multiplier);
}

/** A climb from the step already named to `multiplier` is worth a shout only if it reaches a new name. */
export function namesNewStep(peak: number, multiplier: number): boolean {
  return multiplier > peak && frenzyLabel(multiplier) !== frenzyLabel(peak);
}

/** What pops up over your fish when the frenzy climbs a step. */
export function frenzyShout(multiplier: number): string {
  const name = frenzyLabel(multiplier);
  return !name || name.endsWith('!') ? name : `${name}!`;
}
