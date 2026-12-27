// The fish stops when the keys are let go, whatever else happens: node dev/bots/held.mjs. Run `pnpm build` first.
import { open } from './open.mjs';

const { page, close } = await open();
await page.evaluate(() => { inkfish2.play(1); document.querySelector('.intro .main')?.click(); });
await page.waitForTimeout(600);
let bad = 0;
const wish = () => page.evaluate(() => { const { x, y } = inkfish2.screen().world.wish; return Math.hypot(x, y); });
async function check(name, moving) {
  await page.waitForTimeout(150);
  const w = await wish();
  const ok = w > 0.1 === moving;
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', name, w.toFixed(2));
}
const lost = (code) => page.evaluate((c) => window.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })), code);
const k = page.keyboard;
const m = page.mouse;

await k.down('ArrowRight');
await check('a held key swims', true);
await k.up('ArrowRight');
await check('let go and the fish stops', false);
await m.move(900, 300);
await check('the first sign of a resting mouse does not steer', false);
for (let i = 1; i <= 30; i++) { await m.move(900 + i * 2, 300); await page.waitForTimeout(40); }
await check('a slowly drifting mouse does not steer', false);
await k.down('KeyD');
for (let i = 0; i < 6; i++) await m.move(400 + i * 40, 200);
await k.up('KeyD');
await m.move(602, 200);
await check('a mouse pushed while a key is held does not steer afterwards', false);
// On a Mac the release of a key never comes while Cmd is down.
await lost('KeyA');
await check('a key is held', true);
await k.down('Meta');
await k.up('Meta');
await check('Cmd does not leave a key stuck', false);
await lost('KeyA');
await m.click(700, 300, { button: 'right' });
await k.press('ArrowUp');
await check('the right-click menu does not leave a key stuck', false);
await k.down('KeyW');
await k.up('KeyW');
await m.move(300, 300);
for (let i = 0; i < 10; i++) await m.move(300 + i * 40, 300);
await check('a mouse moved on purpose steers', true);
await close();
process.exit(bad ? 1 : 0);
