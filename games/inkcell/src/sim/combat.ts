import { tierSpec, type HitArea } from '../design';
import { afterBite, onHurt } from './ai';
import { packHurt } from './behaviours';
import { areaTouches, areasOf, armorToward, gap, mouthReaches, reachOf, surfaceR } from './body';
import {
  BITE_COOLDOWN, BITE_KNOCK, DEFAULT_RESPAWN, DNA, EAT_RATE, HEAL_PER_MEAL, JAWS_SWALLOW, MEAL, NPC_INVULN, PLAYER_INVULN,
  POLLEN_EAT, PROTEIN_LIFE, DIATOM_SLOW, EXTRA_RESPAWN, PROTEIN_R, RING_DROP, RING_R, SNACK_RATIO, STING_KNOCK, radiusAtStep,
} from './constants';
import type { Cell, Food, World } from './state';
import type { RingDef } from '../level/types';
import { allyMeal } from './lake';
import { escortPopped } from './pond';
import { eats, huntsCells, isFriend } from './prey';
import { EXT_DRAG, VOLVOX } from './constants';

/** You and your sisters: one colony (their pops count as yours). */
const colony = (w: World, c: Cell): boolean => c === w.player || c.ally;

/**
 * Contacts and their results: eating, bites, swallowing, spikes, plates,
 * damage, pops. Everything goes through the design's hit areas, so what
 * the renderer draws is what acts.
 */

const knock = (c: Cell, fromX: number, fromY: number, speed: number): void => {
  const d = Math.hypot(c.x - fromX, c.y - fromY) || 1;
  c.ex += ((c.x - fromX) / d) * speed * c.r;
  c.ey += ((c.y - fromY) / d) * speed * c.r;
};

/** A meal for the player: growth, DNA, divide meter, counters. */
export function playerMeal(w: World, food: Food['kind'] | 'cell', x: number, y: number, dnaBonus = 0): void {
  const dna = DNA[food] + dnaBonus;
  w.dna += dna;
  w.growMeals += MEAL[food];
  w.hearts = Math.min(w.maxHearts, w.hearts + MEAL[food] * HEAL_PER_MEAL);
  w.audit.meals += 1;
  w.counters.eaten += 1;
  if (food === 'plant') w.counters.plants += 1;
  if (food === 'pollen') {
    w.counters.pollen += 1;
    w.audit.pollen += 1;
  }
  if (food === 'diatom') w.counters.diatoms += 1;
  if (food === 'mat') w.counters.mats += 1;
  if (food === 'snow') w.counters.snow += 1;
  w.lastMeal = w.t;
  if (w.level.divide) w.divideMeals += MEAL[food];
  w.events.push({ type: 'eat', food, x, y, dna });
  w.player.mood = 'bite';
  w.player.moodT = 0.25;
}

/** Deals damage; returns true when it landed. `cause` feeds the lab's audit. */
export function damage(w: World, target: Cell, amount: number, fromX: number, fromY: number, cause: string, byPlayer: boolean, by?: Cell): boolean {
  if (target.invuln > 0 || target.dead || amount <= 0) return false;
  const hit = amount * (1 - armorToward(target, fromX, fromY));
  if (target === w.player) {
    const before = Math.ceil(w.hearts - 1e-9);
    w.hearts = Math.max(0, w.hearts - hit);
    target.invuln = PLAYER_INVULN;
    target.mood = 'hurt';
    target.moodT = 0.5;
    w.events.push({ type: 'hurt', target: 0, x: fromX, y: fromY });
    if (Math.ceil(w.hearts - 1e-9) < before) w.events.push({ type: 'heartLost' });
    w.audit.heartsLost[cause] = (w.audit.heartsLost[cause] ?? 0) + hit;
    return true;
  }
  target.hp -= hit;
  target.invuln = NPC_INVULN;
  target.mood = 'hurt';
  target.moodT = 0.4;
  target.byPlayer = byPlayer;
  target.byAlly = !!by?.ally;
  w.events.push({ type: 'hurt', target: target.id, x: fromX, y: fromY });
  // bySucker stays once your sucker has drained it: finishing it with the jaws still counts as a drain (owner 2026-11-30, L24)
  if (!byPlayer) target.bySucker = false;
  onHurt(target);
  packHurt(w, target);
  if (target.hp <= 0) pop(w, target);
  return true;
}

