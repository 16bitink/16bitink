// A room stays open while its players are at their own levels: node dev/bots/aside.mjs. Run `pnpm build` first. SIZE and TOUCH for a phone.
import path from 'node:path';
import { COOP_IDS } from './levelIds.mjs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { choose, joinRoom, openRoom, start, toCrew } from './room.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const problems = [];
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) problems.push(name);
};
async function finish() {
  await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
  console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
  process.exit(problems.length ? 1 : 0);
}
process.on('unhandledRejection', async (e) => { console.log('STOPPED', String(e).slice(0, 700)); await Promise.all(all.map((p, i) => shot(p, `stopped-${i}`).catch(() => undefined))); process.exit(1); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 110_000).unref();
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const touch = process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `aside-${name}.png`) });
const all = [];
async function visit(hash = '', done = 0) {
  const page = await (await browser.newContext({ viewport: { width, height }, ...touch })).newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => problems.push(`page error ${e.message}`) && console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 300)));
  if (process.env.LAG) await page.addInitScript((lag) => {
    const send = RTCDataChannel.prototype.send;
    RTCDataChannel.prototype.send = function (text) {
      const quick = !this.ordered;
      if (quick && Math.random() < 0.1) return;
      setTimeout(() => this.readyState === 'open' && send.call(this, text), quick ? lag * (0.67 + Math.random() * 0.66) : lag);
    };
  }, Number(process.env.LAG));
  if (done) await page.addInitScript((ids) => localStorage.getItem('inkfish2:save') ?? localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: Object.fromEntries(ids.map((id) => [id, { pearls: [] }])) })), COOP_IDS.slice(0, done));
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  return page;
}
const sees = (page, text, ms = 9000) => page.waitForSelector(`.roombar:has-text("${text}")`, { timeout: ms }).then(() => true, () => false);
const single = (page) => page.click('.mapturn >> text="Single player"');
const inRound = (page) => page.waitForFunction(() => inkfish2.party.match !== undefined && document.querySelector('.party'), null, { timeout: 20000 }).then(() => true, () => false);
const level = async (page) => {
  await page.evaluate(() => inkfish2.play(1));
  await page.click('.intro button.main');
};

const ana = await visit('', 1);
all.push(ana);
await ana.evaluate(() => inkfish2.toMap());
const code = await openRoom(ana, 'Ana', 'Hunger Games');
check('the microphone is beside the loudspeaker', await ana.isVisible('.corner .mic'));
await single(ana);
check('the microphone comes along', await ana.isVisible('.keys .speaker') && await ana.isVisible('.keys .mic'));
check('the host waits at the own levels', await sees(ana, 'Waiting for a friend') && (await ana.$('.crewmap')) === null);
await level(ana);
await ana.waitForSelector('.info .roombar');
const ben = await visit(`#room=${code}`, 1);
all.push(ben);
await joinRoom(ben, 'Ben');
check('the host hears in the level that a friend came', await sees(ana, 'Ben is here!'));
await ana.waitForTimeout(700);
await shot(ana, 'level');
check('the friend sees where the host is', await ben.waitForSelector('.seat:has-text("Ana"):has-text("in a level")').then(() => true, () => false));
await shot(ben, 'crew');
check('a guest has the microphone too', await ben.isVisible('.corner .mic'));
await ana.click('.goback');
check('one tap does not end the level', await sees(ana, 'Tap again') && (await ana.$('.info')) !== null);
await ana.click('.goback');
await ana.waitForSelector('.crewcard');
check('the host is back with the friend', (await ana.$$('.seat')).length === 2);

