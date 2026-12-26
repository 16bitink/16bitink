import { describe, expect, it } from 'vitest';
import { BOOSTS, boostOf, BUBBLE_EVERY, BUBBLES, canNip, CHILLED, CROWN_FROM, CROWN_WORTH, crownFor, jawsBite, SHOCKED, TEAM_REST, TEAM_WORTH, type BoostId } from '../src/party/boosts';
import { EVENT_LASTS, eventAt, eventOf, EVENTS, FRENZY_WORTH, planEvents, RAIN, type EventId } from '../src/party/events';
import { nipLine, zapLine } from '../src/party/lines';
import { MAPS } from '../src/party/maps';
import { readToHost, readToPlayer, writeToHost, writeToPlayer, type ToPlayer } from '../src/party/messages';
import { modeOf, type ModeId } from '../src/party/modes';
import { afterBite, GROW_AT, partySize, ROUND, SAFE } from '../src/party/rules';
import { makeSea, type Sea } from '../src/party/sea';

const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
type Loose<T> = { -readonly [K in keyof T]: T[K] };
type Swims = Loose<ReturnType<Sea['view']>['swimmers'][number]>;

/** A sea where the test decides where everybody is. */
function games(ids: readonly number[], mode: ModeId = 'feast', seed = 11, map = MAPS[0]!) {
  const sea = makeSea(map, seeded(seed), 0, modeOf(mode));
  const spots = new Map(ids.map((id, i) => [id, { x: -4 + i * 3, y: 4.4, dir: 1 }]));
  let n = 0;
  const swimmer = (id: number): Swims => sea.view(0).swimmers.find((s) => s.id === id)! as Swims;
  for (const id of ids) sea.join(id);
  const stay = (): void => {
    for (const [id, s] of spots) sea.moved(id, { n: n++, life: swimmer(id).life, ...s, vx: 0, vy: 0, seen: 0 });
  };
  const run = (seconds: number): void => {
    for (let i = 0; i < seconds * 20; i++) {
      stay();
      sea.step(0.05);
    }
    stay();
  };
  const put = (id: number, x: number, y: number, dir = 1): void => {
    spots.set(id, { x, y, dir });
    stay();
  };
  const hold = (id: number, boost: BoostId): void => void Object.assign(swimmer(id), { boost, boostFor: boostOf(boost).lasts });
  const give = (id: number, points: number): void => void (swimmer(id).points = points);
  const claim = (a: number, b: number) => {
    sea.news();
    sea.claim(a, 'friend', b, swimmer(b).life);
    return sea.news();
  };
  run(SAFE + 0.1);
  return { sea, run, put, give, hold, claim, swimmer };
}

describe('power-ups', () => {
  it('float up one after another, never too many, and go to the first who comes', () => {
    for (const map of [MAPS[0]!, MAPS.find((m) => m.size === 'large')!]) {
      const { sea, run, put, swimmer } = games([1], 'feast', 5, map);
      run(BUBBLE_EVERY * 5);
      const { bubbles } = sea.view(0);
      expect(bubbles.length).toBe(BUBBLES[map.size]);
      expect(new Set(bubbles.map((b) => b.boost)).size).toBe(bubbles.length);
      for (const b of bubbles) expect(sea.field.solid(b.x, b.y)).toBeGreaterThan(1);
      const b = bubbles[0]!;
      sea.news();
      put(1, b.x, b.y);
      sea.step(0.01);
      expect(sea.news()).toContainEqual({ k: 'boost', id: 1, boost: b.boost, x: b.x, y: b.y });
      expect(swimmer(1)).toMatchObject({ boost: b.boost });
      expect(sea.view(0).bubbles).not.toContain(b);
    }
  });
  it('run out', () => {
    for (const { id, lasts } of BOOSTS) {
      const { run, hold, swimmer } = games([1]);
      hold(1, id);
      run(lasts - 0.5);
      expect(swimmer(1).boost, id).toBe(id);
      run(0.7);
      expect(swimmer(1).boost, id).toBeNull();
    }
  });
  it('strong jaws reach one size up, and no further', () => {
    const at = (points: number) => ({ x: 0, dir: 1, size: partySize(points) });
    for (let i = 0; i < GROW_AT.length; i++) {
      expect(jawsBite(at(GROW_AT[i]!), at(GROW_AT[i]!)), `${i}`).toBe(true);
      if (i + 1 < GROW_AT.length) expect(jawsBite(at(GROW_AT[i]!), at(GROW_AT[i + 1]!)), `${i} up 1`).toBe(true);
      if (i + 2 < GROW_AT.length) expect(jawsBite(at(GROW_AT[i]!), at(GROW_AT[i + 2]!)), `${i} up 2`).toBe(false);
    }
    const { give, hold, claim } = games([1, 2]);
    give(2, GROW_AT[1]!);
    expect(claim(1, 2)).toEqual([]);
    hold(1, 'jaws');
    expect(claim(1, 2)).toContainEqual(expect.objectContaining({ k: 'bitten', id: 2, by: 1 }));
  });
  it('shock skin stops one bite, and holds the biter still', () => {
    const { sea, give, hold, claim, run, swimmer } = games([1, 2]);
    give(1, GROW_AT[2]!);
    hold(2, 'shock');
    expect(claim(1, 2)).toEqual([expect.objectContaining({ k: 'zap', by: 2, boost: 'shock', hit: [1] })]);
    expect(swimmer(2)).toMatchObject({ boost: null, safe: true, life: 0 });
    expect(swimmer(1).stun).toBe(SHOCKED);
    run(1.5);
    expect(claim(1, 2)).toEqual([]);
    run(SHOCKED);
    expect(claim(1, 2).some((m) => m.k === 'bitten')).toBe(true);
    sea.news();
  });
  it('cold burst freezes who is near, once, and only from somebody who has it', () => {
    const { sea, hold, put, swimmer } = games([1, 2, 3]);
    put(3, 25, 4.4);
    sea.news();
    sea.use(1);
    sea.use(99);
    expect(sea.news()).toEqual([]);
    hold(1, 'freeze');
    sea.use(1);
    sea.use(1);
    expect(sea.news()).toEqual([expect.objectContaining({ k: 'zap', by: 1, boost: 'freeze', hit: [2] })]);
    expect([1, 2, 3].map((id) => swimmer(id).stun)).toEqual([0, CHILLED, 0]);
  });
  it('are lost with a bite', () => {
    const { give, hold, claim, swimmer } = games([1, 2]);
    give(1, GROW_AT[2]!);
    hold(2, 'cloak');
    claim(1, 2);
    expect(swimmer(2).boost).toBeNull();
  });
});

