import type { BeachDef, CellRect, GateDef, LotDef, RoadDef, Terrain } from '../../sim/types';

/** Saffron Bay's ground, roads and blocks. The survey's main crossroads is at (22, 18). */
export const COLS = 56;
export const ROWS = 38;
export const CREEK_WEST = 37;
export const CREEK_EAST = 40;

/** Sea depth (rows) at each column: a wavy beach. */
const seaDepth = (x: number): number => (x >= CREEK_WEST - 8 && x <= CREEK_EAST + 2 ? 3 : 2 + Math.round(1 + Math.sin(x * 0.55)));

/** Sand all along the sea (a thin strip by the port), and one stretch of the creek's west bank. */
const isBeach = (x: number, y: number): boolean =>
  y <= (x >= 29 && x <= CREEK_EAST + 2 ? 3 : 4) || (x >= CREEK_WEST - 3 && x < CREEK_WEST && y >= 29 && y <= 36);

function terrainAt(x: number, y: number): Terrain {
  if (y < seaDepth(x)) return '~';
  const bulge = y > 26 ? 1 : 0;
  if (x >= CREEK_WEST && x <= CREEK_EAST + (y % 9 === 4 ? 1 : 0) + bulge) return '~';
  if (x >= CREEK_EAST + 3 && x <= CREEK_EAST + 5 && y >= 33) return 'p';
  if (x >= 52 && y >= 31 && x + y >= 85) return '#';
  if (x <= 1 && y >= 22 && y <= 28) return '#';
  if (isBeach(x, y)) return 'b';
  return '.';
}

// Extra grid cells on both sides of the planned road axes. Parcels keep their original width and depth.
const OLD_COLUMNS = [1, 2, 7, 8, 11, 12, 21, 22, 35, 36, 44, 45, 50, 51];
const OLD_ROWS = [4, 7, 8, 9, 10, 12, 13, 14, 17, 18, 21, 22, 22, 23, 23, 24, 25, 26, 29, 30, 31, 34, 35];
const WEST_EAST = [...OLD_COLUMNS, 21, 22];
const NORTH_SOUTH = [...OLD_ROWS, 17, 18, 23, 24];
const stretch = (n: number, cuts: readonly number[]): number => n + cuts.filter((cut) => cut < n).length;
const copies = (n: number, cuts: readonly number[]): number => 1 + cuts.filter((cut) => cut === n).length;

/** Grid coordinates of the master plan's street and terrain survey points. */
export const saffronCell = (x: number, y: number): readonly [number, number] => [stretch(x, WEST_EAST), stretch(y, NORTH_SOUTH)];

/** Each migration interpolates positions between the same survey points on the old and new maps. */
export function saffronGridMigration(expanded: boolean) {
  function axis(size: number, source: readonly number[], target: readonly number[]) {
    const points = Array.from({ length: size }, (_, i) => ({ from: stretch(i, source), to: stretch(i, target) }));
    return (n: number): number => {
      const i = points.findIndex((p) => p.from > n);
      if (i <= 0) return n + (i < 0 ? points.at(-1)!.to - points.at(-1)!.from : 0);
      const a = points[i - 1]!, b = points[i]!;
      return a.to + (n - a.from) * (b.to - a.to) / (b.from - a.from);
    };
  }
  return { x: axis(COLS, expanded ? OLD_COLUMNS : [], WEST_EAST), y: axis(ROWS, expanded ? OLD_ROWS : [], NORTH_SOUTH) };
}

export const MAP: readonly string[] = Array.from({ length: ROWS }, (_, y) => {
  const row = Array.from({ length: COLS }, (_, x) => terrainAt(x, y).repeat(copies(x, WEST_EAST))).join('');
  return Array.from({ length: copies(y, NORTH_SOUTH) }, () => row);
}).flat();

