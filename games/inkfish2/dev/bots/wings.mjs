// Close-ups of the flying animals: each at four moments of its wing beat, as the player sees it. Leaves wings.png in SHOTS.
import { open } from './open.mjs';
const { page, shot, close } = await open();
const urls = await page.evaluate(() => {
  const { stage } = inkfish2; stage.renderer.setAnimationLoop(null);
  const out = [];
  for (const n of [4, 13, 26]) for (const kind of ['meal', 'raider']) {
    inkfish2.play(n); document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world; let t = 1000; const run = (k) => { for (let i = 0; i < k; i++) { w.safe = 99; w.you.root.position.set(...w.level.start, 0); s.frame(1 / 60, (t += 1 / 60)); } };
    run(40);
    for (let i = 0; i < 4; i++) {
      run(13); const found = []; w.place.group.traverse((o) => { if (o.userData.flyer === kind) found.push(o); });
      const q = found[found.length > 1 ? 1 : 0], c = stage.camera, wide = Math.abs(q.scale.y);
      stage.look(q.position.x, q.position.y + 0.7, (wide * 1.3) / (2 * Math.tan(Math.PI / 12)), 1); c.lookAt(q.position.x, q.position.y, 0); c.updateMatrixWorld();
      stage.renderer.render(stage.scene, c);
      const src = stage.renderer.domElement, side = src.height, v = document.createElement('canvas'); v.width = v.height = 320;
      v.getContext('2d').drawImage(src, (src.width - side) / 2, 0, side, side, 0, 0, 320, 320); out.push(v.toDataURL());
    }
  }
  return out;
});
await page.setViewportSize({ width: 1280, height: 1920 });
await page.setContent(`<body style="margin:0;font-size:0">${urls.map((u) => `<img src="${u}">`).join('')}`);
await shot('wings'); await close();
