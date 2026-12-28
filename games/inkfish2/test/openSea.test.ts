import { describe, expect, it } from 'vitest';
import { readRock } from '../src/levels/distance';
import { makeField } from '../src/levels/field';
import type { Point } from '../src/levels/types';
import { ABILITIES, CHOICES, dealAtSea, fresh, take, type FishId } from '../src/logic/evolve';
import { bodyRadius, fedTo, sizeOf as levelSize } from '../src/logic/growth';
import { crop, PIECE, pieceAt, pieceBox, pieceCount, shapePiece } from '../src/sea/piece';
import { areaAt, AREAS, BORDERS, CRABS, HOMES, HUNTERS, MIX, OPEN_SEA, REGIONS, SEA_SIZES, shareOf, STINGERS, STORIES } from '../src/sea/openSea';
import { put } from '../src/sea/wide';
import { fieldOver, floorBelow } from '../src/levels/field';
import { pickDen } from '../src/logic/oldEel';
import { glide, pickTail, pullAt, ROOM, STREAM, TAIL_NEAREST } from '../src/logic/seaFights';
import { PAGES } from '../src/sea/book';
import { linesFor, LAST_WORDS, nextLine, nextSpot, stepOf, strength, swell, TELLERS } from '../src/sea/tale';
import { carries, HEART_MARKS, heartLine, heartSpot, heartStep, mayOpen, passes, WAVE, WAY, WOKE } from '../src/sea/warmTale';
import { PETALS, SOURCE, VEINS } from '../src/sea/warmDeep';
import { FLEES, fleesTo, hallNow, HALLS, insideOf, PEARL, UNWOUND, wind, woundUp } from '../src/sea/warmHalls';
import { clipOf, spokenBy, timeOf } from '../src/sea/voices';
import { limitFor, limitGoal, limitNews, limitOpens, LIMITS } from '../src/sea/limits';
import { apart, bodyBetween, bodyOf } from '../src/logic/bodies';
import { LAIRS, type BossId } from '../src/sea/lairs';
import { gateMiddle, GATES, isAwake, RARE, RUNES, runesOf, SIGHTS, waysFrom } from '../src/sea/sights';
import { cellOf, loadSea, mergeSea, NEW_FISH, readSea, renewSea, SEA_KEY, spotOf, storeSea } from '../src/sea/seaSave';

import { EMPTY, finish, mergeSaves, readSave } from '../src/logic/save';

const { world, crystals, pearls } = OPEN_SEA;
const SIZES = SEA_SIZES;
const FULL = SIZES.length;
const sizeOf = (step: number): number => levelSize(step, SEA_SIZES);
const secrets = OPEN_SEA.secrets!;
const ALL = secrets.map((_, i) => i);
const shapes = Array.from({ length: pieceCount(world) }, (_, i) => shapePiece(OPEN_SEA, i, ALL));
const rocks = shapes.map((s) => readRock(s.grid));
const solid = (x: number, y: number): number => rocks[pieceAt(world, x)]!(x, y);

const STORY_OVER = 10;
/** Where a fish of this size gets to from the start, swimming only. `body` is the size that has to fit through. */
function flood(step: number, body = step): (p: Point, near?: number) => boolean {
  const H = 0.5;
  const [w, h] = [Math.round((world.right - world.left) / H) + 1, Math.round((OPEN_SEA.surface - world.bottom) / H) + 1];
  const r = bodyRadius(sizeOf(body));
  // The petals open with the story, and by then you are as big as the city lets you be.
  const shut = crystals.filter((c) => (c.petals ? step < STORY_OVER : c.need > step));
  const seen = new Uint8Array(w * h);
  const free = (i: number, j: number): boolean => {
    const [x, y] = [world.left + i * H, world.bottom + j * H];
    return solid(x, y) >= r && !shut.some((c) => Math.hypot(c.x - x, c.y - y) < c.r + r);
  };
  const at = ([x, y]: Point): readonly [number, number] => [Math.round((x - world.left) / H), Math.round((y - world.bottom) / H)];
  const [si, sj] = at(OPEN_SEA.start);
  const queue = [sj * w + si];
  seen[queue[0]!] = 1;
  for (let q = 0; q < queue.length; q++) {
    const [i, j] = [queue[q]! % w, Math.floor(queue[q]! / w)];
    for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]] as const) {
      if (a < 0 || b < 0 || a >= w || b >= h || seen[b * w + a] || !free(a, b)) continue;
      seen[b * w + a] = 1;
      queue.push(b * w + a);
    }
  }
  return (p, near = 1.6) => {
    const [i, j] = at(p);
    const n = Math.ceil(near / H);
    for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (Math.hypot(a, b) * H <= near && i + a >= 0 && i + a < w && j + b >= 0 && j + b < h && seen[(j + b) * w + i + a]) return true;
    return false;
  };
}
/** The size at which you first get into each region. */
const OPENS = [1, 4, 6, 8, STORY_OVER] as const;
const reach = SIZES.map((_, i) => flood(i + 1));
const stories = STORIES.flatMap((s) => ('at' in s.goal && Array.isArray(s.goal.at) ? (s.goal.at as Point[]) : []).concat([s.start]));

