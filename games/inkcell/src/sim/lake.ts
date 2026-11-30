import { SPECK, tierSpec, type CellDesign } from '../design';
import type { NpcSpecies } from '../level/types';
import { areasOf, mouthReaches, reachOf, statsOf, worldOf } from './body';
import { damage, mouthEats } from './combat';
import { ALLY, CIRCLE, DNA, EAT_RATE, FLEE_RATIO, HEAL_PER_MEAL, HUNT_MAX_RATIO, JUMP, MEAL, NPC, STUN_SECONDS, TOXIN_LIFE, VOLVOX } from './constants';
import { memberById, preyOf } from './prey';
import { newCell, type Cell, type Food, type World } from './state';
import { inLight } from './winter';

/**
 * Chapter 5's species and the colony (ai.ts dispatches here):
 * - roll (Volvox): drifts, rolling; you push it about (combat.ts); inside a lit shaft it is herded home.
 * - jump (Copepod): sees a colony member, aims, leaps (an impulse), glides, rests.
 * - circle (hunter packs): ring their prey (sisters first), one darts in every few seconds.
 * - ally (sisters): follow you, forage near you, fight hunters with you, and bite Big Daff's back while it watches someone else.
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

// --- Volvox ------------------------------------------------------------------------------------

export function roll(w: World, c: Cell, dt: number, wander: Wander): Intent {
  c.hp = Math.min(c.maxHp, c.hp + dt / VOLVOX.regrow); // its daughter colonies grow back
  if (!c.herded && w.shafts.length && inLight(w, c)) {
    c.herded = true;
    c.act = 'home';
    w.counters.herded += 1;
    w.events.push({ type: 'herd', target: c.id, x: c.x, y: c.y });
  }
  if (c.herded) {
    const s = w.shafts.reduce<World['shafts'][number] | null>((b, x) => (!b || dist(x, c) < dist(b, c) ? x : b), null);
    return s && dist(c, s) > s.r * 0.5 ? { heading: toward(c, s), speed: spec(c).wander, mood: 'swim' } : { heading: null, speed: 0, mood: 'graze' };
  }
  return wander(w, c, spec(c).wander * c.speedMul, dt);
}

// --- Copepod -----------------------------------------------------------------------------------

export function jump(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  c.actT -= dt;
  c.aiT -= dt;
  if (c.act === 'aim') {
    const q = memberById(w, c.prey);
    if (!q) c.act = null;
    else if (c.actT > 0) return { heading: toward(c, q), speed: 0.05, mood: 'chase' };
    else {
      c.act = 'jump';
      c.actT = 0.35;
      c.ex += Math.cos(c.angle) * JUMP.speed * c.r;
      c.ey += Math.sin(c.angle) * JUMP.speed * c.r;
      return { heading: null, speed: 0, mood: 'chase' };
    }
  }
  if (c.act === 'jump') {
    if (c.actT <= 0) {
      c.act = 'glide';
      c.actT = JUMP.glide;
    }
    return { heading: null, speed: 0, mood: 'chase' };
  }
  if (c.act === 'glide') {
    if (c.actT <= 0) {
      c.act = null;
      c.ai = 'rest';
      c.aiT = JUMP.rest;
    }
    return { heading: null, speed: 0, mood: 'swim' };
  }
  if (p.r >= c.r * FLEE_RATIO && dist(c, p) < s.sight * c.r * 0.6) return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  if (c.ai !== 'rest' || c.aiT <= 0) {
    c.ai = 'wander';
    const q = preyOf(w, c, (m) => m.r <= c.r * HUNT_MAX_RATIO && m.invuln <= 0);
    if (q) {
      c.act = 'aim';
      c.actT = JUMP.aim;
      c.prey = q.id;
    }
  }
  return wander(w, c, s.wander * c.speedMul, dt);
}

// --- circling packs ----------------------------------------------------------------------------

export function circle(w: World, c: Cell, dt: number, wander: Wander): Intent {
  const s = spec(c);
  const p = w.player;
  if (p.r >= c.r * FLEE_RATIO && dist(c, p) < s.sight * c.r * 0.6) return { heading: away(c, p), speed: s.rush * c.speedMul, mood: 'flee' };
  c.actT -= dt;
  c.aiT -= dt;
  if (c.ai === 'rest' && c.aiT > 0) return wander(w, c, s.wander * c.speedMul, dt);
  // sisters first (the weakest of the colony), then anyone it sees
  let q = memberById(w, c.prey);
  if (!q || q.focus !== 'in' || dist(c, q) > s.sight * c.r * 1.5) {
    q = preyOf(w, c, (m) => m.ally && m.r <= c.r * HUNT_MAX_RATIO * 1.2) ?? preyOf(w, c, (m) => m.r <= c.r * HUNT_MAX_RATIO);
    c.prey = q?.id ?? -1;
    if (q) c.aiT = CIRCLE.every * (0.6 + 0.8 * w.rng());
  }
  if (!q) {
    c.act = null;
    return wander(w, c, s.wander * c.speedMul, dt);
  }
  if (c.act === 'dart') {
    if (c.actT <= 0) {
      c.act = 'circle';
      c.ai = 'rest';
      c.aiT = 0.8;
    }
    return { heading: toward(c, q), speed: s.rush * c.speedMul, mood: 'chase' };
  }
  c.act = 'circle';
  if (c.aiT <= 0 && q.invuln <= 0) {
    c.act = 'dart';
    c.actT = CIRCLE.dart;
    c.aiT = CIRCLE.every * (0.7 + 0.6 * w.rng());
  }
  const ring = CIRCLE.radius * c.r;
  const d = dist(c, q);
  const round = away(c, q) + (c.id % 2 ? 1 : -1) * Math.PI / 2;
  const inward = Math.max(-1, Math.min(1, (d - ring) / ring));
  const hx = Math.cos(round) + Math.cos(toward(c, q)) * inward * 1.5;
  const hy = Math.sin(round) + Math.sin(toward(c, q)) * inward * 1.5;
  return { heading: Math.atan2(hy, hx), speed: (s.wander + s.rush) * 0.5 * c.speedMul, mood: 'chase' };
}

// --- the colony ----------------------------------------------------------------------------------

/** A sister's design: Speck's, or your ink/pattern (look), with your parts at tier I or full (parts). */
export function sisterDesign(w: World): CellDesign {
  const me = w.player.design;
  const look = w.colony.look ? { ink: me.ink, pattern: me.pattern, ...(me.eyes ? { eyes: me.eyes } : {}), ...(me.trim ? { trim: me.trim } : {}) } : {};
  if (w.colony.parts === 'none') return { ...SPECK, ...look };
  const parts = w.colony.parts === 'full' ? me.parts : me.parts.map((q) => ({ ...q, tier: 1 as const }));
  return { ...SPECK, body: me.body, ...look, parts };
}

