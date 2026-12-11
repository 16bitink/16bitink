import { FOE, TILE } from './constants';
import { makeFoe, rollRarity, rollTraits, SPECIES } from './foes';
import type { Layout, Spawn } from './layout';
import { tileAt } from './physics';
import { isSolidTile } from './rooms/legend';
import type { Rng } from './rng';
import type { Foe, FoeSpecies, Thing, ThingKind } from './state';

/** Foes and things for a fresh loop, from the layout's markers. */
export function spawnFoes(layout: Layout, rng: Rng, nextId: () => number, scripted: boolean): Foe[] {
  const grid = { w: layout.w, h: layout.h, tiles: layout.tiles };
  const out: Foe[] = [];
  const seen = new Map<number, number>();
  for (const s of layout.spawns) {
    const room = layout.rooms[s.room]!;
    if (s.kind === 'boss') {
      const g = makeFoe(nextId(), { species: 'gnash', elite: false, boss: true, ally: false, x: (s.x + 0.5) * TILE, y: (s.y + 1) * TILE, room: s.room, depth: room.depth, rarity: 4, traits: rollTraits(rng, 4) });
      g.invulnerable = scripted;
      out.push(g);
      continue;
    }
    if (s.kind !== 'foe' && s.kind !== 'elite') continue;
    const nth = seen.get(s.room) ?? 0;
    seen.set(s.room, nth + 1);
    if (scripted && nth % FOE.firstLoopThin !== 0) continue;
    const elite = s.kind === 'elite' && room.kind === 'elite';
    const species: FoeSpecies = elite ? rng.pick(['rat', 'toad', 'bat', 'newt'] as const) : speciesFor(rng, s, room.depth);
    const count = elite && species === 'bat' ? 3 : 1;
    for (let k = 0; k < count; k++) {
      const rarity = rollRarity(rng, elite, false);
      const x = (s.x + 0.5 + (k - (count - 1) / 2) * 1.5) * TILE;
      const y = species === 'bat' ? ceilingBelow(grid, s.x, s.y) + SPECIES.bat.h : (s.y + 1) * TILE;
      out.push(makeFoe(nextId(), { species, elite, boss: false, ally: false, x, y, room: s.room, depth: room.depth, rarity, traits: rollTraits(rng, rarity), gentle: scripted }));
    }
  }
  return out;
}

/** Early rooms get easier foes: the tier is capped by depth. */
function speciesFor(rng: Rng, s: Spawn, depth: number): FoeSpecies {
  const tier = Math.min(s.kind === 'elite' ? 2 : s.tier, 1 + Math.floor(depth / 2));
  if (tier >= 3) return 'newt';
  if (tier === 2) return rng.chance(0.7) ? 'toad' : 'rat';
  return rng.chance(0.6) ? 'rat' : 'bat';
}

/** The pixel y of the ceiling's underside above a tile. */
function ceilingBelow(grid: { w: number; h: number; tiles: Uint8Array }, tx: number, ty: number): number {
  let y = ty;
  while (y > 0 && !isSolidTile(tileAt(grid, tx, y - 1))) y -= 1;
  return y * TILE;
}

const THING_KINDS: Readonly<Partial<Record<Spawn['kind'], ThingKind>>> = {
  chest: 'chest', secret: 'secret', desk: 'desk', circle: 'circle', moss: 'moss', inscription: 'inscription', pool: 'pool',
};

export function spawnThings(layout: Layout, nextId: () => number): Thing[] {
  return layout.spawns.flatMap((s) => {
    const kind = THING_KINDS[s.kind];
    return kind ? [{ id: nextId(), kind, x: (s.x + 0.5) * TILE, y: (s.y + 1) * TILE, room: s.room, used: false }] : [];
  });
}
