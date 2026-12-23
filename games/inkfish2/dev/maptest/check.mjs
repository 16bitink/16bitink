// Floods the map with every size and every set of evolutions, and fails if a fish can be trapped or a pearl can't be reached.
import { WORLD, START, SIZES, PEARLS, CRYSTALS, solid, bodyRadius, breaks, inCurrent, currentPush, swimSpeed } from './field.js';
const C = 0.125, W = Math.round((WORLD.right - WORLD.left) / C), H = Math.round((WORLD.surface - WORLD.bottom) / C), D = new Float32Array(W * H);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) D[j * W + i] = solid(WORLD.left + i * C, WORLD.bottom + j * C);
const cell = (p) => Math.round((p.y - WORLD.bottom) / C) * W + Math.round((p.x - WORLD.left) / C);
function flood(from, step, evo) {
  const r = bodyRadius(SIZES[step - 1]), beatsCurrent = swimSpeed(step, evo) + currentPush(step, evo) > 0.5, seen = new Uint8Array(W * H), q = [from]; seen[from] = 1;
  while (q.length) { const k = q.pop(), i = k % W, x = WORLD.left + i * C, y = WORLD.bottom + ((k / W) | 0) * C;
    for (const n of [k - 1, k + 1, k - W, k + W]) { if (n < 0 || n >= D.length || seen[n] || D[n] < r) continue; const nx = WORLD.left + (n % W) * C, ny = WORLD.bottom + ((n / W) | 0) * C;
      if (CRYSTALS.some((c) => !breaks(c, step, evo) && Math.hypot(nx - c.x, ny - c.y) < c.r + r)) continue; if (n === k + 1 && inCurrent(x, y) && !beatsCurrent) continue; seen[n] = 1; q.push(n); } }
  return seen;
}
const near = (seen, p) => { for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) if (seen[cell(p) + a * W + b]) return true; return false; };
const show = (step, evo) => { const s = flood(cell(START), step, evo); return PEARLS.map((p) => (near(s, p) ? 1 : 0)); };
let bad = 0; const want = (label, got, exp) => { const ok = got.join() === exp.join(); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', label.padEnd(34), 'nest,vault,spring,dark =', got.join(' '), ok ? '' : `expected ${exp.join(' ')}`); };
const none = { jaws: 0, fins: 0, glow: 0, speed: 0 };
want('step 1, tiny', show(1, none), [1, 0, 0, 1]); want('step 2', show(2, none), [1, 0, 0, 1]);
want('step 2 + fins', show(2, { ...none, fins: 1 }), [1, 0, 1, 1]); want('step 3 + 3 quick tails', show(3, { ...none, speed: 3 }), [1, 0, 0, 1]); want('step 3, no help', show(3, none), [1, 0, 0, 1]); want('step 3 + jaws', show(3, { ...none, jaws: 1 }), [1, 1, 0, 1]);
want('step 4, no help', show(4, none), [1, 1, 1, 1]); want('step 5, no help', show(5, none), [1, 1, 1, 1]);
// Growing anywhere you could be must never trap you: from each pearl, the next size up still gets back to the start.
for (let step = 1; step < 5; step++) for (const evo of [none, { ...none, jaws: 1 }, { ...none, fins: 1 }]) { const s = flood(cell(START), step, evo); for (const p of PEARLS) if (near(s, p)) { const up = flood(cell(p), step + 1, evo); if (!near(up, START)) { bad++; console.log('FAIL trapped in', p.name, 'after growing to step', step + 1, JSON.stringify(evo)); } } }
console.log(bad ? `${bad} problems` : 'no traps, every pearl can be reached'); process.exit(bad ? 1 : 0);
