import { sound } from '../audio/sound';
import { makeBlock, makePlate, type Plate } from '../engine/stone';
import { pose } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { floorBelow } from '../levels/field';
import type { Drop, LevelDef, Point } from '../levels/types';
import { arenaOf } from '../logic/hailback';
import { makeCharger } from './charger';
import { makeBeast, type Giant } from './giant';
import { isFull, setLamp, type Door, type World } from './world';

/** The Warden guards the heart of the city. Blocks hang over its hall: a plate loosens one, and it falls when the Warden swims below. */
const SIZE = 3;
const LONG = 1.6;
const HALF = 1.7;
const AQUA = '#46ffe8';
const GOLD = '#ffc85a';
/** A loose block waits this long for the Warden, then it locks again. Long enough to lure it there: never a test of timing. */
const LOOSE = 12;
const FALL = 34;
/** It lies on the ground this long, and rises this fast. */
const LIES = 4;
const RISE = 2.6;
const TOUCH = 1.1;
const DAZED = 3.2;

type BlockState = 'hangs' | 'loose' | 'falls' | 'lies' | 'rises';
interface Block { readonly drop: Drop; readonly door: Door; readonly plate: Plate; readonly lamp: Lamp; readonly glow: { value: number }; readonly floor: number; state: BlockState; left: number; speed: number }

/** The blocks as things you cannot swim through. Their place moves with the stone. */
export function makeBlockDoors(place: Place, level: LevelDef): Door[] {
  return (level.drops ?? []).map(({ x, y }): Door => {
    const { root, glow } = makeBlock(place.group, x, y, HALF);
    return { x, get y() { return root.position.y; }, r: HALF, need: Infinity, look: 'block', color: GOLD, mesh: root, hit: glow, lamp: place.lamp(x, y - 1, 1.4, GOLD, 0, 0), broken: false };
  });
}

export interface Warden extends Giant {
  /** The blocks that hang ready, by their plates. Empty while one is loose. */
  ready(): readonly Point[];
}

