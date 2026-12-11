import { FOE, MOVE, px, TILE } from './constants';
import { foeContact, foeStrike, spawnShot } from './combat';
import { killFoe } from './damage';
import { SPECIES } from './foes';
import { stepGnash } from './gnash';
import { centerX, centerY, isPlatform, moveBody, tileAt } from './physics';
import { withFoeNote } from './progress';
import { isSolidTile } from './rooms/legend';
import { allyDown } from './shadows';
import type { Body, Foe, World } from './state';

/** What one foe sees this step. */
export interface FoeCtx {
  readonly w: World;
  readonly foe: Foe;
  readonly tgt: Body | null;
  readonly dx: number;
  readonly dy: number;
  readonly dt: number;
  readonly speed: number;
}

const ACTIVE_RANGE = px(900);

export function stepFoes(w: World, dt: number): void {
  for (const foe of w.foes) if (foe.hp > 0) stepFoe(w, foe, dt);
  const a = w.ally?.foe;
  if (a && a.hp > 0) stepFoe(w, a, dt);
  w.foes = w.foes.filter((f) => f.hp > 0);
}

function stepFoe(w: World, foe: Foe, dt: number): void {
  const fb = w.flint.body;
  if (!foe.ally && Math.abs(centerX(foe.body) - centerX(fb)) + Math.abs(centerY(foe.body) - centerY(fb)) > ACTIVE_RANGE) return;
  foe.flash = Math.max(0, foe.flash - dt);
  foe.cooldown -= dt;
  if (burnTick(w, foe, dt)) return;
  if (!foe.ally && !foe.awake) wake(w, foe);
  const tgt = foe.awake ? targetOf(w, foe) : null;
  const c: FoeCtx = {
    w, foe, tgt, dt, speed: SPECIES[foe.species].speed * foe.speedMul,
    dx: tgt ? centerX(tgt) - centerX(foe.body) : 0, dy: tgt ? centerY(tgt) - centerY(foe.body) : 0,
  };
  if (foe.stun > 0) {
    foe.stun -= dt;
    foe.body.vx *= 0.85;
  } else if (foe.ally && !tgt) follow(c);
  else BRAINS[foe.species](c);
  physics(w, foe, dt);
}

function burnTick(w: World, foe: Foe, dt: number): boolean {
  if (foe.burn.t <= 0) return false;
  foe.burn.t -= dt;
  foe.hp -= foe.burn.dps * dt;
  if (foe.hp > 0) return false;
  if (foe.ally) allyDown(w);
  else killFoe(w, foe);
  return true;
}

function wake(w: World, foe: Foe): void {
  const fb = w.flint.body;
  const dist = Math.hypot(centerX(fb) - centerX(foe.body), centerY(fb) - centerY(foe.body));
  if (w.room !== foe.room && dist > px(120)) return;
  if (dist > FOE.wake * 2) return;
  foe.awake = true;
  if (!foe.seenCounted) {
    foe.seenCounted = true;
    w.profile = withFoeNote(w.profile, foe.species, 'seen');
  }
}

/** Hostile foes go for Flint, or for his shadow when it is close (Brave draws them). */
function targetOf(w: World, foe: Foe): Body | null {
  if (foe.ally) return allyTarget(w, foe);
  if (w.dying > 0) return null;
  const a = w.ally?.foe;
  const fb = w.flint.body;
  if (!a || a.hp <= 0) return fb;
  const da = Math.abs(centerX(a.body) - centerX(foe.body));
  const df = Math.abs(centerX(fb) - centerX(foe.body));
  return da < px(140) && (a.traits.includes('Brave') || da < df * 0.6) ? a.body : fb;
}

function allyTarget(w: World, ally: Foe): Body | null {
  const fb = w.flint.body;
  let best: Foe | null = null;
  let bestD = Infinity;
  for (const f of w.foes) {
    if (f.hp <= 0 || !f.awake) continue;
    const dFlint = Math.abs(centerX(f.body) - centerX(fb)) + Math.abs(centerY(f.body) - centerY(fb));
    const d = Math.abs(centerX(f.body) - centerX(ally.body)) + Math.abs(centerY(f.body) - centerY(ally.body));
    if (dFlint < px(220) && d < px(320) && d < bestD) {
      best = f;
      bestD = d;
    }
  }
  return best?.body ?? null;
}

