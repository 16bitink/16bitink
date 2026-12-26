import { describe, expect, it } from 'vitest';
import { biomeOf } from '../src/engine/biomes';
import { LEVELS } from '../src/levels/chapters';
import { floorBelow, makeField, roofAbove, springAt } from '../src/levels/field';
import { flooded, highestWater } from '../src/levels/flood';
import { makeReach } from '../src/levels/reach';
import { makeRoutes } from '../src/levels/route';
import type { LevelDef, Point } from '../src/levels/types';
import { fresh, POOLS, take, type Owned } from '../src/logic/evolve';
import { FREEZE_TIME } from '../src/logic/cold';
import { bodyRadius, canEat, LOOKS_BIGGER, sizeOf, swimSpeed } from '../src/logic/growth';
import { heightOf, leapSpeed, SPRING_LEAP } from '../src/logic/leap';
import { trackOf } from '../src/logic/crab';
import { ICICLE_LONG } from '../src/logic/icicle';
import { CRUISE, isOpen, raiderSize } from '../src/logic/raider';
import { stings } from '../src/logic/sting';
import { clears } from './wallJump';

/** Everything the player must or may touch. */
function targets(l: LevelDef): Point[] {
  const g = l.goal;
  const goal = g.kind === 'fry' || g.kind === 'lanterns' || g.kind === 'relics' ? g.at : g.kind === 'cave' || g.kind === 'escape' ? [g.at] : [];
  return [...goal, ...l.pearls.filter(([, y]) => y < l.surface), ...l.predators.map((p): Point => [p.x, p.y]), ...(l.gates ?? []).flatMap((d) => d.plates), ...(l.drops ?? []).map((d) => d.plate)];
}
const builds = (l: LevelDef): readonly Owned[] =>
  [fresh(), ...(['jaws', 'fins', 'horn', 'ram', 'speed'] as const).filter((k) => POOLS[biomeOf(l.biome).fish].includes(k)).map((k) => (k === 'speed' ? { ...fresh(), speed: 3 } : take(fresh(), k)))];

