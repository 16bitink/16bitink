// The story of the open sea in the reef: hears the thump, meets Shelly, fetches her horn from the deep, brings it back and wakes the Reef Giant (which is then beaten by hand: `seaGiants.mjs` plays the fight). `EARLY=1` finds the horn first and has the giant awake. `SIZE=844x390 TOUCH=1` for a phone. Run `npx vite build` first.
import { open } from './open.mjs';
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 110000).unref();
const tag = `${process.env.TOUCH ? 'phone-' : ''}tale-${process.env.EARLY ? 'early-' : ''}`;
const wait = (ms) => page.waitForTimeout(ms);
await page.evaluate(() => inkfish2.toSea());
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await ready();
const now = () => page.evaluate(() => { const s = inkfish2.screen(); return { goal: document.querySelector('.goal').textContent, tale: [...s.tale], bubble: document.querySelector('.bubble.on')?.textContent, msg: document.querySelector('.msg.on')?.textContent }; });
/** Swims towards a place and stays there until something is true. */
const swim = (x, y, until, ms = 20000) => page.evaluate(([px, py, until, ms]) => new Promise((done) => {
  const [x, y] = inkfish2.put(px, py);
  const s = inkfish2.screen(); const w = s.world; const f = new Function('s', `return ${until}`); const t = performance.now();
  const tick = () => { w.safe = 1; w.pending = 0; w.hearts = 3; const p = w.you.root.position; const d = Math.hypot(x - p.x, y - p.y); const k = d > 1 ? 3 : 0.02; s.steerTo(p.x + (x - p.x) * k, p.y + (y - p.y) * k); const ok = f(s); if (ok || performance.now() - t > ms) done(!!ok); else requestAnimationFrame(tick); }; tick();
}), [x, y, until, ms]);
const grow = (step) => page.evaluate((a) => { const w = inkfish2.screen().world; w.step = a; w.you.size = w.level.sizes[a - 1]; w.points = w.level.points[a - 1]; w.pending = 0; }, step);
const go = async (x, y) => { await page.evaluate(([x, y]) => inkfish2.screen().moveTo(...inkfish2.put(x, y)), [x, y]); await ready(); };

check('the goal is the thump', /thump/.test((await now()).goal), (await now()).goal);
if (process.env.EARLY) {
  await grow(12); await go(24, -30.8);
  check('takes the horn before anybody asks', await swim(27, -30.5, `s.tale.has('shelly-item')`, 5000));
  await go(6, 1);
} else {
  await page.waitForFunction(() => /What was that/.test(document.querySelector('.msg.on')?.textContent ?? ''), null, { timeout: 12000 }).then(() => check('the first thump is noticed', true), () => check('the first thump is noticed', false));
  await shot(`${tag}1-thump`);
  await swim(12.4, 2.4, `document.querySelector('.bubble.on')`);
  await wait(500);
  check('Shelly speaks', /Thump/.test((await now()).bubble ?? ''), (await now()).bubble);
  await shot(`${tag}2-shelly`);
  check('and is heard to the end', await swim(12.4, 2.4, `s.tale.has('shelly-met')`, 25000));
  await wait(300);
  check('then you have to grow', /Grow to size 3/.test((await now()).goal), (await now()).goal);
  await grow(3); await go(20, -30);
  await wait(900);
  // At full size for now the giant comes first, so that you can grow again.
  check('the horn shows the way', /Find Shelly|Wake the Reef Giant/.test((await now()).goal), (await now()).goal);
  await shot(`${tag}3-horn`);
  check('takes the horn', await swim(27, -30.5, `s.tale.has('shelly-item')`, 8000));
  await wait(400);
  await go(6, 1); await wait(900);
  check('bring it', /Bring the shell horn|Wake the Reef Giant/.test((await now()).goal), (await now()).goal);
  await shot(`${tag}4-carry`);
}
check('gives it', await swim(12.4, 2.4, `s.tale.has('shelly-done')`));
await swim(12.4, 2.4, 'false', 3300);
await shot(`${tag}5-answer`);
check('she talks on', await swim(12.4, 2.4, `/answered/.test(document.querySelector('.bubble.on')?.textContent ?? '')`, 9000), (await now()).bubble);
await shot(`${tag}6-answered`);
await wait(400);
if (!process.env.EARLY) {
  check('next the giant', /Reef Giant/.test((await now()).goal), (await now()).goal);
  await grow(4); await go(236, 0);
  check('it wakes', await swim(240, 0.5, 's.giants.fight', 9000));
  await page.evaluate(() => { const f = inkfish2.screen().giants.fight; Object.defineProperty(f.giant, 'hits', { get: () => 3 }); });
  check('the sea answers after its farewell', await swim(232, 0, `s.tale.has('shelly-louder')`, 16000));
  await wait(250);
  await shot(`${tag}7-louder`);
  check('and says where to go', /Drowned Forest/.test((await now()).msg ?? ''), (await now()).msg);
  await wait(6500);
  // A passing event (a golden shoal, a pearl rain) takes the goal line for a while.
  await page.evaluate(() => inkfish2.screen().events.stop());
  await wait(600);
  check('then on to the forest', /Drowned Forest|coral|Grow/.test((await now()).goal), (await now()).goal);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('inkfish2:sea')));
  check('all of it is saved', saved.tale.length === 4 && saved.met.includes('npc-shelly'), JSON.stringify(saved.tale));
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
