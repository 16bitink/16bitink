/** The other players' fishes on this screen: where they swim, who they are, and what happens to them. */
import * as THREE from 'three';
import { dyed } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { crunch, pullIn } from '../play/food';
import { el } from '../ui/dom';
import type { PlayerCard, Swimmer } from './messages';
import { makeTrack, type Track } from './motion';
import { iconOf } from '../ui/cards';
import { boostOf, CLOAK_SEEN, type BoostId } from './boosts';
import { bites, fishOf, partySize, skinOf } from './rules';

/** A caught player goes into the mouth slower than a small fish, so everybody sees it. */
export const PULL = 0.4;
export interface Friend { readonly card: PlayerCard; readonly color: string; readonly fish: Fish; readonly track: Track; readonly tag: HTMLElement; readonly lamp: Lamp; points: number; safe: boolean; /** Seconds left in a bubble. */ trap: number; life: number; lives: number; inAir: boolean; boost: BoostId | null; /** Whose mouth it goes into right now. */ taken: Fish | undefined; /** Under a Leaf cloak and too far away to see. */ hidden: boolean; /** Next to the name: what it holds. */ readonly held: HTMLImageElement; readonly crown: HTMLElement }

export interface Friends {
  readonly all: ReadonlyMap<number, Friend>;
  /** Follows who is in the room. */
  seat(players: readonly PlayerCard[], you: number, colors: ReadonlyMap<number, string>): void;
  hear(s: Swimmer, t: number): void;
  /** `you` is missing while you only watch: then nothing is hidden from you. */
  /** Pulls a bitten friend into the mouth of `by`. */
  take(f: Friend, by: Fish): void;
  step(dt: number, t: number, show: number, you: Fish | undefined): void;
  /** Names over the fishes, once the camera has moved. The sign next to a name tells what it is to you. */
  pin(camera: THREE.Camera, you: Fish | undefined, now: { readonly crown: number | null; readonly dark: boolean; /** Nobody here eats anybody. */ readonly team: boolean }): void;
}