let sisterCache: { from: CellDesign; look: boolean; parts: string; design: CellDesign } | null = null;
function sister(w: World): CellDesign {
  const me = w.player.design;
  if (!sisterCache || sisterCache.from !== me || sisterCache.look !== w.colony.look || sisterCache.parts !== w.colony.parts) {
    sisterCache = { from: me, look: w.colony.look, parts: w.colony.parts, design: sisterDesign(w) };
  }
  return sisterCache.design;
}

export const alliesOf = (w: World): Cell[] => w.cells.filter((c) => c.ally && !c.dead);

export function spawnSister(w: World, x: number, y: number): Cell {
  const design = sister(w);
  const hp = statsOf(design).hearts;
  const c = newCell(w, {
    species: 'sister', design, x, y, r: w.player.r, tier: w.sizeStep, hp, behaviour: 'ally', ally: true, angle: w.player.angle,
  });
  w.cells.push(c);
  w.events.push({ type: 'ally', what: 'join', target: c.id, x, y });
  w.counters.colonyMax = Math.max(w.counters.colonyMax, alliesOf(w).length);
  return c;
}

/** After a divide: the sister stays (when the colony has room). */
export function divideSister(w: World): void {
  if (alliesOf(w).length >= w.colony.size) return;
  const p = w.player;
  spawnSister(w, p.x - Math.cos(p.angle) * p.r * 1.6, p.y - Math.sin(p.angle) * p.r * 1.6);
}

/** Sisters copy a redesign and grow with you. */
export function refreshSisters(w: World): void {
  for (const c of alliesOf(w)) {
    c.design = sister(w);
    c.r = w.player.r;
    c.maxHp = statsOf(c.design).hearts;
    c.hp = Math.min(c.hp, c.maxHp);
  }
}

/** A sister's meal: a share of the growth and DNA goes to you; it heals her. */
export function allyMeal(w: World, c: Cell, food: Food['kind'] | 'cell', x: number, y: number): void {
  w.growMeals += MEAL[food] * ALLY.share;
  w.dna += DNA[food] * ALLY.share;
  w.audit.colonyMeals += 1;
  // the colony's meals count for eat goals (credit by the colony)
  if (food !== 'cell') {
    w.counters.eaten += 1;
    if (food === 'plant') w.counters.plants += 1;
    if (food === 'pollen') w.counters.pollen += 1;
    if (food === 'diatom') w.counters.diatoms += 1;
    if (food === 'mat') w.counters.mats += 1;
    if (food === 'snow') w.counters.snow += 1;
  }
  c.hp = Math.min(c.maxHp, c.hp + MEAL[food] * HEAL_PER_MEAL);
  w.events.push({ type: 'eat', food, x, y, dna: DNA[food] * ALLY.share });
}

