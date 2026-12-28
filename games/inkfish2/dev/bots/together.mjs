// Two friends play the levels for a team from start to end, each in a browser of their own, and swim all the way: node dev/bots/together.mjs. Run `pnpm build` first.
// LEVEL=2 plays only that one, and several run side by side. LAG=150 makes a slow connection, SIZE and TOUCH a phone.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { COOP_IDS as IDS } from './levelIds.mjs';
import { choose, codeOf, dressAs, toCrew } from './room.mjs';

const ONLY = Number(process.env.LEVEL ?? 0);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const problems = [];
let playing = false;
const STOP = new Error('gave up');
const began = Date.now();
const check = (name, ok, more = '') => {
  console.log(ok ? 'ok  ' : 'FAIL', name, more, `[${Math.round((Date.now() - began) / 1000)} s]`);
  if (!ok) problems.push(name);
  // Nothing after a broken step is worth waiting for.
  if (!ok && ONLY && playing) setTimeout(async () => {
    console.log(JSON.stringify(await Promise.all(all.map(team))));
    await Promise.all(all.map((p, i) => shot(p, `${ONLY}-stopped-${i}`)));
    await finish();
  });
  if (!ok && ONLY && playing) throw STOP;
};
async function finish() {
  await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
  console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
  process.exit(problems.length ? 1 : 0);
}
process.on('unhandledRejection', async (e) => {
  if (e === STOP) return; console.log('STOPPED', String(e).slice(0, 700)); await Promise.all(all.map((p, i) => shot(p, `stopped-${i}`).catch(() => undefined))); process.exit(1); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, Number(process.env.SECONDS ?? 330) * 1000).unref();
const [width, height] = (process.env.SIZE ?? '960x600').split('x').map(Number);
const touch = process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {};
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `together-${name}.png`) });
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
  if (done) await page.addInitScript((ids) => localStorage.getItem('inkfish2:save') ?? localStorage.setItem('inkfish2:save', JSON.stringify({ version: 1, levels: Object.fromEntries(ids.map((id) => [id, { pearls: [] }])) })), IDS.slice(0, done));
  // Every sound that starts is known by its length.
  await page.addInitScript(() => {
    window.heard = [];
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { window.heard.push(this.buffer.duration); return start.apply(this, a); };
  });
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  // Finds its way through the water round rock and shut doors, and swims it with the same steering a player has.
  await page.evaluate(() => {
    const STEP = 0.5;
    window.pathTo = (tx, ty, girth, start) => {
      const { world: w } = inkfish2.party.match;
      const p = start ?? w.you.root.position;
      const free = (x, y) => y < w.level.surface - 0.9 && w.place.field.solid(x, y) > girth && w.doors.every((d) => d.broken || (d.ram && w.own.ram > 0) || Math.hypot(x - d.x, y - d.y) > d.r + girth);
      const from = new Map([['0,0', null]]);
      const queue = [[0, 0]];
      for (let n = 0; n < queue.length && n < 60000; n++) {
        const [i, j] = queue[n];
        const [x, y] = [p.x + i * STEP, p.y + j * STEP];
        if (Math.hypot(x - tx, y - ty) < 0.8) {
          const way = [];
          for (let k = `${i},${j}`; k; k = from.get(k)) way.unshift(k.split(',').map(Number).map((v, a) => (a ? p.y : p.x) + v * STEP));
          return way;
        }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const key = `${i + a},${j + b}`;
          if (from.has(key) || !free(p.x + (i + a) * STEP, p.y + (j + b) * STEP)) continue;
          from.set(key, `${i},${j}`);
          queue.push([i + a, j + b]);
        }
      }
      return undefined;
    };
    window.swimTo = (tx, ty, seconds = 45) => new Promise((done) => {
      clearInterval(window.swimmer);
      const until = performance.now() + seconds * 1000;
      let way;
      let again = 0;
      window.swimmer = setInterval(() => {
        const m = inkfish2.party.match;
        if (!m || performance.now() > until) return console.error('swim ran out', JSON.stringify([m?.world.you.root.position, tx, ty, way?.length, way?.slice(0, 4), m?.trapped])), clearInterval(window.swimmer), done(false);
        if (m.trapped) return void (way = undefined);
        const p = m.world.you.root.position;
        if (Math.hypot(p.x - tx, p.y - ty) < 1.1) {
          m.steerTo(tx, ty);
          return done(true);
        }
        if (!way || performance.now() > again) {
          const own = 0.7 * m.world.you.size;
          way = window.pathTo(tx, ty, own + 0.15) ?? window.pathTo(tx, ty, own * 0.8) ?? way;
          again = performance.now() + 700;
        }
        if (!way) return;
        const near = way.reduce((best, q, i) => (Math.hypot(q[0] - p.x, q[1] - p.y) < Math.hypot(way[best][0] - p.x, way[best][1] - p.y) ? i : best), 0);
        const [x, y] = way[Math.min(way.length - 1, near + 3)];
        // A little further on, so it swims at full speed.
        const l = Math.hypot(x - p.x, y - p.y) || 1;
        m.steerTo(p.x + ((x - p.x) / l) * 5, p.y + ((y - p.y) / l) * 5);
      }, 40);
    });
  });
  return page;
}
const team = (page) => page.evaluate(() => { const m = inkfish2.party.match; const { x, y } = m.world.you.root.position; return { x: +x.toFixed(1), y: +y.toFixed(1), step: m.world.step, trapped: m.trapped, ...m.team.now }; });
const until = (page, test, ms = 25000) => page.waitForFunction(test, null, { timeout: ms }).then(() => true, () => false);
/** It keeps to the spot after it has got there, until it is sent on. */
const go = (page, [x, y], seconds = 45) => page.evaluate(([a, b, t]) => swimTo(a, b, t), [x, y, seconds]);
const both = (a, b) => Promise.all([a, b]);
const full = (page) => page.evaluate(() => inkfish2.party.link.keeper.give(0, 200));

const skipped = ONLY ? ONLY - 1 : 0;
const ana = await visit('', skipped);
all.push(ana);
await ana.evaluate(() => inkfish2.toMap());
await ana.waitForTimeout(700);
await shot(ana, 'map-alone');
check('levels alone show what waits with a friend', await ana.isVisible('.teaser'), await ana.textContent('.teaser'));
await toCrew(ana);
await ana.waitForTimeout(1500);
await shot(ana, 'map');
check('no window covers the sea', (await ana.$$('.panel')).length === 0);
const page = IDS.slice(Math.floor(skipped / 10) * 10, Math.floor(skipped / 10) * 10 + 10).length;
check('the map for friends has its own levels', (await ana.$$('.node.pair')).length === page);
check('only what you reached is open', (await ana.$$('.node.shut')).length === page - 1 - (skipped % 10), await ana.textContent('.about'));
await ana.click('.seat.you');
await ana.waitForTimeout(700);
await shot(ana, 'you');
const wonFishes = await ana.$$eval('.fish:not(:disabled)', (l) => l.length);
check('a fish is won from the boss of each chapter', wonFishes === 1 + [10, 20, 30].filter((n) => n <= skipped).length, wonFishes);
check('there is no role to pick', !(await ana.$('.role')));
await ana.click('.topline >> text=Done');
await dressAs(ana, 'Ana');
await choose(ana, 'Hunger Games');
await ana.waitForTimeout(900);
await shot(ana, 'hunger');
await choose(ana, 'Together');
if (ONLY) await ana.waitForTimeout(600);
await ana.click('.stoprow >> text="Invite friends"');
const code = await codeOf(ana);
await ana.waitForTimeout(500);
check('nobody starts alone', !(await ana.isVisible('.stoprow >> text="Start"')));
await shot(ana, 'room-alone');
const ben = await visit(`#room=${code}`);
all.push(ben);
await ben.waitForSelector('.crewcard');
await ben.waitForTimeout(900);
await shot(ben, 'invited');
await dressAs(ben, 'Ben', { paint: '.paint:not(:disabled)[aria-pressed=false]' });
await ben.click('.stoprow >> text="Join"');
await ana.waitForSelector('.seat:has-text("Ben")');
await ana.waitForTimeout(1800);
await both(shot(ana, 'room'), shot(ben, 'room-guest'));
await ana.click('.codechip');
await ana.waitForTimeout(400);
await shot(ana, 'room-side');
await ana.click('.topline >> text=Done');

