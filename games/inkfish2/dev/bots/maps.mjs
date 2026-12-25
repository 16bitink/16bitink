// Every map for friends: pictures, the picker, frame rate and the way in for somebody without the full game. Run `pnpm build` first.
// SIZE=390x844 TOUCH=1 for a phone, LOCKED=1 to look only at the picker of a host who has not bought the game.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
let bad = 0;
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) bad++; };
const done = async () => { await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0); };
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
setTimeout(() => { console.log('Out of time'); process.exit(2); }, 100_000).unref();
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const tag = `${width}x${height}`;
const visit = async (query, hash = '') => {
  const page = await (await browser.newContext({ viewport: { width, height }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) })).newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => check('no page error', false, e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && check('no console error', false, m.text().slice(0, 300)));
  await page.goto(base + query + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  await page.evaluate((h) => { if (!h) { inkfish2.toMap(); inkfish2.party.open(); } }, hash);
  return page;
};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `maps-${name}-${tag}.png`) });

const host = await visit('?free');
await host.fill('#party-name', 'Ana');
await host.click('text=Open a room');
await host.waitForSelector('.bigcode');
await shot(host, 'lobby');
await host.click('.mapline');
await host.waitForTimeout(500); // it fades in
await shot(host, 'locked');
check('without the full game only small maps open', (await host.locator('.seamap:not(:disabled)').count()) === 3 && (await host.locator('.seamap:disabled').count()) === 4);
await host.click('text=See the full game');
await host.waitForSelector('.offer');
await shot(host, 'offer');
await host.click('text=Not now');
if (process.env.LOCKED) await done();
// A friend who has it opens them all, while the picker is on the screen.
const friend = await visit('', `#room=${await host.textContent('.bigcode')}`);
await friend.fill('#party-name', 'Ben');
await friend.click('text=Join room');
await friend.waitForSelector('.seats');
await host.waitForFunction(() => !document.querySelector('.seamap:disabled'));
check('a friend with the full game opens every map', (await host.textContent('.mappick .tip')).includes('Ben has'));
await shot(host, 'open');
const names = await host.locator('.seamap b').allTextContents();
await host.click('.mappick >> text=Back');
for (const [i, name] of names.entries()) {
  await host.click('.mapline');
  await host.click(`.seamap:has-text("${name}")`);
  await friend.waitForFunction((n) => document.querySelector('.modename').textContent.includes(n), name);
  if (!i) await shot(friend, 'guest');
  await host.click('.lobby >> text="Start"');
  for (const p of [host, friend]) await p.waitForFunction(() => inkfish2.party.match && !document.querySelector('.lobby'));
  const same = await friend.evaluate(() => inkfish2.party.match.world.level.name);
  await host.waitForTimeout(1600);
  // One at the edge, one in the middle.
  await Promise.all([host, friend].map((p, k) => p.evaluate((m) => { const { you, level } = inkfish2.party.match.world; const h = level.homes[m ? 4 : 0]; you.root.position.set(h[0], h[1], 0); }, k)));
  await host.waitForTimeout(2400);
  const fps = await Promise.all([host, friend].map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))));
  check(name, same === name && fps.every((f) => f > 40), `fps ${fps}`);
  await Promise.all([shot(host, `${i + 1}-side`), shot(friend, `${i + 1}-middle`)]);
  await host.evaluate(() => inkfish2.party.link.keeper.hurry(0.2));
  await host.click('.result >> text=Back to the room');
  await host.waitForSelector('.lobby');
}
await done();