export function makeWarden(place: Place, level: LevelDef): Warden {
  const arena = arenaOf(level, place.field);
  const f = makeBeast(place, SIZE, arena.right, -6);
  const awake = f.base;
  const q = f.root.position;
  const charger = makeCharger(place, f, arena);
  let mood: 'away' | 'fight' | 'rest' = 'away';
  let hits = 0;
  let blocks: readonly Block[] | undefined;

  const gather = (w: World): readonly Block[] => w.doors.filter((d) => d.look === 'block').map((door, i) => {
    const drop = level.drops![i]!;
    const [px, py] = drop.plate;
    return { drop, door, plate: makePlate(place.group, px, py), lamp: place.lamp(px, py, 0.3, AQUA, 0, 0, { shine: 0.5, behind: 1.6 }), glow: door.hit, floor: floorBelow(place.field, drop.x, drop.y - 2) + HALF * 0.85, state: 'hangs', left: 0, speed: 0 };
  });
  const under = (b: Block): boolean => Math.abs(q.x - b.drop.x) < SIZE * LONG && q.y < b.door.y;

  function land(w: World, b: Block): void {
    b.state = 'lies';
    b.left = LIES;
    place.burst(b.drop.x, b.floor, '#cdbb94', 70, 8, 1.6);
    sound.play('shatter', { pitch: 0.5 });
    w.kick = 0.35;
  }

  function hit(w: World, b: Block): void {
    hits++;
    b.speed *= 0.4;
    place.burst(q.x, q.y + 1, '#cdbb94', 130, 11, 1.9);
    place.burst(q.x, q.y, '#ff9a3a', 60, 8, 1.4);
    sound.play('shatter', { pitch: 0.6 });
    f.flash = 1;
    w.hold = 0.1;
    w.kick = 0.5;
    w.changed();
    if (level.goal.kind === 'giant' && hits >= level.goal.hits) {
      w.say('The Warden goes back to sleep. The city is safe!', 5);
      mood = 'rest';
      return;
    }
    w.say(hits === 1 ? 'Right on its back! Again!' : 'One more to go!');
    f.stun = DAZED;
    charger.go('dazed', DAZED);
  }

  /** A fallen block is stone again only once you are out from under it, so it never presses you into the ground. */
  function clear(w: World, b: Block): void {
    const p = w.you.root.position;
    if (b.door.broken && Math.hypot(p.x - b.door.x, p.y - b.door.y) > HALF + w.you.size) b.door.broken = false;
  }

  function stepBlock(w: World, b: Block, dt: number): void {
    const { root, lit } = b.plate;
    const p = w.you.root.position;
    const y = b.door.mesh.position;
    const live = mood === 'fight';
    lit.value += ((b.state === 'hangs' ? 0 : 1) - lit.value) * Math.min(1, dt * 5);
    b.lamp.color.set(b.state === 'hangs' ? AQUA : GOLD);
    setLamp(b.lamp, live ? 2 : 0.6, live ? 2.2 : 0.8);
    b.glow.value += ((b.state === 'loose' ? 1 : 0) - b.glow.value) * Math.min(1, dt * 6);
    setLamp(b.door.lamp, b.glow.value * 3, b.glow.value * 3);
    if (b.state === 'hangs') {
      if (!live || w.air > 0 || Math.hypot(p.x - root.position.x, p.y - root.position.y) > TOUCH + w.you.size) return;
      b.state = 'loose';
      b.left = LOOSE;
      place.ring(root.position.x, root.position.y, GOLD, 3.4);
      sound.play('lantern');
      w.say('The block is loose! Lure the Warden under it.');
    } else if (b.state === 'loose') {
      y.x = b.drop.x + Math.sin(b.left * 50) * 0.04;
      if (live && under(b)) {
        b.state = 'falls';
        b.speed = 6;
        b.door.broken = true;
      } else if ((b.left -= dt) <= 0) b.state = 'hangs';
    } else if (b.state === 'falls') {
      b.speed += FALL * dt;
      const before = y.y;
      y.y = Math.max(b.floor, y.y - b.speed * dt);
      const back = q.y + SIZE * 0.6;
      if (live && charger.mood !== 'dazed' && before >= back && y.y <= back + 1 && Math.abs(q.x - b.drop.x) < SIZE * LONG + HALF) hit(w, b);
      if (y.y <= b.floor) land(w, b);
    } else if (b.state === 'lies') {
      clear(w, b);
      if ((b.left -= dt) <= 0) b.state = 'rises';
    } else {
      clear(w, b);
      y.y = Math.min(b.drop.y, y.y + RISE * dt);
      if (y.y >= b.drop.y) b.state = 'hangs';
    }
  }

  return {
    fish: f,
    get hits() {
      return hits;
    },
    ready: () => (blocks?.some((b) => b.state === 'loose' || b.state === 'falls') ? [] : (blocks ?? []).filter((b) => b.state === 'hangs').map((b) => b.drop.plate)),
    step(w, dt, t, lose) {
      blocks ??= gather(w);
      const p = w.you.root.position;
      if (mood === 'away' && isFull(w) && !w.pending) {
        q.x = p.x - arena.left > arena.right - p.x ? arena.left : arena.right;
        w.say('The Warden wakes! Touch a plate, then lead it under the loose block.', 6);
        mood = 'fight';
        charger.go('circle', 3.5);
      }
      f.root.visible = mood !== 'away';
      if (mood === 'fight') charger.step(w, dt, t, lose);
      else if (mood === 'rest') {
        // It sinks to the ground and its cracks go dark.
        f.v.set(0, 0);
        const bed = floorBelow(place.field, q.x, q.y) + SIZE * 0.62;
        q.y += (bed - q.y) * Math.min(1, dt * 0.8);
        f.base += (awake * 0.06 - f.base) * Math.min(1, dt * 0.7);
      }
      if (f.lamp) f.lamp.power = mood === 'fight' ? 3 : mood === 'rest' ? 0.4 : 0;
      blocks.forEach((b) => stepBlock(w, b, dt));
      pose(f, dt);
    },
  };
}
