import { BODY_SIZE_KEY, EYE_LOOKS, INKS, PART_KINDS, PATTERNS, SPECIES_IDS, TIERS, TRIMS } from '../design';
import { BEHAVIOURS, type GoalDef, type LevelDef } from './types';

/**
 * Checks an untrusted level (paid chapters arrive from the server) before
 * the sim sees it. Lists every problem; returns the level unchanged when it
 * is clean (the sim never mutates a LevelDef).
 */

export type LevelResult = { readonly ok: true; readonly level: LevelDef } | { readonly ok: false; readonly errors: readonly string[] };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, min: number, max: number): boolean => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const int = (v: unknown, min: number, max: number): boolean => num(v, min, max) && Number.isInteger(v);
const str = (v: unknown, max = 200): boolean => typeof v === 'string' && v.length > 0 && v.length <= max;
const one = (list: readonly string[], v: unknown): boolean => typeof v === 'string' && list.includes(v);
const NPCS = SPECIES_IDS.filter((s) => s !== 'speck' && s !== 'sister');
const GOALS = ['eat', 'grow', 'ring', 'pop', 'divide', 'hasPart', 'survive', 'boss', 'crack', 'reach', 'ride', 'hold', 'drain', 'light', 'escort', 'poison', 'colony', 'protect', 'herd', 'all'];
const pt = (v: unknown, lim = 5000): boolean => isObj(v) && num(v.x, -lim, lim) && num(v.y, -lim, lim);

function goal(g: unknown, at: string, e: string[], steps: number, depth = 0): void {
  if (!isObj(g) || !one(GOALS, g.kind)) return void e.push(`${at}: unknown goal`);
  if (g.text !== undefined && !str(g.text, 120)) e.push(`${at}.text: bad`);
  switch (g.kind) {
    case 'eat': if (!int(g.count, 1, 500) || !one(['plant', 'pollen', 'diatom', 'mat', 'snow', 'any'], g.food)) e.push(`${at}: eat needs count and food plant|pollen|diatom|mat|snow|any`); break;
    case 'light': if (!num(g.seconds, 3, 600)) e.push(`${at}: light seconds 3..600`); break;
    case 'escort': if (g.count !== undefined && !int(g.count, 1, 4)) e.push(`${at}: escort count 1..4`); break;
    case 'poison':
      if (!int(g.count, 1, 50)) e.push(`${at}: poison count 1..50`);
      if (g.species !== undefined && !one(NPCS, g.species)) e.push(`${at}.species: unknown`);
      break;
    case 'colony': if (!int(g.count, 1, 3)) e.push(`${at}: colony count 1..3`); break;
    case 'protect':
      if (!num(g.seconds, 5, 900)) e.push(`${at}: protect seconds 5..900`);
      if (g.count !== undefined && !int(g.count, 1, 3)) e.push(`${at}.count: 1..3`);
      break;
    case 'herd': if (!int(g.count, 1, 20)) e.push(`${at}: herd count 1..20`); break;
    case 'crack': case 'ride': case 'drain': if (!int(g.count, 1, 100)) e.push(`${at}: ${g.kind} count 1..100`); break;
    case 'reach': if (g.count !== undefined && !int(g.count, 1, 8)) e.push(`${at}: reach count 1..8`); break;
    case 'hold':
      if (!num(g.seconds, 3, 600)) e.push(`${at}: hold seconds 3..600`);
      if (g.within !== undefined && !num(g.within, 0.5, 10)) e.push(`${at}.within: 0.5..10`);
      break;
    case 'grow': if (!int(g.step, 1, steps - 1)) e.push(`${at}: grow step must be 1..${steps - 1}`); break;
    case 'ring': if (!one(PART_KINDS, g.part) && g.part !== BODY_SIZE_KEY) e.push(`${at}: unknown part`); break;
    case 'hasPart':
      if (!one(PART_KINDS, g.part)) e.push(`${at}: unknown part`);
      if (g.tier !== undefined && !TIERS.includes(g.tier as never)) e.push(`${at}.tier: 1-3`);
      break;
    case 'pop': if (!one(NPCS, g.species) || !int(g.count, 1, 100)) e.push(`${at}: pop needs species and count`); break;
    case 'divide': if (!int(g.count, 1, 10)) e.push(`${at}: divide count 1..10`); break;
    case 'survive':
      if (!num(g.seconds, 5, 900)) e.push(`${at}: survive seconds 5..900`);
      if (g.in !== undefined && g.in !== 'dark') e.push(`${at}.in: only 'dark'`);
      break;
    case 'all':
      if (depth > 0 || !Array.isArray(g.goals) || g.goals.length < 1 || g.goals.length > 4) e.push(`${at}: all needs 1-4 goals, not nested`);
      else g.goals.forEach((s, i) => goal(s, `${at}.goals[${i}]`, e, steps, depth + 1));
      break;
  }
}

