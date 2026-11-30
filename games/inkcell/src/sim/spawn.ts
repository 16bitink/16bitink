import { SPECIES } from '../design';
import type { PopulationDef, RingDef } from '../level/types';
import { DIATOM_R, MAT_R, NPC, PLANT_R, RING_R, VIEW_RADII, radiusAtStep } from './constants';
import { hazardGap, hazardPoint } from './world';
import { newCell, type Cell, type World } from './state';
import { weedClearance } from './weeds';
import { spawnSnow } from './winter';

/** Spawning: populations per step, plant beads, loose rings, respawns. */

/** A random point in the drop, at least `clear` from the player when possible. */
export function spot(w: World, radius: number, clear = 0): { x: number; y: number } {
  let best = { x: 0, y: 0 };
  let bestD = -1;
  const tries = w.weeds.length ? 24 : 12;
  const margin = radiusAtStep(w.sizeStep) * 1.2;
  for (let i = 0; i < tries; i++) {
    const a = w.rng() * Math.PI * 2;
    const d = Math.sqrt(w.rng()) * radius;
    const p = { x: Math.cos(a) * d, y: Math.sin(a) * d };
    if (w.weeds.length && weedClearance(w.weeds, p) < margin) continue; // never inside or hugging a weed
    const dp = Math.hypot(p.x - w.player.x, p.y - w.player.y);
    if (dp >= clear) return p;
    if (dp > bestD) {
      bestD = dp;
      best = p;
    }
  }
  return best;
}

const dangerous = (pop: PopulationDef): boolean => {
  const b = pop.behaviour ?? NPC[pop.species].behaviour;
  return b === 'hunt' || b === 'engulf' || b === 'defend';
};

export function spawnMember(w: World, step: number, index: number, below: boolean, ring: RingDef | null = null): Cell {
  const pop = w.level.steps[step]!.populations[index]!;
  const tier = pop.tier ?? step;
  const r = SPECIES[pop.species].size * radiusAtStep(tier) * (pop.scale ?? 1);
  const dropR = w.level.steps[Math.min(step, w.level.steps.length - 1)]!.drop;
  const viewR = VIEW_RADII * radiusAtStep(w.sizeStep);
  const at = spot(w, Math.min(dropR, w.dropR) * 0.9, dangerous(pop) ? viewR * 0.9 : viewR * 0.25);
  const hp = NPC[pop.species].hp;
  const c = newCell(w, {
    species: pop.species, design: SPECIES[pop.species].design, x: at.x, y: at.y, r, tier, hp,
    behaviour: pop.behaviour ?? NPC[pop.species].behaviour,
    speedMul: pop.speed ?? 1, chase: pop.chase ?? 4, flock: pop.flock ?? false, popKey: `${step}:${index}`,
    focus: below ? 'below' : 'in', ring,
  });
  if (c.behaviour === 'anchor') {
    const foot = onCrust(w, r * 0.6) ?? at;
    Object.assign(c, { x: foot.x, y: foot.y, home: { x: foot.x, y: foot.y } });
  }
  w.cells.push(c);
  return c;
}

/** The player already owns this ring's part at its tier or better: the ring is not spawned and its goal is met. */
export function ringOwned(w: Pick<World, 'unlocked'>, ring: { part: string; tier: number }): boolean {
  return (w.unlocked[ring.part] ?? 0) >= ring.tier;
}

/** Spawns a step's whole population (and its ring carriers). */
export function spawnStep(w: World, step: number, below: boolean): void {
  const def = w.level.steps[step];
  if (!def) return;
  def.populations.forEach((pop, i) => {
    for (let k = 0; k < pop.count; k++) spawnMember(w, step, i, below);
  });
  for (const ring of def.rings ?? []) {
    if (!ring.carrier) continue;
    const given = ringOwned(w, ring) ? null : ring;
    const species = ring.carrier;
    // the carrier is an extra member of a matching population, or a lone one
    const i = def.populations.findIndex((p) => p.species === species && (p.tier ?? step) === (ring.carrierTier ?? step));
    if (i >= 0) {
      const c = spawnMember(w, step, i, below, ringOwned(w, ring) ? null : ring);
      // carriers are not replaced when popped
      c.popKey = '';
      if (ring.at) {
        c.x = ring.at.x;
        c.y = ring.at.y;
      }
    } else {
      const tier = ring.carrierTier ?? step;
      const at = ring.at ?? spot(w, w.dropR * 0.8, VIEW_RADII * radiusAtStep(w.sizeStep) * 0.6);
      w.cells.push(newCell(w, {
        species, design: SPECIES[species].design, x: at.x, y: at.y, r: SPECIES[species].size * radiusAtStep(tier), tier,
        hp: NPC[species].hp, behaviour: NPC[species].behaviour, focus: below ? 'below' : 'in', ring: given,
      }));
    }
  }
}

