import type { ColdTwist, IceDef, LevelDef, ShaftDef } from '../level/types';
import { EXT_DRAG, POISON, SHAFT, SNOW, radiusAtStep } from './constants';
import type { Cell, World } from './state';
import type { IceView, RockView, ShaftView } from './types';

/**
 * Chapter 4's world (Winter Pond), all driven by level data and inert without it:
 * - light shafts (LevelDef.shafts) drift on a schedule and fade in/out; inside them it is warm and lit;
 * - the cold (twist 'cold'): everyone outside a shaft swims at `slow` × speed;
 * - snow algae (steps[].snow) grow only inside shafts and wilt in the dark;
 * - ice crystals (LevelDef.ice) grow in from the edge as solid polylines (entries of w.weeds, kind 'crystal');
 * - ice bubbles (rocks kind 'ice' with `roll`) roll slowly about;
 * - toxin doses: a cell long enough in a cloud is poisoned (sick, harmless, counted for poison goals).
 */

type Pt = { readonly x: number; readonly y: number };

export const coldOf = (level: LevelDef): ColdTwist | undefined => (level.twists ?? []).find((t): t is ColdTwist => t.kind === 'cold');

function fade(from: number | undefined, until: number | undefined, t: number): number {
  const a = from ?? 0;
  const b = until ?? Infinity;
  if (t < a || t > b + SHAFT.fade) return 0;
  const inT = a === 0 ? 1 : Math.min(1, (t - a) / SHAFT.fade);
  const outT = t <= b ? 1 : 1 - (t - b) / SHAFT.fade;
  return Math.max(0, Math.min(inT, outT));
}

/** Where a shaft is at time t, and how lit (0..1). */
export function shaftAt(def: ShaftDef, t: number): { x: number; y: number; strength: number } {
  const u = def.to ? (1 - Math.cos(2 * Math.PI * (t / (def.period ?? 60) + (def.phase ?? 0)))) / 2 : 0;
  const to = def.to ?? def;
  return { x: def.x + (to.x - def.x) * u, y: def.y + (to.y - def.y) * u, strength: fade(def.from, def.until, t) };
}

/** Is a point inside a lit shaft (centre test, with an optional margin in wu)? */
export function inLight(w: World, p: Pt, margin = 0): boolean {
  for (const s of w.shafts) if (s.strength >= SHAFT.lit && Math.hypot(p.x - s.x, p.y - s.y) < s.r + margin) return true;
  return false;
}

/** Speed share for a cell right now: 1, or the cold's `slow` outside the light. */
export function coldMul(w: World, c: Pt): number {
  const cold = coldOf(w.level);
  if (!cold) return 1;
  return inLight(w, c) ? 1 : cold.slow;
}

export function createShafts(level: LevelDef, firstId: number): World['shafts'] {
  return (level.shafts ?? []).map((def, i) => ({ id: firstId + i, ...shaftAt(def, 0), r: def.r }));
}

/** Shafts move and fade; the player's warmth and light time. */
export function stepShafts(w: World, dt: number): void {
  const defs = w.level.shafts ?? [];
  if (!defs.length) return;
  defs.forEach((def, i) => Object.assign(w.shafts[i]!, shaftAt(def, w.t)));
  const warm = inLight(w, w.player);
  if (warm) w.counters.light += dt;
  if (warm !== w.warm && coldOf(w.level)) w.events.push({ type: 'snow', what: warm ? 'warm' : 'cold' });
  w.warm = warm;
}

