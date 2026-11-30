import { describe, expect, it } from 'vitest';
import { INKCELL_PAID_LEVELS } from '../content/paid';
import { ALL_UNLOCKED, SPECK, validate } from '../src/design';
import { CH1_BUILT, validateLevel, type LevelDef } from '../src/level';
import { bossDrops } from '../src/level/types';
import { installPaidChapters } from '../src/app/levels';
import { botDesign, createBot } from '../src/sim/bot';
import { chapterStart } from '../src/sim/presets';
import { createSim } from '../src/sim/sim';

const at = (n: number): LevelDef => INKCELL_PAID_LEVELS.find((l) => l.number === n)!;
const kinds = (l: LevelDef) => (l.twists ?? []).map((t) => t.kind);

/** The paid chapters (2-5) hold ten levels each: chapter c is levels 10(c-1)+1 .. 10c. */
const PAID_CHAPTERS = [2, 3, 4, 5];
const chapterNumbers = (c: number): number[] => Array.from({ length: 10 }, (_, i) => (c - 1) * 10 + 1 + i);

/** Every paid number exactly once, ten per chapter, in order (no hand-kept list: a missing or doubled level fails). */
function expectFullRun(numbers: readonly number[]): void {
  const want = PAID_CHAPTERS.flatMap(chapterNumbers);
  const count = new Map<number, number>();
  for (const n of numbers) count.set(n, (count.get(n) ?? 0) + 1);
  expect(want.filter((n) => count.get(n) !== 1), 'missing or doubled levels').toEqual([]);
  expect(numbers.filter((n) => !want.includes(n)), 'levels outside chapters 2-5').toEqual([]);
  expect([...numbers]).toEqual([...numbers].sort((a, b) => a - b));
  for (const c of PAID_CHAPTERS) expect(numbers.filter((n) => Math.ceil(n / 10) === c).length, `chapter ${c}`).toBe(10);
}

