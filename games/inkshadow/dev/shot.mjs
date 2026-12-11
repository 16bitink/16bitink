// Dev screenshot of a running game: `node dev/shot.mjs '<query>' out.png [waitMs] [js-to-eval-before-shot]`.
// VIEW=WxH sets the window, TOUCH=1 emulates a phone (touch + mobile UA). Dev server must run.
import { chromium } from 'playwright-core';

const [query = '?level=1', out = 'dev/shots/shot.png', wait = '3000', js] = process.argv.slice(2);
const [vw, vh] = (process.env.VIEW ?? '1440x900').split('x').map(Number);
const touch = process.env.TOUCH === '1';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
try {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const tab = await ctx.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => (m.type() === 'error' || m.text().startsWith('[track]')) && errors.push(m.text()));
  tab.on('dialog', (d) => d.dismiss());
  await tab.goto(`http://localhost:${process.env.PORT ?? 5185}/${query}`);
  await tab.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  // SERIES=a,b,c: extra shots at those ms after the first, saved as out-1.png, out-2.png…
  const series = (process.env.SERIES ?? '').split(',').filter(Boolean).map(Number);
  await tab.waitForTimeout(Number(wait));
  if (js) console.log('eval:', JSON.stringify(await tab.evaluate(js)));
  await tab.screenshot({ path: out });
  let at = 0;
  for (const [i, ms] of series.entries()) {
    await tab.waitForTimeout(ms - at);
    at = ms;
    if (js) console.log(`eval ${i + 1}:`, JSON.stringify(await tab.evaluate(js)));
    await tab.screenshot({ path: out.replace(/\.png$/, `-${i + 1}.png`) });
  }
  if (errors.length) console.error('log:\n' + errors.join('\n'));
  console.log(`saved ${out}`);
} finally {
  await browser.close();
}
