import type { Mate } from '../src/coop/team';
import { describe, expect, it } from 'vitest';
import { COOP_LEVELS, type CoopLevel } from '../src/coop/levels';
import { lightWay, twinWays, type Shiner } from '../src/coop/light';
import { atBody, bossLight } from '../src/coop/boss';
import { bossHints } from '../src/coop/bossHints';
import { makeField } from '../src/levels/field';
import { GIANT_SIZE } from '../src/coop/giant';
import { SKILLS, SWAP, type SkillId } from '../src/coop/skills';
import { LURED } from '../src/coop/carry';
import { CAUGHT, TINY } from '../src/coop/team';
import { finish, EMPTY, isOpen } from '../src/logic/save';
import { makeKeeper, type Wire } from '../src/party/keeper';
import { readToHost, readToPlayer, writeToHost, writeToPlayer, type ToPlayer } from '../src/party/messages';
import { modeOf } from '../src/party/modes';
import { GROW_AT, MAX_PLAYERS, partySize, ROUND, stepFor, VERSION } from '../src/party/rules';
import { makeSea } from '../src/party/sea';

const [PLATES, SMALL, BAIT] = COOP_LEVELS as [CoopLevel, CoopLevel, CoopLevel];
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
type At = readonly [number, number];

/** A team whose players stay wherever they are put. */
function crew(level: CoopLevel, size = 2) {
  const sea = makeSea(level, seeded(5), 0, modeOf('together'));
  const at = new Map<number, At>();
  for (let id = 0; id < size; id++) {
    sea.join(id);
    at.set(id, level.homes[id]!);
  }
  let n = 0;
  let t = 0;
  const news: ReturnType<typeof sea.news>[number][] = [];
  const of = (id: number) => sea.view(t).swimmers.find((s) => s.id === id)!;
  const run = (seconds: number, each: () => void = () => undefined): void => {
    for (let s = 0; s < seconds; s += 0.05) {
      each();
      t += 50;
      sea.mark(t);
      for (const [id, [x, y]] of at) sea.moved(id, { n: n++, life: of(id).life, x, y, vx: 0, vy: 0, dir: 1, seen: t });
      sea.step(0.05);
      news.push(...sea.news());
    }
  };
  /** Puts somebody there. `safe`: hunters near by do not matter in this test. */
  const put = (id: number, to: At): void => void at.set(id, to);
  return { sea, run, put, of, news, view: () => sea.team!.view, away: (id: number) => void at.delete(id), gone: (id: number) => (at.delete(id), sea.leave(id)) };
}
const quiet = (l: CoopLevel): CoopLevel => ({ ...l, predators: [], guards: 0, crabs: [] });
const giftOf = (l: CoopLevel, id: SkillId): At => l.gifts.find((g) => g.id === id)!.at;

describe('skills that float in the level', () => {
  const has = (c: ReturnType<typeof crew>, id: number): SkillId | undefined => c.view().skills.find((s) => s.id === id)?.skill;
  const HOME = quiet(COOP_LEVELS[6]!);
  const [lure, mirror] = [giftOf(HOME, 'lure'), giftOf(HOME, 'mirror')];
  it('belong to whoever gets there first, and are gone for the others', () => {
    const c = crew(HOME);
    expect(c.view()).toMatchObject({ skills: [], gifts: [true, true] });
    c.put(0, lure);
    c.run(0.2);
    c.put(1, lure);
    c.run(3);
    expect([has(c, 0), has(c, 1)]).toEqual(['lure', undefined]);
    expect(c.view().gifts).toEqual([false, true]);
  });
  it('are swapped only by staying, and the old one floats again for a friend', () => {
    const c = crew(HOME);
    c.put(0, lure);
    c.run(0.2);
    c.put(0, mirror);
    c.run(SWAP / 2);
    expect(has(c, 0)).toBe('lure');
    c.run(SWAP);
    expect(has(c, 0)).toBe('mirror');
    c.put(1, lure);
    c.run(0.2);
    expect(has(c, 1)).toBe('lure');
  });
  it('come back when their owner leaves, and two may share one in a big team', () => {
    const c = crew(HOME, 5);
    for (const id of [0, 1, 2]) c.put(id, lure);
    c.run(0.3);
    expect(c.view().skills).toHaveLength(2);
    c.put(2, [-8, 1]);
    c.gone(0);
    c.gone(1);
    c.run(0.2);
    expect(c.view()).toMatchObject({ skills: [], gifts: [true, true] });
  });
  it('let only Stone breaker break a glowing crystal, at any size', () => {
    const c = crew(quiet(SMALL));
    c.sea.give(0, 200);
    const { x, y, r } = SMALL.crystals[0]!;
    c.put(0, [x, y + r + 0.6]);
    c.run(0.5);
    expect(c.view().broken[0]).toBe(false);
    c.put(0, giftOf(SMALL, 'ram'));
    c.run(0.2);
    c.put(0, [x, y + r + 0.6]);
    c.run(0.2);
    expect(c.view().broken[0]).toBe(true);
  });
});

