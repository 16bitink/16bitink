// Films real play for a listing or a page. Run `pnpm build` first, then:
//   OUT=/some/folder node dev/bots/clip.mjs party   a round with friends as the two best of them see it (PLAYERS=5 WARM=20 SECONDS=30 MODE=Feast MAP="Coral Bowl")
//   OUT=/some/folder node dev/bots/clip.mjs solo 1 2   levels played by a small bot, stepped frame by frame (SECONDS=14)
// Leaves numbered pictures in a folder per view; the party's have a list.txt with the time of each one for ffmpeg's concat.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const { OUT, MODE = 'Feast', MAP } = process.env;
if (!OUT) throw new Error('OUT names the folder for the pictures');
const [what, ...levels] = process.argv.slice(2);
const N = Number(process.env.PLAYERS ?? 5);
const SECONDS = Number(process.env.SECONDS ?? (what === 'party' ? 30 : 14));
const NAMES = ['Mia', 'Leo', 'Kai', 'Zoe', 'Sam', 'Ivy'];
const FPS = 30;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const server = await preview({ root, logLevel: 'error', preview: { port: 0, host: '127.0.0.1' } });
const base = `http://127.0.0.1:${server.httpServer.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
setTimeout(() => { console.log('Out of time. Run this again.'); process.exit(2); }, 150_000 + SECONDS * 1000).unref();

async function visit(width, height, hash = '') {
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  await page.goto(base + hash, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  return page;
}

/** Swims to the nearest thing it can eat, away from bigger friends, and takes power-ups on the way. */
const eat = (page) => page.evaluate(() => {
  window.eater = setInterval(() => {
    const m = inkfish2.party.match;
    if (!m || m.covered) return;
    const { world: w } = m;
    const p = w.you.root.position;
    const { solid } = w.place.field;
    const far = (q) => Math.hypot(q.x - p.x, q.y - p.y);
    const open = (q) => [1, 2, 3, 4, 5, 6, 7].every((i) => solid(p.x + ((q.x - p.x) * i) / 8, p.y + ((q.y - p.y) * i) / 8) > 0.3);
    const friends = [...m.friends.values()].filter((f) => f.fish.root.visible && !f.safe);
    const danger = friends.find((f) => f.fish.size > w.you.size * 1.1 && far(f.fish.root.position) < 4);
    if (danger) { const q = danger.fish.root.position; return m.steerTo(p.x + (p.x - q.x) * 2, p.y + (p.y - q.y) * 2); }
    const meals = [...friends.filter((f) => f.fish.size < w.you.size * 0.9).map((f) => f.fish), ...m.small.filter((t) => t.fish.root.visible && t.fish.size < w.you.size * 0.9).map((t) => t.fish)].map((f) => f.root.position).filter(open);
    if (!meals.length) {
      // Nothing in sight: on to a new place, another one when this one is blocked.
      if (!window.goal || far(window.goal) < 1.5 || solid(p.x + Math.sign(window.goal.x - p.x) * 1.5, p.y) < 0.4 || Math.random() < 0.01) window.goal = { x: p.x + (Math.random() - 0.5) * 24, y: Math.random() * 9 - 4 };
      return m.steerTo(window.goal.x, window.goal.y);
    }
    const near = meals.reduce((a, b) => (far(b) < far(a) ? b : a));
    m.steerTo(p.x + (near.x - p.x) * 1.6, p.y + (near.y - p.y) * 1.6);
    if (far(near) < 4 && Math.random() < 0.08) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
  }, 50);
});

/** Films a page as it plays, for SECONDS. */
async function film(page, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const cast = await page.context().newCDPSession(page);
  // The window's own bars cover the bottom of the picture otherwise.
  const { windowId } = await cast.send('Browser.getWindowForTarget');
  await cast.send('Browser.setWindowBounds', { windowId, bounds: { width: 1280, height: 720 + 87 } });
  await page.waitForTimeout(500);
  const frames = [];
  cast.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    const name = `${String(frames.length).padStart(5, '0')}.jpg`;
    fs.writeFileSync(path.join(dir, name), Buffer.from(data, 'base64'));
    frames.push({ name, at: metadata.timestamp });
    cast.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cast.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1280, maxHeight: 720, everyNthFrame: 1 });
  await page.waitForTimeout(SECONDS * 1000);
  await cast.send('Page.stopScreencast');
  fs.writeFileSync(path.join(dir, 'list.txt'), frames.map((f, i) => `file '${f.name}'\nduration ${((frames[i + 1]?.at ?? f.at + 1 / FPS) - f.at).toFixed(4)}`).join('\n') + '\n');
  return (frames.length / SECONDS).toFixed(1);
}

async function party() {
  const host = await visit(1280, 720);
  await host.evaluate(() => inkfish2.toMap());
  await host.click('text=Play with friends');
  await host.fill('#party-name', NAMES[0]);
  await host.click('text=Open a room');
  await host.waitForSelector('.bigcode');
  const code = await host.textContent('.bigcode');
  const all = [host];
  for (let i = 1; i < N; i++) {
    const page = await visit(1280, 720, `#room=${code}`);
    await page.fill('#party-name', NAMES[i]);
    await page.click('text=Join room');
    await page.waitForSelector('.seats', { timeout: 30000 });
    all.push(page);
  }
  await host.click(`text="${MODE}"`);
  if (MAP) await host.click(`text="${MAP}"`);
  await host.waitForTimeout(500);
  await host.screenshot({ path: path.join(OUT, 'room.png') });
  await host.click('text="Start"');
  for (const p of all) await p.waitForFunction(() => inkfish2.party.match, null, { timeout: 20000 });
  await host.waitForTimeout(4300);
  await Promise.all(all.map((p, i) => p.evaluate((k) => {
    const { you } = inkfish2.party.match.world;
    you.root.position.set((k % 3) * 3.4 - 4, 4.4 - Math.floor(k / 3) * 1.8, 0);
    you.v.set(0, 0);
  }, i)));
  await Promise.all(all.map(eat));
  await host.waitForTimeout(Number(process.env.WARM ?? 20) * 1000);
  // The two who do best make the better film.
  const points = await Promise.all(all.map((p) => p.evaluate(() => inkfish2.party.match.world.points)));
  const best = all.map((p, i) => [p, points[i]]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([p]) => p);
  const rates = await Promise.all(best.map((p, i) => film(p, path.join(OUT, `view-${i}`))));
  console.log('pictures a second', rates.join(' '), 'game', JSON.stringify(await Promise.all(all.map((p) => p.evaluate(() => [Math.round(inkfish2.stage.fps()), inkfish2.party.match?.world.points])))));
}

