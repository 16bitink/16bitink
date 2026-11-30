import { tierSpec } from '../design';
import { bossDrops, type BossDef, type WhirlyDef } from '../level/types';
import { stepMossy, stepZoe } from './bosses';
import { hydraArms, stepDaff, stepHydra } from './bosses45';
import { areaTouches, areasOf, type Body } from './body';
import { damage, releaseRing } from './combat';
import { ringOwned } from './spawn';
import { BITE_COOLDOWN, DNA, EXT_DRAG, NIBBLE, PROTEIN_LIFE, PROTEIN_R, radiusAtStep } from './constants';
import type { Boss, Cell, World } from './state';

/**
 * Whirly, the chapter 1 boss: a big rotifer anchored near its spot. It
 * cycles idle (aims its crown at you) → pulling (holds its aim; a cone in
 * front of the crown drags cells and food in) → tired; touching the crown then hurts. When tired it stops
 * turning and its foot (the back) can be bitten: jaws bite, any other
 * mouth nibbles, spikes sting.
 */

const ROUND = { body: { aspect: 1, bulge: 0 }, ink: 'sepia', pattern: 'plain', parts: [] } as const;
/** Turn rate (rad/s) towards the player per pose: it aims while idle, then holds its aim. */
const TURN = { idle: 0.9, pulling: 0, tired: 0, defeated: 0 } as const;
/** The pull is a cone in front of the crown (half-angle, rad): beside and behind Whirly are calm water. */
export const PULL_CONE = 1.05;

export function createBoss(def: BossDef, startStep: number): Boss {
  const r = def.scale * radiusAtStep(def.step);
  const below = def.step > startStep;
  const hp = def.kind === 'mossy' ? def.coughs : def.hp;
  return {
    def, x: def.x, y: def.y, angle: Math.PI / 2, r, hp, pose: def.kind === 'mossy' ? 'walking' : 'idle', poseT: 0,
    focus: below ? 'below' : 'in', rise: 0, hitCd: 0, dir: Math.PI / 2, coughs: 0, pathI: 0, stompT: 0, waves: [],
    arms: def.kind === 'hydra' ? hydraArms(def, r) : [], armNow: -1, target: 0, watchT: 0, sweeps: 0, jump: null,
  };
}

/** Beaten: Whirly and Zoe 'defeated', Mossy curled into its tun. */
export const bossBeaten = (b: Boss | null): boolean => !!b && (b.pose === 'defeated' || b.pose === 'tun');
const whirly = (b: Boss): WhirlyDef => b.def as WhirlyDef;

export const crownOf = (b: Boss) => ({ x: b.x + Math.cos(b.angle) * b.r * 0.95, y: b.y + Math.sin(b.angle) * b.r * 0.95, r: b.r * 0.42 });
export const footOf = (b: Boss) => ({ x: b.x - Math.cos(b.angle) * b.r * 0.9, y: b.y - Math.sin(b.angle) * b.r * 0.9, r: b.r * 0.4 });
export const pullReach = (b: Boss): number => (b.def.kind === 'mossy' || b.def.kind === 'whirly' || b.def.kind === 'daff' ? b.def.pull.reach : 0) * b.r;

export function setPose(w: World, b: Boss, pose: Boss['pose']): void {
  b.pose = pose;
  b.poseT = 0;
  w.events.push({ type: 'boss', what: pose === 'pulling' ? 'pull' : pose });
}

/** Pull acceleration on a thing at (x, y): towards the crown, fading with distance. */
function pullOn(b: Boss, x: number, y: number, step: number): { ax: number; ay: number } | null {
  const c = crownOf(b);
  const d = Math.hypot(c.x - x, c.y - y) || 1;
  const reach = pullReach(b);
  if (d > reach) return null;
  const ahead = ((x - c.x) * Math.cos(b.angle) + (y - c.y) * Math.sin(b.angle)) / d;
  if (ahead < Math.cos(PULL_CONE) && d > c.r) return null;
  const speed = whirly(b).pull.strength * radiusAtStep(step) * (1 - d / reach) ** 0.7;
  return { ax: ((c.x - x) / d) * speed * EXT_DRAG, ay: ((c.y - y) / d) * speed * EXT_DRAG };
}