/** Loose rings of a step appear when it becomes current. */
export function placeLooseRings(w: World, step: number): void {
  for (const ring of w.level.steps[step]?.rings ?? []) {
    if (ring.carrier || !ring.at || ringOwned(w, ring)) continue;
    w.rings.push({ id: w.nextId++, def: ring, x: ring.at.x, y: ring.at.y, r: RING_R * radiusAtStep(step), vx: 0, vy: 0, hold: 0, born: w.t });
  }
}

/**
 * Share of regrown beads that rise near you (within the view), so food is
 * always in reach on screen (no empty swimming); the rest regrow anywhere.
 */
export const NEAR_REGROW = 0.5;
const NEAR_BAND = { min: 0.3, max: 0.85 } as const;

/** A point NEAR_BAND × the view radius away from the player, inside the drop and clear of weeds. */
function spotNear(w: World): { x: number; y: number } | null {
  const viewR = VIEW_RADII * radiusAtStep(w.sizeStep);
  const margin = radiusAtStep(w.sizeStep) * 1.2;
  for (let i = 0; i < 12; i++) {
    const a = w.rng() * Math.PI * 2;
    const d = viewR * (NEAR_BAND.min + (NEAR_BAND.max - NEAR_BAND.min) * w.rng());
    const p = { x: w.player.x + Math.cos(a) * d, y: w.player.y + Math.sin(a) * d };
    if (Math.hypot(p.x, p.y) > w.dropR * 0.92) continue;
    if (w.weeds.length && weedClearance(w.weeds, p) < margin) continue;
    return p;
  }
  return null;
}

/** A point on the surface of a random crust wall (weed kind 'crust'), `off` out from it, inside the drop. */
export function onCrust(w: World, off: number): { x: number; y: number } | null {
  const crusts = w.weeds.filter((wd) => wd.kind === 'crust');
  for (let i = 0; i < 12 && crusts.length; i++) {
    const wd = crusts[Math.floor(w.rng() * crusts.length)]!;
    const k = Math.floor(w.rng() * (wd.points.length - 1));
    const a = wd.points[k]!;
    const b = wd.points[k + 1]!;
    const t = w.rng();
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const side = w.rng() < 0.5 ? -1 : 1;
    const nx = (-(b.y - a.y) / len) * side;
    const ny = ((b.x - a.x) / len) * side;
    const p = { x: a.x + (b.x - a.x) * t + nx * (wd.r + off), y: a.y + (b.y - a.y) * t + ny * (wd.r + off) };
    if (Math.hypot(p.x, p.y) < w.dropR * 0.92 && weedClearance(w.weeds, p) >= off * 0.9) return p;
  }
  return null;
}

/** A point just outside a random hazard (food grows thickest near the heat). */
function nearHazard(w: World): { x: number; y: number } | null {
  const R = radiusAtStep(w.sizeStep);
  for (let i = 0; i < 10 && w.hazards.length; i++) {
    const h = w.hazards[Math.floor(w.rng() * w.hazards.length)]!.def;
    const c = h.points?.length ? h.points[Math.floor(w.rng() * h.points.length)]! : hazardPoint(h);
    const a = w.rng() * Math.PI * 2;
    const d = h.r + R * (0.8 + 2.2 * w.rng());
    const p = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d };
    if (Math.hypot(p.x, p.y) > w.dropR * 0.92 || hazardGap(h, p) < R * 0.5) continue;
    if (w.weeds.length && weedClearance(w.weeds, p) < R * 1.2) continue;
    return p;
  }
  return null;
}

