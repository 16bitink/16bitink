import { describe, expect, it } from 'vitest';
import { ABILITIES, CHOICES, deal, fresh, POOLS, take, type AbilityId, type FishId, type Owned } from '../src/logic/evolve';
import { breaks, canEat, dashWait, noticed, pushOn, swimSpeed } from '../src/logic/growth';
import { dashLeaps, heightOf, leapSpeed, RUN_UP, SPRING_LEAP, wantsUp } from '../src/logic/leap';
import { makeLightning, REST } from '../src/logic/lightning';
import { EMPTY, finish, isDone, isOpen, loadSave, nextLevel, parseSave, pearlsOf, storeSave } from '../src/logic/save';
import { biteFor, bitePitch, RECIPES, soundIsOn } from '../src/logic/soundbook';

describe('cards', () => {
  it.each(Object.keys(POOLS) as FishId[])('always deals %s three different ones, with a boost and a special, in every order of picks', (fish) => {
    const walk = (own: Owned, stage: number): void => {
      if (stage === 4) return;
      const hand = deal(fish, own);
      expect(new Set(hand).size).toBe(CHOICES);
      expect(CHOICES).toBe(3);
      expect(new Set(hand.map((k) => ABILITIES[k].kind)).size).toBe(2);
      for (const k of POOLS[fish]) if (own[k] < ABILITIES[k].max) walk(take(own, k), stage + 1);
    };
    walk(fresh(), 0);
  });
  it('never offers one that is used up, and fails loudly when a pool runs dry', () => {
    const own = { ...fresh(), shock: 1, heal: 1 };
    for (let i = 0; i < 200; i++) expect(deal('ribbonfin', own)).not.toContain('shock');
    const all = Object.fromEntries(Object.entries(ABILITIES).map(([k, a]) => [k, a.max])) as Record<AbilityId, number>;
    expect(() => deal('ribbonfin', all)).toThrow(/cards left/);
  });
});

describe('abilities do what their cards say', () => {
  it('Quick tail swims 12% faster', () => expect(swimSpeed(take(fresh(), 'speed')) / swimSpeed(fresh())).toBeCloseTo(1.12));
  it('eats what is no bigger than you', () => expect([0.95, 1, 1.05].map((prey) => canEat(prey, 1, fresh()))).toEqual([true, true, false]));
  it('Strong jaws eat what is a bit bigger and break crystal one size sooner', () => {
    const jaws = take(fresh(), 'jaws');
    expect([canEat(1.15, 1, fresh()), canEat(1.15, 1, jaws), canEat(1.3, 1, jaws)]).toEqual([false, true, false]);
    const door = { x: 0, y: 0, r: 1, need: 3 };
    expect([breaks(door, 2, fresh()), breaks(door, 2, jaws), breaks(door, 3, fresh())]).toEqual([false, true, true]);
  });
  it('Bubble tail brings the dash back sooner, and Leaf cloak halves how far you are noticed', () => {
    expect(dashWait(take(fresh(), 'bubble'))).toBeCloseTo(1.5);
    expect([0, 1, 2].map((cloak) => noticed({ ...fresh(), cloak }))).toEqual([1, 0.75, 0.5]);
  });
  it('Long fins beat a current at any size, Quick tail never does', () => {
    const c = { x0: 0, x1: 1, y: 0, half: 1, push: -10.5, need: 4 };
    const net = (step: number, own: Owned): number => swimSpeed(own) + pushOn(c, step, own);
    expect(net(1, take(fresh(), 'fins'))).toBeGreaterThan(0.5);
    expect(net(4, fresh())).toBeGreaterThan(0.5);
    expect(net(3, { ...fresh(), speed: 3 })).toBeLessThan(0);
  });
});

describe('leaping out of the water', () => {
  it('needs a run-up, so drifting at the surface never throws you out', () => {
    expect([leapSpeed(0.5, 1), leapSpeed(RUN_UP - 0.1, 5)]).toEqual([0, 0]);
  });
  it('goes a little way when swimming, much higher with a dash, and higher as you grow', () => {
    const swim = heightOf(leapSpeed(swimSpeed(fresh()), 1));
    const dash = heightOf(leapSpeed(14, 1));
    expect(swim).toBeGreaterThan(1.5);
    expect(dash).toBeGreaterThan(swim * 2);
    expect(heightOf(leapSpeed(14, 5))).toBeGreaterThan(dash);
  });
  it('goes about a quarter higher with each High leap, and highest from a spring', () => {
    const height = (high: number): number => heightOf(leapSpeed(14, 3, high));
    expect(height(1) / height(0)).toBeCloseTo(1.25, 1);
    expect(height(2)).toBeGreaterThan(height(1));
    expect(heightOf(SPRING_LEAP)).toBeGreaterThan(heightOf(leapSpeed(99, 5)));
  });
  it('makes even a slow leap a real one', () => expect(heightOf(leapSpeed(RUN_UP, 1))).toBeGreaterThan(1.5));
  it('leaps when you hold up, not when you swim along', () => {
    expect([wantsUp(0, 6), wantsUp(4, 4), wantsUp(6, 0.6), wantsUp(0, 1), wantsUp(0, -6)]).toEqual([true, true, false, false, false]);
  });
  it('turns a dash at the surface into a leap, unless you aim down', () => {
    expect([dashLeaps(0, 6, 0), dashLeaps(2, 5, 3), dashLeaps(0, 3, -5), dashLeaps(2, 6, 0), dashLeaps(5, 0, 6)]).toEqual([true, true, false, false, false]);
  });
  it('has a ceiling', () => expect(heightOf(leapSpeed(99, 5))).toBeLessThan(8));
});