describe('a den of hunters', () => {
  const den = { ...PLATES, crabs: [] };
  const key = PLATES.gates![1]!.key as At;
  const guards = (c: ReturnType<typeof crew>) => c.sea.view(0).hunters.slice(0, PLATES.guards);
  it('is left by its hunters for a friend who smells sweet, so another fetches the pearl of the door', () => {
    const c = crew(den);
    c.put(0, giftOf(PLATES, 'lure'));
    c.run(4);
    // Down to where they smell it, and up again just ahead of them.
    c.put(0, [5, -22]);
    c.run(0.6);
    let y = -22;
    c.run(5, () => {
      y = Math.min(2, y + 0.2);
      c.put(0, [Math.max(1, 1 - ((y + 13) * 5) / 12), y]);
    });
    expect(c.of(0).trap).toBe(0);
    for (const h of guards(c)) expect(Math.hypot(h.x - key[0], h.y - key[1])).toBeGreaterThan(14);
    c.put(1, key);
    c.run(0.3);
    expect(c.view().loads[0]!.by).toBe(1);
    c.put(1, [33.5, -7]);
    c.run(3);
    expect(c.view().gates[1]).toBe(1);
  });
  it('is full of hunters again a while later', () => {
    const c = crew(den);
    c.put(0, giftOf(PLATES, 'lure'));
    c.run(4);
    c.put(0, [5, -21]);
    c.run(1);
    c.put(0, [2, -8]);
    c.run(3);
    c.put(0, [-62, 1]);
    c.run(40);
    for (const [i, h] of guards(c).entries()) expect(Math.hypot(h.x - PLATES.predators[i]!.x, h.y - PLATES.predators[i]!.y)).toBeLessThan(12);
  });
  it('drops the pearl of whoever is caught, where a friend can take it', () => {
    const c = crew({ ...den, predators: [], guards: 0 });
    c.put(0, key);
    c.run(0.2);
    expect(c.view().loads[0]!.by).toBe(0);
    c.sea.team!.bite((c.sea.view(0).swimmers as unknown as Parameters<NonNullable<typeof c.sea.team>['bite']>[0][])[0]!);
    c.run(0.2);
    const { by, x, y } = c.view().loads[0]!;
    expect(by).toBeNull();
    c.put(1, [x, y]);
    c.run(0.2);
    // Freed by that, either of them has it again.
    expect(c.view().loads[0]!.by).not.toBeNull();
  });
});

describe('the painted wall', () => {
  const WALL = quiet(COOP_LEVELS[5]!);
  const { at, shells } = WALL.gates![0]!.wall!;
  const FAR: At = [-72, 0];
  const start = () => {
    const c = crew(WALL);
    c.put(0, at as At);
    c.run(0.2);
    return c;
  };
  it('shows its colours only while somebody looks', () => {
    const c = start();
    expect(c.view().puzzles[0]!.order.length).toBe(shells.length);
    c.put(0, FAR);
    c.run(4);
    expect(c.view().puzzles[0]!.order).toEqual([]);
    c.put(1, shells[0] as At);
    c.run(0.3);
    expect(c.view().puzzles[0]!.at).toBe(0);
  });
  it('opens when a friend touches the shells in that order; another shell costs nothing, nor does looking away', () => {
    const c = start();
    const { order } = c.view().puzzles[0]!;
    const touch = (i: number): void => {
      c.put(1, FAR);
      c.run(0.1);
      c.put(1, shells[i] as At);
      c.run(0.2);
    };
    touch(order[0]!);
    expect(c.view().puzzles[0]!.at).toBe(1);
    touch(order[2]!);
    expect(c.view().puzzles[0]!.at).toBe(1);
    // Nobody looks for a while: the shells stop listening, but the song goes on where it was.
    c.put(0, FAR);
    c.run(4);
    touch(order[1]!);
    expect(c.view().puzzles[0]!.at).toBe(1);
    c.put(0, at as At);
    c.run(0.2);
    expect(c.view().puzzles[0]!.order).toEqual(order);
    order.slice(1).forEach(touch);
    c.run(3);
    expect(c.view().gates[0]).toBe(1);
  });
});

describe('a door that has to be held', () => {
  const TWO = quiet(COOP_LEVELS[7]!);
  const i = TWO.gates!.findIndex((g) => g.hold);
  const g = TWO.gates![i]!;
  it('shuts again when nobody is at the plate, but never on a friend in a bubble', () => {
    const c = crew(TWO);
    c.put(0, g.plates[0] as At);
    c.run(3);
    expect(c.view().gates[i]).toBe(1);
    c.put(1, [g.x, g.y]);
    c.run(0.1);
    c.sea.team!.bite((c.sea.view(0).swimmers as unknown as Parameters<NonNullable<typeof c.sea.team>['bite']>[0][])[1]!);
    c.put(0, [-84, 0]);
    c.run(5);
    expect(c.view().gates[i]).toBe(1);
    c.run(CAUGHT);
    c.put(1, [-84, 0]);
    c.run(5);
    expect(c.view().gates[i]).toBe(0);
  });
  it('stays open for somebody who is left alone', () => {
    const c = crew(TWO);
    c.gone(1);
    c.run(3);
    expect(c.view().gates[i]).toBe(1);
  });
});

