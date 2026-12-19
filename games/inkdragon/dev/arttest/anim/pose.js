// Animates a built monster in code by moving pieces of its sprite, all on the 1-pixel grid:
// legs step in diagonal pairs, the body breathes (row squash) and bobs, the head lags and lunges,
// the tail sways row by row (a shear, so pixels never rotate), eyes blink and the mouth chomps by sprite swap.
import { SIZE } from './monster.js';

export const PAD_X = 10;
export const PAD_Y = 8;
export const FRAME_W = SIZE + PAD_X * 2;
export const FRAME_H = SIZE + PAD_Y;

const GROUND = 100; // body rows above this line, legs below
const LEG_SRC = 94; // legs start a little higher, behind the body, so a lifted body never shows a gap
const TAIL_PIVOT = 48; // tail rows above this sway; below it they sit behind the rump
const HEAD = { x: 60, h: 72 };
// walk cycle: [pair A offset, pair B offset, body lift]; pairs are diagonal (hind near + fore far, hind far + fore near)
const WALK = [
  [[3, -3], [-2, 0], 0],
  [[1, 0], [0, 0], -1],
  [[-2, 0], [3, -3], 0],
  [[0, 0], [1, 0], -1],
];

const cache = new WeakMap();

// Legs = connected blobs of pixels below the ground line (so a paw is never cut), each extended up into the
// overlap band by column. Sorted by x; alternate legs form the two diagonal pairs.
function findLegs(sprite) {
  const px = sprite.getContext('2d').getImageData(0, 0, SIZE, SIZE).data;
  const solid = (x, y) => px[(y * SIZE + x) * 4 + 3] > 0;
  const label = new Int16Array(SIZE * SIZE).fill(-1);
  const blobs = [];
  for (let y = GROUND; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!solid(x, y) || label[y * SIZE + x] >= 0) continue;
      const id = blobs.length, todo = [[x, y]], cells = [];
      label[y * SIZE + x] = id;
      while (todo.length) {
        const [cx, cy] = todo.pop();
        cells.push([cx, cy]);
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (nx < 0 || nx >= SIZE || ny < GROUND || ny >= SIZE || !solid(nx, ny) || label[ny * SIZE + nx] >= 0) continue;
          label[ny * SIZE + nx] = id;
          todo.push([nx, ny]);
        }
      }
      blobs.push(cells);
    }
  }
  const legs = blobs.filter((c) => c.length >= 12).map((cells) => {
    const xs = cells.map(([x]) => x);
    return { cells, x0: Math.min(...xs), x1: Math.max(...xs), cx: xs.reduce((a, b) => a + b, 0) / xs.length };
  }).sort((a, b) => a.cx - b.cx);
  const owner = (x) => legs.reduce((best, l, i) => {
    const d = x < l.x0 ? l.x0 - x : x > l.x1 ? x - l.x1 : 0;
    return d < best.d ? { i, d } : best;
  }, { i: 0, d: Infinity }).i;
  return legs.map((leg, i) => {
    const c = document.createElement('canvas');
    c.width = SIZE;
    c.height = SIZE;
    const ctx = c.getContext('2d');
    for (const [x, y] of leg.cells) ctx.drawImage(sprite, x, y, 1, 1, x, y, 1, 1);
    for (let y = LEG_SRC; y < GROUND; y++) {
      for (let x = 0; x < SIZE; x++) if (solid(x, y) && owner(x) === i) ctx.drawImage(sprite, x, y, 1, 1, x, y, 1, 1);
    }
    return { canvas: c, pair: i % 2 === 0 ? 1 : 0 };
  });
}

function layers(sprite) {
  let l = cache.get(sprite);
  if (l) return l;
  l = { legs: findLegs(sprite.full) };
  cache.set(sprite, l);
  return l;
}

export function newState(rnd = Math.random) {
  return { t: 0, walk: 0, moving: false, chomp: 0, blink: 0, nextBlink: 1500 + rnd() * 2500, rnd };
}

export function advance(s, dt, moving, stepDistance = 0) {
  const next = { ...s, t: s.t + dt, moving, chomp: Math.max(0, s.chomp - dt), blink: Math.max(0, s.blink - dt) };
  next.walk = moving ? s.walk + stepDistance / 6 : 0; // one walk frame every 6 px travelled
  next.nextBlink = s.nextBlink - dt;
  if (next.nextBlink <= 0) {
    next.blink = 130;
    next.nextBlink = 1800 + s.rnd() * 2800;
  }
  return next;
}

export const startChomp = (s) => ({ ...s, chomp: 240 });

function motion(s) {
  const breath = Math.round(1 + Math.sin((s.t / 1700) * Math.PI * 2)); // 0..2 rows of squash
  const chomping = s.chomp > 0;
  const step = s.moving ? WALK[Math.floor(s.walk) % 4] : [[0, 0], [0, 0], 0];
  const lunge = chomping ? (s.chomp > 120 ? 3 : 1) : 0;
  return {
    squash: chomping && s.chomp < 120 ? 3 : s.moving ? 0 : breath,
    lift: step[2],
    pairs: [step[0], step[1]],
    head: [lunge, s.moving ? 0 : Math.round(0.5 + 0.5 * Math.sin((s.t / 1700) * Math.PI * 2 - 0.9))],
    tail: (s.moving ? 5 : 3) * Math.sin((s.t / (s.moving ? 520 : 1300)) * Math.PI * 2),
    sprite: chomping ? 'chomp' : s.blink > 0 ? 'blink' : 'open',
  };
}

// Draw rows [y0, y1) of src (x range [x0, x1)), squashed into the body's breathing and shifted by (dx, dy).
function rows(ctx, src, x0, x1, y0, y1, squash, dx, dy) {
  const h = GROUND - squash;
  for (let y = 0; y < GROUND; y++) {
    const sy = Math.floor((y - squash) * GROUND / h);
    if (y < squash || sy < y0 || sy >= y1) continue;
    ctx.drawImage(src, x0, sy, x1 - x0, 1, PAD_X + x0 + dx, PAD_Y + y + dy, x1 - x0, 1);
  }
}

export function drawMonster(ctx, monster, s) {
  const m = motion(s);
  const sprite = monster[m.sprite];
  const { legs } = layers(sprite);
  const [tx, ty, tw, th] = monster.tail;
  ctx.imageSmoothingEnabled = false;
  for (const leg of legs) {
    const [dx, dy] = m.pairs[leg.pair];
    ctx.drawImage(leg.canvas, PAD_X + dx, PAD_Y + dy);
  }
  // tail: same row mapping as the body (rows duplicate, never gap), each row sheared by its height above the pivot
  const h = GROUND - m.squash;
  for (let y = 0; y < GROUND; y++) {
    const sy = Math.floor((y - m.squash) * GROUND / h);
    if (y < m.squash || sy < ty || sy >= ty + th) continue;
    const shift = sy < TAIL_PIVOT ? Math.round(m.tail * ((TAIL_PIVOT - sy) / (TAIL_PIVOT - ty)) ** 1.4) : 0;
    ctx.drawImage(sprite.full, tx, sy, tw, 1, PAD_X + tx + shift, PAD_Y + y + m.lift, tw, 1);
  }
  rows(ctx, sprite.body, 0, SIZE, 0, GROUND, m.squash, 0, m.lift);
  rows(ctx, sprite.body, HEAD.x, SIZE, 0, HEAD.h, m.squash, m.head[0], m.lift + m.head[1]);
}
