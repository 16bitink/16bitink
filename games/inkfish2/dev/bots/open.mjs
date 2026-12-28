// Serves the build and opens it in Chrome. Run `pnpm build` first. SIZE=390x844 picks the window, TOUCH=1 makes it a phone.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

// DIST=<folder> plays another build.
const DIST = process.env.DIST ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', glb: 'model/gltf-binary' };
export const SHOTS = process.env.SHOTS ?? path.resolve(DIST, '../dev/shots');
fs.mkdirSync(SHOTS, { recursive: true });

// `setup(page)` runs before the game loads; the bot then waits for nothing but the game itself.
export async function open(setup) {
  const [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number);
  const server = http.createServer((q, r) => {
    const file = path.join(DIST, path.normalize(q.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])));
    if (!file.startsWith(DIST) || !fs.existsSync(file)) return r.writeHead(404).end();
    r.writeHead(200, { 'content-type': TYPES[file.split('.').pop()] ?? 'application/octet-stream' }).end(fs.readFileSync(file));
  }).listen(0);
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu'] });
  // With many browsers at once Chrome sometimes never starts its page process, and every call then waits for ever.
  const stuck = setTimeout(() => { console.log('Chrome did not start its page. Run this again.'); process.exit(2); }, 30000);
  const page = await browser.newPage({ viewport: { width, height }, ...(process.env.TOUCH ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) });
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && console.log('CONSOLE', m.text().slice(0, 700)));
  await setup?.(page);
  await page.goto(`http://localhost:${server.address().port}/`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.inkfish2, null, { timeout: 20000 });
  if (!setup) await page.evaluate(() => inkfish2.ready()); // chapter 2's pictures, so every level opens at once
  clearTimeout(stuck);
  const close = async () => { await browser.close(); server.close(); };
  const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  return { page, shot, close };
}
