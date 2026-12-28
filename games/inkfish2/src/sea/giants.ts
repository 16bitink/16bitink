/** The giants of the open sea. Each sleeps in its own water until you wake it at its light, and gives you something for good. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Lamp } from '../engine/glow';
import { disposeGroup, type Place } from '../engine/place';
import { makeGate } from '../engine/things';
import type { LevelDef } from '../levels/types';
import { makeDoors } from '../play/doors';
import { makeBoss, type Giant } from '../play/giant';
import { makeIcicles, type Icicles } from '../play/icicles';
import { setLamp, type Door, type World } from '../play/world';
import { makeBlockDoors } from '../play/warden';
import { makeFarewell, type Farewell } from './farewell';
import { makeEelHunt } from './fights/eelHunt';
import { makeIceRide } from './fights/iceRide';
import { makeStoneFeast } from './fights/stoneFeast';
import { LAIRS, type BossId, type Lair } from './lairs';
import { viewOf } from './region';
import { REGIONS } from './openSea';

const GOLD = '#ffc85a';
const RING = 1.5;
/** You stay in the light this long to wake it, in seconds, so nobody starts a fight by swimming past. */
const STAY = 1.3;
/** This far out of its water, you have left the fight. */
const AWAY = 26;
/** A light is made when you come this near, and hunters stay this far out of the fight. */
const NEAR = 60;
const CLEAR = 4;

export interface Fight { readonly lair: Lair; readonly giant: Giant; readonly won: boolean; /** Nobody swims through it, until it turns into light. */ readonly solid: boolean }
export interface Giants {
  readonly fight: Fight | undefined;
  /** `awake`: the pictures of that region are here. */
  step(dt: number, t: number, awake: (region: number) => boolean, lose: () => void): void;
  /** You are gone: it sleeps again. */
  end(): void;
}
interface Running extends Fight { won: boolean; solid: boolean; readonly group: THREE.Group; readonly lamps: Set<Lamp>; readonly doors: readonly Door[]; readonly world: World; readonly icicles: Icicles | undefined; farewell?: Farewell }

/** The same world with the giant's own rules and place in it. All else is read from the real one and written to it. */
const inLair = (w: World, level: LevelDef, place: Place): World => new Proxy(w, {
  get: (real, key) => (key === 'level' ? level : key === 'place' ? place : Reflect.get(real, key)),
  set: (real, key, value) => Reflect.set(real, key, value),
});

