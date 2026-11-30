import { SPECIES } from '../design';
import type { NpcSpecies } from '../level/types';
import { statsOf } from './body';
import { damage } from './combat';
import { ESCORT, FLEE_RATIO, HELIO, HUNT_MAX_RATIO, NPC, REST_SECONDS, radiusAtStep } from './constants';
import { isFriend, memberById, preyOf } from './prey';
import { newCell, type Cell, type World } from './state';
import { inLight } from './winter';

/**
 * Chapter 4's species (ai.ts dispatches here):
 * - catch (Sun-animalcule): drifts; its long arms (HELIO.reach own radii) catch what touches them; a toxin cloud shuts them.
 * - light (Euglena): swims to the nearest lit shaft and eats the snow algae there (steals your food).
 * - lurk (Frost Nipper): waits still in the dark, lunges at a colony member it sees; never follows into the light.
 * - escort (a lost Euglena, LevelDef.escorts): waits; follows you once you come close; saved inside a lit shaft.
 */

export interface Intent {
  readonly heading: number | null;
  readonly speed: number;
  readonly mood: Cell['mood'];
}
type Wander = (w: World, c: Cell, speed: number, dt: number) => Intent;

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const toward = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(b.y - a.y, b.x - a.x);
const away = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(a.y - b.y, a.x - b.x);
const spec = (c: Cell) => NPC[c.species as NpcSpecies];
const STILL: Intent = { heading: null, speed: 0, mood: 'swim' };