describe('great crystals', () => {
  it('break only when two push them at the same time', () => {
    const LAST = quiet(COOP_LEVELS[5]!);
    const i = LAST.crystals.findIndex((c) => c.pair);
    const { x, y, r } = LAST.crystals[i]!;
    const c = crew(LAST);
    c.sea.give(0, 200);
    c.put(0, [x - r - 0.8, y]);
    c.run(2);
    expect(c.view().broken[i]).toBe(false);
    c.put(1, [x - r - 0.8, y + 0.4]);
    c.run(0.2);
    expect(c.view().broken[i]).toBe(true);
  });
  it.each([0, 1, 2])('of the giant break when it charges into number %i after a sweet friend', (i) => {
    const CRASH = quiet(COOP_LEVELS[8]!);
    const { x, y, r } = CRASH.crystals[i]!;
    const c = crew(CRASH);
    c.put(0, giftOf(CRASH, 'lure'));
    c.run(5);
    for (let n = 0; n < 400 && !c.view().broken[i]; n++) {
      const g = c.view().giant!;
      // Always on the other side of it, out of reach.
      // From far away it has to be led there first.
      c.put(0, Math.abs(g.x - x) > 18 ? [g.x + Math.sign(x - g.x) * 11, -3] : [x + (g.x < x ? 1 : -1) * (r + 2.2), y]);
      c.run(0.05);
    }
    expect(c.view().broken[i]).toBe(true);
    const key = CRASH.keys!.findIndex(([a, b]) => a === x && b === y);
    if (key < 0) return;
    // It is carried through the door into the shell behind it.
    c.put(1, [x, y]);
    c.run(0.3);
    expect(c.view().loads[key]!.by).toBe(1);
    c.put(1, CRASH.shell as At);
    c.run(0.3);
    expect(c.view().keys[key]).toBe(true);
  });
  it('keep the light of the lamp under them in, until the giant breaks the lid', () => {
    const CRASH = quiet(COOP_LEVELS[8]!);
    const field = makeField(CRASH);
    const { from, to } = CRASH.gates![0]!.light!;
    const spots: At[] = [];
    for (let x = -14; x <= 36; x++) for (let y = -20; y <= 5; y++) if (field.solid(x, y) > 1.3) spots.push([x, y]);
    const lit = (shut: boolean): number => {
      const solid = (x: number, y: number): number => CRASH.crystals.reduce((d, c, i) => (i === 1 && !shut ? d : Math.min(d, Math.hypot(x - c.x, y - c.y) - c.r)), field.solid(x, y));
      return spots.filter(([x, y]) => lightWay(solid, { x: from[0], y: from[1] }, { x: to[0], y: to[1] }, [{ id: 0, x, y, mirror: true }]).ids.length > 0).length;
    };
    expect(lit(true)).toBe(0);
    expect(lit(false)).toBeGreaterThan(10);
  });
});

describe('doors with two plates', () => {
  const [a, b] = PLATES.gates![0]!.plates as [At, At];
  it('open only while both glow at the same time, and stay open', () => {
    const { run, put, view, sea } = crew(quiet(PLATES));
    const { x, y } = PLATES.gates![0]!;
    put(0, a);
    run(3);
    expect(view().plates.slice(0, 2)).toEqual([true, false]);
    put(0, [-60, 1]);
    run(2);
    put(1, b);
    run(3);
    expect(view().gates[0]).toBe(0);
    expect(sea.field.solid(x, y)).toBeLessThan(0);
    put(0, a);
    run(3);
    expect(view().gates[0]).toBe(1);
    expect(sea.field.solid(x, y)).toBeGreaterThan(1);
    [0, 1].forEach((id) => put(id, [-60, 1]));
    run(3);
    expect(view().gates[0]).toBe(1);
  });
  it('open for one alone while the friend is away from the screen', () => {
    const { run, put, view, away } = crew(quiet(PLATES));
    away(1);
    run(8);
    put(0, a);
    run(1);
    put(0, b);
    run(3);
    expect(view().gates[0]).toBe(1);
  });
  it('do not strand somebody whose friend has left', () => {
    const { run, put, view, gone } = crew(quiet(PLATES));
    gone(1);
    put(0, a);
    run(1);
    put(0, b);
    run(3);
    expect(view().gates[0]).toBe(1);
  });
});

describe('a caught friend', () => {
  /** Lets the hunter of the second bay have player 0. */
  function caught() {
    const c = crew(PLATES);
    c.run(5);
    c.run(12, () => {
      if (c.of(0).trap > 0) return;
      const h = c.sea.view(0).hunters[0]!;
      c.put(0, [h.x + Math.sign(h.vx || 1) * 1.8, h.y - 0.15]);
    });
    return c;
  }
  it('waits in a bubble with the size it had, and a friend frees it', () => {
    const { of, put, run, news } = caught();
    const p = of(0);
    expect(p.trap).toBeGreaterThan(5);
    expect(news.filter((n) => n.k === 'trap')).toHaveLength(1);
    expect(news.some((n) => n.k === 'bitten' && n.id !== n.by)).toBe(false);
    put(1, [p.x + 1, p.y]);
    run(0.2);
    expect(of(0).trap).toBe(0);
    expect(of(0).safe).toBe(true);
    expect(news).toContainEqual({ k: 'free', id: 0, by: 1 });
  });
  it('does not move, and gets free by itself in the end', () => {
    const { of, put, run, news, sea } = caught();
    const { x, y } = of(0);
    put(0, [-60, 0]);
    run(1);
    expect([of(0).x, of(0).y]).toEqual([x, y]);
    run(CAUGHT);
    expect(news).toContainEqual({ k: 'free', id: 0, by: null });
    expect(sea.team!.result).toBeUndefined();
  });
});