function parcel<T extends CellRect>(p: T, frontage = true): T {
  const bottom = p.gy + p.h;
  const street = bottom + 1;
  const clearance = street === 18 || street === 24 ? 3 : 2;
  const y = frontage ? stretch(street, NORTH_SOUTH) - clearance : stretch(bottom, NORTH_SOUTH);
  return { ...p, gx: stretch(p.gx, WEST_EAST), gy: y - p.h };
}

const BEACH_SURVEY: readonly BeachDef[] = [
  {
    id: 'pearl', name: 'Pearl Beach', gx: 6, gy: 3, w: 6, h: 2, decideYear: 3, share: 1_300_000,
    plots: [
      { name: 'Oyster House', kind: 'home', gx: 6, gy: 3, w: 2, h: 2 }, { name: 'Sandcastle House', kind: 'home', gx: 8, gy: 3, w: 2, h: 2 },
      { name: 'Parasol House', kind: 'home', gx: 10, gy: 3, w: 2, h: 2 },
    ],
  },
  {
    id: 'creek', name: 'Creek Beach', gx: 34, gy: 29, w: 2, h: 6, decideYear: 6, share: 2_200_000,
    plots: [
      { name: 'Driftwood House', kind: 'home', gx: 34, gy: 29, w: 2, h: 2 }, { name: 'Paddle House', kind: 'home', gx: 34, gy: 31, w: 2, h: 2 },
      { name: 'Mudskipper House', kind: 'home', gx: 34, gy: 33, w: 2, h: 2 },
    ],
  },
];

export const BEACHES = BEACH_SURVEY.map((b) => {
  const [gx, gy] = saffronCell(b.gx, b.gy);
  const [east, south] = saffronCell(b.gx + b.w, b.gy + b.h);
  return { ...b, gx, gy, w: east - gx, h: south - gy, plots: b.plots.map((p) => parcel(p, false)) };
});

const GATE_SURVEY: readonly GateDef[] = [
  { id: 'west', name: 'Dune Road', cell: [0, 18], weight: 1 },
  { id: 'south', name: 'South Road', cell: [22, 37], weight: 1.1 },
  { id: 'east', name: 'Far Shore Road', cell: [55, 18], weight: 0.8 },
  { id: 'north', name: 'Airfield Road', cell: [0, 5], weight: 1.2, opensYear: 4 },
];

export const GATES = GATE_SURVEY.map((g) => ({ ...g, cell: saffronCell(...g.cell) }));

