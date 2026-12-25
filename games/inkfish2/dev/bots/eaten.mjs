// What you see when a friend or a hunter gets you, and how far away it is then: node dev/bots/eaten.mjs. Run `pnpm build` first. LAG=60 delays every message.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
let bad = 0;
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) bad = 1; };
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 500)); process.exit(1); });
setTimeout(() => { console.log('Out of time: run this again.'); process.exit(2); }, 80_000).unref();
async function visit(hash = '') {
  const page = await (await browser.newContext({ viewport: { width: 1000, height: 600 } })).newPage();
  page.on('pageerror', (e) => check('no page error', false, e.message));
  if (process.env.LAG) await page.addInitScript((lag) => {
    const send = RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = function (text) { setTimeout(() => this.readyState === 'open' && send.call(this, text), lag); };
  }, Number(process.env.LAG));
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2);
  if (!hash) await page.evaluate(() => inkfish2.toMap());
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `eaten-${name}.png`) });
const host = await visit();
await host.click('text=Play with friends');
await host.fill('#party-name', 'Ana');
await host.click('text=Open a room');
const code = await (await host.waitForSelector('.bigcode')).textContent();
const guest = await visit(`#room=${code}`);
await guest.fill('#party-name', 'Ben');
await guest.click('text=Join room');
await guest.waitForSelector('.seats');
await host.click('text="Feast"');
await host.click('text="Start"');
for (const p of [host, guest]) await p.waitForFunction(() => inkfish2.party.match);
await guest.waitForTimeout(4600);

// Hunters: sit in front of one, a little above its way, and note where its lips were on this screen when it bit.
await guest.evaluate(() => {
  window.gaps = [];
  const m = inkfish2.party.match;
  window.sit = setInterval(() => {
    const { you } = m.world;
    const h = m.hunters[0].fish;
    const p = you.root.position;
    if (you.caught !== null) {
      if (!window.was) { const to = (f) => Math.hypot(f.root.position.x + f.dir * f.shown * 1.7 - you.from.x, f.root.position.y - you.from.y), h = m.hunters.map((o) => o.fish).filter((f) => f.root.visible).sort((a, b) => to(a) - to(b))[0]; const lips = h.root.position.x + h.dir * h.shown * 1.7; gaps.push([Math.max(0, Math.abs(you.from.x - lips) - you.size * 1.2).toFixed(2), Math.abs(you.from.y - h.root.position.y).toFixed(2)].join()); }
      return void (window.was = true);
    }
    window.was = false;
    if (!you.root.visible || m.world.safe > 0) return;
    m.steerTo(h.root.position.x + h.dir * 6, h.root.position.y);
    if (Math.abs(p.x - h.root.position.x) > 9 || Math.abs(p.y - h.root.position.y) > 3) p.set(h.root.position.x + h.dir * 5, h.root.position.y + 0.8, 0);
    m.world.wish.set(0, 0);
    you.v.set(0, 0);
  }, 8);
});
await guest.waitForFunction(() => gaps.length > 0, null, { timeout: 15000 });
await guest.waitForTimeout(110);
await shot(guest, 'hunter');
await guest.waitForTimeout(500);
await shot(guest, 'hunter-after');
for (let i = 0; i < 24 && (await guest.evaluate(() => gaps.length)) < (process.env.FAST ? 1 : 3); i++) {
  await guest.waitForTimeout(900);
  if (process.env.TALK) console.log(await guest.evaluate(() => { const m = inkfish2.party.match, h = m.hunters[0].fish.root.position, p = m.world.you.root.position; return [h.x, h.y, p.x, p.y, m.world.safe, m.hunters[0].want, m.hunters[0].fish.dir, gaps.length].map((v) => +v.toFixed(2)).join(' '); }));
}
const gaps = await guest.evaluate(() => { clearInterval(sit); return gaps; });
check('a hunter bites when it touches', gaps.every((g) => Number(g.split(',')[0]) < 0.8), `how far lips and body were apart along and across: ${gaps.join(' | ')}`);

// A friend: Ana, much bigger, chases Ben.
await guest.waitForTimeout(5200);
const ids = await guest.evaluate(() => [...inkfish2.party.match.friends.keys()]);
await host.evaluate((id) => inkfish2.party.link.keeper.give(id, 75), ids[0]);
await guest.evaluate(() => { const { you } = inkfish2.party.match.world; you.root.position.set(8, 4.6, 0); inkfish2.party.match.steerTo(40, 4.6); });
await host.evaluate(() => {
  const m = inkfish2.party.match;
  m.world.you.root.position.set(1, 4.6, 0);
  window.chase = setInterval(() => { const p = [...m.friends.values()][0].fish.root.position; m.steerTo(p.x, p.y); }, 16);
});
for (let i = 0; i < 80 && !(await guest.evaluate(() => inkfish2.party.match.world.you.caught !== null)); i++) {
  await guest.waitForTimeout(120);
  if (process.env.TALK && i % 6 === 0) console.log(await host.evaluate(() => { const m = inkfish2.party.match, f = [...m.friends.values()][0], y = m.world.you, q = f.fish.root.position, p = y.root.position; return JSON.stringify([p.x, p.y, y.dir, y.size, y.shut, q.x, q.y, f.fish.dir, f.fish.size, m.world.lips.x, m.world.lips.y, f.safe, m.world.safe, m.world.air].map((v) => (typeof v === 'number' ? +v.toFixed(2) : v))); }));
}
check('a friend catches you', await guest.evaluate(() => inkfish2.party.match.world.you.caught !== null));
await guest.waitForTimeout(120);
await Promise.all([shot(guest, 'friend'), shot(host, 'friend-biter')]);
await guest.waitForTimeout(450);
await shot(guest, 'friend-after');
await guest.waitForTimeout(1300);
check('and then you are back', await guest.evaluate(() => { const { you } = inkfish2.party.match.world; return you.caught === null && you.shown > 0.2; }));
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
process.exit(bad);
