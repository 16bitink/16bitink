import type Phaser from 'phaser';
import { facedKind, FOOTPRINTS, GARDEN_KIND, GROUND_KINDS, PLOT_KINDS, VARIANTS } from '../../art/manifest';
import { lotRect } from '../../city/geometry';
import { CELL } from '../../sim/constants';
import { halfWidth, sidewalkWidth } from '../../sim/roadGeom';
import { gardenPlan, gardenVariant, isGarden } from '../gardenLayout';
import type { CarPark, CityView, Id, Lot } from '../../sim/types';
import type { Thing, Things } from './things';

/** Buildings on their lots: 2 x 2 plots for homes, shops and offices, one picture for the rest; they pop as they grow. */
const POP_MS = 620;
const POP_STAGGER_MS = 90;
const POP_FROM = 0.55;
const PLOT = 2; // cells

export interface PlotSpot { readonly x: number; readonly y: number; readonly size: number; readonly kind: string; readonly variant: number; readonly stretch?: number }

/**
 * Px a lot's own picture reaches south past its lot, by look. The port works' lot ends a cell short of the highway's
 * row (its street runs on that row's vertices): its south fence and gate stand on the street's north kerb (the owner,
 * November 29: the road passes the gate, it never runs into the port).
 */
const STREET = { type: 'street' as const, oneWay: false };
const FRONT_REACH: Readonly<Record<string, number>> = { portworks: CELL - halfWidth(STREET) - sidewalkWidth(STREET) };

/** A lot's rectangle with its picture's reach past its south edge. */
const withFront = (r: { x: number; y: number; w: number; h: number }, look: string): { x: number; y: number; w: number; h: number } =>
  ({ ...r, h: r.h + (FRONT_REACH[look] ?? 0) });

/** Where a lot's buildings stand (the middle of each footprint's south edge). */
export function plotSpots(l: Pick<Lot, 'id' | 'kind' | 'gx' | 'gy' | 'w' | 'h' | 'variant' | 'garden' | 'look' | 'face'>): PlotSpot[] {
  if (GROUND_KINDS.includes(l.kind)) return [];
  // A lot with its own picture (the port works, the camp, the karak van) is one picture, whatever its kind.
  if (l.look) {
    const r = withFront(lotRect(l), l.look);
    const [fw, fh] = FOOTPRINTS[l.look] ?? [2, 2];
    const size = Math.min(1, r.w / (fw * CELL), r.h / (fh * CELL));
    // A lot deeper than its picture (the port reaching from its quay on the sea to its gate on the street) stretches it.
    const stretch = Math.max(1, r.h / (fh * CELL * size));
    return [{ x: r.x + r.w / 2, y: r.y + r.h / 2 + (fh * CELL * size * stretch) / 2, size, kind: l.look, variant: 0, stretch }];
  }
  // A garden lot builds only its north two rows; the rest is front garden.
  const built = isGarden(l) && PLOT_KINDS.includes(l.kind) ? { ...l, h: PLOT } : l;
  const r = lotRect(built);
  if (!PLOT_KINDS.includes(l.kind)) {
    const [fw, fh] = FOOTPRINTS[l.kind] ?? [2, 2];
    const size = Math.min(1, r.w / (fw * CELL), r.h / (fh * CELL));
    return [{ x: r.x + r.w / 2, y: r.y + r.h / 2 + (fh * CELL * size) / 2, size, kind: l.kind, variant: l.variant }];
  }
  const cols = Math.max(1, Math.floor(built.w / PLOT));
  const rows = Math.max(1, Math.floor(built.h / PLOT));
  const cw = r.w / cols;
  const ch = r.h / rows;
  const size = Math.min(1, cw / (PLOT * CELL), ch / (PLOT * CELL));
  const out: PlotSpot[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      out.push({ x: r.x + cw * (i + 0.5), y: r.y + ch * (j + 0.5) + (PLOT * CELL * size) / 2, size, kind: isGarden(l) ? l.kind : facedKind(l.kind, l.face), variant: l.variant + l.id + i + j * 2 });
    }
  }
  return out;
}

