/** The giant of a level for friends. It guards its nest, goes after whoever it can see, and is heavy: it turns slowly. Runs on the host's device. */
import type { Field } from '../levels/field';
import { pushFishOut } from '../levels/push';
import { bodyOf, lipsOf, reached } from '../logic/bodies';
import { SETTING_OUT, steer } from '../logic/chase';
import { lean } from '../party/crowd';
import type { CoopLevel } from './levels';

export const GIANT_SIZE = 2.7;
/** It sees this far, and gives up when you are farther away than that. */
const SEES = 21;
const LOSES = 30;
/** It stays with one player for at least this long, unless it cannot see them any more. */
const STICKS = 4;
/** Out of sight for this long, and it goes home. */
const FORGETS = 1.2;
/** Units a second: after somebody, on the way home, and around its nest. You swim 6.6. */
const HUNTS = 4.5;
const HOME = 3.4;
/** How fast a beaten one leaves, and how near the ends of the sea it turns the other way. */
const LEAVING = 8;
const OFF = 4;
const IDLES = 1.4;
const RISES = 3;
/** After a bite: long enough for a friend to come and pop the bubble, in the puzzles. */
const RESTS = 4.5;
/** On a hunt it only has to swallow. Meanwhile its tail is open. */
const SWALLOWS = 3;
/** A boss that gets up again gives you this many seconds to swim away. */
export const SETTLES = 4.5;
const UNDER_SKIN = 2.4;
const TOSSED = 11;
/** The mouth opens from this far. */
const GAPES = 11;

export interface Prize { readonly id: number; readonly x: number; readonly y: number; readonly size: number; /** Smells so sweet that it wants nobody else. */ readonly sweet?: boolean }
export interface GiantAt { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number; readonly facing: number; readonly want: number; /** Who it is after. */ readonly after: number | null }
export interface CoopGiant {
  readonly at: GiantAt;
  /** Seconds it cannot bite. */
  readonly rests: number;
  /** Its nose, while it charges at somebody. */
  readonly charge: { readonly x: number; readonly y: number; readonly r: number } | undefined;
  stun(seconds: number): void;
  /** A spring throws it up to the surface, where it lies for so long. */
  toss(seconds: number): void;
  /** From now on it hunts this many times as fast as a giant does. */
  hurry(times: number): void;
  /** It bit somebody. */
  fed(): void;
  /** Somebody took a pearl: it goes after them. */
  anger(id: number): void;
  step(dt: number, time: number, seen: readonly Prize[]): void;
  /** It has had enough, and swims off: away from whoever is at `from`. */
  leave(dt: number, from: number, world: { readonly left: number; readonly right: number }): void;
}