export function makeFriends(place: Place, ui: HTMLElement, /** Whoever is caught is gone for a while, and not in a bubble. */ eaten = false): Friends {
  const all = new Map<number, Friend>();
  const v = new THREE.Vector3();
  /** Lamps cannot be taken out of a place again, so one whose friend left waits here for the next. */
  const spare: Lamp[] = [];
  const lampOf = (color: string): Lamp => {
    const l = spare.pop();
    l?.color.set(color);
    return l ?? place.lamp(0, 0, 0, color, 0, 0, { shine: 0.45, behind: 2.3 });
  };
  const remove = (id: number, f: Friend): void => {
    f.fish.root.visible = false;
    f.lamp.power = f.lamp.halo = 0;
    spare.push(f.lamp);
    f.tag.remove();
    all.delete(id);
  };
  return {
    all,
    seat(players, you, colors) {
      for (const [id, f] of all) if (!players.some((p) => p.id === id)) remove(id, f);
      for (const card of players) {
        if (card.id === you || all.has(card.id)) continue;
        const kind = fishOf(card.fish).shape;
        const color = colors.get(card.id)!;
        const fish = makeFish(place.group, kind, dyed(kind, skinOf(card.color)), partySize(0), color);
        fish.root.visible = false;
        const tag = el('div', 'nametag', card.name);
        tag.style.color = color;
        const held = el('img');
        held.alt = '';
        held.hidden = true;
        const crown = el('i', 'crown');
        crown.hidden = true;
        tag.append(held, crown);
        ui.prepend(tag);
        all.set(card.id, { card, color, fish, track: makeTrack(), tag, lamp: lampOf(color), points: 0, safe: false, trap: 0, life: 0, lives: 1, inAir: false, boost: null, taken: undefined, hidden: false, held, crown });
      }
    },
    hear(s, t) {
      const f = all.get(s.id);
      if (!f) return;
      f.lives = s.lives;
      if (s.lives <= 0) {
        f.track.clear();
        if (!f.taken) f.fish.root.visible = false;
        return;
      }
      if (eaten && s.trap > 0) {
        f.trap = s.trap;
        f.track.clear();
        if (!f.taken) f.fish.root.visible = false;
        return;
      }
      f.track.push(t, s);
      f.points = s.points;
      f.safe = s.safe;
      f.trap = s.trap;
      f.life = Math.max(f.life, s.life);
      f.fish.size = partySize(s.points);
      f.fish.dir = s.dir;
      f.fish.stun = s.stun;
      if (s.boost === f.boost) return;
      f.boost = s.boost;
      f.held.hidden = !s.boost;
      if (s.boost) f.held.src = iconOf(s.boost);
      f.lamp.color.set(s.boost ? boostOf(s.boost).color : f.color);
    },
    take(f, by) {
      if (!f.fish.root.visible) return;
      f.taken = by;
      f.fish.caught = 0;
      f.fish.from.copy(f.fish.root.position);
    },
    step(dt, t, show, you) {
      for (const f of all.values()) {
        const { fish, track, lamp } = f;
        if (f.taken) {
          lamp.power = lamp.halo = 0;
          if (!pullIn(f.taken, fish, dt * PULL)) {
            pose(fish, dt);
            continue;
          }
          crunch({ place }, f.taken, f.color, true);
          f.taken = undefined;
          fish.caught = null;
          fish.shown = 0.01;
        }
        const at = track.at(show);
        f.hidden = false;
        const p = fish.root.position;
        if (!at) {
          fish.root.visible = false;
          lamp.power = lamp.halo = 0;
          continue;
        }
        p.set(at.x, at.y, 0);
        fish.v.set(at.vx, at.vy);
        pose(fish, dt);
        f.hidden = f.boost === 'cloak' && you !== undefined && p.distanceTo(you.root.position) > CLOAK_SEEN + fish.size + you.size;
        fish.root.visible = !f.hidden && (!f.safe || f.trap > 0 || Math.sin(t * 28) > -0.5);
        if (f.hidden) {
          lamp.power = lamp.halo = 0;
          continue;
        }
        lamp.p.set(p.x + fish.dir * 0.4, p.y + 0.2, 1.5);
        lamp.power = 1.6 + fish.size;
        lamp.halo = 1.2 + fish.size * 1.4;
        const wet = p.y < place.terrain.surface - 0.3;
        if (wet === f.inAir) {
          f.inAir = !wet;
          place.splash(p.x, 0.4 + fish.size * 0.4);
        }
        if (wet && Math.random() < dt * fish.v.length() * 4) place.spark(p.x - fish.dir * fish.shown * 1.7, p.y + (Math.random() - 0.5) * 0.6 * fish.shown, 0, -at.vx * 0.1, Math.random() - 0.5, lamp.color.getStyle(), 0.07 + Math.random() * 0.1, 0.6 + Math.random() * 0.6);
      }
    },
    pin(camera, you, { crown, dark, team }) {
      for (const { trap, card, fish, tag, track, hidden, taken, crown: worn } of all.values()) {
        const p = fish.root.position;
        v.set(p.x, p.y + fish.shown * 0.95 + 0.15, 0).project(camera);
        worn.hidden = card.id !== crown;
        const seen = !hidden && !taken && !(dark && you) && track.at(Infinity) !== undefined && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
        tag.style.visibility = seen ? 'visible' : 'hidden';
        const { size } = fish;
        tag.dataset['is'] = trap > 0 ? 'caught' : !you || team ? '' : bites(size, you.size) ? 'bigger' : bites(you.size, size) ? 'smaller' : 'same';
        if (seen) tag.style.transform = `translate(${((v.x + 1) / 2) * window.innerWidth}px, ${((1 - v.y) / 2) * window.innerHeight}px) translate(-50%, -100%)`;
      }
    },
  };
}
