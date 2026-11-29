import type { SandCarView, WorksLoad } from '../../sim/types';
import { sizeOf } from '../../sim/vehicleSize';

/**
 * The works vehicles and workers of the kit (src/art/img/part-site-*, dev/art/build_site_vehicles.py): top-down, nose
 * right, all cut at one sheet scale. A lorry is drawn by its load (aggregate by tipper, concrete by mixer, steel,
 * blocks, cement and cabins by flatbed), its moving piece (the tipper's bed, the mixer's drum) set on its chassis by
 * its handling (docs/inkroad-build.md "Construction (part B): motions and drawn deliveries").
 */
export type VehiclePart =
  | 'tipper' | 'tipper-bed-0' | 'tipper-bed-1' | 'tipper-bed-2'
  | 'mixer' | 'mixer-drum-0' | 'mixer-drum-1' | 'mixer-drum-2'
  | 'flatbed-steel' | 'flatbed-blocks' | 'flatbed' | 'loader' | 'forklift-load' | 'forklift'
  | 'worker-walk-0' | 'worker-walk-1' | 'worker-walk-2' | 'worker-walk-3' | 'worker-stand';

/** Image px of each saved part (test/siteParts.test.ts checks them against the files). */
export const VEHICLE_PX: Readonly<Record<VehiclePart, readonly [number, number]>> = {
  tipper: [287, 92], 'tipper-bed-0': [194, 97], 'tipper-bed-1': [193, 133], 'tipper-bed-2': [103, 143],
  mixer: [288, 91], 'mixer-drum-0': [208, 80], 'mixer-drum-1': [191, 79], 'mixer-drum-2': [193, 80],
  'flatbed-steel': [352, 98], 'flatbed-blocks': [331, 99], flatbed: [336, 99], loader: [275, 107],
  'forklift-load': [158, 73], forklift: [160, 72],
  'worker-walk-0': [56, 70], 'worker-walk-1': [54, 73], 'worker-walk-2': [52, 74], 'worker-walk-3': [56, 72], 'worker-stand': [45, 75],
};

/** The texture key of a vehicle part. */
export const vehicleKey = (p: VehiclePart): string => `part-site-${p}`;

/** Plan px per image px for the whole sheet: the empty flatbed is a lorry's body long (the others keep their size to it). */
export const SHEET_K = sizeOf('truck').len / VEHICLE_PX.flatbed[0];
/** Plan px a worker stands tall (a little big, so a figure reads on a phone). */
export const WORKER_TALL = 9;

/** One picture of a vehicle: `u` plan px along its heading from the body's middle (+ towards the nose). */
export interface VehicleLayer { readonly part: VehiclePart; readonly u: number; readonly w: number }

/** The lorry drawn for a load: tipper, mixer or flatbed. */
export const chassisFor = (load: WorksLoad): 'tipper' | 'mixer' | 'flatbed' =>
  load === 'aggregate' || load === 'asphalt' ? 'tipper' : load === 'concrete' ? 'mixer' : 'flatbed';

/** The tipper's bed pose through a tip: flat, half up, full up at the middle of its time, then down again. */
export function bedPose(handled: number): 0 | 1 | 2 {
  if (handled <= 0 || handled >= 1) return 0;
  const up = handled < 0.5 ? handled / 0.5 : (1 - handled) / 0.5;
  return up < 0.35 ? 1 : 2;
}

/** The mixer's drum frame: it turns all the time, faster while it pours. */
export const drumFrame = (t: number, pouring: boolean): 0 | 1 | 2 => (Math.floor(t * (pouring ? 6 : 2)) % 3) as 0 | 1 | 2;

/** Share of a lift by which the load is off the flatbed (the loader carries it to the stack after). */
export const LIFTED = 0.5;

/** A flatbed's picture: loaded by its load until it is lifted off, then empty. */
export function flatbedPart(load: WorksLoad, handled: number): VehiclePart {
  if (handled >= LIFTED) return 'flatbed';
  return load === 'steel' ? 'flatbed-steel' : 'flatbed-blocks';
}

/** A layer set on its chassis's rear (the bed's hinge, the drum's foot), centred across. */
const onRear = (chassis: VehiclePart, part: VehiclePart): VehicleLayer => {
  const cw = VEHICLE_PX[chassis][0] * SHEET_K, w = VEHICLE_PX[part][0] * SHEET_K;
  return { part, u: -cw / 2 + w / 2, w };
};

/** Every picture of a works lorry now, back to front; none for a vehicle the kit does not draw (a bus, a car). */
export function lorryLayers(v: Pick<SandCarView, 'kind' | 'load' | 'handled' | 'speed'>, t: number): VehicleLayer[] {
  if (v.kind !== 'truck' || !v.load || v.load === 'crew') return [];
  const h = v.handled ?? 0;
  const c = chassisFor(v.load);
  if (c === 'flatbed') { const p = flatbedPart(v.load, h); return [{ part: p, u: 0, w: VEHICLE_PX[p][0] * SHEET_K }]; }
  const base: VehicleLayer = { part: c, u: 0, w: VEHICLE_PX[c][0] * SHEET_K };
  if (c === 'tipper') return [base, onRear(c, `tipper-bed-${bedPose(h)}` as VehiclePart)];
  return [base, onRear(c, `mixer-drum-${drumFrame(t, h > 0 && h < 1)}` as VehiclePart)];
}
