import { sound } from '../audio/sound';
import { makeIcicle, makeShell } from '../engine/ice';
import { floorBelow, roofAbove } from '../levels/field';
import type { Point } from '../levels/types';
import { bodyRadius } from '../logic/growth';
import { lidOver } from '../logic/ice';
import { FROZEN, grown, falling, hanging, ICICLE_LONG, shattered, SHAKE, stepIcicle, wakes, type Icicle } from '../logic/icicle';
import { hurt, setLamp, type Predator, type World } from './world';

const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const THICK = 0.35;
const GLOW = 1.5;

/** Locks a hunter in ice. It cannot move or bite, and you can eat it whatever its size. */
export function freeze(w: World, f: Predator, seconds: number): void {
  const q = f.root.position;
  if (f.frozen <= 0) {
    w.place.burst(q.x, q.y, '#bff0ff', 60, 6, 1.3);
    sound.play('shatter', { pitch: 1.6, gain: 0.7 });
  }
  f.frozen = Math.max(f.frozen, seconds);
  f.stun = Math.max(f.stun, seconds);
}

/** Draws the ice around frozen hunters and thaws them. */
export function makeFrost(w: World, hunters = w.predators): (dt: number, t: number) => void {
  const shells = hunters.map(() => makeShell(w.place.group));
  return (dt, t) => hunters.forEach((f, i) => {
    const m = shells[i]!;
    const was = f.frozen;
    f.frozen = f.away > 0 ? 0 : Math.max(0, f.frozen - dt);
    m.visible = f.frozen > 0 && f.caught === null;
    const q = f.root.position;
    if (was > 0 && !f.frozen && f.away <= 0) w.place.burst(q.x, q.y, '#dff8ff', 40, 5);
    if (!m.visible) return;
    m.position.copy(q);
    // It trembles just before it breaks free.
    if (f.frozen < 1 && !CALM) m.position.x += Math.sin(t * 60) * 0.05;
    m.rotation.y = f.root.rotation.y;
    m.scale.setScalar(f.shown);
  });
}

export interface Icicles {
  step(dt: number, t: number, lose: () => void): void;
  /** The ones that hang ready, for the arrow. */
  ready(): readonly Point[];
  /** Something huge passes below: the ones near `x` come down at once. */
  shake(x: number, y: number, reach: number): void;
  /** They tremble first and then come down, as if you had passed below. */
  rattle(x: number, reach: number): void;
  /** Tells a giant about every icicle that falls. It answers whether it was hit. */
  watch(hit: (x: number, y: number) => boolean): void;
}

/** `calm`: they do not mind you passing below. */
export function makeIcicles(w: World, calm = false): Icicles {
  const { field, group, rnd } = w.place;
  const all = (w.level.icicles ?? []).map(([x, y]) => {
    const lid = lidOver(w.ice, x, 0);
    const top = Math.min(roofAbove(field, x, y), lid ? w.level.surface - lid : Infinity);
    const mesh = makeIcicle(group, x, top, rnd);
    const lamp = w.place.lamp(x, top - ICICLE_LONG, 0.7, '#8fe6ff', GLOW, 1.5, { shine: 0.7 });
    return { x, top, lamp, fall: top - ICICLE_LONG - floorBelow(field, x, y), mesh, state: hanging as Icicle };
  });
  const p = w.you.root.position;
  type One = (typeof all)[number];
  let giant: (x: number, y: number) => boolean = () => false;

  function shatter(q: One): void {
    w.place.burst(q.x, q.top - q.state.drop - ICICLE_LONG * 0.7, '#cff4ff', 44, 6, 1.2);
    if (Math.hypot(p.x - q.x, p.y - q.top) < 22) sound.play('shatter', { pitch: 1.7, gain: 0.5 });
    q.state = shattered;
  }
  /** Whether a body lies across the falling icicle. */
  const meets = (q: One, x: number, y: number, long: number, tall: number): boolean => {
    const foot = q.top - q.state.drop - ICICLE_LONG;
    return Math.abs(x - q.x) < long + THICK && y - tall < foot + ICICLE_LONG && y + tall > foot;
  };

  return {
    ready: () => all.filter((q) => q.state.phase === 'hang').map((q): Point => [q.x, q.top - ICICLE_LONG - 1.5]),
    shake(x, y, reach) {
      for (const q of all) if ((q.state.phase === 'hang' || q.state.phase === 'shake') && Math.abs(q.x - x) < reach && y < q.top) q.state = falling;
    },
    rattle(x, reach) {
      for (const q of all) if (q.state.phase === 'hang' && Math.abs(q.x - x) < reach) q.state = { ...hanging, phase: 'shake' };
    },
    watch(hit) {
      giant = hit;
    },
    step(dt, t, lose) {
      const r = bodyRadius(w.you.size);
      for (const q of all) {
        const before = q.state.phase;
        const under = !calm && w.steering && w.air <= 0 && wakes(p.x - q.x, q.top - ICICLE_LONG - p.y + r, q.fall + 1.5);
        q.state = stepIcicle(q.state, dt, under, q.fall);
        const { phase, drop } = q.state;
        if (phase === 'shake' && before === 'hang') sound.play('knock', { pitch: 1.7, gain: 0.7 });
        if (phase === 'gone' && before === 'fall') {
          q.state = { ...q.state, drop: q.fall };
          shatter(q);
        }
        if (phase === 'fall') {
          const hit = w.predators.find((f) => f.away <= 0 && f.caught === null && meets(q, f.root.position.x, f.root.position.y, f.size * 1.6, f.size * 0.7));
          if (hit) {
            freeze(w, hit, FROZEN);
            w.say('Frozen! Eat it before it thaws.');
            shatter(q);
          } else if (giant(q.x, q.top - drop - ICICLE_LONG)) shatter(q);
          else if (w.safe <= 0 && w.air <= 0 && meets(q, p.x, p.y, r * 1.2, r * 0.8)) {
            shatter(q);
            hurt(w, Math.sign(p.x - q.x) || 1, lose);
          }
        }
        const k = grown(q.state);
        q.lamp.p.y = q.top - ICICLE_LONG - (phase === 'fall' ? drop : 0);
        // It flares up while it shakes.
        setLamp(q.lamp, GLOW * k * (phase === 'shake' ? 2 : 1), 1.5 * k * (phase === 'shake' ? 1.5 : 1));
        q.mesh.visible = k > 0;
        q.mesh.scale.setScalar(Math.max(0.01, k));
        q.mesh.position.set(q.x + (phase === 'shake' && !CALM ? Math.sin(t * 70) * 0.06 * (q.state.t / SHAKE + 0.4) : 0), q.top - (phase === 'fall' ? drop : 0), 0);
      }
    },
  };
}
