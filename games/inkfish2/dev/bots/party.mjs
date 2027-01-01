// A round with friends, each in a browser of their own: PLAYERS=3 SECONDS=40 node dev/bots/party.mjs. Run `pnpm build` first.
// MODE=hunger plays the Hunger Games to the last fish instead.
// Opens a room, joins it by link and by code, plays, lets one leave, lets a late one in, then the host goes.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { choose, dressAs, openRoom, toCrew } from './room.mjs';

const N = Number(process.env.PLAYERS ?? 3);
const SECONDS = Number(process.env.SECONDS ?? 40);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const problems = [];
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) problems.push(name);
};
/** Does not wait for the server: it holds on to connections of pages that are gone. */
async function finish() {
  await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
  console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
  process.exit(problems.length ? 1 : 0);
}
// With many browsers at once Chrome sometimes never starts its page process.
setTimeout(() => { console.log('Out of time: a browser hangs or the machine is busy. Run this again.'); process.exit(2); }, 90_000 + SECONDS * 1000).unref();
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const touch = process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
async function visit(hash = '') {
  const page = await (await browser.newContext({ viewport: { width, height }, ...touch })).newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => problems.push(`page error ${e.message}`) && console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 300)));
  // LAG=150 sends every message that many milliseconds late, give or take a third, and loses one quick message in ten.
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
  // A new player starts in level 1; the button is on the level map.
  if (!hash) await page.evaluate(() => inkfish2.toMap());
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `party-${name}.png`) });
const state = (page) => page.evaluate(() => {
  const m = inkfish2.party.match;
  return m && { points: m.world.points, x: m.world.you.root.position.x, y: m.world.you.root.position.y, friends: [...m.friends.values()].map((f) => ({ name: f.card.name, x: f.fish.root.position.x, y: f.fish.root.position.y, points: f.points })) };
});
/** Eats what it can, from inside the page. */
const eat = (page) => page.evaluate(() => {
  clearInterval(window.eater);
  window.eater = setInterval(() => {
    const m = inkfish2.party.match;
    if (m?.ui.querySelector('.watching') && !document.querySelector('.result')) window.watched = true;
    if (!m || m.covered) return;
    const { world: w } = m;
    window.best = Math.max(window.best ?? 0, w.points);
    const p = w.you.root.position;
    const all = [];
    for (const t of m.small) if (t.fish.root.visible && t.fish.size < w.you.size * 0.9) all.push(t.fish);
    const hunger = !!m.ui.querySelector('.ranks .heart');
    // The same size: get behind it first.
    for (const f of m.friends.values()) {
      if (f.safe || !f.fish.root.visible) continue;
      if (f.fish.size < w.you.size * 0.9) all.push(f.fish);
      else if (hunger && f.fish.size === w.you.size) all.push({ root: { position: f.fish.root.position.clone().setX(f.fish.root.position.x - f.fish.dir * ((f.fish.root.position.x - p.x) * f.fish.dir > 0.5 ? 0 : 4)) } });
    }
    // Deepest overlap with a fish that is not safe, seen by this player.
    const { x, y } = p;
    if (w.air <= 0 && !m.ui.querySelector('.watching')) for (const f of m.friends.values()) if (!f.safe && f.fish.root.visible) { window.checks = (window.checks ?? 0) + 1; if (Math.hypot(f.fish.root.position.x - x, f.fish.root.position.y - y) < (f.fish.size + w.you.size) * 0.35) window.inside = (window.inside ?? 0) + 1; }
    const { solid } = w.place.field;
    const open = (q) => [1, 2, 3, 4, 5, 6, 7].every((i) => solid(p.x + ((q.x - p.x) * i) / 8, p.y + ((q.y - p.y) * i) / 8) > 0.3);
    const seen = all.filter((f) => open(f.root.position));
    if (!seen.length) return m.steerTo(p.x > 0 ? p.x - 3 : p.x + 3, p.y + 2);
    const near = seen.sort((a, b) => a.root.position.distanceTo(p) - b.root.position.distanceTo(p))[0];
    if (near) m.steerTo(near.root.position.x, near.root.position.y);
  }, 60);
});

const host = await visit();
await shot(host, 'map');
await toCrew(host);
await shot(host, 'crew');
const code = await openRoom(host, 'Ana', 'Hunger Games');
check('a room opens', /^[A-Z2-9]{5}$/.test(code), code);
await shot(host, 'room-alone');
check('somebody alone can swim while they wait', await host.isVisible('text=Swim while you wait'));
await host.click('.codechip');
check('the link row is there for its owner', await host.isVisible('text=This link works for 3 days'));
await host.click('.topline >> text=Done');

