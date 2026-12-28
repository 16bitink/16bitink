/** Now and then something happens: golden pearls rain down, a golden shoal passes, or every meal counts double. Missing one costs nothing. */
import { sound } from '../audio/sound';
import type { Lamp } from '../engine/glow';
import { makePearl } from '../engine/things';
import { gain } from '../play/food';
import { setLamp, type World } from '../play/world';

export type EventKind = 'pearls' | 'gold' | 'feast';
/** So many caught in one rain, and the sea thanks you: that is worth it at any size. */
export const THANKS = 6;
/** The first comes soon. After that there is time to explore in between. */
const FIRST = 45;
const EVERY = [80, 140] as const;
const LASTS: Readonly<Record<EventKind, number>> = { pearls: 22, gold: 26, feast: 22 };
const NAMES: Readonly<Record<EventKind, string>> = { pearls: 'Pearl rain', gold: 'Golden shoal', feast: 'Feeding frenzy' };
const CALLS: Readonly<Record<EventKind, string>> = { pearls: `Pearl rain! Catch ${THANKS}, and the sea shows you something hidden.`, gold: 'A golden shoal swims by! Each one is a feast.', feast: 'Feeding frenzy! Every meal counts double.' };
/** So many fall in one rain, each only once: three for every one you need. A new one this often, in seconds. */
export const DROPS = 18;
const DROP_EVERY = 1;
/** What a falling pearl is worth in each region. */
const WORTH = [4, 9, 16, 24, 32] as const;
const GOLD = '#ffd75a';
/** Lower than this, or under the ground, no pearl rain gets to you. */
const DEEP = -20;

export interface SeaEvents {
  /** What goes on now, for the line under your lives. */
  readonly label: string | undefined;
  readonly kind: EventKind | undefined;
  step(dt: number, region: number, quiet: boolean): void;
  /** For the bots, and for a test by hand. */
  begin(kind: EventKind): void;
  stop(): void;
}

export interface EventNews {
  golden(seconds: number): void;
  /** You caught enough golden pearls. */
  thanks(): void;
  /** Whether this would give you anything now: a full-grown fish has no use for more to eat. */
  useful(kind: EventKind): boolean;
}
export function makeEvents(w: World, on: EventNews): SeaEvents {
  let kind: EventKind | undefined;
  let left = 0;
  let next = FIRST;
  let last: EventKind | undefined;
  let caught = 0;
  const pearls: { readonly mesh: ReturnType<typeof makePearl>['mesh']; readonly lamp: Lamp; on: boolean; wait: number; sway: number }[] = [];
  const under = (): boolean => w.place.field.buried(w.you.root.position.x, w.you.root.position.y) || w.you.root.position.y < DEEP;

  function begin(which: EventKind): void {
    kind = last = which;
    left = LASTS[which];
    caught = 0;
    w.say(CALLS[which], 4.5);
    sound.play('lantern', { pitch: 1.2 });
    if (which === 'gold') on.golden(LASTS.gold);
    if (which === 'feast') w.feast = 2;
    if (which !== 'pearls') return;
    while (pearls.length < DROPS) {
      const { mesh } = makePearl(w.place.group, 0, 0, 0.3, GOLD);
      pearls.push({ mesh, lamp: w.place.lamp(0, 0, 0.6, GOLD, 0, 0, { shine: 0.8 }), on: false, wait: 0, sway: Math.random() * 6 });
    }
    pearls.forEach((q, i) => {
      q.on = false;
      q.mesh.visible = false;
      q.wait = i * DROP_EVERY;
    });
  }
  const put = (q: (typeof pearls)[number], shows: boolean): void => {
    q.on = q.mesh.visible = shows;
    setLamp(q.lamp, shows ? 1.8 : 0, shows ? 1.7 : 0);
  };
  function stop(): void {
    kind = undefined;
    w.feast = 1;
    next = EVERY[0] + Math.random() * (EVERY[1] - EVERY[0]);
  }
  function rain(dt: number, region: number): void {
    const p = w.you.root.position;
    const { x, y, across, up } = w.sight!;
    for (const q of pearls) {
      if (!q.on) {
        if (kind !== 'pearls' || (q.wait -= dt) > 0) continue;
        // From above the picture, or from the surface.
        q.mesh.position.set(x + (Math.random() * 2 - 1) * across * 0.8, Math.min(w.level.surface - 0.3, y + up + 1), 0.1);
        if (w.place.field.solid(q.mesh.position.x, q.mesh.position.y) < 0.4) continue;
        put(q, true);
        w.place.burst(q.mesh.position.x, q.mesh.position.y, GOLD, 8, 2, 0.7);
      }
      const at = q.mesh.position;
      at.y -= dt * 1.9;
      at.x += Math.sin(at.y * 0.9 + q.sway) * dt * 0.7;
      q.lamp.p.set(at.x, at.y, 0.7);
      if (Math.hypot(at.x - p.x, at.y - p.y) < 0.7 + w.you.size && w.air <= 0) {
        put(q, false);
        q.wait = Infinity;
        caught++;
        w.place.burst(at.x, at.y, GOLD, 30, 5);
        sound.play('pearl', { pitch: 1 + caught * 0.04, gain: 0.7 });
        gain(w, WORTH[region]! * (w.feast ?? 1));
        if (caught === THANKS) on.thanks();
      } else if (w.place.field.solid(at.x, at.y) < 0.3 || at.y < y - up - 2) {
        w.place.burst(at.x, at.y, GOLD, 8, 1.6, 0.6);
        put(q, false);
        q.wait = Infinity;
      }
    }
    // All of them have fallen.
    if (kind === 'pearls' && pearls.every((q) => !q.on && q.wait === Infinity)) stop();
  }
  return {
    get label() {
      if (kind === 'pearls') return caught < THANKS ? `Golden pearls: ${caught} of ${THANKS} · ${Math.ceil(left)} s` : `Golden pearls: ${caught}`;
      return kind && `${NAMES[kind]}: ${Math.ceil(left)} s`;
    },
    get kind() {
      return kind;
    },
    begin, stop,
    step(dt, region, quiet) {
      rain(dt, region);
      if (kind) {
        if ((left -= dt) <= 0 || quiet) stop();
        return;
      }
      if (quiet || (next -= dt) > 0) return;
      const all = (['pearls', 'gold', 'feast'] as const).filter((k) => on.useful(k) && !(k === 'pearls' && under()));
      const fresh = all.filter((k) => k !== last);
      const can = fresh.length ? fresh : all;
      const which = can[Math.floor(Math.random() * can.length)];
      if (which) begin(which);
      else next = 10;
    },
  };
}