function step(s: unknown, i: number, e: string[], steps: number, prevDrop: number): number {
  const at = `steps[${i}]`;
  if (!isObj(s)) return (e.push(`${at}: not an object`), prevDrop);
  if (!num(s.drop, 80, 5000) || (s.drop as number) < prevDrop) e.push(`${at}.drop: 80..5000 and never smaller than the step before`);
  if (!num(s.grow, 1, 200)) e.push(`${at}.grow: 1..200 meals`);
  if (!int(s.plants, 0, 300)) e.push(`${at}.plants: 0..300`);
  if (s.plantRespawn !== undefined && !num(s.plantRespawn, 0, 120)) e.push(`${at}.plantRespawn: 0..120`);
  if (s.nearHeat !== undefined && !num(s.nearHeat, 0, 1)) e.push(`${at}.nearHeat: 0..1`);
  if (s.diatoms !== undefined && !int(s.diatoms, 0, 80)) e.push(`${at}.diatoms: 0..80`);
  if (s.mats !== undefined && !int(s.mats, 0, 120)) e.push(`${at}.mats: 0..120`);
  if (s.snow !== undefined && !int(s.snow, 0, 120)) e.push(`${at}.snow: 0..120`);
  if (!Array.isArray(s.populations)) e.push(`${at}.populations: missing`);
  else s.populations.forEach((p, j) => {
    const pa = `${at}.populations[${j}]`;
    if (!isObj(p) || !one(NPCS, p.species) || !int(p.count, 0, 80)) return void e.push(`${pa}: species and count 0..80`);
    if (p.behaviour !== undefined && !one(BEHAVIOURS, p.behaviour)) e.push(`${pa}.behaviour: unknown`);
    if (p.tier !== undefined && !int(p.tier, 0, steps + 1)) e.push(`${pa}.tier: bad`);
    if (p.scale !== undefined && !num(p.scale, 0.5, 2)) e.push(`${pa}.scale: 0.5..2`);
    if (p.speed !== undefined && !num(p.speed, 0, 3)) e.push(`${pa}.speed: 0..3`);
    if (p.chase !== undefined && !num(p.chase, 0, 30)) e.push(`${pa}.chase: 0..30`);
    if (p.respawn !== undefined && !num(p.respawn, 0, 300)) e.push(`${pa}.respawn: 0..300`);
    if (p.flock !== undefined && typeof p.flock !== 'boolean') e.push(`${pa}.flock: boolean`);
  });
  if (s.rings !== undefined) {
    if (!Array.isArray(s.rings) || s.rings.length > 4) e.push(`${at}.rings: up to 4`);
    else s.rings.forEach((r, j) => {
      const ra = `${at}.rings[${j}]`;
      if (!isObj(r) || !one(PART_KINDS, r.part) || !TIERS.includes(r.tier as never)) return void e.push(`${ra}: part and tier 1-3`);
      const loose = isObj(r.at) && num(r.at.x, -5000, 5000) && num(r.at.y, -5000, 5000);
      if (!one(NPCS, r.carrier) && !loose) e.push(`${ra}: needs a carrier species or an at point`);
      if (r.carrierTier !== undefined && !int(r.carrierTier, 0, steps)) e.push(`${ra}.carrierTier: bad`);
      if (r.killer !== undefined && (!one(NPCS, r.killer) || !one(NPCS, r.carrier))) e.push(`${ra}.killer: an NPC species, and only on a carried ring`);
    });
  }
  return typeof s.drop === 'number' ? s.drop : prevDrop;
}

