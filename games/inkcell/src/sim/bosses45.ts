import { tierSpec } from '../design';
import type { DaffDef, HydraDef } from '../level/types';
import { areaTouches, areasOf, type Body } from './body';
import { bodyContact, defeat, setPose } from './boss';
import { stepWaves } from './bosses';
import { damage } from './combat';
import { BITE_COOLDOWN, EXT_DRAG, NIBBLE, radiusAtStep } from './constants';
import { memberById } from './prey';
import type { Boss, Cell, World } from './state';

/**
 * Chapter 4 and 5 bosses (boss.ts dispatches here).
 *
 * Hydra: rooted to the ice. Its arms rest in their zones; in turns (round the body) one sweeps its zone,
 * grabbing what it touches. A toxin cloud touching an arm curls it up for `curl` s; with every arm curled
 * (pose 'curled') the body takes bites. Poses idle | sweeping | curled | defeated.
 *
 * Big Daff: watches one colony member (the nearest in front of its head), turns to it, sweeps a huge current
 * towards its head, rests, and every few sweeps jumps to land beside its target (a ring wave). While it sweeps
 * (legs busy) its back takes bites, only from a colony member it is not watching. Poses idle | sweeping | jumping | defeated.
 */

type Pt = { x: number; y: number };
const ROUND = { body: { aspect: 1, bulge: 0 }, ink: 'sepia', pattern: 'plain', parts: [] } as const;
const hydraOf = (b: Boss): HydraDef => b.def as HydraDef;
const daffOf = (b: Boss): DaffDef => b.def as DaffDef;

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/** A colony member's mouths and spikes on a weak spot: the damage it deals (0 = none touching). */
function biteOn(c: Cell, spot: { x: number; y: number; r: number }): number {
  const target: Body = { x: spot.x, y: spot.y, angle: 0, r: spot.r, design: ROUND };
  let dmg = 0;
  for (const area of areasOf(c.design)) {
    if (area.role !== 'mouth' && area.role !== 'spike') continue;
    if (!areaTouches(c, area, target)) continue;
    const fx = tierSpec(area.part.kind, area.part.tier).effects;
    dmg = Math.max(dmg, area.part.kind === 'jaws' ? (fx.bite ?? 1) : area.role === 'spike' ? (fx.sting ?? 1) : NIBBLE);
  }
  return dmg;
}

/** Colony members (you, then the sisters) biting a weak spot; `skip` = the id that cannot hurt it now. */
function colonyBites(w: World, b: Boss, spot: { x: number; y: number; r: number }, skip = -1): void {
  if (b.hitCd > 0) return;
  for (const c of [w.player, ...w.cells.filter((q) => q.ally && !q.dead && q.stun <= 0)]) {
    if (c.id === skip) continue;
    const dmg = biteOn(c, spot);
    if (dmg <= 0) continue;
    b.hitCd = BITE_COOLDOWN;
    b.hp = Math.max(0, b.hp - dmg);
    w.events.push({ type: 'boss', what: 'hit' }, { type: 'bite', by: c.id, target: -1, x: spot.x, y: spot.y });
    c.mood = 'bite';
    c.moodT = 0.3;
    if (b.hp <= 0) defeat(w, b);
    return;
  }
}

/** A sister bumps a boss body like you do. */
function sistersOff(w: World, b: Boss): void {
  for (const c of w.cells) {
    if (!c.ally || c.dead) continue;
    const d = Math.hypot(c.x - b.x, c.y - b.y) || 1;
    const min = b.r * 0.85 + c.r * 0.9;
    if (d < min) {
      c.x = b.x + ((c.x - b.x) / d) * min;
      c.y = b.y + ((c.y - b.y) / d) * min;
    }
  }
}

/** Hits a colony member with a boss part: a heart off and thrown away from (fx, fy). */
function grab(w: World, c: Cell, fx: number, fy: number, cause: string): void {
  if (!damage(w, c, 1, fx, fy, cause, false)) return;
  const d = Math.hypot(c.x - fx, c.y - fy) || 1;
  c.ex += ((c.x - fx) / d) * c.r * 6;
  c.ey += ((c.y - fy) / d) * c.r * 6;
}

// --- Hydra -------------------------------------------------------------------------------------

export function hydraArms(def: HydraDef, r: number): Boss['arms'] {
  return Array.from({ length: def.tentacles }, (_, i) => {
    const base = (i / def.tentacles) * Math.PI * 2 + Math.PI / 2;
    return { base, angle: base, len: def.reach * r, state: 'rest' as const, t: 0 };
  });
}

export const armRadius = (b: Boss): number => b.r * 0.16;

/** World base and tip of arm i. */
export function armLine(b: Boss, i: number): { base: Pt; tip: Pt } {
  const a = b.arms[i]!;
  const base = { x: b.x + Math.cos(a.angle) * b.r * 0.85, y: b.y + Math.sin(a.angle) * b.r * 0.85 };
  const len = a.state === 'curled' ? a.len * 0.22 : a.len;
  return { base, tip: { x: base.x + Math.cos(a.angle) * len, y: base.y + Math.sin(a.angle) * len } };
}

