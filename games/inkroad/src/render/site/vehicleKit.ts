/**
 * The kit's figures on foot (src/art/img/part-site-worker-*, dev/art/build_site_vehicles.py). The construction lorries
 * and yard machines are no longer the kit's flat top-down cut-outs: they are painted like the game's other vehicles
 * and baked by the car atlas (src/sim/worksLook.ts, src/render/cars/carAtlas.ts), so they match the road's traffic.
 */
export type VehiclePart = 'worker-walk-0' | 'worker-walk-1' | 'worker-walk-2' | 'worker-walk-3' | 'worker-stand';

/** Image px of each saved figure (test/siteGame.test.ts checks them against the files). */
export const VEHICLE_PX: Readonly<Record<VehiclePart, readonly [number, number]>> = {
  'worker-walk-0': [56, 70], 'worker-walk-1': [54, 73], 'worker-walk-2': [52, 74], 'worker-walk-3': [56, 72], 'worker-stand': [45, 75],
};

/** The texture key of a figure. */
export const vehicleKey = (p: VehiclePart): string => `part-site-${p}`;

/** Plan px a worker stands tall (a little big, so a figure reads on a phone). */
export const WORKER_TALL = 9;
