import { tierSpec, wrapAngle, type CellDesign, type PartKind } from '../design';
import type { LevelDef } from '../level/types';
import { decide } from './ai';
import { areasOf, statsOf, worldOf } from './body';
import { createBoss, stepBoss } from './boss';
import { contact, damage, eatFood, npcGraze, pop, separate, takeRings } from './combat';
import {
  ACCEL, DASH_SECONDS, EXT_DRAG, FADE_RATIO, FADE_SECONDS, GROW_INVULN, LIVES, RESPAWN_INVULN, RISE_SECONDS,
  STUN_SECONDS, TOXIN_LIFE, WALL_K, radiusAtStep,
} from './constants';
import { goalDone } from './goal';
import { createRng } from './rng';
import { firstRain, rainOf, stepRain } from './rain';
import { errandKills, triggerErrands } from './errand';
import { fillPlants, placeLooseRings, ringOwned, respawnDue, spawnStep } from './spawn';
import { newCell, type Cell, type World } from './state';
import type { Sim, SimEvent, SimInput, SimView } from './types';
import { STEP } from './types';
import { buildWeeds, collideWeeds, weedClearance } from './weeds';
import { buildView } from './view';
import { stepGlows } from './behaviours';
import { shockBoss } from './bosses';
import { cloudNear, coldMul, createIce, createShafts, poisonDose, stepIce, stepShafts, stepSnow } from './winter';
import { alliesAct, alliesEat, alliesOf, divideSister, refreshSisters, spawnSister } from './lake';
import { escortsDue, spawnEscort } from './pond';
import { eats, isFriend } from './prey';
import { NPC, POISON, HELIO } from './constants';
import type { NpcSpecies } from '../level/types';
import type { SimOptions } from './types';
import {
  createHazards, createLanes, drainScale, hazardGap, rocksAsWeeds, stepCurrent, stepDark, stepDrain, stepHazards, stepHold, stepLanes, stepMarkers,
} from './world';

/**
 * createSim: the headless rules. Fixed step (STEP), seeded rng, no DOM.
 * Order per step: timers → player input → NPC minds → motion (+ rain crests,
 * Whirly's pull, walls) → contacts → food/rings/clouds → spawns and fades
 * → growth/divide → death → goal.
 */

const BUTTON_PART: Record<'dash' | 'toxin' | 'shock', PartKind> = { dash: 'jet', toxin: 'toxin', shock: 'shock' };

function buttonSpec(design: CellDesign, button: 'dash' | 'toxin' | 'shock') {
  const part = design.parts.find((p) => p.kind === BUTTON_PART[button]);
  return part ? { part, fx: tierSpec(part.kind, part.tier).effects } : null;
}

function setDesign(w: World, design: CellDesign): void {
  w.player.design = design;
  const s = statsOf(design);
  w.maxHearts = s.hearts;
  w.hearts = s.hearts;
  for (const b of ['dash', 'toxin', 'shock'] as const) w.cdMax[b] = buttonSpec(design, b)?.fx.cooldown ?? 0;
}

/** Turn towards the heading, approach the target speed, let pushes decay, move. */
function swim(c: Cell, heading: number | null, speed: number, turn: number, dt: number): void {
  let slow = 1;
  if (heading !== null) {
    const diff = Math.atan2(Math.sin(heading - c.angle), Math.cos(heading - c.angle));
    c.angle = wrapAngle(c.angle + Math.max(-turn * dt, Math.min(turn * dt, diff)));
    slow = 0.35 + 0.65 * Math.max(0, Math.cos(diff)); // sharp turns slow the cell, so it can turn onto close food
  }
  const tx = heading === null ? 0 : Math.cos(c.angle) * speed * slow;
  const ty = heading === null ? 0 : Math.sin(c.angle) * speed * slow;
  const k = 1 - Math.exp(-ACCEL * dt);
  c.vx += (tx - c.vx) * k;
  c.vy += (ty - c.vy) * k;
  const drag = Math.exp(-EXT_DRAG * dt);
  c.ex *= drag;
  c.ey *= drag;
  c.x += (c.vx + c.ex) * dt;
  c.y += (c.vy + c.ey) * dt;
}

