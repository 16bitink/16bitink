/** The Hailback of the open sea: it glides to and fro under a load of ice. Ride along over its back and knock the ice off, piece by piece. */
import * as THREE from 'three';
import { sound } from '../../audio/sound';
import { pose } from '../../engine/fish';
import type { Place } from '../../engine/place';
import { makeCrystalStar } from '../../engine/things';
import { bodyRadius } from '../../logic/growth';
import { glide } from '../../logic/seaFights';
import { makeBeast, bites, type Giant } from '../../play/giant';
import type { Icicles } from '../../play/icicles';
import { bitten, keepOut, setLamp, type World } from '../../play/world';
import type { Lair } from '../lairs';

const ICE = '#6df0e6';
/** The ice on its back, from tail to brow, for a giant of size 1. */
const LOAD: readonly (readonly [x: number, y: number])[] = [[-0.62, 0.42], [-0.22, 0.54], [0.18, 0.64], [0.56, 0.68], [0.95, 0.62]];
const LUMP = 0.2;
/** The spikes of a crystal have one length, so a lump is made this big and then drawn smaller. */
const MADE = 1.2;
const DRAWN = 0.17;
const PACE = 3.2;
/** Each piece less makes it faster. */
const LIGHTER = 0.45;
/** After a piece it shakes itself this long, and the icicles over you come down. */
const SHAKES = 1.5;
const HAIL = 7;
const THROWN = 8;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeIceRide(place: Place, { arena, size = 3.4 }: Lair, icicles: Icicles | undefined): Giant {
  const f = makeBeast(place, size, arena.right, arena.low);
  const q = f.root.position;
  const load = LOAD.map(([x, y]) => {
    const { mesh, hit } = makeCrystalStar(f.inner, { x, y, r: MADE, need: 99 }, ICE, place.rnd);
    mesh.position.z = 0.15;
    mesh.scale.setScalar(DRAWN);
    return { mesh, hit, on: true, lamp: place.lamp(0, 0, 1, ICE, 0, 0, { shine: 0.5 }) };
  });
  const at = new THREE.Vector3();
  let hits = 0;
  let begun = false;
  let shaking = 0;
  let course = -1;
  let close = 0;

  function knock(w: World, piece: (typeof load)[number]): void {
    const { you } = w;
    const p = you.root.position;
    piece.on = false;
    piece.mesh.visible = false;
    setLamp(piece.lamp, 0, 0);
    hits++;
    shaking = SHAKES;
    you.chomp = you.flash = 1;
    you.v.set((Math.sign(p.x - at.x) || 1) * THROWN, 4);
    place.burst(at.x, at.y, ICE, 110, 10, 1.7);
    place.burst(at.x, at.y, '#ffffff', 40, 7, 1.3);
    sound.play('shatter', { pitch: 0.8 + hits * 0.1 });
    w.hold = 0.08;
    w.kick = 0.35;
    w.safe = Math.max(w.safe, 0.9);
    if (hits < load.length) {
      icicles?.rattle(p.x, HAIL);
      w.say(hits === 1 ? 'It shakes! Watch out for the icicles above you.' : hits === load.length - 1 ? 'Only one piece left!' : 'Ice knocked off! Catch up with it.');
    }
    w.changed();
  }

  return {
    fish: f,
    get hits() {
      return hits;
    },
    // An icicle just breaks on its back.
    strike: (_w, x, y) => Math.abs(x - q.x) < size * 1.7 && Math.abs(y - q.y) < size * 0.7,
    step(w, dt, t, lose) {
      const p = w.you.root.position;
      if (!begun) {
        begun = true;
        course = p.x > (arena.left + arena.right) / 2 ? 1 : -1;
        q.x = course > 0 ? arena.left : arena.right;
        f.dir = course;
        w.say('The Hailback is awake! Swim over its back and knock the ice off.', 6);
      }
      shaking = Math.max(0, shaking - dt);
      course = glide(course, q.x, arena.left, arena.right);
      const pace = shaking > 0 ? 0.4 : PACE + hits * LIGHTER;
      f.v.x += (course * pace - f.v.x) * Math.min(1, dt * 1.4);
      f.v.y = (arena.low + 0.4 + Math.sin(t * 0.7) * 0.5 - q.y) * 0.8;
      if (Math.abs(f.v.x) > 0.3) f.dir = Math.sign(f.v.x);
      q.x += f.v.x * dt;
      q.y += f.v.y * dt;
      keepOut(w, f, true);
      // It only snaps at what swims right before its mouth.
      const ahead = (p.x - q.x) * f.dir;
      close = ahead > size * 1.2 && ahead < size * 3 && Math.abs(p.y - q.y) < size * 0.7 ? close + dt : 0;
      f.want = Math.min(1, close * 1.4);
      if (close > 0.7 && bites(w, f, 0.6)) bitten(w, f, lose);
      pose(f, dt);
      f.root.rotation.x = shaking > 0 && !CALM ? Math.sin(t * 24) * 0.2 * (shaking / SHAKES) : 0;
      f.root.updateMatrixWorld(true);
      for (const piece of load) {
        if (!piece.on) continue;
        piece.hit.value = 0.25 + 0.2 * Math.sin(t * 3);
        piece.mesh.getWorldPosition(at);
        piece.lamp.p.set(at.x, at.y, 1.2);
        setLamp(piece.lamp, 1.6, 1.6);
        if (shaking > 0 || w.air > 0 || Math.hypot(p.x - at.x, p.y - at.y) > LUMP * size + bodyRadius(w.you.size) + 0.55) continue;
        knock(w, piece);
      }
    },
  };
}