/** reward: up to 4 parts (kind, tier 1-3), 3 inks and 3 patterns, all known names. */
function reward(r: unknown, e: string[]): void {
  if (!isObj(r)) return void e.push('reward: not an object');
  const list = (v: unknown, max: number): v is unknown[] => Array.isArray(v) && v.length <= max;
  if (r.parts !== undefined) {
    if (!list(r.parts, 4)) e.push('reward.parts: up to 4');
    else r.parts.forEach((p, i) => {
      if (!isObj(p) || !one(PART_KINDS, p.kind) || !TIERS.includes(p.tier as never)) e.push(`reward.parts[${i}]: kind and tier 1-3`);
    });
  }
  if (r.inks !== undefined && (!list(r.inks, 3) || !r.inks.every((k) => one(INKS, k)))) e.push('reward.inks: up to 3 known inks');
  if (r.patterns !== undefined && (!list(r.patterns, 3) || !r.patterns.every((k) => one(PATTERNS, k)))) e.push('reward.patterns: up to 3 known patterns');
  if (r.eyes !== undefined && (!list(r.eyes, 2) || !r.eyes.every((k) => one(EYE_LOOKS, k)))) e.push('reward.eyes: up to 2 known eye looks');
  if (r.trims !== undefined && (!list(r.trims, 1) || !r.trims.every((k) => one(TRIMS, k) && k !== 'none'))) e.push('reward.trims: one known trim');
  if (r.colony !== undefined) {
    const c = r.colony;
    if (!isObj(c) || (c.size !== undefined && !int(c.size, 1, 3)) || (c.look !== undefined && typeof c.look !== 'boolean')
      || (c.parts !== undefined && !one(['tier1', 'full'], c.parts))) e.push('reward.colony: size 1..3, look boolean, parts tier1|full');
  }
}

/** Weeds: up to 24 polylines of 2..16 points, r 2..120, none over the start point (the drop centre). */
function weeds(list: unknown, e: string[], startStep: number): void {
  if (!Array.isArray(list) || list.length > 24) return void e.push('weeds: up to 24');
  const startR = 10 * 1.6 ** startStep; // the player's radius at the start (PLAYER_R0 × GROW_FACTOR^k)
  list.forEach((wd, i) => {
    const at = `weeds[${i}]`;
    if (isObj(wd) && wd.kind !== undefined && !one(['algae', 'crust'], wd.kind)) e.push(`${at}.kind: algae|crust`);
    const pts = isObj(wd) && Array.isArray(wd.points) ? wd.points : null;
    if (!isObj(wd) || !pts || pts.length < 2 || pts.length > 16 || !num(wd.r, 2, 120)
      || !pts.every((p) => isObj(p) && num(p.x, -5000, 5000) && num(p.y, -5000, 5000))) return void e.push(`${at}: 2..16 points and r 2..120`);
    const r = wd.r as number;
    const ps = pts as { x: number; y: number }[];
    for (let k = 0; k + 1 < ps.length; k++) {
      const a = ps[k]!;
      const b = ps[k + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy;
      const t = l2 > 0 ? Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / l2)) : 0;
      if (Math.hypot(a.x + dx * t, a.y + dy * t) < r + startR * 3) return void e.push(`${at}: keep the drop centre (the start) clear`);
    }
  });
}

