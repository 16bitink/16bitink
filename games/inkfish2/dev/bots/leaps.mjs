// Jumps out of the water in the levels named on the command line: the air pearl can be taken, no landing leaves you stranded,
// and the giant neither leaves the water nor bites you in the air. Takes a picture of each leap.
// Not for levels with ice on the water: a fish that keeps steering at a rock stays on the ice (21, 23).
import { open } from './open.mjs';
const { page, shot, close } = await open();
let bad = 0;
const check = (ok, what, more) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', what, JSON.stringify(more)); };
await page.evaluate(() => {
  const { stage } = inkfish2; stage.renderer.setAnimationLoop(null);
  const SIZES = [0.42, 0.56, 0.76, 1, 1.28];
  window.T = 1000;
  window.begin = (n) => { inkfish2.play(n); document.querySelector('.intro .main').click(); return window.W = inkfish2.screen().world; };
  window.put = (x, y, step) => { W.safe = 1e9; W.step = step; W.points = [0, 15, 45, 90, 150][step - 1]; W.pending = 0; W.you.size = SIZES[step - 1]; W.you.root.position.set(x, y, 0); W.you.v.set(0, 0); W.air = W.flop = 0; W.dash = 0; };
  // The fish are kept far away: a bite slows time, and solid ones push you off your aim.
  window.tick = (dx, dy) => { for (const q of [...W.shoal, ...W.predators]) { q.root.position.set(W.you.root.position.x > 0 ? -400 : 400, 0, 0); q.root.visible = false; } const s = inkfish2.screen(), p = W.you.root.position; s.steerTo(p.x + dx, p.y + dy); s.frame(1 / 60, (T += 1 / 60)); document.querySelector('.win .stay')?.click(); if (document.querySelector('.card')) s.pick(document.querySelector('.card').dataset.id); };
  // Wakes this many flowers' worth of water.
  window.fill = (times) => { if (!W.level.rise) return; W.rising = W.level.rise * times; for (let i = 0; i < 60 * 15 && W.rising > 0; i++) tick(0, 0); };
  window.dash = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
});
for (const n of process.argv.slice(2).map(Number)) {
  // Growth 1 to full: the smallest size that reaches the air pearl from right below it.
  const pearl = await page.evaluate((n) => {
    begin(n); const L = W.level, i = L.pearls.findIndex(([, y]) => y > L.surface + (L.rise ?? 0) * 4), [x, y] = L.pearls[i];
    for (let step = 1; step <= L.full; step++) { begin(n); fill(4); put(x, W.level.surface - 4, step); for (let k = 0; k < 15; k++) tick(0, 5); dash(); for (let k = 0; k < 90; k++) tick(0, 5); if (W.pearls[i].taken) return { x, y, step }; }
    return { x, y };
  }, n);
  check(pearl.step, `level ${n}: the pearl in the air can be taken`, pearl);
  // Dropped from the top of the widest leap at every place, steering each way: always back in open water.
  for (const water of n === 18 ? [0, 1, 2, 4] : [0]) {
  const land = await page.evaluate(([n, water]) => {
    begin(n); fill(water); const L = W.level, lost = []; let worst = 0, count = 0, at;
    for (const step of [1, L.full]) for (let x = L.world.left + 4; x < L.world.right - 3; x += 0.5) for (const dx of [-5, 0.01, 5]) {
      if (W.place.field.solid(x, 13.5) < 1) continue; W.leaptFrom.set(...L.start);
      put(x, 13.5, step); W.air = 0.1; let k = 0;
      while (W.air > 0 && k < 900) { tick(dx, 0); k++; }
      for (let j = 0; j < 20; j++) tick(dx, -3);
      const p = W.you.root.position; count++; if (k / 60 > worst) { worst = k / 60; at = [step, x, dx]; }
      if (k >= 900 || W.place.field.solid(p.x, p.y) < 0.2) lost.push([step, x, dx, +p.x.toFixed(1), +p.y.toFixed(1)]);
    }
    return { count, longest: +worst.toFixed(1), at, stranded: lost.length, lost: lost.slice(0, 5) };
  }, [n, water]);
  check(!land.stranded && land.longest < 7, `level ${n}${water ? `, water up ${water}` : ''}: every landing ends in the water`, land);
  }
  if (n === 10) {
    const giant = await page.evaluate(() => {
      begin(10); put(0, 2, 4); W.changed(); let top = -99, bit = 0; const p = W.you.root.position;
      let boss; W.place.group.traverse((o) => { if (o.isGroup && o.scale.x > 2.3 && o.scale.x < 3.2) boss = o; });
      for (let k = 0; k < 60 * 45; k++) { W.safe = 0; const h = W.hearts, air = W.air; if (k % 150 === 0) dash(); tick(k % 400 < 200 ? 1 : -1, p.y > 3 && !W.air ? 5 : 3); if (boss?.visible) top = Math.max(top, boss.position.y); if (air > 0 && W.air > 0 && W.hearts < h) bit++; }
      return { found: !!boss, top: +top.toFixed(2), bit };
    });
    check(giant.found && giant.top < 6.5 && giant.top > -99 && !giant.bit, 'level 10: the giant stays under water and never bites in the air', giant);
  }
  await page.evaluate(([n, x]) => { begin(n); put(x - 3, 2.5, 3); for (let k = 0; k < 15; k++) tick(2, 5); dash(); for (let k = 0; k < 42; k++) tick(2, 5); const { stage } = inkfish2; stage.renderer.render(stage.scene, stage.camera); }, [n, pearl.x]);
  await page.waitForTimeout(350);
  await shot(`leaps-${n}`);
}
await close();
process.exit(bad ? 1 : 0);
