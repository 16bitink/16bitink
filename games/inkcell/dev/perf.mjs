// Frame-time measurement of a running game: `node dev/perf.mjs '<query>' [warmMs] [measureMs]`.
// The query gets &perf added. VIEW=WxH (default 1440x900), DPR=n (default 2), THROTTLE=n (CPU slowdown),
// TOUCH=1 (phone), PROFILE=1 (prints the top self-time JS functions), SHOT=out.png (screenshot at the end),
// HEADED=1 (a real window). Prints the scene's window.__perf summary as JSON. Dev server must run.
import { chromium } from 'playwright-core';

const [query = '?level=8&bot', warm = '4000', measure = '8000'] = process.argv.slice(2);
const [vw, vh] = (process.env.VIEW ?? '1440x900').split('x').map(Number);
const dpr = Number(process.env.DPR ?? 2);
const throttle = Number(process.env.THROTTLE ?? 1);
const touch = process.env.TOUCH === '1';
const browser = await chromium.launch({ channel: 'chrome', headless: process.env.HEADED !== '1', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
  const tab = await ctx.newPage();
  const errors = [];
  tab.on('pageerror', (e) => errors.push(e.message));
  tab.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const cdp = await ctx.newCDPSession(tab);
  const q = query.includes('?') ? `${query}&perf` : `?${query}&perf`;
  await tab.goto(`http://localhost:5182/${q}`);
  await tab.waitForFunction(() => window.__ready === true && window.__perf, null, { timeout: 30000 });
  const gpu = await tab.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown';
  });
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await tab.waitForTimeout(Number(warm));
  await tab.evaluate(() => window.__perf.reset());
  if (process.env.PROFILE === '1') {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
    await cdp.send('Profiler.start');
  }
  await tab.waitForTimeout(Number(measure));
  const summary = await tab.evaluate(() => window.__perf.summary());
  if (process.env.PROFILE === '1') {
    const { profile } = await cdp.send('Profiler.stop');
    const self = new Map();
    const dt = new Map();
    profile.samples.forEach((id, i) => dt.set(id, (dt.get(id) ?? 0) + (profile.timeDeltas[i] ?? 0)));
    let total = 0;
    for (const n of profile.nodes) {
      const t = (dt.get(n.id) ?? 0) / 1000;
      total += t;
      const f = n.callFrame;
      const key = `${f.functionName || '(anon)'} ${f.url.split('/').slice(-1)[0].split('?')[0]}:${f.lineNumber + 1}`;
      self.set(key, (self.get(key) ?? 0) + t);
    }
    const top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 22);
    console.log(`profile ${total.toFixed(0)} ms over ${measure} ms`);
    for (const [k, t] of top) console.log(`${t.toFixed(0).padStart(6)} ms ${((t / total) * 100).toFixed(1).padStart(5)}%  ${k}`);
  }
  if (process.env.SHOT) await tab.screenshot({ path: process.env.SHOT });
  const { hitches, ...rest } = summary;
  console.log(JSON.stringify({ view: `${vw}x${vh}@${dpr}`, throttle, gpu, ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v])), hitches: hitches.length, worst: hitches.sort((a, b) => b.ms - a.ms).slice(0, 5) }));
  if (errors.length) console.error('errors:\n' + errors.join('\n'));
} finally {
  await browser.close();
}
