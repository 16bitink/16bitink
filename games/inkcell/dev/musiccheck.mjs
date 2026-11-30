// (Vite dev also serves each ?url import as a tiny script: only fetch requests are audio.) Network check of the music: node dev/musiccheck.mjs [port]. Music off must fetch no mp3; on, the theme, then the level's track and bed.
import { chromium } from 'playwright-core';

const port = process.argv[2] ?? '5182';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'] });
const run = async (label, save, steps) => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const tab = await ctx.newPage();
  const mp3 = [];
  tab.on('request', (r) => /\.mp3/.test(r.url()) && r.resourceType() === 'fetch' && mp3.push(r.url().split('/').slice(-2).join('/').split('?')[0]));
  await tab.addInitScript((s) => { if (s) localStorage.setItem('inkcell.save', s); }, save);
  await tab.goto(`http://localhost:${port}/`);
  await tab.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });
  await tab.waitForTimeout(500);
  for (const [name, fn] of steps) {
    await fn(tab);
    await tab.waitForTimeout(2500);
    console.log(label, name, '->', [...new Set(mp3)].join(', ') || '(no mp3)');
  }
  await ctx.close();
};
const click = (sel) => async (t) => t.locator(sel).first().click();
await run('music off', JSON.stringify({ v: 1, sound: true, music: false }), [['menu', click('body')], ['map', click('[data-act=play]')], ['level 1', click('button:has-text("Level 1"), .lvl, [data-act^="level"]')]]);
await run('music on', null, [['menu', click('body')], ['map', click('[data-act=play]')], ['sound card', click('[data-act=sound]')]]);
await run('level 1', null, [['menu', click('body')], ['play', async (t) => { await t.evaluate(() => 0); await t.goto(`http://localhost:${port}/?level=1`); await t.waitForFunction(() => window.__ready === true); await t.mouse.click(600, 400); }]]);
await browser.close();
