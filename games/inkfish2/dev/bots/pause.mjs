// Pictures of the pause menu. SIZE=390x844 or 844x390 for a phone.
import { open } from './open.mjs';
const { page, shot, close } = await open();
await page.evaluate(() => { inkfish2.play(8); document.querySelector('.intro .main').click(); const w = inkfish2.screen().world; w.own = { ...w.own, speed: 2, jaws: 1, glow: 1 }; w.pearls[1].taken = true; w.changed(); });
await page.waitForTimeout(700);
await shot(`pause-off-${process.env.SIZE ?? 'wide'}`);
await page.keyboard.press('Escape'); await page.waitForTimeout(400);
await shot(`pause-${process.env.SIZE ?? 'wide'}`);
await close();
