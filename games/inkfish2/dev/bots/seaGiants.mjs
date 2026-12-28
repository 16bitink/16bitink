// The four giants of the open sea, one per run: `GIANT=reefback|oldeel|hailback|warden`. Wakes it by swimming into its light, beats it the way a player would, and looks at the farewell and the gift. `FULL=1` with a full-grown fish. `SIZE=844x390 TOUCH=1` for a phone. Run `pnpm build` first.
import { open } from './open.mjs';
const id = process.env.GIANT ?? 'reefback';
const problems = [];
const { page, shot, close } = await open();
page.on('pageerror', (e) => { console.log(e.stack); problems.push(`page error ${e.message}`); });
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 130000).unref();
await page.evaluate(() => inkfish2.toSea());
await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
// Plan place of the light, and the size that wakes it.
const LIGHT = { reefback: [240, 0.5, 3], oldeel: [510, -15, 5], hailback: [901, -1.5, 7], warden: [1289, -55.5, 9] }[id];
if (process.env.FULL) LIGHT[2] = 12;
const tag = `${process.env.TOUCH ? 'phone-' : ''}giant-${id}`;
await page.evaluate(([x, y, step]) => {
  const s = inkfish2.screen(); const w = s.world;
  w.points = w.level.points[step - 1]; w.step = step; w.you.size = w.level.sizes[step - 1]; w.pending = 0;
  const [a, b] = inkfish2.put(x, y);
  s.moveTo(a - 6, b);
}, LIGHT);
await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
await page.waitForTimeout(3000);
await shot(`${tag}-1-asleep`);
// Passing through the light must not wake it.
const woke = await page.evaluate(([px, py]) => new Promise((done) => {
  const [x, y] = inkfish2.put(px, py);
  const s = inkfish2.screen(); const w = s.world; w.steering = true;
  const t = performance.now();
  const tick = () => { w.safe = 9; w.pending = 0; const p = w.you.root.position; s.steerTo(p.x + (x - p.x) * 3, p.y + (y - p.y) * 3); if (s.giants.fight || performance.now() - t > 9000) done({ fight: s.giants.fight?.lair.id, doors: w.doors.length }); else requestAnimationFrame(tick); };
  tick();
}), LIGHT);
console.log('woken', JSON.stringify(woke));
if (woke.fight !== id) problems.push('did not wake');
// The bot stands where a player would: the thing that hurts the giant lies between them.
const early = page.waitForFunction((id) => (id === 'warden' ? window.__inhales : window.__hits >= 1), id, { timeout: 60000 }).then(async () => { if (id === 'warden') await page.waitForTimeout(900); await shot(`${tag}-0-fight`); }).catch(() => problems.push('no picture of the fight'));
const out = await page.evaluate((id) => new Promise((done) => {
  const s = inkfish2.screen(); const w = s.world; const t0 = performance.now(); const log = []; let hits = 0; let frames = 0; let shots = [];
  const V = w.you.root.position; const lair = s.giants.fight?.lair; let plan = 0; let spotAt = 0; let spot; let seen = 0; const memo = { at: '', path: [] };
  const free = (x, y) => w.place.field.solid(x, y) > w.you.size * 0.8 && !w.doors.some((d) => !d.broken && Math.hypot(d.x - x, d.y - y) < d.r + w.you.size);
  // The shortest way through open water on a grid of 1, looked up again now and then.
  const way = (p, to) => {
    if (Math.hypot(p.x - to[0], p.y - to[1]) < 3) return to;
    const key = `${Math.round(p.x)},${Math.round(p.y)},${to.map(Math.round)}`;
    if (memo.at === key) return memo.spot;
    const [[X, Y], [X1, Y1]] = [inkfish2.put(476, -26), inkfish2.put(542, 6)].map((c) => c.map(Math.round)); const [W, H] = [X1 - X, Y1 - Y]; const r = w.you.size * 0.75; const back = new Map(); const start = [Math.round(p.x), Math.round(p.y)]; const goal = to.map(Math.round);
    const q = [goal]; back.set(goal.join(), goal);
    for (let i = 0; i < q.length && !back.has(start.join()); i++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const n = [q[i][0] + a, q[i][1] + b]; if (n[0] < X || n[0] > X + W || n[1] < Y || n[1] > Y + H || back.has(n.join()) || (w.place.field.solid(...n) < r && n.join() !== start.join())) continue; back.set(n.join(), q[i]); q.push(n); }
    let at = start; for (let i = 0; i < 3; i++) at = back.get(at.join()) ?? to;
    memo.at = key; memo.spot = at; return at;
  };
  const tick = () => {
    frames++;
    const f = s.giants.fight;
    const T = (performance.now() - t0) / 1000;
    if (!f || f.won || T > 75) return done({ won: !!f?.won, hits: f?.giant.hits, seconds: Math.round(T), fps: Math.round(frames / T), lives: w.hearts, log });
    w.safe = 0.5; w.pending = 0; w.steering = true;
    const g = f.giant.fish.root.position; const p = V;
    if (f.giant.hits > hits) { hits = f.giant.hits; log.push([hits, +T.toFixed(1)]); spot = undefined; }
    if (id === 'reefback') {
      const left = w.doors.filter((d) => d.need === 99 && !d.broken);
      if (!spot || T > spotAt) { spotAt = T + 6; const n = [...left].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[plan++ % Math.max(1, left.length)]; if (n) spot = Object.assign([n.x, n.y], { near: n }); }
      // Behind the crystal, seen from the giant.
      if (spot) { const n = spot.near; const d = Math.hypot(n.x - g.x, n.y - g.y) || 1; const [x, y] = [n.x + ((n.x - g.x) / d) * 3.6, Math.min(5, n.y + ((n.y - g.y) / d) * 3.6)]; if (free(x, y)) spot = Object.assign([x, y], { near: n }); }
    } else if (id === 'oldeel') {
      // To the tail, round the rock.
      const to = f.giant.target()[0];
      spot = to ? way(p, to) : spot;
    } else if (id === 'hailback') {
      // Above its back, then down on the nearest piece of ice.
      const load = f.giant.fish.inner.children.slice(3).filter((m) => m.visible).map((m) => { const e = m.matrixWorld.elements; return [e[12], e[13]]; });
      const near = load.sort((a, b) => Math.abs(a[0] - p.x) - Math.abs(b[0] - p.x))[0];
      if (near) { const v = f.giant.fish.v.x; const x = near[0] + v * 0.5; spot = Math.abs(x - p.x) < 1.6 || p.y > g.y + 3.6 ? (Math.abs(x - p.x) < 2.2 ? near : [x, Math.max(p.y, g.y + 4.4)]) : [p.x, g.y + 4.6]; }
    } else {
      // Lights a plate, then keeps well away from the mouth until the stone is swallowed.
      const ready = f.giant.ready();
      if (ready.length) spot = [...ready].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0];
      else spot = [p.x < g.x ? lair.arena.left - 8 : lair.arena.right + 8, inkfish2.put(1289, -58)[1]];
      const m = f.giant.fish.gape.value; if (m > 0.8 && !shots.length) { shots.push(1); window.__inhales = true; }
    }
    if (f.giant.hits !== seen) { seen = f.giant.hits; window.__hits = seen; }
    if (spot) s.steerTo(p.x + (spot[0] - p.x) * 3, p.y + (spot[1] - p.y) * 3);
    requestAnimationFrame(tick);
  };
  tick();
}), id);
await early;
console.log('fight', JSON.stringify(out));
// A player stays to watch: near the giant, and still.
await page.evaluate(() => { const s = inkfish2.screen(); const w = s.world; const stay = () => { const f = s.giants.fight; if (!f?.won) return s.steerTo(w.you.root.position.x, w.you.root.position.y); const g = f.giant.fish.root.position; const p = w.you.root.position; const d = Math.hypot(g.x - p.x, g.y - p.y); const k = d > 9 ? 1 : 0.01; s.steerTo(p.x + (g.x - p.x) * k, p.y + (g.y - p.y) * k); requestAnimationFrame(stay); }; stay(); });
if (!out.won) problems.push('not beaten');
await shot(`${tag}-2-won`);
await page.waitForTimeout(600);
const after = await page.evaluate(() => { const w = inkfish2.screen().world; return { armour: w.armour, points: w.points, saved: JSON.parse(localStorage.getItem('inkfish2:sea')).bosses, says: document.querySelector('.msg')?.textContent }; });
console.log('gift', JSON.stringify(after));
if (!after.saved.includes(id)) problems.push('not saved');
// The farewell: it bows, swims off, turns into light, and nothing of the fight stays.
const still = await page.evaluate(() => new Promise((done) => { const f = inkfish2.screen().giants.fight; if (!f) return done('gone'); const q = f.giant.fish.root.position; const [x, y] = [q.x, q.y]; let far = 0; let least = 9; const end = performance.now() + 3200; const tick = () => { far = Math.max(far, Math.hypot(q.x - x, q.y - y)); least = Math.min(least, f.giant.fish.root.scale.x); if (performance.now() < end) requestAnimationFrame(tick); else done({ far: +far.toFixed(1), least: +least.toFixed(2) }); }; tick(); setTimeout(() => { window.__bow = true; }, 700); }));
console.log('farewell', JSON.stringify(still));
if (!(still.far > 1.5)) problems.push('it hangs still');
if (!(still.least > 2.4)) problems.push('it shrinks');
await shot(`${tag}-3-leaves`);
await page.waitForTimeout(500);
await shot(`${tag}-3b-light`);
await page.waitForTimeout(700);
await shot(`${tag}-3c-light`);
await page.waitForTimeout(2600);
await shot(`${tag}-4-gone`);
// The sea has its own crystals; a fight adds some and takes them away again.
const own = await page.evaluate(() => inkfish2.screen().world.level.crystals.length);
const rest = await page.evaluate(() => { const s = inkfish2.screen(); return { fight: !!s.giants.fight, doors: s.world.doors.length }; });
console.log('a while later', JSON.stringify(rest));
if (rest.fight || rest.doors !== own) problems.push('the fight is not cleared away');
await page.evaluate(() => { const s = inkfish2.screen(); s.world.pending = 0; s.moveTo(...inkfish2.put(100, -4)); });
await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 20000 });
const bar = await page.evaluate(() => ({ step: inkfish2.screen().world.step, tag: document.querySelector('.max').textContent, filled: parseFloat(document.querySelector('.info .grown').style.width), shut: parseFloat(document.querySelector('.shut').style.left), said: document.querySelector('.msg').textContent }));
console.log('bar', JSON.stringify(bar));
if (process.env.AT_LIMIT && !(bar.tag === '' && bar.shut - bar.filled > 9)) problems.push('no room to grow into');
if (process.env.AT_LIMIT) await shot(`${tag}-5-room`);
const left = await page.evaluate(() => inkfish2.screen().world.doors.length);
if (left !== own) problems.push(`doors stay: ${left}`);
console.log(problems.length ? `PROBLEMS: ${problems.join(' | ')}` : 'all ok');
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(problems.length ? 1 : 0);
