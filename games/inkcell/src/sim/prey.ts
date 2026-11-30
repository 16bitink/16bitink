import { NPC } from './constants';
import type { Cell, World } from './state';
import type { NpcSpecies } from '../level/types';
import { darkSight } from './world';

/**
 * Who a hunter goes for. Without allies or lost Euglenas (w.friends 0) that is always the player, so chapters
 * 1-3 play exactly as before; with them, the nearest colony member (player, sister, an escorted Euglena) it sees.
 */

export const isFriend = (c: Cell): boolean => c.ally || c.escortHome !== null;
const sight = (w: World, c: Cell): number => NPC[c.species as NpcSpecies].sight * c.r * darkSight(w);

export function sees(w: World, c: Cell, q: Cell): boolean {
  return q.focus === 'in' && w.status === 'playing' && Math.hypot(c.x - q.x, c.y - q.y) < sight(w, c);
}

/** The colony member nearest to c that it can see (the player when there are no friends). `ok` filters candidates. */
export function preyOf(w: World, c: Cell, ok: (q: Cell) => boolean = () => true): Cell | null {
  if (!w.friends) return ok(w.player) && sees(w, c, w.player) ? w.player : null;
  let best: Cell | null = null;
  let bestD = sight(w, c);
  const consider = (q: Cell): void => {
    if (q.dead || q.focus !== 'in' || !ok(q)) return;
    if (q.escortHome && q.act !== 'follow') return; // a lost Euglena keeps still and hidden; a saved one is in the light
    const d = Math.hypot(c.x - q.x, c.y - q.y);
    if (d < bestD && w.status === 'playing') {
      bestD = d;
      best = q;
    }
  };
  consider(w.player);
  for (const q of w.cells) if (isFriend(q)) consider(q);
  return best;
}

/** The colony member with this id (0 = player). */
export function memberById(w: World, id: number): Cell | null {
  if (id === 0) return w.player;
  return w.cells.find((q) => q.id === id && !q.dead) ?? null;
}
