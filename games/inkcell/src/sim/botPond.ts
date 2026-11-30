import type { CellView, SimView } from './types';

/**
 * Bot plans for chapters 4 and 5 (bot.ts calls these). Same rule as the rest of the bot: only what a player is
 * shown (lit things on screen; light shafts are bright beams through the ice, seen from anywhere; a lost Euglena
 * has an edge arrow, like a loose ring).
 */

export interface Vec { x: number; y: number }
type Shaft = NonNullable<SimView['shafts']>[number];
const norm = (v: Vec): Vec => {
  const l = Math.hypot(v.x, v.y) || 1;
  return { x: v.x / l, y: v.y / l };
};
const dist = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y);

/** A sister, or a lost Euglena you are leading: never food, never a threat. */
export const isFriendView = (c: CellView): boolean => !!c.ally || (c.species === 'euglena' && (c.act === 'lost' || c.act === 'follow' || c.act === 'saved'));

export const litShafts = (v: SimView): Shaft[] => (v.shafts ?? []).filter((s) => s.strength >= 0.5);

export function nearestShaft(v: SimView, p: Vec): Shaft | null {
  let best: Shaft | null = null;
  for (const s of litShafts(v)) if (!best || dist(s, p) - s.r < dist(best, p) - best.r) best = s;
  return best;
}

export const inShaft = (v: SimView, p: Vec, inset = 0): boolean => litShafts(v).some((s) => dist(s, p) < s.r - inset);

function segDist(p: Vec, a: Vec, b: Vec): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
}

/** Lead a following Euglena to the light; else fetch the lost one. Returns a target and a throttle cap. */
export function escortPlan(v: SimView, p: CellView): { target: Vec; throttle: number } | null {
  const follow = v.cells.find((c) => c.species === 'euglena' && c.act === 'follow');
  if (follow) {
    const s = nearestShaft(v, follow);
    if (!s) return null;
    const lag = dist(follow, p);
    return { target: { x: s.x, y: s.y }, throttle: lag > p.r * 6 ? 0.25 : lag > p.r * 4 ? 0.6 : 1 };
  }
  let lost: CellView | null = null;
  for (const c of v.cells) if (c.species === 'euglena' && c.act === 'lost' && (!lost || dist(c, p) < dist(lost, p))) lost = c;
  return lost ? { target: { x: lost.x, y: lost.y }, throttle: 1 } : null;
}

/**
 * Hydra (arms sweep in turns round the body): keep out of the sweeping arm and the next; swim along a resting arm and drop toxin on it from the back vent; with
 * every arm curled, bite the body. `cloud` = toxin cloud radius (wu), `ready` = the gland is ready.
 */
export function hydraPlan(v: SimView, p: CellView, push: Vec, cloud: number, ready: boolean): { target: Vec | null; toxin: boolean } {
  const b = v.boss!;
  const arms = b.tentacles ?? [];
  const armR = b.r * 0.16;
  const from = norm({ x: p.x - b.x, y: p.y - b.y });
  if (b.pose === 'curled') return { target: { x: b.x + from.x * (b.r + p.r * 0.3), y: b.y + from.y * (b.r + p.r * 0.3) }, toxin: false };
  for (const a of arms) {
    if (a.state !== 'sweep') continue;
    const d = segDist(p, a.base, a.tip);
    if (d < p.r * 3.5 + armR) {
      const e = 0.5;
      const gx = segDist({ x: p.x + e, y: p.y }, a.base, a.tip) - d;
      const gy = segDist({ x: p.x, y: p.y + e }, a.base, a.tip) - d;
      push.x += (gx / e) * 2.4;
      push.y += (gy / e) * 2.4;
    }
  }
  const vent = { x: p.x - Math.cos(p.angle) * p.r * 1.3, y: p.y - Math.sin(p.angle) * p.r * 1.3 };
  // arms sweep in turns round the body: keep off the sweeping one and the one after it
  const now = arms.findIndex((a) => a.state === 'sweep');
  const resting = arms.filter((a) => a.state === 'rest').length;
  const risky = new Set(now >= 0 ? (resting >= 3 ? [now, (now + 1) % arms.length] : [now]) : []);
  let best: (typeof arms)[number] | null = null;
  for (let i = 0; i < arms.length; i++) {
    const a = arms[i]!;
    if (a.state === 'rest' && !risky.has(i) && (!best || segDist(p, a.base, a.tip) < segDist(p, best.base, best.tip))) best = a;
  }
  if (!best || !ready) {
    // wait outside the arms' reach, on your side
    const len = arms.length ? Math.max(...arms.map((a) => dist(a.base, a.tip))) : b.r * 3;
    const wait = b.r * 0.85 + len + p.r * 2.5;
    return { target: { x: b.x + from.x * wait, y: b.y + from.y * wait }, toxin: false };
  }
  const toxin = arms.some((a) => a.state !== 'curled' && segDist(vent, a.base, a.tip) < cloud * 0.85 + armR);
  const mid = { x: best.base.x + (best.tip.x - best.base.x) * 0.55, y: best.base.y + (best.tip.y - best.base.y) * 0.55 };
  return { target: mid, toxin };
}

