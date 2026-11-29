import { CELL } from '../../sim/constants';
import { worksRun } from './worksDeliveries';
import type { GrowthDef, Lot, NeedStep, Pt } from '../../sim/types';
import { builtArea, centreOf, lotRect } from '../geometry';
import { roadMeetsBox } from '../validateRoadRoom';
import { refreshAccess } from '../places';
import { mixSeed } from '../rng';
import { DROPPED, movable } from '../standing';
import type { City } from '../state';
import { emit } from '../state';
import { countOf, takeCensus, type Census } from './census';
import { faceTowards, findSite, openOf, type Site } from './sites';
import { wayTo } from './sandWay';
import { bayOf, isBay } from './siteYard';
import { siteRing } from './sandGround';
import { plotName } from './names';
import { clearUnderLots } from './tracks';
import { cellsOf, homeResidents, wantedNow } from './people';
import { buildSlip, serviceKeep, serviceSite } from './service';
import { PEOPLE_PER_CELL } from '../tune';
import { asSite, leadSeconds, noteOpened, openBuilt, servedLong, startPort } from '../build/lifecycle';
import { recipeFor } from '../build/recipes';
import { siteOf } from '../build/site';
import { cityTime, SEASON_END } from '../clock';

/**
 * Saffron Bay grows on the player's streets (docs/inkroad-design.md "Saffron Bay grows on your streets"). At every
 * dawn the city counts its people (census.ts); each step of the chain of needs whose count is reached opens where its
 * customers are, and homes, shops and offices rise beside the streets towards the year's targets. The Council
 * announces what it builds a year ahead, on free land beside a street (or, with none, the best open land).
 */
const VARIANTS = 7919;
/** Cells from its need a building may stand, at most: a business close by, the Council within its standard. */
const REACH = { near: 8, wide: 22, any: 60 } as const;
/** Plots placed in one dawn, at most (the city grows in steps the player can watch). */
const PLOTS_A_DAWN = 10;
/** The Council announces its sites from this season of the year before (the player has drawn some streets by then). */
const ANNOUNCE_SEASON = 1;
const SALT = { step: 41, plot: 43 } as const;
const COUNCIL = new Set(['council', 'ministry']);
/** Rows between a street's line and the blocks facing it (sites.ts DEPTHS). */
const YARD = 2;
/** Kinds built of 2 x 2 plots: they may stand turned. */
const TURNS = new Set<Lot['kind']>(['home', 'shops', 'office']);

const portOf = (c: City, g: GrowthDef): Lot | undefined => c.lots.find((l) => l.name === g.works.lot);
const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');

/** Dawn: count the people, open what their needs call for, and grow the blocks beside the streets. */
export function growCity(c: City): void {
  const g = c.def.growth;
  if (!g) return;
  const n = takeCensus(c);
  c.census = n;
  startPort(c);
  openBuilt(c);
  for (const s of g.needs) if (!c.lots.some((l) => l.need === s.id)) tryStep(c, g, s, n);
  growPlots(c, g, n);
  clearUnderLots(c);
  refreshAccess(c);
}

/** Has the step's count been reached (and its street, and its year)? */
function due(c: City, s: NeedStep, n: Census): boolean {
  const council = COUNCIL.has(s.builder);
  if (s.linked && !n.linked) return false;
  if (s.measure === 'timetable') return (council ? c.year > s.year - 1 || (c.year === s.year - 1 && c.season >= ANNOUNCE_SEASON) : c.year >= s.year) || leadReached(c, s);
  if (s.replaces && !replacedServed(c, s)) return false;
  if (c.year < s.year - (council ? 1 : 0)) return false;
  return s.measure === 'start' || Math.max(countOf(n, s.measure), plannedFor(c, s)) >= s.at;
}

/** The contractors build their camp on the crews they plan for this season, not those who came yesterday (it takes months). */
function plannedFor(c: City, s: NeedStep): number {
  const g = c.def.growth;
  if (!g || s.builder !== 'contractors' || s.measure !== 'workers' || !worksRun(c)) return 0;
  return g.works.crew[c.year === 1 ? c.season : g.works.crew.length - 1] ?? 0;
}

/** A timetable step's site starts its recipe's time ahead of its year, so it opens on time (the mall a year and a quarter). */
function leadReached(c: City, s: NeedStep): boolean {
  const yearStart = (s.year - 1) * 4 * SEASON_END;
  return cityTime(c) >= yearStart - leadSeconds(recipeFor({ kind: s.kind, w: s.w, h: s.h, look: s.look, need: s.id }, s.level ?? 1));
}

