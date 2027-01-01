// One player on two devices: the name, fish and colour chosen on the first are there on the second. Run `pnpm build` first: node dev/bots/identity.mjs
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { toCrew } from './room.mjs';

const server = await preview({ root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/?all&account`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const problems = [];
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) problems.push(name);
};
/** The account both devices are signed in to. */
let account = { version: 1, levels: { 'c1-first-light': { pearls: [] }, 'c1-the-giant': { pearls: [] }, 'c2-the-old-eel': { pearls: [] } } };
async function device() {
  const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
  page.on('pageerror', (e) => check(`no page error: ${e.message}`, false));
  await page.exposeFunction('readAccount', () => account);
  await page.exposeFunction('writeAccount', (d) => void (account = d));
  await enter(page);
  return page;
}
async function enter(page) {
  await page.goto(base);
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 30000 });
  await toCrew(page);
}
const pick = (page, sel) => page.evaluate((s) => document.querySelector(s)?.getAttribute('aria-label') ?? document.querySelector(s)?.textContent, sel);
/** Who the game says you are. */
async function who(page) {
  await page.click('.seat.you');
  const name = await page.inputValue('#party-name');
  const on = await page.evaluate(() => [...document.querySelectorAll('.crewcard [aria-pressed="true"], .crewcard [aria-checked="true"]')].map((b) => b.getAttribute('aria-label') || b.textContent));
  await page.click('.topline >> text=Done');
  return JSON.stringify([name, ...on]);
}
try {
  const first = await device();
  const given = await who(first);
  await enter(first);
  check('a name the game gave stays the same', (await who(first)) === given, given);
  await first.click('.seat.you');
  await first.fill('#party-name', 'Captain');
  await first.press('#party-name', 'Enter');
  await first.locator('.fish').nth(2).click();
  await first.locator('.paint, .swatch').nth(4).click();
  await first.click('.topline >> text=Done');
  const mine = await who(first);
  await first.waitForTimeout(2200);
  const second = await device();
  check('the second device knows you', (await who(second)) === mine, `${mine} ${await who(second)}`);
  await second.screenshot({ path: path.join(SHOTS, 'identity.png') });
  await second.click('.seat.you');
  await second.fill('#party-name', 'Admiral');
  await second.press('#party-name', 'Enter');
  await second.waitForTimeout(2200);
  await enter(first);
  check('and a new name comes back to the first', (await who(first)).includes('Admiral'), await pick(first, '.seat.you'));
} catch (e) {
  check(`it ran to the end: ${String(e).slice(0, 400)}`, false);
}
console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(problems.length ? 1 : 0);
