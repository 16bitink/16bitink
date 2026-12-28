/** Who and what a stretch of sea starts with. */
import { makeFish, PREY_COLORS } from '../engine/fish';
import type { Place } from '../engine/place';
import { makePearl, makeSpring } from '../engine/things';
import { floorBelow } from '../levels/field';
import type { LevelDef } from '../levels/types';
import { IN_PLACE } from '../logic/aside';
import { CALM as UNAFRAID } from '../logic/flee';
import { SLEEPING } from '../logic/statue';
import { haloOf } from './predators';
import type { PearlThing, Predator, Prey } from './world';

const SHOAL = 18;

export function makePearls(place: Place, level: LevelDef, had: readonly number[]): PearlThing[] {
  return level.pearls.map(([x, y], i) => {
    const { mesh, lit } = makePearl(place.group, x, y, 0.34);
    // One you found on an earlier visit is a faint ghost: it can be taken again, but it is already yours.
    lit.value = had.includes(i) ? 0.45 : 1;
    return { x, y, mesh, lamp: place.lamp(x, y, 0.8, '#fff0c8', had.includes(i) ? 1 : 2.6, had.includes(i) ? 1.2 : 2.4, { behind: 1.2, shine: 0.6 }), taken: false };
  });
}
export function makePredators(place: Place, level: LevelDef): Predator[] {
  return level.predators.map((d, i) => {
    const color = d.marked ? '#ff2fc0' : '#ff5a1c';
    const f = makeFish(place.group, place.biome.hunter, place.biome.hunter, d.size, color);
    f.root.position.set(d.x, d.y, 0);
    f.dir = i % 2 ? 1 : -1;
    f.speed = 1.1;
    f.bob = i * 2;
    f.lamp = place.lamp(d.x, d.y, 0.9, color, 1.9, haloOf(d.size) * (d.marked ? 1.4 : 1), { shine: d.marked ? 0.8 : 0.35, behind: 2.4 });
    if (d.marked) f.mark.value.set('#ff5fd8');
    return Object.assign(f, { home: { x: d.x, y: d.y }, marked: d.marked ?? false, away: 0, eaten: false, frozen: 0, ...(d.asleep ? { statue: SLEEPING } : {}) });
  });
}
export function makeShoal(place: Place): Prey[] {
  return Array.from({ length: SHOAL }, (_, i) => {
    const { shape, skins } = place.biome.prey;
    const skin = skins[i % 3]!;
    const f = makeFish(place.group, shape, skin, 0.2, PREY_COLORS[skin]);
    f.lamp = place.lamp(0, 0, 0, PREY_COLORS[skin], 0.8, 1, { shine: 0.7, behind: 1.7 });
    f.dim = 0.65;
    return Object.assign(f, { skin, nerve: UNAFRAID, aside: IN_PLACE });
  });
}

/** The bubble springs, each with a light at its foot. */
export function makeSprings(place: Place, level: LevelDef): void {
  for (const s of level.springs ?? []) {
    const foot = floorBelow(place.field, s.x, s.y + 4);
    makeSpring(place.group, s.x, foot, s.half, level.surface);
    place.lamp(s.x, foot + 0.8, 0.6, '#8dffe6', 3, 3.6, { shine: 0.6 });
    place.lamp(s.x, level.surface - 1, 0.4, '#c8fff2', 1.4, 2.6, { shine: 0.35 });
  }
}
