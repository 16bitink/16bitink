import { px } from '../sim/constants';

/** Camera follow with a dead zone and a look-ahead in the facing direction (pure, testable). */
export interface CamState {
  x: number;
  y: number;
  look: number;
}

export const CAM = { deadW: px(48), deadH: px(40), look: px(56), lookRate: 3, ease: 8 } as const;

export function followCamera(c: CamState, tx: number, ty: number, facing: number, dt: number, viewW: number, viewH: number, worldW: number, worldH: number): CamState {
  const look = c.look + (facing * CAM.look - c.look) * Math.min(1, CAM.lookRate * dt);
  const cx = c.x + viewW / 2;
  const cy = c.y + viewH / 2;
  const goalX = tx + look;
  let nx = cx;
  let ny = cy;
  if (goalX > cx + CAM.deadW / 2) nx = goalX - CAM.deadW / 2;
  if (goalX < cx - CAM.deadW / 2) nx = goalX + CAM.deadW / 2;
  if (ty > cy + CAM.deadH / 2) ny = ty - CAM.deadH / 2;
  if (ty < cy - CAM.deadH / 2) ny = ty + CAM.deadH / 2;
  const k = Math.min(1, CAM.ease * dt);
  const x = clamp(c.x + (nx - cx) * k, 0, Math.max(0, worldW - viewW));
  const y = clamp(c.y + (ny - cy) * k, 0, Math.max(0, worldH - viewH));
  return { x, y, look };
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
