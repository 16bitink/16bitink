// The giant of a chase digs its way: no rock around its body, a hole in every wall behind it, and you can swim through. Leaves pictures. LEVELS picks some (19,29).
import { open } from './open.mjs';
const { page, shot, close } = await open();
const ok = (name, good, more = '') => { console.log(good ? 'ok  ' : 'FAIL', name, more); if (!good) process.exitCode = 1; };
const look = async (name) => { await page.evaluate(() => { inkfish2.stage.renderer.render(inkfish2.stage.scene, inkfish2.stage.camera); document.getElementById('app').classList.add('in'); }); await page.waitForTimeout(450); await shot(name); };
for (const n of (process.env.LEVELS ?? '19,29').split(',').map(Number)) {
  await page.evaluate(async (n) => {
    inkfish2.stage.renderer.setAnimationLoop(null); inkfish2.play(n);
    for (let i = 0; i < 200 && !document.querySelector('.intro .main'); i++) await new Promise((r) => setTimeout(r, 50));
    document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, p = w.you.root.position, f = w.place.field; let t = 1000, big;
    Object.assign(window, { s, w, p, f, worst: 9, slow: 0, times: [] });
    window.boss = () => big ?? (w.place.group.traverse((o) => { if (o.isGroup && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1 && o.children[0]?.isGroup) big = o; }), big);
    // One frame. `at` holds you there, `to` steers you there.
    window.frame = (at, to = at) => { w.safe = 1e9; w.points = 0; w.hearts = 3; for (const q of w.shoal) q.root.visible = false; if (at) { p.set(at[0], at[1], 0); w.you.v.set(0, 0); w.air = 0; } s.steerTo(...to); const from = performance.now(); s.frame(1 / 60, (t += 1 / 60)); times.push(performance.now() - from);
      const b = boss(); if (b && b.position.x > -8) for (const k of [1.6, 0.8, 0, -0.8, -1.5]) { const c = Math.cos(b.rotation.y) < 0 ? -1 : 1, z = b.children[0].rotation.z; worst = Math.min(worst, f.solid(b.position.x + c * Math.cos(z) * k * b.scale.y, b.position.y + Math.sin(z) * k * b.scale.y)); } };
    // Swims ahead of it, until it is at `x`.
    window.lead = (x, y = 0) => { for (let i = 0; i < 60 * 90 && !(boss()?.position.x > x); i++) frame([Math.max(w.level.start[0], (boss()?.position.x ?? -99) + 12), y + Math.sin(i / 90) * 1.5]); };
  }, n);
  const walls = await page.evaluate(() => w.level.walls.map((q) => q.x));
  for (const [i, x] of walls.slice(0, 2).entries()) {
    const before = await page.evaluate((x) => f.solid(x, 0), x);
    await page.evaluate((x) => { lead(x - 7); for (let i = 0; i < 30; i++) frame([boss().position.x + 9, 0]); }, x); await look(`dig-${n}-${i}-in`);
    // In open water it does 3.7.
    const pace = await page.evaluate((x) => { const run = () => { const a = boss().position.x; for (let i = 0; i < 30; i++) frame([a + 12, 0]); return +((boss().position.x - a) * 2).toFixed(1); }; return run(); }, x);
    ok(`${n}: the wall at ${x} slows it down`, pace < 2.6, JSON.stringify(pace));
    await page.evaluate((x) => { lead(x + 14); }, x);
    // The far view back at the hole, without it.
    await page.evaluate((x) => { boss().visible = false; let best = 0, room = -9; for (let y = -8; y < 6; y += 0.25) { const r = f.solid(x, y); if (r > room) [best, room] = [y, r]; } window.hole = [x, best, room]; const keep = boss().position.clone(); for (let i = 0; i < 90; i++) { boss().position.copy(keep); frame([x + 1, best]); } }, x); await look(`dig-${n}-${i}-hole`);
    const r = await page.evaluate((x) => { const keep = boss().position.clone(), [, y, room] = hole; let through = false, side = 1; for (let i = 0; i < 60 * 12 && !through; i++) { boss().position.copy(keep); if (i === 0) frame([x + 13, y]); else frame(undefined, [p.x - 3, y + (y - p.y)]); through = p.x < x - 6 && w.air <= 0; } boss().visible = true; boss().position.copy(keep); return { room: +room.toFixed(2), at: +y.toFixed(1), through, you: [p.x, p.y].map((v) => +v.toFixed(1)) }; }, x);
    ok(`${n}: the wall at ${x} has a hole you can swim through`, before < 0 && r.room > 1 && r.through, JSON.stringify({ before: +before.toFixed(1), ...r }));
  }
  const end = await page.evaluate(() => { times.length = 0; lead(w.level.crystals.find((c) => c.exit).x - 20); const d = w.level.crystals.find((c) => c.exit); times.sort((a, b) => a - b); return { worst: +worst.toFixed(2), exit: +f.solid(d.x, d.y + 3.5).toFixed(2), mid: +times[times.length >> 1].toFixed(1), slow: +times[Math.floor(times.length * 0.99)].toFixed(1), most: +times.at(-1).toFixed(1), draws: inkfish2.stage.renderer.info.render.triangles }; });
  ok(`${n}: its body is never in rock`, end.worst > 0.35, JSON.stringify(end));
  ok(`${n}: the rock around the golden crystal still stands`, end.exit < 0);
}
await close();
