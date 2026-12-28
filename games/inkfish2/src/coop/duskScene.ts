/** The Duskmane on screen: the buds on its back, the old roots it is tangled in, the way it gets its light back, and what to do next in words. */
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import { makeKnot, makePearl } from '../engine/things';
import type { World } from '../play/world';
import type { BossScene } from './bossScene';
import { BACK_BUDS } from './dusk';
import type { TeamView } from './team';

export const DUSK_PICTURES = ['duskmane', 'duskmane_n'] as const;
const NIGHT = '#b48cff';
const DAY = '#ffd76a';
const LEAF = '#b6ff6a';
/** Where the buds and the roots are on its body, in its own measure. */
const BUDS = [[-0.41, 0.31], [0.33, 0.42], [0.86, 0.35]] as const;
const ROOTS = [[-0.75, 0.02, 0.33], [0.2, -0.06, 0.42]] as const;
const TELL_AGAIN = 10;

export function makeDuskScene(w: World, beast: Fish): BossScene {
  const { place } = w;
  const buds = BUDS.map(([x, y]) => {
    const orb = makePearl(beast.inner, x, y, 0.1, DAY);
    orb.mesh.position.z = 0.22;
    return { ...orb, lamp: place.lamp(0, 0, 1.2, NIGHT, 1, 1.4, { shine: 0.6 }) };
  });
  const roots = ROOTS.map(([x, y, r]) => makeKnot(beast.inner, { x, y, r, need: 99 }, 'bark', '#6a4a1c', place.rnd));
  let toldIn = 0;
  const say = (text: string, seconds = 5): void => {
    toldIn = TELL_AGAIN;
    w.say(text, seconds);
  };
  /** What helps now, for whoever does not get on. */
  function advice({ boss }: TeamView): string {
    if (boss?.mood === 'cracked') return 'Quick, the great seed! Carry it to the Duskmane, two of you together.';
    if (boss?.mood === 'loose') return 'Push its old roots off: one of you from the left, one from the right!';
    if (boss?.round === 0) return boss.lit > 0 ? 'Its buds are open! Touch its back from behind, not its mouth.' : 'It swims after the lantern. Lead it, so your light falls on its back!';
    return 'Lead it over a spring with the lantern, while a friend waits at the plate!';
  }
  function hear(v: TeamView, was: TeamView | null): void {
    const now = v.boss;
    if (!now) return;
    roots.forEach((r) => (r.mesh.visible = now.round < 2));
    const had = was?.boss;
    if (!had) return;
    const p = beast.root.position;
    if (now.round > had.round) {
      place.burst(p.x, p.y, now.round > 2 ? DAY : LEAF, 170, 11, 2);
      place.ring(p.x, p.y, DAY, 7);
      sound.play(now.round === 2 ? 'shatter' : 'lantern', { pitch: 0.7 });
      sound.play('win');
      w.kick = Math.max(w.kick, 0.4);
      say(now.round === 1 ? 'All its buds are awake! Now lead it over a spring, and let a friend at the plate throw it up.' : now.round === 2 ? 'The old roots are off! It still has no light. Throw it up again, then bring it the great seed.' : 'The Duskmane shines again! It opens the way to the light for you.', 6);
    } else if (now.tries > had.tries) say('It let you go. Get ready and try this part again!');
    else if (now.hits > had.hits) {
      place.burst(p.x, p.y + 1, DAY, 90, 7, 1.4);
      sound.play('lantern', { pitch: 1 + now.hits * 0.12 });
      say(`A bud on its back is awake! ${BACK_BUDS - now.hits} to go. Swim off and come again.`, 3.5);
    } else if (now.mood !== 'hunts' && had.mood === 'hunts') {
      place.splash(p.x, 1.4);
      sound.play('door');
      w.kick = Math.max(w.kick, 0.4);
      say(now.mood === 'loose' ? 'Up it goes! Push its old roots off: one of you from the left, one from the right!' : 'Up it goes! Now carry the great seed to it, two of you together.');
    } else if (now.mood === 'hunts' && had.mood !== 'hunts') say('It swims again. Lead it over a spring once more!', 4);
  }
  return {
    hear,
    step(dt, t, crew, now) {
      const boss = now?.boss;
      if (!boss) return;
      toldIn -= dt;
      const ease = Math.min(1, dt * 5);
      const { x, y } = beast.root.position;
      const { dir } = beast;
      buds.forEach(({ lit, lamp }, i) => {
        const awake = boss.round > 0 || i < boss.hits;
        const open = !awake && boss.mood === 'hunts' && boss.lit > 0;
        lit.value += ((awake ? 1 : open ? 0.6 + Math.sin(t * 7) * 0.3 : 0.08) - lit.value) * ease;
        const [bx, by] = BUDS[i]!;
        lamp.p.set(x + bx * dir * beast.size, y + by * beast.size, 1.2);
        lamp.color.set(awake || open ? DAY : NIGHT);
        lamp.power += ((awake ? 2.6 : open ? 3 : 0.7) - lamp.power) * ease;
      });
      beast.base = boss.mood === 'free' ? 4.2 : 1 + boss.round * 0.6;
      beast.lamp?.color.set(boss.mood === 'free' ? DAY : boss.mood === 'hunts' ? '#ff8a4a' : LEAF);
      // Only where it can be of use: near it.
      if (toldIn <= 0 && crew.length > 1 && boss.mood !== 'free' && Math.hypot(w.you.root.position.x - x, w.you.root.position.y - y) < 22) say(advice(now), 4);
    },
    marks: () => [],
  };
}