export function spawnPlant(w: World, rise: number, near = false): void {
  const heat = w.level.steps[w.sizeStep]?.nearHeat ?? 0;
  const at = (heat > 0 && w.rng() < heat ? nearHazard(w) : null) ?? (near ? spotNear(w) : null) ?? spot(w, w.dropR * 0.92);
  w.food.push({
    id: w.nextId++, kind: 'plant', x: at.x, y: at.y, r: PLANT_R * radiusAtStep(w.sizeStep), ex: 0, ey: 0, amount: 1,
    variant: Math.floor(w.rng() * 4), focus: rise > 0 ? 'below' : 'in', rise, life: Infinity, step: w.sizeStep,
  });
}

export function fillPlants(w: World, rise: number): void {
  const want = w.level.steps[w.sizeStep]?.plants ?? 0;
  const have = w.food.filter((f) => f.kind === 'plant' && f.step === w.sizeStep && f.life === Infinity).length + w.plantDue.length;
  for (let i = have; i < want; i++) spawnPlant(w, rise);
  for (const kind of ['diatom', 'mat'] as const) {
    const n = (kind === 'diatom' ? w.level.steps[w.sizeStep]?.diatoms : w.level.steps[w.sizeStep]?.mats) ?? 0;
    const got = w.food.filter((f) => f.kind === kind && f.step === w.sizeStep).length + w.extraDue.filter((d) => d.kind === kind).length;
    for (let i = got; i < n; i++) spawnExtra(w, kind, rise);
  }
  const snow = w.level.steps[w.sizeStep]?.snow ?? 0;
  if (snow) {
    const got = w.food.filter((f) => f.kind === 'snow' && f.step === w.sizeStep).length + w.extraDue.filter((d) => d.kind === 'snow').length;
    for (let i = got; i < snow; i++) spawnSnow(w, rise);
  }
}

/** A diatom (anywhere, half near you) or a mat bead (on a crust wall, or near the heat). */
export function spawnExtra(w: World, kind: 'diatom' | 'mat', rise: number): void {
  const R = radiusAtStep(w.sizeStep);
  const heat = w.level.steps[w.sizeStep]?.nearHeat ?? 0;
  const at = kind === 'mat'
    ? ((heat > 0 && w.rng() < heat ? nearHazard(w) : null) ?? onCrust(w, MAT_R * R) ?? spot(w, w.dropR * 0.92))
    : ((w.dark < 0.5 && w.rng() < NEAR_REGROW ? spotNear(w) : null) ?? spot(w, w.dropR * 0.9));
  w.food.push({
    id: w.nextId++, kind, x: at.x, y: at.y, r: (kind === 'diatom' ? DIATOM_R : MAT_R) * R, ex: 0, ey: 0, amount: 1,
    variant: Math.floor(w.rng() * 4), focus: rise > 0 ? 'below' : 'in', rise, life: Infinity, step: w.sizeStep,
  });
}

/** Due respawns and plant regrowth. */
export function respawnDue(w: World): void {
  const due = w.respawns.filter((r) => r.at <= w.t);
  w.respawns = w.respawns.filter((r) => r.at > w.t);
  for (const r of due) {
    const [s, i] = r.key.split(':').map(Number);
    if (s === w.sizeStep && i !== undefined) spawnMember(w, s, i, false);
  }
  const extras = w.extraDue.filter((d) => d.at <= w.t);
  if (extras.length) {
    w.extraDue = w.extraDue.filter((d) => d.at > w.t);
    for (const d of extras) {
      if (d.kind === 'snow') spawnSnow(w, 0.6);
      else spawnExtra(w, d.kind, 0.6);
    }
  }
  const plants = w.plantDue.filter((t) => t <= w.t).length;
  if (plants) {
    w.plantDue = w.plantDue.filter((t) => t > w.t);
    // at night nothing regrows near you on purpose: the dark is for searching (Glowbugs light the way)
    for (let k = 0; k < plants; k++) spawnPlant(w, 0.6, w.dark < 0.5 && w.rng() < NEAR_REGROW);
  }
}
