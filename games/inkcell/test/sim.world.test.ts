import { describe, expect, it } from 'vitest';
import { SPECIES, SPECK, type CellDesign } from '../src/design';
import type { LevelDef, NpcSpecies } from '../src/level';
import { botDesign } from '../src/sim/bot';
import { litFilter } from '../src/sim/botPlans';
import { NPC, SPARKER, STALKER } from '../src/sim/constants';
import { chapterStart } from '../src/sim/presets';
import { createSim } from '../src/sim/sim';
import { damage } from '../src/sim/combat';
import { newCell, type Cell, type World } from '../src/sim/state';
import { IDLE_INPUT, STEP, type SimEvent, type SimInput } from '../src/sim/types';

type TestSim = ReturnType<typeof createSim> & { world: World };
const sim = (level: LevelDef, design: CellDesign = SPECK, seed = 1): TestSim => createSim(level, design, seed) as TestSim;

/** An empty chapter-2 drop. */
const empty = (extra: Partial<LevelDef> = {}): LevelDef => ({
  id: 'test', number: 11, chapter: 2, name: 'Test', intro: 'test', goal: { kind: 'survive', seconds: 900 }, startStep: 0,
  steps: [
    { drop: 400, grow: 99, plants: 0, populations: [] },
    { drop: 500, grow: 3, plants: 0, populations: [] },
  ],
  ...extra,
});

function run(s: TestSim, seconds: number, input: SimInput | (() => SimInput) = IDLE_INPUT): SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = 0; i < Math.round(seconds / STEP); i++) out.push(...s.step(typeof input === 'function' ? input() : input));
  return out;
}
const place = (s: TestSim, species: NpcSpecies, x: number, y: number, extra: Partial<Cell> = {}): Cell => {
  const w = s.world;
  const c = newCell(w, {
    species, design: SPECIES[species].design, x, y, r: SPECIES[species].size * 10, tier: 0, hp: NPC[species].hp,
    behaviour: NPC[species].behaviour, angle: 0, ...extra,
  });
  w.cells.push(c);
  return c;
};

