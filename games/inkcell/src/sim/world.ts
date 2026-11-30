import type { CurrentTwist, DarkTwist, DrainTwist, HazardDef, LevelDef } from '../level/types';
import { DARK_SIGHT, DIATOM_R, EXT_DRAG, GLOW, LEE_LENGTH, PLANT_R, radiusAtStep } from './constants';
import type { HazardState, LaneState, World } from './state';
import type { CurrentView, DarkView, HazardView, LaneView, LightView, MarkerView, RockView, WeedView } from './types';
import { weedClearance, weedDistance } from './weeds';

/**
 * Generic world features for the paid chapters, each driven by level data:
 * a global current (the tide), darkness with lights, the drop draining over
 * time, hazard zones that hurt and erupt on a beat, lanes (bubble columns)
 * that carry things fast, and markers to reach in order. Rocks (sand grains)
 * live in w.weeds as one-point strands (kind 'sand'), so they share the
 * weed collision code; their lee shelters things from the current.
 */

type Pt = { readonly x: number; readonly y: number };
type Mover = { x: number; y: number; ex: number; ey: number };

const twist = <K extends 'current' | 'dark' | 'drain'>(level: LevelDef, kind: K) =>
  (level.twists ?? []).find((t) => t.kind === kind) as (K extends 'current' ? CurrentTwist : K extends 'dark' ? DarkTwist : DrainTwist) | undefined;

export const currentOf = (w: World): CurrentTwist | undefined => twist(w.level, 'current');
export const darkOf = (w: World): DarkTwist | undefined => twist(w.level, 'dark');
const drainOf = (w: World): DrainTwist | undefined => twist(w.level, 'drain');

// --- current -----------------------------------------------------------------

/** Food beads drift at this share of the flow (cells and you at the full flow). */
export const FOOD_DRIFT = 0.6;

/** Signed share of the peak flow at time t (tide: a sine; steady: 1). */
export function flowShare(c: CurrentTwist, t: number): number {
  if (c.mode === 'steady') return 1;
  const period = c.period ?? 60;
  return Math.sin(2 * Math.PI * (t / period + (c.phase ?? 0)));
}

/** Seconds until the tide next reverses (its share crosses zero), or null for a steady current. */
function turnIn(c: CurrentTwist, t: number): number | null {
  if (c.mode === 'steady') return null;
  const period = c.period ?? 60;
  const u = (((t / period + (c.phase ?? 0)) % 0.5) + 0.5) % 0.5; // half cycles between zero crossings
  return (0.5 - u) * period;
}

/** 0..1 shelter from the current in the lee of rocks (1 = full flow). */
export function leeOf(w: World, p: Pt, ux: number, uy: number): number {
  let f = 1;
  for (const wd of w.weeds) {
    if (wd.kind !== 'sand' && wd.kind !== 'ice') continue;
    const c = wd.points[0]!;
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    const down = dx * ux + dy * uy;
    if (down <= 0 || down > wd.r * LEE_LENGTH) continue;
    const side = Math.abs(dx * uy - dy * ux);
    if (side > wd.r) continue;
    f = Math.min(f, 0.12 + 0.88 * (down / (wd.r * LEE_LENGTH)) ** 1.5 + 0.3 * (side / wd.r) ** 2);
  }
  return Math.min(1, f);
}

/** The current pulls every loose thing towards its flow (pushes approach the flow at EXT_DRAG, as drag would). */
export function stepCurrent(w: World, dt: number): void {
  const c = currentOf(w);
  if (!c) {
    w.flow = { x: 0, y: 0, share: 0 };
    return;
  }
  const before = w.flow.share;
  const share = flowShare(c, w.t);
  const R = radiusAtStep(w.sizeStep);
  const v = c.strength * R * share;
  w.flow = { x: Math.cos(c.angle) * v, y: Math.sin(c.angle) * v, share };
  if (c.mode === 'tide' && Math.sign(before) !== Math.sign(share) && before !== 0) {
    w.events.push({ type: 'tide', what: 'turn' });
    w.tideBrought = 0;
  }
  bringPlankton(w, c, share, dt);
  const sp = Math.abs(v);
  if (sp < 1e-6) return;
  const ux = w.flow.x / sp;
  const uy = w.flow.y / sp;
  const pull = (t: Mover, share = 1): void => {
    const k = leeOf(w, t, ux, uy) * EXT_DRAG * dt * share;
    t.ex += w.flow.x * k;
    t.ey += w.flow.y * k;
  };
  pull(w.player);
  for (const cell of w.cells) if (!cell.dead && !cell.home) pull(cell);
  for (const f of w.food) if (!f.ride) pull(f, FOOD_DRIFT);
}