/** The lot a step replaces has stood and served a few weeks (nobody misses the karak van). */
function replacedServed(c: City, s: NeedStep): boolean {
  const old = c.lots.find((l) => l.need === s.replaces && l.level > 0);
  return !old || servedLong(c, old.id);
}

/** Where a step's need is. */
function anchorOf(c: City, g: GrowthDef, s: NeedStep): Pt {
  const port = portOf(c, g);
  const at = (l: Lot | undefined): Pt | null => (l ? centreOf(l) : null);
  const homes = openOf(c, ['home']);
  const homesMid = homes.length ? { x: homes.reduce((a, l) => a + centreOf(l).x, 0) / homes.length, y: homes.reduce((a, l) => a + centreOf(l).y, 0) / homes.length } : null;
  const replaced = s.replaces ? c.lots.find((l) => l.need === s.replaces && l.level > 0) : undefined;
  const fallback = at(port) ?? { x: (c.net.width * CELL) / 2, y: (c.net.height * CELL) / 2 };
  switch (s.near) {
    // By the port's gate, beside the lorries' way into their delivery spot (the van serves the drivers and the crews).
    case 'gate': return at(c.lots.find((l) => isBay(l) && bayOf(c, l.id)?.bus === false)) ?? gateOfWorks(c, g) ?? fallback;
    case 'camp': return at(c.lots.find((l) => l.need === 'camp')) ?? fallback;
    case 'road': return at(replaced) ?? gateOfWorks(c, g) ?? fallback;
    case 'homes': return homesMid ?? fallback;
    case 'beach': { const b = c.def.beaches?.[0]; return b ? centreOf(b) : fallback; }
    default: return fallback;
  }
}

/** A point on the works' track a few cells out of the site's gate (where the lorries pass). */
function gateOfWorks(c: City, g: GrowthDef): Pt | null {
  const port = portOf(c, g);
  const way = port ? wayTo(c, port.id) : null;
  if (!way || way.sand.length === 0) return port ? centreOf(port) : null;
  return way.sand[Math.max(0, way.sand.length - 2)] ?? null;
}

/** The works' track's vertices, kept clear (a van parks beside the lorries' track, not on it). */
function trackKeep(c: City, g: GrowthDef): ReadonlySet<string> {
  const port = portOf(c, g);
  const way = port ? wayTo(c, port.id) : null;
  const out = new Set<string>([...campSiteKeep(c, g), ...beachStrip(c, g), ...serviceKeep(c, g)]);
  // The port's own frontage stays open too: a street must be able to reach its gates.
  if (port) for (const g of siteRing(port)) out.add(`${g.gx},${g.gy}`);
  const pts = way?.sand ?? [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!, b = pts[i]!;
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (CELL / 2));
    for (let k = 0; k <= n; k++) out.add(`${Math.round((a.x + ((b.x - a.x) * k) / n) / CELL)},${Math.round((a.y + ((b.y - a.y) * k) / n) / CELL)}`);
  }
  return out;
}

/** Cells of beach parking between the beach and the highway's row (the owner, November 29: kept for the beach's cars). */
export const BEACH_STRIP = 4;

/**
 * The beach-parking strip and the highway's row (the Council's reserve): no chain block stands there, so the vertices
 * from the strip's inside to the row are kept, the whole width of the map.
 */
export function beachStrip(c: City, g: GrowthDef): string[] {
  const row = c.def.gates.find((x) => x.id === g.gate)?.cell[1];
  if (row === undefined) return [];
  const out: string[] = [];
  for (let gy = row - BEACH_STRIP + 1; gy <= row; gy++) for (let gx = 0; gx <= c.net.width; gx++) out.push(`${gx},${gy}`);
  return out;
}

/**
 * The camp's site across from the port's gate, kept for it until it opens (step 1a opens later in the year). Only its
 * inside vertices are kept: a block may share its edge, as it may once the camp stands (the karak van beside its fence
 * opened only after the camp did, so on a seed with fewer than the camp's workers it never opened), and any block
 * over one of its cells still meets an inside vertex.
 */
function campSiteKeep(c: City, g: GrowthDef): string[] {
  const s = g.needs.find((x) => x.opposite);
  const port = portOf(c, g);
  if (!s || !port || c.lots.some((l) => l.need === s.id)) return [];
  const x0 = Math.round(port.gx + port.w / 2 - s.w / 2), y0 = g.grid.origin[1] + YARD;
  const out: string[] = [];
  for (let gx = x0 + 1; gx < x0 + s.w; gx++) for (let gy = y0 + 1; gy < y0 + s.h; gy++) out.push(`${gx},${gy}`);
  return out;
}

