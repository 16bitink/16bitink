// Fish in every paint side by side in the real sea: node dev/bots/paints.mjs 1 11 21 (levels). Needs the dev server on 5204.
// COLORS='#0d3fd9 #128a4a' looks at other colours before they join the paints.
import path from 'node:path';
import { chromium } from 'playwright-core';
import { SHOTS } from './open.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
await page.goto(process.env.URL ?? 'http://localhost:5204/', { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.inkfish2, null, { timeout: 30000 });
await page.evaluate(() => inkfish2.ready());
await page.addStyleTag({ content: '.inkfish2 > :not(canvas) { opacity: 0 !important; }' });
for (const n of process.argv.slice(2).map(Number)) {
  await page.evaluate(async ([n, wish]) => {
    const [{ makeFish, pose }, { dyed }, { PAINTS }] = await Promise.all(['/src/engine/fish.ts', '/src/engine/assets.ts', '/src/party/rules.ts'].map((u) => import(u)));
    inkfish2.play(n);
    document.querySelector('.intro .main').click();
    await new Promise((f) => setTimeout(f, 1200));
    const { stage } = inkfish2;
    const w = inkfish2.screen().world;
    stage.renderer.setAnimationLoop(null);
    const colors = wish ? wish.split(' ') : PAINTS.map((p) => p.color);
    const at = stage.camera.position;
    w.you.root.visible = false;
    for (const f of w.food ?? w.prey ?? []) (f.fish ?? f).root && ((f.fish ?? f).root.visible = false);
    ['player', 'skipper', 'icebreaker'].forEach((kind, row) => colors.forEach((c, i) => {
      const f = makeFish(w.you.root.parent, kind, dyed(kind, c), Math.min(0.42, 3.7 / colors.length), c);
      const gap = Math.min(1.95, 16.6 / colors.length);
      f.root.position.set(at.x + (i - (colors.length - 1) / 2) * gap, at.y + 1.5 - row * 1.5, 0);
      pose(f, 0.3);
    }));
    stage.renderer.render(stage.scene, stage.camera);
  }, [n, process.env.COLORS]);
  await page.screenshot({ path: path.join(SHOTS, `paints-${n}.png`) });
}
await browser.close();