/** The drop's edge is a soft wall with a hard stop just past it. */
function wall(w: World, t: { x: number; y: number; ex: number; ey: number }, r: number, dt: number): void {
  const d = Math.hypot(t.x, t.y);
  const soft = w.dropR - r;
  if (d <= soft || d === 0) return;
  t.ex -= (t.x / d) * (d - soft) * WALL_K * dt;
  t.ey -= (t.y / d) * (d - soft) * WALL_K * dt;
  const hard = w.dropR - r * 0.3;
  if (d > hard) {
    t.x = (t.x / d) * hard;
    t.y = (t.y / d) * hard;
  }
}

function controlPlayer(w: World, input: SimInput, dt: number): void {
  const p = w.player;
  const s = statsOf(p.design);
  const steer = input.steer;
  const throttle = Math.max(0, Math.min(1, input.throttle));
  const heading = steer && (steer.x || steer.y) && throttle > 0 ? Math.atan2(steer.y, steer.x) : null;
  const slow = (w.held > 0 ? HELIO.heldSpeed : 1) * coldMul(w, p);
  swim(p, heading, s.topSpeed * p.r * throttle * slow, s.turnRate, dt);
  wall(w, p, p.r, dt);
  collideWeeds(w.weeds, p, p.r);
  pressButtons(w, input);
}

function pressButtons(w: World, input: SimInput): void {
  const p = w.player;
  const edge = (k: 'dash' | 'toxin' | 'shock' | 'divide') => input[k] && !w.prev[k];
  for (const b of ['dash', 'toxin', 'shock'] as const) {
    if (!edge(b) || w.cd[b] > 0) continue;
    const spec = buttonSpec(p.design, b);
    if (!spec) continue;
    w.cd[b] = spec.fx.cooldown ?? 4;
    const power = spec.fx.power ?? 1;
    const vent = areasOf(p.design).find((a) => a.part.kind === spec.part.kind && a.role === 'vent');
    const at = vent && vent.shape.kind === 'circle' ? worldOf(p, vent.shape) : { x: p.x, y: p.y };
    w.events.push({ type: b, x: at.x, y: at.y });
    if (b === 'dash') {
      p.ex += Math.cos(p.angle) * power * p.r;
      p.ey += Math.sin(p.angle) * power * p.r;
      p.invuln = Math.max(p.invuln, DASH_SECONDS);
      w.held = 0; // a dash breaks free of a Sun-animalcule's arms
    } else if (b === 'toxin') {
      w.clouds.push({ id: w.nextId++, x: at.x, y: at.y, r: power * p.r, life: TOXIN_LIFE, hurt: spec.fx.hurt ?? 0.5 });
    } else {
      shockBoss(w, power * p.r);
      for (const c of w.cells) {
        if (c.dead || c.focus !== 'in' || Math.hypot(c.x - p.x, c.y - p.y) - c.r > power * p.r) continue;
        c.stun = STUN_SECONDS;
        w.events.push({ type: 'zap', by: 0, target: c.id, x: c.x, y: c.y });
        damage(w, c, spec.fx.hurt ?? 1, p.x, p.y, 'shock', true);
      }
    }
  }
  if (edge('divide') && w.divideLit) {
    w.divideLit = false;
    w.divideMeals = 0;
    w.counters.divides += 1;
    w.events.push({ type: 'divide' });
    // Dividing makes one more cell: a lost life comes back, up to LIVES (owner, 2026-11-30).
    if (w.lives < LIVES) {
      w.lives += 1;
      w.events.push({ type: 'lifeGained' });
    }
    if (w.colony.size > 0) divideSister(w);
  }
  w.prev = { dash: input.dash, toxin: input.toxin, shock: input.shock, divide: input.divide };
}

