import { CELL } from '../../sim/constants';
import { halfWidth } from '../../sim/roadGeom';
import type { Pt, TrackCell } from '../../sim/types';
import { distToLine } from '../geometry';
import type { City } from '../state';

/**
 * Tyre tracks in the sand (the owner, November 28: "when there is no street they will just take the shortest route and
 * leave a trace"). Every vehicle that drives across the sand wears the cells it crosses; wear fades a little each dawn.
 * A track shows after a few passes and darkens with use. Stored on the city, saved.
 */
/** Passes (decaying), the way the wheels ran, and where in the cell they ran on average (plan px). */
export interface Wear { w: number; a: number; x: number; y: number }

/** Passes before a cell shows as a track. */
export const TRACK_SHOWS = 4;
/** Passes at which a track is as dark as it gets. */
export const TRACK_DARK = 60;
/** Share of wear kept at each dawn (the wind fills ruts slowly). */
const KEEP_PER_DAY = 0.8;
/** Below this the sand is smooth again. */
const FORGET = 0.5;
/** Px past a road's paved edge where its builders' cones and kerbs rub a track out. */
const PAVED_PAD = 6;

export const wearKey = (gx: number, gy: number): string => `${gx},${gy}`;
const tracksOf = (c: City): Map<string, Wear> => (c.tracks ??= new Map());

const pavedCache = new WeakMap<object, ReadonlySet<string>>();
/** Vertices under a road's paving (no track shows on asphalt), once per network. */
function pavedOf(c: City): ReadonlySet<string> {
  const have = pavedCache.get(c.net);
  if (have) return have;
  const out = new Set<string>();
  for (const r of c.net.roads) {
    if (r.flyover) continue;
    const reach = halfWidth(r) + PAVED_PAD;
    const xs = r.line.map((p) => p.x), ys = r.line.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs) - reach, Math.max(...xs) + reach, Math.min(...ys) - reach, Math.max(...ys) + reach];
    for (let gy = Math.ceil(y0 / CELL); gy <= y1 / CELL; gy++) for (let gx = Math.ceil(x0 / CELL); gx <= x1 / CELL; gx++) {
      if (distToLine(r.line, { x: gx * CELL, y: gy * CELL }) <= reach) out.add(wearKey(gx, gy));
    }
  }
  pavedCache.set(c.net, out);
  return out;
}

/** One vehicle drove this line: every vertex it passed close to is a little more worn. */
export function wearLine(c: City, line: readonly Pt[]): void {
  const map = tracksOf(c);
  const paved = pavedOf(c);
  const seen = new Set<string>();
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]!, b = line[i]!;
    const heading = Math.atan2(b.y - a.y, b.x - a.x);
    const gx = Math.round(b.x / CELL), gy = Math.round(b.y / CELL);
    const k = wearKey(gx, gy);
    if (seen.has(k) || paved.has(k) || c.net.terrain[gy]?.[gx] !== '.' || onBlock(c, gx, gy)) continue;
    seen.add(k);
    const was = map.get(k);
    const w = (was?.w ?? 0) + 1;
    // The line's own point nearest the vertex: stamps then lie on the track, not on the grid's staircase.
    const at = nearestOn(line, i, gx * CELL, gy * CELL);
    map.set(k, { w, a: heading, x: was ? was.x + (at.x - was.x) / w : at.x, y: was ? was.y + (at.y - was.y) / w : at.y });
  }
  c.tracksView = undefined;
}

/** A vertex on a block (its yard is not sand): the site's gate is driven into, not worn. */
const onBlock = (c: City, gx: number, gy: number): boolean => c.lots.some((l) => l.level > 0 && gx >= l.gx && gx <= l.gx + l.w && gy >= l.gy && gy <= l.gy + l.h);

/** The point of the line near sample i closest to a vertex (a few samples either way). */
function nearestOn(line: readonly Pt[], i: number, x: number, y: number): Pt {
  let best = line[i]!, d = Infinity;
  for (let k = Math.max(0, i - NEAR_SAMPLES); k < Math.min(line.length, i + NEAR_SAMPLES); k++) {
    const q = line[k]!, e = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (e < d) { d = e; best = q; }
  }
  return best;
}
const NEAR_SAMPLES = 24;

/** Dawn: the wind softens every track; cells worn too lightly are smooth sand again. */
export function fadeTracks(c: City): void {
  if (!c.tracks) return;
  for (const [k, t] of c.tracks) {
    t.w *= KEEP_PER_DAY;
    if (t.w < FORGET) c.tracks.delete(k);
  }
  c.tracksView = undefined;
}

/** A new road over a track paves it: the cells under its paved width lose their wear. */
export function paveTracks(c: City): void {
  if (!c.tracks || c.tracks.size === 0) return;
  const paved = pavedOf(c);
  for (const k of [...c.tracks.keys()]) if (paved.has(k)) c.tracks.delete(k);
  c.tracksView = undefined;
}

/** The visible tracks, 0..1 dark: the same array while nothing wore. */
export function trackView(c: City): readonly TrackCell[] {
  if (c.tracksView) return c.tracksView;
  const out: TrackCell[] = [];
  for (const [k, t] of c.tracks ?? []) {
    if (t.w < TRACK_SHOWS) continue;
    const [gx = 0, gy = 0] = k.split(',').map(Number);
    out.push({ gx, gy, wear: Math.min(1, (t.w - TRACK_SHOWS) / (TRACK_DARK - TRACK_SHOWS) * 0.8 + 0.2), a: t.a, x: t.x, y: t.y });
  }
  c.tracksView = out;
  return out;
}

/** Saved as [gx, gy, wear, heading, x, y] rows, wear to a tenth. */
export const saveTracks = (c: City): readonly (readonly number[])[] =>
  [...(c.tracks ?? [])].map(([k, t]) => { const [gx = 0, gy = 0] = k.split(',').map(Number); return [gx, gy, Math.round(t.w * 10) / 10, Math.round(t.a * 100) / 100, Math.round(t.x), Math.round(t.y)]; });

/** Back from a save: rows that are not four finite numbers are skipped. */
export function readTracks(rows: unknown): Map<string, Wear> {
  const out = new Map<string, Wear>();
  if (!Array.isArray(rows)) return out;
  for (const r of rows) {
    if (!Array.isArray(r) || (r.length !== 4 && r.length !== 6) || !r.every((n) => typeof n === 'number' && Number.isFinite(n))) continue;
    const [gx = 0, gy = 0, w = 0, a = 0, x = gx * CELL, y = gy * CELL] = r as number[];
    if (Number.isInteger(gx) && Number.isInteger(gy) && w > 0) out.set(wearKey(gx, gy), { w, a, x, y });
  }
  return out;
}

/** A block built on worn sand: no track shows under it. */
export function clearUnderLots(c: City): void {
  if (!c.tracks || c.tracks.size === 0) return;
  const open = c.lots.filter((l) => l.level > 0 || l.opensYear <= c.year + 1);
  for (const k of [...c.tracks.keys()]) {
    const [gx = 0, gy = 0] = k.split(',').map(Number);
    if (open.some((l) => gx >= l.gx && gx <= l.gx + l.w && gy >= l.gy && gy <= l.gy + l.h)) c.tracks.delete(k);
  }
  c.tracksView = undefined;
}
