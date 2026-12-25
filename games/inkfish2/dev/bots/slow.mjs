// What a round with friends costs a slow device: the guest's processor runs SLOW (6) times slower. node dev/bots/slow.mjs. Run `pnpm build` first.
// Prints frame times and the functions that take most of them.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ timeout: 20000, channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
setTimeout(() => { console.log('Out of time: run this again.'); process.exit(2); }, 70_000).unref();
async function visit(hash = '') {
  const page = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2);
  if (!hash) await page.evaluate(() => inkfish2.toMap());
  return page;
}
const host = await visit();
await host.click('text=Play with friends');
await host.fill('#party-name', 'Ana');
await host.click('text=Open a room');
const code = await (await host.waitForSelector('.bigcode')).textContent();
const guest = await visit(`#room=${code}`);
await guest.fill('#party-name', 'Ben');
await guest.click('text=Join room');
await guest.waitForSelector('.seats');
await host.click('text="Feast"');
await host.click('text="Start"');
for (const p of [host, guest]) await p.waitForFunction(() => inkfish2.party.match);
await guest.waitForTimeout(3000);
for (const [name, page] of [['guest', guest], ['host', host]]) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.SLOW ?? 6) });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.start');
  const times = await page.evaluate(() => new Promise((done) => { const all = []; let last = performance.now(); const f = (t) => { all.push(t - last); last = t; all.length < 300 && t < start + 6000 ? requestAnimationFrame(f) : done(all.slice(5)); }; const start = last; requestAnimationFrame(f); }));
  const { profile } = await cdp.send('Profiler.stop');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  times.sort((a, b) => a - b);
  const q = (k) => times[Math.floor((times.length - 1) * k)].toFixed(0);
  console.log(name, `middle ${q(0.5)} ms, slowest tenth ${q(0.9)} ms, worst ${q(1)} ms, over 34 ms: ${times.filter((t) => t > 34).length}/${times.length}`);
  const self = new Map();
  profile.samples.forEach((id, i) => self.set(id, (self.get(id) ?? 0) + profile.timeDeltas[i]));
  const by = new Map();
  for (const n of profile.nodes) { const f = n.callFrame, k = `${f.functionName || '?'} ${f.url.split('/').pop().slice(0, 18)}:${f.lineNumber}:${f.columnNumber}`; by.set(k, (by.get(k) ?? 0) + (self.get(n.id) ?? 0)); }
  const all = profile.endTime - profile.startTime;
  console.log([...by].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `  ${((v / all) * 100).toFixed(1)}% ${k}`).join('\n'));
  await cdp.detach();
}
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
process.exit(0);