/** A cell bursts into protein beads (and drops its ring). */
export function pop(w: World, c: Cell): void {
  if (c.dead) return;
  c.dead = true;
  w.events.push({ type: 'pop', target: c.id, x: c.x, y: c.y, r: c.r });
  const n = Math.max(2, Math.min(6, Math.round((c.r / radiusAtStep(w.sizeStep)) * 2.5)));
  const fr = PROTEIN_R * radiusAtStep(w.sizeStep);
  if (c.ally) w.events.push({ type: 'ally', what: 'lost', target: c.id, x: c.x, y: c.y });
  if (c.escortHome) escortPopped(w, c);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + w.rng();
    const d = c.r * 0.5 * w.rng();
    w.food.push({
      id: w.nextId++, kind: c.species === 'volvox' ? 'plant' : 'protein', x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, r: fr,
      ex: Math.cos(a) * c.r * 1.2, ey: Math.sin(a) * c.r * 1.2, amount: 1, variant: i % 3, focus: 'in', rise: 0,
      life: PROTEIN_LIFE, step: w.sizeStep,
    });
  }
  if (c.ring) dropRing(w, c);
  if (c.byPlayer && !c.ally) w.counters.pops[c.species] = (w.counters.pops[c.species] ?? 0) + 1;
  if (c.byPlayer && c.byAlly && !c.ally) w.audit.colonyPops += 1;
  if (c.byPlayer && c.bySucker) w.counters.drains += 1;
  if (c.byPlayer && c.stun > 0) w.audit.dazedPops += 1;
  scheduleRespawn(w, c);
}

/** A carrier lets its mutation go: it bursts out of the cell, flies a little way and can be taken a moment later (a drop, never a silent pickup). */
function dropRing(w: World, c: Cell): void {
  const def = c.ring;
  if (!def) return;
  c.ring = null;
  releaseRing(w, def, c.x, c.y);
}

/** A mutation bursts out at (x, y): from a popped or swallowed carrier, or a beaten boss. */
export function releaseRing(w: World, def: RingDef, x: number, y: number): void {
  const a = w.rng() * Math.PI * 2;
  const v = RING_DROP.speed * radiusAtStep(w.sizeStep);
  w.rings.push({
    id: w.nextId++, def, x, y, r: RING_R * radiusAtStep(w.sizeStep),
    vx: Math.cos(a) * v, vy: Math.sin(a) * v, hold: RING_DROP.hold, born: w.t,
  });
  w.events.push({ type: 'ringDrop', part: def.part, tier: def.tier, x, y });
}

export function takeRing(w: World, def: { part: string; tier: number }, x: number, y: number): void {
  w.counters.rings.push(def.part);
  w.events.push({ type: 'ring', part: def.part, tier: def.tier, x, y });
  // a new part wants wearing: in levels with a Divide button, a ring lights it
  if (w.level.divide) w.divideMeals = Math.max(w.divideMeals, w.level.divide.meals);
}

function scheduleRespawn(w: World, c: Cell): void {
  if (!c.popKey) return;
  const [s, i] = c.popKey.split(':').map(Number);
  const pop = w.level.steps[s ?? -1]?.populations[i ?? -1];
  const delay = pop?.respawn ?? DEFAULT_RESPAWN;
  if (pop && delay > 0) w.respawns.push({ key: c.popKey, at: w.t + delay });
}

