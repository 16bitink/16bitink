import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { makeShell } from '../engine/ice';
import { PLANT_LOOK, plantMaterial, relief, type Place } from '../engine/place';
import { makeRelic } from '../engine/stone';
import { floorBelow } from '../levels/field';
import type { LevelDef, Point } from '../levels/types';
import { hopsFor } from '../logic/flyer';
import { bodyRadius, breaks, force, sizeOf } from '../logic/growth';
import { lidOver, SMASH_UP, SOLID } from '../logic/ice';
import type { FindKind, FindPic } from '../logic/mission';
import { makeCoralHome } from './coral';
import { edible, gain } from './food';
import { makeBoss, makeChaser, type Giant } from './giant';
import { shatter } from './ice';
import type { Icicles } from './icicles';
import { makeHailback } from './hailback';
import { makeOldEel } from './oldEel';
import { makeWarden, type Warden } from './warden';
import { isFull, type Door, type World } from './world';

/** Something to go to now, with the picture that shows it. */
export interface Find { readonly at: Point; readonly pic: FindPic; /** Not in the water: `at` is where to leap, and this is what you leap for. */ readonly aim?: Point }

/** The job of a level, on top of growing. */
export interface Goal {
  /** What is left to do, for the screen. Empty when growing is all there is. */
  label(w: World): string;
  done(w: World): boolean;
  step(w: World, dt: number, t: number, lose: () => void): void;
  /** Places to show on the small map. */
  marks(w: World): readonly Point[];
  /** What you could go for at your size, for the arrow. Empty when there is nothing but growing. */
  finds(w: World): readonly Find[];
  readonly giant?: Giant;
}

const GOLD = '#ffd98a';
/** What a treasure is worth in growth. */
const TREASURE = 5;
/** Icicles this near a marked fish's home can hit it. */
const LURE = 12;
/** So deep under an animal of the air you get ready to leap. */
const UNDER = 2;
/** The animals over the water that you can catch now, and where to leap for them. */
function hopFinds(w: World): readonly Find[] {
  const { level, place, step, own, you } = w;
  const r = bodyRadius(sizeOf(step));
  const lids = w.ice.filter((c) => c.need >= SOLID || !breaks(c, step, own));
  const open = (x: number): boolean => place.field.solid(x, level.surface - UNDER) > r && lidOver(lids, x, r) === 0;
  return hopsFor(w.meals?.() ?? [], you.root.position.x, level.surface, (level.springs ?? []).map((s) => s.x), open).map(({ x, aim }) => ({ ...find(level, 'ray', [x, level.surface - UNDER]), aim }));
}
const find = (level: LevelDef, kind: FindKind, at: Point): Find => ({ at, pic: `${kind}-${level.biome ?? 'reef'}` });
const knots = (w: World): Find[] => w.doors.filter((d) => !d.broken).map((d) => find(w.level, d.look === 'knot' ? 'knot' : 'crystal', [d.x, d.y]));
const crystals = (w: World): Find[] => w.doors.filter((d) => !d.broken && !d.exit && breaks(d, w.step, w.own)).map((d) => find(w.level, 'crystal', [d.x, d.y]));
const near = (w: World, x: number, y: number, r: number): boolean => Math.hypot(w.you.root.position.x - x, w.you.root.position.y - y) < r + w.you.size;

/** Half the width of the ice around a little one. */
const BLOCK = 1.15;
function makeBlock(place: Place, x: number, y: number, i: number): THREE.Mesh {
  const m = makeShell(place.group);
  m.visible = true;
  m.position.set(x, y, 0);
  m.rotation.set(0.3, i * 1.3, i % 2 ? 0.5 : -0.4);
  m.scale.set(BLOCK * 0.5, BLOCK * 0.85, BLOCK * 0.8);
  return m;
}