describe('growing in a team', () => {
  const food = (c: ReturnType<typeof crew>, id: number): number => c.view().foods.find((f) => f.id === id)!.food;
  const feed = (c: ReturnType<typeof crew>, id: number, worth: number): void => c.sea.team!.eat({ id } as Mate, worth);
  it('makes only the one who eats bigger, and never past the size of the level', () => {
    const c = crew(quiet(PLATES));
    c.run(0.2);
    feed(c, 0, 500);
    c.run(0.2);
    expect([c.of(0).points, c.of(1).points]).toEqual([GROW_AT[4], 0]);
  });
  it('counts a meal the same, however many friends there are', () => {
    const [two, six] = [crew(quiet(PLATES)), crew(quiet(PLATES), 6)];
    for (const c of [two, six]) feed(c, 0, 5);
    expect(food(two, 0)).toBe(food(six, 0));
  });
  it('opens the way out only once everybody is full size', () => {
    const c = crew({ ...quiet(PLATES), gates: [] });
    c.run(0.2);
    feed(c, 0, 500);
    expect(c.view().open).toBe(false);
    feed(c, 1, 500);
    expect(c.view().open).toBe(true);
  });
  it('starts somebody who comes later as big as the smallest friend', () => {
    const c = crew(quiet(PLATES));
    c.run(0.2);
    feed(c, 0, 500);
    feed(c, 1, 10);
    c.sea.join(2);
    expect(food(c, 2)).toBe(food(c, 1));
  });
  it('nobody bites a friend', () => {
    const { sea, of, run, put } = crew(quiet(SMALL));
    run(5);
    put(0, [-60, 2]);
    put(1, [-59, 2]);
    run(0.2);
    sea.claim(0, 'friend', 1, of(1).life);
    run(0.1);
    expect(of(1).trap).toBe(0);
    expect(of(1).life).toBe(0);
  });
});

describe('small and big', () => {
  const [bubble] = SMALL.shrinkers as readonly At[];
  it('makes one tiny, the others stay big, and only the big one breaks the crystal', () => {
    const { run, put, of, view, sea } = crew(quiet(SMALL));
    sea.give(0, 200);
    put(0, bubble!);
    run(0.3);
    expect(stepFor(of(0).points)).toBe(1);
    expect(stepFor(of(1).points)).toBe(5);
    const { x, y, r } = SMALL.crystals[0]!;
    put(0, [x, y + r + 0.3]);
    run(0.5);
    expect(view().broken[0]).toBe(false);
    put(1, giftOf(SMALL, 'ram'));
    run(0.2);
    put(1, [x, y + r + 0.6]);
    run(0.2);
    expect(view().broken[0]).toBe(true);
    put(0, [-68, 1]);
    run(TINY);
    expect(stepFor(of(0).points)).toBe(5);
  });
  it('never grows back inside a crack', () => {
    const { run, put, of } = crew(quiet(SMALL));
    put(0, bubble!);
    run(0.3);
    put(0, [35, 0.3]);
    run(TINY + 5);
    expect(of(0).tiny).toBeGreaterThan(0);
    put(0, [52, 1]);
    run(0.4);
    expect(of(0).tiny).toBe(0);
  });
});

describe('the giant', () => {
  const arena: CoopLevel = quiet(BAIT);
  const [key] = BAIT.keys as readonly At[];
  it('keeps its pearls while it is at home, and loses them while somebody leads it away', () => {
    const { run, put, view, of } = crew(arena);
    put(0, [-60, -7]);
    run(2);
    // Out of its reach, but at the pearl: a cave right below it would do the same.
    const g = () => view().giant!;
    expect(Math.hypot(g().x - key![0], g().y - key![1])).toBeLessThan(LURED);
    let x = 4;
    put(1, [x, -6]);
    run(5.5, () => {
      // The bait keeps some seven units ahead of its mouth.
      x = Math.min(34, Math.max(x, g().x + 11));
      put(1, [x, -4]);
    });
    expect(of(1).trap).toBe(0);
    expect(Math.hypot(g().x - key![0], g().y - key![1])).toBeGreaterThan(LURED);
    put(0, key!);
    run(0.2);
    expect(view().keys[0]).toBe(true);
    expect(g().after).toBe(0);
  });
  it('loses sight of whoever hides in a cave, and goes home', () => {
    const { run, put, view, sea } = crew(arena);
    // Nobody can be bitten in the first seconds.
    run(5);
    put(1, [-6, -12]);
    run(1.5);
    expect(view().giant!.after).toBe(1);
    put(1, [-27, -26]);
    expect(sea.field.buried(-27, -26)).toBe(true);
    run(14);
    expect(view().giant!.after).toBeNull();
    expect(Math.abs(view().giant!.x - BAIT.giant!.nest[0])).toBeLessThan(10);
  });
  it('stays out of the rock wherever it is led, and turns slowly', () => {
    const { run, put, view, sea } = crew(arena, 3);
    const random = seeded(9);
    let turns = 0;
    let dir = 1;
    run(120, () => {
      const g = view().giant!;
      expect(sea.field.solid(g.x, g.y), `${g.x},${g.y}`).toBeGreaterThan(GIANT_SIZE * 0.5);
      expect(g.x).toBeGreaterThanOrEqual(BAIT.giant!.left - 1);
      if (g.dir !== dir) turns++;
      dir = g.dir;
      if (random() < 0.05) put(Math.floor(random() * 3), [-28 + random() * 60, -14 + random() * 18]);
    });
    expect(turns).toBeLessThan(60);
    expect(turns).toBeGreaterThan(2);
  });
});

