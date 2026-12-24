// Pictures of a leap under every sky, with and without lightning. SIZE=390x844 for a phone.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const tag = process.env.SIZE ? `-${process.env.SIZE}` : '';
for (const [name, n, x, strike] of [['sunset', 1, -17], ['morning', 2, -22], ['night', 3, -15], ['storm', 4, 24], ['strike', 4, 24, true]]) {
  await page.evaluate(([n, x, strike]) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, p = w.you.root.position; let t = 1000;
    const run = (sec, dx, dy) => { for (let i = 0; i < sec * 60; i++) { for (const q of w.shoal) { q.size = 9; q.root.visible = false; } s.steerTo(p.x + dx, p.y + dy); s.frame(1 / 60, (t += 1 / 60)); } };
    w.safe = 1e9; w.you.size = 0.76; w.step = 3; p.set(x, 2.5, 0); if (strike) { for (let i = 0; i < 195; i++) { p.set(x, 2.5, 0); w.you.v.set(0, 0); s.steerTo(p.x + 0.1, p.y); s.frame(1 / 60, (t += 1 / 60)); } p.set(x, 2.5, 0); }
    run(0.25, 2, 5); window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); run(strike ? 0.42 : 0.7, 2, 5); stage.renderer.render(stage.scene, stage.camera);
  }, [n, x, strike]);
  await page.waitForTimeout(350); await shot(`sky-${name}${tag}`);
}
await close();
