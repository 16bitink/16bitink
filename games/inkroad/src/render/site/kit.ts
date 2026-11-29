/**
 * The construction kit of parts (src/art/img/part-site-*.webp, dev/art/build_site_parts.py): each part's saved size in
 * image px and the plan px it is drawn at. Parts are always scaled evenly (never stretched); a part's foot is its
 * bottom centre unless it is a ground decal (centred, drawn in plan) or the crane's jib (in plan, at its pivot).
 */
export type PartName =
  | 'hoarding' | 'hoarding-ns' | 'post' | 'gate' | 'cabin' | 'cabin2' | 'toilet' | 'tank'
  | 'sand-1' | 'sand-2' | 'sand-3' | 'gravel-1' | 'gravel-2' | 'gravel-3'
  | 'steel' | 'blocks' | 'cement' | 'rebar' | 'formwork' | 'bay' | 'scaffold'
  | 'crane-mast' | 'crane-jib' | 'crane-hook' | 'dirt' | 'yard';

/** Image px of each saved part (the cut's output; test/siteParts.test.ts checks them against the files). */
export const PART_PX: Readonly<Record<PartName, readonly [number, number]>> = {
  hoarding: [265, 40], 'hoarding-ns': [11, 93], post: [20, 42], gate: [292, 65], cabin: [118, 97], cabin2: [179, 133],
  toilet: [46, 82], tank: [53, 101], 'sand-1': [71, 39], 'sand-2': [113, 62], 'sand-3': [157, 86],
  'gravel-1': [75, 39], 'gravel-2': [119, 60], 'gravel-3': [151, 79], steel: [185, 59], blocks: [85, 80], cement: [86, 75],
  rebar: [109, 77], formwork: [126, 82], bay: [140, 138], scaffold: [118, 105], 'crane-mast': [64, 145],
  'crane-jib': [324, 40], 'crane-hook': [23, 73], dirt: [206, 102], yard: [227, 111],
};

/** The texture key of a part. */
export const partKey = (p: PartName): string => `part-site-${p}`;

/** Screen px a part of plan width `w` is drawn tall (even scale). */
export const partHeight = (p: PartName, w: number): number => (PART_PX[p][1] * w) / PART_PX[p][0];

/** Plan px wide each part is drawn (about 3.6 px a metre; small items a little big so they read on a phone). */
export const PART_W = {
  cabin: 22, cabin2: 30, toilet: 6, tank: 8, steel: 26, blocks: 9, cement: 9, rebar: 14, formwork: 13,
  stockpile: [10, 16, 22] as const, scaffold: 40, mast: 22, jib: 120, hook: 5,
} as const;

/** Share of the bay picture's height that is one storey (its columns and slab edge; the rest is the slab's top). */
export const BAY_STOREY = 0.5;
/** Share of the mast picture's height from its foot to the jib's seat (the slewing ring under the cab). */
export const MAST_SEAT = 0.8;
/** Rows of the mast picture that are plain lattice (repeated under it when a crane must stand taller). */
export const MAST_LATTICE: readonly [number, number] = [0.3, 0.82];
/** The jib's pivot along its picture (the slewing piece between counter-jib and jib). */
export const JIB_PIVOT = 0.29;
