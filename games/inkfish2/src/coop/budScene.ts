/** Night buds on screen: folded in the dark, wide open in lantern light, and golden once a friend has woken them. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { PLANT_LOOK, plantMaterial, relief } from '../engine/place';
import { makeGate } from '../engine/things';
import { floorBelow, roofAbove } from '../levels/field';
import type { Point } from '../levels/types';
import { setLamp, type World } from '../play/world';
import { litBy, SHINES } from './buds';
import type { CoopLevel } from './levels';
import type { Spot } from './light';
import { PASS } from './locks';
import type { Mark } from './scene';
import type { TeamView } from './team';

const NIGHT = '#b48cff';
const DAY = '#ffd76a';
const ASLEEP = new THREE.Color('#6a55ff');
const AWAKE = new THREE.Color('#ffffff');
const WIDE = 2.3;
/** A bud this near to the ground stands on it. The others hang from a vine. */
const STANDS = 3.4;
/** A vine with nothing above it comes out of the leaves of the forest, out of sight. */
const VINE = 16;
const TELL_AGAIN = 6;
const AT_IT = 4;

export interface Lantern extends Spot { readonly mine: boolean; readonly lantern: boolean }
export interface BudScene {
  hear(v: TeamView, was: TeamView | null): void;
  /** `crew`: everybody who is free, you too. */
  step(dt: number, t: number, crew: readonly Lantern[], now: TeamView | null): void;
  marks(now: TeamView | null): readonly Mark[];
}
/** A thin stalk that sways a little out of line, from the bud to what holds it. */
function makeStalk([x, y]: Point, to: number): THREE.Mesh {
  const n = 6;
  const bend = (k: number): number => Math.sin(k * Math.PI) * 0.35 * Math.sin(x * 3.1);
  const path = new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(x + bend(i / n), y + ((to - y) * i) / n, -0.75)));
  return new THREE.Mesh(new THREE.TubeGeometry(path, 24, 0.07, 6), new THREE.MeshBasicMaterial({ color: '#2f5a2c' }));
}

export function makeBudScene(w: World, level: CoopLevel): BudScene {
  const { place, you } = w;
  const { group, field, biome } = place;
  const { plant, shine } = biome.flower;
  const buds = (level.gates ?? []).flatMap(({ buds: at }, door) => (at ?? []).map((spot, i) => {
    const [x, y] = spot;
    const floor = floorBelow(field, x, y);
    const stands = y - floor < STANDS;
    const roof = roofAbove(field, x, y);
    const glow = { value: 0.2 };
    const skin = plantMaterial(plant, glow) as THREE.MeshLambertMaterial;
    const mesh = new THREE.Mesh(relief(...PLANT_LOOK[plant].shape), skin);
    mesh.position.set(x, y + (stands ? -0.9 : 0.9), -0.7);
    // Hanging ones look down.
    mesh.rotation.z = stands ? 0 : Math.PI;
    group.add(mesh, makeStalk(spot, stands ? floor - 0.3 : Math.min(Number.isFinite(roof) ? roof + 0.3 : Infinity, y + VINE)));
    return { door, i, at: spot, mesh, skin, glow, open: 0, ring: makeGate(group, x, y, 1.25, NIGHT), lamp: place.lamp(x, y, 1, NIGHT, 1.6, 2, { shine: 0.6, behind: 1.5 }) };
  }));
  const isAwake = (v: TeamView | null, o: (typeof buds)[number]): boolean => v?.puzzles[o.door]?.order.includes(o.i) ?? false;
  let sayIn = 0;
  return {
    hear(v, was) {
      if (!was) return;
      for (const o of buds) {
        if (!isAwake(v, o) || isAwake(was, o)) continue;
        place.burst(...o.at, DAY, 90, 7, 1.4);
        place.ring(...o.at, DAY, 4);
        sound.play('lantern');
        const left = level.gates![o.door]!.buds!.length - v.puzzles[o.door]!.at;
        if (left > 0) w.say(`A bud is awake! ${left} to go.`, 2.5);
      }
    },
    step(dt, t, crew, now) {
      sayIn -= dt;
      const lanterns = crew.filter((c) => c.lantern);
      for (const o of buds) {
        const awake = isAwake(now, o);
        const lit = !awake && lanterns.some((c) => litBy(field.solid, c, o.at));
        o.open += ((awake || lit ? 1 : 0) - o.open) * Math.min(1, dt * 4);
        o.mesh.scale.set(WIDE * (0.3 + o.open * 0.7), WIDE * (0.85 + o.open * 0.15), WIDE);
        o.skin.color.copy(ASLEEP).lerp(AWAKE, o.open);
        o.glow.value = awake ? shine : 0.2 + o.open * 0.6;
        o.lamp.color.set(awake || lit ? DAY : NIGHT);
        setLamp(o.lamp, awake ? 3.6 : 1.5 + o.open * 2 + Math.sin(t * 2 + o.i) * 0.2, awake ? 3.6 : 2 + o.open * 1.4);
        o.ring.open.value = awake ? 0.12 : 0.22 + o.open * 0.4;
        if (awake || sayIn > 0) continue;
        const far = Math.hypot(you.root.position.x - o.at[0], you.root.position.y - o.at[1]) - you.size;
        const mine = crew.some((c) => c.mine && c.lantern);
        if (far > (lit && mine ? SHINES : AT_IT)) continue;
        sayIn = TELL_AGAIN;
        w.say(mine ? 'It opens in your light. Stay here, and let a friend touch it!' : lit ? 'It is open. Touch it now!' : 'A night bud. It only opens in lantern light.', 3);
      }
    },
    marks: (now) => buds.filter((o) => (now?.gates[o.door] ?? 0) < PASS && !isAwake(now, o)).map((o): Mark => ({ at: o.at, color: NIGHT })),
  };
}
