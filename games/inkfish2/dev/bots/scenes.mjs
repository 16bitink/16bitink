// Pictures of the set pieces: node scenes.mjs lantern escape giant fry current finish crystal
import { open } from './open.mjs';
const { page, shot, close } = await open();
const go = (n, x, y, size = 1) => page.evaluate(([n, x, y, size]) => { inkfish2.play(n); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.safe = 1e9; w.step = size; w.you.size = [0.42, 0.56, 0.76, 1, 1.28][size - 1]; w.points = [0, 15, 45, 90, 150][size - 1]; w.you.root.position.set(x, y, 0); w.changed(); }, [n, x, y, size]);
const run = (sec, x, y) => page.evaluate(([sec, x, y]) => { const s = inkfish2.screen(); let t = performance.now() / 1000 + 3; for (let i = 0; i < sec * 60; i++) { if (x !== undefined) s.steerTo(x, y); s.frame(1 / 60, (t += 1 / 60)); } }, [sec, x, y]);
const S = {
  async lantern() { await go(7, 11, -9.5, 3); await run(3, 14, -10.6); await run(1.5, 10, -9); },
  async escape() { await go(9, 20, -7, 2); await run(8.5, 60, -9); },
  async giant() { await go(10, 0, -6, 4); await run(7.5, 4, -8); },
  async fry() { await go(2, -12, -17, 1); await run(2, -11, -18.5); await run(1, -14, -15.5); },
  async coral() { await go(2, -24, -5, 1); await run(1.5, -26, -6); },
  async coralfull() { await go(8, -13, -5, 2); await page.evaluate(() => { const w = inkfish2.screen().world; w.level.goal.at.forEach(() => 0); }); for (const [x, y] of [[-41, -17], [33.6, -29], [-39, -31], [1, -38.6], [36, -4]]) { await page.evaluate(([x, y]) => inkfish2.screen().world.you.root.position.set(x, y, 0), [x, y]); await run(0.1); } await page.evaluate(() => inkfish2.screen().world.you.root.position.set(-15, -4.5, 0)); await run(2.5, -14.5, -4.5); },
  async win() { await go(2, -24, -5, 3); await page.evaluate(() => { const w = inkfish2.screen().world; w.pearls[1].taken = true; const at = w.level.goal.at; window.__at = at; }); for (const [x, y] of [[-13.5, -17.5], [27.5, 3], [37, -4.5]]) { await page.evaluate(([x, y]) => inkfish2.screen().world.you.root.position.set(x, y, 0), [x, y]); await run(0.1); } await page.evaluate(() => inkfish2.screen().world.you.root.position.set(-25, -6, 0)); await run(2.5, -25, -6); },
  async stay() { await S.win(); await page.locator('.stay').click(); await run(0.3); },
  async pausemenu() { await go(4, -48, -3, 2); await page.keyboard.press('Escape'); },
  async map() { await page.evaluate(() => inkfish2.toMap()); await page.waitForTimeout(600); },
  async exit() { await go(4, 58.5, -4, 3); await run(1.2, 62, -4.3); },
  async gold() { await go(4, 57, -4, 3); await run(0.6, 57.5, -4); },
  async exitopen() { await go(4, 58.5, -4, 4); await run(0.75, 66, -4.3); },
  async exit9() { await go(9, 165, -10, 2); await run(1.5, 170, -10); },
  async start5() { await go(5, -62, -4.5, 1); await run(0.8, -55, -4.5); },
  async start10() { await go(10, -56, -6, 1); await run(0.8, -50, -6); },
  async current() { await go(4, -16, -9.5, 2); await run(1.4, 0, -9.5); },
  async crystal() { await go(3, 0, -17, 1); await run(1, -4, -17); },
  async mouth() { await go(3, 5, -10.5, 4); await run(0.8, 7, -13); },
  async neck() { await go(7, -19, -27.6, 4); await run(0.5, -14, -28); },
  async finish() { await go(1, -20, -3, 3); await run(0.6, -10, -4); },
};
for (const name of process.argv.slice(2)) { await S[name](); await page.waitForTimeout(350); await shot(`scene-${name}`); }
await close();