/** The player swallows a cell whole. */
function swallow(w: World, eater: Cell, prey: Cell, mouth = ''): void {
  prey.dead = true;
  if (prey.ally) w.events.push({ type: 'ally', what: 'lost', target: prey.id, x: prey.x, y: prey.y });
  if (prey.escortHome) escortPopped(w, prey);
  prey.byPlayer = colony(w, eater);
  if (eater.ally) {
    allyMeal(w, eater, 'cell', prey.x, prey.y);
    w.counters.pops[prey.species] = (w.counters.pops[prey.species] ?? 0) + 1;
    w.audit.colonyPops += 1;
    if (prey.ring) dropRing(w, prey);
  } else if (eater === w.player) {
    const bonus = Math.round((prey.r / eater.r) * 2);
    playerMeal(w, 'cell', prey.x, prey.y, bonus);
    if (prey.ring) dropRing(w, prey);
    w.counters.pops[prey.species] = (w.counters.pops[prey.species] ?? 0) + 1;
    if (mouth === 'sucker' || prey.bySucker) w.counters.drains += 1;
    if (prey.stun > 0) w.audit.dazedPops += 1;
  } else {
    if (prey.ring) dropRing(w, prey);
    if (huntsCells(eater)) {
      // a food-chain meal: the hunter gulps it down and backs off a moment (nothing counts for you)
      w.events.push({ type: 'bite', by: eater.id, target: prey.id, x: prey.x, y: prey.y });
      eater.mood = 'bite';
      eater.moodT = 0.3;
      afterBite(eater);
    }
  }
  scheduleRespawn(w, prey);
}

const causeOf = (c: Cell, what: string): string => `${what}:${c.species}`;

/** The swallow rule: a mouth of `kind` takes a cell whole when it is fading or small enough (ratio = prey r / eater r). */
export function swallowsWhole(kind: string, ratio: number, preyFocus: Cell['focus']): boolean {
  return preyFocus === 'fading' || ratio < SNACK_RATIO || (kind !== 'filter' && ratio < JAWS_SWALLOW);
}

/** a's mouth touches b: eat, bite, drain or nothing, by mouth kind and the size rule. */
function mouthOn(w: World, a: Cell, area: HitArea, b: Cell, dt: number): void {
  const kind = area.part.kind;
  const ratio = b.r / a.r;
  const fx = tierSpec(kind, area.part.tier).effects;
  const bIsPlayer = b === w.player;
  if (!bIsPlayer && swallowsWhole(kind, ratio, b.focus)) {
    swallow(w, a, b, kind);
    return;
  }
  if (b.species === 'volvox' && kind !== 'jaws' && colony(w, a)) {
    // a Volvox is food from the outside: filter and sucker nibble its daughter colonies
    if (a.biteCd > 0 || b.hp < 2) return; // nibbling never kills it (jaws can)
    a.biteCd = VOLVOX.nibble;
    b.hp -= 1;
    if (a === w.player) playerMeal(w, 'plant', b.x, b.y);
    else allyMeal(w, a, 'plant', b.x, b.y);
    return;
  }
  if (kind === 'jaws' && a.biteCd <= 0) {
    a.biteCd = BITE_COOLDOWN;
    const landed = damage(w, b, Math.max(fx.bite ?? 1, ratio < JAWS_SWALLOW && bIsPlayer ? 1.5 : 0), a.x, a.y, causeOf(a, 'bite'), colony(w, a), a);
    if (landed) {
      if (a === w.player && b.stun > 0) w.audit.dazedBites += 1;
      w.events.push({ type: 'bite', by: a.id, target: b.id, x: b.x, y: b.y });
      knock(b, a.x, a.y, BITE_KNOCK);
      a.mood = 'bite';
      a.moodT = 0.3;
      afterBite(a);
    }
  } else if (kind === 'sucker') {
    const amt = (fx.drain ?? 0) * dt;
    if (bIsPlayer) {
      if (a.biteCd <= 0) {
        a.biteCd = 1;
        damage(w, b, fx.drain ?? 0.5, a.x, a.y, causeOf(a, 'drain'), false);
      }
    } else {
      b.hp -= amt;
      b.byPlayer = colony(w, a);
      b.byAlly = a.ally;
      b.bySucker = a === w.player;
      b.mood = 'hurt';
      b.moodT = 0.2;
      if (b.hp <= 0) pop(w, b);
    }
  }
}

function spikeOn(w: World, a: Cell, area: HitArea, b: Cell, at: { x: number; y: number }): void {
  const sting = tierSpec(area.part.kind, area.part.tier).effects.sting ?? 1;
  if (damage(w, b, sting, at.x, at.y, causeOf(a, 'sting'), colony(w, a), a)) {
    w.events.push({ type: 'stab', by: a.id, target: b.id, x: at.x, y: at.y });
  }
  knock(b, at.x, at.y, STING_KNOCK);
}

