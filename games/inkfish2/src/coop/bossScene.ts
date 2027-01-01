/** The boss of a level for friends on screen: its crust of dark crystal, the lamps and their light, and what to do next in words. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import { makeCrystalStar, makeSeep, makePearl } from '../engine/things';
import type { Point } from '../levels/types';
import { setLamp, type World } from '../play/world';
import { atBody, bossLight, lampsFor, ROUNDS, trialOf } from './boss';
import { bossHints } from './bossHints';
import type { Hint } from './hint';
import type { CoopLevel } from './levels';
import type { LightWay, Shiner } from './light';
import { partySize } from '../party/rules';
import { BEAMS, makeBeam, solidIn, SUN } from './puzzleScene';
import type { TeamView } from './team';

/** Its picture and what makes it round. */
export const BOSS_PICTURES = ['moonback', 'moonback_n'] as const;
const DARK = '#3b1f66';
const LOOSE = '#ffb14a';
const GLOW = '#b98bff';
/** Where the pieces sit on its body, in its own measure, and how big they are. The last one is on its brow. */
const PIECES = [[-0.55, 0.3, 0.3], [0.35, 0.42, 0.38], [1.2, 0.26, 0.28]] as const;
const TELL_AGAIN = 9;
/** The first word on the light, seconds after the crash. */
const TELL_LIGHT = 4;

export interface BossScene {
  hear(v: TeamView, was: TeamView | null): void;
  step(dt: number, t: number, crew: readonly Shiner[], now: TeamView | null): void;
  marks(now: TeamView | null): readonly { readonly at: readonly [number, number]; readonly color: string }[];
  /** Where to go now. */
  hints?(now: TeamView | null): readonly Hint[];
}

