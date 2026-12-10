import type { SpeciesId } from '../levels/species';
import type { BirdId } from './birds';

/**
 * The level's food bank: what you ate and how many of each, shown on the
 * result screen. Fish and birds snapped from the sky both count.
 */
export type Meal = { readonly kind: 'fish'; readonly id: SpeciesId } | { readonly kind: 'bird'; readonly id: BirdId };
export type MealCount = Meal & { readonly count: number };
/** In the order each kind was first eaten. */
export type MealTally = readonly MealCount[];

export const emptyTally: MealTally = [];

const same = (a: Meal, b: Meal): boolean => a.kind === b.kind && a.id === b.id;

/** The tally with one more of this meal. */
export function addMeal(tally: MealTally, meal: Meal): MealTally {
  const known = tally.some((m) => same(m, meal));
  if (!known) return [...tally, { ...meal, count: 1 } as MealCount];
  return tally.map((m) => (same(m, meal) ? { ...m, count: m.count + 1 } : m));
}

export function totalMeals(tally: MealTally): number {
  return tally.reduce((n, m) => n + m.count, 0);
}

export interface BankRows {
  /** The most eaten first; ties keep the order they were first eaten. */
  readonly rows: MealTally;
  /** How many meals the kinds left out add up to. */
  readonly others: number;
}

/** The kinds that fit on the result card, at most `max`, and a count of the rest. */
export function bankRows(tally: MealTally, max: number): BankRows {
  const ranked = tally.map((m, order) => ({ m, order })).sort((a, b) => b.m.count - a.m.count || a.order - b.order).map((r) => r.m);
  const rows = ranked.slice(0, Math.max(0, max));
  return { rows, others: totalMeals(ranked.slice(rows.length)) };
}