export function stepHydra(w: World, b: Boss, dt: number): void {
  const def = hydraOf(b);
  if (b.pose === 'defeated') return;
  const p = w.player;
  const arc = def.arc ?? 0.7;
  const armR = armRadius(b);
  // clouds curl the arms they touch
  for (let i = 0; i < b.arms.length; i++) {
    const a = b.arms[i]!;
    if (a.state === 'curled') {
      a.t += dt;
      if (a.t >= def.curl) {
        Object.assign(a, { state: 'rest', t: 0, angle: a.base });
        w.events.push({ type: 'boss', what: 'uncurl' });
        if (b.pose === 'curled') setPose(w, b, 'idle');
      }
      continue;
    }
    const { base, tip } = armLine(b, i);
    if (w.clouds.some((cl) => segDist(cl, base, tip) < cl.r + armR)) {
      if (a.state === 'sweep') b.armNow = -1;
      Object.assign(a, { state: 'curled', t: 0 });
      w.events.push({ type: 'boss', what: 'curl' });
    }
  }
  const curled = b.arms.every((a) => a.state === 'curled');
  if (curled && b.pose !== 'curled') {
    // every arm curled: a fixed window to bite the body, then they all uncurl together
    setPose(w, b, 'curled');
    for (const a of b.arms) a.t = def.curl - (def.cycle.open ?? 7);
  }
  if (b.pose === 'curled') {
    colonyBites(w, b, { x: b.x, y: b.y, r: b.r });
  } else if (b.pose === 'sweeping') {
    const a = b.armNow >= 0 ? b.arms[b.armNow] : undefined;
    if (!a || a.state !== 'sweep') {
      b.armNow = -1;
      setPose(w, b, 'idle');
    } else {
      a.t += dt;
      a.angle = a.base + arc * Math.sin((2 * Math.PI * a.t) / def.cycle.sweep);
      const { base, tip } = armLine(b, b.armNow);
      for (const c of [p, ...w.cells.filter((q) => q.ally && !q.dead)]) {
        if (segDist(c, base, tip) < c.r * 0.9 + armR) grab(w, c, b.x, b.y, 'arm:hydra');
      }
      if (a.t >= def.cycle.sweep) {
        Object.assign(a, { state: 'rest', t: 0, angle: a.base });
        b.armNow = -1;
        setPose(w, b, 'idle');
      }
    }
  } else if (b.poseT >= def.cycle.rest) {
    // the next resting arm round the body takes its turn (zones in turns: learnable)
    let best = -1;
    for (let k = 1; k <= b.arms.length; k++) {
      const i = (b.sweeps + k) % b.arms.length;
      if (b.arms[i]!.state === 'rest') {
        best = i;
        break;
      }
    }
    if (best >= 0) {
      b.armNow = best;
      b.sweeps = best;
      Object.assign(b.arms[best]!, { state: 'sweep', t: 0 });
      setPose(w, b, 'sweeping');
      w.events.push({ type: 'boss', what: 'sweep' });
    }
  }
  // rooted to the ice: it sways but stays put
  b.angle = Math.sin(w.t * 0.4) * 0.1;
  bodyContact(w, b);
  sistersOff(w, b);
}

// --- Big Daff ----------------------------------------------------------------------------------

export const daffHead = (b: Boss) => ({ x: b.x + Math.cos(b.angle) * b.r * 0.95, y: b.y + Math.sin(b.angle) * b.r * 0.95, r: b.r * 0.45 });
export const daffBack = (b: Boss) => ({ x: b.x - Math.cos(b.angle) * b.r * 0.85, y: b.y - Math.sin(b.angle) * b.r * 0.85, r: b.r * 0.45 });
export const DAFF_CONE = 1.05;

/** The colony member Daff watches: the nearest in front of its head, else the nearest. */
function pickWatch(w: World, b: Boss): number {
  const head = daffHead(b);
  const members = [w.player, ...w.cells.filter((c) => c.ally && !c.dead && c.focus === 'in')];
  let best: Cell | null = null;
  let bestD = Infinity;
  let anyFront = false;
  for (const c of members) {
    const ang = Math.atan2(c.y - b.y, c.x - b.x);
    const front = Math.abs(Math.atan2(Math.sin(ang - b.angle), Math.cos(ang - b.angle))) < Math.PI / 2;
    const d = Math.hypot(c.x - head.x, c.y - head.y);
    if ((front && !anyFront) || (front === anyFront && d < bestD)) {
      anyFront = anyFront || front;
      bestD = d;
      best = c;
    }
  }
  return best?.id ?? 0;
}

function turnTo(b: Boss, q: Pt, rate: number, dt: number): void {
  const want = Math.atan2(q.y - b.y, q.x - b.x);
  const diff = Math.atan2(Math.sin(want - b.angle), Math.cos(want - b.angle));
  b.angle += Math.max(-rate * dt, Math.min(rate * dt, diff));
}

