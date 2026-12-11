import { HURT, MOVE, px, ROLL, SPIKES, TILE } from './constants';
import { hurtFlint } from './damage';
import { hasAffix } from './items';
import { centerX, isPlatform, moveBody, tileAt, tilesUnder } from './physics';
import { T } from './rooms/legend';
import type { Flint, Input, World } from './state';

/** Presses this step (held now, not held last step). */
export interface Presses {
  readonly jump: boolean;
  readonly roll: boolean;
  readonly call: boolean;
  readonly potion: boolean;
  readonly scroll: boolean;
  readonly spells: readonly boolean[];
}

export function pressesOf(now: Input, prev: Input): Presses {
  return {
    jump: now.jump && !prev.jump,
    roll: now.roll && !prev.roll,
    call: now.call && !prev.call,
    potion: now.potion && !prev.potion,
    scroll: now.scroll && !prev.scroll,
    spells: now.spells.map((s, i) => s && !prev.spells[i]),
  };
}

/** Flint's movement for one step: run, jump (coyote, buffer, double), roll, ladders, hazards. */
export function moveFlint(w: World, input: Input, pr: Presses, dt: number): void {
  const f = w.flint;
  timers(f, dt);
  if (pr.jump) f.buffer = MOVE.buffer;
  const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f.study > 0 || w.circle) {
    f.body.vx = 0;
  } else if (pr.roll) startRoll(f, dir);
  if (f.roll > 0) rollStep(w, f, dt);
  else if (f.onLadder || ladderStart(w, f, input)) ladderStep(w, f, input, dir, dt);
  else runStep(w, f, input, dir, dt);
  hazards(w, f);
}

function timers(f: Flint, dt: number): void {
  f.coyote -= dt;
  f.buffer -= dt;
  f.rollCd -= dt;
  f.invuln -= dt;
  f.dropThrough -= dt;
}

function startRoll(f: Flint, dir: number): void {
  if (f.rollCd > 0 || f.roll > 0 || (!f.body.onGround && f.airRollUsed)) return;
  f.roll = ROLL.time;
  f.rollDir = dir !== 0 ? (dir > 0 ? 1 : -1) : f.facing;
  f.facing = f.rollDir;
  f.airRollUsed = !f.body.onGround;
  f.onLadder = false;
  f.cast = null;
}

function rollStep(w: World, f: Flint, dt: number): void {
  const air = f.airRollUsed;
  f.body.vx = f.rollDir * ROLL.speed;
  if (air) f.body.vy = 0;
  else f.body.vy = Math.min(f.body.vy + MOVE.gravity * dt, MOVE.fallCap);
  moveBody(w.grid, f.body, dt, f.dropThrough > 0);
  f.roll -= dt;
  if (f.roll <= 0) {
    f.roll = 0;
    f.rollCd = ROLL.cooldown;
  }
  if (f.body.onGround) landed(f);
}

function ladderTileAt(w: World, x: number, y: number): boolean {
  return tileAt(w.grid, Math.floor(x / TILE), Math.floor(y / TILE)) === T.LADDER;
}

function ladderStart(w: World, f: Flint, input: Input): boolean {
  const b = f.body;
  const cx = centerX(b);
  const upHere = input.up && ladderTileAt(w, cx, b.y + b.h - 2);
  const downHere = input.down && ladderTileAt(w, cx, b.y + b.h + 2) && !input.jump;
  if (!upHere && !downHere) return false;
  f.onLadder = true;
  b.x = Math.floor(cx / TILE) * TILE + TILE / 2 - b.w / 2;
  if (downHere) b.y += 2;
  return true;
}

function ladderStep(w: World, f: Flint, input: Input, dir: number, dt: number): void {
  const b = f.body;
  b.vx = dir * MOVE.run * 0.6;
  b.vy = input.up ? -MOVE.climb : input.down ? MOVE.climb : 0;
  if (dir !== 0) f.facing = dir > 0 ? 1 : -1;
  moveBody(w.grid, b, dt, b.vy !== 0);
  // A climb step can end a hair inside the floor tile beside the ladder, which would block stepping off.
  const over = (b.y + b.h) % TILE;
  if (b.vy === 0 && dir !== 0 && over > 0 && over <= px(2)) b.y -= over;
  const cx = centerX(b);
  const onIt = ladderTileAt(w, cx, b.y + b.h - 2) || ladderTileAt(w, cx, b.y + b.h / 2);
  if (!onIt) {
    f.onLadder = false;
    if (b.vy < 0 && dir === 0) {
      // Topped out: stand on the ladder's top rung.
      b.y = Math.floor((b.y + b.h) / TILE) * TILE - b.h;
      b.vy = 0;
    }
  } else if (b.onGround && input.down) f.onLadder = false;
  if (f.buffer > 0) {
    f.onLadder = false;
    f.buffer = 0;
    b.vy = -MOVE.jumpV * 0.7;
    f.jumpHeld = true;
  }
  if (!f.onLadder) landed(f);
}

