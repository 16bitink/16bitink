import { TILE, px } from '../sim/constants';
import { tellKnown } from '../sim/tells';
import { T } from '../sim/rooms/legend';
import { poolChance } from '../sim/shadows';
import type { Foe, World } from '../sim/state';
import { RARITY_COLOURS, RARITY_CSS, TILE_ART, type SpriteId } from './art';
import type { Renderer } from './renderer';

/** The tile layer: drawn once per tilesVersion (crates break, walls show). */
export function drawTiles(r: Renderer, w: World): void {
  const { grid } = w;
  r.rect('back', 0, 0, grid.w * TILE, grid.h * TILE, TILE_ART.background);
  for (const room of w.layout.rooms) r.rect('back', room.x * TILE, room.y * TILE, room.w * TILE, room.h * TILE, TILE_ART.roomBack);
  for (let y = 0; y < grid.h; y++) {
    for (let x = 0; x < grid.w; x++) drawTile(r, w, x, y, grid.tiles[y * grid.w + x]!);
  }
}

function drawTile(r: Renderer, w: World, x: number, y: number, t: number): void {
  const px0 = x * TILE;
  const py0 = y * TILE;
  if (t === T.EMPTY) return;
  if (t === T.SOLID || (t === T.HIDDEN && !w.revealed.has(y * w.grid.w + x))) {
    if (!isSolidAt(w, x, y - 1) || !isSolidAt(w, x, y + 1) || !isSolidAt(w, x - 1, y) || !isSolidAt(w, x + 1, y)) {
      r.rect('tiles', px0, py0, TILE, TILE, TILE_ART.block);
      r.frame('tiles', px0, py0, TILE, TILE, TILE_ART.ink, 0.55);
    } else r.rect('tiles', px0, py0, TILE, TILE, TILE_ART.ink);
    return;
  }
  if (t === T.HIDDEN) return r.frame('tiles', px0, py0, TILE, TILE, TILE_ART.ink, 0.35);
  if (t === T.ONEWAY) return r.rect('tiles', px0, py0, TILE, px(3), TILE_ART.ladder);
  if (t === T.LADDER) {
    r.rect('tiles', px0 + px(3), py0, px(2), TILE, TILE_ART.ladder);
    r.rect('tiles', px0 + TILE - px(5), py0, px(2), TILE, TILE_ART.ladder);
    return r.rect('tiles', px0 + px(3), py0 + TILE / 2, TILE - px(6), px(2), TILE_ART.ladder);
  }
  if (t === T.SPIKES) {
    for (let i = 0; i < 4; i++) r.rect('tiles', px0 + i * (TILE / 4) + px(1), py0 + TILE / 2, TILE / 4 - px(2), TILE / 2, TILE_ART.spikes);
    return;
  }
  if (t === T.CRATE) {
    r.rect('tiles', px0 + px(1), py0 + px(1), TILE - px(2), TILE - px(2), 0x9a7448);
    return r.frame('tiles', px0 + px(1), py0 + px(1), TILE - px(2), TILE - px(2), TILE_ART.ink);
  }
  if (t === T.BARS) {
    for (let i = 0; i < 3; i++) r.rect('tiles', px0 + px(2) + i * px(5), py0, px(2), TILE, TILE_ART.bars);
    return;
  }
  if (t === T.CRUMBLE) {
    r.rect('tiles', px0, py0, TILE, TILE, TILE_ART.crumble);
    r.frame('tiles', px0, py0, TILE, TILE, TILE_ART.ink, 0.3);
  }
}

function isSolidAt(w: World, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= w.grid.w || y >= w.grid.h) return true;
  const t = w.grid.tiles[y * w.grid.w + x];
  return t === T.SOLID || t === T.HIDDEN;
}

/** Everything that moves, every frame. */
export function drawActors(r: Renderer, w: World): void {
  for (const t of w.things) drawThing(r, w, t.kind, t.x, t.y, t.used);
  for (const p of w.pools) drawPool(r, w, p.id, p.x, p.y, p.rarity, poolChance(w, p), p.t);
  for (const p of w.pickups) r.sprite('actors', 'pickup', p.x, p.y, { w: px(8), h: px(8), tint: p.item ? RARITY_COLOURS[p.item.rarity] : 0xd94a4a });
  for (const pd of w.puddles) r.rect('fx', pd.x - pd.w / 2, pd.y - px(2), pd.w, px(2), 0xd9622b, 0.8);
  for (const f of w.foes) if (f.hp > 0) drawFoe(r, f, w);
  const ally = w.ally?.foe;
  if (ally && ally.hp > 0 && !w.foes.includes(ally)) {
    drawFoe(r, ally, w);
    r.label('allyLvl', `Lv ${w.ally!.info.level}`, ally.body.x + ally.body.w / 2, ally.body.y - px(5), RARITY_CSS[ally.rarity] ?? '#fff');
  }
  drawFlint(r, w);
  for (const s of w.shots) r.sprite('fx', s.kind as SpriteId, s.x, s.y + s.r, { w: s.r * 2, h: s.r * 2 });
  for (const h of w.hits) r.rect('fx', h.x, h.y, h.w, h.h, h.owner === 'foe' ? 0xd94a4a : 0xfaf6ec, 0.25);
}

