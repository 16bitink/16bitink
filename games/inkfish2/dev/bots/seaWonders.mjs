// Sights, night, events and the sea book of the open sea. `PART=sights` visits all 18 sights (`HALF=0|1` for one half), `PART=rest` does the others. `SIZE=844x390 TOUCH=1` for a phone. Run `pnpm build` first.
import { open } from './open.mjs';
const problems = [];
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 100000).unref();
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
const wait = (ms) => page.waitForTimeout(ms);
const ready = () => page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
const tag = process.env.TOUCH ? 'phone-' : '';
await page.evaluate(() => inkfish2.toSea());
await ready();
await page.evaluate(() => { const w = inkfish2.screen().world; w.step = 7; w.points = w.level.points[6]; w.you.size = w.level.sizes[6]; w.pending = 0; });
const go = async (x, y) => { await page.evaluate(([a, b]) => { const s = inkfish2.screen(); s.world.pending = 0; s.world.safe = 99; s.moveTo(...inkfish2.put(a, b)); }, [x, y]); await ready(); };
const book = () => page.evaluate(() => JSON.parse(localStorage.getItem('inkfish2:sea') ?? '{}').met ?? []);
if (process.env.PART === 'sights') {
  const all = { snailhouse: [22, -32.5], gems: [163, -41], castle: [308, -33.5], cradle: [66, -2], shell: [95, -11.5], arch: [262, 0], ring: [574, -35.5], mushrooms: [680, -32], stump: [426, -1], boat: [561, -9.5], geode: [980, -49.5], star: [934, -37.5], organ: [1068, -32.5], wave: [815, -3], spire: [963, -19], throne: [1289, -58.8], clock: [1387, -37], fountain: [1211, -9.5], cascade: [1582, -58], harp: [1612, -23.5] };
  const keys = Object.keys(all).filter((_, i) => process.env.HALF === undefined || i % 2 === +process.env.HALF);
  for (const k of keys) {
    await go(all[k][0] + 1, all[k][1]);
    await wait(1900);
    await shot(`${tag}sight-${k}`);
  }
  await wait(1700);
  const met = await book();
  check('every sight is in the book', keys.every((k) => met.includes(`sight-${k}`)), keys.filter((k) => !met.includes(`sight-${k}`)).join());
} else {
  // Night.
  await go(130, 2);
  await page.evaluate(() => { inkfish2.screen().clock = 266; });
  await wait(1500);
  await shot(`${tag}night-1-dusk`);
  await page.evaluate(() => { inkfish2.screen().clock = 330; });
  await wait(4000);
  await shot(`${tag}night-2-dark`);
  check('night fish come', await page.evaluate(() => inkfish2.screen().world.shoal.some((f) => f.page === 'night-reef')));
  await page.evaluate(() => { inkfish2.screen().clock = 20; });
  await wait(800);
  // Events. The pearls of the first rain are made once and fall again in the next, so they are remembered here.
  await page.evaluate(() => { const s = inkfish2.screen(); const g = s.world.place.group; const old = new Set(g.children); s.begin('pearls'); window.drops = g.children.filter((m) => !old.has(m)); });
  await wait(6500);
  await shot(`${tag}event-pearls`);
  const before = await page.evaluate(() => { const s = inkfish2.screen(); s.events.stop(); s.begin('gold'); return s.world.shoal.filter((f) => f.page === 'gold').length; });
  check('a golden shoal comes', before === 9, before);
  await wait(6000);
  await shot(`${tag}event-gold`);
  await page.evaluate(() => { const s = inkfish2.screen(); s.events.stop(); s.begin('feast'); });
  await wait(500);
  check('meals count double', await page.evaluate(() => inkfish2.screen().world.feast === 2));
  // A pearl rain is worth it for a full-grown fish as well: a life back, and something hidden on the map.
  const rain = await page.evaluate(() => new Promise((done) => {
    const s = inkfish2.screen(); const w = s.world; s.events.stop();
    const was = { points: w.points, step: w.step, size: w.you.size };
    w.step = 12; w.points = w.level.points[11]; w.you.size = w.level.sizes[11]; w.pending = 0; w.hearts = 1; w.steering = true;
    s.begin('pearls');
    const drops = window.drops; const fell = new Set(); let caught = 0; let atThanks; const t = performance.now(); let label = '';
    const said = new Set();
    const tick = () => {
      w.safe = 9; w.pending = 0; const p = w.you.root.position; label = s.events.label ?? label;
      for (const m of drops) if (m.visible) fell.add(m);
      caught = Math.max(caught, Number(/pearls: (\d+)/.exec(s.events.label ?? '')?.[1] ?? 0));
      if (w.hearts > 1) atThanks ??= { seconds: Math.round((performance.now() - t) / 1000), fallen: fell.size, hearts: w.hearts }; said.add(document.querySelector('.msg')?.textContent);
      const near = drops.filter((m) => m.visible && m.position.y < 5).sort((a, b) => Math.hypot(a.position.x - p.x, a.position.y - p.y) - Math.hypot(b.position.x - p.x, b.position.y - p.y))[0];
      if (near) s.steerTo(p.x + (near.position.x - p.x) * 3, p.y + (near.position.y - p.y) * 3);
      // The rain is left to end, so that all that falls and all that is caught gets counted.
      if (s.events.kind !== 'pearls' || performance.now() - t > 24000) { const r = { hearts: atThanks?.hearts ?? w.hearts, atThanks, seconds: Math.round((performance.now() - t) / 1000), label, drops: drops.length, fell: fell.size, caught, said: [...said] }; setTimeout(() => done(r), 600); setTimeout(() => Object.assign(w, { points: was.points, step: was.step }), 3000); } else requestAnimationFrame(tick);
    };
    tick();
  }));
  await shot(`${tag}event-rain`);
  check('a pearl rain gives a full-grown fish a life and a hint', rain.hearts === 2, JSON.stringify(rain));
  // The book.
  await wait(1700);
  await page.evaluate(() => { inkfish2.screen().world.pending = 0; });
  await page.getByRole('button', { name: 'Pause' }).click();
  await wait(300);
  await shot(`${tag}book-1-pause`);
  await page.getByRole('button', { name: /Sea book/ }).click();
  await wait(900);
  await shot(`${tag}book-2`);
  await page.evaluate(() => { const l = document.querySelector('.pages'); l.scrollTop = l.scrollHeight; });
  await wait(700);
  await shot(`${tag}book-3-end`);
  await page.locator('.seabook .main').click();
  check('back to the menu', await page.getByRole('button', { name: 'Resume' }).isVisible());
  await page.getByRole('button', { name: 'Resume' }).click();
  check('and back to the sea', await page.evaluate(() => !inkfish2.screen().paused));
}
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