/**
 * Big Daff: while it watches you, hold off to the side of its head (out of the pull) so the sisters can bite its
 * back; while it watches a sister, swing round to its back and bite. Clear of it while it jumps.
 */
export function daffPlan(v: SimView, p: CellView, push: Vec): Vec | null {
  const b = v.boss!;
  const from = norm({ x: p.x - b.x, y: p.y - b.y });
  if (b.pose === 'jumping') {
    if (dist(p, b) < b.r * 3) {
      push.x += from.x * 2;
      push.y += from.y * 2;
    }
    return null;
  }
  const fx = Math.cos(b.angle);
  const fy = Math.sin(b.angle);
  const head = b.head ?? { x: b.x + fx * b.r, y: b.y + fy * b.r, r: b.r * 0.45 };
  if (dist(p, head) < head.r + p.r * 2.5) {
    const n = norm({ x: p.x - head.x, y: p.y - head.y });
    push.x += n.x * 2;
    push.y += n.y * 2;
  }
  const side = fx * from.y - fy * from.x >= 0 ? 1 : -1;
  if (b.target === 0 || !b.weak) {
    const a = b.angle + side * 1.2;
    const reach = b.pull?.r ?? b.r * 2.5;
    const hold = Math.max(b.r * 3.4, reach * 0.8 + b.r);
    return { x: b.x + Math.cos(a) * hold, y: b.y + Math.sin(a) * hold };
  }
  const w = b.weak;
  const back = norm({ x: w.x - b.x, y: w.y - b.y });
  const tx = w.x + back.x * (w.r + p.r * 0.5);
  const ty = w.y + back.y * (w.r + p.r * 0.5);
  if (dist(p, b) < b.r * 2.2) {
    const ahead = from.x * fx + from.y * fy;
    if (ahead > -0.5) {
      // swing round the side, never past the head
      push.x += -fy * side * 1.4 * -1 + from.x * 0.4;
      push.y += fx * side * 1.4 * -1 + from.y * 0.4;
      push.x += -fx * 0.8;
      push.y += -fy * 0.8;
    }
  }
  return { x: tx, y: ty };
}

/** Herd a Volvox into the light: get behind it (away from the nearest shaft) and push through it. */
export function herdPlan(v: SimView, p: CellView, seen: readonly CellView[]): Vec | null {
  let vol: CellView | null = null;
  for (const c of seen) if (c.species === 'volvox' && c.act !== 'home' && c.focus === 'in' && (!vol || dist(c, p) < dist(vol, p))) vol = c;
  if (!vol) return null;
  const s = nearestShaft(v, vol);
  if (!s) return null;
  const to = norm({ x: s.x - vol.x, y: s.y - vol.y });
  const behind = { x: vol.x - to.x * (vol.r + p.r * 1.3), y: vol.y - to.y * (vol.r + p.r * 1.3) };
  if (dist(p, behind) < p.r * 1.6 || dist(p, vol) < vol.r + p.r * 1.2) {
    const ahead = (p.x - vol.x) * to.x + (p.y - vol.y) * to.y;
    if (ahead < 0) return { x: s.x, y: s.y };
  }
  // come round it, not through it
  const side = norm({ x: -to.y, y: to.x });
  const sgn = (p.x - vol.x) * side.x + (p.y - vol.y) * side.y >= 0 ? 1 : -1;
  const ahead = (p.x - vol.x) * to.x + (p.y - vol.y) * to.y;
  if (ahead > -vol.r * 0.5) return { x: vol.x + side.x * sgn * (vol.r + p.r * 2) - to.x * vol.r, y: vol.y + side.y * sgn * (vol.r + p.r * 2) - to.y * vol.r };
  return behind;
}
