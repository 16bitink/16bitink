/** Keeps the small fish spread over the whole sea: new ones come where there are fewest, and crowds nobody sees are thinned out. */
import { preyWorth } from './rules';

interface At { readonly x: number; readonly y: number }
export interface Food extends At { readonly size: number }

/** Fish of another size count as this much farther away: each size of player needs food everywhere. */
const OTHER_KIND = 1.6;
/** So many neighbours this near are a crowd. */
const NEAR = 6;
const CROWD = 4;
/** A little more than a screen shows to each side, and up and down. */
const SEEN_X = 20;
const SEEN_Y = 13;

/** The spot with the most room around it for a fish of this size. */
export function emptiest(spots: readonly At[], size: number, others: readonly Food[]): At | undefined {
  const kind = preyWorth(size);
  const room = (s: At): number => others.reduce((least, o) => Math.min(least, Math.hypot(o.x - s.x, o.y - s.y) * (preyWorth(o.size) === kind ? 1 : OTHER_KIND)), Infinity);
  return spots.map((s) => ({ s, room: room(s) })).reduce<{ s: At; room: number } | undefined>((best, o) => (!best || o.room > best.room ? o : best), undefined)?.s;
}
export const outOfSight = (f: At, players: readonly At[]): boolean => players.every((p) => Math.abs(p.x - f.x) > SEEN_X || Math.abs(p.y - f.y) > SEEN_Y);
/** The fish in the thickest crowd, if there is one. Only those in `may` are asked. */
export function mostCrowded<T extends Food>(all: readonly T[], may: (f: T) => boolean): T | undefined {
  let found: { readonly f: T; readonly count: number } | undefined;
  for (const f of all) {
    if (!may(f)) continue;
    const count = all.filter((o) => o !== f && Math.hypot(o.x - f.x, o.y - f.y) < NEAR).length;
    if (count >= CROWD && count > (found?.count ?? 0)) found = { f, count };
  }
  return found?.f;
}
