/** What a hunt looks like: bites in the tail, signs that need no words, and predators that give up and swim off into the deep. */
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import type { Hurt } from '../play/health';
import type { World } from '../play/world';
import { GIANT_SIZE } from './giant';
import type { TeamHint } from './hint';
import type { CoopLevel } from './levels';
import type { TeamView } from './team';
import { tailOf } from './wounds';

const SORE = '#ff8a5a';
/** A beaten one sinks back this fast while it leaves. */
const FADES = 5;
/** A tail gets a sign when you are this near, and the next predator after so many quiet seconds. */
const NEAR = 24;
const DULL = 7;
const AGAIN = 12;

export interface HuntScene {
  hear(v: TeamView, was: TeamView | null): void;
  step(dt: number): void;
  hints(now: TeamView | null): readonly TeamHint[];
  /** Who has been hurt, and how badly. */
  hurt(now: TeamView | null): readonly Hurt[];
  marks(now: TeamView | null): readonly { readonly at: readonly [number, number]; readonly color: string }[];
}
const NOTHING: HuntScene = { hear: () => undefined, step: () => undefined, hints: () => [], hurt: () => [], marks: () => [] };

export function makeHuntScene(w: World, level: CoopLevel, me: number, hunters: () => readonly { readonly fish: Fish }[], giant: Fish | undefined, fishOf: (id: number) => Fish | undefined): HuntScene {
  if (!level.hunt) return NOTHING;
  const { place, you } = w;
  const tough = level.giant?.tough === true;
  const beasts = (): readonly Fish[] => [...hunters().map((h) => h.fish), ...(giant ? [giant] : [])];
  const sizeOf = (i: number): number => level.predators[i]?.size ?? GIANT_SIZE;
  const away = (f: Fish): number => f.root.position.distanceTo(you.root.position);
  const gap = (p: { readonly x: number; readonly y: number }): number => Math.hypot(p.x - you.root.position.x, p.y - you.root.position.y);
  /** Seconds since anybody was bitten or chased. */
  let quiet = 0;
  let toldChased = 0;
  let toldTail = 0;
  /** How far back each beaten one has sunk. */
  const sunk = new Map<Fish, number>();
  let left: readonly number[] = [];

  function bitten(i: number, v: TeamView, was: TeamView): void {
    const f = beasts()[i]!;
    const [now, had] = [v.hunt![i]!, was.hunt![i]!];
    const t = tailOf({ x: f.root.position.x, y: f.root.position.y, dir: f.dir < 0 ? -1 : 1 }, sizeOf(i));
    const by = now.after === null ? undefined : fishOf(now.after);
    quiet = 0;
    if (now.left > 0) {
      f.flash = 1;
      place.burst(t.x, t.y, SORE, 50, 7, 1.1);
      if (by) by.chomp = 1;
      sound.play('chomp');
      if (away(f) < NEAR) w.kick = Math.max(w.kick, 0.12);
      if (tough && i === level.predators.length) return void (had.left >= 1 && w.say('That hurt! Bite again while it sees stars.', 2.5));
      if (had.left >= 1) w.say(now.after === me ? 'You bit its tail! Now it wants you: swim!' : 'Its tail was bitten, and now it turns round. Go for the tail again!', 3);
      return;
    }
    const rest = v.hunt!.filter((b) => b.left > 0).length;
    place.burst(t.x, t.y, SORE, 120, 10, 1.6);
    place.ring(f.root.position.x, f.root.position.y, '#6dff8a', 7);
    sound.play(rest || level.quarry || (tough && i < level.predators.length) ? 'grow' : 'win');
    w.kick = Math.max(w.kick, 0.3);
    if (tough) return i === level.predators.length ? w.say('The Warden gives up, and the whole sea is yours. What a team!', 6) : w.say('It gives up! Back to the Warden.', 3);
    if (level.quarry) return w.say('It gives up! Now you can hunt in peace.', 3);
    w.say(rest ? `It gives up! Its fish are yours now. ${rest} more to drive off.` : 'The last one is gone. The whole sea is yours. Eat!', rest ? 4 : 6);
  }
  return {
    hear(v, was) {
      left = v.hunt?.map((b) => b.left) ?? [];
      if (!v.hunt || !was?.hunt) return;
      const boss = tough ? [was.hunt.at(-1)!.left, v.hunt.at(-1)!.left] as const : undefined;
      // Its helpers leave with it, and nobody has to hear about each.
      const over = boss !== undefined && boss[1] <= 0;
      if (boss && !over && level.predators.some(({ joins = 1 }) => boss[0] > joins && boss[1] <= joins)) {
        sound.play('growl');
        w.say('It calls for help! A predator is coming.', 3.5);
      }
      v.hunt.forEach((b, i) => {
        if (over && i < level.predators.length) return;
        if (b.left < was.hunt![i]!.left) bitten(i, v, was);
        if (b.after !== null) quiet = 0;
        if (b.after === me && was.hunt![i]!.after !== me && toldChased <= 0 && b.left >= 1) {
          toldChased = AGAIN * 2;
          sound.play('growl');
          w.say(tough && i === level.predators.length ? 'It is after you! Get behind a crystal, so it runs into it.' : 'It is after you! Lead it on, so a friend gets at its tail.', 3.5);
        }
      });
    },
    step(dt) {
      quiet += dt;
      [toldChased, toldTail] = [toldChased - dt, toldTail - dt];
      hunters().forEach(({ fish }, i) => {
        if (left[i] !== 0 || !fish.root.visible) return;
        const deep = (sunk.get(fish) ?? 0) + dt * FADES;
        sunk.set(fish, deep);
        fish.root.position.z = -deep;
      });
    },
    hints(now) {
      if (!now?.hunt) return [];
      const all = beasts();
      const sign = (x: number, y: number, text: string): TeamHint => ({ x, y, text, taken: false, yours: false, bare: true });
      const here = now.hunt.flatMap((b, i) => (b.left > 0 && all[i]?.root.visible ? [{ b, i, f: all[i]! }] : [])).sort((p, q) => away(p.f) - away(q.f));
      // It looks at somebody else: its tail is yours.
      const open = here.find(({ b, i, f }) => b.soft && (tough && i === level.predators.length || (b.after !== null && b.after !== me)) && away(f) < NEAR);
      if (open) {
        const p = open.f.root.position;
        const t = tailOf({ x: p.x, y: p.y, dir: open.f.dir < 0 ? -1 : 1 }, sizeOf(open.i));
        return [sign(t.x, t.y, 'Bite its tail!')];
      }
      if (tough) {
        const nearest = w.doors.filter((d) => !d.broken).sort((p, q) => gap(p) - gap(q))[0];
        return nearest && now.hunt.at(-1)!.left > 0 && now.hunt.at(-1)!.after !== null && giant!.root.visible && away(giant!) < NEAR ? [sign(nearest.x, nearest.y, 'Get behind this crystal!')] : [];
      }
      const next = here[0];
      return quiet > DULL && next && !level.quarry ? [sign(next.f.root.position.x, next.f.root.position.y, 'Drive it off!')] : [];
    },
    hurt: (now) => (now?.hunt ?? []).flatMap((b, i) => (beasts()[i] ? [{ fish: beasts()[i]!, left: b.left }] : [])),
    marks: (now) => (now?.hunt ?? []).flatMap((b, i) => (b.left > 0 && i < level.predators.length && hunters()[i]?.fish.root.visible ? [{ at: [hunters()[i]!.fish.root.position.x, hunters()[i]!.fish.root.position.y] as const, color: '#ff5a1c' }] : [])),
  };
}