const BEACH_STREET: RoadDef = { cells: [[8, 8], [13, 8]], type: 'street', opensYear: 4 };
const NORTH_AVENUE: RoadDef = { cells: [[4, 5], [5, 6], [7, 6], [8, 7], [8, 18]], type: 'avenue', opensYear: 4 };
const ROAD_SURVEY: readonly RoadDef[] = [
  // The start: a cross of streets, four ways in, and the front street of every first block.
  // Short highway entrances mark the change from intercity traffic to the local street network.
  { cells: [[0, 18], [1, 18]], type: 'highway', fixed: true },
  { cells: [[1, 18], [22, 18]], type: 'street' },
  { cells: [[22, 18], [22, 8]], type: 'street' },
  { cells: [[13, 8], [30, 8]], type: 'street' },
  { cells: [[22, 18], [22, 35]], type: 'street' },
  { cells: [[22, 35], [22, 37]], type: 'highway', fixed: true },
  { cells: [[22, 18], [36, 18]], type: 'street' },
  { cells: [[36, 18], [41, 18]], type: 'street' },
  { cells: [[41, 18], [54, 18]], type: 'street' },
  { cells: [[54, 18], [55, 18]], type: 'highway', fixed: true },
  { cells: [[10, 13], [22, 13]], type: 'street' },
  { cells: [[22, 13], [36, 13]], type: 'street' },
  { cells: [[12, 24], [32, 24]], type: 'street' },
  { cells: [[12, 30], [22, 30]], type: 'street' },
  { cells: [[22, 30], [33, 30]], type: 'street' },
  // A row north of The Grand Fair (year 10): the highway is 92 px wide.
  { cells: [[0, 5], [4, 5]], type: 'highway', fixed: true },
  // Year 3: the south street.
  { cells: [[12, 35], [22, 35]], type: 'street', opensYear: 3 },
  // Year 4: the office district and the west sands.
  NORTH_AVENUE,
  BEACH_STREET,
  { cells: [[2, 24], [12, 24]], type: 'street', opensYear: 4 },
  { cells: [[12, 24], [12, 35]], type: 'street', opensYear: 4 },
  { cells: [[2, 18], [2, 35]], type: 'street', opensYear: 4 },
  { cells: [[2, 31], [12, 31]], type: 'street', opensYear: 4 },
  { cells: [[22, 35], [33, 35]], type: 'street', opensYear: 4 },
  // Year 5: the south east.
  { cells: [[32, 24], [36, 24]], type: 'street', opensYear: 5 },
  { cells: [[2, 35], [10, 35]], type: 'street', opensYear: 5 },
  // Year 6: the port and the stadium.
  { cells: [[30, 8], [36, 8]], type: 'street', opensYear: 6 },
  { cells: [[36, 8], [36, 18]], type: 'street', opensYear: 6 },
  // Year 6: the first street over the creek's far side.
  { cells: [[45, 18], [45, 22]], type: 'avenue', opensYear: 6 },
  { cells: [[42, 22], [54, 22]], type: 'street', opensYear: 6 },
  // Year 7: the far shore.
  { cells: [[45, 8], [45, 18]], type: 'avenue', opensYear: 7 },
  { cells: [[45, 22], [45, 30]], type: 'avenue', opensYear: 7 },
  { cells: [[51, 30], [51, 35]], type: 'street', opensYear: 7 },
  { cells: [[45, 10], [54, 10]], type: 'street', opensYear: 7 },
  { cells: [[42, 14], [54, 14]], type: 'street', opensYear: 7 },
  { cells: [[45, 26], [54, 26]], type: 'street', opensYear: 7 },
  { cells: [[42, 30], [54, 30]], type: 'street', opensYear: 7 },
  { cells: [[46, 35], [51, 35]], type: 'street', opensYear: 7 },
  // Year 10: the fairground.
  { cells: [[1, 13], [8, 13]], type: 'street', opensYear: 10 },
];

const OFFICE_STREETS: readonly RoadDef[] = [
  { cells: [[2, 22], [11, 22]], type: 'street', opensYear: 4 },
  { cells: [[31, 22], [36, 22], [36, 24]], type: 'street', opensYear: 5 },
];
const NEW_NORTH_ROUTE = [[4, 5], [4, 7], [8, 7], [8, 18]] as const;
function surveyRoad(r: RoadDef): RoadDef {
  const cells = r === NORTH_AVENUE ? NEW_NORTH_ROUTE : r.cells;
  return { ...r, opensYear: r === BEACH_STREET ? 1 : (r.opensYear ?? 1), cells: cells.map(([x, y]) => saffronCell(x, y)) };
}
export const ROADS_DEF = [...ROAD_SURVEY, ...OFFICE_STREETS].map(surveyRoad);
/** Frontage roads added or opened earlier as part of moving the old compact parcels. */
export const MIGRATED_FRONT_STREETS = [BEACH_STREET, ...OFFICE_STREETS].map(surveyRoad);

type Row = readonly [name: string, kind: LotDef['kind'], gx: number, gy: number, w: number, h: number, year: number, district: string, level?: LotDef['level'], max?: LotDef['maxLevel']];