export function makeBossScene(w: World, level: CoopLevel, at: readonly Point[], beast: Fish): BossScene {
  const { place } = w;
  const { group } = place;
  const solid = solidIn(w);
  // The crust turns and leans with the body it sits on.
  const crust = PIECES.map(([x, y, r]) => {
    const { mesh, hit } = makeCrystalStar(beast.inner, { x: 0, y: 0, r: r * 1.5, need: 99 }, DARK, place.rnd);
    const color = (mesh.material as THREE.ShaderMaterial).uniforms['uC']!.value as THREE.Color;
    mesh.position.set(x, y, 0);
    mesh.scale.setScalar(r / 0.95);
    return { mesh, hit, color };
  });
  const lamps = at.map(([x, y]) => ({ at: [x, y] as const, ring: makeSeep(group, x, y, 0.95, SUN), orb: makePearl(group, x, y, 0.5, SUN), lamp: place.lamp(x, y, 0.8, SUN, 1, 1.6, { shine: 0.6, behind: 1.5 }) as Lamp }));
  const beams = Array.from({ length: BEAMS + 1 }, () => makeBeam(group));
  let links = 0;
  let toldIn = 0;
  /** What is still wrong with the light, in words. */
  let advice = '';
  let hints: readonly Hint[] = [];
  /** What the signs were worked out for: that takes a moment, so only when something changed. */
  let hintsFor = '';

  const spotOf = (i: number): THREE.Vector3 => crust[i]!.mesh.getWorldPosition(new THREE.Vector3());
  function hear(v: TeamView, was: TeamView | null): void {
    const now = v.boss;
    if (!now) return;
    crust.forEach((c, i) => (c.mesh.visible = i >= now.round));
    const had = was?.boss;
    if (!had) return;
    if (now.round > had.round) {
      const p = spotOf(had.round);
      place.burst(p.x, p.y, GLOW, 170, 11, 2);
      place.ring(p.x, p.y, SUN, 7);
      sound.play('shatter', { pitch: 0.7 });
      sound.play('win');
      w.kick = Math.max(w.kick, 0.45);
      toldIn = TELL_AGAIN;
      const left = ROUNDS - now.round;
      w.say(left ? `The crust breaks! ${left === 1 ? 'One piece' : `${left} pieces`} to go. Swim away, it wakes up!` : 'The Moonback is free! It opens the way to the light for you.', 5);
    } else if (now.tries > had.tries) {
      toldIn = TELL_AGAIN;
      w.say('It let you go. Get ready and try this piece again!', 4.5);
    } else if (now.mood === 'cracked' && had.mood === 'hunts') {
      toldIn = TELL_LIGHT;
      w.say(trialOf(now.round).lamps > 1 ? 'Crash! Two lamps shine now. One of you into the light of each!' : 'Crash! A lamp shines. Stand between it and the Moonback, so the light jumps over!', TELL_LIGHT);
    } else if (now.mood === 'loose' && had.mood !== 'loose') {
      toldIn = TELL_AGAIN;
      sound.play('lantern', { pitch: 1.4 });
      w.say(trialOf(now.round).sides ? 'The last piece is loose! One of you pushes from the left, one from the right!' : `${had.mood === 'hunts' ? 'Crash! ' : ''}A piece is loose! Push against its body, two of you together!`, 5);
    }
  }
  function stepLight(crew: readonly Shiner[], now: TeamView): void {
    const boss = now.boss!;
    const to = beast.root.position;
    const wet = crew.filter((c) => c.y < level.surface);
    const way: LightWay = boss.mood === 'cracked' ? bossLight(solid, at, boss.round, { x: to.x, y: to.y }, wet, crew.length < 2) : { links: [], ids: [], done: false };
    const pushing = boss.mood === 'loose' ? wet.filter((c) => atBody(to, c, partySize(now.foods.find((f) => f.id === c.id)?.food ?? 0))).length : 0;
    advice = pushing === 1 ? 'Stay there and push! Now your friend has to push too.'
      : pushing > 1 && trialOf(boss.round).sides ? 'You are all on one side. Somebody has to push from the other one!'
      : boss.mood !== 'cracked' || way.done ? ''
      : trialOf(boss.round).lamps > 1 ? 'Both lamps at once: each of you at a sign of your own!' : 'The light has to jump: lamp, fish, Moonback. Follow the sign!';
    beams.forEach((b, i) => (way.links[i] ? b.lay(way.links[i].a, way.links[i].b, way.done ? 1.25 : 0.7) : b.hide()));
    if (way.links.length > links) sound.play('lantern', { pitch: 0.9 + way.links.length * 0.12 });
    links = way.links.length;
  }
  return {
    hear,
    step(dt, t, crew, now) {
      const boss = now?.boss;
      if (!boss) return;
      toldIn -= dt;
      stepLight(crew, now);
      const p = beast.root.position;
      const shines = boss.mood === 'cracked' ? lampsFor(at, boss.round, p) : [];
      // While it hunts, only the side of the crystals it is on matters.
      const key = JSON.stringify([boss.mood, boss.round, now.broken, boss.mood === 'hunts' ? Math.round(p.x) : [Math.round(p.x * 2), Math.round(p.y * 2)]]);
      if (key !== hintsFor) {
        hintsFor = key;
        hints = bossHints(boss, { x: p.x, y: p.y }, { lamps: at, surface: level.surface, crystals: level.crystals, broken: now.broken, solid }, hints);
      }
      const ease = Math.min(1, dt * 5);
      crust.forEach((c, i) => {
        const at = i === boss.round;
        const lit = at && boss.mood === 'loose' ? 0.45 + Math.sin(t * 9) * 0.25 : at && boss.mood === 'cracked' ? 0.12 + boss.lit * 0.4 : 0;
        c.hit.value += (lit - c.hit.value) * ease;
        c.color.lerp(new THREE.Color(at && boss.mood === 'loose' ? LOOSE : at && boss.mood === 'cracked' ? GLOW : DARK), ease);
      });
      // The less crust, the brighter it shines.
      beast.base = boss.mood === 'free' ? 4.5 : 1 + boss.round * 0.55;
      if (beast.lamp) beast.lamp.color.set(boss.mood === 'free' ? GLOW : boss.mood === 'hunts' ? '#ff5a8c' : SUN);
      lamps.forEach(({ ring, orb, lamp }, i) => {
        const on = shines.includes(i);
        ring.open.value += ((on ? 0.5 + Math.sin(t * 5) * 0.1 : 0.12) - ring.open.value) * ease;
        orb.lit.value += ((on ? 1 : 0.15) - orb.lit.value) * ease;
        setLamp(lamp, on ? 4 : 0.8, on ? 4 : 1.6);
      });
      if (advice && toldIn <= 0 && crew.length > 1) {
        toldIn = TELL_AGAIN;
        w.say(advice, 4);
      }
    },
    marks(now) {
      const boss = now?.boss;
      return boss?.mood === 'cracked' && now?.giant ? lampsFor(at, boss.round, now.giant).map((i) => ({ at: lamps[i]!.at, color: SUN })) : [];
    },
    hints: (now) => (now?.boss ? hints : []),
  };
}
