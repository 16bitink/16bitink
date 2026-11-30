import { ALL_UNLOCKED, CATALOGUE, slotAllows, tierSpec, validate, type CellDesign, type PartKind, type PlacedPart, type Tier } from '../design';
import type { LevelDef } from '../level/types';
import { JAWS_SWALLOW, SNACK_RATIO } from './constants';
import { areasOf, worldOf } from './body';
import { createRng } from './rng';
import { sightOf } from './sight';
import type { CellView, SimInput, SimView, WeedView } from './types';
import { firstBlocking, weedEnd, weedDistance } from './weeds';
import { heatPush, heatRisk, lanePlan, litFilter, mossyPlan, nearHeat, roundRock, solidsOf, zoePlan } from './botPlans';
import { daffPlan, escortPlan, herdPlan, hydraPlan, inShaft, isFriendView, litShafts, nearestShaft } from './botPond';

/**
 * Autopilots for the lab and tests. 'beginner' plays like a first-time
 * player: slow to react, a bit sloppy, flees late. 'novice' reacts faster,
 * keeps more distance and uses its buttons. Both seek food by diet, take
 * rings, swallow snacks, divide when lit (keeping the design unless the
 * goal asks for a part) and, against Whirly, wait for it to tire and go
 * for the foot.
 */

export type BotSkill = 'beginner' | 'novice';
export type BotLevel = Pick<LevelDef, 'goal' | 'expects'>;

export interface Bot {
  input(view: SimView): SimInput;
  /** The design to wear after a divide. */
  redesign(design: CellDesign): CellDesign;
}

const SKILL = {
  beginner: { every: 18, noise: 0.35, flee: 2.2, alert: 0.8, buttons: false },
  novice: { every: 8, noise: 0.12, flee: 3, alert: 1, buttons: true },
} as const;

interface Vec { x: number; y: number }
const len = (v: Vec): number => Math.hypot(v.x, v.y);
const norm = (v: Vec): Vec => {
  const l = len(v) || 1;
  return { x: v.x / l, y: v.y / l };
};

function mouthsOf(design: CellDesign): Set<PartKind> {
  return new Set(design.parts.filter((p) => CATALOGUE[p.kind].diet).map((p) => p.kind));
}

/** How much a cell can hurt the player (0 = harmless). */
function danger(c: CellView, p: CellView): number {
  if (c.focus !== 'in') return 0;
  if (c.act === 'sick' || isFriendView(c)) return 0; // poisoned cells cannot bite; sisters and escorts are friends
  if (c.species === 'heliozoa') return c.act === 'open' ? 1 : 0;
  if (c.species === 'frost') return p.r <= c.r * 1.12 ? (c.act === 'lunge' ? 1.2 : 0.4) : 0; // still in the dark: bite it from the side
  if (c.species === 'copepod') return p.r <= c.r * 1.12 ? (c.act === 'aim' || c.act === 'jump' ? 1.2 : 0.5) : 0;
  if (c.act === 'circle' || c.act === 'dart') return p.r <= c.r * 1.12 ? 1 : 0;
  if (c.mood === 'stunned' && c.species !== 'puffball') return 0; // tumbling in a crest: it cannot bite (you can see it spin)
  if (c.species === 'nipper' || c.species === 'darter') return p.r <= c.r * 1.12 ? 1 : 0;
  if (c.species === 'stalker') return p.r <= c.r * 1.12 ? (c.act === 'recover' ? 0.3 : 1) : 0;
  if (c.species === 'sparker') return c.act === 'charging' ? 1.4 : 0.35;
  if (c.species === 'blob') return p.r <= c.r * 0.6 ? 1.2 : 0.3;
  if (c.species === 'puffball') return c.r / p.r >= SNACK_RATIO ? 0.9 : 0;
  return 0;
}

const HUNTERS = new Set(['nipper', 'darter', 'frost', 'copepod', 'stalker']);

function canSwallow(c: CellView, p: CellView, mouths: Set<PartKind>): boolean {
  if (c.focus === 'below' || isFriendView(c)) return false;
  if (!mouths.size) return false;
  const ratio = c.r / p.r;
  return c.focus === 'fading' || ratio < SNACK_RATIO || ((mouths.has('jaws') || mouths.has('sucker')) && ratio < JAWS_SWALLOW);
}