export function stepBoss(w: World, b: Boss, dt: number): void {
  if (b.focus === 'below') return;
  if (b.rise > 0) {
    b.rise -= dt;
    return;
  }
  b.poseT += dt;
  b.hitCd = Math.max(0, b.hitCd - dt);
  if (b.def.kind === 'zoe') return stepZoe(w, b, dt);
  if (b.def.kind === 'mossy') return stepMossy(w, b, dt);
  if (b.def.kind === 'hydra') return stepHydra(w, b, dt);
  if (b.def.kind === 'daff') return stepDaff(w, b, dt);
  const p = w.player;
  const cyc = whirly(b).cycle;
  if (b.pose === 'defeated') return;
  if (b.pose === 'idle' && b.poseT >= cyc.idle) setPose(w, b, 'pulling');
  else if (b.pose === 'pulling' && b.poseT >= cyc.pull) setPose(w, b, 'tired');
  else if (b.pose === 'tired' && b.poseT >= cyc.tired) setPose(w, b, 'idle');

  // turn the crown towards the player
  const want = Math.atan2(p.y - b.y, p.x - b.x);
  const diff = Math.atan2(Math.sin(want - b.angle), Math.cos(want - b.angle));
  const turn = (TURN[b.pose as keyof typeof TURN] ?? 0) * dt;
  b.angle += Math.max(-turn, Math.min(turn, diff));
  // anchored: drift back home
  b.x += (b.def.x - b.x) * dt * 0.5;
  b.y += (b.def.y - b.y) * dt * 0.5;

  if (b.pose === 'pulling') pullEverything(w, b, dt);
  bodyContact(w, b);
  if (b.pose === 'tired') footContact(w, b);
}

function pullEverything(w: World, b: Boss, dt: number): void {
  const crown = crownOf(b);
  const things: { x: number; y: number; ex: number; ey: number }[] = [w.player, ...w.cells.filter((c) => c.focus !== 'below'), ...w.food];
  for (const t of things) {
    const a = pullOn(b, t.x, t.y, w.sizeStep);
    if (!a) continue;
    t.ex += a.ax * dt;
    t.ey += a.ay * dt;
  }
  // the crown eats food and small cells that reach it
  w.food = w.food.filter((f) => Math.hypot(f.x - crown.x, f.y - crown.y) > crown.r);
  for (const c of w.cells) {
    if (!c.dead && c.focus !== 'below' && c.r < b.r * 0.5 && Math.hypot(c.x - crown.x, c.y - crown.y) < crown.r + c.r * 0.5) c.dead = true;
  }
  const p = w.player;
  if (Math.hypot(p.x - crown.x, p.y - crown.y) < crown.r + p.r * 0.8) {
    if (damage(w, p, 1, crown.x, crown.y, 'crown:whirly', false)) {
      const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
      p.ex += ((p.x - b.x) / d) * p.r * 7;
      p.ey += ((p.y - b.y) / d) * p.r * 7;
    }
  }
}

/** A boss's body is solid: push the player out. */
export function bodyContact(w: World, b: Boss): void {
  const p = w.player;
  const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
  const min = b.r * 0.85 + p.r * 0.9;
  if (d < min) {
    p.x = b.x + ((p.x - b.x) / d) * min;
    p.y = b.y + ((p.y - b.y) / d) * min;
  }
}

/** While tired, the player's mouths and spikes on the foot hurt Whirly. */
function footContact(w: World, b: Boss): void {
  weakContact(w, b, footOf(b));
}

/** The player's mouths and spikes on a boss's weak spot (Whirly's foot, Zoe's tail): jaws bite, spikes sting, other mouths nibble. */
export function weakContact(w: World, b: Boss, f: { x: number; y: number; r: number }): void {
  const p: Cell = w.player;
  if (b.hitCd > 0) return;
  const foot: Body = { x: f.x, y: f.y, angle: 0, r: f.r, design: ROUND };
  let dmg = 0;
  for (const area of areasOf(p.design)) {
    if (area.role !== 'mouth' && area.role !== 'spike') continue;
    if (!areaTouches(p, area, foot)) continue;
    const fx = tierSpec(area.part.kind, area.part.tier).effects;
    dmg = Math.max(dmg, area.part.kind === 'jaws' ? (fx.bite ?? 1) : area.role === 'spike' ? (fx.sting ?? 1) : NIBBLE);
  }
  if (dmg <= 0) return;
  b.hitCd = BITE_COOLDOWN;
  b.hp = Math.max(0, b.hp - dmg);
  w.events.push({ type: 'boss', what: 'hit' }, { type: 'bite', by: 0, target: -1, x: f.x, y: f.y });
  p.mood = 'bite';
  p.moodT = 0.3;
  if (b.hp <= 0) defeat(w, b);
}

export function defeat(w: World, b: Boss, pose: Boss['pose'] = 'defeated'): void {
  setPose(w, b, pose);
  w.dna += DNA.boss;
  // the boss carried the level's mutations: they burst out of it (owner, 2026-11-30: parts only ever drop from
  // what you beat; Zoe and Mossy also carry a body size, so two burst out)
  for (const drop of bossDrops(w.level)) if (!ringOwned(w, drop)) releaseRing(w, drop, b.x, b.y);
  const fr = PROTEIN_R * radiusAtStep(w.sizeStep);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    w.food.push({
      id: w.nextId++, kind: 'protein', x: b.x + Math.cos(a) * b.r * 0.6, y: b.y + Math.sin(a) * b.r * 0.6, r: fr,
      ex: Math.cos(a) * b.r, ey: Math.sin(a) * b.r, amount: 1, variant: i % 3, focus: 'in', rise: 0, life: PROTEIN_LIFE, step: w.sizeStep,
    });
  }
}
