// What you carry shows beside the goal, goes to the one who misses it, is held and played. WHO=shelly,moss or pebble,tock. `SIZE=844x390 TOUCH=1` for a phone. Run `npx vite build` first.
import { open } from './open.mjs';
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
page.on('console', (m) => { if (m.type() === 'warning') console.log('page says', m.text().slice(0, 300)); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
const HOMES = { shelly: [[13, 3], 3, 700], moss: [[440, -1.5], 6, 3000], pebble: [[826, -6], 7, 4300], tock: [[1197, -8.8], 9, 9300] };
const tag = `${process.env.TOUCH ? 'phone-' : ''}holds-`;
for (const id of (process.env.WHO ?? 'shelly,moss').split(',')) {
  const [at, step, points] = HOMES[id];
  await page.evaluate(([id, step, points]) => localStorage.setItem('inkfish2:sea', JSON.stringify({ version: 4, points, step, pending: 0, own: {}, home: 0, doors: [], secrets: [], pearls: [], stories: [], been: [], met: [], bosses: [], runes: [], tale: [`${id}-met`, `${id}-item`], clock: 0, born: 0 })), [id, step, points]);
  await page.evaluate(() => inkfish2.toSea());
  const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
  await ready();
  // Far enough that nobody speaks yet.
  await page.evaluate(([x, y]) => { const [a, b] = inkfish2.put(x, y); inkfish2.screen().moveTo(a - 9, b + 2); }, at); await ready();
  const swim = (until, ms) => page.evaluate(([[px, py], until, ms]) => new Promise((done) => {
    const [x, y] = inkfish2.put(px, py); const s = inkfish2.screen(); const w = s.world; const f = new Function('s', `return ${until}`); const t = performance.now();
    const tick = () => { w.safe = 10; w.pending = 0; w.hearts = 3; const p = w.you.root.position; const d = Math.hypot(x - p.x, y - p.y); const k = d > 1 ? 3 : 0.02; s.steerTo(p.x + (x - p.x) * k, p.y + (y - p.y) * k); const ok = f(s); if (ok || performance.now() - t > ms) done(!!ok); else requestAnimationFrame(tick); }; tick();
  }), [at, until, ms]);
  // The sound wakes with the first key.
  await page.keyboard.press('Shift');
  await page.waitForTimeout(500);
  const chip = await page.evaluate(() => ({ text: document.querySelector('.carried span')?.textContent, wide: document.querySelector('.carried img')?.naturalWidth }));
  check(`${id}: you see what you carry`, /You carry the/.test(chip.text ?? '') && chip.wide > 0, JSON.stringify(chip));
  await shot(`${tag}${id}-1-carry`);
  check(`${id}: gets it`, await swim(`s.tale.has('${id}-done')`, 9000));
  const heard = await page.evaluate(async () => { for (let i = 0; i < 40; i++) { if (inkfish2.sound?.state().speaking) return true; await new Promise((r) => setTimeout(r, 50)); } return inkfish2.sound?.state(); });
  check(`${id}: is heard`, heard === true, JSON.stringify(heard));
  await swim(`!document.querySelector('.bubble.on')`, 6000); await swim('false', 1500); await shot(`${tag}${id}-2-plays`);
  check(`${id}: the picture is gone`, await page.evaluate(() => !document.querySelector('.carried span')));
  await swim(`document.querySelector('.bubble.on')`, 6000); await swim('false', 900); await shot(`${tag}${id}-3-rests`);
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
