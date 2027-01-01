// Two friends play a hunt by swimming, without a word between them. Run `pnpm build` first: node dev/bots/hunts.mjs 1 (or 2, 4, 5)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { choose, joinRoom, openRoom, start } from './room.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const N = Number(process.argv[2] ?? 1);
const NAME = { 1: 'The Hungry Reef', 2: 'The Last Ember', 4: 'The Giant’s Tail', 5: 'The Coldest Night' }[N];
const BEASTS = { 1: 4, 2: 4, 4: 1, 5: 3 }[N];
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const touch = process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
const problems = [];
/** Set EATEN: one of them lets itself be eaten first. */
const EATEN = process.env.EATEN;
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more);
  if (!ok) problems.push(name);
};
async function visit(hash = '') {
  const page = await (await browser.newContext({ viewport: { width, height }, ...touch })).newPage();
  page.on('pageerror', (e) => check(`no page error: ${e.message}`, false));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 300)));
  // Somebody new would start in level 1, without a map.
  await page.addInitScript(() => localStorage.getItem('inkfish2:save') ?? localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: { 'c1-first-light': { pearls: [] } } })));
  await page.goto(base + hash);
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 30000 });
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `hunt${N}-${name}.png`) });
/** Swims to wherever `aim` says now, until told otherwise. */
const steer = (page, aim, arg) => page.evaluate(([f, a]) => {
  clearInterval(window.swimmer);
  const to = new Function('m', 'a', `return (${f})(m, a)`);
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    const q = m && !m.trapped && to(m, a);
    if (q) m.steerTo(q[0], q[1]);
  }, 40);
}, [aim.toString(), arg]);
const to = (page, x, y) => steer(page, (m, a) => a, [x, y]);
const until = (page, test, arg, ms) => page.waitForFunction(test, arg, { timeout: ms }).then(() => true, () => false);
/** Whoever is chased swims off in front of it. The other goes for the tail. Both eat on the way, and meet when they are cold. */
const play = (m, me) => {
  const now = m.team.now;
  const p = m.world.you.root.position;
  const other = [...m.friends.values()][0];
  const q = other.fish.root.position;
  const { left, right } = m.level?.world ?? { left: -60, right: 60 };
  const all = m.hunters.map((h, i) => ({ f: h.fish, size: h.fish.size, h: now.hunt[i] }));
  if (now.giant) all.push({ f: m.team.giant[0]?.fish, size: 2.7, h: now.hunt.at(-1) });
  const beasts = all.filter((b) => b.f && b.h.left > 0 && b.f.root.visible).sort((a, b) => a.size - b.size);
  const mine = beasts.find((b) => b.h.after === me);
  if (mine) {
    const g = mine.f.root.position;
    const way = Math.sign(p.x - g.x) || 1;
    return p.x + way * 8 > right - 6 || p.x + way * 8 < left + 6 ? [p.x - way * 10, g.y > -6 ? g.y - 9 : 4] : [p.x + way * 8, p.y < -10 ? p.y + 3 : p.y];
  }
  if (other.trap > 0) return [m.startAt?.[0] ?? p.x, 3];
  if (m.world.chill > 0.7 || (m.world.chill > 0.1 && p.y > -3)) return [p.x, 1];
  const b = beasts[0];
  // A bigger fish bites harder, so it eats first.
  const food = now.foods.find((o) => o.id === me)?.food ?? 0;
  const meal = m.small.map((o) => o.fish ?? o).filter((o) => o.root?.visible && o.size < m.world.you.size * 0.9 && o.root.position.distanceTo(p) < 12).sort((a, c) => a.root.position.distanceTo(p) - c.root.position.distanceTo(p))[0];
  if (food < 42 && meal && !beasts.some((o) => o.h.after !== null)) return [meal.root.position.x, meal.root.position.y];
  if (!b) return [0, -6];
  const g = b.f.root.position;
  const dir = b.f.dir < 0 ? -1 : 1;
  if (!b.h.soft) return [g.x - dir * (b.size * 3 + 3), g.y + 3];
  const before = (p.x - g.x) * dir > -b.size * 0.5 && Math.abs(p.y - g.y) < b.size * 1.6;
  return before ? [p.x - dir * 6, g.y + (p.y > g.y ? 1 : -1) * b.size * 2.4] : [g.x - dir * b.size * 1.55, g.y];
};
try {
  const ana = await visit();
  const code = await openRoom(ana, 'Ana', 'Hunt');
  const ben = await visit(`#room=${code}`);
  await joinRoom(ben, 'Ben');
  await ana.waitForSelector('.seat:has-text("Ben")');
  await choose(ana, undefined, NAME);
  await ana.waitForTimeout(1200);
  await shot(ana, 'room');
  check('the hunt is chosen', (await ana.textContent('.crewcard .stoprow')).includes(NAME));
  await start(ana, [ana, ben]);
  const began = Date.now();
  const time = () => `[${Math.round((Date.now() - began) / 1000)} s]`;
  if (EATEN) {
    await steer(ana, (m) => { const b = m.hunters[0].fish.root.position; return [b.x, b.y]; });
    check('somebody is eaten', await until(ana, () => inkfish2.party.match.trapped, null, 40000), time());
    await ana.waitForTimeout(350);
    await shot(ana, 'eaten');
    await ana.waitForTimeout(2600);
    await Promise.all([shot(ana, 'watching'), shot(ben, 'watching-ben')]);
    await steer(ana, () => [0, 3]);
    check('and comes back', await until(ana, () => !inkfish2.party.match.trapped, null, 12000), time());
    await ana.waitForTimeout(500);
    await shot(ana, 'back');
  }
  await Promise.all([steer(ana, play, 0), steer(ben, play, 1)]);
  const look = () => ana.evaluate(() => {
    const m = inkfish2.party.match;
    const { hunt, foods } = m.team.now;
    return { left: hunt.map((h) => Math.round(h.left * 100)), foods: foods.map((f) => Math.round(f.food)), bars: [...document.querySelectorAll('.health')].filter((e) => !e.hidden).length, out: m.trapped, signs: [...document.querySelectorAll('.sign')].filter((e) => !e.hidden).map((e) => e.textContent) };
  });
  check('it is hurt', await until(ana, () => inkfish2.party.match.team?.now.hunt.some((h) => h.left < 1), null, 60000), time());
  await Promise.all([shot(ana, 'hurt'), shot(ben, 'hurt-ben')]);
  const bar = () => [...document.querySelectorAll('.health')].some((e) => !e.hidden);
  check('its health can be seen', await Promise.race([ana, ben].map((p) => p.waitForFunction(bar, null, { timeout: 60000, polling: 30 }))).then(() => true, () => false), JSON.stringify(await look()));
  await Promise.all([shot(ana, 'bar'), shot(ben, 'bar-ben')]);
  for (let n = 1; n <= BEASTS; n++) {
    const ok = await until(ana, (k) => inkfish2.party.match.team?.now.hunt.filter((h) => h.left <= 0).length >= k || document.querySelector('.result'), n, 150000);
    console.log(ok ? 'ok  ' : 'FAIL', `driven off ${n}`, time(), JSON.stringify(await look()));
    if (n === 1) await Promise.all([shot(ana, 'gone'), shot(ben, 'gone-ben')]);
    if (!ok) {
      problems.push(`predator ${n}`);
      await Promise.all([shot(ana, 'stuck'), shot(ben, 'stuck-ben')]);
      break;
    }
    if (await ana.evaluate(() => !!document.querySelector('.result'))) break;
  }
  check('it ends by itself', await until(ana, () => document.querySelector('.result'), null, 15000), time());
  await ana.waitForTimeout(600);
  await shot(ana, 'end');
  const again = () => Promise.all([ana, ben].map((p) => p.textContent('.result .ready')));
  check('both have a Ready button for what comes next', new Set(await again()).size === 1, (await again()).join(' | '));
  await ben.click('.result .ready');
  check('the other sees who is ready', await until(ana, () => /Ben is ready/.test(document.querySelector('.result').textContent), null, 3000));
  await shot(ana, 'ready');
  check('it is won', /made it together/.test(await ana.textContent('.result')), (await ana.textContent('.result')).slice(0, 90));
} catch (e) {
  check(`it ran to the end: ${String(e).slice(0, 400)}`, false);
}
console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(problems.length ? 1 : 0);