function moveCells(w: World, dt: number): void {
  for (const c of w.cells) {
    if (c.dead) continue;
    let intent = decide(w, c, dt);
    if (c.sick > 0) {
      // poisoned: sick and slow, it only wants to get away from you
      intent = { heading: Math.atan2(c.y - w.player.y, c.x - w.player.x), speed: POISON.slow * (NPC[c.species as NpcSpecies]?.rush ?? 0.5), mood: 'hurt' };
    } else if (w.clouds.length && !isFriend(c) && c.behaviour !== 'anchor' && c.behaviour !== 'catch' && c.behaviour !== 'roll') {
      // toxin clouds repel: steer away from one close by
      const cl = cloudNear(w, c, POISON.repel * c.r);
      const inside = cl && Math.hypot(c.x - cl.x, c.y - cl.y) < cl.r + c.r * 0.5;
      // inside a cloud it chokes (slow, it takes its dose); near one it steers away
      if (cl) intent = { heading: Math.atan2(c.y - cl.y, c.x - cl.x), speed: (NPC[c.species as NpcSpecies]?.rush ?? 0.5) * (inside ? POISON.choke : 1), mood: 'flee' };
    }
    c.mood = c.moodT > 0 ? c.mood : intent.mood;
    const s = statsOf(c.design);
    // sisters keep up with you (your speed and turn, whatever parts they wear)
    const ps = c.ally ? statsOf(w.player.design) : s;
    swim(c, intent.heading, Math.max(s.topSpeed, ps.topSpeed) * c.r * intent.speed * coldMul(w, c), Math.min(Math.max(s.turnRate, ps.turnRate), intent.turn ?? Infinity), dt);
    wall(w, c, c.r, dt);
    collideWeeds(w.weeds, c, c.r);
    npcGraze(w, c, dt);
  }
  for (const f of w.food) {
    const drag = Math.exp(-EXT_DRAG * dt);
    f.ex *= drag;
    f.ey *= drag;
    f.x += f.ex * dt;
    f.y += f.ey * dt;
    wall(w, f, f.r, dt);
    collideWeeds(w.weeds, f, f.r);
  }
}

function contacts(w: World, dt: number): void {
  const p = w.player;
  for (const c of w.cells) {
    if (c.dead || c.focus === 'below') continue;
    if (Math.abs(c.x - p.x) > (c.r + p.r) * 2.5 || Math.abs(c.y - p.y) > (c.r + p.r) * 2.5) continue;
    contact(w, p, c, dt);
  }
  const live = w.cells.filter((c) => !c.dead && c.focus === 'in');
  for (let i = 0; i < live.length; i++) {
    const a = live[i]!;
    for (let j = i + 1; j < live.length; j++) {
      const b = live[j]!;
      const lim = (a.r + b.r) * 0.9;
      if (Math.abs(a.x - b.x) > lim * 1.6 || Math.abs(a.y - b.y) > lim * 1.6) continue;
      if (a.behaviour === 'engulf' || b.behaviour === 'engulf' || (w.friends > 0 && isFriend(a) !== isFriend(b)) || eats(a, b) || eats(b, a)) contact(w, a, b, dt);
      else {
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < lim) separate(a, b, lim - d);
      }
    }
  }
  for (const cl of w.clouds) {
    cl.life -= dt;
    for (const c of live) {
      if (c.dead || isFriend(c) || Math.hypot(c.x - cl.x, c.y - cl.y) > cl.r + c.r * 0.5) continue;
      c.hp -= cl.hurt * dt;
      c.byPlayer = true;
      c.byAlly = !!cl.ally;
      poisonDose(w, c, dt);
      if (c.hp <= 0) pop(w, c);
    }
  }
  w.clouds = w.clouds.filter((cl) => cl.life > 0);
  // out of every cloud, a part dose wears off
  for (const c of live) {
    if (c.dose > 0 && !w.clouds.some((cl) => Math.hypot(c.x - cl.x, c.y - cl.y) <= cl.r + c.r * 0.5)) c.dose = Math.max(0, c.dose - dt * 0.5);
  }
}

