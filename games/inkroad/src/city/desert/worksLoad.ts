import type { SandCarView, WorksLoad } from '../../sim/types';
import { deliveriesOf } from '../build/deliveries';
import { handlerOf } from '../build/cargo';
import { onFoot } from './crewStop';
import type { City } from '../state';
import type { SandMover } from './sandTypes';

/**
 * What a works vehicle carries and how far its handling has gone, for the view (docs/inkroad-build.md "Construction
 * (part B): motions and drawn deliveries"): a lorry's load by its delivery, its handler and its handled share at the
 * stand (real handling time); a bus's crew and the gate it walks to.
 */
type Work = Pick<SandCarView, 'load' | 'handler' | 'handled' | 'walk'>;

/** The view's work of one mover. */
export function workOf(c: City, m: SandMover): Work {
  if (m.kind === 'bus') return busWork(c, m);
  const load = loadOf(c, m);
  if (!load) return {};
  return { load, handler: handlerOf(load), handled: handledOf(c, m) };
}

/** A lorry's load: its delivery's while it carries one, what it brought once it has handed it over. */
function loadOf(c: City, m: SandMover): WorksLoad | undefined {
  if (m.cargo === undefined) return m.carried;
  return deliveriesOf(c).find((x) => x.id === m.cargo)?.load.kind;
}

/** 0 until it stands and its handler starts, then the share of the handler's time gone; 1 once handed over. */
function handledOf(c: City, m: SandMover): number {
  if (m.cargo === undefined) return m.carried ? 1 : 0;
  if (!Number.isFinite(m.workAt) || !m.handleS) return 0;
  return Math.min(1, Math.max(0, (c.clock - m.workAt) / m.handleS));
}

/** A bus: its crew's walk at the gate stop while they are on foot (the view draws the figures by the clock). */
function busWork(c: City, m: SandMover): Work {
  const w = m.walk;
  return { load: 'crew', handler: 'walk', ...(w && onFoot(w, c.clock) ? { walk: { ...w, now: c.clock } } : {}) };
}
