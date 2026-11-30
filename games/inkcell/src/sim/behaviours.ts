import { BELL, DARTER, FLEE_RATIO, GLOW, HUNT_MAX_RATIO, NPC, REST_SECONDS, SPARKER, STALKER } from './constants';
import type { Cell, World } from './state';
import type { NpcSpecies } from '../level/types';
import { damage } from './combat';
import { darkSight } from './world';
import { isFriend, memberById, preyOf, sees as seesPrey } from './prey';

/**
 * The paid chapters' NPC behaviours (ai.ts dispatches here):
 * - charge (Stalker): sees you, aims (turning) STALKER.aim s, charges in a straight line, then needs a moment to turn.
 * - zap (Sparker): drifts; every SPARKER.period s it glows and zaps everything near it. A shock stun resets its beat.
 * - anchor (Bell cell): sits on a stalk, whirls plant beads in; touched, it snaps back to its stalk.
 * - pack (Darter): fast hunters that chase only as a pack and scatter when you face them or a mate is hurt.
 * - glow (Dinoflagellate): drifts and spins; bumped, it flashes blue (a light in the dark that shows you to hunters).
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

/** Sees the player (the dark shortens sight unless a flash lights the player). */
export function seesPlayer(w: World, c: Cell): boolean {
  return w.player.focus === 'in' && w.status === 'playing' && dist(c, w.player) < spec(c).sight * c.r * darkSight(w);
}

export function charge(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  c.actT -= dt;
  if (seesPlayer(w, c) && p.r >= c.r * FLEE_RATIO && c.act !== 'charge') {
    c.act = null;
    return { heading: away(c, p), speed: s.rush * c.speedMul * 0.8, mood: 'flee' };
  }
  if (c.act === 'aim') {
    if (c.actT <= 0) {
      c.act = 'charge';
      c.actT = STALKER.charge;
      c.aim = c.angle;
    }
    return { heading: toward(c, memberById(w, c.prey) ?? p), speed: 0.05, mood: 'chase' };
  }
  if (c.act === 'charge') {
    const edge = Math.hypot(c.x, c.y) > w.dropR - c.r * 1.5;
    if (c.actT <= 0 || edge) {
      c.act = 'recover';
      c.actT = STALKER.recover;
    }
    return { heading: c.aim, speed: s.rush * c.speedMul, mood: 'chase' };
  }
  if (c.act === 'recover') {
    if (c.actT <= 0) {
      c.act = null;
      c.ai = 'rest';
      c.aiT = 0.8;
    }
    return { heading: null, speed: 0, mood: 'swim' };
  }
  c.aiT -= dt;
  if (c.ai !== 'rest' || c.aiT <= 0) {
    c.ai = 'wander';
    // you, or (food chain) a smaller cell of another kind; it never went for sisters and still doesn't
    const q = preyOf(w, c, (m) => !isFriend(m) && m.r <= c.r * HUNT_MAX_RATIO && m.invuln <= 0);
    if (q) {
      c.act = 'aim';
      c.actT = STALKER.aim;
      c.prey = q.id;
    }
  }
  return wander(w, c, s.wander * c.speedMul, dt);
}

/** After a Stalker's bite it recovers (no chain bites). */
export function afterCharge(c: Cell): void {
  if (c.behaviour !== 'charge') return;
  c.act = 'recover';
  c.actT = STALKER.recover;
}

export function zap(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  if (c.stun > 0) {
    c.act = null;
    c.actT = SPARKER.period; // a shock resets its beat
    return { heading: null, speed: 0, mood: 'stunned' };
  }
  if (c.aiT === 0 && c.act === null && c.actT === 0) {
    c.actT = SPARKER.period; // a new Sparker starts its beat (no zap the moment it appears)
    c.aiT = 1;
  }
  c.actT -= dt;
  if (c.act === 'zap' && c.actT < SPARKER.period - 0.3) c.act = null;
  if (c.act === null && c.actT <= SPARKER.charge) c.act = 'charging';
  if (c.actT <= 0) {
    c.act = 'zap';
    c.actT = SPARKER.period;
    sparkerZap(w, c);
  }
  const intent = wander(w, c, s.wander * c.speedMul, dt);
  return c.act === 'charging' ? { ...intent, speed: intent.speed * 0.3 } : intent;
}

function sparkerZap(w: World, c: Cell): void {
  if (c.focus !== 'in') return;
  const reach = SPARKER.reach * c.r;
  const p = w.player;
  let hit = -1;
  if (dist(c, p) - p.r <= reach && damage(w, p, SPARKER.hurt, c.x, c.y, `zap:${c.species}`, false)) hit = 0;
  for (const o of w.cells) {
    if (o === c || o.dead || o.focus !== 'in' || dist(c, o) - o.r > reach) continue;
    o.stun = Math.max(o.stun, SPARKER.stun);
  }
  w.events.push({ type: 'zap', by: c.id, target: hit, x: c.x, y: c.y });
}