export function stepDaff(w: World, b: Boss, dt: number): void {
  const def = daffOf(b);
  const R = radiusAtStep(w.sizeStep);
  stepWaves(w, b, dt);
  if (b.pose === 'defeated') return;
  b.watchT -= dt;
  if (b.watchT <= 0 && b.pose !== 'jumping') {
    const t = pickWatch(w, b);
    if (t !== b.target) w.events.push({ type: 'boss', what: 'watch' });
    b.target = t;
    b.watchT = def.cycle.watch ?? 3;
  }
  const q = memberById(w, b.target) ?? w.player;
  if (!memberById(w, b.target)) b.target = 0;
  const turn = def.turn ?? 0.8;
  const head = daffHead(b);
  if (b.pose === 'idle') {
    turnTo(b, q, turn, dt);
    if (b.poseT >= def.cycle.idle) {
      if (b.sweeps >= (def.cycle.jumpEvery ?? 3)) {
        b.sweeps = 0;
        const d = Math.hypot(b.x - q.x, b.y - q.y) || 1;
        let tx = q.x + ((b.x - q.x) / d) * b.r * 1.9;
        let ty = q.y + ((b.y - q.y) / d) * b.r * 1.9;
        const dc = Math.hypot(tx, ty);
        const lim = w.dropR - b.r * 1.05;
        if (dc > lim) {
          tx = (tx / dc) * lim;
          ty = (ty / dc) * lim;
        }
        b.jump = { fx: b.x, fy: b.y, tx, ty };
        setPose(w, b, 'jumping');
        w.events.push({ type: 'boss', what: 'jump' });
      } else {
        setPose(w, b, 'sweeping');
        w.events.push({ type: 'boss', what: 'sweep' });
      }
    }
  } else if (b.pose === 'sweeping') {
    turnTo(b, q, turn * 0.35, dt);
    sweepPull(w, b, dt);
    if (b.poseT >= def.cycle.sweep) {
      b.sweeps += 1;
      setPose(w, b, 'idle');
    }
  } else if (b.pose === 'jumping' && b.jump) {
    const u = Math.min(1, b.poseT / def.cycle.jump);
    const e = u * u * (3 - 2 * u);
    b.x = b.jump.fx + (b.jump.tx - b.jump.fx) * e;
    b.y = b.jump.fy + (b.jump.ty - b.jump.fy) * e;
    turnTo(b, q, turn * 2, dt);
    if (u >= 1) {
      b.jump = null;
      b.waves.push({ x: b.x, y: b.y, r: b.r * 0.9, rEnd: b.r * 3.5, band: R * 2.5, speed: R * 10, push: R * 4 });
      for (const c of [w.player, ...w.cells.filter((x) => x.ally && !x.dead)]) {
        if (Math.hypot(c.x - b.x, c.y - b.y) < b.r * 1.3 + c.r) grab(w, c, b.x, b.y, 'land:daff');
      }
      setPose(w, b, 'idle');
      w.events.push({ type: 'boss', what: 'land' });
    }
    return;
  }
  // its head hurts; its back takes bites from anyone it is not watching
  for (const c of [w.player, ...w.cells.filter((x) => x.ally && !x.dead)]) {
    if (Math.hypot(c.x - head.x, c.y - head.y) < head.r + c.r * 0.8) grab(w, c, head.x, head.y, 'head:daff');
  }
  if (b.pose === 'sweeping') colonyBites(w, b, daffBack(b), b.target); // its legs are busy: the back is open
  bodyContact(w, b);
  sistersOff(w, b);
}

/** Its legs beat a current towards the head (a cone ahead, like Whirly's pull), eating food that reaches the head. */
function sweepPull(w: World, b: Boss, dt: number): void {
  const def = daffOf(b);
  const head = daffHead(b);
  const reach = def.pull.reach * b.r;
  const R = radiusAtStep(w.sizeStep);
  const things: { x: number; y: number; ex: number; ey: number }[] = [w.player, ...w.cells.filter((c) => c.focus !== 'below' && !c.dead), ...w.food];
  for (const t of things) {
    const d = Math.hypot(head.x - t.x, head.y - t.y) || 1;
    if (d > reach) continue;
    const ahead = ((t.x - head.x) * Math.cos(b.angle) + (t.y - head.y) * Math.sin(b.angle)) / d;
    if (ahead < Math.cos(DAFF_CONE) && d > head.r) continue;
    const speed = def.pull.strength * R * (1 - d / reach) ** 0.7;
    t.ex += ((head.x - t.x) / d) * speed * EXT_DRAG * dt;
    t.ey += ((head.y - t.y) / d) * speed * EXT_DRAG * dt;
  }
  w.food = w.food.filter((f) => Math.hypot(f.x - head.x, f.y - head.y) > head.r + f.r);
}
