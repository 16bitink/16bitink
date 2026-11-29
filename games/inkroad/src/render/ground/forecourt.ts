import { CELL } from '../../sim/constants';
import { halfWidth, sidewalkWidth } from '../../sim/roadGeom';
import type { CityView } from '../../sim/types';
import type { Box } from '../geom';
import { INK } from '../style';
import type { Brush } from './roadPaint';

/**
 * The port terminal's forecourt (the coordinator, November 29): the island inside the loop in front of the terminal
 * is a landscaped median, kerbed and planted with palms and shrubs from the scenery set, so the loop reads as the
 * terminal's forecourt, not a ring road round empty sand. Its roads keep their work (the driveway, the kerb stops).
 */
const KERB_STONE = '#efe6d2';
/** Px of the kerb's stone band, and the shadow's offset under it. */
const KERB = 2.2;
const SHADOW = 1.5;
/** Px between palms along the median, and how far in from its ends the first stands. */
const PALM_STEP = 44;
const END_IN = 16;

/** The median's plan box: the loop's inside, short of its roads' paving (null without a forecourt). */
export function forecourtBox(city: Pick<CityView, 'def'>): Box | null {
  const f = city.def.growth?.works.forecourt;
  if (!f) return null;
  const inset = halfWidth({ type: 'street', oneWay: false }) + sidewalkWidth({ type: 'street' });
  const [a, b] = f;
  return { x0: a[0] * CELL + inset, y0: a[1] * CELL + inset, x1: b[0] * CELL - inset, y1: b[1] * CELL - inset };
}

/** The median on the ground: its shadow, the planted bed, the kerb's stone band and its inked edge. */
export function paintForecourt(b: Brush, m: Box): void {
  const { g } = b;
  const w = m.x1 - m.x0, h = m.y1 - m.y0, r = Math.min(h / 2, 8);
  g.save();
  g.fillStyle = 'rgba(40,34,44,0.22)';
  rounded(g, m.x0 + SHADOW, m.y0 + SHADOW, w, h, r);
  g.fill();
  g.fillStyle = KERB_STONE;
  rounded(g, m.x0, m.y0, w, h, r);
  g.fill();
  g.fillStyle = b.pattern('grass');
  rounded(g, m.x0 + KERB, m.y0 + KERB, w - KERB * 2, h - KERB * 2, Math.max(0, r - KERB));
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 0.9;
  rounded(g, m.x0, m.y0, w, h, r);
  g.stroke();
  g.restore();
}

/** A rounded rectangle's path. */
function rounded(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

/** Where the median's plants stand: palms in a row down its middle, a shrub between each two. */
export function forecourtSpots(m: Box): { readonly x: number; readonly y: number; readonly palm: boolean }[] {
  const y = (m.y0 + m.y1) / 2 + 3;
  const len = m.x1 - m.x0 - END_IN * 2;
  const n = Math.max(1, Math.round(len / PALM_STEP));
  const out: { x: number; y: number; palm: boolean }[] = [];
  for (let i = 0; i <= n; i++) {
    const x = m.x0 + END_IN + (len * i) / n;
    out.push({ x, y, palm: true });
    if (i < n) out.push({ x: x + len / n / 2, y: y + 2, palm: false });
  }
  return out;
}
