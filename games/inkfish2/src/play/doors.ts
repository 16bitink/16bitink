/** What closes a passage: crystals and knots to break, and stone doors that roll away. */
import * as THREE from 'three';
import type { Place } from '../engine/place';
import { makeStoneDoor } from '../engine/stone';
import { makeCrystal, makeCrystalStar, makeKnot } from '../engine/things';
import type { LevelDef } from '../levels/types';
import { NEVER } from '../logic/growth';
import type { Door } from './world';

export const EXIT_COLOR = '#ffab14';
const GATE_COLOR = '#5ff0e0';
const KNOT_COLOR = '#ff9a2a';
/** Crystals that take two friends. */
export const PAIR_COLOR = '#fff1c4';
const PETAL_COLOR = '#ffc27a';
const CRYSTAL_COLORS = ['#46e6ff', '#ff5fc8', '#a58bff', '#6dffc0'] as const;

/** Its petals are put up later, once the pictures of its region are there: see `sea/petals.ts`. */
function petalDoor(place: Place, c: LevelDef['crystals'][number]): Door {
  const mesh = new THREE.Group();
  mesh.position.set(c.x, c.y, 0);
  place.group.add(mesh);
  return { ...c, color: PETAL_COLOR, look: 'petals', hint: 'No fish is strong enough for these petals. They open by themselves. Wait here for the next thump!', mesh, hit: { value: 0 }, lamp: place.lamp(c.x, c.y, 1.6, PETAL_COLOR, 2, 2.6, { shine: 0.4 }), broken: false };
}
export function makeDoors(place: Place, level: LevelDef): Door[] {
  const free = (x: number, y: number): boolean => place.field.solid(x, y) > 0.2;
  return level.crystals.map((c, i) => {
    if (c.petals) return petalDoor(place, c);
    // Too hard for you at any size: something bigger has to break it.
    const knot = c.need > NEVER && place.biome.rock.side === 'bark';
    const color = c.pair ? PAIR_COLOR : c.exit ? EXIT_COLOR : knot ? KNOT_COLOR : CRYSTAL_COLORS[i % 4]!;
    const reach = c.r * 1.5;
    const sideways = free(c.x - reach, c.y) || free(c.x + reach, c.y);
    const upright = free(c.x, c.y - reach) || free(c.x, c.y + reach);
    const made = knot ? makeKnot(place.group, c, place.biome.rock.side, color, place.rnd) : sideways && upright && c.need > NEVER ? makeCrystalStar(place.group, c, color, place.rnd) : makeCrystal(place.group, c, sideways, color, place.rnd);
    return { ...c, color, look: knot ? 'knot' : 'crystal', mesh: made.mesh, hit: made.hit, lamp: place.lamp(c.x, c.y, 0.8, color, 2.6, 2.8, { shine: 0.5 }), broken: false };
  });
}
/** Round stone doors. Each rolls into the thicker rock beside its passage. */
export function makeGates(place: Place, level: LevelDef, hintOf?: (door: number) => string): Door[] {
  const { solid } = place.field;
  return (level.gates ?? []).map(({ x, y, r }, i): Door => {
    const across = Math.max(solid(x - r * 1.5, y), solid(x + r * 1.5, y)) > Math.max(solid(x, y - r * 1.5), solid(x, y + r * 1.5));
    const deep = r * 2.2;
    const [ux, uy] = across ? [0, solid(x, y + deep) < solid(x, y - deep) ? 1 : -1] : [solid(x + deep, y) < solid(x - deep, y) ? 1 : -1, 0];
    const { root, hit, roll } = makeStoneDoor(place.group, x, y, r, ux, uy);
    return { x, y, r, need: Infinity, look: 'gate', ...(hintOf ? { hint: hintOf(i) } : {}), color: GATE_COLOR, mesh: root, hit, roll, lamp: place.lamp(x, y, 1.4, GATE_COLOR, 1.6, 1.8, { shine: 0.4 }), broken: false };
  });
}
