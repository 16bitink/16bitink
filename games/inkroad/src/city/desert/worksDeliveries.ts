import type { Tour } from '../day';
import type { City } from '../state';

/** Is the port still being built today (its works run: buses, lorries, the lines by its gate)? */
export function worksRun(c: City): boolean {
  const g = c.def.growth;
  const port = g ? c.lots.find((l) => l.name === g.works.lot) : undefined;
  return !!g && !!port && port.look === 'portworks' && c.year < g.works.opens + 1;
}

/** Is this a lorry for the port while it is being built? It delivers to the works' spot by the gate instead. */
export function deliversToWorks(c: City, t: Tour): boolean {
  if (t.purpose !== 'truck' || !('lot' in t.to) || !worksRun(c)) return false;
  const lot = t.to.lot;
  return c.lots.some((l) => l.id === lot && l.look === 'portworks');
}
