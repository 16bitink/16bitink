// Puts a big fish at tunnel mouths where it once hung on the rim, holds one direction, and checks that it gets through.
import { open } from './open.mjs';
const { page, close } = await open();
const CASES = [[3, 4, 1.0, -13.7, 0, -1.4], [3, 4, 1.0, -13.7, -0.05, -1], [3, 4, 1.0, -13.7, -0.05, -0.7], [3, 4, 10.2, -14.6, -0.3, -1], [3, 4, 1.0, -13.7, 0, -4.2], [3, 4, 0.6, -13.7, 0, -4.2], [3, 4, 1.5, -13.6, 0, -4.2], [3, 4, 2.4, -13.6, 0, -4.2], [3, 4, 10.2, -14.6, -1.3, -4.6], [3, 4, 9.0, -14.0, 0, -4.6],
  // Level 6, out through the floor of the island cave: an invisible wall held size 3 and up here.
  [6, 3, 25, 1.2, 0, -4], [6, 4, 25, 1.2, 0, -4], [6, 5, 25, 1.2, 1.5, -4], [6, 5, 23, 1, -1.5, -4]];
let bad = 0;
for (const c of CASES) for (const dir of [1, -1, 1, -1]) {
  const r = await page.evaluate(([n, step, x, y, wx, wy, dir]) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, p = w.you.root.position; let t = 1000, wish = '';
    for (const q of w.predators) q.root.position.set(-40, 4, 0);
    w.step = step; const size = [0, 0.55, 0.72, 0.88, 1.0, 1.2][step] ?? 1; w.you.size = window.__size?.(step) ?? size;
    p.set(x, y, 0); w.you.dir = dir; w.safe = 99;
    for (let i = 0; i < 180; i++) { t += 1 / 60; s.steerTo(p.x + wx, p.y + wy); s.frame(1 / 60, t); if (i === 20) wish = [w.wish.x.toFixed(1), w.wish.y.toFixed(1)].join(); }
    return { wish, size: w.you.size, end: [p.x.toFixed(1), p.y.toFixed(1)].join(), fell: +(y - p.y).toFixed(1) };
  }, [...c, dir]);
  const ok = r.fell > 2; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'STUCK', c.join(), 'facing', dir, JSON.stringify(r));
}
await close();
process.exit(bad ? 1 : 0);
