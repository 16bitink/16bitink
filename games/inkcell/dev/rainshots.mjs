// Rain screenshots (dev server must run): `node dev/rainshots.mjs [outPrefix]`. VIEW=WxH, TOUCH=1 for phones, DPR=n.
// Plays level 5 with the bot and shoots the telegraph, the crest on screen and the pollen it left.
import { chromium } from 'playwright-core';

const [prefix = 'dev/shots/rain'] = process.argv.slice(2);
const [vw, vh] = (process.env.VIEW ?? '1440x900').split('x').map(Number);
const touch = process.env.TOUCH === '1';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] });
try {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: Number(process.env.DPR ?? 1), hasTouch: touch, isMobile: touch });
  const tab = await ctx.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await tab.goto('http://localhost:5182/?level=5&bot&perf');
  await tab.waitForFunction(() => window.__ready === true && window.__perf, null, { timeout: 30000 });
  const view = () => tab.evaluate(() => {
    const v = window.__perf.scene.o.sim.view;
    const r = v.rain;
    const p = v.player;
    return { t: v.t, phase: r?.phase ?? null, warn: r?.warn ?? 0, past: r && r.phase === 'crest' ? r.r - Math.hypot(p.x - r.cx, p.y - r.cy) : null, band: r?.band ?? 0, vr: v.viewRadius, pollen: v.food.filter((f) => f.kind === 'pollen').length };
  });
  const until = async (ok, ms = 60000) => {
    const end = Date.now() + ms;
    for (;;) {
      const v = await view();
      if (ok(v)) return v;
      if (Date.now() > end) throw new Error('timeout ' + JSON.stringify(v));
      await tab.waitForTimeout(40);
    }
  };
  const tag = process.env.TAG ?? '';
  console.log('warn', await until((v) => v.phase === 'warn' && v.warn > 0.75));
  await tab.screenshot({ path: `${prefix}-telegraph${tag}.png` });
  console.log('crest', await until((v) => v.phase === 'crest' && v.past !== null && v.past > -v.vr * 0.35));
  await tab.screenshot({ path: `${prefix}-crest${tag}.png` });
  console.log('after', await until((v) => v.phase === 'crest' && v.past !== null && v.past > v.vr * 0.9));
  await tab.waitForTimeout(500);
  await tab.screenshot({ path: `${prefix}-pollen${tag}.png` });
  if (errors.length) console.error('log:\n' + errors.join('\n'));
} finally {
  await browser.close();
}
