// Two friends catch darts, flying animals, thornfish, shoals or spongefish, or fight the Warden. Run `pnpm build` first: node dev/bots/quarry.mjs 3 (or 6, 7, 8, 9, 10). DIST=<folder> plays another build. EATEN=1 with 7: one of them swims into an empty flower first.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { choose, joinRoom, openRoom, start } from './room.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, ...(process.env.DIST ? { build: { outDir: process.env.DIST } } : {}), logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const N = Number(process.argv[2] ?? 1);
const NAME = { 3: 'Faster Than You', 6: 'Bait for the Sky', 7: 'The Snap Flowers', 8: 'The Bait Ball', 9: 'Two Ways Out', 10: 'The Warden' }[N];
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
const steer = (page, aim, arg) => page.evaluate(([f, a, d]) => {
  clearInterval(window.swimmer);
  const to = new Function('m', 'a', `return (${d})(m, a) ?? (${f})(m, a)`);
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    const q = m && !m.trapped && to(m, a);
    if (q) m.steerTo(q[0], q[1]);
  }, 40);
}, [aim.toString(), arg, typeof arg === 'number' ? dodge.toString() : '() => undefined']);
const to = (page, x, y) => steer(page, (m, a) => a, [x, y]);
const until = (page, test, arg, ms) => page.waitForFunction(test, arg, { timeout: ms }).then(() => true, () => false);
/** How each of the two swims. `me` is 0 or 1. */
const dodge = (m, me) => {
  const p = m.world.you.root.position;
  // The one it chases swims off in front of it, and the other keeps clear of its mouth.
  const i = m.team.now.hunt?.findIndex((h, n) => h.left > 0 && m.hunters[n]?.fish.root.visible && (h.after === me || m.hunters[n].fish.root.position.distanceTo(p) < 7));
  if (!(i >= 0)) return undefined;
  const g = m.hunters[i].fish.root.position;
  const way = Math.abs(p.x) > 50 ? -Math.sign(p.x) : Math.sign(p.x - g.x) || 1;
  return [p.x + way * 9, p.y + (p.y >= g.y ? 2 : -2)];
};
const PLAY = {
  // One on each side, and then together.
  3: (m, me) => {
    const q = m.team.now.quarry.all.filter((o) => o.mood !== 'caught');
    const p = m.world.you.root.position;
    const o = [...m.friends.values()][0].fish.root.position;
    const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const g = q.sort((a, b) => near(a, p) + near(a, o) - near(b, p) - near(b, o))[0];
    if (!g) return [0, 0];
    const side = me ? 1 : -1;
    const there = near(p, g) < 12 && near(o, g) < 12;
    return there || g.mood === 'torn' ? [g.x, g.y] : (p.x - g.x) * side > 5 ? [g.x + side * 7, g.y] : [g.x + side * 11, Math.min(5, g.y + 8)];
  },
  // One drives small fish up from below, the other waits behind the animal.
  6: (m, me) => {
    const p = m.world.you.root.position;
    // The same one for both, until it is caught.
    const q = m.team.now.quarry.all.find((o) => o.mood !== 'caught');
    if (!q) return [0, -4];
    if (Math.abs(q.vx) > 0.5) window.way = Math.sign(q.vx);
    const way = window.way ?? 1;
    if (me) return q.mood === 'sits' ? ((p.x - q.x) * way > 0 ? [q.x - way * 4, 0] : [q.x, q.y]) : [q.x - way * 7, 1];
    const f = m.small.filter((o) => o.fish.root.visible && Math.abs(o.fish.root.position.x - q.x) < 9).map((o) => o.fish.root.position).sort((a, b) => b.y - a.y)[0];
    return f ? [f.x, Math.min(f.y - 3.6, 1)] : [q.x, -8];
  },
  // Both behind the fish, seen from the nearest flower.
  7: (m, me) => {
    const { all } = m.team.now.quarry;
    const q = all.filter((o) => o.mood !== 'caught').sort((a, b) => Math.abs(a.x - 1) - Math.abs(b.x - 1))[0];
    if (!q) return [0, 2];
    if (q.mood === 'held') return [q.x, q.y + 1];
    const g = [[-38, -9.4], [-14, -9.8], [14, -9.8], [38, -9.4]].sort((a, b) => Math.abs(a[0] - q.x) - Math.abs(b[0] - q.x))[0];
    const d = Math.hypot(q.x - g[0], q.y - g[1]) || 1;
    return [q.x + ((q.x - g[0]) / d) * 3.4, q.y + ((q.y - g[1]) / d) * 3.4 + me * 1.6];
  },
  // Both from below. One stays, the other eats, and then they change places.
  8: (m, me) => {
    const p = m.world.you.root.position;
    const all = m.team.now.quarry.all.filter((o) => o.mood !== 'caught');
    const q = all[0];
    if (!q) return [0, 2];
    const eater = Math.round((1 - q.share) * 6) % 2;
    return q.mood === 'torn' && me === eater ? [q.x, q.y] : [q.x + (me ? 1.5 : -1.5), q.y - 4];
  },
  // One at each sponge.
  9: (m, me) => {
    const holes = [[-49, -9], [-36, -10], [-19, -10], [-7, -9.6], [7, -9.6], [19, -10], [36, -10], [49, -9]];
    const i = m.team.now.quarry.all.findIndex((o) => o.mood !== 'caught');
    if (i < 0) return [0, 2];
    const q = m.team.now.quarry.all[i];
    const [x, y] = holes[i * 2 + me];
    return q.mood === 'torn' ? [q.x, q.y] : [x, y + 1];
  },
  // A crystal between it and you, and then its tail.
  10: (m, me) => {
    const p = m.world.you.root.position;
    const g = m.team.now.giant;
    if (!g) return [p.x, 2];
    if (m.team.now.hunt.at(-1).soft) return [g.x - g.dir * 2.7 * 1.55, g.y];
    if (g.after === null && !me) return [g.x + g.dir * 11, g.y];
    const k = m.world.doors.filter((d) => !d.broken).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    if (!k) return [p.x + (Math.sign(p.x - g.x) || 1) * 6, 3];
    const d = Math.hypot(k.x - g.x, k.y - g.y) || 1;
    return [k.x + ((k.x - g.x) / d) * (5 + me), k.y + ((k.y - g.y) / d) * (5 + me)];
  },
}[N];
const MOOD = { 3: 'torn', 6: 'sits', 7: 'held', 8: 'torn', 9: 'torn' }[N];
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
  await until(ana, () => inkfish2.party.match?.team?.now, null, 20000);
  await ana.waitForTimeout(1500);
  await shot(ana, 'begin');
  if (EATEN) {
    await to(ana, 14, -5);
    await ana.waitForTimeout(6000);
    await shot(ana, 'flower');
    await to(ana, 14, -10);
    check('an empty flower takes a friend', await until(ana, () => inkfish2.party.match.trapped, null, 15000), time());
    await ana.waitForTimeout(300);
    await shot(ana, 'taken');
    check('and they come back', await until(ana, () => !inkfish2.party.match.trapped, null, 12000), time());
  }
  await Promise.all([steer(ana, PLAY, 0), steer(ben, PLAY, 1)]);
  if (N === 10) {
    const soft = () => inkfish2.party.match.team?.now.hunt.at(-1).soft;
    check('it runs into a crystal', await until(ana, soft, null, 60000), time());
    await ana.waitForTimeout(600);
    await Promise.all([shot(ana, 'crash'), shot(ben, 'crash-ben')]);
    for (const part of [0.67, 0.34]) {
      check(`below ${part}`, await until(ana, (k) => inkfish2.party.match.team?.now.hunt.at(-1).left <= k || document.querySelector('.result'), part, 100000), time());
      await ana.waitForTimeout(700);
      await Promise.all([shot(ana, `part-${part}`), shot(ben, `part-${part}-ben`)]);
    }
    check('it gives up', await until(ana, () => inkfish2.party.match.team?.now.hunt.at(-1).left <= 0, null, 100000), time());
    await ana.waitForTimeout(400);
    await shot(ana, 'gone');
  }
  // A picture the moment it happens, on the screen of whoever is nearer.
  const seen = ana.waitForFunction((mood) => inkfish2.party.match.team?.now.quarry?.all.some((q) => q.mood === mood && Math.hypot(q.x - inkfish2.party.match.world.you.root.position.x, q.y - inkfish2.party.match.world.you.root.position.y) < 9), MOOD, { timeout: 90000, polling: 30 }).then(async () => { await Promise.all([shot(ana, MOOD), shot(ben, `${MOOD}-ben`)]); return true; }, () => false);
  if (N === 6) ana.waitForFunction(() => inkfish2.party.match.team?.now.quarry.all.some((q) => q.mood === 'dives'), null, { timeout: 90000, polling: 30 }).then(() => shot(ana, 'dives')).catch(() => undefined);
  // TRACE=1 says every 2 seconds what goes on.
  if (process.env.TRACE) setInterval(() => ana.evaluate(() => { const m = inkfish2.party.match; const at = (f) => { const p = f.root.position; return [Math.round(p.x), Math.round(p.y)]; }; return JSON.stringify({ q: m.team?.now.quarry.all.map((q) => [q.mood, Math.round(q.x), Math.round(q.y)]), me: at(m.world.you), ben: [...m.friends.values()].map((f) => at(f.fish)), high: m.small.filter((o) => o.fish.root.visible).map((o) => at(o.fish)).sort((a, b) => b[1] - a[1]).slice(0, 4) }); }).then((l) => console.log(time(), l)).catch(() => undefined), 2000);
  const count = await ana.evaluate(() => inkfish2.party.match.team.now.quarry?.all.length ?? 0);
  for (let n = 1; n <= count; n++) {
    const ok = await until(ana, (k) => inkfish2.party.match.team?.now.quarry.all.filter((q) => q.mood === 'caught').length >= k || document.querySelector('.result'), n, 100000);
    check(`caught ${n}`, ok, `${time()} ${JSON.stringify(await ana.evaluate(() => inkfish2.party.match.team?.now.foods.map((f) => Math.round(f.food))))}`);
    if (!ok) {
      await Promise.all([shot(ana, 'stuck'), shot(ben, 'stuck-ben')]);
      break;
    }
  }
  if (MOOD) check(`it was seen: ${MOOD}`, await seen);
  check('it ends by itself', await until(ana, () => document.querySelector('.result'), null, 15000), time());
  check('it is won', /made it together/.test(await ana.textContent('.result')));
  await shot(ana, 'end');
} catch (e) {
  check(`it ran to the end: ${String(e).slice(0, 400)}`, false);
}
console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(problems.length ? 1 : 0);
