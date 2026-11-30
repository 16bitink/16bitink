import { EXT_DRAG, JAWS_SWALLOW, NPC, SHELL, SNACK_RATIO } from './constants';
import type { Cell, World } from './state';
import type { NpcSpecies } from '../level/types';
import { armsOf, eats, isHunter } from './prey';
import { darkSight } from './world';

/**
 * Shelled cells (owner, 2026-11-30): a cell whose design wears plates (the Foram's front shell) turns the plated
 * side toward the nearest threat it sees: you or a sister when you could hurt it, or a hunter that would eat it
 * (the food chain). It turns at no more than SHELL.turn rad/s (so circling round it works), holds, and backs off
 * slowly when the threat is close. Nothing about: it grazes as before. A threat that would swallow it whole is
 * not met with the shell: it runs (from you by the graze behaviour's own flee).
 */

export interface ShellIntent {
  readonly heading: number | null;
  readonly speed: number;
  readonly mood: Cell['mood'];
  readonly turn?: number;
}

/** Could a hurt c: bite or sting it, or swallow it whole with any mouth. */
function couldHurt(a: Cell, c: Cell): boolean {
  const arms = armsOf(a.design);
  return arms.bites || arms.spiky || c.r < a.r * SNACK_RATIO;
}

/** The nearest threat c sees, or null. Allocation-free (one pass, box rejects). */
export function shellThreat(w: World, c: Cell): Cell | null {
  if (w.status !== 'playing') return null;
  const range = NPC[c.species as NpcSpecies].sight * c.r * darkSight(w);
  let best: Cell | null = null;
  let bestD = range;
  const p = w.player;
  if (p.focus === 'in' && !p.dead && couldHurt(p, c)) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  for (const q of w.cells) {
    if (q === c || q.dead || q.focus !== 'in' || Math.abs(q.x - c.x) > bestD || Math.abs(q.y - c.y) > bestD) continue;
    if (!(q.ally && couldHurt(q, c)) && !eats(q, c)) continue;
    const d = Math.hypot(c.x - q.x, c.y - q.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return best;
}

/** Plated cells (not hunters: they have their own plans) turn a plate to their threat; null when there is none (or it would swallow c whole: run instead). */
export function shellUp(w: World, c: Cell, dt: number): ShellIntent | null {
  if (!armsOf(c.design).plated || c.focus !== 'in' || isHunter(c)) return null;
  const t = shellThreat(w, c);
  if (!t) return null;
  if (c.r < t.r * JAWS_SWALLOW) {
    // it would be swallowed shell and all: from you it runs as before (graze), from a hunter it runs too
    return t === w.player ? null : { heading: Math.atan2(c.y - t.y, c.x - t.x), speed: NPC[c.species as NpcSpecies].rush * c.speedMul, mood: 'flee' };
  }
  const d = Math.hypot(t.x - c.x, t.y - c.y);
  const toThreat = Math.atan2(t.y - c.y, t.x - c.x);
  // the plate that needs the least turn to face it (the Foram has one, at its front)
  let heading = toThreat;
  let least = Infinity;
  for (const center of armsOf(c.design).plates) {
    const h = toThreat - center;
    const turn = Math.abs(Math.atan2(Math.sin(h - c.angle), Math.cos(h - c.angle)));
    if (turn < least) {
      least = turn;
      heading = h;
    }
  }
  if (d < (c.r + t.r) * SHELL.back) {
    // back off, shell first: a steady push behind it (pushes decay at EXT_DRAG, so this holds ~SHELL.backSpeed radii/s)
    const v = SHELL.backSpeed * c.r * EXT_DRAG * dt;
    c.ex -= Math.cos(toThreat) * v;
    c.ey -= Math.sin(toThreat) * v;
  }
  return { heading, speed: 0, mood: 'swim', turn: SHELL.turn };
}