describe('the pieces of the open sea', () => {
  it('meet without a step: both sides of a seam measure the same rock', () => {
    const wrong: string[] = [];
    for (let i = 1; i < rocks.length; i++) {
      const x = world.left + i * PIECE;
      for (let y = world.bottom + 1; y < OPEN_SEA.sky!; y += 0.3) {
        const [a, b] = [rocks[i - 1]!(x, y), rocks[i]!(x, y)];
        // Far from any wall the number may differ, for nothing asks there.
        if (Math.min(Math.abs(a), Math.abs(b)) < 5 && Math.abs(a - b) > 0.06) wrong.push(`${x},${y.toFixed(1)}: ${a.toFixed(2)} ${b.toFixed(2)}`);
      }
    }
    expect(wrong, wrong.slice(0, 6).join(' | ')).toEqual([]);
  });

  it('are the same rock as the sea made whole', () => {
    // Two pieces of it, made as one ordinary level.
    const [a, b] = [pieceBox(OPEN_SEA, 4), pieceBox(OPEN_SEA, 5)];
    const whole = makeField({ ...crop(OPEN_SEA, a.left - 20, b.right + 20), world: { ...world, left: a.left - 20, right: b.right + 20 } }, true);
    let most = 0;
    for (let x = a.left; x < b.right; x += 0.9) for (let y = world.bottom + 1; y < 9; y += 0.7) {
      const real = whole.solid(x, y);
      if (Math.abs(real) < 5) most = Math.max(most, Math.abs(real - solid(x, y)));
    }
    expect(most).toBeLessThan(0.15);
  });

  it('keep a secret shut until it is dug out', () => {
    secrets.forEach((s, i) => {
      const [x, y] = s.caves![0]!.path[1]!;
      const closed = readRock(shapePiece(OPEN_SEA, pieceAt(world, x), []).grid);
      expect(closed(x, y), `secret ${i} at ${x},${y}`).toBeLessThan(0);
      expect(solid(x, y)).toBeGreaterThan(1);
    });
  });
});

describe('the open sea', () => {
  it('has everything in open water', () => {
    const spots = [...HOMES, ...pearls, ...stories, ...HUNTERS.flat().map((h): Point => [h.x, h.y]), ...LAIRS.map((l) => l.wake), ...STINGERS.flat()];
    const wrong = spots.filter((p) => solid(...p) < 0.6);
    expect(wrong, JSON.stringify(wrong)).toEqual([]);
    for (const h of HUNTERS.flat()) expect(solid(h.x, h.y), `hunter at ${h.x},${h.y}`).toBeGreaterThan(bodyRadius(h.size));
    for (const c of CRABS.flat()) expect(c.x).toBeLessThan(world.right);
  });

  it('lets a full-grown fish reach everything', () => {
    const can = reach[FULL - 1]!;
    const wrong = [...HOMES, ...pearls, ...stories, ...HUNTERS.flat().map((h): Point => [h.x, h.y]), ...LAIRS.map((l) => l.wake)].filter((p) => !can(p, 2.4));
    expect(wrong, JSON.stringify(wrong)).toEqual([]);
  });

  it('gives every size something new, and opens a region at sizes 4, 6 and 8', () => {
    REGIONS.forEach(({ pass, to }, i) => {
      if (!pass) return;
      expect(crystals[pass!.door]).toMatchObject({ x: to, need: pass!.need });
      expect(pass!.need).toBe(OPENS[i + 1]);
      const beyond = HOMES.find(([x]) => x > to)!;
      expect(reach.map((can) => can(beyond)), REGIONS[i + 1]!.name).toEqual(SIZES.map((_, k) => k + 1 >= pass!.need));
    });
    // Every crystal shuts a way that has water behind it.
    for (const c of crystals.filter((q) => !q.petals)) {
      const [before, after] = [reach[c.need - 2]!, reach[c.need - 1]!];
      expect(before([c.x, c.y], 0.5), `through ${c.x},${c.y} too soon`).toBe(false);
      expect(after([c.x, c.y], 1.2), `through ${c.x},${c.y} at size ${c.need}`).toBe(true);
    }
  });

  it('shuts each tunnel from wall to wall, with room to spare, even for the smallest fish', () => {
    const r = bodyRadius(sizeOf(1));
    const TURN = 180;
    // Walking round the crystal, there is water in exactly two places: before it and behind it.
    const ways = (c: { x: number; y: number }, far: number): number => {
      const ring = Array.from({ length: TURN }, (_, k) => solid(c.x + Math.cos((k * 2 * Math.PI) / TURN) * far, c.y + Math.sin((k * 2 * Math.PI) / TURN) * far) >= r);
      return ring.filter((open, k) => open && !ring[(k + TURN - 1) % TURN]).length;
    };
    for (const c of crystals) for (const less of [0, 0.25, 0.5]) expect(ways(c, c.r - less + r), `round ${c.x},${c.y} with ${less} less`).toBe(2);
  });

  it('keeps the deep water behind the crystals for those who can break them', () => {
    // Pearls and hunters in the deep, and the size that opens the way.
    const deep: readonly (readonly [Point, number])[] = [[[22, -32], 3], [[118, -52], 4], [[203, -48], 4], [[160, -39.5], 4], [[404, -35.5], 5], [[475, -50], 5], [[628, -30], 6], [[873, -45.5], 7], [[972, -45.5], 7], [[1240, -54.2], 9], [[1338, -54.2], 9]];
    for (let step = 1; step < STORY_OVER; step++) {
      const can = flood(step, 1);
      for (const [p, need] of deep) if (step < need) expect(can(put(p), 1), `${p} at size ${step}`).toBe(false);
    }
  });

  it('has a meal for every size: hunters it has outgrown, in the regions it can enter', () => {
    for (let step = 4; step <= FULL; step++) {
      const food = HUNTERS.flat().filter((h) => h.size <= sizeOf(step) && h.size > sizeOf(step - 1) && reach[step - 1]!([h.x, h.y], 2));
      expect(food.length, `size ${step}`).toBeGreaterThan(0);
    }
  });

  it('has small fish of every size, each in its own water, whatever your size', () => {
    for (let step = 1; step <= FULL; step++) {
      const you = sizeOf(step);
      // Somewhere you can get to, all small fish are a meal, and they are not tiny.
      const good = AREAS.filter((a) => a.sizes[1] <= you && a.sizes[1] > you * 0.6);
      expect(good.length, `size ${step}`).toBeGreaterThan(0);
      const { left, right, bottom } = world;
      let found = false;
      for (let x = left + 3; x < right && !found; x += 4) for (let y = bottom + 3; y < 5 && !found; y += 3) found = good.includes(areaAt(x, y)) && solid(x, y) > you && reach[step - 1]!([x, y], 1);
      expect(found, `water for size ${step}`).toBe(true);
    }
    // And there is always water that is still too much for you.
    for (let step = 1; step < FULL; step++) expect(AREAS.some((a) => a.sizes[0] > sizeOf(step)) || HUNTERS.flat().some((h) => h.size > sizeOf(step))).toBe(true);
  });

  it('has a home to wake up at in each region, reached by a small fish', () => {
    REGIONS.forEach((r, i) => expect(HOMES.some(([x, y]) => x >= r.from && x < r.to && reach[OPENS[i]! - 1]!([x, y])), r.name).toBe(true));
  });

  it('has bubble springs with open water all the way up', () => {
    for (const { x, y: foot } of OPEN_SEA.springs!) for (let y = foot + 2; y < OPEN_SEA.surface; y += 0.5) expect(solid(x, y), `spring ${x} at ${y}`).toBeGreaterThan(bodyRadius(sizeOf(5)));
  });

  it('never runs out of cards, whichever region you grow in', () => {
    for (const fish of ['ribbonfin', 'skipper', 'icebreaker', 'gildfin'] as FishId[]) for (let run = 0; run < 300; run++) {
      let own = fresh();
      for (let n = 1; n < OPEN_SEA.full; n++) {
        const hand = dealAtSea(fish, own);
        expect(hand).toHaveLength(CHOICES);
        // The worst case: always the card that empties the pool fastest.
        own = take(own, [...hand].sort((a, b) => ABILITIES[a].max - own[a] - (ABILITIES[b].max - own[b]))[0]!);
      }
    }
  });
});

