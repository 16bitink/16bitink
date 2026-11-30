import { areasOf, statsOf } from './body';
import { crownOf, footOf, pullReach } from './boss';
import { tailOf, tubeOf } from './bosses';
import { worldView } from './world';
import { mouthEats, swallowsWhole } from './combat';
import { RAIN, VIEW_RADII, radiusAtStep } from './constants';
import { goalShown, goalText } from './goal';
import { pollenShown } from './rain';
import type { Cell, World } from './state';
import type { BossView, CellView, RainView, SimView } from './types';
import { armLine, daffBack, daffHead } from './bosses45';
import { armReach } from './pond';
import { coldOf, iceViews, rollSpin, shaftViews } from './winter';
import { alliesOf } from './lake';
import { POISON } from './constants';

/** Fresh readonly snapshot of the world for renderers, HUD, bots. */

/** Can the player swallow `c` right now (the same rule combat uses), for the scene's ring pointer. */
function edibleByPlayer(c: Cell, w: World, focus: CellView['focus']): boolean {
  if (focus === 'below' || c.dead) return false;
  const p = w.player;
  const ratio = c.r / p.r;
  return areasOf(p.design).some((a) => a.role === 'mouth' && swallowsWhole(a.part.kind, ratio, c.focus));
}

/** Biting mouths hurt a cell too big to swallow (combat: jaws bite, the sucker drains). */
const BITERS = new Set(['jaws', 'sucker']);

/** Does the player wear a biting mouth (cached per design object: views are built every frame). */
const bitesCache = new WeakMap<object, boolean>();
function playerBites(w: World): boolean {
  const d = w.player.design;
  let b = bitesCache.get(d);
  if (b === undefined) {
    b = areasOf(d).some((a) => a.role === 'mouth' && BITERS.has(a.part.kind));
    bitesCache.set(d, b);
  }
  return b;
}

/** Can the player hurt `c` right now: swallow it, or bite it with jaws or a sucker. Only carriers need it (their glow). */
function attackableByPlayer(c: Cell, w: World, focus: CellView['focus'], edible: boolean): boolean {
  if (edible) return true;
  if (focus !== 'in' || c.dead) return false;
  return playerBites(w);
}

function cellView(c: Cell, w: World): CellView {
  const isPlayer = c === w.player;
  const focus = c.focus === 'in' && c.rise > 0 ? 'below' : c.focus;
  return {
    id: c.id, species: c.species, design: c.design, x: c.x, y: c.y, angle: c.angle, r: c.r, tier: c.tier,
    hp: isPlayer ? w.hearts : Math.max(0, c.hp), maxHp: isPlayer ? w.maxHearts : c.maxHp,
    mood: c.mood, focus, ring: c.ring?.part ?? null,
    ...(isPlayer ? {} : ((): Pick<CellView, 'edible' | 'attackable'> => {
      const friend = c.ally || !!c.escortHome;
      const edible = !friend && edibleByPlayer(c, w, focus);
      return c.ring ? { edible, attackable: !friend && attackableByPlayer(c, w, focus, edible) } : { edible };
    })()),
    ...(c.sick > 0 ? { act: 'sick', poison: Math.min(1, c.sick / POISON.sick) } : c.act ? { act: c.act } : {}),
    ...(c.behaviour === 'catch' ? { reach: c.act === 'shut' ? c.r * 1.1 : armReach(c) } : {}),
    ...(c.ally ? { ally: true } : {}),
    ...(c.glow > 0 ? { glow: c.glow } : {}),
    ...(c.home ? { anchor: c.home } : {}),
    ...(c.species === 'foram' ? { armorFront: true } : {}),
  };
}

function bossView(w: World): BossView | null {
  const b = w.boss;
  if (!b) return null;
  const focus = b.focus === 'in' && b.rise > 0 ? 'below' : b.focus;
  const base = { kind: b.def.kind, x: b.x, y: b.y, angle: b.angle, r: b.r, hp: b.hp, pose: b.pose, focus };
  if (b.def.kind === 'zoe') {
    const t = tailOf(b);
    const lining = b.pose === 'idle' || b.pose === 'charging';
    return {
      ...base, maxHp: b.def.hp, weak: b.pose === 'dizzy' ? t : null, foot: t,
      aim: lining ? { x: Math.cos(b.dir), y: Math.sin(b.dir) } : null,
    };
  }
  if (b.def.kind === 'mossy') {
    const tube = tubeOf(b);
    return {
      ...base, maxHp: b.def.coughs, hits: b.coughs, weak: null,
      tube: b.pose === 'slurping' ? { x: tube.x, y: tube.y, r: b.def.pull.reach * b.r } : null,
      pull: b.pose === 'slurping' ? { r: b.def.pull.reach * b.r, strength: b.def.pull.strength } : undefined,
      waves: b.waves.map((wv) => ({ x: wv.x, y: wv.y, r: wv.r, band: wv.band })),
    };
  }
  if (b.def.kind === 'hydra') {
    const curl = b.def.curl;
    return {
      ...base, maxHp: b.def.hp, weak: b.pose === 'curled' ? { x: b.x, y: b.y, r: b.r } : null,
      tentacles: b.arms.map((a, i) => ({ ...armLine(b, i), state: a.state, curl: a.state === 'curled' ? Math.max(0, 1 - a.t / curl) : 0 })),
    };
  }
  if (b.def.kind === 'daff') {
    return {
      ...base, maxHp: b.def.hp, head: daffHead(b), target: b.pose === 'defeated' ? null : b.target,
      weak: b.pose === 'sweeping' ? daffBack(b) : null,
      pull: b.pose === 'sweeping' ? { r: pullReach(b), strength: b.def.pull.strength } : undefined,
      waves: b.waves.map((wv) => ({ x: wv.x, y: wv.y, r: wv.r, band: wv.band })),
    };
  }
  const crown = crownOf(b);
  const foot = footOf(b);
  return {
    ...base, maxHp: b.def.hp,
    pull: b.pose === 'pulling' ? { r: pullReach(b), strength: b.def.pull.strength } : undefined,
    crown: { x: crown.x, y: crown.y }, foot: { x: foot.x, y: foot.y, r: foot.r }, weak: b.pose === 'tired' ? foot : null,
  };
}

