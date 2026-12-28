// Looks at the characters of the story from all sides, in the light of the open sea. Needs `pnpm dev` (URL=http://localhost:5204). SHOTS=<folder>. Names as arguments, or all of them.
import { chromium } from 'playwright-core';
const URL = process.env.URL ?? 'http://localhost:5204';
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['npc_shelly', 'npc_moss', 'npc_pebble', 'npc_tock', 'item_horn', 'item_seed', 'item_pipe', 'item_hand'];
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 60000).unref();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 620 } });
page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 600)));
await page.goto(`${URL}/?sea`, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.inkfish2?.screen()?.ready, null, { timeout: 30000 });
for (const name of names) {
  await page.evaluate(async (name) => {
    const { makeFigure, loadPictures } = inkfish2;
    await loadPictures([`fig_${name}`, `fig_${name}_n`]);
    const w = inkfish2.screen().world;
    window.shown?.forEach((f) => f.root.parent.removeFromParent());
    const p = w.you.root.position;
    const yaws = name.startsWith('item') ? [-0.8, -0.3, 0.2] : [-0.55, -1.2, -2.5];
    window.shown = yaws.map((yaw, i) => {
      const f = makeFigure(name, { value: 0.9 });
      const holder = w.you.root.clone(false); holder.clear(); holder.scale.setScalar(3.6); holder.rotation.set(0, 0, 0); holder.visible = true;
      f.root.rotation.y = yaw; holder.add(f.root); w.place.group.add(holder);
      f.at = i; f.holder = holder; f.yaw = yaw; return f;
    });
    const tick = () => { if (window.shown?.[0]?.name !== undefined) return; const q = w.you.root.position; w.you.root.visible = false; w.safe = 1; for (const f of window.shown) { f.holder.position.set(q.x + (f.at - 1) * 6.4, q.y - (name.startsWith('item') ? 0 : 1.9), 2.2); f.step(0.016, performance.now() / 1000, { x: q.x, y: q.y + 1, z: 0 }, 1); f.root.rotation.y = f.yaw; } requestAnimationFrame(tick); };
    if (!window.ticking) { window.ticking = true; tick(); }
  }, name);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${process.env.SHOTS ?? 'dev/shots'}/fig-${name}.png` });
}
await browser.close();
process.exit(0);