/** Little ones hide until you find them, then follow the path you swam. */
function fryGoal(place: Place, level: LevelDef, at: readonly Point[], frozen = false): Goal {
  type State = 'ice' | 'lost' | 'following' | 'home';
  const coral = makeCoralHome(place, level.start);
  const [hx, hy] = coral.at;
  const fry: { fish: Fish; x: number; y: number; state: State }[] = at.map(([x, y]) => {
    const fish = makeFish(place.group, place.biome.player, place.biome.player, 0.24);
    fish.root.position.set(x, y, 0);
    fish.base = 1.4;
    fish.lamp = place.lamp(x, y, 1, '#9ffcff', 1.3, 1.5, { shine: 0.8, behind: 1.6 });
    return { fish, x, y, state: frozen ? 'ice' : 'lost' };
  });
  const blocks = frozen ? fry.map((f, i) => makeBlock(place, f.x, f.y, i)) : [];
  const trail: THREE.Vector3[] = [];
  const count = (s: State): number => fry.filter((f) => f.state === s).length;
  const target = (w: World, f: (typeof fry)[number], line: number, t: number): THREE.Vector2 => {
    if (f.state === 'following') {
      const spot = trail[Math.min(trail.length - 1, (line + 1) * 5)];
      if (spot) return new THREE.Vector2(spot.x, spot.y);
    }
    const [cx, cy, r] = f.state === 'home' ? [hx, hy + 0.35, 1.3] : [f.x, f.y, 0.35];
    return new THREE.Vector2(cx + Math.cos(t * 0.8 + f.fish.bob) * r, cy + Math.sin(t * 1.1 + f.fish.bob) * r * 0.6);
  };
  return {
    label: () => `Little ones in the coral: ${count('home')} of ${fry.length}`,
    done: () => count('home') === fry.length,
    marks: () => (count('following') ? [coral.at] : []),
    finds: () => [...fry.filter((f) => f.state === 'lost' || f.state === 'ice').map((f) => find(level, 'fry', [f.x, f.y])), ...(count('following') ? [find(level, 'coral', coral.at)] : [])],
    step(w, dt, t) {
      coral.step(dt, t);
      const p = w.you.root.position;
      if (!trail[0] || trail[0].distanceTo(p) > 0.25) {
        trail.unshift(p.clone());
        trail.length = Math.min(trail.length, 60);
      }
      let line = 0;
      for (const [i, f] of fry.entries()) {
        const q = f.fish.root.position;
        if (f.state === 'ice') {
          if (near(w, f.x, f.y, BLOCK * 0.75)) {
            if (w.you.v.length() > SMASH_UP) {
              f.state = 'lost';
              blocks[i]!.visible = false;
              place.burst(f.x, f.y, '#c8f4ff', 80, 8, 1.5);
              sound.play('shatter', { pitch: 1.35 });
              w.hold = 0.07;
              w.kick = 0.22;
            } else w.say('Dash into the ice to free it!');
          }
          f.fish.stun = 1;
          pose(f.fish, dt);
          f.fish.glow.value = f.fish.base;
          q.set(f.x, f.y, 0);
          continue;
        }
        if (f.state === 'lost' && near(w, q.x, q.y, 1.1)) {
          f.state = 'following';
          sound.play('fry');
          place.burst(q.x, q.y, '#9ffcff', 26, 4);
          w.say('Found one! Bring it to the glowing coral.');
          w.changed();
        }
        if (f.state === 'following' && near(w, hx, hy, 2.2)) {
          f.state = 'home';
          f.fish.base = 2.6;
          coral.full.value = count('home') / fry.length;
          sound.play('fry', { pitch: 1.2 });
          sound.play('lantern', { gain: 0.7 });
          place.burst(hx, hy, '#7dffd9', 60, 6);
          w.say(count('home') === fry.length ? 'Everyone is safe in the coral!' : 'Safe in the coral!');
          w.changed();
        }
        const to = target(w, f, line, t);
        if (f.state === 'following') line++;
        f.fish.v.set((to.x - q.x) * 6, (to.y - q.y) * 6).clampLength(0, 16);
        if (Math.abs(f.fish.v.x) > 0.25) f.fish.dir = Math.sign(f.fish.v.x);
        const under = q.y < level.surface;
        q.x += f.fish.v.x * dt;
        q.y += f.fish.v.y * dt;
        // At home they swim in the hollow behind the front coral.
        q.z += ((f.state === 'home' ? -0.5 : 0) - q.z) * Math.min(1, dt * 3);
        // They leap after you.
        if (under !== q.y < level.surface) place.burst(q.x, level.surface, '#bff4ff', 8, 3);
        pose(f.fish, dt);
      }
    },
  };
}