describe('paid levels', () => {
  it('every paid level validates, sits in its chapter and numbers run on', () => {
    for (const l of INKCELL_PAID_LEVELS) {
      const r = validateLevel(l);
      expect(r.ok ? [] : r.errors, l.id).toEqual([]);
      expect(Math.ceil(l.number / 10)).toBe(l.chapter);
    }
    expectFullRun(INKCELL_PAID_LEVELS.map((l) => l.number));
    for (const c of PAID_CHAPTERS) expect(INKCELL_PAID_LEVELS.filter((l) => l.chapter === c).length, `chapter ${c}`).toBe(10);
  });

  it('chapter 5 finale levels 46-49 carry their twists', () => {
    expect(at(42).goal).toMatchObject({ kind: 'all' });
    expect(JSON.stringify(at(42).goal)).toContain('"herd"');
    expect(at(42).shafts!.length).toBeGreaterThan(0);
    expect(at(44).goal).toMatchObject({ kind: 'pop', species: 'nipper', count: 8 });
    expect(at(44).reward?.patterns).toEqual(['glow']);
    expect(kinds(at(45))).toContain('current');
    expect(at(45).reward?.colony?.size).toBe(3);
    expect(at(46).goal).toMatchObject({ kind: 'protect', seconds: 120 });
    expect(at(46).reward?.colony?.parts).toBe('tier1');
    expect(kinds(at(47))).toContain('dark');
    expect(at(47).markers!.length).toBe(2);
    expect(at(48).goal).toMatchObject({ kind: 'grow', step: 4 });
    expect(at(49).reward?.colony?.parts).toBe('full');
  });

  it('the worked examples carry their lessons', () => {
    expect(at(11).steps[0]!.rings![0]).toMatchObject({ part: 'plates', carrier: 'foram' });
    expect(at(11).rocks!.length).toBeGreaterThan(0);
    expect(kinds(at(12))).toContain('current');
    expect(at(12).reward).toMatchObject({ inks: ['sky'] });
    expect(kinds(at(16))).toContain('dark');
    expect(at(20).boss?.kind).toBe('zoe');
    expect(at(20).bossDrop).toEqual([{ part: 'plates', tier: 3 }, { part: 'body', tier: 2 }]);
    expect(at(30).bossDrop).toEqual([{ part: 'shock', tier: 3 }, { part: 'body', tier: 3 }]);
    expect(at(13).goal).toMatchObject({ kind: 'all' });
    expect(JSON.stringify(at(13).goal)).toContain('"crack"');
    expect(at(14).steps[0]!.rings![0]).toMatchObject({ part: 'plates', tier: 2, carrier: 'stalker' });
    expect(at(15).markers!.length).toBe(3);
    expect(at(15).reward).toMatchObject({ patterns: ['spots'] });
    expect(kinds(at(17))).toContain('drain');
    expect(JSON.stringify(at(18).goal)).toContain('"foram"');
    expect(kinds(at(19))).toEqual(expect.arrayContaining(['current', 'dark']));
    expect(at(21).hazards!.length).toBeGreaterThan(0);
    expect(JSON.stringify(at(22).goal)).toContain('"ride"');
    expect(at(23).steps[0]!.rings![0]).toMatchObject({ part: 'shock', carrier: 'sparker' });
    expect(JSON.stringify(at(24).goal)).toContain('"drain"');
    expect(at(24).steps.some((st) => st.rings?.[0]?.carrier === 'bell')).toBe(true);
    expect(at(25).hazards!.every((h) => h.beat)).toBe(true);
    expect(at(25).reward?.patterns).toEqual(['scales']);
    expect(at(26).steps.at(-2)!.populations.some((p) => p.species === 'darter') || at(26).steps.at(-1)!.populations.some((p) => p.species === 'darter')).toBe(true);
    expect(at(26).steps.some((st) => st.rings?.[0]?.carrier === 'darter')).toBe(true);
    expect(JSON.stringify(at(27).goal)).toContain('"food":"mat"');
    expect(at(28).lanes!.length).toBe(5);
    expect(at(28).reward?.eyes).toEqual(['starry']);
    expect(at(29).hazards!.every((h) => (h.beat?.every ?? 99) <= 10)).toBe(true);
    expect(at(29).steps.some((st) => st.rings?.[0]?.carrier === 'sparker')).toBe(true);
    expect(at(30).boss?.kind).toBe('mossy');
  });

  it('the validator refuses bad new fields', () => {
    const base = at(12);
    const bad = (patch: Partial<LevelDef> | Record<string, unknown>) => validateLevel({ ...base, ...patch }).ok;
    expect(bad({ twists: [{ kind: 'current', mode: 'swirl', angle: 0, strength: 1 }] })).toBe(false);
    expect(bad({ twists: [{ kind: 'dark', light: 0.2 }] })).toBe(false);
    expect(bad({ twists: [{ kind: 'drain', keys: [{ at: 10, scale: 1 }, { at: 5, scale: 0.5 }] }] })).toBe(false);
    expect(bad({ rocks: [{ x: 5, y: 5, r: 20 }] })).toBe(false); // over the start
    expect(bad({ hazards: [{ x: 0, y: 0, r: 20, damage: 0.3 }] })).toBe(false); // the start in the heat
    expect(bad({ lanes: [{ a: { x: 0, y: 0 }, b: { x: 5, y: 0 }, r: 20, speed: 5 }] })).toBe(false); // shorter than wide
    expect(bad({ goal: { kind: 'ride', count: 2 } })).toBe(false); // no lanes
    expect(bad({ goal: { kind: 'reach' } })).toBe(false); // no markers
    expect(bad({ goal: { kind: 'survive', seconds: 60, in: 'dark' } })).toBe(false); // no dark twist
    expect(bad({ reward: { eyes: ['laser'] } })).toBe(false);
    expect(bad({ reward: { colony: { size: 4 } } })).toBe(false);
    expect(bad({ reward: { eyes: ['starry'], trims: ['frost'], colony: { size: 2, look: true, parts: 'tier1' } } })).toBe(true);
    expect(validateLevel({ ...at(20), boss: { ...at(20).boss!, speed: -1 } }).ok).toBe(false);
  });

  it('installPaidChapters keeps the good levels and skips a bad one', () => {
    const broken = { ...at(11), number: 13, id: 'ch2-13', steps: [] };
    const out = installPaidChapters([...INKCELL_PAID_LEVELS, broken, 'junk']);
    expectFullRun(out.map((e) => e.meta.n));
    expect(out.map((e) => e.meta.n)).toEqual(INKCELL_PAID_LEVELS.map((l) => l.number));
    expect(out[0]!.meta).toMatchObject({ chapter: 2, name: 'Rock Pool', ring: 'plates' });
    expect(out.find((e) => e.meta.n === 20)!.meta.boss).toBe(true);
    expect(installPaidChapters(null)).toEqual([]);
  });

  it('the beginner bot clears Level 12 (the tide) from the chapter 2 design', () => {
    const l = at(12);
    const sim = createSim(l, botDesign(chapterStart(2), l.expects ?? []), 3);
    const bot = createBot(l, 'beginner', 3);
    while (sim.view.status === 'playing' && sim.view.t < 400) sim.step(bot.input(sim.view));
    expect(sim.view.status).toBe('won');
  });
});