/** Twists: rain, current (tide/steady), dark, drain. */
function twist(t: unknown, i: number, e: string[]): void {
  const at = `twists[${i}]`;
  if (!isObj(t)) return void e.push(`${at}: not an object`);
  switch (t.kind) {
    case 'rain':
      if (!num(t.every, 6, 60) || !num(t.strength, 0, 6) || (t.pollen !== undefined && !int(t.pollen, 0, 8))) e.push(`${at}: rain needs every 6..60, strength 0..6, pollen 0..8`);
      break;
    case 'current':
      if (!one(['tide', 'steady'], t.mode) || !num(t.angle, -7, 7) || !num(t.strength, 0, 4)) e.push(`${at}: current needs mode tide|steady, angle (rad), strength 0..4`);
      if (t.period !== undefined && !num(t.period, 10, 600)) e.push(`${at}.period: 10..600`);
      if (t.phase !== undefined && !num(t.phase, 0, 1)) e.push(`${at}.phase: 0..1`);
      if (t.brings !== undefined && !int(t.brings, 0, 40)) e.push(`${at}.brings: 0..40`);
      if (t.bringsKind !== undefined && !one(['diatom', 'plant'], t.bringsKind)) e.push(`${at}.bringsKind: diatom|plant`);
      break;
    case 'dark':
      if (!num(t.light, 1.5, 20)) e.push(`${at}: dark needs light 1.5..20 player radii`);
      if (t.from !== undefined && !num(t.from, 0, 900)) e.push(`${at}.from: 0..900`);
      if (t.until !== undefined && (!num(t.until, 0, 900) || (num(t.from, 0, 900) && (t.until as number) <= (t.from as number)))) e.push(`${at}.until: after from`);
      break;
    case 'cold': if (!num(t.slow, 0.3, 1)) e.push(`${at}: cold needs slow 0.3..1`); break;
    case 'drain': {
      const keys = Array.isArray(t.keys) ? t.keys : null;
      if (!keys || keys.length < 1 || keys.length > 12 || !keys.every((k, j) => isObj(k) && num(k.at, 0, 900) && num(k.scale, 0.3, 2)
        && (j === 0 || (k.at as number) > ((keys[j - 1] as { at: number }).at)))) e.push(`${at}: drain needs 1..12 keys {at rising, scale 0.3..2}`);
      break;
    }
    default: e.push(`${at}: unknown twist`);
  }
}

