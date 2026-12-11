import { GNASH, px, TILE } from './constants';
import { foeContact, foeStrike, spawnShot } from './combat';
import { hurtFlint } from './damage';
import { makeFoe, rollRarity, rollTraits } from './foes';
import type { FoeCtx } from './foeAI';
import { face, windup } from './foeAI';
import { centerX } from './physics';
import type { Foe } from './state';
import { windupFor } from './tells';
import { newId } from './world';

/**
 * Warden Gnash. Phase 1: key-ring swing, charge, stomp (crates fall). Phase 2 (below 50%):
 * thrown keys that stick and burst, and two rats called in. Every move winds up first.
 * Loop 1: he can't be hurt and swats Flint back to the door.
 */
export function stepGnash(c: FoeCtx): void {
  const { foe, dt } = c;
  gnashTimers(foe, dt);
  if (foe.state !== 'idle' && foe.state !== 'move') foe.t -= dt;
  if (foe.state === 'windup') {
    if (foe.t <= 0) startMove(c);
  } else if (foe.state === 'act') act(c);
  else if (foe.state === 'recover') {
    foe.body.vx = 0;
    if (foe.t <= 0) Object.assign(foe, { state: 'move', cooldown: foe.hp < foe.maxHp * GNASH.phase2 ? GNASH.rest2 : GNASH.rest });
  } else if (c.tgt) choose(c);
}

function choose(c: FoeCtx): void {
  const { foe, w } = c;
  const ax = Math.abs(c.dx);
  face(foe, c.dx);
  if (c.w.scripted && !foe.ally) {
    if (w.bossSeen > GNASH.swatDelay || ax < px(60)) return windup(foe, 'swat', 0.5);
    foe.body.vx = foe.facing * px(40);
    return;
  }
  if (foe.cooldown > 0) {
    foe.body.vx = ax > px(70) ? foe.facing * px(50) : 0;
    return;
  }
  const phase2 = foe.hp < foe.maxHp * GNASH.phase2;
  const rats = w.foes.filter((f) => f.hp > 0 && f.species === 'rat' && f.room === foe.room).length;
  if (phase2 && !foe.ally && rats < 2 && foe.count <= 0) return windup(foe, 'summon', 0.6);
  const moves = ax < px(90) ? ['swing', 'swing', 'stomp'] : ax > px(150) ? ['charge', 'charge', 'stomp'] : ['stomp', 'swing', 'charge'];
  if (phase2) moves.push('keys', 'keys');
  const move = w.rng.pick(moves);
  windup(foe, move, windupFor(w.profile, move, foe.move === 'charge' ? 0.7 : 0.6));
}

function startMove(c: FoeCtx): void {
  const { foe, w } = c;
  foe.state = 'act';
  if (foe.move === 'swat') {
    if (Math.abs(c.dx) < px(140) || w.bossSeen > GNASH.swatDelay + 1.5) hurtFlint(w, 9999, centerX(foe.body), true);
    return recoverIn(foe, 1);
  }
  if (foe.move === 'swing') {
    foeStrike(w, foe, px(84), px(50), GNASH.swing, 0.12);
    return recoverIn(foe, 0.7);
  }
  if (foe.move === 'charge') {
    foe.t = 1.6;
    return;
  }
  if (foe.move === 'stomp') return stomp(c);
  if (foe.move === 'keys') return keys(c);
  summon(c);
}

function act(c: FoeCtx): void {
  const { foe } = c;
  if (foe.move !== 'charge') return;
  foe.body.vx = foe.facing * px(280);
  foeContact(c.w, foe, GNASH.charge);
  const wallAhead = foe.body.vx === 0 || Math.abs(foe.body.x - foe.aimX) < 0.01;
  foe.aimX = foe.body.x;
  if (foe.t <= 0 || wallAhead) recoverIn(foe, 1);
}

function recoverIn(foe: Foe, t: number): void {
  foe.state = 'recover';
  foe.t = t;
  foe.body.vx = 0;
}

/** Crates fall from the roof near Flint. */
function stomp(c: FoeCtx): void {
  const { foe, w } = c;
  const room = w.layout.rooms[foe.room];
  const top = room ? (room.y + 1) * TILE : foe.body.y - px(200);
  const tx = c.tgt ? centerX(c.tgt) : centerX(foe.body);
  for (const off of [-px(70), 0, px(70)]) {
    spawnShot(w, { owner: foe.ally ? 'ally' : 'foe', kind: 'crate', x: tx + off + w.rng.int(-12, 12), y: top + px(8), vx: 0, vy: 0, gravity: px(700), r: px(7), dmg: GNASH.crate * foe.dmgMul, life: 3, spell: null, burn: 0, fire: false });
  }
  recoverIn(foe, 0.8);
}

/** Keys arc out, stick where they land, and burst a moment later. */
function keys(c: FoeCtx): void {
  const { foe, w } = c;
  const g = px(700);
  const T = 0.75;
  for (const off of [-px(50), 0, px(50)]) {
    spawnShot(w, {
      owner: foe.ally ? 'ally' : 'foe', kind: 'key', x: centerX(foe.body), y: foe.body.y + px(10), vx: (c.dx + off) / T, vy: (c.dy - 0.5 * g * T * T) / T,
      gravity: g, r: px(4), dmg: GNASH.key * foe.dmgMul, life: 4, spell: null, burn: 0, fire: false, fuse: 1,
    });
  }
  recoverIn(foe, 0.8);
}

function summon(c: FoeCtx): void {
  const { foe, w } = c;
  foe.count = 18;
  for (const side of [-1, 1]) {
    const room = w.layout.rooms[foe.room];
    const lo = room ? (room.x + 3) * TILE : -Infinity;
    const hi = room ? (room.x + room.w - 3) * TILE : Infinity;
    const x = Math.min(hi, Math.max(lo, centerX(foe.body) + side * px(90)));
    const rarity = rollRarity(w.rng, false, false);
    const rat = makeFoe(newId(w), { species: 'rat', elite: false, boss: false, ally: false, x, y: foe.body.y + foe.body.h, room: foe.room, depth: 6, rarity, traits: rollTraits(w.rng, rarity) });
    rat.awake = true;
    w.foes.push(rat);
  }
  recoverIn(foe, 0.6);
}

/** The summon timer counts down. */
function gnashTimers(foe: Foe, dt: number): void {
  if (foe.count > 0) foe.count -= dt;
}