describe('progress', () => {
  const ids = ['a', 'b', 'c'];
  it('opens levels one after another', () => {
    expect(ids.map((id) => isOpen(EMPTY, ids, id))).toEqual([true, false, false]);
    const one = finish(EMPTY, 'a', []);
    expect(ids.map((id) => isOpen(one, ids, id))).toEqual([true, true, false]);
    expect([nextLevel(EMPTY, ids), nextLevel(one, ids)]).toEqual(['a', 'b']);
    expect(isOpen(one, ids, 'nope')).toBe(false);
  });
  it('keeps every pearl ever found, and never changes the old save', () => {
    const one = finish(EMPTY, 'a', [2]);
    expect(pearlsOf(finish(one, 'a', [0]), 'a')).toEqual([0, 2]);
    expect(pearlsOf(one, 'a')).toEqual([2]);
    expect(isDone(EMPTY, 'a')).toBe(false);
  });
  it('drops broken or hostile storage', () => {
    for (const raw of [null, '', '{', 'null', '3', '{"levels":null}', '{"levels":{"a":null}}']) expect(parseSave(raw)).toEqual(EMPTY);
    expect(parseSave('{"levels":{"a":{"pearls":[1,1,"x",-2,99,0]}}}').levels).toEqual({ a: { pearls: [0, 1] } });
    expect(isDone(EMPTY, 'constructor')).toBe(false);
  });
  it('survives a browser that refuses storage', () => {
    const broken = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
    expect(loadSave(broken)).toEqual(EMPTY);
    expect(() => storeSave(broken, EMPTY)).not.toThrow();
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    storeSave(store, finish(EMPTY, 'a', [1]));
    expect(pearlsOf(loadSave(store), 'a')).toEqual([1]);
  });
});

describe('lightning', () => {
  const strikes = (every: number | undefined, pester: boolean): number[] => {
    const l = makeLightning(every);
    const at: number[] = [];
    let last = 0;
    for (let i = 0; i < 60 * 120; i++) {
      if (pester) l.strike();
      const now = l.step(1 / 60);
      if (now > last) at.push(i / 60);
      last = now;
    }
    return at;
  };
  it('strikes by itself, and never flickers however often you leap', () => {
    for (const pester of [false, true]) {
      const at = strikes(8, pester);
      expect(at.length).toBeGreaterThan(8);
      for (let i = 1; i < at.length; i++) expect(at[i]! - at[i - 1]!).toBeGreaterThan(REST - 0.05);
    }
  });
  it('never strikes in a calm sky, or for players who asked for less motion', () => {
    expect(strikes(undefined, true)).toEqual([]);
  });
});

describe('sound', () => {
  it('is on unless the player turned it off', () => {
    expect([null, undefined, 'on', '{broken', 'off'].map(soundIsOn)).toEqual([true, true, true, true, false]);
  });
  it('has a file for every effect and an effect for every file', () => {
    const files = Object.keys(import.meta.glob('../src/audio/sfx/*.mp3')).map((f) => f.split('/').pop()!.replace('.mp3', ''));
    expect(files.sort()).toEqual(Object.keys(RECIPES).sort());
  });
  it('uses all three bites, and a bigger mouth sounds deeper', () => {
    expect([0, 0.5, 0.999, 1].map(biteFor)).toEqual(['bite1', 'bite2', 'bite3', 'bite3']);
    expect(bitePitch(0.42)).toBeGreaterThan(bitePitch(1.28));
  });
  it('thunders once for each strike of lightning', () => {
    let heard = 0;
    const l = makeLightning(5, () => heard++);
    l.strike();
    expect(heard).toBe(0);
    l.step(REST + 0.1);
    l.strike();
    l.strike();
    expect(heard).toBe(1);
  });
});
