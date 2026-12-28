// A saved fish wakes up in the last region while that region's pictures are slow to come: no errors meanwhile, and then the sea is there. Run `pnpm build` first.
import { open } from './open.mjs';
let errors = 0;
const { page, shot, close } = await open(async (p) => {
  p.on('pageerror', () => errors++);
  await p.addInitScript(() => localStorage.setItem('inkfish2:sea', JSON.stringify({ version: 2, points: 3100, step: 6, home: 17 })));
  await p.route(/\/city[^/]*\.webp/, async (r) => { await new Promise((d) => setTimeout(d, 4000)); await r.continue(); });
});
setTimeout(() => { console.log('Out of time.'); process.exit(2); }, 60000).unref();
await page.evaluate(() => inkfish2.toSea());
await page.waitForTimeout(1000);
const early = await page.evaluate(() => inkfish2.screen().ready);
const came = await page.waitForFunction(() => inkfish2.screen().ready, null, { timeout: 30000 }).then(() => true, () => false);
await page.waitForTimeout(1000);
await shot('sea-wake');
const ok = !early && came && errors === 0;
console.log(ok ? 'all ok' : 'PROBLEM', JSON.stringify({ readyTooEarly: early, came, errors }));
await Promise.race([close(), new Promise((r) => setTimeout(r, 3000))]);
process.exit(ok ? 0 : 1);