export function anchor(w: World, c: Cell, dt: number): Intent {
  const home = c.home ?? (c.home = { x: c.x, y: c.y });
  c.actT -= dt;
  const p = w.player;
  const touched = dist(c, p) < (c.r + p.r) * 1.05;
  if (touched && c.act !== 'snap') {
    c.act = 'snap';
    c.actT = BELL.snap;
  }
  if (c.act === 'snap') {
    // the stalk coils: the bell jerks back to its foot and stays shut a moment
    const k = Math.min(1, dt * 10);
    c.x += (home.x - c.x) * k;
    c.y += (home.y - c.y) * k;
    if (c.actT <= 0) c.act = 'whirl';
    return { heading: null, speed: 0, mood: 'hurt' };
  }
  c.act = 'whirl';
  // the stalk stretches out from its foot; the bell faces out and whirls food in
  const stalk = BELL.stalk * c.r;
  const out = Math.atan2(c.y - home.y, c.x - home.x) || c.angle;
  const want = { x: home.x + Math.cos(out) * stalk, y: home.y + Math.sin(out) * stalk };
  const k = Math.min(1, dt * 2);
  c.x += (want.x - c.x) * k;
  c.y += (want.y - c.y) * k;
  const mx = c.x + Math.cos(c.angle) * c.r;
  const my = c.y + Math.sin(c.angle) * c.r;
  for (const f of w.food) {
    if (f.kind !== 'plant' || f.focus !== 'in' || f.amount <= 0) continue;
    const d = Math.hypot(f.x - mx, f.y - my);
    if (d > BELL.reach * c.r || d < 1e-6) continue;
    const v = BELL.pull * c.r * dt;
    f.x += ((mx - f.x) / d) * v;
    f.y += ((my - f.y) / d) * v;
    if (d < f.r + c.r * 0.3) {
      f.amount -= dt * 0.8;
      if (f.amount <= 0 && f.life === Infinity) w.plantDue.push(w.t + (w.level.steps[w.sizeStep]?.plantRespawn ?? 3));
    }
  }
  c.angle += Math.sin(w.t * 0.7 + c.id) * dt * 0.6;
  return { heading: null, speed: 0, mood: 'graze' };
}

export function pack(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  c.aiT -= dt;
  c.actT -= dt;
  if (c.act === 'scatter' && c.actT > 0) return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  if (c.act === 'scatter') c.act = null;
  const sees = seesPlayer(w, c);
  const d = dist(c, p);
  // cowardly: the player swimming at it, or simply bigger
  const facing = Math.abs(Math.atan2(Math.sin(toward(p, c) - p.angle), Math.cos(toward(p, c) - p.angle))) < DARTER.faceCone;
  if (sees && (p.r >= c.r * FLEE_RATIO || (facing && d < DARTER.face * c.r && Math.hypot(p.vx, p.vy) > p.r * 0.8))) {
    c.act = 'scatter';
    c.actT = 0.9;
    return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  }
  if (c.ai === 'rest') {
    if (c.aiT <= 0) c.ai = 'wander';
    return wander(w, c, s.wander * c.speedMul, dt);
  }
  const mates = w.cells.filter((o) => o !== c && !o.dead && o.species === c.species && o.focus === 'in' && dist(o, c) < DARTER.pack * c.r).length;
  if (c.ai === 'chase') {
    const q = memberById(w, c.prey) ?? p;
    if (c.aiT <= 0 || !(q === p ? sees : seesPrey(w, c, q)) || mates === 0) {
      c.ai = 'rest';
      c.aiT = REST_SECONDS;
    }
    return { heading: toward(c, { x: q.x + q.vx * 0.3, y: q.y + q.vy * 0.3 }), speed: s.rush * c.speedMul, mood: 'chase' };
  }
  if (mates > 0) {
    // you, or (food chain) a smaller cell of another kind; darters never went for sisters and still don't
    const q = preyOf(w, c, (m) => !isFriend(m) && m.r <= c.r * HUNT_MAX_RATIO && m.invuln <= 0);
    if (q) {
      c.ai = 'chase';
      c.aiT = c.chase;
      c.prey = q.id;
    }
  }
  return wander(w, c, s.wander * c.speedMul, dt);
}

/** A darter hurt: its whole pack scatters. */
export function packHurt(w: World, c: Cell): void {
  if (c.behaviour !== 'pack') return;
  for (const o of w.cells) {
    if (o.species !== c.species || o.dead || dist(o, c) > DARTER.pack * c.r) continue;
    o.act = 'scatter';
    o.actT = DARTER.scatter;
    o.ai = 'rest';
    o.aiT = DARTER.scatter + 1;
  }
}

export function glow(w: World, c: Cell, dt: number, wander: Wander): Intent {
  c.angle += dt * 2.2; // dinoflagellates spin as they swim
  return wander(w, c, spec(c).wander * c.speedMul, dt);
}

/** Flashes: anything touching a glowing species lights it up; the light fades over GLOW.seconds. */
export function stepGlows(w: World, dt: number): void {
  for (const c of w.cells) {
    if (c.behaviour !== 'glow' || c.dead) continue;
    c.glow = Math.max(0, c.glow - dt / GLOW.seconds);
    if (c.focus !== 'in' || c.glow > 0.6) continue;
    const bumped = [w.player, ...w.cells].some((o) => o !== c && !o.dead && o.focus === 'in' && dist(o, c) < (o.r + c.r) * 1.1);
    if (bumped) {
      c.glow = 1;
      w.events.push({ type: 'glow', target: c.id, x: c.x, y: c.y });
    }
  }
}
