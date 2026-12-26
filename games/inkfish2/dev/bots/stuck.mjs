// Stands still: no arrow for a small fish at first, but at once at full size. Then swims only where it points, and must reach what the level asks for. Levels on the command line; SHOTS for pictures.
import { open } from './open.mjs';
const { page, shot, close } = await open();
for (const n of process.argv.slice(2).map(Number)) {
  const r = await page.evaluate((n) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, L = w.level, p = w.you.root.position, g = document.querySelector('.guide'); let t = 1000;
    const step = (x, y) => { for (const q of w.shoal) { q.root.position.set(0, -1e4, 0); q.root.visible = false; } w.safe = 1e9; s.steerTo(x, y); const a = performance.now(); s.frame(1 / 60, (t += 1 / 60)); worst = Math.max(worst, performance.now() - a); }; let worst = 0;
    for (let i = 0; i < 60 * 18; i++) step(...L.start); const early = g.classList.contains('on');
    w.step = L.full; w.you.size = [0.42, 0.56, 0.76, 1, 1.28][L.full - 1]; w.points = [0, 15, 45, 90, 150][L.full - 1]; w.changed();
    worst = 0; for (let i = 0; i < 60; i++) step(...L.start); const came = g.classList.contains('on');
    window.go = (sec) => { const from = document.querySelector('.goal').textContent; let lost = 0;
      for (let i = 0; i < sec * 60; i++) {
        if (document.querySelector('.goal').textContent !== from || document.querySelector('.win')) return { got: document.querySelector('.goal').textContent, sec: Math.round(i / 60), lost };
        if (!g.classList.contains('on')) lost++;
        const a = -Number(g.querySelector('i').style.transform.match(/rotate\((.*)rad/)?.[1] ?? 0);
        step(p.x + Math.cos(a) * 6, p.y + Math.sin(a) * 6);
        if (Math.sin(a) > 0.5 && p.y > L.surface - 2.6 && w.air <= 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
      } return { got: '', at: [p.x.toFixed(1), p.y.toFixed(1)].join(), pic: g.querySelector('img').src.split('/').pop() }; };
    return { early, came, slowestFrame: +worst.toFixed(1), pic: g.querySelector('img').src.split('/').pop() };
  }, n);
  if (process.env.SHOTS) { await page.waitForTimeout(500); await page.evaluate(() => inkfish2.stage.renderer.render(inkfish2.stage.scene, inkfish2.stage.camera)); await shot(`stuck-${n}`); }
  const end = await page.evaluate(() => go(90));
  const ok = !r.early && r.came && end.got; if (!ok) process.exitCode = 1;
  console.log(ok ? 'ok  ' : 'FAIL', n, JSON.stringify({ ...r, ...end }));
}
await close();