/** `through`: rock and doors without the crystals, for it sees through those and runs right into them. */
export function makeCoopGiant(level: Pick<CoopLevel, 'giant' | 'surface' | 'hunt'>, field: Pick<Field, 'solid' | 'buried'>, through: Field['solid'] = field.solid, { size = GIANT_SIZE, sees = SEES }: { readonly size?: number; readonly sees?: number } = {}): CoopGiant {
  const skin = Math.min(UNDER_SKIN, size + 0.3);
  const { nest: [nx, ny], left, right } = level.giant!;
  let at: GiantAt = { x: nx, y: ny, vx: 0, vy: 0, dir: 1, facing: 1, want: 0, after: null };
  let run = SETTING_OUT;
  let stuck = 0;
  let missed = 0;
  let rests = 0;
  let stunned = 0;
  let fast = 1;
  let tossed = false;
  /** Which way it leaves. */
  let off: 1 | -1 | 0 = 0;
  const gap = (p: Prize): number => Math.hypot(p.x - at.x, p.y - at.y);
  /** On a hunt it sees only what is before it, so a friend can come up from behind. */
  const ahead = (p: Prize): boolean => !level.hunt || p.id === at.after || (p.x - at.x) * at.dir > -size * 0.5;
  const clear = (p: Prize): boolean => {
    if (field.buried(p.x, p.y) || p.x < left - 4 || p.x > right + 4) return false;
    for (let i = 1; i < 8; i++) if (through(at.x + ((p.x - at.x) * i) / 8, at.y + ((p.y - at.y) * i) / 8) < 0.1) return false;
    return true;
  };
  /** Whom to chase now. It changes its mind only for somebody much nearer. */
  function choose(dt: number, all: readonly Prize[]): Prize | undefined {
    const seen = all.filter((p) => gap(p) < LOSES && clear(p));
    const sweet = seen.filter((p) => p.sweet).sort((a, b) => gap(a) - gap(b))[0];
    const now = sweet ?? seen.find((p) => p.id === at.after);
    stuck = Math.max(0, stuck - dt);
    if (now) missed = 0;
    else if (at.after !== null && (missed += dt) < FORGETS) return undefined;
    const near = seen.filter((p) => gap(p) < sees && ahead(p)).sort((a, b) => gap(a) - gap(b))[0];
    const next = sweet ?? (now && (stuck > 0 || !near || gap(near) > gap(now) * 0.5) ? now : near);
    if (next?.id !== at.after) {
      at = { ...at, after: next?.id ?? null };
      stuck = STICKS;
      missed = 0;
    }
    return next;
  }
  return {
    get at() {
      return at;
    },
    get rests() {
      return Math.max(rests, stunned);
    },
    get charge() {
      return at.after !== null && rests <= 0 && stunned <= 0 && run.turning <= 0 ? { x: at.x + at.dir * size * 1.35, y: at.y, r: size * 0.4 + 0.5 } : undefined;
    },
    stun(seconds) {
      stunned = seconds;
      tossed = false;
    },
    toss(seconds) {
      stunned = seconds;
      tossed = true;
    },
    hurry: (times) => void (fast = times),
    fed: () => void (rests = level.hunt ? SWALLOWS : RESTS),
    anger(id) {
      at = { ...at, after: id };
      stuck = STICKS;
      missed = 0;
    },
    step(dt, time, all) {
      rests = Math.max(0, rests - dt);
      stunned = Math.max(0, stunned - dt);
      if (stunned > 0) {
        const y = tossed ? Math.min(level.surface - skin, at.y + TOSSED * dt) : at.y;
        return void (at = { ...at, y, vx: 0, vy: (y - at.y) / dt, want: 0 });
      }
      const prey = choose(dt, all);
      const round = { x: nx + Math.sin(time * 0.32) * 6, y: ny + Math.sin(time * 0.5) * 1.2 };
      const goal = prey ?? round;
      const dx = Math.max(left, Math.min(right, goal.x)) - at.x;
      const far = Math.hypot(at.x - nx, at.y - ny) > 9;
      const pace = rests > 0 ? 0.5 : prey ? HUNTS * fast : far ? HOME : IDLES;
      run = steer(run, dt, dx, Math.min(pace, prey ? pace : Math.abs(dx) + 0.4));
      // Over or under its body it cannot bite you: it moves off, so nobody is held against the rock.
      const beside = prey !== undefined && Math.abs(dx) < size * 1.5 && Math.abs(prey.y - at.y) < size * 1.2;
      const rise = Math.max(-RISES, Math.min(RISES, (goal.y - at.y) * 0.8)) * (rests > 0 ? 0.2 : 1);
      const vy = beside ? -Math.sign(prey!.y - at.y) * 1.6 : at.vy + (rise - at.vy) * Math.min(1, dt * 3);
      const p = { x: Math.max(left, Math.min(right, at.x + run.vx * dt)), y: Math.min(level.surface - skin, at.y + vy * dt) };
      pushFishOut(field.solid, p, run.dir, lean({ vx: run.vx, vy }), size);
      const open = prey && rests <= 0 && run.turning <= 0 ? Math.max(0, Math.min(1, (GAPES + 3 - gap(prey)) / 5)) : 0;
      at = { ...at, ...p, vx: run.vx, vy, dir: run.dir, facing: run.facing, want: open };
    },
    leave(dt, from, world) {
      if (!off) off = at.x < world.left + OFF * 2 ? 1 : at.x > world.right - OFF * 2 ? -1 : at.x < from ? -1 : 1;
      const p = { x: Math.max(world.left + OFF, Math.min(world.right - OFF, at.x + off * LEAVING * dt)), y: at.y };
      pushFishOut(field.solid, p, off, 0, size);
      at = { ...at, ...p, vx: off * LEAVING, vy: 0, dir: off, facing: off, want: 0, after: null };
    },
  };
}
/** Whether its mouth, where a player saw it, is on that player's body. */
export function giantBites(at: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number }, dir: number, p: { readonly x: number; readonly y: number; readonly vx: number; readonly vy: number; readonly dir: number }, size: number): boolean {
  return reached(lipsOf(at, dir, lean(at), GIANT_SIZE, 0.95), bodyOf(p, p.dir, lean(p), size), GIANT_SIZE, 0.2);
}