export function createBot(level: BotLevel, skill: BotSkill = 'beginner', seed = 1): Bot {
  const k = SKILL[skill];
  const rng = createRng(seed ^ 0x5bd1e995);
  let tick = 0;
  let held: SimInput = { steer: null, throttle: 0, dash: false, toxin: false, shock: false, divide: false };
  const wants = partsGoal(level.goal);
  const goals = level.goal.kind === 'all' ? level.goal.goals : [level.goal];
  const rideGoal = goals.find((g) => g.kind === 'ride');
  const ridesWanted = rideGoal && rideGoal.kind === 'ride' ? rideGoal.count : 0;
  const holdGoal = goals.find((g) => g.kind === 'hold');
  const holdWithin = holdGoal && holdGoal.kind === 'hold' ? (holdGoal.within ?? 3) : 0;
  const reachGoal = goals.some((g) => g.kind === 'reach');
  const drainGoal = goals.some((g) => g.kind === 'drain');
  const lightGoal = goals.some((g) => g.kind === 'light');
  const escortGoal = goals.some((g) => g.kind === 'escort');
  const herdGoal = goals.some((g) => g.kind === 'herd');
  const popGoal = goals.find((g) => g.kind === 'pop');
  const poisonG = goals.find((g) => g.kind === 'poison');
  const poisonGoal = !!poisonG;
  const poisonSpecies = poisonG && poisonG.kind === 'poison' ? (poisonG.species ?? '') : '';
  const popWanted = popGoal && popGoal.kind === 'pop' ? popGoal.species : '';
  const needs = new Set<PartKind>(wants.map((w) => w.kind));
  const tiers: Partial<Record<PartKind, Tier>> = Object.fromEntries(wants.map((w) => [w.kind, w.tier ?? 1]));
  const explored = new Map<string, number>(); // grid cell → time last on screen
  let exploredStep = -1;
  let memory: { x: number; y: number; until: number } | null = null; // a player remembers what it was swimming for
  const ends = new Map<number, 0 | 1>(); // weed id → the end chosen to swim round (sticky, no dithering)
  const rainMem: RainMemory = { wave: -1, until: -1, at: { x: 0, y: 0 } };
  let hop: { x: number; y: number; until: number } | null = null; // the next lit shaft it set off for

  const plan = (v: SimView): SimInput => {
    const p = v.player;
    if (v.sizeStep !== exploredStep) {
      explored.clear();
      exploredStep = v.sizeStep;
    }
    const mouths = mouthsOf(p.design);
    const eatsPlant = mouths.has('filter') || mouths.has('sucker');
    const eatsMeat = mouths.has('jaws') || mouths.has('sucker');
    // 1) a target: rings first, then the best food or snack by distance
    let target: Vec | null = null;
    let bestScore = Infinity;
    // a player only knows what is on the desktop screen, plus the edge arrow (loose rings, a carried ring once edible) and the feelers' pointer
    const sight = sightOf(v.viewRadius);
    const lit = litFilter(v); // in the dark, only what is lit
    const onScreen = (x: number, y: number): boolean => Math.abs(x - p.x) <= sight.halfW && Math.abs(y - p.y) <= sight.halfH && lit(x, y);
    const cells = v.cells.filter((c) => onScreen(c.x, c.y) || (c.ring && c.edible));
    // a hunter after a sister (it swims at her, she is nearer) is busy: a person bites it from behind
    const friends = cells.filter((c) => c.ally && c.focus === 'in');
    const busy = new Set<number>();
    if (friends.length) {
      for (const c of cells) {
        if (c.focus !== 'in' || c.act === 'sick' || isFriendView(c) || !HUNTERS.has(c.species)) continue;
        const dp = Math.hypot(c.x - p.x, c.y - p.y);
        const after = friends.some((f) => {
          const df = Math.hypot(c.x - f.x, c.y - f.y);
          const off = Math.atan2(f.y - c.y, f.x - c.x) - c.angle;
          return df < dp * 0.8 && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.8;
        });
        if (after) busy.add(c.id);
      }
    }
    // Toxin: a person drops the cloud where a hunter is (behind you, at the vent), not just anywhere near one
    const tox = p.design.parts.find((q) => q.kind === 'toxin');
    const toxReady = !!tox && v.cooldowns.toxin === 0;
    const cloudR = tox ? (tierSpec('toxin', tox.tier).effects.power ?? 1.5) * p.r : 0;
    const ventArea = tox ? areasOf(p.design).find((a) => a.part.kind === 'toxin' && a.role === 'vent') : undefined;
    const vent = ventArea && ventArea.shape.kind === 'circle' ? worldOf(p, ventArea.shape) : { x: p.x, y: p.y };
    const toxinAim = toxReady && cells.some((c) => c.focus === 'in' && c.act !== 'sick' && !isFriendView(c) && HUNTERS.has(c.species)
      && onScreen(c.x, c.y) && Math.hypot(c.x - vent.x, c.y - vent.y) < cloudR + c.r * 0.5);
    // a poison goal with the gland ready: a still lurker is the target (swim past it, the cloud lands on it)
    const stalk = poisonGoal && toxReady;
    const dangerOf = (c: CellView): number => (stalk && c.act === 'lurk' ? 0 : busy.has(c.id) ? Math.min(0.3, danger(c, p)) : danger(c, p));
    const threats = cells.filter((c) => dangerOf(c) > 0 && onScreen(c.x, c.y));
    const weeds = solidsOf(v);
    const offer = (x: number, y: number, weight: number): void => {
      const dist = Math.hypot(x - p.x, y - p.y);
      // food right next to something that hurts is not worth it (the heat too)
      const risky = threats.some((c) => Math.hypot(c.x - x, c.y - y) < (c.reach ? c.reach + p.r : (c.r + p.r) * 1.4)) || heatRisk(v, x, y, p.r * 0.3) > 1;
      if (heatRisk(v, x, y, p.r * 0.3) > 0) weight *= 3;
      // food behind a weed is a longer swim
      const walled = weeds.length > 0 && firstBlocking(weeds, p, { x, y }, p.r * 0.8) !== null;
      const s = dist * weight * (risky ? 5 : 1) * (walled ? 2.2 : 1);
      if (s < bestScore) {
        bestScore = s;
        target = { x, y };
      }
    };
    for (const r of v.rings) offer(r.x, r.y, 0.3);
    for (const f of v.food) {
      if (f.focus !== 'in' || !onScreen(f.x, f.y)) continue;
      const hold = holdWithin > 0 && nearHeat(v, f.x, f.y, holdWithin * p.r) ? 0.5 : 1; // a hold goal: feed by the vents
      if (f.kind === 'pollen') offer(f.x, f.y, 0.35); // the rain's golden treat: worth a detour
      else if (f.kind === 'diatom') offer(f.x, f.y, mouths.has('jaws') ? 0.6 : 1.4); // 3 meals; slow without jaws
      else if ((f.kind === 'plant' && eatsPlant) || (f.kind === 'protein' && eatsMeat) || f.kind === 'speck' || f.kind === 'mat') offer(f.x, f.y, hold * (lightGoal && v.cold?.warm && !inShaft(v, f) ? 4 : 1));
      else if (f.kind === 'snow' && eatsPlant) offer(f.x, f.y, 0.8);
    }
    // markers: the next one is always signposted
    const next = reachGoal ? (v.markers ?? []).find((m) => m.state === 'next') : undefined;
    if (next) offer(next.x, next.y, 0.15);
    for (const c of cells) {
      if (canSwallow(c, p, mouths)) offer(c.x, c.y, c.ring ? 0.25 : 0.8);
      else if (eatsMeat && c.focus === 'in' && dangerOf(c) < 0.5 && c.r < p.r * 1.6 && !isFriendView(c) && c.species !== 'heliozoa' && !(herdGoal && c.species === 'volvox')) {
        const drains = drainGoal && mouths.has('sucker') ? 0.5 : 1;
        offer(c.x, c.y, (c.ring ? 0.3 : c.mood === 'stunned' ? 0.7 : busy.has(c.id) ? (popWanted === c.species ? 0.5 : 0.9) : 1.3) * drains);
      }
    }
    if (stalk) {
      for (const c of cells) {
        if (c.act !== 'lurk' || c.focus !== 'in' || !onScreen(c.x, c.y) || (poisonSpecies && c.species !== poisonSpecies)) continue;
        // pass it on the side you are on, close enough for the vent's cloud to cover it
        const d = Math.hypot(c.x - p.x, c.y - p.y) || 1;
        const nx = -(c.y - p.y) / d;
        const ny = (c.x - p.x) / d;
        const side = Math.sign(nx * Math.cos(p.angle) + ny * Math.sin(p.angle)) || 1;
        const off = (p.r + c.r) * 0.6 * side;
        offer(c.x + nx * off, c.y + ny * off, 0.3);
      }
    }
    // 2) threats push away
    const push: Vec = { x: 0, y: 0 };
    for (const c of cells) {
      const dz = dangerOf(c) * k.alert * (c.mood === 'chase' ? 2.5 : 1); // a hunter on your tail is the first thing you notice
      if (dz <= 0) continue;
      const d = Math.hypot(c.x - p.x, c.y - p.y);
      const reach = c.reach ? c.reach + p.r * 1.8 : (p.r + c.r) * k.flee * (c.species === 'puffball' ? 0.9 : 1.4);
      if (d >= reach) continue;
      // drawn arms: a person keeps clear of their tips (the push grows as you near them, not the body)
      // (a ring inside the arms is worth one catch: the arms rest after it)
      const forRing = c.reach && target && v.rings.some((r) => Math.hypot(r.x - c.x, r.y - c.y) < c.reach! + p.r && Math.hypot(r.x - target!.x, r.y - target!.y) < 1);
      const wgt = c.reach ? dz * Math.min(1, (reach - d) / (p.r * 1.8)) * (forRing ? 0.5 : 2.2) : dz * (1 - d / reach) ** 1.5 * 3;
      push.x += ((p.x - c.x) / (d || 1)) * wgt;
      push.y += ((p.y - c.y) / (d || 1)) * wgt;
    }
    // 2a) Stalkers' charges: off the track sideways; the heat: out of it
    for (const c of cells) {
      if (c.act !== 'charge' && c.act !== 'aim' && c.act !== 'jump') continue;
      const ux = Math.cos(c.angle);
      const uy = Math.sin(c.angle);
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const ahead = dx * ux + dy * uy;
      const side = dx * -uy + dy * ux;
      if (ahead > 0 && ahead < c.r * 12 && Math.abs(side) < c.r + p.r * 1.5 && dangerOf(c) > 0) {
        const sgn = side >= 0 ? 1 : -1;
        push.x += -uy * sgn * 2.2 * k.alert;
        push.y += ux * sgn * 2.2 * k.alert;
      }
    }
    heatPush(v, p, push);
    // 2b) rain: brace against a coming crest when it would throw you into a hunter; after it, look back for the pollen it dropped
    rainPlan(v, p, threats, push, sight, rainMem);
    // 2c) the cold: make for the light (warm water, snow algae); a light goal stays in it
    const shafts = litShafts(v);
    if (shafts.length && (v.cold || lightGoal)) {
      const s = nearestShaft(v, p)!;
      const inside = inShaft(v, p, p.r);
      if (hop && v.t < hop.until && !lightGoal) {
        // on the way to the next light: keep going (no dithering at the edge of the last one)
        if (Math.hypot(hop.x - p.x, hop.y - p.y) < p.r * 2) hop = null;
        else offer(hop.x, hop.y, 0.7);
      } else if (!inside) offer(s.x, s.y, lightGoal ? 0.25 : 0.7);
      else if (lightGoal && Math.hypot(s.x - p.x, s.y - p.y) > s.r * 0.6 && !target) target = { x: s.x, y: s.y };
      else if (!target && !lightGoal) {
        // nothing to eat in this light: on to the next shaft (light to light)
        let next: (typeof shafts)[number] | null = null;
        for (const o of shafts) if (o !== s && (!next || Math.hypot(o.x - p.x, o.y - p.y) < Math.hypot(next.x - p.x, next.y - p.y))) next = o;
        if (next) {
          target = { x: next.x, y: next.y };
          hop = { x: next.x, y: next.y, until: v.t + HOP_SECONDS };
        }
      }
    }
    // 3) Whirly
    const b = v.boss;
    let bossShock = false;
    let bossToxin = false;
    // (the Hydra is rooted: once seen, you know where it is; the rest only while on screen)
    if (b && b.focus === 'in' && (onScreen(b.x, b.y) || b.kind === 'hydra') && b.pose !== 'defeated' && b.pose !== 'tun') {
      if (b.kind === 'zoe') target = zoePlan(v, p, push) ?? target;
      else if (b.kind === 'mossy') {
        const reach = shockReach(p.design) * p.r;
        const m = mossyPlan(v, p, push, reach);
        target = m.target ?? target;
        bossShock = m.shock;
      } else if (b.kind === 'hydra') {
        const tox = p.design.parts.find((q) => q.kind === 'toxin');
        const h = hydraPlan(v, p, push, tox ? (tierSpec('toxin', tox.tier).effects.power ?? 1.5) * p.r : 0, !!tox && v.cooldowns.toxin === 0);
        target = h.target ?? target;
        bossToxin = h.toxin;
      } else if (b.kind === 'daff') target = daffPlan(v, p, push) ?? target;
      else target = bossPlan(v, p, push, k.flee) ?? target;
    }
    // 3a) lead a lost Euglena to the light; herd Volvox
    let escortThrottle = 1;
    if (escortGoal) {
      const e = escortPlan(v, p);
      if (e && v.cells.some((c) => c.species === 'euglena' && c.act === 'follow')) {
        target = e.target;
        escortThrottle = e.throttle;
      } else if (e) offer(e.target.x, e.target.y, 0.08); // the lost one first: food can wait
    }
    if (herdGoal) target = herdPlan(v, p, cells) ?? target;
    // 3b) bubble columns for a ride goal: in one, ride it to its end; else make for the nearest start
    if (ridesWanted > (v.rides ?? 0)) {
      const lane = lanePlan(v, p);
      if (lane?.inside) target = lane.target;
      else if (lane) offer(lane.target.x, lane.target.y, 0.3);
    }
    // 4) stay off the edge
    const dc = Math.hypot(p.x, p.y);
    if (dc > v.drop.r - p.r * 3) {
      push.x -= (p.x / dc) * 1.5;
      push.y -= (p.y / dc) * 1.5;
    }
    let t = target as Vec | null;
    if (!t && rainMem.until > v.t) t = rainMem.at;
    if (t) memory = { x: t.x, y: t.y, until: v.t + MEMORY_SECONDS };
    else if (memory && v.t < memory.until && Math.hypot(memory.x - p.x, memory.y - p.y) > p.r * 2) t = memory;
    else memory = null;
    // nothing useful on screen: follow the feelers' pointer, else head for the nearest part of the drop not yet seen
    const dark = v.dark && v.dark.level >= 0.5 ? { halfW: Math.min(sight.halfW, v.dark.light), halfH: Math.min(sight.halfH, v.dark.light) } : sight; // in the dark you only see your pool of light
    const goalPt = t ?? v.pointerTo ?? explore(v, p, dark, explored);
    const via = weeds.length ? roundWeeds(weeds, p, goalPt, ends, push, v.drop.r) : goalPt;
    const seek = norm({ x: via.x - p.x, y: via.y - p.y });
    const dir = norm({ x: seek.x + push.x, y: seek.y + push.y });
    const a = Math.atan2(dir.y, dir.x) + (rng() - 0.5) * 2 * k.noise;
    const fleeing = len(push) > 1;
    // close food at a wide angle: ease off so the turn lands on it (a player's pointer does the same)
    const td = t ? Math.hypot(t.x - p.x, t.y - p.y) : Infinity;
    const off = Math.abs(Math.atan2(Math.sin(a - p.angle), Math.cos(a - p.angle)));
    const throttle = Math.min(escortThrottle, !fleeing && td < p.r * 3 && off > 0.7 ? 0.35 : 1);
    // anyone presses Dash when a hunter is on their tail, and Shock at a cell about to hurt them (or at Mossy mid-slurp)
    const close = threats.some((c) => (c.mood === 'chase' || c.act === 'charge' || c.act === 'jump') && Math.hypot(c.x - p.x, c.y - p.y) < (c.r + p.r) * 2.5);
    const hasToxin = v.cooldowns.toxin === 0 && p.design.parts.some((q) => q.kind === 'toxin');
    const zapReach = shockReach(p.design) * p.r;
    const zapTarget = threats.some((c) => Math.hypot(c.x - p.x, c.y - p.y) - c.r < zapReach * 0.85 && (c.mood === 'chase' || c.act === 'charging' || c.act === 'charge'));
    return {
      steer: { x: Math.cos(a), y: Math.sin(a) },
      throttle,
      dash: v.cooldowns.dash === 0 && ((k.buttons && fleeing) || close),
      toxin: hasToxin && ((k.buttons && fleeing) || toxinAim || bossToxin || (close && !poisonGoal)),
      shock: v.cooldowns.shock === 0 && ((k.buttons && fleeing) || zapTarget || bossShock),
      divide: v.divideMeter >= 1,
    };
  };

  return {
    input(view: SimView): SimInput {
      if (tick++ % k.every === 0) held = plan(view);
      else if (held.dash || held.toxin || held.shock || held.divide) held = { ...held, dash: false, toxin: false, shock: false, divide: false };
      return held;
    },
    redesign(design: CellDesign): CellDesign {
      return botDesign(design, [...needs], tiers);
    },
  };
}

