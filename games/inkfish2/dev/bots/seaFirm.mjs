// Nobody swims through those who tell the story: steers a fish at each of them from three sides. WHO=shelly|moss|pebble|tock. Run `npx vite build` first.
import { open } from './open.mjs';
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const { page, shot, close } = await open();
page.on('pageerror', (e) => problems.push(`page error ${e.message}`));
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 70000).unref();
const id = process.env.WHO ?? 'pebble';
const [at, step, points] = { shelly: [[15.6, 1.6], 3, 400], moss: [[443, -1.2], 5, 1700], pebble: [[829.3, -5.5], 7, 4300], tock: [[1197, -12], 9, 9300] }[id];
await page.evaluate(([step, points]) => localStorage.setItem('inkfish2:sea', JSON.stringify({ version: 4, points, step, pending: 0, own: {}, home: 0, doors: [], secrets: [], pearls: [], stories: [], been: [], met: [], bosses: [], runes: [], tale: [], clock: 0, born: 0 })), [step, points]);
await page.evaluate(() => inkfish2.toSea());
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await ready();
await page.evaluate((p) => { const [x, y] = inkfish2.put(...p); inkfish2.screen().moveTo(x - 9, y + 4); }, at); await ready();
await page.waitForFunction(() => inkfish2.screen().world.firm().length > 0, null, { timeout: 9000 });
for (const [name, dx, dy] of [['left', -8, 1], ['above', 0.5, 7], ['right', 8, 1]]) {
  const out = await page.evaluate(([dx, dy]) => new Promise((done) => {
    const s = inkfish2.screen(); const w = s.world; const you = w.you.root.position;
    const mid = () => { const b = w.firm(); return [b.reduce((n, o) => n + o.x, 0) / b.length, b.reduce((n, o) => n + o.y, 0) / b.length]; };
    // How deep the line through your body lies in theirs: more than nothing is through it.
    const deep = () => { let most = -9; const c = Math.cos(w.you.inner.rotation.z); const n = Math.sin(w.you.inner.rotation.z); for (const b of w.firm()) for (let i = -1; i <= 1.2; i += 0.1) { const [x, y] = [you.x + c * w.you.dir * i * w.you.size - b.x, you.y + n * i * w.you.size - b.y]; const k = Math.max(-1.15 * b.size, Math.min(b.front * b.size, x * b.ux + y * b.uy)); most = Math.max(most, b.size * 0.5 - Math.hypot(x - b.ux * k, y - b.uy * k)); } return most; };
    let phase = 0; let t = performance.now(); let worst = -9; let fast = 0; let last = [you.x, you.y];
    const tick = () => {
      w.safe = 9; w.pending = 0; w.hearts = 3; const [mx, my] = mid(); const now = performance.now();
      const to = phase ? [mx, my] : [mx + dx, my + dy];
      const k = phase ? 4 : 2; s.steerTo(you.x + (to[0] - you.x) * k, you.y + (to[1] - you.y) * k);
      fast = Math.max(fast, Math.hypot(you.x - last[0], you.y - last[1])); last = [you.x, you.y];
      if (!phase && (Math.hypot(to[0] - you.x, to[1] - you.y) < 1.5 || now - t > 5000)) { phase = 1; t = now; }
      else if (phase) worst = Math.max(worst, deep());
      if (phase && now - t > 3500) return done({ worst: +worst.toFixed(2), jump: +fast.toFixed(2), size: w.you.size });
      requestAnimationFrame(tick);
    }; tick();
  }), [dx, dy]);
  check(`${id} from ${name}: stays outside`, out.worst < 0.12, JSON.stringify(out));
  check(`${id} from ${name}: no jump`, out.jump < 1.2);
  await shot(`firm-${id}-${name}`);
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
