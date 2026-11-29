import type { Lot } from '../../sim/types';
import { FLATBED_BLOCKS, FLATBED_CABINS, FLATBED_CEMENT_T, FLATBED_STEEL_T, MIXER_M3, TIPPER_T } from './scales';

/**
 * A recipe per building kind (docs/inkroad-construction-research.md, the master table; most quantities there are
 * estimates from cited ratios and say so). Data only: what a site needs, how long it takes, who builds it.
 */
export type Material = 'concrete' | 'steel' | 'blocks' | 'aggregate' | 'cement' | 'cabins' | 'asphalt';
export const MATERIALS: readonly Material[] = ['concrete', 'steel', 'blocks', 'aggregate', 'cement', 'cabins', 'asphalt'];
/** Concrete m³, steel t, blocks (count), aggregate t, cement t, cabins (count), asphalt t. */
export type Materials = Readonly<Record<Material, number>>;

export type Stage = 'fenced' | 'foundations' | 'frame' | 'envelope' | 'fitout' | 'open';
export const STAGES: readonly Stage[] = ['fenced', 'foundations', 'frame', 'envelope', 'fitout', 'open'];
/** Each stage's share of the work (open is the end, no work). */
export type Shares = Readonly<Record<Stage, number>>;

export type RecipeKind = 'villa' | 'apartments' | 'shops' | 'petrol' | 'mosque' | 'school' | 'mall' | 'hotel' | 'camp' | 'port' | 'generic';

export interface Recipe {
  readonly kind: RecipeKind;
  readonly name: string;
  /** Gross floor area, m². */
  readonly area: number;
  /** Real months from start to open. */
  readonly months: number;
  readonly crew: { readonly peak: number; readonly avg: number };
  /** Materials brought by road to the site. */
  readonly materials: Materials;
  readonly shares: Shares;
  /** Where its materials go by stage, where it differs from PROFILE (the camp's cabins are its buildings). */
  readonly profile?: Readonly<Partial<Record<Material, Readonly<Partial<Record<Stage, number>>>>>>;
}

const NONE: Materials = { concrete: 0, steel: 0, blocks: 0, aggregate: 0, cement: 0, cabins: 0, asphalt: 0 };
const mats = (m: Partial<Materials>): Materials => ({ ...NONE, ...m });
const SHARES: Shares = { fenced: 0.05, foundations: 0.2, frame: 0.35, envelope: 0.2, fitout: 0.2, open: 0 };

/** Which share of each material goes into each stage (a row sums to 1): what is used up as the work goes. */
export const PROFILE: Readonly<Record<Material, Readonly<Partial<Record<Stage, number>>>>> = {
  concrete: { foundations: 0.3, frame: 0.65, fitout: 0.05 },
  steel: { foundations: 0.3, frame: 0.7 },
  blocks: { envelope: 1 },
  aggregate: { fenced: 0.1, foundations: 0.6, fitout: 0.3 },
  cement: { envelope: 0.7, fitout: 0.3 },
  cabins: { fenced: 1 },
  asphalt: { fitout: 1 },
};

const r = (kind: RecipeKind, name: string, area: number, months: number, peak: number, avg: number, m: Partial<Materials>, shares: Shares = SHARES): Recipe =>
  ({ kind, name, area, months, crew: { peak, avg }, materials: mats(m), shares });