const MEMORY_SECONDS = 15;
const HOP_SECONDS = 10;

/** Shock zap radius in the player's radii (0 = no shock organelle). */
function shockReach(design: CellDesign): number {
  const part = design.parts.find((q) => q.kind === 'shock');
  return part ? (tierSpec('shock', part.tier).effects.power ?? 0) : 0;
}

interface RainMemory { wave: number; until: number; at: Vec }

/**
 * What a player does with rain, from the screen and the telegraph arrow only:
 * while a crest is coming (the warning, or the crest on screen ahead), a hunter
 * downstream means swim into the crest and hold; once it has passed, the
 * pollen it dropped on the impact side is worth a look back (3 s).
 */
function rainPlan(v: SimView, p: CellView, threats: readonly CellView[], push: Vec, sight: { halfW: number; halfH: number }, mem: RainMemory): void {
  const rain = v.rain;
  if (!rain) return;
  const u = { x: -rain.from.x, y: -rain.from.y }; // the crest's travel
  // the crest is visible once it is on screen: how far ahead of (<0) or past (>0) you it is
  const past = rain.phase === 'crest' ? rain.r - Math.hypot(p.x - rain.cx, p.y - rain.cy) : -Infinity;
  const onScreen = past > -Math.max(sight.halfW, sight.halfH);
  const coming = rain.phase === 'warn' || (onScreen && past < rain.band);
  if (coming) {
    const downstream = threats.some((c) => {
      const dx = c.x - p.x;
      const dy = c.y - p.y;
      return dx * u.x + dy * u.y > 0 && Math.hypot(dx, dy) < (p.r + c.r) * 6;
    });
    if (downstream) {
      push.x -= u.x * 1.6;
      push.y -= u.y * 1.6;
    }
  } else if (rain.phase === 'crest' && past > rain.band && mem.wave !== rain.id) {
    mem.wave = rain.id;
    mem.until = v.t + 3;
    mem.at = { x: p.x + rain.from.x * sight.halfW * 0.45, y: p.y + rain.from.y * sight.halfH * 0.45 };
  }
}
const EXPLORE_CELL = 40;
const EXPLORE_FORGET = 45; // seconds before a seen patch counts as new again (food regrows)