function lifecycles(w: World, dt: number): void {
  for (const c of w.cells) {
    c.invuln = Math.max(0, c.invuln - dt);
    c.stun = Math.max(0, c.stun - dt);
    c.biteCd = Math.max(0, c.biteCd - dt);
    c.moodT = Math.max(0, c.moodT - dt);
    if (c.sick > 0) c.sick = Math.max(0, c.sick - dt);
    if (c.rise > 0) {
      c.rise -= dt;
      if (c.rise <= 0) c.focus = 'in';
    }
    if (c.focus === 'fading') {
      c.fadeT += dt;
      if (c.fadeT > FADE_SECONDS && !c.ring) c.dead = true;
    }
  }
  w.cells = w.cells.filter((c) => !c.dead);
  for (const f of w.food) {
    f.life -= dt;
    if (f.rise > 0) {
      f.rise -= dt;
      if (f.rise <= 0) f.focus = 'in';
    }
  }
  w.food = w.food.filter((f) => f.amount > 0 && f.life > 0);
  respawnDue(w);
  escortsDue(w);
}

function fadeSmall(w: World): void {
  for (const c of w.cells) {
    if (c.focus === 'in' && c.tier < w.sizeStep && c.r < FADE_RATIO * w.player.r && !isFriend(c)) {
      c.focus = 'fading';
      c.fadeT = 0;
    }
  }
}

function grow(w: World): void {
  const s = w.sizeStep + 1;
  w.sizeStep = s;
  w.player.r = radiusAtStep(s);
  w.baseDrop = Math.max(w.baseDrop, w.level.steps[s]!.drop);
  w.dropR = w.baseDrop * drainScale(w);
  w.growMeals = 0;
  w.player.invuln = Math.max(w.player.invuln, GROW_INVULN);
  w.events.push({ type: 'grow', sizeStep: s });
  w.audit.stepTimes[s] = w.t;
  refreshSisters(w);
  for (const c of w.cells) if (c.focus === 'below') c.rise = RISE_SECONDS;
  fadeSmall(w);
  spawnStep(w, s + 1, true);
  placeLooseRings(w, s);
  for (const f of w.food) {
    if (f.kind === 'plant' && f.step < s) {
      f.focus = 'fading';
      f.life = Math.min(f.life, 1);
    }
  }
  w.plantDue = [];
  fillPlants(w, 1);
  if (w.boss && w.boss.def.step === s && w.boss.focus === 'below') {
    w.boss.focus = 'in';
    w.boss.rise = RISE_SECONDS;
    w.events.push({ type: 'boss', what: 'rise' });
  }
}

function growthAndDivide(w: World): void {
  const step = w.level.steps[w.sizeStep]!;
  if (w.growMeals >= step.grow && w.sizeStep + 1 < w.level.steps.length) grow(w);
  const meals = w.level.divide?.meals;
  if (meals && !w.divideLit && w.divideMeals >= meals) {
    w.divideLit = true;
    w.events.push({ type: 'divideReady' });
  }
}

/** The safest of a few spots: farthest from anything that hurts. */
function safeSpot(w: World): { x: number; y: number } {
  const threats = w.cells.filter((c) => c.focus === 'in' && c.behaviour !== 'drift' && c.behaviour !== 'graze');
  const score = (x: number, y: number): number => {
    let m = Infinity;
    for (const c of threats) m = Math.min(m, Math.hypot(c.x - x, c.y - y) - c.r);
    if (w.boss && w.boss.focus === 'in') m = Math.min(m, Math.hypot(w.boss.x - x, w.boss.y - y) - w.boss.r * 3);
    if (w.weeds.length && weedClearance(w.weeds, { x, y }) < w.player.r * 1.5) m -= 1e6; // never inside a weed
    if (w.hazards.some((h) => hazardGap(h.def, { x, y }) < w.player.r * 2)) m -= 1e6; // nor in the heat
    return m - Math.hypot(x, y) * 0.3; // prefer the middle a little
  };
  let best = { x: 0, y: 0 };
  let bestS = score(0, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    for (const f of [0.35, 0.65]) {
      const x = Math.cos(a) * w.dropR * f;
      const y = Math.sin(a) * w.dropR * f;
      const s = score(x, y);
      if (s > bestS) {
        bestS = s;
        best = { x, y };
      }
    }
  }
  return best;
}