/** Find the step's site: beside a street near its need; on the sand when it may stand there, or for the Council. */
function siteFor(c: City, g: GrowthDef, s: NeedStep): Site | null {
  if (s.opposite) return oppositeGate(c, g, s);
  if (s.service) return serviceSite(c, g, s);
  const near = anchorOf(c, g, s);
  const keep = trackKeep(c, g);
  const ask = { w: s.w, h: s.h, near, keep, turns: TURNS.has(s.kind) && !s.look, salt: mixSeed(SALT.step, s.id.length, s.id.charCodeAt(0)) };
  const reach = COUNCIL.has(s.builder) ? REACH.wide : REACH.near * (s.near === 'gate' ? 1 : 2);
  const street = findSite(c, { ...ask, street: true, reach });
  if (street && !s.sand) return street;
  if (s.sand) return findSite(c, { ...ask, street: false, reach: REACH.near }) ?? street;
  return COUNCIL.has(s.builder) ? findSite(c, { ...ask, street: false, reach: REACH.any }) : null;
}

/**
 * Across the street from the port's land gate (the middle of its south fence), on the same axis, a front yard back
 * from the street's row: the camp, its own gate facing the port's (the owner, November 29).
 */
function oppositeGate(c: City, g: GrowthDef, s: NeedStep): Site | null {
  const port = portOf(c, g);
  if (!port) return null;
  const at = { x: (port.gx + port.w / 2) * CELL, y: (g.grid.origin[1] + YARD + s.h / 2) * CELL };
  const site = findSite(c, { w: s.w, h: s.h, near: at, street: false, reach: Math.max(s.w, s.h), salt: 1 });
  return site ? { ...site, face: 'n' } : null;
}

function tryStep(c: City, g: GrowthDef, s: NeedStep, n: Census): void {
  if (!due(c, s, n)) return;
  const site = siteFor(c, g, s);
  // The service area's slip road is laid with it (no slip, no station yet).
  if (!site || (s.service && !buildSlip(c, g))) return;
  const council = COUNCIL.has(s.builder);
  const opensYear = s.measure === 'timetable' ? Math.max(s.year, c.year + (council ? 1 : 0)) : council ? c.year + 1 : c.year;
  const count = s.measure === 'start' ? g.works.routine.buses.count * g.works.routine.seats : countOf(n, s.measure);
  // A building starts as a site (src/city/build); the one it replaces keeps working until it opens.
  const lot = asSite(c, makeLot(c, s, site, opensYear, s.why.replace('{n}', fmt(count))), s.level ?? 1);
  c.lots = [...c.lots, lot];
  if (lot.level > 0) noteOpened(c, lot.id);
  emit(c, { t: 'toast', who: 'sulo', text: lot.level > 0 ? `${lot.name} opened. ${lot.why}.` : council ? `The Council will build ${lot.name} here in year ${opensYear}.` : `${s.who} started building ${lot.name} here.` });
}

/** A new lot of a step at a site: open now, or (the Council's) drawn on the map until its year. */
function makeLot(c: City, s: NeedStep, site: Site, opensYear: number, why: string): Lot {
  const id = c.lots.length;
  const open = opensYear <= c.year;
  const face = site.face ?? faceTowards(site, anchorOf(c, c.def.growth!, s));
  return {
    id, name: s.name, kind: s.kind, gx: site.gx, gy: site.gy, w: site.w, h: site.h, level: open ? s.level ?? 1 : 0, opensYear,
    maxLevel: s.maxLevel ?? 4, access: null, district: s.district, variant: mixSeed(c.seed, id) % VARIANTS,
    face, why, builder: s.builder, need: s.id, ...(s.look ? { look: s.look } : {}), ...(site.face && !s.opposite ? {} : { sand: true }),
  };
}

// ---------------------------------------------------------------- homes, shops and offices beside the streets

type PlotKind = 'home' | 'shops' | 'office';
const PLOT_KINDS: readonly { readonly kind: PlotKind; readonly w: number; readonly h: number }[] = [
  { kind: 'home', w: 4, h: 2 }, { kind: 'shops', w: 2, h: 2 }, { kind: 'office', w: 4, h: 2 },
];

/** What a kind has now, in the chain's own units: residents for homes, cells for shops and offices. */
function haveOf(c: City, kind: PlotKind): number {
  const building = c.lots.filter((l) => l.kind === kind && l.level === 0 && siteOf(c, l.id)).reduce((n, l) => n + addsOf(c, l), 0);
  return (kind === 'home' ? homeResidents(c) : cellsOf(c, kind)) + building;
}

