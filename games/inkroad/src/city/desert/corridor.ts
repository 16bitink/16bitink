import type { Cell } from '../../sim/types';
import { reservable } from '../commands/reserve';
import type { City } from '../state';

/**
 * The port's corridor (the owner, November 29: "I should be able to continue the highway in a straight line"): the
 * vertices of the capital highway's row from its end east across the open sand, past the port's gate as far as the land
 * goes. The Council holds them as road reserve from the start, so the city grows beside the row, never on it.
 */
export function portCorridor(c: City): readonly Cell[] {
  const end = highwayEnd(c);
  if (!end) return [];
  const out: Cell[] = [];
  // East from the highway's end while the ground is open sand (the creek or the map's edge stops it).
  for (let gx = end.gx + 1; reservable(c, { gx, gy: end.gy }); gx++) out.push({ gx, gy: end.gy });
  return out;
}

/** The easternmost vertex of the road from the works' gate (the capital highway's end), on its own row. */
function highwayEnd(c: City): Cell | null {
  const gate = c.def.gates.find((g) => g.id === c.def.growth?.gate);
  if (!gate) return null;
  const [gx, gy] = gate.cell;
  const road = c.net.roads.find((r) => r.cells.some((q) => q.gx === gx && q.gy === gy));
  const row = road?.cells.filter((q) => q.gy === gy) ?? [];
  return row.length === 0 ? null : row.reduce((a, b) => (b.gx > a.gx ? b : a));
}

/** The corridor as road reserve keys ("gx,gy"), for a new city. */
export const corridorReserve = (c: City): ReadonlySet<string> => new Set(portCorridor(c).map((x) => `${x.gx},${x.gy}`));
