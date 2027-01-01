// Voices in a room, with Chrome's pretend microphone that beeps once a second: node dev/bots/voice.mjs. Run `pnpm build` first.
// Measures the sound that really arrives at every friend. SIZE=390x844 TOUCH=1 for a phone.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { SHOTS } from './open.mjs';
import { joinRoom, openRoom, start } from './room.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--use-fake-device-for-media-stream', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const problems = [];
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) problems.push(name); };
async function finish(code = problems.length ? 1 : 0) {
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 2000))]);
  console.log(problems.length ? `PROBLEMS: ${problems.join(', ')}` : 'all ok');
  process.exit(code);
}
process.on('unhandledRejection', (e) => { console.log('STOPPED', String(e).slice(0, 700)); process.exit(1); });
setTimeout(() => { console.log('out of time'); process.exit(2); }, 75_000).unref();
const [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number);
async function visit(hash = '', mic = true) {
  const ctx = await browser.newContext({ viewport: { width, height }, permissions: mic ? ['microphone'] : [], ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  const page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => problems.push(`page error ${e.message}`));
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && /inkfish2/.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 300)));
  await page.addInitScript(() => {
    window.pcs = []; window.mics = [];
    window.RTCPeerConnection = class extends RTCPeerConnection { constructor(...a) { super(...a); window.pcs.push(this); } };
    const get = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = async function (...a) { const s = await get.apply(this, a); window.mics.push(s); return s; };
    // The host hears its friends through a mixer, which the statistics leave out: listen at its way to the loudspeaker.
    const link = AudioNode.prototype.connect, source = AudioContext.prototype.createMediaStreamSource;
    const taps = new Map(); let mixed = 0;
    AudioNode.prototype.connect = function (to, ...a) { if (to instanceof AudioDestinationNode) { const t = this.context.createAnalyser(); link.call(this, t); taps.set(this.context, t); } return link.call(this, to, ...a); };
    AudioContext.prototype.createMediaStreamSource = function (...a) { if (!this.tapped) { this.tapped = true; const b = new Float32Array(2048); setInterval(() => { taps.get(this).getFloatTimeDomainData(b); mixed += (b.reduce((x, v) => x + v * v, 0) / 2048) * 0.05; }, 50); } return source.apply(this, a); };
    /** All sound that came in so far. */
    window.energy = async () => { let sum = mixed; for (const pc of window.pcs) if (pc.connectionState !== 'closed') (await pc.getStats()).forEach((r) => { if (r.type === 'inbound-rtp' && r.kind === 'audio') sum += r.totalAudioEnergy ?? 0; }); return sum; };
  });
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  if (!hash) await page.evaluate(() => inkfish2.toMap());
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(SHOTS, `voice-${name}.png`) });
/** How much sound comes to each page in the next seconds. */
async function heard(pages, ms = 2300) {
  const a = await Promise.all(pages.map((p) => p.evaluate(() => energy())));
  await pages[0].waitForTimeout(ms);
  const b = await Promise.all(pages.map((p) => p.evaluate(() => energy())));
  return b.map((v, i) => Number((v - a[i]).toFixed(5)));
}
const LOUD = 0.0005;
const host = await visit();
const code = await openRoom(host, 'Ana', 'Hunger Games');
const join = async (name, mic) => { const p = await visit(`#room=${code}`, mic); await joinRoom(p, name); return p; };
const [ben, cy] = await Promise.all([join('Ben'), join('Cy', process.env.BLOCK ? false : true)]);
const all = [host, ben, cy];
await host.waitForFunction(() => document.querySelectorAll('.seats img').length === 3);
check('nobody is asked for a microphone before pressing', (await Promise.all(all.map((p) => p.evaluate(() => mics.length)))).every((n) => n === 0));
let e = await heard(all, 1000);
check('it is silent at first', e.every((v) => v < LOUD), JSON.stringify(e));
await ben.click('.corner .mic');
await host.waitForSelector('.seats .speech');
await ben.waitForTimeout(900);
e = await heard(all);
check('Cy hears Ben, Ben does not hear himself', e[2] > LOUD && e[1] < LOUD, JSON.stringify(e));
check('the host gets Ben', e[0] > LOUD);
await Promise.all([shot(host, 'room'), shot(cy, 'room-guest')]);
await cy.click('.corner .speaker');
await cy.click('.soundbox >> text=Mute Ben');
await cy.waitForTimeout(700);
e = await heard(all);
check('muted for Cy only', e[2] < LOUD && e[0] > LOUD, JSON.stringify(e));
if (process.env.BLOCK) {
  await cy.keyboard.press('Escape');
  await cy.click('.corner .mic');
  const why = await cy.waitForSelector('text=/blocks/', { timeout: 5000 }).then((n) => n.textContent(), () => '');
  check('a blocked microphone is explained', why !== '', why);
  await shot(cy, 'blocked');
}
await host.click('.corner .mic');
await host.waitForTimeout(900);
e = await heard(all);
check('both hear the host', e[1] > LOUD && e[2] > LOUD, JSON.stringify(e));
await start(host, all);
for (const p of all) await p.waitForFunction(() => inkfish2.party.match, null, { timeout: 20000 });
const seen = await cy.waitForSelector('.ranks .speech.talks', { timeout: 6000 }).then(() => true, () => false);
check('the ranking shows who talks', seen);
await host.waitForTimeout(1200);
await Promise.all(all.map((p, i) => shot(p, `round-${i}`)));
e = await heard(all);
check('voices go on in the round', e[1] > LOUD && e[2] > LOUD, JSON.stringify(e));
await host.click('.play .mic', { force: true });
await host.waitForTimeout(600);
check('the host turns off its microphone', await host.evaluate(() => mics.every((s) => s.getTracks().every((t) => t.readyState === 'ended'))));
e = await heard(all);
check('nothing is left for Ben and Cy to hear', e[1] < LOUD && e[2] < LOUD, JSON.stringify(e));
await ben.keyboard.press('v');
await ben.waitForTimeout(400);
check('V turns it off too', await ben.evaluate(() => mics.at(-1).getTracks().every((t) => t.readyState === 'ended')));
e = await heard(all, 1300);
check('the host hears nobody now', e[0] < LOUD, JSON.stringify(e));
await ben.keyboard.press('v');
await ben.waitForFunction(() => document.querySelector('.play .mic').classList.contains('lit'));
await host.click('.play .pause');
await host.waitForTimeout(300);
await shot(host, 'menu');
e = await heard([host], 1500);
check('the host hears Ben again', e[0] > LOUD, JSON.stringify(e));
const friends = host.locator('.paused .volume', { hasText: 'Friends' }).locator('input');
const full = e[0];
await friends.fill('10');
await host.waitForTimeout(400);
e = await heard([host], 1500);
check('half way down friends are quieter, and still there', e[0] < full * 0.5 && e[0] > 0, JSON.stringify([full, e[0]]));
await friends.fill('0');
await host.waitForTimeout(500);
e = await heard([host], 1500);
check('friends at nothing is silent', e[0] < LOUD / 10, JSON.stringify(e));
check('the game itself is not', await host.evaluate(() => !inkfish2.sound.silent && inkfish2.sound.volumes.music === 1));
console.log('frames', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => Math.round(inkfish2.stage.fps()))))));
await host.click('.paused >> text="Leave the round"');
await host.click('.codechip');
await host.click('text="Leave the room"');
await ben.waitForSelector('.note.bad');
check('leaving the room turns the microphone off', await ben.evaluate(() => mics.every((s) => s.getTracks().every((t) => t.readyState === 'ended'))));
await finish();
