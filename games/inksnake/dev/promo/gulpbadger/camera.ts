import { ramp } from '../short';
import { LANE_Y, wrap } from './story';

/**
 * The camera looks along the sand line from the python's side: the world is
 * turned a quarter, so the python lies in the lower part of the frame, head
 * up, the badger above it facing down, and the coils fill the empty lower
 * half. It eases up the frame while the badger backs out, and home again.
 */
export const ZOOM = 1.4;
/** Where the camera's point on the sand line sits on screen. */
export const CAM_Y = 935;
const CAM_X0 = 719;

export const cameraAt = (t: number): number => {
  const u = wrap(t);
  return CAM_X0 + 70 * ramp(u, 4.0, 5.5) * (1 - ramp(u, 7.2, 8.4));
};

/** World to screen (before the shake). */
export const toScreen = (x: number, y: number, t: number): { x: number; y: number } => ({
  x: 540 + (y - LANE_Y) * ZOOM,
  y: CAM_Y - (x - cameraAt(t)) * ZOOM,
});