function drawThing(r: Renderer, w: World, kind: string, x: number, y: number, used: boolean): void {
  if (kind === 'pool' || kind === 'secret') return;
  const size: Record<string, [number, number]> = { chest: [14, 10], desk: [24, 14], circle: [28, 28], moss: [14, 28], inscription: [20, 14] };
  const [sw, sh] = size[kind] ?? [10, 10];
  r.sprite('actors', kind as SpriteId, x, y, { w: px(sw), h: px(sh), alpha: used ? 0.45 : 1 });
  if (kind === 'moss') r.label(`moss`, 'Moss', x, y - px(30), '#1b1712');
  void w;
}

function drawPool(r: Renderer, w: World, id: number, x: number, y: number, rarity: number, chance: number, t: number): void {
  const glow = RARITY_COLOURS[rarity] ?? RARITY_COLOURS[0];
  r.sprite('actors', 'pool', x, y + px(2), { w: px(26), h: px(6), rim: glow, alpha: Math.min(1, t) });
  const known = w.profile.spellsKnown.includes('call');
  r.label(`pool${id}`, known ? `Call ${Math.round(chance)}%` : '?', x, y - px(6), RARITY_CSS[rarity] ?? '#ffffff');
}

function drawFoe(r: Renderer, f: Foe, w: World): void {
  const b = f.body;
  const id: SpriteId = f.ally ? 'shadow' : (f.species as SpriteId);
  const rim = f.ally ? RARITY_COLOURS[f.rarity] : undefined;
  const tint = f.flash > 0 ? 0xffffff : f.state === 'windup' ? 0xd94a4a : f.elite && !f.ally ? 0x3a2a2a : undefined;
  r.sprite('actors', id, b.x + b.w / 2, b.y + b.h, { w: b.w, h: b.h, flip: f.facing < 0, tint, rim });
  // Placeholder tell: a known Gnash attack flashes an outline while it winds up.
  if (f.boss && !f.ally && f.state === 'windup' && tellKnown(w.profile, f.move)) {
    r.frame('fx', b.x - px(3), b.y - px(3), b.w + px(6), b.h + px(6), 0xffe066, Math.floor(w.time * 16) % 2 === 0 ? 1 : 0.5);
  }
  if (f.shield && !f.ally) r.rect('actors', f.facing > 0 ? b.x + b.w : b.x - px(3), b.y + px(2), px(3), b.h - px(4), 0xb0b0b0);
  if (f.hp < f.maxHp && !f.boss) {
    r.rect('fx', b.x, b.y - px(4), b.w, px(2), 0x1b1712);
    r.rect('fx', b.x, b.y - px(4), b.w * (f.hp / f.maxHp), px(2), f.ally ? 0x9b59d0 : 0xd94a4a);
  }
}

function drawFlint(r: Renderer, w: World): void {
  const f = w.flint;
  const b = f.body;
  const blink = f.invuln > 0 && Math.floor(w.time * 20) % 2 === 0;
  const h = f.roll > 0 ? b.h * 0.6 : b.h;
  r.sprite('actors', 'flint', b.x + b.w / 2, b.y + b.h, { w: b.w, h, flip: f.facing < 0, alpha: blink ? 0.4 : 1 });
  if (f.ward) r.circle('fx', b.x + b.w / 2, b.y + b.h / 2, b.h * 0.7, 0x9ad0ff, 0.25);
  if (f.cast) r.rect('fx', b.x, b.y - px(5), b.w * (1 - f.cast.t / f.cast.total), px(2), 0x6a8fd0);
}

/** Dark rooms: ink over the room, a small window round Flint, lifted by Glow. */
export function drawDark(r: Renderer, w: World): void {
  const room = w.layout.rooms[w.room];
  if (!room?.dark || w.glow > 0) return;
  const x0 = room.x * TILE;
  const y0 = room.y * TILE;
  const x1 = x0 + room.w * TILE;
  const y1 = y0 + room.h * TILE;
  const b = w.flint.body;
  const R = px(56);
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const hx0 = Math.max(x0, cx - R);
  const hx1 = Math.min(x1, cx + R);
  const hy0 = Math.max(y0, cy - R);
  const hy1 = Math.min(y1, cy + R);
  const a = 0.88;
  r.rect('dark', x0, y0, x1 - x0, Math.max(0, hy0 - y0), 0x0c0a08, a);
  r.rect('dark', x0, hy1, x1 - x0, Math.max(0, y1 - hy1), 0x0c0a08, a);
  r.rect('dark', x0, hy0, Math.max(0, hx0 - x0), hy1 - hy0, 0x0c0a08, a);
  r.rect('dark', hx1, hy0, Math.max(0, x1 - hx1), hy1 - hy0, 0x0c0a08, a);
  r.rect('dark', hx0, hy0, hx1 - hx0, hy1 - hy0, 0x0c0a08, 0.35);
}