const ROWS_DEF: readonly Row[] = [
  // Year 1: villas, a market, a school.
  ['Palm Row', 'home', 17, 19, 4, 4, 1, 'Palm Town'],
  ['Date Court', 'home', 13, 21, 4, 2, 1, 'Palm Town'],
  ['Fig Lane', 'home', 27, 21, 4, 2, 1, 'Palm Town'],
  ['Lime Corner', 'home', 19, 5, 2, 2, 2, 'Palm Town'],
  ['Acacia Gardens', 'home', 23, 27, 4, 2, 2, 'Palm Town'],
  ['Saltbush Street', 'home', 13, 32, 4, 2, 3, 'Palm Town'],
  ['Henna Square', 'home', 9, 28, 2, 2, 4, 'Palm Town'],
  ['Dune View', 'home', 9, 15, 4, 2, 1, 'West Sands'],
  ['Lantern Street', 'home', 17, 15, 4, 2, 1, 'West Sands'],
  ['Pearl Villas', 'home', 24, 5, 4, 2, 1, 'Market'],
  ['Gull Villas', 'home', 15, 5, 4, 2, 1, 'Market'],
  ['Pepper Market', 'market', 23, 9, 4, 3, 1, 'Market', 1, 4],
  ['Ladder Shops', 'shops', 15, 15, 2, 2, 1, 'Market', 1, 3],
  ['Button Shops', 'shops', 27, 27, 2, 2, 1, 'Palm Town', 1, 3],
  ['Saffron School', 'school', 27, 14, 4, 3, 1, 'Palm Town', 1, 2],
  ['Kite Street', 'home', 13, 15, 2, 2, 1, 'West Sands'],
  ['Reed Court', 'home', 13, 10, 2, 2, 1, 'Palm Town'],
  ['Cedar Court', 'home', 23, 21, 4, 2, 1, 'Palm Town'],
  ['Stamp Office', 'office', 23, 15, 2, 2, 1, 'Market', 1, 2],
  ['Thimble Shops', 'shops', 9, 10, 2, 2, 1, 'Market', 1, 2],
  ['Little Park', 'park', 15, 10, 2, 2, 1, 'Palm Town', 1, 1],
  // Year 2: the market doubles.
  ['Carpet Market', 'market', 27, 9, 4, 3, 2, 'Market', 2, 4],
  ['Beach Shops', 'shops', 13, 5, 2, 2, 2, 'Market', 1, 3],
  ['Mint Row', 'home', 31, 27, 2, 2, 3, 'Palm Town'],
  ['Cumin Court', 'home', 3, 32, 4, 2, 5, 'Palm Town', 2],
  // Year 3
  ['Sandal Street', 'home', 7, 32, 4, 2, 6, 'Palm Town'],
  ['Pearl Shops', 'shops', 28, 5, 2, 2, 3, 'Market', 1, 3],
  ['Creek Villas', 'home', 31, 15, 4, 2, 1, 'Creekside'],
  // Year 4: offices.
  ['Blueprint Offices', 'office', 7, 19, 4, 4, 4, 'Office District', 2, 4],
  ['Paperclip Offices', 'office', 3, 19, 4, 4, 4, 'Office District', 1, 4],
  // Year 5: the south east.
  ['Stapler Offices', 'office', 31, 19, 4, 4, 5, 'Office District', 2, 4],
  ['Rosewater Flats', 'home', 27, 32, 4, 2, 5, 'South Gardens', 2],
  ['Almond Flats', 'home', 17, 32, 4, 2, 5, 'South Gardens', 2],
  ['Bay Hospital', 'hospital', 23, 31, 4, 3, 5, 'South Gardens', 1, 1],
  // Year 6: port and stadium.
  ['Anchor Port', 'port', 30, 4, 6, 3, 6, 'Port', 2, 3],
  ['Harbour Flats', 'home', 31, 10, 4, 2, 6, 'Port', 2],
  ['Crate Offices', 'office', 1, 15, 2, 2, 6, 'Port', 2, 4],
  ['Moonball Stadium', 'stadium', 3, 25, 6, 5, 6, 'West Sands', 1, 1],
  ['Ink Offices', 'office', 9, 5, 4, 2, 6, 'Office District', 2, 4],
  ['Ferry Flats', 'home', 42, 15, 2, 2, 6, 'Creekside', 2],
  // Year 7: the far shore.
  ['Heron Court', 'home', 46, 5, 4, 4, 7, 'Far Shore', 2],
  ['Egret Court', 'home', 50, 5, 4, 4, 7, 'Far Shore', 2],
  ['Wader Flats', 'home', 46, 11, 4, 2, 7, 'Far Shore', 2],
  ['Far Shore Offices', 'office', 46, 15, 4, 2, 6, 'Far Shore', 2, 4],
  ['Mangrove Shops', 'shops', 50, 19, 4, 2, 6, 'Far Shore', 2, 3],
  ['Tide Row', 'home', 46, 23, 4, 2, 7, 'Far Shore', 2],
  ['Shell Row', 'home', 50, 23, 4, 2, 7, 'Far Shore', 2],
  // Year 8: the mall.
  ['The Great Mall', 'mall', 13, 25, 6, 4, 8, 'West Sands', 2, 4],
  ['Breeze Towers', 'home', 50, 11, 4, 2, 9, 'Far Shore', 3],
  ['Sunbird Flats', 'home', 46, 27, 4, 2, 8, 'Far Shore', 1],
  ['Salt Flats', 'home', 17, 10, 4, 2, 8, 'South Gardens', 2],
  // Year 9
  ['Compass Offices', 'office', 46, 19, 4, 2, 9, 'Far Shore', 4, 4],
  ['Far Shore School', 'school', 46, 31, 4, 3, 9, 'Far Shore', 1, 2],
  ['Jasmine Flats', 'home', 42, 19, 2, 2, 9, 'Far Shore', 3],
  // Year 10
  ['Coral Towers', 'home', 50, 27, 4, 2, 9, 'Far Shore', 3],
  ['The Grand Fair', 'fair', 1, 7, 6, 5, 10, 'West Sands', 1, 1],
  // Routine sites: where small children, empty tanks, dinners and free afternoons go.
  ['Little Dates Nursery', 'nursery', 3, 15, 2, 2, 1, 'West Sands', 1, 1],
  ['Dune Road Fuel', 'fuel', 5, 15, 2, 2, 1, 'West Sands', 1, 1],
  ['Cardamom Kitchen', 'food', 29, 27, 2, 2, 1, 'Palm Town', 1, 1],
  ['Pepper Pot Cafe', 'food', 11, 10, 2, 2, 2, 'Market', 1, 1],
  ['Kite Corner Nursery', 'nursery', 25, 15, 2, 2, 3, 'Palm Town', 1, 1],
  ['Coffee Ring Cafe', 'food', 11, 21, 2, 2, 4, 'Office District', 1, 1],
  ['South Road Fuel', 'fuel', 19, 27, 2, 2, 4, 'Palm Town', 1, 1],
  ['Oasis Water Park', 'fun', 21, 5, 3, 2, 4, 'South Gardens', 1, 1],
  ['Far Shore Fuel', 'fuel', 42, 27, 2, 2, 7, 'Far Shore', 1, 1],
  ['Heron Table', 'food', 42, 11, 2, 2, 7, 'Far Shore', 1, 1],
  ['Coral Lagoon Park', 'fun', 50, 15, 3, 2, 8, 'Far Shore', 1, 1],
];

