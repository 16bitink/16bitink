import { px, TILE } from './constants';
import { hurtFlint, hurtFoe } from './damage';
import { centerX, overlap, tileAt } from './physics';
import { isSolidTile, T } from './rooms/legend';
import type { Foe, Hit, Shot, World } from './state';
import { newId } from './world';

const CRATE_HP = 12;

export type HitSpec = Omit<Hit, 'hitIds'>;
export type ShotSpec = Omit<Shot, 'id' | 'fuse' | 'stuck'> & { readonly fuse?: number };

export function spawnHit(w: World, h: HitSpec): void {
  w.hits.push({ ...h, hitIds: [] });
}

export function spawnShot(w: World, s: ShotSpec): void {
  w.shots.push({ ...s, id: newId(w), fuse: s.fuse ?? 0, stuck: false });
}

/** A melee box in front of a foe (or bound shadow). */
export function foeStrike(w: World, foe: Foe, reach: number, h: number, dmg: number, life: number, unblockable = false): void {
  const b = foe.body;
  const x = foe.facing > 0 ? b.x + b.w : b.x - reach;
  spawnHit(w, {
    owner: foe.ally ? 'ally' : 'foe', x, y: b.y + b.h - h, w: reach, h, dmg: dmg * foe.dmgMul, life, knock: px(120), dir: foe.facing,
    stun: 0, breaks: false, spell: null, source: foe.id, unblockable,
  });
}

/** The foe's own body hurts on touch for this step (leaps, swoops, charges). */
export function foeContact(w: World, foe: Foe, dmg: number): void {
  const b = foe.body;
  spawnHit(w, {
    owner: foe.ally ? 'ally' : 'foe', x: b.x, y: b.y, w: b.w, h: b.h, dmg: dmg * foe.dmgMul, life: 0.001, knock: px(120), dir: foe.facing,
    stun: 0, breaks: false, spell: null, source: foe.id, unblockable: false,
  });
}

/** Which of Gnash's attacks a melee box came from (undefined for other foes). */
function gnashCause(w: World, source: number): string | undefined {
  if (source === -1) return 'keys';
  const foe = w.foes.find((f) => f.id === source);
  return foe?.boss && !foe.ally ? foe.move : undefined;
}

export function stepHits(w: World, dt: number): void {
  for (const h of w.hits) {
    if (h.owner === 'foe') hitFlintSide(w, h);
    else {
      for (const foe of w.foes) {
        if (foe.hp <= 0 || h.hitIds.includes(foe.id) || !overlap(h, foe.body)) continue;
        h.hitIds.push(foe.id);
        hurtFoe(w, foe, h.dmg, { owner: h.owner, spell: h.spell, fromX: h.x + h.w / 2 - h.dir * px(20), knock: h.knock, stun: h.stun, breaks: h.breaks, burn: 0 });
      }
      if (h.owner === 'flint') breakTilesIn(w, h, h.breaks);
    }
    h.life -= dt;
  }
  w.hits = w.hits.filter((h) => h.life > 0);
}

function hitFlintSide(w: World, h: Hit): void {
  const f = w.flint;
  if (!h.hitIds.includes(-1) && overlap(h, f.body)) {
    h.hitIds.push(-1);
    hurtFlint(w, h.dmg, h.x + h.w / 2 - h.dir * px(20), h.unblockable, gnashCause(w, h.source));
  }
  const a = w.ally?.foe;
  if (a && a.hp > 0 && !h.hitIds.includes(a.id) && overlap(h, a.body)) {
    h.hitIds.push(a.id);
    hurtFoe(w, a, h.dmg, { owner: 'foe', spell: null, fromX: h.x + h.w / 2, knock: h.knock, stun: 0, breaks: false, burn: 0 });
  }
}

/** Flint's hits break crates, and hidden walls once Glow has shown them. */
function breakTilesIn(w: World, box: { x: number; y: number; w: number; h: number }, smash: boolean): void {
  for (let ty = Math.floor(box.y / TILE); ty <= Math.floor((box.y + box.h) / TILE); ty++) {
    for (let tx = Math.floor(box.x / TILE); tx <= Math.floor((box.x + box.w) / TILE); tx++) damageTile(w, tx, ty, smash ? 99 : 6);
  }
}