export function makeGiants(w: World, doors: Door[], beaten: ReadonlySet<BossId>, on: { won(lair: Lair): void }): Giants {
  const lights = new Map<BossId, { readonly gate: ReturnType<typeof makeGate>; readonly lamp: Lamp }>();
  let stayed = 0;
  let told: BossId | undefined;
  let running: Running | undefined;

  function start(lair: Lair): void {
    const { biome } = REGIONS[lair.region]!;
    const group = new THREE.Group();
    const lamps = new Set<Lamp>();
    w.place.group.add(group);
    const near = viewOf(w.place, biome);
    const place = Object.create(near, {
      group: { value: group },
      lamp: { value: (...a: Parameters<Place['lamp']>) => {
        const l = near.lamp(...a);
        lamps.add(l);
        return l;
      } },
    }) as Place;
    const level: LevelDef = { ...w.level, biome, goal: { kind: 'giant', hits: lair.count }, full: 3, crystals: lair.crystals ?? [], icicles: lair.icicles ?? [], drops: lair.drops ?? [], gates: [] };
    const made = [...makeDoors(place, level), ...makeBlockDoors(place, level)];
    doors.push(...made);
    const world = inLair(w, level, place);
    const icicles = lair.icicles ? makeIcicles(world, true) : undefined;
    const makers: Readonly<Record<BossId, () => Giant>> = {
      reefback: () => makeBoss(place, lair.arena),
      oldeel: () => makeEelHunt(place, lair.count),
      hailback: () => makeIceRide(place, lair, icicles),
      warden: () => makeStoneFeast(place, level, lair),
    };
    const giant = makers[lair.id]();
    icicles?.watch((x, y) => giant.strike?.(world, x, y) ?? false);
    running = { lair, giant, group, lamps, doors: made, world, icicles, won: false, solid: true };
    for (const d of made) w.place.burst(d.x, d.y, d.color, 30, 5, 1.2);
    w.place.ring(...lair.wake, GOLD, 9);
    w.kick = 0.3;
    w.safe = Math.max(w.safe, 2);
    sound.play('growl', { pitch: 0.8 });
    w.changed();
  }
  function end(): void {
    if (!running) return;
    const { group, lamps, doors: mine } = running;
    running = undefined;
    const gone = new Set(mine);
    doors.splice(0, doors.length, ...doors.filter((d) => !gone.has(d)));
    w.place.douse(lamps);
    disposeGroup(group);
    w.changed();
  }

  /** The light over a sleeping giant. */
  function light(lair: Lair, dt: number, t: number): void {
    const p = w.you.root.position;
    const [x, y] = lair.wake;
    let l = lights.get(lair.id);
    if (!l) {
      l = { gate: makeGate(w.place.group, x, y, RING, GOLD), lamp: w.place.lamp(x, y, 0.4, GOLD, 0, 0, { shine: 0.6 }) };
      lights.set(lair.id, l);
    }
    const shows = !running && !beaten.has(lair.id);
    l.gate.mesh.visible = shows;
    const inside = shows && w.air <= 0 && w.steering && Math.hypot(p.x - x, p.y - y) < RING + w.you.size * 0.6;
    const strong = w.step >= lair.need;
    if (inside) stayed = strong ? stayed + dt : 0;
    else if (told === lair.id) {
      told = undefined;
      stayed = 0;
    }
    l.gate.open.value = !strong ? 0.15 : 0.4 + 0.15 * Math.sin(t * 2) + (inside ? (stayed / STAY) * 0.8 : 0);
    setLamp(l.lamp, shows ? 1 + l.gate.open.value * 3 : 0, shows ? 1.6 + l.gate.open.value * 2 : 0);
    if (!inside) return;
    if (told !== lair.id) w.say(strong ? `Stay in the light to wake ${lair.the}!` : `${lair.name} sleeps here. Come back at size ${lair.need}.`, 3.5);
    told = lair.id;
    if (stayed < STAY) return;
    stayed = 0;
    start(lair);
  }

  /** Hunters leave the water of the fight. */
  function clear({ left, right, low, high }: Lair['arena']): void {
    for (const f of w.predators) {
      const q = f.root.position;
      const inside = q.x > left - CLEAR && q.x < right + CLEAR && q.y > low - CLEAR && q.y < high + CLEAR;
      if (f.away > 0) f.away = Math.max(f.away, inside ? 2 : 0.01);
      else if (inside && f.caught === null) {
        f.away = 2;
        f.root.visible = false;
        f.quarry = undefined;
        if (f.lamp) setLamp(f.lamp, 0, 0);
        w.place.burst(q.x, q.y, '#dff8ff', 40, 4, 1.1);
      }
    }
  }
  /** Crystals, blocks, plates and icicles fall apart, so nothing stands in your way or looks as if it still did something. */
  function clearAway({ group, giant, doors: mine, lamps }: Running): void {
    for (const thing of group.children) {
      if (thing === giant.fish.root || !thing.visible) continue;
      thing.visible = false;
      const { x, y } = thing.position;
      if (x || y) w.place.burst(x, y, GOLD, 40, 6, 1.3);
    }
    for (const d of mine) {
      d.broken = true;
      d.mesh.visible = false;
    }
    w.place.douse(new Set([...lamps].filter((l) => l !== giant.fish.lamp)));
  }
  function fight(r: Running, dt: number, t: number, lose: () => void): void {
    const { arena } = r.lair;
    const p = w.you.root.position;
    clear(arena);
    if (r.won) {
      r.farewell ??= makeFarewell(w, r.giant.fish, r.giant.long);
      r.solid = r.farewell.solid;
      if (r.farewell.step(dt, t)) end();
      return;
    }
    r.icicles?.step(dt, t, lose);
    r.giant.step(r.world, dt, t, lose);
    if (r.giant.hits >= r.lair.count) {
      r.won = true;
      clearAway(r);
      r.giant.fish.mark.value.set(GOLD);
      r.giant.fish.lamp?.color.set(GOLD);
      on.won(r.lair);
      return;
    }
    if (p.x > arena.left - AWAY && p.x < arena.right + AWAY && p.y > arena.low - AWAY && p.y < arena.high + AWAY) return;
    end();
    w.say(`${r.lair.name} goes back to sleep. You can wake it again.`, 4);
  }

  return {
    get fight() {
      return running;
    },
    end,
    step(dt, t, awake, lose) {
      const { x } = w.you.root.position;
      for (const lair of LAIRS) if (awake(lair.region) && Math.abs(lair.wake[0] - x) < NEAR) light(lair, dt, t);
      if (running) fight(running, dt, t, lose);
    },
  };
}