/** Marks the screen as seen and returns the centre of the nearest patch of the drop not seen lately (a person sweeps the drop, not the whole of it at once). */
function explore(v: SimView, p: CellView, sight: { halfW: number; halfH: number }, seen: Map<string, number>): Vec {
  const key = (i: number, j: number): string => `${i},${j}`;
  const i0 = Math.floor((p.x - sight.halfW) / EXPLORE_CELL);
  const i1 = Math.floor((p.x + sight.halfW) / EXPLORE_CELL);
  const j0 = Math.floor((p.y - sight.halfH) / EXPLORE_CELL);
  const j1 = Math.floor((p.y + sight.halfH) / EXPLORE_CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) seen.set(key(i, j), v.t);
  const R = Math.ceil(v.drop.r / EXPLORE_CELL);
  let best: Vec = { x: 0, y: 0 };
  let bestScore = Infinity;
  for (let i = -R; i <= R; i++) {
    for (let j = -R; j <= R; j++) {
      const x = (i + 0.5) * EXPLORE_CELL;
      const y = (j + 0.5) * EXPLORE_CELL;
      if (Math.hypot(x, y) > v.drop.r - p.r * 2) continue;
      const last = seen.get(key(i, j));
      if (last !== undefined && v.t - last < EXPLORE_FORGET) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestScore) {
        bestScore = d;
        best = { x, y };
      }
    }
  }
  return best;
}