const DEFAULT_MAX = 4;
/** Home lots that fill the depth between two roads: the plots stand in the north two rows, the south two are their front garden. */
const GARDENS: ReadonlySet<string> = new Set(['Palm Row', 'Heron Court', 'Egret Court']);
const surveyedLots: readonly LotDef[] = ROWS_DEF.map(([name, kind, gx, gy, w, h, opensYear, district, level = 1, maxLevel = DEFAULT_MAX]) =>
  ({ name, kind, gx, gy, w, h, opensYear, level, maxLevel, district, ...(GARDENS.has(name) ? { garden: true } : {}) }));

const properties = surveyedLots.map((l): LotDef[] => {
  if (l.kind !== 'home' && l.kind !== 'shops' && l.kind !== 'office') return [parcel(l)];
  const h = l.garden ? l.h : 2;
  const front = Array.from({ length: l.w / 2 }, (_, col) => parcel({
    ...l, name: col === 0 ? l.name : `${l.name} East`, gx: l.gx + 2 * col, gy: l.gy + l.h - h, w: 2, h,
  }));
  if (l.kind !== 'office' || l.h === h) return front;
  const [, street] = saffronCell(l.gx, 22);
  const north = front.map((p, i) => ({
    ...p, name: i === 0 ? `${l.name} North` : `${l.name} Northeast`, gy: street - 2 - h,
  }));
  return [...front, ...north];
});