/** What one new plot adds, in the same units. */
function addsOf(c: City, lot: Lot): number {
  const level = Math.max(lot.level, siteOf(c, lot.id)?.toLevel ?? 0);
  return lot.kind === 'home' ? builtArea(lot) * (PEOPLE_PER_CELL[level] ?? 0) * 10 * (c.def.growth?.scale ?? 1) : builtArea(lot);
}

/** Homes, shops and offices rise beside the streets until the chain's people are housed and served: in turn, a plot each. */
function growPlots(c: City, g: GrowthDef, n: Census): void {
  const want = wantedNow(c, n);
  c.wanted = want;
  const goal = (k: PlotKind): number => (k === 'home' ? want.homes : k === 'shops' ? want.shops : want.offices);
  const have = new Map(PLOT_KINDS.map((p) => [p.kind, haveOf(c, p.kind)] as const));
  let open = PLOT_KINDS.filter((p) => have.get(p.kind)! < goal(p.kind));
  for (let left = PLOTS_A_DAWN; left > 0 && open.length > 0;) {
    const next: (typeof PLOT_KINDS)[number][] = [];
    for (const p of open) {
      if (left <= 0) break;
      const plot = plotLot(c, g, p, n);
      if (!plot) continue;
      const lot = asSite(c, plot);
      c.lots = [...c.lots, lot];
      have.set(p.kind, have.get(p.kind)! + addsOf(c, lot));
      left -= 1;
      if (have.get(p.kind)! < goal(p.kind)) next.push(p);
    }
    open = next;
  }
}

/** Where a kind of plot goes: homes near the jobs on quiet streets, shops where people live, offices by the port. */
function plotAnchor(c: City, g: GrowthDef, kind: PlotKind): Pt {
  const port = portOf(c, g);
  const pick = kind === 'office' ? openOf(c, ['port', 'office']) : kind === 'shops' ? openOf(c, ['home']) : openOf(c, ['port', 'office', 'shops', 'market', 'home']);
  const all = pick.length ? pick : port ? [port] : [];
  if (!all.length) return { x: (c.net.width * CELL) / 2, y: (c.net.height * CELL) / 2 };
  return { x: all.reduce((a, l) => a + centreOf(l).x, 0) / all.length, y: all.reduce((a, l) => a + centreOf(l).y, 0) / all.length };
}

function plotLot(c: City, g: GrowthDef, p: (typeof PLOT_KINDS)[number], n: Census): Lot | null {
  const near = plotAnchor(c, g, p.kind);
  const ask = { near, street: true, keep: trackKeep(c, g), quiet: p.kind === 'home', turns: true, salt: mixSeed(SALT.plot, c.lots.length) };
  const site = findSite(c, { ...ask, w: p.w, h: p.h, reach: REACH.wide }) ?? findSite(c, { ...ask, w: 2, h: 2, reach: REACH.any });
  if (!site) return null;
  const id = c.lots.length;
  const why = p.kind === 'home' ? `Opened because ${fmt(Math.max(n.workers, n.residents))} people work and live here and need homes near the jobs`
    : p.kind === 'shops' ? `Opened because ${fmt(n.residents)} people live along this street`
      : `Opened because the port brings firms: ${fmt(n.firms + 1)} so far`;
  return {
    id, name: plotName(c, p.kind), kind: p.kind, gx: site.gx, gy: site.gy, w: site.w, h: site.h, level: 1, opensYear: c.year,
    maxLevel: 4, access: null, district: 'Saffron Bay', variant: mixSeed(c.seed, id) % VARIANTS, face: site.face ?? 's', why, builder: p.kind === 'home' ? 'developer' : 'business',
  };
}

/** A street drawn over the karak van: it drives off and parks again beside the track, or (with nowhere) closes. */
export function movesAside(c: City): void {
  const g = c.def.growth;
  if (!g) return;
  for (const van of c.lots.filter((l) => movable(l) && l.level > 0)) {
    const r = lotRect(van);
    const hit = c.net.roads.some((road) => !road.flyover && roadMeetsBox(r, road.line, road));
    if (!hit) continue;
    c.lots = c.lots.map((l) => (l.id === van.id ? { ...l, level: 0, opensYear: DROPPED } : l));
    const step = g.needs.find((s) => s.id === van.need);
    const site = step ? siteFor(c, g, step) : null;
    if (site) c.lots = c.lots.map((l) => (l.id === van.id ? { ...van, gx: site.gx, gy: site.gy, face: site.face ?? van.face } : l));
    emit(c, { t: 'toast', who: 'sulo', text: site ? `${van.name} moved out of your new street's way.` : `${van.name} has nowhere to park now. It closed.` });
  }
}
