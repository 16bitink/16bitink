/** What the cold and the ember look like: frost at the edge of your screen, and warm sparks between friends. */
import { sound } from '../audio/sound';
import type { Fish } from '../engine/fish';
import { makeSeep } from '../engine/things';
import { SHIVER } from '../logic/cold';
import { setLamp, type World } from '../play/world';
import { el } from '../ui/dom';
import { makeEmber } from './ember';
import type { TeamHint } from './hint';
import { warmth, type HuddlerAt } from './huddle';
import type { CoopLevel } from './levels';
import type { TeamView } from './team';

const EMBER = '#ff9a3c';
const WARM = '#ffc060';
const SNOW = '#eafaff';
const SNOW_REACH = 9;
/** Radius of the ember, and how much it grows until it is awake. */
const COAL = 0.8;
const COAL_MORE = 1;
const AGAIN = 9;
/** A sign points at a friend farther away than this, once it is this cold. */
const FAR = 7;
const COOL = 0.3;

export interface HuddleScene {
  hear(v: TeamView, was: TeamView | null): void;
  step(dt: number, t: number, crew: readonly { readonly id: number; readonly fish: Fish }[], now: TeamView | null): void;
  /** What to write beside a friend's name. */
  noteOf(now: TeamView | null, id: number): string;
  /** Where your friend is, once you get cold. */
  hints(now: TeamView | null, crew: readonly { readonly id: number; readonly fish: Fish }[]): readonly TeamHint[];
  marks(): readonly { readonly at: readonly [number, number]; readonly color: string }[];
  dispose(): void;
}
const NOTHING: HuddleScene = { hear: () => undefined, step: () => undefined, noteOf: () => '', hints: () => [], marks: () => [], dispose: () => undefined };

export function makeHuddleScene(w: World, level: CoopLevel, me: number, ui: HTMLElement, nameOf: (id: number) => string): HuddleScene {
  const { heart } = level;
  if (!heart) return NOTHING;
  const cold = level.cold ?? -Infinity;
  const color = EMBER;
  const { place, you } = w;
  const [ex, ey] = heart.at;
  const coal = makeEmber(place.group, ex, ey, COAL);
  const ring = makeSeep(place.group, ex, ey, warmth(0), color);
  const lamp = place.lamp(ex, ey, 1, color, 3, 5, { shine: 0.8, behind: 2 });
  const frost = el('div', 'frosted');
  ui.prepend(frost);
  const mineIn = (v: TeamView | null): HuddlerAt | undefined => v?.huddle?.mates.find((m) => m.id === me);
  let grown = 0;
  let toldCold = 0;
  const doneIn = (v: TeamView | null): number => (v?.hunt?.filter((b) => b.left <= 0).length ?? 0) / Math.max(1, v?.hunt?.length ?? 1);

  /** Something warm drifts from one friend to the other. */
  function glow(dt: number, a: Fish, b: Fish): void {
    if (Math.random() > dt * 22) return;
    const k = Math.random();
    const [p, q] = [a.root.position, b.root.position];
    place.spark(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k + (Math.random() - 0.5) * 0.8, 0.4, (q.x - p.x) * 0.2, 0.5, WARM, 0.08 + Math.random() * 0.08, 0.9);
  }
  function snow(dt: number): void {
    if (Math.random() > dt * 26) return;
    const p = you.root.position;
    const at = (): number => (Math.random() * 2 - 1) * SNOW_REACH;
    place.spark(p.x + at(), p.y + at() * 0.6, at() * 0.15, 0.5, -0.8, SNOW, 0.06 + Math.random() * 0.07, 1.6);
  }
  return {
    hear(v, was) {
      const [now, then] = [mineIn(v), mineIn(was)];
      if (!now || !then) return;
      if (now.chill > SHIVER && then.chill <= SHIVER) {
        sound.play('knock', { pitch: 1.8, gain: 0.6 });
        w.say('You are freezing! Find a friend.', 3);
      }
    },
    step(dt, t, crew, now) {
      toldCold -= dt;
      const done = doneIn(now);
      const awake = done >= 1;
      grown += (done - grown) * Math.min(1, dt * 1.5);
      const full = grown;
      const beat = Math.sin(t * (1.4 + full * 1.6));
      coal.mesh.scale.setScalar(1 + full * COAL_MORE + beat * 0.05);
      coal.mesh.rotation.y = t * 0.12;
      coal.heat.value = 0.35 + full * 0.65;
      ring.mesh.scale.setScalar(warmth(grown) / warmth(0));
      ring.open.value = 0.08 + full * 0.2;
      setLamp(lamp, 2.4 + full * 7 + beat * 0.4, 4 + full * 8);
      const mine = mineIn(now);
      w.chill = mine?.chill ?? 0;
      frost.style.opacity = String(Math.max(0, w.chill * 1.15 - 0.1));
      const deep = you.root.position.y < cold && !awake;
      if (deep) snow(dt);
      if (deep && mine && !mine.close && w.chill > 0.08 && toldCold <= 0) {
        toldCold = AGAIN;
        w.say('Alone you get cold. Stay close to a friend!', 3);
      }
      const near = crew.filter((c) => now?.huddle?.mates.some((m) => m.id === c.id && m.close));
      for (const [i, a] of near.entries()) for (const b of near.slice(i + 1)) if (a.fish.root.position.distanceTo(b.fish.root.position) < 8) glow(dt, a.fish, b.fish);
    },
    noteOf: (now, id) => ((now?.huddle?.mates.find((m) => m.id === id)?.chill ?? 0) > SHIVER ? 'Freezing!' : ''),
    hints(now, crew) {
      const mine = mineIn(now);
      if (!mine || w.chill <= COOL) return [];
      const p = you.root.position;
      const near = crew.filter((c) => c.id !== me && c.fish.root.visible).sort((a, b) => a.fish.root.position.distanceTo(p) - b.fish.root.position.distanceTo(p))[0];
      if (!near || near.fish.root.position.distanceTo(p) <= FAR) return [];
      const { x, y } = near.fish.root.position;
      return [{ x, y, text: `Get warm with ${nameOf(near.id)}`, taken: false, yours: false, bare: true }];
    },
    marks: () => [{ at: heart.at, color }],
    dispose: () => frost.remove(),
  };
}