/** Rocks, hazards, lanes, markers: shapes in range, the start (drop centre) kept clear of solids and heat. */
function geometry(raw: Record<string, unknown>, e: string[], startR: number): void {
  const list = (k: string, max: number): unknown[] | null => {
    const v = raw[k];
    if (v === undefined) return null;
    if (!Array.isArray(v) || v.length > max) return (e.push(`${k}: up to ${max}`), null);
    return v;
  };
  list('rocks', 24)?.forEach((r, i) => {
    if (!isObj(r) || !pt(r) || !num(r.r, 3, 300) || (r.kind !== undefined && !one(['sand', 'ice'], r.kind))) return void e.push(`rocks[${i}]: x, y, r 3..300, kind sand|ice`);
    if (r.roll !== undefined && (!num(r.roll, 0, 3) || r.kind !== 'ice')) e.push(`rocks[${i}].roll: 0..3, ice bubbles only`);
    if (Math.hypot(r.x as number, r.y as number) < (r.r as number) + startR * 3) e.push(`rocks[${i}]: keep the drop centre (the start) clear`);
  });
  list('hazards', 12)?.forEach((h, i) => {
    const at = `hazards[${i}]`;
    if (!isObj(h) || !num(h.r, 4, 400) || !num(h.damage, 0, 3) || (h.kind !== undefined && !one(['vent', 'cold'], h.kind))) return void e.push(`${at}: r 4..400, damage 0..3 hearts/s`);
    const poly = Array.isArray(h.points);
    if (poly ? !((h.points as unknown[]).length >= 2 && (h.points as unknown[]).length <= 16 && (h.points as unknown[]).every((p) => pt(p))) : !pt(h)) e.push(`${at}: x, y or 2..16 points`);
    else if (!poly && Math.hypot(h.x as number, h.y as number) < (h.r as number) + startR * 3) e.push(`${at}: keep the drop centre (the start) out of the heat`);
    if (h.beat !== undefined) {
      const b = h.beat;
      if (!isObj(b) || !num(b.every, 4, 120) || (b.offset !== undefined && !num(b.offset, 0, 600)) || (b.warn !== undefined && !num(b.warn, 0.3, 5))
        || (b.burst !== undefined && !num(b.burst, 0.2, 5)) || (b.burstDamage !== undefined && !num(b.burstDamage, 0, 5))
        || (b.push !== undefined && !num(b.push, 0, 10)) || (b.reach !== undefined && !num(b.reach, 1, 5))) e.push(`${at}.beat: every 4..120 (+ offset, warn, burst, burstDamage, push, reach)`);
    }
  });
  list('lanes', 12)?.forEach((l, i) => {
    if (!isObj(l) || !pt(l.a) || !pt(l.b) || !num(l.r, 4, 300) || !num(l.speed, 0.5, 12)) return void e.push(`lanes[${i}]: a, b, r 4..300, speed 0.5..12 player radii/s`);
    const a = l.a as { x: number; y: number };
    const b = l.b as { x: number; y: number };
    if (Math.hypot(b.x - a.x, b.y - a.y) < (l.r as number) * 2) e.push(`lanes[${i}]: longer than its width`);
  });
  list('shafts', 8)?.forEach((s, i) => {
    if (!isObj(s) || !pt(s) || !num(s.r, 10, 600) || (s.to !== undefined && !pt(s.to)) || (s.period !== undefined && !num(s.period, 10, 900))
      || (s.phase !== undefined && !num(s.phase, 0, 1)) || (s.from !== undefined && !num(s.from, 0, 900)) || (s.until !== undefined && !num(s.until, 0, 900))) e.push(`shafts[${i}]: x, y, r 10..600 (+ to, period 10..900, phase, from, until)`);
  });
  list('ice', 12)?.forEach((c, i) => {
    const pts = isObj(c) && Array.isArray(c.points) ? (c.points as unknown[]) : null;
    if (!isObj(c) || !pts || pts.length < 2 || pts.length > 16 || !pts.every((p) => pt(p)) || !num(c.r, 2, 120) || !num(c.until, 1, 900)
      || (c.from !== undefined && !num(c.from, 0, 900)) || (num(c.from, 0, 900) && (c.until as number) <= (c.from as number))) return void e.push(`ice[${i}]: 2..16 points, r 2..120, until 1..900 (after from)`);
    const tip = pts[pts.length - 1] as { x: number; y: number };
    if (Math.hypot(tip.x, tip.y) < (c.r as number) + startR * 3) e.push(`ice[${i}]: keep the drop centre (the start) clear`);
  });
  list('escorts', 4)?.forEach((p, i) => {
    if (!pt(p)) e.push(`escorts[${i}]: x, y`);
  });
  if (raw.colony !== undefined) {
    const c = raw.colony;
    if (!isObj(c) || (c.size !== undefined && !int(c.size, 0, 3)) || (c.start !== undefined && !int(c.start, 0, 3)) || (c.look !== undefined && typeof c.look !== 'boolean')
      || (c.parts !== undefined && !one(['tier1', 'full'], c.parts))) e.push('colony: size 0..3, start 0..3, look boolean, parts tier1|full');
  }
  if (raw.ending !== undefined && raw.ending !== 'fry') e.push("ending: only 'fry'");
  list('markers', 8)?.forEach((m, i) => {
    if (!isObj(m) || !pt(m) || (m.r !== undefined && !num(m.r, 4, 300))) e.push(`markers[${i}]: x, y, r 4..300`);
  });
  if (raw.look !== undefined) {
    const l = raw.look;
    if (!isObj(l) || (l.water !== undefined && !one(['tile', 'tidepool', 'tidepool-night', 'hotspring', 'winterpond', 'oldlake'], l.water))
      || (l.depth !== undefined && !one(['puddle', 'tidepool', 'hotspring', 'winterpond', 'oldlake'], l.depth))) e.push('look: water/depth names (see types)');
  }
}