describe('the crown', () => {
  const all = (...points: number[]) => points.map((p, id) => ({ id, points: p }));
  it('goes to the one with most points, and stays there in a tie', () => {
    expect(crownFor(all(CROWN_FROM - 1, 0), null)).toBeNull();
    expect(crownFor(all(CROWN_FROM, 0), null)).toBe(0);
    expect(crownFor(all(20, 20), 1)).toBe(1);
    expect(crownFor(all(20, 20), null)).toBeNull();
    expect(crownFor(all(20, 21), 0)).toBe(1);
    expect(crownFor(all(99), null)).toBeNull();
  });
  it('pays extra to who bites the leader', () => {
    const { sea, run, give, hold, claim, swimmer } = games([1, 2]);
    give(1, GROW_AT[1]!);
    give(2, GROW_AT[2]! - 1);
    run(0.1);
    expect(sea.view(0).crown).toBe(2);
    hold(1, 'jaws');
    const before = swimmer(1).points;
    claim(1, 2);
    expect(swimmer(1).points).toBe(before + modeOf('feast').worth + CROWN_WORTH);
    run(0.1);
    expect(sea.view(0).crown).toBe(1);
  });
});

describe('team bites', () => {
  /** 1 and 2 are small, behind the big 3. */
  function three(ids: readonly number[] = [1, 2, 3]) {
    const g = games(ids);
    g.put(1, 0, 4.4);
    if (ids.includes(2)) g.put(2, 0.2, 4);
    g.put(3, 2.5, 4.4);
    g.give(3, 60);
    return g;
  }
  it('are for smaller fish, from behind', () => {
    const at = (x: number, dir: number, size: number) => ({ x, dir, size });
    expect(canNip(at(0, 1, 0.5), at(2, 1, 1))).toBe(true);
    expect(canNip(at(0, 1, 0.5), at(2, -1, 1))).toBe(false);
    expect(canNip(at(0, 1, 1), at(2, 1, 1))).toBe(false);
  });
  it('take a size when two bite within a moment', () => {
    const { claim, swimmer, run } = three();
    expect(claim(1, 3)).toEqual([{ k: 'nip', id: 3, by: 1, helper: null }]);
    expect(swimmer(3).points).toBe(60);
    expect(claim(2, 3)).toEqual([{ k: 'nip', id: 3, by: 2, helper: 1 }]);
    expect([1, 2, 3].map((id) => swimmer(id).points)).toEqual([TEAM_WORTH, TEAM_WORTH, afterBite(60)]);
    run(1);
    expect(claim(1, 3)).toEqual([]);
    run(TEAM_REST);
    expect(claim(1, 3)).toHaveLength(1);
  });
  it('do not work alone, too late, or with only two in the sea', () => {
    const { claim, run, swimmer } = three();
    claim(1, 3);
    expect(claim(1, 3)).toEqual([]);
    run(1);
    expect(claim(1, 3)).toEqual([{ k: 'nip', id: 3, by: 1, helper: null }]);
    run(3.2);
    expect(claim(2, 3)).toEqual([{ k: 'nip', id: 3, by: 2, helper: null }]);
    expect(swimmer(3).points).toBe(60);
    expect(three([1, 3]).claim(1, 3)).toEqual([]);
  });
});

