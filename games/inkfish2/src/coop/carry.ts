/** The shining pearls of a level for friends. They count as soon as somebody takes them, or, where there is a shell, once they are carried into it. A door may have a pearl of its own that has to be brought to it. Runs on the host's device. */
import { partySize } from '../party/rules';
import type { CoopGiant } from './giant';
import type { CoopLevel } from './levels';
import type { Mate } from './team';
import type { Point } from '../levels/types';

/** The giant must be this far from a shining pearl before anybody can take it. */
export const LURED = 13;
/** How near the middle of the shell a pearl must come. */
export const SHELL_WIDE = 2.4;
/** The same for a door, from its edge. */
const DOOR_WIDE = 2.2;
const TAKE = 0.9;

interface Goal { readonly x: number; readonly y: number; readonly wide: number }
/** A pearl on its way: who has it, or null where it was dropped. */
export interface Load { readonly by: number | null; readonly x: number; readonly y: number }
export interface Keys {
  /** Those the team has. */
  readonly got: readonly boolean[];
  /** Where each of them is. */
  readonly loads: readonly Load[];
  /** Doors whose pearl has come. */
  readonly doors: readonly boolean[];
  step(all: readonly Mate[], free: (p: Mate) => boolean): void;
}
/** `roomNear`: where a pearl can be picked up again when its fish was caught there. */
export function makeKeys(level: CoopLevel, giant: CoopGiant | undefined, roomNear: (x: number, y: number) => { readonly x: number; readonly y: number }): Keys {
  const { shell } = level;
  const own = level.keys ?? [];
  const item = ([x, y]: Point, to: Goal | undefined, door: number) => ({ x, y, to, door, by: null as number | null, got: false, moved: false });
  const keys = [
    ...own.map((k) => item(k, shell && { x: shell[0], y: shell[1], wide: SHELL_WIDE }, -1)),
    ...(level.gates ?? []).flatMap((g, i) => (g.key ? [item(g.key, { x: g.x, y: g.y, wide: g.r + DOOR_WIDE }, i)] : [])),
  ];
  const guarded = (k: (typeof keys)[number]): boolean => !k.moved && k.door < 0 && giant !== undefined && giant.rests <= 0 && Math.hypot(giant.at.x - k.x, giant.at.y - k.y) < LURED;
  function follow(k: (typeof keys)[number], all: readonly Mate[], free: (p: Mate) => boolean): void {
    const holder = all.find((p) => p.id === k.by);
    if (!holder || !free(holder)) {
      k.by = null;
      return void Object.assign(k, roomNear(k.x, Math.min(k.y, level.surface - 1.5)));
    }
    k.x = holder.x;
    k.y = holder.y;
    if (k.to && Math.hypot(k.x - k.to.x, k.y - k.to.y) < k.to.wide) {
      k.got = true;
      k.by = null;
    }
  }
  return {
    get got() {
      return keys.map((k) => k.got);
    },
    get loads() {
      return keys.map(({ by, x, y }) => ({ by, x, y }));
    },
    get doors() {
      return (level.gates ?? []).map((_, i) => keys.some((k) => k.door === i && k.got));
    },
    step(all, free) {
      for (const k of keys) {
        if (k.got) continue;
        if (k.by !== null) {
          follow(k, all, free);
          continue;
        }
        if (guarded(k)) continue;
        // One pearl for each mouth.
        const by = all.find((p) => free(p) && !keys.some((o) => o.by === p.id) && Math.hypot(p.x - k.x, p.y - k.y) < TAKE + partySize(p.points));
        if (!by) continue;
        if (!k.moved && k.door < 0) giant?.anger(by.id);
        k.moved = true;
        if (k.to) k.by = by.id;
        else k.got = true;
      }
    },
  };
}
