import type { RainTwist } from '../level/types';
import { statsOf } from './body';
import { EXT_DRAG, POLLEN_LIFE, POLLEN_R, RAIN, VIEW_RADII, radiusAtStep } from './constants';
import type { Food, Wave, World } from './state';
import { SIGHT_SCREEN, sightOf } from './sight';

/**
 * Rain. A raindrop is ~2 mm: dozens of screens at this scale, so it never
 * lands on screen. Each drop: a telegraph (warn) from the impact side, then
 * one crest, an arc of a huge circle round the impact, sweeping the whole
 * drop. Inside the band trailing the crest everything takes its push; small
 * cells tumble (stunned, spinning); pollen grains ride in on the crest and
 * are let go on screen, in its wake. One wave at a time.
 */

const DEFAULT_POLLEN = 3;

export const rainOf = (w: World): RainTwist | null => (w.level.twists ?? []).find((t): t is RainTwist => t.kind === 'rain') ?? null;

/** The first telegraph comes early, so the level's twist shows itself. */
export function firstRain(tw: RainTwist | null, rng: () => number): number {
  return tw ? tw.every * (0.25 + rng() * 0.2) : Infinity;
}

const viewRadius = (w: World): number => VIEW_RADII * w.player.r * statsOf(w.player.design).view;

/** How far from p, along unit d, the drop's edge is. */
function edgeAlong(p: { x: number; y: number }, dx: number, dy: number, R: number): number {
  const b = p.x * dx + p.y * dy;
  const c = p.x * p.x + p.y * p.y - R * R;
  return -b + Math.sqrt(Math.max(0, b * b - c));
}

/** Picks the impact side: a direction with water beyond the screen (so the crest comes in from off screen), else the deepest one. */
function impactSide(w: World, vr: number): { dx: number; dy: number; edge: number } {
  const p = w.player;
  let best = { dx: 1, dy: 0, edge: -1 };
  for (let i = 0; i < 10; i++) {
    const a = w.rng() * Math.PI * 2;
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    const edge = edgeAlong(p, dx, dy, w.dropR);
    if (edge >= RAIN.enter * vr) return { dx, dy, edge };
    if (edge > best.edge) best = { dx, dy, edge };
  }
  return best;
}

function startWarn(w: World, tw: RainTwist): void {
  const R = radiusAtStep(w.sizeStep);
  const vr = viewRadius(w);
  const side = impactSide(w, vr);
  const far = RAIN.far * vr;
  const p = w.player;
  const cx = p.x + side.dx * far;
  const cy = p.y + side.dy * far;
  const band = RAIN.band * R;
  // the crest enters just off the screen, or at the drop's edge when that is nearer
  const r0 = far - Math.min(RAIN.enter * vr, side.edge + band);
  w.wave = {
    id: w.nextId++, phase: 'warn', t: 0, cx, cy, r: r0, rEnd: Math.hypot(cx, cy) + w.dropR + band,
    speed: RAIN.speed * R, band, strength: tw.strength * R, pollen: tw.pollen ?? DEFAULT_POLLEN, hit: new Set(),
  };
  w.events.push({ type: 'rain', what: 'warn', x: p.x + side.dx * vr, y: p.y + side.dy * vr });
}

/** Pollen grains: each rides the crest from off screen and is let go at a point on the desktop screen (half its extent round you), inside the drop. */
function washInPollen(w: World, wv: Wave): void {
  const p = w.player;
  const R = radiusAtStep(w.sizeStep);
  const sight = sightOf(viewRadius(w), SIGHT_SCREEN);
  const placed: { x: number; y: number }[] = [];
  for (let i = 0; i < wv.pollen; i++) {
    for (let k = 0; k < 8; k++) {
      // spread across the screen: stratified sideways, random along the travel
      const sx = (((i + w.rng()) / wv.pollen) * 2 - 1) * sight.halfW * 0.55;
      const sy = (w.rng() * 2 - 1) * sight.halfH * 0.55;
      const q = { x: p.x + sx, y: p.y + sy };
      if (Math.hypot(q.x, q.y) > w.dropR - R * 1.5) continue;
      if (placed.some((o) => Math.hypot(o.x - q.x, o.y - q.y) < R * 2.5)) continue;
      placed.push(q);
      const rel = Math.hypot(q.x - wv.cx, q.y - wv.cy);
      if (rel <= wv.r) continue; // already behind the crest's start: never pop up out of nowhere
      const phi = Math.atan2(q.y - wv.cy, q.x - wv.cx);
      const food: Food = {
        id: w.nextId++, kind: 'pollen', x: wv.cx + Math.cos(phi) * wv.r, y: wv.cy + Math.sin(phi) * wv.r, r: POLLEN_R * R,
        ex: 0, ey: 0, amount: 1, variant: Math.floor(w.rng() * 3), focus: 'in', rise: 0, life: POLLEN_LIFE, step: w.sizeStep,
        ride: { wave: wv.id, phi, rel },
      };
      w.food.push(food);
      break;
    }
  }
}