const now = (page) => page.evaluate(() => inkfish2.party.match.team.now);
const seen = (page, what, arg, ms = 25000) => page.waitForFunction(what, arg, { timeout: ms }).then(() => true, () => false);
const opens = (i, ms) => seen(ana, (k) => inkfish2.party.match.team.now.gates[k] === 1, i, ms);
const has = (page, skill, ms = 5000) => seen(page, (k) => inkfish2.party.match.team.now.skills.some((s) => s.skill === k[0] && (s.by ?? s.id) === k[1]), [skill, all.indexOf(page)], ms);
/** `who` leads the hunters out of their den to `out`, past `mouth`, and `thief` waits beside it and then goes in. */
async function rob(who, thief, { mouth, out, wait, key, load, box }) {
  for (let turn = 1; turn <= 3; turn++) {
    // First the friend is in its place; then the bait shows itself and is off as soon as they stir.
    await go(thief, wait);
    await go(who, mouth);
    await who.waitForTimeout(300);
    if (process.env.TRACE) thief.evaluate(() => { clearInterval(window.trace); let i = 0; window.trace = setInterval(() => { const m = inkfish2.party.match; const at = (p) => p.x.toFixed(0) + ',' + p.y.toFixed(0); if (m && i++ < 26) console.error('trace', at(m.world.you.root.position), m.trapped, 'guards', m.hunters.map((h) => at(h.fish.root.position) + (h.fish.root.visible ? '' : '?')).join(' '), 'friend', [...m.friends.values()].map((f) => at(f.fish.root.position)).join(' ')); }, 700); });
    const lead = go(who, out, 12).then(() => tease(who, box, 40));
    await who.waitForTimeout(5200);
    await go(thief, key, 12);
    await lead;
    if (await seen(ana, (k) => inkfish2.party.match.team.now.loads[k].by !== null, load, 1500)) return true;
    console.log('     the den, try', turn + 1, JSON.stringify(await Promise.all([team(who), team(thief)]).then((l) => l.map((t) => [t.x, t.y, t.trapped, t.step]))));
    await seen(thief, () => !inkfish2.party.match.trapped, null, 26000);
    await seen(who, () => !inkfish2.party.match.trapped, null, 26000);
  }
  return false;
}
/** Somebody looks at the wall and says what it shows, the other touches the shells. */
async function sing(reader, singer, door, shells) {
  for (let turn = 1; turn <= 3; turn++) {
    if (!await seen(reader, (k) => inkfish2.party.match.team.now.puzzles[k].order.length > 0, door, 6000)) return false;
    const { order } = (await now(reader)).puzzles[door];
    for (const i of order) await go(singer, shells[i]);
    if (await opens(door, 5000)) return true;
    console.log('     the shells, try', turn + 1);
  }
  return false;
}
/** The sweet one keeps the hunters busy inside this part of the water: always off to where they are not. */
const tease = (page, box, seconds) => page.evaluate(([[l, b, r, t], s]) => {
  clearInterval(window.swimmer);
  const until = performance.now() + s * 1000;
  let to;
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || performance.now() > until) return clearInterval(window.swimmer);
    if (m.trapped) return;
    const p = m.world.you.root.position;
    const foes = m.hunters.map((h) => h.fish.root).filter((o) => o.visible).map((o) => o.position);
    const near = Math.min(99, ...foes.map((h) => Math.hypot(h.x - p.x, h.y - p.y)));
    if (!to || Math.hypot(to[0] - p.x, to[1] - p.y) < 1.5 || near < 5) {
      const spots = [];
      for (let x = l; x <= r; x += 4) for (let y = b; y <= t; y += 3) if (m.world.place.field.solid(x, y) > 1.2) spots.push([x, y]);
      // How close it comes to a hunter on the way there.
      const risk = ([x, y]) => Math.min(...foes.map((h) => { const [dx, dy] = [x - p.x, y - p.y]; const k = Math.max(0.15, Math.min(1, ((h.x - p.x) * dx + (h.y - p.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x + dx * k - h.x, p.y + dy * k - h.y); }), 14) + Math.hypot(x - p.x, y - p.y) * 0.08;
      to = spots.reduce((best, q) => (risk(q) > risk(best) ? q : best));
    }
    if (near > 9) return void m.steerTo(p.x, p.y);
    const way = window.pathTo(to[0], to[1], 0.7 * m.world.you.size + 0.15);
    const q = way?.[Math.min(way.length - 1, 5)] ?? to;
    m.steerTo(q[0] + (q[0] - p.x), q[1] + (q[1] - p.y));
  }, 60);
}, [box, seconds]);
/** Both keep behind the little ones and drive them home. */
async function herd(door, first, count, home, drivers = [ana, ben]) {
  const drive = (page, k) => page.evaluate(([d, from, n, [hx, hy], me]) => new Promise((done) => {
    clearInterval(window.swimmer);
    const until = performance.now() + 110_000;
    window.swimmer = setInterval(() => {
      const m = inkfish2.party.match;
      if (!m || m.team.now.gates[d] > 0 || performance.now() > until) return clearInterval(window.swimmer), done();
      const lost = m.team.now.fry.slice(from, from + n).filter((f) => !f.home).sort((a, b) => Math.hypot(b.x - hx, b.y - hy) - Math.hypot(a.x - hx, a.y - hy));
      if (!lost.length || m.trapped) return;
      const mid = { x: lost.reduce((s, o) => s + o.x, 0) / lost.length, y: lost.reduce((s, o) => s + o.y, 0) / lost.length };
      const f = me || Math.hypot(lost[0].x - mid.x, lost[0].y - mid.y) > 3 ? lost[me % lost.length] : mid;
      const p = m.world.you.root.position;
      const l = Math.hypot(f.x - hx, f.y - hy) || 1;
      let [x, y] = [f.x + ((f.x - hx) / l) * 4.2, Math.min(5.3, f.y + ((f.y - hy) / l) * 4.2)];
      // Not through them, but round them.
      if (Math.hypot(p.x - hx, p.y - hy) < l && Math.hypot(p.x - f.x, p.y - f.y) < 7) y = p.y > f.y ? Math.min(5.3, f.y + 6.5) : f.y - 6.5;
      const way = window.pathTo(x, y, 0.45);
      const to = way?.[Math.min(way.length - 1, 4)] ?? [x, y];
      m.steerTo(to[0], to[1]);
    }, 60);
  }), [door, first, count, home, k]);
  await Promise.all(drivers.map((p, k) => drive(p, k)));
  return opens(door, 4000);
}
/** The sweet one keeps a crystal between itself and the giant until one breaks: whichever is the best to hide behind. */
const crash = (page, stars, ms = 45000) => page.evaluate(([all, t]) => new Promise((done) => {
  clearInterval(window.swimmer);
  const until = performance.now() + t;
  const count = () => inkfish2.party.match?.team.now.broken.filter(Boolean).length;
  const from = count();
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || count() > from || performance.now() > until) return clearInterval(window.swimmer), done(count() > from);
    if (m.trapped) return;
    const g = m.team.now.giant;
    const p = m.world.you.root.position;
    // The place behind each crystal, seen from the giant, and how much sooner you are there than it is.
    const spots = all.filter(([, , i]) => !m.team.now.broken[i]).map(([x, y]) => {
      const side = g.x < x ? 1 : -1;
      const at = [x + side * 5.6, y];
      return { at, lead: Math.hypot(g.x - at[0], g.y - at[1]) - Math.hypot(p.x - at[0], p.y - at[1]) * 0.8 - Math.abs(g.x - x) * 0.3 };
    }).sort((a, b) => b.lead - a.lead);
    const gap = Math.hypot(g.x - p.x, g.y - p.y);
    const open = spots[0];
    // Its mouth is close and nothing between: off, up and past it.
    const past = (open.at[0] - g.x) * (p.x - g.x) < 0 && Math.abs(p.x - g.x) < 14;
    // The place is behind it: round it, above or below, whichever is wider.
    const to = past ? [g.x + Math.sign(open.at[0] - g.x) * 5, g.y > -5 ? -15 : 4.6] : gap < 8 && Math.hypot(open.at[0] - p.x, open.at[1] - p.y) > 3 ? [p.x + (Math.sign(p.x - g.x) || 1) * 10, 3.5] : gap > 24 ? [g.x + Math.sign(p.x - g.x) * 16, 0] : open.at;
    const way = window.pathTo(to[0], to[1], 0.7 * m.world.you.size + 0.15);
    const q = way?.[Math.min(way.length - 1, 4)] ?? to;
    const l = Math.hypot(q[0] - p.x, q[1] - p.y);
    m.steerTo(l > 1 ? p.x + ((q[0] - p.x) / l) * 5 : q[0], l > 1 ? p.y + ((q[1] - p.y) / l) * 5 : q[1]);
  }, 60);
}), [stars, ms]);