describe('the end of a level', () => {
  it('is won when everybody is in the light, big enough and with every pearl', () => {
    const { run, put, view, sea } = crew(quiet(PLATES));
    [0, 1].forEach((id) => put(id, PLATES.exit as At));
    run(3);
    expect(view().open).toBe(false);
    sea.give(0, 200);
    put(1, [50, 3]);
    run(3);
    expect(view()).toMatchObject({ open: true, inside: 1 });
    expect(sea.team!.result).toBeUndefined();
    put(1, PLATES.exit as At);
    run(4);
    expect(sea.team!.result).toBe('won');
    expect(sea.left).toBe(0);
  });
  it('is lost when all are caught at once, and has no clock', () => {
    const { run, put, view, sea, of } = crew(quiet(BAIT));
    run(ROUND + 10);
    expect(sea.left).toBeGreaterThan(0);
    run(18, () => {
      const g = view().giant!;
      const mouth: At = [g.x + g.dir * GIANT_SIZE * 1.7, g.y - 0.4];
      if (of(0).trap <= 0) return put(0, mouth);
      // The second one leads it off first: beside the bubble it would only free the first.
      const away = Math.hypot(mouth[0] - of(0).x, mouth[1] - of(0).y) > 5;
      put(1, away ? mouth : [g.x + (g.x < 4 ? 13 : -13), -10]);
    });
    expect(sea.team!.result).toBe('lost');
    expect(sea.left).toBe(0);
  });
});

describe('what the screens hear', () => {
  it('arrives as it was sent, and stays short with six players', () => {
    for (const level of COOP_LEVELS) {
      const { sea, run, put } = crew(level, MAX_PLAYERS);
      level.gifts.forEach((g, id) => put(id, g.at));
      run(1);
      const view = sea.view(1234);
      for (const half of [0, 1] as const) expect(writeToPlayer({ ...view, half, prey: view.prey.filter((_, i) => i % 2 === half), flyers: half ? null : view.flyers, crabs: half ? view.crabs : null }).length).toBeLessThan(2600);
      const back = readToPlayer(writeToPlayer(view)) as typeof view;
      expect(back.team!.plates).toEqual(view.team!.plates);
      expect(back.team!.skills.length).toBe(level.gifts.length);
      expect(back.team!.puzzles).toEqual(view.team!.puzzles);
      expect(back.team!.blows).toEqual(view.team!.blows);
      expect(back.team!.seeds.map((q) => q.hands)).toEqual(view.team!.seeds.map((q) => q.hands));
      expect(back.team!.fry.map((f) => f.home)).toEqual(view.team!.fry.map((f) => f.home));
      expect(back.team!.loads.length).toBe(view.team!.loads.length);
      expect(back.team!.skills).toEqual(view.team!.skills);
      expect(back.team!.gifts).toEqual(view.team!.gifts);
      expect(back.team!.giant?.dir).toBe(view.team!.giant?.dir);
      expect(back.swimmers.length).toBe(MAX_PLAYERS);
    }
  });
  it('is refused when it makes no sense', () => {
    const { sea } = crew(BAIT);
    const text = JSON.parse(writeToPlayer(sea.view(1))) as Record<string, unknown>;
    for (const w of [undefined, 5, [], [1, [2], [], [], [], [], [], 0, 0, null, [], [], [], [], [], null, [], []], [...(text['w'] as unknown[]).slice(0, 9), [1, 2], ...(text['w'] as unknown[]).slice(10)], [...(text['w'] as unknown[]).slice(0, 10), [[0, SKILLS.length]], ...(text['w'] as unknown[]).slice(11)], [...(text['w'] as unknown[]).slice(0, 13), [[0, 9]], [], [], []]]) expect(readToPlayer(JSON.stringify({ ...text, w }))).toBeUndefined();
    for (const name of ['', '   ', 5]) expect(readToHost(JSON.stringify({ k: 'name', name }))).toBeUndefined();
  });
});