describe('the giants', () => {
  const field = fieldOver(OPEN_SEA, () => solid);
  const lair = (id: string): (typeof LAIRS)[number] => LAIRS.find((l) => l.id === id)!;
  it('sleep in their own region, with room to turn, and enough to hit them with', () => {
    for (const l of LAIRS) {
      const { from, to } = REGIONS[l.region]!;
      const { left, right, low, high } = l.arena;
      expect(left > from && right < to, l.name).toBe(true);
      expect(right - left, l.name).toBeGreaterThan(28);
      expect(reach[l.need - 1]!(l.wake), `${l.name} at size ${l.need}`).toBe(true);
      if (l.crystals ?? l.drops) expect((l.crystals ?? l.drops)!.length, l.name).toBeGreaterThanOrEqual(l.count);
      // Half of its water, at least, is open enough for a giant to pass.
      let [open, all] = [0, 0];
      for (let x = left; x <= right; x += 2) for (let y = low; y <= high; y += 1.5) { all++; if (solid(x, y) > 1.6) open++; }
      expect(open / all, l.name).toBeGreaterThan(0.5);
      // Nobody wakes up in the middle of a fight, no gate leads into one, and no rune stone lies in one.
      for (const [x, y] of GATES.flatMap((g) => [g.at, ...g.runes])) expect(x > left - 5 && x < right + 5 && y > low - 5 && y < high + 5, `${l.name} at ${x}`).toBe(false);
    }
  });
  it('have their crystals, icicles, blocks and plates in open water', () => {
    for (const l of LAIRS) {
      for (const c of l.crystals ?? []) expect(solid(c.x, c.y), `${l.name} ${c.x},${c.y}`).toBeGreaterThan(1);
      for (const p of l.icicles ?? []) expect(solid(...p), `${l.name} ${p}`).toBeGreaterThan(1);
      for (const d of l.drops ?? []) for (const [x, y] of [[d.x, d.y], d.plate] as Point[]) expect(solid(x, y), `${l.name} ${x},${y}`).toBeGreaterThan(0.3);
    }
  });
  it('lets you get to the tail of the Old Eel at every hole, at any size it can be woken at', () => {
    const { arena, need } = lair('oldeel');
    const dens = field.holes.filter((h) => h.eel.old);
    for (const h of dens) for (const can of reach.slice(need - 1)) expect(can([h.x + h.ux * 3, h.y + h.uy * 3], 2), `hole ${h.x},${h.y}`).toBe(true);
    // Wherever you are, there is another hole for the tail, and most often one for the head as well.
    let [heads, all] = [0, 0];
    for (let x = arena.left; x <= arena.right; x += 2) for (let y = arena.low; y <= arena.high; y += 2) {
      if (solid(x, y) < 1) continue;
      const tail = pickTail(dens, x, y, dens[0])!;
      expect(tail).not.toBe(dens[0]);
      expect(Math.hypot(tail.x - x, tail.y - y)).toBeGreaterThan(TAIL_NEAREST);
      all++;
      if (pickDen(dens.filter((h) => h !== tail), solid, x, y, undefined, ROOM)) heads++;
    }
    expect(heads / all).toBeGreaterThan(0.6);
  });
  it('leaves room over the back of the Hailback for the biggest fish, all along its way', () => {
    const { arena, size = 0 } = lair('hailback');
    for (let x = arena.left; x <= arena.right; x += 1) expect(solid(x, arena.low + 0.9 + size * 0.5 + SIZES[FULL - 1]! * 0.5), `over it at ${x}`).toBeGreaterThan(SIZES[FULL - 1]! * 0.7);
    expect([glide(1, arena.right, arena.left, arena.right), glide(-1, arena.left, arena.left, arena.right), glide(1, (arena.left + arena.right) / 2, arena.left, arena.right)]).toEqual([-1, 1, 1]);
  });
  it('never lets the Warden draw harder than you swim, and not at all behind its head', () => {
    const { count, need } = lair('warden');
    const swims = 6.6 * (1 + (sizeOf(need) - 1.28) * 0.4);
    const most = 4.6 + 0.8 * (count - 1);
    for (let d = 0; d < STREAM + 5; d++) expect(pullAt(d, d, most)).toBeLessThan(swims * 0.7);
    expect(pullAt(5, -5, most)).toBe(0);
    expect(pullAt(STREAM + 1, STREAM + 1, most)).toBe(0);
    expect(pullAt(4, 4, most)).toBeGreaterThan(pullAt(20, 20, most));
  });
  it('hang the icicles over the Hailback, which passes below them', () => {
    const { icicles, arena } = lair('hailback');
    for (const [x] of icicles!) expect(x > arena.left && x < arena.right && solid(x, 3.4) < 0, `shelf over ${x}`).toBe(true);
  });
});

