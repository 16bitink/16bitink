// The Warm Deep and the end of the story. PART=way: the first petals open with a wave, a wave carries you, a song. PART=end: three songs are known already, the last one opens the last petals, then the heart and the ending. PART=look: pictures of the halls. Run `npx vite build` first.
import { open } from './open.mjs';
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') console.log('page says', m.text().slice(0, 300)); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 110000).unref();
const tag = `${process.env.TOUCH ? 'phone-' : ''}heart-`;
const wait = (ms) => page.waitForTimeout(ms);
const PART = process.env.PART ?? 'way';
const tale = ['shelly', 'moss', 'pebble', 'tock'].flatMap((q) => ['met', 'item', 'done', 'louder'].map((m) => `${q}-${m}`));
const bosses = ['reefback', 'oldeel', 'hailback', 'warden'];
await page.evaluate(([tale, bosses]) => {
  const been = Array.from({ length: 9000 }, (_, i) => i).filter((i) => Math.sin(i * 0.002) > -0.6);
  localStorage.setItem('inkfish2:sea', JSON.stringify({ version: 4, points: 12700, step: 10, pending: 0, own: {}, home: 0, doors: [], secrets: [], pearls: [], stories: [], been, met: [], bosses, runes: [], tale, clock: 0, born: 0 }));
}, [PART === 'way' || PART === 'look' ? tale : [...tale, 'heart-way', 'heart-horn', 'heart-pipe', 'heart-seed'], bosses]);
await page.evaluate(() => inkfish2.toSea());
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await ready();
const now = () => page.evaluate(() => { const s = inkfish2.screen(); const p = s.world.you.root.position; return { goal: document.querySelector('.goal').textContent, step: s.heart.step, tale: [...s.tale].filter((m) => m.startsWith('heart')), msg: document.querySelector('.msg.on')?.textContent, at: [p.x.toFixed(1), p.y.toFixed(1)].join() }; });
const swim = (x, y, until, ms = 15000) => page.evaluate(([x, y, until, ms]) => new Promise((done) => {
  [x, y] = inkfish2.put(x, y); const s = inkfish2.screen(); const w = s.world; const f = new Function('s', `return ${until}`); const t = performance.now();
  const tick = () => { w.safe = 1; w.pending = 0; w.hearts = 3; const p = w.you.root.position; const d = Math.hypot(x - p.x, y - p.y); const k = d > 1.5 ? 3 : 0.02; s.steerTo(p.x + (x - p.x) * k, p.y + (y - p.y) * k); const ok = f(s); if (ok || performance.now() - t > ms) done(!!ok); else requestAnimationFrame(tick); }; tick();
}), [x, y, until, ms]);
const go = async (x, y) => { await page.evaluate(([x, y]) => inkfish2.screen().moveTo(...inkfish2.put(x, y)), [x, y]); await ready(); };
const fps = () => page.evaluate(() => new Promise((done) => { let n = 0; const t = performance.now(); const f = () => (++n, performance.now() - t > 1500 ? done(Math.round(n / 1.5)) : requestAnimationFrame(f)); requestAnimationFrame(f); }));

if (PART === 'way') {
  check('the thump shows the way', /behind the Throne Room/.test((await now()).goal), (await now()).goal);
  await go(1394, -57.6);
  await wait(500);
  await shot(`${tag}1-petals`);
  check('the first petals open with a wave', await swim(1388, -57.6, `s.tale.has('heart-way')`, 14000), JSON.stringify(await now()));
  await wait(500); await shot(`${tag}2-opening`);
  await wait(1500); await shot(`${tag}3-open`);
  check('and let you in', await swim(1424, -55, `s.world.you.root.position.x > inkfish2.put(1412, 0)[0]`, 12000), JSON.stringify(await now()));
  await go(1448, -51); await wait(700); await shot(`${tag}4-first-hall`);
  const from = await page.evaluate(() => inkfish2.screen().world.you.root.position.x);
  await page.evaluate(() => { window.pushed = 0; const s = inkfish2.screen(); const tick = () => { window.pushed = Math.max(window.pushed, s.world.push.length()); requestAnimationFrame(tick); }; tick(); });
  await wait(9000);
  check('a wave carries you', (await page.evaluate(() => window.pushed)) > 5, `${from} -> ${(await now()).at} most ${await page.evaluate(() => window.pushed.toFixed(1))}`);
  await go(1498, -56); await wait(500); await shot(`${tag}5-song`);
  check('the first song', await swim(1511, -52.5, `s.tale.has('heart-horn')`), JSON.stringify(await now()));
  await wait(300); await shot(`${tag}6-song-found`);
  check('the next goal', /1 of 4/.test((await now()).goal), (await now()).goal);
  console.log('fps', await fps());
}
if (PART === 'look') {
  await page.evaluate(() => inkfish2.screen().world.doors.filter((d) => d.look === 'petals').forEach((d) => { d.broken = true; }));
  for (const [name, x, y] of [['deep', 1582, -54], ['big', 1640, -45], ['harp', 1612, -20], ['gate', 1534, -22], ['far', 1476, -22], ['border', 1404, -57.6]]) { await go(x, y); await wait(1300); await shot(`${tag}look-${name}`); console.log(name, await fps()); }
}
if (PART === 'end') {
  await go(1658, -40.5); await wait(2500);
  check('the last petals wait', !(await page.evaluate(() => inkfish2.screen().world.doors.filter((d) => d.look === 'petals').at(-1).broken)), JSON.stringify(await now()));
  await shot(`${tag}7-last-petals`);
  await go(1606, -17); check('the last song', await swim(1612, -16, `s.tale.has('heart-hand')`), JSON.stringify(await now()));
  await go(1652, -42);
  check('the last petals open', await swim(1652, -42, `s.world.doors.filter((d) => d.look === 'petals').at(-1).broken`, 12000), JSON.stringify(await now()));
  await wait(1800);
  check('into the last hall', await swim(1674, -35.5, `s.world.you.root.position.x > inkfish2.put(1671, 0)[0]`), JSON.stringify(await now()));
  await wait(1200); await shot(`${tag}8-heart`); console.log('fps', await fps());
  check('touches the heart', await swim(1690, -35, 's.heart.ending', 9000), JSON.stringify(await now()));
  await wait(1000); await shot(`${tag}9-touch`); await wait(2500); await shot(`${tag}9-songs`);
  await page.waitForSelector('.ending', { timeout: 12000 });
  for (const [n, ms] of [['a', 1500], ['b', 3000], ['c', 3500], ['d', 4500], ['e', 3200], ['f', 5000]]) { await wait(ms); await shot(`${tag}end-${n}`); }
  await page.waitForSelector('.ending.over', { timeout: 25000 }); await wait(1200); await shot(`${tag}end-g`);
  await page.click('.ending .credits button'); await wait(1800);
  await shot(`${tag}end-h`);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('inkfish2:sea')));
  check('it is saved', saved.tale.includes('heart-woke') && saved.met.includes('the-heart'), saved.tale.slice(-6).join());
  check('and you swim on', await page.evaluate(() => !inkfish2.screen().paused && !document.querySelector('.ending')), JSON.stringify(await now()));
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
