// The far half of the open sea: swims through the two passages behind the forest, looks into each area, and checks that a big fish goes where it is steered while it eats. `PART=ice` is the sizes, the feast, the first passage and the Frozen Sea; `PART=city` the second passage and the city. Without it, both: that takes over two minutes. Run `pnpm build` first.
import { open } from './open.mjs';

const problems = [];
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
const { page, shot, close } = await open((p) => p.addInitScript(() => {
  window.frames = [];
  let last = performance.now();
  const tick = (now) => { frames.push(now - last); last = now; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}));
page.on('pageerror', () => problems.push('page error'));
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 110000).unref();
const wait = (ms) => page.waitForTimeout(ms);
const rate = () => page.evaluate(() => {
  const f = frames.splice(0).slice(3).sort((a, b) => a - b);
  return { fps: Math.round((f.length / f.reduce((a, b) => a + b, 0)) * 1000), worst: Math.round(f.at(-1)), over50: f.filter((v) => v > 50).length };
});
const memory = () => page.evaluate(() => ({ pieces: inkfish2.screen().stream.here, ...inkfish2.stage.renderer.info.memory, heap: Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1048576) }));
const be = (step) => page.evaluate((a) => { const w = inkfish2.screen().world; w.points = w.level.points[a - 1]; w.step = a; w.you.size = w.level.sizes[a - 1]; w.pending = 0; w.safe = 999; }, step);
const go = async (x, y, name, ms = 1500) => {
  await page.evaluate(([a, b]) => { const s = inkfish2.screen(); s.moveTo(...inkfish2.put(a, b)); s.world.safe = 999; }, [x, y]);
  await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
  await wait(ms);
  // Finding a sight may make a small fish grow, and then it has to pick a card.
  await page.evaluate(() => document.querySelector('.evolve button')?.click());
  if (name) await shot(`far-${name}`);
};
async function through(from) {
  const path = [[-60, -19], [-45, -24], [-30, -29], [-12, -32], [0, -33], [15, -31], [30, -29], [44, -24.5], [58, -20], [70, -13], [77, -9.5]];
  await go(from - 70, -11, '', 2000);
  await rate();
  let most = 0;
  for (const [dx, y] of path) {
    const t = Date.now();
    for (;;) {
      const at = await page.evaluate(([px, py]) => { const [a, b] = inkfish2.put(px, py); const s = inkfish2.screen(); s.world.safe = 999; s.world.pending = 0; const p = s.world.you.root.position; s.steerTo(p.x + (a - p.x) * 5, p.y + (b - p.y) * 5); return { far: Math.hypot(a - p.x, b - p.y), pieces: s.stream.here.length, ready: s.ready, x: p.x, y: p.y }; }, [from + dx, y]);
      most = Math.max(most, at.pieces);
      if (!at.ready) problems.push('waited for the sea while swimming');
      if (at.far < 2.5) break;
      if (Date.now() - t > 14000) { check(`swims on to ${from + dx},${y}`, false, JSON.stringify(at)); await shot('far-stuck'); break; }
      await wait(60);
    }
  }
  console.log(`through the passage at ${from}`, JSON.stringify(await rate()), 'most pieces', most);
}
/** The small fish around you: their sizes, now. */
const around = () => page.evaluate(() => { const v = inkfish2.screen().world.shoal.map((f) => f.size).sort((a, b) => a - b); return { least: +v[0].toFixed(2), most: +v.at(-1).toFixed(2) }; });

await page.evaluate(() => inkfish2.toSea());
await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
const PART = process.env.PART;
if (PART !== 'city') {
// The same water holds the same fish, whoever comes.
await be(12);
await go(40, -3, '1-nursery-full-grown', 2500);
const tiny = await around();
check('small fish stay small for a big fish', tiny.most <= 0.51, JSON.stringify(tiny));
await be(1);
await go(1288, -56.8, '2-throne-tiny', 3000);
const huge = await around();
check('big fish stay big for a tiny one', huge.least >= 1.49, JSON.stringify(huge));

// A feast: steered to the right through a crowd, a full-grown fish never goes faster than it swims.
await be(12);
await go(885, 0.5, '', 1500);
const feast = await page.evaluate(async () => {
  const s = inkfish2.screen(); const w = s.world; const from = w.eaten; let fast = 0; let aside = 0;
  const own = 6.6 * (1 + (w.you.size - 1.28) * 0.4);
  for (let n = 0; n < 240; n++) {
    const p = w.you.root.position; w.safe = 999; w.pending = 0;
    s.steerTo(p.x + 30, p.y);
    // Prey right beside the mouth, over and under it, again and again.
    if (n % 12 === 0) { const f = w.shoal.find((q) => q.caught === null); if (f) { f.size = 1.2; f.root.position.set(p.x + 3.2, p.y + (n % 24 ? 2 : -2), 0); } }
    await new Promise((r) => requestAnimationFrame(r));
    if (n > 60 && w.air <= 0) { fast = Math.max(fast, w.you.v.length() / own); aside = Math.max(aside, Math.abs(w.you.v.y)); }
  }
  return { eaten: w.eaten - from, fast: +fast.toFixed(2), aside: +aside.toFixed(2) };
});
check('bites do not throw a big fish about', feast.eaten >= 8 && feast.fast < 1.1 && feast.aside < 2, JSON.stringify(feast));

await be(7);
await through(704);
await go(800, -4, '3-cliffs');
await go(866, -20, '4-fjord');
await go(920, -36, '5-frozen-deep');
}
if (PART !== 'ice') {
await be(9);
await through(1088);
console.log('in the city', JSON.stringify(await memory()));
await go(1190, -4, '6-streets');
await go(1284, -14, '7-temple');
await go(1218, -33.1, '8-halls');
await be(12);
await go(1300, -55.5, '9-throne', 3000);
await rate();
await wait(1500);
console.log('in the throne room', JSON.stringify(await rate()));
}
console.log(problems.length ? `PROBLEMS: ${[...new Set(problems)].join(', ')}` : 'all ok');
await Promise.race([close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(problems.length ? 1 : 0);