/** Can this cell's parts act right now? Fading cells are harmless, below ones are not here at all. */
const active = (c: Cell): boolean => !c.dead && c.focus === 'in' && c.rise <= 0 && c.stun <= 0 && c.sick <= 0;

/** Every contact between a and b (both directions), plus a soft push apart. */
export function contact(w: World, a: Cell, b: Cell, dt: number): void {
  const reach = Math.max(reachOf(a.design) * a.r, reachOf(b.design) * b.r);
  const g = gap(a, b);
  if (g > reach) return;
  // the food chain: a biting hunter eats a smaller cell of another kind (and the prey's jaws or spikes answer back)
  const chain = a !== w.player && b !== w.player && (eats(a, b) || eats(b, a));
  for (const [x, y] of [[a, b], [b, a]] as const) {
    if (!active(x) || y.dead) continue;
    // NPCs bother the player (and the colony) and their food-chain prey; the blob also engulfs other cells.
    if (x !== w.player && y !== w.player && x.behaviour !== 'engulf' && !isFriend(x) && !isFriend(y) && !chain) continue;
    // the colony never bites itself; a lost Euglena never bites anyone
    if ((colony(w, x) || isFriend(x)) && (colony(w, y) || isFriend(y))) continue;
    if (x.escortHome) continue;
    // a first-level killer is on an errand: it never touches the player, either way
    if ((x.behaviour === 'errand' || y.behaviour === 'errand') && (x === w.player || y === w.player)) continue;
    for (const area of areasOf(x.design)) {
      if (y.dead) break;
      if (area.role === 'mouth') {
        if (areaTouches(x, area, y)) mouthOn(w, x, area, y, dt);
      } else if (area.role === 'spike') {
        const at = areaTouches(x, area, y);
        if (at) spikeOn(w, x, area, y, at);
      }
    }
  }
  if (g < 0 && !a.dead && !b.dead) {
    const vol = a.species === 'volvox' && colony(w, b) ? a : b.species === 'volvox' && colony(w, a) ? b : null;
    if (vol) herdPush(vol === a ? b : a, vol, -g, dt);
    else separate(a, b, -g);
  }
}

/** You (or a sister) push a Volvox along: it is mostly water, so it gives way. */
function herdPush(by: Cell, vol: Cell, overlap: number, dt: number): void {
  const dx = vol.x - by.x;
  const dy = vol.y - by.y;
  const d = Math.hypot(dx, dy) || 1;
  const push = Math.min(overlap, Math.min(by.r, vol.r)) * 0.5;
  vol.x += (dx / d) * push * 0.8;
  vol.y += (dy / d) * push * 0.8;
  by.x -= (dx / d) * push * 0.2;
  by.y -= (dy / d) * push * 0.2;
  const along = (vol.ex * dx + vol.ey * dy) / d;
  const v = VOLVOX.push * by.r;
  if (along < v) {
    vol.ex += (dx / d) * (v - along) * EXT_DRAG * dt * 2;
    vol.ey += (dy / d) * (v - along) * EXT_DRAG * dt * 2;
  }
}

export function separate(a: Cell, b: Cell, overlap: number): void {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const ma = a.r * a.r;
  const mb = b.r * b.r;
  const push = Math.min(overlap, Math.min(a.r, b.r)) * 0.5;
  a.x -= (dx / d) * push * (mb / (ma + mb));
  a.y -= (dy / d) * push * (mb / (ma + mb));
  b.x += (dx / d) * push * (ma / (ma + mb));
  b.y += (dy / d) * push * (ma / (ma + mb));
}

/** Does the diet of this mouth eat this food? */
export function mouthEats(kind: string, food: Food['kind']): boolean {
  if (food === 'speck' || food === 'pollen' || food === 'diatom' || food === 'mat') return true; // pollen, diatoms, mats: any mouth
  if (kind === 'sucker') return true;
  if (kind === 'filter') return food === 'plant' || food === 'snow';
  return food === 'protein'; // jaws
}

