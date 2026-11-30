import { describe, expect, it } from 'vitest';
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import { validateLevel, type LevelDef, type NpcSpecies } from '../src/level';
import { botDesign } from '../src/sim/bot';
import { HELIO, NPC, POISON } from '../src/sim/constants';
import { CH5_START, chapterStart, colonyBefore } from '../src/sim/presets';
import { createSim } from '../src/sim/sim';
import { newCell, type Cell, type World } from '../src/sim/state';
import { IDLE_INPUT, STEP, type SimEvent, type SimInput, type SimOptions } from '../src/sim/types';
import { INKCELL_PAID_LEVELS } from '../content/paid';

/** Chapters 4-5 engine: the winter pond's light, cold, ice, toxin and species; the lake's colony and bosses. */

type TestSim = ReturnType<typeof createSim> & { world: World };
const sim = (level: LevelDef, design: CellDesign = SPECK, opts: SimOptions = {}): TestSim => createSim(level, design, 1, opts) as TestSim;
const empty = (extra: Partial<LevelDef> = {}, chapter = 4): LevelDef => ({
  id: 'test', number: (chapter - 1) * 10 + 1, chapter, name: 'Test', intro: 'test', goal: { kind: 'survive', seconds: 900 }, startStep: 0,
  steps: [{ drop: 400, grow: 99, plants: 0, populations: [] }, { drop: 500, grow: 3, plants: 0, populations: [] }],
  ...extra,
});
function run(s: TestSim, seconds: number, input: SimInput | (() => SimInput) = IDLE_INPUT): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) out.push(...s.step(typeof input === 'function' ? input() : input));
  return out;
}
const place = (s: TestSim, species: NpcSpecies, x: number, y: number, extra: Partial<Cell> = {}): Cell => {
  const c = newCell(s.world, {
    species, design: SPECIES[species].design, x, y, r: SPECIES[species].size * 10, tier: 0, hp: NPC[species].hp, behaviour: NPC[species].behaviour, angle: 0, ...extra,
  });
  s.world.cells.push(c);
  return c;
};
const east: SimInput = { ...IDLE_INPUT, steer: { x: 1, y: 0 }, throttle: 1 };
const withToxin = botDesign(SPECK, ['toxin']);