function deathCheck(w: World): void {
  if (w.hearts > 0) return;
  w.lives -= 1;
  w.audit.deaths += 1;
  w.events.push({ type: 'lifeLost' });
  if (w.lives <= 0) {
    w.status = 'lost';
    w.events.push({ type: 'lost' });
    return;
  }
  const p = w.player;
  const at = safeSpot(w);
  Object.assign(p, { x: at.x, y: at.y, vx: 0, vy: 0, ex: 0, ey: 0, invuln: RESPAWN_INVULN, mood: 'swim' });
  w.hearts = w.maxHearts;
  w.growMeals = 0;
  for (const c of w.cells) if (c.ai === 'chase') Object.assign(c, { ai: 'rest', aiT: 3 });
  w.events.push({ type: 'respawn' });
}

/** Sisters a 'protect' goal wants alive (default 1). */
function protectCount(level: LevelDef): number {
  const gs = level.goal.kind === 'all' ? level.goal.goals : [level.goal];
  const g = gs.find((x) => x.kind === 'protect');
  return g && g.kind === 'protect' ? (g.count ?? 1) : 1;
}

/** The 'hold' goal's radius (player radii from a hazard's edge), default 3. */
function holdWithin(level: LevelDef): number {
  const gs = level.goal.kind === 'all' ? level.goal.goals : [level.goal];
  const g = gs.find((x) => x.kind === 'hold');
  return g && g.kind === 'hold' ? (g.within ?? 3) : 3;
}

/** The colony this level plays with: the save's reward (opts) and the level's own grant, whichever is more. */
function colonyFor(level: LevelDef, opts: SimOptions): World['colony'] {
  const save = opts.colony ?? { size: 0, look: false, parts: 'none' as const };
  const lv = level.colony ?? {};
  const rank = { none: 0, tier1: 1, full: 2 } as const;
  const parts = rank[lv.parts ?? 'none'] > rank[save.parts] ? (lv.parts ?? 'none') : save.parts;
  return { size: Math.max(0, Math.min(3, Math.max(save.size, lv.size ?? 0, lv.start ?? 0))), look: save.look || !!lv.look, parts };
}