/** Against Whirly: keep off the crown, go for the foot when it tires. Returns a target (or null) and adds to push. */
function bossPlan(v: SimView, p: CellView, push: Vec, flee: number): Vec | null {
  const b = v.boss!;
  const crown = b.crown ?? { x: b.x + Math.cos(b.angle) * b.r, y: b.y + Math.sin(b.angle) * b.r };
  const foot = b.foot ?? { x: b.x - Math.cos(b.angle) * b.r, y: b.y - Math.sin(b.angle) * b.r, r: b.r * 0.4 };
  const fromBoss = { x: p.x - b.x, y: p.y - b.y };
  const d = len(fromBoss);
  if (b.pose === 'tired') {
    // swing round the body to the foot
    const tx = foot.x - Math.cos(b.angle) * (foot.r + p.r * 0.6);
    const ty = foot.y - Math.sin(b.angle) * (foot.r + p.r * 0.6);
    if (d < b.r * 1.6) {
      const n = norm(fromBoss);
      const side = n.x * (ty - b.y) - n.y * (tx - b.x) > 0 ? 1 : -1;
      push.x += -n.y * side * 1.2 + n.x * 0.6;
      push.y += n.x * side * 1.2 + n.y * 0.6;
    }
    return { x: tx, y: ty };
  }
  // idle: wait beside Whirly, outside its reach; pulling: get out of the cone and round to the back
  const reach = b.pull?.r ?? b.r * 2.6;
  const fx = Math.cos(b.angle);
  const fy = Math.sin(b.angle);
  const side = fx * fromBoss.y - fy * fromBoss.x >= 0 ? 1 : -1;
  const perp = { x: -fy * side, y: fx * side };
  const dc = Math.hypot(p.x - crown.x, p.y - crown.y);
  const ahead = ((p.x - crown.x) * fx + (p.y - crown.y) * fy) / (dc || 1);
  if (b.pose === 'pulling' && dc < reach * 1.1 && ahead > 0.3) {
    // in the cone: swim sideways, out of it
    push.x += perp.x * 2.5;
    push.y += perp.y * 2.5;
  }
  if (d < b.r * 1.5) {
    const n = norm(fromBoss);
    push.x += n.x * 0.8;
    push.y += n.y * 0.8;
  }
  if (b.pose === 'pulling') return { x: b.x - fx * b.r * 1.4 + perp.x * b.r * 1.2, y: b.y - fy * b.r * 1.4 + perp.y * b.r * 1.2 };
  const wait = b.r + reach * 0.75 * (flee > 2 ? 1.15 : 1);
  return { x: b.x + perp.x * wait - fx * b.r * 0.3, y: b.y + perp.y * wait - fy * b.r * 0.3 };
}

