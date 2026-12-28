// The open sea, alive: nothing may appear or vanish inside the picture, and flyers keep their size when the fish grows. Counts the fish in view, and the meals hunters take. Run `pnpm build` first.
import { open } from './open.mjs';
const problems = [];
const { page, shot, close } = await open();
page.on('pageerror', (e) => { problems.push(`page error ${e.message}`); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
await page.evaluate(() => inkfish2.toSea());
await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
const swim = async (name, step, from, path, secs) => {
  await page.evaluate(([st, [x, y]]) => {
    const s = inkfish2.screen(); const w = s.world;
    w.points = w.level.points[st - 1]; w.step = st; w.you.size = w.level.sizes[st - 1]; w.pending = 0;
    s.moveTo(...inkfish2.put(x, y));
  }, [step, from]);
  await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
  const got = await page.evaluate(([path, secs, trace]) => new Promise((done) => {
    const s = inkfish2.screen(); const w = s.world;
    const { left } = { left: performance.now() };
    const was = new Map(); let bad = []; let views = []; let i = 0; let taken = 0; const takers = new Set(); let stamp = 0; let since = performance.now(); let alone = 0; let frames = 0; let still = 0; const where = trace ? [] : null; let last = w.you.root.position.clone();
    const shown = (f) => { const q = f.root.position; const v = w.sight; return Math.abs(q.x - v.x) < v.across - f.size * 0.5 && Math.abs(q.y - v.y) < v.up - f.size * 0.3; };
    const tick = () => {
      frames++;
      w.safe = 999; w.pending = 0; w.steering = true;
      const p = w.you.root.position;
      const [a, b] = inkfish2.put(...path[i % path.length]);
      s.steerTo(p.x + (a - p.x) * 5, p.y + (b - p.y) * 5);
      if (Math.hypot(a - p.x, b - p.y) < 3) i++;
      if (p.distanceTo(last) < 0.004) { if (++still > 90) { i++; still = 0; } } else still = 0;
      last = p.clone();
      const all = [...w.shoal, ...w.predators];
      let n = 0;
      for (const f of all) {
        const on = f.root.visible && !(f.away > 0);
        const now = { on, seen: on && shown(f), x: f.root.position.x, y: f.root.position.y, caught: f.caught !== null, taken: !!f.taker };
        const b4 = was.get(f);
        if (now.seen) n++;
        if (b4) {
          if (now.seen && !b4.on) bad.push(`appears ${f.page} ${now.x.toFixed(1)},${now.y.toFixed(1)}`);
          if (now.on && b4.on && Math.hypot(now.x - b4.x, now.y - b4.y) > 2.5 && now.seen && !now.caught) bad.push(`jumps into view ${f.page} ${b4.x.toFixed(1)},${b4.y.toFixed(1)} -> ${now.x.toFixed(1)},${now.y.toFixed(1)} frame ${frames} gap ${Math.round(performance.now() - stamp)} sight ${p2(w.sight.x)},${p2(w.sight.y)}`);
          if (b4.seen && !b4.caught && (!now.on || Math.hypot(now.x - b4.x, now.y - b4.y) > 2.5)) bad.push(`vanishes ${f.page} ${b4.x.toFixed(1)},${b4.y.toFixed(1)} -> ${now.x.toFixed(1)},${now.y.toFixed(1)} caught ${now.caught} frame ${frames} gap ${Math.round(performance.now() - stamp)}`);
        } else if (now.seen && frames > 2) bad.push(`new in view ${f.page}`);
        if (f.taker && !takers.has(f)) { takers.add(f); taken++; } else if (!f.taker) takers.delete(f);
        was.set(f, now);
      }
      since = n ? performance.now() : since; alone = Math.max(alone, (performance.now() - since) / 1000);
      stamp = performance.now();
      views.push(n);
      if (n === 0 && where && frames % 40 === 0) where.push([p2(p.x), p2(p.y), 'view', p2(w.sight.across), p2(w.sight.up), ...w.shoal.map((f) => `${p2(f.root.position.x - w.sight.x)},${p2(f.root.position.y - w.sight.y)}`)].join(' '));
      if (performance.now() - left < secs * 1000) requestAnimationFrame(tick);
      else done({ where: where ?? undefined, bad: [...new Set(bad)].slice(0, 8), badCount: bad.length, least: Math.min(...views), mean: +(views.reduce((x, y) => x + y, 0) / views.length).toFixed(1), alone: +alone.toFixed(1), empty: +(views.filter((v) => v === 0).length / views.length).toFixed(2), taken, fps: Math.round(frames / secs), at: [p2(w.you.root.position.x), p2(w.you.root.position.y)] });
      function p2(v) { return Math.round(v); }
    };
    tick();
  }), [path, secs, !!process.env.TRACE]);
  console.log(name, JSON.stringify(got));
  if (got.badCount) problems.push(`${name}: ${got.badCount} changes inside the picture`);
  // A fish that eats all there is may be alone for a moment, not for long.
  if (got.alone > 5) problems.push(`${name}: ${got.alone} s without a fish`);
  await shot(`alive-${name}`);
};
const flyers = () => page.evaluate(() => { const out = []; inkfish2.stage.scene.traverse((o) => { if (o.userData.flyer && o.visible) out.push([Math.round(o.position.x / 8), +o.scale.y.toFixed(3)]); }); return out; });
const only = process.env.ONLY;
if (only !== 'hall') {
await swim('small', 2, [100, -4], [[130, -4], [150, -3], [176, 0], [150, -3], [110, -5]], 14);
await page.evaluate(() => inkfish2.screen().moveTo(...inkfish2.put(140, 1)));
await page.waitForTimeout(800);
const before = await flyers();
await page.evaluate(() => { const w = inkfish2.screen().world; w.step = 12; w.points = w.level.points[11]; w.you.size = w.level.sizes[11]; w.pending = 0; });
await page.waitForTimeout(2500);
const after = await flyers();
const sizes = (l) => l.map(([, s]) => s).sort().join();
console.log('flyers', before.length, sizes(before) === sizes(after) ? 'same sizes' : `${sizes(before)} -> ${sizes(after)}`);
if (!before.length || sizes(before) !== sizes(after)) problems.push('flyers changed size');
await swim('forest', 6, [540, -14], [[556, -12], [540, -14], [520, -14], [540, -4], [575, 0]], 14);
await swim('city', 10, [1200, -6], [[1225, -5], [1262, -10], [1290, -14], [1262, -10], [1200, -5]], 14);
}
await swim('hall', 10, [1190, -31.8], [[1200, -33.1], [1215, -37], [1228, -37], [1200, -33.1]], only ? 45 : 10);
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