const BOSS_KINDS = ['whirly', 'zoe', 'mossy', 'hydra', 'daff'];

function boss(b: unknown, e: string[], steps: number): void {
  if (!isObj(b) || !one(BOSS_KINDS, b.kind) || !int(b.step, 0, steps - 1) || !num(b.scale, 1, 10) || !num(b.x, -5000, 5000) || !num(b.y, -5000, 5000) || !isObj(b.cycle)) return void e.push('boss: kind, step, scale, x, y, cycle');
  const c = b.cycle;
  if (b.kind === 'whirly') {
    if (!num(b.hp, 1, 100) || !isObj(b.pull) || !num(b.pull.reach, 1, 10) || !num(b.pull.strength, 0, 10)
      || !num(c.idle, 0.5, 30) || !num(c.pull, 0.5, 30) || !num(c.tired, 0.5, 30)) e.push('boss: bad whirly');
  } else if (b.kind === 'zoe') {
    if (!num(b.hp, 1, 100) || !num(b.speed, 0.5, 12) || !num(c.idle, 0.5, 30) || !num(c.dizzy, 0.5, 30) || (c.charge !== undefined && !num(c.charge, 0.5, 20))) e.push('boss: bad zoe (hp, speed, cycle idle/dizzy[/charge])');
  } else if (b.kind === 'hydra') {
    if (!num(b.hp, 1, 100) || !int(b.tentacles, 2, 10) || !num(b.reach, 1, 8) || (b.arc !== undefined && !num(b.arc, 0.1, 1.6)) || !num(b.curl, 1, 60)
      || !num(c.sweep, 0.5, 30) || !num(c.rest, 0, 30) || (c.open !== undefined && !num(c.open, 1, 30))) e.push('boss: bad hydra (hp, tentacles 2..10, reach, curl, cycle sweep/rest)');
  } else if (b.kind === 'daff') {
    if (!num(b.hp, 1, 100) || !isObj(b.pull) || !num(b.pull.reach, 1, 10) || !num(b.pull.strength, 0, 10) || (b.turn !== undefined && !num(b.turn, 0.1, 6))
      || !num(c.idle, 0.3, 30) || !num(c.sweep, 0.5, 30) || !num(c.jump, 0.3, 10) || (c.watch !== undefined && !num(c.watch, 0.5, 30))
      || (c.jumpEvery !== undefined && !int(c.jumpEvery, 1, 20))) e.push('boss: bad daff (hp, pull, cycle idle/sweep/jump[/watch/jumpEvery])');
  } else {
    const path = Array.isArray(b.path) ? b.path : null;
    if (!int(b.coughs, 1, 10) || !num(b.speed, 0, 6) || !path || path.length < 1 || path.length > 16 || !path.every((p) => pt(p))
      || !isObj(b.pull) || !num(b.pull.reach, 1, 10) || !num(b.pull.strength, 0, 10) || !num(c.walk, 1, 60) || !num(c.slurp, 0.5, 30)
      || (c.cough !== undefined && !num(c.cough, 0.3, 10)) || (c.stomp !== undefined && !num(c.stomp, 0.5, 30))) e.push('boss: bad mossy (coughs, speed, path, pull, cycle walk/slurp[/cough/stomp])');
  }
}