/** A random point inside a lit shaft (weighted by area), or null when none is lit. */
export function pointInShaft(w: World, inset = 0.8, near = false): Pt | null {
  let lit = w.shafts.filter((s) => s.strength >= SHAFT.lit);
  if (!lit.length) return null;
  if (near) {
    // the shaft you are in (or the nearest): the light feeds whoever stays in it
    const p = w.player;
    lit = [lit.reduce((b, s) => (Math.hypot(s.x - p.x, s.y - p.y) - s.r < Math.hypot(b.x - p.x, b.y - p.y) - b.r ? s : b))];
  }
  let pick = w.rng() * lit.reduce((a, s) => a + s.r * s.r, 0);
  let s = lit[0]!;
  for (const x of lit) {
    pick -= x.r * x.r;
    if (pick <= 0) {
      s = x;
      break;
    }
  }
  const a = w.rng() * Math.PI * 2;
  const d = Math.sqrt(w.rng()) * s.r * inset;
  const p = { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d };
  const dc = Math.hypot(p.x, p.y);
  return dc > w.dropR * 0.92 ? { x: (p.x / dc) * w.dropR * 0.92, y: (p.y / dc) * w.dropR * 0.92 } : p;
}

/** A snow-algae bead in a lit shaft (or a retry later when every shaft is dark). */
export function spawnSnow(w: World, rise: number): void {
  const at = pointInShaft(w, 0.8, rise > 0 && w.rng() < SNOW.near);
  if (!at) {
    w.extraDue.push({ at: w.t + 2, kind: 'snow' });
    return;
  }
  w.food.push({
    id: w.nextId++, kind: 'snow', x: at.x, y: at.y, r: SNOW.r * radiusAtStep(w.sizeStep), ex: 0, ey: 0, amount: 1,
    variant: Math.floor(w.rng() * 4), focus: rise > 0 ? 'below' : 'in', rise, life: Infinity, step: w.sizeStep, wilt: 0,
  });
}

/** Snow algae left in the dark wilt (and regrow in a shaft). */
export function stepSnow(w: World, dt: number): void {
  for (const f of w.food) {
    if (f.kind !== 'snow' || f.amount <= 0) continue;
    if (inLight(w, f, f.r)) f.wilt = 0;
    else if ((f.wilt = (f.wilt ?? 0) + dt) > SNOW.wilt) {
      f.amount = 0;
      if (f.step === w.sizeStep) w.extraDue.push({ at: w.t + SNOW.respawn, kind: 'snow' });
    }
  }
}

// --- ice crystals and rolling ice bubbles ------------------------------------------------------

/** The first `share` of a polyline's length. */
function grownPart(points: readonly Pt[], share: number): Pt[] {
  const p0 = points[0]!;
  if (share <= 0) return [p0, p0];
  let total = 0;
  for (let i = 0; i + 1 < points.length; i++) total += Math.hypot(points[i + 1]!.x - points[i]!.x, points[i + 1]!.y - points[i]!.y);
  let left = total * Math.min(1, share);
  const out: Pt[] = [p0];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const l = Math.hypot(b.x - a.x, b.y - a.y);
    if (l >= left) {
      const k = l > 0 ? left / l : 0;
      out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
      return out;
    }
    out.push(b);
    left -= l;
  }
  return out;
}

const grownShare = (def: IceDef, t: number): number => {
  const from = def.from ?? 0;
  return Math.max(0, Math.min(1, (t - from) / Math.max(1e-6, def.until - from)));
};

/** Ice crystals become weeds of kind 'crystal' (their grown part), refreshed every step. */
export function createIce(w: World, firstId: number): void {
  (w.level.ice ?? []).forEach((def, i) => {
    const id = firstId + i;
    w.crystals.push({ id, index: w.weeds.length, grown: 0 });
    w.weeds.push({ id, points: grownPart(def.points, grownShare(def, 0)), r: def.r, kind: 'crystal' });
  });
  (w.level.rocks ?? []).forEach((r, i) => {
    if ((r.kind ?? 'sand') !== 'ice' || !r.roll) return;
    const index = w.weeds.findIndex((wd) => wd.id === 1_100_000 + i);
    if (index >= 0) w.rollers.push({ index, dir: i * 2.4 + 0.7, spin: 0, speed: r.roll * radiusAtStep(w.level.startStep) });
  });
}

