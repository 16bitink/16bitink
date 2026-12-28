/** Who lives in one region of the open sea. It comes to life when you come near for the first time. */
import type { BiomeName } from '../engine/biomes';
import { biomeOf } from '../engine/biomes';
import type { Place } from '../engine/place';
import type { LevelDef } from '../levels/types';
import { makePredators, makeShoal } from '../play/cast';
import { makeCoralHome, type CoralHome } from '../play/coral';
import { makeCrabs } from '../play/crabs';
import { drawIn, drift, openWay, placeAtSea, seek } from '../play/food';
import { makeFlyers } from '../play/flyers';
import { makeGoal, type Goal } from '../play/goals';
import { makeFrost } from '../play/icicles';
import { drawAway, hunt } from '../play/predators';
import { sign } from '../play/sign';
import { makeStingers } from '../play/stingers';
import { inSight, setLamp, type Predator, type Prey, type World } from '../play/world';
import { pose } from '../engine/fish';
import { makeGuests, type Guests } from './guests';
import { makeLandmark, type Landmark } from './landmark';
import { areaAt, CRABS, HOMES, HUNTERS, REGIONS, shareOf, STINGERS, STORIES, type Story } from './openSea';
import { SIGHTS } from './sights';
import { roomIn } from './wide';

/** Whoever is farther from you than this waits. */
const AWAKE = 48;
/** Bigger than this, a fish is heavy: it turns, and then not again for a while. */
const HEAVY = 1.8;
const TURN_EVERY = 2.4;
/** Big fish need room: together the small fish around you are about this long, and there are never fewer than a few. */
const CROWD = 15;
const FEW = 5;
/** And the really big ones need room to turn as well: fewer again. */
const ROOM = 24;
/** In a feeding frenzy there are more. */
const FRENZY = 1.4;
/** At most so many fish a second come for those you ate, in any water. Without it they stream into your mouth, and you grow up in minutes. */
const SUPPLY = 2.5;
/** The bigger seas have as much more room as their fish are bigger. */
const crowdOf = ([, most]: readonly [number, number], room: number): number => Math.max(FEW, Math.round(Math.min((CROWD * room) / most, ROOM * (room / most) ** 2)));
/** The last sea has tiny shoals and pearls to look at, so fewer big fish cross your view. */
const CALM = 0.7;
const crowdIn = (index: number, x: number, y: number): number => Math.round(crowdOf(areaAt(x, y).sizes, roomIn(index)) * (index === REGIONS.length - 1 ? CALM : 1));
/** The gentle animals over the water, against the small fish below them. Two of three are a little smaller than the biggest fish there, one is bigger. */
const FLYERS = [0.8, 0.95, 1.25] as const;

export interface RegionLife {
  readonly shoal: readonly Prey[];
  /** The hunters near you. */
  readonly near: readonly Predator[];
  readonly sights: readonly Landmark[];
  readonly guests: Guests | undefined;
  readonly story: { readonly def: Story; readonly goal: Goal } | undefined;
  readonly homes: ReadonlyMap<number, CoralHome>;
  /** Makes at once whatever is still to be made. */
  finish(): void;
  /** `here`: you are in this region, so its rare fish may show themselves. */
  step(w: World, dt: number, t: number, here: boolean, lose: () => void): void;
}

/** The same place with one region's look, whichever region you are in. */
export function viewOf(place: Place, name: BiomeName): Place {
  const lamp: Place['lamp'] = (x, y, z, color, power, halo, { always: _, ...look } = {}) => place.lamp(x, y, z, color, power, halo, look);
  return Object.create(place, { biome: { value: biomeOf(name) }, lamp: { value: lamp } }) as Place;
}

