import { ramp } from '../short';
import type { Pt } from '../sprites';
import { airHeight, APEX_AT, AXIS_Y, BOING_AT, CLONKS, FALL_AT, GULP_AT, HANG_H, LAND_AT, OFF_AT, POP_AT, POP_END, REGRIP_AT, REST_AT, THUD_AT } from './story';

/**
 * The camera: close on the grip, a knock forward on every clonk, up into the
 * night sky after the jump and down again with the fall, in on "delivery.",
 * and back to the grip for the loop.
 */
export interface View {
  readonly x: number;
  readonly y: number;
  readonly zoom: number;
}
/** Where the view's own point lands on screen. */
export const ANCHOR: Pt = { x: 540, y: 930 };

interface Shot extends View {
  readonly t: number;
}
const GRIP = { x: 448, y: 895, zoom: 1.32 } as const;
const STANDOFF = { x: 548, y: 895, zoom: 1.14 } as const;
const LUMP = { x: 590, y: 838, zoom: 1.25 } as const;
const CATCH = { x: 500, y: 540, zoom: 1.14 } as const;
const SKY = { x: 440, y: AXIS_Y - HANG_H + 200, zoom: 1.1 } as const;

const SHOTS: readonly Shot[] = [
  { t: 0, ...GRIP }, { t: OFF_AT - 0.12, ...GRIP }, { t: OFF_AT + 0.22, ...STANDOFF }, { t: BOING_AT, ...STANDOFF },
  { t: APEX_AT, ...SKY }, { t: FALL_AT, ...SKY }, { t: LAND_AT, ...CATCH }, { t: THUD_AT + 0.02, x: 440, y: 885, zoom: 1.24 }, { t: GULP_AT - 0.1, x: 440, y: 885, zoom: 1.27 },
  { t: REST_AT, ...LUMP }, { t: POP_AT, ...LUMP }, { t: POP_END, x: 520, y: 895, zoom: 1.2 }, { t: REGRIP_AT + 0.16, ...GRIP },
];

function shotAt(t: number): View {
  const i = SHOTS.findIndex((s) => t < s.t);
  if (i < 1) return SHOTS[SHOTS.length - 1]!;
  const [a, b] = [SHOTS[i - 1]!, SHOTS[i]!];
  const s = ramp(t, a.t, b.t);
  return { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s, zoom: a.zoom + (b.zoom - a.zoom) * s };
}

/** In the air it goes with the armadillo: a moment late off the ground, down with it into the mouth. */
function airY(t: number): number {
  const late = 0.05 * (1 - ramp(t, APEX_AT - 0.1, APEX_AT + 0.4));
  const from = STANDOFF.y - AXIS_Y;
  const lead = from + (200 - from) * ramp(t, BOING_AT, APEX_AT);
  const sky = AXIS_Y - airHeight(t - late) + lead;
  return sky + (CATCH.y - (AXIS_Y - airHeight(LAND_AT) + 200)) * ramp(t, FALL_AT, LAND_AT);
}

/** A knock forward that springs back. */
const punch = (t: number, at: number, dur: number): number => (t <= at || t >= at + dur ? 0 : ramp(t, at, at + dur * 0.18) * (1 - ramp(t, at + dur * 0.3, at + dur)));

export function viewAt(t: number): View {
  const shot = shotAt(t);
  const knocks = CLONKS.reduce((k, c) => Math.max(k, punch(t, c - 0.02, 0.14)), 0);
  const zoom = shot.zoom * (1 + 0.04 * knocks + 0.09 * punch(t, THUD_AT + 0.04, 0.6));
  return { x: shot.x, y: t > BOING_AT && t < LAND_AT ? airY(t) : shot.y, zoom };
}

export const toScreen = (v: View, p: Pt): Pt => ({ x: ANCHOR.x + (p.x - v.x) * v.zoom, y: ANCHOR.y + (p.y - v.y) * v.zoom });

/** Draws in the world as the camera sees it, shaken by `shake` px. */
export function inWorld(ctx: CanvasRenderingContext2D, v: View, shake: Pt, draw: () => void): void {
  ctx.save();
  ctx.translate(ANCHOR.x + shake.x, ANCHOR.y + shake.y);
  ctx.scale(v.zoom, v.zoom);
  ctx.translate(-v.x, -v.y);
  draw();
  ctx.restore();
}