function guest(keeper: ReturnType<typeof makeKeeper>, name: string, coop = 0) {
  const got: ToPlayer[] = [];
  const wire: Wire = { send: (text) => void got.push(readToPlayer(text)!), close: () => undefined };
  const seat = keeper.greet(wire);
  const say = (m: Parameters<typeof writeToHost>[0]) => seat.hear(writeToHost(m));
  say({ k: 'hello', v: VERSION, name, fish: 'ribbonfin', coop });
  return { say, seat, room: () => [...got].reverse().find((m) => m.k === 'room') as Extract<ToPlayer, { k: 'room' }> };
}
describe('a room for a team', () => {
  it('starts with two, and lets them change their names, but never to the same one', () => {
    const keeper = makeKeeper();
    const a = guest(keeper, 'Ana');
    keeper.choose('together');
    keeper.start();
    expect(keeper.phase).toBe('lobby');
    const b = guest(keeper, 'Ben');
    b.say({ k: 'name', name: 'Ana' });
    expect(a.room().players[1]!.name).toBe('Ana 2');
    b.say({ k: 'name', name: 'Coral' });
    expect(a.room().players.map((p) => p.name)).toEqual(['Ana', 'Coral']);
    keeper.start();
    expect(a.room()).toMatchObject({ phase: 'play', map: PLATES.id, mode: 'together' });
    b.say({ k: 'name', name: 'Late' });
    expect(a.room().players[1]!.name).toBe('Coral');
  });
  it('opens the levels of whoever got furthest', () => {
    const keeper = makeKeeper();
    const a = guest(keeper, 'Ana');
    keeper.choose('together');
    keeper.goTo(SMALL.id);
    expect(a.room().map).toBe(PLATES.id);
    const b = guest(keeper, 'Ben', 1);
    keeper.goTo(SMALL.id);
    expect(a.room().map).toBe(SMALL.id);
    keeper.goTo(BAIT.id);
    expect(a.room().map).toBe(SMALL.id);
    b.seat.gone();
    expect(a.room().map).toBe(PLATES.id);
  });
  it('lets the host end a round for everybody and choose another level', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana', 1), guest(keeper, 'Ben')];
    keeper.choose('together');
    keeper.goTo(SMALL.id);
    keeper.start();
    for (let t = 0; t < 400; t += 40) keeper.tick(t);
    const { round } = b.room();
    keeper.lobby();
    expect(b.room()).toMatchObject({ phase: 'lobby', map: SMALL.id, end: null });
    // Nobody has finished it by that.
    expect(a.room().players.map((p) => p.coop)).toEqual([1, 0]);
    b.say({ k: 'me', n: 1, life: 1000, x: 0, y: 0, vx: 0, vy: 0, dir: 1, seen: 400 });
    for (let t = 400; t < 800; t += 40) keeper.tick(t);
    expect(keeper.phase).toBe('lobby');
    keeper.goTo(PLATES.id);
    keeper.start();
    expect(b.room()).toMatchObject({ phase: 'play', map: PLATES.id, round: round + 1 });
  });
  it('gives the finished level to everybody, and opens the next one', () => {
    const keeper = makeKeeper();
    const [a, b] = [guest(keeper, 'Ana'), guest(keeper, 'Ben')];
    keeper.choose('together');
    keeper.start();
    keeper.give(0, 200);
    let n = 0;
    for (let t = 0; t < 8000 && keeper.phase === 'play'; t += 40) {
      keeper.tick(t);
      for (const p of [a, b]) p.say({ k: 'me', n: n++, life: 1000, x: PLATES.exit[0], y: PLATES.exit[1], vx: 0, vy: 0, dir: 1, seen: t });
    }
    expect(b.room()).toMatchObject({ phase: 'end', end: { won: true } });
    expect(b.room().players.map((p) => p.coop)).toEqual([1, 1]);
    keeper.goTo(SMALL.id);
    keeper.start();
    expect(b.room()).toMatchObject({ phase: 'play', map: SMALL.id });
  });
});

it('keeps levels for friends and levels alone apart in one save', () => {
  const ids = COOP_LEVELS.map((l) => l.id);
  const save = finish(EMPTY, PLATES.id, [1]);
  expect(ids.map((id) => isOpen(save, ids, id))).toEqual(ids.map((_, i) => i < 2));
  expect(isOpen(save, ['c1-first-light', 'c1-small-door'], 'c1-small-door')).toBe(false);
});