/** A garden lot's front gardens: one painted piece under each plot column, standing on the lot's south edge. */
export function gardenSpots(l: Pick<Lot, 'id' | 'kind' | 'gx' | 'gy' | 'w' | 'h' | 'variant' | 'garden'>): PlotSpot[] {
  if (!isGarden(l) || !PLOT_KINDS.includes(l.kind)) return [];
  const n = VARIANTS[GARDEN_KIND] ?? 1;
  return gardenPlan(l).pieces.map((p, i) => ({
    x: p.x, y: p.y, size: 1, kind: GARDEN_KIND, variant: gardenVariant(l, i, n),
  }));
}

interface Stand { lot: Lot; things: Thing[] }

export class LotsView {
  private readonly lots = new Map<Id, Stand>();
  private readonly parks = new Map<Id, Thing[]>();
  private lastLots: readonly Lot[] | null = null;
  private lastParks: readonly CarPark[] | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly things: Things) {}

  /** Bring the buildings up to date. The first time nothing pops. */
  sync(city: CityView): void {
    const first = this.lastLots === null;
    if (city.lots !== this.lastLots) { this.lastLots = city.lots; this.syncLots(city.lots, first); }
    if (city.carParks !== this.lastParks) { this.lastParks = city.carParks; this.syncParks(city.carParks, first); }
  }

  private syncLots(lots: readonly Lot[], quiet: boolean): void {
    const seen = new Set<Id>();
    for (const l of lots) {
      seen.add(l.id);
      const s = this.lots.get(l.id);
      if (s && s.lot.level === l.level && s.lot.gx === l.gx && s.lot.gy === l.gy && s.lot.w === l.w && s.lot.h === l.h && s.lot.variant === l.variant && s.lot.garden === l.garden && s.lot.kind === l.kind && s.lot.look === l.look && s.lot.face === l.face) continue;
      s?.things.forEach((t) => this.things.remove(t));
      const things = l.level === 0 ? [] : [...plotSpots(l), ...gardenSpots(l)].map((p) => this.things.add(this.things.atlas.building(p.kind, p.kind === GARDEN_KIND ? 1 : l.level, p.variant), p.x, p.y, { size: p.size, stretch: p.stretch }));
      this.lots.set(l.id, { lot: l, things });
      if (!quiet) things.forEach((t, i) => this.pop(t, i));
    }
    this.drop(this.lots, seen, (s) => s.things);
  }

  private syncParks(parks: readonly CarPark[], quiet: boolean): void {
    const seen = new Set<Id>();
    for (const p of parks) {
      seen.add(p.id);
      if (this.parks.has(p.id)) continue;
      const r = lotRect(p);
      const tall = p.kind === 'multi' || p.kind === 'under';
      const things = tall ? [this.things.add(this.things.atlas.building(`park-${p.kind}`, 1, 0), r.x + r.w / 2, r.y + r.h, { size: Math.min(1, p.w / PLOT) })] : [];
      this.parks.set(p.id, things);
      if (!quiet) things.forEach((t, i) => this.pop(t, i));
    }
    this.drop(this.parks, seen, (t) => t);
  }

  private drop<T>(map: Map<Id, T>, keep: ReadonlySet<Id>, thingsOf: (v: T) => readonly Thing[]): void {
    for (const [id, v] of map) {
      if (keep.has(id)) continue;
      thingsOf(v).forEach((t) => this.things.remove(t));
      map.delete(id);
    }
  }

  private pop(t: Thing, i: number): void {
    const { scaleX, scaleY } = t.img;
    t.img.setScale(scaleX * POP_FROM, scaleY * 0.1).setAlpha(0);
    // It ends at the fade standing then: a tool picked up or put down meanwhile is not undone by the pop.
    this.scene.tweens.add({ targets: t.img, scaleX, scaleY, alpha: this.things.fade, duration: POP_MS, delay: i * POP_STAGGER_MS, ease: 'Back.easeOut', onComplete: () => t.img.setAlpha(this.things.fade) });
  }

  clear(): void {
    this.lots.clear();
    this.parks.clear();
    this.lastLots = null;
    this.lastParks = null;
  }
}