describe('reward cosmetics', () => {
  it('eye looks beyond the free four and trims are locked until earned', () => {
    expect(validate({ ...SPECK, eyes: 'starry' }, ALL_UNLOCKED).ok).toBe(true); // no cosmetics list = no limit
    expect(validate({ ...SPECK, eyes: 'starry' }, ALL_UNLOCKED, { eyes: [] }).ok).toBe(false);
    expect(validate({ ...SPECK, eyes: 'grumpy' }, ALL_UNLOCKED, { eyes: [] }).ok).toBe(true);
    expect(validate({ ...SPECK, trim: 'frost' }, ALL_UNLOCKED, { trims: [] }).ok).toBe(false);
    const ok = validate({ ...SPECK, trim: 'frost', ink: 'gold', pattern: 'glow' }, ALL_UNLOCKED, { trims: ['frost'] });
    expect(ok.ok && ok.design.trim).toBe('frost');
    expect(validate({ ...SPECK, trim: 'lace' }, ALL_UNLOCKED).ok).toBe(false);
  });

  it('chapter 4 levels 34-39 carry their signatures', () => {
    expect(at(34).goal).toMatchObject({ kind: 'all', goals: [{ kind: 'poison' }, { kind: 'ring', part: 'feelers' }] });
    expect(at(35).ice!.length).toBeGreaterThan(0);
    expect(at(35).reward?.patterns).toEqual(['frost']);
    expect(JSON.stringify(at(37).goal)).toContain('"in":"dark"');
    expect(at(37).shafts!.every((s) => s.until !== undefined)).toBe(true);
    expect(at(38).markers!.length).toBe(5);
    expect(at(38).reward?.eyes).toEqual(['brave']);
    expect(at(39).steps[0]!.rings![0]).toMatchObject({ part: 'toxin', tier: 3, carrier: 'euglena' });
    expect(at(39).reward?.parts).toBeUndefined();
  });
});

describe('every part drops from a cell (owner, 2026-11-30)', () => {
  const all: LevelDef[] = [...CH1_BUILT, ...INKCELL_PAID_LEVELS];
  const dropsOf = (l: LevelDef) => [...l.steps.flatMap((s) => s.rings ?? []), ...bossDrops(l).map((d) => ({ ...d, carrier: 'boss' }))];

  it('no win card hands out a part; every mutation is carried; every mutation level waits for the pickup', () => {
    expect(all.length).toBe(50);
    for (const l of all) {
      expect(l.reward?.parts, `level ${l.number}: a part on the win card`).toBeUndefined();
      const drops = dropsOf(l);
      for (const r of drops) expect(r.carrier, `level ${l.number}: a loose ${r.part} mutation`).toBeTruthy();
      const goal = JSON.stringify(l.goal);
      for (const r of drops) expect(goal, `level ${l.number}: the goal must want the ${r.part} pickup`).toContain(`"part":"${r.part}"`);
      // from level 4 (where Divide is taught) a mutation found in play lights Divide, so you can wear it at once; a boss's drop ends the level
      if (l.number >= 4 && !l.boss && drops.length > 0) expect(l.divide, `level ${l.number}: no Divide to wear its mutation`).toBeDefined();
    }
  });
});