export function damageTile(w: World, tx: number, ty: number, dmg: number): void {
  const t = tileAt(w.grid, tx, ty);
  const i = ty * w.grid.w + tx;
  const breakable = t === T.CRATE || (t === T.HIDDEN && w.revealed.has(i));
  if (!breakable) return;
  const hp = (w.crates.get(i) ?? CRATE_HP) - dmg;
  if (hp > 0) {
    w.crates.set(i, hp);
    return;
  }
  w.grid.tiles[i] = T.EMPTY;
  w.crates.delete(i);
  w.tilesVersion += 1;
  if (t === T.CRATE && w.rng.chance(0.15)) w.pickups.push({ id: newId(w), x: (tx + 0.5) * TILE, y: (ty + 1) * TILE, item: null, heal: 10, lock: 0.3 });
}

export function stepShots(w: World, dt: number): void {
  for (const s of w.shots) stepShot(w, s, dt);
  w.shots = w.shots.filter((s) => s.life > 0);
}

function stepShot(w: World, s: Shot, dt: number): void {
  s.life -= dt;
  if (s.stuck) {
    s.fuse -= dt;
    if (s.fuse <= 0) {
      s.life = 0;
      const r = px(26);
      spawnHit(w, { owner: 'foe', x: s.x - r, y: s.y - r, w: 2 * r, h: 2 * r, dmg: s.dmg, life: 0.1, knock: px(140), dir: 1, stun: 0, breaks: false, spell: null, source: -1, unblockable: false });
    }
    return;
  }
  s.vy += s.gravity * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  const tx = Math.floor(s.x / TILE);
  const ty = Math.floor(s.y / TILE);
  if (isSolidTile(tileAt(w.grid, tx, ty))) return shotHitsTile(w, s, tx, ty);
  const box = { x: s.x - s.r, y: s.y - s.r, w: 2 * s.r, h: 2 * s.r };
  if (s.owner === 'foe') return shotVsFlintSide(w, s, box);
  const foe = w.foes.find((f) => f.hp > 0 && overlap(box, f.body));
  if (foe) {
    s.life = 0;
    hurtFoe(w, foe, s.dmg, { owner: s.owner, spell: s.spell, fromX: s.x - Math.sign(s.vx) * px(10), knock: px(40), stun: s.kind === 'frost' ? 2 : 0, breaks: false, burn: s.burn });
  }
}

function shotHitsTile(w: World, s: Shot, tx: number, ty: number): void {
  if (s.kind === 'key') {
    s.stuck = true;
    s.y = Math.min(s.y, ty * TILE - 1);
    s.life = Math.max(s.life, s.fuse + 0.1);
    return;
  }
  s.life = 0;
  if (s.owner !== 'foe') damageTile(w, tx, ty, s.dmg);
  if (s.fire) w.puddles.push({ x: s.x, y: ty * TILE, w: px(40), t: 3, dps: 4 });
}

function shotVsFlintSide(w: World, s: Shot, box: { x: number; y: number; w: number; h: number }): void {
  const f = w.flint;
  if (overlap(box, f.body)) {
    const guard = w.ally?.foe?.traits.includes('Guardian') && w.ally.guardCd <= 0;
    s.life = 0;
    if (guard && w.ally) w.ally.guardCd = 5;
    else hurtFlint(w, s.dmg, s.x - s.vx * 0.05, false, s.owner === 'foe' ? (s.kind === 'crate' ? 'stomp' : s.kind === 'key' ? 'keys' : undefined) : undefined);
    return;
  }
  const a = w.ally?.foe;
  if (a && a.hp > 0 && overlap(box, a.body)) {
    s.life = 0;
    hurtFoe(w, a, s.dmg, { owner: 'foe', spell: null, fromX: s.x, knock: px(40), stun: 0, breaks: false, burn: 0 });
  }
}

export function stepPuddles(w: World, dt: number): void {
  const b = w.flint.body;
  for (const p of w.puddles) {
    p.t -= dt;
    if (Math.abs(centerX(b) - p.x) < p.w / 2 && Math.abs(b.y + b.h - p.y) < px(4)) hurtFlint(w, p.dps, p.x);
  }
  w.puddles = w.puddles.filter((p) => p.t > 0);
}