/** Swims into the bubbles of a spring and leans to the other side of the root. `high`: leaps there without one, with a dash. */
const over = (page, x, root, high = false, tries = 5) => page.evaluate(([sx, rx, leaps, most]) => new Promise((done) => {
  clearInterval(window.swimmer);
  const side = Math.sign(rx - sx);
  let [n, flew] = [0, false];
  const until = performance.now() + 9000 * most;
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || performance.now() > until) return clearInterval(window.swimmer), done(0);
    if (m.trapped) return;
    const w = m.world;
    const p = w.you.root.position;
    if (w.air > 0) { flew = true; return void m.steerTo(p.x + side * 8, p.y); }
    if ((p.x - rx) * side > 0) return clearInterval(window.swimmer), m.steerTo(p.x + side * 2, 0), done(n + 1);
    if (flew) { flew = false; if (++n >= most) return clearInterval(window.swimmer), done(0); }
    if (Math.abs(p.x - sx) > (leaps ? 1.4 : 0.8)) {
      const way = window.pathTo(sx, 1.5, 0.7 * w.you.size + 0.1);
      const q = way?.[Math.min(way.length - 1, 4)] ?? [sx, 1.5];
      const l = Math.hypot(q[0] - p.x, q[1] - p.y) || 1;
      return void m.steerTo(p.x + ((q[0] - p.x) / l) * Math.min(5, l * 2), p.y + ((q[1] - p.y) / l) * Math.min(5, l * 2));
    }
    m.steerTo(p.x + (leaps ? side * 2 : 0), p.y + 6);
    if (leaps && p.y > 4.2) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
  }, 25);
}), [x, root, high, tries]);
/** Leaps out of the water at a bud until it is awake, and says how many leaps it took. */
const hop = (page, at, door, count, tries = 6) => page.evaluate(([[x], d, n, most]) => new Promise((done) => {
  clearInterval(window.swimmer);
  let [leaps, flew] = [0, false];
  // Once it rises it keeps rising: on the very edge of "beneath it" it would turn up and down for ever.
  let rises = false;
  const until = performance.now() + 60_000;
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || performance.now() > until) return console.error('no leap', JSON.stringify([m?.world.you.root.position, m?.world.air])), clearInterval(window.swimmer), done(0);
    if (m.trapped) return;
    const p = m.world.you.root.position;
    if (m.team.now.puzzles[d].at >= n) return clearInterval(window.swimmer), m.steerTo(p.x, 0), done(Math.max(1, leaps));
    if (m.world.air > 0) { if (!flew) leaps++; flew = true; return void m.steerTo(x, p.y); }
    if (flew && leaps >= most) return clearInterval(window.swimmer), done(0);
    if (flew && p.y > 0) return void m.steerTo(x, p.y - 5);
    flew = false;
    rises = Math.abs(p.x - x) < (rises ? 2.5 : 0.5);
    if (!rises) {
      const q = window.pathTo(x, 0, 0.7 * m.world.you.size + 0.1)?.[4] ?? [x, 0];
      return void m.steerTo(p.x + (q[0] - p.x) * 3, p.y + (q[1] - p.y) * 3);
    }
    m.steerTo(p.x, p.y + 6);
  }, 25);
}), [at, door, count, tries]);
/** Both keep beside the great seed and swim ahead of it to its nest. `door` -1: it stops a spring. -2: it is for the boss, wherever that is. */
async function bear(door, i, nest) {
  await both(...all.map((page, k) => page.evaluate(([d, s, to, one]) => new Promise((done) => {
    clearInterval(window.swimmer);
    const until = performance.now() + 60_000;
    let way;
    let again = 0;
    window.swimmer = setInterval(() => {
      const m = inkfish2.party.match;
      const at = m?.team.now.seeds[s];
      const boss = m?.team.now.boss;
      const there = () => (d >= 0 ? m.team.now.puzzles[d].at >= 1 : d === -1 ? Math.hypot(at.x - to[0], at.y - to[1]) < 0.05 : boss.mood !== 'cracked');
      if (!m || there() || performance.now() > until) return clearInterval(window.swimmer), done();
      if (m.trapped) return;
      if (d === -2) to = [m.team.now.giant.x, m.team.now.giant.y - 3.4];
      const p = m.world.you.root.position;
      const mine = [at.x + (one ? 1.7 : -1.7), at.y];
      if (at.hands < 2) {
        const go = window.pathTo(...mine, 0.5) ?? [mine];
        const q = go[Math.min(go.length - 1, 4)];
        return void m.steerTo(q[0], q[1]);
      }
      if (performance.now() > again) { way = window.pathTo(...to, 1.15, at) ?? window.pathTo(...to, 1, at) ?? way; again = performance.now() + 500; }
      const q = way?.[Math.min(way.length - 1, 5)] ?? to;
      const l = Math.hypot(q[0] - at.x, q[1] - at.y) || 1;
      const [ux, uy] = [(q[0] - at.x) / l, (q[1] - at.y) / l];
      const aim = [at.x + ux * 2 - uy * (one ? 1 : -1), at.y + uy * 2 + ux * (one ? 1 : -1)];
      m.steerTo(p.x + (aim[0] - p.x) * 2, p.y + (aim[1] - p.y) * 2);
    }, 40);
  }), [door, i, nest, k])));
  if (door === -2) return (await now(ana)).boss.mood === 'free';
  if (door < 0) return seen(ana, ([k, x, y]) => { const o = inkfish2.party.match.team.now.seeds[k]; return Math.hypot(o.x - x, o.y - y) < 0.05; }, [i, ...nest], 2000);
  return opens(door, 6000);
}
/** The lantern leads glowflies along the way to `to`, and waits for those that fall behind. */
const guide = (page, first, count, to, seconds = 60) => page.evaluate(([from, n, [tx, ty], t]) => new Promise((done) => {
  clearInterval(window.swimmer);
  const until = performance.now() + t * 1000;
  let [way, again] = [undefined, 0];
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || performance.now() > until) return clearInterval(window.swimmer), done(false);
    if (m.trapped) return;
    const p = m.world.you.root.position;
    const lost = m.team.now.fry.slice(from, from + n).filter((o) => !o.home);
    if (!lost.length || Math.hypot(p.x - tx, p.y - ty) < 1.2) return clearInterval(window.swimmer), m.steerTo(tx, ty), done(true);
    const last = lost.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) > Math.hypot(a.x - p.x, a.y - p.y) ? b : a));
    const gap = Math.hypot(last.x - p.x, last.y - p.y);
    // Back to whoever it lost, else on, but never far ahead.
    if (gap > 4.5 && gap < 7) return void m.steerTo(p.x, p.y);
    if (!way || performance.now() > again) { way = gap >= 7 ? window.pathTo(last.x, last.y, 0.7) : window.pathTo(tx, ty, 1) ?? window.pathTo(tx, ty, 0.7); again = performance.now() + 400; }
    const q = way?.[Math.min(way.length - 1, 4)] ?? [p.x, p.y];
    m.steerTo(p.x + (q[0] - p.x) * 2, p.y + (q[1] - p.y) * 2);
  }, 40);
}), [first, count, to, seconds]);
/** The lantern swims ahead of the Duskmane, up and down its water, until its mood or its round changes. */
const parade = (page, seconds = 60) => page.evaluate((t) => new Promise((done) => {
  clearInterval(window.swimmer);
  const until = performance.now() + t * 1000;
  const was = inkfish2.party.match.team.now.boss;
  let side = 1;
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    const { boss, giant: g } = m?.team.now ?? {};
    if (!m || boss.mood !== was.mood || boss.round !== was.round || performance.now() > until) return clearInterval(window.swimmer), done(m && (boss.mood !== was.mood || boss.round !== was.round));
    if (m.trapped) return;
    const p = m.world.you.root.position;
    if (g.x > 26) side = -1;
    if (g.x < -12) side = 1;
    // Round it, with room to its mouth, when it has to turn.
    const wrong = (p.x - g.x) * side < 5;
    const to = wrong && Math.abs(p.x - g.x) < 12 ? [g.x + side * 7, g.y > -7 ? g.y - 8 : Math.min(4.4, g.y + 8)] : [Math.max(-25, Math.min(39, g.x + side * 9.5)), -8];
    const way = window.pathTo(to[0], to[1], 0.8);
    const q = way?.[Math.min(way.length - 1, 5)] ?? to;
    m.steerTo(p.x + (q[0] - p.x) * 2, p.y + (q[1] - p.y) * 2);
  }, 40);
}), seconds);
/** Keeps behind the Duskmane and touches its back. */
const touchBack = (page, seconds = 60) => page.evaluate((t) => {
  clearInterval(window.swimmer);
  const until = performance.now() + t * 1000;
  window.swimmer = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || m.team.now.boss.round > 0 || performance.now() > until) return clearInterval(window.swimmer);
    if (m.trapped) return;
    const g = m.team.now.giant;
    const p = m.world.you.root.position;
    const behind = (g.x - p.x) * g.dir > 2;
    const to = behind ? [g.x - g.dir * 4.4, g.y + 1.4] : [g.x - g.dir * 7, g.y > -5 ? g.y - 7 : Math.min(4.4, g.y + 7)];
    const way = window.pathTo(to[0], to[1], 0.8);
    const q = way?.[Math.min(way.length - 1, 5)] ?? to;
    m.steerTo(p.x + (q[0] - p.x) * 2, p.y + (q[1] - p.y) * 2);
  }, 40);
}, seconds);
/** Leaps at every root from many places, with nothing but its own strength, and counts how often it gets over. */
const plainLeaps = (page, roots, sides = [-1, 1]) => page.evaluate(async ([all, from]) => {
  const { world: w } = inkfish2.party.match;
  const crossed = [];
  for (const x of all) for (const side of from) for (const d of [2.6, 4, 5.4, 7]) {
    const at = x + side * d;
    if (w.place.field.solid(at, 3) < 1) continue;
    w.you.root.position.set(at, 0, 0);
    w.you.v.set(0, 0); w.air = 0; w.dash = 0;
    const end = performance.now() + 2600;
    let flew = false;
    while (performance.now() < end) {
      const p = w.you.root.position;
      if (flew && w.air <= 0) break;
      flew ||= w.air > 0;
      inkfish2.party.match.steerTo(p.x - side * (w.air > 0 ? 8 : 1.6), w.air > 0 ? p.y : p.y + 6);
      if (p.y > 4) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      await new Promise((r) => setTimeout(r, 16));
    }
    if ((w.you.root.position.x - x) * side < 0) crossed.push([x, side, d, w.springs.length]);
  }
  return crossed;
}, [roots, sides]);