describe('world features', () => {
  it('a tide carries a drifting player one way, slackens and brings it back; a rock’s lee shelters', () => {
    const tide: LevelDef = empty({ twists: [{ kind: 'current', mode: 'tide', angle: 0, strength: 1.5, period: 40 }] });
    const s = sim(tide);
    run(s, 10); // a quarter cycle: peak flow towards +x
    expect(s.view.current!.x).toBeGreaterThan(10);
    const x10 = s.world.player.x;
    expect(x10).toBeGreaterThan(60);
    run(s, 20); // half a cycle on: flowing back
    expect(s.view.current!.x).toBeLessThan(-10);
    expect(s.view.current!.turnIn).toBeGreaterThan(0);
    // the same tide with a rock just upstream of the player: it drifts much less
    const lee = sim({ ...tide, rocks: [{ x: -40, y: 0, r: 25 }] });
    lee.world.player.x = 0;
    run(lee, 3);
    const open = sim(tide);
    run(open, 3);
    expect(lee.world.player.x).toBeLessThan(open.world.player.x * 0.5);
    expect(lee.view.rocks).toHaveLength(1);
    expect(lee.view.weeds).toEqual([]); // rocks are SimView.rocks, not weeds
  });

  it('the tide washes diatoms in from upstream (brings)', () => {
    const s = sim(empty({ twists: [{ kind: 'current', mode: 'tide', angle: 0, strength: 1.5, period: 40, brings: 6 }] }));
    run(s, 18);
    const diatoms = s.view.food.filter((f) => f.kind === 'diatom');
    expect(diatoms.length).toBeGreaterThanOrEqual(3);
    expect(diatoms.every((f) => f.x < s.view.player.x)).toBe(true); // upstream of a +x flow
  });

  it('darkness limits what the bot sees to the light round the player and the flashes', () => {
    const s = sim(empty({ twists: [{ kind: 'dark', light: 3 }] }));
    run(s, 0.1);
    const lit = litFilter(s.view);
    expect(s.view.dark!.level).toBe(1);
    expect(lit(20, 0)).toBe(true);
    expect(lit(80, 0)).toBe(false);
    const bug = place(s, 'dinoflagellate', 80, 0);
    bug.glow = 1;
    run(s, STEP);
    expect(litFilter(s.view)(80, 0)).toBe(true);
    expect(s.view.dark!.sources.some((l) => l.kind === 'glow')).toBe(true);
  });

  it('a glowbug flashes when bumped, and a flash lets hunters see the player at full range in the dark', () => {
    const s = sim(empty({ twists: [{ kind: 'dark', light: 3 }] }));
    const nip = place(s, 'nipper', 70, 0, { speedMul: 0 });
    run(s, 0.1);
    // nipper sight 8 x 11 = 88 wu; dark 60%: 53 wu, so at 70 wu it does not chase
    run(s, 0.5);
    expect(nip.ai).not.toBe('chase');
    const bug = place(s, 'dinoflagellate', 8, 0);
    const ev = run(s, 0.2);
    expect(ev.some((e) => e.type === 'glow')).toBe(true);
    expect(bug.glow).toBeGreaterThan(0.5);
    run(s, 0.3);
    expect(nip.ai).toBe('chase');
  });

  it('a hazard costs hearts over time inside, erupts on its beat and pushes out', () => {
    const s = sim(empty({ hazards: [{ x: 150, y: 0, r: 30, damage: 0.5, beat: { every: 10, offset: 2 } }] }));
    s.world.player.x = 158;
    const before = s.world.hearts;
    const ev = run(s, 2.1);
    expect(before - s.world.hearts).toBeCloseTo(1.05, 1);
    expect(ev.some((e) => e.type === 'erupt' && e.what === 'warn')).toBe(true);
    s.world.hearts = 3; // keep it alive through the blast
    const ev2 = run(s, 2.7);
    expect(ev2.some((e) => e.type === 'erupt' && e.what === 'burst')).toBe(true);
    expect(s.world.player.x - 150).toBeGreaterThan(25); // blown out of the plume
    expect(s.world.audit.heartsLost['heat:vent']).toBeGreaterThan(1.05);
    expect(s.world.audit.deaths).toBe(0);
  });

  it('a lane carries the player and counts a ride end to end', () => {
    const s = sim(empty({ lanes: [{ a: { x: 0, y: 150 }, b: { x: 0, y: -150 }, r: 20, speed: 6 }], goal: { kind: 'ride', count: 1 } }));
    s.world.player.y = 140;
    const ev = run(s, 8);
    expect(ev.some((e) => e.type === 'ride')).toBe(true);
    expect(s.view.status).toBe('won');
    expect(s.view.lanes![0]!.ridden).toBe(true);
  });

  it('markers are reached in order only', () => {
    const s = sim(empty({ markers: [{ x: 100, y: 0 }, { x: -100, y: 0 }], goal: { kind: 'reach' } }));
    s.world.player.x = -100; // the second one first: does not count
    run(s, 0.1);
    expect(s.view.goal.progress).toBe(0);
    s.world.player.x = 100;
    run(s, 0.1);
    s.world.player.x = -100;
    run(s, 0.1);
    expect(s.view.markers!.map((m) => m.state)).toEqual(['done', 'done']);
    expect(s.view.status).toBe('won');
  });

  it('a drain twist shrinks the drop over time', () => {
    const s = sim(empty({ twists: [{ kind: 'drain', keys: [{ at: 0, scale: 1 }, { at: 10, scale: 0.5 }] }] }));
    run(s, 5);
    expect(s.view.drop.r).toBeCloseTo(300, 0);
    run(s, 6);
    expect(s.view.drop.r).toBeCloseTo(200, 0);
  });

  it('diatoms: jaws crack them fast, a filter takes much longer', () => {
    const time = (design: CellDesign): number => {
      const s = sim(empty({ steps: [{ drop: 400, grow: 99, plants: 0, diatoms: 1, populations: [] }, { drop: 500, grow: 3, plants: 0, populations: [] }] }), design);
      const f = s.world.food.find((x) => x.kind === 'diatom')!;
      Object.assign(f, { x: 12, y: 0 });
      let t = 0;
      while (s.world.counters.diatoms === 0 && t < 20) {
        s.world.player.x = 0;
        s.world.player.angle = 0;
        f.x = 12;
        f.y = 0;
        s.step(IDLE_INPUT);
        t += STEP;
      }
      return t;
    };
    const filter = time(SPECK);
    const jaws = time(botDesign(SPECK, ['jaws']));
    expect(jaws).toBeLessThan(filter * 0.6);
  });
});

