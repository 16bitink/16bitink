import type { Cell } from '../../sim/types';
import { reservable } from '../commands/reserve';
import { roomSteps } from '../widenRoom';
import type { City } from '../state';

/**
 * The port's corridor (the owner, November 29: "I should be able to continue the highway in a straight line"; "keep
 * the port short and the highway row wide"): the capital highway's row from the map's edge east across the open sand,
 * past the works' junction as far as the land goes, and a band each side as wide as a full highway needs. The Council
 * holds its open vertices as road reserve from the start, so nothing is built there; a street the player builds
 * across it (the port's own street, north to the terminal's gate) takes the cells it covers.
 */
export function portCorridor(c: City): readonly Cell[] {
  const end = highwayEnd(c);
  if (!end) return [];
  const steps = roomSteps('street', 'highway');
  const out: Cell[] = [];
  // East along the row while the ground is land (the creek or the map's edge stops it); the band beside it too.
  for (let gx = 0; gx < c.net.width && (gx <= end.gx || c.net.terrain[end.gy]?.[gx] === '.'); gx++) {
    for (let k = -steps; k <= steps; k++) {
      const x = { gx, gy: end.gy + k };
      if ((k !== 0 || gx > end.gx) && reservable(c, x)) out.push(x);
    }
  }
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
