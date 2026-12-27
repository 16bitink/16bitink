/** The root eels of a level for friends on screen. The host says what each one does, and every screen moves it by that. */
import { sound } from '../audio/sound';
import { makeFish, point, pose } from '../engine/fish';
import { DEEP, EEL_SIZE, headFor, nearer, REACH } from '../logic/eel';
import { EYE_BACK, EYE, slide } from '../play/eel';
import { setLamp, type World } from '../play/world';
import type { Spot } from './light';
import { inLineOf, SNIFFS } from './rootEels';
import type { TeamView } from './team';

const TELL_AGAIN = 7;
const HEARD = 18;

export interface EelScene {
  hear(v: TeamView, was: TeamView | null): void;
  step(dt: number, crew: readonly (Spot & { readonly mine: boolean; readonly sweet: boolean })[], now: TeamView | null): void;
}
export function makeEelScene({ place, you, say }: World): EelScene {
  const eels = place.field.holes.map((hole) => {
    const fish = makeFish(place.group, 'eel', 'eel', EEL_SIZE, '#c06bff');
    fish.dread.value = 1;
    return { hole, fish, out: DEEP, reach: hole.eel.reach ?? REACH, lamp: place.lamp(hole.x, hole.y, 0.9, EYE, 0, 0, { shine: 0.8 }) };
  });
  let sayIn = 0;
  const far = (o: (typeof eels)[number]): number => Math.hypot(you.root.position.x - o.hole.x, you.root.position.y - o.hole.y);
  return {
    hear(v, was) {
      if (!was) return;
      eels.forEach((o, i) => {
        const mood = v.eels[i];
        if (mood === was.eels[i] || far(o) > HEARD) return;
        if (mood === 'warn') sound.play('growl', { gain: 0.45, pitch: 1.5 });
        if (mood === 'strike') sound.play('dash', { pitch: 0.7 });
        if (mood === 'hold') Object.assign(o.fish, { shut: 0.8, chomp: 1 });
      });
    },
    step(dt, crew, now) {
      sayIn -= dt;
      const sweet = crew.filter((c) => c.sweet);
      const smells = (o: (typeof eels)[number]): boolean => sweet.some((c) => Math.hypot(c.x - o.hole.x, c.y - o.hole.y) < SNIFFS);
      eels.forEach((o, i) => {
        const mood = now?.eels[i] ?? 'hide';
        const { hole: { x, y, ux, uy }, fish } = o;
        const { to, speed } = headFor(mood, o.reach);
        o.out = nearer(o.out, to, speed * dt);
        fish.want = mood === 'strike' ? 1 : mood === 'warn' ? 0.35 : 0;
        if (mood === 'warn') fish.flash = 1;
        fish.v.set(mood === 'strike' ? 9 : 1.5, 0);
        pose(fish, dt);
        point(fish, ux, uy);
        slide(fish, x, y, ux, uy, o.out);
        const busy = smells(o);
        const eyes = mood === 'warn' ? 1 : mood === 'strike' ? 0.7 : mood === 'watch' ? 0.4 : 0;
        const ahead = o.out - EYE_BACK * EEL_SIZE;
        o.lamp.p.set(x + ux * ahead, y + uy * ahead, 1);
        // Pink eyes: it only wants the friend who smells sweet.
        o.lamp.color.set(busy ? '#ff7fb0' : EYE);
        const ease = Math.min(1, dt * 12);
        setLamp(o.lamp, o.lamp.power + (eyes * 4.5 - o.lamp.power) * ease, o.lamp.halo + (eyes * 2.8 - o.lamp.halo) * ease);
      });
      const by = eels.find((o) => far(o) < 8.5);
      if (!by || sayIn > 0) return;
      const { along, across } = inLineOf(by.hole, you.root.position);
      const mine = crew.some((c) => c.mine && c.sweet);
      sayIn = TELL_AGAIN;
      say(mine ? (across < 4 && along < by.reach + 2 ? 'It is after you! Keep out of its line.' : 'It only wants you. Stay near, and your friends can pass.') : smells(by) ? 'It only smells your friend. Pass it now!' : 'A root eel! It strikes at whoever swims past its hole.', 3);
    },
  };
}
