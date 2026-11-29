/**
 * Selecting a road from junction to junction, and rebuilding part of one by drawing over it (the owner, November 28;
 * docs/inkroad-build.md "Selecting and rebuilding part of a road").
 */
import { describe, expect, it } from 'vitest';
import { createCity } from '../src/city/city';
import { finishJobs } from '../src/city/crews';
import { commitNetwork } from '../src/city/network';
import type { City } from '../src/city/state';
import { pickRoad } from '../src/scenes/tools/pick';
import { stretchLine, stretchOf } from '../src/sim/stretch';
import type { Cell, CityView, Command, Road } from '../src/sim/types';
import { defOf, type Scenario } from './motion/lab';

const inner = (v: CityView): City => (v as unknown as { c: City }).c;
const c = (gx: number, gy: number): Cell => ({ gx, gy });

/**
 * A main street along row 10 (drawn in two strokes, joined at column 14) crossed by side streets at columns 8 and 20,
 * gates at every end. Only the side streets belong to the ministry.
 */
function town(strokes: readonly (readonly [number, number])[] = [[1, 14], [14, 28]]): CityView {
  const s: Scenario = {
    id: 'stretch', title: 'Stretch', expect: '', size: [30, 20], actors: [], seconds: 1,
    roads: [...strokes.map(([a, b]) => ({ cells: [[a, 10], [b, 10]] as const })), { cells: [[8, 4], [8, 16]] }, { cells: [[20, 4], [20, 16]] }],
    gates: [{ id: 'W', cell: [1, 10] }, { id: 'E', cell: [28, 10] }, { id: 'N1', cell: [8, 4] }, { id: 'S1', cell: [8, 16] }, { id: 'N2', cell: [20, 4] }, { id: 'S2', cell: [20, 16] }],
  };
  const def = defOf(s);
  return createCity({ ...def, roads: def.roads.map((r) => ({ ...r, fixed: r.cells[0]![1] !== 10 })) }, 11);
}

/** The ground pieces along row 10, west to east, as "from-to:type". */
const row = (v: CityView): string[] => v.roads.filter((r) => !r.flyover && r.cells.every((x) => x.gy === 10))
  .map((r) => { const xs = r.cells.map((x) => x.gx); return { lo: Math.min(...xs), hi: Math.max(...xs), type: r.type }; })
  .sort((p, q) => p.lo - q.lo).map((p) => `${p.lo}-${p.hi}:${p.type}`);

const through = (v: CityView, gx: number): Road => v.roads.find((r) => !r.flyover && r.cells.slice(1, -1).some((x) => x.gx === gx && x.gy === 10))!;
const ok = (v: CityView, cmd: Command): void => { const q = v.apply(cmd); if (!q.ok) throw new Error(`refused: ${q.why}`); };
const spanOf = (v: CityView, id: number): [number, number] => {
  const xs = stretchLine(v, stretchOf(v, id)).map((p) => p.x / 40);
  return [Math.round(Math.min(...xs)), Math.round(Math.max(...xs))];
};