/** Sisters' mouths on food. */
export function alliesEat(w: World, dt: number): void {
  for (const c of w.cells) {
    if (!c.ally || c.dead || c.stun > 0) continue;
    const areas = areasOf(c.design).filter((a) => a.role === 'mouth');
    const reach = reachOf(c.design) * c.r + c.r;
    for (const f of w.food) {
      if (f.focus !== 'in' || f.rise > 0 || f.amount <= 0) continue;
      if (Math.abs(f.x - c.x) > reach + f.r || Math.abs(f.y - c.y) > reach + f.r) continue;
      const area = areas.find((a) => mouthEats(a.part.kind, f.kind) && mouthReaches(c, a, f.x, f.y, f.r));
      if (!area) continue;
      const rate = f.kind === 'diatom' ? (area.part.kind === 'jaws' ? 0.5 : 0.16) : f.kind === 'pollen' ? 0.45 : 1;
      f.amount -= (tierSpec(area.part.kind, area.part.tier).effects.eat ?? 1) * EAT_RATE * dt * rate;
      if (f.amount <= 0) {
        allyMeal(w, c, f.kind, f.x, f.y);
        if (f.kind === 'plant' && f.life === Infinity) w.plantDue.push(w.t + (w.level.steps[w.sizeStep]?.plantRespawn ?? 3));
        if ((f.kind === 'diatom' || f.kind === 'mat' || f.kind === 'snow') && f.life === Infinity) w.extraDue.push({ at: w.t + 4, kind: f.kind });
      }
    }
  }
}

const armed = (c: Cell): boolean => areasOf(c.design).some((a) => a.role === 'spike' || (a.role === 'mouth' && a.part.kind !== 'filter'));
const HARMFUL = new Set(['hunt', 'lurk', 'pack', 'charge', 'jump', 'circle', 'engulf', 'catch', 'zap']);

export function allyIntent(w: World, c: Cell, dt: number): Intent {
  void dt;
  const p = w.player;
  const R = p.r;
  if (c.stun > 0) return { heading: null, speed: 0, mood: 'stunned' };
  const allies = alliesOf(w);
  const idx = allies.indexOf(c);
  // Big Daff: draw it while it watches you, else bite its back
  const b = w.boss;
  if (b && b.def.kind === 'daff' && b.focus === 'in' && b.rise <= 0 && b.pose !== 'defeated') {
    if (b.pose === 'jumping') return { heading: away(c, b), speed: 0.7, mood: 'flee' };
    const back = { x: b.x - Math.cos(b.angle) * b.r * 1.05, y: b.y - Math.sin(b.angle) * b.r * 1.05 };
    if (b.target === c.id) {
      // hold off to the side of its head, out of the pull
      const side = idx % 2 ? 1 : -1;
      const spot = { x: b.x + Math.cos(b.angle + side * 1.1) * b.r * 3.4, y: b.y + Math.sin(b.angle + side * 1.1) * b.r * 3.4 };
      return { heading: toward(c, spot), speed: dist(c, spot) > R ? 1 : 0.2, mood: 'swim' };
    }
    // come round the body, not through the head's pull
    const fromB = away(c, b);
    const diff = Math.atan2(Math.sin(fromB - (b.angle + Math.PI)), Math.cos(fromB - (b.angle + Math.PI)));
    if (Math.abs(diff) > 0.8 && dist(c, b) < b.r * 2.4) {
      const swing = fromB - Math.sign(diff) * 0.7;
      return { heading: toward(c, { x: b.x + Math.cos(swing) * b.r * 2.1, y: b.y + Math.sin(swing) * b.r * 2.1 }), speed: 1, mood: 'chase' };
    }
    return { heading: toward(c, back), speed: 1, mood: 'chase' };
  }
  // hunters near the colony: fight them together (with a weapon), else keep away
  let foe: Cell | null = null;
  let foeD = ALLY.fight * R;
  for (const o of w.cells) {
    if (o.dead || o.ally || o.escortHome || o.focus !== 'in' || !HARMFUL.has(o.behaviour) || o.sick > 0) continue;
    const d = dist(o, p);
    if (d < foeD && dist(o, c) < ALLY.fight * R) {
      foeD = d;
      foe = o;
    }
  }
  if (foe) {
    const weak = foe.behaviour === 'catch' || foe.behaviour === 'zap' || foe.r > c.r * 1.3 || !armed(c) || c.hp <= 1;
    if (weak && dist(c, foe) < (c.r + foe.r) * 3) {
      // a decoy: run past you, so the hunter on her tail swims into your mouth
      const dp = dist(p, foe) || 1;
      const lure = { x: p.x + ((p.x - foe.x) / dp) * R * 1.8, y: p.y + ((p.y - foe.y) / dp) * R * 1.8 };
      const a1 = away(c, foe);
      const a2 = toward(c, lure);
      const k = foe.behaviour === 'catch' || foe.behaviour === 'zap' ? 0 : 1.3;
      return { heading: Math.atan2(Math.sin(a1) + Math.sin(a2) * k, Math.cos(a1) + Math.cos(a2) * k), speed: 1, mood: 'flee' };
    }
    if (!weak) return { heading: toward(c, foe), speed: 1, mood: 'chase' };
  }
  // forage near you
  const mouths = areasOf(c.design).filter((a) => a.role === 'mouth').map((a) => a.part.kind);
  let food: { x: number; y: number } | null = null;
  let foodD = ALLY.forage * R;
  for (const f of w.food) {
    if (f.focus !== 'in' || f.amount <= 0 || !mouths.some((m) => mouthEats(m, f.kind))) continue;
    if (dist(f, p) > ALLY.forage * R) continue;
    const d = dist(f, c);
    if (d < foodD) {
      foodD = d;
      food = f;
    }
  }
  if (food && dist(c, p) < ALLY.forage * R * 1.2) return { heading: toward(c, food), speed: 0.85, mood: 'graze' };
  // follow: a slot behind you
  const n = Math.max(1, allies.length);
  const a = p.angle + Math.PI + (idx - (n - 1) / 2) * 0.9;
  const slot = { x: p.x + Math.cos(a) * ALLY.keep * R, y: p.y + Math.sin(a) * ALLY.keep * R };
  const d = dist(c, slot);
  if (d < R * 0.6) return { heading: null, speed: 0, mood: 'swim' };
  return { heading: toward(c, slot), speed: Math.min(1, 0.35 + d / (R * 4)), mood: 'swim' };
}


