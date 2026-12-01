import { type Pt } from '../../../src/art/pen';
import { rngOf } from '../otterpocket/brush';

/**
 * The map, in screen px (the whole map view fills the 1080 × 1920 frame): a
 * schematic of the land round Tokyo Bay (our own drawing, not a copy of any
 * map), the 36 towns where the oat flakes go, a schematic rail network of our
 * own between them, and the slime mould's network, which runs along nearly
 * the same lines (about as efficient: most links shared, a few different).
 *
 * The network sits between y ≈ 540 and 1220, in the band the apps leave
 * clear; south of it are the peninsulas and the sea (and the credit).
 */

/** The sea: Sagami Bay, Tokyo Bay up to its head, the Boso coast and the open ocean. Land is everything else. */
export const SEA: readonly Pt[] = [
  [0, 1330], [80, 1306], [200, 1296], [300, 1336], [352, 1470], [408, 1572], [452, 1500], [446, 1420], [466, 1330], [452, 1250],
  [462, 1170], [478, 1090], [506, 1010], [552, 972], [604, 980], [652, 1012], [676, 1074], [672, 1150], [650, 1236], [624, 1330],
  [596, 1430], [566, 1540], [604, 1652], [652, 1762], [722, 1862], [852, 1822], [962, 1722], [1080, 1640], [1080, 1920], [0, 1920],
].map(([x, y]) => ({ x: x!, y: y! }));

