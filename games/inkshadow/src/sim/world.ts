import { MANA } from './constants';
import { hasAffix, rarityStat, ROBES } from './items';
import type { Profile } from './profile';
import type { RoomKind } from './rooms/types';
import type { SimEvent, World } from './state';

/** Small helpers every sim system uses. */
export function newId(w: World): number {
  w.nextId += 1;
  return w.nextId;
}

export function emit(w: World, e: SimEvent): void {
  w.events.push(e);
}

export function setProfile(w: World, p: Profile): void {
  w.profile = p;
}

export function roomKind(w: World, room: number): RoomKind | null {
  return w.layout.rooms[room]?.kind ?? null;
}

export function roomAtPx(w: World, x: number, y: number, tile: number): number {
  const tx = Math.floor(x / tile);
  const ty = Math.floor(y / tile);
  if (tx < 0 || ty < 0 || tx >= w.layout.w || ty >= w.layout.h) return -1;
  return w.layout.roomAt[ty * w.layout.w + tx]!;
}

/** Flint's mana pool this loop: the kept maximum plus the robe and affixes. */
export function flintManaMax(w: World): number {
  const f = w.flint;
  const robe = (ROBES[f.robe.def]?.mana ?? 0) * rarityStat(f.robe);
  return Math.min(MANA.cap + 20, Math.round(w.profile.manaMax + robe + 8 * hasAffix([f.wand, f.robe, f.charm], 'deep')));
}

export function addStat(rec: Partial<Record<string, number>>, key: string, n: number): void {
  rec[key] = (rec[key] ?? 0) + n;
}