describe('events', () => {
  it('are three different ones in every round, never two at once, all over before the end', () => {
    for (let seed = 1; seed < 60; seed++) {
      const plan = planEvents(seeded(seed));
      expect(new Set(plan.map((e) => e.id)).size).toBe(3);
      plan.forEach((e, i) => {
        expect(e.at + EVENT_LASTS).toBeLessThan(plan[i + 1]?.at ?? ROUND);
        expect(eventAt(plan, e.at + 1)).toBe(e);
      });
      expect(eventAt(plan, 1)).toBeUndefined();
    }
    for (const e of EVENTS) expect(eventOf(e.id)).toBe(e);
  });
  /** A sea in the middle of this event. */
  function during(id: EventId) {
    for (let seed = 1; ; seed++) {
      const g = games([1, 2], 'feast', seed);
      for (let i = 0; i < ROUND && g.sea.view(0).event?.id !== id; i++) g.run(1);
      if (g.sea.view(0).event?.id === id) return g;
    }
  }
  it('feeding frenzy brings the food together and doubles it', () => {
    const { sea, put, swimmer } = during('frenzy');
    const { prey } = sea.view(0);
    // One in three comes; the others stay all over the sea.
    const guests = prey.filter((_, i) => i % 3 === 0);
    const mid = { x: guests.reduce((s, f) => s + f.x, 0) / guests.length, y: guests.reduce((s, f) => s + f.y, 0) / guests.length };
    expect(guests.filter((f) => Math.hypot(f.x - mid.x, f.y - mid.y) < 14).length).toBeGreaterThan(guests.length * 0.8);
    const { x, y, turn } = prey[0]!;
    const before = swimmer(1).points;
    put(1, x, y);
    sea.claim(1, 'prey', 0, turn);
    expect(swimmer(1).points).toBe(before + FRENZY_WORTH);
  });
  it('pearl rain brings many pearls', () => {
    expect(during('pearls').sea.view(0).pearls.length).toBeGreaterThanOrEqual(RAIN - 2);
  });
});

describe('what they send', () => {
  it('comes out as it went in, and stays short', () => {
    const ids = [1, 2, 3, 4, 5, 6];
    const { sea, run, hold } = games(ids, 'hunger', 3, MAPS.find((m) => m.size === 'large')!);
    run(40);
    for (const id of ids) hold(id, 'freeze');
    const view = sea.view(77);
    const text = writeToPlayer(view);
    // All of it at once; on its way it is cut in halves (test/party.test.ts).
    expect(text.length).toBeLessThan(4500);
    const back = readToPlayer(text) as typeof view;
    expect(back.bubbles.map((b) => b.boost)).toEqual(view.bubbles.map((b) => b.boost));
    expect(back.pearls.map((p) => p.id)).toEqual(view.pearls.map((p) => p.id));
    expect(back.event?.id).toBe(view.event?.id);
    expect(back.crown).toBe(view.crown);
    expect(back.swimmers[0]).toMatchObject({ boost: 'freeze', boostFor: 20, stun: 0 });
    const others: ToPlayer[] = [{ k: 'boost', id: 1, boost: 'jaws', x: 1, y: 2 }, { k: 'zap', by: 1, boost: 'freeze', x: 1, y: 2, hit: [2, 3] }, { k: 'nip', id: 1, by: 2, helper: null }, { k: 'nip', id: 1, by: 2, helper: 3 }];
    for (const m of others) expect(readToPlayer(writeToPlayer(m))).toEqual(m);
    expect(readToHost(writeToHost({ k: 'use' }))).toEqual({ k: 'use' });
  });
  it('is told to each player from their own side', () => {
    const name = (id: number): string => ['Ana', 'Ben', 'Cy', 'Di'][id]!;
    const shock = { k: 'zap', by: 0, boost: 'shock', x: 0, y: 0, hit: [1] } as const;
    expect([0, 1, 2].map((me) => zapLine(shock, me, name))).toEqual(['Your Shock skin saved you!', 'Zap! Ana has Shock skin.', undefined]);
    const cold = { ...shock, boost: 'freeze' } as const;
    expect([0, 1, 2].map((me) => zapLine(cold, me, name))).toEqual(['You froze Ben!', 'Ana froze you!', undefined]);
    expect(zapLine({ ...cold, hit: [1, 2] }, 0, name)).toBe('You froze 2 friends!');
    expect(zapLine({ ...cold, hit: [] }, 0, name)).toBe('Cold burst!');
    const one = { k: 'nip', id: 0, by: 1, helper: null } as const;
    expect([0, 1, 2].map((me) => nipLine(one, me, name)?.slice(0, 12))).toEqual(['Ben bit your', "You bit Ana'", "Ben bit Ana'"]);
    const two = { ...one, helper: 2 };
    expect([0, 1, 2, 3].map((me) => nipLine(two, me, name))).toEqual(['Team bite! You are a size smaller.', 'Team bite on Ana! +4', 'Team bite on Ana! +4', 'Cy and Ben bit Ana together!']);
  });
});
