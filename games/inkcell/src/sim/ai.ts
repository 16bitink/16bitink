import { CHASE_SECONDS, FLEE_RATIO, HUNT_MAX_RATIO, NPC, REST_SECONDS } from './constants';
import type { Cell, World } from './state';
import type { NpcSpecies } from '../level/types';
import { afterCharge, anchor, charge, glow, pack, zap } from './behaviours';
import { darkSight } from './world';
import { catchArms, escort, lurk, phototaxis } from './pond';
import { allyIntent, circle, jump, roll } from './lake';
import { preyOf, sees } from './prey';
import { errandIntent } from './errand';
import { shellUp } from './shell';

/**
 * NPC behaviours. Each tick a cell gets a heading (or null = drift), a speed
 * factor (× its own top speed) and a mood for the renderer. Only 'in'
 * cells think; 'below' and 'fading' cells wander.
 */

export interface Intent {
  readonly heading: number | null;
  readonly speed: number;
  readonly mood: Cell['mood'];
  /** Cap on the turn rate (rad/s) for this tick (a shelled cell turning its shell); default: the design's. */
  readonly turn?: number;
}

const dist = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const toward = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(b.y - a.y, b.x - a.x);
const away = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.atan2(a.y - b.y, a.x - b.x);

function wander(w: World, c: Cell, speed: number, dt: number): Intent {
  c.heading += (w.rng() - 0.5) * 2.4 * dt * 2;
  // drift back towards the middle when near the edge
  const d = Math.hypot(c.x, c.y);
  if (d > w.dropR * 0.8) c.heading = Math.atan2(-c.y, -c.x) + (w.rng() - 0.5) * 0.6;
  let heading = c.heading;
  if (c.flock) heading = flockHeading(w, c, heading);
  return { heading, speed, mood: 'swim' };
}

/** Light flocking: blend towards the mean heading of same-species neighbours. */
function flockHeading(w: World, c: Cell, heading: number): number {
  let sx = Math.cos(heading);
  let sy = Math.sin(heading);
  for (const o of w.cells) {
    if (o === c || o.species !== c.species || o.focus !== c.focus || dist(o, c) > c.r * 6) continue;
    sx += Math.cos(o.angle) * 0.3 + (o.x - c.x) / (c.r * 20);
    sy += Math.sin(o.angle) * 0.3 + (o.y - c.y) / (c.r * 20);
  }
  return Math.atan2(sy, sx);
}

const spec = (c: Cell) => NPC[c.species as NpcSpecies];

/** Is the player a danger to c (bigger and able to bite or swallow it)? */
function playerThreat(w: World, c: Cell): boolean {
  const p = w.player;
  return p.r >= c.r * FLEE_RATIO;
}

function canSeePlayer(w: World, c: Cell): boolean {
  return w.player.focus === 'in' && w.status === 'playing' && dist(c, w.player) < spec(c).sight * c.r * darkSight(w);
}

function hunt(w: World, c: Cell, dt: number): Intent {
  const s = spec(c);
  const p = w.player;
  // the nearest prey it sees: you, a sister or a lost Euglena, or (a biting hunter) a smaller cell of another kind
  const q = preyOf(w, c) ?? p;
  const seesQ = (): boolean => (q === p ? canSeePlayer(w, c) : sees(w, c, q));
  c.aiT -= dt;
  if (canSeePlayer(w, c) && playerThreat(w, c)) {
    c.ai = 'flee';
    c.aiT = 1.5;
  }
  if (c.ai === 'flee') {
    if (c.aiT <= 0) c.ai = 'wander';
    return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  }
  if (c.ai === 'rest') {
    if (c.aiT <= 0) c.ai = 'wander';
    return wander(w, c, s.wander * c.speedMul, dt);
  }
  if (c.ai === 'chase') {
    if (c.aiT <= 0 || !seesQ() || q.r > c.r * HUNT_MAX_RATIO) {
      c.ai = 'rest';
      c.aiT = REST_SECONDS;
      return wander(w, c, s.wander, dt);
    }
    // lead the target a little
    const lead = Math.min(0.6, dist(c, q) / (c.r * 8));
    const tx = q.x + (q.vx + q.ex) * lead;
    const ty = q.y + (q.vy + q.ey) * lead;
    return { heading: Math.atan2(ty - c.y, tx - c.x), speed: s.rush * c.speedMul, mood: 'chase' };
  }
  if (seesQ() && q.r <= c.r * HUNT_MAX_RATIO && q.invuln <= 0) {
    c.ai = 'chase';
    c.aiT = c.chase || CHASE_SECONDS;
  }
  return wander(w, c, s.wander * c.speedMul, dt);
}

