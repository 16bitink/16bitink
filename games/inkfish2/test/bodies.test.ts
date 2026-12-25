import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const nothing = () => undefined;
  Object.assign(globalThis, { window: { matchMedia: () => ({ matches: false }), addEventListener: nothing, location: { search: '' } }, document: { addEventListener: nothing, createElement: () => ({ style: {} }) } });
});
import * as THREE from 'three';
import { LEVELS } from '../src/levels/chapters';
import { follow, laneThrough } from '../src/levels/lane';
import { makeField } from '../src/levels/field';
import { apart, bodyOf, yields, headReaches, lipsOf, reached } from '../src/logic/bodies';
import { fresh } from '../src/logic/evolve';
import { SIZES } from '../src/logic/growth';
import { shove } from '../src/play/apart';
import { GIRTH } from '../src/play/giant';
import { hunt } from '../src/play/predators';
import type { Predator, World } from '../src/play/world';

describe('fish are solid', () => {
  const fish = (x: number, y: number, dir = 1, tilt = 0, size = 1) => bodyOf({ x, y }, dir, tilt, size);
  it('leaves fish alone that do not touch', () => {
    expect(apart(fish(0, 0), fish(5, 0))).toBeUndefined();
    expect(apart(fish(0, 0), fish(0, 1.05))).toBeUndefined();
  });
  it('parts two fish wherever they overlap', () => {
    for (let i = 0; i < 400; i++) {
      const r = (k: number): number => Math.sin(i * k * 12.9898) * 2;
      const b = fish(r(1), r(2), i % 2 ? 1 : -1, r(3) * 0.4, 0.4 + (i % 5) * 0.3);
      let a = fish(r(4) * 0.5, r(5) * 0.5, i % 3 ? 1 : -1, r(6) * 0.4, 0.4 + (i % 4) * 0.4);
      for (let n = 0; n < 12; n++) {
        const out = apart(a, b);
        if (!out) break;
        a = { ...a, x: a.x + out.x * 1.001, y: a.y + out.y * 1.001 };
      }
      const rest = apart(a, b);
      expect(Math.hypot(rest?.x ?? 0, rest?.y ?? 0), `pair ${i}`).toBeLessThan(0.02);
    }
  });
  it('makes the small one give way', () => {
    expect(yields(0.4, 1.2)).toBeGreaterThan(0.85);
    expect(yields(1, 1)).toBe(0.5);
  });
});

/** Just enough of a world for a hunter. */
function waters(level: (typeof LEVELS)[number], step: number) {
  const field = makeField(level);
  const you = { root: new THREE.Object3D(), inner: new THREE.Object3D(), dir: 1, shown: SIZES[step - 1]!, size: SIZES[step - 1]!, v: new THREE.Vector2(), gape: { value: 0 } };
  const w = { level, place: { field, burst: () => undefined }, say: () => undefined, changed: () => undefined, doors: level.crystals.map((c) => ({ ...c, broken: false })), hearts: 99, you, own: fresh(), ice: [], steering: true, safe: 0, air: 0 } as unknown as World;
  const hunters = level.predators.map((d, i): Predator => {
    const root = new THREE.Object3D();
    root.position.set(d.x, d.y, 0);
    return { root, inner: new THREE.Object3D(), v: new THREE.Vector2(), size: d.size, shown: d.size, dir: i % 2 ? 1 : -1, speed: 1.1, bob: i * 2, gape: { value: 0 }, shut: 0, stun: 0, want: 0, away: 0, frozen: 0, caught: null, marked: false, eaten: false, home: { x: d.x, y: d.y } } as unknown as Predator;
  });
  return { w, field, you, hunters };
}
describe('bites', () => {
  const small = (x: number, y: number) => bodyOf({ x, y }, 1, 0, 0.42);
  const lips = lipsOf({ x: 0, y: 0 }, 1, 0, 1);
  it('of a hunter need its lips on the skin', () => {
    expect(reached(lips, small(lips.x + 0.8, lips.y), 1)).toBe(true);
    expect(reached(lips, small(lips.x + 1.2, lips.y), 1)).toBe(false);
    expect(reached(lips, small(lips.x, lips.y + 0.5), 1)).toBe(false);
  });
  it('of a player count for the whole head, either way round, but not for the tail or open water', () => {
    for (const dir of [1, -1]) {
      const at = (x: number, y: number) => headReaches({ x: 0, y: 0 }, dir, 0, 1.28, small(x * dir, y));
      expect(at(2.6, 0)).toBe(true);
      // On top of the head, with a wall in front.
      expect(at(1.6, 0.9)).toBe(true);
      expect(at(3.7, 0)).toBe(false);
      expect(at(1.6, 1.3)).toBe(false);
      expect(at(-1.6, 0.5)).toBe(false);
    }
  });
});