describe('sights, rare fish and gates', () => {
  const field = fieldOver(OPEN_SEA, () => solid);
  it('gives every part of the sea one sight and one rare fish of its own', () => {
    AREAS.forEach((a, i) => {
      expect(SIGHTS.filter((s) => s.area === i), a.name).toHaveLength(1);
      expect(RARE.filter((r) => r.area === i), a.name).toHaveLength(1);
      expect(areaAt(...SIGHTS.find((s) => s.area === i)!.at), a.name).toBe(a);
    });
    expect(new Set(PAGES.map((p) => p.id)).size).toBe(PAGES.length);
    expect(new Set(PAGES.map((p) => p.name)).size).toBe(PAGES.length);
    for (const p of PAGES) expect(p.name, p.id).toMatch(/^[A-Za-z' ]+$/);
  });
  it('stands each sight on flat ground, under enough water, where you can get to', () => {
    for (const { at: [x, y], tall, aspect, key } of SIGHTS) {
      const foot = floorBelow(field, x, y);
      expect(y - foot, key).toBeLessThan(3);
      for (const k of [-0.35, 0.35]) expect(Math.abs(floorBelow(field, x + k * tall * aspect, y + 1.5) - foot), `${key} leans`).toBeLessThan(1);
      expect(solid(x, foot + tall * 0.8), key).toBeGreaterThan(0.4);
      expect(reach[FULL - 1]!([x, foot + tall / 2], 4), key).toBe(true);
    }
  });
  it('stands an ancient gate in every region, with room for the biggest fish in its ring', () => {
    expect(GATES).toHaveLength(REGIONS.length);
    GATES.forEach(({ key, at: [x, y], tall, aspect }, i) => {
      const { from, to } = REGIONS[i]!;
      expect(x > from && x < to, key).toBe(true);
      const foot = floorBelow(field, x, y);
      expect(y - foot, key).toBeLessThan(3);
      for (const k of [-0.4, 0.4]) expect(Math.abs(floorBelow(field, x + k * tall * aspect, y + 1.5) - foot), `${key} leans`).toBeLessThan(1.2);
      expect(foot + tall, `${key} stays under water`).toBeLessThan(OPEN_SEA.surface - 1);
      const middle = gateMiddle(field, i);
      expect(solid(...middle), key).toBeGreaterThan(SIZES[FULL - 1]! * 0.7);
      expect(reach[OPENS[i]! - 1]!(middle), `${key} as soon as its region opens`).toBe(true);
    });
  });
  it('hides three rune stones in the region of each gate, to be had as soon as it opens', () => {
    const busy = [...HOMES, ...pearls, ...stories];
    GATES.forEach(({ key, at, runes }, i) => {
      expect(runes, key).toHaveLength(RUNES);
      for (const r of runes) {
        expect(REGIONS.findIndex((q) => r[0] < q.to), `${key} ${r}`).toBe(i);
        expect(solid(...r), `${key} ${r}`).toBeGreaterThan(1.2);
        expect(reach[OPENS[i]! - 1]!(r, 0.6), `${key} ${r}`).toBe(true);
        expect(reach[FULL - 1]!(r, 1.6), `${key} ${r} full-grown`).toBe(true);
        expect(Math.min(...busy.map(([x, y]) => Math.hypot(x - r[0], y - r[1]))), `${key} ${r} on its own`).toBeGreaterThan(6);
        expect(Math.hypot(r[0] - at[0], r[1] - at[1]), `${key} ${r} is worth a search`).toBeGreaterThan(20);
      }
    });
  });
  it('wakes a gate with its last rune stone and leads only between gates that are awake', () => {
    const reef = [0, 1, 2];
    expect(runesOf(0, new Set([0, 2, 5]))).toBe(2);
    expect(isAwake(0, new Set([0, 2, 5]))).toBe(false);
    expect(waysFrom(0, new Set(reef))).toEqual([]);
    expect(waysFrom(0, new Set([...reef, 3, 4]))).toEqual([]);
    expect(waysFrom(0, new Set([...reef, 3, 4, 5]))).toEqual([1]);
    expect(waysFrom(2, new Set([...reef, 3, 4, 5]))).toEqual([]);
    expect(waysFrom(1, new Set(Array.from({ length: 12 }, (_, k) => k)))).toEqual([0, 2, 3]);
  });
});

describe('the borders', () => {
  it('lets one region run into the next: all shares make one, half and half at the border, and nothing foreign farther in', () => {
    for (let x = 0; x <= world.right; x += 3) expect(REGIONS.reduce((sum, _, i) => sum + shareOf(i, x), 0), `at ${x}`).toBeCloseTo(1, 6);
    BORDERS.forEach((x, i) => {
      expect(shareOf(i, x)).toBeCloseTo(0.5, 6);
      expect(shareOf(i + 1, x - MIX)).toBe(0);
      expect(shareOf(i, x + MIX)).toBe(0);
    });
  });
});

describe('the story', () => {
  const field = fieldOver(OPEN_SEA, () => solid);
  const none = new Set<BossId>();
  it('puts everybody who tells it on flat ground in their region, within reach as soon as it opens', () => {
    TELLERS.forEach((q) => {
      const [x, y] = q.at;
      const { from, to } = REGIONS[q.region]!;
      expect(x > from && x < to, q.name).toBe(true);
      const foot = floorBelow(field, x, y);
      expect(y - foot, q.name).toBeLessThan(3);
      for (const k of [-0.35, 0.35]) expect(Math.abs(floorBelow(field, x + k * q.tall * 1.8, y + 1.5) - foot), `${q.name} leans`).toBeLessThan(0.8);
      const near: Point = [x, foot + q.tall + 1];
      expect(reach[OPENS[q.region]! - 1]!(near, 2), q.name).toBe(true);
      expect(reach[FULL - 1]!(near, 3.5), `${q.name} full-grown`).toBe(true);
    });
  });
  it('hides what they miss where you get to at the size it says, and not before', () => {
    for (const { item } of TELLERS) {
      expect(reach[item.need - 1]!(item.at, 0.8), item.name).toBe(true);
      expect(reach[FULL - 1]!(item.at, 2), `${item.name} full-grown`).toBe(true);
      if (item.need > 1) expect(reach[item.need - 2]!(item.at, 2), `${item.name} too soon`).toBe(false);
      expect(Math.min(...[...HOMES, ...pearls].map(([x, y]) => Math.hypot(x - item.at[0], y - item.at[1]))), item.name).toBeGreaterThan(4);
    }
  });
  it('goes on step by step, and always says what comes next', () => {
    for (const q of TELLERS) {
      const marks = new Set<string>();
      const next = (): string => nextLine(q, marks, none, FULL);
      expect(stepOf(q, marks, none)).toBe('ask');
      expect(next()).toContain(q.name);
      marks.add(`${q.id}-met`);
      expect(stepOf(q, marks, none)).toBe('fetch');
      expect(nextLine(q, marks, none, q.item.need - 1)).toContain(`Grow to size ${q.item.need}`);
      expect(nextSpot(q, marks, none)).toEqual(q.item.at);
      marks.add(`${q.id}-item`);
      expect(stepOf(q, marks, none)).toBe('bring');
      expect(nextSpot(q, marks, none)).toEqual(q.at);
      marks.add(`${q.id}-done`);
      expect(stepOf(q, marks, none)).toBe('giant');
      expect(next()).toContain('Wake');
      const awake = new Set([q.boss]);
      expect(stepOf(q, marks, awake)).toBe('louder');
      marks.add(`${q.id}-louder`);
      expect(stepOf(q, marks, awake)).toBe('over');
    }
  });
  it('works in any order: found before you were asked, or with the giant awake already', () => {
    const q = TELLERS[0]!;
    const found = new Set([`${q.id}-item`]);
    expect(stepOf(q, found, none)).toBe('bring');
    expect(linesFor(q, found, none, FULL)[0]).toBe(q.says.early);
    expect(stepOf(q, new Set(), new Set([q.boss]))).toBe('ask');
  });
  it('keeps lines short and the secret safe', () => {
    for (const q of TELLERS) for (const s of [q.louder, ...Object.values(q.says).flat()]) {
      expect(s.length, s).toBeLessThan(100);
      // Said only once you know.
      if (s === q.says.knows) continue;
      expect(s, s).not.toMatch(/heart|alive|creature|body/i);
    }
  });
  it('gets louder with every giant', () => {
    const all = [0, 1, 2, 3, 4].map(strength);
    expect(all).toEqual([...all].sort((a, b) => a - b));
    expect(all[4]).toBeLessThanOrEqual(1);
    expect(swell(0.12)).toBeCloseTo(1);
    expect(swell(4)).toBeLessThan(0.01);
  });
});

describe('the saved fish', () => {
  it('is put aside when a new one begins', () => {
    const kept = new Map<string, string>([[SEA_KEY, 'the old fish']]);
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } as Storage;
    expect(renewSea(store, 77)).toEqual({ ...NEW_FISH, born: 77 });
    expect(kept.get(`${SEA_KEY}:before`)).toBe('the old fish');
    expect(loadSea(store)).toEqual({ ...NEW_FISH, born: 77 });
  });
  it('is put together from two devices, and a new fish is not turned back into the old one', () => {
    const phone = { ...NEW_FISH, points: 900, step: 4, own: take(fresh(), 'jaws'), pearls: [1, 4], runes: [2], tale: ['shelly-met'] };
    const laptop = { ...NEW_FISH, points: 400, step: 3, pearls: [0, 4], runes: [], tale: ['shelly-met', 'shelly-item'] };
    const both = mergeSea(laptop, phone);
    expect(both).toEqual({ ...phone, pearls: [0, 1, 4], tale: ['shelly-met', 'shelly-item'] });
    expect(mergeSea(phone, laptop)).toEqual(both);
    expect(mergeSea(both, both)).toEqual(both);
    const next = { ...NEW_FISH, born: 5 };
    expect(mergeSea(both, next)).toEqual(next);
    expect(mergeSea(next, both)).toEqual(next);
    expect(mergeSaves({ ...EMPTY, sea: phone }, finish(EMPTY, 'one', [1]))).toEqual({ version: 1, levels: { one: { pearls: [1] } }, sea: phone });
    expect(readSave(JSON.parse(JSON.stringify({ ...EMPTY, sea: both })))).toEqual({ ...EMPTY, sea: both });
  });
  it('comes back as it was', () => {
    const fish = { ...NEW_FISH, points: 900, step: 4, pending: 1, own: take(fresh(), 'jaws'), home: 3, doors: [0, 2], secrets: [1], pearls: [0, 9], stories: ['reef-family'], been: [cellOf([600, -40]), cellOf([8, 0])], met: ['prey-ember', 'sight-shell'], bosses: ['reefback' as const], tale: ['shelly-met', 'shelly-item'], runes: [0, 3, 11], clock: 77 };
    expect(readSea(JSON.stringify(fish))).toEqual({ ...fish, step: OPEN_SEA.points!.filter((p) => p <= 900).length });
  });
  it('keeps its map and is never made smaller when it comes from an older, smaller sea', () => {
    // The sizes and points of versions 2 and 3.
    const sizes = [0.42, 0.56, 0.76, 1, 1.28, 1.65, 2.1, 2.7];
    [0, 80, 300, 750, 1600, 3000, 5200, 8600].forEach((points, i) => {
      const now = readSea(JSON.stringify({ ...NEW_FISH, version: 3, points }));
      expect(sizeOf(now.step), `size ${i + 1}`).toBeGreaterThanOrEqual(sizes[i]!);
      // Every size has one card.
      expect(now.pending).toBe(now.step - (i + 1));
    });
    expect(readSea(JSON.stringify({ ...NEW_FISH, version: 1, points: 1375 })).step).toBe(7);
    // The spots [3, -53.5] and [303, -38.5], and one in the forest, as each version counted them.
    for (const [version, been] of [[1, [0, 107 * 3 + 50, 107 * 3 + 80]], [2, [0, 235 * 3 + 50, 235 * 3 + 80]], [3, [235 * 2, 235 * 5 + 50, 235 * 5 + 80]]] as const) {
      const spots = readSea(JSON.stringify({ ...NEW_FISH, version, been })).been.map(spotOf);
      for (const p of [[3, -53.5], [303, -38.5], [483, -38.5]] as Point[]) expect(Math.min(...spots.map(([x, y]) => Math.hypot(x - put(p)[0], y - put(p)[1]))), `${version}: ${p}`).toBeLessThan(4);
    }
  });
  it('leaves a big fish room to turn in the halls of the city', () => {
    for (const a of AREAS.filter((q) => q.from >= REGIONS[3]!.from)) {
      const heights: number[] = [];
      for (let x = a.from + 4; x < world.right - 4; x += 3) for (let y = world.bottom + 2; y < 4; y += 1) {
        if (areaAt(x, y) !== a || solid(x, y) < a.sizes[1]) continue;
        let [up, down] = [0, 0];
        while (solid(x, y + up) > 0 && up < 30) up += 0.5;
        while (solid(x, y - down) > 0 && down < 30) down += 0.5;
        heights.push(up + down);
      }
      heights.sort((p, q) => p - q);
      expect(heights[Math.floor(heights.length / 2)]! / a.sizes[1], a.name).toBeGreaterThan(6);
    }
  });
  it('remembers where you have been, near enough to draw the map again', () => {
    for (const p of [[0.5, 5], [8, 0], [320, -33], [2900, -100]] as Point[]) {
      const [x, y] = spotOf(cellOf(p));
      expect(Math.hypot(x - p[0], y - p[1])).toBeLessThan(4);
    }
  });
  it('becomes a new fish when the storage holds nonsense', () => {
    for (const raw of [null, '', '{', '[]', 'null', '7', '{"version":5,"points":900}']) expect(readSea(raw)).toEqual(NEW_FISH);
    expect(readSea('{"version":1,"points":"x","pending":-4,"home":99,"doors":[99,"a",1,1],"own":{"speed":50},"stories":["no"],"met":["no",3,"crab","crab"],"bosses":["no"],"stops":[44],"tale":["no",4],"clock":-3}'))
      .toEqual({ ...NEW_FISH, home: HOMES.length - 1, doors: [1], own: { ...fresh(), speed: 3 }, met: ['crab'] });
  });
  it('never writes over the fish of a newer game, and puts aside what it cannot read', () => {
    const kept = new Map<string, string>();
    const store = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    const newer = '{"version":5,"points":900}';
    kept.set(SEA_KEY, newer);
    storeSea(store, loadSea(store));
    expect(kept.get(SEA_KEY)).toBe(newer);
    kept.set(SEA_KEY, '{"version":2,"poi');
    storeSea(store, loadSea(store));
    expect(kept.get(`${SEA_KEY}:unreadable`)).toBe('{"version":2,"poi');
    expect(loadSea(store)).toEqual(NEW_FISH);
  });

  it('has no hunter living where somebody tells the story', () => {
    const near = TELLERS.flatMap((q) => HUNTERS.flat().filter((h) => Math.hypot(h.x - q.at[0], h.y - q.at[1]) < 14 + h.size).map((h) => `${q.name}: ${h.x.toFixed(0)}, ${h.y.toFixed(0)} size ${h.size}`));
    expect(near).toEqual([]);
  });
  it('has no crab walking there either', () => {
    const near = TELLERS.flatMap((q) => CRABS.flat().filter((c) => Math.abs(c.x - q.at[0]) < 16 && Math.abs(c.y - q.at[1]) < 8).map((c) => `${q.name} ${q.at.map(Math.round)}: ${c.x.toFixed(0)}, ${c.y.toFixed(0)}`));
    expect(near).toEqual([]);
  });
});

describe('how big you can get', () => {
  const marks = OPEN_SEA.points!;
  const first = (n: number) => new Set(LAIRS.slice(0, n).map((l) => l.id));
  it('stops where that size begins, with nothing stored up', () => {
    for (const most of LIMITS.slice(0, -1)) {
      const limit = marks[most - 1]!;
      expect(fedTo(limit - 5, 1000, limit)).toBe(limit);
      expect(fedTo(limit, 1000, limit)).toBe(limit);
    }
  });
  it('takes nothing from a big fish', () => expect(fedTo(9000, 50, marks[4])).toBe(9000));
  it('changes with every giant and nothing else', () => {
    LAIRS.forEach((lair, i) => {
      const now = limitFor(first(i));
      expect(now.wake?.id).toBe(lair.id);
      expect(limitGoal(now)).toContain(lair.the);
      expect(lair.need, `${lair.name} can be woken by then`).toBeLessThanOrEqual(now.most);
      const then = limitFor(first(i + 1));
      expect(then.most).toBeGreaterThan(now.most);
      const { pass } = REGIONS[i]!;
      if (pass) expect([now.most < pass.need, then.most >= pass.need], `${lair.name} opens the way`).toEqual([true, true]);
    });
    expect(limitFor(first(LAIRS.length))).toEqual({ most: OPEN_SEA.full });
  });
  it('always leaves a giant you can wake, in any order', () => {
    for (let some = 0; some < 2 ** LAIRS.length - 1; some++) {
      const now = limitFor(new Set(LAIRS.filter((_, i) => some & (2 ** i)).map((l) => l.id)));
      expect(now.wake!.need).toBeLessThanOrEqual(now.most);
    }
  });
  it('lets you fetch what they miss before the giant wakes', () => TELLERS.forEach((q, i) => expect(q.item.need, q.name).toBeLessThanOrEqual(limitFor(first(i)).most)));
  it('keeps the secret', () => {
    for (let n = 0; n <= LAIRS.length; n++) expect(limitNews(limitFor(first(n))) + limitOpens(limitFor(first(n)))).not.toMatch(/heart|creature|alive/i);
  });
  it('makes every sea larger than the one before, with fish too big for you when you arrive', () => {
    REGIONS.slice(1).forEach((r, i) => {
      expect(r.to - r.from, r.name).toBeGreaterThan(REGIONS[i]!.to - REGIONS[i]!.from);
      const you = SEA_SIZES[limitFor(first(i + 1)).most - 1]!;
      const here = AREAS.filter((a) => a.from >= r.from - 1 && a.to <= r.to + 90 && a.from < r.to);
      if (i < 3) expect(here.filter((a) => a.sizes[1] > you).length, `${r.name}, even at the biggest`).toBeGreaterThan(0);
      expect(Math.min(...here.map((a) => a.sizes[0])), `a first meal in ${r.name}`).toBeLessThan(SEA_SIZES[(REGIONS[i]!.pass?.need ?? 9) - 1]!);
    });
  });
});

describe('the end of the story', () => {
  const woken = HALLS.map((h) => `heart-${h.key}`);
  it('goes step by step', () => {
    expect(heartStep(new Set(), false, false)).toBe('before');
    expect(heartStep(new Set(), true, false)).toBe('way');
    expect(heartStep(new Set([WAY]), true, false)).toBe('pearls');
    expect(heartStep(new Set([WAY, ...woken]), true, false)).toBe('last');
    expect(heartStep(new Set([WAY, ...woken]), true, true)).toBe('touch');
    expect(heartStep(new Set(HEART_MARKS), true, true)).toBe('woke');
    expect(heartStep(new Set([WOKE]), false, false)).toBe('woke');
  });
  it('always says and shows what comes next', () => {
    for (const step of ['way', 'pearls', 'last', 'touch'] as const) {
      expect(heartLine(step, new Set([WAY])), step).toBeTruthy();
      expect(heartSpot(step, new Set([WAY]), [0, 0]), step).toBeDefined();
    }
    expect(heartLine('pearls', new Set([WAY, woken[0]!]))).toContain('1 of 4');
  });
  it('leads to the nearest pearl that still sleeps', () => {
    const [a, b] = [HALLS[0]!, HALLS[1]!];
    expect(heartSpot('pearls', new Set(), a.at)).toEqual(a.at);
    expect(heartSpot('pearls', new Set([woken[0]!]), [b.at[0], b.at[1]])).toEqual(b.at);
  });
  it('opens the petals in their turn', () => {
    const last = PETALS.length - 1;
    expect(PETALS.map((_, i) => mayOpen(i, 'before'))[0]).toBe(false);
    expect(mayOpen(0, 'way')).toBe(true);
    expect(mayOpen(1, 'pearls')).toBe(true);
    expect(mayOpen(last, 'pearls')).toBe(false);
    expect(mayOpen(last, 'last')).toBe(true);
  });
  it('sends each wave past every place once', () => {
    const far = Math.hypot(HALLS[0]!.at[0] - SOURCE[0], HALLS[0]!.at[1] - SOURCE[1]) / WAVE;
    expect(passes(HALLS[0]!.at, far - 0.01, far + 0.01)).toBe(true);
    expect(passes(HALLS[0]!.at, far + 0.01, far + 0.03)).toBe(false);
  });
  it('carries you along its ways, and nowhere else', () => {
    for (const { path } of VEINS) for (const p of path) expect(carries(...p)).toBeDefined();
    expect(carries(10, 0)).toBeUndefined();
  });
  it('keeps what somebody had found before the pearls', () => {
    const read = readSea(JSON.stringify({ ...NEW_FISH, tale: ['heart-way', 'heart-horn', 'heart-hand', 'nonsense', 3] }));
    expect(read.tale).toEqual(['heart-way', 'heart-reef', 'heart-ice']);
  });
});

describe('the four halls', () => {
  const r = bodyRadius(SEA_SIZES[SEA_SIZES.length - 1]!);
  it('leave room round the pearl for the biggest fish', () => {
    for (const { at: [x, y], name } of HALLS) for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      expect(solid(x + Math.cos(a) * (PEARL + r + 1), y + Math.sin(a) * (PEARL + r + 1)), `${name} at ${k}`).toBeGreaterThan(r);
    }
  });
  it('keep their things in open water, inside the hall or just before it', () => {
    for (const h of HALLS) for (const s of h.spots) {
      expect(solid(...s), `${h.name} ${s}`).toBeGreaterThan(1.2);
      if (h.job === 'chase') expect(insideOf(h, s), `${h.name} ${s}`).toBeGreaterThan(0.12);
    }
  });
  it('stay yours until you have really left', () => {
    const [h] = HALLS;
    const beside: Point = [h!.at[0] + h!.half[0] * 1.2, h!.at[1]];
    expect(hallNow(undefined, h!.at)).toBe(h);
    expect(hallNow(undefined, beside)).toBeUndefined();
    expect(hallNow(h, beside)).toBe(h);
    for (const q of HALLS) for (const s of q.spots) expect(hallNow(q, s), `${q.name} ${s}`).toBe(q);
  });
  it('do not run into each other', () => {
    for (const a of HALLS) for (const b of HALLS) if (a !== b) expect(insideOf(a, b.at)).toBe(0);
  });
  it('wind up whichever way you swim, and never unwind', () => {
    const swim = (turns: number, way: number, from = UNWOUND): typeof UNWOUND => Array.from({ length: turns * 40 + 1 }, (_, i) => (i / 40) * Math.PI * 2 * way).reduce((w, a) => wind(w, Math.cos(a) * 6, Math.sin(a) * 6), from);
    expect(woundUp(swim(3, 1))).toBeCloseTo(12);
    expect(woundUp(swim(3, -1))).toBeCloseTo(12);
    const half = swim(1, 1);
    expect(woundUp(swim(1, -1, half))).toBeGreaterThanOrEqual(woundUp(half));
    expect(woundUp(wind(wind(UNWOUND, 40, 0), 0, 40))).toBe(0);
  });
  it('send the runaway light away from you, and always to another place', () => {
    const { spots } = HALLS.find((h) => h.job === 'chase')!;
    for (const s of spots) {
      const to = fleesTo(spots, s, s);
      expect(to).not.toEqual(s);
      expect(Math.hypot(to[0] - s[0], to[1] - s[1])).toBeGreaterThan(FLEES);
    }
  });
});