await single(ben);
check('the friend stays in the room', await sees(ben, 'Ana is here') && (await ana.$$('.seat')).length === 2);
await ben.waitForTimeout(900);
await shot(ben, 'map');
await ana.click('.stoprow >> text="Ready"');
check('who is on the own map hears that the friend is ready', await sees(ben, 'Ana is ready. Join them'));
await ben.click('.goback');
await ben.click('.stoprow >> text="Ready"');
check('the round starts when both are ready', await inRound(ben));
await ana.evaluate(() => inkfish2.party.link.keeper.hurry(0.1));
await ana.waitForSelector('.result');
await ana.click('button:has-text("Choose another map")');
await ben.waitForSelector('.crewcard');

await single(ben);
await level(ben);
await ana.waitForSelector('.seat.away');
check('alone the host can only swim', await ana.isVisible('text="Swim while you wait"'));
await ana.click('text="Swim while you wait"');
await inRound(ana);
check('in a level a round only calls', await sees(ben, 'Your friends are playing') && !(await ben.evaluate(() => inkfish2.party.match)));
await shot(ben, 'called');
check('nobody idle swims there', (await ana.evaluate(() => inkfish2.party.match.friends.size)) === 0);
await ben.evaluate(() => inkfish2.toMap());
await ben.waitForTimeout(1500);
check('and still does on the map', await sees(ben, 'Your friends are playing') && (await ben.$('.crewmap')) === null);
await toCrew(ben).catch(() => undefined);
check('the switch leads into the round', await inRound(ben));
check('the friend is there now', await ana.waitForFunction(() => inkfish2.party.match.friends.size === 1).then(() => true, () => false));
await ana.evaluate(() => inkfish2.party.link.keeper.hurry(0.1));
await ana.waitForSelector('.result');
await ana.click('button:has-text("Choose another map")');
await ben.waitForSelector('.crewcard');

await start(ana, [ana, ben]);
await ana.keyboard.press('Escape');
await ana.click('.paused >> text="Leave the round"');
await ana.waitForSelector('text="Join the round"');
await ana.waitForTimeout(700);
await shot(ana, 'left-round');
check('the host leaves the round, not the room', (await ana.$$('.seat')).length === 2 && await ben.evaluate(() => inkfish2.party.match !== undefined));
await ana.click('text="Join the round"');
check('and comes back into it', await inRound(ana));
await ben.keyboard.press('Escape');
await ben.waitForSelector('.paused');
check('a guest cannot end the round', !(await ben.$('.paused button:has-text("Choose another")')));
await ben.keyboard.press('Escape');
await ana.keyboard.press('Escape');
await shot(ana, 'host-menu');
await ana.click('.paused >> text="Choose another map"');
await ana.waitForSelector('.crewcard');
check('the host ends the round for everybody', await ben.waitForSelector('.crewcard').then(() => true, () => false) && await ben.isVisible('text=The host ended the round'));
await shot(ben, 'round-ended');
await start(ana, [ana, ben]);
await ana.keyboard.press('Escape');
await ana.click('.paused >> text="Leave the round"');
await ana.click('.stoprow >> text="Choose another map"');
check('and from the map as well', await ben.waitForSelector('.crewcard').then(() => true, () => false) && await ana.isVisible('.stoprow >> text="Ready"'));
await start(ana, [ana, ben]);
await ana.evaluate(() => inkfish2.party.link.keeper.hurry(0.1));
await ben.waitForSelector('.result');
check('a friend sees no way out of the room at the end', !(await ben.$('.result button:has-text("Leave")')));
await ben.click('text="Back to the map"');
await ben.waitForSelector('.codechip');
await ana.waitForSelector('.result');
await ana.click('.result .ready');
await ben.click('.stoprow >> text="Ready"');
check('the next round takes the friend along', await inRound(ben));
await ana.evaluate(() => inkfish2.party.link.keeper.hurry(0.1));
await ana.click('button:has-text("Choose another map")');
await ben.waitForSelector('.crewcard');

await single(ben);
await level(ben);
await ben.waitForSelector('.info .roombar');
await ana.close();
check('a lost room does not end the level', await sees(ben, 'host left', 25000) && (await ben.$('.info')) !== null);
await finish();