function runStep(w: World, f: Flint, input: Input, dir: number, dt: number): void {
  const b = f.body;
  const speed = MOVE.run * (f.cast ? MOVE.castSlow : 1) * speedBonus(f);
  const target = dir * speed;
  const rate = dir !== 0 ? MOVE.run / MOVE.accelTime : MOVE.run / MOVE.stopTime;
  const knocked = f.invuln > HURT.invuln - 0.15;
  if (!knocked) b.vx = approach(b.vx, target, rate * dt);
  if (dir !== 0 && !f.cast) f.facing = dir > 0 ? 1 : -1;
  if (b.onGround) {
    f.coyote = MOVE.coyote;
    f.airJumps = 1;
    f.airRollUsed = false;
  }
  if (f.buffer > 0) jump(w, f, input);
  if (f.jumpHeld && !input.jump && b.vy < 0) {
    b.vy *= MOVE.jumpCut;
    f.jumpHeld = false;
  }
  if (b.vy >= 0) f.jumpHeld = false;
  b.vy = Math.min(b.vy + MOVE.gravity * dt, MOVE.fallCap);
  const res = moveBody(w.grid, b, dt, f.dropThrough > 0);
  if (res.landed) landed(f);
}

function jump(w: World, f: Flint, input: Input): void {
  const b = f.body;
  if (input.down && b.onGround && standsOnPlatform(w, f)) {
    f.dropThrough = 0.2;
    f.buffer = 0;
    b.onGround = false;
    return;
  }
  if (b.onGround || f.coyote > 0) b.vy = -MOVE.jumpV;
  else if (f.airJumps > 0) {
    b.vy = -MOVE.doubleV;
    f.airJumps -= 1;
  } else return;
  f.coyote = 0;
  f.buffer = 0;
  f.jumpHeld = true;
  b.onGround = false;
}

function standsOnPlatform(w: World, f: Flint): boolean {
  const b = f.body;
  const row = Math.round((b.y + b.h) / TILE);
  const l = Math.floor(b.x / TILE);
  const r = Math.floor((b.x + b.w - 0.01) / TILE);
  for (let tx = l; tx <= r; tx++) if (!isPlatform(w.grid, tx, row)) return false;
  return true;
}

function landed(f: Flint): void {
  f.airJumps = 1;
  f.airRollUsed = false;
}

function speedBonus(f: Flint): number {
  return (f.charm?.def === 'feather' ? 1.1 : 1) * (1 + 0.06 * hasAffix([f.wand, f.robe, f.charm], 'fleet'));
}

const approach = (v: number, target: number, step: number): number => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

/** Spikes hurt and bounce; a crumbling floor gives way after a moment underfoot. */
function hazards(w: World, f: Flint): void {
  const b = f.body;
  if (tilesUnder(w.grid, b.x + 1, b.y + b.h - px(6), b.w - 2, px(6), T.SPIKES).length > 0) {
    if (hurtFlint(w, SPIKES.damage, centerX(b) - f.facing)) f.body.vy = -SPIKES.bounce;
  }
  const crumble = b.onGround ? tilesUnder(w.grid, b.x, b.y + b.h + 1, b.w, 1, T.CRUMBLE) : [];
  f.crumbleT = crumble.length > 0 ? f.crumbleT + 1 / 60 : 0;
  if (f.crumbleT > 0.4) collapse(w);
}

function collapse(w: World): void {
  for (let i = 0; i < w.grid.tiles.length; i++) if (w.grid.tiles[i] === T.CRUMBLE) w.grid.tiles[i] = T.EMPTY;
  w.tilesVersion += 1;
  w.flint.crumbleT = 0;
}
