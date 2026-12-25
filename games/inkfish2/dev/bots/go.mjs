// Puts `go(level, step, abilities)` in the page: opens a level with no prey and lets a bot place, steer and dash the player.
export const addGo = (page) => page.evaluate(() => {
  window.go = (n, step = 1, own = {}) => {
    const { stage } = inkfish2; stage.renderer.setAnimationLoop(null); inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, p = w.you.root.position; window.now = 1000;
    w.step = step; w.you.size = w.you.shown = [0.42, 0.56, 0.76, 1][step - 1]; w.points = [0, 15, 45, 90][step - 1]; w.own = { ...w.own, ...own }; for (const q of w.shoal) { q.size = 9; q.root.visible = false; }
    const run = (sec, dx, dy, until) => { for (let i = 0; i < sec * 60; i++) { for (const q of w.shoal) q.size = 9; s.steerTo(p.x + dx, p.y + dy); s.frame(1 / 60, (window.now += 1 / 60)); if (until?.()) return true; } return !until; };
    const dash = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    const draw = () => stage.renderer.render(stage.scene, stage.camera);
    const put = (x, y) => { p.set(x, y, 0); w.you.v.set(0, 0); w.air = 0; w.dash = 0; };
    return { s, w, p, run, dash, draw, put, said: () => document.querySelector('.say, .toast, .hint')?.textContent ?? '' };
  };
});