/** What every level must keep to. Each chapter has its own test file, so they run side by side. */
export function checkLevels(levels: readonly LevelDef[]): void {
describe.each(levels.map((l) => [l.number, l.name, l] as const))('level %i %s', (_n, _name, atFirst) => {
  // Where the water rises, the whole level is open only in the end.
  const level = flooded(atFirst);
  const reach = makeReach(level);
  /** With every secret open, and as you first see it. */
  const field = makeField(level, true);
  const closed = makeField(level);
  const BUILDS = builds(level);

  it('has no invisible walls: the room it reports is the real distance to rock', () => {
    // From open water, a circle of the reported size touches no rock, and one a little bigger does.
    const { left, right, bottom } = level.world;
    const ring = (x: number, y: number, r: number): boolean => Array.from({ length: 96 }, (_, i) => (i / 96) * Math.PI * 2).some((a) => field.solid(x + Math.cos(a) * r, y + Math.sin(a) * r) < 0);
    const wrong: string[] = [];
    for (let x = left + 3; x < right - 3; x += 0.7) {
      for (let y = bottom + 2; y < Math.min(level.surface, level.world.top); y += 0.7) {
        const room = field.solid(x, y);
        if (room < 0.15 || room > 2.5) continue;
        if (ring(x, y, room - 0.12) || !ring(x, y, room + 0.2)) wrong.push(`${x.toFixed(1)},${y.toFixed(1)}: ${room.toFixed(2)}`);
      }
    }
    expect(wrong.length, wrong.slice(0, 5).join(' | ')).toBeLessThan(4);
  });

  it('starts in open water, with every target in water', () => {
    expect(field.solid(...level.start)).toBeGreaterThan(1);
    expect(level.start[1]).toBeLessThan(atFirst.surface - 1);
    for (const p of targets(level)) expect(field.solid(...p), `target at ${p}`).toBeGreaterThan(0.3);
  });

  it('can be finished at full size with no abilities at all', () => {
    const can = reach.flood(level.start, level.full, fresh());
    for (const p of targets(level)) expect(can(p), `target at ${p}`).toBe(true);
  });

  it('has no narrow necks: a full-grown fish reaches everything with room to spare', () => {
    // With one crystal closed at a time, so a second way round can't hide a neck in the first. Cracks are narrow on purpose.
    for (const closed of [-1, ...level.crystals.keys()]) {
      const one = makeReach({ ...level, cracks: [], crystals: level.crystals.map((c, i) => (i === closed ? { ...c, need: 99 } : c)) });
      const tight = one.flood(level.start, level.full, fresh(), 0.6);
      const roomy = one.flood(level.start, level.full, fresh(), 1.25);
      for (const p of targets(level).filter(tight)) expect(roomy(p), `target at ${p}, crystal ${closed} closed`).toBe(true);
    }
  });

  it('has no pearl in the air that a leap from open water cannot reach', () => {
    for (const [x, y] of level.pearls.filter(([, up]) => up >= level.surface)) {
      expect(level.sky, 'an air pearl needs a sky').toBeGreaterThan(y);
      const spring = springAt(level.springs, x, 0);
      const reachUp = level.surface - 0.5 + heightOf(spring ? SPRING_LEAP : leapSpeed(12, level.full)) + sizeOf(level.full);
      expect(y).toBeLessThan(reachUp);
      for (let d = 0; d < 5; d++) expect(field.solid(x, level.surface - d), `run-up under ${x}`).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
      expect(field.solid(x, y)).toBeGreaterThan(1);
    }
  });

  it('keeps the start roomy enough for a full-grown fish', () => {
    expect(field.solid(...level.start)).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
  });

  it('seals the cave out with a golden crystal, and starts the next level in a cave', () => {
    const leaves = level.goal.kind === 'cave' || level.goal.kind === 'escape';
    const exits = level.crystals.filter((c) => c.exit);
    expect(exits.length).toBe(leaves ? 1 : 0);
    const next = LEVELS[level.number];
    if (next) expect(next.fromCave ?? false, `${next.name} begins in a cave`).toBe(leaves);
    if (level.fromCave) expect(field.uncut(...level.start), 'the start is under rock').toBeLessThan(-1);
    if (!leaves || !('at' in level.goal)) return;
    const way = level.goal.at as Point;
    expect(exits[0]!.need).toBe(level.full);
    expect(reach.flood(level.start, level.full - 1, fresh())(way), 'in without breaking it').toBe(false);
  });

  it('has a coral home that every size reaches', () => {
    if (level.goal.kind !== 'fry') return;
    const [x, y] = level.start;
    const home: Point = [x, floorBelow(field, x, y) + 1.35];
    for (let step = 1; step <= level.full; step++) expect(reach.flood(level.start, step, fresh())(home)).toBe(true);
  });

  it('has tunnels a full-grown fish can turn around in', () => {
    for (const c of level.caves) expect(c.r, `tunnel at ${c.path[0]}`).toBeGreaterThanOrEqual(1.5 * sizeOf(level.full));
  });

  it('has crystals that really shut their tunnel', () => {
    for (const c of level.crystals.filter((d) => d.need < 9)) {
      const off = c.r + 1.4;
      const sideways = field.solid(c.x - off, c.y) > 0.4 && field.solid(c.x + off, c.y) > 0.4;
      const [a, b]: [Point, Point] = sideways ? [[c.x - off, c.y], [c.x + off, c.y]] : [[c.x, c.y - off], [c.x, c.y + off]];
      const near = { left: c.x - 7, right: c.x + 7, bottom: c.y - 7, top: Math.min(level.world.top, c.y + 7) };
      const closeBy = makeReach({ ...level, walls: [], world: near, surface: Math.min(level.surface, c.y + 7) });
      expect(closeBy.flood(a, 1, fresh())(b), `crystal at ${c.x},${c.y} leaks`).toBe(false);
      expect(closeBy.flood(a, c.need, fresh())(b), `crystal at ${c.x},${c.y} never opens`).toBe(true);
    }
  });

  it('never traps a fish that grows, whatever it picked', () => {
    const spots = targets(level);
    // Stone doors stay open, so the way you came is a way back.
    const back = level.gates ? makeReach({ ...level, gates: [] }) : reach;
    for (const own of BUILDS) {
      for (let step = 1; step < level.full; step++) {
        const can = reach.flood(level.start, step, own);
        for (const p of spots.filter(can)) {
          const goes = back.flood(p, step + 1, own);
          // Crystal levels may shut you in only until you are big enough; a way back to the start must exist at full size.
          expect(goes(level.start) || back.flood(p, level.full, own)(level.start), `size ${step} at ${p} with ${JSON.stringify(own)}`).toBe(true);
          expect(goes(level.start), `size ${step + 1} at ${p}`).toBe(true);
        }
      }
    }
  });

  it('has walls that a leap clears from both sides, and no other fish does', () => {
    for (const w of level.walls ?? []) {
      const off = 4 + (w.wide ?? 0);
      const plain = makeReach({ ...level, walls: [] }).flood([w.x - off, level.surface - 2], level.full, fresh());
      expect(plain([w.x + off, level.surface - 2]), `wall at ${w.x} has a way under it`).toBe(false);
      for (const side of [-1, 1]) {
        const good = clears(level, field, w, side, w.need);
        expect(good, `wall at ${w.x} from side ${side} at size ${w.need}`).toBeGreaterThan(0.12);
        if (w.spring) expect(clears(level, field, { ...w, spring: undefined }, side, level.full), `wall at ${w.x} needs no spring`).toBe(0);
        else if (w.need > 1) expect(clears(level, field, w, side, w.need - 1)).toBeLessThan(good);
      }
    }
  });

  it('hides every eel in thick rock, and gives it open water to strike into', () => {
    for (const { x, y, ux, uy, eel } of field.holes) {
      const at = (d: number, side = 0): number => field.solid(x + ux * d - uy * side, y + uy * d + ux * side);
      const [pocket, body, wide, reach] = eel.old ? [5.8, 15.5, 0.6, 6] : [3.7, 9.6, 0.4, eel.reach ?? 5.2];
      for (let d = pocket; d < body; d += 0.3) for (const side of [-wide, 0, wide]) {
        const deep = y - uy * d < level.world.bottom || x - ux * d < level.world.left || x - ux * d > level.world.right || y - uy * d > (level.sky ?? 99);
        if (!deep) expect(at(-d, side), `eel at ${eel.x},${eel.y} shows ${d.toFixed(1)} behind its hole`).toBeLessThan(0);
      }
      for (let d = 0.5; d < reach; d += 0.3) expect(at(d), `eel at ${eel.x},${eel.y} strikes rock ${d.toFixed(1)} out`).toBeGreaterThan(0.2);
      expect(Math.hypot(x - level.start[0], y - level.start[1]), 'an eel right at the start').toBeGreaterThan(9);
    }
  });

  it('keeps a vent within reach everywhere the water freezes', () => {
    const { cold, vents = [] } = level;
    if (cold === undefined) return;
    const heat = vents.map(([x, y]): Point => [x, floorBelow(field, x, y)]);
    const way = makeRoutes(level, field).to(heat.map(([x, y]): Point => [x, y + 1.2]), level.full, fresh(), []);
    // There and back again, with as much time again to look around.
    const far = (FREEZE_TIME * swimSpeed(fresh())) / 4;
    for (const p of targets(level).filter(([, y]) => y < cold)) expect(way(p)?.left, `vent for ${p}`).toBeLessThan(far);
  });

  it('opens new places every time a flower wakes', () => {
    if (!(atFirst.rise || atFirst.ice?.some((s) => s.thaw)) || atFirst.goal.kind !== 'lanterns') return;
    const flowers = atFirst.goal.at;
    expect(highestWater(atFirst)).toBeLessThan(level.world.top);
    for (let woken = 0; woken < flowers.length; woken++) {
      // Rising water: by swimming alone, whatever leaping may open sooner. Melting ice: leaps and all.
      const can = makeReach(flooded(atFirst, woken)).flood(level.start, 1, fresh());
      expect(flowers.map((p) => can(p)), `with ${woken} awake`).toEqual(flowers.map((_, i) => i <= woken));
    }
  });

  it('keeps its ice on the water, with open water or breakable ice at both ends of every hard sheet', () => {
    const sheets = level.ice ?? [];
    for (const [i, s] of sheets.entries()) {
      expect(s.to - s.from).toBeGreaterThan(4);
      if (i) expect(s.from, 'sheets in order, not touching').toBeGreaterThan(sheets[i - 1]!.to);
      if (s.need > level.full) for (const x of [s.from - 1.5, s.to + 1.5]) expect(field.solid(x, level.surface - 1), `water beside the ice at ${x}`).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
    }
  });

  it('hangs every icicle over open water, and enough of them where each marked giant swims', () => {
    for (const [x, y] of level.icicles ?? []) {
      expect(field.solid(x, y), `icicle at ${x},${y}`).toBeGreaterThan(1);
      const fall = roofAbove(field, x, y) - ICICLE_LONG - floorBelow(field, x, y);
      expect(fall, `room below the icicle at ${x},${y}`).toBeGreaterThan(3);
      expect(roofAbove(field, x, y), 'hangs from rock or ice').toBeLessThan(level.surface);
      expect(Math.hypot(x - level.start[0], y - level.start[1]), 'an icicle right at the start').toBeGreaterThan(8);
    }
    for (const m of level.predators.filter((q) => q.marked && q.size > sizeOf(level.full) * (level.icicles ? 0.89 : 1))) {
      const near = (level.icicles ?? []).filter(([x, y]) => Math.abs(x - m.x) < 8.5 && roofAbove(field, x, y) > m.y && floorBelow(field, x, y) < m.y);
      expect(near.length, `icicles over the marked fish at ${m.x},${m.y}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('has no hunter that bites you while it looks smaller', () => {
    for (const q of level.predators) for (let step = 1; step <= level.full; step++) {
      if (!canEat(q.size, sizeOf(step), fresh())) expect(q.size / sizeOf(step), `hunter at ${q.x},${q.y} for size ${step}`).toBeGreaterThanOrEqual(LOOKS_BIGGER[level.biome ?? 'reef'] - 1e-9);
    }
  });

  it('has crabs with room to walk, away from the start, that look bigger than you while they pinch', () => {
    for (const c of level.crabs ?? []) {
      const { from, to } = trackOf((x, y) => floorBelow(field, x, y), field.solid, [c.x, c.y], c.size, (x, y) => level.crystals.some((d) => Math.hypot(x - d.x, y - d.y) < d.r + 0.5));
      expect(field.solid(c.x, c.y), `crab at ${c.x},${c.y} in rock`).toBeGreaterThan(0.3);
      expect(to - from, `walk of the crab at ${c.x},${c.y}`).toBeGreaterThan(4);
      expect(Math.hypot(c.x - level.start[0], c.y - level.start[1]), 'a crab right at the start').toBeGreaterThan(7);
      expect(canEat(c.size, sizeOf(level.full), fresh()), `crab at ${c.x},${c.y} is never a meal`).toBe(true);
      for (let step = 1; step <= level.full; step++) if (!canEat(c.size, sizeOf(step), fresh())) expect(c.size / sizeOf(step), `crab at ${c.x},${c.y} for size ${step}`).toBeGreaterThanOrEqual(LOOKS_BIGGER.reef);
    }
  });

  it('hangs stinging jellyfish in open water with a way round, near a hunter but not in its path', () => {
    for (const [x, y] of level.stingers ?? []) {
      expect(field.solid(x, y), `room at the jellyfish at ${x},${y}`).toBeGreaterThan(2.2);
      expect(Math.hypot(x - level.start[0], y - level.start[1]), 'a jellyfish right at the start').toBeGreaterThan(9);
      expect(level.predators.some((q) => Math.hypot(q.x - x, q.y - y) < 14), `no hunter to lead to ${x},${y}`).toBe(true);
      for (const [a, b] of [...targets(level).slice(0, -level.predators.length || undefined), ...level.crystals.map((c): Point => [c.x, c.y])]) expect(Math.hypot(a - x, b - y), `jellyfish on ${a},${b}`).toBeGreaterThan(4);
      for (const q of level.predators) for (let dx = -8.6; dx <= 8.6; dx += 0.5) for (const up of [-0.9, 0.9]) expect(stings(q.x + dx - x, q.y - y - up, 0.95, bodyRadius(q.size)), `hunter at ${q.x},${q.y} swims into ${x},${y}`).toBe(false);
    }
  });

  it('has hunters of the air with sky to circle in and water to strike, away from the start', () => {
    const { kind } = biomeOf(level.biome).raider;
    const size = raiderSize(level.full);
    const open = (x: number, y: number): boolean => x > level.world.left + 2 && x < level.world.right - 2 && field.solid(x, y) > size * 0.6;
    for (const x of level.raiders ?? []) {
      expect(level.sky, 'a hunter of the air without a sky').toBeDefined();
      expect(open(x, level.surface + CRUISE), `hunter of the air over ${x} in rock`).toBe(true);
      expect(Math.abs(x - level.start[0]), 'a hunter of the air right over the start').toBeGreaterThan(14);
      const spots = Array.from({ length: 29 }, (_, i): Point => [x - 14 + i, level.surface - 0.7]);
      const struck = spots.filter((at) => ([1, -1] as const).some((dir) => isOpen(kind, at, dir, { surface: level.surface, open })));
      expect(struck.length, `water it can strike around ${x}`).toBeGreaterThanOrEqual(6);
    }
    // Ice shelters what swims under it, so one of them needs open water from the first moment.
    const free = (x: number): boolean => !(level.ice ?? []).some((s) => x > s.from && x < s.to);
    if (level.raiders) expect(level.raiders.some((x) => Array.from({ length: 29 }, (_, i) => x - 14 + i).filter((at) => free(at) && field.solid(at, level.surface - 0.7) > size * 0.6).length >= 6), 'open water under a hunter of the air').toBe(true);
  });

  it('hides every secret in solid rock behind a crack you can swim up to', () => {
    const none = makeReach({ ...level, secrets: [] });
    const outside = none.flood(level.start, level.full, fresh());
    for (const [i, s] of (level.secrets ?? []).entries()) {
      const where = `secret ${i} at ${s.x},${s.y}`;
      expect(Math.abs(closed.solid(s.x, s.y)), `${where}: its crack is on the skin of the rock`).toBeLessThan(0.7);
      expect(outside([s.x, s.y]), `${where}: you can reach the crack`).toBe(true);
      const inner = (s.halls ?? []).map(([a, b, c, d]): Point => [(a + c) / 2, (b + d) / 2]);
      expect(inner.length).toBeGreaterThan(0);
      for (const [x, y] of inner) {
        expect(closed.solid(x, y), `${where}: solid at first`).toBeLessThan(-1);
        expect(field.solid(x, y), `${where}: a room later`).toBeGreaterThan(1);
        expect(reach.flood([s.x, s.y], level.full, fresh())([x, y]), `${where}: the crack leads in`).toBe(true);
      }
      // Rock on every side but the crack: no thin walls, and no way in without breaking it.
      for (const [a, b, c, d] of s.halls ?? []) for (let k = 0; k <= 1; k += 0.05) for (const [x, y] of [[a + (c - a) * k, b], [a + (c - a) * k, d], [a, b + (d - b) * k], [c, b + (d - b) * k]] as const) {
        if (Math.hypot(x - s.x, y - s.y) > s.r + 3) expect(closed.solid(x, y), `${where}: thin wall at ${x.toFixed(1)},${y.toFixed(1)}`).toBeLessThan(-0.4);
      }
    }
  });

  it('has halls and cracks big enough for a full-grown fish', () => {
    const least = 3 * sizeOf(level.full);
    for (const [a, b, c, d] of [...(level.halls ?? []), ...(level.secrets ?? []).flatMap((s) => s.halls ?? [])]) expect(Math.min(c - a, d - b), `hall at ${a},${b}`).toBeGreaterThanOrEqual(least);
    for (const s of level.secrets ?? []) for (const c of s.caves ?? []) expect(c.r).toBeGreaterThanOrEqual(1.5 * sizeOf(level.full));
  });

  it('has stone doors that shut their way, with plates you reach while they are shut', () => {
    for (const [i, g] of (level.gates ?? []).entries()) {
      const others = level.gates!.filter((_, k) => k !== i);
      const off = g.r + 1.4;
      const sideways = closed.solid(g.x - off, g.y) > 0.4 && closed.solid(g.x + off, g.y) > 0.4;
      const [a, b]: [Point, Point] = sideways ? [[g.x - off, g.y], [g.x + off, g.y]] : [[g.x, g.y - off], [g.x, g.y + off]];
      const near = { left: g.x - 7, right: g.x + 7, bottom: g.y - 7, top: Math.min(level.world.top, g.y + 7) };
      const closeBy = makeReach({ ...level, secrets: [], walls: [], gates: [{ ...g, plates: [[g.x + 99, g.y]] }], world: near, surface: Math.min(level.surface, g.y + 7) });
      expect(closeBy.flood(a, 1, fresh())(b), `door at ${g.x},${g.y} leaks`).toBe(false);
      const shut = makeReach({ ...level, gates: [...others, { ...g, plates: [[g.x + 999, g.y]] }] }).flood(level.start, level.full, fresh());
      for (const p of g.plates) expect(shut(p), `plate at ${p} for the door at ${g.x},${g.y}`).toBe(true);
    }
  });

  it('hangs every block over open water, with its plate to the side', () => {
    for (const { x, y, plate } of level.drops ?? []) {
      expect(closed.solid(x, y), `block at ${x}`).toBeGreaterThan(1.4);
      expect(y - floorBelow(closed, x, y - 2), 'room for the Warden').toBeGreaterThan(8);
      expect(Math.abs(plate[0] - x)).toBeGreaterThan(5);
    }
  });

  it('lets no sleeping hunter wake at the start', () => {
    for (const q of level.predators.filter((p) => p.asleep)) expect(Math.hypot(q.x - level.start[0], q.y - level.start[1])).toBeGreaterThan(12);
  });

  it('has springs in open water, with nothing in the way up', () => {
    for (const q of level.springs ?? []) for (let y = floorBelow(field, q.x, 0) + 1.5; y < (level.sky ?? 0); y += 0.5) expect(field.solid(q.x, y), `spring at ${q.x}, height ${y}`).toBeGreaterThan(bodyRadius(sizeOf(level.full)));
  });
});
}