describe('chapter 2-3 species', () => {
  it('a Stalker aims, charges in a straight line, then needs a moment', () => {
    const s = sim(empty());
    const st = place(s, 'stalker', 60, 0, { angle: Math.PI });
    run(s, 0.05);
    expect(st.act).toBe('aim');
    run(s, STALKER.aim + 0.05);
    expect(st.act).toBe('charge');
    const aim = st.aim;
    s.world.player.y = 40; // dodge: the charge keeps its line
    run(s, 0.4);
    expect(st.angle).toBeCloseTo(aim, 1);
    run(s, STALKER.charge);
    expect(st.act).toBe('recover');
  });

  it('a Sparker zaps the player and stuns cells in reach on its beat; a shock stun resets the beat', () => {
    const s = sim(empty());
    const sp = place(s, 'sparker', 25, 0, { speedMul: 0 });
    const other = place(s, 'bacterium', 25, 22, { speedMul: 0 });
    const ev = run(s, SPARKER.period + 0.1);
    expect(ev.some((e) => e.type === 'zap' && e.by === sp.id && e.target === 0)).toBe(true);
    expect(s.world.audit.heartsLost['zap:sparker']).toBe(1);
    expect(other.stun).toBeGreaterThan(0);
    // the player's shock: stuns it (and hurts), the beat starts over
    const shocker = sim(empty(), botDesign(chapterStart(4), []));
    const sp2 = place(shocker, 'sparker', 30, 0, { speedMul: 0 });
    run(shocker, 2);
    run(shocker, STEP, { ...IDLE_INPUT, shock: true });
    expect(sp2.stun).toBeGreaterThan(0);
    expect(sp2.hp).toBeLessThan(NPC.sparker.hp);
    expect(sp2.actT).toBe(SPARKER.period);
  });

  it('a Bell cell sits on its stalk, whirls beads in and snaps back when touched', () => {
    const s = sim(empty());
    const bell = place(s, 'bell', 100, 0);
    bell.home = { x: 100, y: 0 };
    run(s, 1);
    expect(bell.act).toBe('whirl');
    s.world.player.x = bell.x + 12;
    s.world.player.y = bell.y;
    run(s, 0.1);
    expect(bell.act).toBe('snap');
    expect(s.view.cells.find((c) => c.id === bell.id)!.anchor).toEqual({ x: 100, y: 0 });
  });

  it('Darters chase as a pack and all scatter when one is hurt', () => {
    const s = sim(empty());
    const ds = [place(s, 'darter', 60, 0), place(s, 'darter', 65, 15), place(s, 'darter', 65, -15)];
    s.world.player.angle = Math.PI; // facing away: not scared
    run(s, 0.3);
    expect(ds.some((d) => d.ai === 'chase')).toBe(true);
    const lone = sim(empty());
    const one = place(lone, 'darter', 60, 0);
    lone.world.player.angle = Math.PI;
    run(lone, 0.3);
    expect(one.ai).not.toBe('chase'); // no pack, no chase
    ds[0]!.hp = 5;
    s.world.player.biteCd = 0;
    // a jaws bite on one: the pack scatters
    const s2 = sim(empty(), botDesign(SPECK, ['jaws']));
    const pack = [place(s2, 'darter', 14, 0, { speedMul: 0 }), place(s2, 'darter', 40, 20, { speedMul: 0 }), place(s2, 'darter', 40, -20, { speedMul: 0 })];
    run(s2, 0.3, { ...IDLE_INPUT, steer: { x: 1, y: 0 }, throttle: 1 });
    expect(pack.some((d) => d.act === 'scatter')).toBe(true);
  });
});