describe('the voices', () => {
  const lines = [...TELLERS.flatMap((q) => Object.values(q.says).flat()), ...LAST_WORDS];
  it('say every line of the story', () => {
    for (const s of lines) expect(clipOf(s), s).toBeDefined();
    const files = Object.keys(import.meta.glob('../src/audio/voice/*.mp3', { query: '?url' })).map((f) => f.split('/').pop()!.slice(0, -4)).sort();
    expect([...new Set(lines.map((s) => clipOf(s)!))].sort()).toEqual(files);
  });
  it('take about as long as the words need', () => {
    for (const s of lines) {
      expect(timeOf(s), s).toBeGreaterThan(s.length * 0.035);
      expect(timeOf(s), s).toBeLessThan(1.6 + s.length * 0.11);
    }
  });
  it('give each line a clip of its own', () => {
    for (const q of TELLERS) expect(new Set(spokenBy(q).map(([, text]) => text)).size).toBe(spokenBy(q).length);
  });
});

describe('those who tell the story', () => {
  it('are solid from one end to the other', () => {
    const b = bodyBetween([2, 1], [6, 3], 0.8);
    for (const [x, y] of [[2, 1], [4, 2], [6, 3]] as const) expect(apart(bodyOf({ x, y: y + 0.6 }, 1, 0, 0.5), b), `${x}`).toBeDefined();
    expect(apart(bodyOf({ x: 4, y: 5 }, 1, 0, 0.5), b)).toBeUndefined();
    expect(apart(bodyOf({ x: 9, y: 4 }, 1, 0, 0.5), b)).toBeUndefined();
  });
});

describe('the save of a sea explored to the last corner', () => {
  // The account takes 64 KB for a whole game (apps/web/src/lib/progress.ts), with the levels in it.
  const MOST = 48 * 1024;
  const STEP = 1.5;
  const wet = new Set<number>();
  for (let x = world.left + 0.5; x < world.right; x += STEP) for (let y = world.bottom + 0.5; y < OPEN_SEA.sky!; y += STEP) if (y > OPEN_SEA.surface || solid(x, y) > 0.3) wet.add(cellOf([x, y]));
  const all: typeof NEW_FISH = {
    ...NEW_FISH, points: 999999, been: [...wet], met: PAGES.map((p) => p.id), secrets: ALL, pearls: pearls.map((_, i) => i), doors: crystals.map((_, i) => i),
    runes: Array.from({ length: GATES.length * RUNES }, (_, i) => i), born: 1e12,
  };
  it('fits into the account', () => {
    const text = JSON.stringify(readSea(JSON.stringify(all)));
    expect(text.length).toBeLessThan(MOST);
  });
});
