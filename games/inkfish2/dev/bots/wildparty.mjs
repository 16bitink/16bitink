// Crabs and flying animals in a round with friends, in two real browsers. Run `pnpm build` first. MAP="Old Forest" picks another map, LAG=150 a bad connection.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MAP = process.env.MAP ?? 'Coral Bowl';
const tag = MAP.replace(/\W+/g, '-').toLowerCase();
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
let bad = 0;
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) bad++; };
const done = async () => { await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))]); process.exit(bad ? 1 : 0); };
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
setTimeout(() => { console.log('Out of time'); process.exit(2); }, 90_000).unref();
const [width, height] = (process.env.SIZE ?? '1100x640').split('x').map(Number);
const visit = async (hash = '') => {
  const page = await (await browser.newContext({ viewport: { width, height }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) })).newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', (e) => check('no page error', false, e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && check('no console error', false, m.text().slice(0, 300)));
  if (process.env.LAG) await page.addInitScript((lag) => {
    const send = RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = function (text) {
      const quick = !this.ordered;
      if (quick && Math.random() < 0.1) return;
      setTimeout(() => this.readyState === 'open' && send.call(this, text), quick ? lag * (0.67 + Math.random() * 0.66) : lag);
    };
  }, Number(process.env.LAG));
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  await page.evaluate((h) => {
    if (!h) { inkfish2.toMap(); inkfish2.party.open(); }
    // Holds you next to something: `at` gives the place. Air is time out of the water.
    window.said = [];
    window.hold = (at, air = 0) => { clearInterval(window.holder); if (at) window.holder = setInterval(() => { const m = inkfish2.party.match; const { world: w } = m; for (const t of document.querySelectorAll('.msg')) if (t.textContent && said.at(-1) !== t.textContent) said.push(t.textContent); const [x, y, face] = at(m); w.you.root.position.set(x, y, 0); w.you.v.set(0, 0); w.air = air; if (face) w.you.dir = face; w.steering = true; }, 8); };
  }, hash);
  return page;
};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `wild-${tag}-${name}.png`) });
const points = (p) => p.evaluate(() => inkfish2.party.match.world.points);
const wait = (p, f, arg, timeout = 12000) => p.waitForFunction(f, arg, { timeout }).then(() => true, () => false);

const host = await visit();
await host.fill('#party-name', 'Ana');
await host.click('text=Open a room');
await host.waitForSelector('.bigcode');
const guest = await visit(`#room=${await host.textContent('.bigcode')}`);
await guest.fill('#party-name', 'Ben');
await guest.click('text=Join room');
await guest.waitForSelector('.seats');
if (MAP !== 'Coral Bowl') { await host.click('.mapline'); await host.click(`.seamap:has-text("${MAP}")`); }
await host.click('.lobby >> text="Start"');
for (const p of [host, guest]) await p.waitForFunction(() => inkfish2.party.match && !document.querySelector('.lobby'));
await host.waitForTimeout(4600); // past the first safe seconds

// Both screens show the same animals at the same places.
const where = (p) => p.evaluate(() => { const { crabs, flyers } = inkfish2.party.match.critters; return [...crabs.map((c) => c.body.root.position.x), ...flyers.map((f) => f.root.position.x)]; });
const [a, b] = await Promise.all([where(host), where(guest)]);
check('both screens have the same crabs and flying animals', a.length === b.length && a.length > 10 && a.every((x, i) => Math.abs(x - b[i]) < 1.2), `${a.length}, farthest apart ${Math.max(...a.map((x, i) => Math.abs(x - b[i]))).toFixed(2)}`);

// The guest looks up at a flying animal, then catches it in the air.
const fly = await guest.evaluate(() => { const { flyers } = inkfish2.party.match.critters; const you = inkfish2.party.match.world.you; return flyers.findIndex((f) => f.size <= you.size); });
await guest.evaluate((i) => hold((m) => { const p = m.critters.flyers[i].root.position; return [p.x + 3, 5.6, -1]; }), fly);
await guest.waitForTimeout(1500);
await shot(guest, 'flyer');
let had = await points(guest);
await guest.evaluate((i) => hold((m) => { const p = m.critters.flyers[i].root.position; return [p.x - 0.7, p.y, 1]; }, 0.3), fly);
check('a caught flying animal pays', await wait(guest, (n) => inkfish2.party.match.world.points >= n + 3, had), `${had} -> ${await points(guest)}`);
check('and is gone on the other screen too', await wait(host, (i) => !inkfish2.party.match.critters.flyers[i].root.visible, fly, 3000));
await guest.evaluate(() => hold(null));

// The host waits by a small crab until it comes out of its shell.
const crab = await host.evaluate(() => inkfish2.party.match.critters.crabs.findIndex((c) => c.body.size <= 0.42));
await host.evaluate((i) => hold((m) => { const p = m.critters.crabs[i].body.root.position; return [p.x + 3.6, p.y + 1, -1]; }), crab);
await host.waitForTimeout(1200);
await shot(host, 'crab');
had = await points(host);
await host.evaluate((i) => hold((m) => { const p = m.critters.crabs[i].body.root.position; return [p.x - 0.8, p.y + 0.1, 1]; }), crab);
check('a small crab is a meal once it comes out', await wait(host, (n) => inkfish2.party.match.world.points >= n + 3, had), `${had} -> ${await points(host)}`);
check('and is gone on the other screen too', await wait(guest, (i) => !inkfish2.party.match.critters.crabs[i].body.root.visible, crab, 3000));

// A big one pinches the guest, who has grown to size 3.
const big = await guest.evaluate(() => { const { crabs } = inkfish2.party.match.critters; return crabs.reduce((best, c, i) => (c.body.size > crabs[best].body.size ? i : best), 0); });
await host.evaluate(() => { hold(null); const { keeper } = inkfish2.party.link; keeper.give(1, 24); });
await guest.waitForFunction(() => inkfish2.party.match.world.step === 3);
await guest.evaluate((i) => { said.length = 0; hold((m) => { const p = m.critters.crabs[i].body.root.position; return [p.x + 1.5, p.y + 1.1, -1]; }); }, big);
await guest.waitForTimeout(450);
await shot(guest, 'claws');
check('a big crab costs a size', await wait(guest, () => inkfish2.party.match.world.step === 2, undefined, 5000));
await guest.waitForTimeout(200);
await shot(guest, 'pinched');
const after = await guest.evaluate(() => ({ said, hearts: document.querySelectorAll('.ranks .you .heart').length }));
check('and says so', after.said.some((s) => /pinched you/.test(s)), JSON.stringify(after.said));
await guest.evaluate(() => hold(null));

// Late in the round, at the edge of the sea.
await host.evaluate(() => { inkfish2.party.link.keeper.skip(170); hold((m) => [m.world.level.world.left + 9, 3, 1]); });
await host.waitForTimeout(6500);
await shot(host, 'edge-late');
const late = await host.evaluate(() => { const m = inkfish2.party.match; return { said: said.filter((s) => /cold|reez/i.test(s) && !/Cold burst/.test(s)), x: m.world.you.root.position.x, edge: m.world.level.world.left, frost: document.querySelectorAll('.frosted').length }; });
check('no cold comes from the sides', !late.said.length && late.frost === 0 && Math.abs(late.x - late.edge - 9) < 1, JSON.stringify(late));
const fps = await Promise.all([host, guest].map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))));
check('it runs smoothly', fps.every((f) => f > 40), `fps ${fps}`);
await done();