export function wakeRegion(w: World, index: number, has: { readonly stories: ReadonlySet<string>; night(): boolean; known(page: string): boolean }): RegionLife {
  const { biome, from, to, roofed } = REGIONS[index]!;
  const view = viewOf(w.place, biome);
  const level: LevelDef = { ...w.level, biome };
  const shoal: Prey[] = [];
  /** Those of the shoal that are in the water now. */
  let swims: readonly Prey[] = [];
  const hunters: Predator[] = [];
  const homes = new Map<number, CoralHome>();
  const sights: Landmark[] = [];
  let guests: Guests | undefined;
  let frost: ReturnType<typeof makeFrost> | undefined;
  let crabs: ReturnType<typeof makeCrabs> | undefined;
  let stingers: ReturnType<typeof makeStingers> | undefined;
  let flyers: ReturnType<typeof makeFlyers> | undefined;
  let story: RegionLife['story'];
  const def = STORIES.find((q) => q.region === index && !has.stories.has(q.id));

  // Made one after the other, a frame each. All at once would stop the picture for a moment.
  const todo: (() => void)[] = [
    () => {
      shoal.push(...makeShoal(view).map((f) => Object.assign(f, { page: `prey-${f.skin}` })));
      guests = makeGuests(w, view);
      for (const f of shoal) f.root.visible = false;
    },
    ...HUNTERS[index]!.map((one) => () => void hunters.push(...makePredators(view, { ...level, predators: [one] }).map((f) => Object.assign(f, { page: `hunter-${biome}` })))),
    () => void (frost = makeFrost(w, hunters)),
    ...SIGHTS.filter(({ at: [x] }) => x >= from && x < to).map((s) => () => void sights.push(makeLandmark(view, s))),
    () => void (crabs = makeCrabs(w, CRABS[index]!)),
    ...(roofed ? [] : [() => void (flyers = makeFlyers(w, { place: view, left: from + 4, right: to - 4, sizeAt: (i, x) => areaAt(x, 0).sizes[1] * FLYERS[i % 3]! }))]),
    ...(STINGERS[index]!.length ? [() => void (stingers = makeStingers(w, STINGERS[index]!))] : []),
    ...(def ? [() => void (story = { def, goal: makeGoal(view, { ...level, goal: def.goal, start: def.start }) })] : []),
    ...HOMES.flatMap(([x, y], i) => (x >= from && x < to ? [() => void homes.set(i, makeCoralHome(view, [x, y]))] : [])),
  ];
  const turned = new Map<Predator, { dir: number; wait: number }>();
  let near: readonly Predator[] = [];

  /** A big fish may not whip round. */
  function steady(f: Predator, dt: number): void {
    const was = turned.get(f) ?? { dir: f.dir, wait: 0 };
    was.wait -= dt;
    if (f.dir !== was.dir) {
      if (was.wait > 0) f.dir = was.dir;
      else {
        was.dir = f.dir;
        was.wait = TURN_EVERY;
      }
    }
    turned.set(f, was);
  }

  function light(f: Prey, on: boolean): void {
    f.root.visible = on;
    if (f.lamp) setLamp(f.lamp, on ? 0.8 : 0, on ? 1 : 0);
  }
  /** Lets fish come and go out of sight until there are as many as this water holds. */
  function fill(world: World): void {
    const p = world.you.root.position;
    const most = Math.min(shoal.length, Math.round(shareOf(index, p.x) * crowdIn(index, p.x, p.y) * ((world.feast ?? 1) > 1 ? FRENZY : 1)));
    if (swims.length > most) {
      const gone = swims.find((f) => f.caught === null && !inSight(world, f.root.position.x, f.root.position.y, f.size));
      if (!gone) return;
      light(gone, false);
      gone.gone = false;
      eaten.delete(gone);
      swims = swims.filter((f) => f !== gone);
    } else if (swims.length < most) {
      const next = shoal.find((f) => !swims.includes(f));
      if (!next || !placeAtSea(world, next)) return;
      light(next, true);
      swims = [...swims, next];
    }
  }
  const eaten = new Map<Prey, number>();
  /** For every one you ate another one comes, a little later. */
  function refill(world: World, dt: number): void {
    for (const f of swims) {
      if (!f.gone) continue;
      const left = (eaten.get(f) ?? swims.length / SUPPLY) - dt;
      eaten.set(f, left);
      if (left > 0 || !placeAtSea(world, f)) continue;
      eaten.delete(f);
      f.gone = false;
      light(f, true);
    }
  }

  let looked = 0;
  /** Fish that ended up behind rock, out of sight, come round to where you are. One is looked at each frame. */
  function gather(world: World): void {
    const f = swims[looked++ % Math.max(1, swims.length)];
    if (!f || f.gone || f.caught !== null || f.taker) return;
    const { x, y } = f.root.position;
    if (!inSight(world, x, y, f.size) && !openWay(world, x, y)) placeAtSea(world, f);
  }

  return {
    homes, sights,
    get shoal() {
      const here = swims.filter((f) => !f.gone);
      return guests?.fish.length ? [...here, ...guests.fish] : here;
    },
    get guests() {
      return guests;
    },
    get story() {
      return story;
    },
    finish() {
      while (todo.length) todo.shift()!();
      // You arrive in water that is already full of life.
      const { x, y } = w.you.root.position;
      for (let n = crowdIn(index, x, y) + swims.length; n > 0; n--) fill(w);
    },
    get near() {
      return near;
    },
    step(world, dt, t, here, lose) {
      todo.shift()?.();
      const { x } = world.you.root.position;
      // Near a border the fish of both regions swim together. Those you leave behind go once they are out of sight.
      fill(world);
      if (!here) guests?.part();
      if (swims.length || here || guests?.fish.length) {
        refill(world, dt);
        gather(world);
        if (here) guests?.step(dt, has.night(), has.known);
        for (const f of [...swims, ...(guests?.fish ?? [])]) {
          if (f.gone) continue;
          if (f.taker) drawAway(world, f, dt);
          else if (f.caught !== null) drawIn(world, f, dt);
          else {
            drift(world, f, dt, t);
            seek(world, f);
          }
          sign(world, f, dt);
          pose(f, dt);
        }
      }
      frost?.(dt, t);
      near = hunters.filter((f) => Math.abs(f.root.position.x - x) < AWAKE);
      for (const f of near) {
        if (f.caught !== null) drawIn(world, f, dt);
        else {
          hunt(world, f, dt, t, lose);
          if (f.size > HEAVY) steady(f, dt);
          if (f.away <= 0) seek(world, f);
        }
        sign(world, f, dt);
        pose(f, dt);
      }
      for (const s of sights) s.step(x, t);
      if (x < from - AWAKE || x > to + AWAKE) return;
      crabs?.(dt, lose);
      flyers?.(dt, t);
      stingers?.(dt, t);
      story?.goal.step(world, dt, t, lose);
      for (const h of homes.values()) h.step(dt, t);
    },
  };
}
