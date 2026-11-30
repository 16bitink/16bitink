import type { MossyDef, ZoeDef } from '../level/types';
import { bodyContact, defeat, setPose, weakContact } from './boss';
import { damage } from './combat';
import { EXT_DRAG, radiusAtStep } from './constants';
import type { Boss, World } from './state';

/**
 * Chapter 2 and 3 bosses (boss.ts dispatches here; Whirly stays in boss.ts).
 *
 * Captain Zoe (crab larva): idle = turns to aim at you; charging = runs in a
 * straight line (the current along its track speeds or slows it); ramming a
 * sand grain makes it dizzy: its tail can be bitten. The drop's edge only
 * stops it. Its spiked helmet hurts while it charges.
 *
 * Mossy (tardigrade): walks its path, stamping (ring waves); stops to slurp
 * with its mouth tube (a cone pull that swallows food and small cells, the
 * tube's tip hurts). A Shock that reaches it mid-slurp makes it cough; enough
 * coughs and it curls into a tun (beaten).
 */

const zoeOf = (b: Boss): ZoeDef => b.def as ZoeDef;
const mossyOf = (b: Boss): MossyDef => b.def as MossyDef;

const turnTo = (b: Boss, x: number, y: number, rate: number, dt: number): void => {
  const want = Math.atan2(y - b.y, x - b.x);
  const diff = Math.atan2(Math.sin(want - b.dir), Math.cos(want - b.dir));
  b.dir += Math.max(-rate * dt, Math.min(rate * dt, diff));
  b.angle = b.dir;
};

/** Zoe's tail (bite it while dizzy). */
export const tailOf = (b: Boss) => ({ x: b.x - Math.cos(b.dir) * b.r * 0.85, y: b.y - Math.sin(b.dir) * b.r * 0.85, r: b.r * 0.45 });
/** Zoe's helmet (the front that hurts while charging). */
export const helmetOf = (b: Boss) => ({ x: b.x + Math.cos(b.dir) * b.r * 0.7, y: b.y + Math.sin(b.dir) * b.r * 0.7, r: b.r * 0.65 });

export const ZOE_TURN = 1.6;

export function stepZoe(w: World, b: Boss, dt: number): void {
  const def = zoeOf(b);
  const p = w.player;
  const R = radiusAtStep(w.sizeStep);
  if (b.pose === 'defeated') return;
  if (b.pose === 'idle') {
    turnTo(b, p.x, p.y, ZOE_TURN, dt);
    if (b.poseT >= def.cycle.idle) {
      setPose(w, b, 'charging');
      w.events.push({ type: 'boss', what: 'charge' });
    }
  } else if (b.pose === 'charging') {
    const ux = Math.cos(b.dir);
    const uy = Math.sin(b.dir);
    const v = Math.max(def.speed * 0.4, def.speed * R + (w.flow.x * ux + w.flow.y * uy)) ;
    b.x += ux * v * dt;
    b.y += uy * v * dt;
    // a sand grain in the way: crash, dizzy
    for (const wd of w.weeds) {
      if (wd.kind !== 'sand' && wd.kind !== 'ice') continue;
      const c = wd.points[0]!;
      const d = Math.hypot(b.x - c.x, b.y - c.y) || 1;
      const min = b.r * 0.75 + wd.r;
      if (d < min) {
        b.x = c.x + ((b.x - c.x) / d) * min;
        b.y = c.y + ((b.y - c.y) / d) * min;
        setPose(w, b, 'dizzy');
        w.events.push({ type: 'boss', what: 'ram' });
        break;
      }
    }
    const dc = Math.hypot(b.x, b.y);
    if (b.pose === 'charging' && dc > w.dropR - b.r * 0.8) {
      b.x = (b.x / dc) * (w.dropR - b.r * 0.8);
      b.y = (b.y / dc) * (w.dropR - b.r * 0.8);
      setPose(w, b, 'idle');
    } else if (b.pose === 'charging' && b.poseT >= (def.cycle.charge ?? 5)) setPose(w, b, 'idle');
    if (b.pose === 'charging') {
      const h = helmetOf(b);
      if (Math.hypot(p.x - h.x, p.y - h.y) < h.r + p.r * 0.8 && damage(w, p, 1, h.x, h.y, 'helmet:zoe', false)) {
        const side = (p.x - b.x) * -uy + (p.y - b.y) * ux >= 0 ? 1 : -1;
        p.ex += (-uy * side * 6 + ux * 3) * p.r;
        p.ey += (ux * side * 6 + uy * 3) * p.r;
      }
      for (const c of w.cells) {
        if (c.dead || c.focus !== 'in') continue;
        const d = Math.hypot(c.x - h.x, c.y - h.y);
        if (d < h.r + c.r) {
          c.ex += ((c.x - h.x) / (d || 1)) * c.r * 5;
          c.ey += ((c.y - h.y) / (d || 1)) * c.r * 5;
        }
      }
    }
  } else if (b.pose === 'dizzy') {
    b.angle = b.dir + Math.sin(w.t * 9) * 0.12;
    weakContact(w, b, tailOf(b));
    if (b.pose === 'dizzy' && b.poseT >= def.cycle.dizzy) setPose(w, b, 'idle');
  }
  bodyContact(w, b);
}

// --- Mossy -----------------------------------------------------------------------------

/** Mossy's mouth-tube tip and its slurp reach. */
export const tubeOf = (b: Boss) => ({ x: b.x + Math.cos(b.dir) * b.r * 1.05, y: b.y + Math.sin(b.dir) * b.r * 1.05, r: b.r * 0.3 });
export const SLURP_CONE = 0.9;