/**
 * The flood brings food (diatoms by default, or plant beads): while the flow is strong (|share| > 0.35) the half-cycle's `brings` beads arrive
 * evenly, each placed just off screen upstream of the player (inside the drop), drifting in on the flow.
 */
function bringPlankton(w: World, c: CurrentTwist, share: number, dt: number): void {
  const n = c.brings ?? 0;
  if (!n || Math.abs(share) < 0.35 || w.tideBrought >= n) return;
  const window = (c.period ?? 60) * 0.5 * 0.77; // seconds per half-cycle with |sin| > 0.35
  if (w.rng() > (n / window) * dt) return;
  w.tideBrought += 1;
  const p = w.player;
  const R = radiusAtStep(w.sizeStep);
  const up = Math.atan2(-w.flow.y, -w.flow.x);
  const vr = 9 * R * 1.2; // about the view radius
  for (let k = 0; k < 6; k++) {
    const a = up + (w.rng() - 0.5) * 1.6;
    const d = vr * (0.95 + 0.3 * w.rng());
    let x = p.x + Math.cos(a) * d;
    let y = p.y + Math.sin(a) * d;
    const dc = Math.hypot(x, y);
    if (dc > w.dropR * 0.9) {
      x = (x / dc) * w.dropR * 0.9;
      y = (y / dc) * w.dropR * 0.9;
    }
    if (Math.hypot(x - p.x, y - p.y) < vr * 0.5) continue; // would pop up on screen
    if (w.weeds.length && weedClearance(w.weeds, { x, y }) < R) continue;
    const kind = c.bringsKind ?? 'diatom';
    w.food.push({
      id: w.nextId++, kind, x, y, r: (kind === 'diatom' ? DIATOM_R : PLANT_R) * R, ex: w.flow.x * FOOD_DRIFT, ey: w.flow.y * FOOD_DRIFT, amount: 1,
      variant: Math.floor(w.rng() * 4), focus: 'in', rise: 0, life: 40, step: w.sizeStep,
    });
    return;
  }
}

function currentView(w: World): CurrentView | null {
  const c = currentOf(w);
  if (!c) return null;
  const period = c.period ?? 60;
  const phase = c.mode === 'tide' ? ((((w.t / period + (c.phase ?? 0)) % 1) + 1) % 1) : 0;
  return { x: w.flow.x, y: w.flow.y, angle: c.angle, strength: w.flow.share, phase, turnIn: turnIn(c, w.t) };
}

// --- darkness ------------------------------------------------------------------

const FADE = 3;

/** 0..1 darkness at time t. */
export function darkness(d: DarkTwist | undefined, t: number): number {
  if (!d) return 0;
  const from = d.from ?? 0;
  const until = d.until ?? Infinity;
  if (t < from || t > until + FADE) return 0;
  const inT = from === 0 ? 1 : Math.min(1, (t - from) / FADE);
  const outT = t <= until ? 1 : 1 - (t - until) / FADE;
  return Math.max(0, Math.min(inT, outT));
}

export function stepDark(w: World): void {
  const d = darkOf(w);
  w.dark = darkness(d, w.t);
  if (w.dark >= 0.5) w.counters.darkT += 1 / 60;
}

/** Radius of the pool of light round the player (wu). Glowing eyes add a little. */
export function lightRadius(w: World): number {
  const d = darkOf(w);
  const R = w.player.r;
  const eyes = w.player.design.eyes === 'glowing' ? 1.2 : 0;
  return ((d?.light ?? 4) + eyes) * R;
}

/** A carrier's glow lights this many of its radii in the dark. */
const CARRIER_LIGHT = 2.6;

