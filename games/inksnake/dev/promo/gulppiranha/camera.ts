import { ramp } from '../short';
import { groundAt as seriesGround, type GroundLayer, SCREEN_ANCHOR, type View, viewAt as seriesView } from '../gulpcapy/camera';

/**
 * The series' camera (../gulpcapy/camera.ts), pulled back a little and over
 * for the payoff, 4.5–7 s, so the head and the whole round lump behind it are
 * well in frame. The ground is moved by the same screen transform, so it
 * stays fixed under the snake; outside the pull it's the series' camera.
 */
const PULL_ZOOM = 0.25;
const PULL_SHIFT = { x: -110, y: 40 } as const;

/** How far the pull is in, 0 .. 1. */
export const pullAt = (t: number): number => Math.min(ramp(t, 4.45, 4.85), 1 - ramp(t, 6.3, 7.2));

function pullOf(t: number): { k: number; dx: number; dy: number } {
  const w = pullAt(t);
  return { k: 1 - PULL_ZOOM * w, dx: PULL_SHIFT.x * w, dy: PULL_SHIFT.y * w };
}

export function viewAt(t: number): View {
  const v = seriesView(t);
  const { k, dx, dy } = pullOf(t);
  const zoom = v.zoom * k;
  return { x: v.x - dx / zoom, y: v.y - dy / zoom, zoom };
}

export function groundAt(t: number): readonly [GroundLayer, GroundLayer] {
  const { k, dx, dy } = pullOf(t);
  const move = (g: GroundLayer): GroundLayer => ({
    ...g,
    zoom: g.zoom * k,
    x: SCREEN_ANCHOR.x + k * (g.x - SCREEN_ANCHOR.x) + dx,
    y: SCREEN_ANCHOR.y + k * (g.y - SCREEN_ANCHOR.y) + dy,
  });
  const [a, b] = seriesGround(t);
  return [move(a), move(b)];
}