describe('the Moonback', () => {
  const GREAT = quiet(COOP_LEVELS[9]!);
  const { back } = GREAT.boss!;
  const lamps = GREAT.boss?.name === 'Moonback' ? GREAT.boss.lamps : [];
  const DOOR = GREAT.gates!.findIndex((g) => g.boss);
  const boss = (c: ReturnType<typeof crew>) => c.view().boss!;
  const giant = (c: ReturnType<typeof crew>) => c.view().giant!;
  /** A sweet friend waits behind this crystal, or another one while it grows back, until the boss has run into as many as it takes. */
  const crash = (c: ReturnType<typeof crew>, i: number): void => {
    for (let n = 0; n < 3000 && boss(c).mood === 'hunts'; n++) {
      const g = giant(c);
      const { x, y, r } = GREAT.crystals[c.view().broken[i] ? c.view().broken.indexOf(false) : i]!;
      c.put(0, Math.abs(g.x - x) > 18 ? [g.x + Math.sign(x - g.x) * 11, -3] : [x + (g.x < x ? 1 : -1) * (r + 2.2), y]);
      c.run(0.05);
    }
    expect(boss(c).mood, `crystal ${i}`).toBe(boss(c).round ? 'cracked' : 'loose');
  };
  const field = makeField(GREAT);
  const solidNow = (c: ReturnType<typeof crew>) => (a: number, b: number): number => GREAT.crystals.reduce((d, q, k) => (c.view().broken[k] ? d : Math.min(d, Math.hypot(a - q.x, b - q.y) - q.r)), field.solid(a, b));
  /** The signs as every screen shows them. */
  const signs = (c: ReturnType<typeof crew>): At[] => bossHints(boss(c), giant(c), { lamps, surface: GREAT.surface, crystals: GREAT.crystals, broken: c.view().broken, solid: solidNow(c) }).map(({ x, y }): At => [x, y]);
  const push = (c: ReturnType<typeof crew>, sides = true): void => {
    const [a, b] = signs(c);
    c.put(0, sides ? a! : [b![0] - 1, b![1]]);
    c.put(1, b!);
    c.run(0.2);
  };
  const start = (size = 2, level = GREAT): ReturnType<typeof crew> => {
    const c = crew(level, size);
    c.sea.give(0, 200);
    c.put(0, giftOf(GREAT, 'lure'));
    // Nobody needs Mirror scales here.
    if (size > 1) c.put(1, back as At);
    c.run(4);
    return c;
  };
  it.each([[0, 1, 2], [2, 0, 1], [1, 2, 0]])('is free after three pieces, whichever crystals they like (%i, %i, %i)', (...order) => {
    const c = start();
    for (const [round, i] of order.entries()) {
      crash(c, i);
      // The first piece is loose at once. Then the light: one lamp, then two.
      if (round) {
        const [a, b] = signs(c);
        c.put(0, a!);
        c.put(1, b ?? (back as At));
        c.run(4);
      }
      expect(boss(c)).toMatchObject({ mood: 'loose', round, hits: 1 });
      if (round === 2) {
        // The last one does not come off when both push from the same side.
        push(c, false);
        expect(boss(c).round).toBe(2);
        c.put(0, back as At);
        c.put(1, back as At);
        c.run(2);
      }
      push(c);
      expect(boss(c).round).toBe(round + 1);
      // It gives them time to swim away.
      c.put(1, back as At);
      c.run(3);
      expect(c.news.filter((n) => n.k === 'trap')).toHaveLength(0);
    }
    expect(boss(c).mood).toBe('free');
    c.run(2);
    expect(c.view().gates[DOOR]).toBe(1);
    // It means nobody any harm now.
    c.put(0, [giant(c).x + 6, giant(c).y]);
    c.run(6);
    expect(giant(c).after).toBeNull();
    expect(c.news.filter((n) => n.k === 'trap')).toHaveLength(0);
  });
  it('lies still for as long as they need, and wants more than one of them', () => {
    const c = start();
    crash(c, 2);
    c.put(1, back as At);
    c.put(0, signs(c)[0]!);
    c.run(60);
    expect(boss(c)).toMatchObject({ mood: 'loose', round: 0 });
    push(c);
    expect(boss(c).round).toBe(1);
    c.put(0, back as At);
    c.put(1, back as At);
    c.run(5);
    crash(c, 0);
    c.put(0, back as At);
    c.run(60);
    expect(boss(c)).toMatchObject({ mood: 'cracked', round: 1, lit: 0 });
    // The crystals grow back, so it can always go on.
    c.put(0, signs(c)[0]!);
    c.run(4);
    expect(boss(c).mood).toBe('loose');
    push(c);
    for (let n = 0; n < 60 && c.view().broken.some(Boolean); n++) c.run(1);
    expect(c.view().broken).toEqual([false, false, false]);
  });
  it('has signs to push at that even the smallest fish can use', () => {
    for (const round of [0, 1, 2]) for (const h of bossHints({ mood: 'loose', round }, { x: 5, y: -8 }, { lamps, surface: GREAT.surface, crystals: [], broken: [], solid: field.solid })) for (const points of [0, 200]) expect(atBody({ x: 5, y: -8 }, h, partySize(points))).toBe(true);
  });
  it('has a place to stand for every lamp, wherever it lies', () => {
    const { left, right } = GREAT.giant!;
    const none: string[] = [];
    for (let x = left; x <= right; x += 1) for (const y of [-5, -8, -11, -14]) for (const broken of [[true, false, false], [false, true, false], [false, false, true]]) {
      const solid = (a: number, b: number): number => GREAT.crystals.reduce((d, q, k) => (broken[k] ? d : Math.min(d, Math.hypot(a - q.x, b - q.y) - q.r)), field.solid(a, b));
      if (solid(x, y) < 2) continue;
      for (const round of [1, 2]) {
        const at = bossHints({ mood: 'cracked', round }, { x, y }, { lamps, surface: GREAT.surface, crystals: GREAT.crystals, broken, solid });
        if (at.length !== round || !bossLight(solid, lamps, round, { x, y }, at.map((h, id) => ({ id, x: h.x, y: h.y })), false).done) none.push(`${x},${y} without ${broken.indexOf(true)}, round ${round}`);
      }
    }
    expect(none).toEqual([]);
  });
  it('keeps the hiding place while the giant comes, and moves it once that crystal is gone', () => {
    const ground = (broken: boolean[]) => ({ lamps, surface: GREAT.surface, crystals: GREAT.crystals, broken, solid: field.solid });
    const hunts = { mood: 'hunts', round: 0 } as const;
    const first = bossHints(hunts, { x: 20, y: -10 }, ground([false, false, false]));
    expect(first).toHaveLength(1);
    expect(Math.sign(first[0]!.x - 8) * Math.sign(8 - 20) > 0 || first[0]!.x > 31).toBe(true);
    const near = first[0]!.x < 20 ? 11 : 28;
    expect(bossHints(hunts, { x: near, y: -10 }, ground([false, false, false]), first)).toEqual(first);
    const gone = GREAT.crystals.map((q) => Math.abs(q.x - first[0]!.x) < 6);
    expect(bossHints(hunts, { x: near, y: -10 }, ground(gone), first)).not.toEqual(first);
  });
  it.each([[true], [false]])('lets everybody go when all are caught, but only once the doors before it are open (%s)', (open) => {
    const c = start(2, open ? { ...GREAT, gates: GREAT.gates!.filter((g) => g.boss) } : GREAT);
    crash(c, 0);
    push(c);
    expect(boss(c).round).toBe(1);
    const caught = (): boolean => [0, 1].every((id) => (c.of(id) as unknown as { trap: number }).trap > 0);
    // One after the other, and the second one far enough from the first one's bubble not to pop it.
    c.put(1, back as At);
    const held = (id: number): boolean => (c.of(id) as unknown as { trap: number }).trap > 0;
    for (let n = 0; n < 800 && !caught(); n++) {
      const g = giant(c);
      const id = held(0) ? 1 : 0;
      if (id === 1) c.put(0, [c.of(0).x, c.of(0).y]);
      const near = id === 1 && Math.hypot(g.x - c.of(0).x, g.y - c.of(0).y) < 9;
      c.put(id, [Math.max(-24, Math.min(36, g.x + g.dir * (near ? 9 : 4.4))), near ? -3 : g.y]);
      c.run(0.05);
    }
    expect(caught()).toBe(true);
    for (const id of [0, 1]) c.put(id, back as At);
    c.run(4);
    expect(c.sea.team!.result).toBe(open ? undefined : 'lost');
    expect(boss(c)).toMatchObject({ round: 1, tries: open ? 1 : 0 });
    if (!open) return;
    expect(caught()).toBe(false);
    const last = c.news.filter((n) => n.k === 'trap').at(-1) as unknown as { x: number; y: number };
    expect(Math.hypot(last.x - back[0], last.y - back[1])).toBeLessThan(6);
  });
  it('can be done alone when the others have left', () => {
    const c = start();
    c.gone(1);
    crash(c, 0);
    for (const round of [0, 1, 2]) {
      if (round) crash(c, round);
      if (round) {
        // Whoever is alone needs only one lamp, no matter which.
        c.put(0, signs(c).at(-1)!);
        c.run(5);
      }
      expect(boss(c)).toMatchObject({ mood: 'loose', round });
      c.put(0, [giant(c).x, giant(c).y + 3]);
      c.run(0.3);
      expect(boss(c).round).toBe(round + 1);
      c.put(0, back as At);
      c.run(5);
    }
  });
});