/** Steering round weeds: aim past the nearer end of a weed in the way, and lean off any weed brushing the cell. */
function roundWeeds(weeds: readonly WeedView[], p: CellView, goal: Vec, ends: Map<number, 0 | 1>, push: Vec, dropR: number): Vec {
  for (const wd of weeds) {
    const gap = weedDistance(wd, p) - wd.r - p.r;
    if (gap < p.r * 0.8) {
      // the weed's nearest point: lean away from it a little (half the strength of a threat, never counts as fleeing)
      const e = 0.5;
      const a = { x: p.x + e, y: p.y };
      const b = { x: p.x, y: p.y + e };
      const gx = weedDistance(wd, a) - weedDistance(wd, p);
      const gy = weedDistance(wd, b) - weedDistance(wd, p);
      const k = 0.35 * (1 - Math.max(0, gap) / (p.r * 0.8));
      push.x += (gx / e) * k;
      push.y += (gy / e) * k;
    }
  }
  const wd = firstBlocking(weeds, p, goal, p.r * 0.8);
  for (const id of [...ends.keys()]) if (id !== wd?.id) ends.delete(id); // a fresh choice next time a weed is in the way
  if (!wd) return goal;
  if (wd.kind === 'sand' || wd.kind === 'ice') return roundRock(wd, p, goal, p.r * 1.4);
  const pad = p.r * 1.6;
  let end = ends.get(wd.id);
  if (end === undefined) {
    const cost = (k: 0 | 1): number => {
      const e = weedEnd(wd, k, pad);
      const shut = Math.hypot(e.x, e.y) > dropR - p.r; // that end meets the edge of the drop: no way round there
      return Math.hypot(e.x - p.x, e.y - p.y) + Math.hypot(goal.x - e.x, goal.y - e.y) + (shut ? dropR * 4 : 0);
    };
    end = cost(0) <= cost(1) ? 0 : 1;
    ends.set(wd.id, end);
  }
  const e = weedEnd(wd, end, pad);
  // at the end of the strand: round it, so swim on past it towards the goal instead of circling the tip
  if (Math.hypot(e.x - p.x, e.y - p.y) < p.r * 1.5) {
    const d = norm({ x: goal.x - e.x, y: goal.y - e.y });
    return { x: e.x + d.x * pad * 2, y: e.y + d.y * pad * 2 };
  }
  return e;
}