/** Nearest lit shaft to p (or null). */
export function nearestShaft(w: World, p: { x: number; y: number }): World['shafts'][number] | null {
  let best: World['shafts'][number] | null = null;
  let bestD = Infinity;
  for (const s of w.shafts) {
    if (s.strength < 0.5) continue;
    const d = dist(s, p) - s.r;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

// --- Sun-animalcule ----------------------------------------------------------------------------

export const armReach = (c: Cell): number => HELIO.reach * c.r;

export function catchArms(w: World, c: Cell, dt: number, wander: Wander): Intent {
  c.actT -= dt;
  c.aiT -= dt;
  const reach = armReach(c);
  if (c.act === 'shut') {
    if (c.actT <= 0) c.act = 'open';
    return { ...wander(w, c, spec(c).wander, dt), mood: 'hurt' };
  }
  if (w.clouds.some((cl) => dist(cl, c) < reach + cl.r * 0.8)) {
    c.act = 'shut';
    c.actT = HELIO.shut;
    return STILL;
  }
  if (c.act === 'caught' && c.actT > 0) return STILL;
  if (c.act === 'caught') {
    // the arms let go with a flick (you are thrown clear) and draw in to rest: 'shut', harmless, as after a cloud
    const p = w.player;
    const d = dist(c, p) || 1;
    if (d < reach + p.r) {
      p.ex += ((p.x - c.x) / d) * HELIO.flick * p.r;
      p.ey += ((p.y - c.y) / d) * HELIO.flick * p.r;
    }
    c.act = 'shut';
    c.actT = HELIO.rest;
    return STILL;
  }
  c.act = 'open';
  if (c.aiT <= 0) {
    // anything of the colony on the arms (not inside the body) is caught
    const targets: Cell[] = [w.player, ...(w.friends ? w.cells.filter(isFriend) : [])];
    for (const t of targets) {
      if (t.dead || t.focus !== 'in') continue;
      const d = dist(c, t);
      if (d > reach + t.r * 0.3 || d < c.r + t.r * 0.4) continue;
      if (t === w.player) {
        if (t.invuln > 0) continue;
        damage(w, t, HELIO.hurt, c.x, c.y, `arm:${c.species}`, false);
        w.held = HELIO.hold;
      } else {
        damage(w, t, HELIO.hurt, c.x, c.y, `arm:${c.species}`, false);
        t.stun = Math.max(t.stun, HELIO.hold);
      }
      w.events.push({ type: 'catch', by: c.id, target: t.id, x: t.x, y: t.y });
      c.act = 'caught';
      c.actT = HELIO.hold;
      c.aiT = HELIO.hold + HELIO.rest;
      return STILL;
    }
  }
  // it basks: drifts slowly into the light (so the shafts' warm water comes with arms in it)
  const shaft = nearestShaft(w, c);
  if (shaft && dist(c, shaft) > shaft.r * 0.6) return { heading: toward(c, shaft), speed: spec(c).wander * c.speedMul, mood: 'swim' };
  return wander(w, c, spec(c).wander * c.speedMul, dt);
}

// --- Euglena -----------------------------------------------------------------------------------

export function phototaxis(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  if (p.r >= c.r * FLEE_RATIO && dist(c, p) < c.r * 4) return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  const shaft = nearestShaft(w, c);
  if (!shaft) return wander(w, c, s.wander * c.speedMul, dt);
  if (dist(c, shaft) > shaft.r * 0.75) return { heading: toward(c, shaft), speed: s.rush * c.speedMul, mood: 'swim' };
  // in the light: the nearest snow alga (or plant bead) in the shaft
  let best: { x: number; y: number } | null = null;
  let bestD = s.sight * c.r;
  for (const f of w.food) {
    if ((f.kind !== 'snow' && f.kind !== 'plant') || f.focus !== 'in' || f.amount <= 0 || dist(f, shaft) > shaft.r) continue;
    const d = dist(c, f);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  if (best) return { heading: toward(c, best), speed: s.wander * c.speedMul, mood: 'graze' };
  return { heading: toward(c, shaft) + Math.sin(w.t + c.id) * 1.2, speed: s.wander * 0.6 * c.speedMul, mood: 'swim' };
}

// --- Frost Nipper ------------------------------------------------------------------------------

export function lurk(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  c.aiT -= dt;
  const shaft = inLight(w, c) ? nearestShaft(w, c) : null;
  if (shaft) {
    // the light is no place for it: back into the dark
    c.ai = 'rest';
    c.aiT = Math.max(c.aiT, 1);
    c.act = 'lurk';
    return { heading: away(c, shaft), speed: s.rush * 0.7 * c.speedMul, mood: 'flee' };
  }
  if (p.r >= c.r * FLEE_RATIO && dist(c, p) < s.sight * c.r) return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  if (c.ai === 'chase') {
    const q = memberById(w, c.prey);
    if (!q || c.aiT <= 0 || q.focus !== 'in' || inLight(w, q) || dist(c, q) > s.sight * c.r * 1.3) {
      c.ai = 'rest';
      c.aiT = REST_SECONDS;
      c.act = 'lurk';
      return STILL;
    }
    c.act = 'lunge';
    const lead = Math.min(0.5, dist(c, q) / (c.r * 8));
    return { heading: Math.atan2(q.y + (q.vy + q.ey) * lead - c.y, q.x + (q.vx + q.ex) * lead - c.x), speed: s.rush * c.speedMul, mood: 'chase' };
  }
  c.act = 'lurk';
  if (c.ai === 'rest' && c.aiT > 0) return STILL;
  const q = preyOf(w, c, (m) => m.r <= c.r * HUNT_MAX_RATIO && m.invuln <= 0 && !inLight(w, m));
  if (q) {
    c.ai = 'chase';
    c.aiT = c.chase;
    c.prey = q.id;
    return STILL;
  }
  c.ai = 'wander';
  return wander(w, c, s.wander * c.speedMul, dt); // creeps about the dark, barely moving
}

// --- lost Euglena (escort) -----------------------------------------------------------------------

export function spawnEscort(w: World, home: { x: number; y: number }): Cell {
  const sp = SPECIES.euglena;
  const c = newCell(w, {
    species: 'euglena', design: sp.design, x: home.x, y: home.y, r: sp.size * radiusAtStep(w.sizeStep), tier: w.sizeStep,
    hp: NPC.euglena.hp, behaviour: 'escort', act: 'lost', escortHome: { x: home.x, y: home.y },
  });
  w.cells.push(c);
  return c;
}

export function escort(w: World, c: Cell): Intent {
  const p = w.player;
  const d = dist(c, p);
  const R = p.r;
  if (c.act === 'saved') {
    const s = nearestShaft(w, c);
    return s && dist(c, s) > s.r * 0.4 ? { heading: toward(c, s), speed: 0.3, mood: 'swim' } : STILL;
  }
  if (c.act === 'follow' && inLight(w, c)) {
    c.act = 'saved';
    w.counters.escorted += 1;
    w.events.push({ type: 'escort', what: 'saved', target: c.id, x: c.x, y: c.y });
    return STILL;
  }
  if (c.act === 'lost') {
    if (d > ESCORT.call * R) return STILL;
    c.act = 'follow';
    w.events.push({ type: 'escort', what: 'follow', target: c.id, x: c.x, y: c.y });
  }
  if (d > ESCORT.lose * R) {
    c.act = 'lost';
    w.events.push({ type: 'escort', what: 'lost', target: c.id, x: c.x, y: c.y });
    return STILL;
  }
  const keep = ESCORT.keep * R + c.r;
  if (d < keep) return { heading: toward(c, p), speed: 0, mood: 'swim' };
  // keep up with you: as fast as you swim, a little faster when far behind
  const match = (statsOf(p.design).topSpeed * p.r) / Math.max(1e-6, statsOf(c.design).topSpeed * c.r);
  return { heading: toward(c, p), speed: match * Math.min(1.15, 0.6 + (d - keep) / (R * 4)), mood: 'swim' };
}

/** A lost Euglena popped: home again (lost) after a moment. */
export function escortPopped(w: World, c: Cell): void {
  if (!c.escortHome || c.act === 'saved') return;
  w.escortDue.push({ at: w.t + ESCORT.back, home: c.escortHome });
  w.events.push({ type: 'escort', what: 'lost', target: c.id, x: c.x, y: c.y });
}

export function escortsDue(w: World): void {
  if (!w.escortDue.length) return;
  const due = w.escortDue.filter((e) => e.at <= w.t);
  w.escortDue = w.escortDue.filter((e) => e.at > w.t);
  for (const e of due) spawnEscort(w, e.home);
}