const friends = [];
for (let i = 1; i < N; i++) {
  const page = await visit(i % 2 ? `#room=${code}` : '');
  if (i % 2 === 0) {
    await page.evaluate(() => inkfish2.party.open());
  }
  if (i === 1) await shot(page, 'invited');
  // OWNED=1: the first two friends have finished chapters 1 and 2 and come as the other two fishes.
  if (process.env.OWNED && i < 3) {
    await page.evaluate(() => localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: Object.fromEntries(inkfish2.levels.slice(0, 20).map((l) => [l.id, { pearls: [] }])) })));
    await page.reload();
    await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
    if (i === 2) {
      await page.evaluate(() => inkfish2.party.open());
    }
  }
  await dressAs(page, `Ben ${i}`);
  const from = Date.now();
  if (i % 2 === 0) {
    await page.click('text=Got a code?');
    await page.fill('.codebox .code', 'ab');
    await page.click('.codebox >> text="Join"');
    check('a short code is explained in the window', /5 letters/.test(await page.textContent('.codebox .note')));
    await shot(page, 'code');
    await page.press('.codebox .code', 'Escape');
    check('Escape closes the window', !(await page.$('.codebox')));
    await page.click('text=Got a code?');
    await page.fill('.codebox .code', code.toLowerCase());
  }
  await page.click(i % 2 ? '.stoprow >> text="Join"' : '.codebox >> text="Join"');
  await page.waitForSelector('.codechip', { timeout: 30000 }).catch(async () => console.log('note:', await page.textContent('.note')));
  check(`friend ${i} joins ${i % 2 ? 'by link' : 'by code'}`, await page.isVisible('.codechip'), `${Date.now() - from} ms`);
  friends.push(page);
  if (process.env.OWNED && i < 3) await dressAs(page, `Ben ${i}`, { fish: i === 1 ? 'Skipper' : 'Icebreaker' });
}
await host.waitForTimeout(1500);
await shot(host, 'room');
await shot(friends[0], 'room-guest');
if (process.env.MODE === 'hunger') {
  await friends[0].waitForFunction(() => document.querySelector('.stoprow .sub').textContent.startsWith('Hunger Games'));
  check('friends see the mode', true);
  // Another colour: everybody sees it, and nobody else can take it.
  await Promise.all([host, friends[0]].map((p) => p.click('.seat.you')));
  await host.click('.paint:not(:disabled)[aria-pressed=false]');
  const picked = await host.getAttribute('.paint[aria-pressed=true]', 'aria-label');
  await friends[0].waitForSelector(`.paint[aria-label="${picked}, taken"]`).then(() => check('the host changes colour', true, picked), () => check('the host changes colour', false, picked));
  await host.waitForTimeout(300);
  await Promise.all([shot(host, 'mode'), shot(friends[0], 'mode-guest')]);
  await Promise.all([host, friends[0]].map((p) => p.click('.topline >> text=Done')));
} else {
  await choose(host, 'Feast');
  await friends[0].waitForFunction(() => document.querySelector('.stoprow .sub').textContent.startsWith('Feast'));
  check('friends see the mode', true);
}
const all = [host, ...friends];
for (const p of all) await p.click('.stoprow >> text="Ready"');
for (const p of all) await p.waitForFunction(() => inkfish2.party.match, null, { timeout: 20000 });
// Everybody side by side, to compare their colours.
await host.waitForTimeout(4300); // past the first safe seconds, when fishes blink
const gather = () => Promise.all(all.map((p, i) => p.evaluate((k) => {
  const { you } = inkfish2.party.match.world;
  you.root.position.set((k % 3) * 3.4 - 4, 4.4 - Math.floor(k / 3) * 1.8, 0);
  you.v.set(0, 0);
}, i)));
await gather();
await host.waitForTimeout(700);
await shot(host, 'together');
check('every device has a name of its own', new Set(await Promise.all(all.map((p) => p.evaluate(() => localStorage.getItem('inkfish2:device') ?? '')))).size === N);
await Promise.all(all.map(eat));
await host.waitForTimeout(3000);
await Promise.all([shot(host, 'start'), shot(friends[0], 'start-guest')]);
await host.waitForTimeout(SECONDS * 500);
await Promise.all([shot(host, 'middle'), shot(friends[0], 'middle-guest')]);
await host.waitForTimeout(SECONDS * 500);
if (process.env.MODE === 'hunger') {
  await host.evaluate(() => inkfish2.party.link.keeper.skip(100));
  await host.waitForTimeout(6000);
  await Promise.all(all.map((p, i) => shot(p, `late-${i}`)));
  await host.evaluate(() => inkfish2.party.link.keeper.skip(60));
  // Nothing drives them together, so the host grows and the others keep landing in front of its mouth.
  await host.evaluate(() => { const { keeper } = inkfish2.party.link; window.feeder = setInterval(() => keeper.give(0, 80), 200); });
  await Promise.all(friends.map((p) => p.evaluate(() => { window.bait = setInterval(() => { const m = inkfish2.party.match; const [big] = [...(m?.friends.values() ?? [])].sort((a, b) => b.points - a.points); if (m && big && m.world.safe <= 0) m.world.you.root.position.set(big.fish.root.position.x + big.fish.dir * 2.2, big.fish.root.position.y, 0); }, 50); })));
  // Somebody is out before the end: that player watches.
  const outs = await Promise.race([...all.map((p, i) => p.waitForFunction(() => document.querySelector('.watching') && !document.querySelector('.result'), null, { timeout: 60000 }).then(() => i, () => -1)), host.waitForSelector('.result', { timeout: 60000 }).then(() => -1, () => -1)]);
  if (outs >= 0) {
    await all[outs].waitForTimeout(500);
    await all[outs].keyboard.press('Space');
    await all[outs].waitForTimeout(700);
    await shot(all[outs], 'watching');
  }
  await Promise.all(all.map((p) => p.evaluate(() => { clearInterval(window.feeder); clearInterval(window.bait); })));
  // It may also have happened earlier in the round.
  const watched = await Promise.all(all.map((p) => p.evaluate(() => window.watched ?? false)));
  check('somebody is out and watches', outs >= 0 || watched.includes(true) || N === 2, JSON.stringify(watched));
  console.log('overlaps', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => `${window.inside ?? 0}/${window.checks ?? 0}`)))), 'frames', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))))));
  await host.evaluate(() => inkfish2.party.link.keeper.hurry(25));
  await host.waitForSelector('.result', { timeout: 40000 });
  await friends[0].waitForSelector('.result');
  await shot(host, 'last');
  const places = await host.$$eval('.places li', (l) => l.map((x) => x.textContent));
  check('there is a winner', places[0].includes('1st'), places.join(', '));
  for (const p of all) await p.click('.result >> text=Ready to play again');
  await friends[0].waitForFunction(() => inkfish2.party.match && !document.querySelector('.result') && !document.querySelector('.watching'), null, { timeout: 15000 });
  check('everybody is back for the next round', true);
  await finish();
}
const seen = await Promise.all(all.map(state));
console.log(JSON.stringify(seen.map((s) => [s.points, Math.round(s.x), Math.round(s.y)])));
const best = await Promise.all(all.map((p) => p.evaluate(() => window.best)));
check('everybody eats', best.every((b) => b > 0), best.join(' '));
const onHost = seen[0].friends[0];
check('the host sees friend 1 where it is', Math.hypot(onHost.x - seen[1].x, onHost.y - seen[1].y) < 6, Math.hypot(onHost.x - seen[1].x, onHost.y - seen[1].y).toFixed(1));
console.log('frames', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))))));

