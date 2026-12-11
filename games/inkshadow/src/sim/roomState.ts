import { MANA, TILE, VIEW } from './constants';
import { centerX, centerY, overlap } from './physics';
import { withFoeNote, withSign } from './progress';
import { T } from './rooms/legend';
import type { World } from './state';
import { flintManaMax, roomAtPx } from './world';

const LOCKING = new Set(['arena', 'elite', 'boss']);

/** Rooms: entering, arena bars, Glow's reveals, mana regen, the Turning Pool. */
export function stepRooms(w: World, dt: number): void {
  const b = w.flint.body;
  const room = roomAtPx(w, centerX(b), centerY(b), TILE);
  if (room >= 0 && room !== w.room) enter(w, room);
  const kind = w.layout.rooms[w.room]?.kind;
  if (kind === 'boss' && w.foes.some((f) => f.boss && f.hp > 0)) {
    w.bossSeen += dt;
    w.stats.gnashSeconds += dt;
  }
  locks(w);
  glowStep(w, dt);
  regen(w, dt);
  turningPool(w);
}

function enter(w: World, room: number): void {
  w.room = room;
  if (w.visited.has(room)) return;
  w.visited.add(room);
  w.stats.roomsReached.add(room);
  if (w.layout.rooms[room]?.dark) w.profile = withSign(w.profile, 'dark-room');
}

const hostilesIn = (w: World, room: number): boolean => w.foes.some((f) => f.hp > 0 && !f.ally && f.room === room);

function locks(w: World): void {
  if (w.locked) {
    if (hostilesIn(w, w.locked.room)) return;
    for (const [i, t] of pairs(w.locked.tiles)) w.grid.tiles[i] = t;
    w.cleared.add(w.locked.room);
    w.locked = null;
    w.tilesVersion += 1;
    return;
  }
  const r = w.layout.rooms[w.room];
  if (!r || !LOCKING.has(r.kind) || w.cleared.has(r.id) || w.scripted) return;
  const b = w.flint.body;
  const inner = { x: (r.x + 2) * TILE, y: (r.y + 1) * TILE, w: (r.w - 4) * TILE, h: (r.h - 2) * TILE };
  if (!overlap(inner, b) || b.x < inner.x || b.x + b.w > inner.x + inner.w) return;
  if (!hostilesIn(w, r.id)) {
    w.cleared.add(r.id);
    return;
  }
  const saved: number[] = [];
  for (const d of w.layout.doors) {
    if (d.a !== r.id && d.b !== r.id) continue;
    for (let k = 0; k < d.len; k++) {
      const i = d.side === 'L' || d.side === 'R' ? (d.y + k) * w.grid.w + d.x : d.y * w.grid.w + d.x + k;
      saved.push(i, w.grid.tiles[i]!);
      w.grid.tiles[i] = T.BARS;
    }
  }
  w.locked = { room: r.id, tiles: saved };
  w.tilesVersion += 1;
}

function* pairs(flat: readonly number[]): Generator<[number, number]> {
  for (let i = 0; i + 1 < flat.length; i += 2) yield [flat[i]!, flat[i + 1]!];
}

/** While Glow lasts: hidden walls in the room show, and foes in view show their weak spots. */
function glowStep(w: World, dt: number): void {
  if (w.glow <= 0) return;
  w.glow -= dt;
  const r = w.layout.rooms[w.room];
  if (r) {
    for (let y: number = r.y; y < r.y + r.h; y++) {
      for (let x: number = r.x; x < r.x + r.w; x++) {
        const i = y * w.grid.w + x;
        if (w.grid.tiles[i] === T.HIDDEN && !w.revealed.has(i)) {
          w.revealed.add(i);
          w.profile = withSign(w.profile, 'hidden-door');
          w.tilesVersion += 1;
        }
      }
    }
  }
  const b = w.flint.body;
  for (const f of w.foes) {
    if (f.hp > 0 && !f.ally && Math.abs(centerX(f.body) - centerX(b)) < VIEW.w / 2 && Math.abs(centerY(f.body) - centerY(b)) < VIEW.h / 2) {
      w.profile = withFoeNote(w.profile, f.species, 'weakness');
    }
  }
}

function regen(w: World, dt: number): void {
  const f = w.flint;
  const rate = f.sinceCast > MANA.idleAfter ? MANA.regenIdle : MANA.regen;
  f.mana = Math.min(flintManaMax(w), f.mana + rate * dt);
}

function turningPool(w: World): void {
  const pool = w.things.find((t) => t.kind === 'pool');
  if (!pool || w.ended) return;
  const b = w.flint.body;
  if (overlap(b, { x: pool.x - TILE, y: pool.y - TILE, w: 2 * TILE, h: TILE })) w.ended = { cause: 'pool', time: w.time };
}
