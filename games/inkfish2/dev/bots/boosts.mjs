// Power-ups, the crown, team bites, events and the keyboard, with three friends in one Feast: node dev/bots/boosts.mjs. Run `pnpm build` first.
// SIZE=844x390 TOUCH=1 for a phone.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const problems = [];
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
async function finish(code = problems.length ? 1 : 0) {
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
  console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
  process.exit(code);
}
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
setTimeout(() => { console.log('Out of time: run this again.'); process.exit(2); }, 90_000).unref();
const [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number);
const tagOf = process.env.TOUCH ? 'phone-' : '';
async function visit(hash = '') {
  const page = await (await browser.newContext({ viewport: { width, height }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) })).newPage();
  page.setDefaultTimeout(20000);
  page.on('pageerror', (e) => problems.push(`page error ${e.message}`) && console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 400)));
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2);
  if (!hash) await page.evaluate(() => inkfish2.toMap());
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `boosts-${tagOf}${name}.png`) });
const host = await visit();
// The bot chooses the next power-up: 0.1 is the first of five, 0.9 the last. The room keeps the dice it opened with.
await host.evaluate(() => { const real = Math.random; window.pick = undefined; Math.random = () => window.pick ?? real(); });
await host.click('text=Play with friends');
await host.fill('#party-name', 'Ana');
await host.click('text=Open a room');
const code = await (await host.waitForSelector('.bigcode')).textContent();
const guests = [];
for (const name of ['Ben', 'Cy']) {
  const page = await visit(`#room=${code}`);
  await page.fill('#party-name', name);
  await page.click('text=Join room');
  await page.waitForSelector('.seats');
  guests.push(page);
}
const [ben, cy] = guests;
const all = [host, ben, cy];
await host.click('text="Feast"');
await host.click('text="Start"');
await host.waitForFunction(() => inkfish2.party.match);
await host.evaluate(() => { window.pick = 2.5 / 5; });
for (const p of all) {
  await p.waitForFunction(() => inkfish2.party.match);
  // Everything that was said, and where the bot wants the fish.
  await p.evaluate(() => {
    window.said = [];
    const msg = document.querySelector('.play .msg');
    new MutationObserver(() => said.push(msg.textContent)).observe(msg, { childList: true, characterData: true, subtree: true });
    setInterval(() => {
      if (!window.stand) return;
      const { you } = inkfish2.party.match.world;
      you.root.position.set(stand.x, stand.y, 0);
      you.v.set(stand.dir * 0.6, 0);
      you.dir = stand.dir;
      inkfish2.party.match.steerTo(stand.x + stand.dir, stand.y);
    }, 8);
  });
}
const stand = (page, x, y, dir = 1) => page.evaluate((s) => void (window.stand = s), x === null ? null : { x, y, dir });
const said = (page, words, timeout = 4000) => page.waitForFunction((w) => said.some((s) => s.includes(w)), words, { timeout }).then(() => true, () => false);
const hush = () => Promise.all(all.map((p) => p.evaluate(() => void (said.length = 0))));
const wait = (ms) => host.waitForTimeout(ms);
const give = (id, points) => host.evaluate(([i, n]) => { inkfish2.party.link.keeper.give(i, n); }, [id, points]);
const ids = await Promise.all(all.map((p) => p.evaluate(() => { const m = inkfish2.party.match; return [...m.friends.keys()]; })));
const every = [...new Set(ids.flat())];
const [anaId, benId, cyId] = ids.map((others) => every.find((i) => !others.includes(i)));

/** Waits for the bubble of this number and lets `page` swim into it. */
async function take(page, number, icon, next) {
  const at = await page.waitForFunction(() => { const b = inkfish2.party.match.bubbles[0]; return b && { x: b.x, y: b.y, boost: b.boost }; }, null, { timeout: 15000 });
  const b = await at.jsonValue();
  // The one after this is chosen as soon as it is gone.
  await host.evaluate((k) => { window.pick = k === undefined ? k : (k + 0.5) / 5; }, next);
  if (b.boost !== icon) console.log('note: bubble is', b.boost, 'not', icon);
  await stand(page, b.x - 4, b.y);
  await wait(500);
  if (number === 2) await shot(page, 'bubble');
  await stand(page, b.x, b.y);
  await page.waitForSelector('.play .boost:not([hidden])');
  return b.boost;
}

// The keyboard, while the first bubble is on its way.
if (!process.env.TOUCH) {
  await stand(cy, 0, 4.4);
  await wait(300);
  await stand(cy, null);
  const x = () => cy.evaluate(() => inkfish2.party.match.world.you.root.position.x);
  const from = await x();
  await cy.keyboard.down('ArrowRight');
  await wait(500);
  await cy.keyboard.up('ArrowRight');
  const to = await x();
  await wait(1200);
  const rest = await x();
  await wait(300);
  check('arrow keys swim', to - from > 1, `${(to - from).toFixed(1)}`);
  check('and the fish stops when they are let go', Math.abs((await x()) - rest) < 0.4);
  await cy.keyboard.down('KeyA');
  await wait(500);
  await cy.keyboard.up('KeyA');
  check('A swims back', (await x()) < rest - 1);
}