/** Light sources besides the player's own pool: flashing cells, glowing mutation carriers, vents. */
export function lightSources(w: World): LightView[] {
  const out: LightView[] = [];
  for (const c of w.cells) {
    if (c.dead || c.focus === 'below') continue;
    if (c.glow > 0) out.push({ id: c.id, x: c.x, y: c.y, r: GLOW.r * c.r * (0.4 + 0.6 * c.glow), strength: c.glow, kind: 'glow' });
    // a mutation carrier's gold glow shows in the dark too: the highlighted cell must never be lost (owner 2026-11-30)
    else if (c.ring && c.focus === 'in') out.push({ id: c.id, x: c.x, y: c.y, r: CARRIER_LIGHT * c.r, strength: 0.5, kind: 'glow' });
  }
  for (const h of w.hazards) {
    const at = hazardPoint(h.def);
    out.push({ id: h.id, x: at.x, y: at.y, r: h.def.r * 1.4, strength: h.phase === 'burst' ? 1 : 0.45, kind: 'vent' });
  }
  for (const s of w.shafts) if (s.strength > 0.05) out.push({ id: s.id, x: s.x, y: s.y, r: s.r, strength: s.strength, kind: 'shaft' });
  return out;
}

/** Is a point lit (inside the player's light or a source)? Always true when it isn't dark. */
export function litAt(w: World, x: number, y: number, sources: readonly LightView[] = lightSources(w)): boolean {
  if (w.dark < 0.5) return true;
  if (Math.hypot(x - w.player.x, y - w.player.y) <= lightRadius(w)) return true;
  return sources.some((s) => Math.hypot(x - s.x, y - s.y) <= s.r);
}

/** How far hunters see in the dark (share of their sight): a flash that lights the player shows them to everyone. */
export function darkSight(w: World): number {
  if (w.dark <= 0) return 1;
  const p = w.player;
  if (w.warm) return 1; // in a light shaft you are in plain view
  const lit = w.cells.some((c) => c.glow > 0.2 && !c.dead && Math.hypot(c.x - p.x, c.y - p.y) <= GLOW.r * c.r * c.glow);
  return lit ? 1 : 1 - (1 - DARK_SIGHT) * w.dark;
}

function darkView(w: World): DarkView | null {
  if (!darkOf(w)) return null;
  return { level: w.dark, light: lightRadius(w), sources: lightSources(w) };
}

// --- drain (the drop's radius over time) -----------------------------------------

export function drainScale(w: World): number {
  const d = drainOf(w);
  if (!d || !d.keys.length) return 1;
  const keys = d.keys;
  if (w.t <= keys[0]!.at) return keys[0]!.at <= 0 ? keys[0]!.scale : 1;
  for (let i = 0; i + 1 < keys.length; i++) {
    const a = keys[i]!;
    const b = keys[i + 1]!;
    if (w.t <= b.at) return a.scale + (b.scale - a.scale) * ((w.t - a.at) / Math.max(1e-6, b.at - a.at));
  }
  return keys[keys.length - 1]!.scale;
}

export function stepDrain(w: World): void {
  w.dropR = w.baseDrop * drainScale(w);
}

// --- rocks -----------------------------------------------------------------------

/** Rocks as one-point strands (kind 'sand'/'ice') so the weed collision and bots handle them. */
export function rocksAsWeeds(level: LevelDef, firstId: number): WeedView[] {
  return (level.rocks ?? []).map((r, i) => ({ id: firstId + i, points: [{ x: r.x, y: r.y }, { x: r.x, y: r.y }], r: r.r, kind: r.kind ?? 'sand' }));
}

const rockViews = (w: World): RockView[] =>
  w.weeds.filter((wd) => wd.kind === 'sand' || wd.kind === 'ice').map((wd) => ({ id: wd.id, x: wd.points[0]!.x, y: wd.points[0]!.y, r: wd.r, kind: wd.kind as 'sand' | 'ice' }));

// --- hazards ---------------------------------------------------------------------

export const hazardPoint = (h: HazardDef): Pt => (h.points?.length ? h.points[0]! : { x: h.x ?? 0, y: h.y ?? 0 });

/** Distance from p to a hazard's edge (negative inside). */
export function hazardGap(h: HazardDef, p: Pt): number {
  if (h.points && h.points.length >= 2) return weedDistance({ id: 0, points: h.points, r: h.r }, p) - h.r;
  const c = hazardPoint(h);
  return Math.hypot(p.x - c.x, p.y - c.y) - h.r;
}

