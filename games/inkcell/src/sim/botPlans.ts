import type { CellView, LaneView, SimView, WeedView } from './types';

/**
 * Bot plans for the paid chapters' world features and bosses (bot.ts calls
 * these). Same rule as the rest of the bot: only what a player is shown.
 */

export interface Vec { x: number; y: number }
const len = (v: Vec): number => Math.hypot(v.x, v.y);
const norm = (v: Vec): Vec => {
  const l = len(v) || 1;
  return { x: v.x / l, y: v.y / l };
};

/** In the dark only lit things are seen: the player's pool of light and the light sources. */
export function litFilter(v: SimView): (x: number, y: number) => boolean {
  const d = v.dark;
  if (!d || d.level < 0.5) return () => true;
  const p = v.player;
  return (x, y) => Math.hypot(x - p.x, y - p.y) <= d.light || d.sources.some((s) => Math.hypot(x - s.x, y - s.y) <= s.r);
}

/** Rocks as one-point strands for weed steering (ids stable: the rock's own). */
export function solidsOf(v: SimView): WeedView[] {
  const rocks = (v.rocks ?? []).map((r) => ({ id: r.id, points: [{ x: r.x, y: r.y }, { x: r.x, y: r.y }], r: r.r, kind: r.kind }));
  const ice = (v.ice ?? []).map((c) => ({ id: c.id, points: c.points, r: c.r, kind: 'crystal' as const }));
  return [...(v.weeds ?? []), ...rocks, ...ice];
}

/** A round obstacle in the way: aim at its side nearer the goal line. */
export function roundRock(wd: WeedView, p: Vec, goal: Vec, pad: number): Vec {
  const c = wd.points[0]!;
  const to = norm({ x: goal.x - p.x, y: goal.y - p.y });
  const side = (c.x - p.x) * -to.y + (c.y - p.y) * to.x >= 0 ? -1 : 1; // pass on the side away from the centre
  const n = { x: -to.y * side, y: to.x * side };
  const k = wd.r + pad;
  return { x: c.x + n.x * k + to.x * k * 0.3, y: c.y + n.y * k + to.y * k * 0.3 };
}

/** Distance from p to a hazard's edge (circle or polyline). */
function gapTo(h: NonNullable<SimView['hazards']>[number], p: Vec): number {
  if (h.points && h.points.length >= 2) {
    let m = Infinity;
    for (let i = 0; i + 1 < h.points.length; i++) {
      const a = h.points[i]!;
      const b = h.points[i + 1]!;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
      m = Math.min(m, Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t));
    }
    return m - h.r;
  }
  return Math.hypot(p.x - h.x, p.y - h.y) - h.r;
}

/** How risky a point is for the heat: 0 safe, >0 inside (or in a coming blast). */
export function heatRisk(v: SimView, x: number, y: number, pad: number): number {
  let risk = 0;
  for (const h of v.hazards ?? []) {
    const g = gapTo(h, { x, y });
    const blast = h.phase !== 'calm' ? (h.reach ?? h.r * 1.8) - h.r : 0;
    if (g < pad + blast) risk = Math.max(risk, h.phase === 'calm' ? 1 : 4);
  }
  return risk;
}

/** Push out of the heat (and out of a coming blast's reach). */
export function heatPush(v: SimView, p: CellView, push: Vec): void {
  for (const h of v.hazards ?? []) {
    const blast = h.phase !== 'calm' ? (h.reach ?? h.r * 1.8) - h.r : 0;
    const g = gapTo(h, p);
    const margin = p.r * 0.6 + blast;
    if (g > margin) continue;
    const e = 0.5;
    const gx = gapTo(h, { x: p.x + e, y: p.y }) - g;
    const gy = gapTo(h, { x: p.x, y: p.y + e }) - g;
    const k = (h.phase === 'calm' ? 1.2 : 2.6) * Math.min(1.5, 1 - g / (margin + p.r));
    push.x += (gx / e) * k;
    push.y += (gy / e) * k;
  }
}

/** Food near a hazard (inside `within` radii of its edge, but outside it): what a hold goal wants. */
export function nearHeat(v: SimView, x: number, y: number, within: number): boolean {
  return (v.hazards ?? []).some((h) => {
    const g = gapTo(h, { x, y });
    return g > 0 && g < within;
  });
}

/** Lanes: inside one, swim on to its end; else the nearest lane's start. */
export function lanePlan(v: SimView, p: CellView): { target: Vec; inside: boolean } | null {
  const lanes = v.lanes ?? [];
  let best: { target: Vec; inside: boolean } | null = null;
  let bestD = Infinity;
  for (const l of lanes) {
    const at = along(l, p);
    if (at.u >= -0.05 && at.u <= 1 && at.side <= l.r) return { target: { x: l.b.x + at.ux * l.r, y: l.b.y + at.uy * l.r }, inside: true };
    const start = { x: l.a.x + at.ux * l.r * 0.6, y: l.a.y + at.uy * l.r * 0.6 };
    const d = Math.hypot(start.x - p.x, start.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = { target: start, inside: false };
    }
  }
  return best;
}