// --- sisters' buttons ---------------------------------------------------------------------------

/** A sister with a Toxin gland or Shock organelle uses it as you would: a cloud for a hunter on her tail, a shock in reach. */
export function alliesAct(w: World, dt: number): void {
  for (const c of w.cells) {
    if (!c.ally || c.dead) continue;
    c.allyCd = Math.max(0, c.allyCd - dt);
    if (c.allyCd > 0 || c.stun > 0) continue;
    for (const part of c.design.parts) {
      if (part.kind !== 'toxin' && part.kind !== 'shock') continue;
      const fx = tierSpec(part.kind, part.tier).effects;
      const power = (fx.power ?? 1) * c.r;
      const vent = areasOf(c.design).find((a) => a.part.kind === part.kind && a.role === 'vent');
      const at = part.kind === 'toxin' && vent && vent.shape.kind === 'circle' ? worldOf(c, vent.shape) : { x: c.x, y: c.y };
      const range = part.kind === 'toxin' ? power + c.r * 1.5 : power;
      // a cloud for a hunter behind her (on her tail: ahead, her jaws do the work), a shock for one in reach
      const behind = (o: Cell): boolean => Math.cos(toward(c, o) - c.angle) < 0;
      const foe = w.cells.find((o) => !o.dead && !o.ally && !o.escortHome && o.focus === 'in' && o.sick <= 0 && o.stun <= 0
        && HARMFUL.has(o.behaviour) && Math.hypot(o.x - at.x, o.y - at.y) - o.r < range && (part.kind === 'shock' || behind(o)));
      if (!foe) continue;
      c.allyCd = fx.cooldown ?? 4;
      w.audit.colonyTools += 1;
      w.events.push({ type: part.kind, x: at.x, y: at.y });
      if (part.kind === 'toxin') {
        w.clouds.push({ id: w.nextId++, x: at.x, y: at.y, r: power, life: TOXIN_LIFE, hurt: fx.hurt ?? 0.5, ally: true });
      } else {
        for (const o of w.cells) {
          if (o.dead || o.ally || o.escortHome || o.focus !== 'in' || Math.hypot(o.x - c.x, o.y - c.y) - o.r > power) continue;
          o.stun = STUN_SECONDS;
          w.events.push({ type: 'zap', by: c.id, target: o.id, x: o.x, y: o.y });
          damage(w, o, fx.hurt ?? 1, c.x, c.y, 'shock', true, c);
        }
      }
      break;
    }
  }
}