if (process.env.STOP === 'play') {
  await finish();
}

// The host looks at another tab: the sea must go on.
await host.evaluate(() => inkfish2.stage.renderer.setAnimationLoop(null));
const moves = () => friends[0].evaluate(() => inkfish2.party.match.small.map((t) => t.fish.root.position.x).join());
const before = await moves();
await host.waitForTimeout(1500);
check('the sea goes on while the host looks away', before !== (await moves()));
await host.evaluate(() => inkfish2.stage.renderer.setAnimationLoop(inkfish2.frame));

const late = await visit(`#room=${code}`);
if (N < 6) {
  await late.click('.stoprow >> text="Join"');
  await late.waitForFunction(() => inkfish2.party.match, null, { timeout: 30000 });
  check('a late friend comes in during the round', true);
  await late.waitForTimeout(800);
  await shot(late, 'late');
  await late.close();
  // With LAG the goodbye is lost with the page, so the host has to notice by itself: some 6 seconds, and PATIENCE in net/peer.ts.
  const left = Date.now();
  const gone = await host.waitForFunction((n) => inkfish2.party.match.friends.size === n, N - 1, { timeout: process.env.LAG ? 30000 : 5000 }).then(() => true, () => false);
  check('a friend who closes the page is gone', gone, `${Date.now() - left} ms`);
} else {
  await late.click('.stoprow >> text="Join"');
  await late.waitForSelector('.note.bad');
  check('the seventh is turned away', (await late.textContent('.note')).includes('full'));
  await late.close();
}
await friends[0].keyboard.press('Escape');
await friends[0].waitForSelector('text=Keep playing');
await shot(friends[0], 'menu');
await friends[0].click('text=Keep playing');

// To the end of the round, then another one.
await host.evaluate(() => inkfish2.party.link.keeper.hurry(2));
await host.waitForSelector('.result');
await friends[0].waitForSelector('.result');
await shot(host, 'result');
await shot(friends[0], 'result-guest');
for (const p of all) await p.click('.result >> text=Ready to play again');
await friends[0].waitForFunction(() => inkfish2.party.match && !inkfish2.party.match.covered && !document.querySelector('.result'), null, { timeout: 15000 });
check('another round starts', true);
await host.evaluate(() => inkfish2.party.link.keeper.hurry(1));
await host.waitForSelector('.result');
await host.click('text=Choose another map');
await friends[0].waitForSelector('.crewcard');
check('and back to the map for friends', true);
await host.close();
await friends[0].waitForSelector('.note.bad', { timeout: 20000 });
check('guests are told when the host goes', (await friends[0].textContent('.note')).length > 5, await friends[0].textContent('.note'));
await finish();
