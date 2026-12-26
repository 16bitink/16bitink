/** The small fish and the hunters of a shared sea on this screen. The host moves them; here they only swim smoothly and get pulled into mouths. */
import { makeFish, pose, PREY_COLORS, type Fish } from '../engine/fish';
import type { Place } from '../engine/place';
import { crunch, pullIn, seek } from '../play/food';
import { haloOf } from '../play/predators';
import { sign } from '../play/sign';
import { setLamp, type World } from '../play/world';
import type { HunterAt, Morsel } from './messages';
import { makeTrack, type Track } from './motion';
import { HUNTER_SIZE } from './rules';

/** With no word from the host about your bite, the fish is back after this many seconds. */
const DOUBT = 1.2;

interface Thing {
  readonly fish: Fish;
  readonly track: Track;
  readonly glow: readonly [power: number, halo: number];
  /** Which life of this fish is on screen, and the newest one heard of. */
  turn: number;
  next: number;
  /** Who is swallowing it. */
  by?: Fish | undefined;
  /** Eaten here, and waiting for the host to put it somewhere else. */
  hidden: number;
  away: boolean;
  want: number;
}
export interface Shoal {
  readonly things: readonly Thing[];
  /** `half`: only every second one is told, from 0 or from 1. */
  hear(all: readonly (Morsel | HunterAt)[], t: number, half?: 0 | 1 | null): void;
  /** Somebody else ate number `i` in its life `turn`. */
  taken(i: number, turn: number, by: Fish): void;
  /** `bit` is told about each one you bite, `ate` about each one you swallow. */
  step(w: World, dt: number, show: number, bit: (i: number, turn: number) => void, ate: (f: Fish) => void): void;
}

function makeShoal(things: readonly Thing[], place: Place): Shoal {
  const show = (f: Thing, on: boolean): void => {
    f.fish.root.visible = on;
    if (f.fish.lamp) setLamp(f.fish.lamp, on ? f.glow[0] : 0, on ? f.glow[1] : 0);
  };
  /** Starts its next life where the host says it is now. */
  function renew(f: Thing): void {
    f.turn = f.next;
    f.by = undefined;
    f.fish.caught = null;
    f.hidden = 0;
    f.fish.shown = 0.01;
  }
  return {
    things,
    hear(all, t, half = null) {
      all.forEach((m, k) => {
        const f = things[half === null ? k : k * 2 + half];
        if (!f) return;
        if (m.turn > f.next) {
          f.next = m.turn;
          f.track.clear();
        }
        f.track.push(t, m);
        if ('away' in m) {
          if (f.away && !m.away) f.fish.shown = 0.01;
          [f.away, f.want] = [m.away, m.want];
        }
      });
    },
    taken(i, turn, by) {
      const f = things[i];
      // It may be back already, when this comes late.
      if (!f || f.turn > turn || f.fish.caught !== null || f.hidden > 0) return;
      f.fish.caught = 0;
      f.fish.from.copy(f.fish.root.position);
      f.by = by;
    },
    step(w, dt, at, bit, ate) {
      things.forEach((f, i) => {
        const { fish } = f;
        sign(w, fish, dt);
        if (fish.caught !== null) {
          const mine = f.by === undefined;
          if (pullIn(f.by ?? w.you, fish, dt)) {
            if (mine) ate(fish);
            else crunch({ place }, f.by!, fish.color, false);
            fish.caught = null;
            f.by = undefined;
            f.hidden = DOUBT;
          }
          return pose(fish, dt);
        }
        if (f.next > f.turn) renew(f);
        if (f.hidden > 0) {
          f.hidden -= dt;
          return show(f, false);
        }
        const now = f.track.at(at);
        show(f, now !== undefined && !f.away);
        if (!now || f.away) return;
        fish.root.position.set(now.x, now.y, 0);
        fish.v.set(now.vx, now.vy);
        if (Math.abs(now.vx) > 0.2) fish.dir = Math.sign(now.vx);
        fish.want = f.want;
        if (w.air <= 0) seek(w, fish);
        // `seek` changes it when you bite.
        if ((fish.caught as number | null) !== null) bit(i, f.turn);
        pose(fish, dt);
      });
    },
  };
}
const thing = (fish: Fish, glow: Thing['glow']): Thing => ({ fish, glow, track: makeTrack(), turn: 0, next: 0, hidden: 0, away: false, want: 0 });

export function makeSmallFish(place: Place, sizes: readonly number[]): Shoal {
  const { shape, skins } = place.biome.prey;
  return makeShoal(sizes.map((size, i) => {
    const skin = skins[i % 3]!;
    const f = makeFish(place.group, shape, skin, size, PREY_COLORS[skin]);
    f.dim = 0.65;
    f.lamp = place.lamp(0, 0, 0, PREY_COLORS[skin], 0.8, 1, { shine: 0.7, behind: 1.7 });
    return thing(f, [0.8, 1]);
  }), place);
}
export function makeHunters(place: Place, count: number): Shoal {
  const { hunter } = place.biome;
  return makeShoal(Array.from({ length: count }, () => {
    const f = makeFish(place.group, hunter, hunter, HUNTER_SIZE, '#ff5a1c');
    f.lamp = place.lamp(0, 0, 0.9, '#ff5a1c', 1.9, haloOf(HUNTER_SIZE), { shine: 0.35, behind: 2.4 });
    return thing(f, [1.9, haloOf(HUNTER_SIZE)]);
  }), place);
}
