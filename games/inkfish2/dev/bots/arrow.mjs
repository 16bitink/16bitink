// The arrow in the levels where you catch animals over the water: it leads to the animals, not to the bubble springs. Run `pnpm build` first. LEVELS=26 picks some.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const ok = (name, good, more = '') => { console.log(good ? 'ok  ' : 'FAIL', name, more); if (!good) process.exitCode = 1; };
/** Follows the arrow for a while, as a player who does nothing else, and leaps when it points up. */
const follow = (seconds) => page.evaluate((s) => new Promise((done) => {
  const w = inkfish2.screen().world;
  const until = performance.now() + s * 1000;
  const pics = new Set();
  let costly = 0, last = performance.now();
  const at = setInterval(() => {
    const now = performance.now();
    costly = Math.max(costly, now - last);
    last = now;
    const g = document.querySelector('.guide.on');
    const p = w.you.root.position;
    w.safe = 9; w.hearts = 3;
    if (g) {
      pics.add(g.querySelector('img').src.split('/').pop().split('-')[0]);
      const a = -Number(/rotate\((.*)rad/.exec(g.querySelector('i').style.transform)[1]);
      inkfish2.screen().steerTo?.(p.x + Math.cos(a) * 8, p.y + Math.sin(a) * 8);
      if (Math.sin(a) > 0.6 && w.level.surface - p.y < 2.5 && w.air <= 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    }
    if (now > until || w.rays >= 1) { clearInterval(at); done({ rays: w.rays, pics: [...pics], costly: Math.round(costly), air: w.air }); }
  }, 50);
}), seconds);
for (const n of (process.env.LEVELS ?? '13,26,38').split(',').map(Number)) {
  await page.evaluate((k) => inkfish2.play(k), n);
  await page.click('.intro button.main');
  await page.evaluate(() => { const w = inkfish2.screen().world; w.step = w.level.full; w.you.size = [0.42, 0.56, 0.76, 1, 1.28][w.step - 1]; w.points = [0, 15, 45, 90, 150][w.step - 1]; });
  await page.waitForTimeout(3500);
  await shot(`arrow-${n}-start`);
  const r = await follow(25);
  await shot(`arrow-${n}-caught`);
  ok(`${n}: the arrow leads to an animal, and following it catches one`, r.rays >= 1 && r.pics.every((p) => p === 'ray'), JSON.stringify(r));
}
await close();
