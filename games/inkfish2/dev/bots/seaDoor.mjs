// The way into the open sea: owners go in, others see what the full game holds: node dev/bots/seaDoor.mjs. SIZE and TOUCH for a phone.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = process.env.DIST ?? 'dist';
const server = await preview({ root, logLevel: 'error', build: { outDir }, preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const problems = [];
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) problems.push(name);
};
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 110_000).unref();
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const touch = process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
const DOOR = '.seacard';
/** Somebody who has finished level 1, so the game begins on the map. */
async function visit(query) {
  const page = await (await browser.newContext({ viewport: { width, height }, ...touch })).newPage();
  page.setDefaultTimeout(20000);
  const files = [];
  page.on('request', (r) => files.push(r.url()));
  page.on('pageerror', (e) => { problems.push('page error'); console.log('PAGE ERROR', e.message); });
  await page.addInitScript(() => localStorage.getItem('inkfish2:save') ?? localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: { 'c1-first-light': { pearls: [] } } })));
  await page.goto(base + query, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 30000 });
  await page.waitForSelector('.mapturn');
  return { page, sea: () => files.filter((f) => /seaSession|pieceWorker/.test(f)).length, shot: (name) => page.screenshot({ path: path.join(SHOTS, `door-${width}-${name}.png`) }) };
}
const inSea = (page) => page.evaluate(() => Boolean(window.inkfish2.screen()?.stream));
const boxes = (page) => page.$$eval('.mapturn button, .mapside button, .teaser', (all) => all.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }));

const free = await visit('?free');
await free.page.waitForTimeout(900);
await free.shot('free');
const at = await boxes(free.page);
check('every button is on the screen and big enough', at.every(([l, t, r, b]) => l >= 0 && t >= 0 && r <= width && b <= height && b - t >= 40), JSON.stringify(at));
check('no two buttons lie on each other', at.every((a, i) => at.every((b, k) => k <= i || a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1])));
const chosen = await free.page.$eval('.node.chosen', (n) => { const r = n.getBoundingClientRect(); return { seen: n.style.visibility !== 'hidden', x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), floor: Math.round(document.querySelector('.mapcard').getBoundingClientRect().top) }; });
check('the chosen level is in sight', chosen.seen && chosen.x > 30 && chosen.x < width - 30 && chosen.y + 20 < chosen.floor, JSON.stringify(chosen));
await free.page.click(DOOR);
await free.page.waitForSelector('.offer');
await free.shot('offer');
check('a free player sees the offer with the open sea in it', (await free.page.textContent('.offer .holds')).includes('open sea'));
await free.page.click('.offer button:has-text("Not now")');
await free.page.evaluate(() => window.inkfish2.toSea());
await free.page.waitForTimeout(800);
check('and stays outside', !(await inSea(free.page)) && free.sea() === 0, `${free.sea()} files of the sea`);
await free.page.click('.mapturn button:has-text("Multiplayer")');
await free.page.waitForSelector('.crewmap .mapturn');
await free.page.waitForTimeout(700);
await free.shot('free-crew');
check('the map for friends has no open sea, it is for one player', (await free.page.$(DOOR)) === null);
await free.page.context().close();

const shut = await visit('?free&noshop');
check('no way in where nothing is sold', (await shut.page.$(DOOR)) === null);
await shut.page.context().close();

const owner = await visit('');
check('an owner has not loaded the sea yet', owner.sea() === 0);
await owner.shot('owner');
await owner.page.click(DOOR);
await owner.page.waitForFunction(() => window.inkfish2.screen()?.ready, null, { timeout: 40000 });
await owner.page.waitForTimeout(1500);
await owner.shot('sea');
check('an owner swims in the open sea', await inSea(owner.page));
await owner.page.keyboard.press('Escape');
await owner.page.waitForSelector('.paused');
await owner.shot('pause');
await owner.page.click('.paused button:has-text("Leave the sea")');
await owner.page.waitForSelector('.mapturn');
const events = await owner.page.evaluate(() => window.inkfish2.events.filter((e) => e.level === 'open-sea'));
check('the site hears of the visit', events.length === 2 && events[1].type === 'level_end', JSON.stringify(events));
check('the fish is kept', await owner.page.evaluate(() => Boolean(localStorage.getItem('inkfish2:sea'))));
check('the card knows your fish', (await owner.page.textContent(DOOR)).includes('size 1 of 12'), await owner.page.textContent(DOOR));
await owner.page.waitForTimeout(900);
await owner.shot('back');
await owner.page.click(DOOR);
await owner.page.waitForFunction(() => window.inkfish2.screen()?.ready, null, { timeout: 40000 });
check('and in again', await inSea(owner.page));

await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
process.exit(problems.length ? 1 : 0);