/** The thaw runs along the ice from the star you woke, units a second, until every piece is reached. */
const THAW_SPEED = 22;
const THAW_TIME = 6;
/** Sleeping flowers. Each one you wake brings back some light. */
function lanternGoal(place: Place, level: LevelDef, at: readonly Point[]): Goal {
  const dark = place.day;
  const bright = Math.max(dark, 0.85);
  const { plant, count, one, all, shine } = place.biome.flower;
  const geo = relief(...PLANT_LOOK[plant].shape);
  const flowers = at.map(([x, y]) => {
    const floor = floorBelow(place.field, x, y);
    const glow = { value: 0.12 };
    const mesh = new THREE.Mesh(geo.clone(), plantMaterial(plant, glow));
    mesh.scale.setScalar(2.9);
    mesh.position.set(x, floor - 0.3, -0.7);
    place.group.add(mesh);
    const lamp: Lamp = place.lamp(x, floor + 1.6, 0.4, GOLD, 0.25, 0.9, { shine: 0.5 });
    return { x, y: floor + 1.2, glow, lamp, woken: false, warm: 0 };
  });
  const left = (): number => flowers.filter((f) => !f.woken).length;
  const thaws = level.ice?.some((s) => s.thaw) ?? false;
  /** Where the thaw began and how long it has been running over the ice. */
  let melt = { x: 0, t: Infinity };
  return {
    label: () => `${count}: ${flowers.length - left()} of ${flowers.length}`,
    done: () => left() === 0,
    marks: () => flowers.filter((f) => !f.woken).map((f): Point => [f.x, f.y]),
    finds: () => flowers.filter((f) => !f.woken).map((f) => find(level, 'flower', [f.x, f.y])),
    step(w, dt) {
      if (thaws && melt.t < THAW_TIME) {
        melt = { ...melt, t: melt.t + dt };
        const awake = flowers.length - left();
        shatter(w, w.ice.filter((c) => c.thaw && c.thaw <= awake && Math.abs(c.x - melt.x) < melt.t * THAW_SPEED));
      }
      for (const f of flowers) {
        if (!f.woken && near(w, f.x, f.y, 1.7)) {
          f.woken = true;
          place.day = dark + (bright - dark) * (1 - left() / flowers.length);
          place.burst(f.x, f.y, GOLD, 90, 7, 1.4);
          w.kick = 0.1;
          sound.play('lantern');
          w.rising += level.rise ?? 0;
          melt = { x: f.x, t: 0 };
          w.say(thaws && left() ? 'An ice star wakes, and the ice melts!' : level.rise ? 'A flower wakes, and the water rises!' : left() ? one : all);
          w.changed();
        }
        f.warm += ((f.woken ? 1 : 0) - f.warm) * Math.min(1, dt * 2.2);
        f.glow.value = 0.12 + f.warm * (shine - 0.12);
        f.lamp.power = 0.25 + f.warm * 2 * shine;
        f.lamp.halo = 0.9 + f.warm * 4;
      }
    },
  };
}