describe('hunters on a Sweet scent', () => {
  const DEN = COOP_LEVELS[0]!;
  /** A fish swims to the den and away again, as fast as a player does, and a friend turns up right at the mouth of a guard on its way. */
  const lead = (sweet: boolean) => {
    const c = crew({ ...DEN, crabs: [] });
    c.sea.give(0, 200);
    let [x, y]: At = [6, 3];
    let bitten = false;
    const swim = (to: At, friend: boolean): void => {
      for (let n = 0; n < 400 && Math.hypot(to[0] - x, to[1] - y) > 0.05; n++) {
        const d = Math.hypot(to[0] - x, to[1] - y);
        const k = Math.min(1, 0.33 / d);
        [x, y] = [x + (to[0] - x) * k, y + (to[1] - y) * k];
        c.put(0, [x, y]);
        const h = c.sea.view(0).hunters[0]!;
        // Right at the mouth of the first one for a moment, again and again.
        if (friend) c.put(1, n % 12 === 0 ? [h.x + Math.sign(h.vx || 1) * 3, h.y] : DEN.homes[1]!);
        c.run(0.05);
        const trapped = (id: number): boolean => (c.of(id) as unknown as { trap: number }).trap > 0;
        bitten ||= trapped(1) && !trapped(0);
      }
    };
    c.put(0, [x, y]);
    c.run(5);
    if (sweet) swim(giftOf(DEN, 'lure'), false);
    for (const at of [[1, -11], [4, -17.5]] as const) swim(at as unknown as At, false);
    for (const at of [[1, -11], [3, 0], [18, 4.9], [27, 3]] as const) swim(at as unknown as At, sweet);
    return { bitten, guards: c.sea.view(0).hunters.slice(0, DEN.guards) };
  };
  it('all leave their den, and let the others pass', () => {
    const { bitten, guards } = lead(true);
    expect(bitten).toBe(false);
    for (const h of guards) expect(h.y).toBeGreaterThan(-20);
  });
  it('stay at home without it', () => {
    for (const h of lead(false).guards) expect(h.y).toBeLessThan(-20);
  });
});

describe('light that has to pass two', () => {
  const open = (): number => 5;
  const [from, to] = [{ x: 0, y: 0 }, { x: 20, y: 0 }];
  const near: Shiner = { id: 1, x: 6, y: 0, mirror: true };
  const far: Shiner = { id: 2, x: 12, y: 0 };
  it('stops at the first one, even when it could reach the end from there', () => {
    const way = lightWay(open, from, to, [near], 2);
    expect(way.done).toBe(false);
    expect(way.links).toEqual([{ a: from, b: near }]);
    expect(lightWay(open, from, to, [near]).done).toBe(true);
  });
  it('runs from one to the other and then to the end', () => {
    for (const crew of [[near, far], [far, near]]) {
      const way = lightWay(open, from, to, crew, 2);
      expect(way.done).toBe(true);
      const last = way.links.find((l) => l.b === to)!.a;
      const other = crew.find((f) => f !== last)!;
      expect(way.links).toHaveLength(3);
      expect(way.links).toContainEqual({ a: other, b: last });
      expect(way.links).toContainEqual({ a: from, b: other });
    }
  });
});

describe('two lamps at once', () => {
  const open = (): number => 5;
  const lamps = [{ x: -10, y: 8 }, { x: 10, y: 8 }] as const;
  const to = { x: 0, y: 0 };
  it('need a friend each, and never one for both', () => {
    const middle: Shiner = { id: 0, x: 0, y: 6, mirror: true };
    expect(twinWays(open, lamps, to, [middle]).done).toBe(false);
    const both = twinWays(open, lamps, to, [middle, { id: 1, x: 9, y: 3 }]);
    expect(both.done).toBe(true);
    expect(both.ids).toHaveLength(2);
    expect(both.links.filter((l) => l.b === to)).toHaveLength(2);
    expect(twinWays(open, lamps, to, [])).toMatchObject({ done: false, links: [] });
  });
});
