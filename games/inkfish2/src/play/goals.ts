import * as THREE from 'three';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { floorBelow, PLANT_LOOK, plantMaterial, relief, type Place } from '../engine/place';
import { makeGate } from '../engine/things';
import type { LevelDef, Point } from '../levels/types';
import { makeBoss, makeChaser, type Giant } from './giant';
import { isFull, type World } from './world';

/** The job of a level, on top of growing. */
export interface Goal {
  /** What is left to do, for the screen. Empty when growing is all there is. */
  label(w: World): string;
  done(w: World): boolean;
  step(w: World, dt: number, t: number, home: () => void): void;
  /** Places to show on the small map. */
  marks(w: World): readonly Point[];
  readonly giant?: Giant;
  /** The player went back to the start. */
  reset?(w: World): void;
}

const GOLD = '#ffd98a';
const near = (w: World, x: number, y: number, r: number): boolean => Math.hypot(w.you.root.position.x - x, w.you.root.position.y - y) < r + w.you.size;

/** Little ones hide until you find them, then follow the path you swam. */
function fryGoal(place: Place, level: LevelDef, at: readonly Point[]): Goal {
  type State = 'lost' | 'following' | 'home';
  const [hx, hy] = level.start;
  const gate = makeGate(place.group, hx, hy, 2, '#7dffd9');
  gate.open.value = 0.16;
  place.lamp(hx, hy, -0.4, '#7dffd9', 1.2, 3, { shine: 0.25 });
  const fry: { fish: Fish; x: number; y: number; state: State }[] = at.map(([x, y]) => {
    const fish = makeFish(place.group, 'player', 'player', 0.24);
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
    const [cx, cy, r] = f.state === 'home' ? [hx, hy, 1.5] : [f.x, f.y, 0.35];
    return new THREE.Vector2(cx + Math.cos(t * 0.8 + f.fish.bob) * r, cy + Math.sin(t * 1.1 + f.fish.bob) * r * 0.6);
  };
  return {
    label: () => `Little ones home: ${count('home')} of ${fry.length}`,
    done: () => count('home') === fry.length,
    marks: () => (count('following') ? [level.start] : []),
    reset(w) {
      trail.length = 0;
      for (const f of fry) if (f.state === 'following') f.fish.root.position.copy(w.you.root.position);
    },
    step(w, dt, t) {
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
          place.burst(q.x, q.y, '#9ffcff', 26, 4);
          w.say('Found one! Lead it home to the ring of light.');
          w.changed();
        }
        if (f.state === 'following' && near(w, hx, hy, 1.6)) {
          f.state = 'home';
          place.burst(hx, hy, '#7dffd9', 60, 6);
          w.say(count('home') === fry.length ? 'Everyone is home!' : 'Safe at home!');
          w.changed();
        }
        const to = target(w, f, line, t);
        if (f.state === 'following') line++;
        f.fish.v.set((to.x - q.x) * 6, (to.y - q.y) * 6).clampLength(0, 16);
        if (Math.abs(f.fish.v.x) > 0.25) f.fish.dir = Math.sign(f.fish.v.x);
        const under = q.y < level.surface;
        q.x += f.fish.v.x * dt;
        q.y += f.fish.v.y * dt;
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
  const geo = relief(...PLANT_LOOK.dome.shape);
  const flowers = at.map(([x, y]) => {
    const floor = floorBelow(place.field, x, y);
    const glow = { value: 0.12 };
    const mesh = new THREE.Mesh(geo.clone(), plantMaterial('dome', glow));
    mesh.scale.setScalar(2.9);
    mesh.position.set(x, floor - 0.3, -0.7);
    place.group.add(mesh);
    const lamp: Lamp = place.lamp(x, floor + 1.6, 0.4, GOLD, 0.25, 0.9, { shine: 0.5 });
    return { x, y: floor + 1.2, glow, lamp, woken: false, warm: 0 };
  });
  const left = (): number => flowers.filter((f) => !f.woken).length;
  return {
    label: () => `Lanterns lit: ${flowers.length - left()} of ${flowers.length}`,
    done: () => left() === 0,
    marks: () => flowers.filter((f) => !f.woken).map((f): Point => [f.x, f.y]),
    step(w, dt) {
      for (const f of flowers) {
        if (!f.woken && near(w, f.x, f.y, 1.7)) {
          f.woken = true;
          place.day = dark + (0.85 - dark) * (1 - left() / flowers.length);
          place.burst(f.x, f.y, GOLD, 90, 7, 1.4);
          w.kick = 0.1;
          w.say(left() ? 'A lantern wakes!' : 'Every lantern is lit!');
          w.changed();
        }
        f.warm += ((f.woken ? 1 : 0) - f.warm) * Math.min(1, dt * 2.2);
        f.glow.value = 0.12 + f.warm * 2.4;
        f.lamp.power = 0.25 + f.warm * 5;
        f.lamp.halo = 0.9 + f.warm * 4;
      }
    },
  };
}

function gateGoal(place: Place, [x, y]: Point, giant?: Giant): Goal {
  const gate = makeGate(place.group, x, y, 2.3, GOLD);
  const lamp = place.lamp(x, y, 0.4, GOLD, 1, 2, { shine: 0.5 });
  let through = false;
  return {
    ...(giant ? { giant } : {}),
    label: (w) => (isFull(w) ? 'Swim into the light' : `The light opens at size ${w.level.full}`),
    done: () => through,
    marks: () => [[x, y]],
    reset: () => giant?.reset(),
    step(w, dt, t, home) {
      const open = isFull(w) ? 1 : 0.2;
      gate.open.value += (open - gate.open.value) * Math.min(1, dt * 3);
      lamp.power = 1 + gate.open.value * 4;
      lamp.halo = 2 + gate.open.value * 3;
      giant?.step(w, dt, t, home);
      if (!near(w, x, y, 1.4)) return;
      if (isFull(w)) through = true;
      else w.say(`Not yet. Grow to size ${w.level.full} first.`);
    },
  };
}

const nothing = (): void => undefined;

export function makeGoal(place: Place, level: LevelDef): Goal {
  const g = level.goal;
  switch (g.kind) {
    case 'grow':
      return { label: () => '', done: () => true, marks: () => [], step: nothing };
    case 'crystals':
      return {
        label: (w) => `Crystals broken: ${w.doors.filter((d) => d.broken).length} of ${w.doors.length}`,
        done: (w) => w.doors.every((d) => d.broken),
        marks: (w) => w.doors.filter((d) => !d.broken).map((d): Point => [d.x, d.y]),
        step: nothing,
      };
    case 'hunt': {
      const marked = (w: World) => w.predators.filter((p) => p.marked);
      return {
        label: (w) => `Marked fish eaten: ${marked(w).filter((p) => p.eaten).length} of ${marked(w).length}`,
        done: (w) => marked(w).every((p) => p.eaten),
        marks: (w) => marked(w).filter((p) => !p.eaten).map((p): Point => [p.root.position.x, p.root.position.y]),
        step: nothing,
      };
    }
    case 'fry': return fryGoal(place, level, g.at);
    case 'lanterns': return lanternGoal(place, level, g.at);
    case 'gate': return gateGoal(place, g.at);
    case 'escape': return gateGoal(place, g.at, makeChaser(place, level));
    case 'giant': {
      const giant = makeBoss(place);
      return {
        giant,
        label: (w) => (isFull(w) ? `Giant hits: ${giant.hits} of ${g.hits}` : 'The giant comes when you are full size'),
        done: () => giant.hits >= g.hits,
        marks: () => [],
        reset: () => giant.reset(),
        step: (w, dt, t, home) => giant.step(w, dt, t, home),
      };
    }
  }
}
export const isWon = (w: World, goal: Goal): boolean => goal.done(w) && isFull(w);
/** Swimming into the light ends the level there and then. Elsewhere you may stay and look for pearls. */
export const endsAtOnce = (w: World): boolean => w.level.goal.kind === 'gate' || w.level.goal.kind === 'escape';
