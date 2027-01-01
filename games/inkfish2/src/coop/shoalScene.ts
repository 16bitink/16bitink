/** What the newer catches look like: a shoal that packs together and gets smaller with every bite, and the sponges that fish hide in. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { dyed, tex } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import { relief } from '../engine/place';
import { seaMaterial } from '../engine/sea';
import { floorBelow } from '../levels/field';
import type { Point } from '../levels/types';
import { makeTrack } from '../party/motion';
import { crunch, relish } from '../play/food';
import { setLamp, type World } from '../play/world';
import { QUARRY_SIZE, type FlowerMood, type QuarryAt } from './quarry';
import type { Seen } from './quarryScene';

const SHAPE = 'blush';
const COUNT = 20;
/** How wide the shoal is, and how fast it circles. */
const WIDE = { calm: 2.5, flees: 2.1, torn: 1.25 } as const;
const TURNS = { calm: 0.7, flees: 1.5, torn: 3.4 } as const;

export interface ShoalSeen extends Seen { /** Somebody took a bite. */ bitten(by: Fish): void }
export function makeShoal(w: World, [x, y]: Point, color: string): ShoalSeen {
  const { place, you } = w;
  const skin = dyed(SHAPE, color);
  const fishes = Array.from({ length: COUNT }, (_, i) => {
    const fish = makeFish(place.group, SHAPE, skin, QUARRY_SIZE.shoal * (0.85 + ((i * 7) % 10) * 0.03), color);
    // Spread evenly over a disc, each on a ring of its own.
    return { fish, r: Math.sqrt((i + 0.5) / COUNT), a: i * 2.39996, lag: (i % 5) * 0.13 };
  });
  const lamp = place.lamp(x, y, 0.9, color, 2.2, 2.6, { shine: 0.5, behind: 1.8 });
  const track = makeTrack();
  const middle = new THREE.Vector3(x, y, 0);
  let now: QuarryAt | undefined;
  let done = false;
  let [wide, turn, spin] = [WIDE.calm as number, 0, TURNS.calm as number];
  const mouthful = (by: Fish): void => {
    place.burst(middle.x, middle.y, color, 80, 7, 1.4);
    if (by === you) relish(w, color, true);
    else crunch({ place }, by, color, true);
  };
  return {
    p: middle,
    push(t, q) {
      if (done) return;
      now = q;
      track.push(t, q);
    },
    bitten: mouthful,
    caught(by) {
      if (done) return;
      done = true;
      mouthful(by);
      fishes.forEach((f) => (f.fish.root.visible = false));
      setLamp(lamp, 0, 0);
    },
    step(dt, t, show) {
      const q = done ? undefined : track.at(show);
      if (!q || !now) return void fishes.forEach((f) => (f.fish.root.visible = false));
      const mood = now.mood === 'torn' ? 'torn' : now.mood === 'flees' ? 'flees' : 'calm';
      const k = Math.min(1, dt * 3.5);
      wide += (WIDE[mood] - wide) * k;
      spin += (TURNS[mood] - spin) * k;
      turn += spin * dt;
      middle.set(q.x, q.y, 0);
      lamp.p.set(q.x, q.y, 0.9);
      const shown = Math.ceil(now.share * COUNT);
      fishes.forEach(({ fish, r, a, lag }, i) => {
        fish.root.visible = i < shown;
        if (i >= shown) return;
        const at = a + turn * (1.25 - r * 0.5);
        const reach = r * wide * (1 + Math.sin(t * 2.2 + a) * 0.08);
        // They go round like a wheel lying in the water: before and behind, and not only up and down.
        fish.root.position.set(q.x - q.vx * lag + Math.cos(at) * reach, q.y - q.vy * lag + Math.sin(a * 3 + t * 0.6) * r * wide * 0.62, Math.sin(at) * reach * 0.55);
        fish.v.set(q.vx - Math.sin(at) * spin * reach, q.vy);
        if (Math.abs(fish.v.x) > 0.25) fish.dir = Math.sign(fish.v.x);
        pose(fish, dt);
      });
    },
  };
}

/** The highest tube of the picture of a sponge: this high, and the sponge grows so that it stands on the seabed. */
const MOUTH = 0.86;
const AMBER = '#ffb13a';
export function makeSponge(w: World, [x, y]: Point) {
  const { place } = w;
  const foot = floorBelow(place.field, x, y) - 0.2;
  const tall = Math.max(3.4, Math.min(5.6, (y - foot) / MOUTH));
  const glow = { value: 0.4 };
  const mesh = new THREE.Mesh(relief(1, 0.3), seaMaterial({ map: tex('pitcher'), normals: tex('pitcher_n'), kind: 'relief', cut: true, sway: 0, wet: 0.5, thin: 0.3, glow }));
  place.group.add(mesh);
  const lamp = place.lamp(x, y, 1, AMBER, 1.2, 1.8, { shine: 0.5, behind: 1.5 });
  let shakes = 0;
  return {
    x, y,
    /** Something rushed in or out. */
    stir(near: boolean): void {
      shakes = 0.6;
      place.burst(x, y, AMBER, 40, 5, 1);
      if (near) sound.play('dash', { pitch: 1.3, gain: 0.4 });
    },
    step(dt: number, t: number, mood: FlowerMood): void {
      shakes = Math.max(0, shakes - dt);
      // It trembles a little as long as somebody hides in it.
      const tremble = shakes > 0 ? Math.sin(t * 40) * 0.16 * shakes : mood === 'fish' ? Math.sin(t * 22) * 0.018 : 0;
      mesh.position.set(x + tremble, y - tall * MOUTH, -0.9);
      mesh.scale.set(tall * 1.1 * (1 + Math.abs(tremble) * 0.3), tall, tall);
      glow.value = mood === 'fish' ? 0.9 + Math.sin(t * 5) * 0.25 : 0.35;
      setLamp(lamp, mood === 'fish' ? 3 : 1.1, mood === 'fish' ? 2.8 : 1.8);
    },
  };
}
