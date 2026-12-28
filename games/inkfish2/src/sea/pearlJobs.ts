/** What wakes each great pearl. One job for each hall, with its things in the water. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { makeFish, pose } from '../engine/fish';
import { makeShell } from '../engine/ice';
import { makePearl } from '../engine/things';
import { disposeGroup } from '../engine/place';
import type { Point } from '../levels/types';
import { apart, bodyBetween } from '../logic/bodies';
import { SMASH_UP } from '../logic/ice';
import { bodyFor } from '../play/apart';
import { setLamp, type World } from '../play/world';
import { BRINGS, FLEES, fleesTo, FLIGHT, PEARL, UNWOUND, wind, woundUp, type Hall, type JobKind } from './warmHalls';

export interface Job {
  /** How much of it is done, in the hall's `steps`. */
  step(dt: number, t: number): number;
  /** Where to go now. */
  at(): Point;
  /** Half of what lies round the pearl. */
  round?(): number;
  dispose(): void;
}
type Say = (text: string) => void;
const far = (w: World, [x, y]: Point): number => Math.hypot(w.you.root.position.x - x, w.you.root.position.y - y);
const nearest = (w: World, spots: readonly Point[]): Point | undefined => [...spots].sort((a, b) => far(w, a) - far(w, b))[0];

/** Little ones that follow you and stay with their pearl. */
const LITTLE = 0.75;
const FINDS = 2.4;
function lead(w: World, hall: Hall, say: Say): Job {
  const { place, you } = w;
  const little = hall.spots.map(([x, y]) => {
    const fish = makeFish(place.group, 'prey', 'prey', LITTLE);
    fish.root.position.set(x, y, 0.3);
    fish.base = 1.8;
    fish.lamp = place.lamp(x, y, 1, hall.light, 2.4, 3, { shine: 0.8, behind: 1.6 });
    return { fish, x, y, state: 'lost' as 'lost' | 'follows' | 'home' };
  });
  const trail: Point[] = [];
  const home = (): number => little.filter((f) => f.state === 'home').length;
  return {
    at: () => (little.some((f) => f.state === 'follows') ? hall.at : nearest(w, little.filter((f) => f.state === 'lost').map((f) => [f.x, f.y])) ?? hall.at),
    step(dt, t) {
      const p = you.root.position;
      if (!trail[0] || Math.hypot(trail[0][0] - p.x, trail[0][1] - p.y) > 0.4) trail.unshift([p.x, p.y]);
      trail.length = Math.min(trail.length, 60);
      let line = 0;
      little.forEach((f, i) => {
        const q = f.fish.root.position;
        if (f.state === 'lost' && far(w, [q.x, q.y]) < FINDS + you.size) {
          f.state = 'follows';
          sound.play('fry');
          place.burst(q.x, q.y, hall.light, 26, 4);
          say('It follows you! Bring it to the blue pearl.');
        }
        if (f.state === 'follows' && far(w, hall.at) < BRINGS + you.size) {
          f.state = 'home';
          sound.play('fry', { pitch: 1.2 });
          place.burst(q.x, q.y, hall.light, 60, 6);
          const left = little.length - home();
          if (left) say(left > 1 ? 'Home! Two more are out there.' : 'Home! One more is out there.');
        }
        const a = t * 0.9 + (i / little.length) * Math.PI * 2;
        const back = f.state === 'follows' ? trail[Math.min(trail.length - 1, 7 + line++ * 5)] : undefined;
        const [tx, ty] = back ?? (f.state === 'home' ? [hall.at[0] + Math.cos(a) * (PEARL + 2.2), hall.at[1] + Math.sin(a) * (PEARL + 1.6)] : [f.x + Math.cos(a), f.y + Math.sin(a * 1.3) * 0.6]);
        f.fish.v.set((tx - q.x) * 5, (ty - q.y) * 5).clampLength(0, 22);
        if (Math.abs(f.fish.v.x) > 0.3) f.fish.dir = Math.sign(f.fish.v.x);
        q.x += f.fish.v.x * dt;
        q.y += f.fish.v.y * dt;
        pose(f.fish, dt);
      });
      return home();
    },
    dispose() {
      for (const f of little) {
        if (f.fish.lamp) setLamp(f.fish.lamp, 0, 0);
        f.fish.root.removeFromParent();
      }
    },
  };
}