/** A golden crystal shuts the cave that leads to the next level. Inside, the level is over. */
function caveGoal(place: Place, [x, y]: Point, giant?: Giant): Goal {
  const lamp = place.lamp(x, y, 0.4, GOLD, 2.4, 3, { shine: 0.5, behind: 1.5 });
  const exit = (w: World): Door | undefined => w.doors.find((d) => d.exit && !d.broken);
  let through = false;
  return {
    ...(giant ? { giant } : {}),
    label: (w) => (!exit(w) ? 'Swim into the cave' : isFull(w) ? 'Break the golden crystal' : `Grow to size ${exit(w)!.need - force(w.own)} to break the golden crystal`),
    done: () => through,
    marks: (w) => [exit(w) ? [exit(w)!.x, exit(w)!.y] : [x, y]],
    finds: (w) => {
      const door = exit(w);
      if (!door) return [find(w.level, 'golden', [x, y])];
      return breaks(door, w.step, w.own) ? [find(w.level, 'golden', [door.x, door.y])] : [];
    },
    step(w, dt, t, lose) {
      const open = exit(w) ? 0 : 1;
      lamp.power += (2.4 + open * 3 - lamp.power) * Math.min(1, dt * 3);
      giant?.step(w, dt, t, lose);
      through ||= near(w, x, y, 1.2);
    },
  };
}

/** Freeze it, then crack the ice off its back. */
function hailbackGoal(giant: Giant, icicles: Icicles | undefined, hits: number, level: LevelDef): Goal {
  let watched = false;
  return {
    giant,
    label: (w) => (isFull(w) ? `Ice knocked off: ${giant.hits} of ${hits}` : 'The Hailback comes when you are full size'),
    done: () => giant.hits >= hits,
    marks: () => [],
    finds: (w) => {
      if (!isFull(w)) return [];
      const { x, y } = giant.fish.root.position;
      return giant.frozen ? [find(level, 'giant', [x, y])] : (icicles?.ready() ?? []).map((at) => find(level, 'icicle', at));
    },
    step(w, dt, t, lose) {
      if (!watched) icicles?.watch((x, y) => giant.strike?.(w, x, y) ?? false);
      watched = true;
      giant.step(w, dt, t, lose);
    },
  };
}

/** Touch a plate, then lead the Warden under the loose block. */
function wardenGoal(giant: Warden, hits: number, level: LevelDef): Goal {
  return {
    giant,
    label: (w) => (isFull(w) ? `Blocks dropped on the Warden: ${giant.hits} of ${hits}` : 'The Warden wakes when you are full size'),
    done: () => giant.hits >= hits,
    marks: () => giant.ready(),
    finds: (w) => (isFull(w) ? giant.ready().map((at) => find(level, 'plate', at)) : []),
    step: (w, dt, t, lose) => giant.step(w, dt, t, lose),
  };
}

/** Golden treasures. Some lie in rooms behind cracked walls: then the way leads to the crack. */
function relicGoal(place: Place, level: LevelDef, at: readonly Point[]): Goal {
  const relics = at.map(([x, y], i) => ({ x, y, mesh: makeRelic(place.group, x, y, i), lamp: place.lamp(x, y, 0.8, GOLD, 2.2, 2.2, { behind: 1.3, shine: 0.6 }), secret: place.field.secretAt(x, y), taken: false }));
  const left = (): typeof relics => relics.filter((r) => !r.taken);
  return {
    label: () => `Golden treasures: ${relics.length - left().length} of ${relics.length}`,
    done: () => !left().length,
    marks: (w) => left().filter((r) => r.secret < 0 || w.found.has(r.secret)).map((r): Point => [r.x, r.y]),
    finds: (w) => left().map((r) => {
      const wall = r.secret < 0 || w.found.has(r.secret) ? undefined : level.secrets![r.secret]!;
      return wall ? find(level, 'crack', [wall.x, wall.y]) : find(level, 'relic', [r.x, r.y]);
    }),
    step(w, _dt, t) {
      for (const r of left()) {
        r.mesh.position.y = r.y + Math.sin(t * 1.3 + r.x) * 0.14;
        r.mesh.rotation.y = Math.sin(t * 0.8 + r.y) * 0.5;
        if (!near(w, r.x, r.y, 0.9)) continue;
        r.taken = true;
        r.mesh.visible = false;
        r.lamp.power = r.lamp.halo = 0;
        w.you.flash = 1;
        place.burst(r.x, r.y, GOLD, 100, 7, 1.4);
        sound.play('pearl', { pitch: 0.8 });
        w.say(left().length ? 'A golden treasure!' : 'You found every treasure!');
        gain(w, TREASURE);
      }
    },
  };
}