const BEAT = { warn: 1.5, burst: 1.2, burstDamage: 1.2, push: 4, reach: 1.8 } as const;
export const beatOf = (h: HazardDef) => ({ ...BEAT, ...(h.beat ?? {}) });

export function createHazards(level: LevelDef, firstId: number): HazardState[] {
  return (level.hazards ?? []).map((def, i) => ({
    id: firstId + i, def, phase: 'calm', t: 0, next: def.beat ? (def.beat.offset ?? def.beat.every * 0.6) : Infinity,
  }));
}

/** Heat over time on the player (no hurt flash), eruption beats with a blast and push. */
export function stepHazards(w: World, dt: number): void {
  const p = w.player;
  const R = radiusAtStep(w.sizeStep);
  for (const h of w.hazards) {
    const beat = beatOf(h.def);
    h.t += dt;
    if (h.phase === 'calm' && w.t >= h.next) {
      Object.assign(h, { phase: 'warn', t: 0 });
      const at = hazardPoint(h.def);
      w.events.push({ type: 'erupt', what: 'warn', hazard: h.id, x: at.x, y: at.y });
    } else if (h.phase === 'warn' && h.t >= beat.warn) {
      Object.assign(h, { phase: 'burst', t: 0 });
      const at = hazardPoint(h.def);
      w.events.push({ type: 'erupt', what: 'burst', hazard: h.id, x: at.x, y: at.y });
    } else if (h.phase === 'burst' && h.t >= beat.burst) {
      Object.assign(h, { phase: 'calm', t: 0, next: w.t + Math.max(1, (h.def.beat?.every ?? Infinity) - beat.warn - beat.burst) });
    }
    const burst = h.phase === 'burst';
    const reach = burst ? h.def.r * beat.reach : h.def.r;
    // the blast pushes everything out of the plume
    if (burst) {
      const c = hazardPoint(h.def);
      const shove = (t: Mover): void => {
        const g = hazardGap(h.def, t) + h.def.r - reach;
        if (g > 0) return;
        const d = Math.hypot(t.x - c.x, t.y - c.y) || 1;
        t.ex += ((t.x - c.x) / d) * beat.push * R * EXT_DRAG * dt;
        t.ey += ((t.y - c.y) / d) * beat.push * R * EXT_DRAG * dt;
      };
      shove(p);
      for (const cell of w.cells) if (!cell.dead && cell.focus !== 'below' && !cell.home) shove(cell);
    }
    // heat: hearts over time inside (respawn and grow invulnerability protect)
    const gap = hazardGap(h.def, p) - p.r * 0.5;
    const dps = burst && gap + h.def.r < reach ? beat.burstDamage : gap < 0 ? h.def.damage : 0;
    if (dps > 0 && p.invuln <= 0 && w.status === 'playing') {
      const before = Math.ceil(w.hearts - 1e-9);
      const hit = dps * dt;
      w.hearts = Math.max(0, w.hearts - hit);
      const cause = `heat:${h.def.kind ?? 'vent'}`;
      w.audit.heartsLost[cause] = (w.audit.heartsLost[cause] ?? 0) + hit;
      if (Math.ceil(w.hearts - 1e-9) < before) w.events.push({ type: 'heartLost' }, { type: 'hurt', target: 0, x: p.x, y: p.y });
    }
  }
}

/** Seconds near a hazard while eating (hold goals). */
export function stepHold(w: World, dt: number, within: number): void {
  if (!w.hazards.length || w.t - w.lastMeal > 4) return;
  const p = w.player;
  if (w.hazards.some((h) => hazardGap(h.def, p) < within * p.r)) w.counters.hold += dt;
}

const hazardViews = (w: World): HazardView[] =>
  w.hazards.map((h) => {
    const at = hazardPoint(h.def);
    const beat = beatOf(h.def);
    const len = h.phase === 'warn' ? beat.warn : h.phase === 'burst' ? beat.burst : Math.max(1e-6, h.next - (w.t - h.t));
    return {
      id: h.id, kind: h.def.kind ?? 'vent', x: at.x, y: at.y, r: h.def.r, ...(h.def.points ? { points: h.def.points } : {}),
      phase: h.phase, t: Math.min(1, h.t / len), heat: h.phase === 'burst' ? 1 : h.phase === 'warn' ? 0.6 + 0.3 * (h.t / beat.warn) : 0.4,
      reach: h.def.r * beat.reach,
    };
  });

