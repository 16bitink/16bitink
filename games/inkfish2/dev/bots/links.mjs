// A link that is opened after its owner has left, with a real message to the owner's browser. Run `pnpm build` first.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://localhost:${server.httpServer.address().port}/`;
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const view = { viewport: { width, height }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) };
const args = ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'];
let bad = 0;
const ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, yes ? '' : more); if (!yes) bad++; };
setTimeout(() => { console.log('Out of time'); process.exit(2); }, 100_000).unref();
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 600)); process.exit(1); });
// Messages do not work in a private window, so the owner gets a profile, thrown away after.
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'inkfish2-owner-'));
const owner = await chromium.launchPersistentContext(profile, { channel: 'chrome', headless: true, args, permissions: ['notifications'], ...view });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args });
const watch = (page) => { page.setDefaultTimeout(12000); page.on('pageerror', (e) => { bad++; console.log('PAGE ERROR', e.message); }); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|GPU stall|GL Driver/.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 300))); return page; };
const visit = async (ctx, hash = '') => { const page = watch(await ctx.newPage()); await page.goto('http' + (base + hash).slice(4)); await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 }); return page; };
const stranger = async (hash) => visit(await browser.newContext(view), hash);
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `links-${name}-${width}x${height}.png`) });
const note = (page) => page.locator('.note').textContent();

let me = await visit(owner);
await me.evaluate(() => inkfish2.party.open());
await me.fill('#party-name', 'Ana'); await me.click('text=Open a room'); await me.waitForSelector('.bigcode');
const code = await me.textContent('.bigcode');
await shot(me, 'own');
await me.click('text=Tell me when somebody joins');
const on = await me.waitForSelector('text=Messages on', { timeout: 15000 }).then(() => true, () => false);
ok('the owner turns messages on', on, await me.locator('.linkrow').textContent());
await shot(me, 'on');
await me.goto('about:blank');
await me.waitForTimeout(500);

const first = await stranger(`#room=${code}`);
await first.fill('#party-name', 'Ben'); await first.click('text=Join room'); await first.waitForSelector('.seats');
ok('the first visitor opens the room, with the same code', (await first.textContent('.bigcode')) === code);
if (on) ok('and reads that the host is told', /telling the host/.test(await note(first)), await note(first));
ok('and cannot close the owner’s link', (await first.locator('.linkrow').count()) === 0);
await shot(first, 'first');
if (on) {
  const worker = owner.serviceWorkers()[0];
  let got = [];
  for (let i = 0; i < 20 && !got.length; i++) { await first.waitForTimeout(500); got = await worker.evaluate(async () => (await self.registration.getNotifications()).map((n) => [n.title, n.body, n.data.url])); }
  ok('the message arrives in the owner’s browser', got[0]?.[2] === `/#room=${code}`, JSON.stringify(got)); console.log('    ', JSON.stringify(got));
}
await first.click('text=Swim while you wait'); await first.waitForFunction(() => inkfish2.party.match); await first.waitForTimeout(1500);
ok('alone it is a feast', !/♥/.test(await first.locator('.ranks').textContent()));

const second = await stranger(`#room=${code}`);
await second.fill('#party-name', 'Cleo'); await second.click('text=Join room'); await second.waitForFunction(() => inkfish2.party.match, null, { timeout: 25000 });
ok('the next one comes right into the round', true);
me = await visit(owner, `#room=${code}`);
await me.click('text=Join room'); await me.waitForFunction(() => inkfish2.party.match, null, { timeout: 25000 });
ok('the owner joins them', (await me.evaluate(() => inkfish2.party.match.friends.size)) === 2 && (await me.evaluate(() => !inkfish2.party.link.keeper && !!inkfish2.party.link.own)));
await first.evaluate(() => inkfish2.party.link.keeper.hurry(0.5)); await first.waitForSelector('.result'); await first.click('text=Back to the room'); await first.waitForSelector('.lobby');
await me.waitForSelector('.linkrow'); await shot(me, 'owner-guest');
// Taking somebody out needs two taps.
await first.click('[aria-label="Remove Cleo"]'); await first.waitForSelector('text=Remove Cleo?'); await shot(first, 'remove'); await first.click('[aria-label="Really remove Cleo"]');
await second.waitForSelector('.note.bad'); ok('a removed player is told', /took you out/.test(await note(second)), await note(second)); await second.close();
// The one who opened it goes: the others open it again with one tap.
await first.close(); await me.waitForSelector('.note.bad', { timeout: 20000 }); ok('when the host goes, the link goes on', /goes on/.test(await note(me)), await note(me)); await shot(me, 'left');
await me.click('text=Join room'); await me.waitForSelector('.seats'); ok('the owner is the host again', await me.evaluate(() => !!inkfish2.party.link.keeper && !!inkfish2.party.link.own));
if (on) ok('messages are still on', await me.isVisible('text=Messages on'));
// Back later through the menu: the same link.
await me.click('text=Leave'); await me.waitForTimeout(400); await me.evaluate(() => inkfish2.party.open()); await me.click('text=Open a room'); await me.waitForSelector('.bigcode'); ok('opening a room again keeps the posted link', (await me.textContent('.bigcode')) === code);
await me.click('text=Close the link'); await me.click('text=Really close it?'); await me.waitForSelector('text=The link is closed'); await me.click('text=Leave'); await me.waitForTimeout(400);
const late = await stranger(`#room=${code}`); await late.click('text=Join room'); await late.waitForSelector('.note.bad'); ok('a closed link says so and offers a new room', /closed/.test(await note(late)) && (await late.isVisible('text=Open a room')), await note(late)); await shot(late, 'closed');
await Promise.race([Promise.all([browser.close(), owner.close()]), new Promise((d) => setTimeout(d, 4000))]);
fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
console.log(bad ? `${bad} problems` : 'all ok'); process.exit(bad ? 1 : 0);