export function stepMossy(w: World, b: Boss, dt: number): void {
  const def = mossyOf(b);
  const p = w.player;
  const R = radiusAtStep(w.sizeStep);
  stepWaves(w, b, dt);
  if (b.pose === 'tun') return;
  if (b.pose === 'walking') {
    const path = def.path.length ? def.path : [{ x: def.x, y: def.y }];
    const at = path[b.pathI % path.length]!;
    if (Math.hypot(at.x - b.x, at.y - b.y) < b.r * 0.4) b.pathI = (b.pathI + 1) % path.length;
    turnTo(b, at.x, at.y, 1.2, dt);
    const v = def.speed * R;
    b.x += Math.cos(b.dir) * v * dt;
    b.y += Math.sin(b.dir) * v * dt;
    b.stompT -= dt;
    if (b.stompT <= 0) {
      b.stompT = def.cycle.stomp ?? 3.5;
      b.waves.push({ x: b.x, y: b.y, r: b.r * 0.9, rEnd: b.r * 4, band: R * 2.5, speed: R * 9, push: R * 3.5 });
      w.events.push({ type: 'boss', what: 'stomp' });
      if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.25 + p.r) damage(w, p, 1, b.x, b.y, 'stomp:mossy', false);
    }
    if (b.poseT >= def.cycle.walk) {
      setPose(w, b, 'slurping');
      w.events.push({ type: 'boss', what: 'slurp' });
    }
  } else if (b.pose === 'slurping') {
    turnTo(b, p.x, p.y, 0.7, dt);
    slurp(w, b, dt);
    if (b.pose === 'slurping' && b.poseT >= def.cycle.slurp) setPose(w, b, 'walking');
  } else if (b.pose === 'coughing') {
    if (b.poseT >= (def.cycle.cough ?? 2)) setPose(w, b, 'walking');
  }
  bodyContact(w, b);
}

function slurp(w: World, b: Boss, dt: number): void {
  const def = mossyOf(b);
  const tube = tubeOf(b);
  const reach = def.pull.reach * b.r;
  const R = radiusAtStep(w.sizeStep);
  const things: { x: number; y: number; ex: number; ey: number }[] = [w.player, ...w.cells.filter((c) => c.focus !== 'below' && !c.dead), ...w.food];
  for (const t of things) {
    const d = Math.hypot(tube.x - t.x, tube.y - t.y) || 1;
    if (d > reach) continue;
    const ahead = ((t.x - tube.x) * Math.cos(b.dir) + (t.y - tube.y) * Math.sin(b.dir)) / d;
    if (ahead < Math.cos(SLURP_CONE) && d > tube.r) continue;
    const speed = def.pull.strength * R * (1 - d / reach) ** 0.7;
    t.ex += ((tube.x - t.x) / d) * speed * EXT_DRAG * dt;
    t.ey += ((tube.y - t.y) / d) * speed * EXT_DRAG * dt;
  }
  w.food = w.food.filter((f) => Math.hypot(f.x - tube.x, f.y - tube.y) > tube.r + f.r);
  for (const c of w.cells) {
    if (!c.dead && c.focus !== 'below' && c.r < b.r * 0.5 && Math.hypot(c.x - tube.x, c.y - tube.y) < tube.r + c.r * 0.5) c.dead = true;
  }
  const p = w.player;
  if (Math.hypot(p.x - tube.x, p.y - tube.y) < tube.r + p.r * 0.8 && damage(w, p, 1, tube.x, tube.y, 'tube:mossy', false)) {
    const d = Math.hypot(p.x - b.x, p.y - b.y) || 1;
    p.ex += ((p.x - b.x) / d) * p.r * 7;
    p.ey += ((p.y - b.y) / d) * p.r * 7;
  }
}

export function stepWaves(w: World, b: Boss, dt: number): void {
  const k = 1 - Math.exp(-8 * dt);
  for (const wv of b.waves) {
    wv.r += wv.speed * dt;
    const shove = (t: { x: number; y: number; ex: number; ey: number }): void => {
      const d = Math.hypot(t.x - wv.x, t.y - wv.y) || 1;
      const behind = wv.r - d;
      if (behind < 0 || behind > wv.band) return;
      const along = (t.ex * (t.x - wv.x) + t.ey * (t.y - wv.y)) / d;
      if (along < wv.push) {
        t.ex += ((t.x - wv.x) / d) * (wv.push - along) * k;
        t.ey += ((t.y - wv.y) / d) * (wv.push - along) * k;
      }
    };
    shove(w.player);
    for (const c of w.cells) if (!c.dead && c.focus !== 'below' && !c.home) shove(c);
  }
  b.waves = b.waves.filter((wv) => wv.r < wv.rEnd);
}

/** The player pressed Shock with this zap radius (wu): Mossy mid-slurp within reach coughs. */
export function shockBoss(w: World, reach: number): void {
  const b = w.boss;
  if (!b || b.def.kind !== 'mossy' || b.pose !== 'slurping' || b.focus !== 'in' || b.rise > 0) return;
  const p = w.player;
  if (Math.hypot(p.x - b.x, p.y - b.y) - b.r > reach) return;
  b.coughs += 1;
  b.hp = Math.max(0, mossyOf(b).coughs - b.coughs);
  w.events.push({ type: 'boss', what: 'cough' }, { type: 'boss', what: 'hit' });
  if (b.coughs >= mossyOf(b).coughs) {
    defeat(w, b, 'tun');
    w.events.push({ type: 'boss', what: 'tun' });
  } else setPose(w, b, 'coughing');
}
