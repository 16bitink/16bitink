import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { PLANT_LOOK, plantMaterial, relief, type Place } from '../engine/place';
import { floorBelow } from '../levels/field';
import type { LevelDef, Point } from '../levels/types';
import { breaks } from '../logic/growth';
import type { FindKind, FindPic } from '../logic/mission';
import { makeCoralHome } from './coral';
import { edible } from './food';
import { makeBoss, makeChaser, type Giant } from './giant';
import { makeOldEel } from './oldEel';
import { isFull, type Door, type World } from './world';

/** Something to go to now, with the picture that shows it. */
export interface Find { readonly at: Point; readonly pic: FindPic }

/** The job of a level, on top of growing. */
export interface Goal {
  /** What is left to do, for the screen. Empty when growing is all there is. */
  label(w: World): string;
  done(w: World): boolean;
  step(w: World, dt: number, t: number, home: () => void): void;
  /** Places to show on the small map. */
  marks(w: World): readonly Point[];
  /** What you could go for at your size, for the arrow. Empty when there is nothing but growing. */
  finds(w: World): readonly Find[];
  readonly giant?: Giant;
  /** The player went back to the start. */
  reset?(w: World): void;
}

const GOLD = '#ffd98a';
/** Icicles this near a marked fish's home can hit it. */
const LURE = 12;
const find = (level: LevelDef, kind: FindKind, at: Point): Find => ({ at, pic: `${kind}-${level.biome ?? 'reef'}` });
const knots = (w: World): Find[] => w.doors.filter((d) => !d.broken).map((d) => find(w.level, d.look, [d.x, d.y]));
const crystals = (w: World): Find[] => w.doors.filter((d) => !d.broken && !d.exit && breaks(d, w.step, w.own)).map((d) => find(w.level, 'crystal', [d.x, d.y]));
const near = (w: World, x: number, y: number, r: number): boolean => Math.hypot(w.you.root.position.x - x, w.you.root.position.y - y) < r + w.you.size;

/** Little ones hide until you find them, then follow the path you swam. */
function fryGoal(place: Place, level: LevelDef, at: readonly Point[]): Goal {
  type State = 'lost' | 'following' | 'home';
  const coral = makeCoralHome(place, level.start);
  const [hx, hy] = coral.at;
  const fry: { fish: Fish; x: number; y: number; state: State }[] = at.map(([x, y]) => {
    const fish = makeFish(place.group, place.biome.player, place.biome.player, 0.24);
    fish.root.position.set(x, y, 0);
    fish.base = 1.4;
    fish.lamp = place.lamp(x, y, 1, '#9ffcff', 1.3, 1.5, { shine: 0.8, behind: 1.6 });
    return { fish, x, y, state: 'lost' };
  });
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
    finds: () => [...fry.filter((f) => f.state === 'lost').map((f) => find(level, 'fry', [f.x, f.y])), ...(count('following') ? [find(level, 'coral', coral.at)] : [])],
    reset(w) {
      trail.length = 0;
      for (const f of fry) if (f.state === 'following') f.fish.root.position.copy(w.you.root.position);
    },
    step(w, dt, t) {
      coral.step(dt, t);
      const p = w.you.root.position;
      if (!trail[0] || trail[0].distanceTo(p) > 0.25) {
        trail.unshift(p.clone());
        trail.length = Math.min(trail.length, 60);
      }
      let line = 0;
      for (const f of fry) {
        const q = f.fish.root.position;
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
  return {
    label: () => `${count}: ${flowers.length - left()} of ${flowers.length}`,
    done: () => left() === 0,
    marks: () => flowers.filter((f) => !f.woken).map((f): Point => [f.x, f.y]),
    finds: () => flowers.filter((f) => !f.woken).map((f) => find(level, 'flower', [f.x, f.y])),
    step(w, dt) {
      for (const f of flowers) {
        if (!f.woken && near(w, f.x, f.y, 1.7)) {
          f.woken = true;
          place.day = dark + (bright - dark) * (1 - left() / flowers.length);
          place.burst(f.x, f.y, GOLD, 90, 7, 1.4);
          w.kick = 0.1;
          sound.play('lantern');
          w.rising += level.rise ?? 0;
          w.say(level.rise ? 'A flower wakes, and the water rises!' : left() ? one : all);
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
    label: (w) => (!exit(w) ? 'Swim into the cave' : isFull(w) ? 'Break the golden crystal' : `Grow to size ${exit(w)!.need - w.own.jaws - w.own.horn} to break the golden crystal`),
    done: () => through,
    marks: (w) => [exit(w) ? [exit(w)!.x, exit(w)!.y] : [x, y]],
    finds: (w) => {
      const door = exit(w);
      if (!door) return [find(w.level, 'golden', [x, y])];
      return breaks(door, w.step, w.own) ? [find(w.level, 'golden', [door.x, door.y])] : [];
    },
    reset: () => giant?.reset(),
    step(w, dt, t, home) {
      const open = exit(w) ? 0 : 1;
      lamp.power += (2.4 + open * 3 - lamp.power) * Math.min(1, dt * 3);
      giant?.step(w, dt, t, home);
      through ||= near(w, x, y, 1.2);
    },
  };
}

const nothing = (): void => undefined;

/** `icicles` tells which ones hang ready. */
export function makeGoal(place: Place, level: LevelDef, icicles: () => readonly Point[] = () => []): Goal {
  const g = level.goal;
  switch (g.kind) {
    case 'grow':
      return { label: () => '', done: () => true, marks: () => [], finds: () => [], step: nothing };
    case 'crystals':
      return {
        label: (w) => `Crystals broken: ${w.doors.filter((d) => d.broken).length} of ${w.doors.length}`,
        done: (w) => w.doors.every((d) => d.broken),
        marks: (w) => w.doors.filter((d) => !d.broken).map((d): Point => [d.x, d.y]),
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
          return now.length ? now : icicles().filter(([x, y]) => left.some((p) => Math.hypot(p.home.x - x, p.home.y - y) < LURE)).map((at) => find(level, 'icicle', at));
        },
        step: nothing,
      };
    }
    case 'fry': return fryGoal(place, level, g.at);
    case 'lanterns': return lanternGoal(place, level, g.at);
    case 'rays':
      return { label: (w) => `Sky rays caught: ${Math.min(w.rays, g.count)} of ${g.count}`, done: (w) => w.rays >= g.count, marks: () => [], finds: () => (level.springs ?? []).map((s) => find(level, 'spring', [s.x, level.surface - 2])), step: nothing };
    case 'cave': return caveGoal(place, g.at);
    case 'escape': return caveGoal(place, g.at, makeChaser(place, level));
    case 'giant': {
      const { name } = place.biome.giant;
      const old = place.field.holes.some((h) => h.eel.old);
      const giant = old ? makeOldEel(place) : makeBoss(place);
      return {
        giant,
        label: (w) => (isFull(w) ? `${old ? 'Root knots bitten' : 'Giant hits'}: ${giant.hits} of ${g.hits}` : `The ${name} comes when you are full size`),
        done: () => giant.hits >= g.hits,
        marks: () => [],
        finds: (w) => (isFull(w) ? knots(w) : []),
        reset: () => giant.reset(),
        step: (w, dt, t, home) => giant.step(w, dt, t, home),
      };
    }
  }
}
export const isWon = (w: World, goal: Goal): boolean => goal.done(w) && (isFull(w) || leavesByCave(w));
/** The way out counts even below full size, for a fish with Strong jaws. */
const leavesByCave = (w: World): boolean => w.level.goal.kind === 'cave' || w.level.goal.kind === 'escape';
