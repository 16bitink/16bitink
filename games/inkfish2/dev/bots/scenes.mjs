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
  async current() { await go(4, -16, -9.5, 2); await run(1.4, 0, -9.5); },
  async crystal() { await go(3, 0, -17, 1); await run(1, -4, -17); },
  async mouth() { await go(3, 5, -10.5, 4); await run(0.8, 7, -13); },
  async neck() { await go(7, -19, -27.6, 4); await run(0.5, -14, -28); },
  async finish() { await go(1, -20, -3, 3); await run(0.6, -10, -4); },
};
for (const name of process.argv.slice(2)) { await S[name](); await page.waitForTimeout(350); await shot(`scene-${name}`); }
await close();