/** Things in the band behind the crest take its push (along the travel, radial from the impact). */
function pushBand(w: World, wv: Wave, dt: number): void {
  const k = 1 - Math.exp(-RAIN.grip * dt);
  const p = w.player;
  const stunR = RAIN.stunRatio * p.r;
  const shove = (t: { x: number; y: number; ex: number; ey: number }): boolean => {
    const dx = t.x - wv.cx;
    const dy = t.y - wv.cy;
    const d = Math.hypot(dx, dy) || 1;
    const behind = wv.r - d;
    if (behind < 0 || behind > wv.band) return false;
    const nx = dx / d;
    const ny = dy / d;
    const along = t.ex * nx + t.ey * ny;
    // strongest at the crest, easing off across the band
    const want = wv.strength * (1 - 0.4 * (behind / wv.band));
    if (along < want) {
      t.ex += nx * (want - along) * k;
      t.ey += ny * (want - along) * k;
    }
    return true;
  };
  shove(p);
  for (const c of w.cells) {
    if (c.dead || c.focus === 'below' || !shove(c)) continue;
    if (c.focus === 'in' && c.r <= stunR && !wv.hit.has(c.id)) {
      wv.hit.add(c.id);
      c.stun = Math.max(c.stun, RAIN.stun);
      c.spin = (w.rng() < 0.5 ? -1 : 1) * RAIN.spin * (0.7 + 0.6 * w.rng());
      c.mood = 'stunned';
      // a dazed hunter gathers itself before it hunts again: time to escape it, or bite it
      if (c.behaviour === 'hunt' && c.ai === 'chase') Object.assign(c, { ai: 'rest', aiT: RAIN.stun + 1 });
      w.audit.tumbles += 1;
      w.events.push({ type: 'rain', what: 'tumble', x: c.x, y: c.y });
    }
  }
  for (const f of w.food) if (!f.ride && f.focus !== 'below') shove(f);
}

/** Riding pollen stays just behind the crest until its point, then drifts on in the wake. */
function ridePollen(w: World, wv: Wave): void {
  const back = wv.band * 0.3;
  for (const f of w.food) {
    const ride = f.ride;
    if (!ride || ride.wave !== wv.id) continue;
    const at = Math.min(wv.r - back, ride.rel);
    f.x = wv.cx + Math.cos(ride.phi) * at;
    f.y = wv.cy + Math.sin(ride.phi) * at;
    if (at >= ride.rel) {
      f.ride = null;
      f.ex = Math.cos(ride.phi) * wv.strength * 0.5;
      f.ey = Math.sin(ride.phi) * wv.strength * 0.5;
    }
  }
}

/** Tumbling cells spin while dazed; the spin dies with the stun. */
function tumble(w: World, dt: number): void {
  for (const c of w.cells) {
    if (c.spin === 0) continue;
    if (c.stun <= 0) {
      c.spin = 0;
      continue;
    }
    c.angle += c.spin * dt * Math.min(1, c.stun / 0.6);
    c.spin *= Math.exp(-EXT_DRAG * 0.25 * dt);
  }
}

export function stepRain(w: World, dt: number): void {
  const tw = rainOf(w);
  tumble(w, dt);
  if (!tw) return;
  const wv = w.wave;
  if (!wv) {
    if (w.t >= w.rainNext) startWarn(w, tw);
    return;
  }
  wv.t += dt;
  if (wv.phase === 'warn') {
    if (wv.t < RAIN.warn) return;
    wv.phase = 'crest';
    wv.t = 0;
    washInPollen(w, wv);
    const d = Math.hypot(w.player.x - wv.cx, w.player.y - wv.cy) || 1;
    w.events.push({ type: 'rain', what: 'crest', x: w.player.x + ((wv.cx - w.player.x) / d) * viewRadius(w), y: w.player.y + ((wv.cy - w.player.y) / d) * viewRadius(w) });
    // the next drop: the level's rhythm, but never before this crest is gone plus a calm
    const crossing = (wv.rEnd - wv.r) / wv.speed;
    w.rainNext = w.t + Math.max(tw.every * (0.8 + 0.4 * w.rng()) - RAIN.warn, crossing + RAIN.calm);
    return;
  }
  wv.r += wv.speed * dt;
  pushBand(w, wv, dt);
  ridePollen(w, wv);
  if (wv.r >= wv.rEnd) {
    for (const f of w.food) if (f.ride?.wave === wv.id) f.ride = null; // never left hanging
    w.wave = null;
  }
}

/** Pollen still riding outside the drop is not drawn (it is off screen, over the dry glass). */
export const pollenShown = (w: World, f: Food): boolean => !f.ride || Math.hypot(f.x, f.y) < w.dropR - f.r * 0.5;