export const LOTS: readonly LotDef[] = [...properties.map(([first]) => first!), ...properties.flatMap(([, ...others]) => others)];
export const LOT_SOURCES = [...properties.map((_, i) => i), ...properties.flatMap(([, ...others], i) => others.map(() => i))];

/** The survey as it appeared in saves made before the streets gained their reserved widths. */
export const LEGACY_SAFFRON_LAYOUT = {
  map: Array.from({ length: ROWS }, (_, y) => Array.from({ length: COLS }, (_, x) => terrainAt(x, y)).join('')),
  roads: ROAD_SURVEY,
  gates: GATE_SURVEY,
  beaches: BEACH_SURVEY,
  lots: surveyedLots,
  controls: [{ cell: [22, 8], control: 'roundabout' }] as const,
  wideRoadGrid: false,
};

// ---------------------------------------------------------------- the desert start (the owner, November 28)

/**
 * Saffron Bay grows on the player's streets: the game starts with the new port under construction on the north coast
 * west of the creek, its quay wall on the sea's edge (row 2, the sea right to its north: no beach between), and the ministry's link road from
 * the capital coming in from the west edge along row 11, with 4 cells of open sand between the beach and its kerb for
 * beach parking later (the owner, November 29); the port reaches south to its land gate on that row, the row of the port's land gate (the owner, November 29: straight
 * streets). The lorries' track from the road's end to the gate is one straight line: the first street is one street.
 */
export const CAPITAL_GATE: GateDef = { id: 'capital', name: 'Capital Highway', cell: [0, 11], weight: 1 };
/**
 * The ministry's new link road from the capital, built modestly (the owner, November 29): two lanes each way, an
 * avenue's section. Its lanes drop to the street's one at its end (src/sim/nodeBuild.ts dropsLanes). The ministry
 * widens it to a motorway later, when the port's freight grows (`widens`, data for the freight round).
 */
export const CAPITAL_HIGHWAY: RoadDef = { cells: [[0, 11], [16, 11]], type: 'avenue', fixed: true, widens: { to: 'highway', why: 'The ministry widens its link road when the port\'s lorries fill it' } };
/** The port terminal at its natural size: its quay on the sea (row 2), three cells deep, so the highway row stays wide. */
export const PORT_WORKS: LotDef = { name: 'Saffron Port', kind: 'port', gx: 39, gy: 2, w: 6, h: 3, opensYear: 1, level: 1, maxLevel: 3, district: 'Port', look: 'portworks' };
/**
 * The port's landside entrance (the coordinator, November 29, after Jebel Ali and Khalifa Port): a short access road
 * from the highway row north through the gatehouse's check-in lanes (an avenue: two lanes in, two out) to a loop in
 * front of the terminal. The terminal's driveway and its kerb stops lie on the loop's top, never in a turning head; the
 * lorry holding area is the loop's island. Fixed: the Port Authority's own road. Its foot is the works' entrance.
 */
