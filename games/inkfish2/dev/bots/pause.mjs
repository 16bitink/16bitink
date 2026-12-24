// Pictures of the pause menu in the levels named. SIZE=390x844 or 844x390 for a phone.
import { open } from './open.mjs';
const { page, shot, close } = await open();
for (const n of process.argv.length > 2 ? process.argv.slice(2).map(Number) : [8]) {
await page.evaluate((n) => { inkfish2.play(n); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.own = { ...w.own, speed: 2, jaws: 1, glow: 1 }; w.pearls[1].taken = true; w.changed(); }, n);
await page.waitForTimeout(700);
await shot(`pause-off-${n}-${process.env.SIZE ?? 'wide'}`);
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await shot(`pause-${n}-${process.env.SIZE ?? 'wide'}`);
}
await close();