const PLAYS = {
  async 11() {
    check('the springs sleep', !(await now(ana)).blows.some(Boolean));
    await go(ben, [-37, 0]);
    await ben.waitForTimeout(400);
    await shot(ben, '11-asleep');
    await go(ana, [-67, -6]);
    check('a plate wakes the spring', await seen(ben, () => inkfish2.party.match.team.now.blows[0], null, 3000));
    await ben.waitForTimeout(900);
    await both(shot(ana, '11-plate'), shot(ben, '11-awake'));
    await ben.keyboard.press('Escape');
    await ben.waitForTimeout(300);
    check('the menu says which level this is', (await ben.textContent('.paused .sub')) === 'Level 11 · The Breathing Roots');
    await shot(ben, '11-menu');
    await ben.click('text=Keep playing');
    const ride = over(ben, -32.8, -28);
    await ben.waitForFunction(() => inkfish2.party.match.world.air > 0.4, null, { timeout: 9000 }).then(() => shot(ben, '11-ride')).catch(() => undefined);
    let took = await ride;
    check('one rides over the first root', took > 0, took);
    await go(ana, [-55, -27]);
    took = await over(ben, 9.2, 14);
    check('and over the second, with the friend down below', took > 0, took);
    await go(ben, [27, 0]);
    took = [await over(ana, -32.8, -28), await over(ana, 9.2, 14)];
    check('and lets the friend follow over both', took.every(Boolean), took.join());
    await full(ana);
    if (process.env.ROOTS) {
      await go(ben, [33, -9]);
      await ben.waitForTimeout(1500);
      const crossed = await plainLeaps(ana, [-28, 14, 44]);
      check('nobody gets over without a spring', !crossed.length, JSON.stringify(crossed));
      await ana.evaluate(() => inkfish2.party.match.world.you.root.position.set(24, 0, 0));
    }
    await go(ana, [20, -31]);
    took = await over(ben, 39.2, 44);
    check('one gets into the closed pool', took > 0, took);
    await go(ben, [56, -4]);
    await shot(ben, '11-pool');
    took = await over(ben, 48.8, 44);
    check('and out again with the pearl', took > 0 && await seen(ana, () => inkfish2.party.match.team.now.loads[0].by === 1, null, 3000), took);
    await go(ben, [51.6, -24.8]);
    check('the pearl opens the door', await opens(0));
    await both(go(ana, [97.4, -3], 60), go(ben, [94.4, -5], 60));
  },
  async 12() {
    await full(ana);
    await go(ana, [-58, -31.6]);
    await ana.waitForTimeout(700);
    check('one alone does not lift it', (await now(ana)).seeds[0].hands === 1 && Math.abs((await now(ana)).seeds[0].x + 56) < 1.2, JSON.stringify((await now(ana)).seeds[0]));
    await shot(ana, '12-heavy');
    await go(ben, [-54.4, -31.6]);
    const first = bear(0, 0, [-44, -11.4]);
    await ana.waitForTimeout(3500);
    await both(shot(ana, '12-carry'), shot(ben, '12-carry-friend'));
    check('two take the first seed to its nest', await first);
    await shot(ana, '12-nest');
    // Friends are solid, so the other one keeps out of the way.
    await go(ben, [-50, 1]);
    await go(ana, [-8, 0]);
    check('one of them breaks stone', await has(ana, 'ram'));
    await go(ana, [-4.4, -24]);
    check('the way down is open', (await now(ben)).broken[0]);
    await both(go(ana, [8, 4]), go(ben, [12, 4]));
    await shot(ben, '12-floats');
    const second = bear(1, 1, [12, -35.4]);
    await ana.waitForTimeout(5000);
    await shot(ana, '12-down');
    check('two take the second seed down', await second);
    await both(go(ana, [75.4, -3], 60), go(ben, [72.4, -5], 60));
  },
  async 13() {
    await go(ana, [-60, 2]);
    check('one of them leaps high', await has(ana, 'leap'));
    check('the way in sleeps, the way back does not', (await now(ana)).blows.join() === 'false,true,false,true');
    let took = await over(ana, -33.5, -28, true, 8);
    check('the leaper gets over the root', took > 0, took);
    await go(ana, [13, 2]);
    await shot(ana, '13-plate');
    took = await over(ben, -32.8, -28);
    check('and lets the friend follow', took > 0, took);
    await go(ben, [-10, 2]);
    check('the friend finds Stone breaker', await has(ben, 'ram'));
    took = await over(ana, 31.4, 36, true, 8);
    check('the leaper gets into the closed pool', took > 0, took);
    await full(ana);
    if (process.env.ROOTS) {
      await go(ana, [44, -5]);
      const crossed = await plainLeaps(ben, [-28, 36], [-1]);
      check('nobody else gets over without a spring', !crossed.length, JSON.stringify(crossed));
      await ben.evaluate(() => inkfish2.party.match.world.you.root.position.set(24, 0, 0));
    }
    await go(ana, [54, -3]);
    took = await over(ben, 31.2, 36);
    check('and lets the breaker in', took > 0, took);
    await go(ben, [54, -24]);
    await shot(ben, '13-pearl');
    check('who has the pearl', await seen(ana, () => inkfish2.party.match.team.now.loads[0].by === 1, null, 3000));
    took = await Promise.all([over(ben, 40.8, 36), over(ana, 40.8, 36)]);
    check('both get out again', took.every(Boolean), took.join());
    await go(ana, [0, 3]);
    if (process.env.TRACE) ben.evaluate(() => { let i = 0; window.trace = setInterval(() => { const m = inkfish2.party.match; if (!m || i++ > 30) return clearInterval(window.trace); const w = m.world; const p = w.you.root.position; console.error('trace', p.x.toFixed(2), p.y.toFixed(2), 'v', w.you.v.x.toFixed(1), w.you.v.y.toFixed(1), 'wish', w.wish.x.toFixed(1), w.wish.y.toFixed(1), 'room', w.place.field.solid(p.x, p.y).toFixed(2), 'tilt', w.you.inner.rotation.z.toFixed(2), 'dir', w.you.dir, m.trapped); }, 700); });
    await go(ben, [35.2, -34.2]);
    check('the pearl opens the door', await opens(0));
    await both(go(ana, [93.4, -3], 60), go(ben, [90.4, -5], 60));
  },
  async 14() {
    const awake = (door, n) => seen(ana, ([d, k]) => inkfish2.party.match.team.now.puzzles[d].at >= k, [door, n], 6000);
    await go(ana, [-68, 3]);
    check('one has the light', await has(ana, 'lantern'));
    await go(ana, [-60, 5]);
    await go(ben, [-54, -11.6]);
    await ben.waitForTimeout(500);
    await shot(ben, '14-asleep');
    check('a bud sleeps without it', (await now(ana)).puzzles[0].at === 0);
    await go(ben, [-48, -8]);
    await go(ana, [-54, -11.6]);
    await ana.waitForTimeout(900);
    await shot(ana, '14-open');
    check('whoever has the light does not wake it', (await now(ana)).puzzles[0].at === 0);
    await go(ana, [-58, -9]);
    await go(ben, [-54, -11.6]);
    check('a friend does', await awake(0, 1));
    await shot(ben, '14-awake');
    await both(go(ben, [-62, -29.4]), ana.waitForTimeout(2500).then(() => go(ana, [-66, -28])));
    check('in the cave too', await awake(0, 2));
    await both(go(ana, [-60, -5]), go(ben, [-56, -3.4]));
    check('three open the door', await awake(0, 3) && await opens(0));
    await full(ana);
    await go(ana, [-19, 4.4]);
    let took = await hop(ben, [-14, 10], 1, 1);
    check('one above the water', took > 0, took);
    await both(shot(ana, '14-air'), shot(ben, '14-air-friend'));
    await go(ana, [4, 4.4]);
    took = await hop(ben, [9, 10.2], 1, 2);
    check('and the other', took > 0, took);
    await both(go(ben, [-3, -29.4]), ana.waitForTimeout(2500).then(() => go(ana, [-7.5, -28])));
    check('three open the second door', await awake(1, 3) && await opens(1));
    await go(ana, [49, 4.4]);
    took = await hop(ben, [54, 10.2], 2, 1);
    check('one more above the water', took > 0, took);
    await go(ana, [65.8, -21.8]);
    await ana.waitForTimeout(500);
    await shot(ana, '14-gap');
    check('the light holds the door', await opens(3));
    await go(ben, [60.4, -27.4]);
    await shot(ben, '14-room');
    check('and shines through the gap', await awake(2, 2) && await opens(2));
    await both(go(ana, [107.4, -3], 60), go(ben, [104.4, -5], 60));
  },
  async 15() {
    const bubbles = () => ana.evaluate(() => inkfish2.party.match.bubbles.length ?? [...inkfish2.party.match.bubbles].length);
    const holds = (door) => seen(ana, (d) => inkfish2.party.match.team.now.loads[d].by === 1 || inkfish2.party.match.team.now.keys[d], door, 4000);
    await go(ana, [-70, 4]);
    check('one smells sweet', await has(ana, 'lure'));
    await go(ana, [-70.5, -28.2]);
    await ana.waitForTimeout(700);
    await both(go(ben, [-53, -27.5]), ben.waitForFunction(() => inkfish2.party.match.world.you.root.position.x > -68 && inkfish2.party.match.world.you.root.position.y < -24, null, { timeout: 40000 }).then(() => both(shot(ana, '15-lure'), shot(ben, '15-pass'))));
    check('the friend gets the pearl past the eel', await holds(0) && await bubbles() === 0);
    await go(ben, [-75, -25]);
    await go(ben, [-41, -6]);
    check('the pearl opens the door', await opens(0));
    await full(ana);
    // Side by side: one in the tunnel above, one with the eels.
    await both(go(ana, [-10, -23.6], 60), go(ben, [-19, -31], 60));
    for (const x of [-10, -1, 8, 13]) {
      await go(ana, [Math.min(x + 3, 11), -23.6]);
      await go(ben, [Math.min(x + 4.5, 15.4), -32.5]);
      if (x === -1) await both(shot(ana, '15-above'), shot(ben, '15-below'));
    }
    check('and past three with a friend above', await holds(1) && await bubbles() === 0);
    for (const x of [8, -1, -10]) {
      await go(ana, [Math.max(x - 2, -9.4), -23.6]);
      await go(ben, [x - 4.5, -32.5]);
    }
    await go(ben, [25, -6], 60);
    check('the second pearl opens its door', await opens(1));
    await both(go(ana, [59, -18], 60), go(ben, [45, -14], 60));
    for (const y of [-20, -26.5, -33]) {
      await go(ana, [58.4, y - 1]);
      await go(ben, [45, y - 4]);
    }
    await go(ben, [45, -39]);
    await shot(ben, '15-shaft');
    check('and down a shaft', await holds(2) && await bubbles() === 0);
    for (const y of [-33, -26.5, -20]) {
      await go(ana, [58.4, y]);
      await go(ben, [45, y + 4]);
    }
    await go(ben, [77, -6], 60);
    check('the third pearl opens the last door', await opens(2));
    await both(go(ana, [105.4, -3], 60), go(ben, [102.4, -5], 60));
  },
  async 16() {
    const { shells } = { shells: [[[-82, -5], [-64.6, -28.4], [-41, -8.6], [-44, 3.4]], [[60, 3.4], [98, 1.6], [42.4, -27.6], [85.4, -25.6]]] };
    await go(ana, [-70, 4]);
    check('one of them leaps high', await has(ana, 'leap'));
    await go(ben, [-62, 2]);
    await ben.waitForTimeout(700);
    await shot(ben, '16-half');
    let took = await over(ana, -33.5, -28, true, 8);
    check('the leaper gets to the other half', took > 0, took);
    await go(ana, [-14, 1]);
    await ana.waitForTimeout(700);
    await shot(ana, '16-other-half');
    check('the shells open the door', await sing(ana, ben, 0, shells[0]));
    took = await over(ana, -23.2, -28);
    check('and the leaper gets back', took > 0, took);
    await full(ana);
    await both(go(ana, [48, -4], 60), go(ben, [36, -5], 60));
    await shot(ana, '16-pool');
    took = await over(ana, 66.6, 72, true, 8);
    check('over the second root', took > 0, took);
    await go(ana, [90, 2]);
    await ana.waitForTimeout(500);
    const { order } = (await now(ana)).puzzles[1];
    check('both halves are read', order.length === 4);
    for (const i of order) await go(i % 2 ? ana : ben, shells[1][i]);
    check('each touches those on their side', await opens(1, 5000));
    took = await over(ana, 76.8, 72);
    check('and back once more', took > 0, took);
    await both(go(ana, [139.4, -3], 60), go(ben, [136.4, -5], 60));
  },
  async 17() {
    await full(ana);
    await go(ana, [-80, 3]);
    check('one breaks stone', await has(ana, 'ram'));
    await go(ben, [-79, -4]);
    await ben.evaluate(() => { clearInterval(window.swimmer); window.swimmer = setInterval(() => { const m = inkfish2.party.match; m.steerTo(-73, m.world.you.root.position.y - 6); }, 40); });
    await ben.waitForTimeout(3500);
    await shot(ben, '17-blown');
    check('nobody gets down against the stream', (await team(ben)).y > -14, (await team(ben)).y);
    await go(ana, [-98.4, -21]);
    await go(ana, [-89.4, -30.6]);
    await go(ben, [-85.8, -30.6]);
    const first = bear(-1, 0, [-73, -32]);
    await ana.waitForFunction(() => { const p = inkfish2.party.match.world.you.root.position; return p.x > -76 && p.y < -18; }, null, { timeout: 40000 }).then(() => both(shot(ana, '17-sink'), shot(ben, '17-sink-friend')), () => undefined);
    check('two with the seed sink into the first shaft', await first);
    check('and the spring is still', !(await now(ana)).blows[0]);
    await both(go(ana, [-79, -9], 12), go(ben, [-67, -9], 12));
    check('one is at the second seed', await go(ben, [-55.6, -25.4], 20));
    check('and the other', await go(ana, [-59.6, -25.4], 20));
    await shot(ana, '17-second');
    check('the next seed goes into the second shaft', await bear(-1, 1, [-34, -32]));
    check('which wakes the spring at the root', (await now(ana)).blows.join() === 'false,false,true,true');
    // Friends are solid: out of the shaft first, or they meet in it.
    await go(ana, [-26, 0]);
    check('one gets the pearl', await go(ben, [-45, -26], 20));
    await shot(ben, '17-pearl');
    const took = [await over(ben, -18.8, -14), await over(ana, -18.8, -14)];
    check('both ride over the root', took.every(Boolean), took.join());
    await go(ben, [25, -6]);
    check('the pearl opens the door', await opens(0));
    await both(go(ana, [63.4, -3], 60), go(ben, [60.4, -5], 60));
  },
  async 18() {
    await go(ana, [-64, -3]);
    check('one has the light', await has(ana, 'lantern'));
    await go(ana, [-52, -27.2]);
    await ana.waitForTimeout(500);
    const first = guide(ana, 0, 3, [-41, -11.8]);
    await ana.waitForTimeout(2500);
    await shot(ana, '18-led');
    await first;
    check('the glowflies come home behind it', await opens(0));
    await full(ana);
    await go(ben, [-46, 3]);
    check('the other smells sweet', await has(ben, 'lure'));
    await go(ana, [-45, 4]);
    await go(ben, [1, -7]);
    await ben.waitForTimeout(700);
    go(ben, [-52, -5], 14).then(() => tease(ben, [-80, -10, -48, 4], 120));
    await ana.waitForTimeout(8500);
    await go(ana, [-12, 2]);
    await go(ana, [14, 3]);
    await go(ana, [33, -9]);
    const second = guide(ana, 3, 4, [-8, -12.6]);
    await ana.waitForTimeout(4000);
    await shot(ana, '18-past');
    await second;
    check('and the others, where the hunters were', await opens(1));
    await ben.evaluate(() => clearInterval(window.swimmer));
    await go(ana, [64, -3], 60);
    await go(ben, [74, -2], 60);
    await both(go(ben, [78, -23.6], 60), go(ana, [69, -30], 60));
    for (const x of [78, 87, 96, 101]) {
      await go(ben, [Math.min(x + 3, 99), -23.6]);
      await go(ana, [Math.min(x + 4.5, 103), -32.4]);
    }
    await ana.waitForTimeout(500);
    await both(shot(ana, '18-eels'), shot(ben, '18-above'));
    for (const x of [96, 87, 78]) {
      await go(ben, [Math.max(x - 2, 78.6), -23.6]);
      await guide(ana, 7, 3, [x - 5, -32.4], 25);
    }
    await guide(ana, 7, 3, [88, -13.2]);
    check('and the last ones past the eels', await opens(2));
    await both(go(ana, [145.4, -3], 60), go(ben, [142.4, -5], 60));
  },
  async 19() {
    const awake = (n) => seen(ana, (k) => inkfish2.party.match.team.now.puzzles[0].at >= k, n, 6000);
    await go(ana, [-80, 4]);
    check('one leaps high', await has(ana, 'leap'));
    await go(ben, [-70, -6]);
    check('the other has the light', await has(ben, 'lantern'));
    await full(ana);
    await go(ben, [-66, 4.2]);
    let took = await hop(ana, [-62, 8.8], 0, 1);
    check('a bud over the water', took > 0, took);
    took = await over(ana, -45.6, -40, true, 8);
    check('the leaper gets behind the root', took > 0, took);
    await go(ben, [-44.6, -4.4]);
    await go(ana, [-36, -4.4]);
    check('light through the root', await awake(2));
    await both(shot(ana, '19-gap'), shot(ben, '19-gap-friend'));
    await both(go(ben, [-49.6, -21]), go(ana, [-40.4, -21.4]));
    check('and under it', await awake(3) && await opens(0));
    await shot(ana, '19-under');
    await go(ana, [-30, 0]);
    took = await over(ana, -35.2, -40);
    check('the leaper comes back', took > 0, took);
    await both(go(ana, [12.8, -11], 70), go(ben, [16.4, -11], 70));
    check('the seed stops the shaft', await bear(-1, 0, [24, -32]));
    check('and wakes the spring', (await now(ana)).blows[3]);
    await go(ben, [12, -26]);
    await ben.waitForTimeout(500);
    await shot(ben, '19-half');
    took = await over(ana, 43.2, 48);
    check('over the last root', took > 0, took);
    await go(ana, [64, 1]);
    await ana.waitForTimeout(500);
    await shot(ana, '19-other-half');
    const { order } = (await now(ana)).puzzles[1];
    const shells = [[5, 2], [33, 3], [57.6, -25.4], [72, -6]];
    for (const i of order) await go(i > 1 ? ana : ben, shells[i]);
    check('the picture opens the last door', await opens(1, 5000));
    took = await over(ana, 52.8, 48);
    check('and back', took > 0, took);
    await both(go(ana, [115.4, -3], 60), go(ben, [112.4, -5], 60));
  },
  async 20() {
    const awake = (n) => seen(ana, (k) => inkfish2.party.match.team.now.puzzles[0].at >= k, n, 6000);
    const boss = async () => (await now(ana)).boss;
    const freed = () => both(seen(ana, () => !inkfish2.party.match.trapped, null, 26000), seen(ben, () => !inkfish2.party.match.trapped, null, 26000));
    await go(ana, [-76, 3]);
    check('one has the light', await has(ana, 'lantern'));
    await go(ana, [-82, 4.2]);
    const took = await hop(ben, [-78, 8.8], 0, 1);
    check('a bud over the water', took > 0, took);
    await both(go(ana, [-61, -6]), go(ben, [-56, -7.4]));
    check('one in the pool', await awake(2));
    await both(go(ben, [-60, -29]), ana.waitForTimeout(2500).then(() => go(ana, [-64.6, -28])));
    check('one in the cave', await awake(3) && await opens(0));
    await full(ana);
    await go(ben, [-31, -7.8], 60);
    await go(ana, [-28, -7.8], 60);
    await shot(ana, '20-boss');
    for (const [who, tag] of [[ana, 'a'], [ben, 'b']]) for (const [k, want, r, hits] of [['buds', 'hunts', 0, 1], ['roots', 'loose', 1, 0], ['late', 'hunts', 2, 0], ['seed', 'cracked', 2, 0], ['free', 'free', 3, 0]]) {
      who.waitForFunction(([m0, round, n]) => { const m = inkfish2.party.match; const b = m?.team.now?.boss; const p = m?.world.you.root.position; return b && b.mood === m0 && b.round >= round && b.hits >= n && Math.hypot(m.team.now.giant.x - p.x, m.team.now.giant.y - p.y) < 11; }, [want, r, hits], { timeout: 200000 }).then(() => shot(who, `20-${k}-${tag}`), () => undefined);
    }
    for (let turn = 1; turn <= 4 && (await boss()).round < 1; turn++) {
      await touchBack(ben, 45);
      await parade(ana, 45);
      await freed();
    }
    check('its buds wake in the light', (await boss()).round === 1, JSON.stringify(await boss()));
    const thrown = async () => {
      await ana.evaluate(() => clearInterval(window.swimmer));
      parade(ana, 1);
      await both(go(ben, [-13, -32]), ana.waitForTimeout(100).then(() => parade(ana, 45)));
      return (await boss()).mood !== 'hunts';
    };
    const push = (page, side) => page.evaluate((k) => { clearInterval(window.swimmer); window.swimmer = setInterval(() => {
      const m = inkfish2.party.match;
      if (!m || m.team.now.boss.mood !== 'loose') return clearInterval(window.swimmer);
      const g = m.team.now.giant;
      const p = m.world.you.root.position;
      const way = window.pathTo(g.x + k * 3.6, g.y - 2.6, 0.8);
      const q = way?.[Math.min(way.length - 1, 5)] ?? [g.x + k * 3.6, g.y - 2.6];
      m.steerTo(p.x + (q[0] - p.x) * 2, p.y + (q[1] - p.y) * 2);
    }, 40); }, side);
    for (let turn = 1; turn <= 4 && (await boss()).round < 2; turn++) {
      if (!await thrown()) { console.log('     no throw, try', turn + 1); await freed(); continue; }
      await both(push(ana, 1), push(ben, -1));
      await seen(ana, () => inkfish2.party.match.team.now.boss.mood !== 'loose', null, 22000);
    }
    check('a spring throws it up, and its roots come off', (await boss()).round === 2, JSON.stringify(await boss()));
    for (let turn = 1; turn <= 4 && (await boss()).round < 3; turn++) {
      if (!await thrown()) { console.log('     no throw, try', turn + 1); await freed(); continue; }
      await bear(-2, 0, [0, 0]);
      await freed();
    }
    check('and it gets its light back', (await boss()).mood === 'free');
    await ana.waitForTimeout(900);
    await both(shot(ana, '20-free'), shot(ben, '20-free-friend'));
    check('the Duskmane opens the way', await opens(1, 6000));
    await both(go(ana, [78, -3], 60), go(ben, [78, -2], 60));
  },
  async 1() {
    await both(go(ana, [-64, -5.5]), go(ben, [-55, 1]));
    await ana.waitForTimeout(500);
    await shot(ana, '1-plate');
    check('one plate alone opens nothing', (await now(ana)).gates[0] === 0 && (await now(ana)).plates[0]);
    await go(ben, [-29, 2]);
    check('two plates open the door', await opens(0));
    const doors = await Promise.all(all.map((p) => p.evaluate(() => heard.filter((d) => Math.abs(d - 1.62) < 0.06).length)));
    check('both hear it open, once', doors.join() === '1,1', doors.join());
    await shot(ben, '1-door');
    await full(ana);
    await both(go(ana, [6, -4]), go(ben, [-6, 3]));
    check('one of them smells sweet', await has(ana, 'lure'));
    await both(shot(ana, '1-skill'), shot(ben, '1-skill-friend'));
    const got = rob(ana, ben, { mouth: [4, -17.5], out: [-34, -3], wait: [22, -9], key: [22, -29], load: 0, box: [-42, -9, -30, 4] });
    await ana.waitForTimeout(6500);
    await both(shot(ana, '1-chased'), shot(ben, '1-den'));
    check('the other fetches the pearl from the den', await got);
    await shot(ben, '1-carry');
    await go(ben, [33.5, -7]);
    if (!await opens(1, 1500) && !(await team(ben)).trapped) await go(ben, [33.5, -7]);
    check('the pearl opens the second door', await opens(1));
    await both(go(ana, [70, -2], 80), go(ben, [64, -5], 80));
    await ana.waitForTimeout(500);
    await both(shot(ana, '1-light'), shot(ben, '1-light-guest'));
    check('the light waits for everybody', (await now(ana)).open && !(await ana.$('.result')));
    await go(ben, [70, -1]);
  },
  async 2() {
    await go(ben, [-57, -5]);
    check('a skill is found in the water', await has(ben, 'ram'));
    await both(go(ana, [-49, -7.5]), go(ben, [-66, -20]));
    check('one of them is tiny', (await team(ana)).step === 1 && (await team(ben)).step === 4);
    await shot(ana, '2-tiny');
    await both(go(ana, [-38.5, -26]), go(ben, [-61.4, -27.6]));
    await shot(ana, '2-room');
    check('the crystal is broken for both', (await now(ana)).broken[0] && (await now(ben)).broken[0]);
    check('the first door opens', await opens(0));
    await go(ana, [-42.6, -27.2]);
    await both(go(ana, [17, 0.6]), go(ben, [0, -14]));
    await go(ana, [54, 3.4]);
    check('the tiny one has the pearl of the door', await seen(ana, () => inkfish2.party.match.team.now.loads[0].by === 0, null, 4000));
    await shot(ana, '2-pearl');
    await go(ana, [50, -4]);
    await go(ana, [38.5, -9]);
    check('the second door opens', await opens(1));
    await full(ana);
    await both(go(ana, [67, -4]), go(ben, [67, -3]));
  },
  async 3() {
    await full(ana);
    await go(ana, [-63, -8]);
    check('the bait smells sweet', await has(ana, 'lure'));
    await both(go(ana, [-28, -4]), go(ben, [-27, -25]));
    // Once on purpose into its mouth, so there is somebody to free.
    await ana.evaluate(() => { window.meet = setInterval(() => { const m = inkfish2.party.match; const g = m.team.now.giant; if (m.trapped) return clearInterval(window.meet); m.steerTo(g.x + g.dir * 4, g.y - 0.4); }, 50); });
    check('the giant catches somebody', await until(ana, () => inkfish2.party.match.trapped, 25000));
    const stuck = await team(ana);
    await ana.waitForTimeout(400);
    await both(shot(ana, '3-bubble'), shot(ben, '3-bubble-far'));
    await go(ben, [stuck.x, stuck.y], 12);
    check('a friend frees them', await until(ana, () => !inkfish2.party.match.trapped, 12000));
    await go(ben, [-27, -25], 20);
    await lure([48, -7.5], [-40, -7.7], [[-6, 3], [30, 3]]);
    await steal([[-3, -19.6], [4, -20.6], [11, -19.8]], [-14, -29]);
    await ben.waitForTimeout(9000);
    await both(shot(ana, '3-bait'), shot(ben, '3-thief'));
    await until(ana, () => inkfish2.party.match.team.now.keys.every(Boolean) || document.querySelector('.result'), 80_000);
    const got = !(await ana.$('.result'));
    if (got) check('they take every shining pearl', got, JSON.stringify((await now(ana)).keys));
    await rest();
    if (!got) return;
    await both(go(ana, [72, 0], 70), go(ben, [72, -1], 70));
  },
  async 4() {
    await both(go(ana, SPOTS.a[0]), go(ben, SPOTS.a[1]));
    await ana.waitForTimeout(600);
    await both(shot(ana, '4-light'), shot(ben, '4-light-friend'));
    check('the light goes over both to the far lamp', await opens(0));
    await go(ana, [-17, 1]);
    check('one has Mirror scales', await has(ana, 'mirror'));
    await both(go(ana, SPOTS.b[0]), go(ben, SPOTS.b[1]));
    await ana.waitForTimeout(600);
    await both(shot(ana, '4-mirror'), shot(ben, '4-mirror-friend'));
    check('the second light goes round the rock', await opens(1));
    await full(ana);
    await both(go(ana, [78, -1]), go(ben, [78, 0]));
  },
  async 5() {
    const first = herd(0, 0, 3, [-41, -11.7]);
    await ana.waitForTimeout(3500);
    await both(shot(ana, '5-herd'), shot(ben, '5-herd-friend'));
    check('two drive the little ones home', await first);
    await full(ana);
    go(ben, [6, 4]);
    await go(ana, [-4, 1]);
    check('one smells sweet', await has(ana, 'lure'));
    // Ana leads them out through the open door and keeps them busy there, Ben goes over the rock to the little ones.
    await go(ana, [1, -7]);
    await ana.waitForTimeout(700);
    go(ana, [-44, -3], 14).then(() => tease(ana, [-76, -9, -40, 4], 120));
    await ana.waitForTimeout(9000);
    await go(ben, [14, 3]);
    await go(ben, [41, -9]);
    await ana.waitForTimeout(500);
    const second = herd(1, 3, 4, [-8, -12.9], [ben]);
    await ana.waitForTimeout(8000);
    await both(shot(ana, '5-herd2'), shot(ben, '5-herd2-friend'));
    check('and the others, past the hunters', await second);
    // The chase may have left Ana against a rock: into open water first.
    await ana.evaluate(() => clearInterval(window.swimmer));
    await go(ana, [-44, -3], 6);
    await both(go(ana, [90, -2], 100), go(ben, [90, -1], 100));
  },
  async 6() {
    await full(ana);
    await go(ana, [-66, -8]);
    check('one breaks stone', await has(ana, 'ram'));
    await both(go(ana, [-52, -27.4]), go(ben, [-55, -4]));
    await ana.waitForTimeout(700);
    await both(shot(ana, '6-wall'), shot(ben, '6-shells'));
    check('the colours open the first door', await sing(ana, ben, 0, [[-59, 3], [-45, -8], [-40, 2]]));
    await go(ben, [10, -12]);
    await both(go(ben, [-7.4, -26.4]), go(ana, [6, 4]));
    check('the tiny one looks at the second wall', await sing(ben, ana, 1, [[-7, 2], [3, -9], [22, 3], [28, -8]]));
    await shot(ana, '6-door');
    await go(ben, [-4.4, -28.2]);
    await both(go(ana, [82, -6]), go(ben, [82, -8]));
    await seen(ben, () => inkfish2.party.match.world.step === 5, null, 30000);
    await go(ana, [86.4, -6.6], 5);
    await ana.waitForTimeout(2500);
    check('one alone does not break the great crystal', !(await now(ana)).broken[2]);
    await shot(ana, '6-great');
    await go(ben, [86.4, -7.4], 5);
    check('two do', await seen(ana, () => inkfish2.party.match.team.now.broken[2], null, 6000));
    await both(go(ana, [116, -2]), go(ben, [116, -1]));
  },
  async 7() {
    await full(ana);
    await go(ana, [-20, -8]);
    check('one smells sweet', await has(ana, 'lure'));
    check('a pearl comes out of the den', await rob(ana, ben, { mouth: [-54, -20], out: [-28, 4], wait: [-66, -4], key: [-33, -31], load: 0, box: [-38, -10, -14, 4] }));
    await go(ben, [0, -11.4]);
    check('and lies in the shell', await seen(ana, () => inkfish2.party.match.team.now.keys[0], null, 4000));
    await shot(ben, '7-shell');
    await go(ben, [29, -11]);
    await go(ben, [49.6, -28]);
    await go(ben, [45, -29.2]);
    await go(ben, [0, -11.4]);
    check('the second comes through the crack', await seen(ana, () => inkfish2.party.match.team.now.keys[1], null, 4000));
    await seen(ben, () => inkfish2.party.match.world.step === 3, null, 30000);
    await go(ana, [27, 3]);
    await ana.waitForTimeout(1600);
    check('one has Mirror scales', await has(ana, 'mirror'));
    await both(go(ana, SPOTS.c[0]), go(ben, SPOTS.c[1]));
    await ana.waitForTimeout(500);
    await both(shot(ana, '7-light'), shot(ben, '7-light-friend'));
    check('the light opens the deep cave', await opens(0));
    await go(ben, [-8, -39]);
    await go(ben, [0, -11.4]);
    check('all three are home', await seen(ana, () => inkfish2.party.match.team.now.keys.every(Boolean), null, 4000));
    await both(go(ana, [14, 1.4]), go(ben, [14, 2.2]));
  },
  async 8() {
    await full(ana);
    await go(ben, [-80, -11]);
    check('Stone breaker goes below', await has(ben, 'ram'));
    await both(go(ana, [-37, 0.6]), go(ben, [-72, -17]));
    await shot(ana, '8-wall');
    check('above looks, below sings', await sing(ana, ben, 0, [[-68, -17], [-58, -20], [-46, -20]]));
    await go(ben, [-12.5, -20]);
    check('below looks, above sings', await sing(ben, ana, 1, [[-54, 2], [-43, -4], [-34, 3]]));
    await go(ana, [6, 0]);
    check('above holds the door below', await opens(2));
    await shot(ben, '8-below');
    await go(ben, [25, -20]);
    check('below holds the door above', await opens(3));
    await go(ana, [70, -6]);
    check('it shuts behind them', await seen(ana, () => inkfish2.party.match.team.now.gates[2] === 0, null, 5000));
    await shot(ana, '8-hold');
    await go(ben, [88, -2]);
    await go(ana, [88, -1]);
  },
  async 9() {
    await full(ana);
    await go(ana, [-68, -8.6]);
    check('the bait smells sweet', await has(ana, 'lure'));
    const broken = async (k) => (await now(ana)).broken[k];
    const smash = async ([x, y, k]) => { for (let n = 0; n < 4 && !(await broken(k)); n++) await crash(ana, [[x, y, k]], 25000); return broken(k); };
    await both(go(ana, [-36, -7]), go(ben, [-31, -24]));
    setTimeout(() => shot(ana, '9-charge').catch(() => undefined), 5000);
    check('the giant breaks the lid', await smash([5.2, -18.2, 1]));
    await shot(ana, '9-lid');
    for (let n = 0; n < 6 && !(await now(ana)).gates[0]; n++) {
      await both(go(ana, SPOTS.e[1], 12), go(ben, SPOTS.e[0], 12));
      if (!n) await both(shot(ana, '9-light'), shot(ben, '9-light-friend'));
      if (await opens(0, 4000)) break;
      // Off with the giant, and back again.
      await both(go(ana, [-30, 0], 12), go(ben, [-31, -24], 12));
    }
    check('the light opens the door', await opens(0, 3000));
    for (const [n, star] of [[0, [-19, -9, 0]], [1, [28, -8, 2]]]) {
      // Ready in the cave before it crashes.
      await go(ben, n ? [39, -24] : [-31, -24], 30);
      check(`the giant breaks the crystal of pearl ${n + 1}`, await smash(star));
      if (!n) await shot(ana, '9-crash');
      for (let turn = 0; turn < 8 && !(await now(ana)).keys[n]; turn++) {
        const load = (await now(ana)).loads[n];
        // Whoever has it carries it. The other one frees them, and leads the giant away.
        const [carrier, helper] = load.by === 0 ? [ana, ben] : [ben, ana];
        if ((await team(carrier)).trapped) await go(helper, [load.x, load.y], 12);
        if (load.by === null) await go(carrier, [load.x, load.y], 12);
        const took = (await now(ana)).loads[n].by;
        if (took !== all.indexOf(carrier)) continue;
        go(helper, [-31, 0], 12);
        // Under the giant through the deep caves.
        if ((await team(carrier)).x < 20) for (const at of [[-31, -24], [4, -34]]) await go(carrier, at, 14);
        await go(carrier, [39, -24], 14);
        await seen(ana, () => inkfish2.party.match.team.now.giant.x < 8, null, 8000);
        await go(carrier, [75, -9], 25);
        if (!(await now(ana)).keys[n]) console.log('     carry, try', turn, took, JSON.stringify([load, (await now(ana)).loads[n], await team(ben)]).slice(0, 400));
      }
      check(`pearl ${n + 1} is in the shell`, (await now(ana)).keys[n], JSON.stringify((await now(ana)).loads));
      if (!n) await shot(ben, '9-shell');
    }
    await rest();
    await both(go(ana, [82, -1], 70), go(ben, [82, 0], 70));
  },
  async 10() {
    await full(ana);
    await go(ana, [-114, 3]);
    check('one has Mirror scales', await has(ana, 'mirror'));
    await both(go(ana, SPOTS.d[0]), go(ben, SPOTS.d[1]));
    await ana.waitForTimeout(500);
    await shot(ana, '10-light');
    check('the light opens the first door', await opens(0));
    await both(go(ana, [-50, 0]), go(ben, [-50, -8]));
    const home = herd(1, 0, 3, [-71, -12.8]);
    await ana.waitForTimeout(3000);
    await shot(ana, '10-herd');
    check('the little ones open the second', await home);
    // Whoever came by it first.
    const sweet = await has(ben, 'lure', 100) ? ben : ana;
    const thief = sweet === ana ? ben : ana;
    if (sweet === ana) await go(ana, [-68, -5]);
    await ana.waitForTimeout(1600);
    check('one smells sweet', await has(sweet, 'lure'));
    await go(thief, [-30, -7.8]);
    await go(sweet, [-28, -7.8]);
    await shot(sweet, '10-boss');
    // Close to it, in every mood, as soon as one of them is.
    for (const [who, tag] of [[ana, 'a'], [ben, 'b']]) for (const [k, want, r, lit] of [['hunts', 'hunts', 0, 0], ['crack', 'cracked', 0, 0], ['light', 'cracked', 1, 0.3], ['loose', 'loose', 1, 0], ['late', 'hunts', 2, 0], ['free', 'free', 3, 0]]) {
      who.waitForFunction(([m0, round, l]) => { const m = inkfish2.party.match; const b = m?.team.now?.boss; const p = m?.world.you.root.position; return b && b.mood === m0 && b.round >= round && b.lit >= l && Math.hypot(m.team.now.giant.x - p.x, m.team.now.giant.y - p.y) < 9; }, [want, r, lit], { timeout: 200000, polling: 60 }).then(() => who.waitForTimeout(k === 'free' ? 1200 : 150)).then(() => shot(who, `10-near-${k}-${tag}`)).catch(() => undefined);
    }
    for (let round = 0; round < 3; round++) check(`piece ${round + 1} comes off`, await piece(sweet, thief, round));
    await shot(ana, '10-free');
    await both(shot(ana, '10-free'), shot(ben, '10-free-friend'));
    check('the Moonback opens the way', await opens(2, 6000));
    await both(go(ana, [78, -3]), go(ben, [78, -2]));
  },
};
/** Places from where the light goes on, found by trying them all. */
const SPOTS = {
  a: [[-69, -8], [-59, -10]],
  b: [[-9, -2], [-17, -23]],
  c: [[39.6, -11], [18.6, -12]],
  d: [[-110, -22], [-101, -6]],
  e: [[6, -15], [13, -6]],
};
/** Where the two have to be so that the light of this round reaches the boss, near where they are now. Yours first. */
const chain = (page, friend) => page.evaluate(([lamps, other, own]) => {
  const m = inkfish2.party.match;
  const { boss, giant: g, skills } = m.team.now;
  const far = (id) => (skills.some((s) => s.id === id && s.skill === 'mirror') ? 22 : 12);
  const solid = (x, y) => m.world.doors.reduce((d, c) => (c.broken ? d : Math.min(d, Math.hypot(x - c.x, y - c.y) - c.r)), m.world.place.field.solid(x, y));
  const sees = (a, b, most) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > most) return false; for (let d = 0.4; d < l; d += 0.4) if (solid(a[0] + ((b[0] - a[0]) * d) / l, a[1] + ((b[1] - a[1]) * d) / l) < 0.1) return false; return true; };
  const spots = [];
  for (let x = -26; x <= 40; x += 2) for (let y = -20; y <= 4; y += 2) if (solid(x, y) > 1.6 && Math.hypot((x - g.x) / 7, (y - g.y) / 4) > 1) spots.push([x, y]);
  const p = m.world.you.root.position;
  const q = m.friends.get(other).fish.root.position;
  const boss2 = [g.x, g.y];
  const gap = (a, b) => Math.hypot(a[0] - b.x, a[1] - b.y);
  let best;
  const keep = (mine, theirs, l) => { if (!best || l < best[2]) best = [mine, theirs, l]; };
  if (boss.round === 1) {
    for (const [a, b] of [[0, 1], [1, 0]]) {
      const ends = [[a, own, p], [b, other, q]].map(([k, id, at]) => spots.filter((s) => sees(lamps[k], s, far(id)) && sees(s, boss2, far(id))).sort((s, o) => gap(s, at) - gap(o, at))[0]);
      if (ends[0] && ends[1]) keep(ends[0], ends[1], Math.max(gap(ends[0], p), gap(ends[1], q)));
    }
    return best;
  }
  const lamp = lamps[boss.round];
  const first = spots.filter((s) => sees(lamp, s, 12));
  const last = spots.filter((s) => sees(s, boss2, 12));
  for (const a of first) for (const b of last) if (a !== b && sees(a, b, 12)) keep(b, a, Math.max(gap(b, p), gap(a, q)));
  return best;
}, [[[-4, 3.4], [22, 3.4], [8, -18.6]], friend, all.indexOf(page)]);
const mood = (page) => page.evaluate(() => inkfish2.party.match?.team.now?.boss.mood);
/** One round with the boss, tried again when it wakes up too early. */
async function piece(sweet, friend, round) {
  const off = async () => (await now(ana)).boss.round > round;
  for (let turn = 1; turn <= 5 && !(await off()); turn++) {
    for (let n = 0; n < 8 && await mood(ana) === 'hunts'; n++) await crash(sweet, [[-15, -10, 0], [8, -10.5, 1], [31, -10, 2]], 14000);
    if (await mood(ana) !== 'cracked') continue;
    if (!round) await shot(ana, '10-cracked');
    const spots = await chain(sweet, all.indexOf(friend));
    if (!spots) { console.log('     no way for the light', JSON.stringify((await now(ana)).giant)); await ana.waitForTimeout(3000); continue; }
    await both(go(sweet, spots[0], 10), go(friend, spots[1], 12));
    await both(shot(ana, `10-beam-${round}`), shot(ben, `10-beam-${round}-friend`));
    if (!await seen(ana, () => inkfish2.party.match.team.now.boss.mood === 'loose', null, 6000)) { console.log('     no light, try', turn, JSON.stringify(spots), JSON.stringify((await now(ana)).boss)); continue; }
    if (!round) await shot(ana, '10-loose');
    const { giant: g } = await now(ana);
    await both(go(sweet, [g.x + 3, g.y + 1.2], 6), go(friend, [g.x - 3, g.y + 1.2], 6), seen(ana, (r) => inkfish2.party.match.team.now.boss.round > r, round, 7000));
    if (!await off()) console.log('     no push, try', turn, JSON.stringify((await now(ana)).boss));
    if (await off() && round < 2) await go(friend, [-31, -7.8], 9);
  }
  return off();
}
/** Ana keeps ahead of the giant's mouth and hides at one end and the other. */
const lure = (right, left, over, who = ana, shell = null) => who.evaluate(([r, l, way, home, mine]) => {
  window.lures = true;
  const ready = () => window.lures && inkfish2.party.match;
  (async () => {
    while (ready()) {
      // With a pearl in its mouth it takes that home first.
      if (home && inkfish2.party.match.team.now.loads.some((l) => l.by === mine)) await swimTo(...home, 30);
      const stuck = [...inkfish2.party.match.bubbles][0];
      if (home && stuck) await swimTo(stuck.x, stuck.y, 12);
      for (const p of way) await swimTo(...p, 20);
      await swimTo(...r, 20);
      await new Promise((d) => setTimeout(d, 5000));
      for (const p of [...way].reverse()) if (ready()) await swimTo(...p, 20);
      if (ready()) await swimTo(...l, 20);
      await new Promise((d) => setTimeout(d, 5000));
    }
  })();
}, [right, left, over, shell, all.indexOf(who)]);
/** Ben waits in a cave until a pearl is loose. */
const steal = (keys, cave) => ben.evaluate(([all, hide]) => {
  window.takes = true;
  (async () => {
    while (window.takes && inkfish2.party.match) {
      await new Promise((r) => setTimeout(r, 150));
      const m = inkfish2.party.match;
      if (!m || m.trapped) continue;
      const { now } = m.team;
      const p = m.world.you.root.position;
      const i = all.findIndex(([x, y], k) => !now.keys[k] && Math.hypot(now.giant.x - x, now.giant.y - y) > 15 && now.after !== 1);
      if (i >= 0) await swimTo(...all[i], 5);
      else if (Math.hypot(now.giant.x - p.x, now.giant.y - p.y) < 13) await swimTo(...hide, 4);
    }
  })();
}, [keys, cave]);
/** The same, and takes each of them to the shell. */
const carry = (keys, shell, cave, who = ben) => who.evaluate(([all, home, hide, mine]) => {
  window.takes = true;
  (async () => {
    while (window.takes && inkfish2.party.match) {
      await new Promise((r) => setTimeout(r, 150));
      const m = inkfish2.party.match;
      if (!m || m.trapped) continue;
      const { now } = m.team;
      const p = m.world.you.root.position;
      if (now.loads.some((l) => l.by === mine)) { await swimTo(...home, 12); continue; }
      // Nobody leaves a friend in a bubble.
      const stuck = [...m.bubbles][0];
      if (stuck && Math.hypot(now.giant.x - stuck.x, now.giant.y - stuck.y) > 7) { await swimTo(stuck.x, stuck.y, 6); continue; }
      const i = all.findIndex((_, k) => !now.keys[k] && now.loads[k].by === null && Math.hypot(now.giant.x - now.loads[k].x, now.giant.y - now.loads[k].y) > (now.broken[0] && k === 1 || now.loads[k].y > -15 ? 8 : 15));
      if (i >= 0) await swimTo(now.loads[i].x, now.loads[i].y, 5);
      else if (Math.hypot(now.giant.x - p.x, now.giant.y - p.y) < 13) await swimTo(...hide, 4);
    }
  })();
}, [keys, shell, cave, all.indexOf(who)]);
const rest = () => Promise.all(all.map((p) => p.evaluate(() => { window.lures = window.takes = false; })));
for (const n of ONLY ? [ONLY] : IDS.map((_, i) => i + 1)) {
  await ana.click(n === (ONLY || 1) ? '.stoprow >> text="Start"' : 'button:has-text("Next level")');
  for (const p of all) await p.waitForFunction((k) => inkfish2.party.match?.world.level.number === k && inkfish2.party.match.team.now && !document.querySelector('.result'), n, { timeout: 20000 });
  await ana.waitForTimeout(1500);
  await both(shot(ana, `${n}-start`), shot(ben, `${n}-start-guest`));
  const from = Date.now();
  // EAT=1: they grow by themselves first, as players do.
  if (process.env.EAT) {
    await both(...all.map((p) => p.evaluate(() => {
      window.swimmer = setInterval(() => {
        const m = inkfish2.party.match;
        if (!m || m.trapped) return;
        const p = m.world.you.root.position;
        const foe = m.hunters.map((h) => h.fish.root).filter((o) => o.visible && Math.hypot(o.position.x - p.x, o.position.y - p.y) < 6)[0];
        if (foe) return void m.steerTo(p.x + (p.x - foe.position.x) * 3, Math.min(5, p.y + (p.y - foe.position.y) * 3));
        const meals = m.small.map((f) => f.fish).filter((f) => f.root.visible && f.size <= m.world.you.size).map((f) => f.root.position).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).slice(0, 4);
        for (const f of meals) {
          const way = window.pathTo(f.x, f.y, 0.7 * m.world.you.size * 0.8);
          if (!way) continue;
          const q = way[Math.min(way.length - 1, 4)];
          return void m.steerTo(p.x + (q[0] - p.x) * 3, p.y + (q[1] - p.y) * 3);
        }
      }, 80);
    })));
    const size = (k) => seen(ana, (n) => inkfish2.party.match.world.step >= n, k, 150_000);
    for (const k of [2, 3, 4, 5]) if (await size(k)) console.log(`     size ${k} after ${Math.round((Date.now() - from) / 1000)} s`);
    await both(...all.map((p) => p.evaluate(() => clearInterval(window.swimmer))));
    await finish();
  }
  // Whenever they happen: somebody in a bubble, as both see it, and the giant close by.
  ana.waitForFunction(() => inkfish2.party.match?.trapped, null, { timeout: 200000 }).then(() => both(shot(ana, `${n}-caught`), shot(ben, `${n}-caught-friend`))).catch(() => undefined);
  if (n === 3) ana.waitForFunction(() => { const m = inkfish2.party.match; const g = m?.team.now?.giant; return g && g.after !== null && Math.hypot(g.x - m.world.you.root.position.x, g.y - m.world.you.root.position.y) < 9; }, null, { timeout: 200000, polling: 50 }).then(() => shot(ana, '3-near')).catch(() => undefined);
  let won = '';
  for (let turn = 1; turn <= 4; turn++) {
    playing = true;
    await PLAYS[n]().catch((e) => (e === STOP ? new Promise(() => undefined) : Promise.reject(e)));
    playing = false;
    won = await ana.waitForSelector('.result h2', { timeout: 30000 }).then((e) => e.textContent(), () => 'no end');
    if (won !== 'Everybody was caught' || turn === 4) break;
    console.log('     everybody was caught, try', turn + 1);
    await shot(ana, `${n}-lost`);
    await both(...all.map((p) => p.evaluate(() => { clearInterval(window.swimmer); clearInterval(window.meet); })));
    await ana.click('text=Try again');
    for (const p of all) await p.waitForFunction(() => inkfish2.party.match?.team.now && !document.querySelector('.result'), null, { timeout: 20000 });
    await ana.waitForTimeout(4000);
  }
  check(`level ${n} is won`, won === 'You made it together!', `${won} ${Math.round((Date.now() - from) / 1000)} s, frames ${await ana.evaluate(() => Math.round(inkfish2.stage.fps()))}`);
  if (won === 'no end') console.log(JSON.stringify(await Promise.all(all.map(team))));
  await ben.waitForSelector('.result h2');
  await both(shot(ana, `${n}-end`), shot(ben, `${n}-end-guest`));
  check('both keep it', (await Promise.all(all.map((p) => p.evaluate((id) => id in inkfish2.save().levels, IDS[n - 1])))).every(Boolean));
}
check('nothing at the end leads out of the room', !(await ben.$('.result button:has-text("Leave")')));
await ben.click('.result button:has-text("Back to the map")');
await ben.waitForSelector('.crewcard');
check('the way back keeps the room', await ben.isVisible('.codechip') && (await ben.$$('.seat')).length === 2 && await ana.evaluate(() => inkfish2.party.link.keeper.count) === 2);
await ben.waitForTimeout(900);
await shot(ben, 'map-after');
await finish();