/** Is `p` in the sea (even-odd ray test)? */
export function inSea(p: Pt): boolean {
  let inside = false;
  for (let i = 0, j = SEA.length - 1; i < SEA.length; j = i++) {
    const a = SEA[i]!;
    const b = SEA[j]!;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/** Does the segment a–b stay on land (sampled every 4 px)? */
export function onLand(a: Pt, b: Pt): boolean {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 0; i <= n; i++) if (inSea({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) return false;
  return true;
}

/** The 36 towns (0 is Tokyo, where the mould starts). */
export const TOWNS: readonly Pt[] = [
  [540, 880],
  [420, 830], [470, 755], [604, 758], [682, 838], [650, 928], [474, 948],
  [300, 860], [330, 735], [418, 648], [560, 622], [700, 680], [800, 788], [806, 918], [764, 1040],
  [430, 1056], [398, 1146], [298, 1004], [176, 902], [196, 762], [262, 628], [366, 560], [520, 548],
  [676, 572], [832, 640], [936, 742], [968, 878], [900, 1008], [828, 1132], [770, 1206], [380, 1214],
  [232, 1150], [112, 1046], [104, 1196], [292, 1204], [996, 586],
].map(([x, y]) => ({ x: x!, y: y! }));
export const TOKYO = TOWNS[0]!;

type Link = readonly [number, number];

/** Our own schematic railway: lines out from Tokyo, branches and a few cross links. */
export const RAIL: readonly Link[] = [
  [0, 1], [1, 7], [7, 18], [7, 19], [18, 32],
  [0, 2], [2, 8], [2, 9], [9, 21], [8, 20], [20, 19],
  [0, 3], [3, 10], [10, 22], [3, 11], [11, 23], [9, 10],
  [0, 4], [4, 12], [12, 24], [24, 35], [24, 25], [12, 25],
  [0, 5], [5, 13], [13, 26], [5, 14], [14, 27], [14, 28], [28, 29], [13, 27],
  [0, 6], [6, 15], [15, 16], [16, 30], [16, 34], [34, 33], [1, 17], [17, 31], [31, 34],
];

/** The mould's main tubes: the railway minus two links, plus three of its own. */
export const MOULD_ONLY: readonly Link[] = [[6, 17], [22, 23], [26, 27]];
const RAIL_ONLY: readonly Link[] = [[9, 10], [13, 27]];
const same = (a: Link, b: Link): boolean => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
export const SHARED: readonly Link[] = RAIL.filter((l) => !RAIL_ONLY.some((r) => same(l, r)));
export const TUBES: readonly Link[] = [...SHARED, ...MOULD_ONLY];

/** How the mould's growth front stretches: a little wider than tall, like the land it covers. */
export const FRONT_STRETCH = { x: 1, y: 0.82 } as const;
/** Distance from Tokyo as the growth front measures it. */
export const reach = (p: Pt): number => Math.hypot((p.x - TOKYO.x) / FRONT_STRETCH.x, (p.y - TOKYO.y) / FRONT_STRETCH.y);
export const FAR = Math.max(...TOWNS.map(reach));

export interface Tube {
  readonly a: number;
  readonly b: number;
  /** The tube's centre line, from the end nearer Tokyo. */
  readonly line: readonly Pt[];
  /** Its width in px. */
  readonly w: number;
  /** Its width factor at each point of the line: swollen where it meets a flake, uneven along the way. */
  readonly shape: readonly number[];
  readonly shared: boolean;
}

function shapeOf(n: number, seed: number): number[] {
  const rng = rngOf(seed);
  const [p1, p2] = [rng() * 6.28, rng() * 6.28];
  return Array.from({ length: n }, (_, i) => {
    const s = i / (n - 1);
    return 0.86 + 0.16 * Math.sin(s * 9 + p1) + 0.09 * Math.sin(s * 23 + p2) + 0.4 * Math.exp(-((s / 0.07) ** 2)) + 0.4 * Math.exp(-(((1 - s) / 0.07) ** 2));
  });
}


/** A gently wandering line from a to b: the mould never goes quite straight. */
function wander(a: Pt, b: Pt, seed: number, amount: number): Pt[] {
  const rng = rngOf(seed);
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const n = { x: -(b.y - a.y) / len, y: (b.x - a.x) / len };
  const j1 = (rng() - 0.5) * 2 * amount * len;
  const j2 = (rng() - 0.5) * 2 * amount * len;
  const steps = Math.max(8, Math.round(len / 9));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const s = i / steps;
    const off = j1 * Math.sin(Math.PI * s) + j2 * Math.sin(2 * Math.PI * s) * 0.5 + amount * len * 0.09 * Math.sin(s * 17 + seed) * Math.sin(Math.PI * s);
    return { x: a.x + (b.x - a.x) * s + n.x * off, y: a.y + (b.y - a.y) * s + n.y * off };
  });
}

/** The mould's tubes, thickest near Tokyo, where the flow is greatest. */
export const MOULD_TUBES: readonly Tube[] = TUBES.map(([p, q], i) => {
  const [a, b] = reach(TOWNS[p]!) <= reach(TOWNS[q]!) ? [p, q] : [q, p];
  const mid = reach({ x: (TOWNS[a]!.x + TOWNS[b]!.x) / 2, y: (TOWNS[a]!.y + TOWNS[b]!.y) / 2 });
  const line = wander(TOWNS[a]!, TOWNS[b]!, 101 + i * 7, 0.07);
  return { a, b, line, w: 21 - 11 * Math.min(1, mid / FAR), shape: shapeOf(line.length, 700 + i), shared: i < SHARED.length };
});

/** The railway's lines, drawn straight-ish (a schematic). */
export const RAIL_LINES: readonly { readonly line: readonly Pt[]; readonly shared: boolean }[] = RAIL.map(([p, q], i) => ({
  line: wander(TOWNS[p]!, TOWNS[q]!, 501 + i * 5, 0.015),
  shared: !RAIL_ONLY.some((r) => same(r, [p, q])),
}));

export interface MeshLink {
  readonly a: Pt;
  readonly b: Pt;
  /** Where the growth front reaches it. */
  readonly at: number;
  readonly w: number;
  /** A bend in the middle, so the web isn't ruled straight. */
  readonly mid: Pt;
}

/**
 * The first, dense web the mould spreads as it grows (most of it is given up
 * later): points scattered over the land it explores, each joined to its
 * nearest neighbours.
 */
export const MESH: readonly MeshLink[] = (() => {
  const rng = rngOf(2010);
  const pts: Pt[] = [...TOWNS];
  while (pts.length < 300) {
    const p = { x: 70 + rng() * 950, y: 520 + rng() * 720 };
    if (inSea(p) || reach(p) > FAR + 30) continue;
    if (pts.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 30)) continue;
    pts.push(p);
  }
  const out: MeshLink[] = [];
  const seen = new Set<string>();
  pts.forEach((p, i) => {
    const near = pts.map((q, j) => ({ j, d: Math.hypot(q.x - p.x, q.y - p.y) })).filter((n) => n.j !== i).sort((x, y) => x.d - y.d).slice(0, 3);
    for (const { j } of near) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const q = pts[j]!;
      if (!onLand(p, q)) continue;
      const [a, b] = reach(p) <= reach(q) ? [p, q] : [q, p];
      const l = Math.hypot(b.x - a.x, b.y - a.y);
      const bend = (rng() - 0.5) * 0.35 * l;
      out.push({ a, b, at: reach(a), w: 2.2 + rng() * 2.6, mid: { x: (a.x + b.x) / 2 - ((b.y - a.y) / l) * bend, y: (a.y + b.y) / 2 + ((b.x - a.x) / l) * bend } });
    }
  });
  return out;
})();

/** Outer towns where the mould keeps a fan-shaped front exploring outwards, and which way it points. */
export const FANS: readonly { readonly town: number; readonly r: number }[] = [
  { town: 32, r: 92 }, { town: 20, r: 80 }, { town: 25, r: 74 }, { town: 35, r: 84 }, { town: 26, r: 88 }, { town: 18, r: 78 },
];
export const fanDir = (town: number): number => Math.atan2(TOWNS[town]!.y - TOKYO.y, TOWNS[town]!.x - TOKYO.x);
