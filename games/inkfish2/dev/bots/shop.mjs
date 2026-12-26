// The free part and what follows it: locked chapters, the offer, the stats, and closing the game. SIZE=844x390 TOUCH=1 for a phone.
import { open } from './open.mjs';
import { choose, toCrew } from './room.mjs';
const ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : JSON.stringify(more)); if (!yes) process.exitCode = 1; };
const size = process.env.SIZE ?? 'wide';
const { page, shot, close } = await open();
const base = page.url();
const go = async (query, done = 0) => {
  await page.goto('about:blank');
  await page.goto(base, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2);
  await page.evaluate((n) => localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: Object.fromEntries(inkfish2.levels.slice(0, n).map((l) => [l.id, { pearls: [0] }])) })), done);
  await page.goto(`${base}${query}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  await page.waitForTimeout(700);
};
const right = async () => { await page.evaluate(() => { for (let i = 0; i < 9; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); }); await page.waitForTimeout(2500); };
const events = () => page.evaluate(() => inkfish2.events);
const text = (sel) => page.locator(sel).allTextContents();

await go('?free', 9);
ok('without the game there are 10 levels', (await page.evaluate(() => inkfish2.levels.length)) === 10);
await right(); await shot(`shop-map-${size}`);
await page.locator('.door.go').click(); await page.waitForTimeout(400); await shot(`shop-offer-${size}`);
ok('the door to chapter 2 shows the offer with its price', (await text('.offer .main'))[0] === 'Unlock for $4.99');
await page.getByRole('button', { name: 'Not now' }).click(); ok('it closes', (await page.locator('.offer').count()) === 0);
await page.evaluate(() => { inkfish2.play(10); document.querySelector('.intro .main').click(); });
await page.waitForTimeout(300);
await page.evaluate(() => { const s = inkfish2.screen(); s.paused = true; });
await page.evaluate(() => inkfish2.toMap());
let seen = await events();
ok('a visit that is not won counts as quit', seen.some((e) => e.type === 'level_end' && e.result === 'quit' && e.n === 10 && /^size 1\//.test(e.progress)), seen);
ok('each showing of the offer is counted once', seen.filter((e) => e.type === 'offer_view').length === 1, seen);
await toCrew(page); await choose(page, 'Hunger Games'); await page.click('.seat.you'); await page.waitForTimeout(300); await shot(`shop-friends-${size}`);
ok('the other fishes are part of the full game', (await text('.fish span')).join() === 'In the full game,In the full game,In the full game', await text('.fish span'));

await go('?free&noshop', 10); await right(); await shot(`shop-noshop-${size}`);
ok('where nothing may be sold there is no offer and no price', (await page.locator('.door.go').count()) === 0 && !/\$|Unlock/.test(await page.evaluate(() => document.body.innerText)));

await go('', 10);
ok('an owner has 40 levels and starts where they were', (await page.evaluate(() => inkfish2.levels.length)) === 40);
await page.waitForFunction(() => /Drowned Forest/.test(document.querySelector('.maphead')?.textContent ?? ''), null, { timeout: 15000 });
await shot(`shop-owner-${size}`);
ok('no testing button is left', (await page.locator('.test').count()) === 0 && !/testing/.test(await page.evaluate(() => document.body.innerText)));
const small = await page.evaluate(() => [...document.querySelectorAll('.mapside button, .mapcard button')].filter((b) => Math.min(b.offsetWidth, b.offsetHeight) < 44).map((b) => b.textContent)); ok('buttons are big enough', !small.length, small);
const lost = await page.evaluate(async () => { const g = inkfish2.stage.renderer.getContext().getExtension('WEBGL_lose_context'); g.loseContext(); await new Promise((d) => setTimeout(d, 400)); const said = document.querySelector('.loading-note')?.textContent; g.restoreContext(); await new Promise((d) => setTimeout(d, 1500)); return [said, document.querySelector('.loading-note')?.textContent]; });
ok('lost graphics are announced and come back', /coming back/.test(lost[0]) && lost[1] === undefined, lost);
await shot(`shop-back-${size}`);
const left = await page.evaluate(async () => { inkfish2.destroy(); inkfish2.destroy(); await new Promise((d) => setTimeout(d, 300)); return [document.querySelectorAll('.inkfish2, canvas').length, document.getElementById('app').childElementCount]; });
ok('closing the game leaves nothing behind', left[0] === 0 && left[1] === 0, left);
await Promise.race([close(), new Promise((d) => setTimeout(d, 3000))]);
process.exit(process.exitCode ?? 0);