describe('parts in the sim', () => {
  it('shell plates cut damage on their side only', () => {
    const plated = botDesign(SPECK, ['plates']);
    const angle = plated.parts.find((p) => p.kind === 'plates')!.angle;
    const hit = (from: number): number => {
      const s = sim(empty(), plated);
      const w = s.world;
      const before = w.hearts;
      damage(w, w.player, 1, Math.cos(from) * 30, Math.sin(from) * 30, 'test', false);
      return before - w.hearts;
    };
    expect(hit(angle)).toBeCloseTo(0.7, 5); // plates I: 30% off
    expect(hit(angle + Math.PI)).toBe(1);
  });

  it('the jet dashes the cell forward', () => {
    const s = sim(empty(), botDesign(SPECK, ['jet']));
    run(s, 0.2);
    const ev = run(s, 0.4, { ...IDLE_INPUT, dash: true });
    expect(ev.some((e) => e.type === 'dash')).toBe(true);
    expect(s.world.player.x).toBeGreaterThan(10);
    expect(s.view.cooldowns.dash).toBeGreaterThan(0);
  });

  it('the sucker drains a touching cell to a pop and counts it for drain goals', () => {
    const s = sim(empty({ goal: { kind: 'drain', count: 1 } }), botDesign({ ...SPECK, parts: SPECK.parts.filter((p) => p.kind !== 'filter') }, ['sucker']));
    const comb = place(s, 'comb', 0, 0, { speedMul: 0 });
    let t = 0;
    while (!comb.dead && t < 15) {
      Object.assign(comb, { x: s.world.player.x + 30, y: s.world.player.y, vx: 0, vy: 0, ex: 0, ey: 0 });
      s.world.player.angle = 0;
      s.step(IDLE_INPUT);
      t += STEP;
    }
    expect(comb.dead).toBe(true);
    expect(s.world.counters.drains).toBe(1);
    expect(s.view.status).toBe('won');
  });
});

describe('bosses', () => {
  const zoeLevel = (): LevelDef => ({
    ...empty(), number: 20, goal: { kind: 'boss' }, rocks: [{ x: 0, y: 80, r: 25 }],
    boss: { kind: 'zoe', step: 0, hp: 3, scale: 2.5, x: 0, y: -150, speed: 4, cycle: { idle: 1.5, dizzy: 4, charge: 5 } },
  });

  it('Captain Zoe aims, charges, rams a sand grain, goes dizzy and takes bites on its tail', () => {
    const s = sim(zoeLevel(), botDesign(SPECK, ['jaws']));
    s.world.player.y = 170; // behind the grain from Zoe
    const ev = run(s, 1.6);
    expect(s.view.boss!.pose).toBe('charging');
    expect(s.view.boss!.aim).toBeTruthy();
    const ev2 = run(s, 4.8);
    expect([...ev, ...ev2].some((e) => e.type === 'boss' && e.what === 'ram')).toBe(true);
    expect(s.view.boss!.pose).toBe('dizzy');
    expect(s.view.boss!.weak).toBeTruthy();
    // swim to the tail and bite
    const b = s.world.boss!;
    const tail = s.view.boss!.weak!;
    let t = 0;
    while (b.hp === 3 && t < 3) {
      const p = s.world.player;
      Object.assign(p, { x: tail.x - Math.cos(b.dir) * (tail.r + 8), y: tail.y - Math.sin(b.dir) * (tail.r + 8), angle: b.dir + Math.PI * 0 });
      p.angle = Math.atan2(tail.y - p.y, tail.x - p.x);
      s.step(IDLE_INPUT);
      t += STEP;
    }
    expect(b.hp).toBeLessThan(3);
  });

  it('Mossy walks, slurps, coughs on a shock mid-slurp and curls into a tun after three', () => {
    const level: LevelDef = {
      ...empty(), number: 30, chapter: 3, goal: { kind: 'boss' },
      boss: { kind: 'mossy', step: 0, scale: 3, x: 0, y: -100, path: [{ x: 0, y: -100 }], speed: 0.5, coughs: 3, pull: { reach: 2, strength: 0.5 }, cycle: { walk: 1, slurp: 3, cough: 0.5, stomp: 5 } },
    };
    const s = sim(level, botDesign(chapterStart(4), []));
    const b = s.world.boss!;
    expect(s.view.boss!.pose).toBe('walking');
    s.world.player.x = 60;
    s.world.player.y = -100;
    let coughs = 0;
    for (let i = 0; i < 6000 && s.view.status === 'playing'; i++) {
      s.world.player.x = b.x + 55;
      s.world.player.y = b.y;
      s.world.hearts = 3;
      const ev = s.step({ ...IDLE_INPUT, shock: b.pose === 'slurping' && i % 2 === 0 });
      coughs += ev.filter((e) => e.type === 'boss' && e.what === 'cough').length;
    }
    expect(coughs).toBe(3);
    expect(s.view.boss!.pose).toBe('tun');
    expect(s.view.status).toBe('won');
  });

});