/** The master table's rows. Aggregate is site-delivered sand, fill and base (the concrete's own comes in the mixers). */
export const RECIPES: Readonly<Record<Exclude<RecipeKind, 'generic'>, Recipe>> = {
  villa: r('villa', 'Two-storey villa', 400, 12, 30, 15, { concrete: 160, steel: 16, blocks: 8000, aggregate: 500, cement: 20, cabins: 2 }),
  apartments: r('apartments', 'Seven-storey apartment block', 8000, 23, 300, 150, { concrete: 3500, steel: 385, blocks: 80000, aggregate: 1200, cement: 200, cabins: 6 }),
  shops: r('shops', 'Shop strip', 1500, 10, 50, 25, { concrete: 375, steel: 40, blocks: 15000, aggregate: 160, cement: 20, cabins: 2, asphalt: 500 }),
  petrol: r('petrol', 'Petrol station and shop', 850, 6, 30, 15, { concrete: 350, steel: 65, blocks: 3000, aggregate: 840, cement: 10, cabins: 2, asphalt: 360 }),
  mosque: r('mosque', 'Small mosque', 950, 13.5, 60, 30, { concrete: 330, steel: 35, blocks: 20000, aggregate: 300, cement: 40, cabins: 2 }),
  school: r('school', 'Primary school', 11000, 16, 400, 200, { concrete: 4000, steel: 400, blocks: 60000, aggregate: 3150, cement: 100, cabins: 5, asphalt: 1440 }),
  mall: r('mall', 'Community mall', 45000, 27, 2000, 900, { concrete: 22000, steel: 2540, blocks: 150000, aggregate: 9500, cement: 300, cabins: 20, asphalt: 3600 }),
  hotel: r('hotel', 'Hotel, 150 rooms', 10500, 20, 400, 220, { concrete: 4200, steel: 450, blocks: 70000, aggregate: 2000, cement: 200, cabins: 10 }),
  // Prefab: the cabins are the building (about 120 porta-cabins and 20 containers), on a graded base.
  camp: { ...r('camp', 'Prefab labour camp', 6500, 4, 60, 40, { concrete: 600, steel: 40, blocks: 500, aggregate: 5000, cement: 20, cabins: 140 },
    { fenced: 0.05, foundations: 0.35, frame: 0.4, envelope: 0.1, fitout: 0.1, open: 0 }), profile: { cabins: { fenced: 0.05, frame: 0.95 } } },
  // The first berth: about 18 months (Jebel Ali's first berths), a crew of 500 on average, 1,300 at the peak. Its bulk comes by sea (the research: reclamation and rock by barge, caissons cast on site, cranes on
  // heavy-lift ships); the road brings steel, cement for the casting yard, the gate's concrete, the top base and cabins:
  // about 170 real loads, so its yard by the gate takes the day's lorries (about nine drawn).
  port: r('port', 'Container port, first berth', 100000, 18, 1300, 500, { concrete: 400, steel: 400, blocks: 3000, aggregate: 1000, cement: 600, cabins: 40 },
    { fenced: 0.05, foundations: 0.3, frame: 0.3, envelope: 0.15, fitout: 0.2, open: 0 }),
};

/** Per m² of floor for anything else (the table's ratios: 0.38 m³ concrete, 100 kg steel per m³, 10 blocks). */
const PER_M2: Materials = { concrete: 0.38, steel: 0.04, blocks: 10, aggregate: 0.25, cement: 0.02, cabins: 0, asphalt: 0 };

/** The generic recipe by floor area: materials pro rata, time and crew growing slower than the area. */
export function genericRecipe(area: number, name = 'Building'): Recipe {
  const months = 6 + 6 * Math.log2(1 + area / 1000);
  const avg = Math.round(10 + area / 50);
  const m = Object.fromEntries((Object.keys(PER_M2) as Material[]).map((k) => [k, PER_M2[k] * area])) as Record<Material, number>;
  return r('generic', name, area, months, avg * 2, avg, { ...m, cabins: 1 + Math.floor(area / 2000) });
}

/** A recipe scaled to `k` times its size: materials and crew pro rata, time a little longer (more of it at once). */
export function scaled(x: Recipe, k: number): Recipe {
  const m = Object.fromEntries(MATERIALS.map((key) => [key, x.materials[key] * k])) as Record<Material, number>;
  return { ...x, area: x.area * k, months: x.months * Math.pow(Math.max(k, 0.25), 0.3), crew: { peak: Math.ceil(x.crew.peak * k), avg: Math.ceil(x.crew.avg * k) }, materials: m };
}

