// The shape of the level, as plain numbers: no graphics here, so it can be checked without a browser.
// solid(x, y) is the distance to rock: above 0 is water, below 0 is inside rock.
export const WORLD = { left: -66, right: 66, bottom: -37, top: 9, surface: 6.5 };
export const START = { x: -24, y: -2 };

/** Body sizes, smallest to full grown, and the points that reach each one. */
export const SIZES = [0.42, 0.56, 0.76, 1.0, 1.28];
export const POINTS = [0, 15, 45, 90, 150];
/** How much room a fish of this size needs on each side. */
export const bodyRadius = (size) => size * 0.7;

const GROUND = [[-66, -9], [-58, -15], [-48, -16], [-40, -10], [-30, -8], [-10, -7.5], [8, -9], [17, -10.5], [24, -14], [29, -31], [40, -33.5], [52, -32], [58, -20], [66, -6]];
/** Rock masses: x, y, half width, half height. The first two are islands that break the surface. */
export const MASSES = [[-37, 6, 8, 6], [23, 4.6, 13.5, 6.4], [-55, -5, 4, 2.2], [-6, 0.4, 3.4, 1.5], [45, -11, 5.5, 2.8], [35.5, -20.5, 3.6, 2], [53, -21, 3.4, 1.8], [57, 1, 4, 2]];
/** Tunnels and chambers cut out of the rock: points along the way, then the half width. */
const CAVES = [
  { path: [[-19, -17], [-19, -17]], r: 3.9 }, { path: [[-9, -17], [-15.5, -17]], r: 1.4 },           // the nest, and its crystal door
  { path: [[30, -19], [18, -17.6], [6, -18], [-4, -17]], r: 1.75 }, { path: [[-5, -17], [-4, -17]], r: 4.4 }, // the crystal hall
  { path: [[-5, -20], [-4, -28]], r: 1.4 }, { path: [[-4, -29], [-3, -29]], r: 3.5 },                 // the vault below it
  { path: [[8, 1.2], [15, 1.6], [22, 1]], r: 1.55 }, { path: [[24, 1.2], [26, 1.2]], r: 3 },           // the spring inside the island
  { path: [[32, -30.5], [24, -31], [15, -30]], r: 1.8 }, { path: [[12, -30], [13, -30]], r: 3.1 },     // the dark cave
];
const CRACK = { path: [[-15.5, -6.4], [-16.2, -10], [-18, -14.5]], r: 0.5 }; // only a small fish fits

/** Doors made of crystal: they break for a fish of size step `need`, or one step sooner for every Jaws evolution. */
export const CRYSTALS = [{ x: -12.4, y: -17, r: 1.5, need: 3 }, { x: -4.6, y: -23.4, r: 1.6, need: 4 }];
/** Water that pushes. Stronger than a fish can swim, unless it is big or has evolved its fins. */
export const CURRENT = { x0: 8, x1: 21, y: 1.4, half: 1.9, push: -10.5, need: 4 };
export const PEARLS = [
  { x: -20, y: -17.4, name: 'the nest', small: true }, { x: -3.4, y: -29.6, name: 'the crystal vault' },
  { x: 25.6, y: 1, name: 'the island spring' }, { x: 11.6, y: -30.4, name: 'the dark cave' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function ground(x) { let i = 1; while (i < GROUND.length - 1 && x > GROUND[i][0]) i++; const [ax, ay] = GROUND[i - 1], [bx, by] = GROUND[i], k = clamp((x - ax) / (bx - ax), 0, 1), s = k * k * (3 - 2 * k); return ay + (by - ay) * s; }
function toPath(path, x, y) { let best = 1e9; for (let i = 1; i < path.length; i++) { const [ax, ay] = path[i - 1], dx = path[i][0] - ax, dy = path[i][1] - ay, l = dx * dx + dy * dy, k = l ? clamp(((x - ax) * dx + (y - ay) * dy) / l, 0, 1) : 0; best = Math.min(best, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } return best; }
const rough = (x, y) => 0.3 * Math.sin(x * 0.9 + Math.sin(y * 0.7) * 1.4) * Math.cos(y * 0.8 + x * 0.23) + 0.14 * Math.sin(x * 2.3 - y * 1.9);

/** The rock before any cave is cut: used for the wall behind the caves, and for how much daylight gets in. */
export function uncut(x, y) {
  const slope = Math.abs(ground(x + 0.5) - ground(x - 0.5)); let d = (y - ground(x)) / Math.hypot(1, slope);
  for (const [mx, my, w, h] of MASSES) { const k = Math.hypot((x - mx) / w, (y - my) / h); d = Math.min(d, (k - 1) * Math.min(w, h)); }
  return Math.min(d, x - WORLD.left - 2, WORLD.right - 2 - x) + rough(x, y);
}
export function solid(x, y) {
  let d = uncut(x, y);
  for (const c of CAVES) d = Math.max(d, c.r - toPath(c.path, x, y) + rough(x * 1.3, y * 1.3) * 0.45);
  return Math.max(d, CRACK.r - toPath(CRACK.path, x, y));
}
/** 0 to 1: daylight fades with depth, and quickly inside caves. */
export const daylight = (x, y) => clamp(1.05 - (WORLD.surface - y) / 46, 0.1, 1) * Math.exp(Math.min(0, uncut(x, y) + 0.4) / 2.6);
export const inCurrent = (x, y) => x > CURRENT.x0 && x < CURRENT.x1 && Math.abs(y - CURRENT.y) < CURRENT.half;

/** What this fish can get past. `step` is 1 to 5, `evo` counts evolutions. */
export const breaks = (door, step, evo) => step + evo.jaws >= door.need;
export const currentPush = (step, evo) => CURRENT.push * (step >= CURRENT.need ? 0.4 : 1) * Math.max(0.12, 1 - evo.fins * 0.5);
export const swimSpeed = (step, evo) => 6.6 * (1 + evo.speed * 0.12);
