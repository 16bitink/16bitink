// The keyboard in a level and on the ability cards: node dev/bots/keys.mjs. Run `pnpm build` first.
import { open } from './open.mjs';

const { page, close } = await open();
let bad = 0;
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) bad = 1; };
await page.evaluate(() => { inkfish2.play(1); document.querySelector('.intro .main')?.click(); });
await page.waitForTimeout(600);
const at = () => page.evaluate(() => { const p = inkfish2.screen().world.you.root.position; return [p.x, p.y]; });
for (const [key, axis, sign] of [['ArrowRight', 0, 1], ['KeyS', 1, -1], ['ArrowLeft', 0, -1], ['KeyW', 1, 1]]) {
  const from = await at();
  await page.keyboard.down(key);
  await page.waitForTimeout(450);
  await page.keyboard.up(key);
  const to = await at();
  check(`${key} swims`, (to[axis] - from[axis]) * sign > 0.4, (to[axis] - from[axis]).toFixed(1));
}
await page.keyboard.down('KeyD');
await page.keyboard.press('Space');
check('Space dashes', await page.evaluate(() => inkfish2.screen().world.dash > 0));
await page.keyboard.up('KeyD');
const grow = async () => {
  await page.evaluate(() => { const w = inkfish2.screen().world; w.pending = Math.max(1, w.pending); });
  await page.waitForSelector('.evolve .card', { timeout: 6000 });
};
await grow();
await page.waitForTimeout(800);
const focus = () => page.evaluate(() => [...document.querySelectorAll('.evolve .card')].indexOf(document.activeElement));
const first = await focus();
await page.keyboard.press('ArrowRight');
check('arrows go from card to card', (await focus()) === (Math.max(0, first) + 1) % 3, `${first} to ${await focus()}`);
const id = await page.evaluate(() => document.querySelectorAll('.evolve .card')[1].dataset.id);
await page.keyboard.press('2');
await page.waitForTimeout(300);
check('2 picks the second card', await page.evaluate((i) => !document.querySelector('.evolve') && inkfish2.screen().world.own[i] > 0, id), id);
await close();
process.exit(bad);