/** A bound shadow with nothing to fight trails Flint, and catches up through walls if left behind. */
function follow(c: FoeCtx): void {
  const { foe, w } = c;
  const fb = w.flint.body;
  const dx = centerX(fb) - w.flint.facing * px(26) - centerX(foe.body);
  const dy = centerY(fb) - centerY(foe.body);
  foe.state = 'idle';
  if (Math.abs(dx) > px(280) || Math.abs(dy) > px(140)) {
    foe.body.x = centerX(fb) - w.flint.facing * px(20) - foe.body.w / 2;
    foe.body.y = fb.y + fb.h - foe.body.h - (SPECIES[foe.species].flying ? px(30) : 0);
    foe.body.vx = foe.body.vy = 0;
    return;
  }
  face(foe, dx);
  foe.body.vx = Math.abs(dx) > px(10) ? Math.sign(dx) * c.speed * 1.2 : 0;
  if (SPECIES[foe.species].flying) foe.body.vy = Math.sign(dy - px(30)) * Math.min(c.speed, Math.abs(dy - px(30)) * 4);
}

export function face(foe: Foe, dx: number): void {
  if (Math.abs(dx) > 1) foe.facing = dx > 0 ? 1 : -1;
}

export function windup(foe: Foe, move: string, t: number): void {
  foe.state = 'windup';
  foe.move = move;
  foe.t = Math.max(FOE.minWindup, t);
  foe.body.vx = 0;
}

function recover(foe: Foe, t: number): void {
  foe.state = 'recover';
  foe.t = t;
  foe.body.vx = 0;
}

/** True when the ground goes on ahead (walkers don't step off ledges by themselves). */
function groundAhead(w: World, foe: Foe): boolean {
  const b = foe.body;
  const x = foe.facing > 0 ? b.x + b.w + 2 : b.x - 2;
  const tx = Math.floor(x / TILE);
  const ty = Math.floor((b.y + b.h + 1) / TILE);
  return [0, 1].some((k) => isSolidTile(tileAt(w.grid, tx, ty + k)) || isPlatform(w.grid, tx, ty + k));
}

function walk(c: FoeCtx, dir: number, speed: number): void {
  const b = c.foe.body;
  face(c.foe, dir);
  b.vx = c.foe.ally || c.dy > px(20) || groundAhead(c.w, c.foe) ? Math.sign(dir) * speed : 0;
  c.foe.state = 'move';
  if (b.onGround && b.vx !== 0 && wallAhead(c.w, c.foe)) b.vy = -px(340);
}

/** A wall right in front at body height (walkers hop it). */
function wallAhead(w: World, foe: Foe): boolean {
  const b = foe.body;
  const x = foe.facing > 0 ? b.x + b.w + 1 : b.x - 1;
  return isSolidTile(tileAt(w.grid, Math.floor(x / TILE), Math.floor((b.y + b.h - 1) / TILE)));
}

function rat(c: FoeCtx): void {
  const { foe, dt } = c;
  if (foe.state === 'windup' || foe.state === 'act' || foe.state === 'recover') foe.t -= dt;
  if (foe.state === 'windup') {
    if (foe.t <= 0) Object.assign(foe, { state: 'act', count: 3, t: 0 });
  } else if (foe.state === 'act') {
    if (foe.t <= 0 && foe.count > 0) {
      foeStrike(c.w, foe, px(22), px(18), 6, 0.1);
      foe.count -= 1;
      foe.t = 0.25;
    } else if (foe.t <= 0) recover(foe, 0.6);
  } else if (foe.state === 'recover') {
    if (foe.t <= 0) Object.assign(foe, { state: 'move', cooldown: 0.5 });
  } else if (!c.tgt) patrol(c);
  else if (Math.abs(c.dx) > px(24) || Math.abs(c.dy) > px(30)) walk(c, c.dx, c.speed);
  else {
    face(foe, c.dx);
    foe.body.vx = 0;
    if (foe.cooldown <= 0) windup(foe, 'combo', 0.4);
  }
}

function patrol(c: FoeCtx): void {
  const { foe } = c;
  if (Math.abs(centerX(foe.body) - foe.homeX) > px(40) || !groundAhead(c.w, foe)) foe.facing = centerX(foe.body) > foe.homeX ? -1 : 1;
  foe.body.vx = foe.facing * c.speed * 0.35;
}

function toad(c: FoeCtx): void {
  const { foe, dt } = c;
  if (foe.state !== 'idle' && foe.state !== 'move') foe.t -= dt;
  if (foe.state === 'windup') {
    if (foe.t > 0) return;
    if (foe.move === 'tongue') {
      foeStrike(c.w, foe, px(48), px(10), 8, 0.15);
      return recover(foe, 0.9);
    }
    foe.state = 'act';
    foe.t = 0;
    foe.body.vy = -px(340);
    foe.body.vx = Math.max(-px(190), Math.min(px(190), c.dx / 0.5));
  } else if (foe.state === 'act') {
    foeContact(c.w, foe, 10);
    if (foe.t < -0.12 && foe.body.onGround) landToad(c);
  } else if (foe.state === 'recover') {
    if (foe.t <= 0) Object.assign(foe, { state: 'move', cooldown: 0.4 });
  } else if (!c.tgt) patrol(c);
  else if (Math.abs(c.dx) < px(150) && Math.abs(c.dy) < px(60) && foe.cooldown <= 0) {
    face(foe, c.dx);
    foe.count = foe.elite ? 3 : 2;
    windup(foe, 'leap', 0.4);
  } else walk(c, c.dx, c.speed);
}

