import type { Cell, Command, Pt, Quote } from '../../sim/types';
import { CELL } from '../../sim/constants';
import { vertexInBlock } from '../geometry';
import type { City } from '../state';
import { needTool, no, type Handler } from './shared';

/**
 * Road reserve (the owner, November 28: "You can also reserve the space where you are planning to build streets so
 * other constructions don't appear there"): free, painted and cleared by the cell; growth and the Council never use it.
 * Roads may be built on it, which clears it. Only open sand can be reserved.
 */
type Reserve = Extract<Command, { t: 'reserve' }>;
const MAX_CELLS = 400;
const key = (x: Cell): string => `${x.gx},${x.gy}`;

/** Can this vertex be reserved: open ground, no road, no block on it. */
export function reservable(c: City, x: Cell): boolean {
  if (c.net.terrain[x.gy]?.[x.gx] !== '.') return false;
  if (c.net.roads.some((r) => !r.flyover && r.cells.some((q) => q.gx === x.gx && q.gy === x.gy))) return false;
  return !c.lots.some((l) => l.level > 0 && vertexInBlock(l, x));
}

function cellsOf(c: City, cmd: Reserve): readonly Cell[] {
  return cmd.cells.filter((x) => Number.isInteger(x.gx) && Number.isInteger(x.gy) && (!cmd.on || reservable(c, x)));
}

function quote(c: City, cmd: Reserve): Quote {
  const tool = needTool(c, 'reserve');
  if (tool) return no(tool);
  if (!Array.isArray(cmd.cells) || cmd.cells.length === 0 || cmd.cells.length > MAX_CELLS) return no('Paint some open sand');
  const cells = cellsOf(c, cmd);
  const now = c.reserve ?? new Set<string>();
  const changes = cells.filter((x) => now.has(key(x)) !== cmd.on);
  if (changes.length === 0) return no(cmd.on ? 'Already reserved' : 'Nothing reserved here');
  return { ok: true, cost: 0, land: 0, works: 0, note: cmd.on ? `Road reserve: ${changes.length} cells, free` : `Clear ${changes.length} cells` };
}

function run(c: City, cmd: Reserve): Pt {
  const next = new Set(c.reserve ?? []);
  for (const x of cellsOf(c, cmd)) { if (cmd.on) next.add(key(x)); else next.delete(key(x)); }
  c.reserve = next;
  const first = cmd.cells[0]!;
  return { x: first.gx * CELL, y: first.gy * CELL };
}

export const reserve: Handler<'reserve'> = { quote, run };

/** A road built over reserved land takes it: its vertices are reserve no more. */
export function clearReserveUnder(c: City): void {
  if (!c.reserve || c.reserve.size === 0) return;
  const roads = new Set(c.net.roads.filter((r) => !r.flyover).flatMap((r) => r.cells.map(key)));
  if (![...c.reserve].some((k) => roads.has(k))) return;
  c.reserve = new Set([...c.reserve].filter((k) => !roads.has(k)));
}

/** Saved as "gx,gy" keys; anything else is dropped. */
export const readReserve = (x: unknown): ReadonlySet<string> =>
  new Set(Array.isArray(x) ? x.filter((k): k is string => typeof k === 'string' && /^\d+,\d+$/.test(k)) : []);