describe('winter pond', () => {
  it('the cold slows you outside a light shaft, not inside', () => {
    const cold = empty({ twists: [{ kind: 'cold', slow: 0.5 }], shafts: [{ x: 0, y: 0, r: 60 }] });
    const a = sim(cold);
    run(a, 1, east);
    const inLight = a.world.player.x;
    const b = sim(cold);
    Object.assign(b.world.player, { x: 150, y: 0 });
    run(b, 1, east);
    expect(a.view.cold?.warm).toBe(true); // still in the light
    expect(b.world.player.x - 150).toBeLessThan(inLight * 0.75);
  });

  it('shafts drift on their schedule and show as light sources; snow algae grow only in them and wilt in the dark', () => {
    const lv = empty({
      twists: [{ kind: 'dark', light: 3 }],
      shafts: [{ x: -100, y: 0, r: 50, to: { x: 100, y: 0 }, period: 40 }],
      steps: [{ drop: 400, grow: 99, plants: 0, snow: 10, populations: [] }, { drop: 500, grow: 3, plants: 0, populations: [] }],
    });
    const s = sim(lv);
    const snow = () => s.view.food.filter((f) => f.kind === 'snow');
    expect(snow().length).toBe(10);
    expect(snow().every((f) => Math.hypot(f.x + 100, f.y) < 50)).toBe(true);
    expect(s.view.dark?.sources.some((l) => l.kind === 'shaft')).toBe(true);
    run(s, 20); // half a swing: the shaft is at +100 now, the old algae wilted and regrew there
    expect(s.view.shafts![0]!.x).toBeGreaterThan(95);
    expect(snow().filter((f) => f.x > 0).length).toBeGreaterThan(5);
  });

  it('ice crystals grow in from the edge and block the way', () => {
    const lv = empty({ ice: [{ points: [{ x: 390, y: 0 }, { x: 60, y: 0 }], r: 8, until: 10 }] });
    const s = sim(lv);
    expect(s.view.ice![0]!.grown).toBe(0);
    run(s, 10);
    expect(s.view.ice![0]!.grown).toBe(1);
    expect(s.view.ice![0]!.points.at(-1)!.x).toBeCloseTo(60, 0);
    Object.assign(s.world.player, { x: 150, y: -40 });
    run(s, 3, { ...IDLE_INPUT, steer: { x: 0, y: 1 }, throttle: 1 });
    expect(s.world.player.y).toBeLessThan(0); // the crystal stops it
  });

  it('a toxin cloud repels and poisons hunters; poison goals count them', () => {
    const lv = empty({ goal: { kind: 'poison', count: 1 } });
    const s = sim(lv, withToxin);
    const nip = place(s, 'frost', -30, 0);
    s.world.player.angle = 0; // the vent is at the back, towards the Frost Nipper
    run(s, 0.05, { ...IDLE_INPUT, toxin: true });
    expect(s.view.clouds.length).toBe(1);
    run(s, POISON.dose + 0.3);
    expect(nip.sick).toBeGreaterThan(0);
    expect(s.view.cells.find((c) => c.id === nip.id)?.act).toBe('sick');
    expect(s.view.status).toBe('won');
  });

  it('Sun-animalcule arms catch you (a heart, held slow); a cloud shuts them', () => {
    const s = sim(empty(), withToxin);
    const h = place(s, 'heliozoa', 0, 0);
    Object.assign(s.world.player, { x: HELIO.reach * h.r * 0.9, y: 0 });
    const ev = run(s, 0.2);
    expect(ev.some((e) => e.type === 'catch')).toBe(true);
    expect(s.world.held).toBeGreaterThan(0);
    expect(s.view.hearts).toBeLessThan(s.view.maxHearts);
    s.world.clouds.push({ id: 999, x: h.x, y: h.y, r: 15, life: 2, hurt: 0 });
    run(s, 0.1);
    expect(h.act).toBe('shut');
  });

  it('a lost Euglena follows you and is saved in the light (escort goal); your mouths never eat it', () => {
    const lv = empty({ goal: { kind: 'escort' }, escorts: [{ x: 160, y: 0 }], shafts: [{ x: -150, y: 0, r: 50 }] });
    const s = sim(lv, botDesign(SPECK, ['jaws']));
    Object.assign(s.world.player, { x: 130, y: 0 });
    run(s, 0.5);
    const e = s.world.cells.find((c) => c.behaviour === 'escort')!;
    expect(e.act).toBe('follow');
    run(s, 20, { ...IDLE_INPUT, steer: { x: -1, y: 0 }, throttle: 1 });
    expect(e.dead).toBe(false);
    expect(s.view.status).toBe('won');
  });

  it('Hydra: a cloud curls an arm; all curled opens the body to bites', () => {
    const lv = empty({ goal: { kind: 'boss' }, boss: { kind: 'hydra', step: 0, hp: 3, scale: 3, x: 0, y: -150, tentacles: 3, reach: 1.5, curl: 20, cycle: { sweep: 2, rest: 30 } } });
    const s = sim(lv);
    const b = s.world.boss!;
    for (const a of s.view.boss!.tentacles!) s.world.clouds.push({ id: s.world.nextId++, x: a.tip.x, y: a.tip.y, r: 12, life: 1, hurt: 0 });
    run(s, 0.1);
    expect(b.arms.every((a) => a.state === 'curled')).toBe(true);
    expect(s.view.boss!.pose).toBe('curled');
    expect(s.view.boss!.weak).not.toBeNull();
  });
});