/** Parts a goal asks the player to wear. */
function partsGoal(g: LevelDef['goal']): { kind: PartKind; tier?: Tier }[] {
  if (g.kind === 'hasPart') return [{ kind: g.part, ...(g.tier ? { tier: g.tier } : {}) }];
  if (g.kind === 'all') return g.goals.flatMap(partsGoal);
  return [];
}

const ok = (d: CellDesign): boolean => validate(d, ALL_UNLOCKED).ok;

/** Tries every slot angle (0.05 rad grid) for a copy of `kind` at `tier`. */
function place(design: CellDesign, kind: PartKind, tier: Tier = 1): CellDesign | null {
  const order: number[] = [];
  for (let i = 0; i <= 63; i++) order.push(i * 0.05, -i * 0.05);
  const slot = CATALOGUE[kind].slot;
  const base = slot === 'back' ? Math.PI : slot === 'front' ? 0 : Math.PI / 2;
  for (const off of order) {
    const angle = base + off;
    if (!slotAllows(slot, angle)) continue;
    const next = { ...design, parts: [...design.parts, { kind, tier, angle } as PlacedPart] };
    if (ok(next)) return next;
  }
  return null;
}

/** Spread side parts away from the front so a second mouth fits (Speck's cilia to ±1.3 and ±2.45, its filter to -0.38). */
function spread(design: CellDesign): CellDesign {
  const parts = design.parts.map((p): PlacedPart => {
    if (p.kind === 'cilia' && p.mirror && Math.abs(p.angle) < 1.2) return { ...p, angle: 1.3 };
    if (p.kind === 'cilia' && p.mirror && Math.abs(p.angle) >= 1.2) return { ...p, angle: 2.45 };
    if (CATALOGUE[p.kind].diet && Math.abs(p.angle) < 0.2) return { ...p, angle: -(tierSpec(p.kind, p.tier).span + 0.06) };
    return p;
  });
  return { ...design, parts };
}