// Shock skin.
check('Shock skin is taken', (await take(ben, 2, 'shock', 3)) === 'shock');
check('the taker is told', await said(ben, 'Shock skin!'));
await give(anaId, 30);
await stand(ben, 3, 4.4);
await stand(host, -3, 4.4, -1);
await wait(900);
await shot(host, 'crown');
check('the leader wears the crown', await host.isVisible('.crown.yours') && await ben.isVisible('.nametag .crown:not([hidden])'));
check('and everybody hears of it', await said(ben, 'Ana wears the crown'));
await hush();
await stand(host, 0.6, 4.4);
check('it stops a bite', await said(host, 'Ben has Shock skin') && await said(ben, 'Your Shock skin saved you'));
await stand(host, null);
await host.evaluate(() => inkfish2.party.match.steerTo(-9, 4.4));
const still = await host.evaluate(() => inkfish2.party.match.world.you.root.position.x);
await wait(700);
check('the biter cannot move', Math.abs((await host.evaluate(() => inkfish2.party.match.world.you.root.position.x)) - still) < 1);
await stand(host, -3, 4.4);

// Team bite on Ana, who is bigger.
await give(benId, 0);
await give(cyId, 0);
await wait(2600);
await hush();
await stand(host, 2, 4.4);
await stand(ben, 12, 4);
await stand(cy, -5, 4.4);
await wait(400);
const swimAt = async (page) => {
  await stand(page, -1.6, 4.4);
  await wait(250);
  await stand(page, null);
  await page.evaluate(() => { window.chase = setInterval(() => { const m = inkfish2.party.match; const f = [...m.friends.values()].find((o) => o.card.name === 'Ana'); const p = f.fish.root.position; m.steerTo(p.x, p.y); }, 30); });
};
await swimAt(cy);
check('a small fish bites the tail of a big one', await said(cy, "You bit Ana's tail"), JSON.stringify(await cy.evaluate(() => said)));
await shot(cy, 'nip');
await cy.evaluate(() => clearInterval(window.chase));
await stand(cy, -5, 3.4);
await swimAt(ben);
check('two of them take a size off it', await said(ben, 'Team bite on Ana') && await said(cy, 'Team bite on Ana') && await said(host, 'Team bite!'), JSON.stringify(await ben.evaluate(() => said)));
await ben.evaluate(() => clearInterval(window.chase));

// Cold burst.
await stand(ben, 6, 4.4);
await stand(cy, 9, 4.4);
await hush();
const cold = await take(host, 3, 'freeze', 4);
await stand(host, 1, 4.4);
await stand(ben, 5, 4.4);
await wait(500);
await host.evaluate(() => { inkfish2.party.match.world.dash = 0; });
if (process.env.TOUCH) await host.tap('.dash'); else await host.keyboard.press('Space');
check('a dash with Cold burst freezes', cold === 'freeze' && await said(ben, 'Ana froze you'));
await wait(150);
await Promise.all([shot(host, 'frozen'), shot(ben, 'frozen-guest')]);

// Leaf cloak.
await hush();
check('Leaf cloak is taken', (await take(ben, 4, 'cloak')) === 'cloak');
const cloaked = () => host.evaluate((id) => { const f = inkfish2.party.match.friends.get(id); return !f.fish.root.visible && f.tag.style.visibility === 'hidden'; }, benId);
await stand(host, -6, 4.4);
await stand(ben, 6, 4.4);
await wait(500);
check('nobody sees it from far away', await cloaked());
await stand(ben, -2, 4.4);
await wait(500);
check('but from near they do', !(await cloaked()));

// The three events of this round, one after another.
const seen = [];
for (let i = 0; i < 40 && seen.length < 3; i++) {
  const now = await ben.evaluate(() => { const e = document.querySelector('.happening'); return e.hidden ? '' : e.textContent.replace(/ \d+$/, ''); });
  if (now && !seen.includes(now)) {
    seen.push(now);
    await wait(1600);
    await shot(ben, `event-${now.toLowerCase().replace(/ /g, '-')}`);
    if (now === 'Lights out') check('Lights out hides the names', await ben.evaluate(() => [...document.querySelectorAll('.nametag')].every((t) => t.style.visibility === 'hidden')));
  }
  await host.evaluate(() => inkfish2.party.link.keeper.skip(8));
  await wait(350);
}
check('three events come', seen.length === 3, seen.join(', '));
console.log('frames', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))))));
await finish();