/** The player's mouths on food beads. */
export function eatFood(w: World, dt: number): void {
  const p = w.player;
  const areas = areasOf(p.design).filter((a) => a.role === 'mouth');
  if (!areas.length) return;
  const reach = reachOf(p.design) * p.r + p.r;
  const jawsFirst = [...areas].sort((a, b) => Number(b.part.kind === 'jaws') - Number(a.part.kind === 'jaws')); // jaws crack diatoms
  for (const f of w.food) {
    if (f.focus !== 'in' || f.rise > 0 || f.amount <= 0) continue;
    if (Math.abs(f.x - p.x) > reach + f.r || Math.abs(f.y - p.y) > reach + f.r) continue;
    for (const area of f.kind === 'diatom' ? jawsFirst : areas) {
      if (!mouthEats(area.part.kind, f.kind) || !mouthReaches(p, area, f.x, f.y, f.r)) continue;
      let rate = f.kind === 'pollen' ? POLLEN_EAT : 1;
      if (f.kind === 'diatom') {
        // a glass box: jaws crack it open, any other mouth nibbles round the glass slowly
        if (area.part.kind === 'jaws' && !f.cracked) {
          f.cracked = true;
          w.events.push({ type: 'crack', x: f.x, y: f.y });
        }
        rate = f.cracked ? 0.5 : DIATOM_SLOW;
      }
      f.amount -= (tierSpec(area.part.kind, area.part.tier).effects.eat ?? 1) * EAT_RATE * dt * rate;
      if (f.amount <= 0) {
        playerMeal(w, f.kind, f.x, f.y);
        if (f.kind === 'plant' && f.life === Infinity) w.plantDue.push(w.t + (w.level.steps[w.sizeStep]?.plantRespawn ?? 3));
        if (f.kind === 'diatom' || f.kind === 'mat') w.extraDue.push({ at: w.t + EXTRA_RESPAWN, kind: f.kind });
        if (f.kind === 'snow' && f.step === w.sizeStep) w.extraDue.push({ at: w.t + (w.level.steps[w.sizeStep]?.plantRespawn ?? 3), kind: 'snow' });
      }
      break;
    }
  }
}

/** Grazers nibble plant beads with their front. */
export function npcGraze(w: World, c: Cell, dt: number): void {
  if ((c.behaviour !== 'graze' && c.behaviour !== 'light') || c.focus !== 'in') return;
  const mx = c.x + Math.cos(c.angle) * c.r;
  const my = c.y + Math.sin(c.angle) * c.r;
  for (const f of w.food) {
    if ((f.kind !== 'plant' && f.kind !== 'snow') || f.focus !== 'in' || f.amount <= 0) continue;
    if (Math.hypot(f.x - mx, f.y - my) < f.r + c.r * 0.35) {
      f.amount -= dt * 1.2;
      if (f.amount <= 0 && f.kind === 'snow' && f.step === w.sizeStep) w.extraDue.push({ at: w.t + 3, kind: 'snow' });
      if (f.amount <= 0 && f.life === Infinity && f.kind === 'plant') w.plantDue.push(w.t + (w.level.steps[w.sizeStep]?.plantRespawn ?? 3));
      return;
    }
  }
}

/** Dropped mutations fly out and settle (kept inside the drop); the player picks up loose ones by touching them. */
export function takeRings(w: World, dt: number): void {
  const p = w.player;
  const drag = Math.exp(-RING_DROP.drag * dt);
  for (const ring of w.rings) {
    ring.hold = Math.max(0, ring.hold - dt);
    if (ring.vx === 0 && ring.vy === 0) continue;
    ring.x += ring.vx * dt;
    ring.y += ring.vy * dt;
    ring.vx *= drag;
    ring.vy *= drag;
    if (Math.hypot(ring.vx, ring.vy) < 0.5) ring.vx = ring.vy = 0;
    const d = Math.hypot(ring.x, ring.y);
    const max = w.dropR - ring.r * 2;
    if (d > max && d > 0) {
      ring.x *= max / d;
      ring.y *= max / d;
      ring.vx = ring.vy = 0;
    }
  }
  w.rings = w.rings.filter((ring) => {
    if (ring.hold > 0) return true;
    const d = Math.hypot(ring.x - p.x, ring.y - p.y);
    if (d > surfaceR(p, ring.x, ring.y) + ring.r * 0.6) return true;
    takeRing(w, ring.def, ring.x, ring.y);
    return false;
  });
}