// --- lanes -----------------------------------------------------------------------

export function createLanes(level: LevelDef, firstId: number): LaneState[] {
  return (level.lanes ?? []).map((def, i) => ({ id: firstId + i, def, entered: -1, ridden: false }));
}

/** Where p is along lane a→b: u 0..1 along, side = distance from the axis. */
export function laneAt(l: { a: Pt; b: Pt }, p: Pt): { u: number; side: number; len: number; ux: number; uy: number } {
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const along = (p.x - l.a.x) * ux + (p.y - l.a.y) * uy;
  return { u: along / len, side: Math.abs((p.x - l.a.x) * uy - (p.y - l.a.y) * ux), len, ux, uy };
}

/** Lanes carry everything inside them; a ride counts when the player goes in near the start and comes out near the end. */
export function stepLanes(w: World, dt: number): void {
  const R = radiusAtStep(w.sizeStep);
  const k = 1 - Math.exp(-5 * dt);
  for (const lane of w.lanes) {
    const { def } = lane;
    const carry = (t: Mover): boolean => {
      const at = laneAt(def, t);
      if (at.u < 0 || at.u > 1 || at.side > def.r) return false;
      const v = def.speed * R * (1 - 0.4 * (at.side / def.r) ** 2);
      const along = t.ex * at.ux + t.ey * at.uy;
      if (along < v) {
        t.ex += at.ux * (v - along) * k;
        t.ey += at.uy * (v - along) * k;
      }
      return true;
    };
    const inside = carry(w.player);
    const at = laneAt(def, w.player);
    if (inside && lane.entered < 0) lane.entered = at.u;
    else if (!inside && lane.entered >= 0) {
      if (lane.entered <= 0.4 && at.u >= 0.9) {
        lane.ridden = true;
        w.counters.rides += 1;
        w.events.push({ type: 'ride', lane: lane.id });
      }
      lane.entered = -1;
    }
    for (const c of w.cells) if (!c.dead && c.focus !== 'below' && !c.home) carry(c);
    for (const f of w.food) if (!f.ride) carry(f);
  }
}

const laneViews = (w: World): LaneView[] =>
  w.lanes.map((l) => ({ id: l.id, a: l.def.a, b: l.def.b, r: l.def.r, speed: l.def.speed * radiusAtStep(w.sizeStep), ridden: l.ridden }));

// --- markers ---------------------------------------------------------------------

export const markerR = (w: World, i: number): number => w.level.markers?.[i]?.r ?? radiusAtStep(w.level.startStep) * 2;

export function stepMarkers(w: World): void {
  const m = w.level.markers?.[w.markerNext];
  if (!m) return;
  const p = w.player;
  if (Math.hypot(p.x - m.x, p.y - m.y) <= markerR(w, w.markerNext) + p.r * 0.8) {
    w.events.push({ type: 'marker', index: w.markerNext, x: m.x, y: m.y });
    w.markerNext += 1;
  }
}

const markerViews = (w: World, firstId: number): MarkerView[] =>
  (w.level.markers ?? []).map((m, i) => ({
    id: firstId + i, x: m.x, y: m.y, r: markerR(w, i), index: i, state: i < w.markerNext ? 'done' : i === w.markerNext ? 'next' : 'later',
  }));

// --- look and view -----------------------------------------------------------------

const WATER = ['tile', 'tidepool', 'hotspring', 'winterpond', 'oldlake'] as const;
const DEPTH = ['puddle', 'tidepool', 'hotspring', 'winterpond', 'oldlake'] as const;

export function lookOf(level: LevelDef): { water: string; depth: string } {
  const i = Math.max(0, Math.min(4, level.chapter - 1));
  const night = (level.twists ?? []).some((t) => t.kind === 'dark') && i === 1;
  return { water: level.look?.water ?? (night ? 'tidepool-night' : WATER[i]!), depth: level.look?.depth ?? DEPTH[i]! };
}

/** The view fields of this module (all empty for chapter 1 levels). */
export function worldView(w: World) {
  return {
    look: lookOf(w.level),
    current: currentView(w),
    rocks: rockViews(w),
    dark: darkView(w),
    hazards: hazardViews(w),
    lanes: laneViews(w),
    markers: markerViews(w, 900_000),
  };
}