/** A light that runs away, slower each time. */
const CATCHES = 1.6;
function chase(w: World, hall: Hall, say: Say): Job {
  const { place, you } = w;
  const { mesh, lit } = makePearl(place.group, ...hall.spots[0]!, 0.7, hall.light);
  lit.value = 1.6;
  const lamp = place.lamp(...hall.spots[0]!, 1, hall.light, 5, 5, { shine: 0.9, behind: 1.5 });
  let perch = hall.spots[0]!;
  let flights = 0;
  let caught = false;
  const q = mesh.position;
  return {
    at: () => (caught ? hall.at : [q.x, q.y]),
    step(dt, t) {
      const goal = caught ? hall.at : perch;
      const way = new THREE.Vector2(goal[0] - q.x, goal[1] - q.y);
      const left = way.length();
      const go = Math.min(left, (caught ? 12 : FLIGHT[Math.max(0, flights - 1)]!) * dt);
      if (left > 0.01) way.multiplyScalar(go / left);
      q.x += way.x;
      q.y += way.y;
      q.z = 0.6;
      mesh.scale.setScalar(1 + 0.12 * Math.sin(t * 7));
      lamp.p.set(q.x, q.y, 1);
      if (Math.random() < dt * 22) place.spark(q.x, q.y, 0.4, Math.random() - 0.5, Math.random() - 0.5, hall.light, 0.2, 0.9);
      if (caught) return left < PEARL ? hall.steps : hall.steps - 1;
      if (far(w, [q.x, q.y]) < CATCHES + you.size) {
        caught = true;
        sound.play('fry', { pitch: 1.3 });
        place.burst(q.x, q.y, hall.light, 80, 7, 1.3);
        say('Caught! Home it goes.');
      } else if (left < 0.5 && flights < FLIGHT.length && far(w, [q.x, q.y]) < FLEES) {
        flights++;
        perch = fleesTo(hall.spots, perch, [you.root.position.x, you.root.position.y]);
        sound.play('fry', { pitch: 1 - flights * 0.08 });
        if (flights === FLIGHT.length) say('It is getting tired. Catch it!');
      }
      return Math.min(flights, hall.steps - 2);
    },
    dispose() {
      setLamp(lamp, 0, 0);
      mesh.removeFromParent();
    },
  };
}

/** Thick ice. Every dash takes a layer off. */
const LAYERS = 0.3;
const AGAIN = 0.5;
/** The ice is solid, so your nose stops at it. This near counts as touching. */
const TOUCH = 0.6;
function smash(w: World, hall: Hall, say: Say): Job {
  const { place, you } = w;
  const hold = new THREE.Group();
  hold.position.set(hall.at[0], hall.at[1], 0);
  place.group.add(hold);
  const ice = makeShell(hold);
  ice.visible = true;
  let hits = 0;
  let rest = 0;
  let told = 0;
  const wide = (): number => PEARL * (1.18 + LAYERS * (hall.steps - hits));
  const body = { half: 0 };
  const touches = (): boolean => apart(bodyFor(you), bodyBetween(hall.at, hall.at, Math.max(body.half, wide()) + TOUCH)) !== undefined;
  return {
    at: () => hall.at,
    round: () => body.half,
    step(dt, t) {
      rest -= dt;
      told -= dt;
      body.half += (wide() - body.half) * Math.min(1, dt * 9 + (body.half ? 0 : 1));
      // The shell is made for a fish: long, low and flat.
      ice.scale.set(body.half / 2.15, body.half / 1.15, body.half / 0.9);
      ice.rotation.z = Math.sin(t * 0.4) * 0.08 + hits * 0.7;
      if (rest <= 0 && touches()) {
        if (you.v.length() > SMASH_UP) {
          hits++;
          rest = AGAIN;
          const [dx, dy] = [you.root.position.x - hall.at[0], you.root.position.y - hall.at[1]];
          const d = Math.hypot(dx, dy) || 1;
          place.burst(hall.at[0] + (dx / d) * wide(), hall.at[1] + (dy / d) * wide(), hall.light, 110, 10, 1.7);
          place.ring(...hall.at, hall.light, 8 + hits * 3);
          sound.play('shatter', { pitch: 1.25 - hits * 0.12 });
          w.hold = 0.07;
          w.kick = 0.25;
          you.v.set((dx / d) * 9, (dy / d) * 9);
          if (hits < hall.steps) say(hits === 1 ? 'It cracks! Again!' : 'Once more!');
        } else if (told <= 0) {
          told = 5;
          say('Too slow! Dash into the ice.');
        }
      }
      return hits;
    },
    dispose: () => disposeGroup(hold),
  };
}

function windUp(w: World, hall: Hall): Job {
  let turned = UNWOUND;
  let ticks = 0;
  return {
    at: () => hall.at,
    step() {
      const p = w.you.root.position;
      turned = wind(turned, p.x - hall.at[0], p.y - hall.at[1]);
      const now = Math.min(hall.steps, Math.floor(woundUp(turned)));
      if (now > ticks) {
        ticks = now;
        sound.play('tap', { gain: 0.9, pitch: 0.7 + now * 0.06 });
        w.place.ring(...hall.at, hall.light, PEARL + 1.5 + now * 0.3);
      }
      return now;
    },
    dispose: () => undefined,
  };
}

const JOBS: Readonly<Record<JobKind, (w: World, hall: Hall, say: Say) => Job>> = { lead, chase, smash, wind: windUp };
export const makeJob = (w: World, hall: Hall, say: Say): Job => JOBS[hall.job](w, hall, say);