async function solo(n) {
  const page = await visit(1280, 720);
  await page.evaluate(() => inkfish2.ready());
  const errors = await page.evaluate((level) => {
    inkfish2.stage.renderer.setAnimationLoop(null);
    inkfish2.play(level);
    document.querySelector('.intro .main').click();
    let t = 1000, held = 0, leap = 0;
    window.step = () => {
      const s = inkfish2.screen(), w = s.world, p = w.you.root.position, { solid } = w.place.field;
      const cards = document.querySelectorAll('.card');
      if (cards.length) { if (++held > 40) { cards[1].click(); held = 0; } } else {
        const far = (q) => Math.hypot(q.x - p.x, q.y - p.y);
        const open = (q) => [1, 2, 3, 4, 5].every((i) => solid(p.x + ((q.x - p.x) * i) / 6, p.y + ((q.y - p.y) * i) / 6) > 0.3);
        const big = w.predators.map((f) => f.root.position).find((q) => far(q) < 3.2);
        const meals = w.shoal.filter((f) => f.size < w.you.size * 0.88 && f.caught === null).map((f) => f.root.position).filter(open);
        const near = meals.length ? meals.reduce((a, b) => (far(b) < far(a) ? b : a)) : null;
        // Now and then it leaps.
        leap = leap > 0 ? leap - 1 : (p.y > w.level.surface - 3.5 && w.dash <= 0 && Math.random() < 0.02 ? 40 : 0);
        if (leap === 30) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
        if (leap) s.steerTo(p.x + 3, p.y + 5);
        else if (big) s.steerTo(p.x + (p.x - big.x) * 2, p.y + (p.y - big.y) * 2);
        else if (near) s.steerTo(p.x + (near.x - p.x) * 1.6, p.y + (near.y - p.y) * 1.6);
        else s.steerTo(p.x + 4, p.y + 1);
      }
      s.frame(1 / 60, (t += 1 / 60));
    };
  }, n);
  if (errors) console.log(errors);
  const dir = path.join(OUT, `level-${n}`);
  fs.mkdirSync(dir, { recursive: true });
  for (let i = -FPS * 2; i < SECONDS * FPS; i++) {
    await page.evaluate(() => { step(); step(); const { stage } = inkfish2; stage.renderer.render(stage.scene, stage.camera); document.getElementById('app').classList.add('in'); });
    if (i >= 0) await page.screenshot({ path: path.join(dir, `${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  console.log('level', n, 'filmed');
}

if (what === 'party') await party();
else await Promise.all(levels.map((n) => solo(Number(n)).catch((e) => console.log('level', n, String(e).slice(0, 300)))));
await Promise.race([browser.close(), new Promise((done) => setTimeout(done, 3000))]);
process.exit(0);
