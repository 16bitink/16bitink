// The borders of the open sea: swims through the passage from one region to the next, takes pictures on the way, and checks that no fish vanishes or appears before your eyes. BORDER=0, 1 or 2. Run `npx vite build` first.
import { open } from './open.mjs';
const n = Number(process.env.BORDER ?? 0);
const [x0, step] = [[320, 6], [704, 7], [1088, 9]][n];
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const { page, shot, close } = await open();
page.on('pageerror', (e) => problems.push(`page error ${e.message}`));
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
await page.evaluate(() => inkfish2.toSea());
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 25000 });
await ready();
await page.evaluate(([x, y, a]) => { const s = inkfish2.screen(); const w = s.world; w.points = w.level.points[a - 1]; w.step = a; w.you.size = w.level.sizes[a - 1]; w.pending = 0; s.moveTo(...inkfish2.put(x, y)); }, [x0 - 58, -21.5, step]);
await ready();
await page.waitForTimeout(1200);
await page.evaluate(() => {
  window.seen = new Map(); window.jumps = []; window.kinds = [];
  const s = inkfish2.screen(); const w = s.world;
  const tick = () => {
    w.safe = 1; w.pending = 0; w.hearts = 3; w.step = Math.max(w.step, 5);
    const inside = (f) => { const p = f.root.position; return Math.abs(p.x - w.sight.x) < w.sight.across - 0.3 && Math.abs(p.y - w.sight.y) < w.sight.up - 0.3; };
    const now = new Map(w.shoal.map((f) => [f, { in: inside(f), caught: f.caught !== null || f.taker, skin: f.skin }]));
    for (const [f, a] of now) if (window.seen.size && a.in && !window.seen.has(f)) jumps.push(`came ${f.skin} at ${Math.round(f.root.position.x)}`);
    for (const [f, a] of window.seen) if (a.in && !a.caught && !now.has(f) && !f.gone) jumps.push(`went ${f.skin} at ${Math.round(f.root.position.x)}`);
    window.seen = now;
    requestAnimationFrame(tick);
  };
  tick();
});
let k = 0;
let left = 0;
for (const [dx, y] of [[-58, -20], [-45, -24], [-30, -29], [-12, -32], [0, -33], [15, -31], [30, -29], [44, -24.5], [58, -20]]) {
  const t = Date.now();
  while (Date.now() - t < 14000) {
    const far = await page.evaluate(([px, py]) => { const [a, b] = inkfish2.put(px, py); const s = inkfish2.screen(); const p = s.world.you.root.position; s.steerTo(p.x + (a - p.x) * 5, p.y + (b - p.y) * 5); return Math.hypot(a - p.x, b - p.y); }, [x0 + dx, y]);
    if (far < 2.5) break;
    await page.waitForTimeout(40);
  }
  const kinds = await page.evaluate(() => { const c = {}; for (const f of inkfish2.screen().world.shoal) c[f.skin] = (c[f.skin] ?? 0) + 1; return c; });
  console.log(dx, JSON.stringify(kinds));
  const homes = [['prey', 'ember', 'rose'], ['leaflet', 'iris', 'aqua'], ['flurry', 'mint', 'lilac'], ['amber', 'jade', 'azure']].filter((h) => h.some((k) => kinds[k]));
  if (homes.length > 1) left++;
  await shot(`border${n}-${k++}`);
}
const { jumps, x } = await page.evaluate(() => ({ jumps, x: inkfish2.screen().world.you.root.position.x }));
check('got through', x > await page.evaluate((v) => inkfish2.put(v, 0)[0], x0 + 50), x.toFixed(0));
check('fish of both regions swim together', left > 0, String(left));
check('no fish came or went in the picture', jumps.length === 0, jumps.slice(0, 6).join(', '));
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