/** The design with tier-1 copies of the missing kinds added where they fit (the bot's editor). */
export function botDesign(design: CellDesign, add: readonly PartKind[], tiers: Partial<Record<PartKind, Tier>> = {}): CellDesign {
  return add.reduce<CellDesign>((d, kind) => {
    const want = tiers[kind] ?? 1;
    const own = d.parts.find((p) => p.kind === kind);
    if (own) {
      if (own.tier >= want) return d;
      const up = { ...d, parts: d.parts.map((p) => (p === own ? { ...p, tier: want } : p)) };
      return ok(up) ? up : d;
    }
    // a sucker eats plants too: it takes the filter mouth's place, as a player would (at body size II+ there is room for
    // both, and three mouths at the nose leave the sucker to fight the jaws for every cell)
    const filter = kind === 'sucker' ? d.parts.find((p) => p.kind === 'filter' && !add.includes('filter')) : undefined;
    if (filter) {
      const swapped = { ...d, parts: d.parts.map((p) => (p === filter ? { ...p, kind, tier: want } : p)) };
      if (ok(swapped)) return swapped;
    }
    return place(d, kind, want) ?? place(spread(d), kind, want) ?? makeRoom(d, kind, want, add) ?? d;
  }, design);
}

/**
 * No room for a part a goal needs: take one part off, as a player would (a sucker replaces the filter mouth,
 * since it eats plants too; then another part of the same slot; then cilia), never one the goal asks for.
 */
function makeRoom(design: CellDesign, kind: PartKind, tier: Tier, keep: readonly PartKind[]): CellDesign | null {
  const slot = CATALOGUE[kind].slot;
  const rank = (q: PlacedPart): number => {
    if (keep.includes(q.kind)) return Infinity;
    if (kind === 'sucker' && q.kind === 'filter') return 0;
    if (CATALOGUE[q.kind].slot === slot && CATALOGUE[q.kind].diet && CATALOGUE[kind].diet) return 1;
    if (CATALOGUE[q.kind].slot === slot) return 2;
    if (q.kind === 'cilia') return 3;
    return 4;
  };
  const order = design.parts.map((q, i) => ({ q, i })).filter(({ q }) => rank(q) < Infinity).sort((a, b) => rank(a.q) - rank(b.q));
  for (const { i } of order) {
    const less = { ...design, parts: design.parts.filter((_, j) => j !== i) };
    const next = place(less, kind, tier) ?? place(spread(less), kind, tier);
    if (next) return next;
  }
  return null;
}