function landToad(c: FoeCtx): void {
  const { foe, w } = c;
  foe.body.vx = 0;
  foe.count -= 1;
  if (foe.elite && Math.abs(c.dx) < px(80) && w.flint.body.onGround) foeStrike(w, foe, px(40), px(8), 6, 0.05);
  face(foe, c.dx);
  if (foe.count > 0) windup(foe, 'leap', 0.35);
  else if (Math.abs(c.dx) < px(56)) windup(foe, 'tongue', 0.45);
  else recover(foe, 0.8);
}

function bat(c: FoeCtx): void {
  const { foe, dt } = c;
  const b = foe.body;
  const homeX = foe.ally ? centerX(c.w.flint.body) : foe.homeX;
  const homeY = foe.ally ? c.w.flint.body.y - px(24) : foe.homeY - b.h / 2;
  if (foe.state === 'windup') {
    foe.t -= dt;
    b.vx = b.vy = 0;
    if (foe.t <= 0) Object.assign(foe, { state: 'act', t: 1 });
  } else if (foe.state === 'act') {
    foe.t -= dt;
    const ax = foe.aimX - centerX(b);
    const ay = foe.aimY - centerY(b);
    const d = Math.hypot(ax, ay) || 1;
    b.vx = (ax / d) * px(210);
    b.vy = (ay / d) * px(210);
    face(foe, ax);
    foeContact(c.w, foe, 6);
    if (d < px(6) || foe.t <= 0) Object.assign(foe, { state: 'recover', t: 3.6 });
  } else if (foe.state === 'recover' && foe.t > 2) {
    foe.t -= dt;
    b.vx = Math.sin(foe.t * 9) * px(40);
    b.vy = 0;
  } else if (foe.state === 'recover') {
    foe.t -= dt;
    const ax = homeX - centerX(b);
    const ay = homeY - centerY(b);
    const d = Math.hypot(ax, ay) || 1;
    b.vx = (ax / d) * px(120);
    b.vy = (ay / d) * px(120);
    if (d < px(5) || foe.t <= 0) Object.assign(foe, { state: 'idle', cooldown: 1.1 });
  } else {
    b.vx = b.vy = 0;
    if (c.tgt && foe.cooldown <= 0 && Math.abs(c.dx) < px(160) && c.dy > -px(80) && c.dy < px(330)) {
      foe.aimX = centerX(c.tgt) + Math.sign(c.dx || 1) * px(36);
      foe.aimY = centerY(c.tgt);
      windup(foe, 'swoop', 0.4);
    }
  }
}

function newt(c: FoeCtx): void {
  const { foe, dt } = c;
  if (foe.state === 'windup' || foe.state === 'recover') foe.t -= dt;
  if (foe.state === 'windup') {
    if (foe.t > 0) return;
    const T = 0.7;
    const g = px(600);
    spawnShot(c.w, {
      owner: foe.ally ? 'ally' : 'foe', kind: 'glob', x: centerX(foe.body), y: foe.body.y, vx: c.dx / T, vy: (c.dy - 0.5 * g * T * T) / T,
      gravity: g, r: px(4), dmg: 9 * foe.dmgMul, life: 2, spell: null, burn: 0, fire: foe.elite && !foe.ally,
    });
    recover(foe, 1.1);
  } else if (foe.state === 'recover') {
    if (foe.t <= 0) Object.assign(foe, { state: 'move', cooldown: 0.3 });
  } else if (!c.tgt) patrol(c);
  else if (Math.abs(c.dx) < px(90)) walk(c, -c.dx, c.speed);
  else if (Math.abs(c.dx) > px(170)) walk(c, c.dx, c.speed);
  else {
    face(foe, c.dx);
    foe.body.vx = 0;
    if (foe.cooldown <= 0) windup(foe, 'spit', 0.5);
  }
}

const BRAINS: Readonly<Record<Foe['species'], (c: FoeCtx) => void>> = { rat, toad, bat, newt, gnash: stepGnash };

function physics(w: World, foe: Foe, dt: number): void {
  const b = foe.body;
  if (SPECIES[foe.species].flying) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    return;
  }
  b.vy = Math.min(b.vy + MOVE.gravity * dt, MOVE.fallCap);
  moveBody(w.grid, b, dt, false);
}