export function createSim(level: LevelDef, design: CellDesign, seed: number, opts: SimOptions = {}): Sim {
  const rng = createRng(seed);
  const start = level.startStep;
  const w = {
    level, rng, t: 0, status: 'playing', sizeStep: start, dropR: level.steps[start]!.drop,
    hearts: 0, maxHearts: 0, lives: LIVES, dna: 0, growMeals: 0, divideMeals: 0, divideLit: false, unlocked: opts.unlocked ?? {},
    cd: { dash: 0, toxin: 0, shock: 0 }, cdMax: { dash: 0, toxin: 0, shock: 0 },
    cells: [], food: [], rings: [], clouds: [], wave: null,
    weeds: [...buildWeeds(level.weeds, 1_000_000), ...rocksAsWeeds(level, 1_100_000)], boss: null, nextId: 1, events: [],
    baseDrop: level.steps[start]!.drop, flow: { x: 0, y: 0, share: 0 }, tideBrought: 0, dark: 0,
    hazards: createHazards(level, 1_200_000), lanes: createLanes(level, 1_300_000), markerNext: 0, extraDue: [], lastMeal: -99,
    prev: { dash: false, toxin: false, shock: false, divide: false }, respawns: [], errands: [], plantDue: [], rainNext: 0,
    counters: {
      plants: 0, pollen: 0, eaten: 0, pops: {}, rings: [], divides: 0, diatoms: 0, mats: 0, rides: 0, drains: 0, hold: 0, darkT: 0,
      snow: 0, light: 0, escorted: 0, poisoned: {}, herded: 0, protect: 0, colonyMax: 0,
    },
    shafts: createShafts(level, 1_400_000), warm: false, held: 0, crystals: [], rollers: [], colony: colonyFor(level, opts), ending: null,
    escortDue: [], friends: 0,
    audit: { heartsLost: {}, deaths: 0, meals: 0, stepTimes: [], pollen: 0, tumbles: 0, dazedBites: 0, dazedPops: 0, colonyPops: 0, colonyMeals: 0, colonyTools: 0 },
  } as unknown as World;
  const player = newCell(w, { species: 'player', design, x: 0, y: 0, r: radiusAtStep(start), tier: start, hp: 0, behaviour: 'player', angle: 0 });
  Object.assign(w, { player, nextId: 1, weedsView: w.weeds.filter((wd) => wd.kind !== 'sand' && wd.kind !== 'ice') });
  Object.assign(player, { id: 0 });
  setDesign(w, design);
  createIce(w, 1_500_000);
  w.audit.stepTimes[start] = 0;
  // owned gene rings are skipped everywhere; in a level with Divide that is lit by rings, they light it at once
  if (level.divide && level.steps.some((st) => (st.rings ?? []).some((r) => ringOwned(w, r)))) w.divideMeals = Math.max(w.divideMeals, level.divide.meals);
  spawnStep(w, start, false);
  spawnStep(w, start + 1, true);
  placeLooseRings(w, start);
  fillPlants(w, 0);
  fadeSmall(w);
  if (level.boss) w.boss = createBoss(level.boss, start);
  for (const home of level.escorts ?? []) spawnEscort(w, home);
  for (let i = 0; i < Math.min(w.colony.size, level.colony?.start ?? 0); i++) {
    const a = Math.PI + (i - 1) * 0.9;
    spawnSister(w, Math.cos(a) * player.r * 2.6, Math.sin(a) * player.r * 2.6);
  }
  w.events = [];
  w.rainNext = firstRain(rainOf(w), rng);

  let tick = 0;
  let cached: { tick: number; view: SimView } | null = null;

  const step = (input: SimInput): readonly SimEvent[] => {
    if (w.status !== 'playing') return [];
    const dt = STEP;
    w.events = [];
    w.t += dt;
    tick += 1;
    for (const b of ['dash', 'toxin', 'shock'] as const) w.cd[b] = Math.max(0, w.cd[b] - dt);
    const p = w.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.biteCd = Math.max(0, p.biteCd - dt);
    p.moodT = Math.max(0, p.moodT - dt);
    if (p.moodT <= 0) p.mood = p.invuln > 0 && p.mood === 'hurt' ? 'hurt' : 'swim';
    stepDrain(w);
    stepDark(w);
    stepCurrent(w, dt);
    stepLanes(w, dt);
    stepHazards(w, dt);
    stepShafts(w, dt);
    stepIce(w, dt);
    w.held = Math.max(0, w.held - dt);
    w.friends = w.colony.size > 0 || level.escorts?.length ? w.cells.reduce((n, c) => n + (isFriend(c) && !c.dead ? 1 : 0), 0) : 0;
    controlPlayer(w, input, dt);
    moveCells(w, dt);
    if (w.colony.size > 0 && w.colony.parts !== 'none') alliesAct(w, dt);
    stepRain(w, dt);
    if (w.boss) stepBoss(w, w.boss, dt);
    contacts(w, dt);
    errandKills(w, pop);
    triggerErrands(w);
    stepGlows(w, dt);
    eatFood(w, dt);
    if (w.colony.size > 0) alliesEat(w, dt);
    stepSnow(w, dt);
    stepMarkers(w);
    stepHold(w, dt, holdWithin(level));
    takeRings(w, dt);
    lifecycles(w, dt);
    growthAndDivide(w);
    deathCheck(w);
    if (w.colony.size > 0) {
      const n = alliesOf(w).length;
      w.counters.colonyMax = Math.max(w.counters.colonyMax, n);
      if (n >= protectCount(level)) w.counters.protect += dt;
    }
    if (w.status === 'playing' && goalDone(level.goal, w)) {
      w.status = 'won';
      w.ending = level.ending ?? null;
      w.events.push({ type: 'won' });
    }
    return w.events;
  };

  return {
    get view(): SimView {
      if (!cached || cached.tick !== tick) cached = { tick, view: buildView(w) };
      return cached.view;
    },
    step,
    applyDesign(next: CellDesign): void {
      setDesign(w, next);
      refreshSisters(w);
      cached = null;
    },
    /** added (lab/tests): the internal world. Read-only by convention. */
    get world(): World {
      return w;
    },
  } as Sim & { readonly world: World };
}
