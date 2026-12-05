import { describe, expect, it } from 'vitest';
import { addMeal, bankRows, emptyTally, totalMeals } from '../src/logic/meals';

describe('meal tally', () => {
  it('counts each kind of meal, without changing the tally it was given', () => {
    const a = addMeal(emptyTally, { kind: 'fish', id: 'blenny' });
    const b = addMeal(a, { kind: 'fish', id: 'blenny' });
    const c = addMeal(b, { kind: 'bird', id: 'tern' });
    expect(emptyTally).toEqual([]);
    expect(a).toEqual([{ kind: 'fish', id: 'blenny', count: 1 }]);
    expect(c).toEqual([
      { kind: 'fish', id: 'blenny', count: 2 },
      { kind: 'bird', id: 'tern', count: 1 },
    ]);
    expect(totalMeals(c)).toBe(3);
  });

  it('keeps fish and birds apart', () => {
    const t = addMeal(addMeal(emptyTally, { kind: 'fish', id: 'minnow' }), { kind: 'bird', id: 'tern' });
    expect(t).toHaveLength(2);
  });

  it('shows the most eaten first, ties in the order they were first eaten', () => {
    const meals = ['minnow', 'blenny', 'blenny', 'perch', 'perch', 'sculpin'] as const;
    const t = meals.reduce((acc, id) => addMeal(acc, { kind: 'fish', id }), emptyTally);
    const { rows, others } = bankRows(t, 10);
    expect(rows.map((r) => r.id)).toEqual(['blenny', 'perch', 'minnow', 'sculpin']);
    expect(others).toBe(0);
  });

  it('folds whatever does not fit into one "others" count', () => {
    const t = (['minnow', 'blenny', 'perch', 'sculpin', 'sculpin'] as const).reduce((acc, id) => addMeal(acc, { kind: 'fish', id }), emptyTally);
    const { rows, others } = bankRows(t, 2);
    expect(rows.map((r) => r.id)).toEqual(['sculpin', 'minnow']);
    expect(others).toBe(2);
  });
});
