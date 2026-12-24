// Pictures of the set pieces: node scenes.mjs lantern escape giant fry current finish crystal
import { open } from './open.mjs';
const { page, shot, close } = await open();
const go = (n, x, y, size = 1) => page.evaluate(([n, x, y, size]) => { inkfish2.play(n); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.safe = 1e9; w.step = size; w.you.size = [0.42, 0.56, 0.76, 1, 1.28][size - 1]; w.points = [0, 15, 45, 90, 150][size - 1]; w.you.root.position.set(x, y, 0); w.changed(); }, [n, x, y, size]);
const run = (sec, x, y) => page.evaluate(([sec, x, y]) => { const s = inkfish2.screen(); let t = performance.now() / 1000 + 3; for (let i = 0; i < sec * 60; i++) { if (x !== undefined) s.steerTo(x, y); s.frame(1 / 60, (t += 1 / 60)); } }, [sec, x, y]);
const S = {
  async f11() { await go(11, -26, -2, 1); await run(1.6, -12, -3); },
  async trunk() { await go(11, -10, -4, 3); await run(1.2, 0, -4); },
  async rootleap() { await go(11, 24, 1, 2); await run(0.5, 26, 6); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))); await run(0.55, 36, 14); },
  async lily() { await go(12, 36, -1, 3); await run(1.6, 38, -4); },
  async f12() { await go(12, -12, 2, 2); await run(1.5, -6, 1); },
  async spring() { await go(13, -34, -2, 2); await run(1, -34, -3); },
  async fly() { await go(13, -30, 2, 3); await run(1.35, -30, 14); },
  async over() { await go(13, 1.6, 2, 3); await run(1.4, 9, 9); },
  async jaw2() { await go(12, 4, -1, 1); await page.evaluate(() => { const w = inkfish2.screen().world; w.safe = 0; }); await run(0.7, 9, -1.6); },
  // Close-ups with the mouth wide open: you, and a hunter.
  async mouths2() { await go(12, 0, 2, 3); await page.evaluate(() => { const { stage } = inkfish2; const s = inkfish2.screen(), w = s.world; stage.renderer.setAnimationLoop(null); const h = w.predators[0]; h.root.position.set(5.6, 2, 0); h.dir = -1; h.yaw = Math.PI + 0.22; for (let i = 0; i < 20; i++) { w.you.v.set(0, 0); s.steerTo(0.2, 2); s.frame(1 / 60, 50 + i / 60); w.you.root.position.set(0, 2, 0); h.root.position.set(5.4, 2, 0); } w.you.gape.value = h.gape.value = 1; stage.look(2.6, 2.6, 9, 1); stage.renderer.render(stage.scene, stage.camera); }); },
  async dusk() { await go(12, -20, 2, 3); await run(0.4, -20, 9); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))); await run(0.6, -16, 14); },
  async cards2() { await go(11, -20, -2, 1); await page.evaluate(() => { const w = inkfish2.screen().world; w.step = 2; w.pending = 1; w.changed(); }); await run(0.3); await page.waitForTimeout(600); },
  async map2() { await page.evaluate(() => { inkfish2.toMap(1); document.querySelector('.test')?.click(); inkfish2.toMap(2); }); await page.waitForTimeout(1200); },
  async door() { await page.evaluate(() => { inkfish2.toMap(1); document.querySelector('.test')?.click(); }); await page.evaluate(() => { for (let i = 0; i < 9; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); }); await page.waitForTimeout(3500); },
  async lantern() { await go(7, 11, -9.5, 3); await run(3, 14, -10.6); await run(1.5, 10, -9); },
  async escape() { await go(9, 20, -7, 2); await run(8.5, 60, -9); },
  async giant() { await go(10, 0, -6, 4); await run(7.5, 4, -8); },
  async fry() { await go(2, -12, -17, 1); await run(2, -11, -18.5); await run(1, -14, -15.5); },
  async coral() { await go(2, -24, -5, 1); await run(1.5, -26, -6); },
  async coralfull() { await go(8, -13, -5, 2); await page.evaluate(() => { const w = inkfish2.screen().world; w.level.goal.at.forEach(() => 0); }); for (const [x, y] of [[-41, -17], [33.6, -29], [-39, -31], [1, -38.6], [36, -4]]) { await page.evaluate(([x, y]) => inkfish2.screen().world.you.root.position.set(x, y, 0), [x, y]); await run(0.1); } await page.evaluate(() => inkfish2.screen().world.you.root.position.set(-15, -4.5, 0)); await run(2.5, -14.5, -4.5); },
  async win() { await go(2, -24, -5, 3); await page.evaluate(() => { const w = inkfish2.screen().world; w.pearls[1].taken = true; const at = w.level.goal.at; window.__at = at; }); for (const [x, y] of [[-13.5, -17.5], [27.5, 3], [37, -4.5]]) { await page.evaluate(([x, y]) => inkfish2.screen().world.you.root.position.set(x, y, 0), [x, y]); await run(0.1); } await page.evaluate(() => inkfish2.screen().world.you.root.position.set(-25, -6, 0)); await run(2.5, -25, -6); },
  async stay() { await S.win(); await page.locator('.stay').click(); await run(0.3); },
  async pausemenu() { await go(4, -48, -3, 2); await page.keyboard.press('Escape'); },
  async map2end() { await S.map2(); await page.evaluate(() => { for (let i = 0; i < 9; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' })); }); await page.waitForTimeout(2500); },
  async map() { await page.evaluate(() => inkfish2.toMap()); await page.waitForTimeout(600); },
  async exit() { await go(4, 58.5, -4, 3); await run(1.2, 62, -4.3); },
  async gold() { await go(4, 57, -4, 3); await run(0.6, 57.5, -4); },
  async exitopen() { await go(4, 58.5, -4, 4); await run(0.75, 66, -4.3); },
  async exit9() { await go(9, 165, -10, 2); await run(1.5, 170, -10); },
  async start5() { await go(5, -62, -4.5, 1); await run(0.8, -55, -4.5); },
  async start10() { await go(10, -56, -6, 1); await run(0.8, -50, -6); },
  async current() { await go(4, -16, -9.5, 2); await run(1.4, 0, -9.5); },
  async crystal() { await go(3, 0, -17, 1); await run(1, -4, -17); },
  // Root eels: eyes in the hole, then the strike.
  async eelwarn() { await go(14, -14, -7.5, 2); await page.evaluate(() => { inkfish2.screen().world.safe = 0; }); await run(1.35, -14.4, -7.5); },
  async eelbite() { await go(14, -14, -5.5, 2); await page.evaluate(() => { inkfish2.screen().world.safe = 0; }); await run(1.85, -14, -5.5); },
  async trunk15() { await go(15, 0, -3, 3); await run(1.6, 0, -13); },
  async heart() { await go(15, -3.8, -39, 4); await run(1.2, -3.9, -47); },
  async night16() { await go(16, -9, -3, 2); await page.evaluate(() => { inkfish2.screen().world.safe = 0; }); await run(1.2, -9.5, -3); },
  async maze() { await go(17, 46, -2, 4); await run(1.2, 42.2, -2); },
  async flood0() { await go(18, 2, -14, 2); await run(1, 6, -13); },
  async flood4() { await go(18, 2, -14, 3); for (const [x, y] of [[-4, -19.8], [29, -13], [-31, -9.5], [50, -6]]) { await page.evaluate(([x, y]) => inkfish2.screen().world.you.root.position.set(x, y, 0), [x, y]); await run(3.4); } await page.evaluate(() => inkfish2.screen().world.you.root.position.set(40, 3, 0)); await run(1.5, 44, 4); },
  async chase19() { await go(19, 24, 1, 2); await run(11, 29, 1); },
  async old() { await go(20, 8, -3, 4); await page.evaluate(() => { inkfish2.screen().world.safe = 1e9; }); await run(4.2, 8.5, -3); },
  async old2() { await go(20, 8, -3, 4); await run(4.86, 8.5, -3); },
  async moonleap() { await go(20, 22, 2, 4); await run(0.4, 24, 9); await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }))); await run(0.6, 26, 14); },
  async mouth() { await go(3, 5, -10.5, 4); await run(0.8, 7, -13); },
  async neck() { await go(7, -19, -27.6, 4); await run(0.5, -14, -28); },
  async finish() { await go(1, -20, -3, 3); await run(0.6, -10, -4); },
};
for (const name of process.argv.slice(2)) { await S[name](); await page.waitForTimeout(350); await shot(`scene-${name}`); }
await close();
