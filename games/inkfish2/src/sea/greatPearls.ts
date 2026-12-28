/** The four great pearls of the Warm Deep. Asleep, a hall is dim; awake, it is full of its colour, and tiny fish of that sea come out to live there. */
import { sound } from '../audio/sound';
import { loadPictures } from '../engine/assets';
import { biomeOf } from '../engine/biomes';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { shared } from '../engine/sea';
import { makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { bodyBetween } from '../logic/bodies';
import { setLamp, type World } from '../play/world';
import { makeJob, type Job } from './pearlJobs';
import { hallNow, HALLS, insideOf, PEARL, type Hall } from './warmHalls';
import { pearlMark, pearlsAwake } from './warmTale';

const NEAR = 75;
/** A hall is this bright while its pearl sleeps. */
const DIM = 0.6;
const WAKES = 1.6;
const BEADS = 0.42;
const SHOAL = 9;
const TINY = 0.62;
/** Shown at the last petals, and round the light at the end. */
const SMALL = 0.8;

export interface GreatPearls {
  /** The line and the place for the hall you are in, while its pearl sleeps. */
  job(): { readonly line: string; readonly at: Point } | undefined;
  /** You are at one that sleeps: no wave may carry you off. */
  readonly busy: boolean;
  step(dt: number, t: number): void;
  /** The small ones, each at its own place, `size` 0 for none. */
  small(i: number, at: Point, size: number): void;
  dispose(): void;
}
export function makeGreatPearls(w: World, marks: Set<string>, on: { tell(text: string): void; woke(hall: Hall): void }): GreatPearls {
  const { place, you } = w;
  const p = you.root.position;
  const all = HALLS.map((hall, i) => {
    const awake = marks.has(pearlMark(hall.key));
    const big = makePearl(place.group, ...hall.at, PEARL, hall.light);
    const lamp = place.lamp(...hall.at, 2.4, hall.light, 0, 0, { shine: 0.55, behind: 3 });
    const beads = Array.from({ length: hall.steps }, () => makePearl(place.group, ...hall.at, BEADS, hall.light));
    shared.uHalls.value[i]!.set(...hall.at, ...hall.half);
    const small = makePearl(place.group, ...hall.at, SMALL, hall.light);
    const smallLamp: Lamp = place.lamp(...hall.at, 1.6, hall.light, 0, 0, { shine: 0.8, behind: 1 });
    small.mesh.visible = false;
    return { hall, big, lamp, beads, small, smallLamp, k: awake ? 1 : 0, done: awake ? hall.steps : 0, told: false, job: undefined as Job | undefined, shoal: [] as Fish[], asked: false };
  });
  type One = (typeof all)[number];
  const awake = (q: One): boolean => marks.has(pearlMark(q.hall.key));
  let said: string | undefined;
  const lineOf = (q: One | undefined): string | undefined => {
    if (!q?.job || awake(q)) return undefined;
    const { job, line, steps } = q.hall;
    return job === 'chase' ? line : `${line}: ${job === 'wind' ? `${Math.floor(q.done / 4)} of ${steps / 4}` : `${q.done} of ${steps}`}`;
  };
  let here: Hall | undefined;
  const inside = (): One | undefined => all.find((q) => q.hall === here);
  const others = w.firm;
  w.firm = () => [...(others?.() ?? []), ...all.filter((q) => q.big.mesh.visible).map((q) => bodyBetween(q.hall.at, q.hall.at, Math.max(PEARL, q.job?.round?.() ?? 0)))];

  function wakes(q: One): void {
    marks.add(pearlMark(q.hall.key));
    q.job?.dispose();
    q.job = undefined;
    const { at, light, name } = q.hall;
    sound.play(q.hall.sound);
    sound.play('grow', { gain: 0.7 });
    you.flash = 1;
    place.burst(...at, light, 160, 13, 1.8);
    place.ring(...at, light, 18);
    place.ring(...at, light, 34);
    const left = HALLS.length - pearlsAwake(marks);
    on.tell(`The ${name} is awake! Its light shines at the last petals. ${left ? `${left} more ${left > 1 ? 'sleep' : 'sleeps'}.` : 'All four shine now!'}`);
    on.woke(q.hall);
  }
  /** They come out of the light, one after the other. */
  function fill(q: One): void {
    q.asked = true;
    const { shape, skins } = biomeOf(q.hall.key).prey;
    loadPictures([shape, `${shape}_n`, ...skins]).then(() => {
      q.shoal = Array.from({ length: SHOAL }, (_, i) => {
        const f = makeFish(place.group, shape, skins[i % 3]!, TINY * (0.8 + (i % 4) * 0.13));
        f.root.position.set(...q.hall.at, 0);
        f.shown = 0.05;
        f.base = 1.6;
        return f;
      });
    }).catch((err: unknown) => {
      q.asked = false;
      console.warn('[inkfish2] a shoal is missing', err);
    });
  }
  function swim(q: One, dt: number, t: number): void {
    q.shoal.forEach((f, i) => {
      const a = t * 0.42 + (i / q.shoal.length) * 2.4;
      const r = 1 + 0.22 * Math.sin(i * 2.3 + t * 0.6);
      const [tx, ty] = [q.hall.at[0] + Math.cos(a) * 13 * r, q.hall.at[1] + Math.sin(a) * 6.4 * r];
      const at = f.root.position;
      f.v.set((tx - at.x) * 1.6, (ty - at.y) * 1.6).clampLength(0, 9);
      // They make way for you.
      const [ox, oy] = [at.x - p.x, at.y - p.y];
      const d = Math.hypot(ox, oy);
      if (d < 3 + you.size) f.v.set(f.v.x + (ox / d) * 7, f.v.y + (oy / d) * 7);
      if (Math.abs(f.v.x) > 0.3) f.dir = Math.sign(f.v.x);
      at.set(at.x + f.v.x * dt, at.y + f.v.y * dt, -0.6 - (i % 3) * 0.5);
      pose(f, dt);
    });
  }
  function one(q: One, dt: number, t: number): void {
    const { hall, big, beads } = q;
    const shows = Math.abs(p.x - hall.at[0]) < NEAR;
    big.mesh.visible = shows;
    for (const b of beads) b.mesh.visible = shows;
    for (const f of q.shoal) f.root.visible = shows;
    if (!shows) return setLamp(q.lamp, 0, 0);
    if (awake(q)) {
      q.k = Math.min(1, q.k + dt / WAKES);
      if (!q.asked) fill(q);
      swim(q, dt, t);
    } else {
      q.job ??= makeJob(w, hall, on.tell);
      if (!q.told && inside() === q) {
        q.told = true;
        on.tell(hall.ask);
      }
      q.done = q.job.step(dt, t);
      if (q.done >= hall.steps) wakes(q);
    }
    const share = q.done / hall.steps;
    big.lit.value = 0.12 + share * 0.3 + q.k * 0.9;
    big.mesh.scale.setScalar(1 + (awake(q) ? 0.03 * Math.sin(t * 2) : 0));
    big.mesh.rotation.z = t * 0.2;
    setLamp(q.lamp, 3 + share * 3 + q.k * 9, PEARL * (1.6 + q.k * 1.9));
    beads.forEach((b, i) => {
      const a = t * 0.25 + (i / beads.length) * Math.PI * 2;
      const lit = i < q.done;
      b.mesh.position.set(hall.at[0] + Math.cos(a) * (PEARL + 1.5), hall.at[1] + Math.sin(a) * (PEARL + 1.5), 0.6);
      b.lit.value = lit ? 1.5 : 0.1;
    });
  }
  return {
    get busy() {
      const q = inside();
      return q !== undefined && !awake(q) && insideOf(q.hall, [p.x, p.y]) > 0;
    },
    job() {
      const q = inside();
      const line = lineOf(q);
      return line && q ? { line, at: q.job!.at() } : undefined;
    },
    step(dt, t) {
      here = hallNow(here, [p.x, p.y]);
      all.forEach((q, i) => {
        one(q, dt, t);
        shared.uHallC.value[i]!.w = q.hall.lift * (DIM + (1 - DIM) * q.k);
      });
      const line = lineOf(inside());
      if (line === said) return;
      said = line;
      w.changed();
    },
    small(i, at, size) {
      const { small, smallLamp } = all[i]!;
      small.mesh.visible = size > 0;
      small.mesh.position.set(...at, 1.4);
      small.mesh.scale.setScalar(Math.max(0.01, size));
      const lit = awake(all[i]!);
      small.lit.value = lit ? 1.5 : 0.08;
      smallLamp.p.set(...at, 2);
      setLamp(smallLamp, size > 0 && lit ? 3.5 : 0, size > 0 && lit ? 2.2 : 0);
    },
    dispose() {
      for (const q of all) q.job?.dispose();
    },
  };
}
