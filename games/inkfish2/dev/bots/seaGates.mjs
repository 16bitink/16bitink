// The ancient gates of the open sea: asleep at first, each wakes with its third rune stone, and you travel between those that are awake. `SIZE=844x390 TOUCH=1` for a phone. Run `pnpm build` first.
import { open } from './open.mjs';
const problems = [];
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
const wait = (ms) => page.waitForTimeout(ms);
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
const tag = process.env.TOUCH ? 'phone-' : '';
page.setDefaultTimeout(8000);
const button = page.locator('.use-gate');
await page.evaluate(() => inkfish2.toSea());
await ready();
await page.evaluate(() => { const w = inkfish2.screen().world; w.step = 12; w.points = w.level.points[11]; w.you.size = w.level.sizes[11]; w.pending = 0; });
// Places are of the plan; `dx` is a step to the side in the sea.
const go = async (x, y, dx = 0) => { await page.evaluate(([a, b, d]) => { const s = inkfish2.screen(); s.world.pending = 0; s.world.safe = 99; const [u, v] = inkfish2.put(a, b); s.moveTo(u + d, v); }, [x, y, dx]); await ready(); };
// Keeps its place, whatever the sea does.
const stay = (x, y, ms) => page.evaluate(([px, py, ms]) => new Promise((done) => { const [a, b] = inkfish2.put(px, py); const s = inkfish2.screen(); const end = performance.now() + ms; const tick = () => { if (!s.paused) s.steerTo(a, b); if (performance.now() > end) done(); else requestAnimationFrame(tick); }; tick(); }), [x, y, ms]);
// Swims there like a player, from a little to the side.
const swim = async (x, y) => {
  await go(x, y, -6);
  await page.evaluate(([px, py]) => new Promise((done) => { const [a, b] = inkfish2.put(px, py); const s = inkfish2.screen(); const end = performance.now() + 4000; const tick = () => { document.querySelector('.evolve button')?.click(); s.world.pending = 0; const p = s.world.you.root.position; s.steerTo(a, b); if (Math.hypot(p.x - a, p.y - b) < 1.2 || performance.now() > end) done(); else requestAnimationFrame(tick); }; tick(); }), [x, y]);
};
const said = () => page.evaluate(() => document.querySelector('.play')?.textContent ?? '');
const gates = { reef: [114, 0.5], forest: [582, 1], ice: [934, 1.6], city: [1238, 0.7], heart: [1534, -26] };
const runes = { reef: [[50, -17], [167, -27], [257, -17]], forest: [[355, -27], [469, -11], [610, -7]], ice: [[739, -27], [847, -37], [1030, -21]], city: [[1123, -27], [1261, -23], [1387, -11]], heart: [[1470, -56], [1621, -50], [1590, -18]] };
const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('inkfish2:sea') ?? '{}'));

await go(...gates.reef);
await stay(...gates.reef, 1500);
await shot(`${tag}gate-reef-1-asleep`);
check('it says that it sleeps', /sleeps/.test(await said()));
check('a sleeping gate has no button', !(await button.isVisible()));
for (const [i, k] of ['reef', 'forest'].entries()) {
  for (const [n, r] of runes[k].entries()) {
    await go(r[0], r[1], -5);
    await wait(900);
    await shot(`${tag}rune-${k}-${n + 1}`);
    await swim(...r);
    await wait(250);
  }
  check(`${k}: three stones`, (await saved()).runes?.length === 3 * (i + 1), JSON.stringify((await saved()).runes));
  check(`${k} awakens`, /awakens/.test(await said()));
  if (k === 'reef') {
    await go(...gates.reef);
    await stay(...gates.reef, 1800);
    await shot(`${tag}gate-reef-2-awake-alone`);
    check('one awake gate leads nowhere yet', !(await button.isVisible()) && /Wake another gate/.test(await said()));
  }
}
await go(...gates.forest);
await stay(...gates.forest, 1800);
await shot(`${tag}gate-forest-awake`);
check('the button shows', await button.isVisible());
const box = await button.boundingBox();
check('it is big enough for a thumb', (box?.height ?? 0) >= 48, JSON.stringify(box));
for (const k of ['ice', 'city']) {
  for (const r of runes[k]) { await swim(...r); await wait(150); }
  await go(...gates[k]);
  await stay(...gates[k], 1700);
  await shot(`${tag}gate-${k}-awake`);
}
check('all twelve are kept', (await saved()).runes?.length === 12, JSON.stringify((await saved()).runes));
if (process.env.TOUCH) await button.tap(); else await page.keyboard.press('r');
await wait(400);
await shot(`${tag}gate-where`);
check('three ways to go', (await page.locator('.travel .actions button').count()) === 3);
await page.getByRole('button', { name: 'The Glowing Reef' }).click();
await wait(650);
await page.waitForFunction(() => { const s = inkfish2.screen(); return s.ready && Math.abs(s.world.you.root.position.x - inkfish2.put(114, 0)[0]) < 5; }, null, { timeout: 15000 }).then(() => check('it arrives', true), () => check('it arrives', false));
await stay(...gates.reef, 1200);
check('the dark is gone', await page.evaluate(() => getComputedStyle(document.querySelector('.veil')).opacity < 0.2));
check('you can go on from there', await button.isVisible());
await shot(`${tag}gate-arrived`);
const met = (await saved()).met ?? [];
check('the gates are in the book', ['reef', 'forest', 'ice', 'city'].every((k) => met.includes(`gate_${k}`)), met.join());
// The fifth one, in the Warm Deep, counts too.
for (const r of runes.heart) { await swim(...r); await wait(150); }
await go(...gates.heart);
await stay(...gates.heart, 1700);
await shot(`${tag}gate-heart-awake`);
check('the Warm Deep gate wakes: all fifteen', (await saved()).runes?.length === 15 && await button.isVisible(), JSON.stringify((await saved()).runes));
// Opened again, a gate is still awake.
await page.reload();
await page.waitForFunction(() => globalThis.inkfish2?.toSea);
await page.evaluate(() => inkfish2.toSea());
await ready();
await go(...gates.city);
await stay(...gates.city, 1200);
check('still awake after a reload', await button.isVisible());
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
