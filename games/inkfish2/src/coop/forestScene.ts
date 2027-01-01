/** What you see of the drowned forest's puzzles: springs that wake and sleep, and the great seeds with the light that ties them to those who carry them. */
import { sound } from '../audio/sound';
import type { Spot } from './light';
import { floorBelow } from '../levels/field';
import { makeSeep, makeKnot, makeSpring } from '../engine/things';
import type { Point } from '../levels/types';
import { setLamp, type World } from '../play/world';
import { isLaid } from './goalLines';
import type { CoopLevel } from './levels';
import { PASS } from './locks';
import type { Mark } from './scene';
import { makeBeam } from './puzzleScene';
import { NEST_WIDE, SEED, SLIPS } from './seed';
import type { TeamView } from './team';

const LEAF = '#b6ff6a';
const BREATH = '#8dffe6';
/** How much of a sleeping spring still bubbles. */
const ASLEEP = 0.14;
/** Friends who can be tied to a seed at once. */
const TIES = 6;
const TELL_AGAIN = 6;
/** You are told about a sleeping spring, or a root that is too tall, from this near. */
const AT_IT = 5;

export interface ForestScene {
  hear(v: TeamView, was: TeamView | null): void;
  /** `crew`: everybody who is free, you too. */
  step(dt: number, t: number, crew: readonly (Spot & { readonly id: number })[], now: TeamView | null): void;
  marks(now: TeamView | null): readonly Mark[];
}
export function makeForestScene(w: World, level: CoopLevel, me: number): ForestScene {
  const { place, you } = w;
  const { group } = place;
  const springs = (level.springs ?? []).map((s) => {
    const foot = floorBelow(place.field, s.x, s.y + 4);
    const mesh = makeSpring(group, s.x, foot, s.half, level.surface);
    return {
      s, foot, mesh, high: ASLEEP, tall: level.surface - foot,
      low: place.lamp(s.x, foot + 0.8, 0.6, BREATH, 1, 2, { shine: 0.6 }), top: place.lamp(s.x, level.surface - 1, 0.4, '#c8fff2', 0, 0, { shine: 0.35 }),
    };
  });
  /** Those of doors, those that stop a spring, and the one the boss wants, in the order the host sends them. */
  const all: readonly { readonly at: Point; readonly nest?: Point; readonly floats?: true; readonly door: number }[] = [
    ...(level.gates ?? []).flatMap(({ seed }, door) => (seed ? [{ ...seed, door }] : [])),
    ...(level.stoppers ?? []).map(({ seed }) => ({ ...seed, door: -1 })),
    ...(level.boss?.name === 'Duskmane' ? [{ at: level.boss.seed, door: -1 }] : []),
  ];
  const seeds = all.map((seed) => {
    const [x, y] = seed.at;
    const [nx, ny] = seed.nest ?? seed.at;
    let n = 7;
    const { mesh } = makeKnot(group, { x, y, r: SEED * 1.1, need: 0 }, 'bark', LEAF, () => (n = (n * 16807) % 2147483647) / 2147483647);
    return {
      door: seed.door, floats: seed.floats === true, nest: [nx, ny] as Point, loose: !seed.nest, mesh, tied: 0, ties: Array.from({ length: TIES }, () => makeBeam(group)),
      ring: seed.nest && makeSeep(group, nx, ny, NEST_WIDE, LEAF), lamp: place.lamp(x, y, 1.2, LEAF, 3, 3.4, { shine: 0.6 }), bed: place.lamp(nx, ny, 0.6, LEAF, 1.6, 2.6, { shine: 0.5 }),
    };
  });
  const isHome = (o: (typeof seeds)[number], i: number, v: TeamView): boolean => (o.loose ? v.boss?.mood === 'free' : o.door >= 0 ? v.puzzles[o.door]!.at >= 1 : isLaid(v.seeds[i], ...o.nest));
  let sayIn = 0;
  const tell = (text: string): void => {
    if (sayIn > 0) return;
    sayIn = TELL_AGAIN;
    w.say(text, 3);
  };
  const distance = (x: number, y: number): number => Math.hypot(you.root.position.x - x, you.root.position.y - y) - you.size;

  function stepSpring(o: (typeof springs)[number], dt: number, on: boolean): void {
    o.high += ((on ? 1 : ASLEEP) - o.high) * Math.min(1, dt * (on ? 5 : 3));
    o.mesh.scale.y = o.high;
    o.mesh.position.y = o.foot + (o.tall * o.high) / 2;
    setLamp(o.low, 0.7 + o.high * 2.3, 1.4 + o.high * 2.2);
    setLamp(o.top, o.high * 1.4, o.high * 2.6);
    const p = you.root.position;
    // In a fight there is more important news.
    if (!on && !level.boss && Math.abs(p.x - o.s.x) < AT_IT && p.y < level.surface) tell((level.stoppers ?? []).some((q) => q.wakes.includes(springs.indexOf(o))) ? 'This spring sleeps. Stop the other one with the great seed, and its water comes out here.' : 'This spring sleeps. It blows while a friend stays at its plate.');
  }
  function stepSeed(o: (typeof seeds)[number], i: number, dt: number, t: number, crew: readonly (Spot & { readonly id: number })[], now: TeamView): void {
    const at = now.seeds[i];
    if (!at) return;
    const home = isHome(o, i, now);
    const p = o.mesh.position;
    const ease = Math.min(1, dt * 10);
    p.x += (at.x - p.x) * ease;
    // The boss wears it over its brow.
    p.y += (at.y + (home && o.loose ? 2.9 : 0) - p.y) * ease;
    o.mesh.rotation.z += dt * (home ? 0.1 : 0.25);
    o.lamp.p.set(p.x, p.y, 1.4);
    const carried = at.hands > 1;
    setLamp(o.lamp, home ? 5 : carried ? 4 : 2.6 + Math.sin(t * 2.4) * 0.5, home ? 5.5 : carried ? 4 : 3.2);
    if (o.ring) o.ring.open.value = home ? 0.7 : 0.35 + Math.sin(t * 2) * 0.08;
    const near = home ? [] : crew.map((c) => ({ ...c, d: Math.hypot(c.x - p.x, c.y - p.y) })).filter((c) => c.d < SEED + you.size + SLIPS + 0.5).sort((a, b) => a.d - b.d).slice(0, at.hands);
    o.ties.forEach((tie, k) => (near[k] ? tie.lay({ x: p.x, y: p.y }, near[k], carried ? 1.2 : 0.45) : tie.hide()));
    if (carried && o.tied < 2) sound.play('lantern', { pitch: 1.2 });
    o.tied = at.hands;
    if (at.hands === 1 && near[0]?.id === me) tell(o.floats ? 'It pulls upward, and is too strong for one. Take it down together!' : 'Too heavy for one. A friend must carry it with you!');
  }
  return {
    hear(v, was) {
      if (!was) return;
      v.blows.forEach((on, i) => {
        const o = springs[i];
        if (!o || !on || was.blows[i]) return;
        place.burst(o.s.x, o.foot + 1, BREATH, 50, 7, 1.2);
        if (distance(o.s.x, o.foot + 6) < 20) sound.play('lantern', { pitch: 0.8 });
      });
      for (const [i, o] of seeds.entries()) {
        if (o.loose || !isHome(o, i, v) || isHome(o, i, was)) continue;
        if (o.door < 0) w.say(v.blows.some((on, k) => on && !was.blows[k]) ? 'The seed stops the spring, and its water breaks out somewhere else!' : 'The seed stops the spring! Now you can swim down there.', 4);
        place.burst(o.nest[0], o.nest[1], LEAF, 90, 7, 1.4);
        place.ring(o.nest[0], o.nest[1], LEAF, 5);
        sound.play('pearl');
      }
    },
    step(dt, t, crew, now) {
      sayIn -= dt;
      springs.forEach((o, i) => stepSpring(o, dt, now?.blows[i] ?? false));
      // Your own leap needs to know it too.
      if (now) {
        // Two with a great seed between them are heavy enough to sink against the stream.
        const { x, y } = you.root.position;
        const heavy = now.seeds.some((s, i) => s.hands >= Math.min(2, crew.length) && !isHome(seeds[i]!, i, now) && Math.hypot(s.x - x, s.y - y) < SEED + you.size + SLIPS);
        w.springs = heavy ? [] : (level.springs ?? []).filter((_, i) => now.blows[i]);
      }
      if (now) seeds.forEach((o, i) => stepSeed(o, i, dt, t, crew, now));
      const p = you.root.position;
      const beside = (x: number): boolean => Math.abs(p.x - x) < AT_IT;
      if (w.air <= 0 && w.own.leap === 0 && p.y > level.surface - 2 && (level.walls ?? []).some((q) => beside(q.x)) && !w.springs.some((s) => beside(s.x))) tell('This root is too tall for a leap. A bubble spring would throw you over.');
    },
    marks: (now) => [
      ...springs.map((o): Mark => ({ at: [o.s.x, o.foot + 2], color: BREATH })),
      ...seeds.filter((o, i) => (o.door >= 0 ? (now?.gates[o.door] ?? 0) < PASS : !now || !isHome(o, i, now))).flatMap((o): Mark[] => [...(o.loose ? [] : [{ at: o.nest, color: LEAF }]), { at: [o.mesh.position.x, o.mesh.position.y] as Point, color: '#ffffff' }]),
    ],
  };
}
