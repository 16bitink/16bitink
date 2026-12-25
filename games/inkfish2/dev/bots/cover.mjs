// Pictures without buttons, for the cover and the icon: node dev/bots/cover.mjs 3 5 12. SIZE=2400x1350 for sharp ones, ALONE=1 leaves out the small fish.
import { open } from './open.mjs';
const { page, shot, close } = await open();
await page.addStyleTag({ content: '.inkfish2 > :not(canvas) { opacity: 0 !important; }' });
for (const n of process.argv.slice(2).map(Number)) {
  await page.evaluate(([n, alone]) => {
    inkfish2.play(n);
    document.querySelector('.intro .main').click();
    const w = inkfish2.screen().world;
    w.safe = 1e9;
    w.you.size *= 1.6;
    if (alone) for (const f of w.food ?? w.prey ?? []) f.pos?.set?.(999, 999);
  }, [n, Boolean(process.env.ALONE)]);
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(500); await shot(`cover-${n}-${i}`); }
}
await close();
