import { CELL } from './constants';
import type { Body } from './vehicleSize';
import type { Pt } from './types';

/**
 * What is solid for a vehicle off the lanes, in one place (the owner, November 29: no vehicle on the water or on a
 * tree). One query, `solidAt` / `bodyHits`: water and the wet shore within a margin, and the lots a way may not
 * cross. Scenery is the renderer's and yields to the works' ways (src/render/upright/scenery.ts keeps every plant
 * WAY_CLEAR px off them), so a vehicle on its way never meets a plant. A later round grows this into the shared
 * collision world (static layer, parked bodies); keep obstacle knowledge here.
 */
export interface SolidWorld {
  /** The map's terrain rows ('~' water, '#' rock, 'p' park, 'b' beach, '.' sand). */
  readonly terrain: readonly (string | readonly string[])[];
  /** Lot rectangles (plan px) a vehicle may not drive into; its own site is left out by the caller. */
  readonly blocks: readonly { readonly x: number; readonly y: number; readonly w: number; readonly h: number }[];
}

export type Hit = 'water' | 'rock' | 'lot' | null;

/** Px of dry ground a vehicle keeps from the water's edge (the wet shore line). */
export const SHORE_MARGIN = 6;

/** The terrain under a plan point. */
const groundAt = (w: SolidWorld, p: Pt): string => w.terrain[Math.floor(p.y / CELL)]?.[Math.floor(p.x / CELL)] ?? '~';

/** What a plan point hits, `pad` px around it counted too (the water's edge with its margin, rock, a lot). */
export function solidAt(w: SolidWorld, p: Pt, pad = 0): Hit {
  const r = pad + SHORE_MARGIN, d = r * Math.SQRT1_2;
  for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [d, d], [d, -d], [-d, d], [-d, -d]] as const) {
    const t = groundAt(w, { x: p.x + dx, y: p.y + dy });
    if (t === '~') return 'water';
    if (t === '#') return 'rock';
  }
  return w.blocks.some((b) => p.x > b.x - pad && p.x < b.x + b.w + pad && p.y > b.y - pad && p.y < b.y + b.h + pad) ? 'lot' : null;
}

/** What a vehicle's body touches: its corners, the middles of its sides and its centre, against water and rock. */
export function bodyHits(w: SolidWorld, b: Body): Hit {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  for (const [f, q] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    const p = { x: b.x + c * f * b.len / 2 - s * q * b.wid / 2, y: b.y + s * f * b.len / 2 + c * q * b.wid / 2 };
    const t = groundAt(w, p);
    if (t === '~') return 'water';
    if (t === '#') return 'rock';
  }
  return null;
}