const nothing = (): void => undefined;

/** `icicles` are the ones of this level, if it has any. */
export function makeGoal(place: Place, level: LevelDef, icicles?: Icicles): Goal {
  const g = level.goal;
  switch (g.kind) {
    case 'grow':
      return { label: () => '', done: () => true, marks: () => [], finds: () => [], step: nothing };
    case 'crystals':
      return {
        label: (w) => `Crystals broken: ${w.doors.filter((d) => d.look === 'crystal' && d.broken).length} of ${level.crystals.length}`,
        done: (w) => w.doors.every((d) => d.broken || d.look !== 'crystal'),
        marks: (w) => w.doors.filter((d) => !d.broken && d.look === 'crystal').map((d): Point => [d.x, d.y]),
        finds: (w) => crystals(w),
        step: nothing,
      };
    case 'hunt': {
      const marked = (w: World) => w.predators.filter((p) => p.marked);
      return {
        label: (w) => `Marked fish eaten: ${marked(w).filter((p) => p.eaten).length} of ${marked(w).length}`,
        done: (w) => marked(w).every((p) => p.eaten),
        marks: (w) => marked(w).filter((p) => !p.eaten).map((p): Point => [p.root.position.x, p.root.position.y]),
        // Never towards one that would still eat you: then to the icicles near it, if there are any.
        finds: (w) => {
          const left = marked(w).filter((p) => !p.eaten);
          const now = left.filter((p) => edible(w, p)).map((p) => find(level, 'marked', [p.root.position.x, p.root.position.y]));
          return now.length ? now : (icicles?.ready() ?? []).filter(([x, y]) => left.some((p) => Math.hypot(p.home.x - x, p.home.y - y) < LURE)).map((at) => find(level, 'icicle', at));
        },
        step: nothing,
      };
    }
    case 'fry': return fryGoal(place, level, g.at, g.frozen);
    case 'lanterns': return lanternGoal(place, level, g.at);
    case 'relics': return relicGoal(place, level, g.at);
    case 'rays':
      return { label: (w) => `${place.biome.flyer.many.replace(/^./, (c) => c.toUpperCase())} caught: ${Math.min(w.rays, g.count)} of ${g.count}`, done: (w) => w.rays >= g.count, marks: (w) => (w.meals?.() ?? []).map((f): Point => [f.x, f.y]), finds: (w) => hopFinds(w), step: nothing };
    case 'cave': return caveGoal(place, g.at);
    case 'escape': return caveGoal(place, g.at, makeChaser(place, level));
    case 'giant': {
      const { name } = place.biome.giant;
      if (level.drops) return wardenGoal(makeWarden(place, level), g.hits, level);
      const old = place.field.holes.some((h) => h.eel.old);
      if (place.biome.giant.rams) return hailbackGoal(makeHailback(place, level, icicles), icicles, g.hits, level);
      const giant = old ? makeOldEel(place) : makeBoss(place);
      return {
        giant,
        label: (w) => (isFull(w) ? `${old ? 'Root knots bitten' : 'Giant hits'}: ${giant.hits} of ${g.hits}` : `The ${name} comes when you are full size`),
        done: () => giant.hits >= g.hits,
        marks: () => [],
        finds: (w) => (isFull(w) ? knots(w) : []),
        step: (w, dt, t, lose) => giant.step(w, dt, t, lose),
      };
    }
  }
}
export const isWon = (w: World, goal: Goal): boolean => goal.done(w) && (isFull(w) || leavesByCave(w));
/** The way out counts even below full size, for a fish with Strong jaws. */
const leavesByCave = (w: World): boolean => w.level.goal.kind === 'cave' || w.level.goal.kind === 'escape';
