// The animals over the water: sizes you can eat, sizes you cannot, and one strike of each hunter of the air. Leaves pictures. LEVELS picks some (4,13,26).
import { open } from './open.mjs';
const { page, shot, close } = await open();
const size = process.env.SIZE ?? 'wide';
const ok = (name, good, more = '') => { console.log(good ? 'ok  ' : 'FAIL', name, more); if (!good) process.exitCode = 1; };
await page.evaluate(() => {
  inkfish2.stage.renderer.setAnimationLoop(null);
  window.t = 1000;
  window.start = async (n) => { inkfish2.play(n); for (let i = 0; i < 200 && !document.querySelector('.intro .main'); i++) await new Promise((r) => setTimeout(r, 50)); document.querySelector('.intro .main').click(); window.s = inkfish2.screen(); window.w = s.world; for (const f of w.predators) { f.away = 1e9; f.root.visible = false; } };
  window.all = (kind) => { const out = []; w.place.group.traverse((o) => { if (o.userData.flyer === kind) out.push(o); }); return out; };
  window.tick = (n, at, each = () => false) => { for (let i = 0; i < n; i++) { const q = at?.(); if (q) { w.you.root.position.set(q[0], q[1], 0); w.you.v.set(0, 0); } const p = w.you.root.position; s.steerTo(p.x, p.y); s.frame(1 / 60, (t += 1 / 60)); if (each()) return i / 60; } return -1; };
  window.grow = (step) => { w.step = step; w.you.size = [0.42, 0.56, 0.76, 1, 1.28][step - 1]; w.points = [0, 15, 45, 90, 150][step - 1]; };
  // No small fish in the way, so it hunts you.
  window.alone = () => { for (const f of w.shoal) { f.root.position.set(w.level.start[0], -200, 0); f.root.visible = false; f.caught = null; f.speed = 0; } };
  // Where it has the most room to strike: no rock on either side and no ice.
  window.openWater = (home) => { const S = w.level.surface, f = w.place.field, iced = (x) => (w.level.ice ?? []).some((q) => x > q.from - 1 && x < q.to + 1); let best = home, most = -1; for (let x = home - 12; x <= home + 12; x++) { const room = Math.min(f.solid(x, S - 2), ...[-8, -5, -2, 0, 2, 5, 8].map((d) => (iced(x + d) ? 0 : f.solid(x + d, S)))); if (room > most) [best, most] = [x, room]; } return best; };
  window.draw = () => inkfish2.stage.renderer.render(inkfish2.stage.scene, inkfish2.stage.camera);
  window.msg = () => document.querySelector('.msg')?.textContent ?? '';
});
const look = async (name) => { await page.evaluate(() => { draw(); document.getElementById('app').classList.add('in'); }); await page.waitForTimeout(450); await shot(`fly-${name}-${size}`); };
const spots = { 4: 0, 13: 0, 26: 0 };
for (const n of (process.env.LEVELS ?? Object.keys(spots).join()).split(',').map(Number)) {
  let r = await page.evaluate(async (n) => { await start(n); w.safe = 1e9; tick(30, () => w.level.start); return { meal: all('meal').length, big: all('big').length, raiders: all('raider').length }; }, n);
  ok(`${n}: some are a meal at the smallest size, some are not`, r.meal >= 2 && r.big >= 1 && r.raiders >= 1, JSON.stringify(r));
  await page.evaluate(() => { const q = all('meal')[0]; tick(100, () => [q.position.x - 1.6, w.level.surface - 0.5]); });
  await look(`${n}-meal`);
  await page.evaluate(() => { const q = all('big')[0]; tick(100, () => [q.position.x - 1.6, w.level.surface - 0.5]); });
  await look(`${n}-big`);
  r = await page.evaluate(() => { const q = all('meal')[0]; const at = tick(60, () => { w.air = 1; return [q.position.x, q.position.y]; }, () => !q.visible); w.air = 0; return { at, said: msg(), rays: w.rays }; });
  ok(`${n}: a small one is caught`, r.at >= 0 && r.rays === 1, JSON.stringify(r));
  r = await page.evaluate(() => { const q = all('big')[0]; let saw = ''; const at = tick(300, () => { w.air = 1; return [q.position.x, q.position.y]; }, () => { if (/too big/.test(msg())) saw = msg(); return !q.visible; }); w.air = 0; return { at, said: saw || msg(), rays: w.rays }; });
  ok(`${n}: a big one is not`, r.at < 0 && r.rays === 1 && /too big/.test(r.said), JSON.stringify(r));
  // Leaping into something too big, eight times from each side: never inside its solid part, and always back in the water.
  for (const [kind, name] of [['big', 'a big one'], ['raider', 'the hunter']]) for (const [from, dx, dy, vx, vy] of [['below', 0.1, -2.2, 0, 13], ['above', 0.5, 1.4, 3, -6], ['the front', 2.6, 0, -13, 3]]) {
    r = await page.evaluate(([kind, dx, dy, vx, vy]) => {
      const S = w.level.surface, f = w.place.field, p = w.you.root.position, you = w.you, wait = () => [w.level.start[0], S - 6];
      const room = (q) => Math.min(...[-3, 0, 3].map((d) => Math.min(f.solid(q.position.x + d, S - 1), f.solid(q.position.x + d, q.position.y))));
      // The space between you and it: both are lines with a thickness.
      const gap = (q) => { const { nose, tail, r } = q.userData.solid, side = Math.sign(q.scale.x), wide = Math.abs(q.scale.y), tilt = you.inner.rotation.z; let least = 99;
        for (let i = 0; i <= 12; i++) for (let k = 0; k <= 12; k++) { const a = side * wide * (tail + r + ((nose - tail - 2 * r) * i) / 12), b = you.size * (-1.15 + (2.35 * k) / 12); least = Math.min(least, Math.hypot(q.position.x + a - p.x - you.dir * Math.cos(tilt) * b, q.position.y - p.y - Math.sin(tilt) * b)); }
        return least - r * wide - you.size * 0.5; };
      const out = { leaps: 0, touched: 0, deepest: 0, longest: 0, hearts: 3 };
      for (let n = 0; n < 8; n++) {
        w.hearts = 3; w.safe = 1e9; let q;
        // Growing would stop the game with a question.
        grow(1);
        for (let i = 0; i < 90 && !q; i++) { tick(20, wait, () => { alone(); return false; }); q = all(kind).filter((o) => o.visible && o.userData.mood !== 'strike' && o.position.y > S + 1 && room(o) > 0.8).sort((a, b) => room(b) - room(a))[0]; }
        if (!q) break;
        const side = Math.sign(q.scale.x); let landed = -1, near = 99, struck = () => q.userData.mood === 'strike';
        p.set(q.position.x + side * dx, q.position.y + dy, 0); you.v.set(side * vx, vy); w.air = 0.4; w.flop = 0;
        for (let i = 0; i < 60 * 6 && landed < 0; i++) { alone(); w.points = 0; s.steerTo(p.x, p.y); s.frame(1 / 60, (t += 1 / 60)); if (w.air <= 0 || w.iced) landed = i / 60; else if (q.userData.mood === 'strike') break; else { const g = gap(q); if (g < -0.1) out.why ??= { i, g, you: [p.x, p.y], it: [q.position.x, q.position.y, S], rock: f.solid(p.x, p.y), flop: w.flop, iced: w.iced }; near = Math.min(near, g); } }
        // A strike is meant to go through you: that leap does not count.
        if (landed < 0 && struck()) { w.air = 0; out.struck = (out.struck ?? 0) + 1; continue; }
        out.leaps++; out.touched += near < 0.12 ? 1 : 0; out.deepest = Math.min(out.deepest, near); out.longest = Math.max(out.longest, landed < 0 ? 99 : landed); out.hearts = Math.min(out.hearts, w.hearts);
      }
      return out;
    }, [kind, dx, dy, vx, vy]);
    ok(`${n}: ${name} stops you from ${from}`, r.leaps >= 4 && r.touched >= r.leaps * 0.6 && r.deepest > -0.1 && r.longest < 5 && r.hearts === 3, JSON.stringify(r));
  }
  // Swimming close under the surface where it circles.
  r = await page.evaluate(async (n) => { await start(n); const q = all('raider')[0] ?? (tick(1), all('raider')[0]); const [x, y] = [openWater(w.level.raiders[0]), w.level.surface - 0.7]; window.here = () => [x, y]; w.safe = 0; const lamp = () => all('raider')[0].position; tick(150, here, () => { alone(); return false; }); window.hawk = q; const said = msg(); const at = tick(60 * 20, here, () => { alone(); w.safe = 0; return Math.abs(lamp().y - w.level.surface - 4) > 0.2 && w.hearts === 3 || w.hearts < 3; }); return { at, said, hearts: w.hearts }; }, n);
  ok(`${n}: says what it is, and comes`, r.at >= 0 && r.hearts === 3 && /!/.test(r.said), JSON.stringify(r));
  await page.evaluate(() => tick(10, here, () => { alone(); return false; }));
  await look(`${n}-warn`);
  await page.evaluate(() => { tick(60 * 1, here, () => { alone(); return w.hearts < 3 || (hawk.position.y < w.level.surface + 2.4); }); });
  await look(`${n}-strike1`);
  r = await page.evaluate(() => { const at = tick(120, here, () => { alone(); return w.hearts < 3; }); return { at, hearts: w.hearts }; });
  ok(`${n}: bites who stays`, r.hearts === 2, JSON.stringify(r));
  await look(`${n}-strike2`);
  r = await page.evaluate(() => { w.hearts = 3; const q = hawk, S = w.level.surface; let hurt = false; tick(60 * 12, () => (q.position.y < S + 3.7 ? [here()[0], S - 4.5] : here()), () => { alone(); w.safe = 0; hurt ||= w.hearts < 3; return false; }); return { hurt }; });
  ok(`${n}: diving when it comes is an escape`, !r.hurt, JSON.stringify(r));
  r = await page.evaluate(() => { for (const f of w.shoal) f.root.visible = true; w.safe = 1e9; const f = w.shoal[0]; let gone = false; const S = w.level.surface; for (let i = 0; i < 60 * 15 && !gone; i++) { f.root.position.set(here()[0], S - 0.7, 0); f.caught = null; tick(1, () => [here()[0] - 5, S - 5]); gone = Math.hypot(f.root.position.x - here()[0], f.root.position.y - S) > 4; } return { gone }; });
  ok(`${n}: takes small fish too`, r.gone, JSON.stringify(r));
  r = await page.evaluate(() => { grow(w.level.full); w.safe = 1e9; const q = hawk; tick(60 * 3, () => [here()[0], w.level.surface - 5]); document.querySelector('.stay')?.click(); const at = tick(60, () => { w.air = 1; return [q.position.x - 0.8, q.position.y]; }, () => !q.visible); w.air = 0; return { at, said: msg(), hawk: [q.position.x, q.position.y].map(Math.round), you: [w.you.root.position.x, w.you.root.position.y].map(Math.round) }; });
  ok(`${n}: a meal at full size`, r.at >= 0 && /You ate a/.test(r.said), JSON.stringify(r));
}
await close();