/** Feelers: the nearest ring or edible bead within sense range. */
function pointerTo(w: World): { x: number; y: number } | null {
  const p = w.player;
  const sense = statsOf(p.design).totals.sense * p.r;
  if (sense <= 0) return null;
  const mouths = areasOf(p.design).filter((a) => a.role === 'mouth').map((a) => a.part.kind);
  let best: { x: number; y: number } | null = null;
  let bestD = sense;
  const consider = (x: number, y: number): void => {
    const d = Math.hypot(x - p.x, y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { x, y };
    }
  };
  for (const r of w.rings) consider(r.x, r.y);
  if (best) return best;
  for (const f of w.food) if (f.focus === 'in' && mouths.some((m) => mouthEats(m, f.kind))) consider(f.x, f.y);
  return best;
}

function rainView(w: World): RainView | null {
  const wv = w.wave;
  if (!wv) return null;
  const p = w.player;
  const d = Math.hypot(wv.cx - p.x, wv.cy - p.y) || 1;
  return {
    id: wv.id, phase: wv.phase, warn: wv.phase === 'warn' ? Math.min(1, wv.t / RAIN.warn) : 1,
    from: { x: (wv.cx - p.x) / d, y: (wv.cy - p.y) / d }, cx: wv.cx, cy: wv.cy, r: wv.r,
    band: wv.band, speed: wv.speed, strength: wv.strength,
  };
}

export function buildView(w: World): SimView {
  const step = w.level.steps[w.sizeStep]!;
  const last = w.sizeStep + 1 >= w.level.steps.length;
  const s = statsOf(w.player.design);
  const goal = goalShown(w.level.goal, w);
  const cd = (k: 'dash' | 'toxin' | 'shock') => (w.cdMax[k] > 0 ? w.cd[k] / w.cdMax[k] : 0);
  return {
    t: w.t,
    status: w.status,
    drop: { r: w.dropR },
    sizeStep: w.sizeStep,
    viewRadius: VIEW_RADII * radiusAtStep(w.sizeStep) * s.view,
    player: cellView(w.player, w),
    cells: w.cells.filter((c) => !c.dead).map((c) => cellView(c, w)),
    food: w.food.filter((f) => f.kind !== 'pollen' || pollenShown(w, f)).map((f) => ({
      id: f.id, kind: f.kind, x: f.x, y: f.y, r: f.r * (0.4 + 0.6 * Math.max(0, f.amount)), variant: f.variant,
      focus: f.focus === 'in' && f.rise > 0 ? 'below' : f.focus,
      ...(f.cracked ? { cracked: true } : {}),
    })),
    rings: w.rings.map((r) => ({ id: r.id, part: r.def.part, tier: r.def.tier, x: r.x, y: r.y, r: r.r, age: w.t - r.born })),
    clouds: w.clouds.map((c) => ({ id: c.id, x: c.x, y: c.y, r: c.r, life: Math.max(0, c.life / 4) })),
    rain: rainView(w),
    boss: bossView(w),
    weeds: w.weedsView,
    hearts: w.hearts,
    maxHearts: w.maxHearts,
    lives: w.lives,
    dna: Math.floor(w.dna),
    growth: last ? 1 : Math.min(1, w.growMeals / step.grow),
    divideMeter: w.level.divide ? (w.divideLit ? 1 : Math.min(1, w.divideMeals / w.level.divide.meals)) : 0,
    cooldowns: { dash: cd('dash'), toxin: cd('toxin'), shock: cd('shock') },
    goal: { text: goalText(w.level.goal), progress: goal.progress, target: goal.target },
    pointerTo: pointerTo(w),
    steps: w.level.steps.length,
    meals: w.audit.meals,
    invulnerable: w.player.invuln,
    rides: w.counters.rides,
    ...worldView(w),
    ...winterView(w),
  };
}

/** Chapter 4-5 view fields (empty/null on levels without them). */
function winterView(w: World) {
  const cold = coldOf(w.level);
  return {
    ...(w.rollers.length ? { rocks: worldView(w).rocks.map((r) => ({ ...r, spin: rollSpin(w, r) ?? 0 })) } : {}),
    shafts: shaftViews(w),
    cold: cold ? { slow: cold.slow, warm: w.warm } : null,
    ice: iceViews(w),
    lightT: w.counters.light,
    colony: w.colony.size > 0 ? { size: w.colony.size, allies: alliesOf(w).length, protect: w.counters.protect } : null,
    herded: w.counters.herded,
    ending: w.ending,
  };
}