function graze(w: World, c: Cell, dt: number): Intent {
  const s = spec(c);
  if (canSeePlayer(w, c) && playerThreat(w, c) && dist(c, w.player) < c.r * 4) {
    return { heading: away(c, w.player), speed: s.rush * c.speedMul, mood: 'flee' };
  }
  let best: { x: number; y: number } | null = null;
  let bestD = s.sight * c.r;
  for (const f of w.food) {
    if (f.kind !== 'plant' || f.focus !== 'in') continue;
    const d = dist(c, f);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  if (best) return { heading: toward(c, best), speed: s.wander * c.speedMul, mood: 'graze' };
  return wander(w, c, s.wander * c.speedMul, dt);
}

function defend(w: World, c: Cell, dt: number): Intent {
  const s = spec(c);
  c.aiT -= dt;
  if (c.ai === 'flee' && c.aiT > 0) return { heading: away(c, w.player), speed: s.rush * c.speedMul, mood: 'flee' };
  c.ai = 'wander';
  return wander(w, c, s.wander * c.speedMul, dt);
}

function engulf(w: World, c: Cell, dt: number): Intent {
  const s = spec(c);
  let prey: Cell | null = null;
  let bestD = s.sight * c.r;
  const consider = (o: Cell): void => {
    if (o === c || o.dead || o.focus === 'below' || o.r > c.r * 0.6) return;
    const d = dist(c, o);
    if (d < bestD) {
      bestD = d;
      prey = o;
    }
  };
  if (w.player.invuln <= 0) consider(w.player);
  for (const o of w.cells) consider(o);
  const target = prey as Cell | null;
  if (target) return { heading: toward(c, target), speed: s.rush * c.speedMul, mood: 'chase' };
  return wander(w, c, s.wander * c.speedMul, dt);
}

export function decide(w: World, c: Cell, dt: number): Intent {
  if (c.behaviour === 'errand') return errandIntent(w, c);
  if (c.behaviour === 'zap' && c.focus === 'in') return zap(w, c, dt, wander); // handles its own stun (a shock resets its beat)
  if (c.stun > 0) return { heading: null, speed: 0, mood: 'stunned' };
  if (c.behaviour === 'anchor') return anchor(w, c, dt);
  if (c.behaviour === 'ally') return allyIntent(w, c, dt);
  if (c.behaviour === 'escort') return escort(w, c);
  const s = spec(c);
  if (c.focus !== 'in') return wander(w, c, s.wander * 0.7, dt);
  const shell = shellUp(w, c, dt);
  if (shell) return shell;
  switch (c.behaviour) {
    case 'hunt': return hunt(w, c, dt);
    case 'graze': return graze(w, c, dt);
    case 'defend': return defend(w, c, dt);
    case 'engulf': return engulf(w, c, dt);
    case 'charge': return charge(w, c, dt, wander);
    case 'pack': return pack(w, c, dt, wander);
    case 'glow': return glow(w, c, dt, wander);
    case 'catch': return catchArms(w, c, dt, wander);
    case 'light': return phototaxis(w, c, dt, wander);
    case 'lurk': return lurk(w, c, dt, wander);
    case 'roll': return roll(w, c, dt, wander);
    case 'jump': return jump(w, c, dt, wander);
    case 'circle': return circle(w, c, dt, wander);
    default: return wander(w, c, s.wander * c.speedMul, dt);
  }
}

/** Hunters back off after a bite so they don't chain-bite. */
export function afterBite(c: Cell): void {
  afterCharge(c);
  if (c.behaviour === 'jump') {
    c.act = 'glide';
    c.actT = 0.6;
  }
  if (c.behaviour === 'lurk' || c.behaviour === 'circle') {
    c.ai = 'rest';
    c.aiT = 2;
    c.act = c.behaviour === 'circle' ? 'circle' : 'lurk';
  }
  if (c.behaviour === 'hunt' || c.behaviour === 'pack') {
    c.ai = 'rest';
    c.aiT = REST_SECONDS;
    c.heading = c.angle + Math.PI;
  }
}

/** Defenders run when hurt. */
export function onHurt(c: Cell): void {
  if (c.behaviour === 'defend' || c.behaviour === 'graze') {
    c.ai = 'flee';
    c.aiT = 2;
  }
}