describe('the old lake', () => {
  const lake = (extra: Partial<LevelDef> = {}) => empty({ divide: { meals: 1 }, ...extra }, 5);

  it('with a colony a divide keeps the sister; without one it does not', () => {
    const go = (opts: SimOptions) => {
      const s = sim(lake(), SPECK, opts);
      s.world.divideLit = true;
      run(s, 0.05, { ...IDLE_INPUT, divide: true });
      return s;
    };
    expect(go({}).view.cells.filter((c) => c.ally).length).toBe(0);
    const s = go({ colony: { size: 2, look: true, parts: 'tier1' } });
    const sis = s.view.cells.filter((c) => c.ally);
    expect(sis.length).toBe(1);
    expect(s.view.colony).toMatchObject({ size: 2, allies: 1 });
    expect(sis[0]!.design.ink).toBe(SPECK.ink);
  });

  it('a level can grant the colony and start with sisters; sisters copy parts at tier I', () => {
    const s = sim(lake({ colony: { start: 2 } }), CH5_START, { colony: { size: 3, look: false, parts: 'tier1' } });
    const sis = s.view.cells.filter((c) => c.ally);
    expect(sis.length).toBe(2);
    expect(sis[0]!.design.parts.every((q) => q.tier === 1)).toBe(true);
    expect(sis[0]!.design.parts.length).toBe(CH5_START.parts.length);
  });

  it("the colony's pops and meals are credited to you; armed sisters fight, gland sisters puff toxin", () => {
    // a sister with your parts (tier I) next to a Nipper bites it: the pop counts for a pop goal
    const s = sim(lake({ colony: { start: 1 }, goal: { kind: 'pop', species: 'nipper', count: 1 } }), CH5_START, { colony: { size: 1, look: false, parts: 'full' } });
    const sis = s.world.cells.find((c) => c.ally)!;
    place(s, 'nipper', sis.x + sis.r * 1.6, sis.y, { r: 8, hp: 1 });
    run(s, 3);
    expect(s.world.audit.colonyPops).toBeGreaterThan(0);
    expect(s.view.status).toBe('won');
    // a sister's meals count for eat goals
    const e = sim(lake({ colony: { start: 1 }, goal: { kind: 'eat', food: 'plant', count: 1 } }), SPECK, { colony: { size: 1, look: false, parts: 'none' } });
    const se = e.world.cells.find((c) => c.ally)!;
    e.world.food.push({ id: 9999, kind: 'plant', x: se.x + Math.cos(se.angle) * se.r * 1.1, y: se.y + Math.sin(se.angle) * se.r * 1.1, r: 2, ex: 0, ey: 0, amount: 1, variant: 0, focus: 'in', rise: 0, life: Infinity, step: 0 });
    run(e, 3);
    expect(e.world.audit.colonyMeals).toBeGreaterThan(0);
    expect(e.world.counters.plants).toBeGreaterThan(0);
    // a sister with a toxin gland drops a cloud on a hunter beside her (and it counts for poison goals)
    const t = sim(lake({ colony: { start: 1 }, goal: { kind: 'poison', count: 1 } }), withToxin, { colony: { size: 1, look: false, parts: 'full' } });
    const st = t.world.cells.find((c) => c.ally)!;
    place(t, 'nipper', st.x - Math.cos(st.angle) * st.r * 1.5, st.y - Math.sin(st.angle) * st.r * 1.5); // on her tail
    run(t, 0.5);
    expect(t.world.audit.colonyTools).toBeGreaterThan(0);
    expect(t.world.clouds.some((cl) => cl.ally)).toBe(true);
  });

  it('a pushed Volvox rolls into the light (herd goal)', () => {
    const s = sim(lake({ goal: { kind: 'herd', count: 1 }, shafts: [{ x: 200, y: 0, r: 80 }] }));
    place(s, 'volvox', 40, 0, { r: 18 });
    run(s, 12, east);
    expect(s.view.herded).toBe(1);
    expect(s.view.status).toBe('won');
  });

  it('Big Daff takes bites only from a colony member it is not watching, while it sweeps; L50 ends with the fry', () => {
    const l50 = INKCELL_PAID_LEVELS.find((l) => l.number === 50)!;
    expect(l50.ending).toBe('fry');
    const lv = lake({ goal: { kind: 'boss' }, boss: { kind: 'daff', step: 0, hp: 50, scale: 3, x: 0, y: -150, pull: { reach: 2, strength: 0 }, cycle: { idle: 0.5, sweep: 30, jump: 1, jumpEvery: 99 } } });
    const s = sim(lv, botDesign(SPECK, ['jaws']));
    run(s, 1);
    const b = s.world.boss!;
    expect(b.pose).toBe('sweeping');
    expect(b.target).toBe(0); // only you: it watches you, and your bites do nothing
    const back = { x: b.x - Math.cos(b.angle) * b.r * 1.3, y: b.y - Math.sin(b.angle) * b.r * 1.3 };
    Object.assign(s.world.player, { x: back.x, y: back.y, angle: b.angle });
    run(s, 1, { ...IDLE_INPUT, steer: { x: Math.cos(b.angle), y: Math.sin(b.angle) }, throttle: 1 });
    expect(b.hp).toBe(50);
  });
});

describe('chapters 4-5 content', () => {
  it('every built chapter 4-5 level is valid, and the presets fit toxin and feelers', () => {
    for (const l of INKCELL_PAID_LEVELS.filter((x) => x.chapter >= 4)) expect(validateLevel(l).ok, l.id).toBe(true);
    const roomy = botDesign(chapterStart(4, { roomy: true }), ['feelers', 'toxin']);
    expect(roomy.parts.some((q) => q.kind === 'feelers') && roomy.parts.some((q) => q.kind === 'toxin')).toBe(true);
    expect(CH5_START.parts.filter((q) => q.kind === 'toxin' || q.kind === 'feelers').every((q) => q.tier === 3)).toBe(true);
    expect(colonyBefore(41).size).toBe(0);
    expect(colonyBefore(50)).toEqual({ size: 3, look: true, parts: 'full' });
  });

  it('the validator refuses bad chapter 4-5 fields', () => {
    const base = empty();
    const ok = (patch: Record<string, unknown>) => validateLevel({ ...base, ...patch }).ok;
    expect(ok({ twists: [{ kind: 'cold', slow: 0.6 }], shafts: [{ x: 0, y: 0, r: 60 }] })).toBe(true);
    expect(ok({ twists: [{ kind: 'cold', slow: 0.1 }] })).toBe(false);
    expect(ok({ goal: { kind: 'light', seconds: 30 } })).toBe(false); // no shafts
    expect(ok({ goal: { kind: 'escort' }, shafts: [{ x: 0, y: 0, r: 60 }] })).toBe(false); // no escorts
    expect(ok({ ice: [{ points: [{ x: 300, y: 0 }, { x: 5, y: 0 }], r: 8, until: 30 }] })).toBe(false); // over the start
    expect(ok({ colony: { size: 5 } })).toBe(false);
    expect(ok({ ending: 'confetti' })).toBe(false);
  });
});

void NPC;
