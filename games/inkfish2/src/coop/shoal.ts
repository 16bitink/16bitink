/**
 * A shoal to hunt as dolphins do. It flees from friends and dives when it can. Driven up from below it is pressed against the surface, packs together, and can be eaten bite by bite.
 * Whoever bit has a full mouth for a while, so friends take turns: one stays below, the other eats. Runs on the host's device. No graphics here.
 */
import { clearLine, type Spot } from './light';
import { pushOut } from '../levels/push';
import type { Field } from '../levels/field';
import type { LevelDef } from '../levels/types';
import { lipsOf } from '../logic/bodies';
import { lean } from '../party/crowd';
import { partySize } from '../party/rules';
import type { Quarry, QuarryDef, QuarryMood } from './quarry';
import type { Mate } from './team';

/** Bites in one shoal, and what each is worth to everybody near. */
export const BITES = 6;
const WORTH = 2.5;
const SEES = 11;
/** You swim 6.6. */
const FLEES = 5.2;
const SINKS = 2.4;
const PRESSED = 1.4;
/** This near to the surface it cannot go up any further. */
const TOP = 3;
const LID = 1.5;
/** Somebody below it, within so much to each side and so near, keeps it there. */
const KEEPER = { under: 1.1, wide: 6.5, near: 9 } as const;
/** How long it stays packed once nobody is below. Alone you need the time to come up yourself. */
const HOLDS = { team: 0.6, alone: 2 } as const;
/** A bite scatters it for a moment, and fills your mouth for longer. */
const SCATTERS = 1.1;
export const FULL_MOUTH = 4.5;
/** How near the middle your mouth must be. */
const REACH = 1.9;
const BODY = 1.5;
const ENDS = 9;

interface Loose { x: number; y: number; vx: number; vy: number; mood: QuarryMood; share: number; readonly home: Spot; readonly bob: number; left: number; scattered: number; bites: number }

export function makeShoals({ at }: QuarryDef, field: Pick<Field, 'solid'>, surface: number, world: Pick<LevelDef['world'], 'left' | 'right'>): Quarry {
  const all = at.map(([x, y], i): Loose => ({ x, y, vx: 0, vy: 0, mood: 'calm', share: 1, home: { x, y }, bob: i * 2.1, left: 0, scattered: 0, bites: BITES }));
  const full = new Map<number, number>();
  const gap = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
  const isKept = (f: Loose, near: readonly Mate[]): boolean => f.y > surface - TOP && near.some((p) => p.y < f.y - KEEPER.under && Math.abs(p.x - f.x) < KEEPER.wide && gap(p, f) < KEEPER.near);

  function moodOf(f: Loose, dt: number, near: readonly Mate[], alone: boolean): QuarryMood {
    f.scattered = Math.max(0, f.scattered - dt);
    if (f.scattered > 0) return 'flees';
    f.left = isKept(f, near) ? (alone ? HOLDS.alone : HOLDS.team) : Math.max(0, f.left - dt);
    return f.left > 0 ? 'torn' : near.length ? 'flees' : 'calm';
  }
  function swim(f: Loose, dt: number, time: number, near: readonly Mate[]): void {
    let [x, y] = [0, 0];
    for (const p of near) {
      const d = Math.max(1, gap(p, f));
      x += (f.x - p.x) / (d * d);
      y += (f.y - p.y) / (d * d);
    }
    const l = Math.hypot(x, y) || 1;
    const speed = f.mood === 'torn' ? PRESSED : f.mood === 'flees' ? FLEES : SINKS;
    const home = Math.hypot(f.home.x - f.x, f.home.y - f.y);
    let [vx, vy] = near.length ? [(x / l) * speed, (y / l) * speed] : home > 1 ? [((f.home.x - f.x) / home) * SINKS, ((f.home.y - f.y) / home) * SINKS] : [Math.sin(time * 0.5 + f.bob) * 0.8, Math.cos(time * 0.4 + f.bob) * 0.4];
    // At the end of the sea it turns along it, and under the surface with nobody below it dives.
    if (f.x < world.left + ENDS) vx = Math.max(vx, 1.5);
    if (f.x > world.right - ENDS) vx = Math.min(vx, -1.5);
    if (f.mood === 'flees' && f.y > surface - TOP) vy = Math.min(vy, -SINKS);
    f.vx += (vx - f.vx) * Math.min(1, dt * 4);
    f.vy += (vy - f.vy) * Math.min(1, dt * 4);
    f.x += f.vx * dt;
    f.y = Math.min(surface - LID, f.y + f.vy * dt);
    pushOut(field.solid, f, 0, 0, BODY);
  }
  const canBite = (p: Mate, f: Loose): boolean => {
    if (f.mood !== 'torn' || (full.get(p.id) ?? 0) > 0) return false;
    const own = partySize(p.points);
    return Math.min(gap(lipsOf(p, p.dir, lean(p), own), f), gap(p, f)) < REACH;
  };
  return {
    get view() {
      return { all, flowers: [] };
    },
    get left() {
      return all.filter((f) => f.mood !== 'caught').length;
    },
    step(dt, time, mates, alone, { caught }) {
      for (const [id, left] of full) if (left <= dt) full.delete(id); else full.set(id, left - dt);
      for (const f of all) {
        if (f.mood === 'caught') continue;
        const near = mates.filter((p) => gap(p, f) < SEES && clearLine(field.solid, p, f));
        f.mood = moodOf(f, dt, near, alone);
        swim(f, dt, time, near);
        const by = mates.find((p) => canBite(p, f));
        if (!by) continue;
        full.set(by.id, alone ? FULL_MOUTH / 2 : FULL_MOUTH);
        f.bites--;
        Object.assign(f, { share: f.bites / BITES, scattered: SCATTERS, left: 0, mood: f.bites > 0 ? 'flees' : 'caught' });
        caught(by, f, WORTH);
      }
    },
  };
}