describe('a tap selects a road from junction to junction', () => {
  it('covers the stretch between the two side streets, past the join where the second stroke began', () => {
    const v = town();
    expect(row(v)).toEqual(['1-8:street', '8-14:street', '14-20:street', '20-28:street']);
    const tapped = pickRoad(v, { x: 11 * 40, y: 10 * 40 + 3 }, 8)!;
    const s = stretchOf(v, tapped.id);
    expect(s.ids).toHaveLength(2);
    expect(spanOf(v, tapped.id)).toEqual([8, 20]);
    // From a gate to the first junction is a stretch too, and so is junction to gate.
    expect(spanOf(v, through(v, 4).id)).toEqual([1, 8]);
    expect(spanOf(v, through(v, 24).id)).toEqual([20, 28]);
  });

  it('runs its pieces in order, each the right way round, so the outline is one line', () => {
    const v = town([[1, 14], [28, 14]]); // the second stroke drawn east to west
    const s = stretchOf(v, through(v, 17).id);
    expect(s.dirs).toEqual(s.dirs[0] === 1 ? [1, -1] : [-1, 1]);
    const xs = stretchLine(v, s).map((p) => p.x);
    const step = Math.sign(xs[xs.length - 1]! - xs[0]!);
    for (let i = 1; i < xs.length; i++) expect(Math.sign(xs[i]! - xs[i - 1]!)).toBe(step);
  });

  it('widens and removes only that stretch', () => {
    const v = town();
    ok(v, { t: 'upgrade', road: through(v, 11).id, type: 'avenue', stretch: true });
    // Widened as one, the stretch is one road again (the join where the second stroke began heals).
    expect(row(v)).toEqual(['1-8:street', '8-20:avenue', '20-28:street']);
    const w = town();
    const gone = stretchOf(w, through(w, 11).id).ids;
    ok(w, { t: 'remove', road: through(w, 11).id, stretch: true });
    const c0 = inner(w);
    expect((c0.jobs ?? []).map((j) => j.kind === 'junction' ? -1 : j.road).sort()).toEqual([...gone].sort());
    commitNetwork(c0, finishJobs(c0, c0.net, Infinity).net);
    expect(row(w)).toEqual(['1-8:street', '20-28:street']);
  });

  it('prices a stretch of two pieces as one road of the same cells (the joint\'s land is bought once)', () => {
    const two = town();
    const one = town([[1, 28]]);
    const a = two.quote({ t: 'upgrade', road: through(two, 11).id, type: 'avenue', stretch: true });
    const b = one.quote({ t: 'upgrade', road: through(one, 11).id, type: 'avenue', stretch: true });
    expect(a.ok).toBe(true);
    expect(a.land).toBe(b.land);
    expect(a.cost).toBe(b.cost);
  });

  it('makes the whole stretch one-way the same way, whichever way each piece was drawn', () => {
    const v = town([[1, 14], [28, 14]]); // the second stroke drawn east to west
    const id = through(v, 11).id;
    ok(v, { t: 'oneWay', road: id, dir: 1, stretch: true });
    const s = stretchOf(v, id);
    expect(s.ids).toHaveLength(2);
    // Traffic runs the same way along the stretch on both pieces.
    const ways = s.ids.map((p, i) => (v.roads.find((r) => r.id === p)!.dir ?? 1) * s.dirs[i]!);
    expect(new Set(ways).size).toBe(1);
  });
});