export function validateLevel(raw: unknown): LevelResult {
  const e: string[] = [];
  if (!isObj(raw)) return { ok: false, errors: ['level is not an object'] };
  if (!str(raw.id, 40)) e.push('id: bad');
  if (!int(raw.number, 1, 50)) e.push('number: 1..50');
  if (!int(raw.chapter, 1, 5)) e.push('chapter: 1..5');
  if (int(raw.number, 1, 50) && int(raw.chapter, 1, 5) && Math.ceil((raw.number as number) / 10) !== raw.chapter) e.push('number does not match chapter');
  if (!str(raw.name, 40)) e.push('name: bad');
  if (!str(raw.intro, 160)) e.push('intro: bad');
  const steps = Array.isArray(raw.steps) ? raw.steps : [];
  if (steps.length < 2 || steps.length > 7) e.push('steps: 2..7 (the last one is the preview / final size)');
  if (!int(raw.startStep, 0, Math.max(0, steps.length - 2))) e.push('startStep: bad');
  let drop = 0;
  steps.forEach((s, i) => (drop = step(s, i, e, steps.length, drop)));
  goal(raw.goal, 'goal', e, steps.length);
  if (raw.twists !== undefined) {
    if (!Array.isArray(raw.twists) || raw.twists.length > 6) e.push('twists: a list of up to 6');
    else raw.twists.forEach((t, i) => twist(t, i, e));
  }
  if (raw.boss !== undefined) boss(raw.boss, e, steps.length);
  if (raw.bossDrop !== undefined) {
    const list: unknown[] = Array.isArray(raw.bossDrop) ? raw.bossDrop : [raw.bossDrop];
    const okDrop = (d: unknown): boolean => isObj(d) && TIERS.includes(d.tier as never) && (one(PART_KINDS, d.part) || (d.part === BODY_SIZE_KEY && d.tier !== 1));
    if (raw.boss === undefined || list.length < 1 || list.length > 3 || !list.every(okDrop)) e.push('bossDrop: 1-3 drops of part and tier 1-3 (body: size 2-3), and only with a boss');
  }
  geometry(raw, e, 10 * 1.6 ** (int(raw.startStep, 0, 6) ? (raw.startStep as number) : 0));
  if (raw.weeds !== undefined) weeds(raw.weeds, e, int(raw.startStep, 0, 6) ? (raw.startStep as number) : 0);
  if (raw.divide !== undefined && (!isObj(raw.divide) || !num(raw.divide.meals, 1, 200))) e.push('divide.meals: 1..200');
  if (raw.expects !== undefined && (!Array.isArray(raw.expects) || !raw.expects.every((k) => one(PART_KINDS, k)))) e.push('expects: part kinds');
  if (raw.reward !== undefined) reward(raw.reward, e);
  const g = raw.goal as GoalDef | undefined;
  const needsBoss = g && (g.kind === 'boss' || (g.kind === 'all' && g.goals.some((s) => s.kind === 'boss')));
  if (needsBoss && raw.boss === undefined) e.push('goal boss needs a boss');
  const subs = g ? (g.kind === 'all' && Array.isArray(g.goals) ? g.goals : [g]) : [];
  const has = (k: string): boolean => Array.isArray(raw[k]) && (raw[k] as unknown[]).length > 0;
  if (subs.some((x) => x?.kind === 'reach') && !has('markers')) e.push('goal reach needs markers');
  if (subs.some((x) => x?.kind === 'ride') && !has('lanes')) e.push('goal ride needs lanes');
  if (subs.some((x) => x?.kind === 'hold') && !has('hazards')) e.push('goal hold needs hazards');
  if (subs.some((x) => x?.kind === 'light' || x?.kind === 'herd') && !has('shafts')) e.push('goal light/herd needs shafts');
  if (subs.some((x) => x?.kind === 'escort') && !(has('escorts') && has('shafts'))) e.push('goal escort needs escorts and shafts');
  if (subs.some((x) => x?.kind === 'eat' && x.food === 'snow') && !has('shafts')) e.push('goal eat snow needs shafts');
  if (subs.some((x) => x?.kind === 'survive' && x.in === 'dark') && !(Array.isArray(raw.twists) && raw.twists.some((t) => isObj(t) && t.kind === 'dark'))) e.push("goal survive in 'dark' needs a dark twist");
  return e.length ? { ok: false, errors: e } : { ok: true, level: raw as unknown as LevelDef };
}