export function stepIce(w: World, dt: number): void {
  const defs = w.level.ice ?? [];
  w.crystals.forEach((c, i) => {
    const share = grownShare(defs[i]!, w.t);
    if (share === c.grown && w.t > 0) return;
    c.grown = share;
    const wd = w.weeds[c.index]!;
    w.weeds[c.index] = { ...wd, points: grownPart(defs[i]!.points, share) };
  });
  for (const ro of w.rollers) {
    const wd = w.weeds[ro.index]!;
    const at = wd.points[0]!;
    ro.dir += Math.sin(w.t * 0.3 + ro.index) * 0.25 * dt;
    let x = at.x + Math.cos(ro.dir) * ro.speed * dt;
    let y = at.y + Math.sin(ro.dir) * ro.speed * dt;
    const d = Math.hypot(x, y);
    if (d + wd.r > w.dropR * 0.97) {
      ro.dir = Math.atan2(-y, -x) + Math.sin(ro.index * 1.7) * 0.6; // roll back in off the meniscus
      x = at.x;
      y = at.y;
    }
    for (const o of w.rollers) {
      if (o === ro) continue;
      const q = w.weeds[o.index]!.points[0]!;
      if (Math.hypot(x - q.x, y - q.y) < wd.r + w.weeds[o.index]!.r) ro.dir = Math.atan2(y - q.y, x - q.x);
    }
    ro.spin += (ro.speed * dt) / Math.max(1, wd.r);
    w.weeds[ro.index] = { ...wd, points: [{ x, y }, { x, y }] };
  }
}

export const iceViews = (w: World): IceView[] =>
  w.crystals.map((c, i) => ({ id: c.id, points: w.weeds[c.index]!.points, full: w.level.ice![i]!.points, r: w.weeds[c.index]!.r, grown: c.grown }));

export const rollSpin = (w: World, rock: RockView): number | undefined => w.rollers.find((ro) => w.weeds[ro.index]!.id === rock.id)?.spin;

export const shaftViews = (w: World): ShaftView[] => w.shafts.map((s) => ({ id: s.id, x: s.x, y: s.y, r: s.r, strength: s.strength }));

// --- toxin: doses and repelling ----------------------------------------------------------------

const HUNTERS = new Set(['hunt', 'lurk', 'pack', 'charge', 'jump', 'circle', 'engulf']);
export const isHunter = (c: Cell): boolean => HUNTERS.has(c.behaviour);

/** A cell spent dt in a cloud: a full dose makes it sick (once counted per cell for poison goals). */
export function poisonDose(w: World, c: Cell, dt: number): void {
  c.dose += dt;
  if (c.dose < POISON.dose) return;
  if (c.sick <= 0) w.events.push({ type: 'poisoned', target: c.id, x: c.x, y: c.y });
  c.sick = POISON.sick;
  if (!c.dosed) {
    c.dosed = true;
    w.counters.poisoned[c.species] = (w.counters.poisoned[c.species] ?? 0) + 1;
    if (isHunter(c)) w.counters.poisoned['*hunter'] = (w.counters.poisoned['*hunter'] ?? 0) + 1;
  }
}

/** The nearest cloud whose edge is within `range` of p, or null. */
export function cloudNear(w: World, p: Pt, range: number): { x: number; y: number; r: number } | null {
  let best: { x: number; y: number; r: number } | null = null;
  let bestD = Infinity;
  for (const cl of w.clouds) {
    const d = Math.hypot(p.x - cl.x, p.y - cl.y) - cl.r;
    if (d < range && d < bestD) {
      bestD = d;
      best = cl;
    }
  }
  return best;
}

/** Pushes (pull of a held arm) use the same drag model as everything else. */
export const pushToward = (t: { x: number; y: number; ex: number; ey: number }, to: Pt, speed: number, dt: number): void => {
  const d = Math.hypot(to.x - t.x, to.y - t.y) || 1;
  t.ex += ((to.x - t.x) / d) * speed * EXT_DRAG * dt;
  t.ey += ((to.y - t.y) / d) * speed * EXT_DRAG * dt;
};