describe('drawing a road over part of another rebuilds just that part', () => {
  const avenue = (cells: Cell[]): Command => ({ t: 'road', cells, type: 'avenue', over: true });

  it('an avenue over the middle third of a street makes three pieces: street, avenue, street', () => {
    const v = town([[1, 28]]);
    expect(row(v)).toEqual(['1-8:street', '8-20:street', '20-28:street']);
    ok(v, avenue([c(12, 10), c(16, 10)]));
    expect(row(v)).toEqual(['1-8:street', '8-12:street', '12-16:avenue', '16-20:street', '20-28:street']);
    // The ends are width-change joins: two roads of different types meeting at a node of two arms.
    for (const gx of [12, 16]) {
      const j = v.junctions.find((q) => q.cell.gx === gx && q.cell.gy === 10)!;
      expect(j.arms.map((id) => v.roads.find((r) => r.id === id)!.type).sort()).toEqual(['avenue', 'street']);
    }
    // Only the new part is under works; a tap on it selects it alone.
    expect(v.roads.filter((r) => r.works > 0).map((r) => r.type)).toEqual(['avenue']);
    expect(spanOf(v, through(v, 14).id)).toEqual([12, 16]);
  });

  it('refuses a rebuild too short for its lanes to merge back (about 2 cells a lane that ends)', () => {
    const v = town([[1, 28]]);
    expect(v.quote(avenue([c(13, 10), c(14, 10)])).why).toBe('Too short: an avenue needs room to merge back');
    expect(v.quote(avenue([c(12, 10), c(14, 10)])).ok).toBe(true);
    const boulevard = (cells: Cell[]): Command => ({ t: 'road', cells, type: 'boulevard', over: true });
    expect(v.quote(boulevard([c(11, 10), c(14, 10)])).why).toBe('Too short: a boulevard needs room to merge back');
    expect(v.quote(boulevard([c(10, 10), c(14, 10)])).ok).toBe(true);
    // Junction to junction there is no join to merge at.
    expect(v.quote(avenue([c(8, 10), c(20, 10)])).ok).toBe(true);
  });

  it('costs what widening only the overlapped cells costs', () => {
    const v = town([[1, 28]]);
    const over = v.quote(avenue([c(12, 10), c(16, 10)]));
    // The same four cells, already cut out as their own piece, widened by the panel.
    const w = town([[1, 12], [12, 16], [16, 28]]);
    const panel = w.quote({ t: 'upgrade', road: through(w, 14).id, type: 'avenue' });
    expect(over.ok).toBe(true);
    expect(over.cost).toBe(panel.cost);
    expect(over.land).toBe(panel.land);
    const whole = v.quote({ t: 'upgrade', road: through(v, 14).id, type: 'avenue', stretch: true });
    expect(over.cost).toBeLessThan(whole.cost / 2);
  });

  it('a drawing that runs along the street and then leaves it is one quote: the rebuilt part plus the new road', () => {
    const v = town([[1, 28]]);
    const cmd = avenue([c(10, 10), c(14, 10), c(14, 14)]);
    const both = v.quote(cmd);
    const fresh = v.quote({ t: 'road', cells: [c(14, 10), c(14, 14)], type: 'avenue' });
    const along = v.quote(avenue([c(10, 10), c(14, 10)]));
    expect(both.ok).toBe(true);
    expect(both.cost).toBeGreaterThan(fresh.cost);
    expect(both.cost).toBeLessThanOrEqual(fresh.cost + along.cost);
    ok(v, cmd);
    expect(row(v)).toEqual(['1-8:street', '8-10:street', '10-14:avenue', '14-20:street', '20-28:street']);
    expect(v.junctions.find((j) => j.cell.gx === 14 && j.cell.gy === 10)!.arms).toHaveLength(3);
  });

  it('across the join where a second stroke began, the rebuilt part is one road', () => {
    const v = town();
    ok(v, avenue([c(11, 10), c(17, 10)]));
    expect(row(v)).toEqual(['1-8:street', '8-11:street', '11-17:avenue', '17-20:street', '20-28:street']);
  });

  it('an overlap a cell short of a junction runs on to it, leaving no stub', () => {
    const v = town([[1, 28]]);
    ok(v, avenue([c(9, 10), c(13, 10)]));
    expect(row(v)).toEqual(['1-8:street', '8-13:avenue', '13-20:street', '20-28:street']);
  });

  it('says no as the panel would: the same type, the ministry, works already running', () => {
    const v = town([[1, 28]]);
    expect(v.quote({ t: 'road', cells: [c(12, 10), c(16, 10)], type: 'street', over: true }).why).toMatch(/already/);
    expect(v.quote(avenue([c(8, 6), c(8, 9)])).why).toMatch(/ministry/);
    ok(v, avenue([c(12, 10), c(16, 10)]));
    expect(v.quote({ t: 'road', cells: [c(10, 10), c(18, 10)], type: 'boulevard', over: true }).why).toMatch(/shovels/);
  });

  it('without `over` a drawing over a road is refused as before', () => {
    const v = town([[1, 28]]);
    expect(v.quote({ t: 'road', cells: [c(10, 10), c(14, 10), c(14, 14)], type: 'avenue' }).ok).toBe(true); // trimmed, as before
    expect(v.quote({ t: 'road', cells: [c(10, 9), c(10, 10), c(14, 10), c(14, 9)], type: 'avenue' }).why).toMatch(/already/);
  });

  it('a city with a rebuilt part saves its pieces and loads them back', () => {
    const v = town([[1, 28]]);
    ok(v, avenue([c(12, 10), c(16, 10)]));
    const back = createCity(inner(v).def, 11, v.save());
    expect(row(back)).toEqual(row(v));
  });
});
