// How long the open sea takes: a bot that only eats plays it faster than real time and says when it reached each size. MINUTES=40 is how much it plays. `FROM=forest|ice|city|heart` begins in that sea, at the size you arrive with; Each part stops at the biggest size its sea allows (or `UNTIL=6`), so the way from one sea to the next is not counted. It stops by itself after SECONDS=65 real ones. The Warm Deep is shut by petals that only the story opens, so eating alone ends at size 10 unless it begins there.
import { open } from './open.mjs';

const { page, close } = await open();
const limit = Number(process.env.MINUTES ?? 40);
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 85000).unref();
await page.evaluate(() => inkfish2.toSea());
await page.waitForFunction(() => inkfish2.screen().ready);
// Size on arrival, and where that sea begins on the plan.
const STARTS = { forest: [4, 448, -11], ice: [6, 781, -7], city: [8, 1160, -6], heart: [10, 1446, -50] };
const from = STARTS[process.env.FROM];
if (from) {
  await page.evaluate(([step, x, y]) => { const s = inkfish2.screen(); const w = s.world; w.points = w.level.points[step - 1]; w.step = step; w.you.size = w.level.sizes[step - 1]; w.pending = 0; s.moveTo(...inkfish2.put(x, y)); }, from);
  await page.waitForFunction(() => inkfish2.screen().ready);
  // Down to the coral there, so that a bitten fish wakes in this sea and not back in the reef.
  await page.evaluate(() => new Promise((done) => { const s = inkfish2.screen(); const w = s.world; const end = performance.now() + 2500; const tick = () => { w.safe = 9; const p = w.you.root.position; s.steerTo(p.x, p.y - 4); if (performance.now() > end) done(); else requestAnimationFrame(tick); }; tick(); }));
}
const out = await page.evaluate(async ([minutes, until, seconds]) => {
  const began = performance.now(); const first = inkfish2.screen().world.step;
  const s = inkfish2.screen(); const w = s.world; const f = w.place.field; const L = w.level;
  const real = s.frame; s.frame = () => undefined; // only this loop moves the sea
  const C = 1.5; const W = Math.ceil(L.world.right / C); const H = Math.ceil((L.surface - L.world.bottom) / C);
  const spot = (k) => [(k % W) * C + C / 2, L.world.bottom + Math.floor(k / W) * C + C / 2];
  const cell = (x, y) => Math.max(0, Math.min(H - 1, Math.floor((y - L.world.bottom) / C))) * W + Math.max(0, Math.min(W - 1, Math.floor(x / C)));
  /** The way to a place, around rock and closed crystals. */
  const route = (x, y) => {
    const p = w.you.root.position; const goal = cell(x, y); const from = cell(p.x, p.y);
    const before = new Int32Array(W * H).fill(-1); before[goal] = goal; const q = [goal];
    for (let n = 0; n < q.length; n++) {
      const k = q[n]; if (k === from) break;
      for (const d of [1, -1, W, -W]) { const m = k + d; if (m < 0 || m >= W * H || before[m] >= 0) continue; const [a, b] = spot(m); if (m !== from && (f.solid(a, b) < w.you.size * 0.8 || w.doors.some((o) => !o.broken && o.need > w.step && Math.hypot(o.x - a, o.y - b) < o.r + w.you.size))) continue; before[m] = k; q.push(m); }
    }
    if (before[from] < 0) return undefined;
    const way = []; for (let k = from; k !== goal; k = before[k]) way.push(spot(before[k])); return way;
  };
  const log = []; let step = w.step; let t = 0; let deaths = 0; let way; let still = 0; let was = [0, 0]; let wander = 0;
  const dt = 1 / 30; const seen = new Set();
  // It goes where the fish suit its size, as a player would. Places of the plan.
  const plan = (...at) => at.map((q) => inkfish2.put(...q));
  const REEF_START = plan([60, -6], [28, 0], [80, -4]);
  const targets = () => ({
    1: REEF_START, 2: plan([130, -10], [110, 0], [170, -14]), 3: plan([200, -8], [230, -6], [290, 1]), 4: plan([448, -8], [430, -13], [384, 1], [500, -13]),
    5: plan([448, -8], [500, -16], [592, -7], [530, -10], [384, 1]), 6: plan([800, -2], [870, -20], [900, -4], [781, -7]), 7: plan([870, -20], [960, -19], [860, -35], [920, -36]),
    8: plan([1190, -8], [1218, -10], [1286, -12], [1340, -11]), 9: plan([1190, -8], [1218, -35], [1340, -11], [1290, -37], [1382, -34]), 10: plan([1288, -56.8], [1218, -35], [1290, -37], [1382, -34]),
    11: plan([1520, -55], [1600, -53], [1532, -45], [1648, -46]), 12: plan([1600, -53]),
  })[w.step >= 10 && w.you.root.position.x > inkfish2.put(1430, 0)[0] ? 11 : w.step];
  const stop = until || w.most;
  let retry = 0; // a way that was not found is not looked for again at once
  while (t < minutes * 60 && w.step < stop && performance.now() - began < seconds * 1000) {
    for (let n = 0; n < 150; n++) {
      document.querySelector('.evolve button')?.click();
      if (!s.ready) break;
      const p = w.you.root.position; let best; let bd = 9 + w.you.size * 5;
      for (const q of [...w.shoal, ...w.predators]) { if (q.size > w.you.size || q.eaten || q.caught !== null || !q.root.visible) continue; const a = q.root.position; const d = Math.hypot(a.x - p.x, a.y - p.y) - (q.home ? 4 : 0); if (d < bd && [0.3, 0.6].every((k) => f.solid(p.x + (a.x - p.x) * k, p.y + (a.y - p.y) * k) > w.you.size * 0.5)) { bd = d; best = a; } }
      const foe = w.predators.find((q) => q.size > w.you.size && !q.eaten && Math.hypot(q.root.position.x - p.x, q.root.position.y - p.y) < 5 + q.size);
      if (foe && still < 40) s.steerTo(p.x * 2 - foe.root.position.x, p.y * 2 - foe.root.position.y);
      else if (best && still < 40) { s.steerTo(p.x + (best.x - p.x) * 2, p.y + (best.y - p.y) * 2); }
      else { if (!way?.length) { const g = targets(); way = t >= retry ? route(...g[wander++ % g.length]) ?? [] : []; if (!way.length) retry = Math.max(retry, t + 1); } while (way.length > 1 && Math.hypot(way[0][0] - p.x, way[0][1] - p.y) < 2) way.shift(); if (way.length <= 1) way = undefined; else s.steerTo(p.x + (way[0][0] - p.x) * 4, p.y + (way[0][1] - p.y) * 4); }
      const h = w.hearts; real(dt, t); t += dt;
      if (Math.hypot(p.x - was[0], p.y - was[1]) < 0.04) still++; else still = Math.max(0, still - 0.3); if (still > 90) { still = 0; way = undefined; } was = [p.x, p.y];
      if (w.hearts > h && h <= 1) deaths++;
      seen.add(Math.floor(p.x / 64));
      if (w.step !== step) { step = w.step; log.push(`size ${step} at ${(t / 60).toFixed(1)} min`); }
    }
    await new Promise((r) => setTimeout(r));
  }
  return { from: first, step: w.step, points: Math.round(w.points), log, real: Math.round((performance.now() - began) / 1000), played: (t / 60).toFixed(1), eaten: w.eaten, deaths, pieces: [...seen], doors: w.doors.map((d) => (d.broken ? 1 : 0)).join(''), at: [w.you.root.position.x, w.you.root.position.y] };
}, [limit, Number(process.env.UNTIL ?? 0), Number(process.env.SECONDS ?? 65)]);
console.log(JSON.stringify(out, null, 1));
// The browser sometimes takes a minute to close; leaving ends it too.
await Promise.race([close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(0);
