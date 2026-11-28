import type { Id, Junction, Movement, Road } from '../../sim/types';

/** Words for a movement as a driver would say it: the arm it comes from and which way it turns. */
const COMPASS = ['East', 'South', 'West', 'North'] as const;
const TURN_NAMES = ['straight on', 'right', 'back', 'left'] as const;
const SKIP = 3; // points in from the junction, to read the arm's direction

/** The compass side of a road as it leaves a junction. */
export function compassOf(roads: readonly Road[], j: Junction, roadId: Id): string {
  const pts = roads.find((x) => x.id === roadId)?.line ?? [];
  if (!pts.length) return '';
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  const atStart = Math.hypot(first.x - j.x, first.y - j.y) < Math.hypot(last.x - j.x, last.y - j.y);
  const far = atStart ? pts[Math.min(SKIP, pts.length - 1)]! : pts[Math.max(0, pts.length - 1 - SKIP)]!;
  const q = Math.round(Math.atan2(far.y - j.y, far.x - j.x) / (Math.PI / 2));
  return COMPASS[((q % 4) + 4) % 4]!;
}

/** Which way a movement turns: straight on, right, back or left. Null when the arrow is too short to tell. */
export function turnOf(m: Movement): (typeof TURN_NAMES)[number] | null {
  const a = m.arrow[0];
  const b = m.arrow[1];
  const y = m.arrow[m.arrow.length - 2];
  const z = m.arrow[m.arrow.length - 1];
  if (!a || !b || !y || !z) return null;
  const turn = Math.atan2(z.y - y.y, z.x - y.x) - Math.atan2(b.y - a.y, b.x - a.x);
  return TURN_NAMES[((Math.round(turn / (Math.PI / 2)) % 4) + 4) % 4]!;
}

/** 'From the north, left'. */
export function turnName(roads: readonly Road[], j: Junction, m: Movement): string {
  const from = compassOf(roads, j, m.fromRoad).toLowerCase();
  const turn = turnOf(m);
  return from && turn ? `From the ${from}, ${turn}` : 'One turn';
}
