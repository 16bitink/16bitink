import { MATERIALS } from './recipes';
import type { BuildState, SiteState } from './site';

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
const byMaterial = (x: unknown): boolean => isObj(x) && MATERIALS.every((m) => isNum(x[m]));

/** One saved site, checked: its numbers, its recipe's materials and shares, its stocks (a bad one is dropped). */
function goodSite(x: unknown): x is SiteState {
  if (!isObj(x) || !isObj(x.recipe)) return false;
  const r = x.recipe;
  return [x.lot, x.toLevel, x.started, x.target, x.progress, x.crew, x.starved, x.late].every(isNum) && isNum(r.months) && isNum(r.area)
    && isObj(r.crew) && isNum(r.crew.avg) && isNum(r.crew.peak) && byMaterial(r.materials) && isObj(r.shares) && byMaterial(x.stock) && byMaterial(x.brought);
}

/** What is saved: the sites and when lots opened (today's deliveries are planned again at the next dawn). */
export const saveBuild = (b: BuildState): BuildState => ({ sites: b.sites.map((s) => ({ ...s })), opened: b.opened ?? [], ...(b.portStarted ? { portStarted: true } : {}) });

/** The saved construction state, or undefined when there is none or it is not ours. */
export function readBuild(x: unknown): BuildState | undefined {
  if (!isObj(x) || !Array.isArray(x.sites)) return undefined;
  const opened = Array.isArray(x.opened) ? x.opened.filter((o): o is [number, number] => Array.isArray(o) && isNum(o[0]) && isNum(o[1])) : [];
  return { sites: x.sites.filter(goodSite).map((s) => ({ ...s })), opened, ...(x.portStarted === true ? { portStarted: true } : {}) };
}