/** The recipe minus what already stands (a block growing a level builds only its new floors). */
export function less(next: Recipe, stands: Recipe): Recipe {
  const k = Math.max(0.1, (next.area - stands.area) / Math.max(1, next.area));
  return { ...scaled(next, k), name: `${next.name} (new floors)` };
}

/** m² of floor per lot cell and storey, for kinds with no row of their own. */
const M2_PER_CELL = 150;
const FLOORS = [0, 2, 4, 7, 12] as const;
/** A home's level: villas, then apartment blocks of rising size; shops: a strip, then a supermarket and up. */
const HOME_SCALE = [0, 1, 0.5, 1, 1.6] as const;
const SHOP_SCALE = [0, 1, 2.7, 4, 6] as const;

/** Storeys a recipe rises (the tower crane's test): one-storey cabins, strips and stations, two-storey villas and schools. */
const STOREYS: Readonly<Partial<Record<RecipeKind, number>>> = { villa: 2, shops: 1, petrol: 1, mosque: 1, school: 2, mall: 3, hotel: 10, camp: 1, port: 1 };

/** How many storeys a site of this recipe rises to at the level it opens at (apartments and the rest by the level). */
export const storeysOf = (r: Pick<Recipe, 'kind'>, toLevel: number): number => STOREYS[r.kind] ?? FLOORS[Math.max(1, Math.min(4, toLevel))] ?? 2;

/** The recipe of a lot at a level (the whole building at that level). */
export function recipeFor(l: Pick<Lot, 'kind' | 'w' | 'h' | 'look' | 'need'>, level: number): Recipe {
  const lv = Math.max(1, Math.min(4, level));
  if (l.look === 'camp' && l.need === 'camp') return RECIPES.camp;
  if (l.look === 'camp') return scaled(RECIPES.camp, 0.15);
  if (l.look === 'portworks') return RECIPES.port;
  if (l.look === 'mosque') return RECIPES.mosque;
  if (l.need === 'petrol' || l.kind === 'fuel') return RECIPES.petrol;
  if (l.need === 'hotel' || l.need === 'beachHotel') return RECIPES.hotel;
  return byKind(l, lv);
}

/** Recipes by lot kind (for the rest). */
function byKind(l: Pick<Lot, 'kind' | 'w' | 'h'>, lv: number): Recipe {
  if (l.kind === 'home') return lv === 1 ? RECIPES.villa : scaled(RECIPES.apartments, HOME_SCALE[lv] ?? 1);
  if (l.kind === 'shops' || l.kind === 'food') return scaled(RECIPES.shops, (SHOP_SCALE[lv] ?? 1) * (l.kind === 'food' ? 0.5 : 1));
  if (l.kind === 'market') return scaled(RECIPES.shops, 2 * lv);
  if (l.kind === 'school') return scaled(RECIPES.school, lv === 1 ? 1 : 1.5);
  if (l.kind === 'mall') return scaled(RECIPES.mall, lv / 2);
  if (l.kind === 'nursery') return scaled(RECIPES.villa, 1.5);
  return genericRecipe(l.w * l.h * M2_PER_CELL * (FLOORS[lv] ?? 2), 'Building');
}

/** The real loads of each material: a mixer 8.5 m³, a tipper 20 t, a flatbed 20 t of steel or cement, 1,500 blocks or 2 cabins. */
export const PER_LOAD: Materials = {
  concrete: MIXER_M3, steel: FLATBED_STEEL_T, blocks: FLATBED_BLOCKS, aggregate: TIPPER_T, cement: FLATBED_CEMENT_T, cabins: FLATBED_CABINS, asphalt: TIPPER_T,
};

/** Real loads a recipe needs, by material. */
export const loadsOf = (x: Recipe): Materials =>
  Object.fromEntries(MATERIALS.map((m) => [m, x.materials[m] > 0 ? Math.ceil(x.materials[m] / PER_LOAD[m]) : 0])) as Record<Material, number>;

/** Real loads in all. */
export const totalLoads = (x: Recipe): number => MATERIALS.reduce((n, m) => n + loadsOf(x)[m], 0);