function along(l: LaneView, p: Vec): { u: number; side: number; ux: number; uy: number } {
  const dx = l.b.x - l.a.x;
  const dy = l.b.y - l.a.y;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L;
  const uy = dy / L;
  return { u: ((p.x - l.a.x) * ux + (p.y - l.a.y) * uy) / L, side: Math.abs((p.x - l.a.x) * uy - (p.y - l.a.y) * ux), ux, uy };
}

/**
 * Captain Zoe: while it lines up, get a sand grain between you and it (it rams the grain and goes dizzy);
 * while it charges at you, swim sideways off its track; while dizzy, go for the tail.
 */
export function zoePlan(v: SimView, p: CellView, push: Vec): Vec | null {
  const b = v.boss!;
  const from = { x: p.x - b.x, y: p.y - b.y };
  if (b.pose === 'dizzy' && b.weak) {
    const t = b.weak;
    const back = norm({ x: t.x - b.x, y: t.y - b.y });
    const tx = t.x + back.x * (t.r + p.r * 0.5);
    const ty = t.y + back.y * (t.r + p.r * 0.5);
    if (len(from) < b.r * 1.6) {
      const n = norm(from);
      const side = n.x * (ty - b.y) - n.y * (tx - b.x) > 0 ? 1 : -1;
      push.x += -n.y * side * 1.2 + n.x * 0.5;
      push.y += n.x * side * 1.2 + n.y * 0.5;
    }
    return { x: tx, y: ty };
  }
  const aim = b.aim ?? { x: Math.cos(b.angle), y: Math.sin(b.angle) };
  if (b.pose === 'charging') {
    const ahead = from.x * aim.x + from.y * aim.y;
    const side = from.x * -aim.y + from.y * aim.x;
    if (ahead > -b.r && Math.abs(side) < b.r + p.r * 2.5) {
      const s = side >= 0 ? 1 : -1;
      push.x += -aim.y * s * 3;
      push.y += aim.x * s * 3;
    }
  }
  // hide behind the sand grain that is cheapest to reach, on the far side from Zoe
  let best: Vec | null = null;
  let bestD = Infinity;
  for (const r of v.rocks ?? []) {
    const away = norm({ x: r.x - b.x, y: r.y - b.y });
    const spot = { x: r.x + away.x * (r.r + p.r * 2.2), y: r.y + away.y * (r.r + p.r * 2.2) };
    if (Math.hypot(spot.x, spot.y) > v.drop.r - p.r * 2) continue;
    const d = Math.hypot(spot.x - p.x, spot.y - p.y) + Math.hypot(r.x - b.x, r.y - b.y) * 0.3;
    if (d < bestD) {
      bestD = d;
      best = spot;
    }
  }
  if (len(from) < b.r * 1.8) {
    const n = norm(from);
    push.x += n.x * 1.2;
    push.y += n.y * 1.2;
  }
  return best;
}

/**
 * Mossy: keep clear of its feet and tube while it walks; when it slurps, come in from the side to
 * within shock reach and press Shock; between slurps, eat.
 */
export function mossyPlan(v: SimView, p: CellView, push: Vec, shockReach: number): { target: Vec | null; shock: boolean } {
  const b = v.boss!;
  const from = { x: p.x - b.x, y: p.y - b.y };
  const d = len(from);
  const n = norm(from);
  const fx = Math.cos(b.angle);
  const fy = Math.sin(b.angle);
  const side = fx * from.y - fy * from.x >= 0 ? 1 : -1;
  const perp = { x: -fy * side, y: fx * side };
  if (b.pose === 'slurping' && b.tube) {
    const tube = b.tube;
    const dt = Math.hypot(p.x - tube.x, p.y - tube.y);
    const ahead = ((p.x - b.x) * fx + (p.y - b.y) * fy) / (d || 1);
    if (ahead > 0.55 && dt < tube.r) {
      push.x += perp.x * 2.4;
      push.y += perp.y * 2.4;
    }
    const inReach = d - b.r <= shockReach * 0.9;
    const spot = { x: b.x + perp.x * (b.r + shockReach * 0.5) - fx * b.r * 0.3, y: b.y + perp.y * (b.r + shockReach * 0.5) - fy * b.r * 0.3 };
    return { target: spot, shock: inReach };
  }
  if (d < b.r * 1.7 + p.r) {
    push.x += n.x * 1.6;
    push.y += n.y * 1.6;
  }
  for (const wv of b.waves ?? []) {
    const ring = Math.hypot(p.x - wv.x, p.y - wv.y);
    if (ring > wv.r && ring - wv.r < wv.band * 1.5) {
      push.x += n.x * 0.6;
      push.y += n.y * 0.6;
    }
  }
  return { target: null, shock: false };
}
