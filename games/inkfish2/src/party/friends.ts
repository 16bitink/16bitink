/** The other players' fishes on this screen: where they swim, who they are, and what happens to them. */
import * as THREE from 'three';
import { dyed } from '../engine/assets';
import { makeFish, pose, type Fish } from '../engine/fish';
import type { Lamp } from '../engine/glow';
import type { Place } from '../engine/place';
import { el } from '../ui/dom';
import type { PlayerCard, Swimmer } from './messages';
import { makeTrack, type Track } from './motion';
import { bites, fishOf, partySize, skinOf } from './rules';

export interface Friend { readonly card: PlayerCard; readonly color: string; readonly fish: Fish; readonly track: Track; readonly tag: HTMLElement; readonly lamp: Lamp; points: number; safe: boolean; life: number; lives: number; inAir: boolean }

export interface Friends {
  readonly all: ReadonlyMap<number, Friend>;
  /** Follows who is in the room. */
  seat(players: readonly PlayerCard[], you: number, colors: ReadonlyMap<number, string>): void;
  hear(s: Swimmer, t: number): void;
  step(dt: number, t: number, show: number): void;
  /** Names over the fishes, once the camera has moved. The sign next to a name tells what it is to you. */
  pin(camera: THREE.Camera, you: Fish | undefined): void;
}

export function makeFriends(place: Place, ui: HTMLElement): Friends {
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
        ui.prepend(tag);
        all.set(card.id, { card, color, fish, track: makeTrack(), tag, lamp: lampOf(color), points: 0, safe: false, life: 0, lives: 1, inAir: false });
      }
    },
    hear(s, t) {
      const f = all.get(s.id);
      if (!f) return;
      f.lives = s.lives;
      if (s.lives <= 0) {
        f.track.clear();
        f.fish.root.visible = false;
        return;
      }
      f.track.push(t, s);
      f.points = s.points;
      f.safe = s.safe;
      f.life = Math.max(f.life, s.life);
      f.fish.size = partySize(s.points);
      f.fish.dir = s.dir;
    },
    step(dt, t, show) {
      for (const f of all.values()) {
        const { fish, track, lamp } = f;
        const at = track.at(show);
        const p = fish.root.position;
        if (!at) {
          fish.root.visible = false;
          lamp.power = lamp.halo = 0;
          continue;
        }
        p.set(at.x, at.y, 0);
        fish.v.set(at.vx, at.vy);
        pose(fish, dt);
        fish.root.visible = !f.safe || Math.sin(t * 28) > -0.5;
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
    pin(camera, you) {
      for (const { fish, tag, track } of all.values()) {
        const p = fish.root.position;
        v.set(p.x, p.y + fish.shown * 0.95 + 0.15, 0).project(camera);
        const seen = track.at(Infinity) !== undefined && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
        tag.style.visibility = seen ? 'visible' : 'hidden';
        const { size } = fish;
        tag.dataset['is'] = !you ? '' : bites(size, you.size) ? 'bigger' : bites(you.size, size) ? 'smaller' : 'same';
        if (seen) tag.style.transform = `translate(${((v.x + 1) / 2) * window.innerWidth}px, ${((1 - v.y) / 2) * window.innerHeight}px) translate(-50%, -100%)`;
      }
    },
  };
}