describe('pushed by something heavy', () => {
  const at = (y: number, rock: (y: number) => number) => {
    const you = { root: new THREE.Object3D(), size: 1, v: new THREE.Vector2(0, -5) };
    you.root.position.set(0, y, 0);
    const w = { you, level: { surface: 50 }, place: { field: { solid: (_x: number, h: number) => rock(h) } } } as unknown as World;
    return { you, w };
  };
  it('moves you out of the way in open water', () => {
    const { you, w } = at(0, () => 9);
    shove(w, { x: 0, y: 0.4 });
    expect(you.root.position.y).toBeCloseTo(0.4);
    expect(you.v.y).toBe(0);
  });
  it('cannot hold you against the rock', () => {
    const { you, w } = at(0, (h) => 0.7 - h);
    shove(w, { x: 0, y: 0.4 });
    expect(you.root.position.y).toBe(0);
    expect(you.v.y).toBe(-5);
  });
});

describe('hunters and rock', () => {
  it.each(LEVELS.filter((l) => l.predators.length).map((l) => [l.number, l] as const))('level %i: no hunter goes into the rock, whoever it is after', (_n, level) => {
    const { w, field, you, hunters } = waters(level, 1);
    for (const f of hunters) {
      const q = f.root.position;
      let worst = 9;
      let crystal = 9;
      let far = 0;
      let t = 0;
      for (let i = 0; i < 60 * 60; i++) {
        t += 1 / 60;
        // The bait swims around its home, in and out of corners, and keeps just out of its mouth.
        const p = you.root.position.set(f.home.x + Math.cos(t * 0.5) * 7, f.home.y + Math.sin(t * 0.83) * 5, 0);
        if (Math.hypot(p.x - q.x - f.dir * 1.8 * f.size, p.y - q.y) < 1.2) p.x += f.dir * 1.5;
        hunt(w, f, 1 / 60, t, () => undefined);
        f.inner.rotation.z += (Math.atan2(f.v.y, Math.abs(f.v.x) + 1.4) * 0.75 - f.inner.rotation.z) * (7 / 60);
        const a = f.inner.rotation.z;
        for (const at of [1.6, 0.8, 0, -0.8, -1.4]) {
          const [x, y] = [q.x + f.dir * Math.cos(a) * at * f.size, q.y + Math.sin(a) * at * f.size];
          worst = Math.min(worst, field.solid(x, y));
          for (const c of w.doors) crystal = Math.min(crystal, Math.hypot(x - c.x, y - c.y) - c.r);
        }
        far = Math.max(far, Math.abs(q.x - f.home.x));
      }
      const who = `hunter at ${f.home.x}, ${f.home.y}`;
      expect.soft(worst, `${who}: rock`).toBeGreaterThan(0);
      expect.soft(crystal, `${who}: crystal`).toBeGreaterThan(-0.05);
      expect.soft(far, `${who}: swims`).toBeGreaterThan(1.5);
    }
  });
});

describe('the giant in the canyon', () => {
  const level = LEVELS.find((l) => l.number === 9)!;
  const field = makeField(level);
  const exit = level.crystals.find((c) => c.exit)!;
  const lane = laneThrough(field.solid, { ...level.world }, level.start, [exit.x - 5, exit.y], GIRTH);
  it('has open water all the way to the last crystal', () => {
    expect(lane.length).toBeGreaterThan(100);
    for (const [x, y] of lane.slice(1)) expect(field.solid(x, y)).toBeGreaterThanOrEqual(GIRTH);
  });
  it('comes after you from anywhere on its way, and turns round for you', () => {
    const way = follow(lane);
    const go = (from: number, to: number): number => {
      const q = { x: lane[from]![0], y: lane[from]![1] };
      const p = { x: lane[to]![0], y: lane[to]![1] + 1 };
      let steps = 0;
      for (; steps < 60 * 90 && Math.hypot(q.x - p.x, q.y - p.y) > 3; steps++) {
        const [x, y] = way.next(q, p);
        const d = Math.hypot(x - q.x, y - q.y) || 1;
        q.x += ((x - q.x) / d) * (6 / 60);
        q.y += ((y - q.y) / d) * (6 / 60);
        expect(field.solid(q.x, q.y)).toBeGreaterThan(0.8);
      }
      return steps / 60;
    };
    expect(go(2, lane.length - 2)).toBeLessThan(60);
    expect(go(lane.length - 2, 40)).toBeLessThan(60);
  });
  it('knows when there is no way', () => {
    expect(laneThrough(() => 1, { left: 0, right: 10, bottom: 0, top: 10 }, [1, 1], [9, 9], 2)).toEqual([]);
  });
});
