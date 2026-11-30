import { describe, expect, it } from 'vitest';
import { CH1_BUILT, CH1_LEVELS, levelByNumber, validateLevel } from '../src/level';

describe('levels', () => {
  it('every built chapter 1 level validates', () => {
    for (const level of CH1_BUILT) {
      const r = validateLevel(level);
      expect(r.ok ? [] : r.errors, level.id).toEqual([]);
    }
  });

  it('CH1_LEVELS is by position and chapter 1 has no gaps', () => {
    expect(CH1_LEVELS.length).toBe(10);
    for (const l of CH1_BUILT) expect(CH1_LEVELS[l.number - 1]).toBe(l);
    for (let n = 1; n <= 10; n++) expect(n - 1 in CH1_LEVELS, `level ${n}`).toBe(true);
    expect(levelByNumber(10)?.boss?.kind).toBe('whirly');
  });

  it('levels 5-9 carry their lessons: rain, spike ring, whip ring and Blob, the crowd, weeds and the eyespot ring', () => {
    const at = (n: number) => levelByNumber(n)!;
    const rings = (n: number) => at(n).steps.flatMap((s) => s.rings ?? []).map((r) => r.part);
    const species = (n: number) => new Set(at(n).steps.flatMap((s) => s.populations.map((p) => p.species)));
    expect(at(5).twists?.[0]?.kind).toBe('rain');
    expect(rings(6)).toEqual(['spike']);
    expect(at(6).divide).toBeDefined(); // the ring lights Divide so the editor can add the spike
    expect(rings(7)).toEqual(['whip']);
    expect(at(7).steps[0]!.rings![0]!.tier).toBe(2);
    expect(JSON.stringify(at(7).goal)).toContain('"tier":2'); // wearing the ring's whip II is the goal
    expect(species(7).has('blob')).toBe(true);
    expect(JSON.stringify(at(8).goal)).toContain('"step":4');
    for (const sp of ['nipper', 'puffball', 'blob', 'grazer'] as const) expect(species(8).has(sp), sp).toBe(true);
    expect(at(9).weeds?.length).toBeGreaterThan(0);
    expect(rings(9)).toEqual(['eyespot']);
  });

  it('weeds are validated: points, thickness, and the start kept clear', () => {
    const base = levelByNumber(9)!;
    expect(validateLevel({ ...base, weeds: [{ points: [{ x: 0, y: 200 }], r: 5 }] }).ok).toBe(false); // one point
    expect(validateLevel({ ...base, weeds: [{ points: [{ x: -100, y: 200 }, { x: 100, y: 200 }], r: 500 }] }).ok).toBe(false); // too thick
    expect(validateLevel({ ...base, weeds: [{ points: [{ x: -100, y: 5 }, { x: 100, y: 5 }], r: 6 }] }).ok).toBe(false); // over the start
    expect(validateLevel({ ...base, weeds: 'reeds' }).ok).toBe(false);
    expect(validateLevel({ ...base, weeds: [{ points: [{ x: -100, y: 150 }, { x: 100, y: 150 }], r: 6 }] }).ok).toBe(true);
  });

  it('rejects broken levels with every problem listed', () => {
    const bad = { ...CH1_BUILT[0]!, number: 11, steps: [{ drop: 10, grow: 0, plants: -1, populations: [{ species: 'dragon', count: 1 }] }], goal: { kind: 'fly' } };
    const r = validateLevel(bad);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThanOrEqual(5);
    expect(validateLevel(null).ok).toBe(false);
    expect(validateLevel({ ...CH1_BUILT[0]!, goal: { kind: 'boss' } }).ok).toBe(false); // boss goal without a boss
  });
});

describe('level rewards: something new after every level', () => {
  const at = (n: number) => levelByNumber(n)!;
  const ringsOf = (n: number) => at(n).steps.flatMap((s) => s.rings ?? []).map((r) => `${r.part}${r.tier}`);

  it('matches the design table: parts only ever drop from a cell, the win card gives cosmetics', () => {
    expect(at(1).reward).toEqual({ inks: ['moss'] });
    expect(at(2).reward).toEqual({ patterns: ['stipple'] });
    expect(at(4).reward).toEqual({ inks: ['rose'] });
    expect(at(5).reward).toEqual({ patterns: ['stripes'] });
    expect(at(8).reward).toEqual({ inks: ['ochre'] });
    expect(at(10).reward).toEqual({ inks: ['violet'], patterns: ['rings'] });
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(ringsOf)).toEqual([['whip1'], ['cilia2'], ['jaws1'], ['filter2'], ['jaws2'], ['spike1'], ['whip2'], ['spike2'], ['eyespot2']]);
    expect(at(10).bossDrop).toEqual({ part: 'cilia', tier: 3 });
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      expect(at(n).reward?.parts, `level ${n} hands out no part`).toBeUndefined();
      expect(at(n).steps.flatMap((st) => st.rings ?? []).every((r) => r.carrier), `level ${n}: every mutation drops from a cell`).toBe(true);
      expect(JSON.stringify(at(n).goal), `level ${n} waits for the pickup`).toContain('"kind":"ring"');
    }
    // while Speck has no jaws (levels 1-2), a hunter kills the glowing carrier for you
    for (const n of [1, 2]) expect(at(n).steps[0]!.rings![0]!.killer).toBe('nipper');
  });

  it('validates a reward and refuses junk', () => {
    const base = at(1);
    expect(validateLevel({ ...base, reward: { parts: [{ kind: 'whip', tier: 2 }], inks: ['sky'], patterns: ['rings'] } }).ok).toBe(true);
    for (const reward of [{ parts: [{ kind: 'laser', tier: 1 }] }, { parts: [{ kind: 'whip', tier: 4 }] }, { inks: ['pink'] }, { patterns: ['dots'] }, 'gift', { inks: ['moss', 'teal', 'sky', 'rose'] }]) {
      expect(validateLevel({ ...base, reward }).ok, JSON.stringify(reward)).toBe(false);
    }
    expect(validateLevel({ ...at(7), goal: { kind: 'hasPart', part: 'whip', tier: 9 } }).ok).toBe(false);
  });
});
