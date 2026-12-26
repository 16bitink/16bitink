import { describe, expect, it } from 'vitest';
import { CHAPTER_2 } from '../content/chapter2';
import { CHAPTER_3 } from '../content/chapter3';
import { drills, snoutAt } from '../src/logic/bore';
import { distanceField, trueDistance } from '../src/levels/distance';
import { floorBelow, makeField } from '../src/levels/field';
import { makeRoutes } from '../src/levels/route';
import { fresh } from '../src/logic/evolve';

const LEVELS = [...CHAPTER_2, ...CHAPTER_3].filter((l) => l.goal.kind === 'escape');
const box = { left: -20, right: 20, bottom: -12, top: 12 };
const wall = (x: number): number => Math.abs(x) - 3;
const ball = (cx: number, cy: number, r: number) => (x: number, y: number): number => r - Math.hypot(x - cx, y - cy);

describe('carving a hole', () => {
  it('leaves the same distances as rock that always had the hole', () => {
    const rock = distanceField((x) => wall(x), box);
    const holes = Array.from({ length: 17 }, (_, i) => ball(-4 + i * 0.5, 1 + Math.sin(i) * 0.3, 2));
    holes.forEach((h, i) => rock.carve(h, -4 + i * 0.5, 1 + Math.sin(i) * 0.3, 2));
    const once = trueDistance((x, y) => Math.max(wall(x), ...holes.map((h) => h(x, y))), box);
    let worst = 0;
    // Near the hole. Far off it may only say too little room, never too much.
    for (let x = -6; x <= 6; x += 0.31) for (let y = -4; y <= 6; y += 0.31) worst = Math.max(worst, Math.abs(rock.at(x, y) - once(x, y)));
    expect(worst).toBeLessThan(0.12);
    for (let x = -19; x <= 19; x += 0.7) for (let y = -11; y <= 11; y += 0.7) expect(rock.at(x, y)).toBeLessThan(once(x, y) + 0.12);
  });
  it('opens the way right through', () => {
    const rock = distanceField((x) => wall(x), box);
    expect(rock.at(0, 0)).toBeLessThan(-2);
    for (let x = -4; x <= 4; x += 0.5) rock.carve(ball(x, 0, 2), x, 0, 2);
    for (let x = -5; x <= 5; x += 0.2) expect(rock.at(x, 0)).toBeGreaterThan(1.5);
    expect(rock.at(0, 5)).toBeLessThan(-2);
  });
  it('leaves no chips hanging between two holes', () => {
    const rock = distanceField((x) => wall(x), box);
    for (const y of [-1.75, 1.75]) for (let x = -4; x <= 4; x += 0.5) rock.carve(ball(x, y, 1.9), x, y, 1.9);
    for (const s of [-1, 1]) for (let x = -4; x <= 4; x += 0.5) rock.carve(ball(x, s * 0.4, 0.45), x, s * 0.4, 0.45);
    for (let x = -3; x <= 3; x += 0.1) expect(rock.at(x, 0)).toBeGreaterThan(0);
  });
});

describe('the body of a digger', () => {
  it('digs head-on only when rock is ahead, not under it', () => {
    const [x, y] = snoutAt({ x: 0, y: 0 }, -1, 0, 2.7);
    expect(y).toBeCloseTo(0);
    const front = drills({ x: 0, y: 0 }, -1, 0, 2.7)[0]!;
    expect(x).toBeLessThan(front.x - front.r);
  });
  it('has a place to dig from nose to tail, the way it points', () => {
    const [r, l] = [drills({ x: 5, y: 1 }, 1, 0, 2.7), drills({ x: 5, y: 1 }, -1, 0, 2.7)];
    expect(Math.max(...r.map((d) => d.x)) - 5).toBeCloseTo(5 - Math.min(...l.map((d) => d.x)));
    expect(r[0]!.x).toBeGreaterThan(8);
    for (const d of r) expect(d.r).toBeGreaterThan(1);
  });
});

describe('levels with a digger', () => {
  for (const level of LEVELS) it(`${level.number}: every wall can be dug through, but never the edge of the world`, () => {
    const f = makeField(level);
    for (const w of level.walls ?? []) {
      const wide = 4 + (w.wide ?? 0);
      for (let x = w.x - wide; x <= w.x + wide; x += 0.5) f.dig(x, 0, 2);
      for (let x = w.x - wide; x <= w.x + wide; x += 0.25) expect(f.solid(x, 0)).toBeGreaterThan(1.2);
    }
    const { left, right, bottom } = level.world;
    f.dig(left + 1, 0, 4);
    f.dig(right - 1, 0, 4);
    f.dig(60, bottom, 4);
    expect(f.solid(left + 0.5, 0)).toBeLessThan(0);
    expect(f.solid(right - 0.5, 0)).toBeLessThan(0);
    expect(f.solid(60, bottom + 0.5)).toBeLessThan(0);
  });
  it('leaves the floor under a bubble spring', () => {
    for (const level of LEVELS) for (const s of level.springs ?? []) {
      const f = makeField(level);
      const foot = floorBelow(f, s.x, s.y + 4);
      for (let x = s.x - 6; x <= s.x + 6; x += 0.5) f.dig(x, foot - 0.5, 1.8);
      expect(floorBelow(f, s.x, s.y + 4)).toBeCloseTo(foot, 0);
    }
  });
  it('lets the arrow lead through a hole', () => {
    const level = LEVELS[0]!;
    const f = makeField(level);
    const x = level.walls![0]!.x;
    const way = () => makeRoutes(level, f).to([[x + 8, 0]], 1, fresh(), [])([x - 8, 0])!;
    const before = way().left;
    for (let at = x - 5; at <= x + 5; at += 0.5) f.dig(at, 0, 2);
    expect(way().left).toBeLessThan(before - 5);
    expect(way().over).toBeUndefined();
  });
  it('says whether there was anything to dig', () => {
    const f = makeField(LEVELS[0]!);
    const x = LEVELS[0]!.walls![0]!.x;
    expect(f.dig(x, 0, 2)).toBe(true);
    expect(f.dig(x, 0, 2)).toBe(false);
  });
});
