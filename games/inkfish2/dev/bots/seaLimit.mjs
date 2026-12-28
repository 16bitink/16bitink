// The end of growing in the open sea: the bar turns gold, says why, and the goal says what to do. AT=thump|border|deep|grown|tock. `SIZE=844x390 TOUCH=1` for a phone. Run `npx vite build` first.
import { open } from './open.mjs';
const problems = [];
const check = (what, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', what, more); if (!ok) problems.push(what); };
const at = process.env.AT ?? 'thump';
const { page, shot, close } = await open();
page.on('pageerror', (e) => problems.push(`page error ${e.message}`));
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 60000).unref();
const ALL = ['reefback', 'oldeel', 'hailback', 'warden'];
const [step, points, bosses, place, tag, goal] = {
  thump: [2, 299, [], [120, -6], 'Max for now', /Wake the Reef Giant .* to grow again/],
  border: [7, 4300, ['reefback', 'oldeel'], [704, -3], 'Max for now', /Wake the Hailback/],
  deep: [10, 16500, ALL, [1400, -8], '', /./],
  grown: [11, 19999, ALL, [1480, -12], 'Max', /./],
  tock: [9, 9300, ALL.slice(0, 3), [1190, -7], 'Max for now', /Wake the Warden/],
}[at];
const tale = at === 'tock' ? ['shelly', 'moss', 'pebble', 'tock'].flatMap((k) => [`${k}-met`, `${k}-item`, `${k}-done`]) : [];
await page.evaluate((s) => localStorage.setItem('inkfish2:sea', JSON.stringify({ version: 4, pending: 0, own: {}, home: 0, doors: [], secrets: [], pearls: [], stories: [], been: [], met: [], runes: [], clock: 0, born: 0, ...s })), { points, step, bosses, tale });
await page.evaluate(() => inkfish2.toSea());
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await ready();
await page.evaluate((p) => { inkfish2.screen().world.safe = 99; inkfish2.screen().moveTo(...inkfish2.put(...p)); }, place);
await ready();
await page.waitForTimeout(500);
const look = () => page.evaluate(() => ({ size: document.querySelector('.size span').textContent, tag: document.querySelector('.max').textContent, gold: document.querySelector('.info .maxed') !== null, shut: document.querySelector('.shut').style.left, goal: document.querySelector('.goal').textContent, says: document.querySelector('.msg.on')?.textContent }));
const tagShows = `phone-`.repeat(process.env.TOUCH ? 1 : 0);
if (at !== 'tock' && at !== 'border' && at !== 'deep') {
  check('growing: no tag', (await look()).tag === '', JSON.stringify(await look()));
  // One meal more.
  const grew = await page.waitForFunction((n) => { const w = inkfish2.screen().world; w.pending = 0; const f = w.shoal.filter((q) => q.size < w.you.size * 0.8).sort((a, b) => a.root.position.distanceTo(w.you.root.position) - b.root.position.distanceTo(w.you.root.position))[0]; if (f) inkfish2.screen().steerTo(f.root.position.x, f.root.position.y); return w.step > n; }, step, { timeout: 25000 }).then(() => true, () => false);
  check('grows by eating', grew);
  // Away from the job of this place, which shows while you are at it.
  if (at === 'thump') { await page.evaluate(() => inkfish2.screen().moveTo(...inkfish2.put(200, -4))); await ready(); }
  await page.waitForTimeout(500);
}
await page.evaluate(() => { inkfish2.screen().world.pending = 0; });
await page.waitForTimeout(900);
const now = await look();
check('says why', now.tag === tag, JSON.stringify(now));
check(at === 'deep' ? 'is not gold' : 'is gold', now.gold === (at !== 'deep'));
check('says what to do', goal.test(now.goal));
await shot(`${tagShows}limit-${at}`);
// The limit is the same on both sides of a border.
if (at === 'border' || at === 'deep') for (const x of at === 'deep' ? [1370, 1440] : [660, 750]) {
  await page.evaluate((x) => inkfish2.screen().moveTo(...inkfish2.put(x, -8)), x); await ready(); await page.waitForTimeout(1200);
  const there = await look(); check(`same at ${x}`, there.tag === now.tag && there.shut === now.shut && there.gold === now.gold, JSON.stringify(there));
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