export const PORT_ENTRANCE: readonly [number, number] = [42, 11];
/** The works' yard gate: both lines west of the access road's foot, so no works vehicle crosses the entrance's junction. */
export const YARD_GATE: readonly [number, number] = [35, 12];
export const PORT_ROADS: readonly RoadDef[] = [
  { cells: [[42, 11], [42, 8]], type: 'avenue', fixed: true },
  { cells: [[42, 8], [39, 8]], type: 'street', fixed: true },
  { cells: [[39, 8], [39, 6]], type: 'street', fixed: true },
  { cells: [[39, 6], [45, 6]], type: 'street', fixed: true },
  { cells: [[45, 6], [45, 8]], type: 'street', fixed: true },
  { cells: [[45, 8], [42, 8]], type: 'street', fixed: true },
];
/** The island inside the loop (its corners): the terminal's forecourt median, kerbed and planted (src/render/ground/forecourt.ts). */
export const PORT_FORECOURT: readonly [readonly [number, number], readonly [number, number]] = [[39, 6], [45, 8]];
/**
 * Where the works' vehicles stand (the owner, November 29: "nobody parks like this on an empty field"): south of the
 * highway row's road reserve, the yard's gate a few cells west of the port's access road (both lines short of its
 * junction). Buses swing round on
 * the open sand and pull up in the line west of its axis, nose to tail towards the highway; lorries swing round at the
 * delivery spot's east end and stand in a loose line along it, facing the highway, each with room to pull out on its
 * own (a pull-through: they leave in any order). The spot's east five cells, across the street from the access road's
 * foot, are the entrance's lorry holding area: a lorry with no free stand waits there, off the street, nose to tail in
 * the same lane, and moves up into a stand as one frees (never in a street's lane or on the band's sand). Both are open sand kept clear (nothing drawn, no growth, no scenery:
 * src/city/desert/siteYard.ts). Row 13, past the reserve band (rows 10-12) round the track (row 11).
 */
export const BUS_LINE: LotDef = { name: 'Works Bus Line', kind: 'square', gx: 24, gy: 13, w: 11, h: 1, opensYear: 1, level: 1, maxLevel: 1, district: 'Port', look: 'worksyard' };
export const DELIVERY_SPOT: LotDef = { name: 'Works Delivery Spot', kind: 'square', gx: 35, gy: 13, w: 11, h: 1, opensYear: 1, level: 1, maxLevel: 1, district: 'Port', look: 'worksyard' };
/**
 * The roadside service area (the coordinator, November 29: as on real highways, ADNOC and ENOC stations): both sides of
 * the highway row are its reserve band, so the petrol station stands just south of it, west of the bus line, its
 * forecourt on a short slip road of its own that crosses the band from the highway row (a dead end: a turning head).
 * Only the petrol station stands here; the slip road is built with it.
 */
export const PETROL_SERVICE = { lot: [17, 13] as const, face: 'e' as const, slip: { cells: [[23, 11], [23, 15]], type: 'street', fixed: true } satisfies RoadDef };
/** The other ways out of town open later, each a stub of the ministry's highway from its map edge. */
export const LATER_GATES: readonly GateDef[] = [
  { id: 'south', name: 'South Road', cell: [31, 64], weight: 1.1, opensYear: 2 },
  { id: 'north', name: 'Airfield Road', cell: [0, 30], weight: 1.2, opensYear: 4 },
  { id: 'east', name: 'Far Shore Road', cell: [71, 28], weight: 0.8, opensYear: 7 },
];
export const LATER_HIGHWAYS: readonly RoadDef[] = [
  { cells: [[31, 62], [31, 64]], type: 'highway', fixed: true, opensYear: 2 },
  { cells: [[0, 30], [2, 30]], type: 'highway', fixed: true, opensYear: 4 },
  { cells: [[69, 28], [71, 28]], type: 'highway', fixed: true, opensYear: 7 },
];
